import { query } from "../db/index.js";
import { schemaSql } from "../db/schema.js";
import { americanLifeCollection, scenarioCatalog } from "../content/catalog.js";

export async function bootstrapDatabase() {
  await query(schemaSql);

  const existingDefault = await query(
    `
      SELECT
        s.id,
        COUNT(c.id)::int AS card_count
      FROM scenarios s
      LEFT JOIN cards c ON c.scenario_id = s.id
      WHERE s.slug = $1
      GROUP BY s.id
    `,
    [americanLifeCollection.slug]
  );

  const current = existingDefault.rows[0] || null;
  if (current && current.card_count === americanLifeCollection.cards.length) {
    return;
  }

  if (current) {
    await query(
      `
        DELETE FROM review_events
        WHERE card_id IN (
          SELECT id FROM cards WHERE scenario_id = $1
        )
      `,
      [current.id]
    );
    await query(
      `
        DELETE FROM user_card_progress
        WHERE card_id IN (
          SELECT id FROM cards WHERE scenario_id = $1
        )
      `,
      [current.id]
    );
    await query("DELETE FROM judgment_items WHERE scenario_id = $1", [current.id]);
    await query("DELETE FROM cards WHERE scenario_id = $1", [current.id]);
    await query("DELETE FROM scenarios WHERE id = $1", [current.id]);
  }

  for (const scenario of scenarioCatalog) {
    const insertedScenario = await query(
      `
        INSERT INTO scenarios (slug, title, subtitle, description, roleplay_config)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `,
      [
        scenario.slug,
        scenario.title,
        scenario.subtitle,
        scenario.description,
        JSON.stringify(scenario.roleplay || {})
      ]
    );

    const scenarioId = insertedScenario.rows[0].id;

    for (const card of scenario.cards) {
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
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        `,
        [
          card.slug,
          scenarioId,
          card.type,
          card.title,
          card.translation,
          card.usageContext,
          card.example,
          card.exampleTranslation || "",
          card.cultureNote || null,
          card.textbookVersion || null,
          card.naturalVersion || null,
          JSON.stringify(card.notes || {})
        ]
      );
    }

    for (const item of scenario.judgmentItems) {
      await query(
        `
          INSERT INTO judgment_items (
            scenario_id,
            prompt,
            choices,
            correct_index,
            explanation
          )
          VALUES ($1, $2, $3, $4, $5)
        `,
        [
          scenarioId,
          item.prompt,
          JSON.stringify(item.choices),
          item.correctIndex,
          item.explanation
        ]
      );
    }
  }
}
