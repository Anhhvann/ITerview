import { CVReportView } from "@/features/cv-analyzer/CVReportView";

export default async function CVReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CVReportView id={id} />;
}
