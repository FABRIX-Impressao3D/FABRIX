import { Router } from "express";
import { CreatorController } from "../controllers/creatorController";

const creatorRoutes = Router();
const creatorController = new CreatorController();

creatorRoutes.get("/:id/models", creatorController.getModels);
creatorRoutes.get("/:id", creatorController.getById);

export { creatorRoutes };
