import { FILLER_WORDS_EN, FILLER_WORDS_VI } from "@/config/rubrics";
import { InterviewLanguage, InterviewTurn, SpeechMetrics } from "@/types";

export function analyzeTextFillers(
  text: string,
  language: InterviewLanguage
): { count: number; found: string[]; wordCount: number } {
  const normalized = text.toLowerCase().trim();
  if (!normalized) return { count: 0, found: [], wordCount: 0 };

  const words = normalized.split(/\s+/).filter(Boolean);
  const dictionary = language === "vi" ? FILLER_WORDS_VI : FILLER_WORDS_EN;

  const found: string[] = [];
  let count = 0;

  for (const filler of dictionary) {
    const escaped = filler.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|\\s|[,.!?])${escaped}(?=$|\\s|[,.!?])`, "gi");
    const matches = normalized.match(regex);
    if (matches && matches.length > 0) {
      count += matches.length;
      if (!found.includes(filler)) found.push(filler);
    }
  }

  return { count, found, wordCount: words.length };
}

export function computeSpeechMetrics(
  turns: InterviewTurn[],
  language: InterviewLanguage
): SpeechMetrics {
  const userTurns = turns.filter((t) => t.speaker === "user");
  if (userTurns.length === 0) {
    return {
      wpm: 0,
      fillerCount: 0,
      fillerWordsFound: [],
      totalWords: 0,
      totalSpeakingSec: 0,
      avgResponseSec: 0,
      communicationScore: 60,
    };
  }

  let totalWords = 0;
  let totalSpeakingSec = 0;
  let fillerCount = 0;
  const fillerSet = new Set<string>();

  for (const turn of userTurns) {
    const analysis = analyzeTextFillers(turn.text, language);
    totalWords += analysis.wordCount;
    fillerCount += analysis.count;
    analysis.found.forEach((f) => fillerSet.add(f));
    totalSpeakingSec += Math.max(turn.durationSec ?? Math.round(analysis.wordCount / 2.2), 3);
  }

  const minutes = Math.max(totalSpeakingSec / 60, 0.25);
  const wpm = Math.round(totalWords / minutes);
  const avgResponseSec = Math.round(totalSpeakingSec / userTurns.length);

  // Score communication 0-100 based on optimal pace, low fillers, and substantive answers
  let score = 84;
  if (wpm < 75 || wpm > 200) score -= 12;
  else if (wpm >= 110 && wpm <= 165) score += 6;

  const fillersPerMin = fillerCount / minutes;
  if (fillersPerMin > 5) score -= 15;
  else if (fillersPerMin > 2.5) score -= 7;
  else if (fillerCount === 0) score += 5;

  const avgWords = totalWords / userTurns.length;
  if (avgWords < 12) score -= 18;
  else if (avgWords >= 28) score += 5;

  return {
    wpm,
    fillerCount,
    fillerWordsFound: Array.from(fillerSet),
    totalWords,
    totalSpeakingSec,
    avgResponseSec,
    communicationScore: Math.max(35, Math.min(98, Math.round(score))),
  };
}
