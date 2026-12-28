import * as THREE from 'three';
import { Bits } from './close'; // Gull Britannia: (fronts)
import { closeDoor, frameOf } from './trim'; // Gull Britannia: (fronts)
import { KIT_FACE, longAxisDeg, type Kit } from '../landmarks';
import { hipRoofGeometry } from '../station';
import { TrackProfile, platformLevel, trackGround } from '../railway';
import { buildPlatformDetail } from './kingswearPlatform'; // Gull Britannia (station67)
import { Railway, pathPoint, type RailPath, type RailwayFeatures } from '../../sim/env/railway';
import { buildM5Prop } from '../../gull/view/m5props';
import { Front, ccw, prismOf } from './front';
import { STYLE, type Placed } from './signs';
import { BOOKING_OFFICE, openings } from './bookingOffice'; // Gull Britannia (signs)
import { FORMATION_ODN, WALL, retainingWall } from '../layout67/kingswearFormation'; // Gull Britannia (kingswear3)
import { LAMPS } from '../layout67/plan'; // Gull Britannia: (goods)
import { ALOFT, LAMP_GLASS, buildFootbridge, buildGoodsShed, buildSignalBox, buildSignals, platformBarrow, platformLamp, platformSeat, POSTS, waterCrane } from './kingswearYard';

/**
 * Kingswear station as a working British Railways terminus in June 1967 (docs/1967/landmarks.md §9).
 *
 * - The booking office (Historic England 1308783, as on British Listed Buildings): a single storey of painted
 *   horizontal timber boarding on a rendered plinth, a hipped roof of corrugated asbestos, and a flat-roofed wooden
 *   entrance canopy with a moulded cornice and a zigzag fascia, on the road side. Light stone boarding with brown
 *   trim (A: the Western Region's colours of the 1960s).
 * - The train shed and the platform canopy are `src/render/railway.ts`'s; the data's flat "roof" footprint over them is
 *   left out (it would fill the shed).
 * - Two running-in boards on the platform, KINGSWEAR in cream on chocolate (A: colours).
 * - The signal box (1894, a new frame in 1960, closed 20 October 1968, so manned in 1967): a GWR-style hipped box,
 *   brick below and a glazed operating floor above, with its nameboard. Gull Britannia (kingswear): now where the
 *   25-inch sheet of about 1904 marks it, between the running lines opposite the turntable (./kingswearYard.ts), with
 *   the footbridge, the signals and the platform's furniture.
 * - At the platform, the Paignton shuttle: a three-car Class 116 unit in plain green with small yellow panels, the
 *   model made for File 5 (src/gull/view/m5props.ts) reused, standing with its leading cab at the buffers.
 */

const C = {
  plinth: 0xb8ad9a,
  boards: 0xd9ccaa,
  boardLine: 0xa89c80,
  trim: 0x4a2a1c,
  asbestos: 0x8d8c86,
  glass: 0x26313b,
  canopy: 0xe7dcc0,
  brick: 0x8e4a38,
  boxBoards: 0xd4c7a4,
  boxRoof: 0x4a4743,
  post: 0x2a2a2a,
  // Gull Britannia (station67): the cornice (the boards' paler stone), the doors' leaves and their panels.
  cornice: 0xe3d8bc,
  door: 0x4a2a1c,
  panel: 0x3a2116,
};

/** (ground10) The strip between Fore Street's pavement and its parapet: this far under the wall's line (m), and its colour. */
const VERGE = 0.12;
const VERGE_HEX = 0x8a867e;

/** Gull Britannia (kingswear2): the bus stop's pole on Fore Street's north-west kerb, east of the booking office (A). */
export const BUS_STOP: readonly [number, number] = [50.2, 72.4];

export interface KingswearOut {
  /** The unit at the platform (its own meshes: the File 5 model). */
  train?: THREE.Group;
}

/** The point on a path nearest (e, n): its distance along and off. */
function nearest(p: RailPath, e: number, n: number, maxS = 400): { s: number; d: number } {
  let best = { s: 0, d: Infinity };
  for (let s = 0; s < Math.min(p.length, maxS); s += 1) {
    const q = pathPoint(p, s);
    const d = Math.hypot(q.e - e, q.n - n);
    if (d < best.d) best = { s, d };
  }
  return best;
}

function inRing(e: number, n: number, ring: readonly (readonly [number, number])[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > n !== yj > n && e < ((xj - xi) * (n - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The booking office on its footprint, standing on `ground` (m ODN), its road front facing about 150°. `platformTop`
 * (m ODN), where known, is the level its platform side's doors open on. Walls, roof, stacks and the canopy's roof are
 * solid; joinery, boards, cornice and signs are drawing only (`kit.thin`).
 */
export function buildBookingOffice(kit: Kit, ringIn: readonly (readonly [number, number])[], ground: number, top: number, signs: Placed[], platformTop?: number): { front?: Front; platform?: Front; doors: { e: number; n: number; y: number; side: 'road' | 'platform' }[] } {
  const B = BOOKING_OFFICE;
  const thin = kit.thin;
  const ring = ccw(ringIn);
  const plinth = ground + B.plinth;
  const eaves = ground + B.eaves;
  const doors: { e: number; n: number; y: number; side: 'road' | 'platform' }[] = [];
  kit.add(prismOf(ring, ground - 0.3, plinth), new THREE.Matrix4(), C.plinth);
  kit.add(prismOf(ring, plinth, eaves), new THREE.Matrix4(), C.boards);
  // Which wall is the road front (facing about 150°) and which the platform side (about 330°): the longest of each.
  const walls = ring.map((p, i) => new Front(p, ring[(i + 1) % ring.length]!)).filter((F) => F.length >= 0.5);
  const facing = (F: Front, deg: number) => Math.abs((((Math.atan2(F.oe, F.on) * 180) / Math.PI - deg + 540) % 360) - 180);
  const longest = (deg: number) => walls.filter((F) => facing(F, deg) < 50).sort((a, b) => b.length - a.length)[0];
  const road = longest(150);
  const plat = longest(330);
  /** A flat face proud of a wall (two triangles where a box is twelve): the glass, bars, panels and board lines. */
  const plate = (F: Front, u: number, y: number, v: number, w: number, h: number, hex: number) => {
    if (w > 0 && h > 0) thin.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), F.m(u, y, v), hex);
  };
  /** A tall two-light casement: plain architrave, an apron under the sill, glazing bars; its sill `sill` m up. */
  const casement = (F: Front, u: number, sill: number) => {
    const W = B.window;
    const y0 = sill;
    F.box(thin, u, y0 - 0.06, 0.02, W.w + 0.24, W.h + 0.18, 0.05, C.trim);
    plate(F, u, y0, 0.06, W.w, W.h, C.glass);
    // Two lights: the frame round each and the bars across them (three panes a light).
    for (const x of [-W.w / 2 + 0.03, 0, W.w / 2 - 0.03]) plate(F, u + x, y0, 0.08, x === 0 ? 0.07 : 0.05, W.h, 0xeee6d2);
    for (const f of [0, 1 / 3, 2 / 3, 1]) plate(F, u, y0 + W.h * f - (f === 1 ? 0.05 : 0), 0.081, W.w, 0.05, 0xeee6d2);
    // The sill and the apron.
    F.box(thin, u, y0 - 0.1, 0.06, W.w + 0.34, 0.08, 0.12, C.trim);
    F.box(thin, u, y0 - 0.62, 0.03, W.w + 0.1, 0.5, 0.04, C.trim);
    plate(F, u, y0 - 0.56, 0.065, W.w - 0.1, 0.38, C.boards);
    // Gull Britannia: (fronts) near: the architrave's reveal, the two lights' frames and bars, the apron's panel.
    new Bits().frame(u - W.w / 2, u + W.w / 2, y0, y0 + W.h, 0.12, 0.02, 0.14).box(u - W.w / 2 - 0.17, u + W.w / 2 + 0.17, y0 - 0.1, y0 - 0.02, 0.02, 0.19, true).frame(u - W.w / 2 + 0.05, u + W.w / 2 - 0.05, y0 - 0.56, y0 - 0.18, 0.05, 0.06, 0.09, true).add(thin.close, frameOf(F), C.trim);
    const near = new Bits();
    for (const s of [-1, 1]) {
      const [a, c] = s < 0 ? [u - W.w / 2, u - 0.02] : [u + 0.02, u + W.w / 2];
      near.frame(a + 0.05, c - 0.05, y0 + 0.06, y0 + W.h - 0.05, 0.05, 0.06, 0.11, true).bars(a + 0.05, c - 0.05, y0 + 0.06, y0 + W.h - 0.05, 1, 3, 0.03, 0.06, 0.095);
    }
    near.add(thin.close, frameOf(F), 0xeee6d2);
  };
  /** A door: two leaves, panelled below and glazed above, under a rectangular fanlight, in the window's architrave. */
  const door = (F: Front, u: number, foot: number, side: 'road' | 'platform') => {
    const D = B.door;
    F.box(thin, u, foot, 0.02, D.w + 0.24, D.h + D.fan + 0.18, 0.05, C.trim);
    F.box(kit, u, foot, -0.05, D.w, D.h, 0.12, C.door);
    for (const x of [-D.w / 4, D.w / 4]) {
      plate(F, u + x, foot + 1.15, 0.085, D.w / 2 - 0.16, D.h - 1.35, C.glass);
      plate(F, u + x, foot + 0.2, 0.085, D.w / 2 - 0.2, 0.75, C.panel);
    }
    F.box(thin, u, foot, 0.08, 0.04, D.h, 0.02, C.trim);
    for (const s of [-1, 1]) closeDoor(thin.close, F, u + (s * D.w) / 4, foot, D.w / 2 - 0.02, D.h, C.door, { v: 0.085, cols: 1, rows: [[0.07, 0.42]], hinge: s === -1 ? 1 : -1 }); // Gull Britannia: (fronts) near
    new Bits().frame(u - D.w / 2, u + D.w / 2, foot, foot + D.h + D.fan, 0.12, 0.02, 0.15).add(thin.close, frameOf(F), C.trim);
    F.box(thin, u, foot + D.h, 0.04, D.w, 0.08, 0.05, C.trim);
    plate(F, u, foot + D.h + 0.08, 0.06, D.w - 0.1, D.fan - 0.12, C.glass);
    for (const x of [-D.w / 6, D.w / 6]) plate(F, u + x, foot + D.h + 0.08, 0.075, 0.04, D.fan - 0.12, 0xeee6d2);
    // A step to the road.
    if (side === 'road') F.box(kit, u, Math.min(foot, ground) - 0.3, 0.35, D.w + 0.3, foot - Math.min(foot, ground) + 0.3, 0.6, 0x9a958b);
    const [e, n] = F.en(u, 0.6);
    doors.push({ e, n, y: foot, side });
  };
  for (const F of walls) {
    // Board lines (horizontal boarding), corner posts, and the moulded cornice under the projecting eaves.
    for (let y = plinth + 0.22; y < eaves - 0.3; y += 0.22) plate(F, F.length / 2, y, 0.02, F.length, 0.03, C.boardLine);
    for (const u of [0.06, F.length - 0.06]) F.box(thin, u, plinth, 0.02, 0.14, eaves - plinth, 0.06, C.trim);
    F.box(thin, F.length / 2, plinth - 0.06, 0.01, F.length + 0.04, 0.08, 0.06, C.trim);
    F.box(thin, F.length / 2, eaves - 0.32, 0.01, F.length + 0.04, 0.22, 0.05, C.trim);
    F.box(thin, F.length / 2, eaves - 0.12, 0.02, F.length + 0.3, 0.12, 0.22, C.cornice);
    F.box(thin, F.length / 2, eaves - 0.02, 0.04, F.length + 0.7, 0.08, B.over - 0.02, C.cornice);
    if (F === road) {
      for (const o of openings(B.front, F.length)) {
        if (o.kind === 'd') door(F, o.u, ground + 0.15, 'road');
        else casement(F, o.u, ground + B.window.sill);
      }
    } else if (F === plat) {
      // On the platform's level, where it is known: the booking hall's floor is a step over it (A).
      const foot = platformTop ?? ground + 0.15;
      for (const o of openings(B.platform, F.length)) {
        if (o.kind === 'd') door(F, o.u, foot, 'platform');
        else casement(F, o.u, Math.max(ground + B.window.sill, foot + 0.9));
      }
    } else if (F.length > 3.5) {
      // The ends: one casement each, or two on a long one.
      const n = F.length > 6 ? 2 : 1;
      for (let k = 0; k < n; k++) casement(F, (F.length * (k + 0.5)) / n, Math.max(ground + B.window.sill, (platformTop ?? ground) + 0.9));
    }
  }
  // The hipped roof over the footprint's rectangle on its long axis.
  const brg = longAxisDeg(ring);
  const t = (brg * Math.PI) / 180;
  const ce = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const cn = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  const along = ring.map(([e, n]) => (e - ce) * Math.sin(t) + (n - cn) * Math.cos(t));
  const across = ring.map(([e, n]) => (e - ce) * Math.cos(t) - (n - cn) * Math.sin(t));
  const L = Math.max(...along) - Math.min(...along);
  const W = Math.max(...across) - Math.min(...across);
  const mA = (Math.max(...along) + Math.min(...along)) / 2;
  const mX = (Math.max(...across) + Math.min(...across)) / 2;
  const rc: [number, number] = [ce + mA * Math.sin(t) + mX * Math.cos(t), cn + mA * Math.cos(t) - mX * Math.sin(t)];
  const rise = Math.max(1.6, Math.min(top - eaves, W * 0.45));
  const frame = new THREE.Matrix4().compose(new THREE.Vector3(rc[0], eaves, -rc[1]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -t), new THREE.Vector3(1, 1, 1));
  kit.add(hipRoofGeometry(L + 2 * B.over, W + 2 * B.over, rise), frame, C.asbestos);
  // The "rendered chimney stacks" on the ridge (1308783, V): two, on the ridge's length (their places and size E), each
  // with a cap and two pots.
  const ridgeHalf = Math.max(0, (L - W) / 2);
  for (const u of [-0.55, 0.55]) {
    const stack = new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(0, 0, u * ridgeHalf));
    kit.add(new THREE.BoxGeometry(0.75, rise + 1.25, 0.55).translate(0, (rise + 1.25) / 2, 0), stack, 0xcfc6b4);
    thin.add(new THREE.BoxGeometry(0.9, 0.12, 0.7).translate(0, rise + 1.31, 0), stack, 0x9b9384);
    for (const x of [-0.18, 0.18]) thin.add(new THREE.CylinderGeometry(0.09, 0.11, 0.38, 6).translate(x, rise + 1.56, 0), stack, 0x9a5a3e);
  }
  // Corrugations: shallow ribs down the long slopes, every 0.5 m (E), drawing only.
  for (let k = -Math.floor((L - W) / 2 / 0.5); k <= Math.floor((L - W) / 2 / 0.5); k++) {
    for (const s of [-1, 1]) {
      const slope = Math.hypot((W + 2 * B.over) / 2, rise);
      const g = new THREE.BoxGeometry(slope, 0.04, 0.05).translate(slope / 2, 0.02, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(rise, (W + 2 * B.over) / 2)));
      g.applyMatrix4(new THREE.Matrix4().makeScale(-s, 1, 1)).translate(s * ((W + 2 * B.over) / 2), 0.01, k * 0.5);
      thin.add(g, frame, 0x7d7c77);
    }
  }
  // The entrance canopy on the road front, over the two doors: flat-roofed, a moulded cornice, a zigzag fascia and a
  // boarded soffit (1308783: V), on brackets.
  if (road) {
    const R = road;
    const ds = openings(B.front, R.length).filter((o) => o.kind === 'd');
    const u0 = ds[0]!.u - 1.4;
    const u1 = ds[ds.length - 1]!.u + 1.4;
    const cw = u1 - u0;
    const mid = (u0 + u1) / 2;
    const depth = 2.2;
    const y = eaves - 0.55;
    R.box(kit, mid, y, depth / 2, cw, 0.18, depth, C.canopy);
    R.box(thin, mid, y + 0.18, depth - 0.06, cw + 0.1, 0.16, 0.16, C.trim);
    R.box(thin, mid, y - 0.12, depth - 0.02, cw, 0.12, 0.05, C.canopy);
    // The boarded soffit: boards across, under the roof.
    for (let u = u0 + 0.1; u < u1; u += 0.3) R.box(thin, u, y - 0.02, depth / 2, 0.02, 0.02, depth - 0.1, C.boardLine);
    // The zigzag: a row of small triangles hanging from the fascia.
    const teeth = Math.round(cw / 0.3);
    const tooth = new THREE.Shape([new THREE.Vector2(-0.15, 0), new THREE.Vector2(0.15, 0), new THREE.Vector2(0, -0.22)]);
    const tg = new THREE.ShapeGeometry(tooth);
    for (let k = 0; k < teeth; k++) {
      const u = u0 + (k + 0.5) * (cw / teeth);
      thin.add(tg.clone(), R.m(u, y - 0.12, depth + 0.005), C.canopy);
    }
    for (const s of [-1, 1]) R.box(thin, mid + s * (cw / 2 - 0.3), y - 0.7, 0.3, 0.1, 0.7, 0.1, C.trim, new THREE.Euler(-0.8, 0, 0));
    signs.push({
      spec: { ...STYLE.br, lines: [{ text: 'BRITISH RAILWAYS', size: 0.8 }, { text: 'KINGSWEAR STATION', size: 1 }], w: Math.min(cw - 1, 5.2), h: 0.62 },
      // Standing on the canopy's flat roof at its front edge, on a dark backing board.
      m: R.m(mid, y + 0.34 + 0.36, depth - 0.12),
    });
    R.box(thin, mid, y + 0.34, depth - 0.135, Math.min(cw - 1, 5.2) + 0.1, 0.72, 0.02, C.trim);
    // The garrison's board beside it, screwed to the boarding between the first two windows: the station's name in
    // Russian over the English (a Russian line never smaller than the English under it).
    const ws = openings(B.front, R.length).filter((o) => o.kind === 'w');
    const ub = (ws[0]!.u + ws[1]!.u) / 2;
    R.box(thin, ub, ground + 1.55, 0.02, 0.86, 0.66, 0.03, 0x7a1a14);
    signs.push({ spec: { fg: '#7a1a14', bg: '#efe6cf', edge: true, lines: [{ text: 'СТАНЦИЯ', size: 1 }, { text: 'КИНГСУИР', size: 1 }, { text: 'KINGSWEAR', size: 0.8, font: 'serif' }], w: 0.8, h: 0.6 }, m: R.m(ub, ground + 1.88, 0.045) });
  }
  return { front: road, platform: plat, doors };
}

/**
 * Kingswear's island platform as the picture lays it out (ends: the street's people on it, src/render/population.ts,
 * stand by the same frame as its seats and lamps): the platform road (the main line from the buffers), its rail top,
 * the platform's outline, and at s m from the buffers the point on the road, its heading, the unit vector to the
 * platform's side and the platform's far edge (m from the road's centre); the platform's top there (m ODN).
 */
export function kingswearPlatform(features: RailwayFeatures, ground: (e: number, n: number) => number) {
  const r = new Railway(features);
  const main = r.main;
  const st = r.station;
  if (!main || !st) return undefined;
  const prof = new TrackProfile(main, trackGround(ground));
  // The platform beside the platform road, 30 m out from the buffers.
  const p30 = pathPoint(main, 30);
  const platform =
    st.platforms.find((ring) => [-1, 1].some((sg) => [2, 4, 6, 8].some((w) => inRing(p30.e + sg * w * 0.8, p30.n + sg * w * 0.6, ring) || inRing(p30.e - sg * w * 0.6, p30.n + sg * w * 0.8, ring)))) ??
    st.platforms.sort((a, b) => nearest(main, a[0]![0], a[0]![1]).d - nearest(main, b[0]![0], b[0]![1]).d)[0];
  /** At s along the platform road: the point, the heading (rad), the unit vector to the platform side, its far edge. */
  const at = (s: number) => {
    const a = pathPoint(main, s - 1);
    const b = pathPoint(main, s + 1);
    const h = Math.atan2(b.e - a.e, b.n - a.n);
    const p = pathPoint(main, s);
    let side = 1;
    let far = 0;
    for (const sg of [1, -1]) {
      for (let w = 1; w < 14; w += 0.25) {
        if (platform && inRing(p.e + Math.cos(h) * w * sg, p.n - Math.sin(h) * w * sg, platform) && w > far) {
          far = w;
          side = sg;
        }
      }
    }
    return { p, h, re: Math.cos(h) * side, rn: -Math.sin(h) * side, far };
  };
  // Gull Britannia (station67): the platform is drawn level (src/render/railway.ts platformLevel); its seats, lamps and
  // people stood on the rail's level along it plus the platform's height, up to 0.28 m over or under the paving.
  const level = platform ? platformLevel(main, prof, platform) : undefined;
  const platformTop = (s: number) => level ?? prof.at(s) + 0.92;
  return { main, prof, platform, at, platformTop };
}

/** The platform's boards, the signal box and the unit at the platform. */
export function buildKingswearRailway(kit: Kit, features: RailwayFeatures, ground: (e: number, n: number) => number, signs: Placed[], withTrain: boolean, street?: (e: number, n: number) => number | undefined, buildings: readonly (readonly (readonly [number, number])[])[] = []): KingswearOut {
  POSTS.length = 0;
  LAMP_GLASS.length = 0;
  ALOFT.length = 0;
  const frame = kingswearPlatform(features, ground);
  if (!frame) return {};
  const { prof, at, platformTop } = frame;
  // Gull Britannia (station67): the platform as a built thing: faces, coping, paving, the ramp, the numbers.
  if (frame.platform) buildPlatformDetail(kit, features, frame, platformLevel(frame.main, frame.prof, frame.platform), ground, buildings, signs);

  // Running-in boards: near the platform's back edge, facing the track.
  for (const s of [58, 104]) {
    const q = at(s);
    if (q.far < 2) continue;
    const w = q.far - 0.9;
    const e = q.p.e + q.re * w;
    const n = q.p.n + q.rn * w;
    const y = platformTop(s);
    const F = new Front([e - Math.sin(q.h) * 2.9, n - Math.cos(q.h) * 2.9], [e + Math.sin(q.h) * 2.9, n + Math.cos(q.h) * 2.9]);
    for (const u of [0.04, 5.76]) F.box(kit, u, y, 0, 0.12, 2.65, 0.12, C.post); // at the ends, clear of the lettering
    F.box(kit, 2.9, y + 1.62, 0, 5.6, 1.04, 0.008, C.trim);
    signs.push({ spec: { ...STYLE.br, lines: [{ text: 'KINGSWEAR', size: 1 }], w: 5.4, h: 0.88 }, m: F.m(2.9, y + 2.14, 0), twoSided: true });
  }

  // Gull Britannia (kingswear2): a bus stop on Fore Street by the station's entrance, where buses met the trains (A: no
  // source places it or names the operator, so the flag says only BUS STOP): a pole and a flag across the pavement,
  // drawing only, the pole in POSTS.
  {
    const [e, n] = BUS_STOP;
    const y = ground(e, n);
    const F = new Front([e, n], [e + 0.55 * 0.62, n - 0.84 * 0.62]);
    kit.thin.add(new THREE.CylinderGeometry(0.04, 0.04, 2.9, 6).translate(e, y + 1.45, -n), new THREE.Matrix4(), C.post);
    F.box(kit.thin, 0.33, y + 2.3, 0, 0.62, 0.42, 0.02, 0xf2f0e8);
    signs.push({ spec: { fg: '#1d1f22', bg: '#f2f0e8', edge: true, lines: [{ text: 'BUS STOP', size: 1 }], w: 0.56, h: 0.34 }, m: F.m(0.33, y + 2.51, 0), twoSided: true, half: 0.012 }); // (signs) both faces were inside the flag
    POSTS.push({ what: 'bus stop', e, n, ground: +y.toFixed(2), height: 2.9, radius: 0.05 });
  }

  // Gull Britannia (kingswear3): the retaining wall under Fore Street behind platform 2's road, now that the road lies
  // on its formation (src/render/layout67/kingswearFormation.ts): coursed rubble of the local grey stone with a dressed
  // coping and a parapet (E: the wall is in the 1928 photographs; its masonry judged from the station's other walls).
  // Solid.
  // One flat quad (scene space: e, y, -n), its front towards `toward`.
  const quad = (q: readonly (readonly [number, number, number])[], toward: THREE.Vector3, hex: number) => {
    const v = q.map(([e, y, n]) => new THREE.Vector3(e, y, -n));
    const nrm = new THREE.Vector3().subVectors(v[1]!, v[0]!).cross(new THREE.Vector3().subVectors(v[2]!, v[0]!));
    const o = nrm.dot(toward) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.flatMap((k) => v[k]!.toArray()), 3));
    kit.add(g, new THREE.Matrix4(), hex);
  };
  const UP = new THREE.Vector3(0, 1, 0);
  // (ground10, B-11) The wall climbs Fore Street in one line: every piece's top, its string course and its parapet's
  // coping rake from its one end's height to its other's, which is the next piece's (./kingswearFormation.ts rakeOf).
  // Its stones are the kit's own (KIT_FACE.block on the wall, .rubble on both faces of the parapet): the
  // skin of coloured quads it had before stopped at the string course and cost 6,000 triangles. The pieces meet, so
  // only the wall's two ends have an end face.
  const WALL_GREY = 0x7a746b;
  const COPING = 0x9a958b;
  const plain = kit.surface;
  for (const w of retainingWall(features.lines, ground, street)) {
    const [h0, h1] = w.rake;
    /** A band of the wall from d0 to d1 (m right of the road), its foot and its top each given at the piece's two ends. */
    const band = (d0: number, d1: number, lo: readonly [number, number], hi: readonly [number, number], hex: number, surface: number, top = true, backFace = surface) => {
      const [p0, p1] = w.at(d0);
      const [q0, q1] = w.at(d1);
      const river = new THREE.Vector3(p0[0] - q0[0], 0, -(p0[1] - q0[1]));
      const back = river.clone().negate();
      const down = new THREE.Vector3(p0[0] - p1[0], 0, -(p0[1] - p1[1]));
      kit.surface = surface;
      quad([[p0[0], lo[0], p0[1]], [p1[0], lo[1], p1[1]], [p1[0], hi[1], p1[1]], [p0[0], hi[0], p0[1]]], river, hex);
      kit.surface = backFace;
      quad([[q0[0], lo[0], q0[1]], [q1[0], lo[1], q1[1]], [q1[0], hi[1], q1[1]], [q0[0], hi[0], q0[1]]], back, hex);
      kit.surface = surface;
      if (w.first) quad([[p0[0], lo[0], p0[1]], [q0[0], lo[0], q0[1]], [q0[0], hi[0], q0[1]], [p0[0], hi[0], p0[1]]], down, hex);
      if (w.last) quad([[p1[0], lo[1], p1[1]], [q1[0], lo[1], q1[1]], [q1[0], hi[1], q1[1]], [p1[0], hi[1], p1[1]]], down.negate(), hex);
      if (top) quad([[p0[0], hi[0], p0[1]], [p1[0], hi[1], p1[1]], [q1[0], hi[1], q1[1]], [q0[0], hi[0], q0[1]]], UP, hex);
      kit.surface = plain;
    };
    const rake = (dh: number): [number, number] => [h0 + dh, h1 + dh];
    const level = (h: number): [number, number] => [h, h];
    const foot = level(FORMATION_ODN - 0.5);
    // (Its back is seen only as a kerb's height along the road's edge.)
    band(WALL.face, WALL.face + WALL.back, foot, rake(-VERGE), WALL_GREY, KIT_FACE.block, false, KIT_FACE.plain);
    // The verge between the parapet and the pavement, and the fill behind, under the street's edge
    // (./kingswearFormation.ts WALL): only its top is drawn, in tiles 0.55 m across and 1 m along, each following the
    // rake and just under the street at its middle (the street steps at its kerbs).
    kit.surface = KIT_FACE.paving;
    const [p0, p1] = w.at(WALL.face + 0.2);
    const [f0, f1] = w.at(WALL.face + WALL.back - 0.1);
    const [g0, g1] = w.at(WALL.face + WALL.back + WALL.fill);
    quad([[p0[0], h0 - VERGE, p0[1]], [p1[0], h1 - VERGE, p1[1]], [f1[0], h1 - VERGE, f1[1]], [f0[0], h0 - VERGE, f0[1]]], UP, VERGE_HEX);
    const lerp = (u: readonly number[], v: readonly number[], t: number): [number, number] => [u[0]! + (v[0]! - u[0]!) * t, u[1]! + (v[1]! - u[1]!) * t];
    const across = Math.round((WALL.fill + 0.1) / 0.55);
    for (let x = 0; x < across; x++) {
      for (const [t0, t1] of [[0, 0.5], [0.5, 1]] as const) {
        const a0 = lerp(lerp(f0, g0, x / across), lerp(f1, g1, x / across), t0);
        const a1 = lerp(lerp(f0, g0, x / across), lerp(f1, g1, x / across), t1);
        const b0 = lerp(lerp(f0, g0, (x + 1) / across), lerp(f1, g1, (x + 1) / across), t0);
        const b1 = lerp(lerp(f0, g0, (x + 1) / across), lerp(f1, g1, (x + 1) / across), t1);
        const mid = lerp(lerp(a0, a1, 0.5), lerp(b0, b1, 0.5), 0.5);
        const line = h0 + ((h1 - h0) * (t0 + t1)) / 2;
        const h = street?.(mid[0], mid[1]);
        const sink = h === undefined ? VERGE + 0.04 : Math.max(VERGE, line - h + 0.04);
        const [ha, hb] = [h0 + (h1 - h0) * t0 - sink, h0 + (h1 - h0) * t1 - sink];
        quad([[a0[0], ha, a0[1]], [a1[0], hb, a1[1]], [b1[0], hb, b1[1]], [b0[0], ha, b0[1]]], UP, VERGE_HEX);
      }
    }
    kit.surface = plain;
    // A footing course, proud of the face, and the string course.
    band(WALL.face - 0.35, WALL.face + 0.1, foot, level(FORMATION_ODN + 1.1), 0x6a645c, KIT_FACE.block);
    band(WALL.face - 0.12, WALL.face + 0.45, rake(-0.14), rake(0.06), COPING, KIT_FACE.plain);
    // A parapet along the street's edge, 1 m high, coped.
    band(WALL.face + 0.02, WALL.face + 0.38, rake(0), rake(0.95), WALL_GREY, KIT_FACE.rubble, false);
    band(WALL.face - 0.04, WALL.face + 0.44, rake(0.95), rake(1.07), COPING, KIT_FACE.plain);
  }
  // Gull Britannia (kingswear): the signal box where the 25-inch sheet puts it, the footbridge, the signals, the
  // platform's furniture (./kingswearYard.ts).
  buildSignalBox(kit, ground, signs);
  buildFootbridge(kit, ground);
  // Gull Britannia (kingswear4): the goods shed on the river side of the train shed (./kingswearYard.ts GOODS_SHED).
  buildGoodsShed(kit, at, ground);
  // Gull Britannia: (goods) the goods yard's five lamps (../layout67/plan.ts LAMPS, drawn there) are lit with the platforms'.
  // Each pool lies flat on the highest ground within its 4 m: the yard is not level, and a pool laid at the lamp's foot was
  // half under the cinders.
  for (const [e, n] of LAMPS) {
    let top = ground(e, n);
    for (let k = 0; k < 16; k++) for (const r of [2, 4]) top = Math.max(top, ground(e + r * Math.cos((k * Math.PI) / 8), n + r * Math.sin((k * Math.PI) / 8)));
    LAMP_GLASS.push({ e, n, y: ground(e, n) + 6.42, ground: top });
  }
  buildSignals(kit, ground);
  // Lamps down the platform's middle beyond the canopy; seats against its back under the canopy and beyond; barrows.
  for (let s = 112; s <= 250; s += 20) {
    const q = at(s);
    if (q.far < 3) continue;
    const w = (1.6 + q.far) / 2;
    platformLamp(kit, q.p.e + q.re * w, q.p.n + q.rn * w, platformTop(s));
  }
  const brgDeg = (h: number) => (h * 180) / Math.PI;
  for (const s of [44, 78, 126, 168, 208]) {
    const q = at(s);
    if (q.far < 3) continue;
    // Facing platform 1's road (towards the side the track is on).
    const w = q.far - 1.1;
    platformSeat(kit, q.p.e + q.re * w, q.p.n + q.rn * w, platformTop(s), (brgDeg(Math.atan2(-q.re, -q.rn)) + 360) % 360);
  }
  for (const s of [22, 92]) {
    const q = at(s);
    if (q.far < 3) continue;
    const w = q.far / 2;
    platformBarrow(kit, q.p.e + q.re * w, q.p.n + q.rn * w, platformTop(s), brgDeg(q.h) + 8);
  }
  {
    // The water crane at the platform's north end (E: where an engine taking water before the climb would stand).
    let s = 250;
    while (s > 200 && at(s).far < 3) s -= 2;
    const q = at(s - 4);
    waterCrane(kit, q.p.e + q.re * 2.7, q.p.n + q.rn * 2.7, platformTop(s - 4), brgDeg(q.h) + 180);
  }

  // The 3-car unit at the platform: its leading cab 1.5 m from the buffers.
  if (!withTrain) return {};
  const L = 20.4;
  const gap = 0.6;
  const s = 1.5 + (3 * L + 2 * gap) / 2;
  const q = at(s);
  const train = buildM5Prop({ id: 'kingswear-dmu', kind: 'dmu', pos: { e: q.p.e, n: q.p.n, h: prof.at(s) }, yaw: q.h });
  train.name = 'kingswear-dmu';
  train.position.set(q.p.e, prof.at(s), -q.p.n);
  train.rotation.y = -q.h;
  train.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  return { train };
}
