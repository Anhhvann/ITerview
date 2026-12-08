import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const VOICES: Record<string, { locale: string; name: string }> = {
  vi: { locale: "vi-VN", name: "vi-VN-HoaiMyNeural" },
  en: { locale: "en-US", name: "en-US-JennyNeural" },
};
const MAX_CHARS = 700;

const cfg = () => ({ key: process.env.AZURE_SPEECH_KEY, region: process.env.AZURE_SPEECH_REGION });
const eleven = () => ({
  key: process.env.ELEVENLABS_API_KEY,
  voice: process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM",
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

  let body: { text?: string; lang?: string; rate?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const text = (body.text ?? "").trim().slice(0, MAX_CHARS);
  if (!text) return NextResponse.json({ error: "empty" }, { status: 400 });

  if (!(key && region) && el.key) {
    const speed = Math.max(0.7, Math.min(1.2, Number(body.rate) || 1));
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(el.voice)}?output_format=mp3_44100_64`, {
        method: "POST",
        headers: { "xi-api-key": el.key, "Content-Type": "application/json" },
        body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { speed } }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) return NextResponse.json({ error: "tts_upstream", status: r.status }, { status: 502 });
      return new NextResponse(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
    } catch {
      return NextResponse.json({ error: "tts_failed" }, { status: 502 });
    }
  }

  const voice = VOICES[body.lang === "en" ? "en" : "vi"];
  const rate = Math.max(0.6, Math.min(1.6, Number(body.rate) || 1));
  const ssml = `<speak version="1.0" xml:lang="${voice.locale}"><voice name="${voice.name}"><prosody rate="${rate.toFixed(2)}">${esc(text)}</prosody></voice></speak>`;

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
    return new NextResponse(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "tts_failed" }, { status: 502 });
  }
}
