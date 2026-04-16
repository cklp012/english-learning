export function JudgmentQuiz({
  questions,
  answers,
  onSelect,
  loading
}) {
  return (
    <div className="quiz-grid">
      {questions.map((question, index) => {
        const answer = answers[question.id];
        return (
          <article className="panel quiz-card" key={question.id}>
            <div className="quiz-card__top">
              <span className="eyebrow">Judgment {index + 1}</span>
              <span>{question.scenario.title}</span>
            </div>
            <h3>{question.prompt}</h3>
            <div className="quiz-card__options">
              {question.choices.map((choice, choiceIndex) => {
                const chosen = answer?.selectedIndex === choiceIndex;
                const revealed = answer?.submitted;
                const correct = answer?.correctIndex === choiceIndex;
                return (
                  <button
                    key={`${question.id}-${choiceIndex}`}
                    type="button"
                    disabled={loading || revealed}
                    className={[
                      "quiz-option",
                      chosen ? "quiz-option--chosen" : "",
                      revealed && correct ? "quiz-option--correct" : "",
                      revealed && chosen && !correct ? "quiz-option--wrong" : ""
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => onSelect(question, choiceIndex)}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
            {answer?.submitted ? (
              <div className={`quiz-feedback ${answer.isCorrect ? "is-correct" : "is-wrong"}`}>
                <p>{answer.explanation}</p>
                {answer.aiExplanation ? (
                  <>
                    <p>{answer.aiExplanation.summary}</p>
                    <p>{answer.aiExplanation.culture}</p>
                  </>
                ) : null}
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

