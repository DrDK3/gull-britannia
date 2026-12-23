/**
 * The batteries' crews answer the klaxon (the lead; the last of O-79, the owner, 22 December 2026: "I want SAM modules
 * to come to life as the gull passes"). A post of the garrison calls its own people to the gull however far off it is
 * (Townsfolk.call), and the mission calls a site's crew when its klaxon goes (SamPlay.callCrew): the men with field
 * glasses point the gull out and keep the arm out while the launchers come round; the duty officer looks up from his
 * clipboard, then writes it down.
 *
 * Held here: one called turns to the gull, in his own time, takes the pose told and keeps it up as long as told, then
 * is back as he stood; it is a thing seen and no more (one answer, marked as from further off; no voice, no incident,
 * and Mother says nothing of it); nobody beside the gull waits for it; nobody is called twice at once, nor out of a
 * meeting of his own, nor when cleared off a file's ground; and on the real town a site's klaxon calls that site's men
 * and nobody else's, once a klaxon.
 */
import { describe, expect, it } from 'vitest';
import { BATTERY_CREW, BATTERY_CREW_GROUP, batteryList, crewAt } from '../../src/gull/game/battery';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission } from '../../src/gull/game/mission';
import { CREW_NOTE_S, CREW_POINT_S } from '../../src/gull/game/samPlay';
import { KLAXON_GAP_S, SAM_QUIET_S, SLEEP_AFTER_S, SamPractice, type SamRun } from '../../src/gull/game/samPractice';
import { listSolids } from '../../src/gull/game/scenery';
import { ACTS, ACT_S, CALL_NOTICE_S, LOOK, Townsfolk, WINDUP, type StandingPlan } from '../../src/gull/game/townsfolk';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { testWorld } from './helpers';

const DT = 1 / 60;
const QUAY = 2;
const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

class Quay extends Mission {
  constructor(private readonly at: V3) {
    super(testWorld(), 7);
  }
  protected setup(): void {
    this.id = 'quay';
    this.spawnGull(this.at, 0);
  }
}

const stand = (e: number, n: number, x: Partial<StandingPlan> = {}): StandingPlan => ({ e, n, h: QUAY, floating: false, facing: Math.PI, act: ACTS.idle, look: LOOK.garrison, child: false, scale: 1, group: Math.round(e * 100 + n), ...x });

function quay(people: StandingPlan[], gull: V3) {
  const m = new Quay(gull);
  const folk = new Townsfolk({ standing: people, walkers: [], routeLength: () => 80, routeAt: (_s, s) => ({ e: -30, n: -40 + s }), walkAt: (w) => ({ e: -30 + w.side, n: -40 + w.s, de: 0, dn: w.dir }), feet: () => QUAY });
  m.world.movers.add(folk);
  m.init();
  m.start();
  const said: string[] = [];
  const sounds: string[] = [];
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      m.step(DT, NO_CONTROLS);
      for (const ev of m.takeEvents()) {
        if (ev.type === 'radio') said.push(ev.text);
        if (ev.type === 'sfx') sounds.push(ev.name);
      }
    }
  };
  return { m, folk, step, said, sounds };
}

describe('a post calls its own people to the gull', () => {
  // Three of a crew on the quay, thirty-six metres and more from a gull standing at (-20, 0): too far for any answer
  // of the town's own (HAIL.farPerched is 20 m).
  const GLASSES = 4201;
  const BOARD = 4202;
  const crew = () => [stand(-62, 12, { group: GLASSES, prop: 'glasses', act: ACTS.watch }), stand(-58, -14, { group: BOARD, prop: 'clipboard', act: ACTS.hold }), stand(-56, 4, { group: 4203, prop: 'glasses', act: ACTS.watch })];
  const GULL = v3(-20, 0, QUAY + 0.3);
  const bearing = (f: { mover: { pose: { e: number; n: number } } }, g: V3) => Math.atan2(g.e - f.mover.pose.e, g.n - f.mover.pose.n);

  it('the man with glasses turns to it in his own time, points, keeps the arm out as long as told, and is back as he stood', () => {
    const x = quay(crew(), GULL);
    const f = x.folk.folk.find((p) => p.group === GLASSES)!;
    x.step(30);
    expect(f.phase).toBe('calm');
    expect(f.pose).toBe('own');
    expect(x.folk.call(GLASSES, 'point', CREW_POINT_S)).toBe(true);
    expect(x.folk.called).toBe(1);
    // Looking for it first: no arm yet.
    expect(f.phase).toBe('notice');
    expect(f.noticeFor).toBeGreaterThanOrEqual(CALL_NOTICE_S[0]);
    expect(f.noticeFor).toBeLessThanOrEqual(CALL_NOTICE_S[1]);
    x.step(Math.round((f.noticeFor - 0.1) / DT));
    expect(f.pose).toBe('look');
    // The arm is out by the notice and the wind-up, at the gull.
    x.step(Math.round((0.1 + WINDUP.point + 0.2) / DT));
    expect(f.pose).toBe('point');
    expect(turn(f.facing, bearing(f, x.m.gull.pos))).toBeLessThan(0.05);
    // And stays out: a town's point is two seconds, this one is as long as the post said.
    expect(CREW_POINT_S).toBeGreaterThan(ACT_S.point + 2);
    x.step(Math.round((CREW_POINT_S - 0.5) / DT));
    expect(f.pose).toBe('point');
    expect(f.phase).toBe('act');
    // Then down, a last look, and back as he stood.
    x.step(Math.round(2.2 / DT));
    expect(f.phase).toBe('calm');
    expect(f.pose).toBe('own');
    expect(f.facing).toBe(f.home!.facing);
    expect(f.hold).toBeUndefined();
  });

  it('the duty officer looks up, then writes it down facing it', () => {
    const x = quay(crew(), GULL);
    const f = x.folk.folk.find((p) => p.group === BOARD)!;
    x.step(30);
    expect(x.folk.call(BOARD, 'note', CREW_NOTE_S)).toBe(true);
    x.step(Math.round((f.noticeFor - 0.1) / DT));
    expect(f.pose).toBe('look');
    x.step(Math.round((0.1 + WINDUP.note + 0.3) / DT));
    // Head down to the clipboard (his own act), turned to where the gull is.
    expect(f.pose).toBe('own');
    expect(f.phase).toBe('act');
    expect(turn(f.facing, bearing(f, x.m.gull.pos))).toBeLessThan(0.05);
    expect(turn(f.facing, f.home!.facing)).toBeGreaterThan(0.5);
    x.step(Math.round((CREW_NOTE_S - 0.6) / DT));
    expect(f.phase).toBe('act');
    x.step(Math.round(2.2 / DT));
    expect(f.phase).toBe('calm');
    expect(f.facing).toBe(f.home!.facing);
  });

  it('is a thing seen and no more: one answer each, marked as from further off; no voice, no incident, no line', () => {
    const x = quay(crew(), GULL);
    x.step(30);
    const before = x.sounds.length;
    x.folk.call(GLASSES, 'point', CREW_POINT_S);
    x.folk.call(BOARD, 'note', CREW_NOTE_S);
    x.step(Math.round(14 / DT));
    const log = x.m.people.log;
    expect(log.map((l) => l.answer).sort()).toEqual(['note', 'point']);
    expect(log.every((l) => l.far === true)).toBe(true);
    expect(x.m.people.stats.voices).toBe(0);
    expect(x.sounds.length).toBe(before);
    expect(x.m.alert.log).toHaveLength(0);
    expect(x.said).toHaveLength(0);
    // The third man, of another group, never moved.
    const other = x.folk.folk.find((p) => p.group === 4203)!;
    expect(other.phase).toBe('calm');
    expect(other.pose).toBe('own');
    expect(other.facing).toBe(other.home!.facing);
    // And the town's own count of answers from further off is the town's: a call is not one of them.
    expect(x.folk.hailed).toBe(0);
    expect(x.folk.called).toBe(2);
  });

  it('holds nobody beside the gull up: the town still answers one at a time, at once', () => {
    // A man in a jacket a yard from the gull, who kicks; the crew forty metres off.
    const man = stand(-20, 1.2, { group: 77, look: LOOK.man, nature: 'shoo', second: 'shoo', facing: Math.PI });
    const x = quay([...crew(), man], GULL);
    x.folk.call(GLASSES, 'point', CREW_POINT_S);
    const f = x.folk.folk.find((p) => p.group === 77)!;
    let met = -1;
    for (let i = 0; i < 3 / DT && met < 0; i++) {
      x.step();
      if (f.phase !== 'calm') met = i * DT;
    }
    expect(met).toBeGreaterThanOrEqual(0);
    expect(met).toBeLessThan(1);
    expect(f.answer).toBe('shoo');
    // The crew's man is still at his own.
    expect(x.folk.folk.find((p) => p.group === GLASSES)!.phase).not.toBe('calm');
  });

  it('calls nobody twice at once, nobody out of a meeting of his own, and nobody cleared off a file’s ground', () => {
    const x = quay(crew(), GULL);
    x.step(30);
    expect(x.folk.call(GLASSES, 'point', 3)).toBe(true);
    expect(x.folk.call(GLASSES, 'point', 3)).toBe(false);
    expect(x.folk.call(999_999, 'point', 3)).toBe(false);
    const f = x.folk.folk.find((p) => p.group === BOARD)!;
    f.away = true;
    expect(x.folk.call(BOARD, 'note', 3)).toBe(false);
    expect(x.folk.called).toBe(1);
  });
});

// ------------------------------------------------------------------ on the real town

const ground = realTownData().groundAt;
const rad = (d: number) => (d * Math.PI) / 180;

function beam(r: SamRun, bearing: number, far: number, el: number): V3 {
  return v3(r.eye.e + Math.sin(rad(bearing)) * far, r.eye.n + Math.cos(rad(bearing)) * far, r.eye.h + far * Math.tan(rad(el)));
}

function withBatteries(w: World): World {
  if (!realScenery().some((l) => l.kind === 'battery')) w.addScenery(listSolids(batteryList(ground)));
  return w;
}

/** Free flight on the real town with the batteries and their crews (nobody else about); a step holds the gull at a point. */
function play(seed = 6) {
  const w = withBatteries(realTown());
  const d = new SamPractice(ground);
  w.movers.add(d);
  d.reset('free', seed);
  const standing: StandingPlan[] = BATTERY_CREW.map((c, k) => {
    const [e, n] = crewAt(c);
    return { e, n, h: ground(e, n), floating: false, facing: rad(c.facing), act: c.prop === 'glasses' ? ACTS.watch : ACTS.hold, look: LOOK.garrison, child: false, scale: 1, group: BATTERY_CREW_GROUP + k, prop: c.prop };
  });
  const folk = new Townsfolk({ standing, walkers: [], routeLength: () => 1, routeAt: () => ({ e: 0, n: 0 }), walkAt: () => ({ e: 0, n: 0, de: 0, dn: 1 }), feet: (e, n) => ground(e, n) });
  w.movers.add(folk);
  const m = new FreeFlight(w, undefined, seed).init();
  m.start();
  const said: string[] = [];
  const step = (hold?: V3) => {
    const g = m.gull;
    if (hold && g.mode !== Mode.Tumble) {
      g.pos = { ...hold };
      g.vel = v3();
      if (g.mode !== Mode.Air) g.setMode(Mode.Air);
      g.launched = true;
    }
    m.step(DT, NO_CONTROLS);
    for (const ev of m.takeEvents()) if (ev.type === 'radio') said.push(ev.text);
  };
  const run = (s: number, hold?: V3) => {
    for (let i = 0; i < s / DT; i++) step(hold);
  };
  const men = (site: string) => BATTERY_CREW.map((c, k) => ({ c, f: folk.folk.find((p) => p.group === BATTERY_CREW_GROUP + k)! })).filter((x) => x.c.site === site);
  return { w, m, d, folk, said, step, run, men };
}

describe('a battery’s crew answers its klaxon: on the real town', () => {
  it('the site’s own men, and nobody else’s: glasses point at the gull, the clipboard writes; once a klaxon; back as they stood', () => {
    const x = play(6);
    expect(x.folk.folk).toHaveLength(BATTERY_CREW.length);
    // Asleep through the quiet spell, the gull far off: nobody stirs.
    x.run(SAM_QUIET_S.free! + 6, v3(900, 1500, 60));
    x.d.wakeFire = 0;
    expect(x.folk.called).toBe(0);
    expect(x.folk.folk.every((f) => f.phase === 'calm')).toBe(true);
    const r = x.d.run('s125');
    const at = beam(r, 105, 200, 12);
    // Held: the klaxon, and the park's two men.
    let woke = -1;
    for (let i = 0; i < 12 / DT && woke < 0; i++) {
      x.step(at);
      if (r.wake === 'awake') woke = i;
    }
    expect(woke).toBeGreaterThanOrEqual(0);
    const park = x.men('s125');
    const hill = x.men('s75');
    expect(park).toHaveLength(2);
    expect(hill).toHaveLength(3);
    expect(x.m.sam.stats.klaxons).toBe(1);
    expect(x.m.sam.stats.crew).toBe(2);
    expect(x.folk.called).toBe(2);
    expect(park.every((p) => p.f.phase !== 'calm')).toBe(true);
    expect(hill.every((p) => p.f.phase === 'calm')).toBe(true);
    // Three seconds on: glasses out at the gull, the clipboard being written on, both turned to it.
    x.run(3, at);
    for (const p of park) {
      const b = Math.atan2(at.e - p.f.mover.pose.e, at.n - p.f.mover.pose.n);
      expect(p.f.pose, p.c.prop).toBe(p.c.prop === 'glasses' ? 'point' : 'own');
      expect(p.f.phase, p.c.prop).toBe('act');
      expect(turn(p.f.facing, b), p.c.prop).toBeLessThan(0.05);
    }
    // A thing seen: the log has them as from further off, and Mother's lookout and permit lines are not said for it.
    expect(x.m.people.log.filter((l) => l.far).map((l) => l.answer).sort()).toEqual(['note', 'point']);
    expect(x.m.alert.log).toHaveLength(0);
    // Still awake a quarter of a minute on, the men long since back as they stood: one klaxon, one call.
    x.run(15, at);
    expect(r.wake).toBe('awake');
    for (const p of park) {
      expect(p.f.phase).toBe('calm');
      expect(p.f.facing).toBe(p.f.home!.facing);
    }
    expect(x.folk.called).toBe(2);
    // Away, asleep, and back after the klaxon's gap: called again.
    x.run(SLEEP_AFTER_S + 20, v3(900, 1500, 60));
    expect(r.wake).toBe('asleep');
    x.run(KLAXON_GAP_S + 2, v3(900, 1500, 60));
    x.run(4, at);
    expect(x.m.sam.stats.klaxons).toBe(2);
    expect(x.folk.called).toBe(4);
    expect(hill.every((p) => p.f.phase === 'calm')).toBe(true);
  }, 240_000);

  it('the hill’s three men answer the hill’s klaxon', () => {
    const x = play(9);
    x.run(SAM_QUIET_S.free! + 6, v3(900, 1500, 60));
    x.d.wakeFire = 0;
    const r = x.d.run('s75');
    const at = beam(r, 140, 300, 14);
    for (let i = 0; i < 12 / DT && r.wake !== 'awake'; i++) x.step(at);
    expect(r.wake).toBe('awake');
    expect(x.m.sam.stats.crew).toBe(3);
    x.run(3, at);
    const hill = x.men('s75');
    expect(hill.filter((p) => p.f.pose === 'point')).toHaveLength(2);
    expect(hill.filter((p) => p.c.prop === 'clipboard' && p.f.pose === 'own' && p.f.phase === 'act')).toHaveLength(1);
    expect(x.men('s125').every((p) => p.f.phase === 'calm')).toBe(true);
  }, 240_000);
});
