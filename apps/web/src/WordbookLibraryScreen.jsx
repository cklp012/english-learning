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

async function loadXlsx() {
  return import("xlsx");
}

async function downloadTemplate() {
  const XLSX = await loadXlsx();
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet([
    [
      "english",
      "chinese",
      "example_en",
      "example_zh",
      "usage_scene",
      "less_natural",
      "more_natural"
    ],
    ["", "", "", "", "", "", ""]
  ]);

  XLSX.utils.book_append_sheet(workbook, worksheet, "template");
  XLSX.writeFile(workbook, "wordbook-template.xlsx");
}

async function parseExcelFile(file) {
  const XLSX = await loadXlsx();
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, {
    defval: "",
    raw: false
  });

  const requiredHeaders = ["english", "chinese", "example_en", "example_zh"];
  const firstRow = rows[0] || {};
  const missing = requiredHeaders.filter((header) => !(header in firstRow));

  if (rows.length && missing.length) {
    throw new Error(`Excel missing required columns: ${missing.join(", ")}`);
  }

  if (!rows.length) {
    throw new Error("Excel file is empty.");
  }

  return rows;
}

export default function WordbookLibraryScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [books, setBooks] = useState([]);
  const [currentBook, setCurrentBook] = useState(null);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [search, setSearch] = useState("");
  const [marking, setMarking] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [bookName, setBookName] = useState("");
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState("");
  const synthRef = useRef(
    typeof window !== "undefined" ? window.speechSynthesis : null
  );

  useEffect(() => {
    loadBooks();

    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function loadBooks(preferredSlug = null) {
    try {
      setLoading(true);
      setError("");
      const { scenarios } = await api.getWordbooks();
      setBooks(scenarios);

      const targetSlug =
        preferredSlug ||
        currentBook?.slug ||
        scenarios.find((book) => book.slug === "american-life-english")?.slug ||
        scenarios[0]?.slug;

      if (targetSlug) {
        await openBook(targetSlug);
      } else {
        setCurrentBook(null);
        setSelectedCardId(null);
      }
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  async function openBook(slug) {
    try {
      setError("");
      const { scenario } = await api.getWordbook(slug);
      setCurrentBook(scenario);
      setSelectedCardId(scenario.cards[0]?.id || null);
      setSearch("");
    } catch (bookError) {
      setError(bookError.message);
    }
  }

  const filteredCards = useMemo(() => {
    const cards = currentBook?.cards || [];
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
        card.usageContext
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword))
    );
  }, [currentBook, search]);

  const selectedCard = useMemo(() => {
    return (
      filteredCards.find((card) => card.id === selectedCardId) ||
      filteredCards[0] ||
      null
    );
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
    if (!selectedCard || !currentBook) {
      return;
    }

    const previousState = getManualState(selectedCard);

    try {
      setMarking(true);
      setError("");
      const result = await api.markCardState(selectedCard.id, state);

      setCurrentBook((current) => {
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

      setBooks((current) =>
        current.map((book) => {
          if (book.slug !== currentBook.slug) {
            return book;
          }

          const masteredDelta =
            (result.manualState === "mastered" ? 1 : 0) -
            (previousState === "mastered" ? 1 : 0);
          const reviewDelta =
            (result.manualState === "review" ? 1 : 0) -
            (previousState === "review" ? 1 : 0);

          return {
            ...book,
            masteredCount: (book.masteredCount || 0) + masteredDelta,
            reviewCount: (book.reviewCount || 0) + reviewDelta
          };
        })
      );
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

  async function handleCreateBook() {
    if (!bookName.trim()) {
      setError("Please enter a wordbook name.");
      return;
    }

    if (!file) {
      setError("Please choose an Excel file.");
      return;
    }

    try {
      setImporting(true);
      setError("");
      const rows = await parseExcelFile(file);
      const result = await api.createWordbook({
        name: bookName.trim(),
        rows
      });

      setBooks((current) => [
        ...current,
        {
          slug: result.book.slug,
          title: result.book.title,
          subtitle: result.book.subtitle,
          cardCount: result.book.stats.total,
          masteredCount: result.book.stats.mastered,
          reviewCount: result.book.stats.review
        }
      ]);
      setCurrentBook(result.book);
      setSelectedCardId(result.book.cards[0]?.id || null);
      setShowCreateModal(false);
      setBookName("");
      setFile(null);
      setSearch("");
      setToast(`Successfully imported ${result.importedCount} cards.`);
    } catch (createError) {
      setError(createError.message);
    } finally {
      setImporting(false);
    }
  }

  if (loading) {
    return (
      <main className="app-shell loading-shell">
        <p>Loading your wordbooks...</p>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="hero hero--wordbooks">
        <div className="hero__copy">
          <span className="eyebrow">Wordbook Library</span>
          <h1>Manage multiple wordbooks and import your own Excel lists.</h1>
          <p>
            Start with the built-in American Life English collection, then upload your
            own Excel files to build private wordbooks and switch between them anytime.
          </p>
        </div>
        <div className="hero__actions">
          <button type="button" onClick={() => setShowCreateModal(true)}>
            Create wordbook
          </button>
          <button type="button" className="secondary-button" onClick={downloadTemplate}>
            Download template
          </button>
        </div>
      </section>

      {toast ? <div className="success-banner">{toast}</div> : null}
      {error ? <div className="error-banner">{error}</div> : null}

      <section className="wordbook-layout">
        <aside className="panel books-panel">
          <div className="panel-header panel-header--stacked">
            <div>
              <span className="eyebrow">Wordbooks</span>
              <h2>Switch books</h2>
            </div>
          </div>
          <div className="book-list">
            {books.map((book) => (
              <button
                key={book.slug}
                type="button"
                className={`book-item ${currentBook?.slug === book.slug ? "is-active" : ""}`}
                onClick={() => openBook(book.slug)}
              >
                <strong>{book.title}</strong>
                <span>{book.cardCount} cards</span>
                <small>{book.masteredCount || 0} mastered</small>
              </button>
            ))}
          </div>
        </aside>

        <aside className="panel card-list-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Current Book</span>
              <h2>{currentBook?.title || "Wordbook"}</h2>
            </div>
            <input
              className="search-input"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search cards..."
            />
          </div>
          <div className="book-summary">
            <div>
              <span>Total</span>
              <strong>{currentBook?.stats?.total || 0}</strong>
            </div>
            <div>
              <span>Mastered</span>
              <strong>{currentBook?.stats?.mastered || 0}</strong>
            </div>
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
                <p>{selectedCard.usageContext || "No extra usage note provided."}</p>
              </section>

              <section className="detail-block">
                <span>Example</span>
                <div className="example-head">
                  <p>{selectedCard.example}</p>
                  <button
                    type="button"
                    className="speak-button"
                    onClick={() => speakText(selectedCard.example, synthRef)}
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
              <p>No cards in this wordbook yet.</p>
            </div>
          )}
        </article>
      </section>

      {showCreateModal ? (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="panel-header">
              <div>
                <span className="eyebrow">Create Wordbook</span>
                <h2>Upload your Excel file</h2>
              </div>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowCreateModal(false)}
              >
                Close
              </button>
            </div>
            <label className="field-label">
              Wordbook Name
              <input
                className="text-input"
                type="text"
                value={bookName}
                onChange={(event) => setBookName(event.target.value)}
                placeholder="My campus English book"
              />
            </label>
            <label className="field-label">
              Excel File
              <input
                className="text-input"
                type="file"
                accept=".xlsx,.xls"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
            </label>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={downloadTemplate}>
                Download template
              </button>
              <button type="button" onClick={handleCreateBook} disabled={importing}>
                {importing ? "Importing..." : "Import and create"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
