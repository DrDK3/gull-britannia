import * as THREE from 'three';
import { KIT_FACE, Kit } from '../landmarks';
import { DRESS } from './surfaces';
import { Front, prismOf } from './front';
import type { Placed } from './signs';

/**
 * The Butterwalk, 6–12 Duke Street, Dartmouth (1635 and 1640; Grade I, Historic England 1197516 as reproduced on
 * British Listed Buildings; docs/1967/landmarks.md §1). Four merchants' houses behind one timber front: three storeys
 * and attics; the ground floor set back as a covered walk behind an arcade of granite piers with moulded capitals;
 * the first floor oversailing the walk on a carved bressummer; the second floor jettied again on carved brackets;
 * end posts carved as paired pilasters; slate-hanging on two houses, plaster on the other two; a gable to the street
 * over each house's attic; slate roofs; stone side walls and stacks. Restored in the 1950s after the 1943 bomb, so
 * in June 1967 it looked as it does now, with the museum upstairs at No. 6 since 1954.
 *
 * Drawn on the four footprints the data has for it (their street fronts run 25.5 m on a bearing of 75°, facing
 * Duke Street to the south-south-east). Storey heights, the walk's depth, the jetties, the framing pattern and the
 * colours are estimates (E); which houses are slate-hung is an assumption (A: Nos 6 and 8 taken as the eastern two).
 */

/** The street front of the row (local e, n), west end to east end, and the plot divisions along it (m from the west). */
export const BUTTERWALK = {
  a: [-394.0, 415.0] as [number, number],
  b: [-369.4, 421.7] as [number, number],
  /** A point inside each house's footprint, west to east (No. 12 to No. 6, A). */
  plots: [
    [-392.6, 422.5],
    [-386.0, 424.3],
    [-379.4, 422.5],
    [-374.9, 428.5],
  ] as [number, number][],
  base: 2.0,
  /** The walk's ceiling (the bressummer's foot), the first and second floors, the eaves (m ODN, E). */
  walkTop: 4.75,
  first: 5.2,
  second: 8.0,
  eaves: 10.8,
  /** The data's top: the ridges. */
  ridge: 15.9,
  /** The walk's depth behind the pier line (E). */
  walk: 2.6,
};

const C = {
  oak: 0x3b2a1e,
  oakLight: 0x5a4330,
  granite: 0x8f8b84,
  graniteDark: 0x76726b,
  plaster: 0xe7dcc0,
  ochre: 0xd8bf86,
  slateHung: 0x5d6268,
  slateLine: 0x3e4247,
  slate: 0x4a4743,
  rubble: 0x8a8174,
  glass: 0x1f2a33,
  // Gull Britannia: (finish12) the same glass to the eye by day, told apart by the kit: an upper room's window, a lit shop's pane.
  room: 0x1f2a34,
  shopLit: 0x1f2a32,
  walkLit: 0x2b2724,
  glassLit: 0x3a4550,
  soffit: 0x2a2520,
  paving: 0x9a958b,
  stack: 0x857c70,
  pot: 0xa45a3c,
  shop: 0x2e4b3c,
};

/** Each house's span along the front, west to east, the next one starting where the last ends. */
function walkSpans(F: Front, rings: readonly (readonly [number, number])[][]): [number, number][] {
  // Each plot's span along the front: from the projections of its footprint's front corners.
  const spans = rings.map((r) => {
    const us = r.map(([e, n]) => F.uv(e, n)).filter(([, v]) => v > -3).map(([u]) => u);
    return [Math.max(0, Math.min(...us)), Math.min(F.length, Math.max(...us))] as [number, number];
  });
  // Make the spans meet: each house runs to the next one's start.
  for (let i = 1; i < spans.length; i++) {
    const mid = (spans[i - 1]![1] + spans[i]![0]) / 2;
    spans[i - 1]![1] = mid;
    spans[i]![0] = mid;
  }
  spans[0]![0] = 0;
  spans[spans.length - 1]![1] = F.length;
  return spans;
}

/** How near the camera the Butterwalk's own shopfronts are drawn (m): from further off the plain ones do. */
const WALK_SHOPS_M = 70;

/**
 * Gull Britannia: (houses2; C-10) the four shops' fronts at the back of the walk, for the scene to hang with the houses'
 * other near things (src/render/dart.ts): drawing only, and drawn only from within WALK_SHOPS_M.
 */
export function buildWalkShops(rings: readonly (readonly [number, number])[][]): THREE.LOD {
  const F = new Front(BUTTERWALK.a, BUTTERWALK.b);
  const kit = new Kit();
  kit.named = new Map([[C.walkLit, DRESS.shop]]); // Gull Britannia: (finish12) the back of a shop with its light on
  walkSpans(F, rings).forEach(([u0, u1], i) => walkShop(kit, F, u0, u1, i));
  const mesh = kit.mesh('near-walk-shops');
  mesh.castShadow = false;
  const at = new THREE.LOD();
  at.name = 'near-things';
  const [e, n] = F.en(F.length / 2, -BUTTERWALK.walk);
  at.position.set(e, BUTTERWALK.base, -n);
  mesh.position.copy(at.position).negate();
  at.addLevel(mesh, 0);
  at.addLevel(new THREE.Object3D(), WALK_SHOPS_M);
  return at;
}

/**
 * Gull Britannia: (houses2) the four shops' paint, joinery and what they sell, from the west (No. 12, No. 10, No. 8,
 * No. 6). The directory has a chemist at No. 12 and a wool shop at No. 8 (docs/1967/trades.md; the lead: the wool was
 * next door at No. 6 until the record was read); the other two, and every colour, are no source's (A).
 */
const WALK_SHOPS: readonly { paint: number; trim: number; goods: 'books' | 'tins' | 'china' | 'wool'; board: number }[] = [
  { paint: 0x27402f, trim: 0xd9cfae, goods: 'tins', board: 0xb9a27a },
  { paint: 0x5a2329, trim: 0xe4dcc4, goods: 'books', board: 0x6f5a40 },
  { paint: 0x22324a, trim: 0xe9e4d4, goods: 'wool', board: 0xd8d2c2 },
  { paint: 0x4a3a26, trim: 0xcbb98f, goods: 'china', board: 0xcfc4a8 },
];

/**
 * Gull Britannia: (finish12, D386) after dark: which of the four shops have left a light in the window (from the west: the
 * chemist and No. 6), and the two lanterns under the walk's ceiling, between piers (metres along the front; `ground` is over the pavement as drawn there, 2.57 to 2.6 m). All guessed:
 * no record says how the walk was lit. The upper rooms' lit windows are the kit's own chance (about two in five).
 */
export const WALK_LIT: readonly number[] = [0, 3];
export const WALK_LAMPS: readonly number[] = [6.55, 18.95];
export function walkLamps(): { e: number; n: number; y: number; ground: number; back: { e: number; n: number; turn: number } }[] {
  const F = new Front(BUTTERWALK.a, BUTTERWALK.b);
  return WALK_LAMPS.map((u) => {
    const [e, n] = F.en(u, -BUTTERWALK.walk / 2);
    const [be, bn] = F.en(u, -BUTTERWALK.walk + 0.42);
    return { e, n, y: BUTTERWALK.walkTop - 0.62, ground: BUTTERWALK.base + 0.6, back: { e: be, n: bn, turn: Math.atan2(F.oe, -F.on) } };
  });
}

/** Gull Britannia: (the lead) a shop's joinery paint and the cream of its fascia's field, for the word hung on it (fabric/tradeFronts.ts). */
export function walkShopPaint(plot: number): { paint: number; trim: number } {
  const { paint, trim } = WALK_SHOPS[plot % WALK_SHOPS.length]!;
  return { paint, trim };
}

/**
 * Gull Britannia: (houses2; C-10) a shop's own front at the back of the walk, over the plain one that is baked: a panelled
 * stall board, a shallow window with its floor, shelves and goods, its glazing bars and top lights, a glazed door with its
 * step and letter plate, pilasters, and a fascia under the jetty with its moulding (no lettering: whose shop is not known).
 * Drawing only, 0.26 m deep at the most, inside a walk 2.6 m deep.
 */
function walkShop(thin: Kit, F: Front, u0: number, u1: number, i: number): void {
  const S = WALK_SHOPS[i % WALK_SHOPS.length]!;
  const y = BUTTERWALK.base + 0.05;
  const v = -BUTTERWALK.walk + 0.1;
  const w = u1 - u0;
  const door = (u0 + u1) / 2 + w * 0.33;
  const a = u0 + 0.22;
  const b = door - 0.72;
  const mid = (a + b) / 2;
  // A box against the back wall, drawn by the faces that can be seen: its front, and its (s)ides, (t)op and (u)nderside if asked.
  const box = (u: number, y0: number, v0: number, ww: number, h: number, d: number, hex: number, faces = '') => {
    const [x, z] = [ww / 2, d];
    const q: number[][] = [[-x, 0, z, x, 0, z, x, h, z, -x, h, z]];
    if (faces.includes('s')) q.push([x, 0, z, x, 0, 0, x, h, 0, x, h, z], [-x, 0, 0, -x, 0, z, -x, h, z, -x, h, 0]);
    if (faces.includes('t')) q.push([-x, h, z, x, h, z, x, h, 0, -x, h, 0]);
    if (faces.includes('u')) q.push([-x, 0, 0, x, 0, 0, x, 0, z, -x, 0, z]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((c) => [0, 1, 2, 0, 2, 3].flatMap((k) => c.slice(k * 3, k * 3 + 3))), 3));
    thin.add(g, F.m(u, y0, v0), hex);
  };
  // The back of the window, dim, and its floor in paper; the stall board under it in three panels.
  box(mid, y + 0.5, v, b - a, 1.75, 0.01, WALK_LIT.includes(i) ? C.walkLit : 0x2b2723);
  box(mid, y, v, b - a, 0.55, 0.22, S.paint, 't');
  for (let k = 0; k < 3; k++) box(a + ((b - a) * (k + 0.5)) / 3, y + 0.12, v + 0.22, (b - a) / 3 - 0.2, 0.3, 0.015, S.trim);
  box(mid, y + 0.55, v, b - a, 0.02, 0.2, S.board, 't');
  // The goods: two shelves and the floor, each with its row, no two spaced alike.
  let q = 1967 + i * 71;
  const r = () => ((q = (q * 16807) % 2147483647) % 1000) / 1000;
  const TONE = {
    books: [0x5b2f2a, 0x33463d, 0x3a4458, 0x8c7446, 0x4b3a2e, 0x8d8369, 0x6b5d4a],
    tins: [0x8a4236, 0xa88c50, 0x4a6a5c, 0xcfc8b4, 0x50647c, 0x9a7048, 0x77806a],
    china: [0xd8d5ca, 0xaebcc4, 0x5f7890, 0xc4b795, 0xcfcdc4, 0x8c9c8c],
    wool: [0x8a5058, 0x5c7a70, 0xb39d68, 0x6a6d88, 0xc9c0ae, 0x7d5a44],
  }[S.goods];
  for (let s = 0; s < 3; s++) {
    const y0 = y + 0.57 + s * 0.44;
    if (s) box(mid, y0 - 0.02, v + 0.01, b - a - 0.04, 0.02, 0.13, 0x6f5a40, 't');
    let u = a + 0.12 + 0.1 * r();
    while (u < b - 0.16) {
      const hex = TONE[Math.floor(r() * TONE.length)]!;
      if (S.goods === 'books') {
        const n = 0.16 + 0.22 * r();
        box(u + n / 2, y0, v + 0.03, n, 0.2 + 0.07 * r(), 0.1, hex, 't');
        u += n + (r() < 0.3 ? 0.14 : 0.012);
      } else if (S.goods === 'china') {
        const n = 0.12 + 0.1 * r();
        const plate = r() < 0.45;
        thin.add(plate ? new THREE.CircleGeometry(n * 0.8, 10).rotateX(-0.15).translate(0, n * 0.8, 0) : new THREE.CylinderGeometry(n * 0.42, n * 0.3, n * 1.2, 6, 1, true).translate(0, n * 0.6, 0), F.m(u + n / 2, y0, v + 0.09), hex);
        u += n * (plate ? 1.6 : 0.9) + 0.09;
      } else {
        const n = S.goods === 'tins' ? 0.1 : 0.17;
        const up = s === 0 && r() < 0.5 ? 3 : 1 + Math.floor(2 * r());
        for (let k = 0; k < up; k++) box(u + n / 2, y0 + k * n * 1.15, v + 0.04, n, n * 1.08, 0.1, k % 2 && S.goods === 'wool' ? S.board : hex, k === up - 1 ? 't' : '');
        u += n + 0.03 + 0.05 * r();
      }
    }
  }
  // The joinery before it: cill, bars, transom with its top lights, the head.
  box(mid, y + 0.5, v + 0.16, b - a + 0.1, 0.07, 0.1, S.paint, 't');
  const lights = Math.max(2, Math.round((b - a) / 1.15));
  for (let k = 0; k <= lights; k++) box(a + ((b - a) * k) / lights, y + 0.55, v + 0.17, k % lights ? 0.05 : 0.09, 1.7, 0.06, S.paint, 's');
  box(mid, y + 1.86, v + 0.17, b - a, 0.05, 0.06, S.paint, 'u');
  for (let k = 0; k < lights * 3; k++) if (k % 3) box(a + ((b - a) * k) / (lights * 3), y + 1.9, v + 0.18, 0.025, 0.32, 0.03, S.paint);
  // The door: its frame, stiles, a tall light with a net half way up, a kicking plate, a letter plate and a knob, a step.
  box(door, y, v, 1.12, 2.24, 0.03, S.paint);
  box(door, y + 0.06, v + 0.03, 0.9, 2.02, 0.03, S.trim);
  box(door, y + 0.78, v + 0.06, 0.62, 1.14, 0.006, 0x26303a);
  box(door, y + 0.78, v + 0.066, 0.62, 0.5, 0.004, 0xb9b6aa);
  box(door, y + 0.14, v + 0.06, 0.7, 0.4, 0.01, S.paint);
  box(door, y + 0.64, v + 0.06, 0.24, 0.05, 0.015, 0xa8843c);
  box(door - 0.37, y + 1.0, v + 0.06, 0.05, 0.05, 0.05, 0xa8843c);
  box(door, y - 0.02, v, 1.15, 0.07, 0.3, 0x8f8b84, 'ts');
  // The pilasters, the fascia between them under the ceiling, its cornice.
  for (const u of [u0 + 0.1, door - 0.64, u1 - 0.1]) {
    box(u, y, v, 0.17, 2.3, 0.24, S.paint, 's');
    box(u, y, v + 0.01, 0.22, 0.24, 0.26, S.paint, 'st');
    box(u, y + 1.0, v + 0.24, 0.09, 1.05, 0.012, S.trim);
  }
  box((u0 + u1) / 2, y + 2.22, v, w - 0.04, 0.4, 0.22, S.paint, 'u');
  box((u0 + u1) / 2, y + 2.3, v + 0.22, w - 0.4, 0.24, 0.008, S.trim);
  box((u0 + u1) / 2, y + 2.6, v, w - 0.04, 0.07, 0.27, S.trim, 'u');
}

/**
 * Builds the row into `kit`. `rings` are the four footprints (counter-clockwise), west to east; `signs` receives the
 * museum's board.
 */
export function buildButterwalk(kit: Kit, rings: readonly (readonly [number, number])[][], signs: Placed[]): void {
  const B = BUTTERWALK;
  const F = new Front(B.a, B.b);
  // Gull Britannia: (houses2) its side walls and stacks in rubble (its list entry's "stone rubble"), by colour; its slates by the kit's own rule.
  const wasNamed = kit.named;
  kit.named = new Map([[C.rubble, KIT_FACE.rubble], [C.stack, KIT_FACE.rubble], [C.room, DRESS.glass], [C.shopLit, DRESS.shop]]); // (finish12) and its glass
  const spans = walkSpans(F, rings);

  // The body of each house: stone walls from the first floor up to the eaves, on its own footprint; the ground floor
  // behind the walk.
  rings.forEach((r) => {
    kit.add(prismOf(r, B.first, B.eaves), new THREE.Matrix4(), C.rubble);
    // Behind the walk: the footprint cut back from the pier line by the walk's depth.
    const cut = r.map(([e, n]) => {
      const [u, v] = F.uv(e, n);
      return F.en(u, Math.min(v, -B.walk));
    });
    kit.add(prismOf(cut, B.base, B.first), new THREE.Matrix4(), C.rubble);
  });

  // The walk: paving, the ceiling (the first floor's underside), the shopfronts at its back.
  F.box(kit, F.length / 2, B.base - 0.2, -B.walk / 2, F.length, 0.25, B.walk, C.paving);
  F.box(kit, F.length / 2, B.walkTop, -B.walk / 2, F.length, B.first - B.walkTop, B.walk, C.soffit);
  spans.forEach(([u0, u1], i) => {
    const w = u1 - u0;
    const mid = (u0 + u1) / 2;
    // Mid-20th-century shopfronts: a fascia, big panes, a door to one side.
    F.box(kit, mid, B.base, -B.walk + 0.02, w - 0.3, 0.55, 0.12, C.shop);
    F.box(kit, mid - w * 0.12, B.base + 0.55, -B.walk + 0.03, w * 0.6, 1.6, 0.06, WALK_LIT.includes(i) ? C.shopLit : C.glass);
    F.box(kit, mid + w * 0.33, B.base, -B.walk + 0.03, 0.95, 2.2, 0.06, i === 3 ? 0x3c2b20 : C.glassLit);
    F.box(kit, mid, B.base + 2.25, -B.walk + 0.02, w - 0.3, 0.45, 0.14, C.shop);
  });

  // The arcade: granite piers on bases, with moulded capitals, along the pier line (eleven, as now).
  const piers = 11;
  for (let k = 0; k < piers; k++) {
    const u = 0.35 + ((F.length - 0.7) * k) / (piers - 1);
    F.box(kit, u, B.base, -0.28, 0.72, 0.35, 0.72, C.graniteDark);
    F.box(kit, u, B.base + 0.35, -0.28, 0.5, B.walkTop - B.base - 0.65, 0.5, C.granite);
    F.box(kit, u, B.walkTop - 0.3, -0.28, 0.66, 0.14, 0.66, C.granite);
    F.box(kit, u, B.walkTop - 0.16, -0.28, 0.78, 0.16, 0.78, C.graniteDark);
  }
  // The carved bressummer over the piers, and its moulding.
  F.box(kit, F.length / 2, B.walkTop, 0, F.length + 0.2, B.first - B.walkTop, 0.36, C.oak);
  F.box(kit, F.length / 2, B.walkTop + 0.14, 0.18, F.length + 0.2, 0.12, 0.06, C.oakLight);

  // The first floor: framed, over the walk, its face 0.15 m beyond the pier line.
  const v1 = 0.15;
  // The second floor, jettied on brackets.
  const v2 = 0.55;
  const v3 = 0.75;
  spans.forEach(([u0, u1], i) => {
    const w = u1 - u0;
    const mid = (u0 + u1) / 2;
    const slateHung = i >= 2;
    const fill = i === 0 ? C.ochre : C.plaster;
    // Gull Britannia: (finish12) a course's line on the slate-hanging, without its back, which is in the wall: it pays for the lanterns.
    const course = (y: number, v: number, ww: number) => {
      const g = new THREE.BoxGeometry(ww, 0.025, 0.02).translate(0, 0.0125, 0);
      g.setIndex([...g.index!.array].slice(0, 30));
      kit.add(g, F.m(mid, y, v), C.slateLine);
    };
    // First floor: infill, a long mullioned and transomed window across most of the bay, posts and rails.
    F.box(kit, mid, B.first, v1 - 0.1, w, B.second - B.first, 0.2, fill);
    const winW = w * 0.72;
    F.box(kit, mid, B.first + 0.75, v1 + 0.01, winW, 1.45, 0.05, C.room);
    for (let k = 0; k <= Math.round(winW / 0.45); k++) F.box(kit, mid - winW / 2 + (winW * k) / Math.round(winW / 0.45), B.first + 0.75, v1 + 0.04, 0.07, 1.45, 0.05, C.oak);
    F.box(kit, mid, B.first + 1.55, v1 + 0.04, winW, 0.07, 0.05, C.oak);
    F.box(kit, mid, B.first + 0.68, v1 + 0.03, winW + 0.3, 0.12, 0.1, C.oak);
    F.box(kit, mid, B.first + 2.2, v1 + 0.03, winW + 0.3, 0.12, 0.1, C.oak);
    for (const f of [-0.5, 0.5]) F.box(kit, mid + f * (w - 0.2), B.first, v1 + 0.03, 0.22, B.second - B.first, 0.12, C.oak);
    // Short posts and a cross brace in the panels either side of the window.
    for (const s of [-1, 1]) {
      const pu = mid + s * (winW / 2 + (w - winW) / 4);
      F.box(kit, pu, B.first + 0.1, v1 + 0.03, 0.1, 0.55, 0.08, C.oak);
      F.box(kit, pu, B.first + 2.32, v1 + 0.03, 0.1, 0.45, 0.08, C.oak);
    }
    // The carved brackets under the second-floor jetty, and the jetty's bressummer.
    const brackets = Math.max(2, Math.round(w / 1.1));
    for (let k = 0; k <= brackets; k++) {
      const u = u0 + 0.15 + ((w - 0.3) * k) / brackets;
      F.box(kit, u, B.second - 0.55, v1 + 0.1, 0.16, 0.55, 0.3, C.oakLight, new THREE.Euler(0.55, 0, 0));
      F.box(kit, u, B.second - 0.2, v1 + 0.25, 0.18, 0.2, 0.35, C.oak);
    }
    F.box(kit, mid, B.second - 0.08, (v1 + v2) / 2 + 0.1, w + 0.02, 0.3, v2 - v1 + 0.2, C.oak);

    // Second floor: slate-hung (Nos 6 and 8, A) or plastered between timbers (Nos 10 and 12).
    const h2 = B.eaves - B.second;
    F.box(kit, mid, B.second + 0.22, v2 - 0.15, w, h2 - 0.22, 0.3, slateHung ? C.slateHung : fill);
    if (slateHung) for (let y = B.second + 0.4; y < B.eaves - 0.1; y += 0.22) course(y, v2 + 0.005, w);
    else {
      for (let k = 0; k <= 4; k++) F.box(kit, u0 + 0.12 + ((w - 0.24) * k) / 4, B.second + 0.22, v2 + 0.02, 0.14, h2 - 0.22, 0.06, C.oak);
      F.box(kit, mid, B.second + h2 * 0.5, v2 + 0.02, w, 0.12, 0.06, C.oak);
    }
    // A long window of three lights, a frame round it.
    const w2 = w * 0.6;
    F.box(kit, mid, B.second + 0.75, v2 + 0.02, w2 + 0.24, 1.35, 0.06, slateHung ? 0xe8e4da : C.oak);
    F.box(kit, mid, B.second + 0.85, v2 + 0.05, w2, 1.15, 0.05, C.room);
    for (const f of [-1 / 6, 1 / 6]) F.box(kit, mid + f * w2, B.second + 0.85, v2 + 0.08, 0.06, 1.15, 0.04, slateHung ? 0xe8e4da : C.oak);

    // The attic: a gable to the street over each house, its roof running back over the footprint.
    const rise = Math.min(B.ridge - B.eaves, w * 0.85);
    const back = rings[i]!.reduce((m, [e, n]) => Math.min(m, F.uv(e, n)[1]), 0);
    F.gable(kit, mid, B.eaves, back, v3, w - 0.05, rise, slateHung ? C.slateHung : fill);
    if (slateHung) for (let y = B.eaves + 0.25; y < B.eaves + rise - 0.3; y += 0.22) {
      const ww = (w - 0.05) * (1 - (y - B.eaves) / rise);
      course(y, v3 + 0.003, ww);
    }
    F.roof(kit, mid, B.eaves, back - 0.2, v3 + 0.35, w - 0.05, rise, C.slate, 0.25);
    // The gable's window and its bargeboards (a dark carved board up each slope) and a finial.
    F.box(kit, mid, B.eaves + 0.5, v3 + 0.02, Math.min(1.6, w * 0.3), 1.0, 0.05, C.room);
    F.box(kit, mid, B.eaves + 0.45, v3 + 0.04, Math.min(1.8, w * 0.33), 0.1, 0.06, C.oak);
    const slope = Math.hypot(w / 2, rise);
    const ang = Math.atan2(rise, w / 2);
    for (const s of [-1, 1]) F.box(kit, mid + (s * w) / 4, B.eaves + rise / 2 - 0.12, v3 + 0.32, slope, 0.24, 0.07, C.oak, new THREE.Euler(0, 0, -s * ang));
    F.box(kit, mid, B.eaves + rise - 0.1, v3 + 0.34, 0.12, 0.8, 0.12, C.oak);
  });
  // The end posts, carved as paired pilasters on pedestals, at both ends of the timber front.
  for (const u of [0.12, F.length - 0.12]) {
    for (const du of [-0.09, 0.09]) F.box(kit, u + du, B.first, v1 + 0.08, 0.12, B.second - B.first, 0.16, C.oakLight);
    F.box(kit, u, B.first, v1 + 0.08, 0.36, 0.45, 0.22, C.oak);
    F.box(kit, u, B.second - 0.3, v1 + 0.08, 0.4, 0.22, 0.24, C.oak);
  }
  // Stone stacks with rendered brick shafts on the party walls, set back from the front (E).
  for (let i = 1; i < spans.length; i++) {
    const u = spans[i]![0];
    F.box(kit, u, B.ridge - 2.2, -5.5, 0.9, 3.4, 1.3, C.stack);
    for (const du of [-0.22, 0.22]) F.box(kit, u + du, B.ridge + 1.2, -5.5, 0.24, 0.45, 0.24, C.pot);
  }

  // The museum's board in the walk at No. 6 (the eastern house, A), hung under the first floor.
  const [m0, m1] = spans[3]!;
  // Gull Britannia: (signs) between two piers: from the walk its end was behind a capital.
  const pitch = (F.length - 0.7) / (piers - 1);
  const mu = 0.35 + (Math.floor(((m0 + m1) / 2 - 0.35) / pitch) + 0.5) * pitch;
  signs.push({
    spec: { lines: [{ text: 'DARTMOUTH MUSEUM', size: 1, font: 'serif' }], fg: '#efe7cf', bg: '#26352b', edge: true, w: Math.min(2.4, pitch - 0.72), h: 0.4 },
    m: F.m(mu, B.walkTop - 0.3, 0.2),
    twoSided: true,
  });
  kit.named = wasNamed;
}
