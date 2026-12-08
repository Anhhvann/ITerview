import { Suspense } from "react";
import { CVAnalyzerView } from "@/features/cv-analyzer/CVAnalyzerView";

export default function CVAnalyzerPage() {
  // useSearchParams (for ?from=id) needs a Suspense boundary during static rendering.
  return (
    <Suspense fallback={null}>
      <CVAnalyzerView />
    </Suspense>
  );
}
