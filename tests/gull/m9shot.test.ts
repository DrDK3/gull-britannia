/**
 * (encore, F-14) The lighter goes up while the player is looking at it (m9.ts `WATCH`, `watching`), or is photographed
 * for one who would not look (`moment`). Before, she went four seconds after the torpedo reached her, and twenty careful
 * pilots of twenty had their backs to her. Flown from the lighter on the review's twenty starts, by the pilot
 * (m9pilot.ts) and by the literal stranger (stranger.ts); the print is planned on the real town.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { inPicture } from '../../src/gull/game/fieldbook';
import { LIGHTER9, M9_WATER, Mission9, SHOT, WATCH } from '../../src/gull/game/m9';
import { MOMENT_PRINTS, Photographer, clearLine } from '../../src/gull/game/photographs';
import { v3 } from '../../src/gull/game/world';
import { fresh9, shot, watchman } from './m9pilot';
import { realTown } from './realtown';
import { REVIEW_SEEDS, Stranger } from './stranger';

const DT = 1 / 60;
/** What the player saw of it: in the picture at the instant, and for how much of the four seconds after; and the prints put up. */
interface Saw {
  at: boolean;
  secs: number;
  prints: number;
  wait: number;
}
function saw(m: Mission9): Saw {
  const r: Saw = { at: false, secs: 0, prints: 0, wait: -1 };
  new Photographer(m).attach();
  const at = v3(LIGHTER9.e, LIGHTER9.n, m.world.waterLevel + 7);
  m.watchers.push({
    step: (dt: number) => {
      const t = m.times;
      if (t.burst < 0) return;
      const seen = m.elapsed - t.burst < 4 && inPicture(m.gull, at) && clearLine(m.world, m.gull.eye(), at);
      if (r.wait < 0) {
        r.wait = t.burst - t.struck;
        r.at = seen;
      }
      if (seen) r.secs += dt;
    },
  });
  const push = m.events.push.bind(m.events);
  m.events.push = (...e) => {
    r.prints += e.filter((x) => x.type === 'print' && x.print.id === 'm9:reveal').length;
    return push(...e);
  };
  return r;
}

describe('the lighter goes up before the player’s eyes', () => {
  it.each(REVIEW_SEEDS)('seed %i: seen by the pilot, and by the stranger who reads the screen', (seed) => {
    const a = fresh9(seed, 'inside');
    const p = saw(a.m);
    expect(watchman(a)).toBe(true);
    expect(shot(a)).toBe(true);
    const b = fresh9(seed, 'inside');
    const s = saw(b.m);
    const x = new Stranger(b.m);
    while (b.m.running && b.m.elapsed < 420 && !(b.m.times.burst >= 0 && b.m.elapsed - b.m.times.burst > 6)) x.think();
    for (const [who, r] of [['pilot', p], ['stranger', s]] as const) {
      const say = `${who} ${JSON.stringify(r)}`;
      expect(r.wait, say).toBeGreaterThanOrEqual(SHOT.pause - 0.1);
      expect(r.wait, say).toBeLessThan(WATCH.most + 0.1);
      expect((r.at && r.secs > 1.5) || r.prints === 1, say).toBe(true);
      // Neither is a player who would not look: she waited for both, and no print was wanted.
      expect(r.at, say).toBe(true);
      expect(r.prints, say).toBe(0);
    }
  }, 240_000);
});

/** Fired by hand, with the gull held where it is put. */
function fired(from: 'inside' | 'bay' = 'inside'): { m: Mission9; ph: Photographer; hold: (e: number, n: number, yaw: number) => void; run: (s: number, each: () => void) => string[] } {
  const m = new Mission9(realTown(M9_WATER), 7, from).init();
  const ph = new Photographer(m).attach();
  m.start();
  m.times.adrift = 0;
  for (const o of ['mug', 'dinghy', 'painter']) m.setObjective(o, 'done');
  m.setObjective('shot', 'active');
  m.times.fired = m.elapsed;
  const hold = (e: number, n: number, yaw: number) => {
    m.gull.spawn(v3(e, n, m.world.waterLevel + 14), yaw, 0);
    m.gull.setMode(Mode.Air);
    m.gull.launched = true;
  };
  const run = (s: number, each: () => void) => {
    const out: string[] = [];
    for (let i = 0; i < s * 60; i++) {
      each();
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) out.push(e.type === 'print' ? `print ${e.print.id}` : e.type === 'radio' ? e.text : '');
    }
    return out.filter(Boolean);
  };
  return { m, ph, hold, run };
}
const AT = { e: LIGHTER9.e + 90, n: LIGHTER9.n - 40 };
const TO = Math.atan2(LIGHTER9.e - AT.e, LIGHTER9.n - AT.n);

describe('she waits for her spotter', () => {
  it('watched, she goes when the moment she must be given is over; and no print is due', () => {
    const { m, ph, hold, run } = fired();
    run(30, () => hold(AT.e, AT.n, TO));
    expect(m.times.burst - m.times.struck).toBeGreaterThanOrEqual(SHOT.pause);
    expect(m.times.burst - m.times.struck).toBeLessThan(SHOT.pause + 0.1);
    expect(m.seen).toBe(true);
    expect(ph.shown.has('m9:reveal')).toBe(false);
    expect(ph.endPrints('complete').map((p) => p.caption)).toContain(MOMENT_PRINTS.m9!.kept);
  });

  it('with its back to her she waits; her Captain says so once; she goes within the second of its turning round', () => {
    const { m, hold, run } = fired();
    const said = run(26, () => hold(AT.e, AT.n, TO + Math.PI));
    expect(m.times.struck).toBeGreaterThan(0);
    expect(m.times.burst).toBe(-1);
    expect(m.prompt()).toMatch(/^Turn, and look at the lighter/);
    expect(said.filter((t) => t.includes('Pilot is looking the other way')).length).toBe(1);
    const t = m.elapsed;
    run(2, () => hold(AT.e, AT.n, TO));
    expect(m.times.burst - t).toBeGreaterThan(0);
    expect(m.times.burst - t).toBeLessThan(1);
    expect(m.seen).toBe(true);
  });

  it('never looked at, she goes all the same, and the player is shown a print of it a breath later, once', () => {
    const { m, hold, run } = fired();
    const said = run(48, () => hold(AT.e, AT.n, TO + Math.PI));
    expect(m.times.burst - m.times.struck).toBeCloseTo(WATCH.most, 0);
    expect(m.seen).toBe(false);
    expect(said.filter((t) => t === 'print m9:reveal').length).toBe(1);
  });

  it('too near to be safe, she waits for that too, and the marker and the prompt both say where clear is', () => {
    const { m, hold, run } = fired();
    const near = { e: LIGHTER9.e + 25, n: LIGHTER9.n - 12 };
    run(12, () => hold(near.e, near.n, TO));
    expect(m.times.burst).toBe(-1);
    expect(m.prompt()).toMatch(/^Fly clear of the lighter/);
    const mk = m.shotMark();
    expect(Math.hypot(mk.e - LIGHTER9.e, mk.n - LIGHTER9.n)).toBeGreaterThan(SHOT.clear + 12);
  });
});

describe('the print of it', () => {
  it('has a clear eye off her stern, and in it Private Kulik in his dinghy, well clear, with his mug, and nobody aboard', () => {
    const m = new Mission9(realTown(M9_WATER), 7).init();
    const p = new Photographer(m).moment!;
    const { eye, at, fov } = p.shot;
    expect(clearLine(m.world, eye, at)).toBe(true);
    expect(eye.h - m.world.waterLevel).toBeGreaterThan(1.5);
    expect(m.world.cellTop(eye.e, eye.n)).toBeLessThan(m.world.waterLevel);
    const k = p.stage!.find((s) => 'person' in s.who && s.who.person === 'kulik')!;
    expect(k.mug).toBe(true);
    expect(Math.hypot(k.pos.e - LIGHTER9.e, k.pos.n - LIGHTER9.n)).toBeGreaterThan(SHOT.clear);
    // He is in the frame: within the lens either way of its middle line, nearer the camera than she is.
    const d = Math.hypot(at.e - eye.e, at.n - eye.n);
    const dk = Math.hypot(k.pos.e - eye.e, k.pos.n - eye.n);
    expect(dk).toBeLessThan(d * 0.6);
    const half = (fov * Math.PI) / 360;
    const off = Math.atan2(k.pos.e - eye.e, k.pos.n - eye.n) - Math.atan2(at.e - eye.e, at.n - eye.n);
    expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(Math.atan(1.4 * Math.tan(half)));
    expect(Math.atan2(at.h - eye.h, d) - Math.atan2(k.pos.h - eye.h, dk)).toBeLessThan(half);
    for (const c of Object.values(MOMENT_PRINTS.m9!)) if (typeof c === 'string') expect(c.length, c).toBeLessThanOrEqual(70);
  });
});
