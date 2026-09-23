import express from "express";
import { healthRoutes } from "./routes/healthRoutes";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

const app = express();

app.use(express.json());

app.use("/health", healthRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
