import { healthRoutes } from "./routes/healthRoutes";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import { userRoutes } from "./routes/userRoutes";
import express from "express";

const app = express();

app.use(express.json());

app.use("/health", healthRoutes);
app.use("/api/users", userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
