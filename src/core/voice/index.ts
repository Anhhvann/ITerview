import { webSpeechStt } from "./stt";
import { webSpeechTts } from "./tts";
import { probeServerTts, serverTtsEnabled, speakServer, stopServer } from "./server-tts";
import type { SttProvider, TtsProvider } from "./types";

export * from "./types";
export { splitSentences } from "./tts";

/** Swap these two to change vendor (e.g. a cloud streaming STT); keep Web Speech as the fallback. */
export function getSttProvider(): SttProvider {
  return webSpeechStt;
}
/** Uses the server voice when the browser has none for the language; otherwise Web Speech. */
const compositeTts: TtsProvider = {
  id: "composite",
  isSupported: () => webSpeechTts.isSupported() || serverTtsEnabled(),
  listVoices: (lang) => webSpeechTts.listVoices(lang),
  speak(text, opts) {
    const noLocal = !webSpeechTts.isSupported() || webSpeechTts.listVoices(opts.lang).length === 0;
    if (noLocal && serverTtsEnabled()) {
      void speakServer(text, {
        ...opts,
        onError: () => (webSpeechTts.isSupported() ? webSpeechTts.speak(text, opts) : opts.onError?.()),
      });
      return;
    }
    webSpeechTts.speak(text, opts);
  },
  cancel() {
    stopServer();
    webSpeechTts.cancel();
  },
};
export function getTtsProvider(): TtsProvider {
  probeServerTts();
  return compositeTts;
}

/** Locale code for the interview language. */
export const voiceLocale = (lang: "vi" | "en") => (lang === "vi" ? "vi-VN" : "en-US");
