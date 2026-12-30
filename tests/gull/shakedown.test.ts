/**
 * (shakedown) The first hour, played from the title as a stranger: what it met in File 1, each held by the player's
 * inputs only (pilot.ts) on the real town with the game's movers, the coach stepped beside the file.
 */
import { describe, expect, it } from 'vitest';
import { Coach } from '../../src/gull/game/coach';
import { Mode } from '../../src/gull/game/gull';
import { GuardState } from '../../src/gull/game/guard';
import { ItemState } from '../../src/gull/game/items';
import { M1, type Mission1 } from '../../src/gull/game/m1';
import type { MissionEvent } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { layOrders } from './ordersPilot';
import { Pilot } from './pilot';
import { Stranger, layFile } from './stranger';

/** The roof across the slip from the sentry, which is no named perch: the one the stranger chose. */
const ROOF = { e: -307, n: 88 };

/** The pilot, with the coach beside it and every line said kept with its second. */
class Played extends Pilot {
  readonly coach: Coach;
  readonly said: { t: number; text: string }[] = [];
  readonly shown: { t: number; text: string }[] = [];

  constructor(override readonly m: Mission1) {
    super(m);
    this.coach = new Coach(m);
  }

  override step(...a: Parameters<Pilot['step']>): void {
    super.step(...a);
    this.coach.step(1 / 60);
    for (const e of this.m.takeEvents() as MissionEvent[]) if (e.type === 'radio') this.said.push({ t: this.m.elapsed, text: e.text });
    if (this.now !== (this.shown[this.shown.length - 1]?.text ?? '')) this.shown.push({ t: this.m.elapsed, text: this.now });
  }

  get now(): string {
    return this.coach.prompt()?.text ?? '';
  }

  heard(re: RegExp): { t: number; text: string } | undefined {
    return this.said.find((x) => re.test(x.text));
  }

  /** {land} held, looking at a point, until it is down. */
  down(at: V3, seconds = 20): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      if (this.g.mode === Mode.Ground) return true;
      this.lookAt(at);
      this.step(this.g.mode === Mode.Air ? { land: true } : {});
    }
    return false;
  }
}

function begin(seed = 1000): Played {
  const { m } = layFile('m1', { seed });
  const p = new Played(m as Mission1);
  m.start();
  return p;
}

/** From the nest to the station's roof, as the lessons ask. */
function toTheRoof(p: Played): void {
  p.takeOff();
  expect(p.landOn(p.m.perches.find((x) => x.id === 'station')!)).toBe(true);
  expect(p.m.inLessons()).toBe(false);
}

/** To the clerk's chips, and one of them eaten. */
function lunch(p: Played): void {
  const chip = p.m.chips[0]!.pos;
  expect(p.flyTo(v3(chip.e, chip.n, chip.h + 5), 14, 40)).toBe(true);
  expect(p.down(chip)).toBe(true);
  for (let i = 0; i < 15 * 60 && !p.m.beak; i++) {
    if (/^\{interact\}|then \{interact\}/.test(p.now) && i % 60 === 0) p.m.press('interact');
    p.look(Math.atan2(chip.e - p.g.pos.e, chip.n - p.g.pos.n), 0);
    p.step({ forward: !p.m.findGrabbable() });
  }
  expect(p.m.beak?.isFood).toBe(true);
  p.m.press('eat');
  expect(p.hold(6, {}, () => p.m.lunchDone)).toBe(true);
}

describe('File 1 as a stranger meets it (shakedown)', () => {
  it('on the station roof the radio and the marker are about one thing: lunch', () => {
    const p = begin();
    toTheRoof(p);
    const from = p.m.elapsed;
    p.hold(8);
    const first = p.said.find((x) => x.t >= from - 0.5)!;
    expect(first.text).toMatch(/chips/);
    expect(first.text).not.toMatch(/Bayard/);
    expect(p.m.currentOrder()?.id).toBe('lunch');
  });

  it('fed, it is sent on to the cove, and is not offered another chip for as long as it stands there', () => {
    const p = begin();
    toTheRoof(p);
    lunch(p);
    p.hold(1);
    expect(p.now).toMatch(/Bayard’s Cove/);
    const from = p.shown.length;
    p.hold(8);
    expect(p.shown.slice(from).filter((x) => /[Cc]hip/.test(x.text))).toEqual([]);
    p.hold(20);
    expect(p.heard(/Morale restored.*Bayard’s Cove/)).toBeTruthy();
    expect(p.heard(/^On the roof\. Feet first/)?.t ?? 0).toBeLessThan(40);
  });

  it('down on any roof with a view of the sentry, it is told to scout him, not to take off', () => {
    const p = begin();
    toTheRoof(p);
    lunch(p);
    const at = v3(ROOF.e, ROOF.n, p.m.world.footAt(ROOF.e, ROOF.n));
    expect(p.flyTo(v3(at.e, at.n, at.h + 5), 14, 60)).toBe(true);
    expect(p.down(at)).toBe(true);
    expect(p.g.isPerched() && !!p.g.perch).toBe(false);
    const eye = p.g.eye();
    expect(p.m.lineOfSight(eye, p.m.sentry.headPosition())).toBe(true);
    p.hold(1.5);
    expect(p.now).toBe('Keep {scout} on the sentry until he is tagged.');
    // Doing as it says tags him.
    for (let i = 0; i < 8 * 60 && !p.m.sentry.tagged; i++) {
      p.lookAt(p.m.sentry.headPosition());
      p.step({ scout: true });
    }
    expect(p.m.sentry.tagged).toBe(true);
  });

  it('“There’s your sentry” is said with him in the view', () => {
    const p = begin();
    toTheRoof(p);
    lunch(p);
    let seen = false;
    const check = () => {
      if (seen || !p.heard(/^There’s your sentry/)) return;
      seen = true;
      const eye = p.g.eye();
      const h = p.m.sentry.headPosition();
      const off = Math.atan2(h.e - eye.e, h.n - eye.n) - p.g.yaw;
      expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(0.7);
      expect(Math.hypot(h.e - eye.e, h.n - eye.n)).toBeLessThan(85);
      expect(p.m.lineOfSight(eye, h)).toBe(true);
    };
    const at = v3(ROOF.e, ROOF.n, p.m.world.footAt(ROOF.e, ROOF.n));
    // (secondlook) Set down there with its back to him: flown there the radio is now free on the way in, he is in the view,
    // and she says it then.
    p.g.spawn(v3(at.e, at.n, at.h + 0.4), 0);
    // Looking the other way, up the river, he is not pointed out; turned to, he is.
    for (let i = 0; i < 25 * 60; i++) {
      p.look(0, 0);
      p.step();
      check();
    }
    expect(seen).toBe(false);
    for (let i = 0; i < 25 * 60 && !seen; i++) {
      p.lookAt(p.m.sentry.headPosition());
      p.step();
      check();
    }
    expect(seen || p.m.sentry.tagged).toBe(true);
  });

  it('no aircraft is announced in the first half minute of looking at the sentry', () => {
    const p = begin();
    toTheRoof(p);
    lunch(p);
    p.flyTo(v3(M1.table.e, M1.table.n + 60, 18), 20, 60);
    expect(p.m.quietSky()).toBe(true);
    expect(p.m.jets.allowed()).toBe(false);
    p.hold(45);
    expect(p.m.quietSky()).toBe(false);
  });

  it('the dispatch taken in his face and knocked away: the screen says where it is, and nobody says “You have it”', () => {
    let lost = 0;
    for (const seed of [1000, 8919]) {
      const p = begin(seed);
      toTheRoof(p);
      const d = p.m.dispatch;
      p.flyTo(v3(M1.table.e, M1.table.n + 12, 9), 12, 60);
      p.down(d.pos);
      if (p.g.perch?.id === 'lamp') {
        p.hold(0.4, { flap: true });
        p.down(d.pos);
      }
      // On the table until he is on to it; then the one snatch, and it stands there.
      p.hold(12, {}, () => p.m.sentry.state !== GuardState.Routine);
      p.hold(20, {}, () => {
        if (!p.m.beak && d.state === ItemState.Placed) p.m.press('interact');
        return p.m.strayItem() === d;
      });
      if (p.m.strayItem() !== d) continue;
      p.hold(4, {}, () => p.g.mode !== Mode.Tumble);
      lost++;
      const from = p.m.elapsed;
      p.hold(0.5);
      expect(p.now).toMatch(/dispatch/i);
      p.hold(14);
      if (p.m.beak) continue;
      expect(p.now).toMatch(/dispatch/i);
      expect(p.said.filter((x) => x.t > from && /^You have it/.test(x.text))).toEqual([]);
      expect(p.said.filter((x) => x.t > from + 7 && /threw his cap/.test(x.text))).toEqual([]);
    }
    expect(lost).toBeGreaterThan(0);
  });
});

describe('Files 2 and 3 as a stranger meets them (shakedown)', () => {
  it('File 3 begins on the nest with an order to take off, and is not told how to walk instead', () => {
    const { m } = layFile('m3', { seed: 1000 });
    const p = new Played(m as unknown as Mission1);
    m.start();
    expect(m.currentOrder()?.text).toMatch(/[Tt]ake off/);
    p.hold(5);
    expect(p.shown.filter((x) => /walk/.test(x.text))).toEqual([]);
  });

  it('File 4: on the way home with the wheel, nobody introduces Borovsky, and nobody asks the gull to stop and hang in the wind', () => {
    const { m } = layFile('m4', { seed: 1000 });
    const s = new Stranger(m);
    let got = -1;
    const hang: string[] = [];
    s.each = () => {
      if (!m.beak?.isMission) return;
      if (got < 0) got = m.elapsed;
      if (/hang in it/.test(s.coach.prompt()?.text ?? '')) hang.push(m.elapsed.toFixed(1));
    };
    m.start();
    s.play(300);
    expect(got).toBeGreaterThan(0);
    expect(m.objectives.find((o) => o.id === 'deliver')?.state ?? m.objectives.map((o) => `${o.id}:${o.state}`).join(' ')).toBe('done');
    expect(hang).toEqual([]);
    expect(s.aired.filter((x) => x.t > got + 0.5 && /Borovsky on the casing/.test(x.text))).toEqual([]);
  });

  it('File 2: with the Wing up behind it, nobody tells the leader to go and signal the Wing', () => {
    const { m } = layFile('m2', { seed: 1000 });
    const s = new Stranger(m);
    let up = -1;
    const late: string[] = [];
    s.each = () => {
      if (up < 0 && m.objectiveState('signal') === 'done') up = m.elapsed;
    };
    s.play(60);
    for (const x of s.aired) if (up >= 0 && x.t > up + 0.5 && /Signal them from there/.test(x.text)) late.push(`${x.t.toFixed(1)}: ${x.text}`);
    expect(up).toBeGreaterThan(0);
    expect(late).toEqual([]);
  });
});

describe('what a new player waits beside (shakedown)', () => {
  it('Mrs Pascoe has more than one thing to say at her door, and nothing is cooling on an empty sill', () => {
    const p = begin();
    const { m } = p;
    const lines: string[] = [];
    let was = '';
    const hear = (s: number) => {
      for (let i = 0; i < s * 60; i++) {
        p.step();
        const t = m.watch.baker.speech?.text ?? '';
        if (t !== was && t && t !== 'Now. Those pasties.') lines.push(t);
        was = t;
      }
    };
    hear(110);
    expect(lines.length).toBeGreaterThan(3);
    expect(new Set(lines).size).toBeGreaterThan(2);
    for (let i = 1; i < lines.length; i++) expect(lines[i], `said twice running, ${i}`).not.toBe(lines[i - 1]);
    // The pasty gone (not by the operative: nobody has shouted).
    m.pasty.take();
    hear(20);
    lines.length = 0;
    hear(60);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.filter((x) => /Cooling|Pasties at one/.test(x))).toEqual([]);
  });

  it('free flight: the marker does not follow the tank across the town past another order’s paper', () => {
    const { m, p } = layOrders(['tank:any', 'delivery:bandstand']);
    const paper = m.items.find((x) => x.kind === 'minute')!.pos;
    const far = (x: V3) => Math.hypot(x.e - m.gull.pos.e, x.n - m.gull.pos.n);
    p.flyTo(v3(ROOF.e, ROOF.n, 16), 14, 60);
    const roof = v3(ROOF.e, ROOF.n, m.world.footAt(ROOF.e, ROOF.n));
    for (let i = 0; i < 20 * 60 && m.gull.mode !== Mode.Ground; i++) {
      p.lookAt(roof);
      p.step({ land: true });
    }
    let worst = 0;
    for (let i = 0; i < 150 * 60; i++) {
      p.step();
      const T = m.currentTarget();
      if (T) worst = Math.max(worst, far(T) / Math.max(200, far(paper)));
    }
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(worst).toBeLessThan(1.3);
  });
  it('free flight: a delivery says to fetch the paper until it is in the beak, and then where it goes', () => {
    const { m, p } = layOrders(['delivery:bandstand']);
    p.step();
    const line = () => m.currentOrder()!.text;
    expect(line()).toMatch(/^Fetch the paper for the bandstand/i);
    const paper = m.items.find((x) => x.kind === 'minute')!;
    p.flyTo(v3(paper.pos.e, paper.pos.n, paper.pos.h + 5), 12, 90);
    for (let i = 0; i < 40 * 60 && !m.beak; i++) {
      p.lookAt(paper.pos);
      if (m.findGrabbable()) m.press('interact');
      p.step(m.gull.mode === Mode.Ground ? { forward: !m.findGrabbable() } : { land: true });
    }
    expect(m.beak?.kind).toBe('minute');
    // (The bill is made up four times a second.)
    for (let i = 0; i < 30; i++) p.step();
    expect(line()).toMatch(/^Take a paper to /);
  });
});
