import { NextRequest, NextResponse } from "next/server";
import { getCurrentAuthUser, getUserWorkspace, saveUserWorkspace } from "@/core/auth/user-db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentAuthUser();
  if (!user) return NextResponse.json({ user: null, workspace: null });
  const workspace = getUserWorkspace(user.id);
  return NextResponse.json({ user, workspace });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentAuthUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = (await req.json()) as { workspace?: Record<string, unknown> };
    if (!body?.workspace || typeof body.workspace !== "object") {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    saveUserWorkspace(user.id, body.workspace);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Workspace sync error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
