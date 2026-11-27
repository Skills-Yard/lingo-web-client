"use client";

import { useReducer } from "react";
import { ANIMATIONS } from "./character";
import { TOUR } from "./show";

type ShowState = {
  animationId: string;
  /** Bumped to start the animation over, including when it is the one already playing. */
  runToken: number;
  playing: boolean;
  finished: boolean;
  /** How many times the animation has played through since it started. */
  loops: number;
  /** Where "Play all" is, as an index into `TOUR`; null when the visitor picked the animation. */
  step: number | null;
};

type ShowAction =
  | { type: "pick"; id: string }
  | { type: "playAll" }
  | { type: "stopTour" }
  | { type: "togglePlaying" }
  /** The animation has played through once. */
  | { type: "loop" }
  /** The animation's voice has ended, or couldn't be played. */
  | { type: "voiceEnded"; failed: boolean };

const INITIAL: ShowState = {
  animationId: ANIMATIONS[0].id,
  runToken: 0,
  playing: true,
  finished: false,
  loops: 0,
  step: null,
};

const start = (state: ShowState, animationId: string, step: number | null): ShowState => ({
  ...state,
  animationId,
  step,
  playing: true,
  finished: false,
  loops: 0,
  runToken: state.runToken + 1,
});

const finish = (state: ShowState): ShowState => ({ ...state, step: null, playing: false, finished: true });

/** Advance through the tour and hold the pose when it ends. */
const advance = (state: ShowState, step: number): ShowState => {
  const next = TOUR[step + 1];
  return next ? start(state, next.id, step + 1) : finish(state);
};

const show = (state: ShowState, action: ShowAction): ShowState => {
  switch (action.type) {
    case "pick":
      return start(state, action.id, null);
    case "playAll":
      return start(state, TOUR[0].id, 0);
    case "stopTour":
      return { ...state, step: null };
    case "togglePlaying":
      return state.finished ? start(state, state.animationId, null) : { ...state, playing: !state.playing };
    case "loop": {
      const loops = state.loops + 1;
      const needed = state.step === null ? undefined : TOUR[state.step]?.loops;
      return state.step !== null && needed !== undefined && loops >= needed
        ? advance(state, state.step)
        : { ...state, loops };
    }
    case "voiceEnded":
      if (state.step !== null) return advance(state, state.step);
      return action.failed ? state : finish(state);
  }
};

/** What is playing, and where "Play all" is in its round. */
export const useShow = () => useReducer(show, INITIAL);
