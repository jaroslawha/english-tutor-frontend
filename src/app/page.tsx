"use client";

import React, { useState } from "react";
import SetupForm from "@/components/SetupForm";
import LiveSession from "@/components/LiveSession";
import FeedbackView from "@/components/FeedbackView";
import { RoundConfig, RoundSummary, TranscriptTurn } from "@/lib/security";

type Step = "setup" | "live" | "loading_summary" | "feedback";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

const DEFAULT_CONFIG: RoundConfig = {
  level: "A2",
  topic: "Podróż i hotel",
  materials: "",
  vocabulary: ["rezerwacja", "bagaż", "opóźnienie", "rachunek"],
  correction_style: "end_of_turn",
  duration_seconds: 120,
  round_number: 1,
  handoff_note: "",
};

export default function HomePage() {
  const [step, setStep] = useState<Step>("setup");
  const [config, setConfig] = useState<RoundConfig>(DEFAULT_CONFIG);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [isPreparing, setIsPreparing] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const handleStartRound = async (cleanCfg: RoundConfig) => {
    setErrorBanner(null);
    setIsPreparing(true);
    try {
      const res = await fetch(`${API_BASE}/api/session/prepare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanCfg),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Nie udało się przygotować sesji.");
      }
      const data = await res.json();
      setConfig(data.clean_config || cleanCfg);
      setStep("live");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Błąd połączenia z backendem.");
    } finally {
      setIsPreparing(false);
    }
  };

  const handleRoundFinished = async (transcript: TranscriptTurn[]) => {
    setStep("loading_summary");
    setErrorBanner(null);
    try {
      const res = await fetch(`${API_BASE}/api/round/summary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config, transcript }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Nie udało się pobrać podsumowania.");
      }
      const data: RoundSummary = await res.json();
      setSummary(data);
      setStep("feedback");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Błąd podczas generowania feedbacku.");
      setStep("setup");
    }
  };

  // Opcja 1: Kontynuuj rozmowę na ten sam temat od razu w kolejnej rundzie
  const handleContinueSameTopic = () => {
    const nextConfig: RoundConfig = {
      ...config,
      round_number: config.round_number + 1,
      handoff_note: summary?.handoff_note || "",
      vocabulary:
        summary?.vocab_to_polish && summary.vocab_to_polish.length > 0
          ? summary.vocab_to_polish.slice(0, 15)
          : config.vocabulary,
    };
    setConfig(nextConfig);
    setSummary(null);
    void handleStartRound(nextConfig);
  };

  // Opcja 2: Rozpocznij nową rozmowę z uzupełnionym formularzem do edycji (np. dopisanie nowych słówek)
  const handleStartNewEdited = () => {
    const editedConfig: RoundConfig = {
      ...config,
      round_number: config.round_number + 1,
      handoff_note: summary?.handoff_note || "",
    };
    setConfig(editedConfig);
    setSummary(null);
    setStep("setup");
  };

  return (
    <main className="py-8 px-4">
      {errorBanner && (
        <div className="no-print mx-auto mb-5 max-w-3xl rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {errorBanner}
        </div>
      )}

      {step === "setup" && (
        <div className="no-print">
          <SetupForm initialConfig={config} isSubmitting={isPreparing} onStart={handleStartRound} />
        </div>
      )}

      {step === "live" && (
        <div className="no-print">
          <LiveSession config={config} wsBaseUrl={WS_BASE} onRoundFinished={handleRoundFinished} />
        </div>
      )}

      {step === "loading_summary" && (
        <div className="no-print mx-auto max-w-xl rounded-3xl border border-sky-200 bg-white/95 p-8 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-sky-200 border-t-sky-600" />
          <p className="mt-4 text-sm font-semibold text-slate-800">
            Przygotowuję podsumowanie po polsku i listę słownictwa do szlifowania...
          </p>
        </div>
      )}

      {step === "feedback" && summary && (
        <FeedbackView
          config={config}
          summary={summary}
          onContinueSameTopic={handleContinueSameTopic}
          onStartNewEdited={handleStartNewEdited}
        />
      )}
    </main>
  );
}
