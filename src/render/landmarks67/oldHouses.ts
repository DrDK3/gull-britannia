import * as THREE from 'three';
import { facingDir, type Kit } from '../landmarks';
import { Front } from './front';
import { Bits } from './close'; // Gull Britannia: (fronts)
import { brackets as curved, closeDoor, closeSash, frameOf, arc } from './trim'; // Gull Britannia: (fronts)
import type { Placed } from './signs';

/**
 * Gull Britannia (the lead, O-11): the fronts of the old houses that keep the town's builder for their walls and roofs
 * (their looks in ./oldtownPlan.ts call these through an extra of kind 'kit'), each drawn after its own list entry:
 * Tudor House and the Shambles on Higher Street, Agincourt House on Lower Street, the Mansion House and the Old Post
 * Office. A front is laid over its wall a hand proud of it: plaster and framing, mullioned lights, sashes in their
 * architraves, bands and cornices are drawing only (the fine kit: flat pieces of two triangles wherever nothing shows
 * of their thickness); an oriel's body and a dormer are solid. Each entry was read for what the house is, and no text,
 * plan or picture of it is copied; every size is an estimate (docs/1967/landmarks-audit.md §14).
 */

/** The street's level at a front, a storey's height, the eaves and the ridge (m above datum). */
export interface FrontLevels {
  datum: number;
  storey: number;
  eaves: number;
  top: number;
}

type Ring = [number, number][];

const OAK = 0x2a211a;
const INFILL = 0xe6dcc4;
const GLASS = 0x1d2731;
const LEADED = 0x2c3840;
const BLIND = 0xcfc8b6;
const SLATE_HUNG = 0x5d6268;
const SLATE = 0x4a4743;
const LEAD = 0x6b6f73;
const JOINERY = 0xf0ece0;
const BATH = 0xd9cfb4;
const LIMESTONE = 0xa9a394;
const RENDER = 0xd9d2c0;
const RUBBLE = 0x857c6f;
const BRICK = 0x8e4a3c;
const DOOR = 0x23303d;

/** A flat piece lying on the front (two triangles): `w` wide and `h` tall from `y` up, `v` proud of the wall. */
function flat(K: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, hex: number): void {
  if (w <= 0 || h <= 0) return;
  K.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), F.m(u, y, v), hex);
}

/** Half a disc on the front, its flat side down at `y`: a round head's glass, or the stone behind it. */
function halfDisc(K: Kit, F: Front, u: number, y: number, v: number, r: number, hex: number): void {
  K.add(new THREE.CircleGeometry(r, 10, 0, Math.PI), F.m(u, y, v), hex);
}

/** A mullioned window of `n` leaded lights in a frame of oak, with a transom when asked. */
function lights(K: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, n: number, transom = false, frame = OAK): void {
  if (w < 0.5 || h < 0.4) return;
  const t = 0.07;
  flat(K, F, u, y, v, w, h, LEADED);
  flat(K, F, u, y, v + 0.02, w, t, frame);
  flat(K, F, u, y + h - t, v + 0.02, w, t, frame);
  for (const s of [-1, 1]) flat(K, F, u + s * (w / 2 - t / 2), y, v + 0.02, t, h, frame);
  for (let i = 1; i < n; i++) flat(K, F, u - w / 2 + (w * i) / n, y, v + 0.02, 0.05, h, frame);
  if (transom) flat(K, F, u, y + h * 0.62, v + 0.02, w, 0.05, frame);
  closeLights(K, F, u, y, v, w, h, n, transom, frame);
}

/** Gull Britannia: (fronts) the near level of leaded lights: the oak frame and mullions as they stand, a moulded sill and head. */
function closeLights(K: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, n: number, transom: boolean, frame: number): void {
  if (!K.close) return;
  const x0 = u - w / 2;
  const x1 = u + w / 2;
  const b = new Bits().box(x0, x0 + 0.08, y, y + h, v, v + 0.11).box(x1 - 0.08, x1, y, y + h, v, v + 0.11).box(x0 - 0.05, x1 + 0.05, y + h - 0.08, y + h + 0.03, v, v + 0.13, true).box(x0 - 0.05, x1 + 0.05, y - 0.05, y + 0.07, v, v + 0.16, true);
  for (let i = 1; i < n; i++) b.box(x0 + (w * i) / n - 0.035, x0 + (w * i) / n + 0.035, y, y + h, v, v + 0.1);
  if (transom) b.box(x0, x1, y + h * 0.62, y + h * 0.62 + 0.07, v, v + 0.1, true);
  b.add(K.close, frameOf(F), frame);
}

/**
 * A square oriel: `w` wide and `out` deep from y0 to y1, `n` lights across its front and one in each return, on shaped
 * brackets. The body with its sill and head is solid; brackets and glazing are drawing only.
 */
function oriel(kit: Kit, F: Front, u: number, y0: number, y1: number, w: number, out: number, n: number, brackets: number, transom = false): void {
  const K = kit.thin;
  F.box(kit, u, y0, out / 2, w, y1 - y0, out, OAK);
  F.box(kit, u, y0 - 0.12, out / 2 + 0.03, w + 0.1, 0.12, out + 0.06, OAK);
  F.box(kit, u, y1, out / 2 + 0.03, w + 0.1, 0.1, out + 0.06, OAK);
  for (let i = 0; i < brackets; i++) {
    const bu = brackets === 1 ? u : u - w / 2 + 0.15 + ((w - 0.3) * i) / (brackets - 1);
    F.box(K, bu, y0 - 0.5, out * 0.3, 0.12, 0.38, out * 0.6, OAK);
  }
  // Gull Britannia: (fronts) near: a moulded sill and cornice, and the brackets' curve.
  if (K.close) {
    new Bits().box(u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.05, y0 + 0.03, out, out + 0.12, true).box(u - w / 2 - 0.12, u + w / 2 + 0.12, y1 + 0.02, y1 + 0.09, out, out + 0.15, true).box(u - w / 2 - 0.08, u + w / 2 + 0.08, y1 - 0.06, y1 + 0.02, out, out + 0.08, true).add(K.close, frameOf(F), OAK);
    curved(K, F, Array.from({ length: brackets }, (_, i) => (brackets === 1 ? u : u - w / 2 + 0.15 + ((w - 0.3) * i) / (brackets - 1))), y0 - 0.1, out, 0.6, OAK, 0.15);
  }
  const gh = y1 - y0 - 0.24;
  lights(K, F, u, y0 + 0.12, out + 0.02, w - 0.16, gh, n, transom);
  for (const s of [-1, 1]) K.add(new THREE.PlaneGeometry(out - 0.12, gh).translate(0, gh / 2, 0), F.m(u + s * (w / 2 + 0.02), y0 + 0.12, out / 2, new THREE.Euler(0, (s * Math.PI) / 2, 0)), LEADED);
}

/** A jetty: a moulded beam across the front at the floor `y`, `out` proud of the wall, on shaped brackets. */
function jetty(K: Kit, F: Front, y: number, out = 0.14): void {
  F.box(K, F.length / 2, y - 0.16, out / 2, F.length, 0.26, out, OAK);
  const n = Math.max(2, Math.round(F.length / 1.5));
  for (let i = 0; i <= n; i++) F.box(K, 0.12 + ((F.length - 0.24) * i) / n, y - 0.46, out * 0.4, 0.12, 0.3, out * 0.8, OAK);
  // Gull Britannia: (fronts) near: the bressumer's two mouldings and the joists' ends over it.
  if (!K.close) return;
  const b = new Bits().box(0, F.length, y + 0.06, y + 0.12, 0.02, out + 0.05, true).box(0, F.length, y - 0.1, y - 0.05, 0.02, out + 0.03, true);
  for (let u = 0.2; u < F.length - 0.1; u += 0.42) b.box(u - 0.06, u + 0.06, y - 0.28, y - 0.16, 0.02, out + 0.02, true);
  b.add(K.close, frameOf(F), OAK);
}

/** A storey of framing over the front from y0 to y1: plaster, studs every `step` m and `rails` rails between. */
function framing(K: Kit, F: Front, y0: number, y1: number, step: number, rails: number, infill = INFILL): void {
  const L = F.length;
  flat(K, F, L / 2, y0, 0.03, L, y1 - y0, infill);
  const n = Math.max(2, Math.round(L / step));
  for (let i = 0; i <= n; i++) flat(K, F, Math.min(L - 0.07, Math.max(0.07, (L * i) / n)), y0, 0.05, 0.13, y1 - y0, OAK);
  for (let j = 1; j <= rails; j++) flat(K, F, L / 2, y0 + ((y1 - y0) * j) / (rails + 1) - 0.06, 0.05, L, 0.12, OAK);
  // Gull Britannia: (fronts) near: the timbers stand a little proud of the plaster, and are pegged at the joints.
  if (!K.close) return;
  const b = new Bits();
  for (let i = 0; i <= n; i++) {
    const u = Math.min(L - 0.07, Math.max(0.07, (L * i) / n));
    b.box(u - 0.065, u + 0.065, y0, y1, 0.03, 0.085);
  }
  for (let j = 1; j <= rails; j++) {
    const y = y0 + ((y1 - y0) * j) / (rails + 1);
    b.box(0, L, y - 0.06, y + 0.06, 0.03, 0.08, true);
  }
  b.add(K.close, frameOf(F), OAK);
}

/** The ends of a house's stone side walls, corbelled out under each jetty. */
function corbels(K: Kit, F: Front, floors: readonly number[]): void {
  for (const y of floors) for (const u of [0.14, F.length - 0.14]) {
    F.box(K, u, y - 0.75, 0.06, 0.28, 0.3, 0.12, RUBBLE);
    F.box(K, u, y - 0.45, 0.09, 0.28, 0.3, 0.18, RUBBLE);
  }
}

/**
 * A sash window in its architrave: `across` by `down` panes, with a stone sill; its head flat, round (a half-round
 * light over the sashes, the architrave carried round it under a keystone) or under a hood with a keystone ('hood').
 * A blind one is a panel in its architrave.
 */
function sash(K: Kit, F: Front, u: number, sill: number, w: number, h: number, across: number, down: number, o: { head?: 'flat' | 'round' | 'hood'; surround?: number; blind?: boolean } = {}): void {
  const sur = o.surround ?? JOINERY;
  const v = 0.03;
  flat(K, F, u, sill - 0.06, v, w + 0.26, h + (o.head === 'round' ? 0.06 : 0.19), sur);
  flat(K, F, u, sill, v + 0.02, w, h, o.blind ? BLIND : GLASS);
  if (o.head === 'round') {
    halfDisc(K, F, u, sill + h, v, w / 2 + 0.13, sur);
    halfDisc(K, F, u, sill + h, v + 0.02, w / 2, o.blind ? BLIND : GLASS);
    // The keystone, with a smaller one each side of it.
    flat(K, F, u, sill + h + w / 2 - 0.04, v + 0.04, 0.16, 0.28, sur);
    for (const s of [-1, 1]) flat(K, F, u + s * 0.17, sill + h + w / 2 - 0.07, v + 0.04, 0.12, 0.22, sur);
    if (!o.blind) flat(K, F, u, sill + h - 0.03, v + 0.04, w, 0.06, sur);
  } else if (o.head === 'hood') {
    flat(K, F, u, sill + h + 0.13, v + 0.04, w + 0.46, 0.12, sur);
    flat(K, F, u, sill + h + 0.08, v + 0.06, 0.18, 0.3, sur);
  }
  if (!o.blind) {
    flat(K, F, u, sill + h / 2 - 0.03, v + 0.04, w, 0.06, sur);
    for (let i = 1; i < across; i++) flat(K, F, u - w / 2 + (w * i) / across, sill, v + 0.04, 0.03, h, sur);
    for (let j = 1; j < down; j++) if (j * 2 !== down) flat(K, F, u, sill + (h * j) / down - 0.015, v + 0.04, w, 0.03, sur);
  }
  F.box(K, u, sill - 0.16, 0.07, w + 0.34, 0.1, 0.14, sur);
  // Gull Britannia: (fronts) near: the architrave and its reveal, the two sashes, the bars, the sill's drip, the hood.
  if (!o.blind) closeSash(K.close, F, u, sill, w, h, across, down, { v, surround: sur, frame: JOINERY, round: o.head === 'round' });
  if (o.head === 'hood' && K.close) new Bits().box(u - w / 2 - 0.23, u + w / 2 + 0.23, sill + h + 0.15, sill + h + 0.22, v, v + 0.17, true).box(u - w / 2 - 0.27, u + w / 2 + 0.27, sill + h + 0.22, sill + h + 0.27, v, v + 0.23, true).box(u - 0.09, u + 0.09, sill + h + 0.02, sill + h + 0.32, v, v + 0.25, true).add(K.close, frameOf(F), sur);
  if (o.head === 'round' && K.close) new Bits().box(u - 0.08, u + 0.08, sill + h + w / 2 - 0.05, sill + h + w / 2 + 0.25, v, v + 0.15, true).add(K.close, frameOf(F), sur);
}

/** A doorway: a panelled door under a round fanlight, or under a plain overlight, in its architrave. */
function doorway(K: Kit, F: Front, u: number, y: number, w: number, h: number, round: boolean, door = DOOR, surround = JOINERY): void {
  flat(K, F, u, y, 0.03, w + 0.28, h + (round ? 0 : 0.5), surround);
  flat(K, F, u, y, 0.05, w, h, door);
  for (const s of [-1, 1]) for (const k of [0.12, 0.56]) flat(K, F, u + (s * w) / 4, y + h * k, 0.07, w * 0.3, h * 0.32, 0x1a242e);
  if (round) {
    halfDisc(K, F, u, y + h, 0.03, w / 2 + 0.14, surround);
    halfDisc(K, F, u, y + h + 0.04, 0.05, w / 2 - 0.02, GLASS);
    flat(K, F, u, y + h + w / 2 - 0.02, 0.07, 0.18, 0.3, surround);
  } else flat(K, F, u, y + h + 0.06, 0.05, w, 0.36, GLASS);
  // Gull Britannia: (fronts) near: panels, furniture, a step, and the head: a fanlight's bars or an overlight's frame.
  if (!K.close) return;
  closeDoor(K.close, F, u, y, w, h, door, { rows: [[0.08, 0.4], [0.5, 0.92]], ...(round ? {} : { surround, overlight: 0.44 }), step: 0.12 });
  if (!round) return;
  const M = frameOf(F);
  const r = w / 2;
  new Bits().box(u - r - 0.14, u - r, y, y + h, 0.02, 0.13).box(u + r, u + r + 0.14, y, y + h, 0.02, 0.13).run(arc(u, y + h, w + 0.14, r + 0.069, 12), 0.14, 0.02, 0.13).box(u - 0.09, u + 0.09, y + h + r - 0.02, y + h + r + 0.28, 0.03, 0.18, true).add(K.close, M, surround);
  const f = new Bits().box(u - r, u + r, y + h - 0.02, y + h + 0.05, 0.04, 0.11, true);
  for (let i = 1; i < 6; i++) f.rod([u, y + h + 0.05, 0.075], [u - Math.cos((i * Math.PI) / 6) * (r - 0.02), y + h + 0.04 + Math.sin((i * Math.PI) / 6) * (r - 0.03), 0.075], 0.014);
  f.run(arc(u, y + h + 0.04, r * 0.7, r * 0.349, 6), 0.03, 0.05, 0.09).add(K.close, M, JOINERY);
}

/**
 * Tudor House, No. 5 Higher Street (list entry 1209616): a one-bay ornamental front of about 1635, three storeys
 * and an attic, jettied at each floor between side walls corbelled out: small-panel framing on the first and second
 * floors, a continuous range of first-floor lights with a wide central oriel on five brackets, two smaller oriels
 * above under one slated lean-to, and the slate-hung attic's three-light casement under a gable carried forward on
 * brackets. The shop floor is the wall's own.
 */
export function tudorHouseFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const [a, b] = facingDir(ring, 270, 60);
  const F = new Front(a, b);
  const K = kit.thin;
  const L = F.length;
  const f1 = lv.datum + lv.storey;
  const f2 = f1 + lv.storey;
  framing(K, F, f1, f2, 0.62, 2);
  framing(K, F, f2, lv.eaves, 0.62, 2);
  jetty(K, F, f1);
  jetty(K, F, f2);
  corbels(K, F, [f1, f2]);
  // The carved fascia under the gable, and the brackets against the party walls that carry the gable forward.
  F.box(K, L / 2, lv.eaves - 0.2, 0.09, L, 0.26, 0.18, OAK);
  for (const u of [0.3, L - 0.3]) F.box(K, u, lv.eaves - 0.8, 0.2, 0.16, 0.6, 0.4, OAK);
  const ow = Math.min(4.4, L - 2.6);
  oriel(kit, F, L / 2, f1 + 0.8, f1 + 2.3, ow, 0.5, 10, 5, true);
  const side = (L - ow) / 2 - 0.5;
  for (const s of [-1, 1]) lights(K, F, L / 2 + s * (ow / 2 + 0.15 + side / 2), f1 + 1.15, 0.07, side, 1.15, Math.max(2, Math.round(side / 0.45)));
  const ou = [L * 0.27, L * 0.73];
  for (const u of ou) oriel(kit, F, u, f2 + 0.85, f2 + 2.0, 1.9, 0.36, 4, 2);
  // The lean-to of slate the two share.
  kit.add(new THREE.BoxGeometry(ou[1]! - ou[0]! + 2.2, 0.08, 0.6).translate(0, 0, 0.3), F.m(L / 2, f2 + 2.34, 0, new THREE.Euler(0.42, 0, 0)), SLATE);
  lights(K, F, L / 2, lv.eaves + 0.5, 0.15, 1.5, 0.85, 3);
}

/**
 * The Shambles, No. 1 Higher Street (list entry 1292572): the jettied front of an early C17 merchant's house between
 * thick side walls corbelled out at each floor: a rendered shop floor (the wall's own), small-panel framing each side of
 * a first-floor oriel of six lights, slender close studding on the second floor with a casement where each of its two
 * small oriels was. The side to Smith Street is blind render over rubble as far as the later back part.
 */
export function shamblesFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const [a, b] = facingDir(ring, 270, 60);
  const F = new Front(a, b);
  const K = kit.thin;
  const L = F.length;
  const f1 = lv.datum + lv.storey;
  const f2 = f1 + lv.storey;
  framing(K, F, f1, f2, 0.62, 2);
  framing(K, F, f2, lv.eaves, 0.32, 0);
  jetty(K, F, f1);
  jetty(K, F, f2);
  corbels(K, F, [f1, f2]);
  oriel(kit, F, L / 2, f1 + 0.8, f1 + 2.25, Math.min(3.6, L - 3), 0.45, 6, 4, true);
  for (const f of [0.25, 0.75]) lights(K, F, L * f, f2 + 0.95, 0.07, 1.3, 1.1, 3);
  // The side wall: blind, rendered.
  const [sa, sb] = facingDir(ring, 0, 40);
  const S = new Front(sa, sb);
  flat(K, S, S.length / 2, lv.datum - 2.2, 0.03, S.length, lv.eaves - lv.datum + 2.2, RENDER);
}

/**
 * Agincourt House, No. 27 Lower Street (list entry 1209713): a merchant's house rebuilt in the mid C17 and restored in
 * 1930-40: the first floor jettied deep on the corbelled ends of its stone side walls, over a crossbeam on two posts
 * (the shop floor is the wall's own); exposed framing on the first floor with two mullioned and transomed windows; the
 * second floor hung with slate, with two oriels; a flat-roofed dormer on a roof that runs with the street.
 */
export function agincourtFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const [a, b] = facingDir(ring, 90, 40);
  const F = new Front(a, b);
  const K = kit.thin;
  const L = F.length;
  const f1 = lv.datum + lv.storey;
  const f2 = f1 + lv.storey;
  framing(K, F, f1, f2, 0.62, 2);
  flat(K, F, L / 2, f2, 0.03, L, lv.eaves - f2, SLATE_HUNG);
  // The deep jetty: joist ends over a carved crossbeam, and the two posts under it.
  jetty(K, F, f1, 0.3);
  F.box(K, L / 2, f1 - 0.52, 0.2, L - 0.5, 0.2, 0.16, OAK);
  for (const f of [0.34, 0.66]) F.box(K, L * f, lv.datum, 0.2, 0.2, f1 - 0.52 - lv.datum, 0.2, OAK);
  corbels(K, F, [f1]);
  F.box(K, L / 2, f2 - 0.1, 0.05, L, 0.14, 0.1, OAK);
  for (const f of [0.27, 0.73]) lights(K, F, L * f, f1 + 0.95, 0.07, 1.9, 1.35, 4, true);
  for (const f of [0.27, 0.73]) oriel(kit, F, L * f, f2 + 0.8, Math.min(f2 + 2.0, lv.eaves - 0.3), 1.7, 0.36, 4, 2);
  // The dormer: a box of slate-hung timber under a lead flat, a three-light casement in its face.
  const dw = 2.2;
  F.box(kit, L / 2, lv.eaves + 0.3, -1.5, dw, 1.2, 1.8, SLATE_HUNG);
  F.box(kit, L / 2, lv.eaves + 1.5, -1.45, dw + 0.2, 0.08, 2.0, LEAD);
  lights(K, F, L / 2, lv.eaves + 0.55, -0.58, dw - 0.4, 0.8, 3, false, JOINERY);
}

/**
 * The Mansion House (list entry 1197496): a town house of 1736, three storeys and a symmetrical front of five
 * windows in plaster lined out as ashlar: a round-headed doorway between side lights, round-headed ground-floor
 * sashes in moulded architraves with triple keystones, a plat band at the first floor, the first floor's tall sashes
 * (the left two blind) and the second floor's short ones, plain eaves under a hipped roof.
 */
export function mansionHouseFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const [a, b] = facingDir(ring, 180, 40);
  const F = new Front(a, b);
  const K = kit.thin;
  const L = F.length;
  const f0 = lv.datum;
  const f1 = f0 + lv.storey;
  const f2 = f1 + lv.storey;
  // The plinth, the plat band, the eaves, and the plaster's lines.
  flat(K, F, L / 2, f0 - 0.6, 0.03, L, 1.0, 0xcfc8b6);
  F.box(K, L / 2, f1 - 0.14, 0.04, L, 0.24, 0.08, JOINERY);
  F.box(K, L / 2, lv.eaves - 0.3, 0.07, L + 0.3, 0.3, 0.16, JOINERY);
  for (let y = f0 + 0.8; y < lv.eaves - 0.5; y += 0.45) if (Math.abs(y - f1) > 0.3) flat(K, F, L / 2, y, 0.015, L, 0.02, 0xcbc4b1);
  const bays = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => L * f);
  for (const [i, u] of bays.entries()) {
    if (i !== 2) sash(K, F, u, f0 + 0.9, 1.05, 1.35, 3, 4, { head: 'round' });
    sash(K, F, u, f1 + 0.75, 1.05, 1.75, 2, 4, { blind: i < 2 });
    sash(K, F, u, f2 + 0.8, 1.0, 1.2, 2, 2);
  }
  // The doorway: steps, a panelled door under a radial fanlight, and a side light each side over rusticated plaster
  // and under its own cornice.
  const du = bays[2]!;
  F.box(K, du, f0 - 0.1, 0.3, 2.0, 0.25, 0.6, 0x9a958a);
  doorway(K, F, du, f0 + 0.15, 1.15, 2.1, true, 0x1f2a24);
  for (const s of [-1, 1]) {
    const u = du + s * 1.02;
    flat(K, F, u, f0 + 0.15, 0.03, 0.56, 0.8, 0xd3ccb9);
    for (const dy of [0.25, 0.52]) flat(K, F, u, f0 + 0.15 + dy, 0.05, 0.56, 0.03, 0xb9b29f);
    flat(K, F, u, f0 + 1.0, 0.05, 0.4, 1.2, GLASS);
    for (const k of [1, 2, 3]) flat(K, F, u, f0 + 1.0 + k * 0.3 - 0.015, 0.07, 0.4, 0.03, JOINERY);
    flat(K, F, u, f0 + 1.0, 0.07, 0.03, 1.2, JOINERY);
    F.box(K, u, f0 + 2.25, 0.05, 0.62, 0.1, 0.1, JOINERY);
  }
}

/**
 * The Old Post Office, No. 9 South Embankment (list entry 1197576): a three-storey Italianate front of four windows
 * in red brick on a limestone base, with Bath stone surrounds, hood moulds and keystones: round heads on the ground
 * and second floors and low arches on the first, a round-headed doorway at the left end, strings at the sills, quoins
 * at each end, a deep cornice and a low brick parapet with a stone coping. The roof runs with the street, and the
 * south side is rendered, with two large sashes.
 */
export function oldPostOfficeFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const [a, b] = facingDir(ring, 90, 40);
  const F = new Front(a, b);
  const K = kit.thin;
  const L = F.length;
  const f0 = lv.datum;
  const f1 = f0 + lv.storey;
  const f2 = f1 + lv.storey;
  // The limestone base and its chamfered plinth; the strings; the quoins.
  flat(K, F, L / 2, f0 - 0.8, 0.03, L, 1.5, LIMESTONE);
  F.box(K, L / 2, f0 + 0.7, 0.03, L, 0.12, 0.06, BATH);
  for (const y of [f1 + 0.62, f2 + 0.62]) F.box(K, L / 2, y, 0.04, L, 0.16, 0.08, BATH);
  let k = 0;
  for (let y = f0 + 0.85; y < lv.eaves - 0.75; y += 0.36, k++) for (const end of [0, 1]) {
    const w = k % 2 === 0 ? 0.56 : 0.36;
    flat(K, F, end ? L - w / 2 : w / 2, y, 0.03, w, 0.3, BATH);
  }
  // The cornice, the parapet and its coping.
  F.box(K, L / 2, lv.eaves - 0.4, 0.16, L + 0.34, 0.14, 0.32, BATH);
  F.box(K, L / 2, lv.eaves - 0.26, 0.2, L + 0.42, 0.26, 0.4, BATH);
  F.box(K, L / 2, lv.eaves, 0, L, 0.6, 0.24, BRICK);
  F.box(K, L / 2, lv.eaves + 0.6, 0, L + 0.1, 0.1, 0.36, BATH);
  const bays = [0.125, 0.375, 0.625, 0.875].map((f) => L * f);
  for (const [i, u] of bays.entries()) {
    if (i === 0) doorway(K, F, u, f0 + 0.1, 1.15, 2.15, true, 0x2a1f1a, BATH);
    else sash(K, F, u, f0 + 0.95, 1.1, 1.3, 1, 2, { head: 'round', surround: BATH });
    sash(K, F, u, f1 + 0.8, 1.1, 1.7, 1, 2, { head: 'hood', surround: BATH });
    sash(K, F, u, f2 + 0.8, 1.05, 1.1, 1, 2, { head: 'round', surround: BATH });
  }
  // The rendered south side: the wall and its gable under the render, and two large sashes.
  const [sa, sb] = facingDir(ring, 180, 40);
  const S = new Front(sa, sb);
  const SL = S.length;
  const side = new THREE.Shape([new THREE.Vector2(-SL / 2, 0), new THREE.Vector2(SL / 2, 0), new THREE.Vector2(SL / 2, lv.eaves - f0 + 0.8), new THREE.Vector2(0, lv.top - f0 + 0.8), new THREE.Vector2(-SL / 2, lv.eaves - f0 + 0.8)]);
  K.add(new THREE.ShapeGeometry(side), S.m(SL / 2, f0 - 0.8, 0.03), RENDER);
  for (const f of [0.35, 0.68]) sash(K, S, SL * f, f1 + 0.7, 1.5, 2.0, 2, 2, { head: 'hood' });
}

/** Gull Britannia: (the lead, O-104) the Old Post Office's board: its words, its field (m) and its foot over the street's level. */
export const POST_OFFICE_BOARD = { text: 'POST OFFICE', w: 2.6, h: 0.34, foot: 3.07 } as const;

/**
 * Gull Britannia: (the lead, O-104; docs/1967/buildings-record.md R-24) the house was built as the town's post office
 * and no source has it closed by June 1967 (inferred, not read: decision D346), so it says what it is: a red board
 * with cream letters between the heads of the ground floor and the first floor's string, clear of the keystones, and
 * a posting box let into the wall between the doorway and the first window. No crown, no cypher and no mark of the
 * real service (CLAUDE.md rule 3). Drawing only, and flat pieces but for the box's body: the landmarks' triangles are
 * ten under their cap (tests/gull/landmarks67.test.ts).
 */
export function postOfficeBoard(kit: Kit, ring: Ring, lv: FrontLevels, signs: Placed[]): void {
  const [a, b] = facingDir(ring, 90, 40);
  const F = new Front(a, b);
  const K = kit.thin;
  const L = F.length;
  const f0 = lv.datum;
  const B = POST_OFFICE_BOARD;
  const RED = 0xa3271f;
  flat(K, F, L / 2, f0 + B.foot, 0.085, B.w + 0.12, B.h + 0.08, 0x6f1a15);
  signs.push({ spec: { lines: [{ text: B.text, size: 1, font: 'serif' }], fg: '#f3e9c6', bg: '#a3271f', edge: true, w: B.w, h: B.h }, m: F.m(L / 2, f0 + B.foot + (B.h + 0.08) / 2, 0.087) });
  // The posting box: its plate, the mouth under a hood, and the white card of the collections (no letters at this size).
  const u = L * 0.25;
  F.box(K, u, f0 + 0.86, 0.06, 0.42, 0.62, 0.05, RED);
  flat(K, F, u, f0 + 1.285, 0.088, 0.3, 0.05, 0x6f1a15);
  flat(K, F, u, f0 + 1.24, 0.088, 0.24, 0.035, 0x120d0b);
  flat(K, F, u, f0 + 0.98, 0.088, 0.2, 0.14, 0xe9e4d4);
}
