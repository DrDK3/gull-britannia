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
import { Pilot } from './pilot';
import { realTown } from './realtown';

const gale = (seed?: number) => {
  const m = new FreeFlight(realTown(), 'gale', seed).init();
  m.start();
  return m;
};
const UP = (WEATHERS.gale.windFromDeg * Math.PI) / 180;
const outside = (m: FreeFlight) => {
  const b = m.world.bounds;
  const p = m.gull.pos;
  return Math.max(b.eMin - p.e, p.e - b.eMax, b.nMin - p.n, p.n - b.nMax);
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

describe('the gale', () => {
  it('can be flown 100 m upwind, low and flapping, and landed in', () => {
    const m = gale();
    const p = new Pilot(m);
    const g = m.gull;
    const s = { ...g.pos };
    let along = 0;
    // As a player learns it: down to the water, where the wind is slower, and flap for speed into it.
    for (let i = 0; i < 40 * 60 && along < 100; i++) {
      p.look(UP, g.pos.h - m.world.waterLevel < 5 ? 0.05 : -0.2);
      p.step({ forward: true });
      along = (g.pos.e - s.e) * Math.sin(UP) + (g.pos.n - s.n) * Math.cos(UP);
    }
    expect(along).toBeGreaterThanOrEqual(100);
    expect(p.t).toBeLessThan(30);
    // Then brake and come down on the quay ahead.
    for (let i = 0; i < 20 * 60 && g.mode === Mode.Air; i++) {
      p.look(UP, -0.5);
      p.step({ back: true });
    }
    expect([Mode.Ground, Mode.Water]).toContain(g.mode);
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

  it('warns of a gust a second or more before it reaches the gull, and the gust comes', () => {
    const m = gale();
    const p = new Pilot(m);
    const g = m.gull;
    let cues = 0;
    let came = 0;
    let lead = 0;
    const pending: { at: number; f0: number }[] = [];
    for (let i = 0; i < 90 * 60; i++) {
      p.look(UP + Math.sin(i / 300), -0.05);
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
    expect(cues).toBeGreaterThan(3);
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
