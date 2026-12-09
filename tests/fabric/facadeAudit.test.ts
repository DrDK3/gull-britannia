import { describe, it } from 'vitest';
import { audit, buildTown, gaps, type Layout, type Piece } from './facadeAudit';

/** The shader's window layout before this round (main at 2026-12-09): a 3 m grid centred on each wall piece. */
const legacy: Layout = (p: Piece) => {
  const B = 3;
  const len = p.len;
  const u0 = len < B ? (B - len) / 2 : -(len % B) / 2;
  const style = Math.floor(p.flag);
  const seed = Math.floor((p.flag % 1) * 100 + 0.5);
  const shopStyle = style === 6 || style >= 8;
  const st = style > 6.5 || style === 6 ? 1 : style;
  const gable = Math.floor((p.flags + 0.5) / 16) % 2 === 1;
  const hw = 0.165 + 0.035 * ((seed * 0.37) % 1);
  let r = [0.5 - hw, 0.5 + hw];
  if (st === 2) r = [0.4, 0.6];
  else if (st === 3) r = [0.47, 0.53];
  else if (st === 4) r = [0.3, 0.7];
  else if (st === 5) r = [0.06, 0.94];
  if (gable && st < 1.5) r = [0.39, 0.61];
  const out: ReturnType<Layout> = [];
  const lo = Math.min(p.u0, p.u1);
  const hi = Math.max(p.u0, p.u1);
  for (let bay = Math.floor(lo / B) - 1; bay * B < hi; bay++) {
    let a = (bay + r[0]!) * B;
    let b = (bay + r[1]!) * B;
    let clipped = false;
    if (gable && st < 1.5) {
      const m = u0 + len / 2;
      if (b <= m - B / 2 || a >= m + B / 2) continue;
      if (a < m - B / 2 || b > m + B / 2) clipped = true;
      a = Math.max(a, m - B / 2);
      b = Math.min(b, m + B / 2);
    }
    out.push({ a, b, clipped });
    if (shopStyle) out.push({ a: (bay + 0.03) * B, b: (bay + 0.97) * B, shop: true });
  }
  return out;
};

describe('facades audit (probe)', () => {
  it('counts', () => {
    const b = buildTown();
    const town = (p: Piece) => {
      const e = (p.p0[0] + p.p1[0]) / 2;
      const n = (p.p0[1] + p.p1[1]) / 2;
      return (e >= -720 && e <= -180 && n >= -40 && n <= 1000) || (e >= -60 && e <= 420 && n >= -220 && n <= 420);
    };
    console.log('all', JSON.stringify(audit(b, legacy).counts));
    const tw = audit(b, legacy, town);
    console.log('town', JSON.stringify(tw.counts));
    for (const k of Object.keys(tw.where)) console.log(k, JSON.stringify(tw.where[k]!.slice(0, 12)));
    const g = gaps(b, (j) => j.town);
    console.log('gaps town', g.edges, g.holed, g.foot, g.area, JSON.stringify(g.where.slice(0, 30)));
    const ga = gaps(b);
    console.log('gaps all', ga.edges, ga.holed, ga.foot, ga.area);
  }, 300000);
});
