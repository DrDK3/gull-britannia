/** The hedgebanks as drawn (agent fields): the plan's lengths, joined, on the ground, with their gateways. */
import { describe, expect, it } from 'vitest';
import { EASE_M, FIELD_MASK, FORMS, GATE_GAP_M, GATE_REACH_M, TROUGH_M, hedgeAt, hedgeLines, hedgeSkin, lineAt, markFields, Mesh, piecesOf, STUFF, waysOf, type HedgeLine, type HedgeRules } from '../../src/render/green/hedgebank';
import { HEDGE_FOOT_M, nearLine, type HedgeSegment } from '../../src/render/green/placeGreen';
import { NEAR } from '../../src/render/green/hedgeField';
import { toBank } from '../../src/gull/game/banks';
import { BANKS, HERDS } from '../../src/gull/game/wildlifeHerds';
import { realTownData } from '../fabric/realData';
import { realGreen } from '../gull/realGreen';

/** A valley side falling to the south with a hollow across it. */
const ground = (e: number, n: number) => 40 + 0.4 * n - 1.5 * Math.exp(-((e - 25) ** 2) / 40);
/** A flight of steps, a meeting of three at (40, 30), an arm north from it. */
const STAIR: HedgeSegment[] = [[0, 0, 10, 0], [10, 0, 10, 10], [10, 10, 20, 10], [20, 10, 20, 20], [20, 20, 30, 20], [30, 20, 40, 30], [40, 30, 50, 30], [40, 30, 40, 40]];
const rules: HedgeRules = { groundAt: ground };

const skin = (l: HedgeLine, form: Parameters<typeof hedgeSkin>[2], r = rules) => {
  const m = new Mesh();
  hedgeSkin(m, l, form, r);
  return m;
};
const at = (m: Mesh, v: number) => [m.pos[v * 3]!, m.pos[v * 3 + 1]!, m.pos[v * 3 + 2]!] as const;
const flat = (m: Mesh) => m.card.length / 4;

describe('hedgebanks as drawn', () => {
  it('eases a flight of steps into a line, and moves no end further than it may', () => {
    const lines = hedgeLines(STAIR, rules);
    expect(lines.length).toBe(STAIR.length);
    for (const l of lines) {
      expect(Math.hypot(l.p0[0] - l.seg[0], l.p0[1] - l.seg[1])).toBeLessThanOrEqual(EASE_M.open + 1e-9);
    }
    // The turn at each of the steps' corners: a right angle in the plan, under 30 degrees as drawn.
    for (const [a, b] of [[1, 2], [2, 3], [3, 4]] as const) {
      const u = lineAt(lines[a]!, 0.5);
      const v = lineAt(lines[b]!, 0.5);
      expect(u.de * v.de + u.dn * v.dn).toBeGreaterThan(Math.cos(Math.PI / 6));
    }
    const herd = hedgeLines(STAIR, { ...rules, herd: () => true });
    for (const l of herd) expect(Math.hypot(l.p0[0] - l.seg[0], l.p0[1] - l.seg[1])).toBeLessThanOrEqual(EASE_M.herd + 1e-9);
  });

  it('meets where lengths meet: the same points in both, near and far, whichever way each is drawn', () => {
    // The second length drawn from its far end, as the plan's often are.
    const segs: HedgeSegment[] = [[0, 0, 10, 0], [20, 10, 10, 0], [20, 10, 30, 10]];
    const lines = hedgeLines(segs, rules);
    for (const form of [FORMS.far, FORMS.near, FORMS.nearLow]) {
      const [a, b] = [skin(lines[0]!, form), skin(lines[1]!, form)];
      // Every point in the plane across the meeting.
      const l = lines[0]!;
      const plane = (m: Mesh) => {
        const out: (readonly [number, number, number])[] = [];
        for (let v = 0; v < flat(m); v++) {
          const q = at(m, v);
          const d = (q[0] - l.p1[0]) * l.t1[0] + (-q[2] - l.p1[1]) * l.t1[1];
          if (m.card[v * 4 + 2] === 0 && m.stuff[v]! < STUFF.plain && Math.abs(d) < 1e-6 && Math.hypot(q[0] - l.p1[0], -q[2] - l.p1[1]) < 2) out.push(q);
        }
        return out;
      };
      const [pa, pb] = [plane(a), plane(b)];
      expect(pa.length).toBeGreaterThanOrEqual(form.leaf + form.bank * 2);
      for (const p of pa) expect(Math.min(...pb.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))).toBeLessThan(1e-6);
    }
  });

  it('lies on the ground: its feet under the turf and its top over it, all along, on a side slope', () => {
    const lines = hedgeLines(STAIR, rules);
    for (const l of lines) {
      const m = skin(l, FORMS.near);
      let lowest = Infinity;
      let highest = -Infinity;
      for (let v = 0; v < flat(m); v++) {
        const [x, y, z] = at(m, v);
        const over = y - ground(x, -z);
        lowest = Math.min(lowest, over);
        highest = Math.max(highest, over);
      }
      expect(lowest).toBeGreaterThan(-1.2);
      expect(lowest).toBeLessThan(-0.1);
      expect(highest).toBeLessThan(5.2);
    }
  });

  it('has every face of its skin wound to be seen from outside', () => {
    const way = { e: 5, n: 6, de: 1, dn: 0, half: 2 };
    const long: HedgeSegment[] = [[-10, 0, 0, 0], [0, 0, 10, 0], [10, 0, 20, 0]];
    const lines = hedgeLines(long, { groundAt: () => 0, ways: [way] });
    expect(lines.map((l) => l.gate)).toEqual([false, true, false]);
    for (const l of lines) {
      for (const form of [FORMS.far, FORMS.near]) {
        const m = skin(l, form, { groundAt: () => 0 });
        let wrong = 0;
        for (let i = 0; i < m.index.length; i += 3) {
          const [a, b, c] = [m.index[i]!, m.index[i + 1]!, m.index[i + 2]!];
          if (m.card[a * 4 + 2]) continue;
          const [p, q, r] = [at(m, a), at(m, b), at(m, c)];
          const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
          const w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
          const nx = u[1]! * w[2]! - u[2]! * w[1]!;
          const ny = u[2]! * w[0]! - u[0]! * w[2]!;
          const nz = u[0]! * w[1]! - u[1]! * w[0]!;
          if (nx * m.nor[a * 3]! + ny * m.nor[a * 3 + 1]! + nz * m.nor[a * 3 + 2]! < -1e-6) wrong++;
        }
        // A lump may turn a corner of the near skin, and the last inch of an end dying away; nothing else is inside out.
        expect(wrong).toBeLessThanOrEqual(Math.max(2, m.index.length / 3 / 100));
      }
    }
  });

  it('is grown, not clipped: from a laid hedge to one grown out, and no two lengths the same', () => {
    const tops: number[] = [];
    for (let e = -1300; e < 1000; e += 37) for (let n = -800; n < 1800; n += 41) tops.push(hedgeAt(e, n).top);
    expect(Math.min(...tops)).toBeLessThan(1.35);
    expect(Math.max(...tops)).toBeGreaterThan(2.8);
    expect(tops.filter((t) => t < 1.2 || t > 3)).toEqual([]);
  });

  it('paints rank grass and mud only outside the towns', () => {
    const box = { e0: -20, n0: -20, cell: 4, nx: 20, ny: 20 };
    const mask = new Uint8Array(20 * 20 * 4);
    for (let j = 0; j < 20; j++) for (let i = 0; i < 6; i++) mask[(j * 20 + i) * 4 + 2] = 255;
    const lines = hedgeLines([[0, 0, 10, 0], [10, 0, 20, 0], [20, 0, 30, 0]], { groundAt: () => 0, ways: [{ e: 15, n: 6, de: 1, dn: 0, half: 2 }] });
    markFields(mask, box, lines);
    const G = (e: number, n: number) => mask[(Math.floor((n + 20) / 4) * 20 + Math.floor((e + 20) / 4)) * 4 + 1]!;
    expect(G(15, 2)).toBeGreaterThan(FIELD_MASK.gateway / 2);
    expect(G(30, 1)).toBeGreaterThan(FIELD_MASK.foot / 2);
    expect(G(15, 20)).toBe(0);
    for (let j = 0; j < 20; j++) for (let i = 0; i < 6; i++) expect(mask[(j * 20 + i) * 4 + 1]).toBe(0);
  });
});

describe('the hedges of the real town', () => {
  const green = realGreen();
  const t = realTownData();
  const { lines } = green.field;

  it('draws every length of the plan and no other', () => {
    expect(lines.map((l) => l.seg)).toEqual(green.hedges.map((h) => h));
  });

  it('has a gateway only where a road, a lane or a track passes, 3.3 m of it open and one length in twenty at most', () => {
    const gates = lines.filter((l) => l.gate);
    const ways = waysOf(t.net.profiles);
    expect(gates.length).toBeGreaterThan(20);
    expect(gates.length).toBeLessThan(lines.length / 20);
    for (const l of gates) {
      const m = lineAt(l, 0.5);
      const d = Math.min(...ways.map((w) => Math.hypot(w.e - m.e, w.n - m.n) - w.half));
      expect(d, `${m.e}, ${m.n}`).toBeLessThanOrEqual(GATE_REACH_M.most);
      const [a, b] = piecesOf(l);
      const [p, q] = [lineAt(l, a!.to / l.len), lineAt(l, b!.from / l.len)];
      expect(Math.hypot(p.e - q.e, p.n - q.n)).toBeGreaterThan(GATE_GAP_M);
    }
  });

  it('is on no road where the plan was on none, and far from none of the plan', () => {
    const on = (e: number, n: number) => t.net.surfaceAt(e, n) !== undefined;
    const bad = lines.filter((l) => [0.1, 0.3, 0.5, 0.7, 0.9].some((f) => { const p = lineAt(l, f); return on(p.e, p.n); }));
    const plan = lines.filter((l) => [0.1, 0.3, 0.5, 0.7, 0.9].some((f) => on(l.seg[0] + (l.seg[2] - l.seg[0]) * f, l.seg[1] + (l.seg[3] - l.seg[1]) * f)));
    expect(bad.length).toBeLessThanOrEqual(plan.length);
    for (const l of lines) for (const f of [0, 0.5, 1]) {
      const p = lineAt(l, f);
      expect(nearLine([[l.seg[0], l.seg[1]], [l.seg[2], l.seg[3]]], p.e, p.n)).toBeLessThan(EASE_M.open + 0.8);
    }
  });

  it('keeps the banks beside the herds where the beasts know them', () => {
    const mine = new Set(BANKS.map((b) => b.join()));
    const beside = lines.filter((l) => mine.has(l.seg.join()));
    expect(beside.length).toBeGreaterThan(BANKS.length * 0.8);
    // No beast stands with its middle within its own half breadth of a bank as drawn.
    for (const h of HERDS) for (const l of beside) {
      if (toBank(l.seg, h.e, h.n) > 8) continue;
      for (let f = 0; f <= 1; f += 0.1) {
        const p = lineAt(l, f);
        expect(Math.hypot(p.e - h.e, p.n - h.n), h.species).toBeGreaterThan(HEDGE_FOOT_M + (h.species === 'sheep' ? 0.3 : 0.45));
      }
    }
  });

  it('gives a herd its water at a bank, where no beast walks', () => {
    const at = lines.filter((l) => l.trough);
    expect(at.length).toBeGreaterThanOrEqual(3);
    expect(at.length).toBeLessThanOrEqual(10);
    for (const l of at) {
      const c = lineAt(l, 0.5);
      expect(Math.min(...HERDS.map((h) => Math.hypot(h.e - c.e, h.n - c.n)))).toBeLessThan(TROUGH_M.beast);
      // The far edge of it: a beast's middle keeps its nose's length and the bank's foot from the plan's line.
      const o = (1.3 + TROUGH_M.wide) * l.trough!;
      expect(toBank(l.seg, c.e + c.dn * o, c.n - c.de * o)).toBeLessThan(1.3 + 1 + 0.6);
      expect(t.net.surfaceAt(c.e + c.dn * o, c.n - c.de * o)).toBeUndefined();
    }
  });

  it('costs less far off than the plain prisms did, and near to no more than its cap', () => {
    // 1,469 prisms of 76 triangles were drawn whole in every view: 111,644.
    expect(green.field.triangles).toBeLessThan(111_644);
    const each = lines.map((l) => skin(l, FORMS.near, { groundAt: t.groundAt }).index.length / 3);
    // The whole of what is within reach is drawn near to: the cap holds fifteen of the heaviest.
    expect(Math.max(...each)).toBeLessThan(NEAR.high.triangles / 15);
  });
});
