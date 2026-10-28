import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { OrderItem } from "../models/OrdemItem";
import { NotificationType } from "../models/Notification";
import { Payout } from "../models/Payout";
import { PixKeyType, SellerPayoutProfile } from "../models/SellerPayoutProfile";
import { User } from "../models/User";
import { AuditLogService } from "./auditLogService";
import { NotificationService } from "./notificationService";

export const PIX_KEY_TYPES: PixKeyType[] = [
  "cpf",
  "cnpj",
  "email",
  "phone",
  "random",
];

// Valida o formato (não os dígitos verificadores) e normaliza para guardar.
const normalizePixKey = (type: PixKeyType, rawKey: string): string => {
  const key = rawKey.trim();

  switch (type) {
    case "cpf": {
      const digits = key.replace(/\D/g, "");
      if (digits.length !== 11) {
        throw new AppError("O CPF deve ter 11 dígitos.", 400);
      }
      return digits;
    }
    case "cnpj": {
      const digits = key.replace(/\D/g, "");
      if (digits.length !== 14) {
        throw new AppError("O CNPJ deve ter 14 dígitos.", 400);
      }
      return digits;
    }
    case "phone": {
      const normalized = key.replace(/[^\d+]/g, "");
      if (!/^\+55\d{10,11}$/.test(normalized)) {
        throw new AppError(
          "O telefone deve estar no formato +5511999999999.",
          400,
        );
      }
      return normalized;
    }
    case "email": {
      const email = key.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 140) {
        throw new AppError("Informe um e-mail válido para a chave Pix.", 400);
      }
      return email;
    }
    case "random": {
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          key,
        )
      ) {
        throw new AppError("A chave aleatória deve ser um UUID válido.", 400);
      }
      return key.toLowerCase();
    }
  }
};

export interface SellerPayoutSummary {
  sellerId: string;
  name: string;
  storeName: string | null;
  email: string;
  pixKeyType: string | null;
  pixKey: string | null;
  availableCents: number;
  pendingCents: number;
  availableItems: number;
  availableOrders: number;
  nextReleaseAt: Date | null;
}

export class PayoutService {
  private readonly notificationService = new NotificationService();

  public async getProfile(userId: string) {
    return SellerPayoutProfile.findByPk(userId);
  }

  public async saveProfile(
    userId: string,
    pixKeyType: PixKeyType,
    pixKey: string,
  ): Promise<SellerPayoutProfile> {
    const normalizedKey = normalizePixKey(pixKeyType, pixKey);

    await SellerPayoutProfile.upsert({
      userId,
      pixKeyType,
      pixKey: normalizedKey,
    });

    const profile = await SellerPayoutProfile.findByPk(userId);

    if (!profile) {
      throw new AppError("Não foi possível salvar a chave Pix.", 500);
    }

    return profile;
  }

  public async getSellerPayouts(sellerId: string, page: number, limit: number) {
    return this.listPayouts({ sellerId }, page, limit);
  }

  public async getAdminHistory(
    sellerId: string | undefined,
    page: number,
    limit: number,
  ) {
    return this.listPayouts(sellerId ? { sellerId } : {}, page, limit);
  }

  // Quem tem saldo disponível para receber agora, com a chave Pix.
   // Quem tem saldo ainda não repassado (liberado ou em carência), com a chave
  // Pix. Só o liberado pode ser registrado; o resto entra nos totais.
  public async getSummary(): Promise<SellerPayoutSummary[]> {
    const rows = await sequelize.query<{
      seller_id: string;
      name: string;
      store_name: string | null;
      email: string;
      pix_key_type: string | null;
      pix_key: string | null;
      available: string;
      pending: string;
      available_items: string;
      available_orders: string;
      next_release_at: Date | null;
    }>(
      `
      SELECT
        oi.seller_id,
        u.name,
        (SELECT sa.store_name FROM seller_applications sa
          WHERE sa.user_id = oi.seller_id AND sa.status = 'approved'
          ORDER BY sa.reviewed_at DESC LIMIT 1) AS store_name,
        u.email,
        p.pix_key_type,
        p.pix_key,
        COALESCE(SUM(oi.seller_earning_cents) FILTER (
          WHERE oi.available_at <= NOW()), 0) AS available,
        COALESCE(SUM(oi.seller_earning_cents) FILTER (
          WHERE oi.available_at > NOW()), 0) AS pending,
        COUNT(*) FILTER (WHERE oi.available_at <= NOW()) AS available_items,
        COUNT(DISTINCT oi.order_id) FILTER (
          WHERE oi.available_at <= NOW()) AS available_orders,
        MIN(oi.available_at) FILTER (
          WHERE oi.available_at > NOW()) AS next_release_at
      FROM order_items oi
      JOIN users u ON u.id = oi.seller_id
      LEFT JOIN seller_payout_profiles p ON p.user_id = oi.seller_id
      WHERE oi.seller_earning_cents IS NOT NULL AND oi.payout_id IS NULL
      GROUP BY oi.seller_id, u.name, u.email, p.pix_key_type, p.pix_key
      ORDER BY available DESC, pending DESC
      `,
      { type: QueryTypes.SELECT },
    );

    return rows.map((row) => ({
      sellerId: row.seller_id,
      name: row.name,
      storeName: row.store_name,
      email: row.email,
      pixKeyType: row.pix_key_type,
      pixKey: row.pix_key,
      availableCents: Number(row.available),
      pendingCents: Number(row.pending),
      availableItems: Number(row.available_items),
      availableOrders: Number(row.available_orders),
      nextReleaseAt: row.next_release_at,
    }));
  }

  // Registra que o admin JÁ pagou o Pix por fora. Baixa todo o saldo disponível.
  public async createPayout(
    adminId: string,
    sellerId: string,
    expectedAmountCents: number,
    note: string | null,
  ): Promise<Payout> {
    const payout = await sequelize.transaction(async (transaction) => {
      const seller = await User.findByPk(sellerId, { transaction });

      if (!seller) {
        throw new AppError("Vendedor não encontrado.", 404);
      }

      const profile = await SellerPayoutProfile.findByPk(sellerId, {
        transaction,
      });

      if (!profile) {
        throw new AppError("O vendedor ainda não cadastrou a chave Pix.", 400);
      }

      // Trava os itens: dois registros simultâneos não baixam o mesmo saldo.
      const items = await OrderItem.findAll({
        where: {
          sellerId,
          payoutId: null,
          sellerEarningCents: { [Op.ne]: null },
          availableAt: { [Op.lte]: new Date() },
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      const totalCents = items.reduce(
        (sum, item) => sum + (item.sellerEarningCents ?? 0),
        0,
      );

      if (totalCents === 0) {
        throw new AppError(
          "Este vendedor não tem saldo disponível para repasse.",
          400,
        );
      }

      if (totalCents !== expectedAmountCents) {
        throw new AppError(
          `O saldo mudou: agora são ${totalCents} centavos disponíveis. Confira o resumo de novo antes de registrar.`,
          409,
        );
      }

      const created = await Payout.create(
        {
          sellerId,
          amountCents: totalCents,
          itemCount: items.length,
          pixKeyType: profile.pixKeyType,
          pixKey: profile.pixKey,
          note,
          paidBy: adminId,
          paidAt: new Date(),
        },
        { transaction },
      );

      await OrderItem.update(
        { payoutId: created.id },
        { where: { id: items.map((item) => item.id) }, transaction },
      );

      // Sem a chave Pix: o registro guarda só valor, quantidade e vendedor.
      await new AuditLogService().record(
        {
          actorId: adminId,
          action: "payout.created",
          targetType: "payout",
          targetId: created.id,
          metadata: {
            sellerId,
            amountCents: totalCents,
            itemCount: items.length,
            note,
          },
        },
        transaction,
      );

      return created;
    });

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "info",
        event: "payout_registered",
        adminId,
        sellerId,
        payoutId: payout.id,
        amountCents: payout.amountCents,
      }),
    );

    await this.notify(sellerId, adminId, "payout_registered", payout.id, {
      amountCents: payout.amountCents,
    });

    return payout;
  }

  private async listPayouts(
    where: { sellerId?: string },
    page: number,
    limit: number,
  ) {
    const { count, rows } = await Payout.findAndCountAll({
      where,
      include: [
        { model: User, as: "seller", attributes: ["id", "name", "email"] },
      ],
      order: [["paidAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });

    return {
      items: rows,
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  // O repasse já foi gravado: falha ao notificar não pode virar erro 500.
  private async notify(
    recipientId: string,
    actorId: string,
    type: NotificationType,
    entityId: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    try {
      await this.notificationService.create({
        recipientId,
        actorId,
        type,
        entityType: "payout",
        entityId,
        data,
      });
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          event: "payout_notification_failed",
          recipientId,
          error: error instanceof Error ? error.message : error,
        }),
      );
    }
  }
}
