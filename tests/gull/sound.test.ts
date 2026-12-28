import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LADDER, LOOPS, RECIPES, distanceGain, recipeEnd } from '../../src/gull/app/sound/recipes';
import { END_TRACKS, REST, TRACKS, TRACK_NAMES, barSounds, isFileTrack } from '../../src/gull/app/sound/score';
import { PLACES, SCAPE_BEDS, SoundWatch, WATCH_CUES, airCutoff, bedsFor, placeOf, surfaceUnder, type SceneState, type SoundSubject } from '../../src/gull/game/soundscape';
import { FX } from '../../src/gull/app/sound/fx/index';
import { BED_DEFS, TEXTURES, bakeTexture } from '../../src/gull/app/sound/fx/beds';
import { TakeBag, spellFrom, strew, takesKept } from '../../src/gull/app/sound/fx/strew';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { v3 } from '../../src/gull/game/world';

const ROOT = join(__dirname, '../../src/gull');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

/** Every sound name the game's code asks for by a literal: sfx, sound, play, loop and music calls. */
function askedFor(): { oneShots: Map<string, string>; loops: Map<string, string>; music: Map<string, string> } {
  const oneShots = new Map<string, string>();
  const loops = new Map<string, string>();
  const music = new Map<string, string>();
  for (const f of files(ROOT)) {
    const src = readFileSync(f, 'utf8');
    const where = f.slice(ROOT.length + 1);
    // The first argument of each call, and every quoted name in it (so `water ? 'plop' : 'splat'` gives both).
    const names = (fn: string, into: Map<string, string>) => {
      for (const m of src.matchAll(new RegExp(`\\b${fn}\\(\\s*([^,()]*(?:\\([^()]*\\)[^,()]*)*)`, 'g'))) for (const q of m[1]!.matchAll(/'([a-z0-9_]+)'/g)) into.set(q[1]!, where);
    };
    names('(?:sfx|sound|play)', oneShots);
    names('loop', loops);
    names('music', music);
  }
  return { oneShots, loops, music };
}

/** (habitat) Far sounds that last: a wren's song, an owl's hoots, a lark's while up, a wave from its rise to its drain, an engine going by. Heard only through beds. */
const LONG = new Set(['lighter_burst', 'wren', 'owl', 'skylark', 'wave', 'swell_breath', 'launch_far', 'tractor_far', 'wind_gust', 'sam_siren']);

describe('the sound inventory', () => {
  it('finds the names the game asks for', () => {
    const { oneShots, music } = askedFor();
    // A sanity check of the scan itself: the gull's own and the missions' names are found.
    expect([...oneShots.keys()]).toEqual(expect.arrayContaining(['flap', 'land', 'squawk', 'whistle', 'bark', 'tea', 'gust']));
    expect([...music.keys()]).toEqual(expect.arrayContaining(['credits', 'mission', 'chase'])); // (score67) the title's is asked for by `titleFor` (music67.test.ts)
  });

  it('has a recipe for every one-shot the game asks for (none silent)', () => {
    const { oneShots } = askedFor();
    const missing = [...oneShots].filter(([n]) => !RECIPES[n]).map(([n, f]) => `${n} (${f})`);
    expect(missing).toEqual([]);
  });

  it('has a recipe for every cue and bed the soundscape makes, and every bed’s scattered sounds', () => {
    expect(WATCH_CUES.filter((n) => !RECIPES[n])).toEqual([]);
    expect(LADDER.filter((n) => !RECIPES[n])).toEqual([]);
    expect(SCAPE_BEDS.filter((n) => !LOOPS[n])).toEqual([]);
    const { loops } = askedFor();
    expect([...loops.keys()].filter((n) => !LOOPS[n])).toEqual([]);
    for (const [name, l] of Object.entries(LOOPS)) for (const e of l.events ?? []) expect(RECIPES[e.name], `${name} → ${e.name}`).toBeDefined();
    for (const [name, r] of Object.entries(RECIPES)) for (const l of r.layers) if (l.src === 'ref') expect(RECIPES[l.name], `${name} → ${l.name}`).toBeDefined();
  });

  it('(foley) makes every effect as code or, for the music\'s stings and the band, as layers; every bed as code', () => {
    const neither = Object.keys(RECIPES).filter((n) => !FX[n] && !RECIPES[n]!.layers.length);
    expect(neither).toEqual([]);
    expect(Object.keys(FX).filter((n) => !RECIPES[n])).toEqual([]);
    expect(Object.keys(LOOPS).filter((n) => !BED_DEFS[n])).toEqual([]);
    for (const [name, b] of Object.entries(BED_DEFS)) {
      expect(LOOPS[name], name).toBeDefined();
      for (const l of b.layers) expect(TEXTURES[l.tex], `${name} → ${l.tex}`).toBeDefined();
      for (const e of b.events ?? []) expect(FX[e.name], `${name} → ${e.name}`).toBeDefined();
    }
  });

  it('has music for every track the game asks for ("mission" and "chase" are the file’s own bed)', () => {
    const { music } = askedFor();
    const missing = [...music.keys()].filter((n) => n !== 'mission' && n !== 'chase' && !TRACKS[n]);
    expect(missing).toEqual([]);
    for (const f of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'free', 'title', 'results', 'epilogue']) expect(TRACKS[f], f).toBeDefined();
  });

  it('keeps every one-shot inside its stated length, and its layers at a sensible level', () => {
    for (const [name, r] of Object.entries(RECIPES)) {
      expect(recipeEnd(r), name).toBeLessThanOrEqual(r.len + 1e-9);
      // (habitat) A sound that is a whole phrase or a whole wave takes as long as it takes; none is over nine seconds.
      expect(r.len, name).toBeLessThanOrEqual(LONG.has(name) ? 9 : 3.5);
      // The peaks of the layers sounding at once, at most: a bound on the level before the limiter.
      let most = 0;
      for (let t = 0; t <= r.len; t += 0.002) {
        let sum = 0;
        for (const l of r.layers) if (l.src !== 'ref' && t >= (l.at ?? 0) && t <= (l.at ?? 0) + l.a + (l.hold ?? 0) + l.d) sum += l.peak;
        most = Math.max(most, sum);
      }
      expect(most, name).toBeLessThan(1);
    }
  });

  it('keeps every bed’s layers well under a one-shot', () => {
    for (const [name, l] of Object.entries(LOOPS)) {
      const sum = l.layers.reduce((s, x) => s + Math.max(x.gain, x.gainTone ?? 0), 0);
      expect(sum, name).toBeLessThanOrEqual(0.4);
    }
  });

  it('captions every sound that warns of something coming at the gull (the ninth review, Z-14)', () => {
    const warns = ['throw', 'huh', 'alert', 'whistle', 'spotted', 'light_on', 'light_lost', 'src_jet', 'heli_wash', 'src_heli', 'src_seaplane', 'prop_wash', 'gust', 'rung_up_1', 'rung_up_2', 'rung_up_3'];
    for (const name of warns) expect((RECIPES[name] ?? LOOPS[name])?.caption, name).toBeTruthy();
  });

  it('gives every captioned sound a short caption without key letters or exclamation marks', () => {
    for (const r of Object.values(RECIPES)) if (r.caption) expect(r.caption).toMatch(/^[A-Z][a-z ,:-]+$/);
  });

  it('falls away with distance from a full level within the reference distance', () => {
    expect(distanceGain(5, 8)).toBe(1);
    expect(distanceGain(16, 8)).toBeCloseTo(Math.pow(0.5, 1.2));
    expect(distanceGain(400, 8)).toBeLessThan(0.01);
    // A fog signal carries across the river.
    expect(distanceGain(800, RECIPES['fog_signal']!.ref)).toBeGreaterThan(0.4);
  });
});

// ------------------------------------------------------------------ the beds

const scene = (over: Partial<SceneState> = {}): SceneState => ({
  file: 'm1',
  airborne: true,
  airSpeed: 10,
  diving: false,
  height: 20,
  windKn: 8,
  waterNear: 0.5,
  indoors: 'no',
  mist: 0,
  dark: 0,
  alert: 0,
  walkers: 0,
  over: false,
  sources: [],
  ...over,
});
const gainOf = (beds: ReturnType<typeof bedsFor>, name: string) => beds.filter((b) => b.name === name).reduce((s, b) => s + b.gain, 0);

describe('the soundscape', () => {
  it('laps at the water’s edge and murmurs over the town', () => {
    const quay = bedsFor(scene({ waterNear: 0.5, height: 3 }));
    const river = bedsFor(scene({ waterNear: 1, height: 3 }));
    const town = bedsFor(scene({ waterNear: 0 }));
    expect(gainOf(quay, 'bed_water')).toBeGreaterThan(0.5);
    expect(gainOf(river, 'bed_town')).toBe(0);
    expect(gainOf(town, 'bed_town')).toBeGreaterThan(0.5);
    expect(gainOf(town, 'bed_water')).toBe(0);
  });

  it('(the lead, O-80) keeps the water back: no lapping in mid-river or from a roof’s height, only a wash under a low gull', () => {
    // The owner: "the water sounds are too forward". Lapping is the sound of an edge heard from beside it.
    expect(gainOf(bedsFor(scene({ waterNear: 1, height: 3 })), 'bed_water')).toBe(0);
    expect(gainOf(bedsFor(scene({ waterNear: 0.5, height: 20 })), 'bed_water')).toBe(0);
    expect(gainOf(bedsFor(scene({ waterNear: 0.5, shore: 0, height: 3 })), 'bed_water')).toBe(0);
    expect(gainOf(bedsFor(scene({ waterNear: 0.9, shore: 1, height: 3 })), 'bed_water')).toBeGreaterThan(0.5);
    const wash = (windKn: number, height = 5) => gainOf(bedsFor(scene({ waterNear: 1, height, windKn })), 'bed_river');
    expect(wash(14)).toBeGreaterThan(wash(2) * 2);
    expect(wash(2)).toBeLessThan(0.25);
    expect(wash(14, 60)).toBe(0);
    // The scattered laps are quieter than the loops they replace (−14 and −18 dB), and come one at a time.
    for (const e of BED_DEFS['bed_water']!.events ?? []) expect(e.far, e.name).toBeDefined();
    for (const l of BED_DEFS['bed_water']!.layers) expect(l.db).toBeLessThanOrEqual(-26);
  });

  it('(the lead, O-80) makes places differ: the town is where its people are, a wood sounds of leaves, gulls are the harbour’s', () => {
    const street = bedsFor(scene({ waterNear: 0, height: 6, clear: 2, people: 14, built: 0.8, trees: 0 }));
    const lane = bedsFor(scene({ waterNear: 0, height: 60, clear: 2, people: 0, built: 0.4, trees: 0.1 }));
    const wood = bedsFor(scene({ waterNear: 0, height: 110, clear: 10, people: 0, built: 0, trees: 0.9 }));
    expect(gainOf(street, 'bed_town')).toBeGreaterThan(0.5);
    expect(gainOf(lane, 'bed_town')).toBe(0);
    expect(gainOf(wood, 'bed_town')).toBe(0);
    expect(gainOf(wood, 'bed_trees')).toBeGreaterThan(0.3);
    expect(gainOf(street, 'bed_trees')).toBe(0);
    // A hilltop is a hundred metres over the water and ten over its own wood: the wood is heard.
    expect(gainOf(bedsFor(scene({ waterNear: 0, height: 110, clear: 90, trees: 0.9 })), 'bed_trees')).toBeLessThan(gainOf(wood, 'bed_trees') * 0.4);
    const quayGulls = gainOf(bedsFor(scene({ waterNear: 0.5 })), 'bed_gulls');
    expect(gainOf(wood, 'bed_gulls')).toBeLessThan(quayGulls * 0.6);
  });

  it('(the lead, O-80) rings no bell at the moorings: rope on wood, in a breeze, in gusts with quiet between', () => {
    // The owner: "bells constantly dominating the soundtrack". It was a shackle's ring every two seconds near any boat.
    const boats = (windKn: number, height: number) => gainOf(bedsFor(scene({ windKn, height, sources: [{ kind: 'moorings', id: 'moorings', pos: v3(10, 0, 1), speed: 0, visible: true, data: { boats: 8 } }] })), 'bed_halyards');
    expect(boats(12, 5)).toBeGreaterThan(boats(3, 5) * 1.8);
    expect(boats(12, 45)).toBeLessThan(boats(12, 5) * 0.25);
    const h = BED_DEFS['bed_halyards']!.events!.find((e) => e.name === 'halyard')!;
    expect(h.spell).toBeDefined();
    expect(h.toneMin).toBeGreaterThanOrEqual(0.25);
    expect((h.every[0] + h.every[1]) / 2).toBeGreaterThan(3);
    // Every bed's calls that go on and on have their silences, or come seldom.
    for (const [name, b] of Object.entries(BED_DEFS)) {
      if (name.startsWith('src_') || name.startsWith('bed_boots')) continue;
      for (const e of b.events ?? []) {
        const mean = (e.every[0] + e.every[1]) / 2;
        expect(e.spell !== undefined || mean >= 1.5, `${name} → ${e.name}: every ${mean} s for ever`).toBe(true);
      }
    }
    for (const e of BED_DEFS['src_buoy']!.events ?? []) expect((e.every[0] + e.every[1]) / 2, 'the boom’s bell').toBeGreaterThan(12);
  });

  it('(habitat) gives each kind of place its own bed, silent in the others', () => {
    const calm = { file: 'free', waterNear: 0, shore: 0, people: 0, built: 0, trees: 0, clear: 5, height: 40 };
    const all: Record<string, string> = { bed_gardens: 'built', bed_wood: 'trees', bed_fields: 'field', bed_creek: 'mud', bed_surf: 'surf' };
    for (const [bed, sense] of Object.entries(all)) {
      for (const other of Object.values(all)) {
        const g = gainOf(bedsFor(scene({ ...calm, height: 10, [other]: 1, ...(other === 'mud' ? { bare: 1 } : {}) })), bed);
        if (other === sense) expect(g, `${bed} where there is ${other}`).toBeGreaterThan(0.6);
        else expect(g, `${bed} where there is ${other}`).toBeLessThan(0.05);
      }
    }
    // Birds sleep; the owl does not.
    const wood = (dark: number) => bedsFor(scene({ ...calm, trees: 1, dark }));
    expect(gainOf(wood(1), 'bed_wood')).toBe(0);
    expect(gainOf(wood(1), 'bed_night')).toBeGreaterThan(0.6);
    expect(gainOf(wood(0), 'bed_night')).toBe(0);
    // File 5's dawn chorus is File 5's.
    expect(gainOf(bedsFor(scene({ file: 'm5', mist: 0.7 })), 'bed_dawn')).toBeGreaterThan(0.5);
    expect(gainOf(bedsFor(scene({ mist: 0.7 })), 'bed_dawn')).toBe(0);
    // None of it below decks or once it is over.
    for (const over of [{ indoors: 'steel' as const }, { over: true }]) for (const b of Object.keys(all)) expect(gainOf(bedsFor(scene({ ...calm, trees: 1, built: 1, ...over })), b), b).toBeLessThan(0.15);
  });

  it('(habitat) murmurs by the ratio of the crowd: none for two, more in a street than a lane, most on the Embankment', () => {
    const town = (people: number) => gainOf(bedsFor(scene({ waterNear: 0, height: 4, clear: 0, people })), 'bed_town');
    expect(town(1)).toBe(0);
    expect(town(6)).toBeLessThan(town(14) * 0.75);
    expect(town(14)).toBeLessThan(town(80) * 0.75);
  });

  it('(habitat) scatters everything in spells and from a distance, rings nothing, and has takes enough', () => {
    // Beds with a source of their own are as far off as it is; a hull and a search are close by.
    const near = new Set(['bed_hull', 'bed_search', 'bed_fog', 'bed_boots', 'bed_boots_steel', 'bed_rigging', 'bed_towers', 'bed_yard', 'bed_station', 'bed_post']);
    for (const [name, b] of Object.entries(BED_DEFS)) {
      if (name.startsWith('src_')) continue;
      for (const e of b.events ?? []) {
        const what = `${name} → ${e.name}`;
        expect(/bell|buoy|chime|clank|glock/.test(e.name), `${what}: no bell in a bed`).toBe(false);
        if (near.has(name)) continue;
        const mean = (e.every[0] + e.every[1]) / 2;
        if (!(name === 'bed_mud' && e.name === 'drip')) expect(e.far, `${what}: from how far`).toBeDefined();
        // Quicker than one in five seconds, it has its silences, but for water and mud, which do go on.
        if (mean < 5 && !/^(lap|lap_hull|mud_pop|drip)$/.test(e.name)) expect(e.spell, `${what}: every ${mean} s for ever`).toBeDefined();
        expect(FX[e.name]!.takes ?? 1, `${what}: takes`).toBeGreaterThanOrEqual(mean < 6 ? 8 : 4);
      }
    }
  });

  it('(habitat) a creature that calls stays where it is through its spell as the gull turns, and the next is elsewhere', () => {
    const e = BED_DEFS['bed_gardens']!.events!.find((x) => x.name === 'blackbird')!;
    const r = rng(7);
    let sp = spellFrom(e, 0, r, true);
    const where = new Set<number>();
    for (let i = 0; i < 12; i++) {
      sp = spellFrom(e, sp.until, r, false, sp.on);
      if (!sp.on) continue;
      where.add(Math.round(sp.bearing * 10));
      const heard = Array.from({ length: 6 }, () => strew(e, sp, 0, r)[0]!);
      const turned = strew(e, sp, Math.PI, r)[0]!;
      const pans = heard.map((x) => x.pan);
      expect(Math.max(...pans) - Math.min(...pans)).toBeLessThan(0.25);
      expect(turned.pan).toBeCloseTo(-pans[0]!, 0);
      const rates = heard.map((x) => x.rate);
      expect(Math.max(...rates) / Math.min(...rates)).toBeLessThan(1.025);
      const levels = heard.map((x) => x.gainDb);
      expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(1.2);
    }
    expect(where.size).toBeGreaterThan(3);
  });

  it('(habitat) plays every other take before any comes round again soon', () => {
    const bag = new TakeBag();
    const r = rng(3);
    const seen: number[] = [];
    for (let i = 0; i < 400; i++) seen.push(bag.next('x', 8, r));
    for (let i = 4; i < seen.length; i++) expect(seen.slice(i - 4, i)).not.toContain(seen[i]);
    expect(new Set(seen).size).toBe(8);
    expect(bag.next('one', 1, r)).toBe(0);
  });

  it('walks a man’s eight steps on eight different boots (the ninth review, Z-21)', () => {
    // The beds walk a man two to eight steps at 0.42 s and more: with twelve takes and six kept out, the seventh step
    // could be the first again, under three seconds on. Eight are kept out now, and four are left to choose from.
    const takes = FX.boot!.takes!;
    expect(takes).toBeGreaterThanOrEqual(12);
    const kept = takesKept(takes);
    expect(kept).toBeGreaterThanOrEqual(8);
    expect(takes - kept).toBeGreaterThanOrEqual(4);
    const longest = Math.max(...Object.values(BED_DEFS).flatMap((b) => b.events ?? []).filter((e) => e.name === 'boot').map((e) => e.burst?.[1] ?? 1));
    expect(longest).toBeLessThanOrEqual(kept);
    const bag = new TakeBag();
    const r = rng(9);
    const seen: number[] = [];
    for (let i = 0; i < 600; i++) seen.push(bag.next('boot', takes, r));
    for (let i = kept; i < seen.length; i++) expect(seen.slice(i - kept, i)).not.toContain(seen[i]);
    expect(new Set(seen).size).toBe(takes);
    // The order is no round: each take is followed by several others in turn.
    const after = new Map<number, Set<number>>();
    for (let i = 1; i < seen.length; i++) after.set(seen[i - 1]!, (after.get(seen[i - 1]!) ?? new Set()).add(seen[i]!));
    for (const [, next] of after) expect(next.size).toBeGreaterThanOrEqual(3);
    // Small sets keep the old rule: half.
    expect([1, 3, 4, 6, 8].map(takesKept)).toEqual([0, 1, 2, 3, 4]);
  });

  it('(habitat) bakes nothing into the town’s murmur that an ear could know again', () => {
    // Its level over any half second keeps within 5.5 dB of the whole: no word, step or door in it.
    const t = bakeTexture('murmur');
    const w = Math.round(0.1 * t.sr);
    for (const c of t.chans) {
      const rms = (a: number, b: number) => Math.sqrt(c.subarray(a, b).reduce((s, x) => s + x * x, 0) / (b - a));
      const whole = rms(0, c.length);
      let most = 0;
      for (let i = 0; i + 5 * w < c.length; i += w) most = Math.max(most, rms(i, i + 5 * w));
      expect(20 * Math.log10(most / whole)).toBeLessThan(5.5);
    }
  });

  it('follows the wind speed, and the airspeed and the dive', () => {
    const calm = bedsFor(scene({ windKn: 2 })).find((b) => b.name === 'bed_wind')!;
    const gale = bedsFor(scene({ windKn: 34 })).find((b) => b.name === 'bed_wind')!;
    expect(gale.gain).toBeGreaterThan(calm.gain * 2);
    expect(gale.tone!).toBeGreaterThan(calm.tone!);
    const slow = bedsFor(scene({ airSpeed: 6 })).find((b) => b.name === 'bed_air')!;
    const dive = bedsFor(scene({ airSpeed: 22, diving: true })).find((b) => b.name === 'bed_air')!;
    expect(dive.gain).toBeGreaterThan(slow.gain);
    expect(dive.tone!).toBeGreaterThan(slow.tone!);
    expect(bedsFor(scene({ airborne: false })).some((b) => b.name === 'bed_air')).toBe(false);
  });

  it('puts a gale in the rigging and a howl over the river, and only then', () => {
    expect(gainOf(bedsFor(scene({ windKn: 10 })), 'bed_rigging')).toBe(0);
    expect(gainOf(bedsFor(scene({ windKn: 32 })), 'bed_rigging')).toBeGreaterThan(0.3);
    expect(gainOf(bedsFor(scene({ windKn: 32 })), 'bed_gale')).toBeGreaterThan(0.5);
  });

  it('is quieter below decks: the hull hums, the weather is shut out, the air is muffled', () => {
    const below = bedsFor(scene({ file: 'm4', indoors: 'steel' }));
    expect(gainOf(below, 'bed_hull')).toBeGreaterThan(0.5);
    expect(gainOf(below, 'bed_wind')).toBeLessThan(gainOf(bedsFor(scene({ file: 'm4' })), 'bed_wind') * 0.2);
    expect(airCutoff(scene({ indoors: 'steel' }))).toBeLessThan(1000);
  });

  it('muffles everything in the mist and sounds a fog signal', () => {
    expect(airCutoff(scene({ mist: 0.8 }))).toBeLessThan(airCutoff(scene()) / 3);
    expect(gainOf(bedsFor(scene({ file: 'm5', mist: 0.8 })), 'bed_fog')).toBeGreaterThan(0.5);
    expect(gainOf(bedsFor(scene({ file: 'm5', mist: 0 })), 'bed_fog')).toBe(0);
  });

  it('has File 3’s mud and search, low over the Boat Float', () => {
    const low = bedsFor(scene({ file: 'm3', height: 2 }));
    expect(gainOf(low, 'bed_mud')).toBeGreaterThan(0.3);
    expect(gainOf(low, 'bed_search')).toBeGreaterThan(0.3);
    expect(gainOf(bedsFor(scene({ file: 'm1', height: 2 })), 'bed_mud')).toBe(0);
  });

  it('places the set pieces where they are, and runs them with their speed', () => {
    const at = v3(10, 20, 0);
    const src = (kind: string, speed: number, data: Record<string, unknown> = {}) => ({ kind, id: kind, pos: at, speed, visible: true, data });
    const beds = bedsFor(scene({ sources: [src('submarine', 0), src('floating_bridge', 1.1), src('dmu', 0), src('launch', 2), src('searchlight', 0, { on: true }), src('boom', 0)] }));
    const by = (n: string) => beds.find((b) => b.name === n)!;
    for (const n of ['src_sub', 'src_paddles', 'src_diesel', 'src_launch', 'src_motor', 'src_buoy']) expect(by(n).at, n).toEqual(at);
    expect(by('src_paddles').tone).toBeCloseTo(1);
    expect(by('src_diesel').tone).toBe(0);
    expect(beds.some((b) => b.name === 'src_boom')).toBe(false);
    expect(bedsFor(scene({ sources: [src('searchlight', 0, { on: false })] })).some((b) => b.name === 'src_motor')).toBe(false);
    expect(bedsFor(scene({ sources: [{ ...src('dmu', 0), visible: false }] })).some((b) => b.name === 'src_diesel')).toBe(false);
  });

  it('falls nearly silent at the end, on purpose', () => {
    const live = bedsFor(scene({ windKn: 30 }));
    const end = bedsFor(scene({ windKn: 30, over: true }));
    const total = (b: typeof live) => b.reduce((s, x) => s + x.gain, 0);
    expect(total(end)).toBeLessThan(total(live) * 0.3);
    expect(end.some((b) => b.name === 'bed_gulls')).toBe(false);
  });
});

// ------------------------------------------------------------------ watching the game

function bedsScene(): SceneState {
  return { file: 'free', airborne: true, airSpeed: 10, diving: false, height: 20, windKn: 8, waterNear: 0.5, indoors: 'no', mist: 0, dark: 0, alert: 0, walkers: 0, over: false, sources: [] };
}

/** A mission-shaped stand-in: a quay at 3 m ODN west of e = 0, water (0.5 m) east, a 12 m roof at e < −50. */
function subject(over: Partial<SoundSubject> = {}): SoundSubject & { gull: SoundSubject['gull']; alert: { level: number; toppedOut: boolean } } {
  const ground = (e: number) => (e < -50 ? 12 : e < 0 ? 3 : -4);
  return {
    id: 'm1',
    completed: false,
    gull: { pos: v3(-10, 0, 3), vel: v3(), mode: 1, airSpeed: 10, diving: false, walkPhase: 0, wind: v3(3, 0, 0) },
    world: {
      waterLevel: 0.5,
      rooms: [],
      isWater: (e) => e >= 0,
      groundAt: (e) => (e < -50 ? 3 : ground(e)),
      surfaceAt: (e) => ({ h: Math.max(ground(e), 0.5), water: e >= 0 }),
      windSpec: { speed: 5 },
    },
    guards: [],
    props: [],
    alert: { level: 0, toppedOut: false },
    darkness: () => undefined,
    visibility: () => undefined,
    ...over,
  };
}

describe('the sound watch', () => {
  it('gives each rung of the ladder its own cue, up and down', () => {
    const w = new SoundWatch();
    const m = subject();
    const names: string[] = [];
    for (const level of [0, 1, 2, 3, 2, 1, 0]) {
      m.alert.level = level;
      names.push(...w.step(m, 0.1).cues.map((c) => c.name).filter((n) => n.startsWith('rung')));
    }
    expect(names).toEqual(['rung_up_1', 'rung_up_2', 'rung_up_3', 'rung_down_2', 'rung_down_1', 'rung_down_0']);
    m.alert.toppedOut = true;
    expect(w.step(m, 0.1).cues.map((c) => c.name)).toContain('rung_top');
  });

  it('hears the gull’s feet on what it stands on', () => {
    const at = (e: number, h: number) => {
      const m = subject();
      m.gull.mode = 0;
      m.gull.pos = v3(e, 0, h);
      return surfaceUnder(m);
    };
    expect(at(-60, 12)).toBe('roof');
    expect(at(-10, 3)).toBe('quay');
    const mud = subject({ world: { ...subject().world, surfaceAt: () => ({ h: 0.9, water: false }), groundAt: () => 0.9 } });
    mud.gull.pos = v3(-5, 0, 0.9);
    expect(surfaceUnder(mud)).toBe('mud');
    const hull = subject({ id: 'm4', world: { ...subject().world, rooms: [{ id: 'mess', name: 'the mess', e: -10, n: 0, yaw: 0, halfLen: 5, halfWid: 2, h0: 2, h1: 5 }] } });
    hull.gull.pos = v3(-10, 0, 3);
    expect(surfaceUnder(hull)).toBe('steel');
    // Walking: a step each half cycle, named for the surface.
    const w = new SoundWatch();
    const m = subject();
    m.gull.mode = 0;
    m.gull.vel = v3(1, 0, 0);
    const steps: string[] = [];
    for (let i = 0; i < 20; i++) {
      m.gull.walkPhase += 0.1 * 13;
      steps.push(...w.step(m, 0.1).cues.map((c) => c.name).filter((n) => n.startsWith('step')));
    }
    expect(steps.length).toBeGreaterThan(5);
    expect(new Set(steps)).toEqual(new Set(['step_quay']));
  });

  it('hears crates landing, the hatch, a train come in and go, a ferry leave, and the light let go', () => {
    const w = new SoundWatch();
    const stores = { id: 'stores', kind: 'stores', pos: v3(0, 0, 1), data: { n: 24 } as Record<string, unknown> };
    const sub = { id: 's197', kind: 'submarine', pos: v3(0, 0, 0), data: { hatch: true } as Record<string, unknown> };
    const train = { id: 'dmu', kind: 'dmu', pos: v3(0, 0, 5), data: {} as Record<string, unknown> };
    const halt = { id: 'halt', kind: 'halt', pos: v3(0, 50, 5), data: {} };
    const ferry = { id: 'launch', kind: 'launch', pos: v3(100, 0, 0), data: {} as Record<string, unknown> };
    const light = { busyWith: '' };
    const m = subject({ props: [stores, sub, train, halt, ferry], light });
    const run = (n = 1): string[] => {
      const out: string[] = [];
      for (let i = 0; i < n; i++) out.push(...w.step(m, 0.1).cues.map((c) => c.name));
      return out;
    };
    run();
    // The train running in, and the ferry at her berth.
    const heard: string[] = [];
    for (let i = 0; i < 30; i++) {
      train.pos = v3(train.pos.e + (i < 20 ? 0.8 : 0), 0, 5);
      heard.push(...run());
    }
    expect(heard).toContain('train_brakes');
    expect(heard).toContain('station_bell');
    for (let i = 0; i < 10; i++) {
      train.pos = v3(train.pos.e + 0.8, 0, 5);
      ferry.pos = v3(ferry.pos.e, ferry.pos.n + 0.2, 0);
      heard.push(...run());
    }
    expect(heard.filter((n) => n === 'train_horn').length).toBeGreaterThanOrEqual(1);
    expect(heard).toContain('ferry_signal');
    stores.data = { n: 23 };
    expect(run()).toEqual(expect.arrayContaining(['crate_land']));
    sub.data = { hatch: false };
    expect(run()).toContain('hatch');
    light.busyWith = 'gull';
    run();
    light.busyWith = '';
    expect(run()).toContain('light_lost');
  });

  it('describes the scene: water about, mist, below decks, walkers', () => {
    const w = new SoundWatch();
    const m = subject({ visibility: () => 200, guards: [{ pos: v3(-5, 0, 3), moving: true, civilian: false }, { pos: v3(-5, 0, 3), moving: true, civilian: true }] });
    m.gull.pos = v3(5, 0, 2);
    const s = w.step(m, 0.1).scene;
    expect(s.waterNear).toBeGreaterThan(0.5);
    expect(s.mist).toBeCloseTo(0.8);
    expect(s.walkers).toBe(1);
    expect(s.indoors).toBe('no');
  });

  it('(foley) hears the gull take off, tumble, and come down on what is under it', () => {
    const w = new SoundWatch();
    const m = subject();
    m.gull.mode = 0;
    w.step(m, 0.1);
    m.gull.mode = 1;
    expect(w.step(m, 0.1).cues.map((c) => c.name)).toContain('takeoff');
    m.gull.mode = 3;
    expect(w.step(m, 0.1).cues.map((c) => c.name)).toContain('tumble');
    m.gull.mode = 1;
    w.step(m, 0.1);
    m.gull.mode = 0;
    expect(w.step(m, 0.1).cues.map((c) => c.name)).toContain('step_quay');
  });

  it('(foley) hears the road near the gull, the moorings about it, and the places with a life of their own', () => {
    const w = new SoundWatch();
    const car = { kind: 'car', solid: true, pose: { e: -20, n: 0, h: 3 }, vel: v3(8, 0, 0), id: 'road:1:a' };
    const boat = { kind: 'boat', solid: true, pose: { e: 30, n: 0, h: 0.5 }, vel: v3(), id: 'moor:1' };
    const far = { kind: 'car', solid: true, pose: { e: -500, n: 0, h: 3 }, vel: v3(8, 0, 0), id: 'road:2:b' };
    const m = subject({ world: { ...subject().world, movers: { all: [car, boat, far], driver: () => undefined } } });
    const { scene } = w.step(m, 0.1);
    const beds = bedsFor(scene);
    expect(beds.filter((b) => b.name === 'src_road').map((b) => b.key)).toEqual(['road:road:1:a']);
    expect(beds.some((b) => b.name === 'bed_halyards')).toBe(true);
    const post = PLACES.find((p) => p.kind === 'post')!;
    const m2 = subject();
    m2.gull.pos = v3(post.pos.e + 10, post.pos.n, 5);
    expect(bedsFor(new SoundWatch().step(m2, 0.1).scene).some((b) => b.name === 'bed_post')).toBe(true);
  });

  it('(foley) names the place for the hall: steel, stone, a street, the open', () => {
    const base = bedsScene();
    expect(placeOf({ ...base, indoors: 'steel' })).toBe('hull');
    expect(placeOf({ ...base, indoors: 'room' })).toBe('stone');
    expect(placeOf({ ...base, height: 6, waterNear: 0 })).toBe('street');
    expect(placeOf({ ...base, height: 40, waterNear: 0 })).toBe('open');
    expect(placeOf({ ...base, height: 6, waterNear: 0.8 })).toBe('open');
  });

  it('is deterministic: the same game gives the same sound', () => {
    const run = () => {
      const w = new SoundWatch();
      const m = subject();
      const out: string[] = [];
      for (let i = 0; i < 30; i++) {
        m.alert.level = Math.floor(i / 8) % 3;
        m.gull.mode = 0;
        m.gull.vel = v3(1, 0, 0);
        m.gull.walkPhase += 1.3;
        const r = w.step(m, 0.1);
        out.push(JSON.stringify(r.cues), JSON.stringify(bedsFor(r.scene)));
      }
      return out.join('|');
    };
    expect(run()).toBe(run());
  });
});

// ------------------------------------------------------------------ the music (agent maestro: more in music.test.ts)

describe('the music', () => {
  it('(O-78) is punctuation: a file’s cue plays once, the title once and then rests, the endings once; trouble and a band play on', () => {
    for (const name of TRACK_NAMES) {
      const t = TRACKS[name]!;
      const barS = t.seconds / t.bars;
      const sounding = (tension: number, band: boolean) => {
        const out: boolean[] = [];
        for (let bar = 0; bar < 2000; bar++) out.push(barSounds(name, bar, tension, band));
        return out;
      };
      const calm = sounding(0, false);
      // It opens with its cue, whole.
      expect(calm.slice(0, t.bars).every(Boolean), name).toBe(true);
      if (name === 'folk') {
        // The bandstand's band plays on: it stands in the scene.
        expect(calm.every(Boolean), name).toBe(true);
        continue;
      }
      if (isFileTrack(name) || END_TRACKS.includes(name)) {
        // Once, and never again of itself.
        expect(calm.slice(t.bars).some(Boolean), name).toBe(false);
      } else {
        // The title: every rest at least the stated seconds, and the tune back at its top.
        let rest = 0;
        for (let bar = t.bars; bar < calm.length; bar++) {
          if (!calm[bar]) {
            rest++;
            continue;
          }
          if (rest) {
            expect(rest * barS, `${name} rest before bar ${bar}`).toBeGreaterThanOrEqual(REST.title);
            expect(bar % (t.bars + rest), name).toBe(0);
          }
          rest = 0;
        }
        expect(calm.filter(Boolean).length / calm.length, name).toBeLessThan(0.45);
      }
      // With the ladder up, or a band standing in the scene, a file plays on.
      if (isFileTrack(name)) {
        expect(sounding(1, false).every(Boolean), name).toBe(true);
        expect(sounding(0, true).every(Boolean), name).toBe(true);
      }
    }
  });
});
