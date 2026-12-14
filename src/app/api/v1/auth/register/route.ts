import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, registerUser } from "@/core/auth/user-db";
import { IT_TRACKS } from "@/config/tracks";
import type { CareerLevel, ITTrackId } from "@/types";

export const runtime = "nodejs";

const LEVELS: CareerLevel[] = ["Intern", "Fresher", "Junior", "Middle", "Senior"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      name?: string;
      targetTrack?: ITTrackId;
      targetLevel?: CareerLevel;
      university?: string;
      skills?: string[];
    };

    const targetTrack = body.targetTrack && body.targetTrack in IT_TRACKS ? body.targetTrack : "software";
    const targetLevel = body.targetLevel && LEVELS.includes(body.targetLevel) ? body.targetLevel : "Junior";

    const result = registerUser({
      email: body.email ?? "",
      password: body.password ?? "",
      name: body.name ?? "",
      targetTrack,
      targetLevel,
      university: body.university,
      skills: Array.isArray(body.skills) ? body.skills.filter((s) => typeof s === "string").slice(0, 20) : undefined,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.error === "email_exists" ? 409 : 400 });
    }

    const res = NextResponse.json({ user: result.user, workspace: result.workspace }, { status: 201 });
    res.cookies.set(AUTH_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: new Date(result.expiresAt),
    });
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
