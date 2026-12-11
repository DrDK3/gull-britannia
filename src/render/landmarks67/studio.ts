/**
 * The landmarks studio: one 1967 landmark with its neighbours as plain blocks, without loading the town (no terrain,
 * no water, no traffic). Served by the dev server only (landmarks67.html is not part of the build):
 *
 *   npx vite --port 5444 --strictPort
 *   http://127.0.0.1:5444/landmarks67.html?show=butterwalk&view=street
 *
 *   show   butterwalk | castle | bayards | bandstand | newcomen | station | kingswear | signal | sevenstars |
 *          sevenstarsnorth | cherub | dartmouth | market
 *   view   street (from the street or quay) | gull (from above, at roof height and more) | top
 *   yaw    turns the camera round the subject (degrees)
 *   dist   distance multiplier
 *
 * It prints the draw calls and triangles of the frame (also window.__studio67, for scripts).
 */
import * as THREE from 'three';
import { features1967 } from '../../gull/view/era1967';
import type { DartFeatures } from '../../app/geoLoader';
import { Kit, buildExtra, landmarkFor, battlements } from '../landmarks';
import { buildStation } from '../station';
import { ccw, prismOf } from './front';
import { MODELLED_67, buildLandmarks67 } from './index';

declare global {
  interface Window {
    __studio67?: { calls: number; triangles: number; ready: boolean };
  }
}

const q = new URLSearchParams(location.search);
const SHOW = q.get('show') ?? 'butterwalk';
const VIEW = q.get('view') ?? 'street';

/** Each subject: the point looked at (e, n, h), and the eye from the street and from a gull's height (e, n, h). */
const SUBJECTS: Record<string, { at: [number, number, number]; street: [number, number, number]; gull: [number, number, number] }> = {
  butterwalk: { at: [-384, 419, 7], street: [-360, 414.5, 3.4], gull: [-366, 394, 22] },
  castle: { at: [-370, 392, 9], street: [-322, 380, 4], gull: [-330, 372, 26] },
  bayards: { at: [-322, 54, 8], street: [-309, 38, 4.8], gull: [-302, 40, 20] },
  bandstand: { at: [-305.8, 451.8, 5], street: [-316, 440, 4.2], gull: [-322, 438, 16] },
  newcomen: { at: [-361, 471, 5], street: [-350, 458, 4], gull: [-345, 452, 18] },
  station: { at: [-276, 371, 4], street: [-262, 352, 4], gull: [-256, 350, 20] },
  kingswear: { at: [40, 74, 6], street: [58, 50, 6], gull: [-20, 60, 30] },
  signal: { at: [110, 125, 6], street: [80, 95, 6], gull: [70, 90, 22] },
  // Gull Britannia: (oldtown) the Seven Stars from Smith Street, the Cherub from Higher Street.
  sevenstars: { at: [-388, 316, 10], street: [-380, 299, 9], gull: [-372, 298, 22] },
  sevenstarsnorth: { at: [-386, 329, 10], street: [-392, 343, 9], gull: [-380, 350, 22] },
  cherub: { at: [-377, 265, 10], street: [-389, 275, 9], gull: [-394, 284, 20] },
  // Gull Britannia: (landmarks3) Dartmouth Castle from the harbour, and from above the mouth.
  dartmouth: { at: [530, -640, 10], street: [560, -606, 5], gull: [585, -600, 34] },
  market: { at: [-492, 405, 3], street: [-470, 378, 3], gull: [-455, 370, 26] },
};

const stage = document.getElementById('stage')!;
const stats = document.getElementById('stats')!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(stage.clientWidth, stage.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9cad6);
scene.add(new THREE.HemisphereLight(0xdfe9f2, 0x6d6a5f, 1.6));
const sun = new THREE.DirectionalLight(0xfff3df, 2.6);
const sub = SUBJECTS[SHOW] ?? SUBJECTS.butterwalk!;
sun.position.set(sub.at[0] + 60, 90, -(sub.at[1] - 80));
sun.target.position.set(sub.at[0], 0, -sub.at[1]);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
for (const k of ['left', 'bottom'] as const) sun.shadow.camera[k] = -80;
for (const k of ['right', 'top'] as const) sun.shadow.camera[k] = 80;
scene.add(sun, sun.target);

async function main(): Promise<void> {
  const raw = (await (await fetch('geo/features.json')).json()) as DartFeatures;
  const f = features1967(raw);
  // The ground: flat at the lowest base of the buildings near the subject (the studio has no terrain).
  const near = f.buildings.filter((b) => Math.hypot(b.r[0]![0] - sub.at[0], b.r[0]![1] - sub.at[1]) < 120);
  const ground = (e: number, n: number) => {
    let best = Infinity;
    let h = 2.5;
    for (const b of near) {
      const d = Math.hypot(b.r[0]![0] - e, b.r[0]![1] - n);
      if (d < best) {
        best = d;
        h = b.b;
      }
    }
    return h;
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8f8b80, roughness: 1 }));
  floor.position.set(sub.at[0], Math.min(...near.map((b) => b.b), 2.5) - 0.05, -sub.at[1]);
  floor.receiveShadow = true;
  scene.add(floor);
  // Neighbours as plain blocks; landmark looks with their extras (as the town draws them, without its shader).
  const kit = new Kit();
  const skip = new Set(['rdyc', 'bayards-fort', 'royal-dart-hotel', 'royal-dart-wing', 'dartmouth-station', ...MODELLED_67]);
  for (const b of near) {
    const spec = landmarkFor(b.r);
    if (spec && skip.has(spec.id)) continue;
    const base = spec?.heights?.base ?? b.b;
    const top = spec?.heights?.top ?? b.t;
    const eaves = spec?.shape === 'p' ? top - (spec.roofDrop ?? 3) : spec?.heights?.eaves ?? b.e ?? top;
    kit.add(prismOf(b.r, base, eaves), new THREE.Matrix4(), spec ? spec.walls : 0xd9d4c8);
    if (top > eaves + 0.3) kit.add(prismOf(b.r, eaves, eaves + 0.05), new THREE.Matrix4().makeTranslation(0, 0, 0), spec ? spec.roof : 0x55524d);
    if (spec?.parapet === 'battlements') battlements(kit, ccw(b.r), eaves, spec.walls);
    if (spec?.extras) for (const x of spec.extras(base, top, ccw(b.r))) buildExtra(kit, x);
  }
  scene.add(kit.mesh('neighbours'));
  const stn = f.buildings.find((b) => landmarkFor(b.r)?.id === 'dartmouth-station');
  if (stn) {
    const r = ccw(stn.r);
    scene.add(buildStation(r, ground(-276, 371)));
  }
  const lm = buildLandmarks67({ buildings: f.buildings, railway: f.railway, ferries: f.ferries, ground, train: true });
  scene.add(lm.group);
  // The camera.
  const yaw = (Number(q.get('yaw') ?? 0) * Math.PI) / 180;
  const k = Number(q.get('dist') ?? 1);
  const eye = VIEW === 'top' ? [sub.at[0], sub.at[1] - 1, sub.at[2] + 70] : VIEW === 'gull' ? sub.gull : sub.street;
  const dx = (eye[0]! - sub.at[0]) * k;
  const dy = (eye[1]! - sub.at[1]) * k;
  const cam = new THREE.PerspectiveCamera(55, stage.clientWidth / stage.clientHeight, 0.1, 3000);
  cam.position.set(sub.at[0] + dx * Math.cos(yaw) + dy * Math.sin(yaw), eye[2]!, -(sub.at[1] - dx * Math.sin(yaw) + dy * Math.cos(yaw)));
  cam.lookAt(sub.at[0], sub.at[2], -sub.at[1]);
  renderer.info.autoReset = false;
  renderer.info.reset();
  renderer.render(scene, cam);
  const s = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ready: true };
  window.__studio67 = s;
  stats.textContent = `${SHOW} · ${VIEW} · calls ${s.calls} · triangles ${s.triangles} · landmarks67 ${lm.stats.triangles} tris, ${lm.stats.signs} signs, ${lm.stats.modelled.join(', ')}`;
}

void main();
