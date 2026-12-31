/**
 * The campaign as one chain, in game logic (the browser suite tests/e2e/campaign.e2e.cjs walks it in the real game):
 * every file registered in operations.ts can be built on its day, and has a briefing, its lessons (or none), its rules
 * in awards.ts, a story line for every beat it plays, Mother's warning before the top of its alert ladder, a pilot
 * test, and a place in the order the title screen and the reviews unlock.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRIEFINGS, OPERATIONS } from '../../src/gull/app/briefings';
import { RULES } from '../../src/gull/game/awards';
import { Coach, NO_SENSE } from '../../src/gull/game/coach';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import { M7_WATER } from '../../src/gull/game/m7';
import { M8_WATER } from '../../src/gull/game/m8';
import { M9_WATER } from '../../src/gull/game/m9';
import { OPERATION_IDS, conditionsFor, createMission } from '../../src/gull/game/operations';
import { STORY, hasBeat, type FileId } from '../../src/gull/game/story';
import { realTown } from './realtown';

const ROOT = join(__dirname, '../..');
// handoff: (qualify) and but for the exercise after File 2, which is no file (exercise.test.ts).
const FILES = OPERATION_IDS.filter((id) => id !== 'free' && id !== 'q1') as FileId[];
const WATER: Partial<Record<FileId, number>> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER, m7: M7_WATER, m8: M8_WATER, m9: M9_WATER };

/** A file's own source: the mission and the modules beside it that share its name (m3.ts, m3watch.ts…). */
function sourceOf(id: FileId): string {
  const dir = join(ROOT, 'src/gull/game');
  const names = ['', 'watch', 'boat', 'dog', 'ferry', 'light', 'route'].map((s) => `${id}${s}.ts`).filter((f) => existsSync(join(dir, f)));
  return names.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
}

describe('The campaign, as a chain', () => {
  it('has six files, two postscripts and a file found, in order, the same in operations.ts, the title screen and the story', () => {
    expect(FILES).toEqual(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9']);
    // (archive, D121) File 8 is found, not issued: the title screen lists it from the find on, in a row of its own.
    expect(OPERATIONS.filter((o) => o.found).map((o) => o.id)).toEqual(['m8']);
    expect(OPERATIONS.map((o) => o.id)).toEqual(FILES);
    expect(OPERATIONS.every((o) => o.playable)).toBe(true);
    FILES.forEach((id, i) => {
      expect(STORY[id].number, id).toBe(i + 1);
      expect(OPERATIONS[i]!.title).toBe(STORY[id].title);
    });
  });

  it.each(FILES)('%s: builds on its day, and has a briefing, lessons or none, its rules, and a pilot test', (id) => {
    const c = conditionsFor(id);
    expect(c.startTime, id).toMatch(/^1967-/);
    const m = createMission(id, realTown(WATER[id]));
    expect(m.id).toBe(id);
    expect(m.objectives.length).toBeGreaterThan(0);
    // A briefing with orders, and the story's title.
    const b = BRIEFINGS[id]!;
    expect(b, id).toBeDefined();
    expect(b.orders.length).toBeGreaterThan(0);
    // Its lessons, or none: the coach can be built on it, and each lesson has words.
    const coach = new Coach(m);
    for (const l of coach.lessons) expect((typeof l.text === 'string' ? l.text : l.text(m, NO_SENSE)).length, `${id} ${l.id}`).toBeGreaterThan(0);
    // Its personnel rules: one for each entry in the story.
    const rules = RULES[id];
    expect(rules, id).toBeDefined();
    for (const p of STORY[id].personnel) expect(p.id in rules!.awards, `${id} ${p.id}`).toBe(true);
    // A pilot test: flown with the player's inputs.
    expect(existsSync(join(ROOT, `tests/gull/${id}pilot.test.ts`)), id).toBe(true);
  });

  it.each(FILES)('%s: has a story line for every beat it plays, a start, a Compromised end and a warning at “alarmed”', (id) => {
    const src = sourceOf(id);
    const asked = new Set<string>();
    for (const x of src.matchAll(/\b(?:beat|beatOnce|sayLine|sayLineOnce|line|played|hasPlayed)\(\s*(?:'[^']*',\s*)?'(m[1-9]\.[a-z0-9_]+|common\.[a-z0-9_]+)'/g)) asked.add(x[1]!);
    // The first argument of sayLineOnce is a key, not a beat: the pattern above takes the second when there are two.
    const missing = [...asked].filter((b) => !hasBeat(b));
    expect(missing, id).toEqual([]);
    expect(asked.size, id).toBeGreaterThan(3);
    for (const must of [`${id}.compromised`, `${id}.alarmed`]) expect(hasBeat(must), must).toBe(true);
    expect(src.includes(`'${id}.alarmed'`), `${id} says its warning`).toBe(true);
    // A Compromised review reads the same way in every file, and about this file (it once said File 1's in all six).
    expect(STORY[id].lost).toMatch(/^The operation was lost\. The operative was not\. Nothing is filed/);
    expect(FILES.filter((f) => STORY[f].lost === STORY[id].lost)).toEqual([id]);
    expect(STORY[id].radio.some((r) => r.id.startsWith(`${id}.start`)) || src.includes(`'${id}.start'`), `${id} start`).toBe(true);
  });

  it('unlocks in order: each file opens the next, and the last opens nothing', () => {
    // As the title screen has it (App.tsx): File 1 always, then each file once the one before is done.
    // (archive) A file found, not issued, is open once it is found, and opens nothing.
    const unlocked = (done: string[], found: string[] = []) => OPERATIONS.filter((o, i) => (o.found ? found.includes(o.id) : i === 0 || done.includes(o.after ?? OPERATIONS[i - 1]!.id))).map((o) => o.id);
    expect(unlocked([])).toEqual(['m1']);
    const issued = FILES.filter((id) => !OPERATIONS.find((o) => o.id === id)!.found);
    const done: string[] = [];
    for (const id of issued) {
      expect(unlocked(done)).toContain(id);
      done.push(id);
    }
    expect(unlocked(done)).toEqual(issued);
    expect(unlocked([], ['m8'])).toEqual(['m1', 'm8']);
  });
});
