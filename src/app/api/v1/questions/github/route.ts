import { NextResponse } from "next/server";
import { fetchGitHubQuestions } from "@/core/questions/github-sync";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET() {
  try {
    const result = await fetchGitHubQuestions();
    if (result.questions.length === 0) {
      return NextResponse.json({ error: "github_unavailable", ...result }, { status: 502 });
    }
    return NextResponse.json({
      syncedAt: new Date().toISOString(),
      ...result,
    });
  } catch (err) {
    console.error("GitHub sync error:", err);
    return NextResponse.json({ error: "sync_failed" }, { status: 500 });
  }
}
