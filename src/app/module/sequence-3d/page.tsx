import { notFound } from "next/navigation";
import { ArrangeScreen } from "@/components/python/sequence/ArrangeScreen";
import { Compare3DScreen } from "@/components/python/sequence/Compare3DScreen";
import { DressArrangeScreen } from "@/components/python/sequence/DressArrangeScreen";
import { FixScreen } from "@/components/python/sequence/FixScreen";
import { HexIntroScreen } from "@/components/python/sequence/HexIntroScreen";
import { HexOrderScreen } from "@/components/python/sequence/HexOrderScreen";
import { Intro3DScreen } from "@/components/python/sequence/Intro3DScreen";
import { Meet3DScreen } from "@/components/python/sequence/Meet3DScreen";
import { OneCommandScreen } from "@/components/python/sequence/OneCommandScreen";
import { PlanScreen } from "@/components/python/sequence/PlanScreen";
import { PredictFollowUpScreen } from "@/components/python/sequence/PredictFollowUpScreen";
import { PredictScreen } from "@/components/python/sequence/PredictScreen";
import { PutOnScreen } from "@/components/python/sequence/PutOnScreen";
import { RecapScreen } from "@/components/python/sequence/RecapScreen";
import { RevealCardScreen } from "@/components/python/sequence/RevealCardScreen";
import { SequenceCompleteScreen } from "@/components/python/sequence/SequenceCompleteScreen";
import { SequenceQuiz3DScreen } from "@/components/python/sequence/SequenceQuiz3DScreen";
import { SequenceQuizScreen } from "@/components/python/sequence/SequenceQuizScreen";
import { Story3DScreen } from "@/components/python/sequence/Story3DScreen";
import { Tea3DScreen } from "@/components/python/sequence/Tea3DScreen";
import {
  FIRST_COMMAND,
  PUT_ON_FIRST,
  WHAT_DID_YOU_DO,
} from "@/components/python/sequence/sequence";
import { COMPARE_3D, FLOW_3D, positionOf, REFLECT_DECIDE_3D, REFLECT_ORDER_3D, WHAT_WILL_HAPPEN } from "@/components/python/sequence/sequence3d";
import { SEQUENCE_3D_AUDIO, SEQUENCE_AUDIO } from "@/lib/moduleAudio";

/** The frame at place `step` of the 3D flow (see `FLOW_3D`), or "Lesson complete!" for `step=complete`. */
function sequence3dScreen(step: string) {
  if (step === "complete") return <SequenceCompleteScreen key="complete" />;
  switch (FLOW_3D[Number(step) - 1]?.id) {
    case "intro":
      return <Intro3DScreen key="intro" />;
    case "aarav":
      return (
        <Story3DScreen
          key="aarav"
          position={positionOf("aarav")}
          title={[[{ text: "Aarav", teal: true }, { text: " is going out today!" }]]}
          titleSize={26}
          dress="bare"
        />
      );
    case "putOnFirst":
      return <SequenceQuiz3DScreen key="put-on-first" quiz={PUT_ON_FIRST} audio={SEQUENCE_3D_AUDIO.screen1} position={positionOf("putOnFirst")} look="tray" />;
    case "socks":
      return <PutOnScreen key="put-on-socks" stage="socks" />;
    case "shoes":
      return <PutOnScreen key="put-on-shoes" stage="shoes" />;
    case "ready":
      return <PutOnScreen key="put-on-ready" stage="ready" />;
    case "whatDid":
      // Place 7 keeps its bubble (the line of the original screen) beside the character's face.
      return <SequenceQuizScreen key="what-did" quiz={WHAT_DID_YOU_DO} withBubble />;
    case "compare":
      return <Compare3DScreen key="compare" quiz={COMPARE_3D} position={positionOf("compare")} />;
    case "shoesFirst":
      return (
        <Story3DScreen
          key="shoes-first"
          position={positionOf("shoesFirst")}
          title={[[{ text: "What if " }, { text: "shoes", teal: true }, { text: " go first?" }]]}
          titleSize={26}
          dress="shoesOnly"
          // Hex's clips of the original screen: the title, then the line the bubble used to show.
          voiceover={SEQUENCE_AUDIO.socksFirst}
        />
      );
    case "whatWillHappen":
      return <SequenceQuiz3DScreen key="what-will-happen" quiz={WHAT_WILL_HAPPEN} audio={SEQUENCE_3D_AUDIO.screen7} position={positionOf("whatWillHappen")} look="tray" />;
    case "firstCommand":
      return <SequenceQuizScreen key="first-command" quiz={FIRST_COMMAND} />;
    case "arrange":
      return <ArrangeScreen key="arrange" />;
    case "meet":
      return <Meet3DScreen key="meet" position={positionOf("meet")} />;
    case "reveal":
      return <RevealCardScreen key="reveal" />;
    case "dress":
      return <DressArrangeScreen key="dress" />;
    case "hexIntro":
      return <HexIntroScreen key="hex-intro" />;
    case "oneCommand":
      return <OneCommandScreen key="one-command" />;
    case "hexOrder":
      return <HexOrderScreen key="hex-order" />;
    case "predict":
      return <PredictScreen key="predict" variant="base" />;
    case "predictNext":
      return <PredictFollowUpScreen key="predict-next" />;
    case "fix":
      return <FixScreen key="fix" />;
    case "plan":
      return <PlanScreen key="plan-base" route="base" />;
    case "planNext":
      return <PlanScreen key="plan-complex" route="complex" />;
    case "tea":
      return <Tea3DScreen key="tea" position={positionOf("tea")} />;
    case "reflectOrder":
      // No voice for this question on any route: the character just stands there, and the answers come in at once.
      return <SequenceQuiz3DScreen key="reflect-order" quiz={REFLECT_ORDER_3D} audio={{ question: [] }} position={positionOf("reflectOrder")} look="tray" />;
    case "reflectDecide":
      return <SequenceQuiz3DScreen key="reflect-decide" quiz={REFLECT_DECIDE_3D} audio={{ question: [] }} position={positionOf("reflectDecide")} look="tray" />;
    case "recap":
      return <RecapScreen key="recap" />;
    default:
      return null;
  }
}

/**
 * The 3D Sequence flow: `/module/sequence-3d?step=1` … `step=27` (default 1), plus `step=complete`.
 * Every screen of the original module is here (see `sequence3d.ts` for the order and what each is).
 */
export default async function SequenceThreeDPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const { step = "1" } = await searchParams;
  const screen = sequence3dScreen(step);
  if (!screen) notFound();
  return screen;
}
