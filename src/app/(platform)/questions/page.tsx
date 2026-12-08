import { Suspense } from "react";
import { QuestionsView } from "@/features/questions/QuestionsView";

export default function QuestionsPage() {
  return (
    <Suspense fallback={null}>
      <QuestionsView />
    </Suspense>
  );
}
