"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAnswerHint } from "@/components/level-one/answerHint";
import { FeedbackPanel } from "@/components/level-one/components/FeedbackPanel";
import { acrossCards, answersHeight, optionFont, OptionGrid, PictureGrid } from "@/components/kit/content/from-datatypes/OptionCards";
import { liftCss } from "@/components/kit/content/from-datatypes/scenes";
import { AnswerCards } from "@/components/level-two/components/AnswerCards";
import { HexBubble } from "@/components/level-two/components/HexBubble";
import { aboveButtons, LevelTwoShell, ScreenTitle, SoftBackdrop, underAbove } from "@/components/level-two/LevelTwoShell";
import { COLUMN_LEFT, type BubbleSize } from "@/components/level-two/utils/levelTwo";
import { IDLE_LOOK, OPTION } from "@/components/kit/content/from-variable/quiz";
import type { AnswerResult } from "@/components/ui/RiveProgressBar";
import { COLUMN_W } from "@/lib/questionColumn";
import { vibrateForAnswer } from "@/lib/haptics";
import { HEX_ONBOARDING_TRIGGER } from "@/lib/rive/runtime";
import { COLUMN_STYLE, fittedColumn } from "./column";
import { OPERATORS_STEPS, operatorsNext, operatorsPrevious } from "./operators";
import { noteAnswer, noteStruggle } from "./operatorsScore";
import { parseTitle, type InteractionStage, type QuizStage, type ScreenDef } from "@/components/kit/content/from-operators/screen";

/** How much room the result panel takes from an interaction's area once it is up. */
const PANEL_ROOM = 215;
/** The result panel is this tall (px) for up to three lines of text, and taller for more. */
const PANEL_H = 236;
/** The gap (px) kept between a picture and the result panel once the answers under the picture have faded. */
const PANEL_GAP = 10;
/** `OPTION.rise` was made for a panel that tall and leaves the answers 13px clear of it on a 390x844 phone; they rise this much less (px), to stand 8px clear: no more than the panel needs. */
const RISE_TRIM = 5;
/** The least a picture is shrunk to fit its room. */
const MIN_FIT = 0.6;
/** The answers' own way in, so a question standing on them comes in with them. */
const ANSWERS_IN = { opacity: { duration: 0.3, delay: 0.3 }, y: { type: "spring", stiffness: 110, damping: 13, delay: 0.3 } } as const;
/** The title block (px): where it ends, one line or two. */
const TITLE_END = { one: 125, two: 163 } as const;
/** How many letters of a question fit a line, for the room it takes. */
const QUESTION_CHARS = 36;
/** The space (px) between Hex's line and the picture under it (the body column's `gap-2`). */
const COLUMN_GAP = 8;
/** The room (px) kept between what the answers hang under (the picture, the bubble or the title) and the answers, or their question. */
const ANSWERS_GAP = 12;

const bubbleSize = (line: string): BubbleSize => ({ width: line.length <= 50 ? 190 : line.length <= 90 ? 240 : 262 });

/**
 * The answers of a question are the Variable and Data Types modules': the same size, gap, padding, corners and text everywhere (see
 * `OptionCards`). A screen that sets `layout: "pictures"` has picture cards, as Data Types does (two side by side, three across, or four
 * two by two, each an icon over its word); `layout: "rows"` is a list of 56px rows with their icons. Any other question is words only (the
 * pictures its data may carry are not drawn): three short answers are mini cards in one row, four short ones are cards two by two, and
 * anything else is a list of rows.
 */
const wordsOnly = (options: QuizStage["options"]) => options.map((option) => ({ id: option.id, text: option.text, icon: "" }));

/** Hex's line is never sent away here. */
const KEEP_HEX = () => {};

/** An interaction stage's own picture and controls. */
function InteractionHost({
  stage,
  slip,
  done,
  finished,
  lineTyped,
  holdButton,
  next,
}: {
  stage: InteractionStage;
  slip: () => void;
  done: () => void;
  finished: boolean;
  lineTyped: boolean;
  holdButton: (press: (() => void) | null) => void;
  next: () => void;
}) {
  return <>{stage.render?.({ slip, done, dismissHex: KEEP_HEX, finished, lineTyped, holdButton, next, hexSpoken: lineTyped })}</>;
}

/**
 * An Operators screen, in the Sequence and Command modules' design: the
 * headline, Hex's short line, a picture, and the answers (words only: cards
 * or rows, as in the Data Types module). Continue checks the pick and the result panel (with Hex) slides
 * up; a right answer goes on and a wrong one is tried again, with the right one
 * never shown. A screen can have several stages (an interaction, then a
 * question, or several questions). An interaction stage is something to do (tap,
 * share, build an expression) that unlocks Continue when it is done. Going on
 * from the last stage follows the module's flow (skips and detours).
 */
export function OperatorsScreen({ screen }: { screen: ScreenDef }) {
  const router = useRouter();
  const [stageIndex, setStageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [answer, setAnswer] = useState<AnswerResult | null>(null);
  // A question's hint: the hand that points at the right answer (see `useAnswerHint`).
  const answerHint = useAnswerHint();
  // Each try gets a fresh Hex: he left when the last one was checked.
  const [attempt, setAttempt] = useState(0);
  // An interaction stage's outcome.
  const [finished, setFinished] = useState(false);
  // Hex has typed this stage's line to the end (an interaction can wait for it).
  const [lineIsTyped, setLineIsTyped] = useState(false);
  const onLineTyped = useCallback(() => setLineIsTyped(true), []);
  // What an interaction has taken the main button for (each press steps it on instead of going to the next stage).
  const [heldPress, setHeldPress] = useState<(() => void) | null>(null);
  const holdButton = useCallback((press: (() => void) | null) => setHeldPress(() => press), []);
  // The picture is shrunk to fit the room between Hex's line and the question, if it is taller than that.
  const [roomHeight, setRoomHeight] = useState(0);
  const [pictureHeight, setPictureHeight] = useState(0);
  const roomRef = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => setRoomHeight(element.clientHeight));
    observer.observe(element);
    setRoomHeight(element.clientHeight);
    return () => observer.disconnect();
  }, []);
  // Hex's bubble row's own height (px), kept while the row above it folds away: what the answers hang under is worked out from it.
  const [lineHeight, setLineHeight] = useState(0);
  const lineRef = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => setLineHeight(element.offsetHeight));
    observer.observe(element);
    setLineHeight(element.offsetHeight);
    return () => observer.disconnect();
  }, []);
  const pictureRef = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => setPictureHeight(element.offsetHeight));
    observer.observe(element);
    setPictureHeight(element.offsetHeight);
    return () => observer.disconnect();
  }, []);
  // The result panel's own height, so the answers rise by what it needs and no more (a longer text makes a taller panel).
  const [panelHeight, setPanelHeight] = useState(0);
  const overlayRef = useCallback((element: HTMLDivElement | null) => {
    const sheet = element?.firstElementChild;
    if (!(sheet instanceof HTMLElement)) return;
    const observer = new ResizeObserver(() => setPanelHeight(sheet.offsetHeight));
    observer.observe(sheet);
    setPanelHeight(sheet.offsetHeight);
    return () => observer.disconnect();
  }, []);
  const answersRise = OPTION.rise - RISE_TRIM + Math.max(0, panelHeight - PANEL_H);
  const wantedFit = roomHeight > 0 && pictureHeight > 0 ? Math.max(MIN_FIT, Math.min(1, roomHeight / pictureHeight)) : 1;
  // The picture is laid out wider the smaller it is drawn (see `fittedColumn`), which can make it shorter, which would make it want to be
  // drawn bigger, which makes it narrower and taller again: it flickered between the two every frame. So the size only goes down while
  // the room is the same and it is the same stage and try: it grows again only when the room changes (Hex's line leaving, the panel).
  const fitKey = `${screen.step}-${stageIndex}-${attempt}`;
  const [settledFit, setSettledFit] = useState({ key: fitKey, room: roomHeight, fit: wantedFit });
  let liveFit = settledFit.fit;
  if (settledFit.key !== fitKey || Math.abs(settledFit.room - roomHeight) > 1) {
    liveFit = wantedFit;
    setSettledFit({ key: fitKey, room: roomHeight, fit: wantedFit });
  } else if (wantedFit < settledFit.fit) {
    liveFit = wantedFit;
    setSettledFit({ ...settledFit, fit: wantedFit });
  }

  const stage = screen.stages[stageIndex];
  const lastStage = stageIndex === screen.stages.length - 1;
  const quiz = stage.kind === "quiz" ? stage : null;
  const interaction = stage.kind === "interaction" ? stage : null;
  // A question's picture keeps the size it had until the check: Hex's line leaves then and the room grows, and a picture that grew with
  // it jumped bigger the moment Continue was pressed (it looked stretched). It stays that size, and `bodyEnd` centres it.
  const [heldFit, setHeldFit] = useState(liveFit);
  const sizeHeld = !!quiz && checked;
  if (!sizeHeld && heldFit !== liveFit) setHeldFit(liveFit);
  const fit = sizeHeld ? heldFit : liveFit;
  const correct = !!quiz && selectedId === quiz.correctId;
  // Every question has the hint button.
  const hasHint = !!quiz;

  const record = (clean: boolean) => {
    noteAnswer(screen.step, stageIndex, clean);
    if (!clean) noteStruggle(screen.step, "miss");
    vibrateForAnswer(clean);
    setAnswer((previous) => ({ id: (previous?.id ?? 0) + 1, correct: clean }));
  };

  // What an interaction calls: always the same functions, acting on the screen as it is now.
  const slipNow = useRef<() => void>(() => {});
  const finishNow = useRef<() => void>(() => {});
  useEffect(() => {
    slipNow.current = () => record(false);
    finishNow.current = () => {
      if (finished) return;
      record(true);
      setFinished(true);
    };
  });
  const slip = useCallback(() => slipNow.current(), []);
  const done = useCallback(() => finishNow.current(), []);
  // An interaction can send the learner straight on to the next stage (`advance` is defined below).
  const nextNow = useRef<() => void>(() => {});
  const next = useCallback(() => nextNow.current(), []);

  const check = () => {
    answerHint.stop();
    setChecked(true);
    record(correct);
  };

  const tryAgain = () => {
    setSelectedId(null);
    setChecked(false);
    setAnswer(null);
    setLineIsTyped(false);
    setAttempt((previous) => previous + 1);
  };

  // The learner picks an answer: the hint's hand goes.
  const pick = (id: string) => {
    answerHint.stop();
    setSelectedId(id);
  };

  const advance = () => {
    if (lastStage) {
      router.push(operatorsNext(screen.step));
      return;
    }
    setStageIndex((previous) => previous + 1);
    setSelectedId(null);
    setChecked(false);
    setAnswer(null);
    answerHint.stop();
    setAttempt(0);
    setFinished(false);
    setLineIsTyped(false);
  };

  useEffect(() => {
    nextNow.current = advance;
  });

  const onContinue = () => {
    if (!quiz) {
      if (heldPress && !finished) heldPress();
      else advance();
    }
    else if (!checked) check();
    else if (correct) advance();
    else tryAgain();
  };

  // The hint points at the right answer; it is not picked for the learner.
  const useHint = () => {
    if (quiz) answerHint.press(quiz.correctId);
    noteStruggle(screen.step, "hint");
  };

  const title = parseTitle(screen.title);
  const titleEnd = title.twoLines ? TITLE_END.two : TITLE_END.one;
  const panel = quiz
    ? checked
      ? { right: correct, title: correct ? quiz.rightTitle : (quiz.wrongTitle ?? "Not quite"), text: correct ? quiz.right : quiz.wrong }
      : null
    : finished && interaction?.finishPanel
      ? { right: true, title: interaction.finishPanel.title, text: interaction.finishPanel.text }
      : null;

  // Hex's line for this stage.
  const line = quiz ? quiz.line : (interaction?.line ?? null);
  const gone = quiz ? checked : finished;
  // A question can keep Hex and his line in place once it is checked (they do not leave, nor come back with each try).
  const lineStays = !!quiz?.keepLine;
  const lineGone = gone && !lineStays;
  // With no line there is nothing to wait for.
  const lineTyped = !line || lineIsTyped;

  // What stands under the line: the picture, the question and the answers (question stage), or the interaction.
  // The answers are in the shared option system: picture cards or rows with their icons where the screen asks, else words only (see `wordsOnly`).
  const asPictures = quiz?.layout === "pictures";
  const asRows = quiz?.layout === "rows";
  const choices = quiz ? (asPictures || asRows ? quiz.options : wordsOnly(quiz.options)) : [];
  const cards = !!quiz?.threeCards;
  const answersBottom = quiz ? aboveButtons(OPTION.aboveButtons, hasHint) : "0px";
  const answersTall = quiz ? answersHeight(choices, cards, quiz.layout) : 0;
  const questionLines = quiz?.question ? Math.ceil(quiz.question.length / QUESTION_CHARS) : 0;
  const questionHeight = questionLines ? questionLines * 22 + 14 : 0;
  const bodyBottom = quiz ? `calc(${answersBottom} + ${answersTall + 10 + questionHeight + 8}px)` : aboveButtons(24);
  // Once the result panel is up, the answers rise and the room under the line shrinks by as much.
  // Answers that stand line by line (more than one) disappear once the answer is checked, right or wrong: they fade where they stand and do
  // not rise over the popup (cards, three or four across, rise and stay). The picture then keeps the room they had.
  // A question can ask to keep them (`keepAnswers`): they then stay, and the right one bounces.
  const rowsAway = !!quiz && choices.length > 1 && !asPictures && !quiz.keepAnswers && (asRows || !acrossCards(choices, cards));
  const answersGone = rowsAway && checked;
  const risen = quiz ? (rowsAway ? 0 : answersRise) : interaction?.finishPanel ? PANEL_ROOM : 0;
  // Once those answers have faded nothing stands under the picture, so its room runs down to the result panel (not to where the answers
  // were) and the picture sits in the middle of it, instead of high over an empty gap.
  const bodyEnd = answersGone ? `${(panelHeight || PANEL_H) + PANEL_GAP}px` : bodyBottom;

  // Where a question's answers hang: right under the picture's bottom edge (`ANSWERS_GAP` clear of it); with no picture, under Hex's line (his
  // bubble); with no bubble either (it has left), under the title. The question, if there is one, comes between. They are never lower than the
  // button row allows (`underAbove`), so a tall phone's spare room is above the button, not between the picture and its answers. Answers that
  // fade away on a check (rows) stay where they were; cards rise with the picture (Hex's line leaves and it moves up) but never so low that the
  // result panel covers them.
  const lineOpen = !!line && (!lineGone || rowsAway);
  const lineBottom = titleEnd + (lineOpen ? lineHeight : 0);
  // Under the line the column has its gap (8), then the picture, drawn from its top edge at `fit` times its own height.
  const above = quiz?.visual ? titleEnd + (line ? (lineOpen ? lineHeight : 0) + COLUMN_GAP : 0) + pictureHeight * fit : lineBottom;
  const questionRoom = questionHeight ? questionHeight + 8 : 0;
  const hangingTop = underAbove(`calc(${above}px + ${ANSWERS_GAP + questionRoom}px)`, answersTall, OPTION.aboveButtons, hasHint);
  const standingTop = `calc(var(--stage-h, 844px) - ${answersBottom} - ${answersTall}px)`;
  const answersRisen = checked && !rowsAway;
  const answersTop = answersRisen ? `min(${hangingTop}, calc(${standingTop} - ${answersRise}px))` : hangingTop;
  const answersMove = liftCss("top", answersRisen);

  return (
    <LevelTwoShell
      step={screen.step}
      total={OPERATORS_STEPS}
      onBack={() => router.push(operatorsPrevious(screen.step))}
      scene={<SoftBackdrop />}
      answer={answer}
      ctaDisabled={quiz ? selectedId === null : !finished && !heldPress}
      ctaLabel={
        quiz
          ? !checked
            ? (quiz.ctaLabel ?? "Check")
            : correct
              ? (quiz.nextLabel ?? "Next")
              : "Try again"
          : finished
            ? (interaction?.nextLabel ?? "Next")
            : (interaction?.ctaLabel ?? "Continue")
      }
      hint={hasHint ? { visible: !checked, onUse: useHint } : undefined}
      onContinue={onContinue}
      overlay={
        <div ref={overlayRef} className="pointer-events-none absolute inset-0">
          <FeedbackPanel
            correct={panel?.right ?? true}
            title={panel?.title}
            open={!!panel}
            hexIn={!!panel}
            hexCue={panel?.right ? HEX_ONBOARDING_TRIGGER.continueThumb : null}
            centred
          >
            {panel?.text ?? ""}
          </FeedbackPanel>
        </div>
      }
    >
      <ScreenTitle key={screen.step} oneLine={!title.twoLines}>
        <span style={{ fontSize: title.size }}>
          {title.parts.map((part, index) =>
            index % 2 === 1 ? (
              <span key={index} className="text-level-gradient">
                {part}
              </span>
            ) : (
              part
            ),
          )}
        </span>
      </ScreenTitle>

      {/* Everything under the title is as wide as the top bar and the Continue button (see `column.ts`). */}
      <div className="contents" style={COLUMN_STYLE}>
      <div
        className="absolute inset-x-0 flex flex-col items-center gap-2 transition-[padding,bottom] duration-500 ease-out"
        style={{ top: titleEnd, bottom: bodyEnd, paddingBottom: gone ? risen : 0 }}
      >
        {line && (
          <motion.div
            initial={false}
            animate={{ opacity: lineGone ? 0 : 1, height: lineGone ? 0 : "auto" }}
            transition={{ duration: 0.35 }}
            style={{ overflow: lineGone ? "hidden" : "visible" }}
            className="flex w-full shrink-0 justify-center px-4"
          >
            {/* Measured (it keeps its height while the row above it folds to nothing): the answers hang under the picture, which stands under this. */}
            <div ref={lineRef} className="flex w-full justify-center">
              <HexBubble
                key={`${stageIndex}-${lineStays ? 0 : attempt}`}
                entryKey={`operators-${screen.step}-${stageIndex}-${lineStays ? 0 : attempt}`}
                hex="left"
                line={[{ text: line }]}
                size={bubbleSize(line)}
                leaving={lineGone}
                onTyped={onLineTyped}
              />
            </div>
          </motion.div>
        )}
        {/* The picture stands right under Hex's line (the room's spare height goes under it), and is centred in the room only once the row answers
          have faded, when nothing stands under it. It is scaled from its top and its box shortened by what the scale takes (the negative
          margin), so its top edge is where it looks to be and the centring is true. */}
        <div ref={roomRef} className="flex min-h-0 w-full flex-1 flex-col items-center">
          <div aria-hidden className="shrink-0 basis-0 transition-[flex-grow] duration-500 ease-out" style={{ flexGrow: answersGone ? 1 : 0 }} />
          <div
            ref={pictureRef}
            className="flex flex-col items-center gap-2"
            style={{ transform: `scale(${fit})`, transformOrigin: "top center", marginBottom: -(1 - fit) * pictureHeight, ...fittedColumn(fit) }}
          >
            {quiz ? (
              quiz.visual?.({ attempt, picked: selectedId, checked, correct })
            ) : (
              interaction && <InteractionHost key={stageIndex} stage={interaction} slip={slip} done={done} finished={finished} lineTyped={lineTyped} holdButton={holdButton} next={next} />
            )}
          </div>
          <div aria-hidden className="shrink-0 basis-0 grow" />
        </div>
      </div>

      {quiz && (
        <>
          {quiz.question && (
            <motion.p
              key={`q-${stageIndex}`}
              initial={{ opacity: 0, y: 90 }}
              animate={{ opacity: answersGone ? 0 : 1, y: 0 }}
              transition={answersGone ? { duration: 0.4 } : ANSWERS_IN}
              className="absolute z-[1] rounded-[12px] bg-white/85 px-3 py-1.5 text-center text-[16px] leading-[22px] font-semibold text-[#444444] dark:bg-[#15181E]/85 dark:text-white"
              style={{ top: `calc(${answersTop} - ${questionRoom}px)`, transition: answersMove, left: COLUMN_LEFT, width: COLUMN_W }}
            >
              {quiz.question}
            </motion.p>
          )}
          {asPictures ? (
            // Picture cards hang under the picture, come in the way the other answers do, and stay (rising above the result panel) once checked.
            <motion.div
              key={`pictures-${stageIndex}`}
              initial={{ opacity: 0, y: 90 }}
              animate={{ opacity: 1, y: 0 }}
              transition={ANSWERS_IN}
              className="pointer-events-none absolute inset-0 z-[1]"
            >
              <PictureGrid
                options={choices}
                correctId={checked && !correct ? "" : quiz.correctId}
                selectedId={selectedId}
                checked={checked}
                pointedId={answerHint.pointedId}
                top={answersTop}
                move={answersMove}
                revealed
                onPick={pick}
              />
            </motion.div>
          ) : acrossCards(choices, cards) && !asRows ? (
            <OptionGrid
              key={`cards-${stageIndex}`}
              options={choices}
              correctId={checked && !correct ? "" : quiz.correctId}
              selectedId={selectedId}
              checked={checked}
              fadeOut={false}
              pointedId={answerHint.pointedId}
              withHint={hasHint}
              rise={0}
              top={answersTop}
              move={answersMove}
              revealed
              onPick={pick}
            />
          ) : (
            <AnswerCards
              key={`rows-${stageIndex}`}
              choices={choices}
              correctId={checked && !correct ? "" : quiz.correctId}
              selectedId={selectedId}
              checked={checked}
              fadeOut={answersGone}
              bounceRight
              pointedId={answerHint.pointedId}
              withHint={hasHint}
              rise={0}
              top={answersTop}
              move={answersMove}
              compact
              tight={{ height: OPTION.height, padX: OPTION.padX, radius: OPTION.radius, iconSize: 40 }}
              idleLook={IDLE_LOOK}
              gap={OPTION.gap}
              fontSize={Math.min(...choices.map((option) => optionFont(option.text)))}
              onPick={pick}
            />
          )}
          {/* The hint's hand: taps the right answer; it goes as soon as the learner does something. */}
          {answerHint.hand}
        </>
      )}
      </div>

    </LevelTwoShell>
  );
}
