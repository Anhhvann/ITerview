import { splitSentences } from "./tts";
import type { TtsOptions } from "./types";

let enabled: boolean | null = null;
let probe: Promise<void> | null = null;
let audio: HTMLAudioElement | null = null;
let audioUrl: string | null = null;
let activeControllers: AbortController[] = [];
let gen = 0;

/** Client-side LRU cache for short/repeated phrases (greetings, transitions) to cut latency & API cost. */
const MAX_CACHE = 32;
const audioCache = new Map<string, Blob>();

function cacheGet(key: string): Blob | undefined {
  const hit = audioCache.get(key);
  if (!hit) return undefined;
  audioCache.delete(key);
  audioCache.set(key, hit);
  return hit;
}

function cacheSet(key: string, blob: Blob) {
  if (audioCache.size >= MAX_CACHE) {
    const oldest = audioCache.keys().next().value;
    if (oldest !== undefined) audioCache.delete(oldest);
  }
  audioCache.set(key, blob);
}

/** One-time check whether the server has speech configured. */
export function probeServerTts(): Promise<void> | undefined {
  if (probe || typeof window === "undefined") return probe ?? undefined;
  probe = fetch("/api/v1/tts")
    .then((r) => r.json())
    .then((j) => {
      enabled = Boolean(j?.enabled);
    })
    .catch(() => {
      enabled = false;
    });
  return probe;
}

export const serverTtsEnabled = () => enabled === true;

async function fetchChunk(sentence: string, lang: string, rate: number, controller: AbortController, gender = "female", slot = 0): Promise<Blob> {
  const key = `${lang}|${rate.toFixed(2)}|${gender}${slot}|${sentence}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  const res = await fetch("/api/v1/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: sentence, lang, rate, gender, slot }),
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]),
  });
  if (!res.ok) throw new Error("tts");
  const blob = await res.blob();
  if (sentence.length <= 240) cacheSet(key, blob);
  return blob;
}

function playBlob(blob: Blob, my: number, onFirstPlay?: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    if (my !== gen) return resolve();
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    audio = a;
    audioUrl = url;
    const cleanup = () => {
      a.onplaying = a.onended = a.onerror = null;
      if (audio === a) audio = null;
      if (audioUrl === url) audioUrl = null;
      URL.revokeObjectURL(url);
    };
    a.onplaying = () => {
      a.onplaying = null;
      if (my === gen) onFirstPlay?.();
    };
    a.onended = () => {
      cleanup();
      resolve();
    };
    a.onerror = () => {
      cleanup();
      reject(new Error("audio_play"));
    };
    a.play().catch((err) => {
      cleanup();
      reject(err);
    });
  });
}

/**
 * Sentence-chunked TTS playback with 1-sentence lookahead prefetch:
 * starts playing sentence 1 as soon as it arrives while prefetching sentence 2 in parallel.
 */
export async function speakServer(text: string, opts: TtsOptions): Promise<void> {
  const my = ++gen;
  stopServer(false);

  const chunks = splitSentences(text);
  if (chunks.length === 0) {
    opts.onEnd?.();
    return;
  }

  const lang = opts.lang.slice(0, 2);
  const rate = opts.rate ?? 1;
  let started = false;

  const startFetch = (sentence: string) => {
    const controller = new AbortController();
    activeControllers.push(controller);
    return fetchChunk(sentence, lang, rate, controller, opts.gender, opts.slot).finally(() => {
      activeControllers = activeControllers.filter((c) => c !== controller);
    });
  };

  try {
    let nextPromise: Promise<Blob> | null = startFetch(chunks[0]);

    for (let i = 0; i < chunks.length; i++) {
      if (my !== gen) return;
      const currentPromise = nextPromise!;
      // Prefetch the following sentence in parallel while current sentence loads/plays
      nextPromise = i + 1 < chunks.length ? startFetch(chunks[i + 1]) : null;

      const blob = await currentPromise;
      if (my !== gen) return;

      await playBlob(blob, my, () => {
        if (!started) {
          started = true;
          opts.onStart?.();
        }
      });
    }

    if (my === gen) {
      stopServer(false);
      opts.onEnd?.();
    }
  } catch {
    if (my === gen) {
      stopServer(false);
      opts.onError?.();
    }
  }
}

export function stopServer(bump = true): void {
  if (bump) gen++;
  for (const c of activeControllers) c.abort();
  activeControllers = [];
  if (audio) {
    audio.onended = audio.onerror = audio.onplaying = null;
    audio.pause();
    audio = null;
  }
  if (audioUrl) {
    URL.revokeObjectURL(audioUrl);
    audioUrl = null;
  }
}
