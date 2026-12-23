import { useLevelVoice } from "@/components/lesson/utils/LevelVoice";
import { useCharacterLook } from "./characterLook";

/**
 * Camila's file (`Camila_full_v7.glb`) has one clip per voice line of the Command module,
 * body and mouth together, as long as its mp3 in `public/audios/step11_commandmodule.mp3/`:
 * `Speech_<mp3 name>` ("." of the name written "_": `step7.1_…` is `Speech_step7_1_…`).
 */
export const CAMILA_VOICE_DIR = "/audios/step11_commandmodule.mp3/";

/** The clips' names after `Speech_`, as they are in the file. */
export const CAMILA_SPEECH_CLIPS = [
  "Oops_female",
  "are_female",
  "retry",
  "uh_oh_female",
  ...[0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((n) => `step${n}_commandmodule`),
  "step7_1_commandmodule",
  "step7_2_commandmodule",
  ...[2, 3, 4, 5, 8, 11, 13, 16].map((n) => `step${n}_right_commandmodule`),
  ...[3, 4, 5, 8, 11, 13, 16].map((n) => `step${n}_wrong_commandmodule`),
] as const;

/** The mp3's name without its folder, its `#…` part or `.mp3`, with "." written "_". */
const clipName = (src: string) =>
  decodeURIComponent(src.split("#")[0].split("/").pop() ?? "")
    .replace(/\.mp3$/, "")
    .replace(/\./g, "_");

/** The animation id for a voice clip of Camila's folder, or undefined for any other file. */
export const speechAnimationId = (src: string | undefined): string | undefined =>
  src && src.startsWith(CAMILA_VOICE_DIR) ? `speech:${clipName(src)}` : undefined;

/**
 * What a character box does: while a Camila voice clip plays, the clip made for it;
 * otherwise Talking while `talking`, else Idle.
 */
export function useSpeechPose(talking: boolean) {
  const { speaking, src } = useLevelVoice();
  const { character } = useCharacterLook();
  const speech = speaking && character === "camila" ? speechAnimationId(src) : undefined;
  return { animationId: speech ?? (talking ? "talking" : "idle-b"), lipSync: talking };
}
