/** Voice preferences. Edited on the Settings page (Prompt 8); the room already reads them. */

export interface VoicePrefs {
  /** Silence (ms) after the last speech before the answer is auto-sent. */
  silenceMs: number;
  subtitles: boolean;
  rate: number;
  voiceName?: string;
}

export const DEFAULT_VOICE_PREFS: VoicePrefs = { silenceMs: 1500, subtitles: true, rate: 1 };

const KEY = "intervai_voice_prefs";

export function loadVoicePrefs(): VoicePrefs {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (!raw) return DEFAULT_VOICE_PREFS;
    const p = JSON.parse(raw) as Partial<VoicePrefs>;
    return {
      silenceMs: Math.min(5000, Math.max(800, Number(p.silenceMs) || DEFAULT_VOICE_PREFS.silenceMs)),
      subtitles: p.subtitles !== false,
      rate: Math.min(1.6, Math.max(0.6, Number(p.rate) || 1)),
      voiceName: typeof p.voiceName === "string" ? p.voiceName : undefined,
    };
  } catch {
    return DEFAULT_VOICE_PREFS;
  }
}

export function saveVoicePrefs(p: VoicePrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}
