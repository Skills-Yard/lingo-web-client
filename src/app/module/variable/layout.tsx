import { CharacterLook } from "@/components/python/sequence/sequenceFlow";
import { VoiceScope } from "@/lib/levelVoice";
import { VariableCharacterGate } from "@/components/python/variable/VariableCharacterGate";

/** The Variable module's screens, with the chosen 3D character where Hex stood (a loading bar loads it before the first screen shows). */
export default function VariableLayout({ children }: { children: React.ReactNode }) {
  return (
    <VariableCharacterGate>
      <VoiceScope module="variable">
        <CharacterLook>{children}</CharacterLook>
      </VoiceScope>
    </VariableCharacterGate>
  );
}
