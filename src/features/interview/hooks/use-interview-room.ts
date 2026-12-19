"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { initialRoomState, roomReducer, type RoomState } from "@/core/interview/room-machine";
import { saveActiveSession, clearActiveSession, sessionRequest, type ActiveSession } from "@/core/interview/session-storage";
import type { InterviewState } from "@/core/interview/orchestrator";
import { useAppStore } from "@/core/store/app-store";
import { startMicMeter, type MicMeter } from "@/core/voice/mic-meter";
import { loadVoicePrefs, type VoicePrefs } from "@/core/voice/prefs";
import { INTERVIEW_PERSONAS } from "@/config/tracks";
import { getSttProvider, getTtsProvider, voiceLocale, type SttSession } from "@/core/voice";
import type { InterviewReport } from "@/types";

export interface LatencyRecord {
  at: number;
  /** Speech end (or send, for typed answers) to the first audio of the interviewer. */
  toVoiceMs: number | null;
  /** Server round trip of /interview/turn. */
  apiMs: number;
}

type ServerRoom = { state?: InterviewState; report?: InterviewReport; error?: string };

function persisted(state: Pick<RoomState, "turns" | "phase" | "mainIdx" | "followUps" | "finishAfterTurn">, language: RoomState["language"], draft: string) {
  return { language, turns: state.turns, phase: state.phase, mainIdx: state.mainIdx, followUps: state.followUps, draft, finishAfterTurn: state.finishAfterTurn };
}

const BARS = 24;
const MAX_STT_RESTARTS = 5;

/** Drives the interview room: wires the pure state machine to STT, TTS, mic meter, API and storage. */
export function useInterviewRoom(session: ActiveSession) {
  const { aiConfig, addInterviewReport } = useAppStore();
  const { config } = session;
  const locale = voiceLocale(config.language);

  const [state, dispatch] = useReducer(roomReducer, config.language, initialRoomState);
  const stateRef = useRef<RoomState>(state);
  stateRef.current = state;

  const [elapsedSec, setElapsedSec] = useState(session.elapsedSec);
  const [bars, setBars] = useState<number[]>(() => Array(BARS).fill(0));
  const [muted, setMuted] = useState(session.inputMode === "text");
  const [serverStarted, setServerStarted] = useState(session.startedAt);
  const [now, setNow] = useState(() => Date.now());
  const [cancelledAt, setCancelledAt] = useState<number | null>(null);
  const [latencies, setLatencies] = useState<LatencyRecord[]>([]);
  const [reportId, setReportId] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<VoicePrefs>(() => loadVoicePrefs());

  const stt = useMemo(() => getSttProvider(), []);
  const tts = useMemo(() => getTtsProvider(), []);
  const voiceMode = session.inputMode === "voice" && stt.isSupported();

  const fired = useRef(new Set<number>());
  const marks = useRef({ speechEnd: 0, apiMs: 0 });
  const latencyPending = useRef(false);
  const autoRetried = useRef("");
  const complete = (report: InterviewReport, requestId?: number) => {
    addInterviewReport(report);
    if (requestId !== undefined) dispatch({ type: "FINISHED", requestId });
    setReportId(session.id);
  };

  useEffect(() => setPrefs(loadVoicePrefs()), []);

  // ---- boot: fresh start or resume ------------------------------------------------
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const startOrRestore = () => {
      if (session.room.turns.length > 0) dispatch({ type: "RESTORE", saved: session.room });
      else dispatch({ type: "START", t: Date.now() });
    };
    if (!session.token || !session.room.turns.length) return startOrRestore();
    void sessionRequest(session, { signal: AbortSignal.timeout(7000) }).then(async (response) => {
      if (!response.ok) return startOrRestore();
      const data = await response.json() as ServerRoom;
      if (data.report) return complete(data.report);
      if (!data.state?.turns.length) return startOrRestore();
      setServerStarted(data.state.startedAt);
      const pending = session.room.turns.at(-1);
      if (pending?.speaker === "user" && !data.state.turns.some((turn) => turn.id === pending.id)) {
        return startOrRestore();
      }
      if (data.state.turns.at(-1)?.speaker === "user") {
        dispatch({ type: "RESTORE", saved: { ...persisted(data.state, config.language, session.room.draft), finishAfterTurn: session.room.finishAfterTurn } });
        return;
      }
      dispatch({ type: "SERVER_ROOM", saved: { ...persisted(data.state, config.language, session.room.draft), finishAfterTurn: session.room.finishAfterTurn } });
    }).catch(startOrRestore);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // ---- requests: one fetch per request id -----------------------------------------
  useEffect(() => {
    const req = state.request;
    if (!req || fired.current.has(req.id)) return;
    fired.current.add(req.id);

    const fail = (message: string) => {
      dispatch({ type: "REQUEST_FAILED", requestId: req.id, message });
      // A slow model is usually fine on a second try: retry once automatically before asking the user.
      const turnKey = `${state.turns.length}:${state.turns.at(-1)?.id ?? ""}`;
      if (message === "interviewer_busy" && autoRetried.current !== turnKey) {
        autoRetried.current = turnKey;
        setTimeout(() => dispatch({ type: "RETRY" }), 1500);
      }
    };

    if (session.token) {
      const started = Date.now();
      const last = state.turns.at(-1);
      const expectedTurn = state.turns.findLast((turn) => turn.speaker === "ai")?.id;
      const pending = last?.speaker === "user" ? last : undefined;
      const body = req.kind === "evaluate" ? { action: "finish", aiConfig } : {
        action: "turn", config: !state.turns.length ? config : undefined,
        answer: pending, expectedTurn, aiConfig,
      };
      saveActiveSession({ ...session, elapsedSec, room: persisted(state, config.language, state.draft) });
      void (async () => {
        try {
          const res = await sessionRequest(session, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body), signal: AbortSignal.timeout(150_000),
          });
          const data = await res.json().catch(() => null) as ServerRoom | null;
          if (stateRef.current.request?.id !== req.id) return;
          if (!res.ok || !data?.state) return fail(data?.error ?? `HTTP ${res.status}`);
          if (data.report) return complete(data.report, req.id);
          if (req.kind === "evaluate") return fail("session_storage");
          setServerStarted(data.state.startedAt);
          marks.current.apiMs = Date.now() - started;
          latencyPending.current = true;
          const conflict = pending && !data.state.turns.some((turn) => turn.id === pending.id);
          dispatch({ type: "SERVER_ROOM", requestId: req.id, saved: persisted(data.state, config.language, conflict ? pending.text : ""), speak: !conflict });
        } catch {
          fail("network");
        }
      })();
      return;
    }

    if (req.kind === "turn") {
      const started = Date.now();
      void (async () => {
        try {
          const res = await fetch("/api/v1/interview/turn", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              config,
              history: state.turns,
              currentPhase: state.phase,
              mainQuestionIndex: state.mainIdx,
              followUpCount: state.followUps,
              aiConfig,
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data?.reply) return fail(data?.error ?? `HTTP ${res.status}`);
          marks.current.apiMs = Date.now() - started;
          latencyPending.current = true;
          dispatch({
            type: "AI_REPLY",
            requestId: req.id,
            reply: String(data.reply),
            nextPhase: data.nextPhase,
            nextIdx: data.nextMainQuestionIndex,
            nextFollowUps: data.nextFollowUpCount,
            isFollowUp: Boolean(data.isFollowUp),
            questionId: data.questionId,
            evaluation: data.evaluation,
            t: Date.now(),
          });
        } catch {
          fail("network");
        }
      })();
    } else {
      void (async () => {
        try {
          const res = await fetch("/api/v1/interview/evaluate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId: session.id, config, transcript: state.turns, aiConfig }),
          });
          const data = (await res.json().catch(() => null)) as (InterviewReport & { error?: string }) | null;
          if (!res.ok || !data || data.error || !data.sessionId) return fail(data?.error ?? `HTTP ${res.status}`);
          addInterviewReport({ ...data, sessionId: session.id });
          clearActiveSession(session.id);
          dispatch({ type: "FINISHED", requestId: req.id });
          setReportId(session.id);
        } catch {
          fail("network");
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.request]);

  // ---- interviewer voice -----------------------------------------------------------
  const lastAi = [...state.turns].reverse().find((t) => t.speaker === "ai");
  const lastAiId = lastAi?.id;
  const lastAiText = lastAi?.text;
  useEffect(() => {
    if (state.status !== "asking" || !lastAiText) return;
    const recordLatency = (audioStarted: boolean) => {
      if (!latencyPending.current) return;
      latencyPending.current = false;
      const toVoiceMs = audioStarted && marks.current.speechEnd ? Date.now() - marks.current.speechEnd : null;
      const rec = { at: Date.now(), toVoiceMs, apiMs: marks.current.apiMs };
      setLatencies((l) => [...l.slice(-9), rec]);
    };
    if (muted || !tts.isSupported()) {
      recordLatency(false);
      const id = setTimeout(() => dispatch({ type: "AI_SPOKEN" }), 0);
      return () => clearTimeout(id);
    }
    const personaIdx = Math.max(0, INTERVIEW_PERSONAS.findIndex((p) => p.id === config.personaId));
    tts.speak(lastAiText, {
      lang: locale,
      rate: prefs.rate,
      voiceName: prefs.voiceName,
      gender: INTERVIEW_PERSONAS[personaIdx].voiceGender,
      slot: personaIdx,
      onStart: () => recordLatency(true),
      onEnd: () => dispatch({ type: "AI_SPOKEN" }),
      onError: () => {
        recordLatency(false);
        dispatch({ type: "AI_SPOKEN" });
      },
    });
    // Some engines never fire `end` (stalled queue, missing voice): do not leave the user stuck.
    const watchdog = setTimeout(() => {
      recordLatency(false);
      dispatch({ type: "AI_SPOKEN" });
    }, 5000 + (lastAiText.length * 90) / Math.max(0.5, prefs.rate));
    return () => {
      clearTimeout(watchdog);
      tts.cancel();
    };
  }, [state.status, lastAiId, lastAiText, muted, tts, locale, prefs.rate, prefs.voiceName]);

  // ---- speech recognition + level meter while listening ----------------------------
  const restarts = useRef(0);
  const speechGeneration = useRef(0);
  const stopRecognition = useRef<(() => void) | null>(null);
  const flush = useRef<{ action: "SEND" | "FINISH"; timer: ReturnType<typeof setTimeout> } | null>(null);
  const completeVoiceTurn = useCallback(() => {
    if (!flush.current) return;
    const { action, timer } = flush.current;
    clearTimeout(timer);
    flush.current = null;
    dispatch({ type: action, t: Date.now() });
  }, []);
  const submit = useCallback((action: "SEND" | "FINISH") => {
    if (flush.current) return;
    if (stateRef.current.status === "listening" && stopRecognition.current) {
      flush.current = { action, timer: setTimeout(completeVoiceTurn, 650) };
      stopRecognition.current();
    } else dispatch({ type: action, t: Date.now() });
  }, [completeVoiceTurn]);
  useEffect(() => {
    if (state.status !== "listening") {
      restarts.current = 0;
      return;
    }
    let session: SttSession | null = null;
    let meter: MicMeter | null = null;
    let cancelled = false;
    const generation = ++speechGeneration.current;

    const begin = () => {
      session = stt.start(locale, {
        onInterim: (text) => {
          if (cancelled || generation !== speechGeneration.current) return;
          marks.current.speechEnd = Date.now();
          dispatch({ type: "SPEECH", t: Date.now(), interim: text });
        },
        onFinal: (text) => {
          if (generation !== speechGeneration.current || (cancelled && stateRef.current.status !== "waiting")) return;
          marks.current.speechEnd = Date.now();
          dispatch({ type: "SPEECH", t: Date.now(), interim: "", final: text });
        },
        onError: (code) => {
          if (code === "no-speech") return; // onEnd below restarts
          cancelled = true;
          dispatch({ type: "MIC_ERROR", message: code });
        },
        onEnd: () => {
          if (flush.current && generation === speechGeneration.current) return completeVoiceTurn();
          if (cancelled || stateRef.current.status !== "listening") return;
          if (restarts.current >= MAX_STT_RESTARTS) {
            dispatch({ type: "MIC_ERROR", message: "other" });
            return;
          }
          restarts.current++;
          begin(); // browsers end continuous recognition after a pause: keep the mic open
        },
      });
    };
    begin();
    stopRecognition.current = () => session?.stop();

    void startMicMeter(setBars, BARS).then((r) => {
      if (!r.ok) return;
      if (cancelled) r.meter.stop();
      else meter = r.meter;
    });

    return () => {
      cancelled = true;
      stopRecognition.current = null;
      if (flush.current) { clearTimeout(flush.current.timer); flush.current = null; }
      if (stateRef.current.status === "waiting") session?.stop();
      else session?.abort();
      meter?.stop();
      setBars(Array(BARS).fill(0));
    };
  }, [state.status, stt, locale, completeVoiceTurn]);

  // ---- auto-send after silence (can be cancelled) ----------------------------------
  const deadline =
    state.status === "listening" && state.lastActivityAt !== null && state.lastActivityAt !== cancelledAt && `${state.draft}${state.interim}`.trim()
      ? state.lastActivityAt + prefs.silenceMs
      : null;
  useEffect(() => {
    if (deadline === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= deadline) {
        marks.current.speechEnd = deadline - prefs.silenceMs;
        submit("SEND");
      }
    }, 100);
    return () => clearInterval(id);
  }, [deadline, prefs.silenceMs, submit]);

  // ---- clock + persistence ----------------------------------------------------------
  useEffect(() => {
    if (state.status === "done" || state.status === "finishing") return;
    const tick = () => setElapsedSec((s) => session.token ? Math.max(0, Math.floor((Date.now() - serverStarted) / 1000)) : s + 1);
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [state.status, serverStarted, session.token]);

  useEffect(() => {
    if (session.token && config.durationMinutes && elapsedSec >= config.durationMinutes * 60 &&
      ["asking", "waiting", "listening"].includes(state.status) && state.turns.length) submit("FINISH");
  }, [session.token, config.durationMinutes, elapsedSec, state.status, state.turns.length, submit]);

  useEffect(() => {
    if (reportId || state.status === "done" || (state.status === "thinking" && !state.request) || state.request?.kind === "evaluate") return;
    const id = setTimeout(() => {
      saveActiveSession({
        ...session,
        elapsedSec,
        room: persisted(state, state.language, state.draft),
      });
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.turns, state.phase, state.mainIdx, state.followUps, state.draft, state.status, elapsedSec, reportId]);

  // ---- actions -----------------------------------------------------------------------
  const toggleMic = useCallback(() => {
    if (!voiceMode) return;
    // Barge-in: if AI is speaking, immediately cancel TTS and open the mic in one tap/keypress.
    if (stateRef.current.status === "asking") {
      tts.cancel();
      dispatch({ type: "STOP_AI" });
    }
    dispatch({ type: "TOGGLE_MIC", t: Date.now() });
  }, [voiceMode, tts]);
  const send = useCallback(() => {
    const t = Date.now();
    marks.current.speechEnd = marks.current.speechEnd || t;
    if (stateRef.current.usedVoice === false) marks.current.speechEnd = t;
    submit("SEND");
  }, [submit]);
  const stopAi = useCallback(() => dispatch({ type: "STOP_AI" }), []);
  const editDraft = useCallback((text: string) => dispatch({ type: "EDIT_DRAFT", text }), []);
  const retry = useCallback(() => dispatch({ type: "RETRY" }), []);
  const finish = useCallback(() => submit("FINISH"), [submit]);
  const practiceRetry = useCallback((text: string) => dispatch({ type: "PRACTICE_RETRY", text, t: Date.now() }), []);
  const skipQuestion = useCallback(() => {
    const t = Date.now();
    marks.current.speechEnd = t;
    dispatch({ type: "SKIP_QUESTION", t });
  }, []);
  const cancelAutoSend = useCallback(() => setCancelledAt(stateRef.current.lastActivityAt), []);

  return {
    state,
    elapsedSec,
    bars,
    muted,
    setMuted,
    voiceMode,
    sttProviderId: stt.id,
    ttsSupported: tts.isSupported(),
    autoSendMsLeft: deadline === null ? null : Math.max(0, deadline - now),
    prefs,
    latencies,
    reportId,
    practiceRetry,
    skipQuestion,
    toggleMic,
    send,
    stopAi,
    editDraft,
    retry,
    finish,
    cancelAutoSend,
  };
}
