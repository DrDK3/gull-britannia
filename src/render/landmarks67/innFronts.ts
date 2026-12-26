import * as THREE from 'three';
import { baysFor } from '../fabric/bays';
import { HEAD_F, SILL_F } from '../fabric/streetFit';
import type { Kit } from '../landmarks';
import type { Front } from './front';

/**
 * Gull Britannia: (walls12, H-10, D380) an inn's street front. A board, a sign and a lamp hung on eight fronts that were like
 * the houses beside them: sashes in the wall's own bays, two or three house doors or none. A public house has one wide door on
 * its street, a step to it and a light over it, and a broad window on each side whose lower panes are frosted, so that nobody
 * in the bar is seen from the pavement. That is drawn here over the wall's own ground floor, which gives up its doors on that
 * side (src/render/fabric/ownWalls.ts KIT_DOOR); a broad window stands in a bay of the wall and hides the sash there.
 *
 * Drawing only, on the wall or a hand proud of it: nothing is solid. The flat of it is `landmark-fine`'s; panels, bars and the
 * brass are the near level's (./close.ts). Every size, colour and which bay the door is in is an estimate: no photograph at
 * hand shows any of the eight at pavement height in 1967.
 */
export const PUB = {
  /** The pair of leaves, their frame's margin, the leaves' height at the most, the step's rise. */
  door: { w: 1.24, frame: 0.13, h: 2.02, step: 0.1 },
  /** A broad window's width at the most and the least, and how far over the ground its sill is where the wall has no sash to hide. */
  window: { w: 1.6, least: 1.2, sill: 0.62, h: 1.35, low: 0.7, /** A hand further from the door than its bay's middle: the tradesmen's enamel plates hang between them. */ away: 0.15 },
  /** How much of the light is frosted, from the sill. */
  frosted: 0.52,
} as const;

const GLASS = 0x1d2731;
/** Frosted glass: pale by day, and the bar's light in it after dark (./surfaces.ts). */
export const FROSTED = 0xc9cdc2;
const LANTERN = 0xe9dfb4;
const STEP = 0x9a968d;
const IRON = 0x1c1c1c;
const BRASS = 0xb9953f;

export interface PubFront {
  /** The joinery's paint. */
  paint: number;
  /** Where the door is: a bay, or a place along the front (m) where the front is too narrow for a bay each. */
  bay: number;
  /** The storey lines of the wall behind, where they are known. */
  lines?: { datum: number; storey: number };
  /** The foot of the name board over it (m ODN). */
  board: number;
  ground: (e: number, n: number) => number;
}

export interface PubFrontDone {
  /** The door's middle along the front, the ground before it and its leaves' head (m ODN). */
  door: { u: number; g: number; head: number };
  windows: { u: number; w: number; sill: number; head: number }[];
}

/** Where the door and the broad windows go along a front `L` long: the bays beside the door first, two at the most. */
export function pubLayout(L: number, bay: number): { door: number; windows: { u: number; w: number }[] } {
  const { n } = baysFor(L);
  const bw = L / Math.max(1, n);
  if (n < 2) return { door: 0.98, windows: [{ u: 0.98 + 0.82 + (L - 1.98) / 2, w: Math.min(PUB.window.w, L - 2.2) }] };
  const w = Math.min(PUB.window.w, bw - 1.65);
  // One each side of the door; at an end of the front, the two bays on from it.
  const beside = bay === 0 ? [1, 2] : bay === n - 1 ? [n - 2, n - 3] : [bay - 1, bay + 1];
  return { door: (bay + 0.5) * bw, windows: beside.filter((k) => k >= 0 && k < n).map((k) => ({ u: (k + 0.5) * bw + (k < bay ? -PUB.window.away : PUB.window.away), w })) };
}

export function pubFront(kit: Kit, F: Front, o: PubFront): PubFrontDone {
  const t = kit.thin;
  const near = kit.close ?? t.close;
  const flat = (k: Kit, u: number, y: number, v: number, w: number, h: number, hex: number) => k.add(new THREE.PlaneGeometry(w, h), F.m(u, y + h / 2, v), hex);
  const under = (u: number, half: number, v: number) => Math.max(...[-half, 0, half].map((d) => o.ground(...F.en(u + d, v))));
  const at = pubLayout(F.length, o.bay);
  const dark = new THREE.Color(o.paint).multiplyScalar(0.62).getHex();
  const top = o.board - 0.06;

  const { w, frame, step } = PUB.door;
  const g = under(at.door, w / 2, 0.3);
  // The leaves stand on the wall's own floor where that is within a step or two of the pavement.
  const floor = Math.max(g + step, o.lines && o.lines.datum - g < 0.4 ? o.lines.datum : -Infinity);
  const h = Math.min(PUB.door.h, top - 0.1 - floor);
  const head = floor + h;
  F.stand(t, at.door, Math.min(...[-0.9, 0.9].map((d) => o.ground(...F.en(at.door + d, 0.45)))) - 0.1, 0.26, w + 0.6, floor - Math.min(...[-0.9, 0.9].map((d) => o.ground(...F.en(at.door + d, 0.45)))) + 0.1, 0.52, STEP);
  flat(t, at.door, floor, 0.032, w + 2 * frame, Math.min(top, head + 0.42) - floor, o.paint);
  flat(t, at.door, floor, 0.045, w, h, dark);
  const fan = Math.min(top - 0.08, head + 0.34) - (head + 0.06);
  if (fan > 0.12) flat(t, at.door, head + 0.06, 0.045, w, fan, FROSTED);
  // The light over it: under the board, on a short arm.
  const ly = Math.min(head + 0.14, o.board - 0.34);
  F.box(t, at.door, ly, 0.36, 0.2, 0.26, 0.2, LANTERN);
  F.box(t, at.door, ly + 0.26, 0.24, 0.26, 0.04, 0.46, IRON);
  if (near) {
    flat(near, at.door, floor, 0.055, 0.025, h, o.paint);
    for (const s of [-1, 1]) {
      // Each leaf: a panel below, a frosted light above it, a brass plate where it is pushed.
      flat(near, at.door + s * 0.31, floor + 0.16, 0.055, 0.42, 0.62, o.paint);
      flat(near, at.door + s * 0.31, floor + 0.94, 0.055, 0.42, h - 1.08, FROSTED);
      flat(near, at.door + s * 0.055, floor + 0.98, 0.06, 0.06, 0.3, BRASS);
    }
    F.box(near, at.door, ly - 0.03, 0.36, 0.23, 0.03, 0.23, IRON);
    // A scraper's worth of wear is left to the step; its nosing is a hand paler.
    F.box(near, at.door, floor - 0.03, 0.53, w + 0.6, 0.03, 0.03, 0xb7b2a6);
  }

  const windows: PubFrontDone['windows'] = [];
  for (const x of at.windows) {
    if (x.w < PUB.window.least) continue;
    const gw = under(x.u, x.w / 2, 0.3);
    let sill = gw + PUB.window.sill;
    let up = sill + PUB.window.h;
    if (o.lines) {
      const own = o.lines.datum + SILL_F * o.lines.storey;
      if (gw < own - 0.05) {
        // Over the wall's own sash, all of it.
        sill = own - 0.04;
        up = o.lines.datum + HEAD_F * o.lines.storey + 0.06;
      } else {
        // The ground has reached the wall's sash: this one stands on the pavement, under the row above.
        up = Math.min(up, o.lines.datum + (Math.ceil((gw + 0.3 - o.lines.datum) / o.lines.storey - SILL_F) + SILL_F) * o.lines.storey - 0.25);
      }
    }
    up = Math.min(up, top - 0.1);
    if (up - sill < PUB.window.low) continue;
    const H = up - sill;
    const fr = H * PUB.frosted;
    flat(t, x.u, sill - 0.09, 0.032, x.w + 0.16, H + 0.18, o.paint);
    flat(t, x.u, sill, 0.045, x.w, fr, FROSTED);
    flat(t, x.u, sill + fr + 0.05, 0.045, x.w, H - fr - 0.05, GLASS);
    // Three lights: the posts between them are the joinery's.
    for (const s of [-1, 1]) flat(t, x.u + (s * x.w) / 6, sill, 0.055, 0.06, H, o.paint);
    if (near) {
      F.box(near, x.u, sill - 0.12, 0.07, x.w + 0.32, 0.07, 0.14, STEP);
      F.box(near, x.u, up + 0.05, 0.06, x.w + 0.28, 0.06, 0.12, o.paint);
      // A plain line left clear round each frosted pane, as they were cut.
      for (const k of [-1, 0, 1]) {
        const c = x.u + (k * x.w) / 3;
        const pw = x.w / 3 - 0.2;
        for (const y of [sill + 0.07, sill + fr - 0.085]) flat(near, c, y, 0.05, pw, 0.015, 0x8f9894);
        for (const s of [-1, 1]) flat(near, c + (s * pw) / 2, sill + 0.07, 0.05, 0.015, fr - 0.14, 0x8f9894);
      }
    }
    windows.push({ u: x.u, w: x.w, sill, head: up });
  }
  return { door: { u: at.door, g, head }, windows };
}
