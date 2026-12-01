"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAnswerHint } from "@/components/level-one/answerHint";
import { FeedbackPanel } from "@/components/level-one/components/FeedbackPanel";
import { AnswerCards } from "@/components/level-two/components/AnswerCards";
import { HexBubble } from "@/components/level-two/components/HexBubble";
import { aboveButtons, LevelTwoShell, ScreenTitle, SoftBackdrop, underAbove } from "@/components/level-two/LevelTwoShell";
import { COLUMN_LEFT, type Choice } from "@/components/level-two/utils/levelTwo";
import type { AnswerResult } from "@/components/ui/RiveProgressBar";
import { IDLE_LOOK, OPTION } from "@/components/kit/content/from-variable/quiz";
import { acrossCards, answersHeight, optionFont, OptionGrid, PictureGrid } from "@/components/kit/content/from-datatypes/OptionCards";
import { HEX_LIFT, LARGE_SCENE, liftCss, SceneBackdrop, sceneHeight, sceneLift, sceneTop } from "@/components/kit/content/from-datatypes/scenes";
import { parseTitle, type SceneSpec, type VisualContext } from "@/components/kit/content/from-datatypes/screen";
import { COLUMN_W } from "@/lib/questionColumn";
import { vibrateForAnswer } from "@/lib/haptics";
import { fireSceneTrigger, type SceneValues } from "@/lib/rive/datatypesHost";
import { HEX_ONBOARDING_TRIGGER } from "@/lib/rive/runtime";
import { TINT } from "../tokens";
import { hydrate, hydrateNode } from "./hydrate";
import type { PlayableModule } from "./modules";
import type { DataOption, InteractionStageData, Json, QuizStageData, StagedScreenData } from "./schema";

/*
 * ONE screen for every lesson screen made of stages: it reads everything it shows from the module's data file
 * (`src/data/modules/<id>.json`): the title, Hex's line, the Rive scene behind a stage, the picture, the question, the
 * answers and how they are laid out, the interaction, the result panel's words. Adding a screen to a module is adding
 * its data: nothing here is a module's own.
 *
 * The layout is the Data Types module's (the newest one; Operators and Variable follow the same rules): a stage's scene
 * stands under Hex's line, and what is to be answered hangs right under it; once checked, Hex's line goes, the scene
 * rises into its room and the answers rise clear of the result panel. Answers never go away on a check.
 */

/** How much room the result panel takes from an interaction's area once it is up. */
const PANEL_ROOM = 215;
/** The least a picture is shrunk to fit its room. */
const MIN_FIT = 0.6;
/** The answers' own way in, so a question standing on them comes in with them. */
const ANSWERS_IN = { opacity: { duration: 0.3, delay: 0.3 }, y: { type: "spring", stiffness: 110, damping: 13, delay: 0.3 } } as const;
/** The title block (px): where it ends, one line or two. */
const TITLE_END = { one: 125, two: 163 } as const;
/** How many letters of a question fit a line, for the room it takes. */
const QUESTION_CHARS = 36;
/** The result panel's height (px) with a text of three lines or fewer (`OPTION.rise` was worked out for it). A longer text makes it taller, and the answers rise by as much. */
const PANEL_H = 236;
/** The room (px) kept between the risen answers and the result panel's top edge, on top of what `OPTION.rise` already leaves. */
const ANSWERS_PANEL_GAP = 8;
/** The least room (px) kept between what hangs under a scene and the main button, on a screen too short to hold both. */
const DOCK_GAP = OPTION.aboveButtons;
/** The room (px) kept between the scene's bottom edge and an interaction hanging under it. */
const SCENE_GAP = 4;
/** The least height (px) an interaction under a scene is counted as, so the scene is cut to the same height on every such screen. */
const DOCK_MIN_H = 186;
/** The room (px) kept between the scene and a question's answers. */
const ANSWERS_SCENE_GAP = 12;
/** The least height (px) the scene is ever cut to. */
const SCENE_MIN_H = 160;
/** Hex's bubble when the module does not say: 190 wide holds two lines of up to about 30 letters, a longer line takes 248. */
const DEFAULT_BUBBLE: readonly { upTo?: number; width: number }[] = [{ upTo: 30, width: 190 }, { width: 248 }];

/** A data answer as the option cards draw it: its picture is a file path, its colour the kit's name for it (or classes). */
const toChoice = (option: DataOption): Choice => ({
  id: option.id,
  text: option.text,
  icon: option.image ?? "",
  ...(option.tint ? { tint: (TINT as Record<string, string>)[option.tint] ?? option.tint } : {}),
  ...(option.tag ? { tag: option.tag } : {}),
});

/** An interaction stage drawn from its data, with what the screen hands it (`api`). */
function InteractionHost({ content, api }: { content: Json | undefined; api: Record<string, unknown> }) {
  return <>{hydrateNode(content, { api })}</>;
}

/**
 * What an interaction draws under a scene. It hangs `SCENE_GAP` under the scene's bottom edge and fades once its result
 * panel is up. It never goes under the main button or over the scene: the room above it is a spacer as tall as the scene
 * that gives way where the screen is too short, and it reports its height so the scene is cut to the room it leaves.
 * `rise` (px): its lowest place is this much higher, clear of the result panel (a stage that keeps its options).
 */
function UnderScene({ titleEnd, lifted, hidden, rise, onHeight, children }: { titleEnd: number; lifted: boolean; hidden: boolean; rise: number; onHeight: (height: number) => void; children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = content.current;
    if (!element) return;
    const measure = () => onHeight(element.offsetHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => {
      observer.disconnect();
      onHeight(0);
    };
  }, [onHeight]);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col" style={{ bottom: `calc(${aboveButtons(DOCK_GAP)} + ${rise}px)`, transition: liftCss("bottom", lifted) }}>
      <div
        aria-hidden
        className="min-h-0 shrink"
        style={{ height: `calc(${sceneTop(titleEnd) - (lifted ? sceneLift(titleEnd) : 0) + SCENE_GAP}px + ${sceneHeight})`, transition: liftCss("height", lifted) }}
      />
      <div className="shrink-0" style={{ minHeight: rise > 0 ? 0 : DOCK_MIN_H }}>
        <motion.div ref={content} initial={false} animate={{ opacity: hidden ? 0 : 1 }} transition={{ duration: 0.3 }} className="flex justify-center" style={{ pointerEvents: hidden ? "none" : "auto" }}>
          {children}
        </motion.div>
      </div>
    </div>
  );
}

/**
 * A lesson screen played from its data: the headline, Hex's short line, a scene or a picture, and the answers (rows,
 * cards or picture cards) or an interaction (tap, sort, match). The main button checks the pick ("Check"), the result
 * panel slides up; a right answer goes on, a wrong one is tried again with the right one never shown. Going on from the
 * last stage follows the module's flow (skips and detours).
 */
export function LessonScreen({ mod, screen }: { mod: PlayableModule; screen: StagedScreenData }) {
  const router = useRouter();
  const { data, scoring } = mod;
  const look = data.look ?? {};
  const [stageIndex, setStageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [answer, setAnswer] = useState<AnswerResult | null>(null);
  // A question's hint: the hand that points at the right answer.
  const answerHint = useAnswerHint();
  // Each try gets a fresh Hex: he left when the last one was checked.
  const [attempt, setAttempt] = useState(0);
  // An interaction stage's outcome.
  const [finished, setFinished] = useState(false);
  // Hex has said his line (the answers of a stage that waits for him come in then).
  const [hexSpoken, setHexSpoken] = useState(false);
  // An interaction has sent Hex's line away early, to talk through its own Hex lower down.
  const [hexDismissed, setHexDismissed] = useState(false);
  // What the interaction has changed in its scene so far; each stage starts clean.
  const [sceneExtra, setSceneExtra] = useState<SceneValues>({});
  // How tall the stage hanging under the scene is (px), 0 while there is none: the scene is cut to the room it leaves.
  const [dockHeight, setDockHeight] = useState(0);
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
  const pictureRef = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => setPictureHeight(element.offsetHeight));
    observer.observe(element);
    setPictureHeight(element.offsetHeight);
    return () => observer.disconnect();
  }, []);
  const fit = roomHeight > 0 && pictureHeight > 0 ? Math.max(MIN_FIT, Math.min(1, roomHeight / pictureHeight)) : 1;
  // How tall the result panel is right now: the answers rise above it, never against it.
  const [panelHeight, setPanelHeight] = useState(PANEL_H);
  const overlayRef = useCallback((element: HTMLDivElement | null) => {
    const sheet = element?.firstElementChild;
    if (!(sheet instanceof HTMLElement)) return;
    const observer = new ResizeObserver(() => setPanelHeight(sheet.offsetHeight));
    observer.observe(sheet);
    setPanelHeight(sheet.offsetHeight);
    return () => observer.disconnect();
  }, []);

  const stage = screen.stages[stageIndex];
  const lastStage = stageIndex === screen.stages.length - 1;
  const quiz: QuizStageData | null = stage.kind === "quiz" ? stage : null;
  const interaction: InteractionStageData | null = stage.kind === "interaction" ? stage : null;
  const correct = !!quiz && selectedId === quiz.correctId;
  // Every question has the hint button.
  const hasHint = !!quiz;
  // A look-only stage can be gone on from once Hex has said all of his line (at once if he has none, or he has been sent away).
  const lookReady = !!interaction?.ready && (hexSpoken || hexDismissed || !interaction.line);

  // The scene behind the stage, if its data names one: its data can follow what the learner has done (an interaction is
  // "checked" and "correct" once it is finished), and an interaction can add to it as it goes (a card sent to its bin).
  const sceneContext: VisualContext = { attempt, picked: selectedId, checked: quiz ? checked : finished, correct: quiz ? correct : finished, hexSpoken };
  const stageScene = stage.scene === undefined ? null : (hydrate(stage.scene, sceneContext) as SceneSpec | undefined);
  const scene = stageScene ? { ...stageScene, values: { ...stageScene.values, ...sceneExtra } } : null;
  // A look-only stage (a scene, and nothing under it to tap or pick) draws its scene larger.
  const lookOnly = !!scene && !!interaction && interaction.content === undefined;

  const record = (clean: boolean) => {
    scoring.noteAnswer(screen.step, stageIndex, clean);
    if (!clean) scoring.noteStruggle(screen.step, "miss");
    vibrateForAnswer(clean);
    setAnswer((previous) => ({ id: (previous?.id ?? 0) + 1, correct: clean }));
    if (scene && (clean || scene.markWrong !== false)) fireSceneTrigger(scene.scene, clean ? "correct" : "wrong");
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
  const dismissHex = useCallback(() => setHexDismissed(true), []);
  const setScene = useCallback((values: SceneValues) => setSceneExtra(values), []);
  // A stage that steps through its own parts can take the main button over.
  const continueHandler = useRef<(() => boolean) | null>(null);
  const takeContinue = useCallback((handler: (() => boolean) | null) => {
    continueHandler.current = handler;
  }, []);

  const check = () => {
    answerHint.stop();
    setChecked(true);
    record(correct);
  };

  const tryAgain = () => {
    setSelectedId(null);
    setChecked(false);
    setAnswer(null);
    setAttempt((previous) => previous + 1);
  };

  // The learner picks an answer: the hint's hand goes.
  const pick = (id: string) => {
    answerHint.stop();
    setSelectedId(id);
  };

  const advance = () => {
    if (lastStage) {
      router.push(mod.flow.next(screen.step));
      return;
    }
    setStageIndex((previous) => previous + 1);
    setSelectedId(null);
    setChecked(false);
    setAnswer(null);
    answerHint.stop();
    setAttempt(0);
    setFinished(false);
    setHexSpoken(false);
    setHexDismissed(false);
    setSceneExtra({});
  };

  const onContinue = () => {
    if (!quiz) {
      // A stage that steps through its own parts uses the press until it has shown them all.
      if (!continueHandler.current?.()) advance();
    } else if (!checked) check();
    else if (correct) advance();
    else tryAgain();
  };

  // The hint points at the right answer; it is not picked for the learner.
  const useHint = () => {
    if (quiz) answerHint.press(quiz.correctId);
    scoring.noteStruggle(screen.step, "hint");
  };

  // A stage can be headed differently from its screen (and then sets its own title size).
  const ownTitle = stage.title !== undefined;
  const title = parseTitle(stage.title ?? screen.title);
  const setSize = ownTitle ? stage.titleSize : screen.titleSize;
  const titleLines = setSize === undefined && title.twoLines;
  const titleSize = setSize ?? title.size;
  const titleEnd = titleLines ? TITLE_END.two : TITLE_END.one;
  const panel = quiz
    ? checked
      ? { right: correct, title: correct ? quiz.rightTitle : (quiz.wrongTitle ?? "Not quite"), text: correct ? quiz.right : quiz.wrong }
      : null
    : finished && interaction?.finishPanel
      ? { right: true, title: interaction.finishPanel.title, text: interaction.finishPanel.text }
      : null;

  // Hex's line for this stage, and his bubble's width (the stage's own, or the module's rule by the line's length).
  const line = quiz ? quiz.line : (interaction?.line ?? null);
  const bubbleRules = look.bubble ?? DEFAULT_BUBBLE;
  const bubbleWidth = line === null ? undefined : (interaction?.bubbleWidth ?? quiz?.bubbleWidth ?? bubbleRules.find((rule) => rule.upTo === undefined || line.length <= rule.upTo)?.width);
  // Hex's line goes, the scene rises into his room and what stands under it rises with it, to make room for a result panel.
  const gone = quiz ? checked : (finished && !!interaction?.finishPanel) || hexDismissed;

  // What stands under the line: the picture, the question and the answers (question stage), or the interaction.
  const answersBottom = quiz ? aboveButtons(OPTION.aboveButtons, hasHint) : "0px";
  const questionLines = quiz?.question ? Math.ceil(quiz.question.length / QUESTION_CHARS) : 0;
  const questionHeight = questionLines ? questionLines * 22 + 14 : 0;
  const choices = quiz ? quiz.options.map(toChoice) : [];
  // How the answers are laid out: the data's `layout` (`rows`, `pictures`), else cards or rows by their words.
  const answersAsRows = quiz?.layout === "rows";
  const answersAsPictures = quiz?.layout === "pictures";
  const answersTall = quiz ? answersHeight(choices, false, quiz.layout) : 0;
  const questionRoom = questionHeight ? questionHeight + 8 : 0;
  const bodyBottom = quiz ? `calc(${answersBottom} + ${answersTall + 10 + questionHeight + 8}px)` : aboveButtons(24);
  // The answers stand clear of the panel's top edge whatever its height.
  const answersRise = OPTION.rise + ANSWERS_PANEL_GAP + Math.max(0, panelHeight - PANEL_H);
  const risen = quiz ? answersRise : interaction?.finishPanel ? PANEL_ROOM : 0;

  // What hangs under a scene stands right under it; on a short, wide screen the scene is cut there instead of being covered.
  const docked = !!scene && !!interaction && interaction.content !== undefined;
  const keptRise = docked && !!panel && !!interaction?.keepOptions ? answersRise : 0;
  const sceneMaxHeight = docked
    ? keptRise > 0
      ? `max(${SCENE_MIN_H}px, calc(100% - ${sceneTop(titleEnd)}px - ${aboveButtons(DOCK_GAP)} - ${dockHeight + keptRise + ANSWERS_SCENE_GAP - sceneLift(titleEnd)}px))`
      : `max(${SCENE_MIN_H}px, calc(100% - ${sceneTop(titleEnd)}px - ${aboveButtons(DOCK_GAP)} - ${Math.max(dockHeight, DOCK_MIN_H) + SCENE_GAP - (gone ? sceneLift(titleEnd) : 0)}px))`
    : scene && quiz
      ? `max(${SCENE_MIN_H}px, calc(100% - ${sceneTop(titleEnd)}px - ${answersBottom} - ${questionRoom + answersTall + ANSWERS_SCENE_GAP + (gone ? answersRise - sceneLift(titleEnd) : 0)}px))`
      : undefined;
  // Where a question's answers hang: under the scene, else under Hex's bubble, else under the title; never lower than the button row allows.
  const above = scene ? `calc(${sceneTop(titleEnd) - (gone ? sceneLift(titleEnd) : 0)}px + ${sceneHeight})` : `${line && !gone ? sceneTop(titleEnd) + HEX_LIFT : titleEnd}px`;
  const hangingTop = underAbove(`calc(${above} + ${ANSWERS_SCENE_GAP + questionRoom}px)`, answersTall, OPTION.aboveButtons, hasHint);
  // A picture that is not a scene stands in the middle of the room: its answers stay on the button row, clear of it.
  const standingTop = `calc(var(--stage-h, 844px) - ${answersBottom} - ${answersTall}px)`;
  const restingTop = quiz?.visual !== undefined && !scene ? standingTop : hangingTop;
  const answersTop = gone ? `min(${restingTop}, calc(${standingTop} - ${answersRise}px))` : restingTop;
  const answersMove = liftCss("top", gone);

  // What an interaction is handed (its data reads these as `api.done`, `api.hexSpoken`...).
  const api = { slip, done, dismissHex, finished, hexSpoken, takeContinue, setScene };
  const interactionContent = interaction && <InteractionHost key={stageIndex} content={interaction.content} api={api} />;

  return (
    <LevelTwoShell
      step={screen.step}
      total={data.steps}
      onBack={() => router.push(mod.flow.previous(screen.step))}
      scene={
        <>
          <SoftBackdrop />
          {scene && (
            <SceneBackdrop
              scene={scene.scene}
              values={scene.values}
              texts={scene.texts}
              intro={scene.intro}
              titleEnd={titleEnd}
              lifted={gone}
              scale={lookOnly ? (scene.lookScale ?? LARGE_SCENE) : 1}
              maxHeight={sceneMaxHeight}
              cutMove={liftCss("max-height", gone)}
            />
          )}
          {screen.backdrop !== undefined && hydrateNode(screen.backdrop, {})}
        </>
      }
      answer={answer}
      ctaDisabled={quiz ? selectedId === null : !finished && !lookReady}
      ctaLabel={quiz ? (!checked ? (quiz.ctaLabel ?? "Check") : correct ? (quiz.nextLabel ?? "Next") : "Try again") : finished ? (interaction?.nextLabel ?? "Next") : (interaction?.ctaLabel ?? "Continue")}
      // Answers that wait for Hex's line come in after it: the hand has nothing to point at before then.
      hint={hasHint ? { visible: !checked, onUse: useHint, disabled: !!quiz?.optionsAfterHex && !hexSpoken } : undefined}
      onContinue={onContinue}
      overlay={
        <div ref={overlayRef} className="pointer-events-none absolute inset-0">
          <FeedbackPanel correct={panel?.right ?? true} title={panel?.title} open={!!panel} hexIn={!!panel} hexCue={panel?.right ? HEX_ONBOARDING_TRIGGER.continueThumb : null} centred>
            {panel?.text ?? ""}
          </FeedbackPanel>
        </div>
      }
    >
      <ScreenTitle key={ownTitle ? `${screen.step}-${stageIndex}` : screen.step} oneLine={!titleLines}>
        <span style={{ fontSize: titleSize }}>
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

      <div
        className="absolute inset-x-0 flex flex-col items-center gap-2 transition-[padding] duration-500 ease-out"
        style={{ top: scene ? titleEnd - HEX_LIFT : titleEnd, bottom: bodyBottom, paddingBottom: gone ? risen : 0 }}
      >
        {line && (
          <motion.div
            initial={false}
            animate={{ opacity: gone ? 0 : 1, height: gone ? 0 : "auto" }}
            transition={{ duration: 0.35 }}
            style={{ overflow: gone ? "hidden" : "visible" }}
            className="flex w-full shrink-0 justify-center px-4"
          >
            <HexBubble
              key={`${stageIndex}-${attempt}`}
              entryKey={`${data.id}-${screen.step}-${stageIndex}-${attempt}`}
              hex="left"
              line={[{ text: line }]}
              size={{ width: bubbleWidth ?? 190 }}
              leaving={gone}
              onSpoken={() => setHexSpoken(true)}
            />
          </motion.div>
        )}
        {!scene && (
          <div ref={roomRef} className={`flex min-h-0 w-full flex-1 flex-col items-center ${interaction?.alignTop ? "justify-start" : "justify-center"}`}>
            <div ref={pictureRef} className="flex flex-col items-center gap-2 transition-transform duration-300 ease-out" style={{ transform: `scale(${fit})`, transformOrigin: interaction?.alignTop ? "top center" : "center" }}>
              {quiz ? hydrateNode(quiz.visual, { attempt, picked: selectedId, checked, correct, hexSpoken }) : interactionContent}
            </div>
          </div>
        )}
      </div>

      {/* An interaction under a scene hangs right under it, and fades once its result panel is up (unless the stage keeps it). */}
      {scene && interaction && interaction.content !== undefined && (
        <UnderScene titleEnd={titleEnd} lifted={gone} hidden={!!panel && !interaction.keepOptions} rise={keptRise} onHeight={setDockHeight}>
          {interactionContent}
        </UnderScene>
      )}

      {quiz && (
        <>
          {quiz.question && (
            <motion.p
              initial={{ opacity: 0, y: 90 }}
              animate={{ opacity: 1, y: 0 }}
              transition={ANSWERS_IN}
              className="absolute z-[1] rounded-[12px] bg-white/85 px-3 py-1.5 text-center text-[16px] leading-[22px] font-semibold text-[#444444] dark:bg-[#15181E]/85 dark:text-white"
              style={{ top: `calc(${answersTop} - ${questionRoom}px)`, transition: answersMove, left: COLUMN_LEFT, width: COLUMN_W }}
            >
              {quiz.question}
            </motion.p>
          )}
          {answersAsPictures ? (
            <PictureGrid
              options={choices}
              correctId={checked && !correct ? "" : quiz.correctId}
              selectedId={selectedId}
              checked={checked}
              pointedId={answerHint.pointedId}
              top={answersTop}
              move={answersMove}
              bounceIn={quiz.optionsAfterHex}
              revealed={hexSpoken}
              onPick={pick}
            />
          ) : !answersAsRows && acrossCards(choices) ? (
            <OptionGrid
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
              bounceIn={quiz.optionsAfterHex}
              revealed={hexSpoken}
              onPick={pick}
            />
          ) : (
            <AnswerCards
              choices={choices}
              correctId={checked && !correct ? "" : quiz.correctId}
              selectedId={selectedId}
              checked={checked}
              fadeOut={false}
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
              bounceIn={quiz.optionsAfterHex}
              revealed={hexSpoken}
              bounceRight
              onPick={pick}
            />
          )}
          {/* The hint's hand: taps the right answer; it goes as soon as the learner does something. */}
          {answerHint.hand}
        </>
      )}
    </LevelTwoShell>
  );
}
