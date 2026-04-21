import { query } from "../db/index.js";
import { getMemoryStrength } from "./srs.js";

function inferCardType(english) {
  return english.includes(" ") ? "expression" : "vocabulary";
}

function mapCard(row) {
  return {
    id: row.id,
    slug: row.slug,
    type: row.type,
    english: row.title,
    title: row.title,
    chinese: row.translation,
    translation: row.translation,
    usageScene: row.usage_context,
    usageContext: row.usage_context,
    exampleEn: row.example,
    example: row.example,
    exampleZh: row.example_translation,
    exampleTranslation: row.example_translation,
    lessNatural: row.textbook_version,
    cultureNote: row.culture_note,
    textbookVersion: row.textbook_version,
    moreNatural: row.natural_version,
    naturalVersion: row.natural_version,
    scenario: {
      slug: row.scenario_slug,
      title: row.scenario_title,
      subtitle: row.scenario_subtitle,
      description: row.scenario_description
    },
    progress:
      row.repetitions === null
        ? null
        : {
            repetitions: row.repetitions,
            easeFactor: Number(row.ease_factor),
            intervalDays: row.interval_days,
            nextReviewAt: row.next_review_at,
            lastReviewedAt: row.last_reviewed_at,
            lapses: row.lapses,
            lastResult: row.last_result,
            manualState: row.manual_state,
            memoryStrength: getMemoryStrength(row)
          }
  };
}

export async function getTodaySession(
  userId,
  { newCardLimit = 4, dueCardLimit = 8 } = {}
) {
  const dueCardsResult = await query(
    `
      SELECT
        c.*,
        s.slug AS scenario_slug,
        s.title AS scenario_title,
        s.subtitle AS scenario_subtitle,
        s.description AS scenario_description,
        p.repetitions,
        p.ease_factor,
        p.interval_days,
        p.next_review_at,
        p.last_reviewed_at,
        p.lapses,
        p.last_result,
        p.manual_state
      FROM cards c
      INNER JOIN scenarios s ON s.id = c.scenario_id
      INNER JOIN user_card_progress p ON p.card_id = c.id AND p.user_id = $1
      WHERE (s.user_id IS NULL OR s.user_id = $1)
        AND p.next_review_at <= NOW()
      ORDER BY p.next_review_at ASC, c.id ASC
      LIMIT $2
    `,
    [userId, dueCardLimit]
  );

  const newCardsResult = await query(
    `
      SELECT
        c.*,
        s.slug AS scenario_slug,
        s.title AS scenario_title,
        s.subtitle AS scenario_subtitle,
        s.description AS scenario_description,
        NULL::int AS repetitions,
        NULL::numeric AS ease_factor,
        NULL::int AS interval_days,
        NULL::timestamptz AS next_review_at,
        NULL::timestamptz AS last_reviewed_at,
        NULL::int AS lapses,
        NULL::text AS last_result,
        NULL::text AS manual_state
      FROM cards c
      INNER JOIN scenarios s ON s.id = c.scenario_id
      LEFT JOIN user_card_progress p ON p.card_id = c.id AND p.user_id = $1
      WHERE (s.user_id IS NULL OR s.user_id = $1)
        AND p.card_id IS NULL
      ORDER BY c.id ASC
      LIMIT $2
    `,
    [userId, newCardLimit]
  );

  const statsResult = await query(
    `
      SELECT
        (
          SELECT COUNT(*)::int
          FROM user_card_progress p
          INNER JOIN cards c ON c.id = p.card_id
          INNER JOIN scenarios s ON s.id = c.scenario_id
          WHERE p.user_id = $1
            AND (s.user_id IS NULL OR s.user_id = $1)
            AND p.next_review_at <= NOW()
        ) AS due_count,
        (
          SELECT COUNT(*)::int
          FROM cards c
          INNER JOIN scenarios s ON s.id = c.scenario_id
          LEFT JOIN user_card_progress p ON p.card_id = c.id AND p.user_id = $1
          WHERE (s.user_id IS NULL OR s.user_id = $1)
            AND p.card_id IS NULL
        ) AS unseen_count,
        (
          SELECT COUNT(*)::int
          FROM review_events r
          INNER JOIN cards c ON c.id = r.card_id
          INNER JOIN scenarios s ON s.id = c.scenario_id
          WHERE r.user_id = $1
            AND (s.user_id IS NULL OR s.user_id = $1)
            AND r.reviewed_at::date = CURRENT_DATE
        ) AS today_reviews
    `,
    [userId]
  );

  return {
    stats: statsResult.rows[0],
    dueCards: dueCardsResult.rows.map(mapCard),
    newCards: newCardsResult.rows.map(mapCard),
    focusScenarios: Array.from(
      new Set(
        [...dueCardsResult.rows, ...newCardsResult.rows].map((row) => row.scenario_title)
      )
    )
  };
}

export async function listScenarioLibrary(userId) {
  const result = await query(
    `
      SELECT
        s.id,
        s.slug,
        s.title,
        s.subtitle,
        s.description,
        s.roleplay_config,
        COUNT(c.id)::int AS card_count,
        COUNT(*) FILTER (WHERE p.manual_state = 'mastered')::int AS mastered_count,
        COUNT(*) FILTER (WHERE p.manual_state = 'review')::int AS review_count
      FROM scenarios s
      LEFT JOIN cards c ON c.scenario_id = s.id
      LEFT JOIN user_card_progress p ON p.card_id = c.id AND p.user_id = $1
      WHERE s.user_id IS NULL OR s.user_id = $1
      GROUP BY s.id
      ORDER BY CASE WHEN s.user_id IS NULL THEN 0 ELSE 1 END, s.id ASC
    `,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    roleplay: row.roleplay_config,
    cardCount: row.card_count,
    masteredCount: row.mastered_count,
    reviewCount: row.review_count
  }));
}

export async function getScenarioDetail(slug, userId) {
  const scenarioResult = await query(
    `
      SELECT id, slug, title, subtitle, description, roleplay_config
      FROM scenarios
      WHERE slug = $1
        AND (user_id IS NULL OR user_id = $2)
    `,
    [slug, userId]
  );

  const scenario = scenarioResult.rows[0];
  if (!scenario) {
    return null;
  }

  const cardsResult = await query(
    `
      SELECT
        c.*,
        s.slug AS scenario_slug,
        s.title AS scenario_title,
        s.subtitle AS scenario_subtitle,
        s.description AS scenario_description,
        p.repetitions,
        p.ease_factor,
        p.interval_days,
        p.next_review_at,
        p.last_reviewed_at,
        p.lapses,
        p.last_result,
        p.manual_state
      FROM cards c
      INNER JOIN scenarios s ON s.id = c.scenario_id
      LEFT JOIN user_card_progress p ON p.card_id = c.id AND p.user_id = $2
      WHERE s.slug = $1
        AND (s.user_id IS NULL OR s.user_id = $2)
      ORDER BY c.id ASC
    `,
    [slug, userId]
  );

  const cards = cardsResult.rows.map(mapCard);
  const masteredCount = cards.filter(
    (card) => card.progress?.manualState === "mastered"
  ).length;
  const reviewCount = cards.filter(
    (card) => card.progress?.manualState === "review"
  ).length;

  return {
    slug: scenario.slug,
    title: scenario.title,
    subtitle: scenario.subtitle,
    description: scenario.description,
    roleplay: scenario.roleplay_config,
    cards,
    stats: {
      total: cards.length,
      mastered: masteredCount,
      review: reviewCount,
      unmarked: cards.length - masteredCount - reviewCount
    }
  };
}

export async function createWordbook(userId, name, rows) {
  const trimmedName = String(name || "").trim() || "My Wordbook";
  const validRows = [];
  let skippedCount = 0;
  const importedRows = Array.isArray(rows) ? rows : [];

  for (const row of importedRows) {
    const english = String(row.english || "").trim();
    const chinese = String(row.chinese || "").trim();
    const exampleEn = String(row.example_en || "").trim();
    const exampleZh = String(row.example_zh || "").trim();

    if (!english || !chinese || !exampleEn || !exampleZh) {
      skippedCount += 1;
      continue;
    }

    validRows.push({
      english,
      chinese,
      exampleEn,
      exampleZh,
      usageScene: String(row.usage_scene || "").trim(),
      lessNatural: String(row.less_natural || "").trim(),
      moreNatural: String(row.more_natural || "").trim()
    });
  }

  if (!validRows.length) {
    return {
      book: null,
      importedCount: 0,
      skippedCount
    };
  }

  const slug = `wordbook-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;

  const insertedScenario = await query(
    `
      INSERT INTO scenarios (slug, user_id, title, subtitle, description, roleplay_config)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `,
    [
      slug,
      userId,
      trimmedName,
      "Custom Wordbook",
      "A personal wordbook imported from Excel.",
      JSON.stringify({})
    ]
  );

  const scenarioId = insertedScenario.rows[0].id;

  for (const [index, row] of validRows.entries()) {
    await query(
      `
        INSERT INTO cards (
          slug,
          scenario_id,
          type,
          title,
          translation,
          usage_context,
          example,
          example_translation,
          culture_note,
          textbook_version,
          natural_version,
          notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NULL, $9, $10, $11)
      `,
      [
        `${slug}-card-${String(index + 1).padStart(4, "0")}`,
        scenarioId,
        inferCardType(row.english),
        row.english,
        row.chinese,
        row.usageScene,
        row.exampleEn,
        row.exampleZh,
        row.lessNatural || null,
        row.moreNatural || null,
        JSON.stringify({})
      ]
    );
  }

  const book = await getScenarioDetail(slug, userId);

  return {
    book,
    importedCount: validRows.length,
    skippedCount
  };
}
