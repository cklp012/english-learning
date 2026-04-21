import { query } from "../db/index.js";
import { calculateNextReview } from "./srs.js";

async function assertCardAccessible(userId, cardId) {
  const result = await query(
    `
      SELECT c.id
      FROM cards c
      INNER JOIN scenarios s ON s.id = c.scenario_id
      WHERE c.id = $2
        AND (s.user_id IS NULL OR s.user_id = $1)
    `,
    [userId, cardId]
  );

  if (!result.rows[0]) {
    const error = new Error("Card not found");
    error.statusCode = 404;
    throw error;
  }
}

export async function recordCardReview(userId, cardId, result, wasNew = false) {
  await assertCardAccessible(userId, cardId);

  const progressResult = await query(
    "SELECT * FROM user_card_progress WHERE user_id = $1 AND card_id = $2",
    [userId, cardId]
  );

  const currentProgress = progressResult.rows[0] || null;
  const next = calculateNextReview(currentProgress, result);

  if (currentProgress) {
    await query(
      `
        UPDATE user_card_progress
        SET repetitions = $3,
            ease_factor = $4,
            interval_days = $5,
            next_review_at = $6,
            last_reviewed_at = NOW(),
            lapses = $7,
            last_result = $8,
            updated_at = NOW()
        WHERE user_id = $1 AND card_id = $2
      `,
      [
        userId,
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
          user_id,
          card_id,
          repetitions,
          ease_factor,
          interval_days,
          next_review_at,
          last_reviewed_at,
          lapses,
          last_result
        )
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7, $8)
      `,
      [
        userId,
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
      INSERT INTO review_events (user_id, card_id, result, was_new)
      VALUES ($1, $2, $3, $4)
    `,
    [userId, cardId, result, wasNew]
  );

  return next;
}

export async function markCardState(userId, cardId, manualState) {
  await assertCardAccessible(userId, cardId);

  const progressResult = await query(
    "SELECT * FROM user_card_progress WHERE user_id = $1 AND card_id = $2",
    [userId, cardId]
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
        SET manual_state = $3,
            updated_at = NOW()
        WHERE user_id = $1 AND card_id = $2
      `,
      [userId, cardId, normalizedState]
    );
  } else {
    await query(
      `
        INSERT INTO user_card_progress (
          user_id,
          card_id,
          repetitions,
          ease_factor,
          interval_days,
          next_review_at,
          manual_state
        )
        VALUES ($1, $2, 0, 2.50, 0, NOW(), $3)
      `,
      [userId, cardId, normalizedState]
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
