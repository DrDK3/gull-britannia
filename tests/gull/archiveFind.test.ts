/**
 * (archive, D121) File 8 is found, not issued: the first time free flight goes in at one of the Old Battery's ways in,
 * the file is found (FreeFlight.takeFound), offered there and then ({signal} opens it: takeOpen) and kept with the
 * player's progress (Progress.found), from which the cabinet lists it. Held here: the find on twenty seeds, flown from
 * free flight's start to an embrasure by inputs alone, as passages.test.ts flies it; the offer, taken and declined; and
 * the progress kept and read back, an older save with no finds included.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadProgress, saveProgress, withFound, type Progress } from '../../src/gull/app/progress';
import { FOUND_FILE, FOUND_OFFER_S, FOUND_PROMPT, FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { EMBRASURES, PASSAGES, passageAt } from '../../src/gull/game/passages';
import { line } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';

/** Free flight from its start, out to sea and in at the middle embrasure by the landing assist. */
function findIt(seed: number): { m: FreeFlight; p: Pilot; found: string[]; said: number } {
  const x = EMBRASURES[1]!;
  const uc = (x.u0 + x.u1) / 2;
  const out = (i: number, h: number) => {
    const [e, n] = passageAt(uc, i);
    return v3(e, n, h);
  };
  const m = new FreeFlight(realTown(), undefined, seed).init();
  m.start();
  const p = new Pilot(m);
  const g = m.gull;
  const found: string[] = [];
  let said = 0;
  const take = () => {
    const f = m.takeFound();
    if (f) found.push(f);
    said += m.events.filter((ev) => ev.type === 'radio' && ev.text === line('m8.found')).length;
    m.events.length = 0;
  };
  expect(m.takeFound()).toBeUndefined();
  expect(m.prompt()).not.toBe(FOUND_PROMPT);
  p.takeOff();
  let ok = p.flyTo(out(-45, PASSAGES.sill + 4), 4, 240, take);
  ok &&= p.flyTo(out(-24, PASSAGES.sill + 1.5), 2.5, 30, take);
  const perch = m.perches.find((q) => q.id === 'passages:casemate-2')!;
  for (let k = 0; ok && k < 20 / DT && !m.passagesFound; k++) {
    p.lookAt(perch.pos);
    const near = Math.hypot(perch.pos.e - g.pos.e, perch.pos.n - g.pos.n) < 17;
    p.step(g.mode === Mode.Air ? (near ? { land: true } : { forward: g.airSpeed < 11 }) : {});
    take();
  }
  p.step();
  take();
  return { m, p, found, said };
}

describe('File 8 is found in free flight, and kept', () => {
  it('is found on twenty seeds, once, offered, and saved with the progress', () => {
    const failed: string[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const { m, found, said } = findIt(seed);
      const saved = found.reduce<Progress>((p, id) => withFound(p, id), { done: [], best: {} });
      if (!m.passagesFound || found.join() !== FOUND_FILE || said !== 1 || m.prompt() !== FOUND_PROMPT || saved.found?.join() !== 'm8') failed.push(`seed ${seed}: found ${m.passagesFound} [${found.join()}], said ${said}, prompt "${m.prompt()}"`);
    }
    expect(failed).toEqual([]);
  }, 900_000);

  it('opens with {signal} while it is offered; declined, the offer goes, and the file stays found', () => {
    const { m, p, found } = findIt(1);
    expect(found).toEqual(['m8']);
    // Taken: the controller is asked to open it.
    m.signal();
    expect(m.takeOpen()).toBe('m8');
    expect(m.takeOpen()).toBeUndefined();
    expect(m.offering).toBe(false);

    const second = findIt(2);
    // Declined: flown on, the offer goes after FOUND_OFFER_S, {signal} is the long call again, and nothing reopens it.
    second.p.hold(FOUND_OFFER_S + 1);
    expect(second.m.offering).toBe(false);
    expect(second.m.prompt()).not.toBe(FOUND_PROMPT);
    second.m.signal();
    expect(second.m.takeOpen()).toBeUndefined();
    expect(second.m.takeFound()).toBeUndefined();
    expect(p).toBeDefined();
  }, 300_000);
});

describe('the progress keeps what was found', () => {
  const store = new Map<string, string>();
  const was = (globalThis as { localStorage?: unknown }).localStorage;
  beforeEach(() => {
    store.clear();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
  });
  afterEach(() => {
    (globalThis as { localStorage?: unknown }).localStorage = was;
  });

  it('saves a find and reads it back; an older save has none; a find is added once', () => {
    store.set('gull-britannia.progress', JSON.stringify({ done: ['m1'], best: { m1: { total: 900, grade: 'B' } } }));
    const old = loadProgress();
    expect(old).toEqual({ done: ['m1'], best: { m1: { total: 900, grade: 'B' } } });
    const p = withFound(old, 'm8');
    expect(withFound(p, 'm8')).toBe(p);
    saveProgress(p);
    expect(loadProgress()).toEqual({ done: ['m1'], best: { m1: { total: 900, grade: 'B' } }, found: ['m8'] });
    // Nonsense in the list is left out.
    store.set('gull-britannia.progress', JSON.stringify({ done: [], best: {}, found: ['m8', 3, null] }));
    expect(loadProgress().found).toEqual(['m8']);
  });
});
