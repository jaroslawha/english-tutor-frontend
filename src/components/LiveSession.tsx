"use client";

import React, { useEffect, useRef, useState } from "react";
import { PcmAudioPlayer, float32ToPcm16Buffer } from "@/lib/audio";
import { RoundConfig, TranscriptTurn } from "@/lib/security";

interface LiveSessionProps {
  config: RoundConfig;
  wsBaseUrl: string;
  onRoundFinished: (transcript: TranscriptTurn[]) => void;
}

interface SessionErrorState {
  code: string;
  message: string;
}

export default function LiveSession({ config, wsBaseUrl, onRoundFinished }: LiveSessionProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(config.duration_seconds);
  const [statusText, setStatusText] = useState<string>("Łączenie z lektorem...");
  const [activeModel, setActiveModel] = useState<string>("");
  const [micMuted, setMicMuted] = useState<boolean>(false);
  const [tutorLines, setTutorLines] = useState<string[]>([]);
  const [sessionError, setSessionError] = useState<SessionErrorState | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const micMutedRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const playerRef = useRef<PcmAudioPlayer | null>(null);
  const currentTutorBufferRef = useRef<string>("");
  const transcriptRef = useRef<TranscriptTurn[]>([]);
  const finishedRef = useRef<boolean>(false);

  micMutedRef.current = micMuted;

  const cleanupMediaAndSocket = (sendEndSignal = false) => {
    if (currentTutorBufferRef.current.trim()) {
      transcriptRef.current.push({ speaker: "tutor", text: currentTutorBufferRef.current.trim() });
      currentTutorBufferRef.current = "";
    }

    if (sendEndSignal) {
      try {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "end_round" }));
        }
      } catch {
        // ignoruj błąd wysyłki przy zamykaniu
      }
    }

    try {
      wsRef.current?.close();
    } catch {
      // ignoruj błąd zamykania gniazda
    }
    wsRef.current = null;

    try {
      processorRef.current?.disconnect();
    } catch {
      // ignoruj
    }
    processorRef.current = null;

    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {
      // ignoruj
    }
    streamRef.current = null;

    try {
      void audioCtxRef.current?.close();
    } catch {
      // ignoruj
    }
    audioCtxRef.current = null;

    try {
      playerRef.current?.stop();
    } catch {
      // ignoruj
    }
  };

  const triggerBackendError = (code: string, message: string) => {
    if (finishedRef.current) return;
    setSessionError({
      code: code || "LIVE_SESSION_ERROR",
      message: message || "Wystąpił błąd podczas połączenia z lektorem.",
    });
    setStatusText("Sesja zatrzymana z powodu błędu");
    setMicMuted(true);
    cleanupMediaAndSocket(false);
  };

  const finalizeRound = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    cleanupMediaAndSocket(!sessionError);
    onRoundFinished(transcriptRef.current);
  };

  useEffect(() => {
    const player = new PcmAudioPlayer(24000);
    playerRef.current = player;

    const wsUrl = `${wsBaseUrl.replace(/\/$/, "")}/ws/live-tutor`;
    const ws = new WebSocket(wsUrl);
    ws.binaryType = "arraybuffer";
    wsRef.current = ws;

    ws.onopen = () => {
      try {
        ws.send(JSON.stringify({ type: "init_session", config }));
      } catch {
        triggerBackendError(
          "WS_SEND_INIT_FAILED",
          "Nie udało się wysłać konfiguracji rundy do serwera."
        );
      }
    };

    ws.onmessage = async (event) => {
      if (finishedRef.current) return;

      if (event.data instanceof ArrayBuffer) {
        player.playPcmChunk(event.data);
        return;
      }
      if (event.data instanceof Blob) {
        const buf = await event.data.arrayBuffer();
        player.playPcmChunk(buf);
        return;
      }

      try {
        const payload = JSON.parse(String(event.data));
        if (payload.type === "session_ready") {
          setActiveModel(payload.model || "Gemini Live");
          setStatusText("Rozmowa trwa — mów po angielsku");
          await startMicrophone(ws);
        } else if (payload.type === "tutor_transcript") {
          currentTutorBufferRef.current += payload.text || "";
          setTutorLines((prev) => {
            const copy = [...prev];
            if (copy.length === 0) {
              copy.push(currentTutorBufferRef.current);
            } else {
              copy[copy.length - 1] = currentTutorBufferRef.current;
            }
            return copy;
          });
        } else if (payload.type === "turn_complete") {
          if (currentTutorBufferRef.current.trim()) {
            transcriptRef.current.push({ speaker: "tutor", text: currentTutorBufferRef.current.trim() });
            currentTutorBufferRef.current = "";
            setTutorLines((prev) => [...prev, ""]);
          }
        } else if (payload.type === "round_timeout") {
          finalizeRound();
        } else if (payload.type === "error") {
          triggerBackendError(
            String(payload.code || "BACKEND_LIVE_ERROR"),
            String(payload.message || "Wystąpił błąd podczas rozmowy głosowej.")
          );
        }
      } catch {
        // pomiń komunikaty niebędące poprawnym JSON-em
      }
    };

    ws.onerror = () => {
      if (!finishedRef.current) {
        triggerBackendError(
          "WEBSOCKET_CONNECTION_ERROR",
          "Nie udało się utrzymać połączenia WebSocket z backendem. Sprawdź status usługi na Renderze."
        );
      }
    };

    ws.onclose = (ev) => {
      if (!finishedRef.current && ev.code !== 1000) {
        triggerBackendError(
          `WS_CLOSED_${ev.code}`,
          ev.reason || "Połączenie głosowe z serwerem zostało zamknięte."
        );
      } else if (!finishedRef.current) {
        setStatusText("Sesja zakończona");
      }
    };

    async function startMicrophone(socket: WebSocket) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
        streamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx({ sampleRate: 16000 });
        audioCtxRef.current = ctx;

        const source = ctx.createMediaStreamSource(stream);
        const processor = ctx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (audioEvent) => {
          if (finishedRef.current || micMutedRef.current) return;
          if (socket.readyState !== WebSocket.OPEN) return;

          const inputData = audioEvent.inputBuffer.getChannelData(0);
          const pcmBuffer = float32ToPcm16Buffer(inputData);
          try {
            socket.send(pcmBuffer);
          } catch {
            triggerBackendError(
              "AUDIO_STREAM_SEND_ERROR",
              "Błąd podczas przesyłania dźwięku z mikrofonu do serwera."
            );
          }
        };

        source.connect(processor);
        processor.connect(ctx.destination);
      } catch {
        triggerBackendError(
          "MICROPHONE_PERMISSION_DENIED",
          "Brak dostępu do mikrofonu. Zezwól na użycie mikrofonu w ustawieniach przeglądarki."
        );
      }
    }

    return () => {
      finishedRef.current = true;
      cleanupMediaAndSocket(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Odliczanie czasu rundy (maksymalnie 120s) — zatrzymuje się przy błędzie sesji
  useEffect(() => {
    if (sessionError) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          finalizeRound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionError]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-sky-200 bg-white/95 p-6 sm:p-8 shadow-[0_14px_40px_-14px_rgba(14,116,144,0.18)]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sky-100 pb-4">
        <div>
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              sessionError ? "bg-rose-100 text-rose-800" : "bg-sky-100 text-sky-800"
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                sessionError ? "bg-rose-600" : "animate-pulse bg-sky-600"
              }`}
            />
            {statusText}
          </span>
          <h2 className="mt-2 text-xl font-bold text-slate-900">
            Runda #{config.round_number}: {config.topic}
          </h2>
          <p className="text-xs text-slate-500">
            Poziom {config.level} · Tylko angielski {activeModel ? `· Model: ${activeModel}` : ""}
          </p>
        </div>

        <div
          className={`rounded-2xl border px-4 py-2 text-right ${
            sessionError
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : secondsLeft <= 20
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : "border-sky-200 bg-sky-50 text-slate-900"
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-700">Pozostało</div>
          <div className="text-2xl font-extrabold tabular-nums">
            {mm}:{ss}
          </div>
        </div>
      </div>

      {/* Czytelny komunikat błędu wraz z kodem błędu z backendu */}
      {sessionError && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-rose-950">Wystąpił problem z rozmową głosową</span>
            <span className="rounded-lg border border-rose-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-800">
              Kod: {sessionError.code}
            </span>
          </div>
          <p className="mt-1.5 leading-relaxed text-rose-800">{sessionError.message}</p>
        </div>
      )}

      {/* Słownictwo do szlifowania */}
      {config.vocabulary.length > 0 && (
        <div className="mt-5">
          <div className="text-xs font-semibold text-sky-900 mb-2">Słówka do szlifowania w tej rundzie:</div>
          <div className="flex flex-wrap gap-1.5">
            {config.vocabulary.map((w) => (
              <span
                key={w}
                className="rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-900"
              >
                {w}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Podgląd wypowiedzi lektora */}
      <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/50 p-4 min-h-[120px] max-h-[220px] overflow-y-auto">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 mb-1.5">
          Wypowiedzi lektora (EN)
        </div>
        {tutorLines.filter(Boolean).length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            {sessionError
              ? "Brak dalszych wypowiedzi — sesja została bezpiecznie zatrzymana."
              : "Lektor zaraz się przywita lub poczeka na Twoją pierwszą wypowiedź..."}
          </p>
        ) : (
          <div className="space-y-2 text-sm text-slate-800">
            {tutorLines
              .filter(Boolean)
              .map((line, idx) => (
                <p key={idx} className="leading-relaxed">
                  {line}
                </p>
              ))}
          </div>
        )}
      </div>

      {/* Sterowanie */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={Boolean(sessionError)}
          onClick={() => setMicMuted((m) => !m)}
          className={`rounded-2xl border px-4 py-2.5 text-xs font-semibold transition ${
            sessionError
              ? "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
              : micMuted
              ? "border-sky-400 bg-sky-200 text-sky-950 cursor-pointer"
              : "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 cursor-pointer"
          }`}
        >
          {micMuted ? "Mikrofon wyciszony (kliknij, aby mówić)" : "Wycisz mikrofon / pauza"}
        </button>

        <button
          type="button"
          onClick={finalizeRound}
          className={`rounded-2xl px-5 py-2.5 text-xs font-semibold text-white transition cursor-pointer ${
            sessionError
              ? "bg-rose-700 hover:bg-rose-800"
              : "bg-sky-700 hover:bg-sky-800"
          }`}
        >
          {sessionError
            ? "Bezpiecznie zakończ rundę i przejdź dalej"
            : "Zakończ rundę i zobacz feedback PL"}
        </button>
      </div>
    </div>
  );
                                     }
