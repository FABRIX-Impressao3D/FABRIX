import { Request, Response } from "express";
import { NewsletterService } from "../services/newsletterService";
import { requireEmail, requireTrimmedString } from "../validation/input";

export class NewsletterController {
  private readonly newsletterService = new NewsletterService();

  public subscribe = async (req: Request, res: Response) => {
    const email = requireEmail(req.body?.email, "Informe um e-mail válido.");

    await this.newsletterService.subscribe(email);

    res.status(202).json({
      data: {
        message:
          "Se o e-mail puder ser inscrito, enviaremos um link para confirmar a inscrição.",
      },
    });
  };

  public confirm = async (req: Request, res: Response) => {
    const token = requireTrimmedString(
      req.body?.token,
      "O token é obrigatório.",
    );

    await this.newsletterService.confirm(token);

    res.status(204).send();
  };

  public unsubscribe = async (req: Request, res: Response) => {
    const token = requireTrimmedString(
      req.body?.token,
      "O token é obrigatório.",
    );

    await this.newsletterService.unsubscribe(token);

    res.status(204).send();
  };
}
