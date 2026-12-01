"use client";

import { MultiPickStage } from "@/components/kit/content/from-datatypes/interactions";
import { at, cardQuiz, neutral, operatorCards, quiz, yesNoCards } from "../../kit/content/from-operators/helpers";
import { ExpressionStage, SymbolStage, sumOfProducts } from "../../kit/content/from-operators/interactions";
import { OPERATOR_CASES, OPERATOR_COMPARE, OPERATOR_COMPARE_LAB } from "@/lib/rive/runtime";
import { STEP } from "./operators";
import { P } from "../../kit/content/from-operators/pictures";
import type { ScreenDef } from "../../kit/content/from-operators/screen";
import { OperatorScene } from "./OperatorScene";
import { SceneTurn } from "./StudioStage";
import { GateCard, LineScale, Versus } from "../../kit/content/from-operators/visuals";
import { GateHeader } from "@/components/kit/content/from-operators/headers";

/** The three marks 99, 100 and 101 (or 145, 150, 155) with the gate stood at the middle one. */
const gateLine = (marks: readonly number[], limit: string, picked: number | null) => (
  <LineScale marks={marks} picked={picked === null ? [] : [picked]} gate={marks[1]} gateLabel={limit} />
);

/** One picture of the cases artboard (see `OPERATOR_CASES`): screens 15-18 each have a mode of it, on every stage. */
const caseScene = (mode: number) => <OperatorScene scene="cases" values={{ mode }} />;

/** One picture of the compare artboard (see `OPERATOR_COMPARE`): screens 21-26 each have a mode of it, on every stage. */
const compareScene = (mode: number) => <OperatorScene scene="compare" values={{ mode }} />;

/** One picture of the compare lab artboard (see `OPERATOR_COMPARE_LAB`): screen 19 has its mode 0 on both stages. */
const compareLab = (mode: number) => <OperatorScene scene="compareLab" values={{ mode }} />;

/** Screens 15-28 (phases 4 to 6: combining operators, then comparison). */
export const SCREENS_B: Readonly<Record<number, ScreenDef>> = {
  // 15. One problem, multiple operations.
  [STEP.bill]: {
    step: STEP.bill,
    title: "Can You Calculate the *Total Bill?*",
    stages: [
      {
        kind: "interaction",
        line: "Build the bill for 3 notebooks and 2 pens.",
        render: (api) => (
          <ExpressionStage
            api={api}
            lead={caseScene(OPERATOR_CASES.mode.bill)}
            tokens={["3", "20", "2", "10", "*", "*", "+"]}
            accept={sumOfProducts(["3", "20"], ["2", "10"])}
            hint="Equal items are multiplied. Then the two totals are added."
            result="80"
          />
        ),
        finishPanel: { title: "₹80!", text: "3 * 20 + 2 * 10 = 80. Writing 20 + 20 + 20 + 10 + 10 gives 80 too." },
      },
      quiz({
        line: "Both ways give 80. What does the * do in 3 * 20?",
        visual: () => caseScene(OPERATOR_CASES.mode.bill),
        options: neutral(["Finds the cost of equal items.", "Combines the two totals.", "Finds what is left."]),
        correctId: at(0),
        rightTitle: "Exactly!",
        right: "Multiplication costs the equal items; addition combines the different totals.",
        wrong: "3 notebooks, each ₹20: what does that make?",
      }),
    ],
  },

  // 16. Does calculation order matter?
  [STEP.order]: {
    step: STEP.order,
    title: "Does Calculation *Order Matter?*",
    stages: [
      cardQuiz({
        line: "Do both expressions give the same result?",
        visual: () => caseScene(OPERATOR_CASES.mode.order),
        options: yesNoCards(),
        correctId: at(1),
        rightTitle: "No!",
        right: "Same numbers, different results. Let's see how each is worked out.",
        wrong: "Look at the parentheses. Could they change what happens first?",
      }),
      {
        kind: "interaction",
        line: "Watch how 2 + 3 * 4 is worked out: 3 * 4 = 12 first, then 2 + 12 = 14.",
        render: (api) => <SceneTurn api={api} scene="cases" mode={OPERATOR_CASES.mode.order} />,
      },
      {
        kind: "interaction",
        line: "Now (2 + 3) * 4. Parentheses go first, so the answer is 20, not 14.",
        // The order artboard (mode 1) draws exactly this expression and its two steps, so it replaces the stepping.
        render: (api) => <SceneTurn api={api} scene="cases" mode={OPERATOR_CASES.mode.order} />,
      },
    ],
  },

  // 17. Arrange the calculation.
  [STEP.arrange]: {
    step: STEP.arrange,
    title: "Arrange the *Calculation*",
    stages: [
      {
        kind: "interaction",
        line: "2 gift boxes at ₹50 each and 1 card at ₹20. Build the total.",
        render: (api) => (
          <ExpressionStage
            api={api}
            lead={caseScene(OPERATOR_CASES.mode.bundles)}
            tokens={["2", "50", "20", "*", "+", "(", ")"]}
            accept={[
              ["2", "*", "50", "+", "20"],
              ["50", "*", "2", "+", "20"],
              ["20", "+", "2", "*", "50"],
              ["20", "+", "50", "*", "2"],
            ]}
            hint="Two boxes of ₹50 are multiplied, then the card is added."
            result="120"
          />
        ),
        finishPanel: { title: "₹120!", text: "2 * 50 + 20 = 120." },
      },
      {
        kind: "interaction",
        line: "Now 2 bundles. Each bundle has a ₹50 box and a ₹20 card.",
        render: (api) => (
          <ExpressionStage
            api={api}
            lead={caseScene(OPERATOR_CASES.mode.bundles)}
            tokens={["2", "50", "20", "*", "+", "(", ")"]}
            accept={[
              ["2", "*", "(", "50", "+", "20", ")"],
              ["2", "*", "(", "20", "+", "50", ")"],
              ["(", "50", "+", "20", ")", "*", "2"],
              ["(", "20", "+", "50", ")", "*", "2"],
            ]}
            hint="A bundle is a box plus a card. Group that first, then multiply by 2."
            result="140"
          />
        ),
        finishPanel: { title: "₹140!", text: "2 * (50 + 20) = 140." },
      },
      quiz({
        line: "The two expressions are different. Why?",
        visual: () => caseScene(OPERATOR_CASES.mode.bundles),
        options: neutral(["The second adds each bundle first, using ( ).", "They are really the same.", "The second one is written wrongly."]),
        correctId: at(0),
        rightTitle: "Exactly!",
        right: "The grouping is different, so the parentheses go around the bundle's cost.",
        wrong: "In the second problem, what must be added before multiplying?",
      }),
    ],
  },

  // 18. Which calculation makes sense?
  [STEP.makesSense]: {
    step: STEP.makesSense,
    title: "Understand the *Situation!*",
    stages: [
      cardQuiz({
        line: "A student has ₹200 and spends ₹75. Which expression finds what remains?",
        visual: () => caseScene(OPERATOR_CASES.mode.situations),
        options: operatorCards([
          ["+", "200 + 75"],
          ["-", "200 - 75"],
          ["*", "200 * 75"],
        ]),
        correctId: at(1),
        rightTitle: "Exactly!",
        right: "Spending takes money away: 200 - 75.",
        wrong: "Does the money grow, or go away?",
      }),
      cardQuiz({
        line: "There are 6 boxes, each with 8 pencils. Which expression finds all the pencils?",
        visual: () => caseScene(OPERATOR_CASES.mode.situations),
        options: operatorCards([
          ["+", "6 + 8"],
          ["//", "6 // 8"],
          ["*", "6 * 8"],
        ]),
        correctId: at(2),
        rightTitle: "Exactly!",
        right: "Equal boxes repeat: 6 * 8.",
        wrong: "Six equal groups of 8. Which operator repeats a group?",
      }),
      cardQuiz({
        line: "17 chocolates shared among 5 students. Whole chocolates each?",
        visual: () => caseScene(OPERATOR_CASES.mode.situations),
        options: operatorCards([
          ["%", "17 % 5"],
          ["//", "17 // 5"],
          ["/", "17 / 5"],
        ]),
        correctId: at(1),
        rightTitle: "Exactly!",
        right: "17 // 5 = 3 complete chocolates each.",
        wrong: "Which operator counts complete groups?",
      }),
      cardQuiz({
        line: "Same 17 chocolates and 5 students. How many chocolates remain?",
        visual: () => caseScene(OPERATOR_CASES.mode.situations),
        options: operatorCards([
          ["//", "17 // 5"],
          ["/", "17 / 5"],
          ["%", "17 % 5"],
        ]),
        correctId: at(2),
        rightTitle: "Exactly!",
        right: "17 % 5 = 2 remain. You chose by meaning, not just by symbol.",
        wrong: "Which operator gives the remainder?",
      }),
    ],
  },

  // 19. Who is older?
  [STEP.older]: {
    step: STEP.older,
    title: "Who Is *Older?*",
    stages: [
      cardQuiz({
        line: "Is your teacher older than you?",
        visual: () => compareLab(OPERATOR_COMPARE_LAB.mode.everyday),
        options: yesNoCards(),
        correctId: at(0),
        rightTitle: "Yes!",
        right: "“My teacher is older than me” is correct. So the statement is True.",
        wrong: "Compare the two ages on the cards.",
      }),
      cardQuiz({
        line: "“My age is greater than my teacher's age.” Is that correct?",
        visual: () => compareLab(OPERATOR_COMPARE_LAB.mode.everyday),
        options: yesNoCards(),
        correctId: at(1),
        rightTitle: "No!",
        right: "The statement is incorrect. So it is False. We compare things and decide if a statement is correct.",
        wrong: "Is 13 greater than 35?",
      }),
    ],
  },

  // 20. Is this statement true or false?
  [STEP.trueFalse]: {
    step: STEP.trueFalse,
    title: "True or *False?*",
    stages: [
      cardQuiz({
        line: "My teacher is older than me.",
        question: "Is this statement correct?",
        visual: ({ attempt }) => <Versus replay={attempt} left={{ pic: P.teacher, label: "Teacher", value: "35 years" }} right={{ pic: P.student, label: "Me", value: "13 years" }} />,
        options: yesNoCards(),
        correctId: at(0),
        rightTitle: "True!",
        right: "Yes means the statement is True.",
        wrong: "Compare the ages on the cards.",
      }),
      cardQuiz({
        line: "A bicycle is faster than a walking person.",
        question: "Is this statement correct?",
        visual: ({ attempt }) => <Versus replay={attempt} left={{ pic: P.person, label: "Bicycle" }} right={{ pic: P.student, label: "Walking person" }} />,
        options: yesNoCards(),
        correctId: at(0),
        rightTitle: "True!",
        right: "Yes → True.",
        wrong: "Think about how fast each one goes.",
      }),
      cardQuiz({
        line: "A school bag is heavier than a pencil.",
        question: "Is this statement correct?",
        visual: ({ attempt }) => <Versus replay={attempt} left={{ pic: P.bag, label: "School bag" }} right={{ pic: P.pen, label: "Pencil" }} />,
        options: yesNoCards(),
        correctId: at(0),
        rightTitle: "True!",
        right: "Yes → True.",
        wrong: "Which one is harder to lift?",
      }),
      cardQuiz({
        line: "A 5-metre rope is shorter than a 2-metre rope.",
        question: "Is this statement correct?",
        visual: ({ attempt }) => <Versus replay={attempt} left={{ pic: P.gift, label: "Rope", value: "5 m" }} right={{ pic: P.gift, label: "Rope", value: "2 m" }} />,
        options: yesNoCards(),
        correctId: at(1),
        rightTitle: "False!",
        right: "No → False. True and False are Boolean values.",
        wrong: "Which number is smaller, 5 or 2?",
      }),
    ],
  },

  // 21. Let the computer compare.
  [STEP.computerCompares]: {
    step: STEP.computerCompares,
    title: "Let the Computer *Compare!*",
    stages: [
      {
        kind: "interaction",
        line: "A computer compares with symbols. 35 > 13 is True: 35 is greater than 13.",
        render: (api) => <SceneTurn api={api} scene="compare" mode={OPERATOR_COMPARE.mode.scale} />,
      },
    ],
  },

  // 22. Always read from left to right.
  [STEP.leftToRight]: {
    step: STEP.leftToRight,
    title: "Always Read *Left to Right*",
    stages: [
      {
        kind: "interaction",
        line: "Start from the left. In 8 > 5 the side touching 8 is open, so 8 is greater.",
        render: (api) => <SceneTurn api={api} scene="compare" mode={OPERATOR_COMPARE.mode.numberLine} />,
      },
      {
        kind: "interaction",
        line: "In 5 < 8 the side touching 5 is closed, so 5 is smaller.",
        render: (api) => <SceneTurn api={api} scene="compare" mode={OPERATOR_COMPARE.mode.numberLine} />,
      },
      quiz({
        line: "In 6 < 11 the left side is closed. What does that tell us?",
        options: neutral(["6 is smaller than 11.", "6 is greater than 11."]),
        correctId: at(0),
        rightTitle: "Exactly!",
        right: "Left side closed: the left number is smaller.",
        wrong: "Start from the left number and look at the side touching it.",
      }),
    ],
  },

  // 23. Read what the expression says.
  [STEP.readExpression]: {
    step: STEP.readExpression,
    title: "Read What the *Expression Says*",
    stages: [
      quiz({
        line: "Read the complete expression. What does it say?",
        question: "8 > 5",
        visual: () => compareScene(OPERATOR_COMPARE.mode.numberLine),
        options: neutral(["Eight is greater than five.", "Eight is less than five.", "Five is greater than eight."]),
        correctId: at(0),
        rightTitle: "Exactly!",
        right: "Every comparison says a statement: “Eight is greater than five.”",
        wrong: "Start with the number on the left, then the symbol.",
      }),
      quiz({
        line: "What does this one say?",
        question: "5 < 8",
        keepLine: true,
        keepAnswers: true,
        options: neutral(["Five is less than eight.", "Five is greater than eight.", "Eight is less than five."]),
        correctId: at(0),
        rightTitle: "Exactly!",
        right: "“Five is less than eight.”",
        wrong: "Read it from left to right.",
      }),
      quiz({
        line: "And this one?",
        question: "12 > 7",
        keepLine: true,
        keepAnswers: true,
        options: neutral(["Seven is greater than twelve.", "Twelve is greater than seven.", "Twelve is less than seven."]),
        correctId: at(1),
        rightTitle: "Exactly!",
        right: "“Twelve is greater than seven.”",
        wrong: "Start with 12, the number on the left.",
      }),
      quiz({
        line: "Read this one.",
        question: "4 < 9",
        keepLine: true,
        keepAnswers: true,
        options: neutral(["Four is less than nine.", "Four is greater than nine.", "Nine is less than four."]),
        correctId: at(0),
        rightTitle: "Exactly!",
        right: "“Four is less than nine.”",
        wrong: "Start with 4, the number on the left.",
      }),
      quiz({
        line: "Read this one.",
        question: "15 > 10",
        keepLine: true,
        keepAnswers: true,
        options: neutral(["Fifteen is less than ten.", "Ten is greater than fifteen.", "Fifteen is greater than ten."]),
        correctId: at(2),
        rightTitle: "Exactly!",
        right: "“Fifteen is greater than ten.”",
        wrong: "Start with 15, the number on the left.",
      }),
      quiz({
        line: "Read this one, even if it looks odd.",
        question: "6 < 3",
        keepLine: true,
        keepAnswers: true,
        options: neutral(["Six is greater than three.", "Six is less than three.", "Three is less than six."]),
        correctId: at(1),
        rightTitle: "Well read!",
        right: "“Six is less than three.” Reading it is not deciding if it is True: this one is False.",
        wrong: "Read it as written, from the left. Do not decide yet if it is true.",
      }),
    ],
  },

  // 24. Convert words into symbols.
  [STEP.wordsToSymbols]: {
    step: STEP.wordsToSymbols,
    title: "Write What the *Sentence Says*",
    stages: [
      {
        kind: "interaction",
        line: "“Twenty is greater than ten.”",
        render: (api) => <ExpressionStage api={api} lead={compareScene(OPERATOR_COMPARE.mode.six)} prompt="Build the expression for the sentence." tokens={["10", "20", ">", "<"]} accept={[["20", ">", "10"]]} hint="Start with the number the sentence starts with." result="True" />,
        finishPanel: { title: "That's right!", text: "20 > 10." },
      },
      {
        kind: "interaction",
        line: "“Five is less than twelve.”",
        render: (api) => <ExpressionStage api={api} lead={compareScene(OPERATOR_COMPARE.mode.six)} prompt="Build the expression for the sentence." tokens={["12", "<", ">", "5"]} accept={[["5", "<", "12"]]} hint="Start with the number the sentence starts with." result="True" />,
        finishPanel: { title: "That's right!", text: "5 < 12." },
      },
      {
        kind: "interaction",
        line: "“Thirty is greater than twenty-five.”",
        render: (api) => <ExpressionStage api={api} lead={compareScene(OPERATOR_COMPARE.mode.six)} prompt="Build the expression for the sentence." tokens={["25", ">", "30", "<"]} accept={[["30", ">", "25"]]} hint="Start with the number the sentence starts with." result="True" />,
        finishPanel: { title: "That's right!", text: "30 > 25." },
      },
      {
        kind: "interaction",
        line: "“Four is less than nine.”",
        render: (api) => <ExpressionStage api={api} lead={compareScene(OPERATOR_COMPARE.mode.six)} prompt="Build the expression for the sentence." tokens={["<", "9", "4", ">"]} accept={[["4", "<", "9"]]} hint="Start with the number the sentence starts with." result="True" />,
        finishPanel: { title: "That's right!", text: "4 < 9." },
      },
      {
        kind: "interaction",
        line: "“Fifteen is less than eight.”",
        render: (api) => <ExpressionStage api={api} lead={compareScene(OPERATOR_COMPARE.mode.six)} prompt="Build the expression for the sentence." tokens={["8", "15", "<", ">"]} accept={[["15", "<", "8"]]} hint="Start with the number the sentence starts with." result="False" />,
        finishPanel: { title: "Well written!", text: "15 < 8 matches the sentence, even though the statement is False. You can go both ways now." },
      },
    ],
  },

  // 25. Meet the six comparison operators.
  [STEP.sixOperators]: {
    step: STEP.sixOperators,
    title: "Six Ways to *Compare Values!*",
    stages: [
      {
        kind: "interaction",
        line: "Six symbols compare two values: == != > < >= <=. Each asks a different question.",
        render: (api) => <SceneTurn api={api} scene="compare" mode={OPERATOR_COMPARE.mode.six} />,
      },
      quiz({
        line: "In Python, = gives a value a name. Which symbol checks if two values are equal?",
        visual: () => compareScene(OPERATOR_COMPARE.mode.six),
        options: neutral(["=", "==", "!="]),
        correctId: at(1),
        rightTitle: "Exactly!",
        right: "== checks whether two values are equal. A single = is used for assignment.",
        wrong: "One of these asks “Is it equal?” and does not give a name.",
      }),
    ],
  },

  // 26. The number line challenge.
  [STEP.numberLine]: {
    step: STEP.numberLine,
    title: "The Number Line *Challenge*",
    stages: [
      {
        kind: "interaction",
        line: "Which number is greater, 8 or 5? Build the comparison.",
        render: (api) => (
          <ExpressionStage
            api={api}
            lead={compareScene(OPERATOR_COMPARE.mode.numberLine)}
            tokens={["8", "5", ">", "<"]}
            accept={[
              ["8", ">", "5"],
              ["5", "<", "8"],
            ]}
            hint="The number farther to the right is the greater one."
            result="True"
          />
        ),
        finishPanel: { title: "Right!", text: "8 > 5: “Eight is greater than five.” The number farther right is greater." },
      },
      {
        kind: "interaction",
        line: "Now 3 and 7.",
        render: (api) => (
          <ExpressionStage
            api={api}
            lead={compareScene(OPERATOR_COMPARE.mode.numberLine)}
            tokens={["3", "7", ">", "<"]}
            accept={[
              ["7", ">", "3"],
              ["3", "<", "7"],
            ]}
            hint="The number farther to the right is the greater one."
            result="True"
          />
        ),
        finishPanel: { title: "Right!", text: "3 < 7: “Three is less than seven.”" },
      },
      {
        kind: "interaction",
        line: "Now 9 and 2.",
        render: (api) => (
          <ExpressionStage
            api={api}
            lead={compareScene(OPERATOR_COMPARE.mode.numberLine)}
            tokens={["9", "2", ">", "<"]}
            accept={[
              ["9", ">", "2"],
              ["2", "<", "9"],
            ]}
            hint="The number farther to the right is the greater one."
            result="True"
          />
        ),
        finishPanel: { title: "Right!", text: "9 > 2: “Nine is greater than two.”" },
      },
      cardQuiz({
        line: "Place the right symbol between 4 and 6.",
        visual: () => compareScene(OPERATOR_COMPARE.mode.numberLine),
        question: "4 ? 6",
        // Two picture cards: each one's symbol on its coin, with its name under it.
        options: operatorCards([
          [">", "Greater"],
          ["<", "Less"],
        ]),
        correctId: at(1),
        rightTitle: "Exactly!",
        right: "4 < 6. A number line is another way to compare: farther right is greater.",
        wrong: "Is 4 farther left or farther right than 6?",
      }),
    ],
  },

  // 27. At least 100 points.
  [STEP.atLeast]: {
    step: STEP.atLeast,
    title: "At Least *100 Points!*",
    stages: [
      {
        kind: "interaction",
        line: "A game needs at least 100 points to unlock a level. Tap each score.",
        render: (api) => (
          <SymbolStage
            api={api}
            header={(current) => <GateHeader marks={[99, 100, 101]} limit="Unlock at 100" current={current} card />}
            groups={[
              {
                columns: 3,
                items: [
                  { id: "99", symbol: "99", title: "99 points: the gate stays shut.", result: false },
                  { id: "100", symbol: "100", title: "100 points: exactly enough.", result: true },
                  { id: "101", symbol: "101", title: "101 points: more than enough.", result: true },
                ],
              },
            ]}
          />
        ),
      },
      {
        kind: "interaction",
        line: "score >= 100: “Score is greater than or equal to 100.” Tap the scores where it is True.",
        render: (api) => (
          <MultiPickStage
            api={api}
            columns={3}
            correct={["100", "101"]}
            hint="At least 100 includes 100 itself."
            items={[
              { id: "99", label: "99", sub: "99 >= 100" },
              { id: "100", label: "100", sub: "100 >= 100" },
              { id: "101", label: "101", sub: "101 >= 100" },
            ]}
          />
        ),
        finishPanel: { title: "At least!", text: "Greater than or equal to includes the boundary value itself." },
      },
    ],
  },

  // 28. Understanding the maximum limit.
  [STEP.maxLimit]: {
    step: STEP.maxLimit,
    title: "Understanding the *Maximum Limit*",
    stages: [
      {
        kind: "interaction",
        line: "A ride has a maximum height of 150 cm. Who can enter? Tap each height.",
        render: (api) => (
          <SymbolStage
            api={api}
            big={false}
            header={(current) => <GateHeader marks={[145, 150, 155]} limit="Limit 150 cm" current={current} />}
            groups={[
              {
                columns: 3,
                items: [
                  { id: "145", symbol: "145", title: "145 cm: allowed.", result: true },
                  { id: "150", symbol: "150", title: "150 cm: allowed, exactly at the limit.", result: true },
                  { id: "155", symbol: "155", title: "155 cm: not allowed.", result: false },
                ],
              },
            ]}
          />
        ),
      },
      {
        kind: "interaction",
        line: "height <= 150: “Height is less than or equal to 150.” Tap the heights where it is True.",
        render: (api) => (
          <MultiPickStage
            api={api}
            columns={3}
            correct={["145", "150"]}
            hint="The maximum value itself is allowed."
            items={[
              { id: "145", label: "145", sub: "145 <= 150" },
              { id: "150", label: "150", sub: "150 <= 150" },
              { id: "155", label: "155", sub: "155 <= 150" },
            ]}
          />
        ),
        finishPanel: { title: "Includes the limit!", text: "Less than or equal to includes the maximum value itself." },
      },
    ],
  },
};
