import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { SUPPORT_SUBJECTS } from "../models/SupportRequest";
import { SupportRequestService } from "../services/supportRequestService";
import {
  optionalTrimmedString,
  requireEmail,
  requireEnumValue,
  requireTrimmedString,
} from "../validation/input";

const NAME_MAX = 120;
const MESSAGE_MIN = 20;
const MESSAGE_MAX = 4000;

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
}
