const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.details || payload.error || "Request failed");
  }

  return response.json();
}

export const api = {
  getTodaySession() {
    return apiRequest("/session/today");
  },
  getLibrary() {
    return apiRequest("/session/library");
  },
  getWordbooks() {
    return apiRequest("/session/library");
  },
  getAmericanLifeCollection() {
    return apiRequest("/session/scenarios/american-life-english");
  },
  getScenarioDetail(slug) {
    return apiRequest(`/session/scenarios/${slug}`);
  },
  getWordbook(slug) {
    return apiRequest(`/session/scenarios/${slug}`);
  },
  createWordbook(payload) {
    return apiRequest("/session/books", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  reviewCard(payload) {
    return apiRequest("/session/review", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  markCardState(cardId, state) {
    return apiRequest(`/session/cards/${cardId}/mark`, {
      method: "POST",
      body: JSON.stringify({ state })
    });
  },
  getJudgmentQuestions(count = 5) {
    return apiRequest(`/exercises/judgment?count=${count}`);
  },
  answerJudgmentQuestion(id, selectedIndex) {
    return apiRequest(`/exercises/judgment/${id}/answer`, {
      method: "POST",
      body: JSON.stringify({ selectedIndex })
    });
  },
  roleplay(payload) {
    return apiRequest("/ai/roleplay", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  getDailySummary(payload) {
    return apiRequest("/ai/daily-summary", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }
};
