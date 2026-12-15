import { asString, isRecord } from "@/core/ai/json-tools";
import { computeCvFacts, sanitizeCvText } from "./facts";

const HEADINGS = {
  projects: /^(?:(?:personal|academic|side|selected|technical|university|school|recent|key|relevant) )?projects?(?: (?:experience|experiments?|work|portfolio|highlights))?$|^(?:kinh nghiem )?du an(?: (?:ca nhan|hoc tap|tieu bieu|noi bat|da thuc hien))?$|^(capstone|do an|cac du an)$/,
  experience: /^(?:(?:work|professional|relevant|employment|industry|internship|career) )?experience$|^(work history|employment(?: history)?|internships?|kinh nghiem(?: lam viec| nghe nghiep| chuyen mon)?|thuc tap)$/,
  education: /^(education(?: and training)?|academic(?: background| qualifications)?|hoc van|giao duc|trinh do hoc van)$/,
  skills: /^(?:(?:technical|professional|core|key|computer|relevant) )?skills$|^(technologies|tech stack|ki nang(?: chuyen mon| ky thuat)?|ky nang(?: chuyen mon| ky thuat)?|cong nghe)$/,
  certifications: /^(certificates?|certifications?(?: and licenses)?|licenses|chung chi|bang cap)$/,
  activities: /^(activities|extracurricular(?: activities)?|volunteering|achievements|awards|hoat dong(?: ngoai khoa)?|thanh tich|giai thuong)$/,
  objective: /^(?:(?:career|professional|personal) )?(?:objective|summary|profile)$|^(about(?: me)?|muc tieu(?: nghe nghiep)?|tom tat|gioi thieu(?: ban than)?)$/,
  other: /^(contact(?: information)?|lien he|thong tin ca nhan|references|languages|interests|ngoai ngu|so thich)$/,
};

type Section = keyof typeof HEADINGS;
const ENTRY_SECTIONS = ["projects", "experience", "education", "certifications", "activities"] as const;
const FIELDS = ["name", "organization", "position", "period", "technologies", "role", "responsibilities", "achievements", "description"] as const;
type Field = (typeof FIELDS)[number];
export type CvClaim = { value: string; evidence: { line: number; quote: string }; confidence: "high" | "medium" };
export type CvEntry = Partial<Record<Field, CvClaim[]>>;
export interface CandidateProfile {
  version: 1;
  language: "vi" | "en" | "mixed" | "unknown";
  source: "semantic" | "structure";
  sections: { section: Section; line: number; label: string }[];
  projects: CvEntry[];
  experience: CvEntry[];
  education: CvEntry[];
  certifications: CvEntry[];
  activities: CvEntry[];
  skills: CvClaim[];
  objective: CvClaim[];
  needsConfirmation: boolean;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d").trim();

export function sectionHeading(text: string): Section | undefined {
  const label = fold(text).replace(/^\s*(?:#+\s*|\p{N}+[.)]\s*)/u, "")
    .replace(/\s*\([^)]{1,40}\)\s*$/, "").replace(/[:：\s]+$/, "");
  const parts = label.split(/\s*[/|–—]\s*|\s+[-·]\s+/);
  for (const [section, pattern] of Object.entries(HEADINGS)) {
    if (parts.every((part) => pattern.test(part))) return section as Section;
  }
}

export function redactContact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/(?:https?:\/\/|www\.|(?:github|gitlab|linkedin)\.com\/)[^\s|)]+/gi, "[link]")
    .replace(/(?<![\p{L}\d])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)[ .-]?)?\d(?:[ .-]?\d){8,11}(?!\d)/gu, "[phone]")
    .replace(/^[ \t]*(?:full name|candidate name|họ (?:và )?tên|ngày sinh|date of birth|home address|địa chỉ)[ \t]*[:：].*$/gim, "[personal]");
}

export function cvLines(raw: string) {
  const lines = sanitizeCvText(redactContact(raw), 12_000).split(/\r?\n/);
  // A short standalone preamble is commonly the candidate name, a headline, or contact information.
  const firstSection = lines.findIndex((line) => sectionHeading(line));
  return lines.map((text, index) => {
    const line = index + 1;
    const preamble = index < firstSection && index < 3 && text.length < 65;
    const withoutTrailingLink = text.replace(/\s*(?:[|–—·-]\s*)?\[link\]\s*$/, "");
    return { line, text: preamble ? "[personal]" : withoutTrailingLink.trim(), heading: sectionHeading(withoutTrailingLink) };
  });
}

type CvLine = ReturnType<typeof cvLines>[number];
const blocked = (s: string) => computeCvFacts(s).integrityFlags.length > 0 || /\[(?:email|phone|personal|link)\]/.test(s);
const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const unbullet = (s: string) => s.replace(/^[-–—•*◦▪\s]+/u, "").trim();
const detail = /^(?:[-•*▪◦]|(?:role|stack|technologies|description|responsibilities|vai trò|công nghệ|mô tả)\s*:)|^(?:built|developed|implemented|designed|used|worked|led|created|optimized|deployed|managed|responsible|xây dựng|phát triển|triển khai|thiết kế|sử dụng|tham gia|tối ưu|phụ trách|chịu trách nhiệm|viết)\b/i;

export function isProjectTitle(value: string): boolean {
  return value.length >= 2 && value.length <= 105 && !sectionHeading(value) && !blocked(value) &&
    !detail.test(value) && !/^[#\d .:/–—-]+$|^\[|[.!?。]$/.test(value);
}

function claim(value: string, row: CvLine, confidence: CvClaim["confidence"]): CvClaim {
  return { value, evidence: { line: row.line, quote: row.text }, confidence };
}

function findLanguage(lines: CvLine[]): CandidateProfile["language"] {
  const text = lines.map((row) => row.text).join(" ");
  const vi = /[ăâđêôơư]|\b(?:kinh nghiem|du an|hoc van)\b/i.test(text) ||
    /\b(?:kỹ năng|vai trò|học vấn|dự án|kinh nghiệm|mục tiêu)\b/i.test(text);
  const en = /\b(?:projects?|experience|skills|education|built|developed|designed|university|responsible|internship)\b/i.test(text);
  return vi && en ? "mixed" : vi ? "vi" : en ? "en" : "unknown";
}

/** Conservative parser used offline and for CVs already stored by previous versions. */
export function buildStructuralProfile(raw: string): CandidateProfile {
  const lines = cvLines(raw);
  const profile: CandidateProfile = {
    version: 1, language: findLanguage(lines), source: "structure", sections: [],
    projects: [], experience: [], education: [], certifications: [], activities: [],
    skills: [], objective: [], needsConfirmation: false,
  };
  let section: Section = "other";
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i];
    if (row.heading) {
      section = row.heading;
      profile.sections.push({ section, line: row.line, label: row.text });
      continue;
    }
    if (!row.text || blocked(row.text)) continue;
    const value = unbullet(row.text);
    if (section === "skills") {
      for (const skill of value.replace(/^[\p{L}\s/&]{2,28}:\s*/u, "").split(/[,;|·]/)) {
        if (skill.trim() && skill.trim().length <= 65) profile.skills.push(claim(skill.trim(), row, "medium"));
      }
    } else if (section === "objective") {
      profile.objective.push(claim(value, row, "medium"));
    } else if (section === "experience" || section === "education" || section === "certifications" || section === "activities") {
      const entries: CvEntry[] = profile[section];
      const header = value.match(/^(.{2,100}?)\s+(?:[|–—]|-)\s+(.{2,120})$/u);
      const dates = (header?.[2] ?? "").match(/\b(?:\d{1,2}[/-])?(?:19|20)\d{2}(?:\s*[-–—]\s*(?:(?:\d{1,2}[/-])?(?:19|20)\d{2}|present|hiện tại))?/i);
      const label = value.match(/^(company|employer|school|university|organization|position|job title|role|responsibilities|achievements|công ty|trường|vị trí|vai trò|trách nhiệm|thành tích)\s*:\s*(.+)$/i);
      if (label) {
        const fields: Record<string, Field> = {
          company: "organization", employer: "organization", school: "organization", university: "organization", organization: "organization",
          position: "position", "job title": "position", role: "role", responsibilities: "responsibilities", achievements: "achievements",
          "công ty": "organization", "trường": "organization", "vị trí": "position", "vai trò": "role", "trách nhiệm": "responsibilities", "thành tích": "achievements",
        };
        if (!entries.length) entries.push({});
        const entry = entries.at(-1)!;
        const key = fields[label[1].toLowerCase()];
        if (blocked(label[2])) continue;
        (entry[key] ??= []).push(claim(label[2], row, "medium"));
      } else if (!detail.test(row.text) && isProjectTitle(header?.[1] ?? value) && entries.length < 8) {
        const key = section === "education" ? "organization" : "name";
        entries.push({ [key]: [claim(header?.[1] ?? value, row, "medium")],
          ...(dates ? { period: [claim(dates[0], row, "medium")] } : {}) });
      } else if (entries.length && detail.test(row.text) && value.length <= 220) {
        const entry = entries.at(-1)!;
        if ((entry.description?.length ?? 0) < 4) (entry.description ??= []).push(claim(value, row, "medium"));
      }
    } else if (section === "projects") {
      const name = value.replace(/\s+[|–—-]\s+.*$/, "").trim();
      const next = lines.slice(i + 1).find((line) => line.text);
      const supportingLine = next && !next.heading && !blocked(next.text) && detail.test(next.text);
      const hasMetadata = name !== value && /\d{4}|personal|academic|team|cá nhân|nhóm/i.test(value);
      if (isProjectTitle(name) && (supportingLine || hasMetadata)) {
        const entry: CvEntry = { name: [claim(name, row, "medium")] };
        const descriptions = [];
        for (let j = (next?.line ?? row.line + 1) - 1; j < Math.min(lines.length, i + 6); j++) {
          const item = lines[j];
          if (!item.text) continue;
          if (item.heading || blocked(item.text) || !detail.test(item.text)) break;
          descriptions.push(claim(unbullet(item.text), item, "medium"));
        }
        if (descriptions.length) entry.description = descriptions;
        for (const c of descriptions) {
          const labeled = c.value.match(/^(role|vai trò|stack|technologies|công nghệ)\s*:\s*(.+)$/i);
          if (!labeled) continue;
          const field = /role|vai trò/i.test(labeled[1]) ? "role" : "technologies";
          (entry[field] ??= []).push({ ...c, value: labeled[2] });
        }
        profile.projects.push(entry);
      }
    }
  }
  profile.projects = profile.projects.slice(0, 8);
  profile.skills = profile.skills.slice(0, 24);
  profile.objective = profile.objective.slice(0, 3);
  profile.needsConfirmation = profile.projects.some((p) => p.name?.[0]?.confidence === "medium") ||
    (profile.sections.some((s) => s.section === "projects") && profile.projects.length === 0);
  return profile;
}

export const CV_PROFILE_INSTRUCTIONS = `
Trong "profile", phân tích bố cục CV Việt/Anh/song ngữ, rồi trích dữ kiện theo các dòng CV có số.
Schema: {"projects":[],"experience":[],"education":[],"certifications":[],"activities":[],"skills":[],"objective":[]}.
Mỗi phần tử của 5 mảng đầu là một mục riêng, với các khóa tùy chọn name, organization, position, period, technologies, role, responsibilities, achievements, description. Mỗi khóa là mảng tối đa 3 claim. skills/objective cũng là mảng claim trực tiếp. Claim: {"value":"cụm từ nguyên văn","line":số dòng,"confidence":"high|medium"}.
Chỉ điền trường xuất hiện rõ trong nguồn. name của projects chỉ là tên dự án riêng, không dùng tiêu đề mục, mô tả, công nghệ hoặc yêu cầu trong CV. Giữ ý nghĩa nhóm/cá nhân như nguồn, không suy diễn công lao hay gắn kỹ năng liệt kê với công việc. Nếu ranh giới mục hoặc vai trò mơ hồ, bỏ trường hoặc dùng confidence medium. Không trích thông tin liên hệ, địa chỉ hay tên người. Mỗi loại tối đa 5 mục, skills tối đa 15. Khi không có bằng chứng trả mảng rỗng.`;

export function numberedCv(raw: string): string {
  return cvLines(raw).filter((row) => row.text).map((row) => `${row.line} ${row.text}`).join("\n");
}

/** Validate both the exact source and the local structure. A matching string alone is insufficient. */
export function validateSemanticProfile(raw: unknown, cv: string, fallback = buildStructuralProfile(cv)): CandidateProfile {
  if (!isRecord(raw) || !ENTRY_SECTIONS.some((section) => Array.isArray(raw[section])) ||
      !Array.isArray(raw.skills) || !Array.isArray(raw.objective)) return fallback;
  const lines = cvLines(cv);
  const byLine = new Map(lines.map((row) => [row.line, row]));
  let section: Section = "other";
  const sections = new Map(lines.map((row) => {
    section = row.heading ?? section;
    return [row.line, section] as const;
  }));
  const readClaims = (input: unknown, limit: number): CvClaim[] => {
    if (!Array.isArray(input)) return [];
    return input.slice(0, limit).flatMap((item) => {
      if (!isRecord(item) || !Number.isSafeInteger(item.line)) return [];
      const row = byLine.get(item.line as number);
      const value = asString(item.value, 220);
      if (!row || row.heading || blocked(row.text) || value.length < 2 ||
          !normalize(row.text).includes(normalize(value))) return [];
      return [claim(value, row, item.confidence === "high" ? "high" : "medium")];
    });
  };
  const output: CandidateProfile = { ...fallback, source: "semantic" };
  for (const key of ENTRY_SECTIONS) {
    const entries = raw[key];
    if (!Array.isArray(entries)) continue;
    const validated = entries.slice(0, 8).flatMap((entry) => {
      if (!isRecord(entry)) return [];
      const parsed: CvEntry = {};
      for (const field of FIELDS) {
        const claims = readClaims(entry[field], 4).filter((c) => {
          const context = sections.get(c.evidence.line);
          return context === "other" || context === key;
        });
        if (claims.length) parsed[field] = claims;
      }
      const anchor = (parsed.name ?? parsed.organization ?? parsed.position)?.[0];
      if (!anchor) return [];
      if (key === "projects") {
        const name = parsed.name?.[0];
        const row = byLine.get(anchor.evidence.line)!;
        if (!name || !isProjectTitle(name.value) || detail.test(row.text) ||
            !normalize(unbullet(row.text)).startsWith(normalize(name.value))) return [];
        const known = fallback.projects.some((p) => normalize(p.name?.[0]?.value ?? "") === normalize(name.value));
        const boundedBlock = fallback.sections.find((s) => s.line > row.line)?.line ?? lines.length + 1;
        const corroborated = Object.entries(parsed).some(([field, claims]) => field !== "name" &&
          claims.some((c) => c.evidence.line > row.line && c.evidence.line < boundedBlock && c.evidence.line <= row.line + 7));
        if (!known && (!corroborated || sections.get(row.line) !== "projects")) name.confidence = "medium";
      }
      for (const field of FIELDS) {
        if (parsed[field]) parsed[field] = parsed[field].filter((c) => Math.abs(c.evidence.line - anchor.evidence.line) <= 8);
      }
      return [parsed];
    });
    if (validated.length) output[key] = validated;
  }
  output.skills = [...readClaims(raw.skills, 24).filter((s) => ["skills", "other"].includes(sections.get(s.evidence.line) ?? "")), ...fallback.skills]
    .filter((s, i, all) => all.findIndex((x) => normalize(x.value) === normalize(s.value)) === i).slice(0, 24);
  output.objective = readClaims(raw.objective, 3).filter((s) => sections.get(s.evidence.line) === "objective");
  if (!output.objective.length) output.objective = fallback.objective;
  output.needsConfirmation = output.projects.some((p) => p.name?.[0]?.confidence === "medium") ||
    (output.sections.some((s) => s.section === "projects") && !output.projects.length);
  return output;
}

/** Recheck the profile crossing the browser/server boundary and keep only bounded, cited fields. */
export function cleanCandidateProfile(input: unknown): CandidateProfile | undefined {
  if (!isRecord(input) || input.version !== 1) return;
  const read = (items: unknown, count = 4): CvClaim[] => Array.isArray(items) ? items.slice(0, count).flatMap((item) => {
    if (!isRecord(item) || !isRecord(item.evidence) || !Number.isSafeInteger(item.evidence.line) ||
      Number(item.evidence.line) < 1 || Number(item.evidence.line) > 1500) return [];
    const value = asString(item.value, 220);
    const quote = asString(item.evidence.quote, 440);
    if (!value || !quote || sectionHeading(quote) || !normalize(quote).includes(normalize(value)) ||
      blocked(redactContact(value)) || blocked(redactContact(quote))) return [];
    return [{ value, evidence: { line: item.evidence.line as number, quote }, confidence: item.confidence === "high" ? "high" : "medium" }];
  }) : [];
  const sections: CandidateProfile["sections"] = Array.isArray(input.sections) ? input.sections.slice(0, 30).flatMap((s) => {
    if (!isRecord(s) || typeof s.label !== "string" || !Number.isSafeInteger(s.line)) return [];
    const section = sectionHeading(s.label);
    return section ? [{ section, line: s.line as number, label: s.label.slice(0, 100) }] : [];
  }) : [];
  const profile: CandidateProfile = {
    version: 1, language: input.language === "en" || input.language === "vi" || input.language === "mixed" ? input.language : "unknown",
    source: input.source === "semantic" ? "semantic" : "structure", sections, needsConfirmation: input.needsConfirmation === true,
    projects: [], experience: [], education: [], certifications: [], activities: [],
    skills: read(input.skills, 24), objective: read(input.objective, 3),
  };
  for (const key of ENTRY_SECTIONS) {
    const entries = input[key];
    if (!Array.isArray(entries)) continue;
    profile[key] = entries.slice(0, 8).flatMap((entry) => {
      if (!isRecord(entry)) return [];
      const parsed: CvEntry = {};
      for (const field of FIELDS) {
        const claims = read(entry[field]);
        if (claims.length) parsed[field] = claims;
      }
      if (key === "projects" && (!parsed.name?.length || !parsed.name.every((c) => isProjectTitle(c.value)))) return [];
      return Object.keys(parsed).length ? [parsed] : [];
    });
  }
  return profile;
}
