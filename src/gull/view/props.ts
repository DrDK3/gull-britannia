/**
 * The missions' props, modelled in code: each is one merged, vertex-coloured mesh (one draw call), and every prop of
 * a mission shares one material whose small texture (`PropShop`) carries the boats' painted names, the seams of
 * their planking and a white texel for everything else. Built once when a mission starts.
 *
 * Model frame, as missionView.ts: x to starboard (east at yaw 0), y up from the prop's `pos.h`, z aft (south): a
 * prop's front faces −z (north at yaw 0). A prop's shape must keep the footprint and height of the solids its
 * mission gives it (the gull stands on those, not on this).
 */
import * as THREE from 'three';
import { Kit, VMAT, hull, type HullSpec } from '../../render/vessels';
import { buildKeepsakes } from './keepsakes';
import { PAL } from './palette';
import { ball, box, post, rod, slab, tube } from './shapes';
import { shared } from '../../render/dispose';
import { mix, speck, sweep, tinted } from '../../render/period/smallShapes';
import { fitFont } from '../../render/lettering'; // Gull Britannia: (signs)

// ------------------------------------------------------------------ the shop: one material, one small texture

const ATLAS = 1024;
/** The planking strip: the top of the atlas, a seam every PLANK metres down from the sheer. */
const STRIP = 128;
const PLANK = 0.16;
/** How far below the sheer the strip reaches (m). */
const STRIP_DEPTH = 3.2;
/** Text cells: two columns of 512 × 64 under the strip. */
const CELL_W = 512;
const CELL_H = 64;
const WHITE_PX: readonly [number, number] = [1008, 1008];

/** One prop material for a mission, and the texture of names and seams it uses. */
export class PropShop {
  readonly material: THREE.MeshStandardMaterial;
  private readonly cells = new Map<string, readonly [number, number, number, number]>();
  private readonly canvas?: HTMLCanvasElement;
  /** The uv of a plain white texel: everything that is not lettering or planking. */
  static readonly WHITE: readonly [number, number] = [(WHITE_PX[0] + 0.5) / ATLAS, 1 - (WHITE_PX[1] + 0.5) / ATLAS];

  constructor(texts: readonly string[]) {
    let map: THREE.CanvasTexture | null = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = c.height = ATLAS;
      const x = c.getContext('2d');
      if (x) {
        this.canvas = c;
        x.clearRect(0, 0, ATLAS, ATLAS);
        // The strip: pale with a dark seam every plank, darker and greener towards the bottom (weed and wet).
        const pxPerM = STRIP / STRIP_DEPTH;
        x.fillStyle = '#ffffff';
        x.fillRect(0, 0, ATLAS, STRIP);
        for (let d = PLANK; d < STRIP_DEPTH; d += PLANK) {
          const y = Math.round(d * pxPerM);
          x.fillStyle = 'rgba(40, 30, 20, 0.42)';
          x.fillRect(0, y, ATLAS, 1);
          x.fillStyle = 'rgba(255, 255, 255, 0.5)';
          x.fillRect(0, y + 1, ATLAS, 1);
        }
        // Weathering: a few faint streaks down from the scuppers.
        for (let i = 0; i < 26; i++) {
          const sx = ((i * 397) % ATLAS) + 0.5;
          const g = x.createLinearGradient(0, 0, 0, STRIP * 0.55);
          g.addColorStop(0, 'rgba(70, 50, 30, 0.22)');
          g.addColorStop(1, 'rgba(70, 50, 30, 0)');
          x.fillStyle = g;
          x.fillRect(sx, 2, 2 + (i % 3), STRIP * 0.55);
        }
        x.fillStyle = '#ffffff';
        x.fillRect(WHITE_PX[0] - 8, WHITE_PX[1] - 8, 16, 16);
        // Names: painted letters (alpha) in a cell each, cream with a thin dark edge.
        // A short text (a name) takes half a row; a long one (a banner) a whole row.
        let slot = 0;
        for (const t of new Set(texts)) {
          if (!t) continue;
          const wide = t.length > 18;
          if (wide && slot % 2) slot++;
          const cw = wide ? ATLAS : CELL_W;
          const cx = (slot % 2) * CELL_W;
          const cy = STRIP + Math.floor(slot / 2) * CELL_H;
          if (cy + CELL_H > WHITE_PX[1] - 8) break;
          slot += wide ? 2 : 1;
          fitFont(x, t, `bold ${CELL_H * 0.66}px Georgia, 'Times New Roman', serif`, cw - 12); // Gull Britannia: (signs)
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          const w = Math.min(cw - 12, x.measureText(t).width);
          x.save();
          x.translate(cx + cw / 2, cy + CELL_H / 2 + 2);
          x.scale(w / Math.max(1, x.measureText(t).width), 1);
          x.lineWidth = 4;
          x.strokeStyle = 'rgba(20, 20, 20, 1)';
          if (!wide) x.strokeText(t, 0, 0);
          x.fillStyle = wide ? '#f4e2a0' : '#f3ecd2';
          x.fillText(t, 0, 0);
          x.restore();
          // The cell's used width, so that a short name is not stretched.
          const u0 = (cx + cw / 2 - w / 2 - 4) / ATLAS;
          const u1 = (cx + cw / 2 + w / 2 + 4) / ATLAS;
          this.cells.set(t, [u0, 1 - (cy + CELL_H) / ATLAS, u1, 1 - cy / ATLAS]);
        }
        map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
      }
    }
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, map, alphaTest: map ? 0.5 : 0, roughness: 0.8, metalness: 0 });
    this.material.name = 'props';
  }

  /** Where a text is in the texture (u0, v0, u1, v1), and its width over its height. */
  text(t: string): { uv: readonly [number, number, number, number]; aspect: number } | undefined {
    const c = this.cells.get(t);
    if (!c) return undefined;
    return { uv: c, aspect: ((c[2] - c[0]) * ATLAS) / CELL_H };
  }

  /** The uv of the planking `d` metres below the sheer, `along` metres from the bow. */
  static plank(d: number, along: number): [number, number] {
    const v = Math.min(STRIP_DEPTH - 0.01, Math.max(0.01, d)) / STRIP_DEPTH;
    return [(((along * 37) % ATLAS) + ATLAS) % ATLAS / ATLAS, 1 - (v * STRIP) / ATLAS];
  }

  dispose(): void {
    this.material.map?.dispose();
    this.material.dispose();
  }
}

// ------------------------------------------------------------------ the mesher: parts into one geometry

const COL = new THREE.Color();
const V = new THREE.Vector3();
const NV = new THREE.Vector3();
const NM = new THREE.Matrix3();

type UvFn = ((x: number, y: number, z: number, nx: number, ny: number, nz: number) => readonly [number, number]) | 'own';

/** Collects coloured parts (positions, normals, colours, uvs) and merges them into one geometry. */
export class Mesher {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  private readonly uv: number[] = [];

  /**
   * Add a part: its geometry (consumed), a colour (null to keep its own `color` attribute, already linear), where it
   * goes, and a uv for each vertex (the white texel if none). `flat` facets it.
   */
  add(geo: THREE.BufferGeometry, colour: number | null, m?: THREE.Matrix4, opts: { uv?: UvFn; flat?: boolean } = {}): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (opts.flat || !g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const own = colour === null ? g.getAttribute('color') : undefined;
    const ownUv = opts.uv === 'own' ? g.getAttribute('uv') : undefined;
    if (colour !== null) COL.setHex(colour, THREE.SRGBColorSpace);
    if (m) NM.getNormalMatrix(m);
    const [wu, wv] = PropShop.WHITE;
    const uv0 = this.uv.length;
    for (let i = 0; i < p.count; i++) {
      V.set(p.getX(i), p.getY(i), p.getZ(i));
      NV.set(n.getX(i), n.getY(i), n.getZ(i));
      if (m) {
        V.applyMatrix4(m);
        NV.applyMatrix3(NM).normalize();
      }
      this.pos.push(V.x, V.y, V.z);
      this.nor.push(NV.x, NV.y, NV.z);
      if (own) this.col.push(own.getX(i), own.getY(i), own.getZ(i));
      else this.col.push(COL.r, COL.g, COL.b);
      if (ownUv) this.uv.push(ownUv.getX(i), ownUv.getY(i));
      else if (opts.uv && opts.uv !== 'own') {
        const [u, v] = opts.uv(V.x, V.y, V.z, NV.x, NV.y, NV.z);
        this.uv.push(u, v);
      } else this.uv.push(wu, wv);
    }
    // A triangle is in the picture whole or not at all: one with a corner on the white spot and another on a picture
    // would be drawn from whatever lies between them on the sheet, and where that is empty it is not drawn at all.
    if (opts.uv && opts.uv !== 'own') {
      for (let k = uv0; k + 5 < this.uv.length; k += 6) {
        const white = [0, 2, 4].map((o) => this.uv[k + o] === wu && this.uv[k + o + 1] === wv);
        if (white.some(Boolean) && !white.every(Boolean)) {
          for (const o of [0, 2, 4]) {
            this.uv[k + o] = wu;
            this.uv[k + o + 1] = wv;
          }
        }
      }
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }

  /** A box, turned (x, y, z order) and placed. */
  box(colour: number, w: number, h: number, d: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): this {
    return this.add(box(w, h, d, x, y, z, rx, ry, rz), colour, undefined, { flat: true });
  }

  /** A cylinder standing from y0 to y1 at (x, z). */
  post(colour: number, r0: number, r1: number, y0: number, y1: number, x = 0, z = 0, seg = 8): this {
    return this.add(post(r0, r1, y0, y1, x, z, seg), colour);
  }

  /** A rod between two points. */
  rod(colour: number, r: number, a: readonly [number, number, number], b: readonly [number, number, number], seg = 6, r1 = r): this {
    return this.add(rod(r, a, b, seg, r1), colour);
  }

  /**
   * A flat plate of text from the shop: centred at `at`, facing `normal` (horizontal), `h` high; its width follows
   * the text. Nothing if the shop has no such text.
   */
  text(shop: PropShop, t: string, h: number, at: readonly [number, number, number], yaw: number, tilt = 0): this {
    const c = shop.text(t);
    if (!c) return this;
    const w = h * c.aspect;
    const g = new THREE.PlaneGeometry(w, h);
    const uvs = g.getAttribute('uv');
    // PlaneGeometry's uvs run 0..1 over the plate: map them into the cell.
    for (let i = 0; i < uvs.count; i++) uvs.setXY(i, c.uv[0] + (c.uv[2] - c.uv[0]) * uvs.getX(i), c.uv[1] + (c.uv[3] - c.uv[1]) * uvs.getY(i));
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')).setPosition(at[0], at[1], at[2]);
    return this.add(g, 0xffffff, m, { uv: 'own' });
  }

  get vertices(): number {
    return this.pos.length / 3;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * Lettering painted on a hull's side: a strip that follows the planking (found by casting rays at the shell),
 * centred at `zc` along the boat, its middle `yAt(z)` high, `h` tall, on side ±1. Reads bow-wards on starboard and
 * aft-wards on port, as a name does seen from either side.
 */
function hullText(m: Mesher, shop: PropShop, shell: THREE.Object3D[], t: string, h: number, side: number, zc: number, yAt: (z: number) => number): void {
  const c = shop.text(t);
  if (!c) return;
  const w = h * c.aspect;
  const segs = 8;
  const ray = new THREE.Raycaster();
  const pos: number[] = [];
  const uv: number[] = [];
  const out = (z: number, y: number) => {
    ray.set(V.set(side * 4, y, z), NV.set(-side, 0, 0));
    const hit = ray.intersectObjects(shell, false)[0];
    return hit ? hit.point.x + side * 0.014 : undefined;
  };
  for (let k = 0; k <= segs; k++) {
    const f = k / segs;
    // u runs left to right as seen: towards the bow (−z) on starboard, aft on port.
    const z = zc + (side > 0 ? 1 - 2 * f : 2 * f - 1) * (w / 2);
    const y = yAt(z);
    const xb = out(z, y - h / 2);
    const xt = out(z, y + h / 2);
    if (xb === undefined || xt === undefined) return;
    pos.push(xb, y - h / 2, z, xt, y + h / 2, z);
    const u = c.uv[0] + (c.uv[2] - c.uv[0]) * f;
    uv.push(u, c.uv[1], u, c.uv[3]);
  }
  const idx: number[] = [];
  for (let k = 0; k < segs; k++) {
    const a = k * 2;
    // Facing outboard. The strip runs forward on starboard and aft on port, so one order serves both sides. Gull
    // Britannia: (signs) wound the other way on port, every boat's name and number there faced into her planking and
    // was never drawn.
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  m.add(g, 0xffffff, undefined, { uv: 'own' });
}

const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

/** A mesh of the shop's material, casting and taking shadows. */
function meshOf(m: Mesher, shop: PropShop, name: string): THREE.Mesh {
  const mesh = new THREE.Mesh(m.build(), shop.material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ------------------------------------------------------------------ boats

export interface BoatLook {
  name: string;
  colour: number;
  /** Trawler: the larger boat with gallows, a tall mast and a mizzen. */
  trawler: boolean;
  /** Lying on the mud (a little over on her bilge), not afloat. */
  aground: boolean;
  /** Her place on the list (the registration number, which way she lies over). */
  list: number;
  /** The Dorothy May: her pot is a prop of its own, so the afterdeck is kept clear for it. */
  dorothy: boolean;
}

/** How far a boat lies over on the mud (rad), and which way. */
export const AGROUND_HEEL = 0.085;

/** Fishing registration: the port's letters and a number (Dartmouth's were DH). Invented numbers. */
const reg = (b: BoatLook) => `DH ${(b.dorothy ? 9 : 3 + ((b.list * 7) % 61)).toString()}`;

/** The texts a boat needs from the shop. */
export function boatTexts(b: Pick<BoatLook, 'name' | 'list' | 'dorothy'>): string[] {
  return [b.name, 'DARTMOUTH', reg(b as BoatLook)];
}

/**
 * A Devon crabber or a small motor trawler, about 10 m: a round-bilged wooden hull with sheer, planked and painted,
 * her name on both bows and across the transom; a wheelhouse forward of midships with its windows and door; a mast,
 * a pot hauler, tyres for fenders, pots and a dan buoy on deck. The trawler adds gallows with their trawl doors, a
 * tall mast through the wheelhouse roof and a mizzen. The deck is at 0.95 m (1.0 for a trawler), the wheelhouse roof
 * 1.9 m above it, as the missions' solids have them.
 */
export function buildBoat(look: BoatLook, shop: PropShop): THREE.Object3D {
  const big = look.trawler;
  const L = big ? 9.6 : 10;
  const beam = big ? 3.3 : 3.3;
  const deckAt = big ? 1.0 : 0.95;
  const bulwark = 0.38;
  const camber = 0.06;
  const spec: HullSpec = {
    length: L,
    beam,
    freeboard: deckAt + bulwark - camber,
    draft: 1.05,
    sheerBow: 0.62,
    sheerStern: 0.16,
    stemRake: 0.7,
    entry: 0.44,
    transom: big ? 0.66 : 0.58,
    transomRake: 0.3,
    deadrise: 0.4,
    flare: 0.12,
    bulwark,
    camber,
    bootTop: 0.1,
    stripe: [0.05, 0.15],
    colours: { bottom: PAL.bottom, boot: 0xe9e3cf, topsides: look.colour, stripe: 0xe9e3cf, deck: 0x8f7a5c, bulwarkInside: 0xd8d1bd },
    stations: 30,
    sections: 12,
  };
  const kit = new Kit();
  const h = hull(kit, spec, VMAT.paint);
  const built = kit.build('hull');
  const m = new Mesher();
  // The hull, its seams following the sheer down the topsides (and on the bulwarks' inside).
  for (const c of built.children) {
    const mesh = c as THREE.Mesh;
    m.add(mesh.geometry, null, undefined, {
      // (review 10, B-1) Planked right to the stem. A vertex within 0.2 m of the middle line was once left plain, and
      // every triangle from the stem to the first station had one corner on the planking strip and two on the white
      // spot: between them it ran through the sheet's empty part, which is not drawn, and the bow was an open slot.
      uv: (_x, y, z, _nx, ny) => (Math.abs(ny) < 0.75 && y < h.sheer(z) + 0.01 ? PropShop.plank(h.sheer(z) - y, z + L / 2) : PropShop.WHITE),
    });
  }
  const deck = (z: number) => h.deck(z) - camber * 0.6;
  // Capping rail and rubbing strake, following the sheer.
  for (const side of [-1, 1]) {
    const cap = h.sheerLine(side, 0.05, 0.02, 0.985).map((p) => p.add(V.set(0, 0.025, 0)).clone());
    m.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cap), 40, 0.05, 5, false), PAL.woodPale);
    const strake = h.sheerLine(side, -0.03, 0.03, 0.98).map((p) => p.clone().add(V.set(0, -0.26, 0)));
    m.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strake), 40, 0.045, 5, false), 0x3b2a1c);
  }
  // The rudder, hung on the transom.
  m.box(PAL.bottom, 0.08, 1.0, 0.7, 0, -0.55, L / 2 + 0.1);
  m.box(0x2a2a2a, 0.06, 0.1, 0.9, 0, -0.08, L / 2 + 0.1);

  // Names: on both bows, clear under the rubbing strake (signs: it ran through their feet) and lying on the planking; registration near the stem; name and
  // port across the transom.
  const shell = built.children as THREE.Mesh[];
  for (const side of [-1, 1]) {
    hullText(m, shop, shell, look.name, 0.3, side, -L / 2 + 2.6, (z) => h.sheer(z) - 0.42);
    hullText(m, shop, shell, reg(look), 0.3, side, -L / 2 + 1.15, (z) => h.sheer(z) - 0.42);
  }
  const zT = L / 2;
  const ray = new THREE.Raycaster();
  const sternAt = (y: number) => {
    ray.set(V.set(0, y, zT + 4), NV.set(0, 0, -1));
    return ray.intersectObjects(shell, false)[0]?.point.z ?? zT;
  };
  m.text(shop, look.name, 0.2, [0, h.sheer(L / 2) - 0.3, sternAt(h.sheer(L / 2) - 0.3) + 0.015], 0, -0.1);
  m.text(shop, 'DARTMOUTH', 0.12, [0, h.sheer(L / 2) - 0.52, sternAt(h.sheer(L / 2) - 0.52) + 0.015], 0, -0.1);

  // Fenders: old tyres on short ropes, three a side.
  for (const side of [-1, 1]) {
    for (const z of [-0.85, 1.35, 3.35]) {
      const hz = h.half(z) + 0.11;
      const y = h.sheer(z) - 0.42;
      m.add(new THREE.TorusGeometry(0.2, 0.075, 6, 12), PAL.tyre, M4(side * hz, y, z, 0, Math.PI / 2 + side * 0.15, 0));
      m.rod(PAL.rope, 0.012, [side * (hz - 0.05), y + 0.2, z], [side * (h.half(z) - 0.04), h.sheer(z) + 0.04, z], 4);
    }
  }

  // The wheelhouse: forward of midships, varnished below and white above, windows all round, a door aft, a canvas
  // roof with an overhang, and a stovepipe.
  const wz = -1.5;
  const d0 = deck(wz);
  const roof = deckAt + 1.9;
  const ww = 1.7;
  const wl = 1.9;
  const hh = roof - d0 - 0.07;
  m.box(0x7b5332, ww, 0.5, wl, 0, d0 + 0.25, wz);
  m.box(PAL.hullWhite, ww - 0.04, hh - 0.5, wl - 0.04, 0, d0 + 0.5 + (hh - 0.5) / 2, wz);
  const glass = 0x26323b;
  const sill = d0 + 0.95;
  const top = roof - 0.2;
  const gh = top - sill;
  // Front: three panes, raked a little.
  for (const x of [-0.55, 0, 0.55]) m.box(glass, 0.46, gh, 0.03, x, sill + gh / 2, wz - wl / 2 + 0.005);
  m.box(PAL.woodDark, ww + 0.02, 0.06, 0.05, 0, sill - 0.02, wz - wl / 2);
  // Sides: two panes each, and a drop window.
  for (const side of [-1, 1]) {
    for (const z of [-0.45, 0.25]) m.box(glass, 0.03, gh * 0.85, 0.55, side * (ww / 2 + 0.005), sill + gh * 0.45, wz + z);
    m.box(PAL.woodDark, 0.05, 0.06, wl + 0.02, side * (ww / 2), sill - 0.02, wz);
  }
  // Door aft, with a window; a lifebuoy beside it.
  m.box(0x6a4529, 0.62, hh - 0.12, 0.03, 0.4, d0 + (hh - 0.12) / 2 + 0.02, wz + wl / 2 + 0.01);
  m.box(glass, 0.36, 0.32, 0.02, 0.4, d0 + hh - 0.45, wz + wl / 2 + 0.03);
  {
    const g = new THREE.TorusGeometry(0.22, 0.055, 6, 16);
    const p = g.getAttribute('position');
    const c = new Float32Array(p.count * 3);
    const o = new THREE.Color().setHex(0xd8451b, THREE.SRGBColorSpace);
    const w = new THREE.Color().setHex(0xf2f0e6, THREE.SRGBColorSpace);
    for (let i = 0; i < p.count; i++) {
      const band = Math.abs(Math.sin(2 * Math.atan2(p.getY(i), p.getX(i)))) > 0.88 ? w : o;
      c.set([band.r, band.g, band.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    m.add(g, null, M4(-0.38, d0 + hh * 0.6, wz + wl / 2 + 0.07));
  }
  // Roof: canvas over boards, a rim, an overhang forward (a peak over the windows).
  m.box(0xb8b29c, ww + 0.18, 0.07, wl + 0.25, 0, roof - 0.035, wz - 0.05);
  m.box(PAL.woodDark, ww + 0.2, 0.05, 0.05, 0, roof - 0.07, wz - wl / 2 - 0.17);
  // (strakes) What a gull on it looks at: the canvas's three cloths with their seams tacked down, a newer patch, the paint
  // trodden through where he steps up, soot about the pipe's plate, a grab rail each side and a line coiled by the edge.
  for (const [x, hex] of [[-0.6, 0xb3ac94], [0, 0xbdb7a2], [0.6, 0xaea78f]] as const) m.box(hex, 0.56, 0.006, wl + 0.16, x, roof + 0.001, wz - 0.05);
  for (const x of [-0.3, 0.3]) m.box(0x9d967f, 0.045, 0.012, wl + 0.2, x, roof + 0.002, wz - 0.05);
  m.box(0xc9c5b4, 0.34, 0.009, 0.27, -0.56, roof + 0.003, wz + 0.42, 0.06);
  m.box(0x8a8470, 0.42, 0.007, 0.3, 0.02, roof + 0.002, wz + 0.78, -0.1);
  m.box(0x3a3834, 0.27, 0.014, 0.27, 0.45, roof + 0.004, wz + 0.6);
  m.box(0x837e6e, 0.4, 0.008, 0.62, 0.5, roof + 0.002, wz + 0.42, 0.12);
  for (const side of [-1, 1]) {
    m.rod(PAL.woodDark, 0.022, [side * 0.82, roof + 0.075, wz - 0.75], [side * 0.82, roof + 0.075, wz + 0.7], 6);
    for (const z of [-0.7, -0.02, 0.65]) m.box(PAL.woodDark, 0.045, 0.075, 0.07, side * 0.82, roof + 0.035, wz + z);
  }
  for (let i = 0; i < 3; i++) m.add(new THREE.TorusGeometry(0.15 - i * 0.012, 0.018, 4, 14).rotateX(Math.PI / 2), i === 1 ? 0xa8946c : PAL.rope, M4(-0.55, roof + 0.02 + i * 0.03, wz - 0.32, 0, 0, 0));
  m.post(0x1d1d1f, 0.06, 0.06, roof, roof + 0.55, 0.45, wz + 0.6, 8);
  m.post(0x1d1d1f, 0.09, 0.07, roof + 0.55, roof + 0.62, 0.45, wz + 0.6, 8);
  // Masthead light on the roof's fore edge (white) and a horn.
  m.box(0xf6f1d6, 0.1, 0.14, 0.1, -0.5, roof + 0.07, wz - wl / 2 + 0.15);

  // The mast and its rigging.
  if (big) {
    // Through the wheelhouse roof (her mast is a perch: its top at 7.6 m), a crosstree, a derrick, stays.
    const mz = -1.2;
    const mTop = deckAt + 6.6;
    m.post(PAL.wood, 0.1, 0.07, roof, mTop - 0.05, 0, mz, 8);
    m.post(PAL.woodDark, 0.09, 0.09, mTop - 0.05, mTop, 0, mz, 8);
    m.box(PAL.woodDark, 1.3, 0.07, 0.08, 0, mTop - 1.6, mz);
    m.box(0xf6f1d6, 0.1, 0.16, 0.1, 0, mTop - 1.0, mz - 0.1);
    m.rod(0x2a2a2a, 0.01, [0, mTop - 0.3, mz], [0, h.sheer(-L / 2) + 0.05, -L / 2 + 0.25], 3);
    for (const side of [-1, 1]) m.rod(0x2a2a2a, 0.008, [side * 0.6, mTop - 1.6, mz], [side * (h.half(0) - 0.05), h.sheer(0), 0.3], 3);
    m.rod(PAL.woodPale, 0.05, [0, deck(-3.2) + 0.9, -3.0], [0, roof + 2.0, mz - 0.1], 6);
    // Mizzen aft, its sail furled on the boom.
    const zz = 3.6;
    m.post(PAL.wood, 0.07, 0.05, deck(zz), deck(zz) + 3.4, 0, zz, 8);
    m.rod(PAL.woodPale, 0.045, [0, deck(zz) + 1.15, zz], [0, deck(zz) + 1.1, L / 2 + 0.6], 6);
    m.add(tube('z', [[zz + 0.1, 0.08, 0.1], [zz + 0.8, 0.12, 0.15], [L / 2 - 0.2, 0.1, 0.12], [L / 2 + 0.5, 0.05, 0.06]], { seg: 7, smooth: 2 }).translate(0, deck(zz) + 1.28, 0), 0x9a4a2c);
    // Gallows on the starboard side, fore and aft, with a trawl door hung on each.
    for (const gz of [-3.0, 2.2]) {
      const gx = h.half(gz) - 0.15;
      const gy = deck(gz);
      m.rod(0x2e3033, 0.05, [gx - 0.4, gy, gz], [gx - 0.2, gy + 1.5, gz], 6);
      m.rod(0x2e3033, 0.05, [gx + 0.05, h.sheer(gz), gz], [gx + 0.25, gy + 1.5, gz], 6);
      m.rod(0x2e3033, 0.05, [gx - 0.2, gy + 1.5, gz], [gx + 0.25, gy + 1.5, gz], 6);
      m.box(0x4a3a2a, 0.08, 0.7, 1.4, gx + 0.38, gy + 0.85, gz, 0, 0, -0.08);
      m.box(0x2e3033, 0.1, 0.08, 1.4, gx + 0.38, gy + 0.52, gz, 0, 0, -0.08);
      // (things) Hung by two chains from the gallows' head: it hung by nothing.
      for (const dz of [-0.4, 0.4]) m.rod(0x2e3033, 0.018, [gx + 0.24, gy + 1.5, gz], [gx + 0.41, gy + 1.18, gz + dz], 4);
    }
    // The trawl winch forward of the wheelhouse, and the net heaped aft.
    m.add(new THREE.CylinderGeometry(0.24, 0.24, 1.1, 12).rotateZ(Math.PI / 2), 0x2f4b3d, M4(0, deck(-2.95) + 0.35, -2.95));
    m.box(0x2f4b3d, 1.4, 0.18, 0.5, 0, deck(-2.95) + 0.09, -2.95);
    m.add(ball(0.75, 0, 0, 0, 1.1, 0.42, 1.3, 10), PAL.net, M4(-0.6, deck(1.6) + 0.12, 1.6));
    m.add(ball(0.14, 0, 0, 0, 1, 1, 1, 8), 0xd9772b, M4(-0.2, deck(1.6) + 0.42, 1.3));
    m.add(ball(0.12, 0, 0, 0, 1, 1, 1, 8), 0xd9772b, M4(-1.0, deck(1.6) + 0.35, 2.0));
  } else {
    // A short mast forward with a crosstree and its light, a steadying sail rolled on its boom, a derrick for the
    // pots, and the hauler at the starboard rail.
    const mz = -3.2;
    const mb = deck(mz);
    const mTop = deckAt + 4.5;
    m.post(PAL.wood, 0.075, 0.05, mb, mTop, 0, mz, 8);
    m.box(PAL.woodDark, 0.9, 0.06, 0.07, 0, mTop - 0.9, mz);
    m.box(0xf6f1d6, 0.09, 0.14, 0.09, 0, mTop - 0.55, mz - 0.08);
    m.rod(0x2a2a2a, 0.008, [0, mTop - 0.15, mz], [0, h.sheer(-L / 2) + 0.05, -L / 2 + 0.25], 3);
    m.rod(0x2a2a2a, 0.008, [0, mTop - 0.2, mz], [0, roof, wz - 0.2], 3);
    for (const side of [-1, 1]) m.rod(0x2a2a2a, 0.007, [side * 0.42, mTop - 0.9, mz], [side * (h.half(mz) - 0.05), h.sheer(mz), mz + 0.4], 3);
    m.rod(PAL.woodPale, 0.04, [0, mb + 0.9, mz + 0.1], [0, mb + 2.4, mz + 1.15], 6);
    const hx = h.half(-0.3) - 0.35;
    m.post(0x2e3033, 0.07, 0.06, deck(-0.3), deck(-0.3) + 0.85, hx, -0.3, 8);
    m.add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), 0x8a8f8f, M4(hx, deck(-0.3) + 0.92, -0.3, 0, 0, Math.PI / 2));
    m.rod(0x2e3033, 0.035, [hx, deck(-0.3) + 0.85, -0.3], [hx + 0.55, deck(-0.3) + 1.35, -0.45], 5);
    m.add(new THREE.TorusGeometry(0.07, 0.02, 5, 10), 0x2e3033, M4(hx + 0.58, deck(-0.3) + 1.28, -0.45, 0, Math.PI / 2, 0));
  }

  // Deck gear: pots stacked aft (not on the Dorothy May's afterdeck, where her own pot is), fish boxes, a coil of
  // rope, and a dan buoy with its flag against the wheelhouse.
  const pot = (x: number, y: number, z: number, ry: number) => {
    m.box(0x4a3424, 0.62, 0.05, 0.46, x, y + 0.025, z, 0, ry, 0);
    const arch = new THREE.CylinderGeometry(0.23, 0.23, 0.6, 10, 1, false, 0, Math.PI);
    arch.rotateZ(Math.PI / 2);
    arch.rotateY(ry);
    m.add(arch, PAL.withy, M4(x, y + 0.05, z));
    m.add(new THREE.TorusGeometry(0.07, 0.02, 4, 8).rotateX(Math.PI / 2), 0x5a4128, M4(x, y + 0.28, z));
  };
  if (!look.dorothy) {
    const pz = big ? 3.0 : 3.1;
    pot(-0.55, deck(pz), pz, 0.1);
    pot(0.15, deck(pz), pz + 0.15, -0.08);
    pot(-0.25, deck(pz) + 0.3, pz + 0.05, 0.25);
  } else {
    pot(-0.85, deck(3.9), 3.9, 0.2);
  }
  if (!big) {
    m.box(0x9c7b52, 0.55, 0.26, 0.38, -0.95, deck(1.3) + 0.13, 1.3, 0, 0.3, 0);
    m.box(0x8a6b45, 0.55, 0.26, 0.38, -0.9, deck(1.3) + 0.39, 1.35, 0, 0.1, 0);
  }
  m.add(new THREE.TorusGeometry(0.22, 0.06, 5, 14).rotateX(Math.PI / 2), PAL.rope, M4(0.9, deck(1.8) + 0.06, 1.8));
  m.add(new THREE.TorusGeometry(0.15, 0.055, 5, 12).rotateX(Math.PI / 2), PAL.rope, M4(0.9, deck(1.8) + 0.15, 1.8));
  // Dan buoy: a pole through a cork float, a black flag.
  const dz = wz + wl / 2 + 0.25;
  const dx = -ww / 2 + 0.15;
  m.rod(PAL.woodPale, 0.025, [dx, deck(dz), dz], [dx - 0.25, deck(dz) + 3.0, dz + 0.3], 5);
  m.add(ball(0.17, 0, 0, 0, 1, 1.3, 1, 8), 0xd9772b, M4(dx - 0.05, deck(dz) + 0.6, dz + 0.06));
  m.add(slab([[0, 0], [0.42, 0.05], [0.42, 0.3], [0, 0.32]], 0.01), 0x161616, M4(dx - 0.25, deck(dz) + 2.75, dz + 0.3, Math.PI / 2, 0.4, 0));

  const g = new THREE.Group();
  g.name = `boat:${look.name}`;
  const body = new THREE.Group();
  body.name = 'heel';
  // A boat on the mud lies over on her bilge: about the deck line, so that her deck and wheelhouse roof stay where
  // the gull stands on them.
  if (look.aground) {
    body.position.y = deckAt;
    body.rotation.z = (look.list % 2 ? 1 : -1) * AGROUND_HEEL;
    const inner = meshOf(m, shop, 'boat');
    inner.position.y = -deckAt;
    body.add(inner);
  } else body.add(meshOf(m, shop, 'boat'));
  g.add(body);
  return g;
}

// ------------------------------------------------------------------ the other props (Files 1 to 3)

const lathe = (profile: readonly (readonly [number, number])[], seg = 12) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);

/** A soft colour change across a part: each face painted by its centre's height. */
const banded = (geo: THREE.BufferGeometry, pick: (y: number) => number): THREE.BufferGeometry => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    COL.setHex(pick((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3), THREE.SRGBColorSpace);
    for (let k = 0; k < 3; k++) c.set([COL.r, COL.g, COL.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};

/** The garrison's badge (invented): a brass lozenge with a teal pip, facing +z, `s` across. */
function badge(m: Mesher, x: number, y: number, z: number, s: number, ry = 0): void {
  m.add(new THREE.CylinderGeometry(s / 2, s / 2, 0.02, 4).rotateX(Math.PI / 2), PAL.brass, M4(x, y, z, 0, ry, 0), { flat: true });
  m.add(new THREE.CylinderGeometry(s * 0.17, s * 0.17, 0.03, 10).rotateX(Math.PI / 2), PAL.badgePip, M4(x, y, z, 0, ry, 0));
}

/**
 * File 1's nest on a flat roof, and the Resistance's pantry: (trifles) a herring gull's own, a heap pulled about by the beak.
 * Sticks bent and laid across each other round the rim, bladder wrack dried black on it, an end of blue rope with its
 * strands come apart, a cup of dead grass pressed round, and her own down caught in it. Each thing takes its place and its
 * bend from its number.
 */
export function buildNest(m: Mesher): void {
  const T = Math.PI * 2;
  type P = readonly [number, number, number];
  const at = (a: number, r: number, y: number): P => [Math.cos(a) * r, y, Math.sin(a) * r];
  // The heap itself: dark in its depths, where the sticks leave gaps, and paler in the cup.
  const heap = lathe([[0, 0.066], [0.17, 0.068], [0.27, 0.084], [0.33, 0.118], [0.375, 0.142], [0.415, 0.134], [0.455, 0.092], [0.475, 0.04], [0.49, 0]].reverse() as [number, number][], 26);
  const hp = heap.getAttribute('position');
  for (let i = 0; i < hp.count; i++) {
    const r = Math.hypot(hp.getX(i), hp.getZ(i));
    // (By its bearing, so the seam where the lathe closes stays closed.)
    const k = r < 0.3 ? 0 : 0.055 * Math.sin(Math.atan2(hp.getZ(i), hp.getX(i)) * 9 + hp.getY(i) * 60) + 0.03 * Math.sin(Math.atan2(hp.getZ(i), hp.getX(i)) * 5);
    hp.setXYZ(i, hp.getX(i) * (1 + k), hp.getY(i) * (1 + 1.4 * k), hp.getZ(i) * (1 + k));
  }
  heap.computeVertexNormals();
  m.add(tinted(heap, (x, y, z) => {
    const r = Math.hypot(x, z);
    const n = speck(Math.round(x * 41), Math.round(z * 41));
    return r < 0.36 ? mix(mix(0x776a49, 0x9a8d6c, n), 0x4a3c22, r > 0.3 ? 0.35 : 0.1) : mix(mix(0x241b10, 0x54432a, n * 0.8), 0x120d08, y < 0.05 ? 0.5 : 0);
  }), null);
  // Sticks: bent, tapering, grey ones and brown, across each other two and three deep.
  const BARK = [0x6b5136, 0x7d6241, 0x5a4a38, 0x8a7a63, 0x4b3a29, 0x94876f];
  for (let i = 0; i < 80; i++) {
    const [p, q, k] = [speck(i, 1), speck(i, 2), speck(i, 3)];
    const a = (i / 80) * T * 4.13 + p * 0.5;
    const deep = i % 4;
    const r = 0.4 + deep * 0.032 + (q - 0.5) * 0.05;
    const len = 0.17 + 0.2 * k;
    // Along the rim, and across it by a third of a turn one way and the other.
    const t = a + Math.PI / 2 + (i % 2 ? 1 : -1) * (0.18 + 0.5 * p);
    const y = 0.158 - deep * 0.038 + q * 0.024;
    const c = at(a, r, y);
    const e = (s: number, up: number): P => {
      const x = c[0] + Math.cos(t) * len * s;
      const z = c[2] + Math.sin(t) * len * s;
      // No end of one sticks out past the roof's own ring of space, nor into the cup.
      const d = Math.hypot(x, z);
      const g = Math.min(1.12, Math.max(0.33, d) / d);
      return [x * g, Math.max(0.012, y + up), z * g];
    };
    const r0 = 0.0062 + 0.0052 * speck(i, 4);
    const bark = BARK[i % BARK.length]!;
    m.add(tinted(sweep([e(-0.95, -0.012 - 0.02 * q), [c[0] * (1 + 0.03 * (k - 0.3)), y + 0.01 + 0.012 * p, c[2] * (1 + 0.03 * (k - 0.3))], e(1, -0.02 + 0.03 * k)], (u) => r0 * (1 - 0.45 * u), 5), (_x, vy) => mix(0x2a2018, bark, 0.35 + 0.65 * Math.min(1, Math.max(0, (vy - 0.03) / 0.09)))), null);
  }
  // Bladder wrack, dried: flat straps over the rim, their edges curled, a bladder here and there.
  for (let i = 0; i < 7; i++) {
    const a = 0.5 + i * 0.93 + 0.3 * speck(i, 6);
    const w = 0.03 + 0.014 * speck(i, 7);
    m.add(tinted(sweep([at(a, 0.35, 0.128), at(a + 0.12, 0.41, 0.186), at(a + 0.2, 0.47, 0.15), at(a + 0.33, 0.52, 0.05), at(a + 0.42, 0.55, 0.012)], (u) => w * (0.5 + 0.8 * Math.sin(Math.PI * Math.min(0.94, u + 0.1))), 6, { extra: 1, flat: 0.16 }), (x, y, z) => mix(0x23240f, 0x59511f, speck(Math.round(x * 55), Math.round(z * 55 + y * 30)))), null);
    for (let k = 0; k < 3; k++) m.add(new THREE.SphereGeometry(0.0095, 5, 4), 0x4b4a1c, M4(...at(a + 0.13 + k * 0.05, 0.425 + k * 0.026, 0.186 - k * 0.022)));
  }
  // The rope's end: two of its strands wound, then come apart.
  const line = (u: number): P => at(0.62 + u * 1.25, 0.405 + 0.05 * Math.sin(u * 5), 0.186 - 0.018 * Math.sin(u * 3.1));
  for (const s of [0, 1, 2]) {
    const path: P[] = Array.from({ length: 22 }, (_, i) => {
      const [x, y, z] = line(i / 21);
      const w = i * 1.15 + (s * T) / 3;
      return [x * (1 + 0.016 * Math.cos(w)), y + 0.0066 * Math.sin(w), z * (1 + 0.016 * Math.cos(w))];
    });
    m.add(tinted(sweep(path, () => 0.0072, 5), (x, _y, z) => mix(0x2b5068, 0x6d8791, 0.55 * speck(Math.round(x * 90), Math.round(z * 90)))), null);
    const [x, y, z] = line(1);
    for (let k = 0; k < 3; k++) {
      const b = 1.95 + 0.35 * (s - 1) + 0.16 * (k - 1);
      m.add(sweep([[x, y, z], [x + Math.cos(b) * 0.04, y + 0.012 * (k - 0.5), z + Math.sin(b) * 0.035], [x + Math.cos(b + 0.3) * 0.075, y - 0.02 - 0.01 * k, z + Math.sin(b + 0.3) * 0.06]], (u) => 0.0034 * (1 - 0.7 * u), 4), 0x6d8c9b);
    }
  }
  // The lining: dead grass, bent round the cup.
  for (let i = 0; i < 92; i++) {
    const [p, q, k] = [speck(i, 11), speck(i, 12), speck(i, 13)];
    const a = i * 2.399;
    const r = 0.09 + 0.27 * Math.sqrt(p);
    const turn = (0.5 + 0.7 * q) * (i % 2 ? 1 : -1) * Math.min(1, 0.2 / r);
    const y = (x: number) => 0.072 + 0.075 * Math.max(0, (x - 0.2) / 0.17) ** 1.6 + 0.01 * k;
    const r2 = Math.min(0.37, r + 0.07 * (k - 0.35));
    m.add(sweep([at(a - turn * 0.5, r, y(r)), at(a, r * 1.02 + 0.006, y(r) + 0.012 * q), at(a + turn * 0.5, r2, y(r2) + 0.012 * p)], (u) => 0.0034 * (1 - 0.7 * u), 3, { caps: false }), mix(0xb8aa82, 0x82774f, q));
  }
  // Down, her own: white and a pale grey, curled, caught where the grass holds it.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.05 + 0.4;
    const r = 0.17 + 0.23 * speck(i, 21);
    const y = r < 0.36 ? 0.09 + 0.08 * Math.max(0, (r - 0.2) / 0.16) ** 1.6 : 0.176;
    const l = 0.034 + 0.026 * speck(i, 22);
    const b = a + 1.1 + speck(i, 23);
    const [x, , z] = at(a, r, 0);
    m.add(sweep([[x, y, z], [x + Math.cos(b) * l * 0.5, y + 0.012, z + Math.sin(b) * l * 0.5], [x + Math.cos(b + 0.4) * l, y + 0.026, z + Math.sin(b + 0.4) * l]], (u) => 0.0125 * Math.sin(Math.PI * (0.08 + 0.87 * u)), 4, { extra: 1, flat: 0.2 }), i % 3 ? 0xeceae2 : 0xb9bdbf);
  }
  // The pantry: a tin of sardines, its lid rolled back on the key, three left; and a crust.
  const tin = M4(0.17, 0.078, 0.04, 0, 0.4, 0);
  m.add(tube('y', [[0, 0.054, 0.034], [0.022, 0.056, 0.036], [0.025, 0.058, 0.038], [0.024, 0.053, 0.033], [0.008, 0.052, 0.032]], { seg: 24, sq: 5 }), 0xb9bcbf, tin);
  m.add(new THREE.BoxGeometry(0.098, 0.002, 0.058), 0x7a6a35, tin.clone().multiply(M4(0, 0.012, 0)));
  for (let i = 0; i < 3; i++) m.add(tinted(sweep([[-0.045, 0.017, 0], [-0.02, 0.0185, 0], [0.02, 0.0185, 0], [0.044, 0.0165, 0]], (u) => 0.0088 * Math.sin(Math.PI * (0.16 + 0.76 * u)), 7, { extra: 1, flat: 0.7 }), (_x, y) => mix(0x9aa3a8, 0x3b4850, (y - 0.014) / 0.01)), null, tin.clone().multiply(M4(0, 0, -0.018 + i * 0.018)));
  m.add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.064, 12).rotateX(Math.PI / 2), 0xd8c79a, tin.clone().multiply(M4(-0.056, 0.031, 0)));
  m.add(new THREE.TorusGeometry(0.0085, 0.0016, 5, 12).rotateX(Math.PI / 2), 0x8e9296, tin.clone().multiply(M4(-0.056, 0.031, 0.046)));
  m.add(tinted(new THREE.SphereGeometry(1, 14, 9), (x, y, z) => (z > 0.35 ? mix(0xe2c993, 0xc9a765, speck(Math.round(x * 9), Math.round(y * 9))) : mix(PAL.crust, 0x6f4419, 0.5 + 0.5 * y))).scale(0.046, 0.021, 0.034), null, M4(-0.14, 0.094, -0.08, 0.35, 1.1, 0));
}

/** The quay lamp: a Victorian cast-iron post on a fluted base, a ladder bar, a four-sided lantern under a cap. */
function buildLamp(m: Mesher, glass: Mesher): void {
  const I = 0x263a33;
  m.add(lathe([[0.2, 0], [0.2, 0.08], [0.17, 0.12], [0.15, 0.42], [0.11, 0.5], [0.09, 0.56], [0.075, 0.62]], 12), I);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.rod(I, 0.018, [Math.cos(a) * 0.158, 0.13, Math.sin(a) * 0.158], [Math.cos(a) * 0.14, 0.42, Math.sin(a) * 0.14], 4);
  }
  m.add(lathe([[0.07, 0.6], [0.06, 1.2], [0.055, 3.3], [0.075, 3.38], [0.06, 3.45], [0.06, 3.62]], 10), I);
  // The ladder bar, for the lamplighter.
  m.rod(I, 0.025, [-0.34, 3.55, 0], [0.34, 3.55, 0], 6);
  for (const x of [-0.34, 0.34]) m.add(new THREE.SphereGeometry(0.035, 6, 4), I, M4(x, 3.55, 0));
  // Lantern: a collar, four panes between corner posts, a cap and a finial; its top is the perch at 4.25 m.
  m.add(lathe([[0.06, 3.62], [0.15, 3.78], [0.17, 3.82]], 4).rotateY(Math.PI / 4), I, undefined, { flat: true });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    m.rod(I, 0.014, [Math.cos(a) * 0.17, 3.82, Math.sin(a) * 0.17], [Math.cos(a) * 0.2, 4.1, Math.sin(a) * 0.2], 4);
  }
  glass.add(lathe([[0.155, 3.83], [0.185, 4.09]], 4).rotateY(Math.PI / 4), PAL.glass, undefined, { flat: true });
  m.add(lathe([[0.22, 4.09], [0.23, 4.12], [0.15, 4.19], [0.05, 4.22], [0.03, 4.25], [0.0, 4.25]], 4).rotateY(Math.PI / 4), I, undefined, { flat: true });
}

/** The Dorothy May's pot, a Devon parlour pot: slatted base, withy hoops netted over, a hatch on top (the 'lid'). */
function buildLobsterPot(m: Mesher, lid: Mesher): void {
  for (const z of [-0.22, -0.07, 0.08, 0.22]) m.box(0x5a4028, 0.76, 0.04, 0.1, 0, 0.02, z);
  for (const x of [-0.36, 0.36]) m.box(0x4a3424, 0.05, 0.06, 0.56, x, 0.04, 0);
  // Hoops across, battens along, and the netting between: tarred twine.
  for (const x of [-0.34, -0.12, 0.12, 0.34]) {
    const hoop = new THREE.TorusGeometry(0.27, 0.014, 4, 14, Math.PI);
    hoop.rotateY(Math.PI / 2);
    m.add(hoop, PAL.withy, M4(x, 0.06, 0));
  }
  for (let k = 1; k < 6; k++) {
    const a = (k / 6) * Math.PI;
    const y = 0.06 + Math.sin(a) * 0.27;
    const z = Math.cos(a) * 0.27;
    m.rod(k === 3 ? PAL.withy : PAL.net, k === 3 ? 0.012 : 0.006, [-0.36, y, z], [0.36, y, z], 3);
  }
  for (let i = 0; i < 9; i++) {
    const x = -0.32 + i * 0.08;
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * Math.PI;
      const a1 = ((k + 1) / 6) * Math.PI;
      m.rod(PAL.net, 0.004, [x, 0.06 + Math.sin(a0) * 0.27, Math.cos(a0) * 0.27], [x + 0.04, 0.06 + Math.sin(a1) * 0.27, Math.cos(a1) * 0.27], 3);
    }
  }
  // The eye (the parlour's funnel) at one end, and the bait line.
  m.add(new THREE.TorusGeometry(0.1, 0.02, 4, 10), PAL.rope, M4(-0.36, 0.2, 0, 0, Math.PI / 2, 0));
  m.add(new THREE.ConeGeometry(0.1, 0.22, 8, 1, true).rotateZ(-Math.PI / 2), PAL.net, M4(-0.26, 0.2, 0));
  // The hatch, hinged along its back edge (the view swings it open).
  lid.box(0x4a3424, 0.3, 0.025, 0.3, 0, 0, 0.15);
  lid.box(0x3a2a1c, 0.32, 0.03, 0.04, 0, 0.005, 0.02);
  lid.rod(PAL.rope, 0.01, [0.1, 0.02, 0.28], [-0.1, 0.02, 0.28], 4);
}

/** The Embankment bench: cast-iron ends with arms, oak slats with gaps (the clerk shows through from behind). */
function buildBench(m: Mesher): void {
  const I = 0x24372e;
  const L = 1.8;
  for (const x of [-L / 2 + 0.05, L / 2 - 0.05]) {
    // A scrolled end in profile: front leg, back leg rising into the back, an arm.
    m.rod(I, 0.03, [x, 0, -0.2], [x, 0.44, -0.18], 5);
    m.rod(I, 0.03, [x, 0, 0.22], [x, 0.44, 0.17], 5);
    m.rod(I, 0.028, [x, 0.44, 0.17], [x, 0.86, 0.29], 5);
    m.rod(I, 0.026, [x, 0.44, -0.22], [x, 0.44, 0.2], 5);
    m.rod(I, 0.026, [x, 0.64, -0.22], [x, 0.64, 0.2], 5);
    m.rod(I, 0.024, [x, 0.44, -0.2], [x, 0.64, -0.22], 5);
    m.add(new THREE.SphereGeometry(0.035, 6, 4), I, M4(x, 0.64, -0.24));
    m.add(new THREE.TorusGeometry(0.06, 0.016, 4, 10, Math.PI * 1.5), I, M4(x, 0.06, -0.24, 0, Math.PI / 2, 0));
  }
  // Seat: four slats; back: three, with gaps.
  for (let i = 0; i < 4; i++) m.box(0x9a7347, L, 0.035, 0.085, 0, 0.462, -0.17 + i * 0.11);
  for (let i = 0; i < 3; i++) {
    const y = 0.56 + i * 0.12;
    m.box(0x9a7347, L - 0.04, 0.075, 0.03, 0, y, 0.205 + (y - 0.44) * 0.27, -0.25, 0, 0);
  }
  // A brass plate on the back rail: in memory of somebody.
  m.box(PAL.brass, 0.18, 0.04, 0.01, 0, 0.8, 0.27 - 0.1, -0.25, 0, 0);
}

/** The clerk's chips: a sheet of newspaper opened round them, printed in columns. */
function buildChipPaper(m: Mesher): void {
  // A crumple: the corners lifted.
  const lift = (x: number, z: number) => 0.004 + (x * x + z * z) * 0.35;
  const sheet = new THREE.PlaneGeometry(0.48, 0.42, 6, 6).rotateX(-Math.PI / 2);
  const p = sheet.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getX(i), p.getZ(i)));
  sheet.computeVertexNormals();
  m.add(sheet, PAL.newsprint);
  const under = sheet.clone();
  m.add(flipped(under), 0xc9c5b8);
  // Columns of print, and a headline.
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 6; r++) {
      const x = -0.165 + c * 0.11;
      const z = -0.17 + r * 0.028 + (c % 2) * 0.17;
      if (z > 0.17) continue;
      m.box(0x77746c, 0.09, 0.001, 0.01, x, lift(x, z) + 0.002, z);
    }
  }
  m.box(PAL.ink, 0.3, 0.001, 0.03, 0, lift(0, 0.18) + 0.003, 0.18);
}

/** The same sheet seen from its other side. */
function flipped(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const ix = g.index;
  if (ix) for (let i = 0; i < ix.count; i += 3) {
    const b = ix.getX(i + 1);
    ix.setX(i + 1, ix.getX(i + 2));
    ix.setX(i + 2, b);
  }
  g.computeVertexNormals();
  return g;
}

/** The bakery's windowsill: a stone sill on corbels, a checked cloth, a cooling rack for the pasty. */
function buildSill(m: Mesher): void {
  m.box(0xe8e4d8, 1.1, 0.08, 0.42, 0, -0.04, 0);
  m.box(0xd9d4c6, 1.14, 0.02, 0.44, 0, -0.085, 0.005);
  for (const x of [-0.42, 0.42]) m.box(0xd9d4c6, 0.1, 0.16, 0.14, x, -0.16, 0.1);
  // A blue-and-white checked cloth, the rack on it (the pasty lies on the rack).
  const cloth = new THREE.PlaneGeometry(0.5, 0.34, 6, 4).rotateX(-Math.PI / 2);
  m.add(
    banded(cloth, () => 0xffffff),
    null,
    M4(0, 0.002, 0),
  );
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2 === 0) m.box(0x3d6fb0, 0.083, 0.002, 0.085, -0.208 + i * 0.083, 0.004, -0.128 + k * 0.085);
  for (let i = 0; i < 5; i++) m.rod(PAL.steel, 0.004, [-0.15 + i * 0.075, 0.012, -0.11], [-0.15 + i * 0.075, 0.012, 0.11], 3);
  for (const z of [-0.11, 0.11]) m.rod(PAL.steel, 0.004, [-0.17, 0.012, z], [0.17, 0.012, z], 3);
}

/** The courier's table: a folding field desk with a field telephone, an in-tray, a stamp and its pad, an inkwell. */
function buildTable(m: Mesher): void {
  const W = 0.9;
  const D = 1.3;
  m.box(0x8a6542, W, 0.04, D, 0, 0.76, 0);
  m.box(0x6e4f33, W - 0.08, 0.06, D - 0.08, 0, 0.71, 0);
  // Folding legs in an X at each end.
  for (const z of [-D / 2 + 0.12, D / 2 - 0.12]) {
    m.rod(0x5a4028, 0.022, [-W / 2 + 0.06, 0, z], [W / 2 - 0.06, 0.7, z], 5);
    m.rod(0x5a4028, 0.022, [W / 2 - 0.06, 0, z], [-W / 2 + 0.06, 0.7, z], 5);
  }
  m.rod(0x5a4028, 0.018, [0, 0.35, -D / 2 + 0.12], [0, 0.35, D / 2 - 0.12], 5);
  // On it (the dispatch lies in the middle, a little north): a field telephone in its case, an in-tray of forms,
  // a rubber stamp on its pad, an inkwell and pen.
  const t = 0.78;
  m.box(0x4a3a26, 0.2, 0.12, 0.26, -0.28, t + 0.06, 0.4);
  m.box(0x1d1d1f, 0.04, 0.05, 0.2, -0.3, t + 0.145, 0.4);
  m.add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8).rotateX(Math.PI / 2), 0x1d1d1f, M4(-0.3, t + 0.16, 0.3));
  m.add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8).rotateX(Math.PI / 2), 0x1d1d1f, M4(-0.3, t + 0.16, 0.5));
  m.box(0x3a3a3a, 0.02, 0.06, 0.02, -0.18, t + 0.09, 0.46);
  m.box(0x5b6b4c, 0.26, 0.05, 0.34, 0.26, t + 0.025, 0.42);
  for (let i = 0; i < 4; i++) m.box(i % 2 ? PAL.paper : 0xe6dcc0, 0.22, 0.006, 0.3, 0.26 + (i % 2) * 0.006, t + 0.03 + i * 0.007, 0.42 + (i % 3) * 0.004);
  m.box(0x2b3a6b, 0.12, 0.012, 0.08, 0.28, t + 0.006, -0.42);
  m.post(0x5a3819, 0.018, 0.016, t + 0.012, t + 0.07, 0.25, -0.42, 6);
  m.add(new THREE.SphereGeometry(0.03, 8, 5), 0x5a3819, M4(0.25, t + 0.08, -0.42));
  m.post(0x223, 0.03, 0.026, t, t + 0.05, -0.3, -0.45, 8);
  m.rod(0x7a2a2a, 0.006, [-0.3, t + 0.05, -0.45], [-0.36, t + 0.15, -0.5], 4);
}

/** (castlefolk) A field telephone in its case on a bracket against a wall (its back at z 0, the room towards −z). */
function buildWallPhone(m: Mesher): void {
  m.box(0x5a4028, 0.34, 0.03, 0.2, 0, -0.015, -0.1);
  for (const x of [-0.13, 0.13]) m.rod(0x3a3a3a, 0.012, [x, -0.02, -0.17], [x, -0.17, -0.01], 4);
  m.box(0x4a3a26, 0.24, 0.17, 0.15, 0, 0.085, -0.1);
  m.box(0x5b6b4c, 0.25, 0.02, 0.16, 0, 0.18, -0.1);
  // The crank on its right side, the wire up the wall, the card nobody has read.
  m.rod(0x2a2a2a, 0.009, [0.12, 0.09, -0.1], [0.17, 0.09, -0.1], 5);
  m.rod(0x2a2a2a, 0.009, [0.17, 0.09, -0.1], [0.17, 0.15, -0.13], 5);
  m.rod(0x1a1a1a, 0.006, [-0.08, 0.17, -0.02], [-0.1, 1.2, -0.01], 4);
  m.box(PAL.paper, 0.2, 0.28, 0.008, 0.06, 0.52, -0.006);
  for (let i = 0; i < 5; i++) m.box(0x3a3a3a, 0.14, 0.008, 0.002, 0.06, 0.61 - i * 0.045, -0.011);
}

/** A folding wooden chair. */
function buildChair(m: Mesher): void {
  m.box(0x8a6542, 0.42, 0.035, 0.4, 0, 0.45, 0);
  for (const x of [-0.18, 0.18]) {
    m.rod(0x6e4f33, 0.018, [x, 0, -0.18], [x, 0.44, 0.15], 5);
    m.rod(0x6e4f33, 0.018, [x, 0, 0.18], [x, 0.92, 0.2], 5);
  }
  for (const y of [0.7, 0.86]) m.box(0x8a6542, 0.4, 0.07, 0.025, 0, y, 0.19 + (y - 0.45) * 0.02);
}

/** The village pump: a green cast-iron column with a lion-less cap, a spout, a long handle, a stone trough. */
function buildPump(m: Mesher): void {
  const G = 0x2d4a3a;
  m.add(lathe([[0.19, 0], [0.19, 0.08], [0.15, 0.12], [0.15, 1.05], [0.17, 1.1], [0.17, 1.16], [0.12, 1.2], [0.13, 1.25], [0.04, 1.38], [0.03, 1.45], [0, 1.45]], 12), G);
  for (const y of [0.35, 0.75]) m.add(new THREE.TorusGeometry(0.152, 0.012, 4, 14).rotateX(Math.PI / 2), G, M4(0, y, 0));
  m.add(tube('z', [[0, 0.04, 0.04], [-0.2, 0.035, 0.035, 0, -0.03], [-0.3, 0.03, 0.03, 0, -0.1]], { seg: 8, smooth: 2 }), G, M4(0, 0.86, -0.12));
  m.rod(PAL.iron, 0.02, [0, 1.12, 0.1], [0, 1.32, 0.75], 6);
  m.add(new THREE.SphereGeometry(0.03, 6, 4), PAL.iron, M4(0, 1.33, 0.77));
  m.box(0x8f8a7e, 0.5, 0.18, 0.36, 0, 0.09, -0.42);
  m.box(0x5b6670, 0.42, 0.02, 0.28, 0, 0.17, -0.42);
}

/**
 * The field kitchen: a two-wheeled trailer with a cauldron under a hinged lid and a smaller tea boiler, each over
 * its firebox, a chimney, a drawbar on its prop leg, and a ladle on a hook. Its long side lies along x.
 */
function buildFieldKitchen(m: Mesher): void {
  const O = 0x55593a;
  const OD = 0x44472e;
  // Chassis and body.
  m.box(OD, 2.1, 0.12, 0.9, 0, 0.55, 0);
  m.box(O, 2.0, 0.55, 1.2, 0, 0.88, 0);
  m.box(OD, 2.04, 0.05, 1.24, 0, 1.17, 0);
  // Firebox doors on the front.
  for (const x of [-0.5, 0.45]) {
    m.box(0x2b2c2e, 0.32, 0.22, 0.02, x, 0.8, -0.61);
    m.box(PAL.iron, 0.05, 0.03, 0.03, x + 0.1, 0.8, -0.63);
  }
  // The cauldron (porridge, soup, tea) with its domed lid, and the tea boiler.
  m.add(lathe([[0.42, 1.15], [0.42, 1.32], [0.44, 1.35], [0.38, 1.42], [0.22, 1.48], [0.06, 1.5], [0.06, 1.55], [0, 1.56]], 16), 0x6a6e4a, M4(-0.45, 0, 0));
  m.box(PAL.iron, 0.05, 0.12, 0.05, -0.45, 1.55, 0);
  m.add(lathe([[0.26, 1.15], [0.26, 1.34], [0.27, 1.36], [0.12, 1.43], [0, 1.45]], 14), 0x6a6e4a, M4(0.45, 0, 0));
  m.post(0x8a8f8f, 0.025, 0.025, 1.0, 1.0 + 0.001, 0.45, -0.62, 6);
  m.rod(PAL.steel, 0.02, [0.62, 0.95, -0.6], [0.62, 0.95, -0.7], 6);
  // Chimney with its cap (smoke and steam rise from here: see effects).
  m.post(0x2b2c2e, 0.07, 0.07, 1.17, 2.4, 0.85, 0.35, 10);
  m.add(new THREE.ConeGeometry(0.16, 0.12, 10), 0x2b2c2e, M4(0.85, 2.48, 0.35));
  // Wheels at either end of the long side.
  for (const z of [-0.62, 0.62]) {
    m.add(new THREE.TorusGeometry(0.34, 0.07, 6, 18), PAL.tyre, M4(0, 0.34, z));
    m.add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14).rotateX(Math.PI / 2), OD, M4(0, 0.34, z));
    m.add(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8).rotateX(Math.PI / 2), PAL.iron, M4(0, 0.34, z + Math.sign(z) * 0.04));
  }
  // Drawbar and prop leg, off the end.
  m.rod(OD, 0.04, [-1.0, 0.55, 0], [-1.45, 0.55, 0], 6);
  m.add(new THREE.TorusGeometry(0.06, 0.018, 4, 10).rotateX(Math.PI / 2), OD, M4(-1.5, 0.55, 0));
  m.rod(OD, 0.03, [-1.3, 0.55, 0], [-1.3, 0, 0], 6);
  // A ladle on a hook, an enamel bucket by the wheel, a step.
  m.rod(PAL.steel, 0.012, [0.0, 1.12, -0.62], [0.0, 0.82, -0.66], 4);
  m.add(new THREE.SphereGeometry(0.05, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), PAL.steel, M4(0.0, 0.8, -0.66));
  m.add(lathe([[0.11, 0], [0.13, 0.22], [0.12, 0.22], [0.1, 0.01]], 12), PAL.enamel, M4(0.65, 0, -0.85));
  m.box(PAL.woodDark, 0.4, 0.04, 0.22, -0.1, 0.32, -0.72);
  // A stencilled number on the side (an army's number, nobody's crest).
  m.box(0xd8d3bd, 0.3, 0.06, 0.005, 0.0, 0.98, 0.605);
}

/** Borovsky's barrel: bellied staves and four iron hoops. */
/** A barrel's staves go this far into the ground (m): on a sloping lane its downhill rim was 7 cm in the air. */
export const BARREL_FOOT_M = 0.12;

function buildBarrel(m: Mesher): void {
  const prof: [number, number][] = [[0.26, -BARREL_FOOT_M]];
  for (let i = 0; i <= 8; i++) {
    const y = (i / 8) * 0.9;
    prof.push([0.26 + 0.04 * Math.sin((i / 8) * Math.PI), y]);
  }
  const body = lathe(prof, 16);
  // Staves: alternate faces a shade apart.
  const g = body.toNonIndexed();
  body.dispose();
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const a = Math.atan2((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3);
    COL.setHex(Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16) % 2 ? 0x6e4b2c : 0x7b5633, THREE.SRGBColorSpace);
    for (let k = 0; k < 3; k++) c.set([COL.r, COL.g, COL.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  m.add(g, null);
  m.add(new THREE.CylinderGeometry(0.255, 0.255, 0.02, 16), 0x5a3c22, M4(0, 0.885, 0));
  for (const [y, r] of [
    [0.08, 0.28],
    [0.26, 0.296],
    [0.64, 0.296],
    [0.82, 0.28],
  ] as const)
    m.add(new THREE.TorusGeometry(r, 0.012, 4, 20).rotateX(Math.PI / 2), PAL.iron, M4(0, y, 0));
}

/** An enamel mug, white with a blue rim, tea in it. */
function buildMug(m: Mesher): void {
  m.add(lathe([[0.052, 0], [0.056, 0.004], [0.058, 0.118], [0.061, 0.12], [0.055, 0.12], [0.052, 0.012]], 14), PAL.enamel);
  m.add(new THREE.TorusGeometry(0.059, 0.005, 4, 14).rotateX(Math.PI / 2), PAL.enamelRim, M4(0, 0.12, 0));
  m.add(new THREE.CylinderGeometry(0.053, 0.053, 0.004, 14), PAL.tea, M4(0, 0.098, 0));
  m.add(new THREE.TorusGeometry(0.032, 0.008, 5, 10, Math.PI * 1.2).rotateZ(-Math.PI * 0.6), PAL.enamel, M4(0.06, 0.062, 0));
  m.add(new THREE.CircleGeometry(0.012, 6).rotateX(-Math.PI / 2), 0x2b2b2b, M4(-0.03, 0.0985, 0.02));
}

/** (sitting) The mug as recommended: a saucer on top of it, upside down, with a green line round it. */
function buildSauceredMug(m: Mesher): void {
  buildMug(m);
  m.add(lathe([[0.03, 0.142], [0.034, 0.14], [0.088, 0.123], [0.086, 0.12], [0.03, 0.136], [0, 0.136]], 16), PAL.enamel);
  m.add(new THREE.CylinderGeometry(0.031, 0.031, 0.004, 14), PAL.enamel, M4(0, 0.14, 0));
  m.add(new THREE.TorusGeometry(0.084, 0.004, 4, 16).rotateX(Math.PI / 2), PAL.enamelRim, M4(0, 0.123, 0));
}

/**
 * The reviewing stand: a deck on trestles skirted in pleated red, steps at the north end, a canopy on four posts
 * with a striped valance and strings of bunting, the garrison's badge, and two banners facing the road (west).
 */
function buildStand(m: Mesher, shop: PropShop, w: number, l: number, deck: number, topBanner = true): void {
  m.box(0x8a6542, w, 0.1, l, 0, deck - 0.05, 0);
  for (let z = -l / 2 + 0.6; z < l / 2; z += 1.2) m.box(PAL.woodDark, w - 0.1, 0.04, 0.08, 0, deck + 0.002, z);
  // The skirt: pleated cloth all round, a darker fold every 0.3 m, a gold fringe.
  const skirt = (len: number, along: 'x' | 'z', at: number, face: number) => {
    const n = Math.round(len / 0.15);
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + (i + 0.5) * (len / n);
      const c = i % 2 ? 0xa3261b : 0x8c1f16;
      const out = i % 2 ? 0.0 : 0.015;
      if (along === 'z') m.box(c, 0.02, deck - 0.1, len / n, at + face * out, (deck - 0.1) / 2, u);
      else m.box(c, len / n, deck - 0.1, 0.02, u, (deck - 0.1) / 2, at + face * out);
    }
    if (along === 'z') m.box(PAL.gold, 0.03, 0.05, len, at + face * 0.02, deck - 0.12, 0);
    else m.box(PAL.gold, len, 0.05, 0.03, 0, deck - 0.12, at + face * 0.02);
  };
  skirt(l, 'z', -w / 2 - 0.02, -1);
  skirt(l, 'z', w / 2 + 0.02, 1);
  skirt(w, 'x', -l / 2 - 0.02, -1);
  skirt(w, 'x', l / 2 + 0.02, 1);
  badge(m, -w / 2 - 0.06, deck * 0.6, 0, 0.7, -Math.PI / 2);
  // Steps at the north end, east side, with a rail.
  for (let i = 0; i < 4; i++) {
    const hh = (deck / 4) * (i + 1);
    m.box(0x6e4f33, 1.3, 0.06, 0.38, w / 2 - 0.9, hh - 0.03, -l / 2 - 0.2 - (3 - i) * 0.38);
    m.box(0x5a4028, 1.3, hh - 0.06, 0.04, w / 2 - 0.9, (hh - 0.06) / 2, -l / 2 - 0.2 - (3 - i) * 0.38 - 0.17);
  }
  m.rod(PAL.woodDark, 0.025, [w / 2 - 0.25, deck + 0.9, -l / 2], [w / 2 - 0.25, 0.9, -l / 2 - 1.7], 5);
  m.rod(PAL.woodDark, 0.025, [w / 2 - 0.25, 0, -l / 2 - 1.7], [w / 2 - 0.25, 0.9, -l / 2 - 1.7], 5);
  // The canopy: four posts, a canvas roof (flat on top: the gull stands on it), a valance in red and cream.
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) for (const z of [-l / 2 + 0.2, l / 2 - 0.2]) {
    m.post(0x5a4028, 0.08, 0.07, deck, deck + 3.0, x, z, 8);
    m.add(new THREE.SphereGeometry(0.1, 8, 5), PAL.gold, M4(x, deck + 3.2, z));
  }
  m.box(0xd8d0b0, w + 0.6, 0.12, l + 0.6, 0, deck + 3.1, 0);
  const vw = w + 0.62;
  const vl = l + 0.62;
  const valance = (len: number, along: 'x' | 'z', at: number) => {
    const n = Math.round(len / 0.4);
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + (i + 0.5) * (len / n);
      const c = i % 2 ? 0xf1e7bf : 0xa3261b;
      // A scallop: a strip with a rounded foot.
      if (along === 'z') {
        m.box(c, 0.02, 0.3, len / n, at, deck + 2.9, u);
        m.add(new THREE.CylinderGeometry(len / n / 2, len / n / 2, 0.02, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), c, M4(at, deck + 2.75, u, 0, 0, 0));
      } else {
        m.box(c, len / n, 0.3, 0.02, u, deck + 2.9, at);
        m.add(new THREE.CylinderGeometry(len / n / 2, len / n / 2, 0.02, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), c, M4(u, deck + 2.75, at));
      }
    }
  };
  valance(vl, 'z', -vw / 2);
  valance(vl, 'z', vw / 2);
  valance(vw, 'x', -vl / 2);
  valance(vw, 'x', vl / 2);
  // Bunting: strings of pennants from the canopy's corners down to the ground at each end, and along the front.
  const FLAGS = [0xa3261b, 0xe2c35a, 0x1f8f8a, 0xf1e7bf];
  const bunting = (a: readonly [number, number, number], b: readonly [number, number, number], sag: number) => {
    const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.38));
    const pt = (t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const p0 = pt(i / n);
      const p1 = pt((i + 1) / n);
      m.rod(0x3b3a38, 0.006, p0, p1, 3);
      if (i === n - 1) continue;
      const q = pt((i + 0.5) / n);
      const dx = p1[0] - p0[0];
      const dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dz) || 1;
      const tri = new THREE.BufferGeometry();
      const hw = 0.11;
      tri.setAttribute('position', new THREE.Float32BufferAttribute([q[0] - (dx / len) * hw, q[1], q[2] - (dz / len) * hw, q[0] + (dx / len) * hw, q[1], q[2] + (dz / len) * hw, q[0], q[1] - 0.24, q[2]], 3));
      tri.computeVertexNormals();
      m.add(tri, FLAGS[i % FLAGS.length]!);
      const back = new THREE.BufferGeometry();
      back.setAttribute('position', new THREE.Float32BufferAttribute([q[0] + (dx / len) * hw, q[1], q[2] + (dz / len) * hw, q[0] - (dx / len) * hw, q[1], q[2] - (dz / len) * hw, q[0], q[1] - 0.24, q[2]], 3));
      back.computeVertexNormals();
      m.add(back, FLAGS[i % FLAGS.length]!);
    }
  };
  const top = deck + 2.98;
  bunting([-w / 2 + 0.2, top, -l / 2 + 0.2], [-w / 2 + 0.2, top, l / 2 - 0.2], 0.5);
  bunting([-w / 2 + 0.2, top, -l / 2 + 0.2], [-w / 2 - 1.5, 0.05, -l / 2 - 1.5], 0.3);
  bunting([-w / 2 + 0.2, top, l / 2 - 0.2], [-w / 2 - 1.5, 0.05, l / 2 + 1.5], 0.3);
  m.post(0x5a4028, 0.03, 0.03, 0, 0.6, -w / 2 - 1.5, -l / 2 - 1.5, 5);
  m.post(0x5a4028, 0.03, 0.03, 0, 0.6, -w / 2 - 1.5, l / 2 + 1.5, 5);
  // Banners facing the road: red cloth, gold letters. (The texts come from the shop.)
  const banner = (t: string, y: number, len: number, hh: number, x: number) => {
    m.box(0x9c1f17, 0.02, hh, len, x, y, 0);
    m.box(PAL.gold, 0.025, 0.025, len, x - 0.002, y + hh / 2 - 0.02, 0);
    m.box(PAL.gold, 0.025, 0.025, len, x - 0.002, y - hh / 2 + 0.02, 0);
    m.text(shop, t, hh * 0.72, [x - 0.016, y, 0], -Math.PI / 2);
  };
  // handoff: (payoffs) without its top banner (File 2's own 'banner' prop hangs there, and can come down: payoffProps.ts),
  // the stand's skirt carries the Inspection's title instead of the slogan, which the hung banner carries.
  if (topBanner) banner(STAND_TEXTS[0], deck + 2.36, l - 0.5, 0.44, -w / 2 + 0.1);
  banner(STAND_TEXTS[topBanner ? 1 : 0], deck * 0.55, topBanner ? l * 0.75 : l - 0.5, 0.42, -w / 2 - 0.06);
}

/** The banners on the reviewing stand. (handoff: (payoffs) exported for File 2's banner, payoffProps.ts.) */
export const STAND_TEXTS = ['INSPECTION OF THE DARTMOUTH GARRISON', 'СЛАВА СОВЕТСКОЙ АРМИИ!'] as const;

/** The lectern: a panelled stand with a sloped desk, the badge on its front, a microphone and a glass of water. */
function buildLectern(m: Mesher): void {
  const C = 0x5a3c25;
  m.box(C, 0.7, 0.05, 0.5, 0, 0.025, 0);
  m.add(lathe([[0.3, 0], [0.24, 0.1], [0.24, 0.95], [0.3, 1.0]], 4).rotateY(Math.PI / 4).scale(1.65, 1, 1.16), C, M4(0, 0.05, 0), { flat: true });
  m.box(0x6e4a2e, 0.72, 0.05, 0.56, 0, 1.08, 0.02, -0.18, 0, 0);
  m.box(0x4a3020, 0.72, 0.03, 0.04, 0, 1.06, -0.26, -0.18, 0, 0);
  for (const x of [-0.18, 0.18]) m.box(0x4f3421, 0.2, 0.6, 0.012, x, 0.55, -0.2);
  // (things) The badge is on the panelled front; it hung in front of a narrower one.
  badge(m, 0, 0.72, -0.206, 0.24, Math.PI);
  // The microphone on a gooseneck (front left), a glass of water (front right).
  m.rod(0x2b2b2b, 0.008, [-0.28, 1.1, 0.1], [-0.25, 1.32, -0.06], 4);
  m.add(new THREE.CapsuleGeometry(0.025, 0.05, 3, 8).rotateX(0.9), 0x8a8f8f, M4(-0.24, 1.34, -0.09));
  m.add(lathe([[0.03, 0], [0.034, 0.11], [0.031, 0.11], [0.027, 0.005]], 10), 0xcfe3e8, M4(0.28, 1.1, -0.12));
}

/** The samovar: urn, chimney, crown, handles, tap, on a tray; its foot at (x, y, z). */
export function buildSamovar(m: Mesher, x = 0, y = 0, z = 0): void {
  const B = 0xb48f3c;
  m.add(new THREE.CylinderGeometry(0.2, 0.2, 0.01, 16), 0xb8b8b0, M4(x, y, z));
  m.add(lathe([[0.07, 0], [0.08, 0.05], [0.06, 0.08], [0.15, 0.13], [0.17, 0.25], [0.15, 0.36], [0.07, 0.4], [0.05, 0.44], [0.06, 0.46], [0.03, 0.5], [0.0, 0.5]], 14), B, M4(x, y, z));
  for (const dz of [-0.18, 0.18]) m.add(new THREE.TorusGeometry(0.04, 0.01, 4, 8), 0x2b2b2b, M4(x, y + 0.32, z + dz * 0.95, 0, Math.PI / 2, 0));
  m.rod(B, 0.012, [x - 0.17, y + 0.13, z], [x - 0.25, y + 0.11, z], 5);
  m.add(new THREE.CylinderGeometry(0.06, 0.05, 0.08, 10), PAL.enamel, M4(x, y + 0.55, z));
}

/**
 * The Marshal's refreshments: a trestle table under a white cloth to the ground, a samovar, tea in glasses in
 * their holders, and a vase of carnations. (The buns are the mission's.)
 */
function buildRefreshments(m: Mesher, samovar = true): void {
  m.box(0xf3f1e8, 1.0, 0.03, 1.4, 0, 0.83, 0);
  // The cloth hangs to near the ground in folds.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) m.box(i % 2 ? 0xf3f1e8 : 0xe6e3d8, 0.02, 0.72, 1.4 / 9, side * (0.5 + (i % 2) * 0.012), 0.46, -0.7 + (i + 0.5) * (1.4 / 9));
    for (let i = 0; i < 6; i++) m.box(i % 2 ? 0xf3f1e8 : 0xe6e3d8, 1.0 / 6, 0.72, 0.02, -0.5 + (i + 0.5) * (1.0 / 6), 0.46, side * (0.7 + (i % 2) * 0.012));
  }
  // handoff: (payoffs) File 2's samovar is a prop of its own (it can be carried off: payoffProps.ts), drawn by this.
  if (samovar) buildSamovar(m, 0.1, 0.85, -0.45);
  // Tea in glasses in holders.
  for (const [x, z] of [
    [-0.25, -0.35],
    [-0.3, -0.15],
    [-0.12, -0.12],
  ] as const) {
    m.add(lathe([[0.028, 0], [0.03, 0.06], [0.031, 0.1], [0.028, 0.1], [0.026, 0.005]], 10), 0xd9c9a0, M4(x, 0.845, z));
    m.add(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10), 0x7a4722, M4(x, 0.875, z));
    m.add(new THREE.TorusGeometry(0.02, 0.005, 4, 8, Math.PI), 0xc9a23e, M4(x + 0.035, 0.89, z, 0, 0, -Math.PI / 2));
  }
  // The flowers: red carnations in a glass vase.
  m.add(lathe([[0.03, 0], [0.045, 0.06], [0.03, 0.16], [0.035, 0.18]], 10), 0xcfe3e8, M4(-0.3, 0.845, 0.5));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    m.rod(0x3f6f3a, 0.004, [-0.3, 0.99, 0.5], [-0.3 + Math.cos(a) * 0.06, 1.1 + (i % 2) * 0.03, 0.5 + Math.sin(a) * 0.06], 3);
    m.add(new THREE.SphereGeometry(0.03, 6, 4), 0xc8282e, M4(-0.3 + Math.cos(a) * 0.065, 1.11 + (i % 2) * 0.03, 0.5 + Math.sin(a) * 0.065));
  }
  // A plate for the buns.
  m.add(new THREE.CylinderGeometry(0.2, 0.17, 0.015, 16), PAL.enamel, M4(-0.02, 0.85, 0.0));
}

/** A mooring pile in the river: timber, an iron band, weed and barnacles where the tide covers it, and the gulls' marks. */
function buildPile(m: Mesher, len: number, mean: number): void {
  // `mean`: the height of mean tide above the pile's foot (weed below, wood above).
  m.add(
    banded(new THREE.CylinderGeometry(0.2, 0.24, len, 10, Math.max(2, Math.round(len / 0.5))), (y) => {
      const h = y + len / 2;
      return h < mean - 0.8 ? 0x2f3a22 : h < mean ? 0x4a4a30 : h > len - 0.35 ? 0xe9e6dc : 0x5a4733;
    }),
    null,
    M4(0, len / 2, 0),
  );
  m.add(new THREE.CylinderGeometry(0.215, 0.215, 0.08, 10), PAL.iron, M4(0, len - 0.5, 0));
  m.add(new THREE.TorusGeometry(0.13, 0.025, 4, 10), PAL.iron, M4(0.25, len - 0.9, 0, 0, Math.PI / 2, 0));
  m.add(new THREE.CylinderGeometry(0.19, 0.2, 0.04, 10), 0xd9d4c4, M4(0, len - 0.01, 0));
}

/** A bollard: a cast-iron cannon-mouth shape on a plinth. */
function buildBollard(m: Mesher): void {
  m.add(lathe([[0.2, 0], [0.19, 0.1], [0.16, 0.42], [0.18, 0.48], [0.23, 0.52], [0.23, 0.56], [0.19, 0.6], [0, 0.6]], 14), PAL.iron);
}

/** The photographer's camera case: leather, stitched edges, brass corners and catches, a strap. */
function buildCase(m: Mesher): void {
  m.box(0x5a3a24, 0.5, 0.34, 0.36, 0, 0.17, 0);
  m.box(0x4a2e1c, 0.51, 0.04, 0.37, 0, 0.34, 0);
  for (const x of [-0.24, 0.24]) for (const z of [-0.17, 0.17]) m.box(PAL.brass, 0.03, 0.36, 0.03, x, 0.18, z);
  for (const x of [-0.12, 0.12]) m.box(PAL.brass, 0.05, 0.04, 0.012, x, 0.3, -0.185);
  m.add(new THREE.TorusGeometry(0.12, 0.012, 4, 12, Math.PI), 0x3a2416, M4(0, 0.36, 0));
}

/** Colour, size and place of each patch of wrack on the ledge's top (m, in the ledge's own frame). */
export const LEDGE_WRACK: ReadonlyArray<readonly [number, number, number, number, number]> = [
  // Two ragged heaps, each of small overlapping pieces, so that neither reads as a mat.
  [0x3d4428, 0.55, 0.3, -0.55, 0.5],
  [0x35401f, 0.34, 0.42, -0.3, 0.62],
  [0x4a4a2a, 0.3, 0.2, -0.82, 0.68],
  [0x2f3a1c, 0.22, 0.26, -0.5, 0.3],
  [0x44452b, 0.6, 0.26, 0.4, -0.42],
  [0x35401f, 0.3, 0.44, 0.62, -0.3],
  [0x3d4428, 0.26, 0.2, 0.16, -0.58],
  [0x4a4a2a, 0.2, 0.18, 0.84, -0.56],
  [0x2f3a1c, 0.24, 0.16, 0.78, 0.7],
];

/** A step let into the Embankment wall: dressed granite blocks, weed below and wrack on top, a mooring ring above. */
function buildLedge(m: Mesher, h: number): void {
  // Weed up to about a metre below its top (the tide's mark), granite above, in courses.
  const weed = Math.max(0, h - 1.2);
  if (weed > 0) m.box(0x4a5236, 2.3, weed, 2.2, 0, weed / 2, 0);
  m.box(0x8a8478, 2.3, h - weed, 2.2, 0, weed + (h - weed) / 2, 0);
  for (let y = 0.45; y < h; y += 0.45) m.box(y < weed ? 0x3a4229 : 0x6f6a60, 2.32, 0.02, 2.22, 0, y, 0);
  m.box(0x9a948a, 2.34, 0.08, 2.24, 0, h - 0.04, 0);
  // (the lead) Wrack left on the top by the springs: what the second sitting's tin is rubbed on ("on the weed").
  LEDGE_WRACK.forEach(([c, w, d, x, z], i) => m.box(c, w, 0.02 + (i % 3) * 0.008, d, x, h + (0.02 + (i % 3) * 0.008) / 2, z));
  // (things) The mooring ring hangs on its eye in the face, under the coping: it stood in the air over the top.
  m.box(PAL.iron, 0.07, 0.07, 0.07, -1.175, h - 0.34, 0);
  m.add(new THREE.TorusGeometry(0.12, 0.022, 5, 14), PAL.iron, M4(-1.19, h - 0.45, 0, 0, Math.PI / 2, 0));
}

/** A plain wooden crate (the courier sits on one at his lunch): planked, battened, stencilled. */
export function buildCrate(m: Mesher, w = 0.46, h = 0.46, d = 0.42): void {
  for (let i = 0; i < 3; i++) {
    const y = (h / 3) * (i + 0.5);
    m.box(i % 2 ? 0x9c7b52 : 0x8f6f48, w, h / 3 - 0.01, d, 0, y, 0);
  }
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [-d / 2 - 0.004, d / 2 + 0.004]) m.box(0x6e5234, 0.05, h, 0.012, x, h / 2, z);
  m.box(0x8f6f48, w, 0.02, d, 0, h - 0.01, 0);
  m.box(0x2b2b2b, w * 0.5, 0.06, 0.004, 0, h * 0.55, -d / 2 - 0.012);
}

/**
 * (garrison) A stack of the garrison's ammunition boxes, `h` m high (layers of two, crossed): Sgt Sorokin's look-out on
 * St Saviour's tower in File 3. Olive boxes with rope handles and a white stencilled band; empty, by the sound of them.
 */
function buildAmmoStack(m: Mesher, h: number): void {
  const layers = Math.max(1, Math.round(h / 0.45));
  const lh = h / layers;
  for (let k = 0; k < layers; k++) {
    const y0 = k * lh;
    const across = k % 2 === 1;
    for (const off of [-0.23, 0.23]) {
      const [x, z] = across ? [off, 0] : [0, off];
      const [w, d] = across ? [0.44, 0.95] : [0.95, 0.44];
      m.box(k % 2 ? 0x56613f : 0x4d5838, w, lh - 0.01, d, x, y0 + lh / 2, z);
      m.box(0x3d4630, w + 0.01, 0.03, d + 0.01, x, y0 + lh - 0.04, z);
      // The stencilled band, and a rope handle at each end.
      if (across) m.box(0xd8d4c4, 0.005, 0.05, d * 0.5, x + (off > 0 ? 0.223 : -0.223), y0 + lh * 0.55, z);
      else m.box(0xd8d4c4, w * 0.5, 0.05, 0.005, x, y0 + lh * 0.55, z + (off > 0 ? 0.223 : -0.223));
      for (const s of [-1, 1]) {
        if (across) m.box(0x8a7a58, 0.1, 0.03, 0.02, x, y0 + lh * 0.7, z + s * (d / 2 + 0.01));
        else m.box(0x8a7a58, 0.02, 0.03, 0.1, x + s * (w / 2 + 0.01), y0 + lh * 0.7, z);
      }
    }
  }
}

/** One of this file's props in a group: the main mesh, and any parts the view moves by name ('mug', 'lid'). */
export function propGroup(shop: PropShop, name: string, make: (m: Mesher) => void, parts: Record<string, { at: readonly [number, number, number]; make: (m: Mesher) => void }> = {}): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  const m = new Mesher();
  make(m);
  if (m.vertices) g.add(meshOf(m, shop, name));
  for (const [part, p] of Object.entries(parts)) {
    const pm = new Mesher();
    p.make(pm);
    const holder = new THREE.Group();
    holder.name = part;
    holder.position.set(p.at[0], p.at[1], p.at[2]);
    holder.add(meshOf(pm, shop, part));
    g.add(holder);
  }
  return g;
}

/** The quay lamp's glass: its own material, so that dusk can light it. Shared. */
let LAMP_GLASS: THREE.MeshStandardMaterial | undefined;
export function lampGlassMaterial(): THREE.MeshStandardMaterial {
  return (LAMP_GLASS ??= shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, emissive: 0xffc070, emissiveIntensity: 0.15 })));
}

// ------------------------------------------------------------------ what this file draws

/** The prop kinds built here (the rest are missionView.ts's own, or File 4's). */
export const ART_PROPS = new Set(['keepsakes', 'crabber', 'trawler', 'nest', 'lamp', 'lobster_pot', 'bench', 'newspaper', 'sill', 'table', 'chair', 'pump', 'field_kitchen', 'barrel', 'ammo_stack', 'mug', 'stand', 'lectern', 'refreshments', 'pile', 'bollard', 'case', 'ledge', 'wall_phone']);

/** Every text the mission's props will want painted, for the shop. */
export function propTexts(props: readonly { kind: string; data?: Record<string, unknown> }[]): string[] {
  const out: string[] = [];
  for (const p of props) {
    if (p.kind === 'crabber' || p.kind === 'trawler') out.push(...boatTexts(boatLookOf(p)));
    if (p.kind === 'stand') out.push(...STAND_TEXTS);
  }
  return out;
}

/** A boat prop's look from its data (and the wake boat, which has no list number). */
export function boatLookOf(p: { id?: string; kind: string; data?: Record<string, unknown> }, i = 0): BoatLook {
  const name = String(p.data?.name ?? '');
  return {
    name,
    colour: (p.data?.colour as number) ?? 0x2f4a6b,
    trawler: p.kind === 'trawler',
    aground: p.data?.aground === true,
    list: (p.data?.list as number) ?? 1 + ([...name].reduce((a, ch) => a + ch.charCodeAt(0), i) % 40),
    dorothy: name === 'DOROTHY MAY',
  };
}

/** Build one of this file's props, or undefined for a kind it does not draw. */
export function buildArtProp(p: { id?: string; kind: string; data?: Record<string, unknown>; pos: { h: number } }, shop: PropShop): THREE.Object3D | undefined {
  const num = (k: string, d: number) => (typeof p.data?.[k] === 'number' ? (p.data[k] as number) : d);
  const one = (make: (m: Mesher) => void) => propGroup(shop, p.kind, make);
  switch (p.kind) {
    case 'crabber':
    case 'trawler':
      return buildBoat(boatLookOf(p), shop);
    case 'nest':
      return one(buildNest);
    // (orders, O-117) What the service has left at it.
    case 'keepsakes':
      return buildKeepsakes((p.data?.ids as string[] | undefined) ?? [], shop);
    case 'lamp': {
      const g = new THREE.Group();
      g.name = 'lamp';
      const m = new Mesher();
      const glass = new Mesher();
      buildLamp(m, glass);
      g.add(meshOf(m, shop, 'lamp'));
      const gm = new THREE.Mesh(glass.build(), lampGlassMaterial());
      gm.name = 'lamp-glass';
      g.add(gm);
      return g;
    }
    case 'lobster_pot':
      return propGroup(shop, 'lobster_pot', (m) => buildLobsterPot(m, new Mesher()), { lid: { at: [0, 0.34, -0.16], make: (l) => buildLobsterPot(new Mesher(), l) } });
    case 'bench':
      return one(buildBench);
    case 'wall_phone':
      return one(buildWallPhone);
    case 'newspaper':
      return one(buildChipPaper);
    case 'sill':
      return one(buildSill);
    case 'table':
      return one(buildTable);
    case 'chair':
      return one(buildChair);
    case 'pump':
      return one(buildPump);
    case 'field_kitchen':
      return one(buildFieldKitchen);
    case 'barrel':
      return one(buildBarrel);
    case 'ammo_stack':
      return propGroup(shop, `ammo_stack:${num('h', 1.8)}`, (m) => buildAmmoStack(m, num('h', 1.8)));
    case 'mug':
      // (sitting) With a saucer on it, in File 1's second sitting.
      if (p.data?.['saucer']) return propGroup(shop, 'mug-saucer-prop', () => {}, { mug: { at: [0, 0, 0], make: buildSauceredMug } });
      return propGroup(shop, 'mug-prop', () => {}, { mug: { at: [0, 0, 0], make: buildMug } });
    case 'stand':
      return one((m) => buildStand(m, shop, num('w', 4), num('l', 12), num('deck', 1.6), p.data?.['topBanner'] !== false));
    case 'lectern':
      return one(buildLectern);
    case 'refreshments':
      return one((m) => buildRefreshments(m, p.data?.['samovar'] !== false));
    case 'pile': {
      const len = Math.max(1, num('top', 4.6) - p.pos.h);
      return one((m) => buildPile(m, len, Math.max(0.5, 2.0 - p.pos.h)));
    }
    case 'bollard':
      return one(buildBollard);
    case 'case':
      return one(buildCase);
    case 'ledge':
      return one((m) => buildLedge(m, Math.max(0.5, num('top', 1.4) - p.pos.h)));
    default:
      return undefined;
  }
}
