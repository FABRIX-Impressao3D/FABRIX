import { Router } from "express";
import { NewsletterController } from "../controllers/newsletterController";

const newsletterRoutes = Router();
const newsletterController = new NewsletterController();

// Públicas: quem se inscreve pela Home não tem conta.
newsletterRoutes.post("/subscribe", newsletterController.subscribe);
newsletterRoutes.post("/confirm", newsletterController.confirm);
newsletterRoutes.post("/unsubscribe", newsletterController.unsubscribe);

export { newsletterRoutes };
