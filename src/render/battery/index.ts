import * as THREE from 'three';
import { Kit } from '../landmarks';
import { GARRISON_GREEN } from '../period/vehicles';
import { strut } from '../plant';
import { along, off, type P3 } from '../../gull/game/plant';
import {
  BATTERY_SITES,
  CABINS,
  P12_MAST,
  REVET_SINK,
  V750,
  launcherMissiles,
  pieceBase,
  pieceSolids,
  revetmentArcs,
  revetmentFoot,
  sitePieces,
  siteRing,
  transloaderMissile,
  type BatterySite,
  type CabinKind,
  type MissileSpec,
  type Piece,
} from '../../gull/game/battery';

/**
 * Gull Britannia (agent battery; the owner, 15 December 2026: "Install historically accurate Russian surface to air
 * missile batteries in strategic locations"; docs/1967/sam.md): the garrison's two missile batteries, drawn from their
 * plan (src/gull/game/battery.ts), the same figures the bake lists as their solids, so what is drawn is what the gull
 * meets.
 *
 *   buildBatteries({ ground, low })  →  { group, stats }
 *
 * One THREE.LOD a site, named `battery` (which the bake leaves out: the solids are the plan's, in collision.json's
 * `battery` list). Near: what stands (`battery-near`, casting shadows: launchers, missiles, revetments, cabins, vans,
 * trailers, the radars) and the fine work (`battery-fine`, no shadow: the track and the cables on the ground, the wire
 * and its posts, aerial elements, rails' rams, wheels' detail). Beyond FAR_M: the revetments and the plan's solid boxes
 * plainly (`battery-far`). The low preset leaves out the wire's middle strand and the Yagis' elements.
 *
 * Paint: garrison green on everything of steel (no markings: the tank's number and lozenge are the garrison's only
 * paint, and a battery had none), the missiles a pale grey with dark noses and fins, the revetments turfed earth, the
 * park's sandbags hessian. Everything matt (the Kit's roughness, 0.85): nothing shines.
 */

export interface BatteryInput {
  ground: (e: number, n: number) => number;
  low?: boolean;
}

export interface BatteriesDrawn {
  group: THREE.Group;
  stats: Record<string, { near: number; fine: number; far: number }>;
}

/** Where the plain shapes take over (m from a site's middle). */
export const FAR_M = 520;

export const BATTERY_PAINT = {
  green: GARRISON_GREEN,
  darkGreen: 0x3a4630,
  missile: 0xc6c8c0,
  missileDark: 0x5b5e58,
  black: 0x232323,
  rubber: 0x1e1e1e,
  turf: 0x4c5a30,
  earth: 0x6e5c40,
  bagA: 0xa69872,
  bagB: 0x968a66,
  track: 0x8f8572,
  concrete: 0x8a877e,
  wire: 0x4a4744,
  post: 0x6e675a,
  red: 0xa8322a,
  white: 0xe2ded2,
  glass: 0x24303a,
  brass: 0xb08a3a,
} as const;
const P = BATTERY_PAINT;

const UP = new THREE.Vector3(0, 1, 0);
const V3 = (p: P3) => new THREE.Vector3(p.e, p.h, -p.n);
const tris = (m: THREE.Mesh) => (m.geometry.getAttribute('position')?.count ?? 0) / 3;

interface Kits {
  near: Kit;
  fine: Kit;
  far: Kit;
  /** The early-warning radar's head, which turns: drawn about its mast's top (`spinAt`). */
  spin: Kit;
  spinAt?: THREE.Vector3;
  /** (launchers) The guidance radar's aerials, which follow the gull: drawn about the turntable's top at bearing 0. */
  aerial: Kit;
  aerialAt?: THREE.Vector3;
  aerialBearing?: number;
  /** (launchers) The lamp on the control cabin's roof (scene). */
  lampAt?: THREE.Vector3;
  low: boolean;
}

/** The early-warning radar's turn (rad/s): about six turns a minute (A). */
export const P12_TURN = (2 * Math.PI) / 10;

/** A cylinder about an axis from a to b (scene space), radius r at a and rb at b. */
function cyl(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, hex: number, seg = 10, rb = r): void {
  const d = b.clone().sub(a);
  if (d.lengthSq() < 1e-8) return;
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), new THREE.Vector3(1, 1, 1));
  kit.add(new THREE.CylinderGeometry(rb, r, d.length(), seg), m, hex);
}

/** A box in a frame: its middle `c` (scene), its axes (unit, scene) and its full sizes along them. */
function frameBox(kit: Kit, c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, sx: number, sy: number, sz: number, hex: number): void {
  const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(c);
  kit.add(new THREE.BoxGeometry(sx, sy, sz), m, hex);
}

/**
 * A missile from its tail to its nose (scene): the booster and its four big fins, the sustainer with its middle fins
 * and the small fins at the nose, a dark nose and a dark band at the joint; fins in an X.
 */
function missile(kit: Kit, tail: THREE.Vector3, nose: THREE.Vector3, M: MissileSpec, low: boolean): void {
  const t = nose.clone().sub(tail);
  const len = t.length();
  t.normalize();
  let p = t.clone().cross(UP);
  if (p.lengthSq() < 1e-4) p = new THREE.Vector3(1, 0, 0);
  p.normalize();
  const q = p.clone().cross(t).normalize();
  const at = (x: number) => tail.clone().addScaledVector(t, x);
  const rB = M.boosterD / 2;
  const rS = M.bodyD / 2;
  const seg = low ? 8 : 12;
  // The booster, its interstage taper, the sustainer, the ogive nose (dark tip).
  cyl(kit, at(0), at(M.booster - 0.25), rB, P.missile, seg);
  cyl(kit, at(M.booster - 0.25), at(M.booster), rB, P.missileDark, seg, rS + 0.03);
  const body = len - M.booster;
  cyl(kit, at(M.booster), at(M.booster + body * 0.78), rS, P.missile, seg);
  cyl(kit, at(M.booster + body * 0.78), at(len - 0.35), rS, P.missile, seg, rS * 0.45);
  cyl(kit, at(len - 0.35), at(len), rS * 0.45, P.missileDark, seg, 0.02);
  // Fins: four in an X at each of three stations, each a thin plate standing out from the body.
  const fins = (x0: number, chord: number, span: number, r: number, hex: number) => {
    const out = span / 2 - r;
    if (out <= 0.02) return;
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const dir = p.clone().multiplyScalar(Math.cos(a)).addScaledVector(q, Math.sin(a));
      const c = at(x0 + chord / 2).addScaledVector(dir, r + out / 2);
      const side = t.clone().cross(dir).normalize();
      frameBox(kit, c, dir, t, side, out, chord, 0.04, hex);
    }
  };
  fins(0.05, 1.3 * (M.booster / 3.4), M.boosterFins, rB, P.missile);
  fins(M.booster + body * 0.42, 0.9 * (M.booster / 3.4), M.midFins, rS, P.missile);
  fins(len - 1.2 * (M.booster / 3.4), 0.3, M.noseFins, rS * 0.7, P.missileDark);
}

/** A wheel: a black tyre about an axle along `axle` (unit, scene), its middle `c`. */
function wheel(kit: Kit, c: THREE.Vector3, axle: THREE.Vector3, r: number, w: number): void {
  const h = axle.clone().multiplyScalar(w / 2);
  cyl(kit, c.clone().sub(h), c.clone().add(h), r, P.rubber, 10);
  cyl(kit, c.clone().sub(h.clone().multiplyScalar(1.08)), c.clone().add(h.clone().multiplyScalar(1.08)), r * 0.45, P.darkGreen, 6);
}

/** A unit vector along a bearing and the one to its right, in scene space. */
function axes(bearing: number): { a: THREE.Vector3; c: THREE.Vector3 } {
  const [ue, un] = along(bearing);
  const [re, rn] = along(bearing + 90);
  return { a: new THREE.Vector3(ue, 0, -un), c: new THREE.Vector3(re, 0, -rn) };
}

// ------------------------------------------------------------------ the launcher

function drawLauncher(k: Kits, p: Extract<Piece, { kind: 'launcher' }>, base: number): void {
  const L = p.spec;
  const { a, c } = axes(p.bearing);
  const mid = new THREE.Vector3(p.at[0], base, -p.at[1]);
  // A concrete pad under it, flush with the turf, and the base on it.
  k.fine.box(p.at[0], base - 0.15, p.at[1], L.reach * 2 + 1, 0.22, L.reach * 2 + 1, p.bearing, P.concrete);
  k.near.box(p.at[0], base, p.at[1], L.half * 2, L.baseH, L.half * 2, p.bearing, P.green);
  // The outriggers: a cross of girders, a screw jack and a foot plate at each end.
  for (const brg of [p.bearing, p.bearing + 90]) {
    k.near.box(p.at[0], base, p.at[1], 0.5, 0.45, L.reach * 2, brg, P.green);
    for (const s of [-1, 1]) {
      const f = off(p.at, brg, s * (L.reach - 0.3), 0, base);
      k.near.box(f.e, base - 0.05, f.n, 0.8, 0.1, 0.8, brg, P.darkGreen);
      cyl(k.fine, V3({ ...f, h: base + 0.05 }), V3({ ...f, h: base + 0.75 }), 0.09, P.darkGreen, 6);
    }
  }
  // The turntable, the trunnion's two cheeks and the elevating ram.
  cyl(k.near, mid.clone().setY(base + L.baseH), mid.clone().setY(base + L.turnH), L.half * 0.78, P.darkGreen, 16);
  k.far.box(p.at[0], base, p.at[1], L.half * 2, L.turnH, L.half * 2, p.bearing, P.green);
  // (launchers; O-74 for the practice launcher) Every launcher turns and lifts to follow a gull, and the practice
  // round leaves its rail: all that turns is drawn apart (buildLaunchers), instanced a site, so that the game can lay
  // each one (src/gull/view/samView.ts). Far, the missiles are strokes where they stand at rest; the practice round's
  // own stroke is apart, so that it can be hidden while the round is away.
  const ms = launcherMissiles(p, base);
  for (const m of p.practice ? ms.slice(1) : ms) strut(k.far, V3(m.tail), V3(m.nose), L.missile.boosterD / 2, P.missile, 4, L.missile.bodyD / 2);
  void a;
  void c;
}

/**
 * (launchers; O-74) A site's launchers' turning parts, every launcher of it: the trunnion's cheeks (they turn), the
 * launch beams with their shoes and the missiles on them (they turn and tip), the elevating rams, each part one
 * instanced mesh a site, an instance a launcher (a rail, for the missiles), laid by `lay`; and the practice round on its
 * rail apart (it carries the practice's bands and is hidden while it is away). `far` is the practice round as a stroke
 * where it stands at rest, for the far level; `round` is the practice round by itself, its nose at the origin, flying
 * along −z. `aim` lays the guidance radar's aerial (a compass bearing and a nod, rad); `lamp` is where the control
 * cabin's lamp is (scene, m ODN), which the view lights while the site is awake.
 */
export interface PracticeDrawn {
  site: string;
  root: THREE.Group;
  /** Which launcher (its place in the ring) carries the practice round. */
  practice: number;
  /** How many launchers, and rails each. */
  count: number;
  rails: number;
  lay(i: number, traverse: number, elevation: number): void;
  /** Show or hide launcher i's missile on rail `rail` (the practice round, while it is away). */
  showRail(i: number, rail: number, on: boolean): void;
  /** Whether launcher i's missile on rail `rail` is shown. */
  railShown(i: number, rail: number): boolean;
  /** Send what `lay` and `showRail` changed to the picture. */
  commit(): void;
  far: THREE.Mesh;
  round: THREE.Mesh;
  /** The practice round on its rail (the practice launcher's rail 0). */
  onRail: THREE.Mesh;
  aim(bearing: number, nod: number): void;
  lamp: THREE.Vector3 | undefined;
  /** The missile's length (m). */
  length: number;
  tris: number;
}

/** A missile with its nose at the origin and its tail `length` along +z; the practice round carries red bands. */
function missileMesh(M: MissileSpec, low: boolean, practice: boolean, name: string): THREE.Mesh {
  const kit = new Kit();
  const tail = new THREE.Vector3(0, 0, M.length);
  const nose = new THREE.Vector3(0, 0, 0);
  missile(kit, tail, nose, M, low);
  if (practice) {
    // A practice round is told from a war round by its bands (B: the colour is the game's).
    const body = M.length - M.booster;
    for (const x of [M.booster + body * 0.12, M.booster + body * 0.6]) {
      cyl(kit, new THREE.Vector3(0, 0, M.length - x), new THREE.Vector3(0, 0, M.length - x - 0.32), M.bodyD / 2 + 0.012, P.red, low ? 8 : 12);
    }
    const zb = M.length - M.booster * 0.5;
    cyl(kit, new THREE.Vector3(0, 0, zb), new THREE.Vector3(0, 0, zb - 0.3), M.boosterD / 2 + 0.012, P.red, low ? 8 : 12);
  }
  return kit.mesh(name);
}

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * A site's launchers' turning parts (see PracticeDrawn), for launchers `at` (each its place, scene, relative to the
 * site's origin), of spec `L`, laid at rest.
 */
export function buildLaunchers(pieces: readonly Extract<Piece, { kind: 'launcher' }>[], at: readonly THREE.Vector3[], low: boolean): Omit<PracticeDrawn, 'site' | 'aim' | 'lamp'> {
  const L = pieces[0]!.spec;
  const M = L.missile;
  const N = pieces.length;
  const practice = Math.max(0, pieces.findIndex((p) => p.practice));
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const root = new THREE.Group();
  root.name = 'battery-launchers';
  const ahead = M.length - L.tail;
  const offs = L.rails === 1 ? [0] : [-L.spacing / 2, L.spacing / 2];
  // The trunnion's two cheeks, on the turntable: they turn and do not tip.
  const cheeks = new Kit();
  for (const s of [-1, 1]) {
    const w = (L.rails === 1 ? 0.55 : L.spacing / 2 + 0.55) * s;
    const h = L.pivotH - L.turnH + 0.2;
    frameBox(cheeks, new THREE.Vector3(w, (L.pivotH + L.turnH) / 2, L.pivotBack), X, UP, Z, 0.14, h, 1.2, P.green);
  }
  // What tips: each rail's launch beam and the shoes its missile rides on (in the tip's frame: the trunnion at 0).
  const beams = new Kit();
  for (const cx of offs) {
    const z0 = L.tail * 0.75;
    const z1 = -ahead * 0.62;
    frameBox(beams, new THREE.Vector3(cx, 0, (z0 + z1) / 2), X, UP, Z, 0.36, 0.42, z0 - z1, P.green);
    for (const f of [0.2, 0.55]) frameBox(beams, new THREE.Vector3(cx, L.overBeam - M.bodyD / 2 - 0.1, L.tail - f * M.length), X, UP, Z, 0.18, 0.2, 0.3, P.darkGreen);
  }
  // The elevating rams, from the turntable's front to under each beam: a unit long, laid by `lay`.
  const ramKit = new Kit();
  for (const cx of offs) cyl(ramKit, new THREE.Vector3(cx, 0, 0), new THREE.Vector3(cx, 1, 0), 0.1, P.darkGreen, 6);
  const inst = (kit: Kit, name: string, n: number, shadow: boolean): THREE.InstancedMesh => {
    const m = kit.mesh(name);
    const im = new THREE.InstancedMesh(m.geometry, m.material, n);
    im.name = name;
    im.castShadow = shadow;
    im.receiveShadow = true;
    return im;
  };
  const cheekI = inst(cheeks, 'battery-cheeks', N, true);
  const beamI = inst(beams, 'battery-beams', N, true);
  const ramI = inst(ramKit, 'battery-rams', N, false);
  // The missiles: every rail's but the practice round's, one instance each (i * rails + rail, the practice round's left
  // out: `slot`); the practice round on its rail apart.
  const plain = missileMesh(M, low, false, 'battery-missiles');
  const missI = new THREE.InstancedMesh(plain.geometry, plain.material, N * L.rails - 1);
  missI.name = 'battery-missiles';
  missI.castShadow = true;
  missI.receiveShadow = true;
  const onRail = missileMesh(M, low, true, 'battery-practice-rail-1');
  onRail.matrixAutoUpdate = false;
  const slot = (i: number, rail: number) => {
    const k = i * L.rails + rail;
    const p = practice * L.rails;
    return k > p ? k - 1 : k;
  };
  // Every part's instances move about the site, a few metres at most: one sphere about them all, for the culling.
  const mid = at.reduce((v, x) => v.add(x), new THREE.Vector3()).multiplyScalar(1 / N);
  const reach = Math.max(...at.map((x) => x.distanceTo(mid))) + M.length + 6;
  for (const im of [cheekI, beamI, ramI, missI]) {
    im.boundingSphere = new THREE.Sphere(mid.clone(), reach);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(im);
  }
  root.add(onRail);
  const shown = pieces.map(() => offs.map(() => true));
  const laid = pieces.map(() => ({ t: NaN, e: NaN }));
  const T = new THREE.Matrix4();
  const R = new THREE.Matrix4();
  const tip = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const foot = new THREE.Vector3(0, L.turnH, -L.half * 0.6);
  const top = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const missileAt = (i: number, rail: number, out: THREE.Matrix4) => out.copy(tip).multiply(tmp.makeTranslation(offs[rail]!, L.overBeam, -ahead));
  const lay = (i: number, traverse: number, elevation: number) => {
    const l = laid[i]!;
    if (l.t === traverse && l.e === elevation) return;
    l.t = traverse;
    l.e = elevation;
    // The turn: about the launcher's middle on its base; the tip: about the trunnion, by the lift.
    T.makeTranslation(at[i]!.x, at[i]!.y, at[i]!.z).multiply(R.makeRotationY(-traverse));
    cheekI.setMatrixAt(i, T);
    tip.copy(T).multiply(tmp.makeTranslation(0, L.pivotH, L.pivotBack)).multiply(R.makeRotationX(elevation));
    beamI.setMatrixAt(i, tip);
    const d = ahead * 0.35;
    top.set(0, L.pivotH + Math.sin(elevation) * d, L.pivotBack - Math.cos(elevation) * d);
    const len = top.distanceTo(foot);
    q.setFromUnitVectors(UP, dir.copy(top).sub(foot).multiplyScalar(1 / len));
    ramI.setMatrixAt(i, tmp.copy(T).multiply(R.compose(foot, q, one.set(1, len, 1))));
    for (let rail = 0; rail < offs.length; rail++) {
      if (i === practice && rail === 0) {
        missileAt(i, rail, onRail.matrix);
        onRail.matrixWorldNeedsUpdate = true;
        continue;
      }
      missI.setMatrixAt(slot(i, rail), shown[i]![rail] ? missileAt(i, rail, R) : ZERO);
    }
    dirty = true;
  };
  let dirty = true;
  const showRail = (i: number, rail: number, on: boolean) => {
    if (shown[i]![rail] === on) return;
    shown[i]![rail] = on;
    if (i === practice && rail === 0) {
      onRail.visible = on;
      return;
    }
    // Laid again at once, shown or hidden.
    const l = laid[i]!;
    const t = l.t;
    const e = l.e;
    l.t = NaN;
    lay(i, t, e);
  };
  const commit = () => {
    if (!dirty) return;
    dirty = false;
    for (const im of [cheekI, beamI, ramI, missI]) im.instanceMatrix.needsUpdate = true;
  };
  pieces.forEach((p, i) => lay(i, (p.bearing * Math.PI) / 180, (L.elevation * Math.PI) / 180));
  commit();
  // Far: the practice round as a stroke where it stands at rest (scene axes about the launcher's middle).
  const farKit = new Kit();
  const pp = pieces[practice]!;
  const rest = launcherMissiles({ ...pp, at: [0, 0] }, 0)[0]!;
  strut(farKit, V3(rest.tail), V3(rest.nose), M.boosterD / 2, P.missile, 4, M.bodyD / 2);
  const far = farKit.mesh('battery-practice-far');
  far.castShadow = false;
  far.position.copy(at[practice]!);
  // And the round by itself, for its flight: the same shape as the practice round on its rail.
  const round = new THREE.Mesh(onRail.geometry, onRail.material);
  round.name = 'battery-practice-round';
  round.castShadow = false;
  round.visible = false;
  const per = (m: THREE.Mesh) => tris(m);
  const sum = N * (per(cheekI) + per(beamI) + per(ramI)) + (N * L.rails - 1) * per(missI) + per(onRail);
  return {
    root,
    practice,
    count: N,
    rails: offs.length,
    lay,
    showRail,
    railShown: (i, rail) => shown[i]![rail]!,
    commit,
    far,
    round,
    onRail,
    length: M.length,
    tris: sum,
  };
}

// ------------------------------------------------------------------ the revetment

/** A ring of a revetment between two bearings: a prism of the section (inner foot, crest in, crest out, outer foot). */
function revetment(k: Kits, p: Extract<Piece, { kind: 'revetment' }>, base: number, ground: (e: number, n: number) => number): void {
  const R = p.spec;
  const arcs = revetmentArcs(p);
  const crest = arcs.map((x) => (revetmentFoot(p, x.bearing, x.arc, ground) ?? base) + REVET_SINK + R.height);
  // A boundary's crest is the mean of the segments either side; the ends their own.
  const bounds: { bearing: number; crest: number }[] = [];
  for (let i = 0; i <= arcs.length; i++) {
    const brg = i < arcs.length ? arcs[i]!.bearing - arcs[i]!.arc / 2 : arcs[i - 1]!.bearing + arcs[i - 1]!.arc / 2;
    const hs = [crest[i - 1], crest[i]].filter((x): x is number => x !== undefined);
    bounds.push({ bearing: brg, crest: hs.reduce((s, x) => s + x, 0) / hs.length });
  }
  const courses = R.stuff === 'bags' ? (k.low ? 2 : 4) : 1;
  for (let cIdx = 0; cIdx < courses; cIdx++) {
    const f0 = cIdx / courses;
    const f1 = (cIdx + 1) / courses;
    const pos: number[] = [];
    const pt = (brg: number, r: number, h: number) => {
      const q = off(p.at, brg, r, 0, h);
      return new THREE.Vector3(q.e, h, -q.n);
    };
    const footAt = (brg: number, r: number) => {
      const q = off(p.at, brg, r, 0, 0);
      return ground(q.e, q.n) - 0.3;
    };
    // The section's four corners at this course: inner and outer radius at height fraction f (sloped faces).
    const rin = (f: number) => R.inner + (R.crestIn - R.inner) * f;
    const rout = (f: number) => R.outer + (R.crestOut - R.outer) * f;
    const hAt = (b: { bearing: number; crest: number }, f: number, r: number) => {
      const g = footAt(b.bearing, r);
      return f <= 0 ? g : f >= 1 ? b.crest : g + (b.crest - g) * f;
    };
    const quad = (A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, D: THREE.Vector3) => {
      for (const v of [A, B, C, A, C, D]) pos.push(v.x, v.y, v.z);
    };
    for (let i = 1; i < bounds.length; i++) {
      const b0 = bounds[i - 1]!;
      const b1 = bounds[i]!;
      const I0 = pt(b0.bearing, rin(f0), hAt(b0, f0, rin(f0)));
      const I1 = pt(b1.bearing, rin(f0), hAt(b1, f0, rin(f0)));
      const J0 = pt(b0.bearing, rin(f1), hAt(b0, f1, rin(f1)));
      const J1 = pt(b1.bearing, rin(f1), hAt(b1, f1, rin(f1)));
      const O0 = pt(b0.bearing, rout(f0), hAt(b0, f0, rout(f0)));
      const O1 = pt(b1.bearing, rout(f0), hAt(b1, f0, rout(f0)));
      const Q0 = pt(b0.bearing, rout(f1), hAt(b0, f1, rout(f1)));
      const Q1 = pt(b1.bearing, rout(f1), hAt(b1, f1, rout(f1)));
      // Inner face (seen from the launcher), the top, the outer face; bearings increase clockwise.
      quad(I0, J0, J1, I1);
      quad(J0, Q0, Q1, J1);
      quad(O1, Q1, Q0, O0);
      if (i === 1) quad(I0, O0, Q0, J0);
      if (i === bounds.length - 1) quad(I1, J1, Q1, O1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // Wound both ways would cost double: make sure each face looks out by flipping where its normal looks in.
    const hex = R.stuff === 'bags' ? (cIdx % 2 ? P.bagB : P.bagA) : P.turf;
    k.near.add(faceOut(g, new THREE.Vector3(p.at[0], (base + crest[0]!) / 2, -p.at[1]), (R.inner + R.outer) / 2), new THREE.Matrix4(), hex);
    if (cIdx === 0) k.far.add(faceOut(g.clone(), new THREE.Vector3(p.at[0], (base + crest[0]!) / 2, -p.at[1]), (R.inner + R.outer) / 2), new THREE.Matrix4(), hex);
  }
  // Earth shows where the turf is worn: a darker band at the ends of the horseshoe, by the opening.
  if (R.stuff === 'earth') {
    for (const end of [bounds[0]!, bounds[bounds.length - 1]!]) {
      const q = off(p.at, end.bearing, (R.inner + R.outer) / 2, 0, 0);
      k.fine.box(q.e, ground(q.e, q.n) - 0.1, q.n, R.outer - R.inner + 1, 0.14, 2.5, end.bearing + 90, P.earth);
    }
  }
}

/**
 * Wind every triangle of a ring-shaped prism so that it faces away from its section's middle: each face's middle is
 * compared with the nearest point of the ring's middle line (radius `rMid` about `centre`, at the section's height).
 */
function faceOut(g: THREE.BufferGeometry, centre: THREE.Vector3, rMid: number): THREE.BufferGeometry {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i);
    B.fromBufferAttribute(p, i + 1);
    C.fromBufferAttribute(p, i + 2);
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    const m = A.clone().add(B).add(C).multiplyScalar(1 / 3);
    const flat = new THREE.Vector3(m.x - centre.x, 0, m.z - centre.z);
    const onLine = centre.clone().add(flat.normalize().multiplyScalar(rMid));
    onLine.y = m.y - 0.6;
    if (n.dot(m.clone().sub(onLine)) < 0) {
      p.setXYZ(i + 1, C.x, C.y, C.z);
      p.setXYZ(i + 2, B.x, B.y, B.z);
    }
  }
  return g;
}

// ------------------------------------------------------------------ cabins, vans and trailers

/** A cabin's body on its chassis and wheels (from the ground), its door and windows, ribs; then what it carries. */
function drawCabin(k: Kits, p: Extract<Piece, { kind: CabinKind }>, base: number): void {
  const C = CABINS[p.kind];
  const { a, c } = axes(p.bearing);
  const mid = new THREE.Vector3(p.at[0], base, -p.at[1]);
  const at = (x: number, y: number, h: number) => mid.clone().addScaledVector(a, x).addScaledVector(c, y).setY(base + h);
  const trailer = p.kind === 'transloader';
  const bodyFoot = trailer ? 1.0 : p.kind === 'snr125' ? 1.0 : 1.05;
  // Wheels: two axles at the back (a trailer's), one or two at the front.
  const wr = 0.55;
  const axlesAt = trailer ? [-C.l / 2 + 1.2, -C.l / 2 + 2.4] : [-C.l / 2 + 1.3, C.l / 2 - 1.3];
  for (const x of axlesAt) for (const s of [-1, 1]) wheel(k.near, at(x, s * (C.w / 2 - 0.25), wr), c, wr, 0.32);
  // The chassis: two rails under the body.
  for (const s of [-1, 1]) frameBox(k.near, at(0, s * 0.45, wr + 0.1), a, UP, c, C.l - 0.2, 0.22, 0.16, P.darkGreen);
  if (trailer) {
    // A transloader: a low deck, a gooseneck at the front on its landing legs, the cradle and the missile.
    frameBox(k.near, at(0.4, 0, bodyFoot - 0.05), a, UP, c, C.l - 0.8, 0.3, C.w, P.green);
    frameBox(k.near, at(C.l / 2 - 1.2, 0, C.h - 0.25), a, UP, c, 2.2, 0.5, C.w - 0.4, P.green);
    for (const s of [-1, 1]) cyl(k.fine, at(C.l / 2 - 1.6, s * 0.8, 0), at(C.l / 2 - 1.6, s * 0.8, 1.0), 0.08, P.darkGreen, 6);
    for (const x of [-3.5, 0.5, 3.5]) frameBox(k.near, at(x, 0, C.h - 0.55), a, UP, c, 0.4, 1.1, 1.6, P.darkGreen);
    const m = transloaderMissile(p, base);
    missile(k.near, V3(m.tail), V3(m.nose), V750, k.low);
    strut(k.far, V3(m.tail), V3(m.nose), V750.boosterD / 2, P.missile, 4, V750.bodyD / 2);
    k.far.box(p.at[0], base, p.at[1], C.w, C.h, C.l, p.bearing, P.green);
    return;
  }
  // The body, and a darker roof.
  frameBox(k.near, at(0, 0, (bodyFoot + C.h) / 2), a, UP, c, C.l, C.h - bodyFoot, C.w, P.green);
  frameBox(k.near, at(0, 0, C.h + 0.03), a, UP, c, C.l - 0.1, 0.06, C.w - 0.1, P.darkGreen);
  k.far.box(p.at[0], base, p.at[1], C.w, C.h, C.l, p.bearing, P.green);
  // A door at the back with its step ladder, a window each side, ribs along the sides.
  if (C.h > 2.2) {
    frameBox(k.fine, at(-C.l / 2 - 0.02, 0.3, bodyFoot + 0.95), a, UP, c, 0.04, 1.75, 0.8, P.darkGreen);
    for (let i = 0; i < 3; i++) frameBox(k.fine, at(-C.l / 2 - 0.35, 0.3, bodyFoot - 0.2 - i * 0.3), a, UP, c, 0.25, 0.05, 0.7, P.darkGreen);
    for (const s of [-1, 1]) frameBox(k.fine, at(C.l / 6, s * (C.w / 2 + 0.01), C.h - 0.75), a, UP, c, 0.6, 0.4, 0.02, P.glass);
    for (let x = -C.l / 2 + 0.8; x < C.l / 2 - 0.4; x += 1.2) for (const s of [-1, 1]) frameBox(k.fine, at(x, s * (C.w / 2 + 0.02), (bodyFoot + C.h) / 2), a, UP, c, 0.07, C.h - bodyFoot - 0.2, 0.03, P.darkGreen);
  }
  if (p.kind === 'generator') {
    // Louvres along the sides, an exhaust stack.
    for (let x = -C.l / 2 + 1; x < C.l / 2 - 0.6; x += 0.35) for (const s of [-1, 1]) frameBox(k.fine, at(x, s * (C.w / 2 + 0.02), C.h - 0.8), a, UP, c, 0.08, 0.6, 0.03, P.black);
    cyl(k.fine, at(C.l / 2 - 0.6, 0.7, C.h), at(C.l / 2 - 0.6, 0.7, C.h + 0.9), 0.08, P.black, 6);
    if (p.id.endsWith('generator-1') || p.id.endsWith('generator')) {
      // The crew's samovar, warming on the roof over the engine: brass, with its chimney and its teapot on top.
      const s0 = at(-C.l / 2 + 1.2, -0.4, C.h + 0.06);
      cyl(k.near, s0, s0.clone().setY(s0.y + 0.08), 0.18, P.brass, 10, 0.12);
      cyl(k.near, s0.clone().setY(s0.y + 0.08), s0.clone().setY(s0.y + 0.52), 0.22, P.brass, 12, 0.2);
      cyl(k.near, s0.clone().setY(s0.y + 0.52), s0.clone().setY(s0.y + 0.62), 0.2, P.brass, 12, 0.08);
      cyl(k.near, s0.clone().setY(s0.y + 0.62), s0.clone().setY(s0.y + 0.76), 0.1, 0xf0ece0, 10, 0.07);
      cyl(k.fine, s0.clone().setY(s0.y + 0.3).addScaledVector(c, 0.22), s0.clone().setY(s0.y + 0.3).addScaledVector(c, 0.36), 0.025, P.brass, 5);
    }
    return;
  }
  if (p.id.endsWith('-control')) {
    // (launchers) The duty lamp on the control cabin's roof, at its front end: a red glass in a cage on a short post,
    // lit by the view while the site is awake (src/gull/view/samView.ts). Drawing only.
    const foot = at(C.l / 2 - 0.7, C.w / 2 - 0.6, C.h + 0.03);
    cyl(k.fine, foot, foot.clone().setY(foot.y + 0.3), 0.04, P.darkGreen, 6);
    const g0 = foot.clone().setY(foot.y + 0.3);
    cyl(k.near, g0, g0.clone().setY(g0.y + 0.06), 0.16, P.darkGreen, 10);
    cyl(k.near, g0.clone().setY(g0.y + 0.06), g0.clone().setY(g0.y + 0.36), 0.13, P.red, 12);
    cyl(k.near, g0.clone().setY(g0.y + 0.36), g0.clone().setY(g0.y + 0.42), 0.15, P.darkGreen, 10, 0.08);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const o = new THREE.Vector3(Math.cos(ang) * 0.15, 0, Math.sin(ang) * 0.15);
      strut(k.fine, g0.clone().add(o).setY(g0.y + 0.06), g0.clone().add(o).setY(g0.y + 0.36), 0.012, P.darkGreen, 3);
    }
    k.lampAt = g0.clone().setY(g0.y + 0.21);
  }
  const roof = at(0, 0, C.h);
  if (p.kind === 'snr75' || p.kind === 'snr125') {
    // (launchers) The turntable stands; the aerials over it turn and nod to follow the gull (drawAerial, laid by the
    // view: src/gull/view/samView.ts).
    cyl(k.near, roof, roof.clone().setY(roof.y + (p.kind === 'snr75' ? 0.6 : 0.7)), p.kind === 'snr75' ? 1.05 : 0.85, P.darkGreen, 14);
    drawAerial(k.aerial, p.kind);
    k.aerialAt = roof.clone();
    k.aerialBearing = p.bearing;
  } else if (p.kind === 'p12') {
    // The early-warning radar: a mast at the back of the van, a frame at its head with the Yagis in two banks of
    // three rows, all looking one way.
    const foot = at(-C.l / 2 + P12_MAST.back, 0, C.h);
    const top = foot.clone().setY(base + P12_MAST.top);
    cyl(k.near, foot, top, P12_MAST.r, P.green, 8);
    const look = axes(p.bearing + 20);
    k.spinAt = top.clone();
    const spin = { near: k.spin, fine: k.spin };
    const fw = 8.4;
    const fh = 3.0;
    const fc = top.clone().addScaledVector(look.a, 0.3);
    frameBox(spin.near, fc, look.c, UP, look.a, fw, 0.12, 0.12, P.darkGreen);
    frameBox(spin.near, fc.clone().setY(fc.y + fh / 2), look.c, UP, look.a, fw, 0.1, 0.1, P.darkGreen);
    frameBox(spin.near, fc.clone().setY(fc.y - fh / 2), look.c, UP, look.a, fw, 0.1, 0.1, P.darkGreen);
    for (const s of [-1, 1]) frameBox(spin.near, fc.clone().addScaledVector(look.c, (s * fw) / 2), look.c, UP, look.a, 0.1, fh, 0.1, P.darkGreen);
    strut(spin.near, foot.clone().setY(top.y - 1.8), fc.clone().addScaledVector(look.c, -fw / 2), 0.05, P.darkGreen, 4);
    strut(spin.near, foot.clone().setY(top.y - 1.8), fc.clone().addScaledVector(look.c, fw / 2), 0.05, P.darkGreen, 4);
    const cols = 6;
    for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) {
      const y0 = fc.clone().addScaledVector(look.c, -fw / 2 + ((i + 0.5) * fw) / cols).setY(fc.y - fh / 2 + ((j + 0.5) * fh) / 3);
      const tip = y0.clone().addScaledVector(look.a, 2.4);
      strut(spin.near, y0, tip, 0.03, P.darkGreen, 3);
      if (!k.low) for (let x = 0.3; x <= 2.3; x += 0.4) {
        const q = y0.clone().addScaledVector(look.a, x);
        const half = 0.42 - x * 0.06;
        strut(spin.fine, q.clone().addScaledVector(look.c, -half), q.clone().addScaledVector(look.c, half), 0.012, P.white, 3);
      }
    }
  } else if (p.kind === 'p15') {
    // The low-level search radar: two elliptical dishes one over the other on a post over the van's roof. (launchers)
    // The head turns always, as the early-warning radar's on the hill does: drawn about the post (`spinAt`).
    const post = roof.clone().addScaledVector(a, -0.6);
    cyl(k.near, post, post.clone().setY(post.y + 1.6), 0.16, P.darkGreen, 8);
    k.spinAt = post.clone();
    const look = axes(p.bearing - 30);
    for (const [hh, tilt] of [[1.3, 0.12], [2.6, 0.32]] as const) {
      const face = look.a.clone().multiplyScalar(Math.cos(tilt)).add(new THREE.Vector3(0, Math.sin(tilt), 0)).normalize();
      const vup = look.c.clone().cross(face).normalize();
      if (vup.y < 0) vup.multiplyScalar(-1);
      const ctr = post.clone().setY(post.y + hh).addScaledVector(look.a, 0.45);
      const m = new THREE.Matrix4().makeBasis(look.c.clone().multiplyScalar(2.6), face.clone().multiplyScalar(0.12), vup.clone().multiplyScalar(0.62)).setPosition(ctr);
      k.spin.add(new THREE.CylinderGeometry(1, 1, 1, 18), m, P.green);
      strut(k.spin, ctr.clone().addScaledVector(face, 0.1), ctr.clone().addScaledVector(face, 1.5), 0.04, P.darkGreen, 4);
    }
  }
}

/**
 * (launchers) The guidance radar's aerials, about the top of their turntable (the origin), looking north (−z) as laid
 * at bearing 0 and no nod: the S-75's horizontal and vertical troughs, its command dish and narrow-beam dishes; the
 * S-125's transmitter dish, its two tracking troughs at an angle, the command aerial over them and a camera's box.
 */
function drawAerial(kit: Kit, kind: 'snr75' | 'snr125'): void {
  const a = new THREE.Vector3(0, 0, -1);
  const c = new THREE.Vector3(1, 0, 0);
  const roof = new THREE.Vector3(0, 0, 0);
  if (kind === 'snr75') {
    const tilt = 0.18;
    const face = a.clone().multiplyScalar(Math.cos(tilt)).add(new THREE.Vector3(0, Math.sin(tilt), 0)).normalize();
    const vup = c.clone().cross(face).normalize();
    if (vup.y < 0) vup.multiplyScalar(-1);
    const hub = roof.clone().setY(roof.y + 1.6).addScaledVector(a, 0.3);
    frameBox(kit, hub, c, vup, face, 1.6, 1.6, 1.2, P.green);
    const trough = (ctr: THREE.Vector3, w: number, h: number) => {
      frameBox(kit, ctr.clone().addScaledVector(face, -0.45), c, vup, face, w, h, 0.08, P.green);
      for (const s of [-1, 1]) frameBox(kit, ctr.clone().addScaledVector(vup, (s * h) / 2), c, vup, face, w, 0.06, 0.9, P.green);
      for (const s of [-1, 1]) frameBox(kit, ctr.clone().addScaledVector(c, (s * w) / 2), c, vup, face, 0.06, h, 0.9, P.green);
    };
    trough(hub.clone().addScaledVector(c, -2.6).addScaledVector(vup, 0.5), 4.8, 1.0);
    trough(hub.clone().addScaledVector(c, 1.6).addScaledVector(vup, 1.6), 1.0, 4.4);
    const dish = (ctr: THREE.Vector3, r: number) => {
      const m = new THREE.Matrix4().makeBasis(c, face, vup.clone().multiplyScalar(-1)).setPosition(ctr);
      kit.add(new THREE.CylinderGeometry(r, r * 0.55, 0.35, 14, 1, false), m, P.green);
    };
    dish(hub.clone().addScaledVector(c, -5.3).addScaledVector(vup, 0.6), 0.55);
    dish(hub.clone().addScaledVector(c, -3.6).addScaledVector(vup, 1.55), 0.5);
    dish(hub.clone().addScaledVector(c, -1.6).addScaledVector(vup, 1.55), 0.5);
    strut(kit, hub, hub.clone().addScaledVector(c, -5.3).addScaledVector(vup, 0.6), 0.06, P.darkGreen, 4);
    return;
  }
  const tilt = 0.12;
  const face = a.clone().multiplyScalar(Math.cos(tilt)).add(new THREE.Vector3(0, Math.sin(tilt), 0)).normalize();
  const vup = c.clone().cross(face).normalize();
  if (vup.y < 0) vup.multiplyScalar(-1);
  const hub = roof.clone().setY(roof.y + 1.6);
  frameBox(kit, hub.clone().addScaledVector(face, -0.4), c, vup, face, 1.4, 1.3, 1.1, P.green);
  frameBox(kit, hub.clone().addScaledVector(face, 0.25), c, vup, face, 1.9, 1.5, 0.3, P.green);
  frameBox(kit, hub.clone().addScaledVector(face, 0.41), c, vup, face, 1.7, 1.3, 0.02, P.black);
  for (const s of [-1, 1]) {
    const side = c.clone().multiplyScalar(Math.cos(0.5)).addScaledVector(face, -s * Math.sin(0.5)).normalize();
    frameBox(kit, hub.clone().addScaledVector(c, s * 1.7).addScaledVector(face, 0.1), side.multiplyScalar(s), vup, face.clone().cross(vup).cross(vup).multiplyScalar(-1).normalize(), 0.5, 2.4, 0.25, P.green);
  }
  frameBox(kit, hub.clone().addScaledVector(vup, 1.35), c, vup, face, 2.8, 0.55, 0.5, P.green);
  frameBox(kit, hub.clone().addScaledVector(vup, 0.9).addScaledVector(c, 0.9), c, vup, face, 0.35, 0.3, 0.5, P.black);
}

// ------------------------------------------------------------------ the ground: track, cables, wire

/** A ribbon on the ground along a line of points (e, n), `w` wide, a hand over the ground as drawn. */
function ribbon(kit: Kit, pts: readonly (readonly [number, number])[], w: number, ground: (e: number, n: number) => number, hex: number, lift = 0.07): void {
  const pos: number[] = [];
  const L = (i: number) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const [e, n] = pts[i]!;
    const le = e - (dy / len) * (w / 2);
    const ln = n + (dx / len) * (w / 2);
    const re = e + (dy / len) * (w / 2);
    const rn = n - (dx / len) * (w / 2);
    return [new THREE.Vector3(le, ground(le, ln) + lift, -ln), new THREE.Vector3(re, ground(re, rn) + lift, -rn)] as const;
  };
  let prev = L(0);
  for (let i = 1; i < pts.length; i++) {
    const cur = L(i);
    // Upward faces: left, right, then next.
    for (const v of [prev[0], prev[1], cur[1], prev[0], cur[1], cur[0]]) pos.push(v.x, v.y, v.z);
    prev = cur;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Make every triangle face up.
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i);
    B.fromBufferAttribute(p, i + 1);
    C.fromBufferAttribute(p, i + 2);
    if (B.clone().sub(A).cross(C.clone().sub(A)).y < 0) {
      p.setXYZ(i + 1, C.x, C.y, C.z);
      p.setXYZ(i + 2, B.x, B.y, B.z);
    }
  }
  kit.add(g, new THREE.Matrix4(), hex);
}

/** A smooth line through points (Catmull-Rom), `step` m apart. */
function smooth(pts: readonly (readonly [number, number])[], step: number, closed = false): [number, number][] {
  const v = pts.map(([e, n]) => new THREE.Vector3(e, 0, n));
  const curve = new THREE.CatmullRomCurve3(v, closed, 'centripetal');
  const n = Math.max(4, Math.ceil(curve.getLength() / step));
  return curve.getSpacedPoints(n).map((p) => [p.x, p.z] as [number, number]);
}

/** The looped track to every pad: a ring about the middle, a petal out to each revetment's mouth, the way to the gate. */
function track(k: Kits, s: BatterySite, ground: (e: number, n: number) => number): void {
  const w = s.id === 's75' ? 3.5 : 2.6;
  const inner = s.id === 's75' ? 30 : 13;
  const ring: [number, number][] = [];
  for (let b = 0; b < 360; b += 10) ring.push(siteRing(s, b, inner));
  ribbon(k.fine, smooth(ring, 2, true), w, ground, P.track);
  const mouth = s.ring - s.revetment.inner + 1.5;
  for (const b of s.at) {
    const spread = s.id === 's75' ? 14 : 22;
    const petal = [siteRing(s, b - spread, inner), siteRing(s, b - spread * 0.45, (inner + mouth) / 2), siteRing(s, b, mouth + 2), siteRing(s, b + spread * 0.45, (inner + mouth) / 2), siteRing(s, b + spread, inner)];
    ribbon(k.fine, smooth(petal, 2), w, ground, P.track);
    // The cable from the middle to the launcher, along the ground.
    ribbon(k.fine, [siteRing(s, b, 3), siteRing(s, b, s.ring - 2)], 0.1, ground, P.black, 0.09);
  }
  // The way in, from the road or the path outside (`way` beyond the wire: it stopped 4 m out, in the grass) through
  // the gate to the ring.
  ribbon(k.fine, smooth([siteRing(s, s.gate, s.wire + s.way), siteRing(s, s.gate, s.wire), siteRing(s, s.gate, (s.wire + inner) / 2), siteRing(s, s.gate, inner)], 2), w, ground, P.track);
}

/** The wire: weathered concrete posts round the ring, three strands (two on the low preset), and the gate's barrier. */
function wire(k: Kits, s: BatterySite, ground: (e: number, n: number) => number): void {
  const gap = ((s.gateWidth / 2) * 180) / (Math.PI * s.wire);
  const span = 360 - 2 * gap;
  const count = Math.round((span * Math.PI * s.wire) / 180 / 3.5);
  const posts: THREE.Vector3[] = [];
  for (let i = 0; i <= count; i++) {
    const [e, n] = siteRing(s, s.gate + gap + (i * span) / count, s.wire);
    const g = ground(e, n);
    posts.push(new THREE.Vector3(e, g, -n));
    k.fine.box(e, g - 0.1, n, 0.12, 2.0, 0.12, 0, P.post);
  }
  const strands = k.low ? [0.6, 1.7] : [0.5, 1.15, 1.8];
  for (let i = 1; i < posts.length; i++) for (const h of strands) strut(k.fine, posts[i - 1]!.clone().setY(posts[i - 1]!.y + h), posts[i]!.clone().setY(posts[i]!.y + h), 0.014, P.wire, 3);
  // The gate: two stouter posts and a striped pole barrier across it, down.
  const [e0, n0] = siteRing(s, s.gate - gap, s.wire);
  const [e1, n1] = siteRing(s, s.gate + gap, s.wire);
  const g0 = ground(e0, n0);
  k.fine.box(e0, g0 - 0.1, n0, 0.25, 2.2, 0.25, 0, P.post);
  k.fine.box(e1, ground(e1, n1) - 0.1, n1, 0.25, 2.2, 0.25, 0, P.post);
  const a = new THREE.Vector3(e0, g0 + 1.0, -n0);
  const b = new THREE.Vector3(e1, ground(e1, n1) + 1.0, -n1);
  const stripes = 6;
  for (let i = 0; i < stripes; i++) strut(k.fine, a.clone().lerp(b, i / stripes), a.clone().lerp(b, (i + 1) / stripes), 0.06, i % 2 ? P.white : P.red, 6);
}

// ------------------------------------------------------------------ the sites

/** One site drawn: its LOD (near and far) and its triangles. */
function buildSite(s: BatterySite, input: BatteryInput): { lod: THREE.LOD; stats: { near: number; fine: number; far: number } } {
  const k: Kits = { near: new Kit(), fine: new Kit(), far: new Kit(), spin: new Kit(), aerial: new Kit(), low: input.low === true };
  const ground = input.ground;
  const launchers: { p: Extract<Piece, { kind: 'launcher' }>; at: THREE.Vector3 }[] = [];
  for (const p of sitePieces(s)) {
    const base = pieceBase(p, ground);
    if (p.kind === 'launcher') {
      drawLauncher(k, p, base);
      launchers.push({ p, at: new THREE.Vector3(p.at[0], base, -p.at[1]) });
    } else if (p.kind === 'revetment') revetment(k, p, base, ground);
    else drawCabin(k, p, base);
    // Far, the radar's mast is a stroke.
    if (p.kind === 'p12') for (const q of pieceSolids(p, base).posts) cyl(k.far, new THREE.Vector3(q.e, q.h0, -q.n), new THREE.Vector3(q.e, q.h1, -q.n), q.r * 1.5, P.green, 4);
  }
  track(k, s, ground);
  wire(k, s, ground);
  const lod = new THREE.LOD();
  lod.name = 'battery';
  const near = new THREE.Group();
  near.name = 'battery-near-level';
  const nearMesh = k.near.mesh('battery-near');
  const fineMesh = k.fine.mesh('battery-fine');
  fineMesh.castShadow = false;
  near.add(nearMesh, fineMesh);
  const c = new THREE.Vector3(s.centre[0], ground(s.centre[0], s.centre[1]), -s.centre[1]);
  if (k.spinAt && k.spin.pos.length) {
    // The turning head: its geometry about the mast's top (the post, in the park), turned by `updateBatteries`.
    const spin = k.spin.mesh('battery-spin');
    spin.castShadow = false;
    spin.geometry.translate(-k.spinAt.x, -k.spinAt.y, -k.spinAt.z);
    spin.position.copy(k.spinAt).sub(c);
    spin.userData.spin = true;
    near.add(spin);
  }
  // (launchers) The guidance radar's aerials, laid by the game (`aim`): turned about the turntable, nodded about the hub.
  let aim: PracticeDrawn['aim'] = () => {};
  let aerialTris = 0;
  if (k.aerialAt && k.aerial.pos.length) {
    const aerial = k.aerial.mesh('battery-aerial');
    aerial.castShadow = false;
    aerial.matrixAutoUpdate = false;
    const where = k.aerialAt.clone().sub(c);
    const T = new THREE.Matrix4();
    const R = new THREE.Matrix4();
    const H = 1.6;
    aim = (bearing, nod) => {
      aerial.matrix.makeTranslation(where.x, where.y, where.z).multiply(R.makeRotationY(-bearing)).multiply(T.makeTranslation(0, H, 0)).multiply(R.makeRotationX(nod)).multiply(T.makeTranslation(0, -H, 0));
      aerial.matrixWorldNeedsUpdate = true;
    };
    aim(((k.aerialBearing ?? 0) * Math.PI) / 180, 0);
    near.add(aerial);
    aerialTris = tris(aerial);
  }
  const farMesh = k.far.mesh('battery-far');
  farMesh.castShadow = false;
  const far = new THREE.Group();
  far.name = 'battery-far-level';
  far.add(farMesh);
  lod.position.copy(c);
  for (const m of [nearMesh, fineMesh, farMesh]) m.position.copy(c).multiplyScalar(-1);
  // (launchers; O-74) Every launcher's turning parts, instanced, stand where the launchers do, laid at rest until the
  // game lays them.
  const built = buildLaunchers(
    launchers.map((x) => x.p),
    launchers.map((x) => x.at.clone().sub(c)),
    k.low,
  );
  const drawn: PracticeDrawn = { ...built, site: s.id, aim, lamp: k.lampAt?.clone() };
  near.add(built.root);
  far.add(built.far);
  lod.addLevel(near, 0);
  lod.addLevel(far, FAR_M);
  lod.userData.site = s.id;
  lod.userData.practice = drawn;
  return { lod, stats: { near: tris(nearMesh) + built.tris + aerialTris + (k.spinAt ? k.spin.pos.length / 9 : 0), fine: tris(fineMesh), far: tris(farMesh) + tris(built.far) } };
}

/** Both batteries, each a LOD named `battery`, in one group named `battery`. */
export function buildBatteries(input: BatteryInput): BatteriesDrawn {
  const group = new THREE.Group();
  group.name = 'battery';
  const stats: BatteriesDrawn['stats'] = {};
  for (const s of BATTERY_SITES) {
    const d = buildSite(s, input);
    group.add(d.lod);
    stats[s.id] = d.stats;
  }
  return { group, stats };
}

/** (launchers; O-74) Each site's launchers, aerial and lamp as drawn, for the game to lay (src/gull/view/samView.ts). */
export function practiceLaunchers(group: THREE.Object3D): PracticeDrawn[] {
  return group.children.map((lod) => lod.userData.practice as PracticeDrawn | undefined).filter((x): x is PracticeDrawn => !!x);
}

/**
 * Turn the early-warning radar's head on the hill and the search radar's in the park by the clock (s): drawing only.
 * Under reduced motion each stands still, looking where it was built to look.
 */
export function updateBatteries(group: THREE.Object3D, time: number, still: boolean): void {
  group.traverse((o) => {
    if (o.userData.spin) o.rotation.y = still ? 0 : -((time * P12_TURN) % (2 * Math.PI));
  });
}

/** For the tests: the near and the fine kits' meshes of a site, unplaced (scene space, heights m ODN). */
export function batteryMeshes(input: BatteryInput): { site: string; near: THREE.Mesh; fine: THREE.Mesh; far: THREE.Mesh }[] {
  return buildBatteries(input).group.children.map((lod) => {
    const l = lod as THREE.LOD;
    const near = l.levels[0]!.object.children as THREE.Mesh[];
    return { site: l.userData.site as string, near: near[0]!, fine: near[1]!, far: l.levels[1]!.object.children[0] as THREE.Mesh };
  });
}

