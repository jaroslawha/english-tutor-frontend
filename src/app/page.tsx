"use client";

import React, { useState } from "react";
import SetupForm from "../components/SetupForm";
import LiveSession from "../components/LiveSession";
import FeedbackView from "../components/FeedbackView";
import { RoundConfig, RoundSummary, TranscriptTurn } from "../lib/security";

type Step = "setup" | "live" | "loading_summary" | "feedback";

interface BannerErrorState {
  code: string;
  message: string;
}

const rawApiBase =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

const API_BASE = rawApiBase.replace(/\/$/, "");

const WS_BASE = (
  process.env.NEXT_PUBLIC_WS_URL ||
  API_BASE.replace(/^https:\/\//i, "wss://").replace(/^http:\/\//i, "ws://")
).replace(/\/$/, "");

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

async function parseBackendError(res: Response, fallbackMessage: string): Promise<BannerErrorState> {
  try {
    const data = await res.json();
    const code = data?.code ? String(data.code) : `HTTP_${res.status}`;
    const detail = data?.detail || data?.message || fallbackMessage;
    return {
      code,
      message: String(detail),
    };
  } catch {
    return {
      code: `HTTP_${res.status}`,
      message: fallbackMessage,
    };
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 25000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default function HomePage() {
  const [step, setStep] = useState<Step>("setup");
  const [config, setConfig] = useState<RoundConfig>(DEFAULT_CONFIG);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [isPreparing, setIsPreparing] = useState<boolean>(false);
  const [bannerError, setBannerError] = useState<BannerErrorState | null>(null);

  const handleStartRound = async (cleanCfg: RoundConfig) => {
    setBannerError(null);
    setIsPreparing(true);

    const requestInit: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cleanCfg),
    };

    try {
      let res: Response;
      try {
        res = await fetchWithTimeout(`${API_BASE}/api/session/prepare`, requestInit, 25000);
      } catch {
        await new Promise((r) => setTimeout(r, 1500));
        res = await fetchWithTimeout(`${API_BASE}/api/session/prepare`, requestInit, 35000);
      }

      if (!res.ok) {
        const parsedErr = await parseBackendError(res, "Nie udało się przygotować sesji.");
        setBannerError(parsedErr);
        return;
      }
      const data = await res.json();
      setConfig(data.clean_config || cleanCfg);
      setStep("live");
    } catch {
      setBannerError({
        code: "NETWORK_ERROR",
        message: `Błąd połączenia z backendem (${API_BASE}). Sprawdź, czy serwer na Renderze jest aktywny.`,
      });
    } finally {
      setIsPreparing(false);
    }
  };

  const handleRoundFinished = async (transcript: TranscriptTurn[]) => {
    setStep("loading_summary");
    setBannerError(null);
    try {
      const res = await fetchWithTimeout(
        `${API_BASE}/api/round/summary`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ config, transcript }),
        },
        45000
      );
      if (!res.ok) {
        const parsedErr = await parseBackendError(res, "Nie udało się pobrać podsumowania.");
        setBannerError(parsedErr);
        setStep("setup");
        return;
      }
      const data: RoundSummary = await res.json();
      setSummary(data);
      setStep("feedback");
    } catch {
      setBannerError({
        code: "SUMMARY_NETWORK_ERROR",
        message: "Błąd podczas generowania feedbacku. Spróbuj ponownie.",
      });
      setStep("setup");
    }
  };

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
      {bannerError && (
        <div
          role="alert"
          className="no-print mx-auto mb-5 max-w-3xl rounded-2xl border border-rose-200 bg-rose-50/95 px-4 py-3 text-xs text-rose-900 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-rose-950">Komunikat z backendu</span>
            <span className="rounded-lg border border-rose-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-800">
              Kod: {bannerError.code}
            </span>
          </div>
          <p className="mt-1 leading-relaxed text-rose-800">{bannerError.message}</p>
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
