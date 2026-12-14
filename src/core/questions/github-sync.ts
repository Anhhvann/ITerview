import type { BankQuestion, CareerLevel, ITTrackId, QuestionKind } from "@/types";

export interface GitHubSourceSpec {
  id: string;
  repo: string;
  rawUrl: string;
  htmlUrl: string;
  track: ITTrackId;
  defaultTopic: string;
  defaultKind: QuestionKind;
  defaultLevel: CareerLevel;
  tags: string[];
  format: "bullet-questions" | "heading-qa";
  limit: number;
}

export const GITHUB_SOURCES: GitHubSourceSpec[] = [
  {
    id: "h5bp-js",
    repo: "h5bp/Front-end-Developer-Interview-Questions",
    rawUrl: "https://raw.githubusercontent.com/h5bp/Front-end-Developer-Interview-Questions/main/src/questions/javascript-questions.md",
    htmlUrl: "https://github.com/h5bp/Front-end-Developer-Interview-Questions/blob/main/src/questions/javascript-questions.md",
    track: "frontend",
    defaultTopic: "JavaScript Core",
    defaultKind: "technical",
    defaultLevel: "Junior",
    tags: ["JavaScript", "Frontend", "GitHub"],
    format: "bullet-questions",
    limit: 16,
  },
  {
    id: "h5bp-perf",
    repo: "h5bp/Front-end-Developer-Interview-Questions",
    rawUrl: "https://raw.githubusercontent.com/h5bp/Front-end-Developer-Interview-Questions/main/src/questions/performance-questions.md",
    htmlUrl: "https://github.com/h5bp/Front-end-Developer-Interview-Questions/blob/main/src/questions/performance-questions.md",
    track: "frontend",
    defaultTopic: "Web Performance",
    defaultKind: "scenario",
    defaultLevel: "Middle",
    tags: ["Performance", "Browser", "GitHub"],
    format: "bullet-questions",
    limit: 10,
  },
  {
    id: "sudheerj-react",
    repo: "sudheerj/reactjs-interview-questions",
    rawUrl: "https://raw.githubusercontent.com/sudheerj/reactjs-interview-questions/master/README.md",
    htmlUrl: "https://github.com/sudheerj/reactjs-interview-questions",
    track: "frontend",
    defaultTopic: "React & Hooks",
    defaultKind: "technical",
    defaultLevel: "Junior",
    tags: ["React", "Frontend", "GitHub"],
    format: "heading-qa",
    limit: 14,
  },
  {
    id: "tih-behavioral",
    repo: "yangshun/tech-interview-handbook",
    rawUrl: "https://raw.githubusercontent.com/yangshun/tech-interview-handbook/main/apps/website/contents/behavioral-interview-questions.md",
    htmlUrl: "https://github.com/yangshun/tech-interview-handbook/blob/main/apps/website/contents/behavioral-interview-questions.md",
    track: "software",
    defaultTopic: "Behavioral & STAR",
    defaultKind: "behavioral",
    defaultLevel: "Junior",
    tags: ["Behavioral", "STAR", "GitHub"],
    format: "bullet-questions",
    limit: 14,
  },
  {
    id: "sysdesign-primer",
    repo: "donnemartin/system-design-primer",
    rawUrl: "https://raw.githubusercontent.com/donnemartin/system-design-primer/master/README.md",
    htmlUrl: "https://github.com/donnemartin/system-design-primer",
    track: "software",
    defaultTopic: "System Design",
    defaultKind: "scenario",
    defaultLevel: "Senior",
    tags: ["System Design", "Scalability", "GitHub"],
    format: "bullet-questions",
    limit: 12,
  },
  {
    id: "devops-exercises",
    repo: "bregman-arie/devops-exercises",
    rawUrl: "https://raw.githubusercontent.com/bregman-arie/devops-exercises/master/topics/containers/README.md",
    htmlUrl: "https://github.com/bregman-arie/devops-exercises/tree/master/topics/containers",
    track: "cloud",
    defaultTopic: "Docker & Containers",
    defaultKind: "technical",
    defaultLevel: "Junior",
    tags: ["Docker", "Containers", "Cloud", "GitHub"],
    format: "heading-qa",
    limit: 12,
  },
  {
    id: "devops-k8s",
    repo: "bregman-arie/devops-exercises",
    rawUrl: "https://raw.githubusercontent.com/bregman-arie/devops-exercises/master/topics/kubernetes/README.md",
    htmlUrl: "https://github.com/bregman-arie/devops-exercises/tree/master/topics/kubernetes",
    track: "cloud",
    defaultTopic: "Kubernetes & Orchestration",
    defaultKind: "technical",
    defaultLevel: "Middle",
    tags: ["Kubernetes", "DevOps", "GitHub"],
    format: "heading-qa",
    limit: 10,
  },
  {
    id: "ds-interviews",
    repo: "alexeygrigorev/data-science-interviews",
    rawUrl: "https://raw.githubusercontent.com/alexeygrigorev/data-science-interviews/master/theory.md",
    htmlUrl: "https://github.com/alexeygrigorev/data-science-interviews/blob/master/theory.md",
    track: "data",
    defaultTopic: "Data Science & Statistics",
    defaultKind: "technical",
    defaultLevel: "Junior",
    tags: ["Data Science", "Statistics", "GitHub"],
    format: "heading-qa",
    limit: 14,
  },
  {
    id: "ai-eng",
    repo: "amitshekhariitbhu/ai-engineering-interview-questions",
    rawUrl: "https://raw.githubusercontent.com/amitshekhariitbhu/ai-engineering-interview-questions/main/README.md",
    htmlUrl: "https://github.com/amitshekhariitbhu/ai-engineering-interview-questions",
    track: "ai",
    defaultTopic: "AI Engineering & LLM",
    defaultKind: "technical",
    defaultLevel: "Middle",
    tags: ["LLM", "RAG", "AI Engineering", "GitHub"],
    format: "bullet-questions",
    limit: 14,
  },
  {
    id: "cyber-sec",
    repo: "WebBreacher/offensiveinterview",
    rawUrl: "https://raw.githubusercontent.com/WebBreacher/offensiveinterview/master/README.md",
    htmlUrl: "https://github.com/WebBreacher/offensiveinterview",
    track: "cyber",
    defaultTopic: "Security & AppSec",
    defaultKind: "technical",
    defaultLevel: "Junior",
    tags: ["Security", "AppSec", "GitHub"],
    format: "bullet-questions",
    limit: 12,
  },
];

function cleanMarkdown(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/`{3}[\s\S]*?`{3}/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function inferLevel(question: string, fallback: CareerLevel): CareerLevel {
  const q = question.toLowerCase();
  if (/(scale|distributed|million|billion|architecture|design a |consistency|sharding|trade-off|consensus)/.test(q)) {
    return "Senior";
  }
  if (/(optimize|performance|memory leak|race condition|deadlock|production|debug|internally)/.test(q)) {
    return "Middle";
  }
  if (/(what is|difference between|explain |define |why do we)/.test(q)) {
    return "Fresher";
  }
  return fallback;
}

function parseBulletQuestions(md: string, spec: GitHubSourceSpec): BankQuestion[] {
  const lines = md.split(/\r?\n/);
  const out: BankQuestion[] = [];
  const seen = new Set<string>();
  let currentHeading = spec.defaultTopic;

  for (const raw of lines) {
    const headingMatch = raw.match(/^#{2,4}\s+(.+)/);
    if (headingMatch) {
      const cleanedH = cleanMarkdown(headingMatch[1]);
      if (cleanedH.length >= 3 && cleanedH.length <= 45 && !/table of contents|contributing|license|references/i.test(cleanedH)) {
        currentHeading = cleanedH;
      }
      continue;
    }

    const bulletMatch = raw.match(/^\s*(?:[-*]|\d+\.)\s+(.+)/);
    if (!bulletMatch) continue;
    const text = cleanMarkdown(bulletMatch[1]);
    if (text.length < 22 || text.length > 260) continue;
    if (!text.includes("?") && !/^(Explain|Describe|How|What|Why|When|Compare|Design|Tell me|Walk me)/i.test(text)) {
      continue;
    }
    if (/table of contents|sponsor|license|pull request|contribute|star this repo|follow me|course|newsletter/i.test(text)) {
      continue;
    }

    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const idx = out.length + 1;
    out.push({
      id: `gh-${spec.id}-${idx}`,
      track: spec.track,
      level: inferLevel(text, spec.defaultLevel),
      kind: spec.defaultKind,
      topic: currentHeading || spec.defaultTopic,
      tags: spec.tags,
      question: text,
      sampleAnswer:
        "Trình bày theo cấu trúc 3 bước: (1) Định nghĩa/nguyên lý cốt lõi, (2) Trade-off hoặc ví dụ thực tế từ dự án bạn đã làm, (3) Edge-case hoặc cách kiểm chứng/đo lường. Bấm link GitHub gốc để xem tài liệu thảo luận chi tiết.",
      explanation: `Câu hỏi thực tế được đồng bộ từ kho mã nguồn mở ${spec.repo}.`,
      keyPoints: [
        "Nêu thẳng nguyên lý/câu trả lời cốt lõi trong 1-2 câu đầu",
        "Đưa ví dụ cụ thể hoặc phân tích trade-off thực tế",
        "Đề cập edge-case, hiệu năng hoặc bảo mật liên quan",
      ],
      sources: [`GitHub: ${spec.repo}`],
      sourceRepo: spec.repo,
      sourceUrl: spec.htmlUrl,
    });

    if (out.length >= spec.limit) break;
  }

  return out;
}

function parseHeadingQA(md: string, spec: GitHubSourceSpec): BankQuestion[] {
  const out: BankQuestion[] = [];
  const seen = new Set<string>();

  // Match headings like `### 1. What is ...?` or `## What is ...?` or `<summary>...</summary>`
  const sections = md.split(/\r?\n(?=#{2,4}\s+)/);

  for (const sec of sections) {
    const lines = sec.split(/\r?\n/);
    const headerLine = lines[0]?.match(/^#{2,4}\s+(?:\d+\.\s*)?(.+)/);
    if (!headerLine) continue;
    const question = cleanMarkdown(headerLine[1]);
    if (question.length < 18 || question.length > 240) continue;
    if (!question.includes("?") && !/^(What|Why|How|When|Explain|Compare|Difference)/i.test(question)) continue;
    if (/table of contents|contributing|license|back to top/i.test(question)) continue;

    const key = question.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const bodyRaw = lines.slice(1).join("\n");
    const bodyClean = cleanMarkdown(bodyRaw)
      .replace(/back to top/gi, "")
      .trim();
    const answerSnippet =
      bodyClean.length >= 40
        ? bodyClean.slice(0, 420) + (bodyClean.length > 420 ? "…" : "")
        : "Trình bày khái niệm cốt lõi, phân tích cách hoạt động bên dưới và nêu ví dụ áp dụng thực tế trong dự án.";

    const idx = out.length + 1;
    out.push({
      id: `gh-${spec.id}-${idx}`,
      track: spec.track,
      level: inferLevel(question, spec.defaultLevel),
      kind: spec.defaultKind,
      topic: spec.defaultTopic,
      tags: spec.tags,
      question,
      sampleAnswer: answerSnippet,
      explanation: `Trích từ kho cộng đồng ${spec.repo}. Xem bản đầy đủ kèm ví dụ code tại đường dẫn GitHub bên dưới.`,
      keyPoints: [
        "Nắm chắc định nghĩa và cơ chế hoạt động",
        "So sánh với phương án thay thế & trade-offs",
        "Liên hệ kinh nghiệm thực tế khi trả lời",
      ],
      sources: [`GitHub: ${spec.repo}`],
      sourceRepo: spec.repo,
      sourceUrl: spec.htmlUrl,
    });

    if (out.length >= spec.limit) break;
  }

  // Fallback to bullet parser if the repo uses `<details><summary>` or bullet style
  if (out.length < 4) {
    return parseBulletQuestions(md, spec);
  }
  return out;
}

export async function fetchGitHubQuestions(sources: GitHubSourceSpec[] = GITHUB_SOURCES): Promise<{
  questions: BankQuestion[];
  syncedRepos: string[];
  failedRepos: string[];
}> {
  const results = await Promise.all(
    sources.map(async (spec) => {
      try {
        const res = await fetch(spec.rawUrl, {
          headers: { "User-Agent": "IntervAI-QuestionSync/1.0" },
          signal: AbortSignal.timeout(12_000),
        });
        if (!res.ok) return { spec, ok: false as const, items: [] as BankQuestion[] };
        const md = await res.text();
        const items = spec.format === "heading-qa" ? parseHeadingQA(md, spec) : parseBulletQuestions(md, spec);
        return { spec, ok: items.length > 0, items };
      } catch {
        return { spec, ok: false as const, items: [] as BankQuestion[] };
      }
    })
  );

  const questions: BankQuestion[] = [];
  const syncedRepos = new Set<string>();
  const failedRepos = new Set<string>();

  for (const r of results) {
    if (r.ok && r.items.length > 0) {
      questions.push(...r.items);
      syncedRepos.add(r.spec.repo);
    } else {
      failedRepos.add(r.spec.repo);
    }
  }

  return {
    questions,
    syncedRepos: [...syncedRepos],
    failedRepos: [...failedRepos],
  };
}
