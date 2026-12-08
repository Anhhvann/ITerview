import { InterviewRoomLoader } from "@/features/interview/InterviewRoomView";

export default async function InterviewRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InterviewRoomLoader id={id} />;
}
