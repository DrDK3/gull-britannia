/**
 * Round "garrison", first step: the files' own people stand on what is drawn under them (owner, 10 Dec 2026: "People
 * are walking in mid-air at times"). Every guard, sailor, marcher and civilian of every file and of free flight, over
 * two minutes of play on the real town, is held within 0.3 m of what is under his feet (World.supportUnder: the grid as
 * drawn, the files' solids, the decks, the posts; not the water, since File 3's men in the Boat Float stand on the mud
 * at low water). Under a roof (what is drawn is a storey over his head) he is held to the cell's lower level, and
 * indoors (nothing drawn below the roof: Mrs Pascoe at her oven) he is not measured. The few the files put on purpose
 * on something they draw themselves are named in ABOARD, each with where. reports/agents/people.md, "Feet", had the
 * table of who floated before.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import { OPERATION_IDS, createMission } from '../../src/gull/game/operations';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { realTown } from './realtown';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER };

/** Men a file stands on something it draws itself and does not make solid to the town's grid: not measured. */
const ABOARD: Record<string, Record<string, string>> = {
  m3: { sorokin: 'on a stack of ammunition boxes on St Saviour’s tower (held below)' },
  m5: { kulik: 'on the tower ladder of the boat, the net ready' },
  m6: {
    sorokin: 'on S-197’s bridge at the searchlight (the file draws her, afloat)',
    chaikin: 'on S-197’s bridge',
    crew0: 'below in S-197 until the set piece',
    crew1: 'below in S-197',
    crew2: 'below in S-197',
    crew3: 'below in S-197',
    orderly: 'on the Commandant’s terrace, which the file draws (PAV_FLOOR)',
    grushkov: 'in the Commandant’s wing',
    voronova: 'in the Commandant’s wing',
  },
};

/** What is under a man's feet at p (m ODN), or NaN where that cannot be told (indoors). */
function under(w: World, p: V3): number {
  const s = w.supportUnder(v3(p.e, p.n, p.h + 0.3), 0, 0.3);
  if (!s.water) return s.h;
  const foot = w.footAt(p.e, p.n);
  if (foot <= p.h + 1.8) return foot;
  // A roof over him: the street under its eave, if the cell has it.
  const low = w.lowerAt(p.e, p.n);
  return low <= p.h + 1.8 ? low : NaN;
}

describe('the files’ people stand on the drawn town', () => {
  it.each([...OPERATION_IDS])('%s: every man within 0.3 m of what is under him through two minutes', (id) => {
    const w = realTown(WATER[id]);
    const m = createMission(id, w, 7);
    m.start();
    const aboard = ABOARD[id] ?? {};
    let worst = 0;
    let where = '';
    let checked = 0;
    const look = (who: string, p: V3, anim?: string) => {
      if (anim === 'sit' || who in aboard) return;
      // Inside a vessel's rooms (File 4's boat): on her floor, which the file draws.
      if (w.roomAt(p.e, p.n, p.h + 1)) return;
      // (File 7's people are all aboard the cruiser, in the Range's 2 m cells: her decks are the plan's solids, which
      // supportUnder reads whatever the cell's size.)
      // (And File 9's are the skipper on the Dorothy May and Pte Kulik, on a lighter and then in his dinghy.)
      if (w.cellSizeAt(p.e, p.n) > 0.5 && id !== 'm7' && id !== 'm9' && id !== 'q1') return; // handoff: (qualify) the exercise's are aboard her too
      const ground = under(w, p);
      if (!Number.isFinite(ground)) return;
      checked++;
      const off = Math.abs(p.h - ground);
      if (off > worst) {
        worst = off;
        where = `${who} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)}, ${p.h.toFixed(2)}) over ${ground.toFixed(2)} at ${m.elapsed.toFixed(1)} s`;
      }
    };
    for (let i = 0; i < 60 * 120; i++) {
      m.step(1 / 60, NO_CONTROLS);
      if (i % 30 !== 29) continue;
      for (const g of m.guards) look(g.id, g.pos);
      for (const n of m.npcs) look(n.id, n.pos, n.anim);
      for (const mm of m.marchers) look(mm.id, mm.pos);
    }
    console.log(`${id}: ${checked} looks, worst ${worst.toFixed(2)} m (${where})`);
    // Free flight has no people of its own (the street's are the movers', held by peopleTown.test.ts).
    if (id !== 'free') expect(checked).toBeGreaterThan(100);
    expect(worst, where).toBeLessThan(0.3);
  });

  it('m3: Sgt Sorokin stands on his ammunition boxes, and they on the tower’s roof as drawn', () => {
    const w = realTown(M3_WATER);
    const m = createMission('m3', w, 7);
    const so = m.guards.find((g) => g.id === 'sorokin')!;
    const barrels = m.props.find((p) => p.id === 'sorokin_barrel')!;
    expect(Math.abs(barrels.pos.h - w.footAt(barrels.pos.e, barrels.pos.n))).toBeLessThan(0.05);
    m.start();
    for (let i = 0; i < 120; i++) m.step(1 / 60, NO_CONTROLS);
    expect(Math.abs(so.pos.h - (barrels.pos.h + 1.8))).toBeLessThan(0.05);
  });
});
