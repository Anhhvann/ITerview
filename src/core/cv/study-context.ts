import type { CareerLevel, CVAnalysis, ITTrackId } from "@/types";

export function selectStudyCv(history: CVAnalysis[], track: ITTrackId, level: CareerLevel) {
  return history.find((cv) => cv.targetTrack === track && cv.targetLevel === level)
    ?? history.find((cv) => cv.targetTrack === track);
}

const values = (input: unknown, limit: number) =>
  Array.isArray(input)
    ? [...new Set(input.flatMap((value) => typeof value === "string" ? [value.trim().slice(0, 100)] : []).filter(Boolean))].slice(0, limit)
    : [];

export function sanitizeStudyContext(input: unknown) {
  if (!input || typeof input !== "object") return undefined;
  const context = input as Record<string, unknown>;
  const skills = values(context.skills, 10);
  const gaps = values(context.gaps, 8);
  const projects = values(context.projects, 5);
  return skills.length || gaps.length || projects.length ? { skills, gaps, projects } : undefined;
}

export type StudyContext = NonNullable<ReturnType<typeof sanitizeStudyContext>>;

export function studyContextFromCv(cv: CVAnalysis | undefined, level: CareerLevel) {
  return cv && sanitizeStudyContext({
    skills: cv.detectedSkills,
    gaps: cv.targetLevel === level ? cv.missingSkills : [],
    projects: cv.detectedProjects,
  });
}
