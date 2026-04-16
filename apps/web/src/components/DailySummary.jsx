export function DailySummary({ summary, onGenerate, loading, ready }) {
  return (
    <section className="panel summary-panel">
      <div className="summary-panel__header">
        <div>
          <span className="eyebrow">Daily Summary</span>
          <h3>让 AI 帮你收尾今天的学习</h3>
        </div>
        <button type="button" onClick={onGenerate} disabled={loading || !ready}>
          {loading ? "Generating..." : "Generate Summary"}
        </button>
      </div>
      {summary ? (
        <div className="summary-panel__body">
          <div>
            <span>做得好的地方</span>
            {summary.wins.map((item) => (
              <p key={item}>{item}</p>
            ))}
          </div>
          <div>
            <span>下一轮重点</span>
            {summary.focus.map((item) => (
              <p key={item}>{item}</p>
            ))}
          </div>
          <div>
            <span>Coach Note</span>
            <p>{summary.coachNote}</p>
          </div>
        </div>
      ) : (
        <p className="summary-panel__placeholder">
          完成几张卡片、几道判断题或一轮对话后，再让 AI 总结会更有价值。
        </p>
      )}
    </section>
  );
}
