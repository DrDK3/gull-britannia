/**
 * Gull Britannia: (hall) Kingswear Hall in Fore Street (src/render/landmarks67/kingswearHall.ts, docs/1967/kingswear-hall.md),
 * on the real town as the builder draws it: on its plot, on the ground, its doors at the pavement, its row untouched.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { HALL, HALL_BILLS, HALL_DOORS, HALL_ROW, doorSill, hallFronts, hallSigns, withKingswearHall } from '../../src/render/landmarks67/kingswearHall';
import { buildSigns, packSlots } from '../../src/render/landmarks67/signs';
import { RUSSIAN } from '../../src/render/dressing/texts';
import { drawnGroundOf } from '../fabric/wayAudit';
import { buildTown, type Built, type Piece } from '../fabric/facadeAudit';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const row = t.features.buildings.find((b) => b.k === HALL_ROW)!;
const drawn = drawnGroundOf(t);
/** What is under a foot: a road's or a pavement's surface where there is one, else the ground. */
const foot = (e: number, n: number) => Math.max(t.groundAt(e, n), t.net.surfaceAt(e, n) ?? -Infinity);
const inside = (r: readonly (readonly [number, number])[], e: number, n: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
};
const F = hallFronts([78, 81.3], [83.4, 74.1]);

let B: Built;
let walls: Piece[];
beforeAll(() => {
  B = buildTown();
  walls = B.pieces.filter((p) => [p.p0, p.p1].every(([e, n]) => e > 60.5 && e < 84 && n > 64 && n < 82) && Math.abs(p.top0 - p.bot0) > 0.05);
}, 240_000);

const verts = (name: string, keep: (e: number, h: number, n: number) => boolean) => {
  const out: [number, number, number][] = [];
  B.fixed.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.name !== name) return;
    const p = m.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (keep(p.getX(i), p.getY(i), -p.getZ(i))) out.push([p.getX(i), p.getY(i), -p.getZ(i)]);
  });
  return out;
};

describe('Kingswear Hall', () => {
  it('stands on the west end of the row by the station, with the outline’s own number', () => {
    const blocks = B.jobs.filter((j) => j.num === HALL_ROW && inside(j.ring, 72, 73) !== inside(j.ring, 66, 67.5));
    expect(blocks.length).toBe(2);
    for (const j of blocks) {
      const c = j.ring.reduce((a, p) => [a[0] + p[0] / j.ring.length, a[1] + p[1] / j.ring.length], [0, 0]);
      expect(inside(row.r, c[0]!, c[1]!)).toBe(true);
    }
    // A venue list's point for it (docs/1967/kingswear-hall.md) is in it.
    expect(blocks.some((j) => inside(j.ring, 68, 69.4))).toBe(true);
    // Four houses fewer; nine left of the thirteen.
    expect(B.jobs.filter((j) => j.num === HALL_ROW || (j.num >= 1_000_000 + HALL_ROW * 64 && j.num < 1_000_000 + (HALL_ROW + 1) * 64)).length).toBe(11);
  });

  it('leaves every other house of the row as the rule planned it, and leaves other outlines alone', () => {
    const ring = [[80, 76], [84, 76], [84, 80], [80, 80]] as [number, number][];
    expect(withKingswearHall(1, { houses: Array.from({ length: 13 }, (_, i) => ({ i, ring })) } as never, foot)).toBeUndefined();
    // The Steam Packet's house is still there, with its numbers in order from the row's east end.
    const nums = B.jobs.filter((j) => j.num >= 1_000_000 + HALL_ROW * 64 && j.num < 1_000_000 + (HALL_ROW + 1) * 64).map((j) => j.num - 1_000_000 - HALL_ROW * 64);
    expect(nums).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(B.jobs.some((j) => j.num > 1_000_000 && inside(j.ring, 93, 88.5))).toBe(true);
  });

  it('has no wall in the air and no gap in its walls, and its neighbour’s party wall is drawn from its roof up', () => {
    expect(walls.length).toBeGreaterThanOrEqual(8);
    for (const p of walls) {
      if (p.top0 > 19 && Math.abs(p.bot0 - p.top0) < 6) continue; // the neighbour's party wall, over the roof
      for (const [q, bot] of [[p.p0, p.bot0], [p.p1, p.bot1]] as const) expect(bot, `${q}`).toBeLessThan(drawn(q[0], q[1]) + 0.01);
    }
    // Each side of the outline is walled from end to end.
    for (const f of [F.front, F.entry, F.nose, F.side, F.back]) {
      for (let u = 0.3; u < f.length; u += 0.5) {
        const [e, n] = f.en(u, 0);
        expect(walls.some((p) => Math.abs(Math.hypot(e - p.p0[0], n - p.p0[1]) + Math.hypot(e - p.p1[0], n - p.p1[1]) - Math.hypot(p.p0[0] - p.p1[0], p.p0[1] - p.p1[1])) < 0.02), `${e},${n}`).toBe(true);
      }
    }
    const party = walls.filter((p) => p.top0 > 20 && Math.max(p.bot0, p.bot1) > 17);
    expect(party.length).toBeGreaterThanOrEqual(1);
  });

  it('opens on both streets at the pavement: no door under it, none hanging over it', () => {
    for (const d of Object.values(HALL_DOORS)) {
      const f = F[d.front];
      const y = doorSill(f, d.u, foot);
      for (const s of [-0.5, 0, 0.5]) {
        const g = foot(...f.en(d.u + s * d.w, 0.5));
        expect(y - g, d.front).toBeGreaterThan(0);
        expect(y - g, d.front).toBeLessThan(0.25);
        expect(drawn(...f.en(d.u + s * d.w, 0.5)), d.front).toBeLessThan(y);
      }
      // The street is there to come in from.
      expect(t.net.surfaceAt(...f.en(d.u, 1.5)), d.front).toBeDefined();
    }
    // A storey between the two: the main hall's floor is Higher Street's level.
    const up = doorSill(F.back, HALL_DOORS.higher.u, foot);
    expect(up - doorSill(F.front, HALL_DOORS.lower.u, foot)).toBeGreaterThan(3.5);
    expect(Math.abs(up - HALL.main)).toBeLessThan(0.6);
  });

  it('keeps its joinery within a hand of the wall and its solid parts few', () => {
    const near = (e: number, _h: number, n: number) => e > 59 && e < 82 && n > 62 && n < 83;
    const off = (e: number, n: number) => Math.min(...Object.values(F).map((f) => { const [u, v] = f.uv(e, n); return u > -0.2 && u < f.length + 0.2 ? Math.abs(v) : 9; }));
    const fine = verts('landmark-fine', (e, h, n) => near(e, h, n) && h > 7 && h < 17.7 && Math.min(...Object.values(F).map((f) => Math.abs(f.uv(e, n)[1]))) < 1.2);
    expect(fine.length).toBeGreaterThan(1000);
    const proud = fine.filter(([e, h, n]) => inside(row.r, e, n) === false && off(e, n) > 0.3 && h > 8);
    // (Only the hood's brackets, under a solid hood, come further out.)
    for (const [e, h, n] of proud) expect(Math.abs(F.entry.uv(e, n)[0] - HALL_DOORS.main.u) < 1.5 && h > 11, `${e},${h},${n}`).toBe(true);
    const solid = verts('landmark-details', near);
    expect(solid.length / 3).toBeLessThan(400);
    // Nothing solid hangs lower than a head over either pavement, but the doorsteps.
    for (const [e, h, n] of solid) if (!inside(row.r, e, n) && F.entry.uv(e, n)[1] > 0.45) expect(h).toBeGreaterThan(foot(e, n) + 2.4);
  });

  it('is slated and gabled, its ridge under its neighbour’s eaves, a flat over the entrance', () => {
    const roofs = B.pieces.length ? walls.map((p) => Math.max(p.top0, p.top1)) : [];
    expect(Math.max(...roofs.filter((x) => x < 22))).toBeGreaterThan(HALL.eaves + 2.5);
    const flatWalls = walls.filter((p) => F.entry.uv(...p.p0)[0] > 0.5 || F.entry.uv(...p.p1)[0] > 0.5);
    for (const p of flatWalls.filter((q) => q.top0 < 17)) expect(p.top0).toBeCloseTo(HALL.flat, 2);
  });

  it('hangs its name and its bills on its walls, in the game’s voice', () => {
    const signs = hallSigns(foot);
    expect(signs.map((s) => s.spec.lines[0]!.text)).toEqual(['KINGSWEAR HALL', 'LOWER HALL', 'KINGSWEAR HALL', 'ОБЪЯВЛЕНИЕ', 'WHIST DRIVE']);
    for (const s of signs) {
      const p = new THREE.Vector3().setFromMatrixPosition(s.m);
      const f = [F.entry, F.front].find((x) => { const [u, v] = x.uv(p.x, -p.z); return u > 0.3 && u < x.length && Math.abs(v) < 0.12; });
      expect(f, s.spec.lines[0]!.text).toBeDefined();
      expect(p.y - s.spec.h / 2 - foot(p.x, -p.z)).toBeGreaterThan(0.8);
    }
    for (const b of HALL_BILLS) {
      const text = b.lines.map((l) => l.text).join(' ');
      expect(text).not.toMatch(/[!{}]/);
      const ru = b.lines.filter((l) => /[А-Яа-я]/.test(l.text));
      for (const l of ru) {
        expect(RUSSIAN[l.text], l.text).toBeDefined();
        for (const en of b.lines) if (!ru.includes(en)) expect(l.size).toBeGreaterThanOrEqual(en.size);
      }
      // Each line is at least 9 px high as painted, or it is a smear at arm's length.
      const total = b.lines.reduce((a, l) => a + l.size, 0);
      for (const l of b.lines) expect((b.h * b.ppm! * 0.84 * l.size * 0.78) / total).toBeGreaterThan(18);
    }
    expect(packSlots(HALL_BILLS as never).slots[0]!.w).toBe(198);
    expect(buildSigns(signs).geometry.getAttribute('position').count).toBe(30);
  });
});
