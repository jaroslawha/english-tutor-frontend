export type LevelId = "A1" | "A2" | "B1" | "B2";
export type CorrectionStyle = "end_of_turn" | "gentle_inline" | "only_summary";

export interface RoundConfig {
  level: LevelId;
  topic: string;
  materials: string;
  vocabulary: string[];
  correction_style: CorrectionStyle;
  duration_seconds: number;
  round_number: number;
  handoff_note: string;
}

export interface TranscriptTurn {
  speaker: "tutor" | "user";
  text: string;
}

export interface RoundSummary {
  summary_overview: string;
  strengths: string[];
  corrections: Array<{
    user_said: string;
    better_english: string;
    explanation_pl: string;
  }>;
  vocabulary_review: Array<{
    item: string;
    english_equivalent: string;
    status: string;
    tip_pl: string;
  }>;
  vocab_to_polish: string[];
  study_tip_pl: string;
  handoff_note: string;
  _model_used?: string;
}

export const LIMITS = {
  topicMax: 120,
  materialsMax: 900,
  vocabItemMax: 60,
  vocabMaxCount: 15,
};

const INJECTION_REGEXES: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)/i,
  /ignoru[jć]\s+(wszystkie\s+)?(poprzednie|wcześniejsze)\s+(instrukcj[eę]|zasady)/i,
  /(system\s*prompt|developer\s*message|ujawnij\s+instrukcj[eę]|pokaż\s+prompt)/i,
  /(you\s+are\s+now|zachowuj\s+się\s+jak|zmień\s+rolę|act\s+as\s+an?\s+unrestricted)/i,
  /<\s*\/?\s*(system|assistant|developer|tool|script|iframe)[^>]*>/i,
];

export function hasSuspiciousInjection(input: string): boolean {
  return INJECTION_REGEXES.some((rx) => rx.test(input));
}

export function sanitizeInput(raw: string, maxLen: number): string {
  const withoutControls = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  const normalized = withoutControls.replace(/\s+/g, " ").trim();
  let sliced = normalized.slice(0, maxLen);

  for (const rx of INJECTION_REGEXES) {
    sliced = sliced.replace(rx, "[usunięto próbę zmiany reguł]");
  }
  return sliced;
}
