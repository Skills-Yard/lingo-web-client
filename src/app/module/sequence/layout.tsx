import { VoiceScope } from "@/lib/levelVoice";

/** The Sequence module's voice lines. */
export default function SequenceLayout({ children }: { children: React.ReactNode }) {
  return <VoiceScope module="sequence">{children}</VoiceScope>;
}
