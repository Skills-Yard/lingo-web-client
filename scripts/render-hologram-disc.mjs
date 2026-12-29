/*
 * Renders the hologram's projector disc, a 3D model made here, to `public/images/hologram-disc.webp`:
 *   node scripts/render-hologram-disc.mjs
 * It is drawn once, by headless Chrome with the project's three.js, so no screen needs a second 3D canvas for it.
 * It prints where the glowing top's middle and the three lights are in the picture (for `CharacterAvatar.tsx`).
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const WIDTH = 600;
const HEIGHT = 228;

const page = `<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(${WIDTH}, ${HEIGHT});
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(14, ${WIDTH / HEIGHT}, 0.1, 20);
const tilt = 17 * Math.PI / 180, far = 4.45;
camera.position.set(0, Math.sin(tilt) * far, Math.cos(tilt) * far);
camera.lookAt(0, -0.035, 0);
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-2, 4, 3); scene.add(key);

const lathe = (points, material) => scene.add(new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 160), material));
const shell = new THREE.MeshPhysicalMaterial({ color: 0xe9eef5, metalness: 0.45, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.15 });
const chrome = new THREE.MeshStandardMaterial({ color: 0x8d99aa, metalness: 0.95, roughness: 0.28 });
lathe([[0, -0.23], [0.74, -0.23], [0.86, -0.21], [0.93, -0.17]], chrome);
lathe([[0.93, -0.17], [0.985, -0.11], [1.0, -0.03], [1.0, 0.055], [0.985, 0.095], [0.95, 0.12], [0.89, 0.13], [0.85, 0.125], [0.83, 0.1]], shell);

const gradient = document.createElement("canvas"); gradient.width = gradient.height = 512;
const paint = gradient.getContext("2d");
const glow = paint.createRadialGradient(256, 256, 0, 256, 256, 256);
for (const [at, colour] of [[0, "#ffffff"], [0.35, "#d6f3ff"], [0.68, "#5cc8f8"], [0.9, "#1ba6ea"], [1, "#0b7fc4"]]) glow.addColorStop(at, colour);
paint.fillStyle = glow; paint.fillRect(0, 0, 512, 512);
paint.strokeStyle = "rgba(255,255,255,0.55)"; paint.lineWidth = 4;
for (const radius of [120, 190]) { paint.beginPath(); paint.arc(256, 256, radius, 0, Math.PI * 2); paint.stroke(); }
const map = new THREE.CanvasTexture(gradient); map.colorSpace = THREE.SRGBColorSpace;
const top = new THREE.Mesh(new THREE.CircleGeometry(0.832, 160), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
top.rotation.x = -Math.PI / 2; top.position.y = 0.102; scene.add(top);
const ring = (radius, tube, y, colour) => { const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 16, 200), new THREE.MeshBasicMaterial({ color: colour, toneMapped: false })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; scene.add(mesh); };
ring(0.838, 0.017, 0.118, 0x6fd8ff);
ring(0.932, 0.009, -0.17, 0x38bdf8);

// The dark window on the front, bent round the disc, with its three lights.
const pill = document.createElement("canvas"); pill.width = 512; pill.height = 112;
const ink = pill.getContext("2d");
ink.fillStyle = "#151d2b"; ink.beginPath(); ink.roundRect(4, 4, 504, 104, 52); ink.fill();
const face = new THREE.CanvasTexture(pill); face.colorSpace = THREE.SRGBColorSpace;
scene.add(new THREE.Mesh(new THREE.CylinderGeometry(1.004, 1.004, 0.12, 64, 1, true, -0.34, 0.68), new THREE.MeshBasicMaterial({ map: face, transparent: true, toneMapped: false })));
scene.children.at(-1).position.set(0, 0.008, 0);
const lights = [-0.17, 0, 0.17].map((angle) => new THREE.Vector3(Math.sin(angle) * 1.012, 0.008, Math.cos(angle) * 1.012));
for (const at of lights) { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.033, 24, 16), new THREE.MeshBasicMaterial({ color: 0x55cfff, toneMapped: false })); dot.position.copy(at); dot.scale.z = 0.4; scene.add(dot); }

renderer.render(scene, camera);
const onPicture = (point) => { const at = point.clone().project(camera); return [+((at.x + 1) / 2).toFixed(3), +((1 - at.y) / 2).toFixed(3)]; };
window.result = { png: renderer.domElement.toDataURL("image/png"), top: onPicture(new THREE.Vector3(0, 0.11, 0)), lights: lights.map(onPicture) };
</script>`;

const server = http.createServer((request, response) => {
  if (!request.url.startsWith("/three/")) return response.writeHead(200, { "content-type": "text/html" }).end(page);
  const file = path.join("node_modules", path.normalize(request.url));
  if (!fs.existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": "text/javascript" });
  fs.createReadStream(file).pipe(response);
});
await new Promise((done) => server.listen(0, done));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "disc-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9391", `--user-data-dir=${profile}`, "--disk-cache-size=1", "--enable-gpu", "--ignore-gpu-blocklist", "--no-first-run", `http://localhost:${server.address().port}/`]);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let target;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(300);
  try { target = (await (await fetch("http://127.0.0.1:9391/json")).json()).find((tab) => tab.type === "page"); } catch {}
}
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((done) => (socket.onopen = done));
const replies = new Map();
let id = 0;
socket.onmessage = (event) => { const message = JSON.parse(event.data); replies.get(message.id)?.(message); };
const send = (method, params) => new Promise((done) => { replies.set(++id, done); socket.send(JSON.stringify({ id, method, params })); });
let result;
for (let i = 0; i < 100 && !result; i++) {
  await sleep(200);
  result = (await send("Runtime.evaluate", { expression: "window.result", returnByValue: true })).result?.result?.value;
}
await send("Browser.close");
server.close();
if (!result) throw new Error("the disc was not rendered");
const picture = Buffer.from(result.png.split(",")[1], "base64");
await sharp(picture).webp({ quality: 90, alphaQuality: 100 }).toFile("public/images/hologram-disc.webp");
console.log(JSON.stringify({ top: result.top, lights: result.lights, bytes: fs.statSync("public/images/hologram-disc.webp").size }));
await sleep(1000);
try {
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
} catch {
  console.warn(`Chrome still holds ${profile}; delete it later.`);
}
