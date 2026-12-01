import { CARD_TINTS } from "@/components/kit/content/from-variable/quiz";
import { ICON, OPERATOR_ICON, P } from "./pictures";
import type { Option, QuizStage } from "./screen";

/** Answers: an id for each (their place), their words and a picture. */
export const options = (rows: readonly (readonly [string, string])[]): Option[] => rows.map(([text, icon], index) => ({ id: String(index), text, icon }));

/** The id of the answer at `index`. */
export const at = (index: number) => String(index);

/** Pictures for answers that mustn't hint at which is right. */
const NEUTRAL = [P.order, P.actions, P.goal, P.short] as const;
export const neutral = (texts: readonly string[]): Option[] => options(texts.map((text, index) => [text, NEUTRAL[index % NEUTRAL.length]] as const));

/** Two answers, Yes and No. */
export const yesNo = (): Option[] =>
  options([
    ["Yes.", P.goal],
    ["No.", P.short],
  ]);

/** True and False. */
export const trueFalse = (): Option[] =>
  options([
    ["True", P.goal],
    ["False", P.short],
  ]);

/**
 * Picture cards (`layout: "pictures"`, the Data Types module's two, three or four tinted cards, each an icon over its word): the
 * answer's words, its icon (`ICON` / `OPERATOR_ICON`) and the tint it has at rest.
 */
type Tint = keyof typeof CARD_TINTS;
export type CardRow = readonly [text: string, icon: string, tint: Tint];
export const cards = (rows: readonly CardRow[]): Option[] => rows.map(([text, icon, tint], index) => ({ id: String(index), text, icon, tint: CARD_TINTS[tint] }));

/** Cards that all stand for the same thing (the money, the chocolates): one icon and tint, the words differ. */
export const cardsOf = (icon: string, tint: Tint, texts: readonly string[]): Option[] => cards(texts.map((text) => [text, icon, tint] as const));

/** The same answers, their words untouched, as picture cards: one `icon` and `tint` for all, or one each by their place. */
export const dress = (answers: readonly Option[], icon: string | readonly string[], tint: Tint | readonly Tint[]): Option[] =>
  answers.map((answer, index) => ({
    ...answer,
    icon: typeof icon === "string" ? icon : icon[index],
    tint: CARD_TINTS[typeof tint === "string" ? tint : tint[index]],
  }));

/** Each operator has the same tint wherever it is a card. */
const OPERATOR_TINT: Readonly<Record<keyof typeof OPERATOR_ICON, Tint>> = {
  "+": "green",
  "-": "pink",
  "*": "lavender",
  "/": "blue",
  "//": "cream",
  "%": "orange",
  "**": "lavender",
  "==": "green",
  "!=": "pink",
  ">": "blue",
  "<": "orange",
  ">=": "lavender",
  "<=": "cream",
  "=": "cream",
};

/** Cards that are operators: each one's symbol (its icon) and its words. */
export const operatorCards = (rows: readonly (readonly [symbol: keyof typeof OPERATOR_ICON, text: string])[]): Option[] =>
  cards(rows.map(([symbol, text]) => [text, OPERATOR_ICON[symbol], OPERATOR_TINT[symbol]] as const));

/** Yes and No as picture cards. */
export const yesNoCards = (): Option[] =>
  cards([
    ["Yes", ICON.yes, "green"],
    ["No", ICON.no, "pink"],
  ]);

/** True and False as picture cards. */
export const trueFalseCards = (): Option[] =>
  cards([
    ["True", ICON.yes, "green"],
    ["False", ICON.no, "pink"],
  ]);

export const quiz = (stage: Omit<QuizStage, "kind">): QuizStage => ({ kind: "quiz", ...stage });

/** A question whose answers are picture cards: two side by side, three across or four two by two. */
export const cardQuiz = (stage: Omit<QuizStage, "kind" | "layout">): QuizStage => quiz({ ...stage, layout: "pictures" });

/** The wrong-answer help used where nothing more specific fits. */
export const LOOK_AGAIN = "Look at the numbers again, and think about what happens to them.";
