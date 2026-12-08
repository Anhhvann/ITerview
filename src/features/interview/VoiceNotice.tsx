"use client";

import React, { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { getTtsProvider, voiceLocale } from "@/core/voice";
import { probeServerTts, serverTtsEnabled } from "@/core/voice/server-tts";
import type { InterviewLanguage } from "@/types";

const COPY = {
  vi: {
    title: "Máy bạn chưa có giọng đọc tiếng Việt",
    body: "Người phỏng vấn sẽ đọc bằng giọng mặc định nên nghe sai. Cài giọng Việt: Cài đặt Windows → Thời gian & ngôn ngữ → Ngôn ngữ & khu vực → thêm Tiếng Việt (gói Giọng nói), rồi khởi động lại trình duyệt. Có thể bật phụ đề ở Cài đặt để đọc câu hỏi.",
  },
  en: {
    title: "No English voice found on this device",
    body: "The interviewer will use a default voice. Install an English speech pack in your OS language settings, then restart the browser.",
  },
} as const;

/** Warns when the browser has no speech-synthesis voice for the interview language. */
export function VoiceNotice({ language }: { language: InterviewLanguage }) {
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const tts = getTtsProvider();
    if (typeof window === "undefined") return;
    let alive = true;
    const check = () => {
      if (serverTtsEnabled()) return setMissing(false);
      if (!tts.isSupported()) return setMissing(true);
      const all = window.speechSynthesis.getVoices();
      if (all.length === 0) return; // not loaded yet
      setMissing(tts.listVoices(voiceLocale(language)).length === 0);
    };
    check();
    void probeServerTts()?.then(() => alive && check());
    window.speechSynthesis?.addEventListener?.("voiceschanged", check);
    return () => {
      alive = false;
      window.speechSynthesis?.removeEventListener?.("voiceschanged", check);
    };
  }, [language]);

  if (!missing) return null;
  const c = COPY[language === "vi" ? "vi" : "en"];
  return (
    <div role="note" className="flex gap-3 rounded-[var(--r-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-3">
      <Volume2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
      <div>
        <p className="text-[13px] font-semibold">{c.title}</p>
        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{c.body}</p>
      </div>
    </div>
  );
}
