import * as THREE from 'three';
import { longAxisDeg, type Kit } from '../landmarks';
import { hipRoofGeometry } from '../station';
import { TrackProfile } from '../railway';
import { Railway, pathPoint, type RailPath, type RailwayFeatures } from '../../sim/env/railway';
import { buildM5Prop } from '../../gull/view/m5props';
import { Front, ccw, prismOf } from './front';
import { STYLE, type Placed } from './signs';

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
 *   brick below and a glazed operating floor above, with its nameboard. Its place is not settled by any source read:
 *   at the platform's country end, beyond the loop (A).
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
};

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

/** The booking office on its footprint, standing on `ground` (m ODN), its road side facing `roadDeg`. */
export function buildBookingOffice(kit: Kit, ringIn: readonly (readonly [number, number])[], ground: number, top: number, signs: Placed[]): void {
  const ring = ccw(ringIn);
  const plinth = ground + 0.6;
  const eaves = ground + 4.0;
  kit.add(prismOf(ring, ground - 0.3, plinth), new THREE.Matrix4(), C.plinth);
  kit.add(prismOf(ring, plinth, eaves), new THREE.Matrix4(), C.boards);
  // Each wall: board lines, a fascia board, windows with brown frames (doors on the road side).
  let road: Front | undefined;
  let roadLen = 0;
  for (let i = 0; i < ring.length; i++) {
    const F = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
    if (F.length < 1) continue;
    for (let y = plinth + 0.22; y < eaves - 0.3; y += 0.22) F.box(kit, F.length / 2, y, 0.005, F.length, 0.03, 0.03, C.boardLine);
    F.box(kit, F.length / 2, eaves - 0.3, 0.01, F.length + 0.04, 0.3, 0.05, C.trim);
    for (const u of [0.06, F.length - 0.06]) F.box(kit, u, plinth, 0.02, 0.14, eaves - plinth, 0.06, C.trim);
    const bays = Math.floor(F.length / 2.6);
    for (let k = 0; k < bays; k++) {
      const u = (F.length * (k + 0.5)) / bays;
      F.box(kit, u, plinth + 0.75, 0.03, 1.15, 1.85, 0.05, C.trim);
      F.box(kit, u, plinth + 0.85, 0.05, 0.95, 1.65, 0.04, C.glass);
      F.box(kit, u, plinth + 1.6, 0.07, 0.95, 0.05, 0.03, C.trim);
    }
    // The road side: the outward normal pointing most to the south-east (bearing about 150°, E).
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    const off = Math.abs(((az - 150 + 540) % 360) - 180);
    if (off < 50 && F.length > roadLen) {
      road = F;
      roadLen = F.length;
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
  kit.add(hipRoofGeometry(L + 0.8, W + 0.8, rise), frame, C.asbestos);
  // Corrugations: shallow ribs down the long slopes (E).
  for (let k = -Math.floor((L - W) / 2 / 0.5); k <= Math.floor((L - W) / 2 / 0.5); k++) {
    for (const s of [-1, 1]) {
      const slope = Math.hypot((W + 0.8) / 2, rise);
      const g = new THREE.BoxGeometry(slope, 0.04, 0.05).translate(slope / 2, 0.02, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(rise, (W + 0.8) / 2)));
      g.applyMatrix4(new THREE.Matrix4().makeScale(-s, 1, 1)).translate(s * ((W + 0.8) / 2), 0.01, k * 0.5);
      kit.add(g, frame, 0x7d7c77);
    }
  }
  // The entrance canopy on the road side: flat-roofed, a moulded cornice and a zigzag fascia, on brackets.
  if (road) {
    const R = road;
    const cw = Math.min(R.length - 1.5, 9);
    const mid = R.length / 2;
    const depth = 2.2;
    const y = eaves - 0.55;
    R.box(kit, mid, y, depth / 2, cw, 0.18, depth, C.canopy);
    R.box(kit, mid, y + 0.18, depth - 0.06, cw + 0.1, 0.16, 0.16, C.trim);
    R.box(kit, mid, y - 0.12, depth - 0.02, cw, 0.12, 0.05, C.canopy);
    // The zigzag: a row of small triangles hanging from the fascia.
    const teeth = Math.round(cw / 0.3);
    const tooth = new THREE.Shape([new THREE.Vector2(-0.15, 0), new THREE.Vector2(0.15, 0), new THREE.Vector2(0, -0.22)]);
    const tg = new THREE.ShapeGeometry(tooth);
    for (let k = 0; k < teeth; k++) {
      const u = mid - cw / 2 + (k + 0.5) * (cw / teeth);
      kit.add(tg.clone(), R.m(u, y - 0.12, depth + 0.005), C.canopy);
    }
    for (const s of [-1, 1]) R.box(kit, mid + s * (cw / 2 - 0.3), y - 0.7, 0.3, 0.1, 0.7, 0.1, C.trim, new THREE.Euler(-0.8, 0, 0));
    // Double doors under the canopy.
    R.box(kit, mid, plinth, 0.04, 1.6, 2.3, 0.06, C.trim);
    signs.push({
      spec: { ...STYLE.br, lines: [{ text: 'BRITISH RAILWAYS', size: 0.8 }, { text: 'KINGSWEAR STATION', size: 1 }], w: Math.min(cw - 1, 5.2), h: 0.62 },
      // Standing on the canopy's flat roof at its front edge, on a dark backing board.
      m: R.m(mid, y + 0.34 + 0.36, depth - 0.12),
    });
    R.box(kit, mid, y + 0.34, depth - 0.135, Math.min(cw - 1, 5.2) + 0.1, 0.72, 0.02, C.trim);
  }
}

/** The platform's boards, the signal box and the unit at the platform. */
export function buildKingswearRailway(kit: Kit, features: RailwayFeatures, ground: (e: number, n: number) => number, signs: Placed[], withTrain: boolean): KingswearOut {
  const r = new Railway(features);
  const main = r.main;
  const st = r.station;
  if (!main || !st) return {};
  const prof = new TrackProfile(main, ground);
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
  const platformTop = (s: number) => prof.at(s) + 0.92;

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

  // The signal box: at the platform's country end, on the far side of the line from the platform, beyond the loop (A).
  {
    const s = 138;
    const q = at(s);
    const off = -9.5;
    const e = q.p.e + q.re * off;
    const n = q.p.n + q.rn * off;
    const g = ground(e, n);
    // A frame with x along the line and z towards the track.
    const F = new Front([e - Math.sin(q.h) * 3.5, n - Math.cos(q.h) * 3.5], [e + Math.sin(q.h) * 3.5, n + Math.cos(q.h) * 3.5]);
    const towardTrack = F.oe * q.re + F.on * q.rn > 0 ? 1 : -1;
    const v = (x: number) => x * towardTrack;
    const base = Math.max(g, prof.at(s) - 0.3);
    F.box(kit, 3.5, base - 0.4, 0, 7.0, 3.1, 3.6, C.brick);
    for (let k = 0; k < 3; k++) F.box(kit, 1.4 + k * 2.1, base + 1.0, v(1.81), 0.8, 0.9, 0.04, C.glass);
    const floor = base + 2.7;
    F.box(kit, 3.5, floor, 0, 7.0, 2.4, 3.6, C.boxBoards);
    // The operating floor's windows round three sides, in small panes.
    F.box(kit, 3.5, floor + 0.85, v(1.81), 6.6, 1.35, 0.04, C.glass);
    for (let k = 0; k <= 11; k++) F.box(kit, 0.2 + (6.6 * k) / 11, floor + 0.85, v(1.83), 0.06, 1.35, 0.03, 0xf0ece0);
    F.box(kit, 3.5, floor + 1.5, v(1.83), 6.6, 0.06, 0.03, 0xf0ece0);
    for (const u of [0.01, 6.99]) F.box(kit, u, floor + 0.85, 0, 0.04, 1.35, 3.0, C.glass);
    F.box(kit, 3.5, floor + 2.4, 0, 7.4, 0.12, 4.0, C.trim);
    const frame = F.m(3.5, floor + 2.52, 0);
    kit.add(hipRoofGeometry(7.8, 4.3, 1.4).rotateY(Math.PI / 2), frame, C.boxRoof);
    // Steps up the end, a finial-less stove pipe.
    F.box(kit, 7.6, base, v(0.6), 0.9, 2.7, 1.0, 0x6e675d, new THREE.Euler(0, 0, 0));
    F.box(kit, 1.2, floor + 2.6, v(-0.8), 0.2, 2.0, 0.2, 0x2a2a2a);
    signs.push({ spec: { ...STYLE.br, lines: [{ text: 'KINGSWEAR', size: 1 }], w: 2.6, h: 0.42 }, m: F.m(3.5, floor - 0.32, v(1.86), towardTrack > 0 ? undefined : new THREE.Euler(0, Math.PI, 0)) });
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
