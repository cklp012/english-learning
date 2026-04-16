import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config.js";
import { getScenarioBySlug } from "../content/catalog.js";

const hasGemini = Boolean(config.geminiApiKey);
const client = hasGemini ? new GoogleGenerativeAI(config.geminiApiKey) : null;

async function runGemini(prompt) {
  if (!client) {
    return null;
  }

  const model = client.getGenerativeModel({ model: config.geminiModel });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

export async function explainWrongAnswer({
  prompt,
  choices,
  selectedIndex,
  correctIndex,
  explanation
}) {
  const fallback = {
    summary: "这题重点不是语法是否成立，而是哪个表达更像美国生活场景里的高频说法。",
    culture: `${explanation} 美国人通常会优先用短、固定、顺嘴的表达，而不是逐字翻译出来的完整句。`
  };

  const response = await runGemini(`
You are coaching a Chinese-speaking English learner in the United States.
Explain why their answer sounds less natural.
Keep the reply concise, warm, and practical.
Return valid JSON with keys "summary" and "culture".

Question: ${prompt}
Choices: ${JSON.stringify(choices)}
Learner picked index: ${selectedIndex}
Correct index: ${correctIndex}
Base explanation: ${explanation}
  `);

  if (!response) {
    return fallback;
  }

  try {
    return JSON.parse(response);
  } catch {
    return fallback;
  }
}

export async function generateRoleplayTurn({
  scenarioSlug,
  history,
  userMessage,
  targetCards
}) {
  const scenario = getScenarioBySlug(scenarioSlug) || getScenarioBySlug("roommates");
  const targetText = (targetCards || [])
    .map((card) => `${card.title}: ${card.translation}`)
    .join("; ");

  const fallbackReply = {
    reply:
      "That makes sense. Thanks for being upfront. What would make this situation easier for you going forward?",
    feedback:
      "你的回复已经很接近真实生活英语了。下一轮可以主动带入一个今天学的固定表达，让语气更自然。"
  };

  const response = await runGemini(`
You are roleplaying as a real American ${scenario.roleplay.npcRole}.
The learner is practicing authentic English for life in the United States.
Stay in character for the reply, then give one short coaching note in Chinese.
Keep the tone practical and natural.
Return valid JSON with keys "reply" and "feedback".

Scenario: ${scenario.title} / ${scenario.subtitle}
NPC role: ${scenario.roleplay.npcRole}
Scene objective: ${scenario.roleplay.objective}
Starter context: ${scenario.roleplay.starter}
Target expressions: ${targetText}
Conversation history: ${JSON.stringify(history || [])}
Learner's latest message: ${userMessage}
  `);

  if (!response) {
    return fallbackReply;
  }

  try {
    return JSON.parse(response);
  } catch {
    return fallbackReply;
  }
}

export async function generateDailySummary({ stats, weakItems, roleplayNotes }) {
  const fallback = {
    wins: [
      "你今天完成了复习、新学、判断题和对话练习的完整闭环。",
      "你开始能分辨“语法对”与“生活里自然”之间的差别了。"
    ],
    focus: [
      "继续优先巩固那些被你评成 again 或 hard 的表达。",
      "下次对话时，试着把今天学的表达主动放进完整句子。"
    ],
    coachNote:
      "你的学习路径是对的。这个产品最有价值的地方，就是把场景输入和真实输出绑在一起练。"
  };

  const response = await runGemini(`
You are an English coach for Chinese learners living in the United States.
Create a short daily learning summary in Chinese.
Return valid JSON with keys "wins" (array of 2 strings), "focus" (array of 2 strings), and "coachNote" (string).

Stats: ${JSON.stringify(stats)}
Weak items: ${JSON.stringify(weakItems || [])}
Roleplay notes: ${JSON.stringify(roleplayNotes || [])}
  `);

  if (!response) {
    return fallback;
  }

  try {
    return JSON.parse(response);
  } catch {
    return fallback;
  }
}

