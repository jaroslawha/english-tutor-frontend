import type { RoundSummary } from "./security";

export interface VocabularyReviewItem {
  // Format z src/lib/security.ts
  item?: string;
  english_equivalent?: string;
  status?: string;
  tip_pl?: string;
  // Format rozszerzony / z backendu
  word?: string;
  meaning_pl?: string;
  mastered?: boolean;
  example_en?: string;
}

export interface RoundCorrection {
  user_said?: string;
  better_english?: string;
  explanation_pl?: string;
  original?: string;
  better?: string;
  note_pl?: string;
}

export type RoundSummaryPayload = Omit<
  RoundSummary,
  "corrections" | "vocabulary_review"
> & {
  overall_score?: number;
  summary?: string;
  is_short_transcript?: boolean;
  strengths?: string[];
  improvements?: string[];
  corrections?: RoundCorrection[];
  sentences_to_repeat?: string[];
  vocabulary_review?: VocabularyReviewItem[];
  vocabulary_used?: string[];
  unmastered_vocabulary?: string[];
  next_round_words?: string[];
  next_round_tip?: string;
  turns_count?: number;
  transcript_fallback?: Array<{ speaker?: string; text?: string }>;
};

export interface ContinueRoundPlan {
  nextRoundNumber: number;
  topic: string;
  level: string;
  durationSeconds: number;
  roundVocabulary: string[];
  pendingBacklog: string[];
  sentencesToRepeat: string[];
  nextRoundTip: string;
}

const normalizeKey = (w: string) => w.trim().toLowerCase().replace(/\s+/g, " ");

export function getVocabWord(item: VocabularyReviewItem): string {
  return (item.word ?? item.item ?? "").trim();
}

export function isVocabMastered(item: VocabularyReviewItem): boolean {
  if (typeof item.mastered === "boolean") {
    return item.mastered;
  }
  const st = (item.status ?? "").trim().toLowerCase();
  return (
    st === "opanowane" ||
    st === "mastered" ||
    st === "used" ||
    st === "ok"
  );
}

export function getVocabMeaning(item: VocabularyReviewItem): string {
  return (
    item.meaning_pl ??
    item.english_equivalent ??
    item.tip_pl ??
    ""
  ).trim();
}

export function buildContinueRoundPlan(params: {
  currentRoundNumber: number;
  topic: string;
  level: string;
  durationSeconds: number;
  previousBacklog: string[];
  roundVocabulary: string[];
  summary: RoundSummaryPayload;
}): ContinueRoundPlan {
  const {
    currentRoundNumber,
    topic,
    level,
    durationSeconds,
    previousBacklog,
    roundVocabulary,
    summary,
  } = params;

  const masteredSet = new Set<string>();
  for (const item of summary.vocabulary_review ?? []) {
    const label = getVocabWord(item);
    if (isVocabMastered(item) && label) {
      masteredSet.add(normalizeKey(label));
    }
  }
  for (const w of summary.vocabulary_used ?? []) {
    if (w) masteredSet.add(normalizeKey(w));
  }

  const backlogOrdered: string[] = [];
  const seenBacklog = new Set<string>();

  const pushUnique = (target: string[], seen: Set<string>, word: string) => {
    const clean = word.trim();
    if (!clean) return;
    const key = normalizeKey(clean);
    if (seen.has(key) || masteredSet.has(key)) return;
    seen.add(key);
    target.push(clean);
  };

  for (const w of previousBacklog) {
    pushUnique(backlogOrdered, seenBacklog, w);
  }
  for (const w of summary.unmastered_vocabulary ?? []) {
    pushUnique(backlogOrdered, seenBacklog, w);
  }
  for (const w of roundVocabulary) {
    pushUnique(backlogOrdered, seenBacklog, w);
  }

  const roundQueue: string[] = backlogOrdered.slice(0, 4);
  const queueKeys = new Set(roundQueue.map(normalizeKey));

  const candidateNewWords = [...(summary.next_round_words ?? [])];

  for (const cand of candidateNewWords) {
    if (roundQueue.length >= 4) break;
    const clean = cand.trim();
    if (!clean) continue;
    const key = normalizeKey(clean);
    if (!queueKeys.has(key) && !seenBacklog.has(key)) {
      queueKeys.add(key);
      roundQueue.push(clean);
    }
  }

  const topicFallbacks: Record<string, string[]> = {
    "wizyta u lekarza": ["prescription", "symptom", "appointment", "allergy"],
    "podróż i hotel": ["reservation", "receipt", "luggage", "checkout"],
  };
  const fallbackPool = topicFallbacks[topic.trim().toLowerCase()] ?? [
    "actually",
    "because",
    "for example",
    "in my opinion",
  ];
  for (const fb of fallbackPool) {
    if (roundQueue.length >= 4) break;
    const key = normalizeKey(fb);
    if (!queueKeys.has(key)) {
      queueKeys.add(key);
      roundQueue.push(fb);
    }
  }

  return {
    nextRoundNumber: currentRoundNumber + 1,
    topic,
    level,
    durationSeconds,
    roundVocabulary: roundQueue.slice(0, 4),
    pendingBacklog: backlogOrdered,
    sentencesToRepeat: (summary.sentences_to_repeat ?? []).slice(0, 4),
    nextRoundTip:
      summary.next_round_tip ||
      "Użyj na głos zaległych słów i powtórz zdania do utrwalenia.",
  };
}
