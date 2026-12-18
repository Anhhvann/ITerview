"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderKanban,
  Github,
  Layers,
  List,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { LEVEL_IDS, LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { selectStudyCv, studyContextFromCv } from "@/core/cv/study-context";
import { GITHUB_SNAPSHOT_META, QUESTION_BANK } from "@/data/questions";
import { loadAiQuestions, saveAiQuestions } from "@/core/ai/ai-question-store";
import { cn } from "@/lib/utils";
import type { BankQuestion, CareerLevel, ITTrackId, QuestionKind } from "@/types";

const PAGE_SIZE = 16;

const COPY = {
  vi: {
    title: "Ngân hàng câu hỏi",
    desc: "Câu hỏi lấy từ các kho phỏng vấn mở trên GitHub, câu trắc nghiệm do nhóm biên soạn và câu soạn riêng theo CV của bạn.",
    search: "Tìm câu hỏi, chủ đề, thẻ hoặc tên repo GitHub…",
    allTracks: "Tất cả hướng",
    allLevels: "Mọi cấp độ",
    allKinds: "Mọi loại",
    allSources: "Mọi nguồn",
    srcGithub: "GitHub cộng đồng",
    srcCurated: "Biên soạn & MCQ",
    srcAi: "Soạn riêng cho bạn",
    kinds: { mcq: "Trắc nghiệm", technical: "Kỹ thuật", scenario: "Tình huống", behavioral: "Hành vi" } as Record<QuestionKind, string>,
    favOnly: "Đã đánh dấu",
    groupByTopic: "Nhóm theo chủ đề",
    flatList: "Danh sách phẳng",
    count: (n: number) => `${n} câu`,
    emptyT: "Không có câu hỏi phù hợp",
    emptyD: "Thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm.",
    reset: "Xóa bộ lọc",
    show: "Hiện đáp án & gợi ý",
    hide: "Ẩn đáp án",
    sample: "Câu trả lời mẫu / Hướng dẫn",
    explain: "Giải thích",
    points: "Ý chính cần có",
    mistakes: "Lỗi hay gặp",
    follow: "Câu hỏi đào sâu",
    note: "Ghi chú cá nhân",
    notePh: "Viết câu trả lời của riêng bạn hoặc điều cần nhớ…",
    fav: "Đánh dấu",
    unfav: "Bỏ đánh dấu",
    correct: "Chính xác",
    wrong: "Chưa đúng",
    gen: "Soạn thêm câu hỏi",
    generating: "Đang soạn…",
    genErr: "Chưa tạo được câu hỏi. Kiểm tra cấu hình AI ở Cài đặt rồi thử lại.",
    syncGithub: "Đồng bộ GitHub",
    syncing: "Đang kéo GitHub…",
    syncDone: (n: number, r: number) => `Đã cập nhật ${n} câu mới nhất từ ${r} repo GitHub.`,
    syncErr: "Không kết nối được GitHub lúc này. Đang dùng bản đồng bộ sẵn.",
    aiTag: "AI",
    githubTag: "GitHub",
    openSource: "Xem nguồn GitHub",
    statTotal: "Tổng câu hỏi",
    statGithub: "Từ GitHub mở",
    statMcq: "Trắc nghiệm MCQ",
    statSaved: "Đã đánh dấu",
    pageOf: (p: number, total: number) => `Trang ${p} / ${total}`,
    prev: "Trước",
    next: "Sau",
  },
  en: {
    title: "Question bank",
    desc: "Real interview questions synced from open-source GitHub repositories, curated MCQs, and AI-generated drills.",
    search: "Search questions, topics, tags, or GitHub repos…",
    allTracks: "All tracks",
    allLevels: "All levels",
    allKinds: "All types",
    allSources: "All sources",
    srcGithub: "GitHub Open Source",
    srcCurated: "Curated & MCQ",
    srcAi: "AI Generated",
    kinds: { mcq: "Multiple choice", technical: "Technical", scenario: "Scenario", behavioral: "Behavioral" } as Record<QuestionKind, string>,
    favOnly: "Bookmarked",
    groupByTopic: "Group by topic",
    flatList: "Flat list",
    count: (n: number) => `${n} questions`,
    emptyT: "No matching questions",
    emptyD: "Try clearing some filters or broadening your query.",
    reset: "Clear filters",
    show: "Show answer & key points",
    hide: "Hide answer",
    sample: "Sample answer / Guide",
    explain: "Explanation",
    points: "Key points",
    mistakes: "Common mistakes",
    follow: "Follow-up questions",
    note: "Your notes",
    notePh: "Write your own answer or takeaways…",
    fav: "Bookmark",
    unfav: "Remove bookmark",
    correct: "Correct",
    wrong: "Not quite",
    gen: "Generate with AI",
    generating: "Writing…",
    genErr: "Could not generate questions. Check your AI provider in Settings.",
    syncGithub: "Sync GitHub",
    syncing: "Syncing GitHub…",
    syncDone: (n: number, r: number) => `Synced ${n} fresh questions from ${r} GitHub repos.`,
    syncErr: "Could not reach GitHub right now. Using cached snapshot.",
    aiTag: "AI",
    githubTag: "GitHub",
    openSource: "View on GitHub",
    statTotal: "Total Questions",
    statGithub: "From GitHub",
    statMcq: "MCQ Quizzes",
    statSaved: "Bookmarked",
    pageOf: (p: number, total: number) => `Page ${p} / ${total}`,
    prev: "Prev",
    next: "Next",
  },
} as const;

const selectCls =
  "h-9 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none";

const KIND_STYLE: Record<QuestionKind, string> = {
  mcq: "bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]",
  technical: "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]",
  scenario: "bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning-border)]",
  behavioral: "bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]",
};

function QuestionCard({
  q,
  c,
  lang,
  matchTag,
}: {
  q: BankQuestion;
  c: (typeof COPY)["vi"] | (typeof COPY)["en"];
  lang: "vi" | "en";
  matchTag?: string | null;
}) {
  const { profile, toggleFavoriteQuestion, questionNotes, setQuestionNote } = useAppStore();
  const [open, setOpen] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const fav = profile.favoriteQuestions.includes(q.id);
  const m = TRACK_META[q.track];
  const Icon = m.icon;

  return (
    <li className="surface-card overflow-hidden transition-colors hover:border-[var(--border-strong)]">
      <div className="flex items-start gap-3 p-4">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface-subtle)]"
            aria-hidden="true"
          >
            <Icon strokeWidth={1.75} className="h-4 w-4" style={{ color: m.solid }} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-semibold leading-snug text-[var(--text)]">{q.question}</span>
            <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px]">
              <span className={cn("rounded-full border px-2 py-0.5 font-semibold", KIND_STYLE[q.kind])}>
                {c.kinds[q.kind]}
              </span>
              <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-medium text-[var(--text-secondary)]">
                {LEVEL_META[q.level][lang]}
              </span>
              {q.topic && (
                <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[var(--muted)]">
                  {q.topic}
                </span>
              )}
              {lang === "vi" && !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(q.question) && (
                <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--muted)]" title="Câu hỏi gốc bằng tiếng Anh">
                  EN
                </span>
              )}
              {q.sourceRepo && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-secondary)]">
                  <Github className="h-3 w-3" aria-hidden="true" />
                  {q.sourceRepo.split("/")[1] || q.sourceRepo}
                </span>
              )}
              {q.id.startsWith("ai-") && (
                <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent)]">
                  {c.aiTag}
                </span>
              )}
              {matchTag && (
                <span className="rounded-full border border-[var(--success-border)] bg-[var(--success-bg)] px-2 py-0.5 font-semibold text-[var(--success)]">
                  {matchTag}
                </span>
              )}
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            className="rounded-full"
            aria-label={fav ? c.unfav : c.fav}
            aria-pressed={fav}
            onClick={() => toggleFavoriteQuestion(q.id)}
          >
            <Star className={cn("h-4 w-4", fav && "fill-[var(--accent)] text-[var(--accent)]")} aria-hidden="true" />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            className="rounded-full"
            aria-label={open ? c.hide : c.show}
            onClick={() => setOpen(!open)}
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {open && (
        <div className="space-y-4 border-t border-[var(--border)] bg-[var(--surface-subtle)]/35 p-4 text-[13.5px]">
          {q.kind === "mcq" && q.options && (
            <div className="space-y-2" role="radiogroup" aria-label={q.question}>
              {q.options.map((opt, idx) => {
                const isPicked = picked === idx;
                const isRight = idx === q.correctOptionIndex;
                const done = picked !== null;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isPicked}
                    onClick={() => {
                      setPicked(idx);
                      setReveal(true);
                    }}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-[12px] border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                      !done && "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]",
                      done && isRight && "border-[var(--success)] bg-[var(--success-bg)] text-[var(--text)]",
                      done && isPicked && !isRight && "border-[var(--danger)] bg-[var(--danger-bg)] text-[var(--text)]",
                      done && !isPicked && !isRight && "border-[var(--border)] bg-[var(--surface)] opacity-65"
                    )}
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-bold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {done && isRight && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />}
                    {done && isPicked && !isRight && <X className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]" aria-hidden="true" />}
                  </button>
                );
              })}
              {picked !== null && (
                <p
                  className={cn(
                    "text-[13px] font-semibold",
                    picked === q.correctOptionIndex ? "text-[var(--success)]" : "text-[var(--danger)]"
                  )}
                >
                  {picked === q.correctOptionIndex ? c.correct : c.wrong}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => setReveal(!reveal)}>
              {reveal ? c.hide : c.show}
            </Button>
            {q.sourceUrl && (
              <a
                href={q.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                {c.openSource}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>

          {reveal && (
            <div className="space-y-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">{c.sample}</p>
                <p className="mt-1 leading-relaxed text-[var(--text)]">{q.sampleAnswer}</p>
              </div>
              {q.explanation && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{c.explain}</p>
                  <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">{q.explanation}</p>
                </div>
              )}
              {q.keyPoints.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{c.points}</p>
                  <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)]">
                    {q.keyPoints.map((kp, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                        <span>{kp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {q.commonMistakes && q.commonMistakes.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--warning)]">{c.mistakes}</p>
                  <ul className="mt-1 space-y-1 text-[var(--text-secondary)]">
                    {q.commonMistakes.map((err, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--warning)]" />
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {q.followups && q.followups.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{c.follow}</p>
                  <ul className="mt-1 space-y-1 text-[var(--text-secondary)]">
                    {q.followups.map((fu, i) => (
                      <li key={i}>• {fu}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor={`note-${q.id}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {c.note}
            </label>
            <Textarea
              id={`note-${q.id}`}
              rows={2}
              value={questionNotes[q.id] ?? ""}
              onChange={(e) => setQuestionNote(q.id, e.target.value)}
              placeholder={c.notePh}
              className="rounded-[12px] bg-[var(--surface)] text-[13px]"
            />
          </div>
        </div>
      )}
    </li>
  );
}

export function QuestionsView() {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];
  const router = useRouter();
  const params = useSearchParams();
  const { authUser, profile, aiConfig, cvHistory } = useAppStore();
  const hasUrlTrack = Boolean(params.get("track") && TRACK_IDS.includes(params.get("track") as ITTrackId));

  const [query, setQuery] = useState("");
  const [track, setTrack] = useState<ITTrackId | "all">(() => {
    const p = params.get("track");
    return p && TRACK_IDS.includes(p as ITTrackId) ? (p as ITTrackId) : "all";
  });
  const [forYou, setForYou] = useState(true);
  const [level, setLevel] = useState<CareerLevel | "all">("all");
  const [kind, setKind] = useState<QuestionKind | "all">("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "github" | "curated" | "ai">("all");
  const [favOnly, setFavOnly] = useState(false);
  const [grouped, setGrouped] = useState(true);
  const [page, setPage] = useState(1);

  const [aiQuestions, setAiQuestions] = useState<BankQuestion[]>([]);
  const [liveGithub, setLiveGithub] = useState<BankQuestion[] | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    setAiQuestions(loadAiQuestions(authUser?.id));
  }, [authUser?.id]);

  // Automatically align default track to the user's personal profile track
  useEffect(() => {
    if (!hasUrlTrack && forYou) {
      setTrack(profile.targetTrack);
    }
  }, [profile.targetTrack, hasUrlTrack, forYou]);

  const allQuestions = useMemo(() => {
    const base = liveGithub
      ? [...QUESTION_BANK.filter((q) => !q.id.startsWith("gh-")), ...liveGithub]
      : QUESTION_BANK;
    return [...aiQuestions, ...base];
  }, [aiQuestions, liveGithub]);

  const countsByTrack = useMemo(() => {
    const counts: Record<string, number> = { all: allQuestions.length };
    for (const id of TRACK_IDS) counts[id] = 0;
    for (const q of allQuestions) counts[q.track] = (counts[q.track] ?? 0) + 1;
    return counts;
  }, [allQuestions]);

  const stats = useMemo(() => {
    const githubCount = allQuestions.filter((q) => Boolean(q.sourceRepo)).length;
    const mcqCount = allQuestions.filter((q) => q.kind === "mcq").length;
    const savedCount = allQuestions.filter((q) => profile.favoriteQuestions.includes(q.id)).length;
    return { total: allQuestions.length, githubCount, mcqCount, savedCount };
  }, [allQuestions, profile.favoriteQuestions]);

  const studyCv = useMemo(
    () => selectStudyCv(cvHistory, profile.targetTrack, profile.targetLevel),
    [cvHistory, profile.targetTrack, profile.targetLevel]
  );

  const personalSignals = useMemo(() => {
    const wrongSet = new Set(profile.wrongQuestions);
    const cvGaps = new Set((studyCv?.missingSkills ?? []).map((s) => s.toLowerCase()));
    const userSkills = new Set([...profile.skills, ...(studyCv?.detectedSkills ?? [])].map((s) => s.toLowerCase()));
    return { wrongSet, cvGaps, userSkills };
  }, [profile.wrongQuestions, profile.skills, studyCv]);

  const matchMeta = useMemo(() => {
    const tags = new Map<string, { score: number; reason: string | null }>();
    for (const q of allQuestions) {
      let score = 0;
      let reason: string | null = null;
      const textLow = `${q.question} ${q.topic ?? ""} ${q.tags.join(" ")}`.toLowerCase();

      if (personalSignals.wrongSet.has(q.id)) {
        score += 50;
        reason = lang === "vi" ? "Cần ôn lại" : "Review wrong";
      } else if (q.id.startsWith("ai-")) {
        score += 40;
        reason = lang === "vi" ? "AI tạo theo CV bạn" : "Tailored by AI";
      } else if ([...personalSignals.cvGaps].some((gap) => gap.length >= 2 && textLow.includes(gap))) {
        score += 32;
        reason = lang === "vi" ? "Bù lỗ hổng CV" : "CV gap match";
      } else if ([...personalSignals.userSkills].some((sk) => sk.length >= 2 && textLow.includes(sk))) {
        score += 20;
        reason = lang === "vi" ? "Khớp kỹ năng" : "Skill match";
      } else if (q.track === profile.targetTrack && q.level === profile.targetLevel) {
        score += 12;
        reason = lang === "vi" ? `Đúng cấp độ ${profile.targetLevel}` : `${profile.targetLevel} fit`;
      }

      if (q.track === profile.targetTrack) score += 10;
      if (q.level === profile.targetLevel) score += 8;
      tags.set(q.id, { score, reason });
    }
    return tags;
  }, [allQuestions, personalSignals, profile.targetTrack, profile.targetLevel, lang]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const list = allQuestions.filter((item) => {
      if (track !== "all" && item.track !== track) return false;
      if (level !== "all" && item.level !== level) return false;
      if (kind !== "all" && item.kind !== kind) return false;
      if (sourceFilter === "github" && !item.sourceRepo) return false;
      if (sourceFilter === "ai" && !item.id.startsWith("ai-")) return false;
      if (sourceFilter === "curated" && (item.sourceRepo || item.id.startsWith("ai-"))) return false;
      if (favOnly && !profile.favoriteQuestions.includes(item.id)) return false;
      if (qLower) {
        const hay = `${item.question} ${item.topic ?? ""} ${item.sourceRepo ?? ""} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
    if (forYou) {
      return [...list].sort((a, b) => (matchMeta.get(b.id)?.score ?? 0) - (matchMeta.get(a.id)?.score ?? 0));
    }
    return list;
  }, [allQuestions, track, level, kind, sourceFilter, favOnly, query, profile.favoriteQuestions, forYou, matchMeta]);

  useEffect(() => {
    setPage(1);
  }, [track, level, kind, sourceFilter, favOnly, query, grouped]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page]
  );

  const groupedTopics = useMemo(() => {
    const map = new Map<string, BankQuestion[]>();
    for (const q of paged) {
      const key = q.topic || (lang === "vi" ? "Kiến thức cốt lõi" : "Core Concepts");
      const list = map.get(key) ?? [];
      list.push(q);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [paged, lang]);

  const handleTrackPick = (tId: ITTrackId | "all") => {
    setTrack(tId);
    if (tId === "all") setForYou(false);
    if (tId === "all") router.replace("/questions", { scroll: false });
    else router.replace(`/questions?track=${tId}`, { scroll: false });
  };

  const resetFilters = () => {
    setQuery("");
    setForYou(false);
    setTrack("all");
    setLevel("all");
    setKind("all");
    setSourceFilter("all");
    setFavOnly(false);
    router.replace("/questions", { scroll: false });
  };

  const syncFromGitHub = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/v1/questions/github");
      const data = await res.json().catch(() => null) as {
        questions?: BankQuestion[];
        syncedRepos?: string[];
      } | null;
      if (!res.ok || !data?.questions?.length) {
        setSyncMsg(c.syncErr);
        return;
      }
      setLiveGithub(data.questions);
      setSyncMsg(c.syncDone(data.questions.length, data.syncedRepos?.length ?? 0));
    } catch {
      setSyncMsg(c.syncErr);
    } finally {
      setSyncing(false);
    }
  };

  const generateMore = async () => {
    if (generating) return;
    setGenerating(true);
    setGenError(null);
    const targetTrack: ITTrackId = track === "all" ? profile.targetTrack : track;
    const targetLevel: CareerLevel = level === "all" ? profile.targetLevel : level;
    const studyCv = selectStudyCv(cvHistory, targetTrack, targetLevel);
    try {
      const res = await fetch("/api/v1/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: targetTrack,
          level: targetLevel,
          kind: kind === "all" ? undefined : kind,
          count: 6,
          existing: allQuestions.filter((x) => x.track === targetTrack).slice(0, 12).map((x) => x.question),
          cv: studyContextFromCv(studyCv, targetLevel),
          aiConfig,
        }),
      });
      const data = await res.json().catch(() => null) as { questions?: BankQuestion[] } | null;
      if (!res.ok || !data?.questions?.length) {
        setGenError(c.genErr);
        return;
      }
      const next = [...data.questions, ...aiQuestions];
      setAiQuestions(next);
      saveAiQuestions(next, authUser?.id);
    } catch {
      setGenError(c.genErr);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title={c.title}
        description={c.desc}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={syncing}
              onClick={syncFromGitHub}
            >
              {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {syncing ? c.syncing : c.syncGithub}
            </Button>
            <Button
              size="sm"
              className="rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
              disabled={generating}
              onClick={generateMore}
            >
              {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {generating ? c.generating : c.gen}
            </Button>
          </div>
        }
      />

      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: c.statTotal, value: stats.total, icon: BookOpen, tone: "text-[var(--accent)]" },
          { label: c.statGithub, value: stats.githubCount, icon: Github, tone: "text-[var(--text)]" },
          { label: c.statMcq, value: stats.mcqCount, icon: Layers, tone: "text-[#10b981]" },
          { label: c.statSaved, value: stats.savedCount, icon: Star, tone: "text-[#f97316]" },
        ].map((item) => {
          const StatIcon = item.icon;
          return (
            <div key={item.label} className="surface-card flex items-center justify-between p-4">
              <div>
                <p className="text-[11.5px] font-medium text-[var(--muted)]">{item.label}</p>
                <p className={cn("mt-1 font-mono text-[24px] font-bold leading-none tabular-nums", item.tone)}>
                  {item.value}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--surface-subtle)]">
                <StatIcon className={cn("h-4 w-4", item.tone)} aria-hidden="true" />
              </span>
            </div>
          );
        })}
      </div>

      {/* Personalized Mode Banner */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 border-[var(--accent-border)] bg-[var(--accent-soft)]/50 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[var(--text)]">
            {forYou
              ? (lang === "vi"
                  ? `Đang xếp ưu tiên cho ${profile.name} · ${TRACK_META[profile.targetTrack].short[lang]} (${profile.targetLevel})`
                  : `Personalized priority for ${profile.name} · ${TRACK_META[profile.targetTrack].short[lang]} (${profile.targetLevel})`)
              : (lang === "vi"
                  ? "Đang xem toàn bộ kho câu hỏi chung"
                  : "Viewing full shared question bank")}
          </p>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {lang === "vi"
              ? "Xếp thứ tự theo hướng IT, cấp độ, kỹ năng CV còn thiếu, câu từng làm sai và câu AI tạo riêng cho bạn."
              : "Ranked by your target track, seniority, CV skill gaps, past mistakes, and personal AI-generated questions."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !forYou;
              setForYou(next);
              if (next) setTrack(profile.targetTrack);
              else setTrack("all");
            }}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer",
              forYou
                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
            )}
          >
            {forYou
              ? (lang === "vi" ? "Đề xuất riêng: BẬT" : "For You: ON")
              : (lang === "vi" ? "Bật đề xuất riêng" : "Enable For You")}
          </button>
        </div>
      </div>

      {/* Sync / Error feedback */}
      {syncMsg && (
        <p role="status" className="rounded-[12px] border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--success)]">
          {syncMsg}
        </p>
      )}
      {genError && (
        <p role="alert" className="rounded-[12px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-2.5 text-[13px] text-[var(--danger)]">
          {genError}
        </p>
      )}

      {/* Track Distribution Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleTrackPick("all")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all cursor-pointer",
            track === "all"
              ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
          )}
        >
          <span>{c.allTracks}</span>
          <span className={cn("rounded-full px-1.5 py-0.5 text-[11px] tabular-nums", track === "all" ? "bg-white/20 text-white" : "bg-[var(--surface-subtle)] text-[var(--muted)]")}>
            {countsByTrack.all}
          </span>
        </button>
        {TRACK_IDS.map((id) => {
          const m = TRACK_META[id];
          const Icon = m.icon;
          const active = track === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTrackPick(id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all cursor-pointer",
                active
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" style={{ color: active ? "#ffffff" : m.solid }} aria-hidden="true" />
              <span>{m.short[lang]}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-[11px] tabular-nums", active ? "bg-white/20 text-white" : "bg-[var(--surface-subtle)] text-[var(--muted)]")}>
                {countsByTrack[id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter & View Bar */}
      <div className="surface-card flex flex-wrap items-center gap-2.5 p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={c.search}
            aria-label={c.search}
            className="h-9 w-full rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)]/50 pl-9 pr-3.5 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
          />
        </div>

        <select value={level} onChange={(e) => setLevel(e.target.value as CareerLevel | "all")} aria-label={c.allLevels} className={selectCls}>
          <option value="all">{c.allLevels}</option>
          {LEVEL_IDS.map((l) => (
            <option key={l} value={l}>{LEVEL_META[l][lang]}</option>
          ))}
        </select>

        <select value={kind} onChange={(e) => setKind(e.target.value as QuestionKind | "all")} aria-label={c.allKinds} className={selectCls}>
          <option value="all">{c.allKinds}</option>
          {(Object.keys(c.kinds) as QuestionKind[]).map((k) => (
            <option key={k} value={k}>{c.kinds[k]}</option>
          ))}
        </select>

        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)} aria-label={c.allSources} className={selectCls}>
          <option value="all">{c.allSources}</option>
          <option value="github">{c.srcGithub}</option>
          <option value="curated">{c.srcCurated}</option>
          <option value="ai">{c.srcAi}</option>
        </select>

        <button
          type="button"
          aria-pressed={favOnly}
          onClick={() => setFavOnly(!favOnly)}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors cursor-pointer",
            favOnly
              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
              : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]"
          )}
        >
          <Star className={cn("h-3.5 w-3.5", favOnly && "fill-current")} aria-hidden="true" />
          {c.favOnly}
        </button>

        <div className="ml-auto flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => setGrouped(true)}
            title={c.groupByTopic}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium cursor-pointer",
              grouped ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--muted)]"
            )}
          >
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{c.groupByTopic}</span>
          </button>
          <button
            type="button"
            onClick={() => setGrouped(false)}
            title={c.flatList}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium cursor-pointer",
              !grouped ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--muted)]"
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{c.flatList}</span>
          </button>
        </div>
      </div>

      {/* Active result count + GitHub sources attribution */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[var(--muted)]">
        <span className="font-semibold text-[var(--text)]">{c.count(filtered.length)}</span>
        <span className="flex items-center gap-1.5">
          <Github className="h-3.5 w-3.5" aria-hidden="true" />
          {lang === "vi"
            ? `Lấy từ ${GITHUB_SNAPSHOT_META.repos.length} kho câu hỏi phỏng vấn trên GitHub`
            : `Open sources: ${GITHUB_SNAPSHOT_META.repos.length} top GitHub interview repos`}
        </span>
      </div>

      {/* Question List / Grouped by Topic */}
      {filtered.length === 0 ? (
        <EmptyState
          title={c.emptyT}
          description={c.emptyD}
          action={<Button variant="outline" className="rounded-full" onClick={resetFilters}>{c.reset}</Button>}
        />
      ) : grouped ? (
        <div className="space-y-6">
          {groupedTopics.map(([topicName, items]) => (
            <section key={topicName} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-bold tracking-tight text-[var(--text)]">{topicName}</h2>
                <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)] tabular-nums">
                  {items.length}
                </span>
              </div>
              <ul className="space-y-2.5">
                {items.map((q) => (
                  <QuestionCard key={q.id} q={q} c={c} lang={lang === "en" ? "en" : "vi"} matchTag={forYou ? matchMeta.get(q.id)?.reason : null} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className="space-y-2.5">
          {paged.map((q) => (
            <QuestionCard key={q.id} q={q} c={c} lang={lang === "en" ? "en" : "vi"} matchTag={forYou ? matchMeta.get(q.id)?.reason : null} />
          ))}
        </ul>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-[13px] text-[var(--muted)]">{c.pageOf(page, totalPages)}</p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              {c.prev}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {c.next}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
