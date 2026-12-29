"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { camilaFaceUrl } from "@/components/character3d/camilaFace";
import { speechAnimationId, VOICE_DIR } from "@/components/character3d/camilaSpeech";
import { useCharacterLook } from "@/components/character3d/characterLook";
import { positionOfStep } from "@/components/python/sequence/sequence3d";
import type { AnswerResult } from "@/components/ui/RiveProgressBar";
import voiceFiles from "@/data/voiceFiles.json";

/**
 * The modules' voice lines, in `public/audios/Variable/<folder>/Audio/`, each with its face
 * weights beside the folder for the lip-sync (see `camilaFace.ts`). A module's layout says which
 * module it is (`VoiceScope`); the shell then asks `useLevelClips` what the screen says.
 * `src/data/voiceFiles.json` lists the clips there are: regenerate it when files are added.
 *
 * A file is named for its screen (`?step=`), then `-2`, `-3`… for a screen's later stages, then
 * `-options` (read after the question), `-right` or `-wrong`.
 */
type Folder = keyof typeof voiceFiles;

const FOLDERS = {
  commands: "CommandPanel",
  variable: "Variable",
  datatypes: "Datatypes",
  operators: "Operator",
  sequence: "Sequence",
  "sequence-3d": "Sequence",
} as const satisfies Record<string, Folder>;

export type VoiceModule = keyof typeof FOLDERS;

const Scope = createContext<{ module: VoiceModule; step: string } | null>(null);

export function VoiceScope({ module, children }: { module: VoiceModule; children: ReactNode }) {
  const step = useSearchParams().get("step");
  const value = useMemo(() => ({ module, step: step ?? (module.startsWith("sequence") ? "1" : "0") }), [module, step]);
  return <Scope.Provider value={value}>{children}</Scope.Provider>;
}

const url = (folder: Folder, name: string) => encodeURI(`${VOICE_DIR}${folder}/Audio/${name}.mp3`);

/** A clip of the Command module (`step9` → `step9_commandmodule`). */
export const commandClip = (name: string) => url("CommandPanel", `${name}_commandmodule`);

/** The clip's name without its stage and ending, for the screen at `?step=`. */
function baseName(module: VoiceModule, step: string) {
  switch (module) {
    case "variable":
      return `variable_step-${step}`;
    case "datatypes":
      return `datatypes_step-${step}`;
    case "operators":
      return `operators_step-${step}`;
    // The Sequence's files count the 3D flow's screens from 0; the 2D route's steps are looked up in it.
    case "sequence-3d":
      return `sq_${Number(step) - 1}`;
    case "sequence":
      return `sq_${positionOfStep(Number(step)) - 1}`;
    default:
      return `step${step}`;
  }
}

/** Command screens that have a clip for a right / wrong answer. */
const HAS_RIGHT = new Set([2, 3, 4, 5, 8, 11, 13, 16]);
const HAS_WRONG = new Set([3, 4, 5, 8, 11, 13, 16]);

const fileOf = (src: string) => decodeURIComponent(src.split("#")[0].split("/").pop() ?? "");

/**
 * The Command module's screens give their old clips (`moduleAudios`), which say which line it is:
 * a checked answer plays its right / wrong clip, otherwise the clip named for the step (screen 7's
 * lines are 7.1 and 7.2, the third has none; the "nice" panel of screen 2 is its right clip).
 */
function commandClips(step: number, voiceover: readonly string[] | undefined, answer: AnswerResult | null | undefined) {
  if (answer) {
    if (answer.correct && HAS_RIGHT.has(step)) return [commandClip(`step${step}_right`)];
    if (!answer.correct && HAS_WRONG.has(step)) return [commandClip(`step${step}_wrong`)];
  }
  if (!voiceover?.length) return voiceover;
  if (voiceover.every((src) => src.startsWith(VOICE_DIR))) return voiceover;
  const first = fileOf(voiceover[0]);
  if (step === 7) {
    if (first === "Move_the_cube_to_target.mp3") return [commandClip("step7.1"), commandClip("step7.2")];
    return voiceover;
  }
  if (step === 2 && first.startsWith("you_gave_an_instruction")) return [commandClip("step2_right")];
  return [commandClip(`step${step}`)];
}

/** The other modules: the screen's (and stage's) own file; the screen's `voiceover` where there is none. */
function moduleClips(module: VoiceModule, step: string, stage: number, voiceover: readonly string[] | undefined, answer: AnswerResult | null | undefined) {
  const folder = FOLDERS[module];
  const has = (name: string) => (voiceFiles[folder] as readonly string[]).includes(name);
  const base = baseName(module, step);
  const name = stage > 0 ? `${base}-${stage + 1}` : base;
  if (!has(name)) return voiceover;
  const suffix = module.startsWith("sequence") ? "_" : "-";
  if (answer) {
    const result = `${name}${suffix}${answer.correct ? "right" : "wrong"}`;
    return has(result) ? [url(folder, result)] : undefined;
  }
  return [name, `${name}-options`].filter(has).map((file) => url(folder, file));
}

/** The voice a screen plays: outside a module, `voiceover` as the screen gave it. `stage` counts a screen's stages from 0. */
export function useLevelClips(voiceover: readonly string[] | undefined, answer: AnswerResult | null | undefined, stage = 0): readonly string[] | undefined {
  const scope = useContext(Scope);
  const { character } = useCharacterLook();
  const picked = !scope
    ? voiceover
    : scope.module === "commands"
      ? commandClips(Number(scope.step), voiceover, answer)
      : moduleClips(scope.module, scope.step, stage, voiceover, answer);
  // Same clips, same array: the shell's memo and the voice hook don't restart on every render.
  const key = picked?.join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stable = useMemo(() => picked, [key]);

  // Warm the next screen's clip (low priority), and Camila's face for it, so both start at once on Continue.
  useEffect(() => {
    if (!scope || !/^\d+$/.test(scope.step)) return;
    const { module, step } = scope;
    const folder = FOLDERS[module];
    const next = baseName(module, String(Number(step) + 1));
    const name = module === "commands" ? `${next === "step7" ? "step7.1" : next}_commandmodule` : next;
    if (!(voiceFiles[folder] as readonly string[]).includes(name)) return;
    const clip = url(folder, name);
    const face = character === "camila" ? speechAnimationId(clip)?.slice("speech:".length) : undefined;
    for (const file of face ? [clip, camilaFaceUrl(face)] : [clip]) {
      fetch(file, { priority: "low" } as RequestInit).catch(() => {});
    }
  }, [scope, character]);

  return stable;
}
