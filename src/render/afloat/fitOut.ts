import * as THREE from 'three';
import { VMAT, type Hull, type Kit } from '../vessels';

/**
 * Gull Britannia: (craft) the fittings of a boat's hull seen from a gull's distance, for the moored fleet and the
 * working boats (src/render/afloat/fleet1967.ts, patrol1967.ts). The owner, 16 December 2026: "Please improve graphic
 * fidelity of all boats, ships, cars and lorries". A hull lofted in one paint read as a moulding; these give it the
 * marks of a thing built and used: a rubbing strake along the sheer, the lines of her planking (or plating), a weed
 * line at the water where she lies and never moves, cleats and fairleads at the stem and quarters.
 * All of it is drawing only (Kit.drawing): a vessel's measured shape and the bake's lists do not move with it.
 */

/** A colour darkened (k < 1) or lightened (k > 1), in sRGB hex. */
export function shade(hex: number, k: number): number {
  const c = new THREE.Color(hex);
  return new THREE.Color(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)).getHex();
}

/** Points along one side of the hull at a height y (m over the waterline), `out` m outside the shell, stations from…to. */
export function curveAtY(h: Hull, y: number, side: number, out: number, from = 0.03, to = 0.97, n = 14): THREE.Vector3[] | undefined {
  const U = 24;
  const rows = Array.from({ length: U + 1 }, (_, k) => h.along(k / U, side, out, from, to, n));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    let p: THREE.Vector3 | undefined;
    for (let k = 0; k < U; k++) {
      const a = rows[k]![i]!;
      const b = rows[k + 1]![i]!;
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
        p = a.clone().lerp(b, (y - a.y) / (b.y - a.y));
        break;
      }
    }
    if (!p) return undefined;
    pts.push(p);
  }
  return pts;
}

/** A flat band between two lines of points along one side, wound to face out (+x on the starboard side). */
export function band(kit: Kit, a: readonly THREE.Vector3[], b: readonly THREE.Vector3[], side: number, colour: number): void {
  const pos: number[] = [];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const tri = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3) => {
    nrm.crossVectors(e1.subVectors(q, p), e2.subVectors(r, p));
    if (nrm.x * side >= 0) pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
    else pos.push(p.x, p.y, p.z, r.x, r.y, r.z, q.x, q.y, q.z);
  };
  for (let i = 0; i + 1 < Math.min(a.length, b.length); i++) {
    tri(a[i]!, b[i]!, a[i + 1]!);
    tri(a[i + 1]!, b[i]!, b[i + 1]!);
  }
  if (!pos.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  kit.add(g, VMAT.paint, colour);
}

export interface FitOut {
  /** The model's length (m): the fleet's are built 10 m long. */
  L: number;
  topsides: number;
  /** The rubbing strake's colour (varnish, black, or the topsides darkened). */
  strake?: number;
  /** Seams on the topsides: planking (carvel, a faint line) or `clinker` (the lands, stronger), or plating (steel). */
  seams?: 'carvel' | 'clinker' | 'plating' | 'none';
  /** handoff: (airnavy) points along each line (12): a long hull with a full bow wants more, or they cut in through her side. */
  points?: number;
  /** A weed line at her waterline: she lies on a mooring and does not move. */
  weed?: boolean;
  /** The deck's height at a place along (Hull.deck), and its half-breadth (Hull.deckHalf). */
  cleats?: boolean;
  /** Cleats and fairleads in bronze (a yacht) or galvanised (a working boat). */
  metal?: number;
  /** The deck's planking: its colour, the hull's beam (for the camber) and the bulwark's height. */
  deck?: { colour: number; beam: number; bulwark?: number; camber?: number; pitch?: number };
  /** A hatch on the foredeck at this place along (m), its coaming and its lid. */
  hatch?: { z: number; w?: number; l?: number; colour: number };
}

const WEED = 0x4f5a34;
const BRONZE = 0x9a7a45;

/** Fit a lofted hull out (see the file's head). */
export function fitOut(kit: Kit, h: Hull, o: FitOut): void {
  kit.drawing(() => {
    const L = o.L;
    const n = o.points;
    for (const side of [-1, 1]) {
      // The rubbing strake: a band standing a little proud along the sheer (a tube was 800 triangles a boat).
      band(kit, h.along(0.93, side, 0.035, 0.02, 0.985, n ?? 12), h.along(0.985, side, 0.035, 0.02, 0.985, n ?? 12), side, o.strake ?? shade(o.topsides, 0.55));
      // The seams of her planking or plating, as faint lines on the topsides.
      const seams = o.seams ?? 'carvel';
      if (seams !== 'none') {
        const us = seams === 'clinker' ? [0.62, 0.72, 0.82, 0.9] : seams === 'plating' ? [0.7, 0.86] : [0.66, 0.78, 0.89];
        const w = seams === 'clinker' ? 0.012 : 0.006;
        const c = shade(o.topsides, seams === 'clinker' ? 0.62 : 0.8);
        for (const u of us) band(kit, h.along(u, side, 0.004, 0.03, 0.97, n ?? 10), h.along(u + w, side, 0.004, 0.03, 0.97, n ?? 10), side, c);
      }
      // A weed line where the water laps her: green-brown, a hand deep.
      if (o.weed) {
        const lo = curveAtY(h, -0.02, side, 0.006);
        const hi = curveAtY(h, 0.07, side, 0.006);
        if (lo && hi) band(kit, lo, hi, side, WEED);
      }
    }
    if (o.deck) {
      // The deck's seams: planks fore and aft, a hand apart, following the camber.
      const d = o.deck;
      const camber = d.camber ?? Math.min(0.15, d.beam * 0.02);
      const pitch = d.pitch ?? 0.24;
      const n = 8;
      const c = shade(d.colour, 0.72);
      for (let x0 = pitch / 2; x0 < d.beam / 2 - 0.15; x0 += pitch) {
        for (const side of [-1, 1]) {
          const a: THREE.Vector3[] = [];
          const b: THREE.Vector3[] = [];
          for (let i = 0; i <= n; i++) {
            const z = -L / 2 + 0.3 + ((L - 0.6) * i) / n;
            const dh = h.deckHalf(z);
            const x = Math.min(x0, Math.max(0, dh - 0.12));
            const y = h.deck(z) - camber * (x / Math.max(dh, 0.05)) ** 2 + 0.004;
            a.push(new THREE.Vector3(side * x - 0.006, y, z));
            b.push(new THREE.Vector3(side * x + 0.006, y, z));
          }
          // Facing up: band() winds by ±x; an up face is wound from a (−x) to b (+x) along +z.
          const pos: number[] = [];
          for (let i = 0; i < n; i++) {
            const [p, q, r, t] = [a[i]!, b[i]!, a[i + 1]!, b[i + 1]!];
            pos.push(p.x, p.y, p.z, r.x, r.y, r.z, q.x, q.y, q.z, q.x, q.y, q.z, r.x, r.y, r.z, t.x, t.y, t.z);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.computeVertexNormals();
          kit.add(g, VMAT.paint, c);
        }
      }
    }
    if (o.hatch) {
      const t = o.hatch;
      const w = t.w ?? 0.7;
      const l = t.l ?? 0.6;
      const y = h.deck(t.z);
      kit.box(w + 0.08, 0.12, l + 0.08, VMAT.paint, t.colour, 0, y + 0.06, t.z);
      kit.box(w, 0.05, l, VMAT.paint, shade(t.colour, 1.25), 0, y + 0.145, t.z);
    }
    if (o.cleats !== false) {
      const metal = o.metal ?? BRONZE;
      // Cleats at the bow and the quarters, a fairlead each side of the stem.
      for (const z of [-L / 2 + 0.55, L / 2 - 0.6]) {
        for (const side of [-1, 1]) {
          const x = side * Math.max(0.15, h.deckHalf(z) - 0.18);
          const y = h.deck(z) + 0.03;
          kit.box(0.08, 0.07, 0.3, VMAT.paint, metal, x, y, z);
        }
      }
      const fz = -L / 2 + 0.25;
      for (const side of [-1, 1]) kit.box(0.08, 0.08, 0.2, VMAT.paint, metal, side * Math.max(0.1, h.half(fz) - 0.06), h.sheer(fz) + 0.04, fz);
      // (the lead) No band down the stem: drawn as one straight rod from the stem head to the waterline it stood off a
      // raked or a spoon bow like a pole into the water ahead of her (my own pictures of 16 December).
    }
  });
}
