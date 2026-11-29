import { RuntimeLoader } from "@rive-app/canvas";
import riveCanvas from "@rive-app/canvas/package.json";

/**
 * Point the Rive runtime at a same-origin copy of its WebAssembly binary.
 *
 * By default `@rive-app/canvas` downloads `rive.wasm` (~1.9 MB) from
 * unpkg.com the first time a canvas mounts. That third-party DNS + TLS +
 * fetch round-trip is the main reason the first Rive animation is slow to
 * appear. Serving the binary from `/public` lets it download in parallel
 * with the rest of the page, stay in the browser/CDN cache, and skip the
 * cross-origin hop.
 *
 * Keep `public/rive/*.wasm` in sync with the installed `@rive-app/canvas`
 * version (currently 2.50.0) — re-copy from `node_modules` on upgrade.
 *
 * The URLs carry that version (`?v=`) because `next.config.ts` lets the browser
 * keep everything under `/rive/` for a year without asking again: with the same
 * URL after an upgrade, a browser that had the old binary kept it, and the new
 * runtime refused it ("WebAssembly.instantiate(): Import #0 "a": module is not
 * an object or function"). A new version is a new URL, so the binary and the
 * runtime that loads it are always a pair. Use `RIVE_WASM_URL` for any preload.
 */
export const RIVE_WASM_URL = `/rive/rive.wasm?v=${riveCanvas.version}`;
const WASM_FALLBACK_URL = `/rive/rive_fallback.wasm?v=${riveCanvas.version}`;

/**
 * Source for the reward-screen animation. Kept here so the component that
 * renders it and the flow that preloads it can never drift apart.
 */
export const REWARD_RIVE_SRC = "/animations/mera_updated_box.riv";

/**
 * The home screen's live platform: the slab Hex stands on. It is the
 * "PathBuilding" artboard in `hex.riv`, playing `PathBuilding_SM` on load.
 */
export const LIVE_PLATFORM = {
  artboard: "PathBuilding",
  stateMachine: "PathBuilding_SM",
  width: 88,
  height: 54,
} as const;

/**
 * One piece of the road on the level screen (`/level`): "LadderPath" (was "Artboard", renamed 2026-11-26) of `progressBar.riv` (72x58, `State Machine 1`), the
 * isometric slab that runs from one level's tile to the next. It replaces `grid-road.svg`. The number `pathState` on its view
 * model (`StreakTickUnused`, which also has `day1`-`day7`, `streak` and `start`, none of them used here) turns it: 0 runs
 * down to the right (the picture `grid-road.svg` has mirrored), 1 runs down to the left (as the svg is). The slab is drawn
 * past the artboard's own edges (about 3-4 artboard px each side) and the file draws an opaque dark rectangle over the
 * artboard (see `RoadArt`). Both measured on 2026-11-19 in headless Chrome.
 *
 * `caps`, per `pathState`: the middle of the slab's two ends (the short edges of its top face), in artboard px, `start` the
 * upper one. The slab is a parallelogram on the isometric axes (its long edges run at slope 0.6, like the tiles' edges), about
 * 82 long and 14.8 across, with a side face 4.6 thick under its lower long edge. Read off the extreme points of the top face
 * (the corners) when drawn at 8x: pathState 0 has the corners (10.13, 1.25), (-2.63, 8.75), (80.38, 43.5), (67.5, 50.75),
 * pathState 1 (66.63, 1.25), (79.5, 8.75), (-3.63, 43.63), (8.63, 51.13).
 */
export const LEVEL_ROAD = {
  src: "/animations/progressBar.riv",
  artboard: "LadderPath",
  stateMachine: "State Machine 1",
  property: "pathState",
  width: 72,
  height: 58,
  state: { downRight: 0, downLeft: 1 },
  caps: [
    { start: { x: 3.75, y: 5 }, end: { x: 73.94, y: 47.125 } },
    { start: { x: 73.07, y: 5 }, end: { x: 2.5, y: 47.38 } },
  ],
} as const;

/**
 * The `.riv` for every Robu instance in the module 1 instructions-intro
 * flows — both the current branch's own (`src/components/instructions-intro`)
 * and its `-himanshu` counterpart (used by `/module1/review` and
 * `/module1/combined` to compare designs — both render the same Orbi rig, so
 * that comparison is of the layout/copy differences only) — RobuMascot (the
 * single persistent mascot that glides between every screen's anchor: its
 * boot-up intro sequence plays once, then settles into Robu's ambient idle
 * loop) and every standalone `<RobuEyeBlink>` / `<RobuReaction>` alike.
 *
 * "Artboard 1" / "Robu-StateMachine" rig — same artboard, state machine and
 * clip names as the earlier `orbi_part2.riv`. The onboarding flow uses the
 * fox rigs below instead (`ROBU_RIVE_SRC` / `HEX_RIVE_SRC`).
 */
export const ORBI_RIVE_SRC = "/animations/orbi_final.riv";

/**
 * The fox rig used by the onboarding flow's splash and notification fox
 * (`OnboardingSplash`).
 *
 * `-3`: adds a second, separate state machine ("splash screen") that drives
 * Robu's boot-up sequence on its own — internally chaining its own
 * "mouth idle " -> "mouth idle to hi " -> "hi " -> "mouth hi to idle " ->
 * "mouth idle "/"idle " clips, the same automatic (no-input) transition
 * pattern the original rig's single state machine used to use for its own
 * boot chain. RobuMascot now plays *that* state machine at mount instead of
 * the raw "hi " clip; "hi " itself moved to the greeting wave (see
 * useGreetingOverlay) that plays once screen 1's bubble shows. Every other
 * clip/artboard name is unchanged from the previous file.
 *
 * `-4`: renames the default state machine "State Machine 1" -> "Idle state"
 * and adds "laptop idle" / "tail idle" clips; "splash screen" and every clip
 * name the components play are unchanged from `-3`.
 *
 * `-5`: renames the talking clip "speak " -> "speak" (no trailing space) and
 * makes it the "Idle state" state machine's mouth-layer entry state; every
 * other clip/state-machine name is unchanged from `-4`.
 *
 * `-8`: adds the laptop clips ("laptop idle", "laptop taking out ",
 * "laptop typing ", "tail typing", "Excitement ") and the "laptop idle" /
 * "laptop_typing " state machines — see OnboardingFox's FoxPose. Every
 * earlier clip/state-machine name is unchanged from `-5`.
 *
 * `-9`: same clips as `-8`; renames the state machines to "laptop" (laptop
 * idle) and "excitement" (Excitement, then taking the laptop out after
 * 2.37s). Neither has inputs and "excitement"'s body layer has no entry
 * transition, so OnboardingFox still plays those clips directly.
 */
export const ROBU_RIVE_SRC = "/animations/foxi-9.riv";

/**
 * The old two-theme Robu rig — kept only for the unused legacy copy in
 * `instructions-intro-robu-position-heading-consistency` (not routed from
 * any page). Both `instructions-intro` and `instructions-intro-himanshu` use
 * `ORBI_RIVE_SRC` above instead.
 */
export const ROBU_RIVE_SRC_LIGHT = "/animations/robu_dark.riv";
export const ROBU_RIVE_SRC_DARK = "/animations/foxi.riv";

/** Pick Robu's `.riv` for the given theme — see `ROBU_RIVE_SRC_LIGHT`/`_DARK`. */
export function getRobuRiveSrc(theme: "light" | "dark"): string {
  return theme === "dark" ? ROBU_RIVE_SRC_DARK : ROBU_RIVE_SRC_LIGHT;
}

let configured = false;

/**
 * Register the local WASM URLs with Rive's global loader. Safe to call
 * repeatedly and from any component — only the first call has an effect,
 * and it must run before the first `useRive()` mounts.
 */
export function configureRiveRuntime(): void {
  if (configured) return;
  configured = true;

  RuntimeLoader.setWasmUrl(RIVE_WASM_URL);
  RuntimeLoader.setWasmFallbackUrl(WASM_FALLBACK_URL);
}

/**
 * `sequence.riv`, the Sequence module's bedroom: one artboard, whose view model
 * `BedroomScene` has a trigger for each thing the boy does and `darkTheme` for the
 * room's own dark look. A trigger plays in about `triggerGapMs`, and two fired
 * together may drop one, so they are played one at a time. The art carries on
 * below the artboard (the rest of the rug and floor), and isn't clipped there.
 */
export const SEQUENCE_ROOM = {
  src: "/animations/sequence.riv",
  artboard: "BedroomRoom",
  stateMachine: "Bedroom_SM",
  width: 390,
  height: 306,
  darkProperty: "darkTheme",
  triggerGapMs: 900,
  trigger: {
    wearSocks: "wearSocks",
    wearShoes: "wearShoes",
    wearShoesNoSocks: "wearShoesNoSocks",
    shoesThenTrySocks: "shoesThenTrySocks",
    happy: "happy",
    reset: "reset",
  },
} as const;

/**
 * The Variable module's scenes: three more artboards of `sequence.riv` (390x306 each),
 * each with its own background and a state machine that carries on by itself. Their
 * data (the view model each artboard binds) is written by `variableHost`:
 *
 * - `trek` ("VAR_TrekScene", the backdrop of every screen without a scene of its own):
 *   `thirsty`, `noWater` and `thinking` are booleans; `cheer` (a right answer) and
 *   `drinkHint` (a wrong one) are triggers.
 * - `bottle` ("VAR_Bottle", screens 5, 7, 8, 10, 11): `capOpen` opens the cap, `level` is the
 *   water in ml (0-1000), `pouring` plays the stream, `showLabel` draws the amount.
 * - `names` ("VAR_Names", screen 12): `showLabels` puts the names on the bottles and the
 *   `shuffle` trigger mixes them up (4.5s).
 * - `items` ("VAR_Items", screen 4): the water bottle, football, notebook and lunchbox;
 *   `pick` 1-4 lights one up (0 none) and `correct` / `wrong` mark the picked one.
 * - `shop` ("VAR_Shop", screens 18-21): a counter with a notebook (₹50), a pen (₹20) and,
 *   with `showEraser`, an eraser (₹10). `highlight` 1-3 lights notebook / pen / eraser (0
 *   none), `showNames` labels them, `showTotal` shows the Total board (`total`). The
 *   triggers: `calc` adds the notebook and pen, `calcAll` all of them, `correct` / `wrong`
 *   mark the items.
 * - `wallet` ("VAR_Wallet", screens 22-25): a wallet whose "Pocket money" card (`showCard`)
 *   shows `balance`; `receive` / `spend` fly notes in / out with a "+" / "−" `amount` tag,
 *   and `showToy` brings the toy car with its `amount` tag.
 */
export const VARIABLE_SCENES = {
  src: SEQUENCE_ROOM.src,
  width: 390,
  height: 306,
  trek: { artboard: "VAR_TrekScene", stateMachine: "Trek_SM" },
  bottle: { artboard: "VAR_Bottle", stateMachine: "Bottle_SM", capOpenSeconds: 0.7, pourSeconds: 1, capacity: 1000 },
  names: { artboard: "VAR_Names", stateMachine: "Names_SM" },
  /** The chapter's wrap-up ("VAR_Complete"): the idea in the middle with the things the chapter used around it; `focus` 1-5 puts one of them forward, and `celebrate` is a trigger. */
  complete: { artboard: "VAR_Complete", stateMachine: "Complete_SM" },
  /** The little app on a phone ("VAR_MiniApp"): its `title`, up to three `name` / `val` fields and a result, with `highlight` 1-4 lighting a part. */
  miniApp: { artboard: "VAR_MiniApp", stateMachine: "MiniApp_SM" },
  /** The classroom and its attendance board ("VAR_Classroom"): `total`, `present`, `highlight` 1-3 lights a row of the board. */
  classroom: { artboard: "VAR_Classroom", stateMachine: "Class_SM" },
  /** Two variable cards side by side ("VAR_VarCard"): `name1` / `val1` and `name2` / `val2`. */
  varCard: { artboard: "VAR_VarCard", stateMachine: "VarCard_SM" },
  items: { artboard: "VAR_Items", stateMachine: "Items_SM" },
  shop: { artboard: "VAR_Shop", stateMachine: "Shop_SM" },
  wallet: { artboard: "VAR_Wallet", stateMachine: "Wallet_SM" },
} as const;

/**
 * The Data Types module's scenes: eight more artboards of `sequence.riv` (390x306 each, the `DT_` ones and the
 * wrap-up), each with its own state machine and a view model that `datatypesHost` writes. None of them takes taps:
 * the screens drive them. Each of the seven `DT_` ones has `highlight` (lights one thing up) and the triggers
 * `correct` / `wrong` (a green / red glow with a tick / cross on the picture), and all but the sorting lab have
 * `mode` (which of its pictures is up, from 0). The wrap-up (`complete`) has only `focus` and `celebrate`.
 *
 * What `mode` shows (the screens in brackets are the ones that use it):
 * - `info` ("DT_A01_InfoExplorer"): 0 and 1 the event form (screens 1 and 2; `field` 1-4 lights Name / Age /
 *   Height / Permission, `fill` 1-4 writes Aarav / 12 / 148.5 cm / Yes in), 2 eight values over three empty
 *   groups, 3 the groups filled, 4 and up the empty school yard.
 * - `numbers` ("DT_A02_NumberLab"): 0 three counts, 1 four values, 2 a number line, 3 a ruler, 4 two bins.
 * - `strings` ("DT_A03_StringDiscovery"): 0 the student list, then text examples and 12 against "12".
 * - `boolean` ("DT_A04_Boolean"): 0 the attendance card, 1 four yes / no cards, 2 TRUE / FALSE and three flags,
 *   3 the four types (tap to open), 4 a record with a type on each field.
 * - `build` ("DT_A05_BuildWithData"): 0 the shopping app, 1 Aarav's info over four type bins, 2 the weather app.
 * - `mastery` ("DT_A06_DebugMastery"): 0 the student record, 1 the player profile, 2 a value over the four types,
 *   3 an app over the four types (what it takes is in `MASTERY`).
 * - `sorting` ("DT_SortingLab"): a belt of four values over four bins (no `mode`).
 *
 * What the other numbers do (all numbers, 0 = off; read off the file, see `SCENE_MODE` for the modes):
 * - `info`, mode 2: `card1`-`card8` is the group (0 on the shelf, 1-3 a group) each value sits in, in the order 12, 25,
 *   40, Aarav, Mia, Kabir, 148.5, 165.2. Mode 3: `open1`-`open3` outlines a group and names it (Quantities, Names, ...).
 *   Modes 0 and 1: `field` outlines one row of the form, `fill` n writes the first n rows in (so 4 fills them all).
 * - `numbers`, mode 1: `sel1`-`sel4` glows a value (12 students, 25 tickets, 148.5 cm, 36.7 kg), `split` 1 sorts them
 *   into Whole numbers / Decimal parts. Mode 3: `measure` 1 runs the tape up the two heights. Mode 4: `card1`-`card6` is the bin
 *   (1 Integer, 2 Float, 0 on the shelf) of 15, 25.5, 100, 9.75, 0, 42.8; `hint` 1 puts a magnifier on `hintValue` (a string).
 * - `strings`, mode 0: `list` shows the first n students (0 shows all four). Mode 1: `sel1`-`sel6` glows a card (Aarav,
 *   Class 6A, Delhi, SY001, Welcome to Learny!, 9876543210), `rev1`-`rev5` hangs a tag on it, `quotes` 1 puts quote marks on
 *   the text, `ident` 1 tags the two ids. Mode 2: `step` 1 the 12 on the calculator and "12" on the screen, 2 the sum
 *   12 + 3 = 15, 3 the text "12" + "3" = "123".
 *   The words on the pictures are text runs with no names (so no data field and no `setTextRunValue`): a screen changes
 *   one by its place in the artboard (`STRINGS_EXAMPLE_TEXT`), see `SceneTexts`.
 * - `boolean`, mode 1: `s1`-`s4` switches a card on (Present, Paid, Logged in, On). Mode 2: `bsel` 1 / 2 outlines TRUE / FALSE.
 *   Mode 3: `open1`-`open4` opens a type card (Integer, Float, String, Boolean). Mode 4: `m1`-`m4` puts a card in its
 *   own bin (Age, Student ID, Height, Is_present).
 * - `sorting` (no mode): `val1`-`val4` (strings) are the four values on the belt, left to right (25, 148.5, "Aarav", True
 *   as the file has them). `drop1`-`drop4` is the bin each one has dropped into (1 Integer, 2 Float, 3 String, 4 Boolean, the bins
 *   left to right; 0 on the belt), and a value can be dropped into a wrong bin. `highlight` n (1-4) glows bin n when `correct` plays.
 *   `run` plays the belt again.
 * - `build`, mode 0: `n1` / `n2` 1 sends a price into "Calculate a total"; `n3` 2 sends the name into "Display
 *   information" (`n3` 1 would put it in the total box, over the prices); `total` 1 adds the "Total 70" tag. Mode 1: `p1`-`p5` is the bin of each card (1 Integer, 2 Float, 3 String, 4 Boolean; 0 on
 *   the shelf), in the order Name, Age, Height, Is_present, Student ID. Mode 2: `t1`-`t4` is the type on each field
 *   (the same numbers; City, Temperature, Rainy days, Is raining?), `vals` 1 fills the phone and the fields with Delhi,
 *   28.5, 3 and False, `boot` 1 puts a tick on the phone.
 */
export const DATATYPES_SCENES = {
  src: SEQUENCE_ROOM.src,
  width: 390,
  height: 306,
  info: { artboard: "DT_A01_InfoExplorer", stateMachine: "A01_SM" },
  numbers: { artboard: "DT_A02_NumberLab", stateMachine: "A02_SM" },
  strings: { artboard: "DT_A03_StringDiscovery", stateMachine: "A03_SM" },
  boolean: { artboard: "DT_A04_Boolean", stateMachine: "A04_SM" },
  build: { artboard: "DT_A05_BuildWithData", stateMachine: "A05_SM" },
  mastery: { artboard: "DT_A06_DebugMastery", stateMachine: "A06_SM" },
  sorting: { artboard: "DT_SortingLab", stateMachine: "SortLab_SM" },
  /** The chapter's wrap-up ("VAR_Complete 2", the Data Types one of the four `VAR_Complete` artboards): the idea in the middle with Integer, Float, String, Boolean and a value around it. `focus` 1-5 puts one of them forward, and `celebrate` is a trigger. */
  complete: { artboard: "VAR_Complete 2", stateMachine: "Complete_SM" },
} as const;

export type DatatypesSceneName = Exclude<keyof typeof DATATYPES_SCENES, "src" | "width" | "height">;

/**
 * The Operators module's studio: "OP_Studio" of `sequence.riv` (390x306), played by `Studio_SM` (no inputs) and bound
 * to the `OpStudioScene` view model, which `operatorsHost` writes. One artboard that `mode` turns into several pictures
 * (as seen on the file 2026-11-18): 0 four operator keys beside a "What it does" card (the way it starts), 1 the
 * Calculate and Compare cards, 2 `exprLeft` and `exprRight` with the six comparison keys, 3 every operator key
 * (Calculate, Compare) beside the card, 4 a "Shopping total" card (`flowTotal`). It also has `highlight`, `step` and
 * `result` (numbers), `flowCompare` (a string) and the triggers `correct` / `wrong`; only what `mode` 0 does with
 * them is known (nothing visible for `highlight` and `step`).
 *
 * In mode 0: `pick` lifts one key (1 +, 2 −, 3 ×, 4 ÷; 0 none, the keys all at rest), and the card is written by
 * `infoTitle` (its heading), `infoMeaning` (a line under it), `infoExample` (the pill under that) and `infoSay`
 * (a small line under the pill). The card has no data for its tab ("What it does").
 */
export const OPERATOR_STUDIO = {
  src: SEQUENCE_ROOM.src,
  artboard: "OP_Studio",
  stateMachine: "Studio_SM",
  width: 390,
  height: 306,
  /** Mode 0's `pick`: which key is lifted. */
  pick: { none: 0, add: 1, subtract: 2, multiply: 3, divide: 4 },
  /**
   * The studio's modes: `keys` 0 (the four calculating keys and the card), `jobs` 1 (Calculate and Compare cards), `compare` 2
   * (`exprLeft` / `exprRight` with six comparison keys), `operators` 3 (every operator key: + − × ÷ // % ** and > < = ≠ ≥ ≤, beside the card),
   * `total` 4 ("Shopping total"). Mode 3's card takes `infoTitle` / `infoMeaning` / `infoExample` like mode 0's (probed 2026-11-25); its keys do
   * not move: `pick`, `highlight` and `step` change nothing there.
   */
  mode: { keys: 0, jobs: 1, compare: 2, operators: 3, total: 4 },
} as const;

/**
 * The Operators module's intro scenes: "OP_A01_Intro" of `sequence.riv` (390x306), played by `Intro_SM` and bound to the
 * `OpIntroScene` view model (read off the file and tried in headless Chrome 2026-11-19). Data: `mode`, `situation`,
 * `scene`, `action`, `pick`, `highlight`, `step` (numbers), `infoTitle`, `infoMeaning`, `infoExample`, `infoSay` (strings),
 * and the triggers `correct` / `wrong`.
 *
 * Mode 0 is four little rooms (money, children, a wallet, two children side by side) in one picture, and mode 1 is ONE of
 * the four situations drawn full size, picked by `situation` (1 ₹50 and ₹30 apart, 2 20 chocolates for 4 students, 3 the two
 * heights 150 cm and 140 cm, 4 a wallet with ₹500; 0 and 5 an empty room). Mode 1 is static: `action`, `step`, `pick`,
 * `highlight`, `scene` and the `correct` / `wrong` triggers change nothing there (screenshots byte-identical to the base
 * one). `action` and `step` do something in mode 3.
 *
 * Its words are text runs with no names (45 in the file; the numbers are the place of the run in the artboard, see
 * `SceneTexts`): the situations' amounts are fixed art, so a screen with other numbers writes its own. In situation 4,
 * `text.walletTag` is the tag over the wallet (32) and `text.walletNote` the note sticking out of it (33), both "₹500" in the
 * file (the other "₹500" runs are not seen in mode 1).
 */
export const OPERATOR_INTRO = {
  artboard: "OP_A01_Intro",
  stateMachine: "Intro_SM",
  /** Mode 1's `situation`. */
  situation: { money: 1, chocolates: 2, heights: 3, wallet: 4 },
  text: { walletTag: 32, walletNote: 33 },
} as const;

/**
 * The Operators module's arithmetic scenes: "OP_A02_Arithmetic" of `sequence.riv` (390x306), played by `Arith_SM` and bound
 * to the `OpArithScene` view model (read off the file 2026-11-24). Data: `mode`, `section`, `step`, `pick`, `highlight`,
 * `groupSize`, `total`, `wallet` (numbers), `exprPow`, `lineDiv`, `lineFloor`, `lineMod`, `question`, `say` (strings), and the
 * triggers `correct` / `wrong`. Its 64 text runs are the words of several sections (wallet, equal groups, sharing, the three
 * division results, remainders, power); the equal groups' are runs 47-56.
 *
 * `mode` picks the picture (seen on the file 2026-11-24): 0 "Combining Values ( + - )" (a wallet), 1 "Build Equal Groups ( * )"
 * (4 rows of 5 chairs), 2 "Sharing Equally ( / )" (20 chocolates, four children, "5 each", "20 / 4 = 5.0", "float"), 3 "Three
 * Division Results (23 ÷ 4)", 4 "Remainder Challenges ( % )", 5 "Growing Bigger, Faster! ( ** )" (a 4 x 4 plant bed, "4 x 4 = 16
 * Plants", a Power / Exponent card with "4 ** 2 = 16", "4 multiplied by itself 2 times" and the examples "2 ** 3 = 8", "3 ** 2 = 9",
 * "5 ** 2 = 25"; 6 and up are the empty room). Modes 1, 2 and 5 are static: no other field, and neither trigger, changes anything
 * there (probed in headless Chrome; mode 5's triggers were not fired, its fields were: `exprPow`, `step`, `section`, `highlight`,
 * `pick`, `total`, `groupSize` and the strings changed nothing).
 */
export const OPERATOR_ARITH = {
  artboard: "OP_A02_Arithmetic",
  stateMachine: "Arith_SM",
  mode: { wallet: 0, groups: 1, sharing: 2, results: 3, remainders: 4, power: 5 },
} as const;

/**
 * The Operators module's combining scenes: "OP_A03_Combining" of `sequence.riv` (390x306), played by `Combining_SM` (the artboard
 * also has an unused "State Machine 1") and bound to the `OpCombiningScene` view model (read off the file 2026-11-24). Data:
 * `mode`, `step`, `highlight`, `budget`, `total` (numbers), `say` (a string), and the triggers `correct` / `wrong`. 23 text runs,
 * no names (see `SceneTexts`).
 *
 * `mode` picks the picture: 0 "Combine Operations: ( 2 * 150 ) + 50" (a wallet, a shopping bag, two books, "( 2 * 150 ) + 50 = ₹350"),
 * 1 "Order of Operations: ( ) before *" (a calendar card with `( 2 + 3 ) * 4`, a calculator, and two step cards, "2 + 3 = 5" and
 * "5 * 4 = 20", that the artboard itself cuts off at its bottom edge), 2 "Budget Check: total <= budget" (wallet ₹500, bag ₹350,
 * "350 <= 500 -> True"), 3 "Operator Debugging: + vs *" (a store receipt, "BUG: 3 + 50 = 53", "FIX: 3 * 50 = 150"), 4 the empty room.
 * Mode 1 is static: `step` (0-3), `highlight`, `total`, `budget`, `say` and both triggers change nothing (probed in headless Chrome
 * 2026-11-24; the other modes were not probed for that).
 */
export const OPERATOR_COMBINING = {
  artboard: "OP_A03_Combining",
  stateMachine: "Combining_SM",
  mode: { combine: 0, order: 1, budget: 2, debugging: 3, empty: 4 },
  /**
   * The artboard is 306 tall but draws 44 further down (its floor, and the bottom cards of mode 1 stand at 287-315, over its edge),
   * to 350 (measured on mode 1's canvas, 2026-11-24: the last drawn row is 350). A canvas taller by this much (`OperatorScene`'s
   * `bleed`) shows them whole; at 306 the artboard cut them in half and the scene's bottom fade washed out the rest.
   */
  bleed: 44,
  /**
   * Mode 1's words as text runs (see `SceneTexts`; they are `( 2 + 3 ) * 4`'s in the file): `expression` the calendar card, `heading`
   * the green pill over it ("Order of Operations: ( ) before *"), `first` the left step card ("2 + 3 = 5", badge 1) and `second` the
   * right one ("5 * 4 = 20", badge 2). A screen about another expression writes its own (checked 2026-11-24 with `2 + 3 * 4`).
   */
  text: { order: { expression: 15, heading: 16, first: 13, second: 11 } },
} as const;

/**
 * The Operators module's "combining cases" scenes: "OP_A03B_CombiningCases" of `sequence.riv` (390x306), played by `CombiningCases_SM`
 * and bound to the `OpCombiningCasesScene` view model (read off the file 2026-11-28). Data: `mode`, `step`, `highlight` (numbers), `say`
 * (a string, "3 * 20 + 2 * 10 = 80 (60 + 20)" by default) and the triggers `correct` / `wrong`. 35 text runs, no names.
 *
 * `mode` picks the picture (seen in headless Chrome 2026-11-28): 0 "Multiple Operations: 3 * 20 + 2 * 10" (3 notebooks @ ₹20 + 2 pens @ ₹10,
 * "3 * 20 = 60", "2 * 10 = 20", "= ₹80"), 1 "Does Order Matter? Same Numbers, Different Result" (`2 + 3 * 4` = 14 beside `( 2 + 3 ) * 4` = 20, "14 != 20
 * -> Order Changes Answer"), 2 "Arrange Calculation: Gifts vs Bundles" (2 boxes + 1 card, "2*50 + 20 = ₹120", beside 2 wrapped bundles,
 * "2*(50+20) = ₹140"), 3 "Understand the Situation -> Pick Expression" (three cards: "Spend ₹75" / "200 - 75", "6 Boxes x 8" / "6 * 8",
 * "17 / 5 Kids" / "17 // 5 & %"); 4 and up are the empty room. Static: `step` (0-3), `highlight` (1-3) and both triggers changed nothing but the idle
 * frame (probed on modes 0 and 3). Its height is 306 and nothing is drawn below it (no `bleed`, unlike `OPERATOR_COMBINING`).
 */
export const OPERATOR_CASES = {
  artboard: "OP_A03B_CombiningCases",
  stateMachine: "CombiningCases_SM",
  mode: { bill: 0, order: 1, bundles: 2, situations: 3 },
} as const;

/**
 * The Operators module's class-trip scenes: "OP_BusTrip" of `sequence.riv` (390x306), played by `BusTrip_SM` and bound to the `OpBusTripScene` view model
 * (read off the file 2026-11-28). Data: `mode` (0 by default), `step` (1), `highlight`, `students` (32), `seats` (10), `costPer` (2000), `totalCost` (8000)
 * (numbers), `say` (a string, "4 buses * ₹2,000 = ₹8,000 (Budget ₹7,000 -> False)") and the triggers `correct` / `wrong`. 22 text runs, no names.
 *
 * `mode` picks the picture (seen in headless Chrome 2026-11-28): 0 "Plan a Class Trip: Total Cost" (a clipboard "Trip Facts (32 Students)", a bus, "4 * 2000 = ₹8,000",
 * the choices ₹6,000 / ₹8,000 ✓ / ₹7,000), 1 "Bus Grouping & Budget ( // % <= )" (32 dots, 30 blue in three rows of ten and 2 red, a bus, "32 // 10 = 3 Full",
 * "32 % 10 = 2 Left", "4 Buses · 8000 <= 7000 -> False"), 2 "Explain Your Thinking: Operator Toolkit" (three cards * Total Cost, % Leftover, // Full Buses, "8000 <= 7000
 * is False (₹1k over)"); 3 and up are the empty room. Static-ness not probed (the screen sets only `mode`).
 */
export const OPERATOR_BUS_TRIP = {
  artboard: "OP_BusTrip",
  stateMachine: "BusTrip_SM",
  mode: { cost: 0, grouping: 1, toolkit: 2 },
} as const;

/**
 * The Operators module's "apply" scenes: "OP_A05_Apply" of `sequence.riv` (390x306), played by `Apply_SM` and bound to the `OpApplyScene` view model
 * (read off the file 2026-11-28). Data: `mode` (0 by default), `step` (1), `highlight` (numbers), `say` (a string, "150 - (4 * 25 + 3 * 10) = 20; 120 - 130 = -10
 * shortfall") and the triggers `correct` / `wrong`. 44 text runs, no names.
 *
 * `mode` picks the picture (seen in headless Chrome 2026-11-28): 0 "Payment & Change: 150 - (4*25 + 3*10)" (a shop bill, "Total = ₹130", a wallet, "Paid ₹150 -> +₹20
 * Change", "Paid ₹120 -> -₹10 Shortfall"), 1 "Shopping Calculator: Variable Plan" (three numbered steps, "final_bill = notebooks + pens + pencils"), 2 "Budget
 * Checker: total_bill <= ₹500" (bars for ₹450 True, ₹500 True, ₹550 False against a LIMIT ₹500 line), 3 "From Calculation to Decision" (Total Bill -> Compare
 * <= Budget -> True: Continue Purchase / False: Show Warning), 4 "Your Operator Toolkit (13 Operators)" (Calculate (7): + - * / // % ** and Compare (6): = != > < >= <=,
 * "Arithmetic Gives Values · Compare Gives True/False"); 5 and up are the empty room. Static not probed (the screen sets only `mode`).
 */
export const OPERATOR_APPLY = {
  artboard: "OP_A05_Apply",
  stateMachine: "Apply_SM",
  mode: { payment: 0, calculator: 1, budget: 2, decision: 3, toolkit: 4 },
} as const;

/**
 * The Operators module's comparison-operator scenes: "OP_A04_Compare" of `sequence.riv` (390x306), played by `Compare_SM` and bound to the
 * `OpCompareScene` view model (read off the file 2026-11-28). Data: `mode` (3 by default), `step`, `highlight`, `valA` (35), `valB` (13) (numbers), `isTrue`
 * (a boolean, true), `say` (a string, "35 > 13 evaluates to True") and the triggers `correct` / `wrong`. 22 text runs, no names.
 *
 * `mode` picks the picture (seen in headless Chrome 2026-11-28): 0 "Comparison Operators ( > )" (a seesaw with 35 and 13 books, "35 > 13", True / False pills,
 * True lit), 1 "Read Left to Right: 150 > 140" (two children, 150 cm and 140 cm, a > key, "150 > 140 -> True"), 2 "Six Comparison Operators" (the keys = != > < >= <=,
 * "Result is always: True or False"), 3 "Number Line (0 to 10): 8 > 5" (a pin on 8, the green stretch 5 to 10, "Farther right is greater"); 4 and up are the empty
 * room. Static: `valA` / `valB` (8 / 5, 3 / 7), `isTrue` false, `step` (0-2) and `highlight` (1-2) changed nothing but the idle frame (probed on all four modes;
 * the triggers were not fired). The numbers in it are text runs (18-20 the seesaw, 10-13 the children, 0-8 the number line), not data.
 */
export const OPERATOR_COMPARE = {
  artboard: "OP_A04_Compare",
  stateMachine: "Compare_SM",
  mode: { scale: 0, reading: 1, six: 2, numberLine: 3 },
} as const;

/**
 * The Operators module's comparison scenes: "OP_CompareLab" of `sequence.riv` (390x306), played by `CompareLab_SM` and bound to the
 * `OpCompareLabScene` view model (read off the file 2026-11-28). Data: `mode`, `step`, `highlight` (numbers), `say` (a string, "True or
 * False: real-world comparisons" by default) and the triggers `correct` / `wrong`. 40 text runs, no names.
 *
 * `mode` picks the picture (seen in headless Chrome 2026-11-28): 0 "True or False? Everyday Statements" (four cards: "Teacher 35 > Kid 13" True,
 * "Bicycle > Walker" True, "Bag > Pencil" True, "5m < 2m Rope" False, under "Every Comparison Evaluates to True or False"), 1 "Words to Symbols:
 * Read Before Evaluating" ("Twenty is greater than ten", 20 > 10 True, "Read first: "15 < 8" matches words, evaluates False"), 2 "Maximum
 * Limit: height <= 150 cm" (a height gauge and three children, 145 True, 150 True, 155 False), 3 "Comparison Returns True or False" (Read /
 * Understand / Evaluate over "120 >= 100" True and "80 >= 100" False, "Output Is Always Boolean (Never a Number)"); 4 and up are the empty room.
 */
export const OPERATOR_COMPARE_LAB = {
  artboard: "OP_CompareLab",
  stateMachine: "CompareLab_SM",
  mode: { everyday: 0, words: 1, limit: 2, boolean: 3 },
} as const;

/**
 * The Operators module's scenes, as `operatorsHost` draws them: artboards of `sequence.riv` (390x306 each). `shop` is
 * the Variable module's own "VAR_Shop" (see `VARIABLE_SCENES`), used on screen 3 with other words; see `OPERATOR_SHOP`.
 */
export const OPERATOR_SCENES = {
  src: OPERATOR_STUDIO.src,
  width: OPERATOR_STUDIO.width,
  height: OPERATOR_STUDIO.height,
  studio: { artboard: OPERATOR_STUDIO.artboard, stateMachine: OPERATOR_STUDIO.stateMachine },
  intro: { artboard: OPERATOR_INTRO.artboard, stateMachine: OPERATOR_INTRO.stateMachine },
  arithmetic: { artboard: OPERATOR_ARITH.artboard, stateMachine: OPERATOR_ARITH.stateMachine },
  combining: { artboard: OPERATOR_COMBINING.artboard, stateMachine: OPERATOR_COMBINING.stateMachine },
  cases: { artboard: OPERATOR_CASES.artboard, stateMachine: OPERATOR_CASES.stateMachine },
  compareLab: { artboard: OPERATOR_COMPARE_LAB.artboard, stateMachine: OPERATOR_COMPARE_LAB.stateMachine },
  compare: { artboard: OPERATOR_COMPARE.artboard, stateMachine: OPERATOR_COMPARE.stateMachine },
  apply: { artboard: OPERATOR_APPLY.artboard, stateMachine: OPERATOR_APPLY.stateMachine },
  busTrip: { artboard: OPERATOR_BUS_TRIP.artboard, stateMachine: OPERATOR_BUS_TRIP.stateMachine },
  shop: { artboard: VARIABLE_SCENES.shop.artboard, stateMachine: VARIABLE_SCENES.shop.stateMachine },
} as const;

export type OperatorSceneName = Exclude<keyof typeof OPERATOR_SCENES, "src" | "width" | "height">;

/**
 * `VAR_Shop` as the Operators module's screen 3 draws it (the counter, a notebook and a pen; see `VARIABLE_SCENES.shop`
 * for its data: `showNames` puts "Notebook" and "Pen" under the price tags, `showEraser` adds the eraser (₹10, "Eraser", the
 * three then stand closer together), `showTotal` hangs the board). Its words are
 * text runs with no names, numbered as the file has them (read off it 2026-11-18, 18 runs): each price is a "₹" run
 * and an amount run, twice over (the second set is probably the lit look), the board's amount is run 1 and its label
 * run 2 ("Total", "70"), and the names are runs 15 (Eraser), 16 (Pen) and 17 (Notebook). The file's prices (notebook 50,
 * pen 20) are changed to the screen's own (see `SceneTexts`).
 */
export const OPERATOR_SHOP = {
  text: {
    boardAmount: 1,
    boardLabel: 2,
    /** The amounts on the pen's and the notebook's tags (both looks of each). The eraser's (runs 4 and 10, ₹10) is left as the file has it. */
    penAmount: [6, 12],
    notebookAmount: [8, 14],
    notebookName: 17,
    penName: 16,
  },
} as const;

/**
 * Some words of `DT_A03_StringDiscovery`'s text examples (mode 1), as the text runs of the artboard are numbered in the file
 * (`textValueRunByIndex`: they have no names, read off the file 2026-11-15, 33 runs; the laptop's list, mode 0, is runs 24 to
 * 32: rows 30/31, 28/29, 26/27 and 24/25 as name / badge letter from the top row, and 32 its heading). They are changed by
 * `SceneTexts`, and are as the file has them whenever a screen does not say.
 */
export const STRINGS_EXAMPLE_TEXT = {
  /** "Welcome to Learny!", the greeting's card. */
  greeting: 10,
  /** `"Hello Learny!"`, the same greeting with its quote marks (the picture puts them on when `quotes` is 1). */
  greetingQuoted: 9,
} as const;

/**
 * The words of `DT_A03_StringDiscovery`'s 12 against "12" (mode 2): the two little boxes that stand over the calculator and the
 * text display (`step` 0), each with its tag under it. `step` 1 throws the boxes into the devices, so a screen that wants them to
 * stay where they are keeps `step` at 0 and writes its own values in them (see `SceneTexts`). The sums that come after
 * (12 + 3 = 15, "12" + "3" = "123") are other runs.
 */
export const STRINGS_TWELVE_TEXT = {
  /** The box over the calculator (12), and its tag ("a number"). */
  numberBox: 3,
  numberTag: 1,
  /** The box over the text display (`"12"`), and its tag ("text: 1 and 2"). */
  textBox: 2,
  textTag: 0,
} as const;

/** The words of `DATATYPES_SCENES.complete` as its text runs are numbered in the file (read off it 2026-11-17, 7 runs: String, Boolean, total_price, Float, Integer, "score = 100", then the central title, which the file copied from the Variable one as "VARIABLES MASTER"). */
export const COMPLETE_TEXT = {
  title: 6,
} as const;

/**
 * The String values of `DT_A05_BuildWithData` (`DATATYPES_SCENES.build`) as its text runs are numbered in the file (read off it 2026-11-18, 38
 * runs): written in quotes on the screens that ask for their type, as `"0012"` already is in the file (run 12). Run 6 is the weather
 * app's City card ("Delhi"), run 20 the profile's Name row ("Aarav"). Runs 10 and 26 (the phone's own display, the shopping list) are
 * left as they are.
 */
export const BUILD_TEXT = {
  weatherCity: 6,
  profileName: 20,
} as const;

/**
 * The String values of `DT_A06_DebugMastery` (`DATATYPES_SCENES.mastery`) as its text runs are numbered in the file (read off it 2026-11-18,
 * 80 runs): the student record's Name ("Aarav") and the player profile's Player name ("ShadowX"). The IDs (runs 27 and 38) already have their quotes.
 */
export const MASTERY_TEXT = {
  recordName: 77,
  playerName: 62,
} as const;

/** What each artboard's `mode` is (see `DATATYPES_SCENES`): the screens use these in place of the bare numbers. */
export const SCENE_MODE = {
  info: { form: 0, aaravForm: 1, values: 2, groups: 3 },
  numbers: { counts: 0, values: 1, numberLine: 2, ruler: 3, bins: 4 },
  strings: { list: 0, examples: 1, twelve: 2 },
  boolean: { attendance: 0, states: 1, flags: 2, types: 3, record: 4 },
  build: { shopping: 0, aarav: 1, weather: 2 },
} as const;

/**
 * What `DT_A06_DebugMastery` (`DATATYPES_SCENES.mastery`, state machine `A06_SM`) takes, as the file has it.
 * `highlight` numbers the artboard's things in one run, whichever `mode` is up: a `correct` / `wrong` then
 * glows the one that is numbered (a tick / a cross), for about a second, and `highlight` back at 0 clears it
 * (0 with a trigger plays the whole set). A number that is not on the picture does nothing.
 */
export const MASTERY = {
  mode: { record: 0, profile: 1, value: 2, app: 3 },
  highlight: {
    /** Mode 0, the student record's four rows. The Height row always wears the "!" (an Integer where a Float belongs). */
    row: { name: 1, age: 2, height: 3, present: 4 },
    /** Mode 1, the player profile's five rows. */
    profile: { name: 5, score: 6, completion: 7, completed: 8, id: 9 },
    /** Mode 2, the four type cards under the value. */
    card: { integer: 10, float: 11, string: 12, boolean: 13 },
    /** Mode 3, the phone. */
    phone: 14,
  },
  /** `fixed` 1, mode 0: the Height row is a Float and ticked. */
  fixed: 1,
  /** Mode 2's `q`: which value stands over the four types. */
  value: { age: 1, height: 2, studentId: 3, flag: 4, weatherApp: 5 },
  /** Mode 1's `g1`-`g5`: the type on each row of the profile (0, the empty slot, until it is given). */
  type: { none: 0, integer: 1, float: 2, string: 3, boolean: 4 },
} as const;

/**
 * Hex — `hex.riv`, artboard "HEX". The one character rig for every onboarding
 * screen. It has no inputs or view model: each pose is its own state machine
 * (named `HEX-<Pose>`), and a screen plays exactly one of them at a time.
 */
export const HEX_RIVE_SRC = "/animations/hex.riv";
export const HEX_ARTBOARD = "HEX";

export const HEX_STATE = {
  /** Entrance — the splash. */
  entry: "HEX-Entry",
  /** Resting loop — every screen that has no pose of its own. */
  idle: "HEX-Floating",
  /** The greeting screen's wave. */
  hello: "HEX-Hello",
  /** Plays the screen's "excitement" beat ("Are you ready?"). */
  excited: "HEX-Excited",
  /** Played for `HEX_TAP_MS` on every tap on Hex. */
  tap: "HEX-Happy_Jump",
  /** Question screens: holding his tablet, looking at the user. */
  tablet: "HEX-Holding_Tab",
  /** Question screens: on each option pick. */
  typing: "HEX-Typing",
  /** Question screens: fidgets when left alone. */
  fidget: "HEX-Curious",
  /** Notification screen: pointing down at the Allow button. */
  pointing: "HEX-Pointing",
  /** The onboarding sequence — driven by `HEX_ONBOARDING_TRIGGER`s on the
   * `Onboarding` view model rather than by switching machines. */
  onboarding: "Onboarding",
} as const;

export type HexState = (typeof HEX_STATE)[keyof typeof HEX_STATE];

/** The view model bound to both the "HEX" and the reactions artboard. */
export const HEX_VIEW_MODEL = "Onboarding";

/** Triggers on `HEX_VIEW_MODEL` that step the `Onboarding` state machine. */
export const HEX_ONBOARDING_TRIGGER = {
  /** Resting — the time-commitment screen's stand-in for `showQuestion`. */
  idle: "idle",
  /** Ambient idle flourish — fired on a loop wherever Hex has nothing else to do. */
  idleAmbient: "idle5a",
  /** Thumbs up — Hex approving a right answer. */
  continueThumb: "continueThumb",
  /** Greeting screen: Hex enters, fired before `hi` (after `entryStyle` is set). */
  enter: "enter",
  /** An entrance that zooms Hex in — fired in place of `enter`. */
  enterZoom: "enterZoom",
  /** Leaving the greeting screen forward (Continue) / backward (Back). */
  exitLeft: "exitLeft",
  exitRight: "exitRight",
  /** Leaving straight down (the day / night screen). */
  exitBottom: "exitBottom",
  /** Greeting screen. */
  hi: "hi",
  /** "Are you ready?" screen. */
  ready: "ready",
  /** A question appears. */
  showQuestion: "showQuestion",
  /** An option is picked. */
  selectOption: "selectOption",
  /** "Good news" screen. */
  celebrate: "celebrate",
  /** "Building Career Path..." screen. */
  buildCareerPath: "buildCareerPath",
  /** A tap on Hex. */
  tap: "tap",
} as const;

/** How long Hex's exit plays before the flow moves to the next screen. */
export const HEX_EXIT_MS = 700;

/** Same, for the `exitBottom` exit used by the day / night scene. */
export const HEX_EXIT_BOTTOM_MS = 700;

/** Every screen opens the same way: `entryStyle` is set to `style`, `enter` is
 * fired, and the screen's own triggers follow it. */
export const HEX_ENTER_STYLE = { property: "entryStyle", style: 7 } as const;

/** An `entryStyle` that depends on how the user arrived: via Continue
 * (`forward`) or via Back (`back`). */
export type HexDirectionalEntryStyle = {
  readonly forward: number;
  readonly back: number;
};
const FORWARD_3_BACK_4: HexDirectionalEntryStyle = { forward: 3, back: 4 };

/** Screens that enter with a different `entryStyle`, by step id. */
export const HEX_ENTRY_STYLE_BY_STEP: Readonly<
  Record<string, number | HexDirectionalEntryStyle>
> = {
  greeting: 5,
  "ready-check": 7,
  career: FORWARD_3_BACK_4,
  "good-news": 6,
  pythonLevel: FORWARD_3_BACK_4,
  experience: FORWARD_3_BACK_4,
  "building-path": FORWARD_3_BACK_4,
  "all-set": 0,
  name: 7,
  motivation: FORWARD_3_BACK_4,
  timeCommitment: FORWARD_3_BACK_4,
  learningTime: 7,
  notifications: 2,
  streak: FORWARD_3_BACK_4,
  "three-months": 5,
  startingPoint: FORWARD_3_BACK_4,
};

/** The time-commitment screen's dial on `HEX_VIEW_MODEL`: set `minutes` to
 * the picked value, then turn `counting` on to play Hex's count. */
export const HEX_TIME_COUNT = {
  minutes: "minutes",
  counting: "counting",
} as const;

/** The boolean on every Hex view model that switches the rig's colours:
 * `true` for the dark theme, `false` for light. */
export const HEX_DARK_THEME = "darkTheme";

export type HexOnboardingTrigger =
  (typeof HEX_ONBOARDING_TRIGGER)[keyof typeof HEX_ONBOARDING_TRIGGER];

/** Hex speaks — while a screen's voiceover plays, before its own trigger.
 * Each is a different talking animation on `HEX_VIEW_MODEL`; one is picked at
 * random per line via `randomHexTalkTrigger`. */
export const HEX_TALK_TRIGGERS = ["talk", "talk2", "talk3"] as const;

export type HexTalkTrigger = (typeof HEX_TALK_TRIGGERS)[number];

/** Fired the moment a talk ends, before whichever trigger follows it. */
export const HEX_STOP_TALK_TRIGGER = "stopTalk";

export const isHexTalkTrigger = (name: string): boolean =>
  (HEX_TALK_TRIGGERS as readonly string[]).includes(name);

/** A random talk trigger — never `previous`, so back-to-back lines differ. */
export const randomHexTalkTrigger = (
  previous?: HexTalkTrigger | null,
): HexTalkTrigger => {
  const choices = HEX_TALK_TRIGGERS.filter((trigger) => trigger !== previous);
  return choices[Math.floor(Math.random() * choices.length)] ?? "talk";
};

/**
 * Reactions — the "6.1 and 5.1 2" artboard in `hex.riv`, used by both grid
 * questions (superpower level, worked with code). `Reactions_SM` reacts
 * to the picked option: set `option` (1-4) and fire `select`.
 */
export const REACTIONS_ARTBOARD = "6.1 and 5.1 2";
export const REACTIONS_STATE_MACHINE = "Reactions_SM";
export const REACTIONS_OPTION = "option";
/** Number on the artboard's data that picks which question's reactions play. */
export const REACTIONS_SCREEN = "screen";
export const REACTIONS_SELECT_TRIGGER = "select";

/**
 * Day / night — the "DayNight" artboard in `hex.riv`, the best-time-of-day
 * question's scene (city skyline, sun and Hex). `daynight_sm` takes the same
 * `option` (1-4) + `select` inputs as the reactions artboard.
 */
export const DAYNIGHT_ARTBOARD = "DayNight";
export const DAYNIGHT_STATE_MACHINE = "DayNight_SM";
/** The `entryStyle` the day / night artboard enters with. */
export const DAYNIGHT_ENTRY_STYLE = 6;
/** Learning-time option id -> trigger on the `Onboarding` view model, which
 * is the artboard's own (it carries the entry / exit / talk triggers too). */
export const DAYNIGHT_TRIGGERS: Record<string, string> = {
  morning: "morning",
  afternoon: "noon",
  evening: "evening",
  night: "night",
};

/**
 * Full-screen Hex scenes in `hex.riv` — an artboard the size of the screen,
 * played in place of the flow's fox (see OnboardingStep's `hexScene`).
 * "09": Hex's "onboarding complete" moment, one-shot, no inputs.
 */
export const HEX_SCENE = {
  onboardingComplete: { artboard: "09", stateMachine: "Onboarding_complete" },
} as const;

export type HexScene = (typeof HEX_SCENE)[keyof typeof HEX_SCENE];

/** The onboarding flow's animated background — a transparent grid with
 * pulses (`BG_PULSES`, looping, no inputs) laid over the page colour. */
export const HEX_BACKGROUND = {
  artboard: "BG_Grid",
  stateMachine: "BG_SM",
} as const;

/**
 * Notify — the "HEX_Notify" artboard in `hex.riv` (390x360), the notification
 * screen's Hex *and* its permission popup in one. Its buttons aren't
 * clickable, so the screen supplies real ones. `Notify_SM` rests on
 * `NOTIFY_IDLE`; the `Notify_VM` view model's `show` trigger plays
 * `NOTIFY_SHOW` (Hex and the popup come in), `hide` plays `NOTIFY_HIDE`.
 */
export const NOTIFY_ARTBOARD = "HEX_Notify";
export const NOTIFY_STATE_MACHINE = "Notify_SM";
export const NOTIFY_VIEW_MODEL = "Notify_VM";
export const NOTIFY_TRIGGER = { show: "show", hide: "hide" } as const;
/** The artboard's size, for laying out the canvas at its own aspect. */
export const NOTIFY_ASPECT = 390 / 360;

/** Hex's home-screen widget — "HEX_Widget" in `hex.riv`, played by
 * `WidgetFull_SM`. It is the whole widget card the streak screen shows (it
 * replaced the phone-mockup PNG), so the canvas takes the artboard's own aspect. */
export const WIDGET_ARTBOARD = "HEX_Widget";
export const WIDGET_STATE_MACHINE = "WidgetFull_SM";
/** Used until the artboard's real size is read. */
export const WIDGET_FALLBACK_ASPECT = 0.957;

/** The level screen's background — the "ModuleBackground 2" artboard in
 * `hex.riv`, playing "State Machine 1" and repeated down the page. */
export const LEVEL_BACKGROUND = {
  src: HEX_RIVE_SRC,
  artboard: "ModuleBackground 2",
  stateMachine: "State Machine 1",
  /** Used until the artboard's real size is read. */
  fallbackAspect: 390 / 844,
} as const;

/** The gem — the "Gem" artboard of `gem.riv`. The file's first (default) artboard is "Hex_Turning", so the gem is always asked for by name. */
export const GEM = {
  src: "/animations/gem.riv",
  artboard: "Gem",
  stateMachine: "State Machine 1",
} as const;

/** The lesson progress bar — "LESSON_ProgressBar" in `progressBar.riv`, played by
 * `ProgressBar_SM`; its `progress` property is the fill in percent (0-100). */
export const PROGRESS_BAR = {
  src: "/animations/progressBar.riv",
  artboard: "LESSON_ProgressBar",
  stateMachine: "ProgressBar_SM",
  property: "progress",
  darkThemeProperty: "darkTheme",
  /** CSS px of room around the bar for the effects that stray past its
   * artboard (see `applyCanvasBleed`). */
  bleed: 10,
  /** The track starts this many artboard px in from the artboard's left edge
   * (and so overruns its right edge by as much). The bar is drawn shifted
   * left by it, so the track itself fills the slot. `progressBar.riv`'s track
   * spans its 350px artboard edge to edge, so there is none to correct. */
  trackInset: 0,
  /** Number on the view model; held at `comboValue` for `comboHoldMs` whenever the fill changes. */
  comboProperty: "combo",
  comboValue: 3,
  comboHoldMs: 1000,
  /** Boolean on the view model: on while `combo` is `comboValue`, off otherwise. */
  fireProperty: "fire",
  /** Number on the view model: `trailActive` while `combo` is `comboValue`, `trailDefault` otherwise. */
  trailProperty: "trail",
  trailActive: 1,
  trailDefault: 3,
  /** Number on the view model, held at `screenHeightValue` for every screen. */
  screenHeightProperty: "screenH",
  screenHeightValue: -1,
  /** CSS px the canvas stops short of the screen's bottom when no button
   * artboard is on screen. With one, it stops at the artboard's top (see
   * `BUTTON.boxAttribute`), so nothing is drawn over the button. */
  bottomClearance: 113,
  /** Triggers on the view model, fired when an answer is checked. */
  correctTrigger: "correct",
  wrongTrigger: "wrong",
  /** A strike (see `moduleStreak`) waits this long, so it never lands in the
   * same frame as `correct` / `wrong` (one of two triggers fired together is
   * dropped) and starts with the fill's own tween. */
  strikeDelayMs: 150,
  /** `strikeLoop` is a boolean, not a trigger: it stays on until it is turned off
   * by hand, with `strikeWidth` (a number) held at `loopWidth` while it plays. */
  loopProperty: "strikeLoop",
  loopWidthProperty: "strikeWidth",
  loopWidth: 3,
} as const;

/** The module's flip card — "Flip card" in `progressBar.riv` (207 x 275), played by
 * `Card_SM`. Both faces are drawn in the artboard (the front's "Tap to reveal", the
 * back's definition and example); firing the `flipTrigger` input turns the card over,
 * and firing it again turns it back. The turn is a perspective one: mid-flip the card
 * reaches about 16 units above the artboard (and 4 below), and Rive clips at the
 * canvas edge, so the canvas gets `bleed` artboard units of room on every side (see
 * `applyArtboardBleed`). */
export const FLIP_CARD = {
  src: PROGRESS_BAR.src,
  artboard: "Flip card",
  stateMachine: "Card_SM",
  width: 207,
  height: 275,
  flipTrigger: "Trigger 1",
  bleed: 20,
  /** The `FlipCard` view model's number for which card it draws: 0 is the module's
   * "what a command is" card, 1 the Sequence module's "Why does order matter?". */
  cardTypeProperty: "cardType",
  cardType: { command: 0, order: 1 },
} as const;

/** The robot arm behind the module's first screens — "CMD_RobotArm" in
 * `command.riv` (390x306), played by `Main`. The artboard binds the `RobotVM`
 * view model: each name in `triggers` is a trigger that plays that move, and
 * `targetLabel` is the text on the target box.
 *
 * The room is drawn past the artboard's edges (it doesn't clip): the wall and
 * window `overflowTop` px above it, the table's legs and the floor
 * `overflowBottom` px below it, so the whole picture is 390 x 600. */
export const COMMAND_ROBOT = {
  src: "/animations/command.riv",
  artboard: "CMD_RobotArm",
  stateMachine: "Main",
  width: 390,
  height: 306,
  overflowTop: 210,
  overflowBottom: 84,
  /** How far below the artboard's top the arm's highest point is, holding the cube. */
  armTop: 43,
  triggers: {
    pickUp: "pickUp",
    putDown: "putDown",
    placeInTarget: "placeInTarget",
    reset: "reset",
    showHint: "showHint",
    hideHint: "hideHint",
    wrongClaw: "wrongClaw",
    wrongCube: "wrongCube",
  },
  targetLabelProperty: "targetLabel",
  darkThemeProperty: "darkTheme",
  /** How long each move takes (its clip in the file), in seconds. The next
   * trigger is only taken once the machine is back at rest, so a move fired
   * sooner than this after another is dropped. */
  moveSeconds: {
    pickUp: 1.83,
    putDown: 1.63,
    // The "PlaceInTarget" clip (2.7s) and the "Success_In" (0.6s) that follows it:
    // a `reset` fired before that has played out is dropped.
    placeInTarget: 3.3,
    reset: 0.8,
    wrongClaw: 1.17,
    wrongCube: 1.17,
    // The hint plays on its own, beside the others.
    showHint: 0,
    hideHint: 0,
  },
} as const;

/** The battery — "BatteryArtboard-Main" in `battery.riv` (268x150), played by
 * `Battery_SM`. The artboard binds the `Battery` view model: `level` (0-100) is
 * the fill, `unlimited` swaps it for the infinity sign, `darkTheme` is `true`
 * in the dark theme and `false` in light, and the `fullFlash` trigger sparkles
 * across the whole battery. `spend` plays as a screen takes a unit; `gain`,
 * `fullFlash` and the `charging` boolean play as a streak gives one back (see
 * `moduleStreak`). The drawing fills the artboard edge to edge and its
 * empty-state glow spills about 7 units past it (the artboard does not clip),
 * so the canvas gets `bleed` units of room on every side. */
export const BATTERY = {
  src: "/animations/battery.riv",
  artboard: "BatteryArtboard-Main",
  stateMachine: "Battery_SM",
  levelProperty: "level",
  unlimitedProperty: "unlimited",
  darkThemeProperty: "darkTheme",
  fullFlashTrigger: "fullFlash",
  gainTrigger: "gain",
  spendTrigger: "spend",
  chargingProperty: "charging",
  /** How long `charging` stays on after a streak's charge. */
  chargingMs: 1500,
  /** `gain` and `fullFlash` are fired this far apart: one of two triggers fired in the same frame is dropped. */
  triggerGapMs: 150,
  width: 268,
  height: 150,
  bleed: 16,
} as const;

/** The brand CTA button — "AllButton" in `progressBar.riv` (360 x 73), played by
 * `ModuleButton_SM`. One artboard draws every button in the app: the `switchStyle`
 * number on its `AllButtonVM` view model picks the look (`style`). The artboard is
 * cropped to the drawn button, so the face fills it edge to edge. `label` is the
 * text, and the `shine` and `click` triggers play the highlight sweep and the press. */
export const BUTTON = {
  src: PROGRESS_BAR.src,
  artboard: "AllButton",
  stateMachine: "ModuleButton_SM",
  width: 360,
  height: 73,
  /** Where the drawn button sits in the artboard, as shares of its height. */
  face: { top: 0, bottom: 1 },
  /** Set on every button's box, which is the artboard's own rect (squeezed to
   * fit beside the hint), so the progress bar can end its canvas at its top. */
  boxAttribute: "data-button-artboard",
  /** The art reaches past the artboard (the face's lip 5 units below it, the
   * `electric` effect up to 17 on every side), and Rive clips at the canvas edge,
   * so the canvas gets this many artboard units of room on every side while the
   * button's box stays exactly the artboard's size (see `applyArtboardBleed`). */
  bleed: 20,
  /** The empty room the previous artboards (371 x 113, one per look) left above
   * and below the drawn button, as CSS shares of the button's width. A layout
   * that was built around that room pads the button with it. */
  room: {
    module: { top: "5.12%", bottom: "5.51%" },
    onboarding: { top: "6.47%", bottom: "3.23%" },
  },
  labelProperty: "label",
  /** Shown on the Pick Up button only (set on and off with each screen's button). */
  cubeProperty: "cube",
  styleProperty: "switchStyle",
  style: { module: 0, onboarding: 1 },
  /** The artboard starts in the module look and morphs into the onboarding one
   * when `switchStyle` is set (it takes 0.25s of Rive's time): a button that is
   * drawn per screen stays hidden for this long. A module button's `buttonState`
   * changes at once. */
  styleSwitchSeconds: 0.3,
  shineTrigger: "shine",
  clickTrigger: "click",
  /** Plays the electric effect, which reaches up to 17 units past the artboard
   * (see `bleed`): fired with every strike and battery charge of the progress bar. */
  electricTrigger: "electric",
  /** Same cadence the old CSS shine used (`animate-button-shine`, 5s). */
  shineEveryMs: 5000,
} as const;

/** The module look (`BUTTON.style.module`): its `buttonState` number picks the art.
 * A button that can be pressed is green, the same art as a correct answer; `light`
 * is the white one, kept for the Pick Up button. */
export const MODULE_BUTTON = {
  stateProperty: "buttonState",
  state: { disabled: 0, wrong: 2, correct: 3, enabled: 3, light: 4 },
} as const;

/** The reward screen's chest — "REWARD_Chest" in `hex.riv`, played by
 * `RewardChest_SM`. Firing `open` on the `RewardChest` view model opens it. */
export const REWARD_CHEST = {
  artboard: "REWARD_Chest",
  stateMachine: "RewardChest_SM",
  viewModel: "RewardChest",
  openTrigger: "open",
} as const;

export const HEX_HELLO_MS = 3000;
export const HEX_TAP_MS = 1400;
export const HEX_TYPING_MS = 2200;
export const HEX_FIDGET_MS = 2500;

/**
 * Splash — the "Splash Screen" artboard in `hex.riv` (same file as Hex). It
 * plays the `Splash_SM` state machine, data-bound to the `Splash_VM` view
 * model; firing that view model's `showSignUpScreen` trigger animates the
 * sign-up screen in.
 */
export const SPLASH_RIVE_SRC = HEX_RIVE_SRC;
export const SPLASH_ARTBOARD = "Splash Screen";
export const SPLASH_STATE_MACHINE = "Splash_SM";
export const SPLASH_VIEW_MODEL = "Splash_VM";
export const SPLASH_SHOW_SIGNUP_TRIGGER = "showSignUpScreen";

/** The lesson-complete screen — "LESSON_Complete" in `hex.riv`, played by
 * `LessonComplete_SM`. Set `xp`, `accuracy` and `time` on the `LessonComplete`
 * view model, then fire `play`. */
export const LESSON_COMPLETE = {
  artboard: "LESSON_Complete",
  stateMachine: "LessonComplete_SM",
  viewModel: "LessonComplete",
  xpProperty: "xp",
  accuracyProperty: "accuracy",
  timeProperty: "time",
  playTrigger: "play",
} as const;

/**
 * The reward screen after "Lesson complete!" — two artboards of `hex.riv`: the
 * backdrop "REWARD_BG" (it loops on its own in `REWARD_BG_SM`, and has no view
 * model) and the chest "REWARD_Chest", played by `Reward_SM`. The chest needs
 * no data from the page: it listens for clicks on the box itself (the canvas
 * must be created with `autoBind`), and each of the first `taps` clicks makes
 * the machine enter its next state (two tap animations, then the open one),
 * which `onStateChange` reports.
 */
export const REWARD_SCREEN = {
  background: { artboard: "REWARD_BG", stateMachine: "REWARD_BG_SM" },
  chest: { artboard: "REWARD_Chest", stateMachine: "Reward_SM", taps: 3 },
} as const;
