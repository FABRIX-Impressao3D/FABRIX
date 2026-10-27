import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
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
  email: string;
  pixKeyType: string | null;
  pixKey: string | null;
  availableCents: number;
  pendingCents: number;
}

export interface PayoutStats {
  availableCents: number;
  pendingCents: number;
  nextReleaseAt: Date | null;
  sellersWithBalance: number;
  sellersWithoutPix: number;
  paidThisMonthCents: number;
  paidThisMonthCount: number;
}

// Célula de CSV: aspas dobradas e prefixo contra fórmula ao abrir na planilha.
const csvCell = (value: string | number): string => {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;

  return `"${safe.replace(/"/g, '""')}"`;
};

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
  public async getSummary(): Promise<{
    rows: SellerPayoutSummary[];
    stats: PayoutStats;
  }> {
    const rows = await sequelize.query<{
      seller_id: string;
      name: string;
      email: string;
      pix_key_type: string | null;
      pix_key: string | null;
      available: string;
      pending: string;
    }>(
      `
      SELECT
        oi.seller_id,
        u.name,
        u.email,
        p.pix_key_type,
        p.pix_key,
        COALESCE(SUM(oi.seller_earning_cents) FILTER (
          WHERE oi.available_at <= NOW()), 0) AS available,
        COALESCE(SUM(oi.seller_earning_cents) FILTER (
          WHERE oi.available_at > NOW()), 0) AS pending
      FROM order_items oi
      JOIN users u ON u.id = oi.seller_id
      LEFT JOIN seller_payout_profiles p ON p.user_id = oi.seller_id
      WHERE oi.seller_earning_cents IS NOT NULL AND oi.payout_id IS NULL
      GROUP BY oi.seller_id, u.name, u.email, p.pix_key_type, p.pix_key
      HAVING COALESCE(SUM(oi.seller_earning_cents) FILTER (
        WHERE oi.available_at <= NOW()), 0) > 0
      ORDER BY available DESC
      `,
      { type: QueryTypes.SELECT },
    );

    const summary = rows.map((row) => ({
      sellerId: row.seller_id,
      name: row.name,
      email: row.email,
      pixKeyType: row.pix_key_type,
      pixKey: row.pix_key,
      availableCents: Number(row.available),
      pendingCents: Number(row.pending),
    }));

    const [totals] = await sequelize.query<{
      pending: string;
      next_release: Date | null;
    }>(
      `
      SELECT
        COALESCE(SUM(seller_earning_cents) FILTER (
          WHERE available_at > NOW()), 0) AS pending,
        MIN(available_at) FILTER (WHERE available_at > NOW()) AS next_release
      FROM order_items
      WHERE seller_earning_cents IS NOT NULL AND payout_id IS NULL
      `,
      { type: QueryTypes.SELECT },
    );

    const now = new Date();
    const [paid] = await sequelize.query<{ total: string; count: string }>(
      `
      SELECT COALESCE(SUM(amount_cents), 0) AS total, COUNT(*) AS count
      FROM payouts
      WHERE paid_at >= :monthStart
      `,
      {
        type: QueryTypes.SELECT,
        replacements: {
          monthStart: new Date(now.getFullYear(), now.getMonth(), 1),
        },
      },
    );

    return {
      rows: summary,
      stats: {
        availableCents: summary.reduce((sum, row) => sum + row.availableCents, 0),
        pendingCents: Number(totals?.pending ?? 0),
        nextReleaseAt: totals?.next_release ?? null,
        sellersWithBalance: summary.length,
        sellersWithoutPix: summary.filter((row) => !row.pixKey).length,
        paidThisMonthCents: Number(paid?.total ?? 0),
        paidThisMonthCount: Number(paid?.count ?? 0),
      },
    };
  }

  // Página "Registrar repasse": saldo, itens que entram no repasse e histórico.
  public async getSellerDetail(sellerId: string) {
    const seller = await User.findByPk(sellerId, {
      attributes: ["id", "name", "email"],
    });

    if (!seller) {
      throw new AppError("Vendedor não encontrado.", 404);
    }

    const [profile, items, pending, history] = await Promise.all([
      SellerPayoutProfile.findByPk(sellerId),
      sequelize.query<{
        id: string;
        order_id: string;
        title: string;
        earning: string;
        available_at: Date;
      }>(
        `
        SELECT oi.id, oi.order_id, dm.title,
               oi.seller_earning_cents AS earning, oi.available_at
        FROM order_items oi
        JOIN digital_models dm ON dm.id = oi.digital_model_id
        WHERE oi.seller_id = :sellerId
          AND oi.payout_id IS NULL
          AND oi.seller_earning_cents IS NOT NULL
          AND oi.available_at <= NOW()
        ORDER BY oi.available_at DESC
        `,
        { type: QueryTypes.SELECT, replacements: { sellerId } },
      ),
      sequelize.query<{ pending: string; next_release: Date | null }>(
        `
        SELECT COALESCE(SUM(seller_earning_cents), 0) AS pending,
               MIN(available_at) AS next_release
        FROM order_items
        WHERE seller_id = :sellerId
          AND payout_id IS NULL
          AND seller_earning_cents IS NOT NULL
          AND available_at > NOW()
        `,
        { type: QueryTypes.SELECT, replacements: { sellerId } },
      ),
      Payout.findAll({
        where: { sellerId },
        include: [{ model: User, as: "paidByUser", attributes: ["name"] }],
        order: [["paidAt", "DESC"]],
        limit: 5,
      }),
    ]);

    return {
      seller,
      profile,
      items: items.map((row) => ({
        id: row.id,
        orderId: row.order_id,
        title: row.title,
        earningCents: Number(row.earning),
        availableAt: row.available_at,
      })),
      availableCents: items.reduce((sum, row) => sum + Number(row.earning), 0),
      orderCount: new Set(items.map((row) => row.order_id)).size,
      pendingCents: Number(pending[0]?.pending ?? 0),
      nextReleaseAt: pending[0]?.next_release ?? null,
      commissionBps: env.platformCommissionBps,
      history,
    };
  }

  // CSV do histórico de repasses (sem a chave Pix).
  public async exportHistoryCsv(sellerId?: string): Promise<string> {
    const payouts = await Payout.findAll({
      where: sellerId ? { sellerId } : {},
      include: [
        { model: User, as: "seller", attributes: ["id", "name", "email"] },
      ],
      order: [["paidAt", "DESC"]],
      limit: 10000,
    });

    const lines = [
      ["Pago em", "Vendedor", "E-mail", "Valor (R$)", "Itens", "Observação"],
      ...payouts.map((payout) => {
        const seller = payout.get("seller") as User | undefined;

        return [
          payout.paidAt.toISOString(),
          seller?.name ?? "",
          seller?.email ?? "",
          (payout.amountCents / 100).toFixed(2).replace(".", ","),
          payout.itemCount,
          payout.note ?? "",
        ];
      }),
    ];

    return `\uFEFF${lines.map((line) => line.map(csvCell).join(";")).join("\r\n")}\r\n`;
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
