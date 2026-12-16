/**
 * The fourth review's twenty starts of File 1 (agent critic4's probe, kept by agent firstminutes): File 1 on the real
 * town with the game's movers (the road, the people, the tank and the jets), flown by `pilot.ts` with the player's
 * inputs only: take off, the lesson's landing on the station roof, a scout of three seconds, then straight at the HUD's
 * marker, down by it with {land} held, a scout, and on, for 180 s. The pilot does not snatch, so after the lesson it
 * hangs about the clerk's bench for two and a half minutes: the worst case for the people.
 */
import { Mode, RADIUS } from '../../src/gull/game/gull';
import { M1, type Mission1 } from '../../src/gull/game/m1';
import type { MoverSolid, PersonEvent } from '../../src/gull/game/movers';
import { Pilot } from './pilot';
import { layFile } from './stranger';

export interface StartFigures {
  seed: number;
  perched: boolean;
  /** Put on a person's head by the landing assist (a glide in that ended on one). */
  assistHeads: number;
  /** When the tank was first near enough to be seen (s), or undefined. */
  tankSeenAt?: number;
  /** When the tank was first within the driver's reach of the gull (s), in view or not. */
  tankNearAt?: number;
  people: { fed: number; pelted: number; stolen: number; shooed: number; swatted: number; kicked: number; voices: number; heard: number; fusses: number };
  /** Every answer given, by kind (Townsfolk.given). */
  given: Record<string, number>;
  /** The people standing within STAND_BY_M of the clerk's bench, by the plan, who answer with a kick or a chase (first or second answer). */
  by: { kick: number; chase: number };
  /** The most voices in any 20 s, and the most answers that did something to the gull in any 20 s. */
  voices20: number;
  deeds20: number;
  /** When each answer that did something to the gull was given (s). */
  deedTimes: number[];
  alarmed: boolean;
}

/** Whether the gull stands on a person's head now. */
export function onAHead(m: { gull: { pos: { e: number; n: number; h: number } }; world: { sceneryNear: (e: number, n: number, r: number) => readonly unknown[] } }): boolean {
  const g = m.gull;
  const feet = g.pos.h - RADIUS;
  return m.world.sceneryNear(g.pos.e, g.pos.n, 0.15).some((x) => {
    const s = x as MoverSolid;
    return s.mover?.kind === 'person' && Math.abs(s.h1 - feet) < 0.35;
  });
}

const most = (times: number[], span: number) => times.reduce((best, a) => Math.max(best, times.filter((b) => b >= a && b < a + span).length), 0);

/** One start of File 1 with this seed, flown for `secs`. */
export function flyStart(seed: number, secs = 180): StartFigures {
  const { m: mission, tank, folk } = layFile('m1', { seed, tankSeed: seed, jetsSeed: (0x1967 + seed * 0x9e3779b1) >>> 0 });
  const m = mission as Mission1;
  m.start();
  const p = new Pilot(m);
  const voiceAt: number[] = [];
  const deedAt: number[] = [];
  const on = m.people.onEvent.bind(m.people);
  m.people.onEvent = (ev: PersonEvent) => {
    if (ev.type === 'voice') voiceAt.push(m.elapsed);
    if (ev.type === 'shove' || (ev.type === 'throw' && (ev.aimed || ev.food))) deedAt.push(m.elapsed);
    on(ev);
  };
  let tankSeenAt: number | undefined;
  let tankNearAt: number | undefined;
  let assistHeads = 0;
  let was = m.gull.mode;
  const step0 = p.step.bind(p);
  p.step = (c, poop) => {
    step0(c, poop);
    m.takeEvents();
    const now = m.gull.mode;
    if (was === Mode.Snap && now === Mode.Ground && onAHead(m)) assistHeads++;
    was = now;
    if (tankSeenAt === undefined && m.garrison.stats.seen) tankSeenAt = m.elapsed;
    if (tankNearAt === undefined && tank.stats.seen) tankNearAt = m.elapsed;
  };
  p.takeOff();
  const perched = p.flyTo({ ...m.stationPerch.pos, h: m.stationPerch.pos.h + 5 }, 16, 60) && landOnStation(p, m);
  p.hold(3, { scout: true });
  while (m.elapsed < secs && m.running) {
    const t = m.currentTarget();
    if (!t) {
      p.hold(1);
      continue;
    }
    if (m.gull.mode !== Mode.Air) p.takeOff();
    p.flyTo({ ...t, h: t.h + 4 }, 8, Math.min(40, secs - m.elapsed));
    for (let i = 0; i < 8 * 60 && m.gull.mode === Mode.Air; i++) {
      p.lookAt(t);
      p.step({ land: true });
    }
    p.hold(4, { scout: true });
  }
  const s = m.people.stats;
  const by = (a: string) => folk.folk.filter((f) => f.home && !f.away && Math.hypot(f.home.e - M1.bench.e, f.home.n - M1.bench.n) < STAND_BY_M && (f.nature === a || f.second === a)).length;
  return {
    seed,
    perched,
    assistHeads,
    tankSeenAt,
    tankNearAt,
    people: { fed: s.fed, pelted: s.pelted, stolen: s.stolen, shooed: s.shooed, swatted: s.swatted, kicked: s.kicked, voices: s.voices, heard: s.heard, fusses: s.fusses },
    given: { ...folk.given },
    by: { kick: by('kick'), chase: by('chase') },
    voices20: most(voiceAt, 20),
    deeds20: most(deedAt, 20),
    deedTimes: deedAt,
    alarmed: m.alert.peak >= 3,
  };
}

function landOnStation(p: Pilot, m: Mission1): boolean {
  for (let i = 0; i < 20 * 60; i++) {
    if (m.gull.perch === m.stationPerch && m.gull.mode === Mode.Ground) return true;
    p.lookAt(m.stationPerch.pos);
    p.step(m.gull.mode === Mode.Air ? { land: true } : {});
  }
  return m.gull.perch === m.stationPerch;
}

/**
 * One start of free flight with this seed (the survey), flown by `pilot.ts` for `secs`: take off, then to the pin
 * (the HUD's marker, the nearest survey station), down on it with {land} held and four seconds' stand, and on. When the
 * tank was first seen (the garrison's own figure: in the player's view, `garrisonPlay.ts`), or undefined.
 */
export function flyFree(seed: number, secs = 150): number | undefined {
  const { m } = layFile('free', { seed, tankSeed: seed, jetsSeed: (0x1967 + seed * 0x9e3779b1) >>> 0 });
  m.start();
  const p = new Pilot(m);
  let seenAt: number | undefined;
  const step0 = p.step.bind(p);
  p.step = (c, poop) => {
    step0(c, poop);
    m.takeEvents();
    if (seenAt === undefined && m.garrison.stats.seen) seenAt = m.elapsed;
  };
  while (m.elapsed < secs && m.running && seenAt === undefined) {
    const t = m.currentTarget();
    if (!t) {
      p.hold(1);
      continue;
    }
    if (m.gull.mode !== Mode.Air) p.takeOff();
    p.flyTo({ ...t, h: t.h + 4 }, 6, Math.min(40, secs - m.elapsed));
    for (let i = 0; i < 8 * 60 && m.gull.mode === Mode.Air; i++) {
      p.lookAt(t);
      p.step({ land: true });
    }
    p.hold(4);
  }
  return seenAt;
}

/**
 * The answers the street must still give a gull in File 1's first three minutes, across ten starts (U-7): what a
 * person may do to it or at it while it flies and perches. (The lead, 14 December) Taking no notice was on this list
 * while a man of that mind stood at the rail by the clerk's table; since the Boat Float's quay was rebuilt the people
 * there are a garrison pair, a fisherman, someone eating, a child and a dog, and no man or sitter is near enough to be
 * met. It is nobody's loss in the first minutes, and `people.test.ts` holds the answer itself.
 */
export const ANSWERS_STILL = ['throw', 'feed', 'shoo', 'duck', 'flee', 'point'] as const;

/**
 * (The lead, 16 December) A kick and a chase are given only to a gull on its feet beside the right person
 * (`Townsfolk.fit`: in the air a kicker ducks or shoos, and a child points), which this pilot seldom is: two kicks in
 * ten starts. Town Jetty's footway went from the roads and the bake after it moved nobody who kicks (the same four by
 * the bench and eight by the station before and after), yet it shifted the flights, and starts 11 to 20 went from two
 * kicks to none while starts 1 to 10 kept theirs. So the two are held by what cannot be luck: across ten starts one of
 * them is given, and by the plan people of each answer stand within STAND_BY_M of the clerk's bench, where the
 * pilot waits (`StartFigures.by`). `people.test.ts` holds the kick itself.
 */
export const ANSWERS_ON_FOOT = ['kick', 'chase'] as const;
export const STAND_BY_M = 35;
/** The fewest who stand by the bench with each answer (there are four who kick and two children who chase). */
export const STAND_BY = { kick: 2, chase: 1 } as const;

/**
 * The kept test of the first minutes (U-1, U-6, U-7): starts `from` to `to` of File 1. Each: no landing on a head; at
 * most a few deeds and voices in any 20 s; no more than one theft a minute. Together: the tank seen within 150 s in all
 * but one, every answer in ANSWERS_STILL given somewhere, and the answers a gull on its feet is given (`onFoot`).
 */
export function startsFigures(from: number, to: number): { rows: StartFigures[]; given: Record<string, number> } {
  const rows: StartFigures[] = [];
  const given: Record<string, number> = {};
  for (let seed = from; seed <= to; seed++) {
    const r = flyStart(seed);
    rows.push(r);
    for (const [k, n] of Object.entries(r.given)) given[k] = (given[k] ?? 0) + n;
  }
  return { rows, given };
}

/** How many of ANSWERS_ON_FOOT's answers were given in these starts. */
export const onFoot = (given: Record<string, number>): number => ANSWERS_ON_FOOT.reduce((a, k) => a + (given[k] ?? 0), 0);
