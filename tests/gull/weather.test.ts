/**
 * Free flight's weather (game/weather.ts): one choice sets the gull's wind and the scene's day alike; the same seed
 * gives the same air; the gale is hard work upwind but can be flown, kited and landed in, and does not carry a
 * first-timer off the map; and the wind mark's gust cue tells the truth.
 */
import { describe, expect, it } from 'vitest';
import { KNOT } from '../../src/gull/game/flight/wind';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { conditionsFor, createMission } from '../../src/gull/game/operations';
import { WEATHERS, WEATHER_IDS, beaufortWord, gustAhead, gustPatches, readWind, windSide, type WeatherId } from '../../src/gull/game/weather';
import { v3 } from '../../src/gull/game/world';
import { KN, gridWorld, hold, lab, launch, openSky, setWind } from './flightlab';
import { Pilot } from './pilot';
import { realTown } from './realtown';

/**
 * Speed made good upwind (m/s), flapping hard with the view level, in a wind of `kn` knots from the south with gusts
 * `gust`, `h` metres over flat ground (the lab's open sky keeps that height whatever the gull does). Averaged over 20 s
 * after 8 s to settle.
 */
function madeGood(kn: number, gust: number, h: number): number {
  const l = lab(openSky(h));
  setWind(l.w, kn * KN, 180, gust, 3);
  launch(l, v3(0, 0, 0), Math.PI, 0, 12);
  hold(l, 8, { forward: true });
  const n0 = l.g.pos.n;
  hold(l, 20, { forward: true });
  return (n0 - l.g.pos.n) / 20;
}

/**
 * Upwind through a stretch 5 m up, ending 6 m short of a 14 m wall, or with no wall: speed made good (m/s). (From 42 m
 * short of it since December 2026: further out the lee's lulls and gusts cost a gull of real power as much as they give.)
 */
function throughLee(wall: boolean): number {
  const w = gridWorld(400, (_e, n) => (wall && n < -70 && n > -76 ? 14 : 0));
  setWind(w, WEATHERS.gale.windKn * KN, 180, WEATHERS.gale.gust, 3);
  const l = lab(w);
  launch(l, v3(0, 10, 5), Math.PI, 0, 14);
  hold(l, 60, { forward: true }, () => l.g.pos.n < -28);
  // (With its breath, as a player who saved it for the lee: since December 2026 a burst is what a gull has to give.)
  l.g.breath = 1;
  const n0 = l.g.pos.n;
  const t0 = l.t;
  hold(l, 60, { forward: true }, () => l.g.pos.n < -64);
  return (n0 - l.g.pos.n) / (l.t - t0);
}

const gale = (seed?: number) => {
  const m = new FreeFlight(realTown(), 'gale', seed).init();
  m.start();
  return m;
};
const UP = (WEATHERS.gale.windFromDeg * Math.PI) / 180;
const outside = (m: FreeFlight) => {
  const p = m.gull.pos;
  // How far outside the play area, whichever of its boxes is nearest (World.edgeRoom).
  return -m.world.edgeRoom(p.e, p.n);
};

describe('the weather choice', () => {
  it('sets the gull’s wind and the scene’s day alike', () => {
    for (const id of WEATHER_IDS) {
      const w = WEATHERS[id];
      const world = realTown();
      const m = createMission('free', world, undefined, id);
      const day = conditionsFor('free', id);
      expect(m.title.toLowerCase()).toContain(id);
      expect(day.windKn).toBe(w.windKn);
      expect(day.windFromDeg).toBe(w.windFromDeg);
      expect(day.sky).toBe(w.sky);
      expect(world.windSpec!.speed).toBeCloseTo(w.windKn * KNOT, 6);
      expect(world.windSpec!.fromDeg).toBe(w.windFromDeg);
      expect(world.windSpec!.gust).toBe(w.gust);
    }
    expect([WEATHERS.calm.windKn, WEATHERS.breeze.windKn, WEATHERS.gale.windKn]).toEqual([3, 14, 34]);
    // Gusts slight, marked and strong; a grey sky for the gale.
    expect(WEATHERS.calm.gust).toBeLessThan(WEATHERS.breeze.gust);
    expect(WEATHERS.breeze.gust).toBeLessThan(WEATHERS.gale.gust);
    expect(WEATHERS.gale.sky).toBe('overcast');
  });

  it('leaves the operations and plain free flight on their own day', () => {
    expect(conditionsFor('free').windKn).toBe(9);
    const world = realTown();
    createMission('free', world);
    expect(world.windSpec!.speed).toBeCloseTo(9 * KNOT, 6);
    expect(world.windEdge).toBe(0);
    createMission('free', world, undefined, 'gale');
    expect(world.windEdge).toBeGreaterThan(0);
    createMission('m1', world);
    expect(world.windEdge).toBe(0);
  });

  it('gives the same air for the same seed, and other air for another', () => {
    const sample = (seed: number) => {
      const m = gale(seed);
      const out: number[] = [];
      for (let i = 0; i < 600; i++) {
        m.world.tick(1 / 60);
        if (i % 60 === 0) for (const [e, n] of [[-200, 230], [-300, 100], [-100, 400]] as const) out.push(m.world.wind(e, n, 20).e, m.world.wind(e, n, 20).n);
      }
      return out;
    };
    expect(sample(3)).toEqual(sample(3));
    expect(sample(3)).not.toEqual(sample(4));
  });
});

describe('the gale upwind: hard work that rewards flying like a gull', () => {
  const gust = WEATHERS.gale.gust;
  // (Until December 2026 a wingbeat could always fly the gull to within 1 m/s of any headwind. Now it is the herring
  // gull's power: a burst while its breath lasts, then about 17 m/s through the air, docs/flight/herring-gull.md.)
  it('low down (under 8 m), flapping hard: about 1.5 to 3.5 m/s made good', () => {
    const low = [3, 5, 8].map((h) => madeGood(34, gust, h));
    expect(low[1]).toBeGreaterThan(1.5);
    expect(low[1]).toBeLessThan(3.5);
    const mean = low.reduce((a, b) => a + b) / low.length;
    expect(mean).toBeGreaterThan(1.5);
    expect(mean).toBeLessThan(3.5);
    // Lower is better: the air is slower near the water.
    expect(low[0]).toBeGreaterThan(low[1]!);
    expect(low[1]).toBeGreaterThan(low[2]!);
  });

  it('at height (30 m and above), flapping hard: blown back, a few metres a second', () => {
    for (const h of [30, 45, 60]) {
      const v = madeGood(34, gust, h);
      expect(v, `${h} m`).toBeLessThan(-1);
      expect(v, `${h} m`).toBeGreaterThan(-8);
    }
  });

  it('in the lee of a wall it is noticeably easier than in the open', () => {
    const open = throughLee(false);
    const lee = throughLee(true);
    // About half as fast again (6.0 against 4.1 m/s when this was written).
    expect(lee).toBeGreaterThan(open * 1.35);
  });

  it('a fresh breeze (17 knots, File 4) stays comfortable: 6 m/s or more upwind up to 30 m, and still headway above', () => {
    for (const h of [3, 8, 15, 30]) expect(madeGood(17, 0.15, h), `${h} m`).toBeGreaterThanOrEqual(6);
    for (const h of [45, 60]) expect(madeGood(17, 0.15, h), `${h} m`).toBeGreaterThanOrEqual(3.5);
  });

  it('Breeze and Calm: 7.5 and 14 m/s or more upwind at any height', () => {
    for (const h of [3, 15, 30, 60]) {
      expect(madeGood(WEATHERS.breeze.windKn, WEATHERS.breeze.gust, h), `breeze ${h} m`).toBeGreaterThan(7.5);
      expect(madeGood(WEATHERS.calm.windKn, WEATHERS.calm.gust, h), `calm ${h} m`).toBeGreaterThan(14);
    }
  });
});

describe('the gale', () => {
  it('can be flown 100 m upwind, low and flapping, and landed in', () => {
    const m = gale();
    const p = new Pilot(m);
    const g = m.gull;
    const s = { ...g.pos };
    let along = 0;
    // As a player learns it: down to the water, where the wind is slower, and flap for speed into it.
    for (let i = 0; i < 40 * 60 && along < 100; i++) {
      // (Skimming, 2 m up: since December 2026 the gull has a herring gull's power, and 5 m up in a gale it barely
      // holds its own.)
      p.look(UP, g.pos.h - m.world.waterLevel < 2 ? 0.05 : -0.25);
      p.step({ forward: true });
      along = (g.pos.e - s.e) * Math.sin(UP) + (g.pos.n - s.n) * Math.cos(UP);
    }
    expect(along).toBeGreaterThanOrEqual(100);
    // Hard work: more than twice as long as in still air, but it gets there.
    expect(p.t).toBeGreaterThan(15);
    expect(p.t).toBeLessThan(45);
    // Then brake, and come down on the quay ahead as a player does, with {land}. (Until 25 December 2026 this held
    // {back} alone for 20 s and waited to sink. Head to wind in a gale {back} hangs, which is the next test's rule, and
    // whether it sinks a metre and a half in 20 s turned on where the brake's flare ended: 3.8 m up it was down in 6 s;
    // 4.9 m up, behind the taller houses of the old streets, it was still 1.4 m over the quay at 20 s, in a little
    // less wind than before. {land} comes down in every wind, and that is what the gale must allow.)
    for (let i = 0; i < 3 * 60 && g.mode === Mode.Air; i++) {
      p.look(UP, -0.5);
      p.step({ back: true });
    }
    const braked = p.t;
    for (let i = 0; i < 20 * 60 && (g.mode === Mode.Air || g.mode === Mode.Snap); i++) {
      p.look(UP, -0.5);
      p.step({ land: true });
    }
    expect([Mode.Ground, Mode.Water]).toContain(g.mode);
    // Down within a few seconds of asking, and not blown back off the quay on the way.
    expect(p.t - braked).toBeLessThan(8);
    expect(m.stats.tumbles).toBe(0);
  });

  it('makes kiting easy: brake head to wind in open air and hang', () => {
    const m = gale();
    const p = new Pilot(m);
    const g = m.gull;
    // Turn into the wind over the river.
    for (let i = 0; i < 3 * 60; i++) {
      p.look(UP, 0);
      p.step({ forward: g.pos.h - m.world.waterLevel < 15 });
    }
    for (let i = 0; i < 60; i++) {
      p.look(UP, 0);
      p.step({ back: true });
    }
    expect(g.kiting).toBe(true);
    const at = { ...g.pos };
    let worst = 0;
    for (let i = 0; i < 5 * 60; i++) {
      p.look(UP, 0);
      p.step({ back: true });
      worst = Math.max(worst, Math.hypot(g.pos.e - at.e, g.pos.n - at.n));
    }
    expect(g.kiting).toBe(true);
    expect(worst).toBeLessThan(6);
  });

  it('does not carry a gull off the map: hands off, or flapping downwind without steering', () => {
    {
      const m = gale();
      const p = new Pilot(m);
      p.hold(120, {});
      expect(outside(m)).toBeLessThan(0);
    }
    for (const pitch of [0, 0.15]) {
      const m = gale();
      const p = new Pilot(m);
      let worst = -1e9;
      for (let i = 0; i < 150 * 60; i++) {
        if (i < 120) p.look(UP + Math.PI, pitch);
        p.step({ forward: true, flap: m.gull.mode !== Mode.Air });
        worst = Math.max(worst, outside(m));
      }
      expect(worst, `pitch ${pitch}`).toBeLessThan(30);
    }
  });
});

describe('reading the wind', () => {
  it('says where the wind comes from relative to the view, and how strong', () => {
    const m = gale();
    const g = m.gull;
    const facing = readWind(m.world, g.pos, g.vel, UP)!;
    expect(Math.abs(facing.fromRel)).toBeLessThan(0.35);
    const away = readWind(m.world, g.pos, g.vel, UP + Math.PI)!;
    expect(Math.abs(away.fromRel)).toBeGreaterThan(Math.PI - 0.35);
    const right = readWind(m.world, g.pos, g.vel, UP - Math.PI / 2)!;
    expect(right.fromRel).toBeGreaterThan(Math.PI / 2 - 0.35);
    expect(right.fromRel).toBeLessThan(Math.PI / 2 + 0.35);
    expect(facing.kn).toBeGreaterThan(25);
    expect([windSide(0), windSide(Math.PI), windSide(Math.PI / 2), windSide(-Math.PI / 2), windSide(0.8), windSide(-2.5)]).toEqual(['Headwind', 'Tailwind', 'From the right', 'From the left', 'Ahead, right', 'Behind, left']);
    expect(facing.word).toBe('Gale');
    expect(beaufortWord(3)).toBe('Light air');
    expect(beaufortWord(14)).toBe('Moderate breeze');
    expect(beaufortWord(36)).toBe('Gale');
    expect(readWind(realTown(), v3(0, 0, 10), v3(), 0)).toBeUndefined();
  });

  it('says "sheltered" in a lee, where the number would contradict the day’s name, and not in the open', () => {
    // Behind a 14 m wall in the gale, 3 m up: the wind is a fraction of the day's.
    const w = gridWorld(400, (_e, n) => (n < -70 && n > -76 ? 14 : 0));
    setWind(w, WEATHERS.gale.windKn * KN, 180, 0, 3);
    const lee = readWind(w, v3(0, -64, 3), v3(), 0)!;
    expect(lee.kn).toBeLessThan(WEATHERS.gale.windKn / 2);
    expect(lee.sheltered).toBe(true);
    expect(lee.word).toBe('Gale');
    // Well above the wall, and far upwind of it: the day's wind, by name.
    expect(readWind(w, v3(0, -64, 60), v3(), 0)!.sheltered).toBe(false);
    expect(readWind(w, v3(0, -160, 3), v3(), 0)!.sheltered).toBe(false);
    // On a calm day there is nothing to shelter from.
    setWind(w, WEATHERS.calm.windKn * KN, 180, 0, 3);
    expect(readWind(w, v3(0, -64, 3), v3(), 0)!.sheltered).toBe(false);
  });

  it('warns of a gust a second or more before it reaches the gull, and the gust comes', () => {
    const m = gale();
    const p = new Pilot(m);
    const g = m.gull;
    let cues = 0;
    let came = 0;
    let lead = 0;
    const pending: { at: number; f0: number }[] = [];
    for (let i = 0; i < 90 * 60; i++) {
      // (Across the wind, not into it: since December 2026 a gull of real power makes little ground into a gale, and
      // meets few gusts that way.)
      p.look(UP + Math.PI / 2 + Math.sin(i / 300), -0.05);
      p.step({ forward: g.pos.h - m.world.waterLevel < 20 });
      for (let k = pending.length - 1; k >= 0; k--) {
        if (p.t >= pending[k]!.at) {
          if (m.world.gustFactor(g.pos.e, g.pos.n) > pending[k]!.f0) came++;
          pending.splice(k, 1);
        }
      }
      if (i % 60 === 0) {
        const ga = gustAhead(m.world, g.pos, g.vel);
        if (ga) {
          cues++;
          lead += ga.inS;
          pending.push({ at: p.t + ga.inS, f0: m.world.gustFactor(g.pos.e, g.pos.n) });
        }
      }
    }
    expect(cues).toBeGreaterThanOrEqual(3);
    // The gull's own path wanders from the straight line the cue assumes; most cues still come true.
    expect(came / cues).toBeGreaterThan(0.75);
    expect(lead / cues).toBeGreaterThan(0.5);
  });

  it('draws the gusts on the water where they are: none in the calm, more and darker in a gale', () => {
    const at = { e: -200, n: 230 };
    const patches = (id: WeatherId) => gustPatches(new FreeFlight(realTown(), id).init().world, at);
    expect(patches('calm')).toEqual([]);
    const breeze = patches('breeze');
    const g = patches('gale');
    expect(g.length).toBeGreaterThan(2);
    expect(g.length).toBeLessThanOrEqual(16);
    expect(g[0]!.strength).toBeGreaterThan(breeze[0]?.strength ?? 0);
    const w = new FreeFlight(realTown(), 'gale').init().world;
    for (const p of g) expect(w.gustFactor(p.e, p.n)).toBeGreaterThan(1);
  });

  it('is quiet in the calm', () => {
    const m = new FreeFlight(realTown(), 'calm' as WeatherId).init();
    m.start();
    let cues = 0;
    for (let i = 0; i < 60 * 60; i++) {
      m.step(1 / 60, { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false }, false);
      if (i % 30 === 0 && gustAhead(m.world, m.gull.pos, m.gull.vel)) cues++;
    }
    expect(cues).toBe(0);
  });
});
