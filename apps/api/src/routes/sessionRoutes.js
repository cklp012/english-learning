import express from "express";
import {
  createWordbook,
  getScenarioDetail,
  getTodaySession,
  listScenarioLibrary
} from "../services/sessionService.js";
import { markCardState, recordCardReview } from "../services/exerciseService.js";

export const sessionRouter = express.Router();

sessionRouter.get("/today", async (_req, res, next) => {
  try {
    const session = await getTodaySession();
    res.json(session);
  } catch (error) {
    next(error);
  }
});

sessionRouter.get("/library", async (_req, res, next) => {
  try {
    const scenarios = await listScenarioLibrary();
    res.json({ scenarios });
  } catch (error) {
    next(error);
  }
});

sessionRouter.get("/scenarios/:slug", async (req, res, next) => {
  try {
    const scenario = await getScenarioDetail(req.params.slug);

    if (!scenario) {
      res.status(404).json({ error: "Scenario not found" });
      return;
    }

    res.json({ scenario });
  } catch (error) {
    next(error);
  }
});

sessionRouter.post("/review", async (req, res, next) => {
  try {
    const { cardId, result, wasNew } = req.body;
    const update = await recordCardReview(cardId, result, Boolean(wasNew));
    res.json({ update });
  } catch (error) {
    next(error);
  }
});

sessionRouter.post("/cards/:cardId/mark", async (req, res, next) => {
  try {
    const result = await markCardState(Number(req.params.cardId), req.body.state);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

sessionRouter.post("/books", async (req, res, next) => {
  try {
    const result = await createWordbook(req.body.name, req.body.rows);

    if (!result.book) {
      res.status(400).json({
        error: "No valid rows found in the uploaded file."
      });
      return;
    }

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
