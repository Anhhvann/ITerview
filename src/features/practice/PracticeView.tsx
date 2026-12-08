"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import {
  Bookmark,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  HelpCircle,
  Play,
  RotateCcw,
  Search,
  Trophy,
  XCircle,
} from "lucide-react";
import { IT_TRACKS, IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { CODING_CHALLENGES } from "@/data/coding-challenges";
import { QUESTION_BANK } from "@/data/questions";
import { ITTrackId } from "@/types";
import { Badge, Button, SurfaceCard } from "@/components/ui/primitives";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-[320px] w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] flex items-center justify-center text-[13px] text-[var(--muted)]">
      Đang tải Monaco Code Editor...
    </div>
  ),
});

type PracticeTab = "bank" | "quiz" | "coding";

interface TestResult {
  label: string;
  passed: boolean;
  got: string;
  expected: string;
  error?: string;
}

export function PracticeView() {
  const {
    profile,
    toggleFavoriteQuestion,
    addQuizAttempt,
    markChallengeSolved,
    recordWrongQuestions,
  } = useAppStore();

  const [tab, setTab] = useState<PracticeTab>("bank");

  const [search, setSearch] = useState("");
  const [trackFilter, setTrackFilter] = useState<ITTrackId | "all">("all");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const mcqPool = QUESTION_BANK.filter(
    (q) =>
      q.kind === "mcq" &&
      q.options &&
      typeof q.correctOptionIndex === "number"
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [selectedChallengeId, setSelectedChallengeId] = useState(
    CODING_CHALLENGES[0].id
  );
  const activeChallenge =
    CODING_CHALLENGES.find((c) => c.id === selectedChallengeId) ||
    CODING_CHALLENGES[0];
  const [codeMap, setCodeMap] = useState<Record<string, string>>(() =>
    Object.fromEntries(CODING_CHALLENGES.map((c) => [c.id, c.starterCode]))
  );
  const [testResults, setTestResults] = useState<TestResult[]>([]);

  const filteredQuestions = QUESTION_BANK.filter((q) => {
    if (trackFilter !== "all" && q.track !== trackFilter) return false;
    if (search.trim()) {
      const s = search.toLowerCase();
      return (
        q.question.toLowerCase().includes(s) ||
        q.tags.some((t) => t.toLowerCase().includes(s))
      );
    }
    return true;
  });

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
      track: "all",
      totalQuestions: mcqPool.length,
      correctCount: correct,
      score,
      durationSec: 120,
    });
  };

  const handleRunCode = () => {
    const userCode = codeMap[activeChallenge.id] || activeChallenge.starterCode;
    const results: TestResult[] = [];

    try {
      const runner = new Function(
        `${userCode}\nreturn typeof ${activeChallenge.functionName} === "function" ? ${activeChallenge.functionName} : null;`
      );
      const fn = runner();
      if (!fn) {
        setTestResults([
          {
            label: "Compile Check",
            passed: false,
            got: "undefined",
            expected: `function ${activeChallenge.functionName}`,
            error: `Không tìm thấy hàm "${activeChallenge.functionName}".`,
          },
        ]);
        return;
      }

      for (const tc of activeChallenge.testCases) {
        try {
          const clonedInput = JSON.parse(JSON.stringify(tc.input));
          const output = fn(...clonedInput);
          const passed =
            JSON.stringify(output) === JSON.stringify(tc.expected);
          results.push({
            label: tc.label,
            passed,
            got: JSON.stringify(output),
            expected: JSON.stringify(tc.expected),
          });
        } catch (err) {
          results.push({
            label: tc.label,
            passed: false,
            got: "Runtime Error",
            expected: JSON.stringify(tc.expected),
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    } catch (err) {
      results.push({
        label: "Syntax Error",
        passed: false,
        got: "Error",
        expected: "Valid JS",
        error: err instanceof Error ? err.message : String(err),
      });
    }

    setTestResults(results);
    if (results.length > 0 && results.every((r) => r.passed)) {
      markChallengeSolved(activeChallenge.id);
      toast.success("Xuất sắc! Toàn bộ Test Cases đã Pass (+60 XP).");
    } else if (results.length > 0) {
      toast.error("Một số Test Cases chưa đạt. Kiểm tra output bên dưới.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
            Ngân hàng câu hỏi, Quiz & Coding
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-0.5">
            Tra cứu câu hỏi phỏng vấn theo chuyên ngành, làm bài trắc nghiệm và chạy code kiểm thử trực tiếp.
          </p>
        </div>

        <div className="inline-flex rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-1">
          {(
            [
              { id: "bank", label: "Ngân hàng câu hỏi", icon: HelpCircle },
              { id: "quiz", label: "Thi thử Quiz", icon: Trophy },
              { id: "coding", label: "Coding Challenge", icon: Code2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 cursor-pointer ${
                  tab === item.id
                    ? "bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]"
                    : "text-[var(--muted)] hover:text-[var(--text)] border border-transparent"
                }`}
              >
                <Icon strokeWidth={1.75} className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: QUESTION BANK */}
      {tab === "bank" && (
        <div className="space-y-4">
          <SurfaceCard className="p-3.5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                strokeWidth={1.75}
                className="h-4 w-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo từ khóa (SQL, JWT, Kubernetes, RAG, OWASP...)"
                className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] pl-9 pr-3 py-2 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <select
              value={trackFilter}
              onChange={(e) =>
                setTrackFilter(e.target.value as ITTrackId | "all")
              }
              className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">Tất cả chuyên ngành IT</option>
              {IT_TRACK_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.shortName}
                </option>
              ))}
            </select>
          </SurfaceCard>

          <div className="space-y-3">
            {filteredQuestions.map((q) => {
              const isFav = profile.favoriteQuestions.includes(q.id);
              const isRevealed = Boolean(revealedIds[q.id]);
              return (
                <SurfaceCard key={q.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent">
                        {IT_TRACKS[q.track].shortName}
                      </Badge>
                      <Badge variant="neutral">{q.level}</Badge>
                      <Badge variant="neutral">{q.kind.toUpperCase()}</Badge>
                      {q.tags.map((tag) => (
                        <span
                          key={tag}
                          className="font-mono text-[11px] text-[var(--muted)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={() => toggleFavoriteQuestion(q.id)}
                      className={`p-1.5 rounded-[4px] border transition-colors duration-150 cursor-pointer ${
                        isFav
                          ? "bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--warning)]"
                          : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                      title="Lưu câu hỏi yêu thích"
                    >
                      <Bookmark strokeWidth={1.75} className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-[15px] font-medium text-[var(--text)]">
                    {q.question}
                  </p>

                  <div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setRevealedIds((prev) => ({
                          ...prev,
                          [q.id]: !prev[q.id],
                        }))
                      }
                    >
                      {isRevealed ? (
                        <>
                          <EyeOff strokeWidth={1.75} className="h-3.5 w-3.5" /> Ẩn đáp án
                        </>
                      ) : (
                        <>
                          <Eye strokeWidth={1.75} className="h-3.5 w-3.5" /> Xem đáp án & ý chính
                        </>
                      )}
                    </Button>
                  </div>

                  {isRevealed && (
                    <div className="rounded-[6px] bg-[var(--success-bg)] border border-[var(--success-border)] p-4 space-y-2 text-[13px]">
                      <p className="text-[var(--text)] leading-relaxed">
                        <strong className="text-[var(--success)]">
                          Đáp án mẫu:{" "}
                        </strong>
                        {q.sampleAnswer}
                      </p>
                      <p className="text-[var(--text-secondary)]">
                        <strong className="text-[var(--text)]">
                          Giải thích:{" "}
                        </strong>
                        {q.explanation}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {q.keyPoints.map((kp) => (
                          <Badge key={kp} variant="success">
                            {kp}
                          </Badge>
                        ))}
                      </div>
                      {q.followups && q.followups.length > 0 && (
                        <div className="pt-2 border-t border-[var(--success-border)] space-y-1">
                          <p className="text-[12px] font-semibold text-[var(--text)]">
                            Câu hỏi vặn (Follow-up) hay gặp:
                          </p>
                          <ul className="list-disc pl-4 space-y-0.5 text-[12px] text-[var(--text-secondary)]">
                            {q.followups.map((f, fi) => (
                              <li key={fi}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {q.commonMistakes && q.commonMistakes.length > 0 && (
                        <div className="pt-1 space-y-1">
                          <p className="text-[12px] font-semibold text-[var(--danger)]">
                            Lỗi thường gặp cần tránh:
                          </p>
                          <ul className="list-disc pl-4 space-y-0.5 text-[12px] text-[var(--text-secondary)]">
                            {q.commonMistakes.map((m, mi) => (
                              <li key={mi}>{m}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {q.sources && q.sources.length > 0 && (
                        <p className="text-[11px] text-[var(--muted)] pt-1">
                          Nguồn tham chiếu: {q.sources.join(" · ")}
                        </p>
                      )}
                    </div>
                  )}
                </SurfaceCard>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: QUIZ */}
      {tab === "quiz" && (
        <SurfaceCard className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text)]">
                Bài kiểm tra trắc nghiệm kiến thức IT ({mcqPool.length} câu)
              </h2>
              <p className="text-[13px] text-[var(--muted)]">
                HTTP/REST, Event Loop, OWASP SQLi, SQL Window Functions, Kubernetes và AI Metrics.
              </p>
            </div>
            {quizSubmitted && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setQuizAnswers({});
                  setQuizSubmitted(false);
                }}
              >
                <RotateCcw strokeWidth={1.75} className="h-3.5 w-3.5" />
                Làm lại
              </Button>
            )}
          </div>

          <div className="space-y-4">
            {mcqPool.map((q, idx) => {
              const picked = quizAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-[6px] border border-[var(--border)] p-4 space-y-3"
                >
                  <p className="text-[14px] font-medium text-[var(--text)]">
                    <span className="font-mono text-[var(--muted)] mr-2">
                      0{idx + 1}.
                    </span>
                    {q.question}
                  </p>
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
                          className={`rounded-[6px] border p-3 text-left text-[13px] transition-colors duration-150 cursor-pointer ${cls}`}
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
                    <p className="text-[12px] text-[var(--text-secondary)] pt-1">
                      <strong className="text-[var(--text)]">Giải thích: </strong>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!quizSubmitted ? (
            <Button onClick={handleQuizSubmit} size="lg">
              Nộp bài & Chấm điểm
            </Button>
          ) : (
            <div className="rounded-[6px] bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-[var(--text)]">
                  Kết quả:{" "}
                  {
                    mcqPool.filter(
                      (q) => quizAnswers[q.id] === q.correctOptionIndex
                    ).length
                  }
                  /{mcqPool.length} câu đúng
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Điểm XP đã được ghi nhận vào tiến độ cá nhân.
                </p>
              </div>
              <Badge variant="success">Đã lưu</Badge>
            </div>
          )}
        </SurfaceCard>
      )}

      {/* TAB 3: CODING CHALLENGE ARENA */}
      {tab === "coding" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Problem Statement */}
          <SurfaceCard className="lg:col-span-5 p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {CODING_CHALLENGES.map((c) => {
                const solved = profile.solvedChallenges.includes(c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedChallengeId(c.id);
                      setTestResults([]);
                    }}
                    className={`rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors duration-150 ${
                      c.id === activeChallenge.id
                        ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    {solved && (
                      <CheckCircle2 strokeWidth={1.75} className="h-3.5 w-3.5 text-[var(--success)]" />
                    )}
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
                  className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3 font-mono text-[12px] space-y-1"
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

            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3 text-[12px] text-[var(--text-secondary)]">
              <strong className="text-[var(--text)]">Độ phức tạp mục tiêu: </strong>
              {activeChallenge.complexityHint}
            </div>
          </SurfaceCard>

          {/* Code Editor & Test Runner */}
          <SurfaceCard className="lg:col-span-7 p-5 flex flex-col space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-mono text-[var(--muted)]">
                JavaScript Sandbox · {activeChallenge.functionName}()
              </span>
              <div className="flex gap-2">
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
                  Xem lời giải chuẩn
                </Button>
                <Button size="sm" variant="primary" onClick={handleRunCode}>
                  <Play strokeWidth={1.75} className="h-3.5 w-3.5" />
                  Chạy Test Cases
                </Button>
              </div>
            </div>

            <div className="overflow-hidden rounded-[6px] border border-[var(--border-strong)]">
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
                  Bấm “Chạy Test Cases” để kiểm tra lời giải của bạn.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {testResults.map((r, i) => (
                    <div
                      key={i}
                      className={`rounded-[6px] border p-3 text-[12px] font-mono ${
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
      )}
    </div>
  );
}
