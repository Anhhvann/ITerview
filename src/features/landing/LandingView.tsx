"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, FileSearch, Mic, Sparkles } from "lucide-react";
import { TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { BrandMark } from "@/components/ui/primitives";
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
    room: { q: "Câu 2/5", who: "Backend · Junior", ask: "Bảng orders có 20 triệu bản ghi và query mất 3 giây. Bạn tối ưu thế nào?", rec: "Đang nghe" },
    featuresTitle: "Mọi thứ cho buổi phỏng vấn tiếp theo",
    features: [
      { icon: "mic", t: "Phỏng vấn bằng giọng nói", d: "Hỏi tiếp dựa trên câu bạn vừa trả lời." },
      { icon: "cv", t: "Chấm CV chuẩn ATS", d: "Điểm kèm câu trích nguyên văn từ CV." },
      { icon: "spark", t: "Báo cáo cuối buổi", d: "Điểm theo tiêu chí và việc nên luyện tiếp." },
    ],
    tracks: "Chọn hướng của bạn",
    endTitle: "Sẵn sàng thử một buổi?",
    endCta: "Vào phòng phỏng vấn",
  },
  en: {
    nav: ["Interview", "CV check", "Open app"],
    eyebrow: "AI mock interviews for IT roles",
    title: "Practice IT interviews with an AI interviewer who has read your CV",
    sub: "Talk it out live, then get a report showing exactly which answer to fix.",
    cta: ["Start a mock interview", "Check my CV"],
    facts: ["6 IT tracks", "Intern to Senior", "Vietnamese and English"],
    room: { q: "Question 2 of 5", who: "Backend · Junior", ask: "The orders table has 20M rows and a query takes 3 seconds. How do you speed it up?", rec: "Listening" },
    featuresTitle: "Everything for your next interview",
    features: [
      { icon: "mic", t: "Voice interview", d: "Follow-ups based on what you just said." },
      { icon: "cv", t: "ATS-style CV check", d: "Scores backed by quotes from your CV." },
      { icon: "spark", t: "End-of-session report", d: "Scores per criterion and what to practise next." },
    ],
    tracks: "Pick your track",
    endTitle: "Ready to try a session?",
    endCta: "Enter the interview room",
  },
} as const;

const ICONS = { mic: Mic, cv: FileSearch, spark: Sparkles };

function TopBar({ c }: { c: (typeof COPY)["vi"] | (typeof COPY)["en"] }) {
  const { lang, setLang, t } = useI18n();
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="IntervAI">
          <BrandMark className="h-7 w-7" />
          <span className="text-[16px] font-semibold tracking-tight">IntervAI</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[14px] text-[var(--text-secondary)] sm:flex">
          <Link href="/interview" className="hover:text-[var(--text)]">{c.nav[0]}</Link>
          <Link href="/cv-analyzer" className="hover:text-[var(--text)]">{c.nav[1]}</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-9 px-0 font-mono text-[12px]"
            aria-label={`${t("shell.language")}: ${lang === "vi" ? "English" : "Tiếng Việt"}`}
            onClick={() => setLang(lang === "vi" ? "en" : "vi")}
          >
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

/** A faithful, static picture of the real interview room. */
function RoomMock({ c }: { c: (typeof COPY)["vi"] | (typeof COPY)["en"] }) {
  const bars = [30, 60, 40, 80, 55, 90, 45, 70, 35, 65, 50, 75, 40, 60, 30, 55];
  return (
    <div className="rounded-[var(--r-lg)] border border-[var(--border-strong)] bg-[var(--surface)] p-3" aria-hidden="true">
      <div className="flex items-center justify-between px-1 pb-3 text-[12px]">
        <span className="flex items-center gap-2 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-[var(--text)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] motion-reduce:animate-none" /> REC 01:15
        </span>
        <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">{c.room.q}</span>
      </div>
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-5 rounded-[var(--r-md)] bg-[var(--bg)] px-6 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[22px] font-bold text-[var(--accent)]">MA</span>
        <p className="max-w-sm text-[17px] font-medium leading-snug text-[var(--text)]">&ldquo;{c.room.ask}&rdquo;</p>
        <div className="flex h-8 items-center gap-[3px]">
          {bars.map((h, i) => (
            <span key={i} className="w-1 rounded-full bg-[var(--accent)]" style={{ height: `${h}%`, opacity: 0.35 + (h / 100) * 0.65 }} />
          ))}
        </div>
        <span className="text-[12px] text-[var(--muted)]">{c.room.who} · {c.room.rec}</span>
      </div>
    </div>
  );
}

export function LandingView() {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <TopBar c={c} />
      <main>
        <section className="mx-auto grid max-w-[1120px] items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <p className="text-[13px] font-semibold text-[var(--accent)]">{c.eyebrow}</p>
            <h1 className="mt-3 text-[34px] font-semibold leading-[1.12] tracking-tight sm:text-[46px]">{c.title}</h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[var(--text-secondary)]">{c.sub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-6 text-[15px]">
                <Link href="/interview">{c.cta[0]}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-[15px]">
                <Link href="/cv-analyzer">{c.cta[1]}</Link>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[var(--muted)]">
              {c.facts.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <RoomMock c={c} />
        </section>

        <section className="border-t border-[var(--border)]">
          <div className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6">
            <h2 className="text-[26px] font-semibold tracking-tight">{c.featuresTitle}</h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {c.features.map((f) => {
                const Icon = ICONS[f.icon as keyof typeof ICONS];
                return (
                  <li key={f.t} className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-5">
                    <Icon strokeWidth={1.75} className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                    <h3 className="mt-4 text-[16px] font-semibold">{f.t}</h3>
                    <p className="mt-1 text-[14px] text-[var(--text-secondary)]">{f.d}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="border-t border-[var(--border)]">
          <div className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6">
            <h2 className="text-[26px] font-semibold tracking-tight">{c.tracks}</h2>
            <ul className="mt-6 flex flex-wrap gap-3">
              {TRACK_IDS.map((id) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                return (
                  <li key={id}>
                    <Link
                      href={`/questions?track=${id}`}
                      className="flex items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-[14px] transition-colors hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      <Icon strokeWidth={1.75} className="h-4 w-4" style={{ color: m.solid }} aria-hidden="true" />
                      {m.label[lang]}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="border-t border-[var(--border)]">
          <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-5 px-4 py-20 text-center sm:px-6">
            <h2 className="text-[30px] font-semibold tracking-tight">{c.endTitle}</h2>
            <Button asChild size="lg" className="h-12 px-6 text-[15px]">
              <Link href="/interview">
                {c.endCta}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1120px] items-center gap-2 px-4 py-6 text-[13px] text-[var(--muted)] sm:px-6">
          <BrandMark className="h-4 w-4" /> IntervAI
        </div>
      </footer>
    </div>
  );
}
