"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { initialRoomState, roomReducer, type RoomState } from "@/core/interview/room-machine";
import { saveActiveSession, clearActiveSession, type ActiveSession } from "@/core/interview/session-storage";
import { useAppStore } from "@/core/store/app-store";
import { startMicMeter, type MicMeter } from "@/core/voice/mic-meter";
import { loadVoicePrefs, type VoicePrefs } from "@/core/voice/prefs";
import { getSttProvider, getTtsProvider, voiceLocale, type SttSession } from "@/core/voice";
import type { InterviewReport } from "@/types";

export interface LatencyRecord {
  at: number;
  /** Speech end (or send, for typed answers) to the first audio of the interviewer. */
  toVoiceMs: number | null;
  /** Server round trip of /interview/turn. */
  apiMs: number;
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
  const [muted, setMuted] = useState(false);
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

  useEffect(() => setPrefs(loadVoicePrefs()), []);

  // ---- boot: fresh start or resume ------------------------------------------------
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    if (session.room.turns.length > 0) dispatch({ type: "RESTORE", saved: session.room });
    else dispatch({ type: "START", t: Date.now() });
  }, [session.room]);

  // ---- requests: one fetch per request id -----------------------------------------
  useEffect(() => {
    const req = state.request;
    if (!req || fired.current.has(req.id)) return;
    fired.current.add(req.id);

    const fail = (message: string) => dispatch({ type: "REQUEST_FAILED", requestId: req.id, message });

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
    const recordLatency = () => {
      if (!latencyPending.current) return;
      latencyPending.current = false;
      const toVoiceMs = marks.current.speechEnd ? Date.now() - marks.current.speechEnd : null;
      const rec = { at: Date.now(), toVoiceMs, apiMs: marks.current.apiMs };
      setLatencies((l) => [...l.slice(-9), rec]);
      console.info("[interview latency]", rec);
    };
    if (muted || !tts.isSupported()) {
      recordLatency();
      const id = setTimeout(() => dispatch({ type: "AI_SPOKEN" }), 0);
      return () => clearTimeout(id);
    }
    tts.speak(lastAiText, {
      lang: locale,
      rate: prefs.rate,
      voiceName: prefs.voiceName,
      onStart: recordLatency,
      onEnd: () => dispatch({ type: "AI_SPOKEN" }),
      onError: () => dispatch({ type: "AI_SPOKEN" }),
    });
    // Some engines never fire `end` (stalled queue, missing voice): do not leave the user stuck.
    const watchdog = setTimeout(() => dispatch({ type: "AI_SPOKEN" }), 5000 + (lastAiText.length * 90) / Math.max(0.5, prefs.rate));
    return () => {
      clearTimeout(watchdog);
      tts.cancel();
    };
  }, [state.status, lastAiId, lastAiText, muted, tts, locale, prefs.rate, prefs.voiceName]);

  // ---- speech recognition + level meter while listening ----------------------------
  const restarts = useRef(0);
  useEffect(() => {
    if (state.status !== "listening") {
      restarts.current = 0;
      return;
    }
    let session: SttSession | null = null;
    let meter: MicMeter | null = null;
    let cancelled = false;

    const begin = () => {
      session = stt.start(locale, {
        onInterim: (text) => {
          marks.current.speechEnd = Date.now();
          dispatch({ type: "SPEECH", t: Date.now(), interim: text });
        },
        onFinal: (text) => {
          marks.current.speechEnd = Date.now();
          dispatch({ type: "SPEECH", t: Date.now(), interim: "", final: text });
        },
        onError: (code) => {
          if (code === "no-speech") return; // onEnd below restarts
          cancelled = true;
          dispatch({ type: "MIC_ERROR", message: code });
        },
        onEnd: () => {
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

    void startMicMeter(setBars, BARS).then((r) => {
      if (!r.ok) return;
      if (cancelled) r.meter.stop();
      else meter = r.meter;
    });

    return () => {
      cancelled = true;
      session?.stop(); // lets a trailing final phrase arrive (appended to the draft)
      meter?.stop();
      setBars(Array(BARS).fill(0));
    };
  }, [state.status, stt, locale]);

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
        dispatch({ type: "SEND", t });
      }
    }, 100);
    return () => clearInterval(id);
  }, [deadline, prefs.silenceMs]);

  // ---- clock + persistence ----------------------------------------------------------
  useEffect(() => {
    if (state.status === "done" || state.status === "finishing") return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [state.status]);

  useEffect(() => {
    if (state.status === "done" || state.request?.kind === "evaluate") return;
    const id = setTimeout(() => {
      saveActiveSession({
        ...session,
        elapsedSec,
        room: { language: state.language, turns: state.turns, phase: state.phase, mainIdx: state.mainIdx, followUps: state.followUps, draft: state.draft },
      });
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.turns, state.phase, state.mainIdx, state.followUps, state.draft, state.status, elapsedSec]);

  // ---- actions -----------------------------------------------------------------------
  const toggleMic = useCallback(() => {
    if (!voiceMode) return;
    dispatch({ type: "TOGGLE_MIC", t: Date.now() });
  }, [voiceMode]);
  const send = useCallback(() => {
    const t = Date.now();
    marks.current.speechEnd = marks.current.speechEnd || t;
    if (stateRef.current.usedVoice === false) marks.current.speechEnd = t;
    dispatch({ type: "SEND", t });
  }, []);
  const stopAi = useCallback(() => dispatch({ type: "STOP_AI" }), []);
  const editDraft = useCallback((text: string) => dispatch({ type: "EDIT_DRAFT", text }), []);
  const retry = useCallback(() => dispatch({ type: "RETRY" }), []);
  const finish = useCallback(() => dispatch({ type: "FINISH" }), []);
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
    toggleMic,
    send,
    stopAi,
    editDraft,
    retry,
    finish,
    cancelAutoSend,
  };
}
