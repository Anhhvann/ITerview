"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Target,
  Upload,
  XCircle,
} from "lucide-react";
import { LEVEL_IDS, LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppStore } from "@/core/store/app-store";
import { useCvAnalyze, validateCvFile } from "@/features/cv-analyzer/hooks/use-cv-analyze";
import { mergeWeakAreas, newAssessment, scorePlacement, weakFromCv, weakFromPlacement } from "@/core/journey/assessment";
import { buildJourneyRoadmap } from "@/core/journey/roadmap-client";
import { QUESTION_BANK } from "@/data/questions";
import { cn } from "@/lib/utils";
import type { BankQuestion, CareerLevel, CVAnalysis, ITTrackId, OnboardingSurvey, SkillAssessment, WeakArea } from "@/types";

const GOALS: { id: OnboardingSurvey["goal"]; title: string; desc: string }[] = [
  { id: "internship", title: "Tìm kỳ thực tập (Intern)", desc: "Nắm chắc nền tảng, tự tin phỏng vấn vòng đầu." },
  { id: "first_job", title: "Săn Job Fresher / Junior", desc: "Luyện hỏi xoáy dự án CV, coding & SQL." },
  { id: "switch_role", title: "Chuyển hướng chuyên môn", desc: "Bổ sung nhanh lỗ hổng kiến thức theo lộ trình mới." },
  { id: "level_up", title: "Thăng cấp Middle / Senior", desc: "Tập trung System Design, trade-off và kiến trúc." },
];

const WEAK_AREAS_BY_TRACK: Record<ITTrackId, string[]> = {
  software: ["System Design & Scalability", "Database & SQL Indexing", "Live Coding / Thuật toán", "Concurrency & Transaction", "Behavioral STAR"],
  frontend: ["React Internals & Performance", "JavaScript Core & Event Loop", "TypeScript & Architecture", "Web Security & Core Web Vitals", "Live Coding DOM/JS"],
  cyber: ["OWASP Top 10 & AppSec", "Network & TLS/IAM", "Incident Response & Log", "Secure Coding", "Scenario Troubleshooting"],
  data: ["SQL Window Functions", "Data Modeling & Warehouse", "ETL / Pipeline", "Statistics & A/B Testing", "Python Data Processing"],
  cloud: ["Docker & Kubernetes", "CI/CD & Zero-Downtime", "Terraform / IaC", "Cloud Networking & IAM", "Monitoring & Troubleshooting"],
  ai: ["LLM & Kiến trúc RAG", "ML Core & Bias-Variance", "Model Evaluation & Metrics", "Fine-tuning vs Prompting", "Production AI Latency/Cost"],
};

const TIMELINES: (2 | 4 | 8 | 12)[] = [2, 4, 8, 12];
const DAILY_MINS: (15 | 30 | 60)[] = [15, 30, 60];

const TEST_SIZE = 8;
type Step = 1 | 2 | 3 | 4 | 5;
type TestState = { status: "idle" | "loading" | "ready" | "error"; questions: BankQuestion[]; source?: "ai" | "bank"; error?: string };
type Progress = { id: string; label: string; state: "run" | "done" | "fail" };

const STEP_TITLES = ["Mục tiêu", "Thời gian & kỹ năng", "Bài test đầu vào", "CV & JD", "Kết quả"];

/** Questions from the curated bank, used only when the model cannot write a test right now. */
function bankPlacement(track: ITTrackId, level: CareerLevel): BankQuestion[] {
  const pool = QUESTION_BANK.filter((q) => q.track === track && q.kind === "mcq" && q.options?.length === 4 && q.correctOptionIndex !== undefined);
  const sameLevel = pool.filter((q) => q.level === level);
  const rest = pool.filter((q) => q.level !== level).sort(() => Math.random() - 0.5);
  return [...sameLevel.sort(() => Math.random() - 0.5), ...rest].slice(0, TEST_SIZE);
}

const pct = (a: number, b: number) => Math.round((a / Math.max(1, b)) * 100);

export function OnboardingView() {
  const router = useRouter();
  const { authUser, profile, updateProfile, aiConfig, addCVAnalysis } = useAppStore();
  const cvAnalyze = useCvAnalyze();

  const [step, setStep] = useState<Step>(1);
  const [targetTrack, setTargetTrack] = useState<ITTrackId>(profile.targetTrack);
  const [targetLevel, setTargetLevel] = useState<CareerLevel>(profile.targetLevel);
  const [goal, setGoal] = useState<OnboardingSurvey["goal"]>(profile.onboarding?.goal ?? "first_job");
  const [timelineWeeks, setTimelineWeeks] = useState<2 | 4 | 8 | 12>(profile.onboarding?.timelineWeeks ?? 4);
  const [dailyMinutes, setDailyMinutes] = useState<15 | 30 | 60>(profile.onboarding?.dailyMinutes ?? 30);
  const [weakAreas, setWeakAreas] = useState<string[]>([]);
  const [skillsInput, setSkillsInput] = useState(profile.skills.join(", "));
  const [focusNote, setFocusNote] = useState(profile.onboarding?.focusNote ?? "");

  const [test, setTest] = useState<TestState>({ status: "idle", questions: [] });
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const testKey = useRef("");

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvError, setCvError] = useState("");
  const [jdText, setJdText] = useState("");

  const [progress, setProgress] = useState<Progress[]>([]);
  const [result, setResult] = useState<SkillAssessment | null>(null);
  const [roadmapError, setRoadmapError] = useState("");
  const [running, setRunning] = useState(false);

  const parsedSkills = skillsInput.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15);

  const toggleWeakArea = (area: string) => {
    setWeakAreas((prev) => (prev.includes(area) ? prev.filter((x) => x !== area) : [...prev, area].slice(0, 4)));
  };

  const handleTrackChange = (nextTrack: ITTrackId) => {
    setTargetTrack(nextTrack);
    setWeakAreas([]);
  };

  const loadTest = async () => {
    const key = `${targetTrack}:${targetLevel}:${parsedSkills.join(",")}`;
    testKey.current = key;
    setTest({ status: "loading", questions: [] });
    setQIdx(0);
    setAnswers({});
    try {
      const res = await fetch("/api/v1/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: targetTrack, level: targetLevel, kind: "mcq", count: TEST_SIZE, aiConfig,
          // Ground the test in the stack the learner uses, so a Node.js developer is not quizzed on Spring.
          cv: parsedSkills.length ? { skills: parsedSkills, gaps: weakAreas, projects: [] } : undefined,
        }),
        signal: AbortSignal.timeout(170_000),
      });
      const data = (await res.json().catch(() => null)) as { questions?: BankQuestion[]; error?: string } | null;
      if (testKey.current !== key) return;
      const qs = (data?.questions ?? []).filter((q) => q.kind === "mcq" && q.options?.length === 4 && q.correctOptionIndex !== undefined);
      if (!res.ok || qs.length < 4) throw new Error(data?.error ?? `HTTP ${res.status}`);
      setTest({ status: "ready", questions: qs, source: "ai" });
    } catch (err) {
      if (testKey.current !== key) return;
      const msg = err instanceof Error ? err.message : "network";
      setTest({ status: "error", questions: [], error: /timeout|abort/i.test(msg) ? "AI soạn đề quá lâu." : "AI chưa soạn được đề." });
    }
  };

  const pickBankTest = () => {
    testKey.current = `${targetTrack}:${targetLevel}:${parsedSkills.join(",")}`;
    setTest({ status: "ready", questions: bankPlacement(targetTrack, targetLevel), source: "bank" });
    setQIdx(0);
    setAnswers({});
  };

  // Write the test once the target and the learner's stack are known; reuse it if nothing changed.
  const goToTest = () => {
    setStep(3);
    if (testKey.current !== `${targetTrack}:${targetLevel}:${parsedSkills.join(",")}` || test.status === "error") void loadTest();
  };

  const mark = (id: string, label: string, state: Progress["state"]) =>
    setProgress((list) => list.some((p) => p.id === id) ? list.map((p) => (p.id === id ? { id, label, state } : p)) : [...list, { id, label, state }]);

  const buildRoadmap = async (assessment: SkillAssessment) => {
    setRoadmapError("");
    mark("roadmap", "Đang dựng lộ trình theo điểm yếu của bạn…", "run");
    try {
      await buildJourneyRoadmap({ assessment, userId: authUser?.id, aiConfig, skills: parsedSkills, completedLessons: profile.completedLessons });
      mark("roadmap", "Đã dựng lộ trình theo điểm yếu", "done");
      return true;
    } catch {
      mark("roadmap", "Chưa dựng được lộ trình (AI phản hồi chậm hoặc lỗi)", "fail");
      setRoadmapError("Kết quả đánh giá đã được lưu. Bạn có thể thử dựng lại lộ trình ngay.");
      return false;
    }
  };

  const finish = async (withCv: boolean) => {
    setStep(5);
    setRunning(true);
    setProgress([]);
    setResult(null);

    const placement = scorePlacement(test.questions, answers);
    mark("test", `Đã chấm bài test: ${placement.correct}/${placement.total} câu đúng`, "done");

    let cv: CVAnalysis | null = null;
    if (withCv && cvFile) {
      mark("cv", "Đang đọc và chấm CV (máy chủ AI có thể mất 1–2 phút)…", "run");
      cv = await cvAnalyze.run({ file: cvFile, jdText, track: targetTrack, level: targetLevel });
      cvAnalyze.finish();
      if (cv) {
        addCVAnalysis(cv);
        mark("cv", `Đã chấm CV: ATS ${cv.atsScore}/100${jdText.trim() ? `, khớp JD ${cv.jdMatchScore}/100` : ""}`, "done");
      } else {
        mark("cv", "Chưa chấm được CV, đánh giá dựa trên bài test", "fail");
      }
    }

    const self: WeakArea[] = weakAreas.map((topic) => ({ topic, source: "self" }));
    let weak = mergeWeakAreas(weakFromPlacement(placement), cv ? weakFromCv(cv) : [], self);
    if (!weak.length) {
      // Everything passed: keep pushing on the topics with the lowest accuracy.
      weak = [...placement.byTopic].sort((a, b) => pct(a.correct, a.total) - pct(b.correct, b.total)).slice(0, 2)
        .map((t) => ({ topic: t.topic, source: "test" as const, score: pct(t.correct, t.total), detail: "nâng cao thêm" }));
    }
    const now = new Date().toISOString();
    const assessment: SkillAssessment = {
      ...newAssessment(targetTrack, targetLevel),
      placement,
      cv: cv ? {
        analysisId: cv.id, atsScore: cv.atsScore, jdMatchScore: cv.jdMatchScore,
        missingSkills: cv.missingSkills.slice(0, 8), detectedSkills: cv.detectedSkills.slice(0, 15), projects: cv.detectedProjects.slice(0, 5),
      } : undefined,
      weakAreas: weak,
      history: [{ at: now, reason: "onboarding", weakAreas: weak.map((w) => w.topic) }],
    };
    mark("assess", `Đã xác định ${weak.length} phần cần ưu tiên`, "done");

    const summaryCall = fetch("/api/v1/onboarding/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: profile.name, targetTrack, targetLevel, goal, timelineWeeks, dailyMinutes,
        weakAreas: weak.map((w) => w.topic), skills: parsedSkills, focusNote, aiConfig,
      }),
      signal: AbortSignal.timeout(170_000),
    }).then((r) => r.json()).catch(() => null) as Promise<{ plan?: { summary: string; weeklyFocus: string[] }; engineUsed?: string } | null>;

    await buildRoadmap(assessment);
    const plan = await summaryCall;

    const onboarding: OnboardingSurvey = {
      completedAt: now, goal, timelineWeeks, dailyMinutes,
      weakAreas: weak.map((w) => w.topic),
      focusNote: focusNote.trim() || undefined,
      aiPlanSummary: plan?.plan?.summary ?? "",
      aiWeeklyFocus: plan?.plan?.weeklyFocus ?? [],
      aiEngineUsed: plan?.engineUsed,
    };
    updateProfile({
      targetTrack, targetLevel,
      skills: parsedSkills.length > 0 ? parsedSkills : profile.skills,
      onboarding, assessment,
    });
    setResult(assessment);
    setRunning(false);
  };

  const q = test.questions[qIdx];
  const answeredAll = test.questions.length > 0 && test.questions.every((x) => answers[x.id] !== undefined);
  const chip = (active: boolean) => cn("cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium",
    active ? "border-[var(--accent)] bg-[var(--accent)] font-semibold text-white" : "border-[var(--border)] text-[var(--text-secondary)]");

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-[12px] font-semibold text-[var(--accent)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Đánh giá đầu vào
        </span>
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--text)]">Chào {profile.name}, mình cần biết bạn đang ở đâu</h1>
        <p className="text-[14px] text-[var(--text-secondary)]">
          Chọn mục tiêu, làm bài test ngắn và gửi CV nếu có. Kết quả dùng để tìm phần bạn còn yếu và dựng lộ trình riêng; sau mỗi buổi phỏng vấn AI, lộ trình được cập nhật lại.
        </p>
        <ol className="grid grid-cols-5 gap-2 pt-2" aria-label="Các bước">
          {STEP_TITLES.map((title, i) => (
            <li key={title} className="space-y-1.5">
              <div className={cn("h-2 rounded-full transition-colors", step >= i + 1 ? "bg-[var(--accent)]" : "bg-[var(--surface-subtle)]")} />
              <p className={cn("hidden text-[11.5px] sm:block", step === i + 1 ? "font-semibold text-[var(--text)]" : "text-[var(--muted)]")}>{title}</p>
            </li>
          ))}
        </ol>
      </div>

      {step === 1 && (
        <section className="surface-card space-y-6 p-6">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <Compass className="h-4 w-4 text-[var(--accent)]" /> Bạn nhắm tới vị trí và cấp độ nào?
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TRACK_IDS.map((id) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                const active = targetTrack === id;
                return (
                  <button key={id} type="button" onClick={() => handleTrackChange(id)}
                    className={cn("flex cursor-pointer items-center gap-2.5 rounded-[14px] border p-3 text-left transition-all",
                      active ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]")}>
                    <Icon className="h-4 w-4 shrink-0" style={{ color: active ? "var(--accent)" : m.solid }} />
                    <span className="truncate text-[13px]">{m.short.vi}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {LEVEL_IDS.map((lvl) => (
                <button key={lvl} type="button" onClick={() => setTargetLevel(lvl)} className={chip(targetLevel === lvl)}>{LEVEL_META[lvl].vi}</button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <Target className="h-4 w-4 text-[var(--accent)]" /> Mục tiêu chính lúc này
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {GOALS.map((g) => {
                const active = goal === g.id;
                return (
                  <button key={g.id} type="button" onClick={() => setGoal(g.id)}
                    className={cn("cursor-pointer rounded-[14px] border p-3.5 text-left transition-all",
                      active ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]")}>
                    <p className={cn("text-[13.5px] font-semibold", active ? "text-[var(--accent)]" : "text-[var(--text)]")}>{g.title}</p>
                    <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{g.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setStep(2)} className="rounded-full px-6">Tiếp theo <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="surface-card space-y-6 p-6">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <Clock className="h-4 w-4 text-[var(--accent)]" /> Quỹ thời gian ôn tập
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">Thời gian dự kiến</p>
                <div className="flex flex-wrap gap-2">
                  {TIMELINES.map((w) => <button key={w} type="button" onClick={() => setTimelineWeeks(w)} className={chip(timelineWeeks === w)}>{w} tuần</button>)}
                </div>
              </div>
              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">Mỗi ngày dành ra</p>
                <div className="flex flex-wrap gap-2">
                  {DAILY_MINS.map((m) => <button key={m} type="button" onClick={() => setDailyMinutes(m)} className={chip(dailyMinutes === m)}>{m} phút/ngày</button>)}
                </div>
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="ob-skills" className="mb-1.5 block text-[14px] font-semibold text-[var(--text)]">Công nghệ bạn đã dùng (cách nhau bằng dấu phẩy)</label>
            <Input id="ob-skills" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} placeholder="VD: TypeScript, React, PostgreSQL, Docker" className="h-11 rounded-[12px]" />
          </div>
          <div>
            <p className="mb-1 text-[14px] font-semibold text-[var(--text)]">Phần bạn tự thấy còn yếu (không bắt buộc, tối đa 4)</p>
            <p className="mb-3 text-[12.5px] text-[var(--muted)]">Bài test ở bước sau sẽ đo thật; phần bạn chọn ở đây được xếp sau kết quả đo.</p>
            <div className="flex flex-wrap gap-2">
              {WEAK_AREAS_BY_TRACK[targetTrack].map((area) => {
                const active = weakAreas.includes(area);
                return (
                  <button key={area} type="button" onClick={() => toggleWeakArea(area)}
                    className={cn("inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors",
                      active ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]")}>
                    {active && <Check className="h-3.5 w-3.5" />}
                    {area}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="ob-note" className="mb-1.5 block text-[14px] font-semibold text-[var(--text)]">Ghi chú thêm (không bắt buộc)</label>
            <Textarea id="ob-note" rows={2} value={focusNote} onChange={(e) => setFocusNote(e.target.value)}
              placeholder="VD: tuần sau phỏng vấn Backend Node.js, hay lúng túng khi giải thích thiết kế hệ thống" className="rounded-[12px]" />
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)} className="rounded-full"><ArrowLeft className="h-4 w-4" /> Quay lại</Button>
            <Button onClick={goToTest} className="rounded-full px-6">Làm bài test <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="surface-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">Bài test đầu vào · {TRACK_META[targetTrack].short.vi} ({targetLevel})</h2>
            {test.status === "ready" && (
              <span className="text-[12.5px] text-[var(--muted)]">
                {test.source === "ai" ? "Đề do AI soạn cho bạn" : "Đề lấy từ ngân hàng câu hỏi"} · đã chọn {Object.keys(answers).length}/{test.questions.length}
              </span>
            )}
          </div>

          {(test.status === "loading" || test.status === "idle") && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" aria-hidden="true" />
              <p className="text-[14px] font-medium text-[var(--text)]">AI đang soạn {TEST_SIZE} câu trắc nghiệm theo hướng và cấp độ bạn chọn…</p>
              <p className="text-[12.5px] text-[var(--muted)]">Máy chủ AI chạy CPU nên thường mất 30–90 giây.</p>
              {test.status === "idle" && <Button size="sm" onClick={() => void loadTest()} className="rounded-full">Bắt đầu soạn đề</Button>}
            </div>
          )}

          {test.status === "error" && (
            <div role="alert" className="space-y-3 rounded-[14px] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
              <p className="text-[14px] font-semibold text-[var(--danger)]">{test.error}</p>
              <p className="text-[13px] text-[var(--text-secondary)]">Bạn có thể thử lại, hoặc làm đề có sẵn trong ngân hàng câu hỏi của hướng này.</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void loadTest()} className="rounded-full"><RotateCcw className="h-3.5 w-3.5" /> Thử lại</Button>
                <Button size="sm" variant="outline" onClick={pickBankTest} className="rounded-full">Dùng đề có sẵn</Button>
              </div>
            </div>
          )}

          {test.status === "ready" && q && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[12.5px] text-[var(--muted)]">
                <span className="font-semibold text-[var(--text)]">Câu {qIdx + 1}/{test.questions.length}</span>
                {q.topic && <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5">{q.topic}</span>}
              </div>
              <p className="text-[15.5px] font-medium leading-relaxed text-[var(--text)]">{q.question}</p>
              <div className="grid gap-2" role="radiogroup" aria-label={`Lựa chọn cho câu ${qIdx + 1}`}>
                {q.options!.map((opt, i) => {
                  const chosen = answers[q.id] === i;
                  return (
                    <button key={i} type="button" role="radio" aria-checked={chosen} onClick={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                      className={cn("flex cursor-pointer items-start gap-3 rounded-[12px] border p-3 text-left text-[14px] transition-colors",
                        chosen ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]")}>
                      <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                        chosen ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border-strong)]")}>{String.fromCharCode(65 + i)}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-1.5" aria-label="Chuyển câu">
                {test.questions.map((x, i) => (
                  <button key={x.id} type="button" onClick={() => setQIdx(i)} aria-label={`Câu ${i + 1}`}
                    className={cn("h-7 w-7 cursor-pointer rounded-full border text-[12px] font-semibold",
                      i === qIdx ? "border-[var(--accent)] text-[var(--accent)]" : answers[x.id] !== undefined ? "border-transparent bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] text-[var(--muted)]")}>
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => (test.status === "ready" && qIdx > 0 ? setQIdx(qIdx - 1) : setStep(2))} className="rounded-full">
              <ArrowLeft className="h-4 w-4" /> Quay lại
            </Button>
            {test.status === "ready" && (qIdx < test.questions.length - 1 ? (
              <Button onClick={() => setQIdx(qIdx + 1)} disabled={answers[q?.id ?? ""] === undefined} className="rounded-full px-6">Câu tiếp <ArrowRight className="h-4 w-4" /></Button>
            ) : (
              <Button onClick={() => setStep(4)} disabled={!answeredAll} className="rounded-full px-6">Nộp bài <ArrowRight className="h-4 w-4" /></Button>
            ))}
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="surface-card space-y-5 p-6">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <FileText className="h-4 w-4 text-[var(--accent)]" /> CV và mô tả công việc
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              AI chấm CV theo hướng {TRACK_META[targetTrack].short.vi}, tìm kỹ năng còn thiếu so với JD và dùng dự án trong CV để đặt câu hỏi phỏng vấn sau này. Chưa có CV thì bỏ qua, đánh giá sẽ dựa trên bài test.
            </p>
          </div>
          <label className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-[14px] border border-dashed p-6 text-center transition-colors",
            cvFile ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border-strong)] hover:border-[var(--accent)]")}>
            <Upload className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <span className="text-[14px] font-medium text-[var(--text)]">{cvFile ? cvFile.name : "Chọn file CV (PDF hoặc DOCX, tối đa 5 MB)"}</span>
            <input type="file" accept=".pdf,.docx" className="sr-only" onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              const bad = f ? validateCvFile(f) : null;
              setCvError(bad === "type" ? "Chỉ nhận file PDF hoặc DOCX." : bad === "size" ? "File lớn hơn 5 MB." : "");
              setCvFile(bad ? null : f);
            }} />
          </label>
          {cvError && <p role="alert" className="text-[13px] text-[var(--danger)]">{cvError}</p>}
          <div>
            <label htmlFor="ob-jd" className="mb-1.5 block text-[14px] font-semibold text-[var(--text)]">Mô tả công việc đang nhắm tới (không bắt buộc)</label>
            <Textarea id="ob-jd" rows={4} value={jdText} onChange={(e) => setJdText(e.target.value)}
              placeholder="Dán phần yêu cầu của tin tuyển dụng để AI so khớp kỹ năng" className="rounded-[12px]" />
          </div>
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <Button variant="outline" onClick={() => setStep(3)} className="rounded-full"><ArrowLeft className="h-4 w-4" /> Quay lại</Button>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void finish(false)} className="rounded-full">Bỏ qua CV</Button>
              <Button onClick={() => void finish(true)} disabled={!cvFile} className="rounded-full px-6"><Sparkles className="h-4 w-4" /> Đánh giá và dựng lộ trình</Button>
            </div>
          </div>
        </section>
      )}

      {step === 5 && (
        <section className="surface-card space-y-6 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              {running ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
            </div>
            <div>
              <h2 className="text-[18px] font-bold text-[var(--text)]">{running ? "Đang đánh giá…" : "Kết quả đánh giá đầu vào"}</h2>
              <p className="text-[13px] text-[var(--muted)]">{TRACK_META[targetTrack].short.vi} · {targetLevel}</p>
            </div>
          </div>

          <ul className="space-y-2" aria-live="polite">
            {progress.map((p) => (
              <li key={p.id} className="flex items-center gap-2.5 rounded-[12px] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--text)]">
                {p.state === "run" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" aria-hidden="true" />
                  : p.state === "done" ? <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10b981]" aria-hidden="true" />
                  : <XCircle className="h-4 w-4 shrink-0 text-[var(--danger)]" aria-hidden="true" />}
                <span>{p.label}{p.id === "cv" && p.state === "run" && cvAnalyze.elapsed > 0 ? ` (${cvAnalyze.elapsed}s)` : ""}</span>
              </li>
            ))}
          </ul>

          {result?.placement && (
            <div className="space-y-2">
              <p className="text-[14px] font-semibold text-[var(--text)]">
                Bài test: {result.placement.correct}/{result.placement.total} câu đúng ({pct(result.placement.correct, result.placement.total)}%)
              </p>
              <div className="space-y-1.5">
                {result.placement.byTopic.map((t) => {
                  const v = pct(t.correct, t.total);
                  return (
                    <div key={t.topic} className="grid grid-cols-[minmax(0,1fr)_120px_48px] items-center gap-3 text-[13px]">
                      <span className="truncate text-[var(--text-secondary)]">{t.topic}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <span className="block h-full rounded-full" style={{ width: `${v}%`, background: v < 60 ? "var(--danger)" : "var(--accent)" }} />
                      </span>
                      <span className="text-right tabular-nums text-[var(--text)]">{t.correct}/{t.total}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {result?.cv && (
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              CV: ATS {result.cv.atsScore}/100{jdText.trim() ? ` · khớp JD ${result.cv.jdMatchScore}/100` : ""}
              {result.cv.missingSkills.length ? ` · còn thiếu: ${result.cv.missingSkills.slice(0, 4).join(", ")}` : ""}
            </p>
          )}

          {result && (
            <div>
              <p className="mb-2 text-[14px] font-semibold text-[var(--text)]">Lộ trình sẽ ưu tiên</p>
              <ol className="space-y-1.5">
                {result.weakAreas.map((w, i) => (
                  <li key={w.topic} className="flex flex-wrap items-center gap-2 text-[13.5px] text-[var(--text)]">
                    <span className="w-5 text-right tabular-nums text-[var(--muted)]">{i + 1}.</span>
                    <span className="font-medium">{w.topic}</span>
                    <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11.5px] text-[var(--text-secondary)]">
                      {w.source === "test" ? "bài test" : w.source === "cv" ? "CV/JD" : w.source === "interview" ? "phỏng vấn" : "bạn tự chọn"}
                      {w.detail ? ` · ${w.detail}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {roadmapError && !running && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--text-secondary)]">
              <span>{roadmapError}</span>
              <Button size="sm" onClick={async () => { if (result) { setRunning(true); await buildRoadmap(result); setRunning(false); } }} className="rounded-full">
                <RotateCcw className="h-3.5 w-3.5" /> Dựng lại lộ trình
              </Button>
            </div>
          )}

          {result && !running && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--border)] pt-4">
              <Button variant="outline" onClick={() => router.push("/dashboard")} className="rounded-full">Về trang tổng quan</Button>
              <Button onClick={() => router.push("/roadmaps")} className="rounded-full px-6">Bắt đầu học theo lộ trình <ArrowRight className="h-4 w-4" /></Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
