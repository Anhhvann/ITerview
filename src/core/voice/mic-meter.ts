/** Real-time microphone level bars from an AnalyserNode. Used by the mic check and the interview room. */

export interface MicMeter {
  stop(): void;
}

export type MicMeterResult = { ok: true; meter: MicMeter } | { ok: false; reason: "denied" | "unavailable" };

export async function startMicMeter(onLevels: (bars: number[]) => void, barCount = 24): Promise<MicMeterResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return { ok: false, reason: "unavailable" };
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    const name = (e as DOMException).name;
    return { ok: false, reason: name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable" };
  }
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 128;
  analyser.smoothingTimeConstant = 0.75;
  source.connect(analyser);
  const data = new Uint8Array(analyser.frequencyBinCount);
  let raf = 0;
  let stopped = false;

  const tick = () => {
    if (stopped) return;
    analyser.getByteFrequencyData(data);
    const bars: number[] = [];
    const usable = Math.min(data.length, 48); // speech lives in the low bins
    for (let i = 0; i < barCount; i++) {
      const v = data[Math.floor((i / barCount) * usable)] ?? 0;
      bars.push(Math.round((v / 255) * 100));
    }
    onLevels(bars);
    raf = requestAnimationFrame(tick);
  };
  tick();

  return {
    ok: true,
    meter: {
      stop() {
        stopped = true;
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => undefined);
      },
    },
  };
}
