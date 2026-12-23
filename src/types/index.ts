// ============================================================================
import type { CandidateProfile } from "@/core/cv/profile";
import type { AnswerAssessment, AskedQuestion } from "@/core/interview/orchestrator";
// IntervAI — Domain Types (Single Source of Truth)
// ============================================================================

export type ITTrackId =
  | "software"
  | "frontend"
  | "cyber"
  | "data"
  | "cloud"
  | "ai";

export type CareerLevel =
  | "Intern"
  | "Fresher"
  | "Junior"
  | "Middle"
  | "Senior";

export type InterviewType =
  | "technical"
  | "resume"
  | "hybrid"
  | "behavioral"
  | "system_design"
  | "hr";

export type PressureLevel = "friendly" | "standard" | "strict";
export type InterviewLanguage = "vi" | "en";

export type AIProvider = "auto" | "local" | "gemini" | "groq" | "openai";

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  baseUrl?: string;
  model?: string;
  /** Optional per-task model overrides; falls back to `model`. */
  taskModels?: Partial<Record<AITask, string>>;
}

export type AITask = "cv" | "interview" | "generate" | "assistant";

export interface OnboardingSurvey {
  completedAt: string;
  goal: "internship" | "first_job" | "switch_role" | "level_up";
  timelineWeeks: 2 | 4 | 8 | 12;
  dailyMinutes: 15 | 30 | 60;
  weakAreas: string[];
  focusNote?: string;
  aiPlanSummary?: string;
  aiWeeklyFocus?: string[];
  aiEngineUsed?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  university: string;
  targetTrack: ITTrackId;
  targetLevel: CareerLevel;
  skills: string[];
  xp: number;
  streakDays: number;
  completedLessons: string[];
  solvedChallenges: string[];
  favoriteQuestions: string[];
  wrongQuestions: string[];
  onboarding?: OnboardingSurvey;
  /** Result of the placement test, CV check and interviews; drives the roadmap and interview focus. */
  assessment?: SkillAssessment;
}

export type WeakAreaSource = "test" | "cv" | "interview" | "self";

export interface WeakArea {
  topic: string;
  source: WeakAreaSource;
  /** Score in percent when the source measured one (test accuracy, interview score). */
  score?: number;
  detail?: string;
}

export interface SkillAssessment {
  updatedAt: string;
  track: ITTrackId;
  level: CareerLevel;
  placement?: {
    takenAt: string;
    correct: number;
    total: number;
    byTopic: { topic: string; correct: number; total: number }[];
  };
  cv?: { analysisId: string; atsScore: number; jdMatchScore: number; missingSkills: string[]; detectedSkills: string[]; projects: string[] };
  interview?: { sessionId: string; at: string; totalScore: number; topics: { topic: string; score: number }[] };
  weakAreas: WeakArea[];
  /** How the weak-area list changed over time (one entry per rebuild). */
  history: { at: string; reason: "onboarding" | "interview" | "manual"; weakAreas: string[] }[];
}

// --- CV Analyzer & ATS ---

export interface CVRewriteSuggestion {
  section: string;
  original: string;
  improved: string;
  reason: string;
  /** "impact": rewrite so the result shows; "jd": same fact, the JD's own wording. */
  kind?: "impact" | "jd";
  /** What is wrong with the original line, one sentence. */
  issue?: string;
  /** The JD phrase the line should use (kind "jd"). */
  jdPhrase?: string;
}

/** Whole-CV advice that is not tied to a single line. */
export interface CVGeneralFix {
  issue: string;
  fix: string;
}

export type CVQuestionType = "deep" | "project" | "theory" | "tradeoff" | "behavioral";

export interface CVPredictedQuestion {
  question: string;
  topic: string;
  type: CVQuestionType;
  difficulty: "easy" | "medium" | "hard";
  /** Why an interviewer would ask it, pointing at the CV or JD. */
  reason: string;
}

export type CVJdGroup = "experience" | "skills" | "domain" | "language" | "education" | "other";

export interface CVJdRequirement {
  requirement: string;
  group: CVJdGroup;
  mandatory: boolean;
  status: "met" | "partial" | "missing";
  /** What the CV shows for it (empty when nothing). */
  evidence: string;
  /** Short reason for the status, e.g. "not tied to a project". */
  reason: string;
  /** What to do about it. */
  advice: string;
}

export interface CVCategoryScore {
  key: string;
  label: string;
  score: number; // 0-100
  feedback: string;
}

export interface CVAnalysis {
  id: string;
  fileName: string;
  uploadedAt: string;
  targetTrack: ITTrackId;
  targetLevel: CareerLevel;
  rawText: string;
  jdText?: string;
  atsScore: number; // 0-100
  jdMatchScore: number; // 0-100
  summary: string;
  detectedSkills: string[];
  missingSkills: string[];
  detectedProjects: string[];
  profile?: CandidateProfile;
  categoryScores: CVCategoryScore[];
  strengths: string[];
  weaknesses: string[];
  rewriteSuggestions: CVRewriteSuggestion[];
  suggestedQuestions: string[];
  engineUsed: "viettel-qwen" | "gemini" | "openai" | "local" | "groq" | "smart-fallback";
  /** Fields below come from /api/v1/cv/analyze (CVAnalysisV2); optional so older saved analyses still load. */
  evidence?: Record<string, { quotes: string[]; verified: boolean }>;
  integrityFlags?: string[];
  degradedReason?: string;
  rewriteNeedsInput?: string[][];
  generalFixes?: CVGeneralFix[];
  questionDetails?: CVPredictedQuestion[];
  /** Requirement-by-requirement JD comparison; only when a JD was given. */
  jdRequirements?: CVJdRequirement[];
}

// --- AI Voice & Text Interview ---

export type InterviewPhase =
  | "GREETING"
  | "INTRO"
  | "MAIN_QUESTION"
  | "FOLLOW_UP"
  | "CANDIDATE_QA"
  | "CLOSING"
  | "COMPLETED";

export interface InterviewPersona {
  id: string;
  name: string;
  role: string;
  company: string;
  style: string;
  avatarGradient: string;
  voiceGender: "female" | "male";
}

export interface InterviewConfig {
  track: ITTrackId;
  level: CareerLevel;
  type: InterviewType;
  language: InterviewLanguage;
  pressure: PressureLevel;
  personaId: string;
  questionCount: number;
  feedbackMode?: "practice" | "mock";
  durationMinutes?: number;
  candidateProfile?: CandidateProfile;
  cvId?: string;
  cvSummary?: string;
  /** Full CV text so the interviewer can read it, not just a summary. */
  cvText?: string;
  /** User-generated AI questions mixed into the plan (server cannot read browser storage). */
  extraQuestions?: BankQuestion[];
  recentQuestions?: InterviewQuestionHistory[];
  /** Random per session so bank questions rotate instead of always starting with the same ones. */
  seed?: number;
  /** User preferences for the interviewer (free text style guidance, probing depth, reply length). */
  customInstruction?: string;
  followUpDepth?: 0 | 1 | 2 | 3;
  replyStyle?: "brief" | "normal";
  cvSkills?: string[];
  cvProjects?: string[];
  jdText?: string;
  /** Weak areas from the placement test / roadmap that the interviewer should cover. */
  focusTopics?: string[];
  /** Server-chosen ideas from open datasets (data/seeds), rewritten by the interviewer, never read out verbatim. */
  seedIdeas?: string[];
}

export interface InterviewQuestionHistory {
  prompt: string;
  objective?: string;
  competencyId?: string;
  score?: number | null;
}

export type EvaluationStatus = "ASSESSED" | "PARTIALLY_ASSESSED" | "NOT_ASKED" | "UNANSWERED" | "EVALUATION_FAILED" | "PENDING";

export interface InterviewTurn {
  id: string;
  speaker: "ai" | "user";
  text: string;
  timestamp: string;
  phase: InterviewPhase;
  durationSec?: number;
  wordCount?: number;
  fillerCount?: number;
  isFollowUp?: boolean;
  /** How the candidate answered. Speech metrics (WPM, silence) only make sense for "voice". */
  inputMode?: "voice" | "text";
  /** Seconds of silence inside a voice answer (thinking pauses), measured in code. */
  silenceSec?: number;
  /** AI turn only: question id from the plan and the server-side evaluation of the previous answer. Never shown during the interview. */
  questionId?: string;
  sessionId?: string;
  evaluationStatus?: EvaluationStatus;
  evaluation?: unknown;
  assessment?: AnswerAssessment;
  asked?: AskedQuestion;
  retryPrevious?: boolean;
}

export interface SpeechMetrics {
  wpm: number;
  fillerCount: number;
  fillerWordsFound: string[];
  totalWords: number;
  totalSpeakingSec: number;
  avgResponseSec: number;
  communicationScore: number; // 0-100
}

export interface QuestionEvaluation {
  question: string;
  userAnswer: string;
  score: number | null; // 0-10 when evaluated
  technicalAccuracy: number;
  depth: number;
  clarity: number;
  evidence: string;
  feedback: string;
  improvedAnswer: string;
  topic?: string;
  assisted?: boolean;
  scored?: boolean;
  excluded?: boolean;
  correctPoints?: string[];
  missingPoints?: string[];
  misconceptions?: string[];
  criteria?: Record<string, number>;
  status?: EvaluationStatus;
  failureReason?: string;
  skipped?: boolean;
  improvement?: string;
}

export interface StarChecklist {
  situation: boolean;
  task: boolean;
  action: boolean;
  result: boolean;
}

export interface InterviewReport {
  sessionId: string;
  createdAt: string;
  config: InterviewConfig;
  totalScore: number; // 0-100
  contentScore: number; // 0-100 (70% weight)
  communicationScore: number; // 0-100 (30% weight)
  readinessLevel: "Xuất sắc" | "Sẵn sàng" | "Cần luyện thêm" | "Cần bổ sung nền tảng";
  rubricScores: {
    technicalAccuracy: number;
    knowledgeDepth: number;
    problemSolving: number;
    communication: number;
    practicalApplication: number;
  };
  starChecklist: StarChecklist;
  speechMetrics: SpeechMetrics;
  strengths: string[];
  weaknesses: string[];
  questionEvaluations: QuestionEvaluation[];
  nextSteps: string[];
  transcript: InterviewTurn[];
  engineUsed: "viettel-qwen" | "gemini" | "openai" | "local" | "groq" | "smart-fallback";
  competencyResults?: {
    topics: { topic: string; score: number | null; observed: number; assisted: number; status?: EvaluationStatus }[];
    topicsToPractice: string[];
    assessed: number;
    unassessed: number;
    availableCriteria: string[];
    criterionScores: Record<string, number>;
    noScore: boolean;
    status?: EvaluationStatus;
    coverage?: { assessed: number; asked: number; total: number };
    provisional?: boolean;
    assistedOnly?: boolean;
  };
}

// --- Knowledge Roadmaps ---

export interface RoadmapLesson {
  id: string;
  title: string;
  durationMin: number;
  level: CareerLevel;
  summary: string;
  keyConcepts: string[];
  interviewTip: string;
  scenarioQuestion: string;
  scenarioAnswer: string;
}

export interface RoadmapModule {
  id: string;
  title: string;
  description: string;
  lessons: RoadmapLesson[];
}

export interface LearningRoadmap {
  id: ITTrackId;
  title: string;
  subtitle: string;
  estimatedWeeks: number;
  color: string;
  modules: RoadmapModule[];
}

// --- Question Bank & Quiz ---

export type QuestionKind = "mcq" | "technical" | "scenario" | "behavioral";

export interface BankQuestion {
  id: string;
  track: ITTrackId;
  level: CareerLevel;
  kind: QuestionKind;
  topic?: string;
  tags: string[];
  question: string;
  options?: string[];
  correctOptionIndex?: number;
  sampleAnswer: string;
  explanation: string;
  keyPoints: string[];
  followups?: string[];
  commonMistakes?: string[];
  sources?: string[];
  sourceRepo?: string;
  sourceUrl?: string;
}

export interface QuizAttempt {
  id: string;
  date: string;
  track: ITTrackId | "all";
  totalQuestions: number;
  correctCount: number;
  score: number;
  durationSec: number;
}

// --- Coding Challenges ---

export interface CodingTestCase {
  input: unknown[];
  expected: unknown;
  label: string;
}

export interface CodingChallenge {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  track: ITTrackId;
  tags: string[];
  description: string;
  examples: { input: string; output: string; explanation?: string }[];
  functionName: string;
  starterCode: string;
  solutionCode: string;
  complexityHint: string;
  testCases: CodingTestCase[];
}
