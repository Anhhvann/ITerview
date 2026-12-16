/**
 * Provider-agnostic voice interfaces. The interview room only talks to these,
 * so Web Speech can later be swapped for a cloud STT/TTS without touching the UI.
 */

export type SttErrorCode = "not-allowed" | "no-speech" | "network" | "unsupported" | "other";

export interface SttCallbacks {
  onStart?: () => void;
  /** Partial transcript of the phrase being spoken. */
  onInterim: (text: string) => void;
  /** A finished phrase. `confidence` is 0-1 when the provider reports it. */
  onFinal: (text: string, confidence?: number) => void;
  onError: (code: SttErrorCode, detail?: string) => void;
  /** The recognition session ended (user stop, silence timeout or error). */
  onEnd: () => void;
}

export interface SttSession {
  /** Finish gracefully (final results may still arrive). */
  stop(): void;
  /** Drop the session without further callbacks. */
  abort(): void;
}

export interface SttProvider {
  readonly id: string;
  isSupported(): boolean;
  start(lang: string, cb: SttCallbacks): SttSession;
}

export interface TtsOptions {
  lang: string;
  rate: number;
  voiceName?: string;
  /** Interviewer persona: gender and slot (index among personas) pick a distinct voice. */
  gender?: "female" | "male";
  slot?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export interface TtsProvider {
  readonly id: string;
  isSupported(): boolean;
  speak(text: string, opts: TtsOptions): void;
  cancel(): void;
  listVoices(lang: string): { name: string; lang: string }[];
}
