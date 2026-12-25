/**
 * Gull Britannia (agent battery; the owner, 15 December 2026: "Install historically accurate Russian surface to air
 * missile batteries in strategic locations"; redrawn piece by piece by agent sams, O-102, 25 December: "please improve
 * graphic fidelity of SAM sights"; docs/1967/sam.md): the garrison's two missile batteries, drawn from their plan
 * (src/gull/game/battery.ts), the same figures the bake lists as their solids, so what is drawn is what the gull meets.
 *
 *   buildBatteries({ ground, low })  →  { group, stats }
 *
 * What each piece is drawn by: missile.ts, launcher.ts, radars.ts, vans.ts, ground.ts, with kit.ts under them all.
 *
 * One THREE.LOD a site, named `battery` (which the bake leaves out: the solids are the plan's, in collision.json's
 * `battery` list), in three levels:
 *
 *   near    to about 90 m beyond the wire (NEAR_M from the site's middle): everything. What stands (`battery-near`,
 *           which throws a shadow), the small work and the ground (`battery-fine`, no shadow), what turns
 *   middle  to FAR_M: every piece itself, without its small work (`battery-mid`)
 *   far     beyond it: the plan's boxes and strokes (`battery-far`)
 *
 * The near level is made after the title is up (src/render/later.ts): until it comes the middle one is drawn in its
 * place. The low preset's near level is a plainer make of the same pieces (`Fine` 1).
 *
 * Paint: garrison green on everything of steel, let down with mud at the foot; the missiles a pale grey with dark noses
 * and bands, each with an invented stock number; the banks turfed earth, the park's sandbags hessian. Everything matt
 * but glass, a ram's rod and the samovar.
 */
import * as THREE from 'three';
import {
  BATTERY_SITES,
  CABINS,
  P12_MAST,
  V750,
  launcherMissiles,
  pieceBase,
  revetmentArcs,
  revetmentFoot,
  REVET_SINK,
  sitePieces,
  transloaderMissile,
  type BatterySite,
  type CabinKind,
  type Piece,
} from '../../gull/game/battery';
import { jetMaterial } from '../../gull/view/jetsView';
import { later } from '../later';
import { GARRISON_GREEN } from '../period/vehicles';
import { BANK_FAR, EARTH, bags, bank, camp, track, trackFar, wire, type Lie } from './ground';
import { Body, V, ink, placed, plainWork, weather, type Fine, type V3 } from './kit';
import { buildLaunchers, launcherBase, stroke, type PracticeDrawn } from './launcher';
import { NOD_AT, aerials, flatFace, yagis, yoke } from './radars';
import { LAMP_AT, van } from './vans';

export type { PracticeDrawn } from './launcher';

export interface BatteryInput {
  ground: (e: number, n: number) => number;
  low?: boolean;
}

export interface BatteriesDrawn {
  group: THREE.Group;
  /** Triangles by level: `near` what throws a shadow, `fine` what does not; the middle; the far. */
  stats: Record<string, { near: number; fine: number; mid: number; far: number }>;
}

/** Where the middle level takes over from the near one (m from a site's middle): 90 m beyond its wire, or so. */
export const NEAR_M: Readonly<Record<BatterySite['id'], number>> = { s75: 165, s125: 125 };
/** Where the plain shapes take over (m from a site's middle). */
export const FAR_M = 520;

/** The early-warning radar's turn (rad/s): about six turns a minute (A). */
export const P12_TURN = (2 * Math.PI) / 10;

const GREEN = ink(GARRISON_GREEN);
const BAG_FAR = ink(0x938763);
const count3 = (o: THREE.Mesh) => (o.geometry.getAttribute('position')?.count ?? 0) / 3;

let shared: THREE.MeshStandardMaterial | undefined;
/** The batteries' one material: matt, with a gloss a vertex for glass and a ram's rod (src/gull/view/jetsView.ts). */
const material = (): THREE.MeshStandardMaterial => (shared ??= jetMaterial());

type Launcher = Extract<Piece, { kind: 'launcher' }>;
type Cabin = Extract<Piece, { kind: CabinKind }>;
interface Stood {
  p: Piece;
  x: number;
  y: number;
  z: number;
}

/** Everything of a site that stands still, at a fineness, a piece a step: into `k` (throws a shadow) and `d`. */
function* standing(s: BatterySite, at: readonly Stood[], lie: Lie, ground: BatteryInput['ground'], y0: number, fine: Fine, k: Body, d: Body): Generator<void> {
  const mud = fine ? weather(EARTH) : undefined;
  for (const { p, x, y, z } of at) {
    if (p.kind === 'revetment') (p.spec.stuff === 'earth' ? bank : bags)(k, p, x, z, ground, y0, fine);
    else {
      const m = placed(x, y, z, p.bearing);
      if (p.kind === 'launcher') k.put(launcherBase(p.spec, fine), m, mud);
      else {
        const [a, b] = [new Body(), new Body()];
        van(a, b, p.kind, p.id, fine);
        k.put(a, m, mud);
        d.put(b, m, mud);
      }
    }
    yield;
  }
  track(d, d, s, lie, fine);
  yield;
  camp(k, d, s, lie, fine);
  yield;
  wire(k, d, s, lie, fine);
}

/** The far level: the plan's boxes and strokes. */
function farOf(s: BatterySite, at: readonly Stood[], lie: Lie, ground: BatteryInput['ground'], y0: number): Body {
  const k = new Body();
  for (const { p, x, y, z } of at) {
    const o = new Body();
    if (p.kind === 'revetment') {
      const R = p.spec;
      const rgb = R.stuff === 'earth' ? BANK_FAR : BAG_FAR;
      const at2 = (b: number, r: number, h: number): V3 => V(x + Math.sin((b * Math.PI) / 180) * r, h, z - Math.cos((b * Math.PI) / 180) * r);
      for (const a of revetmentArcs(p)) {
        const f = revetmentFoot(p, a.bearing, a.arc, ground)! + REVET_SINK - y0;
        const [b0, b1] = [a.bearing - a.arc / 2, a.bearing + a.arc / 2];
        const sec = [[R.inner, -0.2], [R.crestIn, R.height], [R.crestOut, R.height], [R.outer, -0.2]] as const;
        const out = V(Math.sin((a.bearing * Math.PI) / 180), 0, -Math.cos((a.bearing * Math.PI) / 180));
        const n = [out.clone().negate().setY(0.35).normalize(), V(0, 1, 0), out.clone().setY(0.6).normalize()];
        for (let i = 0; i < 3; i++) k.flat([at2(b0, sec[i]![0], f + sec[i]![1]), at2(b1, sec[i]![0], f + sec[i]![1]), at2(b1, sec[i + 1]![0], f + sec[i + 1]![1]), at2(b0, sec[i + 1]![0], f + sec[i + 1]![1])], n[i]!, rgb);
      }
      continue;
    }
    if (p.kind === 'launcher') {
      const L = p.spec;
      o.box(-L.half, L.half, 0, L.turnH, -L.half, L.half, GREEN);
      const ms = launcherMissiles({ ...p, at: [0, 0], bearing: 0 }, 0);
      for (const m of p.practice ? ms.slice(1) : ms) stroke(o, V(m.tail.e, m.tail.h, -m.tail.n), V(m.nose.e, m.nose.h, -m.nose.n), L.missile.boosterD / 2, L.missile.bodyD / 2);
    } else {
      const C = CABINS[p.kind];
      o.box(-C.w / 2, C.w / 2, 0, C.h, -C.l / 2, C.l / 2, GREEN);
      if (p.kind === 'p12') o.rod(V(0, C.h, C.l / 2 - P12_MAST.back), V(0, P12_MAST.top, C.l / 2 - P12_MAST.back), P12_MAST.r * 1.5, GREEN, 4);
      if (p.kind === 'transloader') {
        const m = transloaderMissile({ ...p, at: [0, 0], bearing: 0 }, 0);
        stroke(o, V(0, m.tail.h, -m.tail.n), V(0, m.nose.h, -m.nose.n), V750.boosterD / 2, V750.bodyD / 2);
      }
    }
    k.put(o, placed(x, y, z, p.bearing));
  }
  trackFar(k, s, lie);
  return k;
}

/** A site's radar that turns always (the early-warning mast's head; the search radar's post): where, how built to look. */
function spinning(at: readonly Stood[]): { x: number; y: number; z: number; look: number; head: (fine: Fine) => Body } | undefined {
  for (const { p, x, y, z } of at) {
    if (p.kind !== 'p12' && p.kind !== 'p15') continue;
    const m = placed(x, y, z, p.bearing);
    const o = p.kind === 'p12' ? V(0, P12_MAST.top, CABINS.p12.l / 2 - P12_MAST.back) : V(0, CABINS.p15.h, 0.6);
    o.applyMatrix4(m);
    return { x: o.x, y: o.y, z: o.z, look: p.bearing + (p.kind === 'p12' ? 20 : -30), head: p.kind === 'p12' ? yagis : flatFace };
  }
  return undefined;
}

/** One site drawn: its LOD (near, middle and far) and its triangles. */
function buildSite(s: BatterySite, input: BatteryInput): { lod: THREE.LOD; stats: BatteriesDrawn['stats'][string] } {
  const ground = input.ground;
  const fine: Fine = input.low ? 1 : 2;
  const [cx, cz] = [s.centre[0], -s.centre[1]];
  const y0 = ground(s.centre[0], s.centre[1]);
  const lie: Lie = (x, z) => ground(cx + x, -(cz + z)) - y0;
  const at: Stood[] = sitePieces(s).map((p) => ({ p, x: p.at[0] - cx, y: pieceBase(p, ground) - y0, z: -p.at[1] - cz }));
  const mat = material();
  const mesh = (name: string, k: Body, shadow: boolean): THREE.Mesh => {
    const m = new THREE.Mesh(k.geometry(), mat);
    m.name = name;
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  };
  const lod = new THREE.LOD();
  lod.name = 'battery';
  lod.position.set(cx, y0, cz);
  const near = new THREE.Group();
  const mid = new THREE.Group();
  const far = new THREE.Group();
  near.name = 'battery-near-level';
  mid.name = 'battery-mid-level';
  far.name = 'battery-far-level';

  // What stands: the middle level's now, and the near level's in its place until it is made.
  const plain = new Body();
  for (const _ of standing(s, at, lie, ground, y0, 0, plain, plain)) void _;
  const midMesh = mesh('battery-mid', plain, true);
  const nearMesh = new THREE.Mesh(midMesh.geometry, mat);
  nearMesh.name = 'battery-near';
  nearMesh.castShadow = nearMesh.receiveShadow = true;
  const fineMesh = mesh('battery-fine', new Body(), false);
  fineMesh.visible = false;
  mid.add(midMesh);
  near.add(nearMesh, fineMesh);

  // The radar that turns by the clock (updateBatteries), its rest bearing in its geometry.
  const spin = spinning(at);
  const turned = (k: Body, bearing: number): THREE.BufferGeometry => k.geometry().rotateY((-bearing * Math.PI) / 180);
  const spins: THREE.Mesh[] = [];
  if (spin) for (const [level, name] of [[near, 'battery-spin'], [mid, 'battery-spin-mid']] as const) {
    const m = new THREE.Mesh(spins[0]?.geometry ?? turned(spin.head(0), spin.look), mat);
    m.name = name;
    m.receiveShadow = true;
    m.position.set(spin.x, spin.y, spin.z);
    m.userData.spin = true;
    level.add(m);
    spins.push(m);
  }

  // (launchers) The guidance radar's aerials, laid by the game (`aim`): turned about the turntable, nodded about the
  // hub; the fork they hang in turns and does not nod.
  const radar = at.find((o) => o.p.kind === 'snr75' || o.p.kind === 'snr125')!;
  const kind = radar.p.kind as 'snr75' | 'snr125';
  const roof = radar.y + CABINS[kind].h;
  const nods: THREE.Mesh[] = [];
  const forks: THREE.Mesh[] = [];
  const both = aerials(kind, 0);
  both.put(yoke(kind, 0), new THREE.Matrix4());
  for (const [level, name] of [[near, 'battery-aerial'], [mid, 'battery-aerial-mid']] as const) {
    const m = new THREE.Mesh(nods[0]?.geometry ?? both.geometry(), mat);
    m.name = name;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    level.add(m);
    nods.push(m);
  }
  const fork = new THREE.Mesh(new Body().geometry(), mat);
  fork.name = 'battery-aerial-fork';
  fork.receiveShadow = true;
  fork.matrixAutoUpdate = false;
  fork.visible = false;
  near.add(fork);
  forks.push(fork);
  const [T, R] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const aim: PracticeDrawn['aim'] = (bearing, nod) => {
    for (const m of forks) m.matrix.makeTranslation(radar.x, roof, radar.z).multiply(R.makeRotationY(-bearing));
    for (const m of nods) m.matrix.makeTranslation(radar.x, roof, radar.z).multiply(R.makeRotationY(-bearing)).multiply(T.makeTranslation(0, NOD_AT, 0)).multiply(R.makeRotationX(nod)).multiply(T.makeTranslation(0, -NOD_AT, 0));
    for (const m of [...forks, ...nods]) m.matrixWorldNeedsUpdate = true;
  };
  aim(((radar.p as Cabin).bearing * Math.PI) / 180, 0);

  // (launchers; O-74) Every launcher's turning parts, instanced, laid at rest until the game lays them.
  const ls = at.filter((o): o is Stood & { p: Launcher } => o.p.kind === 'launcher');
  const built = buildLaunchers(ls.map((o) => o.p), ls.map((o) => V(o.x, o.y, o.z)), mat);
  near.add(built.root);
  mid.add(built.mid);
  const farMesh = mesh('battery-far', farOf(s, at, lie, ground, y0), false);
  far.add(farMesh, built.far);

  // The control cabin's lamp (scene): the view lights it.
  const cabin = at.find((o) => o.p.id.endsWith('-control'));
  const lamp = cabin ? LAMP_AT.clone().applyMatrix4(placed(cabin.x, cabin.y, cabin.z, (cabin.p as Cabin).bearing)).add(lod.position) : undefined;
  const drawn: PracticeDrawn = Object.assign(built, { site: s.id, aim, lamp });
  lod.addLevel(near, 0);
  lod.addLevel(mid, NEAR_M[s.id]);
  lod.addLevel(far, FAR_M);
  lod.userData.site = s.id;
  lod.userData.practice = drawn;

  const stats = { near: 0, fine: 0, mid: count3(midMesh) + built.midTris + count3(nods[1]!) + (spins[1] ? count3(spins[1]) : 0), far: count3(farMesh) + count3(built.far) };
  later(`battery ${s.id}`, function* () {
    const [k, d] = [new Body(), new Body()];
    plainWork(fine === 1);
    yield* standing(s, at, lie, ground, y0, fine, k, d);
    yield;
    const [kg, dg] = [k.geometry(), d.geometry()];
    yield;
    const head = spin && turned(spin.head(fine), spin.look);
    const hung = aerials(kind, fine).geometry();
    const stood = yoke(kind, fine).geometry();
    yield;
    yield* built.finer(fine);
    plainWork(false);
    // All of it at once, so that no frame has half of each.
    nearMesh.geometry = kg;
    fineMesh.geometry = dg;
    fineMesh.visible = fork.visible = true;
    if (head) spins[0]!.geometry = head;
    nods[0]!.geometry = hung;
    fork.geometry = stood;
    stats.near = count3(nearMesh) + built.tris + count3(nods[0]!) + count3(fork) + (spins[0] ? count3(spins[0]) : 0);
    stats.fine = count3(fineMesh);
  });
  return { lod, stats };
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

/** For the tests: each site's LOD, its levels' standing meshes (about the site's middle) and its triangles by level. */
export function batteryMeshes(input: BatteryInput): { site: BatterySite; lod: THREE.LOD; near: THREE.Mesh; fine: THREE.Mesh; mid: THREE.Mesh; far: THREE.Mesh; stats: BatteriesDrawn['stats'][string]; drawn: PracticeDrawn }[] {
  const b = buildBatteries(input);
  return BATTERY_SITES.map((site, i) => {
    const lod = b.group.children[i] as THREE.LOD;
    const m = (level: number, name: string) => lod.levels[level]!.object.getObjectByName(name) as THREE.Mesh;
    return { site, lod, near: m(0, 'battery-near'), fine: m(0, 'battery-fine'), mid: m(1, 'battery-mid'), far: m(2, 'battery-far'), stats: b.stats[site.id]!, drawn: lod.userData.practice as PracticeDrawn };
  });
}

/** For tools/sams/preview.ts: one piece by itself, on the ground at the origin. */
export function pieceForPreview(what: string, fine: Fine): THREE.Object3D {
  const [kind, id = ''] = what.split(':');
  const g = new THREE.Group();
  const [k, d] = [new Body(), new Body()];
  van(k, d, kind as CabinKind, `x-${id}`, fine);
  const o = new Body();
  o.put(k, new THREE.Matrix4(), weather(EARTH));
  o.put(d, new THREE.Matrix4(), weather(EARTH));
  g.add(new THREE.Mesh(o.geometry(), material()));
  const roof = (b: Body, x: number, y: number, z: number, turn = 0) => {
    const m = new THREE.Mesh(b.geometry(), material());
    m.position.set(x, y, z);
    m.rotation.y = turn;
    g.add(m);
  };
  if (kind === 'snr75' || kind === 'snr125') {
    roof(aerials(kind, fine), 0, CABINS[kind].h, 0);
    roof(yoke(kind, fine), 0, CABINS[kind].h, 0);
  }
  if (kind === 'p12') roof(yagis(fine), 0, P12_MAST.top, CABINS.p12.l / 2 - P12_MAST.back, 0.4);
  if (kind === 'p15') roof(flatFace(fine), 0, CABINS.p15.h, 0.6, 0.4);
  return g;
}
