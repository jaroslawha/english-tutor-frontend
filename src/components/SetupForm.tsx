"use client";

import React, { useState } from "react";
import {
  CorrectionStyle,
  LIMITS,
  LevelId,
  RoundConfig,
  hasSuspiciousInjection,
  sanitizeInput,
} from "../lib/security";

const LEVELS: Array<{ id: LevelId; badge: string; label: string; desc: string }> = [
  { id: "A1", badge: "A1", label: "Początkujący", desc: "Proste zdania, wolne tempo, wsparcie" },
  { id: "A2", badge: "A2", label: "Podstawowy", desc: "Codzienne sytuacje, jasne pytania" },
  { id: "B1", badge: "B1", label: "Średniozaawansowany", desc: "Swobodniejsza rozmowa i opinie" },
  { id: "B2", badge: "B2", label: "Wyższy", desc: "Naturalne tempo, niuanse i korekty" },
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
  const [vocabInput, setVocabInput] = useState<string>("");
  const [vocabList, setVocabList] = useState<string[]>(initialConfig.vocabulary);
  const [correctionStyle, setCorrectionStyle] = useState<CorrectionStyle>(initialConfig.correction_style);
  const [durationSeconds, setDurationSeconds] = useState<number>(initialConfig.duration_seconds || 120);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);

  const handleTopicChange = (val: string) => {
    setTopic(val);
    if (hasSuspiciousInjection(val)) {
      setSecurityNotice(
        "Wykryto nietypowe frazy sterujące — zostaną automatycznie zneutralizowane przed wysłaniem."
      );
    } else {
      setSecurityNotice(null);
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

  const handleClearVocab = () => {
    setVocabList([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = sanitizeInput(topic, LIMITS.topicMax);
    if (cleanTopic.length < 2) {
      setSecurityNotice("Podaj temat lub scenkę rozmowy (co najmniej 2 znaki).");
      return;
    }

    const cleanVocab = vocabList
      .map((w) => sanitizeInput(w, LIMITS.vocabItemMax))
      .filter(Boolean)
      .slice(0, LIMITS.vocabMaxCount);

    onStart({
      ...initialConfig,
      level,
      topic: cleanTopic,
      materials: "",
      vocabulary: cleanVocab,
      correction_style: correctionStyle,
      duration_seconds: durationSeconds,
    });
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-sky-200/90 bg-white/95 p-5 sm:p-8 shadow-[0_18px_45px_-16px_rgba(2,132,199,0.22)]">
      {/* Nagłówek i etykieta rundy */}
      <div className="border-b border-sky-100 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-bold text-sky-800">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            Runda #{initialConfig.round_number} · v2.0
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
            Limit: {Math.floor(durationSeconds / 60)}:{String(durationSeconds % 60).padStart(2, "0")}
          </span>
        </div>

        <h1 className="mt-3.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Konfiguracja rozmowy z lektorem AI
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Rozmowa głosowa po <strong className="font-semibold text-slate-800">angielsku</strong>, a po rundzie{" "}
          <strong className="font-semibold text-slate-800">feedback po polsku</strong> oraz PDF 1×A4.
        </p>
      </div>

      {securityNotice && (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-sky-300 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-950"
        >
          {securityNotice}
        </div>
      )}

      {initialConfig.handoff_note && (
        <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-700">
          <span className="font-bold text-sky-900">Kontekst z poprzedniej rundy: </span>
          {initialConfig.handoff_note}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-7">
        {/* 1. Poziom języka */}
        <section className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <label className="text-sm font-bold text-slate-900">1. Poziom języka</label>
            <span className="rounded-lg bg-white px-2.5 py-0.5 text-xs font-bold text-sky-700 border border-sky-200">
              Wybrano: {level}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LEVELS.map((item) => {
              const active = level === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLevel(item.id)}
                  className={`flex items-start gap-3 text-left rounded-2xl border p-3.5 transition cursor-pointer ${
                    active
                      ? "border-sky-500 bg-sky-100/90 ring-2 ring-sky-400/50 shadow-xs"
                      : "border-sky-200/70 bg-white hover:border-sky-400 hover:bg-sky-50/60"
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                      active
                        ? "bg-sky-600 text-white"
                        : "bg-sky-100 text-sky-800"
                    }`}
                  >
                    {item.badge}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900">{item.label}</div>
                    <div className="mt-0.5 text-xs leading-snug text-slate-600">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Temat lub scenka rozmowy */}
        <section className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <label htmlFor="topic" className="text-sm font-bold text-slate-900">
              2. Temat lub scenka rozmowy
            </label>
            <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 border border-sky-200 tabular-nums">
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
            className="w-full rounded-2xl border border-sky-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-200/70"
          />

          <div className="mt-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-800 mb-2">
              Gotowe propozycje tematów:
            </div>
            <div className="flex flex-wrap gap-2">
              {TOPIC_PRESETS.map((preset) => {
                const isSelected = topic === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleTopicChange(preset)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "border-sky-600 bg-sky-600 text-white shadow-xs"
                        : "border-sky-200 bg-white text-sky-900 hover:bg-sky-100/70"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Słówka do szlifowania — etykietki */}
        <section className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label htmlFor="vocab" className="text-sm font-bold text-slate-900">
              3. Słówka do szlifowania (PL lub EN)
            </label>
            <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 border border-sky-200 tabular-nums">
              {vocabList.length}/{LIMITS.vocabMaxCount}
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Wpisz słówko po polsku lub angielsku (maks. {LIMITS.vocabItemMax} znaków) i dodaj jako etykietkę.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="vocab"
              type="text"
              maxLength={LIMITS.vocabItemMax * 3}
              value={vocabInput}
              onChange={(e) => setVocabInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddVocab(e);
              }}
              placeholder="np. rachunek, bagaż, schedule..."
              className="flex-1 rounded-2xl border border-sky-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-200/70"
            />
            <button
              type="button"
              onClick={() => handleAddVocab()}
              className="rounded-2xl border border-sky-300 bg-sky-600 px-5 py-3 text-sm font-bold text-white hover:bg-sky-700 transition cursor-pointer shrink-0"
            >
              + Dodaj
            </button>
          </div>

          {vocabList.length > 0 && (
            <div className="mt-4 rounded-2xl border border-sky-200/80 bg-white p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                  Aktywne etykietki słówek
                </span>
                <button
                  type="button"
                  onClick={handleClearVocab}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition cursor-pointer"
                >
                  Wyczyść wszystkie
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {vocabList.map((word) => (
                  <span
                    key={word}
                    className="inline-flex items-center gap-2 rounded-full border border-sky-300 bg-sky-50 pl-3.5 pr-2 py-1 text-xs font-bold text-sky-950"
                  >
                    <span>{word}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveVocab(word)}
                      aria-label={`Usuń słówko ${word}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-200/80 text-sky-900 hover:bg-rose-500 hover:text-white transition cursor-pointer leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 4. Reakcja lektora i czas rundy */}
        <section className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="correction" className="block text-sm font-bold text-slate-900 mb-2">
              4. Reakcja lektora w trakcie rozmowy
            </label>
            <select
              id="correction"
              value={correctionStyle}
              onChange={(e) => setCorrectionStyle(e.target.value as CorrectionStyle)}
              className="w-full rounded-2xl border border-sky-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-200/70"
            >
              <option value="end_of_turn">Krótka poprawka na końcu wypowiedzi</option>
              <option value="gentle_inline">Łagodnie bez przerywania toku</option>
              <option value="only_summary">Nie przerywaj wcale — wszystko w podsumowaniu</option>
            </select>
          </div>

          <div>
            <span className="block text-sm font-bold text-slate-900 mb-2">Czas trwania rundy</span>
            <div className="grid grid-cols-2 gap-2.5">
              {[60, 120].map((sec) => {
                const selected = durationSeconds === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationSeconds(sec)}
                    className={`rounded-2xl border py-3 px-3 text-xs font-bold transition cursor-pointer ${
                      selected
                        ? "border-sky-600 bg-sky-600 text-white shadow-xs"
                        : "border-sky-200 bg-white text-slate-800 hover:bg-sky-50"
                    }`}
                  >
                    {sec === 60 ? "1 minuta" : "2 minuty (max)"}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Przycisk startu */}
        <div className="pt-2 flex flex-col gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-600 via-sky-700 to-blue-700 px-7 py-4 text-sm sm:text-base font-extrabold text-white shadow-lg shadow-sky-700/25 hover:from-sky-700 hover:to-blue-800 disabled:opacity-50 transition cursor-pointer"
          >
            <span>{isSubmitting ? "Łączenie z serwerem..." : "Rozpocznij rozmowę"}</span>
            <span aria-hidden="true">→</span>
          </button>
          <p className="text-center text-xs text-slate-500">
            Po kliknięciu przeglądarka poprosi o dostęp do mikrofonu. Runda zakończy się automatycznie po upływie limitu czasu.
          </p>
        </div>
      </form>
    </div>
  );
}
