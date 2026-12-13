import { IT_TRACKS } from "@/config/tracks";
import { QUESTION_BANK } from "@/data/questions";
import { BankQuestion, CareerLevel, InterviewConfig } from "@/types";

export interface PlannedQuestion {
  id: string;
  text: string;
  source: "cv" | "bank" | "generic";
  keyPoints: string[];
  followups: string[];
  commonMistakes: string[];
  topic?: string;
}

const LEVEL_RANK: Record<CareerLevel, number> = {
  Intern: 0,
  Fresher: 1,
  Junior: 2,
  Middle: 3,
  Senior: 4,
};

const CV_KEY_POINTS_VI = [
  "Vai trò cá nhân của ứng viên",
  "Kiến trúc hoặc quyết định kỹ thuật chính",
  "Thách thức lớn nhất và cách giải quyết",
  "Kết quả đo lường được",
];

const CV_KEY_POINTS_EN = [
  "Candidate's personal role",
  "Key architecture or technical decision",
  "Hardest challenge and how it was solved",
  "Measurable result",
];

function fromBank(q: BankQuestion): PlannedQuestion {
  return {
    id: q.id,
    text: q.question,
    source: "bank",
    keyPoints: q.keyPoints ?? [],
    followups: q.followups ?? [],
    commonMistakes: q.commonMistakes ?? [],
    topic: q.topic,
  };
}

function wantedKinds(type: InterviewConfig["type"]): BankQuestion["kind"][] {
  if (type === "behavioral" || type === "hr") return ["behavioral", "scenario"];
  return ["technical", "scenario"];
}

/**
 * Deterministic question plan for a session. It must give the same result on every
 * turn because the client re-sends the config each time and only tracks an index.
 * Index k of the plan is the k-th main question (0-based).
 */
export function buildQuestionPlan(config: InterviewConfig): PlannedQuestion[] {
  const isVi = config.language === "vi";
  const trackMeta = IT_TRACKS[config.track];
  const cvSkill = config.cvSkills?.[0] || trackMeta.hotKeywords[0];
  const plan: PlannedQuestion[] = [];

  // 1) Questions grounded in the candidate's own projects.
  const projects = (config.cvProjects ?? []).filter(Boolean);
  const isResume = config.type === "resume";
  const cvQuestionCount = isResume ? Math.max(2, Math.ceil(config.questionCount * 0.6)) : 1;
  projects.slice(0, cvQuestionCount).forEach((project, i) => {
    plan.push({
      id: `cv-${i}`,
      source: "cv",
      keyPoints: isVi ? CV_KEY_POINTS_VI : CV_KEY_POINTS_EN,
      followups: [],
      commonMistakes: [],
      text: isVi
        ? `Mình thấy trong CV bạn có làm dự án "${project}". Bạn chia sẻ kiến trúc tổng thể và thách thức kỹ thuật lớn nhất bạn trực tiếp giải quyết nhé?`
        : `I see you worked on "${project}". Walk me through the overall architecture and the hardest technical challenge you personally solved.`,
    });
  });

  // 1b) CV-based interviews also probe the skills the candidate lists.
  if (isResume) {
    const skills = (config.cvSkills ?? []).filter(Boolean);
    const want = cvQuestionCount - Math.min(projects.length, cvQuestionCount);
    skills.slice(0, Math.max(0, want)).forEach((skill, i) => {
      plan.push({
        id: `cv-skill-${i}`,
        source: "cv",
        keyPoints: isVi
          ? [`Giải thích đúng khái niệm cốt lõi của ${skill}`, "Nêu tình huống đã dùng thật", "Nói được đánh đổi và hạn chế", "Biết cách kiểm thử hoặc gỡ lỗi"]
          : [`Core concepts of ${skill}`, "A real situation where it was used", "Trade-offs and limits", "How to test or debug it"],
        followups: [],
        commonMistakes: [],
        text: isVi
          ? `Trong CV bạn ghi biết ${skill}. Bạn đã dùng nó ở đâu, và theo bạn điểm yếu hay bẫy thường gặp của nó là gì?`
          : `Your CV lists ${skill}. Where did you actually use it, and what are its common pitfalls in your experience?`,
      });
    });
  }

  // 2) Bank questions for this track. Tier 1: kinds that suit the interview type;
  //    tier 2: other open-ended kinds; tier 3: MCQs read aloud as open questions (last resort).
  //    Within a tier, questions closest to the target level come first.
  if (isVi) {
    const kinds = wantedKinds(config.type);
    const target = LEVEL_RANK[config.level];
    const forTrack = [...(config.extraQuestions ?? []), ...QUESTION_BANK].map((q, idx) => ({ q, idx })).filter(
      ({ q }) => q.track === config.track
    );
    const byLevel = (a: { q: BankQuestion; idx: number }, b: { q: BankQuestion; idx: number }) => {
      const da = Math.abs(LEVEL_RANK[a.q.level] - target);
      const db = Math.abs(LEVEL_RANK[b.q.level] - target);
      return da - db || a.idx - b.idx;
    };
    const tier1 = forTrack.filter(({ q }) => q.kind !== "mcq" && kinds.includes(q.kind)).sort(byLevel);
    const tier2 = forTrack.filter(({ q }) => q.kind !== "mcq" && !kinds.includes(q.kind)).sort(byLevel);
    const tier3 = forTrack.filter(({ q }) => q.kind === "mcq").sort(byLevel);
    plan.push(...tier1.map(({ q }) => fromBank(q)));
    if (plan.length < config.questionCount + 1) plan.push(...tier2.map(({ q }) => fromBank(q)));
    if (plan.length < config.questionCount + 1) plan.push(...tier3.map(({ q }) => fromBank(q)));
  }

  // 3) Generic questions as a safety net so the plan always reaches questionCount.
  const generic: PlannedQuestion[] = isVi
    ? [
        {
          id: "gen-incident",
          source: "generic",
          text: `Với công nghệ ${cvSkill} ở vị trí ${trackMeta.shortName} (${config.level}), nếu hệ thống production đột ngột chậm hoặc lỗi ở giờ cao điểm, quy trình bạn khoanh vùng và xử lý là gì?`,
          keyPoints: ["Xác định phạm vi ảnh hưởng", "Dùng log, metric, trace để khoanh vùng", "Giảm thiểu trước, tìm nguyên nhân gốc sau", "Hậu kiểm và phòng ngừa tái diễn"],
          followups: [],
          commonMistakes: ["Sửa ngay mà chưa có số liệu", "Không nói đến rollback hoặc giảm thiểu tạm thời"],
        },
        {
          id: "gen-conflict",
          source: "generic",
          text: "Hãy kể về một lần bạn gặp bất đồng quan điểm kỹ thuật trong nhóm hoặc một bug rất khó. Bạn đã giải quyết và đo lường kết quả như thế nào?",
          keyPoints: ["Bối cảnh và nhiệm vụ", "Hành động cụ thể của cá nhân", "Kết quả đo lường được", "Bài học rút ra"],
          followups: [],
          commonMistakes: ["Dùng 'chúng tôi' mà không nói phần của mình", "Không có kết quả cụ thể"],
        },
      ]
    : [
        {
          id: "gen-impact",
          source: "generic",
          text: `Walk me through your most impactful ${trackMeta.shortName} project using ${cvSkill}. What was the hardest technical trade-off you made?`,
          keyPoints: CV_KEY_POINTS_EN,
          followups: [],
          commonMistakes: [],
        },
        {
          id: "gen-incident",
          source: "generic",
          text: `Suppose a critical ${trackMeta.shortName} service sees a 10x traffic spike or sudden latency degradation in production. How do you diagnose and mitigate it?`,
          keyPoints: ["Scope the impact", "Use logs, metrics and traces", "Mitigate first, root-cause later", "Post-incident prevention"],
          followups: [],
          commonMistakes: [],
        },
        {
          id: "gen-star",
          source: "generic",
          text: "Tell me about a challenging bug or technical disagreement in your team, using the STAR method with measurable results.",
          keyPoints: ["Situation and task", "Personal action", "Measurable result", "Lesson learned"],
          followups: [],
          commonMistakes: [],
        },
        {
          id: "gen-quality",
          source: "generic",
          text: `How do you ensure code quality, security and maintainability when shipping features at the ${config.level} level?`,
          keyPoints: ["Code review", "Automated tests", "Security checks", "Monitoring after release"],
          followups: [],
          commonMistakes: [],
        },
      ];
  plan.push(...generic);

  return plan;
}

/** Question the candidate just answered, given how many main questions were asked so far. */
export function currentQuestion(
  plan: PlannedQuestion[],
  mainQuestionIndex: number
): PlannedQuestion | null {
  if (plan.length === 0 || mainQuestionIndex < 1) return null;
  return plan[(mainQuestionIndex - 1) % plan.length];
}

/** Next question to ask, given how many main questions were asked so far. */
export function nextQuestion(
  plan: PlannedQuestion[],
  mainQuestionIndex: number
): PlannedQuestion | null {
  if (plan.length === 0) return null;
  return plan[mainQuestionIndex % plan.length];
}
