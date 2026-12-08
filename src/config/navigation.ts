import type { LucideIcon } from "lucide-react";
import {
  Bot,
  Clock,
  Code2,
  FileSearch,
  LayoutDashboard,
  ListChecks,
  Map,
  Mic,
  Settings,
} from "lucide-react";
import type { MessageKey } from "@/core/i18n/messages";

export interface NavItem {
  href: string;
  labelKey: MessageKey;
  icon: LucideIcon;
}

/** Main navigation. Existing route names are kept; do not rename. */
export const PLATFORM_NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/interview", labelKey: "nav.interview", icon: Mic },
  { href: "/cv-analyzer", labelKey: "nav.cv", icon: FileSearch },
  { href: "/roadmaps", labelKey: "nav.roadmaps", icon: Map },
  { href: "/questions", labelKey: "nav.questions", icon: ListChecks },
  { href: "/practice", labelKey: "nav.practice", icon: Code2 },
  { href: "/history", labelKey: "nav.history", icon: Clock },
  { href: "/settings", labelKey: "nav.settings", icon: Settings },
];

/** Low-priority group shown under Settings. */
export const SECONDARY_NAV: NavItem[] = [
  { href: "/assistant", labelKey: "nav.assistant", icon: Bot },
];
