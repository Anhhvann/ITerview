import { pickModel } from "@/core/ai/llm-client";
import { NextRequest, NextResponse } from "next/server";
import { isRecord } from "@/core/ai/json-tools";
import { IT_TRACKS, CAREER_LEVELS, INTERVIEW_TYPES, PRESSURE_LEVELS } from "@/config/tracks";
import {
  claimInterview, createInterview, deleteInterview, getInterview, releaseInterview, saveInterview, validSessionAccess,
  type SessionSnapshot,
} from "@/core/interview/session-db";
import { pickSeeds } from "@/core/seeds/seed-bank";
import { advanceInterview, initialInterview, InterviewAIUnavailable, sanitizeInterviewConfig } from "@/core/interview/orchestrator";
import { buildSessionReport } from "@/core/interview/session-report";
import { redactContact } from "@/core/cv/profile";
import { interviewLog } from "@/core/interview/diagnostics";
import type { AIConfig, InterviewConfig, InterviewTurn } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 150;

const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: { "Cache-Control": "no-store" } });
const error = (code: string, status: number) => json({ error: code }, status);

function access(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const token = req.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] ?? "";
  return validSessionAccess(id, token) ? { id, token } : null;
}

function publicSnapshot(snapshot: SessionSnapshot) {
  const { state, report, config } = snapshot;
  if (report || config.feedbackMode === "practice") return json({ state, report });
  const turns = state.turns.map(({ assessment: _assessment, asked: _asked, ...turn }) => turn);
  return json({ state: { ...state, turns, suspended: undefined } });
}

export async function GET(req: NextRequest) {
  const auth = access(req);
  if (!auth) return error("session_not_found", 404);
  try {
    const snapshot = getInterview(auth.id, auth.token);
    return snapshot ? publicSnapshot(snapshot) : error("session_not_found", 404);
  } catch {
    return error("session_storage", 503);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = access(req);
  if (!auth) return error("session_not_found", 404);
  try {
    deleteInterview(auth.id, auth.token);
    return new NextResponse(null, { status: 204 });
  } catch {
    return error("session_storage", 503);
  }
}

function validConfig(input: unknown): input is InterviewConfig {
  if (!isRecord(input)) return false;
  return typeof input.track === "string" && Object.hasOwn(IT_TRACKS, input.track) &&
    CAREER_LEVELS.some((level) => level.id === input.level) &&
    INTERVIEW_TYPES.some((type) => type.id === input.type) && PRESSURE_LEVELS.some((p) => p.id === input.pressure) &&
    (input.language === "vi" || input.language === "en") && (input.feedbackMode === "mock" || input.feedbackMode === "practice") &&
    typeof input.personaId === "string" && Number.isInteger(input.questionCount) && Number(input.questionCount) >= 1 && Number(input.questionCount) <= 12 &&
    Number.isInteger(input.durationMinutes) && Number(input.durationMinutes) >= 1 && Number(input.durationMinutes) <= 90 &&
    (!input.cvSkills || (Array.isArray(input.cvSkills) && input.cvSkills.every((s) => typeof s === "string"))) &&
    (!input.jdText || typeof input.jdText === "string") && (!input.cvText || typeof input.cvText === "string") &&
    (!input.candidateProfile || (isRecord(input.candidateProfile) && input.candidateProfile.version === 1 &&
      ["projects", "experience", "skills"].every((key) => Array.isArray((input.candidateProfile as Record<string, unknown>)[key]))));
}

function readAnswer(raw: unknown, phase: InterviewTurn["phase"]): InterviewTurn | undefined {
  if (!isRecord(raw) || typeof raw.id !== "string" || !/^[\w-]{8,90}$/.test(raw.id) ||
      typeof raw.text !== "string" || !raw.text.trim() || raw.text.length > 4000) return;
  const measure = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(5400, Math.round(v))) : undefined;
  return {
    id: raw.id, speaker: "user", phase, text: raw.text.trim(),
    timestamp: new Date().toISOString(), inputMode: raw.inputMode === "voice" ? "voice" : "text",
    durationSec: raw.inputMode === "voice" ? measure(raw.durationSec) : undefined,
    silenceSec: raw.inputMode === "voice" ? measure(raw.silenceSec) : undefined,
    retryPrevious: raw.retryPrevious === true,
  };
}

export async function POST(req: NextRequest) {
  const auth = access(req);
  if (!auth) return error("session_not_found", 404);
  const { id, token } = auth;
  let lease: string | undefined;
  try {
    const text = await req.text();
    if (text.length > 240_000) return error("request_too_large", 413);
    const body: unknown = JSON.parse(text);
    if (!isRecord(body) || !["turn", "finish"].includes(String(body.action))) return error("bad_request", 400);
    let snapshot = getInterview(id, token);
    if (!snapshot && body.action === "turn" && !body.answer && validConfig(body.config)) {
      const config = sanitizeInterviewConfig(body.config);
      // Chosen here, never from the client body: open-dataset ideas for this role and level.
      config.seedIdeas = pickSeeds({ track: config.track, level: config.level, behavioral: config.type === "behavioral", count: config.questionCount + 4 })
        .map((q) => q.question.slice(0, 220));
      createInterview(id, token, config, initialInterview(config, Date.now()));
      snapshot = getInterview(id, token);
      if (snapshot) interviewLog("[Interview] Session initialized", { sessionId: id, track: config.track, level: config.level });
    }
    if (!snapshot) return error("session_not_found", 404);
    if (snapshot.report) return publicSnapshot(snapshot);
    lease = claimInterview(id, token);
    if (!lease) return error("session_busy", 409);
    snapshot = getInterview(id, token);
    if (!snapshot) return error("session_not_found", 404);
    const { config } = snapshot;
    let { state } = snapshot;
    if (snapshot.report) return publicSnapshot(snapshot);
    const rawAi = isRecord(body.aiConfig) ? body.aiConfig as Partial<AIConfig> : {};
    const aiConfig: Partial<AIConfig> = { ...rawAi, model: pickModel(rawAi, "interview") };
    const queued = state.turns.at(-1)?.evaluationStatus === "PENDING" ? state.turns.at(-1) : undefined;
    const processQueued = async () => {
      if (!queued) return;
      state = await advanceInterview(config, { ...state, turns: state.turns.slice(0, -1) }, queued, aiConfig, Date.now());
    };
    if (body.action === "finish") {
      await processQueued();
      const report = buildSessionReport(id, config, state, Date.now());
      if (!saveInterview(id, token, lease, state, report)) return error("session_not_found", 404);
      interviewLog("[Report] Evaluations aggregated", { sessionId: id, assessed: report.competencyResults?.assessed, failed: report.competencyResults?.unassessed });
      interviewLog("[Report] Report generated", { sessionId: id, status: report.competencyResults?.status });
      return publicSnapshot({ config, state, report });
    }
    let answer = body.answer ? readAnswer(body.answer, state.phase) : undefined;
    if (body.answer && !answer) return error("invalid_answer", 400);
    if (queued) {
      if (answer?.id !== queued.id) return error("answer_pending", 409);
      await processQueued();
      if (!saveInterview(id, token, lease, state)) return error("session_not_found", 404);
      return publicSnapshot({ config, state });
    }
    if (answer && state.turns.some((turn) => turn.speaker === "user" && turn.id === answer!.id)) return publicSnapshot(snapshot);
    if (!answer && state.turns.length) return publicSnapshot(snapshot);
    if (answer && ((state.phase === "COMPLETED" && !(config.feedbackMode === "practice" && answer.retryPrevious)) ||
      state.turns.at(-1)?.id !== body.expectedTurn)) return publicSnapshot(snapshot);
    if (answer) {
      answer = { ...answer, text: redactContact(answer.text), sessionId: id,
        questionId: state.turns.at(-1)?.asked?.id, evaluationStatus: "PENDING" };
      interviewLog("[Interview] Answer received", { sessionId: id, answerId: answer.id, questionId: answer.questionId, inputMode: answer.inputMode });
      if (!saveInterview(id, token, lease, { ...state, turns: [...state.turns, answer] }, undefined, true)) return error("session_not_found", 404);
      interviewLog("[Interview] Answer persisted", { sessionId: id, answerId: answer.id, questionId: answer.questionId });
    }
    const advanced = await advanceInterview(config, state, answer, aiConfig, Date.now());
    if (!saveInterview(id, token, lease, advanced)) return error("session_not_found", 404);
    interviewLog("[Interview] State updated", { sessionId: id, phase: advanced.phase, turns: advanced.turns.length });
    return publicSnapshot({ config, state: advanced });
  } catch (err) {
    if (err instanceof SyntaxError) return error("bad_request", 400);
    if (err instanceof InterviewAIUnavailable) {
      interviewLog("[AI] Interviewer unavailable", { sessionId: id, reason: err.reason });
      return error("interviewer_busy", 503);
    }
    console.error("[interview session] operation failed", err instanceof Error ? err.name : "unknown");
    return error("session_storage", 503);
  } finally {
    if (lease) releaseInterview(id, token, lease);
  }
}
