import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMission } from '../../src/gull/game/operations';
import { buildDressing } from '../../src/render/dressing/build';
import { DRY, ROOF_SLOGAN, Town, WALL_KINDS, clearOfFiles, deckchairRings, planDressing, ringDistance } from '../../src/render/dressing/plan';
import { faceById } from '../../src/render/dressing/texts';
import { KEEP_CLEAR } from '../../src/render/period/street';
import { realTownData } from '../fabric/realData';
import { realTown } from '../gull/realtown';

const t = realTownData();
const stand = (e: number, n: number) => Math.max(t.groundAt(e, n), t.net.surfaceAt(e, n) ?? -Infinity);
const input = { buildings: t.features.buildings, roads: t.roads.roads, stand };
const plan = planDressing(input);
const town = new Town(input);

/** Every guard (and every point of his rounds), perch, item and drop point of the six files and free flight. */
function setPieces(): { what: string; e: number; n: number; guard: boolean }[] {
  const out: { what: string; e: number; n: number; guard: boolean }[] = [];
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'free']) {
    const m = createMission(id, realTown());
    for (const g of m.guards) {
      out.push({ what: `${id} ${g.name}`, e: g.pos.e, n: g.pos.n, guard: true });
      for (const s of g.routine) if (s.e !== undefined && s.n !== undefined) out.push({ what: `${id} ${g.name}'s round`, e: s.e, n: s.n, guard: true });
    }
    for (const p of m.perches) out.push({ what: `${id} perch ${p.id}`, e: p.pos.e, n: p.pos.n, guard: false });
    for (const i of m.items) if (i.pos.e !== 0 || i.pos.n !== 0) out.push({ what: `${id} item ${i.id}`, e: i.pos.e, n: i.pos.n, guard: false });
    for (const d of m.drops) out.push({ what: `${id} drop ${d.id}`, e: d.pos.e, n: d.pos.n, guard: false });
  }
  return out;
}

describe('where the dressing stands (the real town)', () => {
  it('places everything it asks for', () => {
    expect(plan.missed).toEqual([]);
    const kinds = new Set(plan.pieces.map((p) => p.kind));
    for (const k of ['case', 'poster', 'banner', 'flag', 'sentry', 'barrier', 'speaker', 'queue', 'deckchair', 'aboard', 'board', 'roof'] as const) expect(kinds.has(k), k).toBe(true);
    expect(plan.pieces.filter((p) => p.kind === 'sentry').length).toBe(3);
    expect(plan.pieces.filter((p) => p.kind === 'deckchair').length).toBeGreaterThanOrEqual(30);
  });

  it('stands nothing inside a building, on a carriageway or in the water', () => {
    for (const p of plan.pieces) {
      if (p.kind === 'roof' || p.kind === 'banner' || (p.kind === 'flag' && p.h > 40)) continue;
      const where = `${p.kind} ${p.face ?? ''} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`;
      expect(town.inBuilding(p.e, p.n, 0), where).toBe(false);
      expect(stand(p.e, p.n), where).toBeGreaterThanOrEqual(DRY);
      if (p.kind === 'gateway') {
        // Strung over the way up from the slip, high enough for a lorry: its two poles stand off the road.
        for (const sgn of [-1, 1]) {
          const e = p.e + (Math.cos(p.yaw) * sgn * p.v!) / 2;
          const n = p.n - (Math.sin(p.yaw) * sgn * p.v!) / 2;
          expect(town.inBuilding(e, n, 0.4), where).toBe(false);
          expect(town.onCarriageway(e, n, 0.2), where).toBe(false);
          expect(stand(e, n), where).toBeGreaterThanOrEqual(DRY);
        }
        continue;
      }
      if (!WALL_KINDS.has(p.kind) && p.kind !== 'bottles') {
        expect(town.inBuilding(p.e, p.n, 0.4), where).toBe(false);
        expect(town.onCarriageway(p.e, p.n, 0.2), where).toBe(false);
      }
    }
  });

  it('hangs every wall piece on a wall, below its top', () => {
    for (const p of plan.pieces.filter((x) => WALL_KINDS.has(x.kind))) {
      const where = `${p.kind} ${p.face} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`;
      const near = t.features.buildings.filter((b) => ringDistance(b.r, p.e, p.n) < 0.3);
      expect(near.length, where).toBeGreaterThan(0);
      const top = Math.max(...near.map((b) => b.t));
      const half = p.kind === 'banner' ? 0 : faceById(p.face!).h / 2;
      expect(p.h + half, where).toBeLessThan(top);
    }
  });

  it('keeps clear of every file’s set pieces, guards, perches and items', () => {
    const marks = setPieces();
    expect(marks.length).toBeGreaterThan(100);
    for (const p of plan.pieces) {
      const where = `${p.kind} ${p.face ?? ''} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`;
      const onWall = WALL_KINDS.has(p.kind);
      if (p.kind !== 'banner' && p.kind !== 'roof' && !(p.kind === 'flag' && p.h > 40)) expect(clearOfFiles(p.e, p.n, onWall ? 1 : 2), where).toBe(true);
      for (const m of marks) {
        const d = Math.hypot(m.e - p.e, m.n - p.n);
        const need = m.guard ? (onWall ? 6 : 12) : p.kind === 'banner' ? 15 : 4;
        expect(d, `${where} is ${d.toFixed(1)} m from ${m.what}`).toBeGreaterThan(need);
      }
    }
    expect(KEEP_CLEAR.length).toBeGreaterThanOrEqual(10);
  });

  it('lays the roof slogan flat on the Boatel’s roof, which the gull can land on', () => {
    const w = realTown();
    const f = faceById('roof-gulls');
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]] as const) {
      // The slogan is turned by its bearing (270°: read from the river), so its width runs north-south.
      const e = ROOF_SLOGAN.e + (y * f.h) / 2;
      const n = ROOF_SLOGAN.n + (x * f.w) / 2;
      expect(Math.abs(w.groundAt(e, n) - ROOF_SLOGAN.h), `roof at (${e}, ${n})`).toBeLessThan(0.6);
    }
  });

  it('rings the bandstand with deckchairs that face it', () => {
    const at: [number, number] = [-305.8, 451.8];
    for (const c of deckchairRings(at, [8.5, 11], 120, 330)) {
      const toBand = Math.atan2(at[0] - c.e, at[1] - c.n);
      const off = Math.abs(((c.yaw - toBand + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      expect(off).toBeLessThan(0.3);
    }
  });

  it('is drawing only: the collision bake skips its group', () => {
    const src = readFileSync(fileURLToPath(new URL('../../src/gull/view/heightCapture.ts', import.meta.url)), 'utf8');
    expect(src).toMatch(/const SKIP = new Set\([^)]*'dressing'/);
    const d = buildDressing({ buildings: t.features.buildings, roads: t.roads.roads, ground: t.groundAt, surfaceAt: (e, n) => t.net.surfaceAt(e, n) });
    expect(d.group.name).toBe('dressing');
    expect(d.stats.missed).toBe(0);
    // A light layer: under 60 000 triangles on the higher preset, fewer on the lower.
    expect(d.stats.triangles).toBeLessThan(60_000);
    const low = buildDressing({ buildings: t.features.buildings, roads: t.roads.roads, ground: t.groundAt, surfaceAt: (e, n) => t.net.surfaceAt(e, n), low: true });
    expect(low.stats.triangles).toBeLessThan(d.stats.triangles);
    // Two draw calls: the things and their painted faces.
    expect(d.group.children.length).toBe(2);
  });
});
