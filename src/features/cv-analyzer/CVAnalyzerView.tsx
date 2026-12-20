"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, FileSearch, Loader2, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonList } from "@/components/common/skeleton-card";
import { LEVEL_IDS, LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/core/i18n";
import type { MessageKey } from "@/core/i18n/messages";
import { useAppStore } from "@/core/store/app-store";
import { cn } from "@/lib/utils";
import type { CareerLevel, ITTrackId } from "@/types";
import { useCvAnalyze, validateCvFile, type CvAnalyzeError } from "./hooks/use-cv-analyze";

function errorText(e: CvAnalyzeError, t: (k: MessageKey) => string): string {
  switch (e.code) {
    case "type":
      return t("cv.err.type");
    case "size":
      return t("cv.err.size");
    case "empty":
      return t("cv.err.empty");
    case "network":
      return t("cv.err.network");
    case "server":
      return e.detail ?? t("cv.err.title");
  }
}

function Steps({ step, elapsed }: { step: "check" | "analyze" | "save" | "idle"; elapsed: number }) {
  const { t } = useI18n();
  const order = ["check", "analyze", "save"] as const;
  const idx = order.indexOf(step as (typeof order)[number]);
  const labels: Record<(typeof order)[number], MessageKey> = {
    check: "cv.step.check",
    analyze: "cv.step.analyze",
    save: "cv.step.save",
  };
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <ol className="space-y-2">
        {order.map((k, i) => {
          const done = i < idx;
          const active = i === idx;
          return (
            <li key={k} className="flex items-center gap-2.5 text-[14px]">
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full border",
                  done && "border-[var(--success)] bg-[var(--success)] text-[var(--surface)]",
                  active && "border-[var(--accent)] text-[var(--accent)]",
                  !done && !active && "border-[var(--border-strong)] text-[var(--muted)]"
                )}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" /> : active ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : null}
              </span>
              <span className={cn(active ? "font-medium text-[var(--text)]" : "text-[var(--text-secondary)]")}>{t(labels[k])}</span>
              {active && k === "analyze" && <span className="ml-auto font-mono text-[12px] text-[var(--muted)]">{t("cv.step.elapsed", { s: elapsed })}</span>}
            </li>
          );
        })}
      </ol>
      <p className="text-[12px] text-[var(--muted)]">{t("cv.step.note")}</p>
    </div>
  );
}

function Step({ n, title, children, hint }: { n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-[var(--border)] py-6 first:border-t-0 first:pt-0 sm:grid-cols-[140px_minmax(0,1fr)]">
      <div>
        <p className="label-mono num">{n}</p>
        <h2 className="mt-1 text-[15px] font-semibold text-[var(--text)]">{title}</h2>
        {hint && <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function CVAnalyzerView() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const { profile, cvHistory, addCVAnalysis, deleteCVAnalysis, hydrated } = useAppStore();
  const { run, step, elapsed, error, setError, finish, busy } = useCvAnalyze();

  const [track, setTrack] = useState<ITTrackId>(profile.targetTrack);
  const [level, setLevel] = useState<CareerLevel>(profile.targetLevel);
  const [file, setFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState("");
  const [jdText, setJdText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [prefillName, setPrefillName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Follow the topbar track/level until the user picks something here.
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current) {
      setTrack(profile.targetTrack);
      setLevel(profile.targetLevel);
    }
  }, [profile.targetTrack, profile.targetLevel]);

  // "Re-score after editing": prefill from a previous analysis (?from=id).
  const fromId = params.get("from");
  useEffect(() => {
    if (!hydrated || !fromId) return;
    const prev = cvHistory.find((c) => c.id === fromId);
    if (prev) {
      setCvText(prev.rawText);
      setJdText(prev.jdText ?? "");
      setTrack(prev.targetTrack);
      setLevel(prev.targetLevel);
      setPrefillName(prev.fileName);
      touched.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, fromId]);

  const pick = (f: File | null) => {
    if (!f) return;
    const bad = validateCvFile(f);
    if (bad) {
      setFile(null);
      setError({ code: bad });
      return;
    }
    setError(null);
    setFile(f);
  };

  const submit = async () => {
    const result = await run({ file, cvText, jdText, track, level, fileName: file ? undefined : prefillName ?? undefined });
    if (result) {
      addCVAnalysis(result);
      finish();
      router.push(`/cv-analyzer/${result.id}`);
    }
  };

  const en = lang === "en";
  const criteria = en
    ? [["Layout & ATS", "Sections, contact details, consistent format"], ["Keywords", "Core technologies for the role, tied to projects"], ["Impact", "Results with numbers, not just duties"], ["Project depth", "Role, decisions, challenges, outcome"], ["Role / JD fit", "How well it matches the role or pasted JD"]]
    : [["Bố cục & ATS", "Đủ mục, có liên hệ, định dạng nhất quán"], ["Từ khóa", "Công nghệ cốt lõi của vị trí, gắn với dự án"], ["Tác động", "Kết quả có số liệu, không chỉ liệt kê việc"], ["Độ sâu dự án", "Vai trò, quyết định, thách thức, kết quả"], ["Độ khớp vị trí / JD", "Mức khớp với vị trí hoặc JD bạn dán"]];
  const scoreColor = (n: number) => (n >= 75 ? "var(--success)" : n >= 50 ? "var(--text)" : "var(--accent)");
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow={en ? "CV review · ATS" : "Chấm CV · chuẩn ATS"}
        title={t("cv.upload.title")}
        description={t("cv.upload.desc")}
      />

      <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div aria-label={t("cv.upload.title")}>
          {prefillName && (
            <p className="mb-6 border-l-2 border-[var(--accent)] pl-3 text-[13px] text-[var(--text-secondary)]">{t("cv.prefill")}</p>
          )}

          <Step n="01" title={en ? "Your CV" : "CV của bạn"} hint={t("cv.drop.hint")}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                pick(e.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                "rounded-[var(--r-md)] border border-dashed transition-colors duration-150",
                dragging ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border-strong)] hover:border-[var(--text-secondary)]"
              )}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={(e) => {
                  pick(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
                aria-label={t("cv.drop.title")}
              />
              {file ? (
                <div className="flex items-center gap-3 px-4 py-4">
                  <span className="flex h-10 w-8 shrink-0 items-end justify-center rounded-[3px] border border-[var(--border-strong)] bg-[var(--surface)] pb-1 font-mono text-[8px] uppercase text-[var(--accent)]">
                    {file.name.split(".").pop()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{file.name}</p>
                    <p className="num font-mono text-[12px] text-[var(--muted)]">{(file.size / 1024).toFixed(0)} KB</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setFile(null)} aria-label={t("cv.drop.remove")}>
                    <X strokeWidth={1.75} className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <button type="button" onClick={() => inputRef.current?.click()} className="flex w-full cursor-pointer items-center gap-4 px-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-md)] bg-[var(--surface-subtle)]">
                    <Upload strokeWidth={1.5} className="h-5 w-5 text-[var(--text-secondary)]" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-medium text-[var(--text)]">{t("cv.drop.title")}</span>
                    <span className="mt-0.5 block text-[12px] text-[var(--muted)]">{t("cv.drop.hint")}</span>
                  </span>
                </button>
              )}
            </div>
            <label htmlFor="cv-text" className="label-mono mt-5 block">
              {t("cv.paste.label")}
            </label>
            <Textarea id="cv-text" value={cvText} onChange={(e) => setCvText(e.target.value)} placeholder={t("cv.paste.placeholder")} className="mt-2 h-28 font-mono text-[13px]" disabled={busy || !!file} />
          </Step>

          <Step n="02" title={en ? "Target role" : "Vị trí ứng tuyển"} hint={en ? "Scored against this role's bar." : "Chấm theo chuẩn của vị trí và cấp độ này."}>
            <div className="flex flex-wrap gap-3">
              <Select
                value={track}
                onValueChange={(v) => {
                  touched.current = true;
                  setTrack(v as ITTrackId);
                }}
                disabled={busy}
              >
                <SelectTrigger aria-label={t("cv.track")} className="w-[220px] border-[var(--border-strong)] bg-[var(--surface)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRACK_IDS.map((id) => (
                    <SelectItem key={id} value={id}>
                      {TRACK_META[id].label[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={level}
                onValueChange={(v) => {
                  touched.current = true;
                  setLevel(v as CareerLevel);
                }}
                disabled={busy}
              >
                <SelectTrigger aria-label={t("cv.level")} className="w-[150px] border-[var(--border-strong)] bg-[var(--surface)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEVEL_IDS.map((id) => (
                    <SelectItem key={id} value={id}>
                      {LEVEL_META[id][lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Step>

          <Step n="03" title={t("cv.jd.label")} hint={en ? "Paste a job post to check keyword fit." : "Dán tin tuyển dụng để đối chiếu từ khóa."}>
            <Textarea id="jd-text" aria-label={t("cv.jd.label")} value={jdText} onChange={(e) => setJdText(e.target.value)} placeholder={t("cv.jd.placeholder")} className="h-24 text-[13px]" disabled={busy} />
          </Step>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
            <p className="flex max-w-md items-start gap-2 text-[12px] text-[var(--muted)]">
              <ShieldCheck strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t("cv.privacy")}
            </p>
            {!busy && (
              <Button onClick={submit} size="lg">
                <FileSearch strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                {t("cv.submit")}
              </Button>
            )}
          </div>

          {error && <ErrorState title={t("cv.err.title")} detail={errorText(error, t)} onRetry={error.code === "network" || error.code === "server" ? submit : undefined} className="mt-6 py-6" />}
          {busy && <div className="mt-6"><Steps step={step} elapsed={elapsed} /></div>}
        </div>

        <aside className="grid gap-10 md:grid-cols-2 xl:block xl:space-y-10">
          <section aria-labelledby="cv-criteria">
            <h2 id="cv-criteria" className="label-mono">{en ? "What gets scored" : "Chấm theo 5 tiêu chí"}</h2>
            <ol className="mt-3 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {criteria.map(([name, desc], i) => (
                <li key={name} className="flex gap-3 py-3">
                  <span className="num w-5 shrink-0 font-mono text-[12px] text-[var(--muted)]">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="text-[14px] font-medium text-[var(--text)]">{name}</p>
                    <p className="mt-0.5 text-[12px] text-[var(--muted)]">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="cv-hist">
            <h2 id="cv-hist" className="label-mono">{t("cv.history.title")}</h2>
            {!hydrated ? (
              <div className="mt-3"><SkeletonList rows={3} /></div>
            ) : cvHistory.length === 0 ? (
              <p className="mt-3 border-y border-[var(--border)] py-6 text-[13px] text-[var(--muted)]">{t("cv.history.empty.desc")}</p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--border)] border-y border-[var(--border)]">
                {cvHistory.map((c) => (
                  <li key={c.id} className="group flex items-center gap-3 py-3">
                    <Link href={`/cv-analyzer/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="font-display num w-11 shrink-0 text-[28px] leading-none" style={{ color: scoreColor(c.atsScore) }}>{c.atsScore}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium text-[var(--text)] group-hover:underline">{c.fileName}</span>
                        <span className="mt-0.5 block text-[12px] text-[var(--muted)]">
                          {TRACK_META[c.targetTrack].label[lang]} · {LEVEL_META[c.targetLevel][lang]} · {new Date(c.uploadedAt).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-GB")}
                        </span>
                      </span>
                    </Link>
                    <Button variant="ghost" size="icon" onClick={() => deleteCVAnalysis(c.id)} aria-label={t("cv.history.deleteLabel", { name: c.fileName })}>
                      <Trash2 strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
