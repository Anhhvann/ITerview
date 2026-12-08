"use client";

import React, { useState } from "react";
import { FileText, Mic, Volume2 } from "lucide-react";

type PreviewTab = "interview" | "cv" | "coding";

export function HeroProductFrame() {
  const [tab, setTab] = useState<PreviewTab>("interview");

  return (
    <div className="relative">
      {/* Solid flat offset accent frame (zero blur, zero 3D tilt) */}
      <div
        className="hidden sm:block absolute -right-2.5 -bottom-2.5 inset-0 rounded-[10px] bg-[var(--brand-deep)]"
        aria-hidden="true"
      />

      <div className="relative rounded-[10px] border-2 border-[var(--ink)] bg-[var(--surface)] overflow-hidden">
        {/* Flat Window Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--coral)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--warm)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand)]" />
            </div>
            <span className="text-[11px] font-medium text-[var(--muted)]">
              Dữ liệu minh họa
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[12px]">
            {(
              [
                { id: "interview", label: "Phỏng vấn Voice" },
                { id: "cv", label: "Chấm CV ATS" },
                { id: "coding", label: "Coding" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-[4px] px-2.5 py-1 font-medium transition-colors duration-150 cursor-pointer ${
                  tab === t.id
                    ? "bg-[var(--brand)] text-white"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Screen Body */}
        <div className="p-5 bg-[var(--surface)] min-h-[340px]">
          {tab === "interview" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand)] text-[13px] font-bold text-white">
                    MA
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--text)]">
                      Minh Anh · Staff Software Engineer
                    </p>
                    <p className="text-[12px] text-[var(--muted)]">
                      Vòng Technical · Backend Junior · Câu 2/4
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warm-soft)] px-2.5 py-1 text-[11px] font-semibold text-[#92400e]">
                  <Volume2 strokeWidth={2} className="h-3.5 w-3.5" />
                  Đang hỏi
                </span>
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-[var(--text)] leading-relaxed">
                  “Trong CV bạn có dùng Redis caching cho API đơn hàng. Khi một
                  hot key hết hạn đúng lúc có lượng truy cập lớn, bạn tránh quá
                  tải PostgreSQL bằng cách nào?”
                </div>

                <div className="rounded-[8px] bg-[var(--brand)] p-3.5 text-white leading-relaxed ml-6">
                  “Em dùng Distributed Lock theo key để chỉ 1 request xuống DB
                  rebuild cache, kết hợp thêm TTL jitter để tránh nhiều key hết
                  hạn cùng lúc.”
                </div>
              </div>

              <div className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-[12px]">
                <span className="flex items-center gap-2 font-medium text-[var(--text)]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--coral)] text-white">
                    <Mic strokeWidth={2} className="h-3.5 w-3.5" />
                  </span>
                  Thu giọng nói trực tiếp (VI / EN)
                </span>
                <div className="flex items-end gap-1 h-4" aria-hidden="true">
                  {[35, 80, 50, 100, 60, 85, 45, 70].map((h, i) => (
                    <span
                      key={i}
                      className="w-1 rounded-[1px]"
                      style={{
                        height: `${h}%`,
                        backgroundColor:
                          i % 3 === 0
                            ? "var(--brand)"
                            : i % 3 === 1
                            ? "var(--warm)"
                            : "var(--coral)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "cv" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <FileText strokeWidth={1.75} className="h-4 w-4 text-[var(--t-backend)]" />
                  <span className="font-mono text-[12px] font-medium text-[var(--text)]">
                    backend_cv_sample.pdf
                  </span>
                </div>
                <span className="rounded-[6px] bg-[var(--warm)] px-2.5 py-0.5 font-mono text-[12px] font-bold text-[#16211f]">
                  ATS 88/100
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[12px]">
                <div className="rounded-[8px] bg-[var(--t-backend-bg)] border border-[var(--t-backend)]/20 p-3 space-y-1.5">
                  <p className="font-semibold text-[var(--t-backend)]">
                    Kỹ năng đã khớp
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text)]">
                    Node.js, TypeScript, PostgreSQL, Redis, Docker
                  </p>
                </div>
                <div className="rounded-[8px] bg-[var(--coral-soft)] border border-[var(--coral)]/30 p-3 space-y-1.5">
                  <p className="font-semibold text-[#c2410c]">
                    Thiếu so với JD
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text)]">
                    + Kafka, + ACID, + Microservices
                  </p>
                </div>
              </div>

              <div className="rounded-[8px] border border-[var(--border)] p-3.5 space-y-2 text-[12px]">
                <p className="font-semibold text-[var(--text)]">
                  Gợi ý viết lại có số liệu
                </p>
                <p className="rounded-[4px] bg-[var(--danger-bg)] px-2.5 py-1.5 text-[var(--danger)] line-through">
                  Xây dựng API bán hàng bằng Node.js và PostgreSQL.
                </p>
                <p className="rounded-[4px] bg-[var(--success-bg)] px-2.5 py-1.5 text-[var(--success)] font-medium">
                  Thiết kế REST API NestJS + Redis caching, giảm 45% độ trễ
                  (520ms → 285ms).
                </p>
              </div>
            </div>
          )}

          {tab === "coding" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                <span className="text-[13px] font-semibold text-[var(--text)]">
                  Two Sum — Hash Map O(n)
                </span>
                <span className="rounded-full bg-[var(--success-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                  4/4 Test Cases Passed
                </span>
              </div>
              <pre className="rounded-[8px] bg-[#16211f] p-3.5 font-mono text-[12px] text-[#e6f4f1] overflow-x-auto leading-relaxed">
{`function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (seen.has(diff)) return [seen.get(diff), i];
    seen.set(nums[i], i);
  }
  return [];
}`}
              </pre>
              <p className="text-[12px] text-[var(--muted)]">
                Trình soạn thảo Monaco (VS Code) chạy test case trực tiếp trên
                trình duyệt.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
