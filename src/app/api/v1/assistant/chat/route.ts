import { NextRequest, NextResponse } from "next/server";
import { callLLM, pickModel } from "@/core/ai/llm-client";
import { buildAssistantSystemPrompt } from "@/core/ai/prompts";
import { IT_TRACKS } from "@/config/tracks";
import { QUESTION_BANK } from "@/data/questions";
import { AIConfig, CareerLevel, ITTrackId } from "@/types";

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

    // Smart domain-aware fallback
    const lower = message.toLowerCase();
    const matchedQ = QUESTION_BANK.find(
      (q) =>
        q.tags.some((t) => lower.includes(t.toLowerCase())) ||
        lower.includes(q.track)
    );
    const trackMeta = IT_TRACKS[track];

    let reply = "";
    if (matchedQ) {
      reply = `### Góc nhìn phỏng vấn (${trackMeta.shortName} - ${level})\n\n**Câu hỏi liên quan hay gặp:** ${matchedQ.question}\n\n**Cách trả lời ghi điểm:**\n${matchedQ.sampleAnswer}\n\n**Ý chính nhà tuyển dụng tìm kiếm:**\n${matchedQ.keyPoints.map((k) => `- ${k}`).join("\n")}\n\n💡 *Mẹo:* Khi trả lời, hãy gắn thêm một ví dụ từ dự án thật của bạn và nêu rõ đánh đổi (trade-off).`;
    } else {
      reply = `### Trợ lý Mentor ${trackMeta.shortName} (${level})\n\nVới chủ đề **"${message.slice(0, 80)}"**, để trả lời thuyết phục trong phỏng vấn IT bạn nên đi theo cấu trúc 4 bước:\n\n1. **Định nghĩa bản chất (What & Why):** Nêu vấn đề công nghệ này giải quyết trong 1–2 câu súc tích.\n2. **Cơ chế hoạt động (How):** Trình bày luồng dữ liệu hoặc kiến trúc cốt lõi (${trackMeta.hotKeywords.slice(0, 4).join(", ")}).\n3. **Trade-off & Edge Cases:** Phân tích ưu/nhược điểm và rủi ro khi scale lớn.\n4. **Kinh nghiệm thực tế:** Liên hệ với dự án trong CV của bạn kèm số liệu đo lường.\n\n*Gợi ý: Bạn có thể nhập Gemini API Key hoặc OpenAI API Key trong mục **Cài đặt** để mở khóa trả lời LLM chuyên sâu cho mọi đoạn code và câu hỏi mở!*`;
    }

    return NextResponse.json({ reply, engineUsed: "smart-fallback" });
  } catch (err) {
    console.error("Assistant chat error:", err);
    return NextResponse.json(
      { error: "Lỗi phản hồi từ Trợ lý AI." },
      { status: 500 }
    );
  }
}
