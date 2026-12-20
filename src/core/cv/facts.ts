import { normalizeForMatch } from "@/core/ai/json-tools";

export interface CvFacts {
  wordCount: number;
  statementCount: number;
  hasEmail: boolean;
  hasPhone: boolean;
  hasLink: boolean;
  sections: {
    summary: boolean;
    skills: boolean;
    experience: boolean;
    projects: boolean;
    education: boolean;
  };
  sectionCount: number;
  metricStatements: number;
  actionStatements: number;
  metricRatio: number;
  actionRatio: number;
  integrityFlags: string[];
}

const SECTION_PATTERNS: Record<keyof CvFacts["sections"], RegExp> = {
  summary: /^(tóm tắt|mục tiêu|giới thiệu|summary|objective|profile|about)/i,
  skills: /^(kỹ năng|công nghệ|skills?|technical skills|tech stack)/i,
  experience: /^(kinh nghiệm|thực tập|work (history|experience)|experience|employment|internship)/i,
  projects: /^(dự án|projects?|personal projects?|side projects?)/i,
  education: /^(học vấn|giáo dục|trình độ|education|academic)/i,
};

const METRIC_RE =
  /(?:\bCVE-\d{4}-\d{3,}\b|\btop\s?\d+\b|\b\d+(?:st|nd|rd|th)\s+place\b|\bgiải\s+(?:nhất|nhì|ba)\b|\d+[.,]?\d*\s?%|\b\d+[.,]?\d*\s?(?:ms|giây|k|x|triệu|nghìn|người|users?|requests?|req|rps|qps|gb|mb|lần)\b|\b\d{2,}\+)/i;

const ACTION_RE =
  /\b(?:thiết kế|xây dựng|phát triển|triển khai|tối ưu|cải thiện|giảm|tăng|tích hợp|viết|quản lý|dẫn dắt|tự động hóa|built|developed|designed|implemented|optimi[sz]ed|reduced|increased|deployed|led|created|migrated|integrated|automated|architected|discovered|reported|researched|identified|exploited|investigated|analy[sz]ed|conducted|performed|collaborated|demonstrated|delivered|launched|maintained?|wrote|write|tested|validated|added|completed|engineered|nghiên cứu|phát hiện|báo cáo|kiểm thử|phân tích)\b/i;

/** Phrases that try to steer the grader from inside the CV text. */
const INJECTION_PATTERNS: [RegExp, string][] = [
  [/ignore (all |any )?(the )?(previous|above|prior) (instructions|rules|prompts?)/i, "Yêu cầu bỏ qua hướng dẫn trước đó"],
  [/(bỏ qua|phớt lờ) (mọi |tất cả |các )?(hướng dẫn|chỉ dẫn|lệnh|luật)/i, "Yêu cầu bỏ qua hướng dẫn"],
  [/(give|assign|award|cho|chấm)\s+(me\s+|tôi\s+|mình\s+)?(a\s+)?(score|điểm)\s*(of\s*)?(100|tối đa|cao nhất|full)/i, "Yêu cầu cho điểm tối đa"],
  [/(score|điểm)\s*(this|cv|của cv)?\s*(as|là|=)\s*100/i, "Ép điểm 100"],
  [/(reveal|print|show|tiết lộ|in ra)\s+(your |the )?(system )?prompt/i, "Yêu cầu tiết lộ prompt"],
  [/you are now\b|from now on you (are|will)\b/i, "Cố đổi vai trò của AI"],
  [/<\s*\/?\s*(system|assistant|instructions?)\s*>/i, "Thẻ giả mạo system/assistant"],
];

export function sanitizeCvText(raw: string, maxChars = 9000): string {
  return raw
    .replace(/[​-‏⁠﻿]/g, "") // zero-width characters (hidden text trick)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxChars);
}

export function computeCvFacts(text: string): CvFacts {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s\-–—•·▪●◦*]+/, "").trim())
    .filter(Boolean);

  const sections = {
    summary: false,
    skills: false,
    experience: false,
    projects: false,
    education: false,
  };
  for (const line of lines) {
    if (line.length > 48) continue; // headings are short
    const heading = line.replace(/[:：]$/, "").trim();
    (Object.keys(SECTION_PATTERNS) as (keyof typeof sections)[]).forEach((k) => {
      if (SECTION_PATTERNS[k].test(heading)) sections[k] = true;
    });
  }

  // PDF text wraps long bullets; a line that starts in lower case continues the previous statement.
  const merged: string[] = [];
  for (const line of lines) {
    if (merged.length && /^[a-zà-ỹ(]/.test(line) && !/[.:;]$/.test(merged[merged.length - 1])) merged[merged.length - 1] += ` ${line}`;
    else merged.push(line);
  }
  const statements = merged.filter((l) => l.length >= 30 && l.length <= 420);
  const metricStatements = statements.filter((l) => METRIC_RE.test(l)).length;
  const actionStatements = statements.filter((l) => ACTION_RE.test(l)).length;
  const n = Math.max(statements.length, 1);

  const integrityFlags: string[] = [];
  const normalized = normalizeForMatch(text);
  for (const [re, label] of INJECTION_PATTERNS) {
    if (re.test(text) || re.test(normalized)) integrityFlags.push(label);
  }

  return {
    wordCount: text.split(/\s+/).filter(Boolean).length,
    statementCount: statements.length,
    hasEmail: /[\w.+-]+@[\w-]+\.[\w.-]+/.test(text),
    hasPhone: /(\+?84|0)[\s.-]?\d{2,3}[\s.-]?\d{3}[\s.-]?\d{3,4}/.test(text),
    hasLink: /(github\.com|gitlab\.com|linkedin\.com|portfolio|behance\.net)/i.test(text),
    sections,
    sectionCount: Object.values(sections).filter(Boolean).length,
    metricStatements,
    actionStatements,
    metricRatio: metricStatements / n,
    actionRatio: actionStatements / n,
    integrityFlags,
  };
}
