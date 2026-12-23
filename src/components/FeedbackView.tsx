import React, { useMemo } from "react";
import type { RoundConfig } from "../lib/security";
import {
  buildContinueRoundPlan,
  type ContinueRoundPlan,
  type RoundSummaryPayload,
} from "../lib/vocabQueue";
import { PrintableA4Summary } from "./PrintableA4Summary";

export interface FeedbackViewProps {
  config: RoundConfig;
  summary: RoundSummaryPayload;
  previousBacklog?: string[];
  onContinueSameTopic: (plan: ContinueRoundPlan) => void;
  onStartNewEdited: () => void;
  onRetrySummary?: () => void;
  isRetrying?: boolean;
}

export const FeedbackView: React.FC<FeedbackViewProps> = ({
  config,
  summary,
  previousBacklog = [],
  onContinueSameTopic,
  onStartNewEdited,
  onRetrySummary,
  isRetrying = false,
}) => {
  const continuePlan = useMemo(
    () =>
      buildContinueRoundPlan({
        currentRoundNumber: config.round_number,
        topic: config.topic,
        level: config.level,
        durationSeconds: config.duration_seconds,
        previousBacklog,
        roundVocabulary: config.vocabulary ?? [],
        summary,
      }),
    [config, previousBacklog, summary]
  );

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <section className="summary-shell">
      <header className="summary-header no-print">
        <span className="pill">Feedback po rundzie #{config.round_number} · Język polski</span>
        <h1>Podsumowanie rozmowy</h1>
        <p className="meta">
          Temat: <strong>{config.topic}</strong> ({config.level}) · Czas:{" "}
          {config.duration_seconds}s · Tury: {summary.turns_count ?? 0}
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
        roundNumber={config.round_number}
        topic={config.topic}
        level={config.level}
        durationSeconds={config.duration_seconds}
        summary={summary}
        continuePlan={continuePlan}
      />

      <footer className="summary-footer no-print">
        <button type="button" className="btn-secondary" onClick={onStartNewEdited}>
          Rozpocznij nową rozmowę (edytuj formularz i słówka)
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onContinueSameTopic(continuePlan)}
        >
          Kontynuuj rozmowę na ten temat →
        </button>
      </footer>
    </section>
  );
};

export default FeedbackView;
