import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Brain,
  Cloud,
  Database,
  Layout,
  Server,
  Shield,
} from "lucide-react";
import { IT_TRACK_LIST } from "@/config/tracks";
import { CODING_CHALLENGES } from "@/data/coding-challenges";
import { QUESTION_BANK } from "@/data/questions";
import { LEARNING_ROADMAPS } from "@/data/roadmaps";
import { ITTrackId } from "@/types";
import { BrandMark } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { HeroProductFrame } from "./HeroProductFrame";
import { RubricShowcaseSection } from "./RubricShowcaseSection";

const TRACK_VISUALS: Record<
  ITTrackId,
  {
    color: string;
    bg: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    topics: [string, string];
  }
> = {
  software: {
    color: "var(--t-backend)",
    bg: "var(--t-backend-bg)",
    icon: Server,
    topics: ["REST API & Database Indexing", "Redis Caching & Concurrency"],
  },
  frontend: {
    color: "var(--t-frontend)",
    bg: "var(--t-frontend-bg)",
    icon: Layout,
    topics: ["React / Next.js & Event Loop", "Core Web Vitals & State"],
  },
  cyber: {
    color: "var(--t-cyber)",
    bg: "var(--t-cyber-bg)",
    icon: Shield,
    topics: ["OWASP Top 10 (SQLi, SSRF, IDOR)", "SOC / SIEM & Incident Response"],
  },
  data: {
    color: "var(--t-data)",
    bg: "var(--t-data-bg)",
    icon: Database,
    topics: ["Window Functions & Star Schema", "ETL / ELT Pipelines & dbt"],
  },
  cloud: {
    color: "var(--t-cloud)",
    bg: "var(--t-cloud-bg)",
    icon: Cloud,
    topics: ["Docker, Kubernetes & Probes", "Zero-Downtime CI/CD & AWS"],
  },
  ai: {
    color: "var(--t-ai)",
    bg: "var(--t-ai-bg)",
    icon: Brain,
    topics: ["RAG, Hybrid Search & Reranking", "ML Metrics & Evaluation"],
  },
};

const WORKFLOW_STEPS = [
  {
    num: "1",
    color: "var(--brand)",
    title: "Tải CV PDF/DOCX & Đối sánh JD",
    desc: "Chấm điểm ATS theo 5 nhóm, chỉ ra kỹ năng còn thiếu và đề xuất viết lại từng dòng dự án có số liệu.",
    href: "/cv-analyzer",
    cta: "Chấm điểm CV",
    visual: (
      <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2 text-[11px]">
        <div className="flex items-center justify-between font-semibold text-[var(--text)]">
          <span>Điểm ATS</span>
          <span className="font-mono text-[var(--brand)]">88/100</span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
          <div className="h-full w-[88%] rounded-full bg-[var(--brand)]" />
        </div>
        <div className="flex gap-1.5 pt-0.5">
          <span className="rounded-[4px] bg-[var(--success-bg)] px-1.5 py-0.5 text-[var(--success)] font-medium">
            + Redis
          </span>
          <span className="rounded-[4px] bg-[var(--coral-soft)] px-1.5 py-0.5 text-[#c2410c] font-medium">
            Thiếu Kafka
          </span>
        </div>
      </div>
    ),
  },
  {
    num: "2",
    color: "var(--warm)",
    title: "Phỏng vấn giọng nói 2 chiều",
    desc: "Nói chuyện trực tiếp qua micro (Việt/Anh), AI hỏi bám sát dự án trong CV và tự hỏi vặn khi câu trả lời thiếu ý.",
    href: "/interview",
    cta: "Vào phòng phỏng vấn",
    visual: (
      <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2 text-[11px]">
        <div className="rounded-[4px] bg-[var(--surface)] border border-[var(--border)] px-2 py-1 text-[var(--text-secondary)] truncate">
          “Bạn tối ưu query 10 triệu dòng thế nào?”
        </div>
        <div className="flex items-center justify-between pt-0.5">
          <span className="rounded-[4px] bg-[var(--brand)] px-2 py-1 text-white font-medium">
            Composite Index + Cursor
          </span>
          <div className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
            {[40, 90, 55, 100, 70].map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-[1px] bg-[var(--warm)]"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
  },
  {
    num: "3",
    color: "var(--coral)",
    title: "Nhận báo cáo & Luyện Coding",
    desc: "Xem Radar 5 trục, tốc độ nói WPM, câu trả lời gợi ý và thực hành bài tập thuật toán trên Monaco Editor.",
    href: "/practice",
    cta: "Mở Coding & Đề thi",
    visual: (
      <div className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="font-medium text-[var(--text)]">Khung STAR</span>
          <div className="flex gap-1 font-mono font-bold">
            <span className="rounded-[3px] bg-[var(--brand)] px-1.5 text-white">S</span>
            <span className="rounded-[3px] bg-[var(--brand)] px-1.5 text-white">T</span>
            <span className="rounded-[3px] bg-[var(--brand)] px-1.5 text-white">A</span>
            <span className="rounded-[3px] bg-[var(--coral)] px-1.5 text-white">R</span>
          </div>
        </div>
        <div className="flex items-center justify-between text-[var(--muted)] pt-1">
          <span>Two Sum · O(n)</span>
          <span className="font-semibold text-[var(--success)]">4/4 Passed</span>
        </div>
      </div>
    ),
  },
];

// Flat solid multi-color waveform brand motif (repeats BrandMark language)
const WAVEFORM_MOTIF = [
  { h: 28, c: "var(--brand)" },
  { h: 52, c: "var(--warm)" },
  { h: 36, c: "var(--coral)" },
  { h: 64, c: "var(--t-backend)" },
  { h: 42, c: "var(--t-data)" },
  { h: 58, c: "var(--brand)" },
  { h: 30, c: "var(--t-frontend)" },
  { h: 48, c: "var(--warm)" },
  { h: 24, c: "var(--t-cloud)" },
];

export function LandingView() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <BrandMark className="h-7 w-7" />
            <span className="text-[16px] font-bold tracking-tight text-[var(--text)]">
              IntervAI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[var(--text-secondary)]">
            <Link
              href="/interview"
              className="hover:text-[var(--brand)] transition-colors duration-150"
            >
              Phỏng vấn
            </Link>
            <Link
              href="/cv-analyzer"
              className="hover:text-[var(--brand)] transition-colors duration-150"
            >
              Kiểm tra CV
            </Link>
            <Link
              href="/roadmaps"
              className="hover:text-[var(--brand)] transition-colors duration-150"
            >
              Lộ trình IT
            </Link>
            <Link
              href="/practice"
              className="hover:text-[var(--brand)] transition-colors duration-150"
            >
              Đề thi & Coding
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-[13px] font-semibold text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors duration-150"
            >
              Dashboard
            </Link>
            <Link
              href="/interview"
              className="rounded-[6px] bg-[var(--brand)] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors duration-150"
            >
              Bắt đầu ngay
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — Immediate 2-Column Split with Bold Type & Waveform Brand Motif */}
      <section className="relative overflow-hidden border-b border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              {/* Flat multi-color waveform brand motif */}
              <div className="flex items-end gap-1.5 h-8" aria-hidden="true">
                {WAVEFORM_MOTIF.map((bar, idx) => (
                  <span
                    key={idx}
                    className="w-2 rounded-[2px]"
                    style={{
                      height: `${Math.round(bar.h * 0.5)}px`,
                      backgroundColor: bar.c,
                    }}
                  />
                ))}
              </div>

              <h1 className="text-[40px] sm:text-[52px] font-bold tracking-tight leading-[1.08] text-[var(--ink)]">
                Luyện phỏng vấn IT bằng giọng nói và{" "}
                <span className="text-[var(--brand)]">nâng cấp CV</span>.
              </h1>

              <p className="text-[16px] text-[var(--text-secondary)] leading-relaxed max-w-lg">
                Từ Intern, Fresher đến Senior ở 6 chuyên ngành IT. Tải CV
                PDF/DOCX lên để tìm kỹ năng thiếu, vào phòng phỏng vấn nói
                chuyện trực tiếp và nhận báo cáo chấm điểm chi tiết.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/interview"
                  className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--brand)] px-6 py-3 text-[15px] font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors duration-150"
                >
                  <span>Mở phòng phỏng vấn</span>
                  <ArrowRight strokeWidth={2} className="h-4 w-4" />
                </Link>
                <Link
                  href="/cv-analyzer"
                  className="inline-flex items-center gap-2 rounded-[8px] border-2 border-[var(--ink)] bg-[var(--surface)] px-5 py-2.5 text-[15px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors duration-150"
                >
                  <span>Chấm điểm CV (ATS)</span>
                </Link>
              </div>

              {/* 3 Large Colored Real Numbers (sourced from repo datasets) */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[var(--border)] max-w-md">
                <div>
                  <p className="text-[32px] font-bold leading-none text-[var(--brand)]">
                    {LEARNING_ROADMAPS.length}
                  </p>
                  <p className="text-[13px] font-medium text-[var(--text-secondary)] mt-1.5">
                    Lộ trình IT
                  </p>
                </div>
                <div>
                  <p className="text-[32px] font-bold leading-none text-[var(--warm)]">
                    {QUESTION_BANK.length}
                  </p>
                  <p className="text-[13px] font-medium text-[var(--text-secondary)] mt-1.5">
                    Câu hỏi chuẩn hóa
                  </p>
                </div>
                <div>
                  <p className="text-[32px] font-bold leading-none text-[var(--coral)]">
                    {CODING_CHALLENGES.length}
                  </p>
                  <p className="text-[13px] font-medium text-[var(--text-secondary)] mt-1.5">
                    Bài tập Coding
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Prominent Product Mockup right in the Hero */}
            <div className="lg:col-span-6">
              <HeroProductFrame />
            </div>
          </div>
        </div>
      </section>

      {/* 6 IT Tracks — Vibrant 6-Card Colored Grid (replaces gray table) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--ink)]">
              Chọn đúng chuyên ngành IT của bạn
            </h2>
            <p className="text-[15px] text-[var(--text-secondary)] mt-1.5">
              Mỗi chuyên ngành có bộ từ khóa ATS, câu hỏi tình huống và bài ôn
              tập riêng từ Intern đến Senior.
            </p>
          </div>
          <Link
            href="/roadmaps"
            className="text-[14px] font-semibold text-[var(--brand)] hover:underline inline-flex items-center gap-1"
          >
            Xem toàn bộ lộ trình <ArrowRight strokeWidth={2} className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {IT_TRACK_LIST.map((track) => {
            const vis = TRACK_VISUALS[track.id];
            const Icon = vis.icon;
            return (
              <div
                key={track.id}
                className="rounded-[10px] border border-[var(--border)] p-5 flex flex-col justify-between space-y-5 transition-transform duration-150 hover:-translate-y-0.5"
                style={{ backgroundColor: vis.bg }}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-[8px] text-white"
                      style={{ backgroundColor: vis.color }}
                    >
                      <Icon strokeWidth={2} className="h-5 w-5" />
                    </div>
                    <span
                      className="text-[12px] font-bold"
                      style={{ color: vis.color }}
                    >
                      {track.shortName}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[17px] font-bold text-[var(--ink)]">
                      {track.name}
                    </h3>
                    <ul className="mt-2.5 space-y-1.5 text-[13px] text-[var(--text-secondary)]">
                      {vis.topics.map((topic) => (
                        <li key={topic} className="flex items-center gap-2">
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: vis.color }}
                          />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <Link
                    href={`/roadmaps?track=${track.id}`}
                    className="flex-1 text-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors duration-150"
                  >
                    Lộ trình
                  </Link>
                  <Link
                    href="/interview"
                    className="flex-1 text-center rounded-[6px] px-3 py-2 text-[13px] font-semibold text-white transition-opacity duration-150 hover:opacity-90"
                    style={{ backgroundColor: vis.color }}
                  >
                    Phỏng vấn
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full-Width Dark Teal Rubric Showcase Section */}
      <RubricShowcaseSection />

      {/* 3-Step Horizontal Row with Big Colored Circles & Miniature Previews */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 space-y-8">
        <div className="max-w-xl">
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--ink)]">
            Ba bước chuẩn bị trước khi đi phỏng vấn thật
          </h2>
          <p className="text-[15px] text-[var(--text-secondary)] mt-1.5">
            Mọi bước đều kết nối dữ liệu với nhau: CV bạn tải lên được dùng
            ngay trong phòng phỏng vấn.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {WORKFLOW_STEPS.map((step) => (
            <div
              key={step.num}
              className="surface-card p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[16px] font-bold text-white"
                  style={{ backgroundColor: step.color }}
                >
                  {step.num}
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-[17px] font-bold text-[var(--ink)]">
                    {step.title}
                  </h3>
                  <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                {step.visual}
              </div>

              <Link
                href={step.href}
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold hover:underline"
                style={{ color: step.color }}
              >
                <span>{step.cta}</span>
                <ArrowRight strokeWidth={2} className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[var(--muted)]">
          <div className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-semibold text-[var(--text)]">IntervAI</span>
            <span>· Nền tảng ôn luyện phỏng vấn IT</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/dashboard" className="hover:text-[var(--text)]">
              Dashboard
            </Link>
            <Link href="/practice" className="hover:text-[var(--text)]">
              Coding Arena
            </Link>
            <Link href="/settings" className="hover:text-[var(--text)]">
              Cài đặt AI (Qwen3.8 / Gemini)
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
