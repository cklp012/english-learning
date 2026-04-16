import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./lib/api";

function getManualState(card) {
  return card?.progress?.manualState || null;
}

function statusLabel(state) {
  if (state === "mastered") {
    return "Mastered";
  }

  if (state === "review") {
    return "Needs Review";
  }

  return "Unmarked";
}

function speakText(text, synthRef) {
  if (!text || typeof window === "undefined" || !window.speechSynthesis) {
    return;
  }

  synthRef.current.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  synthRef.current.speak(utterance);
}

export default function AmericanLifeBook() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collection, setCollection] = useState(null);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [search, setSearch] = useState("");
  const [marking, setMarking] = useState(false);
  const synthRef = useRef(
    typeof window !== "undefined" ? window.speechSynthesis : null
  );

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const { scenario } = await api.getAmericanLifeCollection();
        setCollection(scenario);
        setSelectedCardId(scenario.cards[0]?.id || null);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    load();

    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const filteredCards = useMemo(() => {
    const cards = collection?.cards || [];
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return cards;
    }

    return cards.filter((card) =>
      [
        card.title,
        card.translation,
        card.example,
        card.exampleTranslation,
        card.usageContext,
        card.naturalVersion
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword))
    );
  }, [collection, search]);

  const selectedCard = useMemo(() => {
    const current =
      filteredCards.find((card) => card.id === selectedCardId) || filteredCards[0] || null;
    return current;
  }, [filteredCards, selectedCardId]);

  useEffect(() => {
    if (selectedCard && selectedCard.id !== selectedCardId) {
      setSelectedCardId(selectedCard.id);
    }
  }, [selectedCard, selectedCardId]);

  const selectedIndex = selectedCard
    ? filteredCards.findIndex((card) => card.id === selectedCard.id)
    : -1;

  async function handleMark(state) {
    if (!selectedCard) {
      return;
    }

    try {
      setMarking(true);
      const result = await api.markCardState(selectedCard.id, state);

      setCollection((current) => {
        if (!current) {
          return current;
        }

        const cards = current.cards.map((card) =>
          card.id === selectedCard.id
            ? {
                ...card,
                progress: {
                  ...(card.progress || {}),
                  manualState: result.manualState
                }
              }
            : card
        );

        const mastered = cards.filter(
          (card) => getManualState(card) === "mastered"
        ).length;
        const review = cards.filter((card) => getManualState(card) === "review").length;

        return {
          ...current,
          cards,
          stats: {
            total: cards.length,
            mastered,
            review,
            unmarked: cards.length - mastered - review
          }
        };
      });
    } catch (markError) {
      setError(markError.message);
    } finally {
      setMarking(false);
    }
  }

  function move(direction) {
    if (!selectedCard) {
      return;
    }

    const next = filteredCards[selectedIndex + direction];
    if (next) {
      setSelectedCardId(next.id);
    }
  }

  if (loading) {
    return (
      <main className="app-shell loading-shell">
        <p>Loading American Life English...</p>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="hero hero--book">
        <div className="hero__copy">
          <span className="eyebrow">Unified Card Set</span>
          <h1>美国生活英语</h1>
          <p>
            不再按场景拆开。你现在面对的是一个统一的 500 张生活英语词卡集合，
            直接自由浏览、跳转、点读和标记掌握状态。
          </p>
        </div>
        <div className="hero__stats">
          <div className="metric-card">
            <span>Total Cards</span>
            <strong>{collection?.stats?.total || 0}</strong>
          </div>
          <div className="metric-card">
            <span>Mastered</span>
            <strong>{collection?.stats?.mastered || 0}</strong>
          </div>
          <div className="metric-card">
            <span>Needs Review</span>
            <strong>{collection?.stats?.review || 0}</strong>
          </div>
          <div className="metric-card">
            <span>Showing</span>
            <strong>{filteredCards.length}</strong>
          </div>
        </div>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="book-layout">
        <aside className="panel card-list-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Card Index</span>
              <h2>Jump anywhere</h2>
            </div>
            <input
              className="search-input"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search English, 中文, example..."
            />
          </div>
          <div className="card-list">
            {filteredCards.map((card, index) => (
              <button
                key={card.id}
                type="button"
                className={`card-list-item ${selectedCard?.id === card.id ? "is-active" : ""}`}
                onClick={() => setSelectedCardId(card.id)}
              >
                <div className="card-list-item__top">
                  <span className="card-index">{String(index + 1).padStart(3, "0")}</span>
                  <span className={`status-tag status-tag--${getManualState(card) || "unmarked"}`}>
                    {statusLabel(getManualState(card))}
                  </span>
                </div>
                <strong>{card.title}</strong>
                <span>{card.translation}</span>
              </button>
            ))}
          </div>
        </aside>

        <article className="panel card-detail">
          {selectedCard ? (
            <>
              <div className="card-detail__header">
                <div>
                  <span className="eyebrow">Card Detail</span>
                  <div className="speak-line">
                    <h2>{selectedCard.title}</h2>
                    <button
                      type="button"
                      className="speak-button"
                      onClick={() => speakText(selectedCard.title, synthRef)}
                      aria-label="Play pronunciation for the English phrase"
                    >
                      🔊
                    </button>
                  </div>
                </div>
                <span className={`status-tag status-tag--${getManualState(selectedCard) || "unmarked"}`}>
                  {statusLabel(getManualState(selectedCard))}
                </span>
              </div>

              <section className="detail-block detail-block--highlight">
                <span>Chinese</span>
                <strong>{selectedCard.translation}</strong>
              </section>

              <section className="detail-block">
                <span>Usage Scene</span>
                <p>{selectedCard.usageContext}</p>
              </section>

              <section className="detail-block">
                <span>Example</span>
                <div className="example-head">
                  <p>{selectedCard.example}</p>
                  <button
                    type="button"
                    className="speak-button"
                    onClick={() => speakText(selectedCard.example, synthRef)}
                    aria-label="Play pronunciation for the example sentence"
                  >
                    🔊
                  </button>
                </div>
                <p className="muted-copy">{selectedCard.exampleTranslation}</p>
              </section>

              <section className="contrast-grid">
                <div className="detail-block">
                  <span>Less Natural</span>
                  <p>{selectedCard.textbookVersion || "-"}</p>
                </div>
                <div className="detail-block">
                  <span>More Natural</span>
                  <p>{selectedCard.naturalVersion || "-"}</p>
                </div>
              </section>

              <div className="action-row">
                <div className="nav-buttons">
                  <button type="button" onClick={() => move(-1)} disabled={selectedIndex <= 0}>
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => move(1)}
                    disabled={selectedIndex === -1 || selectedIndex >= filteredCards.length - 1}
                  >
                    Next
                  </button>
                </div>
                <div className="mark-buttons">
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
              <p>No cards matched your search.</p>
            </div>
          )}
        </article>
      </section>
    </main>
  );
}

