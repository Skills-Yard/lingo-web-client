# Conditions module: pictures

Own icons are in `public/images/conditions/` and are being added screen by screen. So far screen 1: `screen-1.1.png` (Yes), `screen1.2.png` (No), `screen2.1.png`, `screen2.2.png`, `screen2.3.png` (the three rows of its second question, and the same three on its third). They are drawn at their own size (`OWN_ART` in `components/conditions/screen.ts`). The picture above them (the marks card) is still drawn in code; an artboard for it is to come. The fourth part of screen 1 follows its design picture: the "Marks ≥ 40" card is `PassMarkCard` (`visuals.tsx`, an SVG drawn from that picture until there is art for it) over the `large` rows of `PredictTestStage` (`look: "large"`, used only there).

Screen 2 follows its design pictures too: its four cards are `money-icon.png` in `ScenesStage`'s `big` look (used only there), and over its question is `AgeCheckCard` (`visuals.tsx`, an SVG drawn from the picture until there is art for it) with the same three row icons as screen 1.

Every other card and answer uses the **stand-ins** of the Operators module (`src/components/operators/pictures.ts`, `P`), which come from the Sequence and Command modules. See [operators-art.md](operators-art.md) for the table and for how to swap in real pictures (change the one line in `P`; every screen that shows it follows).

Everything else is drawn in code:

- `src/components/conditions/visuals.tsx`: screen 1's "Marks ≥ 40" card, screen 2's check card, the True/False result cards, the number line around zero, and the range lines (filled or open ends, or the outside of a range).
- `src/components/conditions/interactions.tsx`: predict-the-result rows, the combination explorer (dessert order, Anjali and Ravi, the reversed statement), the reveal tables (truth tables), the step-by-step path and the share-into-two-groups experiment.
- The expression builder and the ordering interaction are shared from the Operators module (`components/operators/interactions.tsx`); the words `and`, `or` and `not` are drawn as operators in it.
