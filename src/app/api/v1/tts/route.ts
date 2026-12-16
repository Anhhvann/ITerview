import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const VOICES: Record<string, { locale: string; female: string; male: string }> = {
  vi: { locale: "vi-VN", female: "vi-VN-HoaiMyNeural", male: "vi-VN-NamMinhNeural" },
  en: { locale: "en-US", female: "en-US-JennyNeural", male: "en-US-GuyNeural" },
};
/** Small pitch offsets so personas of the same gender still sound different. */
const SLOT_PITCH = ["+0%", "-6%", "+8%"];
const MAX_CHARS = 700;
const MAX_SERVER_CACHE = 64;
const ttsServerCache = new Map<string, ArrayBuffer>();

function getCachedAudio(key: string): ArrayBuffer | undefined {
  const hit = ttsServerCache.get(key);
  if (!hit) return undefined;
  ttsServerCache.delete(key);
  ttsServerCache.set(key, hit);
  return hit;
}

function setCachedAudio(key: string, buf: ArrayBuffer) {
  if (ttsServerCache.size >= MAX_SERVER_CACHE) {
    const oldest = ttsServerCache.keys().next().value;
    if (oldest !== undefined) ttsServerCache.delete(oldest);
  }
  ttsServerCache.set(key, buf);
}

const cfg = () => ({ key: process.env.AZURE_SPEECH_KEY, region: process.env.AZURE_SPEECH_REGION });
const eleven = () => ({
  key: process.env.ELEVENLABS_API_KEY,
  voice: process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM",
  maleVoice: process.env.ELEVENLABS_VOICE_ID_MALE || "pNInz6obpgDQGcFmaJgB",
});

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Lets the client know whether server-side speech is configured. */
export async function GET() {
  const { key, region } = cfg();
  return NextResponse.json({ enabled: Boolean((key && region) || eleven().key) });
}

export async function POST(req: NextRequest) {
  const { key, region } = cfg();
  const el = eleven();
  if (!(key && region) && !el.key) return NextResponse.json({ error: "tts_not_configured" }, { status: 501 });

  let body: { text?: string; lang?: string; rate?: number; gender?: string; slot?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const text = (body.text ?? "").trim().slice(0, MAX_CHARS);
  if (!text) return NextResponse.json({ error: "empty" }, { status: 400 });

  const langKey = body.lang === "en" ? "en" : "vi";
  const rateNum = Math.max(0.6, Math.min(1.6, Number(body.rate) || 1));
  const gender = body.gender === "male" ? "male" : "female";
  const slot = Math.max(0, Math.min(SLOT_PITCH.length - 1, Math.round(Number(body.slot)) || 0));
  const cacheKey = `${langKey}|${rateNum.toFixed(2)}|${gender}${slot}|${text}`;
  const cached = getCachedAudio(cacheKey);
  if (cached) {
    return new NextResponse(cached.slice(0), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600", "X-TTS-Cache": "HIT" },
    });
  }

  if (!(key && region) && el.key) {
    const speed = Math.max(0.7, Math.min(1.2, rateNum));
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(gender === "male" ? el.maleVoice : el.voice)}?output_format=mp3_44100_64`, {
        method: "POST",
        headers: { "xi-api-key": el.key, "Content-Type": "application/json" },
        body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { speed } }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) return NextResponse.json({ error: "tts_upstream", status: r.status }, { status: 502 });
      const buf = await r.arrayBuffer();
      if (text.length <= 240) setCachedAudio(cacheKey, buf);
      return new NextResponse(buf.slice(0), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-TTS-Cache": "MISS" } });
    } catch {
      return NextResponse.json({ error: "tts_failed" }, { status: 502 });
    }
  }

  const voice = VOICES[langKey];
  const voiceName = gender === "male" ? voice.male : voice.female;
  const ssml = `<speak version="1.0" xml:lang="${voice.locale}"><voice name="${voiceName}"><prosody rate="${rateNum.toFixed(2)}" pitch="${SLOT_PITCH[slot]}">${esc(text)}</prosody></voice></speak>`;

  try {
    const r = await fetch(`https://${region!}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key!,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "intervai",
      },
      body: ssml,
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return NextResponse.json({ error: "tts_upstream", status: r.status }, { status: 502 });
    const buf = await r.arrayBuffer();
    if (text.length <= 240) setCachedAudio(cacheKey, buf);
    return new NextResponse(buf.slice(0), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-TTS-Cache": "MISS" } });
  } catch {
    return NextResponse.json({ error: "tts_failed" }, { status: 502 });
  }
}
