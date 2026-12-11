/**
 * The moored fleet of 1967 (agent afloat2; T-9, O-9): a mixed fleet, seen as mixed from the air; the garrison afloat;
 * a share of the harbour's moorings swinging, each one's circle clear all round. Pure over the real data (public/geo).
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { data1967, features1967, moorings1967 } from '../../src/gull/view/era1967';
import { FLEET_67, MAST_CEILING_ODN, NEIGHBOUR_M, planFleet, zoneOf, type Family } from '../../src/gull/game/fleet67';
import { VARIANTS_1967 } from '../../src/render/afloat/fleet1967';
import { mooringTrot } from '../../src/sim/env/trots';
import { riverData } from './riverData';

const R = riverData();
const fleet = () => data1967(R.data).features!.moorings;
const harbour = (a: string) => a === 'Mooring area (DHNA)' || a === 'Kingswear Trots';
/** The highest the water stands in the game (m ODN): a big spring tide's high water at Dartmouth, with a margin. */
const HIGHEST_WATER = 3;

describe('the moored fleet of 1967', () => {
  it('is the same every time it is planned (deterministic, the same on both presets)', () => {
    const f = features1967(R.features);
    expect(JSON.stringify(moorings1967(f, R.geo))).toEqual(JSON.stringify(moorings1967(f, R.geo)));
    expect(JSON.stringify(planFleet(f.moorings))).toEqual(JSON.stringify(planFleet(f.moorings)));
  });

  it('draws every type, in the plan’s order', () => {
    expect(VARIANTS_1967.map((v) => v.id)).toEqual(FLEET_67.map((t) => t.id));
    const used = new Set(fleet().map((m) => m.v));
    // Every type of the river's own lies somewhere (the garrison's two by name).
    expect(used.size).toBe(FLEET_67.length);
  });

  it('puts no two neighbours alike', () => {
    const ms = fleet();
    const alike: string[] = [];
    ms.forEach((a, i) => {
      for (let j = 0; j < i; j++) {
        const b = ms[j]!;
        if (a.v === b.v && Math.hypot(a.e - b.e, a.n - b.n) < NEIGHBOUR_M) alike.push(`${FLEET_67[a.v!]!.id} at ${a.e},${a.n} and ${b.e},${b.n}`);
      }
    });
    expect(alike).toEqual([]);
  });

  it('weights the mix by place: working boats and launches towards the town, yachts off Kingswear and above', () => {
    const share = (zone: string, fam: Family) => {
      const in_ = fleet().filter((m) => zoneOf(m) === zone);
      return in_.filter((m) => FLEET_67[m.v!]!.family === fam).length / in_.length;
    };
    const town = share('town', 'yacht');
    const mid = share('mid', 'yacht');
    const kw = share('kingswear', 'yacht');
    const up = share('upper', 'yacht');
    console.log(`yachts: town ${(town * 100).toFixed(0)}%, mid-river ${(mid * 100).toFixed(0)}%, off Kingswear ${(kw * 100).toFixed(0)}%, above the Higher Ferry ${(up * 100).toFixed(0)}%`);
    expect(town).toBeLessThan(0.5);
    expect(mid).toBeLessThan(0.6);
    expect(kw).toBeGreaterThan(0.5);
    expect(up).toBeGreaterThan(0.5);
  });

  it('is mostly dark and wooden from the air: few white hulls, lengths from a dinghy to a ketch', () => {
    const ms = fleet();
    const pale = ms.filter((m) => VARIANTS_1967[m.v!]!.tone >= 0.85).length / ms.length;
    console.log(`${ms.length} boats; ${(pale * 100).toFixed(0)}% pale; lengths ${Math.min(...ms.map((m) => m.l))} to ${Math.max(...ms.map((m) => m.l))} m`);
    expect(pale).toBeLessThan(0.3);
    expect(Math.min(...ms.map((m) => m.l))).toBeLessThan(4.5);
    expect(Math.max(...ms.map((m) => m.l))).toBeGreaterThan(12.5);
  });

  it('leaves gaps in the rows and rafts a few in pairs', () => {
    const f = features1967(R.features);
    const ms = fleet();
    const rafted = ms.filter((m) => m.rf);
    expect(rafted.length).toBeGreaterThanOrEqual(4);
    // Each rafted boat lies beside a trot boat on the same heading, not on a buoy of her own.
    for (const r of rafted) expect(ms.some((m) => !m.rf && mooringTrot(m) !== undefined && Math.hypot(m.e - r.e, m.n - r.n) < 6), `${r.e},${r.n}`).toBe(true);
    expect(ms.filter((m) => !m.rf && harbour(m.a)).length).toBeLessThan(f.moorings.filter((m) => harbour(m.a)).length);
  });

  it('has the garrison afloat: its harbour launch and a requisitioned yacht among the fleet', () => {
    const ids = fleet().map((m) => FLEET_67[m.v!]!.id);
    expect(ids.filter((x) => x === 'garrison-launch').length).toBe(1);
    expect(ids.filter((x) => x === 'requisitioned').length).toBe(1);
  });

  it('keeps every masthead below the ceiling the aircraft are held over, at the highest water', () => {
    const top = VARIANTS_1967.map((v) => {
      const b = new THREE.Box3().setFromObject(v.make());
      return b.max.y;
    });
    let tallest = { h: 0, where: '' };
    for (const m of fleet()) {
      const h = (top[m.v!]! * m.l) / 10 + HIGHEST_WATER;
      if (h > tallest.h) tallest = { h, where: `${FLEET_67[m.v!]!.id} ${m.l} m at (${m.e}, ${m.n})` };
    }
    console.log(`tallest masthead: ${tallest.h.toFixed(1)} m ODN, ${tallest.where}`);
    expect(tallest.h).toBeLessThan(MAST_CEILING_ODN);
  });

  it('swings a share of the harbour’s fleet on single buoys, off the Embankment, the Lower Ferry and Kingswear', () => {
    const ms = fleet();
    const sw = ms.filter((m) => m.sw && harbour(m.a));
    const byArea = new Map<string, number>();
    for (const m of sw) byArea.set(m.a, (byArea.get(m.a) ?? 0) + 1);
    console.log(`swinging in the harbour: ${sw.length} of ${ms.filter((m) => harbour(m.a)).length}`, [...byArea]);
    expect(sw.length).toBeGreaterThanOrEqual(30);
    expect(byArea.get('Mooring area (DHNA)') ?? 0).toBeGreaterThanOrEqual(4);
    expect(byArea.get('Kingswear Trots') ?? 0).toBeGreaterThanOrEqual(20);
    // Small craft, launches and the smaller yachts swing; the big boats stay on the trots.
    for (const m of sw) expect(m.l, FLEET_67[m.v!]!.id).toBeLessThanOrEqual(12);
  });
});
