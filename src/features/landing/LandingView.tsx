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

const WAVE = [22, 40, 64, 88, 56, 100, 74, 92, 48, 70, 36, 58, 82, 44, 26, 52, 78, 60, 34, 20];

/** A faithful, scaled-down picture of the real interview room. */
function AppShot({ c }: { c: Copy }) {
  const nav = ["Tổng quan", "Phỏng vấn thử", "Chấm CV", "Lộ trình", "Ngân hàng câu hỏi"];
  return (
    <div className="overflow-hidden rounded-[12px] border border-black/10 bg-[var(--bg)] text-left shadow-[0_40px_80px_-30px_rgba(0,0,0,0.55)] dark:border-white/10" aria-hidden="true">
      <div className="grid grid-cols-[150px_1fr] md:grid-cols-[180px_1fr]">
        {/* sidebar */}
        <div className="hidden border-r border-[var(--border)] bg-[var(--sidebar-bg)] p-3 sm:block">
          <div className="flex items-center gap-2 px-1 pb-4">
            <BrandMark className="h-5 w-5" />
            <span className="font-display text-[15px]">IntervAI</span>
          </div>
          <p className="label-mono px-1 !text-[9px]">{c.you === "Bạn" ? "Luyện tập" : "Practice"}</p>
          <ul className="mt-1.5 space-y-0.5 text-[11px]">
            {nav.map((n, i) => (
              <li key={n} className={`relative rounded-[5px] px-2 py-1.5 ${i === 1 ? "bg-[var(--sidebar-surface)] text-[var(--text)]" : "text-[var(--muted)]"}`}>
                {i === 1 && <span className="absolute -left-3 inset-y-1 w-[2px] bg-[var(--accent)]" />}
                {n}
              </li>
            ))}
          </ul>
        </div>
        {/* main */}
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
            <div>
              <p className="label-mono !text-[9px]">Junior · Minh Anh</p>
              <p className="font-display text-[15px] leading-tight">{c.sheet.head.split("·")[0].trim() === "Bản ghi" ? "Phỏng vấn Backend" : "Backend interview"}</p>
            </div>
            <p className="font-mono text-[10.5px] text-[var(--text-secondary)]">{c.sheet.q} <span className="text-[var(--accent)]">· {c.lines[2].tag}</span> · 08:14</p>
          </div>
          <div className="grid gap-3 p-3 md:grid-cols-[1fr_210px]">
            <div className="border border-[var(--border)] bg-[var(--surface)]">
              <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-[var(--border-strong)] font-mono text-[9px]">MA</span>
                <span className="text-[11px]">Minh Anh <span className="text-[var(--muted)]">· Staff Engineer</span></span>
                <span className="ml-auto flex items-center gap-1.5 font-mono text-[9.5px] text-[var(--text-secondary)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] anim-rec-blink" />
                  {c.you === "Bạn" ? "đang nói" : "speaking"}
                </span>
              </div>
              <div className="px-4 py-5">
                <p className="label-mono !text-[9px]">{c.you === "Bạn" ? "Câu hỏi hiện tại" : "Current question"}</p>
                <p className="font-display mt-2 text-[17px] leading-snug sm:text-[19px]">{c.lines[2].text}</p>
                <div className="mt-5 flex h-7 items-center gap-[3px]">
                  {WAVE.map((h, i) => (
                    <span key={i} className="anim-wave w-[3px] bg-[var(--accent)]" style={{ height: `${h}%`, animationDelay: `${i * 0.06}s` }} />
                  ))}
                </div>
              </div>
              <div className="flex gap-1.5 border-t border-[var(--border)] px-3 py-2 text-[10px] text-[var(--text-secondary)]">
                {(c.you === "Bạn" ? ["Nói", "Gợi ý", "Bỏ qua"] : ["Speak", "Hint", "Skip"]).map((b) => (
                  <span key={b} className="rounded-[4px] border border-[var(--border)] px-2 py-1">{b}</span>
                ))}
                <span className="ml-auto rounded-[4px] border border-[var(--border)] px-2 py-1">{c.you === "Bạn" ? "Kết thúc" : "End"}</span>
              </div>
            </div>
            <div className="hidden flex-col gap-3 md:flex">
              <div className="border border-[var(--border)] bg-[var(--surface)] p-2.5">
                <div className="flex justify-between font-mono text-[9.5px] text-[var(--muted)]"><span>{c.you === "Bạn" ? "TIẾN ĐỘ" : "PROGRESS"}</span><span>2/5</span></div>
                <div className="mt-2 flex gap-1">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-[3px] flex-1" style={{ background: i === 0 ? "var(--text-secondary)" : i === 1 ? "var(--accent)" : "var(--border)" }} />)}</div>
              </div>
              <div className="flex-1 space-y-2.5 border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[10.5px] leading-snug">
                <div><p className="font-mono text-[8.5px] text-[var(--accent)]">MINH ANH</p><p>{c.lines[0].text}</p></div>
                <div className="border-l-2 border-[var(--border-strong)] pl-2"><p className="font-mono text-[8.5px] text-[var(--muted)]">{c.you.toUpperCase()}</p><p className="text-[var(--text-secondary)]">{c.lines[1].text}</p></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Small pictures for the four steps of the loop. */
function StepVisual({ i }: { i: number }) {
  if (i === 0) {
    const rows: [string, number][] = [["Kafka", 0], ["Node.js", 50], ["Go", 50], ["SQL", 100]];
    return (
      <div className="space-y-2.5">
        {rows.map(([t, v]) => (
          <div key={t} className="grid grid-cols-[56px_1fr_28px] items-center gap-2 font-mono text-[10.5px]">
            <span className="text-[var(--text-secondary)]">{t}</span>
            <span className="h-[6px] bg-[var(--border)]"><span className="block h-full" style={{ width: `${Math.max(4, v)}%`, background: tone(v) }} /></span>
            <span className="text-right" style={{ color: tone(v) }}>{v / 50}/2</span>
          </div>
        ))}
      </div>
    );
  }
  if (i === 1) {
    const mods = ["Node.js memory", "Kafka producer", "Go concurrency"];
    return (
      <ol className="relative space-y-3 pl-5">
        <span className="absolute bottom-1 left-[5px] top-1 w-px bg-[var(--border-strong)]" />
        {mods.map((m, k) => (
          <li key={m} className="relative text-[12px]">
            <span className="absolute -left-5 top-[3px] h-[11px] w-[11px] rounded-full border-2" style={{ borderColor: k === 0 ? "var(--accent)" : "var(--border-strong)", background: k === 0 ? "var(--accent)" : "var(--surface)" }} />
            <span className="font-mono text-[10px] text-[var(--muted)]">T{k + 1} </span>
            <span className={k === 0 ? "text-[var(--text)]" : "text-[var(--text-secondary)]"}>{m}</span>
          </li>
        ))}
      </ol>
    );
  }
  if (i === 2) {
    return (
      <div className="space-y-2.5 text-[11.5px] leading-snug">
        <p className="w-[88%] rounded-[6px] bg-[var(--surface)] px-2.5 py-2 text-[var(--text)]">Giả sử broker chậm, <span className="text-[var(--accent)]">acks=all</span> ảnh hưởng gì?</p>
        <p className="ml-auto w-[78%] rounded-[6px] border border-[var(--border)] px-2.5 py-2 text-[var(--text-secondary)]">Producer chờ đủ replica xác nhận…</p>
        <div className="flex h-5 items-center gap-[2px]">
          {WAVE.slice(0, 14).map((h, k) => <span key={k} className="anim-wave w-[2px] bg-[var(--success)]" style={{ height: `${h}%`, animationDelay: `${k * 0.07}s` }} />)}
        </div>
      </div>
    );
  }
  const rows: [string, string, string][] = [["Kafka", "0", "↑ 1"], ["Node.js memory", "73", "↓ 3"], ["Go concurrency", "—", "2"]];
  return (
    <table className="w-full font-mono text-[10.5px]">
      <tbody>
        {rows.map(([t, s, p], k) => (
          <tr key={t} className="border-b border-[var(--border)] last:border-0">
            <td className="py-1.5 text-[var(--text-secondary)]">{t}</td>
            <td className="py-1.5 text-right" style={{ color: s === "—" ? "var(--muted)" : tone(Number(s)) }}>{s}</td>
            <td className={`py-1.5 pl-3 text-right ${k === 0 ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>{p}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
          <aside className="mt-3 border-l-2 border-[var(--accent)] pl-3 text-[12.5px]">
            <span className="font-mono font-semibold text-[var(--accent)]">{c.note.score}</span>
            <span className="text-[var(--text-secondary)]"> · {c.note.miss}</span>
          </aside>
        </div>
        <div className="rounded-[8px] bg-[var(--surface-subtle)] p-3.5">
          <p className="label-mono !text-[var(--accent)]">{c.ai} · {c.lines[2].tag}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-[var(--text)]">{c.lines[2].text}</p>
          <div className="mt-3 flex h-5 items-center gap-[2px]" aria-hidden="true">
            {WAVE.map((h, i) => <span key={i} className="anim-wave w-[2px] bg-[var(--accent)]" style={{ height: `${h}%`, animationDelay: `${i * 0.06}s` }} />)}
          </div>
        </div>
      </div>
      <div className="border-t border-[var(--border)] px-5 py-2.5 font-mono text-[11px] text-[var(--muted)]">{c.followDepth}</div>
    </div>
  );
}

function CvCard({ c }: { c: Copy }) {
  return (
    <div className="grid border border-[var(--border-strong)] bg-[var(--surface)] sm:grid-cols-[1fr_190px]">
      {/* a page of the CV with the weak line marked */}
      <div className="border-b border-[var(--border)] p-5 sm:border-b-0 sm:border-r" aria-hidden="true">
        <p className="truncate font-mono text-[11px] text-[var(--muted)]">{c.cvFile}</p>
        <div className="mt-3 rounded-[4px] bg-[#f6f4ef] p-4 text-[#1a1916] shadow-sm">
          <div className="h-2.5 w-24 bg-[#1a1916]" />
          <div className="mt-1.5 h-1.5 w-36 bg-[#c9c4b8]" />
          <div className="mt-4 h-1.5 w-16 bg-[#8a8478]" />
          {[92, 80, 86].map((w, i) => <div key={i} className="mt-1.5 h-1.5 bg-[#d8d3c8]" style={{ width: `${w}%` }} />)}
          <div className="relative mt-2 rounded-[2px] bg-[#ffd9cc] px-1.5 py-1 text-[10px] leading-snug">
            <span className="line-through decoration-[var(--danger)]">{c.cvLine}</span>
            <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--danger)] text-[9px] font-bold text-white">1</span>
          </div>
          {[74, 88].map((w, i) => <div key={i} className="mt-1.5 h-1.5 bg-[#d8d3c8]" style={{ width: `${w}%` }} />)}
          <div className="mt-4 h-1.5 w-20 bg-[#8a8478]" />
          {[66, 90].map((w, i) => <div key={i} className="mt-1.5 h-1.5 bg-[#d8d3c8]" style={{ width: `${w}%` }} />)}
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-[var(--text)]"><span className="font-mono text-[var(--accent)]">1 →</span> {c.cvRewrite}</p>
      </div>
      <div className="flex flex-col p-5">
        <p className="label-mono">ATS</p>
        <p className="font-display mt-1 text-[44px] leading-none num">74</p>
        <dl className="mt-auto space-y-2.5 pt-5">
          {c.crit.map(([label, score]) => (
            <div key={label} className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <dt className="text-[var(--text-secondary)]">{label}</dt>
                <dd className="font-mono num" style={{ color: tone(score) }}>{score}</dd>
              </div>
              <Bar value={score} />
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Radar({ values }: { values: number[] }) {
  const n = values.length;
  const pt = (v: number, k: number, r = 70) => {
    const a = (Math.PI * 2 * k) / n - Math.PI / 2;
    return [90 + Math.cos(a) * r * (v / 100), 90 + Math.sin(a) * r * (v / 100)];
  };
  return (
    <svg viewBox="0 0 180 180" className="h-[170px] w-[170px]" aria-hidden="true">
      {[25, 50, 75, 100].map((lv) => (
        <polygon key={lv} points={values.map((_, k) => pt(lv, k).join(",")).join(" ")} fill="none" stroke="var(--border)" />
      ))}
      {values.map((_, k) => <line key={k} x1="90" y1="90" x2={pt(100, k)[0]} y2={pt(100, k)[1]} stroke="var(--border)" />)}
      <polygon points={values.map((v, k) => pt(v, k).join(",")).join(" ")} fill="color-mix(in srgb, var(--accent) 22%, transparent)" stroke="var(--accent)" strokeWidth="1.5" />
      {values.map((v, k) => <circle key={k} cx={pt(v, k)[0]} cy={pt(v, k)[1]} r="2.5" fill="var(--accent)" />)}
    </svg>
  );
}

function ReportCard({ c }: { c: Copy }) {
  return (
    <div className="border border-[var(--border-strong)] bg-[var(--surface)]">
      <div className="grid items-center gap-2 border-b border-[var(--border)] p-5 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="label-mono">{c.total}</p>
          <p className="font-display mt-1 text-[52px] leading-none num">58<span className="text-[16px] text-[var(--muted)]">/100</span></p>
          <dl className="mt-4 space-y-2.5">
            {c.rep.map(([label, score]) => (
              <div key={label} className="space-y-1">
                <div className="flex justify-between text-[12px]">
                  <dt className="text-[var(--text-secondary)]">{label}</dt>
                  <dd className="font-mono num" style={{ color: tone(score) }}>{score}</dd>
                </div>
                <Bar value={score} />
              </div>
            ))}
          </dl>
        </div>
        <div className="justify-self-center"><Radar values={[82, 64, 30, 70, 55]} /></div>
      </div>
      <div className="p-5">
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
  const vi = lang !== "en";
  const cards = [<InterviewCard key="iv" c={c} />, <CvCard key="cv" c={c} />, <ReportCard key="rp" c={c} />];
  const stats = vi
    ? [["6", "hướng nghề IT"], ["4", "cấp độ, Intern → Senior"], ["0", "câu hỏi soạn sẵn"], ["2", "ngôn ngữ, Việt / Anh"]]
    : [["6", "tech tracks"], ["4", "levels, Intern → Senior"], ["0", "scripted questions"], ["2", "languages, VI / EN"]];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]">
      <TopBar c={c} />
      <main>
        {/* Hero */}
        <section>
          <div className="mx-auto max-w-[1160px] px-5 pt-16 text-center sm:px-8 lg:pt-24">
            <p className="label-mono">{c.eyebrow}</p>
            <h1 className="font-display mx-auto mt-5 max-w-4xl text-[44px] leading-[1.08] sm:text-[68px]">
              {c.titleA} <span className="text-[var(--accent)]">{c.titleB}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-[16.5px] leading-relaxed text-[var(--text-secondary)]">{c.sub}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="h-11 px-5 text-[14.5px]">
                <Link href="/onboarding">{c.cta[0]}<ArrowRight aria-hidden="true" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11 px-5 text-[14.5px]">
                <Link href="/interview">{c.cta[1]}</Link>
              </Button>
            </div>
          </div>

          {/* Product shot on a soft accent glow over a faint grid */}
          <div className="relative mx-auto mt-14 max-w-[1160px] px-5 sm:px-8 lg:mt-16">
            <div className="pointer-events-none absolute inset-x-0 -top-10 bottom-0" aria-hidden="true">
              <div
                className="absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
                  backgroundSize: "56px 56px",
                  maskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 30%, transparent 75%)",
                  WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 30%, transparent 75%)",
                }}
              />
              <div
                className="absolute left-1/2 top-6 h-[420px] w-[80%] -translate-x-1/2 rounded-full opacity-35 blur-[90px]"
                style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }}
              />
            </div>
            <div className="relative px-4 pb-10 sm:px-12 sm:pb-14 lg:px-20">
              <AppShot c={c} />
              <div className="absolute bottom-16 right-0 hidden w-[250px] border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-left shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] lg:block" aria-hidden="true">
                <p className="label-mono">{vi ? "Chấm câu vừa rồi" : "Last answer"}</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-[34px] leading-none text-[var(--accent)]">6</span>
                  <span className="text-[13px] text-[var(--muted)]">/10</span>
                </p>
                <p className="mt-2 text-[12.5px] leading-snug text-[var(--text-secondary)]">{c.note.good} <span className="text-[var(--text)]">{c.note.miss}</span></p>
              </div>
            </div>
          </div>
        </section>

        {/* Numbers */}
        <section className="mt-10 border-y border-[var(--border)]">
          <dl className="mx-auto grid max-w-[1160px] grid-cols-2 px-5 sm:px-8 lg:grid-cols-4">
            {stats.map(([n, label], i) => (
              <div key={label} className={`py-10 ${i % 2 ? "pl-6" : ""} ${i > 0 ? "lg:border-l lg:pl-8" : ""} ${i % 2 ? "border-l" : ""} border-[var(--border)]`}>
                <dt className="sr-only">{label}</dt>
                <dd>
                  <span className="font-display block text-[56px] leading-none">{n}</span>
                  <span className="mt-2 block text-[13.5px] text-[var(--text-secondary)]">{label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* The loop */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-24">
            <p className="label-mono">{c.flowLabel}</p>
            <h2 className="font-display mt-3 max-w-2xl text-[34px] leading-tight sm:text-[44px]">{c.flowTitle}</h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {c.flow.map((s, i) => (
                <li key={s.n} className="flex flex-col overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)]">
                  <div className="flex h-[150px] flex-col justify-center border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5">
                    <StepVisual i={i} />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <span className="font-mono text-[12px] text-[var(--accent)]">{s.n}</span>
                    <h3 className="text-[16px] font-semibold">{s.t}</h3>
                    <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Feature rows */}
        {c.rows.map((r, i) => (
          <section key={r.t} className={`border-b border-[var(--border)] ${i === 1 ? "bg-[var(--surface)]" : ""}`}>
            <div className={`mx-auto grid max-w-[1160px] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-24 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
              <div>
                <p className="label-mono">{String(i + 1).padStart(2, "0")} · {r.tag}</p>
                <h2 className="font-display mt-3 text-[32px] leading-tight sm:text-[40px]">{r.t}</h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--text-secondary)]">{r.d}</p>
                <ul className="mt-6 max-w-md divide-y divide-[var(--border)] border-y border-[var(--border)]">
                  {r.points.map((p) => (
                    <li key={p} className="flex items-center gap-3 py-2.5 text-[14px] text-[var(--text)]">
                      <span className="h-1.5 w-1.5 bg-[var(--accent)]" aria-hidden="true" />{p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="w-full max-w-[540px] lg:justify-self-end">{cards[i]}</div>
            </div>
          </section>
        ))}

        {/* Tracks */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-24">
            <p className="label-mono">{c.tracks}</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TRACK_IDS.map((id) => {
                const m = TRACK_META[id];
                const Icon = m.icon;
                return (
                  <li key={id}>
                    <Link href={`/questions?track=${id}`} className="group flex items-center gap-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-strong)]">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px]"
                        style={{ background: `color-mix(in srgb, ${m.solid} 16%, transparent)`, color: m.solid }}
                      >
                        <Icon strokeWidth={1.7} className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="flex-1 text-[15px]">{m.label[lang]}</span>
                      <ArrowUpRight className="h-4 w-4 text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Close on colour */}
        <section className="px-5 py-16 sm:px-8 lg:py-20">
          <div className="relative mx-auto max-w-[1160px] overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-8 py-14 text-[var(--text)] sm:px-14 sm:py-16">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-[360px] w-[520px] rounded-full opacity-30 blur-[80px]"
              style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }}
              aria-hidden="true"
            />
            <div className="absolute -right-6 top-1/2 hidden h-24 -translate-y-1/2 items-center gap-[5px] text-[var(--accent)] opacity-40 md:flex" aria-hidden="true">
              {WAVE.map((h, i) => <span key={i} className="anim-wave w-[5px] bg-current" style={{ height: `${h}%`, animationDelay: `${i * 0.07}s` }} />)}
            </div>
            <div className="relative max-w-xl">
              <h2 className="font-display text-[38px] leading-tight sm:text-[50px]">{c.endTitle}</h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-[var(--text-secondary)]">{c.endSub}</p>
              <Button asChild size="lg" className="mt-8 h-11 px-6 text-[14.5px]">
                <Link href="/onboarding">{c.endCta}<ArrowRight aria-hidden="true" /></Link>
              </Button>
            </div>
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
