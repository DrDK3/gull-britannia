import * as THREE from 'three';
import { arcStrip, rod } from './cycles';
import { Kit, bodyShape, polyShape, type Role } from './geom';
import { cutOpen, flatPane, markPane, windowed, type Cab } from './inside'; // (windscreen)

/** Gull Britannia: (windscreen) the Land Rover's cab under its tilt. */
export const LANDROVER_CAB: Cab = { L: 3.62, z0: 1.28, z1: 2.16, half: 0.73, deck: () => 1.1, floor: 0.6, roof: 1.93, drive: 1, bulkhead: true, head: [1.27, 1.55] };
import { loftProfile, roadDirt, spanAt } from './loft';

/**
 * Gull Britannia: (craft3; O-68, review 10 B-22) the four plain vehicles of the street drawn as finely as its cars: the
 * farm's Land Rover (flat wings, the grille set back between them, a canvas tilt on hoops laced to the tub, the spare on
 * the bonnet), the dairy's electric float (an open cab, a canopy on stanchions, crates of bottles one can count), a
 * scooter (a pressed legshield running into the floor, engine cowls, a saddle), and a motorcycle combination (a
 * vertical twin in a tube frame on wire wheels, and a sidecar on a chassis of its own, clamped to the machine in four
 * places). No maker's name, badge or mark on any (CLAUDE.md rule 3); what each has is in docs/1967/wheels.md §12.
 *
 * These are the near drawing only: the plain forms in vehicles.ts are still what the solid shapes are measured from
 * and what is drawn far off (Kit.fine), so no parked or moving vehicle's solid moved. Frame as geom.ts.
 */

type P3 = readonly [x: number, y: number, zNose: number];

const LIMESTONE = 0xd6cfb6;
const FLOAT_ALLOY = 0xa9adad;
const BLACK_HIDE = 0x23211f;
const RED_HIDE = 0x6e2622;
const FOIL = [0xc9ccd0, 0xc9ccd0, 0xb8923a, 0xb23a2e] as const;

/** Rods through a run of points. */
function run(k: Kit, role: Role, pts: readonly P3[], r: number, seg = 6, colour?: number): void {
  for (let i = 1; i < pts.length; i++) rod(k, role, pts[i - 1]!, pts[i]!, r, seg, colour);
}

/** A round thing of radius r with closed ends, from a to b (a lamp's shell, a hub, a silencer). */
function drum(k: Kit, role: Role, a: P3, b: P3, r0: number, r1 = r0, seg = 10, colour?: number): void {
  const A = new THREE.Vector3(a[0], a[1], k.z(a[2]));
  const B = new THREE.Vector3(b[0], b[1], k.z(b[2]));
  const d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  k.add(role, g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), colour);
}

/**
 * A pressed sheet seen from both sides: `f(u, v)` gives a point (x, y, z from the nose) for u, v in 0…1; the second
 * skin lies `thick` behind the first along its normal. `back`: the second skin's own role (a lining).
 */
function sheet(k: Kit, role: Role, nu: number, nv: number, f: (u: number, v: number) => P3, thick = 0.006, back: Role = role, colour?: number, backColour = colour): void {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = f(i / nu, j / nv);
    pos.push(p[0], p[1], k.z(p[2]));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i;
    idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const b = g.clone();
  const p = b.getAttribute('position');
  const n = b.getAttribute('normal');
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) - n.getX(i) * thick, p.getY(i) - n.getY(i) * thick, p.getZ(i) - n.getZ(i) * thick);
    n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  b.setIndex(idx.map((_, i) => idx[i - (i % 3) + 2 - (i % 3)]!));
  k.add(role, g, colour);
  k.add(back, b, backColour);
}

/** A lofted piece turned inside out and drawn in a little: the lining one sees through an opening in it. */
function lining(g: THREE.BufferGeometry, inX: number, x0: number): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const p = src.getAttribute('position');
  const n = src.getAttribute('normal');
  const pos: number[] = [];
  const nor: number[] = [];
  for (let t = 0; t < p.count; t += 3) for (const i of [t, t + 2, t + 1]) {
    pos.push(x0 + (p.getX(i) - x0) * inX, p.getY(i) - n.getY(i) * 0.012, p.getZ(i) - n.getZ(i) * 0.012);
    nor.push(-n.getX(i), -n.getY(i), -n.getZ(i));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

/** A tyre lathed about its axle (its axis along x), standing at (x, r, zNose). */
function tyreRound(k: Kit, zNose: number, x: number, r: number, rim: number, hw: number, seg: number): void {
  const prof: [number, number][] = [[rim, -hw * 0.75], [r * 0.92, -hw], [r, -hw * 0.45], [r, hw * 0.45], [r * 0.92, hw], [rim, hw * 0.75]];
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), seg).rotateZ(-Math.PI / 2).rotateX(Math.PI / seg);
  k.add('tyre', g.translate(x, r, k.z(zNose)));
}

/** A small pressed wheel seen from both sides (the scooter's): tyre, a painted disc each side, a bright hub. */
function discWheel(k: Kit, zNose: number, x: number, r: number, hw: number, disc: number): void {
  const rim = r * 0.6;
  tyreRound(k, zNose, x, r, rim, hw, 18);
  for (const s of [-1, 1]) {
    k.add('steel', new THREE.CircleGeometry(rim, 16).rotateY((s * Math.PI) / 2).translate(x + s * hw * 0.6, r, k.z(zNose)), disc);
    drum(k, 'steel', [x + s * hw * 0.55, r, zNose], [x + s * hw * 0.95, r, zNose], r * 0.3, r * 0.2, 10);
  }
}

/** A motorcycle's wire wheel: a fat tyre, a chromed rim, a brake drum for its hub and spokes laced to it. */
function wireWheel(k: Kit, zNose: number, x: number, r: number, hw: number, spokes: number): void {
  const rim = r * 0.76;
  tyreRound(k, zNose, x, r, rim, hw, 20);
  // The rim's well: one band, seen from both sides through the spokes.
  const well = new THREE.LatheGeometry([[rim, -hw * 0.75], [rim * 0.93, 0], [rim, hw * 0.75]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), 20);
  k.add('chrome', well.rotateZ(-Math.PI / 2).translate(x, r, k.z(zNose)));
  drum(k, 'steel', [x - hw * 1.1, r, zNose], [x + hw * 1.1, r, zNose], r * 0.24, r * 0.24, 12);
  drum(k, 'black', [x - hw * 1.5, r, zNose], [x + hw * 1.5, r, zNose], 0.016, 0.016, 6);
  for (let i = 0; i < spokes; i++) {
    const th = ((i + 0.5) / spokes) * Math.PI * 2;
    const s = i % 2 ? 1 : -1;
    const lead = (i >> 1) % 2 ? 0.5 : -0.5;
    const at = (rr: number, a: number): [number, number] => [r + rr * Math.cos(a), zNose - rr * Math.sin(a)];
    const [y0, z0] = at(r * 0.235, th + lead);
    const [y1, z1] = at(rim * 0.94, th);
    rod(k, 'chrome', [x + s * hw * 0.8, y0, z0], [x, y1, z1], 0.0032, 3);
  }
}

/** A round lamp facing ahead or astern at (x, y): a shell behind it, a chrome rim and a domed lens. */
function lamp(k: Kit, role: 'light' | 'tail' | 'amber', x: number, y: number, zNose: number, r: number, dir: 1 | -1, shell = 0.05): void {
  const z = (d: number) => zNose - dir * d;
  drum(k, 'chrome', [x, y, z(-shell)], [x, y, z(0)], r * 0.8, r * 1.12, 10);
  const lens = new THREE.SphereGeometry(r, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1).rotateX(-dir * (Math.PI / 2));
  k.add(role, lens.translate(x, y, k.z(z(0))), role === 'light' ? 0xdfe5e6 : undefined);
}

// ------------------------------------------------------------------ the Land Rover

export function landRoverForm(k: Kit): void {
  const W = k.W;
  const r = 0.38;
  const axles = [0.65, 2.89] as const;
  // Chassis: two box rails swept up over the axles, cross-members, the axles with their differentials, leaf springs.
  for (const sx of [-1, 1]) {
    k.box('black', 0.08, 0.15, 3.42, sx * 0.36, 0.54, 1.83);
    for (const a of axles) k.strut('black', a - 0.5, 0.5, a + 0.5, 0.48, 0.06, 0.035, sx * 0.5);
  }
  for (const z of [0.14, 1.3, 2.2, 3.5]) k.box('black', 0.7, 0.1, 0.08, 0, 0.54, z);
  for (const [i, a] of axles.entries()) {
    drum(k, 'black', [-0.66, r, a], [0.66, r, a], 0.045, 0.045, 8);
    k.sphere('black', 0.13, 1, 1, 1, i ? 0 : -0.24, r, a, 8);
    for (const sx of [-1, 1]) k.box('black', 0.05, 0.12, 0.07, sx * 0.5, r + 0.06, a);
  }
  // The front wings: slab sides over the wheel, their tops flat, their fronts square.
  const wing = bodyShape([[0.085, 0.985], [1.24, 1.025]], 1.25, [axles[0]], r + 0.09, 0.56, { start: 0.08, noseY: 0.6, tailY: 0.7, smooth: false, archY: r });
  for (const sx of [-1, 1]) {
    const g = loftProfile(wing, { L: k.L, width: 0.4, x: sx * (W / 2 - 0.2), W, shoulder: 0.03, crown: 0.004, endRound: 0.03, step: 0.3, lean: true, dense: [[axles[0] - 0.5, axles[0] + 0.5]], fine: 0.1, under: true, caps: true, tint: roadDirt(0.56, axles, r) });
    k.add('body', g.get('body')!);
    k.add('black', g.get('under')!);
    k.add('body', g.get('cap')!);
    // The side light and the flasher in the wing's front, the rolled edge of its top, the wing's joint to the bulkhead.
    lamp(k, 'light', sx * (W / 2 - 0.16), 0.86, 0.07, 0.035, 1, 0.03);
    lamp(k, 'amber', sx * (W / 2 - 0.16), 0.75, 0.07, 0.035, 1, 0.03);
    k.box('trim', 0.012, 0.44, 0.014, sx * (W / 2 + 0.001), 0.79, 1.235);
  }
  // The bonnet, a hand over the wings, crowned; its latches; the strengthening rib round the spare's seat.
  const bonnet = loftProfile(polyShape([[0.13, 0.92], [0.13, 1.0], [1.24, 1.05], [1.24, 0.92]]), { L: k.L, width: 0.9, W, shoulder: 0.025, crown: 0.012, endRound: 0.04, step: 0.3, lean: true, caps: true });
  k.add('body', bonnet.get('body')!);
  k.add('body', bonnet.get('cap')!);
  for (const sx of [-1, 1]) k.box('trim', 0.02, 0.05, 0.09, sx * 0.455, 0.99, 0.42);
  // The grille's recess: the radiator panel stands back between the wings, a wire mesh in its middle, a lamp each side.
  k.box('body', 0.88, 0.5, 0.03, 0, 0.74, 0.215);
  k.box('black', 0.4, 0.4, 0.02, 0, 0.77, 0.195);
  for (let i = 0; i <= 7; i++) k.box('steel', 0.009, 0.4, 0.009, -0.2 + (i * 0.4) / 7, 0.77, 0.176);
  for (let i = 0; i <= 7; i++) k.box('steel', 0.4, 0.009, 0.009, 0, 0.57 + (i * 0.4) / 7, 0.18);
  for (const sx of [-1, 1]) lamp(k, 'light', sx * 0.318, 0.82, 0.17, 0.086, 1, 0.05);
  k.box('black', 0.8, 0.1, 0.02, 0, 0.53, 0.2);
  // The bumper: a galvanised channel across the rails' ends, the starting handle's hole, two bolts a side.
  k.box('steel', W - 0.1, 0.13, 0.035, 0, 0.53, 0.0, 0x8f9493);
  for (const y of [0.468, 0.592]) k.box('steel', W - 0.1, 0.008, 0.06, 0, y, 0.03, 0x8f9493);
  for (const sx of [-1, 1]) {
    k.box('black', 0.08, 0.1, 0.12, sx * 0.36, 0.53, 0.07);
    for (const dx of [-0.025, 0.025]) k.box('trim', 0.018, 0.018, 0.01, sx * 0.36 + dx, 0.53, -0.022);
  }
  // The spare lies on the bonnet on its dished seat, held by a clamp: a real tyre, its wheel and nuts.
  const zs = 0.68;
  const spare = new THREE.LatheGeometry([[0.2, 0.01], [0.3, 0], [0.34, 0.045], [0.34, 0.115], [0.3, 0.16], [0.2, 0.145]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
  k.add('tyre', spare.translate(0, 1.035, k.z(zs)));
  k.add('steel', new THREE.CircleGeometry(0.2, 18).rotateX(-Math.PI / 2).translate(0, 1.15, k.z(zs)), LIMESTONE);
  k.cyl('steel', 0.1, 0.075, 0.035, 'y', 0, 1.165, zs, 12, LIMESTONE);
  k.cyl('steel', 0.022, 0.022, 0.03, 'y', 0, 1.195, zs, 6);
  for (let i = 0; i < 5; i++) k.box('steel', 0.022, 0.02, 0.022, 0.13 * Math.sin((i * Math.PI * 2) / 5), 1.158, zs + 0.13 * Math.cos((i * Math.PI * 2) / 5));
  // The body behind the bulkhead: doors and tub in one line, the flanks rolled at the waist, the arch over the back wheel.
  const tub = bodyShape([[1.25, 1.1], [3.59, 1.1]], 3.6, [axles[1]], r + 0.09, 0.54, { start: 1.24, noseY: 0.7, tailY: 0.7, smooth: false, archY: r });
  const body = loftProfile(tub, { L: k.L, width: W - 0.01, W, shoulder: 0.06, crown: 0.004, tuck: 0.015, endRound: 0.025, step: 0.4, dense: [[axles[1] - 0.52, axles[1] + 0.52]], fine: 0.1, under: true, caps: true, tint: roadDirt(0.54, axles, r) });
  // (windscreen) Open under the tilt, as far as the wall behind the seats.
  k.add('body', cutOpen(body.get('body')!, LANDROVER_CAB.half, k.z(LANDROVER_CAB.z0), k.z(LANDROVER_CAB.z1), 1.0));
  k.add('black', body.get('under')!);
  k.add('body', body.get('cap')!);
  // The bulkhead's flaps under the screen, the screen's frame in two panes, its hinges, the wipers.
  for (const sx of [-1, 1]) {
    k.box('body', 0.52, 0.09, 0.02, sx * 0.34, 1.115, 1.222);
    k.box('trim', 0.5, 0.008, 0.024, sx * 0.34, 1.16, 1.22);
    k.add('glass', markPane(flatPane(0.66, 0.36, sx * 0.365, 1.36, k.z(1.23), 0), k.L, [1.23, 1.18], true));
    k.box('body', 0.055, 0.44, 0.05, sx * 0.735, 1.355, 1.24);
    k.box('steel', 0.04, 0.07, 0.03, sx * 0.76, 1.13, 1.215);
    rod(k, 'black', [sx * 0.22, 1.53, 1.215], [sx * 0.4, 1.28, 1.217], 0.006, 4);
  }
  k.box('body', 0.05, 0.38, 0.045, 0, 1.36, 1.235);
  for (const y of [1.17, 1.555]) k.box('body', 1.52, 0.05, 0.055, 0, y, 1.24);
  // Doors: shut lines, strap hinges, a sunk handle; over them the door tops, a frame with two sliding panes.
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 0.003);
    for (const z of [1.3, 2.05]) k.box('trim', 0.01, 0.46, 0.012, x, 0.8, z);
    k.box('trim', 0.01, 0.012, 0.75, x, 0.575, 1.675);
    for (const y of [0.68, 0.94]) k.box('steel', 0.02, 0.035, 0.16, x + sx * 0.004, y, 1.35);
    k.box('black', 0.012, 0.07, 0.12, x, 0.93, 1.95);
    k.box('steel', 0.02, 0.016, 0.1, x + sx * 0.008, 0.945, 1.95);
    const xt = sx * (W / 2 - 0.045);
    k.add('glass', markPane(flatPane(0.72, 0.4, xt, 1.35, k.z(1.675), sx < 0 ? -1 : 1), k.L, [1.23, 1.18], false));
    for (const y of [1.135, 1.565]) k.box('body', 0.03, 0.04, 0.76, xt, y, 1.675);
    for (const z of [1.31, 1.68, 2.04]) k.box('body', 0.03, 0.42, 0.035, xt, 1.35, z);
    // The galvanised capping along the tub's top and down its corner, and its rivets' line.
    k.box('steel', 0.05, 0.022, 1.52, sx * (W / 2 - 0.065), 1.095, 2.82, 0x8f9493);
    k.box('steel', 0.016, 0.5, 0.05, sx * (W / 2 - 0.008), 0.83, 3.565, 0x8f9493);
  }
  // The tilt: canvas over three hoops, sagging between them, drawn in at the top; windows in its sides and its back.
  const hoops = [1.3, 2.06, 2.82, 3.54] as const;
  const tilt = loftProfile(polyShape([[1.275, 1.08], [1.29, 1.9], [1.36, 1.965], [3.5, 1.965], [3.575, 1.9], [3.6, 1.08]]), {
    L: k.L, width: W - 0.08, W, shoulder: 0.13, crown: 0.045, topIn: 0.06, step: 0.19, endRound: 0.03, at: hoops, caps: true,
    warp: (v) => {
      let a: number = hoops[0], b: number = hoops[3];
      for (let i = 1; i < hoops.length; i++) if (v.z <= hoops[i]!) { a = hoops[i - 1]!; b = hoops[i]!; break; }
      const u = Math.max(0, Math.min(1, (v.z - a) / (b - a)));
      const sag = Math.sin(u * Math.PI);
      const high = Math.max(0, (v.y - 1.25) / 0.7);
      v.y -= sag * 0.028 * high;
      v.x -= Math.sign(v.x) * Math.min(Math.abs(v.x), sag * 0.018 * Math.min(1, high * 2));
    },
  });
  // (windscreen) Open behind the screen and beside the door tops' panes.
  const m = (z: number) => z + k.L / 2;
  const front = [(_x: number, _y: number, z: number) => 1.5 - m(z), (x: number) => 0.7 - x, (x: number) => 0.7 + x, (_x: number, y: number) => 1.54 - y];
  const sides = [-1, 1].map((sx) => [(x: number) => x * sx - W / 2 + 0.12, (_x: number, y: number) => y - 1.15, (_x: number, y: number) => 1.55 - y, (_x: number, _y: number, z: number) => m(z) - 1.325, (_x: number, _y: number, z: number) => 2.025 - m(z)]);
  for (const g of ['body', 'cap']) k.add('canvas', windowed(tilt.get(g)!, [front, ...sides]));
  const outline = polyShape([[1.275, 1.08], [3.6, 1.08], [3.6, 1.9], [1.29, 1.9]]).getPoints(1);
  if (spanAt(outline, 2.8)) for (const sx of [-1, 1]) {
    // A window laced into the side, hemmed; the cords down to the hooks under the capping; the hoop's ridge.
    k.box('canvas', 0.03, 0.34, 0.74, sx * (W / 2 - 0.054), 1.42, 2.82, 0x5f5b44);
    k.box('glass', 0.03, 0.26, 0.66, sx * (W / 2 - 0.05), 1.42, 2.82);
    for (let i = 0; i < 5; i++) {
      const z = 2.14 + i * 0.335;
      rod(k, 'cream', [sx * (W / 2 - 0.036), 1.18, z], [sx * (W / 2 + 0.004), 1.03, z + 0.05], 0.006, 3, 0xb9ab84);
      k.box('steel', 0.012, 0.03, 0.014, sx * (W / 2 + 0.002), 1.025, z + 0.05);
    }
  }
  // The back: the flap's hem and its two straps, a window in it, the tailgate with its chains and cotters.
  k.box('glass', 0.62, 0.24, 0.02, 0, 1.56, 3.6);
  k.box('canvas', 0.7, 0.32, 0.016, 0, 1.56, 3.597, 0x5f5b44);
  for (const sx of [-1, 1]) {
    k.box('canvas', 0.035, 0.76, 0.012, sx * 0.55, 1.46, 3.603, 0x4d4a36);
    k.box('steel', 0.045, 0.035, 0.014, sx * 0.55, 1.14, 3.61);
    k.box('trim', 0.012, 0.42, 0.012, sx * 0.62, 0.86, 3.6);
    run(k, 'steel', [[sx * 0.66, 1.04, 3.6], [sx * 0.69, 0.9, 3.625], [sx * 0.6, 0.76, 3.606]], 0.008, 4);
    k.box('steel', 0.14, 0.03, 0.016, sx * 0.4, 0.655, 3.605);
    lamp(k, 'tail', sx * 0.74, 0.82, 3.63, 0.034, -1, 0.04);
    lamp(k, 'amber', sx * 0.74, 0.72, 3.63, 0.034, -1, 0.04);
  }
  k.box('trim', 1.24, 0.012, 0.012, 0, 0.65, 3.6);
  // The rear cross-member with its drawbar, the mud flaps, the exhaust.
  k.box('black', W - 0.24, 0.13, 0.09, 0, 0.53, 3.58);
  k.box('steel', 0.2, 0.025, 0.14, 0, 0.5, 3.66, 0x6f7373);
  k.cyl('black', 0.02, 0.02, 0.1, 'y', 0, 0.53, 3.69, 8);
  for (const sx of [-1, 1]) k.box('black', 0.24, 0.26, 0.014, sx * (W / 2 - 0.23), 0.4, axles[1] + r + 0.1);
  run(k, 'black', [[0.3, 0.42, 1.2], [0.3, 0.42, 2.35], [0.62, 0.5, 2.55], [0.8, 0.46, 2.4]], 0.028, 6);
  drum(k, 'black', [0.3, 0.42, 1.6], [0.3, 0.42, 2.1], 0.07, 0.07, 10);
  k.box('black', 0.02, 0.1, 0.02, 0.3, 0.5, 1.9);
  // A round mirror on its arm on each front wing, as the farm fits them.
  for (const sx of [-1, 1]) {
    run(k, 'black', [[sx * (W / 2 - 0.1), 1.0, 0.95], [sx * (W / 2 - 0.02), 1.22, 0.98]], 0.009, 5);
    drum(k, 'black', [sx * (W / 2 - 0.02), 1.26, 0.965], [sx * (W / 2 - 0.02), 1.26, 0.995], 0.05, 0.062, 10);
    k.add('glass', new THREE.CircleGeometry(0.052, 10).translate(sx * (W / 2 - 0.02), 1.26, k.z(0.997)));
  }
  for (const a of axles) for (const sx of [-1, 1]) k.wheelForm(a, r, sx * (W - 0.26) / 2, 0.2, false, LIMESTONE);
  k.plate(-0.03, 0.66, true);
  for (const sx of [-1, 1]) k.box('black', 0.03, 0.12, 0.02, sx * 0.2, 0.62, -0.015);
  k.plate(3.62, 0.86, false, 0.36, 0.1, 5);
}

// ------------------------------------------------------------------ the milk float

/** A bottle's shoulder and its foil cap, over the crate's slats: five-sided, for they are seen by the score. */
function bottle(k: Kit, x: number, y: number, zNose: number, foil: number): void {
  const z = k.z(zNose);
  k.add('white', new THREE.CylinderGeometry(0.019, 0.05, 0.09, 5, 1, true).translate(x, y + 0.15, z));
  k.add('steel', new THREE.ConeGeometry(0.029, 0.022, 5, 1, true).translate(x, y + 0.202, z), foil);
}

/** A crate at (x, y its foot, z): a wire-bound box of slats, w × l, with `gone` of its twelve bottles taken. `full`: its bottles are under another crate. */
function crate(k: Kit, x: number, y: number, zNose: number, n: number, gone: number, buried: boolean): void {
  const w = 0.52;
  const l = 0.42;
  const wood = n % 3 === 0 ? 0x9a7a4c : n % 3 === 1 ? 0x8a6a40 : 0xa48555;
  for (const dy of [0.045, 0.2]) {
    if (dy < 0.1 || buried) {
      // Only its outer face can be seen: the lower slat, and both of a crate that has another on it.
      for (const s of [-1, 1]) {
        k.add('wood', new THREE.PlaneGeometry(l, 0.075).rotateY((s * Math.PI) / 2).translate(x + s * (w / 2), y + dy, k.z(zNose)), wood);
        k.add('wood', new THREE.PlaneGeometry(w, 0.075).rotateY(s > 0 ? 0 : Math.PI).translate(x, y + dy, k.z(zNose + s * (l / 2))), wood);
      }
      continue;
    }
    k.pairAt('wood', 0.014, 0.075, l, w / 2 - 0.007, x, y + dy, zNose, wood);
    for (const s of [-1, 1]) k.box('wood', w - 0.028, 0.075, 0.014, x, y + dy, zNose + s * (l / 2 - 0.007), wood);
  }
  if (buried) {
    // Seen only through the slats: the glass as one pale block.
    k.box('white', w - 0.05, 0.19, l - 0.05, x, y + 0.112, zNose, 0xd9d8d0);
    return;
  }
  // The bottles' bodies, seen only through the slats and between the shoulders, as one pale block as high as the lower slat.
  if (!gone) k.box('white', w - 0.05, 0.1, l - 0.05, x, y + 0.065, zNose, 0xd9d8d0);
  else k.box('wood', w - 0.03, 0.012, l - 0.03, x, y + 0.01, zNose, 0x5f4a30);
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.box('steel', 0.02, 0.245, 0.02, x + s * (w / 2 - 0.004), y + 0.1225, zNose + t * (l / 2 - 0.004), FLOAT_ALLOY);
  for (let i = gone; i < 12; i++) {
    bottle(k, x - 0.183 + (i % 4) * 0.122, y + (gone ? 0.005 : 0.018), zNose - 0.125 + Math.floor(i / 4) * 0.125, FOIL[(i * 7 + n * 3) % (n % 2 ? 2 : 4)]!);
  }
}

export function milkFloatForm(k: Kit): void {
  const W = k.W;
  const L = k.L;
  const r = 0.22;
  const axles = [0.55, 2.65] as const;
  // Chassis rails, the battery boxes slung each side between the axles, their lids and vents, the axles.
  k.pair('black', 0.08, 0.14, L - 0.3, 0.3, 0.38, L / 2);
  for (const sx of [-1, 1]) {
    k.box('body', 0.34, 0.24, 1.2, sx * 0.53, 0.34, 1.6);
    k.box('trim', 0.012, 0.012, 1.16, sx * 0.703, 0.43, 1.6);
    for (let i = 0; i < 6; i++) k.box('black', 0.012, 0.09, 0.02, sx * 0.702, 0.33, 1.2 + i * 0.16);
    k.box('steel', 0.018, 0.05, 0.03, sx * 0.706, 0.42, 1.6);
  }
  for (const a of axles) {
    drum(k, 'black', [-0.6, r, a], [0.6, r, a], 0.035, 0.035, 8);
    for (const sx of [-1, 1]) k.strut('black', a - 0.32, 0.31, a + 0.32, 0.31, 0.05, 0.03, sx * 0.3);
    for (const sx of [-1, 1]) k.box('black', 0.05, 0.1, 0.06, sx * 0.3, 0.27, a);
  }
  // The deck, its painted edge and a rubbing strip of alloy; planks across it.
  k.box('body', W, 0.1, L - 0.1, 0, 0.51, L / 2);
  k.pair('steel', 0.014, 0.03, L - 0.14, W / 2 + 0.004, 0.53, L / 2, FLOAT_ALLOY);
  k.box('wood', W - 0.04, 0.022, 2.52, 0, 0.571, 2.07, 0x7d6a4c);
  for (let i = 1; i < 12; i++) k.box('trim', W - 0.05, 0.004, 0.01, 0, 0.583, 0.82 + i * 0.21);
  // The cab: a rounded front with a dash behind it, open at the sides over a step, a bench against the bulkhead.
  // (The foot is no further aft than the front: a foot tucked under left a hole in the loft, and the plate fell into it.)
  const nose = loftProfile(polyShape([[0.02, 0.47], [0.02, 0.8], [0.05, 1.04], [0.1, 1.13], [0.24, 1.13], [0.24, 0.47]]), { L, width: W, W, shoulder: 0.05, crown: 0.02, tuck: 0.02, endRound: 0.09, step: 0.06, caps: true, under: true });
  k.add('body', nose.get('body')!);
  k.add('body', nose.get('cap')!);
  k.box('black', W - 0.12, 0.5, 0.02, 0, 0.82, 0.245);
  k.box('trim', W - 0.16, 0.02, 0.12, 0, 1.125, 0.27);
  // A moulded band across the front, painted cream, and a grab bar; no dairy's name.
  k.box('cream', W - 0.2, 0.05, 0.02, 0, 0.99, 0.036);
  k.box('steel', 0.62, 0.02, 0.02, 0, 0.72, 0.012);
  for (const sx of [-1, 1]) k.box('steel', 0.02, 0.02, 0.03, sx * 0.3, 0.72, 0.024);
  // The steering wheel on its column, the controller's box, the brake pedal.
  rod(k, 'black', [0.3, 0.66, 0.26], [0.3, 1.1, 0.42], 0.016, 6);
  const ring = new THREE.TorusGeometry(0.16, 0.011, 4, 16).rotateX(Math.PI / 2 - 0.35);
  k.add('black', ring.translate(0.3, 1.105, k.z(0.42)));
  for (const a of [0, 1, 2]) rod(k, 'black', [0.3, 1.1, 0.42], [0.3 + 0.155 * Math.cos(a * 2.1), 1.105 + 0.05 * Math.sin(a * 2.1), 0.42 + 0.145 * Math.sin(a * 2.1)], 0.006, 3);
  k.box('steel', 0.16, 0.12, 0.08, -0.2, 1.0, 0.28, FLOAT_ALLOY);
  k.box('black', 0.08, 0.02, 0.1, 0.3, 0.62, 0.3);
  k.box('seat', W - 0.24, 0.1, 0.3, 0, 0.86, 0.6, RED_HIDE);
  k.box('body', W - 0.28, 0.26, 0.26, 0, 0.69, 0.6);
  k.box('seat', W - 0.24, 0.3, 0.06, 0, 1.1, 0.755, RED_HIDE);
  for (let i = 1; i < 6; i++) k.box('trim', 0.008, 0.28, 0.01, -W / 2 + 0.12 + (i * (W - 0.24)) / 6, 1.1, 0.722);
  k.box('body', W - 0.04, 1.32, 0.03, 0, 1.22, 0.8);
  k.box('glass', 0.7, 0.3, 0.036, 0, 1.55, 0.8);
  // The screen in two panes between its posts, a wiper; the posts raked to the canopy.
  for (const sx of [-1, 1]) {
    k.box('glass', 0.6, 0.6, 0.012, sx * 0.325, 1.46, 0.11);
    k.strut('body', 0.11, 1.1, 0.11, 1.88, 0.05, 0.06, sx * (W / 2 - 0.045));
  }
  k.box('body', 0.035, 0.66, 0.03, 0, 1.46, 0.11);
  for (const y of [1.145, 1.775]) k.box('body', W - 0.1, 0.045, 0.035, 0, y, 0.11);
  rod(k, 'black', [0.34, 1.72, 0.095], [0.16, 1.44, 0.095], 0.007, 4);
  // The canopy: a crowned roof with rolled edges on round stanchions, bows under it, a gutter; its front a plain board.
  const roof = loftProfile(polyShape([[0.04, 1.86], [0.05, 1.93], [0.12, 1.972], [L - 0.12, 1.972], [L - 0.05, 1.93], [L - 0.04, 1.86]]), { L, width: W + 0.06, W: W + 0.06, shoulder: 0.045, crown: 0.02, endRound: 0.07, step: 0.6, under: true, caps: true });
  k.add('cream', roof.get('body')!);
  k.add('cream', roof.get('under')!, 0xcfc6a8);
  k.add('cream', roof.get('cap')!);
  for (const z of [0.95, 1.55, 2.15, 2.75]) k.box('body', W - 0.04, 0.03, 0.04, 0, 1.85, z);
  k.pair('body', 0.03, 0.06, L - 0.16, W / 2 + 0.012, 1.875, L / 2);
  for (const z of [0.83, 2.02, L - 0.12]) for (const sx of [-1, 1]) {
    rod(k, 'steel', [sx * (W / 2 - 0.035), 0.55, z], [sx * (W / 2 - 0.035), 1.87, z], 0.019, 8, FLOAT_ALLOY);
    k.cyl('steel', 0.036, 0.036, 0.02, 'y', sx * (W / 2 - 0.035), 0.57, z, 8, FLOAT_ALLOY);
  }
  // Rails to hold the load: a low one each side and across the tail.
  for (const sx of [-1, 1]) rod(k, 'steel', [sx * (W / 2 - 0.035), 0.74, 0.83], [sx * (W / 2 - 0.035), 0.74, L - 0.12], 0.011, 6, FLOAT_ALLOY);
  rod(k, 'steel', [-(W / 2 - 0.035), 0.74, L - 0.12], [W / 2 - 0.035, 0.74, L - 0.12], 0.011, 6, FLOAT_ALLOY);
  // The load: crates two abreast; the back two rows stood two high; one part sold, and the empties by the tail.
  let n = 0;
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
    const z = 1.08 + i * 0.47;
    const high = i >= 2 && !(i === 3 && sx > 0);
    crate(k, sx * 0.31, 0.585, z, n++, i === 0 && sx > 0 ? 5 : 0, high);
    if (high) crate(k, sx * 0.31, 0.835, z, n++, 0, false);
  }
  crate(k, -0.31, 0.585, 2.98, n, 8, false);
  // The lamps, side lights, bumper, plate; tail lamps on the deck's end; a hand bell's bracket of a horn.
  k.headlamps(0.02, 0.86, 0.5, 0.075);
  for (const sx of [-1, 1]) {
    lamp(k, 'light', sx * 0.62, 1.06, 0.045, 0.026, 1, 0.03);
    lamp(k, 'tail', sx * 0.6, 0.51, L - 0.03, 0.032, -1, 0.03);
    k.box('black', 0.22, 0.03, 0.3, sx * (W / 2 - 0.14), 0.44, 0.46);
  }
  k.box('black', W - 0.06, 0.09, 0.05, 0, 0.42, 0.02);
  for (const a of axles) for (const sx of [-1, 1]) k.wheelForm(a, r, sx * (W - 0.16) / 2, 0.14, false, LIMESTONE);
  k.plate(0.0, 0.58, true, 0.4, 0.1, 5);
  k.plate(L - 0.04, 0.51, false, 0.36, 0.1, 5);
}

// ------------------------------------------------------------------ the scooter

export function scooterForm(k: Kit): void {
  const r = 0.2;
  const zf = 0.3;
  const zr = 1.5;
  discWheel(k, zf, 0, r, 0.045, LIMESTONE);
  discWheel(k, zr, 0, r, 0.05, LIMESTONE);
  // The front mudguard, deep and domed, turning with the wheel; the fork leg down one side to the axle; its spring.
  arcStrip(k, 'body', zf, r, 0, r + 0.025, 0.15, 1.75, -1.35, 0.055);
  arcStrip(k, 'chrome', zf, r, 0, r + 0.08, 0.014, 1.2, -0.7, 0.006);
  run(k, 'body', [[0, 0.9, 0.455], [0.02, 0.44, 0.36], [0.075, 0.34, 0.35], [0.08, 0.2, 0.32]], 0.022, 8);
  drum(k, 'steel', [0.05, 0.2, 0.3], [0.1, 0.2, 0.3], 0.035, 0.03, 8);
  rod(k, 'black', [0.085, 0.21, 0.29], [0.075, 0.38, 0.4], 0.02, 8);
  // The legshield and floor, one pressing: narrow at the neck, full at the knee, bowed back at its edges, turning under
  // the feet into the floorboard; rolled edges in bright beading; four rubber strips on the floor.
  const path: [number, number, number][] = [[0.395, 0.985, 0.13], [0.42, 0.88, 0.185], [0.45, 0.72, 0.215], [0.48, 0.55, 0.22], [0.505, 0.42, 0.21], [0.555, 0.325, 0.2], [0.65, 0.292, 0.195], [0.85, 0.288, 0.19], [1.08, 0.292, 0.17]];
  const at = (u: number, v: number): P3 => {
    const t = v * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(t));
    const f = t - i;
    const [a, b] = [path[i]!, path[i + 1]!];
    const e = u * 2 - 1;
    const up = Math.max(0, 1 - v * 1.6);
    return [e * (a[2] + (b[2] - a[2]) * f), a[1] + (b[1] - a[1]) * f - (1 - up) * 0.012 * e * e, a[0] + (b[0] - a[0]) * f + 0.075 * e * e * Math.min(1, up * 2)];
  };
  sheet(k, 'body', 6, 14, at, 0.008);
  for (const u of [0, 1]) run(k, 'chrome', Array.from({ length: 11 }, (_, i) => at(u, i / 10)), 0.0075, 4);
  run(k, 'chrome', Array.from({ length: 5 }, (_, i) => at(i / 4, 0)), 0.0075, 4);
  for (const x of [-0.12, -0.045, 0.045, 0.12]) k.box('black', 0.018, 0.01, 0.4, x, 0.297, 0.86);
  k.box('body', 0.1, 0.05, 0.5, 0, 0.265, 0.86);
  // The horn behind its grille low on the shield, the glove box behind it, the hook for the shopping.
  drum(k, 'chrome', [0, 0.77, 0.45], [0, 0.77, 0.425], 0.045, 0.045, 10);
  for (const dy of [-0.018, 0, 0.018]) k.box('black', 0.06, 0.006, 0.006, 0, 0.77 + dy, 0.423);
  // The back: the frame's own hump under the saddle, a cowl bulging each side, louvres in the engine's, bright strips.
  const hump = loftProfile(polyShape([[1.02, 0.29], [1.03, 0.5], [1.07, 0.68], [1.16, 0.77], [1.45, 0.785], [1.66, 0.7], [1.76, 0.52], [1.77, 0.42], [1.7, 0.4], [1.62, 0.43], [1.38, 0.43], [1.27, 0.32]], 0.0), { L: k.L, width: 0.24, W: k.W, shoulder: 0.07, crown: 0.02, endRound: 0.07, step: 0.09, under: true, caps: true });
  k.add('body', hump.get('body')!);
  k.add('black', hump.get('under')!);
  k.add('body', hump.get('cap')!);
  for (const s of [-1, 1]) {
    k.sphere('body', 1, 0.1, 0.19, 0.32, s * 0.13, 0.5, 1.42, 14);
    k.box('chrome', 0.008, 0.012, 0.36, s * 0.229, 0.5, 1.42);
    if (s > 0) for (let i = 0; i < 6; i++) k.box('black', 0.01, 0.075, 0.011, s * 0.219, 0.585, 1.33 + i * 0.036);
  }
  // The dual seat: buttoned hide with a pale piping, on a chrome rail; the carrier behind it.
  const seat = loftProfile(polyShape([[1.0, 0.79], [1.0, 0.84], [1.08, 0.885], [1.34, 0.88], [1.4, 0.9], [1.62, 0.89], [1.67, 0.84], [1.66, 0.79]], 0.0), { L: k.L, width: 0.25, W: k.W, shoulder: 0.035, crown: 0.012, endRound: 0.1, step: 0.12, caps: true, under: true });
  k.add('seat', seat.get('body')!, BLACK_HIDE);
  k.add('seat', seat.get('cap')!, BLACK_HIDE);
  k.add('seat', seat.get('under')!, BLACK_HIDE);
  for (const s of [-1, 1]) rod(k, 'cream', [s * 0.126, 0.812, 1.1], [s * 0.126, 0.812, 1.57], 0.006, 4);
  k.box('chrome', 0.27, 0.012, 0.014, 0, 0.862, 1.37);
  const rack: P3[] = [[-0.09, 0.79, 1.64], [-0.1, 0.8, 1.83], [0.1, 0.8, 1.83], [0.09, 0.79, 1.64]];
  run(k, 'chrome', rack, 0.008, 5);
  for (const x of [-0.045, 0, 0.045]) rod(k, 'chrome', [x, 0.795, 1.65], [x, 0.8, 1.83], 0.005, 4);
  for (const s of [-1, 1]) rod(k, 'chrome', [s * 0.09, 0.8, 1.82], [s * 0.07, 0.6, 1.73], 0.006, 4);
  // The headset: the lamp in its nacelle, the speedometer's face, bars sweeping back, grips, levers, a mirror.
  k.sphere('body', 1, 0.075, 0.062, 0.1, 0, 1.03, 0.41, 12);
  lamp(k, 'light', 0, 1.03, 0.315, 0.062, 1, 0.05);
  k.add('black', new THREE.CircleGeometry(0.032, 10).rotateX(-0.7).translate(0, 1.082, k.z(0.45)));
  rod(k, 'body', [0, 0.86, 0.46], [0, 1.02, 0.42], 0.034, 10);
  for (const s of [-1, 1]) {
    run(k, 'chrome', [[s * 0.05, 1.045, 0.42], [s * 0.17, 1.075, 0.44], [s * 0.21, 1.075, 0.47]], 0.012, 6);
    drum(k, 'black', [s * 0.2, 1.075, 0.462], [s * 0.31, 1.068, 0.515], 0.017, 0.017, 8);
    run(k, 'chrome', [[s * 0.16, 1.07, 0.425], [s * 0.2, 1.07, 0.415], [s * 0.3, 1.062, 0.465]], 0.005, 4);
  }
  // Under her: the engine and its fan's cover, the silencer, the kick start, the centre stand with a foot each side.
  k.box('steel', 0.16, 0.13, 0.26, 0.07, 0.3, 1.42, 0x8d9090);
  drum(k, 'steel', [0.1, 0.24, 1.5], [0.16, 0.24, 1.5], 0.07, 0.06, 12, 0x8d9090);
  drum(k, 'black', [-0.09, 0.2, 1.22], [-0.09, 0.2, 1.62], 0.04, 0.04, 8);
  rod(k, 'black', [-0.06, 0.3, 1.32], [-0.09, 0.21, 1.3], 0.014, 5);
  rod(k, 'chrome', [-0.09, 0.2, 1.62], [-0.11, 0.18, 1.74], 0.012, 6);
  run(k, 'steel', [[0.15, 0.32, 1.36], [0.19, 0.4, 1.5], [0.235, 0.4, 1.5]], 0.008, 5);
  for (const s of [-1, 1]) run(k, 'black', [[s * 0.04, 0.28, 1.12], [s * 0.13, 0.012, 1.16], [s * 0.17, 0.012, 1.16]], 0.011, 5);
  // The tail: a lamp over a small plate on its bracket.
  k.box('body', 0.12, 0.1, 0.06, 0, 0.64, 1.72);
  drum(k, 'tail', [0, 0.65, 1.745], [0, 0.65, 1.775], 0.034, 0.03, 10);
  k.plate(1.785, 0.52, false, 0.2, 0.11, 5);
}

// ------------------------------------------------------------------ the motorcycle combination

export function comboForm(k: Kit): void {
  const r = 0.33;
  const mx = 0.35;
  const zf = 0.35;
  const zr = 1.75;
  wireWheel(k, zf, mx, r, 0.045, 18);
  wireWheel(k, zr, mx, r, 0.05, 18);
  // The frame: a duplex cradle under the engine, a tank tube, the seat tube, the rear loop and swinging arm.
  const f = 0.017;
  rod(k, 'black', [mx, 0.96, 0.62], [mx, 0.76, 0.69], 0.028, 8);
  rod(k, 'black', [mx, 0.88, 0.66], [mx, 0.82, 1.25], f, 6);
  for (const s of [-1, 1]) {
    run(k, 'black', [[mx, 0.79, 0.69], [mx + s * 0.08, 0.3, 0.8], [mx + s * 0.09, 0.27, 0.92], [mx + s * 0.09, 0.27, 1.25], [mx + s * 0.07, 0.42, 1.34], [mx + s * 0.05, 0.8, 1.27]], f, 6);
    rod(k, 'black', [mx + s * 0.07, 0.42, 1.34], [mx + s * 0.08, r, zr], f, 6);
    rod(k, 'black', [mx + s * 0.05, 0.8, 1.27], [mx + s * 0.075, 0.79, 1.75], 0.013, 5);
    // The rear spring units, chromed below; the fork's stanchions and sliders, the wheel's nut.
    rod(k, 'black', [mx + s * 0.095, 0.78, 1.62], [mx + s * 0.095, 0.55, 1.69], 0.026, 8);
    rod(k, 'chrome', [mx + s * 0.095, 0.55, 1.69], [mx + s * 0.095, 0.35, 1.74], 0.019, 8);
    rod(k, 'black', [mx + s * 0.085, 1.0, 0.585], [mx + s * 0.085, 0.63, 0.46], 0.024, 8);
    rod(k, 'steel', [mx + s * 0.085, 0.65, 0.467], [mx + s * 0.085, r - 0.02, 0.352], 0.02, 8);
    // Foot rests.
    rod(k, 'black', [mx + s * 0.08, 0.3, 1.2], [mx + s * 0.2, 0.3, 1.2], 0.014, 6);
  }
  for (const [y, z] of [[0.97, 0.6], [0.78, 0.535]] as const) k.box('black', 0.22, 0.03, 0.08, mx, y, z);
  // The mudguards in the machine's paint, each on its stays.
  arcStrip(k, 'body', zf, r, mx, r + 0.03, 0.125, 1.25, -1.6, 0.028);
  arcStrip(k, 'body', zr, r, mx, r + 0.035, 0.145, 0.95, -1.75, 0.032);
  for (const s of [-1, 1]) {
    rod(k, 'steel', [mx + s * 0.075, r, zf], [mx + s * 0.062, r + 0.24 * 1.12, zf + 0.265], 0.005, 4);
    rod(k, 'steel', [mx + s * 0.08, r, zf], [mx + s * 0.062, r + 0.29, zf - 0.215], 0.005, 4);
    rod(k, 'steel', [mx + s * 0.08, r, zr], [mx + s * 0.07, r + 0.14, zr + 0.34], 0.006, 4);
    rod(k, 'steel', [mx + s * 0.09, 0.79, 1.72], [mx + s * 0.07, r + 0.3, zr + 0.21], 0.006, 4);
  }
  // The engine: a vertical twin. Crankcase, timing and primary covers, finned barrels and head, the gearbox behind it.
  const alloy = 0xa3a7a8;
  drum(k, 'steel', [mx - 0.1, 0.42, 0.98], [mx + 0.1, 0.42, 0.98], 0.115, 0.115, 12, alloy);
  drum(k, 'steel', [mx - 0.08, 0.43, 1.2], [mx + 0.09, 0.43, 1.2], 0.09, 0.09, 10, alloy);
  drum(k, 'steel', [mx + 0.1, 0.42, 0.98], [mx + 0.135, 0.42, 0.98], 0.095, 0.075, 12, 0xc3c6c7);
  const primary = new THREE.CapsuleGeometry(0.085, 0.2, 2, 10).rotateX(Math.PI / 2).scale(0.38, 1, 1);
  k.add('steel', primary.translate(mx - 0.115, 0.425, k.z(1.08)), 0xc3c6c7);
  k.box('steel', 0.15, 0.24, 0.12, mx, 0.62, 0.97, 0x55585a);
  for (let i = 0; i < 6; i++) k.box('steel', 0.215, 0.009, 0.185, mx, 0.545 + i * 0.027, 0.97, i < 4 ? 0x3c3e40 : alloy);
  k.box('steel', 0.19, 0.05, 0.13, mx, 0.725, 0.97, alloy);
  for (const s of [-1, 1]) {
    drum(k, 'steel', [mx + s * 0.09, 0.755, 0.915], [mx + s * 0.09, 0.755, 1.025], 0.022, 0.022, 8, alloy);
    // A pipe from each port, down past the crankcase and back to a silencer.
    run(k, 'chrome', [[mx + s * 0.055, 0.68, 0.89], [mx + s * 0.085, 0.67, 0.83], [mx + s * 0.12, 0.56, 0.79], [mx + s * 0.135, 0.36, 0.86], [mx + s * 0.14, 0.31, 0.97], [mx + s * 0.14, 0.31, 1.36]], 0.019, 8);
    drum(k, 'chrome', [mx + s * 0.14, 0.31, 1.34], [mx + s * 0.14, 0.325, 1.46], 0.021, 0.042, 10);
    drum(k, 'chrome', [mx + s * 0.14, 0.325, 1.46], [mx + s * 0.14, 0.345, 1.88], 0.042, 0.032, 10);
    k.box('black', 0.03, 0.12, 0.02, mx + s * 0.115, 0.37, 1.72);
  }
  drum(k, 'steel', [mx, 0.66, 1.05], [mx, 0.655, 1.13], 0.028, 0.028, 8, alloy);
  drum(k, 'black', [mx, 0.655, 1.13], [mx, 0.655, 1.17], 0.05, 0.05, 10);
  k.box('body', 0.2, 0.2, 0.2, mx, 0.63, 1.29);
  k.box('black', 0.018, 0.1, 0.4, mx - 0.075, 0.4, 1.5);
  // The tank: a teardrop with bright flanks and rubber knee grips, a cap; the seat behind it.
  const tank = loftProfile(polyShape([[0.7, 0.86], [0.7, 0.96], [0.78, 1.015], [0.95, 1.02], [1.15, 0.96], [1.24, 0.9], [1.24, 0.83], [0.72, 0.83]], 0.0), { L: k.L, width: 0.25, x: mx, W: 1, shoulder: 0.07, crown: 0.02, endRound: 0.11, step: 0.09 , under: true, caps: true });
  k.add('body', tank.get('body')!);
  k.add('body', tank.get('cap')!);
  k.add('body', tank.get('under')!);
  for (const s of [-1, 1]) {
    k.box('chrome', 0.008, 0.075, 0.2, mx + s * 0.126, 0.905, 0.88);
    k.box('black', 0.018, 0.09, 0.14, mx + s * 0.121, 0.885, 1.06);
  }
  k.cyl('chrome', 0.03, 0.03, 0.025, 'y', mx, 1.025, 0.88, 10);
  const seat = loftProfile(polyShape([[1.2, 0.83], [1.2, 0.9], [1.28, 0.94], [1.46, 0.935], [1.52, 0.965], [1.78, 0.96], [1.83, 0.92], [1.82, 0.84]], 0.0), { L: k.L, width: 0.24, x: mx, W: 1, shoulder: 0.03, crown: 0.012, endRound: 0.08, step: 0.12, caps: true, under: true });
  for (const p of ['body', 'cap', 'under']) k.add('seat', seat.get(p)!, BLACK_HIDE);
  // The bars, grips and levers; the lamp in its ears; the horn.
  for (const s of [-1, 1]) {
    run(k, 'chrome', [[mx, 1.0, 0.59], [mx + s * 0.12, 1.02, 0.6], [mx + s * 0.19, 1.07, 0.62], [mx + s * 0.26, 1.07, 0.68]], 0.012, 6);
    drum(k, 'black', [mx + s * 0.25, 1.07, 0.672], [mx + s * 0.35, 1.065, 0.74], 0.018, 0.018, 8);
    run(k, 'chrome', [[mx + s * 0.21, 1.065, 0.625], [mx + s * 0.25, 1.06, 0.62], [mx + s * 0.34, 1.055, 0.685]], 0.005, 4);
    k.box('black', 0.012, 0.13, 0.07, mx + s * 0.09, 0.9, 0.52);
  }
  drum(k, 'black', [mx, 0.9, 0.55], [mx, 0.9, 0.44], 0.055, 0.086, 12);
  lamp(k, 'light', mx, 0.9, 0.42, 0.084, 1, 0.03);
  drum(k, 'black', [mx, 1.0, 0.555], [mx, 1.03, 0.565], 0.035, 0.038, 10);
  k.box('body', 0.09, 0.06, 0.07, mx, 0.66, 2.02);
  drum(k, 'tail', [mx, 0.67, 2.045], [mx, 0.67, 2.075], 0.034, 0.03, 10);
  k.plate(2.06, 0.56, false, 0.22, 0.12, 5, mx);
  k.box('black', 0.05, 0.12, 0.02, mx, 0.6, 2.04);

  // The sidecar's chassis: a loop of tube under the body, a bar across each end, the axle; four clamps to the machine.
  const cx = -0.42;
  const loop: P3[] = [[-0.16, 0.33, 0.62], [-0.16, 0.33, 1.86], [-0.64, 0.33, 1.86], [-0.64, 0.33, 0.62], [-0.16, 0.33, 0.62]];
  run(k, 'black', loop, 0.019, 6);
  for (const z of [0.95, 1.35]) rod(k, 'black', [-0.16, 0.33, z], [-0.64, 0.33, z], 0.017, 6);
  rod(k, 'steel', [-0.16, 0.25, 1.35], [-0.8, 0.25, 1.35], 0.018, 8);
  for (const x of [-0.2, -0.62]) k.box('black', 0.03, 0.1, 0.05, x, 0.285, 1.35);
  const ties: [P3, P3][] = [
    [[-0.16, 0.33, 0.78], [mx - 0.085, 0.3, 0.83]],
    [[-0.16, 0.33, 1.6], [mx - 0.08, 0.36, 1.6]],
    [[-0.16, 0.33, 0.95], [mx, 0.8, 0.69]],
    [[-0.16, 0.33, 1.35], [mx - 0.05, 0.78, 1.3]],
  ];
  for (const [a, b] of ties) {
    rod(k, 'black', a, b, 0.016, 6);
    for (const p of [a, b]) k.box('steel', 0.05, 0.05, 0.05, p[0], p[1], p[2], 0x7d8182);
  }
  wireWheel(k, 1.35, -0.75, 0.25, 0.04, 14);
  arcStrip(k, 'body', 1.35, 0.25, -0.75, 0.285, 0.12, 1.35, -1.5, 0.028);
  run(k, 'black', [[-0.64, 0.33, 1.2], [-0.69, 0.5, 1.21]], 0.01, 5);
  run(k, 'black', [[-0.64, 0.33, 1.5], [-0.69, 0.5, 1.5]], 0.01, 5);
  lamp(k, 'light', -0.75, 0.585, 1.29, 0.022, 1, 0.03);
  drum(k, 'tail', [-0.75, 0.5, 1.545], [-0.75, 0.5, 1.575], 0.024, 0.02, 8);
  // Her body: a boat of a thing, pointed ahead and drawn down to a tail, the cockpit cut out of its top with a lining, a
  // cushion and a squab inside, a rolled edge, and a little screen in a chrome frame.
  const hullOf = polyShape([[0.5, 0.5], [0.5, 0.57], [0.75, 0.7], [1.0, 0.79], [1.08, 0.8], [1.44, 0.8], [1.52, 0.84], [1.62, 0.82], [1.85, 0.68], [2.0, 0.54], [2.0, 0.47], [1.85, 0.41], [0.75, 0.39]], 0.0);
  const open = [1.06, 1.45] as const;
  const boat = loftProfile(hullOf, {
    L: k.L, width: 0.52, x: cx, W: 1, shoulder: 0.09, crown: 0.02, tuck: 0.05, endRound: 0.5, step: 0.17, lean: true, at: [open[0], open[1]], under: true, caps: true,
    classify: (z, _y, band) => (band === 'top' && z > open[0] && z < open[1] ? 'hole' : 'body'),
  });
  const skinG = boat.get('body')!;
  k.add('body', skinG);
  k.add('black', boat.get('under')!);
  k.add('body', boat.get('cap')!);
  k.add('seat', lining(skinG, 0.955, cx), RED_HIDE);
  k.box('black', 0.4, 0.02, 0.62, cx, 0.45, 1.2);
  k.box('seat', 0.36, 0.1, 0.3, cx, 0.52, 1.29, RED_HIDE);
  k.box('seat', 0.36, 0.3, 0.06, cx, 0.68, 1.43, RED_HIDE);
  for (const dx of [-0.09, 0, 0.09]) k.box('trim', 0.006, 0.28, 0.008, cx + dx, 0.68, 1.398);
  const lip = 0.163;
  run(k, 'black', [[cx - lip, 0.795, open[0]], [cx - lip, 0.8, open[1]], [cx, 0.822, open[1] + 0.015], [cx + lip, 0.8, open[1]], [cx + lip, 0.795, open[0]], [cx, 0.812, open[0] - 0.02], [cx - lip, 0.795, open[0]]], 0.014, 6);
  const pane = (u: number, v: number): P3 => {
    const e = u * 2 - 1;
    return [cx + e * (0.2 - 0.03 * v), 0.775 + v * 0.2, 0.99 + 0.09 * e * e + v * 0.05];
  };
  sheet(k, 'glass', 6, 1, pane, 0.006);
  run(k, 'chrome', [pane(0, 0), pane(0, 1), pane(1 / 3, 1), pane(2 / 3, 1), pane(1, 1), pane(1, 0)], 0.006, 4);
  // A bright strip down the nose and along each flank; the grab rail on the scuttle; the lid of the boot and its strap.
  run(k, 'chrome', [[cx, 0.585, 0.52], [cx, 0.71, 0.75], [cx, 0.795, 0.98]], 0.007, 4);
  for (const s of [-1, 1]) run(k, 'chrome', [[cx + s * 0.2, 0.6, 0.72], [cx + s * 0.255, 0.62, 0.98], [cx + s * 0.262, 0.62, 1.45], [cx + s * 0.225, 0.58, 1.75]], 0.006, 4);
  for (const s of [-1, 1]) k.box('black', 0.024, 0.02, 0.24, cx + s * 0.08, 0.765, 1.72);
}
