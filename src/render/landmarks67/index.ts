import * as THREE from 'three';
import { Kit, facingDir, landmarkFor, longAxisDeg } from '../landmarks';
import type { RailwayFeatures } from '../../sim/env/railway';
import { buildBandstand } from './bandstand';
import { BUTTERWALK, buildButterwalk } from './butterwalk';
import { Front, ccw } from './front';
import { buildBookingOffice, buildKingswearRailway } from './kingswear';
import { STYLE, buildSigns, type Placed, type SignSpec } from './signs';

/**
 * Gull Britannia: the places by which anyone would know this is Dartmouth and Kingswear in June 1967
 * (docs/1967/landmarks.md), drawn as themselves on the data's footprints: the Butterwalk, the bandstand, Kingswear's
 * booking office, signal box, nameboards and the Paignton unit at the platform, and the lettering that states the
 * place and the year in the world (station names, the Custom House's board and date, the borough's ferry boards,
 * a harbour notice). The Royal Castle Hotel's and the Custom Houses' details are drawn with the town's buildings
 * (landmark looks in src/render/landmarks.ts, details in ./details.ts).
 *
 * Cost: one merged mesh of vertex-coloured geometry, one mesh of lettering (one texture), and the unit's two meshes.
 * Nothing animates. Visual only: the gull meets what the collision bake reads from this picture.
 */

/** Landmark ids drawn here, so the town's building loop leaves their footprints out (src/render/dart.ts MODELLED). */
export const MODELLED_67: readonly string[] = ['butterwalk-1', 'butterwalk-2', 'butterwalk-3', 'butterwalk-4', 'bandstand', 'kingswear-booking-office', 'kingswear-shed-roof'];

export interface Landmarks67Input {
  buildings: readonly { r: readonly (readonly [number, number])[]; b: number; t: number; n?: string | null }[];
  railway?: RailwayFeatures;
  ferries?: readonly { name: string; route: [number, number][] }[];
  /** Ground (m ODN) at (e, n). */
  ground: (e: number, n: number) => number;
  /** The unit at Kingswear's platform (true in the game; the studio may leave it out). */
  train?: boolean;
}

export interface Landmarks67 {
  group: THREE.Group;
  /** Counts for tests and the report. */
  stats: { signs: number; triangles: number; modelled: string[] };
}

/** A board on two posts standing on the ground at (e, n), its face looking along `faceDeg`. */
function standingBoard(kit: Kit, signs: Placed[], e: number, n: number, faceDeg: number, ground: number, spec: SignSpec, lift = 1.0): void {
  const t = (faceDeg * Math.PI) / 180;
  // The wall a→b runs to the right of the face's direction, so the board's outward side is `faceDeg`.
  const ue = -Math.cos(t);
  const un = Math.sin(t);
  const hw = spec.w / 2;
  const F = new Front([e - ue * hw, n - un * hw], [e + ue * hw, n + un * hw]);
  for (const u of [0.25, spec.w - 0.25]) F.box(kit, u, ground - 0.2, -0.05, 0.1, lift + spec.h + 0.25, 0.1, 0x2a2a2a);
  F.box(kit, hw, ground + lift - 0.05, -0.09, spec.w + 0.1, spec.h + 0.1, 0.008, 0x2a2a2a);
  signs.push({ spec, m: F.m(hw, ground + lift + spec.h / 2, -0.09), twoSided: true });
}

/** Walk from a ferry route's end away from the water until the ground is above `level` (m ODN); undefined if never. */
function slipHead(route: [number, number][], atStart: boolean, ground: (e: number, n: number) => number, level = 3.2): [number, number, number] | undefined {
  const p = atStart ? route[0]! : route[route.length - 1]!;
  const q = atStart ? route[1]! : route[route.length - 2]!;
  const len = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
  const de = (p[0] - q[0]) / len;
  const dn = (p[1] - q[1]) / len;
  for (let d = 0; d < 60; d += 1) {
    const e = p[0] + de * d;
    const n = p[1] + dn * d;
    if (ground(e, n) >= level) return [e, n, (Math.atan2(-de, -dn) * 180) / Math.PI];
  }
  return undefined;
}

export function buildLandmarks67(input: Landmarks67Input): Landmarks67 {
  const kit = new Kit();
  const signs: Placed[] = [];
  const group = new THREE.Group();
  group.name = 'landmarks67';
  const byId = new Map<string, (typeof input.buildings)[number]>();
  for (const b of input.buildings) {
    const id = landmarkFor(b.r)?.id;
    if (id && !byId.has(id)) byId.set(id, b);
  }
  const modelled: string[] = [];

  // The Butterwalk, on its four footprints.
  const bw = ['butterwalk-1', 'butterwalk-2', 'butterwalk-3', 'butterwalk-4'].map((id) => byId.get(id));
  if (bw.every(Boolean)) {
    buildButterwalk(kit, bw.map((b) => ccw(b!.r)), signs);
    modelled.push('butterwalk');
  }
  // The bandstand.
  const bs = byId.get('bandstand');
  if (bs) {
    const r = bs.r;
    const c: [number, number] = [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
    buildBandstand(kit, c, Math.max(bs.b, input.ground(c[0], c[1])));
    modelled.push('bandstand');
  }
  // Kingswear: the booking office, the platform's boards, the signal box, the unit.
  const bo = byId.get('kingswear-booking-office');
  if (bo) {
    const c = bo.r.reduce((a, p) => [a[0] + p[0] / bo.r.length, a[1] + p[1] / bo.r.length], [0, 0]);
    buildBookingOffice(kit, bo.r, Math.max(bo.b, input.ground(c[0]!, c[1]!)), bo.t, signs);
    modelled.push('kingswear-booking-office');
  }
  if (input.railway) {
    const k = buildKingswearRailway(kit, input.railway, input.ground, signs, input.train ?? true);
    if (k.train) group.add(k.train);
    modelled.push('kingswear-railway');
  }

  // ---- Lettering on buildings drawn elsewhere.
  // The former Dartmouth station (src/render/station.ts's frame): BRITISH RAILWAYS on the river side's frieze, and
  // DARTMOUTH on the landward canopy's valance.
  const stn = byId.get('dartmouth-station');
  if (stn) {
    const r = ccw(stn.r);
    const ce = r.reduce((a, p) => a + p[0], 0) / r.length;
    const cn = r.reduce((a, p) => a + p[1], 0) / r.length;
    const t = (longAxisDeg(r) * Math.PI) / 180;
    const W = (() => {
      const across = r.map(([e, n]) => (e - ce) * Math.cos(t) - (n - cn) * Math.sin(t));
      return Math.max(...across) - Math.min(...across);
    })();
    const g = input.ground(ce, cn);
    const top = g + 0.45 + 3.2;
    const frame = new THREE.Matrix4().compose(new THREE.Vector3(ce, g, -cn), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -t), new THREE.Vector3(1, 1, 1));
    const place = (x: number, y: number, yaw: number) => frame.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y - g, 0));
    signs.push({ spec: { ...STYLE.br, lines: [{ text: 'BRITISH  RAILWAYS', size: 1 }], w: 6.4, h: 0.5 }, m: place(W / 2 + 0.12, top - 0.55, Math.PI / 2) });
    signs.push({ spec: { ...STYLE.br, lines: [{ text: 'DARTMOUTH', size: 1 }], w: 4.2, h: 0.36 }, m: place(-(W / 2 + 2.47), top - 0.73, -Math.PI / 2) });
  }
  // Bayard's Cove: the Custom House's board, and 1739 painted under the Old Custom House's hood.
  const ch = byId.get('custom-house');
  if (ch) {
    const [a, b] = facingDir(ccw(ch.r), 90);
    const F = new Front(a, b);
    const base = ch.b;
    signs.push({ spec: { lines: [{ text: 'H.M. CUSTOMS AND EXCISE', size: 1, font: 'serif' }], fg: '#f1eee4', bg: '#1e2a3a', edge: true, w: 3.4, h: 0.42 }, m: F.m(F.length / 2, base + 2.75, 0.1) });
  }
  const och = byId.get('old-custom-house');
  if (och) {
    const [a, b] = facingDir(ccw(och.r), 90);
    const F = new Front(a, b);
    signs.push({ spec: { lines: [{ text: '1739', size: 1, font: 'serif' }], fg: '#1d1f22', w: 0.8, h: 0.26 }, m: F.m(F.length / 2, och.b + 0.1 + 2.73, 0.11) });
  }
  // The Newcomen engine house: its plaque on the side to the gardens.
  const nw = byId.get('newcomen-engine');
  if (nw) {
    const [a, b] = facingDir(ccw(nw.r), 200, 70);
    const F = new Front(a, b);
    signs.push({ spec: { lines: [{ text: 'NEWCOMEN MEMORIAL ENGINE', size: 1, font: 'serif' }, { text: 'ERECTED HERE 1963', size: 0.8, font: 'serif', bold: false }], fg: '#e8dcb0', bg: '#30332f', edge: true, w: 2.2, h: 0.6 }, m: F.m(F.length / 2, nw.b + 2.6, 0.04) });
  }
  // The ferries' boards at the heads of the slips, and the borough's name (Dartmouth was a borough until 1974; the
  // Lower Ferry was the council's from 1946; the Higher Ferry Philip & Son's). Wording and tolls are assumptions (A).
  const ferry = (name: string) => input.ferries?.find((f) => f.name === name);
  const lower = ferry('Dartmouth Lower Ferry');
  if (lower) {
    const dh = slipHead(lower.route, true, input.ground);
    if (dh) {
      const [e, n, face] = dh;
      const side = ((face + 90) * Math.PI) / 180;
      standingBoard(kit, signs, e + Math.sin(side) * 4, n + Math.cos(side) * 4, face, input.ground(e + Math.sin(side) * 4, n + Math.cos(side) * 4), {
        ...STYLE.borough,
        lines: [
          { text: 'BOROUGH OF DARTMOUTH', size: 1.1, font: 'serif' },
          { text: 'LOWER FERRY', size: 1.3, font: 'serif' },
          { text: 'MOTOR CAR 2s 6d   ·   MOTOR CYCLE 1s', size: 0.8, bold: false },
          { text: 'FOOT PASSENGERS 3d', size: 0.8, bold: false },
          { text: 'BY ORDER  ·  TOWN CLERK', size: 0.6, bold: false },
        ],
        w: 2.4,
        h: 1.5,
      });
    }
    const kh = slipHead(lower.route, false, input.ground);
    if (kh) {
      const [e, n, face] = kh;
      const side = ((face - 90) * Math.PI) / 180;
      standingBoard(kit, signs, e + Math.sin(side) * 4, n + Math.cos(side) * 4, face, input.ground(e + Math.sin(side) * 4, n + Math.cos(side) * 4), {
        ...STYLE.borough,
        lines: [
          { text: 'DARTMOUTH BOROUGH COUNCIL', size: 1, font: 'serif' },
          { text: 'LOWER FERRY', size: 1.3, font: 'serif' },
          { text: 'VEHICLES WAIT HERE', size: 0.8, bold: false },
        ],
        w: 2.4,
        h: 1.1,
      });
    }
  }
  const higher = ferry('Dartmouth Higher Ferry');
  if (higher) {
    const dh = slipHead(higher.route, true, input.ground);
    if (dh) {
      const [e, n, face] = dh;
      const side = ((face + 90) * Math.PI) / 180;
      standingBoard(kit, signs, e + Math.sin(side) * 5, n + Math.cos(side) * 5, face, input.ground(e + Math.sin(side) * 5, n + Math.cos(side) * 5), {
        ...STYLE.notice,
        lines: [
          { text: 'DARTMOUTH FLOATING BRIDGE', size: 1, font: 'serif' },
          { text: 'PHILIP & SON LTD', size: 0.8, font: 'serif', bold: false },
          { text: 'TOLLS PAYABLE ON BOARD', size: 0.8, bold: false },
        ],
        w: 2.4,
        h: 1.0,
      });
    }
  }
  // A harbour notice on the South Embankment, by the passenger ferry's landing.
  const pass = ferry('Dartmouth Pedestrian Ferry');
  if (pass) {
    const ph = slipHead(pass.route, false, input.ground);
    if (ph) {
      const [e, n, face] = ph;
      const side = ((face + 90) * Math.PI) / 180;
      const be = e + Math.sin(side) * 7 + Math.sin((face * Math.PI) / 180) * 2.5;
      const bn = n + Math.cos(side) * 7 + Math.cos((face * Math.PI) / 180) * 2.5;
      standingBoard(kit, signs, be, bn, face, input.ground(be, bn), {
        ...STYLE.notice,
        lines: [
          { text: 'NOTICE', size: 1.3, font: 'serif' },
          { text: 'NO VESSEL TO LIE AT THESE STEPS', size: 0.8, bold: false },
          { text: 'LONGER THAN IS NEEDFUL', size: 0.8, bold: false },
          { text: 'BY ORDER  ·  HARBOUR MASTER', size: 0.7, bold: false },
        ],
        w: 1.6,
        h: 1.1,
      });
    }
  }

  const mesh = kit.mesh('landmarks67');
  group.add(mesh);
  const lettering = buildSigns(signs);
  group.add(lettering);
  let triangles = mesh.geometry.getAttribute('position').count / 3 + lettering.geometry.getAttribute('position').count / 3;
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m !== mesh && m !== lettering) triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3;
  });
  return { group, stats: { signs: signs.length, triangles: Math.round(triangles), modelled } };
}

export { BUTTERWALK };
