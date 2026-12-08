export const INTERVIEW_RUBRIC_WEIGHTS = {
  technicalAccuracy: 0.35,
  knowledgeDepth: 0.25,
  problemSolving: 0.2,
  communication: 0.1,
  practicalApplication: 0.1,
} as const;

export const INTERVIEW_RUBRIC_LABELS = [
  { key: "technicalAccuracy", label: "Độ chính xác kỹ thuật", weight: "35%" },
  { key: "knowledgeDepth", label: "Chiều sâu kiến thức", weight: "25%" },
  { key: "problemSolving", label: "Tư duy giải quyết vấn đề", weight: "20%" },
  { key: "communication", label: "Kỹ năng giao tiếp", weight: "10%" },
  { key: "practicalApplication", label: "Ứng dụng thực tế", weight: "10%" },
] as const;

export const OVERALL_SCORE_WEIGHTS = {
  content: 0.7,
  communication: 0.3,
} as const;

export const FILLER_WORDS_VI = [
  "ờ",
  "à",
  "ừm",
  "ừ",
  "kiểu như",
  "thì là",
  "kiểu",
  "nói chung là",
  "thật ra thì",
  "cái gọi là",
];

export const FILLER_WORDS_EN = [
  "um",
  "uh",
  "like",
  "you know",
  "basically",
  "actually",
  "sort of",
  "kind of",
];
