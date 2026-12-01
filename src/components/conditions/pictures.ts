import { ICON, OPERATOR_ICON } from "@/components/operators/pictures";

const FOLDER = "/animations/svg/condition-module";

/**
 * The Conditions module's icons: the user's own files in `public/animations/svg/condition-module/`, then (`OTHER`) the few the other
 * modules' folders have for what this one has none (yes / no ticks, a person, the operator coins, the scales). An icon is a label of
 * what an answer or a card names (the marks, the age, the account, "greater than zero"); where an answer only describes an idea it
 * has the icon of what the idea is about. The same idea has the same icon wherever it appears.
 *
 * The files are SVGs that carry their picture as an embedded image (1-1.7 MB each): they are drawn at 40-90 px.
 */
export const COND = {
  // Numbers and zero.
  greaterThanZero: `${FOLDER}/Greater-than-zero.svg`,
  greaterThanZeroUp: `${FOLDER}/greater-than-zero-2.svg`,
  lessThanZero: `${FOLDER}/less-than-zero.svg`,
  smallerThanZeroDown: `${FOLDER}/smaller-than-zero.svg`,
  equalToZero: `${FOLDER}/equal-to-zero.svg`,
  zero: `${FOLDER}/zero.svg`,
  afterZeroRight: `${FOLDER}/after-zero-right.svg`,
  beforeZeroLeft: `${FOLDER}/before-zero-left.svg`,
  equal: `${FOLDER}/equal.svg`,
  // Information: the marks, the age, the account, a number, a name, the school, the data.
  mark40: `${FOLDER}/mark-40.svg`,
  mark85: `${FOLDER}/mark-85.svg`,
  markBelow40: `${FOLDER}/mark-bellow-40.svg`,
  mark88: `${FOLDER}/mark-88.svg`,
  age17: `${FOLDER}/age-17.svg`,
  accountActive: `${FOLDER}/account-active.svg`,
  number12: `${FOLDER}/number-12.svg`,
  nameValue: `${FOLDER}/name-value.svg`,
  school: `${FOLDER}/school.svg`,
  data: `${FOLDER}/data.svg`,
  stores: `${FOLDER}/stores.svg`,
  // The raised chips: the answers True and False, "Next", and the hidden result "?".
  trueChip: `${FOLDER}/true.svg`,
  falseChip: `${FOLDER}/false.svg`,
  nextChip: `${FOLDER}/next.svg`,
  questionChip: `${FOLDER}/question-mark.svg`,
} as const;

/** From the other modules' folders, where this folder has nothing for it. */
export const OTHER = {
  /** The green tick and the red cross (the Variable module's), for Yes / No and True / False cards. */
  yes: ICON.yes,
  no: ICON.no,
  /** "And" is "both": the green plus. */
  both: ICON.add,
  /** "Or" is "one of two": the Data Types module's mixed-kinds picture. */
  either: "/animations/svg/datatype-module/different.svg",
  /** A person (the Variable module's name label). */
  person: "/animations/svg/variable-module/name-lable.svg",
  /** A calendar. */
  calendar: "/animations/svg/datatype-module/age.svg",
  /** Counts and numbers. */
  numbers: ICON.numbers,
  /** The scales, for comparing. */
  compare: ICON.compare,
  /** Sharing out: the division coin. */
  share: ICON.divide,
  /** Chocolates, the sweets. */
  sweets: ICON.chocolate,
  /** A plate of food (the Operators module's stand-in). */
  food: "/images/food.png",
} as const;

/** The coin of a comparison or arithmetic operator, drawn in code (see the Operators module's `OPERATOR_ICON`). */
export const COIN = OPERATOR_ICON;
