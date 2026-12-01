/** `/onboarding?step=` — the onboarding opened on one screen (the names are
 * OnboardingFlow's); no step is the splash. */
export const onboardingHref = (step?: string) =>
  step ? `/onboarding?step=${step}` : "/onboarding";

/** `/module/commands?step=` — one screen of the Command module (0 is its title screen, 1-16 the rest, or `review` / `complete`). */
export const commandsHref = (step: number | string) => `/module/commands?step=${step}`;

/**
 * A module's screen `step`: `/module/<id>?step=`, or, while a module is being played from its data
 * file (a page under `/kit/play/`), the same screen of that player — so a screen that sends the learner
 * on by itself (a recap) stays in the player.
 */
const screenHref = (id: string, step: number | "complete") => {
  const playing = typeof window !== "undefined" && window.location.pathname.startsWith("/kit/play/");
  return `${playing ? `/kit/play/${id}` : `/module/${id}`}?step=${step}`;
};

/** `/module/sequence?step=` — one screen of the Sequence module (1-based, or `complete`). */
export const sequenceHref = (step: number | "complete") => screenHref("sequence", step);

/** `/module/variable?step=` — one screen of the Variable module (0 is its title screen, 1-34 the rest, or `complete`). */
export const variableHref = (step: number | "complete") => `/module/variable?step=${step}`;

/** `/module/datatypes?step=` — one screen of the Data Types module (0 is its title screen, 1-30 the rest, or `complete`). */
export const datatypesHref = (step: number | "complete") => `/module/datatypes?step=${step}`;

/** `/module/operators?step=` — one screen of the Operators module (0 is its title screen, 1-40 the rest, or `complete`). */
export const operatorsHref = (step: number | "complete") => `/module/operators?step=${step}`;

/** `/module/conditions?step=` — one screen of the Conditions module (1-based, or `complete`). */
export const conditionsHref = (step: number | "complete") => screenHref("conditions", step);

/** `/energy?from=` — the battery's screen; `from` is where its cross returns to. */
export const energyHref = (from: string) => `/energy?from=${encodeURIComponent(from)}`;

/** The `from` of a URL's query, if it is a path on this site. */
const fromPath = (search: string) => {
  const from = new URLSearchParams(search).get("from");
  return from?.startsWith("/") && !from.startsWith("//") ? from : null;
};

/** The `from` of an `/energy` URL's query, if it is a path on this site. */
export const energyReturnPath = fromPath;

/** `/choose-character?from=` — where the learner picks their mentor; `from` is where Back and Choose return to. */
export const chooseCharacterHref = (from: string) => `/choose-character?from=${encodeURIComponent(from)}`;

/** The `from` of a `/choose-character` URL's query, if it is a path on this site. */
export const chooseCharacterReturnPath = fromPath;
