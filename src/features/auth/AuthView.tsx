"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, Lock, Mail, Sparkles, User } from "lucide-react";
import { LEVEL_IDS, LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { BrandMark } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { cn } from "@/lib/utils";
import type { CareerLevel, ITTrackId } from "@/types";

const TRACK_SUGGESTED_SKILLS: Record<ITTrackId, string[]> = {
  software: ["TypeScript", "Node.js", "PostgreSQL", "Redis", "Docker"],
  frontend: ["React", "Next.js", "TypeScript", "CSS / Tailwind", "Web Vitals"],
  cyber: ["OWASP Top 10", "Network Security", "Linux", "Burp Suite", "IAM"],
  data: ["SQL", "Python", "Data Modeling", "dbt", "A/B Testing"],
  cloud: ["Docker", "Kubernetes", "Terraform", "AWS / GCP", "CI/CD"],
  ai: ["Python", "PyTorch", "LLM & RAG", "Vector DB", "ML Evaluation"],
};

export function AuthView() {
  const { lang } = useI18n();
  const vi = lang === "vi";
  const router = useRouter();
  const { setAuthenticatedUser } = useAppStore();

  const [tab, setTab] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [university, setUniversity] = useState("");
  const [targetTrack, setTargetTrack] = useState<ITTrackId>("software");
  const [targetLevel, setTargetLevel] = useState<CareerLevel>("Junior");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorText = (code: string) => {
    const map: Record<string, string> = vi
      ? {
          invalid_email: "Email chưa đúng định dạng.",
          weak_password: "Mật khẩu cần tối thiểu 6 ký tự.",
          invalid_name: "Vui lòng nhập họ tên (ít nhất 2 ký tự).",
          email_exists: "Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.",
          invalid_credentials: "Email hoặc mật khẩu chưa chính xác.",
        }
      : {
          invalid_email: "Please enter a valid email address.",
          weak_password: "Password must be at least 6 characters.",
          invalid_name: "Please enter your name (at least 2 characters).",
          email_exists: "This email is already registered. Please sign in.",
          invalid_credentials: "Incorrect email or password.",
        };
    return map[code] ?? (vi ? "Có lỗi xảy ra, vui lòng thử lại." : "Something went wrong. Please try again.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const endpoint = tab === "register" ? "/api/v1/auth/register" : "/api/v1/auth/login";
      const payload =
        tab === "register"
          ? {
              name,
              email,
              password,
              university,
              targetTrack,
              targetLevel,
              skills: TRACK_SUGGESTED_SKILLS[targetTrack],
            }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: { id: string; email: string; name: string };
        workspace?: Record<string, unknown> | null;
        error?: string;
      } | null;

      if (!res.ok || !data?.user) {
        setError(errorText(data?.error ?? "server_error"));
        return;
      }

      const ws = data.workspace as { profile?: { onboarding?: unknown } } | null | undefined;
      setAuthenticatedUser(data.user, data.workspace);
      if (tab === "register" || !ws?.profile?.onboarding) {
        router.push("/onboarding");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError(vi ? "Không kết nối được máy chủ." : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" />
            <span className="text-[16px] font-bold tracking-tight">IntervAI</span>
          </Link>
          <Button asChild variant="ghost" size="sm" className="rounded-full">
            <Link href="/dashboard">{vi ? "Tiếp tục chế độ Khách" : "Continue as Guest"}</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_500px] lg:py-16">
        {/* Left: Personalization Promise */}
        <div className="space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-[12.5px] font-semibold text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {vi ? "Trải nghiệm cá nhân hóa theo từng ứng viên" : "Personalized workspace per engineer"}
          </span>

          <h1 className="text-[32px] font-bold leading-tight tracking-tight sm:text-[42px]">
            {vi
              ? "Mỗi người một định hướng, một lộ trình phỏng vấn riêng"
              : "Your own track, your own roadmap, your own history"}
          </h1>

          <p className="max-w-lg text-[16px] leading-relaxed text-[var(--text-secondary)]">
            {vi
              ? "Đăng nhập để lưu tách biệt toàn bộ hồ sơ CV, lịch sử buổi phỏng vấn, ghi chú câu hỏi và lộ trình ôn tập riêng cho hướng IT và cấp độ của bạn."
              : "Sign in to isolate your CVs, mock interview history, personal notes, and a learning roadmap tailored to your exact role and seniority."}
          </p>

          <ul className="space-y-3 text-[14.5px]">
            {(vi
              ? [
                  "Lộ trình học & ngân hàng câu hỏi tự điều chỉnh theo hướng IT bạn chọn",
                  "Lưu lịch sử điểm số, bài code đã giải và các câu trả lời sai theo từng tài khoản",
                  "Chuyển đổi dễ dàng giữa nhiều tài khoản (ví dụ Frontend Intern & Cloud Senior)",
                ]
              : [
                  "Roadmap and question bank automatically tailored to your target IT track",
                  "Isolated score trends, solved challenges, and wrong-answer reviews per account",
                  "Switch cleanly between accounts without mixing CV or interview records",
                ]
            ).map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]">
                  <Check className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                </span>
                <span className="text-[var(--text)]">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Auth Card */}
        <section className="surface-card p-6 sm:p-7 shadow-[var(--shadow-lg)]">
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-full bg-[var(--surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError(null);
              }}
              className={cn(
                "rounded-full py-2 text-[13px] font-semibold transition-all cursor-pointer",
                tab === "register"
                  ? "bg-[var(--accent)] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text)]"
              )}
            >
              {vi ? "Tạo tài khoản riêng" : "Create Account"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError(null);
              }}
              className={cn(
                "rounded-full py-2 text-[13px] font-semibold transition-all cursor-pointer",
                tab === "login"
                  ? "bg-[var(--accent)] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text)]"
              )}
            >
              {vi ? "Đăng nhập" : "Sign In"}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "register" && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  {vi ? "Họ và tên" : "Full name"}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                  <Input
                    id="auth-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={vi ? "VD: Nguyễn Minh Khoa" : "e.g. Alex Nguyen"}
                    className="h-10 rounded-[12px] pl-9"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <Input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 rounded-[12px] pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                {vi ? "Mật khẩu" : "Password"}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <Input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={vi ? "Tối thiểu 6 ký tự" : "At least 6 characters"}
                  className="h-10 rounded-[12px] pl-9"
                />
              </div>
            </div>

            {tab === "register" && (
              <>
                <div>
                  <span className="mb-2 block text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                    {vi ? "Chọn hướng IT & lộ trình riêng của bạn" : "Pick your personal IT track"}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {TRACK_IDS.map((id) => {
                      const m = TRACK_META[id];
                      const Icon = m.icon;
                      const active = targetTrack === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setTargetTrack(id)}
                          className={cn(
                            "flex items-center gap-2 rounded-[12px] border px-3 py-2 text-left text-[12.5px] font-medium transition-all cursor-pointer",
                            active
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" style={{ color: active ? "var(--accent)" : m.solid }} />
                          <span className="truncate">{m.short[lang]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="auth-level" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      {vi ? "Cấp độ mục tiêu" : "Target level"}
                    </label>
                    <select
                      id="auth-level"
                      value={targetLevel}
                      onChange={(e) => setTargetLevel(e.target.value as CareerLevel)}
                      className="h-10 w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text)]"
                    >
                      {LEVEL_IDS.map((l) => (
                        <option key={l} value={l}>{LEVEL_META[l][lang]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="auth-org" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      {vi ? "Trường / Công ty" : "School / Company"}
                    </label>
                    <Input
                      id="auth-org"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder={vi ? "VD: Bách Khoa / FPT" : "Optional"}
                      className="h-10 rounded-[12px]"
                    />
                  </div>
                </div>
              </>
            )}

            {error && (
              <p role="alert" className="rounded-[10px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-[13px] text-[var(--danger)]">
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={busy}
              className="h-11 w-full rounded-full bg-[var(--accent)] text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(224,79,38,0.28)] hover:bg-[var(--accent-hover)]"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {tab === "register"
                ? vi ? "Tạo tài khoản & Mở lộ trình riêng" : "Create Account & Open My Roadmap"
                : vi ? "Đăng nhập vào không gian riêng" : "Sign In to My Workspace"}
              {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
