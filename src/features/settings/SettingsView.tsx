"use client";

import React, { useState } from "react";
import { CheckCircle2, KeyRound, Save, UserCircle2 } from "lucide-react";
import { CAREER_LEVELS, IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { AIProvider, AITask, CareerLevel, ITTrackId } from "@/types";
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
  const [baseUrl, setBaseUrl] = useState(aiConfig.baseUrl ?? "");
  const [model, setModel] = useState(aiConfig.model ?? "");
  const [savedToast, setSavedToast] = useState(false);
  const [taskModels, setTaskModels] = useState<Partial<Record<AITask, string>>>(aiConfig.taskModels ?? {});
  const TASKS: { id: AITask; label: string; hint: string }[] = [
    { id: "interview", label: "Phỏng vấn & chấm câu trả lời", hint: "Cần nhanh và hiểu tiếng Việt tốt" },
    { id: "cv", label: "Chấm CV", hint: "Prompt dài, cần model đọc tốt" },
    { id: "generate", label: "Sinh câu hỏi, bài code, lộ trình", hint: "Cần chính xác, có thể chậm hơn" },
    { id: "assistant", label: "Trợ lý chat", hint: "Hỏi đáp nhanh" },
  ];
  const [models, setModels] = useState<string[]>([]);
  const [modelsMsg, setModelsMsg] = useState("");
  const [loadingModels, setLoadingModels] = useState(false);
  const loadModels = async () => {
    setLoadingModels(true);
    setModelsMsg("");
    try {
      const res = await fetch("/api/v1/ai/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiConfig: { provider, apiKey: apiKey.trim(), baseUrl: provider === "local" ? baseUrl.trim() : undefined } }),
      });
      const data = (await res.json()) as { ok: boolean; models: string[]; reason?: string };
      setModels(data.models);
      setModelsMsg(data.ok ? `Tìm thấy ${data.models.length} model — chọn trong ô Tên Model.` : `Không tải được danh sách (${data.reason}). Kiểm tra Base URL có đuôi /v1.`);
    } catch {
      setModelsMsg("Không gọi được máy chủ web.");
    } finally {
      setLoadingModels(false);
    }
  };
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  const testConnection = async (task: AITask = "interview") => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/v1/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task,
          aiConfig: {
            provider,
            apiKey: apiKey.trim(),
            baseUrl: provider === "local" ? baseUrl.trim() : undefined,
            model: model.trim() || undefined,
            taskModels,
          },
        }),
      });
      const data = (await res.json()) as { ok: boolean; engine?: string; reply?: string; reason?: string; ms?: number };
      setTestResult(data.ok
        ? { ok: true, text: `Kết nối được (${data.engine}, ${((data.ms ?? 0) / 1000).toFixed(1)}s): “${data.reply}”` }
        : { ok: false, text: `Không kết nối được: ${data.reason} sau ${((data.ms ?? 0) / 1000).toFixed(1)}s. Kiểm tra Base URL (có đuôi /v1), tên model và máy chủ đang chạy.` });
    } catch {
      setTestResult({ ok: false, text: "Không gọi được máy chủ web." });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, university, targetTrack, targetLevel });
    updateAIConfig({
      provider,
      apiKey: apiKey.trim(),
      baseUrl: provider === "local" ? baseUrl.trim() : undefined,
      model: model.trim() || undefined,
      taskModels: Object.fromEntries(Object.entries(taskModels).filter(([, v]) => v && v.trim()).map(([k, v]) => [k, v!.trim()])) as Partial<Record<AITask, string>>,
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
              ? `Local · ${model || "theo cấu hình máy chủ"}`
              : apiKey.trim()
              ? "Cloud LLM Active"
              : "Theo cấu hình máy chủ"}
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
              <option value="auto">Tự động (cấu hình máy chủ hoặc API Key)</option>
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
                  : "Để trống để dùng model mặc định"
              }
              list="ai-model-list"
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] font-mono text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <datalist id="ai-model-list">
              {models.map((m) => <option key={m} value={m} />)}
            </datalist>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Button type="button" variant="ghost" onClick={loadModels} disabled={loadingModels}>
                {loadingModels ? "Đang tải…" : "Tải danh sách model từ máy chủ"}
              </Button>
              {modelsMsg && <span className="text-[12px] text-[var(--muted)]">{modelsMsg}</span>}
            </div>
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
              API Key (để trống nếu dùng cấu hình máy chủ)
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
        <div className="space-y-2 rounded-[10px] border border-[var(--border)] p-3">
          <p className="text-[12px] font-medium text-[var(--text-secondary)]">
            Model riêng cho từng tác vụ (để trống = dùng “Tên Model” ở trên)
          </p>
          {TASKS.map((task) => (
            <div key={task.id} className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
              <div>
                <div className="text-[13px] text-[var(--text)]">{task.label}</div>
                <div className="text-[11px] text-[var(--muted)]">{task.hint}</div>
              </div>
              <input
                value={taskModels[task.id] ?? ""}
                onChange={(e) => setTaskModels((prev) => ({ ...prev, [task.id]: e.target.value }))}
                placeholder={model || "mặc định"}
                list="ai-model-list"
                aria-label={`Model cho ${task.label}`}
                className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] font-mono text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <Button type="button" variant="ghost" onClick={() => testConnection(task.id)} disabled={testing}>Thử</Button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" onClick={() => testConnection("interview")} disabled={testing}>
            {testing ? "Đang kiểm tra…" : "Kiểm tra kết nối AI"}
          </Button>
          {testResult && (
            <span className={`text-[13px] ${testResult.ok ? "text-[var(--success)]" : "text-[var(--danger,#e5484d)]"}`}>{testResult.text}</span>
          )}
        </div>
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
