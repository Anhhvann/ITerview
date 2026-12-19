import type { AIProvider, AITask } from "@/types";
import { interviewLog } from "@/core/interview/diagnostics";

export interface LLMRequest {
  systemPrompt: string;
  userPrompt: string;
  provider?: AIProvider;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  jsonMode?: boolean;
  temperature?: number;
  /** Override request timeout. Defaults: 35s text, 60s JSON. */
  timeoutMs?: number;
  /** Optional extra time for model inference on the local machine. */
  localTimeoutMs?: number;
  /** Optional extras (e.g. a conversational aside) must not stall a turn: skip the slow-CPU timeout floor. */
  strictTimeout?: boolean;
  maxOutputTokens?: number;
  jsonSchema?: Record<string, unknown>;
  trace?: { sessionId?: string; answerId: string; questionId: string };
}

export type LLMFailureReason =
  | "no_provider"
  | "timeout"
  | "network"
  | "empty"
  | `http_${number}`;

export type LLMDetailedResult =
  | { ok: true; result: LLMResult }
  | { ok: false; reason: LLMFailureReason };

export interface LLMResult {
  text: string;
  engineUsed: "viettel-qwen" | "gemini" | "openai" | "local" | "groq";
}

function stripThinkingTags(text: string): string {
  // Qwen3 / Qwen3.8 models may emit <think>...</think> reasoning blocks
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

type LLMConnection = Pick<LLMRequest, "provider" | "apiKey" | "baseUrl" | "model">;

/** Ollama's OpenAI endpoint lives under /v1; users often paste just host:port. */
function withV1(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, "");
  try {
    return new URL(trimmed).pathname === "/" || new URL(trimmed).pathname === "" ? `${trimmed}/v1` : trimmed;
  } catch {
    return trimmed;
  }
}

function resolveTarget(req: LLMConnection): {
  provider: "viettel-qwen" | "gemini" | "openai" | "local" | "groq";
  apiKey: string;
  baseUrl?: string;
  model?: string;
} | null {
  const key = req.apiKey?.trim() || "";

  // 1. Explicit user override in Settings
  if (req.provider === "local" || (req.baseUrl && req.provider !== "openai")) {
    return {
      provider: "local",
      apiKey: key || "ollama",
      baseUrl: withV1(
        req.baseUrl ||
        process.env.LOCAL_LLM_BASE_URL ||
        "http://localhost:11434/v1"
      ),
      model: req.model || process.env.LOCAL_LLM_MODEL || "qwen3:8b",
    };
  }

  if (req.provider === "groq" && (key || process.env.GROQ_API_KEY)) {
    return {
      provider: "groq",
      apiKey: key || process.env.GROQ_API_KEY!,
      baseUrl: "https://api.groq.com/openai/v1",
      model: req.model || "llama-3.3-70b-versatile",
    };
  }

  if (req.provider === "gemini" && (key || process.env.GEMINI_API_KEY)) {
    return {
      provider: "gemini",
      apiKey: key || process.env.GEMINI_API_KEY!,
      model: req.model || "gemini-2.0-flash",
    };
  }

  if (req.provider === "openai" && (key || process.env.OPENAI_API_KEY)) {
    return {
      provider: "openai",
      apiKey: key || process.env.OPENAI_API_KEY!,
      baseUrl: "https://api.openai.com/v1",
      model: req.model || "gpt-4o-mini",
    };
  }

  if (key) {
    if (key.startsWith("gsk_")) {
      return {
        provider: "groq",
        apiKey: key,
        baseUrl: "https://api.groq.com/openai/v1",
        model: req.model || "llama-3.3-70b-versatile",
      };
    }
    if (key.startsWith("sk-")) {
      return {
        provider: "openai",
        apiKey: key,
        baseUrl: "https://api.openai.com/v1",
        model: req.model || "gpt-4o-mini",
      };
    }
    return {
      provider: "gemini",
      apiKey: key,
      model: req.model || "gemini-2.0-flash",
    };
  }

  // 2. Default Server-Side Viettel Netmind AI Gateway (Qwen/Qwen3.8-27B-FP8)
  if (process.env.AI_GATEWAY_BASE_URL && process.env.AI_GATEWAY_API_KEY) {
    return {
      provider: "viettel-qwen",
      apiKey: process.env.AI_GATEWAY_API_KEY,
      baseUrl: process.env.AI_GATEWAY_BASE_URL.replace(/\/+$/, ""),
      model: process.env.AI_GATEWAY_MODEL || "Qwen/Qwen3.8-27B-FP8",
    };
  }

  if (process.env.LOCAL_LLM_BASE_URL) {
    return {
      provider: "local",
      apiKey: "ollama",
      baseUrl: process.env.LOCAL_LLM_BASE_URL.replace(/\/+$/, ""),
      model: process.env.LOCAL_LLM_MODEL || "qwen3:8b",
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: "gemini",
      apiKey: process.env.GEMINI_API_KEY,
      model: "gemini-2.0-flash",
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      provider: "groq",
      apiKey: process.env.GROQ_API_KEY,
      baseUrl: "https://api.groq.com/openai/v1",
      model: "llama-3.3-70b-versatile",
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      apiKey: process.env.OPENAI_API_KEY,
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
    };
  }

  return null;
}

/** Model for a task: the task-specific override if set, else the general model. */
export function pickModel(ai: { model?: string; taskModels?: Partial<Record<AITask, string>> } | undefined, task: AITask): string | undefined {
  const t = ai?.taskModels?.[task];
  return (typeof t === "string" && t.trim() ? t.trim().slice(0, 200) : undefined) || ai?.model || undefined;
}

/** Resolved OpenAI-compatible endpoint for a connection (used to list models). Null for providers without one. */
export function openAiCompatibleTarget(connection: LLMConnection): { baseUrl: string; apiKey: string; provider: string; model?: string } | null {
  const t = resolveTarget(connection);
  if (!t || !t.baseUrl || t.provider === "gemini") return null;
  return { baseUrl: t.baseUrl, apiKey: t.apiKey, provider: t.provider, model: t.model };
}

/** True when some model (user-supplied or server-configured) can be called at all. */
export function hasLLM(connection: LLMConnection): boolean {
  return resolveTarget(connection) !== null;
}

export function usesLocalLLM(connection: LLMConnection): boolean {
  return resolveTarget(connection)?.provider === "local";
}

/**
 * Primary gateway (Viettel Netmind) with automatic failover to the shared Ollama server
 * (LOCAL_LLM_BASE_URL) when the gateway times out, is unreachable, rate limits or returns 5xx.
 * Only applies to the server-configured gateway, never to a user-supplied provider.
 */
export async function callLLMDetailed(req: LLMRequest): Promise<LLMDetailedResult> {
  const primary = resolveTarget(req);
  const fallbackUrl = process.env.LOCAL_LLM_BASE_URL?.trim();
  if (!primary || primary.provider !== "viettel-qwen" || !fallbackUrl || (req.provider && req.provider !== "auto") || req.baseUrl || req.apiKey) {
    return callLLMOnce(req);
  }
  const total = req.timeoutMs ?? (req.jsonMode ? 60000 : 35000);
  const startedAt = Date.now();
  const first = await callLLMOnce({ ...req, timeoutMs: Math.min(total, 30000) });
  const retryable = !first.ok && (/^(network|timeout|empty)$/.test(first.reason) || /^http_(429|5\d\d)$/.test(first.reason));
  if (first.ok || !retryable) return first;
  console.warn(`[llm] primary gateway failed (${first.reason}); failing over to local Ollama`);
  return callLLMOnce({
    ...req,
    provider: "local",
    apiKey: "",
    baseUrl: fallbackUrl,
    model: process.env.LOCAL_LLM_MODEL || undefined,
    // The shared Ollama box runs on CPU (~20 tokens/s), so a full CV judgement needs ~90 s.
    timeoutMs: Math.max(150000, total - (Date.now() - startedAt)),
  });
}

async function callLLMOnce(
  req: LLMRequest
): Promise<LLMDetailedResult> {
  const target = resolveTarget(req);
  if (!target) return { ok: false, reason: "no_provider" };

  const baseTimeout = req.timeoutMs ?? (req.jsonMode ? 60000 : 35000);
  // CPU-hosted Ollama generates ~20 tokens/s: a full JSON judgement needs ~90 s.
  const timeoutMs = target.provider === "local" && !req.strictTimeout ? Math.max(baseTimeout, req.jsonMode ? 150000 : 90000) : baseTimeout;
  const signal = AbortSignal.timeout(timeoutMs);
  const start = Date.now();
  const usage = (httpStatus: number, inputTokens?: number, outputTokens?: number) => {
    if (req.trace) interviewLog("[AI] Provider response", { ...req.trace, provider: target.provider, model: target.model, httpStatus,
      elapsedMs: Date.now() - start, inputTokens, outputTokens });
  };
  try {
    if (req.trace) {
      const endpoint = target.provider === "gemini" ? "generativelanguage.googleapis.com" : new URL(target.baseUrl!).origin;
      interviewLog("[AI] Provider request", { ...req.trace, provider: target.provider, model: target.model, endpoint, timeoutMs,
        inputChars: req.systemPrompt.length + req.userPrompt.length, outputLimit: req.maxOutputTokens, schema: Boolean(req.jsonSchema) });
    }

    if (target.provider === "gemini") {
      const model = target.model || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        target.apiKey
      )}`;

      const response = await fetch(url, {
          method: "POST",
          signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: req.systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: req.userPrompt }] }],
            generationConfig: {
              temperature: req.temperature ?? 0.4,
              ...(req.maxOutputTokens ? { maxOutputTokens: req.maxOutputTokens } : {}),
              ...(req.jsonMode ? { responseMimeType: "application/json" } : {}),
            },
          }),
      });

      if (!response.ok) {
        usage(response.status);
        console.error(`[llm] gemini HTTP ${response.status}`);
        return { ok: false, reason: `http_${response.status}` };
      }
      const data = await response.json();
      usage(response.status, data.usageMetadata?.promptTokenCount, data.usageMetadata?.candidatesTokenCount);
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return { ok: false, reason: "empty" };
      return {
        ok: true,
        result: { text: stripThinkingTags(text), engineUsed: "gemini" },
      };
    }

    // OpenAI-compatible path: Viettel Netmind Qwen3.8-27B, Local Ollama, Groq, OpenAI
    const endpoint = `${target.baseUrl}/chat/completions`;

    const callOnce = async (useJsonFormat: boolean): Promise<Response> => {
        return fetch(endpoint, {
          method: "POST",
          signal,
          redirect: "error",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${target.apiKey}`,
          },
          body: JSON.stringify({
            model: target.model,
            temperature: req.temperature ?? 0.4,
            max_tokens: req.maxOutputTokens ?? (req.jsonMode ? 4096 : 1024),
            ...(useJsonFormat ? {
              response_format: req.jsonSchema
                ? { type: "json_schema", json_schema: { name: "interview_assessment", schema: req.jsonSchema } }
                : { type: "json_object" },
            } : {}),
            ...(target.provider === "viettel-qwen"
              ? { chat_template_kwargs: { enable_thinking: false } }
              : {}),
            messages: [
              { role: "system", content: req.systemPrompt },
              { role: "user", content: req.userPrompt },
            ],
          }),
        });
    };

    // Ask for strict JSON when supported; some gateways reject the parameter,
    // so fall back to a plain request on 400/422 instead of failing silently.
    let response = await callOnce(!!req.jsonMode);
    if (!response.ok && req.jsonMode && (response.status === 400 || response.status === 422)) {
      usage(response.status);
      if (req.jsonSchema) {
        // A compatible endpoint may support JSON mode without a custom schema.
        return callLLMDetailed({ ...req, timeoutMs: Math.max(1, timeoutMs - (Date.now() - start)), jsonSchema: undefined });
      }
      response = await callOnce(false);
    }

    if (!response.ok) {
      usage(response.status);
      console.error(`[llm] ${target.provider} HTTP ${response.status}`);
      return { ok: false, reason: `http_${response.status}` };
    }
    const data = await response.json();
    usage(response.status, data.usage?.prompt_tokens, data.usage?.completion_tokens);
    const text = data?.choices?.[0]?.message?.content;
    if (!text) return { ok: false, reason: "empty" };
    return {
      ok: true,
      result: { text: stripThinkingTags(text), engineUsed: target.provider },
    };
  } catch (err) {
    const aborted = signal.aborted || (err instanceof Error && err.name === "AbortError");
    console.error(`[llm] ${aborted ? "timeout" : "network error"}`);
    return { ok: false, reason: aborted ? "timeout" : "network" };
  }
}

/** Backward-compatible wrapper: returns null on any failure. */
export async function callLLM(req: LLMRequest): Promise<LLMResult | null> {
  const r = await callLLMDetailed(req);
  return r.ok ? r.result : null;
}

export type LLMJsonResult<T> =
  | { ok: true; data: T; engineUsed: LLMResult["engineUsed"] }
  | { ok: false; reason: LLMFailureReason | "invalid_json" };

/**
 * Calls the LLM expecting JSON, validates/coerces it with `sanitize`
 * (return null to reject) and retries once at temperature 0 with a repair hint.
 */
export async function callLLMJson<T>(
  req: LLMRequest,
  sanitize: (raw: unknown) => T | null
): Promise<LLMJsonResult<T>> {
  let lastReason: LLMFailureReason | "invalid_json" = "invalid_json";
  const target = resolveTarget(req);
  const totalTimeout = (target?.provider === "local" ? req.localTimeoutMs : undefined) ?? req.timeoutMs ?? 60000;
  const deadline = Date.now() + totalTimeout;

  for (let attempt = 0; attempt < 2; attempt++) {
    const timeLeft = deadline - Date.now();
    if (timeLeft < 1) break;
    const r = await callLLMDetailed({
      ...req,
      timeoutMs: timeLeft,
      // A caller that set localTimeoutMs already budgeted for a slow local model; keep its deadline.
      strictTimeout: req.strictTimeout || (target?.provider === "local" && req.localTimeoutMs !== undefined),
      jsonMode: true,
      temperature: attempt === 0 ? req.temperature ?? 0.2 : 0,
      systemPrompt:
        attempt === 0
          ? req.systemPrompt
          : `${req.systemPrompt}\n\nReturn one complete JSON object matching the schema, without Markdown or surrounding prose.`,
    });
    if (!r.ok) {
      lastReason = r.reason;
      // Missing provider or auth problems will not improve on retry.
      if (["no_provider", "timeout", "http_401", "http_403"].includes(r.reason)) break;
      if (req.trace) interviewLog("[AI] Evaluation retry", { ...req.trace, reason: r.reason, attempt: attempt + 1 });
      continue;
    }
    const parsed = safeParseJSON<unknown>(r.result.text);
    const clean = parsed === null ? null : sanitize(parsed);
    if (clean !== null) {
      return { ok: true, data: clean, engineUsed: r.result.engineUsed };
    }
    lastReason = "invalid_json";
    if (req.trace) interviewLog("[AI] Structured response rejected", { ...req.trace, attempt: attempt + 1, parsed: parsed !== null });
  }
  return { ok: false, reason: lastReason };
}

export function safeParseJSON<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    const jsonSlice =
      firstBrace !== -1 && lastBrace !== -1
        ? cleaned.slice(firstBrace, lastBrace + 1)
        : cleaned;
    return JSON.parse(jsonSlice) as T;
  } catch {
    return null;
  }
}
