import { IT_TRACKS } from "@/config/tracks";
import { QUESTION_BANK } from "@/data/questions";
import { BankQuestion, CareerLevel, InterviewConfig } from "@/types";
import { buildStructuralProfile, isProjectTitle } from "@/core/cv/profile";
import { competencyFramework } from "./competencies";

export interface PlannedQuestion {
  id: string;
  text: string;
  source: "cv" | "bank" | "generic";
  keyPoints: string[];
  followups: string[];
  commonMistakes: string[];
  topic?: string;
  competencyId?: string;
  objective?: string;
  kind?: "theory" | "scenario" | "troubleshooting" | "experience";
  difficulty?: number;
  reference?: string;
  requiresConfirmation?: boolean;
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

function seededHash(seed: number, key: string): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 2654435761) >>> 0;
  return h;
}

function fromBank(q: BankQuestion): PlannedQuestion {
  return {
    id: q.id,
    text: q.question,
    source: "bank",
    keyPoints: q.keyPoints ?? [],
    followups: q.followups ?? [],
    commonMistakes: q.commonMistakes ?? [],
    topic: q.topic,
    kind: q.kind === "scenario" ? "scenario" : q.kind === "behavioral" ? "experience" : "theory",
    reference: q.sampleAnswer,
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
  const profile = config.candidateProfile ?? (config.cvText ? buildStructuralProfile(config.cvText) : undefined);
  const projects = profile
    ? profile.projects.flatMap((p) => p.name?.map((c) => c.value) ?? []).filter(isProjectTitle)
    : (config.cvProjects ?? []).filter(isProjectTitle);
  const isResume = config.type === "resume";
  const modern = !!config.feedbackMode;
  const usesCv = isResume || config.type === "hybrid";
  const cvQuestionCount = isResume ? Math.ceil(config.questionCount * 0.65) : Math.ceil(config.questionCount * 0.35);
  const cvLimit = usesCv ? cvQuestionCount : modern ? 0 : 1;
  projects.slice(0, cvLimit).forEach((project, i) => {
    const confidence = profile?.projects.find((p) => p.name?.some((c) => c.value === project))?.name?.[0]?.confidence;
    const confirm = confidence !== "high";
    plan.push({
      id: `cv-${i}`,
      source: "cv",
      keyPoints: isVi ? CV_KEY_POINTS_VI : CV_KEY_POINTS_EN,
      followups: [],
      commonMistakes: [],
      kind: "experience",
      requiresConfirmation: confirm,
      topic: isVi ? "Kinh nghiệm dự án" : "Project experience",
      text: isVi
        ? confirm ? `Trong CV mình thấy có “${project}”. Bạn kể mình nghe dự án này làm gì và phần nào do bạn trực tiếp làm nhé?` : `Trong dự án “${project}”, bạn trực tiếp phụ trách phần nào?`
        : confirm ? `I see “${project}” in your CV. Tell me what that project does and which part you personally built.` : `What part of “${project}” were you personally responsible for?`,
    });
  });

  if (usesCv && plan.length < cvLimit) {
    const experiences = profile?.experience.flatMap((entry) => (entry.position ?? entry.organization ?? entry.name ?? []).slice(0, 1)) ?? [];
    for (const [i, entry] of experiences.slice(0, cvLimit - plan.length).entries()) {
      plan.push({
        id: `cv-experience-${i}`, source: "cv", kind: "experience",
        topic: isVi ? "Kinh nghiệm làm việc" : "Work experience",
        text: isVi ? `CV có đề cập “${entry.value}”. Bạn có thể làm rõ phần công việc bạn trực tiếp đảm nhận ở đó không?` : `Your CV mentions “${entry.value}”. Could you clarify what you personally did in that role?`,
        keyPoints: isVi ? CV_KEY_POINTS_VI : CV_KEY_POINTS_EN, followups: [], commonMistakes: [],
      });
    }
    if (!plan.length) {
      plan.push({
        id: "cv-confirm", source: "cv", kind: "experience", topic: isVi ? "Kinh nghiệm dự án" : "Project experience",
        text: isVi ? "Bạn có thể chọn một dự án, bài tập hoặc hoạt động kỹ thuật và cho mình biết bạn trực tiếp làm phần nào không?" : "Could you pick a project, assignment or technical activity and tell me what you personally did?",
        keyPoints: isVi ? CV_KEY_POINTS_VI : CV_KEY_POINTS_EN, followups: [], commonMistakes: [],
      });
    }
  }

  // 1b) CV-based interviews also probe the skills the candidate lists.
  if (isResume) {
    const skills = (config.cvSkills ?? []).filter(Boolean);
    const want = cvQuestionCount - plan.length;
    skills.filter((skill) => skill.length <= 65 && isProjectTitle(skill)).slice(0, Math.max(0, want)).forEach((skill, i) => {
      plan.push({
        id: `cv-skill-${i}`,
        source: "cv",
        kind: "theory",
        topic: isVi ? "Kỹ năng trong CV" : "Skills listed on CV",
        keyPoints: isVi
          ? [`Giải thích đúng một khái niệm cốt lõi của ${skill}`, "Nêu được ví dụ phù hợp"]
          : [`Explain one core concept of ${skill}`, "Provide a relevant example"],
        followups: [],
        commonMistakes: [],
        text: isVi
          ? `CV có liệt kê ${skill}. Bạn có thể giải thích một khái niệm nền tảng của công nghệ này bằng ví dụ nhỏ không?`
          : `Your CV lists ${skill}. Could you explain one core concept with a small example?`,
      });
    });
  }

  if (isResume && modern && plan.length < cvLimit) {
    const prompts = isVi ? [
      "Chọn một phần việc kỹ thuật bạn trực tiếp làm. Bạn đã xác định kết quả thành công bằng cách nào?",
      "Nếu bạn từng phải cân nhắc giữa hai giải pháp trong một dự án, căn cứ nào quyết định lựa chọn của bạn?",
      "Khi gặp lỗi trong một bài tập hoặc dự án, bạn có thể kể một bước mình đã dùng để khoanh vùng nguyên nhân không?",
      "Bạn đã tự kiểm chứng chất lượng của một phần việc kỹ thuật như thế nào?",
      "Nếu được làm lại một quyết định kỹ thuật, bạn sẽ thay đổi điều gì?",
      "Nếu một lần làm việc nhóm có khó khăn về kỹ thuật, bạn trực tiếp đóng góp gì để xử lý?",
      "Bạn có thể kể một kết quả đã đo được và giải thích phần đóng góp của mình không?",
    ] : [
      "Pick a technical contribution you made personally. How did you know it succeeded?",
      "If you weighed two approaches on a project, what drove your choice?",
      "Can you describe one step you used to isolate a bug in a project or assignment?",
      "How did you verify the quality of a technical task you personally handled?",
      "What technical decision would you change if you could do a project again?",
      "If your team faced a technical challenge, what did you personally do to address it?",
      "Could you describe one measurable outcome and explain your contribution?",
    ];
    plan.push(...prompts.slice(0, cvLimit - plan.length).map((text, i): PlannedQuestion => ({
      id: `cv-story-${i}`, source: "cv", kind: "experience", topic: isVi ? "Đóng góp kỹ thuật" : "Technical contribution",
      text, keyPoints: isVi ? ["Ví dụ cụ thể, vai trò và lập luận cá nhân khi có bằng chứng"] : ["Concrete example and personal reasoning where evidenced"],
      followups: [], commonMistakes: [],
    })));
  }

  if ((modern || !isVi) && !["behavioral", "hr"].includes(config.type)) {
    const difficulty = LEVEL_RANK[config.level];
    const topics = competencyFramework(config.track, config.language, difficulty);
    if (config.type === "hybrid" && config.cvSkills?.length) {
      const relevance = (topic: (typeof topics)[number]) => (config.cvSkills ?? []).filter((s) =>
        s.length >= 3 && `${topic.core} ${topic.advanced}`.toLowerCase().includes(s.toLowerCase())).length;
      topics.sort((a, b) => relevance(b) - relevance(a));
    }
    const kinds = config.type === "system_design"
      ? ["scenario", "troubleshooting", "theory"] as const
      : difficulty < 2 ? ["theory", "scenario", "troubleshooting"] as const : ["troubleshooting", "scenario", "theory"] as const;
    for (const [round, kind] of kinds.entries()) {
      const slots = topics.map((topic) => competencyQuestion(config, topic.id, kind, difficulty)!);
      if (round === 0 && config.type === "hybrid") {
        const cvSlots = plan.splice(0);
        for (const slot of slots) {
          if (cvSlots.length) plan.push(cvSlots.shift()!);
          plan.push(slot);
        }
        plan.push(...cvSlots);
      } else {
        plan.push(...slots);
      }
    }
  }

  if (modern && ["behavioral", "hr"].includes(config.type)) {
    const prompts = config.type === "hr" ? HR_QUESTIONS : BEHAVIORAL_QUESTIONS;
    plan.push(...prompts.map(([vi, en], i): PlannedQuestion => ({
      id: `${config.type}-${i}`, source: "generic", kind: "experience",
      topic: config.type === "hr" ? "HR" : "STAR", text: isVi ? vi : en,
      keyPoints: isVi ? ["Ví dụ hoặc mục tiêu cụ thể", "Lập luận nhất quán"] : ["Specific example or goal", "Coherent reasoning"],
      followups: [], commonMistakes: [],
    })));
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
    // Questions asked in earlier sessions go last; ties are broken by a per-session seed so the
    // same few questions do not open every interview.
    const seen = new Set((config.recentQuestions ?? []).map((r) => r.prompt.toLowerCase().replace(/\s+/g, " ").trim()));
    const wasAsked = (q: BankQuestion) => seen.has(q.question.toLowerCase().replace(/\s+/g, " ").trim());
    const extraIds = new Set((config.extraQuestions ?? []).map((q) => q.id));
    // AI-generated questions are fresher than the static bank: they win ties, then the seed shuffles within each group.
    const order = (q: BankQuestion, idx: number) =>
      (extraIds.has(q.id) ? 0 : 2 ** 31) + (config.seed === undefined ? idx : seededHash(config.seed, q.id) / 2);
    const byLevel = (a: { q: BankQuestion; idx: number }, b: { q: BankQuestion; idx: number }) => {
      const da = Math.abs(LEVEL_RANK[a.q.level] - target);
      const db = Math.abs(LEVEL_RANK[b.q.level] - target);
      return Number(wasAsked(a.q)) - Number(wasAsked(b.q)) || da - db || order(a.q, a.idx) - order(b.q, b.idx);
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

  // Keep user-generated bank entries available without letting them crowd out the role framework.
  if (modern && isVi && config.questionCount >= 3 && config.type !== "hr") {
    const kinds = wantedKinds(config.type);
    const generated = config.extraQuestions?.find((q) => q.track === config.track && kinds.includes(q.kind) &&
      Math.abs(LEVEL_RANK[q.level] - LEVEL_RANK[config.level]) <= 1 &&
      (config.type !== "system_design" || q.kind === "scenario"));
    if (generated) {
      const index = Math.min(config.questionCount - 1, isResume ? cvLimit : Math.floor(config.questionCount / 2));
      const later = plan.findIndex((q) => q.id === generated.id);
      if (later >= 0) plan.splice(later, 1);
      if (!plan.slice(0, config.questionCount).some((q) => q.text === generated.question)) plan.splice(index, 0, fromBank(generated));
    }
  }

  return plan;
}

/** Question the candidate just answered, given how many main questions were asked so far. */
export function currentQuestion(
  plan: PlannedQuestion[],
  mainQuestionIndex: number
): PlannedQuestion | null {
  if (plan.length === 0 || mainQuestionIndex < 1) return null;
  return plan[mainQuestionIndex - 1] ?? null;
}

/** Next question to ask, given how many main questions were asked so far. */
export function nextQuestion(
  plan: PlannedQuestion[],
  mainQuestionIndex: number
): PlannedQuestion | null {
  if (plan.length === 0) return null;
  return plan[mainQuestionIndex] ?? null;
}

export function competencyQuestion(
  config: InterviewConfig, id: string, kind: "theory" | "scenario" | "troubleshooting", difficulty: number,
): PlannedQuestion | undefined {
  const item = competencyFramework(config.track, config.language, difficulty).find((topic) => topic.id === id);
  if (!item) return;
  return {
    id: `competency-${id}-${kind}`, text: item[kind], source: "bank",
    competencyId: id, topic: item.topic, difficulty: item.difficulty, kind,
    keyPoints: item.rubric, followups: [item.probe], commonMistakes: item.misconceptions,
  };
}

const BEHAVIORAL_QUESTIONS = [
  ["Bạn từng xử lý một bất đồng trong nhóm như thế nào?", "How did you handle a disagreement in a team?"],
  ["Bạn đã làm gì khi phát hiện một sai sót của mình?", "What did you do after discovering a mistake you had made?"],
  ["Bạn ưu tiên ra sao khi thời hạn thay đổi đột ngột?", "How did you prioritize work when a deadline suddenly changed?"],
  ["Bạn từng phản hồi thế nào trước một góp ý khó tiếp nhận?", "How did you act on feedback you initially found hard to accept?"],
  ["Bạn đã giúp một đồng đội đang gặp khó khăn như thế nào?", "How have you helped a teammate who was struggling?"],
  ["Bạn đo hiệu quả của một đề xuất cải tiến ra sao?", "How did you measure the impact of an improvement you proposed?"],
  ["Khi yêu cầu chưa rõ, bạn xác minh điều gì trước tiên?", "When requirements were unclear, what did you clarify first?"],
  ["Bạn đã xử lý một cam kết có nguy cơ trễ như thế nào?", "How did you handle a commitment that was at risk of slipping?"],
  ["Bạn bàn giao một đầu việc phức tạp như thế nào?", "How did you hand over a complex piece of work?"],
  ["Bạn đã thay đổi ý kiến của mình sau một bằng chứng mới ra sao?", "How did new evidence lead you to change your mind?"],
  ["Bạn làm gì khi thiếu dữ liệu để quyết định?", "What did you do when you lacked data to make a decision?"],
  ["Bạn rút ra bài học gì từ một kế hoạch không thành công?", "What did you learn from a plan that did not work out?"],
];

const HR_QUESTIONS = [
  ["Điều gì khiến bạn quan tâm đến vị trí này?", "What draws you to this role?"],
  ["Bạn muốn phát triển kỹ năng nào trong năm tới?", "Which skill do you want to develop over the next year?"],
  ["Bạn làm việc hiệu quả nhất trong môi trường như thế nào?", "What kind of work environment helps you perform best?"],
  ["Bạn muốn nhận phản hồi từ quản lý theo cách nào?", "What kind of feedback from a manager works best for you?"],
  ["Bạn dựa vào tiêu chí nào để cân nhắc một cơ hội mới?", "What criteria matter to you when evaluating an opportunity?"],
  ["Bạn chuẩn bị như thế nào khi bắt đầu ở một nhóm mới?", "How do you prepare to join a new team?"],
  ["Bạn làm gì để giữ cam kết với đồng đội?", "How do you make sure you keep commitments to teammates?"],
  ["Bạn sẽ xác định ưu tiên nào trong tháng đầu?", "What would you prioritize in your first month?"],
  ["Bạn quan tâm nhất tới điều gì khi tìm hiểu văn hóa nhóm?", "What matters most to you when learning about a team's culture?"],
  ["Bạn muốn có trách nhiệm thế nào khi đã quen với công việc?", "What responsibilities would you like once you are established in the role?"],
  ["Bạn muốn đánh giá tiến bộ cá nhân bằng cách nào?", "How would you evaluate your own progress?"],
  ["Bạn muốn làm rõ điều gì về vị trí trước khi kết thúc?", "What would you like to clarify about the role before we finish?"],
];
