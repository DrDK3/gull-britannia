/**
 * The art studio: one model, or a sheet of them, on neutral ground under the game's daylight, with no Dartmouth.
 * Served by the dev server only (studio.html is not part of the build):
 *
 *   npx vite --port 5310 --strictPort
 *   http://127.0.0.1:5310/studio.html?show=gull&pose=flap&t=0.3&view=side
 *
 * Address parameters:
 *   show   what to draw: see SUBJECTS in subjects.ts (gull, gull:carry, flock, viewbill, person:<who>, cast, cast:action)
 *   pose   its pose or animation (gull: glide, flap, bank, brake, dive, tumble, stand, walk, look, shuffle, preen,
 *          stretch, float, eat, call, turn; people: any `anim` the game uses, or walk, run, runflail, marchhit)
 *   t      animation time (s), or the phase of a cycle (0…1) for flap and walk
 *   view   front | back | side | side2 | three | rear | top | below | chase | ten (10 m away) | far (30 m away) | close |
 *          face (a person's head and shoulders)
 *   bg     ground: neutral (default) | white (a whitewashed wall behind, to check the gull reads) | slate | water |
 *          gale (the gale's grey sky and dim sun) | hill (green hills behind) | sea (dark water behind) | mud
 *          (a sheet's cell may set its own as a fourth field: show|pose@t|view|bg)
 *   sheet  a named contact sheet (see SHEETS: gull-views, gull-air, gull-ground, gull-flap, gestures-1 to -3), or cells written out as
 *          show|pose@t|view separated by semicolons: sheet=gull|glide|three;gull|flap@0.3|side
 *   cols   columns in a sheet (each cell's label ends with its model's triangles)
 *   light  game for the game's own sky as the environment map (slower to start); otherwise a quick stand-in
 *   play   1 to run the clock (a real browser; screenshots want a still)
 *
 * It prints the draw calls and triangles of the last frame (also window.__studio, for scripts).
 */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RIG_WRAP } from '../gull/view/rig';
import { VIEWPORT } from '../render/materialFx';
import { SHEETS, makeSubject, type Subject } from './subjects';

declare global {
  interface Window {
    __studio?: { calls: number; triangles: number; ms: number; cells: number; ready: boolean };
  }
}

interface Cell {
  show: string;
  pose: string;
  t: number;
  view: string;
  /** This cell's ground and backdrop (else the page's bg). */
  bg?: string;
  label?: string;
}

const q = new URLSearchParams(location.search);
const BG = q.get('bg') ?? 'neutral';

function parseCells(): { cells: Cell[]; cols: number } {
  const sheet = q.get('sheet');
  const view = q.get('view') ?? 'three';
  if (!sheet) return { cells: [{ show: q.get('show') ?? 'gull', pose: q.get('pose') ?? '', t: Number(q.get('t') ?? 'NaN'), view }], cols: 1 };
  const spec = SHEETS[sheet] ?? sheet;
  const cells = spec
    .split(';')
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => {
      const [show = 'gull', poseT = '', v = view, bg] = c.split('|');
      const [pose = '', tt] = poseT.split('@');
      return { show, pose, t: tt === undefined ? NaN : Number(tt), view: q.get('view') ?? v, bg: bg || undefined };
    });
  const cols = Number(q.get('cols')) || Math.ceil(Math.sqrt(cells.length * 1.6));
  return { cells, cols };
}

const stage = document.getElementById('stage')!;
const stats = document.getElementById('stats')!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(stage.clientWidth, stage.clientHeight);
// As the game: ACES at 0.9, soft shadows.
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const SKY = new THREE.Color(0xaebfca);
scene.background = SKY;
// The game's fair June day near noon (gullScene.ts applyWeather, 'fair' sky): a warm sun at 2.4, a hemisphere light
// at 0.46 and the sky itself as an environment map at 0.49. By default the environment map is stood in for by more
// hemisphere light (matched by eye to light=game), which keeps this page quick; light=game builds the real one.
const GAME_LIGHT = q.get('light') === 'game';
const HEMI = new THREE.HemisphereLight(new THREE.Color(0.72, 0.83, 1.0), new THREE.Color(0.56, 0.62, 0.7), 2.7);
const HEMI_FAIR = HEMI.intensity;
const sunDir = new THREE.Vector3(-0.42, 0.78, -0.46).normalize();
const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.95, 0.88), 2.41);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.02;
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
if (GAME_LIGHT) {
  const hemi = new THREE.HemisphereLight(new THREE.Color(0.865, 0.855, 0.84), new THREE.Color(0.3, 0.29, 0.2), 0.46);
  scene.add(hemi);
  const sky = new Sky();
  sky.scale.setScalar(20000);
  const u = sky.material.uniforms;
  u['turbidity']!.value = 4.8;
  u['rayleigh']!.value = 1.385;
  u['mieCoefficient']!.value = 0.004;
  u['mieDirectionalG']!.value = 0.8;
  u['sunPosition']!.value.copy(sunDir);
  const gain = { value: 0.45 };
  sky.material.onBeforeCompile = (shader) => {
    shader.uniforms.uSkyGain = gain;
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float uSkyGain;\nvoid main() {').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= uSkyGain;\n#include <tonemapping_fragment>');
  };
  const disc = u['showSunDisc'];
  if (disc) disc.value = 0;
  const skyScene = new THREE.Scene();
  skyScene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(skyScene, 0.02).texture;
  scene.environmentIntensity = 0.49;
  pmrem.dispose();
} else {
  scene.add(HEMI);
  // The models' own share of sky light (rig.ts) is set for the game's dimmer hemisphere light: scale it to this one.
  RIG_WRAP.value *= 0.46 / 2.7;
}

const GROUNDS: Record<string, number> = { neutral: 0x8f958c, white: 0xb9b5aa, slate: 0x56606a, water: 0x4d7c84, gale: 0x6f746f, hill: 0x56703f, sea: 0x24383e, mud: 0x6b5d49, dusk: 0x5f6266 };
/** Backdrops behind the model (the wall): a whitewashed house, green hills, dark water seen from above. */
const WALLS: Record<string, number> = { white: 0xf1efe8, hill: 0x47643a, sea: 0x1f3338 };
/** The sky: the fair day's, or the gale's flat grey (gullScene.ts, overcast). */
const SKIES: Record<string, number> = { gale: 0xb9bcbd, dusk: 0x232a3b };
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: GROUNDS[BG] ?? GROUNDS.neutral, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
// A metre grid for scale, faint.
const grid = new THREE.GridHelper(40, 40, 0x000000, 0x000000);
(grid.material as THREE.Material).transparent = true;
(grid.material as THREE.Material).opacity = 0.07;
grid.position.y = 0.002;
scene.add(grid);
const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 0.4), new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 0.9 }));
wall.receiveShadow = true;
wall.visible = BG in WALLS;
scene.add(wall);
const wallMat = wall.material as THREE.MeshStandardMaterial;
const groundMat = ground.material as THREE.MeshStandardMaterial;
const SUN_FAIR = sun.intensity;
/** Dress the stage for a cell: its ground, backdrop and sky. */
function dress(bg: string): void {
  groundMat.color.setHex(GROUNDS[bg] ?? GROUNDS.neutral!);
  wall.visible = bg in WALLS;
  if (wall.visible) wallMat.color.setHex(WALLS[bg]!);
  (scene.background as THREE.Color).setHex(SKIES[bg] ?? 0xaebfca);
  // Under the gale's cloud the sun is a third of itself.
  sun.intensity = bg === 'gale' ? SUN_FAIR * 0.3 : bg === 'dusk' ? SUN_FAIR * 0.04 : SUN_FAIR;
  HEMI.intensity = bg === 'dusk' ? HEMI_FAIR * 0.12 : HEMI_FAIR;
}

const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 2000);
const holder = new THREE.Group();
scene.add(holder);

/** Place the camera for a view of a subject (its centre and the radius that frames it). */
function aim(view: string, s: Subject, aspect: number): void {
  const c = s.centre;
  const r = s.radius;
  camera.fov = 30;
  // Fit the radius in the smaller of the two angles.
  const half = (camera.fov * Math.PI) / 360;
  const fit = s.size ? Math.max(s.size[1] / 2 / Math.tan(half), s.size[0] / 2 / (Math.tan(half) * aspect)) * 1.06 : (r * 1.12) / Math.sin(Math.min(half, Math.atan(Math.tan(half) * aspect)));
  let dir = new THREE.Vector3(0.62, 0.38, -0.69);
  let d = fit;
  wall.position.set(c.x, 15, c.z + 3.5);
  wall.rotation.y = 0;
  if (view.startsWith('at:')) {
    // A camera placed by hand (the set pieces): at:x,y,z,tx,ty,tz[,fov], in the subject's frame.
    const [x = 0, y = 0, z = 0, tx = 0, ty = 0, tz = 0, fov = 70] = view.slice(3).split(',').map(Number);
    camera.fov = fov;
    camera.position.set(x, y, z);
    camera.up.set(0, 1, 0);
    camera.lookAt(tx, ty, tz);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    return;
  }
  switch (view) {
    case 'front':
      dir.set(0, 0.08, -1);
      break;
    case 'back':
      dir.set(0, 0.12, 1);
      wall.position.set(c.x, 15, c.z - 3.5);
      break;
    case 'side':
      dir.set(-1, 0.06, 0);
      wall.position.set(c.x + 3.5, 15, c.z);
      wall.rotation.y = Math.PI / 2;
      break;
    case 'side2':
      dir.set(1, 0.06, 0);
      wall.position.set(c.x - 3.5, 15, c.z);
      wall.rotation.y = Math.PI / 2;
      break;
    case 'rear':
      dir.set(-0.55, 0.45, 0.7);
      wall.position.set(c.x, 15, c.z - 3.5);
      break;
    case 'top':
      dir.set(0, 1, 0.001);
      break;
    case 'below':
      dir.set(0.25, -0.9, -0.35);
      break;
    case 'close':
      dir.set(0.55, 0.2, -0.8);
      d = fit * 0.5;
      break;
    case 'chase':
      // The game's chase camera: 4.2 m behind along the view, a little above, 70° (gullScene.ts).
      camera.fov = 70;
      camera.position.set(c.x, c.y + 0.3 + 0.45 + 0.42, c.z + 4.2);
      camera.lookAt(c.x, c.y + 0.3, c.z - 8);
      wall.position.set(c.x, 15, c.z - 9);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      return;
    case 'face':
      // A head and shoulders.
      camera.fov = 30;
      camera.position.set(c.x + 0.45, c.y + r * 0.63, c.z - 1.25);
      camera.lookAt(c.x, c.y + r * 0.6, c.z);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      return;
    case 'ten':
      // Ten metres away, as the game would show it: where a face has to read.
      camera.fov = 70;
      dir.set(0.35, 0.12, -0.93);
      d = 10;
      break;
    case 'far':
      // Thirty metres away, as the game would show it.
      camera.fov = 70;
      dir.set(0.5, 0.25, -0.83);
      d = 30;
      wall.position.set(c.x, 15, c.z + 6);
      break;
    default:
      break;
  }
  dir = dir.normalize();
  camera.position.copy(c).addScaledVector(dir, d);
  camera.up.set(0, 1, 0);
  if (view === 'top') camera.up.set(0, 0, -1);
  camera.lookAt(c);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

/** The triangles of a subject as built, each instance counted once drawn (no shadow pass, no stage). */
function trianglesOf(o: THREE.Object3D): number {
  let n = 0;
  o.traverseVisible((x) => {
    const m = x as THREE.Mesh & { count?: number; isInstancedMesh?: boolean };
    if (!m.isMesh || !m.geometry.getAttribute('position')) return;
    const g = m.geometry;
    // (ships) A ship's measured outline comes first and is never drawn (drawRange.start).
    const v = Math.min(g.drawRange.count, (g.index ? g.index.count : g.getAttribute('position').count) - g.drawRange.start);
    n += (v / 3) * (m.isInstancedMesh ? (m.count ?? 1) : 1);
  });
  return Math.round(n);
}

const { cells, cols } = parseCells();
const rows = Math.ceil(cells.length / cols);
const subjects: Subject[] = [];
const labels: HTMLElement[] = [];
for (const c of cells) {
  const s = makeSubject(c.show, c.pose, c.t);
  const tris = trianglesOf(s.object);
  s.object.visible = false;
  holder.add(s.object);
  subjects.push(s);
  if (cells.length > 1 || q.get('label')) {
    const el = document.createElement('div');
    el.className = 'label';
    el.textContent = `${c.show}${c.pose ? ' · ' + c.pose : ''}${Number.isFinite(c.t) ? ' @' + c.t : ''} · ${tris}`;
    stage.appendChild(el);
    labels.push(el);
  }
}

const info = { calls: 0, triangles: 0 };
let clock = 0;

function draw(dt: number): void {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  // The size of a pixel, for the player's gull's outline (as the game's scene sets it).
  VIEWPORT.uViewportH.value = Math.floor(h / rows);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, w, h);
  renderer.clear();
  info.calls = 0;
  info.triangles = 0;
  const cw = Math.floor(w / cols);
  const ch = Math.floor(h / rows);
  const t0 = performance.now();
  cells.forEach((c, i) => {
    const s = subjects[i]!;
    dress(c.bg ?? BG);
    if (dt > 0) s.advance?.(dt);
    for (const o of subjects) o.object.visible = o === s;
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    aim(c.view, s, cw / ch);
    s.beforeDraw?.(camera);
    sun.target.position.copy(s.centre);
    sun.position.copy(s.centre).addScaledVector(sunDir, 40);
    const sc = sun.shadow.camera;
    const sr = Math.max(1.5, s.radius * 1.6);
    sc.left = -sr;
    sc.right = sr;
    sc.top = sr;
    sc.bottom = -sr;
    sc.near = 1;
    sc.far = 90;
    sc.updateProjectionMatrix();
    renderer.setViewport(x, h - y - ch, cw, ch);
    renderer.setScissor(x, h - y - ch, cw, ch);
    renderer.setScissorTest(true);
    renderer.info.reset();
    renderer.render(scene, camera);
    info.calls += renderer.info.render.calls - (s.overhead ?? 0);
    info.triangles += renderer.info.render.triangles;
    const el = labels[i];
    if (el) {
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }
  });
  const ms = performance.now() - t0;
  // Each cell also draws the ground, the grid and (if shown) the wall, in the picture and in the shadow map.
  const base = cells.reduce((n, c) => n + 2 + ((c.bg ?? BG) in WALLS ? 1 : 0), 0);
  const own = Math.max(0, info.calls - base);
  stats.textContent = `draw calls ${info.calls} (stage ${base}, models ${own}, shadow pass included) · triangles ${info.triangles} · ${ms.toFixed(0)} ms`;
  window.__studio = { calls: own, triangles: info.triangles, ms, cells: cells.length, ready: true };
}

renderer.info.autoReset = false;
draw(0);
console.log('[studio]', stats.textContent);

if (q.get('play')) {
  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    draw(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
window.addEventListener('resize', () => {
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  draw(0);
});
void clock;
