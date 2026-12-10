"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Loader2, Search, Sparkles, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { LEVEL_IDS, LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { QUESTION_BANK } from "@/data/questions";
import { cn } from "@/lib/utils";
import type { BankQuestion, CareerLevel, ITTrackId, QuestionKind } from "@/types";

const COPY = {
  vi: {
    title: "Ngân hàng câu hỏi",
    desc: "Lọc theo hướng, cấp độ, loại câu hỏi; đánh dấu và ghi chú để ôn lại.",
    search: "Tìm câu hỏi hoặc thẻ",
    allTracks: "Tất cả hướng",
    allLevels: "Mọi cấp độ",
    allKinds: "Mọi loại",
    kinds: { mcq: "Trắc nghiệm", technical: "Kỹ thuật", scenario: "Tình huống", behavioral: "Hành vi" } as Record<QuestionKind, string>,
    favOnly: "Chỉ câu đã đánh dấu",
    count: (n: number) => `${n} câu`,
    emptyT: "Không có câu hỏi phù hợp",
    emptyD: "Thử bỏ bớt bộ lọc.",
    reset: "Xóa bộ lọc",
    show: "Hiện đáp án",
    hide: "Ẩn đáp án",
    sample: "Câu trả lời mẫu",
    explain: "Giải thích",
    points: "Ý chính cần có",
    mistakes: "Lỗi hay gặp",
    follow: "Câu hỏi đào sâu",
    note: "Ghi chú của bạn",
    notePh: "Viết câu trả lời của riêng bạn hoặc điều cần nhớ…",
    fav: "Đánh dấu",
    unfav: "Bỏ đánh dấu",
    correct: "Đúng",
    wrong: "Chưa đúng",
    gen: "Tạo thêm bằng AI",
    generating: "Đang soạn…",
    genErr: "Chưa tạo được câu hỏi. Thử lại sau ít phút.",
    aiTag: "AI",
  },
  en: {
    title: "Question bank",
    desc: "Filter by track, level and type; bookmark and add notes to revise later.",
    search: "Search questions or tags",
    allTracks: "All tracks",
    allLevels: "All levels",
    allKinds: "All types",
    kinds: { mcq: "Multiple choice", technical: "Technical", scenario: "Scenario", behavioral: "Behavioral" } as Record<QuestionKind, string>,
    favOnly: "Bookmarked only",
    count: (n: number) => `${n} questions`,
    emptyT: "No matching questions",
    emptyD: "Try removing some filters.",
    reset: "Clear filters",
    show: "Show answer",
    hide: "Hide answer",
    sample: "Sample answer",
    explain: "Explanation",
    points: "Key points",
    mistakes: "Common mistakes",
    follow: "Follow-up questions",
    note: "Your notes",
    notePh: "Write your own answer or what to remember…",
    fav: "Bookmark",
    unfav: "Remove bookmark",
    correct: "Correct",
    wrong: "Not quite",
    gen: "Generate more with AI",
    generating: "Writing…",
    genErr: "Could not generate questions. Try again shortly.",
    aiTag: "AI",
  },
} as const;

const AI_Q_KEY = "intervai_ai_questions_v1";
const loadAiQuestions = (): BankQuestion[] => {
  try {
    const v = JSON.parse(localStorage.getItem(AI_Q_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

const selectCls = "h-9 rounded-[var(--r-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text)]";

function QuestionCard({ q, c, lang }: { q: BankQuestion; c: (typeof COPY)["vi"] | (typeof COPY)["en"]; lang: "vi" | "en" }) {
  const { profile, toggleFavoriteQuestion, questionNotes, setQuestionNote } = useAppStore();
  const [open, setOpen] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const fav = profile.favoriteQuestions.includes(q.id);
  const m = TRACK_META[q.track];
  const Icon = m.icon;

  return (
    <li className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex items-start gap-3 p-4">
        <button type="button" className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0" style={{ color: m.solid }} aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[15px] font-medium leading-snug">{q.question}</span>
            <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
              <span>{LEVEL_META[q.level][lang]}</span>
              <span aria-hidden="true">·</span>
              <span>{c.kinds[q.kind]}</span>
              {q.id.startsWith("ai-") && <span className="rounded-full border border-[var(--accent)] px-2 py-0.5 text-[var(--accent)]">{c.aiTag}</span>}
              {q.tags.slice(0, 3).map((t) => (
                <span key={t} className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5">{t}</span>
              ))}
            </span>
          </span>
        </button>
        <Button size="icon-sm" variant="ghost" aria-label={fav ? c.unfav : c.fav} aria-pressed={fav} onClick={() => toggleFavoriteQuestion(q.id)}>
          <Star className={cn(fav && "fill-[var(--accent)] text-[var(--accent)]")} aria-hidden="true" />
        </Button>
      </div>

      {open && (
        <div className="space-y-4 border-t border-[var(--border)] p-4 text-[14px]">
          {q.kind === "mcq" && q.options && (
            <ul className="space-y-2">
              {q.options.map((o, i) => {
                const done = picked !== null;
                const right = i === q.correctOptionIndex;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={done}
                      onClick={() => setPicked(i)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-[var(--r-sm)] border px-3 py-2 text-left",
                        !done && "border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]",
                        done && right && "border-[var(--success)] text-[var(--success)]",
                        done && !right && picked === i && "border-[var(--danger)] text-[var(--danger)]",
                        done && !right && picked !== i && "border-[var(--border)] text-[var(--muted)]"
                      )}
                    >
                      {o}
                      {done && right && <Check className="h-4 w-4" aria-label={c.correct} />}
                      {done && !right && picked === i && <X className="h-4 w-4" aria-label={c.wrong} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <Button size="sm" variant="outline" onClick={() => setReveal(!reveal)}>
            {reveal ? c.hide : c.show}
          </Button>

          {reveal && (
            <div className="space-y-4 text-[var(--text-secondary)]">
              <Info title={c.sample}><p className="whitespace-pre-wrap">{q.sampleAnswer}</p></Info>
              {q.explanation && <Info title={c.explain}><p>{q.explanation}</p></Info>}
              {q.keyPoints.length > 0 && <Info title={c.points}><Bullets items={q.keyPoints} /></Info>}
              {q.commonMistakes && q.commonMistakes.length > 0 && <Info title={c.mistakes}><Bullets items={q.commonMistakes} /></Info>}
              {q.followups && q.followups.length > 0 && <Info title={c.follow}><Bullets items={q.followups} /></Info>}
            </div>
          )}

          <div>
            <label htmlFor={`note-${q.id}`} className="mb-1 block text-[12px] font-semibold uppercase text-[var(--muted)]">{c.note}</label>
            <Textarea id={`note-${q.id}`} rows={3} value={questionNotes[q.id] ?? ""} onChange={(e) => setQuestionNote(q.id, e.target.value)} placeholder={c.notePh} />
          </div>
        </div>
      )}
    </li>
  );
}

function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[12px] font-semibold uppercase text-[var(--muted)]">{title}</p>
      {children}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          {x}
        </li>
      ))}
    </ul>
  );
}

export function QuestionsView() {
  const { lang } = useI18n();
  const l = lang === "en" ? "en" : "vi";
  const c = COPY[l];
  const router = useRouter();
  const params = useSearchParams();
  const { profile, aiConfig } = useAppStore();
  const [aiQs, setAiQs] = useState<BankQuestion[]>([]);
  const [gen, setGen] = useState<"idle" | "loading" | "error">("idle");
  useEffect(() => setAiQs(loadAiQuestions()), []);

  const trackParam = params.get("track") as ITTrackId | null;
  const track: ITTrackId | "all" = trackParam && TRACK_IDS.includes(trackParam) ? trackParam : "all";
  const [level, setLevel] = useState<CareerLevel | "all">("all");
  const [kind, setKind] = useState<QuestionKind | "all">("all");
  const [search, setSearch] = useState("");
  const [favOnly, setFavOnly] = useState(false);

  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    return [...aiQs, ...QUESTION_BANK].filter(
      (q) =>
        (track === "all" || q.track === track) &&
        (level === "all" || q.level === level) &&
        (kind === "all" || q.kind === kind) &&
        (!favOnly || profile.favoriteQuestions.includes(q.id)) &&
        (!s || q.question.toLowerCase().includes(s) || q.tags.some((t) => t.toLowerCase().includes(s)))
    );
  }, [aiQs, track, level, kind, search, favOnly, profile.favoriteQuestions]);

  const generate = async () => {
    setGen("loading");
    const t: ITTrackId = track === "all" ? profile.targetTrack : track;
    const lv: CareerLevel = level === "all" ? profile.targetLevel : level;
    try {
      const res = await fetch("/api/v1/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: t,
          level: lv,
          kind: kind === "all" ? undefined : kind,
          count: 6,
          existing: [...aiQs, ...QUESTION_BANK].filter((q) => q.track === t).map((q) => q.question),
          aiConfig,
        }),
      });
      const j = await res.json();
      if (!res.ok || !Array.isArray(j.questions)) throw new Error("gen");
      const seen = new Set(aiQs.map((q) => q.question.toLowerCase()));
      const fresh = (j.questions as BankQuestion[]).filter((q) => !seen.has(q.question.toLowerCase()));
      const next = [...fresh, ...aiQs].slice(0, 200);
      localStorage.setItem(AI_Q_KEY, JSON.stringify(next));
      setAiQs(next);
      setGen("idle");
    } catch {
      setGen("error");
    }
  };

  const setTrack = (v: string) => router.replace(v === "all" ? "/questions" : `/questions?track=${v}`);
  const reset = () => {
    setLevel("all");
    setKind("all");
    setSearch("");
    setFavOnly(false);
    setTrack("all");
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={c.title} description={c.desc} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={c.search}
            aria-label={c.search}
            className={cn(selectCls, "w-full pl-9")}
          />
        </div>
        <select value={track} onChange={(e) => setTrack(e.target.value)} aria-label={c.allTracks} className={selectCls}>
          <option value="all">{c.allTracks}</option>
          {TRACK_IDS.map((id) => (
            <option key={id} value={id}>{TRACK_META[id].label[l]}</option>
          ))}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value as CareerLevel | "all")} aria-label={c.allLevels} className={selectCls}>
          <option value="all">{c.allLevels}</option>
          {LEVEL_IDS.map((id) => (
            <option key={id} value={id}>{LEVEL_META[id][l]}</option>
          ))}
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value as QuestionKind | "all")} aria-label={c.allKinds} className={selectCls}>
          <option value="all">{c.allKinds}</option>
          {(Object.keys(c.kinds) as QuestionKind[]).map((k) => (
            <option key={k} value={k}>{c.kinds[k]}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
          <input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          {c.favOnly}
        </label>
        <Button size="sm" onClick={generate} disabled={gen === "loading"}>
          {gen === "loading" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          {gen === "loading" ? c.generating : c.gen}
        </Button>
      </div>
      {gen === "error" && <p role="alert" className="mb-3 text-[13px] text-[var(--danger)]">{c.genErr}</p>}
      <p className="mb-3 text-[13px] text-[var(--muted)]" aria-live="polite">{c.count(list.length)}</p>

      {list.length === 0 ? (
        <EmptyState title={c.emptyT} description={c.emptyD} action={<Button variant="outline" onClick={reset}>{c.reset}</Button>} />
      ) : (
        <ul className="space-y-3">
          {list.map((q) => (
            <QuestionCard key={q.id} q={q} c={c} lang={l} />
          ))}
        </ul>
      )}
    </div>
  );
}
