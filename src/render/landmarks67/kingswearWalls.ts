/**
 * Gull Britannia: (kingswear7, O-83) the old walls round the Priory's garden, the house on the sea wall and Kittery
 * Court's garden, as the plan has them (../kingswearShore.ts GARDEN_WALLS). Solid: a wall, its piers, its coping, the
 * Priory's sandstone gateway (1324862: a chamfered round arch under a ball finial in a short length of rubble) and
 * Kittery Court's brick doorway (1308826: a round arch with a keystone, stone imposts and bases). The openings are real
 * and nothing hangs in them. Mouldings and the finial are drawing only (the fine kit).
 */
import * as THREE from 'three';
import { KIT_FACE, type Kit } from '../landmarks';
import { GARDEN_BRICK, GARDEN_WALLS, GARDEN_WALL_HALF, KITTERY_DOORWAY, PRIORY_GATEWAY, type GardenWall } from '../kingswearShore';
import { STREET_WALL, STREET_WALLS } from '../layout67/kingswearStreetWalls';
import { Front } from './front';

const C = { foot: 0x7b4c3b, coping: 0x8c8378, rubble: 0x9a9284, slate: 0x857f74, sandstone: 0xb08a72, stone: 0xb9b2a3 } as const;
/** A wall is built in lengths of about this, each level, stepping where the ground rises. */
const LENGTH = 2.6;
const COPING = 0.1;

type Ground = (e: number, n: number) => number;

function wall(kit: Kit, w: GardenWall, ground: Ground): void {
  const T = GARDEN_WALL_HALF * 2;
  const hex = w.face === 'brick' ? GARDEN_BRICK : C.rubble;
  const face = w.face === 'brick' ? KIT_FACE.brick : KIT_FACE.rubble;
  const at = (e: number, n: number) => (w.foot === undefined ? ground(e, n) : w.foot);
  const low = (e: number, n: number) => (w.foot === undefined ? ground(e, n) : !w.deep ? w.foot : Math.max(w.foot - 2.4, Math.min(w.foot, ground(e, n))));
  const plain = kit.surface;
  for (let i = 1; i < w.line.length; i++) {
    const F = new Front(w.line[i - 1]!, w.line[i]!);
    const n = Math.max(1, Math.round(F.length / LENGTH));
    const l = F.length / n;
    for (let k = 0; k < n; k++) {
      const ends = [F.en(k * l, 0), F.en((k + 0.5) * l, 0), F.en((k + 1) * l, 0)];
      const g = Math.max(...ends.map((p) => at(...p)));
      const y0 = Math.min(...ends.map((p) => low(...p))) - 0.35;
      // Tops step by whole courses.
      const top = Math.round((g + w.height) / 0.15) * 0.15;
      const u = (k + 0.5) * l;
      kit.surface = face;
      F.stand(kit, u, y0, 0, l, top - y0, T, hex); // Gull Britannia: (bays) no underside: its foot is in the ground
      F.stand(kit, u, y0, 0, l, g + 0.32 - y0, T + 0.1, w.face === 'brick' ? C.foot : hex);
      kit.surface = plain;
      F.box(kit, u, top, 0, l, COPING, T + 0.12, C.coping);
    }
    // A pier at the turn and at each end.
    for (const u of i === 1 ? [0, F.length] : [F.length]) {
      const p = F.en(u, 0);
      const y0 = low(...p) - 0.35;
      const top = Math.round((at(...p) + w.height) / 0.15) * 0.15 + 0.16;
      kit.surface = face;
      F.stand(kit, u, y0, 0, 0.48, top - y0, 0.48, hex);
      kit.surface = plain;
      F.box(kit, u, top, 0, 0.58, 0.12, 0.58, C.coping);
    }
  }
  kit.surface = plain;
}

/** A length of wall `L` m long with a round-headed way through its middle, `w` wide, springing at `spring`, up to `h`. */
function arched(L: number, w: number, y0: number, spring: number, h: number, r = w / 2, depth = 0.4): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-L / 2, y0);
  s.lineTo(-r, y0);
  s.lineTo(-r, spring);
  s.absarc(0, spring, r, Math.PI, 0, true);
  s.lineTo(r, y0);
  s.lineTo(L / 2, y0);
  s.lineTo(L / 2, h);
  s.lineTo(-L / 2, h);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -depth / 2);
}

/** The dressings of an arch: jambs and voussoirs `band` m wide round the way, as one ring down to the ground. */
function surround(w: number, y0: number, spring: number, band: number, depth: number): THREE.BufferGeometry {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r - band, y0);
  s.lineTo(-r, y0);
  s.lineTo(-r, spring);
  s.absarc(0, spring, r, Math.PI, 0, true);
  s.lineTo(r, y0);
  s.lineTo(r + band, y0);
  s.lineTo(r + band, spring);
  s.absarc(0, spring, r + band, 0, Math.PI, false);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -depth / 2);
}

function prioryGateway(kit: Kit, ground: Ground): void {
  const G = PRIORY_GATEWAY;
  const F = new Front(G.a, G.b);
  const u = F.length / 2;
  const g = ground(...F.en(u, 0));
  const y0 = Math.min(ground(...G.a), ground(...G.b)) - 0.35;
  const spring = g + 1.65;
  const top = g + 2.85;
  const plain = kit.surface;
  kit.surface = KIT_FACE.rubble;
  kit.add(arched(F.length, G.opening, y0, spring, top, G.opening / 2 + 0.1, 0.46), F.m(u, 0, 0), C.rubble);
  kit.surface = plain;
  F.box(kit, u, top, 0, F.length, 0.12, 0.58, C.coping);
  // Two orders of sandstone, the inner set back: the chamfer.
  kit.add(surround(G.opening, y0, spring, 0.12, 0.34), F.m(u, 0, 0), C.sandstone);
  kit.add(surround(G.opening + 0.18, y0, spring, 0.17, 0.54), F.m(u, 0, 0), C.sandstone);
  F.box(kit, u, y0, 0, G.opening + 0.3, g + 0.04 - y0, 0.7, C.stone);
  F.box(kit.thin, u, top + 0.12, 0, 0.34, 0.16, 0.34, C.sandstone);
  kit.thin.add(new THREE.CylinderGeometry(0.07, 0.11, 0.12, 10), F.m(u, top + 0.34, 0), C.sandstone);
  kit.thin.add(new THREE.SphereGeometry(0.2, 14, 10), F.m(u, top + 0.56, 0), C.sandstone, true);
}

function kitteryDoorway(kit: Kit, ground: Ground): void {
  const G = KITTERY_DOORWAY;
  const F = new Front(G.a, G.b);
  const u = F.length / 2;
  const g = ground(...F.en(u, 0));
  const y0 = Math.min(ground(...G.a), ground(...G.b)) - 0.35;
  const spring = g + 1.85;
  const top = g + 2.75;
  const plain = kit.surface;
  kit.surface = KIT_FACE.brick;
  kit.add(arched(F.length, G.opening, y0, spring, top), F.m(u, 0, 0), GARDEN_BRICK);
  kit.surface = plain;
  F.box(kit, u, top, 0, F.length + 0.1, 0.12, 0.52, C.coping);
  F.box(kit, u, y0, 0, G.opening + 0.2, g + 0.04 - y0, 0.6, C.stone);
  const r = G.opening / 2;
  for (const s of [-1, 1]) {
    F.box(kit.thin, u + s * (r + 0.1), spring - 0.12, 0, 0.22, 0.12, 0.48, C.stone);
    F.box(kit.thin, u + s * (r + 0.1), g, 0, 0.22, 0.3, 0.48, C.stone);
  }
  F.box(kit.thin, u, spring + r - 0.02, 0, 0.18, 0.34, 0.5, C.stone);
}

/** A box from u0 to u1 of a front whose top and foot slope with it. */
function sloped(kit: Kit, F: Front, foot: readonly [number, number], top: readonly [number, number], thick: number, hex: number, over = 0, coped = false): void {
  const g = new THREE.BoxGeometry(F.length + over * 2, 1, thick);
  // (ground11) A wall under its coping has no top or underside to see: four triangles a length (three.js's box is
  // indexed a face at a time: ±x, ±y, ±z).
  if (coped) {
    const ix = [...g.getIndex()!.array];
    g.setIndex([...ix.slice(0, 12), ...ix.slice(24)]);
  }
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const end = p.getX(i) > 0 ? 1 : 0;
    p.setY(i, p.getY(i) > 0 ? top[end] : foot[end]);
  }
  kit.add(g, F.m(F.length / 2, 0, 0), hex);
}

/** The hill roads' garden walls: rubble under a rough coping, following the road's fall. */
function streetWalls(kit: Kit, ground: Ground): void {
  const plain = kit.surface;
  for (const { line } of STREET_WALLS) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      const F = new Front([a[0], a[1]], [b[0], b[1]]);
      // Down to the lowest ground beside it: on the lower side of a road it holds the road up.
      const low = (p: readonly [number, number, number]) => Math.max(p[2] - 4, Math.min(p[2], ground(p[0], p[1]), ground(p[0] + F.oe, p[1] + F.on), ground(p[0] - F.oe, p[1] - F.on))) - 0.4;
      const at = (p: readonly [number, number, number]) => p[2] + STREET_WALL.height;
      kit.surface = KIT_FACE.rubble;
      sloped(kit, F, [low(a), low(b)], [at(a), at(b)], STREET_WALL.thick, C.slate, 0.02, true);
      kit.surface = plain;
      sloped(kit, F, [at(a), at(b)], [at(a) + 0.12, at(b) + 0.12], STREET_WALL.thick + 0.08, C.coping, 0.02);
    }
  }
}

/**
 * (ground11, C-20) The road's two walls at the foot of Fore Street stop 0.64 m short of one another where the two roads
 * over them meet, and the bank showed between as a black slot: the piece between, and its coping. Drawing only.
 */
export const FORE_STREET_GAP = { a: [49.26, 60.38], b: [49.54, 60.96], foot: 5.55, top: 10.06 } as const;
function foreStreetGap(kit: Kit): void {
  const { a, b, foot, top } = FORE_STREET_GAP;
  const face = (y0: number, y1: number, hex: number, surface: number) => {
    const g = new THREE.BufferGeometry();
    const v = [[b[0], y0, -b[1]], [a[0], y0, -a[1]], [a[0], y1, -a[1]], [b[0], y1, -b[1]]] as const;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((k) => [...v[k]!]), 3));
    const plain = kit.thin.surface;
    kit.thin.surface = surface;
    kit.thin.add(g, new THREE.Matrix4(), hex);
    kit.thin.surface = plain;
  };
  face(foot, top - 0.2, 0x7a746b, KIT_FACE.block);
  face(top - 0.2, top, 0x9a958b, KIT_FACE.plain);
}

export function buildKingswearWalls(kit: Kit, ground: Ground): void {
  for (const w of GARDEN_WALLS) wall(kit, w, ground);
  streetWalls(kit, ground);
  foreStreetGap(kit);
  prioryGateway(kit, ground);
  kitteryDoorway(kit, ground);
}
