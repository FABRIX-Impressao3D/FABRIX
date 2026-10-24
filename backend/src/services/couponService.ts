import { Transaction, UniqueConstraintError } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Coupon, CouponType } from "../models/Coupon";
import { AuditLogService } from "./auditLogService";

// Mínimo que o Stripe cobra (R$ 0,50): total final entre R$ 0,01 e R$ 0,49
// não é pagável, então o cupom que o produziria é recusado.
const MIN_CHARGE_CENTS = 50;

export interface CouponApplication {
  coupon: Coupon;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
}

export interface CouponInput {
  code?: string;
  type?: CouponType;
  value?: number;
  minOrderCents?: number;
  maxRedemptions?: number | null;
  maxPerUser?: number;
  startsAt?: Date | null;
  expiresAt?: Date | null;
  active?: boolean;
}

const formatCents = (cents: number): string =>
  `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;

export class CouponService {
  public computeDiscount(coupon: Coupon, subtotalCents: number): number {
    const raw =
      coupon.type === "percent"
        ? Math.round((subtotalCents * coupon.value) / 100)
        : coupon.value;

    return Math.min(raw, subtotalCents);
  }

  // Só pedidos pendentes ou pagos contam como uso: cancelar ou expirar o
  // pedido devolve o cupom sem nenhum passo extra.
  private async countUsage(
    couponId: string,
    userId: string,
    transaction?: Transaction,
  ): Promise<{ total: number; mine: number }> {
    const [row] = (await sequelize.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE cr.user_id = :userId)::int AS mine
         FROM coupon_redemptions cr
         JOIN orders o ON o.id = cr.order_id
        WHERE cr.coupon_id = :couponId
          AND o.status IN ('pending_payment', 'paid')`,
      {
        replacements: { couponId, userId },
        transaction,
        type: "SELECT",
      },
    )) as Array<{ total: number; mine: number }>;

    return row ?? { total: 0, mine: 0 };
  }

  // Valida o código contra o subtotal. Com `lock`, trava a linha do cupom
  // (FOR UPDATE) para que dois compradores não passem juntos no último uso.
  public async apply(
    userId: string,
    rawCode: string,
    subtotalCents: number,
    options: { transaction?: Transaction; lock?: boolean } = {},
  ): Promise<CouponApplication> {
    const { transaction, lock } = options;

    const coupon = await Coupon.findOne({
      where: { code: rawCode },
      transaction,
      lock: lock && transaction ? transaction.LOCK.UPDATE : undefined,
    });

    const now = new Date();

    if (
      !coupon ||
      !coupon.active ||
      (coupon.startsAt && coupon.startsAt > now)
    ) {
      throw new AppError("Cupom inválido ou indisponível.", 400);
    }

    if (coupon.expiresAt && coupon.expiresAt <= now) {
      throw new AppError("Este cupom expirou.", 400);
    }

    if (subtotalCents < coupon.minOrderCents) {
      throw new AppError(
        `Este cupom exige um pedido de pelo menos ${formatCents(coupon.minOrderCents)}.`,
        400,
      );
    }

    const usage = await this.countUsage(coupon.id, userId, transaction);

    if (
      coupon.maxRedemptions !== null &&
      usage.total >= coupon.maxRedemptions
    ) {
      throw new AppError("Este cupom esgotou.", 409);
    }

    if (usage.mine >= coupon.maxPerUser) {
      throw new AppError("Você já usou este cupom.", 409);
    }

    const discountCents = this.computeDiscount(coupon, subtotalCents);
    const totalCents = subtotalCents - discountCents;

    if (totalCents > 0 && totalCents < MIN_CHARGE_CENTS) {
      throw new AppError(
        `Com este cupom o total ficaria abaixo do mínimo de ${formatCents(MIN_CHARGE_CENTS)} para pagamento.`,
        400,
      );
    }

    return { coupon, subtotalCents, discountCents, totalCents };
  }

  // ----- Administração -----

  public async list() {
    const coupons = await Coupon.findAll({ order: [["createdAt", "DESC"]] });

    const rows = (await sequelize.query(
      `SELECT cr.coupon_id AS "couponId",
              COUNT(*)::int AS used,
              COALESCE(SUM(cr.discount_cents) FILTER (WHERE o.status = 'paid'), 0)::int
                AS "discountCents"
         FROM coupon_redemptions cr
         JOIN orders o ON o.id = cr.order_id
        WHERE o.status IN ('pending_payment', 'paid')
        GROUP BY cr.coupon_id`,
      { type: "SELECT" },
    )) as Array<{ couponId: string; used: number; discountCents: number }>;

    const statsByCoupon = new Map(rows.map((row) => [row.couponId, row]));

    return coupons.map((coupon) => ({
      coupon,
      used: statsByCoupon.get(coupon.id)?.used ?? 0,
      // Só pedidos pagos: desconto de pedido pendente ainda pode não acontecer.
      discountCents: statsByCoupon.get(coupon.id)?.discountCents ?? 0,
    }));
  }

  public async create(
    data: Required<Pick<CouponInput, "code" | "type" | "value">> & CouponInput,
    adminId: string,
  ) {
    try {
      return await sequelize.transaction(async (transaction) => {
        const coupon = await Coupon.create(
          {
            code: data.code,
            type: data.type,
            value: data.value,
            minOrderCents: data.minOrderCents ?? 0,
            maxRedemptions: data.maxRedemptions ?? null,
            maxPerUser: data.maxPerUser ?? 1,
            startsAt: data.startsAt ?? null,
            expiresAt: data.expiresAt ?? null,
            active: data.active ?? true,
          },
          { transaction },
        );

        await new AuditLogService().record(
          {
            actorId: adminId,
            action: "coupon.created",
            targetType: "coupon",
            targetId: coupon.id,
            metadata: {
              code: coupon.code,
              type: coupon.type,
              value: coupon.value,
            },
          },
          transaction,
        );

        return coupon;
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Já existe um cupom com este código.", 409);
      }

      throw error;
    }
  }

  public async update(id: string, data: CouponInput, adminId: string) {
    const coupon = await Coupon.findByPk(id);

    if (!coupon) {
      throw new AppError("Cupom não encontrado.", 404);
    }

    // O código não muda: ele já pode estar em pedidos e links.
    const { code: _code, ...changes } = data;
    void _code;

    const next = { ...coupon.get({ plain: true }), ...changes };

    if (next.type === "percent" && (next.value < 1 || next.value > 100)) {
      throw new AppError("Cupom percentual deve ter valor de 1 a 100.", 400);
    }

    if (next.startsAt && next.expiresAt && next.expiresAt <= next.startsAt) {
      throw new AppError("A validade deve ser depois do início.", 400);
    }

    // Antes → depois só dos campos que mudaram.
    const before = coupon.get({ plain: true }) as unknown as Record<
      string,
      unknown
    >;
    const diff: Record<string, { from: unknown; to: unknown }> = {};
    for (const [key, value] of Object.entries(changes)) {
      if (value !== undefined && before[key] !== value) {
        diff[key] = { from: before[key], to: value };
      }
    }

    await sequelize.transaction(async (transaction) => {
      await coupon.update(changes, { transaction });
      await new AuditLogService().record(
        {
          actorId: adminId,
          action: "coupon.updated",
          targetType: "coupon",
          targetId: coupon.id,
          metadata: { code: coupon.code, changes: diff },
        },
        transaction,
      );
    });

    return coupon;
  }
}
