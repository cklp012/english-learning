import { query } from "../db/index.js";
import { calculateNextReview } from "./srs.js";

export async function recordCardReview(cardId, result, wasNew = false) {
  const progressResult = await query(
    "SELECT * FROM user_card_progress WHERE card_id = $1",
    [cardId]
  );

  const currentProgress = progressResult.rows[0] || null;
  const next = calculateNextReview(currentProgress, result);

  if (currentProgress) {
    await query(
      `
        UPDATE user_card_progress
        SET repetitions = $2,
            ease_factor = $3,
            interval_days = $4,
            next_review_at = $5,
            last_reviewed_at = NOW(),
            lapses = $6,
            last_result = $7,
            updated_at = NOW()
        WHERE card_id = $1
      `,
      [
        cardId,
        next.repetitions,
        next.easeFactor,
        next.intervalDays,
        next.nextReviewAt.toISOString(),
        next.lapses,
        result
      ]
    );
  } else {
    await query(
      `
        INSERT INTO user_card_progress (
          card_id,
          repetitions,
          ease_factor,
          interval_days,
          next_review_at,
          last_reviewed_at,
          lapses,
          last_result
        )
        VALUES ($1, $2, $3, $4, $5, NOW(), $6, $7)
      `,
      [
        cardId,
        next.repetitions,
        next.easeFactor,
        next.intervalDays,
        next.nextReviewAt.toISOString(),
        next.lapses,
        result
      ]
    );
  }

  await query(
    `
      INSERT INTO review_events (card_id, result, was_new)
      VALUES ($1, $2, $3)
    `,
    [cardId, result, wasNew]
  );

  return next;
}

export async function markCardState(cardId, manualState) {
  const progressResult = await query(
    "SELECT * FROM user_card_progress WHERE card_id = $1",
    [cardId]
  );

  const currentProgress = progressResult.rows[0] || null;
  const normalizedState =
    manualState === "mastered" || manualState === "review" ? manualState : null;

  if (!currentProgress && !normalizedState) {
    return { manualState: null };
  }

  if (currentProgress) {
    await query(
      `
        UPDATE user_card_progress
        SET manual_state = $2,
            updated_at = NOW()
        WHERE card_id = $1
      `,
      [cardId, normalizedState]
    );
  } else {
    await query(
      `
        INSERT INTO user_card_progress (
          card_id,
          repetitions,
          ease_factor,
          interval_days,
          next_review_at,
          manual_state
        )
        VALUES ($1, 0, 2.50, 0, NOW(), $2)
      `,
      [cardId, normalizedState]
    );
  }

  return { manualState: normalizedState };
}

export async function getJudgmentQuestions(limit = 5) {
  const result = await query(
    `
      SELECT
        j.id,
        j.prompt,
        j.choices,
        s.slug AS scenario_slug,
        s.title AS scenario_title
      FROM judgment_items j
      INNER JOIN scenarios s ON s.id = j.scenario_id
      ORDER BY RANDOM()
      LIMIT $1
    `,
    [limit]
  );

  return result.rows.map((row) => ({
    id: row.id,
    prompt: row.prompt,
    choices: row.choices,
    scenario: {
      slug: row.scenario_slug,
      title: row.scenario_title
    }
  }));
}

export async function getJudgmentItemById(id) {
  const result = await query(
    `
      SELECT
        j.*,
        s.slug AS scenario_slug,
        s.title AS scenario_title
      FROM judgment_items j
      INNER JOIN scenarios s ON s.id = j.scenario_id
      WHERE j.id = $1
    `,
    [id]
  );

  return result.rows[0] || null;
}
