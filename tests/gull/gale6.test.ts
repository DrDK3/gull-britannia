/**
 * (play10, B-19) File 6, two prompts that stood too long. The gale's has a second line after half a minute, and what it
 * says is true: low, in the lee of the roofs, there is less wind and more way made.
 * And a gull that flies at the Dorothy May from the rocks under the castle is told the way over the Old Battery, or out
 * of it (the tenth review's start 48514 hung in a casemate for 209 s under "Over the Dorothy May's pot").
 * (O-100, the lead) And the gale's line does not give way to "Hold {land} at the marker" where {land} reaches nothing:
 * on start 8919 the two changed places 25 m down the wind of the Harbour Office roof for nearly three minutes, the gull
 * was never down beside Mrs Wimbush, and the key was lost.
 */
import { describe, expect, it } from 'vitest';
import { Coach } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS, type ModeId } from '../../src/gull/game/gull';
import type { Mission6 } from '../../src/gull/game/m6';
import { M6_WAY, T_BROADCAST } from '../../src/gull/game/m6route';
import { inPassages, passagePerches } from '../../src/gull/game/passages';
import { M6_STORY } from '../../src/gull/game/story';
import { dist2d, v3, type V3 } from '../../src/gull/game/world';
import { Stranger, layFile } from './stranger';

const DT = 1 / 60;
const T = M6_STORY.toasts!;

function file6(): Mission6 {
  const { m } = layFile('m6', { seed: 48514 });
  m.start();
  m.step(DT, NO_CONTROLS);
  return m as Mission6;
}

/** The last order open and the rest behind it, the gull somewhere near the castle with an empty beak. */
function toTheRing(m: Mission6, at: V3, mode: ModeId): void {
  for (const id of ['warrant', 'given', 'key', 'chain']) m.setObjective(id, 'done');
  m.warrant.take();
  m.setObjective('ring', 'active');
  m.gull.spawn(at, 0);
  m.gull.mode = mode;
  if (mode === Mode.Air) m.gull.launched = true;
  m.gull.breath = 1;
}

describe('File 6: the Old Battery between the gull and the pot', () => {
  const room = passagePerches().find((p) => p.id === 'passages:casemate-2')!;

  it('in a casemate the prompt and the marker are the way out, and the ring’s lesson gives way', () => {
    const m = file6();
    toTheRing(m, v3(room.e, room.n, room.h + 0.31), Mode.Ground);
    m.step(DT, NO_CONTROLS);
    expect(m.batteryWay()).toBe('in');
    const coach = new Coach(m);
    coach.step(DT);
    expect(coach.prompt()?.text).toBe(T['batteryOut']);
    const t = m.currentTarget()!;
    expect(inPassages(t.e, t.n, t.h, 0.5)).toBeUndefined();
    expect(Math.hypot(t.e - m.pot.pos.e, t.n - m.pot.pos.n)).toBeGreaterThan(50);
  });

  for (const [what, at, mode] of [
    ['a casemate', v3(room.e, room.n, room.h + 0.31), Mode.Ground],
    ['a casemate, in the air', v3(547.4, -690, 18.4), Mode.Air],
    ['the rocks under it', v3(550.9, -707.5, 11.1), Mode.Ground],
  ] as const) {
    it(`the literal stranger is out of ${what} and is on its way over the water inside forty seconds`, () => {
      const m = file6();
      toTheRing(m, at, mode);
      const s = new Stranger(m);
      const seen: string[] = [];
      s.each = () => {
        const p = s.coach.prompt()?.text ?? '';
        if (seen.at(-1)?.split(' | ')[1] !== p) seen.push(`${m.elapsed.toFixed(0)} ${m.gull.pos.e.toFixed(0)},${m.gull.pos.n.toFixed(0)},${m.gull.pos.h.toFixed(0)} | ${p}`);
      };
      const t0 = m.elapsed;
      while (seen.at(-1)?.split(' | ')[1] !== T['toPot'] && m.elapsed < t0 + 40) s.play(m.elapsed + 0.5);
      expect(seen.at(-1)?.split(' | ')[1], seen.slice(0, 40).join('\n')).toBe(T['toPot']);
      expect(m.batteryWay()).toBeUndefined();
    });
  }
});

describe('File 6: the gale’s second line', () => {
  it('comes after half a minute of the first', () => {
    const m = file6();
    const coach = new Coach(m);
    const seen: { t: number; text: string }[] = [];
    const a = M6_WAY[1]!;
    for (let i = 0; i < 45 * 60; i++) {
      // Held where it is, in the air, on the way up: a gull making no way.
      m.gull.pos = v3(a.e, a.n, m.world.cellTop(a.e, a.n) + 9);
      m.gull.mode = Mode.Air;
      m.step(DT, { ...NO_CONTROLS, forward: true });
      coach.step(DT);
      const p = coach.prompt();
      if (p?.id === 'upwind' && seen.at(-1)?.text !== p.text) seen.push({ t: m.elapsed, text: p.text });
    }
    expect(seen.map((x) => x.text)).toEqual([T['upwind'], T['upwindMore']]);
    expect(seen[1]!.t - seen[0]!.t).toBeGreaterThan(28);
    expect(seen[1]!.t - seen[0]!.t).toBeLessThan(34);
  });

  it('is true: low, in the lee of the roofs, there is less of it, and the gull makes better way', () => {
    const way = (k: number, up: number) => {
      const m = file6();
      const a = M6_WAY[k]!;
      const b = M6_WAY[k + 1]!;
      const g = m.gull;
      const yaw = Math.atan2(b.e - a.e, b.n - a.n);
      g.spawn(v3(a.e, a.n, m.world.cellTop(a.e, a.n) + up), yaw);
      g.mode = Mode.Air;
      g.launched = true;
      g.airSpeed = 12;
      g.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 };
      const from = { ...g.pos };
      let wind = 0;
      for (let i = 0; i < 6 * 60; i++) {
        m.step(DT, { ...NO_CONTROLS, forward: true });
        wind += Math.hypot(g.wind.e, g.wind.n) / 360;
      }
      return { made: (g.pos.e - from.e) * Math.sin(yaw) + (g.pos.n - from.n) * Math.cos(yaw), wind };
    };
    const rows = [0, 1, 2].map((k) => ({ low: way(k, 3), high: way(k, 25) }));
    const sum = (f: (r: (typeof rows)[0]) => number) => rows.reduce((t, r) => t + f(r), 0);
    expect(sum((r) => r.low.wind), JSON.stringify(rows)).toBeLessThan(sum((r) => r.high.wind) * 0.8);
    expect(sum((r) => r.low.made), JSON.stringify(rows)).toBeGreaterThan(sum((r) => r.high.made));
  });
});

describe('File 6: the gale’s line stays until {land} will reach (O-100)', () => {
  it('on at 25 m and more down the wind of the marker, and then on until 14 m', () => {
    const m = file6();
    for (const id of ['warrant', 'given']) m.setObjective(id, 'done');
    m.warrant.take();
    m.setObjective('key', 'active');
    let dir = { e: 0.45, n: -0.89 };
    /** Held in the air `d` m down the wind of the marker, at its own height and a little over, for `secs`. */
    const hold = (d: number, secs: number): boolean => {
      for (let i = 0; i < secs * 60; i++) {
        const t = m.currentTarget()!;
        m.gull.pos = v3(t.e + dir.e * d, t.n + dir.n * d, t.h + 4);
        m.gull.mode = Mode.Air;
        m.step(DT, { ...NO_CONTROLS, forward: true });
        const w = m.gull.wind;
        const k = Math.hypot(w.e, w.n);
        if (k > 3) dir = { e: w.e / k, n: w.n / k };
      }
      return m.upwindShown();
    };
    const roof = m.currentTarget()!;
    expect(dist2d(roof, m.wimbush.pos), 'the marker is Mrs Wimbush’s roof').toBeLessThan(12);
    expect(hold(20, 3), 'never on inside 25 m').toBe(false);
    expect(hold(30, 3), 'on at 30 m').toBe(true);
    expect(hold(20, 3), 'and still on at 20 m, where {land} reaches nothing').toBe(true);
    expect(hold(16, 3), 'and at 16 m').toBe(true);
    expect(hold(12, 1), 'off inside the landing’s reach').toBe(false);
    expect(hold(20, 3), 'and not on again at 20 m').toBe(false);
  });

  it('start 8919: the stranger is down beside Mrs Wimbush in good time, and the two lines do not change places', () => {
    const { m } = layFile('m6', { seed: 8919 });
    const m6 = m as Mission6;
    const s = new Stranger(m);
    let swaps = 0;
    let last = '';
    let downAt = -1;
    s.each = () => {
      if (m.objectiveState('given') !== 'done' || m.elapsed >= T_BROADCAST || downAt >= 0) return;
      const p = s.coach.prompt()?.text ?? '';
      const k = p === T['upwind'] || p === T['upwindMore'] ? 'gale' : p === T['toOffice'] ? 'land' : '';
      if (k && last && k !== last) swaps++;
      if (k) last = k;
      if (!m.gull.isAirborne() && dist2d(m.gull.pos, m6.wimbush.pos) < 12) downAt = m.elapsed;
    };
    s.play(330);
    expect(m.objectiveState('given'), 'the warrant handed over').toBe('done');
    expect(downAt, `beside Mrs Wimbush (${swaps} changes)`).toBeGreaterThan(0);
    expect(downAt).toBeLessThan(320);
    expect(swaps, 'the gale’s line and the landing’s changed places').toBeLessThanOrEqual(3);
  }, 600_000);
});
