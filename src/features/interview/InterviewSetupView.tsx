"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mic, MicOff, Play, Keyboard, History } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TRACK_IDS, TRACK_META, LEVEL_IDS, LEVEL_META } from "@/components/track/track-meta";
import { INTERVIEW_PERSONAS, INTERVIEW_TYPES, PRESSURE_LEVELS } from "@/config/tracks";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { loadActiveSession, saveActiveSession, clearActiveSession, newSessionId, createSessionToken, type ActiveSession, type InputMode } from "@/core/interview/session-storage";
import { buildStructuralProfile } from "@/core/cv/profile";
import { startMicMeter, type MicMeter } from "@/core/voice/mic-meter";
import { getSttProvider } from "@/core/voice";
import { aiQuestionsForSession } from "@/core/ai/ai-question-store";
import { recentQuestionHistory } from "@/core/interview/dynamic-plan";
import { VoiceNotice } from "./VoiceNotice";
import { cn } from "@/lib/utils";
import type { CareerLevel, InterviewConfig, InterviewLanguage, InterviewType, ITTrackId, PressureLevel } from "@/types";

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
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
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
            "min-h-9 rounded-[var(--r-sm)] border px-3 text-[13px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--track)]",
            value === o.id
              ? "border-[var(--track)] bg-[var(--track-soft)] font-semibold text-[var(--track-ink)]"
              : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2,var(--surface))]"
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
  const { profile, cvHistory, activeCvId, hydrated, interviewReports } = useAppStore();

  const track: ITTrackId = profile.targetTrack;
  const level: CareerLevel = profile.targetLevel;
  const [type, setType] = useState<InterviewType>(() => params.get("cvId") ? "resume" : "technical");
  const [language, setLanguage] = useState<InterviewLanguage>(lang === "en" ? "en" : "vi");
  const [pressure, setPressure] = useState<PressureLevel>("standard");
  const [personaId, setPersonaId] = useState(INTERVIEW_PERSONAS[0].id);
  const [questionCount, setQuestionCount] = useState(8);
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [feedbackMode, setFeedbackMode] = useState<NonNullable<InterviewConfig["feedbackMode"]>>("mock");
  const [cvId, setCvId] = useState(params.get("cvId") || "");
  const [jd, setJd] = useState("");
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

  const start = () => {
    stopMeter();
    setStarting(true);
    const selectedCv = type === "resume" || type === "hybrid" ? cv : undefined;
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
      extraQuestions: aiQuestionsForSession(track),
      recentQuestions: recentQuestionHistory(interviewReports, track, level),
      cvSkills: [...new Set([...profile.skills, ...(candidateProfile?.skills.map((skill) => skill.value) ?? cv?.detectedSkills ?? [])])],
      jdText: jd.trim() || selectedCv?.jdText,
    };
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

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("iv.setup.title")} description={t("iv.setup.desc")} />

      {resumable && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--r-md)] border border-[var(--track)] bg-[var(--track-soft)] p-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[14px] font-semibold text-[var(--track-ink)]">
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
            <Button size="sm" onClick={() => router.push(`/interview/${resumable.id}`)}>{t("iv.resume.go")}</Button>
            <Button
              size="sm"
              variant="outline"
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

      <div className="grid grid-cols-1 gap-5 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-6">
        <Field label={t("iv.f.type")}>
          <Segmented
            label={t("iv.f.type")}
            value={type}
            onChange={setType}
            options={INTERVIEW_TYPES.map((x) => ({ id: x.id, label: t(`iv.type.${x.id}` as never), hint: x.desc }))}
          />
        </Field>
        <Field label={t("iv.feedbackMode")}>
          <Segmented label={t("iv.feedbackMode")} value={feedbackMode} onChange={setFeedbackMode}
            options={[{ id: "mock", label: t("iv.feedbackMock") }, { id: "practice", label: t("iv.feedbackPractice") }]} />
        </Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
            <Segmented label={t("iv.duration")} value={durationMinutes} onChange={setDurationMinutes}
              options={[15, 25, 40].map((n) => ({ id: n, label: t("iv.minutes", { n }) }))} />
          </Field>
        </div>
        <VoiceNotice language={language} />
        <details className="group rounded-[var(--r-md)] border border-[var(--border)] px-4 py-3">
          <summary className="cursor-pointer text-[14px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)]">{t("iv.more")}</summary>
          <div className="mt-4 grid grid-cols-1 gap-5">
        <Field label={t("iv.f.style")}>
          <Segmented
            label={t("iv.f.style")}
            value={pressure}
            onChange={setPressure}
            options={PRESSURE_LEVELS.map((p) => ({ id: p.id, label: t(`iv.style.${p.id}` as never), hint: p.desc }))}
          />
        </Field>
        <Field label={t("iv.f.persona")}>
          <Segmented
            label={t("iv.f.persona")}
            value={personaId}
            onChange={setPersonaId}
            options={INTERVIEW_PERSONAS.map((p) => ({ id: p.id, label: p.name, hint: `${p.role} · ${p.style}` }))}
          />
        </Field>
        <Field label={t("iv.f.cv")}>
          <select
            value={cvId}
            onChange={(e) => setCvId(e.target.value)}
            aria-label={t("iv.f.cv")}
            className="h-9 w-full rounded-[var(--r-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text)]"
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
          <Textarea value={jd} onChange={(e) => setJd(e.target.value)} placeholder={t("iv.f.jdPh")} rows={3} />
        </Field>
          </div>
        </details>

        <Field label={t("iv.mode.title")}>
          <Segmented
            label={t("iv.mode.title")}
            value={mode}
            onChange={pickMode}
            options={[
              ...(sttOk ? [{ id: "voice" as InputMode, label: t("iv.mode.voice") }] : []),
              { id: "text" as InputMode, label: t("iv.mode.text") },
            ]}
          />
          {!sttOk && <p className="mt-2 text-[13px] text-[var(--text-secondary)]">{t("iv.mode.unsupported")}</p>}
          {mode === "voice" && (
            <div className="mt-3 rounded-[var(--r-sm)] border border-[var(--border)] p-3">
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" variant="outline" onClick={toggleMicCheck}>
                  {micState === "testing" ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
                  {micState === "testing" ? t("iv.mic.stop") : t("iv.mic.check")}
                </Button>
                <div className="flex h-8 flex-1 items-end gap-[2px]" role="img" aria-label={t("iv.mic.level")}>
                  {bars.map((b, i) => (
                    <span key={i} className="w-full rounded-sm bg-[var(--track)] transition-[height]" style={{ height: `${Math.max(6, b * 100)}%`, opacity: micState === "testing" ? 1 : 0.25 }} />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-[13px] text-[var(--text-secondary)]" aria-live="polite">
                {micState === "testing" || micState === "ok"
                  ? t("iv.mic.ok")
                  : micState === "denied"
                    ? t("iv.mic.denied")
                    : micState === "unavailable"
                      ? t("iv.mic.unavailable")
                      : t("iv.mic.needCheck")}
              </p>
            </div>
          )}
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <p className="max-w-md text-[12px] text-[var(--text-secondary)]">{t("iv.noPrivacy")}</p>
          <Button size="lg" onClick={start} disabled={starting || voiceBlocked}>
            {mode === "voice" ? <Mic aria-hidden="true" /> : <Keyboard aria-hidden="true" />}
            {starting ? t("iv.starting") : t("iv.start")}
            <Play aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
