"use client";

import { useRouter } from "next/navigation";
import { CharacterIntro } from "@/components/python/sequence/Intro3DScreen";
import { OPERATORS_STEPS, operatorsNext, operatorsPrevious, STEP } from "./operators";

/**
 * The module's first screen, "Let's Learn Operators" (`?step=0`, before the PDF's screens 1-40, so their numbers, the progress bar's total
 * and the battery's count stay as they were): the chosen character stands in front of the pale circle, as on the Variable, Command and Data
 * Types title screens, and Continue goes on. No tag on it.
 */
export function OperatorsIntroScreen() {
  const router = useRouter();
  return (
    <CharacterIntro
      step={STEP.intro}
      total={OPERATORS_STEPS}
      onBack={() => router.push(operatorsPrevious(STEP.intro))}
      onContinue={() => router.push(operatorsNext(STEP.intro))}
      word="Operators"
    />
  );
}
