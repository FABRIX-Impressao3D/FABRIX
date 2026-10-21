import { Category } from "../models/Category";
import { BaseService } from "./baseService";

export class CategoryService extends BaseService<Category> {
  constructor() {
    super(Category);
  }

  public async getAll(): Promise<Category[]> {
    return this.model.findAll({
      // Ordem de exibição (sort_order); nome só desempata.
      order: [
        ["sortOrder", "ASC"],
        ["name", "ASC"],
      ],
    });
  }
}
