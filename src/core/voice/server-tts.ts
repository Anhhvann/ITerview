import type { TtsOptions } from "./types";

let enabled: boolean | null = null;
let probe: Promise<void> | null = null;
let audio: HTMLAudioElement | null = null;
let gen = 0;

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

export async function speakServer(text: string, opts: TtsOptions): Promise<void> {
  const my = ++gen;
  stopServer(false);
  try {
    const res = await fetch("/api/v1/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang: opts.lang.slice(0, 2), rate: opts.rate }),
    });
    if (!res.ok) throw new Error("tts");
    const url = URL.createObjectURL(await res.blob());
    if (my !== gen) {
      URL.revokeObjectURL(url);
      return;
    }
    const a = new Audio(url);
    audio = a;
    a.onplay = () => my === gen && opts.onStart?.();
    a.onended = () => {
      URL.revokeObjectURL(url);
      if (my === gen) opts.onEnd?.();
    };
    a.onerror = () => {
      URL.revokeObjectURL(url);
      if (my === gen) opts.onError?.();
    };
    await a.play();
  } catch {
    if (my === gen) opts.onError?.();
  }
}

export function stopServer(bump = true): void {
  if (bump) gen++;
  if (audio) {
    audio.onended = audio.onerror = audio.onplay = null;
    audio.pause();
    audio = null;
  }
}
