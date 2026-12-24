import * as THREE from 'three';
import { fitLines } from '../lettering';

/**
 * The lettering on the 1967 landmarks, all in one texture and one mesh (one draw call): station nameboards, the
 * hotels' names, the Custom House's board and painted date, the borough's ferry boards, the harbour notice. Each sign
 * is a painted board face (ground colour, letters, an edge line) on a quad placed in the world; the boards' posts and
 * frames are plain geometry in the landmarks' kit. Plain lettering in period styles: a humanist sans for British
 * Railways (as the region's enamel signs), a serif for hotels and public bodies, hand-painted capitals for notices.
 * No marks or emblems (CLAUDE.md rule 3). In a test (no canvas) the mesh is built without its texture.
 */

export interface SignSpec {
  /** Lines of text, top to bottom; each line's size is a share of the board's height. */
  lines: { text: string; size: number; font?: 'sans' | 'serif' | 'painted'; bold?: boolean }[];
  fg: string;
  /** Ground colour, or undefined for letters alone (painted on a wall). */
  bg?: string;
  /** An edge line of the letters' colour, inset. */
  edge?: boolean;
  /** Board size in metres. */
  w: number;
  h: number;
  /** Gull Britannia: (hall) its own pixels per metre: a bill read at arm's length needs about 300 (default 96). */
  ppm?: number;
  /** Gull Britannia: (signs) the letters set apart to fill the board. */
  spread?: boolean;
}

export interface Placed {
  spec: SignSpec;
  /** World matrix of the board's face: x along, y up, z out of the face; the quad is centred on its origin. */
  m: THREE.Matrix4;
  /** Also a face on the back (a board on posts). */
  twoSided?: boolean;
  /**
   * Gull Britannia: (signs) how far each face stands off the frame's middle (m; 6 mm if left out): half the board's own
   * thickness and a hair, or the faces are inside the board (the bus stop's and the platform numbers' were).
   */
  half?: number;
}

const FONTS = {
  sans: '"Gill Sans", "Gill Sans MT", Calibri, "Trebuchet MS", "DejaVu Sans", sans-serif',
  serif: 'Georgia, "Times New Roman", "DejaVu Serif", serif',
  painted: '"Arial Narrow", "Liberation Sans Narrow", Arial, "DejaVu Sans Condensed", sans-serif',
};

/** Pixels per metre on the atlas (letters about 30 px high on a 1 m board line). */
const PPM = 96;
const ATLAS_W = 2048;

interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Shelf packing of the boards into one canvas: returns each board's slot and the canvas height. */
export function packSlots(sizes: { w: number; h: number; ppm?: number }[], width = ATLAS_W): { slots: Slot[]; height: number } {
  const slots: Slot[] = [];
  let x = 0;
  let y = 0;
  let row = 0;
  for (const s of sizes) {
    const w = Math.min(width, Math.max(8, Math.ceil(s.w * (s.ppm ?? PPM))));
    const h = Math.max(8, Math.ceil(s.h * (s.ppm ?? PPM)));
    if (x + w > width) {
      x = 0;
      y += row + 2;
      row = 0;
    }
    slots.push({ x, y, w, h });
    x += w + 2;
    row = Math.max(row, h);
  }
  let height = 64;
  while (height < y + row) height *= 2;
  return { slots, height };
}

function paint(g: CanvasRenderingContext2D, s: SignSpec, slot: Slot): void {
  g.save();
  g.translate(slot.x, slot.y);
  if (s.bg) {
    g.fillStyle = s.bg;
    g.fillRect(0, 0, slot.w, slot.h);
  } else g.clearRect(0, 0, slot.w, slot.h);
  g.fillStyle = s.fg;
  g.strokeStyle = s.fg;
  if (s.edge) {
    const k = Math.max(2, Math.round(slot.h * 0.05));
    g.lineWidth = Math.max(1.5, slot.h * 0.02);
    g.strokeRect(k, k, slot.w - 2 * k, slot.h - 2 * k);
  }
  const total = s.lines.reduce((a, l) => a + l.size, 0);
  // The lines share the board's height, with a margin; each is fitted to the width.
  let cy = slot.h * 0.08;
  const usable = slot.h * 0.84;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // Gull Britannia: (signs) smaller letters before narrow ones, two rows where one is too long (src/render/lettering.ts).
  const boards = s.lines.map((l) => {
    const lh = (usable * l.size) / total;
    return { text: l.text, font: `${l.bold === false ? 400 : 700} ${Math.max(6, Math.floor(lh * 0.78))}px ${FONTS[l.font ?? 'sans']}`, maxW: slot.w * 0.9, lh };
  });
  const mid = boards.map((b) => (cy += b.lh) - b.lh / 2);
  for (const r of fitLines(g, boards)) {
    g.font = r.font;
    if (s.spread) g.letterSpacing = `${Math.max(0, (slot.w * 0.9 - g.measureText(r.text).width) / r.text.length)}px`;
    g.fillText(r.text, slot.w / 2, mid[r.line]! + r.dy + r.px * 0.04, slot.w * 0.9);
  }
  g.restore();
}

/** One mesh for all the placed boards' faces. */
export function buildSigns(placed: readonly Placed[]): THREE.Mesh {
  const { slots, height } = packSlots(placed.map((p) => p.spec));
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const v = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  placed.forEach((p, i) => {
    const sl = slots[i]!;
    const u0 = sl.x / ATLAS_W;
    const u1 = (sl.x + sl.w) / ATLAS_W;
    const v1 = 1 - sl.y / height;
    const v0 = 1 - (sl.y + sl.h) / height;
    const hw = p.spec.w / 2;
    const hh = p.spec.h / 2;
    nm.getNormalMatrix(p.m);
    for (const side of p.twoSided ? [1, -1] : [1]) {
      // Front: x along, so the left edge is −x; the back face is mirrored so its letters read the right way round.
      const corners: [number, number, number, number][] = [
        [-hw, -hh, u0, v0],
        [hw, -hh, u1, v0],
        [hw, hh, u1, v1],
        [-hw, -hh, u0, v0],
        [hw, hh, u1, v1],
        [-hw, hh, u0, v1],
      ];
      for (const [x, y, uu, vv] of corners) {
        v.set(x * side, y, side * (p.half ?? 0.006)).applyMatrix4(p.m);
        pos.push(v.x, v.y, v.z);
        nrm.set(0, 0, side).applyMatrix3(nm).normalize();
        nor.push(nrm.x, nrm.y, nrm.z);
        uv.push(uu, vv);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  let map: THREE.Texture | null = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = ATLAS_W;
    c.height = height;
    const g = c.getContext('2d');
    if (g) {
      placed.forEach((p, i) => paint(g, p.spec, slots[i]!));
      map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
    }
  }
  const mat = new THREE.MeshStandardMaterial({ map, transparent: false, alphaTest: 0.4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'landmarks67-lettering';
  mesh.receiveShadow = true;
  return mesh;
}

/** Period styles (A: the colours of the boards, docs/1967/landmarks.md). */
export const STYLE = {
  /** British Railways, Western Region: cream letters on chocolate brown. */
  br: { fg: '#efe3c4', bg: '#4a2a1c', edge: true },
  /** The borough's boards: white on black, a white edge. */
  borough: { fg: '#f2f0e8', bg: '#1d1f22', edge: true },
  /** A painted notice: black on white. */
  notice: { fg: '#1b1b1b', bg: '#f1eee4', edge: true },
  /** Gold leaf on a dark ground (hotels). */
  hotel: { fg: '#d9b45a', bg: '#1d2433', edge: false },
} as const;
