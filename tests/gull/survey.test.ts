/**
 * Form 27G, the survey of the occupied town (src/gull/game/survey.ts, hosted by free flight): the list is well formed
 * and true to its town, every station can be landed on in the real town, a station is fixed once and only once, the
 * memoranda come once each, what is saved comes back, and a pilot with the player's inputs only fixes two stations
 * from free flight's start.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight, PIN_ABOVE, STATION_STALE_S } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { PLACES, outside } from '../../src/gull/game/places';
import { DISTRICTS, EMPTY_SURVEY, HOLD, RANK_NONE, STATIONS, Survey, cleanSurvey, rankFor, thresholds, type Station } from '../../src/gull/game/survey';
import { v3 } from '../../src/gull/game/world';
import { buried, seen } from './cameraFrame';
import { m1World } from './m1world';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';

/** A town of three stations on flat ground at 0 m, for the bookkeeping. */
const TINY: Station[] = [0, 1, 2].map((i) => ({ id: `s${i}`, name: `Station ${i}`, district: 'old-town', e: i * 100, n: 0, lines: [`Line ${i}.`] }));
const flat = (s: Station) => ({ e: s.e, n: s.n, h: 0 });

describe('the survey’s list', () => {
  it('has eighteen to twenty-four stations, each once, in a known district, with a name and one or two lines', () => {
    expect(STATIONS.length).toBeGreaterThanOrEqual(18);
    expect(STATIONS.length).toBeLessThanOrEqual(24);
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    expect(new Set(STATIONS.map((s) => s.name)).size).toBe(STATIONS.length);
    const districts = new Set<string>(DISTRICTS.map((d) => d.id));
    for (const s of STATIONS) {
      expect(districts.has(s.district), s.id).toBe(true);
      expect(s.name.trim().length, s.id).toBeGreaterThan(3);
      expect(s.lines.length, s.id).toBeGreaterThanOrEqual(1);
      expect(s.lines.length, s.id).toBeLessThanOrEqual(2);
    }
    // Every district has at least two, so the logbook teaches the whole map.
    for (const d of DISTRICTS) expect(STATIONS.filter((s) => s.district === d.id).length, d.id).toBeGreaterThanOrEqual(2);
    // At least two that take skill: a tower, a boat, the College.
    expect(STATIONS.filter((s) => s.skill).length).toBeGreaterThanOrEqual(2);
  });

  it('keeps every line short enough to read in flight, in the house voice', () => {
    const all = [...STATIONS.flatMap((s) => s.lines), ...thresholds().map((t) => t.radio)];
    for (const l of all) {
      expect(l.length, l).toBeLessThan(140);
      // Section G does not shout, and names no key.
      expect(l, l).not.toMatch(/!/);
      expect(l, l).not.toMatch(/[{}]/);
    }
    for (const t of thresholds()) for (const l of t.memo) expect(l, l).not.toMatch(/!/);
  });

  it('names nothing built after June 1967', () => {
    for (const s of STATIONS) for (const t of [s.name, ...s.lines]) expect(t, s.id).not.toMatch(/marina view|darthaven|college way|visitor centre|tourist|hindostan|princess|steam railway|19[7-9]\d|20\d\d/i);
  });

  it('puts each station in the gazetteer’s place for it, on its own side of the river', () => {
    // Each fixed station lies within the reach of a named place of 1967 (places.ts), or within 60 m of one.
    for (const s of STATIONS) {
      if (s.afloat) continue;
      const near = Math.min(...PLACES.map((p) => outside(p, s.e, s.n)));
      expect(near, s.id).toBeLessThan(60);
      const east = s.district === 'kingswear';
      if (east) expect(s.e, s.id).toBeGreaterThan(-60);
      if (s.district === 'old-town' || s.district === 'waterfront') expect(s.e, s.id).toBeLessThan(-240);
    }
  });

  it('spreads the stations from the start outwards: the easy ones near, the rest across both towns', () => {
    const start = { e: -200, n: 230 };
    const d = STATIONS.filter((s) => !s.afloat).map((s) => Math.hypot(s.e - start.e, s.n - start.n));
    // Three within 200 m of where free flight begins.
    expect(d.filter((x) => x < 200).length).toBeGreaterThanOrEqual(3);
    // And some a kilometre's flight away.
    expect(d.filter((x) => x > 800).length).toBeGreaterThanOrEqual(2);
  });
});

describe('fixing a station', () => {
  const stand = (sv: Survey, e: number, seconds: number, standing = true) => {
    const out = [];
    for (let t = 0; t < seconds; t += DT) out.push(...sv.step(DT, { pos: { e, n: 0, h: 0 }, standing }));
    return out;
  };

  it('takes standing on it for a moment, not flying over it', () => {
    const sv = new Survey(flat, TINY);
    expect(stand(sv, 0, 3, false)).toEqual([]);
    expect(stand(sv, 0, HOLD * 0.5)).toEqual([]);
    expect(sv.count).toBe(0);
    const ev = stand(sv, 0, HOLD);
    expect(ev.filter((e) => e.type === 'fixed').length).toBe(1);
    expect(sv.isFixed('s0')).toBe(true);
  });

  it('fixes each station once and only once', () => {
    const sv = new Survey(flat, TINY);
    stand(sv, 0, 2);
    stand(sv, 50, 1);
    expect(stand(sv, 0, 5)).toEqual([]);
    expect(sv.count).toBe(1);
    expect(sv.order).toEqual(['s0']);
  });

  it('sends each memorandum once, at a third, two thirds and the end', () => {
    const sv = new Survey(flat, TINY);
    const seen: string[] = [];
    for (const e of [0, 100, 200, 0, 100, 200]) for (const ev of stand(sv, e, 2)) if (ev.type === 'threshold') seen.push(ev.threshold.id);
    expect(seen).toEqual(['third', 'twothirds', 'complete']);
    expect(sv.complete).toBe(true);
    expect(rankFor(0)).toBe(RANK_NONE);
    expect(rankFor(STATIONS.length)).toBe(thresholds()[2]!.rank);
  });

  it('points the way to the nearest station not yet fixed, and to none when all are', () => {
    const sv = new Survey(flat, TINY);
    expect(sv.nearestOpen({ e: 90, n: 0, h: 0 })?.id).toBe('s1');
    stand(sv, 100, 2);
    expect(sv.nearestOpen({ e: 90, n: 0, h: 0 })?.id).toBe('s0');
    stand(sv, 0, 2);
    stand(sv, 200, 2);
    expect(sv.nearestOpen({ e: 90, n: 0, h: 0 })).toBeUndefined();
  });
});

describe('the logbook’s record', () => {
  it('round-trips through what the browser keeps', () => {
    const sv = new Survey(flat, STATIONS);
    sv.load({ fixed: ['butterwalk', 'pontoon', 'duke'], memos: [] });
    const saved = JSON.parse(JSON.stringify(sv.record())) as unknown;
    const again = new Survey(flat, STATIONS);
    again.load(cleanSurvey(saved));
    expect(again.order).toEqual(['butterwalk', 'pontoon', 'duke']);
    expect(again.record()).toEqual(sv.record());
  });

  it('loads an old save, a broken one or none, as an empty survey; and drops what it does not know', () => {
    expect(cleanSurvey(undefined)).toEqual(EMPTY_SURVEY);
    expect(cleanSurvey('nonsense')).toEqual(EMPTY_SURVEY);
    expect(cleanSurvey({ fixed: 'pontoon' })).toEqual(EMPTY_SURVEY);
    expect(cleanSurvey({ fixed: ['pontoon', 'pontoon', 'the-pier-of-1990', 7], memos: ['third', 'bogus'] })).toEqual({ fixed: ['pontoon'], memos: ['third'] });
  });

  it('is kept in the browser beside the campaign’s progress, which still loads as it did', async () => {
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const had = (globalThis as { localStorage?: unknown }).localStorage;
    (globalThis as { localStorage?: unknown }).localStorage = ls;
    try {
      const { loadProgress, loadSurvey, saveSurvey } = await import('../../src/gull/app/progress');
      // An old save: the campaign's progress only.
      store.set('gull-britannia.progress', JSON.stringify({ done: ['m1', 'm2'], best: { m1: { total: 900, grade: 'A' } } }));
      expect(loadSurvey()).toEqual(EMPTY_SURVEY);
      saveSurvey({ fixed: ['college', 'duke'], memos: [] });
      expect(loadSurvey()).toEqual({ fixed: ['college', 'duke'], memos: [] });
      expect(loadProgress().done).toEqual(['m1', 'm2']);
      store.set('gull-britannia.survey.v1', '{not json');
      expect(loadSurvey()).toEqual(EMPTY_SURVEY);
    } finally {
      (globalThis as { localStorage?: unknown }).localStorage = had;
    }
  });

  it('does not send again a memorandum a save has already passed', () => {
    const sv = new Survey(flat, TINY);
    sv.load({ fixed: ['s0'], memos: [] });
    const out = [];
    for (let t = 0; t < 2; t += DT) out.push(...sv.step(DT, { pos: { e: 100, n: 0, h: 0 }, standing: true }));
    expect(out.map((e) => (e.type === 'threshold' ? e.threshold.id : e.type))).toEqual(['fixed', 'twothirds']);
  });
});

describe('every station in the real town', () => {
  const world = realTown();
  const m = new FreeFlight(world, 'calm').init();
  m.start();

  for (const s of STATIONS) {
    it(`${s.name}: a gull let down onto it stands there and fixes it`, () => {
      const at = m.survey.at(s);
      expect(Number.isFinite(at.h), s.id).toBe(true);
      // Ashore, on the town; afloat, over the river (on the boat's own solids, which the survey adds).
      expect(world.cellTop(at.e, at.n) < world.waterLevel, `${s.id} is over the river`).toBe(s.afloat !== undefined);
      expect(world.isWater(at.e, at.n), `${s.id} stands on water`).toBe(false);
      // A level top, steady enough to stand on (floor normal well up), with nothing taller within the gull's reach.
      if (!s.afloat) expect(world.floorNormal(at.e, at.n).h, s.id).toBeGreaterThan(0.6);
      const g = m.gull;
      g.flight = 'natural';
      g.spawn(v3(at.e, at.n, at.h + 1.2), 0);
      g.setMode(Mode.Air);
      g.airSpeed = 0;
      g.vel = v3();
      const before = m.survey.count;
      for (let i = 0; i < 4 * 60 && !m.survey.isFixed(s.id); i++) m.step(DT, NO_CONTROLS);
      expect(g.mode, `${s.id}: ${g.modeName()} at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)} (spot at ${at.h.toFixed(1)})`).toBe(Mode.Ground);
      expect(m.survey.isFixed(s.id), s.id).toBe(true);
      expect(m.survey.count).toBe(before + 1);
      // It stood on the spot, not on something beside or below it.
      expect(Math.hypot(g.pos.e - at.e, g.pos.n - at.n), s.id).toBeLessThan(2.5);
      expect(Math.abs(g.pos.h - 0.3 - at.h), s.id).toBeLessThan(1);
    });
  }

  it('leaves the chase camera room behind the gull on every station, from most headings', () => {
    // The chase camera stands about 4.2 m behind the gull and a little above (view/gullScene.ts chaseDist). A gull on a
    // station must be in plain sight of it, from the camera's own clear air, for most of the ways it may face.
    for (const s of STATIONS) {
      // (finder) Indoors (the Old Battery's casemates) the chase camera is kept inside the room's walls (passageRooms):
      // passages.test.ts holds the lens out of every wall there.
      if (s.indoor) continue;
      const at = m.survey.at(s);
      const gull = v3(at.e, at.n, at.h + 0.35);
      let clear = 0;
      for (let k = 0; k < 8; k++) {
        const yaw = (k * Math.PI) / 4;
        const cam = v3(gull.e - Math.sin(yaw) * 4.2, gull.n - Math.cos(yaw) * 4.2, gull.h + 1.4);
        if (!buried(world, cam, 0.2) && seen(world, cam, gull)) clear++;
      }
      expect(clear, `${s.id}: ${clear} of 8 headings`).toBeGreaterThanOrEqual(4);
    }
  });

  it('fixed the lot, with a memorandum at each threshold', () => {
    expect(m.survey.complete).toBe(true);
    expect(m.survey.memos).toEqual(['third', 'twothirds', 'complete']);
  });
});

describe('free flight with the survey', () => {
  it('stamps, sounds and has Mother speak when a station is fixed, and points to the next', () => {
    const m = new FreeFlight(realTown(), 'calm').init();
    m.start();
    m.takeEvents();
    const s = STATIONS.find((x) => x.id === 'pontoon')!;
    const at = m.survey.at(s);
    m.gull.spawn(v3(at.e, at.n, at.h + 0.31), 0);
    for (let i = 0; i < 2 * 60; i++) m.step(DT, NO_CONTROLS);
    const ev = m.takeEvents();
    expect(ev.some((e) => e.type === 'banner' && e.text.includes('The station jetty'))).toBe(true);
    expect(ev.some((e) => e.type === 'sfx' && e.name === 'objective')).toBe(true);
    expect(ev.filter((e) => e.type === 'radio' && e.speaker === 'Mother' && s.lines.includes(e.text)).length).toBe(s.lines.length);
    // The marker goes to the nearest station not yet fixed; off, it goes nowhere.
    expect(m.currentTarget()).toBeDefined();
    expect(m.nextStation()?.id).not.toBe('pontoon');
    m.pin = false;
    expect(m.currentTarget()).toBeUndefined();
  });

  it('greets a first survey and a survey resumed differently, and keeps free flight’s music and start', () => {
    const fresh = new FreeFlight(m1World()).init();
    fresh.start();
    for (let i = 0; i < 4 * 60; i++) fresh.step(DT, NO_CONTROLS);
    const a = fresh.takeEvents();
    expect(a.some((e) => e.type === 'music' && e.name === 'free')).toBe(true);
    expect(a.some((e) => e.type === 'radio' && e.text.startsWith('Standing order 27G'))).toBe(true);
    const back = new FreeFlight(m1World()).init();
    back.loadSurvey({ fixed: ['pontoon', 'station'], memos: [] });
    back.start();
    for (let i = 0; i < 4 * 60; i++) back.step(DT, NO_CONTROLS);
    expect(back.takeEvents().some((e) => e.type === 'radio' && e.text.includes(`2 of ${STATIONS.length}`))).toBe(true);
  });

  it('hands over a memorandum a moment after its threshold, once', () => {
    const m = new FreeFlight(realTown(), 'calm').init();
    const third = thresholds()[0]!;
    m.loadSurvey({ fixed: STATIONS.slice(0, third.at - 1).map((s) => s.id), memos: [] });
    m.start();
    const s = STATIONS[third.at - 1]!;
    const at = m.survey.at(s);
    m.gull.spawn(v3(at.e, at.n, at.h + 0.31), 0);
    for (let i = 0; i < 2 * 60; i++) m.step(DT, NO_CONTROLS);
    expect(m.survey.count).toBe(third.at);
    expect(m.takeMemo()).toBeUndefined();
    for (let i = 0; i < 4 * 60; i++) m.step(DT, NO_CONTROLS);
    expect(m.takeMemo()?.id).toBe('third');
    expect(m.takeMemo()).toBeUndefined();
  });
});

describe('an acceptance flight, the player’s inputs only', () => {
  it('flies from free flight’s start to the station pontoon and Dartmouth Station, and fixes both', () => {
    const m = new FreeFlight(realTown(), 'calm').init();
    m.gull.flight = 'steady';
    m.start();
    const p = new Pilot(m);
    // (landmarks4, D85) The station's roof first: the jetty's rail is 18 m from it and 4.5 m under it, too near for
    // the pilot's landing to climb to it, and down from the roof onto the rail is what a player would do.
    for (const id of ['station', 'pontoon']) {
      const s = STATIONS.find((x) => x.id === id)!;
      const at = m.survey.at(s);
      // The perch on the station's spot (Dartmouth Station's is the one free flight always had).
      const perch = m.perches.find((q) => Math.hypot(q.pos.e - at.e, q.pos.n - at.n) < 1.6)!;
      expect(perch, id).toBeDefined();
      if (m.gull.mode !== Mode.Air) expect(p.takeOff(), `${id}: take-off`).toBe(true);
      expect(p.landOn(perch, 60), `${id}: landing at ${p.t.toFixed(0)} s`).toBe(true);
      expect(p.hold(3, {}, () => m.survey.isFixed(id)), `${id}: fixed`).toBe(true);
    }
    expect(m.survey.order).toEqual(['station', 'pontoon']);
    expect(p.t).toBeLessThan(150);
  });
});

// (seventh) The seventh review's two findings in free flight, retaken.
describe('free flight says the right thing at the right time (X-10, X-11)', () => {
  it('a station’s description is said while it is the station just fixed, or not at all: never two stations on', () => {
    const m = new FreeFlight(realTown(), 'calm').init();
    m.start();
    const aired: { t: number; text: string }[] = [];
    const run = (secs: number) => {
      for (let i = 0; i < secs * 60; i++) {
        m.step(DT, NO_CONTROLS);
        for (const e of m.takeEvents()) if (e.type === 'radio') aired.push({ t: m.elapsed, text: e.text });
      }
    };
    // Four stations fixed one after another as fast as a gull can stand on each, while the opening is still read.
    const ids = ['pontoon', 'station', 'boat-float', 'royal-castle'];
    const fixedAt: number[] = [];
    for (const id of ids) {
      const st = STATIONS.find((x) => x.id === id)!;
      const at = m.survey.at(st);
      m.gull.spawn(v3(at.e, at.n, at.h + 0.31), 0);
      run(2.5);
      expect(m.survey.isFixed(st.id), id).toBe(true);
      fixedAt.push(m.elapsed);
    }
    run(STATION_STALE_S + 30);
    ids.forEach((id, k) => {
      const st = STATIONS.find((x) => x.id === id)!;
      for (const line of st.lines) {
        const a = aired.find((x) => x.text === line);
        if (!a) continue;
        // Said before the next station was fixed, and within the stale time of its own.
        if (k + 1 < ids.length) expect(a.t, `${id}: ${line}`).toBeLessThanOrEqual(fixedAt[k + 1]! + 0.1);
        expect(a.t - fixedAt[k]!, `${id}: ${line}`).toBeLessThanOrEqual(STATION_STALE_S + 0.1);
      }
    });
    // (The station fixed alone on a quiet radio is said: 'stamps, sounds and has Mother speak', above.)
  });

  it('under a roof’s pin, on its feet or in the air, the screen says to climb ({flap}), never {land}', () => {
    const m = new FreeFlight(realTown(), 'calm').init();
    m.start();
    const st = STATIONS.find((x) => x.id === 'station')!;
    const pin = m.survey.at(st);
    // On the road beside the booking office, where the review's stranger stood 7 m under the pin for 110 s.
    let foot: { e: number; n: number; h: number } | undefined;
    for (let k = 4; k <= 12 && !foot; k++)
      for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const e = pin.e + Math.sin((a * Math.PI) / 4) * k;
        const n = pin.n + Math.cos((a * Math.PI) / 4) * k;
        const h = m.world.groundAt(e, n);
        if (pin.h - h > PIN_ABOVE.over + 2 && !m.world.roomAt(e, n, h + 0.2)) {
          foot = { e, n, h };
          break;
        }
      }
    expect(foot, 'a place at the foot of the booking office').toBeDefined();
    m.gull.spawn(v3(foot!.e, foot!.n, foot!.h + 0.31), 0);
    for (let i = 0; i < 30; i++) m.step(DT, NO_CONTROLS);
    expect(m.nextStation()?.id).toBe('station');
    const onFeet = m.prompt();
    expect(onFeet).toMatch(/^[^{]*\{flap\}/);
    expect(onFeet).not.toMatch(/\{land\}/);
    m.gull.setMode(Mode.Air);
    const inAir = m.prompt();
    expect(inAir).toMatch(/^Fly\b/);
    expect(inAir).not.toMatch(/\{land\}/);
  });
});

