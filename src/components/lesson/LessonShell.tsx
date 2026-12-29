"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { AnswerResult } from "@/components/ui/RiveProgressBar";
import { LessonFooter } from "@/components/kit/buttons/LessonFooter";
import { LessonHeader } from "@/components/kit/header/LessonHeader";
import { setClickSoundMuted } from "@/utils/clickSound";
import {
  isVoiceoverSettled,
  useVoiceover,
} from "@/features/onboarding/hooks/useVoiceover";
import { questionSpoken } from "@/features/onboarding/components/QuestionHeading";
import {
  LESSON_STEP,
  MODULE_STEPS,
  type LessonStepKey,
} from "@/lib/moduleFlow";
import { useReviewProgress } from "@/lib/moduleReview";
import { commandsHref } from "@/lib/routes";
import { useLevelClips } from "@/lib/levelVoice";
import { LevelVoiceContext } from "./utils/LevelVoice";
import { useLevelMuted } from "./utils/levelMuted";
import {
  OutOfEnergySheet,
  useOutOfEnergy,
} from "./components/OutOfEnergySheet";
import { useStreakStrikes } from "./hooks/useStreakStrikes";

/** The Figma frame every Level 1 screen is laid out in. */
const FRAME_W = 390;
const FRAME_H = 844;
const MAX_SCALE = 1.5;

/** The header's widest on-screen width (px) — 5xl. */
const HEADER_MAX_W = 1024;

/** Every screen's title starts 79px down the stage (Module 2's `ScreenTitle`: Figma's 116 less the shell's 37). The content column starts 52px down (the header's room), so a title in it takes this much margin above. */
export const TITLE_MARGIN_TOP = 27;
/** A one-line title's box: 28px at 134%. */
export const TITLE_HEIGHT = 38;

/** Where Level 1's `n`th screen sits in the module (see `LESSON_STEP`). */
export const lessonStep = (n: LessonStepKey) => LESSON_STEP[n];

/** Level 1's `n`th screen — `/module/commands?step=N`. */
export const lessonHref = (n: LessonStepKey) => commandsHref(LESSON_STEP[n]);

interface LessonShellProps {
  /** 1-based screen number, shown in the progress bar. */
  step: number;
  /** The progress bar's total (default the module's). */
  total?: number;
  /** Stands in for the hint / Continue row (the same room at the bottom). */
  action?: ReactNode;
  onContinue?: () => void;
  /** Defaults to the browser Back. */
  onBack?: () => void;
  /** Greys out Continue until the learner has answered. */
  ctaDisabled?: boolean;
  /** Main button takes no clicks for now, but keeps its enabled look (a move is playing). */
  ctaLocked?: boolean;
  /** Main button is white instead of green (the Pick Up button). */
  ctaLight?: boolean;
  /** Main button stays grey (disabled) until the screen's voiceover has finished. */
  ctaWaitsForVoice?: boolean;
  /** The `cube` property of the main button's artboard is on (the Pick Up button). */
  ctaCube?: boolean;
  /** Label of the main button (default "Continue"). */
  ctaLabel?: string;
  /** The main button is not shown (a question whose button comes in once an answer is picked). */
  ctaHidden?: boolean;
  /** Content between the header and the Continue button. */
  children: ReactNode;
  /** Drops the padding under the content, so it runs right down to Continue. */
  flush?: boolean;
  /** A soft blue wash fading down from the top, behind everything. "dark":
   * only in dark mode (light mode stays plain). */
  wash?: boolean | "dark";
  /** A picture covering the whole screen, behind everything (light mode only). */
  backdrop?: string;
  /** Rendered over everything (popups). */
  overlay?: ReactNode;
  /** Shrinks the whole frame a little further if the content is taller than
   * the screen has room for (other browsers lay text out a few px taller),
   * so the screen never scrolls. */
  fit?: boolean;
  /** Clips played back-to-back once the screen opens; Hex talks meanwhile. */
  voiceover?: readonly string[];
  /** Which of the screen's stages is on (0-based), for its voice line. */
  voiceStage?: number;
  /** The latest checked answer — plays the progress bar's correct / wrong reaction. */
  answer?: AnswerResult | null;
  /** Shows the hint button left of the main button; `visible` slides it in / out. */
  hint?: {
    visible: boolean;
    onUse: () => void;
    /** Shown dimmed, and takes no taps. */ disabled?: boolean;
  };
}

/** The frame every Level 1 screen shares: header, scrolling body, Continue. */
export function LessonShell({
  step,
  total = MODULE_STEPS,
  action,
  onContinue,
  onBack,
  ctaDisabled,
  ctaLocked,
  ctaLight,
  ctaWaitsForVoice,
  ctaCube,
  ctaLabel = "Continue",
  ctaHidden,
  children,
  overlay,
  flush,
  voiceover,
  voiceStage,
  fit,
  answer,
  wash,
  hint,
  backdrop,
}: LessonShellProps) {
  const router = useRouter();
  // A question being asked again (see `moduleReview`): the bar is the review's, and
  // Back leaves the module rather than going to the screen before it.
  const review = useReviewProgress(step);
  const progress = review ?? { step, total };
  // With no battery left the screen can't be played: it stays, but takes no taps or keys.
  const outOfEnergy = useOutOfEnergy();
  const endStrikes = useStreakStrikes({ answer, withHint: !!hint });
  // A checked screen being left: what the answer played ends here, not on the next screen.
  const handleContinue = () => {
    if (answer) endStrikes();
    onContinue?.();
  };
  const [muted] = useLevelMuted();
  useEffect(() => setClickSoundMuted(muted), [muted]);
  // In a module this is its recorded line for the screen; elsewhere `voiceover`.
  const clips = useLevelClips(voiceover, answer, voiceStage);
  const voice = useVoiceover(clips, true, muted);
  const spoken = questionSpoken(voice, !!clips?.length);
  const levelVoice = useMemo(
    () => ({
      speaking: voice.playing,
      clip: Math.max(0, voice.clip),
      spoken,
      clipProgress: voice.clipProgress,
      clipCount: clips?.length ?? 0,
      status: voice.status,
      src: clips?.[Math.max(0, voice.clip)]?.split("#")[0],
    }),
    [
      voice.playing,
      voice.clip,
      spoken,
      voice.clipProgress,
      voice.status,
      clips,
    ],
  );
  const mainRef = useRef<HTMLElement>(null);
  // The screen is laid out as the 390x844 frame and scaled as one piece, so
  // it looks the same (same proportions) on every device. The stage is
  // stretched to fill whatever the frame's shape leaves over.
  const [stage, setStage] = useState<{
    scale: number;
    width: number;
    height: number;
  } | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);
  // With `fit`: the stage height (frame px) the content was found to need.
  const needRef = useRef(0);

  // Layout effect: the stage is measured before first paint, so the header
  // (and its bar) is on screen from the very first frame.
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;

    // Stores the latest scale for measure() and check()
    let measuredScale = 1;
    const measure = () => {
      // Installed (full screen) the notch / home bar are padding, not room.
      const rect = main.getBoundingClientRect();
      const inset = getComputedStyle(main);
      const width = rect.width;
      const height =
        rect.height -
        parseFloat(inset.paddingTop) -
        parseFloat(inset.paddingBottom);
      const base = Math.min(width / FRAME_W, height / FRAME_H, MAX_SCALE);
      const scale =
        fit && needRef.current > FRAME_H
          ? Math.min(base, height / needRef.current)
          : base;

      // Keep the latest calculated scale available to check()
      measuredScale = scale;

      setStage({
        scale,
        width: width / scale,
        height: height / scale,
      });
    };
    // Content taller than its room: remember how tall the stage must be.
    const check = () => {
      const scroller = scrollerRef.current;
      if (!fit || !scroller) return;
      const over = scroller.scrollHeight - scroller.clientHeight;
      if (over > 1) {
        needRef.current = Math.max(
          needRef.current,
          (scroller.parentElement?.parentElement?.getBoundingClientRect()
            .height ?? 0) /
            (measuredScale || 1) +
            over,
        );
        measure();
      }
    };
    measure();
    const observer = new ResizeObserver(() => {
      measure();
      check();
    });
    observer.observe(main);
    if (scrollerRef.current?.firstElementChild)
      observer.observe(scrollerRef.current.firstElementChild);
    void document.fonts?.ready.then(check);
    const settle = window.setTimeout(check, 400);
    return () => {
      observer.disconnect();
      window.clearTimeout(settle);
    };
  }, [fit]);

  // The header's width (frame px).
  const columnW = Math.max(FRAME_W, HEADER_MAX_W / (stage?.scale ?? 1));

  return (
    <LevelVoiceContext.Provider value={levelVoice}>
      <main
        ref={mainRef}
        className="onboarding-light relative h-dvh w-full overflow-hidden bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] dark:bg-background"
      >
        {backdrop && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-cover bg-center dark:hidden"
            style={{ backgroundImage: `url(${backdrop})` }}
          />
        )}
        {/* The white lower area carries on under the home indicator, outside the stage. */}
        {backdrop && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[env(safe-area-inset-bottom)] bg-white dark:bg-background"
          />
        )}
        {/* Pinned to the screen's own top and full width (not the stage's), so it
        reaches the very top edge, behind the status bar too. */}
        {wash && (
          <div
            aria-hidden
            className={`pointer-events-none absolute top-0 left-0 w-full ${wash === "dark" ? "" : "bg-[linear-gradient(180deg,#E3ECFF_0%,rgba(227,236,255,0)_100%)]"} dark:bg-[linear-gradient(180deg,rgba(27,43,64,0.9)_0%,rgba(27,43,64,0)_100%)]`}
            style={{
              height: `calc(env(safe-area-inset-top) + ${420 * (stage?.scale ?? 1)}px)`,
            }}
          />
        )}
        <div
          inert={outOfEnergy}
          className="absolute left-0 flex origin-top-left flex-col"
          style={
            {
              top: "env(safe-area-inset-top)",
              width: stage?.width,
              height: stage?.height,
              transform: `scale(${stage?.scale ?? 1})`,
              visibility: stage ? "visible" : "hidden",
              "--stage-scale": stage?.scale ?? 1,
              "--stage-w": `${stage?.width ?? FRAME_W}px`,
              "--stage-h": `${stage?.height ?? FRAME_H}px`,
            } as React.CSSProperties
          }
        >
          <div className="flex min-h-0 w-full flex-1 flex-col">
            {/* The header sits at the very top (it used to sit 9px lower, for the
          page count), with the content below exactly where it was. Above the
          screens' own z-10 blocks (options, button row), so the bar's strikes
          - drawn on a screen-sized canvas - aren't covered by them; Hex (z-[100]) still passes in front. */}
            <div
              className="relative z-[60] mx-auto h-[52px] w-full"
              // 5xl on screen — wider than the content column below it. The stage
              // is scaled, so divide. Its only space above is `--screen-top`; the 52px is the
              // room it keeps for the content below, which starts there whatever the margin.
              style={{
                maxWidth: columnW,
                top: `calc(var(--screen-top) / var(--stage-scale, 1))`,
              }}
            >
              {/* The kit's header, the only one. Its row is 30px tall and sits 5.35px up, so the cross itself meets the page margin. */}
              <div className="relative h-11 shrink-0">
                <LessonHeader
                  className="absolute inset-x-0 -top-[5.35px]"
                  onClose={() => router.push("/level")}
                  onPrevious={
                    review
                      ? () => router.push("/level")
                      : (onBack ?? (() => router.back()))
                  }
                  step={progress.step}
                  total={progress.total}
                  batteryStep={step}
                  answer={answer}
                />
              </div>
            </div>
            {/* The scroller spans the device, so a child can run edge to edge;
          the rest of the content stays in the centred column. */}
            {/* Reaches up behind the header (the padding gives the room back), so
          Hex's jump isn't clipped at the scroller's edge — he draws over the
          progress bar (z-[100]) instead of vanishing under it. */}
            {/* The same at the bottom (under the Continue button, which sits above
          it): Hex's canvas is bigger than he is, and where it reaches past the
          content it would otherwise make the screen scroll. */}
            {/* With `fit` the stage scales until nothing overflows, so what is left (a
          pixel or two of rounding, a button's press travel) must not turn into a scroll. */}
            <div
              ref={scrollerRef}
              className={`scrollbar-none -mt-20 -mb-8 min-h-0 flex-1 overflow-x-hidden pt-20 pb-8 ${fit ? "overflow-y-hidden" : "overflow-y-auto"}`}
            >
              {/* Phone width at most: on a desktop the content keeps its proportions
            and sits in the middle instead of stretching across the screen. */}
              <div
                className={`mx-auto flex min-h-full w-full flex-col items-center px-4 ${flush ? "pb-0" : "pb-4"}`}
                style={{ maxWidth: FRAME_W }}
              >
                {children}
              </div>
            </div>
          </div>

          {/* Never wider than the 390px frame, so on a desktop the button keeps its
        phone size and sits in the middle instead of stretching across. */}
          {/* With a backdrop the whole lower area stays white: the row gets a
        full-width white base, down to the stage's bottom. */}
          <div
            className={
              backdrop
                ? "relative z-10 w-full shrink-0 bg-white dark:bg-background"
                : "contents"
            }
          >
            {action ?? (
              <LessonFooter
                hint={hint}
                answer={answer}
                label={ctaLabel}
                disabled={
                  ctaDisabled ||
                  (ctaWaitsForVoice && !isVoiceoverSettled(voice.status))
                }
                locked={ctaLocked}
                light={ctaLight}
                cube={ctaCube}
                hidden={ctaHidden}
                onContinue={handleContinue}
              />
            )}
          </div>

          {overlay}
        </div>
        <OutOfEnergySheet />
      </main>
    </LevelVoiceContext.Provider>
  );
}
