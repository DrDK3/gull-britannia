import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAR_TRIM, carParts, type CarType } from './carShape';
import { ACT, LOOKS, gaitRate, optionOf, peopleMesh, peopleTime, setMotion, statureScale } from './people';
import { createRng } from '../sim/math/rng';
// Gull Britannia: the street of 1967 (src/render/period/).
import { Fleet } from './period/fleet';
import { furnitureGeometry, HEADLINES, placardSheet, placardTexture } from './period/furniture';
import { mergeParts, paintMaterial } from './period/geom';
import { clearOfBuildings, clearOfMissions, FERRY_QUEUES, ferryQueue, parkedMix, planStreet, type Placement, type StreetPlan } from './period/street';
import { VEHICLE, VEHICLES, vehicleParts, type VehicleId } from './period/vehicles';

/**
 * Street life: the roads and footways (OSM via Overture, public/geo/roads.json) drawn on the ground, cars
 * driving on them (on the left) and parked in the town streets, and people walking the footways and
 * pavements and standing on the quays and pontoons. The roads are data (S); their widths, and all the cars
 * and people (numbers, colours, speeds, where they go), are illustrative (E).
 */

/** roads.json: class code (manifest `roads.classes`), polyline [e, n][] (local metres), name. */
export interface RoadsData {
  roads: { c: string; l: [number, number][]; n?: string }[];
}

/** Carriageway or path width by class (m, E). */
export const ROAD_WIDTH: Record<string, number> = { p: 6.5, s: 6, t: 5.5, u: 4.5, r: 4.5, l: 4, v: 3, w: 4, f: 1.8, x: 1.5 };
/** Classes cars drive on, with a town speed for each (m/s, E: 30 mph on the A379, 20 mph in the streets). */
export const CAR_SPEED: Record<string, number> = { p: 12, s: 10, t: 9, u: 8, r: 7, l: 4.5 };
/** Classes people walk on: footways, pedestrian streets and steps; and the pavements of town streets. */
const WALK = new Set(['f', 'w', 'x']);
const PAVEMENT = new Set(['r', 'l', 't', 's', 'p']);
/** The two towns, where most cars park and people walk (local metres, E). */
export const TOWNS = [
  { name: 'Dartmouth', eMin: -720, eMax: -180, nMin: -40, nMax: 1000 },
  { name: 'Kingswear', eMin: -60, eMax: 420, nMin: -220, nMax: 420 },
] as const;
const inTown = (e: number, n: number) => TOWNS.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax);

// Gull Britannia: the cars of 1967 by their share of the street (docs/1967/wheels.md §3), each in its period paints
// (src/render/period/vehicles.ts); the townspeople by look: men in jackets, women, shirtsleeves and children, uniforms.
const CAR_MIX = VEHICLES.filter((v) => v.kind === 'car').map((v) => ({ id: v.id, weight: v.weight }));
const LOOK_SHARE = [0.34, 0.38, 0.22, 0.06];

function pick<T extends string>(rng: { next(): number }, items: readonly { id: T; weight: number }[]): T {
  const total = items.reduce((a, b) => a + b.weight, 0);
  let r = rng.next() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it.id;
  }
  return items[items.length - 1]!.id;
}
const pickOf = (rng: { next(): number }, list: readonly number[]) => list[Math.floor(rng.next() * list.length)]!;
const pickLook = (rng: { next(): number }) => Number(pick(rng, LOOK_SHARE.map((w, i) => ({ id: String(i), weight: w }))));
const paintFor = (rng: { next(): number }, id: VehicleId) => pickOf(rng, VEHICLE[id].paints);

interface Seg {
  c: string;
  pts: [number, number][];
  /** Cumulative length at each point. */
  cum: number[];
  len: number;
  /** Node keys at the two ends (for the road graph). */
  a: string;
  b: string;
}

function makeSeg(c: string, l: [number, number][]): Seg {
  const cum = [0];
  for (let i = 1; i < l.length; i++) cum.push(cum[i - 1]! + Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]));
  const key = (p: [number, number]) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  return { c, pts: l, cum, len: cum[cum.length - 1]!, a: key(l[0]!), b: key(l[l.length - 1]!) };
}

/** Point and unit direction at distance s along a segment. */
export function along(seg: Seg, s: number): { e: number; n: number; de: number; dn: number } {
  const x = Math.max(0, Math.min(seg.len, s));
  let i = 1;
  while (i < seg.cum.length - 1 && seg.cum[i]! < x) i++;
  const p0 = seg.pts[i - 1]!;
  const p1 = seg.pts[i]!;
  const l = seg.cum[i]! - seg.cum[i - 1]! || 1;
  const f = (x - seg.cum[i - 1]!) / l;
  return { e: p0[0] + (p1[0] - p0[0]) * f, n: p0[1] + (p1[1] - p0[1]) * f, de: (p1[0] - p0[0]) / l, dn: (p1[1] - p0[1]) / l };
}

// ------------------------------------------------------------------ models

function merge(parts: { geo: THREE.BufferGeometry; colour: number }[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  for (const { geo, colour } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.computeVertexNormals();
    const c = new THREE.Color().setHex(colour, THREE.SRGBColorSpace);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const box = (w: number, h: number, l: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, l).translate(x, y, z);

/**
 * A car, bow to -z (src/render/carShape.ts: a hatchback unless asked for another kind); the body takes the instance
 * colour, the glass, tyres, bumpers and lights keep their own.
 */
export function carGeometry(type: CarType = 0): THREE.BufferGeometry {
  return merge(carParts(type, true).map((p) => ({ geo: p.geo, colour: p.role === 'body' ? 0xffffff : CAR_TRIM[p.role] })));
}

// ------------------------------------------------------------------ cars and people

interface Mover {
  seg: number;
  dir: 1 | -1;
  s: number;
  v: number;
  /** Sideways offset from the centreline, metres to the left of travel. */
  side: number;
  phase: number;
  /** Stature (of 1.68 m), for walkers. */
  scale?: number;
}

export interface StreetLifeOptions {
  roads: RoadsData;
  groundAt: (e: number, n: number) => number;
  /** The road surface at (e, n) (carriageway or pavement top), where there is a road: cars and walkers stand on it. */
  surfaceAt?: (e: number, n: number) => number | undefined;
  // Gull Britannia: '1967' — fewer cars, in period colours.
  era?: '1967';
  /** Places people stand: quays (fixed, at their deck) and pontoons (floating). */
  standing?: { e: number; n: number; floating: boolean; deck: number }[];
  /** Ferry landings: where a queue forms (e, n, m) and the way to the boat (unit de, dn). */
  queues?: { e: number; n: number; de: number; dn: number }[];
  detail?: 'high' | 'low';
  seed?: number;
  /** Places nobody walks (a building's inside, the river side of a sea wall): walking routes stop at them. */
  keepOut?: (e: number, n: number) => boolean;
  // handoff: (surfaces) the buildings' outlines, so that no parked vehicle stands in a house (src/render/period/street.ts).
  /** Building outlines (e, n): a parked vehicle that overlaps one is slid along its kerb clear of it, or left out. */
  buildings?: readonly (readonly (readonly [number, number])[])[];
}

const pathLength = (pts: readonly [number, number][]) => {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return len;
};

/**
 * A walking route split where it (or a walker on either side of it, `side` m off the line) enters a keep-out:
 * the pieces that stay clear, each long enough to walk (3 m).
 */
export function splitWalkable(pts: readonly [number, number][], keepOut: (e: number, n: number) => boolean, side: number, step = 0.5): [number, number][][] {
  const out: [number, number][][] = [];
  let run: [number, number][] = [];
  const close = () => {
    let len = 0;
    for (let i = 1; i < run.length; i++) len += Math.hypot(run[i]![0] - run[i - 1]![0], run[i]![1] - run[i - 1]![1]);
    if (run.length >= 2 && len > 3) out.push(run);
    run = [];
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const [ae, an] = pts[i]!;
    const [be, bn] = pts[i + 1]!;
    const len = Math.hypot(be - ae, bn - an);
    if (len < 1e-6) continue;
    const ue = (be - ae) / len;
    const un = (bn - an) / len;
    const k = Math.max(1, Math.ceil(len / step));
    for (let q = i === 0 ? 0 : 1; q <= k; q++) {
      const e = ae + ue * len * (q / k);
      const n = an + un * len * (q / k);
      const blocked = keepOut(e, n) || keepOut(e - un * side, n + ue * side) || keepOut(e + un * side, n - ue * side);
      if (blocked) close();
      else run.push([e, n]);
    }
  }
  close();
  return out;
}

/** Moving and parked vehicles, street furniture and people. Seeded, so a screenshot is the same each time. */
export class StreetLife {
  readonly fixed = new THREE.Group();
  readonly floating = new THREE.Group();
  private readonly segs: Seg[];
  private drive: number[];
  private readonly walk: number[];
  private readonly byNode = new Map<string, number[]>();
  private readonly cars: Mover[] = [];
  private readonly walkers: Mover[] = [];
  // Gull Britannia: every vehicle, moving or parked, in one batch (src/render/period/fleet.ts); the first
  // `cars.length` instances move.
  private readonly fleet: Fleet;
  private readonly parkedCount: number;
  private readonly walkerMesh: THREE.InstancedMesh;
  private readonly walkerMeshes: THREE.InstancedMesh[];
  private readonly walkerSlot: [number, number][] = [];
  private readonly sv = new THREE.Vector3(1, 1, 1);
  private counts0: { activities: Record<string, number>; furniture: number; buses: number } = { activities: {}, furniture: 0, buses: 0 };
  private readonly standMeshes: THREE.InstancedMesh[] = [];
  private readonly rng;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly sc = new THREE.Vector3(1, 1, 1);
  private lastTime?: number;
  private daylight = 1;
  private readonly lastLod = new THREE.Vector3(Infinity, 0, 0);
  /** The fixed street as planned (src/render/period/street.ts), for tests and the studio. */
  readonly plan: StreetPlan;
  /** Parked vehicles that stood in a building: slid clear along the kerb, or left out (handoff: (surfaces)). */
  readonly vehiclesFitted = { moved: 0, dropped: 0, onBends: 0 };
  /** Road segments the moving traffic keeps off, their lane running through a building (handoff: (surfaces)). */
  readonly roadsClosed: number = 0;

  constructor(private readonly o: StreetLifeOptions) {
    this.rng = createRng(o.seed ?? 4242);
    const low = o.detail === 'low';
    this.segs = o.roads.roads.filter((r) => r.l.length >= 2).map((r) => makeSeg(r.c, r.l)).filter((s) => s.len > 3);
    this.drive = [];
    this.walk = [];
    this.segs.forEach((s, i) => {
      if (CAR_SPEED[s.c] !== undefined) {
        this.drive.push(i);
        for (const k of [s.a, s.b]) {
          const list = this.byNode.get(k) ?? [];
          list.push(i);
          this.byNode.set(k, list);
        }
      }
      if (WALK.has(s.c) || (PAVEMENT.has(s.c) && inTown(s.pts[0]![0], s.pts[0]![1]))) this.walk.push(i);
    });
    // Moving traffic keeps off the ferry approaches, where the waiting cars stand in its lane.
    const waiting = FERRY_QUEUES.flatMap((q) => ferryQueue(q));
    const queued = (i: number) => {
      const s = this.segs[i]!;
      for (let x = 0; x <= s.len; x += 2) {
        const p = along(s, x);
        if (waiting.some((c) => Math.hypot(c.e - p.e, c.n - p.n) < 3)) return true;
      }
      return false;
    };
    const offQueue = new Set(this.drive.filter(queued));
    if (offQueue.size) {
      this.drive = this.drive.filter((i) => !offQueue.has(i));
      for (const [k, list] of this.byNode) this.byNode.set(k, list.filter((i) => !offQueue.has(i)));
    }
    // handoff: (surfaces) moving traffic keeps off roads whose lane runs through a building (the map's road under a
    // house's eaves near St Saviour's: a van drove through its roof). The parked rule below still uses every road.
    const driveAll = [...this.drive];
    if (o.buildings) {
      // Its middle, not the whole footprint: in the old town's lanes a vehicle passes close under the houses.
      const clear = clearOfBuildings(o.buildings, [1.9, 0.75]);
      const blocked = (i: number) => {
        const s = this.segs[i]!;
        const side = Math.min(1.6, ROAD_WIDTH[s.c]! / 4);
        let hit = 0;
        let all = 0;
        for (let x = 0; x <= s.len; x += 2, all++) {
          const p = along(s, Math.min(x, s.len));
          if ([1, -1].some((d) => !clear(p.e - p.dn * d * side, p.n + p.de * d * side, Math.atan2(p.de * d, p.dn * d)))) hit++;
        }
        // A lane that runs into the houses for a good part of its length (a long street that grazes one corner stays open).
        return hit >= 3 || hit / all > 0.3;
      };
      const tight = new Set(this.drive.filter(blocked));
      this.roadsClosed = tight.size;
      if (tight.size) {
        this.drive = this.drive.filter((i) => !tight.has(i));
        for (const [k, list] of this.byNode) this.byNode.set(k, list.filter((i) => !tight.has(i)));
      }
    }
    // Walking routes that enter a keep-out are walked only up to it (the walkers turn round there).
    if (o.keepOut) {
      const keepOut = o.keepOut;
      const walk = [...this.walk];
      this.walk.length = 0;
      for (const i of walk) {
        const s = this.segs[i]!;
        const side = PAVEMENT.has(s.c) ? ROAD_WIDTH[s.c]! / 2 + 0.7 : 0.3;
        const pieces = splitWalkable(s.pts, keepOut, side);
        const whole = pieces.length === 1 && Math.abs(pathLength(pieces[0]!) - s.len) < 0.6;
        if (whole) {
          this.walk.push(i);
          continue;
        }
        for (const piece of pieces) {
          this.segs.push(makeSeg(s.c, piece));
          this.walk.push(this.segs.length - 1);
        }
      }
    }
    const stand = (e: number, n: number) => this.heightAt(e, n);
    // Gull Britannia: the street of June 1967 (docs/1967/wheels.md). Sparse traffic in the period mix: mostly cars,
    // some vans, a lorry, a milk float and a bus; parked cars along the town streets and nose to the river on the
    // Embankments; the bus park; kiosks, lamps, signs and poles.
    const carWeight = (i: number) => {
      const s = this.segs[i]!;
      const town = inTown(s.pts[0]![0], s.pts[0]![1]) ? 3 : 1;
      return s.len * town * (s.c === 'p' ? 3 : s.c === 's' || s.c === 't' ? 2 : 1);
    };
    const nCars = low ? 22 : 58;
    const moving: { id: VehicleId; weight: number }[] = [...CAR_MIX, { id: 'minorvan', weight: 4 }, { id: 'bedford', weight: 4 }, { id: 'thames', weight: 3 }, { id: 'flatbed', weight: 2 }, { id: 'coal', weight: 1 }, { id: 'float', weight: 1 }];
    const movingIds: VehicleId[] = [];
    for (let k = 0; k < nCars; k++) movingIds.push(k === 0 ? 'single' : k === 1 && !low ? 'decker' : pick(this.rng, moving));
    for (let k = 0; k < nCars; k++) {
      // The buses keep to the main roads.
      const bus = movingIds[k] === 'single' || movingIds[k] === 'decker';
      const pool = bus ? this.drive.filter((i) => ['p', 's', 't'].includes(this.segs[i]!.c)) : this.drive;
      const seg = this.pick(pool.length ? pool : this.drive, carWeight);
      const s = this.segs[seg]!;
      this.cars.push({ seg, dir: this.rng.next() < 0.5 ? 1 : -1, s: this.rng.next() * s.len, v: CAR_SPEED[s.c]! * (0.8 + 0.3 * this.rng.next()) * (bus ? 0.7 : 1), side: Math.min(1.6, ROAD_WIDTH[s.c]! / 4), phase: 0 });
    }
    // Parked along the town streets on the left kerb, about one space in two taken; then the planned street.
    const kerb: { e: number; n: number; yaw: number; bend?: boolean }[] = [];
    for (const i of driveAll) {
      const s = this.segs[i]!;
      if (!(s.c === 'r' || s.c === 'l' || s.c === 'u') || !inTown(s.pts[0]![0], s.pts[0]![1])) continue;
      for (let x = 4; x < s.len - 4; x += 5.5) {
        if (this.rng.next() < 0.5) continue;
        const p = along(s, x);
        const side = ROAD_WIDTH[s.c]! / 2 - 0.85;
        const e = p.e - p.dn * side;
        const n = p.n + p.de * side;
        if (!clearOfMissions(e, n, 2)) continue;
        // handoff: (surfaces) marked where the road bends by more than 30 degrees within 5 m (left out below, after the
        // seeded draws): parked on a bend, a car stood across the corner, under the houses on its outside.
        const a = along(s, Math.max(0, x - 5));
        const b = along(s, Math.min(s.len, x + 5));
        const bend = a.de * b.de + a.dn * b.dn < Math.cos(Math.PI / 6);
        kerb.push({ e, n, yaw: Math.atan2(p.de, p.dn), bend });
      }
    }
    const maxKerb = low ? 60 : 170;
    while (kerb.length > maxKerb) kerb.splice(Math.floor(this.rng.next() * kerb.length), 1);
    this.plan = planStreet(o.roads.roads, (e, n) => Math.max(o.groundAt(e, n), o.surfaceAt?.(e, n) ?? -Infinity), this.rng, CAR_MIX, low);
    const mix = parkedMix(CAR_MIX);
    const planned: Placement<VehicleId>[] = [...kerb.map((k) => ({ id: pick(this.rng, mix), ...k })), ...this.plan.parked];
    // handoff: (surfaces) a vehicle that overlaps a building is slid along its kerb up to 3 m clear of it, or left
    // out. The paints are drawn for every planned vehicle first, so the seeded stream after this is unchanged.
    const moving0 = movingIds.map((id) => paintFor(this.rng, id));
    const paints = planned.map((p) => p.paint ?? paintFor(this.rng, p.id));
    const clear = o.buildings ? clearOfBuildings(o.buildings) : undefined;
    const parked: (Placement<VehicleId> & { paint: number })[] = [];
    planned.forEach((p, k) => {
      if ((p as { bend?: boolean }).bend) return void this.vehiclesFitted.onBends++;
      if (!clear || clear(p.e, p.n, p.yaw)) return void parked.push({ ...p, paint: paints[k]! });
      for (const d of [1, -1, 2, -2, 3, -3]) {
        const e = p.e + Math.sin(p.yaw) * d;
        const n = p.n + Math.cos(p.yaw) * d;
        if (clear(e, n, p.yaw) && !parked.some((q) => Math.hypot(q.e - e, q.n - n) < 4.6)) {
          this.vehiclesFitted.moved++;
          return void parked.push({ ...p, e, n, paint: paints[k]! });
        }
      }
      this.vehiclesFitted.dropped++;
    });
    this.parkedCount = parked.length;
    const ids = [...new Set<VehicleId>([...movingIds, ...parked.map((p) => p.id)])];
    this.fleet = new Fleet(ids, movingIds.length + parked.length, low);
    this.fleet.mesh.name = 'cars';
    movingIds.forEach((id, k) => this.fleet.add(id, moving0[k]!));
    for (const p of parked) {
      const i = this.fleet.add(p.id, p.paint);
      this.q.setFromEuler(new THREE.Euler(0, -p.yaw, p.lean ?? 0, 'YXZ'));
      this.m.compose(this.v.set(p.e, stand(p.e, p.n) + 0.02, -p.n), this.q, this.sc);
      this.fleet.set(i, this.m);
    }
    // The buses on the bus park and at the stop: solid, so baked into the collision world (a roof to land on).
    if (this.plan.buses.length) {
      const geos = this.plan.buses.map((b) => {
        const body = VEHICLE[b.id].paints[0]!;
        const g = mergeParts(vehicleParts(b.id, low).map((p) => (p.role === 'body' ? { ...p, colour: body } : p)));
        this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -b.yaw);
        return g.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(b.e, stand(b.e, b.n) + 0.02, -b.n), this.q, this.sc));
      });
      const buses = new THREE.Mesh(mergeGeometries(geos)!, paintMaterial());
      buses.name = 'parked-buses';
      buses.castShadow = !low;
      buses.receiveShadow = true;
      this.fixed.add(buses);
    }
    // The furniture, merged (one draw); the placards' bills (one more, textured); the telegraph wires (lines).
    const furn = this.plan.furniture.map((f) => {
      this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -f.yaw);
      return furnitureGeometry(f.id, low).clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(f.e, stand(f.e, f.n), -f.n), this.q, this.sc));
    });
    if (furn.length) {
      const mesh = new THREE.Mesh(mergeGeometries(furn)!, paintMaterial({ roughness: 0.6, metalness: 0.1 }));
      mesh.name = 'street-furniture';
      mesh.castShadow = !low;
      mesh.receiveShadow = true;
      this.fixed.add(mesh);
    }
    const tex = placardTexture();
    const bills = this.plan.furniture.filter((f) => f.id === 'placard');
    if (tex && bills.length) {
      const geos = bills.map((f, i) => {
        this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -f.yaw);
        return placardSheet(i % HEADLINES.length).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(f.e, stand(f.e, f.n), -f.n), this.q, this.sc));
      });
      const mesh = new THREE.Mesh(mergeGeometries(geos)!, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
      mesh.name = 'placards';
      mesh.receiveShadow = true;
      this.fixed.add(mesh);
    }
    if (this.plan.wires.length) {
      const pos: number[] = [];
      for (const w of this.plan.wires) for (let i = 1; i < w.length; i++) pos.push(w[i - 1]![0], w[i - 1]![2], -w[i - 1]![1], w[i]![0], w[i]![2], -w[i]![1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x3c3c3c, transparent: true, opacity: 0.75 }));
      lines.name = 'wires';
      this.fixed.add(lines);
    }
    this.counts0.furniture = this.plan.furniture.length;
    this.counts0.buses = this.plan.buses.length;
    // Walkers on the footways and the town pavements, in the four looks of 1967 (src/render/people.ts LOOKS): men in
    // jackets, women in knee-length skirts, younger people and children in shirtsleeves and jumpers, now and then a
    // uniform. Heights 1.55-1.80 m (children smaller), striding at their own pace (the shader animates the gait).
    const nWalk = low ? 120 : 320;
    const walkWeight = (i: number) => this.segs[i]!.len * (inTown(this.segs[i]!.pts[0]![0], this.segs[i]!.pts[0]![1]) ? 6 : 1);
    const looks = LOOKS.length;
    const lookOf: number[] = [];
    const seedOf: number[] = [];
    for (let k = 0; k < nWalk && this.walk.length; k++) {
      const seg = this.pick(this.walk, walkWeight);
      const s = this.segs[seg]!;
      const pave = PAVEMENT.has(s.c) ? ROAD_WIDTH[s.c]! / 2 + 0.7 : 0.3;
      const look = pickLook(this.rng);
      const seed = this.rng.next();
      const child = look === 2 && optionOf(seed) === 3;
      this.walkers.push({ seg, dir: this.rng.next() < 0.5 ? 1 : -1, s: this.rng.next() * s.len, v: 1.1 + 0.5 * this.rng.next(), side: (this.rng.next() < 0.5 ? 1 : -1) * pave, phase: this.rng.next() * 6.28, scale: statureScale(this.rng.next()) * (child ? 0.72 : 1) });
      lookOf.push(look);
      seedOf.push(seed);
    }
    const perLook = Array.from({ length: looks }, (_, v) => lookOf.filter((l) => l === v).length);
    this.walkerMeshes = Array.from({ length: looks }, (_, v) => peopleMesh(perLook[v]!, v, 'walkers'));
    const used = new Array<number>(looks).fill(0);
    this.walkers.forEach((w, i) => {
      const look = lookOf[i]!;
      const mesh = this.walkerMeshes[look]!;
      const j = used[look]!++;
      this.walkerSlot.push([look, j]);
      mesh.setColorAt(j, new THREE.Color(pickOf(this.rng, LOOKS[look]!.clothes)));
      setMotion(mesh, j, w.phase, gaitRate(w.v, w.scale), ACT.walk, seedOf[i]!);
    });
    this.walkerMesh = this.walkerMeshes[0]!;
    // People standing about on the quays (with the land) and the pontoons (floating with the tide), doing
    // things: chatting in twos and threes, watching the river from the rail, sitting on benches facing it,
    // or just standing; and queues at the ferry landings.
    const placed = placePeople(o, this.rng);
    for (const floating of [false, true]) {
      const list = placed.people.filter((x) => x.floating === floating);
      if (!list.length) continue;
      const lk = list.map(() => pickLook(this.rng));
      const meshes = Array.from({ length: looks }, (_, v) => peopleMesh(lk.filter((l) => l === v).length, v + looks, floating ? 'people-on-pontoons' : 'people-on-quays'));
      const usedS = new Array<number>(looks).fill(0);
      list.forEach((x, i) => {
        const look = lk[i]!;
        const mesh = meshes[look]!;
        const j = usedS[look]!++;
        const seed = this.rng.next();
        const sc = x.scale * (look === 2 && optionOf(seed) === 3 ? 0.72 : 1);
        this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -x.facing);
        mesh.setMatrixAt(j, new THREE.Matrix4().compose(new THREE.Vector3(x.e, x.y, -x.n), this.q.clone(), new THREE.Vector3(sc, sc, sc)));
        mesh.setColorAt(j, new THREE.Color(pickOf(this.rng, LOOKS[look]!.clothes)));
        setMotion(mesh, j, 0, 0, x.act, seed);
      });
      for (const m of meshes) {
        if (!m.count) continue;
        (floating ? this.floating : this.fixed).add(m);
        this.standMeshes.push(m);
      }
    }
    if (placed.benches.length) {
      const bench = new THREE.InstancedMesh(benchGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), placed.benches.length);
      bench.name = 'benches';
      placed.benches.forEach((b, i) => {
        this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -b.facing);
        bench.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(b.e, b.y, -b.n), this.q.clone(), this.sc));
      });
      bench.receiveShadow = true;
      this.fixed.add(bench);
    }
    this.counts0.activities = placed.activities;
    this.fleet.mesh.castShadow = !low;
    this.fleet.mesh.receiveShadow = true;
    this.fleet.mesh.frustumCulled = false;
    this.fixed.add(this.fleet.mesh);
    for (const mesh of this.walkerMeshes) {
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      if (mesh.count) this.fixed.add(mesh);
    }
  }

  private pick(list: number[], weight: (i: number) => number): number {
    let total = 0;
    for (const i of list) total += weight(i);
    let r = this.rng.next() * total;
    for (const i of list) {
      r -= weight(i);
      if (r <= 0) return i;
    }
    return list[list.length - 1]!;
  }

  /** 0 at night … 1 by day: fewer cars and people after dark. */
  setDaylight(day: number): void {
    this.daylight = day;
  }

  /** Move the cars and walkers on by the frame's time (s); far ones are not drawn, near ones in detail. */
  update(time: number, camera: THREE.Camera): void {
    const dt = this.lastTime === undefined ? 0 : Math.max(0, Math.min(0.25, time - this.lastTime));
    this.lastTime = time;
    const cam = camera.position;
    const activeCars = Math.round(this.cars.length * (0.25 + 0.75 * this.daylight));
    this.cars.forEach((c, i) => {
      this.advance(c, dt, true);
      const at = this.at(c);
      if (i >= activeCars || at.far(cam, 1500)) {
        this.fleet.hide(i);
        return;
      }
      this.q.setFromAxisAngle(this.v.set(0, 1, 0), -Math.atan2(at.de, at.dn));
      this.m.compose(this.v.set(at.e, this.heightAt(at.e, at.n) + 0.02, -at.n), this.q, this.sv.set(1, 1, 1));
      this.fleet.set(i, this.m);
    });
    this.fleet.lod(cam, 0, this.cars.length);
    // The parked ones: their detail only when the camera has moved a few metres.
    if (this.lastLod.distanceToSquared(cam) > 16) {
      this.lastLod.copy(cam);
      this.fleet.lod(cam, this.cars.length, this.fleet.count);
    }
    const activeWalk = Math.round(this.walkers.length * (0.15 + 0.85 * this.daylight));
    this.walkers.forEach((w, i) => {
      this.advance(w, dt, false);
      const [look, j] = this.walkerSlot[i]!;
      this.place(this.walkerMeshes[look]!, j, w, 0, i < activeWalk, cam, 450, w.scale);
    });
    for (const m of this.walkerMeshes) m.instanceMatrix.needsUpdate = true;
    peopleTime.value = time;
  }

  /** Where a mover is: its point, kept to the left of travel, and its heading. */
  private at(x: Mover): { e: number; n: number; de: number; dn: number; far: (cam: THREE.Vector3, range: number) => boolean } {
    const seg = this.segs[x.seg]!;
    const p = along(seg, x.s);
    const de = p.de * x.dir;
    const dn = p.dn * x.dir;
    const e = p.e - dn * x.side;
    const n = p.n + de * x.side;
    return { e, n, de, dn, far: (cam, range) => (e - cam.x) ** 2 + (-n - cam.z) ** 2 > range * range };
  }

  /** On along the segment; at its end, on to a connected road (cars) or back the way they came (walkers). */
  private advance(x: Mover, dt: number, car: boolean): void {
    x.s += x.dir * x.v * dt;
    const seg = this.segs[x.seg]!;
    if (x.s >= 0 && x.s <= seg.len) return;
    const end = x.s > seg.len ? seg.b : seg.a;
    const over = x.s > seg.len ? x.s - seg.len : -x.s;
    const next = car ? (this.byNode.get(end) ?? []).filter((j) => j !== x.seg) : [];
    if (!next.length) {
      // A dead end or a path's end: turn round.
      x.dir = x.dir === 1 ? -1 : 1;
      x.s = x.s > seg.len ? seg.len - over : over;
      return;
    }
    const j = next[Math.floor(this.rng.next() * next.length)]!;
    const ns = this.segs[j]!;
    x.seg = j;
    if (ns.a === end) {
      x.dir = 1;
      x.s = Math.min(over, ns.len);
    } else {
      x.dir = -1;
      x.s = Math.max(0, ns.len - over);
    }
    x.v = CAR_SPEED[ns.c]! * (0.8 + 0.3 * this.rng.next());
    x.side = Math.min(1.6, ROAD_WIDTH[ns.c]! / 4);
  }

  private place(mesh: THREE.InstancedMesh, i: number, x: Mover, lift: number, active: boolean, cam: THREE.Vector3, range: number, scale = 1): void {
    const seg = this.segs[x.seg]!;
    const p = along(seg, x.s);
    const de = p.de * x.dir;
    const dn = p.dn * x.dir;
    // Keep left: the left of travel is (-dn, de).
    const e = p.e - dn * x.side;
    const n = p.n + de * x.side;
    const far = (e - cam.x) ** 2 + (-n - cam.z) ** 2 > range * range;
    if (!active || far) {
      this.m.makeScale(0, 0, 0);
      mesh.setMatrixAt(i, this.m);
      return;
    }
    // The models face -z: a turn of -atan2(de, dn) about y points them along (de, dn).
    this.q.setFromAxisAngle(this.v.set(0, 1, 0), -Math.atan2(de, dn));
    this.m.compose(this.v.set(e, this.heightAt(e, n) + lift, -n), this.q, this.sv.set(scale, scale, scale));
    mesh.setMatrixAt(i, this.m);
  }

  /** Where a car or walker stands: the road's surface if there is one, else the ground. */
  private heightAt(e: number, n: number): number {
    return this.o.surfaceAt?.(e, n) ?? this.o.groundAt(e, n);
  }

  get counts(): { cars: number; parked: number; walkers: number; standing: number; activities: Record<string, number>; furniture: number; buses: number } {
    return { cars: this.cars.length, parked: this.parkedCount, walkers: this.walkers.length, standing: this.standMeshes.reduce((a, m) => a + m.count, 0), activities: this.counts0.activities, furniture: this.counts0.furniture, buses: this.counts0.buses };
  }
}

// ------------------------------------------------------------------ people about the quays

/** One person placed: where (m; y in its group's frame), which way they face (rad, compass), height, activity. */
interface Placed {
  e: number;
  n: number;
  y: number;
  floating: boolean;
  facing: number;
  scale: number;
  act: number;
}

/**
 * The compass direction from (e, n) towards the water (the lowest ground around it), for someone standing at
 * height `standY` (m ODN: a jetty's deck, or the ground), or undefined in the middle of a flat quay.
 */
function towardsWater(groundAt: (e: number, n: number) => number, e: number, n: number, standY = -Infinity): number | undefined {
  let best: number | undefined;
  let low = Infinity;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    let sum = 0;
    for (const d of [3, 6, 10]) sum += groundAt(e + Math.sin(a) * d, n + Math.cos(a) * d);
    if (sum < low) {
      low = sum;
      best = a;
    }
  }
  // Only where the water is clearly lower than here (an edge, or out on a jetty), not in the middle of a quay.
  return low / 3 < Math.max(groundAt(e, n), standY) - 1.5 ? best : undefined;
}

/**
 * What the people standing about do, from the standing spots and the ferry landings (seeded): chatting groups
 * of two or three facing each other, watchers at the edge facing the water (leaning on the rail on a quay),
 * sitters on benches facing the water (quays), others standing about; queues at the ferry landings facing the
 * boat. Illustrative (E).
 */
export function placePeople(o: Pick<StreetLifeOptions, 'standing' | 'queues' | 'groundAt'>, rng: { next(): number }): { people: Placed[]; benches: { e: number; n: number; y: number; facing: number }[]; activities: Record<string, number> } {
  const people: Placed[] = [];
  const benches: { e: number; n: number; y: number; facing: number }[] = [];
  const activities: Record<string, number> = { chatting: 0, watching: 0, sitting: 0, standing: 0, queueing: 0 };
  for (const p of o.standing ?? []) {
    const r = rng.next();
    const water = p.floating ? undefined : towardsWater(o.groundAt, p.e, p.n, p.deck);
    if (r < 0.32) {
      // A group of two or three, facing the middle.
      const k = rng.next() < 0.5 ? 2 : 3;
      const turn = rng.next() * Math.PI * 2;
      for (let i = 0; i < k; i++) {
        const a = turn + (i * 2 * Math.PI) / k;
        const rad = k === 2 ? 0.45 : 0.55;
        people.push({ e: p.e + Math.sin(a) * rad, n: p.n + Math.cos(a) * rad, y: p.deck, floating: p.floating, facing: a + Math.PI, scale: statureScale(rng.next()), act: ACT.chat });
        activities.chatting!++;
      }
    } else if (r < 0.62 && (water !== undefined || p.floating)) {
      const facing = water ?? rng.next() * Math.PI * 2;
      people.push({ e: p.e, n: p.n, y: p.deck, floating: p.floating, facing, scale: statureScale(rng.next()), act: p.floating ? ACT.idle : ACT.lean });
      activities.watching!++;
    } else if (r < 0.74 && !p.floating && water !== undefined) {
      // A bench facing the water, with one or two on it.
      benches.push({ e: p.e, n: p.n, y: p.deck, facing: water });
      const two = rng.next() < 0.5;
      for (const off of two ? [-0.35, 0.35] : [0]) {
        people.push({ e: p.e + Math.cos(water) * off, n: p.n - Math.sin(water) * off, y: p.deck, floating: false, facing: water, scale: statureScale(rng.next()), act: ACT.sit });
        activities.sitting!++;
      }
    } else {
      people.push({ e: p.e, n: p.n, y: p.deck, floating: p.floating, facing: rng.next() * Math.PI * 2, scale: statureScale(rng.next()), act: ACT.idle });
      activities.standing!++;
    }
  }
  for (const q of o.queues ?? []) {
    const k = 3 + Math.floor(rng.next() * 5);
    const facing = Math.atan2(q.de, q.dn);
    for (let i = 0; i < k; i++) {
      const e = q.e - q.de * (i * 0.8);
      const n = q.n - q.dn * (i * 0.8);
      const y = o.groundAt(e, n);
      // Only on dry land (not on the water beyond a slip's end).
      if (y < 0.8) continue;
      people.push({ e: e + (rng.next() - 0.5) * 0.2, n: n + (rng.next() - 0.5) * 0.2, y, floating: false, facing: facing + (rng.next() - 0.5) * 0.4, scale: statureScale(rng.next()), act: ACT.idle });
      activities.queueing!++;
    }
  }
  return { people, benches, activities };
}

/** A slatted bench (1.6 m) with a back, seat at 0.45 m, facing -z (the sitters' way). */
export function benchGeometry(): THREE.BufferGeometry {
  return merge([
    { geo: box(1.6, 0.05, 0.42, 0, 0.45, 0.02), colour: 0x8a6a48 },
    { geo: box(1.6, 0.36, 0.04, 0, 0.72, 0.24), colour: 0x8a6a48 },
    { geo: box(0.06, 0.45, 0.4, -0.7, 0.225, 0.03), colour: 0x2a2c2e },
    { geo: box(0.06, 0.45, 0.4, 0.7, 0.225, 0.03), colour: 0x2a2c2e },
  ]);
}
