import { QueryTypes, Op, Transaction } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import { DigitalModel } from "../models/DigitalModel";
import { OrderItem } from "../models/OrdemItem";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export type SaleStatus = "pending" | "available" | "paid_out";

export interface SellerBalance {
  availableCents: number;
  pendingCents: number;
  paidOutCents: number;
  totalEarnedCents: number;
}

export class EarningsService {
  // Chamado quando o pedido é marcado como pago. Idempotente: só toca itens
  // que ainda não têm comissão gravada.
  public async settleOrder(
    orderId: string,
    transaction: Transaction,
  ): Promise<void> {
    const items = await OrderItem.findAll({
      where: { orderId, commissionBps: null },
      transaction,
    });

    const now = new Date();
    const availableAt = new Date(
      now.getTime() + env.payoutHoldDays * DAY_IN_MS,
    );

    for (const item of items) {
      const platformFeeCents = Math.round(
        (item.priceCents * env.platformCommissionBps) / 10000,
      );

      await item.update(
        {
          commissionBps: env.platformCommissionBps,
          platformFeeCents,
          sellerEarningCents: item.priceCents - platformFeeCents,
          settledAt: now,
          availableAt,
        },
        { transaction },
      );
    }
  }

  public async getBalance(sellerId: string): Promise<SellerBalance> {
    const [row] = await sequelize.query<{
      available: string;
      pending: string;
      paid_out: string;
    }>(
      `
      SELECT
        COALESCE(SUM(seller_earning_cents) FILTER (
          WHERE payout_id IS NULL AND available_at <= NOW()), 0) AS available,
        COALESCE(SUM(seller_earning_cents) FILTER (
          WHERE payout_id IS NULL AND available_at > NOW()), 0) AS pending,
        COALESCE(SUM(seller_earning_cents) FILTER (
          WHERE payout_id IS NOT NULL), 0) AS paid_out
      FROM order_items
      WHERE seller_id = :sellerId AND seller_earning_cents IS NOT NULL
      `,
      { replacements: { sellerId }, type: QueryTypes.SELECT },
    );

    const availableCents = Number(row.available);
    const pendingCents = Number(row.pending);
    const paidOutCents = Number(row.paid_out);

    return {
      availableCents,
      pendingCents,
      paidOutCents,
      totalEarnedCents: availableCents + pendingCents + paidOutCents,
    };
  }

  public async getSales(sellerId: string, page: number, limit: number) {
    const { count, rows } = await OrderItem.findAndCountAll({
      where: { sellerId, sellerEarningCents: { [Op.ne]: null } },
      include: [
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["id", "title"],
        },
      ],
      order: [["settledAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });

    const now = Date.now();

    return {
      items: rows.map((item) => {
        const model = item.get("digitalModel") as DigitalModel | undefined;

        let status: SaleStatus = "pending";
        if (item.payoutId) {
          status = "paid_out";
        } else if (item.availableAt && item.availableAt.getTime() <= now) {
          status = "available";
        }

        return {
          id: item.id,
          digitalModel: {
            id: model?.id ?? item.digitalModelId,
            title: model?.title ?? "",
          },
          priceCents: item.priceCents,
          commissionBps: item.commissionBps,
          platformFeeCents: item.platformFeeCents,
          sellerEarningCents: item.sellerEarningCents,
          soldAt: item.settledAt,
          availableAt: item.availableAt,
          status,
        };
      }),
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }
}
