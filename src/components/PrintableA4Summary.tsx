"use client";

import React from "react";
import { RoundConfig, RoundSummary } from "@/lib/security";

interface PrintableA4SummaryProps {
  config: RoundConfig;
  summary: RoundSummary;
}

/**
 * Kompaktowy arkusz nauki mieszczący się ściśle na 1 stronie A4 przy druku / eksporcie do PDF.
 */
export default function PrintableA4Summary({ config, summary }: PrintableA4SummaryProps) {
  return (
    <section
      aria-label="Arkusz nauki do druku PDF (1 strona A4)"
      className="print-a4-sheet hidden print:block rounded-xl border border-sky-200 bg-white p-4 text-[10px] leading-snug text-slate-900"
    >
      <div className="flex items-center justify-between border-b border-sky-200 pb-2 mb-2">
        <div>
          <h1 className="text-sm font-bold text-sky-950">
            English AI Tutor — Notatka i podsumowanie (Runda #{config.round_number})
          </h1>
          <p className="text-[9.5px] text-slate-600">
            Temat: <strong>{config.topic}</strong> · Poziom: <strong>{config.level}</strong> · Czas: {config.duration_seconds}s
          </p>
        </div>
        <span className="rounded bg-sky-100 px-2 py-0.5 text-[9px] font-semibold text-sky-900">1× A4</span>
      </div>

      <p className="mb-2 rounded bg-sky-50 p-2 text-[10px] text-slate-800">{summary.summary_overview}</p>

      <div className="grid grid-cols-2 gap-2.5 mb-2">
        <div className="rounded border border-sky-100 p-2">
          <div className="font-bold text-sky-900 mb-1">Co poszło dobrze</div>
          <ul className="list-disc pl-3.5 space-y-0.5">
            {(summary.strengths || []).slice(0, 3).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="rounded border border-sky-100 p-2">
          <div className="font-bold text-sky-900 mb-1">Słownictwo do dalszego szlifowania</div>
          <ul className="list-disc pl-3.5 space-y-0.5">
            {(summary.vocab_to_polish || []).slice(0, 6).map((v, i) => (
              <li key={i}>{v}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded border border-sky-100 p-2 mb-2">
        <div className="font-bold text-sky-900 mb-1">Poprawki i lepsze sformułowania</div>
        <div className="space-y-1">
          {(summary.corrections || []).slice(0, 3).map((c, i) => (
            <div key={i} className="border-b last:border-b-0 border-sky-50 pb-1 last:pb-0">
              <span className="font-semibold">EN:</span> {c.better_english}{" "}
              <span className="text-slate-600">({c.explanation_pl})</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded bg-sky-50/80 border border-sky-200 p-2 text-[9.5px] text-sky-950">
        <strong>Wskazówka do nauki:</strong> {summary.study_tip_pl}
      </div>
    </section>
  );
}
