import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, loginUser } from "@/core/auth/user-db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const result = loginUser(body.email ?? "", body.password ?? "");

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const res = NextResponse.json({ user: result.user, workspace: result.workspace });
    res.cookies.set(AUTH_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: new Date(result.expiresAt),
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
