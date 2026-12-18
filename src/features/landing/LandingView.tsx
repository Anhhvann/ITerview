"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileSearch,
  Mic,
  PhoneOff,
  Sparkles,
  Volume2,
  AlertCircle,
} from "lucide-react";
import { TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { BrandMark, ScoreRing } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/core/i18n";

const COPY = {
  vi: {
    nav: ["Phỏng vấn", "Chấm CV", "Vào app"],
    eyebrow: "Phỏng vấn thử cho sinh viên và kỹ sư IT",
    title: "Tập phỏng vấn kỹ thuật trước khi vào phòng thật",
    sub: "Người phỏng vấn đọc CV của bạn, hỏi theo đúng hướng bạn ứng tuyển và hỏi tiếp vào chỗ bạn trả lời còn mơ hồ. Xong buổi, bạn biết câu nào ổn, câu nào cần ôn lại.",
    cta: ["Vào phỏng vấn thử", "Chấm CV"],
    facts: ["Backend, Frontend, Data, Cloud, Bảo mật, AI", "Từ thực tập đến Senior", "Hỏi bằng tiếng Việt hoặc tiếng Anh"],
    room: {
      q: "Câu 2/5",
      who: "Minh Anh · Backend Lead",
      ask: "API đặt hàng bị client gửi lại sau timeout. Làm sao để đơn không bị tạo hai lần?",
    },
    floatCv: "Điểm ATS",
    floatAns: "Câu vừa trả lời",
    floatAnsNote: "Đúng hướng, chưa nói tới race condition",
    stripTitle: "Cho mọi hướng trong ngành IT",
    rows: [
      {
        tag: "Phỏng vấn",
        t: "Hỏi tiếp theo câu bạn vừa nói",
        d: "Bạn trả lời chung chung thì bị hỏi lại cho cụ thể. Bạn nói chưa nghĩ tới thì được gợi một bước nhỏ. Ở chế độ thi thử, điểm chỉ hiện khi kết thúc buổi.",
        points: ["Nói qua micro hoặc gõ phím", "Tự chọn độ khó, số câu hỏi tiếp và giọng người phỏng vấn", "Mất mạng giữa chừng vẫn mở lại được buổi đang làm"],
      },
      {
        tag: "Chấm CV",
        t: "Mỗi điểm trừ chỉ ra đúng dòng trong CV",
        d: "Năm tiêu chí: bố cục, từ khóa, số liệu tác động, độ sâu dự án và độ khớp với JD. Dòng nào yếu thì có câu viết lại, phần số liệu để trống cho bạn tự điền.",
        points: ["Dán JD để so khớp từ khóa", "Gợi ý viết lại từng dòng", "So điểm giữa hai lần chấm cùng một CV"],
      },
      {
        tag: "Sau buổi phỏng vấn",
        t: "Biết nên ôn gì cho buổi sau",
        d: "Mỗi câu có nhận xét, phần bạn nói đúng, phần còn thiếu và một câu trả lời mẫu. Chủ đề yếu được đưa sang ngân hàng câu hỏi và lộ trình học.",
        points: ["Điểm theo từng năng lực", "Câu trả lời mẫu cho từng câu", "Gợi ý câu hỏi và bài code để luyện tiếp"],
      },
    ],
    stepsTitle: "Một buổi luyện gồm ba bước",
    steps: [
      { n: "01", title: "Chọn vị trí", desc: "Chọn hướng, cấp độ, tải CV nếu muốn bị hỏi về dự án của mình, dán JD nếu đang ứng tuyển một vị trí cụ thể." },
      { n: "02", title: "Trả lời", desc: "Khoảng 20 đến 30 phút, 5 đến 12 câu chính. Bạn có thể hỏi lại, xin nhắc lại câu hỏi hoặc bỏ qua." },
      { n: "03", title: "Xem lại", desc: "Đọc nhận xét từng câu, so với câu trả lời mẫu, rồi luyện lại đúng chủ đề còn yếu." },
    ],
    tracks: "Các hướng đang có",
    endTitle: "Có lịch phỏng vấn sắp tới?",
    endSub: "Dùng thử không cần tài khoản, dữ liệu nằm trên trình duyệt của bạn. Đăng nhập nếu muốn giữ lịch sử khi đổi máy.",
    endCta: "Bắt đầu một buổi",
    youSaid: "Bạn",
    ai: "Minh Anh · AI",
    youLine: "Em cho client gửi kèm idempotency key, server lưu key vào bảng có unique index rồi trả lại kết quả cũ nếu trùng.",
    aiLine: "Unique index thì ổn. Nếu hai request cùng key tới gần như cùng lúc, request thứ hai sẽ thấy gì?",
    cvLine: "Responsible for fixing bugs and helping the backend team.",
    cvRewrite: "Viết integration test cho [số] API thanh toán, giảm lỗi production từ [x] xuống [y] mỗi tháng.",
    cvNote: "Không có kết quả đo được · Tác động 1/4",
    crit: [
      { label: "Định dạng ATS", score: 88 },
      { label: "Từ khóa JD", score: 76 },
      { label: "Số liệu tác động", score: 45 },
      { label: "Độ sâu dự án", score: 82 },
    ],
    rep: [
      { label: "API và idempotency", score: 82 },
      { label: "Cơ sở dữ liệu", score: 64 },
      { label: "Trình bày", score: 76 },
    ],
    next: "Nên ôn tiếp",
    liveQ: "Câu hỏi",
    followDepth: "Đã hỏi tiếp 1/2",
    voiceReady: "Micro đang bật",
    atsAudit: "Chấm CV",
    readiness: "Mức sẵn sàng",
    hireSignal: "Gần đạt Junior",
    nextLines: ["Mức cô lập transaction", "Xử lý race condition khi ghi", "3 câu hỏi về khóa dòng trong PostgreSQL"],
  },
  en: {
    nav: ["Interview", "CV Check", "Open App"],
    eyebrow: "Mock interviews for IT students and engineers",
    title: "Rehearse the technical interview before the real one",
    sub: "The interviewer reads your CV, asks about the role you are applying for and follows up wherever your answer is vague. Afterwards you know which answers held up and which to revisit.",
    cta: ["Start a mock interview", "Check my CV"],
    facts: ["Backend, Frontend, Data, Cloud, Security, AI", "Intern to Senior", "Vietnamese or English"],
    room: {
      q: "Question 2/5",
      who: "Minh Anh · Backend Lead",
      ask: "A client retries the order API after a timeout. How do you avoid creating the order twice?",
    },
    floatCv: "ATS Score",
    floatAns: "Last answer",
    floatAnsNote: "Right idea, race condition not covered",
    stripTitle: "Built for every track in tech",
    rows: [
      {
        tag: "Interview",
        t: "Follow-ups based on what you just said",
        d: "Vague answers get a request for specifics. Say you have not thought about it and you get a smaller first step. In mock mode scores only appear at the end.",
        points: ["Speak or type", "Choose difficulty, follow-up depth and interviewer tone", "Resume a session after a dropped connection"],
      },
      {
        tag: "CV check",
        t: "Every deduction points to a line in your CV",
        d: "Five criteria: layout, keywords, measurable impact, project depth and JD fit. Weak lines get a rewrite with blanks for numbers only you know.",
        points: ["Paste a JD to match keywords", "Line-by-line rewrites", "Compare two checks of the same CV"],
      },
      {
        tag: "After the interview",
        t: "Know what to study before the next one",
        d: "Each question shows what you got right, what was missing and a sample answer. Weak topics feed into the question bank and your roadmap.",
        points: ["Scores per competency", "A sample answer for every question", "Suggested questions and coding drills"],
      },
    ],
    stepsTitle: "One practice round, three steps",
    steps: [
      { n: "01", title: "Pick the role", desc: "Choose a track and level, upload your CV to be asked about your projects, paste a JD for a specific opening." },
      { n: "02", title: "Answer", desc: "20 to 30 minutes, 5 to 12 main questions. Ask for clarification, a repeat, or skip." },
      { n: "03", title: "Review", desc: "Read feedback per question, compare with the sample answer, then drill the weak topics." },
    ],
    tracks: "Available tracks",
    endTitle: "Interview coming up?",
    endSub: "Try it without an account; data stays in your browser. Sign in to keep your history across devices.",
    endCta: "Start a session",
    youSaid: "You",
    ai: "Minh Anh · AI",
    youLine: "The client sends an idempotency key; the server stores it under a unique index and returns the earlier result on a repeat.",
    aiLine: "The unique index works. If two requests with the same key arrive almost together, what does the second one see?",
    cvLine: "Responsible for fixing bugs and helping the backend team.",
    cvRewrite: "Wrote integration tests for [n] payment APIs, cutting production bugs from [x] to [y] a month.",
    cvNote: "No measurable result · Impact 1/4",
    crit: [
      { label: "ATS Format", score: 88 },
      { label: "JD Keywords", score: 76 },
      { label: "Impact", score: 45 },
      { label: "Technical Depth", score: 82 },
    ],
    rep: [
      { label: "APIs & idempotency", score: 82 },
      { label: "Databases", score: 64 },
      { label: "Communication", score: 76 },
    ],
    next: "Study next",
    liveQ: "Question",
    followDepth: "Follow-up 1/2",
    voiceReady: "Mic on",
    atsAudit: "CV check",
    readiness: "Readiness",
    hireSignal: "Close to Junior bar",
    nextLines: ["Transaction isolation levels", "Race conditions on writes", "3 questions on row locks in PostgreSQL"],
  },
} as const;

type Copy = (typeof COPY)["vi"] | (typeof COPY)["en"];

const ORB_BARS = [24, 46, 72, 92, 58, 100, 76, 88, 52, 68, 40, 28];

function TopBar({ c }: { c: Copy }) {
  const { lang, setLang, t } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="IntervAI">
          <BrandMark className="h-7 w-7" />
          <span className="text-[16px] font-bold tracking-tight">IntervAI</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[14px] font-medium text-[var(--text-secondary)] sm:flex">
          <Link href="/interview" className="transition-colors hover:text-[var(--text)]">{c.nav[0]}</Link>
          <Link href="/cv-analyzer" className="transition-colors hover:text-[var(--text)]">{c.nav[1]}</Link>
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
          <Button asChild variant="outline" size="sm" className="rounded-full px-4">
            <Link href="/login">{lang === "vi" ? "Đăng nhập" : "Sign in"}</Link>
          </Button>
          <Button asChild size="sm" className="rounded-full px-4">
            <Link href="/dashboard">{c.nav[2]}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

/** Product preview window for the hero. */
function HeroProductShowcase({ c }: { c: Copy }) {
  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-6 pt-4">
      <div className="overflow-hidden rounded-[20px] border border-[#2a2c38] bg-[#12141c] text-white shadow-[0_32px_90px_-24px_rgba(224,79,38,0.32)]">
        {/* Browser chrome */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#181a24] px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
          </div>
          <span className="rounded-full bg-white/5 px-3 py-0.5 font-mono text-[11px] text-[#9aa1b4]">
            intervai.app / interview-room
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef4444]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#fca5a5]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ef4444] anim-rec-blink" />
            REC 01:15
          </span>
        </div>

        {/* Stage body */}
        <div className="relative p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(ellipse 60% 55% at 50% 35%, rgba(224, 79, 38, 0.24), transparent 72%)",
            }}
          />

          {/* Top pills */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 py-1 pl-1 pr-3 backdrop-blur">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e04f26] text-[10px] font-bold">
                MA
              </span>
              <span className="text-[12px] font-medium text-white/90">{c.room.who}</span>
            </div>
            <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-[#ff9276]">
              {c.room.q}
            </span>
          </div>

          {/* Center glowing Coral AudioOrb */}
          <div className="relative z-10 my-6 flex flex-col items-center">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[#e04f26]/35 blur-2xl anim-orb-pulse" aria-hidden="true" />
              <div
                className="absolute inset-1 rounded-full p-[2px]"
                style={{ background: "conic-gradient(from 0deg, #e04f26, #ff8c6b, #f59e0b, #e04f26)" }}
                aria-hidden="true"
              >
                <div className="h-full w-full rounded-full bg-[#14151d]" />
              </div>
              <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#2b1812] via-[#17161e] to-[#11131a]">
                <div className="flex h-10 items-center gap-[3px]" aria-hidden="true">
                  {ORB_BARS.map((h, i) => (
                    <span
                      key={i}
                      className="anim-wave w-[3px] rounded-full bg-[#ff8c6b]"
                      style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Floating mini control bar */}
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 backdrop-blur">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#10b981] text-white">
                <Mic className="h-3.5 w-3.5" />
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white">
                <Volume2 className="h-3.5 w-3.5" />
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ef4444] text-white">
                <PhoneOff className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Live Caption Box */}
          <div className="relative z-10 rounded-[14px] border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-md">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#ff9276]">
              {c.liveQ}
            </p>
            <p className="mt-1 text-[14px] font-medium leading-relaxed text-white">
              &ldquo;{c.room.ask}&rdquo;
            </p>
          </div>
        </div>
      </div>

      {/* Clean 2-card live insight strip right below the window (zero overlap) */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2" aria-hidden="true">
        <div className="surface-card flex items-center gap-3 p-3.5">
          <ScoreRing score={78} size={48} strokeWidth={5} label="" color="#10b981" />
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-[var(--text)]">{c.floatCv}</p>
            <p className="truncate text-[11.5px] text-[var(--muted)]">CV_Backend.pdf · 78/100</p>
          </div>
        </div>

        <div className="surface-card flex flex-col justify-center p-3.5">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-semibold text-[var(--text)]">{c.floatAns}</span>
            <span className="rounded-full bg-[var(--warning-bg)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--warning)]">
              6/10
            </span>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--warning)]" />
            {c.floatAnsNote}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Realistic UI mockup for Feature Row 1: Live Adaptive Interview */
function FeatureInterviewCard({ c }: { c: Copy }) {
  return (
    <div className="surface-card overflow-hidden p-5 shadow-[var(--shadow-lg)]">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#10b981]" />
          <span className="text-[13px] font-semibold text-[var(--text)]">{c.room.who}</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--muted)]">
          <Clock className="h-3 w-3" /> 18:42
        </span>
      </div>
      <div className="space-y-3">
        <div className="ml-auto max-w-[85%] rounded-[14px] rounded-br-[4px] bg-[var(--accent)] px-4 py-3 text-[13px] leading-relaxed text-white">
          <p className="mb-1 text-[10px] font-semibold uppercase opacity-80">{c.youSaid}</p>
          {c.youLine}
        </div>
        <div className="max-w-[90%] rounded-[14px] rounded-bl-[4px] border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-[13px] leading-relaxed text-[var(--text)]">
          <p className="mb-1 text-[10px] font-semibold uppercase text-[var(--accent)]">{c.ai}</p>
          {c.aiLine}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-[12px] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-[12px] text-[var(--muted)]">
        <span className="flex items-center gap-2 font-medium text-[var(--text-secondary)]">
          <Mic className="h-3.5 w-3.5 text-[var(--accent)]" />
          {c.followDepth}
        </span>
        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
          {c.voiceReady}
        </span>
      </div>
    </div>
  );
}

/** Realistic UI mockup for Feature Row 2: ATS CV Evidence & Rewrite */
function FeatureCvCard({ c }: { c: Copy }) {
  return (
    <div className="surface-card space-y-4 p-5 shadow-[var(--shadow-lg)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--muted)]">{c.atsAudit}</p>
          <p className="text-[15px] font-bold text-[var(--text)]">Backend_Engineer_CV.pdf</p>
        </div>
        <ScoreRing score={74} size={58} strokeWidth={6} label="" showPercent color="#10b981" />
      </div>

      <div className="space-y-2 rounded-[12px] border border-[var(--warning-border)] bg-[var(--warning-bg)]/60 p-3.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--warning)]">
          <AlertCircle className="h-3.5 w-3.5" /> {c.cvNote}
        </p>
        <p className="font-mono text-[12px] text-[var(--text-secondary)] line-through opacity-80">
          &ldquo;{c.cvLine}&rdquo;
        </p>
        <p className="flex items-start gap-1.5 text-[12.5px] font-medium text-[var(--text)]">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10b981]" />
          {c.cvRewrite}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {c.crit.map((item) => (
          <div key={item.label} className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-[var(--text-secondary)]">{item.label}</span>
              <span className="font-mono font-bold text-[var(--text)]">{item.score}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${item.score}%`,
                  background: item.score >= 75 ? "#10b981" : item.score >= 60 ? "var(--accent)" : "#f97316",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Realistic UI mockup for Feature Row 3: Report Dashboard */
function FeatureReportCard({ c }: { c: Copy }) {
  return (
    <div className="surface-card space-y-4 p-5 shadow-[var(--shadow-lg)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{c.readiness}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[36px] font-extrabold leading-none text-[#10b981] tabular-nums">74%</span>
            <span className="rounded-full bg-[var(--success-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[#10b981]">
              {c.hireSignal}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <ScoreRing score={86} size={52} strokeWidth={5} label="" showPercent color="#10b981" />
          <ScoreRing score={78} size={52} strokeWidth={5} label="" showPercent color="var(--accent)" />
        </div>
      </div>

      <div className="space-y-2.5">
        {c.rep.map((r) => (
          <div key={r.label} className="space-y-1">
            <div className="flex justify-between text-[12px]">
              <span className="font-medium text-[var(--text-secondary)]">{r.label}</span>
              <span className="font-mono font-bold text-[var(--text)]">{r.score}/100</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${r.score}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[12px] bg-[var(--surface-subtle)] p-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{c.next}</p>
        <div className="flex flex-wrap gap-1.5">
          {c.nextLines.map((line) => (
            <span
              key={line}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)]"
            >
              {line}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingView() {
  const { lang } = useI18n();
  const c: Copy = COPY[lang === "en" ? "en" : "vi"];
  const rowIcons = [Mic, FileSearch, Sparkles];
  const rowCards = [
    <FeatureInterviewCard key="iv" c={c} />,
    <FeatureCvCard key="cv" c={c} />,
    <FeatureReportCard key="rp" c={c} />,
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]">
      <TopBar c={c} />
      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden border-b border-[var(--border)]">
          <div className="hero-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-24 -top-24 -z-10 h-[520px] w-[520px] rounded-full opacity-50 blur-3xl"
            style={{
              background: "radial-gradient(closest-side, color-mix(in srgb, var(--accent) 32%, transparent), transparent)",
            }}
            aria-hidden="true"
          />
          <div className="mx-auto grid max-w-[1180px] items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_540px] lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-[13px] font-semibold text-[var(--accent)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" /> {c.eyebrow}
              </p>
              <h1 className="mt-5 text-[36px] font-bold leading-[1.1] tracking-tight sm:text-[50px]">
                {c.title}
              </h1>
              <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-[var(--text-secondary)]">
                {c.sub}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-12 rounded-full px-6 text-[15px] shadow-[0_8px_22px_rgba(224,79,38,0.28)]">
                  <Link href="/interview">
                    <Mic aria-hidden="true" />
                    {c.cta[0]}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-6 text-[15px]">
                  <Link href="/cv-analyzer">{c.cta[1]}</Link>
                </Button>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-medium text-[var(--muted)]">
                {c.facts.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <HeroProductShowcase c={c} />
          </div>
        </section>

        {/* Tracks marquee */}
        <section className="border-b border-[var(--border)] bg-[var(--surface)]/60 py-5" aria-label={c.stripTitle}>
          <div className="relative overflow-hidden">
            <div className="anim-marquee flex w-max gap-10 whitespace-nowrap px-6" aria-hidden="true">
              {[...TRACK_IDS, ...TRACK_IDS, ...TRACK_IDS, ...TRACK_IDS].map((id, i) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                return (
                  <span key={i} className="flex items-center gap-2.5 text-[14px] font-medium text-[var(--text-secondary)]">
                    <Icon strokeWidth={1.75} className="h-4 w-4" style={{ color: m.solid }} />
                    {m.label[lang]}
                  </span>
                );
              })}
            </div>
            <ul className="sr-only">{TRACK_IDS.map((id) => <li key={id}>{TRACK_META[id].label[lang]}</li>)}</ul>
          </div>
        </section>

        {/* Feature rows with real SaaS UI cards */}
        {c.rows.map((r, i) => {
          const Icon = rowIcons[i];
          return (
            <section key={r.t} className="border-b border-[var(--border)]">
              <div
                className={`mx-auto grid max-w-[1180px] items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-20 ${
                  i % 2 ? "lg:[&>*:first-child]:order-2" : ""
                }`}
              >
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--accent)]">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {r.tag}
                  </span>
                  <h2 className="mt-4 text-[28px] font-bold leading-tight tracking-tight sm:text-[34px]">
                    {r.t}
                  </h2>
                  <p className="mt-3.5 max-w-md text-[15.5px] leading-relaxed text-[var(--text-secondary)]">
                    {r.d}
                  </p>
                  <ul className="mt-6 space-y-2.5">
                    {r.points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-[14.5px] font-medium text-[var(--text)]">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]">
                          <Check className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mx-auto w-full max-w-[520px]">{rowCards[i]}</div>
              </div>
            </section>
          );
        })}

        {/* 3 Steps */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1180px] px-4 py-16 sm:px-6 lg:py-20">
            <h2 className="text-[28px] font-bold tracking-tight sm:text-[32px]">{c.stepsTitle}</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {c.steps.map((s) => (
                <li key={s.n} className="surface-card p-6">
                  <span className="font-mono text-[32px] font-bold leading-none text-[var(--accent)]">{s.n}</span>
                  <h3 className="mt-3 text-[17px] font-semibold text-[var(--text)]">{s.title}</h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Tracks grid */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1180px] px-4 py-16 sm:px-6 lg:py-20">
            <h2 className="text-[28px] font-bold tracking-tight sm:text-[32px]">{c.tracks}</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TRACK_IDS.map((id) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                return (
                  <li key={id}>
                    <Link
                      href={`/questions?track=${id}`}
                      className="surface-card group flex items-center justify-between gap-3 p-5 transition-all hover:border-[var(--accent)]"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--surface-subtle)]">
                          <Icon strokeWidth={1.75} className="h-5 w-5" style={{ color: m.solid }} aria-hidden="true" />
                        </span>
                        <span className="text-[15px] font-semibold text-[var(--text)]">{m.label[lang]}</span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-[var(--muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent)]"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Clean Dark Architectural SaaS Closing Banner (zero AI slop) */}
        <section className="px-4 py-16 sm:px-6 lg:py-20">
          <div className="relative isolate mx-auto overflow-hidden rounded-[24px] border border-[#282a36] bg-[#12141c] px-6 py-14 text-white shadow-[var(--shadow-lg)] sm:px-14 sm:py-16 max-w-[1180px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 -z-10 h-[380px] w-[380px] rounded-full opacity-55 blur-3xl"
              style={{ background: "radial-gradient(closest-side, rgba(224, 79, 38, 0.55), transparent)" }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 opacity-20"
              style={{
                backgroundImage: "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            />
            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-[30px] font-bold leading-tight tracking-tight sm:text-[38px]">
                  {c.endTitle}
                </h2>
                <p className="mt-3 text-[15.5px] leading-relaxed text-[#a8afbf]">{c.endSub}</p>
              </div>
              <Button
                asChild
                size="lg"
                className="h-12 shrink-0 rounded-full bg-[#e04f26] px-7 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(224,79,38,0.4)] hover:bg-[#c9411b]"
              >
                <Link href="/interview">
                  {c.endCta}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-2 px-4 py-6 text-[13px] text-[var(--muted)] sm:px-6">
          <span className="flex items-center gap-2 font-semibold text-[var(--text)]">
            <BrandMark className="h-5 w-5" /> IntervAI
          </span>
          <span>IT Mock Interview &amp; ATS CV Platform</span>
        </div>
      </footer>
    </div>
  );
}
