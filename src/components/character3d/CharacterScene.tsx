"use client";

import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { voiceTime } from "./voiceClock";
import {
  AnimationMixer,
  CanvasTexture,
  LoopOnce,
  LoopRepeat,
  NeutralToneMapping,
  NoToneMapping,
  type AnimationAction,
} from "three";
import type { Character, LightRig } from "./character";

type Vec3 = [number, number, number];

/**
 * The character is 1.8 tall and stands on y = 0: this frames it head to toe, with
 * room above for the levitate animation, which lifts it about 0.4.
 */
const CAMERA_POSITION: Vec3 = [0, 1.35, 4.5];
const CAMERA_TARGET: Vec3 = [0, 1.05, 0];

/** A frame this long (a hidden tab, or the loop resuming after a pause) is treated as 100 ms. */
const MAX_FRAME_SECONDS = 0.1;

/** The blend into a voice line's clip. */
const SPEECH_FADE_SECONDS = 0.08;
/** How long one animation blends into the next. */
const FADE_SECONDS = 0.3;

type AnimatedCharacterProps = {
  character: Character;
  animationId: string;
  /** Bumped to start the animation over, including when it is the one already playing. */
  runToken: number;
  playing: boolean;
  /** The animation has played through once and starts over. */
  onLoop: () => void;
  /**
   * The mouth moves, for an animation that has a lip-sync clip. Turning it on starts
   * that clip from its start and the body carries on, so a voice that says the lip clip's
   * line only after something else can have it begin with that line.
   */
  lipSync?: boolean;
};

/** What plays for one animation: the body, and the mouth when it has a lip-sync clip. */
type Playback = { body: AnimationAction; lips: AnimationAction | null };

export const AnimatedCharacter = ({
  character,
  animationId,
  runToken,
  playing,
  onLoop,
  lipSync = true,
}: AnimatedCharacterProps) => {
  const { mixer, playbacks } = useMemo(() => {
    const mixer = new AnimationMixer(character.model);
    const playbacks = new Map<string, Playback>();
    for (const { id, clip, lipSync: lipClip } of character.animations) {
      const body = mixer.clipAction(clip);
      body.setLoop(LoopRepeat, Infinity);
      const lips = lipSync && lipClip ? mixer.clipAction(lipClip) : null;
      lips?.setLoop(LoopRepeat, Infinity);
      playbacks.set(id, { body, lips });
    }
    return { mixer, playbacks };
  }, [character, lipSync]);
  const current = useRef<Playback | null>(null);

  // A voice line's clip is made from its file the first time it is asked for; until it is ready the last pose carries on.
  const [built, setBuilt] = useState(0);
  useEffect(() => {
    if (!animationId.startsWith("speech:") || playbacks.has(animationId) || !character.speech) return;
    let cancelled = false;
    character
      .speech(animationId.slice("speech:".length))
      .then((clip) => {
        if (cancelled) return;
        // As long as its audio: played once and held, never started over.
        const body = mixer.clipAction(clip);
        body.setLoop(LoopOnce, 1);
        body.clampWhenFinished = true;
        playbacks.set(animationId, { body, lips: null });
        setBuilt((count) => count + 1);
      })
      .catch((error) => console.error(error));
    return () => {
      cancelled = true;
    };
  }, [character, mixer, playbacks, animationId]);

  // Start the chosen animation, blending out of the one that was playing.
  useEffect(() => {
    const next = playbacks.get(animationId);
    if (!next) return;
    const previous = current.current;
    // Two animations that are the same clip (a model with one) don't restart each other.
    if (previous && previous !== next && previous.body === next.body) {
      current.current = next;
      return;
    }
    next.body.reset().play();
    if (previous && previous !== next) {
      // A voice line starts almost at once, so it begins with the sound.
      previous.body.crossFadeTo(next.body, animationId.startsWith("speech:") ? SPEECH_FADE_SECONDS : FADE_SECONDS, false);
      previous.lips?.fadeOut(FADE_SECONDS);
    }
    current.current = next;
  }, [playbacks, animationId, runToken, built]);

  // The mouth: starts over with the body, or when `lipSync` turns on, and goes still when it turns off.
  useEffect(() => {
    const lips = current.current?.lips;
    if (!lips) return;
    if (lipSync) lips.reset().play();
    else lips.fadeOut(FADE_SECONDS);
  }, [playbacks, animationId, runToken, lipSync]);

  // An animation blending out also loops; only the one that is playing counts.
  useEffect(() => {
    const handleLoop = (event: { action: AnimationAction }) => {
      if (event.action === current.current?.body) onLoop();
    };
    mixer.addEventListener("loop", handleLoop);
    return () => mixer.removeEventListener("loop", handleLoop);
  }, [mixer, onLoop]);

  useEffect(
    () => () => {
      mixer.stopAllAction();
      current.current = null;
    },
    [mixer, character],
  );

  // Paused is a clock that doesn't advance: the pose stays, the camera still moves.
  useFrame((_, delta) => {
    // A voice line follows the audio's own time; with no audio playing it runs on its own clock.
    const line = current.current;
    if (line && animationId.startsWith("speech:")) {
      const heard = voiceTime();
      line.body.paused = heard !== undefined;
      if (heard !== undefined) line.body.time = Math.min(heard, line.body.getClip().duration);
    }
    if (playbacks.size > 0) {
      mixer.update(playing ? Math.min(delta, MAX_FRAME_SECONDS) : 0);
    }
  });

  return <primitive object={character.scene} />;
};

/**
 * Renders a character without an animation mixer.
 * Used for GLB models that contain no animation clips.
 */
export const StaticCharacter = ({ character }: { character: Character }) => {
  return <primitive object={character.scene} />;
};

/**
 * A glTF viewer's look, for a PBR model: all its light comes from a studio environment (three's own procedural room,
 * nothing to download), with the Neutral tone mapping at `exposure`. Put back as it was when the character leaves.
 */
const Studio = ({ exposure }: { exposure: number }) => {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene, invalidate } = get();
    const generator = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    scene.environment = target.texture;
    invalidate();
    return () => {
      scene.environment = null;
      gl.toneMapping = NoToneMapping;
      gl.toneMappingExposure = 1;
      room.dispose();
      target.dispose();
      generator.dispose();
    };
  }, [get]);
  // Set on every frame drawn: the canvas's own `flat` puts "no tone mapping" back whenever it is configured again.
  useFrame(({ gl }) => {
    gl.toneMapping = NeutralToneMapping;
    gl.toneMappingExposure = exposure;
  });
  return null;
};

/** The light the character is seen in, wherever it is shown: its own rig (`Character.lights`). */
export const SceneLights = ({ lights }: { lights: LightRig }) =>
  lights.studio ? (
    <Studio exposure={lights.studio.exposure} />
  ) : (
    <>
      <hemisphereLight args={["#ffffff", lights.ground, lights.ambient]} />
      <directionalLight position={[3, 5, 4]} intensity={lights.key} />
      <directionalLight position={[-4, 3, -3]} intensity={lights.rim} color="#7fe0c8" />
      {lights.front !== undefined && <directionalLight position={[0, 1.8, 4]} intensity={lights.front} />}
    </>
  );

const SHADOW_TEXTURE_SIZE = 128;

/** A soft dark disc under the feet: a baked radial gradient, so it costs no render pass of its own. */
export const GroundShadow = () => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = SHADOW_TEXTURE_SIZE;
    canvas.height = SHADOW_TEXTURE_SIZE;
    const context = canvas.getContext("2d");
    if (context) {
      const middle = SHADOW_TEXTURE_SIZE / 2;
      const gradient = context.createRadialGradient(
        middle,
        middle,
        0,
        middle,
        middle,
        middle,
      );
      gradient.addColorStop(0, "rgba(0, 0, 0, 0.5)");
      gradient.addColorStop(0.5, "rgba(0, 0, 0, 0.22)");
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, SHADOW_TEXTURE_SIZE, SHADOW_TEXTURE_SIZE);
    }
    return new CanvasTexture(canvas);
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.003}>
      <planeGeometry args={[1.2, 1.2]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
};

type ControlsProps = {
  autoRotate: boolean;
  /** Bumped to send the camera back to where it started. */
  resetToken: number;
};

const Controls = ({ autoRotate, resetToken }: ControlsProps) => {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const orbit = controls.current;
    if (resetToken === 0 || !orbit) return;
    // With damping, a flick leaves rotation still to come that would carry on from
    // the new position. An update without damping spends it all, so none is left.
    orbit.enableDamping = false;
    orbit.update();
    orbit.enableDamping = true;
    camera.position.set(...CAMERA_POSITION);
    orbit.target.set(...CAMERA_TARGET);
    orbit.update();
    invalidate();
  }, [resetToken, camera, invalidate]);

  return (
    <OrbitControls
      ref={controls}
      target={CAMERA_TARGET}
      // The view only turns: no zoom (wheel or pinch) and no pan. Without zoom the
      // wheel also scrolls the page over the canvas instead of being swallowed by it.
      enableZoom={false}
      enablePan={false}
      enableDamping
      autoRotate={autoRotate}
      autoRotateSpeed={2}
      // Never above the head, never under the floor.
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI / 2}
    />
  );
};

type CharacterSceneProps = {
  character: Character;
  animationId: string;
  runToken: number;
  playing: boolean;
  autoRotate: boolean;
  resetToken: number;
  onLoop: () => void;
};

export const CharacterScene = ({
  character,
  animationId,
  runToken,
  playing,
  autoRotate,
  resetToken,
  onLoop,
}: CharacterSceneProps) => (
  <Canvas
    dpr={2}
    camera={{ fov: 32, near: 0.1, far: 50, position: CAMERA_POSITION }}
    gl={{ antialias: true, alpha: true }}
    // No tone mapping: the skin texture shows in its own colours instead of ACES' dimmer, flatter ones.
    flat
    // Nothing moves while paused (or on a static character): stop drawing frames until the user does something.
    frameloop={
      (playing && character.animations.length > 0) || autoRotate
        ? "always"
        : "demand"
    }
  >
    <SceneLights lights={character.lights} />

    <AnimatedCharacter
      character={character}
      animationId={animationId}
      runToken={runToken}
      playing={playing}
      onLoop={onLoop}
    />
    <GroundShadow />
    <Controls autoRotate={autoRotate} resetToken={resetToken} />
  </Canvas>
);
