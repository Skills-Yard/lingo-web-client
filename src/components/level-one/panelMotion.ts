/**
 * How the result sheet moves, in one place: everything that lifts with it (a question's answers, the picture they hang
 * under, the room the picture stands in) takes the same motion from the same moment, so the sheet never runs into what it
 * is making room for, and nothing is left behind or ahead of it.
 */

/** The result sheet's spring (`FeedbackPanel`). What moves with a framer-motion value (`y`) uses it as it is. */
export const PANEL_SPRING = { type: "spring", stiffness: 360, damping: 32 } as const;

/**
 * The same spring as a CSS transition of `property`, for what moves by its own `top`, `bottom`, `height` or `padding` (a
 * CSS length, a `calc()`, which framer-motion does not animate). `--panel-ease` is that spring drawn as an easing curve
 * and `--panel-lift` its length (see `globals.css`, where an older browser gets a close curve instead); there is no
 * delay, so it sets off with the sheet, up (a check) and back down (try again) alike.
 */
export const panelLift = (property: string) => `${property} var(--panel-lift) var(--panel-ease)`;

/** `panelLift` for a Tailwind `transition-[...]` class: the sheet's own duration and curve. */
export const PANEL_LIFT_CLASS = "duration-(--panel-lift) ease-(--panel-ease)";
