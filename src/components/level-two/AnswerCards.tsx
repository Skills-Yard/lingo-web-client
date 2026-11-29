"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { playClickSound } from "@/components/onboarding/clickSound";
import { vibrateForTap } from "@/lib/haptics";
import { PointedLook } from "@/components/level-one/answerHint";
import { LOOKS, optionState } from "@/components/level-one/TeacherFlow";
import { RAISED } from "@/components/ui/raised";
import { BounceIn } from "./BounceIn";
import { aboveButtons } from "./LevelTwoShell";
import { RightBounce } from "./RightBounce";
import { SlotImage } from "./SlotImage";
import { COLUMN_W } from "@/lib/questionColumn";
import { COLUMN_LEFT, type Choice } from "./levelTwo";
import { PANEL_SPRING } from "@/components/level-one/panelMotion";

/** What the cards rise by once the result panel is up, so it never covers them. */
export const CARDS_RISE = 180;
/** Figma has the cards end at 726 (frame px), 16px above its button; the
 * shell's button (and the hint beside it) is drawn taller, so they end this
 * far above it instead. */
export const GAP_ABOVE_BUTTONS = 28;

type AnswerCardsProps = {
  choices: readonly Choice[];
  correctId: string;
  selectedId: string | null;
  checked: boolean;
  /** The cards fade out completely, so the robot's move behind them can be seen. */
  fadeOut: boolean;
  /** The card the hint's hand is on (see `useAnswerHint`): it takes a tint and a shine. */
  pointedId: string | null;
  /** The screen has the hint button beside its main button. */
  withHint: boolean;
  /** How far they rise once the result panel is up (default `CARDS_RISE`). */
  rise?: number;
  /** Instead of a fixed `rise`: once the result panel is up the rows rise until their top is this many stage px from the top (measured from where they stand, so it holds on every screen height). */
  riseTo?: number;
  /** Shorter rows (56px) for answers that are only words, so four fit above the button. */
  compact?: boolean;
  /**
   * Rows sized by the caller (a module with one spacing system for all its options), in px: their `height`, the space
   * from a row's outer edge to what is inside it (`padX`, border included), their corner `radius` and the `iconSize` of
   * a picture. Rows with no picture at all then drop the empty picture slot, so their text starts at `padX` like the
   * contents of a card.
   */
  tight?: { height: number; padX: number; radius: number; iconSize: number };
  /** The classes (border and fill) of a row at rest, where they should differ from the usual faint outline. */
  idleLook?: string;
  /** The space between rows (px), where it should differ from the usual 6. */
  gap?: number;
  /** The text's size (px), where it should differ from the usual 14. */
  fontSize?: number;
  /** How far (px) above the button the rows end, where it should differ from `GAP_ABOVE_BUTTONS`. */
  bottomGap?: number;
  /** The rows' width (px, standing centred), where it should differ from the column's. */
  width?: number;
  /** The space (px) between a row's text and the empty spot at its end, where it should differ from the usual 34. */
  endGap?: number;
  /**
   * For rows that cannot all stand in the room a check leaves them (a scene above, the result panel below). Pass it
   * (true or false) and each row goes in a box that can fold away; with `true`, once `checked`, every row but the
   * picked one folds away (it fades and gives up its height and its gap), so the picked one stands alone, still marked.
   * It all comes back on trying again (`checked` off). Leave it out and the rows are laid out as ever.
   */
  onlyPicked?: boolean;
  /** The rows bounce in one by one instead of the whole list rising together. */
  bounceIn?: boolean;
  /** With `bounceIn`: they stay hidden until this turns on (default: at once). */
  revealed?: boolean;
  /** Stage px (or a CSS length, see `underAbove`) from the top, where the rows should hang (under a picture) instead of standing on the button row; they still rise by `rise` once the result panel is up. */
  top?: number | string;
  /** With `top`: the CSS transition that moves the rows when it changes (rows hanging under something that moves). */
  move?: string;
  /** The space (px) between a row's picture and its text, where it should differ from the usual 22. */
  iconGap?: number;
  /** The right row (once it is shown as right) bounces once, with its shine and stars (`RightBounce`), as the match boards' right cards do. */
  bounceRight?: boolean;
  onPick: (id: string) => void;
};

/**
 * The three answers (Figma "Frame 322"): 76px-tall white cards 6px apart, as wide
 * as the column (`SIDE_MARGIN` in from each side), with a picture, the text and a radio. Pinned to the button row; once `checked` they
 * rise to make room for the result panel.
 */
export function AnswerCards({ choices, correctId, selectedId, checked, fadeOut, pointedId, withHint, rise = CARDS_RISE, riseTo, compact = false, tight, idleLook, gap = 6, fontSize, bottomGap = GAP_ABOVE_BUTTONS, width, endGap, onlyPicked, bounceIn = false, revealed = true, top, move, iconGap, bounceRight = false, onPick }: AnswerCardsProps) {
  const anyPicture = choices.some((choice) => !!choice.icon);
  const folding = onlyPicked !== undefined;
  // With `riseTo`: where the rows stand now (stage px from the top), measured, so the rise is whatever takes them up to `riseTo`.
  const box = useRef<HTMLDivElement>(null);
  const [standingAt, setStandingAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element || riseTo === undefined) return;
    const measure = () => setStandingAt(element.offsetTop);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.offsetParent) observer.observe(element.offsetParent);
    return () => observer.disconnect();
  }, [riseTo]);
  const lift = riseTo !== undefined && standingAt !== null ? Math.max(0, standingAt - riseTo) : rise;
  return (
    <motion.div
      ref={box}
      initial={bounceIn ? false : { opacity: 0, y: 90 }}
      animate={{ opacity: 1, y: checked ? -lift : 0 }}
      transition={
        checked
          ? PANEL_SPRING
          : {
              opacity: { duration: 0.3, delay: 0.3 },
              y: { type: "spring", stiffness: 110, damping: 13, delay: 0.3 },
            }
      }
      // Rows that fade away go under the result sheet as it rises, which covers them, instead of showing through over it.
      className={`pointer-events-auto absolute ${fadeOut ? "z-0" : "z-[1]"} flex flex-col`}
      // Rows that can fold away carry their own gap (a top margin), so a folded row leaves none behind.
      style={{ ...(top === undefined ? { bottom: aboveButtons(bottomGap, withHint) } : { top, transition: move }), left: width ? `calc(50% - ${width / 2}px)` : COLUMN_LEFT, width: width ?? COLUMN_W, gap: folding ? 0 : gap }}
    >
      {choices.map((choice, index) => {
        const state = optionState(choice.id, selectedId, checked, correctId);
        const look = LOOKS[state];
        const pointed = pointedId === choice.id && state === "idle";
        const plainRow = (
          <div key={choice.id} className="relative w-full">
            <motion.button
              type="button"
              data-hint={choice.id}
              disabled={checked}
              onClick={() => {
                playClickSound();
                vibrateForTap();
                onPick(choice.id);
              }}
              aria-pressed={state === "selected"}
              animate={{
                scale: state === "selected" ? [1, 0.95, 1.05, 1] : 1,
                opacity: fadeOut ? 0 : 1,
              }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              style={{
                ...(tight && { height: tight.height, paddingBlock: 6, paddingInline: tight.padX - 1, borderRadius: tight.radius }),
                ...(endGap !== undefined && { columnGap: endGap }),
              }}
              className={`relative isolate flex ${compact ? "h-[56px] gap-3 py-1.5" : "h-[76px] gap-[34px] py-2.5"} w-full cursor-pointer items-center justify-between overflow-hidden rounded-[18px] border px-3.5 text-left ${RAISED} ${look.edge} ${
                state === "idle" ? (idleLook ?? "border-black/4 bg-white dark:border-[#818185] dark:bg-[#15181E]") : look.card
              }`}
            >
              <span className={`flex min-w-0 flex-1 items-center ${compact ? "gap-3" : "gap-[22px]"}`} style={iconGap !== undefined ? { columnGap: iconGap } : undefined}>
                {/* Figma "image 360" (46.68 x 47.31): the text starts at the same place on every card. */}
                {(!tight || anyPicture) && (
                  <span
                    className={`flex shrink-0 items-center justify-center ${tight ? "" : "h-[47.31px] w-[46.68px]"}`}
                    style={
                      tight
                        ? { height: tight.iconSize, width: tight.iconSize }
                        : undefined
                    }
                  >
                    <SlotImage
                      file={choice.icon}
                      className="max-h-full max-w-full object-contain"
                    />
                  </span>
                )}
                <span
                  className="min-w-0 flex-1 text-[14px] leading-[22px] font-medium text-[#444444] dark:text-white"
                  style={
                    fontSize
                      ? { fontSize, lineHeight: `${fontSize + 8}px` }
                      : undefined
                  }
                >
                  {choice.text}
                </span>
              </span>
              {/* Figma "Ellipse 3" (34 x 34), at the row's end. */}
              {!compact && (
                <span
                  aria-hidden
                  className="size-[34px] shrink-0 rounded-full"
                />
              )}
              <PointedLook pointed={pointed} />
            </motion.button>
          </div>
        );
        // A little after the check, so the rows have risen above the result panel by the time it jumps. Rows that fade away (`fadeOut`) don't bounce: nobody would see it.
        const row = bounceRight ? (
          <RightBounce key={choice.id} play={state === "correct" && !fadeOut} delay={0.2} radius={tight?.radius ?? 18} className="w-full">
            {plainRow}
          </RightBounce>
        ) : (
          plainRow
        );
        if (folding) {
          const gone = !!onlyPicked && checked && choice.id !== selectedId;
          return (
            <motion.div
              key={choice.id}
              initial={false}
              // Hidden overflow only while it folds or is folded (the row's shadow and its pick bounce reach past its box).
              animate={
                gone
                  ? { height: 0, opacity: 0, marginTop: 0, overflow: "hidden" }
                  : {
                      height: "auto",
                      opacity: 1,
                      marginTop: index === 0 ? 0 : gap,
                      transitionEnd: { overflow: "visible" },
                    }
              }
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              {row}
            </motion.div>
          );
        }
        return bounceIn ? (
          <BounceIn
            key={choice.id}
            index={index}
            shown={revealed}
            className="w-full"
          >
            {row}
          </BounceIn>
        ) : (
          row
        );
      })}
    </motion.div>
  );
}
