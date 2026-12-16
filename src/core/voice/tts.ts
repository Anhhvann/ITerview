import type { TtsOptions, TtsProvider } from "./types";

/** Chrome silently stops long utterances after ~15s, so speak sentence by sentence. */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?…\n]+[.!?…]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  return parts.length ? parts : [text];
}

let generation = 0;

const FEMALE = /hoaimy|linh|zira|female|jenny|aria|samantha|hazel|susan|nữ/i;
const MALE = /namminh|david|mark|guy|male|daniel|james|george|nam\b/i;
const SLOT_PITCH = [1, 0.85, 1.12];
const SLOT_RATE = [1, 0.96, 1.03];

/** User's explicit pick wins; otherwise match the persona's gender, then spread personas over the available voices. */
function chooseVoice(voices: SpeechSynthesisVoice[], prefix: string, opts: TtsOptions): SpeechSynthesisVoice | undefined {
  const named = voices.find((v) => v.name === opts.voiceName);
  if (named) return named;
  const local = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (local.length === 0) return undefined;
  const wanted = opts.gender === "male" ? MALE : FEMALE;
  const other = opts.gender === "male" ? FEMALE : MALE;
  const byGender = local.filter((v) => wanted.test(v.name) && !other.test(v.name));
  const pool = byGender.length ? byGender : local;
  return pool[(opts.slot ?? 0) % pool.length];
}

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
    const voice = chooseVoice(voices, prefix, opts);

    const next = (i: number) => {
      if (my !== generation) return; // cancelled or superseded
      if (i >= sentences.length) {
        opts.onEnd?.();
        return;
      }
      const u = new SpeechSynthesisUtterance(sentences[i]);
      u.lang = opts.lang;
      u.rate = opts.rate * (SLOT_RATE[opts.slot ?? 0] ?? 1);
      u.pitch = SLOT_PITCH[opts.slot ?? 0] ?? 1;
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
