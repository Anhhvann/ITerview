import { NextRequest, NextResponse } from "next/server";
import { callLLM, pickModel } from "@/core/ai/llm-client";
import { buildAssistantSystemPrompt } from "@/core/ai/prompts";
import { IT_TRACKS } from "@/config/tracks";
import { QUESTION_BANK } from "@/data/questions";
import { AIConfig, CareerLevel, ITTrackId } from "@/types";

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      message: string;
      history?: { role: "user" | "assistant"; content: string }[];
      track: ITTrackId;
      level: CareerLevel;
      aiConfig?: AIConfig;
    };

    const { message, history = [], track, level, aiConfig } = body;

    const llmResult = await callLLM({
      systemPrompt: buildAssistantSystemPrompt(track, level),
      userPrompt: `${history
        .slice(-6)
        .map((m) => `${m.role === "user" ? "User" : "Tutor"}: ${m.content}`)
        .join("\n")}\nUser: ${message}`,
      provider: aiConfig?.provider,
      apiKey: aiConfig?.apiKey,
      baseUrl: aiConfig?.baseUrl,
      model: pickModel(aiConfig, "assistant"),
      temperature: 0.5,
    });

    if (llmResult) {
      return NextResponse.json({
        reply: llmResult.text,
        engineUsed: llmResult.engineUsed,
      });
    }

    // No model answered: say so plainly and, when possible, point to a related bank question.
    const lower = message.toLowerCase();
    const matchedQ = QUESTION_BANK.find(
      (q) => q.track === track && q.tags.some((t) => t.length > 2 && lower.includes(t.toLowerCase()))
    );
    const trackMeta = IT_TRACKS[track];
    const reply = matchedQ
      ? `Hiện chưa gọi được mô hình AI nên mình chưa trả lời riêng câu này được.\n\nTrong ngân hàng ${trackMeta.shortName} có một câu gần chủ đề bạn hỏi:\n\n**${matchedQ.question}**\n\n${matchedQ.sampleAnswer}\n\nÝ chính:\n${matchedQ.keyPoints.map((k) => `- ${k}`).join("\n")}`
      : "Hiện chưa gọi được mô hình AI nên mình chưa trả lời được. Bạn thử gửi lại sau ít phút, hoặc vào Cài đặt bấm \"Kiểm tra kết nối AI\" để xem lỗi.";
    return NextResponse.json({ reply, engineUsed: "unavailable" });
  } catch (err) {
    console.error("Assistant chat error:", err);
    return NextResponse.json(
      { error: "Lỗi phản hồi từ Trợ lý AI." },
      { status: 500 }
    );
  }
}
