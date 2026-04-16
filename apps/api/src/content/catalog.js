import { housingCards } from "./cards-housing.js";
import { healthCards } from "./cards-health.js";
import { campusCards } from "./cards-campus.js";
import { shoppingCards } from "./cards-shopping.js";
import { restaurantCards } from "./cards-restaurant.js";
import { transportCards } from "./cards-transport.js";
import { financeCards } from "./cards-finance.js";
import { socialCards } from "./cards-social.js";
import { internetCards } from "./cards-internet.js";
import { workplaceCards } from "./cards-workplace.js";

function inferType(english) {
  return english.includes(" ") ? "expression" : "vocabulary";
}

function buildCards(prefix, records) {
  return records.map((record, index) => ({
    slug: `${prefix}-${String(index + 1).padStart(3, "0")}`,
    type: record.type || inferType(record.english),
    title: record.english,
    translation: record.chinese,
    usageContext: record.usage_scene,
    example: record.example_en,
    exampleTranslation: record.example_zh,
    textbookVersion: record.less_natural,
    naturalVersion: record.more_natural
  }));
}

export const americanLifeCards = [
  ...buildCards("housing", housingCards),
  ...buildCards("health", healthCards),
  ...buildCards("campus", campusCards),
  ...buildCards("shopping", shoppingCards),
  ...buildCards("restaurant", restaurantCards),
  ...buildCards("transport", transportCards),
  ...buildCards("finance", financeCards),
  ...buildCards("social", socialCards),
  ...buildCards("internet", internetCards),
  ...buildCards("workplace", workplaceCards)
];

export const americanLifeCollection = {
  slug: "american-life-english",
  title: "美国生活英语",
  subtitle: "American Life English",
  description:
    "一个统一的生活英语词卡集合，覆盖在美国上学、租房、看病、消费、社交和实习时最常见的真实表达。",
  roleplay: {},
  cards: americanLifeCards,
  judgmentItems: []
};

export const scenarioCatalog = [americanLifeCollection];

export function getScenarioBySlug(slug) {
  return scenarioCatalog.find((scenario) => scenario.slug === slug);
}

export function flattenCards() {
  return americanLifeCards.map((card) => ({
    ...card,
    scenarioSlug: americanLifeCollection.slug,
    scenarioTitle: americanLifeCollection.title,
    scenarioSubtitle: americanLifeCollection.subtitle
  }));
}
