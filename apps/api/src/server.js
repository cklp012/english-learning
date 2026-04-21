import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { bootstrapDatabase } from "./services/bootstrapService.js";
import { requireAuth } from "./middleware/auth.js";
import { authRouter } from "./routes/authRoutes.js";
import { sessionRouter } from "./routes/sessionRoutes.js";
import { exerciseRouter } from "./routes/exerciseRoutes.js";
import { aiRouter } from "./routes/aiRoutes.js";

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (config.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin not allowed by CORS: ${origin}`));
    }
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/session", requireAuth, sessionRouter);
app.use("/api/exercises", requireAuth, exerciseRouter);
app.use("/api/ai", requireAuth, aiRouter);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.statusCode || 500).json({
    error: "Internal server error",
    details: error.message
  });
});

async function start() {
  await bootstrapDatabase();
  app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
