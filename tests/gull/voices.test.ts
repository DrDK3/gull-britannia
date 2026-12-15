/**
 * Voices in the scene (voices.ts) and a file's own beats (beats.ts): who speaks, in whose words, and when.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BEATS_NOT_YET } from '../../src/gull/game/beats';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { Mission2 } from '../../src/gull/game/m2';
import { MarchState } from '../../src/gull/game/parade';
import type { Mission, MissionEvent } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { M1_STORY, M2_STORY, STORY, FILE_IDS, line, pool, tagOf } from '../../src/gull/game/story';
import { v3, type V3 } from '../../src/gull/game/world';
import { flightHooks, unseenRoute } from './m1pilot';
import { m1World } from './m1world';

const DT = 1 / 60;
type Radio = Extract<MissionEvent, { type: 'radio' }>;

function steps(m: Mission, seconds: number, each?: (i: number) => void, out: MissionEvent[] = []): MissionEvent[] {
  for (let i = 0; i < seconds * 60; i++) {
    each?.(i);
    m.step(DT, NO_CONTROLS);
    out.push(...m.takeEvents());
  }
  return out;
}
const radios = (ev: MissionEvent[]) => ev.filter((e): e is Radio => e.type === 'radio');
const stand = (m: Mission, at: V3) => m.gull.spawn(at, 0);

describe('voices in the scene', () => {
  it('Private Borovsky, near enough to hear, says his own calm lines and does not repeat himself', () => {
    const m = new Mission1(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    stand(m, v3(m.sentry.pos.e + 8, m.sentry.pos.n + 14, m.sentry.pos.h));
    steps(m, 240);
    const his = n.voices.said.filter((s) => s.who === 'borovsky');
    expect(his.length).toBeGreaterThanOrEqual(2);
    const calm = pool('m1', 'borovsky').calm;
    for (const s of his) expect(calm).toContain(s.text);
    for (let i = 1; i < his.length; i++) expect(his.slice(Math.max(0, i - 4), i).map((s) => s.text)).not.toContain(his[i]!.text);
    // Nobody speaks more often than every CHATTER_MIN seconds.
    for (let i = 1; i < n.voices.said.length; i++) expect(n.voices.said[i]!.t - n.voices.said[i - 1]!.t).toBeGreaterThanOrEqual(10);
  });

  it('nobody speaks to an empty sky: no one in earshot, no remark', () => {
    const m = new Mission1(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    // The west end of the nest roof: the nest itself is at the roof's corner nearest the Embankment, in earshot of the
    // clerk on his bench (review 3, T-1), and he talks to it.
    stand(m, v3(-335, 298, m.world.cellTop(-335, 298) + 0.35));
    steps(m, 120);
    expect(n.voices.said).toEqual([]);
  });

  it('File 2: Borovsky with his brush and Mr Widger in the crowd have File 2’s words', () => {
    const m = new Mission2(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    const b = m.npcs.find((x) => x.id === 'borovsky')!;
    stand(m, v3(b.pos.e + 6, b.pos.n, b.pos.h));
    const ev = steps(m, 120);
    expect(n.voices.said.some((s) => s.who === 'borovsky' && pool('m2', 'borovsky').calm.includes(s.text))).toBe(true);
    // Mother points him out once.
    expect(radios(ev).filter((r) => r.text === line('m2.borovsky'))).toHaveLength(1);
  });
});

describe('the file’s own beats', () => {
  it('File 2: the Wing speak under their own names, as flavour, at the first strike and not before (U-3)', () => {
    const m = new Mission2(m1World()).init();
    new Narrator(m).attach();
    m.start();
    const roost = m.roostPerch.pos;
    const wingOf = (ev: MissionEvent[]) => radios(ev).filter((r) => ['Gristle', 'Mrs Wimbush', 'Old Nelson', 'The Padre'].includes(r.speaker));
    // On their roof among the orders: nothing yet.
    expect(wingOf(steps(m, 2, (i) => i === 0 && stand(m, roost)))).toEqual([]);
    // The first hit of the run.
    const ev = steps(m, 2, (i) => {
      if (i === 0) m.stats.hitsByTarget['marcher'] = 1;
    });
    const wing = wingOf(ev);
    expect(wing.map((r) => r.speaker)).toEqual(['Gristle', 'Mrs Wimbush', 'Old Nelson', 'The Padre']);
    for (const r of wing) expect(r.priority).toBe('flavour');
  });

  it('File 2: after Mother’s line on a miss, Gristle’s; after a break, Nelson’s and Mrs Wimbush’s', () => {
    const m = new Mission2(m1World()).init();
    new Narrator(m).attach();
    m.start();
    // (Lines that teach wait in the mission for room on the radio, U-3: a minute lets them all through.)
    const ev = steps(m, 60, (i) => {
      if (i === 10) m.sayLine('m2.miss');
      if (i === 60) m.sayLine('m2.broken');
    });
    const texts = radios(ev).map((r) => `${r.speaker}: ${r.text}`);
    const at = (s: string) => texts.indexOf(s);
    expect(at(`Gristle: ${line('m2.miss', 1)}`)).toBeGreaterThan(at(`Mother: ${line('m2.miss')}`));
    expect(at(`Old Nelson: ${line('m2.broken', 1)}`)).toBeGreaterThan(at(`Mother: ${line('m2.broken')}`));
    expect(at(`Mrs Wimbush: ${line('m2.broken', 2)}`)).toBeGreaterThan(-1);
  });

  it('File 2: the Marshal laughs at a hit on his greatcoat, and only the Adjutant remarks on it', () => {
    const m = new Mission2(m1World()).init();
    new Narrator(m).attach();
    m.start();
    const gen = m.general.pos;
    const ev = steps(m, 2, (i) => i === 0 && m.spawnPoop(v3(gen.e - 2.6, gen.n, gen.h + 2), v3(12, 0, 0)));
    expect(m.marshalHits.leader).toBe(1);
    expect(m.general.speech?.text).toBe('Ha.');
    expect(m.voronova.speech?.text).toContain('The Marshal laughed');
    // (W-10) Mother's remark is said in its turn: the opening's second line may be moot, so it is still in the
    // mission's hands, and what is said after it waits behind it.
    steps(m, 12, undefined, ev);
    expect(radios(ev).map((r) => r.text)).toContain(line('m2.marshal_hit'));
  });

  it('File 1, flown: the courier named, the Wing on the roof, and the first chip as ammunition', () => {
    let n: Narrator | undefined;
    flightHooks.onBegin = (m) => (n = new Narrator(m).attach());
    try {
      const f = unseenRoute(m1World());
      expect(f.p.results?.outcome).toBe('complete');
      expect(n!.beats.played).toEqual(expect.arrayContaining(['m1.courier', 'm1.food_is_ammunition']));
      const said = radios(f.p.events).map((r) => r.text);
      expect(said).toContain(line('m1.courier'));
    } finally {
      flightHooks.onBegin = undefined;
    }
  });

  it('File 1: the whitewash twenty seconds after the sentry is tagged', () => {
    const m = new Mission1(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    m.skipTutorial();
    const ev = steps(m, 25, (i) => {
      if (i === 30) {
        m.sentry.tagged = true;
        m.completeObjective('scout');
      }
    });
    const ww = radios(ev).find((r) => r.text === line('m1.whitewash'));
    expect(ww).toBeDefined();
    expect(n.beats.played).toContain('m1.whitewash');
  });

  it('lists the beats of Files 1 and 2 it cannot play yet, each with a reason', () => {
    const ids = new Set([...M1_STORY.radio, ...M2_STORY.radio].map((b) => b.id));
    for (const [id, why] of Object.entries(BEATS_NOT_YET)) {
      expect(ids.has(id), id).toBe(true);
      expect(why.length).toBeGreaterThan(10);
    }
    expect(tagOf('gristle')).toBe('Gristle');
  });
});

describe('No. 4 Section', () => {
  it('File 1: Private Lapin whitewashing in the lane and the Starshina with his mug, each in his own words', () => {
    const m = new Mission1(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    const lapin = m.npcs.find((x) => x.id === 'lapin')!;
    const filin = m.npcs.find((x) => x.id === 'filin')!;
    expect(lapin.anim).toBe('scrub');
    stand(m, v3(lapin.pos.e + 2, lapin.pos.n + 3, lapin.pos.h + 1));
    const ev = steps(m, 600);
    const said = (who: string) => n.voices.said.filter((s) => s.who === who);
    expect(said('lapin').length).toBeGreaterThan(0);
    for (const s of said('lapin')) expect(Object.values(pool('m1', 'lapin')).flat()).toContain(s.text);
    for (const s of said('filin')) expect(Object.values(pool('m1', 'filin')).flat()).toContain(s.text);
    // Mother names the section once, near them.
    expect(radios(ev).filter((r) => r.text === line('m1.section'))).toHaveLength(1);
    expect(filin.speech === undefined || typeof filin.speech.text === 'string').toBe(true);
  });

  it('File 2: near the column, the song goes verse by verse, call and answer, until the Starshina stops it', () => {
    const m = new Mission2(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    const lapin = m.marchers.find((x) => x.id === 'marcher-2-1')!;
    const heard = new Set<string>();
    steps(m, 200, () => {
      const p = lapin.pos;
      m.gull.pos.e = p.e + 6;
      m.gull.pos.n = p.n + 6;
      m.gull.pos.h = p.h + 8;
      for (const mm of m.marchers) if (mm.speech) heard.add(`${mm.id}: ${mm.speech.text}`);
    });
    expect(n.beats.played).toContain('m2.song');
    const song = STORY.m2.radio.find((b) => b.id === 'm2.song')!.lines;
    expect(heard.has(`marcher-2-1: ${song[0]!.text}`)).toBe(true);
    // The answer is the chorus: said by the men without names.
    expect([...heard].some((h) => h.endsWith(song[1]!.text) && !h.startsWith('marcher-2-1') && !h.startsWith('marcher-1-'))).toBe(true);
    expect(heard.has(`marcher-1-2: ${song[12]!.text}`)).toBe(true);
  });

  it('File 2: after a break the section re-forms in its own style, a line at a time, and salutes in a wave', () => {
    const m = new Mission2(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    steps(m, 1);
    for (const mm of m.marchers) mm.reform();
    const lapin = m.marchers.find((x) => x.id === 'marcher-2-1')!;
    const lines = STORY.m2.radio.find((b) => b.id === 'm2.re_formed')!.lines;
    let one = false;
    let saluted = false;
    steps(m, 20, () => {
      if (lapin.speech?.text === lines[1]!.text) one = true;
      if (m.marchers.some((x) => x.state === MarchState.Reform && x.anim === 'salute')) saluted = true;
    });
    expect(n.beats.played).toContain('m2.re_formed');
    expect(one).toBe(true);
    expect(saluted).toBe(true);
  });

  it('every beat of every file is played by something in the game, or listed as not yet with a reason', () => {
    const dir = new URL('../../src/gull/game/', import.meta.url);
    const src = readdirSync(dir)
      .filter((f) => f.endsWith('.ts'))
      .map((f) => readFileSync(new URL(f, dir), 'utf8'))
      .join('\n');
    for (const f of FILE_IDS) {
      for (const b of STORY[f].radio) expect(src.includes(`'${b.id}'`) || b.id in BEATS_NOT_YET, b.id).toBe(true);
    }
  });
});
