import { NextRequest, NextResponse } from "next/server";

// Each identifier refers to a specific representative occupation, not an entire track.
const occupations = new Map([
  ["software", "f2b15a0e-e65a-438a-affb-29b9d50b77d1"],
  ["frontend", "c40a2919-48a9-40ea-b506-1f34f693496d"],
  ["data", "d3edb8f8-3a06-47a0-8fb9-9b212c006aa2"],
  ["cyber", "0464b062-cea6-4164-b10d-956c61956ae7"],
  ["ai", "35553663-deab-4d9a-bf22-15c1625d28e8"],
]);

export async function GET(request: NextRequest) {
  const id = occupations.get(request.nextUrl.searchParams.get("track") ?? "");
  if (!id) return NextResponse.json({ error: "unsupported_track" }, { status: 404 });

  const uri = `http://data.europa.eu/esco/occupation/${id}`;
  const source = new URL("https://ec.europa.eu/esco/api/resource/occupation");
  source.search = new URLSearchParams({ uri, language: "en" }).toString();
  try {
    const response = await fetch(source, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error("ESCO unavailable");
    const data: { title?: unknown; _links?: { hasEssentialSkill?: unknown } } = await response.json();
    const links = data._links?.hasEssentialSkill;
    if (typeof data.title !== "string" || !Array.isArray(links)) throw new Error("Unexpected ESCO response");
    const skills = [...new Set(links.flatMap((link) => typeof link?.title === "string" ? [link.title] : []))];
    if (!skills.length) throw new Error("No ESCO skills");
    return NextResponse.json({ title: data.title, skills, source: source.href });
  } catch {
    return NextResponse.json({ error: "source_unavailable" }, { status: 503 });
  }
}
