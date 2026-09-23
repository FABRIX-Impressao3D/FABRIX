import { Router } from "express";

const healthRoutes = Router();

healthRoutes.get("/", (_req, res) => {
  return res.status(200).json({
    status: "ok",
    message: "FABRIX API está rodando",
  });
});

export { healthRoutes };
