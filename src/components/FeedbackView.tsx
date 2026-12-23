import React from "react";
import type { ContinueRoundPlan, RoundSummaryPayload } from "../lib/vocabQueue";
import { PrintableA4Summary } from "./PrintableA4Summary";

export interface FeedbackViewProps {
  roundNumber: number;
  topic: string;
  level: string;
  durationSeconds: number;
  summary: RoundSummaryPayload;
  continuePlan: ContinueRoundPlan;
  onContinueTopic: (plan: ContinueRoundPlan) => void;
  onRestartForm: () => void;
  onRetrySummary?: () => void;
  isRetrying?: boolean;
}

export const FeedbackView: React.FC<FeedbackViewProps> = ({
  roundNumber,
  topic,
  level,
  durationSeconds,
  summary,
  continuePlan,
  onContinueTopic,
  onRestartForm,
  onRetrySummary,
  isRetrying = false,
}) => {
  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <section className="summary-shell">
      <header className="summary-header no-print">
        <span className="pill">Feedback po rundzie #{roundNumber} · Język polski</span>
        <h1>Podsumowanie rozmowy</h1>
        <p className="meta">
          Temat: <strong>{topic}</strong> ({level}) · Czas: {durationSeconds}s · Tury:{" "}
          {summary.turns_count ?? 0}
        </p>

        <div className="actions-row">
          <button type="button" className="btn-outline" onClick={handlePrintPdf}>
            Drukuj / Zapisz PDF (max 1 strona A4)
          </button>
          {onRetrySummary && (
            <button
              type="button"
              className="btn-outline"
              onClick={onRetrySummary}
              disabled={isRetrying}
            >
              {isRetrying ? "Ponawiam..." : "Ponów analizę AI"}
            </button>
          )}
        </div>
      </header>

      <PrintableA4Summary
        roundNumber={roundNumber}
        topic={topic}
        level={level}
        durationSeconds={durationSeconds}
        summary={summary}
        continuePlan={continuePlan}
      />

      <footer className="summary-footer no-print">
        <button type="button" className="btn-secondary" onClick={onRestartForm}>
          Rozpocznij nową rozmowę (edytuj formularz i słówka)
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onContinueTopic(continuePlan)}
        >
          Kontynuuj rozmowę na ten temat →
        </button>
      </footer>
    </section>
  );
};

export default FeedbackView;
