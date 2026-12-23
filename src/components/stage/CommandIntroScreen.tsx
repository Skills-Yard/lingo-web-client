"use client";

import { useRouter } from "next/navigation";
import { CharacterIntro } from "@/components/python/sequence/Intro3DScreen";
import { camilaClip, useCamilaVoice } from "@/lib/commandVoice";
import { MODULE_STEPS } from "@/lib/moduleFlow";
import { commandsStepHref } from "./utils/stage";

/**
 * `/module/commands?step=0` — "Let's Learn Commands": the module's title screen, in front of the pale circle the chosen 3D character
 * stands in. The design's tilted terminal tag is not on it (it sat over the character's hair; taken out on request, as the Sequence
 * intro's code window was). It is step 0 on purpose (as the Variable module's): the screens after it keep their numbers, the progress
 * bar starts empty and the battery still spends from screen 1.
 */
export function CommandIntroScreen() {
  const router = useRouter();
  // Camila says the title screen's line; the module has no voice here for the other characters.
  const camila = useCamilaVoice();
  return (
    <CharacterIntro
      voiceover={camila ? [camilaClip("step0")] : undefined}
      step={0}
      total={MODULE_STEPS}
      onBack={() => router.push("/level")}
      onContinue={() => router.push(commandsStepHref(1))}
      word="Commands"
    />
  );
}
