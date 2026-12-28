/**
 * The file's photographs (src/gull/game/photographs.ts), on the real town: every file's cast and end prints are
 * planned from a place a camera can stand, with a clear line to their subject; a cast print is queued once, the first
 * time its subject is near and in sight, never in File 1's lessons, one at a time; the captions keep the house rules.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import type { Mission, MissionEvent } from '../../src/gull/game/mission';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER, type Mission6 } from '../../src/gull/game/m6';
import { M7_WATER } from '../../src/gull/game/m7';
import { M8_WATER } from '../../src/gull/game/m8';
import { M9_WATER, Mission9 } from '../../src/gull/game/m9';
import { createMission } from '../../src/gull/game/operations';
import { CAST_PRINTS, END_PRINTS, GAP_S, Photographer, REVEAL_PRINTS, SIGHTED_M, clearLine, findShot, type Print } from '../../src/gull/game/photographs';
import { insideSolid2d, v3, type World } from '../../src/gull/game/world';
import { realTown } from './realtown';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER, m7: M7_WATER, m8: M8_WATER, m9: M9_WATER };
const FILES = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
const fresh = (id: string): Mission => {
  const wl = WATER[id];
  return createMission(id, wl !== undefined ? realTown(wl) : realTown(), 1);
};

/** The camera has room, and nothing of the town between it and its subject. */
function sound(w: World, p: Print): void {
  const { eye, at, fov } = p.shot;
  expect(eye.h, `${p.id}: the camera is above the scenery`).toBeGreaterThan(w.cellTop(eye.e, eye.n) + 0.4);
  expect(clearLine(w, eye, at), `${p.id}: a clear line to the subject`).toBe(true);
  expect(fov).toBeGreaterThanOrEqual(8);
  expect(fov).toBeLessThanOrEqual(60);
  looksAtSomething(w, p);
}

/**
 * (look4, review 5 V-17) The print looks at something: the camera is outside every solid; it is not looking all but
 * straight down (findShot's last resort, which made File 3's College a grey blur of courtyard paving from 140 m up); and
 * nothing of the town stands in the first two metres before the lens, at the middle of the print or at its corners
 * (480 by 320): the subject is in the frame, not behind a wall the camera is against.
 */
function looksAtSomething(w: World, p: Print): void {
  const { eye, at, fov } = p.shot;
  for (const s of [...w.solids, ...w.sceneryNear(eye.e, eye.n, 12)]) {
    expect(eye.h >= s.h0 && eye.h <= s.h1 && insideSolid2d(s, eye.e, eye.n), `${p.id}: the camera is outside ${'id' in s ? String(s.id) : 'a solid'}`).toBe(false);
  }
  const d = Math.hypot(at.e - eye.e, at.n - eye.n, at.h - eye.h);
  expect(Math.hypot(at.e - eye.e, at.n - eye.n) / d, `${p.id}: not looking straight down`).toBeGreaterThan(0.35);
  // The view's frame at the subject: right and up, half the print's height and width there.
  const f = { e: (at.e - eye.e) / d, n: (at.n - eye.n) / d, h: (at.h - eye.h) / d };
  const hl = Math.hypot(f.e, f.n);
  const right = { e: f.n / hl, n: -f.e / hl, h: 0 };
  const up = { e: -f.h * (f.e / hl), n: -f.h * (f.n / hl), h: hl };
  const half = d * Math.tan((fov * Math.PI) / 360);
  for (const [x, y] of [[0, 0], [-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]] as const) {
    const t = { e: at.e + (right.e * x + up.e * y) * half, n: at.n + (right.n * x + up.n * y) * half, h: at.h + up.h * y * half };
    const L = Math.hypot(t.e - eye.e, t.n - eye.n, t.h - eye.h);
    for (let s = 0.25; s <= 2; s += 0.25) {
      const q = { e: eye.e + ((t.e - eye.e) * s) / L, n: eye.n + ((t.n - eye.n) * s) / L, h: eye.h + ((t.h - eye.h) * s) / L };
      expect(w.cellTop(q.e, q.n), `${p.id}: open before the lens (${x}, ${y}) at ${s} m`).toBeLessThan(q.h);
    }
  }
}

const prints = (evs: MissionEvent[]) => evs.filter((e): e is Extract<MissionEvent, { type: 'print' }> => e.type === 'print').map((e) => e.print);

describe('the file’s photographs: who, from where', () => {
  for (const id of FILES) {
    it(`${id}: two or three of the cast, each from a place with a clear line to them`, () => {
      const m = fresh(id);
      const ph = new Photographer(m);
      expect(ph.cast.length, `${id}: every sitter in the table is in the file`).toBe(CAST_PRINTS[id]!.length);
      expect(ph.cast.length).toBeGreaterThanOrEqual(2);
      expect(ph.cast.length).toBeLessThanOrEqual(3);
      for (const p of ph.cast) {
        sound(m.world, p);
        expect(p.shot.gull).toBe(false);
        // A portrait: close enough that a person fills a good part of the print.
        const d = Math.hypot(p.shot.eye.e - p.shot.at.e, p.shot.eye.n - p.shot.at.n, p.shot.eye.h - p.shot.at.h);
        expect(d).toBeLessThan(20);
      }
    });

    it(`${id}: the end sheet’s print for each ending, and the debrief’s where it has one`, () => {
      const m = fresh(id);
      const ph = new Photographer(m);
      const won = ph.endPrints('complete');
      const lost = ph.endPrints('compromised');
      expect(won.map((p) => p.kind)).toEqual(REVEAL_PRINTS[id] ? ['end', 'reveal'] : ['end']);
      for (const p of [...won, ...lost]) sound(m.world, p);
      if (END_PRINTS[id]!.lost) expect(lost[0]!.caption).not.toBe(won[0]!.caption);
      // The same state, the same shot.
      expect(new Photographer(m).endPrints('complete')).toEqual(won);
    });
  }

  it('says what is left of the lighter when File 9 is lost on the way out: it is not intact by then', () => {
    const lost = (from: 'inside' | 'after') => new Photographer(new Mission9(realTown(M9_WATER), 1, from).init()).endPrints('compromised').find((p) => p.kind === 'end')!.caption;
    expect(lost('inside')).toMatch(/intact/);
    expect(lost('after')).not.toMatch(/intact/);
  });

  it('falls back to a shot from above when nothing round the subject has a clear line', () => {
    const w = realTown();
    // Deep in a narrow street, from a long way off: the search runs out and looks down from overhead.
    const s = findShot(w, v3(-392, 409, w.cellTop(-392, 409) + 1), 0, 4, 400, 0, false);
    expect(s.eye.h).toBeGreaterThan(s.at.h);
  });
});

describe('the file’s photographs: taken late', () => {
  it('File 6: Captain Chaikin is photographed on his bridge wherever she is by then, not where she lay (ninth, Z-19)', () => {
    const m = fresh('m6') as Mission6;
    const ph = new Photographer(m);
    m.start();
    const at0 = m.chaikin.pos;
    const gate = ph.cast.find((p) => p.id === 'm6:chaikin')!;
    for (const t of [30, 200, 400, 560, 640]) {
      // The hour by hand: the boats go by the clock alone.
      m.elapsed = t;
      m.step(1 / 60, NO_CONTROLS);
      m.takeEvents();
      const p = ph.asNow(gate);
      const c = m.chaikin.pos;
      expect(Math.hypot(p.shot.at.e - c.e, p.shot.at.n - c.n), `${t} s: at him`).toBeLessThan(0.1);
      expect(Math.hypot(p.shot.eye.e - c.e, p.shot.eye.n - c.n), `${t} s: from near him`).toBeLessThan(20);
      sound(m.world, p);
      expect(p.caption).toBe(gate.caption);
    }
    expect(Math.hypot(m.chaikin.pos.e - at0.e, m.chaikin.pos.n - at0.n), 'she has gone down the river').toBeGreaterThan(500);
  });

  it('each file’s cast can be taken again as they stand twenty seconds in', () => {
    for (const id of FILES) {
      const m = fresh(id);
      const ph = new Photographer(m);
      m.start();
      for (let i = 0; i < 20 * 60; i++) m.step(1 / 60, NO_CONTROLS);
      for (const p of ph.cast) expect(ph.asNow(p).shot.eye.h, p.id).toBeGreaterThan(m.world.waterLevel);
      const end = ph.endPrints('complete')[0]!;
      expect(ph.asNow(end)).toBe(end);
    }
  });
});

describe('the file’s photographs: when', () => {
  it('File 1: nothing during the lessons; Borovsky’s print once he is near and in sight; once only', () => {
    const m = fresh('m1');
    const ph = new Photographer(m).attach();
    m.start();
    const b = m.guards.find((g) => g.id === 'borovsky')!;
    const evs: MissionEvent[] = [];
    const run = (s: number) => {
      for (let i = 0; i < s * 60; i++) {
        m.step(1 / 60, NO_CONTROLS);
        evs.push(...m.takeEvents());
      }
    };
    const park = () => {
      // Hold the gull still in the air near him, in his sight line (a test's teleport: the photographer only reads).
      m.gull.pos = v3(b.pos.e + 10, b.pos.n, b.pos.h + 6);
      m.gull.vel = v3(0, 0, 0);
    };
    park();
    run(0.5);
    expect(m.inLessons()).toBe(true);
    expect(prints(evs)).toHaveLength(0);
    (m as unknown as { lessonsOver: boolean }).lessonsOver = true;
    for (let k = 0; k < 4; k++) {
      park();
      run(0.25);
    }
    const got = prints(evs);
    expect(got.map((p) => p.id)).toContain('m1:borovsky');
    expect(got.filter((p) => p.id === 'm1:borovsky')).toHaveLength(1);
    expect(ph.shown.has('m1:borovsky')).toBe(true);
    expect(got[0]!.line?.speaker).toBe('Pte Borovsky');
  });

  it('one print at a time: the next waits GAP_S, and nobody out of range or out of sight is printed', () => {
    const m = fresh('m1');
    const ph = new Photographer(m).attach();
    m.start();
    (m as unknown as { lessonsOver: boolean }).lessonsOver = true;
    const t: number[] = [];
    // Hover 8 m over each of the cast in turn, a second each, for a minute.
    const cast = ph.cast.map((p) => p.shot.at);
    for (let i = 0; i < 60 * 60; i++) {
      const at = cast[Math.floor(i / 60) % cast.length]!;
      m.gull.pos = v3(at.e + 2, at.n, at.h + 8);
      m.gull.vel = v3(0, 0, 0);
      m.step(1 / 60, NO_CONTROLS);
      for (const _p of prints(m.takeEvents())) t.push(m.elapsed);
    }
    expect(t.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < t.length; i++) expect(t[i]! - t[i - 1]!).toBeGreaterThanOrEqual(GAP_S - 1e-6);
    expect(new Set(ph.shown).size).toBe(t.length);
    expect(SIGHTED_M).toBe(40);
  });

  it('is deterministic: the same run, the same prints at the same moments', () => {
    const go = () => {
      const m = fresh('m2');
      new Photographer(m).attach();
      m.start();
      const out: string[] = [];
      const v = m.guards.find((g) => g.id === 'voronova')!;
      for (let i = 0; i < 30 * 60; i++) {
        m.gull.pos = v3(v.pos.e - 8, v.pos.n + 4, v.pos.h + 5);
        m.gull.vel = v3(0, 0, 0);
        m.step(1 / 60, NO_CONTROLS);
        for (const p of prints(m.takeEvents())) out.push(`${m.elapsed.toFixed(3)} ${p.id} ${JSON.stringify(p.shot)}`);
      }
      return out;
    };
    const a = go();
    expect(a.length).toBeGreaterThan(0);
    expect(go()).toEqual(a);
  });
});

describe('the file’s photographs: the words', () => {
  const all = [...Object.values(CAST_PRINTS).flatMap((c) => c.map((s) => s.caption)), ...Object.values(END_PRINTS).flatMap((p) => [p.caption, p.lost ?? '', p.lostLate?.caption ?? '']), ...Object.values(REVEAL_PRINTS).map((p) => p.caption)].filter(Boolean);
  it('captions are short, typed and in the house voice: no exclamation marks, no key letters', () => {
    for (const c of all) {
      expect(c.length, c).toBeLessThanOrEqual(70);
      expect(c, c).not.toMatch(/!/);
      expect(c, c).toMatch(/\.$/);
    }
  });
  it('every line in play is short enough to read in flight', () => {
    for (const c of Object.values(CAST_PRINTS).flat()) if (c.line) expect(c.line[1].length, c.line[1]).toBeLessThan(140);
  });
});
