import { createAdaptiveFlow } from "@/lib/adaptiveFlow";
import { conditionsHref } from "@/lib/routes";
import { answeredClean, missedStage, struggled } from "./conditionsScore";

/** The Conditions module's screens, for its progress bar: the PDF's 38 screens, one step each. */
export const CONDITIONS_STEPS = 38;

/** Its place on the level path. */
export const CONDITIONS_LEVEL = 6;

/** Whether `step` (the URL's) is one of the module's screens (0 is its title screen). */
export const isConditionsStep = (step: string) => step === "complete" || (/^\d+$/.test(step) && Number(step) >= STEP.intro && Number(step) <= CONDITIONS_STEPS);

/**
 * Where each screen sits in the module (`/module/conditions?step=`): the PDF's screen numbers. The title screen "Let's Learn Conditions" is 0,
 * before them, so every other screen keeps its number.
 */
export const STEP = {
  intro: 0,
  why: 1,
  whatIs: 2,
  trueFalse: 3,
  infoVsCondition: 4,
  construct: 5,
  positiveMeaning: 6,
  positiveCondition: 7,
  negative: 8,
  equal: 9,
  notEqual: 10,
  atLeast: 11,
  atMost: 12,
  evenIdea: 13,
  remainder: 14,
  odd: 15,
  challenge: 16,
  twoRequirements: 17,
  andTable: 18,
  orClass: 19,
  orTable: 20,
  andVsOr: 21,
  range: 22,
  inclusive: 23,
  firstIncluded: 24,
  bothExcluded: 25,
  outside: 26,
  reverse: 27,
  notPython: 28,
  notComparison: 29,
  marksAttendance: 30,
  alternatives: 31,
  groups: 32,
  workshop: 33,
  boundaryBug: 34,
  andOrBug: 35,
  designer: 36,
  toolkit: 37,
  next: 38,
} as const;

/**
 * What a screen needs for a strong learner to skip it: every screen listed was
 * answered right the first time with no hint. A screen that was itself skipped
 * counts as answered (it was skipped because the ones before it were).
 */
const SKIPS: Readonly<Record<number, readonly number[]>> = {
  [STEP.negative]: [STEP.positiveCondition],
  [STEP.notEqual]: [STEP.equal],
  [STEP.atMost]: [STEP.atLeast],
  [STEP.odd]: [STEP.remainder],
  [STEP.andVsOr]: [STEP.andTable, STEP.orTable],
  [STEP.bothExcluded]: [STEP.firstIncluded],
  [STEP.notComparison]: [STEP.notPython],
  [STEP.andOrBug]: [STEP.boundaryBug],
};

const cleanRight = (step: number): boolean => answeredClean(step) || (SKIPS[step]?.every(cleanRight) ?? false);

/** The challenge: trouble with the first two (divisibility) goes back to the remainder screen, trouble with the last two (comparisons) to the positive-number condition. */
const challengeDetour = () => {
  if ([0, 1].some((stage) => missedStage(STEP.challenge, stage))) return STEP.remainder;
  if ([2, 3].some((stage) => missedStage(STEP.challenge, stage))) return STEP.positiveCondition;
  return undefined;
};

const flow = createAdaptiveFlow({
  steps: CONDITIONS_STEPS,
  hrefOf: conditionsHref,
  home: "/level",
  skips: SKIPS,
  detours: {
    [STEP.trueFalse]: STEP.whatIs,
    [STEP.infoVsCondition]: STEP.whatIs,
    [STEP.construct]: STEP.infoVsCondition,
    [STEP.positiveCondition]: STEP.positiveMeaning,
    [STEP.negative]: STEP.positiveCondition,
    [STEP.equal]: STEP.positiveCondition,
    [STEP.notEqual]: STEP.equal,
    [STEP.atLeast]: STEP.positiveCondition,
    [STEP.atMost]: STEP.atLeast,
    [STEP.remainder]: STEP.evenIdea,
    [STEP.odd]: STEP.remainder,
    [STEP.challenge]: challengeDetour,
    [STEP.andTable]: STEP.twoRequirements,
    [STEP.orClass]: STEP.andTable,
    [STEP.orTable]: STEP.orClass,
    [STEP.andVsOr]: STEP.andTable,
    [STEP.inclusive]: STEP.range,
    [STEP.firstIncluded]: STEP.inclusive,
    [STEP.bothExcluded]: STEP.firstIncluded,
    [STEP.outside]: STEP.orTable,
    [STEP.notPython]: STEP.reverse,
    [STEP.notComparison]: STEP.notPython,
    [STEP.marksAttendance]: STEP.inclusive,
    [STEP.alternatives]: STEP.orTable,
    [STEP.groups]: STEP.marksAttendance,
    [STEP.workshop]: STEP.groups,
    [STEP.boundaryBug]: STEP.inclusive,
    [STEP.andOrBug]: STEP.andVsOr,
    [STEP.designer]: STEP.workshop,
  },
  cleanRight,
  struggled,
  detourKey: "lingo.conditions-detour",
  detouredKey: "lingo.conditions-detoured",
});

/** Where the main button goes after screen `step`: the next one, a repeat skipped for a strong learner, or back (once) to the screen that taught the idea for one who struggled. */
export const conditionsNext = flow.next;

/** Where the Back arrow goes from screen `step`: the first screen goes back to the title screen, which goes to the path. */
export const conditionsPrevious = (step: number) => (step <= STEP.intro ? "/level" : step === STEP.why ? conditionsHref(STEP.intro) : flow.previous(step));

/** Forgets the pending detour (the module starts over). */
export const resetConditionsFlow = flow.reset;
