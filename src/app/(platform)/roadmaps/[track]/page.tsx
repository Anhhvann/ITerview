import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RoadmapsView } from "@/features/roadmaps/RoadmapsView";
import { LEARNING_ROADMAPS } from "@/data/roadmaps";
import type { ITTrackId } from "@/types";

export default async function RoadmapTrackPage({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params;
  if (!LEARNING_ROADMAPS.some((r) => r.id === track)) notFound();
  return (
    <Suspense fallback={null}>
      <RoadmapsView initialTrack={track as ITTrackId} />
    </Suspense>
  );
}
