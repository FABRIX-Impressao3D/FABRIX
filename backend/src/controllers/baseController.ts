import { Request, Response } from "express";
import { Model } from "sequelize";
import { BaseService } from "../services/baseService";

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
    const item = await this.service.getById(req.params.id);

    return res.status(200).json({
      data: this.serialize(item),
    });
  };
}
