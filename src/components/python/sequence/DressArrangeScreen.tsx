"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Confetti } from "@/components/level-one/components/Confetti";
import { FeedbackPanel, XpBurst } from "@/components/level-one/components/FeedbackPanel";
import { HexBubble } from "@/components/level-two/components/HexBubble";
import { CentredRow, LevelTwoShell, ScreenTitle, stageTop, Teal } from "@/components/level-two/LevelTwoShell";
import { SlotImage } from "@/components/level-two/components/SlotImage";
import type { BubbleSize } from "@/components/level-two/utils/levelTwo";
import type { AnswerResult } from "@/components/ui/RiveProgressBar";
import { vibrateForAnswer } from "@/lib/haptics";
import { parseOnboardingAnswers, readOnboardingAnswersJson } from "@/lib/onboardingAnswers";
import { HEX_ONBOARDING_TRIGGER } from "@/lib/rive/runtime";
import { ArrangeBoard, ArrangeDock, arrangeGeometry, useArrange, type ArrangeCardDef } from "./ArrangeBoard";
import { DressScene, HOP_SECONDS, type DressStage } from "./DressScene";
import { roomUnder } from "./SceneBackdrop";
import { IMAGES, STEP } from "./sequence";
import { useSequenceFlow } from "./sequenceFlow";
import { noteFirstTry, noteStruggle } from "./sequenceScore";

const BUBBLE: BubbleSize = { width: 190 };
const BUBBLE_TOP = 150;
const subscribeNever = () => () => {};

/** The pictures are wide, so they are held to a height that leaves room for the card's label (the cards are as wide as the column). */
const art = (file: string) => <SlotImage file={`${IMAGES}/${file}`} className="h-19 w-auto max-w-full object-contain" />;
/** Shoes are listed first, so the right first card isn't the first one in the tray. */
const CARDS: readonly ArrangeCardDef[] = [
  { id: "shoes", kind: "shoes", text: "Put Shoes", art: art("put-on-shoes.webp"), tint: "bg-[#FFF9F0] dark:bg-[#0F1F26]" },
  { id: "socks", kind: "socks", text: "Put Socks", art: art("put-on-socks.webp"), tint: "bg-[#F6F4FE] dark:bg-[#0F1F26]" },
];
/** The right order, first slot first. */
const ANSWER = ["socks", "shoes"];

/** Two cards across the whole content column: 2 x 166 + 8 = 340, as wide as the three-card boards (3 x 108 + 2 x 8). */
const GEO = arrangeGeometry({ mode: "rows", card: { width: 166, height: 116 }, count: 2, gap: 8, lane: 14, slotsOnTop: true, solidSlots: true });
/** On a right order the board rises this far (px) as it fades. */
const BOARD_RISE = 110;
/** On a miss he tries it first: the result comes once the room has played that. */
const WRONG_MOVE_MS = 2500;
/** Time between one item landing and the next going on. */
const GAP_MS = HOP_SECONDS * 1000 + 700;

type Phase = "edit" | "socks" | "shoes";

/**
 * "Arrange the instructions!" for getting ready: drag PUT SOCKS and PUT SHOES
 * into their slots. The right order plays out on the scene (socks, then
 * shoes); on the wrong one the board clears and he tries the socks over
 * his shoes, then the result comes up. It asks `useSequenceFlow` for its place, next and
 * back, so it works in the 3D route too (where the character's face is beside the bubble).
 */
export function DressArrangeScreen() {
  const router = useRouter();
  const flow = useSequenceFlow();
  const json = useSyncExternalStore(subscribeNever, readOnboardingAnswersJson, () => "");
  const name = useMemo(() => parseOnboardingAnswers(json).name?.trim(), [json]);
  const { slots, placeIn, tapCard, reset, full } = useArrange(CARDS.map((card) => card.id), GEO.count);
  const [checked, setChecked] = useState(false);
  const [resultShown, setResultShown] = useState(false);
  const resultTimer = useRef<number | undefined>(undefined);
  const [answer, setAnswer] = useState<AnswerResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>("edit");
  const correct = ANSWER.every((kind, index) => CARDS.find((card) => card.id === slots[index])?.kind === kind);

  // The right order is played out one item at a time.
  useEffect(() => {
    if (!checked || !correct) return;
    const timers = [
      window.setTimeout(() => setPhase("socks"), 300),
      window.setTimeout(() => setPhase("shoes"), 300 + GAP_MS),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [checked, correct]);

  useEffect(() => () => window.clearTimeout(resultTimer.current), []);

  const showResult = () => {
    setResultShown(true);
    setAnswer((previous) => ({ id: (previous?.id ?? 0) + 1, correct }));
  };

  const check = () => {
    setChecked(true);
    noteFirstTry(STEP.dress, correct);
    if (!correct) noteStruggle(STEP.dress, "miss");
    vibrateForAnswer(correct);
    if (correct) showResult();
    else resultTimer.current = window.setTimeout(showResult, WRONG_MOVE_MS);
  };

  const tryAgain = () => {
    reset();
    setChecked(false);
    setResultShown(false);
    setAnswer(null);
    setPhase("edit");
    setAttempt((previous) => previous + 1);
  };

  const onContinue = () => {
    if (!checked) check();
    else if (correct) router.push(flow.next(STEP.dress));
    else tryAgain();
  };

  const socks: DressStage = phase === "edit" ? "rug" : "worn";
  const shoes: DressStage = phase === "shoes" ? "worn" : "rug";
  const line = useMemo(() => [{ text: `Help ${name || "your friend"} get ready` }], [name]);

  return (
    <LevelTwoShell
      step={flow.position(STEP.dress)}
      total={flow.total}
      onBack={() => router.push(flow.previous(STEP.dress))}
      scene={
        <DressScene
          socks={correct ? socks : "rug"}
          shoes={correct ? shoes : "rug"}
          trySocks={checked && !correct}
        />
      }
      answer={answer}
      ctaDisabled={!full || (checked && !resultShown)}
      ctaLabel={!resultShown ? "Check" : correct ? "Next" : "Try again"}
      onContinue={onContinue}
      overlay={
        <div className="pointer-events-none absolute inset-0">
          <FeedbackPanel
            correct={correct}
            title={correct ? "Perfect!" : "Oops!"}
            open={resultShown}
            hexIn={resultShown}
            hexCue={correct ? HEX_ONBOARDING_TRIGGER.continueThumb : null}
            centred
          >
            {correct ? "Socks first, then shoes. Ready to go!" : "Socks must go on before shoes."}
          </FeedbackPanel>
        </div>
      }
    >
      <ScreenTitle oneLine>
        Arrange the <Teal>instructions!</Teal>
      </ScreenTitle>
      <CentredRow top={stageTop(BUBBLE_TOP)}>
        <HexBubble key={attempt} entryKey={`dress-${attempt}`} hex="left" line={line} size={BUBBLE} leaving={checked} />
      </CentredRow>
      {/* Once checked the board fades, so what he does can be seen; a right order also sends it up as it goes. */}
      {/* The slots hang right under the room; the cards stand on the button row (where the room reaches too low for that, they overlap it, as ever). */}
      <ArrangeDock geo={GEO} slotsTop={roomUnder} rise={checked && correct ? BOARD_RISE : 0} fade={checked}>
        <ArrangeBoard cards={CARDS} slots={slots} geo={GEO} disabled={checked} hideShadows={resultShown} onPlace={placeIn} onTap={tapCard} />
      </ArrangeDock>
      <Confetti active={checked && correct} />
      <XpBurst show={checked && correct} />
    </LevelTwoShell>
  );
}
