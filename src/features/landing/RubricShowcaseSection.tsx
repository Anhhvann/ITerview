"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import {
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const SAMPLE_RADAR = [
  { axis: "Chính xác KT", candidate: 86, benchmark: 75 },
  { axis: "Chiều sâu", candidate: 74, benchmark: 78 },
  { axis: "Giải quyết VĐ", candidate: 88, benchmark: 76 },
  { axis: "Giao tiếp", candidate: 82, benchmark: 74 },
  { axis: "Thực chiến", candidate: 79, benchmark: 75 },
];

const SAMPLE_WPM = [
  { turn: "Câu 1", wpm: 128 },
  { turn: "Câu 2", wpm: 146 },
  { turn: "Follow-up", wpm: 154 },
  { turn: "Câu 3", wpm: 138 },
  { turn: "Câu 4", wpm: 142 },
];

export function RubricShowcaseSection() {
  return (
    <section className="w-full bg-[var(--brand-deep)] text-[#f5f2eb] py-16 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-block rounded-full bg-[#134e4a] px-3 py-1 text-[12px] font-semibold text-[#5eead4]">
              Báo cáo sau phỏng vấn · Dữ liệu minh họa
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-bold tracking-tight leading-[1.15] text-white">
              Chấm điểm minh bạch theo Rubric 5 trục, đối chiếu bằng chứng từ
              transcript.
            </h2>
            <p className="text-[15px] text-[#cbd5d2] leading-relaxed">
              Không chấm cảm tính. Mỗi buổi phỏng vấn kết thúc bằng biểu đồ
              năng lực, đường tốc độ nói WPM, số lần lặp từ đệm và phiên bản câu
              trả lời được viết lại sắc nét hơn.
            </p>
          </div>
          <Link
            href="/interview"
            className="inline-flex items-center gap-2 self-start lg:self-end rounded-[8px] bg-[var(--warm)] px-5 py-2.5 text-[14px] font-semibold text-[#16211f] hover:brightness-95 transition-all duration-150 shrink-0"
          >
            <span>Thử nhận báo cáo ngay</span>
            <ArrowRight strokeWidth={2} className="h-4 w-4" />
          </Link>
        </div>

        {/* 2-Column Visual Showcase: Radar (2 colors) + WPM Line + STAR/Coral callouts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: 2-Color Radar Chart */}
          <div className="lg:col-span-6 rounded-[10px] border border-[#1a524e] bg-[#0e4440] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold text-white">
                Biểu đồ năng lực 5 trục
              </h3>
              <div className="flex items-center gap-4 text-[12px]">
                <span className="flex items-center gap-1.5 text-[#5eead4]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#14b8a6]" />
                  Ứng viên
                </span>
                <span className="flex items-center gap-1.5 text-[#fcd34d]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
                  Chuẩn Junior
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={SAMPLE_RADAR}>
                  <PolarGrid stroke="#21615c" />
                  <PolarAngleAxis
                    dataKey="axis"
                    tick={{ fill: "#d6e2df", fontSize: 12 }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <Radar
                    name="Chuẩn Junior"
                    dataKey="benchmark"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fill="#f59e0b"
                    fillOpacity={0.14}
                  />
                  <Radar
                    name="Ứng viên"
                    dataKey="candidate"
                    stroke="#14b8a6"
                    strokeWidth={2.5}
                    fill="#14b8a6"
                    fillOpacity={0.28}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0b3b38",
                      borderColor: "#1f5e59",
                      borderRadius: "6px",
                      color: "#ffffff",
                      fontSize: "12px",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right: WPM Line Chart + STAR & Coral Improvement Callout */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <div className="rounded-[10px] border border-[#1a524e] bg-[#0e4440] p-6 space-y-3 flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-semibold text-white">
                    Tốc độ nói theo từng lượt (WPM)
                  </h3>
                  <p className="text-[12px] text-[#9ec2be]">
                    Nhịp độ tự nhiên mục tiêu: 120–160 từ/phút
                  </p>
                </div>
                <span className="rounded-[6px] bg-[#f59e0b] px-2.5 py-1 font-mono text-[13px] font-semibold text-[#16211f]">
                  142 WPM
                </span>
              </div>

              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={SAMPLE_WPM}>
                    <XAxis
                      dataKey="turn"
                      stroke="#9ec2be"
                      fontSize={11}
                      tickLine={false}
                      axisLine={{ stroke: "#21615c" }}
                    />
                    <YAxis
                      domain={[90, 180]}
                      stroke="#9ec2be"
                      fontSize={11}
                      tickLine={false}
                      axisLine={{ stroke: "#21615c" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0b3b38",
                        borderColor: "#1f5e59",
                        borderRadius: "6px",
                        color: "#ffffff",
                        fontSize: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="wpm"
                      stroke="#f59e0b"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "#f59e0b" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-[10px] border border-[#1a524e] bg-[#0e4440] p-4 space-y-2">
                <p className="text-[12px] font-semibold text-[#5eead4]">
                  Kiểm tra cấu trúc STAR
                </p>
                <div className="flex items-center gap-2">
                  {[
                    { k: "S", ok: true },
                    { k: "T", ok: true },
                    { k: "A", ok: true },
                    { k: "R", ok: false },
                  ].map((item) => (
                    <span
                      key={item.k}
                      className={`flex h-8 w-8 items-center justify-center rounded-[6px] font-mono text-[13px] font-bold ${
                        item.ok
                          ? "bg-[#14b8a6] text-[#0b3b38]"
                          : "bg-[#f4694c] text-white"
                      }`}
                    >
                      {item.k}
                    </span>
                  ))}
                </div>
                <p className="text-[12px] text-[#cbd5d2]">
                  Đủ S-T-A, cần bổ sung số liệu Result.
                </p>
              </div>

              <div className="rounded-[10px] border border-[#f4694c]/50 bg-[#2e1e1c] p-4 space-y-1.5">
                <p className="text-[12px] font-semibold text-[#f4694c]">
                  Cần cải thiện ngay
                </p>
                <p className="text-[13px] text-[#f5f2eb] leading-snug">
                  Chiều sâu giải thích về trade-off của Distributed Lock khi
                  Redis node lỗi còn ngắn.
                </p>
                <p className="text-[11px] text-[#d6c2be] flex items-center gap-1 pt-0.5">
                  <Check strokeWidth={2} className="h-3.5 w-3.5 text-[#5eead4]" />
                  Kèm sẵn câu trả lời mẫu để đối chiếu
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
