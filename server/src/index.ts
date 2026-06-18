import "dotenv/config";
import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { categoriesRouter } from "./routes/categories";
import { servicesRouter } from "./routes/services";
import { ordersRouter } from "./routes/orders";
import { vendorRouter } from "./routes/vendor";
import { adminRouter } from "./routes/admin";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/auth", authRouter);
app.use("/categories", categoriesRouter);
app.use("/services", servicesRouter);
app.use("/orders", ordersRouter);
app.use("/vendor", vendorRouter);
app.use("/admin", adminRouter);

// Central error handler — never leak stack traces to clients.
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
