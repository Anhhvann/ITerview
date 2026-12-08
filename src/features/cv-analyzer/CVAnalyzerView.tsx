"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, FileSearch, Loader2, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonList } from "@/components/common/skeleton-card";
import { LevelBadge, TrackBadge } from "@/components/common/track-badge";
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

  return (
    <div className="space-y-6">
      <PageHeader title={t("cv.upload.title")} description={t("cv.upload.desc")} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="surface-card space-y-4 p-5 lg:col-span-7" aria-label={t("cv.upload.title")}>
          {prefillName && (
            <p className="rounded-[var(--r-sm)] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-[13px] text-[var(--text)]">{t("cv.prefill")}</p>
          )}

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
              "rounded-[var(--r-md)] border border-dashed p-6 text-center transition-colors duration-150",
              dragging ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border-strong)] bg-[var(--surface-subtle)]"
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
              <div className="flex items-center justify-center gap-3">
                <FileSearch strokeWidth={1.75} className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                <span className="font-medium">{file.name}</span>
                <span className="font-mono text-[12px] text-[var(--muted)]">{(file.size / 1024).toFixed(0)} KB</span>
                <Button variant="ghost" size="icon" onClick={() => setFile(null)} aria-label={t("cv.drop.remove")}>
                  <X strokeWidth={1.75} className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <button type="button" onClick={() => inputRef.current?.click()} className="w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
                <Upload strokeWidth={1.5} className="mx-auto h-7 w-7 text-[var(--muted)]" aria-hidden="true" />
                <span className="mt-2 block text-[15px] font-medium">{t("cv.drop.title")}</span>
                <span className="mt-1 block text-[12px] text-[var(--muted)]">{t("cv.drop.hint")}</span>
              </button>
            )}
          </div>

          <div>
            <label htmlFor="cv-text" className="mb-1.5 block text-[13px] font-medium">
              {t("cv.paste.label")}
            </label>
            <Textarea id="cv-text" value={cvText} onChange={(e) => setCvText(e.target.value)} placeholder={t("cv.paste.placeholder")} className="h-40 font-mono text-[13px]" disabled={busy || !!file} />
          </div>

          <div>
            <label htmlFor="jd-text" className="mb-1.5 block text-[13px] font-medium">
              {t("cv.jd.label")}
            </label>
            <Textarea id="jd-text" value={jdText} onChange={(e) => setJdText(e.target.value)} placeholder={t("cv.jd.placeholder")} className="h-28 text-[13px]" disabled={busy} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span aria-hidden="true" className="mb-1.5 block text-[13px] font-medium">
                {t("cv.track")}
              </span>
              <Select
                value={track}
                onValueChange={(v) => {
                  touched.current = true;
                  setTrack(v as ITTrackId);
                }}
                disabled={busy}
              >
                <SelectTrigger aria-label={t("cv.track")} className="w-full border-[var(--border-strong)] bg-[var(--surface)]">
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
            </div>
            <div>
              <span aria-hidden="true" className="mb-1.5 block text-[13px] font-medium">
                {t("cv.level")}
              </span>
              <Select
                value={level}
                onValueChange={(v) => {
                  touched.current = true;
                  setLevel(v as CareerLevel);
                }}
                disabled={busy}
              >
                <SelectTrigger aria-label={t("cv.level")} className="w-full border-[var(--border-strong)] bg-[var(--surface)]">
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
          </div>

          {error && <ErrorState title={t("cv.err.title")} detail={errorText(error, t)} onRetry={error.code === "network" || error.code === "server" ? submit : undefined} className="py-6" />}

          {busy ? (
            <Steps step={step} elapsed={elapsed} />
          ) : (
            <Button onClick={submit} size="lg" className="w-full sm:w-auto">
              <FileSearch strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              {t("cv.submit")}
            </Button>
          )}

          <p className="flex items-start gap-2 text-[12px] text-[var(--muted)]">
            <ShieldCheck strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t("cv.privacy")}
          </p>
        </section>

        <section className="lg:col-span-5" aria-labelledby="cv-hist">
          <h2 id="cv-hist" className="mb-3 text-[15px] font-semibold">
            {t("cv.history.title")}
          </h2>
          {!hydrated ? (
            <SkeletonList rows={3} />
          ) : cvHistory.length === 0 ? (
            <EmptyState icon={FileSearch} title={t("cv.history.empty.title")} description={t("cv.history.empty.desc")} />
          ) : (
            <ul className="surface-card divide-y divide-[var(--border)]">
              {cvHistory.map((c) => (
                <li key={c.id} className="flex items-center gap-3 p-3">
                  <span className="font-mono text-[20px] font-semibold">{c.atsScore}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{c.fileName}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--muted)]">
                      <TrackBadge track={c.targetTrack} lang={lang} />
                      <LevelBadge level={c.targetLevel} lang={lang} />
                      {new Date(c.uploadedAt).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-GB")}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/cv-analyzer/${c.id}`}>{t("cv.history.open")}</Link>
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => deleteCVAnalysis(c.id)} aria-label={t("cv.history.deleteLabel", { name: c.fileName })}>
                    <Trash2 strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
