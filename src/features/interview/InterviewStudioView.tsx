"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CAREER_LEVELS,
  INTERVIEW_PERSONAS,
  INTERVIEW_TYPES,
  IT_TRACK_LIST,
  PRESSURE_LEVELS,
} from "@/config/tracks";
import { analyzeTextFillers } from "@/core/speech/metrics";
import { useAppStore } from "@/core/store/app-store";
import {
  CareerLevel,
  ITTrackId,
  InterviewConfig,
  InterviewLanguage,
  InterviewPhase,
  InterviewReport,
  InterviewTurn,
  InterviewType,
  PressureLevel,
} from "@/types";
import { Badge, Button, SurfaceCard } from "@/components/ui/primitives";
import { useVoiceEngine } from "./hooks/useVoiceEngine";
import { VoiceOrb } from "./components/VoiceOrb";
import { InterviewReportView } from "./components/InterviewReportView";

type StudioStage = "LOBBY" | "LIVE" | "REPORT";

export function InterviewStudioView() {
  const searchParams = useSearchParams();
  const { profile, cvHistory, activeCvId, addInterviewReport, aiConfig } =
    useAppStore();

  const preselectedCvId = searchParams.get("cvId") || activeCvId || "";

  const [stage, setStage] = useState<StudioStage>("LOBBY");
  const [track, setTrack] = useState<ITTrackId>(profile.targetTrack);
  const [level, setLevel] = useState<CareerLevel>(profile.targetLevel);
  const [interviewType, setInterviewType] = useState<InterviewType>(
    preselectedCvId ? "resume" : "technical"
  );
  const [language, setLanguage] = useState<InterviewLanguage>("vi");
  const [pressure, setPressure] = useState<PressureLevel>("standard");
  const [personaId, setPersonaId] = useState<string>(INTERVIEW_PERSONAS[0].id);
  const [questionCount, setQuestionCount] = useState<number>(4);
  const [selectedCvId, setSelectedCvId] = useState<string>(preselectedCvId);
  const [jdText, setJdText] = useState<string>("");

  const [sessionId, setSessionId] = useState<string>("");
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [phase, setPhase] = useState<InterviewPhase>("GREETING");
  const [mainQuestionIndex, setMainQuestionIndex] = useState<number>(0);
  const [followUpCount, setFollowUpCount] = useState<number>(0);
  const [draftAnswer, setDraftAnswer] = useState<string>("");
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const [evaluating, setEvaluating] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);

  const turnStartTimeRef = useRef<number>(Date.now());
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const voice = useVoiceEngine(language);

  const selectedCV = cvHistory.find((c) => c.id === selectedCvId);
  const persona =
    INTERVIEW_PERSONAS.find((p) => p.id === personaId) || INTERVIEW_PERSONAS[0];

  const currentConfig: InterviewConfig = {
    track,
    level,
    type: interviewType,
    language,
    pressure,
    personaId,
    questionCount,
    cvId: selectedCV?.id,
    cvSummary: selectedCV?.summary,
    cvSkills: selectedCV?.detectedSkills,
    cvProjects: selectedCV?.detectedProjects,
    jdText: jdText.trim() || selectedCV?.jdText,
  };

  useEffect(() => {
    if (voice.finalTranscript) {
      setDraftAnswer(voice.finalTranscript);
    }
  }, [voice.finalTranscript]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, voice.interimText]);

  useEffect(() => {
    if (stage !== "LIVE") return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [stage]);

  const requestAITurn = async (
    historyToSend: InterviewTurn[],
    curPhase: InterviewPhase,
    qIdx: number,
    fCount: number
  ) => {
    setAiThinking(true);
    try {
      const res = await fetch("/api/v1/interview/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config: currentConfig,
          history: historyToSend,
          currentPhase: curPhase,
          mainQuestionIndex: qIdx,
          followUpCount: fCount,
          aiConfig,
        }),
      });
      const data = await res.json();
      const aiTurn: InterviewTurn = {
        id: `t_ai_${Date.now()}`,
        speaker: "ai",
        text: data.reply,
        timestamp: new Date().toISOString(),
        phase: data.nextPhase,
        isFollowUp: data.isFollowUp,
      };
      setTurns([...historyToSend, aiTurn]);
      setPhase(data.nextPhase);
      setMainQuestionIndex(data.nextMainQuestionIndex);
      setFollowUpCount(data.nextFollowUpCount);
      turnStartTimeRef.current = Date.now();
      voice.speak(aiTurn.text);
    } finally {
      setAiThinking(false);
    }
  };

  const handleStartInterview = async () => {
    const newId = `sess_${Date.now()}`;
    setSessionId(newId);
    setTurns([]);
    setPhase("GREETING");
    setMainQuestionIndex(0);
    setFollowUpCount(0);
    setDraftAnswer("");
    voice.setFinalTranscript("");
    setElapsedSec(0);
    setStage("LIVE");
    await requestAITurn([], "GREETING", 0, 0);
  };

  const handleSendAnswer = async () => {
    const text = (draftAnswer + " " + voice.interimText).trim();
    if (!text || aiThinking) return;

    voice.stopListening();
    voice.stopSpeaking();

    const durationSec = Math.max(
      2,
      Math.round((Date.now() - turnStartTimeRef.current) / 1000)
    );
    const fillerAnalysis = analyzeTextFillers(text, language);

    const userTurn: InterviewTurn = {
      id: `t_user_${Date.now()}`,
      speaker: "user",
      text,
      timestamp: new Date().toISOString(),
      phase,
      durationSec,
      wordCount: fillerAnalysis.wordCount,
      fillerCount: fillerAnalysis.count,
    };

    const nextHistory = [...turns, userTurn];
    setTurns(nextHistory);
    setDraftAnswer("");
    voice.setFinalTranscript("");

    await requestAITurn(nextHistory, phase, mainQuestionIndex, followUpCount);
  };

  const handleFinishAndEvaluate = async () => {
    voice.stopListening();
    voice.stopSpeaking();
    setEvaluating(true);
    try {
      const res = await fetch("/api/v1/interview/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          config: currentConfig,
          transcript: turns,
          aiConfig,
        }),
      });
      const rep = (await res.json()) as InterviewReport;
      setReport(rep);
      addInterviewReport(rep);
      setStage("REPORT");
    } finally {
      setEvaluating(false);
    }
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (stage === "REPORT" && report) {
    return (
      <InterviewReportView
        report={report}
        onRestart={() => {
          setReport(null);
          setStage("LOBBY");
        }}
      />
    );
  }

  // --- LIVE INTERVIEW ROOM ---
  if (stage === "LIVE") {
    const orbStatus = aiThinking
      ? "thinking"
      : voice.isListening
      ? "listening"
      : voice.isSpeaking
      ? "speaking"
      : "idle";

    return (
      <div className="space-y-4">
        {/* Session Bar */}
        <SurfaceCard className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[13px]">
            <Badge variant="success">Đang phỏng vấn</Badge>
            <span className="font-medium text-[var(--text)]">
              Câu {Math.min(mainQuestionIndex, questionCount)}/{questionCount}
            </span>
            <span className="font-mono text-[var(--muted)] flex items-center gap-1">
              <Clock strokeWidth={1.75} className="h-3.5 w-3.5" />
              {formatClock(elapsedSec)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                voice.setMuted(!voice.muted);
                if (!voice.muted) voice.stopSpeaking();
              }}
            >
              {voice.muted ? (
                <>
                  <VolumeX strokeWidth={1.75} className="h-3.5 w-3.5" /> Đã tắt tiếng
                </>
              ) : (
                <>
                  <Volume2 strokeWidth={1.75} className="h-3.5 w-3.5" /> Loa AI đang bật
                </>
              )}
            </Button>

            <Button
              variant="danger"
              size="sm"
              onClick={handleFinishAndEvaluate}
              disabled={evaluating}
            >
              {evaluating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang chấm điểm...
                </>
              ) : (
                <>
                  <PhoneOff strokeWidth={1.75} className="h-3.5 w-3.5" />
                  Kết thúc & Xem báo cáo
                </>
              )}
            </Button>
          </div>
        </SurfaceCard>

        {/* Split Room */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Voice Controls */}
          <SurfaceCard className="lg:col-span-4 p-5 flex flex-col justify-between">
            <VoiceOrb
              persona={persona}
              status={orbStatus}
              audioLevels={voice.audioLevels}
            />

            <div className="space-y-3 pt-4 border-t border-[var(--border)]">
              {voice.micError && (
                <div className="rounded-[6px] bg-[var(--warning-bg)] border border-[var(--warning-border)] p-3 text-[12px] text-[var(--warning)]">
                  {voice.micError}
                </div>
              )}

              <div className="flex justify-center">
                <button
                  onClick={
                    voice.isListening ? voice.stopListening : voice.startListening
                  }
                  disabled={aiThinking}
                  className={`flex h-14 w-14 items-center justify-center rounded-full border transition-colors duration-150 cursor-pointer ${
                    voice.isListening
                      ? "bg-[var(--danger)] border-[var(--danger)] text-white"
                      : "bg-[var(--accent)] border-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                  }`}
                  title={voice.isListening ? "Dừng ghi âm" : "Bắt đầu nói"}
                >
                  {voice.isListening ? (
                    <MicOff strokeWidth={1.75} className="h-6 w-6" />
                  ) : (
                    <Mic strokeWidth={1.75} className="h-6 w-6" />
                  )}
                </button>
              </div>
              <p className="text-center text-[12px] text-[var(--muted)]">
                {voice.isListening
                  ? "Đang thu âm — Bấm lại để dừng, sau đó bấm Gửi"
                  : "Bấm Micro để trả lời bằng giọng nói hoặc gõ ở khung bên cạnh"}
              </p>
            </div>
          </SurfaceCard>

          {/* Right: Transcript & Input */}
          <SurfaceCard className="lg:col-span-8 p-5 flex flex-col h-[540px]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h2 className="text-[14px] font-semibold text-[var(--text)]">
                Transcript hội thoại
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 text-[12px] font-medium transition-colors duration-150 cursor-pointer ${
                    showHint
                      ? "bg-[var(--warning-bg)] border-[var(--warning-border)] text-[var(--warning)]"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <Lightbulb strokeWidth={1.75} className="h-3.5 w-3.5" />
                  {showHint ? "Ẩn gợi ý" : "Gợi ý cấu trúc"}
                </button>
                {selectedCV && (
                  <Badge variant="neutral">
                    <FileText strokeWidth={1.75} className="h-3 w-3" />
                    {selectedCV.fileName.slice(0, 18)}
                  </Badge>
                )}
              </div>
            </div>

            {showHint && (
              <div className="mt-3 rounded-[6px] border border-[var(--warning-border)] bg-[var(--warning-bg)] p-3 text-[12px] space-y-1.5">
                <p className="font-semibold text-[var(--warning)]">
                  Gợi ý trước khi trả lời ({interviewType.toUpperCase()})
                </p>
                <p className="text-[var(--text)]">
                  <strong>• Nhà tuyển dụng tìm gì:</strong> Đi thẳng vào bản chất kỹ thuật, nêu rõ lý do chọn giải pháp (trade-off) và số liệu thực tế.
                </p>
                <p className="text-[var(--text-secondary)]">
                  <strong>• Khung gợi ý:</strong>{" "}
                  {interviewType === "behavioral" || interviewType === "hr"
                    ? "STAR: Situation (Bối cảnh) → Task (Vai trò) → Action (Bạn làm gì) → Result (Kết quả đo được)."
                    : "Bối cảnh → Giải pháp & Kiến trúc → Edge case / Trade-off → Kết quả định lượng."}
                </p>
                <p className="text-[var(--danger)]">
                  <strong>• Lỗi cần tránh:</strong> Trả lời chung chung lý thuyết, quên nêu kết quả cụ thể hoặc nói quá nhiều từ đệm.
                </p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
              {turns.map((t) => (
                <div
                  key={t.id}
                  className={`flex flex-col ${
                    t.speaker === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <span className="text-[11px] text-[var(--muted)] mb-1">
                    {t.speaker === "ai" ? persona.name : profile.name}
                    {t.isFollowUp && (
                      <span className="ml-1.5 text-[var(--warning)] font-medium">
                        · Follow-up
                      </span>
                    )}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-[8px] px-3.5 py-2.5 text-[14px] leading-relaxed ${
                      t.speaker === "user"
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text)]"
                    }`}
                  >
                    {t.text}
                  </div>
                </div>
              ))}

              {voice.interimText && (
                <div className="flex flex-col items-end">
                  <div className="max-w-[85%] rounded-[8px] bg-[var(--success-bg)] border border-[var(--success-border)] px-3.5 py-2 text-[13px] italic text-[var(--success)]">
                    {voice.interimText}...
                  </div>
                </div>
              )}

              {aiThinking && (
                <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {persona.name} đang soạn câu hỏi tiếp theo...
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>

            <div className="pt-3 border-t border-[var(--border)] space-y-2">
              <div className="flex gap-2">
                <textarea
                  rows={2}
                  value={draftAnswer}
                  onChange={(e) => setDraftAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendAnswer();
                    }
                  }}
                  placeholder={
                    voice.isListening
                      ? "Giọng nói đang được chuyển thành văn bản..."
                      : "Nói qua micro hoặc gõ câu trả lời (Enter để gửi)..."
                  }
                  className="flex-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] p-2.5 text-[14px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none resize-none"
                />
                <Button
                  onClick={handleSendAnswer}
                  disabled={
                    aiThinking ||
                    (!draftAnswer.trim() && !voice.interimText.trim())
                  }
                  className="self-end h-[60px] px-5"
                >
                  <Send strokeWidth={1.75} className="h-4 w-4" />
                  Gửi
                </Button>
              </div>
              {phase === "COMPLETED" && (
                <Button
                  onClick={handleFinishAndEvaluate}
                  disabled={evaluating}
                  className="w-full"
                >
                  <CheckCircle2 strokeWidth={1.75} className="h-4 w-4" />
                  Hoàn thành phỏng vấn — Xem báo cáo chấm điểm
                </Button>
              )}
            </div>
          </SurfaceCard>
        </div>
      </div>
    );
  }

  // --- CONFIGURATION LOBBY ---
  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--border)]">
        <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
          Thiết lập phiên phỏng vấn
        </h1>
        <p className="text-[14px] text-[var(--muted)] mt-0.5">
          Chọn chuyên ngành IT, cấp độ, đính kèm CV đã phân tích và bắt đầu hội thoại 2 chiều qua micro hoặc văn bản.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard className="lg:col-span-8 p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                Chuyên ngành IT
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as ITTrackId)}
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
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                Cấp bậc ứng tuyển
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as CareerLevel)}
                className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              >
                {CAREER_LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label} — {l.years}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
              Loại vòng phỏng vấn
            </label>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {INTERVIEW_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInterviewType(t.id)}
                  className={`rounded-[6px] border p-3 text-left transition-colors duration-150 cursor-pointer ${
                    interviewType === t.id
                      ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text)]"
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <p className="text-[13px] font-semibold text-[var(--text)]">
                    {t.label}
                  </p>
                  <p className="text-[12px] text-[var(--muted)] mt-0.5">
                    {t.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                Ngôn ngữ
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "vi", label: "Tiếng Việt" },
                    { id: "en", label: "English" },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLanguage(l.id)}
                    className={`rounded-[6px] border py-2 text-[12px] font-medium cursor-pointer transition-colors duration-150 ${
                      language === l.id
                        ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                Mức độ áp lực
              </label>
              <select
                value={pressure}
                onChange={(e) => setPressure(e.target.value as PressureLevel)}
                className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              >
                {PRESSURE_LEVELS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                Số câu hỏi chính
              </label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value={3}>3 câu (~5–7 phút)</option>
                <option value={4}>4 câu (~8–12 phút)</option>
                <option value={6}>6 câu (~15–20 phút)</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <label className="block text-[12px] font-medium text-[var(--text-secondary)]">
              Đính kèm CV đã phân tích (Resume-Aware Interview)
            </label>
            <select
              value={selectedCvId}
              onChange={(e) => setSelectedCvId(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="">
                Không đính kèm CV (Hỏi theo chuyên ngành & cấp bậc)
              </option>
              {cvHistory.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fileName} — ATS {c.atsScore}/100 (
                  {c.detectedSkills.slice(0, 3).join(", ")})
                </option>
              ))}
            </select>

            <textarea
              rows={2}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="(Tuỳ chọn) Dán nhanh yêu cầu JD để AI hỏi bám sát vị trí công ty..."
              className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[13px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-4 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              Chọn người phỏng vấn
            </h2>
            <div className="space-y-2.5">
              {INTERVIEW_PERSONAS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPersonaId(p.id)}
                  className={`w-full rounded-[6px] border p-3 text-left transition-colors duration-150 flex items-start gap-3 cursor-pointer ${
                    personaId === p.id
                      ? "bg-[var(--accent-soft)] border-[var(--accent)]"
                      : "bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <div className="h-9 w-9 rounded-full shrink-0 bg-[var(--surface-subtle)] border border-[var(--border-strong)] flex items-center justify-center text-[12px] font-semibold text-[var(--text)]">
                    {p.avatarGradient}
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--text)]">
                      {p.name}
                    </p>
                    <p className="text-[12px] text-[var(--muted)]">
                      {p.role} · {p.company}
                    </p>
                    <p className="text-[12px] text-[var(--text-secondary)] mt-1">
                      {p.style}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3 text-[12px] text-[var(--text-secondary)] space-y-1">
              <p className="font-medium text-[var(--text)]">
                Thiết bị & chế độ hỗ trợ
              </p>
              <p>• Micro (Web Speech STT) + Loa đọc câu hỏi (TTS)</p>
              <p>• Luôn có ô gõ văn bản dự phòng và phụ đề trực tiếp</p>
            </div>

            <Button onClick={handleStartInterview} size="lg" className="w-full">
              <Mic strokeWidth={1.75} className="h-4 w-4" />
              Vào phòng phỏng vấn
            </Button>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
