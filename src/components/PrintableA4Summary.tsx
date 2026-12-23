import React from "react";
import {
  getVocabMeaning,
  getVocabWord,
  isVocabMastered,
  type ContinueRoundPlan,
  type RoundSummaryPayload,
} from "../lib/vocabQueue";

export interface PrintableA4SummaryProps {
  roundNumber: number;
  topic: string;
  level: string;
  durationSeconds: number;
  summary: RoundSummaryPayload;
  continuePlan: ContinueRoundPlan;
}

export const PrintableA4Summary: React.FC<PrintableA4SummaryProps> = ({
  roundNumber,
  topic,
  level,
  durationSeconds,
  summary,
  continuePlan,
}) => {
  const strengths = summary.strengths ?? [];
  const corrections = summary.corrections ?? [];
  const sentences = summary.sentences_to_repeat ?? [];
  const vocabReview = summary.vocabulary_review ?? [];
  const overflowBacklog = continuePlan.pendingBacklog.slice(4);

  return (
    <article className="print-sheet">
      <div className="print-title-row">
        <div>
          <h2>English AI Tutor — Notatka po rundzie #{roundNumber}</h2>
          <p className="print-meta">
            Temat: {topic} · Poziom: {level} · Czas: {durationSeconds}s
          </p>
        </div>
        {typeof summary.overall_score === "number" && summary.overall_score > 0 && (
          <span className="score-badge">Ocena: {summary.overall_score}/10</span>
        )}
      </div>

      {summary.summary && (
        <div className="box">
          <h3>Podsumowanie</h3>
          <p>{summary.summary}</p>
        </div>
      )}

      <div className="grid-2">
        <div className="box">
          <h3>Co poszło dobrze</h3>
          {strengths.length > 0 ? (
            <ul>
              {strengths.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">Brak wystarczającej liczby wypowiedzi do szczegółowej oceny.</p>
          )}
        </div>

        <div className="box">
          <h3>Słownictwo (min. 1 użycie = opanowane)</h3>
          {vocabReview.length > 0 ? (
            <ul className="vocab-list">
              {vocabReview.map((item, idx) => {
                const word = getVocabWord(item);
                const mastered = isVocabMastered(item);
                const meaning = getVocabMeaning(item);
                if (!word && !meaning) return null;
                return (
                  <li key={idx}>
                    {word && <strong>{word}</strong>}{" "}
                    <span className={mastered ? "tag-ok" : "tag-todo"}>
                      {mastered ? "opanowane" : "do powtórki"}
                    </span>
                    {meaning ? ` — ${meaning}` : ""}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">Brak słów docelowych w tej rundzie.</p>
          )}
        </div>
      </div>

      {corrections.length > 0 && (
        <div className="box">
          <h3>Poprawki i lepsze sformułowania</h3>
          <ul className="corrections-list">
            {corrections.slice(0, 4).map((corr, idx) => {
              const original = corr.user_said ?? corr.original ?? "";
              const better = corr.better_english ?? corr.better ?? "";
              const note = corr.explanation_pl ?? corr.note_pl ?? "";
              return (
                <li key={idx}>
                  {original && <span className="orig">Było: „{original}”</span>}{" "}
                  {better && <strong className="better">→ Lepiej: „{better}”</strong>}
                  {note && <span className="note"> ({note})</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {sentences.length > 0 && (
        <div className="box">
          <h3>Zdania do powtórzenia na głos</h3>
          <ol className="sentences-list">
            {sentences.slice(0, 3).map((sentence, idx) => (
              <li key={idx}>{sentence}</li>
            ))}
          </ol>
        </div>
      )}

      <div className="box next-round-box">
        <h3>Do zabrania na następną rundę (pakiet 4 słów)</h3>
        <div className="chips">
          {continuePlan.roundVocabulary.map((word, idx) => (
            <span key={idx} className="chip">
              {word}
            </span>
          ))}
        </div>
        {overflowBacklog.length > 0 && (
          <p className="muted small">
            Pozostałe zaległe w kolejce do kolejnych rund: {overflowBacklog.join(", ")}
          </p>
        )}
        {continuePlan.nextRoundTip && (
          <p className="tip">Wskazówka: {continuePlan.nextRoundTip}</p>
        )}
      </div>
    </article>
  );
};

export default PrintableA4Summary;
