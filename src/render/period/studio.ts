/**
 * The street studio: the 1967 vehicles, street furniture and townspeople on a turntable, without the town.
 * Served by the dev server only (wheels.html is not part of the build):
 *
 *   npx vite --port 5443 --strictPort
 *   http://127.0.0.1:5443/wheels.html?sheet=cars
 *
 * Address parameters:
 *   sheet  cars | vans | buses | small | vehicles (all) | furniture | people | everything, or cells written out as
 *          ids separated by semicolons (v:minor;v:anglia;f:k6)
 *   show   one subject (v:<vehicle id>, f:<furniture id>, p:<look>)
 *   view   three (default) | side | front | rear | top | far (30 m off, as the game sees it) | ten (10 m)
 *   lod    far: the plain models drawn at distance
 *   cols   columns
 *   turn   yaw of every model (degrees)
 *
 * It prints the draw calls and triangles (window.__studio, for scripts).
 */
import * as THREE from 'three';
import { coachMaterial, mergeParts } from './geom';
import { VEHICLE, VEHICLES, bodyPaint, furnishedParts, isTwoTone, vehicleGeometry, type VehicleId } from './vehicles';
import { FURNITURE, furnitureGeometry, type FurnitureId } from './furniture';
import { LOOKS, peopleMesh, setMotion, ACT } from '../people';

declare global {
  interface Window {
    __studio?: { calls: number; triangles: number; ms: number; cells: number; ready: boolean };
  }
}

const q = new URLSearchParams(location.search);
const far = q.get('lod') === 'far';
const turn = (Number(q.get('turn') ?? '0') * Math.PI) / 180;

const SHEETS: Record<string, () => string[]> = {
  cars: () => VEHICLES.filter((v) => v.kind === 'car').map((v) => 'v:' + v.id),
  vans: () => VEHICLES.filter((v) => v.kind === 'van' || v.kind === 'lorry').map((v) => 'v:' + v.id),
  buses: () => VEHICLES.filter((v) => v.kind === 'bus').map((v) => 'v:' + v.id),
  small: () => VEHICLES.filter((v) => v.kind === 'small').map((v) => 'v:' + v.id),
  // Gull Britannia: (motors) the garrison's motor transport, and the owner's kerb: a lorry between a Minor and an Anglia.
  military: () => VEHICLES.filter((v) => v.kind === 'military').map((v) => 'v:' + v.id),
  kerb: () => ['v:minor', 'v:zil6', 'v:anglia', 'v:farina', 'v:gaz69', 'v:mini', 'v:gaz66', 'v:herald'],
  vehicles: () => VEHICLES.map((v) => 'v:' + v.id),
  furniture: () => FURNITURE.map((f) => 'f:' + f.id),
  people: () => LOOKS.map((_, i) => 'p:' + i),
  everything: () => [...VEHICLES.map((v) => 'v:' + v.id), ...FURNITURE.map((f) => 'f:' + f.id), ...LOOKS.map((_, i) => 'p:' + i)],
};

const sheet = q.get('sheet');
const ids = q.get('show') ? [q.get('show')!] : sheet ? (SHEETS[sheet]?.() ?? sheet.split(';').filter(Boolean)) : SHEETS.cars!();
const cols = Number(q.get('cols')) || Math.ceil(Math.sqrt(ids.length * 1.7));
const rows = Math.ceil(ids.length / cols);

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

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaebfca);
scene.add(new THREE.HemisphereLight(new THREE.Color(0.72, 0.83, 1.0), new THREE.Color(0.56, 0.62, 0.7), 2.7));
const sunDir = new THREE.Vector3(-0.42, 0.78, -0.46).normalize();
const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.95, 0.88), 2.41);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x8f958c, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(40, 40, 0x000000, 0x000000);
(grid.material as THREE.Material).transparent = true;
(grid.material as THREE.Material).opacity = 0.08;
grid.position.y = 0.002;
scene.add(grid);

const material = coachMaterial();
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 2000);

interface Subject {
  object: THREE.Object3D;
  label: string;
  box: THREE.Box3;
}

let subjectIndex = 0;
function subject(id: string): Subject {
  subjectIndex++;
  const [kind, name = ''] = id.split(':') as [string, string?];
  let object: THREE.Object3D;
  let label: string;
  if (kind === 'v') {
    const v = VEHICLE[name as VehicleId];
    // Gull Britannia: (motors) `paint`: which of the model's paints (two-tone ones last in its list).
    const paint = v.paints[(q.get('paint') !== null ? Number(q.get('paint')) : subjectIndex * 5) % v.paints.length]!;
    const mesh = new THREE.InstancedMesh(far ? vehicleGeometry(v.id, true, isTwoTone(paint)) : mergeParts(furnishedParts(v.id, { trim: 0x7a2620, twoTone: isTwoTone(paint) }), true, true), material, 1);
    mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationY(turn));
    mesh.setColorAt(0, new THREE.Color(bodyPaint(paint)));
    label = `${v.name} · ${v.L.toFixed(2)} × ${v.W.toFixed(2)} × ${v.H.toFixed(2)} m`;
    object = mesh;
  } else if (kind === 'f') {
    const f = FURNITURE.find((x) => x.id === (name as FurnitureId))!;
    object = new THREE.Mesh(furnitureGeometry(f.id, far), material);
    object.rotation.y = turn;
    label = f.name;
  } else {
    const look = Number(name);
    const mesh = peopleMesh(3, look, 'studio');
    const look0 = LOOKS[look]!;
    for (let i = 0; i < 3; i++) {
      mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3((i - 1) * 0.75, 0, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn + i * 0.4), new THREE.Vector3(1, 1, 1)));
      mesh.setColorAt(i, new THREE.Color(look0.clothes[i % look0.clothes.length]!));
      setMotion(mesh, i, i * 1.3, 0, ACT.idle, i * 0.37 + 0.1);
    }
    label = look0.name;
    object = mesh;
  }
  object.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1));
  return { object, label, box };
}

const subjects = ids.map(subject);
const labels = subjects.map((s) => {
  const el = document.createElement('div');
  el.className = 'label';
  el.textContent = s.label;
  stage.appendChild(el);
  return el;
});
for (const s of subjects) {
  s.object.visible = false;
  scene.add(s.object);
}

function aim(s: Subject, aspect: number): void {
  const view = q.get('view') ?? 'three';
  const c = s.box.getCenter(new THREE.Vector3());
  const size = s.box.getSize(new THREE.Vector3());
  const r = Math.max(0.6, size.length() / 2);
  const half = (camera.fov * Math.PI) / 360;
  let d = (r * 1.08) / Math.sin(Math.min(half, Math.atan(Math.tan(half) * aspect)));
  const dir = new THREE.Vector3(0.62, 0.32, -0.72);
  camera.fov = 30;
  if (view === 'side') dir.set(-1, 0.05, 0);
  else if (view === 'front') dir.set(0, 0.08, -1);
  else if (view === 'rear') dir.set(-0.5, 0.3, 0.8);
  else if (view === 'top') dir.set(0, 1, 0.001);
  else if (view === 'far' || view === 'ten') {
    camera.fov = 70;
    dir.set(0.5, view === 'far' ? 0.35 : 0.2, -0.8);
    d = view === 'far' ? 30 : 10;
  }
  camera.position.copy(c).addScaledVector(dir.normalize(), d);
  camera.lookAt(c);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

function draw(): void {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, w, h);
  renderer.clear();
  const cw = Math.floor(w / cols);
  const ch = Math.floor(h / rows);
  let calls = 0;
  let triangles = 0;
  const t0 = performance.now();
  subjects.forEach((s, i) => {
    for (const o of subjects) o.object.visible = o === s;
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    aim(s, cw / ch);
    const c = s.box.getCenter(new THREE.Vector3());
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(sunDir, 40);
    const sr = Math.max(2, s.box.getSize(new THREE.Vector3()).length());
    Object.assign(sun.shadow.camera, { left: -sr, right: sr, top: sr, bottom: -sr, near: 1, far: 90 });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.setViewport(x, h - y - ch, cw, ch);
    renderer.setScissor(x, h - y - ch, cw, ch);
    renderer.setScissorTest(true);
    renderer.info.reset();
    renderer.render(scene, camera);
    calls += renderer.info.render.calls;
    triangles += renderer.info.render.triangles;
    labels[i]!.style.left = `${x}px`;
    labels[i]!.style.top = `${y}px`;
  });
  const ms = performance.now() - t0;
  stats.textContent = `${subjects.length} models · draw calls ${calls} (with ground and shadow pass) · triangles ${triangles} · ${ms.toFixed(0)} ms${far ? ' · plain (far) models' : ''}`;
  window.__studio = { calls, triangles, ms, cells: subjects.length, ready: true };
}

draw();
console.log('[street studio]', stats.textContent);
window.addEventListener('resize', () => {
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  draw();
});
