import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, deleteSessionByToken } from "@/core/auth/user-db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE)?.value;
  if (token) deleteSessionByToken(token);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
