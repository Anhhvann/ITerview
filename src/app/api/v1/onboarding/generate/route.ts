import { NextRequest, NextResponse } from "next/server";
import { callLLMJson, pickModel } from "@/core/ai/llm-client";
import { IT_TRACKS } from "@/config/tracks";
import type { AIConfig, CareerLevel, ITTrackId } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const LEVELS: CareerLevel[] = ["Intern", "Fresher", "Junior", "Middle", "Senior"];
const GOALS = ["internship", "first_job", "switch_role", "level_up"] as const;

interface Blueprint {
  summary: string;
  weeklyFocus: string[];
}

function buildFallbackBlueprint(input: {
  name: string;
  trackName: string;
  level: CareerLevel;
  goal: string;
  timelineWeeks: number;
  dailyMinutes: number;
  weakAreas: string[];
  skills: string[];
}): Blueprint {
  const goalLabels: Record<string, string> = {
    internship: "chinh phục kỳ thực tập",
    first_job: "đạt offer đầu tiên",
    switch_role: "chuyển hướng chuyên môn",
    level_up: "thăng cấp vị trí",
  };
  const focus = input.weakAreas.length > 0 ? input.weakAreas.join(", ") : "kiến thức cốt lõi và phản xạ phỏng vấn";
  const skillText = input.skills.slice(0, 4).join(", ") || input.trackName;
  return {
    summary: `Kế hoạch ${input.timelineWeeks} tuần (${input.dailyMinutes} phút/ngày) được thiết kế riêng cho ${input.name} hướng ${input.trackName} (${input.level}) nhằm ${goalLabels[input.goal] ?? "nâng cao năng lực phỏng vấn"}, tập trung củng cố ${focus} dựa trên nền tảng ${skillText}.`,
    weeklyFocus: [
      `Tuần 1: Rà soát lại nền tảng ${skillText} và hoàn thành bài test chẩn đoán ${input.trackName}.`,
      `Chuyên sâu điểm yếu: Dành ${Math.max(15, Math.round(input.dailyMinutes * 0.6))} phút/ngày luyện các câu về ${input.weakAreas[0] || "kỹ thuật chuyên sâu"} trong Ngân hàng câu hỏi.`,
      `Thực chiến phỏng vấn: Chạy tối thiểu 2 buổi phỏng vấn thử chế độ Luyện tập để AI bắt lỗi diễn đạt & cấu trúc STAR.`,
      `Tổng ôn & Chấm CV: Chuẩn hóa số liệu định lượng trong CV khớp JD và giải các bài Coding mức ${input.level === "Intern" || input.level === "Fresher" ? "Easy" : "Easy/Medium"}.`,
    ],
  };
}

function sanitizeBlueprint(raw: unknown): Blueprint | null {
  const o = raw as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return null;
  const summary = typeof o.summary === "string" ? o.summary.trim().slice(0, 500) : "";
  const weeklyFocus = Array.isArray(o.weeklyFocus)
    ? o.weeklyFocus
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.trim().slice(0, 220))
        .filter(Boolean)
        .slice(0, 5)
    : [];
  if (summary.length < 30 || weeklyFocus.length < 3) return null;
  return { summary, weeklyFocus };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      targetTrack: ITTrackId;
      targetLevel: CareerLevel;
      goal?: string;
      timelineWeeks?: number;
      dailyMinutes?: number;
      weakAreas?: string[];
      skills?: string[];
      focusNote?: string;
      aiConfig?: AIConfig;
    };

    if (!(body.targetTrack in IT_TRACKS) || !LEVELS.includes(body.targetLevel)) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const trackMeta = IT_TRACKS[body.targetTrack];
    const name = (body.name ?? "Ứng viên").trim().slice(0, 60) || "Ứng viên";
    const goal = GOALS.includes((body.goal ?? "first_job") as (typeof GOALS)[number]) ? body.goal! : "first_job";
    const timelineWeeks = [2, 4, 8, 12].includes(Number(body.timelineWeeks)) ? Number(body.timelineWeeks) : 4;
    const dailyMinutes = [15, 30, 60].includes(Number(body.dailyMinutes)) ? Number(body.dailyMinutes) : 30;
    const weakAreas = Array.isArray(body.weakAreas)
      ? body.weakAreas.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 6)
      : [];
    const skills = Array.isArray(body.skills)
      ? body.skills.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 40)).filter(Boolean).slice(0, 12)
      : [];
    const focusNote = typeof body.focusNote === "string" ? body.focusNote.trim().slice(0, 300) : "";

    const ai = body.aiConfig ?? ({} as Partial<AIConfig>);

    const systemPrompt = `Bạn là một kỹ sư IT nhiều năm phỏng vấn ứng viên. Đọc kết quả khảo sát và viết kế hoạch ôn phỏng vấn bằng tiếng Việt cho đúng người này.
Trả về DUY NHẤT JSON:
{
  "summary": "đoạn tóm tắt chiến lược 2-3 câu xưng hô trực tiếp với ứng viên theo tên, sát hướng IT, cấp độ và quỹ thời gian",
  "weeklyFocus": ["4 đầu việc cụ thể, ngắn gọn theo từng giai đoạn trong lộ trình"]
}
Giọng văn: như một người hướng dẫn nói chuyện thẳng thắn, câu ngắn, cụ thể. Không dùng emoji, không dùng từ sáo rỗng ("toàn diện", "tối ưu hóa", "nâng tầm", "bứt phá", "chinh phục"), không hứa kết quả, không bịa số liệu. Mỗi đầu việc nêu rõ làm gì và trong bao lâu, ví dụ "Tuần 1-2: ôn index và transaction trong PostgreSQL, mỗi ngày làm 3 câu trong ngân hàng".`;

    const userPrompt = `Tên: ${name}
Hướng IT: ${trackMeta.name}
Cấp độ: ${body.targetLevel}
Mục tiêu: ${goal}
Thời gian chuẩn bị: ${timelineWeeks} tuần, ${dailyMinutes} phút/ngày
Điểm yếu muốn cải thiện: ${weakAreas.join(", ") || "Chưa chọn"}
Kỹ năng hiện có: ${skills.join(", ") || "Chưa khai báo"}
Ghi chú thêm: ${focusNote || "Không có"}`;

    const out = await callLLMJson<Blueprint>(
      {
        systemPrompt,
        userPrompt,
        provider: ai.provider,
        apiKey: ai.apiKey,
        baseUrl: ai.baseUrl,
        model: pickModel(ai, "generate"),
        temperature: 0.5,
        timeoutMs: 30_000,
      },
      sanitizeBlueprint
    );

    if (out.ok) {
      return NextResponse.json({ plan: out.data, engineUsed: out.engineUsed });
    }

    // Intelligent profile-based fallback when AI provider is offline/unconfigured
    const fallback = buildFallbackBlueprint({
      name,
      trackName: trackMeta.name,
      level: body.targetLevel,
      goal,
      timelineWeeks,
      dailyMinutes,
      weakAreas,
      skills,
    });
    return NextResponse.json({ plan: fallback, engineUsed: "profile-blueprint" });
  } catch (err) {
    console.error("Onboarding generate error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
