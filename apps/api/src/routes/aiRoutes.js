import express from "express";
import { generateDailySummary, generateRoleplayTurn } from "../services/geminiService.js";

export const aiRouter = express.Router();

aiRouter.post("/roleplay", async (req, res, next) => {
  try {
    const result = await generateRoleplayTurn(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

aiRouter.post("/daily-summary", async (req, res, next) => {
  try {
    const result = await generateDailySummary(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

