import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorEnvelope } from "./http/envelope.js";
import { requestId } from "./http/requestId.js";
import { healthRouter } from "./routes/health.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(requestId);

  app.use(healthRouter);

  app.use((req, res) => {
    res.status(404).json(errorEnvelope(req, "NOT_FOUND", "Route not found."));
  });

  return app;
}
