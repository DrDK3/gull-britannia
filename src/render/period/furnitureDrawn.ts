/**
 * Gull Britannia (agent things; the tenth review, B-21: "street furniture lettering is black blocks; the pillar box
 * without a cap or an aperture; the bin open at the bottom"): the street furniture a player walks up to, as it is
 * drawn. What the bake measures is ./furniture.ts's own plainer pieces, which do not change (`furnitureGeometry(id,
 * false, 'solid')`): so everything here keeps inside their outline and to their heights, a cap or a sign's plate where
 * theirs is, and nothing here is ever a reason to bake. Frame: x across, y up from the ground, the front at −z.
 *
 * No royal cipher and no crown (the rule of docs/1967/wheels.md): the pillar box's door and the lamp box's have a
 * plain raised panel where one would be.
 */
import * as THREE from 'three';
import { FURNITURE_COLOUR as C } from './furniture';
import type { Part } from './geom';
import { lettering, mix, sweep, type P3 } from './smallShapes';

type Role = Part['role'];
const P = (geo: THREE.BufferGeometry, colour: number, role: Role = 'trim'): Part => ({ geo, role, colour });
const cyl = (r1: number, r0: number, y0: number, y1: number, seg: number, open = false) => new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, open).translate(0, (y0 + y1) / 2, 0);
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (path: P3[], r: number, seg = 4, caps = false) => sweep(path, () => r, seg, { caps });
const round = (pts: [number, number][], seg: number) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** Words facing the front, their middle at (x, y, z). */
const words = (text: string, h: number, x: number, y: number, z: number, w = 0.17, widest = Infinity) => lettering(text, h, w, widest).rotateY(Math.PI).translate(x, y, z);

/** The pillar box of the usual pattern: black foot, the drum, the beaded collar, the overhanging cap; the aperture under its hood, the plate with the hours, the door with its hinges and lock. */
function pillar(): Part[] {
  const red = C.pillarRed;
  const dark = mix(red, 0x200606, 0.35);
  const R = 0.26;
  const out: Part[] = [
    P(round([[0, 0], [0.29, 0], [0.288, 0.17], [0.272, 0.2], [R, 0.2]], 14), 0x17181a),
    P(cyl(R, R, 0.2, 1.42, 18, true), red),
    // The collar in two mouldings, the cap's underside, its rim, and the shallow crown.
    P(round([[R, 1.4], [0.272, 1.415], [0.262, 1.44], [0.3, 1.462], [0.3, 1.5], [0.276, 1.535], [0.2, 1.596], [0, 1.63]], 18), red),
  ];
  // The aperture, a dark mouth under a cast hood, set in a raised frame.
  const face = (w: number, h: number, y: number, t: number, z = R) => {
    const g = new THREE.BoxGeometry(w, h, 0.02, w > 0.2 ? 5 : 3, 1, 1).translate(0, y, 0);
    const p = g.getAttribute('position');
    // Bent round the drum.
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) / z;
      const r = z + (p.getZ(i) > 0 ? t : -0.01);
      p.setXYZ(i, Math.sin(a) * r, p.getY(i), -Math.cos(a) * r);
    }
    // (The bend turns it to face −z: its faces are turned about with it.)
    const ix = g.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, a);
    }
    g.computeVertexNormals();
    return g;
  };
  out.push(P(face(0.3, 0.1, 1.31, 0.012), red), P(face(0.25, 0.042, 1.305, 0.0135), 0x0c0c0d, 'black'), P(face(0.29, 0.016, 1.342, 0.03), red));
  // The enamel plate: the hours of collection, ruled; the tab over it.
  out.push(P(face(0.17, 0.15, 1.12, 0.012), dark), P(face(0.15, 0.13, 1.12, 0.015), 0xf1efe6));
  for (let i = 0; i < 4; i++) out.push(P(face([0.11, 0.12, 0.09, 0.115][i]!, i ? 0.007 : 0.013, 1.163 - i * 0.026, 0.0165), 0x24262a));
  // The door: its edge all round, a plain panel where a cipher would be, two hinges, the lock.
  for (const y of [0.29, 1.225]) out.push(P(face(0.37, 0.012, y, 0.006), dark));
  for (const s of [-1, 1]) {
    const a = (s * 0.185) / R;
    out.push(P(new THREE.BoxGeometry(0.012, 0.935, 0.014).translate(0, 0.757, -R).rotateY(-a), dark));
  }
  out.push(P(face(0.15, 0.17, 0.86, 0.006), mix(red, 0xffffff, 0.06)), P(face(0.3, 0.035, 0.68, 0.007), mix(red, 0xffffff, 0.06)));
  for (const y of [0.45, 1.05]) out.push(P(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6).translate(0, y, -R - 0.004).rotateY(0.7), red));
  out.push(P(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 8).rotateX(Math.PI / 2).translate(0, 0.76, -R - 0.004).rotateY(-0.52), 0xb39a52, 'chrome'));
  return out;
}

/** The lamp box on its post: a round-topped case under a hood, the slot, the plate, the clips to the post. */
function lampbox(): Part[] {
  const red = C.pillarRed;
  const dark = mix(red, 0x200606, 0.35);
  const top = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 14, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.32, 1).translate(0, 1.522, 0);
  const out: Part[] = [P(cyl(0.05, 0.05, 0, 1.08, 8), C.castIron), P(cyl(0.075, 0.09, 0, 0.1, 8), C.castIron), P(box(0.36, 0.46, 0.24, 0, 1.292, 0), red), P(top, red)];
  out.push(P(box(0.38, 0.02, 0.27, 0, 1.512, -0.004), dark), P(box(0.22, 0.032, 0.012, 0, 1.45, -0.119), 0x0c0c0d, 'black'), P(box(0.25, 0.012, 0.03, 0, 1.474, -0.128), red));
  out.push(P(box(0.3, 0.3, 0.008, 0, 1.25, -0.12), mix(red, 0xffffff, 0.05)), P(box(0.13, 0.1, 0.006, 0, 1.33, -0.127), 0xf1efe6));
  for (let i = 0; i < 3; i++) out.push(P(box([0.08, 0.09, 0.06][i]!, 0.007, 0.004, 0, 1.36 - i * 0.026, -0.13), 0x24262a));
  out.push(P(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 7).rotateX(Math.PI / 2).translate(0.12, 1.22, -0.127), 0xb39a52, 'chrome'));
  return out;
}

/** The litter basket: flat green straps between two hoops, a dished floor, clipped to its post, with the day's litter in it. */
function bin(): Part[] {
  const g = C.green;
  const z = -0.24;
  const at = (geo: THREE.BufferGeometry) => geo.translate(0, 0, z);
  const out: Part[] = [P(cyl(0.04, 0.04, 0, 1.1, 8), g), P(new THREE.SphereGeometry(0.042, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.2, 1).translate(0, 1.095, 0), g)];
  const [y0, y1, r0, r1] = [0.6, 1.1, 0.18, 0.22];
  for (let i = 0; i < 14; i++) {
    // A strap is seen from both sides, and too thin to have edges.
    const strap = (turn: number) => new THREE.PlaneGeometry(0.036, y1 - y0).rotateY(turn).rotateX(Math.atan2(r1 - r0, y1 - y0)).translate(0, (y0 + y1) / 2, (r0 + r1) / 2 - turn * 0.0005).rotateY((i / 14) * Math.PI * 2);
    out.push(P(at(strap(0)), g), P(at(strap(Math.PI)), g));
  }
  out.push(P(at(new THREE.TorusGeometry(r1 - 0.002, 0.011, 3, 14).rotateX(Math.PI / 2).translate(0, y1 - 0.012, 0)), g));
  for (const [y, r, t] of [[0.85, 0.203, 0.02], [y0 + 0.015, r0 + 0.004, 0.03]] as const) for (const s of [1, -1]) out.push(P(at(cyl(r, r, y - t / 2, y + t / 2, 14, true).scale(s, 1, 1)), g));
  out.push(P(at(cyl(0.18, 0.17, y0 - 0.006, y0 + 0.006, 8)), g));
  // Two clips to the post.
  for (const y of [0.7, 1.02]) out.push(P(box(0.06, 0.03, 0.05, 0, y, -0.045), 0x24362a));
  // What is in it: a crumpled bill, a chip paper, a bag, a bottle.
  const ball = (r: number, x: number, y: number, dz: number, hex: number) => out.push(P(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.8, 1).translate(x, y, z + dz), hex, 'load'));
  ball(0.09, -0.06, 0.86, 0.04, 0xe8e2d0);
  ball(0.08, 0.07, 0.88, -0.05, 0xcfc4a2);
  ball(0.075, 0.03, 0.8, 0.08, 0xb99566);
  out.push(P(new THREE.CircleGeometry(0.19, 8).rotateX(-Math.PI / 2).translate(0, 0.8, z), 0x9a927c, 'load'));
  out.push(P(round([[0.03, 0], [0.03, 0.13], [0.012, 0.17], [0.012, 0.21]], 5).rotateZ(0.45).translate(0.02, 0.86, z - 0.06), 0x3a5a3a, 'glass'));
  return out;
}

/** The newsagent's A-board: two frames of round bar hinged at the top, the boards the bills are pasted to, feet, a stay each side. */
function placard(): Part[] {
  const iron = C.castIron;
  const out: Part[] = [];
  for (const s of [-1, 1]) {
    const lean = (y: number, x: number, off = 0): P3 => [x, y, s * (0.26 - 0.24 * y + off)];
    // The bills hang at 0.14 m from the middle where they are 0.52 m up (./furniture.ts placardSheet): the board is behind them.
    out.push(P(new THREE.BoxGeometry(0.58, 0.86, 0.012).rotateX(s * -0.25).translate(0, 0.52, s * 0.124), 0x33302a, 'load'));
    for (const x of [-0.3, 0.3]) out.push(P(rod([lean(0, x), lean(1, x)], 0.0095, 5, true), iron));
    for (const y of [0.075, 0.955]) out.push(P(rod([lean(y, -0.3), lean(y, 0.3)], 0.008, 4), iron));
    for (const x of [-0.22, 0.22]) out.push(P(box(0.05, 0.03, 0.02, x, 0.935, s * (0.26 - 0.24 * 0.935)), 0x9a9d9a, 'chrome'));
  }
  for (const x of [-0.3, 0.3]) out.push(P(rod([[x, 0.3, 0.188], [x, 0.27, 0], [x, 0.3, -0.188]], 0.004, 3), iron), P(cyl(0.016, 0.016, -0.02, 0.02, 6).rotateZ(Math.PI / 2).translate(x, 0.985, 0), iron));
  return out;
}

/** The bus stop: the flag with its two words on both sides, the timetable in its frame, a capped post. */
function busstop(): Part[] {
  const out: Part[] = [P(cyl(0.035, 0.04, 0, 2.57, 8), C.green), P(new THREE.SphereGeometry(0.04, 8, 4).translate(0, 2.565, 0), C.green), P(cyl(0.06, 0.075, 0, 0.12, 8), C.green)];
  out.push(P(box(0.026, 0.32, 0.46, 0, 2.38, -0.25), 0xe6dcbc));
  for (const y of [2.225, 2.535]) out.push(P(box(0.034, 0.014, 0.46, 0, y, -0.25), C.green));
  for (const s of [-1, 1]) {
    const side = (g: THREE.BufferGeometry) => g.rotateY((s * Math.PI) / 2).translate(s * 0.0145, 0, -0.25);
    out.push(P(side(lettering('BUS', 0.13, 0.19).translate(0, 2.44, 0)), C.green), P(side(lettering('STOP', 0.095, 0.18).translate(0, 2.3, 0)), C.green));
    // The timetable: ruled columns under a heading.
    const sheet = (g: THREE.BufferGeometry) => g.rotateY((s * Math.PI) / 2).translate(s * 0.0235, 0, -0.18);
    out.push(P(sheet(new THREE.PlaneGeometry(0.17, 0.02).translate(0, 1.69, 0)), 0x24262a));
    for (let i = 0; i < 6; i++) for (const x of [-0.06, 0.0, 0.055]) if ((i * 3 + x * 50) % 4 > -2.5) out.push(P(sheet(new THREE.PlaneGeometry(0.036, 0.008).translate(x, 1.65 - i * 0.036, 0)), 0x55585c));
  }
  out.push(P(box(0.04, 0.42, 0.3, 0, 1.55, -0.18), C.green), P(box(0.046, 0.34, 0.24, 0, 1.55, -0.18), 0xf1efe6, 'white'));
  for (const y of [1.72, 1.4]) out.push(P(box(0.03, 0.03, 0.06, 0, y, -0.035), C.green));
  return out;
}

/** A post in black and white bands, or plain, with a cap and a foot. */
function post(h: number, colour: number, banded: boolean): Part[] {
  const out: Part[] = [];
  if (banded) for (let i = 0; i < Math.round(h / 0.3); i++) out.push(P(cyl(0.038, 0.038, i * 0.3, (i + 1) * 0.3, 8, true), i % 2 ? C.sign : C.castIron));
  else out.push(P(cyl(0.038, 0.038, 0, h, 8), colour));
  if (banded) out.push(P(new THREE.CircleGeometry(0.038, 8).rotateX(-Math.PI / 2).translate(0, h, 0), C.sign));
  return out;
}
/** A triangle, point up, of circumradius `r` with its corners rounded off, `t` thick, facing the front at `z`. */
function triangle(r: number, y: number, z: number, t: number, hole = 0): THREE.BufferGeometry {
  const ring = (q: number, cut: number): THREE.Vector2[] => [0, 1, 2].flatMap((i) => {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    return [-1, 0, 1].map((s) => new THREE.Vector2(Math.cos(a + s * cut) * q * (s ? 0.955 : 0.965), Math.sin(a + s * cut) * q * (s ? 0.955 : 0.965)));
  });
  const s = new THREE.Shape(ring(r, 0.075));
  if (hole) s.holes.push(new THREE.Path(ring(hole, 0.05)));
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, y, z);
}

/** The Worboys pattern (1965): a red-bordered triangle, the "other danger" mark, and a plate under it. */
function signNew(): Part[] {
  const r = 0.75 / Math.sqrt(3);
  const out = [...post(2.2, 0x7d8285, false), P(triangle(r, 2, -0.062, 0.024), C.signRed), P(triangle(r * 0.74, 1.992, -0.068, 0.01), C.sign)];
  out.push(P(new THREE.CylinderGeometry(0.03, 0.017, 0.2, 7).scale(1, 1, 0.25).translate(0, 2.045, -0.07), 0x17181a, 'black'), P(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 8).rotateX(Math.PI / 2).translate(0, 1.89, -0.072), 0x17181a, 'black'));
  out.push(P(box(0.5, 0.18, 0.016, 0, 1.55, -0.05), 0x17181a), P(box(0.482, 0.162, 0.016, 0, 1.55, -0.052), C.sign), P(words('SLOW', 0.1, 0, 1.55, -0.0612, 0.17, 0.4), 0x17181a, 'black'));
  for (const y of [2.12, 1.86, 1.55]) out.push(P(box(0.1, 0.03, 0.02, 0, y, -0.034), 0x7d8285));
  return out;
}

/** The pattern before it: the hollow red triangle over a plate with its symbol, and the words, on a banded post. */
function signOld(): Part[] {
  const r = 0.55 / Math.sqrt(3);
  const ink = 0x17181a;
  const out = [...post(2.4, C.castIron, true), P(triangle(r, 2.42, -0.062, 0.024, r * 0.68), C.signRed)];
  out.push(P(box(0.46, 0.46, 0.02, 0, 1.86, -0.05), ink), P(box(0.44, 0.44, 0.02, 0, 1.86, -0.052), C.sign));
  out.push(P(box(0.07, 0.32, 0.008, 0, 1.86, -0.064), ink, 'black'), P(box(0.28, 0.06, 0.008, 0, 1.88, -0.064), ink, 'black'));
  out.push(P(box(0.5, 0.17, 0.02, 0, 1.5, -0.05), ink), P(box(0.485, 0.155, 0.02, 0, 1.5, -0.052), C.sign), P(words('CROSS', 0.055, 0, 1.538, -0.0632, 0.18), ink, 'black'), P(words('ROADS', 0.055, 0, 1.464, -0.0632, 0.18), ink, 'black'));
  for (const y of [2.32, 1.86, 1.5]) out.push(P(box(0.1, 0.03, 0.02, 0, y, -0.034), C.castIron));
  return out;
}

/**
 * The fingerpost. The garrison has painted out where the arms go, for security, and left how far: the miles are
 * readable, the names are a band of its green paint (decision D236).
 */
function fingerpost(): Part[] {
  const out: Part[] = [P(cyl(0.058, 0.072, 0, 2.7, 10), C.sign), P(new THREE.SphereGeometry(0.08, 10, 6).translate(0, 2.78, 0), C.sign), P(cyl(0.085, 0.095, 0, 0.35, 10), 0x17181a)];
  const arms: [number, number, string][] = [[2.4, 0.4, '2'], [2.15, -1.2, '1/4'], [1.9, 2.3, '7']];
  for (const [y, a, miles] of arms) {
    const at = (g: THREE.BufferGeometry) => g.rotateY(a).translate(0, y, 0);
    // An arm with a pointed end, black edge, and two clamps on the post.
    const s = new THREE.Shape([[0.055, -0.072], [0.85, -0.072], [0.922, 0], [0.85, 0.072], [0.055, 0.072]].map(([x, z]) => new THREE.Vector2(x, z)));
    out.push(P(at(new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: false }).translate(0, 0, -0.012)), C.sign));
    out.push(P(at(cyl(0.074, 0.074, -0.075, 0.075, 10)), C.sign));
    for (const f of [0, 1]) {
      const face = (g: THREE.BufferGeometry, t: number) => at(g.rotateY(f * Math.PI).translate(0, 0, (f ? -1 : 1) * (0.0125 + t)));
      const mid = f ? -1 : 1;
      out.push(P(face(new THREE.PlaneGeometry(0.46, 0.108).translate(mid * 0.36, 0, 0), 0.001), 0x5a6a4a, 'load'));
      // (The brush ran on at one end.)
      out.push(P(face(new THREE.PlaneGeometry(0.05, 0.05).translate(mid * 0.36 + 0.25, -0.02, 0), 0.0008), 0x5a6a4a, 'load'));
      out.push(P(face(lettering(miles, 0.088, 0.18).translate(mid * 0.72, 0, 0), 0.0015), 0x17181a, 'black'));
    }
  }
  return out;
}

/** What each kiosk has beyond ./furniture.ts's: the door's frame, handle and hinges, a kick plate, and the ventilation slots over the glass. */
export function kioskTrim(): Part[] {
  const red = C.kioskRed;
  const f = -0.455;
  const out: Part[] = [];
  // The door is the front: its stiles stand proud, with a cupped handle on the left and three hinges on the right.
  for (const s of [-1, 1]) out.push(P(box(0.05, 1.86, 0.018, s * 0.335, 1.18, f + 0.018), mix(red, 0xffffff, 0.04)));
  out.push(P(box(0.62, 0.05, 0.018, 0, 2.05, f + 0.018), mix(red, 0xffffff, 0.04)), P(box(0.03, 0.15, 0.03, -0.335, 1.12, f - 0.004), 0xb8b8b0, 'chrome'));
  for (const y of [0.5, 1.2, 1.9]) out.push(P(box(0.02, 0.09, 0.02, 0.372, y, f + 0.006), red));
  for (let k = 0; k < 4; k++) {
    const turn = (g: THREE.BufferGeometry) => g.rotateY((k * Math.PI) / 2);
    // The moulding under the head and the foot's.
    out.push(P(turn(box(0.86, 0.022, 0.016, 0, 2.075, f - 0.002)), red), P(turn(box(0.88, 0.02, 0.016, 0, 0.325, f - 0.002)), red));
  }
  return out;
}

/** The telegraph pole: weathered at the head, two arms, eight white insulators on their pins. (43 of them: as few triangles as show.) */
function pole(): Part[] {
  const out: Part[] = [P(round([[0.13, 0], [0.1, 8.97], [0, 9]], 7), C.creosote)];
  for (const y of [8.5, 7.9]) {
    out.push(P(box(1.4, 0.09, 0.09, 0, y, 0), C.creosote));
    for (const x of [-0.6, -0.3, 0.3, 0.6]) out.push(P(new THREE.ConeGeometry(0.045, 0.11, 5, 1, true).translate(x, y + 0.095, 0), 0xf1efe6, 'white'));
  }
  return out;
}

/** The pieces drawn otherwise than ./furniture.ts measures them. */
export const DRAWN: Partial<Record<string, () => Part[]>> = { pillar, lampbox, bin, placard, busstop, signNew, signOld, fingerpost, pole };
