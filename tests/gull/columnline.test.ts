/**
 * File 2's column and the road it marches on (lead, 9 December 2026). The South Embankment road is drawn as one
 * straight run from the Hauley Road corner to The Quay, bearing 2.5° east of north; the column marched due north, and
 * after the roads round narrowed the carriageway its left-hand file was on the pavement at the stand and its middle
 * file there at the north end. The column's line (`paradeE`) is now the crown of the road as drawn, and this holds it
 * there: every man on the carriageway over a whole beat, the sentries and the drawn-up ranks off it.
 */
import { describe, expect, it } from 'vitest';
import { M2, Mission2, PARADE_BEARING, RANKS, paradeE } from '../../src/gull/game/m2';
import { MarchState } from '../../src/gull/game/parade';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { realTownData } from '../fabric/realData';
import { m1World } from './m1world';

const DT = 1 / 60;

/** The road's crown as drawn (m east at n), and half its carriageway: the "South Embankment" profile the beat lies on. */
function road(): { e: (n: number) => number; half: number; pave: number; n0: number; n1: number } {
  const t = realTownData();
  const profiles = (t.net as unknown as { profiles: { name: string; e: Float64Array; n: Float64Array; w: number; pave: number }[] }).profiles;
  // (The road is drawn in several runs of that name: the one that lies along the beat.)
  const onBeat = (q: { e: Float64Array; n: Float64Array }) => [...q.n].filter((n, k) => n > 262 && n < 356 && q.e[k]! > -296 && q.e[k]! < -276).length;
  const p = profiles.filter((q) => q.name === 'South Embankment').sort((a, b) => onBeat(b) - onBeat(a))[0]!;
  const pts = [...p.n].map((n, k) => ({ n, e: p.e[k]! })).sort((a, b) => a.n - b.n);
  const e = (n: number) => {
    let k = 0;
    while (k < pts.length - 2 && pts[k + 1]!.n < n) k++;
    const a = pts[k]!;
    const b = pts[k + 1]!;
    return a.e + ((b.e - a.e) * (n - a.n)) / (b.n - a.n);
  };
  return { e, half: p.w, pave: p.pave, n0: pts[0]!.n, n1: pts[pts.length - 1]!.n };
}

describe('File 2: the column marches on the road as drawn', () => {
  const R = road();

  it('the column’s line is the crown of the South Embankment road', () => {
    expect(R.n0).toBeLessThan(262);
    expect(R.n1).toBeGreaterThan(M2.routeNorth);
    expect(R.half).toBeGreaterThanOrEqual(3);
    for (let n = 262; n <= 356; n += 2) expect(Math.abs(paradeE(n) - R.e(n)), `at ${n}`).toBeLessThan(0.1);
    // South of the corner the line runs due north (the road bends a little west there; the men do not follow it).
    expect(paradeE(250)).toBe(paradeE(M2.paradeLine.n0));
    expect(PARADE_BEARING).toBeGreaterThan(0.04);
    expect(PARADE_BEARING).toBeLessThan(0.05);
  });

  it('every man is on the carriageway for the whole beat, and faces along it', () => {
    const m = new Mission2(m1World(), 5).init();
    m.start();
    let worst = 0;
    let seenNorth = false;
    let seenSouth = false;
    // Two beats and their about turns: about 76 s each way at 1.3 m/s.
    for (let i = 0; i < 200 * 60; i++) {
      m.step(DT, { ...NO_CONTROLS }, false);
      if (i % 30) continue;
      for (const mm of m.marchers) {
        if (mm.state !== MarchState.March && mm.state !== MarchState.Halt) continue;
        if (mm.pos.n < 262) continue;
        worst = Math.max(worst, Math.abs(mm.pos.e - R.e(mm.pos.n)));
      }
      if (m.marchVelocity().n > 0) seenNorth = true;
      if (m.marchVelocity().n < 0) seenSouth = true;
      const lead = m.marchers[1]!;
      if (lead.state === MarchState.March && lead.pos.n > 270 && m.turnTimer <= 0) {
        const want = (m.dir > 0 ? 0 : Math.PI) + PARADE_BEARING;
        expect(Math.abs(Math.atan2(Math.sin(lead.heading - want), Math.cos(lead.heading - want)))).toBeLessThan(1e-6);
      }
    }
    expect(seenNorth && seenSouth).toBe(true);
    // A man is about 0.6 m across: the outer files' shoulders stay 0.9 m inside the kerbs.
    expect(worst).toBeLessThan(R.half - 1.2);
    expect(worst).toBeGreaterThan(1.4);
  });

  it('the sentries, the companies and the band stand off the carriageway', () => {
    for (const s of [M2.kulik, M2.osipov]) {
      const off = s.e - R.e(s.n);
      expect(off, `sentry at ${s.n}`).toBeGreaterThan(R.half + 0.3);
      expect(off, `sentry at ${s.n}`).toBeLessThan(R.half + R.pave);
    }
    for (const c of RANKS.companies) {
      for (let i = 0; i < c.men; i++) {
        const n = c.n0 + i * RANKS.interval;
        expect(RANKS.liningE(n) - R.e(n), `company man at ${n}`).toBeGreaterThan(R.half + 0.3);
      }
    }
    expect(R.e(RANKS.bandmaster.n) - RANKS.bandmaster.e).toBeGreaterThan(R.half + 0.3);
  });
});
