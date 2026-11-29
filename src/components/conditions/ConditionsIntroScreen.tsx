"use client";

import { useRouter } from "next/navigation";
import { CharacterIntro } from "@/components/sequence/Intro3DScreen";
import { CONDITIONS_STEPS, conditionsNext, conditionsPrevious, STEP } from "./conditions";

/**
 * The module's first screen, "Let's Learn Conditions" (`?step=0`, before the PDF's screens 1-38, so their numbers, the progress bar's total
 * and the battery's count stay as they were): the chosen character stands in front of the pale circle, as on the other modules' title
 * screens, and Continue goes on.
 */
export function ConditionsIntroScreen() {
  const router = useRouter();
  return (
    <CharacterIntro
      step={STEP.intro}
      total={CONDITIONS_STEPS}
      onBack={() => router.push(conditionsPrevious(STEP.intro))}
      onContinue={() => router.push(conditionsNext(STEP.intro))}
      word="Conditions"
    />
  );
}
