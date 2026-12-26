// (fauna2) What the wildlife says, and that the beds' calls come from whoever is there to give them.
//   FAUNA_COUNT=<file> npx vitest run tests/gull/wildlifeCalls.test.ts     writes how often each is heard in ten minutes
import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Callers, CALL_OF } from '../../src/gull/app/sound/callers';
import { BED_DEFS } from '../../src/gull/app/sound/fx/beds';
import { FX } from '../../src/gull/app/sound/fx/index';
import { airAt } from '../../src/gull/app/sound/fx/mix';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { firstGap, gapOf, heardAt, spellFrom, strew, type Spell } from '../../src/gull/app/sound/fx/strew';
import { RECIPES } from '../../src/gull/app/sound/recipes';
import { createMission } from '../../src/gull/game/operations';
import { Rng } from '../../src/gull/game/rng';
import { bedsFor, SoundWatch } from '../../src/gull/game/soundscape';
import { speciesOf, type Creature } from '../../src/gull/game/wildlife';
import { SPECIES_GAP_S, WILD_CALLS, WildCalls } from '../../src/gull/game/wildlifeCalls';
import { v3 } from '../../src/gull/game/world';
import { addTownsfolk } from './moverPlans';
import { listenAt } from './soundPlaces';
import { realTown } from './realtown';
import { woodsLand } from './woodsCover';

type One = { id: string; species: string; pos: { e: number; n: number; h: number }; state: string; seen: boolean };
const one = (species: string, state: string, e = 5): One => ({ id: `${species}:0`, species, pos: v3(e, 0, 2), state, seen: true });
const ctx = (o: { onFoot?: boolean; dark?: boolean; dogs?: { id: string; pos: { e: number; n: number; h: number } }[]; swiped?: One } = {}) => ({ dt: 1 / 60, gull: { pos: v3(0, 0, 2), onFoot: o.onFoot ?? true }, dark: o.dark ?? false, dogs: o.dogs ?? [], swiped: o.swiped });
/** Everything said in `s` seconds. */
const listen = (c: WildCalls, all: One[], s: number, o = {}) => Array.from({ length: s * 60 }, () => c.step(all, ctx(o))).flat();

describe('what the wildlife says for itself', () => {
  it('has a sound and a caption for each', () => {
    for (const n of WILD_CALLS) {
      expect(FX[n], n).toBeDefined();
      expect(RECIPES[n]?.caption, n).toBeTruthy();
      expect(FX[n]!.takes ?? 0, n).toBeGreaterThanOrEqual(4);
    }
  });

  it('is said as the creature does the thing, from where it is', () => {
    for (const [species, was, now, name] of [
      ['mute-swan', 'swimming', 'busking', 'swan_hiss'],
      ['pigeon', 'perched', 'flying', 'wing_clap'],
      ['kingfisher', 'perched', 'flying', 'kingfisher_whistle'],
      ['grey-seal', 'under', 'swimming', 'seal_snort'],
      ['porpoise', 'under', 'swimming', 'porpoise_puff'],
    ] as const) {
      const c = new WildCalls(new Rng(1));
      const x = one(species, was);
      c.step([x], ctx());
      x.state = now;
      expect(c.step([x], ctx()), species).toEqual([{ name, at: x.pos, by: x.id }]);
      expect(speciesOf(species), species).toBeDefined();
    }
  });

  it('is not said by what is far off, or is not seen', () => {
    for (const change of [{ pos: v3(400, 0, 2) }, { seen: false }]) {
      const c = new WildCalls(new Rng(1));
      const x = { ...one('kingfisher', 'perched'), ...change };
      c.step([x], ctx());
      x.state = 'flying';
      expect(c.step([x], ctx())).toEqual([]);
    }
  });

  it('gives a barn owl its screech after dark only, and a falcon its scold at a gull on the wing only', () => {
    const count = (s: string, st: string, o: object) => listen(new WildCalls(new Rng(3)), [one(s, st)], 300, o).length;
    expect(count('barn-owl', 'flying', { dark: false })).toBe(0);
    expect(count('barn-owl', 'flying', { dark: true })).toBeGreaterThan(1);
    expect(count('peregrine', 'perched', { onFoot: true })).toBe(0);
    expect(count('peregrine', 'perched', { onFoot: false })).toBeGreaterThan(1);
  });

  it('has a cat hiss with its swipe and at no other time', () => {
    const c = new WildCalls(new Rng(1));
    const cat = one('cat-tabby', 'stalking');
    expect(listen(c, [cat], 60)).toEqual([]);
    expect(c.step([cat], ctx({ swiped: cat }))).toEqual([{ name: 'cat_hiss', at: cat.pos, by: cat.id }]);
  });

  it('has a dog bark once at a gull that comes down beside it', () => {
    const c = new WildCalls(new Rng(1));
    const dogs = [{ id: 'd', pos: v3(3, 0, 2) }];
    expect(listen(c, [], 5, { onFoot: false, dogs })).toEqual([]);
    expect(listen(c, [], 30, { onFoot: true, dogs }).map((x) => x.name)).toEqual(['dog_bark']);
  });

  it('never says a species’ piece oftener than once in twenty seconds, however many of it there are', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ ...one('pigeon', 'perched', 3 + i * 0.3), id: `pigeon:${i}` }));
    const c = new WildCalls(new Rng(5));
    let last = -Infinity;
    let n = 0;
    for (let i = 0; i < 60 * 600; i++) {
      for (const [j, p] of many.entries()) p.state = (i + j * 40) % 480 < 240 ? 'flying' : 'perched';
      for (const _ of c.step(many, ctx())) {
        expect((i - last) / 60).toBeGreaterThanOrEqual(SPECIES_GAP_S - 0.02);
        last = i;
        n++;
      }
    }
    expect(n).toBeGreaterThan(5);
  });
});

describe('the beds’ calls come from whoever is there to give them', () => {
  const events = Object.values(BED_DEFS).flatMap((b) => b.events ?? []).filter((e) => CALL_OF[e.name]);
  const bird = (species: string, id: string, state: string, e: number, n: number): Creature => ({ id, species, pos: v3(e, n, 2), yaw: 0, state, phase: 0, size: 0.3, seen: true }) as unknown as Creature;

  it('knows every species it names', () => {
    expect(events.length).toBeGreaterThan(8);
    for (const w of Object.values(CALL_OF)) for (const s of w.species) expect(speciesOf(s), s).toBeDefined();
  });

  it('is never louder nor brighter for it, and as dull as its distance', () => {
    for (const e of events) {
      for (let k = 0; k < 40; k++) {
        const sp = spellFrom(e, 0, rng(k), true);
        const d = 2 + k * 9;
        const as = strew(e, sp, 0.4, rng(k + 100));
        const by = strew(e, sp, 0.4, rng(k + 100), () => ({ id: 'x', d, bearing: 1 }));
        expect(by.length).toBe(as.length);
        by.forEach((s, i) => {
          expect(s.gainDb, e.name).toBeLessThanOrEqual(as[i]!.gainDb + 1e-9);
          expect(s.dt).toBe(as[i]!.dt);
          expect(s.lp).toBe(Math.min(airAt(d), as[i]!.lp));
          expect(s.by).toBe('x');
        });
      }
    }
  });

  it('is given by the same bird through its spell, by none that is busy, and by none out of earshot', () => {
    const e = BED_DEFS['bed_gardens']!.events!.find((x) => x.name === 'blackbird')!;
    const c = new Callers();
    const sp = spellFrom(e, 0, rng(1), true) as Spell;
    const ear = v3(0, 0, 2);
    expect(c.find(e, sp, ear, 0.5)).toBeUndefined();
    c.creatures = [bird('blackbird', 'a', 'feeding', 4, 0), bird('blackbird', 'far', 'perched', 9000, 0), bird('pigeon', 'p', 'perched', 3, 0)];
    expect(c.find(e, sp, ear, 0.5)).toBeUndefined();
    c.creatures = [bird('blackbird', 'b', 'perched', 0, 20), bird('blackbird', 'c', 'perched', 15, 0)];
    const first = c.find(e, sp, ear, 0.9)!;
    for (const u of [0, 0.3, 0.99]) expect(c.find(e, sp, ear, u)!.id).toBe(first.id);
    expect(c.find(e, sp, ear, 0)!.bearing).toBeCloseTo(first.id === 'b' ? 0 : Math.PI / 2);
  });
});

/** Three minutes in the ordinary run, and ten when the figures are wanted. */
const MINUTES = process.env['FAUNA_COUNT'] ? 10 : 3;
/** Those minutes round each kind of place: [e, n, metres up, seconds there], flown between at 11 m/s. */
const ROUNDS: Record<string, readonly (readonly [number, number, number, number])[]> = {
  town: [[-262, 420, 0, 20], [-330, 400, 12, 5], [-396, 346, 25, 10], [-446, 460, 9, 15], [-383, 423, 0, 15], [-277, 372, 5, 20], [-200, 300, 6, 5], [-180, 150, 10, 5]],
  creek: [[-1060, 1375, 0, 25], [-900, 1330, 8, 5], [-700, 1300, 6, 10], [-1000, 1400, 0, 20], [-1200, 1390, 10, 5], [-500, 1250, 8, 10]],
  hill: [[-1300, -200, 5, 10], [-1279, -744, 6, 10], [-948, -124, 0, 20], [-1044, -860, 8, 10], [-588, 55, 4, 10], [-560, 300, 6, 15]],
};

describe('minutes of free flight', () => {
  for (const [place, stops] of Object.entries(ROUNDS)) {
    it(`over the ${place}: nothing said oftener than it may be`, { timeout: 600_000 }, () => {
      const w = realTown();
      addTownsfolk(w);
      const m = createMission('free', w, 7);
      const ear = listenAt(w.waterLevel);
      const watch = new SoundWatch();
      const callers = new Callers();
      callers.creatures = m.wildlife.creatures;
      const said = new Map<string, number>();
      const bed = new Map<string, [number, number]>();
      const r = rng(place.length);
      const due = new Map<string, { sp: Spell; next: number }>();
      let leg = 0;
      let wait = 0;
      let p = { e: stops[0]![0], n: stops[0]![1] };
      let was = v3(p.e, p.n, 0);
      for (let i = 0; i < MINUTES * 3600; i++) {
        const t = i / 60;
        const s = stops[leg % stops.length]!;
        const d = Math.hypot(s[0] - p.e, s[1] - p.n);
        if (d > 0.2) p = { e: p.e + ((s[0] - p.e) / d) * Math.min(d, 11 / 60), n: p.n + ((s[1] - p.n) / d) * Math.min(d, 11 / 60) };
        else if ((wait += 1 / 60) > s[3]) [leg, wait] = [leg + 1, 0];
        const up = d > 25 ? Math.max(8, s[2]) : s[2] + (Math.max(8, s[2]) - s[2]) * (d / 25);
        const pos = v3(p.e, p.n, Math.max(w.waterLevel, w.footAt(p.e, p.n)) + 0.17 + up);
        const vel = v3((pos.e - was.e) * 60, (pos.n - was.n) * 60, (pos.h - was.h) * 60);
        was = pos;
        const onFoot = up < 0.05;
        for (const o of w.movers.all.length ? ['people'] : []) w.movers.driver(o)?.step(1 / 60, { t: i / 60, waterLevel: w.waterLevel, gull: { pos, vel, onFoot, afloat: false, yaw: 0, sees: () => true }, emit: () => undefined });
        m.wildlife.step(1 / 60, { gull: { pos, vel, onFoot } });
        for (const c of m.wildlife.calls) said.set(c.name, (said.get(c.name) ?? 0) + 1);
        if (i % 6) continue;
        Object.assign(ear.gull, { pos, vel, mode: onFoot ? 0 : 1, airSpeed: onFoot ? 0 : 11 });
        for (const b of bedsFor(watch.step(ear, 0.1, woodsLand).scene)) {
          for (const e of BED_DEFS[b.name]?.events ?? []) {
            const key = `${b.key ?? b.name}:${e.name}`;
            let x = due.get(key);
            if (!x) due.set(key, (x = { sp: spellFrom(e, t, r, true), next: t + firstGap(e, r) }));
            while (t >= x.sp.until) x.sp = spellFrom(e, x.sp.until, r, false, x.sp.on);
            if (t < x.next) continue;
            x.next = t + gapOf(e, r);
            if (!x.sp.on || b.gain < 0.02 || !heardAt(e, b.tone ?? 0) || !CALL_OF[e.name]) continue;
            const by = callers.find(e, x.sp, pos, r());
            const n = bed.get(e.name) ?? [0, 0];
            bed.set(e.name, [n[0] + 1, n[1] + (by ? 1 : 0)]);
          }
        }
      }
      if (process.env['FAUNA_COUNT']) {
        appendFileSync(process.env['FAUNA_COUNT'], `\n${place}: said ${WILD_CALLS.map((n) => `${n} ${said.get(n) ?? 0}`).join(', ')}`);
        appendFileSync(process.env['FAUNA_COUNT'], `\n${place}: the beds' (from a creature) ${[...bed].map(([n, [a, b]]) => `${n} ${a} (${b})`).join(', ')}`);
      }
      for (const [name, n] of said) expect(n, name).toBeLessThanOrEqual(30);
      // All of it together is an event and not a din.
      expect([...said.values()].reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(90);
    });
  }
});
