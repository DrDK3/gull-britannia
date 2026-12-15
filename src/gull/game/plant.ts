/**
 * A yard's plant as plans: the jib crane (on a portal over rails, or on a truck), the guyed derrick and the sheerlegs
 * (the owner, 15 December 2026: "improve graphic fidelity of cranes etc."; docs/1967/noss.md). One set of figures for
 * each machine, from which both its solid parts (the bake's `plant` list, src/gull/view/heightCapture.ts sceneryLists)
 * and its drawing (src/render/plant/) are made, so that what is drawn is what the gull meets: the cruiser's way
 * (src/gull/game/cruiser.ts), not a measured shape.
 *
 * Solid: a portal's legs (posts) and its deck, a truck, a tower, the machinery house with its cab and counterweight,
 * a jib or a boom as a chain of short boxes from its foot pins to its head, the head itself (a gull can stand on it),
 * a derrick's mast (a post) and its cap, a winch house, a sheerlegs' three legs (chains) and its crosshead. Drawing
 * only (src/render/plant/): every rope and guy, the hook and its block, a lattice's bracing, handrails, ladders.
 *
 * DOM-free and three.js-free. Frame: metres east (e) and north (n) of the Yacht Club, heights m ODN; a bearing is a
 * compass bearing in degrees (0 north, clockwise).
 */
import type { SceneryList, SceneryThing, ShapeData } from './scenery';

export type Pt2 = readonly [number, number];

/** A jib crane: on a portal over its rails (`portal` > 0) or on a low truck, with or without a lattice tower. */
export interface JibCraneSpec {
  kind: 'jib-crane';
  id: string;
  /** Where its middle stands, and the rails' top there (m ODN). */
  at: Pt2;
  base: number;
  /** The rails' bearing, and the gauge between them (m). */
  rails: number;
  gauge: number;
  /** The portal's deck over the rails (m); 0 for a truck crane (a carriage 1.4 m high). */
  portal: number;
  /** A lattice tower on the portal (m), 0 for none. */
  tower: number;
  /** Where the jib points (bearing), how long it is (m, foot pin to head sheave) and how far it is raised (deg). */
  slew: number;
  jib: number;
  luff: number;
  /** The machinery house: across, along the jib's line and high (m). */
  house: readonly [number, number, number];
  /** A boiler's chimney through the house's roof (a steam crane). */
  steam?: boolean;
  /** How far over the base the hook hangs (m), and what it carries. */
  hook: number;
  load?: 'plate' | 'frame';
  /** Paint: the steelwork, and the house. */
  paint: number;
  housePaint: number;
}

/** A guyed derrick: a lattice mast held by wire guys, a boom pinned at its foot, a winch house behind it. */
export interface DerrickSpec {
  kind: 'derrick';
  id: string;
  at: Pt2;
  base: number;
  /** The mast's height (m), the boom's length (m), where it points (bearing) and how far it is raised (deg). */
  mast: number;
  boom: number;
  slew: number;
  luff: number;
  /** The guys: each its bearing from the mast and how far out its anchor is (m), on the ground at the mast's base. */
  guys: readonly (readonly [number, number])[];
  hook: number;
  load?: 'plate' | 'frame';
  paint: number;
}

/** Sheerlegs: two raking front legs, a back leg that holds them, a crosshead with its tackle. */
export interface SheerlegsSpec {
  kind: 'sheerlegs';
  id: string;
  /** The middle between the front legs' feet, and the ground there (m ODN). */
  at: Pt2;
  base: number;
  /** Which way the head leans out (bearing), how high it is over the feet (m) and how far it leans out (m). */
  toward: number;
  height: number;
  reach: number;
  /** Half the spread between the front feet (m), and how far back the back leg's foot is (m). */
  spread: number;
  back: number;
  hook: number;
  paint: number;
}

export type Machine = JibCraneSpec | DerrickSpec | SheerlegsSpec;

/** A point of the plant: e, n and height (m ODN). */
export interface P3 {
  e: number;
  n: number;
  h: number;
}

/** A level box of the plant: its middle, the bearing of its length, half its width and length, foot and top. */
export interface PlantBox {
  e: number;
  n: number;
  heading: number;
  hx: number;
  hz: number;
  h0: number;
  h1: number;
}

export interface PlantPost {
  e: number;
  n: number;
  h0: number;
  h1: number;
  r: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
/** A unit vector along a bearing, in (e, n). */
export const along = (bearing: number): [number, number] => [Math.sin(rad(bearing)), Math.cos(rad(bearing))];
/** A point `a` metres along `bearing` and `c` to its right (bearing + 90) from `p`, at height h. */
export function off(p: Pt2, bearing: number, a: number, c: number, h: number): P3 {
  const [ue, un] = along(bearing);
  return { e: p[0] + ue * a + un * c, n: p[1] + un * a - ue * c, h };
}
export const lerp3 = (a: P3, b: P3, t: number): P3 => ({ e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t });

/** The truck's height over its rails when a jib crane has no portal (m). */
export const TRUCK_H = 1.4;
/** A lattice tower's side (m), and the slewing ring's depth (m). */
export const TOWER_SIDE = 2.4;
export const RING_H = 0.5;
/** A jib's section at its foot (across, deep) and at its head (m). */
export const JIB_FOOT: readonly [number, number] = [1.5, 1.1];
export const JIB_HEAD: readonly [number, number] = [0.7, 0.7];
/** A derrick's mast section at its foot and its top (m, square), and its boom's section at the middle. */
export const MAST_FOOT = 1.1;
export const MAST_TOP = 0.6;
export const BOOM_MID = 0.9;
/** A sheerlegs' front leg and back leg (radius, m). */
export const LEG_R = 0.42;
export const BACK_R = 0.32;

/** The figures of a jib crane that the drawing and the solids share. */
export function jibCraneFrame(m: JibCraneSpec) {
  const deck = m.base + (m.portal > 0 ? m.portal : TRUCK_H);
  const ring = deck + m.tower; // the slewing ring's foot
  const floor = ring + RING_H; // the house's floor
  const [hw, hl, hh] = m.house;
  const [se, sn] = along(m.slew);
  // The house sits back on the ring: its front a third of its length ahead of the ring's centre.
  const houseMid = off(m.at, m.slew, -hl * 0.15, 0, floor);
  const front = hl * 0.35;
  const footPin: P3 = { e: m.at[0] + se * (front - 0.3), n: m.at[1] + sn * (front - 0.3), h: floor + 1.1 };
  const reach = m.jib * Math.cos(rad(m.luff));
  const head: P3 = { e: footPin.e + se * reach, n: footPin.n + sn * reach, h: footPin.h + m.jib * Math.sin(rad(m.luff)) };
  // The luffing gantry (an A-frame) on the house's roof towards its back.
  const apex = off(m.at, m.slew, -hl * 0.3, 0, floor + hh + 2.2);
  const counter = off(m.at, m.slew, -hl * 0.65 - 0.7, 0, floor - 0.2);
  return { deck, ring, floor, houseMid, footPin, head, apex, counter, hw, hl, hh };
}

/** The figures of a derrick. */
export function derrickFrame(m: DerrickSpec) {
  const top: P3 = { e: m.at[0], n: m.at[1], h: m.base + m.mast };
  const [se, sn] = along(m.slew);
  const footPin: P3 = { e: m.at[0] + se * 0.6, n: m.at[1] + sn * 0.6, h: m.base + 1.6 };
  const reach = m.boom * Math.cos(rad(m.luff));
  const head: P3 = { e: footPin.e + se * reach, n: footPin.n + sn * reach, h: footPin.h + m.boom * Math.sin(rad(m.luff)) };
  const anchors = m.guys.map(([g, d]) => off(m.at, g, d, 0, m.base));
  const winch = off(m.at, m.slew + 180, 7, 0, m.base);
  return { top, footPin, head, anchors, winch };
}

/** The figures of a sheerlegs. */
export function sheerlegsFrame(m: SheerlegsSpec) {
  const feet = [off(m.at, m.toward, 0, -m.spread, m.base), off(m.at, m.toward, 0, m.spread, m.base)];
  const head = off(m.at, m.toward, m.reach, 0, m.base + m.height);
  const backFoot = off(m.at, m.toward, -m.back, 0, m.base);
  return { feet, head, backFoot };
}

/** A raking member from a to b, w across and d deep, as upright boxes no longer than `step` along it. */
export function chain(a: P3, b: P3, w: number, d: number, step = 1.6): PlantBox[] {
  const de = b.e - a.e;
  const dn = b.n - a.n;
  const dh = b.h - a.h;
  const flat = Math.hypot(de, dn);
  const len = Math.hypot(flat, dh);
  const heading = flat < 1e-6 ? 0 : Math.atan2(de, dn);
  const cosT = flat / len;
  const sinT = Math.abs(dh) / len;
  const k = Math.max(1, Math.ceil(len / step));
  const out: PlantBox[] = [];
  for (let i = 0; i < k; i++) {
    const m = lerp3(a, b, (i + 0.5) / k);
    const s = len / k;
    // Half the segment's run along its bearing and half its rise, each widened by the section it carries.
    const hz = (s * cosT) / 2 + (d / 2) * sinT + 0.02;
    const hy = (s * sinT) / 2 + (d / 2) * cosT;
    out.push({ e: m.e, n: m.n, heading, hx: w / 2, hz, h0: m.h - hy, h1: m.h + hy });
  }
  return out;
}

/** What is solid of a machine: level boxes and posts. */
export function machineSolids(m: Machine): { boxes: PlantBox[]; posts: PlantPost[] } {
  const boxes: PlantBox[] = [];
  const posts: PlantPost[] = [];
  const box = (p: P3, bearing: number, w: number, l: number, h: number) => boxes.push({ e: p.e, n: p.n, heading: rad(bearing), hx: w / 2, hz: l / 2, h0: p.h, h1: p.h + h });
  if (m.kind === 'jib-crane') {
    const f = jibCraneFrame(m);
    if (m.portal > 0) {
      const g = m.gauge / 2;
      for (const a of [-g, g]) for (const c of [-g, g]) {
        const p = off(m.at, m.rails, a, c, m.base);
        posts.push({ e: p.e, n: p.n, h0: m.base, h1: f.deck - 0.9, r: 0.38 });
      }
      box({ e: m.at[0], n: m.at[1], h: f.deck - 1.0 }, m.rails, m.gauge + 1.0, m.gauge + 1.0, 1.0);
    } else {
      box({ e: m.at[0], n: m.at[1], h: m.base + 0.3 }, m.rails, m.gauge + 0.9, 5.2, TRUCK_H - 0.3);
    }
    if (m.tower > 0) box({ e: m.at[0], n: m.at[1], h: f.deck }, m.rails, TOWER_SIDE, TOWER_SIDE, m.tower);
    box({ e: m.at[0], n: m.at[1], h: f.ring }, m.slew, 2.6, 2.6, RING_H);
    box(f.houseMid, m.slew, f.hw, f.hl, f.hh);
    box(f.counter, m.slew, f.hw - 0.4, 1.4, 1.8);
    if (m.steam) posts.push({ ...pick(off(m.at, m.slew, -f.hl * 0.25, 0, 0)), h0: f.floor + f.hh, h1: f.floor + f.hh + 1.6, r: 0.22 });
    const mid = lerp3(f.footPin, f.head, 0.5);
    boxes.push(...chain(f.footPin, mid, (JIB_FOOT[0] + JIB_HEAD[0]) / 2 + 0.2, (JIB_FOOT[1] + JIB_HEAD[1]) / 2 + 0.2));
    boxes.push(...chain(mid, f.head, (JIB_HEAD[0] + JIB_FOOT[0]) / 2, JIB_HEAD[1] + 0.2));
    box({ ...f.head, h: f.head.h - 0.6 }, m.slew, 1.0, 1.4, 1.2);
  } else if (m.kind === 'derrick') {
    const f = derrickFrame(m);
    posts.push({ e: m.at[0], n: m.at[1], h0: m.base, h1: f.top.h, r: (MAST_FOOT + MAST_TOP) / 4 });
    box({ ...f.top, h: f.top.h - 0.4 }, m.slew, 1.3, 1.3, 0.9);
    boxes.push(...chain(f.footPin, f.head, BOOM_MID, BOOM_MID));
    box({ ...f.head, h: f.head.h - 0.5 }, m.slew, 0.9, 1.2, 1.0);
    box(f.winch, m.slew, 3.2, 4.2, 2.7);
  } else {
    const f = sheerlegsFrame(m);
    for (const foot of f.feet) boxes.push(...chain(foot, f.head, LEG_R * 2, LEG_R * 2, 1.4));
    boxes.push(...chain(f.backFoot, f.head, BACK_R * 2, BACK_R * 2, 1.4));
    box({ ...f.head, h: f.head.h - 0.6 }, m.toward, 1.8, 1.4, 1.2);
    for (const foot of f.feet) box(foot, m.toward, 1.6, 1.6, 0.7);
    box(f.backFoot, m.toward, 1.4, 3.6, 0.8);
  }
  return { boxes, posts };
}

const pick = (p: P3): { e: number; n: number } => ({ e: p.e, n: p.n });
const cm = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/**
 * The bake's list of a yard's plant (collision.json `scenery`, kind `plant`): each box a level box with the air under
 * it, tagged 'roof' as the train shed's are (seen from underneath as its underside; the landing glide keeps out of it),
 * and each post a post. A shape for each size of box.
 */
export function plantList(machines: readonly Machine[], kind = 'plant'): SceneryList {
  const shapes: ShapeData[] = [];
  const byKey = new Map<string, number>();
  const things: SceneryThing[] = [];
  const shapeFor = (key: string, d: ShapeData) => {
    let k = byKey.get(key);
    if (k === undefined) {
      k = shapes.length;
      byKey.set(key, k);
      shapes.push(d);
    }
    return k;
  };
  for (const m of machines) {
    const { boxes, posts } = machineSolids(m);
    for (const b of boxes) {
      const dims = [cm(b.hx), cm(b.hz), cm(b.h1 - b.h0)] as const;
      const k = shapeFor(`b${dims.join(':')}`, { b: [[-dims[0], dims[0], -dims[1], dims[1], 0, dims[2]]], p: [] });
      things.push({ shape: k, at: [cm(b.e), cm(b.n), r4(b.heading), cm(b.h0)], group: m.id });
    }
    for (const p of posts) {
      const dims = [cm(p.h1 - p.h0), cm(p.r)] as const;
      const k = shapeFor(`p${dims.join(':')}`, { b: [], p: [[0, 0, 0, dims[0], dims[1]]] });
      things.push({ shape: k, at: [cm(p.e), cm(p.n), 0, cm(p.h0)], group: m.id });
    }
  }
  return { kind, tag: 'roof', sight: true, afloat: false, shapes, things };
}

/** The highest point of a machine (m ODN): its jib's or boom's head, its mast's or its legs' top. */
export function machineTop(m: Machine): number {
  const { boxes, posts } = machineSolids(m);
  return Math.max(...boxes.map((b) => b.h1), ...posts.map((p) => p.h1));
}
