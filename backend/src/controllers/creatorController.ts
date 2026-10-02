import { Request, Response } from "express";
import { CreatorService } from "../services/creatorService";
import { requireUuid } from "../validation/input";

export class CreatorController {
  private readonly creatorService = new CreatorService();

  public getById = async (req: Request, res: Response) => {
    const creatorId = requireUuid(
      req.params.id,
      "Identificador do criador inválido.",
    );

    const creator = await this.creatorService.getPublicProfile(creatorId);

    return res.status(200).json({
      data: creator,
    });
  };
}
