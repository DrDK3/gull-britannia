/**
 * Gull Britannia (agent enrich2, O-98): two chess tables (docs/1967/additions-street.md D3), of the pattern of a park
 * at home: a cast slab on a leg with the board let into it, a slatted bench each side, a clock, and a game well on.
 * Made from the plan's figures (src/gull/game/additions67.ts CT): slab, leg and benches are solid; the men, the clocks
 * and the tea are drawing only. Frame: the tables in a line along z, the players facing each other across x.
 */
import * as THREE from 'three';
import { CHESS_SQUARE, CHESS_TABLES, CT } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { G, V, hex, mix, piece, place, speck, turnedBox, type GroundIn } from './kit67';

const CAST = hex(0xa5a198);
const DARK = hex(0x2a211b);
const LIGHT = hex(0xe3d3ae);
const BROWN = hex(0x5a3320);
const GREEN = hex(0x35543b);
const IRON = hex(0x2c2d2c);
const WHITE = hex(0xeee7d2);
const TIMBER = hex(0x6d3f24);
const UP = V(0, 1, 0);

/** A man's profile by his letter: height up, radius out (m), on a club set's base of 17 mm. */
const MEN: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  p: [[0, 0.016], [0.006, 0.016], [0.012, 0.009], [0.03, 0.006], [0.032, 0.011], [0.037, 0.011], [0.044, 0.01], [0.052, 0.001]],
  r: [[0, 0.018], [0.008, 0.018], [0.014, 0.012], [0.042, 0.01], [0.046, 0.015], [0.06, 0.015], [0.06, 0.009], [0.054, 0.001]],
  b: [[0, 0.018], [0.008, 0.018], [0.014, 0.01], [0.05, 0.006], [0.053, 0.012], [0.058, 0.009], [0.07, 0.012], [0.084, 0.004], [0.09, 0.001]],
  q: [[0, 0.02], [0.009, 0.02], [0.016, 0.012], [0.062, 0.007], [0.066, 0.014], [0.071, 0.009], [0.09, 0.016], [0.092, 0.01], [0.1, 0.001]],
  k: [[0, 0.02], [0.009, 0.02], [0.016, 0.012], [0.068, 0.008], [0.072, 0.015], [0.077, 0.01], [0.096, 0.015], [0.102, 0.004], [0.104, 0.001]],
  n: [[0, 0.018], [0.008, 0.018], [0.014, 0.012], [0.026, 0.011], [0.026, 0.001]],
};

/** The two games, ranks from the player at -x to the player at +x; capitals are the light men. */
const GAMES = [
  ['r.b..rk.', 'pp..qppp', '..n.pn..', '..pp....', '..PP....', '..N.PN..', 'PPQ.BPPP', 'R.B..RK.'],
  ['....r.k.', 'pp...ppp', '........', '...R....', '..q.....', '.....Q..', 'PP...PPP', '......K.'],
] as const;

/** (enrich3) The men that move, by where the games above have them: the rooks of one table, a rook and a queen of the other, a knight. */
const MOVED_MEN = [
  { name: 'knight', table: 0, r: 5, f: 2 },
  { name: 'rook:white', table: 0, r: 7, f: 5 },
  { name: 'rook:black', table: 0, r: 0, f: 5 },
  { name: 'rook:end', table: 1, r: 3, f: 3 },
  { name: 'queen:end', table: 1, r: 4, f: 2 },
] as const;

function man(a: Airframe, kind: string, x: number, y: number, z: number, rgb: RGB, turn: number): void {
  a.turn(V(x, y, z), UP, MEN[kind]!, 8, rgb);
  if (kind === 'n') {
    // The horse: a neck, a head bent down, an ear.
    a.tube([V(x - turn * 0.004, y + 0.02, z), V(x - turn * 0.006, y + 0.045, z), V(x + turn * 0.002, y + 0.062, z), V(x + turn * 0.016, y + 0.052, z)], 0.0105, 6, rgb);
    a.turn(V(x - turn * 0.002, y + 0.066, z), UP, [[0, 0.005], [0.012, 0.001]], 4, rgb);
  }
  if (kind === 'k') {
    a.box(x - 0.002, x + 0.002, y + 0.1, y + 0.118, z - 0.002, z + 0.002, rgb);
    a.box(x - 0.002, x + 0.002, y + 0.107, y + 0.111, z - 0.007, z + 0.007, rgb);
  }
}

export function* chess(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const S = CT.seat;
  for (const [i, t] of CHESS_TABLES.entries()) {
    const g = ground(t.x, t.z);
    const c = new Airframe();
    // The slab with its arrises off, stained by leaves and tea; the leg and its foot.
    c.shine = 0.08;
    const cast = (k: number) => mix(CAST, BROWN, 0.08 + 0.08 * speck(k, i, 3));
    const h = CT.half;
    c.box(-0.17, 0.17, -0.1, 0.06, -0.17, 0.17, cast(1));
    for (const [y0, w0, y1, w1] of [[0.04, 0.13, CT.h - 0.15, 0.1], [CT.h - 0.15, 0.1, CT.h - 0.07, 0.24]] as const) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const q = (y: number, w: number, u: number) => V(dx * w - dz * u * w, y, dz * w + dx * u * w);
      c.flat([q(y0, w0, -1), q(y0, w0, 1), q(y1, w1, 1), q(y1, w1, -1)], V(dx, (w0 - w1) / (y1 - y0), dz).normalize(), cast(2));
    }
    c.box(-h, h, CT.h - 0.07, CT.h - 0.012, -h, h, cast(3));
    c.box(-h + 0.012, h - 0.012, CT.h - 0.012, CT.h, -h + 0.012, h - 0.012, cast(4));
    // The board let into it: sixty-four tiles in a dark border.
    c.shine = 0.24;
    const sq = CHESS_SQUARE;
    const top = CT.h + 0.002;
    const tile = (x0: number, x1: number, z0: number, z1: number, y: number, rgb: RGB) => c.flat([V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)], UP, rgb);
    tile(-4.3 * sq, 4.3 * sq, -4.3 * sq, 4.3 * sq, top, DARK);
    if (near) for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) tile((r - 4) * sq, (r - 3) * sq, (f - 4) * sq, (f - 3) * sq, top + 0.002, (r + f) % 2 ? BROWN : LIGHT);
    else for (let r = 0; r < 2; r++) for (let f = 0; f < 2; f++) tile((r - 1) * 4 * sq, r * 4 * sq, (f - 1) * 4 * sq, f * 4 * sq, top + 0.002, mix(BROWN, LIGHT, 0.4 + 0.2 * ((r + f) % 2)));
    if (near) {
      const lost = [0, 0];
      GAMES[i % 2]!.forEach((row, r) => [...row].forEach((m, f) => {
        if (m === '.') return;
        const light = m === m.toUpperCase();
        const [mx, mz] = [(r - 3.5) * sq + 0.004 * speck(r, f, i), (f - 3.5) * sq + 0.004 * speck(f, r, i)];
        // (enrich3) The men that are moved while the game goes on, and the knight that may be gone (alive.ts).
        const moved = MOVED_MEN.find((q) => q.table === i && q.r === r && q.f === f);
        if (!moved) return man(c, m.toLowerCase(), mx, top + 0.002, mz, light ? WHITE : DARK, light ? -1 : 1);
        const one = new Airframe();
        one.shine = c.shine;
        man(one, m.toLowerCase(), 0, 0, 0, light ? WHITE : DARK, light ? -1 : 1);
        piece(c, moved.name, one, new THREE.Matrix4().makeTranslation(mx, top + 0.002, mz));
      }));
      // The taken, at each player's elbow in the order they went.
      for (const [k, m] of [...(i ? 'pnbbpr' : 'p')].entries()) for (const s of [0, 1]) man(c, m, (s ? 1 : -1) * 0.34 + 0.03 * speck(k, s, 2), CT.h, 0.3 - 0.045 * lost[s]!++, s ? DARK : WHITE, 1);
      // The clock: a wooden case, two dials, two buttons, one down; its flag about to fall.
      c.shine = G.varnish;
      c.box(-0.1, 0.1, CT.h, CT.h + 0.1, -0.385, -0.33, TIMBER);
      for (const s of [-1, 1]) {
        const at = V(s * 0.048, CT.h + 0.053, -0.33);
        c.shine = 0.45;
        c.turn(at, V(0, 0, 1), [[0, 0.041], [0.006, 0.041], [0.007, 0.036]], 18, hex(0xc0963c));
        c.shine = G.paint;
        c.turn(at, V(0, 0, 1), [[0.004, 0.036], [0.0045, 0.001]], 16, WHITE);
        c.tube([at.clone().add(V(0, 0, 0.007)), at.clone().add(V(s * 0.012, 0.024, 0.007))], 0.0016, 3, IRON);
        c.tube([at.clone().add(V(0, 0, 0.007)), at.clone().add(V(-0.004, 0.032, 0.007))], 0.0012, 3, IRON);
        c.shine = 0.45;
        c.tube([V(s * 0.055, CT.h + 0.1, -0.357), V(s * 0.055, CT.h + (s > 0 ? 0.108 : 0.12), -0.357)], 0.007, 6, hex(0xc0963c));
      }
      // A glass of tea in its holder for one, a cup for the other.
      const [gx, gz] = [-0.33, -0.2];
      c.shine = 0.46;
      c.turn(V(gx, CT.h, gz), UP, [[0, 0.001], [0, 0.034], [0.012, 0.03], [0.055, 0.033]], 14, hex(0xb9b5a6));
      c.tube([V(gx - 0.032, CT.h + 0.05, gz), V(gx - 0.062, CT.h + 0.045, gz), V(gx - 0.058, CT.h + 0.018, gz), V(gx - 0.031, CT.h + 0.014, gz)], 0.004, 5, hex(0xb9b5a6));
      c.shine = G.glass;
      c.turn(V(gx, CT.h, gz), UP, [[0.05, 0.03], [0.095, 0.031], [0.095, 0.028], [0.085, 0.027], [0.085, 0.001]], 14, hex(0x8a4715));
      c.shine = 0.5;
      const [ux, uz] = [0.32, -0.16];
      c.turn(V(ux, CT.h, uz), UP, [[0, 0.03], [0.008, 0.062], [0.012, 0.062], [0.004, 0.03]], 16, WHITE);
      c.turn(V(ux, CT.h + 0.004, uz), UP, [[0, 0.024], [0.03, 0.036], [0.06, 0.041], [0.06, 0.037], [0.05, 0.035], [0.05, 0.001]], 16, WHITE);
      c.turn(V(ux, CT.h + 0.056, uz), UP, [[0, 0.036], [0.001, 0.001]], 14, hex(0x7c4a26));
    } else {
      // Far off a game is a few dark specks and a few light ones.
      for (let k = 0; k < 8; k++) c.box(-0.21 + (k % 2) * 0.36, -0.17 + (k % 2) * 0.36, top, top + 0.07, -0.2 + Math.floor(k / 2) * 0.11, -0.16 + Math.floor(k / 2) * 0.11, k % 2 ? WHITE : DARK);
    }
    place(a, c, new THREE.Matrix4().makeTranslation(t.x, g, t.z));
    yield;
    // The benches: slats on two iron frames with a scrolled foot.
    for (const s of [-1, 1]) {
      const x = t.x + s * S.off;
      const gb = ground(x, t.z);
      const slats = near ? 5 : 1;
      a.shine = G.varnish;
      for (let k = 0; k < slats; k++) {
        const [x0, x1] = [x - S.w / 2 + (k * S.w) / slats, x - S.w / 2 + ((k + 1) * S.w) / slats - (near ? 0.012 : 0)];
        a.box(x0, x1, gb + S.h - 0.032, gb + S.h, t.z - S.l / 2, t.z + S.l / 2, mix(GREEN, DARK, 0.12 + 0.1 * speck(k, s, i)));
      }
      a.shine = G.paint;
      for (const u of [-1, 1]) {
        const z = t.z + u * S.l * 0.36;
        a.tube([V(x - S.w / 2 - 0.03, gb, z), V(x - S.w * 0.36, gb + 0.05, z), V(x - S.w * 0.38, gb + S.h - 0.045, z), V(x + S.w * 0.38, gb + S.h - 0.045, z), V(x + S.w * 0.36, gb + 0.05, z), V(x + S.w / 2 + 0.03, gb, z)], 0.021, near ? 6 : 3, IRON);
        if (near) a.tube([V(x - S.w * 0.36, gb + 0.16, z), V(x, gb + 0.24, z), V(x + S.w * 0.36, gb + 0.16, z)], 0.012, 5, IRON);
      }
    }
  }
  // A folded newspaper left on a bench end, and worn grass where the feet go.
  if (near) {
    const t = CHESS_TABLES[1]!;
    const x = t.x + S.off;
    a.shine = G.matt;
    turnedBox(a, V(x, ground(x, t.z) + S.h + 0.008, t.z + 0.36), [0.24, 0.014, 0.16], 0, 0.35, 0, WHITE);
  }
  return a;
}
