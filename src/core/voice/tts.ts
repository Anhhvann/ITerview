import type { TtsOptions, TtsProvider } from "./types";

/** Chrome silently stops long utterances after ~15s, so speak sentence by sentence. */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?…\n]+[.!?…]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  return parts.length ? parts : [text];
}

let generation = 0;

export const webSpeechTts: TtsProvider = {
  id: "web-speech",
  isSupported: () => typeof window !== "undefined" && "speechSynthesis" in window,

  listVoices(lang) {
    if (!this.isSupported()) return [];
    const prefix = lang.slice(0, 2).toLowerCase();
    return window.speechSynthesis
      .getVoices()
      .filter((v) => v.lang.toLowerCase().startsWith(prefix))
      .map((v) => ({ name: v.name, lang: v.lang }));
  },

  speak(text, opts: TtsOptions) {
    if (!this.isSupported()) {
      opts.onError?.();
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const my = ++generation;
    const sentences = splitSentences(text);
    const voices = synth.getVoices();
    const prefix = opts.lang.slice(0, 2).toLowerCase();
    const voice = voices.find((v) => v.name === opts.voiceName) ?? voices.find((v) => v.lang.toLowerCase().startsWith(prefix));

    const next = (i: number) => {
      if (my !== generation) return; // cancelled or superseded
      if (i >= sentences.length) {
        opts.onEnd?.();
        return;
      }
      const u = new SpeechSynthesisUtterance(sentences[i]);
      u.lang = opts.lang;
      u.rate = opts.rate;
      if (voice) u.voice = voice;
      if (i === 0) u.onstart = () => my === generation && opts.onStart?.();
      u.onend = () => next(i + 1);
      u.onerror = (e) => {
        // "canceled"/"interrupted" come from our own cancel(): not a failure.
        if (my !== generation) return;
        if ((e as SpeechSynthesisErrorEvent).error === "canceled" || (e as SpeechSynthesisErrorEvent).error === "interrupted") return;
        opts.onError?.();
      };
      synth.speak(u);
    };
    next(0);
  },

  cancel() {
    generation++;
    if (this.isSupported()) window.speechSynthesis.cancel();
  },
};
