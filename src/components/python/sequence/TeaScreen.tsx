"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Confetti } from "@/components/level-one/components/Confetti";
import {
  FeedbackPanel,
  XpBurst,
} from "@/components/level-one/components/FeedbackPanel";
import { HexBubble } from "@/components/level-two/components/HexBubble";
import {
  CentredRow,
  LevelTwoShell,
  ScreenTitle,
  SoftBackdrop,
  stageTop,
  Teal,
} from "@/components/level-two/LevelTwoShell";
import type { BubbleSize, Span } from "@/components/level-two/utils/levelTwo";
import { robotBelowDialogue } from "@/components/level-two/components/RobotBackdrop";
import type { AnswerResult } from "@/components/ui/RiveProgressBar";
import { vibrateForAnswer } from "@/lib/haptics";
import { HEX_ONBOARDING_TRIGGER } from "@/lib/rive/runtime";
import {
  ArrangeBoard,
  ArrangeDock,
  arrangeGeometry,
  useArrange,
  type ArrangeCardDef,
} from "./ArrangeBoard";
import { STEP } from "./sequence";
import { useSequenceFlow } from "./sequenceFlow";
import { noteFirstTry, noteStruggle } from "./sequenceScore";

const LINE: readonly Span[] = [
  { text: "Time for tea! Arrange the steps in order." },
];
const BUBBLE: BubbleSize = { width: 250 };
const BUBBLE_TOP = 150;

const emoji = (symbol: string) => (
  <span aria-hidden className="text-[30px] leading-none">
    {symbol}
  </span>
);
/** Listed with the pouring first, so the tray doesn't give the order away. */
const CARDS: readonly ArrangeCardDef[] = [
  {
    id: "pour",
    kind: "pour",
    text: "Pour water",
    art: emoji("☕"),
    tint: "bg-[#E5EFFD] dark:bg-[#15233A]",
  },
  {
    id: "heat",
    kind: "heat",
    text: "Heat water",
    art: emoji("🔥"),
    tint: "bg-[#FFF3DE] dark:bg-[#2A2218]",
  },
  {
    id: "bag",
    kind: "bag",
    text: "Add tea bag",
    art: emoji("🍃"),
    tint: "bg-[#ECF7ED] dark:bg-[#10261A]",
  },
];

/** In a row, as on "Arrange the instructions!": the slots across the top, the cards in a tray under them. */
const GEO = arrangeGeometry({
  mode: "rows",
  card: { width: 108, height: 124 },
  count: 3,
  gap: 8,
  lane: 14,
  slotsOnTop: true,
  solidSlots: true,
});
/** The slots start this far (px) under Hex's bubble. Up there they stay put once checked: the filled slots are clear of the result panel, so the learner's order stays in view. */
const GAP_UNDER_HEX = 12;

/**
 * "One last challenge.": the same idea away from the robot. Three tea-making
 * actions are dragged into order. Any order is right as long as the water is
 * heated before it is poured (the tea bag can go in first or last).
 */
export function TeaScreen() {
  const router = useRouter();
  const flow = useSequenceFlow();
  const { slots, placeIn, tapCard, reset, full } = useArrange(
    CARDS.map((card) => card.id),
    GEO.count,
  );
  const [checked, setChecked] = useState(false);
  const [answer, setAnswer] = useState<AnswerResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const correct = full && slots.indexOf("heat") < slots.indexOf("pour");
  // The wrong message depends on what was put first.
  const wrongNote =
    slots[0] === "pour"
      ? { title: "Oops!", text: "There’s no hot water yet. Heat it first!" }
      : { title: "Not quite", text: "Heat the water before you pour it." };

  const check = () => {
    setChecked(true);
    noteFirstTry(STEP.tea, correct);
    if (!correct) noteStruggle(STEP.tea, "miss");
    vibrateForAnswer(correct);
    setAnswer((previous) => ({ id: (previous?.id ?? 0) + 1, correct }));
  };

  const tryAgain = () => {
    reset();
    setChecked(false);
    setAnswer(null);
    setAttempt((previous) => previous + 1);
  };

  const onContinue = () => {
    if (!checked) check();
    else if (correct) router.push(flow.next(STEP.tea));
    else tryAgain();
  };

  return (
    <LevelTwoShell
      step={flow.position(STEP.tea)}
      total={flow.total}
      onBack={() => router.push(flow.previous(STEP.tea))}
      scene={<SoftBackdrop />}
      answer={answer}
      ctaDisabled={!full}
      ctaLabel={!checked ? "Check" : correct ? "Next" : "Try again"}
      onContinue={onContinue}
      overlay={
        <div className="pointer-events-none absolute inset-0">
          <FeedbackPanel
            correct={correct}
            title={correct ? "Nice!" : wrongNote.title}
            open={checked}
            hexIn={checked}
            hexCue={correct ? HEX_ONBOARDING_TRIGGER.continueThumb : null}
            centred
          >
            {correct
              ? "Same idea, new situation. Order matters!"
              : wrongNote.text}
          </FeedbackPanel>
        </div>
      }
    >
      <ScreenTitle oneLine>
        One last <Teal>challenge.</Teal>
      </ScreenTitle>
      <CentredRow top={stageTop(BUBBLE_TOP)}>
        <HexBubble
          key={attempt}
          entryKey={`tea-${attempt}`}
          hex="left"
          line={LINE}
          size={BUBBLE}
        />
      </CentredRow>
      {/* The slots hang right under Hex's line; the cards stand on the button row. */}
      <ArrangeDock
        geo={GEO}
        slotsTop={`${robotBelowDialogue(BUBBLE_TOP, BUBBLE) + GAP_UNDER_HEX}px`}
      >
        <ArrangeBoard
          cards={CARDS}
          slots={slots}
          geo={GEO}
          disabled={checked}
          hideShadows={checked}
          onPlace={placeIn}
          onTap={tapCard}
        />
      </ArrangeDock>
      <Confetti active={checked && correct} />
      <XpBurst show={checked && correct} />
    </LevelTwoShell>
  );
}
