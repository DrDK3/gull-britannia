/**
 * Gull Britannia (agent sams, O-102): the batteries' launchers, drawn from the plan's figures (SM63 and P71,
 * src/gull/game/battery.ts): what stands (the cruciform base, its outriggers on their jacks, the traversing ring's
 * housing: solid as the plan's boxes), what turns (the platform, the cheeks, the gear, the blast plate), what tips (the
 * launch beam with its rail, its shoes and its stop) and the elevating ram in two parts, a barrel and a bright rod that
 * runs in it, so that neither stretches as the beam lifts.
 *
 * Nothing that stands is drawn in the way of what turns and tips, nor the blast plate in the way of the beam:
 * tests/gull/batteryLook.test.ts takes every launcher right round and through its lift.
 */
import * as THREE from 'three';
import { SM63, launcherMissiles, type LauncherSpec, type Piece } from '../../gull/game/battery';
import { SHINE, V, Body, circle, dim, ink, mix, type Fine, type P2 } from './kit';
import { LUG_DEEP, SHOES_AT, missile, planOf, radiusAt } from './missile';
import { GARRISON_GREEN } from '../period/vehicles';

const GREEN = ink(GARRISON_GREEN);
const DEEP = ink(0x3a4630);
const LIT = ink(0x56664a);
const TREAD = ink(0x49543d);
const BLACK = ink(0x232323);
const STEEL = ink(0x9a9d98);
const RUBBER = ink(0x1e1e1e);
const YELLOW = ink(0xb49a3c);
const SOOT = ink(0x3b3831);

/** The turning gear's figures of drawing: the beam's section and ends (m from the trunnion, ahead negative), the ram. */
export interface BeamSpec {
  /** How far the beam runs aft and ahead of the trunnion. */
  aft: number;
  ahead: number;
  /** Its top flange over the trunnion's line, its underside at the trunnion and at its front end, half its width. */
  top: number;
  deep: number;
  shallow: number;
  half: number;
  /** The ram: where on the beam it takes hold (ahead of the trunnion), its foot (y, z on the turntable), its two parts. */
  hold: number;
  foot: readonly [number, number];
  barrel: number;
  rod: number;
}
export const BEAMS: { sm63: BeamSpec; p71: BeamSpec } = {
  sm63: { aft: 1.02, ahead: 4.72, top: 0.19, deep: -0.25, shallow: -0.06, half: 0.17, hold: 2.66, foot: [1.5, -0.92], barrel: 1.36, rod: 1.42 },
  p71: { aft: 0.7, ahead: 2.55, top: 0.1, deep: -0.2, shallow: -0.04, half: 0.13, hold: 0.95, foot: [1.36, -0.95], barrel: 0.88, rod: 0.92 },
};
export const beamOf = (L: LauncherSpec): BeamSpec => (L === SM63 ? BEAMS.sm63 : BEAMS.p71);
/** Each beam's place across the launcher. */
export const railsAcross = (L: LauncherSpec): number[] => (L.rails === 1 ? [0] : [-L.spacing / 2, L.spacing / 2]);

/** A quarter turn about y, `i` times. */
const quarter = (i: number): THREE.Matrix4 => new THREE.Matrix4().makeRotationY((-i * Math.PI) / 2);

// ------------------------------------------------------------------ what stands

/** One outrigger, ahead along −z: an I girder from the base to its jack, its web stiffened, the jack's screw and pad. */
function arm(k: Body, L: LauncherSpec, fine: Fine): void {
  const [z0, z1] = [-(L.half - 0.05), -L.reach];
  const [w, h] = [0.25, 0.45];
  if (!fine) {
    k.box(-w, w, 0.06, h, z1, z0, GREEN);
    k.box(-0.38, 0.38, 0, 0.07, z1 - 0.06, z1 + 0.7, DEEP);
    return;
  }
  // The girder in section, run along the arm: two flanges and a web.
  const t = 0.05;
  const I: P2[] = [[-w, 0.08], [w, 0.08], [w, 0.08 + t], [0.03, 0.08 + t], [0.03, h - t], [w, h - t], [w, h], [-w, h], [-w, h - t], [-0.03, h - t], [-0.03, 0.08 + t], [-w, 0.08 + t]];
  if (fine === 2) k.plateZ(I, z1 + 0.08, z0, GREEN);
  else k.box(-w, w, 0.08, h, z1 + 0.08, z0, GREEN);
  if (fine === 2) {
    const n = L.reach > 3 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const z = z0 + ((z1 + 0.72 - z0) * (i + 0.5)) / n;
      for (const s of [-1, 1]) k.plateZ([[s * 0.03, 0.08 + t], [s * (w - 0.03), 0.08 + t], [s * (w - 0.03), h - t], [s * 0.03, h - t]], z - 0.012, z + 0.012, DEEP);
    }
    // A tread strip let into the top flange, where the crew walk out to the jack, and its two rows of rivets.
    k.box(-0.13, 0.13, h, h + 0.008, z1 + 0.75, z0 - 0.1, TREAD);
  }
  // The jack: a socket through the girder's end, its screw, the round pad on the ground and the tommy bar.
  const zj = z1 + 0.3;
  const seg = fine === 2 ? 10 : 7;
  k.turn(V(0, 0, zj), V(0, 1, 0), [[0, 0.001], [0, 0.4], [0.045, 0.4], [0.07, 0.34], [0.09, 0.17], [0.14, 0.13]], seg, DEEP);
  k.turn(V(0, 0, zj), V(0, 1, 0), [[0.12, 0.075], [0.2, 0.075], [0.2, 0.16], [h + 0.012, 0.16], [h + 0.012, 0.09], [h + 0.05, 0.085], [h + 0.05, 0.001]], seg, LIT, true);
  if (fine === 2) {
    k.rod(V(-0.27, h + 0.03, zj), V(0.27, h + 0.03, zj), 0.014, STEEL, 5);
    k.turn(V(0, 0, zj), V(0, 1, 0), [[0.11, 0.055], [0.17, 0.08]], 8, STEEL);
  }
}

/**
 * What stands, about the launcher's middle on its base: the base's case (3 m square on the hill: the plan's box), the
 * ring's housing on it (the plan's turntable), the four outriggers, sockets and cables, a step.
 */
export function launcherBase(L: LauncherSpec, fine: Fine): Body {
  const k = new Body();
  const H = L.half;
  const T = H * 0.75;
  if (!fine) {
    k.box(-H, H, 0, L.baseH, -H, H, GREEN);
    k.box(-T, T, L.baseH, L.turnH, -T, T, DEEP);
  } else {
    // The case on its skirt: the plates of its sides let in between corner posts, the deck's edge proud of them.
    k.bevel(-H + 0.06, H - 0.06, 0.08, L.baseH - 0.06, -H + 0.06, H - 0.06, 0.05, dim(GREEN, 0.88));
    k.bevel(-H, H, L.baseH - 0.1, L.baseH, -H, H, 0.025, GREEN);
    k.bevel(-H, H, 0, 0.12, -H, H, 0.02, DEEP);
    k.bevel(-T, T, L.baseH - 0.02, L.turnH, -T, T, 0.1, GREEN);
  }
  for (let i = 0; i < 4; i++) {
    const o = new Body();
    arm(o, L, fine);
    k.put(o, quarter(i));
  }
  if (!fine) return k;
  const seg = fine === 2 ? 20 : 10;
  // The traversing ring: a machined race on the housing, its bolts, the shield over its teeth.
  k.turn(V(0, L.turnH, 0), V(0, 1, 0), [[-0.02, T * 0.97], [0.022, T * 0.97], [0.03, T * 0.93], [0.03, T * 0.8]], seg, STEEL, true);
  if (fine < 2) return k;
  k.bolts(L.turnH + 0.028, T * 0.865, 12, 0.05, DEEP);
  // Each side: ribs between the skirt and the deck, a hatch with its catches and hinges; and the deck's tread.
  for (let i = 0; i < 4; i++) {
    const o = new Body();
    const f = -H + 0.06;
    const side = -H;
    for (const x of [-H + 0.09, -0.36, 0.36, H - 0.09]) o.box(x - 0.045, x + 0.045, 0.1, L.baseH - 0.08, side + 0.005, f + 0.02, GREEN);
    for (const x of [-(H + 0.36) / 2 + 0.02, (H + 0.36) / 2 - 0.02]) {
      const w = (H - 0.36) / 2 - 0.13;
      o.box(x - w, x + w, 0.2, L.baseH - 0.18, f - 0.022, f + 0.01, i % 2 ? GREEN : LIT);
      for (const y of [0.3, L.baseH - 0.28]) o.box(x - w - 0.02, x - w + 0.05, y - 0.03, y + 0.03, f - 0.036, f, DEEP);
      o.box(x + w - 0.1, x + w - 0.04, L.baseH / 2 - 0.02, L.baseH / 2 + 0.06, f - 0.045, f, STEEL);
    }
    // Tread plate on the deck between the housing and its edge: a mat a side, with bars across.
    const m0 = T + 0.05;
    if (H - m0 > 0.15) {
      o.box(-H + 0.12, H - 0.12, L.baseH, L.baseH + 0.008, -H + 0.05, -m0, TREAD);
      for (let x = -H + 0.2; x < H - 0.15; x += 0.2) o.flat([V(x, L.baseH + 0.016, -H + 0.06), V(x + 0.03, L.baseH + 0.016, -H + 0.06), V(x + 0.03, L.baseH + 0.016, -m0 - 0.02), V(x, L.baseH + 0.016, -m0 - 0.02)], V(0, 1, 0), DEEP);
    }
    k.put(o, quarter(i));
  }
  // The junction box on its right side, its lid, three sockets with their plugs, and the cables down to the pad.
  const x = H;
  k.bevel(x - 0.02, x + 0.2, 0.42, L.baseH - 0.04, 0.5, 1.12, 0.02, LIT);
  k.box(x + 0.2, x + 0.212, 0.48, L.baseH - 0.1, 0.56, 1.06, DEEP);
  for (let i = 0; i < 3; i++) {
    const z = 0.62 + i * 0.19;
    k.turn(V(x + 0.1, 0.42, z), V(0, -1, 0), [[0, 0.05], [0.07, 0.05], [0.07, 0.036], [0.14, 0.03]], 7, STEEL);
    k.tube([V(x + 0.1, 0.3, z), V(x + 0.11, 0.16, z), V(x + 0.17, 0.05, z + 0.02), V(x + 0.34, 0.035, z + 0.06 * (i - 1)), V(x + 0.9, 0.035, z + 0.12 * (i - 1))], 0.024, 5, RUBBER);
  }
  // A step up at the left, of two rungs on two hangers.
  for (const z of [-1.02, -0.58]) k.rod(V(-x - 0.16, 0.24, z), V(-x + 0.02, 0.66, z), 0.016, DEEP, 5);
  for (const [y, o] of [[0.25, 0.155], [0.5, 0.07]] as const) k.box(-x - o - 0.06, -x - o + 0.06, y, y + 0.025, -1.03, -0.57, STEEL);
  // The maker's plate, blank as far as anybody can read, and the lifting eyes at the deck's corners.
  k.box(-0.14, 0.14, 0.44, 0.6, -H + 0.026, -H + 0.04, STEEL);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.turn(V(sx * (H - 0.1), L.baseH, sz * (H - 0.1)), V(0, 1, 0), [[0, 0.05], [0.02, 0.04], [0.025, 0.001]], 7, YELLOW);
  return k;
}

// ------------------------------------------------------------------ what turns

/** What turns and does not tip, about the launcher's middle on its base, looking along −z. */
export function launcherTurn(L: LauncherSpec, fine: Fine): Body {
  const k = new Body();
  const T = L.half * 0.75;
  const y0 = L.turnH + 0.03;
  const y1 = L.turnH + 0.08;
  const single = L.rails === 1;
  const x = single ? 0.42 : 0.33;
  const zp = L.pivotBack;
  const yp = L.pivotH;
  const seg = fine === 2 ? 20 : fine === 1 ? 10 : 8;
  k.turn(V(0, 0, 0), V(0, 1, 0), [[y0, T * 0.96], [y1 - 0.015, T * 0.96], [y1, T * 0.94], [y1, 0.001]], seg, LIT, true);
  // The cheeks: two plates cut to a gable under the trunnion, a lightening hole in each, their feet on angles.
  const cheek: P2[] = [[zp - 0.72, y1], [zp + 0.5, y1], [zp + 0.5, y1 + 0.1], [zp + 0.19, yp + 0.02], [zp + 0.13, yp + 0.14], [zp, yp + 0.19], [zp - 0.13, yp + 0.14], [zp - 0.2, yp + 0.02], [zp - 0.72, y1 + 0.12]];
  for (const s of [-1, 1]) {
    const [a, b] = [s * x - 0.03, s * x + 0.03];
    k.plateX(cheek, a, b, GREEN, fine ? [circle(zp - 0.12, (y1 + yp) / 2 - 0.02, single ? 0.13 : 0.12, fine === 2 ? 9 : 6)] : []);
    if (fine < 2) continue;
    k.box(s * x - (s > 0 ? 0 : 0.12), s * x + (s > 0 ? 0.12 : 0), y1, y1 + 0.03, zp - 0.68, zp + 0.46, DEEP);
    // The trunnion's bearing cap, bolted; a gusset outside each cheek under it.
    k.turn(V(s * (x + 0.02), yp, zp), V(s, 0, 0), [[0, 0.14], [0.05, 0.14], [0.065, 0.11], [0.065, 0.06], [0.08, 0.05], [0.08, 0.001]], fine === 2 ? 10 : 7, DEEP, true);
    k.plateZ([[s * (x + 0.02), y1 + 0.02], [s * (x + 0.15), y1 + 0.02], [s * (x + 0.02), yp - 0.16]], zp - 0.02, zp + 0.02, DEEP);
  }
  if (!fine) return k;
  // The ram's foot: two lugs on a plate, one pair to a beam.
  const B = beamOf(L);
  for (const cx of railsAcross(L)) {
    const [fy, fz] = B.foot;
    if (Math.abs(cx) > 0.1) k.box(Math.min(cx * 0.3, cx * 1.16), Math.max(cx * 0.3, cx * 1.16), y1 - 0.02, y1 + 0.04, fz - 0.13, fz + 0.13, GREEN);
    for (const s of [-1, 1]) k.plateX([[fz - 0.12, y1], [fz + 0.12, y1], [fz + 0.05, fy + 0.06], [fz - 0.05, fy + 0.06]], cx + s * 0.1 - 0.015, cx + s * 0.1 + 0.015, DEEP);
    k.rod(V(cx - 0.13, fy, fz), V(cx + 0.13, fy, fz), 0.03, STEEL, 6);
  }
  // The traversing gear on the right: its case, the motor lying on it with its fins, the shaft down to the ring.
  const gx = single ? 0.74 : 0.62;
  k.bevel(gx - 0.17, gx + 0.17, y1, y1 + 0.26, -0.34, 0.12, 0.02, DEEP);
  k.turn(V(gx, y1 + 0.34, -0.42), V(0, 0, 1), [[0, 0.001], [0, 0.09], [0.03, 0.12], [0.42, 0.12], [0.46, 0.08], [0.52, 0.001]], fine === 2 ? 12 : 8, LIT);
  if (fine === 2) for (let i = 0; i < 4; i++) k.turn(V(gx, y1 + 0.34, -0.34 + i * 0.075), V(0, 0, 1), [[0, 0.12], [0, 0.138], [0.012, 0.138], [0.012, 0.12]], 10, DEEP, true);
  // The oil tank and its pump on the left, and the hand wheel that turns it when the current fails.
  k.bevel(-gx - 0.17, -gx + 0.17, y1, y1 + 0.36, -0.5, -0.06, 0.03, LIT);
  k.turn(V(-gx, y1 + 0.36, -0.38), V(0, 1, 0), [[0, 0.05], [0.05, 0.05], [0.06, 0.001]], 8, STEEL, true);
  const w = V(-gx - 0.22, y1 + 0.2, 0.14);
  const r = 0.16;
  k.tube(Array.from({ length: fine === 2 ? 12 : 8 }, (_, i) => V(w.x, w.y + Math.sin((i / (fine === 2 ? 11 : 7)) * Math.PI * 2) * r, w.z + Math.cos((i / (fine === 2 ? 11 : 7)) * Math.PI * 2) * r)), 0.014, 5, BLACK);
  for (let i = 0; i < 3; i++) k.wire([w, V(w.x, w.y + Math.sin(i * 2.094) * r, w.z + Math.cos(i * 2.094) * r)], 0.009, BLACK);
  k.rod(w, V(-gx + 0.1, w.y, w.z), 0.02, STEEL, 6);
  k.box(-gx - 0.06, -gx + 0.16, y1, w.y + 0.06, w.z - 0.07, w.z + 0.07, DEEP);
  if (fine < 2) return k;
  // Hoses from the tank to the ram's foot and across to the gear.
  k.tube([V(-gx + 0.1, y1 + 0.3, -0.5), V(-gx + 0.2, y1 + 0.26, -0.66), V(-0.16, y1 + 0.05, -0.74), V(-0.06, y1 + 0.07, B.foot[1] + 0.12)], 0.016, 5, RUBBER);
  k.tube([V(-gx + 0.15, y1 + 0.05, -0.2), V(-0.2, y1 + 0.03, -0.26), V(0.25, y1 + 0.03, -0.24), V(gx - 0.17, y1 + 0.06, -0.2)], 0.016, 5, RUBBER);
  if (single) {
    // The blast plate behind the ring, under the tail: a chute, scorched, on two brackets.
    const [a, b]: P2[] = [[1.1, y1 + 0.02], [1.72, 1.0]];
    k.plateX([a!, [1.3, y1 - 0.05], b!, [b![0] + 0.005, b![1] - 0.02], [1.29, y1 - 0.075], [a![0], a![1] - 0.025]], -0.38, 0.38, mix(SOOT, STEEL, 0.25));
    for (const s of [-0.3, 0, 0.3]) k.plateX([[0.9, y1], [1.1, y1], [1.5, 1.13], [1.44, 1.13], [1.05, y1 - 0.06], [0.9, y1 - 0.06]], s - 0.012, s + 0.012, DEEP);
  }
  return k;
}

// ------------------------------------------------------------------ what tips

/** The beam's underside at z (ahead negative): deepest over the trunnion, running out to both ends. */
export function beamUnder(B: BeamSpec, z: number): number {
  if (z > 0.3) return B.deep + (B.top - 0.1 - B.deep) * Math.min(1, (z - 0.3) / (B.aft - 0.3));
  if (z > -0.6) return B.deep;
  return B.deep + ((B.shallow - B.deep) * (-0.6 - z)) / (B.ahead - 0.6);
}

/** What tips: each rail's launch beam, its rail, shoes and stop, in the trunnion's frame, the missile above it. */
export function launcherBeams(L: LauncherSpec, fine: Fine): Body {
  const k = new Body();
  const B = beamOf(L);
  const M = L.missile;
  const railTop = L.overBeam - M.boosterD / 2 - LUG_DEEP;
  const h = B.half;
  for (const cx of railsAcross(L)) {
    const under: P2[] = [[B.aft, beamUnder(B, B.aft)], [0.3, B.deep], [-0.6, B.deep], [-B.ahead, B.shallow]];
    const outline: P2[] = [[B.aft, B.top], ...under, [-B.ahead, B.top]];
    if (!fine) {
      k.plateX(outline, cx - h, cx + h, GREEN);
      k.box(cx - 0.05, cx + 0.05, B.top, railTop, -B.ahead, B.aft, DEEP);
      continue;
    }
    // Two webs with lightening holes, the flanges over and under them, diaphragms between.
    const holes: P2[][] = [];
    const step = L.rails === 1 ? 0.5 : 0.52;
    for (let z = -0.74; z > -B.ahead + 0.24; z -= step) {
      const [u, t] = [beamUnder(B, z), B.top];
      const r = Math.min(0.13, (t - u) * 0.31);
      if (fine === 2) holes.push(circle(z, (u + t) / 2 - 0.01, r, 8));
    }
    const w = h * 0.78;
    for (const s of [-1, 1]) k.plateX(outline, cx + s * w - 0.012, cx + s * w + 0.012, GREEN, holes);
    k.box(cx - h, cx + h, B.top - 0.025, B.top, -B.ahead, B.aft, LIT);
    k.plateX([...under, ...under.map(([z, y]): P2 => [z, y - 0.022]).reverse()], cx - h, cx + h, DEEP);
    for (let i = 0; i < (fine === 2 ? holes.length : 2); i++) {
      const z = -0.74 + step / 2 - i * step;
      k.plateZ([[cx - w, beamUnder(B, z)], [cx + w, beamUnder(B, z)], [cx + w, B.top - 0.02], [cx - w, B.top - 0.02]], z - 0.01, z + 0.01, DEEP);
    }
    // The rail: a bright head on its foot, a stop at its after end and a buffer at the fore, striped.
    k.box(cx - 0.035, cx + 0.035, B.top, railTop - 0.012, -B.ahead + 0.02, B.aft - 0.02, DEEP);
    k.box(cx - 0.06, cx + 0.06, railTop - 0.014, railTop, -B.ahead + 0.02, B.aft - 0.02, STEEL);
    k.plateX([[B.aft - 0.01, B.top], [B.aft - 0.12, B.top], [B.aft - 0.03, railTop + 0.035], [B.aft - 0.01, railTop + 0.035]], cx - 0.06, cx + 0.06, YELLOW);
    k.bevel(cx - h - 0.01, cx + h + 0.01, B.shallow - 0.03, B.top + 0.012, -B.ahead - 0.05, -B.ahead + 0.02, 0.012, YELLOW);
    if (fine === 2) for (const s of [-0.6, 0.15]) k.box(cx + s * h, cx + s * h + h * 0.42, B.shallow - 0.028, B.top + 0.01, -B.ahead - 0.054, -B.ahead - 0.048, BLACK);
    // The shoes the missile's lugs sit in: each brings the rail up to the body's own radius there.
    for (const f of SHOES_AT) {
      const z = L.tail - f * M.length;
      const foot = L.overBeam - radiusAt(planOf(M), M.length - f * M.length) - LUG_DEEP;
      if (foot > railTop + 0.01) k.plateX([[z - 0.24, railTop], [z + 0.24, railTop], [z + 0.15, foot], [z - 0.15, foot]], cx - 0.055, cx + 0.055, GREEN);
      for (const s of [-1, 1]) k.box(cx + s * 0.075 - 0.02, cx + s * 0.075 + 0.02, Math.min(railTop, foot) - 0.03, foot + 0.03, z - 0.1, z + 0.1, DEEP);
    }
    // The ram's hold under the beam.
    const uh = beamUnder(B, -B.hold);
    for (const s of [-1, 1]) k.plateX([[-B.hold - 0.12, uh], [-B.hold + 0.12, uh], [-B.hold + 0.05, uh - 0.11], [-B.hold - 0.05, uh - 0.11]], cx + s * 0.075 - 0.013, cx + s * 0.075 + 0.013, DEEP);
    k.rod(V(cx - 0.11, uh - RAM_UNDER, -B.hold), V(cx + 0.11, uh - RAM_UNDER, -B.hold), 0.026, STEEL, 6);
    if (fine < 2) continue;
    // The cable along its side in clips, and the plug's arm up to the missile's belly, just short of it.
    const side = cx + h * 0.78 + 0.03;
    k.box(side - 0.018, side + 0.02, B.top - 0.09, B.top - 0.045, -B.ahead + 0.3, B.aft - 0.2, RUBBER);
    for (let z = -B.ahead + 0.4; z < B.aft - 0.2; z += 0.9) k.box(side - 0.02, side + 0.028, B.top - 0.1, B.top - 0.035, z, z + 0.03, STEEL);
    const zp = -B.ahead * 0.35;
    k.tube([V(side, B.top - 0.06, zp + 0.3), V(side + 0.05, B.top + 0.02, zp + 0.12), V(side, L.overBeam - M.bodyD * 0.62, zp), V(cx + M.bodyD * 0.3, L.overBeam - M.bodyD * 0.45, zp - 0.05)], 0.016, 5, RUBBER);
    k.bevel(side - 0.03, side + 0.05, B.top - 0.14, B.top - 0.02, zp + 0.24, zp + 0.42, 0.01, DEEP);
  }
  // The trunnion's shaft; where there are two beams, the tie between them.
  const reach = L.rails === 1 ? 0.44 : L.spacing / 2 + B.half;
  k.rod(V(-reach, 0, 0), V(reach, 0, 0), 0.07, STEEL, fine ? 12 : 6);
  if (L.rails === 2) {
    const z = -B.ahead * 0.5;
    const y = B.top - 0.09;
    k.rod(V(-L.spacing / 2 + B.half, y, z), V(L.spacing / 2 - B.half, y, z), 0.045, GREEN, 8);
    if (fine === 2) for (const s of [-1, 1]) k.rod(V(s * (L.spacing / 2 - B.half), y, z), V(0, y - 0.02, z * 0.2), 0.028, GREEN, 6);
  }
  return k;
}

/** How far under the beam the ram's pin is. */
const RAM_UNDER = 0.06;

/** The ram's two parts, each along +y: the barrel from its foot, and the rod hanging from its eye (the origin). */
function ramParts(L: LauncherSpec, fine: Fine): { barrel: Body; rod: Body } {
  const B = beamOf(L);
  const r = L.rails === 1 ? 0.085 : 0.06;
  const seg = fine === 2 ? 12 : 7;
  const barrel = new Body();
  barrel.turn(V(0, 0, 0), V(0, 1, 0), [[-0.05, 0.001], [-0.05, r * 0.8], [0.08, r], [B.barrel - 0.09, r], [B.barrel - 0.09, r * 1.2], [B.barrel, r * 1.2], [B.barrel, r * 0.6]], seg, DEEP);
  if (fine === 2) barrel.tube([V(r, 0.12, 0), V(r + 0.03, 0.2, 0), V(r + 0.03, B.barrel - 0.2, 0), V(r, B.barrel - 0.12, 0)], 0.013, 5, STEEL);
  const rod = new Body();
  rod.turn(V(0, 0, 0), V(0, -1, 0), [[-0.05, 0.001], [-0.045, r * 0.62], [0.05, r * 0.62], [0.06, r * 0.56]], seg, STEEL);
  rod.shiny(SHINE.rod, () => rod.turn(V(0, 0, 0), V(0, -1, 0), [[0.06, r * 0.56], [B.rod, r * 0.56]], seg, ink(0xb6b8b4)));
  return { barrel, rod };
}

// ------------------------------------------------------------------ all of a site's, instanced

/**
 * (launchers; O-74) A site's launchers' turning parts, every launcher of it: what turns, the launch beams (they turn
 * and tip), the elevating rams, the missiles, each part one instanced mesh a site, an instance a launcher (a rail, for
 * the missiles and the rams), laid by `lay`; and the practice round on its rail apart (it carries the practice's bands
 * and is hidden while it is away). `far` is the practice round as a stroke where it stands at rest, for the far level;
 * `round` is the practice round by itself, its nose at the origin, flying along −z. `aim` lays the guidance radar's
 * aerial (a compass bearing and a nod, rad); `lamp` is where the control cabin's lamp is (scene, m ODN), which the
 * view lights while the site is awake.
 *
 * (sams) The middle level's instances share the near level's matrices: `lay` sets both.
 */
export interface PracticeDrawn {
  site: string;
  root: THREE.Group;
  /** The same launchers, plainer, for the middle level. */
  mid: THREE.Group;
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
  midTris: number;
}

const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
type LauncherPiece = Extract<Piece, { kind: 'launcher' }>;

/** The shapes a site's launchers are drawn from, at one fineness. */
export function launcherShapes(L: LauncherSpec, fine: Fine): Record<'turn' | 'beams' | 'barrel' | 'rod' | 'missile' | 'practice', THREE.BufferGeometry> {
  const ram = ramParts(L, fine);
  return {
    turn: launcherTurn(L, fine).geometry(),
    beams: launcherBeams(L, fine).geometry(),
    barrel: ram.barrel.geometry(),
    rod: ram.rod.geometry(),
    missile: missile(L.missile, fine, false).geometry(),
    practice: missile(L.missile, fine, true).geometry(),
  };
}

const count3 = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;

/**
 * A site's launchers' turning parts (see PracticeDrawn), for launchers `at` (each its place, scene, relative to the
 * site's origin), of spec `L`, laid at rest; drawn plainly until `finer` gives the near level its own shapes.
 */
export function buildLaunchers(pieces: readonly LauncherPiece[], at: readonly THREE.Vector3[], material: THREE.Material): Omit<PracticeDrawn, 'site' | 'aim' | 'lamp'> & { finer(fine: Fine): Iterable<void> } {
  const L = pieces[0]!.spec;
  const M = L.missile;
  const B = beamOf(L);
  const N = pieces.length;
  const practice = Math.max(0, pieces.findIndex((p) => p.practice));
  const offs = railsAcross(L);
  const R0 = offs.length;
  const ahead = M.length - L.tail;
  const root = new THREE.Group();
  const mid = new THREE.Group();
  root.name = 'battery-launchers';
  mid.name = 'battery-launchers-mid';
  const plain = launcherShapes(L, 0);
  // Every part's instances move about the site, a few metres at most: one sphere about them all, for the culling.
  const centre = at.reduce((v, x) => v.add(x), new THREE.Vector3()).multiplyScalar(1 / N);
  const reach = Math.max(...at.map((x) => x.distanceTo(centre))) + M.length + 6;
  const sphere = new THREE.Sphere(centre, reach);
  type Part = 'turn' | 'beams' | 'barrel' | 'rod' | 'missile';
  const part = (key: Part, name: string, n: number, shadow: boolean): THREE.InstancedMesh => {
    const im = new THREE.InstancedMesh(plain[key], material, n);
    im.name = name;
    im.castShadow = shadow;
    im.receiveShadow = true;
    im.boundingSphere = sphere;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(im);
    if (key === 'barrel' || key === 'rod') return im;
    const far = new THREE.InstancedMesh(plain[key], material, n);
    far.name = `${name}-mid`;
    far.castShadow = shadow;
    far.receiveShadow = true;
    far.boundingSphere = sphere;
    far.instanceMatrix = im.instanceMatrix;
    mid.add(far);
    return im;
  };
  const turnI = part('turn', 'battery-cheeks', N, true);
  const beamI = part('beams', 'battery-beams', N, true);
  const barrelI = part('barrel', 'battery-rams', N * R0, false);
  const rodI = part('rod', 'battery-rods', N * R0, false);
  // The missiles: every rail's but the practice round's, one instance each (i * rails + rail, the practice round's left
  // out: `slot`); the practice round on its rail apart.
  const missI = part('missile', 'battery-missiles', N * R0 - 1, true);
  const banded = (name: string): THREE.Mesh => {
    const m = new THREE.Mesh(plain.practice, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    return m;
  };
  const onRail = banded('battery-practice-rail-1');
  const onRailMid = banded('battery-practice-rail-1-mid');
  root.add(onRail);
  mid.add(onRailMid);
  const slot = (i: number, rail: number) => {
    const k = i * R0 + rail;
    const p = practice * R0;
    return k > p ? k - 1 : k;
  };
  const shown = pieces.map(() => offs.map(() => true));
  const laid = pieces.map(() => ({ t: NaN, e: NaN }));
  const T = new THREE.Matrix4();
  const R = new THREE.Matrix4();
  const tip = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const foot = new THREE.Vector3();
  const top = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const holdY = beamUnder(B, -B.hold) - RAM_UNDER;
  const missileAt = (rail: number, out: THREE.Matrix4) => out.copy(tip).multiply(tmp.makeTranslation(offs[rail]!, L.overBeam, -ahead));
  let dirty = true;
  const lay = (i: number, traverse: number, elevation: number) => {
    const l = laid[i]!;
    if (l.t === traverse && l.e === elevation) return;
    l.t = traverse;
    l.e = elevation;
    // The turn: about the launcher's middle on its base; the tip: about the trunnion, by the lift.
    T.makeTranslation(at[i]!.x, at[i]!.y, at[i]!.z).multiply(R.makeRotationY(-traverse));
    turnI.setMatrixAt(i, T);
    tip.copy(T).multiply(tmp.makeTranslation(0, L.pivotH, L.pivotBack)).multiply(R.makeRotationX(elevation));
    beamI.setMatrixAt(i, tip);
    const [s, c] = [Math.sin(elevation), Math.cos(elevation)];
    for (let rail = 0; rail < R0; rail++) {
      // The ram from its foot on the platform to its pin under the beam: the barrel at the one, the rod from the other.
      foot.set(offs[rail]!, B.foot[0], B.foot[1]);
      top.set(offs[rail]!, L.pivotH + holdY * c + B.hold * s, L.pivotBack + holdY * s - B.hold * c);
      q.setFromUnitVectors(UP, dir.copy(top).sub(foot).normalize());
      barrelI.setMatrixAt(i * R0 + rail, tmp.copy(T).multiply(R.compose(foot, q, one)));
      rodI.setMatrixAt(i * R0 + rail, tmp.copy(T).multiply(R.compose(top, q, one)));
      if (i === practice && rail === 0) {
        missileAt(rail, onRail.matrix);
        onRailMid.matrix.copy(onRail.matrix);
        onRail.matrixWorldNeedsUpdate = onRailMid.matrixWorldNeedsUpdate = true;
      } else missI.setMatrixAt(slot(i, rail), shown[i]![rail] ? missileAt(rail, R) : ZERO);
    }
    dirty = true;
  };
  const showRail = (i: number, rail: number, on: boolean) => {
    if (shown[i]![rail] === on) return;
    shown[i]![rail] = on;
    if (i === practice && rail === 0) {
      onRail.visible = onRailMid.visible = on;
      return;
    }
    // Laid again at once, shown or hidden.
    const l = laid[i]!;
    const t = l.t;
    const e = l.e;
    l.t = NaN;
    lay(i, t, e);
  };
  const all = [turnI, beamI, barrelI, rodI, missI];
  const commit = () => {
    if (!dirty) return;
    dirty = false;
    for (const im of all) im.instanceMatrix.needsUpdate = true;
  };
  pieces.forEach((p, i) => lay(i, (p.bearing * Math.PI) / 180, (L.elevation * Math.PI) / 180));
  commit();
  // Far: the practice round as a stroke where it stands at rest (scene axes about the launcher's middle).
  const farBody = new Body();
  const rest = launcherMissiles({ ...pieces[practice]!, at: [0, 0] }, 0)[0]!;
  stroke(farBody, V(rest.tail.e, rest.tail.h, -rest.tail.n), V(rest.nose.e, rest.nose.h, -rest.nose.n), M.boosterD / 2, M.bodyD / 2);
  const far = new THREE.Mesh(farBody.geometry(), material);
  far.name = 'battery-practice-far';
  far.position.copy(at[practice]!);
  // And the round by itself, for its flight: the same shape as the practice round on its rail.
  const round = new THREE.Mesh(plain.practice, material);
  round.name = 'battery-practice-round';
  round.castShadow = false;
  round.visible = false;
  const total = (g: Record<Part | 'practice', THREE.BufferGeometry>, rams: boolean) => N * (count3(g.turn) + count3(g.beams)) + (rams ? N * R0 * (count3(g.barrel) + count3(g.rod)) : 0) + (N * R0 - 1) * count3(g.missile) + count3(g.practice);
  const out = {
    root, mid, practice, count: N, rails: R0, lay, showRail, commit, far, round, onRail,
    railShown: (i: number, rail: number) => shown[i]![rail]!,
    length: M.length,
    tris: total(plain, true),
    midTris: total(plain, false),
    *finer(fine: Fine): Iterable<void> {
      const near = launcherShapes(L, fine);
      yield;
      turnI.geometry = near.turn;
      beamI.geometry = near.beams;
      barrelI.geometry = near.barrel;
      rodI.geometry = near.rod;
      missI.geometry = near.missile;
      onRail.geometry = round.geometry = near.practice;
      out.tris = total(near, true);
    },
  };
  return out;
}

/** A missile as a stroke of four faces, thicker at its tail: the far level's. */
export function stroke(k: Body, tail: THREE.Vector3, nose: THREE.Vector3, r: number, rn: number): void {
  k.tube([tail, nose], [r, rn], 4, MISSILE_FAR);
}
const MISSILE_FAR = ink(0xc6c8c0);
