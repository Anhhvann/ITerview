"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { BrandMark } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/core/i18n";

const COPY = {
  vi: {
    nav: [["Phỏng vấn", "/interview"], ["Lộ trình", "/roadmaps"], ["Chấm CV", "/cv-analyzer"]],
    signIn: "Đăng nhập",
    open: "Vào app",
    eyebrow: "Phỏng vấn thử cho ngành IT",
    titleA: "Buổi phỏng vấn thử hỏi đúng chỗ",
    titleB: "bạn còn yếu.",
    sub: "Làm một bài test ngắn và tải CV lên. IntervAI tìm ra phần bạn chưa vững, xếp lộ trình ôn, rồi phỏng vấn bạn đúng những phần đó. Xong mỗi buổi, lộ trình được sắp lại theo kết quả.",
    cta: ["Làm bài đánh giá đầu vào", "Vào phỏng vấn thử"],
    meta: ["Backend · Frontend · Data · Cloud · Bảo mật · AI", "Intern đến Senior", "Tiếng Việt / English"],
    metaKeys: ["Hướng", "Cấp độ", "Ngôn ngữ"],
    sheet: { head: "Bản ghi · Backend Junior", q: "câu 2/5", hint: "Gõ câu trả lời…" },
    lines: [
      { t: "07:52", who: "Minh Anh", text: "API đặt hàng bị client gửi lại sau timeout. Làm sao để đơn không bị tạo hai lần?" },
      { t: "08:03", who: "Bạn", text: "Em cho client gửi kèm idempotency key, server lưu key vào bảng có unique index rồi trả lại kết quả cũ nếu trùng." },
      { t: "08:14", who: "Minh Anh", tag: "hỏi tiếp", text: "Unique index thì ổn. Nếu hai request cùng key tới gần như cùng lúc, request thứ hai sẽ thấy gì?" },
    ],
    note: { score: "6/10", good: "Có: idempotency key, unique index.", miss: "Thiếu: hai request tới cùng lúc." },
    flowLabel: "Cách nó chạy",
    flowTitle: "Bốn bước, lặp lại tới khi hết phần yếu",
    flow: [
      { n: "01", t: "Đánh giá đầu vào", d: "8 câu trắc nghiệm viết theo stack của bạn, cộng điểm CV nếu có. Câu sai thành phần cần ôn.", data: "Kafka 0/2 · Node.js 1/2 · SQL 2/2" },
      { n: "02", t: "Lộ trình", d: "Module xếp theo phần yếu nhất trước. Mỗi bài có tài liệu, câu hỏi và bài code.", data: "Tuần 1 → Node.js memory" },
      { n: "03", t: "Phỏng vấn", d: "Người phỏng vấn hỏi vào đúng phần đó và hỏi tiếp khi câu trả lời còn mơ hồ. Không có câu hỏi soạn sẵn.", data: "5 câu chính · tối đa 2 câu hỏi tiếp" },
      { n: "04", t: "Dựng lại lộ trình", d: "Phần đã vững được bỏ ra, phần còn sai lên đầu. Bài đã học xong được giữ nguyên.", data: "Kafka 0/10 → ưu tiên 1" },
    ],
    rows: [
      {
        tag: "Phòng phỏng vấn",
        t: "Hỏi tiếp theo câu bạn vừa nói",
        d: "Trả lời chung chung thì bị hỏi lại cho cụ thể. Nói không biết thì được tính 0 và chuyển sang phần khác, không bị gặng mãi một chỗ. Ở chế độ thi thử, điểm chỉ hiện khi kết thúc.",
        points: ["Nói qua micro hoặc gõ phím", "Chọn độ khó, số câu hỏi tiếp và giọng người phỏng vấn", "Mất mạng giữa chừng vẫn mở lại được buổi đang làm"],
      },
      {
        tag: "Chấm CV",
        t: "Mỗi điểm trừ chỉ ra đúng dòng trong CV",
        d: "Năm tiêu chí: bố cục, từ khóa, số liệu tác động, độ sâu dự án và độ khớp với JD. Dòng yếu có câu viết lại, phần số liệu để trống cho bạn tự điền.",
        points: ["Dán JD để so khớp từ khóa", "Gợi ý viết lại từng dòng", "So điểm giữa hai lần chấm"],
      },
      {
        tag: "Báo cáo",
        t: "Biết nên ôn gì cho buổi sau",
        d: "Mỗi câu có phần bạn nói đúng, phần còn thiếu và câu trả lời mẫu. Chủ đề dưới 60 điểm được đưa vào lộ trình mới.",
        points: ["Điểm theo từng chủ đề", "Câu trả lời mẫu cho từng câu", "Một nút để dựng lại lộ trình"],
      },
    ],
    you: "Bạn",
    ai: "Minh Anh",
    followDepth: "Đã hỏi tiếp 1/2",
    timer: "18:42",
    cvFile: "Backend_Engineer_CV.pdf",
    cvLine: "Responsible for fixing bugs and helping the backend team.",
    cvRewrite: "Viết integration test cho [số] API thanh toán, giảm lỗi production từ [x] xuống [y] mỗi tháng.",
    cvNote: "Không có kết quả đo được",
    crit: [["Định dạng ATS", 88], ["Từ khóa JD", 76], ["Số liệu tác động", 45], ["Độ sâu dự án", 82]] as [string, number][],
    rep: [["API và idempotency", 82], ["Cơ sở dữ liệu", 64], ["Kafka", 0]] as [string, number][],
    total: "Tổng điểm",
    next: "Đưa vào lộ trình",
    nextLines: ["Kafka producer: acks, retries", "Khóa dòng trong PostgreSQL"],
    tracks: "Các hướng đang có",
    endTitle: "Có lịch phỏng vấn sắp tới?",
    endSub: "Dùng thử không cần tài khoản, dữ liệu nằm trên trình duyệt của bạn. Đăng nhập nếu muốn giữ tiến độ khi đổi máy.",
    endCta: "Bắt đầu",
    foot: "Phỏng vấn thử và chấm CV cho ngành IT",
  },
  en: {
    nav: [["Interview", "/interview"], ["Roadmap", "/roadmaps"], ["CV check", "/cv-analyzer"]],
    signIn: "Sign in",
    open: "Open app",
    eyebrow: "Mock interviews for tech roles",
    titleA: "A mock interview that asks exactly where",
    titleB: "you are still weak.",
    sub: "Take a short test and upload your CV. IntervAI finds what you have not got yet, orders a study roadmap, then interviews you on exactly those parts. After each session the roadmap is reordered from the result.",
    cta: ["Take the placement test", "Start a mock interview"],
    meta: ["Backend · Frontend · Data · Cloud · Security · AI", "Intern to Senior", "Vietnamese / English"],
    metaKeys: ["Tracks", "Levels", "Language"],
    sheet: { head: "Transcript · Backend Junior", q: "q 2/5", hint: "Type your answer…" },
    lines: [
      { t: "07:52", who: "Minh Anh", text: "A client retries the order API after a timeout. How do you avoid creating the order twice?" },
      { t: "08:03", who: "You", text: "The client sends an idempotency key; the server stores it under a unique index and returns the earlier result on a repeat." },
      { t: "08:14", who: "Minh Anh", tag: "follow-up", text: "The unique index works. If two requests with the same key arrive almost together, what does the second one see?" },
    ],
    note: { score: "6/10", good: "Has: idempotency key, unique index.", miss: "Missing: concurrent requests." },
    flowLabel: "How it works",
    flowTitle: "Four steps, repeated until the weak spots are gone",
    flow: [
      { n: "01", t: "Placement", d: "8 multiple-choice questions written for your stack, plus your CV score. Wrong answers become study topics.", data: "Kafka 0/2 · Node.js 1/2 · SQL 2/2" },
      { n: "02", t: "Roadmap", d: "Modules ordered weakest first. Each lesson has reading, questions and a coding drill.", data: "Week 1 → Node.js memory" },
      { n: "03", t: "Interview", d: "The interviewer asks about those parts and follows up when an answer is vague. No scripted questions.", data: "5 main questions · up to 2 follow-ups" },
      { n: "04", t: "Rebuild", d: "Solid topics drop out, missed ones move to the top. Finished lessons are kept.", data: "Kafka 0/10 → priority 1" },
    ],
    rows: [
      {
        tag: "Interview room",
        t: "Follow-ups based on what you just said",
        d: "Vague answers get a request for specifics. Saying you don't know scores 0 and moves on instead of circling. In mock mode scores only appear at the end.",
        points: ["Speak or type", "Choose difficulty, follow-up depth and interviewer tone", "Resume after a dropped connection"],
      },
      {
        tag: "CV check",
        t: "Every deduction points to a line in your CV",
        d: "Five criteria: layout, keywords, measurable impact, project depth and JD fit. Weak lines get a rewrite with blanks for numbers only you know.",
        points: ["Paste a JD to match keywords", "Line-by-line rewrites", "Compare two checks"],
      },
      {
        tag: "Report",
        t: "Know what to study before the next one",
        d: "Each question shows what you got right, what was missing and a sample answer. Topics under 60 go into the new roadmap.",
        points: ["Scores per topic", "A sample answer for every question", "One click to rebuild the roadmap"],
      },
    ],
    you: "You",
    ai: "Minh Anh",
    followDepth: "Follow-up 1/2",
    timer: "18:42",
    cvFile: "Backend_Engineer_CV.pdf",
    cvLine: "Responsible for fixing bugs and helping the backend team.",
    cvRewrite: "Wrote integration tests for [n] payment APIs, cutting production bugs from [x] to [y] a month.",
    cvNote: "No measurable result",
    crit: [["ATS format", 88], ["JD keywords", 76], ["Impact", 45], ["Project depth", 82]] as [string, number][],
    rep: [["APIs & idempotency", 82], ["Databases", 64], ["Kafka", 0]] as [string, number][],
    total: "Total",
    next: "Into the roadmap",
    nextLines: ["Kafka producer: acks, retries", "Row locks in PostgreSQL"],
    tracks: "Available tracks",
    endTitle: "Interview coming up?",
    endSub: "Try it without an account; data stays in your browser. Sign in to keep progress across devices.",
    endCta: "Start",
    foot: "Mock interviews and CV checks for tech roles",
  },
} as const;

type Copy = (typeof COPY)["vi"] | (typeof COPY)["en"];

const tone = (score: number) => (score >= 75 ? "var(--success)" : score >= 60 ? "var(--text-secondary)" : "var(--accent)");

function Bar({ value }: { value: number }) {
  return (
    <div className="h-[3px] w-full bg-[var(--border)]">
      <div className="h-full" style={{ width: `${Math.max(2, value)}%`, background: tone(value) }} />
    </div>
  );
}

function TopBar({ c }: { c: Copy }) {
  const { lang, setLang, t } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="IntervAI">
          <BrandMark className="h-6 w-6" />
          <span className="font-display text-[20px]">IntervAI</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[13.5px] text-[var(--text-secondary)] md:flex">
          {c.nav.map(([label, href]) => (
            <Link key={href} href={href} className="transition-colors hover:text-[var(--text)]">{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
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
          <Link href="/login" className="hidden px-2 text-[13.5px] text-[var(--text-secondary)] transition-colors hover:text-[var(--text)] sm:inline">
            {c.signIn}
          </Link>
          <Button asChild size="sm" className="px-3.5">
            <Link href="/dashboard">{c.open}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

/** The product's core artefact: an interview transcript with the grader's note in the margin. */
function TranscriptSheet({ c }: { c: Copy }) {
  return (
    <figure className="relative border border-[var(--border-strong)] bg-[var(--surface)]" aria-label={c.sheet.head}>
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
        <span className="label-mono">{c.sheet.head}</span>
        <span className="flex items-center gap-3 font-mono text-[11px] text-[var(--muted)]">
          <span>{c.sheet.q}</span>
          <span className="flex items-center gap-1.5 text-[var(--accent)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] anim-rec-blink" aria-hidden="true" />
            08:14
          </span>
        </span>
      </div>

      <ol className="divide-y divide-[var(--border)]">
        {c.lines.map((line, i) => (
          <li key={i} className="grid grid-cols-[52px_1fr] gap-3 px-5 py-4">
            <span className="pt-[3px] font-mono text-[11px] text-[var(--muted)] num">{line.t}</span>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-secondary)]">
                {line.who}
                {"tag" in line && line.tag && (
                  <span className="border border-[var(--accent-border)] px-1.5 font-mono text-[10px] uppercase tracking-wide text-[var(--accent)]">{line.tag}</span>
                )}
              </p>
              <p className={`mt-1 text-[14.5px] leading-relaxed ${line.who === c.you ? "text-[var(--text-secondary)]" : "text-[var(--text)]"}`}>
                {line.text}
              </p>
              {i === 1 && (
                <aside className="mt-3 border-l-2 border-[var(--accent)] pl-3 text-[12.5px] leading-relaxed">
                  <span className="font-mono text-[12px] font-semibold text-[var(--accent)] num">{c.note.score}</span>
                  <span className="text-[var(--text-secondary)]"> · {c.note.good} </span>
                  <span className="text-[var(--text)]">{c.note.miss}</span>
                </aside>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="flex items-center gap-3 border-t border-[var(--border)] px-5 py-3.5">
        <span className="h-4 w-px animate-pulse bg-[var(--text)]" aria-hidden="true" />
        <span className="text-[13.5px] text-[var(--muted)]">{c.sheet.hint}</span>
        <span className="ml-auto font-mono text-[11px] text-[var(--muted)]">Enter ↵</span>
      </div>
    </figure>
  );
}

function InterviewCard({ c }: { c: Copy }) {
  return (
    <div className="border border-[var(--border-strong)] bg-[var(--surface)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
        <span className="label-mono">{c.ai}</span>
        <span className="font-mono text-[11px] text-[var(--muted)] num">{c.timer}</span>
      </div>
      <div className="space-y-4 p-5">
        <div>
          <p className="label-mono">{c.you}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-[var(--text-secondary)]">{c.lines[1].text}</p>
        </div>
        <div className="border-l-2 border-[var(--accent)] pl-3">
          <p className="label-mono !text-[var(--accent)]">{c.ai}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-[var(--text)]">{c.lines[2].text}</p>
        </div>
      </div>
      <div className="border-t border-[var(--border)] px-5 py-2.5 font-mono text-[11px] text-[var(--muted)]">{c.followDepth}</div>
    </div>
  );
}

function CvCard({ c }: { c: Copy }) {
  return (
    <div className="border border-[var(--border-strong)] bg-[var(--surface)]">
      <div className="flex items-baseline justify-between border-b border-[var(--border)] px-5 py-3">
        <span className="truncate font-mono text-[12px] text-[var(--text-secondary)]">{c.cvFile}</span>
        <span className="font-display text-[28px] leading-none num">74<span className="text-[15px] text-[var(--muted)]">/100</span></span>
      </div>
      <div className="space-y-2 p-5">
        <p className="label-mono !text-[var(--accent)]">{c.cvNote}</p>
        <p className="text-[13.5px] text-[var(--muted)] line-through decoration-[var(--accent)]/60">{c.cvLine}</p>
        <p className="text-[14px] leading-relaxed text-[var(--text)]">{c.cvRewrite}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--border)] p-5">
        {c.crit.map(([label, score]) => (
          <div key={label} className="space-y-1.5">
            <div className="flex justify-between text-[12px]">
              <dt className="text-[var(--text-secondary)]">{label}</dt>
              <dd className="font-mono num" style={{ color: tone(score) }}>{score}</dd>
            </div>
            <Bar value={score} />
          </div>
        ))}
      </dl>
    </div>
  );
}

function ReportCard({ c }: { c: Copy }) {
  return (
    <div className="border border-[var(--border-strong)] bg-[var(--surface)]">
      <div className="flex items-baseline justify-between border-b border-[var(--border)] px-5 py-3">
        <span className="label-mono">{c.total}</span>
        <span className="font-display text-[28px] leading-none num">58<span className="text-[15px] text-[var(--muted)]">/100</span></span>
      </div>
      <dl className="space-y-3.5 p-5">
        {c.rep.map(([label, score]) => (
          <div key={label} className="space-y-1.5">
            <div className="flex justify-between text-[13px]">
              <dt className="text-[var(--text-secondary)]">{label}</dt>
              <dd className="font-mono num" style={{ color: tone(score) }}>{score}</dd>
            </div>
            <Bar value={score} />
          </div>
        ))}
      </dl>
      <div className="border-t border-[var(--border)] p-5">
        <p className="label-mono">{c.next}</p>
        <ul className="mt-2 space-y-1">
          {c.nextLines.map((line) => (
            <li key={line} className="flex items-center gap-2 text-[13.5px] text-[var(--text)]">
              <ArrowRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" /> {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function LandingView() {
  const { lang } = useI18n();
  const c: Copy = COPY[lang === "en" ? "en" : "vi"];
  const cards = [<InterviewCard key="iv" c={c} />, <CvCard key="cv" c={c} />, <ReportCard key="rp" c={c} />];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]">
      <TopBar c={c} />
      <main>
        {/* Hero */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto grid max-w-[1160px] gap-12 px-5 pb-16 pt-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20">
            <div className="flex flex-col">
              <p className="label-mono">{c.eyebrow}</p>
              <h1 className="font-display mt-5 text-[42px] leading-[1.04] sm:text-[58px]">
                {c.titleA} <em className="text-[var(--accent)]">{c.titleB}</em>
              </h1>
              <p className="mt-6 max-w-[34rem] text-[16.5px] leading-relaxed text-[var(--text-secondary)]">{c.sub}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="h-11 px-5 text-[14.5px]">
                  <Link href="/onboarding">
                    {c.cta[0]}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="ghost" className="h-11 px-4 text-[14.5px] text-[var(--text-secondary)]">
                  <Link href="/interview">{c.cta[1]}</Link>
                </Button>
              </div>
              <dl className="mt-10 grid max-w-[34rem] grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-t border-[var(--border)] pt-5 font-mono text-[11.5px]">
                {c.meta.map((m, i) => (
                  <React.Fragment key={m}>
                    <dt className="text-[var(--muted)]">{c.metaKeys[i]}</dt>
                    <dd className="text-[var(--text-secondary)]">{m}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
            <div className="lg:pt-2">
              <TranscriptSheet c={c} />
            </div>
          </div>
        </section>

        {/* The loop */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1160px] px-5 py-16 sm:px-8 lg:py-20">
            <p className="label-mono">{c.flowLabel}</p>
            <h2 className="font-display mt-3 max-w-2xl text-[32px] leading-tight sm:text-[40px]">{c.flowTitle}</h2>
            <ol className="mt-10 grid border-t border-[var(--border-strong)] md:grid-cols-2 lg:grid-cols-4">
              {c.flow.map((s, i) => (
                <li
                  key={s.n}
                  className={`flex flex-col gap-3 border-b border-[var(--border)] py-6 md:px-5 lg:border-b-0 ${i > 0 ? "lg:border-l" : ""} ${i % 2 ? "md:border-l" : ""} md:first:pl-0 lg:first:pl-0`}
                >
                  <span className="font-mono text-[12px] text-[var(--accent)]">{s.n}</span>
                  <h3 className="text-[16px] font-semibold">{s.t}</h3>
                  <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">{s.d}</p>
                  <p className="mt-auto pt-2 font-mono text-[11.5px] text-[var(--muted)]">{s.data}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Feature rows */}
        {c.rows.map((r, i) => (
          <section key={r.t} className="border-b border-[var(--border)]">
            <div className={`mx-auto grid max-w-[1160px] items-start gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-20 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
              <div className="lg:pt-4">
                <p className="label-mono">{String(i + 1).padStart(2, "0")} · {r.tag}</p>
                <h2 className="font-display mt-3 text-[30px] leading-tight sm:text-[36px]">{r.t}</h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--text-secondary)]">{r.d}</p>
                <ul className="mt-6 max-w-md divide-y divide-[var(--border)] border-y border-[var(--border)]">
                  {r.points.map((p) => (
                    <li key={p} className="py-2.5 text-[14px] text-[var(--text)]">{p}</li>
                  ))}
                </ul>
              </div>
              <div className="w-full max-w-[520px] lg:justify-self-end">{cards[i]}</div>
            </div>
          </section>
        ))}

        {/* Tracks */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1160px] px-5 py-16 sm:px-8 lg:py-20">
            <p className="label-mono">{c.tracks}</p>
            <ul className="mt-6 grid border-t border-[var(--border-strong)] sm:grid-cols-2 lg:grid-cols-3">
              {TRACK_IDS.map((id) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                return (
                  <li key={id} className="border-b border-[var(--border)]">
                    <Link href={`/questions?track=${id}`} className="group flex items-center justify-between gap-3 py-4 pr-4">
                      <span className="flex items-center gap-3">
                        <Icon strokeWidth={1.6} className="h-4 w-4 text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]" aria-hidden="true" />
                        <span className="text-[15px]">{m.label[lang]}</span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Close */}
        <section>
          <div className="mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-8 px-5 py-20 sm:px-8 lg:flex-row lg:items-end lg:py-24">
            <div className="max-w-xl">
              <h2 className="font-display text-[36px] leading-tight sm:text-[46px]">{c.endTitle}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">{c.endSub}</p>
            </div>
            <Button asChild size="lg" className="h-11 shrink-0 px-6 text-[14.5px]">
              <Link href="/onboarding">
                {c.endCta}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-2 px-5 py-6 text-[12.5px] text-[var(--muted)] sm:px-8">
          <span className="flex items-center gap-2 text-[var(--text)]">
            <BrandMark className="h-4 w-4" />
            <span className="font-display text-[16px]">IntervAI</span>
          </span>
          <span className="font-mono text-[11.5px]">{c.foot}</span>
        </div>
      </footer>
    </div>
  );
}
