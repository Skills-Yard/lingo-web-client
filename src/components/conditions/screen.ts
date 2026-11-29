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

/** A screen. With `finish: "gem"`, going on from its last stage opens the gem popup (then the module goes on to the next screen). */
export type ScreenDef = OperatorsScreenDef & { finish?: "gem" };
