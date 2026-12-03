import * as THREE from 'three';
import { Kit } from '../landmarks';
import { AREAS, FIELD_HEDGES, inside, LAMPS, SIDINGS, TURNTABLE, WAGONS, along, lineLength, type Pt } from './plan';

/**
 * Gull Britannia: what stood in June 1967 where today's map has something else (docs/1967/layout.md), drawn from
 * ./plan.ts. Kingswear's goods yard: the sidings on cinders, buffer stops, the turntable's pit and its bridge, a few
 * idle wagons and the yard lamps. Devon hedgebanks round the ground that was fields.
 *
 * Cost: one merged vertex-coloured mesh (one draw call, plus its shadow pass). Built once at load. At detail 'low' the
 * sleepers are left out (a darker strip on the ballast stands for them). Visual only: the gull meets what the
 * collision bake reads from this picture.
 */

export interface Layout67Input {
  /** Ground (m ODN) at (e, n), as the picture draws it. */
  ground: (e: number, n: number) => number;
  detail?: 'high' | 'low';
  /** Whether a hedgebank may stand at (e, n): not on a road or in a building (default: anywhere). */
  free?: (e: number, n: number) => boolean;
  /** Today's (1967-filtered) building footprints: hedgebanks keep 1.5 m off them. */
  buildings?: readonly (readonly Pt[])[];
}

export interface Layout67 {
  group: THREE.Group;
  stats: { triangles: number; sidingsM: number; wagons: number; hedgeM: number };
}

const C = {
  ballast: 0x6f675c,
  ballastDark: 0x4e463e,
  sleeper: 0x3e3226,
  rail: 0x6a4a36, // rusted: no train has run here for two years
  railTop: 0x7a6656,
  pit: 0x4a463f,
  pitWall: 0x8a8274,
  girder: 0x2d2d2b,
  bufferBeam: 0x6e2a1f,
  bufferPost: 0x3a3632,
  wagonGrey: 0x7f7b72,
  wagonBauxite: 0x6b3d2c,
  wagonFrame: 0x262422,
  vanRoof: 0x5d5a55,
  lampPost: 0x2b2b2b,
  lantern: 0xd8d2b8,
  bank: 0x5b5a3a,
  hedge: 0x34421f,
  hedgeLight: 0x46552a,
};

const GAUGE = 1.435;

/** A smoothed level along a line: the ground, never buried in it. */
function levels(line: readonly Pt[], ground: (e: number, n: number) => number, step: number): { s: number[]; h: number[] } {
  const len = lineLength(line);
  const s: number[] = [];
  const raw: number[] = [];
  for (let x = 0; x <= len + 1e-6; x += step) {
    const p = along(line, Math.min(x, len));
    s.push(Math.min(x, len));
    raw.push(ground(p.e, p.n));
  }
  if (s[s.length - 1]! < len) {
    const p = along(line, len);
    s.push(len);
    raw.push(ground(p.e, p.n));
  }
  const h = raw.map((_, i) => {
    let a = 0;
    let c = 0;
    for (let k = Math.max(0, i - 3); k <= Math.min(raw.length - 1, i + 3); k++) {
      a += raw[k]!;
      c++;
    }
    return Math.max(a / c, raw[i]! - 0.1);
  });
  return { s, h };
}

function levelAt(lv: { s: number[]; h: number[] }, x: number): number {
  let i = 1;
  while (i < lv.s.length - 1 && lv.s[i]! < x) i++;
  const s0 = lv.s[i - 1]!;
  const s1 = lv.s[i]!;
  const f = s1 > s0 ? Math.min(1, Math.max(0, (x - s0) / (s1 - s0))) : 0;
  return lv.h[i - 1]! * (1 - f) + lv.h[i]! * f;
}

const deg = (de: number, dn: number) => (Math.atan2(de, dn) * 180) / Math.PI;

function track(kit: Kit, line: readonly Pt[], ground: (e: number, n: number) => number, low: boolean): { lv: { s: number[]; h: number[] }; len: number } {
  const step = 2;
  const lv = levels(line, ground, step);
  const len = lineLength(line);
  for (let x = 0; x < len - 0.05; x += step) {
    const l = Math.min(step, len - x);
    const mid = along(line, x + l / 2);
    const g = levelAt(lv, x + l / 2);
    const b = deg(mid.de, mid.dn);
    // Ballast bed (its top 0.12 m above the ground), then (detail 'high') sleepers, or a darker strip for them.
    kit.box(mid.e, g - 0.3, mid.n, 3.2, 0.42, l + 0.05, b, C.ballast);
    if (low) kit.box(mid.e, g + 0.12, mid.n, 2.5, 0.03, l + 0.05, b, C.ballastDark);
    // Rails, their tops 0.32 m above the ground, rusted (no train has run here for two years).
    for (const side of [-1, 1]) {
      const off = (side * (GAUGE + 0.07)) / 2;
      const e = mid.e + mid.dn * off;
      const n = mid.n - mid.de * off;
      kit.box(e, g + 0.18, n, 0.07, 0.14, l + 0.02, b, C.rail);
    }
  }
  if (!low) {
    for (let x = 0.4; x < len; x += 0.8) {
      const p = along(line, x);
      kit.box(p.e, levelAt(lv, x) + 0.11, p.n, 2.6, 0.08, 0.24, deg(p.de, p.dn) + 90, C.sleeper);
    }
  }
  return { lv, len };
}

function bufferStop(kit: Kit, e: number, n: number, de: number, dn: number, top: number): void {
  const b = deg(de, dn);
  // Two raking struts of old rail and a timber beam at buffer height.
  for (const side of [-1, 1]) {
    const off = (side * GAUGE) / 2;
    kit.box(e + dn * off - de * 0.6, top - 0.35, n - de * off - dn * 0.6, 0.14, 1.25, 1.4, b, C.bufferPost);
  }
  kit.box(e, top + 0.75, n, 2.6, 0.32, 0.3, b, C.bufferBeam);
}

function wagon(kit: Kit, e: number, n: number, de: number, dn: number, top: number, kind: 'open' | 'van', tone: number): void {
  const b = deg(de, dn);
  const body = tone > 0.5 ? C.wagonBauxite : C.wagonGrey;
  // Underframe and four wheels (as blocks), then the body: a planked open, or a van with a curved-looking roof.
  kit.box(e, top + 0.45, n, 2.3, 0.35, 5.6, b, C.wagonFrame);
  for (const s of [-1.5, 1.5]) {
    for (const side of [-1, 1]) {
      const off = (side * GAUGE) / 2;
      kit.box(e + de * s + dn * off, top, n + dn * s - de * off, 0.12, 0.9, 0.9, b, C.wagonFrame);
    }
  }
  if (kind === 'open') {
    kit.box(e, top + 0.8, n, 2.4, 1.05, 5.8, b, body);
    kit.box(e, top + 1.3, n, 2.2, 0.6, 5.6, b, 0x2e2a26); // the empty well
  } else {
    kit.box(e, top + 0.8, n, 2.5, 2.0, 5.6, b, body);
    kit.box(e, top + 2.8, n, 2.6, 0.18, 5.7, b, C.vanRoof);
    kit.box(e, top + 2.95, n, 1.6, 0.12, 5.7, b, C.vanRoof);
  }
}

function lamp(kit: Kit, e: number, n: number, g: number): void {
  kit.box(e, g, n, 0.16, 6.8, 0.16, 0, C.lampPost);
  kit.box(e, g + 6.8, n, 0.08, 0.08, 0.9, 30, C.lampPost);
  kit.box(e, g + 6.4, n, 0.42, 0.55, 0.42, 30, C.lantern);
  kit.box(e, g + 6.95, n, 0.52, 0.12, 0.52, 30, C.lampPost);
}

function turntable(kit: Kit, ground: (e: number, n: number) => number, low: boolean): void {
  const { e, n, r } = TURNTABLE;
  const g = ground(e, n);
  const seg = low ? 16 : 32;
  const put = (geo: THREE.BufferGeometry, y: number, hex: number) => kit.add(geo, new THREE.Matrix4().makeTranslation(e, y, -n), hex);
  // The pit: a stone kerb ring, its floor 0.9 m down with the circular rail, and the bridge across it.
  put(new THREE.CylinderGeometry(r + 0.5, r + 0.5, 0.25, seg, 1, true), g + 0.05, C.pitWall);
  put(new THREE.RingGeometry(r, r + 0.5, seg).rotateX(-Math.PI / 2), g + 0.18, C.pitWall);
  put(new THREE.CylinderGeometry(r, r, 1.0, seg, 1, true).scale(-1, 1, -1), g - 0.4, C.pitWall);
  put(new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2), g - 0.88, C.pit);
  put(new THREE.RingGeometry(r - 0.45, r - 0.3, seg).rotateX(-Math.PI / 2), g - 0.85, C.rail);
  const b = 42; // the bridge lies along the turntable road (as left)
  const rad = (b * Math.PI) / 180;
  const de = Math.sin(rad);
  const dn = Math.cos(rad);
  for (const side of [-1, 1]) {
    const off = side * 1.1;
    kit.box(e + dn * off, g - 0.85, n - de * off, 0.35, 1.05, 2 * r - 0.3, b, C.girder);
  }
  kit.box(e, g + 0.12, n, 2.9, 0.08, 2 * r - 0.3, b, 0x4a3a2c);
  for (const side of [-1, 1]) {
    const off = (side * (GAUGE + 0.07)) / 2;
    kit.box(e + dn * off, g + 0.2, n - de * off, 0.07, 0.14, 2 * r - 0.3, b, C.rail);
  }
}

/**
 * Devon hedgebanks round a field area's ring: an earth bank about 1.2 m high and 2 m wide at the foot, a hedge of
 * thorn and hazel on top, in 3 m pieces following the ground; left out where a road or a building is.
 */
function hedgebanks(kit: Kit, ring: readonly Pt[], ground: (e: number, n: number) => number, free: (e: number, n: number) => boolean, low: boolean, closed = true): number {
  const step = 3;
  let laid = 0;
  for (let i = 0; i < (closed ? ring.length : ring.length - 1); i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const line: readonly Pt[] = [a, b];
    const len = lineLength(line);
    for (let x = 0; x < len - 0.5; x += step) {
      const l = Math.min(step, len - x);
      const p = along(line, x + l / 2);
      if (!free(p.e, p.n)) continue;
      const g = ground(p.e, p.n);
      const bd = deg(p.de, p.dn);
      kit.box(p.e, g - 0.4, p.n, 2.0, 1.6, l + 0.3, bd, C.bank);
      kit.box(p.e, g + 1.2, p.n, 1.3, low ? 1.2 : 1.0, l + 0.2, bd, (i + Math.floor(x / step)) % 3 ? C.hedge : C.hedgeLight);
      if (!low) kit.box(p.e, g + 2.2, p.n, 0.9, 0.35, l * 0.8, bd, C.hedgeLight);
      laid += l;
    }
  }
  return laid;
}

export function buildLayout67(input: Layout67Input): Layout67 {
  const { ground } = input;
  const low = input.detail === 'low';
  const kit = new Kit();
  const tracks = new Map<string, { lv: { s: number[]; h: number[] }; len: number; line: readonly Pt[] }>();
  let sidingsM = 0;
  for (const sd of SIDINGS) {
    const t = track(kit, sd.line, ground, low);
    tracks.set(sd.id, { ...t, line: sd.line });
    sidingsM += t.len;
    if (sd.buffer) {
      const p = along(sd.line, t.len - 1.2);
      bufferStop(kit, p.e, p.n, p.de, p.dn, levelAt(t.lv, t.len - 1.2) + 0.32);
    }
  }
  turntable(kit, ground, low);
  let wagons = 0;
  WAGONS.forEach((w, i) => {
    const t = tracks.get(w.siding);
    if (!t) return;
    const p = along(t.line, w.s);
    // On the rails (0.32 m above the ground).
    wagon(kit, p.e, p.n, p.de, p.dn, levelAt(t.lv, w.s) + 0.32, w.kind, (i * 0.37) % 1);
    wagons++;
  });
  for (const [e, n] of LAMPS) lamp(kit, e, n, ground(e, n));
  let hedgeM = 0;
  for (const a of AREAS) {
    if (a.ground !== 'field') continue;
    const xs = a.ring.map((p) => p[0]);
    const ys = a.ring.map((p) => p[1]);
    const [e0, e1, n0, n1] = [Math.min(...xs) - 30, Math.max(...xs) + 30, Math.min(...ys) - 30, Math.max(...ys) + 30];
    const near = (input.buildings ?? []).filter((r) => r.some(([e, n]) => e > e0 && e < e1 && n > n0 && n < n1));
    const inBuilding = (e: number, n: number) =>
      near.some((r) => inside(r, e, n) || inside(r, e + 1.5, n) || inside(r, e - 1.5, n) || inside(r, e, n + 1.5) || inside(r, e, n - 1.5));
    const off = (e: number, n: number) => !input.free || [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([de, dn]) => input.free!(e + de!, n + dn!));
    const free = (e: number, n: number) => off(e, n) && !inBuilding(e, n);
    hedgeM += hedgebanks(kit, a.ring, ground, free, low);
    for (const h of FIELD_HEDGES) {
      const mid = along(h, lineLength(h) / 2);
      if (inside(a.ring, mid.e, mid.n)) hedgeM += hedgebanks(kit, h, ground, free, low, false);
    }
  }
  const group = new THREE.Group();
  group.name = 'layout67';
  const mesh = kit.mesh('layout67');
  group.add(mesh);
  return { group, stats: { triangles: kit.pos.length / 9, sidingsM: Math.round(sidingsM), wagons, hedgeM: Math.round(hedgeM) } };
}
