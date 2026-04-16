import express from "express";
import { getJudgmentItemById, getJudgmentQuestions } from "../services/exerciseService.js";
import { explainWrongAnswer } from "../services/geminiService.js";

export const exerciseRouter = express.Router();

exerciseRouter.get("/judgment", async (req, res, next) => {
  try {
    const count = Number(req.query.count || 5);
    const questions = await getJudgmentQuestions(count);
    res.json({ questions });
  } catch (error) {
    next(error);
  }
});

exerciseRouter.post("/judgment/:id/answer", async (req, res, next) => {
  try {
    const item = await getJudgmentItemById(Number(req.params.id));

    if (!item) {
      res.status(404).json({ error: "Question not found" });
      return;
    }

    const selectedIndex = Number(req.body.selectedIndex);
    const isCorrect = selectedIndex === item.correct_index;
    const aiExplanation = isCorrect
      ? null
      : await explainWrongAnswer({
          prompt: item.prompt,
          choices: item.choices,
          selectedIndex,
          correctIndex: item.correct_index,
          explanation: item.explanation
        });

    res.json({
      isCorrect,
      correctIndex: item.correct_index,
      explanation: item.explanation,
      aiExplanation
    });
  } catch (error) {
    next(error);
  }
});

