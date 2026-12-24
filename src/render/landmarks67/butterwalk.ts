import * as THREE from 'three';
import type { Kit } from '../landmarks';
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
  glassLit: 0x3a4550,
  soffit: 0x2a2520,
  paving: 0x9a958b,
  stack: 0x857c70,
  pot: 0xa45a3c,
  shop: 0x2e4b3c,
};

/**
 * Builds the row into `kit`. `rings` are the four footprints (counter-clockwise), west to east; `signs` receives the
 * museum's board.
 */
export function buildButterwalk(kit: Kit, rings: readonly (readonly [number, number])[][], signs: Placed[]): void {
  const B = BUTTERWALK;
  const F = new Front(B.a, B.b);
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
    F.box(kit, mid - w * 0.12, B.base + 0.55, -B.walk + 0.03, w * 0.6, 1.6, 0.06, C.glass);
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
    // First floor: infill, a long mullioned and transomed window across most of the bay, posts and rails.
    F.box(kit, mid, B.first, v1 - 0.1, w, B.second - B.first, 0.2, fill);
    const winW = w * 0.72;
    F.box(kit, mid, B.first + 0.75, v1 + 0.01, winW, 1.45, 0.05, C.glass);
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
    if (slateHung) for (let y = B.second + 0.4; y < B.eaves - 0.1; y += 0.22) F.box(kit, mid, y, v2 + 0.005, w, 0.025, 0.02, C.slateLine);
    else {
      for (let k = 0; k <= 4; k++) F.box(kit, u0 + 0.12 + ((w - 0.24) * k) / 4, B.second + 0.22, v2 + 0.02, 0.14, h2 - 0.22, 0.06, C.oak);
      F.box(kit, mid, B.second + h2 * 0.5, v2 + 0.02, w, 0.12, 0.06, C.oak);
    }
    // A long window of three lights, a frame round it.
    const w2 = w * 0.6;
    F.box(kit, mid, B.second + 0.75, v2 + 0.02, w2 + 0.24, 1.35, 0.06, slateHung ? 0xe8e4da : C.oak);
    F.box(kit, mid, B.second + 0.85, v2 + 0.05, w2, 1.15, 0.05, C.glass);
    for (const f of [-1 / 6, 1 / 6]) F.box(kit, mid + f * w2, B.second + 0.85, v2 + 0.08, 0.06, 1.15, 0.04, slateHung ? 0xe8e4da : C.oak);

    // The attic: a gable to the street over each house, its roof running back over the footprint.
    const rise = Math.min(B.ridge - B.eaves, w * 0.85);
    const back = rings[i]!.reduce((m, [e, n]) => Math.min(m, F.uv(e, n)[1]), 0);
    F.gable(kit, mid, B.eaves, back, v3, w - 0.05, rise, slateHung ? C.slateHung : fill);
    if (slateHung) for (let y = B.eaves + 0.25; y < B.eaves + rise - 0.3; y += 0.22) {
      const ww = (w - 0.05) * (1 - (y - B.eaves) / rise);
      F.box(kit, mid, y, v3 + 0.003, ww, 0.025, 0.02, C.slateLine);
    }
    F.roof(kit, mid, B.eaves, back - 0.2, v3 + 0.35, w - 0.05, rise, C.slate, 0.25);
    // The gable's window and its bargeboards (a dark carved board up each slope) and a finial.
    F.box(kit, mid, B.eaves + 0.5, v3 + 0.02, Math.min(1.6, w * 0.3), 1.0, 0.05, C.glass);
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
}
