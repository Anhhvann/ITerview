"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Mic,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { CAREER_LEVELS, IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { CVAnalysis, CareerLevel, ITTrackId } from "@/types";
import {
  Badge,
  Button,
  ProgressBar,
  ScoreRing,
  SurfaceCard,
} from "@/components/ui/primitives";

const SAMPLE_CV = `NGUYEN MINH KHANG
Backend Software Engineer (Junior) | GitHub: github.com/minhkhang-dev | Email: khang.dev@gmail.com

SUMMARY
Kỹ sư phần mềm với 1.5 năm kinh nghiệm xây dựng REST API bằng Node.js, TypeScript, Spring Boot và PostgreSQL.

TECHNICAL SKILLS
- Languages: TypeScript, JavaScript, Java, SQL
- Backend: Node.js, NestJS, Spring Boot, REST API, JWT, OAuth2
- Database & Cache: PostgreSQL, MySQL, Redis
- Tools: Docker, Git, GitHub Actions, Linux

PROJECTS
1. E-Commerce Order & Payment Platform
- Xây dựng hệ thống REST API xử lý đơn hàng và thanh toán bằng NestJS và PostgreSQL.
- Tích hợp Redis caching cho danh mục sản phẩm, giúp giảm 45% thời gian phản hồi API (từ 520ms xuống 285ms).
- Triển khai xác thực JWT kết hợp Refresh Token Rotation.

2. Real-time Log Monitoring Service
- Phát triển service thu thập log bằng Node.js và Docker cho nhóm 15 developer.
- Thiết kế composite index trong PostgreSQL giúp tối ưu truy vấn lịch sử.

EDUCATION
Đại học Công nghệ Thông tin — Cử nhân Khoa học Máy tính (GPA 3.4/4.0)`;

export function CVAnalyzerView() {
  const {
    profile,
    cvHistory,
    activeCvId,
    addCVAnalysis,
    deleteCVAnalysis,
    setActiveCvId,
    aiConfig,
  } = useAppStore();

  const [track, setTrack] = useState<ITTrackId>(profile.targetTrack);
  const [level, setLevel] = useState<CareerLevel>(profile.targetLevel);
  const [file, setFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState("");
  const [jdText, setJdText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedAnalysis: CVAnalysis | null =
    cvHistory.find((c) => c.id === activeCvId) || cvHistory[0] || null;

  const handleAnalyze = async () => {
    if (!file && cvText.trim().length < 25) {
      setError(
        "Vui lòng chọn file CV (PDF/DOCX) hoặc dán nội dung CV (hoặc bấm Điền CV mẫu)."
      );
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (cvText.trim()) formData.append("cvText", cvText.trim());
      if (jdText.trim()) formData.append("jdText", jdText.trim());
      formData.append("track", track);
      formData.append("level", level);
      formData.append("aiProvider", aiConfig.provider);
      if (aiConfig.apiKey) formData.append("aiApiKey", aiConfig.apiKey);
      if (aiConfig.baseUrl) formData.append("aiBaseUrl", aiConfig.baseUrl);
      if (aiConfig.model) formData.append("aiModel", aiConfig.model);

      const res = await fetch("/api/v1/cv/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể phân tích CV.");
        return;
      }
      addCVAnalysis(data as CVAnalysis);
    } catch {
      setError("Lỗi kết nối khi phân tích CV. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
            Chấm điểm CV chuẩn ATS & Đối sánh JD
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-0.5">
            Đọc file PDF/DOCX, tính điểm ATS theo 5 tiêu chí, phát hiện Skill Gap và gợi ý viết lại câu mô tả.
          </p>
        </div>
        {selectedAnalysis && (
          <Link
            href={`/interview?cvId=${selectedAnalysis.id}`}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)] transition-colors duration-150"
          >
            <Mic strokeWidth={1.75} className="h-4 w-4" />
            <span>Phỏng vấn dựa trên CV này</span>
            <ArrowRight strokeWidth={1.75} className="h-4 w-4" />
          </Link>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Input Form */}
        <SurfaceCard className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              Tải CV & Chọn vị trí
            </h2>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setCvText(SAMPLE_CV);
                setError(null);
              }}
              className="text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              Điền CV mẫu IT
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Chuyên ngành IT
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as ITTrackId)}
                className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              >
                {IT_TRACK_LIST.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Cấp bậc ứng tuyển
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as CareerLevel)}
                className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              >
                {CAREER_LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label} ({l.years})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] p-5 text-center hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer">
            <UploadCloud strokeWidth={1.75} className="h-6 w-6 text-[var(--muted)] mb-1.5" />
            <p className="text-[13px] font-medium text-[var(--text)]">
              {file ? file.name : "Chọn file CV (PDF, DOCX, TXT)"}
            </p>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              Tối đa 5MB · Trích xuất văn bản trên server
            </p>
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0] || null;
                setFile(picked);
                if (picked) setError(null);
              }}
            />
          </label>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Hoặc dán trực tiếp nội dung CV
            </label>
            <textarea
              rows={5}
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="Dán nội dung CV của bạn vào đây..."
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Mô tả công việc / JD mục tiêu (Tuỳ chọn)
            </label>
            <textarea
              rows={3}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Dán JD để tính tỷ lệ khớp và kỹ năng còn thiếu..."
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-[6px] bg-[var(--danger-bg)] border border-[var(--danger-border)] p-3 text-[12px] text-[var(--danger)]">
              {error}
            </div>
          )}

          <Button
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang phân tích CV...
              </>
            ) : (
              "Phân tích & Chấm điểm CV"
            )}
          </Button>

          <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3 text-[12px] text-[var(--muted)] flex items-start gap-2">
            <ShieldCheck strokeWidth={1.75} className="h-4 w-4 text-[var(--brand)] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[var(--text)]">Quyền riêng tư:</strong> CV
              là dữ liệu cá nhân, chỉ lưu cục bộ trên trình duyệt, không ghi log
              ra file và không dùng để huấn luyện AI. Bạn có thể xóa bất cứ lúc
              nào.
            </span>
          </div>

          {cvHistory.length > 0 && (
            <div className="pt-3 border-t border-[var(--border)]">
              <p className="text-[12px] font-medium text-[var(--muted)] mb-2">
                CV đã lưu ({cvHistory.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {cvHistory.map((item) => (
                  <div
                    key={item.id}
                    className={`inline-flex items-center gap-1 rounded-[4px] border text-[12px] transition-colors duration-150 ${
                      item.id === selectedAnalysis?.id
                        ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)] font-medium"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCvId(item.id)}
                      className="px-2.5 py-1 cursor-pointer"
                    >
                      {item.fileName.slice(0, 18)} · {item.atsScore}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCVAnalysis(item.id)}
                      title="Xóa CV này"
                      aria-label={`Xóa ${item.fileName}`}
                      className="pr-2 py-1 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SurfaceCard>

        {/* Right: Analysis Result */}
        <div className="lg:col-span-7 space-y-5">
          {!selectedAnalysis ? (
            <SurfaceCard className="p-10 text-center flex flex-col items-center justify-center min-h-[480px]">
              <FileText strokeWidth={1.5} className="h-10 w-10 text-[var(--muted)] mb-3" />
              <h3 className="text-[16px] font-semibold text-[var(--text)]">
                Chưa có báo cáo phân tích CV
              </h3>
              <p className="text-[13px] text-[var(--muted)] max-w-md mt-1.5">
                Tải file PDF/DOCX ở cột bên trái hoặc bấm “Điền CV mẫu IT” để xem điểm ATS, danh sách Skill Gap và hướng dẫn viết lại từng mục.
              </p>
            </SurfaceCard>
          ) : (
            <>
              {/* Score Overview */}
              <SurfaceCard className="p-5">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <ScoreRing score={selectedAnalysis.atsScore} label="ATS /100" />
                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <Badge variant="neutral">{selectedAnalysis.fileName}</Badge>
                      <Badge variant="accent">
                        Khớp JD: {selectedAnalysis.jdMatchScore}%
                      </Badge>
                      <Badge variant="neutral">
                        {selectedAnalysis.engineUsed}
                      </Badge>
                    </div>
                    <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
                      {selectedAnalysis.summary}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-5 border-t border-[var(--border)]">
                  {selectedAnalysis.categoryScores.map((cat) => (
                    <div key={cat.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[var(--text)]">
                          {cat.label}
                        </span>
                        <span className="font-mono font-semibold text-[var(--text)]">
                          {cat.score}/100
                        </span>
                      </div>
                      <ProgressBar value={cat.score} />
                      <p className="text-[12px] text-[var(--muted)]">
                        {cat.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              </SurfaceCard>

              {/* Skill Gap */}
              <SurfaceCard className="p-5 space-y-4">
                <h3 className="text-[15px] font-semibold text-[var(--text)]">
                  Phân tích kỹ năng (Skill Gap)
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-[6px] bg-[var(--success-bg)] border border-[var(--success-border)] p-4">
                    <p className="text-[12px] font-semibold text-[var(--success)] mb-2 flex items-center gap-1.5">
                      <CheckCircle2 strokeWidth={1.75} className="h-4 w-4" />
                      Kỹ năng có trong CV
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedAnalysis.detectedSkills.map((s) => (
                        <span
                          key={s}
                          className="rounded-[4px] bg-[var(--surface)] border border-[var(--success-border)] px-2 py-0.5 text-[12px] text-[var(--text)]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[6px] bg-[var(--warning-bg)] border border-[var(--warning-border)] p-4">
                    <p className="text-[12px] font-semibold text-[var(--warning)] mb-2 flex items-center gap-1.5">
                      <AlertTriangle strokeWidth={1.75} className="h-4 w-4" />
                      Kỹ năng nên bổ sung
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedAnalysis.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="rounded-[4px] bg-[var(--surface)] border border-[var(--warning-border)] px-2 py-0.5 text-[12px] text-[var(--text)]"
                        >
                          + {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </SurfaceCard>

              {/* Rewrite Suggestions */}
              <SurfaceCard className="p-5 space-y-4">
                <h3 className="text-[15px] font-semibold text-[var(--text)]">
                  Gợi ý viết lại câu mô tả (Trước → Sau)
                </h3>
                <div className="space-y-3">
                  {selectedAnalysis.rewriteSuggestions.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-[6px] border border-[var(--border)] p-4 space-y-2.5"
                    >
                      <Badge variant="neutral">{item.section}</Badge>
                      <div className="grid sm:grid-cols-2 gap-3 text-[13px]">
                        <div className="rounded-[4px] bg-[var(--danger-bg)] border border-[var(--danger-border)] p-3">
                          <p className="text-[11px] font-semibold uppercase text-[var(--danger)] mb-1">
                            Trước
                          </p>
                          <p className="text-[var(--text-secondary)]">
                            {item.original}
                          </p>
                        </div>
                        <div className="rounded-[4px] bg-[var(--success-bg)] border border-[var(--success-border)] p-3">
                          <p className="text-[11px] font-semibold uppercase text-[var(--success)] mb-1">
                            Sau (Có số liệu)
                          </p>
                          <p className="text-[var(--text)]">{item.improved}</p>
                        </div>
                      </div>
                      <p className="text-[12px] text-[var(--muted)]">
                        Lý do: {item.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </SurfaceCard>

              {/* Suggested Interview Questions */}
              <SurfaceCard className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-[var(--text)]">
                    Câu hỏi phỏng vấn dự kiến từ CV này
                  </h3>
                  <Link
                    href={`/interview?cvId=${selectedAnalysis.id}`}
                    className="text-[12px] font-medium text-[var(--accent)] hover:underline"
                  >
                    Vào phỏng vấn →
                  </Link>
                </div>
                <ol className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[6px]">
                  {selectedAnalysis.suggestedQuestions.map((q, i) => (
                    <li
                      key={i}
                      className="p-3 text-[13px] text-[var(--text-secondary)]"
                    >
                      <span className="font-mono font-semibold text-[var(--text)] mr-2">
                        0{i + 1}.
                      </span>
                      {q}
                    </li>
                  ))}
                </ol>
              </SurfaceCard>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
