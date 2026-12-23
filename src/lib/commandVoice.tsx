"use client";

import { createContext, useContext, type ReactNode } from "react";
import { CAMILA_VOICE_DIR } from "@/components/character3d/camilaSpeech";
import { useCharacterLook } from "@/components/character3d/characterLook";
import type { AnswerResult } from "@/components/ui/RiveProgressBar";

/**
 * The Command module (`/module/commands`) with Camila: her own voice clips
 * (`public/audios/step11_commandmodule.mp3/`) instead of the module's, and her body and
 * mouth clips for them (see `camilaSpeech.ts`). Every other character keeps the module's
 * clips and plays Talking.
 */
const InCommandModule = createContext(false);

export const CommandVoiceScope = ({ children }: { children: ReactNode }) => (
  <InCommandModule.Provider value>{children}</InCommandModule.Provider>
);

/** This is the Command module and Camila is the chosen character. */
export const useCamilaVoice = () => {
  const inModule = useContext(InCommandModule);
  const { character } = useCharacterLook();
  return inModule && character === "camila";
};

export const camilaClip = (name: string) => encodeURI(`${CAMILA_VOICE_DIR}${name}_commandmodule.mp3`);

/** Steps that have a clip for a right / wrong answer. */
const clip = camilaClip;

const HAS_RIGHT = new Set([2, 3, 4, 5, 8, 11, 13, 16]);
const HAS_WRONG = new Set([3, 4, 5, 8, 11, 13, 16]);

const fileOf = (src: string) => decodeURIComponent(src.split("#")[0].split("/").pop() ?? "");

/**
 * The voice a screen plays. For anyone but Camila (or outside the module): `voiceover` as the
 * screen gave it. For Camila: a checked answer plays its right / wrong clip; otherwise the
 * screen's clip is the one named for its step (screen 7's lines are 7.1 and 7.2, the third has
 * none; the "nice" panel of screen 2 is its right clip); clips already in her folder stay.
 */
export function useCommandVoice(
  step: number,
  voiceover: readonly string[] | undefined,
  answer: AnswerResult | null | undefined,
): readonly string[] | undefined {
  const camila = useCamilaVoice();
  if (!camila) return voiceover;
  if (answer) {
    if (answer.correct && HAS_RIGHT.has(step)) return [clip(`step${step}_right`)];
    if (!answer.correct && HAS_WRONG.has(step)) return [clip(`step${step}_wrong`)];
  }
  if (!voiceover?.length) return voiceover;
  if (voiceover.every((src) => src.startsWith(CAMILA_VOICE_DIR))) return voiceover;
  const first = fileOf(voiceover[0]);
  if (step === 7) {
    if (first === "Move_the_cube_to_target.mp3") return [clip("step7.1")];
    if (first.startsWith("the_target_aera")) return [clip("step7.2")];
    return undefined;
  }
  if (step === 2 && first.startsWith("you_gave_an_instruction")) return [clip("step2_right")];
  return [clip(`step${step}`)];
}
