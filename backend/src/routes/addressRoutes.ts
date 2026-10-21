import { Router } from "express";
import { AddressController } from "../controllers/addressController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { cepLookupLimiter } from "../middlewares/rateLimiters";

const addressRoutes = Router();
const addressController = new AddressController();
const authMiddleware = new AuthMiddleware();

addressRoutes.use(authMiddleware.authenticate);

// Antes de "/:id" para "cep" não ser lido como identificador.
addressRoutes.get("/cep/:cep", cepLookupLimiter, addressController.lookupCep);

addressRoutes.get("/", addressController.list);
addressRoutes.post("/", addressController.create);
addressRoutes.patch("/:id", addressController.update);
addressRoutes.delete("/:id", addressController.remove);

export { addressRoutes };
