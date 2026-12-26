import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMission } from '../../src/gull/game/operations';
import { SENTRY_ROOF_W, buildDressing } from '../../src/render/dressing/build';
import * as THREE from 'three';
import { COLUMNS, COLUMN_CORNICE_R, KIOSKS, KIOSK_D, KIOSK_EAVE, KIOSK_ROOF, KIOSK_W, DRY, ROOF_SLOGAN, Town, WALL_KINDS, ccwRing, clearOfFiles, deckchairRings, mayHaveShopfront, openings, planDressing, ringDistance, segDistance, wallWidth } from '../../src/render/dressing/plan';
import { faceById } from '../../src/render/dressing/texts';
import { inPlanting, onBed, planAvenueGardens } from '../../src/render/green/placeGreen';
import { KEEP_CLEAR } from '../../src/render/period/street';
import { dressingInput, realTownData } from '../fabric/realData';
import { realTown } from '../gull/realtown';

const t = realTownData();
const input = dressingInput(t);
const stand = input.stand;
const plan = planDressing(input);
const town = new Town(input);

/** Every guard (and every point of his rounds), perch, item and drop point of the six files and free flight. */
function setPieces(): { what: string; e: number; n: number; guard: boolean }[] {
  const out: { what: string; e: number; n: number; guard: boolean }[] = [];
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'free']) {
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
    // Three, and the garrison's at the road into Sandquay's yard (agent garrison); and the Kommandatura's three, at its
    // gate and either side of the College's stair (agent ramparts).
    expect(plan.pieces.filter((p) => p.kind === 'sentry').length).toBe(7);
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

  it('pastes nothing on glass: every case, bill, plate and flag bracket sits between the windows and doors', () => {
    for (const p of plan.pieces.filter((x) => WALL_KINDS.has(x.kind) && x.kind !== 'banner' && x.kind !== 'wallboard')) {
      const where = `${p.kind} ${p.face} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`;
      // The wall it is on: the edge nearest it, facing its way.
      let best: { d: number; idx: number; edge: number; u: number; len: number } | undefined;
      t.features.buildings.forEach((b, idx) => {
        const r = ccwRing(b.r);
        for (let i = 0; i < r.length; i++) {
          const a = r[i]!;
          const c = r[(i + 1) % r.length]!;
          const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
          const ue = (c[0] - a[0]) / len;
          const un = (c[1] - a[1]) / len;
          if (Math.abs(Math.atan2(un, -ue) - p.yaw) % (2 * Math.PI) > 0.01 && Math.abs(Math.abs(Math.atan2(un, -ue) - p.yaw) - 2 * Math.PI) > 0.01) continue;
          const d = segDistance(a, c, p.e, p.n);
          if (!best || d < best.d) best = { d, idx, edge: i, u: (p.e - a[0]) * ue + (p.n - a[1]) * un, len };
        }
      });
      expect(best && best.d < 0.2, where).toBe(true);
      const half = wallWidth(p.kind, p.face) / 2;
      const b = t.features.buildings[best!.idx]!;
      // (roofs12) by the building's number, as the plan asks: its place in the list moves when one before it is taken out.
      expect(mayHaveShopfront(b, (b as { k?: number }).k ?? best!.idx), `${where} is on a shopfront`).toBe(false);
      for (const [lo, hi] of openings(b, (b as { k?: number }).k ?? best!.idx, best!.edge)) expect(best!.u + half <= lo + 0.01 || best!.u - half >= hi - 0.01, `${where} covers a window at ${lo.toFixed(2)}–${hi.toFixed(2)} m`).toBe(true);
    }
  });

  it('puts every cinema bill on the Cinema', () => {
    const cinema = t.features.buildings.find((b) => b.n === 'The Cinema')!;
    const bills = plan.pieces.filter((p) => p.face?.startsWith('film-') || p.face?.startsWith('cinema-'));
    expect(bills.length).toBe(6);
    for (const p of bills) expect(ringDistance(cinema.r, p.e, p.n), p.face).toBeLessThan(0.2);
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
      expect(Math.abs(w.footAt(e, n) - ROOF_SLOGAN.h), `roof at (${e}, ${n})`).toBeLessThan(0.6);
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

  it('keeps the deckchairs out of the Gardens’ flower beds and clear of its palms', () => {
    const at: [number, number] = [-305.8, 451.8];
    const planting = planAvenueGardens(at);
    const chairs = plan.pieces.filter((p) => p.kind === 'deckchair');
    expect(chairs.length).toBeGreaterThanOrEqual(60);
    for (const c of chairs) expect(inPlanting(planting, c.e, c.n, 0.45), `chair at (${c.e.toFixed(1)}, ${c.n.toFixed(1)})`).toBe(false);
    // The rule bites: the same rings, unsifted, put chairs on beds (eight of them, before 9 December).
    expect(deckchairRings(at, [7.5, 10, 12.5], 250, 560).filter((c) => planting.beds.some((b) => onBed(b, c.e, c.n))).length).toBeGreaterThan(4);
  });

  it('gives each sentry box a flat roof a gull can land on, clear of walls and of every file', () => {
    const marks = setPieces();
    const boxes = plan.pieces.filter((p) => p.kind === 'sentry');
    expect(boxes.length).toBe(7); // Four, and the Kommandatura's three (agent ramparts).
    for (const p of boxes) {
      const where = `sentry box at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`;
      // The ground under the box's four corners is level (within 0.4 m), so the lid is level too.
      const half = SENTRY_ROOF_W / 2;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => stand(p.e + x! * half, p.n + y! * half));
      expect(Math.max(...corners) - Math.min(...corners), where).toBeLessThan(0.4);
      // Out of reach of a wall: no footprint within 1 m of the lid's edge; on the street's or the quay's level.
      expect(town.inBuilding(p.e, p.n, half + 1), where).toBe(false);
      expect(p.h, where).toBeGreaterThan(2.0);
      for (const m of marks) expect(Math.hypot(m.e - p.e, m.n - p.n) - half, `${where} and ${m.what}`).toBeGreaterThan(1.5);
    }
  });

  // Gull Britannia (agent agitprop): the garrison's kiosks and poster columns are solid, baked into the collision.
  it('stands each kiosk and poster column on level ground off the roads, footways and walls, its roof a perch', () => {
    const marks = setPieces();
    const kiosks = plan.pieces.filter((p) => p.kind === 'kiosk');
    const columns = plan.pieces.filter((p) => p.kind === 'column');
    expect(kiosks.length).toBe(KIOSKS.length);
    expect(columns.length).toBe(COLUMNS.length);
    expect(KIOSKS.length).toBeGreaterThanOrEqual(3);
    for (const p of [...kiosks, ...columns]) {
      const half = p.kind === 'kiosk' ? Math.hypot(KIOSK_W, KIOSK_D) / 2 + KIOSK_EAVE : COLUMN_CORNICE_R;
      const where = `${p.kind} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`;
      // Level under its whole roof (within 0.35 m), so the roof is level and the plinth meets the ground.
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([x, y]) => stand(p.e + x! * half, p.n + y! * half));
      expect(Math.max(...corners) - Math.min(...corners), where).toBeLessThan(0.35);
      expect(town.inBuilding(p.e, p.n, half + 0.5), where).toBe(false);
      expect(town.onCarriageway(p.e, p.n, half + 0.5), where).toBe(false);
      expect(town.onPath(p.e, p.n, half), where).toBe(false);
      // Not in the Gardens' beds, nor among the deckchairs or the dressing's other things.
      expect(inPlanting(planAvenueGardens([-305.8, 451.8]), p.e, p.n, half), where).toBe(false);
      for (const q of plan.pieces) {
        if (q === p || WALL_KINDS.has(q.kind) || q.kind === 'roof' || q.kind === 'banner') continue;
        expect(Math.hypot(q.e - p.e, q.n - p.n), `${where} and ${q.kind} ${q.face ?? ''}`).toBeGreaterThan(half + 1);
      }
      // Clear of the files: 12 m from every guard and his round, 4 m from every perch, item and drop point.
      for (const m of marks) expect(Math.hypot(m.e - p.e, m.n - p.n) - half, `${where} and ${m.what}`).toBeGreaterThan(m.guard ? 12 : 4);
    }
  });

  it('builds the same solid kiosks and columns on both presets', () => {
    const args = { buildings: t.features.buildings, roads: t.roads.roads, ground: t.groundAt, surfaceAt: (e: number, n: number) => t.net.surfaceAt(e, n) };
    const hi = buildDressing(args).solid.children[0] as THREE.Mesh;
    const lo = buildDressing({ ...args, low: true }).solid.children[0] as THREE.Mesh;
    const pos = (m: THREE.Mesh) => Array.from(m.geometry.getAttribute('position').array as Float32Array, (v) => v.toFixed(3)).join(',');
    expect(pos(lo)).toBe(pos(hi));
    // And the kiosks and columns are in it: its box reaches each one's roof.
    hi.geometry.computeBoundingBox();
    for (const p of plan.pieces.filter((x) => x.kind === 'kiosk')) expect(p.h + KIOSK_ROOF).toBeLessThan(hi.geometry.boundingBox!.max.y + 1e-3);
  });

  it('keeps every barrier, boom and pole off the roads the vehicles drive and the routes the guards walk', () => {
    // Each guard's round, as the segments he walks between its points.
    const routes: [readonly [number, number], readonly [number, number], string][] = [];
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'free']) {
      for (const g of createMission(id, realTown()).guards) {
        const pts: [number, number][] = [[g.pos.e, g.pos.n], ...g.routine.filter((s) => s.e !== undefined && s.n !== undefined).map((s) => [s.e!, s.n!] as [number, number])];
        for (let i = 1; i < pts.length; i++) routes.push([pts[i - 1]!, pts[i]!, `${id} ${g.name}`]);
        if (pts.length > 2) routes.push([pts[pts.length - 1]!, pts[0]!, `${id} ${g.name}`]);
      }
    }
    const spots: [number, number, string][] = [];
    for (const p of plan.pieces) {
      if (p.kind === 'barrier') {
        // The post, and the boom's tip: raised at 80°, 5 m long, leaning 0.9 m back from the post's front (the road).
        spots.push([p.e, p.n, 'barrier post'], [p.e - Math.sin(p.yaw) * 0.9, p.n - Math.cos(p.yaw) * 0.9, 'barrier boom']);
      } else if (p.kind === 'speaker') spots.push([p.e, p.n, 'loudspeaker pole']);
      // (agent garrison) the garrison's flagstaffs and watchtowers.
      else if (p.kind === 'staff') spots.push([p.e, p.n, 'flagstaff']);
      else if (p.kind === 'tower') spots.push([p.e, p.n, 'watchtower']);
      else if (p.kind === 'gateway') {
        for (const sgn of [-1, 1]) spots.push([p.e + (Math.cos(p.yaw) * sgn * p.v!) / 2, p.n - (Math.sin(p.yaw) * sgn * p.v!) / 2, 'gateway pole']);
      }
    }
    // (The garrison's barrier at Dartmouth station, three flagstaffs and three watchtowers: agent garrison. The
    // Kommandatura's barrier, its flagstaff and four watchtowers: agent ramparts.)
    expect(spots.length).toBe(2 * 4 + 4 + 2 + 3 + 3 + 2 + 1 + 4);
    for (const [e, n, what] of spots) {
      const where = `${what} at (${e.toFixed(1)}, ${n.toFixed(1)})`;
      expect(town.onCarriageway(e, n, 0.2), where).toBe(false);
      for (const [a, b, who] of routes) expect(segDistance(a, b, e, n), `${where} is on ${who}'s round`).toBeGreaterThan(1.5);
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
    // Three draw calls: the things, their painted faces and the flags' cloth; and one more for the solid group,
    // which the bake keeps (the sentry boxes, barriers and poles).
    expect(d.group.children.length).toBe(3);
    expect(d.solid.name).toBe('dressing-solid');
    expect(d.solid.children.length).toBe(1);
    expect(src).not.toMatch(/const SKIP = new Set\([^)]*'dressing-solid'/);
    expect(d.stats.solidTriangles).toBeGreaterThan(0);
  });
});
