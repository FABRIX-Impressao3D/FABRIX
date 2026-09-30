import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import { digitalModelRoutes } from "./routes/digitalModelRoutes";
import { healthRoutes } from "./routes/healthRoutes";
import { userRoutes } from "./routes/userRoutes";
import { authRoutes } from "./routes/authRoutes";
import { categoryRoutes } from "./routes/categoryRoutes";
import { cartRoutes } from "./routes/cartRoutes";
import { orderRoutes } from "./routes/orderRoutes";
import { paymentRoutes } from "./routes/paymentRoutes";
import { purchaseRoutes } from "./routes/purchaseRoutes";
import { printRequestRoutes } from "./routes/printRequestRoutes";
import { sellerApplicationRoutes } from "./routes/sellerApplicationRoutes";
import { uploadRoutes } from "./routes/uploadRoutes";
import express from "express";

const app = express();

app.use(express.json());

app.use("/health", healthRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/digital-models", digitalModelRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/print-requests", printRequestRoutes);
app.use("/api/seller-applications", sellerApplicationRoutes);
app.use("/api/uploads", uploadRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
