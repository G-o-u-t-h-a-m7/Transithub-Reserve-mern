import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import ai from "./config/gemini.js";
import errorHandler from "./middleware/errorHandler.js";
import originGuard from "./middleware/originGuard.js";
import aiRouter from "./route/aiRouter.js";
import authRouter from "./route/authRouter.js";
import busRouter from "./route/busRouter.js";
import routeRouter from "./route/routeRouter.js";
import scheduleRouter from "./route/scheduleRouter.js";

const app = express();
app.set("ai", ai);

if (process.env.NODE_ENV === "production" || process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

// Enforce HTTPS in production (behind Render/reverse proxy TLS termination)
if (process.env.NODE_ENV === "production") {
  app.use((req, res, next) => {
    const proto = req.get("x-forwarded-proto");
    const isHttps = req.secure || proto === "https";
    if (isHttps) return next();
    if (req.method === "GET" || req.method === "HEAD") {
      return res.redirect(301, `https://${req.get("host")}${req.originalUrl}`);
    }
    return res.status(403).json({ message: "HTTPS is required in production" });
  });
}

app.use(
  helmet({
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
    },
  })
);
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origin is not allowed"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/api", originGuard(allowedOrigins));

app.get("/api/health", (_req, res) => {
  const database = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  const status = database === "connected" ? 200 : 503;
  res.status(status).json({ status: status === 200 ? "ok" : "unavailable", database });
});

app.use("/api/auth", authRouter);
app.use("/api/buses", busRouter);
app.use("/api/routes", routeRouter);
app.use("/api/schedules", scheduleRouter);
app.use("/api/ai", aiRouter);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use(errorHandler);

export default app;
