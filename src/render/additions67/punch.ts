/**
 * Gull Britannia (agent enrich2, O-98): a Punch and Judy booth (docs/1967/additions-street.md C1): a frame hung with
 * red and white canvas, the playboard and its proscenium, a painted street behind, and on the board Mr Punch with his
 * stick and the crocodile with the sausages; the professor's trunk beside it, Judy and the constable waiting on it; the
 * forms the children sit on. Made from the plan's figures (src/gull/game/additions67.ts PJ): booth, trunk and forms
 * are solid; puppets, ropes, pediment and shelf are drawing only. Frame: the audience is towards -z.
 */
import * as THREE from 'three';
import { PJ, PUNCH_FORM, PUNCH_FORMS, PUNCH_TRUNK } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { G, V, hex, mix, piece, place, speck, turnedBox, type GroundIn } from './kit67';
import { word } from './lettering';

const RED = hex(0xb3241d);
const WHITE = hex(0xefe8d6);
const GOLD = hex(0xc79a35);
const BLUE = hex(0x27508a);
const NAVY = hex(0x1f2b4a);
const GREEN = hex(0x3f7a35);
const PALE = hex(0xb9c47a);
const FLESH = hex(0xe3a684);
const CHEEK = hex(0xc4523c);
const DARK = hex(0x1a1613);
const WOOD = hex(0x8c6a42);
const SAUSAGE = hex(0x9c4a30);
const LEATHER = hex(0x5b3a24);
const ROPE = hex(0xb8a27a);
const GRASS = hex(0x57683a);

const UP = V(0, 1, 0);

/** A round head: a ball of `r` squashed by `k` up the page. */
function ball(a: Airframe, at: THREE.Vector3, r: number, rgb: RGB, seg = 12, k = 1): void {
  a.turn(at, UP, Array.from({ length: 7 }, (_, i) => {
    const t = (i / 6) * Math.PI;
    return [-Math.cos(t) * r * k, Math.max(0.001, Math.sin(t) * r)] as const;
  }), seg, rgb);
}

/** A glove puppet's gown from its hem at the origin to its neck at `h`, two sleeves out before it. */
function gown(a: Airframe, h: number, w: number, rgb: RGB, trim: RGB, reach: readonly (readonly [number, number, number])[]): void {
  a.shine = G.matt;
  a.loft([{ z: 0, w, y0: -w * 0.8, y1: w * 0.8 }, { z: h * 0.55, w: w * 0.92, y0: -w * 0.75, y1: w * 0.7 }, { z: h * 0.9, w: w * 0.7, y0: -w * 0.5, y1: w * 0.5 }, { z: h, w: w * 0.3, y0: -w * 0.3, y1: w * 0.3 }], 12, 2, rgb);
  for (const [x, y, z] of reach) {
    const s = Math.sign(x);
    a.tube([V(s * w * 0.4, -w * 0.1, h * 0.84), V(x * 0.7, y * 0.6, h * 0.8 + z * 0.4), V(x, y, h * 0.8 + z)], [w * 0.36, w * 0.34, w * 0.42], 8, rgb);
    a.tube([V(x, y, h * 0.8 + z), V(x * 1.06, y * 1.06, h * 0.8 + z * 1.06 + 0.008)], w * 0.45, 8, trim);
    ball(a, V(x * 1.12, y * 1.14, h * 0.8 + z * 1.1 + 0.012), w * 0.28, FLESH, 7);
  }
}

/** The gowns are lofted along z: stood up, facing the audience (their -y forward), and set down. */
const stand = (at: THREE.Vector3, turn: number, lean = 0) => new THREE.Matrix4().makeTranslation(at.x, at.y, at.z).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationZ(lean)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1, 1, 1));

/** Mr Punch: red and yellow, humped, a sugarloaf cap with its tassel, a nose that meets his chin. Face towards -z. */
function punchDoll(): Airframe {
  const p = new Airframe();
  const g = new Airframe();
  gown(g, 0.24, 0.085, RED, GOLD, [[0.13, 0.12, 0.02], [-0.1, 0.13, 0.05]]);
  place(p, g, stand(V(0, 0, 0), 0));
  p.shine = G.matt;
  ball(p, V(0, 0.15, 0.075), 0.07, RED, 10);
  // The ruff, the head, its cheeks, the hooked nose and the chin come up to meet it.
  p.turn(V(0, 0.225, 0), UP, [[0, 0.03], [0.004, 0.085], [0.016, 0.085], [0.024, 0.03]], 16, WHITE);
  p.shine = G.varnish;
  ball(p, V(0, 0.315, 0), 0.075, FLESH, 14, 1.12);
  p.tube([V(0, 0.34, -0.06), V(0, 0.335, -0.115), V(0, 0.305, -0.14), V(0, 0.285, -0.128)], [0.028, 0.026, 0.02, 0.008], 8, CHEEK);
  p.tube([V(0, 0.262, -0.05), V(0, 0.248, -0.095), V(0, 0.262, -0.118)], [0.03, 0.022, 0.009], 8, FLESH);
  for (const s of [-1, 1]) {
    ball(p, V(s * 0.046, 0.3, -0.05), 0.022, CHEEK, 8);
    ball(p, V(s * 0.03, 0.352, -0.062), 0.013, WHITE, 7);
    ball(p, V(s * 0.03, 0.351, -0.073), 0.007, DARK, 6);
    p.tube([V(s * 0.012, 0.366, -0.07), V(s * 0.034, 0.378, -0.064), V(s * 0.052, 0.368, -0.052)], 0.005, 4, DARK);
  }
  p.shine = G.matt;
  p.tube([V(-0.034, 0.284, -0.068), V(0, 0.274, -0.078), V(0.034, 0.284, -0.068)], 0.006, 4, hex(0x6a1712));
  p.tube([V(0, 0.36, 0.012), V(0, 0.43, 0.02), V(0, 0.5, 0.05), V(0, 0.52, 0.095), V(0, 0.49, 0.12)], [0.08, 0.06, 0.035, 0.02, 0.012], 10, RED);
  p.turn(V(0, 0.352, 0.008), V(0, 1, 0.1), [[0, 0.076], [0.004, 0.09], [0.022, 0.09], [0.026, 0.07]], 14, GOLD);
  ball(p, V(0, 0.475, 0.125), 0.02, GOLD, 8);
  // The stick, across him in both hands.
  const k = new Airframe();
  k.shine = G.varnish;
  k.tube([V(0, 0, 0), V(0.29, 0.07, 0.005), V(0.43, 0.105, 0.01)], 0.013, 7, WOOD);
  // (enrich3) It is swung from his right hand (alive.ts).
  piece(p, 'stick', k, new THREE.Matrix4().makeTranslation(-0.15, 0.17, -0.155));
  return p;
}

/** Judy or the constable, waiting: a gown, a head, a mob cap or a helmet. */
function extra(kind: 'judy' | 'constable'): Airframe {
  const p = new Airframe();
  const g = new Airframe();
  const judy = kind === 'judy';
  gown(g, 0.24, 0.08, judy ? BLUE : NAVY, judy ? WHITE : NAVY, [[0.12, 0.07, -0.02], [-0.12, 0.07, -0.03]]);
  place(p, g, stand(V(0, 0, 0), 0));
  p.shine = G.varnish;
  ball(p, V(0, 0.3, 0), 0.068, FLESH, 12, 1.1);
  p.tube([V(0, 0.31, -0.055), V(0, 0.3, -0.09), V(0, 0.285, -0.092)], [0.018, 0.016, 0.008], 7, CHEEK);
  for (const s of [-1, 1]) ball(p, V(s * 0.026, 0.33, -0.058), 0.009, DARK, 6);
  p.shine = G.matt;
  if (judy) {
    p.turn(V(0, 0.335, 0.012), UP, [[0, 0.07], [0.004, 0.098], [0.02, 0.095], [0.026, 0.074], [0.055, 0.076], [0.085, 0.045], [0.095, 0.001]], 14, WHITE);
    p.flat([V(-0.05, 0.02, -0.071), V(0.05, 0.02, -0.071), V(0.04, 0.17, -0.062), V(-0.04, 0.17, -0.062)], V(0, 0, -1), WHITE);
  } else {
    p.turn(V(0, 0.345, 0.006), UP, [[0, 0.09], [0.012, 0.086], [0.014, 0.072], [0.07, 0.062], [0.11, 0.036], [0.125, 0.001]], 14, NAVY);
    p.tube([V(-0.05, 0.285, -0.062), V(0, 0.292, -0.078), V(0.05, 0.285, -0.062)], 0.011, 5, DARK);
    for (const y of [0.08, 0.12, 0.16]) ball(p, V(0, y, -0.069), 0.008, GOLD, 5);
  }
  return p;
}

/** The crocodile, up on the board from the side: long jaws open, teeth, and the sausages going in. Nose towards -x. */
function crocodile(near: boolean): Airframe {
  const c = new Airframe();
  c.shine = G.varnish;
  const n = near ? 10 : 6;
  c.tube([V(0.02, -0.05, 0.02), V(0.01, 0.1, 0.01), V(-0.03, 0.2, 0), V(-0.1, 0.235, 0)], [0.075, 0.07, 0.065, 0.06], n, GREEN);
  // (enrich3) The upper jaw opens and shuts at its hinge (alive.ts): it, its teeth and the eyes are drawn from there.
  const j = new Airframe();
  j.shine = G.varnish;
  const [hx, hy] = [-0.09, 0.25];
  const J = (x: number, y: number, z: number) => V(x - hx, y - hy, z);
  j.tube([J(-0.09, 0.26, 0), J(-0.2, 0.31, 0), J(-0.31, 0.345, 0), J(-0.33, 0.35, 0)], [0.052, 0.04, 0.034, 0.018], n, GREEN);
  const hinge = new THREE.Matrix4().makeTranslation(hx, hy, 0);
  c.tube([V(-0.09, 0.215, 0), V(-0.2, 0.205, 0), V(-0.31, 0.2, 0), V(-0.33, 0.2, 0)], [0.045, 0.034, 0.028, 0.014], n, mix(GREEN, PALE, 0.35));
  if (!near) {
    place(c, j, hinge);
    return c;
  }
  c.shine = G.matt;
  c.tube([V(-0.1, 0.237, 0), V(-0.2, 0.246, 0), V(-0.27, 0.25, 0)], [0.036, 0.022, 0.008], 8, hex(0x8f2a22));
  c.shine = G.varnish;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const x = -0.15 - k * 0.032;
      const up = 0.262 + (-x - 0.15) * 0.26;
      j.turn(J(x, up + 0.004, s * 0.026), V(0, -1, 0), [[0, 0.009], [0.03, 0.001]], 5, WHITE);
      c.turn(V(x, 0.225, s * 0.022), UP, [[0, 0.008], [0.026, 0.001]], 5, WHITE);
    }
    ball(j, J(-0.105, 0.315, s * 0.034), 0.022, WHITE, 8);
    ball(j, J(-0.116, 0.32, s * 0.047), 0.011, DARK, 6);
    ball(j, J(-0.32, 0.362, s * 0.014), 0.009, DARK, 5);
  }
  for (let k = 0; k < 6; k++) c.turn(V(0.03 - k * 0.018 + 0.045, 0.02 + k * 0.045, 0), V(1, 0.4, 0), [[0, 0.016], [0.045, 0.001]], 4, mix(GREEN, DARK, 0.25));
  piece(c, 'jaw', j, hinge);
  return c;
}

export function* punch(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const H = PJ.half;
  const [z0, z1] = [PJ.z0, PJ.z1];
  // The canvas: stripes, each a strip that swells between the frame's rails and hangs to the grass.
  a.shine = G.matt;
  const stripe = near ? 0.112 : 0.224;
  const wall = (p: (u: number) => THREE.Vector3, len: number, n: THREE.Vector3, y0: (u: number) => number, y1: number, first: number) => {
    const count = Math.round(len / stripe);
    const rows = near ? 5 : 1;
    for (let k = 0; k < count; k++) for (let r = 0; r < rows; r++) {
      const at = (i: number, j: number) => {
        const u = (i / count) * len;
        const t = j / rows;
        const b = y0(u);
        // Slack between the poles, tight at the rails; a fold at each seam.
        const slack = near ? 0.022 * Math.sin(Math.PI * t) * Math.sin((Math.PI * i) / count) + (i % 2 ? 0.006 : -0.004) * (1 - t) : 0;
        return p(u).addScaledVector(n, slack).setY(b + (y1 - b) * t);
      };
      const c = (k + first) % 2 ? WHITE : RED;
      const soil = Math.max(0, 0.5 - r / rows) * 0.35;
      a.flat([at(k, r), at(k + 1, r), at(k + 1, r + 1), at(k, r + 1)], n, mix(c, GRASS, soil * (0.7 + 0.3 * speck(k, r, 1))));
    }
  };
  const g = (x: number, z: number) => ground(x, z) - 0.02;
  wall((u) => V(-H + u, 0, z0), 2 * H, V(0, 0, -1), (u) => g(-H + u, z0), PJ.board, 0);
  wall((u) => V(-H + u, 0, z1), 2 * H, V(0, 0, 1), (u) => g(-H + u, z1), PJ.top, 0);
  for (const s of [-1, 1]) wall((u) => V(s * H, 0, z0 + u), z1 - z0, V(s, 0, 0), (u) => g(s * H, z0 + u), PJ.top, 0);
  yield;
  // The roof, pitched a little to the back; the opening's sides, its soffit and floor; the backcloth.
  a.flat([V(-H, PJ.top, z0), V(H, PJ.top, z0), V(H, PJ.top, z1), V(-H, PJ.top, z1)], UP, mix(WHITE, DARK, 0.12));
  const W = H - 0.09;
  for (const s of [-1, 1]) {
    a.flat([V(s * W, PJ.board, z0), V(s * H, PJ.board, z0), V(s * H, PJ.open, z0), V(s * W, PJ.open, z0)], V(0, 0, -1), RED);
    a.flat([V(s * W, PJ.board, z0), V(s * W, PJ.open, z0), V(s * W, PJ.open, 0.02), V(s * W, PJ.board, 0.02)], V(-s, 0, 0), mix(RED, DARK, 0.55));
  }
  a.flat([V(-H, PJ.open, z0), V(H, PJ.open, z0), V(H, PJ.top, z0), V(-H, PJ.top, z0)], V(0, 0, -1), BLUE);
  a.flat([V(-W, PJ.open, z0), V(W, PJ.open, z0), V(W, PJ.open, 0.02), V(-W, PJ.open, 0.02)], V(0, -1, 0), mix(BLUE, DARK, 0.6));
  a.flat([V(-W, PJ.board, 0.02), V(W, PJ.board, 0.02), V(W, PJ.open, 0.02), V(-W, PJ.open, 0.02)], V(0, 0, -1), hex(0x8fb3c4));
  if (near) {
    // A painted street: houses, roofs, windows, a lamp, a moon with a face nobody has time to look at.
    const f = (x0: number, x1: number, y0: number, y1: number, c: RGB, d: number) => a.flat([V(x0, y0, 0.02 - d), V(x1, y0, 0.02 - d), V(x1, y1, 0.02 - d), V(x0, y1, 0.02 - d)], V(0, 0, -1), c);
    const b = PJ.board;
    for (const [k, [x0, x1, h, c]] of ([[-W, -0.3, 0.38, hex(0xd8c49a)], [-0.3, -0.08, 0.46, hex(0xb97a5a)], [0.1, 0.3, 0.4, hex(0xe2d8bc)], [0.3, W, 0.48, hex(0xa9886a)]] as const).entries()) {
      f(x0, x1, b, b + h, c, 0.004);
      const m = (x0 + x1) / 2;
      a.flat([V(x0 - 0.01, b + h, 0.014), V(x1 + 0.01, b + h, 0.014), V(m, b + h + 0.1, 0.014)], V(0, 0, -1), hex(0x5a4238));
      for (const y of [0.1, 0.27]) for (const x of [-0.05, 0.05]) f(m + x - 0.024, m + x + 0.024, b + y, b + y + 0.075, k % 2 ? hex(0xf0d98a) : NAVY, 0.007);
    }
    ball(a, V(0.02, b + 0.54, 0.02), 0.045, hex(0xf2e6b4), 12);
  }
  // The proscenium: gilt mouldings, tasselled drapes, the shelf with its fringe, the pediment and its lettering.
  a.shine = 0.3;
  const m = near ? 0.018 : 0.02;
  for (const s of [-1, 1]) a.box(s * (W + 0.045) - m, s * (W + 0.045) + m, PJ.board, PJ.open, z0 - 0.03, z0, GOLD);
  for (const y of [PJ.open + 0.012, PJ.top - 0.012]) a.box(-H - 0.02, H + 0.02, y - 0.014, y + 0.014, z0 - 0.034, z0, GOLD);
  for (const s of [-1, 1]) for (const z of [z0, z1]) if (near) a.tube([V(s * H, g(s * H, z), z), V(s * H, PJ.top + 0.02, z)], 0.017, 6, WOOD);
  a.box(-H - 0.03, H + 0.03, PJ.board - 0.03, PJ.board, z0 - PJ.shelf, 0.02, WOOD);
  a.box(-H - 0.03, H + 0.03, PJ.board - 0.034, PJ.board + 0.012, z0 - PJ.shelf - 0.014, z0 - PJ.shelf, GOLD);
  a.shine = G.matt;
  const scallops = near ? 9 : 4;
  for (let k = 0; k < scallops; k++) {
    const [x0, x1] = [-H - 0.03 + (k / scallops) * (2 * H + 0.06), -H - 0.03 + ((k + 1) / scallops) * (2 * H + 0.06)];
    const z = z0 - PJ.shelf - 0.006;
    const arc = Array.from({ length: near ? 7 : 3 }, (_, i, l = near ? 6 : 2) => V(x0 + ((x1 - x0) * i) / l, PJ.board - 0.034 - Math.sin((Math.PI * i) / l) * 0.09, z));
    for (const n of [-1, 1]) a.flat(arc, V(0, 0, n), k % 2 ? GOLD : RED);
  }
  // The drapes gathered to each side.
  if (near) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    const x = s * (W - 0.012 - k * 0.024);
    a.tube([V(x - s * 0.05 * k * 0.5, PJ.open, z0 + 0.03), V(x, PJ.open - 0.22, z0 + 0.03), V(s * (W - 0.015 - k * 0.012), PJ.open - 0.36, z0 + 0.025), V(s * (W - 0.012 - k * 0.018), PJ.board + 0.1, z0 + 0.03)], [0.022, 0.02, 0.011, 0.02], 6, mix(RED, DARK, k % 2 ? 0.25 : 0.05));
  }
  const crest = Array.from({ length: near ? 33 : 7 }, (_, i, l = near ? 32 : 6) => {
    const u = -1 + (2 * i) / l;
    return V(u * H, PJ.top + (PJ.crest - PJ.top) * (Math.abs(u) > 0.62 ? 0.32 * Math.cos(((Math.abs(u) - 0.8) / 0.2) * 1.2) : 0.45 + 0.55 * Math.sqrt(1 - (u / 0.62) ** 2)), z0 - 0.012);
  });
  a.shine = G.paint;
  for (const n of [-1, 1]) for (let i = 0; i + 1 < crest.length; i++) {
    const [p, q] = [crest[i]!, crest[i + 1]!];
    const z = p.z + (n > 0 ? 0.02 : 0);
    a.flat([V(p.x, PJ.top, z), V(q.x, PJ.top, z), V(q.x, q.y, z), V(p.x, p.y, z)], V(0, 0, n), RED);
  }
  a.shine = 0.3;
  if (near) a.tube(crest.map((p) => p.clone().add(V(0, 0, 0.005))), 0.017, 6, GOLD);
  const front = new Airframe();
  front.shine = G.paint;
  front.flat([V(-H + 0.03, PJ.open + 0.05, 0), V(H - 0.03, PJ.open + 0.05, 0), V(H - 0.03, PJ.top - 0.05, 0), V(-H + 0.03, PJ.top - 0.05, 0)], V(0, 0, -1), WHITE);
  word(front, { at: V(0, (PJ.open + PJ.top) / 2, 0), u: V(-1, 0, 0), v: UP }, near ? 'PUNCH AND JUDY' : 'PUNCH', near ? 0.098 : 0.16, near ? NAVY : RED, 0.2);
  place(a, front, new THREE.Matrix4().makeTranslation(0, 0, z0 - 0.006));
  yield;
  // The company: Mr Punch, the crocodile and what he has got hold of.
  const b = PJ.board;
  if (near) {
    piece(a, 'punch', punchDoll(), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -0.8, 0.06)).setPosition(-0.24, b - 0.02, z0 + 0.16));
  } else {
    a.shine = G.matt;
    a.turn(V(-0.24, b, z0 + 0.14), UP, [[0, 0.09], [0.24, 0.05], [0.25, 0.075], [0.37, 0.075], [0.37, 0.085], [0.5, 0.01]], 6, (y) => (y > 0.25 && y < 0.36 ? FLESH : RED));
  }
  // His nose to the reader's right, towards Punch: the board seen from the front has -x on the right.
  const croc = new THREE.Matrix4().makeRotationY(0.25).setPosition(0.33, b, z0 + 0.14);
  if (near) piece(a, 'croc', crocodile(near), croc);
  else place(a, crocodile(near), croc);
  if (near) {
    // Sausages from the jaws over the shelf's edge, five of them and the twist between each.
    const line = [V(0.08, b + 0.24, z0 + 0.06), V(0.05, b + 0.13, z0 - 0.06), V(0.06, b + 0.03, z0 - 0.15), V(0.08, b - 0.09, z0 - PJ.shelf - 0.035), V(0.06, b - 0.21, z0 - PJ.shelf - 0.03), V(0.09, b - 0.33, z0 - PJ.shelf - 0.03)];
    // (enrich3) They hang from the jaws, swing a little, and may be gone (alive.ts, additionsPlay.ts).
    const top = line[0]!.clone();
    const w = new Airframe();
    w.shine = 0.32;
    for (const p of line) p.sub(top);
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i]!, line[i + 1]!];
      const k = (t: number) => p.clone().lerp(q, t);
      w.tube([k(0.02), k(0.16), k(0.5), k(0.84), k(0.98)], [0.005, 0.021, 0.024, 0.021, 0.005], 8, mix(SAUSAGE, hex(0xc77a55), 0.15 * (i % 3)));
    }
    piece(a, 'sausages', w, new THREE.Matrix4().makeTranslation(top.x, top.y, top.z));
  }
  // Guys from the head to pegs in the lawn.
  a.shine = G.matt;
  for (const [x, z] of near ? [[-1, 1], [1, 1], [-1, -0.2], [1, -0.2]] as const : []) {
    const peg = V(x * 1.35, 0, z * 1.25);
    peg.y = ground(peg.x, peg.z);
    a.tube([V(x * H, PJ.top - 0.02, z > 0 ? z1 : z0), peg.clone().add(V(0, 0.07, 0))], 0.006, 3, ROPE);
    a.tube([peg.clone().add(V(x * 0.02, 0.11, 0)), peg.clone().add(V(-x * 0.03, -0.05, 0))], 0.014, 5, WOOD);
  }
  // The trunk: boards bound in tin, its lid up against the stay, two of the company on the edge of it.
  const T = PUNCH_TRUNK;
  const gt = ground(T.x, T.z);
  const t = new Airframe();
  t.shine = G.varnish;
  t.box(-T.w / 2, T.w / 2, 0, T.h, -T.l / 2, T.l / 2, LEATHER);
  if (near) {
    for (const z of [-T.l / 2 + 0.02, 0, T.l / 2 - 0.02]) t.box(-T.w / 2 - 0.008, T.w / 2 + 0.008, 0, T.h + 0.006, z - 0.022, z + 0.022, mix(WOOD, DARK, 0.2));
    t.shine = G.metal;
    t.box(-T.w / 2 - 0.016, -T.w / 2, T.h - 0.12, T.h - 0.04, -0.16, -0.1, GOLD);
    t.tube([V(-0.06, 0.26, -T.l / 2 - 0.004), V(-0.05, 0.22, -T.l / 2 - 0.03), V(0.05, 0.22, -T.l / 2 - 0.03), V(0.06, 0.26, -T.l / 2 - 0.004)], 0.011, 6, DARK);
    t.shine = G.varnish;
    turnedBox(t, V(T.w / 2 + 0.1, T.h + 0.2, 0), [0.05, 0.46, T.l], 0, 0, -0.42, mix(LEATHER, DARK, 0.2));
    place(t, extra('judy'), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0.5, 0.12)).setPosition(-0.05, T.h - 0.01, -0.2));
    place(t, extra('constable'), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.1, 0.9, -0.14)).setPosition(0.0, T.h - 0.01, 0.14));
  }
  place(a, t, new THREE.Matrix4().makeTranslation(T.x, gt, T.z));
  // The forms.
  const F = PUNCH_FORM;
  for (const { x, z } of PUNCH_FORMS) {
    const y = ground(x, z);
    a.shine = G.matt;
    a.box(x - F.l / 2, x + F.l / 2, y + F.h - 0.04, y + F.h, z - F.w / 2, z + F.w / 2, WOOD);
    for (const s of [-1, 1]) a.box(x + s * F.l * 0.38 - 0.02, x + s * F.l * 0.38 + 0.02, y - 0.05, y + F.h - 0.04, z - F.w * 0.42, z + F.w * 0.42, mix(WOOD, DARK, 0.25));
    if (near) a.box(x - F.l * 0.38, x + F.l * 0.38, y + 0.14, y + 0.2, z - 0.012, z + 0.012, mix(WOOD, DARK, 0.15));
  }
  return a;
}
