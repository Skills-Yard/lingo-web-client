import { Sequence3dAssetsGate } from "@/components/python/sequence/Sequence3dAssetsGate";
import { Sequence3dFlow } from "@/components/python/sequence/sequenceFlow";
import { VoiceScope } from "@/lib/levelVoice";

/** The 3D copies of the Sequence screens: a loading bar loads all they use before the first of them shows. */
export default function Sequence3dLayout({ children }: { children: React.ReactNode }) {
  return (
    <Sequence3dAssetsGate>
      <VoiceScope module="sequence-3d">
        <Sequence3dFlow>{children}</Sequence3dFlow>
      </VoiceScope>
    </Sequence3dAssetsGate>
  );
}
