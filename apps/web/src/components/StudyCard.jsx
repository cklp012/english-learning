const ratingLabels = [
  { key: "again", label: "Again", hint: "明天再见" },
  { key: "hard", label: "Hard", hint: "压一压间隔" },
  { key: "good", label: "Good", hint: "正常推进" },
  { key: "easy", label: "Easy", hint: "拉长间隔" }
];

export function StudyCard({ card, isNew, onRate }) {
  if (!card) {
    return (
      <div className="panel panel-empty">
        <p>当前阶段卡片已经处理完了，可以继续下面的练习。</p>
      </div>
    );
  }

  return (
    <article className="study-card panel">
      <div className="study-card__meta">
        <span className="eyebrow">{isNew ? "New Card" : "Review Card"}</span>
        <span className="study-card__scene">{card.scenario.title}</span>
      </div>
      <h3>{card.title}</h3>
      <p className="study-card__translation">{card.translation}</p>
      <p className="study-card__context">{card.usageContext}</p>
      <div className="study-card__example">
        <span>Example</span>
        <p>{card.example}</p>
      </div>
      {card.type === "expression" ? (
        <div className="study-card__contrast">
          <div>
            <span>教科书感</span>
            <p>{card.textbookVersion}</p>
          </div>
          <div>
            <span>更像美国人会说</span>
            <p>{card.naturalVersion}</p>
          </div>
        </div>
      ) : null}
      {card.cultureNote ? (
        <div className="study-card__culture">
          <span>Culture Note</span>
          <p>{card.cultureNote}</p>
        </div>
      ) : null}
      <div className="study-card__actions">
        {ratingLabels.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`rating-button rating-button--${item.key}`}
            onClick={() => onRate(card, item.key)}
          >
            <strong>{item.label}</strong>
            <span>{item.hint}</span>
          </button>
        ))}
      </div>
    </article>
  );
}
