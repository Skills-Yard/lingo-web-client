"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CharacterPortrait } from "@/components/character3d/CharacterPortrait";
import { useSpeechPose } from "@/components/character3d/camilaSpeech";
import type { PortraitFraming } from "@/components/character3d/portraitHost";
import { aboveButtons, StageShell, ScreenTitle } from "@/components/stage/StageShell";
import { Column } from "./CharacterStage";
import { positionOf, SEQUENCE_3D_STEPS, sequence3dNext, sequence3dPrevious } from "./sequence3d";

/*
 * The first frame, "Let's Learn Sequences", laid out from the design's picture: the
 * two-line title with a sparkle, a big pale circle, the character from the head to
 * the hips filling the width in front of it (cropped by the main button). (The design's
 * tilted "[1, 2, 3, ...]" code window at the upper right was taken out on request.)
 * Numbers are stage px. The layout is `CharacterIntro`, which the Variable module's
 * "Let's Learn Variables" uses too (with its own tilted code tag as `children`).
 */

const POSITION = positionOf("intro");

const TITLE_AT = 100;

/** The circle behind the character. */
const CIRCLE = { left: 12, top: 242, size: 366 };

/**
 * The character: `bust` framing shows 1.44 m of height, with the head's top 0.2 of the way
 * down, so a box this tall puts the head at `top` + 0.2 * `height`. Its box is cut off just
 * over the main button, which is where the design's picture ends too.
 */
const CHARACTER = { top: 70, height: 672 };

/** `close`: the box reaches the stage's bottom (100 + 742 = 842 of 844) and fades out over its last part, under the button. The camera for it is set for this height (see `FRAMING_CAMERA`). */
const CLOSE_TOP = 100;
const CLOSE_HEIGHT = 742;
/** The title and the circle for `close` (from the design: the title a little lower, the circle small and mostly behind the head, showing at its right). */
const CLOSE_TITLE_AT = 125;
const CLOSE_CIRCLE = { left: 175, top: 314, size: 250 };
const CLOSE_FADE = "linear-gradient(180deg, #000 0%, #000 92%, transparent 100%)";

const SPARKLE_COLOUR = "#3ED6EA";

/** Three short strokes fanning out from the lower left, as in the design. */
const Sparkle = ({ className }: { className: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke={SPARKLE_COLOUR} strokeWidth="2.6" strokeLinecap="round">
    <path d="M5 11 L7 3" />
    <path d="M10 16 L17 9" />
    <path d="M13 21 L21 19" />
  </svg>
);

/** The pale wash and the circle (light mode only, like the other backdrops); `circle` moves it, for a screen laid out like the intro. */
export const IntroBackdrop = ({ circle = CIRCLE }: { circle?: typeof CIRCLE }) => (
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[linear-gradient(180deg,#F1F2FD_0%,#F5F7FD_45%,#F6F7FD_100%)] dark:hidden">
    <Column>
      <div className="absolute rounded-full bg-[#E1E7FC]" style={{ left: circle.left, top: circle.top, width: circle.size, height: circle.size }} />
    </Column>
  </div>
);

/**
 * A picture of a room behind the character, the whole stage, in both themes: a little out of focus and dimmed, darker at the top
 * (behind the title, which is white over it) and at the foot (behind the button).
 */
const PhotoBackdrop = ({ src }: { src: string }) => (
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
    {/* Scaled up a little, so the blur does not fade the picture's edges. */}
    <img src={src} alt="" className="size-full scale-105 object-cover blur-[2px]" />
    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,12,8,0.72)_0%,rgba(20,12,8,0.38)_32%,rgba(20,12,8,0.3)_70%,rgba(20,12,8,0.75)_100%)]" />
  </div>
);

/** The intro's character: standing, or moving with the voice when it has a clip for it. */
function IntroPortrait({ framing }: { framing: PortraitFraming }) {
  const pose = useSpeechPose(false);
  return <CharacterPortrait animationId={pose.animationId} framing={framing} />;
}

/**
 * A module's first frame: "Let's Learn <word>" with a sparkle, the pale circle, the character standing (Idle B) in front of it
 * and Continue. `children` are laid out in the 390px column, over the character (stage px).
 */
export function CharacterIntro({
  step,
  total,
  onBack,
  onContinue,
  word,
  children,
  voiceover,
  framing = "bust",
  photo,
}: {
  step: number;
  total: number;
  onBack: () => void;
  onContinue: () => void;
  word: string;
  children?: ReactNode;
  /** A voice the screen plays on opening (the character moves with it when it has a clip for it). */
  voiceover?: readonly string[];
  /** How close the camera is (`bust`, or `close` for a bigger head). */
  framing?: PortraitFraming;
  /** A picture behind the screen, instead of the pale wash and circle. */
  photo?: string;
}) {
  // Close up the character runs on behind the main button and fades out under it (as the "Meet the Command." screen's does).
  const close = framing === "close";
  const portrait = (
    <div
      aria-hidden
      className="absolute inset-x-0 overflow-hidden"
      style={close ? { top: CLOSE_TOP, height: CLOSE_HEIGHT, maskImage: CLOSE_FADE, WebkitMaskImage: CLOSE_FADE } : { top: CHARACTER.top, bottom: aboveButtons(2) }}
    >
      <div className="absolute inset-x-0 top-0" style={{ height: close ? CLOSE_HEIGHT : CHARACTER.height }}>
        <IntroPortrait framing={framing} />
      </div>
    </div>
  );
  return (
    <StageShell step={step} total={total} onBack={onBack} voiceover={voiceover} scene={photo ? <PhotoBackdrop src={photo} /> : <IntroBackdrop circle={close ? CLOSE_CIRCLE : CIRCLE} />} ctaLabel="Continue" onContinue={onContinue}>
      {/* Close up the shoulders run out of the 390px column: the character's box is the whole stage's width, so no empty strip is left at the sides. */}
      {framing === "close" && portrait}
      <Column>
        {framing !== "close" && portrait}
        {children}
      </Column>
      <ScreenTitle at={close ? CLOSE_TITLE_AT : TITLE_AT}>
        <span className={`block text-[34px] leading-[1.08] font-semibold ${photo ? "text-white" : "text-[#0D186E] dark:text-white"}`}>Let’s Learn</span>
        <span className="relative inline-block text-[48px] leading-[1.08] font-bold">
          <span className={photo ? "text-[#5CE6D8]" : "text-[#00A8B8]"}>{word}</span>
          <Sparkle className="absolute -top-[6px] -right-[30px] size-[26px]" />
        </span>
      </ScreenTitle>
    </StageShell>
  );
}

/**
 * The first frame, "Let's Learn Sequences": nothing to say yet, so the character just
 * stands (Idle B) and Continue moves on.
 */
export function Intro3DScreen() {
  const router = useRouter();
  return (
    <CharacterIntro
      step={POSITION}
      total={SEQUENCE_3D_STEPS}
      onBack={() => router.push(sequence3dPrevious(POSITION))}
      onContinue={() => router.push(sequence3dNext(POSITION))}
      word="Sequences"
    />
  );
}
