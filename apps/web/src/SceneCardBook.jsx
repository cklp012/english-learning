import { startTransition, useEffect, useMemo, useState } from "react";
import { api } from "./lib/api";

function statusLabel(state) {
  if (state === "mastered") {
    return "Mastered";
  }

  if (state === "review") {
    return "Needs Review";
  }

  return "Unmarked";
}

function getManualState(card) {
  return card?.progress?.manualState || null;
}

function CardListItem({ card, active, onClick, index }) {
  const manualState = getManualState(card);

  return (
    <button
      type="button"
      className={`card-list-item ${active ? "is-active" : ""}`}
      onClick={onClick}
    >
      <div className="card-list-item__top">
        <span className="card-index">{String(index + 1).padStart(2, "0")}</span>
        <span className={`status-tag status-tag--${manualState || "unmarked"}`}>
          {statusLabel(manualState)}
        </span>
      </div>
      <strong>{card.title}</strong>
      <span>{card.translation}</span>
      <small>{card.type === "vocabulary" ? "Vocabulary" : "Expression"}</small>
    </button>
  );
}

function ScenarioItem({ scenario, active, onClick }) {
  return (
    <button
      type="button"
      className={`scenario-item ${active ? "is-active" : ""}`}
      onClick={onClick}
    >
      <div className="scenario-item__head">
        <strong>{scenario.title}</strong>
        <span>{scenario.cardCount} cards</span>
      </div>
      <small>{scenario.subtitle}</small>
      <div className="scenario-item__stats">
        <span>{scenario.masteredCount || 0} mastered</span>
        <span>{scenario.reviewCount || 0} review</span>
      </div>
    </button>
  );
}

export default function SceneCardBook() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [library, setLibrary] = useState([]);
  const [scenarioCache, setScenarioCache] = useState({});
  const [selectedScenario, setSelectedScenario] = useState("");
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const { scenarios } = await api.getLibrary();
        const firstScenario = scenarios[0];

        startTransition(() => {
          setLibrary(scenarios);
          setSelectedScenario(firstScenario?.slug || "");
        });

        if (firstScenario) {
          await openScenario(firstScenario.slug);
        }
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  async function openScenario(slug, nextCardId = null) {
    try {
      setError("");
      setSelectedScenario(slug);

      if (scenarioCache[slug]) {
        const cached = scenarioCache[slug];
        setSelectedCardId(nextCardId || cached.cards[0]?.id || null);
        return;
      }

      const { scenario } = await api.getScenarioDetail(slug);
      setScenarioCache((current) => ({
        ...current,
        [slug]: scenario
      }));
      setSelectedCardId(nextCardId || scenario.cards[0]?.id || null);
    } catch (scenarioError) {
      setError(scenarioError.message);
    }
  }

  const activeScenario = scenarioCache[selectedScenario] || null;
  const cards = activeScenario?.cards || [];
  const currentCardIndex = Math.max(
    0,
    cards.findIndex((card) => card.id === selectedCardId)
  );
  const currentCard = cards[currentCardIndex] || null;

  const totals = useMemo(() => {
    if (!activeScenario) {
      return {
        total: 0,
        mastered: 0,
        review: 0,
        unmarked: 0
      };
    }

    return activeScenario.stats;
  }, [activeScenario]);

  async function handleScenarioClick(slug) {
    const existing = scenarioCache[slug];
    await openScenario(slug, existing?.cards[0]?.id || null);
  }

  function handleSelectCard(cardId) {
    setSelectedCardId(cardId);
  }

  function handleMove(direction) {
    if (!cards.length) {
      return;
    }

    const nextIndex = currentCardIndex + direction;
    if (nextIndex < 0 || nextIndex >= cards.length) {
      return;
    }

    setSelectedCardId(cards[nextIndex].id);
  }

  async function handleMark(state) {
    if (!currentCard) {
      return;
    }

    const previousState = getManualState(currentCard);

    try {
      setMarking(true);
      const result = await api.markCardState(currentCard.id, state);

      setScenarioCache((current) => {
        const scenario = current[selectedScenario];
        if (!scenario) {
          return current;
        }

        const nextCards = scenario.cards.map((card) =>
          card.id === currentCard.id
            ? {
                ...card,
                progress: {
                  ...(card.progress || {}),
                  manualState: result.manualState
                }
              }
            : card
        );

        const mastered = nextCards.filter(
          (card) => getManualState(card) === "mastered"
        ).length;
        const review = nextCards.filter(
          (card) => getManualState(card) === "review"
        ).length;

        return {
          ...current,
          [selectedScenario]: {
            ...scenario,
            cards: nextCards,
            stats: {
              total: nextCards.length,
              mastered,
              review,
              unmarked: nextCards.length - mastered - review
            }
          }
        };
      });

      setLibrary((current) =>
        current.map((scenario) => {
          if (scenario.slug !== selectedScenario) {
            return scenario;
          }

          const masteredDelta =
            (result.manualState === "mastered" ? 1 : 0) -
            (previousState === "mastered" ? 1 : 0);
          const reviewDelta =
            (result.manualState === "review" ? 1 : 0) -
            (previousState === "review" ? 1 : 0);

          return {
            ...scenario,
            masteredCount: (scenario.masteredCount || 0) + masteredDelta,
            reviewCount: (scenario.reviewCount || 0) + reviewDelta
          };
        })
      );
    } catch (markError) {
      setError(markError.message);
    } finally {
      setMarking(false);
    }
  }

  if (loading) {
    return (
      <main className="app-shell loading-shell">
        <p>Loading your scene-based card book...</p>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="hero hero--compact">
        <div className="hero__copy">
          <span className="eyebrow">Scene Card Book</span>
          <h1>Study real-life English by scene, not by forced steps.</h1>
          <p>
            Open a scene, browse every card, jump anywhere, and mark each item as
            mastered or needing review.
          </p>
        </div>
        <div className="hero__metrics hero__metrics--triplet">
          <div className="metric-pill metric-pill--warm">
            <span>Scenes</span>
            <strong>{library.length}</strong>
          </div>
          <div className="metric-pill metric-pill--cool">
            <span>Cards In Scene</span>
            <strong>{totals.total}</strong>
          </div>
          <div className="metric-pill metric-pill--mint">
            <span>Current Position</span>
            <strong>{cards.length ? `${currentCardIndex + 1}/${cards.length}` : "0/0"}</strong>
          </div>
        </div>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="browser-layout">
        <aside className="panel scenario-sidebar">
          <div className="section-heading section-heading--tight">
            <span className="eyebrow">Scenes</span>
            <h2>Choose a living scenario</h2>
          </div>
          <div className="scenario-list">
            {library.map((scenario) => (
              <ScenarioItem
                key={scenario.slug}
                scenario={scenario}
                active={scenario.slug === selectedScenario}
                onClick={() => handleScenarioClick(scenario.slug)}
              />
            ))}
          </div>
        </aside>

        <section className="browser-main">
          <div className="panel scene-summary">
            <div>
              <span className="eyebrow">Current Scene</span>
              <h2>{activeScenario?.title || "No scene selected"}</h2>
              <p>{activeScenario?.description || "Pick a scene to begin browsing cards."}</p>
            </div>
            <div className="scene-summary__stats">
              <div>
                <span>Total</span>
                <strong>{totals.total}</strong>
              </div>
              <div>
                <span>Mastered</span>
                <strong>{totals.mastered}</strong>
              </div>
              <div>
                <span>Review</span>
                <strong>{totals.review}</strong>
              </div>
              <div>
                <span>Unmarked</span>
                <strong>{totals.unmarked}</strong>
              </div>
            </div>
          </div>

          <div className="card-browser-grid">
            <div className="panel card-list-panel">
              <div className="section-heading section-heading--tight">
                <span className="eyebrow">Cards</span>
                <h2>Jump to any card</h2>
              </div>
              <div className="card-list">
                {cards.map((card, index) => (
                  <CardListItem
                    key={card.id}
                    card={card}
                    index={index}
                    active={card.id === selectedCardId}
                    onClick={() => handleSelectCard(card.id)}
                  />
                ))}
              </div>
            </div>

            <article className="panel card-detail">
              {currentCard ? (
                <>
                  <div className="card-detail__header">
                    <div>
                      <span className="eyebrow">
                        {currentCard.type === "vocabulary" ? "Vocabulary" : "Expression"}
                      </span>
                      <h2>{currentCard.title}</h2>
                    </div>
                    <span
                      className={`status-tag status-tag--${getManualState(currentCard) || "unmarked"}`}
                    >
                      {statusLabel(getManualState(currentCard))}
                    </span>
                  </div>

                  <div className="card-detail__translation">
                    <span>Chinese</span>
                    <strong>{currentCard.translation}</strong>
                  </div>

                  <div className="card-detail__block">
                    <span>Usage Scene</span>
                    <p>{currentCard.usageContext}</p>
                  </div>

                  <div className="card-detail__block">
                    <span>Example</span>
                    <p>{currentCard.example}</p>
                    <p className="muted-copy">{currentCard.exampleTranslation}</p>
                  </div>

                  {currentCard.textbookVersion || currentCard.naturalVersion ? (
                    <div className="card-detail__contrast">
                      <div>
                        <span>Less Natural</span>
                        <p>{currentCard.textbookVersion || "-"}</p>
                      </div>
                      <div>
                        <span>More Natural</span>
                        <p>{currentCard.naturalVersion || "-"}</p>
                      </div>
                    </div>
                  ) : null}

                  {currentCard.cultureNote ? (
                    <div className="card-detail__block">
                      <span>Culture Note</span>
                      <p>{currentCard.cultureNote}</p>
                    </div>
                  ) : null}

                  <div className="card-detail__actions">
                    <div className="card-detail__nav">
                      <button
                        type="button"
                        onClick={() => handleMove(-1)}
                        disabled={currentCardIndex === 0}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(1)}
                        disabled={currentCardIndex === cards.length - 1}
                      >
                        Next
                      </button>
                    </div>
                    <div className="card-detail__marking">
                      <button type="button" onClick={() => handleMark("mastered")} disabled={marking}>
                        Mark Mastered
                      </button>
                      <button type="button" onClick={() => handleMark("review")} disabled={marking}>
                        Needs Review
                      </button>
                      <button type="button" onClick={() => handleMark("none")} disabled={marking}>
                        Clear
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="panel-empty">
                  <p>No cards in this scene yet.</p>
                </div>
              )}
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}
