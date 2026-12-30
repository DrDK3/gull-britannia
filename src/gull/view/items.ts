/**
 * What a gull picks up, and what is thrown at it (agent things; the tenth review, B-4: "what the gull carries is the
 * crudest thing on the screen"). A thing in the beak is a metre from the camera for half of every file, so each is
 * drawn as itself, by the shapes of smallShapes.ts: its print, its bands and its bruises are its own triangles.
 *
 * Each is one mesh in one material, a draw as before. The frame is the item's: +x is ahead along the bill when it is
 * held (GRIP_AHEAD: the bill has it by its −x edge), y up from what it lies on, in metres at full size.
 * The sizes are the ones the grip and the game were measured from (`tests/gull/items.test.ts` has the box of each): a
 * new shape stays in its box. A sheet hangs when it is held and lies when it is not, so a kind may have two meshes,
 * of which `holdItem` shows one.
 *
 * Nothing here has a maker's name, a brand or a real person's on it: a tin has a band and a number.
 */
import * as THREE from 'three';
import type { ItemKind } from '../game/items';
import { shared } from '../../render/dispose';
import { laid, laidRing, layOn, lettering, mix, sheet, speck, steps, sweep, tinted, tintedFaces, typed, type Height, type P3 } from '../../render/period/smallShapes';
import { cone, glass, knight, loaf, salmon, sausages } from './additionItems';
import { binoculars } from './m2props'; // (sitting2)
import { PAL } from './palette';
import { draughtsman, paperBoat, ticket } from './coveProps';
import { buildPayoffItem } from './payoffProps';
import { Mesher, PropShop } from './props';
import { ball, tube } from './shapes';

/** What is thrown by the town's people and is not an item (townsfolkPlay.ts). */
export type ThrownKind = 'paper' | 'sandal';
type Kind = ItemKind | ThrownKind;

/** Fish skin, a crab's back, a lugworm: wet, so it glints and keeps a little of the sky (finish.ts: under 0.55). */
const WET = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }));
/** Tinplate and brass. */
const METAL = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6 }));
WET.name = 'item-wet';
METAL.name = 'item-metal';

const MATERIAL: Partial<Record<Kind, THREE.Material>> = { fishhead: WET, crab: WET, worm: WET, tin: METAL, lid: METAL, wheel: METAL, film: METAL, salmon: WET, glass: WET };

const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
const flat = (y: number): Height => () => y;
const INK = 0x3a3a40;

// ------------------------------------------------------------------ things to eat

/** A chip: thick, a little bent, pale on its faces, fried along its edges and dark at one end. */
function chip(m: Mesher, l = 0.11, at?: THREE.Matrix4, k = 0, seg = 8): void {
  const h = l / 2;
  const dark = speck(k, 7) > 0.5 ? 1 : -1;
  const g = tube('x', [[-h, 0.0095, 0.0105], [-h * 0.93, 0.0125, 0.0125, 0, 0.0003], [-h * 0.3, 0.013, 0.013, 0, 0.0025], [h * 0.4, 0.0125, 0.0128, 0, 0.0025], [h * 0.93, 0.012, 0.0125, 0, 0.0003], [h, 0.0085, 0.0095]], { seg, sq: 5 });
  tinted(g, (x, y, z, nx, ny, nz) => {
    // An edge is where the way it faces is between two sides.
    const edge = 1 - Math.abs(Math.abs(ny) - Math.abs(nz));
    const end = Math.max(0, (dark * x) / h - 0.72) * 3 + Math.max(0, Math.abs(x) / h - 0.9) * 5 + Math.abs(nx) * 0.15;
    return mix(mix(0xf5d98c, 0xc48a30, edge * 0.7 + speck(Math.round(x * 300), Math.round(z * 300)) * 0.18), 0x7e4b1c, Math.min(0.85, end));
  });
  m.add(g, null, at ?? M4(0, 0.013, 0, 0, 0.3, 0.06));
}

/** A Cornish pasty: a half-moon of pastry, crimped along its top, browned where the oven caught it. */
function pasty(m: Mesher): void {
  m.add(tinted(new THREE.SphereGeometry(0.1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 0.6), (x, y, z) => mix(PAL.pasty, 0xb0702f, (y - 0.03) * 22 + speck(Math.round(x * 90), Math.round(z * 90)) * 0.35)), null);
  for (let i = 0; i <= 10; i++) {
    const x = -0.085 + i * 0.017;
    const y = 0.055 * Math.sqrt(Math.max(0, 1 - (x / 0.1) ** 2)) + 0.004;
    m.add(new THREE.SphereGeometry(0.012, 5, 3).scale(1, 0.8, 1.4), i % 3 ? PAL.crust : 0x8d5a28, M4(x, y, 0, 0, i % 2 ? 0.5 : -0.5, 0));
  }
}

/** A saffron bun: yellow, glazed brown on top, with currants. */
function bun(m: Mesher): void {
  m.add(tinted(new THREE.SphereGeometry(0.06, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), (x, y) => mix(0xe3ae42, 0xb8721f, y * 32 - 0.35)), null);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const r = 0.012 + (i % 3) * 0.016;
    m.add(new THREE.SphereGeometry(0.0055, 6, 4).scale(1, 0.6, 1.2), 0x2a1810, M4(Math.cos(a) * r, 0.0372 * Math.sqrt(1 - (r / 0.06) ** 2), Math.sin(a) * r, 0, a, 0));
  }
}

/** The heel of a loaf, torn off: crust round the back and over the top, the crumb ragged where it was pulled. */
function crust(m: Mesher): void {
  const g = tube('x', [[-0.045, 0.004, 0.005], [-0.043, 0.02, 0.011], [-0.034, 0.03, 0.016], [-0.019, 0.034, 0.0165], [-0.004, 0.033, 0.0165], [0.012, 0.031, 0.0165], [0.03, 0.025, 0.014], [0.043, 0.018, 0.01], [0.045, 0.004, 0.005]], { seg: 14, sq: 2.6 });
  const p = g.getAttribute('position');
  const torn = new Set<number>();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const pull = 0.006 + (speck(i, 1) - 0.5) * 0.02 + 0.007 * Math.sin(x * 95);
    if (z > 0.004) {
      p.setXYZ(i, x + (speck(i, 2) - 0.5) * 0.006, y * (0.95 - speck(i, 3) * 0.25), Math.min(z, pull));
      torn.add(i);
    }
  }
  g.computeVertexNormals();
  let i = 0;
  tinted(g, (x, y) => {
    const pulled = torn.has(i++);
    if (pulled) return mix(0xf6ebcd, 0xd2b47c, speck(i, 5));
    return mix(0xa06a2c, 0x6b3f18, speck(Math.round(x * 200), i) * 0.4 + Math.max(0, y) * 18);
  });
  m.add(g, null, M4(0, 0.0165, 0, 0, 0.5, 0));
}

/**
 * A mackerel's head, on its side as it was thrown down: the snout with its jaw a little open, a round eye in its pale
 * ring, the gill cover standing off the flesh behind it, and the cut neck, red, with the bone in it.
 */
function fishhead(m: Mesher): void {
  // Along x from the snout (−) to the cut (+); y is through the head (it lies on its flank), +z its back.
  const y0 = 0.024;
  const skin = (x: number, y: number, z: number) => {
    // The bars are a ring of the tube each: every other one dark.
    if (z > 0.014) return Math.floor((x + 0.055) * 118 + z * 14) % 2 ? 0x14242a : 0x347a7c;
    if (z > 0.006) return 0x5d8f94;
    return mix(0xe6ebec, 0xb9c4c6, speck(Math.round(x * 220), Math.round(z * 220)) * 0.7);
  };
  m.add(tintedFaces(tube('x', [[-0.055, 0.004, 0.004, 0.004], [-0.05, 0.009, 0.008, 0.004], [-0.034, 0.018, 0.0135, 0.002], [-0.014, 0.027, 0.019], [0.008, 0.033, 0.0225], [0.03, 0.034, 0.0225], [0.046, 0.032, 0.021]], { seg: 14, smooth: 1, open: 'end' }), skin), null, M4(0, y0, 0));
  // The lower jaw, dropped from the upper.
  m.add(tinted(tube('x', [[-0.052, 0.003, 0.004, -0.012], [-0.044, 0.005, 0.007, -0.014], [-0.026, 0.008, 0.011, -0.019], [-0.008, 0.008, 0.013, -0.021]], { seg: 8 }), (x, y, z) => (z > -0.011 ? 0x8c3b3a : 0xd5dbdc)), null, M4(0, y0, 0));
  // The cut: the skin's edge, dark flesh, pale flesh, the backbone. Uneven, as a knife on a rocking deck leaves it.
  const cut = (r: number, x: number, hex: number, hex2: number, seg = 14) => {
    const g = new THREE.CircleGeometry(r, seg, 0, Math.PI * 2).rotateY(Math.PI / 2);
    const q = g.getAttribute('position');
    for (let i = 0; i < q.count; i++) q.setXYZ(i, x + (i ? (speck(i, 9) - 0.5) * 0.004 : 0), q.getY(i) * 0.66, q.getZ(i));
    m.add(tinted(g, (_x, y, z) => mix(hex, hex2, speck(Math.round(y * 400), Math.round(z * 400)))), null, M4(0, y0, 0));
  };
  cut(0.0325, 0.0455, 0xa8322e, 0x7d1f20);
  cut(0.021, 0.0495, 0xd98c80, 0xc46a62, 10);
  m.add(new THREE.CylinderGeometry(0.0045, 0.005, 0.008, 7).rotateZ(-Math.PI / 2), 0xf1ead6, M4(0.052, y0, 0.008));
  for (const s of [-1, 1]) {
    // The gill cover: a scale standing off the cheek, red under its free edge.
    const rim: P3[] = [];
    for (let i = 0; i <= 8; i++) {
      const a = -1.25 + (i / 8) * 2.5;
      rim.push([0.004 + Math.cos(a) * 0.024, y0 + s * 0.0212 * Math.sqrt(Math.max(0.05, 1 - (Math.sin(a) * 0.026 / 0.036) ** 2)), Math.sin(a) * 0.026 - 0.002]);
    }
    m.add(sweep(rim, () => 0.0017, 4, { caps: false }), 0x9c2b2c);
    m.add(tinted(sweep(rim.map(([x, y, z]) => [x - 0.003, y + s * 0.0002, z] as P3), (u) => 0.0014 + Math.sin(u * Math.PI) * 0.0016, 5, { caps: false }), (_x, _y, z) => mix(0xd3dbdc, 0x4b8488, (z - 0.004) * 90)), null);
    // The eye, in its ring.
    m.add(ball(0.0085, 0, 0, 0, 1, 0.45, 1, 9), 0xd9cf9c, M4(-0.027, y0 + s * 0.0142, 0.004));
    m.add(ball(0.0055, 0, 0, 0, 1, 0.5, 1, 8), 0x0b0d10, M4(-0.027, y0 + s * 0.0166, 0.004));
  }
  // The stub of a fin behind the gill, on the side that is up.
  m.add(sweep([[0.03, y0 + 0.021, -0.008], [0.044, y0 + 0.026, -0.014], [0.053, y0 + 0.0235, -0.02]], (u) => 0.0065 * (1 - u * 0.75), 5, { flat: 0.3 }), 0x3e5d63);
}

/** A lugworm: fat and warty at the head, bristles and red gills along its middle, a thin sandy tail. */
function worm(m: Mesher, held: boolean): void {
  const n = 9;
  const path: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    // Held, both ends hang from the bill; let go, it lies in a hook.
    if (held) path.push([-0.03 + Math.sin(u * 4) * 0.012, 0.012 - Math.abs(u - 0.38) ** 1.3 * 0.16, (u - 0.38) * 0.05]);
    else path.push([Math.cos(u * 4.1) * 0.034, 0.0075 - u * 0.0035, Math.sin(u * 4.1) * 0.034]);
  }
  const r = (u: number) => (u < 0.62 ? 0.0066 + Math.sin(Math.min(1, u * 4) * Math.PI * 0.5) * 0.0012 : 0.0036) * (0.9 + 0.07 * Math.cos(u * Math.PI * 27)) * Math.min(1, 0.35 + u * 12, 0.3 + (1 - u) * 9);
  let i = 0;
  m.add(tinted(sweep(path, r, 7, { extra: 2 }), () => {
    const u = Math.floor(i++ / 7) / (n * 3);
    return u < 0.18 ? 0x6b3431 : u > 0.62 ? mix(0xb98d62, 0xa37a55, speck(i)) : i % 14 < 7 ? 0xa9594f : 0x8f463f;
  }), null);
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
  for (let k = 0; k < 7; k++) {
    const u = 0.2 + k * 0.058;
    const p = curve.getPoint(u);
    const d = curve.getTangent(u);
    const s = new THREE.Vector3(-d.z, 0, d.x).normalize();
    for (const e of [-1, 1]) m.add(new THREE.ConeGeometry(0.0022, 0.006, 4).translate(0, 0.003, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(s.x * e, 0.55, s.z * e).normalize())), 0xc2362f, new THREE.Matrix4().setPosition(p.x + s.x * e * 0.0055, p.y + 0.002, p.z + s.z * e * 0.0055));
  }
}

/**
 * A shore crab: the shell wider than it is long with its teeth along the front, eyes on their stalks, two claws held
 * before it, eight jointed legs that stand on the ground. Its front is −z.
 */
function crab(m: Mesher): void {
  const back = tube('z', [[-0.03, 0.03, 0.004, 0, 0.0235, 0.004], [-0.027, 0.041, 0.008, 0, 0.0235, 0.007], [-0.012, 0.0505, 0.0145, 0, 0.022, 0.0095], [0.006, 0.043, 0.0155, 0, 0.0215, 0.01], [0.021, 0.029, 0.0115, 0, 0.022, 0.009], [0.028, 0.016, 0.005, 0, 0.022, 0.005]], { seg: 14 });
  m.add(tinted(back, (x, y, z) => (y < 0.021 ? 0xd9a05c : mix(0x9a4f26, 0x56391f, speck(Math.round(x * 170), Math.round(z * 170)) * 0.9))), null);
  // Five teeth each side of the front, and the brow between the eyes.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) m.add(new THREE.ConeGeometry(0.0042, 0.011, 4).rotateX(-Math.PI / 2), 0x7c4022, M4(s * (0.021 + i * 0.0085), 0.0245, -0.0285 + i * i * 0.0014, 0, -s * i * 0.28, 0));
    m.add(sweep([[s * 0.0105, 0.025, -0.026], [s * 0.0125, 0.031, -0.032]], () => 0.0021, 5), 0x9a5a30);
    m.add(ball(0.0036, s * 0.0128, 0.0325, -0.033, 1, 1, 1, 7), 0x100c0b);
    // The arm, the claw and its moving finger, the tips black.
    m.add(sweep([[s * 0.036, 0.019, -0.014], [s * 0.058, 0.019, -0.022], [s * 0.052, 0.016, -0.03]], () => 0.0068, 6), 0xa5562a);
    m.add(tinted(sweep([[s * 0.054, 0.0165, -0.028], [s * 0.043, 0.0165, -0.036], [s * 0.029, 0.0165, -0.04], [s * 0.018, 0.0165, -0.0405]], (u) => (u < 0.5 ? 0.0078 + u * 0.007 : 0.012 * (1.08 - u)), 6, { flat: 0.85 }), (x) => (Math.abs(x) < 0.023 ? 0x241812 : 0xc77a40)), null);
    m.add(tinted(sweep([[s * 0.041, 0.0215, -0.037], [s * 0.03, 0.0265, -0.0415], [s * 0.019, 0.0205, -0.0415]], (u) => 0.0048 * (1 - u * 0.75), 5), (x) => (Math.abs(x) < 0.023 ? 0x241812 : 0xd08a4c)), null);
    // Four legs: out and up to the knee, down to a dark point on the ground.
    for (let i = 0; i < 4; i++) {
      const z = -0.007 + i * 0.0095;
      const out = 0.092 - i * 0.006;
      const f = (i - 1.2) * 0.011;
      m.add(tinted(sweep([[s * 0.036, 0.018, z], [s * 0.064, 0.0275, z + f * 0.6], [s * (out - 0.008), 0.012, z + f * 0.95], [s * out, 0.0004, z + f]], (u) => 0.0046 * (1 - u * 0.78), 5, { caps: false }), (x, y) => (y < 0.007 ? 0x3b2415 : mix(0xb86a36, 0x8f4d26, i / 3))), null);
    }
  }
}

/** Ham between two slices of a white tin loaf, its corner pressed down, a leaf of lettuce showing. */
function sandwich(m: Mesher): void {
  const slice = (y: number, turn: number, shift: number, lift: number) => {
    const g = tube('y', [[0, 0.046, 0.046], [0.0012, 0.0488, 0.0488], [0.0105, 0.0488, 0.0488], [0.0118, 0.046, 0.046]], { seg: 24, sq: 9 });
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + lift * Math.max(0, p.getX(i) + p.getZ(i)) * 0.5);
    g.computeVertexNormals();
    let i = 0;
    m.add(tinted(g, (_x, _y, _z, _nx, ny) => (i++, Math.abs(ny) > 0.75 ? mix(0xf4ead0, 0xe9d8b2, speck(i, 4)) : mix(0xb9813f, 0x9c6630, speck(i, 6)))), null, M4(shift, y, shift * 0.6, 0, turn, 0));
  };
  slice(0, 0, 0, 0);
  // The ham, over the edge on two sides; the lettuce's frill; butter where the slice lifts.
  m.add(new THREE.BoxGeometry(0.0985, 0.004, 0.09), 0xd98f8c, M4(0, 0.0142, 0.0035, 0, 0.04, 0), { flat: true });
  m.add(new THREE.BoxGeometry(0.0935, 0.0024, 0.0975), 0xe8b0a4, M4(0, 0.0172, 0, 0, 0.09, 0), { flat: true });
  for (let i = 0; i < 12; i++) {
    const a = -0.0475 + i * 0.0087;
    m.add(ball(0.0062, 0, 0, 0, 1, 0.35, 1, 5), i % 2 ? 0x7fa548 : 0x5f8a36, M4(a, 0.0158 + (i % 3) * 0.0008, 0.0455, 0.35 * (i % 2 ? 1 : -1), 0, 0));
  }
  slice(0.0186, 0.06, 0.001, 0.012);
}

/** A potato, not washed: a lump with its eyes and the earth still on it. */
function potato(m: Mesher): void {
  const g = new THREE.SphereGeometry(1, 14, 9);
  const eyes: P3[] = [[0.3, 0.9, 0.3], [-0.5, 0.75, -0.4], [0.75, 0.3, -0.6], [-0.7, 0.2, 0.7], [0.1, 0.35, 0.93], [0.95, 0.15, 0.25]];
  const near = (x: number, y: number, z: number) => Math.min(...eyes.map((e) => Math.hypot(x - e[0], y - e[1], z - e[2])));
  const p = g.getAttribute('position');
  const pit: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const d = near(x, y, z);
    pit.push(d);
    const k = (1 + 0.05 * Math.sin(x * 3 + 1) + 0.045 * Math.sin(z * 4 + y * 3)) * (d < 0.3 ? 0.94 : 1);
    p.setXYZ(i, x * k * 0.056, Math.max(-0.95, y * k) * 0.0355, z * k * 0.042);
  }
  g.computeVertexNormals();
  let i = 0;
  m.add(tinted(g, (x, y) => {
    const d = pit[i++]!;
    if (d < 0.26) return 0x6d4a27;
    return mix(mix(0xc9964f, 0xb07d3e, speck(i, 8)), 0x5e4429, (y < 0 ? 0.45 : 0.06) + (speck(Math.round(x * 60), i) > 0.78 ? 0.4 : 0));
  }), null, M4(-0.002, 0.034, 0));
}

/** A tea biscuit: a fluted edge, a rim, and the pricks that stop it rising. */
function biscuit(m: Mesher): void {
  const seg = 28;
  const g = tube('y', [[0, 0.032, 0.032], [0.0015, 0.0338, 0.0338], [0.006, 0.0338, 0.0338], [0.0078, 0.0315, 0.0315], [0.0078, 0.0268, 0.0268], [0.0068, 0.0256, 0.0256]], { seg });
  const p = g.getAttribute('position');
  for (let i = 0; i < seg * 4; i++) if (i % 2) p.setXYZ(i, p.getX(i) * 0.95, p.getY(i), p.getZ(i) * 0.95);
  g.computeVertexNormals();
  m.add(tinted(g, (x, y, z) => mix(0xe6c88c, 0xb9803c, Math.max(0, Math.hypot(x, z) - 0.027) * 90 + speck(Math.round(x * 300), Math.round(z * 300)) * 0.2)), null);
  for (const [r, n] of [[0.009, 4], [0.019, 9]] as const) for (let k = 0; k < n; k++) m.add(new THREE.CircleGeometry(0.0013, 5).rotateX(-Math.PI / 2), 0x7d5426, M4(Math.cos((k / n) * 6.283 + r) * r, 0.0073, Math.sin((k / n) * 6.283 + r) * r));
}

/** Mr Tozer's chips in a page of the tide table: the page folded up at the sides, its corners pulled in, a heap in it. */
function chips(m: Mesher): void {
  const page = typed(-0.1, 0.1, -0.08, 0.08, 7, { cols: 6, margin: 0.004, top: 0.004, foot: 0.006, seed: 3, thick: 0.42 });
  const h: Height = (x, z) => {
    const u = Math.max(0, Math.abs(x) - 0.052) / 0.048;
    const w = Math.max(0, Math.abs(z) - 0.06) / 0.02;
    return 0.0015 + 0.046 * u ** 1.4 * (1 - 0.25 * (z / 0.08) ** 2) + 0.012 * w + 0.0022 * Math.sin(x * 160 + z * 90) * Math.min(1, u * 2);
  };
  const g = sheet(page.xs, page.zs, h, (i, j) => (page.ink(i, j) ? 0x6a6a70 : 0xebe5d2), 0xdad3bd);
  // The sides come in as they come up.
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - Math.max(0, Math.abs(p.getX(i)) - 0.06) * 2.6));
  m.add(g, null, M4(0, 0, 0, 0, 0.2, 0));
  for (let i = 0; i < 10; i++) {
    const layer = i < 5 ? 0 : i < 8 ? 1 : 2;
    const l = 0.068 + speck(i, 2) * 0.034;
    chip(m, l, M4(-0.018 + speck(i, 5) * 0.036, 0.0155 + layer * 0.0205, -0.036 + (i % 5) * 0.0185 + (layer ? 0.008 : 0), 0, 0.35 + speck(i, 1) * 2.3 * (layer ? 1 : 0.4), 0.03 + speck(i, 4) * 0.09), i, 4);
  }
}

// ------------------------------------------------------------------ papers

/** Something soft and flat under its covers: highest in the middle, thin at its edges. */
const pillow = (w: number, l: number, edge: number, up: number): Height => (x, z) => edge + up * Math.max(0, 1 - (2 * x / w) ** 4) * Math.max(0, 1 - (2 * z / l) ** 4);

/** A ribbon's or a string's bow at (x, z): two loops and two ends lying on the surface. */
function bow(m: Mesher, colour: number, x: number, z: number, size: number, r: number, h: Height, turn = 0): void {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (u: number, v: number, up: number): P3 => {
    const [a, b] = [x + (u * c - v * s) * size, z + (u * s + v * c) * size];
    return [a, h(a, b) + up * size, b];
  };
  for (const e of [-1, 1]) {
    m.add(sweep([at(0, 0, 0.1), at(e * 0.45, -0.32, 0.3), at(e * 0.95, -0.2, 0.22), at(e * 0.95, 0.16, 0.12), at(e * 0.45, 0.14, 0.18), at(0, 0, 0.12)], () => r, 4, { flat: 0.55, caps: false }), colour);
    m.add(sweep([at(0, 0, 0.1), at(e * 0.35, 0.5, 0.06), at(e * 0.6, 0.95, 0.05)], () => r, 4, { flat: 0.55 }), colour);
  }
  m.add(ball(r * 1.7, ...at(0, 0, 0.14), 1, 0.7, 1, 6), colour);
}

/** A round rubber stamp's mark: a ring, a bar across it and a pip. */
function stamp(m: Mesher, colour: number, x: number, z: number, r: number, h: Height): void {
  m.add(laidRing(x, z, r * 0.82, r, 18, 0.0008, h), colour);
  m.add(laidRing(x, z, r * 0.58, r * 0.66, 14, 0.0008, h), colour);
  m.add(laidRing(x, z, 0, r * 0.3, 4, 0.0008, h), colour);
}

/** The courier's dispatch: a stuffed manila envelope, its flap down under a wax seal, a red ribbon round it both ways. */
function dispatch(m: Mesher): void {
  const [W, L] = [0.24, 0.16];
  const top = pillow(W, L, 0.0085, 0.0045);
  const xs = steps(-W / 2, W / 2, 8);
  const zs = steps(-L / 2, L / 2, 6);
  m.add(sheet(xs, zs, top, () => PAL.manila, -1), null);
  // Its under side and its thin edge.
  m.add(laid([[-W / 2, -L / 2], [W / 2, -L / 2], [W / 2, L / 2], [-W / 2, L / 2]], 2, 2, 0.0081, flat(0)), 0xbf9f63);
  // The gummed seams showing at the back's two lower corners, then the flap over them, to its point.
  for (const s of [-1, 1]) m.add(laid([[s * 0.119, 0.079], [s * 0.112, 0.079], [s * 0.004, 0.012], [s * 0.012, 0.012]], 1, 5, 0.0005, top), 0xb2925a);
  m.add(laid([[-0.119, -0.079], [0.119, -0.079], [0.007, 0.021], [-0.007, 0.021]], 6, 5, 0.0011, top), 0xdbbf87);
  m.add(laid([[-0.1165, -0.0765], [-0.112, -0.0765], [-0.0045, 0.0165], [-0.0075, 0.0195]], 1, 5, 0.0014, top), 0xa98a52);
  m.add(laid([[0.1165, -0.0765], [0.112, -0.0765], [0.0045, 0.0165], [0.0075, 0.0195]], 1, 5, 0.0014, top), 0xa98a52);
  // The ribbon, once along and once across, over the edges.
  const red = PAL.red;
  m.add(laid([[-0.121, -0.008], [0.121, -0.008], [0.121, 0.008], [-0.121, 0.008]], 8, 1, 0.0019, top), red);
  m.add(laid([[0.008, -0.081], [0.008, 0.081], [-0.008, 0.081], [-0.008, -0.081]], 8, 1, 0.0023, top), red);
  for (const s of [-1, 1]) {
    m.box(red, 0.0014, 0.0105, 0.016, s * 0.1206, 0.0052, 0);
    m.box(red, 0.016, 0.0105, 0.0014, 0, 0.0052, s * 0.0806);
  }
  // Its two ends out from under the seal.
  m.add(laid([[0.004, 0.004], [0.016, -0.002], [0.05, 0.048], [0.036, 0.052]], 1, 4, 0.0027, top), 0xc23a34);
  m.add(laid([[-0.006, 0.006], [-0.018, 0], [-0.034, 0.05], [-0.02, 0.054]], 1, 4, 0.0027, top), 0xc23a34);
  // The seal: poured, not round, pressed in the middle with a lozenge.
  m.add(laidRing(0, 0, 0, 0.0235, 16, 0.0044, top, 0.26), PAL.wax);
  m.add(laidRing(0, 0, 0.0145, 0.0175, 16, 0.0056, top), 0xb8322b);
  m.add(laidRing(0, 0, 0, 0.0085, 4, 0.0054, top), 0x761310);
  // To whom, in a clerk's hand (nobody could read it at a metre, nor should they), and the department's stamp.
  for (let i = 0; i < 3; i++) m.add(laid([[0.04, 0.047 + i * 0.0085], [0.1 - i * 0.012, 0.047 + i * 0.0085], [0.1 - i * 0.012, 0.0493 + i * 0.0085], [0.04, 0.0493 + i * 0.0085]], 3, 1, 0.0006, top), 0x4a3b2c);
  stamp(m, 0x8a2a22, -0.085, 0.05, 0.016, top);
}

/** The Inspection Order: two blue-grey boards and the papers between them, a label, the lozenge, tied with tape. */
function document(m: Mesher): void {
  const [W, L] = [0.26, 0.19];
  const lid: Height = (x, z) => 0.0195 + 0.0012 * Math.sin(((x + 0.13) / 0.26) * Math.PI) - 0.0008 * Math.abs(z / 0.095) ** 3;
  const cover = 0x5c6b7a;
  m.box(cover, W, 0.0028, L, 0, 0.0014, 0);
  pages(m, 0.004, 0, 0.0028, 0.0195, 0.246, 0.178, 4, 11);
  m.add(sheet(steps(-W / 2, W / 2, 6), steps(-L / 2, L / 2, 4), (x, z) => lid(x, z) + 0.0016, () => cover, -1), null);
  m.add(sheet([-W / 2, W / 2], [-L / 2, L / 2], () => 0.0193, () => cover, 0x465362), null);
  // The cover's cut edge, and the cloth hinge it opens on (the far long side).
  for (const z of [-L / 2 + 0.0008, L / 2 - 0.0008]) m.box(0x4b5866, W, 0.0022, 0.0016, 0, 0.0203, z);
  for (const x of [-W / 2 + 0.0008, W / 2 - 0.0008]) m.box(0x4b5866, 0.0016, 0.0022, L, x, 0.0203, 0);
  const top: Height = (x, z) => lid(x, z) + 0.0016;
  m.add(laid([[-0.13, -0.0955], [0.13, -0.0955], [0.13, -0.08], [-0.13, -0.08]], 6, 1, 0.0006, top), 0x33404d);
  m.box(0x33404d, W, 0.021, 0.0012, 0, 0.0112, -0.0952);
  // The label, typed, and the garrison's lozenge under it.
  m.add(laid([[-0.055, -0.066], [0.055, -0.066], [0.055, -0.026], [-0.055, -0.026]], 4, 2, 0.0005, top), PAL.paper);
  m.add(layOn(lettering('ORDER 7', 0.011, 0.17), 0, -0.053, 0.0011, top), INK);
  for (let i = 0; i < 2; i++) m.add(laid([[-0.045, -0.042 + i * 0.008], [0.04 - i * 0.03, -0.042 + i * 0.008], [0.04 - i * 0.03, -0.0395 + i * 0.008], [-0.045, -0.0395 + i * 0.008]], 3, 1, 0.0009, top), 0x55565e);
  m.add(laidRing(0, 0.026, 0, 0.026, 4, 0.0007, top), PAL.red);
  m.add(laidRing(0, 0.026, 0, 0.0095, 4, 0.0011, top), 0xe9dcbc);
  // The tape, round it, and tied.
  m.add(laid([[0.074, -0.0965], [0.086, -0.0965], [0.086, 0.0965], [0.074, 0.0965]], 1, 6, 0.001, top), 0xd8c9a4);
  for (const z of [-0.0964, 0.0964]) m.box(0xd8c9a4, 0.012, 0.022, 0.001, 0.08, 0.0112, z);
  bow(m, 0xe6d9b6, 0.08, 0.03, 0.026, 0.0022, top, 0.5);
}

/**
 * Papers between two covers, from y0 to y1: a stack whose sheets are not quite square to one another, so that their
 * edges show as pale and darker lines from the side.
 */
function pages(m: Mesher, x: number, z: number, y0: number, y1: number, w: number, l: number, n: number, seed: number): void {
  const t = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    m.box([0xf1ead6, 0xdcd2b8, 0xe9e0c8, 0xcfc4a6][(i + seed) % 4]!, w - speck(i, seed) * 0.008, t, l - speck(i, seed + 1) * 0.01, x + (speck(i, seed + 2) - 0.5) * 0.006, y0 + (i + 0.5) * t, z + (speck(i, seed + 3) - 0.5) * 0.006, 0, (speck(i, seed + 4) - 0.5) * 0.018, 0);
  }
}

/** A dossier: a buff folder bursting with paper, one sheet well out of it, a stripe on its cover, string round it, tied. */
function dossier(m: Mesher): void {
  const [W, L] = [0.25, 0.32];
  const top: Height = (x, z) => 0.0295 + 0.0032 * Math.max(0, 1 - (x / 0.13) ** 2) * Math.max(0, 1 - (z / 0.165) ** 2);
  m.box(0xc2a267, W, 0.002, L, 0, 0.001, 0);
  pages(m, 0.003, 0, 0.002, 0.029, 0.238, 0.306, 5, 3);
  // A photograph and a flimsy that nobody squared up.
  m.box(0xf5f1e4, 0.09, 0.0012, 0.12, 0.078, 0.0176, 0.09, 0, 0.1, 0);
  m.box(0x9fb0c4, 0.1, 0.0012, 0.12, 0.074, 0.0236, -0.075, 0, -0.07, 0);
  m.add(sheet(steps(-W / 2, W / 2, 6), steps(-L / 2, L / 2, 6), top, () => PAL.manila, 0xb8985e), null);
  // The folded back of the folder (−x), and its tab.
  m.box(0xc2a267, 0.0016, 0.0295, L, -W / 2 + 0.0008, 0.0148, 0);
  m.add(laid([[0.112, -0.13], [0.1255, -0.125], [0.1255, -0.055], [0.112, -0.05]], 1, 3, 0.0008, top), 0xe2c892);
  m.add(laid([[-0.108, -0.16], [-0.082, -0.16], [-0.082, 0.16], [-0.108, 0.16]], 1, 6, 0.0006, top), PAL.red);
  m.add(laid([[-0.05, -0.115], [0.075, -0.115], [0.075, -0.065], [-0.05, -0.065]], 4, 2, 0.0005, top), PAL.paper);
  m.add(layOn(lettering('GULLS', 0.017, 0.17), 0.012, -0.096, 0.0011, top), INK);
  m.add(laid([[-0.036, -0.079], [0.06, -0.079], [0.06, -0.0755], [-0.036, -0.0755]], 3, 1, 0.0009, top), 0x55565e);
  stamp(m, 0xa2332a, 0.055, 0.1, 0.024, top);
  // String: once each way, and a bow where they cross.
  const string = 0xb99d6c;
  const over = (a: readonly [number, number], b: readonly [number, number]) => {
    const p: P3[] = [[a[0], 0.002, a[1]], [a[0], 0.02, a[1]]];
    for (let i = 0; i <= 5; i++) {
      const [x, z] = [a[0] + ((b[0] - a[0]) * i) / 5, a[1] + ((b[1] - a[1]) * i) / 5];
      p.push([x, top(x, z) + 0.0012, z]);
    }
    p.push([b[0], 0.02, b[1]], [b[0], 0.002, b[1]]);
    return p;
  };
  m.add(sweep(over([-0.1255, 0.02], [0.1255, 0.02]), () => 0.0016, 4), string);
  m.add(sweep(over([0.012, -0.1605], [0.012, 0.1605]), () => 0.0016, 4), string);
  bow(m, string, 0.012, 0.02, 0.036, 0.0016, top, -0.4);
}

/**
 * How a sheet lies, and how it hangs in the bill (which has it in the middle of its −x edge): the sides fall away from
 * where it is held and the far end droops. `limp` for a flimsy.
 */
const hanging = (limp: number): Height => (x, z) => 0.004 - limp * (x + 0.105) ** 2 * 1.9 - (limp * 1.5 + (0.105 - x) * 1.2 * limp) * z * z;

/** Annex A: a typed sheet, its head underlined, one corner turned up and one side of it lifting. */
function annex(m: Mesher, held: boolean): void {
  const page = typed(-0.105, 0.105, -0.1485, 0.1485, 9, { cols: 6, top: 0.085, foot: 0.045, seed: 2 });
  const h: Height = held ? hanging(0.9) : (x, z) => 0.0022 + 0.55 * Math.max(0, x + z - 0.19) ** 1.25 + 0.07 * Math.max(0, -z - 0.08) ** 1.5 + 0.0012 * Math.sin(z * 24 + x * 9);
  m.add(sheet(page.xs, page.zs, h, (i, j) => (page.ink(i, j) ? 0x4a4a52 : PAL.paper), 0xddd6c2), null);
  m.add(layOn(lettering('ANNEX A', 0.018, 0.17), -0.006, -0.118, 0.0009, h), INK);
  m.add(laid([[-0.062, -0.1], [0.05, -0.1], [0.05, -0.0978], [-0.062, -0.0978]], 5, 1, 0.0007, h), INK);
  // Somebody has been down it with a red pencil.
  m.add(laid([[0.082, -0.03], [0.087, -0.03], [0.087, 0.03], [0.082, 0.03]], 1, 4, 0.0007, h), PAL.red);
  m.add(laidRing(0.055, 0.118, 0.011, 0.0135, 12, 0.0007, h), PAL.red);
}

/** The carbon: a flimsy, blue-grey, purple type gone soft at the edges, a red serial at its head. */
function carbon(m: Mesher, held: boolean): void {
  const page = typed(-0.105, 0.105, -0.1485, 0.1485, 10, { cols: 6, top: 0.075, foot: 0.05, seed: 5 });
  const h: Height = held ? hanging(1.7) : (x, z) => 0.0022 + 0.5 * Math.max(0, z - x - 0.2) ** 1.25 + 0.003 * (1 + Math.sin(x * 38 + z * 16)) * Math.min(1, Math.abs(x) * 9);
  m.add(sheet(page.xs, page.zs, h, (i, j) => (page.ink(i, j) ? mix(0x3f4a78, 0x6a789c, speck(i, j) * 0.8) : 0xa9b9cb), 0x8fa2b8), null);
  m.add(layOn(lettering('NO 2214', 0.012, 0.18), 0.052, -0.128, 0.0009, h), PAL.red);
  m.add(layOn(lettering('COPY 2', 0.02, 0.17), -0.045, -0.106, 0.0009, h), 0x4a5684);
  stamp(m, 0x5a6590, 0.06, 0.118, 0.018, h);
}

/** The leave warrant: a form folded once, its upper leaf standing a little open, the Marshal's stamp and his name. */
function warrant(m: Mesher): void {
  const [W, L] = [0.2, 0.14];
  // The fold is along the far side (−z); the lower leaf is flat.
  const open: Height = (x, z) => 0.0028 + (z + L / 2) * 0.055 + 0.0012 * Math.sin((x / W) * 5);
  m.add(sheet([-W / 2, 0, W / 2], [-L / 2, 0, L / 2], flat(0.0014), () => 0xe4dcc6, 0xdad1b8), null);
  const page = typed(-W / 2, W / 2, -L / 2, L / 2, 4, { cols: 6, margin: 0.014, top: 0.05, foot: 0.032, seed: 4 });
  m.add(sheet(page.xs, page.zs, open, (i, j) => (page.ink(i, j) ? 0x55555c : PAL.paper), 0xe4dcc6), null);
  m.add(sweep([[-W / 2, 0.0024, -L / 2], [W / 2, 0.0024, -L / 2]], () => 0.0021, 6), 0xd9cfb4);
  m.add(layOn(lettering('LEAVE', 0.017, 0.18), -0.044, -0.05, 0.0008, open), INK);
  m.add(laid([[-0.086, -0.034], [0.0, -0.034], [0.0, -0.032], [-0.086, -0.032]], 4, 1, 0.0006, open), INK);
  stamp(m, PAL.red, 0.056, 0.024, 0.026, open);
  // Signed, with a flourish that has gone through the line.
  const name: P3[] = ([[-0.085, 0.056], [-0.075, 0.044], [-0.07, 0.06], [-0.06, 0.047], [-0.052, 0.059], [-0.04, 0.05], [-0.03, 0.058], [-0.012, 0.05], [0.012, 0.054], [-0.02, 0.0625], [-0.07, 0.0635]] as const).map(([x, z]) => [x, open(x, z) + 0.0004, z]);
  m.add(sweep(name, () => 0.0011, 4, { extra: 1, flat: 0.5, caps: false }), 0x27305a);
}

/** (orders, O-117) The day's paper for a dead drop: a cream sheet folded once, addressed on the outside, red tape round it. */
function minute(m: Mesher): void {
  const [W, L] = [0.2, 0.13];
  const open: Height = (x, z) => 0.0042 + (z + L / 2) * 0.04 + 0.0014 * Math.sin((x / W) * 6 + 1);
  m.add(sheet([-W / 2, 0, W / 2], [-L / 2, 0, L / 2], flat(0.0014), () => 0xe4dcc6, 0xdad1b8), null);
  const page = typed(-W / 2, W / 2, -L / 2, L / 2, 1, { cols: 6, margin: 0.03, top: 0.09, foot: 0.02, seed: 7 });
  m.add(sheet(page.xs, page.zs, open, () => PAL.paper, 0xe4dcc6), null);
  m.add(sweep([[-W / 2, 0.0032, -L / 2], [W / 2, 0.0032, -L / 2]], () => 0.0028, 6), 0xd9cfb4);
  m.add(layOn(lettering('SECTION G', 0.013, 0.17), -0.036, -0.047, 0.0008, open), INK);
  m.add(layOn(lettering('BY GULL', 0.02, 0.19), -0.018, -0.008, 0.0008, open), INK);
  m.add(laid([[-0.072, 0.012], [0.036, 0.012], [0.036, 0.0142], [-0.072, 0.0142]], 4, 1, 0.0006, open), INK);
  stamp(m, PAL.red, 0.066, 0.036, 0.021, open);
  // Red tape, once round, and its bow.
  const tape: P3[] = [[-0.052, 0.001, -L / 2 - 0.001]];
  for (let i = 0; i <= 5; i++) tape.push([-0.052, open(-0.052, -L / 2 + (L * i) / 5) + 0.0012, -L / 2 + (L * i) / 5]);
  tape.push([-0.052, 0.001, L / 2 + 0.001]);
  m.add(sweep(tape, () => 0.0021, 4, { flat: 0.4 }), 0xa03a30);
  bow(m, 0xa03a30, -0.052, 0.03, 0.026, 0.0016, open, 0.3);
}

/** A rolled newspaper, as thrown: the sheets' edges in a coil at each end, print along it, a band round it. */
function paper(m: Mesher): void {
  const g = tube('x', [[-0.16, 0.033, 0.033], [-0.155, 0.0345, 0.034], [0, 0.0335, 0.033], [0.155, 0.0345, 0.034], [0.16, 0.033, 0.033]], { seg: 16, open: 'both' });
  m.add(g, 0xe7e1cf);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
    const a = -0.5 + j * 0.42;
    const [x0, x1] = [-0.135 + i * 0.07, -0.135 + i * 0.07 + 0.055 - speck(i, j) * 0.02];
    if (j === 2 && i > 0) continue;
    m.add(new THREE.PlaneGeometry(x1 - x0, j === 2 ? 0.014 : 0.0055), j === 2 ? 0x2c2c30 : 0x77777c, new THREE.Matrix4().makeRotationX(-a).multiply(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0, 0.0349)));
  }
  for (const s of [-1, 1]) {
    m.add(new THREE.CircleGeometry(0.033, 16).rotateY((s * Math.PI) / 2), 0xbdb6a2, M4(s * 0.1585, 0, 0));
    const coil: P3[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = i * 0.95;
      const r = 0.006 + i * 0.0017;
      coil.push([s * 0.159, Math.cos(a) * r, Math.sin(a) * r]);
    }
    m.add(sweep(coil, () => 0.0011, 4, { caps: false }), 0x5d5a50);
  }
  m.add(new THREE.TorusGeometry(0.0348, 0.0014, 4, 16).rotateY(Math.PI / 2), 0x9a3a2a, M4(0.05, 0, 0));
}

/** A leather sandal: the sole shaped to a foot, a heel, two straps over the toes and one round the heel with its buckle. */
function sandal(m: Mesher): void {
  const rim: [number, number][] = [[0, -0.128], [0.03, -0.12], [0.046, -0.088], [0.045, -0.045], [0.034, 0], [0.03, 0.045], [0.033, 0.09], [0.024, 0.12], [0, 0.129], [-0.024, 0.12], [-0.033, 0.09], [-0.036, 0.045], [-0.041, 0], [-0.048, -0.045], [-0.046, -0.09], [-0.028, -0.12]];
  const shape = new THREE.Shape(rim.map(([x, z]) => new THREE.Vector2(x, z)));
  const sole = (y: number, t: number, hex: number, k: number) => m.add(new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false }).rotateX(Math.PI / 2).scale(k, 1, k), hex, M4(0, y, 0), { flat: true });
  sole(-0.003, 0.009, 0x3d2214, 1);
  sole(0, 0.003, 0x8a5732, 0.97);
  m.box(0x2e1a10, 0.052, 0.006, 0.055, 0, -0.0135, 0.09);
  const strap = (z: number, hy: number, w: number) => m.add(sweep([[-w, -0.004, z], [-w * 0.92, hy * 0.75, z], [0, hy, z - 0.004], [w * 0.92, hy * 0.75, z], [w, -0.004, z]], () => 0.0085, 6, { extra: 1, flat: 0.28 }), 0x6b3a20);
  strap(-0.075, 0.016, 0.046);
  strap(-0.035, 0.019, 0.044);
  m.add(sweep([[0.034, 0, 0.055], [0.034, 0.018, 0.08], [0.02, 0.022, 0.118], [0, 0.022, 0.126], [-0.02, 0.022, 0.118], [-0.034, 0.018, 0.08], [-0.034, 0, 0.055]], () => 0.0055, 6, { extra: 1, flat: 0.4 }), 0x6b3a20);
  m.add(new THREE.TorusGeometry(0.008, 0.0016, 4, 8).rotateY(Math.PI / 2), 0xc9a24a, M4(0.0375, 0.016, 0.078));
}

// ------------------------------------------------------------------ metal

/** Skorokhodov's tobacco tin: rounded corners, a rolled rim where the lid shuts, a red band across it and its number. */
function tin(m: Mesher): void {
  const [w, l] = [0.055, 0.0375];
  const gold = 0xc79d43;
  // Up the side, out over the lid's bead, in to the shoulder, down into the pressed panel. z first (shapes.ts `tube`).
  const ring = (y: number, d: number): [number, number, number] => [y, w - d, l - d];
  const g = tube('y', [ring(0, 0.004), ring(0.0008, 0.0022), ring(0.0145, 0.0022), ring(0.0152, 0.0004), ring(0.0168, 0), ring(0.0184, 0.0004), ring(0.0191, 0.0016), ring(0.0236, 0.0018), ring(0.0258, 0.0038), ring(0.0258, 0.0068), ring(0.0251, 0.008)], { seg: 28, sq: 7 });
  m.add(tinted(g, (x, y, z) => (y > 0.0148 && y < 0.0188 ? 0xe0c069 : mix(gold, 0x8d6a28, speck(Math.round(x * 90), Math.round(z * 90 + y * 300)) * 0.35))), null);
  const lid = flat(0.0251);
  m.add(laid([[-0.045, -0.0145], [0.045, -0.0145], [0.045, 0.0145], [-0.045, 0.0145]], 1, 1, 0.0006, lid), 0xa82420);
  for (const s of [-1, 1]) {
    m.add(laid([[-0.045, s * 0.0168 - 0.0009], [0.045, s * 0.0168 - 0.0009], [0.045, s * 0.0168 + 0.0009], [-0.045, s * 0.0168 + 0.0009]], 1, 1, 0.0006, lid), 0xefe2b8);
    // The band goes on down the two long ends.
    m.box(0xa82420, 0.0008, 0.0125, 0.027, s * 0.0529, 0.0076, 0);
    // A lozenge each side of the number.
    m.add(laidRing(s * 0.034, 0, 0, 0.0055, 4, 0.001, lid), 0xefe2b8);
  }
  m.add(layOn(lettering('NO 14', 0.0145, 0.18, 0.05), 0, 0, 0.0011, lid), 0xf3e8c4);
  // The hinge's two knuckles at the back.
  for (const x of [-0.028, 0.028]) m.add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.016, 7).rotateZ(Math.PI / 2), 0x9c7a34, M4(x, 0.0165, -0.0362));
}

/** The lid of a sardine tin, peeled off: its bead and its pressed rings, and the end that was wound back still curled. */
function lid(m: Mesher): void {
  const [a, b] = [0.087, 0.06];
  const curl = 0.052;
  const place = (x: number, y: number, z: number): P3 => {
    if (x < curl) return [x, y, z];
    // Rolled up and back over itself past `curl`.
    const r = 0.0085;
    const t = Math.min(3.9, (x - curl) / r);
    return [curl + Math.sin(t) * (r - y), r - Math.cos(t) * (r - y) + 0.0002, z];
  };
  const seg = 24;
  const rows: [number, number][] = [[0, 0.0016], [0.34, 0.0016], [0.4, 0.0026], [0.46, 0.0016], [0.68, 0.0016], [0.74, 0.0026], [0.8, 0.0016], [0.93, 0.0016], [0.96, 0.0046], [1, 0.0046], [1, 0.001]];
  const pos: number[] = [];
  const idx: number[] = [];
  const at = (r: number, y: number, k: number) => {
    const t = (k / seg) * Math.PI * 2;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const e = Math.pow(Math.abs(c), 2.6) + Math.pow(Math.abs(s), 2.6);
    const q = Math.pow(e, -1 / 2.6) * r;
    pos.push(...place(c * q * a, y, s * q * b));
  };
  for (const side of [0, 1]) {
    const o = pos.length / 3;
    const use = side ? rows.filter((_, i) => i % 2 === 0 || i === 7) : rows;
    for (const [r, y] of use) for (let k = 0; k < seg; k++) at(r, side ? Math.max(0.0004, y - 0.0007) : y, k);
    for (let i = 0; i + 1 < use.length; i++) for (let k = 0; k < seg; k++) {
      const [p, q] = [o + i * seg + k, o + i * seg + ((k + 1) % seg)];
      const [s, t] = [p + seg, q + seg];
      const up = [p, q, s, q, t, s];
      if (i === 0) up.splice(0, 3);
      if (side) idx.push(...up.reverse());
      else idx.push(...up);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  m.add(tinted(g, (x, _y, z, _nx, ny) => (ny < -0.2 ? 0xc9b98c : mix(0xe8ecee, 0xb7bfc4, speck(Math.round(x * 120), Math.round(z * 120)) * 0.6))), null);
}

/** The teeth on the cipher wheel: as many as the machine has windows. */
const TEETH = 13;

/**
 * A wheel out of S-197's cipher machine: a brass gear with thirteen teeth to count, a dished face with its ring of
 * contacts and one red mark, a hub, the iron spindle through it. It stands on its edge, the spindle along x.
 */
function wheel(m: Mesher): void {
  const y0 = 0.071;
  const half = 0.015;
  const [r0, r1] = [0.0605, 0.072];
  const rim: [number, number][] = [];
  const a = (Math.PI * 2) / TEETH;
  // A tooth points straight down, so that it stands on it.
  for (let i = 0; i < TEETH; i++) for (const [f, r] of [[-0.31, r0], [-0.17, r1], [0.17, r1], [0.31, r0]] as const) rim.push([Math.cos((i + f) * a - Math.PI / 2) * r, Math.sin((i + f) * a - Math.PI / 2) * r]);
  const brass = 0xc89b3e;
  const pos: number[] = [];
  const quad = (p: P3, q: P3, r: P3, s: P3) => pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  const n = rim.length;
  const inner = (i: number, r: number): [number, number] => {
    const t = Math.atan2(rim[i % n]![1], rim[i % n]![0]);
    return [Math.cos(t) * r, Math.sin(t) * r];
  };
  for (let i = 0; i < n; i++) {
    const [p, q] = [rim[i]!, rim[(i + 1) % n]!];
    quad([half, p[0], p[1]], [half, q[0], q[1]], [-half, q[0], q[1]], [-half, p[0], p[1]]);
    for (const s of [-1, 1]) {
      const [u, v] = [inner(i, 0.052), inner(i + 1, 0.052)];
      const [e, f] = [inner(i, 0.049), inner(i + 1, 0.049)];
      const face = (A: P3, B: P3, C: P3, D: P3) => (s > 0 ? quad(A, B, C, D) : quad(D, C, B, A));
      face([s * half, u[0], u[1]], [s * half, v[0], v[1]], [s * half, q[0], q[1]], [s * half, p[0], p[1]]);
      face([s * half * 0.6, e[0], e[1]], [s * half * 0.6, f[0], f[1]], [s * half, v[0], v[1]], [s * half, u[0], u[1]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.add(g, brass, M4(0, y0, 0), { flat: true });
  const turned = (r: number, x0: number, x1: number, hex: number, seg: number, r2 = r) => m.add(new THREE.CylinderGeometry(r2, r, x1 - x0, seg).rotateZ(-Math.PI / 2), hex, M4((x0 + x1) / 2, y0, 0));
  turned(0.0495, -half * 0.6, half * 0.6, 0xa87f2f, 18);
  turned(0.0165, -0.021, 0.021, 0xd9b45a, 12);
  turned(0.0075, -0.035, 0.035, 0x2b2d30, 8);
  for (const s of [-1, 1]) {
    for (let i = 0; i < TEETH; i++) {
      const t = i * a - Math.PI / 2;
      m.add(new THREE.ConeGeometry(0.004, 0.004, 5, 1, true).rotateZ((-s * Math.PI) / 2), i ? 0xeccf86 : 0xb0241e, M4(s * (half * 0.6 + 0.0015), y0 + Math.cos(t) * 0.038, Math.sin(t) * 0.038));
    }
  }
}

/** The week's post to Rostock: a brass canister, its knurled cap, the ring it hangs by, a strip of tape with its number. */
function film(m: Mesher): void {
  const seg = 18;
  const g = tube('x', [[-0.035, 0.017, 0.017], [-0.0335, 0.0195, 0.0195], [0.0105, 0.0195, 0.0195], [0.0112, 0.0178, 0.0178], [0.0128, 0.0178, 0.0178], [0.0135, 0.0212, 0.0212], [0.0325, 0.0212, 0.0212], [0.034, 0.0188, 0.0188], [0.034, 0.012, 0.012], [0.0325, 0.011, 0.011]], { seg });
  const p = g.getAttribute('position');
  // The cap's grip: every other side of it cut in.
  for (let i = seg * 5; i < seg * 7; i++) if (i % 2) p.setXYZ(i, p.getX(i), p.getY(i) * 0.93, p.getZ(i) * 0.93);
  g.computeVertexNormals();
  m.add(tinted(g, (x, y, z) => (x > 0.0106 && x < 0.013 ? 0x6b4f1e : mix(0xd0a34a, 0x93702c, speck(Math.round(x * 220), Math.round(z * 220 + y * 90)) * 0.35))), null);
  m.add(new THREE.CylinderGeometry(0.0199, 0.0199, 0.021, seg, 1, true).rotateZ(Math.PI / 2), 0xefe6cc, M4(-0.0135, 0, 0));
  m.add(layOn(lettering('24', 0.013, 0.19), 0, 0, 0, flat(0)), 0x9c1f1b, M4(-0.0135, 0.0202, 0));
  m.add(layOn(lettering('24', 0.013, 0.19), 0, 0, 0, flat(0)), 0x9c1f1b, M4(-0.0135, 0, 0.0202, Math.PI / 2, 0, 0));
  m.add(new THREE.TorusGeometry(0.0055, 0.0011, 5, 10).rotateX(Math.PI / 2), 0xb8903c, M4(-0.029, 0.0165, 0));
}

/**
 * (File 9) A soldier's enamel mug: cream outside and white in, a dark blue lip and handle, chipped to the iron at the
 * foot and the lip, a tide-mark of tea a finger over the tea. The bill has it by the handle.
 */
function mug(m: Mesher): void {
  const seg = 22;
  const r = 0.041;
  const cx = 0.0135;
  const chip = (a: number, k: number) => speck(Math.round(a * 5 + 40), k) > 0.86;
  // Outside: the rolled foot, the wall, the rolled lip.
  const wall = new THREE.LatheGeometry([[0, 0.0015], [r - 0.004, 0.0015], [r - 0.0015, 0.0005], [r - 0.0005, 0.004], [r - 0.0012, 0.0075], [r - 0.0008, 0.074], [r + 0.0012, 0.0785], [r + 0.0012, 0.0815], [r - 0.0006, 0.0835], [r - 0.0024, 0.0815], [r - 0.003, 0.066]].map(([x, y]) => new THREE.Vector2(x!, y!)), seg);
  m.add(
    tinted(wall, (x, y, z) => {
      const a = Math.atan2(z, x);
      const rad = Math.hypot(x, z);
      if (y < 0.006 && chip(a, 3)) return 0x2a2320;
      if (y > 0.0745 && rad > r - 0.0028) return chip(a, 9) ? 0x33291f : 0x1f3157;
      if (rad < r - 0.0024 && y > 0.01) return 0x9c7a4e; // the tide-mark
      return mix(0xe9e2cd, 0xb9a988, Math.max(0, 0.5 - y * 18) + speck(Math.round(a * 9), Math.round(y * 160)) * 0.14);
    }),
    null,
    M4(cx, 0, 0),
  );
  m.add(new THREE.CircleGeometry(r - 0.0032, seg).rotateX(-Math.PI / 2), 0x5b3315, M4(cx, 0.066, 0));
  // The handle: a strap, bowed out and riveted at both ends.
  m.add(sweep([[cx - r + 0.001, 0.068, 0], [cx - r - 0.014, 0.0665, 0], [cx - r - 0.0225, 0.055, 0], [cx - r - 0.021, 0.036, 0], [cx - r - 0.012, 0.023, 0], [cx - r + 0.001, 0.0195, 0]], () => 0.0042, 6), 0x1f3157);
}

// ------------------------------------------------------------------ all of them

/** How far ahead of the grip a carried thing's middle is (m at full size), so that the bill holds it by an edge. */
export const GRIP_AHEAD: Partial<Record<ItemKind, number>> = { mackerel: 0.11, sugar: 0.05, dispatch: 0.06, document: 0.075, minute: 0.1, pasty: 0.04, bun: 0.03, fishhead: 0.03, tin: 0.04, annex: 0.1, lid: 0.05, sandwich: 0.04, wheel: 0.05, salmon: 0.13, loaf: 0.085, glass: 0.026, knight: 0.012, cone: 0.055, binoculars: 0.07, mug: 0.05 };

// ------------------------------------------------------------------ (O-105) what the town tosses to the gull

/**
 * Food a townsperson tosses for the gull was one chip, eleven centimetres of pale potato on pale paving, and the owner
 * could not see it (before 25 December it was not drawn at all once it had landed). Tossed food lies as it would: a
 * few chips where they fell, one across two others; the heel of a loaf with the crumbs it shed; the garrison's biscuits
 * by twos. Each thing in it is its real size. In the bill it is the one thing it always was (`holdItem`).
 */
const CRUMB = [0xf6ebcd, 0xe2c896, 0xc99a55] as const;

/** Crumbs about the middle, out to `r` (m): `n` of them, none two alike, flat on what they fell on. */
function crumbs(m: Mesher, n: number, r: number, seed: number, tones: readonly number[] = CRUMB): void {
  for (let i = 0; i < n; i++) {
    const a = speck(i, seed) * Math.PI * 2;
    const d = r * (0.35 + 0.65 * Math.sqrt(speck(i, seed + 1)));
    const s = 0.0045 + speck(i, seed + 2) * 0.005;
    m.add(new THREE.SphereGeometry(s, 5, 3).scale(1, 0.55, 0.8), tones[i % tones.length]!, M4(Math.cos(a) * d, s * 0.5, Math.sin(a) * d, 0, a * 3, 0));
  }
}

/** A thing built by `make`, set down at `at`. */
function setDown(m: Mesher, make: (m: Mesher) => void, at: THREE.Matrix4): void {
  const one = new Mesher();
  make(one);
  m.add(one.build().applyMatrix4(at), null);
}

const TOSSED: Partial<Record<Kind, (m: Mesher) => void>> = {
  chip: (m) => {
    chip(m, 0.11, M4(0, 0.013, 0, 0, 0.3, 0.06), 0);
    chip(m, 0.096, M4(0.082, 0.013, 0.046, 0, -0.9, -0.05), 1);
    chip(m, 0.102, M4(-0.07, 0.013, 0.07, 0, 1.9, 0.04), 2);
    // One across two of them.
    chip(m, 0.088, M4(0.02, 0.036, 0.03, 0, 1.15, 0.2), 3);
    crumbs(m, 5, 0.13, 11, [0xf5d98c, 0xc48a30]);
  },
  crust: (m) => {
    crust(m);
    // A piece that came away as it landed.
    m.add(new THREE.SphereGeometry(0.014, 6, 4).scale(1.25, 0.6, 0.85), 0xf2e4c0, M4(0.075, 0.008, 0.045, 0, 0.7, 0));
    m.add(new THREE.SphereGeometry(0.011, 6, 4).scale(1.1, 0.55, 0.9), 0x9a6428, M4(-0.068, 0.006, 0.05, 0, 2.1, 0));
    crumbs(m, 11, 0.13, 21);
  },
  biscuit: (m) => {
    biscuit(m);
    // Its fellow, leaning on it.
    setDown(m, biscuit, M4(0.047, 0.0085, 0.022, 0, 0.8, 0.27));
    crumbs(m, 7, 0.1, 31, [0xe6c88c, 0xb9803c]);
  },
};

/**
 * How much larger than life a tossed thing is drawn `d` metres from the eye: its own size within `SEEN.near`, then
 * growing with the distance, so that to the eye it is no smaller for being further off, up to `SEEN.most` times. A
 * crust tossed from across a pavement is a few pixels at its real size; the gull's own eye would have found it.
 * Its glint keeps its size to the eye for twice as far (`SEEN.glint`): it is what is seen from the air.
 */
export const SEEN = { near: 3.5, most: 4, glint: 7 } as const;
export function seenScale(d: number, most: number = SEEN.most): number {
  return Math.min(most, Math.max(1, d / SEEN.near));
}

const BUILD: Partial<Record<Kind, (m: Mesher, held: boolean) => void>> = { chip: (m) => chip(m), pasty, bun, crust, fishhead, worm, crab, sandwich, potato, biscuit, chips, dispatch, document, dossier, annex, carbon, warrant, minute, paper, sandal, tin, lid, wheel, film, salmon, loaf, sausages, glass, knight, cone, binoculars, mug, draughtsman, ticket, paper_boat: (m) => paperBoat(m, 0.2) };
/** What hangs from the bill otherwise than it lies. */
const HANGS: ReadonlySet<Kind> = new Set<Kind>(['annex', 'carbon', 'worm', 'sausages']);

/**
 * One thing, one mesh showing; a kind that hangs has a second for the bill (`holdItem`), and so has food a townsperson
 * tossed (`tossed`: it lies scattered, and is the one thing in the bill).
 */
export function buildItem(kind: Kind, shop: PropShop, tossed = false): THREE.Object3D {
  const payoff = buildPayoffItem(kind, shop);
  if (payoff) return payoff;
  const make = BUILD[kind];
  const g = new THREE.Group();
  g.name = `item:${kind}`;
  if (!make) return g;
  const lying = tossed ? TOSSED[kind] : undefined;
  for (const held of HANGS.has(kind) || lying ? [false, true] : [false]) {
    const m = new Mesher();
    if (lying && !held) lying(m);
    else make(m, held);
    const mesh = new THREE.Mesh(m.build(), MATERIAL[kind] ?? shop.material);
    mesh.name = held ? 'held' : kind;
    mesh.receiveShadow = true;
    mesh.visible = !held;
    g.add(mesh);
  }
  return g;
}

/** Show the item as it is held, or as it lies. */
export function holdItem(o: THREE.Object3D, held: boolean): void {
  if (o.children.length < 2) return;
  for (const c of o.children) c.visible = (c.name === 'held') === held;
}

// ------------------------------------------------------------------ (O-100) File 3's tin, open on the ledge

/**
 * The tobacco tin open: its lid thrown back on the hinge, and what has come out of it so far laid on the stone beside
 * it. `out1` is the dispatches, folded small, to its left; `out2` the tide tables, to its right; `out3` the photograph
 * from the bottom, before it; `in1` and `in2` are what is still in it with one and two layers out. The frame is the
 * tin's: x along it, +z its front (the hinge is at the back), y up from what it stands on. `showOpenTin` shows as much
 * as has been looked at. Nothing on any of it can be read, and the photograph is of a boat.
 */
export function buildOpenTin(shop: PropShop): THREE.Object3D {
  const g = new THREE.Group();
  g.name = 'item:tin-open';
  const part = (name: string, material: THREE.Material, make: (m: Mesher) => void) => {
    const m = new Mesher();
    make(m);
    const mesh = new THREE.Mesh(m.build(), material);
    mesh.name = name;
    mesh.receiveShadow = true;
    g.add(mesh);
  };
  const [w, l] = [0.055, 0.0375];
  const gold = 0xc79d43;
  const inside = 0xdccb92;
  const skin = (x: number, y: number, z: number) => mix(gold, 0x8d6a28, speck(Math.round(x * 90), Math.round(z * 90 + y * 300)) * 0.35);
  part('tin', METAL, (m) => {
    const ring = (y: number, d: number): [number, number, number] => [y, w - d, l - d];
    // The body: up the side to the rolled rim, in over it and down the inside to the floor.
    const body = tube('y', [ring(0, 0.004), ring(0.0008, 0.0022), ring(0.015, 0.0022), ring(0.0158, 0.0028), ring(0.015, 0.0036), ring(0.003, 0.0038)], { seg: 28, sq: 7 });
    m.add(tinted(body, (x, y, z) => (Math.abs(x) <= w - 0.0034 && Math.abs(z) <= l - 0.0034 && y >= 0.0029 ? inside : skin(x, y, z))), null);
    // The lid, made lying on its face and stood back on the hinge: its bead, its lip and its pressed panel.
    const open = M4(0, 0.0165, -0.0372, -1.9).multiply(M4(0, -0.0165, 0.0372)).multiply(M4(0, 0.0258, 0, Math.PI));
    const lid = tube('y', [ring(0.0007, 0.008), ring(0, 0.0068), ring(0, 0.0038), ring(0.0022, 0.0018), ring(0.0067, 0.0016), ring(0.009, 0), ring(0.0105, 0.0006), ring(0.01, 0.0018), ring(0.0016, 0.003)], { seg: 28, sq: 7 });
    m.add(tinted(lid, (x, y, z) => (Math.abs(x) <= w - 0.0026 && Math.abs(z) <= l - 0.0026 && y >= 0.0015 ? inside : y > 0.0078 && y < 0.0102 && (Math.abs(x) > w - 0.001 || Math.abs(z) > l - 0.001) ? 0xe0c069 : skin(x, y, z))), null, open);
    // A flat sheet of tinplate in the bottom of each: the tubes' ends are fans, and a fan shades like an envelope's back.
    const plate = (d: number) => tube('y', [ring(0, d), ring(0.0004, d)], { seg: 28, sq: 7 });
    m.add(plate(0.0041), inside, M4(0, 0.003, 0), { flat: true });
    m.add(plate(0.0033), inside, open.clone().multiply(M4(0, 0.0016, 0)), { flat: true });
    // Its band and the two lines beside it, on the face that is now its back.
    m.add(new THREE.BoxGeometry(0.09, 0.0006, 0.029), 0xa82420, open.clone().multiply(M4(0, 0.0004, 0)));
    for (const s of [-1, 1]) m.add(new THREE.BoxGeometry(0.09, 0.0006, 0.0018), 0xefe2b8, open.clone().multiply(M4(0, 0.0004, s * 0.0168)));
    for (const x of [-0.028, 0.028]) m.add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.016, 7).rotateZ(Math.PI / 2), 0x9c7a34, M4(x, 0.0165, -0.0366));
  });
  // A leaf lying at (cx, cz), turned `turn` about the upright, and something `dx` along and `dz` down it.
  const on = (cx: number, cz: number, turn: number, dx: number, dz: number): [number, number] => [cx + dx * Math.cos(turn) + dz * Math.sin(turn), cz - dx * Math.sin(turn) + dz * Math.cos(turn)];
  const fan = (m: Mesher, n: number, cx: number, cz: number, wd: number, dp: number, colours: readonly number[]): { x: number; z: number; y: number; turn: number } => {
    let top = { x: cx, z: cz, y: 0, turn: 0 };
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      top = { x: cx + k * 0.011, z: cz + k * 0.007, y: 0.0005 + i * 0.0009, turn: k * 0.15 };
      m.box(colours[i % colours.length]!, wd, 0.0008, dp, top.x, top.y, top.z, 0, top.turn, 0);
    }
    return top;
  };
  part('out1', shop.material, (m) => {
    // Flimsies, folded to the tin: blue, buff and pink, the top one typed, with its red serial.
    const t = fan(m, 5, -0.158, 0.018, 0.092, 0.06, [0xcfdbe3, 0xe9dfc4, 0xe8cfd0, 0xe9dfc4, 0xcfdbe3]);
    for (let r = 0; r < 4; r++) {
      const [x, z] = on(t.x, t.z, t.turn, -0.006 + (r % 2) * 0.004, -0.012 + r * 0.0095);
      m.box(0x55607c, 0.058 - (r % 2) * 0.012, 0.0004, 0.0024, x, t.y + 0.0006, z, 0, t.turn, 0);
    }
    const [sx, sz] = on(t.x, t.z, t.turn, 0.026, -0.0225);
    m.box(PAL.red, 0.022, 0.0004, 0.0028, sx, t.y + 0.0006, sz, 0, t.turn, 0);
  });
  part('out2', shop.material, (m) => {
    // Tide tables: ruled in columns, a heading, and a gull in pencil at the head of the page.
    const t = fan(m, 4, 0.16, 0.018, 0.095, 0.066, [0xf1ead6, 0xe9e0c8, 0xdcd2b8, 0xf1ead6]);
    const rule = 0x6a7890;
    for (let c = 0; c < 5; c++) {
      const [x, z] = on(t.x, t.z, t.turn, -0.036 + c * 0.018, 0.006);
      m.box(rule, 0.0009, 0.0004, 0.044, x, t.y + 0.0006, z, 0, t.turn, 0);
    }
    for (let r = 0; r < 5; r++) {
      const [x, z] = on(t.x, t.z, t.turn, 0, -0.016 + r * 0.011);
      m.box(rule, 0.073, 0.0004, 0.0008, x, t.y + 0.0006, z, 0, t.turn, 0);
    }
    const [hx, hz] = on(t.x, t.z, t.turn, -0.012, -0.0245);
    m.box(0x3a3a40, 0.044, 0.0004, 0.003, hx, t.y + 0.0006, hz, 0, t.turn, 0);
    for (const s of [-1, 1]) {
      const [x, z] = on(t.x, t.z, t.turn, 0.031 + s * 0.0042, -0.0245);
      m.box(0x55555c, 0.0095, 0.0004, 0.0011, x, t.y + 0.0006, z, 0, t.turn + s * 0.45, 0);
    }
  });
  part('out3', shop.material, (m) => {
    // The photograph: a white border, sky, water, and a boat on it.
    const [cx, cz, turn] = [0.004, 0.098, 0.12];
    const put = (colour: number, wd: number, dp: number, dx: number, dz: number, y: number) => {
      const [x, z] = on(cx, cz, turn, dx, dz);
      m.box(colour, wd, 0.0004, dp, x, y, z, 0, turn, 0);
    };
    m.box(0xf3efe2, 0.088, 0.0009, 0.062, cx, 0.0005, cz, 0, turn, 0);
    put(0xb9b2a0, 0.078, 0.03, 0, -0.011, 0.0011);
    put(0x8d8672, 0.078, 0.022, 0, 0.015, 0.0011);
    put(0x3b352c, 0.024, 0.0042, -0.006, 0.0062, 0.0014);
    put(0x3b352c, 0.0011, 0.016, -0.004, -0.0035, 0.0014);
    put(0xd8d2c2, 0.008, 0.011, 0.001, -0.003, 0.0014);
  });
  part('in1', shop.material, (m) => {
    // The tide tables, still in it.
    m.box(0xf1ead6, 0.097, 0.007, 0.0625, 0, 0.0066, 0);
    for (let r = 0; r < 4; r++) m.box(0x6a7890, 0.07, 0.0004, 0.0008, 0, 0.0103, -0.016 + r * 0.011);
  });
  part('in2', shop.material, (m) => {
    // The photograph, face down in the bottom.
    m.box(0xe9e4d6, 0.088, 0.0012, 0.06, 0.002, 0.0037, 0.0005, 0, 0.05, 0);
  });
  showOpenTin(g, 0);
  return g;
}

const OPEN_TIN: Record<string, (layers: number) => boolean> = { tin: (n) => n > 0, out1: (n) => n >= 1, out2: (n) => n >= 2, out3: (n) => n >= 3, in1: (n) => n === 1, in2: (n) => n === 2 };

/** Show the open tin with `layers` of what was in it out beside it (0 hides it all). */
export function showOpenTin(o: THREE.Object3D, layers: number): void {
  o.visible = layers > 0;
  for (const c of o.children) c.visible = OPEN_TIN[c.name]?.(layers) ?? false;
}
