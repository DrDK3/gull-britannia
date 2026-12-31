/**
 * The Examiner's raft (src/gull/game/exercise.ts RAFT), drawn to be landed on: two pairs of oil drums, a deck of
 * planks on two bearers, and lashed to it the Chairman's own chair, a carver with a red leather seat, facing the ship.
 * A red flag on a staff at its after corner, and a line to her stern. One mesh with a colour at every corner.
 *
 * Its frame is the cruiser's (m7props.ts): −z towards her, +x to starboard, y up from the water. The raft, the seat and
 * the chair's back are solid, and drawn at their solids (`tests/gull/examRaft.test.ts`); the arms, legs, staff, flag,
 * lashings and line are drawing only.
 */
import * as THREE from 'three';
import { Pile, lettering, mix, speck, sweep, type P3 } from '../../render/period/smallShapes';
import { craftAttribute, hullPaint } from '../../render/afloat/cruiserWear';
import { RAFT } from '../game/exercise';
import type { Prop } from '../game/mission';

const DRUM = 0x3b4a44;
const IRON = 0x2b2d30;
const PLANK = 0x9a8562;
const ROPE = 0xb9a57c;
const OAK = 0x5b3a22;
const LEATHER = 0x7e2a24;
const BRASS = 0xb08a42;
const RED = 0xb3261e;

const material = hullPaint({ roughness: 0.88, metalness: 0 }); // (strakes) the cruiser's program: weather, weed, wet
const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });

/** A square leg from the deck to the seat, turned in two places. */
function leg(q: Pile, x: number, z: number): void {
  const [y0, y1] = [RAFT.top, RAFT.seat - 0.06];
  q.box(0.055, y1 - y0, 0.055, x, (y0 + y1) / 2, z, OAK);
  for (const t of [0.3, 0.62]) q.cyl(0.042, 0.042, 0.03, 8, x, y0 + (y1 - y0) * t, z, mix(OAK, 0x2a180c, 0.4));
}

export function examRaft(p: Prop): THREE.Group {
  const R = RAFT;
  const q = new Pile();
  // ---- afloat: four drums on their sides, two and two, hooped, under two bearers.
  for (const x of [-R.halfX + 0.36, R.halfX - 0.36])
    for (const z of [-0.8, 0.8]) {
      q.add(new THREE.CylinderGeometry(0.31, 0.31, 1.3, 14).rotateX(Math.PI / 2).translate(x, R.top - 0.42, z), mix(DRUM, 0x6a3a22, speck(x * 9 + 5, z * 7 + 3) * 0.35));
      for (const h of [-0.42, 0, 0.42]) q.add(new THREE.CylinderGeometry(0.325, 0.325, 0.05, 14).rotateX(Math.PI / 2).translate(x, R.top - 0.42, z + h), mix(DRUM, IRON, 0.6));
    }
  for (const x of [-R.halfX + 0.36, R.halfX - 0.36]) q.box(0.14, 0.09, R.halfZ * 2 - 0.1, x, R.top - 0.1, 0, 0x5e4a34);
  // ---- the deck: planks athwart, each its own shade, two with their ends sawn short.
  const n = 11;
  for (let i = 0; i < n; i++) {
    const w = (R.halfZ * 2) / n;
    q.box(R.halfX * 2 - (i % 5 === 3 ? 0.09 : 0), 0.05, w - 0.014, i % 5 === 3 ? 0.03 : 0, R.top - 0.026, -R.halfZ + (i + 0.5) * w, mix(PLANK, 0x6b5a40, speck(i, 4) * 0.7));
    for (const x of [-R.halfX + 0.36, R.halfX - 0.36]) q.cyl(0.014, 0.014, 0.006, 6, x, R.top + 0.002, -R.halfZ + (i + 0.5) * w, IRON);
  }
  // Lashings of the drums, over the deck's ends.
  for (const x of [-R.halfX + 0.36, R.halfX - 0.36])
    for (const z of [-1.15, 1.15]) {
      const ring: P3[] = Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return [x + Math.sin(a) * 0.345, Math.min(R.top + 0.012, R.top - 0.42 + Math.cos(a) * 0.45), z];
      });
      q.add(sweep(ring, () => 0.016, 4), ROPE);
    }
  // ---- the chair. Legs and stretchers; the seat, stuffed, with its studs; arms on turned posts; the back.
  const h = R.seatHalf;
  for (const x of [-h + 0.05, h - 0.05]) for (const z of [-h + 0.05, h - 0.05]) leg(q, x, z);
  for (const s of [-1, 1]) q.box(0.03, 0.04, h * 2 - 0.12, s * (h - 0.05), R.top + 0.16, 0, OAK).box(h * 2 - 0.12, 0.04, 0.03, 0, R.top + 0.24, s * (h - 0.05), OAK);
  q.box(h * 2, 0.08, h * 2, 0, R.seat - 0.075, 0, mix(OAK, 0x2a180c, 0.2));
  q.add(new THREE.BoxGeometry(h * 2 - 0.05, 0.05, h * 2 - 0.05, 4, 1, 4).translate(0, R.seat - 0.025, 0), (x, y, z) => (y > R.seat - 0.01 ? mix(LEATHER, 0x9a4034, Math.max(0, 1 - Math.hypot(x, z) / 0.4) * 0.5) : mix(LEATHER, 0x3a100c, 0.4)));
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
    const t = -h + 0.05 + (i * (h * 2 - 0.1)) / 10;
    q.box(0.018, 0.018, 0.012, t, R.seat - 0.05, s * (h + 0.001), BRASS).box(0.012, 0.018, 0.018, s * (h + 0.001), R.seat - 0.05, t, BRASS);
  }
  const armY = R.seat + 0.25;
  for (const s of [-1, 1]) {
    q.cyl(0.022, 0.03, 0.24, 8, s * (h - 0.02), R.seat + 0.12, -h + 0.1, OAK);
    q.add(sweep([[s * (h - 0.02), armY + 0.03, R.backZ], [s * h, armY + 0.01, 0.05], [s * (h + 0.02), armY, -h + 0.08], [s * (h + 0.03), armY - 0.05, -h - 0.02]], () => 0.03, 7, { caps: true }), OAK);
  }
  // The back: two posts, a rail at the top with a dip in the middle, a leather panel, and a card pinned to it.
  const [b0, b1] = [R.seat - 0.08, R.back];
  for (const s of [-1, 1]) {
    q.box(0.055, b1 - b0, 0.055, s * (h - 0.028), (b0 + b1) / 2, R.backZ, OAK);
    q.add(new THREE.SphereGeometry(0.038, 8, 6).translate(s * (h - 0.028), b1 + 0.02, R.backZ), mix(OAK, 0x8a5a34, 0.5));
  }
  q.box(h * 2 - 0.1, 0.1, 0.045, 0, b1 - 0.06, R.backZ, OAK).box(h * 2 - 0.1, 0.05, 0.04, 0, R.seat + 0.1, R.backZ, OAK);
  q.box(h * 2 - 0.1, b1 - R.seat - 0.23, 0.035, 0, (b1 - 0.11 + R.seat + 0.125) / 2, R.backZ, LEATHER);
  q.box(0.34, 0.2, 0.006, 0, b1 - 0.22, R.backZ - 0.021, 0xe9e2cc, 0);
  q.add(lettering('EXAMINER', 0.05, 0.17, 0.3).rotateY(Math.PI).translate(0, b1 - 0.22, R.backZ - 0.0255), 0x1c1c1e);
  // Lashed down: a line over each stretcher to a ring in the deck.
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    q.add(sweep([[s * (h - 0.05), R.top + 0.18, t * 0.12], [s * (h + 0.14), R.top + 0.09, t * 0.2], [s * (h + 0.3), R.top + 0.01, t * 0.26]], () => 0.011, 4), ROPE);
    q.add(new THREE.TorusGeometry(0.035, 0.009, 4, 10).rotateY(t).translate(s * (h + 0.31), R.top + 0.03, t * 0.26), IRON);
  }
  // ---- the staff, stepped in a block, and a rope coiled down beside it.
  const F = R.flag;
  q.box(0.2, 0.12, 0.2, F.x, R.top + 0.06, F.z, 0x5e4a34).cyl(0.018, 0.026, F.h - R.top, 7, F.x, (F.h + R.top) / 2, F.z, 0xd8d2c0);
  q.cyl(0.035, 0.035, 0.03, 8, F.x, F.h + 0.015, F.z, BRASS);
  for (let i = 0; i < 3; i++) q.add(new THREE.TorusGeometry(0.2 - i * 0.025, 0.024, 4, 14).rotateX(Math.PI / 2).translate(-0.9, R.top + 0.024 + i * 0.04, 1.2), i % 2 ? ROPE : 0x9e8a62);
  // The line to her stern, sagging, made fast to a cleat on the fore edge.
  const sx = Number(p.data?.sternX ?? 3);
  const sz = Number(p.data?.sternZ ?? -4);
  const sy = Number(p.data?.sternY ?? 3.9);
  q.box(0.24, 0.05, 0.05, 0.6, R.top + 0.05, -R.halfZ + 0.12, IRON).box(0.06, 0.06, 0.05, 0.6, R.top + 0.02, -R.halfZ + 0.12, IRON);
  q.add(sweep(Array.from({ length: 9 }, (_, i): P3 => {
    const t = i / 8;
    return [0.6 + (sx - 0.6) * t, R.top + 0.06 + (sy - R.top) * t - Math.sin(t * Math.PI) * 0.35, -R.halfZ + 0.12 + (sz + R.halfZ - 0.12) * t];
  }), () => 0.018, 5), ROPE);

  const g = new THREE.Group();
  const m = new THREE.Mesh(craftAttribute(q.build(), 5), material);
  m.castShadow = m.receiveShadow = true;
  g.add(m, flag(Number(p.data?.flagTo ?? 0)));
  return g;
}

/** The red flag, down the wind (`to`: rad from −z, clockwise from above, in the raft's frame), with two folds in it. */
function flag(to: number): THREE.Mesh {
  const F = RAFT.flag;
  const [w, h, nu] = [0.95, 0.62, 10];
  const f = new THREE.PlaneGeometry(w, h, nu, 3).translate(w / 2, 0, 0);
  const pos = f.getAttribute('position');
  const col: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / w;
    const fold = Math.sin(u * 7.5) * 0.075 * u;
    pos.setXYZ(i, pos.getX(i) * 0.96, pos.getY(i) - u * u * 0.12, fold);
    c.setHex(mix(RED, 0x7d1712, Math.max(0, Math.cos(u * 7.5)) * 0.45 * u));
    col.push(c.r, c.g, c.b);
  }
  f.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  f.computeVertexNormals();
  // (+x of the cloth to the way the wind goes: −z is ahead, +x to starboard.)
  f.rotateY(Math.PI / 2 - to).translate(F.x, F.h - h / 2 - 0.05, F.z);
  const m = new THREE.Mesh(f, cloth);
  m.castShadow = true;
  return m;
}
