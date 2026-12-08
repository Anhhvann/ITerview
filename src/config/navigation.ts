export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon:
    | "LayoutDashboard"
    | "Mic"
    | "FileSearch"
    | "Map"
    | "Code2"
    | "Bot"
    | "Settings";
  badge?: string;
}

export const PLATFORM_NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "Tổng quan",
    shortLabel: "Dashboard",
    icon: "LayoutDashboard",
  },
  {
    href: "/interview",
    label: "Phỏng vấn AI Voice",
    shortLabel: "AI Interview",
    icon: "Mic",
    badge: "Live",
  },
  {
    href: "/cv-analyzer",
    label: "Chấm điểm & Sửa CV",
    shortLabel: "CV ATS",
    icon: "FileSearch",
    badge: "ATS",
  },
  {
    href: "/roadmaps",
    label: "Lộ trình kiến thức IT",
    shortLabel: "Roadmaps",
    icon: "Map",
  },
  {
    href: "/practice",
    label: "Ngân hàng đề & Coding",
    shortLabel: "Practice",
    icon: "Code2",
  },
  {
    href: "/assistant",
    label: "Trợ lý Học tập AI",
    shortLabel: "AI Tutor",
    icon: "Bot",
  },
  {
    href: "/settings",
    label: "Hồ sơ & Cấu hình AI",
    shortLabel: "Settings",
    icon: "Settings",
  },
];
