"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { CharacterPortrait } from "@/components/character3d/CharacterPortrait";
import { usePortraitDrawn } from "@/components/character3d/portraitHost";
import { useLevelVoice } from "@/components/lesson/utils/LevelVoice";
import { useSpeechPose } from "@/components/character3d/camilaSpeech";
import { HEX_SLOT } from "@/components/stage/components/HexBubble";

/*
 * The 3D character as a hologram over a projector disc, where Hex stands beside his bubble on the screens that copy the
 * original module's (see `HexStandIn`): head and chest, dissolving into the disc's blue light. It is the shared canvas
 * (`CharacterPortrait`, its `bust` camera: 1.44 m of height, the head's top a fifth of the way down) drawn 268 px tall and
 * moved up, so that the head stands a little over the box and the chest reaches the disc.
 */

const PORTRAIT = { height: 268, top: -49 } as const;
/** How the disc's lights swell one after the other while the voice plays. */
const DOT_PULSE_S = 0.9;
const DOT_STAGGER_S = 0.18;

/** Where the character's picture ends, fading into the light. */
const FADE = "linear-gradient(180deg, #000 0%, #000 72%, transparent 100%)";

/*
 * The hologram comes on in order (s): the projector settles in, its light rises, then the character is built from the foot
 * up. After that it floats and its light breathes, both slowly; while it speaks the light is brighter and quicker.
 * Only transforms, opacity and a clip are animated, and nothing moves for a learner who asked the system for less motion.
 */
const EASE = [0.33, 1, 0.68, 1] as const;
const DISC_IN = { duration: 0.45, ease: EASE } as const;
const LIGHT_IN = { delay: 0.2, duration: 0.6, ease: "easeOut" } as const;
const APPEAR = { delay: 0.35, duration: 1.1, ease: [0.45, 0, 0.25, 1] } as const;
/** The float, and the light's breathing: at rest, and while the voice plays. */
const FLOAT = { duration: 4, repeat: Infinity, ease: "easeInOut" } as const;
const REST_BREATH = { duration: 3.2, repeat: Infinity, ease: "easeInOut" } as const;
const TALK_BREATH = { duration: 1.1, repeat: Infinity, ease: "easeInOut" } as const;

export function CharacterAvatar() {
  // The screens of a module are one page with another `?step=`: the hologram comes on again on each.
  const step = useSearchParams().get("step");
  const { speaking } = useLevelVoice();
  const pose = useSpeechPose(speaking);
  const still = useReducedMotion() ?? false;
  // The character is built only once its canvas has drawn: on a first load the model comes after the screen.
  const ready = usePortraitDrawn();
  const breath = speaking ? TALK_BREATH : REST_BREATH;
  const glow = still ? { opacity: 0.85 } : { opacity: speaking ? [0.75, 1, 0.75] : [0.68, 0.85, 0.68] };

  return (
    <div key={step} className="relative" style={{ width: HEX_SLOT - 10, height: HEX_SLOT - 10, margin: 5 }}>
      {/* The light rising from the disc: soft, with no edges. */}
      <motion.div aria-hidden className="absolute -inset-x-3 -bottom-2 h-28 origin-bottom" initial={still ? false : { opacity: 0, scaleY: 0.2 }} animate={{ opacity: 1, scaleY: 1 }} transition={LIGHT_IN}>
        <motion.div className="size-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(56,189,248,0.6)_0%,rgba(56,189,248,0.25)_55%,transparent_100%)]" animate={glow} transition={breath} />
      </motion.div>
      <motion.div aria-hidden className="absolute inset-0" initial={still ? false : { opacity: 0, y: 8, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={DISC_IN}>
        <ProjectorDisc speaking={speaking && !still} />
      </motion.div>
      <motion.div className="absolute -inset-x-2" style={{ top: -22, height: 110 }} animate={still ? undefined : { y: [0, -2, 0] }} transition={FLOAT}>
        <motion.div
          className="size-full overflow-hidden"
          style={{ maskImage: FADE, WebkitMaskImage: FADE }}
          initial={still ? false : { clipPath: "inset(100% 0% 0% 0%)", opacity: 0 }}
          animate={ready || still ? { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } : undefined}
          transition={APPEAR}
        >
          <div className="absolute inset-x-0" style={{ top: PORTRAIT.top, height: PORTRAIT.height }}>
            <CharacterPortrait animationId={pose.animationId} lipSync={pose.lipSync} framing="bust" sway={!still} />
          </div>
        </motion.div>
      </motion.div>
      {/* The line of light that builds the character, going up with the picture's edge. */}
      {!still && ready && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -inset-x-1 top-0 h-2 rounded-[50%] bg-[radial-gradient(50%_50%_at_50%_50%,#FFFFFF_0%,#38BDF8_45%,transparent_100%)]"
          initial={{ y: 84, opacity: 0 }}
          animate={{ y: -24, opacity: [0, 1, 1, 0] }}
          transition={APPEAR}
        />
      )}
      {/* The bloom over the glowing top, in front of the character's foot. */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-x-1 bottom-1 h-8" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={LIGHT_IN}>
        <motion.div className="size-full bg-[radial-gradient(50%_50%_at_50%_55%,rgba(186,236,255,0.95)_0%,rgba(56,189,248,0.55)_45%,transparent_100%)]" animate={glow} transition={breath} />
      </motion.div>
    </div>
  );
}

/**
 * Where the disc's picture is over the box (px): its glowing top's middle is 85 px down, under the character's foot.
 * The picture is a 3D model rendered once (`scripts/render-hologram-disc.mjs`, which prints where its lights are).
 */
const DISC = { width: 135, height: 51.3, left: -17.5, top: 66 } as const;
const DISC_LIGHTS = [[0.424, 0.8], [0.5, 0.807], [0.576, 0.8]] as const;

/** The projector, its three lights glowing one after the other while the voice plays. */
function ProjectorDisc({ speaking }: { speaking: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute" style={DISC}>
      <img src="/images/hologram-disc.webp" alt="" className="size-full drop-shadow-[0_5px_5px_rgba(15,23,42,0.25)]" />
      {DISC_LIGHTS.map(([x, y], i) => (
        <motion.span
          key={x}
          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,#FFFFFF,#38BDF8_45%,transparent)]"
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          animate={speaking ? { opacity: [0, 1, 0] } : { opacity: 0 }}
          transition={speaking ? { duration: DOT_PULSE_S, repeat: Infinity, ease: "easeInOut", delay: i * DOT_STAGGER_S } : { duration: 0.2 }}
        />
      ))}
    </div>
  );
}
