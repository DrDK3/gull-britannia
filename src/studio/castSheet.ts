/**
 * The cast sheet: every person the missions put on screen (LOOKS in src/gull/view/figures.ts), front and three-quarter,
 * with their names, on neutral ground and without the town. Served by the dev server only (cast.html is not part of
 * the build and nothing in the game links to it):
 *
 *   npx vite --port 5446 --strictPort --host 127.0.0.1
 *   http://127.0.0.1:5446/cast.html
 *
 * Address parameters:
 *   only    look ids separated by commas (default: all of them, in the order of LOOKS)
 *   cols    columns
 *   view    near (default: front and three-quarter, close) | far (everyone in a row, seen from 30 m, as the game sees
 *           them from a roof) | back
 *   light   day (default) | dusk | night (the studio's own lights dimmed; the game's lighting is not used)
 *   anim    the pose for everyone (default idle; marchers stand to attention)
 *
 * It prints the draw calls and triangles (window.__studio, for scripts), and the triangles of each look.
 */
import * as THREE from 'three';
import { Cast, LOOKS, type FigureLook, type FigurePose } from '../gull/view/figures';
import { RIG_WRAP } from '../gull/view/rig';

declare global {
  interface Window {
    __castSheet?: Record<string, number>;
  }
}

/** Who each look is, as the player meets them. */
const NAMES: Record<string, string> = {
  soldier: 'Private (sentry)',
  soldier2: 'Private (2)',
  soldier3: 'Private (3)',
  marcher: 'Parade: rifleman',
  marcher2: 'Parade: rifleman (2)',
  marcher3: 'Parade: rifleman (3)',
  drummer: 'Band: side drum',
  bugler: 'Band: cornet',
  bassdrum: 'Band: bass drum',
  officer: 'Officer (field)',
  staff: 'Officer (open collar, 1958 pattern)',
  civilian: 'Townsman',
  sailor: 'Fisherman',
  borovsky: 'Pte Borovsky',
  borovsky_net: 'Pte Borovsky (Anti-Gull Section)',
  corporal: 'Cpl. Dunayev',
  kulik: 'Pte Kulik',
  osipov: 'Pte Osipov',
  sorokin: 'Sgt Sorokin',
  filin: 'Starshina Filin',
  lapin: 'Pte Lapin',
  courier: 'L/Cpl. Utkin, despatch rider',
  orderly: 'Pte Lapin, orderly', // handoff: (squad) the orderly is Pte Lapin
  cook: 'Starshina Pirogov, cook',
  voronova: 'Lt Voronova',
  grushkov: 'Col. Grushkov',
  general: 'The Marshal',
  chaikin: 'Capt. 3rd Rank Chaikin',
  krull: 'Kptlt Krull',
  golubev: 'Michman Golubev',
  helm: 'Starshina Sokol, helm',
  rating1: 'Matros Kotov (below)',
  rating2: 'Matros Pavlov (below)',
  mess: 'Matros Ilyin (below)',
  crew0: 'S-197 crew, on the casing',
  crew1: 'S-197 crew (2)',
  crew2: 'S-197 crew (3)',
  crew3: 'S-197 crew (4)',
  clerk: 'Mr Widger, clerk',
  baker: 'Mrs Pascoe, baker',
  skipper: 'Reuben Tozer, skipper',
  photographer: 'The photographer',
  pinhay: 'Mr Pinhay, castle',
  mother: 'Mother',
  passenger0: 'Ferry queue: townsman',
  passenger2: 'Ferry queue: young woman',
  passenger3: 'Ferry queue: man with his paper',
  passenger4: 'Ferry queue: woman with shopping',
};

const q = new URLSearchParams(location.search);
const view = q.get('view') ?? 'near';
const light = q.get('light') ?? 'day';
const only = q.get('only')?.split(',').filter(Boolean);
const ids = (only ?? Object.keys(LOOKS)).filter((id) => LOOKS[id]);
const looks: FigureLook[] = ids.map((id) => LOOKS[id]!);

const stage = document.getElementById('stage')!;
const stats = document.getElementById('stats')!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(stage.clientWidth, stage.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;
renderer.info.autoReset = false;
stage.appendChild(renderer.domElement);

// The studio's own light: the game's daylight in the large, or a dimmed version of it (not the game's dusk or night,
// which belong to the lighting code; this is only to see what still reads against a dark ground).
const LIGHT = {
  day: { bg: 0xaebfca, ground: 0x8f958c, sky: [0.72, 0.83, 1.0], hemi: 2.7, sun: 2.41, sunCol: [1, 0.95, 0.88] },
  dusk: { bg: 0x4a4f63, ground: 0x3c3f45, sky: [0.55, 0.52, 0.7], hemi: 1.1, sun: 0.7, sunCol: [1, 0.62, 0.4] },
  night: { bg: 0x10141d, ground: 0x1a1d22, sky: [0.3, 0.38, 0.6], hemi: 0.55, sun: 0.25, sunCol: [0.7, 0.78, 1] },
}[light] ?? { bg: 0xaebfca, ground: 0x8f958c, sky: [0.72, 0.83, 1.0], hemi: 2.7, sun: 2.41, sunCol: [1, 0.95, 0.88] };
RIG_WRAP.value = light === 'day' ? RIG_WRAP.value : RIG_WRAP.value * 0.6;

const scene = new THREE.Scene();
scene.background = new THREE.Color(LIGHT.bg);
scene.add(new THREE.HemisphereLight(new THREE.Color(...(LIGHT.sky as [number, number, number])), new THREE.Color(0.56, 0.62, 0.7), LIGHT.hemi));
const sunDir = new THREE.Vector3(-0.42, 0.78, 0.46).normalize();
const sun = new THREE.DirectionalLight(new THREE.Color(...(LIGHT.sunCol as [number, number, number])), LIGHT.sun);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: LIGHT.ground, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 2000);

const anim = q.get('anim') ?? 'idle';
function poseFor(look: FigureLook): FigurePose {
  const a = look.id.startsWith('marcher') || look.id === 'drummer' || look.id === 'bugler' || look.id === 'bassdrum' ? 'attention' : anim;
  return { anim: a, phase: 0, moving: false, running: false, time: 1.3, headYaw: 0, headPitch: 0, mug: look.right === 'mug' };
}
/** The model faces −z; yaw π turns it to face the camera, which stands on +z. */
const FRONT = Math.PI;
const THREE_Q = Math.PI + 0.75;

interface Cell {
  cast: Cast;
  label: string;
  height: number;
}

const perLook: Record<string, number> = {};
let cells: Cell[] = [];
let cols = 1;
let rows = 1;
const labels: HTMLDivElement[] = [];

function label(text: string): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'label';
  el.textContent = text;
  stage.appendChild(el);
  labels.push(el);
  return el;
}

for (const look of looks) {
  const c = new Cast([look]);
  const g = c.batch.mesh.geometry;
  perLook[look.id] = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  c.dispose();
}

if (view === 'far') {
  // Everyone in a row, a metre and a quarter apart, seen from 30 m off and a little above (a gull on a low roof).
  const cast = new Cast(looks);
  const gap = 1.25;
  looks.forEach((look, i) => {
    const x = (i - (looks.length - 1) / 2) * gap;
    const p = poseFor(look);
    cast.figures[i]!.pose(new THREE.Vector3(x, 0, 0), FRONT + (i % 2 ? 0.6 : 0), p, 0);
    cast.figures[i]!.pose(new THREE.Vector3(x, 0, 0), FRONT + (i % 2 ? 0.6 : 0), p, 0.5);
  });
  cast.commit();
  cast.mesh.castShadow = cast.mesh.receiveShadow = true;
  scene.add(cast.mesh);
  cells = [{ cast, label: '', height: 1.75 }];
} else {
  for (const look of looks) {
    const cast = new Cast([look, look]);
    const p = poseFor(look);
    const back = view === 'back';
    for (let k = 0; k < 2; k++) {
      const yaw = (back ? 0 : k === 0 ? FRONT : THREE_Q) + (back && k ? 0.75 : 0);
      const pos = new THREE.Vector3(k === 0 ? -0.42 : 0.42, 0, 0);
      cast.figures[k]!.pose(pos, yaw, p, 0);
      cast.figures[k]!.pose(pos, yaw, p, 0.5);
    }
    cast.commit();
    cast.mesh.castShadow = cast.mesh.receiveShadow = true;
    cast.mesh.visible = false;
    scene.add(cast.mesh);
    cells.push({ cast, label: NAMES[look.id] ?? look.id, height: look.height });
  }
  cols = Number(q.get('cols')) || Math.ceil(Math.sqrt(cells.length * 1.15));
  rows = Math.ceil(cells.length / cols);
}

function draw(): void {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, w, h);
  renderer.clear();
  renderer.info.reset();
  const t0 = performance.now();
  if (view === 'far') {
    const n = looks.length;
    camera.fov = 50;
    camera.aspect = w / h;
    const span = n * 1.25;
    const d = Math.max(30, span / 2 / Math.tan(((camera.fov / 2) * Math.PI) / 180) / camera.aspect + 2);
    camera.position.set(0, 6, d);
    camera.lookAt(0, -1.2, 0);
    camera.updateProjectionMatrix();
    sun.target.position.set(0, 0, 0);
    sun.position.copy(sunDir).multiplyScalar(60);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 150 });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  } else {
    const cw = Math.floor(w / cols);
    const ch = Math.floor(h / rows);
    cells.forEach((cell, i) => {
      for (const o of cells) o.cast.mesh.visible = o === cell;
      const x = (i % cols) * cw;
      const y = Math.floor(i / cols) * ch;
      const k = cell.height / 1.75;
      camera.fov = 26;
      camera.aspect = cw / ch;
      const cy = 1.0 * k;
      // Fit 2.1 m of height and 1.9 m of width.
      const half = (camera.fov * Math.PI) / 360;
      const dist = Math.max((1.12 * k) / Math.tan(half), 1.0 / (Math.tan(half) * camera.aspect));
      camera.position.set(0, cy + 0.15, dist);
      camera.lookAt(0, cy, 0);
      camera.updateProjectionMatrix();
      sun.target.position.set(0, 0, 0);
      sun.position.copy(sunDir).multiplyScalar(30);
      Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 70 });
      sun.shadow.camera.updateProjectionMatrix();
      renderer.setViewport(x, h - y - ch, cw, ch);
      renderer.setScissor(x, h - y - ch, cw, ch);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      const el = labels[i] ?? label(cell.label);
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    });
  }
  const ms = performance.now() - t0;
  const tri = Object.values(perLook).reduce((a, b) => a + b, 0);
  stats.textContent = `${looks.length} looks · draw calls ${renderer.info.render.calls} (with ground and shadows) · triangles drawn ${renderer.info.render.triangles} · one of each look ${tri} · ${ms.toFixed(0)} ms`;
  window.__studio = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ms, cells: looks.length, ready: true };
  window.__castSheet = perLook;
}

draw();
console.log('[cast sheet]', stats.textContent);
window.addEventListener('resize', () => {
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  draw();
});
