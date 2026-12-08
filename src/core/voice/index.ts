import { webSpeechStt } from "./stt";
import { webSpeechTts } from "./tts";
import type { SttProvider, TtsProvider } from "./types";

export * from "./types";
export { splitSentences } from "./tts";

/** Swap these two to change vendor (e.g. a cloud streaming STT); keep Web Speech as the fallback. */
export function getSttProvider(): SttProvider {
  return webSpeechStt;
}
export function getTtsProvider(): TtsProvider {
  return webSpeechTts;
}

/** Locale code for the interview language. */
export const voiceLocale = (lang: "vi" | "en") => (lang === "vi" ? "vi-VN" : "en-US");
