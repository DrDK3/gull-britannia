/**
 * (O-129) The bold pilot: it dives at File 1's table eight times in about seven minutes, with breaks between, as the
 * owner's did ("spotted one to three times and never passed the first alert level"). Player's inputs only (pilot.ts).
 * A dive is at the dispatch from 16 m over the quay, pulled out about a gull's height over the table, and away over the
 * roofs; the break is a wide circle behind the town, out of everybody's sight. The beak stays shut.
 */
import { Mode } from '../../src/gull/game/gull';
import { M1 } from '../../src/gull/game/m1';
import { v3, type World } from '../../src/gull/game/world';
import { alongTheQuay, begin, type Flight } from './m1pilot';

export interface BoldRow {
  seed: number;
  /** For each dive: seconds from start, spotted so far, the ladder's level and its heat after the break. */
  dives: { t: number; seen: number; questions: number; level: number; heat: number }[];
  spotted: number;
  questions: number;
  peak: number;
  incidents: number;
  minutes: number;
  /** The file ended under it (the courier sent for). */
  over: boolean;
}

/** One dive at the table along the quay from the north, over it at `over` metres without stopping, and away. */
export function dive(f: Flight, over = 2.5): void {
  const { p, m } = f;
  const g = p.g;
  const T = m.dispatch.home.pos;
  p.cruiseTo(v3(T.e + 7, T.n + 40, T.h + 18), 9, 60, 24);
  // Down at it on folded wings, the view on the table; past it, up and away along the quay.
  for (let i = 0; i < 9 * 60 && m.running; i++) {
    const flat = Math.hypot(T.e - g.pos.e, T.n - g.pos.n);
    if (flat < 3.5) break;
    p.lookAt(v3(T.e, T.n, T.h + over));
    p.step(g.mode === Mode.Air ? { forward: true } : { flap: i % 20 < 10 });
  }
  p.climbOut(alongTheQuay(m), T.h + 18, 7);
}

export function boldRun(world: World, seed: number, dives = 8, every = 52, over = 2.5): BoldRow {
  const f = begin(world, seed);
  const { p, m } = f;
  const row: BoldRow = { seed, dives: [], spotted: 0, questions: 0, peak: 0, incidents: 0, minutes: 0, over: false };
  p.takeOff();
  p.cruiseTo(v3(-365, 110, 32), 20, 60, 32);
  for (let k = 0; k < dives && m.running; k++) {
    const t0 = m.elapsed;
    dive(f, over);
    p.cruiseTo(v3(M1.table.e - 50, M1.table.n + 55, 32), 18, 30, 32);
    p.circle(Math.max(0, every - (m.elapsed - t0)), 30, () => !m.running);
    row.dives.push({ t: Math.round(t0), seen: m.stats.spotted, questions: m.stats.questions, level: m.alert.level, heat: Math.round(m.alert.heat) });
  }
  row.spotted = m.stats.spotted;
  row.questions = m.stats.questions;
  row.peak = m.alert.peak;
  row.incidents = m.alert.incidents;
  row.minutes = m.elapsed / 60;
  row.over = !m.running || m.alert.toppedOut;
  return row;
}

export const boldLine = (r: BoldRow) => `seed ${r.seed}: spotted ${r.spotted}, questions ${r.questions}, peak ${r.peak}, incidents ${r.incidents}, ${r.minutes.toFixed(1)} min${r.over ? ', over' : ''}: ${r.dives.map((d) => `${d.t}s ${d.seen}/${d.questions} L${d.level}`).join(' | ')}`;
