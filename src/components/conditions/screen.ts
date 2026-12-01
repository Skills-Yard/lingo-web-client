/**
 * The Conditions module's screens are built from the same parts as the
 * Operators and Data Types modules': a screen is a title and stages (a
 * question, or something to do), see `components/datatypes/screen.ts` and
 * `components/operators/screen.ts`.
 */
import type { ScreenDef as OperatorsScreenDef } from "@/components/operators/screen";

export { parseTitle } from "@/components/operators/screen";
export type { InteractionApi, InteractionStage, Option, QuizStage, Stage, VisualContext } from "@/components/operators/screen";

/**
 * The module's own icons. They are exported at the size the design draws them, so a question whose answers all use them draws each at its
 * own size (see `ConditionsScreen`). `/images` is cached for a day (next.config.ts): give a replaced file a new name or a `?v=`.
 */
export const OWN_ART = "/images/conditions";

/**
 * Whether an answer's icon is one of the drawn icon files (the module's own PNGs, or the SVG icon folders: `condition-module/` and the
 * few borrowed from the other modules'): a question whose answers all are draws them the design's way (rows 76 px with the icon at 52 px,
 * tiles with the art at its own size), not as the stand-in pictures the older answers have.
 */
export const isDrawnIcon = (icon: string) => icon.startsWith(OWN_ART) || icon.startsWith("/animations/svg/") || icon.startsWith("data:");

/** A screen. With `finish: "gem"`, going on from its last stage opens the gem popup (then the module goes on to the next screen). */
export type ScreenDef = OperatorsScreenDef & { finish?: "gem" };
