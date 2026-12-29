import {
  AnimationClip,
  Mesh,
  NumberKeyframeTrack,
  QuaternionKeyframeTrack,
  Quaternion,
  VectorKeyframeTrack,
  type KeyframeTrack,
  type Object3D,
} from "three";

/**
 * Camila's face for a voice line, built from the line's Audio2Face file (`public/audios/Variable/`):
 * 52 ARKit blendshape weights per frame. Her model names its morph targets differently (CC4), and
 * moves the jaw, teeth and tongue with bones too. The numbers below were fitted against the
 * `Speech_…` clips baked into `Camila_full_v7.glb`.
 */
type FaceFile = { exportFps: number; facsNames: string[]; weightMat: number[][] };

/** The line's file; `name` is what follows `speech:` in the animation id (`<folder>/<mp3 name>`). */
export const camilaFaceUrl = (name: string) => encodeURI(`/audios/Variable/${name}_v3_0-claire_bsweight.json`);

/** Morph target → [ARKit weight, gain]. `L|R` in a name stands for both sides. */
type Mapping = Record<string, readonly [string, number]>;

const sides = (target: string, source: string, gain: number): Mapping => ({
  [`${target}_L`]: [`${source}Left`, gain],
  [`${target}_R`]: [`${source}Right`, gain],
});

const both = (targets: string[], source: string, gain: number): Mapping =>
  Object.fromEntries(targets.map((target) => [target, [source, gain] as const]));

/** For the face's own meshes (brows, eye occlusion, tongue), which follow the weights nearly one to one. */
const FACE: Mapping = {
  ...both(["Brow_Raise_Inner_L", "Brow_Raise_Inner_R"], "browInnerUp", 0.93),
  ...sides("Brow_Raise_Outer", "browOuterUp", 0.97),
  ...sides("Brow_Drop", "browDown", 0.97),
  ...sides("Brow_Compress", "browDown", 0.49),
  ...sides("Eye_Blink", "eyeBlink", 1),
  ...sides("Eyelash_Upper_Down", "eyeBlink", 1),
  ...sides("Eye_Squint", "eyeSquint", 0.93),
  ...sides("Eye_Wide", "eyeWide", 0.94),
  ...sides("Nose_Sneer", "noseSneer", 0.93),
  ...sides("Cheek_Raise", "cheekSquint", 0.81),
  ...both(["Cheek_Puff_L", "Cheek_Puff_R"], "cheekPuff", 0.9),
  ...sides("Mouth_Smile", "mouthSmile", 0.94),
  ...sides("Mouth_Smile_Sharp", "mouthSmile", 0.38),
  ...both(["Mouth_Roll_In_Lower_L", "Mouth_Roll_In_Lower_R"], "mouthRollLower", 0.91),
  Mouth_Close: ["mouthClose", 0.92],
  Jaw_Open: ["jawOpen", 0.88],
  ...sides("Eye_Face_Scrunch", "noseSneer", 0.28),
};

/** The body mesh (the skin), where the same shapes are stronger and want less of the weight. */
const SKIN: Mapping = {
  ...FACE,
  ...sides("Brow_Compress", "browDown", 0.31),
  ...sides("Eyelash_Upper_Up", "eyeWide", 0.6),
  ...sides("Eyelash_Upper_Down", "eyeBlink", 0.73),
  ...sides("Eyelash_Lower_Up", "eyeSquint", 0.34),
  ...sides("Eyelash_Lower_Down", "eyeWide", 0.3),
  ...sides("Nose_Nostril_Raise", "noseSneer", 0.36),
  ...both(["Nose_Nostril_Dilate_L", "Nose_Nostril_Dilate_R"], "jawOpen", 0.13),
  ...sides("Nose_Crease", "noseSneer", 0.47),
  ...sides("Mouth_Smile", "mouthSmile", 0.6),
  ...sides("Mouth_Smile_Sharp", "mouthSmile", 0.14),
  ...sides("Mouth_Frown", "mouthFrown", 0.25),
  ...sides("Mouth_Stretch", "mouthStretch", 0.77),
  ...sides("Mouth_Dimple", "mouthDimple", 0.5),
  ...sides("Mouth_Press", "mouthPress", 0.06),
  ...both(["Mouth_Pucker_Up_L", "Mouth_Pucker_Up_R", "Mouth_Pucker_Down_L", "Mouth_Pucker_Down_R"], "mouthPucker", 0.58),
  ...both(["Mouth_Funnel_Up_L", "Mouth_Funnel_Up_R", "Mouth_Funnel_Down_L", "Mouth_Funnel_Down_R"], "mouthFunnel", 0.54),
  Mouth_Shrug_Upper: ["mouthShrugUpper", 0.3],
  ...sides("Mouth_Up_Upper", "mouthUpperUp", 0.43),
  ...sides("Mouth_Down_Lower", "mouthLowerDown", 0.65),
  Mouth_Drop_Lower: ["mouthLowerDownRight", 0.17],
  Mouth_Close: ["mouthClose", 0.24],
  Jaw_Open: ["jawOpen", 0.7],
  Jaw_Forward: ["jawForward", 0.74],
};

/** A bone's `position` / `quaternion` as `rest + gain × weight`. */
type BoneMotion = { bone: string; property: "position" | "quaternion"; source: string; rest: number[]; gain: number[] };

const BONES: readonly BoneMotion[] = [
  { bone: "CC_Base_JawRoot", property: "quaternion", source: "jawOpen", rest: [-0.0001, -0.00008, 0.7119, 0.703], gain: [0, 0, 0.1227, -0.1364] },
  { bone: "CC_Base_JawRoot", property: "position", source: "jawForward", rest: [1.6411, 1.8303, -0.0748], gain: [0, 0.4646, 0] },
  { bone: "CC_Base_Teeth02", property: "position", source: "jawOpen", rest: [2.8763, 1.25, -0.0412], gain: [-0.1093, 0.0188, 0] },
  { bone: "CC_Base_Teeth02", property: "quaternion", source: "jawOpen", rest: [-1, 0.0019, -0.0001, 0.00016], gain: [0, 0.055, 0, 0] },
  { bone: "CC_Base_Tongue01", property: "position", source: "jawOpen", rest: [2.6533, 0.8995, -0.0034], gain: [-0.0981, -0.0058, 0.0022] },
  { bone: "CC_Base_Tongue01", property: "quaternion", source: "jawOpen", rest: [-0.0001, 0.0105, 0.0444, 0.999], gain: [0.0005, 0, -0.0567, 0.0017] },
];

/** The files hardly blink, so she does: first at 1 s, then every 3.2 s, shut and open in 0.2 s. */
const blink = (time: number) => Math.max(0, 1 - Math.abs(((time + 2.2) % 3.2) - 0.1) / 0.1);

/** The voice line's clip: the face from `file`, everything else held in the first frame of `body`. */
export const camilaFaceClip = (name: string, file: FaceFile, model: Object3D, body: AnimationClip) => {
  const times = file.weightMat.map((_, frame) => frame / file.exportFps);
  const duration = file.weightMat.length / file.exportFps;
  const column = (source: string) => {
    const index = file.facsNames.indexOf(source);
    return file.weightMat.map((row) => (index < 0 ? 0 : row[index]));
  };

  const face: KeyframeTrack[] = [];
  model.traverse((object) => {
    if (!(object instanceof Mesh) || !object.morphTargetDictionary) return;
    const targets = Object.entries(object.morphTargetDictionary);
    const mapping = targets.some(([target]) => target === "Mouth_Pucker_Up_L") ? SKIN : FACE;
    const values = new Float32Array(times.length * targets.length);
    for (const [target, offset] of targets) {
      const source = mapping[target];
      if (!source) continue;
      const [weight, gain] = source;
      column(weight).forEach((value, frame) => {
        const blinking = weight.startsWith("eyeBlink") ? blink(times[frame]) : 0;
        values[frame * targets.length + offset] = Math.min(1, Math.max(value, blinking) * gain);
      });
    }
    face.push(new NumberKeyframeTrack(`${object.uuid}.morphTargetInfluences`, times, values));
  });

  const rotation = new Quaternion();
  for (const { bone, property, source, rest, gain } of BONES) {
    const values = column(source).flatMap((weight) => {
      const value = rest.map((start, i) => start + gain[i] * weight);
      return property === "quaternion" ? rotation.fromArray(value).normalize().toArray() : value;
    });
    const Track = property === "quaternion" ? QuaternionKeyframeTrack : VectorKeyframeTrack;
    face.push(new Track(`${bone}.${property}`, times, values));
  }

  const moved = new Set(BONES.map(({ bone, property }) => `${bone}.${property}`));
  const held = body.tracks
    .filter((track) => !moved.has(track.name) && !track.name.endsWith("morphTargetInfluences"))
    .map((track) => {
      const first = Array.from(track.values.slice(0, track.getValueSize()));
      const Track = track.constructor as new (name: string, times: number[], values: number[]) => KeyframeTrack;
      return new Track(track.name, [0, duration], [...first, ...first]);
    });

  return new AnimationClip(`Speech_${name}`, duration, [...face, ...held]);
};
