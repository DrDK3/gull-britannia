/**
 * File 2's banner (beats m2.banner_seen and m2.banner_down, Design C2.3): one guy-rope, a poor clove hitch, and
 * {interact} at the hitch brings the banner down on the platform party. Rules on their own, then flown with the
 * player's inputs only (m2banner.pilot below).
 */
import { describe, expect, it } from 'vitest';
import { fileRecord } from '../../src/gull/game/awards';
import { Coach } from '../../src/gull/game/coach';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { BANNER, LAP, M2, Mission2, paradeE } from '../../src/gull/game/m2';
import type { MissionEvent, Results } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { line } from '../../src/gull/game/story';
import { v3, type World } from '../../src/gull/game/world';
import { CovePilot } from './m1pilot';
import { m1World } from './m1world';
import { realTown } from './realtown';

const DT = 1 / 60;
const run = (m: Mission2, seconds: number, until?: () => boolean, out: MissionEvent[] = []) => {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, NO_CONTROLS);
    out.push(...m.takeEvents());
    if (until?.()) return true;
  }
  return until ? until() : true;
};
const radio = (ev: MissionEvent[]) => ev.flatMap((e) => (e.type === 'radio' ? [e.text] : []));
const fall = (m: Mission2) => m.bannerProp.data?.['fall'] as number;

function mission(world: World = m1World()): Mission2 {
  const m = new Mission2(world, 11).init();
  m.start();
  return m;
}

/** The gull standing by the peg, facing it. */
function atTheHitch(m: Mission2): void {
  const k = m.hitch();
  m.gull.spawn(v3(k.e - 0.7, k.n, k.h - BANNER.knot + 0.05), Math.PI / 2);
  m.gull.setMode(Mode.Ground);
}

describe('the banner and its clove hitch', () => {
  it('hangs under the canopy’s front edge; its rope runs from the south corner down to a peg on the pavement', () => {
    const m = mission();
    const c = m.bannerCorner();
    const k = m.hitch();
    expect(c.h).toBeCloseTo(m.deckTop + BANNER.top, 5);
    expect(c.n).toBeLessThan(M2.stand.n);
    // The peg is on the pavement, clear of the stand, of the road the parade marches on, and of Osipov.
    expect(k.e).toBeLessThan(M2.stand.e - M2.stand.w / 2);
    expect(k.e).toBeGreaterThan(paradeE(k.n) + M2.chaosArea.eMax);
    expect(k.n).toBeLessThan(M2.stand.n - M2.stand.l / 2);
    expect(Math.hypot(k.e - M2.osipov.e, k.n - M2.osipov.n)).toBeGreaterThan(4);
    expect(fall(m)).toBe(0);
    expect(m.bannerDown).toBe(false);
  });

  it('Mother mentions it once, when the operative looks at the rope', () => {
    const m = mission();
    const ev: MissionEvent[] = [];
    run(m, 12, undefined, ev);
    expect(radio(ev)).not.toContain(line('m2.banner_seen'));
    const k = m.hitch();
    const c = m.bannerCorner();
    const mid = v3((k.e + c.e) / 2, (k.n + c.n) / 2, (k.h + c.h) / 2);
    // Hovering 14 m south-west of it, looking at it.
    const at = v3(mid.e - 10, mid.n - 10, mid.h + 4);
    for (let i = 0; i < 90; i++) {
      m.gull.spawn(at, Math.atan2(mid.e - at.e, mid.n - at.n), Math.atan2(mid.h - at.h, Math.hypot(mid.e - at.e, mid.n - at.n)));
      m.gull.setMode(Mode.Air);
      m.step(DT, NO_CONTROLS);
      ev.push(...m.takeEvents());
    }
    run(m, 8, undefined, ev);
    expect(radio(ev).filter((t) => t === line('m2.banner_seen'))).toHaveLength(1);
    // The line names the action by its id; the interface puts the binding in.
    expect(line('m2.banner_seen')).toContain('{interact}');
  });

  it('{interact} at the hitch brings it down on the platform party; Voronova leaves the lectern for over ten seconds', () => {
    const m = mission();
    const ev: MissionEvent[] = [];
    run(m, 1, undefined, ev);
    atTheHitch(m);
    run(m, 0.1, undefined, ev);
    expect(m.prompt()).toBe('{interact} Slip the clove hitch');
    // What the player sees: the hitch's prompt, not the lesson on tagging Voronova (who is in sight from the peg).
    const coach = new Coach(m);
    coach.step(DT);
    expect(coach.prompt()?.text).toMatch(/Slip the clove hitch/);
    const level = m.alert.level;
    m.interact();
    expect(m.bannerDown).toBe(true);
    expect(m.prompt()).not.toMatch(/clove hitch/);
    run(m, 0.1, undefined, ev);
    expect(radio(ev)).toContain(line('m2.banner_down'));
    expect(m.voronova.state).toBe(GuardState.Distracted);
    expect(m.voronova.distractionKind()).toBe('banner');
    expect(m.objectiveState('document')).toBe('active');
    // One incident, one rung.
    expect(m.alert.level - level).toBeLessThanOrEqual(1);
    // The cloth comes down over a second and a half, and stays down.
    run(m, BANNER.fall + 0.1, undefined, ev);
    expect(fall(m)).toBe(1);
    // The lectern unattended: she is busy (under the cloth, then at the corner looking at the rope) for most of it.
    let busy = 0;
    let away = 0;
    for (let i = 0; i < 16 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      if (m.voronova.isBusy()) busy += DT;
      if (m.voronova.state === GuardState.Distracted) away += DT;
    }
    expect(busy).toBeGreaterThan(10);
    expect(away).toBeGreaterThan(12);
    expect(fall(m)).toBe(1);
    // Pulled again: nothing (the rope has gone).
    atTheHitch(m);
    m.step(DT, NO_CONTROLS);
    expect(m.prompt()).not.toMatch(/clove hitch/);
  });

  it('the Order taken while she is under the banner: delivered, a Saboteur, and Glory To', () => {
    const m = mission();
    const n = new Narrator(m).attach();
    run(m, 1);
    atTheHitch(m);
    run(m, 0.1);
    m.interact();
    run(m, 1.5);
    expect(m.voronova.isBusy()).toBe(true);
    m.gull.spawn(v3(M2.lectern.e + 0.6, M2.lectern.n, m.deckTop + 1.4), -Math.PI / 2);
    m.gull.setMode(Mode.Air);
    m.interact();
    expect(m.beak).toBe(m.document);
    expect(m.orderTakenDuring).toBe('banner');
    m.gull.spawn(v3(m.pot.pos.e, m.pot.pos.n + 0.5, m.pot.pos.h + 2), 0);
    m.gull.setMode(Mode.Air);
    m.interact();
    expect(m.document.state).toBe(ItemState.Delivered);
    let r: Results | undefined;
    for (let i = 0; i < (LAP.cap + 5) * 60 && !r; i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) if (e.type === 'finished') r = e.results;
    }
    expect(r).toBeDefined();
    if (m.stats.spotted === 0) expect(m.approach().id).toBe('saboteur');
    const rec = fileRecord(m, n.chronicle.facts, r!)!;
    expect(rec.awarded.map((a) => a.id)).toContain('m2.glory_to');
  });

  it('left alone, it stays up', () => {
    const m = mission();
    run(m, 30);
    expect(fall(m)).toBe(0);
    expect(m.bannerDown).toBe(false);
  });
});

// ------------------------------------------------------------------ flown

/** Fly at a point, slowing as it nears, until `done` (pressWhen's flying, without the press). */
function approach(p: CovePilot, to: () => ReturnType<typeof v3>, done: () => boolean, seconds: number): boolean {
  const g = p.g;
  for (let i = 0; i < seconds * 60; i++) {
    if (done()) return true;
    const t = to();
    if (i % 60 === 0) p.note(`  at ${g.pos.e.toFixed(1)} ${g.pos.n.toFixed(1)} h ${g.pos.h.toFixed(1)} mode ${g.mode} air ${g.airSpeed.toFixed(1)}`);
    const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
    const dh = t.h - g.pos.h;
    p.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), Math.max(-1.3, Math.min(0.6, Math.atan2(dh, Math.max(flat, 0.5)))));
    if (g.mode !== Mode.Air) p.step({ flap: i % 20 < 10 });
    else {
      const near = flat < 10;
      p.step({ back: near && g.airSpeed > 5, forward: !near && g.airSpeed < 10, flap: dh > 0.6 && g.airSpeed < 12 });
    }
  }
  return done();
}

export interface BannerFlight {
  p: CovePilot;
  m: Mission2;
  n: Narrator;
}

/**
 * From St Saviour's roof, round by the river behind the stand to the pavement south of it, down to the peg; slip the
 * hitch; up along the front of the stand under the canopy to the lectern while she is under the cloth; out over the
 * road and away to the Dorothy May.
 */
export function bannerRun(world: World, seed = 11, wait = 0): BannerFlight {
  const m = new Mission2(world, seed).init();
  const n = new Narrator(m).attach();
  m.start();
  const p = new CovePilot(m as never);
  const g = p.g;
  if (wait) p.hold(wait);
  p.takeOff();
  const k = m.hitch();
  // handoff: (parade2) from the station roof (the file's start now): back over the town behind the fronts, onto the line
  // it used to fly from St Saviour's; round to the south, and in low from the south-west to the peg.
  p.cruiseTo(v3(-350, 300, 30), 14, 60, 30);
  p.cruiseTo(v3(-300, 250, 30), 14, 60, 30);
  p.cruiseTo(v3(k.e - 6, k.n - 8, k.h + 3), 3, 40, 12);
  p.note(`over the pavement: spotted ${m.stats.spotted}`);
  const slipped = p.pressWhen(/Slip the clove hitch/, k, 25);
  p.note(`slipped: ${slipped}; spotted ${m.stats.spotted}; Voronova ${m.voronova.distractionKind() || m.voronova.state}`);
  // Brake, turning to face up the front of the stand; then up it, outside the posts, and in to the lectern.
  for (let i = 0; i < 90 && g.mode === Mode.Air && g.airSpeed > 2.5; i++) {
    p.look(0, 0.1);
    p.step({ back: true });
  }
  const doc = () => m.document.pos;
  const front = () => v3(M2.stand.e - M2.stand.w / 2 - 1.0, doc().n - 0.6, doc().h + 0.4);
  approach(p, front, () => Math.hypot(g.pos.e - front().e, g.pos.n - front().n) < 1.2, 12);
  p.note(`at the front: ${g.pos.e.toFixed(1)} ${g.pos.n.toFixed(1)} ${(g.pos.h - m.deckTop).toFixed(1)} above the deck`);
  const lectern = { ...front() };
  const got = p.pressWhen(/Snatch/, v3(doc().e, doc().n, doc().h + 0.2), 10);
  p.note(`snatched: ${got} (${m.beak?.name ?? 'nothing'}); taken during ${m.orderTakenDuring}; spotted ${m.stats.spotted}`);
  // Away: round on a wingtip (braking while the bird is more than 50 degrees off its line), then fast at a point 19 m
  // off the front of the stand and 2 m south of the lectern; then wide of Kulik to the Boat Float. Once the banner is
  // down Kulik looks west from the north end and Osipov east from the south end, and the Lieutenant, out from under
  // the cloth five seconds after the hitch, walks south to look at the rope. The way out is the wedge between her eye
  // and his: west by south, and no further north than the lectern. (It once flew west-south-west for 3 s by the clock:
  // a pilot that slipped the hitch on its first pass, as the town of December's bake has it, was 16 m off in her eye
  // with the Order in its beak; and one that took the Order flying north went 6 m north before it turned, into his.)
  const out = v3(M2.stand.e - M2.stand.w / 2 - 18.7, lectern.n - 2.1, 0);
  for (let i = 0; i < 6 * 60 && g.pos.e > out.e + 1.5; i++) {
    const want = Math.atan2(out.e - g.pos.e, out.n - g.pos.n);
    p.look(want, 0.15);
    const off = Math.abs(Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)));
    p.step(g.mode === Mode.Air ? (off > 0.9 ? { back: true } : { forward: true, flap: true }) : { flap: i % 20 < 10 });
  }
  p.note(`away to ${(g.pos.h - m.deckTop).toFixed(1)} m over the deck at ${g.pos.e.toFixed(0)} ${g.pos.n.toFixed(0)}; spotted ${m.stats.spotted}`);
  const pot = m.pot.pos;
  p.cruiseTo(v3(M2.stand.e - 30, M2.stand.n + 12, 25), 6, 30);
  p.cruiseTo(v3(pot.e, pot.n, pot.h + 3), 16, 90);
  const delivered = p.pressWhen(/Deliver/, pot, 30);
  p.note(`delivered: ${delivered}`);
  p.hold(LAP.cap + 5, {}, () => !!p.results); // (W-11) the flight home, then the sheet
  return { p, m, n };
}

describe('the banner, flown with the player’s inputs only', () => {
  for (const [name, world] of [
    ['the stand-in town', m1World],
    ['the real town', realTown],
  ] as const) {
    it(`on ${name}: down to the peg, the hitch slipped, the Order taken under her nose and delivered; Glory To`, () => {
      const { p, m, n } = bannerRun(world());
      const story = p.log.join('\n');
      expect(m.bannerDown, story).toBe(true);
      expect(m.orderTakenDuring, story).toBe('banner');
      expect(m.delivered, story).toBe(true);
      expect(p.results, story).toBeDefined();
      expect(m.stats.spotted, story).toBe(0);
      expect(p.results!.lines.some((l) => l[0].startsWith('Approach: Saboteur')), story).toBe(true);
      const rec = fileRecord(m, n.chronicle.facts, p.results!)!;
      expect(rec.awarded.map((a) => a.id)).toContain('m2.glory_to');
    });
  }
});
