/**
 * Gull Britannia (agent enrich2, O-98): the Premier in bronze (docs/1967/additions-street.md D2): two granite steps, a
 * tapered plinth of red granite with his name cut and gilt, and on it the head and shoulders of K. K. Kipyatkov, who is
 * invented (PREMIER, src/render/dressing/texts.ts) and like nobody who has held that office: the man of the posters
 * (premierArt, src/render/dressing/atlas.ts), a round face and two chins, clean-shaven, a soft felt hat and round
 * spectacles. Gull Britannia (the lead): he had a small moustache here and none on any poster; it is gone. Four posts
 * and a chain, a wreath, and what the gulls have done about it. Made from the plan's figures (src/gull/game/additions67.ts BU): steps, plinth, shoulders, head and hat are
 * solid and the posts are posts; the chain, the wreath and the lettering are drawing only. Frame: he looks towards -z.
 */
import * as THREE from 'three';
import { BU } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { G, V, hanging, hex, mix, place, speck, type GroundIn } from './kit67';
import { paint, type Patch } from '../../gull/view/skin';
import { word } from './lettering';

const GRANITE = hex(0x8d8c88);
const RED = hex(0x6e3a34);
const DARK = hex(0x3b2a28);
const BRONZE = hex(0x6b4a2a);
const PATINA = hex(0x4d7463);
const RUBBED = hex(0xb98a4a);
const GILT = hex(0xd0a545);
const IRON = hex(0x232424);
const FIR = hex(0x2f4a2c);
const RIBBON = hex(0xa8221c);
const GUANO = hex(0xe9e7dc);

const UP = V(0, 1, 0);

/** Granite's grain, by place. */
const grain = (c: RGB, p: THREE.Vector3, k = 0.12): RGB => mix(c, speck(Math.round(p.x * 17), Math.round(p.y * 19), Math.round(p.z * 13)) > 0.2 ? hex(0xb7a79f) : DARK, k * Math.abs(speck(p.y * 3, p.x * 5, p.z * 7)));

export function* bust(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const B = BU;
  // A course of stone with its arrises taken off: a square ring a height, one a corner of the profile.
  const stone = (prof: readonly (readonly [number, number])[], rgb: RGB, cuts: number) => {
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) for (let i = 0; i + 1 < prof.length; i++) {
      const [[y0, h0], [y1, h1]] = [prof[i]!, prof[i + 1]!];
      const n = V(dx * (y1 - y0), h0 - h1, dz * (y1 - y0)).normalize();
      const at = (y: number, h: number, u: number) => V(dx * h - dz * u * h, y, dz * h + dx * u * h);
      for (let k = 0; k < cuts; k++) {
        const [u0, u1] = [-1 + (2 * k) / cuts, -1 + (2 * (k + 1)) / cuts];
        const m = at((y0 + y1) / 2, (h0 + h1) / 2, (u0 + u1) / 2);
        a.flat([at(y0, h0, u0), at(y0, h0, u1), at(y1, h1, u1), at(y1, h1, u0)], n, grain(rgb, m));
      }
    }
    const [yt, ht] = prof[prof.length - 1]!;
    a.flat([V(-ht, yt, -ht), V(ht, yt, -ht), V(ht, yt, ht), V(-ht, yt, ht)], UP, rgb);
  };
  const cuts = near ? 5 : 1;
  a.shine = 0.1;
  const deep = Math.min(...[-1, 1].flatMap((x) => [-1, 1].map((z) => ground(x * B.step[0][0], z * B.step[0][0])))) - 0.08;
  let foot = deep;
  for (const [h, top] of B.step) {
    stone(near ? [[foot, h], [top - 0.02, h], [top, h - 0.02]] : [[foot, h], [top, h]], GRANITE, cuts);
    foot = top;
  }
  // The plinth, polished: a moulded foot, a tapering die, a cornice.
  const y0 = B.step[1][1];
  a.shine = near ? 0.24 : 0.16;
  stone(near
    ? [[y0, B.foot + 0.1], [y0 + 0.1, B.foot + 0.1], [y0 + 0.13, B.foot + 0.07], [y0 + 0.16, B.foot + 0.02], [y0 + 0.18, B.foot], [B.top - 0.16, B.head - 0.01], [B.top - 0.13, B.head + 0.02], [B.top - 0.1, B.head + 0.06], [B.top - 0.02, B.head + 0.06], [B.top, B.head + 0.04]]
    : [[y0, B.foot + 0.1], [y0 + 0.12, B.foot + 0.1], [y0 + 0.16, B.foot], [B.top - 0.13, B.head - 0.01], [B.top - 0.1, B.head + 0.06], [B.top, B.head + 0.05]], RED, near ? 4 : 1);
  yield;
  // The name on the face of the die, which leans back as the die tapers: Russian over the English.
  const [yl, yh] = [y0 + 0.18, B.top - 0.16];
  const slope = Math.atan2(B.foot - B.head + 0.01, yh - yl);
  const face = new Airframe();
  face.shine = 0.24;
  face.flat([V(-0.36, -0.42, 0), V(0.36, -0.42, 0), V(0.36, 0.42, 0), V(-0.36, 0.42, 0)], V(0, 0, -1), mix(RED, DARK, 0.25));
  face.shine = 0.42;
  const at = (y: number) => ({ at: V(0, y, 0), u: V(-1, 0, 0), v: UP });
  word(face, at(0.24), 'К. К.', near ? 0.12 : 0.13, GILT, 0.17);
  word(face, at(0.07), 'КИПЯТКОВ', near ? 0.115 : 0.12, GILT, 0.17);
  if (near) {
    word(face, at(-0.13), 'K. K. KIPYATKOV', 0.062, GILT, 0.17);
    word(face, at(-0.27), 'HE BOILS FOR US', 0.052, GILT, 0.17);
  }
  const mid = (yl + yh) / 2;
  place(a, face, new THREE.Matrix4().makeRotationX(slope).setPosition(0, mid, -((B.foot + B.head - 0.01) / 2) - 0.006));
  // The bronze: brown, green where the rain runs off him and lies, a little brighter where he is washed most.
  const wave = (p: THREE.Vector3) => 0.5 + 0.25 * Math.sin(p.x * 17 + p.y * 5 + p.z * 9) + 0.25 * Math.sin(p.z * 23 - p.x * 11 + p.y * 3);
  const metal = (p: THREE.Vector3): RGB => {
    const face = Math.max(0, 1 - Math.hypot(p.x / 0.2, (p.y - 2.84) / 0.16)) * (p.z < -0.08 ? 1 : 0);
    return mix(mix(BRONZE, PATINA, 0.12 + 0.3 * wave(p) + Math.max(0, 0.25 * (2.42 - p.y))), RUBBED, 0.5 * face);
  };
  const b = new Airframe();
  b.shine = 0.42;
  // Lofted along z and stood up: head and shoulders in a coat, tapering to a foot as a bust does.
  const S = B.shoulders;
  const up = (st: { z: number; w: number; y0: number; y1: number; n?: number }[], seg: number, sub: number, rgb: (p: THREE.Vector3) => RGB) => {
    const l = new Airframe();
    l.shine = b.shine;
    l.loft(st, seg, sub, (p) => rgb(V(p.x, p.z, -p.y)));
    place(b, l, new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  };
  const seg = near ? 40 : 10;
  up([
    { z: B.top, w: 0.2, y0: -0.2, y1: 0.2, n: 5 },
    { z: B.top + 0.05, w: 0.2, y0: -0.2, y1: 0.2, n: 5 },
    { z: B.top + 0.055, w: 0.26, y0: -0.17, y1: 0.24, n: 2.6 },
    { z: B.top + 0.16, w: S.w - 0.1, y0: -0.2, y1: 0.29, n: 2.5 },
    { z: B.top + 0.29, w: S.w, y0: -0.215, y1: 0.285, n: 2.4 },
    { z: B.top + 0.39, w: S.w - 0.035, y0: -0.2, y1: 0.24, n: 2.2 },
    { z: S.y + 0.045, w: S.w - 0.17, y0: -0.17, y1: 0.195, n: 2 },
    { z: S.y + 0.1, w: 0.24, y0: -0.15, y1: 0.17 },
    { z: S.y + 0.15, w: 0.185, y0: -0.13, y1: 0.165 },
    { z: S.y + 0.25, w: 0.17, y0: -0.13, y1: 0.16 },
  ], seg, near ? 3 : 1, metal);
  if (near) {
    // The shirt, the tie and the lapels: laid on the coat as thin castings, following his front.
    const relief = (pts: readonly (readonly [number, number])[], rgb: RGB, over: number): Patch => ({ pts, rgb, gloss: 0.42, over });
    const y = (v: number) => S.y + v;
    const lapel = mix(BRONZE, DARK, 0.12);
    const edge = mix(BRONZE, DARK, 0.62);
    paint(b, { at: V(0, 0, -0.1), u: V(-1, 0, 0), v: UP }, [
      relief([[-0.12, y(0.08)], [0.12, y(0.08)], [0, y(-0.26)]], mix(BRONZE, RUBBED, 0.35), 0.004),
      ...[-1, 1].flatMap((s) => {
        const q = (x: number, v: number): [number, number] => [s * x, y(v)];
        return [
          relief([q(0.09, 0.1), q(0.25, 0.05), q(0.262, -0.02), q(0.11, 0.02)], edge, 0.007),
          relief([q(0.1, 0.02), q(0.258, -0.04), q(0.15, -0.16), q(0.0, -0.29), q(-0.004, -0.24)], edge, 0.007),
          relief([q(0.095, 0.1), q(0.24, 0.05), q(0.25, -0.012), q(0.11, 0.03)], lapel, 0.014),
          relief([q(0.105, 0.012), q(0.245, -0.045), q(0.14, -0.155), q(0.004, -0.275), q(0.004, -0.235)], lapel, 0.014),
          // The shirt's collar.
          relief([q(0.004, 0.09), q(0.1, 0.12), q(0.095, 0.03), q(0.05, 0.02)], mix(BRONZE, RUBBED, 0.6), 0.012),
        ];
      }),
      relief([[-0.026, y(0.075)], [0.026, y(0.075)], [0.018, y(0.03)], [-0.018, y(0.03)]], edge, 0.02),
      relief([[-0.018, y(0.03)], [0.018, y(0.03)], [0.036, y(-0.15)], [0, y(-0.21)], [-0.036, y(-0.15)]], mix(BRONZE, DARK, 0.35), 0.016),
      relief([[-0.3, y(-0.125)], [-0.17, y(-0.125)], [-0.17, y(-0.14)], [-0.3, y(-0.14)]], edge, 0.008),
    ], 0);
  }
  yield;
  // The head: jowls wider than the brow, a second chin over the collar, the face forward of the neck.
  up([
    { z: B.face.y - 0.3, w: 0.12, y0: -0.08, y1: 0.16 },
    { z: B.face.y - 0.27, w: 0.19, y0: -0.12, y1: 0.215, n: 2.1 },
    { z: B.face.y - 0.215, w: 0.208, y0: -0.15, y1: 0.225, n: 2.1 },
    { z: B.face.y - 0.19, w: 0.21, y0: -0.16, y1: 0.224, n: 2.1 },
    { z: B.face.y - 0.12, w: 0.238, y0: -0.18, y1: 0.24, n: 2.15 },
    { z: B.face.y - 0.05, w: 0.24, y0: -0.19, y1: 0.236, n: 2.1 },
    { z: B.face.y + 0.02, w: 0.224, y0: -0.195, y1: 0.216 },
    { z: B.face.y + 0.1, w: 0.212, y0: -0.195, y1: 0.216 },
    { z: B.face.y + 0.2, w: 0.19, y0: -0.18, y1: 0.19 },
  ], near ? 36 : 10, near ? 3 : 1, metal);
  // The hat, square on his head, its crown pinched but level enough to stand on.
  const hat = mix(BRONZE, PATINA, 0.42);
  up([
    { z: B.face.y + 0.135, w: 0.31, y0: -0.34, y1: 0.355 },
    { z: B.face.y + 0.15, w: 0.335, y0: -0.365, y1: 0.38 },
    { z: B.face.y + 0.165, w: 0.31, y0: -0.34, y1: 0.355 },
    { z: B.face.y + 0.172, w: 0.222, y0: -0.232, y1: 0.247 },
    { z: B.face.y + 0.27, w: 0.21, y0: -0.22, y1: 0.235 },
    { z: B.hat - 0.03, w: 0.185, y0: -0.195, y1: 0.205 },
    { z: B.hat, w: 0.14, y0: -0.15, y1: 0.16 },
  ], seg, near ? 3 : 1, (p) => mix(hat, PATINA, 0.35 * wave(p)));
  if (near) {
    b.shine = 0.42;
    const d = (x: number, y: number, z: number) => V(x, B.face.y + y, z);
    const dark = mix(BRONZE, DARK, 0.5);
    b.turn(d(0, 0.17, -0.007), UP, [[0, 0.236], [0.004, 0.243], [0.04, 0.239], [0.044, 0.224]], 36, dark);
    b.box(-0.24, -0.226, B.face.y + 0.172, B.face.y + 0.212, -0.04, 0.05, dark);
    for (const s of [-1, 1]) {
      b.tube([d(s * 0.214, 0.075, 0.015), d(s * 0.245, 0.07, 0.035), d(s * 0.25, 0.02, 0.035), d(s * 0.238, -0.03, 0.018), d(s * 0.222, -0.045, 0.005)], [0.016, 0.026, 0.026, 0.02, 0.01], 9, mix(BRONZE, RUBBED, 0.2));
      b.tube([d(s * 0.028, 0.083, -0.213), d(s * 0.075, 0.104, -0.206), d(s * 0.135, 0.08, -0.176)], [0.012, 0.018, 0.008], 8, dark);
      // An eye behind each lens under its lid, the lens's rim, its arm to the ear.
      b.turn(d(s * 0.078, 0.03, -0.186), V(s * 0.3, 0, -1), [[0, 0.032], [0.012, 0.026], [0.02, 0.012], [0.021, 0.001]], 14, mix(BRONZE, RUBBED, 0.3));
      b.turn(d(s * 0.074, 0.028, -0.204), V(s * 0.3, 0, -1), [[0, 0.012], [0.006, 0.01], [0.006, 0.001]], 9, DARK);
      const c = d(s * 0.08, 0.032, -0.232);
      b.tube(Array.from({ length: 25 }, (_, k) => {
        const t = (k / 24) * Math.PI * 2;
        return c.clone().add(V(Math.cos(t) * 0.055, Math.sin(t) * 0.048, (0.08 + s * Math.cos(t) * 0.055) * 0.3 - 0.018));
      }), 0.008, 6, mix(RUBBED, BRONZE, 0.4));
      b.tube([d(s * 0.135, 0.042, -0.202), d(s * 0.212, 0.05, -0.09), d(s * 0.236, 0.06, 0.02)], 0.007, 6, mix(RUBBED, BRONZE, 0.5));
      // The crease from the nose round the cheek.
      b.tube([d(s * 0.05, -0.035, -0.226), d(s * 0.105, -0.09, -0.212), d(s * 0.112, -0.15, -0.195)], [0.004, 0.009, 0.004], 5, dark);
    }
    b.tube([d(-0.03, 0.035, -0.25), d(0, 0.045, -0.254), d(0.03, 0.035, -0.25)], 0.008, 6, mix(RUBBED, BRONZE, 0.4));
    b.tube([d(0, 0.06, -0.208), d(0, 0.01, -0.24), d(0, -0.03, -0.27), d(0, -0.05, -0.24)], [0.015, 0.022, 0.036, 0.02], 11, mix(BRONZE, RUBBED, 0.45));
    b.tube([d(-0.05, -0.128, -0.23), d(-0.02, -0.134, -0.241), d(0.02, -0.134, -0.241), d(0.055, -0.124, -0.229)], [0.004, 0.009, 0.009, 0.004], 7, mix(BRONZE, DARK, 0.65));
    // A medal he awarded himself, on its ribbon.
    b.shine = 0.5;
    b.turn(V(0.3, S.y - 0.165, -0.262), V(0.1, 0, -1), [[0, 0.03], [0.012, 0.03], [0.016, 0.02], [0.02, 0.001]], 5, GILT);
    b.shine = G.paint;
    b.flat([V(0.275, S.y - 0.09, -0.262), V(0.325, S.y - 0.09, -0.257), V(0.318, S.y - 0.145, -0.269), V(0.282, S.y - 0.145, -0.271)], V(0, 0, -1), RIBBON);
  } else {
    b.tube([V(0, B.face.y + 0.04, -0.2), V(0, B.face.y - 0.04, -0.262)], 0.03, 5, RUBBED);
    b.box(-0.09, 0.09, B.face.y - 0.1, B.face.y - 0.07, -0.252, -0.2, DARK);
    b.box(-0.13, 0.13, B.face.y + 0.015, B.face.y + 0.05, -0.235, -0.18, mix(BRONZE, DARK, 0.5));
  }
  a.add(b);
  yield;
  // The gulls' opinion: down the hat, a shoulder and the plinth's edge.
  if (near) {
    a.shine = G.matt;
    const drip = (p: THREE.Vector3, n: THREE.Vector3, w: number, len: number) => {
      const side = V(0, 0, 0).crossVectors(n, UP).normalize();
      const pt = (u: number, v: number) => p.clone().addScaledVector(side, u * w).add(V(0, -v * len, 0)).addScaledVector(n, 0.004);
      a.flat([pt(-0.5, 0), pt(-0.25, -0.12), pt(0.3, -0.1), pt(0.5, 0.05), pt(0.28, 0.4), pt(0.1, 1), pt(-0.06, 0.95), pt(-0.3, 0.5)], n, GUANO);
    };
    const top = (x: number, z: number, y: number, r: number) => a.turn(V(x, y - 0.006, z), UP, [[0, r], [0.008, r * 0.8], [0.012, 0.001]], 9, GUANO);
    top(0.04, 0.03, B.hat + 0.004, 0.05);
    top(-0.06, -0.05, B.hat + 0.004, 0.03);
    drip(V(0.33, B.top - 0.0, -B.head - 0.06), V(0, 0, -1), 0.05, 0.1);
    drip(V(-B.head - 0.06, B.top - 0.0, 0.1), V(-1, 0, 0), 0.07, 0.1);
    top(0.4, -0.1, B.top + 0.008, 0.035);
    top(-0.52, 0.2, B.step[1][1] + 0.004, 0.05);
    top(0.95, -0.4, B.step[0][1] + 0.004, 0.06);
  }
  // A wreath of fir against the foot with a red ribbon.
  const w = new Airframe();
  w.shine = G.matt;
  const R = 0.27;
  const nw = near ? 40 : 8;
  w.tube(Array.from({ length: 17 }, (_, k) => V(Math.cos((k / 16) * 6.2832) * R, Math.sin((k / 16) * 6.2832) * R, 0)), 0.045, near ? 7 : 4, mix(FIR, DARK, 0.3));
  if (near) for (let k = 0; k < nw * 3; k++) {
    const t = (k / (nw * 3)) * Math.PI * 2;
    const o = ((k % 3) - 1) * 0.9;
    const c = V(Math.cos(t) * R, Math.sin(t) * R, 0);
    const dir = V(Math.cos(t) * o - Math.sin(t) * 0.8, Math.sin(t) * o + Math.cos(t) * 0.8, -0.6 - 0.3 * speck(k, 1, 2)).normalize();
    w.turn(c, dir, [[0.02, 0.022], [0.115, 0.001]], 4, mix(FIR, hex(0x5a7a3c), 0.4 + 0.4 * speck(k, 5, 2)));
  }
  for (const s of [-1, 1]) w.flat([V(s * 0.01, -R + 0.03, -0.07), V(s * 0.1, -R + 0.01, -0.08), V(s * 0.17, -R - 0.21, -0.05), V(s * 0.09, -R - 0.2, -0.05)], V(0, 0, -1), RIBBON);
  if (near) w.turn(V(0, -R + 0.02, -0.06), V(0, 0, -1), [[0, 0.04], [0.02, 0.045], [0.03, 0.001]], 9, RIBBON);
  place(a, w, new THREE.Matrix4().makeRotationX(-0.22).setPosition(0, y0 + 0.34, -B.foot - 0.21));
  // The chain between its four posts.
  const P = B.chain;
  const posts = [[-P, -P], [P, -P], [P, P], [-P, P]] as const;
  posts.forEach(([x, z], i) => {
    const g = ground(x, z);
    a.shine = G.paint;
    a.turn(V(x, g - 0.05, z), UP, near ? [[0, 0.07], [0.09, 0.07], [0.12, 0.042], [0.7, 0.034], [0.72, 0.05], [0.745, 0.05], [0.76, 0.03], [0.79, 0.046], [0.83, 0.03], [0.845, 0.001]] : [[0, 0.045], [0.8, 0.04], [0.84, 0.001]], near ? 12 : 5, IRON);
    // The front is left open for those bringing flowers.
    if (i === 0) return;
    const [x2, z2] = posts[(i + 1) % 4]!;
    const c = hanging(V(x, g + 0.68, z), V(x2, ground(x2, z2) + 0.68, z2), 0.24, near ? 34 : 5);
    if (!near) a.tube(c, 0.016, 4, IRON);
    else for (let k = 0; k + 1 < c.length; k++) {
      // A link: a flat loop, every other one on edge.
      const [p, q] = [c[k]!, c[k + 1]!];
      const u = q.clone().sub(p).normalize();
      const o = (k % 2 ? V(0, 0, 0).crossVectors(u, UP).normalize() : UP.clone().addScaledVector(u, -u.y).normalize()).multiplyScalar(0.02);
      const [e, f] = [p.clone().addScaledVector(u, -0.012), q.clone().addScaledVector(u, 0.012)];
      for (const s of [-1, 1]) a.tube([e, p.clone().addScaledVector(u, 0.02).addScaledVector(o, s), q.clone().addScaledVector(u, -0.02).addScaledVector(o, s), f], 0.007, 3, IRON);
    }
  });
  return a;
}
