/**
 * The clumsy player: a drop on a soldier every few seconds, for as long as the operation lasts. Placed as the unit
 * tests place things (the drop is spawned above his head, led for where he will be); the gull itself is far away, so
 * every incident is a hit and what follows from it. Used to measure "one incident, one rung" (incident.test.ts).
 */
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { dropStep } from '../../src/gull/game/flight/drop';
import type { Guard } from '../../src/gull/game/guard';
import type { Mission, Results } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';

const DT = 1 / 60;

export interface Clumsy {
  /** Seconds from the first drop until the ladder topped out, and until the review (undefined if never). */
  topAt?: number;
  alarmedAt?: number;
  endedAt?: number;
  /** Drops made, and hits that landed, by the time the ladder topped out (or the end). */
  drops: number;
  hitsToTop?: number;
  /** Separate incidents on the ladder by the time it topped out (or the end). */
  incidentsToTop: number;
  /** Ladder entries (every raise) by then. */
  raisesToTop: number;
  outcome?: Results['outcome'];
  /** How many times the HUD was told the ladder climbed ("ALERT: …" banners). */
  climbs: number;
  /** Mother's lines, in order. */
  radio: string[];
  results?: Results;
}

/** A drop of the operative's own onto a person's head from `up` metres, led for where he will be when it lands. */
export function bomb(m: Mission, on: { pos: V3 }, up = 12): void {
  const was = { ...on.pos };
  m.step(DT, NO_CONTROLS);
  const fall = up - 1.72;
  const t = (-1 + Math.sqrt(1 + 28 * fall)) / 14;
  const lead = t / DT;
  const at = v3(on.pos.e + (on.pos.e - was.e) * lead, on.pos.n + (on.pos.n - was.n) * lead, on.pos.h + up);
  let p = { ...at };
  let v = v3(0, 0, -1);
  for (let i = 0; i < 600 && p.h > on.pos.h + 1.72; i++) ({ p, v } = dropStep(m.world, p, v, DT, (i + 1) * DT));
  m.spawnPoop(v3(2 * at.e - p.e, 2 * at.n - p.n, at.h), v3(0, 0, -1));
}

/**
 * Bomb `targets` in turn, one drop every `every` seconds, for up to `limit` seconds or until the review. The gull is
 * stood at `park` (out of everybody's way) first.
 */
export function clumsy(m: Mission, targets: Guard[], park: V3, every = 2.5, limit = 240): Clumsy {
  m.gull.spawn(park, 0);
  const out: Clumsy = { drops: 0, incidentsToTop: 0, raisesToTop: 0, climbs: 0, radio: [] };
  const t0 = m.elapsed;
  let next = 0;
  let i = 0;
  const hits0 = m.stats.guardHits;
  const look = () => {
    for (const e of m.takeEvents()) {
      if (e.type === 'banner' && e.text.startsWith('ALERT:')) out.climbs++;
      if (e.type === 'radio') out.radio.push(`${e.speaker}: ${e.text}`);
      if (e.type === 'finished') {
        out.results = e.results;
        out.outcome = e.results.outcome;
        out.endedAt = m.elapsed - t0;
      }
    }
    if (out.alarmedAt === undefined && m.alert.level >= 3) out.alarmedAt = m.elapsed - t0;
    if (out.topAt === undefined && m.alert.toppedOut) {
      out.topAt = m.elapsed - t0;
      out.hitsToTop = m.stats.guardHits - hits0;
      out.incidentsToTop = m.alert.incidents;
      out.raisesToTop = m.alert.log.length;
    }
  };
  while (m.elapsed - t0 < limit && !out.results) {
    if (m.running && m.elapsed - t0 >= next) {
      bomb(m, targets[i++ % targets.length]!);
      out.drops++;
      next += every;
    } else m.step(DT, NO_CONTROLS);
    look();
  }
  if (out.topAt === undefined) {
    out.incidentsToTop = m.alert.incidents;
    out.raisesToTop = m.alert.log.length;
  }
  return out;
}
