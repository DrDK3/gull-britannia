/**
 * Gull Britannia (agent things; the tenth review, B-17: "a bayan is a black brick", "the basket is one box sunk in the
 * skirt"): what the street's people hold, carry and set down, each drawn as itself, for ./crowdProps.ts, which says
 * where each goes. The frame is the holder's (x to the right, y up from the feet, facing −z, stature 1), in metres; a
 * thing whose hand is somewhere is built about that hand and moved there by its caller. `low` is the lower preset's
 * plainer form. No trade name and no maker's mark on any of it.
 */
import * as THREE from 'three';
import type { Part } from './geom';
import { mix, speck, sweep, tinted, type P3 } from './smallShapes';

type Role = Part['role'];
/** Matt things (wicker, cloth, bread), painted ones, bright metal, wet or varnished ones. */
const MATT: Role = 'load';
const PAINT: Role = 'trim';
const METAL: Role = 'chrome';
const WET: Role = 'light';

const part = (geo: THREE.BufferGeometry, colour: number, role: Role = PAINT): Part => ({ geo, role, colour });
/** A part with a colour of its own at every corner (smallShapes.ts), for mergeParts, which takes that as a tint on white. */
export function own(geo: THREE.BufferGeometry, role: Role = PAINT): Part {
  geo.setAttribute('aTint', geo.getAttribute('color'));
  return { geo, role, colour: 0xffffff };
}
const cyl = (r1: number, r0: number, h: number, seg: number, open = false) => new THREE.CylinderGeometry(r1, r0, h, seg, 1, open);
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A box `w` × `h` × `d` with its four long edges (along y) cut back by `c`: no knife edges. */
export function block(w: number, h: number, d: number, c: number): THREE.BufferGeometry {
  const [x, z] = [w / 2, d / 2];
  const s = new THREE.Shape([[x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c], [-x + c, -z]].map(([a, b]) => new THREE.Vector2(a, b)));
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0);
}
const line = (path: P3[], r: number, seg = 4, caps = false) => sweep(path, () => r, seg, { caps });

/**
 * A shopping basket of split willow about the grip of its handle (the origin): an oval body of six rounds of weave, a
 * plaited rim, a hoop from end to end, and the morning's shopping. `lean` moves the body aside under the grip (m).
 */
export function basket(k: number, low: boolean, lean = 0): Part[] {
  const [rx, rz, h, up] = [0.165, 0.12, 0.17, 0.31];
  const seg = low ? 8 : 14;
  const rows = low ? 1 : 6;
  const y0 = -up;
  const out: Part[] = [];
  // The body, a round of weave a ring, light and dark by turns.
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const at = (i: number, j: number, inner = false): P3 => {
    const t = i / rows;
    const g = (0.76 + 0.24 * t) * (inner ? 0.93 : 1) + (low || inner ? 0 : ((i * 2 + j) % 2 ? 0.012 : -0.012));
    const a = ((j % seg) / seg) * Math.PI * 2;
    return [lean + Math.cos(a) * rx * g, y0 + h * t, Math.sin(a) * rz * g];
  };
  const quad = (a: P3, b: P3, d: P3, e: P3, hex: number) => {
    c.setHex(hex, THREE.SRGBColorSpace);
    for (const p of [a, b, d, a, d, e]) {
      pos.push(...p);
      col.push(c.r, c.g, c.b);
    }
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), low ? 0xa8844e : (i + j) % 2 ? 0xb8935a : 0x8a6838);
  // Its floor, and its inside down to the shopping.
  for (let j = 0; j < seg; j++) {
    quad(at(rows, j + 1), at(rows, j), at(Math.max(0, rows - 3), j, true), at(Math.max(0, rows - 3), j + 1, true), 0x6e5230);
    quad([lean, y0, 0], at(0, j), at(0, j + 1), [lean, y0, 0], 0x7a5c34);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  out.push(own(g, MATT));
  out.push(part(new THREE.TorusGeometry(1, 0.075, low ? 3 : 5, seg).rotateX(Math.PI / 2).scale(rx, 0.13, rz).translate(lean, y0 + h, 0), 0x9a7540, MATT));
  const [l, r] = [lean - rx * 0.98, lean + rx * 0.98];
  out.push(part(line([[l, y0 + h * 0.7, 0], [l + 0.004, y0 + h + 0.05, 0], [lean * 0.5 - rx * 0.6, -0.022, 0], [0, 0, 0], [lean * 0.5 + rx * 0.6, -0.022, 0], [r - 0.004, y0 + h + 0.05, 0], [r, y0 + h * 0.7, 0]], 0.009, low ? 3 : 5), 0x9a7540, MATT));
  // The shopping: a cottage loaf, a cabbage, a parcel in paper; or potatoes, a parcel and leeks.
  const y = y0 + h - 0.02;
  const ball = (x: number, z: number, rr: number, sy: number, hex: number, hex2: number) => {
    let i = 0;
    return own(tinted(new THREE.SphereGeometry(rr, low ? 5 : 8, low ? 3 : 6).scale(1, sy, 1).translate(lean + x, y, z), () => mix(hex, hex2, speck(i++, k))), MATT);
  };
  if (k % 2) {
    out.push(ball(-0.08, 0.01, 0.062, 0.8, 0x4f7a34, 0x8fae5e));
    out.push(ball(0.02, -0.03, 0.055, 0.75, 0xa8672c, 0xc98a48));
    if (!low) out.push(ball(0.02, -0.03, 0.03, 0.8, 0xa8672c, 0xc98a48));
    if (!low) out[out.length - 1]!.geo.translate(0, 0.045, 0);
  } else {
    for (const [x, z] of [[-0.1, 0.02], [-0.06, -0.045], [-0.03, 0.035], [-0.115, -0.03]] as const) out.push(ball(x, z, 0.034, 0.8, 0xc9b184, 0xa98a58));
    if (!low) for (const s of [0, 1, 2]) out.push(own(tinted(sweep([[lean - 0.02, y - 0.02, 0.01 + s * 0.02], [lean + 0.09, y + 0.035, -0.02 + s * 0.022], [lean + 0.19, y + 0.075 - s * 0.012, -0.05 + s * 0.035]], (u) => 0.011 + u * 0.006, 4, { flat: 0.8 }), (x) => mix(0xe9ecd2, 0x3f7040, Math.min(1, Math.max(0, (x - lean) / 0.12)))), MATT));
  }
  out.push(part(block(0.1, 0.075, 0.13, 0.008).rotateY(0.3).translate(lean + 0.085, y - 0.005, 0.015), 0xd9cba8, MATT));
  if (!low) out.push(part(box(0.103, 0.077, 0.004).rotateY(0.3).translate(lean + 0.085, y - 0.005, 0.015), 0x8a6a44, MATT));
  return out;
}

/** A suitcase set down on its long edge, the origin under its middle, its length along x: fibre, corners, two locks, a handle, a label. */
export function suitcase(k: number, low: boolean): Part[] {
  const body = [0x7a5430, 0x4a3a2c, 0x7a2a22, 0x2f4150][k % 4]!;
  if (low) return [part(box(0.55, 0.38, 0.16, 0, 0.19), body), part(box(0.13, 0.03, 0.025, 0, 0.395), 0x2a2018)];
  const dark = mix(body, 0x120c08, 0.45);
  const out: Part[] = [part(block(0.55, 0.16, 0.38, 0.035).rotateX(Math.PI / 2).translate(0, 0.19, 0), body)];
  // The rim where the lid meets the body, and the corners' leather.
  out.push(part(block(0.556, 0.012, 0.386, 0.036).rotateX(Math.PI / 2).translate(0, 0.193, -0.025), dark));
  for (const x of [-1, 1]) for (const y of [-1, 1]) out.push(part(block(0.075, 0.168, 0.075, 0.025).rotateX(Math.PI / 2).translate(x * 0.241, 0.191 + y * 0.156, 0), dark));
  for (const x of [-0.15, 0.15]) out.push(part(box(0.045, 0.012, 0.05, x, 0.386, -0.025), 0xb09a5a, METAL));
  out.push(part(sweep([[-0.075, 0.38, 0], [-0.062, 0.412, 0], [0, 0.421, 0], [0.062, 0.412, 0], [0.075, 0.38, 0]], () => 0.011, 5, { flat: 0.8 }), dark));
  // The label on its string.
  out.push(part(box(0.05, 0.075, 0.003).rotateZ(0.25).translate(0.1, 0.33, -0.084), 0xe6dcb8, MATT));
  out.push(part(line([[0.07, 0.4, 0], [0.085, 0.385, -0.082], [0.092, 0.362, -0.084]], 0.002, 3), 0xd8d0b8, MATT));
  return out;
}

/** Tea in a thick white cup on its saucer, the hand on the saucer's edge: the origin is the middle of the saucer's foot. */
export function cup(low: boolean): Part[] {
  const white = 0xf2efe6;
  if (low) return [part(cyl(0.042, 0.03, 0.066, 6).translate(0, 0.045, 0), white), part(cyl(0.068, 0.04, 0.012, 7).translate(0, 0.006, 0), white)];
  const bowl = new THREE.LatheGeometry([[0.022, 0.012], [0.028, 0.02], [0.038, 0.045], [0.043, 0.078], [0.039, 0.078], [0.036, 0.064]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  return [
    part(bowl, white, WET),
    part(new THREE.CircleGeometry(0.037, 10).rotateX(-Math.PI / 2).translate(0, 0.066, 0), 0x9a5a2c, WET),
    part(new THREE.LatheGeometry([[0.03, 0], [0.036, 0.005], [0.07, 0.015], [0.07, 0.018], [0.034, 0.012], [0.0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 10), white, WET),
    // The handle, towards the body's left, and a spoon in the saucer.
    part(line([[-0.036, 0.066, 0], [-0.06, 0.062, 0], [-0.058, 0.036, 0], [-0.031, 0.031, 0]], 0.0045, 4), white, WET),
    part(box(0.007, 0.003, 0.075).rotateY(0.5).translate(0.05, 0.02, -0.005), 0xc8c8c4, METAL),
  ];
}

/** An ice cream: a wafer cone with its pattern, the ice above it with a lick out of it and a run down the side. The origin is the cone's middle. */
export function cone(k: number, low: boolean): Part[] {
  const ice = [0xf6eed2, 0xf0c2c6][k % 2]!;
  if (low) return [part(new THREE.ConeGeometry(0.036, 0.13, 6, 1).rotateX(Math.PI), 0xd6a85a, MATT), part(new THREE.SphereGeometry(0.042, 6, 4).translate(0, 0.085, 0), ice)];
  const w = new THREE.ConeGeometry(0.034, 0.13, 10, 4, true).rotateX(Math.PI).toNonIndexed();
  const col: number[] = [];
  const c = new THREE.Color();
  // The wafer's squares, a face at a time.
  for (let i = 0; i < w.getAttribute('position').count; i += 6) {
    c.setHex((i / 6 + Math.floor(i / 60)) % 2 ? 0xdcae62 : 0xb98540, THREE.SRGBColorSpace);
    for (let j = 0; j < 6; j++) col.push(c.r, c.g, c.b);
  }
  w.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const lump = new THREE.LatheGeometry([[0.031, 0.056], [0.043, 0.07], [0.044, 0.088], [0.036, 0.108], [0.02, 0.125], [0.0, 0.133]].map(([x, y]) => new THREE.Vector2(x, y)), 9);
  const p = lump.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.012 && p.getY(i) > 0.085) p.setZ(i, p.getZ(i) * 0.55);
  lump.computeVertexNormals();
  return [own(w, MATT), part(new THREE.TorusGeometry(0.034, 0.004, 4, 10).rotateX(Math.PI / 2).translate(0, 0.064, 0), 0xc4924a, MATT), part(lump, ice), part(new THREE.SphereGeometry(0.008, 5, 4).scale(1, 2, 0.7).translate(0.026, 0.045, -0.02), ice)];
}

/**
 * A sea rod in the right hand (`hand`), butt under the arm: cork grips, a reel, the taper to the tip, its rings, and
 * the line through them and down into the water with a float.
 */
export function rod(hand: P3, tip: P3, low: boolean): Part[] {
  const [a, b] = [new THREE.Vector3(...hand), new THREE.Vector3(...tip)];
  const d = b.clone().sub(a).normalize();
  const on = (m: number): P3 => a.clone().addScaledVector(d, m).toArray() as unknown as P3;
  const len = a.distanceTo(b);
  const out: Part[] = [part(sweep([on(-0.42), on(0.45), on(1.6), on(len)], (u) => 0.014 - 0.0105 * u, low ? 3 : 5, { caps: false }), 0x5a3a1e)];
  out.push(part(line([tip, [tip[0], tip[1] - 4.2, tip[2] - 0.4]], 0.004, 3), 0xd8d8d0, MATT));
  if (low) return out;
  for (const [m0, m1] of [[-0.42, -0.3], [-0.1, 0.13]] as const) out.push(part(line([on(m0), on(m1)], 0.021, 7, true), 0xc49a62, MATT));
  // The reel under the grip, its drum across, and its handle.
  const under = new THREE.Vector3(0, -1, 0).addScaledVector(d, d.y).normalize();
  const reel = a.clone().addScaledVector(d, 0.21).addScaledVector(under, 0.06);
  out.push(part(cyl(0.046, 0.046, 0.05, 10).rotateZ(Math.PI / 2).translate(reel.x, reel.y, reel.z), 0x2a2c2e, METAL));
  for (const s of [-1, 1]) out.push(part(cyl(0.052, 0.052, 0.006, 10).rotateZ(Math.PI / 2).translate(reel.x + s * 0.026, reel.y, reel.z), 0x9a9c98, METAL));
  out.push(part(box(0.012, 0.045, 0.012, reel.x - 0.036, reel.y - 0.012, reel.z), 0x3a2a1c));
  // The rings and the line from the reel along under the rod.
  for (const m of [0.8, 1.35, 1.9, 2.4, len - 0.02]) {
    const q = a.clone().addScaledVector(d, m).addScaledVector(under, 0.018);
    out.push(part(new THREE.TorusGeometry(0.013 - m * 0.002, 0.0022, 3, 6).lookAt(d).translate(q.x, q.y, q.z), 0xb0b0a8, METAL));
  }
  out.push(part(line([[reel.x, reel.y + 0.03, reel.z - 0.03], a.clone().addScaledVector(d, 1.35).addScaledVector(under, 0.022).toArray() as unknown as P3, tip], 0.0022, 3), 0xd8d8d0, MATT));
  return out;
}

/** A crab line: a wooden frame wound with cord in the two hands, the cord over the edge and down, with its lead and a bit of bacon below. */
export function crabline(low: boolean): Part[] {
  const cord = 0xd8c8a0;
  const out: Part[] = [part(line([[0, 0.98, -0.5], [0, -3.5, -0.75]], 0.005, 3), cord, MATT)];
  if (low) return out;
  for (const s of [-1, 1]) out.push(part(box(0.018, 0.018, 0.2, s * 0.05, 0.985, -0.47), 0xa87a42, MATT));
  for (const z of [-0.075, 0.065]) out.push(part(box(0.115, 0.02, 0.02, 0, 0.985, -0.47 + z), 0xa87a42, MATT));
  for (let i = 0; i < 5; i++) out.push(part(box(0.128, 0.026, 0.011, 0, 0.985, -0.51 + i * 0.018), i % 2 ? cord : 0xb9a676, MATT));
  return out;
}

/** The colours of a child's bucket. */
const BUCKETS = [0xc0392b, 0x2e6db4, 0xe0b52a, 0x3a8a4a] as const;
/** A seaside bucket of painted tin on the ground: rolled rim and foot, a band, the bail lying to one side, water in it (with a crab, one in two). */
export function bucket(k: number, low: boolean): Part[] {
  const hue = BUCKETS[k % BUCKETS.length]!;
  if (low) return [part(cyl(0.13, 0.1, 0.2, 7).translate(0, 0.1, 0), hue), part(new THREE.TorusGeometry(0.12, 0.006, 3, 6, Math.PI).translate(0, 0.2, 0), 0x888888)];
  const seg = 12;
  const out: Part[] = [part(cyl(0.128, 0.1, 0.2, seg, true).translate(0, 0.1, 0), hue), part(cyl(0.122, 0.112, 0.07, seg, true).scale(-1, 1, 1).translate(0, 0.165, 0), mix(hue, 0xffffff, 0.35))];
  // (Mirrored, its faces look inwards.)
  out[1]!.geo.computeVertexNormals();
  out.push(part(new THREE.CircleGeometry(0.115, seg).rotateX(-Math.PI / 2).translate(0, 0.14, 0), 0x3c5148, WET));
  out.push(part(new THREE.TorusGeometry(0.128, 0.006, 4, seg).rotateX(Math.PI / 2).translate(0, 0.2, 0), 0xb8bab4, METAL));
  out.push(part(new THREE.TorusGeometry(0.101, 0.005, 3, seg).rotateX(Math.PI / 2).translate(0, 0.005, 0), mix(hue, 0x101010, 0.3)));
  out.push(part(cyl(0.1215, 0.1165, 0.03, seg, true).translate(0, 0.128, 0), [0xf0ead6, 0xe0b52a, 0xc0392b, 0xf0ead6][k % 4]!));
  // The bail, fallen against the rim, with its wooden grip.
  const bail = (a: number): P3 => [Math.cos(a) * 0.131, 0.19 + Math.sin(a) * 0.045, Math.sin(a) * 0.137];
  out.push(part(line([0, 0.55, 1.1, 1.57, 2.04, 2.6, Math.PI].map(bail), 0.004, 3), 0x9a9c98, METAL));
  out.push(part(line([bail(1.2), bail(1.94)], 0.009, 5, true), 0xb98a50, MATT));
  if (k % 2) {
    out.push(part(new THREE.SphereGeometry(0.035, 7, 4).scale(1.25, 0.45, 0.9).translate(0.02, 0.143, -0.02), 0x7a4a2a, WET));
    for (const s of [-1, 1]) out.push(part(new THREE.SphereGeometry(0.013, 5, 3).scale(1.4, 0.7, 0.9).translate(0.02 + s * 0.042, 0.146, -0.052), 0x8a5a34, WET));
  }
  return out;
}

/** A child's ball in panels of two colours. */
export function ball(k: number, low: boolean): Part[] {
  const [a, b] = ([[0xd23a2a, 0xf0ead6], [0x2a62c4, 0xe6c23a], [0xf0ead6, 0xc2382c]] as const)[k % 3]!;
  const g = new THREE.SphereGeometry(0.11, low ? 8 : 12, low ? 6 : 8).toNonIndexed();
  const p = g.getAttribute('position');
  const col: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const [x, y, z] = [0, 1, 2].map((j) => (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) * (j === 0 ? 1 : 0) + (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) * (j === 1 ? 1 : 0) + (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) * (j === 2 ? 1 : 0)) as [number, number, number];
    const panel = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * (low ? 4 : 6));
    c.setHex(Math.abs(y) > 0.3 ? a : panel % 2 ? a : b, THREE.SRGBColorSpace);
    for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return [own(g.rotateZ(0.5 + k).rotateX(0.3).translate(0, 0.11, 0))];
}

/** A travel permit held out: buff card folded once and half open, its typing, the garrison's stamp. The origin is its middle. */
export function permit(low: boolean): Part[] {
  if (low) return [part(box(0.18, 0.125, 0.008), 0xe6dcb4, MATT), part(box(0.045, 0.045, 0.014, 0.05, 0.022), 0xa8322a, MATT)];
  const out: Part[] = [];
  for (const s of [-1, 1]) {
    // Two leaves from the fold, each turned back a little.
    const leaf = (g: THREE.BufferGeometry) => g.rotateY(s * 0.22);
    out.push(part(leaf(box(0.09, 0.125, 0.003, s * 0.045)), 0xe6dcb4, MATT));
    for (let i = 0; i < 5; i++) out.push(part(leaf(box([0.06, 0.066, 0.05, 0.064, 0.036][(i + (s > 0 ? 2 : 0)) % 5]!, 0.005, 0.006, s * 0.044, 0.042 - i * 0.017)), 0x4a4a52, MATT));
  }
  out.push(part(cyl(0.02, 0.02, 0.009, 8).rotateX(Math.PI / 2).rotateY(0.22).translate(0.055, -0.035, -0.012), 0xa8322a, MATT));
  return out;
}

/** The sentry's clipboard, upright about its middle, its face to +z: the board, the sheets with their rows and ticks, the sprung clip, a pencil on a string. */
export function clipboard(low: boolean): Part[] {
  const out: Part[] = [part(low ? box(0.24, 0.33, 0.012) : block(0.24, 0.012, 0.33, 0.014).rotateX(Math.PI / 2), 0x6a4a2a), part(box(0.21, 0.28, 0.004, 0, -0.012, 0.009), 0xf0ece0, MATT)];
  if (low) return [...out, part(box(0.09, 0.03, 0.02, 0, 0.15, 0.012), 0x8a8d90, METAL)];
  out.push(part(box(0.205, 0.275, 0.003).rotateZ(0.03).translate(0.004, -0.014, 0.0065), 0xd9d2bd, MATT));
  for (let i = 0; i < 9; i++) {
    out.push(part(new THREE.PlaneGeometry(0.1 + speck(i, 3) * 0.05, 0.007).translate(-0.02 + speck(i, 4) * 0.01, 0.1 - i * 0.026, 0.0118), i ? 0x55555c : 0x1c1c22, MATT));
    if (i && i < 6) out.push(part(new THREE.PlaneGeometry(0.012, 0.012).translate(0.085, 0.1 - i * 0.026, 0.0118), 0xa8322a, MATT));
  }
  out.push(part(block(0.1, 0.012, 0.03, 0.006).rotateX(Math.PI / 2).translate(0, 0.148, 0.016), 0x9a9da0, METAL));
  out.push(part(cyl(0.011, 0.011, 0.07, 7).rotateZ(Math.PI / 2).translate(0, 0.166, 0.016), 0x9a9da0, METAL));
  out.push(part(cyl(0.004, 0.004, 0.13, 5).rotateZ(0.18).translate(0.108, -0.02, 0.018), 0xc23a2a));
  out.push(part(line([[0.04, 0.16, 0.022], [0.075, 0.09, 0.028], [0.096, 0.045, 0.018]], 0.0016, 3), 0xe8e4d8, MATT));
  return out;
}

/**
 * A lookout's prismatic glasses at his eyes, about the bridge's middle: two tapered barrels in leathercloth with their
 * bright rims and dark object glasses, the prisms' stepped housings, eyecups, the bridge with its focusing wheel. The
 * straps go down to the collar from `strap`.
 */
export function fieldGlasses(low: boolean): Part[] {
  const [black, cloth] = [0x17191a, 0x232624];
  const out: Part[] = [];
  for (const s of [-1, 1]) {
    const n = low ? 5 : 9;
    out.push(part(cyl(0.021, 0.027, 0.1, n).rotateX(Math.PI / 2).translate(s * 0.052, 0, -0.045), cloth));
    out.push(part(low ? box(0.064, 0.05, 0.05, s * 0.058, 0, 0.012) : block(0.062, 0.046, 0.05, 0.014).rotateX(Math.PI / 2).translate(s * 0.056, 0, 0.01), cloth));
    out.push(part(line([[s * 0.09, -0.015, 0.03], [s * 0.1, -0.16, 0.11]], 0.005, 3), 0x4a3524));
    if (low) continue;
    out.push(part(cyl(0.0295, 0.0295, 0.014, n).rotateX(Math.PI / 2).translate(s * 0.052, 0, -0.094), black, METAL));
    out.push(part(new THREE.CircleGeometry(0.0235, n).rotateY(Math.PI).translate(s * 0.052, 0, -0.1013), 0x3a4a66, WET));
    out.push(part(cyl(0.017, 0.0145, 0.03, 8).rotateX(Math.PI / 2).translate(s * 0.036, 0, 0.044), black));
    out.push(part(box(0.034, 0.008, 0.055, s * 0.022, 0.012, -0.004), black));
  }
  out.push(part(low ? box(0.05, 0.016, 0.03) : cyl(0.0085, 0.0085, 0.075, 6).rotateX(Math.PI / 2), black));
  if (!low) out.push(part(cyl(0.013, 0.013, 0.014, 9).rotateX(Math.PI / 2).translate(0, 0, 0.026), 0x8a8c88, METAL));
  return out;
}

// ------------------------------------------------------------------ the ferries' people's (crew)

/**
 * A collector's leather bag at his left hip on a strap over the right shoulder, and at his chest the ticket machine:
 * a plain grey case with its handle and a tongue of ticket. No maker's plate. About the wearer's own middle line.
 */
export function satchel(low: boolean): Part[] {
  const [hide, dark] = [0x6b4426, 0x4a2e1a];
  const out: Part[] = [
    part(low ? box(0.09, 0.2, 0.25, -0.245, 0.86, -0.02) : block(0.09, 0.2, 0.25, 0.025).translate(-0.245, 0.86, -0.02), hide),
    part(low ? box(0.13, 0.12, 0.07, 0, 1.12, -0.205) : block(0.13, 0.12, 0.07, 0.015).translate(0, 1.12, -0.205), 0x7f8486, METAL),
    // Down the chest from the right shoulder, over it, and down the back to the bag.
    part(line([[-0.21, 0.95, -0.12], [-0.06, 1.2, -0.175], [0.09, 1.42, -0.12], [0.13, 1.47, 0], [0.08, 1.4, 0.13], [-0.08, 1.18, 0.16], [-0.215, 0.95, 0.09]], 0.014, 3), dark, MATT),
  ];
  if (low) return out;
  out.push(part(box(0.012, 0.13, 0.252, -0.294, 0.905, -0.02), dark));
  out.push(part(box(0.016, 0.03, 0.03, -0.298, 0.845, -0.02), 0xb08d3e, METAL));
  out.push(part(cyl(0.028, 0.028, 0.014, 9).rotateZ(Math.PI / 2).translate(0.073, 1.12, -0.21), 0x3a3d40, METAL));
  out.push(part(cyl(0.006, 0.006, 0.05, 5).rotateZ(Math.PI / 2).translate(0.1, 1.145, -0.21), 0x2a2c2e, METAL));
  out.push(part(box(0.05, 0.004, 0.055, -0.01, 1.15, -0.262), 0xe9ddb4, MATT));
  return out;
}

/** A greatcoat's skirts from the waist to below the knee, open a hand's breadth before, with its belt and buckle. */
export function greatcoatSkirts(low: boolean): Part[] {
  const cloth = 0x6f6b47;
  const n = low ? 8 : 16;
  const skirt = new THREE.CylinderGeometry(0.185, 0.27, 0.62, n, low ? 1 : 3, true, Math.PI + 0.16, Math.PI * 2 - 0.32);
  // (An egg, not a drum: narrower from front to back.)
  skirt.scale(1, 1, 0.8).translate(0, 0.69, 0);
  const inside = skirt.clone();
  const ix = inside.index!;
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i);
    ix.setX(i, ix.getX(i + 2));
    ix.setX(i + 2, a);
  }
  inside.computeVertexNormals();
  const out: Part[] = [part(skirt, cloth, MATT), part(inside, 0x4c4a33, MATT)];
  out.push(part(new THREE.CylinderGeometry(0.2, 0.2, 0.05, n, 1, true).scale(1, 1, 0.8).translate(0, 0.985, 0), 0x4a2e1a));
  if (low) return out;
  out.push(part(box(0.05, 0.045, 0.014, 0, 0.985, -0.163), 0xb08d3e, METAL));
  return out;
}

/** A purser's rack of tickets about its middle: a thin board with rows of coloured slips under a spring, its face to +z. */
export function ticketRack(low: boolean): Part[] {
  const out: Part[] = [part(box(0.2, 0.12, 0.012), 0x5a3a22)];
  const colours = [0xd99aa5, 0x9cbf9a, 0xe9ddb4, 0x8fb1cf];
  for (let i = 0; i < 4; i++) out.push(part(box(0.038, 0.09, 0.012, -0.072 + i * 0.048, 0.004, 0.01), colours[i]!, MATT));
  if (!low) for (let i = 0; i < 4; i++) out.push(part(box(0.04, 0.008, 0.006, -0.072 + i * 0.048, 0.02, 0.018), 0x8a8d90, METAL));
  return out;
}

/** A heaving line in its coil, hanging from the hand (its top at 0.13 m over the middle): four turns of rope and the end. */
export function ropeCoil(low: boolean): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < (low ? 2 : 4); i++) {
    const g = new THREE.TorusGeometry(0.115 + 0.006 * ((i * 2) % 3), low ? 0.022 : 0.012, low ? 3 : 5, low ? 9 : 16).scale(0.8, 1.15, 1);
    out.push(part(g.rotateY(Math.PI / 2 + (i - 1.5) * 0.13).translate((i - 1.5) * 0.02, 0, 0), i % 2 ? 0xb39b6a : 0xc2ab7a, MATT));
  }
  if (!low) out.push(part(line([[0.03, 0.12, 0], [0.05, 0, -0.03], [0.045, -0.2, -0.02], [0.05, -0.33, 0.01]], 0.01, 4), 0xb39b6a, MATT));
  return out;
}

// ------------------------------------------------------------------ the band's instruments

/**
 * The button accordion about the middle of its bellows: two ends in dark red lacquer with cream edging (0.1 m each,
 * their outer faces 0.2 m from the middle), a pierced plate and rows of buttons on each (five rows for the right hand,
 * and the basses), and seven folds of black bellows with red corners between them, which ./bandProps.ts opens as a fan.
 */
export function bayan(low: boolean): Part[] {
  const [red, cream, black] = [0x7c1a1c, 0xe8dfc6, 0x1a1718];
  const out: Part[] = [];
  // The bellows: a zigzag, light on the folds' edges.
  const folds = low ? 3 : 7;
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const ring = (i: number): P3[] => {
    const x = -0.1 + (0.2 * i) / (folds * 2);
    const [h, d] = i % 2 ? [0.171, 0.09] : [0.155, 0.075];
    return [[x, -h, -d], [x, h, -d], [x, h, d], [x, -h, d]];
  };
  for (let i = 0; i < folds * 2; i++) {
    const [a, b] = [ring(i), ring(i + 1)];
    for (let s = 0; s < 4; s++) {
      const t = (s + 1) % 4;
      for (const [p, edge] of [[a[s]!, i % 2], [a[t]!, i % 2], [b[t]!, 1 - (i % 2)], [a[s]!, i % 2], [b[t]!, 1 - (i % 2)], [b[s]!, 1 - (i % 2)]] as const) {
        pos.push(...p);
        c.setHex(edge ? 0xa8362c : 0x2a1012, THREE.SRGBColorSpace);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  out.push(own(g, MATT));
  for (const s of [-1, 1]) {
    const x = s * 0.15;
    out.push(part(low ? box(0.1, 0.36, 0.19, x) : block(0.1, 0.36, 0.19, 0.018).translate(x, 0, 0), red));
    // The cream line where each end meets the bellows.
    out.push(part(box(0.008, 0.364, 0.194, s * 0.104), cream));
    const rows = s > 0 ? 4 : 3;
    const n = s > 0 ? 9 : 8;
    const wide = s > 0 ? 0.074 : 0.056;
    const tall = s > 0 ? 0.3 : 0.24;
    out.push(part(box(wide, tall, 0.012, x + s * 0.002, 0, -0.1), low ? cream : black));
    if (low) continue;
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      // The rows are set a third of a button on, one from the next.
      const y = (i - (n - 1) / 2) * ((tall - 0.03) / n) + (r % 3) * 0.006 - 0.006;
      out.push(part(new THREE.ConeGeometry(0.0085, 0.009, 4, 1, true).rotateX(-Math.PI / 2).translate(x + s * 0.002 + (r - (rows - 1) / 2) * 0.017, y, -0.1095), (i + r) % 5 === 2 ? 0x2a2a2e : cream, WET));
    }
  }
  return out;
}

/**
 * A balalaika upright about the middle of its three-cornered body (corners at radius `r`, `deep` front to back), its
 * face to −z: the pale face with its dark corner, rosette and binding, the ribbed back, the bridge, the neck with its
 * frets, the head with its pegs, and three strings.
 */
export function balalaika(r: number, deep: number, neck: number, low: boolean): Part[] {
  const w = r * 0.15;
  const [face, back, dark] = [0xd8a65c, 0x6a3416, 0x2e1b10];
  const f = -deep * 0.5;
  const corner = (a: number, q: number): [number, number] => [Math.cos(a) * q, Math.sin(a) * q];
  // The outline: three corners a little cut, the lower side bowed.
  const outline: [number, number][] = [];
  const top = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const a = top + (i * Math.PI * 2) / 3;
    outline.push(corner(a - 0.09, r * 0.97), corner(a + 0.09, r * 0.97));
    if (!low) outline.push(corner(a + Math.PI / 3, r * (i === 1 ? 0.58 : 0.515)));
  }
  const n = outline.length;
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const tri = (a: P3, b: P3, d: P3, hex: number) => {
    c.setHex(hex, THREE.SRGBColorSpace);
    for (const p of [a, b, d]) {
      pos.push(...p);
      col.push(c.r, c.g, c.b);
    }
  };
  const rings: [number, number][] = low ? [[1, f], [0.82, deep * 0.5]] : [[1, f], [0.98, f + deep * 0.12], [0.86, deep * 0.24], [0.5, deep * 0.5]];
  const at = (k: number, i: number): P3 => [outline[i % n]![0] * rings[k]![0], outline[i % n]![1] * rings[k]![0], rings[k]![1]];
  for (let i = 0; i < n; i++) {
    tri([0, 0, f], at(0, i + 1), at(0, i), face);
    for (let k = 0; k + 1 < rings.length; k++) {
      const hex = !low && k === 0 ? 0x2a160c : i % 2 ? back : 0x7c4220;
      tri(at(k, i), at(k, i + 1), at(k + 1, i + 1), hex);
      tri(at(k, i), at(k + 1, i + 1), at(k + 1, i), hex);
    }
    tri([0, 0, rings.at(-1)![1]], at(rings.length - 1, i), at(rings.length - 1, i + 1), back);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const out: Part[] = [own(g)];
  const disc = (q: number, x: number, y: number, z: number, hex: number, seg = 8) => part(new THREE.CircleGeometry(q, seg).rotateY(Math.PI).translate(x, y, z), hex);
  out.push(disc(r * 0.125, 0, -r * 0.08, f - 0.003, 0x1c130c));
  // The dark corner above the sound hole that every such instrument has.
  const cut = new THREE.BufferGeometry();
  cut.setAttribute('position', new THREE.Float32BufferAttribute([0, r * 0.95, f - 0.0035, r * 0.27, r * 0.45, f - 0.0035, -r * 0.27, r * 0.45, f - 0.0035], 3));
  cut.computeVertexNormals();
  out.push(part(cut, 0x3a1a12));
  const z = -deep * 0.2;
  const neckFrom = r * 0.62;
  const head = r + neck;
  out.push(part(box(w, head - neckFrom, w * 0.8, 0, (head + neckFrom) / 2, low ? z : f + w * 0.1), dark));
  out.push(part(box(w * 1.7, r * 0.42, w * 0.7, 0, head + r * 0.16, (low ? z : f + w * 0.1) + w * 0.2), dark));
  if (low) {
    for (const s of [-1, 1]) out.push(part(box(w * 0.6, w * 0.45, w * 0.45, s * w * 1.1, head + r * 0.2, z + w * 0.2), 0xd8d2c0));
    return out;
  }
  out.push(disc(r * 0.17, 0, -r * 0.08, f - 0.0015, 0x7a3418, 10));
  const nz = f + w * 0.1 - w * 0.4;
  for (let i = 0; i < 6; i++) out.push(part(new THREE.PlaneGeometry(w, w * 0.12).rotateY(Math.PI).translate(0, r + neck * (0.12 + 0.78 * (1 - Math.pow(0.8, i)) * 1.35), nz - 0.0015), 0xc8b878, METAL));
  for (const [s, y] of [[-1, 0.08], [1, 0.16], [-1, 0.24], [1, 0.06], [-1, 0.32], [1, 0.27]].slice(0, 5) as [number, number][]) out.push(part(cyl(w * 0.16, w * 0.24, w * 0.75, 4).rotateZ(Math.PI / 2).translate(s * w * 1.15, head + r * (y - 0.02), f + w * 0.3), 0xd8d2c0));
  out.push(part(box(r * 0.3, w * 0.22, w * 0.3, 0, -r * 0.33, f - w * 0.12), dark));
  for (const s of [-1, 0, 1]) out.push(part(new THREE.PlaneGeometry(Math.max(0.0022, r * 0.008), head + r * 0.33 + r * 0.1).rotateY(Math.PI).translate(s * w * 0.28, (head + r * 0.1 - r * 0.33) / 2, nz - 0.004), 0xe8e4d0, METAL));
  return out;
}

/** The tambourine about its middle, its skin to −z: a bent hoop with slots, a skin stretched over it, a pair of brass jingles in each slot, a painted star. */
export function tambourine(low: boolean): Part[] {
  const seg = low ? 8 : 16;
  const across = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
  const out: Part[] = [part(across(cyl(0.13, 0.13, 0.05, seg, !low)), 0x9a6230), part(new THREE.CircleGeometry(0.129, seg).rotateY(Math.PI).translate(0, 0, -0.0265), 0xeadfc4, MATT)];
  if (low) {
    for (let i = 0; i < 6; i++) out.push(part(box(0.03, 0.03, 0.02, Math.sin((i * Math.PI) / 3 + 0.4) * 0.132, Math.cos((i * Math.PI) / 3 + 0.4) * 0.132, 0), 0xc8b560, METAL));
    return out;
  }
  out.push(part(new THREE.CircleGeometry(0.122, seg).translate(0, 0, -0.024), 0xcdbf9c, MATT));
  const inside = across(cyl(0.122, 0.122, 0.05, seg, true)).toNonIndexed();
  // Seen from within: each face turned about.
  const p = inside.getAttribute('position');
  for (let i = 0; i < p.count; i += 3) {
    const t = [p.getX(i), p.getY(i), p.getZ(i)] as const;
    p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
    p.setXYZ(i + 1, ...t);
  }
  inside.computeVertexNormals();
  out.push(part(inside, 0x7a4a22));
  out.push(part(new THREE.RingGeometry(0.106, 0.114, seg).rotateY(Math.PI).translate(0, 0, -0.0275), 0xb03a2c, MATT));
  out.push(part(new THREE.CircleGeometry(0.034, 8).rotateY(Math.PI).translate(0, 0, -0.0275), 0x2f5a8a, MATT));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.4;
    const place = (g: THREE.BufferGeometry, z: number) => across(g).translate(Math.sin(a) * 0.13, Math.cos(a) * 0.13, z);
    for (const z of [-0.006, 0.006]) out.push(part(place(cyl(0.021, 0.016, 0.004, 6, true), z), 0xd8bc58, METAL));
    out.push(part(place(new THREE.CircleGeometry(0.02, 6).rotateX(Math.PI / 2), -0.008), 0xe6cf74, METAL));
  }
  return out;
}
