/**
 * (sitting2) What File 2's second sitting has that the first has not, as drawn: the table behind the stand with its book
 * and pencil, the garrison's one pair of field glasses, the halyard from the lectern to the south staff, and the
 * section's umbrellas. All of it is posed each frame from the game's own state (m2second.ts), and none of it is solid but
 * the table, which is the mission's own box.
 *
 * Model frame, as props.ts: x east at yaw 0, y up from the prop's `pos.h`, z south.
 */
import * as THREE from 'three';
import { M2 } from '../game/m2';
import { TABLE } from '../game/m2second';
import type { Prop } from '../game/mission';
import type { Marcher } from '../game/parade';
import { laid, layOn, lettering, mix, sheet, speck, sweep, tinted, typed, type P3 } from '../../render/period/smallShapes';
import { OCCASION_M2 } from '../../render/period/crowd';
import type { Figure } from './figures';
import { PAL } from './palette';
import { Mesher, PropShop } from './props';
import { tube } from './shapes';

const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

// ------------------------------------------------------------------ the glasses

/** Field glasses, lying as they are put down: two barrels along x with their objectives ahead, the bridge, the strap. */
export function binoculars(m: Mesher): void {
  const y = 0.0265;
  const black = 0x23262a;
  for (const s of [-1, 1]) {
    const z = s * 0.034;
    const g = tube('x', [[-0.08, 0.0145, 0.0145], [-0.074, 0.0168, 0.0168], [-0.064, 0.0168, 0.0168], [-0.062, 0.0118, 0.0118], [-0.036, 0.0125, 0.0125], [-0.032, 0.0245, 0.0235], [-0.024, 0.0262, 0.0252], [0.006, 0.0262, 0.0252], [0.014, 0.0235, 0.0225], [0.018, 0.018, 0.018], [0.05, 0.0215, 0.0215], [0.054, 0.0248, 0.0248], [0.077, 0.0252, 0.0252], [0.081, 0.0235, 0.0235]], { seg: 14 });
    // Black leathercloth on the bodies, enamel on the tubes, worn to the brass where hands and cases go.
    m.add(tinted(g, (x, yy, zz) => (x < -0.062 ? 0x17181a : Math.abs(x - 0.0655) < 0.013 || Math.abs(x + 0.03) < 0.003 ? mix(black, 0xb08a3e, 0.25 + speck(Math.round(x * 900), Math.round((yy + zz) * 500)) * 0.5) : mix(black, 0x3a3e42, speck(Math.round(x * 400), Math.round(yy * 400 + zz * 90)) * 0.5))), null, M4(0, y, z));
    // The glass: blue in its rim before, dark behind.
    m.add(new THREE.CircleGeometry(0.0205, 14).rotateY(Math.PI / 2), 0x5b7396, M4(0.0815, y, z));
    m.add(new THREE.CircleGeometry(0.0115, 10).rotateY(-Math.PI / 2), 0x46505c, M4(-0.0805, y, z));
  }
  // The bridge's two arms, the hinge between the barrels and the wheel on it.
  for (const x of [-0.05, 0.036]) m.add(tube('z', [[-0.03, 0.006, 0.0035], [0, 0.0075, 0.005], [0.03, 0.006, 0.0035]], { seg: 8 }), 0x34383c, M4(x, y + 0.004, 0));
  m.add(tube('x', [[-0.052, 0.0055, 0.0055], [0.04, 0.0055, 0.0055]], { seg: 8 }), 0x34383c, M4(0, y + 0.004, 0));
  m.add(tube('x', [[-0.034, 0.0095, 0.0095], [-0.031, 0.011, 0.011], [-0.019, 0.011, 0.011], [-0.016, 0.0095, 0.0095]], { seg: 12 }), 0xa98540, M4(0, y + 0.004, 0));
  // The strap, let lie where it fell.
  const strap: P3[] = [[-0.02, 0.03, 0.0595], [-0.03, 0.012, 0.07], [-0.055, 0.004, 0.074], [-0.082, 0.0035, 0.058], [-0.088, 0.0035, 0.02], [-0.085, 0.0035, -0.03], [-0.074, 0.0035, -0.066], [-0.045, 0.004, -0.074], [-0.02, 0.012, -0.07], [-0.014, 0.03, -0.0595]];
  m.add(sweep(strap, () => 0.0045, 6, { extra: 1, flat: 0.45 }), 0x5b3a20);
}

// ------------------------------------------------------------------ the table

/** The table the glasses are signed for at: folding, garrison green, a tray for them, the book, and its pencil on a string. */
function buildSigningTable(m: Mesher): void {
  const { w, l, h } = TABLE;
  const green = 0x4f5f43;
  const top = tube('y', [[h - 0.034, w / 2 - 0.02, l / 2 - 0.02], [h - 0.03, w / 2, l / 2], [h - 0.006, w / 2, l / 2], [h, w / 2 - 0.007, l / 2 - 0.007]], { seg: 28, sq: 14 });
  m.add(tinted(top, (x, y, z) => mix(green, 0x7b6a4a, Math.max(0, speck(Math.round(x * 40), Math.round(z * 40 + y * 90)) - 0.55) * (Math.abs(x) > w / 2 - 0.03 || Math.abs(z) > l / 2 - 0.03 ? 1.6 : 0.5))), null);
  for (const z of [-l / 2 + 0.1, l / 2 - 0.1]) {
    for (const s of [-1, 1]) m.rod(0x6b563a, 0.017, [s * (w / 2 - 0.05), 0.005, z], [-s * (w / 2 - 0.05), h - 0.03, z + s * 0.012], 8, 0.02);
    m.rod(0x6b563a, 0.014, [-w / 2 + 0.05, h - 0.05, z], [w / 2 - 0.05, h - 0.05, z], 6);
  }
  m.rod(0x6b563a, 0.013, [0, h / 2, -l / 2 + 0.1], [0, h / 2, l / 2 - 0.1], 6);
  // The tray, lined with baize, which is where the glasses lie (0.03 over the top: Mission2).
  const [tz, tw, tl] = [-0.12, 0.28, 0.26];
  m.box(0x35543c, tw - 0.02, 0.028, tl - 0.02, 0, h + 0.014, tz);
  for (const s of [-1, 1]) {
    m.add(tube('z', [[-tl / 2, 0.008, 0.018], [tl / 2, 0.008, 0.018]], { seg: 8, sq: 5 }), 0x7a5835, M4(s * tw / 2, h + 0.02, tz));
    m.add(tube('x', [[-tw / 2, 0.008, 0.018], [tw / 2, 0.008, 0.018]], { seg: 8, sq: 5 }), 0x7a5835, M4(0, h + 0.02, tz + s * tl / 2));
  }
  // The book, open at the day, its lines ruled and mostly signed. It is read from the west side.
  const book = new Mesher();
  const [bw, bl] = [0.3, 0.215];
  book.add(laid([[-bw / 2 - 0.006, -bl / 2 - 0.006], [bw / 2 + 0.006, -bl / 2 - 0.006], [bw / 2 + 0.006, bl / 2 + 0.006], [-bw / 2 - 0.006, bl / 2 + 0.006]], 1, 1, 0.006, () => 0), 0x6b2320);
  const page = (x: number) => 0.007 + 0.017 * Math.exp(-(((Math.abs(x) - 0.035) / 0.05) ** 2)) + 0.004;
  for (const s of [-1, 1]) {
    const [x0, x1] = s < 0 ? [-bw / 2, -0.002] : [0.002, bw / 2];
    const p = typed(x0, x1, -bl / 2, bl / 2, 11, { cols: 9, margin: 0.014, top: 0.03, seed: 3 + s, thick: 0.3 });
    book.add(sheet(p.xs, p.zs, page, (i, j) => (p.ink(i, j) && !(s > 0 && j > 9) ? 0x44507c : 0xf1ead3), -1), null);
  }
  book.add(layOn(lettering('OUT', 0.013, 0.17), -0.075, -bl / 2 + 0.016, 0.0008, page), 0x7a1f1a);
  book.add(layOn(lettering('IN', 0.013, 0.17), 0.075, -bl / 2 + 0.016, 0.0008, page), 0x7a1f1a);
  m.add(book.build(), null, M4(-0.06, h, 0.23, 0, -Math.PI / 2, 0), { uv: 'own' });
  // The pencil, on a string, so that the pencil at least is not lost.
  m.add(tube('z', [[-0.08, 0.0006, 0.0006], [-0.066, 0.0042, 0.0042], [0.07, 0.0042, 0.0042], [0.08, 0.004, 0.004]], { seg: 6 }), 0xc9962c, M4(0.13, h + 0.0045, 0.24, 0, 0.35, 0));
  const g0 = h + 0.0015;
  m.add(sweep([[0.155, g0 + 0.003, 0.31], [0.2, g0, 0.33], [0.235, g0, 0.29], [0.215, g0, 0.24], [0.25, g0, 0.2], [0.29, g0, 0.22], [0.303, h - 0.01, 0.22], [0.305, h - 0.03, 0.22]], () => 0.0013, 4, { extra: 1 }), 0xd9cfb4);
  // What it says on the card, to anybody on the river side.
  const face = new Mesher().add(tube('z', [[-0.004, 0.17, 0.05], [0.004, 0.17, 0.05]], { seg: 20, sq: 16 }), 0xf0e9d2).add(lettering('SIGN HERE', 0.042, 0.17, 0.3).translate(0, 0, 0.0052), PAL.red);
  m.add(face.build(), null, M4(w / 2 - 0.035, h + 0.05, 0.2, -0.14, Math.PI / 2, 0), { uv: 'own' });
}

// ------------------------------------------------------------------ the halyard

/** From the lectern to the stand's south-west post, and from there to the south staff. */
function buildHalyard(shop: PropShop, p: Prop): THREE.Object3D {
  const g = new THREE.Group();
  g.name = 'halyard';
  const rope = 0xcdbb8c;
  const part = (name: string, make: (m: Mesher) => void) => {
    const m = new Mesher();
    make(m);
    const mesh = new THREE.Mesh(m.build(), shop.material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  };
  const S = M2.stand;
  const post: P3 = [S.e - S.w / 2 + 0.2 - p.pos.e, 2.45, -(S.n - S.l / 2 + 0.2 - p.pos.n)];
  const st = OCCASION_M2.staffs[0]!;
  const staff: P3 = [st.e - p.pos.e, 1.9, -(st.n - p.pos.n)];
  const desk: P3 = [-0.02, 1.06, 0.33];
  const hang = (a: P3, b: P3, sag: number, n = 10): P3[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  });
  const turns = (m: Mesher, at: P3, r: number, n: number) => {
    const c: P3[] = [];
    for (let i = 0; i <= n * 8; i++) c.push([at[0] + Math.cos((i / 8) * Math.PI * 2) * r, at[1] + (i / 8) * 0.026, at[2] + Math.sin((i / 8) * Math.PI * 2) * r]);
    m.add(sweep(c, () => 0.012, 6), rope);
  };
  // Made fast: the span to the post, and on to the staff.
  part('fast', (m) => {
    m.add(sweep(hang(desk, [post[0], post[1], post[2] - 0.09], 0.34), () => 0.012, 6, { extra: 1 }), rope);
    m.add(sweep(hang([post[0], post[1] + 0.05, post[2] + 0.09], [staff[0], staff[1] + 0.9, staff[2]], 0.3), () => 0.012, 6, { extra: 1 }), rope);
    turns(m, [post[0], post[1] - 0.02, post[2]], 0.088, 3);
  });
  // The hitches: a turn over the desk and the Order on it, and a knot, each.
  [-0.075, 0.075].forEach((z, k) => part(`hitch${k}`, (m) => {
    const y = 1.115;
    m.add(sweep([[-0.33, y - 0.09, z], [-0.31, y - 0.015, z], [-0.15, y + 0.02, z], [0, y + 0.032, z + 0.012], [0.15, y + 0.02, z], [0.31, y - 0.015, z], [0.33, y - 0.09, z]], () => 0.011, 6, { extra: 2 }), rope);
    m.add(sweep([[-0.045, y + 0.03, z - 0.03], [0.01, y + 0.06, z - 0.028], [0.05, y + 0.045, z + 0.01], [0.012, y + 0.035, z + 0.036], [-0.035, y + 0.055, z + 0.012], [-0.01, y + 0.07, z - 0.02], [0.05, y + 0.05, z - 0.045], [0.1, y + 0.03, z - 0.06]], () => 0.0115, 6, { extra: 2 }), 0xd9c89c);
    if (k === 1) m.add(sweep([[0.05, y + 0.03, z], [0.0, y, z + 0.13], desk], () => 0.012, 6, { extra: 2 }), rope);
  }));
  // Let go: what there is of it, on the deck, on its way to the staff.
  part('loose', (m) => {
    const c: P3[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.42;
      c.push([0.45 + Math.cos(a) * (0.2 - i * 0.002), 0.014 + (i % 11) * 0.0016, 1.1 + Math.sin(a) * (0.17 - i * 0.002) + i * 0.012]);
    }
    c.push([0.4, 0.014, 2.6], [0.9, 0.014, 3.6], [0.7, 0.014, 4.8], [1.1, 0.014, 5.7]);
    m.add(sweep(c, () => 0.012, 5), rope);
  });
  return g;
}

/** One of this file's props, or undefined for any other kind. */
export function buildM2Prop(p: Prop, shop: PropShop): THREE.Object3D | undefined {
  if (p.kind === 'halyard') return buildHalyard(shop, p);
  if (p.kind !== 'signing_table') return undefined;
  const m = new Mesher();
  buildSigningTable(m);
  const mesh = new THREE.Mesh(m.build(), shop.material);
  mesh.name = 'signing_table';
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.name = 'signing_table';
  g.add(mesh);
  return g;
}

/** Pose one from the game's state; false if it is not one of them. */
export function syncM2Prop(o: THREE.Object3D, p: Prop): boolean {
  if (p.kind === 'signing_table') return true;
  if (p.kind !== 'halyard') return false;
  const slip = Number(p.data?.['slip'] ?? 0);
  for (const c of o.children) c.visible = c.name === 'loose' ? slip >= 2 : c.name === 'hitch0' ? slip < 1 : slip < 2;
  return true;
}

// ------------------------------------------------------------------ the umbrellas

/** The canopy's radius and depth open (m), how it lies furled, and the shaft from the grip to the crown. */
const BR = { r: 0.6, deep: 0.2, furledR: 0.05, furledL: 0.56, shaft: 0.9 } as const;
const RIBS = 8;
/** Splats kept on umbrellas at once. */
const SPOTS = 60;

/** Out along a rib: `t` from the crown (0) to the tip (1), across a gore `u` 0..1; the cloth is drawn in between two ribs. */
function onCanopy(rib: number, u: number, t: number, inside = 0): P3 {
  const a = ((rib + u) / RIBS) * Math.PI * 2;
  const slack = Math.sin(Math.PI * u);
  const r = BR.r * (Math.sin(t * 1.15) / Math.sin(1.15)) * (1 - 0.13 * slack * t * t) - inside;
  const y = (-BR.deep * (1 - Math.cos(t * 1.15))) / (1 - Math.cos(1.15)) + 0.018 * slack * t * t - inside;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}

function canopy(): THREE.BufferGeometry {
  const m = new Mesher();
  const [nu, nt] = [4, 5];
  for (const inner of [false, true]) {
    const pos: number[] = [];
    for (let b = 0; b < RIBS; b++) for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => onCanopy(b, x! / nu, y! / nt, inner ? 0.002 : 0));
      for (const k of inner ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) pos.push(...q[k]!);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    // Black, gone a little green along the folds, as they do.
    m.add(tinted(g, (x, y, z) => mix(inner ? 0x1b1c1e : 0x26272a, 0x34392f, speck(Math.round(x * 14), Math.round(z * 14 + y * 9)) * 0.6)), null);
  }
  for (let b = 0; b < RIBS; b++) {
    const at = (t: number): P3 => onCanopy(b, 0, t, 0.006);
    m.add(sweep([at(0.06), at(0.4), at(0.75), at(1)], () => 0.0035, 4, { extra: 1 }), 0x8b9094);
    const tip = onCanopy(b, 0, 1);
    m.add(new THREE.SphereGeometry(0.008, 6, 4), 0xb9bdc0, M4(...tip));
  }
  return m.build();
}

/** The shaft from its crook to the ferrule: the grip at nothing, the crown at `BR.shaft`. */
function shaft(): THREE.BufferGeometry {
  const m = new Mesher();
  m.add(tube('y', [[-0.02, 0.0085, 0.0085], [BR.shaft, 0.0065, 0.0065], [BR.shaft + 0.02, 0.012, 0.012], [BR.shaft + 0.03, 0.006, 0.006], [BR.shaft + 0.085, 0.004, 0.004]], { seg: 8 }), 0x6d7276);
  const crook: P3[] = [[0, 0.05, 0], [0, -0.03, 0], [0, -0.09, 0.002]];
  for (let i = 0; i <= 8; i++) crook.push([0, -0.1 - Math.sin((i / 8) * Math.PI) * 0.045, 0.045 - Math.cos((i / 8) * Math.PI) * 0.045]);
  crook.push([0, -0.075, 0.091]);
  m.add(sweep(crook, () => 0.0125, 8, { extra: 1 }), 0x6a4423);
  m.add(tube('y', [[0.045, 0.0145, 0.0145], [0.062, 0.0145, 0.0145]], { seg: 10 }), 0xb9a15a);
  return m.build();
}

/** What a marcher was issued with: his figure, his place, and how open it is. */
interface Issued {
  man: Marcher;
  open: number;
  canopy: THREE.Matrix4;
}

/** The section's umbrellas: carried at the slope, or up; the band's are strapped to their backs. */
export class Umbrellas {
  readonly group = new THREE.Group();
  private readonly tops: THREE.InstancedMesh;
  private readonly sticks: THREE.InstancedMesh;
  private readonly white: THREE.InstancedMesh;
  private readonly issued: Issued[];
  private readonly spots: { i: number; m: THREE.Matrix4 }[] = [];
  private readonly y = new THREE.Vector3();
  private readonly x = new THREE.Vector3();
  private readonly z = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly s = new THREE.Matrix4();
  private t = 0;

  constructor(men: readonly Marcher[], shop: PropShop, splat: THREE.Material) {
    this.group.name = 'umbrellas';
    this.issued = men.map((man) => ({ man, open: 1, canopy: new THREE.Matrix4() }));
    const make = (g: THREE.BufferGeometry, mat: THREE.Material, n: number, name: string) => {
      const mesh = new THREE.InstancedMesh(g, mat, n);
      mesh.name = name;
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    this.tops = make(canopy(), shop.material, men.length, 'umbrella-tops');
    this.sticks = make(shaft(), shop.material, men.length, 'umbrella-sticks');
    this.white = make(new THREE.SphereGeometry(1, 8, 5), splat, SPOTS, 'umbrella-splats');
    this.white.count = 0;
  }

  /** Whether his is strapped on: the front rank has both hands on an instrument. */
  static strapped(man: Marcher): boolean {
    return man.id.startsWith('marcher-0-');
  }

  /** How open his is when the section's are `open` (0 to 1): they go up from the front of the column to the back. */
  openOf(i: number, open: number): number {
    const late = (Math.floor(i / 3) / 3) * 0.35;
    return Math.max(0, Math.min(1, (open - late) / 0.65));
  }

  /** Place one, once its man has been posed: feet at `pos` (scene), facing `yaw`; `open` is his own. */
  place(i: number, fig: Figure, pos: THREE.Vector3, yaw: number, open: number, dt: number): void {
    if (i === 0) this.t += dt;
    const it = this.issued[i]!;
    it.open = open;
    const [fx, fz] = [Math.sin(yaw), -Math.cos(yaw)];
    const y = this.y;
    if (Umbrellas.strapped(it.man)) {
      this.at.set(pos.x - fx * 0.19, pos.y + 1.24, pos.z - fz * 0.19);
      y.set(fx * 0.06, 1, fz * 0.06);
    } else {
      this.at.copy(fig.handL);
      // Up, it is over his head; furled, it lies back over his left shoulder; and running, it goes where it likes.
      const k = open * open * (3 - 2 * open);
      const up = this.x.set(pos.x, pos.y + 2.24, pos.z).sub(this.at).normalize();
      const wild = it.man.running ? Math.sin(this.t * 9 + i * 1.7) * 0.5 : 0;
      y.set(-fx * (0.5 - wild) + fz * 0.08, 0.84, -fz * (0.5 - wild) - fx * 0.08).normalize().lerp(up, k);
    }
    y.normalize();
    // Its crook points back at him.
    this.z.set(-fx, 0, -fz).addScaledVector(y, y.x * fx + y.z * fz).normalize();
    this.x.crossVectors(y, this.z);
    this.m.makeBasis(this.x, y, this.z).setPosition(this.at);
    this.sticks.setMatrixAt(i, this.m);
    const wide = BR.furledR / BR.r + (1 - BR.furledR / BR.r) * open;
    const deep = BR.furledL / BR.deep + (1 - BR.furledL / BR.deep) * open;
    it.canopy.copy(this.m).multiply(this.s.makeScale(wide, deep, wide).setPosition(0, BR.shaft, 0));
    this.tops.setMatrixAt(i, it.canopy);
  }

  /** Out of sight, or out of range. */
  hide(i: number): void {
    this.issued[i]!.canopy.makeScale(0, 0, 0);
    this.tops.setMatrixAt(i, this.issued[i]!.canopy);
    this.sticks.setMatrixAt(i, this.issued[i]!.canopy);
  }

  /** After placing them: what has landed on them goes where they go. */
  commit(): void {
    this.spots.forEach((s, k) => this.white.setMatrixAt(k, this.m.multiplyMatrices(this.issued[s.i]!.canopy, s.m)));
    this.white.count = this.spots.length;
    for (const m of [this.tops, this.sticks, this.white]) m.instanceMatrix.needsUpdate = true;
  }

  /** A drop at (e, n) of size `r` on an open umbrella: it stays on it. False if there is none open there. */
  catches(e: number, n: number, r: number): boolean {
    let best = -1;
    let near = 0.8;
    this.issued.forEach((it, i) => {
      const d = Math.hypot(it.man.pos.e - e, it.man.pos.n - n);
      if (it.open > 0.5 && d < near) [best, near] = [i, d];
    });
    if (best < 0) return false;
    const k = this.spots.length + this.t * 60;
    for (let j = 0; j < 3; j++) {
      const p = onCanopy(Math.floor(speck(k, j) * RIBS), speck(k, j + 9), j === 0 ? 0.2 + speck(k, 5) * 0.4 : 0.3 + speck(k, j + 5) * 0.6);
      const w = r * (j === 0 ? 0.32 : 0.14 + speck(k, j + 20) * 0.08);
      this.spots.push({ i: best, m: new THREE.Matrix4().makeScale(w, w * 0.2, w).setPosition(p[0], p[1] + 0.004, p[2]) });
    }
    while (this.spots.length > SPOTS) this.spots.shift();
    return true;
  }
}
