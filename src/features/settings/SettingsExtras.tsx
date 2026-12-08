"use client";

import React, { useEffect, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { DEFAULT_VOICE_PREFS, loadVoicePrefs, saveVoicePrefs, type VoicePrefs } from "@/core/voice/prefs";

const COPY = {
  vi: {
    voice: "Giọng nói trong phòng phỏng vấn",
    silence: "Tự gửi câu trả lời sau khoảng im lặng",
    rate: "Tốc độ người phỏng vấn nói",
    subtitles: "Hiện phụ đề câu hỏi",
    voiceName: "Giọng đọc",
    auto: "Tự chọn",
    data: "Dữ liệu trên máy này",
    dataDesc: "Báo cáo, CV, tiến độ và ghi chú chỉ lưu trong trình duyệt này. Khóa API (nếu có) cũng nằm ở đây và được gửi qua máy chủ của ứng dụng khi gọi AI.",
    export: "Tải dữ liệu (JSON)",
    wipe: "Xóa toàn bộ dữ liệu",
    wipeTitle: "Xóa toàn bộ dữ liệu?",
    wipeDesc: "Báo cáo phỏng vấn, CV, tiến độ, ghi chú, cấu hình và buổi phỏng vấn đang dở sẽ bị xóa khỏi trình duyệt này. Không khôi phục được.",
    cancel: "Hủy",
    done: "Đã xóa dữ liệu.",
  },
  en: {
    voice: "Voice in the interview room",
    silence: "Auto-send an answer after silence of",
    rate: "Interviewer speaking speed",
    subtitles: "Show question subtitles",
    voiceName: "Voice",
    auto: "Automatic",
    data: "Data on this device",
    dataDesc: "Reports, CVs, progress and notes live only in this browser. Your API key (if any) is stored here too and sent through the app server when calling the AI.",
    export: "Download data (JSON)",
    wipe: "Delete all data",
    wipeTitle: "Delete all data?",
    wipeDesc: "Interview reports, CVs, progress, notes, settings and any unfinished interview will be removed from this browser. This cannot be undone.",
    cancel: "Cancel",
    done: "Data deleted.",
  },
} as const;

export function SettingsExtras() {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];
  const store = useAppStore();
  const [prefs, setPrefs] = useState<VoicePrefs>(DEFAULT_VOICE_PREFS);
  const [voices, setVoices] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setPrefs(loadVoicePrefs());
    const load = () => setVoices(speechSynthesis.getVoices().map((v) => v.name));
    if (typeof speechSynthesis !== "undefined") {
      load();
      speechSynthesis.addEventListener?.("voiceschanged", load);
      return () => speechSynthesis.removeEventListener?.("voiceschanged", load);
    }
  }, []);

  const update = (patch: Partial<VoicePrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveVoicePrefs(next);
  };

  const exportData = () => {
    const { profile, cvHistory, interviewReports, quizAttempts, questionNotes } = store;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), profile: { ...profile, email: undefined }, cvHistory, interviewReports, quizAttempts, questionNotes }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "intervai-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const field = "text-[13px] text-[var(--text-secondary)]";
  return (
    <div className="mt-6 max-w-3xl space-y-6">
      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="mb-4 text-[16px] font-semibold">{c.voice}</h2>
        <div className="space-y-5">
          <label className="block">
            <span className={field}>
              {c.silence}: <span className="font-mono text-[var(--text)]">{(prefs.silenceMs / 1000).toFixed(1)}s</span>
            </span>
            <input type="range" min={800} max={5000} step={100} value={prefs.silenceMs} onChange={(e) => update({ silenceMs: Number(e.target.value) })} className="mt-2 w-full accent-[var(--accent)]" />
          </label>
          <label className="block">
            <span className={field}>
              {c.rate}: <span className="font-mono text-[var(--text)]">{prefs.rate.toFixed(1)}x</span>
            </span>
            <input type="range" min={0.6} max={1.6} step={0.1} value={prefs.rate} onChange={(e) => update({ rate: Number(e.target.value) })} className="mt-2 w-full accent-[var(--accent)]" />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={prefs.subtitles} onChange={(e) => update({ subtitles: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
            <span className={field}>{c.subtitles}</span>
          </label>
          {voices.length > 0 && (
            <label className="block">
              <span className={field}>{c.voiceName}</span>
              <select
                value={prefs.voiceName ?? ""}
                onChange={(e) => update({ voiceName: e.target.value || undefined })}
                className="mt-1 h-9 w-full rounded-[var(--r-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px]"
              >
                <option value="">{c.auto}</option>
                {voices.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </section>

      <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-[16px] font-semibold">{c.data}</h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{c.dataDesc}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportData}>
            <Download aria-hidden="true" /> {c.export}
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setConfirm(true)}>
            <Trash2 aria-hidden="true" /> {c.wipe}
          </Button>
          {done && <span role="status" className="text-[13px] text-[var(--success)]">{c.done}</span>}
        </div>
      </section>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{c.wipeTitle}</DialogTitle>
            <DialogDescription>{c.wipeDesc}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>{c.cancel}</Button>
            <Button
              variant="destructive"
              onClick={() => {
                store.resetAllData();
                setPrefs(DEFAULT_VOICE_PREFS);
                setConfirm(false);
                setDone(true);
              }}
            >
              {c.wipe}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
