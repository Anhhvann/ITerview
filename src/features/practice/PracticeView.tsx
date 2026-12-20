"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import {
  CheckCircle2,
  Code2,
  Loader2,
  Play,
  RotateCcw,
  Compass,
  Trophy,
  XCircle,
} from "lucide-react";
import { IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { CODING_CHALLENGES } from "@/data/coding-challenges";
import { QUESTION_BANK } from "@/data/questions";
import { loadAiQuestions, saveAiQuestions } from "@/core/ai/ai-question-store";
import { selectStudyCv, studyContextFromCv } from "@/core/cv/study-context";
import { CodingChallenge, ITTrackId } from "@/types";
import { PageHeader } from "@/components/common/page-header";
import { Badge, Button } from "@/components/ui/primitives";
import { runInWorker, type TestResult } from "./run-in-worker";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-[320px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-subtle)] flex items-center justify-center text-[13px] text-[var(--muted)]">
      Đang tải Monaco Code Editor...
    </div>
  ),
});

type PracticeTab = "quiz" | "coding";

const aiChallengesKey = (userId?: string | null) =>
  userId ? `intervai_ai_challenges_v1_${userId}` : "intervai_ai_challenges_v1";

function loadAiChallenges(userId?: string | null): CodingChallenge[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(aiChallengesKey(userId)) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveAiChallenges(list: CodingChallenge[], userId?: string | null) {
  localStorage.setItem(aiChallengesKey(userId), JSON.stringify(list.slice(0, 40)));
}

export function PracticeView() {
  const {
    authUser,
    profile,
    cvHistory,
    aiConfig,
    addQuizAttempt,
    markChallengeSolved,
    recordWrongQuestions,
  } = useAppStore();

  const [tab, setTab] = useState<PracticeTab>("quiz");
  const [quizTrack, setQuizTrack] = useState<ITTrackId | "all">("all");
  const [quizLimit, setQuizLimit] = useState<number>(10);
  const [quizSeed, setQuizSeed] = useState<number>(1);
  const [genQuizBusy, setGenQuizBusy] = useState(false);

  const [aiChallenges, setAiChallenges] = useState<CodingChallenge[]>([]);
  const [genChallengeBusy, setGenChallengeBusy] = useState(false);
  const [genDifficulty, setGenDifficulty] = useState<"Easy" | "Medium" | "Hard">("Easy");
  const [challengeFilter, setChallengeFilter] = useState<"all" | "myTrack" | "Easy" | "Medium">("all");

  useEffect(() => {
    setQuizTrack(profile.targetTrack);
  }, [profile.targetTrack]);

  const [aiQs, setAiQs] = useState<typeof QUESTION_BANK>([]);
  useEffect(() => {
    setAiQs(loadAiQuestions(authUser?.id));
    setAiChallenges(loadAiChallenges(authUser?.id));
  }, [authUser?.id]);

  const allMcqs = useMemo(
    () =>
      [...aiQs, ...QUESTION_BANK].filter(
        (q) =>
          q.kind === "mcq" &&
          q.options &&
          typeof q.correctOptionIndex === "number"
      ),
    [aiQs]
  );

  const mcqPool = useMemo(() => {
    const byTrack = quizTrack === "all" ? allMcqs : allMcqs.filter((q) => q.track === quizTrack);
    const wrongSet = new Set(profile.wrongQuestions);
    const scored = byTrack.map((q, idx) => {
      const hash = ((idx + 1) * 2654435761 + quizSeed * 1597334677) >>> 0;
      const priority =
        (q.id.startsWith("ai-") ? 3 : 0) +
        (wrongSet.has(q.id) ? 2 : 0) +
        (q.level === profile.targetLevel ? 1 : 0);
      return { q, priority, hash };
    });
    scored.sort((a, b) => b.priority - a.priority || a.hash - b.hash);
    return scored.slice(0, quizLimit).map((x) => x.q);
  }, [allMcqs, quizTrack, quizLimit, quizSeed, profile.wrongQuestions, profile.targetLevel]);

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const allChallenges = useMemo(
    () => [...aiChallenges, ...CODING_CHALLENGES],
    [aiChallenges]
  );

  const visibleChallenges = useMemo(() => {
    if (challengeFilter === "all") return allChallenges;
    if (challengeFilter === "myTrack") {
      const matched = allChallenges.filter((c) => c.track === profile.targetTrack);
      return matched.length > 0 ? matched : allChallenges;
    }
    return allChallenges.filter((c) => c.difficulty === challengeFilter);
  }, [allChallenges, challengeFilter, profile.targetTrack]);

  const [selectedChallengeId, setSelectedChallengeId] = useState(CODING_CHALLENGES[0].id);
  const activeChallenge =
    allChallenges.find((c) => c.id === selectedChallengeId) || visibleChallenges[0] || CODING_CHALLENGES[0];

  const [codeMap, setCodeMap] = useState<Record<string, string>>(() =>
    Object.fromEntries(CODING_CHALLENGES.map((c) => [c.id, c.starterCode]))
  );
  const [testResults, setTestResults] = useState<TestResult[]>([]);

  const handleGeneratePersonalMcq = async () => {
    if (genQuizBusy) return;
    setGenQuizBusy(true);
    const targetTrack: ITTrackId = quizTrack === "all" ? profile.targetTrack : quizTrack;
    const studyCv = selectStudyCv(cvHistory, targetTrack, profile.targetLevel);
    try {
      const res = await fetch("/api/v1/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: targetTrack,
          level: profile.targetLevel,
          kind: "mcq",
          count: 5,
          existing: allMcqs.filter((x) => x.track === targetTrack).slice(0, 12).map((x) => x.question),
          cv: studyContextFromCv(studyCv, profile.targetLevel),
          aiConfig,
        }),
      });
      const data = (await res.json().catch(() => null)) as { questions?: typeof QUESTION_BANK; error?: string } | null;
      if (!res.ok || !data?.questions?.length) {
        toast.error("Chưa kết nối được AI provider. Kiểm tra cấu hình AI ở Cài đặt.");
        return;
      }
      const next = [...data.questions, ...aiQs];
      setAiQs(next);
      saveAiQuestions(next, authUser?.id);
      setQuizAnswers({});
      setQuizSubmitted(false);
      setQuizSeed((s) => s + 1);
      toast.success(`Đã tạo thêm ${data.questions.length} câu trắc nghiệm riêng cho ${profile.name}!`);
    } catch {
      toast.error("Không thể tạo đề trắc nghiệm AI lúc này.");
    } finally {
      setGenQuizBusy(false);
    }
  };

  const handleGeneratePersonalChallenge = async () => {
    if (genChallengeBusy) return;
    setGenChallengeBusy(true);
    try {
      const res = await fetch("/api/v1/challenges/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: profile.targetTrack,
          difficulty: genDifficulty,
          existing: allChallenges.slice(0, 12).map((c) => c.title),
          aiConfig,
        }),
      });
      const data = (await res.json().catch(() => null)) as { challenge?: CodingChallenge; error?: string } | null;
      if (!res.ok || !data?.challenge) {
        toast.error("Chưa sinh được bài code mới (kiểm tra AI provider ở Cài đặt).");
        return;
      }
      const created = data.challenge;
      const next = [created, ...aiChallenges];
      setAiChallenges(next);
      saveAiChallenges(next, authUser?.id);
      setCodeMap((prev) => ({ ...prev, [created.id]: created.starterCode }));
      setSelectedChallengeId(created.id);
      setTestResults([]);
      toast.success(`Đã tạo bài code "${created.title}" kèm test case đã kiểm chứng!`);
    } catch {
      toast.error("Không thể sinh bài code AI lúc này.");
    } finally {
      setGenChallengeBusy(false);
    }
  };

  const handleQuizSubmit = () => {
    let correct = 0;
    const wrongs: string[] = [];
    for (const q of mcqPool) {
      if (quizAnswers[q.id] === q.correctOptionIndex) correct++;
      else wrongs.push(q.id);
    }
    const score = Math.round((correct / Math.max(mcqPool.length, 1)) * 100);
    setQuizSubmitted(true);
    if (wrongs.length > 0) recordWrongQuestions(wrongs);
    addQuizAttempt({
      id: `quiz_${Date.now()}`,
      date: new Date().toISOString(),
      track: quizTrack,
      totalQuestions: mcqPool.length,
      correctCount: correct,
      score,
      durationSec: 120,
    });
  };

  const [running, setRunning] = useState(false);

  const handleRunCode = async () => {
    if (running) return;
    setRunning(true);
    const userCode = codeMap[activeChallenge.id] ?? activeChallenge.starterCode;
    const results = await runInWorker({
      code: userCode,
      functionName: activeChallenge.functionName,
      tests: activeChallenge.testCases.map((tc) => ({
        label: tc.label,
        input: tc.input as unknown[],
        expected: tc.expected,
      })),
    });
    setRunning(false);
    setTestResults(results);
    if (results.length > 0 && results.every((r) => r.passed)) {
      markChallengeSolved(activeChallenge.id);
      toast.success("Xuất sắc! Toàn bộ Test Cases đã Pass (+60 XP).");
    } else if (results.length > 0) {
      toast.error("Một số Test Cases chưa đạt. Kiểm tra output bên dưới.");
    }
  };

  const trackDisplay = IT_TRACK_LIST.find((t) => t.id === profile.targetTrack)?.shortName ?? profile.targetTrack;

  const chip = (active: boolean) =>
    `-mb-px inline-flex shrink-0 cursor-pointer items-baseline gap-1.5 border-b-2 py-2 text-[13px] transition-colors ${
      active ? "border-[var(--accent)] font-medium text-[var(--text)]" : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
    }`;
  const selectCls = "h-9 cursor-pointer rounded-[var(--r-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12.5px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none";

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow={`Trắc nghiệm & code · ${trackDisplay} · ${profile.targetLevel}`}
        title="Luyện tập"
        description={`${allMcqs.length} câu trắc nghiệm và ${allChallenges.length} bài code chạy thử ngay trên trình duyệt. Hết bài thì bấm soạn thêm theo hướng và CV của bạn.`}
        className="mb-0 border-b-0 pb-6"
      />

      <div role="tablist" className="mb-8 flex gap-7 border-b border-[var(--border)]">
        {(
          [
            { id: "quiz", label: "Trắc nghiệm", n: allMcqs.length, icon: Trophy },
            { id: "coding", label: "Coding", n: allChallenges.length, icon: Code2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 pb-3 text-[14.5px] transition-colors ${
                active ? "border-[var(--accent)] font-medium text-[var(--text)]" : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Icon strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              {item.label}
              <span className="num font-mono text-[11px] text-[var(--muted)]">{item.n}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: QUIZ */}
      {tab === "quiz" && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-[24px] leading-tight text-[var(--text)]">Đề trắc nghiệm cho bạn</h2>
              <p className="mt-1 text-[13px] text-[var(--muted)]">
                {mcqPool.length} câu · ưu tiên câu từng sai &amp; cấp độ {profile.targetLevel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={quizLimit}
                aria-label="Số câu hỏi"
                onChange={(e) => {
                  setQuizLimit(Number(e.target.value));
                  setQuizAnswers({});
                  setQuizSubmitted(false);
                }}
                className={selectCls}
              >
                <option value={5}>5 câu</option>
                <option value={10}>10 câu</option>
                <option value={20}>20 câu</option>
                <option value={50}>Tất cả</option>
              </select>
              <Button
                size="sm"
                variant="secondary"
                disabled={genQuizBusy}
                onClick={handleGeneratePersonalMcq}
              >
                {genQuizBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Compass className="h-3.5 w-3.5" />}
                {genQuizBusy ? "Đang tạo đề…" : "Soạn thêm 5 câu theo CV"}
              </Button>
              {quizSubmitted && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                    setQuizSeed((s) => s + 1);
                  }}
                >
                  <RotateCcw strokeWidth={1.75} className="h-3.5 w-3.5" />
                  Đề mới
                </Button>
              )}
            </div>
          </div>

          <nav aria-label="Lọc theo hướng" className="-mt-2 flex gap-5 overflow-x-auto border-b border-[var(--border)] [scrollbar-width:none]">
                <button
                  type="button"
                  onClick={() => {
                    setQuizTrack("all");
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className={chip(quizTrack === "all")}
                >
                  Tất cả <span className="num font-mono text-[11px] text-[var(--muted)]">{allMcqs.length}</span>
                </button>
                {IT_TRACK_LIST.map((t) => {
                  const cnt = allMcqs.filter((q) => q.track === t.id).length;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setQuizTrack(t.id);
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className={chip(quizTrack === t.id)}
                    >
                      {t.shortName} <span className="num font-mono text-[11px] text-[var(--muted)]">{cnt}</span>
                    </button>
                  );
                })}
          </nav>

          <ol className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
            {mcqPool.map((q, idx) => {
              const picked = quizAnswers[q.id];
              return (
                <li key={q.id} className="grid gap-x-5 gap-y-3 py-6 sm:grid-cols-[40px_minmax(0,1fr)]">
                  <span className="num font-mono text-[13px] text-[var(--accent)]">{String(idx + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 space-y-3">
                  <div>
                    <p className="text-[15px] font-medium leading-snug text-[var(--text)]">{q.question}</p>
                    {(q.topic || q.id.startsWith("ai-")) && (
                      <p className="label-mono mt-1.5">
                        {q.topic}
                        {q.id.startsWith("ai-") && <span className="text-[var(--accent)]">{q.topic ? " · " : ""}Soạn riêng</span>}
                      </p>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options?.map((opt, optIdx) => {
                      const isSelected = picked === optIdx;
                      const isCorrect = q.correctOptionIndex === optIdx;
                      let cls =
                        "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]";
                      if (quizSubmitted) {
                        if (isCorrect)
                          cls =
                            "border-[var(--success)] bg-[var(--success-bg)] text-[var(--success)] font-medium";
                        else if (isSelected && !isCorrect)
                          cls =
                            "border-[var(--danger)] bg-[var(--danger-bg)] text-[var(--danger)]";
                      } else if (isSelected) {
                        cls =
                          "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium";
                      }

                      return (
                        <button
                          key={optIdx}
                          disabled={quizSubmitted}
                          onClick={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`cursor-pointer rounded-[var(--r-sm)] border px-3 py-2.5 text-left text-[13px] transition-colors duration-150 ${cls}`}
                        >
                          <span className="mr-2 font-mono text-[12px] opacity-70">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="border-l-2 border-[var(--border-strong)] pl-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      <span className="label-mono mr-1.5">Giải thích</span>
                      {q.explanation}
                    </p>
                  )}
                  </div>
                </li>
              );
            })}
          </ol>

          {!quizSubmitted ? (
            <Button onClick={handleQuizSubmit} size="lg">
              Nộp bài &amp; Chấm điểm
            </Button>
          ) : (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label-mono">Kết quả</p>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display num text-[48px] leading-none text-[var(--text)]">
                    {mcqPool.filter((q) => quizAnswers[q.id] === q.correctOptionIndex).length}
                  </span>
                  <span className="num text-[15px] text-[var(--muted)]">/{mcqPool.length} câu đúng</span>
                </p>
                <p className="mt-1.5 text-[12.5px] text-[var(--muted)]">
                  Điểm XP đã được ghi nhận vào hồ sơ cá nhân của {profile.name}.
                </p>
              </div>
              <Badge variant="success">Đã lưu</Badge>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: CODING CHALLENGE ARENA */}
      {tab === "coding" && (
        <div className="space-y-8">
          {/* Personalized AI Challenge Generator Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5">
            <div>
              <p className="text-[14px] font-medium text-[var(--text)]">
                Soạn thêm bài code cho hướng {trackDisplay}
              </p>
              <p className="text-[12px] text-[var(--muted)]">
                AI tự viết đề bài, starter code và chạy kiểm chứng 5-7 test case trước khi đưa vào trình soạn thảo của bạn.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={genDifficulty}
                aria-label="Độ khó bài AI"
                onChange={(e) => setGenDifficulty(e.target.value as "Easy" | "Medium" | "Hard")}
                className={selectCls}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <Button
                size="sm"
                disabled={genChallengeBusy}
                onClick={handleGeneratePersonalChallenge}
              >
                {genChallengeBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Compass className="h-3.5 w-3.5" />}
                {genChallengeBusy ? "Đang tạo & kiểm thử…" : "Tạo bài Code AI mới"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Problem Statement */}
            <div className="min-w-0 space-y-5 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="label-mono num">
                  Đã giải {profile.solvedChallenges.length}/{allChallenges.length}
                </span>
                <div className="flex flex-wrap gap-1">
                  {([
                    { id: "all", label: "Tất cả" },
                    { id: "myTrack", label: trackDisplay },
                    { id: "Easy", label: "Easy" },
                    { id: "Medium", label: "Medium" },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setChallengeFilter(f.id)}
                      className={`cursor-pointer rounded-[var(--r-sm)] px-2 py-0.5 text-[12px] transition-colors ${
                        challengeFilter === f.id
                          ? "bg-[var(--text)] text-[var(--bg)]"
                          : "text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="max-h-[200px] divide-y divide-[var(--border)] overflow-y-auto border-y border-[var(--border)]">
                {visibleChallenges.map((c) => {
                  const solved = profile.solvedChallenges.includes(c.id);
                  const isAi = c.id.startsWith("ai-");
                  return (
                    <li key={c.id}>
                    <button
                      onClick={() => {
                        setSelectedChallengeId(c.id);
                        setTestResults([]);
                      }}
                      aria-current={c.id === activeChallenge.id}
                      className={`flex w-full cursor-pointer items-center gap-2 border-l-2 py-2 pl-3 pr-2 text-left text-[13px] transition-colors duration-150 ${
                        c.id === activeChallenge.id
                          ? "border-[var(--accent)] bg-[var(--surface-subtle)] font-medium text-[var(--text)]"
                          : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{c.title.split("—")[0].trim()}</span>
                      {isAi && <Compass className="h-3 w-3 shrink-0 text-[var(--accent)]" aria-label="AI" />}
                      {solved && <CheckCircle2 strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-label="Đã giải" />}
                      <span className="label-mono shrink-0 text-[10px]">{c.difficulty}</span>
                    </button>
                    </li>
                  );
                })}
              </ul>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      activeChallenge.difficulty === "Easy"
                        ? "success"
                        : activeChallenge.difficulty === "Medium"
                        ? "warning"
                        : "danger"
                    }
                  >
                    {activeChallenge.difficulty}
                  </Badge>
                  {activeChallenge.id.startsWith("ai-") && <Badge variant="accent">AI cho {trackDisplay}</Badge>}
                  {activeChallenge.tags.map((t) => (
                    <Badge key={t} variant="neutral">
                      {t}
                    </Badge>
                  ))}
                </div>
                <h2 className="font-display text-[26px] leading-tight text-[var(--text)]">
                  {activeChallenge.title}
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  {activeChallenge.description}
                </p>
              </div>

              <div className="space-y-2">
                {activeChallenge.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="space-y-1 rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3 font-mono text-[12px]"
                  >
                    <p className="text-[var(--text)]">
                      <span className="text-[var(--muted)]">Input: </span>
                      {ex.input}
                    </p>
                    <p className="text-[var(--success)]">
                      <span className="text-[var(--muted)]">Output: </span>
                      {ex.output}
                    </p>
                    {ex.explanation && (
                      <p className="text-[var(--text-secondary)] font-sans pt-0.5">
                        {ex.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <p className="border-l-2 border-[var(--border-strong)] pl-3 text-[12.5px] text-[var(--text-secondary)]">
                <span className="label-mono mr-1.5">Độ phức tạp mục tiêu</span>
                {activeChallenge.complexityHint}
              </p>
            </div>

            {/* Code Editor & Test Runner */}
            <div className="flex min-w-0 flex-col space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="label-mono">
                  JavaScript Sandbox · {activeChallenge.functionName}()
                </span>
                <div className="flex shrink-0 gap-2 whitespace-nowrap">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setCodeMap((prev) => ({
                        ...prev,
                        [activeChallenge.id]: activeChallenge.starterCode,
                      }))
                    }
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setCodeMap((prev) => ({
                        ...prev,
                        [activeChallenge.id]: activeChallenge.solutionCode,
                      }))
                    }
                  >
                    Lời giải
                  </Button>
                  <Button size="sm" variant="primary" onClick={handleRunCode} disabled={running}>
                    <Play strokeWidth={1.75} className="h-3.5 w-3.5" />
                    {running ? "Đang chạy…" : "Chạy test"}
                  </Button>
                </div>
              </div>

              <div className="overflow-hidden rounded-[var(--r-md)] border border-[var(--border-strong)]">
                <MonacoEditor
                  height="320px"
                  defaultLanguage="javascript"
                  theme="vs-dark"
                  value={codeMap[activeChallenge.id] ?? activeChallenge.starterCode}
                  onChange={(val) =>
                    setCodeMap((prev) => ({
                      ...prev,
                      [activeChallenge.id]: val ?? "",
                    }))
                  }
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    fontFamily: "var(--font-mono), monospace",
                    scrollBeyondLastLine: false,
                    padding: { top: 12, bottom: 12 },
                    automaticLayout: true,
                  }}
                />
              </div>

              <div className="space-y-2">
                <p className="label-mono num">
                  Kết quả kiểm thử ({testResults.filter((r) => r.passed).length}/
                  {activeChallenge.testCases.length} Passed)
                </p>
                {testResults.length === 0 ? (
                  <p className="text-[12px] text-[var(--muted)]">
                    Viết lời giải vào khung code rồi bấm “Chạy test” để kiểm tra.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                    {testResults.map((r, i) => (
                      <div
                        key={i}
                        className={`border-l-2 py-2.5 pl-3 font-mono text-[12px] text-[var(--text-secondary)] ${
                          r.passed ? "border-[var(--success)]" : "border-[var(--danger)]"
                        }`}
                      >
                        <div className={`mb-1 flex items-center gap-1.5 font-sans font-medium ${r.passed ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                          {r.passed ? (
                            <CheckCircle2 strokeWidth={1.75} className="h-4 w-4" />
                          ) : (
                            <XCircle strokeWidth={1.75} className="h-4 w-4" />
                          )}
                          {r.label}
                        </div>
                        <p>Expected: {r.expected}</p>
                        <p>Got: {r.got}</p>
                        {r.error && <p className="mt-1 text-[var(--danger)]">{r.error}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
