import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./lib/api";

function getManualState(card) {
  return card?.progress?.manualState || null;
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

export default function WordbookWorkspace({ currentUser, onLogout }) {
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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

    const timer = window.setTimeout(() => setToast(""), 3200);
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
      <main className="loading-shell">
        <p>Loading your wordbooks...</p>
      </main>
    );
  }

  return (
    <main className="workspace">
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">E</span>
          <span className="brand-name">English Ledger</span>
        </div>
        <div className="topbar-actions">
          <span className="user-pill">{currentUser?.email}</span>
          <button type="button" className="ghost-button" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      {(toast || error) && (
        <div className="workspace-notices">
          {toast ? <div className="notice notice--success">{toast}</div> : null}
          {error ? <div className="notice notice--error">{error}</div> : null}
        </div>
      )}

      <div className="workspace-body">
        <aside
          className={`sidebar panel-surface ${sidebarCollapsed ? "is-collapsed" : ""}`}
        >
          <div className="sidebar-header">
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarCollapsed((current) => !current)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? "→" : "←"}
            </button>
            {!sidebarCollapsed ? (
              <div>
                <p className="section-label">Wordbooks</p>
                <h2>Library</h2>
              </div>
            ) : null}
          </div>

          {!sidebarCollapsed ? (
            <>
              <div className="sidebar-list">
                {books.map((book) => (
                  <button
                    key={book.slug}
                    type="button"
                    className={`sidebar-item ${currentBook?.slug === book.slug ? "is-active" : ""}`}
                    onClick={() => openBook(book.slug)}
                  >
                    <strong>{book.title}</strong>
                    <span>{book.cardCount} cards</span>
                  </button>
                ))}
              </div>

              <div className="sidebar-footer">
                <button
                  type="button"
                  className="ghost-button ghost-button--full"
                  onClick={() => setShowCreateModal(true)}
                >
                  Create wordbook
                </button>
              </div>
            </>
          ) : (
            <div className="sidebar-collapsed-actions">
              {books.map((book) => (
                <button
                  key={book.slug}
                  type="button"
                  className={`sidebar-dot ${currentBook?.slug === book.slug ? "is-active" : ""}`}
                  onClick={() => openBook(book.slug)}
                  title={book.title}
                />
              ))}
              <button
                type="button"
                className="sidebar-dot sidebar-dot--add"
                onClick={() => setShowCreateModal(true)}
                title="Create wordbook"
              >
                +
              </button>
            </div>
          )}
        </aside>

        <section className="content-grid">
          <section className="list-panel panel-surface">
            <div className="list-panel-header">
              <div>
                <p className="section-label">{currentBook?.title || "Wordbook"}</p>
                <h2>Cards</h2>
              </div>
              <div className="book-meta">
                <span>{currentBook?.stats?.total || 0} total</span>
                <span>{currentBook?.stats?.mastered || 0} mastered</span>
              </div>
            </div>

            <input
              className="text-input search-input"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by English, Chinese, or example"
            />

            <div className="card-list">
              {filteredCards.map((card, index) => (
                <button
                  key={card.id}
                  type="button"
                  className={`card-row ${selectedCard?.id === card.id ? "is-active" : ""}`}
                  onClick={() => setSelectedCardId(card.id)}
                >
                  <span className="card-row__index">{String(index + 1).padStart(3, "0")}</span>
                  <div className="card-row__body">
                    <strong>{card.title}</strong>
                    <span>{card.translation}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <article className="detail-panel panel-surface">
            {selectedCard ? (
              <>
                <div className="detail-header">
                  <div className="detail-title-row">
                    <h1>{selectedCard.title}</h1>
                    <button
                      type="button"
                      className="speak-button"
                      onClick={() => speakText(selectedCard.title, synthRef)}
                      aria-label={`Read ${selectedCard.title}`}
                    >
                      🔊
                    </button>
                  </div>
                  <p className="detail-translation">{selectedCard.translation}</p>
                </div>

                <div className="detail-divider" />

                <section className="detail-section">
                  <p className="section-label">Usage Scene</p>
                  <p className="detail-copy">
                    {selectedCard.usageContext || "No extra usage note provided."}
                  </p>
                </section>

                <div className="detail-divider" />

                <section className="detail-section">
                  <p className="section-label">Example</p>
                  <div className="example-card">
                    <div className="example-card__top">
                      <p>{selectedCard.example}</p>
                      <button
                        type="button"
                        className="speak-button speak-button--inline"
                        onClick={() => speakText(selectedCard.example, synthRef)}
                        aria-label="Read example sentence"
                      >
                        🔊
                      </button>
                    </div>
                    <p className="detail-copy">{selectedCard.exampleTranslation}</p>
                  </div>
                </section>

                <div className="detail-divider" />

                <section className="detail-section detail-grid">
                  <div>
                    <p className="section-label">Less Natural</p>
                    <p className="detail-copy">{selectedCard.textbookVersion || "-"}</p>
                  </div>
                  <div>
                    <p className="section-label">More Natural</p>
                    <p className="detail-copy">{selectedCard.naturalVersion || "-"}</p>
                  </div>
                </section>

                <div className="detail-divider" />

                <section className="detail-actions">
                  <button
                    type="button"
                    className={`choice-button ${
                      getManualState(selectedCard) === "mastered" ? "is-active" : ""
                    }`}
                    onClick={() => handleMark("mastered")}
                    disabled={marking}
                  >
                    Mastered
                  </button>
                  <button
                    type="button"
                    className={`choice-button ${
                      getManualState(selectedCard) === "review" ? "is-active" : ""
                    }`}
                    onClick={() => handleMark("review")}
                    disabled={marking}
                  >
                    Needs Review
                  </button>
                  <button
                    type="button"
                    className={`choice-button ${
                      getManualState(selectedCard) === null ? "is-active" : ""
                    }`}
                    onClick={() => handleMark("none")}
                    disabled={marking}
                  >
                    Unmarked
                  </button>
                </section>
              </>
            ) : (
              <div className="empty-state">
                <h2>No card selected</h2>
                <p>Choose a card from the list to view examples, usage notes, and audio.</p>
              </div>
            )}
          </article>
        </section>
      </div>

      {showCreateModal ? (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-card__header">
              <div>
                <p className="section-label">Create Wordbook</p>
                <h2>Import from Excel</h2>
              </div>
              <button
                type="button"
                className="ghost-button"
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
                placeholder="Everyday English"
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
              <button type="button" className="ghost-button" onClick={downloadTemplate}>
                Download template
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={handleCreateBook}
                disabled={importing}
              >
                {importing ? "Importing..." : "Import wordbook"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
