import { Router } from "express";
import { checkDatabase } from "../db/pool.js";
import { errorEnvelope, successEnvelope } from "../http/envelope.js";

export const healthRouter = Router();

healthRouter.get("/health", async (req, res) => {
  try {
    await checkDatabase();
    res.json(
      successEnvelope(req, {
        status: "ok",
        database: "ok"
      })
    );
  } catch {
    res.status(503).json(
      errorEnvelope(req, "DATABASE_UNAVAILABLE", "Database connection failed.")
    );
  }
});
