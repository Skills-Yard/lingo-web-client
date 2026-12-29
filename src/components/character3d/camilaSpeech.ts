import { useLevelVoice } from "@/components/lesson/utils/LevelVoice";
import { useCharacterLook } from "./characterLook";
export const VOICE_DIR = "/audios/Variable/";

export const speechAnimationId = (src: string | undefined): string | undefined => {
  const match = src && /^\/audios\/Variable\/(\w+)\/Audio\/([^#]+)\.mp3/.exec(src);
  return match ? `speech:${match[1]}/${decodeURIComponent(match[2])}` : undefined;
};

export function useSpeechPose(talking: boolean) {
  const { speaking, src } = useLevelVoice();
  const { character } = useCharacterLook();
  const speech = speaking && character === "camila" ? speechAnimationId(src) : undefined;
  return { animationId: speech ?? (talking ? "talking" : "idle-b"), lipSync: talking };
}
