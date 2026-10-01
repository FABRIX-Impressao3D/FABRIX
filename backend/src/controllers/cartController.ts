import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { CartService } from "../services/cartService";
import { requireUuid } from "../validation/input";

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

    const normalizedDigitalModelId = requireUuid(
      digitalModelId,
      "O identificador do modelo digital é obrigatório.",
    );
    const cart = await this.cartService.addItem(
      userId,
      normalizedDigitalModelId,
    );

    return res.status(201).json({
      data: cart,
    });
  };

  public removeItem = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const { id } = req.params;

    const normalizedId = requireUuid(id, "ID do item inválido.");
    const cart = await this.cartService.removeItem(userId, normalizedId);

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
