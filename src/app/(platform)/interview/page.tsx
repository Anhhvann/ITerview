import { Suspense } from "react";
import { InterviewSetupView } from "@/features/interview/InterviewSetupView";

export default function InterviewPage() {
  return (
    <Suspense fallback={null}>
      <InterviewSetupView />
    </Suspense>
  );
}
