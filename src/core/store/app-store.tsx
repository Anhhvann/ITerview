"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { clearActiveSession, loadActiveSession } from "@/core/interview/session-storage";
import {
  AIConfig,
  CVAnalysis,
  InterviewReport,
  QuizAttempt,
  UserProfile,
} from "@/types";

interface AppState {
  profile: UserProfile;
  cvHistory: CVAnalysis[];
  activeCvId: string | null;
  interviewReports: InterviewReport[];
  quizAttempts: QuizAttempt[];
  /** Personal notes per bank question id. */
  questionNotes: Record<string, string>;
  aiConfig: AIConfig;
  hydrated: boolean;
}

interface AppContextValue extends AppState {
  updateProfile: (patch: Partial<UserProfile>) => void;
  addXp: (amount: number) => void;
  toggleLessonComplete: (lessonId: string) => void;
  markChallengeSolved: (challengeId: string) => void;
  toggleFavoriteQuestion: (questionId: string) => void;
  recordWrongQuestions: (questionIds: string[]) => void;
  addCVAnalysis: (analysis: CVAnalysis) => void;
  deleteCVAnalysis: (id: string) => void;
  clearAllCVs: () => void;
  setActiveCvId: (id: string | null) => void;
  addInterviewReport: (report: InterviewReport) => void;
  replaceInterviewReport: (report: InterviewReport) => void;
  deleteInterviewReport: (sessionId: string) => void;
  clearInterviewReports: () => void;
  setQuestionNote: (questionId: string, note: string) => void;
  resetAllData: () => void;
  addQuizAttempt: (attempt: QuizAttempt) => void;
  updateAIConfig: (config: Partial<AIConfig>) => void;
}

const STORAGE_KEY = "intervai_platform_state_v1";

const DEFAULT_PROFILE: UserProfile = {
  name: "Ứng viên IT",
  email: "candidate@intervai.vn",
  university: "Đại học Công nghệ Thông tin",
  targetTrack: "software",
  targetLevel: "Junior",
  skills: ["TypeScript", "Node.js", "PostgreSQL", "Docker", "REST API"],
  xp: 0,
  streakDays: 0,
  completedLessons: [],
  solvedChallenges: [],
  favoriteQuestions: [],
  wrongQuestions: [],
};

const DEFAULT_STATE: AppState = {
  profile: DEFAULT_PROFILE,
  cvHistory: [],
  activeCvId: null,
  interviewReports: [],
  quizAttempts: [],
  questionNotes: {},
  aiConfig: {
    provider: "auto",
    apiKey: "",
  },
  hydrated: false,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AppState>;
        setState({
          ...DEFAULT_STATE,
          ...parsed,
          profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
          aiConfig: { ...DEFAULT_STATE.aiConfig, ...(parsed.aiConfig || {}) },
          hydrated: true,
        });
      } else {
        setState((prev) => ({ ...prev, hydrated: true }));
      }
    } catch {
      setState((prev) => ({ ...prev, hydrated: true }));
    }
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    try {
      const { hydrated: _h, ...serializable } = state;
      void _h;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
      const active = loadActiveSession();
      if (active?.token && state.interviewReports.some((report) => report.sessionId === active.id)) {
        clearActiveSession(active.id);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const updateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const addXp = (amount: number) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, xp: prev.profile.xp + amount },
    }));
  };

  const toggleLessonComplete = (lessonId: string) => {
    setState((prev) => {
      const exists = prev.profile.completedLessons.includes(lessonId);
      const completedLessons = exists
        ? prev.profile.completedLessons.filter((id) => id !== lessonId)
        : [...prev.profile.completedLessons, lessonId];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          completedLessons,
          xp: exists ? prev.profile.xp : prev.profile.xp + 30,
        },
      };
    });
  };

  const markChallengeSolved = (challengeId: string) => {
    setState((prev) => {
      if (prev.profile.solvedChallenges.includes(challengeId)) return prev;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          solvedChallenges: [...prev.profile.solvedChallenges, challengeId],
          xp: prev.profile.xp + 60,
        },
      };
    });
  };

  const toggleFavoriteQuestion = (questionId: string) => {
    setState((prev) => {
      const exists = prev.profile.favoriteQuestions.includes(questionId);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          favoriteQuestions: exists
            ? prev.profile.favoriteQuestions.filter((id) => id !== questionId)
            : [...prev.profile.favoriteQuestions, questionId],
        },
      };
    });
  };

  const recordWrongQuestions = (questionIds: string[]) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        wrongQuestions: Array.from(
          new Set([...prev.profile.wrongQuestions, ...questionIds])
        ),
      },
    }));
  };

  const addCVAnalysis = (analysis: CVAnalysis) => {
    setState((prev) => ({
      ...prev,
      cvHistory: [analysis, ...prev.cvHistory].slice(0, 10),
      activeCvId: analysis.id,
      profile: {
        ...prev.profile,
        xp: prev.profile.xp + 50,
        skills: Array.from(
          new Set([...prev.profile.skills, ...analysis.detectedSkills.slice(0, 6)])
        ),
      },
    }));
  };

  const setActiveCvId = (id: string | null) => {
    setState((prev) => ({ ...prev, activeCvId: id }));
  };

  const deleteCVAnalysis = (id: string) => {
    setState((prev) => {
      const remaining = prev.cvHistory.filter((c) => c.id !== id);
      return {
        ...prev,
        cvHistory: remaining,
        activeCvId:
          prev.activeCvId === id ? remaining[0]?.id ?? null : prev.activeCvId,
      };
    });
  };

  const clearAllCVs = () => {
    setState((prev) => ({
      ...prev,
      cvHistory: [],
      activeCvId: null,
    }));
  };

  const addInterviewReport = (report: InterviewReport) => {
    setState((prev) => ({
      ...prev,
      interviewReports: [report, ...prev.interviewReports.filter((r) => r.sessionId !== report.sessionId)].slice(0, 50),
      profile: {
        ...prev.profile,
        xp: prev.profile.xp + (prev.interviewReports.some((item) => item.sessionId === report.sessionId) ? 0 : 120),
      },
    }));
  };

  const deleteInterviewReport = (sessionId: string) => {
    setState((prev) => ({ ...prev, interviewReports: prev.interviewReports.filter((r) => r.sessionId !== sessionId) }));
  };

  const replaceInterviewReport = (report: InterviewReport) => {
    setState((prev) => ({
      ...prev,
      interviewReports: prev.interviewReports.map((item) => item.sessionId === report.sessionId ? report : item),
    }));
  };

  const clearInterviewReports = () => {
    setState((prev) => ({ ...prev, interviewReports: [] }));
  };

  const setQuestionNote = (questionId: string, note: string) => {
    setState((prev) => {
      const next = { ...prev.questionNotes };
      if (note.trim()) next[questionId] = note;
      else delete next[questionId];
      return { ...prev, questionNotes: next };
    });
  };

  /** Wipes every key this app owns in localStorage and returns to defaults. */
  const resetAllData = () => {
    try {
      clearActiveSession();
      ["intervai_voice_prefs", "intervai_lang", "intervai_theme"].forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    setState({ ...DEFAULT_STATE, hydrated: true });
  };

  const addQuizAttempt = (attempt: QuizAttempt) => {
    setState((prev) => ({
      ...prev,
      quizAttempts: [attempt, ...prev.quizAttempts].slice(0, 20),
      profile: {
        ...prev.profile,
        xp: prev.profile.xp + Math.max(20, Math.round(attempt.score / 2)),
      },
    }));
  };

  const updateAIConfig = (config: Partial<AIConfig>) => {
    setState((prev) => ({
      ...prev,
      aiConfig: { ...prev.aiConfig, ...config },
    }));
  };

  return (
    <AppContext.Provider
      value={{
        ...state,
        updateProfile,
        addXp,
        toggleLessonComplete,
        markChallengeSolved,
        toggleFavoriteQuestion,
        recordWrongQuestions,
        addCVAnalysis,
        deleteCVAnalysis,
        clearAllCVs,
        setActiveCvId,
        addInterviewReport,
        replaceInterviewReport,
        deleteInterviewReport,
        clearInterviewReports,
        setQuestionNote,
        resetAllData,
        addQuizAttempt,
        updateAIConfig,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}
