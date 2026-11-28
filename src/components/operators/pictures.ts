const SEQUENCE = "/images/sequence";
const COMMAND = "/images/level-two";
const LEVEL_ONE = "/images/level-one";
const ROOT = "/images";
const MODULE = "/images/operators-module";

/**
 * Every picture on an option or a card, as a stand-in from the Sequence and
 * Command modules until the module has art of its own: to use a real picture,
 * change that line (the file can sit in `public/images/operators/`). An idea
 * has the same picture wherever it appears (money is always the coins).
 */
export const P = {
  // Things in the scenes.
  money: `${ROOT}/coins.png`,
  chocolate: `${ROOT}/food.png`,
  student: `${LEVEL_ONE}/programmer.png`,
  teacher: `${LEVEL_ONE}/teacher.png`,
  person: `${ROOT}/run.png`,
  gift: `${ROOT}/box.png`,
  chair: `${COMMAND}/cube.png`,
  plant: `${ROOT}/tree.png`,
  notebook: `${ROOT}/statement.png`,
  pen: `${ROOT}/command.png`,
  bag: `${ROOT}/rock.png`,
  game: `${ROOT}/gem.png`,
  gate: `${ROOT}/stop.png`,
  computer: `${ROOT}/computer.png`,
  light: `${ROOT}/trafficSignal.png`,
  // The whole cards of "Have you tried these?": the picture and its name are in the image.
  cardMoney: `${MODULE}/example_card1.png`,
  cardChocolates: `${MODULE}/example_card2.png`,
  cardSpending: `${MODULE}/example_card3.png`,
  cardHeights: `${MODULE}/example_card4.png`,
  // The situations of "Explore the situations!".
  iconMoney: `${MODULE}/money-icon.png`,
  iconChocolate: `${MODULE}/chocolate_icon.png`,
  iconHeight: `${MODULE}/height_icon.png`,
  iconWallet: `${MODULE}/money_bag.png`,
  // Answers and ideas.
  think: `${SEQUENCE}/icon-think.svg`,
  order: `${SEQUENCE}/icon-order.svg`,
  actions: `${SEQUENCE}/icon-actions.svg`,
  goal: `${SEQUENCE}/icon-goal.svg`,
  random: `${SEQUENCE}/icon-random.svg`,
  repeat: `${SEQUENCE}/icon-repeat.svg`,
  short: `${SEQUENCE}/icon-short.svg`,
  unsure: `${SEQUENCE}/icon-unsure.svg`,
  letters: `${SEQUENCE}/icon-alphabet.svg`,
  idea: `${ROOT}/idea.png`,
  question: `${ROOT}/question.png`,
  star: `${ROOT}/star.png`,
  stop: `${ROOT}/stop.png`,
} as const;

export type Picture = keyof typeof P;

const OPERATOR_ICONS = "/animations/svg/operator-module";
const DATATYPE_ICONS = "/animations/svg/datatype-module";
const VARIABLE_ICONS = "/animations/svg/variable-module";

/**
 * The picture cards' icons (see `layout: "pictures"` in `OperatorsScreen`): the user's own files, from `operator-module/` first, then the
 * same ones the other modules use (`datatype-module/`, `variable-module/`) where this folder has none. An icon is a label of what the
 * answer names (the money, the chocolates, the operator), never a picture of the right answer: where an answer only describes an idea,
 * it has none.
 */
export const ICON = {
  money: `${OPERATOR_ICONS}/money.svg`,
  wallet: `${OPERATOR_ICONS}/spending money.svg`,
  chocolate: `${OPERATOR_ICONS}/chocolate.svg`,
  height: `${OPERATOR_ICONS}/height.svg`,
  calculate: `${OPERATOR_ICONS}/calculate.svg`,
  compare: `${OPERATOR_ICONS}/compare.svg`,
  subtract: `${OPERATOR_ICONS}/substraction.svg`,
  multiply: `${OPERATOR_ICONS}/multiply.svg`,
  divide: `${OPERATOR_ICONS}/division.svg`,
  items: `${OPERATOR_ICONS}/variables.svg`,
  // The folders of the other modules.
  add: `${VARIABLE_ICONS}/add.svg`,
  yes: `${VARIABLE_ICONS}/yes.svg`,
  no: `${VARIABLE_ICONS}/nothing.svg`,
  numbers: `${DATATYPE_ICONS}/numbers.svg`,
  integer: `${DATATYPE_ICONS}/intiger.svg`,
  float: `${DATATYPE_ICONS}/float.svg`,
} as const;

/**
 * A round coin with an operator's symbol on it, for the operators no icon file has (`//`, `%`, `**` and the comparisons): drawn here
 * as a small SVG (a data address, so there is no file to keep), in the colours of the folder's `multiply` / `division` coins.
 */
const coin = (symbol: string, fill: string, ink: string) => {
  const size = symbol.length > 2 ? 22 : symbol.length > 1 ? 28 : 38;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 76 76">` +
    `<circle cx="38" cy="38" r="34" fill="${fill}"/><circle cx="38" cy="38" r="34" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>` +
    `<text x="38" y="38" text-anchor="middle" dominant-baseline="central" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="${size}" fill="${ink}">${symbol.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

/** The arithmetic coins are peach-pink, the comparison coins lavender. */
const arithmeticCoin = (symbol: string) => coin(symbol, "#FFC9BC", "#8A2F1D");
const comparisonCoin = (symbol: string) => coin(symbol, "#CFC6F7", "#3B2E8F");

/** The icon of an operator, by its symbol. The ones the folders have are their files, the rest are coins. */
export const OPERATOR_ICON = {
  "+": ICON.add,
  "-": ICON.subtract,
  "*": ICON.multiply,
  "/": ICON.divide,
  "//": arithmeticCoin("//"),
  "%": arithmeticCoin("%"),
  "**": arithmeticCoin("^"),
  "==": comparisonCoin("=="),
  "!=": comparisonCoin("!="),
  ">": comparisonCoin(">"),
  "<": comparisonCoin("<"),
  ">=": comparisonCoin(">="),
  "<=": comparisonCoin("<="),
  "=": comparisonCoin("="),
} as const;
