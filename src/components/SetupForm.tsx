"use client";

import React, { useState } from "react";
import {
  CorrectionStyle,
  LIMITS,
  LevelId,
  RoundConfig,
  hasSuspiciousInjection,
  sanitizeInput,
} from "@/lib/security";

const LEVELS: Array<{ id: LevelId; label: string; desc: string }> = [
  { id: "A1", label: "A1 · Początkujący", desc: "Proste zdania, wolne tempo, wsparcie" },
  { id: "A2", label: "A2 · Podstawowy", desc: "Codzienne sytuacje, jasne pytania" },
  { id: "B1", label: "B1 · Średniozaawansowany", desc: "Swobodniejsza rozmowa i opinie" },
  { id: "B2", label: "B2 · Wyższy", desc: "Naturalne tempo, niuanse i korekty" },
];

const TOPIC_PRESETS = [
  "W kawiarni i restauracji",
  "Podróż i hotel",
  "Rozmowa o pracę",
  "Plany na weekend",
  "Zakupy i zwroty",
];

interface SetupFormProps {
  initialConfig: RoundConfig;
  isSubmitting: boolean;
  onStart: (cleanConfig: RoundConfig) => void;
}

export default function SetupForm({ initialConfig, isSubmitting, onStart }: SetupFormProps) {
  const [level, setLevel] = useState<LevelId>(initialConfig.level);
  const [topic, setTopic] = useState<string>(initialConfig.topic);
  const [materials, setMaterials] = useState<string>(initialConfig.materials);
  const [vocabInput, setVocabInput] = useState<string>("");
  const [vocabList, setVocabList] = useState<string[]>(initialConfig.vocabulary);
  const [correctionStyle, setCorrectionStyle] = useState<CorrectionStyle>(initialConfig.correction_style);
  const [durationSeconds, setDurationSeconds] = useState<number>(initialConfig.duration_seconds || 120);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);

  const handleTopicChange = (val: string) => {
    setTopic(val);
    if (hasSuspiciousInjection(val)) {
      setSecurityNotice("Wykryto nietypowe frazy sterujące — zostaną automatycznie zneutralizowane przed wysłaniem.");
    } else {
      setSecurityNotice(null);
    }
  };

  const handleMaterialsChange = (val: string) => {
    setMaterials(val);
    if (hasSuspiciousInjection(val)) {
      setSecurityNotice("Wykryto nietypowe frazy sterujące w notatkach — zostaną zneutralizowane dla bezpieczeństwa.");
    }
  };

  const handleAddVocab = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parts = vocabInput
      .split(",")
      .map((s) => sanitizeInput(s, LIMITS.vocabItemMax))
      .filter(Boolean);

    if (!parts.length) return;
    const merged = Array.from(new Set([...vocabList, ...parts])).slice(0, LIMITS.vocabMaxCount);
    setVocabList(merged);
    setVocabInput("");
  };

  const handleRemoveVocab = (word: string) => {
    setVocabList((prev) => prev.filter((item) => item !== word));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = sanitizeInput(topic, LIMITS.topicMax);
    if (cleanTopic.length < 2) {
      setSecurityNotice("Podaj temat lub scenkę rozmowy (min. 2 znaki).");
      return;
    }

    const cleanMaterials = sanitizeInput(materials, LIMITS.materialsMax);
    const cleanVocab = vocabList
      .map((w) => sanitizeInput(w, LIMITS.vocabItemMax))
      .filter(Boolean)
      .slice(0, LIMITS.vocabMaxCount);

    onStart({
      ...initialConfig,
      level,
      topic: cleanTopic,
      materials: cleanMaterials,
      vocabulary: cleanVocab,
      correction_style: correctionStyle,
      duration_seconds: durationSeconds,
    });
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-sky-200/90 bg-white/90 p-6 sm:p-8 shadow-[0_14px_40px_-14px_rgba(14,116,144,0.18)] backdrop-blur-sm">
      {/* Nagłówek */}
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4 border-b border-sky-100 pb-5">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3.5 py-1 text-xs font-semibold text-sky-800">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            Runda #{initialConfig.round_number} · Rozmowa po angielsku · Feedback po polsku
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Konfiguracja rozmowy z lektorem AI
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Słówka możesz wpisać <strong>po polsku lub po angielsku</strong>. Rozmawiasz po angielsku, a po rundzie dostajesz podsumowanie PL i PDF 1×A4.
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/90 px-4 py-2.5 text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Limit rundy</div>
          <div className="text-lg font-bold text-slate-900">
            {Math.floor(durationSeconds / 60)}:{String(durationSeconds % 60).padStart(2, "0")}
          </div>
        </div>
      </div>

      {securityNotice && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-sky-300 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900"
        >
          {securityNotice}
        </div>
      )}

      {initialConfig.handoff_note && (
        <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-700">
          <span className="font-semibold text-sky-900">Kontekst z poprzedniej rundy: </span>
          {initialConfig.handoff_note}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Poziom */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-2.5">1. Poziom języka</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LEVELS.map((item) => {
              const active = level === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLevel(item.id)}
                  className={`text-left rounded-2xl border p-3.5 transition cursor-pointer ${
                    active
                      ? "border-sky-500 bg-sky-100/80 ring-2 ring-sky-300/60"
                      : "border-sky-100 bg-sky-50/40 hover:border-sky-300 hover:bg-sky-50"
                  }`}
                >
                  <div className="font-semibold text-sm text-slate-900">{item.label}</div>
                  <div className="mt-0.5 text-xs text-slate-600">{item.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Temat */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="topic" className="text-sm font-semibold text-slate-800">
              2. Temat lub scenka rozmowy
            </label>
            <span className="text-xs text-slate-500">
              {topic.length}/{LIMITS.topicMax}
            </span>
          </div>
          <input
            id="topic"
            type="text"
            required
            maxLength={LIMITS.topicMax}
            value={topic}
            onChange={(e) => handleTopicChange(e.target.value)}
            placeholder="np. Rezerwacja pokoju, rozmowa o pracy, codzienne nawyki..."
            className="w-full rounded-2xl border border-sky-200 bg-sky-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/70"
          />
          <div className="mt-2.5 flex flex-wrap gap-2">
            {TOPIC_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleTopicChange(preset)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  topic === preset
                    ? "bg-sky-600 text-white"
                    : "bg-sky-100 text-sky-800 hover:bg-sky-200/80"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Słownictwo PL / EN */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="vocab" className="text-sm font-semibold text-slate-800">
              3. Słówka i zwroty do przećwiczenia (po polsku lub angielsku)
            </label>
            <span className="text-xs text-slate-500">
              {vocabList.length}/{LIMITS.vocabMaxCount} · max {LIMITS.vocabItemMax} znaków/pozycję
            </span>
          </div>
          <div className="flex gap-2">
            <input
              id="vocab"
              type="text"
              maxLength={LIMITS.vocabItemMax * 3}
              value={vocabInput}
              onChange={(e) => setVocabInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddVocab(e);
              }}
              placeholder="np. rachunek, opóźnienie lotu, schedule, recommend..."
              className="flex-1 rounded-2xl border border-sky-200 bg-sky-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/70"
            />
            <button
              type="button"
              onClick={() => handleAddVocab()}
              className="rounded-2xl bg-sky-200/80 px-4 py-2.5 text-sm font-semibold text-sky-900 hover:bg-sky-300/80 transition cursor-pointer"
            >
              Dodaj
            </button>
          </div>

          {vocabList.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 rounded-2xl border border-sky-100 bg-sky-50/60 p-3">
              {vocabList.map((word) => (
                <span
                  key={word}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-1 text-xs font-medium text-slate-800"
                >
                  {word}
                  <button
                    type="button"
                    onClick={() => handleRemoveVocab(word)}
                    aria-label={`Usuń ${word}`}
                    className="text-slate-400 hover:text-rose-600 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Materiały + styl korekty + czas rundy */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="materials" className="text-sm font-semibold text-slate-800">
                4. Materiały / notatki do rozmowy
              </label>
              <span className="text-xs text-slate-500">
                {materials.length}/{LIMITS.materialsMax}
              </span>
            </div>
            <textarea
              id="materials"
              rows={4}
              maxLength={LIMITS.materialsMax}
              value={materials}
              onChange={(e) => handleMaterialsChange(e.target.value)}
              placeholder="Wklej krótką notatkę, zagadnienia lub pytania, które chcesz poćwiczyć..."
              className="w-full rounded-2xl border border-sky-200 bg-sky-50/50 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/70"
            />
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="correction" className="block text-sm font-semibold text-slate-800 mb-2">
                Reakcja lektora w trakcie rozmowy
              </label>
              <select
                id="correction"
                value={correctionStyle}
                onChange={(e) => setCorrectionStyle(e.target.value as CorrectionStyle)}
                className="w-full rounded-2xl border border-sky-200 bg-sky-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/70"
              >
                <option value="end_of_turn">Krótka poprawka na końcu wypowiedzi</option>
                <option value="gentle_inline">Łagodnie bez przerywania toku</option>
                <option value="only_summary">Nie przerywaj wcale — wszystko w podsumowaniu</option>
              </select>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-2">Czas trwania rundy</span>
              <div className="flex gap-2">
                {[60, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationSeconds(sec)}
                    className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition cursor-pointer ${
                      durationSeconds === sec
                        ? "border-sky-500 bg-sky-100 text-sky-900"
                        : "border-sky-200 bg-white text-slate-600 hover:bg-sky-50"
                    }`}
                  >
                    {sec === 60 ? "1 minuta" : "2 minuty (max)"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Przycisk startu */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-sky-100">
          <span className="text-xs text-slate-500">
            Rozmowa odbywa się strumieniowo po angielsku z automatycznym limitem czasu rundy.
          </span>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-sky-600/25 hover:from-sky-700 hover:to-blue-700 disabled:opacity-50 transition cursor-pointer"
          >
            <span>{isSubmitting ? "Łączenie..." : "Rozpocznij rozmowę"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>
    </div>
  );
      }
