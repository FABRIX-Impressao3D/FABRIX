import { Router } from "express";
import { sequelize } from "../config/database";

const healthRoutes = Router();

healthRoutes.get("/", (_req, res) => {
  return res.status(200).json({
    status: "ok",
    service: "fabrix-api",
    requestId: res.locals.requestId,
  });
});

healthRoutes.get("/ready", async (_req, res) => {
  try {
    await sequelize.authenticate();

    return res.status(200).json({
      status: "ready",
      database: "connected",
      requestId: res.locals.requestId,
    });
  } catch {
    return res.status(503).json({
      status: "unavailable",
      database: "disconnected",
      requestId: res.locals.requestId,
    });
  }
});

export { healthRoutes };