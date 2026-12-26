import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Mode } from '../../src/gull/game/gull';
import { HELI_STATIONS } from '../../src/gull/game/helicopters';
import { RIVER_PATH } from '../../src/gull/game/jets';
import { ALIVE_KINDS } from '../../src/gull/game/movers';
import type { Mission } from '../../src/gull/game/mission';
import { createMission } from '../../src/gull/game/operations';
import { Rng } from '../../src/gull/game/rng';
import { gullOf, SPECIES, speciesOf, Wildlife } from '../../src/gull/game/wildlife';
import { blocked, CAT_SPRING_S, findSpot, solidTop, type Wild } from '../../src/gull/game/wildlifeHabits';
import { HERDS } from '../../src/gull/game/wildlifeHerds';
import { HAUNTS, KEEP_OFF_FREE_M, KEEP_OFF_M, RARE, TRAITS, WILDLIFE_POLICY } from '../../src/gull/game/wildlifePlan';
import { notSolid } from '../../src/gull/view/heightCapture';
import { realTownData } from '../fabric/realData';
import { addTankPatrol } from './moverPlans';
import { realTown } from './realtown';

describe('the registry of species', () => {
  it('has twenty-five species or more, a quarter of them rare, each with its own id and name', () => {
    expect(SPECIES.length).toBeGreaterThanOrEqual(25);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(SPECIES.length);
    const rare = SPECIES.filter((s) => s.rarity === 'rare').length;
    expect(rare / SPECIES.length).toBeGreaterThanOrEqual(0.25);
    for (const s of SPECIES) {
      expect(s.id, s.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(speciesOf(s.id)).toBe(s);
      expect(s.size, s.id).toBeGreaterThan(0.05);
    }
  });

  it('has a line for each in the rules for the player’s text', () => {
    for (const s of SPECIES) {
      for (const t of [s.name, s.note, s.haunt]) {
        expect(t.length, t).toBeGreaterThan(2);
        expect(t.length, t).toBeLessThan(140);
        expect(t, t).not.toMatch(/[![\]{}]/);
        // A capital standing alone is a key's name (Section G is not).
        expect(t.replace(/Section G\b/g, ''), t).not.toMatch(/(?<![\p{L}\p{N}’'.-])[B-HJ-Z](?![\p{L}\p{N}’'-])/u);
        expect(t, t).not.toMatch(/\b(press|click|mouse|keyboard|gamepad)\b/i);
      }
      expect(s.note, s.id).toMatch(/[.]$/);
    }
  });

  it('is kept free of the page, the clock and chance', () => {
    for (const f of ['wildlife', 'wildlifeHabits', 'wildlifePlan', 'wildlifeHerds']) {
      const src = readFileSync(join(__dirname, `../../src/gull/game/${f}.ts`), 'utf8');
      expect(src, f).not.toMatch(/Math\.random\(|Date\.now\(|from 'three'/);
    }
  });
});

const FILES = ['free', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
const FLYERS = new Set(['flying', 'hovering', 'diving']);
const fly = (m: Mission, s: number) => {
  for (let i = 0; i < s * 60; i++) m.wildlife.step(1 / 60, { gull: { pos: m.gull.pos, vel: m.gull.vel, onFoot: m.gull.mode === Mode.Ground } });
};
const segs: [number, number, number, number][] = [];
for (const r of realTownData().roads.roads) if (!'fxw'.includes(r.c)) for (let i = 1; i < r.l.length; i++) segs.push([...(r.l[i - 1] as [number, number]), ...(r.l[i] as [number, number])]);
/** From the nearest driven road's centre line (m). */
const toRoad = (e: number, n: number) => {
  let b = Infinity;
  for (const [a, c, x, y] of segs) {
    const u = Math.max(0, Math.min(1, ((e - a) * (x - a) + (n - c) * (y - c)) / ((x - a) ** 2 + (y - c) ** 2 || 1)));
    b = Math.min(b, Math.hypot(e - a - u * (x - a), n - c - u * (y - c)));
  }
  return b;
};

describe('the wildlife about', () => {
  it('is the same from the same seed, and no plan reads the preset', () => {
    const a = createMission('free', realTown(), 41);
    const b = createMission('free', realTown(), 41);
    const at = (m: Mission) => m.wildlife.wild.map((c) => [c.id, c.pos.e, c.pos.n, c.pos.h, c.state]);
    expect(a.wildlife.wild.length).toBeGreaterThan(300);
    expect(at(a)).toEqual(at(b));
    fly(a, 20);
    fly(b, 20);
    expect(at(a)).toEqual(at(b));
    for (const f of ['wildlife', 'wildlifeHabits', 'wildlifePlan']) expect(readFileSync(join(__dirname, `../../src/gull/game/${f}.ts`), 'utf8')).not.toMatch(/preset|detail/i);
  });

  it('turns the rare finds out afresh each sitting, every one of them in the end, and moves nothing else', () => {
    const w = realTown();
    const m = createMission('free', w, 41);
    const rest = () => m.wildlife.wild.filter((c) => !RARE.some((r) => r.species === c.species)).map((c) => `${c.id} ${c.pos.e} ${c.pos.n}`);
    const before = rest();
    const met = new Set<string>();
    const counts = new Set<number>();
    for (let s = 0; s < 40; s++) {
      m.wildlife.turnOut(s * 7919);
      const here = m.wildlife.creatures.filter((c) => RARE.some((r) => r.species === c.species));
      counts.add(here.length);
      for (const c of here) met.add(c.species);
      if (s < 3) fly(m, 1);
    }
    m.wildlife.turnOut(1);
    expect(m.wildlife.wild.map((c) => c.id)).toHaveLength(new Set(m.wildlife.wild.map((c) => c.id)).size);
    expect(before.length).toBe(rest().length);
    expect(counts.size).toBeGreaterThan(3);
    // The bat is for the files after sunset.
    expect(RARE.map((r) => r.species).filter((x) => !met.has(x))).toEqual(['greater-horseshoe-bat']);
    const dusk = createMission('m6', realTown(), 41);
    let bats = 0;
    for (let s = 0; s < 10; s++) {
      dusk.wildlife.turnOut(s);
      bats += dusk.wildlife.wild.filter((c) => c.species === 'greater-horseshoe-bat').length;
    }
    expect(bats).toBeGreaterThan(0);
  });

  it('stands on its footing, out of every solid, off the roads, the tank’s round and every file’s things', () => {
    const swept = addTankPatrol(realTown()).sweep();
    for (const [k, file] of FILES.entries()) {
      const w = realTown();
      const m = createMission(file, w, 100 + k * 7);
      const wl = m.wildlife;
      expect(wl.wild.length, file).toBeGreaterThan(file === 'm6' ? 25 : 80);
      const keep = [...m.perches, ...m.props, ...m.guards, ...m.items].map((p) => p.pos);
      const off = file === 'free' ? KEEP_OFF_FREE_M : KEEP_OFF_M;
      // And whatever a sitting may turn out, at every haunt it has.
      const every = new Map(wl.wild.map((c) => [c.id, c]));
      for (let i = 0; i < 16; i++) {
        wl.turnOut(i * 104729 + k);
        for (const c of wl.wild) if (!every.has(c.id)) every.set(c.id, c);
      }
      for (const c of every.values()) {
        const t = `${file} ${c.id} ${c.state}`;
        if (FLYERS.has(c.state) || c.trait.habit === 'wheel') {
          for (const s of Object.values(HELI_STATIONS)) expect(Math.hypot(c.pos.e - s.e, c.pos.n - s.n), t).toBeGreaterThan(30);
          continue;
        }
        for (const p of keep) expect(Math.hypot(p.e - c.pos.e, p.n - c.pos.n, p.h - c.pos.h), t).toBeGreaterThanOrEqual(off - 0.01);
        if (c.trait.habit === 'swim') {
          expect(w.isWater(c.pos.e, c.pos.n), t).toBe(true);
          expect(Math.abs(c.pos.h - w.waterLevel), t).toBeLessThan(0.6);
          continue;
        }
        if (c.trait.habit !== 'graze') expect(blocked(w, c.pos.e, c.pos.n, c.pos.h, 0.1), t).toBe(false);
        const foot = w.footAt(c.pos.e, c.pos.n);
        if (c.haunt.on !== 'mark' && c.haunt.on !== 'deck') expect(Math.abs(c.pos.h - foot), t).toBeLessThan(0.05);
        if (c.haunt.on === 'mud') expect(foot, t).toBeGreaterThan(w.waterLevel - 0.03);
        // On the ground, not in the road; on a roof or a wall it is over nothing that drives.
        if (c.haunt.on === 'ground' && c.trait.habit !== 'graze') {
          expect(toRoad(c.pos.e, c.pos.n), t).toBeGreaterThan(2.6);
          expect(swept(c.pos.e, c.pos.n, 0.3), t).toBe(false);
        }
        if (c.trait.habit === 'graze') expect(toRoad(c.pos.e, c.pos.n), t).toBeGreaterThan(2.6);
      }
    }
  });

  it('keeps off the railway, and what soars keeps out of the jets’ height over the river', () => {
    const lines = realTownData().features.railway!.lines.filter((l) => !l.tunnel).map((l) => l.line);
    expect(lines.length).toBeGreaterThan(0);
    for (const seed of [1, 2, 3]) for (const c of createMission('free', realTown(), seed).wildlife.wild) {
      if (c.haunt.on !== 'ground') continue;
      for (const l of lines) for (let i = 1; i < l.length; i++) {
        const [a, b] = [l[i - 1]!, l[i]!];
        const u = Math.max(0, Math.min(1, ((c.pos.e - a[0]) * (b[0] - a[0]) + (c.pos.n - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1)));
        expect(Math.hypot(c.pos.e - a[0] - u * (b[0] - a[0]), c.pos.n - a[1] - u * (b[1] - a[1])), c.id).toBeGreaterThan(2.6);
      }
    }
    for (const h of [...HAUNTS, ...RARE.flatMap((r) => r.at)]) {
      if (h.on !== 'air') continue;
      for (const [e, n, up] of RIVER_PATH) {
        if (Math.hypot(e - h.e, n - h.n) > h.r + 60) continue;
        const top = (h.up ?? 10) + 14;
        const low = h.odn ? h.up! - 6 : h.up!;
        expect(top < up - 6 || low > up + 10, `${h.species} at ${h.e},${h.n}`).toBe(true);
      }
    }
  });

  it('stays where it may for three minutes, and nothing of it stands still for ever', () => {
    const w = realTown();
    const m = createMission('free', w, 9);
    // The gull by the Embankment's gardens, on the wing and out of reach of a cat.
    m.gull.pos = { e: -326, n: 440, h: 12 };
    const wl = m.wildlife;
    const near = wl.wild.filter((c) => Math.hypot(c.pos.e + 326, c.pos.n - 440) < 150);
    expect(near.length).toBeGreaterThan(20);
    const was = new Map(near.map((c) => [c, new Set<string>()]));
    for (let k = 0; k < 180; k++) {
      m.wildlife.step(1 / 60, { gull: { pos: m.gull.pos, vel: m.gull.vel, onFoot: false } });
      fly(m, 1);
      for (const c of near) {
        was.get(c)!.add(`${c.state}:${c.pos.e.toFixed(1)}:${c.head.toFixed(1)}:${c.yaw.toFixed(1)}:${c.phase.toFixed(1)}`);
        if (FLYERS.has(c.state) || c.trait.habit === 'wheel' || c.trait.habit === 'swim' || c.state === 'springing') continue;
        expect(Math.hypot(c.pos.e - c.haunt.e, c.pos.n - c.haunt.n), `${c.id} ${c.state}`).toBeLessThan(c.haunt.r + 14);
        if (c.haunt.on !== 'mark' && c.haunt.on !== 'deck' && c.seen) expect(Math.abs(c.pos.h - w.footAt(c.pos.e, c.pos.n)), `${c.id} ${c.state}`).toBeLessThan(0.36);
      }
    }
    for (const [c, s] of was) expect(s.size, c.id).toBeGreaterThan(1);
  });

  it('gives way to the gull, each in its own way', () => {
    const w = realTown();
    const m = createMission('free', w, 5);
    const wl = m.wildlife;
    const meet = (id: string, d: number, s: number) => {
      const c = wl.wild.find((x) => x.species === id && !FLYERS.has(x.state))!;
      expect(c, id).toBeDefined();
      const from = { ...c.pos };
      const g = { e: c.pos.e + d, n: c.pos.n, h: c.pos.h + 1.5 };
      const seen = new Set<string>();
      for (let i = 0; i < s * 60; i++) {
        wl.step(1 / 60, { gull: { pos: g, vel: { e: 0, n: 0, h: 0 }, onFoot: false } });
        seen.add(c.seen ? c.state : 'gone');
      }
      return { c, seen, moved: Math.hypot(c.pos.e - from.e, c.pos.n - from.n) };
    };
    for (const id of ['house-sparrow', 'pigeon', 'blackbird']) expect(meet(id, 2, 6).seen, id).toContain('flying');
    expect(meet('grey-heron', 8, 6).seen).toContain('flying');
    expect([...meet('rabbit', 4, 8).seen].some((x) => x === 'bolting' || x === 'gone')).toBe(true);
    const cow = m.world.movers.all.find((x) => x.kind === 'beast')!;
    expect(cow).toBeDefined();
  });

  it('has a cat that stalks a gull on its feet, springs, and shoves it: no tumble, nothing dropped, no incident', () => {
    const w = realTown();
    const m = createMission('free', w, 3);
    const wl = m.wildlife;
    const cats = wl.wild.filter((c) => c.trait.habit === 'cat' && c.haunt.on === 'ground');
    expect(cats.length).toBeGreaterThan(1);
    let told = 0;
    const seen = new Set<string>();
    for (const cat of cats) {
      let done = false;
      for (let k = 0; k < 8 && !done; k++) {
        const a = (k * Math.PI) / 4;
        const e = cat.pos.e + Math.sin(a) * 4;
        const n = cat.pos.n + Math.cos(a) * 4;
        if (Math.abs(w.footAt(e, n) - cat.pos.h) > 0.3 || blocked(w, e, n, cat.pos.h, 0.5)) continue;
        const g = { e, n, h: w.footAt(e, n) + 0.3 };
        const before = wl.swipes;
        for (let i = 0; i < 40 * 60 && !done; i++) {
          wl.step(1 / 60, { gull: { pos: g, vel: { e: 0, n: 0, h: 0 }, onFoot: true } });
          seen.add(cat.state);
          if (wl.shove) {
            told++;
            done = true;
            expect(Math.hypot(wl.shove.e, wl.shove.n)).toBeLessThan(2.5);
            expect(wl.shove.h).toBeLessThan(3.5);
          }
        }
        if (wl.swipes === before) break;
      }
      if (told) break;
    }
    expect(told).toBeGreaterThan(0);
    for (const s of ['stalking', 'springing']) expect(seen, s).toContain(s);
    expect(CAT_SPRING_S).toBeGreaterThan(0.2);
  });

  it('has the cruiser’s cat on a deck, not along a gun, over forty sittings', () => {
    const w = realTown();
    const m = createMission('free', w, 1);
    const h = RARE.find((r) => r.species === 'cat-ship')!.at[0]!;
    const broad = (p: { e: number; n: number; h: number }) => {
      for (let k = 0; k < 16; k++) for (const r of [0.15, 0.3, 0.45]) {
        const top = solidTop(w, p.e + Math.sin((k * Math.PI) / 8) * r, p.n + Math.cos((k * Math.PI) / 8) * r);
        expect(Math.abs(top - p.h), `${p.e.toFixed(2)},${p.n.toFixed(2)},${p.h.toFixed(2)}`).toBeLessThan(0.07);
      }
    };
    let about = 0;
    for (let s = 1; s <= 40; s++) {
      m.wildlife.turnOut(s * 7919);
      const cat = m.wildlife.wild.find((c) => c.species === 'cat-ship');
      if (cat) {
        about++;
        broad(cat.pos);
      }
      // And wherever else of its haunt a sitting's draw might have put it.
      const p = findSpot(w, h, new Rng(s), [], 1, () => true);
      expect(p).toBeDefined();
      broad(p!);
    }
    expect(about).toBeGreaterThan(25);
  });

  it('keeps its cats quiet in a lesson and by a file’s own things', () => {
    const w = realTown();
    const m = createMission('free', w, 3);
    const cat = m.wildlife.wild.find((c) => c.trait.habit === 'cat' && c.haunt.on === 'ground')!;
    const g = { e: cat.pos.e + 3, n: cat.pos.n, h: cat.pos.h + 0.3 };
    for (let i = 0; i < 30 * 60; i++) {
      m.wildlife.step(1 / 60, { gull: { pos: g, vel: { e: 0, n: 0, h: 0 }, onFoot: true }, lessons: true });
      expect(['stalking', 'crouching', 'springing']).not.toContain(cat.state);
    }
  });

  it('has its rare finds only some of the time, each in one or two haunts', () => {
    const w = realTown();
    const got = new Map<string, number>();
    const N = 100;
    for (let s = 1; s <= N; s++) {
      const wl = new Wildlife({ world: w, seed: s * 7919, file: 'free' });
      for (const id of new Set(wl.wild.map((c) => c.species))) got.set(id, (got.get(id) ?? 0) + 1);
    }
    for (const r of RARE) {
      expect(r.at.length, r.species).toBeLessThanOrEqual(2);
      const day = r.at.some((h) => h.hours !== 'dusk');
      const f = (got.get(r.species) ?? 0) / N;
      if (!day) expect(f, r.species).toBe(0);
      else expect(Math.abs(f - r.odds), `${r.species} ${f}`).toBeLessThan(0.17);
    }
    // And after sunset what flies then.
    const dark = new Set<string>();
    for (let s = 1; s <= 20; s++) for (const c of new Wildlife({ world: w, seed: s, file: 'm6' }).wild) dark.add(c.species);
    expect(dark).toContain('greater-horseshoe-bat');
    expect(dark).not.toContain('swift');
  });

  it('has every species of the registry somewhere, and a trait for each', () => {
    const planned = new Set([...HAUNTS, ...RARE.flatMap((r) => r.at)].map((h) => h.species));
    for (const h of HERDS) planned.add(h.species);
    for (const s of SPECIES) {
      expect(planned, s.id).toContain(s.id);
      expect(TRAITS[s.id], s.id).toBeDefined();
    }
    for (const f of FILES) expect(WILDLIFE_POLICY[f], f).toBeDefined();
  });

  it('makes movers of the grazing beasts and of nothing else', () => {
    const w = realTown();
    const m = createMission('free', w, 2);
    const beasts = w.movers.all.filter((x) => x.kind === 'beast');
    const grazing = m.wildlife.wild.filter((c: Wild) => c.trait.habit === 'graze');
    expect(beasts.length).toBe(grazing.length);
    expect(grazing.length).toBeGreaterThan(HERDS.length);
    expect(ALIVE_KINDS.has('beast')).toBe(true);
    for (const c of m.wildlife.wild) expect(c.trait.solid !== undefined, c.species).toBe(c.trait.habit === 'graze');
  });

  it('gives the flock species and ages and changes nothing of what it does', () => {
    const run = (without: boolean) => {
      const m = createMission('m1', realTown(), 77);
      if (without) m.wildlife = new Wildlife({ world: m.world, seed: 77, file: '' });
      const out: number[] = [];
      for (let i = 0; i < 40 * 60; i++) {
        m.wildlife.step(1 / 60, { gull: { pos: m.gull.pos, vel: m.gull.vel, onFoot: false } });
        m.flock.update(1 / 60);
        if (i % 30 === 0) for (const g of m.ambient) out.push(g.pos.e, g.pos.n, g.pos.h, g.yaw);
      }
      return out;
    };
    expect(run(false)).toEqual(run(true));
    const ages = { first: 0, second: 0, adult: 0 };
    const kinds = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const g = gullOf(`g${i}`);
      ages[g.age]++;
      kinds.add(g.species);
    }
    expect((ages.first + ages.second) / 1000).toBeGreaterThan(0.27);
    expect((ages.first + ages.second) / 1000).toBeLessThan(0.4);
    expect(kinds.size).toBe(3);
    const m = createMission('m1', realTown(), 77);
    expect(m.ambient.map((g) => m.wildlife.gull(g.id)!.species)).toContain('great-black-backed-gull');
  });

  it('is not in the bake: every mesh of it is named as not solid', () => {
    for (const n of ['fauna', 'gull-flock', 'herd-cattle', 'herd-sheep', 'crowd-things']) expect(notSolid(n), n).toBe(true);
  });
});
