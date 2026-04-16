import { startTransition, useEffect, useMemo, useState } from "react";
import { api } from "./lib/api";
import { MetricPill } from "./components/MetricPill";
import { StudyCard } from "./components/StudyCard";
import { JudgmentQuiz } from "./components/JudgmentQuiz";
import { RoleplayPanel } from "./components/RoleplayPanel";
import { DailySummary } from "./components/DailySummary";

function buildStarterHistory(scenario) {
  if (!scenario?.roleplay?.starter) {
    return [];
  }

  return [
    {
      role: "assistant",
      content: scenario.roleplay.starter
    }
  ];
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [library, setLibrary] = useState([]);
  const [today, setToday] = useState(null);
  const [dueCards, setDueCards] = useState([]);
  const [newCards, setNewCards] = useState([]);
  const [reviewLog, setReviewLog] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [quizLoading, setQuizLoading] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState("roommates");
  const [roleplayHistory, setRoleplayHistory] = useState([]);
  const [roleplayDraft, setRoleplayDraft] = useState("");
  const [roleplayLoading, setRoleplayLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [todayPayload, libraryPayload, quizPayload] = await Promise.all([
          api.getTodaySession(),
          api.getLibrary(),
          api.getJudgmentQuestions(5)
        ]);

        const defaultScenario =
          libraryPayload.scenarios.find((scenario) => scenario.slug === "roommates") ||
          libraryPayload.scenarios[0];

        startTransition(() => {
          setToday(todayPayload);
          setLibrary(libraryPayload.scenarios);
          setDueCards(todayPayload.dueCards);
          setNewCards(todayPayload.newCards);
          setQuestions(quizPayload.questions);
          setSelectedScenario(defaultScenario?.slug || "roommates");
          setRoleplayHistory(buildStarterHistory(defaultScenario));
          setError("");
        });
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const selectedScenarioMeta = useMemo(
    () => library.find((scenario) => scenario.slug === selectedScenario),
    [library, selectedScenario]
  );

  const currentDueCard = dueCards[0] || null;
  const currentNewCard = newCards[0] || null;

  const completedQuizCount = Object.values(answers).filter((item) => item.submitted).length;
  const correctQuizCount = Object.values(answers).filter((item) => item.isCorrect).length;

  const weakItems = useMemo(() => {
    const reviewWeaknesses = reviewLog
      .filter((item) => item.result === "again" || item.result === "hard")
      .map((item) => ({
        type: "card",
        title: item.card.title,
        scene: item.card.scenario.title,
        result: item.result
      }));

    const quizWeaknesses = Object.values(answers)
      .filter((item) => item.submitted && !item.isCorrect)
      .map((item) => ({
        type: "judgment",
        title: item.prompt,
        scene: item.scenarioTitle
      }));

    return [...reviewWeaknesses, ...quizWeaknesses];
  }, [answers, reviewLog]);

  const roleplayFeedback = useMemo(
    () =>
      roleplayHistory
        .filter((item) => item.role === "assistant" && item.feedback)
        .map((item) => item.feedback),
    [roleplayHistory]
  );

  const sessionIsReadyForSummary =
    reviewLog.length > 0 || completedQuizCount > 0 || roleplayHistory.length > 1;

  async function handleRateCard(card, result) {
    try {
      await api.reviewCard({
        cardId: card.id,
        result,
        wasNew: !card.progress
      });

      setReviewLog((current) => [...current, { card, result }]);

      if (card.progress) {
        setDueCards((current) => current.filter((item) => item.id !== card.id));
      } else {
        setNewCards((current) => current.filter((item) => item.id !== card.id));
      }
    } catch (reviewError) {
      setError(reviewError.message);
    }
  }

  async function handleSelectAnswer(question, selectedIndex) {
    try {
      setQuizLoading(true);
      const result = await api.answerJudgmentQuestion(question.id, selectedIndex);
      setAnswers((current) => ({
        ...current,
        [question.id]: {
          ...result,
          selectedIndex,
          submitted: true,
          prompt: question.prompt,
          scenarioTitle: question.scenario.title
        }
      }));
    } catch (quizError) {
      setError(quizError.message);
    } finally {
      setQuizLoading(false);
    }
  }

  function handleScenarioChange(nextScenario) {
    setSelectedScenario(nextScenario);
    const scenario = library.find((item) => item.slug === nextScenario);
    setRoleplayHistory(buildStarterHistory(scenario));
    setRoleplayDraft("");
  }

  async function handleSendRoleplay() {
    if (!roleplayDraft.trim()) {
      return;
    }

    const outgoingMessage = roleplayDraft.trim();
    const visibleCards = [...reviewLog.map((item) => item.card), ...dueCards, ...newCards];
    const targetCards = visibleCards
      .filter((card) => card.scenario.slug === selectedScenario)
      .slice(0, 3)
      .map((card) => ({
        title: card.title,
        translation: card.translation
      }));

    const optimisticHistory = [
      ...roleplayHistory,
      {
        role: "user",
        content: outgoingMessage
      }
    ];

    setRoleplayHistory(optimisticHistory);
    setRoleplayDraft("");

    try {
      setRoleplayLoading(true);
      const result = await api.roleplay({
        scenarioSlug: selectedScenario,
        history: roleplayHistory,
        userMessage: outgoingMessage,
        targetCards
      });

      setRoleplayHistory((current) => [
        ...current,
        {
          role: "assistant",
          content: result.reply,
          feedback: result.feedback
        }
      ]);
    } catch (roleplayError) {
      setError(roleplayError.message);
    } finally {
      setRoleplayLoading(false);
    }
  }

  async function handleGenerateSummary() {
    try {
      setSummaryLoading(true);
      const payload = await api.getDailySummary({
        stats: {
          reviewedCards: reviewLog.length,
          quizCompleted: completedQuizCount,
          quizCorrect: correctQuizCount,
          dueHandled: today?.dueCards?.length - dueCards.length,
          newLearned: today?.newCards?.length - newCards.length
        },
        weakItems,
        roleplayNotes: roleplayFeedback
      });
      setSummary(payload);
    } catch (summaryError) {
      setError(summaryError.message);
    } finally {
      setSummaryLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="app-shell loading-shell">
        <p>Loading your English-in-America study flow...</p>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow">English Life Platform</span>
          <h1>围绕真实美国生活场景，而不是考试，来学会自然表达。</h1>
          <p>
            每天先复习，再学 3-5 张新卡，用判断题练语感，最后在 AI
            对话里把表达真正说出来。
          </p>
        </div>
        <div className="hero__metrics">
          <MetricPill label="Due Today" value={dueCards.length} accent="warm" />
          <MetricPill label="New Today" value={newCards.length} accent="cool" />
          <MetricPill label="Quiz Done" value={completedQuizCount} accent="mint" />
          <MetricPill label="Scenes" value={library.length} accent="sun" />
        </div>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="section-grid">
        <article className="panel spotlight-panel">
          <span className="eyebrow">Today Flow</span>
          <h2>先复习，再上新，再做判断和对话。</h2>
          <p>
            当前聚焦场景：
            <strong>{today?.focusScenarios?.join(" / ") || "今天先从第一批内容开始"}</strong>
          </p>
          <div className="spotlight-panel__stats">
            <div>
              <span>累计复习</span>
              <strong>{Number(today?.stats?.today_reviews || 0) + reviewLog.length}</strong>
            </div>
            <div>
              <span>待学新卡</span>
              <strong>{newCards.length}</strong>
            </div>
            <div>
              <span>到期复习</span>
              <strong>{dueCards.length}</strong>
            </div>
          </div>
        </article>
        <article className="panel library-panel">
          <span className="eyebrow">Scenario Library</span>
          <div className="library-grid">
            {library.map((scenario) => (
              <div key={scenario.slug} className="library-chip">
                <strong>{scenario.title}</strong>
                <span>{scenario.subtitle}</span>
                <small>{scenario.cardCount} cards</small>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="learning-grid">
        <div>
          <div className="section-heading">
            <span className="eyebrow">Step 1</span>
            <h2>复习昨天以前的内容</h2>
          </div>
          <StudyCard card={currentDueCard} isNew={false} onRate={handleRateCard} />
        </div>
        <div>
          <div className="section-heading">
            <span className="eyebrow">Step 2</span>
            <h2>学习今天的新卡片</h2>
          </div>
          <StudyCard card={currentNewCard} isNew onRate={handleRateCard} />
        </div>
      </section>

      <section>
        <div className="section-heading">
          <span className="eyebrow">Step 3</span>
          <h2>情境判断练习</h2>
          <p>不是判断语法对错，而是判断哪种说法更像真实美国生活英语。</p>
        </div>
        <JudgmentQuiz
          questions={questions}
          answers={answers}
          onSelect={handleSelectAnswer}
          loading={quizLoading}
        />
      </section>

      <section>
        <div className="section-heading">
          <span className="eyebrow">Step 4</span>
          <h2>AI 对话练习</h2>
          <p>
            当前场景：
            <strong>{selectedScenarioMeta?.title || "Roommate"}</strong>
            {selectedScenarioMeta?.description
              ? ` · ${selectedScenarioMeta.description}`
              : ""}
          </p>
        </div>
        <RoleplayPanel
          scenarios={library}
          selectedScenario={selectedScenario}
          onScenarioChange={handleScenarioChange}
          history={roleplayHistory}
          draft={roleplayDraft}
          onDraftChange={setRoleplayDraft}
          onSend={handleSendRoleplay}
          loading={roleplayLoading}
        />
      </section>

      <section>
        <div className="section-heading">
          <span className="eyebrow">Step 5</span>
          <h2>今日总结</h2>
        </div>
        <DailySummary
          summary={summary}
          onGenerate={handleGenerateSummary}
          loading={summaryLoading}
          ready={sessionIsReadyForSummary}
        />
      </section>
    </main>
  );
}
