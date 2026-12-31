/**
 * Gull Britannia (agent things; the tenth review, B-15): what lies in the lane under the cruiser's port side in File 7,
 * drawn to be flown past at three metres: the three store lighters, the whaler at the first boom, and the painters'
 * stage. Each is one mesh with a colour at every corner.
 *
 * The frames and the figures are ./m7props.ts's: −z towards the cruiser's bows, +x towards her, y up from the water,
 * and the sizes are the mission's solids (src/gull/game/m7.ts LIGHTER, WHALER, STAGE). A gull stands on the lighter's
 * deck, on her stores, on her hut and on the stage where those are solid, so their tops are drawn there; the rest
 * keeps inside them but for bollards, ropes, fenders and the like, which are drawing only, as they were.
 * `tests/gull/m7craft.test.ts` holds it.
 */
import * as THREE from 'three';
import { craftAttribute, hullPaint } from '../../render/afloat/cruiserWear';
import { LIGHTER, WHALER } from '../game/m7';
import type { Prop } from '../game/mission';
import { Pile, lettering, mix, speck, sweep, type P3 } from '../../render/period/smallShapes';

const TAR = 0x1f2326;
const BOOT = 0x5c2a22;
const DECK = 0x746a58;
const ROPE = 0xb9a57c;
const IRON = 0x2b2d30;
const SPAR = 0xb08c58;
const PLANK = 0x9a8562;
const GREY = 0x58636a;
const TARPS = [0x55614c, 0x6a6246, 0x4a5a5c] as const;
const STREAK = 0x7a4a30;

// (strakes) The cruiser's own program, so that the lane costs no other: wood and canvas weathered, weed and wet at the water.
const material = hullPaint({ roughness: 0.9, metalness: 0 });
function mesh(p: Pile, off = 0): THREE.Mesh {
  const m = new THREE.Mesh(craftAttribute(p.build(), off), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const line = (p: Pile, path: P3[], r: number, hex: number, seg = 5) => p.add(sweep(path, () => r, seg), hex);
/** A quad's two triangles, seen from the side its corners run anticlockwise on. */
function quads(list: readonly [P3, P3, P3, P3][]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [a, b, c, d] of list) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * A dumb lighter: a tarred wooden hull, swim-ended (raked under at both ends), her planking and rubbing strakes, the
 * strakes swept up to her ends for a sheer the flat deck has not; a coaming round the hold; her stores built up from
 * it, each lighter's a different cargo at the open end and one shape under the lashed tarpaulin; a hut with a door, a
 * window and a stove; bitts, hatch-boards, a sweep, a barrel, rope and fenders.
 */
export function lighter(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const q = new Pile();
  const n = Number(p.data?.n ?? 0);
  q.k = n * 40;
  const hl = Number(p.data?.length ?? 32) / 2;
  const hb = LIGHTER.beam / 2;
  const F = LIGHTER.freeboard;
  hull(q, hb, hl, F, n);
  // ---- the deck, in planks, with a waterway at its edge.
  const planks = 14;
  for (let i = 0; i < planks; i++) {
    const w = (hb * 2 - 0.3) / planks;
    q.box(w - 0.015, 0.05, hl * 2 - 0.3, -hb + 0.15 + (i + 0.5) * w, F - 0.027, 0, mix(DECK, 0x4e4638, speck(i, n) * 0.5));
  }
  q.box(hb * 2 - 0.1, 0.05, hl * 2 - 0.1, 0, F - 0.035, 0, 0x2c2a26);
  stores(q, n, hb - LIGHTER.stackIn, -hl + LIGHTER.stackFore, hl - LIGHTER.stackAft, F, LIGHTER.stack);
  hut(q, hl - 3.4, F, LIGHTER.house, n);
  // ---- what is on her decks. Bitts in pairs with a mooring made fast on one of each.
  for (const z of [-hl + 1.2, hl - 1.0]) for (const s of [-1, 1]) {
    const x = s * (hb - 0.6);
    q.box(0.34, 0.06, 0.8, x, F + 0.03, z, IRON);
    for (const dz of [-0.24, 0.24]) q.cyl(0.11, 0.09, 0.42, 9, x, F + 0.25, z + dz, IRON).cyl(0.13, 0.13, 0.04, 9, x, F + 0.46, z + dz, 0x3a3d40);
    if (s > 0) {
      // Figures of eight, three turns of them.
      const eight: P3[] = Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * Math.PI * 6;
        return [x + Math.sin(a * 2) * 0.13, F + 0.12 + i * 0.009, z + Math.cos(a) * 0.4];
      });
      line(q, eight, 0.028, ROPE, 4);
    }
  }
  // Forward: a coiled line, the hold's boards stacked, a windlass across the bow.
  for (let i = 0; i < 4; i++) q.add(new THREE.TorusGeometry(0.42 - i * 0.03, 0.035, 4, 14).rotateX(Math.PI / 2).translate(-1.7, F + 0.035 + i * 0.06, -hl + 2.0), i % 2 ? ROPE : 0x9e8a62);
  for (const s of [-1, 1]) q.box(0.12, 0.7, 0.3, 0.5 + s * 0.75, F + 0.35, -hl + 1.0, 0x4a3b2a);
  q.add(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 10).rotateZ(Math.PI / 2).translate(0.5, F + 0.52, -hl + 1.0), 0x5e4a34);
  q.add(new THREE.CylinderGeometry(0.21, 0.21, 0.3, 10).rotateZ(Math.PI / 2).translate(0.5, F + 0.52, -hl + 1.0), ROPE);
  // Aft: the sweep along her deck on two chocks, a water barrel by the hut, a bucket.
  line(q, [[-hb + 0.75, F + 0.14, hl - 6.6], [-hb + 0.75, F + 0.14, hl - 1.7]], 0.05, SPAR, 6);
  q.box(0.06, 0.02, 1.1, -hb + 0.75, F + 0.14, hl - 1.3, SPAR);
  for (const z of [hl - 6.2, hl - 2.2]) q.box(0.2, 0.09, 0.12, -hb + 0.75, F + 0.045, z, 0x4a3b2a);
  barrel(q, 2.1, F, hl - 5.4, 0x6a4e30);
  q.cyl(0.14, 0.11, 0.24, 9, 1.4, F + 0.12, hl - 5.6, 0x8c9494);
  // Rope fenders over the side to the lane, on their lanyards; two old tyres to the river.
  for (let z = -hl + 4; z < hl - 2; z += 6.5) {
    q.add(new THREE.CapsuleGeometry(0.17, 0.46, 3, 8).translate(hb + 0.2, F - 0.78, z), (_x, y) => (Math.round(y * 22) % 2 ? ROPE : 0x97835a));
    line(q, [[hb - 0.1, F + 0.01, z], [hb + 0.08, F - 0.05, z], [hb + 0.2, F - 0.42, z]], 0.018, ROPE, 4);
  }
  for (const z of [-hl * 0.45, hl * 0.35]) {
    q.add(new THREE.TorusGeometry(0.32, 0.12, 6, 14).rotateY(Math.PI / 2).translate(-hb - 0.12, F - 0.8, z), 0x17181a);
    line(q, [[-hb + 0.1, F + 0.01, z], [-hb - 0.08, F - 0.05, z], [-hb - 0.12, F - 0.42, z]], 0.018, ROPE, 4);
  }
  g.add(mesh(q, n * 41));
  return g;
}

/** Her hull: box-sided, with ends raked under from half her freeboard, four planks a side, and two strakes swept up fore and aft. */
function hull(q: Pile, hb: number, hl: number, F: number, n: number): void {
  const D = -LIGHTER.draught;
  // Levels from the keel to the deck, and how far in from her ends each is.
  const ys = [D, -0.1, 0.28, 0.62, 0.95, F];
  const rake = [2.2, 1.05, 0.62, 0.3, 0.05, 0];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1, r0, r1] = [ys[i]! - (i ? 0.015 : 0), ys[i + 1]!, rake[i]!, rake[i + 1]!];
    // Each plank a shade of its own, every other one a hair proud and lapping the one below.
    const o = i % 2 ? 0 : 0.012;
    const x = hb - o;
    const [a, b] = [hl - r0 - o, hl - r1 - o];
    const hex = i < 2 ? BOOT : mix(TAR, 0x3a3630, speck(i, n) * 0.5);
    q.add(
      quads([
        [[x, y0, a], [x, y0, -a], [x, y1, -b], [x, y1, b]],
        [[-x, y0, -a], [-x, y0, a], [-x, y1, b], [-x, y1, -b]],
        [[-x, y0, a], [x, y0, a], [x, y1, b], [-x, y1, b]],
        [[x, y0, -a], [-x, y0, -a], [-x, y1, -b], [x, y1, -b]],
      ]),
      hex,
    );
  }
  const lift = (z: number) => 0.24 * Math.pow(Math.abs(z) / hl, 3);
  for (const s of [-1, 1]) for (const [y, r, hex] of [[F - 0.4, 0.075, SPAR], [F - 0.045, 0.055, 0x3a332a]] as const) {
    const zs = [-1, -0.8, -0.5, 0, 0.5, 0.8, 1];
    line(q, zs.map((t): P3 => [s * (hb + 0.01), y + (y < F - 0.2 ? lift(t * hl) : 0), t * (hl - 0.02)]), r, hex, 5);
  }
  for (const s of [-1, 1]) for (const [y, r, hex] of [[F - 0.16, 0.075, SPAR], [F - 0.045, 0.055, 0x3a332a]] as const) line(q, [[-hb, y, s * (hl + 0.005)], [hb, y, s * (hl + 0.005)]], r, hex, 5);
  // Iron straps up her corners, rust under them, and her number on both bows and across her stern.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.box(0.1, F - 0.36, 0.1, sx * (hb - 0.03), (F + 0.4) / 2, sz * (hl - 0.05), IRON);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = -hl * 0.8 + i * hl * 0.4 + speck(i, n) * 1.4;
    const w = 0.03 + speck(i, n + 3) * 0.04;
    q.add(new THREE.PlaneGeometry(w, 0.42).rotateY((s * Math.PI) / 2).translate(s * (hb + 0.004), F - 0.72, z), STREAK);
  }
  const num = `N${n + 1}`;
  for (const s of [-1, 1]) q.add(lettering(num, 0.42, 0.17).rotateY((s * Math.PI) / 2).translate(s * (hb + 0.006), 0.78, -hl + 2.2), 0xd8d4c4);
  q.add(lettering(num, 0.42, 0.17).translate(0, 0.78, hl + 0.004), 0xd8d4c4);
}

/** A wooden barrel on its end: staves in two shades, four hoops. */
function barrel(q: Pile, x: number, y: number, z: number, hex: number, r = 0.3, h = 0.86): void {
  q.add(new THREE.LatheGeometry([[0, 0], [r * 0.84, 0], [r, h * 0.35], [r, h * 0.65], [r * 0.84, h], [r * 0.8, h - 0.03], [0, h - 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 10).translate(x, y, z), (a, _b, c) => (Math.round((Math.atan2(c - z, a - x) * 5) / Math.PI) % 2 ? hex : mix(hex, 0x2a1c10, 0.3)));
  for (const t of [0.1, 0.32, 0.68, 0.9]) q.add(new THREE.CylinderGeometry(1, 1, 0.045, 10, 1, true).scale(r * (t > 0.2 && t < 0.8 ? 1.0 : 0.9) + 0.008, 1, r * (t > 0.2 && t < 0.8 ? 1.0 : 0.9) + 0.008).translate(x, y + t * h, z), IRON);
}

/** A slatted case `w` × `h` × `d` standing at (x, y, z): boards with their gaps, corner battens, a stencil. */
function packing(q: Pile, x: number, y: number, z: number, w: number, h: number, d: number, hex: number, mark?: string): void {
  const s = speck(q.k++, 7);
  q.box(w - 0.06, h - 0.02, d - 0.06, x, y + h / 2, z, mix(hex, 0x1a120a, 0.55));
  const rows = Math.max(2, Math.round(h / 0.32));
  for (let i = 0; i < rows; i++) q.box(w, h / rows - 0.025, d, x, y + ((i + 0.5) * h) / rows, z, mix(hex, 0x5e4a30, ((i * 0.37 + s) % 1) * 0.45));
  for (const a of [-1, 1]) for (const b of [-1, 1]) q.box(0.09, h, 0.09, x + a * (w / 2 - 0.035), y + h / 2, z + b * (d / 2 - 0.035), mix(hex, 0x4a3820, 0.4));
  if (mark) q.add(lettering(mark, Math.min(0.3, h * 0.3), 0.2, w * 0.7).rotateY(Math.PI).translate(x, y + h / 2, z - d / 2 - 0.012), 0x1c1c1e);
}

/**
 * The stores, solid from the deck to `top` over (±sx, z0…z1). Forward they are open to be read: the first lighter has
 * beer and gas (barrels and bottles), the second vegetables (sacks, crates of cabbages), the third tea, in chests, a
 * great many. Aft of that the tarpaulin goes over everything: level where a gull stands, drawn in over the cases' edges
 * at the sides, lashed down to the coaming.
 */
function stores(q: Pile, n: number, sx: number, z0: number, z1: number, F: number, top: number): void {
  // The hold's coaming.
  for (const s of [-1, 1]) q.box(0.09, 0.42, z1 - z0 + 0.1, s * (sx + 0.0), F + 0.21, (z0 + z1) / 2, 0x4a3b2a).box(sx * 2, 0.42, 0.09, 0, F + 0.21, s > 0 ? z1 : z0, 0x4a3b2a);
  const open = z0 + 2.38;
  const H = top - F;
  const W = sx * 2 - 0.14;
  const zc = z0 + 1.3;
  if (n === 3) {
    // handoff: (File 9) The Finance Section's records: steel cabinets below, bundles of forms tied with tape, crates.
    for (let i = 0; i < 9; i++) {
      const w = W / 9;
      const x = -W / 2 + (i + 0.5) * w;
      const hex = mix(0x5f6a58, 0x4a5350, speck(i, 13));
      q.box(w - 0.025, 1.34, 2.2, x, F + 0.69, zc, hex);
      for (let k = 0; k < 4; k++) q.box(w - 0.07, 0.29, 0.03, x, F + 0.2 + k * 0.325, z0 + 0.19, mix(hex, 0x8a948a, 0.22)).box(0.13, 0.06, 0.02, x, F + 0.28 + k * 0.325, z0 + 0.168, 0xd9d2ba).box(0.14, 0.025, 0.03, x, F + 0.17 + k * 0.325, z0 + 0.165, 0x9aa0a0);
    }
    q.box(W, 0.05, 2.3, 0, F + 1.4, zc, PLANK);
    q.box(W - 0.2, 0.82, 1.7, 0, F + 1.84, zc + 0.3, 0xb9b094);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) {
      const w = W / 13;
      const x = -W / 2 + (i + 0.5) * w + (speck(i, r) - 0.5) * 0.03;
      const y = F + 1.53 + r * 0.215;
      const d = 0.42 + speck(r * 13 + i, 2) * 0.09;
      q.box(w * 0.84, 0.19, d, x, y, z0 + 0.46, mix(0xefe8d2, 0xcbbd95, speck(r * 13 + i, 5)), (speck(i, r + 20) - 0.5) * 0.12);
      q.box(0.022, 0.2, d + 0.01, x, y, z0 + 0.46, 0xa8322a).box(w * 0.86, 0.012, d + 0.012, x, y + 0.02, z0 + 0.46, 0xa8322a);
    }
    q.box(W, 0.05, 2.3, 0, F + 2.45, zc, PLANK);
    for (const [x, w, m] of [[1.72, 2.0, 'ШТРАФЫ'], [-0.3, 1.98, '1963-67'], [-2.02, 1.4, 'КОПИИ']] as const) packing(q, x, F + 2.49, zc, w, H - 2.49, 2.2, 0x9a7c50, m);
  } else if (n % 3 === 0) {
    // Barrels three deep on their ends, gas bottles upright in a rack above, and two cases on top.
    for (let i = 0; i < 7; i++) for (const r of [0, 1]) barrel(q, -W / 2 + 0.4 + (i * (W - 0.8)) / 6, F + 0.02, z0 + 0.42 + r * 0.8, i % 3 ? 0x7a5a36 : 0x5e4628, 0.37, 1.1);
    q.box(W, 0.06, 2.3, 0, F + 1.15, zc, PLANK);
    for (let i = 0; i < 13; i++) q.add(new THREE.LatheGeometry([[0.15, 0], [0.16, 0.05], [0.16, 0.95], [0.1, 1.1], [0.045, 1.14], [0.045, 1.26]].map(([a, b]) => new THREE.Vector2(a, b)), 7).translate(-W / 2 + 0.24 + (i * (W - 0.48)) / 12, F + 1.18, z0 + 0.3), i % 4 ? 0x6e7a80 : 0x8a3a2c);
    q.box(W, 0.07, 0.05, 0, F + 1.8, z0 + 0.13, 0x4a3b2a);
    q.box(W, 1.26, 1.6, 0, F + 1.81, zc + 0.35, mix(TARPS[0], 0x1a1a18, 0.45)).box(W, 0.06, 2.3, 0, F + 2.47, zc, PLANK);
    for (const [x, w, m] of [[-1.74, 1.98, 'ПИВО'], [0.27, 1.98, 'ПИВО'], [2.0, 1.44, '412']] as const) packing(q, x, F + 2.5, zc, w, H - 2.5, 2.2, 0x9a7c50, m);
  } else if (n % 3 === 1) {
    // Sacks in courses, crates of cabbages, and one crate of onions on the top.
    for (let c = 0; c < 4; c++) for (let i = 0; i < 6; i++) {
      const w = W / 6;
      const hex = mix(0xa8926a, 0x7e6a48, speck(c * 7 + i, n));
      q.add(new THREE.SphereGeometry(0.5, 8, 5).scale(w * 1.06, 0.46, 1.25).rotateY((speck(i, c) - 0.5) * 0.12).translate(-W / 2 + (i + 0.5) * w, F + 0.22 + c * 0.36, z0 + 0.68), hex);
      if (i === 2 && c % 2) q.box(0.56, 0.16, 0.2, -W / 2 + (i + 0.5) * w, F + 0.24 + c * 0.36, z0 + 0.15, 0xb8a47c).add(lettering('50 КГ', 0.11, 0.18).rotateY(Math.PI).translate(-W / 2 + (i + 0.5) * w, F + 0.24 + c * 0.36, z0 + 0.046), 0x3a2e1e);
    }
    q.box(W, 1.6, 1.4, 0, F + 0.8, zc + 0.5, 0x7e6a48);
    for (let i = 0; i < 4; i++) {
      const w = W / 4;
      const x = -W / 2 + (i + 0.5) * w;
      packing(q, x, F + 1.62, zc, w - 0.04, 0.8, 2.2, 0x9c7f50);
      for (let j = 0; j < 9; j++) q.lump(0.15, x - w / 2 + 0.22 + (j % 5) * ((w - 0.44) / 4), F + 2.46, z0 + 0.32 + Math.floor(j / 5) * 0.34, 0x9cb868, 0x5e8a42, [1, 0.9, 1], true);
    }
    q.box(W, 0.06, 2.3, 0, F + 2.62, zc, PLANK);
    for (const s of [-1, 1]) packing(q, (s * W) / 4, F + 2.65, zc, W / 2 - 0.04, H - 2.65, 2.2, 0x8f7348, s < 0 ? 'ЛУК' : 'КАПУСТА');
  } else {
    // Tea, in chests with tin edges, four high and six across. She has a crew of twelve hundred.
    for (let c = 0; c < 4; c++) for (let i = 0; i < 6; i++) {
      const [w, h] = [W / 6, H / 4];
      const x = -W / 2 + (i + 0.5) * w;
      const y = F + c * h;
      const hex = mix(0xa9875a, 0x86683e, speck(c * 6 + i, 3));
      q.box(w - 0.03, h - 0.02, 2.4, x, y + h / 2, zc, hex);
      for (const e of [-1, 1]) q.box(0.05, h - 0.02, 0.02, x + e * (w / 2 - 0.04), y + h / 2, z0 + 0.09, 0x9aa0a0).box(w - 0.04, 0.05, 0.02, x, y + h / 2 + e * (h / 2 - 0.04), z0 + 0.09, 0x9aa0a0);
      if ((i + c) % 2 === 0) q.add(lettering('ЧАЙ', 0.17, 0.19, w * 0.6).rotateY(Math.PI).translate(x, y + h / 2, z0 + 0.086), 0x2a1c12);
    }
  }
  // ---- the tarpaulin over the rest.
  const hex = TARPS[n % 3]!;
  const zs: number[] = [];
  const cases = 5;
  // A case, the gap after it, a case: the cloth stands on the one and is let down a little into the other.
  for (let i = 0; i < cases; i++) for (const t of [0.0, 0.08, 0.5, 0.92]) zs.push(open + ((i + t) * (z1 - open)) / cases);
  zs.push(z1);
  const gap = (z: number) => {
    const t = (((z - open) / (z1 - open)) * cases) % 1;
    return t < 0.05 || t > 0.97 ? 1 : 0;
  };
  const profile = (z: number, k: number): P3[] => {
    const d = gap(z);
    const w = sx * (1 - 0.012 * speck(k, n)) - d * 0.13;
    const y = top - d * 0.05;
    const flare = 0.03 * (k % 2);
    return [
      [w + flare, F + 0.5 + (k % 3) * 0.07, z],
      [w - 0.05, F + 1.3, z],
      [w - 0.09 - flare, F + 2.3, z],
      [w - 0.03, top - 0.3 - d * 0.1, z],
      [w - 0.17, y - 0.035, z],
      [w * 0.55, y - 0.012 - 0.03 * speck(k, 2), z],
      [0, y, z],
      [-w * 0.55, y - 0.012 - 0.03 * speck(k, 4), z],
      [-w + 0.17, y - 0.035, z],
      [-w + 0.03, top - 0.3 - d * 0.1, z],
      [-w + 0.09 + flare, F + 2.3, z],
      [-w + 0.05, F + 1.3, z],
      [-w - flare, F + 0.5 + ((k + 1) % 3) * 0.07, z],
    ];
  };
  const cloth: [P3, P3, P3, P3][] = [];
  const rows = zs.map(profile);
  for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j + 1 < rows[k]!.length; j++) cloth.push([rows[k]![j]!, rows[k]![j + 1]!, rows[k + 1]![j + 1]!, rows[k + 1]![j]!]);
  // Its two ends, folded down in pleats.
  for (const [row, s] of [[rows[0]!, -1], [rows.at(-1)!, 1]] as const) for (let j = 0; j < 6; j++) {
    const [a, b, c, d] = [row[j]!, row[j + 1]!, row[11 - j]!, row[12 - j]!];
    cloth.push((s < 0 ? [a, d, c, b] : [a, b, c, d]) as [P3, P3, P3, P3]);
  }
  const shade = (_x: number, y: number, z: number) => mix(hex, 0x2a2c26, (y < top - 0.2 ? 0.12 : 0) + gap(z) * 0.22 + speck(Math.round(z * 3), n) * 0.1);
  q.add(quads(cloth), shade);
  // Under its skirt, the cases' feet.
  q.box(sx * 2 - 0.3, 1.0, z1 - open - 0.1, 0, F + 0.5, (z1 + open) / 2, 0x6e5a3a);
  // Lashings over the middle of each case, down to a ringbolt on the coaming; a net of two along the top.
  for (let i = 0; i < cases; i++) for (const t of [0.27, 0.73]) {
    const z = open + ((i + t) * (z1 - open)) / cases;
    line(q, [[sx + 0.05, F + 0.36, z], [sx + 0.03, F + 1.4, z], [sx + 0.0, top - 0.32, z], [sx - 0.16, top - 0.005, z], [0, top + 0.012, z], [-sx + 0.16, top - 0.005, z], [-sx, top - 0.32, z], [-sx - 0.03, F + 1.4, z], [-sx - 0.05, F + 0.36, z]], 0.022, ROPE, 4);
    for (const s of [-1, 1]) q.add(new THREE.TorusGeometry(0.055, 0.014, 4, 8).rotateY(Math.PI / 2).translate(s * (sx + 0.06), F + 0.34, z), IRON);
  }
  for (const s of [-1, 1]) line(q, [[s * sx * 0.45, top - 0.005, open + 0.1], [s * sx * 0.45, top - 0.005, z1 - 0.1]], 0.018, ROPE, 4);
}

/** The lighterman's hut: boarded, a door on the hold's side with its latch, a window each side, a felted roof, a stove pipe with a cowl, his washing. */
function hut(q: Pile, z: number, F: number, top: number, n: number): void {
  const hue = [0x7d8a8c, 0x8a8468, 0x6e8478][n % 3]!;
  const [hw, hd, wall] = [1.5, 1.4, top - 0.1 - F];
  q.box(hw * 2 - 0.05, wall, hd * 2 - 0.05, 0, F + wall / 2, z, mix(hue, 0x202428, 0.4));
  for (let i = 0; i < 10; i++) {
    const w = (hw * 2) / 10;
    for (const s of [-1, 1]) q.box(w - 0.015, wall, 0.04, -hw + (i + 0.5) * w, F + wall / 2, z + s * (hd - 0.02), mix(hue, 0x4a5254, speck(i, s + 2) * 0.35));
    const d = (hd * 2) / 10;
    for (const s of [-1, 1]) q.box(0.04, wall, d - 0.015, s * (hw - 0.02), F + wall / 2, z - hd + (i + 0.5) * d, mix(hue, 0x4a5254, speck(i, s + 5) * 0.35));
  }
  q.box(hw * 2 + 0.24, 0.1, hd * 2 + 0.24, 0, top - 0.05, z, 0x3d4347);
  for (const x of [-0.9, 0, 0.9]) q.box(0.05, 0.012, hd * 2 + 0.24, x, top + 0.004, z, 0x2c3134);
  // The door, ajar in the middle of the hold's side, and its step.
  q.box(0.78, 1.72, 0.03, -0.6, F + 0.9, z - hd - 0.012, 0x15181a).box(0.72, 1.66, 0.04, -0.6, F + 0.9, z - hd - 0.03, 0x6a4a30);
  for (const y of [0.45, 1.35]) q.box(0.64, 0.09, 0.02, -0.6, F + y, z - hd - 0.056, 0x563a24);
  q.box(0.03, 0.1, 0.04, -0.32, F + 0.95, z - hd - 0.062, 0xb39a52).box(0.9, 0.1, 0.3, -0.6, F + 0.05, z - hd - 0.16, 0x4a3b2a);
  // A window on it and each side, white bars.
  const window = (x: number, y: number, zz: number, turn: number) => {
    const at = (g: THREE.BufferGeometry) => g.rotateY(turn).translate(x, y, zz);
    q.add(at(new THREE.BoxGeometry(0.62, 0.52, 0.03)), 0xd8d6cc).add(at(new THREE.BoxGeometry(0.52, 0.42, 0.04)), 0x2a3840).add(at(new THREE.BoxGeometry(0.03, 0.42, 0.05)), 0xd8d6cc);
  };
  window(0.75, F + 1.25, z - hd - 0.015, 0);
  for (const s of [-1, 1]) window(s * (hw + 0.012), F + 1.25, z - 0.1, Math.PI / 2);
  // The stove's pipe.
  q.cyl(0.07, 0.07, 0.8, 8, 0.9, top + 0.4, z + 0.8, IRON).add(new THREE.ConeGeometry(0.15, 0.12, 8).translate(0.9, top + 0.86, z + 0.8), IRON).cyl(0.12, 0.12, 0.05, 8, 0.9, top + 0.02, z + 0.8, 0x1c1e20);
}

/**
 * The whaler riding at the first boom: a double-ended clinker pulling boat, white, with a sheer; open, so that her
 * bottom boards, four thwarts on their risings, stretchers and knees are seen; two pairs of oars laid along her, the
 * rudder shipped with its tiller, and her painter up to the boom.
 */
export function whaler(): THREE.Group {
  const g = new THREE.Group();
  const q = new Pile();
  const hw = (WHALER.x1 - WHALER.x0) / 2;
  const [hl, T] = [WHALER.half, WHALER.top];
  const WHITE = 0xe9e7de;
  const N = 14;
  const ts = Array.from({ length: N + 1 }, (_, i) => -1 + (2 * i) / N);
  const half = (t: number) => (hw - 0.05) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.72);
  const sheer = (t: number) => T - 0.17 + 0.15 * t * t;
  const keel = (t: number) => -0.27 + 0.5 * Math.pow(Math.abs(t), 7);
  /** A point of her skin: `v` 0 at the keel to 1 at the gunwale; `inn` m inside it. */
  const skin = (t: number, v: number, s: number, inn = 0): P3 => {
    const a = (v * Math.PI) / 2;
    return [s * Math.max(0.018, half(t) * Math.pow(Math.sin(a), 0.62) - inn), keel(t) + (sheer(t) - keel(t)) * (1 - Math.cos(a)), t * (hl - 0.06 - inn)];
  };
  const strakes = 7;
  for (let k = 0; k < strakes; k++) {
    // Each strake laps the one below: its foot stands a finger proud.
    const [v0, v1] = [k / strakes, (k + 1) / strakes];
    const list: [P3, P3, P3, P3][] = [];
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
      const [a, b, c, d] = [skin(ts[i]!, v0, s, -0.02), skin(ts[i + 1]!, v0, s, -0.02), skin(ts[i + 1]!, v1, s, 0.004), skin(ts[i]!, v1, s, 0.004)];
      list.push(s > 0 ? [b, a, d, c] : [a, b, c, d]);
    }
    q.add(quads(list), k === strakes - 1 ? GREY : k < 2 ? 0x8a3a30 : mix(WHITE, 0xb8b6ac, k % 2 ? 0.22 : 0));
  }
  // Within: the ceiling from the boards up, the ribs, the boards.
  const FLOOR = 0.2;
  /** How far up her skin (0 to 1) the height y is. */
  const vAt = (t: number, y: number) => (Math.acos(Math.min(1, Math.max(0, 1 - (y - keel(t)) / (sheer(t) - keel(t))))) * 2) / Math.PI;
  const vFloor = (t: number) => vAt(t, FLOOR);
  const inner: [P3, P3, P3, P3][] = [];
  const M = 3;
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) for (const s of [-1, 1]) {
    const at = (t: number, u: number) => skin(t, vFloor(t) + (1 - vFloor(t)) * u, s, 0.03);
    const [a, b, c, d] = [at(ts[i]!, k / M), at(ts[i + 1]!, k / M), at(ts[i + 1]!, (k + 1) / M), at(ts[i]!, (k + 1) / M)];
    inner.push(s > 0 ? [a, b, c, d] : [b, a, d, c]);
  }
  q.add(quads(inner), (_x, y) => mix(0x9a7a4a, 0xc0a068, Math.min(1, Math.max(0, y))));
  for (let i = 1; i < N; i++) for (const s of [-1, 1]) {
    const t = ts[i]! + 0.02;
    line(q, [0, 0.35, 0.7, 1].map((u) => skin(t, vFloor(t) + (1 - vFloor(t)) * u, s, 0.034)), 0.016, 0x86663a, 3);
  }
  const wide = (t: number, y: number) => skin(t, vAt(t, y), 1, 0.03)[0];
  const boards: [P3, P3, P3, P3][] = [];
  for (let i = 0; i < N; i++) {
    const [a, b] = [ts[i]!, ts[i + 1]!];
    const [wa, wb] = [wide(a, FLOOR) + 0.01, wide(b, FLOOR) + 0.01];
    boards.push([[-wa, FLOOR, a * (hl - 0.09)], [-wb, FLOOR, b * (hl - 0.09)], [wb, FLOOR, b * (hl - 0.09)], [wa, FLOOR, a * (hl - 0.09)]]);
  }
  q.add(quads(boards), 0x7e6440);
  for (const x of [-0.48, -0.24, 0, 0.24, 0.48]) q.box(0.19, 0.025, hl * 1.15, x, FLOOR + 0.014, 0, mix(0xa98a58, 0x8a6c42, speck(Math.round(x * 50))));
  // The gunwale, a capping with its rubber; stem and stern posts; a ring at each.
  for (const s of [-1, 1]) line(q, ts.map((t): P3 => { const p = skin(t, 1, s); return [p[0], p[1] + 0.012, p[2]]; }), 0.036, 0x8c6a3c, 5);
  for (const s of [-1, 1]) {
    line(q, [[0, keel(1) - 0.02, s * (hl - 0.16)], [0, 0.45, s * (hl - 0.06)], [0, sheer(1) + 0.11, s * (hl - 0.035)]], 0.035, 0x8c6a3c, 5);
    q.add(new THREE.TorusGeometry(0.045, 0.01, 4, 8).translate(0, sheer(1) - 0.1, s * (hl - 0.24)), 0xa8acac);
    // Her end sheets: a little deck in each end.
    const list: [P3, P3, P3, P3][] = [];
    const e = [0.78, 0.86, 0.93, 0.985].map((t) => t * s);
    for (let i = 0; i < 3; i++) {
      const [a, b] = s > 0 ? [e[i]!, e[i + 1]!] : [e[i + 1]!, e[i]!];
      const y = sheer(0.85) - 0.1;
      list.push([[-wide(a, y) - 0.012, y, a * (hl - 0.09)], [-wide(b, y) - 0.012, y, b * (hl - 0.09)], [wide(b, y) + 0.012, y, b * (hl - 0.09)], [wide(a, y) + 0.012, y, a * (hl - 0.09)]]);
    }
    q.add(quads(list), 0xa98a58);
  }
  // Risings along her sides, and the thwarts that stand on them, each kneed to the gunwale, a stretcher before it.
  const RISE = T - 0.4;
  for (const s of [-1, 1]) line(q, ts.slice(2, -2).map((t): P3 => [s * (wide(t, RISE) - 0.012), RISE, t * (hl - 0.09)]), 0.026, 0x8c6a3c, 4);
  for (const z of [-2.4, -0.8, 0.8, 2.4]) {
    const w = Math.min(wide((z - 0.13) / hl, RISE), wide((z + 0.13) / hl, RISE)) + 0.012;
    q.box(w * 2, 0.045, 0.25, 0, RISE + 0.045, z, 0xb3925e);
    for (const s of [-1, 1]) q.add(new THREE.BoxGeometry(0.04, 0.24, 0.05).rotateZ(s * -0.35).translate(s * (w - 0.06), RISE + 0.16, z), 0x8c6a3c);
    q.box(0.05, FLOOR < RISE ? RISE - FLOOR : 0.2, 0.05, 0, (RISE + FLOOR) / 2, z, 0x8c6a3c);
    if (z < 2) q.box(wide((z + 0.85) / hl, FLOOR + 0.02) * 1.9, 0.05, 0.09, 0, FLOOR + 0.05, z + 0.78, 0x8c6a3c);
  }
  // Oars laid along the thwarts, blades forward, leather at the looms.
  for (const [x, z] of [[-0.62, 0.1], [-0.5, -0.12], [0.5, 0.05], [0.62, -0.1]] as const) {
    const y = RISE + 0.095;
    line(q, [[x, y, z + 2.45], [x, y, z - 1.7]], 0.027, SPAR, 5);
    q.add(new THREE.BoxGeometry(0.13, 0.018, 0.72).translate(x, y, z - 1.95), 0xd8d2c0).add(new THREE.CylinderGeometry(0.033, 0.033, 0.3, 6).rotateX(Math.PI / 2).translate(x, y, z + 1.1), 0x5a3a22);
  }
  // Crutches in the gunwale, her baler, a coil of line in the bow.
  for (const z of [-1.7, 0, 1.7]) for (const s of [-1, 1]) {
    const p = skin(z / hl, 1, s);
    q.box(0.02, 0.09, 0.02, p[0], p[1] + 0.05, z, 0x8a8e8e).add(new THREE.TorusGeometry(0.045, 0.009, 4, 6, Math.PI).rotateX(Math.PI).translate(p[0], p[1] + 0.135, z), 0x8a8e8e);
  }
  q.cyl(0.1, 0.075, 0.13, 8, 0.22, FLOOR + 0.09, 1.95, 0x9aa09e);
  for (let i = 0; i < 3; i++) q.add(new THREE.TorusGeometry(0.17, 0.02, 4, 10).rotateX(Math.PI / 2).translate(0, FLOOR + 0.05 + i * 0.035, -2.95), ROPE);
  // The rudder on its pintles, and the tiller over the end sheets.
  const rz = hl - 0.02;
  q.box(0.03, 0.9, 0.32, 0, 0.53, rz + 0.13, WHITE).box(0.03, 0.22, 0.32, 0, -0.03, rz + 0.13, 0x8a3a30);
  line(q, [[0, sheer(1) + 0.06, rz + 0.12], [0, sheer(1) + 0.1, rz - 0.4], [0.04, sheer(1) + 0.08, rz - 0.95]], 0.024, 0x8c6a3c, 5);
  for (const y of [0.25, 0.7]) q.box(0.05, 0.03, 0.12, 0, y, rz - 0.01, 0xa8acac);
  // Her painter, from the ring in the bow up to the boom, slack in it.
  line(q, [[0, sheer(1) - 0.12, -hl + 0.24], [0.12, 1.5, -hl + 1.0], [0.36, 2.8, -1.7], [0.6, 4.3, 0]], 0.018, ROPE, 4);
  g.add(mesh(q));
  return g;
}

/**
 * The painters' stage: planks on two horned bearers, slung in bridles from her deck edge, a lifeline between them; and
 * on it a morning's work: three pots, brushes, a long roller, a cloth, a kettle of tea, and a good deal of the grey.
 */
export function paintStage(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const q = new Pile();
  const len = Number(p.data?.len ?? 4);
  const y = Number(p.data?.y ?? 2.3);
  const w = Number(p.data?.out ?? 0.75);
  for (let i = 0; i < 3; i++) q.box(w / 3 - 0.012, 0.05, len - (i === 1 ? 0.0 : 0.05), -w / 2 + ((i + 0.5) * w) / 3, y - 0.025, 0, mix(PLANK, 0x776446, speck(i, 2) * 0.6));
  for (const z of [-len / 2 + 0.25, len / 2 - 0.25]) {
    q.box(w + 0.1, 0.07, 0.09, 0, y - 0.085, z, 0x6a5636);
    // The bridle: from both horns to one part, and that up to her deck edge.
    const eye: P3 = [w * 0.28, y + 1.3, z];
    for (const s of [-1, 1]) line(q, [[s * (w / 2 + 0.015), y - 0.085, z], [s * (w / 2 + 0.015), y + 0.05, z], eye], 0.018, ROPE, 4).add(new THREE.TorusGeometry(0.055, 0.018, 4, 8).rotateX(Math.PI / 2).translate(s * (w / 2 + 0.012), y - 0.05, z), ROPE);
    line(q, [eye, [w / 2, 6.3, z]], 0.022, ROPE, 5);
    q.lump(0.045, eye[0], eye[1], eye[2], ROPE, 0x97835a, [1, 1.4, 1], true);
    // The tail of the fall, hitched and hanging.
    line(q, [[w * 0.28, y + 1.3, z], [w * 0.2, y + 0.7, z + 0.05], [w * 0.26, y + 0.02, z + 0.02]], 0.014, 0x9e8a62, 4);
  }
  line(q, [[-w * 0.1, y + 0.72, -len / 2 + 0.25], [-w * 0.2, y + 0.6, 0], [-w * 0.1, y + 0.72, len / 2 - 0.25]], 0.012, ROPE, 4);
  // The pots: two of the grey and one of the red lead, with their wires, drips and brushes.
  for (const [x, z, hex] of [[-0.2, -0.55, GREY], [-0.17, 0.72, GREY], [0.12, 0.34, 0x9a4a2c]] as const) {
    q.cyl(0.11, 0.1, 0.22, 10, x, y + 0.11, z, 0x8a9296).cyl(0.099, 0.099, 0.012, 10, x, y + 0.212, z, hex);
    q.add(new THREE.TorusGeometry(0.112, 0.008, 4, 10).rotateX(Math.PI / 2).translate(x, y + 0.22, z), 0x6a7276).add(new THREE.TorusGeometry(0.115, 0.005, 3, 8, Math.PI).rotateX(-1.1).translate(x, y + 0.2, z), 0x9a9e9e);
    q.box(0.03, 0.12, 0.008, x + 0.02, y + 0.15, z - 0.107, hex).box(0.018, 0.17, 0.008, x - 0.03, y + 0.125, z - 0.106, hex);
    line(q, [[x + 0.02, y + 0.2, z], [x + 0.12, y + 0.42, z + 0.05]], 0.012, 0xc09a5c, 5);
  }
  // A brush laid down wet; the long-handled one; a cloth; blots where all of them have been.
  line(q, [[-0.26, y + 0.02, 0.05], [-0.1, y + 0.02, 1.35]], 0.016, 0xc09a5c, 5);
  q.box(0.11, 0.035, 0.16, -0.272, y + 0.02, -0.05, GREY);
  q.add(new THREE.SphereGeometry(0.13, 7, 4).scale(1, 0.32, 0.8).translate(0.2, y + 0.02, -1.0), 0xb8b0a0);
  for (const [x, z, r] of [[-0.05, -0.2, 0.1], [0.18, 0.9, 0.07], [-0.24, 1.55, 0.12], [0.1, -1.45, 0.08], [0.02, 0.62, 0.05]] as const) q.add(new THREE.CircleGeometry(r, 9).rotateX(-Math.PI / 2).translate(x, y + 0.003, z), GREY);
  // Runs of it over the outboard plank's edge.
  for (let i = 0; i < 7; i++) q.box(0.006, 0.05 + speck(i, 4) * 0.09, 0.03, -w / 2 - 0.0, y - 0.05 - speck(i, 4) * 0.03, -1.5 + i * 0.47 + speck(i) * 0.2, GREY);
  // The tea: an enamel can and two mugs. They are guests of the Soviet Navy for the morning.
  q.cyl(0.055, 0.075, 0.16, 9, 0.22, y + 0.08, -0.32, 0x4a6a8a).cyl(0.025, 0.055, 0.03, 9, 0.22, y + 0.175, -0.32, 0x4a6a8a);
  line(q, [[0.275, y + 0.06, -0.32], [0.33, y + 0.13, -0.32]], 0.013, 0x4a6a8a, 5);
  for (const dz of [-0.55, -0.68]) q.cyl(0.036, 0.034, 0.075, 8, 0.24, y + 0.038, dz, 0xe9e7de).cyl(0.03, 0.03, 0.004, 8, 0.24, y + 0.0765, dz, 0x7a4a2a);
  g.add(mesh(q));
  return g;
}

/**
 * A boat boom: a spar swung out from her side on a gooseneck, its topping lift and guys to bands at its end, a Jacob's
 * ladder to the water and two boat ropes with thimbles in them. One mesh (it was a mesh a rung).
 */
export function boatBoom(p: Prop): THREE.Group {
  const q = new Pile();
  const len = Number(p.data?.len ?? 8.6);
  const y = Number(p.data?.y ?? 4.4);
  const r = Number(p.data?.r ?? 0.16);
  const [a, b] = [len / 2, -len / 2];
  q.add(new THREE.CylinderGeometry(r * 0.86, r, len - 0.24, 12).rotateZ(Math.PI / 2).translate(-0.12, y, 0), SPAR);
  // The heel: a plate on her side, the lugs and the pin the spar turns on, its iron shoe.
  q.box(0.05, 0.62, 0.44, a - 0.03, y, 0, GREY).cyl(0.035, 0.035, 0.44, 8, a - 0.1, y, 0, IRON);
  for (const dy of [-0.15, 0.15]) q.box(0.18, 0.04, 0.16, a - 0.1, y + dy, 0, GREY);
  q.add(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.3, 12).rotateZ(Math.PI / 2).translate(a - 0.32, y, 0), IRON);
  const band = (x: number) => q.add(new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.07, 12).rotateZ(Math.PI / 2).translate(x, y, 0), IRON);
  for (const x of [b + 0.12, b + 1.5, b + 3.4]) band(x);
  q.add(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.06, 12).rotateZ(Math.PI / 2).translate(b + 0.03, y, 0), 0xe9e7de);
  // The topping lift to her deck edge above, and a guy forward and aft.
  line(q, [[b + 0.12, y + r * 0.8, 0], [a, y + 2.4, 0]], 0.025, ROPE);
  for (const s of [-1, 1]) line(q, [[b + 0.12, y, s * r * 0.8], [0, y + 0.12, s * 3.5], [a, y + 0.4, s * 7]], 0.02, ROPE);
  // The Jacob's ladder near its outer end, each side of it hitched over the spar.
  const lx = b + 1.5;
  for (const s of [-1, 1]) line(q, [[lx, y + r, s * 0.1], [lx, y - r - 0.05, s * 0.22], [lx, 0.2, s * 0.22]], 0.02, ROPE);
  for (let h = 0.6; h < y - 0.3; h += 0.42) q.box(0.06, 0.03, 0.48, lx, h + 0.015, 0, PLANK);
  // Two boat ropes, hanging clear of the water.
  for (const [x, y1] of [[b + 3.4, 1.5], [b + 0.6, 1.9]] as const) {
    line(q, [[x, y + r, 0.02], [x, y - r - 0.02, 0.05], [x, y1 + 0.16, 0.03]], 0.019, ROPE);
    q.add(new THREE.TorusGeometry(0.07, 0.02, 4, 10).rotateY(Math.PI / 2).translate(x, y1 + 0.09, 0.03), ROPE);
  }
  const g = new THREE.Group();
  g.add(mesh(q, p.id === 'boom2' ? 23 : 0));
  return g;
}

/**
 * The accommodation ladder: white stringers down aft from her deck edge to a grating over the water, its rails, the davit
 * and the falls it hangs by, and a white canvas dodger at its head: the mark, from down the lane.
 */
export function shipLadder(p: Prop): THREE.Group {
  const q = new Pile();
  const WHITE = 0xe9e7de;
  const len = Number(p.data?.len ?? 7);
  const top = Number(p.data?.top ?? 6.2);
  const foot = Number(p.data?.foot ?? 0.7);
  const out = Number(p.data?.out ?? 1.25);
  const [z0, z1] = [-len / 2, len / 2 - 1.1];
  const run = len - 1.1;
  const at = (t: number): [number, number] => [top - (top - foot) * t, z0 + run * t];
  const lean = Math.atan2(top - foot, run);
  // The stringers are planks on edge, shod at the foot.
  for (const s of [-1, 1]) {
    const x = s * (out / 2 - 0.05);
    q.add(new THREE.BoxGeometry(0.055, 0.24, Math.hypot(run, top - foot)).rotateX(lean).translate(x, (top + foot) / 2, (z0 + z1) / 2), WHITE);
    q.box(0.07, 0.2, 0.26, x, foot + 0.08, z1 - 0.08, IRON);
  }
  const treads = 14;
  for (let k = 1; k < treads; k++) {
    const [y, z] = at(k / treads);
    q.box(out - 0.14, 0.04, 0.26, 0, y, z, mix(PLANK, 0x776446, speck(k, 3) * 0.6)).box(out - 0.14, 0.045, 0.03, 0, y, z + 0.13, 0x8d9294);
  }
  // The grating at its foot: battens in a frame.
  for (let i = 0; i < 9; i++) q.box(out - 0.08, 0.05, 0.075, 0, foot - 0.03, z1 + 0.07 + i * 0.12, mix(PLANK, 0x776446, speck(i, 9) * 0.7));
  for (const s of [-1, 1]) q.box(0.06, 0.08, 1.1, s * (out / 2 - 0.03), foot - 0.04, z1 + 0.55, 0x8a7450);
  // The rail's stanchions and its two ropes, on the outboard side.
  const x = -out / 2 + 0.06;
  for (let k = 0; k <= 4; k++) {
    const [y, z] = at(k / 4);
    q.cyl(0.022, 0.025, 0.95, 7, x, y + 0.475, z, WHITE).lump(0.04, x, y + 0.96, z, WHITE, WHITE, [1, 1, 1], true);
  }
  for (const h of [0.95, 0.5]) line(q, [0, 0.25, 0.5, 0.75, 1].flatMap((t, i): P3[] => {
    const [y, z] = at(t);
    if (i === 4) return [[x, y + h, z]];
    const [y1, zb] = at(t + 0.125);
    return [[x, y + h, z], [x, y1 + h - 0.05, zb]];
  }), 0.018, ROPE, 4);
  // The davit over its foot, from her deck edge, and the fall to a bridle on the grating's frame.
  const dz = z1 + 0.3;
  line(q, [[out / 2 + 0.3, top - 0.55, dz], [out / 2 + 0.02, top - 0.3, dz], [out / 2 - 0.02, top + 1.3, dz], [out / 2 - 0.25, top + 1.75, dz], [0, top + 1.9, dz]], 0.05, WHITE, 7);
  // Its socket, bolted to her side under the deck's edge, and a stay to the edge itself.
  q.box(0.3, 0.6, 0.34, out / 2 + 0.08, top - 0.42, dz, GREY).box(0.16, 0.07, 0.2, out / 2, top - 0.1, dz, IRON).box(0.16, 0.07, 0.2, out / 2, top - 0.66, dz, IRON);
  line(q, [[out / 2 - 0.02, top + 1.0, dz], [out / 2 + 0.1, top + 0.02, dz + 0.7]], 0.02, WHITE, 5);
  line(q, [[0, top + 1.88, dz], [0, foot + 1.5, dz]], 0.014, 0x55585a, 4);
  for (const s of [-1, 1]) line(q, [[0, foot + 1.5, dz], [s * (out / 2 - 0.03), foot - 0.02, dz]], 0.014, 0x55585a, 4);
  q.box(0.07, 0.18, 0.09, 0, top + 1.72, dz, 0x5a4a32).box(0.07, 0.18, 0.09, 0, foot + 1.55, dz, 0x5a4a32);
  q.box(out, 1.0, 0.015, 0, top + 0.5, z0 - 0.02, WHITE);
  const g = new THREE.Group();
  g.add(mesh(q, 11));
  return g;
}
