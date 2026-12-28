/**
 * (agent ramparts; owner, 16 Dec 2026, O-72: "Please improve Russian defences around BRNC") The Kommandatura's
 * defences round the College (src/render/dressing/kommandatura.ts, drawn by src/render/dressing/build.ts) and its men
 * (src/render/period/collegeGuard.ts). Every piece stands exactly where it was asked for, inside the College's estate
 * or at its gate, on the ground as baked under its whole footprint (an outline is not all that is solid: the terrace
 * and the banks are in the grids), off every road and path, clear of the files' own ground, File 6's way up to the
 * College, the clock tower, the cricket field, the grounds' trees and the tank's sweep. The men are the last of the
 * street's standing people, the same on both presets, on the baked ground, clear of what is solid of the pieces, and
 * each answers a gull only by pointing or saluting.
 */
import { describe, expect, it } from 'vitest';
import { KOMMANDATURA } from '../../src/render/dressing/kommandatura';
import { planDressing } from '../../src/render/dressing/plan';
import { GUNPIT, SENTRY_W, SIGNALS, TOWER, drawnPiece } from '../../src/render/dressing/build';
import { YARD_HANDS } from '../../src/render/period/yardHands';
import { GOODS_HANDS } from '../../src/render/layout67/goodsPlan'; // (goods) Kingswear's goods yard's men, after them all
import { ADDITION_FOLK } from '../../src/gull/game/additions67';
import { COLLEGE_GUARD, COLLEGE_GUARD_GROUP } from '../../src/render/period/collegeGuard';
import { CRICKET, MAST, SALUTING_BASE, groundsTrees, inEstate } from '../../src/render/green/grounds';
import { KEEP_CLEAR } from '../../src/render/period/street';
import { M6_WAY } from '../../src/gull/game/m6route';
import { ACTS, kindOf, NATURES } from '../../src/gull/game/townsfolk';
import { dressingInput, drawnFootInput, realTownData } from '../fabric/realData';
import { realTown } from './realtown';
import { street } from './moverPlans';
import { streetOf } from './sceneryPlans';

const DEG = Math.PI / 180;
const t = realTownData();
const input = dressingInput(t);
const plan = planDressing(input);
/** The ground as the dressing stands things on it (the terrain, or a road's surface). */
const stand = (e: number, n: number) => input.stand(e, n);
/**
 * How far the baked top at (e, n) stands off the ground as drawn anywhere in its cell (a 2 m cell of a hillside steps
 * the slope: 1 in 3 is 0.7 m across one), m: more than half a metre is something solid that is not ground.
 */
function offGround(w: { cellTop(e: number, n: number): number; cellSizeAt(e: number, n: number): number }, e: number, n: number): number {
  const top = w.cellTop(e, n);
  const c = w.cellSizeAt(e, n);
  let lo = Infinity;
  let hi = -Infinity;
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, -0.5, 0, 0.5, 1]) {
    const g = stand(e + (a * c) / 2, n + (b * c) / 2);
    lo = Math.min(lo, g);
    hi = Math.max(hi, g);
  }
  return top > hi ? top - hi : top < lo ? lo - top : 0;
}
const asked = KOMMANDATURA.map(([kind, e, n, yawDeg, face, v]) => ({ kind, e, n, yawDeg, face, v }));
const ours = asked.map((a) => plan.pieces.find((p) => p.kind === a.kind && Math.hypot(p.e - a.e, p.n - a.n) < 8 && Math.abs(Math.sin(p.yaw - a.yawDeg * DEG)) < 1e-6 && Math.cos(p.yaw - a.yawDeg * DEG) > 0));

/** Half a piece's footprint on plan (across its front, along its depth), m: what stands on the ground. */
function half(kind: string, v?: number): [number, number] {
  switch (kind) {
    case 'tower':
      return [TOWER.half + 0.35, TOWER.half + 0.35];
    case 'gunpit':
      return [GUNPIT.r + 0.2, GUNPIT.r + 0.2];
    case 'sentry':
      return [SENTRY_W / 2 + 0.2, SENTRY_W / 2 + 0.2];
    case 'sandbags':
      return [1.55, 1.25];
    case 'aerial':
      return [SIGNALS.w / 2 + 0.1, SIGNALS.d / 2 + 0.1];
    case 'wire':
      return [(v ?? 9) / 2, 0.5];
    case 'knife':
      return [1.6, 0.5];
    case 'urn':
      return [0.75, 0.3];
    case 'barrier':
      return [0.45, 0.45];
    default:
      return [0.6, 0.3];
  }
}
const SOLID = new Set(['tower', 'gunpit', 'sentry', 'sandbags', 'aerial', 'barrier']);

/**
 * Whether the grid's cell at (e, n) may hold one of our own solid pieces once they are baked (its footprint widened by
 * the cell): there the grids hold the piece, not the ground, and the checks of the ground as baked look past it. Before
 * the bake they hold everywhere; after it, everywhere but under the pieces themselves.
 */
function ownCell(w: { cellSizeAt(e: number, n: number): number }, e: number, n: number): boolean {
  const c = w.cellSizeAt(e, n) * Math.SQRT2;
  for (const [i, a] of KOMMANDATURA.entries()) {
    if (!SOLID.has(a[0])) continue;
    const q = ours[i];
    if (!q) continue;
    const [hx, hz] = half(a[0], a[5]);
    const lx = (e - q.e) * Math.cos(q.yaw) - (n - q.n) * Math.sin(q.yaw);
    const lz = -(e - q.e) * Math.sin(q.yaw) - (n - q.n) * Math.cos(q.yaw);
    if (Math.abs(lx) < hx + c && Math.abs(lz) < hz + c) return true;
  }
  return false;
}

/** Points of a footprint every quarter-metre (its corners among them). */
function footprint(p: { e: number; n: number; yaw: number }, [hx, hz]: [number, number], dx = 0): [number, number][] {
  const out: [number, number][] = [];
  const steps = (h: number) => {
    const k = Math.max(1, Math.ceil((2 * h) / 0.25));
    return Array.from({ length: k + 1 }, (_, i) => -h + (2 * h * i) / k);
  };
  for (const x of steps(hx)) for (const z of steps(hz)) out.push([p.e + (x + dx) * Math.cos(p.yaw) - z * Math.sin(p.yaw), p.n - (x + dx) * Math.sin(p.yaw) - z * Math.cos(p.yaw)]);
  return out;
}

function toLine(e: number, n: number, l: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1]!;
    const [bx, by] = l[i]!;
    const dx = bx - ax;
    const dy = by - ay;
    const L = dx * dx + dy * dy;
    const k = L ? Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(e - ax - k * dx, n - ay - k * dy));
  }
  return best;
}

describe('the Kommandatura’s defences round the College (O-72)', () => {
  it('places every piece exactly where it was asked, facing as asked', () => {
    const missed = plan.missed.filter((m) => asked.some((a) => Math.hypot(m.e - a.e, m.n - a.n) < 0.01));
    expect(missed.map((m) => `${m.why} (${m.e}, ${m.n})`)).toEqual([]);
    for (const [i, a] of asked.entries()) {
      const p = ours[i];
      expect(p, `${a.kind} (${a.e.toFixed(1)}, ${a.n.toFixed(1)})`).toBeDefined();
      expect(Math.hypot(p!.e - a.e, p!.n - a.n), `${a.kind} (${a.e.toFixed(1)}, ${a.n.toFixed(1)}) moved`).toBeLessThan(0.01);
    }
    // In the estate, or at its gate on College Way.
    for (const a of asked) expect(inEstate(a.e, a.n) || Math.hypot(a.e + 570, a.n - 860) < 25, `${a.kind} (${a.e}, ${a.n})`).toBe(true);
  });

  it('stands on the ground as baked, off every road and path, clear of the files, the trees, the cricket and the tank', () => {
    const w = realTown();
    const s = streetOf('high') as unknown as { tankSweep: (e: number, n: number, r: number) => boolean };
    const roads = t.roads.roads.filter((r) => r.l.some(([x, y]) => x < -420 && x > -1100 && y > 780 && y < 1100));
    const trees = groundsTrees();
    for (const [i, a] of asked.entries()) {
      const p = ours[i]!;
      const where = `${a.kind} at (${a.e.toFixed(1)}, ${a.n.toFixed(1)})`;
      const pts = footprint(p, half(a.kind, a.v));
      const base = w.footAt(p.e, p.n);
      // Drawn where the bake has the ground (not in a tree's crown, nor under a terrace).
      if (!ownCell(w, p.e, p.n)) expect(Math.abs(base - p.h), `${where}: drawn at ${p.h.toFixed(2)}, the bake ${base.toFixed(2)}`).toBeLessThan(0.6);
      for (const [e, n] of pts) {
        // The grids hold the ground under it as drawn (no terrace, bank, wall or tree's crown in its footprint), and
        // no part of it stands more than 1.2 m above or below its foot (the dressing's own rule for a level).
        if (SOLID.has(a.kind)) {
          if (!ownCell(w, e, n)) expect(offGround(w, e, n), `${where}: the baked ground at (${e.toFixed(1)}, ${n.toFixed(1)})`).toBeLessThan(0.5);
          expect(Math.abs(stand(e, n) - p.h), `${where}: the slope under it at (${e.toFixed(1)}, ${n.toFixed(1)})`).toBeLessThan(1.2);
        }
        expect(s.tankSweep(e, n, 0.6), `${where}: in the tank's sweep`).toBe(false);
        for (const r of roads) {
          const d = toLine(e, n, r.l);
          // A carriageway's middle 3.5 m off, a footway's or a flight's 1.6 m.
          const need = r.c === 'f' || r.c === 'x' ? 1.6 : 3.5;
          expect(d, `${where}: on the road (${r.c}) at (${r.l[0]![0].toFixed(0)}, ${r.l[0]![1].toFixed(0)})`).toBeGreaterThan(need);
        }
        for (const k of KEEP_CLEAR) expect(Math.hypot(e - k.e, n - k.n), `${where}: ${k.why}`).toBeGreaterThan(k.r + 2);
        // File 6's way up the hill flies low: nothing of ours within 25 m of its line.
        expect(toLine(e, n, M6_WAY.map((q) => [q.e, q.n] as const)), `${where}: File 6's way`).toBeGreaterThan(25);
        for (const c of CRICKET) expect(Math.hypot(e - c.e, n - c.n), `${where}: the cricket field`).toBeGreaterThan(c.r + 6);
        for (const tr of trees) expect(Math.hypot(e - tr.e, n - tr.n), `${where}: a tree's trunk`).toBeGreaterThan(1.2);
      }
      // The clock tower (free flight's survey station), the mast, the saluting base: kept 8 m and more.
      expect(Math.hypot(p.e + 639.4, p.n - 1002.1), `${where}: the clock tower`).toBeGreaterThan(20);
      expect(Math.hypot(p.e - MAST.at[0], p.n - MAST.at[1]), `${where}: the mast`).toBeGreaterThan(8);
      expect(Math.hypot(p.e - SALUTING_BASE.at[0], p.n - SALUTING_BASE.at[1]), `${where}: the saluting base`).toBeGreaterThan(5);
    }
    // Nothing of two pieces in one place.
    for (let i = 0; i < asked.length; i++) {
      for (let j = i + 1; j < asked.length; j++) {
        const a = ours[i]!;
        const b = ours[j]!;
        const ra = Math.hypot(...half(asked[i]!.kind, asked[i]!.v));
        const rb = Math.hypot(...half(asked[j]!.kind, asked[j]!.v));
        if (asked[i]!.kind === 'wire' || asked[j]!.kind === 'wire') continue;
        expect(Math.hypot(a.e - b.e, a.n - b.n), `${asked[i]!.kind} and ${asked[j]!.kind}`).toBeGreaterThan(Math.min(ra, rb) + 0.5);
      }
    }
  }, 300_000);

  it('draws the gun and the signals post on both presets', () => {
    for (const kind of ['gunpit', 'aerial'] as const) {
      const p = ours[asked.findIndex((a) => a.kind === kind)]!;
      expect(drawnPiece(p).length, kind).toBeGreaterThan(0);
      expect(drawnPiece(p, true).length, kind).toBeGreaterThan(0);
    }
  });
});

describe('the men of the Kommandatura', () => {
  function guard(detail: 'high' | 'low') {
    const w = realTown();
    const s = street(detail);
    s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(t)(e, n)));
    const p = s.peoplePlan();
    return { w, p, men: p.standing.map((x, i) => ({ ...x, i })).filter((x) => x.group >= COLLEGE_GUARD_GROUP && x.group < COLLEGE_GUARD_GROUP + 1000) };
  }
  const { w, p, men } = guard('high');

  it('are the last of the street’s standing people, the same on both presets', () => {
    expect(men.length).toBe(COLLEGE_GUARD.length);
    const n = p.standing.length - ADDITION_FOLK.length - YARD_HANDS.length - GOODS_HANDS.length; // (enrich) the additions’ people after them
    expect(men.map((m) => m.i)).toEqual(COLLEGE_GUARD.map((_, k) => n - COLLEGE_GUARD.length + k));
    expect(guard('low').men).toEqual(men);
  }, 300_000);

  it('stand on the baked ground, clear of the pieces’ solid parts, the roads and the tank', () => {
    const s = streetOf('high') as unknown as { tankSweep: (e: number, n: number, r: number) => boolean };
    const roads = t.roads.roads.filter((r) => r.l.some(([x, y]) => x < -420 && x > -1100 && y > 780 && y < 1100));
    for (const [k, m] of men.entries()) {
      const x = COLLEGE_GUARD[k]!;
      expect([m.e, m.n]).toEqual([x.e, x.n]);
      // Where a person stands: the drawn foot, or under a roof over him (the post's corrugated iron, once baked).
      const under = w.groundAt(m.e, m.n);
      expect(m.h - under, x.id).toBeLessThan(0.15);
      expect(m.h - under, x.id).toBeGreaterThan(-0.1);
      // Nothing solid in his feet (0.3 m round him): the grids hold the ground there as drawn.
      for (let a = 0; a < 8; a++) {
        const e = m.e + Math.sin((a * Math.PI) / 4) * 0.3;
        const n = m.n + Math.cos((a * Math.PI) / 4) * 0.3;
        if (!ownCell(w, e, n)) expect(offGround(w, e, n), x.id).toBeLessThan(0.5);
      }
      expect(s.tankSweep(m.e, m.n, 0.6), x.id).toBe(false);
      for (const r of roads) expect(toLine(m.e, m.n, r.l), `${x.id} on a road (${r.c})`).toBeGreaterThan(r.c === 'f' || r.c === 'x' ? 1.2 : 2.8);
      // Outside every solid piece's footprint.
      for (const [i, a] of asked.entries()) {
        if (!SOLID.has(a.kind)) continue;
        const q = ours[i]!;
        const [hx, hz] = half(a.kind, a.v);
        const lx = (m.e - q.e) * Math.cos(q.yaw) - (m.n - q.n) * Math.sin(q.yaw);
        const lz = -(m.e - q.e) * Math.sin(q.yaw) - (m.n - q.n) * Math.cos(q.yaw);
        const inRing = a.kind === 'gunpit' && Math.hypot(lx, lz) < GUNPIT.r - 0.4;
        const inPost = a.kind === 'sandbags' && Math.abs(lx) < 1.0 && Math.abs(lz) < 0.7;
        if (inRing || inPost) continue;
        expect(Math.abs(lx) < hx - 0.2 && Math.abs(lz) < hz - 0.2, `${x.id} inside the ${a.kind}`).toBe(false);
      }
    }
  }, 300_000);

  it('hold glasses or a clipboard, and answer a gull only by pointing or saluting', () => {
    for (const [k, m] of men.entries()) {
      const x = COLLEGE_GUARD[k]!;
      expect(m.prop, x.id).toBe(x.prop);
      expect(m.act, x.id).toBe(x.prop === 'glasses' ? ACTS.watch : ACTS.hold);
      const kind = kindOf({ look: m.look, child: m.child, act: m.act, prop: m.prop });
      expect(['lookout', 'checker'], x.id).toContain(kind);
      for (const [answer] of NATURES[kind]!) expect(['point', 'salute'], `${x.id}: ${answer}`).toContain(answer);
    }
  });
});
