import type { SttCallbacks, SttErrorCode, SttProvider, SttSession } from "./types";

interface RecognitionResultLike {
  isFinal: boolean;
  [index: number]: { transcript: string; confidence?: number };
}
interface RecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: RecognitionResultLike };
}
interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((e: RecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => RecognitionLike;

function getCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const mapError = (e: string): SttErrorCode =>
  e === "not-allowed" || e === "service-not-allowed" ? "not-allowed" : e === "no-speech" ? "no-speech" : e === "network" ? "network" : "other";

/** Browser Web Speech API (Chrome/Edge). Used as the default and as the fallback provider. */
export const webSpeechStt: SttProvider = {
  id: "web-speech",
  isSupported: () => getCtor() !== null,
  start(lang, cb: SttCallbacks): SttSession {
    const Ctor = getCtor();
    if (!Ctor) {
      queueMicrotask(() => {
        cb.onError("unsupported");
        cb.onEnd();
      });
      return { stop() {}, abort() {} };
    }
    const rec = new Ctor();
    let aborted = false;
    const finalIndexes = new Set<number>();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onstart = () => !aborted && cb.onStart?.();
    rec.onresult = (e) => {
      if (aborted) return;
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const alt = r[0];
        if (r.isFinal) {
          if (finalIndexes.has(i)) continue;
          finalIndexes.add(i);
          cb.onFinal(alt.transcript.trim(), alt.confidence);
        }
        else interim += alt.transcript;
      }
      cb.onInterim(interim.trim());
    };
    rec.onerror = (e) => !aborted && cb.onError(mapError(e.error), e.error);
    rec.onend = () => !aborted && cb.onEnd();
    try {
      rec.start();
    } catch {
      queueMicrotask(() => cb.onError("other", "start-failed"));
    }
    return {
      stop: () => {
        try {
          rec.stop();
        } catch {
          /* already stopped */
        }
      },
      abort: () => {
        aborted = true;
        try {
          rec.abort();
        } catch {
          /* already stopped */
        }
      },
    };
  },
};
