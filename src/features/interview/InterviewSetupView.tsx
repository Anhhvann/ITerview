"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { History, Briefcase, FileText, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TRACK_META, LEVEL_META } from "@/components/track/track-meta";
import { INTERVIEW_PERSONAS, INTERVIEW_TYPES, PRESSURE_LEVELS } from "@/config/tracks";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { loadActiveSession, saveActiveSession, clearActiveSession, newSessionId, createSessionToken, type ActiveSession, type InputMode } from "@/core/interview/session-storage";
import { buildStructuralProfile } from "@/core/cv/profile";
import { startMicMeter, type MicMeter } from "@/core/voice/mic-meter";
import { getSttProvider } from "@/core/voice";
import { aiQuestionsForSession, loadAiQuestions, saveAiQuestions } from "@/core/ai/ai-question-store";
import { recentQuestionHistory } from "@/core/interview/dynamic-plan";
import { VoiceNotice } from "./VoiceNotice";
import { GreenRoomPreview } from "./GreenRoomPreview";
import { cn } from "@/lib/utils";
import type { BankQuestion, CareerLevel, InterviewConfig, InterviewLanguage, InterviewType, ITTrackId, PressureLevel } from "@/types";

const LENGTHS = [5, 8, 12];
const BARS = 24;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">{label}</legend>
      {children}
    </fieldset>
  );
}

function StepCard({
  step,
  title,
  icon: Icon,
  children,
}: {
  step: number;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(224,79,38,0.28)]">
          {step}
        </span>
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[15px] font-semibold text-[var(--text)]">{title}</h2>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4">{children}</div>
    </section>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          title={o.hint}
          aria-label={o.label}
          onClick={() => onChange(o.id)}
          className={cn(
            "min-h-9 rounded-full border px-3.5 text-[13px] transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
            value === o.id
              ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)] shadow-[0_2px_8px_rgba(224,79,38,0.12)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function InterviewSetupView() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const { authUser, profile, cvHistory, activeCvId, hydrated, interviewReports, aiConfig } = useAppStore();

  const track: ITTrackId = profile.targetTrack;
  const level: CareerLevel = profile.targetLevel;
  const [type, setType] = useState<InterviewType>(() => params.get("cvId") ? "resume" : "technical");
  const [language, setLanguage] = useState<InterviewLanguage>(lang === "en" ? "en" : "vi");
  const [pressure, setPressure] = useState<PressureLevel>("standard");
  const [personaId, setPersonaId] = useState(INTERVIEW_PERSONAS[0].id);
  const PREF_KEY = "intervai_interviewer_prefs_v1";
  const savedPrefs = (() => {
    try { return typeof localStorage === "undefined" ? {} : JSON.parse(localStorage.getItem(PREF_KEY) || "{}"); } catch { return {}; }
  })() as { customInstruction?: string; followUpDepth?: number; replyStyle?: "brief" | "normal" };
  const [customInstruction, setCustomInstruction] = useState(savedPrefs.customInstruction ?? "");
  const [followUpDepth, setFollowUpDepth] = useState<"auto" | "0" | "1" | "2" | "3">(
    savedPrefs.followUpDepth === undefined ? "auto" : (String(savedPrefs.followUpDepth) as "0" | "1" | "2" | "3"));
  const [replyStyle, setReplyStyle] = useState<"brief" | "normal">(savedPrefs.replyStyle ?? "normal");
  const [questionCount, setQuestionCount] = useState(8);
  const [durationMinutes, setDurationMinutes] = useState(25);
  const studyTopic = params.get("topic");
  const studyConcepts = params.get("concepts");
  const [feedbackMode, setFeedbackMode] = useState<NonNullable<InterviewConfig["feedbackMode"]>>(() =>
    studyTopic ? "practice" : "mock"
  );
  const [cvId, setCvId] = useState(params.get("cvId") || "");
  const [jd, setJd] = useState(() =>
    studyTopic
      ? `Chủ đề trọng tâm vừa ôn tập: ${studyTopic}.${studyConcepts ? ` Các khái niệm cần hỏi xoáy & kiểm tra: ${studyConcepts}.` : ""}`
      : ""
  );
  const [mode, setMode] = useState<InputMode>("text");
  const [starting, setStarting] = useState(false);
  const [resumable, setResumable] = useState<ActiveSession | null>(null);

  const [micState, setMicState] = useState<"idle" | "testing" | "ok" | "denied" | "unavailable">("idle");
  const [bars, setBars] = useState<number[]>(() => Array(BARS).fill(0));
  const meterRef = useRef<MicMeter | null>(null);
  const [sttOk, setSttOk] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    if (!params.get("cvId") && activeCvId) setCvId(activeCvId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    setResumable(loadActiveSession());
    const ok = getSttProvider().isSupported();
    setSttOk(ok);
    if (ok) setMode("voice");
    return () => meterRef.current?.stop();
  }, []);

  const stopMeter = () => {
    meterRef.current?.stop();
    meterRef.current = null;
    setBars(Array(BARS).fill(0));
  };

  const toggleMicCheck = async () => {
    if (micState === "testing") {
      stopMeter();
      setMicState("ok");
      return;
    }
    setMicState("testing");
    const r = await startMicMeter(setBars, BARS);
    if (!r.ok) return setMicState(r.reason === "denied" ? "denied" : "unavailable");
    meterRef.current = r.meter;
  };

  const pickMode = (m: InputMode) => {
    setMode(m);
    if (m === "text") {
      stopMeter();
      if (micState === "testing") setMicState("idle");
    }
  };

  const cv = cvHistory.find((c) => c.id === cvId);
  const voiceBlocked = mode === "voice" && micState !== "ok" && micState !== "testing";

  const start = async () => {
    stopMeter();
    setStarting(true);
    const selectedCv = type === "resume" || type === "hybrid" ? cv : undefined;
    const recent = recentQuestionHistory(interviewReports, track, level);
    // The interviewer writes every question live; pre-generated questions only serve as extra topic hints,
    // so skip that slow call when the learner's assessment already gives the topics.
    const hasFocus = profile.assessment?.track === track && profile.assessment.weakAreas.length > 0;
    if (!hasFocus) try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      const res = await fetch("/api/v1/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          track,
          level,
          kind: type === "behavioral" || type === "hr" ? "behavioral" : type === "system_design" ? "scenario" : "technical",
          count: 6,
          existing: recent.map((r) => r.prompt).slice(0, 12),
          aiConfig,
        }),
      }).finally(() => clearTimeout(timer));
      const data = (await res.json().catch(() => null)) as { questions?: BankQuestion[] } | null;
      if (res.ok && data?.questions?.length) {
        saveAiQuestions([...data.questions, ...loadAiQuestions(authUser?.id)], authUser?.id);
      }
    } catch {
      /* offline or slow gateway: continue with what we have */
    }
    const candidateProfile = selectedCv?.profile ?? (selectedCv?.rawText ? buildStructuralProfile(selectedCv.rawText) : undefined);
    const config: InterviewConfig = {
      track,
      level,
      type,
      language,
      pressure,
      personaId,
      questionCount,
      feedbackMode, durationMinutes,
      cvId: selectedCv?.id,
      candidateProfile,
      extraQuestions: aiQuestionsForSession(track, 30, authUser?.id),
      recentQuestions: recent,
      seed: Math.floor(Math.random() * 2147483647),
      customInstruction: customInstruction.trim() || undefined,
      followUpDepth: followUpDepth === "auto" ? undefined : (Number(followUpDepth) as 0 | 1 | 2 | 3),
      replyStyle,
      cvSkills: [...new Set([...profile.skills, ...(candidateProfile?.skills.map((skill) => skill.value) ?? cv?.detectedSkills ?? [])])],
      jdText: jd.trim() || selectedCv?.jdText,
      // Weak areas from the placement test, CV and earlier interviews become the interviewer's priority topics.
      focusTopics: profile.assessment?.track === track ? profile.assessment.weakAreas.map((w) => w.topic).slice(0, 6) : undefined,
    };
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ customInstruction: customInstruction.trim(),
        followUpDepth: followUpDepth === "auto" ? undefined : Number(followUpDepth), replyStyle }));
    } catch { /* storage unavailable */ }
    const id = newSessionId();
    if (resumable) clearActiveSession(resumable.id);
    saveActiveSession({
      id,
      token: createSessionToken(),
      config,
      inputMode: mode,
      startedAt: Date.now(),
      elapsedSec: 0,
      room: { language, turns: [], phase: "GREETING", mainIdx: 0, followUps: 0, draft: "" },
    });
    router.push(`/interview/${id}`);
  };

  const trackLabel = (id: ITTrackId) => TRACK_META[id].short[lang];
  const vi = lang === "vi";
  const selectedPersona = INTERVIEW_PERSONAS.find((p) => p.id === personaId) ?? INTERVIEW_PERSONAS[0];
  const summaryPills = [
    TRACK_META[track].short[lang],
    LEVEL_META[level][lang],
    t(`iv.type.${type}` as never),
    t("iv.len", { n: questionCount }),
    t("iv.minutes", { n: durationMinutes }),
    selectedPersona.name,
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t("iv.setup.title")} description={t("iv.setup.desc")} />

      {studyTopic && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--success)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {vi
                ? `Phỏng vấn Mock AI tập trung vào chủ đề vừa học: "${studyTopic}"`
                : `AI Mock Interview focused on your studied topic: "${studyTopic}"`}
            </p>
            <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
              {vi
                ? "Hệ thống đã tự động bật chế độ Luyện tập và chèn các khái niệm trọng tâm vào yêu cầu hỏi xoáy của AI."
                : "Practice mode is enabled with your key study concepts pre-loaded for the AI interviewer."}
            </p>
          </div>
        </div>
      )}

      {resumable && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[14px] font-semibold text-[var(--accent)]">
              <History className="h-4 w-4" aria-hidden="true" /> {t("iv.resume.title")}
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              {t("iv.resume.desc", {
                track: trackLabel(resumable.config.track),
                level: LEVEL_META[resumable.config.level][lang],
                n: resumable.room.turns.filter((x) => x.speaker === "user").length,
              })}
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="rounded-full" onClick={() => router.push(`/interview/${resumable.id}`)}>{t("iv.resume.go")}</Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() => {
                clearActiveSession();
                setResumable(null);
              }}
            >
              {t("iv.resume.discard")}
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(310px,1fr)]">
        {/* Left 65%: 3-step configuration cards */}
        <div className="space-y-5">
          <StepCard step={1} title={vi ? "Buổi phỏng vấn" : "Interview format"} icon={Briefcase}>
            <Field label={t("iv.f.type")}>
              <Segmented
                label={t("iv.f.type")}
                value={type}
                onChange={setType}
                options={INTERVIEW_TYPES.map((x) => ({ id: x.id, label: t(`iv.type.${x.id}` as never), hint: x.desc }))}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label={t("iv.f.language")}>
                <Segmented
                  label={t("iv.f.language")}
                  value={language}
                  onChange={setLanguage}
                  options={[
                    { id: "vi", label: t("iv.lang.vi") },
                    { id: "en", label: t("iv.lang.en") },
                  ]}
                />
              </Field>
              <Field label={t("iv.f.length")}>
                <Segmented label={t("iv.f.length")} value={questionCount} onChange={setQuestionCount} options={LENGTHS.map((n) => ({ id: n, label: t("iv.len", { n }) }))} />
              </Field>
              <Field label={t("iv.duration")}>
                <Segmented
                  label={t("iv.duration")}
                  value={durationMinutes}
                  onChange={setDurationMinutes}
                  options={[15, 25, 40].map((n) => ({ id: n, label: t("iv.minutes", { n }) }))}
                />
              </Field>
            </div>
            <VoiceNotice language={language} />
          </StepCard>

          <StepCard step={2} title={vi ? "CV và mô tả công việc" : "CV and job description"} icon={FileText}>
            <Field label={t("iv.f.cv")}>
              <select
                value={cvId}
                onChange={(e) => setCvId(e.target.value)}
                aria-label={t("iv.f.cv")}
                className="h-10 w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">{t("iv.f.cvNone")}</option>
                {cvHistory.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fileName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("iv.f.jd")}>
              <Textarea
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder={t("iv.f.jdPh")}
                rows={3}
                className="rounded-[12px]"
              />
            </Field>
          </StepCard>

          <StepCard step={3} title={vi ? "Người phỏng vấn" : "Interviewer"} icon={Sparkles}>
            <Field label={t("iv.feedbackMode")}>
              <Segmented
                label={t("iv.feedbackMode")}
                value={feedbackMode}
                onChange={setFeedbackMode}
                options={[
                  { id: "mock", label: t("iv.feedbackMock") },
                  { id: "practice", label: t("iv.feedbackPractice") },
                ]}
              />
            </Field>
            <Field label={t("iv.f.style")}>
              <Segmented
                label={t("iv.f.style")}
                value={pressure}
                onChange={setPressure}
                options={PRESSURE_LEVELS.map((p) => ({ id: p.id, label: t(`iv.style.${p.id}` as never), hint: p.desc }))}
              />
            </Field>
            <Field label={vi ? "Mức đào sâu (số câu hỏi tiếp cho mỗi câu chính)" : "Probing depth (follow-ups per main question)"}>
              <Segmented
                label="follow-up depth"
                value={followUpDepth}
                onChange={setFollowUpDepth}
                options={[
                  { id: "auto", label: vi ? "Tự động" : "Auto", hint: vi ? "Theo độ nghiêm" : "By strictness" },
                  { id: "0", label: vi ? "Không" : "None" },
                  { id: "1", label: "1" },
                  { id: "2", label: "2" },
                  { id: "3", label: "3" },
                ]}
              />
            </Field>
            <Field label={vi ? "Độ dài lời AI nói" : "AI reply length"}>
              <Segmented
                label="reply style"
                value={replyStyle}
                onChange={setReplyStyle}
                options={[
                  { id: "normal", label: vi ? "Tự nhiên" : "Natural" },
                  { id: "brief", label: vi ? "Ngắn gọn" : "Brief" },
                ]}
              />
            </Field>
            <Field label={vi ? "Dặn riêng cho người phỏng vấn (tùy chọn)" : "Custom guidance for the interviewer (optional)"}>
              <Textarea
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value.slice(0, 300))}
                placeholder={vi
                  ? "Ví dụ: hỏi nhiều về system design, đừng gợi ý, hỏi xoáy khi mình trả lời chung chung, nói chuyện thân thiện hơn…"
                  : "e.g. focus on system design, give no hints, push back on vague answers, keep a friendly tone…"}
                rows={2}
                className="rounded-[12px]"
              />
              <p className="mt-1 text-[11px] text-[var(--muted)]">{customInstruction.length}/300</p>
            </Field>
            <Field label={t("iv.f.persona")}>
              <Segmented
                label={t("iv.f.persona")}
                value={personaId}
                onChange={setPersonaId}
                options={INTERVIEW_PERSONAS.map((p) => ({ id: p.id, label: p.name, hint: `${p.role} · ${p.style}` }))}
              />
            </Field>
          </StepCard>
        </div>

        {/* Right 35%: Sticky Green Room */}
        <GreenRoomPreview
          mode={mode}
          onPickMode={pickMode}
          sttOk={sttOk}
          micState={micState}
          bars={bars}
          onToggleMicCheck={toggleMicCheck}
          summaryPills={summaryPills}
          starting={starting}
          voiceBlocked={voiceBlocked}
          onStart={start}
        />
      </div>
    </div>
  );
}
