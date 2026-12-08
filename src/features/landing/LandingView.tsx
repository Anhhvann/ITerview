"use client";

import React from "react";
import Image from "next/image";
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

function Wave({ n = 18 }: { n?: number }) {
  return (
    <div className="flex h-8 items-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <span key={i} className="anim-wave h-full w-1 rounded-full bg-[var(--accent)]" style={{ animationDelay: `${(i % 9) * 0.12}s`, opacity: 0.5 + ((i * 7) % 5) / 10 }} />
      ))}
    </div>
  );
}

function HeroStage({ c }: { c: Copy }) {
  return (
    <div className="relative mx-auto w-full max-w-[540px] pb-8 pt-6">
      <div className="overflow-hidden rounded-[var(--r-lg)] border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_30px_80px_-30px_color-mix(in_srgb,var(--accent)_45%,transparent)]">
        <div className="relative aspect-[5/6] w-full sm:aspect-[1/1]">
          <Image src="/images/interviewer.webp" alt={c.room.who} fill priority sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 text-[12px]" aria-hidden="true">
            <span className="flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 font-mono text-white backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] motion-reduce:animate-none" /> REC 01:15
            </span>
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-white backdrop-blur">{c.room.q}</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent p-5 pt-16 text-white" aria-hidden="true">
            <p className="text-[17px] font-medium leading-snug">&ldquo;{c.room.ask}&rdquo;</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <Wave />
              <span className="text-[12px] text-white/70">{c.room.who}</span>
            </div>
          </div>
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

      <div className="anim-float-slow absolute -right-2 bottom-2 hidden w-52 rounded-[var(--r-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 sm:block md:-right-8" aria-hidden="true">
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

const ROW_IMAGES = ["/images/feature-interview.webp", "/images/feature-cv.webp", "/images/feature-report.webp"];

export function LandingView() {
  const { lang } = useI18n();
  const c: Copy = COPY[lang === "en" ? "en" : "vi"];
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
                <div className="relative aspect-square w-full max-w-[520px] justify-self-center overflow-hidden rounded-[var(--r-lg)] border border-[var(--border-strong)] lg:max-w-none">
                  <Image src={ROW_IMAGES[i]} alt={r.t} fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
                </div>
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
          <div className="relative isolate mx-auto flex min-h-[340px] max-w-[1180px] items-center overflow-hidden rounded-[var(--r-lg)] border border-[var(--border-strong)] bg-[#0e0f13]">
            <Image src="/images/banner-cta.webp" alt="" fill sizes="1180px" className="-z-10 object-cover object-right" />
            <div className="max-w-md px-6 py-14 text-white sm:px-12">
              <h2 className="text-[32px] font-semibold leading-tight tracking-tight sm:text-[40px]">{c.endTitle}</h2>
              <p className="mt-3 text-[16px] text-white/70">{c.endSub}</p>
              <Button asChild size="lg" className="mt-8 h-12 px-7 text-[15px]">
                <Link href="/interview">{c.endCta}<ArrowRight aria-hidden="true" /></Link>
              </Button>
            </div>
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
