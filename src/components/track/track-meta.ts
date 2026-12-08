import {
  BrainCircuit,
  Cloud,
  Database,
  LayoutTemplate,
  Server,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { CareerLevel, ITTrackId } from "@/types";

/**
 * Single source of truth for track label / color / icon.
 * Colors are CSS variables defined in globals.css (never hardcode hex elsewhere).
 * - solid: fills, borders, icons, chart series (>= 3:1 on surfaces)
 * - soft:  flat tint for badge / card backgrounds
 * - ink:   text color to place on `soft` (AA contrast in light + dark)
 * Do not use `solid` for body text in light mode (data/cloud/ai fall below 4.5:1).
 */
export interface TrackVisual {
  id: ITTrackId;
  label: { vi: string; en: string };
  short: { vi: string; en: string };
  colorName: string;
  solid: string;
  soft: string;
  ink: string;
  icon: LucideIcon;
}

const v = (id: ITTrackId) => ({
  solid: `var(--track-${id})`,
  soft: `var(--track-${id}-soft)`,
  ink: `var(--track-${id}-ink)`,
});

export const TRACK_META: Record<ITTrackId, TrackVisual> = {
  software: {
    id: "software",
    label: { vi: "Software & Backend", en: "Software & Backend" },
    short: { vi: "Backend", en: "Backend" },
    colorName: "blue",
    ...v("software"),
    icon: Server,
  },
  frontend: {
    id: "frontend",
    label: { vi: "Frontend & Fullstack", en: "Frontend & Fullstack" },
    short: { vi: "Frontend", en: "Frontend" },
    colorName: "violet",
    ...v("frontend"),
    icon: LayoutTemplate,
  },
  cyber: {
    id: "cyber",
    label: { vi: "An toàn thông tin", en: "Cybersecurity" },
    short: { vi: "Bảo mật", en: "Security" },
    colorName: "red",
    ...v("cyber"),
    icon: ShieldCheck,
  },
  data: {
    id: "data",
    label: { vi: "Dữ liệu & Phân tích", en: "Data & Analytics" },
    short: { vi: "Dữ liệu", en: "Data" },
    colorName: "emerald",
    ...v("data"),
    icon: Database,
  },
  cloud: {
    id: "cloud",
    label: { vi: "Cloud & DevOps", en: "Cloud & DevOps" },
    short: { vi: "Cloud", en: "Cloud" },
    colorName: "sky",
    ...v("cloud"),
    icon: Cloud,
  },
  ai: {
    id: "ai",
    label: { vi: "AI & Machine Learning", en: "AI & Machine Learning" },
    short: { vi: "AI/ML", en: "AI/ML" },
    colorName: "amber",
    ...v("ai"),
    icon: BrainCircuit,
  },
};

export const TRACK_IDS = Object.keys(TRACK_META) as ITTrackId[];

export const LEVEL_META: Record<CareerLevel, { vi: string; en: string; rank: number }> = {
  Intern: { vi: "Thực tập", en: "Intern", rank: 0 },
  Fresher: { vi: "Fresher", en: "Fresher", rank: 1 },
  Junior: { vi: "Junior", en: "Junior", rank: 2 },
  Middle: { vi: "Middle", en: "Middle", rank: 3 },
  Senior: { vi: "Senior", en: "Senior", rank: 4 },
};

export const LEVEL_IDS = Object.keys(LEVEL_META) as CareerLevel[];
