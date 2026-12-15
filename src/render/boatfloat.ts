import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// Gull Britannia (agent water2): the boats' contact with the water.
import { ContactSkirts } from './afloat/skirt';
import { Batches } from './batch'; // Gull Britannia (agent budget)
import { Kit as LKit } from './landmarks';
import { Kit, VMAT, hull, place, type Hull } from './vessels';
import type { QuayWall } from '../sim/env/quays';
import { hullSamples, hullsOverlap } from '../gull/view/river1967';
import { BOATFLOAT_BRIDGE, BOATFLOAT_SLIP, BOATFLOAT_STEPS, BOATFLOAT_WALLS, boatfloatDepth, boatfloatKeepClear, floatWall, onFloatWall, slipHeight, type FloatWall } from './boatfloatPlan';

/**
 * The Boatfloat, Dartmouth: the walled basin behind the South Embankment where small boats lie. Its plan (the four
 * straight walls of a trapezoid, the slip down the east side, the steps on the west, the bridge to the river) is in
 * src/render/boatfloatPlan.ts, with what it rests on. As the owner's photographs of 12 Nov 2026 show it: stone walls
 * green with weed below high water, iron ladders down them, black railings along the top, and the basin full of small
 * boats - launches and dinghies under canvas covers (Gull Britannia: 1967's wooden boats) - lying close along the
 * walls, afloat at high water and on the mud at low.
 *
 * The walls are the town's quay walls (the plan's, src/app/geoLoader.ts `townQuays`); the boats, the railing, the
 * ladders, the slip, the steps and the bridge's girders are added here. The number of boats, their sizes and colours
 * are estimates (E). No boat can reach the basin: the bridge's opening is drawn on the two wall faces.
 */

interface Slot {
  e: number;
  n: number;
  heading: number;
  // Gull Britannia: how far she lies over on her bilge when the tide has left her (rad, either way).
  heel: number;
  bed: number;
  obj: THREE.Object3D;
  length: number;
  beam: number;
  /** Gull Britannia (agent closeup): where her painter is made fast aboard (her frame), and its ring (e, n, m ODN). */
  tie: [number, number, number];
  ring: [number, number, number];
}

/*
 * Gull Britannia (agent closeup): the boats of a drying harbour in 1967, of several kinds (fresh-eyes review R-13:
 * "dinghies are one hull shape, repeated, nose to the wall all round... plain hull shapes with flat tops"): open
 * clinker boats (a 12 ft rowing dinghy, a smaller tender) with their insides, thwarts, bottom boards, oars shipped,
 * rowlocks and a bailer; a flat punt; launches under ridged canvas covers lashed down; a cuddy launch. They lie in
 * runs: stern to the wall, bows to the wall, or alongside it, each on a painter to a ring in the wall
 * (docs/1967/closeup.md).
 */
type BoatKind = 'launch' | 'dinghy' | 'tender' | 'punt' | 'cuddy';
const SMALL_BOATS: { length: number; beam: number; kind: BoatKind }[] = [
  { length: 5.2, beam: 2.0, kind: 'launch' },
  { length: 3.66, beam: 1.5, kind: 'dinghy' },
  { length: 2.6, beam: 1.3, kind: 'tender' },
  { length: 6.0, beam: 2.3, kind: 'cuddy' },
  { length: 3.8, beam: 1.2, kind: 'punt' },
  { length: 4.2, beam: 1.7, kind: 'launch' },
  { length: 3.4, beam: 1.45, kind: 'dinghy' },
  { length: 2.4, beam: 1.2, kind: 'tender' },
];
// Gull Britannia: 1967's canvas: buff, tan and dark green (docs/1967/afloat.md); no blue plastic covers.
const COVERS = [0xc9b98f, 0x9c8a62, 0x3b4a3a, 0xb7a57a, 0x5a5440];
/** Gull Britannia: painted and varnished wooden hulls of the 1960s: white, varnish, dark green, red-brown, dark blue. */
const HULLS = [0xeeece4, 0x8a5a32, 0x3b5d3a, 0xeeece4, 0x6b2a20, 0x1f3550, 0x8a5a32];
const VARNISH = 0xa8784a;
const BOARDS = 0x8d6f4c;
const THWART = 0xb48a5a;
const DARK = 0x2e2418;
/** Half a colour (a darker shade of it). */
const shade = (c: number, k = 0.55) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);

/** Segments of each painter line. */
const PAINTER_SEG = 4;

// The Dorothy May's rows in the middle (File 3), and the plan's slip, steps and channel.
const KEEP_CLEAR = [{ id: 'middle', e: -314.5, n: 392, heading: Math.PI / 2, length: 30, beam: 31 }, ...boatfloatKeepClear()];

/** A thin band along a line of points (the lands of the planking, a gunwale), facing outwards from x = 0. */
function band(kit: Kit, pts: readonly THREE.Vector3[], h: number, colour: number): void {
  const pos: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    const out = Math.sign(p.x) || 1;
    // The band's foot is tucked in a little: it reads as the shadowed edge of the plank above.
    pos.push(p.x, p.y + h / 2, p.z, p.x - out * h * 0.6, p.y - h / 2, p.z);
    if (i > 0) {
      const a = (i - 1) * 2;
      if (out > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  kit.add(g, VMAT.paint, colour);
}

/** A ridged canvas cover over an open boat from z0 to z1 (bow to stern), lashed down at a few places. */
function cover(kit: Kit, h: Hull, z0: number, z1: number, ridge: number, colour: number): void {
  const n = 10;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    const t = i / n;
    // Higher in the middle, the canvas sagging a little between the crutches (every other station).
    const rh = ridge * (0.55 + 0.45 * Math.sin(Math.PI * t)) - (i % 2 ? 0.035 : 0);
    const y = h.sheer(z) + 0.02;
    const x = h.half(z) + 0.035;
    pos.push(-x, y - 0.04, z, 0, y + rh, z, x, y - 0.04, z);
    if (i > 0) {
      const a = (i - 1) * 3;
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  // The ends: down from the ridge to the sheer.
  idx.push(0, 1, 2, n * 3, n * 3 + 2, n * 3 + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  kit.add(g, VMAT.canvas, colour);
  // Lashings over it, darker, and a hem along each side.
  for (const f of [0.22, 0.5, 0.78]) {
    const z = z0 + (z1 - z0) * f;
    const rh = ridge * (0.55 + 0.45 * Math.sin(Math.PI * f));
    const y = h.sheer(z) + 0.02;
    const x = h.half(z) + 0.04;
    kit.rod(new THREE.Vector3(-x, y - 0.06, z), new THREE.Vector3(0, y + rh + 0.008, z), 0.008, VMAT.paint, 0x3a3428, 3);
    kit.rod(new THREE.Vector3(0, y + rh + 0.008, z), new THREE.Vector3(x, y - 0.06, z), 0.008, VMAT.paint, 0x3a3428, 3);
  }
  for (const sd of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const z = z0 + ((z1 - z0) * i) / 6;
      pts.push(new THREE.Vector3(sd * (h.half(z) + 0.036), h.sheer(z) - 0.03, z));
    }
    band(kit, pts, 0.05, shade(colour, 0.7));
  }
}

/** The inside of an open boat: thwarts, bottom-board battens, rowlocks, oars shipped, a bailer and the painter coiled. */
function openBoat(kit: Kit, h: Hull, L: number, beam: number, i: number, punt: boolean): void {
  const thwarts = punt ? [0] : L > 3 ? [-0.75, 0.2, 1.05] : [-0.35, 0.6];
  for (const z of thwarts) {
    const y = h.sheer(z) - 0.15;
    kit.box(h.deckHalf(z) * 2 - 0.02, 0.035, 0.22, VMAT.paint, THWART, 0, y, z);
    // A knee each side under it.
    for (const sd of [-1, 1]) kit.box(0.04, 0.12, 0.05, VMAT.paint, VARNISH, sd * (h.deckHalf(z) - 0.03), y + 0.07, z);
  }
  if (!punt) {
    // The stern sheets: a seat across the stern.
    const zs = L / 2 - 0.42;
    kit.box(h.deckHalf(zs) * 2 - 0.04, 0.03, 0.5, VMAT.paint, THWART, 0, h.sheer(zs) - 0.17, zs);
  }
  // Bottom boards: battens along them.
  for (const x of [-0.18, 0, 0.18]) kit.box(0.04, 0.018, L * 0.55, VMAT.paint, DARK, x * beam, h.deck(0.2) + 0.01, 0.2);
  // The rowlocks on the gunwale abreast of the rowing thwart (a U on a shank).
  const zr = (thwarts.length > 2 ? thwarts[1]! : thwarts[0]!) + 0.32;
  if (!punt)
    for (const sd of [-1, 1]) {
      const x = sd * (h.deckHalf(zr) + 0.02);
      const y = h.sheer(zr) + 0.02;
      kit.box(0.012, 0.06, 0.012, VMAT.paint, 0x8a7246, x, y + 0.02, zr - 0.025);
      kit.box(0.012, 0.06, 0.012, VMAT.paint, 0x8a7246, x, y + 0.02, zr + 0.025);
      kit.box(0.014, 0.012, 0.064, VMAT.paint, 0x8a7246, x, y - 0.005, zr);
    }
  // Oars shipped: laid fore and aft on the thwarts, blades forward (a quant pole in the punt).
  const oar = punt ? L * 0.95 : Math.min(L * 0.72, 2.6);
  const yo = h.sheer(0.2) - 0.11;
  for (const sd of punt ? [0.2] : [-0.22, 0.2]) {
    const zA = 0.25 + oar / 2;
    const zB = 0.25 - oar / 2;
    kit.rod(new THREE.Vector3(sd, yo, zA), new THREE.Vector3(sd * 1.05, yo, zB + (punt ? 0 : 0.5)), punt ? 0.022 : 0.025, VMAT.paint, 0xc7a676, 5);
    if (!punt) kit.box(0.13, 0.012, 0.5, VMAT.paint, i % 3 ? 0xc7a676 : 0xe9e4d6, sd * 1.05, yo, zB + 0.25);
  }
  // A bailer on the boards, and the painter coiled forward.
  const zb = L / 2 - 0.8;
  kit.add(new THREE.CylinderGeometry(0.07, 0.06, 0.1, 8, 1), VMAT.paint, 0x8c9196, place(-0.15 * beam, h.deck(zb) + 0.06, zb));
  const zc = -L / 2 + (punt ? 0.4 : 0.55);
  kit.add(new THREE.TorusGeometry(0.1, 0.014, 3, 10).rotateX(Math.PI / 2), VMAT.paint, 0xc9b88a, place(0.05, h.deck(zc) + 0.03, zc));
}

/** A small boat lying in the basin: an open dinghy or tender, a punt, a launch under a cover, or a cuddy launch. */
export function smallBoat(i: number): THREE.Group {
  // Gull Britannia: wooden boats of 1967, round-bilged and painted or varnished, with the lands of clinker planking
  // on the dinghies and launches, canvas covers, a varnished cuddy (no glass-fibre, no blue covers).
  const spec = SMALL_BOATS[i % SMALL_BOATS.length]!;
  const kit = new Kit();
  const hullColour = HULLS[i % HULLS.length]!;
  const open = spec.kind === 'dinghy' || spec.kind === 'tender' || spec.kind === 'punt';
  const punt = spec.kind === 'punt';
  const varnished = hullColour === 0x8a5a32;
  const form = open
    ? { freeboard: punt ? 0.32 : 0.4, draft: punt ? 0.1 : 0.2, bulwark: punt ? 0.26 : 0.36, camber: 0.01, sheerBow: punt ? 0.04 : 0.16, sheerStern: 0.05, stemRake: 0.18, entry: spec.kind === 'tender' ? 0.3 : 0.42, transom: spec.kind === 'tender' ? 0.82 : 0.68, deadrise: 0.3, pontoon: punt }
    : { freeboard: 0.55, draft: 0.35, sheerBow: 0.2, sheerStern: 0.06, stemRake: 0.25, entry: 0.42, transom: 0.7, deadrise: 0.35 };
  const h = hull(kit, {
    length: spec.length,
    beam: spec.beam,
    ...form,
    colours: { bottom: 0x7a2420, boot: 0x1d1f22, topsides: hullColour, deck: open ? BOARDS : 0xb59d78, stripe: 0xb08a5a, bulwarkInside: varnished || i % 2 ? VARNISH : 0xd8d2c2 },
    stripe: [0.08, 0],
    stations: 12,
    sections: 6,
  });
  const L = spec.length;
  // The lands of the clinker planking (not on the punt, planked flush, or the carvel cuddy), and the rubbing strake.
  const land = varnished ? 0x5e3c20 : shade(hullColour, 0.62);
  for (const sd of [-1, 1]) {
    if (!punt && spec.kind !== 'cuddy') for (const u of [0.5, 0.64, 0.78, 0.9]) band(kit, h.along(u, sd, 0.004, 0.04, 0.97, 10), 0.016, land);
    band(kit, h.along(1, sd, 0.012, 0.01, 0.99, 12), 0.045, varnished ? 0x4e321b : VARNISH);
  }
  const coverColour = COVERS[i % COVERS.length]!;
  if (open) openBoat(kit, h, L, spec.beam, i, punt);
  else if (spec.kind === 'launch') {
    // A ridged canvas cover over the open boat, lashed; a small inboard's exhaust at the transom.
    cover(kit, h, -L / 2 + 0.25, L / 2 - 0.12, spec.beam * 0.22, coverColour);
    kit.box(0.12, 0.12, 0.2, VMAT.paint, 0x2b2b2b, 0.3, h.deck(L / 2) - 0.25, L / 2 - 0.05);
  } else {
    kit.box(spec.beam - 0.6, 0.6, L * 0.35, VMAT.paint, 0x8a5a32, 0, h.deck(-0.4) + 0.3, -0.4);
    kit.box(spec.beam - 0.5, 0.06, L * 0.37, VMAT.paint, 0xe9e4d6, 0, h.deck(-0.4) + 0.62, -0.4);
    // Two small round ports each side of the cuddy, and its cockpit under a cover.
    for (const sd of [-1, 1]) for (const z of [-0.75, -0.2]) kit.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8).rotateZ(Math.PI / 2), VMAT.paint, 0x1d242b, place(sd * ((spec.beam - 0.6) / 2 + 0.005), h.deck(-0.4) + 0.38, z));
    cover(kit, h, L * 0.02, L / 2 - 0.15, spec.beam * 0.16, coverColour);
  }
  const g = new THREE.Group();
  g.add(kit.build('boatfloat-boat'));
  return g;
}

/** Where a wall's railing runs (metres along it): left open at the head of the slip and of the steps. */
function railRuns(w: FloatWall): [number, number][] {
  if (w.side === 'north') return [[0, w.len - BOATFLOAT_SLIP.width - 0.3]];
  if (w.side === 'west') return [[0, BOATFLOAT_STEPS.landing + 0.1], [BOATFLOAT_STEPS.s1 - 0.1, w.len]];
  return [[0, w.len]];
}

/** Where a wall's iron ladders are (metres along it): clear of the slip, the bridge and the steps. */
function ladderAt(w: FloatWall): number[] {
  if (w.side === 'north') return [w.len * 0.3, w.len * 0.72];
  if (w.side === 'east') return [w.len * 0.56, w.len * 0.86];
  if (w.side === 'south') return [w.len * 0.5];
  return [w.len * 0.25, w.len * 0.8];
}

const STONE = 0x8d8578;
const STONE_WET = 0x4f5340;
/** Below this (m ODN) the stone is wet and weedy, as the walls are (src/render/quays.ts). */
const WEED_ODN = 2.0;

/**
 * A block of stone against a wall: from `sA` to `sB` along it and `o0` to `o1` out from its face, its top falling from
 * `hA` to `hB`, its sides down to `base`. Every face is drawn (it stands in the open on the mud at low water).
 */
function block(kit: LKit, w: FloatWall, sA: number, sB: number, o0: number, o1: number, hA: number, hB: number, base: number, hex: number): void {
  const at = (s: number, o: number, h: number): [number, number, number] => {
    const [e, n] = onFloatWall(w, s, o);
    return [e, h, -n];
  };
  const tri: number[] = [];
  // Seen from outside, each quad's corners go round anticlockwise.
  const quad = (p: number[], q: number[], r: number[], t: number[]) => tri.push(...p, ...q, ...r, ...p, ...r, ...t);
  const a0 = at(sA, o0, hA), a1 = at(sA, o1, hA), b0 = at(sB, o0, hB), b1 = at(sB, o1, hB);
  const a0b = at(sA, o0, base), a1b = at(sA, o1, base), b0b = at(sB, o0, base), b1b = at(sB, o1, base);
  const g = new THREE.BufferGeometry();
  quad(a0, a1, b1, b0); // the top
  quad(a1, a1b, b1b, b1); // the side out in the basin
  quad(a0, b0, b0b, a0b); // the side at the wall
  quad(a0, a0b, a1b, a1); // the end at sA
  quad(b0, b1, b1b, b0b); // the end at sB
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  // The winding above is for a wall whose basin side is on the right of its direction; computeVertexNormals follows it.
  kit.add(g, new THREE.Matrix4(), hex);
}

/**
 * The Boatfloat's dressing. `riverWalls` are all the town's quay walls (for the bridge's opening on the river face),
 * `ground` the bed as it is drawn (m ODN). Boats go in `floating` (the water at y = 0), the rest in `fixed` (m ODN).
 */
export class Boatfloat {
  readonly fixed = new THREE.Group();
  readonly floating = new THREE.Group();
  private readonly slots: Slot[] = [];
  private readonly batches: Batches;
  /** Gull Britannia (agent water2): where each boat afloat meets the water (src/render/afloat/skirt.ts). */
  private readonly skirts: ContactSkirts;

  constructor(riverWalls: readonly QuayWall[], ground: (e: number, n: number) => number) {
    this.fixed.name = 'boatfloat';
    this.floating.name = 'boatfloat-boats';
    const kit = new LKit();
    const rings: { e: number; n: number; h: number; brg: number }[] = [];
    let k = 0;
    for (const w of BOATFLOAT_WALLS) {
      const { ue, un, re, rn, len } = w;
      const [e0, n0] = w.a;
      const brg = (Math.atan2(ue, un) * 180) / Math.PI;
      // Black railing along the top, set back 0.3 m: posts every 2 m or so, a top rail and a middle rail.
      for (const [s0, s1] of railRuns(w)) {
        const [me, mn] = onFloatWall(w, (s0 + s1) / 2, -0.3);
        kit.box(me, w.top + 1.0, mn, 0.06, 0.06, s1 - s0, brg, 0x15171a);
        kit.box(me, w.top + 0.5, mn, 0.04, 0.04, s1 - s0, brg, 0x15171a);
        const posts = Math.max(1, Math.round((s1 - s0) / 2));
        for (let i = 0; i <= posts; i++) {
          const [pe, pn] = onFloatWall(w, s0 + ((s1 - s0) * i) / posts, -0.3);
          kit.box(pe, w.top, pn, 0.07, 1.04, 0.07, brg, 0x15171a);
        }
      }
      // Iron ladders down the wall.
      for (const s of ladderAt(w)) {
        const [le, ln] = onFloatWall(w, s, 0.12);
        const bottom = Math.min(w.top - 1, ground(le + re * 2, ln + rn * 2));
        for (const side of [-0.22, 0.22]) kit.box(le + ue * side, bottom, ln + un * side, 0.05, w.top + 0.8 - bottom, 0.05, brg, 0x202326);
        for (let y = bottom + 0.2; y < w.top; y += 0.3) kit.box(le, y, ln, 0.04, 0.04, 0.44, brg, 0x202326);
      }
      // Boats every 2.6 m or so where the basin's floor is low enough. Gull Britannia (agent closeup): in runs of
      // five, stern to the wall (bows out), bows to the wall, or alongside it; each on her painter to a ring in it.
      for (let d = 1.3; d < len; d += 2.6) {
        const spec = SMALL_BOATS[k % SMALL_BOATS.length]!;
        const style = Math.floor(k / 5) % 3;
        const along = style === 2;
        const off = along ? spec.beam / 2 + 0.7 : spec.length / 2 + 0.9;
        const be = e0 + ue * d + re * off;
        const bn = n0 + un * d + rn * off;
        const bed = ground(be, bn);
        // Where a boat lies is the plan's alone (the bed only says how high she rests): the same whoever asks.
        // The models' bows point along -z (north at heading 0): out from the wall, in to it, or along it.
        const out = Math.atan2(re, rn);
        const heading = (along ? Math.atan2(ue, un) : style === 1 ? out + Math.PI : out) + (((k * 37) % 11) - 5) * (along ? 0.01 : 0.03);
        // Gull Britannia: clear of the boats already laid (hull outlines, with a hand's breadth between), of the
        // walls, of the Dorothy May's row in the middle (owner, 2 Dec 2026: "boats are merged"), and of the slip, the
        // steps and the channel in from the bridge.
        const fp = { id: '', e: be, n: bn, heading, length: spec.length, beam: spec.beam + 0.3 };
        if (this.slots.some((s) => hullsOverlap(fp, { id: '', e: s.e, n: s.n, heading: s.heading, length: s.length, beam: s.beam + 0.3 }))) continue;
        if (hullSamples(fp).some(([e, n]) => boatfloatDepth(e, n) < 0.25)) continue;
        if (KEEP_CLEAR.some((c) => hullsOverlap(fp, c))) continue;
        const obj = smallBoat(k);
        obj.position.set(be, 0, -bn);
        obj.rotation.y = -heading;
        // The painter: from the end nearest the wall (the bow when she lies alongside) to a ring in the wall's face,
        // 0.4 m under its top, abreast of her or a little ahead.
        const tieZ = style === 0 ? spec.length / 2 - 0.1 : -spec.length / 2 + 0.1;
        const ahead = Math.min(len - 0.3, along ? d + spec.length / 2 + 0.6 : d);
        const ring: [number, number, number] = [e0 + ue * ahead + re * 0.04, n0 + un * ahead + rn * 0.04, w.top - 0.4];
        rings.push({ e: ring[0], n: ring[1], h: ring[2], brg });
        // Gull Britannia (agent budget): drawn through one batch per material (below), not added one by one.
        this.slots.push({ e: be, n: bn, heading, bed, obj, heel: (k % 2 ? 1 : -1) * (0.05 + ((k * 29) % 5) * 0.012), length: spec.length, beam: spec.beam, tie: [0, 0.5, tieZ], ring });
        k++;
      }
    }
    // The slip down the east side and the steps on the west (src/render/boatfloatPlan.ts): solid stone, dry above high
    // water and weedy below it.
    const stone = new LKit();
    const base = -3;
    {
      const E = floatWall('east');
      const S = BOATFLOAT_SLIP;
      // Its head, level with the north quay; then the ramp, in two lengths at the weed line.
      const sWeed = S.s0 + ((S.top - WEED_ODN) / (S.top - S.foot)) * (S.s1 - S.s0);
      block(stone, E, 0, S.s0, 0, S.width, S.top, S.top, base, STONE);
      block(stone, E, S.s0, sWeed, 0, S.width, S.top, WEED_ODN, base, STONE);
      block(stone, E, sWeed, S.s1, 0, S.width, WEED_ODN, S.foot, base, STONE_WET);
      // Stone ribs across it for the feet of whoever hauls a boat up, every metre and a half.
      for (let s = S.s0 + 1.2; s < S.s1 - 0.5; s += 1.5) {
        const [ce, cn] = onFloatWall(E, s, S.width / 2);
        stone.box(ce, slipHeight(s + 0.07) - 0.02, cn, S.width - 0.3, 0.09, 0.14, ((Math.atan2(E.ue, E.un) * 180) / Math.PI), s < sWeed ? STONE : STONE_WET);
      }
    }
    {
      const W = floatWall('west');
      const T = BOATFLOAT_STEPS;
      block(stone, W, T.landing, T.s1, 0, T.width, W.top, W.top, base, STONE);
      const going = (T.landing - T.s0) / T.risers;
      for (let i = 1; i < T.risers; i++) {
        const h = W.top - (i * (W.top - BOATFLOAT_SLIP.foot)) / T.risers;
        block(stone, W, T.landing - i * going, T.landing - (i - 1) * going, 0, T.width, h, h, base, h < WEED_ODN ? STONE_WET : STONE);
      }
    }
    const stoneMesh = stone.mesh('boatfloat-stone');
    this.fixed.add(stoneMesh);
    // Gull Britannia (agent budget): the boats in a batch per material, two draw calls instead of one or two each.
    this.batches = new Batches(this.slots.map((s) => s.obj), 'boatfloat-boats');
    this.floating.add(this.batches.group);
    this.skirts = new ContactSkirts(this.slots.length, 'boatfloat-skirts');
    this.floating.add(this.skirts.mesh);
    // Gull Britannia (agent closeup): the rings in the walls and the painters to them. Both go with the boats (the
    // floating group, not baked as solid): the rings are put back at their height in the wall when the tide moves.
    const rk = new LKit();
    for (const r of rings) {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-r.brg * Math.PI) / 180);
      rk.add(new THREE.TorusGeometry(0.06, 0.011, 4, 10).rotateX(0.35), new THREE.Matrix4().compose(new THREE.Vector3(r.e, r.h - 0.06, -r.n), q, new THREE.Vector3(1, 1, 1)), 0x2b2723);
      rk.add(new THREE.BoxGeometry(0.05, 0.05, 0.03), new THREE.Matrix4().compose(new THREE.Vector3(r.e, r.h, -r.n), q, new THREE.Vector3(1, 1, 1)), 0x2b2723);
    }
    if (rings.length) {
      this.rings = rk.mesh('boatfloat-rings');
      this.rings.castShadow = false;
      this.floating.add(this.rings);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.slots.length * PAINTER_SEG * 6), 3));
    this.painters = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x4a4234 }));
    this.painters.name = 'boatfloat-painters';
    this.painters.frustumCulled = false;
    this.floating.add(this.painters);
    this.placeBoats();
    this.fixed.add(kit.mesh('boatfloat-rails'));
    // The bridge: its opening under a flat iron arch, on the basin's east wall and on the river wall.
    const E = floatWall('east');
    const [be, bn] = onFloatWall(E, BOATFLOAT_BRIDGE.s);
    this.fixed.add(bridgeFace({ e: be, n: bn, ue: E.ue, un: E.un, top: E.top }));
    const river = nearestFace(riverWalls.filter((q) => q.line.every(([e, n]) => boatfloatDepth(e, n) < -6)), BOATFLOAT_BRIDGE.river);
    if (river) this.fixed.add(bridgeFace(river));
  }

  /**
   * Gull Britannia: (solids) the boats as laid (k: her kind, SMALL_BOATS[k % 8]), each with the height (m ODN) she
   * floats from or rests at on the mud (`bed`, her waterline when she takes the ground: update), for their solids.
   */
  get laid(): readonly { k: number; obj: THREE.Object3D; e: number; n: number; heading: number; bed: number }[] {
    return this.slots.map((s, k) => ({ k, obj: s.obj, e: s.e, n: s.n, heading: s.heading, bed: s.bed + 0.25 }));
  }

  /** The tide (m ODN): the boats float on it, or lie on the mud when it has gone. */
  update(waterLevel: number): void {
    // Gull Britannia (agent budget): only when the tide has moved (the batches are placed again then).
    if (Math.abs(waterLevel - this.level) < 1e-4) return;
    this.level = waterLevel;
    for (const s of this.slots) {
      const dry = s.bed + 0.25 - waterLevel;
      s.obj.position.y = Math.max(0, dry);
      // Gull Britannia: on the mud a boat lies a little over on her bilge (afloat she is upright).
      s.obj.rotation.z = dry > 0 ? Math.min(1, dry / 0.4) * s.heel : 0;
    }
    this.placeBoats();
  }

  private level = NaN;
  private rings?: THREE.Mesh;
  private readonly painters: THREE.LineSegments;

  private placeBoats(): void {
    // Gull Britannia (agents water2 and closeup): each boat's contact with the water, and her painter to its ring.
    this.skirts.begin();
    const m = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const up = new THREE.Vector3(0, 1, 0);
    const level = Number.isFinite(this.level) ? this.level : 0;
    const pos = this.painters.geometry.getAttribute('position') as THREE.BufferAttribute;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const p = new THREE.Vector3();
    const q = new THREE.Vector3();
    this.slots.forEach((s, i) => {
      s.obj.updateMatrix();
      this.batches.place(i, s.obj.matrix);
      // Gull Britannia (agent water2): afloat only; on the mud she has no waterline.
      if (s.obj.position.y <= 1e-3) this.skirts.add(m.compose(s.obj.position, turn.setFromAxisAngle(up, -s.heading), one), s.length * 0.9, s.beam * 0.92, 0.6);
      // The painter: from aboard to the ring, sagging when slack (afloat), near straight when she has dropped away.
      a.set(...s.tie).applyMatrix4(s.obj.matrix);
      b.set(s.ring[0], s.ring[2] - level, -s.ring[1]);
      const sag = Math.max(0.05, 0.35 - Math.max(0, b.y - a.y) * 0.12);
      for (let j = 0; j < PAINTER_SEG; j++) {
        const t0 = j / PAINTER_SEG;
        const t1 = (j + 1) / PAINTER_SEG;
        p.lerpVectors(a, b, t0);
        q.lerpVectors(a, b, t1);
        p.y -= sag * 4 * t0 * (1 - t0);
        q.y -= sag * 4 * t1 * (1 - t1);
        pos.setXYZ((i * PAINTER_SEG + j) * 2, p.x, p.y, p.z);
        pos.setXYZ((i * PAINTER_SEG + j) * 2 + 1, q.x, q.y, q.z);
      }
    });
    pos.needsUpdate = true;
    if (this.rings) this.rings.position.y = -level;
    this.batches.finish();
    this.skirts.finish();
  }

  get boats(): number {
    return this.slots.length;
  }

  /** Gull Britannia: each boat's outline (centre, bow bearing, length, beam), for the overlap check (tests/gull/afloat.test.ts). */
  footprints(): { id: string; e: number; n: number; heading: number; length: number; beam: number }[] {
    return this.slots.map((s, i) => ({ id: `boat float #${i}`, e: s.e, n: s.n, heading: s.heading, length: s.length, beam: s.beam }));
  }
}

/** The wall segment nearest a point: where it meets the wall, the wall's direction, its outward (water) normal, its top. */
function nearestFace(walls: readonly QuayWall[], at: [number, number]): { e: number; n: number; ue: number; un: number; top: number } | undefined {
  let best: { e: number; n: number; ue: number; un: number; top: number } | undefined;
  let bestD = 12;
  for (const w of walls) {
    for (let i = 0; i + 1 < w.line.length; i++) {
      const [e0, n0] = w.line[i]!;
      const [e1, n1] = w.line[i + 1]!;
      const len = Math.hypot(e1 - e0, n1 - n0);
      if (len < 0.5) continue;
      const ue = (e1 - e0) / len;
      const un = (n1 - n0) / len;
      const t = Math.max(0, Math.min(len, (at[0] - e0) * ue + (at[1] - n0) * un));
      const pe = e0 + ue * t;
      const pn = n0 + un * t;
      const d = Math.hypot(at[0] - pe, at[1] - pn);
      if (d < bestD) {
        bestD = d;
        best = { e: pe, n: pn, ue, un, top: w.top };
      }
    }
  }
  return best;
}

/**
 * The bridge's opening on a wall face: dark under a flat segmental arch, the cast-iron girder over it (deep at the
 * abutments, its soffit the arch, its top flange at the road), and a pier of dressed stone each side. Drawn just proud
 * of the face; nothing goes through.
 */
function bridgeFace(f: { e: number; n: number; ue: number; un: number; top: number }): THREE.Object3D {
  const B = BOATFLOAT_BRIDGE;
  const r = B.span / 2;
  const spring = f.top - B.spring;
  const crown = spring + B.rise;
  const foot = -3;
  // The soffit: a circle's arc through the two springings and the crown.
  const R = (r * r + B.rise * B.rise) / (2 * B.rise);
  const cy = crown - R;
  const half = Math.asin(r / R);
  const arc = (shape: THREE.Shape | THREE.Path, fromLeft: boolean) => shape.absarc(0, cy, R, Math.PI / 2 + (fromLeft ? half : -half), Math.PI / 2 + (fromLeft ? -half : half), fromLeft);
  const opening = new THREE.Shape();
  opening.moveTo(-r, foot);
  opening.lineTo(-r, spring);
  arc(opening, true);
  opening.lineTo(r, foot);
  opening.lineTo(-r, foot);
  // The girder's web, from the soffit up to the road, bearing 0.5 m on each abutment.
  const yTop = f.top + 0.28;
  const web = new THREE.Shape();
  web.moveTo(-r - 0.5, spring - 0.1);
  web.lineTo(-r, spring);
  arc(web, true);
  web.lineTo(r + 0.5, spring - 0.1);
  web.lineTo(r + 0.5, yTop);
  web.lineTo(-r - 0.5, yTop);
  web.lineTo(-r - 0.5, spring - 0.1);
  // Local +z faces out over the water (the right of the wall's direction), local +x along the wall.
  const re = f.un;
  const rn = -f.ue;
  const rotY = Math.atan2(re, -rn);
  // Gull Britannia: (the lead, 15 December 2026) one mesh a face, its layers told apart by their own colours and by
  // how far each stands off the wall. As a mesh and a material a layer the two faces were 24 draws for under 500
  // triangles, in File 1's opening view, which was one draw under its cap (tests/e2e/budget.e2e.cjs).
  const layers: THREE.BufferGeometry[] = [];
  const tint = new THREE.Color();
  const flat = (shape: THREE.Shape, colour: number, off: number) => {
    const geo = new THREE.ShapeGeometry(shape, 20);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationY(rotY).setPosition(f.e + re * off, 0, -(f.n + rn * off)));
    tint.set(colour);
    const n = geo.getAttribute('position').count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set([tint.r, tint.g, tint.b], i * 3);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    layers.push(geo);
  };
  const rect = (x0: number, y0: number, x1: number, y1: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(x0, y0);
    sh.lineTo(x1, y0);
    sh.lineTo(x1, y1);
    sh.lineTo(x0, y1);
    sh.lineTo(x0, y0);
    return sh;
  };
  flat(opening, 0x0b0d0e, 0.06);
  // Iron, painted black-green and gone matt: the web, then its flanges and stiffeners prouder (5 cm: in one mesh the
  // depth buffer must tell them from the web at a few hundred metres).
  flat(web, 0x1b2320, 0.07);
  flat(rect(-r - 0.5, yTop - 0.14, r + 0.5, yTop), 0x252e2a, 0.12);
  for (let x = -r; x <= r + 1e-6; x += B.span / 6) {
    const y0 = cy + Math.sqrt(Math.max(0, R * R - x * x)) + 0.02;
    flat(rect(x - 0.05, y0, x + 0.05, yTop - 0.14), 0x252e2a, 0.12);
  }
  // The abutments: dressed stone piers each side, from the bed to the girder's bearing.
  for (const sd of [-1, 1]) flat(rect(sd * (r + 0.55) - 0.3, foot, sd * (r + 0.55) + 0.3, spring - 0.1), 0xa69c8a, 0.07);
  const face = new THREE.Mesh(mergeGeometries(layers, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3.4, polygonOffsetUnits: -6.8 }));
  face.name = 'boatfloat-bridge';
  return face;
}
