"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ITTrackId } from "@/types";

type Skills = { title: string; skills: string[]; source: string };

export function OccupationSkills({ track, lang }: { track: ITTrackId; lang: "vi" | "en" }) {
  const [data, setData] = useState<Skills>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const vi = lang === "vi";

  async function load() {
    setLoading(true);
    setError(false);
    try {
      const response = await fetch(`/api/v1/occupation-skills?track=${encodeURIComponent(track)}`);
      if (!response.ok) throw new Error("ESCO unavailable");
      setData(await response.json());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  if (track === "cloud") return null;

  return (
    <section className="surface-card space-y-3 p-5" aria-labelledby="occupation-skills-title">
      <h2 id="occupation-skills-title" className="text-base font-semibold">{vi ? "Kỹ năng tham khảo theo nghề" : "Occupation skills reference"}</h2>
      <p className="text-sm text-[var(--muted)]">
        {vi ? "Nguồn ESCO của Liên minh châu Âu · Khung kỹ năng nghề nghiệp" : "European Union ESCO · Occupation skills classification"}
      </p>
      {data ? (
        <>
          <p className="text-sm font-medium">{data.title}</p>
          <ul className="grid list-disc gap-1 pl-5 text-sm sm:grid-cols-2">
            {data.skills.slice(0, 8).map((skill) => <li key={skill}>{skill}</li>)}
          </ul>
          <a className="inline-block text-sm font-medium text-[var(--accent)] hover:underline" href={data.source} target="_blank" rel="noreferrer">
            {vi ? "Xem dữ liệu gốc" : "View source data"}
          </a>
        </>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? (vi ? "Đang tải…" : "Loading…") : (vi ? "Tải kỹ năng từ ESCO" : "Load skills from ESCO")}
        </Button>
      )}
      {error && <p role="status" className="text-sm text-[var(--muted)]">{vi ? "Chưa lấy được dữ liệu ESCO. Bạn có thể thử lại." : "ESCO is unavailable. You can retry."}</p>}
    </section>
  );
}
