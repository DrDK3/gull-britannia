/**
 * The words of the exercise after File 2 (src/gull/game/story/exercise.ts): that a player who has done two files can
 * read every one of them and fly it, and learn nothing of what File 7 is about. The list below is taken from File 7's
 * story (story/m7.ts, docs/story/missions/m7.md) and from the proposal's own (docs/design/exercise.md, "what its
 * story gives away"): names, people, things, places and the hour.
 */
import { describe, expect, it } from 'vitest';
import { EXERCISE_ID } from '../../src/gull/game/exercise';
import { STORY } from '../../src/gull/game/story';
import { EXERCISE, EXERCISE_RADIO, EXERCISE_REMARK, MELKOV_SAYS, QUALIFIED, exerciseWords, gunneryLog } from '../../src/gull/game/story/exercise';
import { BRIEFINGS, OPERATIONS } from '../../src/gull/app/briefings';
import { fresh, roundTheOutside, theForm, theFormWithChalk } from './exercisepilot';

/** What File 7 is about. Any of these in the exercise is a line that gives it away. */
const FILE_7: readonly RegExp[] = [
  // Who, on both sides, and what has become of them.
  /baklanov/i, /dvorn/i, /vorobyov/i, /yeo\b/i, /gristle/i, /\bwing\b/i, /tozer/i, /borovsky/i, /krull/i, /admiral/i,
  /dissol/i, /resign/i, /postscript/i, /privately/i, /no section\b/i, /not under orders/i, /come over\b/i, /defect/i,
  // Why she is there, and the hour.
  /submarine/i, /s-197/i, /practice/i, /eleven/i, /elevenses/i, /11\.00/, /stations\b/i, /standing order/i, /over the town/i, /arrived/i, /friday/i,
  // The way File 7 goes on: the punt, the signal, the ladder, the tub, the ventilator, what is let go there.
  /punt\b/i, /signal/i, /morse/i, /cipher/i, /decode/i, /tapping/i, /chips?\b/i, /ladder/i, /climb/i, /gun tub/i, /\btub\b/i, /ventilat/i, /galley/i, /samovar/i, /\btea\b/i, /forty litres/i, /\bhose/i, /boatswain/i, /washing/i,
];

describe('the exercise’s words', () => {
  it('give away nothing of File 7: no name, thing, place or hour of its story', () => {
    const told: string[] = [];
    const words = exerciseWords();
    expect(words.length).toBeGreaterThan(90);
    for (const w of words) for (const r of FILE_7) if (r.test(w.text)) told.push(`${w.at}: “${w.text}” (${r})`);
    expect(told).toEqual([]);
    // The list is a list of File 7's things: its own story trips nearly all of it.
    const seven = JSON.stringify(STORY.m7);
    expect(FILE_7.filter((r) => r.test(seven)).length).toBeGreaterThan(FILE_7.length * 0.6);
  });

  it('are said and shown in a run, whoever flies it, and no line of File 7’s is', () => {
    const mine = new Set(EXERCISE_RADIO.flatMap((b) => b.lines.map((l) => l.text)));
    const seven = new Set(STORY.m7.radio.flatMap((b) => b.lines.map((l) => l.text)));
    const shouts = new Set<string>(Object.values(MELKOV_SAYS).flat());
    for (const fly of [theForm, theFormWithChalk, roundTheOutside]) {
      const r = fresh(5);
      const bubbles = new Set<string>();
      const step = r.p.step.bind(r.p);
      r.p.step = (...a) => {
        step(...a);
        for (const n of r.m.npcs) if (n.speech) bubbles.add(n.speech.text);
      };
      expect(fly(r)).toBe(true);
      expect(r.p.said.length).toBeGreaterThan(3);
      for (const t of r.p.said) {
        expect(seven.has(t), t).toBe(false);
        expect(mine.has(t), t).toBe(true);
      }
      for (const b of bubbles) expect(shouts.has(b), b).toBe(true);
      // Nor anything on the bill, the marks, the props' names or the people's.
      const seen = JSON.stringify([r.m.title, r.m.objectives.map((o) => o.text), r.m.perches.map((p) => [p.name, p.hint]), gunneryLog(r.m.log)]);
      for (const k of FILE_7) expect(k.test(seen), String(k)).toBe(false);
    }
  });

  it('keep the house’s rules: a radio line of 140 characters, no shouting from Mother, a briefing on one page', () => {
    for (const b of EXERCISE_RADIO) for (const l of b.lines) {
      expect(l.text.length, `${b.id}: ${l.text}`).toBeLessThanOrEqual(140);
      expect(l.text).not.toContain('!');
    }
    for (const g of QUALIFIED) expect(EXERCISE_REMARK[g]).not.toContain('!');
    const n = (s: string) => s.split(/\s+/).filter(Boolean).length;
    const b = EXERCISE.briefing;
    expect(n([b.brief, ...b.orders].join(' '))).toBeLessThanOrEqual(95);
    for (const o of b.orders) expect(n(o), o).toBeLessThanOrEqual(12);
    // Nobody is shown a Latin letter as a key; actions are written as tokens (text.test.ts reads the files whole).
    for (const w of exerciseWords()) expect(w.text, w.at).not.toMatch(/\bpress\b/i);
  });

  it('are kept out of the files: no number, no place in the list of files, a briefing of its own', () => {
    expect(OPERATIONS.map((o) => o.id)).not.toContain(EXERCISE_ID);
    const b = BRIEFINGS[EXERCISE_ID]!;
    expect(b.file).toBe('SECTION G / EXERCISE');
    expect(b.full).toBe('');
  });
});
