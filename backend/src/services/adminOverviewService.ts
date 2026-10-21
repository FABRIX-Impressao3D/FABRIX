import { fn, col } from "sequelize";
import { ContentReport } from "../models/ContentReport";
import { DigitalModel } from "../models/DigitalModel";
import { PrintRequest, PrintRequestStatus } from "../models/PrintRequest";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import {
  dueAt,
  priorityAttribute,
  priorityOrder,
  QueueService,
  type QueuePriority,
} from "./queueService";

const QUEUE_SIZE = 3;

const PRINT_STATUSES: PrintRequestStatus[] = [
  "requested",
  "quoted",
  "paid",
  "in_production",
  "shipped",
  "delivered",
  "canceled",
];

// Números do painel calculados no banco (COUNT) e só os itens mais antigos de
// cada fila, que são os que esperam há mais tempo.
export class AdminOverviewService {
  public async getOverview() {
    const [
      applicationTotal,
      applicationItems,
      reportTotal,
      reportItems,
      printCounts,
      printItems,
      modelTotal,
      modelItems,
      userTotal,
      sellerTotal,
      adminTotal,
    ] = await Promise.all([
      SellerApplication.count({ where: { status: "pending" } }),
      SellerApplication.findAll({
        where: { status: "pending" },
        attributes: [
          "id",
          "protocol",
          "storeName",
          "submittedAt",
          "createdAt",
          priorityAttribute("seller_application"),
        ],
        include: [{ model: User, as: "user", attributes: ["id", "name"] }],
        order: [
          priorityOrder("seller_application"),
          ["submittedAt", "ASC"],
          ["createdAt", "ASC"],
        ],
        limit: QUEUE_SIZE,
      }),
      ContentReport.count({ where: { status: "pending" } }),
      ContentReport.findAll({
        where: { status: "pending" },
        attributes: [
          "id",
          "targetType",
          "reason",
          "createdAt",
          priorityAttribute("content_report"),
        ],
        order: [priorityOrder("content_report"), ["createdAt", "ASC"]],
        limit: QUEUE_SIZE,
      }),
      PrintRequest.findAll({
        attributes: ["status", [fn("COUNT", col("id")), "total"]],
        group: ["status"],
        raw: true,
      }) as unknown as Promise<{ status: PrintRequestStatus; total: string }[]>,
      PrintRequest.findAll({
        where: { status: "requested" },
        attributes: [
          "id",
          "quantity",
          "createdAt",
          priorityAttribute("print_request"),
        ],
        include: [
          { model: DigitalModel, as: "digitalModel", attributes: ["id", "title"] },
        ],
        order: [priorityOrder("print_request"), ["createdAt", "ASC"]],
        limit: QUEUE_SIZE,
      }),
      DigitalModel.count({ where: { status: "pending_review" } }),
      DigitalModel.findAll({
        where: { status: "pending_review" },
        attributes: ["id", "title", "createdAt"],
        include: [{ model: User, as: "seller", attributes: ["id", "name"] }],
        order: [["createdAt", "ASC"]],
        limit: QUEUE_SIZE,
      }),
      User.count(),
      User.count({ where: { sellerAuthorized: true } }),
      User.count({ where: { isAdmin: true } }),
    ]);

    const queueService = new QueueService();
    const [applicationAssignees, reportAssignees, printAssignees] =
      await Promise.all([
        queueService.attachAssignees(
          "seller_application",
          applicationItems.map((item) => item.id),
        ),
        queueService.attachAssignees(
          "content_report",
          reportItems.map((item) => item.id),
        ),
        queueService.attachAssignees(
          "print_request",
          printItems.map((item) => item.id),
        ),
      ]);

    const priorityOf = (item: { get: (key: string) => unknown }) =>
      item.get("priority") as QueuePriority;

    // Todos os status aparecem, mesmo sem pedidos (zero).
    const byStatus = Object.fromEntries(
      PRINT_STATUSES.map((status) => [status, 0]),
    ) as Record<PrintRequestStatus, number>;
    for (const row of printCounts) {
      byStatus[row.status] = Number(row.total);
    }

    return {
      applications: {
        total: applicationTotal,
        items: applicationItems.map((application) => {
          const user = application.get("user") as User | undefined;

          return {
            id: application.id,
            protocol: application.protocol,
            storeName: application.storeName,
            createdAt: application.submittedAt ?? application.createdAt,
            priority: priorityOf(application),
            dueAt: dueAt(
              "seller_application",
              application.submittedAt ?? application.createdAt,
            ),
            assignee: applicationAssignees.get(application.id) ?? null,
            user: user ? { id: user.id, name: user.name } : null,
          };
        }),
      },
      reports: {
        total: reportTotal,
        items: reportItems.map((report) => ({
          id: report.id,
          targetType: report.targetType,
          reason: report.reason,
          createdAt: report.createdAt,
          priority: priorityOf(report),
          dueAt: dueAt("content_report", report.createdAt),
          assignee: reportAssignees.get(report.id) ?? null,
        })),
      },
      prints: {
        byStatus,
        items: printItems.map((request) => {
          const digitalModel = request.get("digitalModel") as
            | DigitalModel
            | undefined;

          return {
            id: request.id,
            quantity: request.quantity,
            createdAt: request.createdAt,
            priority: priorityOf(request),
            dueAt: dueAt("print_request", request.createdAt),
            assignee: printAssignees.get(request.id) ?? null,
            digitalModel: digitalModel
              ? { id: digitalModel.id, title: digitalModel.title }
              : null,
          };
        }),
      },
      models: {
        total: modelTotal,
        items: modelItems.map((model) => {
          const seller = model.get("seller") as User | undefined;

          return {
            id: model.id,
            title: model.title,
            createdAt: model.createdAt,
            seller: seller ? { id: seller.id, name: seller.name } : null,
          };
        }),
      },
      users: { total: userTotal, sellers: sellerTotal, admins: adminTotal },
    };
  }
}
