"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bot, Loader2, RotateCcw, Send, User } from "lucide-react";
import { IT_TRACKS } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { Badge, Button, SurfaceCard } from "@/components/ui/primitives";
import type { ITTrackId } from "@/types";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  failed?: boolean;
}

/** Starter questions per track: things candidates actually get asked. */
const QUICK_PROMPTS: Record<ITTrackId, string[]> = {
  software: [
    "Khi nào nên dùng message queue thay vì gọi API trực tiếp?",
    "Giải thích N+1 query và cách phát hiện trong ORM",
    "Làm sao để API thanh toán không trừ tiền hai lần khi client gửi lại?",
  ],
  frontend: [
    "Vì sao danh sách React bị render lại khi gõ vào ô tìm kiếm?",
    "So sánh SSR, SSG và CSR trong Next.js, khi nào dùng cái nào?",
    "Cách đo và cải thiện LCP cho trang sản phẩm",
  ],
  cyber: [
    "Giải thích SSRF và cách chặn khi server phải gọi URL do người dùng nhập",
    "Khác nhau giữa authentication và authorization, cho ví dụ lỗi IDOR",
    "Khi phát hiện log đăng nhập bất thường, bạn điều tra theo thứ tự nào?",
  ],
  data: [
    "Phân biệt RANK, DENSE_RANK và ROW_NUMBER trong SQL",
    "Làm sao biết JOIN đang làm nhân bản dòng dữ liệu?",
    "Khi nào dùng star schema, khi nào để bảng phẳng?",
  ],
  cloud: [
    "Khác nhau giữa readiness probe và liveness probe trong Kubernetes",
    "Thiết kế pipeline CI/CD có rollback an toàn",
    "Làm sao giảm chi phí khi cụm autoscale lên quá nhiều node?",
  ],
  ai: [
    "So sánh RAG và fine-tuning, khi nào chọn cái nào?",
    "Làm sao phát hiện data leakage khi chia train/test?",
    "Đánh giá một chatbot RAG bằng những chỉ số nào?",
  ],
};
const COMMON_PROMPT = "Giúp mình trả lời câu \"Điểm yếu lớn nhất của bạn là gì?\" theo STAR";

const storageKey = (userId: string | null | undefined, track: string) => `intervai_assistant_${userId ?? "guest"}_${track}`;

/** Minimal Markdown: fenced code, inline code, bold, bullet and numbered lists, headings. */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/```/);
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        if (i % 2 === 1) {
          const code = block.replace(/^[\w+-]*\n/, "");
          return (
            <pre key={i} className="overflow-x-auto rounded-[8px] bg-[#0f1117] px-3 py-2.5 font-mono text-[12.5px] leading-relaxed text-[#e6e6e6]">
              <code>{code.trimEnd()}</code>
            </pre>
          );
        }
        return block.split(/\n{2,}/).filter((p) => p.trim()).map((para, j) => {
          const lines = para.split("\n").filter((l) => l.trim());
          if (lines.length === 1 && /^\s*(-{3,}|\*{3,})\s*$/.test(lines[0])) {
            return <hr key={`${i}-${j}`} className="border-[var(--border)]" />;
          }
          if (lines.every((l) => /^\s*\|.*\|\s*$/.test(l))) {
            const rows = lines.filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l))
              .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
            return (
              <div key={`${i}-${j}`} className="overflow-x-auto">
                <table className="w-full border-collapse text-[13px]">
                  <tbody>
                    {rows.map((r, k) => (
                      <tr key={k} className={k === 0 ? "font-semibold" : undefined}>
                        {r.map((c, n) => <td key={n} className="border border-[var(--border)] px-2 py-1 align-top"><Inline text={c} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          if (lines.every((l) => /^\s*>/.test(l))) {
            return (
              <blockquote key={`${i}-${j}`} className="border-l-2 border-[var(--accent)] pl-3 text-[var(--text-secondary)]">
                <Inline text={lines.map((l) => l.replace(/^\s*>\s?/, "")).join(" ")} />
              </blockquote>
            );
          }
          const isList = lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
          if (isList) {
            const ordered = /^\s*\d/.test(lines[0]);
            const List = ordered ? "ol" : "ul";
            return (
              <List key={`${i}-${j}`} className={`${ordered ? "list-decimal" : "list-disc"} space-y-1 pl-5`}>
                {lines.map((l, k) => <li key={k}><Inline text={l.replace(/^\s*([-*•]|\d+[.)])\s+/, "")} /></li>)}
              </List>
            );
          }
          const heading = /^#{1,4}\s+/.test(lines[0]);
          return (
            <p key={`${i}-${j}`} className={heading ? "font-semibold text-[var(--text)]" : undefined}>
              {lines.map((l, k) => (
                <React.Fragment key={k}>
                  {k > 0 && <br />}
                  <Inline text={l.replace(/^#{1,4}\s+/, "")} />
                </React.Fragment>
              ))}
            </p>
          );
        });
      })}
    </div>
  );
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={i} className="rounded bg-[var(--surface)] px-1 py-0.5 font-mono text-[12.5px]">{part.slice(1, -1)}</code>
        ) : part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export function AssistantView() {
  const { profile, aiConfig, authUser } = useAppStore();
  const track = profile.targetTrack;
  const trackMeta = IT_TRACKS[track];
  const welcome: ChatMsg = {
    id: "welcome",
    role: "assistant",
    content: `Chào ${profile.name}. Mình trả lời câu hỏi kỹ thuật cho hướng ${trackMeta.shortName} (${profile.targetLevel}), xem giúp đoạn code bạn dán vào, hoặc cùng bạn chuẩn bị câu trả lời phỏng vấn.`,
  };

  const [messages, setMessages] = useState<ChatMsg[]>([welcome]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [engine, setEngine] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const key = storageKey(authUser?.id, track);

  // Restore the conversation for this account and track.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null") as ChatMsg[] | null;
      setMessages(Array.isArray(saved) && saved.length ? saved : [welcome]);
    } catch {
      setMessages([welcome]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(messages.slice(-40)));
    } catch { /* storage full or unavailable */ }
  }, [key, messages]);

  const scrollDown = () => setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;
    const userMsg: ChatMsg = { id: `u_${Date.now()}`, role: "user", content };
    const history = [...messages.filter((m) => !m.failed), userMsg];
    setMessages(history);
    setInput("");
    setLoading(true);
    scrollDown();
    try {
      const res = await fetch("/api/v1/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          history: history.filter((m) => m.id !== "welcome").map((m) => ({ role: m.role, content: m.content })),
          track,
          level: profile.targetLevel,
          aiConfig,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; engineUsed?: string };
      if (!res.ok || !data.reply) throw new Error("bad_response");
      setEngine(data.engineUsed ?? null);
      setMessages((prev) => [...prev, {
        id: `a_${Date.now()}`, role: "assistant", content: data.reply!, failed: data.engineUsed === "unavailable",
      }]);
    } catch {
      setMessages((prev) => [...prev, {
        id: `e_${Date.now()}`, role: "assistant", failed: true,
        content: "Không gửi được câu hỏi. Kiểm tra mạng hoặc kết nối AI trong Cài đặt rồi bấm Gửi lại.",
      }]);
    } finally {
      setLoading(false);
      scrollDown();
    }
  };

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const lastFailed = messages.at(-1)?.failed;
  const prompts = [...QUICK_PROMPTS[track], COMMON_PROMPT];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-5">
        <div>
          <p className="label-mono">Trợ lý · {trackMeta.shortName}</p>
          <h1 className="font-display mt-2 text-[34px] leading-[1.1] text-[var(--text)]">Trợ lý học tập</h1>
          <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
            Hỏi kiến thức, dán code nhờ xem lỗi, hoặc tập trả lời một câu phỏng vấn cho hướng {trackMeta.shortName}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {engine && engine !== "unavailable" && <Badge variant="neutral">Mô hình: {engine}</Badge>}
          <Button
            type="button"
            variant="ghost"
            onClick={() => { setMessages([welcome]); setEngine(null); }}
            disabled={loading || messages.length <= 1}
          >
            <RotateCcw strokeWidth={1.75} className="h-4 w-4" />
            Cuộc trò chuyện mới
          </Button>
        </div>
      </div>

      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-2">
          {prompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p)}
              className="cursor-pointer rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-left text-[12.5px] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      <SurfaceCard className="flex h-[min(620px,calc(100vh-260px))] min-h-[420px] flex-col p-5">
        <div className="flex-1 space-y-4 overflow-y-auto pr-2" aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-subtle)]">
                  <Bot strokeWidth={1.75} className="h-4 w-4 text-[var(--text)]" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-[8px] px-3.5 py-2.5 text-[14px] leading-relaxed ${
                  m.role === "user"
                    ? "whitespace-pre-wrap bg-[var(--accent)] text-white"
                    : m.failed
                    ? "border border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--text)]"
                    : "border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]"
                }`}
              >
                {m.role === "user" ? m.content : <RichText text={m.content} />}
              </div>
              {m.role === "user" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-subtle)]">
                  <User strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Đang trả lời…
            </div>
          )}
          {lastFailed && lastUser && !loading && (
            <Button type="button" variant="secondary" onClick={() => sendMessage(lastUser.content)}>
              Gửi lại câu vừa hỏi
            </Button>
          )}
          <div ref={endRef} />
        </div>

        <div className="mt-3 flex items-end gap-2 border-t border-[var(--border)] pt-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                sendMessage();
              }
            }}
            rows={Math.min(8, Math.max(1, input.split("\n").length))}
            placeholder="Nhập câu hỏi hoặc dán code. Enter để gửi, Shift+Enter để xuống dòng."
            aria-label="Câu hỏi cho trợ lý"
            className="max-h-48 flex-1 resize-none rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 font-[inherit] text-[14px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <Button onClick={() => sendMessage()} disabled={loading || !input.trim()}>
            <Send strokeWidth={1.75} className="h-4 w-4" />
            Gửi
          </Button>
        </div>
      </SurfaceCard>
    </div>
  );
}
