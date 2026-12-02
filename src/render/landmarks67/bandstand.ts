import * as THREE from 'three';
import type { Kit } from '../landmarks';

/**
 * The bandstand in Royal Avenue Gardens, Dartmouth (late 19th century; Grade II, Historic England 1197506 as on
 * British Listed Buildings; docs/1967/landmarks.md §13): octagonal, eight slender cast-iron columns with small
 * capitals on a raised plinth about 6.5 m across, a low truncated-pyramid lead roof over a boarded ceiling, an
 * octagonal cast-iron dome with a pinnacle on top, a continuous iron balustrade open at the steps on the south-west,
 * and part-glazed timber screens on two sides. Drawn on the data's one round footprint there; heights and the
 * ironwork's dark green are estimates (E).
 */
export const BANDSTAND = { at: [-305.8, 451.8] as [number, number], radius: 3.25 };

const C = {
  plinth: 0xb5aa98,
  step: 0xa39b8e,
  iron: 0x2f4637,
  lead: 0x6f7a78,
  ceiling: 0xefece2,
  screen: 0x6b5a45,
  glass: 0x5b6c76,
  floor: 0x5a5856,
};

/** Builds it into `kit`, standing on the ground `ground` (m ODN) at its centre. */
export function buildBandstand(kit: Kit, centre: readonly [number, number], ground: number): void {
  const [ce, cn] = centre;
  const R = BANDSTAND.radius;
  const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(ce + x, y, -(cn + z));
  // Octagons are drawn with a flat side facing the steps (south-west, bearing 225°): turn by 22.5° + 225°.
  const turn = ((225 + 22.5) * Math.PI) / 180;
  const oct = (r: number, h: number, y: number, hex: number, rTop = r) =>
    kit.add(new THREE.CylinderGeometry(rTop, r, h, 8, 1).rotateY(turn).translate(0, h / 2, 0), at(0, y, 0), hex);
  const plinthTop = ground + 1.1;
  oct(R, plinthTop - ground + 0.4, ground - 0.4, C.plinth);
  oct(R + 0.08, 0.12, plinthTop - 0.12, C.step);
  oct(R - 0.05, 0.04, plinthTop, C.floor);
  // The granite steps up to the opening on the south-west.
  const sw = (225 * Math.PI) / 180;
  for (let k = 0; k < 4; k++) {
    const d = R + 0.3 + (3 - k) * 0.32;
    const box = new THREE.BoxGeometry(1.6, 0.275 * (k + 1), 0.32).translate(0, (0.275 * (k + 1)) / 2, 0).rotateY(-sw);
    kit.add(box, at(Math.sin(sw) * d, ground, Math.cos(sw) * d), C.step);
  }
  // Columns at the corners, with small capitals and bases.
  const colR = R - 0.25;
  const colH = 2.75;
  const corner = (k: number) => {
    const a = turn + (k * Math.PI) / 4;
    // Cylinder geometry's corner k sits at angle a about +y in three.js: x = sin a, z = cos a.
    return [Math.sin(a) * colR, Math.cos(a) * colR] as const;
  };
  for (let k = 0; k < 8; k++) {
    const [x, z] = corner(k);
    kit.add(new THREE.CylinderGeometry(0.06, 0.07, colH, 8).translate(0, colH / 2, 0), new THREE.Matrix4().makeTranslation(ce + x, plinthTop, -cn + z), C.iron);
    kit.add(new THREE.BoxGeometry(0.2, 0.14, 0.2).translate(0, 0.07, 0), new THREE.Matrix4().makeTranslation(ce + x, plinthTop + colH - 0.1, -cn + z), C.iron);
    kit.add(new THREE.BoxGeometry(0.18, 0.18, 0.18).translate(0, 0.09, 0), new THREE.Matrix4().makeTranslation(ce + x, plinthTop, -cn + z), C.iron);
  }
  // The balustrade: a top rail and balusters round seven sides (open at the steps), ball finials at the gate posts.
  for (let k = 0; k < 8; k++) {
    const [x0, z0] = corner(k);
    const [x1, z1] = corner((k + 1) % 8);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    // Which side faces the steps (its middle nearest the south-west).
    const bearing = Math.atan2(mx, -mz);
    const off = Math.abs(((bearing - sw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    if (off < 0.3) {
      for (const [x, z] of [corner(k), corner((k + 1) % 8)]) kit.add(new THREE.SphereGeometry(0.1, 8, 6), new THREE.Matrix4().makeTranslation(ce + x * 0.97, plinthTop + 1.05, -cn + z * 0.97), C.iron);
      continue;
    }
    const rail = (y: number, h: number) => kit.add(new THREE.BoxGeometry(0.05, h, len).rotateY(yaw), new THREE.Matrix4().makeTranslation(ce + mx, plinthTop + y, -cn + mz), C.iron);
    rail(0.95, 0.06);
    rail(0.12, 0.05);
    for (let j = 1; j < 9; j++) {
      const f = j / 9;
      kit.add(new THREE.BoxGeometry(0.025, 0.82, 0.025), new THREE.Matrix4().makeTranslation(ce + x0 + (x1 - x0) * f, plinthTop + 0.54, -cn + z0 + (z1 - z0) * f), C.iron);
    }
    // The part-glazed timber screens on the two sides away from the steps (north-east and east, E).
    if (off > Math.PI * 0.8) {
      kit.add(new THREE.BoxGeometry(0.06, 1.4, len - 0.2).rotateY(yaw), new THREE.Matrix4().makeTranslation(ce + mx * 0.98, plinthTop + 1.0 + 0.7, -cn + mz * 0.98), C.screen);
      kit.add(new THREE.BoxGeometry(0.07, 0.9, len - 0.5).rotateY(yaw), new THREE.Matrix4().makeTranslation(ce + mx * 0.98, plinthTop + 1.25 + 0.7, -cn + mz * 0.98), C.glass);
    }
  }
  // The ceiling and the roof: a frieze, a low truncated pyramid of lead, the octagonal dome with a pinnacle.
  const eaves = plinthTop + colH;
  oct(R + 0.05, 0.3, eaves, C.iron);
  oct(R - 0.1, 0.02, eaves - 0.02, C.ceiling);
  kit.add(new THREE.CylinderGeometry(0.75, R + 0.35, 1.0, 8, 1).rotateY(turn).translate(0, 0.5, 0), at(0, eaves + 0.3, 0), C.lead);
  kit.add(new THREE.CylinderGeometry(0.62, 0.68, 0.45, 8).rotateY(turn).translate(0, 0.22, 0), at(0, eaves + 1.3, 0), C.iron);
  kit.add(new THREE.SphereGeometry(0.66, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateY(turn), at(0, eaves + 1.75, 0), C.lead);
  kit.add(new THREE.ConeGeometry(0.08, 0.9, 6).translate(0, 0.45, 0), at(0, eaves + 2.35, 0), C.iron);
  kit.add(new THREE.SphereGeometry(0.09, 6, 4), at(0, eaves + 2.35, 0), C.iron);
}
