import { Request, Response } from "express";
import { Category } from "../models/Category";
import { CategoryService } from "../services/categoryService";
import { BaseController } from "./baseController";

export class CategoryController extends BaseController<Category> {
  private readonly categoryService: CategoryService;

  constructor() {
    const categoryService = new CategoryService();

    super(categoryService);

    this.categoryService = categoryService;
  }

  protected serialize(category: Category) {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }

  public getAll = async (_req: Request, res: Response) => {
    const categories = await this.categoryService.getAll();

    return res.status(200).json({
      data: categories.map((category) => this.serialize(category)),
    });
  };
}
