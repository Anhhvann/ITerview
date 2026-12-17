import { pickModel } from "@/core/ai/llm-client";
import { NextRequest, NextResponse } from "next/server";
import { extractTextFromUploadedFile } from "@/core/cv/parser";
import { analyzeCv } from "@/core/cv/pipeline";
import { AIConfig, AIProvider, CareerLevel, ITTrackId } from "@/types";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const pastedText = (formData.get("cvText") as string | null) || "";
    const jdText = (formData.get("jdText") as string | null) || "";
    const track = ((formData.get("track") as string) || "software") as ITTrackId;
    const level = ((formData.get("level") as string) || "Junior") as CareerLevel;
    const provider = ((formData.get("aiProvider") as string) || "auto") as AIProvider;
    const apiKey = (formData.get("aiApiKey") as string | null) || "";
    const baseUrl = (formData.get("aiBaseUrl") as string | null) || "";
    let taskModels: AIConfig["taskModels"];
    try { taskModels = JSON.parse((formData.get("aiTaskModels") as string | null) || "{}"); } catch { taskModels = undefined; }
    const model = pickModel({ model: (formData.get("aiModel") as string | null) || "", taskModels }, "cv") || "";

    let rawText = pastedText.trim();
    let fileName = "CV_Text_Input.txt";

    if (file && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "File CV vượt quá giới hạn 5MB." },
          { status: 400 }
        );
      }
      fileName = file.name;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      rawText = await extractTextFromUploadedFile(buffer, file.name);
    }

    if (!rawText || rawText.length < 25) {
      return NextResponse.json(
        {
          error:
            "Không trích xuất được đủ nội dung CV. Vui lòng tải file PDF/DOCX dạng văn bản hoặc dán nội dung CV trực tiếp.",
        },
        { status: 400 }
      );
    }

    const analysis = await analyzeCv({
      id: `cv_${Date.now()}`,
      fileName,
      rawText,
      jdText: jdText || undefined,
      track,
      level,
      ai: {
        provider,
        apiKey,
        baseUrl: baseUrl || undefined,
        model: model || undefined,
      },
    });

    return NextResponse.json(analysis);
  } catch (err) {
    console.error("CV analyze error:", err);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi phân tích CV. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
