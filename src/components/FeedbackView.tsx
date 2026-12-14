"use client";

import React from "react";
import { RoundConfig, RoundSummary } from "@/lib/security";
import PrintableA4Summary from "./PrintableA4Summary";

interface FeedbackViewProps {
  config: RoundConfig;
  summary: RoundSummary;
  onContinueSameTopic: () => void;
  onStartNewEdited: () => void;
}

export default function FeedbackView({
  config,
  summary,
  onContinueSameTopic,
  onStartNewEdited,
}: FeedbackViewProps) {
  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <>
      <div className="no-print mx-auto max-w-3xl rounded-3xl border border-sky-200 bg-white/95 p-6 sm:p-8 shadow-[0_14px_40px_-14px_rgba(14,116,144,0.18)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-100 pb-5">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3.5 py-1 text-xs font-semibold text-sky-800">
              Feedback po rundzie #{config.round_number} · Język polski
            </span>
            <h2 className="mt-2.5 text-2xl font-bold text-slate-900">Podsumowanie rozmowy</h2>
            <p className="mt-1 text-sm text-slate-600">
              Temat: <strong className="text-slate-800">{config.topic}</strong> ({config.level})
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 rounded-2xl border border-sky-300 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 transition cursor-pointer"
          >
            <span>Drukuj / Zapisz PDF (max 1 strona A4)</span>
          </button>
        </div>

        <p className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/70 p-4 text-sm leading-relaxed text-slate-800">
          {summary.summary_overview}
        </p>

        {/* Co poszło dobrze + Słownictwo do szlifowania */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4">
            <h3 className="text-sm font-bold text-sky-950 mb-2.5">Co poszło dobrze</h3>
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
              {(summary.strengths || []).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-100/50 p-4">
            <h3 className="text-sm font-bold text-sky-950 mb-2.5">Słownictwo do dalszego szlifowania</h3>
            {(summary.vocab_to_polish || []).length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {summary.vocab_to_polish.map((word, idx) => (
                  <span
                    key={idx}
                    className="rounded-xl border border-sky-200 bg-white px-3 py-1 text-xs font-semibold text-sky-900"
                  >
                    {word}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600">Świetnie — wszystkie słówka z listy zostały opanowane.</p>
            )}
          </div>
        </div>

        {/* Poprawki */}
        {(summary.corrections || []).length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Poprawki i lepsze sformułowania</h3>
            <div className="space-y-3">
              {summary.corrections.map((c, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-sky-100 bg-white p-4 text-sm shadow-2xs"
                >
                  {c.user_said && (
                    <div className="text-xs text-slate-500">
                      Twoja próba: <span className="line-through">{c.user_said}</span>
                    </div>
                  )}
                  <div className="mt-1 font-semibold text-sky-900">Lepsza wersja EN: {c.better_english}</div>
                  <div className="mt-1 text-xs text-slate-700">{c.explanation_pl}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Wskazówka */}
        {summary.study_tip_pl && (
          <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-950">
            <strong className="font-semibold">Wskazówka do nauki: </strong>
            {summary.study_tip_pl}
          </div>
        )}

        {/* Dwie główne opcje przejścia dalej */}
        <div className="mt-7 pt-5 border-t border-sky-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onStartNewEdited}
            className="rounded-2xl border border-sky-300 bg-white px-5 py-3 text-sm font-semibold text-sky-900 hover:bg-sky-50 transition cursor-pointer"
          >
            Rozpocznij nową rozmowę (edytuj formularz i słówka)
          </button>

          <button
            type="button"
            onClick={onContinueSameTopic}
            className="rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-sky-600/25 hover:from-sky-700 hover:to-blue-700 transition cursor-pointer"
          >
            Kontynuuj rozmowę na ten temat →
          </button>
        </div>
      </div>

      {/* Arkusz do druku / PDF ściśle 1 strona A4 */}
      <PrintableA4Summary config={config} summary={summary} />
    </>
  );
}
