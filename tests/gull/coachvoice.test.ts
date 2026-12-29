/**
 * The coach and the radio are two voices in two plates. The coach gives one instruction about one verb; Mother has the
 * lines. A lesson that borrows a radio line's words puts the same sentence on screen twice (the fresh-eyes review,
 * finding 9, File 6): no lesson may share five words in a row with anything said on the radio.
 */
import { describe, expect, it } from 'vitest';
import { COME_ROUND, LAND_CLIMB, LESSONS, NO_SENSE, type Lesson, type Teaches } from '../../src/gull/game/coach';
import { OPERATION_IDS, createMission } from '../../src/gull/game/operations';
import { REACTIVE, allRadio } from '../../src/gull/game/story';
import { realTown } from './realtown';

const RUN = 5;

/** A line's words, lower case, without punctuation or `{action}` braces. */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function runs(text: string): string[] {
  const w = words(text);
  const out: string[] = [];
  for (let i = 0; i + RUN <= w.length; i++) out.push(w.slice(i, i + RUN).join(' '));
  return out;
}

describe('the coach and the radio', () => {
  it('never put the same sentence on screen twice: no lesson shares five words in a row with a radio line', () => {
    const said = new Map<string, string>();
    for (const { beat, line } of allRadio()) for (const r of runs(line.text)) said.set(r, beat);
    for (const m of REACTIVE) for (const v of m.variants) for (const r of runs(v.text)) said.set(r, m.id);
    expect(said.size).toBeGreaterThan(1000);
    const clashes: string[] = [];
    let lessons = 0;
    for (const id of OPERATION_IDS) {
      const m = createMission(id, realTown());
      const own = (m as unknown as Teaches).lessons ?? [];
      const list: Lesson[] = [...(LESSONS[id] ?? []), ...own];
      for (const l of list) {
        lessons++;
        const texts = [typeof l.text === 'function' ? l.text(m, NO_SENSE) : l.text, (typeof l.nudge === 'function' ? l.nudge(m, NO_SENSE) : l.nudge) ?? ''];
        if (l.id === 'land') texts.push(LAND_CLIMB, COME_ROUND);
        for (const t of texts) for (const r of runs(t)) if (said.has(r)) clashes.push(`${id}/${l.id}: “${r}” is also in ${said.get(r)}`);
      }
    }
    expect(lessons).toBeGreaterThan(20);
    expect(clashes).toEqual([]);
  });
});
