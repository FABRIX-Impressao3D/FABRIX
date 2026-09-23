import type { Request, Response } from "express";
import type { Model } from "sequelize";
import { BaseService } from "../services/baseService";
import { AppError } from "../errors/AppError";

export class BaseController<TModel extends Model> {
  constructor(protected readonly service: BaseService<TModel>) {}

  protected serialize(item: TModel): unknown {
    return item.toJSON();
  }

  public getAll = async (_req: Request, res: Response) => {
    const items = await this.service.getAll();

    return res.status(200).json({
      data: items.map((item) => this.serialize(item)),
    });
  };

  public getById = async (req: Request, res: Response) => {
    const { id } = req.params;

    if (typeof id !== "string") {
      throw new AppError("Identificador inválido", 400);
    }

    const item = await this.service.getById(id);

    return res.status(200).json({
      data: this.serialize(item),
    });
  };
}
