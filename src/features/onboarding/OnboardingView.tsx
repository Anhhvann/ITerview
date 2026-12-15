"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";
import { LEVEL_IDS, LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppStore } from "@/core/store/app-store";
import { loadAiQuestions, saveAiQuestions } from "@/core/ai/ai-question-store";
import { cn } from "@/lib/utils";
import type { BankQuestion, CareerLevel, ITTrackId, LearningRoadmap, OnboardingSurvey } from "@/types";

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

export function OnboardingView() {
  const router = useRouter();
  const { authUser, profile, updateProfile, aiConfig } = useAppStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [targetTrack, setTargetTrack] = useState<ITTrackId>(profile.targetTrack);
  const [targetLevel, setTargetLevel] = useState<CareerLevel>(profile.targetLevel);
  const [goal, setGoal] = useState<OnboardingSurvey["goal"]>(profile.onboarding?.goal ?? "first_job");
  const [timelineWeeks, setTimelineWeeks] = useState<2 | 4 | 8 | 12>(profile.onboarding?.timelineWeeks ?? 4);
  const [dailyMinutes, setDailyMinutes] = useState<15 | 30 | 60>(profile.onboarding?.dailyMinutes ?? 30);
  const [weakAreas, setWeakAreas] = useState<string[]>(
    profile.onboarding?.weakAreas ?? WEAK_AREAS_BY_TRACK[profile.targetTrack].slice(0, 2)
  );
  const [skillsInput, setSkillsInput] = useState(profile.skills.join(", "));
  const [focusNote, setFocusNote] = useState(profile.onboarding?.focusNote ?? "");

  const [genStatus, setGenStatus] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  const toggleWeakArea = (area: string) => {
    setWeakAreas((prev) =>
      prev.includes(area) ? prev.filter((x) => x !== area) : [...prev, area].slice(0, 4)
    );
  };

  const handleTrackChange = (nextTrack: ITTrackId) => {
    setTargetTrack(nextTrack);
    setWeakAreas(WEAK_AREAS_BY_TRACK[nextTrack].slice(0, 2));
  };

  const handleFinishAndGenerate = async () => {
    setStep(4);
    setGenerating(true);
    setGenStatus(["Đang phân tích khảo sát & thiết kế chiến lược cá nhân bằng AI…"]);

    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);

    let aiPlanSummary = "";
    let aiWeeklyFocus: string[] = [];
    let aiEngineUsed = "profile-blueprint";

    try {
      const res = await fetch("/api/v1/onboarding/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          targetTrack,
          targetLevel,
          goal,
          timelineWeeks,
          dailyMinutes,
          weakAreas,
          skills: parsedSkills,
          focusNote,
          aiConfig,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        plan?: { summary: string; weeklyFocus: string[] };
        engineUsed?: string;
      } | null;
      if (data?.plan) {
        aiPlanSummary = data.plan.summary;
        aiWeeklyFocus = data.plan.weeklyFocus;
        aiEngineUsed = data.engineUsed ?? "profile-blueprint";
      }
    } catch {
      /* fallback handled below */
    }

    setGenStatus((s) => [...s, "Đang tạo lộ trình học riêng cho hướng & cấp độ của bạn…"]);
    try {
      const rmRes = await fetch("/api/v1/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: targetTrack,
          level: targetLevel,
          cv: parsedSkills.length ? { skills: parsedSkills, gaps: weakAreas, projects: [] } : undefined,
          aiConfig,
        }),
        signal: AbortSignal.timeout(25_000),
      });
      const rmData = (await rmRes.json().catch(() => null)) as { roadmap?: LearningRoadmap } | null;
      if (rmRes.ok && rmData?.roadmap) {
        const storageKey = authUser?.id ? `intervai_ai_roadmaps_v1_${authUser.id}` : "intervai_ai_roadmaps_v1";
        const existingMap = JSON.parse(localStorage.getItem(storageKey) || "{}") as Record<string, LearningRoadmap>;
        existingMap[`${targetTrack}:${targetLevel}`] = rmData.roadmap;
        localStorage.setItem(storageKey, JSON.stringify(existingMap));
      }
    } catch {
      /* fallback to static track roadmap if AI provider offline */
    }

    setGenStatus((s) => [...s, "Đang cá nhân hóa ngân hàng câu hỏi đầu vào cho bạn…"]);
    try {
      const qRes = await fetch("/api/v1/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: targetTrack,
          level: targetLevel,
          count: 5,
          cv: parsedSkills.length || weakAreas.length ? { skills: parsedSkills, gaps: weakAreas, projects: [] } : undefined,
          aiConfig,
        }),
        signal: AbortSignal.timeout(25_000),
      });
      const qData = (await qRes.json().catch(() => null)) as { questions?: BankQuestion[] } | null;
      if (qRes.ok && qData?.questions?.length) {
        const existingQs = loadAiQuestions(authUser?.id);
        saveAiQuestions([...qData.questions, ...existingQs], authUser?.id);
      }
    } catch {
      /* graceful offline fallback */
    }

    const onboarding: OnboardingSurvey = {
      completedAt: new Date().toISOString(),
      goal,
      timelineWeeks,
      dailyMinutes,
      weakAreas,
      focusNote: focusNote.trim() || undefined,
      aiPlanSummary,
      aiWeeklyFocus,
      aiEngineUsed,
    };

    updateProfile({
      targetTrack,
      targetLevel,
      skills: parsedSkills.length > 0 ? parsedSkills : profile.skills,
      onboarding,
    });

    setGenStatus((s) => [...s, "Hoàn tất! Đang mở trang không gian riêng của bạn…"]);
    setGenerating(false);
    setTimeout(() => {
      router.push("/dashboard");
    }, 600);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      {/* Progress Header */}
      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-[12px] font-semibold text-[var(--accent)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Khảo sát đầu vào · Thiết kế trang riêng bằng AI
        </span>
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--text)]">
          Chào {profile.name}, hãy cho AI biết mục tiêu của bạn
        </h1>
        <p className="text-[14px] text-[var(--text-secondary)]">
          Chỉ mất 30 giây — AI sẽ tự động dựng không gian Dashboard, Lộ trình học và Bộ câu hỏi riêng biệt phù hợp nhất cho bạn.
        </p>

        {/* Step Indicator */}
        <div className="grid grid-cols-4 gap-2 pt-2">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={cn(
                "h-2 rounded-full transition-colors",
                step >= s ? "bg-[var(--accent)]" : "bg-[var(--surface-subtle)]"
              )}
            />
          ))}
        </div>
      </div>

      {/* Step 1: Track, Level & Goal */}
      {step === 1 && (
        <section className="surface-card space-y-6 p-6">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <Compass className="h-4 w-4 text-[var(--accent)]" />
              1. Bạn đang nhắm tới vị trí và cấp độ nào?
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TRACK_IDS.map((id) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                const active = targetTrack === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleTrackChange(id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[14px] border p-3 text-left transition-all cursor-pointer",
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" style={{ color: active ? "var(--accent)" : m.solid }} />
                    <span className="text-[13px] truncate">{m.short.vi}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {LEVEL_IDS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setTargetLevel(lvl)}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-[13px] font-medium cursor-pointer transition-colors",
                    targetLevel === lvl
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white font-semibold"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  )}
                >
                  {LEVEL_META[lvl].vi}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <Target className="h-4 w-4 text-[var(--accent)]" />
              2. Mục tiêu chính của bạn lúc này là gì?
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {GOALS.map((g) => {
                const active = goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id)}
                    className={cn(
                      "rounded-[14px] border p-3.5 text-left transition-all cursor-pointer",
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <p className={cn("text-[13.5px] font-semibold", active ? "text-[var(--accent)]" : "text-[var(--text)]")}>
                      {g.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{g.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={() => setStep(2)} className="rounded-full px-6">
              Tiếp theo
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {/* Step 2: Timeline & Weak Areas */}
      {step === 2 && (
        <section className="surface-card space-y-6 p-6">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
              <Clock className="h-4 w-4 text-[var(--accent)]" />
              3. Quỹ thời gian ôn tập của bạn
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Thời gian dự kiến
                </p>
                <div className="flex flex-wrap gap-2">
                  {TIMELINES.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setTimelineWeeks(w)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-[13px] font-medium cursor-pointer",
                        timelineWeeks === w
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white font-semibold"
                          : "border-[var(--border)] text-[var(--text-secondary)]"
                      )}
                    >
                      {w} tuần
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Mỗi ngày dành ra
                </p>
                <div className="flex flex-wrap gap-2">
                  {DAILY_MINS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDailyMinutes(m)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-[13px] font-medium cursor-pointer",
                        dailyMinutes === m
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white font-semibold"
                          : "border-[var(--border)] text-[var(--text-secondary)]"
                      )}
                    >
                      {m} phút/ngày
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-1 text-[15px] font-semibold text-[var(--text)]">
              4. Bạn muốn AI tập trung cải thiện phần nào nhất? (chọn tối đa 4)
            </p>
            <p className="mb-3 text-[12.5px] text-[var(--muted)]">
              AI sẽ ưu tiên sinh câu hỏi và lộ trình xoay quanh các điểm này.
            </p>
            <div className="flex flex-wrap gap-2">
              {WEAK_AREAS_BY_TRACK[targetTrack].map((area) => {
                const active = weakAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleWeakArea(area)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium cursor-pointer transition-colors",
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {area}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)} className="rounded-full">
              <ArrowLeft className="h-4 w-4" /> Quay lại
            </Button>
            <Button onClick={() => setStep(3)} className="rounded-full px-6">
              Tiếp theo <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {/* Step 3: Current Skills & Special Note */}
      {step === 3 && (
        <section className="surface-card space-y-5 p-6">
          <div>
            <label htmlFor="ob-skills" className="mb-1.5 block text-[14px] font-semibold text-[var(--text)]">
              5. Các công nghệ / kỹ năng bạn đã biết (cách nhau bằng dấu phẩy)
            </label>
            <Input
              id="ob-skills"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="VD: TypeScript, React, Next.js, PostgreSQL, Docker..."
              className="h-11 rounded-[12px]"
            />
          </div>

          <div>
            <label htmlFor="ob-note" className="mb-1.5 block text-[14px] font-semibold text-[var(--text)]">
              6. Mong muốn riêng hoặc công ty bạn sắp phỏng vấn (tùy chọn)
            </label>
            <Textarea
              id="ob-note"
              rows={3}
              value={focusNote}
              onChange={(e) => setFocusNote(e.target.value)}
              placeholder="VD: Sắp phỏng vấn Backend Node.js vào tuần sau, hay bị run khi giải thích System Design và thiếu kinh nghiệm tối ưu SQL..."
              className="rounded-[12px]"
            />
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(2)} className="rounded-full">
              <ArrowLeft className="h-4 w-4" /> Quay lại
            </Button>
            <Button
              onClick={handleFinishAndGenerate}
              className="rounded-full bg-[var(--accent)] px-6 text-white shadow-[0_8px_20px_rgba(224,79,38,0.28)] hover:bg-[var(--accent-hover)]"
            >
              <Sparkles className="h-4 w-4" />
              Hoàn tất &amp; Tạo không gian AI riêng
            </Button>
          </div>
        </section>
      )}

      {/* Step 4: Live AI Generation Progress */}
      {step === 4 && (
        <section className="surface-card flex flex-col items-center space-y-5 p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            {generating ? (
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-8 w-8 text-[#10b981]" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 className="text-[20px] font-bold text-[var(--text)]">
              {generating ? "AI đang khởi tạo không gian riêng cho bạn…" : "Đã sẵn sàng!"}
            </h2>
            <p className="mt-1 text-[13.5px] text-[var(--muted)]">
              Cá nhân hóa cho {profile.name} · {TRACK_META[targetTrack].short.vi} ({targetLevel})
            </p>
          </div>
          <ul className="w-full max-w-md space-y-2.5 text-left">
            {genStatus.map((line, i) => (
              <li
                key={i}
                className="flex items-center gap-2.5 rounded-[12px] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--text)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10b981]" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
