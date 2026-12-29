"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Vector3, type Object3D } from "three";
import type { Character } from "./character";
import { AnimatedCharacter, SceneLights } from "./CharacterScene";
import { useSharedCharacter } from "./sharedCharacter";

/**
 * One 3D canvas for all the screens that show the character as a picture (see
 * `CharacterPortrait`), like the module's one bedroom (`roomHost`): every screen is a page
 * of its own, so a canvas made by each would make a WebGL context, compile the shaders and
 * upload the textures again on every one, and the screen would stall while it did. Here it
 * is made once, by `PortraitHost` (in the route's layout, behind its loading bar), drawn
 * its first frames there, and every screen just moves it into its own box.
 *
 * Between screens (and before the first) the canvas stands in a parking box off the
 * screen, the size of a phone's character box, so it never measures as empty and
 * collapses.
 */

/** How much of the character the camera shows: all of it, head to toe, the head and chest, close up, or just the head and neck (`face`, for a small avatar box). */
export type PortraitFraming = "full" | "bust" | "close" | "face";

type Pose = { animationId: string; lipSync: boolean; framing: PortraitFraming; sway: boolean };

const REST: Pose = { animationId: "idle-b", lipSync: false, framing: "full", sway: false };

let pose = REST;
/** The canvas has drawn its first frames: shaders compiled, textures uploaded. */
let drawn = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** What the character does: set by whichever screen has the canvas. */
export const setPortraitPose = (next: Pose) => {
  if (next.animationId === pose.animationId && next.lipSync === pose.lipSync && next.framing === pose.framing && next.sway === pose.sway) return;
  pose = next;
  emit();
};

/** Whether the canvas has drawn its first frames (so showing it won't stall). */
export const usePortraitDrawn = () => useSyncExternalStore(subscribe, () => drawn, () => false);

const setDrawn = (next: boolean) => {
  if (drawn === next) return;
  drawn = next;
  emit();
};

/**
 * The canvas's own size (px) never changes: a canvas that is resized has its drawing
 * buffers made again, which stalls the page for as long as the machine takes to do it (a
 * second or more on a slow one), so moving it into a box of another size would do just
 * that. It is drawn at this size and scaled to its slot's height with CSS instead.
 */
const HOST_WIDTH = 640;
const HOST_HEIGHT = 680;

let parking: HTMLDivElement | null = null;
let host: HTMLDivElement | null = null;

/** The box the canvas lives in, made the first time it is asked for. */
const getHost = () => {
  if (host && parking) return host;
  parking = document.createElement("div");
  parking.setAttribute("aria-hidden", "true");
  parking.style.cssText = `position:fixed;left:-10000px;top:0;width:${HOST_WIDTH}px;height:${HOST_HEIGHT}px;pointer-events:none;visibility:hidden`;
  document.body.appendChild(parking);
  host = document.createElement("div");
  // Centred across whatever it stands in, and scaled from its top, so the character stays where it is across.
  host.style.cssText = `position:absolute;left:50%;top:0;width:${HOST_WIDTH}px;height:${HOST_HEIGHT}px;margin-left:${-HOST_WIDTH / 2}px;transform-origin:50% 0;pointer-events:none`;
  parking.appendChild(host);
  return host;
};

/**
 * Puts the canvas into `slot` (a positioned box), scaled to the slot's height as it
 * changes. Returns what takes it out again, back to the parking box (if it is still in
 * `slot`: the next screen may have it already).
 */
export const placePortrait = (slot: HTMLElement) => {
  const element = getHost();
  // Unseen until a frame has been drawn for this box (see `FramingCamera`): the canvas still holds the last screen's picture,
  // or the head-to-toe one it was warmed up with, which showed for a moment before the close-up.
  element.style.visibility = "hidden";
  slot.appendChild(element);
  const fit = () => {
    element.style.transform = `scale(${slot.clientHeight / HOST_HEIGHT})`;
  };
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(slot);
  return () => {
    observer.disconnect();
    if (parking && element.parentElement === slot) {
      element.style.transform = "";
      parking.appendChild(element);
    }
  };
};

/** Counts the first frames, then says the canvas is ready: the first one compiles the shaders and uploads the textures. */
const DrawnAfterFrames = () => {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) setDrawn(true);
  });
  return null;
};

/**
 * Makes the canvas, once the shared character has loaded, and keeps it for as long as it
 * is mounted (the route's layout, so for every screen of the route). Shows nothing itself:
 * the canvas is in its box, which a screen's `CharacterPortrait` moves.
 */
export function PortraitHost() {
  const { character } = useSharedCharacter();
  const { animationId, lipSync } = useSyncExternalStore(subscribe, () => pose, () => REST);

  useEffect(() => () => setDrawn(false), []);

  if (!character) return null;
  return createPortal(
    <Canvas
      dpr={2}
      camera={{ fov: 32, near: 0.1, far: 50, position: CAMERA_POSITION, rotation: NO_ROTATION }}
      gl={{ antialias: true, alpha: true }}
      // The size is measured from the box's layout, not from what the screen's scale makes of it.
      resize={{ offsetSize: true }}
      flat
    >
      <SceneLights lights={character.lights} />
      <AnimatedCharacter character={character} animationId={animationId} runToken={0} playing lipSync={lipSync} onLoop={ignoreLoop} />
      <FramingCamera character={character} />
      <DrawnAfterFrames />
    </Canvas>,
    getHost(),
  );
}

/**
 * Head to toe, straight on (the camera is level, so nothing leans): the character
 * is 1.8 tall and stands on y = 0, so this shows 2.06 of height, from just under
 * the feet to 0.23 over the head, whatever the box's shape (the camera's view
 * is fixed by its height, so a wider box shows more at the sides, not more of the character).
 */
const CAMERA_POSITION: [number, number, number] = [0, 1.0, 3.6];
const NO_ROTATION: [number, number, number] = [0, 0, 0];

/**
 * Where the camera stands for each framing. `bust` is the same level camera, closer and
 * higher: it shows 1.44 m of height (from 0.29 m over the head to the chest) instead of
 * 2.06, so the head and chest fill the box. The canvas's own size is the same (see
 * `HOST_WIDTH`), so it is drawn that much sharper than a picture scaled up would be.
 * `face` is closer still and level with the head (the characters are all scaled to 1.8 m, so their heads are at about the same
 * height): it shows 1.0 m of height, and follows the head's x (see `FramingCamera`).
 */
const FRAMING_CAMERA: Record<PortraitFraming, readonly [number, number, number]> = {
  full: CAMERA_POSITION,
  bust: [0, 1.369, 2.507],
  /** The title screen with a room behind: head, shoulders and chest, the head's top about a quarter of the way down the stage; follows the head's x. */
  close: [0, 1.535, 1.334],
  face: [0, 1.62, 1.75],
};

/** How far (radians) each way, and how fast (radians of the swing per second), the camera goes with `sway`. */
const SWAY_ANGLE = 0.13;
const SWAY_SPEED = 0.8;

/** How far (radians) the head is turned up from the idle clip's pose in the `close` framing. */
const CLOSE_HEAD_LIFT = -0.5;

/** Turns the head up by `CLOSE_HEAD_LIFT` once per frame of the clip (`lifted` holds the value it left, to tell a frame the clip has not rewritten). */
const liftHead = (head: Object3D, lifted: { current: number }, by: number) => {
  if (head.rotation.x === lifted.current) return;
  head.rotation.x += by;
  lifted.current = head.rotation.x;
};

/** The hips bone, whatever the rig calls it (`mixamorigHips`, `J_Bip_C_Hips`, `CC_Base_Hip`). */
const HIPS_NAME = /hips?$/i;
/** The head bone (`mixamorigHead`, `J_Bip_C_Head`; not the `…HeadTop_End` tip). */
const HEAD_NAME = /head$/i;

const boneOf = (character: Character, name: RegExp): Object3D | undefined => {
  const found: Object3D[] = [];
  character.model.traverse((object) => {
    if (name.test(object.name)) found.push(object);
  });
  return found[0];
};

/**
 * Moves the camera to the pose's framing (the canvas draws every frame, so it shows at
 * once). Close up, it also follows the hips across: an idle animation shifts the weight
 * from side to side, which at that distance would take the character out of the middle.
 */
const FramingCamera = ({ character }: { character: Character }) => {
  const hips = useMemo(() => boneOf(character, HIPS_NAME), [character]);
  const head = useMemo(() => boneOf(character, HEAD_NAME), [character]);
  const boneAt = useMemo(() => new Vector3(), []);
  const lifted = useRef(NaN);
  useFrame(({ camera, clock }) => {
    // Read here, not passed in as a prop: the canvas's own React root gets a new prop a frame or more after the screen has put
    // the canvas in its box, and it showed there in the last screen's framing (head to toe, then jumping to the close-up).
    const { framing, sway } = pose;
    // This frame is drawn right after, before the browser paints: it can be seen now.
    if (host) host.style.visibility = "";
    const [x, y, z] = FRAMING_CAMERA[framing];
    // Close up it follows the hips (`bust`) or the head (`face`) across.
    const follows = framing === "bust" ? hips : framing === "face" || framing === "close" ? head : undefined;
    if (follows) {
      follows.getWorldPosition(boneAt);
      camera.position.set(boneAt.x, y, z);
      // The idle clip holds the head down: close up, lift it so the face looks at the camera (runs after the mixer's update).
      // (Only when the clip wrote the head this frame: otherwise the lift is already in it and would pile up.)
      if (framing === "close" && head) liftHead(head, lifted, character.closeHeadLift ?? CLOSE_HEAD_LIFT);
    } else {
      camera.position.set(x, y, z);
    }
    // Round the character and looking back at it (the framing's distance away).
    const turn = sway ? Math.sin(clock.elapsedTime * SWAY_SPEED) * SWAY_ANGLE : 0;
    camera.position.x += Math.sin(turn) * z;
    camera.position.z = Math.cos(turn) * z;
    camera.rotation.y = turn;
  });
  return null;
};

/** Nothing here ever loops into anything: the screen picks the animation. */
const ignoreLoop = () => {};
