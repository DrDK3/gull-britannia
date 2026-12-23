/**
 * (airnavy) What a gull on S-197's casing or bridge can make out: her limber holes and flooding slots cut sharp, the
 * draught marks to be read, an anchor housed in its recess, escape hatches with their wheels, rescue buoys, a capstan,
 * fairleads, the bridge's small windows, sidelights, a door in the fin's after face, louvres, lenses, the turns of her
 * lines on their bollards and the rat guards on them. Drawing only, and drawn near to only: it goes after her solid
 * shape in the same mesh (`markSolid`, `nearOnly`: src/render/afloat/nearDetail.ts), so it is no draw of its own.
 * Nothing on the casing stands more than a hand high where men or gulls walk; what is taller is at the edges, with the
 * bollards. After photographs of boats of her kind, from memory; no plan was copied.
 */
import * as THREE from 'three';
import { BRIDGE, DECK, M4_WATER, SHAFT, TOWER } from '../game/m4boat';
import type { Mesher } from './props';
import { quad } from './art4';

type P3 = readonly [number, number, number];
/** What the hull's own file knows of her shape (m4props.ts). */
export interface S197Shape {
  stern: number;
  section(a: number): [number, number][];
  deckHalf(a: number): number;
  deckY(a: number): number;
  outline(d: number): [number, number][];
  /** The fin's after housing: its ends, half breadth, and height over the bridge. */
  fair: { a0: number; a1: number; half: number; top: number };
}
/** Where the skin paints a run of holes: heights, length and gap (m), first and last (m from the skin's edge), group. */
export interface HoleRow {
  y0: number;
  y1: number;
  len: number;
  gap: number;
  from: number;
  to: number;
  group: number;
}

/** Where the footholds go up the fin's side, forward of its after end (m): clear of her number. */
export const RUNGS_AT = 0.62;

const Y = (h: number) => h - M4_WATER;
const DARK = 0x0d0f0f;
const STEEL = 0x3c4442;
const PALE = 0x7f8986;
const IRON = 0x2b2d30;
const BRASS = 0xb08a3a;
const ROPE = 0xb59a68;
const WHITE = 0xece9de;
const RED = 0xb4281c;

/** The point of her side at `a` along and `y` over the water, and the way it faces. */
function shellAt(S: S197Shape, a: number, y: number, side: number): { p: THREE.Vector3; n: THREE.Vector3 } {
  const on = (x: number) => {
    const s = S.section(x);
    let i = 1;
    while (i < s.length - 1 && s[i]![1] < y) i++;
    const [c0, y0] = s[i - 1]!;
    const [c1, y1] = s[i]!;
    const t = Math.min(1, Math.max(0, (y - y0) / Math.max(1e-6, y1 - y0)));
    return { c: c0 + (c1 - c0) * t, dc: c1 - c0, dy: y1 - y0 };
  };
  const h = on(a);
  const [f, b] = [on(a + 0.2), on(a - 0.2)];
  // Up her side by along it: outward.
  const up = new THREE.Vector3(side * h.dc, h.dy, 0);
  const along = new THREE.Vector3(side * (f.c - b.c), 0, -0.4);
  const n = up.cross(along).normalize();
  if (n.x * side < 0) n.negate();
  return { p: new THREE.Vector3(side * h.c, y, -a), n };
}

/** A flat patch on her side between two stations and two heights, `off` proud of it. */
function onSide(m: Mesher, S: S197Shape, colour: number, side: number, a0: number, a1: number, y0: number, y1: number, off: number): void {
  const at = (a: number, y: number): P3 => {
    const { p, n } = shellAt(S, a, y, side);
    return [p.x + n.x * off, p.y + n.y * off, p.z + n.z * off];
  };
  const n = shellAt(S, (a0 + a1) / 2, (y0 + y1) / 2, side).n;
  quad(m, colour, at(a0, y0), at(a1, y0), at(a1, y1), at(a0, y1), [n.x, n.y, n.z]);
}

/** Her holes, sharp: each over the one the skin has painted there. */
function holes(m: Mesher, S: S197Shape, rows: readonly HoleRow[]): void {
  for (const r of rows)
    for (const side of [1, -1]) {
      let x = r.from;
      for (let k = 0; x < r.to; k++) {
        const [a0, a1] = [S.stern + x, S.stern + x + r.len];
        const e = Math.min(0.03, r.len * 0.12);
        const h = (r.y1 - r.y0) * 0.22;
        // A slot with its ends taken in, and the worn edge that catches the light along its foot.
        onSide(m, S, DARK, side, a0 + e, a1 - e, r.y0, r.y1, 0.012);
        onSide(m, S, DARK, side, a0, a0 + e, r.y0 + h, r.y1 - h, 0.012);
        onSide(m, S, DARK, side, a1 - e, a1, r.y0 + h, r.y1 - h, 0.012);
        onSide(m, S, 0x6d7672, side, a0 + e, a1 - e, r.y0 - 0.018, r.y0, 0.013);
        x += r.len + r.gap + ((k + 1) % r.group === 0 ? r.gap * 3 : 0);
      }
    }
}

/** A wheel lying flat, its rim and three spokes. */
function wheelFlat(m: Mesher, colour: number, r: number, x: number, y: number, z: number): void {
  m.add(new THREE.TorusGeometry(r, 0.014, 3, 12).rotateX(Math.PI / 2).translate(x, y, z), colour);
  for (let k = 0; k < 3; k++) m.box(colour, r * 2, 0.014, 0.02, x, y, z, 0, (k * Math.PI) / 3);
}

/** The casing: hatches, buoys, lifting plates, the capstan and what the lines go through. */
function casing(m: Mesher, S: S197Shape): void {
  const dy = (a: number) => S.deckY(a) + 0.006;
  for (const a of [25.6, -16.6, -25.7]) {
    const y = dy(a);
    m.add(new THREE.CylinderGeometry(0.42, 0.45, 0.03, 20).translate(0, y + 0.015, -a), STEEL);
    m.add(new THREE.CylinderGeometry(0.35, 0.37, 0.03, 20).translate(0, y + 0.04, -a), 0x59625f);
    wheelFlat(m, PALE, 0.15, 0, y + 0.075, -a);
    m.box(STEEL, 0.2, 0.05, 0.14, 0, y + 0.03, -a + 0.45);
  }
  // A rescue buoy at each end, white with red quarters, flush in its ring, a lamp in its middle.
  for (const a of [27.4, -29.6]) {
    const y = dy(a);
    m.add(new THREE.CylinderGeometry(0.4, 0.42, 0.03, 20).translate(0, y + 0.015, -a), IRON);
    m.add(new THREE.CylinderGeometry(0.33, 0.36, 0.05, 20).translate(0, y + 0.035, -a), WHITE);
    for (const t of [0, Math.PI]) m.add(new THREE.CircleGeometry(0.325, 6, t, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, y + 0.064, -a), RED);
    m.add(new THREE.SphereGeometry(0.06, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, y + 0.06, -a), 0xe8e4d2);
  }
  // Lifting plates: a dark joint round each, two ring handles let in.
  for (const [a, c, l, w] of [
    [9.6, 0, 1.4, 1.1],
    [5.6, 0, 1.0, 1.1],
    [15.4, -0.6, 0.9, 0.8],
    [-15.1, 0.2, 0.8, 1.2],
    [-21.0, 0.9, 1.0, 0.7],
  ] as const) {
    const y = dy(a) + 0.004;
    for (const s of [-1, 1]) {
      m.box(0x1c1a17, w, 0.004, 0.022, c, y, -a + (s * l) / 2);
      m.box(0x1c1a17, 0.022, 0.004, l, c + (s * w) / 2, y, -a);
      m.add(new THREE.TorusGeometry(0.045, 0.009, 3, 8).rotateX(Math.PI / 2).translate(c, y + 0.008, -a + s * (l / 2 - 0.14)), PALE);
    }
  }
  // The jackstay along the casing that a man clips himself to in a sea, on its lugs.
  for (const [a0, a1] of [
    [-24, -15],
    [4, 16.4],
  ] as const) {
    m.rod(PALE, 0.014, [-1.15, DECK - M4_WATER + 0.05, -a0], [-1.15, DECK - M4_WATER + 0.05, -a1], 4);
    for (let a = a0; a <= a1 + 0.01; a += (a1 - a0) / 5) m.box(STEEL, 0.05, 0.05, 0.05, -1.15, DECK - M4_WATER + 0.025, -a);
  }
  // The capstan's head forward, and fairleads with their rollers at bow and stern.
  const cy = S.deckY(28.6);
  m.post(IRON, 0.24, 0.24, cy, cy + 0.05, 0, -28.6, 14);
  m.post(PALE, 0.17, 0.13, cy + 0.05, cy + 0.24, 0, -28.6, 12);
  m.post(PALE, 0.2, 0.2, cy + 0.24, cy + 0.3, 0, -28.6, 14);
  for (const a of [29.4, 22.6, -18.6, -29.0])
    for (const s of [-1, 1]) {
      const c = s * (S.deckHalf(a) - 0.09);
      const y = S.deckY(a);
      m.box(IRON, 0.16, 0.035, 0.5, c, y + 0.02, -a);
      for (const d of [-0.17, 0.17]) {
        m.post(IRON, 0.05, 0.05, y + 0.03, y + 0.17, c, -a + d, 8);
        m.post(PALE, 0.065, 0.065, y + 0.17, y + 0.2, c, -a + d, 8);
      }
    }
  // Brackets under the casing's edge, seen from the jetty and the water.
  for (let a = -25; a <= 25; a += 2.5)
    for (const s of [-1, 1]) {
      const { p } = shellAt(S, a, 1.74, s);
      m.box(STEEL, 0.14, 0.14, 0.025, p.x + s * 0.02, 1.84, -a, 0, 0, s * 0.5);
    }
}

/** The strokes of the figures she carries: [x0, x1, y0, y1] in a cell one wide and one high. */
const [LO, UP, L0, R0] = [[0, 1, 0, 0.14], [0, 1, 0.86, 1], [0, 0.24, 0, 0.5], [0.76, 1, 0, 0.5]] as const;
const [MID, L1, R1] = [[0, 1, 0.43, 0.57], [0, 0.24, 0.5, 1], [0.76, 1, 0.5, 1]] as const;
const STROKES: Record<string, readonly (readonly [number, number, number, number])[]> = {
  '0': [LO, UP, L0, R0, L1, R1],
  '2': [LO, UP, MID, L0, R1],
  '4': [MID, L1, R0, R1],
  '5': [LO, UP, MID, L1, R0],
  '6': [LO, UP, MID, L0, L1, R0],
  '8': [LO, UP, MID, L0, R0, L1, R1],
};

/** Her side: draught marks, the anchor in its recess, exhausts, eyes for the slings, the guard over a screw. */
function sides(m: Mesher, S: S197Shape): void {
  for (const side of [1, -1]) {
    // Decimetres, cut in white strokes: 46 just clear of the water, 52 the highest; read upright from either side.
    for (const a of [31.2, -30.2])
      ['46', '48', '50', '52'].forEach((t, k) => {
        const y = 0.04 + k * 0.24;
        [...t].forEach((d, i) => {
          for (const [x0, x1, y0, y1] of STROKES[d]!) onSide(m, S, WHITE, side, a + side * (i * 0.13 - 0.11 + x0 * 0.09), a + side * (i * 0.13 - 0.11 + x1 * 0.09), y + y0 * 0.16, y + y1 * 0.16, 0.014);
        });
      });
    // The anchor: hawse, shank, crown and flukes, bright where the cable rubs.
    const { p, n } = shellAt(S, 29.2, 0.95, side);
    const F = new THREE.Matrix4().lookAt(n, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).setPosition(p.addScaledVector(n, 0.03));
    const put = (g: THREE.BufferGeometry, col: number) => m.add(g, col, F, { flat: true });
    m.add(new THREE.TorusGeometry(0.15, 0.04, 5, 14).translate(0, 0.24, 0), PALE, F);
    m.add(new THREE.CircleGeometry(0.13, 12).translate(0, 0.24, 0.012), DARK, F);
    put(new THREE.BoxGeometry(0.09, 0.5, 0.08).translate(0, 0, 0.05), IRON);
    put(new THREE.BoxGeometry(0.56, 0.12, 0.13).translate(0, -0.3, 0.05), IRON);
    for (const s of [-1, 1]) put(new THREE.ConeGeometry(0.09, 0.36, 4).translate(s * 0.23, -0.1, 0.06), IRON);
    // The diesels' exhaust aft, a lipped oval with soot in it.
    const e = shellAt(S, -23.4, 0.72, side);
    const E = new THREE.Matrix4().lookAt(e.n, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).setPosition(e.p.addScaledVector(e.n, 0.012));
    m.add(new THREE.TorusGeometry(0.13, 0.03, 4, 14).scale(1.7, 1, 1), STEEL, E);
    m.add(new THREE.CircleGeometry(0.12, 14).scale(1.7, 1, 1).translate(0, 0, 0.01), 0x080808, E);
    // Rungs from the tank's shoulder to the casing, where a boat comes alongside.
    for (const a of [-14.6, 10.4])
      for (let k = 0; k < 4; k++) {
        const y = 0.8 + k * 0.27;
        const f = shellAt(S, a, y, side);
        const q = f.p.addScaledVector(f.n, 0.07);
        m.box(PALE, 0.025, 0.025, 0.36, q.x, q.y, q.z);
        for (const d of [-0.18, 0.18]) m.rod(PALE, 0.012, [q.x, q.y, q.z + d], [q.x - f.n.x * 0.08, q.y - f.n.y * 0.08, q.z + d], 4);
      }
    // The guard over the screw: a bar standing off the quarter on three stays.
    const at = (a: number, out: number): P3 => {
      const g = shellAt(S, a, 0.32, side);
      return [g.p.x + side * out, 0.32, -a];
    };
    const bar = [at(-26.6, 0), at(-28, 0.42), at(-30, 0.62), at(-31.4, 0.42), at(-32.4, 0)];
    for (let i = 0; i + 1 < bar.length; i++) m.rod(STEEL, 0.04, bar[i]!, bar[i + 1]!, 6);
    for (const a of [-28, -30, -31.4]) m.rod(STEEL, 0.025, at(a, -0.02), at(a, a === -30 ? 0.62 : 0.42), 5);
  }
}

/** The fin and the bridge: windows, lamps, the door aft, louvres, lenses, what the watch uses. */
function fin(m: Mesher, S: S197Shape): void {
  // A window every half metre or so round the front of the coaming, seen from outside and from the bridge.
  for (const [d, facing] of [
    [0.012, 1],
    [-0.093, -1],
  ] as const) {
    const pts = S.outline(d).slice(2);
    const mid = pts.findIndex(([, a], i) => i > 0 && a >= pts[i - 1]![1] && (pts[i + 1]?.[1] ?? -Infinity) < a);
    for (const s of [-1, 1]) {
      // From the nose round one side.
      const run = s > 0 ? pts.slice(0, mid + 1).reverse() : pts.slice(mid);
      const at = (l: number): [number, number] => {
        for (let i = 0, rest = l; i + 1 < run.length; i++) {
          const [p, q] = [run[i]!, run[i + 1]!];
          const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (rest <= len) return [p[0] + ((q[0] - p[0]) * rest) / len, p[1] + ((q[1] - p[1]) * rest) / len];
          rest -= len;
        }
        return run[run.length - 1]!;
      };
      for (let k = 0; k < 4; k++) {
        const [p, q] = [at(0.07 + k * 0.44), at(0.07 + k * 0.44 + 0.33)];
        const nr: P3 = [facing * (Math.abs(p[1] - q[1]) + 1e-3) * Math.sign(p[0] + q[0]), 0, -facing * Math.abs(p[0] - q[0])];
        const pane = (grow: number, off: number, col: number) => {
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const nl = Math.hypot(nr[0], nr[2]);
          const g = grow / l;
          const e = (t: number, h: number): P3 => [p[0] + (q[0] - p[0]) * t + (nr[0] / nl) * off, Y(BRIDGE + h), -(p[1] + (q[1] - p[1]) * t) + (nr[2] / nl) * off];
          quad(m, col, e(-g, 0.5 - grow), e(1 + g, 0.5 - grow), e(1 + g, 0.8 + grow), e(-g, 0.8 + grow), nr);
        };
        pane(0.045, 0, 0x6c7572);
        pane(0, 0.006, 0x121a1f);
      }
    }
  }
  for (const s of [-1, 1]) {
    // The sidelights in their screens: red to port, green to starboard.
    const x = s * (TOWER.half + 0.02);
    m.box(0x1d2121, 0.03, 0.26, 0.5, x + s * 0.0, Y(BRIDGE) + 0.42, -(TOWER.a1 - 1.95));
    m.box(0x1d2121, 0.2, 0.26, 0.03, x + s * 0.1, Y(BRIDGE) + 0.42, -(TOWER.a1 - 1.95) + 0.12);
    m.add(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 10).translate(x + s * 0.09, Y(BRIDGE) + 0.42, -(TOWER.a1 - 1.95) + 0.02), s > 0 ? 0x1c8a4c : 0xb3241c);
    for (const h of [-0.09, 0.09]) m.add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 10).translate(x + s * 0.09, Y(BRIDGE) + 0.42 + h, -(TOWER.a1 - 1.95) + 0.02), BRASS);
    // A handrail each side of the footholds.
    const rx = s * (TOWER.half + 0.09);
    for (const d of [-0.28, 0.28]) {
      const z = -(TOWER.a0 + RUNGS_AT) + d;
      m.rod(PALE, 0.016, [rx, Y(DECK) + 0.55, z], [rx, Y(BRIDGE) - 0.05, z], 5);
      for (const h of [0.55, 1.5, 2.5]) m.rod(PALE, 0.012, [rx, Y(DECK) + h, z], [s * TOWER.half, Y(DECK) + h, z], 4);
    }
    // Louvres in the after housing, where the diesels breathe.
    for (let k = 0; k < 6; k++) m.box(k % 2 ? 0x59625f : 0x1a1d1d, 0.03, 0.05, 0.62, s * (S.fair.half + 0.008), Y(BRIDGE) + 0.62 + k * 0.055, 12.45);
    // A lifebuoy on the rail aft.
    m.add(new THREE.TorusGeometry(0.24, 0.055, 6, 18).translate(s * 0.95, Y(BRIDGE) + 0.62, 14.02), WHITE);
    for (let k = 0; k < 4; k++) m.add(new THREE.TorusGeometry(0.24, 0.058, 6, 4, 0.45).rotateZ((k * Math.PI) / 2 + 0.5).translate(s * 0.95, Y(BRIDGE) + 0.62, 14.02), RED);
  }
  // The door in the fin's after face: a coaming, a plate, six dogs, its wheel.
  const dz = -(TOWER.a0 - 0.03);
  const dh = Y(DECK) + 1.05;
  m.box(STEEL, 0.78, 1.62, 0.05, 0, dh, dz);
  m.box(0x5d6764, 0.66, 1.5, 0.06, 0, dh, dz + 0.02);
  for (const s of [-1, 1]) for (const h of [-0.55, 0, 0.55]) m.box(PALE, 0.13, 0.035, 0.03, s * 0.32, dh + h, dz + 0.065, 0, 0, s * 0.35);
  m.add(new THREE.TorusGeometry(0.11, 0.014, 4, 12).translate(0, dh + 0.1, dz + 0.1), PALE);
  m.box(PALE, 0.2, 0.02, 0.02, 0, dh + 0.1, dz + 0.1);
  m.box(PALE, 0.02, 0.2, 0.02, 0, dh + 0.1, dz + 0.1);
  // Up the housing's back: rungs; the overtaking lamp over them; a whip aerial with its insulator.
  for (let k = 0; k < 5; k++) m.box(PALE, 0.28, 0.022, 0.05, 0, Y(BRIDGE) + 0.35 + k * 0.32, -(S.fair.a0 - 0.02));
  m.add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8).translate(0, Y(BRIDGE) + 1.98, -(S.fair.a0 + 0.12)), 0xe8e4d2);
  m.add(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 8).translate(0, Y(BRIDGE) + 2.05, -(S.fair.a0 + 0.12)), IRON);
  m.post(0xe6dfc6, 0.04, 0.03, Y(BRIDGE) + 0.02, Y(BRIDGE) + 0.22, 1.15, 13.6, 8);
  m.rod(IRON, 0.009, [1.15, Y(BRIDGE) + 0.22, 13.6], [1.3, Y(BRIDGE) + 3.6, 13.9], 4);
  // The masthead lamp on the wire's post.
  m.box(IRON, 0.1, 0.14, 0.1, 0, Y(BRIDGE) + 1.75, -(TOWER.a1 - 0.12));
  m.add(new THREE.SphereGeometry(0.05, 8, 6).translate(0, Y(BRIDGE) + 1.75, -(TOWER.a1 - 0.05)), 0xe8e4d2);
  // Lenses in the periscopes' heads, bezels round them; a guard ring under each.
  const top = Y(BRIDGE + S.fair.top);
  m.add(new THREE.TorusGeometry(0.036, 0.01, 4, 10).translate(0, top + 1.87, 11.95 - 0.08), BRASS);
  m.add(new THREE.CircleGeometry(0.05, 10).rotateY(Math.PI).translate(0, top + 0.9, 12.45 - 0.112), 0x20363e);
  for (const h of [0.55, 1.2]) m.add(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10).translate(0, top + h, 11.95), PALE);
  // On the bridge: voice pipes with their covers, a gyro repeater, the engine telegraph, and a box for the flags.
  for (const [a, c] of [
    [TOWER.a1 - 1.5, 1.12],
    [TOWER.a1 - 1.75, 1.12],
  ] as const) {
    m.post(BRASS, 0.035, 0.035, Y(BRIDGE) + 0.02, Y(BRIDGE) + 0.82, c, -a, 8);
    m.post(BRASS, 0.035, 0.075, Y(BRIDGE) + 0.82, Y(BRIDGE) + 0.94, c, -a, 10);
  }
  m.box(STEEL, 0.1, 0.34, 0.3, -1.2, Y(BRIDGE) + 0.62, -(TOWER.a1 - 2.3));
  m.add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 14).rotateZ(Math.PI / 2).translate(-1.14, Y(BRIDGE) + 0.64, -(TOWER.a1 - 2.3)), WHITE);
  m.box(0x5b6461, 0.3, 0.5, 0.8, -1.1, Y(BRIDGE) + 0.27, -(SHAFT.a0 - 0.9));
  for (let k = 0; k < 4; k++) m.box([RED, WHITE, 0x2a4b8c, 0xd9b53a][k]!, 0.02, 0.1, 0.13, -0.945, Y(BRIDGE) + 0.32, -(SHAFT.a0 - 0.9) - 0.28 + k * 0.18);
}

/** Alongside: turns on the bollards, a coil or two, and a rat guard on every line. */
export function s197Lines(m: Mesher, S: S197Shape, lines: readonly { from: P3; to: P3; sag: number }[], bollards: readonly { a: number; c: number }[]): void {
  for (const b of bollards) {
    const y = S.deckY(b.a);
    for (const d of [-0.22, 0.22]) for (let k = 0; k < 3; k++) m.add(new THREE.TorusGeometry(0.135, 0.03, 4, 12).rotateX(Math.PI / 2 + 0.05).translate(b.c, y + 0.09 + k * 0.055, -b.a + d), ROPE);
    for (const s of [-1, 1]) m.rod(ROPE, 0.028, [b.c - 0.12 * s, y + 0.2, -b.a - 0.2], [b.c + 0.12 * s, y + 0.2, -b.a + 0.2], 5);
    // What is left over, coiled down inboard of it.
    for (let k = 0; k < 4; k++) m.add(new THREE.TorusGeometry(0.24 - k * 0.055, 0.026, 4, 14).rotateX(Math.PI / 2).translate(b.c - 0.62, y + 0.032, -b.a), ROPE);
  }
  for (const l of lines) {
    const t = 0.34;
    const at = new THREE.Vector3(l.from[0] + (l.to[0] - l.from[0]) * t, l.from[1] + (l.to[1] - l.from[1]) * t - l.sag * 4 * t * (1 - t), l.from[2] + (l.to[2] - l.from[2]) * t);
    const d = new THREE.Vector3(l.to[0] - l.from[0], 0, l.to[2] - l.from[2]).normalize();
    const M = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1));
    m.add(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 16), 0xb9beba, M);
    m.add(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 8), IRON, M);
  }
}

export function s197Gear(m: Mesher, S: S197Shape, rows: readonly HoleRow[]): void {
  holes(m, S, rows);
  casing(m, S);
  sides(m, S);
  fin(m, S);
}
