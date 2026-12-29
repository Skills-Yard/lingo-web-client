/*
 * Makes `public/animations/Camila_lite.glb`, the file the app loads, from `Camila_full_v7.glb` (not kept in the folder:
 * get it back first with `git checkout efaae80 -- public/animations/Camila_full_v7.glb`):
 *   node scripts/shrink-camila.mjs
 * - only the `Body` animation, and of it only two moments (0, the one the app holds, and STILL_SECONDS)
 * - textures as WebP: 1024 px for what is seen close up, 512 px for the rest
 * - face shapes without their normals
 */
import fs from "node:fs";
import sharp from "sharp";

const SOURCE = "public/animations/Camila_full_v7.glb";
const OUTPUT = "public/animations/Camila_lite.glb";
/** A second moment of the clip kept beside the first (hands low in front), for posing from. */
const STILL_SECONDS = 50.5;

const file = fs.readFileSync(SOURCE);
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength));
const bin = file.subarray(20 + jsonLength + 8);
const viewBytes = (index) => {
  const view = gltf.bufferViews[index];
  return bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
};

const chunks = [];
let length = 0;
const views = [];
const addView = (data, extra = {}) => {
  const pad = (4 - (length % 4)) % 4;
  if (pad) chunks.push(Buffer.alloc(pad));
  length += pad;
  views.push({ buffer: 0, byteOffset: length, byteLength: data.length, ...extra });
  chunks.push(data);
  length += data.length;
  return views.length - 1;
};
const copied = new Map();
const copyView = (index) => {
  if (!copied.has(index)) {
    const { byteStride, target } = gltf.bufferViews[index];
    copied.set(index, addView(viewBytes(index), { ...(byteStride && { byteStride }), ...(target && { target }) }));
  }
  return copied.get(index);
};

const accessors = [];
const kept = new Map();
const keep = (index) => {
  if (!kept.has(index)) {
    const accessor = structuredClone(gltf.accessors[index]);
    if (accessor.bufferView !== undefined) accessor.bufferView = copyView(accessor.bufferView);
    if (accessor.sparse) {
      accessor.sparse.indices.bufferView = copyView(accessor.sparse.indices.bufferView);
      accessor.sparse.values.bufferView = copyView(accessor.sparse.values.bufferView);
    }
    kept.set(index, accessors.push(accessor) - 1);
  }
  return kept.get(index);
};

/** An accessor's floats (the animations' are all plain floats). */
const floats = (index) => {
  const accessor = gltf.accessors[index];
  if (accessor.componentType !== 5126 || accessor.sparse) throw new Error(`accessor ${index} is not plain floats`);
  const size = { SCALAR: 1, VEC3: 3, VEC4: 4 }[accessor.type];
  const view = gltf.bufferViews[accessor.bufferView];
  const data = viewBytes(accessor.bufferView);
  const stride = view.byteStride ?? size * 4;
  const rows = Array.from({ length: accessor.count }, (_, row) =>
    Array.from({ length: size }, (_, column) => data.readFloatLE((accessor.byteOffset ?? 0) + row * stride + column * 4)));
  return { rows, type: accessor.type };
};
const addFloats = (values, type, count) => {
  const data = Buffer.alloc(values.length * 4);
  values.forEach((value, i) => data.writeFloatLE(value, i * 4));
  const accessor = { bufferView: addView(data), componentType: 5126, count, type };
  if (type === "SCALAR") Object.assign(accessor, { min: [Math.min(...values)], max: [Math.max(...values)] });
  return accessors.push(accessor) - 1;
};

for (const mesh of gltf.meshes) {
  for (const primitive of mesh.primitives) {
    for (const name in primitive.attributes) primitive.attributes[name] = keep(primitive.attributes[name]);
    if (primitive.indices !== undefined) primitive.indices = keep(primitive.indices);
    primitive.targets = primitive.targets?.map(({ POSITION }) => ({ POSITION: keep(POSITION) }));
  }
}
for (const skin of gltf.skins ?? []) skin.inverseBindMatrices = keep(skin.inverseBindMatrices);

const body = gltf.animations.find(({ name }) => name === "Body");
body.samplers = body.samplers.map((sampler, index) => {
  const times = floats(sampler.input).rows.map(([time]) => time);
  const found = times.findIndex((time) => time >= STILL_SECONDS);
  const keys = [0, found < 0 ? times.length - 1 : found];
  const output = floats(sampler.output);
  const perKey = output.rows.length / times.length;
  const values = keys.flatMap((key) => output.rows.slice(key * perKey, (key + 1) * perKey).flat());
  if (!body.channels.some((channel) => channel.sampler === index)) throw new Error("unused sampler");
  return {
    input: addFloats([0, STILL_SECONDS], "SCALAR", 2),
    output: addFloats(values, output.type, 2 * perKey),
    interpolation: "STEP",
  };
});
gltf.animations = [body];

/** Seen close up: the face's skin, eyes and hair, and the shirt's colour. */
const large = new Set();
for (const material of gltf.materials) {
  const texture = material.pbrMetallicRoughness?.baseColorTexture;
  if (texture && /Skin_Head|Hair|Std_Eye_|Shirt|Brow/.test(material.name)) large.add(gltf.textures[texture.index].source);
}
for (const [index, image] of gltf.images.entries()) {
  const size = large.has(index) ? 1024 : 512;
  const data = await sharp(viewBytes(image.bufferView))
    .resize(size, size, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100 })
    .toBuffer();
  image.bufferView = addView(data);
  image.mimeType = "image/webp";
}
for (const texture of gltf.textures) {
  const source = texture.source ?? texture.extensions?.EXT_texture_webp?.source;
  delete texture.source;
  texture.extensions = { ...texture.extensions, EXT_texture_webp: { source } };
}
for (const list of ["extensionsUsed", "extensionsRequired"]) gltf[list] = [...new Set([...(gltf[list] ?? []), "EXT_texture_webp"])];

gltf.accessors = accessors;
gltf.bufferViews = views;
const binary = Buffer.concat([...chunks, Buffer.alloc((4 - (length % 4)) % 4)]);
gltf.buffers = [{ byteLength: binary.length }];
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = (...words) => Buffer.from(new Uint32Array(words).buffer);
fs.writeFileSync(OUTPUT, Buffer.concat([
  header(0x46546c67, 2, 12 + 8 + json.length + 8 + binary.length),
  header(json.length, 0x4e4f534a), json,
  header(binary.length, 0x004e4942), binary,
]));
console.log(`${OUTPUT}: ${fs.statSync(OUTPUT).size} bytes`);
