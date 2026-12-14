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
  Sparkles,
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
import { Badge, Button, SurfaceCard } from "@/components/ui/primitives";
import { runInWorker, type TestResult } from "./run-in-worker";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-[320px] w-full rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] flex items-center justify-center text-[13px] text-[var(--muted)]">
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <h1 className="text-[24px] font-bold text-[var(--text)] tracking-tight">
            Luyện tập cá nhân: {profile.name} ({trackDisplay} · {profile.targetLevel})
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-0.5">
            Bộ đề trắc nghiệm {allMcqs.length} câu và {allChallenges.length} bài code sandbox — có thể sinh đề AI riêng theo CV &amp; hướng của bạn.
          </p>
        </div>

        <div className="inline-flex rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] p-1">
          {(
            [
              { id: "quiz", label: `Trắc nghiệm (${allMcqs.length})`, icon: Trophy },
              { id: "coding", label: `Coding (${allChallenges.length})`, icon: Code2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-all duration-150 cursor-pointer ${
                  tab === item.id
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                }`}
              >
                <Icon strokeWidth={1.75} className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: QUIZ */}
      {tab === "quiz" && (
        <SurfaceCard className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
            <div className="space-y-2">
              <h2 className="text-[16px] font-semibold text-[var(--text)]">
                Đề trắc nghiệm cho bạn ({mcqPool.length} câu · ưu tiên câu từng sai &amp; cấp độ {profile.targetLevel})
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setQuizTrack("all");
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className={`rounded-full border px-3 py-1 text-[12px] font-medium cursor-pointer ${
                    quizTrack === "all"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                      : "border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  Tất cả ({allMcqs.length})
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
                      className={`rounded-full border px-3 py-1 text-[12px] font-medium cursor-pointer ${
                        quizTrack === t.id
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                          : "border-[var(--border)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {t.shortName} ({cnt})
                    </button>
                  );
                })}
              </div>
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
                className="h-9 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12.5px] text-[var(--text)]"
              >
                <option value={5}>5 câu</option>
                <option value={10}>10 câu</option>
                <option value={20}>20 câu</option>
                <option value={50}>Tất cả</option>
              </select>
              <Button
                size="sm"
                variant="secondary"
                className="rounded-full border-[var(--accent-border)] text-[var(--accent)]"
                disabled={genQuizBusy}
                onClick={handleGeneratePersonalMcq}
              >
                {genQuizBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {genQuizBusy ? "Đang tạo đề…" : "Sinh 5 câu AI theo CV"}
              </Button>
              {quizSubmitted && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="rounded-full"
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

          <div className="space-y-4">
            {mcqPool.map((q, idx) => {
              const picked = quizAnswers[q.id];
              return (
                <div key={q.id} className="rounded-[14px] border border-[var(--border)] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[14px] font-medium text-[var(--text)]">
                      <span className="font-mono text-[var(--accent)] mr-2 font-bold">
                        {String(idx + 1).padStart(2, "0")}.
                      </span>
                      {q.question}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {q.id.startsWith("ai-") && <Badge variant="accent">AI riêng</Badge>}
                      {q.topic && (
                        <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                          {q.topic}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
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
                          className={`rounded-[12px] border p-3 text-left text-[13px] transition-colors duration-150 cursor-pointer ${cls}`}
                        >
                          <span className="font-mono font-semibold mr-2">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="text-[12.5px] text-[var(--text-secondary)] pt-1">
                      <strong className="text-[var(--text)]">Giải thích: </strong>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!quizSubmitted ? (
            <Button onClick={handleQuizSubmit} size="lg" className="rounded-full">
              Nộp bài &amp; Chấm điểm
            </Button>
          ) : (
            <div className="rounded-[14px] bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-[var(--text)]">
                  Kết quả:{" "}
                  {mcqPool.filter((q) => quizAnswers[q.id] === q.correctOptionIndex).length}/
                  {mcqPool.length} câu đúng
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Điểm XP đã được ghi nhận vào hồ sơ cá nhân của {profile.name}.
                </p>
              </div>
              <Badge variant="success">Đã lưu</Badge>
            </div>
          )}
        </SurfaceCard>
      )}

      {/* TAB 2: CODING CHALLENGE ARENA */}
      {tab === "coding" && (
        <div className="space-y-4">
          {/* Personalized AI Challenge Generator Bar */}
          <div className="surface-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-[13.5px] font-semibold text-[var(--text)]">
                Sinh bài thuật toán mới bằng AI cho hướng {trackDisplay}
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
                className="h-9 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12.5px] text-[var(--text)]"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <Button
                size="sm"
                className="rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                disabled={genChallengeBusy}
                onClick={handleGeneratePersonalChallenge}
              >
                {genChallengeBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {genChallengeBusy ? "Đang tạo & kiểm thử…" : "Tạo bài Code AI mới"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Problem Statement */}
            <SurfaceCard className="lg:col-span-5 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">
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
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                        challengeFilter === f.id
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--surface-subtle)] text-[var(--muted)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex max-h-[160px] flex-wrap gap-1.5 overflow-y-auto pr-1">
                {visibleChallenges.map((c) => {
                  const solved = profile.solvedChallenges.includes(c.id);
                  const isAi = c.id.startsWith("ai-");
                  return (
                    <button
                      key={c.id}
                      onClick={() => {
                        setSelectedChallengeId(c.id);
                        setTestResults([]);
                      }}
                      className={`rounded-full border px-3 py-1 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors duration-150 ${
                        c.id === activeChallenge.id
                          ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)] font-semibold"
                          : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      {solved && (
                        <CheckCircle2 strokeWidth={1.75} className="h-3.5 w-3.5 text-[var(--success)]" />
                      )}
                      {isAi && <Sparkles className="h-3 w-3 text-[var(--accent)]" />}
                      {c.title.split("—")[0].trim()}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-3 border-t border-[var(--border)]">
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
                <h2 className="text-[17px] font-semibold text-[var(--text)]">
                  {activeChallenge.title}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                  {activeChallenge.description}
                </p>
              </div>

              <div className="space-y-2">
                {activeChallenge.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3 font-mono text-[12px] space-y-1"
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

              <div className="rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3 text-[12px] text-[var(--text-secondary)]">
                <strong className="text-[var(--text)]">Độ phức tạp mục tiêu: </strong>
                {activeChallenge.complexityHint}
              </div>
            </SurfaceCard>

            {/* Code Editor & Test Runner */}
            <SurfaceCard className="lg:col-span-7 p-5 flex flex-col space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-mono text-[var(--muted)]">
                  JavaScript Sandbox · {activeChallenge.functionName}()
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-full"
                    onClick={() =>
                      setCodeMap((prev) => ({
                        ...prev,
                        [activeChallenge.id]: activeChallenge.starterCode,
                      }))
                    }
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset code
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-full"
                    onClick={() =>
                      setCodeMap((prev) => ({
                        ...prev,
                        [activeChallenge.id]: activeChallenge.solutionCode,
                      }))
                    }
                  >
                    Xem lời giải chuẩn
                  </Button>
                  <Button size="sm" variant="primary" className="rounded-full" onClick={handleRunCode} disabled={running}>
                    <Play strokeWidth={1.75} className="h-3.5 w-3.5" />
                    {running ? "Đang chạy…" : "Chạy Test Cases"}
                  </Button>
                </div>
              </div>

              <div className="overflow-hidden rounded-[12px] border border-[var(--border-strong)]">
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
                <p className="text-[12px] font-semibold text-[var(--text)]">
                  Kết quả kiểm thử ({testResults.filter((r) => r.passed).length}/
                  {activeChallenge.testCases.length} Passed)
                </p>
                {testResults.length === 0 ? (
                  <p className="text-[12px] text-[var(--muted)]">
                    Viết lời giải vào khung code rồi bấm “Chạy Test Cases” để kiểm tra.
                  </p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {testResults.map((r, i) => (
                      <div
                        key={i}
                        className={`rounded-[12px] border p-3 text-[12px] font-mono ${
                          r.passed
                            ? "bg-[var(--success-bg)] border-[var(--success-border)] text-[var(--success)]"
                            : "bg-[var(--danger-bg)] border-[var(--danger-border)] text-[var(--danger)]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-sans font-semibold mb-1">
                          {r.passed ? (
                            <CheckCircle2 strokeWidth={1.75} className="h-4 w-4" />
                          ) : (
                            <XCircle strokeWidth={1.75} className="h-4 w-4" />
                          )}
                          {r.label}
                        </div>
                        <p>Expected: {r.expected}</p>
                        <p>Got: {r.got}</p>
                        {r.error && <p className="mt-1">{r.error}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </SurfaceCard>
          </div>
        </div>
      )}
    </div>
  );
}
