"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, FileSearch, Mic, Sparkles } from "lucide-react";
import { TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { BrandMark, ScoreRing } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/core/i18n";

const COPY = {
  vi: {
    nav: ["Phỏng vấn", "Chấm CV", "Vào app"],
    eyebrow: "Phỏng vấn thử bằng AI cho dân IT",
    title: "Luyện phỏng vấn IT với người phỏng vấn AI biết CV của bạn",
    sub: "Nói chuyện trực tiếp, nhận báo cáo chỉ ra chính xác câu nào cần sửa.",
    cta: ["Bắt đầu phỏng vấn thử", "Chấm CV"],
    facts: ["6 hướng IT", "Intern đến Senior", "Tiếng Việt và English"],
    room: { q: "Câu 2/5", who: "Minh Anh · Backend Junior", ask: "Bảng orders có 20 triệu bản ghi và query mất 3 giây. Bạn tối ưu thế nào?" },
    floatCv: "Điểm ATS",
    floatAns: "Câu trả lời",
    floatAnsNote: "Thiếu số liệu đo lường",
    sample: "Dữ liệu minh họa",
    stripTitle: "Cho mọi hướng trong ngành IT",
    rows: [
      { tag: "Phỏng vấn", t: "Như một buổi phỏng vấn thật", d: "Người phỏng vấn nghe câu trả lời của bạn rồi hỏi tiếp đúng chỗ còn thiếu. Điểm không hiện trong lúc phỏng vấn, giống ngoài đời.", points: ["Nói hoặc gõ chữ", "Hỏi sâu dựa trên câu vừa trả lời", "Tự lưu, mở lại được nếu bị gián đoạn"] },
      { tag: "Chấm CV", t: "Điểm đi kèm bằng chứng", d: "Mỗi tiêu chí có câu trích nguyên văn từ CV của bạn. Chỗ nào thiếu số liệu, hệ thống chỉ rõ và gợi ý viết lại.", points: ["Chuẩn ATS và so khớp JD", "Gợi ý viết lại từng dòng", "So sánh các lần chấm"] },
      { tag: "Báo cáo", t: "Biết chính xác cần luyện gì", d: "Cuối buổi bạn nhận điểm theo tiêu chí, nhận xét từng câu và cách trả lời tốt hơn.", points: ["Điểm theo 5 tiêu chí", "Cách trả lời mẫu cho từng câu", "Theo dõi tiến bộ qua các buổi"] },
    ],
    stepsTitle: "Ba bước",
    steps: ["Chọn hướng và cấp độ", "Phỏng vấn trong 10 phút", "Xem báo cáo và luyện tiếp"],
    tracks: "Chọn hướng của bạn",
    endTitle: "Sẵn sàng thử một buổi?",
    endSub: "Không cần đăng ký. Dữ liệu nằm trên máy bạn.",
    endCta: "Vào phòng phỏng vấn",
    youSaid: "Bạn",
    ai: "Minh Anh",
    youLine: "Em thêm composite index trên user_id và created_at.",
    aiLine: "Tốt. Vì sao thứ tự cột trong index này lại quan trọng?",
    cvLine: "Responsible for fixing bugs and helping the team.",
    cvNote: "Chưa có số liệu: tiêu chí Tác động giữ ở mức 1/4.",
    crit: ["Định dạng", "Từ khóa", "Tác động", "Chiều sâu"],
    rep: ["Chính xác kỹ thuật", "Chiều sâu", "Giao tiếp"],
    next: "Nên làm tiếp",
    nextLines: ["Ôn keyset pagination", "Làm 3 câu về transaction"],
  },
  en: {
    nav: ["Interview", "CV check", "Open app"],
    eyebrow: "AI mock interviews for IT roles",
    title: "Practice IT interviews with an AI interviewer who has read your CV",
    sub: "Talk it out live, then get a report showing exactly which answer to fix.",
    cta: ["Start a mock interview", "Check my CV"],
    facts: ["6 IT tracks", "Intern to Senior", "Vietnamese and English"],
    room: { q: "Question 2 of 5", who: "Minh Anh · Backend Junior", ask: "The orders table has 20M rows and a query takes 3 seconds. How do you speed it up?" },
    floatCv: "ATS score",
    floatAns: "Answer",
    floatAnsNote: "Missing measurable results",
    sample: "Sample data",
    stripTitle: "For every track in IT",
    rows: [
      { tag: "Interview", t: "Like a real interview", d: "The interviewer listens to your answer and follows up on what is missing. Scores stay hidden during the session, just like in real life.", points: ["Speak or type", "Follow-ups based on your last answer", "Autosaved, resumable if interrupted"] },
      { tag: "CV check", t: "Scores with evidence", d: "Every criterion comes with a quote from your own CV. Where numbers are missing, it says so and suggests a rewrite.", points: ["ATS format and JD match", "Line-by-line rewrite tips", "Compare your checks"] },
      { tag: "Report", t: "Know exactly what to practise", d: "At the end you get scores per criterion, feedback on each answer and a stronger way to say it.", points: ["Score on 5 criteria", "Model answer for each question", "Track progress across sessions"] },
    ],
    stepsTitle: "Three steps",
    steps: ["Pick a track and level", "Interview for 10 minutes", "Read the report and practise"],
    tracks: "Pick your track",
    endTitle: "Ready to try a session?",
    endSub: "No sign-up. Your data stays on your device.",
    endCta: "Enter the interview room",
    youSaid: "You",
    ai: "Minh Anh",
    youLine: "I add a composite index on user_id and created_at.",
    aiLine: "Good. Why does the column order in that index matter?",
    cvLine: "Responsible for fixing bugs and helping the team.",
    cvNote: "No numbers: the Impact criterion is capped at 1/4.",
    crit: ["Format", "Keywords", "Impact", "Depth"],
    rep: ["Technical accuracy", "Depth", "Communication"],
    next: "Next steps",
    nextLines: ["Review keyset pagination", "Do 3 transaction questions"],
  },
} as const;

type Copy = (typeof COPY)["vi"] | (typeof COPY)["en"];

function TopBar({ c }: { c: Copy }) {
  const { lang, setLang, t } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="IntervAI">
          <BrandMark className="h-7 w-7" />
          <span className="text-[16px] font-semibold tracking-tight">IntervAI</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[14px] text-[var(--text-secondary)] sm:flex">
          <Link href="/interview" className="hover:text-[var(--text)]">{c.nav[0]}</Link>
          <Link href="/cv-analyzer" className="hover:text-[var(--text)]">{c.nav[1]}</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="w-9 px-0 font-mono text-[12px]" aria-label={`${t("shell.language")}: ${lang === "vi" ? "English" : "Tiếng Việt"}`} onClick={() => setLang(lang === "vi" ? "en" : "vi")}>
            {lang.toUpperCase()}
          </Button>
          <ThemeToggle />
          <Button asChild size="sm">
            <Link href="/dashboard">{c.nav[2]}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

/** Flat vector interviewer: shoulders, head and a headset in the accent colour. */
function InterviewerArt() {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label="AI interviewer">
      <defs>
        <linearGradient id="iv-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.95" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill="var(--accent-soft)" />
      <path d="M26 190c4-38 36-58 74-58s70 20 74 58a96 96 0 0 1-148 0Z" fill="url(#iv-body)" />
      <path d="M84 128h32v18a16 16 0 0 1-32 0v-18Z" fill="#f2c9b0" />
      <ellipse cx="100" cy="92" rx="30" ry="34" fill="#f7d7c2" />
      <path d="M70 90c-2-26 16-40 34-38 20 2 28 18 26 38-8-12-18-18-30-18-12 0-22 6-30 18Z" fill="#2a2420" />
      <circle cx="89" cy="96" r="2.6" fill="#2a2420" />
      <circle cx="111" cy="96" r="2.6" fill="#2a2420" />
      <path d="M92 110c5 4 11 4 16 0" stroke="#b5574a" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M68 96a32 32 0 0 1 64 0" stroke="var(--text)" strokeWidth="4" fill="none" strokeLinecap="round" />
      <rect x="62" y="92" width="9" height="20" rx="4" fill="var(--text)" />
      <rect x="129" y="92" width="9" height="20" rx="4" fill="var(--text)" />
      <path d="M71 112c2 14 12 20 24 20" stroke="var(--text)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="97" cy="132" r="4" fill="var(--text)" />
    </svg>
  );
}

function Wave({ n = 18 }: { n?: number }) {
  return (
    <div className="flex h-8 items-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <span key={i} className="anim-wave h-full w-1 rounded-full bg-[var(--accent)]" style={{ animationDelay: `${(i % 9) * 0.12}s`, opacity: 0.5 + ((i * 7) % 5) / 10 }} />
      ))}
    </div>
  );
}

function Sample({ c }: { c: Copy }) {
  return <span className="rounded-full border border-[var(--border-strong)] px-2 py-0.5 text-[11px] text-[var(--muted)]">{c.sample}</span>;
}

function HeroStage({ c }: { c: Copy }) {
  return (
    <div className="relative mx-auto w-full max-w-[540px] pb-8 pt-6">
      <div className="rounded-[var(--r-lg)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-[0_30px_80px_-30px_color-mix(in_srgb,var(--accent)_45%,transparent)]" aria-hidden="true">
        <div className="flex items-center justify-between px-1 pb-3 text-[12px]">
          <span className="flex items-center gap-2 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 font-mono">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] motion-reduce:animate-none" /> REC 01:15
          </span>
          <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">{c.room.q}</span>
        </div>
        <div className="flex flex-col items-center gap-4 rounded-[var(--r-md)] bg-[var(--bg)] px-6 pb-6 pt-8 text-center">
          <div className="h-36 w-36 overflow-hidden rounded-full ring-4 ring-[var(--accent-border)]">
            <InterviewerArt />
          </div>
          <p className="max-w-sm text-[17px] font-medium leading-snug">&ldquo;{c.room.ask}&rdquo;</p>
          <Wave />
          <span className="text-[12px] text-[var(--muted)]">{c.room.who}</span>
        </div>
      </div>

      <div className="anim-float absolute -left-3 top-0 hidden w-40 rounded-[var(--r-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 sm:block md:-left-8" aria-hidden="true">
        <div className="flex items-center gap-3">
          <ScoreRing score={62} size={56} strokeWidth={6} label="" />
          <div>
            <p className="text-[12px] font-semibold">{c.floatCv}</p>
            <p className="text-[11px] text-[var(--muted)]">CV_NguyenVanA</p>
          </div>
        </div>
      </div>

      <div className="anim-float-slow absolute -right-2 bottom-0 hidden w-52 rounded-[var(--r-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 sm:block md:-right-8" aria-hidden="true">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-semibold">{c.floatAns}</span>
          <span className="font-mono font-semibold text-[var(--warning)]">6/10</span>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--warning)]" /> {c.floatAnsNote}
        </p>
      </div>
    </div>
  );
}

function Frame({ children, c }: { children: React.ReactNode; c: Copy }) {
  return (
    <div className="rounded-[var(--r-lg)] border border-[var(--border-strong)] bg-[var(--surface)] p-5" role="img" aria-label={c.sample}>
      <div className="mb-4 flex justify-end"><Sample c={c} /></div>
      {children}
    </div>
  );
}

function VisualInterview({ c }: { c: Copy }) {
  return (
    <Frame c={c}>
      <div className="space-y-3 text-[14px]">
        <div className="flex items-end gap-2.5">
          <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full"><InterviewerArt /></span>
          <p className="rounded-[var(--r-md)] rounded-bl-none bg-[var(--surface-subtle)] px-3.5 py-2.5">{c.room.ask}</p>
        </div>
        <div className="flex justify-end">
          <p className="max-w-[85%] rounded-[var(--r-md)] rounded-br-none bg-[var(--accent)] px-3.5 py-2.5 text-[var(--on-accent)]">{c.youLine}</p>
        </div>
        <div className="flex items-end gap-2.5">
          <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full"><InterviewerArt /></span>
          <p className="rounded-[var(--r-md)] rounded-bl-none bg-[var(--surface-subtle)] px-3.5 py-2.5">{c.aiLine}</p>
        </div>
        <div className="flex items-center gap-3 pt-1"><Mic className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" /><Wave n={28} /></div>
      </div>
    </Frame>
  );
}

function VisualCv({ c }: { c: Copy }) {
  const scores = [3, 2, 1, 2];
  return (
    <Frame c={c}>
      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="mx-auto"><ScoreRing score={62} size={104} strokeWidth={8} /></div>
        <ul className="space-y-2.5">
          {c.crit.map((k, i) => (
            <li key={k} className="grid grid-cols-[80px_1fr_28px] items-center gap-3 text-[13px]">
              <span className="text-[var(--text-secondary)]">{k}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]"><span className="block h-full rounded-full" style={{ width: `${scores[i] * 25}%`, background: scores[i] >= 3 ? "var(--success)" : scores[i] === 2 ? "var(--warning)" : "var(--danger)" }} /></span>
              <span className="text-right font-mono">{scores[i]}/4</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-5 rounded-[var(--r-sm)] bg-[var(--highlight)] px-3 py-2 font-mono text-[13px] text-[var(--highlight-ink)]">{c.cvLine}</p>
      <p className="mt-2 text-[13px] text-[var(--text-secondary)]">{c.cvNote}</p>
    </Frame>
  );
}

function VisualReport({ c }: { c: Copy }) {
  const v = [72, 55, 68];
  return (
    <Frame c={c}>
      <div className="flex items-center gap-5">
        <ScoreRing score={68} size={88} strokeWidth={7} />
        <ul className="flex-1 space-y-2.5">
          {c.rep.map((k, i) => (
            <li key={k} className="text-[13px]">
              <div className="flex justify-between"><span className="text-[var(--text-secondary)]">{k}</span><span className="font-mono">{v[i]}</span></div>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]"><span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${v[i]}%` }} /></span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-5 border-t border-[var(--border)] pt-4">
        <p className="text-[12px] font-semibold uppercase text-[var(--muted)]">{c.next}</p>
        <ul className="mt-2 space-y-1.5 text-[14px]">
          {c.nextLines.map((x) => (
            <li key={x} className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />{x}</li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

export function LandingView() {
  const { lang } = useI18n();
  const c: Copy = COPY[lang === "en" ? "en" : "vi"];
  const visuals = [VisualInterview, VisualCv, VisualReport];
  const rowIcons = [Mic, FileSearch, Sparkles];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]">
      <TopBar c={c} />
      <main>
        {/* hero banner */}
        <section className="relative isolate overflow-hidden border-b border-[var(--border)]">
          <div className="hero-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-24 -top-24 -z-10 h-[520px] w-[520px] rounded-full opacity-60 blur-3xl" style={{ background: "radial-gradient(closest-side, color-mix(in srgb, var(--accent) 35%, transparent), transparent)" }} aria-hidden="true" />
          <div className="mx-auto grid max-w-[1180px] items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_540px] lg:py-24">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-[13px] font-semibold text-[var(--accent)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" /> {c.eyebrow}
              </p>
              <h1 className="mt-5 text-[38px] font-semibold leading-[1.08] tracking-tight sm:text-[54px]">{c.title}</h1>
              <p className="mt-5 max-w-lg text-[18px] leading-relaxed text-[var(--text-secondary)]">{c.sub}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-12 px-6 text-[15px]">
                  <Link href="/interview"><Mic aria-hidden="true" />{c.cta[0]}</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 px-6 text-[15px]">
                  <Link href="/cv-analyzer">{c.cta[1]}</Link>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-[var(--muted)]">
                {c.facts.map((f) => (
                  <li key={f} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />{f}</li>
                ))}
              </ul>
            </div>
            <HeroStage c={c} />
          </div>
        </section>

        {/* tracks strip */}
        <section className="border-b border-[var(--border)] py-6" aria-label={c.stripTitle}>
          <div className="relative overflow-hidden">
            <div className="anim-marquee flex w-max gap-10 whitespace-nowrap px-6" aria-hidden="true">
              {[...TRACK_IDS, ...TRACK_IDS, ...TRACK_IDS, ...TRACK_IDS].map((id, i) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                return (
                  <span key={i} className="flex items-center gap-2.5 text-[15px] text-[var(--text-secondary)]">
                    <Icon strokeWidth={1.75} className="h-5 w-5" style={{ color: m.solid }} />
                    {m.label[lang]}
                  </span>
                );
              })}
            </div>
            <ul className="sr-only">{TRACK_IDS.map((id) => <li key={id}>{TRACK_META[id].label[lang]}</li>)}</ul>
          </div>
        </section>

        {/* feature rows */}
        {c.rows.map((r, i) => {
          const Visual = visuals[i];
          const Icon = rowIcons[i];
          return (
            <section key={r.t} className="border-b border-[var(--border)]">
              <div className={`mx-auto grid max-w-[1180px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
                <div>
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--accent)]">
                    <Icon className="h-4 w-4" aria-hidden="true" /> {r.tag}
                  </span>
                  <h2 className="mt-3 text-[30px] font-semibold leading-tight tracking-tight sm:text-[36px]">{r.t}</h2>
                  <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[var(--text-secondary)]">{r.d}</p>
                  <ul className="mt-6 space-y-2.5">
                    {r.points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-[15px]">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-soft)]"><Check className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" /></span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <Visual c={c} />
              </div>
            </section>
          );
        })}

        {/* steps */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1180px] px-4 py-20 sm:px-6">
            <h2 className="text-[30px] font-semibold tracking-tight">{c.stepsTitle}</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {c.steps.map((s, i) => (
                <li key={s} className="relative border-t border-[var(--border-strong)] pt-5">
                  <span className="font-mono text-[44px] font-semibold leading-none text-[var(--accent)]">0{i + 1}</span>
                  <p className="mt-3 text-[18px] font-medium">{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* tracks */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1180px] px-4 py-20 sm:px-6">
            <h2 className="text-[30px] font-semibold tracking-tight">{c.tracks}</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TRACK_IDS.map((id) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                return (
                  <li key={id}>
                    <Link href={`/questions?track=${id}`} className="group flex items-center justify-between gap-3 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
                      <span className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-[var(--r-md)] bg-[var(--surface-subtle)]"><Icon strokeWidth={1.75} className="h-5 w-5" style={{ color: m.solid }} aria-hidden="true" /></span>
                        <span className="text-[16px] font-medium">{m.label[lang]}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 text-[var(--muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent)]" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* closing banner */}
        <section className="px-4 py-20 sm:px-6">
          <div className="relative isolate mx-auto max-w-[1180px] overflow-hidden rounded-[var(--r-lg)] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-6 py-16 text-center">
            <div className="hero-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
            <h2 className="text-[32px] font-semibold tracking-tight sm:text-[40px]">{c.endTitle}</h2>
            <p className="mt-3 text-[16px] text-[var(--text-secondary)]">{c.endSub}</p>
            <Button asChild size="lg" className="mt-8 h-12 px-7 text-[15px]">
              <Link href="/interview">{c.endCta}<ArrowRight aria-hidden="true" /></Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1180px] items-center gap-2 px-4 py-6 text-[13px] text-[var(--muted)] sm:px-6">
          <BrandMark className="h-4 w-4" /> IntervAI
        </div>
      </footer>
    </div>
  );
}
