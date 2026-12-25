import * as THREE from 'three';
import { KIT_FACE, type Kit } from '../landmarks';
import { addChurchPost } from './churchPosts';
import { SAVIOURS_KERB, SAVIOURS_KERB_LINE } from '../layout67/savioursApron';

/**
 * Gull Britannia: (the lead, O-11) the list's small monuments, which are landmarks by being where they are: the
 * Dartmouth war memorial cross in Royal Avenue Gardens (list entry 1449537), the lychgate south of St Thomas of
 * Canterbury at Kingswear (1324861), the horse trough west of the Pannier Market (1208308), the milepost south of the
 * Royal Dart Hotel on the lower ferry's slip (1108545) and the cross shaft east of St Saviour's vestry (1297077). Each
 * entry was read on British Listed Buildings for what the thing is; no text, plan or picture is copied, and no name or
 * inscription is drawn (the memorial's faces are plain). Places are the entries' grid references in the game's frame,
 * moved to open ground clear of the street's people; every dimension the entries do not give is an estimate
 * (docs/1967/landmarks-audit.md §15).
 *
 * Solid: the memorial's steps and pedestal, the lychgate's walls, roof, floor and steps, the trough and its bollards
 * (the main kit: a change to any of them is a bake). Drawing only: the cross itself, the wreath, the gate's timbers and
 * lancet, the milepost and the shaft (`kit.thin`), of which the cross, the milepost and the shaft are posts
 * (./churchPosts.ts, read by the collision's plan of posts).
 */

/** The war memorial: its middle, and the bearing its front faces (the path through the gardens). */
export const MEMORIAL = { at: [-341.5, 450.5] as [number, number], faces: 180, height: 5.0 };
/**
 * The lychgate: its middle on the churchyard path, the bearing the path runs on (up to the church), and the level of
 * the path's strip there (m ODN: the footpath is drawn level at 16.0 from the road to the church's door).
 */
export const LYCHGATE = { at: [61.6, 28.2] as [number, number], along: 13.5, level: 16.0, halfLength: 1.3, halfWidth: 1.75, eaves: 2.2, rise: 1.1 };
/** The horse trough: its middle, and the bearing of its long side towards its raised (north) end. */
export const TROUGH = { at: [-511.06, 396.0] as [number, number], along: 340.1 };
/** The milepost against the Royal Dart Hotel's south wall, and the bearing its face looks. */
export const MILEPOST = { at: [19.65, 45.9] as [number, number], faces: 191.4, height: 1.18 };
/** The cross shaft by St Saviour's east wall. */
export const SAVIOURS_SHAFT = { at: [-375.79, 343.0] as [number, number], height: 1.25 };
/**
 * The cross shaft a foot west of St Petrox's tower (list entry 1197564): a granite shaft of 1.4 m, its corners chamfered,
 * its top reduced, in a socket stone on a later plinth (`rise`: the two together). 1.2 m along the tower's west face
 * from its north corner, clear of the footpath (the entry gives no place along the face).
 */
export const PETROX_SHAFT = { at: [499.27, -648.19] as [number, number], height: 1.4, rise: 0.46 };

const C = {
  granite: 0x8f8d88,
  granitePale: 0x9b9891,
  graniteDark: 0x7d7b76,
  rubble: 0x6f6c66,
  ashlar: 0x9a958a,
  paving: 0x7f7b73,
  slate: 0x4a4743,
  ridge: 0x3f3d3a,
  oak: 0x4b3b2b,
  dark: 0x23262a,
  water: 0x39484a,
  wreath: 0xa3262b,
  wreathLeaf: 0x2f4a33,
};

/** A frame at (e, n): +z runs along `bearingDeg`, +x is to the left of it, y is m ODN. */
export function frameAt(e: number, n: number, bearingDeg: number): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY(Math.PI - (bearingDeg * Math.PI) / 180).setPosition(e, 0, -n);
}

/** Where a frame's (x, z) is on the map. */
export function frameToEN(at: readonly [number, number], bearingDeg: number, x: number, z: number): [number, number] {
  const b = (bearingDeg * Math.PI) / 180;
  return [at[0] - Math.cos(b) * x + Math.sin(b) * z, at[1] + Math.sin(b) * x + Math.cos(b) * z];
}

/** A box between two corners of a frame. */
function slab(kit: Kit, m: THREE.Matrix4, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hex: number): void {
  kit.add(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m, hex);
}

/**
 * The triangles of a convex outline in a frame's (z, y) carried from x0 to x1, every face wound outwards (a face wound
 * the wrong way is not drawn: tests/gull/monuments.test.ts looks at each).
 */
export function prismGeometry(outline: readonly (readonly [number, number])[], x0: number, x1: number): THREE.BufferGeometry {
  let area = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i]!;
    const b = outline[(i + 1) % outline.length]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  // Counter-clockwise in (z, y), seen with z to the right and y up.
  const P = area > 0 ? outline : [...outline].reverse();
  const lo = Math.min(x0, x1);
  const hi = Math.max(x0, x1);
  const pos: number[] = [];
  const v = (x: number, p: readonly [number, number]) => [x, p[1], p[0]];
  const tri = (a: number[], b: number[], c: number[]) => pos.push(...a, ...b, ...c);
  for (let i = 1; i + 1 < P.length; i++) {
    tri(v(lo, P[0]!), v(lo, P[i]!), v(lo, P[i + 1]!));
    tri(v(hi, P[0]!), v(hi, P[i + 1]!), v(hi, P[i]!));
  }
  for (let i = 0; i < P.length; i++) {
    const a = P[i]!;
    const b = P[(i + 1) % P.length]!;
    tri(v(lo, a), v(hi, a), v(hi, b));
    tri(v(lo, a), v(hi, b), v(lo, b));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function prism(kit: Kit, m: THREE.Matrix4, outline: readonly (readonly [number, number])[], x0: number, x1: number, hex: number): void {
  kit.add(prismGeometry(outline, x0, x1), m, hex);
}

/**
 * The war memorial cross: granite, a plain Latin cross about 5 m to its head on a slightly shouldered square pedestal,
 * on a base of two octagonal steps (the entry). Its faces are left plain: the names on it are real people's.
 */
export function buildMemorial(kit: Kit, ground: (e: number, n: number) => number): void {
  const [e, n] = MEMORIAL.at;
  const g = ground(e, n);
  const m = frameAt(e, n, MEMORIAL.faces);
  const oct = (r: number, y0: number, y1: number, hex: number) => kit.add(new THREE.CylinderGeometry(r, r, y1 - y0, 8, 1).rotateY(Math.PI / 8).translate(0, (y0 + y1) / 2, 0), m, hex);
  oct(1.75, g - 0.4, g + 0.2, C.granite);
  oct(1.3, g + 0.2, g + 0.4, C.granitePale);
  // The pedestal: a base course, the die, and the shoulder it narrows by under the cross.
  slab(kit, m, -0.56, 0.56, g + 0.4, g + 0.54, -0.56, 0.56, C.granite);
  slab(kit, m, -0.47, 0.47, g + 0.54, g + 1.86, -0.47, 0.47, C.granitePale);
  kit.add(new THREE.CylinderGeometry(0.32 * Math.SQRT2, 0.47 * Math.SQRT2, 0.16, 4, 1).rotateY(Math.PI / 4).translate(0, g + 1.94, 0), m, C.granite);
  // The cross: drawing only, with a post for its shaft (a thin upright is not a cell of the grids).
  const foot = g + 2.02;
  const head = g + MEMORIAL.height;
  const thin = kit.thin;
  slab(thin, m, -0.17, 0.17, foot, head, -0.13, 0.13, C.granitePale);
  slab(thin, m, -0.66, 0.66, head - 1.02, head - 0.7, -0.13, 0.13, C.granitePale);
  addChurchPost({ what: 'the war memorial cross', e, n, ground: foot, height: head - foot, radius: 0.19 });
  // A wreath left on the upper step against the front of the pedestal.
  const lean = new THREE.Matrix4().makeTranslation(0, g + 0.4 + 0.3, 0.47 + 0.1).multiply(new THREE.Matrix4().makeRotationX(-0.28));
  thin.add(new THREE.TorusGeometry(0.24, 0.07, 6, 14), m.clone().multiply(lean), C.wreath, true);
  thin.add(new THREE.TorusGeometry(0.31, 0.03, 5, 14), m.clone().multiply(lean), C.wreathLeaf, true);
}

/**
 * Kingswear's lychgate of about 1847: two rubble side walls with coped gables and kneelers, a slate roof whose ridge
 * runs from wall to wall across the path, its trusses on oak posts with curved braces against the inside of the walls,
 * a small lancet in the west gable (the entry). It stands on the churchyard path where the path's level strip leaves
 * the falling ground, on a stone floor with a short flight of steps down to the road's side: the strip was drawn there
 * a metre in the air, and whoever walked it stepped up a metre at once.
 */
export function buildLychgate(kit: Kit, ground: (e: number, n: number) => number): void {
  const L = LYCHGATE;
  const m = frameAt(L.at[0], L.at[1], L.along);
  const at = (x: number, z: number) => frameToEN(L.at, L.along, x, z);
  const low = (pts: [number, number][]) => Math.min(...pts.map(([x, z]) => ground(...at(x, z))));
  const P = L.level;
  const floor = P - 0.03;
  const E = P + L.eaves;
  const R = E + L.rise;
  const hl = L.halfLength;
  const inner = L.halfWidth - 0.5;
  const pitch = L.rise / hl;
  for (const side of [1, -1]) {
    const x0 = side * inner;
    const x1 = side * L.halfWidth;
    const y0 = low([[x0, -hl], [x1, -hl], [x0, hl], [x1, hl]]) - 0.6;
    // The wall and its gable in one piece.
    prism(kit, m, [[-hl, y0], [hl, y0], [hl, E], [0, R], [-hl, E]], x0, x1, C.rubble);
    // The coping up each rake, a hand proud of the wall's faces and standing over the slates, and the kneelers.
    const c0 = side * (inner - 0.05);
    const c1 = side * (L.halfWidth + 0.05);
    for (const s of [1, -1]) {
      const yl = (z: number) => R + 0.03 - pitch * Math.abs(z);
      prism(kit, m, [[s * (hl + 0.16), yl(hl + 0.16)], [0, yl(0)], [0, yl(0) + 0.17], [s * (hl + 0.16), yl(hl + 0.16) + 0.17]], c0, c1, C.ashlar);
      slab(kit, m, c0, c1, E - 0.3, E + 0.02, s * (hl - 0.12), s * (hl + 0.2), C.ashlar);
    }
  }
  // The slates, from eaves to ridge between the copings, and the ridge.
  for (const s of [1, -1]) {
    const yt = (z: number) => R + 0.06 - pitch * Math.abs(z);
    const out = hl + 0.26;
    prism(kit, m, [[s * out, yt(out) - 0.07], [0, yt(0) - 0.07], [0, yt(0)], [s * out, yt(out)]], -(L.halfWidth - 0.04), L.halfWidth - 0.04, C.slate);
  }
  slab(kit, m, -(L.halfWidth - 0.04), L.halfWidth - 0.04, R + 0.02, R + 0.13, -0.08, 0.08, C.ridge);
  // The floor between the walls, and the path carried on stone to the head of the steps and a little way on.
  const yFloor = low([[inner, -hl], [-inner, -hl], [inner, hl], [-inner, hl]]) - 0.6;
  slab(kit, m, -inner, inner, yFloor, floor, -hl, hl, C.paving);
  const half = 0.9;
  const head = -(hl + 1.6);
  slab(kit, m, -half, half, low([[half, head], [-half, head], [half, -hl]]) - 0.6, floor, head, -hl, C.rubble);
  slab(kit, m, -half, half, low([[half, hl], [half, hl + 1.0], [-half, hl + 1.0]]) - 0.6, floor, hl, hl + 1.0, C.rubble);
  // The steps down to the ground beside the road, each a third of a metre deep.
  const going = 0.32;
  let steps = 2;
  for (; steps < 9; steps++) {
    const g = ground(...at(0, head - steps * going));
    if ((floor - g) / (steps + 1) <= 0.19) break;
  }
  const foot = ground(...at(0, head - steps * going));
  const riser = (floor - foot) / (steps + 1);
  for (let k = 1; k <= steps; k++) {
    const z1 = head - (k - 1) * going;
    const z0 = z1 - going;
    slab(kit, m, -half, half, low([[half, z0], [-half, z0], [half, z1]]) - 0.6, floor - k * riser, z0, z1, C.ashlar);
  }
  // Drawing only: the oak posts against the walls, the tie beams over the two ways in, their braces, the lancet.
  const thin = kit.thin;
  for (const s of [1, -1]) {
    const z = s * (hl - 0.22);
    slab(thin, m, -inner, inner, E - 0.2, E - 0.04, z - 0.08, z + 0.08, C.oak);
    for (const side of [1, -1]) {
      const px = side * (inner - 0.07);
      slab(thin, m, px - 0.07, px + 0.07, floor, E - 0.2, z - 0.07, z + 0.07, C.oak);
      // A brace in two straight lengths, from the post up to the beam.
      const knee: [number, number][] = [[inner - 0.14, E - 1.0], [inner - 0.34, E - 0.48], [inner - 0.8, E - 0.2]];
      for (let i = 0; i + 1 < knee.length; i++) {
        const [ax, ay] = knee[i]!;
        const [bx, by] = knee[i + 1]!;
        const len = Math.hypot(bx - ax, by - ay);
        const tilt = Math.atan2(by - ay, bx - ax);
        const piece = new THREE.Matrix4().makeTranslation((side * (ax + bx)) / 2, (ay + by) / 2, z).multiply(new THREE.Matrix4().makeRotationZ(side > 0 ? tilt : Math.PI - tilt));
        thin.add(new THREE.BoxGeometry(len + 0.06, 0.1, 0.1), m.clone().multiply(piece), C.oak);
      }
    }
  }
  // The lancet in the west gable (the path runs north by east, so west is the frame's left).
  const face = L.halfWidth + 0.012;
  slab(thin, m, face - 0.02, face, E + 0.22, E + 0.6, -0.09, 0.09, C.dark);
  prism(thin, m, [[-0.09, E + 0.6], [0.09, E + 0.6], [0, E + 0.78]], face - 0.02, face, C.dark);
  slab(thin, m, face - 0.02, face + 0.03, E + 0.16, E + 0.22, -0.14, 0.14, C.ashlar);
}

/**
 * The horse trough of 1898: granite, the trough on two squared blocks with its projecting end rounded, the north end
 * rising in curves over the pipes with a small half-round basin on its outer side, and granite bollards against the
 * feet on the street side (the entry). Its lettering names a real person and is not drawn.
 */
export function buildTrough(kit: Kit, ground: (e: number, n: number) => number): void {
  const [e, n] = TROUGH.at;
  const m = frameAt(e, n, TROUGH.along);
  // The pavement's top: a hand and a half over the ground the roads were cut to.
  const b = ground(e, n) + 0.2;
  for (const [z0, z1] of [[-0.85, -0.5], [0.3, 0.65]] as const) slab(kit, m, -0.26, 0.26, b - 0.5, b + 0.32, z0, z1, C.graniteDark);
  slab(kit, m, -0.3, 0.3, b + 0.32, b + 0.8, -1.05, 0.75, C.granite);
  kit.add(new THREE.CylinderGeometry(0.3, 0.3, 0.48, 12).translate(0, b + 0.56, -1.05), m, C.granite);
  // The raised end, round-headed.
  slab(kit, m, -0.3, 0.3, b - 0.5, b + 1.0, 0.75, 1.05, C.granite);
  kit.add(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 12).rotateX(Math.PI / 2).translate(0, b + 1.0, 0.9), m, C.granite);
  // The bollards on the street side (the frame's left).
  for (const z of [-0.68, 0.48]) kit.add(new THREE.CylinderGeometry(0.1, 0.13, 0.62, 8).translate(0.47, b + 0.31, z), m, C.graniteDark);
  // Drawing only: the water, and the drinking fountain's basin.
  const thin = kit.thin;
  slab(thin, m, -0.2, 0.2, b + 0.8, b + 0.806, -1.0, 0.62, C.water);
  thin.add(new THREE.CylinderGeometry(0.15, 0.1, 0.1, 10).translate(0.36, b + 0.78, 0.9), m, C.granitePale);
}

/** The milepost of the early 19th century: a rectangular granite post (the entry), its lettering too small to draw. */
export function buildMilepost(kit: Kit, ground: (e: number, n: number) => number): void {
  const [e, n] = MILEPOST.at;
  const g = ground(e, n);
  const m = frameAt(e, n, MILEPOST.faces);
  const thin = kit.thin;
  const top = g + MILEPOST.height - 0.18;
  slab(thin, m, -0.18, 0.18, g - 0.3, top, -0.11, 0.11, C.granite);
  thin.add(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 10).rotateX(Math.PI / 2).translate(0, top, 0), m, C.granite);
  slab(thin, m, -0.13, 0.13, g + 0.3, top - 0.04, 0.11, 0.116, C.graniteDark);
  addChurchPost({ what: "Kingswear's milepost", e, n, ground: g, height: MILEPOST.height, radius: 0.17 });
}

/** The cross shaft, probably of the 15th century: one piece of granite, tapering a little, its corners chamfered (the entry). */
export function buildSavioursShaft(kit: Kit, ground: (e: number, n: number) => number): void {
  const [e, n] = SAVIOURS_SHAFT.at;
  const g = ground(e, n);
  const m = frameAt(e, n, 90);
  const thin = kit.thin;
  const h = SAVIOURS_SHAFT.height;
  slab(thin, m, -0.22, 0.22, g - 0.5, g + 0.02, -0.22, 0.22, C.graniteDark);
  thin.add(new THREE.CylinderGeometry(0.105, 0.14, h - 0.14, 8, 1).rotateY(Math.PI / 8).translate(0, g + (h - 0.14) / 2, 0), m, C.granite);
  slab(thin, m, -0.1, 0.1, g + h - 0.14, g + h, -0.1, 0.1, C.granite);
  addChurchPost({ what: "St Saviour's cross shaft", e, n, ground: g - 0.5, height: h + 0.5, radius: 0.14 });
}

/**
 * (ground11, C-11) The kerb whole round the apron at St Saviour's east end (src/render/layout67/savioursApron.ts): granite
 * flush with the paving, on a face of the church's rubble down past the lowest ground below it. Its top and its outer
 * face only, as nothing else of it is seen (30 triangles: the town's landmarks are 40 under their cap). Solid: a bake.
 */
export function buildSavioursApron(kit: Kit, ground: (e: number, n: number) => number): void {
  const quad = (q: readonly (readonly [number, number, number])[], hex: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((k) => [q[k]![0], q[k]![1], -q[k]![2]]), 3));
    kit.add(g, new THREE.Matrix4(), hex);
  };
  const plain = kit.surface;
  const last = SAVIOURS_KERB_LINE.length - 2;
  for (let i = 0; i <= last; i++) {
    const [ae, an] = SAVIOURS_KERB_LINE[i]!;
    const [be, bn] = SAVIOURS_KERB_LINE[i + 1]!;
    const run = Math.hypot(be - ae, bn - an);
    const [ue, un] = [(be - ae) / run, (bn - an) / run];
    const pieces = Math.max(1, Math.round(run / 2.8));
    // `d` m along the line and `x` m in from it, to its left, on the apron.
    const at = (d: number, x: number, y: number): [number, number, number] => [ae + ue * d - un * x, y, an + un * d + ue * x];
    const low = (d: number) => Math.min(SAVIOURS_KERB, ...[0, -0.3].map((x) => ground(at(d, x, 0)[0], at(d, x, 0)[2]))) - 0.25;
    for (let k = 0; k < pieces; k++) {
      const [d0, d1] = [(run * k) / pieces, (run * (k + 1)) / pieces];
      // The last stone of a length runs on under the corner.
      const end = d1 + (k === pieces - 1 && i < last ? 0.1 : 0);
      quad([at(d0, 0, SAVIOURS_KERB), at(end, 0, SAVIOURS_KERB), at(end, 0.3, SAVIOURS_KERB), at(d0, 0.3, SAVIOURS_KERB)], k % 2 ? C.granitePale : C.granite);
      kit.surface = KIT_FACE.rubble;
      quad([at(d0, 0, low(d0)), at(d1, 0, low(d1)), at(d1, 0, SAVIOURS_KERB), at(d0, 0, SAVIOURS_KERB)], C.granite);
      if (i === 0 && k === 0) quad([at(0, 0.3, low(0)), at(0, 0, low(0)), at(0, 0, SAVIOURS_KERB), at(0, 0.3, SAVIOURS_KERB)], C.granite);
      kit.surface = plain;
    }
  }
}

/** St Petrox's cross shaft (or the pedestal of a sundial: the entry does not decide), on its socket stone and plinth. */
export function buildPetroxShaft(kit: Kit, ground: (e: number, n: number) => number): void {
  const [e, n] = PETROX_SHAFT.at;
  const g = ground(e, n);
  // Square to the tower's west face (the church's axis is 75 degrees).
  const m = frameAt(e, n, 75);
  const thin = kit.thin;
  const { height: h, rise } = PETROX_SHAFT;
  // The plinth goes into the turf: the hillside falls a foot across it.
  slab(thin, m, -0.3, 0.3, g - 0.5, g + 0.2, -0.3, 0.3, C.graniteDark);
  slab(thin, m, -0.22, 0.22, g + 0.2, g + rise, -0.22, 0.22, C.granite);
  const top = g + rise + h;
  thin.add(new THREE.CylinderGeometry(0.1, 0.13, h - 0.16, 8, 1).rotateY(Math.PI / 8).translate(0, g + rise + (h - 0.16) / 2, 0), m, C.granitePale);
  slab(thin, m, -0.07, 0.07, top - 0.16, top, -0.07, 0.07, C.granitePale);
  addChurchPost({ what: "St Petrox's cross shaft", e, n, ground: g - 0.5, height: rise + h + 0.5, radius: 0.14 });
}
