import React, { Suspense } from "react";
import { InterviewStudioView } from "@/features/interview/InterviewStudioView";

export default function InterviewPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">
          Đang khởi tạo phòng phỏng vấn AI...
        </div>
      }
    >
      <InterviewStudioView />
    </Suspense>
  );
}
