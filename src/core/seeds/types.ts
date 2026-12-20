import type { CareerLevel, ITTrackId } from "@/types";

/** One normalised question from an open dataset (see docs/datasets.md). Used as an idea, never shown verbatim. */
export type SeedQuestion = {
  id: string;
  source: string;
  /** "any" for behavioural questions that fit every role. */
  track: ITTrackId | "any";
  levels: CareerLevel[];
  kind: "technical" | "scenario" | "behavioral" | "system_design" | "coding";
  topic: string;
  question: string;
  answer?: string;
  answerUrl?: string;
  company?: string;
};
