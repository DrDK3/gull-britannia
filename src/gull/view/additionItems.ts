/**
 * (enrich3, D278) What the additions of 1967 have that a gull can take, as it is carried: the netsmen's salmon, the
 * field kitchen's black loaf, the crocodile's sausages, a glass from the kvass barrel and the white knight off a chess
 * board. In the item's own frame, as items.ts has it: +x ahead along the bill, y up from what it lies on, metres. The
 * scenery's own copies (src/render/additions67/) are of the same sizes and colours, and are put away while one of these
 * is about. No maker's name on any of them.
 */
import * as THREE from 'three';
import { mix, speck, sweep, tinted, tintedFaces, type P3 } from '../../render/period/smallShapes';
import type { Mesher } from './props';
import { ball, slab, tube } from './shapes';

const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

/**
 * A salmon of the Dart, a grilse of three pounds, on its side (head to +x): steel-blue along the back, silver under it,
 * the few black crosses a salmon has above its side, a square tail and the little fin before it that no mackerel has.
 */
export function salmon(m: Mesher): void {
  const y0 = 0.034;
  const g = tube('x', [
    [-0.182, 0.017, 0.006], [-0.16, 0.0195, 0.0105], [-0.12, 0.032, 0.0195], [-0.06, 0.047, 0.029], [0.0, 0.053, 0.0335], [0.07, 0.05, 0.0325],
    [0.13, 0.042, 0.028], [0.17, 0.032, 0.022], [0.2, 0.02, 0.0145], [0.218, 0.009, 0.007], [0.223, 0.002, 0.002],
  ], { seg: 14, smooth: 1 });
  m.add(tinted(g, (x, y, z) => {
    const fleck = speck(Math.round(x * 260), Math.round(z * 260)) * 0.22;
    if (z > 0.022) return mix(0x26343f, 0x3b5260, fleck * 3);
    if (z > 0.008) return mix(0x546c79, 0x7d919a, fleck * 2);
    return mix(0xdfe5e7, 0xb7c2c7, (y < 0 ? 0.5 : 0) + fleck + Math.max(0, -z - 0.03) * 8);
  }), null, M4(0, y0, 0));
  for (const s of [-1, 1]) {
    // How thick it is through at (x, z), near enough to lay a spot on its side.
    const skin = (x: number, z: number) => {
      const half = 0.0335 * Math.sqrt(Math.max(0.05, 1 - ((x - 0.03) / 0.215) ** 2));
      const wide = 0.053 * Math.sqrt(Math.max(0.05, 1 - ((x - 0.03) / 0.215) ** 2));
      return y0 + s * (half * Math.sqrt(Math.max(0, 1 - (z / wide) ** 2)) + 0.0004);
    };
    for (const [x, z] of [[0.115, 0.017], [0.085, 0.026], [0.052, 0.018], [0.03, 0.03], [-0.004, 0.021], [-0.035, 0.028], [-0.07, 0.018]] as const) {
      m.add(new THREE.OctahedronGeometry(0.0036).scale(1.2, 0.35, 0.9), 0x15191d, M4(x, skin(x, z), z));
    }
    // The gill cover's edge, and the eye in its ring.
    const rim: P3[] = Array.from({ length: 7 }, (_, i) => {
      const a = -1.15 + (i / 6) * 2.3;
      const [x, z] = [0.152 - Math.cos(a) * 0.026, Math.sin(a) * 0.027];
      return [x, skin(x, z), z];
    });
    m.add(sweep(rim, () => 0.0016, 4, { caps: false }), 0x6d7d86);
    m.add(ball(0.0075, 0, 0, 0, 1, 0.45, 1, 8), 0xd8cf9e, M4(0.186, y0 + s * 0.0165, 0.006));
    m.add(ball(0.0046, 0, 0, 0, 1, 0.5, 1, 7), 0x0b0c0e, M4(0.187, y0 + s * 0.019, 0.006));
    // The paired fin behind the gill.
    m.add(sweep([[0.12, y0 + s * 0.027, -0.018], [0.09, y0 + s * 0.033, -0.027], [0.066, y0 + s * 0.031, -0.033]], (u) => 0.009 * (1 - u * 0.7), 5, { flat: 0.25 }), 0x4a5a64);
  }
  // The mouth's line, the kype not grown yet.
  m.add(sweep([[0.176, y0 + 0.0195, -0.006], [0.2, y0 + 0.0135, -0.005], [0.219, y0 + 0.004, -0.002]], () => 0.0013, 4), 0x59666d);
  const fin = (pts: [number, number][], hex: number) => m.add(slab(pts, 0.003), hex, M4(0, y0 - 0.0015, 0));
  fin([[-0.17, 0.016], [-0.225, 0.05], [-0.219, 0], [-0.225, -0.05], [-0.17, -0.016]], 0x33434d);
  fin([[0.04, 0.045], [0.02, 0.078], [-0.012, 0.072], [-0.025, 0.044]], 0x33434d);
  fin([[-0.108, 0.03], [-0.126, 0.047], [-0.133, 0.043], [-0.128, 0.026]], 0x4b5c66);
  fin([[-0.075, -0.036], [-0.112, -0.062], [-0.128, -0.028]], 0x9aa7ad);
  fin([[0.0, -0.047], [-0.028, -0.07], [-0.04, -0.044]], 0x9aa7ad);
}

/** An army loaf, baked in a tin: rye, nearly black, the top burst along one side, flour in the crack, the ends paler. */
export function loaf(m: Mesher): void {
  const g = tube('x', [[-0.14, 0.05, 0.04], [-0.134, 0.062, 0.051], [-0.115, 0.068, 0.0565], [0, 0.0685, 0.058], [0.115, 0.068, 0.0565], [0.134, 0.062, 0.051], [0.14, 0.05, 0.04]], { seg: 20, smooth: 1, sq: 3.6 });
  const p = g.getAttribute('position');
  // The dough rose over the tin's edge: a brow along each side above the straight walls, and a crown between.
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (y > 0.02) p.setXYZ(i, x * 1.0, y + 0.006 * Math.cos((z / 0.07) * 1.4) + 0.002 * Math.sin(x * 60 + z * 40), z * 1.035);
    else p.setZ(i, z * 0.955);
  }
  g.computeVertexNormals();
  m.add(tinted(g, (x, y, z) => {
    const s = speck(Math.round(x * 150), Math.round(z * 150 + y * 90));
    if (Math.abs(x) > 0.131) return mix(0x6b4428, 0x8a5c36, s);
    if (y > 0.035) return mix(0x3d2617, 0x5a3a22, s * 0.8);
    return mix(0x5b3a22, 0x6d4729, s);
  }), null, M4(0, 0.058, 0));
  // The burst: a ragged lip of paler crumb along the top's one side.
  const crack: P3[] = Array.from({ length: 10 }, (_, i) => [-0.108 + i * 0.024, 0.1155 + 0.0015 * Math.sin(i * 1.9), 0.026 + (speck(i, 3) - 0.5) * 0.012]);
  m.add(tinted(sweep(crack, (u) => 0.0045 + 0.002 * Math.sin(u * 23), 5, { flat: 0.5 }), (x) => mix(0xb08a5a, 0xcdb084, speck(Math.round(x * 210), 2))), null);
  // Flour in patches, as it came off the peel.
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-0.1 + speck(i, 11) * 0.2, -0.045 + speck(i, 12) * 0.05];
    m.add(ball(0.007 + speck(i, 13) * 0.007, 0, 0, 0, 1.5, 0.1, 0.8, 7), 0x94795a, M4(x, 0.1155 + 0.005 * Math.cos((z / 0.07) * 1.4) - 0.06 * Math.max(0, Math.abs(z) - 0.035), z, 0, speck(i, 14) * 3, 0));
  }
}

/** One link between two points, twisted off at each end. */
function link(m: Mesher, a: P3, b: P3, bow: P3, k: number): void {
  const at = (t: number): P3 => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t + bow[i]! * Math.sin(Math.PI * t)) as unknown as P3;
  const u = [0, 0.07, 0.16, 0.34, 0.5, 0.66, 0.84, 0.93, 1];
  const r = [0.004, 0.0075, 0.0185, 0.0232, 0.024, 0.0232, 0.0185, 0.0075, 0.004];
  const n = u.length - 1;
  m.add(tinted(sweep(u.map(at), (t) => {
    const q = Math.min(n - 1e-6, t * n);
    const i = Math.floor(q);
    return r[i]! + (r[i + 1]! - r[i]!) * (q - i);
  }, 9), (x, y, z) => mix(mix(0x9c4a30, 0xb8664a, k % 2 ? 0.55 : 0.1), 0x6e2f1f, speck(Math.round(x * 190), Math.round(z * 190 + y * 170)) * 0.35)), null);
}

/** The crocodile's sausages, five in a string of stuffed cloth: over the bill by the second twist, or in a heap. */
export function sausages(m: Mesher, held: boolean): void {
  if (held) {
    // Two links one side of the bill, three the other, swinging a little apart.
    const left: P3[] = [[-0.02, 0.004, 0], [-0.034, -0.112, -0.034], [-0.016, -0.228, -0.05]];
    const right: P3[] = [[-0.02, 0.004, 0], [0.0, -0.11, 0.036], [-0.018, -0.226, 0.052], [0.004, -0.34, 0.044]];
    for (const line of [left, right]) for (let i = 0; i + 1 < line.length; i++) link(m, line[i]!, line[i + 1]!, [0.008 * (i % 2 ? 1 : -1), 0, 0.007 * Math.sign(line[1]![2])], i);
    m.add(ball(0.0075, ...left[2]!, 1, 1.5, 1, 6), 0x7d3a26);
    m.add(ball(0.0075, ...right[3]!, 1, 1.5, 1, 6), 0x7d3a26);
    return;
  }
  const y = 0.024;
  const line: P3[] = [[-0.12, y, -0.035], [-0.015, y, -0.062], [0.082, y, -0.03], [0.072, y + 0.004, 0.062], [-0.034, y, 0.058], [-0.112, y, 0.02]];
  const bows: P3[] = [[0, 0, -0.012], [0.004, 0, -0.012], [0.022, 0, 0], [0, 0, 0.012], [-0.006, 0, 0.012]];
  for (let i = 0; i + 1 < line.length; i++) link(m, line[i]!, line[i + 1]!, bows[i]!, i);
}

/** A tumbler from the kvass barrel, pressed glass with its facets, two thirds full: what is in it, and the froth. */
export function glass(m: Mesher): void {
  const clear = 0xb9cdc8;
  // The outside: ten flats up to a plain rim; a thick foot.
  const g = new THREE.LatheGeometry([[0.001, 0], [0.027, 0], [0.0295, 0.003], [0.0304, 0.0115], [0.0355, 0.091], [0.0375, 0.096], [0.0382, 0.128], [0.037, 0.13], [0.0355, 0.128]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const drink = (y: number) => y > 0.0116 && y < 0.09;
  m.add(tintedFaces(g, (x, y, z) => {
    const flat = Math.floor((Math.atan2(x, z) / (Math.PI * 2)) * 10 + 10);
    const facet = speck(flat, 4);
    return drink(y) ? mix(0x6b3512, 0x9a5a22, facet * 0.8) : mix(clear, 0xe9f2ef, facet * 0.7);
  }), null);
  // Bright lines where two flats meet.
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const at = (r: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r];
    m.add(sweep([at(0.0303, 0.006), at(0.033, 0.034), at(0.0358, 0.09)], () => 0.0008, 3, { caps: false }), k % 3 ? 0xa86c34 : 0xe2d3b0);
  }
  // Inside: the wall down to the froth, and the froth, which leans as it was poured.
  const inner = new THREE.CylinderGeometry(0.0352, 0.0335, 0.034, 10, 1, true);
  const flip = inner.index!;
  for (let i = 0; i < flip.count; i += 3) {
    const t = flip.getX(i);
    flip.setX(i, flip.getX(i + 1));
    flip.setX(i + 1, t);
  }
  inner.computeVertexNormals();
  m.add(inner, 0xd5e2de, M4(0, 0.1115, 0));
  m.add(new THREE.CylinderGeometry(0.0352, 0.0348, 0.012, 10), 0xe6d6b2, M4(0, 0.0905, 0));
  for (let k = 0; k < 11; k++) {
    const r = 0.026 * Math.sqrt((k + 0.4) / 11);
    m.add(ball(0.0042 + 0.0025 * speck(k, 2), 0, 0, 0, 1, 0.55, 1, 6), k % 3 ? 0xf0e4c6 : 0xd9c295, M4(Math.cos(k * 2.4) * r, 0.0965, Math.sin(k * 2.4) * r));
  }
}

/** A cone from the van: moulded wafer with its ribs and its cup, and soft ice in three turns, begun to run. The point goes in the bill. */
export function cone(m: Mesher): void {
  const y0 = 0.0282;
  const [wafer, dark, ice, shade] = [0xd9a45c, 0xb27a38, 0xf7efdc, 0xe3d6ba];
  m.add(tinted(tube('x', [[-0.09, 0.004, 0.004], [-0.086, 0.008, 0.008], [-0.012, 0.02, 0.02], [-0.008, 0.026, 0.026], [0.014, 0.0285, 0.0285], [0.016, 0.027, 0.027]], { seg: 14 }), (x, y, z) => (Math.sin(x * 420) * Math.sin(Math.atan2(y, z) * 7) > 0.2 && x < -0.012 ? dark : mix(wafer, dark, speck(Math.round(x * 300), Math.round(z * 300)) * 0.25))), null, M4(0, y0, 0));
  // The ice, wound up: a rope that goes round three times and to a point that has fallen over.
  const turns = 22;
  const wind: P3[] = Array.from({ length: turns + 1 }, (_, i) => {
    const u = i / turns;
    const a = u * Math.PI * 5.6;
    const r = 0.017 * (1 - u) ** 0.8;
    return [0.014 + 0.052 * u, y0 + Math.cos(a) * r - 0.004 * u * u, Math.sin(a) * r];
  });
  m.add(tinted(sweep(wind, (u) => 0.0145 * (1 - 0.78 * u), 7), (x, y, z) => mix(ice, shade, 0.5 - (y - y0) * 14 + speck(Math.round(x * 200), Math.round(z * 200)) * 0.15)), null);
  // A run of it down the side.
  m.add(sweep([[0.012, y0 - 0.002, 0.029], [-0.008, y0 - 0.006, 0.0268], [-0.022, y0 - 0.009, 0.0195]], (u) => 0.0045 - 0.0012 * u, 6), ice);
}

/** The white knight of a club set, boxwood gone yellow: turned foot, a carved head with its mane, ears and blunt nose. */
export function knight(m: Mesher): void {
  const [wood, dark, pale] = [0xd9bd86, 0x8a6a3a, 0xeedcae];
  // The foot, on its baize.
  m.add(new THREE.CylinderGeometry(0.0172, 0.0172, 0.0016, 14), 0x2f5a3a, M4(0, 0.0008, 0));
  m.add(tinted(new THREE.LatheGeometry([[0.001, 0.0014], [0.018, 0.0014], [0.0186, 0.004], [0.0182, 0.0075], [0.015, 0.0095], [0.0158, 0.0115], [0.0146, 0.0135], [0.0118, 0.0165], [0.0112, 0.0205], [0.0122, 0.022], [0.001, 0.0225]].map(([r, y]) => new THREE.Vector2(r, y)), 12), (_x, y) => (Math.abs(y - 0.0095) < 0.0012 ? dark : mix(wood, dark, speck(Math.round(y * 900), 1) * 0.16))), null);
  // The neck and head, a flattened loft that turns over from upright to level: nose towards +x.
  m.add(tinted(sweep([[-0.0005, 0.02, 0], [-0.0045, 0.031, 0], [-0.0052, 0.043, 0], [-0.0005, 0.0535, 0], [0.008, 0.0535, 0], [0.0155, 0.047, 0], [0.0195, 0.0425, 0]], (u) => 0.0118 - 0.0052 * u + (u > 0.45 && u < 0.7 ? 0.0012 : 0), 10, { extra: 1, flat: 0.72 }), (x, y) => mix(wood, x < -0.008 ? dark : pale, speck(Math.round(y * 700), Math.round(x * 700)) * 0.25)), null);
  // The mane, cut in locks down the back of the neck; the ears; the eyes, the nostrils, the mouth.
  for (let k = 0; k < 7; k++) {
    const u = k / 6;
    m.add(ball(0.0042, 0, 0, 0, 1.15, 0.8, 0.75, 5), k % 2 ? wood : dark, M4(-0.0148 + 0.007 * u ** 2, 0.0285 + 0.03 * u, 0, 0, 0, 0.7 - u));
  }
  for (const s of [-1, 1]) {
    m.add(new THREE.ConeGeometry(0.0028, 0.0095, 5), wood, M4(-0.001, 0.0645, s * 0.0036, s * 0.18, 0, 0.2));
    m.add(ball(0.0017, 0.009, 0.0545, s * 0.0058, 1.2, 1, 0.6, 5), 0x3a2814);
    m.add(ball(0.0011, 0.0215, 0.0442, s * 0.0034, 1, 1, 0.6, 5), 0x3a2814);
    m.add(sweep([[0.0125, 0.0425, s * 0.0052], [0.0172, 0.0408, s * 0.0046], [0.0212, 0.0398, s * 0.0028]], () => 0.0007, 3), dark);
    m.add(sweep([[0.0055, 0.0445, s * 0.0066], [0.004, 0.0475, s * 0.0072], [0.0052, 0.051, s * 0.0068]], () => 0.0008, 3), dark);
  }
}
