import { CV_EN, CV_VI } from "./messages-cv";
import { IV_EN, IV_VI } from "./messages-interview";
import { HOME_EN, HOME_VI } from "./messages-home";

export type Lang = "vi" | "en";

/** All shell-level UI strings live here. Add new keys to both languages. */
const BASE = {
  vi: {
    "nav.dashboard": "Tổng quan",
    "nav.interview": "Phỏng vấn thử",
    "nav.cv": "Chấm CV",
    "nav.roadmaps": "Lộ trình",
    "nav.questions": "Ngân hàng câu hỏi",
    "nav.practice": "Trắc nghiệm & code",
    "nav.history": "Lịch sử",
    "nav.settings": "Cài đặt",
    "nav.assistant": "Trợ lý học tập",
    "shell.openMenu": "Mở menu",
    "shell.closeMenu": "Đóng menu",
    "shell.menuTitle": "Điều hướng",
    "shell.track": "Hướng IT",
    "shell.level": "Cấp độ",
    "shell.language": "Ngôn ngữ giao diện",
    "shell.newInterview": "Phỏng vấn mới",
    "shell.skipToContent": "Bỏ qua điều hướng",
    "shell.model": "Mô hình",
    "common.retry": "Thử lại",
    "common.loading": "Đang tải",
    "common.errorTitle": "Không tải được dữ liệu",
    "common.theme.light": "Chuyển sang giao diện sáng",
    "common.theme.dark": "Chuyển sang giao diện tối",
    "soon.title": "Trang này đang được xây dựng",
    "soon.body": "Chức năng sẽ có ở bước tiếp theo. Trong lúc chờ, bạn có thể làm một buổi phỏng vấn thử.",
    "soon.cta": "Phỏng vấn thử",
    "page.questions.title": "Ngân hàng câu hỏi",
    "page.questions.desc": "Duyệt, lọc và luyện từng câu hỏi theo hướng IT và cấp độ.",
    "page.history.title": "Lịch sử",
    "page.history.desc": "Xem lại các buổi phỏng vấn và lần chấm CV đã lưu trên máy bạn.",
  },
  en: {
    "nav.dashboard": "Overview",
    "nav.interview": "Mock interview",
    "nav.cv": "CV check",
    "nav.roadmaps": "Roadmaps",
    "nav.questions": "Question bank",
    "nav.practice": "Quizzes & code",
    "nav.history": "History",
    "nav.settings": "Settings",
    "nav.assistant": "Study assistant",
    "shell.openMenu": "Open menu",
    "shell.closeMenu": "Close menu",
    "shell.menuTitle": "Navigation",
    "shell.track": "IT track",
    "shell.level": "Level",
    "shell.language": "Interface language",
    "shell.newInterview": "New interview",
    "shell.skipToContent": "Skip navigation",
    "shell.model": "Model",
    "common.retry": "Retry",
    "common.loading": "Loading",
    "common.errorTitle": "Could not load data",
    "common.theme.light": "Switch to light theme",
    "common.theme.dark": "Switch to dark theme",
    "soon.title": "This page is under construction",
    "soon.body": "The feature arrives in the next step. Meanwhile, you can run a mock interview.",
    "soon.cta": "Mock interview",
    "page.questions.title": "Question bank",
    "page.questions.desc": "Browse, filter and practise questions by IT track and level.",
    "page.history.title": "History",
    "page.history.desc": "Review the interviews and CV checks stored on your device.",
  },
} as const;

export const MESSAGES = {
  vi: { ...BASE.vi, ...HOME_VI, ...CV_VI, ...IV_VI },
  en: { ...BASE.en, ...HOME_EN, ...CV_EN, ...IV_EN },
};

export type MessageKey = keyof (typeof MESSAGES)["vi"];
export type MessageVars = Record<string, string | number>;
