import { InterviewReportLoader } from "@/features/interview/InterviewReportLoader";

export default async function InterviewReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InterviewReportLoader id={id} />;
}
