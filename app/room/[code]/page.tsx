import type { Metadata } from "next";
import { RoomView } from "@/components/RoomView";

export const metadata: Metadata = { title: "Room", robots: { index: false } };

export default async function RoomCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <RoomView code={code.toUpperCase()} />;
}
