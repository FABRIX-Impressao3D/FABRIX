import { Model, ModelStatic } from "sequelize";
import { AppError } from "../errors/AppError";

export class BaseService<TModel extends Model> {
  protected readonly model: ModelStatic<TModel>;

  constructor(model: ModelStatic<TModel>) {
    this.model = model;
  }

  public async getAll(): Promise<TModel[]> {
    return this.model.findAll();
  }

  public async getById(id: string): Promise<TModel> {
    const item = await this.model.findByPk(id);

    if (!item) {
      throw new AppError("Registro não encontrado.", 404);
    }

    return item;
  }
}
