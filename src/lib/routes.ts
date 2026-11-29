/** `/onboarding?step=` — the onboarding opened on one screen (the names are
 * OnboardingFlow's); no step is the splash. */
export const onboardingHref = (step?: string) =>
  step ? `/onboarding?step=${step}` : "/onboarding";

/** `/module/commands?step=` — one screen of the Command module (0 is its title screen, 1-16 the rest, or `review` / `complete`). */
export const commandsHref = (step: number | string) => `/module/commands?step=${step}`;

/** `/module/sequence?step=` — one screen of the Sequence module (1-based, or `complete`). */
export const sequenceHref = (step: number | "complete") => `/module/sequence?step=${step}`;

/** `/module/variable?step=` — one screen of the Variable module (0 is its title screen, 1-34 the rest, or `complete`). */
export const variableHref = (step: number | "complete") => `/module/variable?step=${step}`;

/** `/module/datatypes?step=` — one screen of the Data Types module (0 is its title screen, 1-30 the rest, or `complete`). */
export const datatypesHref = (step: number | "complete") => `/module/datatypes?step=${step}`;

/** `/module/operators?step=` — one screen of the Operators module (0 is its title screen, 1-40 the rest, or `complete`). */
export const operatorsHref = (step: number | "complete") => `/module/operators?step=${step}`;

/** `/module/conditions?step=` — one screen of the Conditions module (0 is its title screen, 1-38 the rest, or `complete`). */
export const conditionsHref = (step: number | "complete") => `/module/conditions?step=${step}`;

/** `/energy?from=` — the battery's screen; `from` is where its cross returns to. */
export const energyHref = (from: string) => `/energy?from=${encodeURIComponent(from)}`;

/** The `name` of a URL's query, if it is a path on this site. */
const queryPath = (name: string) => (search: string) => {
  const path = new URLSearchParams(search).get(name);
  return path?.startsWith("/") && !path.startsWith("//") ? path : null;
};

/** The `from` of an `/energy` URL's query, if it is a path on this site. */
export const energyReturnPath = queryPath("from");

/**
 * `/choose-character?from=&back=` — where the learner picks their mentor; "Choose …" goes to `from`. Back goes to `back`, or to `from`
 * when there is none (the battery's menu returns to where it was opened; a module's start goes on to the module, or back to the path).
 */
export const chooseCharacterHref = (from: string, back?: string) =>
  `/choose-character?from=${encodeURIComponent(from)}${back ? `&back=${encodeURIComponent(back)}` : ""}`;

/** The `from` of a `/choose-character` URL's query, if it is a path on this site. */
export const chooseCharacterReturnPath = queryPath("from");

/** The `back` of a `/choose-character` URL's query, if it is a path on this site. */
export const chooseCharacterBackPath = queryPath("back");
