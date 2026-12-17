import { pickModel } from "@/core/ai/llm-client";
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAppStore } from "@/core/store/app-store";
import type { CVAnalysis, CareerLevel, ITTrackId } from "@/types";

export const MAX_CV_BYTES = 5 * 1024 * 1024;

export type CvStep = "idle" | "check" | "analyze" | "save";

export type CvErrorCode = "type" | "size" | "empty" | "network" | "server";

export interface CvAnalyzeError {
  code: CvErrorCode;
  /** Real message from the API when `code === "server"`. */
  detail?: string;
}

export interface CvAnalyzeInput {
  file?: File | null;
  cvText?: string;
  jdText?: string;
  track: ITTrackId;
  level: CareerLevel;
  /** Keep the original file name when re-scoring pasted/edited text. */
  fileName?: string;
}

export function validateCvFile(file: File): CvErrorCode | null {
  if (!/\.(pdf|docx)$/i.test(file.name)) return "type";
  if (file.size > MAX_CV_BYTES) return "size";
  return null;
}

/** Calls /api/v1/cv/analyze and exposes the stages the client can truly observe. */
export function useCvAnalyze() {
  const { aiConfig } = useAppStore();
  const [step, setStep] = useState<CvStep>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<CvAnalyzeError | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stopTimer, []);

  const run = useCallback(
    async (input: CvAnalyzeInput): Promise<CVAnalysis | null> => {
      setError(null);
      setStep("check");
      const text = (input.cvText ?? "").trim();
      if (input.file) {
        const bad = validateCvFile(input.file);
        if (bad) {
          setError({ code: bad });
          setStep("idle");
          return null;
        }
      } else if (text.length < 25) {
        setError({ code: "empty" });
        setStep("idle");
        return null;
      }

      setStep("analyze");
      setElapsed(0);
      const started = Date.now();
      timer.current = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);

      try {
        const fd = new FormData();
        if (input.file) fd.append("file", input.file);
        if (text) fd.append("cvText", text);
        if (input.jdText?.trim()) fd.append("jdText", input.jdText.trim());
        fd.append("track", input.track);
        fd.append("level", input.level);
        fd.append("aiProvider", aiConfig.provider);
        if (aiConfig.apiKey) fd.append("aiApiKey", aiConfig.apiKey);
        if (aiConfig.baseUrl) fd.append("aiBaseUrl", aiConfig.baseUrl);
        if (aiConfig.model) fd.append("aiModel", aiConfig.model);
        if (aiConfig.taskModels) fd.append("aiTaskModels", JSON.stringify(aiConfig.taskModels));

        const res = await fetch("/api/v1/cv/analyze", { method: "POST", body: fd });
        const data = (await res.json().catch(() => null)) as (CVAnalysis & { error?: string }) | null;
        if (!res.ok || !data || data.error) {
          setError({ code: "server", detail: data?.error });
          setStep("idle");
          return null;
        }
        setStep("save");
        return input.fileName ? { ...data, fileName: input.fileName } : data;
      } catch {
        setError({ code: "network" });
        setStep("idle");
        return null;
      } finally {
        stopTimer();
      }
    },
    [aiConfig]
  );

  const finish = useCallback(() => setStep("idle"), []);

  return { run, step, elapsed, error, setError, finish, busy: step === "check" || step === "analyze" };
}
