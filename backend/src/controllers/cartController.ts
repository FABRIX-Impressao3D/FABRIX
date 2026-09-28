import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { CartService } from "../services/cartService";

export class CartController {
  private readonly cartService: CartService;

  constructor() {
    this.cartService = new CartService();
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado", 401);
    }

    return req.userId;
  }

  public getCart = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const cart = await this.cartService.getCart(userId);

    return res.status(200).json({
      data: cart,
    });
  };

  public addItem = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const { digitalModelId } = req.body;

    if (typeof digitalModelId !== "string" || !digitalModelId.trim()) {
      throw new AppError(
        "O identificador do modelo digital é obrigatório.",
        400,
      );
    }

    const cart = await this.cartService.addItem(userId, digitalModelId.trim());

    return res.status(201).json({
      data: cart,
    });
  };

  public removeItem = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const { id } = req.params;

    if (typeof id !== "string" || !id.trim()) {
      throw new AppError("ID do item inválido.", 400);
    }

    const cart = await this.cartService.removeItem(userId, id.trim());

    return res.status(200).json({
      data: cart,
    });
  };

  public clearCart = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const cart = await this.cartService.clearCart(userId);

    return res.status(200).json({
      data: cart,
    });
  };
}
