"use client";

import React, { useState } from "react";
import { CheckCircle2, KeyRound, Save, UserCircle2 } from "lucide-react";
import { CAREER_LEVELS, IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { AIProvider, CareerLevel, ITTrackId } from "@/types";
import { Badge, Button, SurfaceCard } from "@/components/ui/primitives";
import { SettingsExtras } from "./SettingsExtras";

export function SettingsView() {
  const { profile, updateProfile, aiConfig, updateAIConfig } = useAppStore();

  const [name, setName] = useState(profile.name);
  const [university, setUniversity] = useState(profile.university);
  const [targetTrack, setTargetTrack] = useState<ITTrackId>(profile.targetTrack);
  const [targetLevel, setTargetLevel] = useState<CareerLevel>(
    profile.targetLevel
  );
  const [provider, setProvider] = useState<AIProvider>(aiConfig.provider);
  const [apiKey, setApiKey] = useState(aiConfig.apiKey);
  const [baseUrl, setBaseUrl] = useState(
    aiConfig.baseUrl || "http://localhost:11434/v1"
  );
  const [model, setModel] = useState(aiConfig.model || "qwen3:8b");
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, university, targetTrack, targetLevel });
    updateAIConfig({
      provider,
      apiKey: apiKey.trim(),
      baseUrl: provider === "local" ? baseUrl.trim() : undefined,
      model: model.trim() || undefined,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <>
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div className="pb-4 border-b border-[var(--border)]">
        <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
          Hồ sơ nghề nghiệp & Cấu hình AI
        </h1>
        <p className="text-[14px] text-[var(--muted)] mt-0.5">
          Cập nhật mục tiêu vị trí IT và kết nối Local LLM (Ollama/LM Studio với Qwen 8B/27B) hoặc Gemini / Groq / OpenAI.
        </p>
      </div>

      <SurfaceCard className="p-6 space-y-4">
        <h2 className="text-[15px] font-semibold text-[var(--text)] flex items-center gap-2">
          <UserCircle2 strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
          Thông tin ứng viên
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Họ và tên
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Trường đại học / Công ty hiện tại
            </label>
            <input
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Chuyên ngành IT mục tiêu
            </label>
            <select
              value={targetTrack}
              onChange={(e) => setTargetTrack(e.target.value as ITTrackId)}
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              {IT_TRACK_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Cấp độ ứng tuyển
            </label>
            <select
              value={targetLevel}
              onChange={(e) => setTargetLevel(e.target.value as CareerLevel)}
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
      </SurfaceCard>

      <SurfaceCard className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[var(--text)] flex items-center gap-2">
            <KeyRound strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
            Kết nối mô hình AI (Local Qwen / Cloud API)
          </h2>
          <Badge variant={provider === "local" || apiKey.trim() ? "success" : "neutral"}>
            {provider === "local"
              ? `Local: ${model || "qwen3:8b"}`
              : apiKey.trim()
              ? "Cloud LLM Active"
              : "Built-in Engine"}
          </Badge>
        </div>

        <p className="text-[13px] text-[var(--muted)] leading-relaxed">
          Chọn <strong>Local LLM (Ollama / LM Studio / vLLM)</strong> để chạy miễn phí với Qwen 8B/27B trên máy bạn (tự động lọc thẻ{" "}
          <code className="font-mono text-[12px]">&lt;think&gt;</code> khi đọc giọng nói), hoặc dùng API Key của Gemini / Groq (miễn phí) / OpenAI.
        </p>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Nhà cung cấp
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as AIProvider)}
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="auto">Tự động (Built-in hoặc theo API Key)</option>
              <option value="local">Local LLM — Ollama / LM Studio / vLLM (Free)</option>
              <option value="gemini">Google Gemini API (Free tier)</option>
              <option value="groq">Groq Cloud API (Free tier siêu nhanh)</option>
              <option value="openai">OpenAI API</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Tên Model
            </label>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={
                provider === "local"
                  ? "qwen3:8b hoặc qwen3:27b"
                  : provider === "groq"
                  ? "llama-3.3-70b-versatile"
                  : "gemini-2.0-flash"
              }
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] font-mono text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        {provider === "local" ? (
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Local OpenAI-Compatible Base URL
            </label>
            <input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="http://localhost:11434/v1 (Ollama) hoặc http://localhost:1234/v1 (LM Studio)"
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] font-mono text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        ) : (
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              API Key (để trống nếu dùng Built-in Engine)
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza... (Gemini), gsk_... (Groq) hoặc sk-... (OpenAI)"
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        )}
      </SurfaceCard>

      <div className="flex items-center gap-4">
        <Button type="submit" size="lg">
          <Save strokeWidth={1.75} className="h-4 w-4" />
          Lưu thay đổi
        </Button>
        {savedToast && (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--success)] font-medium">
            <CheckCircle2 strokeWidth={1.75} className="h-4 w-4" />
            Đã lưu cấu hình
          </span>
        )}
      </div>
    </form>
    <SettingsExtras />
    </>
  );
}
