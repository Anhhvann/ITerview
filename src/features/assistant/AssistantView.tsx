"use client";

import React, { useRef, useState } from "react";
import { Bot, Loader2, Send, User } from "lucide-react";
import { IT_TRACKS } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { Badge, Button, SurfaceCard } from "@/components/ui/primitives";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Giải thích cơ chế JWT Refresh Token Rotation khi phỏng vấn Backend",
  "Cách phòng chống SQL Injection và SSRF cho vị trí Cybersecurity",
  "Phân biệt RANK, DENSE_RANK và ROW_NUMBER trong SQL",
  "So sánh RAG và Fine-tuning cho vị trí AI Engineer",
  "Hướng dẫn trả lời câu hỏi 'Điểm yếu lớn nhất của bạn là gì?' theo STAR",
];

export function AssistantView() {
  const { profile, aiConfig } = useAppStore();
  const trackMeta = IT_TRACKS[profile.targetTrack];

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Chào ${profile.name}. Mình hỗ trợ ôn tập cho lộ trình ${trackMeta.name} (${profile.targetLevel}). Bạn có thể đặt câu hỏi kỹ thuật, dán đoạn code cần review hoặc nhờ xây dựng câu trả lời phỏng vấn theo khung STAR.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const userMsg: ChatMsg = {
      id: `u_${Date.now()}`,
      role: "user",
      content,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

    try {
      const res = await fetch("/api/v1/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          history: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          track: profile.targetTrack,
          level: profile.targetLevel,
          aiConfig,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: data.reply || "Xin lỗi, chưa thể phản hồi lúc này.",
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(
        () => endRef.current?.scrollIntoView({ behavior: "smooth" }),
        50
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div>
          <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
            Trợ lý học tập IT
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-0.5">
            Hỏi đáp kiến thức, phân tích lỗi code và chuẩn bị câu trả lời cho {trackMeta.shortName}.
          </p>
        </div>
        <Badge variant="neutral">
          {aiConfig.apiKey ? "LLM API Active" : "Built-in IT Tutor"}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => sendMessage(p)}
            className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] transition-colors duration-150 cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      <SurfaceCard className="p-5 flex flex-col h-[540px]">
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.role === "assistant" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[var(--surface-subtle)] border border-[var(--border)]">
                  <Bot strokeWidth={1.75} className="h-4 w-4 text-[var(--text)]" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-[8px] px-3.5 py-2.5 text-[14px] whitespace-pre-wrap leading-relaxed ${
                  m.role === "user"
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text)]"
                }`}
              >
                {m.content}
              </div>
              {m.role === "user" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[var(--surface-subtle)] border border-[var(--border)]">
                  <User strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Đang soạn câu trả lời...
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="pt-4 mt-3 border-t border-[var(--border)] flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
            placeholder="Nhập câu hỏi kiến thức IT hoặc dán đoạn code cần giải thích..."
            className="flex-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <Button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
          >
            <Send strokeWidth={1.75} className="h-4 w-4" />
            Gửi
          </Button>
        </div>
      </SurfaceCard>
    </div>
  );
}
