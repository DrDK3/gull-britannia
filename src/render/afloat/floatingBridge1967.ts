import * as THREE from 'three';
import { Kit, VMAT, lifebuoy, place } from '../vessels';
import { addPerson } from '../traffic';
import { HALF_BEAM, HALF_LEN, PADDLE_PORT, PADDLE_STBD, RAMP_HALF, TOWER } from '../../gull/game/m5ferry';
import { bitts, bollard, coil, deckLight, horn, ladder } from './deckGear';
import { shade } from './fitOut';
import { drum, faces, hatch, wire } from './warGear';
import { nearOnly } from './nearDetail';
import { spread, wall, type Opening } from './shipwright';

/**
 * Gull Britannia: (ships2) the Higher Ferry, floating bridge No. 7 of 1960, redrawn inside the outline she is measured by
 * (`outline`: src/gull/view/m5props.ts ferryOutline, given to `Kit.solid`). Everything that stands on her deck is where it
 * was: File 5 plays on her, her ladder is Kulik's, her cars and people are placed by her deck's own plan.
 *
 * Known (docs/1967/afloat.md; Simplon's page on the Dart's car ferries): built in 1960, diesel-electric, a paddle wheel each
 * side, guided by two wires laid across the river, 18 cars. Her colours by 1967 and the tower's arrangement are estimates.
 *
 * Frame: x to starboard as she heads for Kingswear, y up from her car deck, z aft (Kingswear's end is at -z).
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = VMAT.paint;
const L = HALF_LEN;
const B = HALF_BEAM;
/** The water, under her deck. */
const W = -1;
const PAINT = 0xeeece4;
const GREEN = 0x3f6b4a;
const DARK = 0x2c4c35;
const OXIDE = 0x6e3023;
const IRON = 0x2b2d30;
const STEEL = 0x74736d;
const PLANK = 0x846a4c;

const tone = (i: number, j: number) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Her plate hull: bands of paint, the ends raked down from the ramps' hinges, no two plates of quite one colour. */
function pontoon(kit: Kit): void {
  const rows: [number, number, number][] = [[W - 1.2, 1.6, OXIDE], [W - 0.1, 1.0, 0x4b3a26], [W + 0.08, 0.86, GREEN], [-0.22, 0, PAINT], [0.02, 0, PAINT]];
  const n = 20;
  for (let j = 0; j + 1 < rows.length; j++) {
    const [[y0, a0, c], [y1, a1]] = [rows[j]!, rows[j + 1]!];
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const z = (f: number, inset: number) => (2 * f - 1) * (L - inset);
      const q = [V(s * B, y0, z(i / n, a0)), V(s * B, y1, z(i / n, a1)), V(s * B, y1, z((i + 1) / n, a1)), V(s * B, y0, z((i + 1) / n, a0))];
      faces(kit, [s > 0 ? q : q.reverse()], shade(c, 0.93 + 0.13 * tone(Math.floor((i + j) / 2), j + s)));
    }
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x = (k: number) => -B + (2 * B * k) / 4;
      const q = [V(x(i), y0, e * (L - a0)), V(x(i), y1, e * (L - a1)), V(x(i + 1), y1, e * (L - a1)), V(x(i + 1), y0, e * (L - a0))];
      faces(kit, [e > 0 ? q.reverse() : q], shade(c, 0.93 + 0.12 * tone(i, j + 9)));
    }
  }
  for (const s of [-1, 1]) {
    kit.box(0.12, 0.14, 2 * L, P, 0x1a1c1d, s * (B + 0.04), -0.32, 0);
    kit.box(0.1, 0.1, 2 * L - 2, P, 0x1a1c1d, s * (B + 0.03), W + 0.25, 0);
  }
}

/** Her car deck in plates, worn along the wheels' three tracks; planked walkways; the kerbs between. */
function deck(kit: Kit): void {
  const [n, m] = [10, 4];
  const x1 = B - 1.3;
  const flat = (x0: number, xb: number, z0: number, zb: number, y: number, c: number) => faces(kit, [[V(x0, y, z0), V(x0, y, zb), V(xb, y, zb), V(xb, y, z0)]], c);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const z = (k: number) => -L + 0.02 + ((2 * L - 0.04) * k) / n;
    flat(-x1 + (2 * x1 * j) / m, -x1 + (2 * x1 * (j + 1)) / m, z(i), z(i + 1), 0.01, shade(STEEL, 0.9 + 0.2 * tone(i, j)));
  }
  for (const x of [-2.0, 0.4, 2.8]) for (const d of [-0.72, 0.72]) for (let i = 0; i < 6; i++) flat(x + d - 0.16, x + d + 0.16, -L + 0.3 + i * 6.9, -L + 0.3 + (i + 1) * 6.9, 0.016, shade(STEEL, 0.8 + 0.1 * tone(i, x + d))); // the lead: wear, a shade under the plate (darker, they read as painted lanes)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) {
      const [a, b] = [B - 1.3 + k * 0.295, B - 1.3 + (k + 1) * 0.295];
      flat(s > 0 ? a : -b, s > 0 ? b : -a, -L + 0.3 + i * 6.9, -L + 0.3 + (i + 1) * 6.9, 0.06, shade(PLANK, 0.85 + 0.28 * tone(i + k * 3, k + s)));
    }
    for (const e of [-1, 1]) flat(s > 0 ? x1 : -B, s > 0 ? B : -x1, e > 0 ? L - 0.32 : -L, e > 0 ? L : -L + 0.32, 0.03, shade(PAINT, 0.9));
    kit.box(0.12, 0.12, 2 * L - 0.6, P, PAINT, s * (B - 1.32), 0.06, 0);
    kit.box(0.12, 0.08, 2 * L - 0.02, P, PAINT, s * (B - 0.06), 0.03, 0);
  }
  kit.drawing(() => {
    // The plates' laps and the bars across them for the wheels to bite on, oil where the cars stand, the planks' seams.
    for (let i = 1; i < n; i++) kit.box(2 * x1, 0.006, 0.03, P, 0x484743, 0, 0.014, -L + (2 * L * i) / n);
    for (let j = 1; j < m; j++) kit.box(0.03, 0.006, 2 * L - 0.1, P, 0x484743, -x1 + (2 * x1 * j) / m, 0.014, 0);
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) kit.box(2 * RAMP_HALF - 0.2, 0.018, 0.045, P, 0x55544f, 0, 0.018, e * (L - 0.75 - i * 0.34));
    for (let i = 0; i < 14; i++) {
      const [x, z, r] = [[-2.0, 0.4, 2.8][i % 3]! + (tone(i, 2) - 0.5) * 0.5, [-17.5, -12.5, -7.5, 7.5, 12.5, 17.5][i % 6]! + (tone(i, 5) - 0.5) * 2.4, 0.14 + 0.2 * tone(i, 7)];
      faces(kit, [Array.from({ length: 9 }, (_, k) => V(x + Math.cos((-k / 9) * Math.PI * 2) * r * (0.8 + 0.4 * tone(k, i)), 0.019, z + Math.sin((-k / 9) * Math.PI * 2) * r * 1.5))], 0x35342f, true);
    }
    for (const s of [-1, 1]) for (let k = 1; k < 4; k++) kit.box(0.014, 0.004, 2 * L - 0.7, P, 0x3d2f20, s * (B - 1.3 + k * 0.295), 0.062, 0);
    // Cleats for ropes in the kerbs, and the scuppers through them, dark.
    for (const s of [-1, 1]) for (let z = -L + 3; z < L - 2; z += 4) kit.box(0.13, 0.05, 0.3, P, 0x1a1c1d, s * (B - 1.32), 0.035, z);
    // Outside: the butts of her plates with their double row of rivets, seams, rust below the scuppers, tyres at her corners.
    for (const s of [-1, 1]) {
      for (let z = -L + 2.05; z < L - 1.5; z += 2.1) {
        kit.box(0.014, 0.76, 0.05, P, DARK, s * (B + 0.004), W + 0.4, z);
        for (const d of [-0.09, 0.09]) for (let k = 0; k < 4; k++) kit.box(0.016, 0.03, 0.03, P, shade(GREEN, 1.12), s * (B + 0.005), W + 0.14 + k * 0.17, z + d);
        faces(kit, [[V(s * (B + 0.009), -0.4, z + 0.98), V(s * (B + 0.009), -0.4, z + 1.08), V(s * (B + 0.009), W + 0.3, z + 1.05), V(s * (B + 0.009), W + 0.3, z + 1.01)]], 0x74492c, true);
      }
      for (const z of [-L + 2.6, -L * 0.5, L * 0.5, L - 2.6]) {
        kit.add(new THREE.TorusGeometry(0.34, 0.12, 7, 16), VMAT.rubber, undefined, place(s * (B + 0.2), -0.42, z, Math.PI / 2));
        for (const d of [-0.12, 0.12]) wire(kit, V(s * (B + 0.2), -0.14, z + d * 0.5), V(s * (B - 0.02), 0.07, z + d), 0.016, IRON, 4);
      }
    }
  });
}

/** A paddle box: a curved casing over the wheel, open below; on its face the fan of slots the air and spray leave by. */
function paddleBox(kit: Kit, side: number, p: typeof PADDLE_PORT): void {
  const r = (p.x1 - p.x0) / 2;
  const [foot, yc] = [-0.25, 0.35];
  const ry = p.top - yc;
  const [ci, co] = side > 0 ? [p.c0, p.c1] : [p.c1, p.c0];
  const N = 14;
  const on = (x: number, th: number, k = 1) => V(x, yc + Math.sin(th) * ry * k, -Math.cos(th) * r * k);
  const th = (i: number) => (Math.PI * i) / N;
  // The casing's top, in planks.
  for (let i = 0; i < N; i++) faces(kit, [[on(co, th(i)), on(co, th(i + 1)), on(ci, th(i + 1)), on(ci, th(i))]], shade(PAINT, 0.93 + 0.09 * tone(i, side)), true);
  // The two faces, from the foot up, the outer one a board of tongued deals.
  for (const x of [ci, co]) {
    for (let i = 0; i < N; i++) faces(kit, [[V(x, yc, 0), on(x, th(i)), on(x, th(i + 1))]], shade(PAINT, x === co ? 0.95 + 0.06 * (i % 2) : 0.96), true);
    faces(kit, [[V(x, foot, -r), V(x, foot, r), V(x, yc, r), V(x, yc, -r)]], shade(PAINT, 0.95), true);
  }
  // The green rim, standing proud of the outer face, and the board's own foot rail.
  for (let i = 0; i < N; i++) {
    const [a, b] = [th(i), th(i + 1)];
    const x = co + side * 0.05;
    faces(kit, [[on(x, a, 0.93), on(x, b, 0.93), on(x, b, 1.015), on(x, a, 1.015)], [on(x, a, 1.015), on(x, b, 1.015), on(co - side * 0.12, b, 1.015), on(co - side * 0.12, a, 1.015)]], DARK, true);
  }
  kit.box(0.1, 0.12, 2 * r, P, DARK, co + side * 0.02, foot + 0.05, 0);
  // The fan: slots radiating over the name board, dark within (well clear of it: its top is at 1.5 m).
  const slots = 9;
  for (let i = 0; i < slots; i++) {
    const a = Math.PI * (0.2 + (0.6 * (i + 0.5)) / slots);
    const w = 0.032;
    const x = co + side * 0.012;
    const k0 = Math.max(0.66, (1.62 - yc) / (Math.sin(a) * ry));
    if (k0 < 0.84) faces(kit, [[on(x, a - w, k0), on(x, a + w, k0), on(x, a + w * 0.8, 0.88), on(x, a - w * 0.8, 0.88)]], 0x15191a, true);
  }
  kit.drawing(() => {
    for (let i = 0; i <= slots; i++) {
      const a = Math.PI * (0.2 + (0.6 * i) / slots);
      const k0 = Math.max(0.66, (1.62 - yc) / (Math.sin(a) * ry));
      if (k0 < 0.88) wire(kit, on(co + side * 0.02, a, k0), on(co + side * 0.02, a, 0.92), 0.022, DARK, 4);
    }
    // The slots along the foot the water leaves by, the lap of each plank over the top, bolts round the rim, the brackets under.
    for (let i = 0; i < 9; i++) kit.box(0.02, 0.26, 0.2, P, 0x15191a, co + side * 0.004, 0.12, -2.2 + i * 0.55);
    for (let i = 1; i < N; i++) wire(kit, on(ci, th(i), 1.004), on(co, th(i), 1.004), 0.014, 0xb9b6aa, 3);
    for (let i = 0; i < N * 2; i++) {
      const q = on(co + side * 0.055, th(i / 2 + 0.25), 0.972);
      kit.box(0.02, 0.045, 0.045, P, shade(DARK, 1.35), q.x, q.y, q.z);
    }
    for (const z of [-2.7, -0.9, 0.9, 2.7]) wire(kit, V(side * B, W + 0.35, z), V(co - side * 0.06, foot, z), 0.05, DARK, 4);
    // Steps up the after side of the box for whoever greases the shaft, and an inspection door in the inner face.
    for (let k = 0; k < 4; k++) wire(kit, V(ci + side * 0.5, 0.45 + k * 0.42, r * Math.sqrt(Math.max(0, 1 - ((0.1 + k * 0.42) / ry) ** 2)) + 0.05), V(ci + side * 1.0, 0.45 + k * 0.42, r * Math.sqrt(Math.max(0, 1 - ((0.1 + k * 0.42) / ry) ** 2)) + 0.05), 0.018, IRON, 4);
  });
}

/** The control tower: the engine room's casing below, with its door, ports and exhaust; the wheelhouse glazed all round above. */
function tower(kit: Kit, manned: boolean): void {
  const T = TOWER;
  const [x0, x1, z0, z1] = [T.c0, T.c1, -T.x1, -T.x0];
  const [xm, zm] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [lx, lz] = [x1 - x0, z1 - z0];
  const four = (y0: number, y1: number, colour: number, o: { port: Opening[]; stbd: Opening[]; front: Opening[]; back: Opening[]; inside?: number; frame: number }) => {
    const w = { inside: o.inside, frame: o.frame, deep: 0.07 };
    wall(kit, [x0, z0], [x0, z1], y0, y1, o.port, colour, w);
    wall(kit, [x1, z1], [x1, z0], y0, y1, o.stbd, colour, w);
    wall(kit, [x1, z0], [x0, z0], y0, y1, o.front, colour, w);
    wall(kit, [x0, z1], [x1, z1], y0, y1, o.back, colour, w);
  };
  const port = (s: number): Opening => ({ s, sill: 1.35, w: 0.42, h: 0.42, kind: 'glass' });
  four(0, 2.6, PAINT, {
    // The door on the car deck's side is clear of the ladder, which is Kulik's.
    port: [], stbd: [{ s: 1.35, sill: 0.12, w: 0.8, h: 1.9, kind: 'door', colour: DARK }, port(2.4)],
    front: [port(0.6), port(1.6)], back: [port(0.6), port(1.6)], frame: DARK,
  });
  kit.box(lx + 0.08, 0.14, lz + 0.08, P, DARK, xm, 2.65, zm);
  const lights = (l: number, n: number) => spread(l, n, (l - 0.3) / n - 0.08, 1.92, 0.78, 'open', 0.13);
  four(2.72, 5.5, PAINT, { port: lights(lz, 3), stbd: lights(lz, 3), front: lights(lx, 3), back: lights(lx, 3), inside: 0xb9c2b4, frame: DARK });
  kit.box(lx + 0.3, 0.12, lz + 0.3, P, PAINT, xm, 5.55, zm);
  kit.box(lx + 0.34, 0.08, lz + 0.34, P, DARK, xm, 5.65, zm);
  kit.box(lx + 0.2, 0.5, lz + 0.2, P, PAINT, xm, 5.95, zm);
  drum(kit, 0.04, 0.03, 2.2, 6, IRON, xm, 7.3, zm);
  // The engines' exhaust up her after corner, on the river's side.
  drum(kit, 0.11, 0.11, 6.6, 7, 0x3a3c3d, x0 - 0.16, 3.4, z1 - 0.35);
  kit.drawing(() => {
    ladder(kit, V(x1 + 0.08, 0.02, z1 - 0.3), V(x1 + 0.08, 5.6, z1 - 0.3), 0.5, IRON, V(0, 0, 1));
    // The sole, the head, the desk with its two controllers and the wire's strain gauge, and the man at them.
    kit.box(lx - 0.16, 0.04, lz - 0.16, P, 0x6b4f33, xm, 2.76, zm);
    kit.box(lx - 0.16, 0.03, lz - 0.16, P, 0xd9d5c6, xm, 5.46, zm);
    kit.box(0.5, 0.95, 1.4, P, 0x55604f, x1 - 0.42, 3.24, zm);
    kit.box(0.54, 0.05, 1.46, P, 0x2b2d30, x1 - 0.42, 3.74, zm);
    for (const d of [-0.45, 0.45]) {
      kit.add(new THREE.CylinderGeometry(0.13, 0.15, 0.2, 12), VMAT.gloss, 0x20232a, place(x1 - 0.42, 3.86, zm + d));
      wire(kit, V(x1 - 0.42, 3.96, zm + d), V(x1 - 0.66, 4.04, zm + d + 0.08), 0.02, 0xb08d3e, 5);
      kit.add(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12).rotateZ(Math.PI / 2), VMAT.gloss, 0xb08d3e, place(x1 - 0.3, 4.05, zm + d * 0.35));
    }
    // (crew) File 5's own man; the river's ferry has hers from the game, alive (src/gull/game/crew.ts).
    if (manned) addPerson(kit, xm + 0.05, 2.78, zm, -Math.PI / 2, 77);
    // Outside: louvres to the engine room, a hood over the door, hand rails, the exhaust's lagging, brackets and cap.
    for (let k = 0; k < 7; k++) kit.box(0.04, 0.05, 1.1, P, shade(PAINT, 0.72), x0 - 0.012, 0.3 + k * 0.1, zm - 0.35);
    kit.box(0.26, 0.04, 1.0, P, DARK, x1 + 0.13, 2.18, z1 - 1.35);
    wire(kit, V(x1 + 0.05, 0.9, z1 - 1.85), V(x1 + 0.05, 1.5, z1 - 1.85), 0.018, IRON, 4);
    for (const y of [0.9, 2.4, 4.3, 5.9]) kit.box(0.3, 0.04, 0.26, P, IRON, x0 - 0.12, y, z1 - 0.35);
    drum(kit, 0.02, 0.17, 0.07, 8, IRON, x0 - 0.16, 6.86, z1 - 0.35);
    drum(kit, 0.018, 0.018, 0.16, 4, IRON, x0 - 0.16, 6.76, z1 - 0.35);
    // Welded seams of the casing, bolts of the green band, drips of rust under the roof.
    for (const x of [x0 - 0.004, x1 + 0.004]) kit.box(0.008, 2.55, 0.02, P, 0xc6c3b8, x, 1.3, zm + (x > xm ? -0.5 : 0.5));
    for (const [x, z, h] of [[x0 - 0.008, z0 + 0.4, 0.5], [x1 + 0.008, z0 + 0.7, 0.36], [x0 - 0.008, z1 - 0.9, 0.42]] as const) faces(kit, [[V(x, 2.58, z - 0.03), V(x, 2.58, z + 0.03), V(x, 2.58 - h, z)]], 0xa58363, true);
    // On the roof: a grab rail, the horn, the wheelhouse's ventilator, a lamp over the deck each way.
    const c = [V(x0 - 0.05, 6.2, z1 + 0.05), V(x0 - 0.05, 6.2, z0 - 0.05), V(x1 + 0.05, 6.2, z0 - 0.05), V(x1 + 0.05, 6.2, z1 + 0.05)];
    c.forEach((a, i) => {
      const b = c[(i + 1) % 4]!;
      wire(kit, a.clone().setY(6.6), b.clone().setY(6.6), 0.02, PAINT, 4);
      wire(kit, a.clone().setY(6.4), b.clone().setY(6.4), 0.014, PAINT, 4);
      wire(kit, a, a.clone().setY(6.6), 0.022, PAINT, 4);
      wire(kit, a.clone().lerp(b, 0.5), a.clone().lerp(b, 0.5).setY(6.6), 0.02, PAINT, 4);
    });
    horn(kit, xm + 0.45, 6.4, zm);
    for (const s of [-1, 1]) wire(kit, V(xm, 8.1, zm), V(xm, 6.2, zm + s * 1.25), 0.01, IRON);
    deckLight(kit, x1 + 0.05, 5.3, z1 + 0.05);
    deckLight(kit, x1 + 0.05, 5.3, z0 - 0.05);
  });
}

/** A guide wire from her end down into the river: `e` which end, taut and heavy, so steep at the sheave and flat where it goes under. */
function guideWire(kit: Kit, x: number, e: number): void {
  const at = (t: number) => V(x, -0.32 - 1.5 * (1 - (1 - t) ** 1.7), e * (L + 0.22 + t * 15));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i / n), at((i + 1) / n)];
    // Nearer the water it is wet and dark with weed on it; the last of it has run dry over the sheave.
    kit.rod(a, b, 0.038, i ? VMAT.gloss : P, i > 2 ? 0x26302a : 0x34383a, 4);
  }
  kit.add(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 12).rotateZ(Math.PI / 2), P, IRON, place(x, -0.55, e * (L + 0.12)));
  kit.drawing(() => {
    for (const d of [-0.08, 0.08]) kit.box(0.03, 0.62, 0.5, P, DARK, x + d, -0.5, e * (L + 0.06));
    kit.add(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8).rotateZ(Math.PI / 2), VMAT.gloss, 0x8a8f90, place(x, -0.55, e * (L + 0.12)));
    // Drops hanging from it, and weed caught on the lay, over the last few metres to the water.
    for (let k = 0; k < 9; k++) {
      const q = at(0.05 + k * 0.024);
      if (q.y < W + 0.03) break;
      const l = 0.04 + 0.08 * tone(k, x + e);
      wire(kit, q, V(q.x, Math.max(W, q.y - l), q.z), k % 3 ? 0.007 : 0.014, k % 3 ? 0xc9d6d6 : 0x3d4a2a, 3);
    }
  });
}

/** The line the gates run on, from her middle: before the prow's posts, which a gate run back stands against. */
const GATE_Z = L - 0.41;
/** A gate folded up (m), and how far its near end goes past the ramp's edge to stand before the post. */
const GATE_FOLDED = 0.52;
const GATE_ASIDE = 0.66;

/**
 * (edge) One of her two lattice gates: flat bar, crossed and pinned, between a top and a bottom rail, on running
 * wheels. It is a gate that folds: it draws in upon itself along its rail to the starboard post, where the hand at that
 * prow stands. `setGate` puts it where it is. Drawing only: she is measured without it.
 */
export function prowGate(e: 1 | -1): THREE.Object3D {
  const kit = new Kit();
  kit.ship = true;
  const W2 = 2 * RAMP_HALF;
  // From its near end (x 0, at the starboard side) to its latch. Far off, its frame.
  for (const x of [0, -W2]) kit.box(0.06, 1.16, 0.045, P, PAINT, x, 0.65, 0);
  for (const y of [0.13, 1.2]) kit.box(W2, 0.045, 0.02, P, PAINT, -W2 / 2, y, 0);
  kit.drawing(() => {
    // Near to, what it is made of: flat bar 38 mm wide crossed on both faces of the uprights, a pin through every
    // crossing, the paint gone to rust where the bars stand near the wet deck and worn thin where hands take hold.
    const m = 15;
    const w = W2 / m;
    const [y0, y1] = [0.16, 1.17];
    const bar = (x0: number, a: number, x1: number, b: number, z: number, wide: number, colour: number) => {
      const l = Math.hypot(x1 - x0, b - a);
      kit.add(new THREE.BoxGeometry(wide, l, 0.007), P, colour, place((x0 + x1) / 2, (a + b) / 2, z, 0, 0, -Math.atan2(x1 - x0, b - a)));
    };
    const worn = (i: number, d: number) => shade(PAINT, 0.88 + 0.13 * Math.abs(Math.sin(i * 12.9898 + d * 78.233)));
    const foot = 0.13;
    for (let i = 0; i < m; i++) {
      for (const d of [0, 1]) {
        const z = d ? 0.02 : -0.02;
        const [x0, x1] = [-w * (i + d), -w * (i + 1 - d)];
        const at = x0 + (x1 - x0) * foot;
        bar(x0, y0, at, y0 + (y1 - y0) * foot, z, 0.038, i % 3 === d ? 0x8a5f42 : 0xb9a58c);
        bar(at, y0 + (y1 - y0) * foot, x1, y1, z, 0.038, worn(i, d));
      }
      // The pin at the crossing, and those at the rails.
      for (const [x, y] of [[-w * (i + 0.5), (y0 + y1) / 2], [-w * i, y0], [-w * i, y1]] as const) kit.add(new THREE.CylinderGeometry(0.013, 0.013, 0.062, 6).rotateX(Math.PI / 2), P, IRON, place(x, y, 0));
      if (i % 3 === 0 && i) for (const z of [-0.011, 0.011]) kit.box(0.022, y1 - y0 + 0.05, 0.006, P, worn(i, 2), -w * i, (y0 + y1) / 2, z);
    }
    // The leading upright: its pull, bright from use, and the latch's hook.
    const X = -W2;
    for (const y of [0.8, 1.04]) kit.box(0.02, 0.02, 0.09, VMAT.steel, 0x9a9c9c, X, y, -0.06);
    kit.add(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8), VMAT.steel, 0xb4b6b6, place(X, 0.92, -0.105));
    kit.box(0.09, 0.03, 0.014, P, IRON, X - 0.05, 0.98, 0);
    // Running wheels in their forks, with the grease on them.
    for (const x of [-0.04, -W2 / 3, (-2 * W2) / 3, -W2 + 0.04]) {
      kit.add(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 14).rotateX(Math.PI / 2), VMAT.steel, 0x55534e, place(x, 0.075, 0));
      for (const z of [-0.018, 0.018]) kit.box(0.03, 0.11, 0.006, P, IRON, x, 0.105, z);
    }
  });
  const mesh = nearOnly(kit.build('gate'), 90).children[0] as THREE.Mesh;
  mesh.removeFromParent();
  // (Never measured; its far shape is its frame.)
  mesh.userData.farCount = mesh.userData.solidCount;
  mesh.userData.solidCount = 0;
  mesh.name = e < 0 ? 'gate-k' : 'gate-d';
  mesh.position.z = e * GATE_Z;
  setGate(mesh, 0);
  return mesh;
}

/** A gate `k` of the way back: 0 across the prow, 1 folded before the starboard post. */
export function setGate(gate: THREE.Object3D, k: number): void {
  const width = 2 * RAMP_HALF * (1 - k) + GATE_FOLDED * k;
  gate.scale.x = width / (2 * RAMP_HALF);
  gate.position.x = RAMP_HALF + GATE_ASIDE * k;
}

/** The bridge herself, all but what moves (ramps, gates, chains, wheels, flag, lamps) and her lettered boards. */
export function floatingBridge1967(outline: THREE.BufferGeometry, manned = true): THREE.Mesh {
  const kit = new Kit();
  kit.ship = true;
  kit.solid(() => kit.add(outline, P));
  const [px, pz] = [RAMP_HALF + 0.45, L - 0.6];
  const rails: [number, number, number][] = [[-1, 3, L], [-1, -L, -TOWER.x1], [1, 3, L], [1, -L, -3]];
  kit.always(() => {
    pontoon(kit);
    deck(kit);
    paddleBox(kit, -1, PADDLE_PORT);
    paddleBox(kit, 1, PADDLE_STBD);
    tower(kit, manned);
    for (const [s, a, b] of rails) {
      const x = s * (B - 0.06);
      const n = Math.round((b - a) / 1.6);
      for (const h of [0.5, 1.0]) wire(kit, V(x, h, a), V(x, h, b), h > 0.9 ? 0.036 : 0.024, PAINT, 4);
      for (let i = 0; i <= n; i++) wire(kit, V(x, 0, a + ((b - a) * i) / n), V(x, 1, a + ((b - a) * i) / n), 0.03, PAINT, 3);
    }
    for (const e of [-1, 1]) {
      const z = e * pz;
      for (const s of [-1, 1]) {
        kit.box(0.3, 6.2, 0.3, P, PAINT, s * px, 3.1, z);
        wire(kit, V(s * px, 4.2, z), V(s * px, 0.05, z - e * 1.2), 0.06, PAINT, 4);
        guideWire(kit, s * 3.2, e);
      }
      kit.box(2 * RAMP_HALF + 1.2, 0.35, 0.35, P, PAINT, 0, 6.2, z);
      // The post the gate shuts against (the gate itself moves: `prowGate`).
      wire(kit, V(-RAMP_HALF - 0.05, 0, e * GATE_Z), V(-RAMP_HALF - 0.05, 1.24, e * GATE_Z), 0.035, PAINT, 4);
    }
  });
  kit.drawing(() => {
    for (const [s, a, b] of rails) {
      const x = s * (B - 0.06);
      wire(kit, V(x, 0.25, a), V(x, 0.25, b), 0.014, PAINT, 4);
      wire(kit, V(x, 0.75, a), V(x, 0.75, b), 0.014, PAINT, 4);
      const n = Math.round((b - a) / 1.6);
      for (let i = 0; i <= n; i++) kit.box(0.09, 0.03, 0.12, P, 0xc6c3b8, x, 0.085, a + ((b - a) * i) / n);
      lifebuoy(kit, s * (B + 0.02), 0.62, (a + b) / 2, s);
    }
    for (const e of [-1, 1]) {
      const z = e * pz;
      // The rail in the deck that the gate runs on.
      kit.box(2 * RAMP_HALF + 0.7, 0.012, 0.05, P, STEEL, 0.35, 0.02, e * GATE_Z);
      for (const s of [-1, 1]) {
        // The posts' flanges, foot plates, knees, rungs and the cross brace over the prow; the sheave in its cheeks.
        for (const d of [-0.13, 0.13]) kit.box(0.34, 6.1, 0.035, P, shade(PAINT, 0.93), s * px, 3.08, z + d);
        kit.box(0.56, 0.05, 0.56, P, DARK, s * px, 0.03, z);
        wire(kit, V(s * px, 5.3, z), V(s * (RAMP_HALF - 0.5), 6.05, z), 0.05, PAINT, 5);
        wire(kit, V(s * px, 4.6, z), V(-s * px, 5.85, z), 0.035, PAINT, 5);
        for (let k = 0; k < 11; k++) wire(kit, V(s * (px + 0.19), 0.6 + k * 0.48, z - 0.14), V(s * (px + 0.19), 0.6 + k * 0.48, z + 0.14), 0.018, IRON, 4);
        kit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 14).rotateZ(Math.PI / 2), P, IRON, place(s * (RAMP_HALF - 0.2), 5.95, z));
        for (const d of [-0.075, 0.075]) kit.box(0.03, 0.44, 0.34, P, shade(PAINT, 0.85), s * (RAMP_HALF - 0.2) + d, 5.99, z);
        // At each corner: a bollard, bitts, a coil of line.
        bollard(kit, s * (B - 0.7), 0.05, e * (L - 1.6), IRON, 0.13, 0.36);
        bitts(kit, s * (B - 0.7), 0.05, e * (L - 2.7), IRON, { r: 0.07, h: 0.32 });
        coil(kit, s * (B - 0.72), 0.06, e * (L - 3.6), 0.26);
        for (const x of [2.1, 3.9]) kit.box(0.16, 0.22, 0.3, P, IRON, s * x, -0.12, e * (L + 0.02));
      }
      for (const d of [-0.16, 0.16]) for (const y of [6.045, 6.355]) kit.box(2 * RAMP_HALF + 1.2, 0.03, 0.06, P, shade(PAINT, 0.93), 0, y, z + d);
      // Fendering across the end under the ramp's hinge.
      kit.box(2 * B - 0.6, 0.2, 0.12, P, 0x4a3624, 0, -0.42, e * (L + 0.02));
    }
    // On the walkway beside the tower: the engine room's two mushroom ventilators and its hatch.
    const c = (TOWER.c0 + TOWER.c1) / 2;
    for (const x of [TOWER.x1 + 0.6, TOWER.x1 + 1.3]) {
      drum(kit, 0.15, 0.15, 0.56, 10, PAINT, c + 0.2, 0.34, -x);
      drum(kit, 0.3, 0.1, 0.17, 12, PAINT, c + 0.2, 0.71, -x);
      drum(kit, 0.3, 0.3, 0.03, 12, DARK, c + 0.2, 0.62, -x);
    }
    hatch(kit, c, 0.05, -(TOWER.x1 + 2.6), 0.9, 0.9, DARK, 0.09);
    // Buckets of sand and a notice's post are the garrison's; hers are the fire hose and its box by the starboard paddle box.
    kit.box(0.3, 0.55, 0.6, P, 0x9b2a20, B - 0.42, 0.34, 3.6);
    kit.box(0.31, 0.03, 0.62, P, 0x6f1d16, B - 0.42, 0.6, 3.6);
    wire(kit, V(B - 0.42, 0.36, 3.92), V(B - 0.42, 0.36, 3.96), 0.12, 0xb59a68, 10);
  });
  const g = nearOnly(kit.build('hull'), 90);
  const mesh = g.children[0] as THREE.Mesh;
  mesh.name = 'hull';
  mesh.removeFromParent();
  return mesh;
}
