/**
 * Voices in the scene (voices.ts) and a file's own beats (beats.ts): who speaks, in whose words, and when.
 */
import { describe, expect, it } from 'vitest';
import { BEATS_NOT_YET } from '../../src/gull/game/beats';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { Mission2 } from '../../src/gull/game/m2';
import type { Mission, MissionEvent } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { M1_STORY, M2_STORY, line, pool, tagOf } from '../../src/gull/game/story';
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
  it('File 2: the Wing speak on the roof under their own names, as flavour', () => {
    const m = new Mission2(m1World()).init();
    new Narrator(m).attach();
    m.start();
    const roost = m.roostPerch.pos;
    const ev = steps(m, 2, (i) => i === 0 && stand(m, roost));
    const wing = radios(ev).filter((r) => ['Gristle', 'Mrs Wimbush', 'Old Nelson', 'The Padre'].includes(r.speaker));
    expect(wing.map((r) => r.speaker)).toEqual(['Gristle', 'Mrs Wimbush', 'Old Nelson', 'The Padre']);
    for (const r of wing) expect(r.priority).toBe('flavour');
  });

  it('File 2: after Mother’s line on a miss, Gristle’s; after a break, Nelson’s and Mrs Wimbush’s', () => {
    const m = new Mission2(m1World()).init();
    new Narrator(m).attach();
    m.start();
    const ev = steps(m, 3, (i) => {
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
