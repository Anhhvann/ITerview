import React, { Suspense } from "react";
import { RoadmapsView } from "@/features/roadmaps/RoadmapsView";

export default function RoadmapsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[var(--muted)]">
          Đang tải lộ trình kiến thức IT...
        </div>
      }
    >
      <RoadmapsView />
    </Suspense>
  );
}
