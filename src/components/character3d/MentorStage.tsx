"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Mesh, Texture, type Object3D } from "three";
import type { Character } from "./character";
import {
  AnimatedCharacter,
  SceneLights,
  StaticCharacter,
} from "./CharacterScene";
import {
  retryCachedCharacter,
  useCachedCharacter,
  useReadyCharacters,
} from "./characterCache";
import type { CharacterId } from "./characterLook";

/**
 * The 3D character on the `/choose-character` page: the real model (`Male.glb`, `girl.glb`,
 * `Male_anime.glb`), idling, framed from the head to the thighs. One canvas for the whole
 * page, with the model swapped as the arrows move (a canvas made per mentor would make a
 * WebGL context each time). While a model loads it shows its progress, and textures/shaders
 * are warmed incrementally across frames so switching mentors never freezes the UI.
 *
 * The camera is level and straight on, like the shared canvas's (`portraitHost.tsx`); every
 * model is 1.8 tall standing on y = 0, so this shows 1.38 of height: 0.56 to 1.94.
 */
const CAMERA_POSITION: [number, number, number] = [0, 1.25, 2.4];
const NO_ROTATION: [number, number, number] = [0, 0, 0];

/** The card only shows the character idling; it never loops into anything. */
const ignoreLoop = () => {};

/** Downloading is this much of the percentage; parsing and decoding the textures is the rest. */
const DOWNLOAD_SHARE = 0.85;

/** Max milliseconds per frame spent uploading background textures vs foreground active-character textures. */
const BACKGROUND_BUDGET_MS = 3;
const FOREGROUND_BUDGET_MS = 12;

const collectTextures = (root: Object3D): Texture[] => {
  const unique = new Set<Texture>();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const mats = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of mats) {
      if (!material) continue;
      for (const value of Object.values(material)) {
        if (value instanceof Texture) unique.add(value);
      }
    }
  });
  return [...unique];
};

type MentorStageProps = {
  id: CharacterId;
  name: string;
  /** The card's colour, for the loading ring. */
  accent: string;
  /** Fired once `id`'s character has drawn its first WebGL frame. */
  onReady?: () => void;
};

/** Notifies `MentorStage` after `character` has completed at least one WebGL render pass. */
function DrawnSignal({
  character,
  onDrawn,
}: {
  character: Character;
  onDrawn: (drawn: Character) => void;
}) {
  const state = useRef<{ target: Character | null; frames: number }>({
    target: null,
    frames: 0,
  });
  useFrame(({ invalidate }) => {
    if (state.current.target !== character) {
      state.current = { target: character, frames: 1 };
      invalidate();
      return;
    }
    state.current.frames += 1;
    if (state.current.frames === 2) {
      onDrawn(character);
    }
  });
  return null;
}

/**
 * Incrementally uploads textures (`gl.initTexture`) and precompiles shaders (`gl.compileAsync`)
 * for loaded characters across frames so switching between mentors never freezes the main thread.
 */
function WarmupManager({
  activeCharacter,
  activeDrawn,
  readyCharacters,
  warmedSet,
  onWarmed,
}: {
  activeCharacter: Character | null;
  activeDrawn: boolean;
  readyCharacters: readonly Character[];
  warmedSet: WeakSet<Character>;
  onWarmed: () => void;
}) {
  const { gl, camera, scene } = useThree();
  const compiling = useRef(new WeakSet<Character>());
  const jobRef = useRef<{
    char: Character;
    textures: Texture[];
    index: number;
  } | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useFrame(() => {
    // Pick next target: prioritize activeCharacter; only warm others once activeCharacter is on screen.
    const nextTarget =
      activeCharacter &&
      !warmedSet.has(activeCharacter) &&
      !compiling.current.has(activeCharacter)
        ? activeCharacter
        : activeDrawn
          ? readyCharacters.find(
              (c) => !warmedSet.has(c) && !compiling.current.has(c),
            ) ?? null
          : null;

    if (!nextTarget) {
      jobRef.current = null;
      return;
    }

    if (!jobRef.current || jobRef.current.char !== nextTarget) {
      jobRef.current = {
        char: nextTarget,
        textures: collectTextures(nextTarget.scene),
        index: 0,
      };
    }

    const job = jobRef.current;
    const isForeground = job.char === activeCharacter;
    const deadline =
      performance.now() +
      (isForeground ? FOREGROUND_BUDGET_MS : BACKGROUND_BUDGET_MS);
    let uploaded = 0;

    while (job.index < job.textures.length) {
      gl.initTexture(job.textures[job.index]);
      job.index += 1;
      uploaded += 1;
      if (
        (!isForeground && uploaded >= 3) ||
        performance.now() >= deadline
      ) {
        break;
      }
    }

    if (job.index < job.textures.length) return;

    // All textures uploaded; compile shaders asynchronously and mark warmed.
    const target = job.char;
    jobRef.current = null;
    compiling.current.add(target);
    gl.compileAsync(target.scene, camera, scene).then(
      () => {
        warmedSet.add(target);
        if (mountedRef.current) onWarmed();
      },
      () => {
        warmedSet.add(target);
        if (mountedRef.current) onWarmed();
      },
    );
  });

  return null;
}

export function MentorStage({ id, name, accent, onReady }: MentorStageProps) {
  const preview = useCachedCharacter(id);
  const readyCharacters = useReadyCharacters();
  const character = preview.status === "ready" ? preview.character : null;

  const [warmedSet] = useState(() => new WeakSet<Character>());
  const [, setWarmVersion] = useState(0);
  const [drawnCharacter, setDrawnCharacter] = useState<Character | null>(null);

  const isWarmed = character !== null && warmedSet.has(character);
  const isDrawn = character !== null && drawnCharacter === character;

  const bumpWarm = useCallback(() => {
    setWarmVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (isDrawn) onReady?.();
  }, [isDrawn, onReady]);

  const fraction =
    preview.status === "loading"
      ? preview.phase === "download"
        ? preview.fraction * DOWNLOAD_SHARE
        : DOWNLOAD_SHARE
      : character
        ? DOWNLOAD_SHARE
        : 0;

  const showOverlay = !character || !isWarmed;
  const hasPendingWarmup =
    (character !== null && !isWarmed) ||
    (isDrawn && readyCharacters.some((c) => !warmedSet.has(c)));
  const needContinuousLoop =
    !isDrawn || hasPendingWarmup || (character !== null && id !== "male");

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={[1, 2]}
        camera={{
          fov: 32,
          near: 0.1,
          far: 50,
          position: CAMERA_POSITION,
          rotation: NO_ROTATION,
        }}
        gl={{
          antialias: true,
          alpha: true,
        }}
        flat
        frameloop={needContinuousLoop ? "always" : "demand"}
      >
        {character && <SceneLights lights={character.lights} />}
        <WarmupManager
          activeCharacter={character}
          activeDrawn={isDrawn}
          readyCharacters={readyCharacters}
          warmedSet={warmedSet}
          onWarmed={bumpWarm}
        />
        {character &&
          isWarmed &&
          (id === "male" ? (
            <StaticCharacter key={id} character={character} />
          ) : (
            <AnimatedCharacter
              key={id}
              character={character}
              animationId="idle-b"
              runToken={0}
              playing
              lipSync={false}
              onLoop={ignoreLoop}
            />
          ))}
        {character && isWarmed && (
          <DrawnSignal character={character} onDrawn={setDrawnCharacter} />
        )}
      </Canvas>

      {showOverlay && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[14px] leading-5 font-medium text-[#444444] dark:text-white">
          {preview.status === "error" ? (
            <>
              <p>{name} didn&apos;t load.</p>
              <button
                type="button"
                onClick={() => retryCachedCharacter(id)}
                className="cursor-pointer rounded-full px-4 py-1 text-white"
                style={{ backgroundColor: accent }}
              >
                Try again
              </button>
            </>
          ) : (
            <>
              <span
                aria-hidden
                className="size-9 animate-spin rounded-full border-[3px] border-black/10 dark:border-white/15"
                style={{ borderTopColor: accent }}
              />
              <p>
                {character ? `Preparing ${name}…` : `Loading ${name}…`}
                {!character && fraction > 0
                  ? ` ${Math.round(fraction * 100)}%`
                  : ""}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
