import { Op, Transaction } from "sequelize";
import { Coupon } from "../../models/Coupon";
import type { DigitalModelStatus } from "../../models/DigitalModel";
import { Payout } from "../../models/Payout";
import {
  PrintRequest,
  type PrintRequestStatus,
} from "../../models/PrintRequest";
import { SellerApplication } from "../../models/SellerApplication";
import { SupportRequest } from "../../models/SupportRequest";
import type { AuditAction } from "../../services/auditLogService";
import { formatSupportProtocol } from "../../services/supportRequestService";
import { DEMO_SUPPORT_REQUESTS } from "./fixtures";
import {
  audit,
  daysAgo,
  HOUR_IN_MS,
  notify,
  usersById,
  type DemoModels,
  type DemoUsers,
} from "./helpers";

const seedApplications = async (users: DemoUsers, transaction: Transaction) => {
  const byId = usersById(users);
  const applications = await SellerApplication.findAll({
    where: { status: "approved" },
    transaction,
  });

  for (const application of applications) {
    const seller = byId.get(application.userId);
    const at = application.reviewedAt;

    if (!seller || !at) continue;

    await audit(
      {
        actor: users.carolina,
        action: "seller_application.approved",
        targetType: "seller_application",
        targetId: application.id,
        metadata: { protocol: application.protocol, userId: seller.id },
        at,
      },
      transaction,
    );
    await notify(
      {
        recipient: seller,
        actor: users.carolina,
        type: "seller_application_approved",
        entityType: "seller_application",
        entityId: application.id,
        data: { protocol: application.protocol },
        at,
      },
      transaction,
    );
  }
};

const MODERATION: Partial<
  Record<
    DigitalModelStatus,
    {
      action: AuditAction;
      type: "model_approved" | "model_rejected" | "model_suspended";
    }
  >
> = {
  published: { action: "model.approved", type: "model_approved" },
  rejected: { action: "model.rejected", type: "model_rejected" },
  suspended: { action: "model.suspended", type: "model_suspended" },
};

const seedModeration = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  const byId = usersById(users);

  for (const { model } of Object.values(models)) {
    const decision = MODERATION[model.status];
    const seller = byId.get(model.sellerId);

    if (!decision || !seller || !model.reviewedAt) continue;

    // Suspenso já esteve publicado: primeiro a aprovação, depois a suspensão.
    const steps: {
      action: AuditAction;
      type: "model_approved" | "model_rejected" | "model_suspended";
      from: DigitalModelStatus;
      to: DigitalModelStatus;
      note: string | null;
      at: Date;
    }[] =
      model.status === "suspended"
        ? [
            {
              action: "model.approved",
              type: "model_approved",
              from: "pending_review",
              to: "published",
              note: null,
              at: new Date(model.createdAt.getTime() + 6 * HOUR_IN_MS),
            },
            {
              ...decision,
              from: "published",
              to: "suspended",
              note: model.reviewNote,
              at: model.reviewedAt,
            },
          ]
        : [
            {
              ...decision,
              from: "pending_review",
              to: model.status,
              note: model.reviewNote,
              at: model.reviewedAt,
            },
          ];

    for (const step of steps) {
      await audit(
        {
          actor: users.carolina,
          action: step.action,
          targetType: "digital_model",
          targetId: model.id,
          metadata: { from: step.from, to: step.to, note: step.note },
          at: step.at,
        },
        transaction,
      );
      await notify(
        {
          recipient: seller,
          actor: users.carolina,
          type: step.type,
          entityType: "digital_model",
          entityId: model.id,
          data: { title: model.title, ...(step.note && { reason: step.note }) },
          at: step.at,
        },
        transaction,
      );
    }
  }
};

const seedCouponHistory = async (
  users: DemoUsers,
  transaction: Transaction,
) => {
  const coupons = await Coupon.findAll({ transaction });

  for (const coupon of coupons) {
    await audit(
      {
        actor: users.carolina,
        action: "coupon.created",
        targetType: "coupon",
        targetId: coupon.id,
        metadata: { code: coupon.code, type: coupon.type, value: coupon.value },
        at: coupon.createdAt,
      },
      transaction,
    );
  }
};

const seedPayoutHistory = async (
  users: DemoUsers,
  transaction: Transaction,
) => {
  const byId = usersById(users);
  const payouts = await Payout.findAll({ transaction });

  for (const payout of payouts) {
    const seller = byId.get(payout.sellerId);
    const admin = payout.paidBy ? byId.get(payout.paidBy) : undefined;

    if (!seller || !admin) continue;

    await audit(
      {
        actor: admin,
        action: "payout.created",
        targetType: "payout",
        targetId: payout.id,
        metadata: {
          sellerId: seller.id,
          amountCents: payout.amountCents,
          itemCount: payout.itemCount,
          note: payout.note,
        },
        at: payout.paidAt,
      },
      transaction,
    );
    await notify(
      {
        recipient: seller,
        actor: admin,
        type: "payout_registered",
        entityType: "payout",
        entityId: payout.id,
        data: { amountCents: payout.amountCents },
        at: payout.paidAt,
      },
      transaction,
    );
  }
};

// Última decisão da operação em cada impressão ("paid" vem do Stripe, sem admin).
const PRINT_ACTIONS: Partial<Record<PrintRequestStatus, AuditAction>> = {
  quoted: "print_request.quoted",
  in_production: "print_request.production_started",
  shipped: "print_request.shipped",
  delivered: "print_request.delivered",
};

const seedPrintHistory = async (users: DemoUsers, transaction: Transaction) => {
  const byId = usersById(users);
  const prints = await PrintRequest.findAll({
    where: { status: { [Op.ne]: "requested" } },
    transaction,
  });

  for (const print of prints) {
    const customer = byId.get(print.userId);
    const action = PRINT_ACTIONS[print.status];

    if (!customer) continue;

    if (action) {
      await audit(
        {
          actor: users.bruno,
          action,
          targetType: "print_request",
          targetId: print.id,
          metadata: {
            status: print.status,
            quotedPriceCents: print.quotedPriceCents,
            trackingCode: print.trackingCode,
          },
          at: print.updatedAt,
        },
        transaction,
      );
    }

    await notify(
      {
        recipient: customer,
        actor: users.bruno,
        type: "print_request_updated",
        entityType: "print_request",
        entityId: print.id,
        data: { status: print.status },
        at: print.updatedAt,
      },
      transaction,
    );
  }
};

const seedSupportRequests = async (
  users: DemoUsers,
  transaction: Transaction,
) => {
  for (const demo of DEMO_SUPPORT_REQUESTS) {
    const at = daysAgo(demo.daysAgo, 15);
    const answeredAt = demo.answered
      ? daysAgo(demo.answered.daysAgo, 11)
      : null;

    const request = await SupportRequest.create(
      {
        userId: demo.user ? users[demo.user].id : null,
        name: demo.name,
        email: demo.email,
        subject: demo.subject,
        orderReference: demo.orderReference,
        message: demo.message,
        status: answeredAt ? "answered" : "open",
        consentedAt: at,
        createdAt: at,
        updatedAt: answeredAt ?? at,
      },
      { transaction, silent: true },
    );

    if (demo.answered && answeredAt) {
      await audit(
        {
          actor: users[demo.answered.by],
          action: "support_request.status_changed",
          targetType: "support_request",
          targetId: request.id,
          metadata: {
            protocol: formatSupportProtocol(request.id),
            from: "open",
            to: "answered",
            note: demo.answered.note,
          },
          at: answeredAt,
        },
        transaction,
      );
    }
  }
};

export const seedBackoffice = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  await seedApplications(users, transaction);
  await seedModeration(users, models, transaction);
  await seedCouponHistory(users, transaction);
  await seedPayoutHistory(users, transaction);
  await seedPrintHistory(users, transaction);
  await seedSupportRequests(users, transaction);
};
