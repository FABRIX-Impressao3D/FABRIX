import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import {
  SUPPORT_REQUEST_STATUSES,
  SUPPORT_SUBJECTS,
  SupportRequest,
} from "../models/SupportRequest";
import { User } from "../models/User";
import {
  formatSupportProtocol,
  SupportRequestService,
} from "../services/supportRequestService";
import {
  optionalTrimmedString,
  requireEmail,
  requireEnumValue,
  requireTrimmedString,
  requireUuid,
} from "../validation/input";
import { parsePositiveInt } from "./sellerDashboardController";

const NAME_MAX = 120;
const MESSAGE_MIN = 20;
const MESSAGE_MAX = 4000;
const EXCERPT_LENGTH = 140;
const NOTE_MAX = 500;

export class SupportRequestController {
  private readonly supportRequestService = new SupportRequestService();

  public create = async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body ?? {};

    // Uma linha só: o nome vai para o assunto do e-mail da equipe.
    const name = requireTrimmedString(body.name, "Informe seu nome.").replace(
      /\s+/g,
      " ",
    );

    if (name.length > NAME_MAX) {
      throw new AppError(
        `O nome pode ter no máximo ${NAME_MAX} caracteres.`,
        400,
      );
    }

    const email = requireEmail(body.email, "Informe um e-mail válido.");
    const subject = requireEnumValue(
      body.subject,
      SUPPORT_SUBJECTS,
      "Escolha um assunto válido.",
    );
    const orderReference = optionalTrimmedString(
      body.orderReference,
      40,
      "O número do pedido pode ter no máximo 40 caracteres.",
    );
    const message = requireTrimmedString(body.message, "Escreva sua mensagem.");

    if (message.length < MESSAGE_MIN || message.length > MESSAGE_MAX) {
      throw new AppError(
        `A mensagem deve ter entre ${MESSAGE_MIN} e ${MESSAGE_MAX} caracteres.`,
        400,
      );
    }

    if (body.consent !== true) {
      throw new AppError(
        "Autorize o uso dos dados para podermos responder ao contato.",
        400,
      );
    }

    const result = await this.supportRequestService.create({
      userId: req.userId ?? null,
      name,
      email,
      subject,
      orderReference,
      message,
    });

    res.status(201).json({ data: result });
  };

  // ----- Admin -----

  private serialize(request: SupportRequest) {
    return {
      id: request.id,
      protocol: formatSupportProtocol(request.id),
      userId: request.userId,
      name: request.name,
      email: request.email,
      subject: request.subject,
      orderReference: request.orderReference,
      status: request.status,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
  }

  private optionalEnum<T extends string>(
    value: unknown,
    allowed: readonly T[],
    message: string,
  ): T | null {
    return typeof value === "string" && value
      ? requireEnumValue(value, allowed, message)
      : null;
  }

  public adminList = async (req: AuthenticatedRequest, res: Response) => {
    const q =
      typeof req.query.q === "string" && req.query.q.trim()
        ? req.query.q.trim().slice(0, 100)
        : null;

    const result = await this.supportRequestService.list({
      status: this.optionalEnum(
        req.query.status,
        SUPPORT_REQUEST_STATUSES,
        "Status inválido.",
      ),
      subject: this.optionalEnum(
        req.query.subject,
        SUPPORT_SUBJECTS,
        "Assunto inválido.",
      ),
      q,
      page: parsePositiveInt(req.query.page, 1, 100000),
      limit: parsePositiveInt(req.query.limit, 20, 100),
    });

    return res.status(200).json({
      data: result.items.map((request) => ({
        ...this.serialize(request),
        excerpt:
          request.message.length > EXCERPT_LENGTH
            ? `${request.message.slice(0, EXCERPT_LENGTH).trimEnd()}…`
            : request.message,
      })),
      pagination: result.pagination,
      counts: result.counts,
    });
  };

  public adminGet = async (req: AuthenticatedRequest, res: Response) => {
    const id = requireUuid(req.params.id, "Identificador do chamado inválido.");
    const { request, history } = await this.supportRequestService.getById(id);
    const account = request.get("user") as User | undefined;

    return res.status(200).json({
      data: {
        ...this.serialize(request),
        message: request.message,
        consentedAt: request.consentedAt,
        account: account
          ? { id: account.id, name: account.name, email: account.email }
          : null,
        history: history.map((entry) => {
          const actor = entry.get("actor") as User | undefined;

          return {
            id: entry.id,
            summary: entry.summary,
            actor: actor ? { id: actor.id, name: actor.name } : null,
            metadata: entry.metadata,
            createdAt: entry.createdAt,
          };
        }),
      },
    });
  };

  public adminUpdate = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const id = requireUuid(req.params.id, "Identificador do chamado inválido.");
    const status = requireEnumValue(
      req.body?.status,
      SUPPORT_REQUEST_STATUSES,
      "Status inválido.",
    );
    const note = optionalTrimmedString(
      req.body?.note,
      NOTE_MAX,
      `A observação pode ter no máximo ${NOTE_MAX} caracteres.`,
    );

    const request = await this.supportRequestService.updateStatus(
      id,
      status,
      note,
      req.userId,
    );

    return res.status(200).json({ data: this.serialize(request) });
  };
}
