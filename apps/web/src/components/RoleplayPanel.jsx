export function RoleplayPanel({
  scenarios,
  selectedScenario,
  onScenarioChange,
  history,
  draft,
  onDraftChange,
  onSend,
  loading
}) {
  return (
    <section className="panel roleplay-panel">
      <div className="roleplay-panel__header">
        <div>
          <span className="eyebrow">AI Roleplay</span>
          <h3>把今天的表达真正说出来</h3>
        </div>
        <select
          value={selectedScenario}
          onChange={(event) => onScenarioChange(event.target.value)}
        >
          {scenarios.map((scenario) => (
            <option key={scenario.slug} value={scenario.slug}>
              {scenario.title}
            </option>
          ))}
        </select>
      </div>
      <div className="chat-thread">
        {history.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`chat-bubble chat-bubble--${message.role}`}
          >
            <span>{message.role === "assistant" ? "American Side" : "You"}</span>
            <p>{message.content}</p>
            {message.feedback ? <small>{message.feedback}</small> : null}
          </div>
        ))}
      </div>
      <div className="roleplay-panel__composer">
        <textarea
          rows="4"
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          placeholder="输入你会怎么说，尽量把今天学的表达放进去。"
        />
        <button type="button" onClick={onSend} disabled={loading || !draft.trim()}>
          {loading ? "Thinking..." : "Send To Roleplay"}
        </button>
      </div>
    </section>
  );
}

