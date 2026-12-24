/**
 * File 7, "Elevenses": the cruiser's guns by place, the lane as it is drawn, the hose, Gristle asked and unasked, one
 * down the ventilator and the practice fired at eleven, on the real, baked town. The flown runs are in m7pilot.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { ALERT_TOP } from '../../src/gull/game/alert';
import { RULES } from '../../src/gull/game/awards';
import { CRUISER, GALLEY_VENT, HALF_LENGTH, SHELTER_Y, deckAt, deckHalfAt } from '../../src/gull/game/cruiser';
import { Coach } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { BOOMS, CHASE, COMING_M, DECK_S, ENDING, HOME, GUNS, PASS_HELP, VENT_PROMPT, LADDER, LANE_M, LEE_BREATH_S, LIGHTERS, LIGHTER_IN, LIGHTER_OUT, M7, M7_CONDITIONS, M7_WATER, Mission7, SIDE_X, STAGE, TEA_S, TUB_BLIND_S, VENT_R, WHALER, laneSolids } from '../../src/gull/game/m7';
import type { MissionEvent, Results } from '../../src/gull/game/mission';
import { OPERATION_IDS, conditionsFor, createMission } from '../../src/gull/game/operations';
import { M7_STORY, STORY, beat } from '../../src/gull/game/story';
import { v3, type V3 } from '../../src/gull/game/world';
import { manualTide } from '../../src/sim/env/tide';
import { realTown } from './realtown';

const DT = 1 / 60;

interface Play {
  m: Mission7;
  said: string[];
  toasts: string[];
  results?: Results;
}

/** The file with his signal already read: these are tests of the run (the walk-in's are in m7walkin.test.ts). */
function play(seed = 7): Play {
  const m = new Mission7(realTown(M7_WATER), seed).init().skipWalkIn();
  m.start();
  m.gull.controlsEnabled = true;
  return { m, said: [], toasts: [] };
}

function take(x: Play): void {
  for (const e of x.m.takeEvents() as MissionEvent[]) {
    if (e.type === 'radio') x.said.push(e.text);
    if (e.type === 'toast') x.toasts.push(e.text);
    if (e.type === 'finished') x.results = e.results;
  }
}

function run(x: Play, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean, poop = false): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    x.m.step(DT, { ...NO_CONTROLS, ...c }, poop && i === 0);
    take(x);
    if (until?.()) return true;
    if (x.m.finished) break;
  }
  return until ? until() : true;
}

/** Put the gull in the air at `at`, going `yaw` at the cruise, collected (as a player flying along would be). */
function flying(x: Play, at: V3, yaw: number): void {
  const g = x.m.gull;
  g.spawn(at, yaw, 0);
  g.setMode(Mode.Air);
  g.flyDir = v3(Math.sin(yaw), Math.cos(yaw), 0);
  g.airSpeed = 12;
  g.vel = v3(12 * Math.sin(yaw), 12 * Math.cos(yaw), 0);
  g.launched = true;
}

function standing(x: Play, at: V3, yaw = 0): void {
  x.m.gull.spawn(v3(at.e, at.n, at.h + RADIUS + 0.02), yaw);
}

const line = (id: string, n = 0) => M7_STORY.radio.find((b) => b.id === id)!.lines[n]!.text;
const toast = (k: string) => M7_STORY.toasts![k]!;
/** Along her, bow to stern, as a compass yaw. */
const AFT = CRUISER.heading + Math.PI;

describe('File 7: registered', () => {
  it('is an operation of its own, after File 6: Saturday 17 June 1967, 10.50, two hours into the ebb', () => {
    expect(OPERATION_IDS.indexOf('m7')).toBe(OPERATION_IDS.indexOf('m6') + 1);
    expect(conditionsFor('m7')).toBe(M7_CONDITIONS);
    expect(M7_CONDITIONS.startTime).toBe('1967-06-17T09:50:00Z');
    const tide = manualTide(Date.parse(M7_CONDITIONS.hwTime), M7_CONDITIONS.hwHeightM, M7_CONDITIONS.lwHeightM);
    const odn = (t: number) => tide.at(t).height - 2.62;
    const t0 = Date.parse(M7_CONDITIONS.startTime);
    expect(Math.abs(odn(t0) - M7_WATER)).toBeLessThan(0.05);
    expect(odn(t0 + 10 * 60e3)).toBeLessThan(odn(t0));
    expect(createMission('m7', realTown(M7_WATER))).toBeInstanceOf(Mission7);
    expect(STORY.m7).toBe(M7_STORY);
  });

  it('opens on the Dorothy May with Mother aboard, out of the guns’ reach, with the first order led to the mark off her bows', () => {
    const { m } = play();
    const g = m.gull;
    expect(g.mode).toBe(Mode.Ground);
    expect(Math.hypot(g.pos.e - M7.dorothy.e, g.pos.n - M7.dorothy.n)).toBeLessThan(3);
    expect(m.sightOf(g.pos)).toBe('far');
    // She lies between the castles in open water, dead ahead of the cruiser: from her wheelhouse to the cruiser's stem
    // a gull under seven metres is never in a gun's arc, and nothing but water is in the way.
    expect(m.world.cellTop(M7.dorothy.e, M7.dorothy.n)).toBeLessThan(m.world.waterLevel);
    const stem = m.at(0, -HALF_LENGTH, 4);
    for (let t = 0.03; t < 1; t += 0.01) {
      const p = v3(g.pos.e + (stem.e - g.pos.e) * t, g.pos.n + (stem.n - g.pos.n) * t, m.world.waterLevel + 4);
      expect(['far', 'ahead'], `t ${t.toFixed(2)}`).toContain(m.sightOf(p));
      expect(m.world.cellTop(p.e, p.n), `t ${t.toFixed(2)}`).toBeLessThan(m.world.waterLevel + 0.6);
    }
    // And nothing afloat lies within twenty metres of her.
    expect(m.world.sceneryNear(M7.dorothy.e, M7.dorothy.n, 20)).toEqual([]);
    expect(m.npcs.some((n) => n.id === 'mother')).toBe(true);
    expect(m.objectiveState('bows')).toBe('active');
    expect(m.objectiveState('side')).toBe('hidden');
    expect(m.deadline?.at).toBe(TEA_S);
    // The mark is dead ahead of her, low, and already in the arc where nothing bears.
    expect(m.sightOf(m.gate())).toBe('ahead');
  });
});

describe('File 7: the rule of the guns', () => {
  const { m } = play();
  const at = (x: number, z: number, y: number) => m.at(x, z, y);

  it('every gun bears within range; none dead ahead and low; none under her side below her deck', () => {
    // Far: beyond the range on any side.
    expect(m.sightOf(at(-(GUNS.range + 12), 0, 20))).toBe('far');
    expect(m.sightOf(at(0, HALF_LENGTH + GUNS.range + 12, 20))).toBe('far');
    // Seen: in the open on either beam, astern, and ahead but high or wide.
    expect(m.sightOf(at(-120, 0, 20))).toBe('seen');
    expect(m.sightOf(at(120, 0, 3))).toBe('seen');
    expect(m.sightOf(at(0, HALF_LENGTH + 60, 3))).toBe('seen');
    expect(m.sightOf(at(0, -HALF_LENGTH - 100, GUNS.arcTop + 1))).toBe('seen');
    expect(m.sightOf(at(60, -HALF_LENGTH - 100, 3))).toBe('seen');
    // Ahead and low: all the way in from the mark to her stem, and close under the flare of her bows.
    for (let d = 5; d <= 190; d += 5) expect(m.sightOf(at(0, -HALF_LENGTH - d, 4)), `ahead ${d}`).toBe('ahead');
    expect(m.sightOf(at(-6, -HALF_LENGTH - 3, 4))).toBe('ahead');
    expect(m.sightOf(m.stem())).toBe('under');
    // Under her side: below her deck within reach of it, on both sides.
    for (const side of [-1, 1]) {
      expect(m.sightOf(at(side * (deckHalfAt(0) + 4), 0, 3))).toBe('under');
      expect(m.sightOf(at(side * (deckHalfAt(0) + 4), 0, deckAt(0) + 1))).toBe('seen');
    }
    expect(m.sightOf(at(deckHalfAt(0) + GUNS.under + 2, 0, 3))).toBe('seen');
    // Over her deck: seen, the ventilator included.
    expect(m.sightOf(m.ventTop())).toBe('seen');
  });

  it('the whole lane is under her side, lighter to lighter; beyond the lighters it is open', () => {
    for (let z = LIGHTERS[0]!.z0; z <= LIGHTERS[2]!.z1; z += 2) {
      for (const x of [SIDE_X + 1, SIDE_X + LANE_M / 2, LIGHTER_IN - 0.5, LIGHTER_OUT - 0.5]) expect(m.sightOf(at(-x, z, 3)), `x ${x} z ${z}`).toBe('under');
      expect(m.inLane(at(-(SIDE_X + LANE_M / 2), z, 3))).toBe(true);
    }
    expect(m.sightOf(at(-(LIGHTER_OUT + 4), 0, 3))).toBe('seen');
    expect(m.inLane(at(-(SIDE_X + LANE_M / 2), 0, deckAt(0) + 0.5))).toBe(false);
  });

  it('a gull on its feet is no target: twelve seconds on the first lighter and no gun lays', () => {
    const x = play();
    const p = x.m.perches.find((q) => q.id === 'lighter')!;
    standing(x, p.pos);
    run(x, 12);
    expect(x.m.gull.mode).toBe(Mode.Ground);
    expect(x.m.sight).toBe('sitting');
    expect(x.m.tally.bursts).toBe(0);
    expect(x.m.cue()).toBeUndefined();
  });

  it('seen for the lay she fires, and a gull that flies straight on is chalked: a tumble, one rung, the breath gone', () => {
    const x = play(11);
    const mm = x.m;
    flying(x, mm.at(-230, 20, 24), CRUISER.heading + Math.PI / 2);
    expect(mm.sightOf(mm.gull.pos)).toBe('seen');
    // The plate counts the lay down; the first burst comes when it is up.
    run(x, 0.5);
    expect(mm.cue()).toEqual({ text: 'SEEN: chalk in 1 s', live: true });
    expect(mm.tally.bursts).toBe(0);
    run(x, GUNS.lay + 0.2, {}, () => mm.tally.bursts > 0);
    expect(mm.tally.bursts).toBe(1);
    expect(mm.elapsed).toBeGreaterThan(GUNS.lay - 0.05);
    expect(x.said).toContain(line('m7.seen'));
    const heat0 = mm.alert.heat;
    expect(run(x, 9, {}, () => mm.tally.chalked > 0)).toBe(true);
    expect(mm.gull.mode).toBe(Mode.Tumble);
    expect(mm.gull.breath).toBe(0);
    expect(mm.alert.heat).toBeGreaterThan(heat0);
    expect(mm.objectiveState('clean')).toBe('failed');
    expect(x.toasts).toContain(toast('chalked'));
    expect(x.said).toContain(line('m7.chalked'));
  });

  it('chalk never ends the file: six times marked, and the ladder is short of its top', () => {
    const x = play(3);
    const mm = x.m;
    for (let k = 0; k < 6; k++) {
      flying(x, mm.at(-200, -40 + k * 14, 22), CRUISER.heading + Math.PI / 2);
      const n = mm.tally.chalked;
      expect(run(x, 10, {}, () => mm.tally.chalked > n), `time ${k}`).toBe(true);
      // Down out of sight, on its feet on a lighter, until the guns forget.
      standing(x, mm.perches.find((q) => q.id === 'lighter')!.pos);
      run(x, 2);
    }
    expect(mm.tally.chalked).toBe(6);
    expect(mm.alert.heat).toBeLessThan(ALERT_TOP);
    expect(mm.finished).toBe(false);
    expect(mm.outcome).not.toBe('compromised');
    expect(mm.earned()).toContain('m7.chalked');
  });
});

describe('File 7: the lane as it is drawn', () => {
  const x = play();
  const { m } = x;
  const W = m.world;
  const touched = (p: V3) => W.collideSphere(p, RADIUS).contacts.length > 0;

  it('is nine metres of clear air from her side to the lighters, under her deck', () => {
    expect(LIGHTER_IN - SIDE_X).toBe(LANE_M);
    // The pilot's line, and a metre either side of the middle, at a gull's height: nothing in the way but what the plan names.
    for (let z = LIGHTERS[0]!.z0; z <= LADDER.z0 - 1; z += 0.5) {
      for (const off of [3.6, 4.5, 5.2]) {
        expect(touched(m.at(-(SIDE_X + off), z, 2.6)), `x ${off} z ${z}`).toBe(false);
      }
    }
  });

  it('holds two booms across it, a whaler under the first and the painters’ stage before the second: all solid where drawn', () => {
    for (const b of BOOMS) {
      expect(touched(m.at(-(SIDE_X + b.len / 2), b.z, b.y)), b.id).toBe(true);
      // Under the spar there is room for a gull, and over it the deck's edge is still above.
      expect(touched(m.at(-(SIDE_X + 3), b.z, b.y - 1.2))).toBe(false);
      expect(b.y + b.r).toBeLessThan(deckAt(b.z) - 0.5);
    }
    expect(touched(m.at(-(WHALER.x0 + WHALER.x1) / 2, WHALER.z, 0.6))).toBe(true);
    expect(touched(m.at(-(SIDE_X + STAGE.out / 2), (STAGE.z0 + STAGE.z1) / 2, STAGE.y - 0.05))).toBe(true);
    // The whaler leaves the inside of the lane clear and the stage the outside.
    expect(WHALER.x0 - SIDE_X).toBeGreaterThan(5);
    expect(LANE_M - STAGE.out).toBeGreaterThan(8);
  });

  it('is walled by her side and by three lighters, each a hull and a stack, with the ladder at its end', () => {
    for (const z of [-50, -30, 0, 30]) expect(touched(m.at(-(deckHalfAt(z) - 0.6), z, 3)), `her side ${z}`).toBe(true);
    for (const L of LIGHTERS) {
      const zc = (L.z0 + L.z1) / 2;
      expect(touched(m.at(-(LIGHTER_IN + 0.4), zc, 0.8)), L.id).toBe(true);
      expect(touched(m.at(-(LIGHTER_IN + 3.5), zc, 4)), `${L.id} stack`).toBe(true);
    }
    expect(touched(m.at(-(SIDE_X + LADDER.out / 2), (LADDER.z0 + LADDER.z1) / 2, 3.4))).toBe(true);
    // Every solid of the file's own is on her port side, between her and the lighters' far face, and floats at this tide.
    const solids = laneSolids(m);
    expect(solids.length).toBeGreaterThan(14);
    for (const p of m.props.filter((q) => ['lighter', 'boat_boom', 'whaler', 'paint_stage', 'ship_ladder'].includes(q.kind))) {
      const dx = (p.pos.e - CRUISER.e) * Math.cos(CRUISER.heading) - (p.pos.n - CRUISER.n) * Math.sin(CRUISER.heading);
      expect(dx, p.id).toBeLessThan(-SIDE_X);
      expect(dx, p.id).toBeGreaterThan(-LIGHTER_OUT);
      expect(p.pos.h).toBeCloseTo(W.waterLevel, 5);
    }
  });

  it('stands her people and the Wing on something', () => {
    for (const n of m.npcs) {
      const s = W.supportUnder(v3(n.pos.e, n.pos.n, n.pos.h + 0.6), 0.25);
      expect(s.water, n.id).toBe(false);
      expect(Math.abs(s.h - n.pos.h), `${n.id}: feet ${n.pos.h.toFixed(2)}, deck ${s.h.toFixed(2)}`).toBeLessThan(0.35);
    }
    for (const a of m.allies) {
      const s = W.supportUnder(v3(a.pos.e, a.pos.n, a.pos.h + 0.5), 0.2);
      expect(Math.abs(s.h - (a.pos.h - 0.22)), a.callsign).toBeLessThan(0.3);
    }
    const tub = m.tubTop();
    expect(W.supportUnder(v3(tub.e, tub.n, tub.h + 0.5), 0.2).h).toBeGreaterThan(tub.h - 1.2);
  });

  it('the ventilator is an opening a drop can find: its mouth is clear above and wider than a gull', () => {
    const v = m.ventTop();
    expect(VENT_R).toBeGreaterThan(GALLEY_VENT.r);
    for (let h = 0.6; h < 12; h += 0.5) expect(touched(v3(v.e, v.n, v.h + h)), `over the vent ${h}`).toBe(false);
  });
});

describe('File 7: her deck, and the Wing', () => {
  it('a gull that stands on her deck is swept off by the hose: no incident, and it leaves on its wings', () => {
    const x = play();
    const mm = x.m;
    standing(x, mm.at(-2, -70, deckAt(-70)));
    const heat = mm.alert.heat;
    run(x, DECK_S - 0.3);
    expect(mm.tally.swept).toBe(0);
    run(x, 0.6);
    expect(mm.tally.swept).toBe(1);
    expect(mm.gull.mode).toBe(Mode.Air);
    expect(mm.alert.heat).toBe(heat);
    expect(x.toasts).toContain(toast('swept'));
    expect(mm.hasSaid('m7.deck')).toBe(true);
    expect(mm.earned()).toContain('m7.deck');
  });

  it('under her side is her lee: a gull out of breath has it back for the climb, however hard it works', () => {
    const x = play();
    const mm = x.m;
    flying(x, mm.at(-(SIDE_X + 4.5), LIGHTERS[0]!.z0, 2.8), AFT);
    mm.gull.breath = 0;
    // The lane to the ladder at the cruise, wings working all the way.
    run(x, 3.5, { forward: true }, () => !mm.inLane());
    expect(mm.inLane()).toBe(true);
    expect(mm.gull.breath).toBeGreaterThan(0.5);
    // Out in the Range the same work leaves it with none.
    flying(x, mm.at(-150, 0, 2.8), AFT);
    mm.gull.breath = 0;
    run(x, 3.5, { forward: true });
    expect(mm.gull.breath).toBe(0);
    expect(LEE_BREATH_S).toBeLessThan(6);
  });

  it('asked with the signal, Gristle sits on the gun tub’s sights and the tub lays slowly for forty seconds', () => {
    const x = play();
    const mm = x.m;
    mm.signal();
    take(x);
    expect(mm.asked).toBe(true);
    expect(mm.objectiveState('ask')).toBe('done');
    // He waits on the lighter until the lead comes in: asked again meanwhile, the answer is that he is waiting.
    run(x, 5);
    expect(mm.gristle.flying).toBe(false);
    mm.signal();
    take(x);
    expect(x.toasts).toContain(toast('waiting'));
    // The lead inside the arc ahead of her, low: he goes. Asked again on his way, he is not sent twice.
    flying(x, mm.at(0, -HALF_LENGTH - COMING_M + 10, 4), AFT);
    run(x, 0.1);
    expect(mm.gristle.flying).toBe(true);
    mm.signal();
    take(x);
    expect(x.toasts).toContain(toast('coming'));
    standing(x, mm.perches.find((q) => q.id === 'lighter')!.pos);
    expect(run(x, 20, {}, () => mm.tubBlind > 0)).toBe(true);
    expect(mm.tubBlind).toBeCloseTo(TUB_BLIND_S, 0);
    const tub = mm.tubTop();
    expect(Math.hypot(mm.gristle.pos.e - tub.e, mm.gristle.pos.n - tub.n, mm.gristle.pos.h - tub.h)).toBeLessThan(0.01);
    expect(x.toasts).toContain(toast('tub'));
    expect(mm.hasSaid('m7.ask1')).toBe(true);
    // Near the ventilator the lay is the blind one; out in the Range it is not.
    flying(x, mm.at(-12, 0, 12), AFT);
    expect(mm.layNow()).toBe(GUNS.layBlind);
    flying(x, mm.at(-150, 0, 12), AFT);
    expect(mm.layNow()).toBe(GUNS.lay);
    // Forty seconds, and he goes home to the lighter.
    standing(x, mm.perches.find((q) => q.id === 'lighter')!.pos);
    run(x, TUB_BLIND_S + 0.5);
    expect(mm.tubBlind).toBeLessThanOrEqual(0);
    expect(x.toasts).toContain(toast('tubOff'));
    expect(run(x, 20, {}, () => !mm.gristle.flying)).toBe(true);
    expect(Math.hypot(mm.gristle.pos.e - mm.gristle.roost.e, mm.gristle.pos.n - mm.gristle.roost.n)).toBeLessThan(0.01);
    expect(mm.earned()).toContain('m7.asked');
  });

  it('two passes missed and nobody asked: on the third he goes anyway', () => {
    const x = play();
    const mm = x.m;
    // The opening has been said (the radio keeps its own count of what is waiting to be read).
    run(x, 40);
    expect(x.said).toContain(line('m7.rule', 1));
    mm.tally.missed = 2;
    flying(x, mm.at(-(SIDE_X + 4.5), -50, 2.8), AFT);
    run(x, 0.2);
    expect(mm.unasked).toBe(true);
    expect(mm.asked).toBe(false);
    expect(mm.gristle.flying).toBe(true);
    standing(x, mm.perches.find((q) => q.id === 'lighter')!.pos);
    expect(run(x, 10, {}, () => x.said.includes(line('m7.unasked')))).toBe(true);
    expect(mm.earned()).toContain('m7.unsignalled');
  });
});

/** In from her port beam over the lighters and the gun tub, 2.6 m over the ventilator's mouth: let go when the marker is on it. */
function dropIn(x: Play): void {
  const mm = x.m;
  flying(x, mm.at(GALLEY_VENT.x - 26, GALLEY_VENT.z, GALLEY_VENT.top + 2.6), CRUISER.heading + Math.PI / 2);
  let let_go = false;
  for (let i = 0; i < 4 * 60 && !mm.hit; i++) {
    const on: boolean = !let_go && !!mm.dropPrediction()?.onTarget;
    mm.step(DT, { ...NO_CONTROLS }, on);
    let_go ||= on;
    take(x);
  }
  expect(let_go).toBe(true);
  expect(run(x, 3, {}, () => mm.hit)).toBe(true);
}

describe('File 7: how it ends', () => {
  it('one down the ventilator: the guns fall silent, steam comes up, and the file ends well once its last words are said (ENDING)', () => {
    const x = play(5);
    const mm = x.m;
    const v = mm.ventTop();
    // (seventh) The opening read first, as in play: the file's last words are said in turn after it (ENDING).
    run(x, 25);
    dropIn(x);
    expect(Math.hypot(mm.gull.pos.e - v.e, mm.gull.pos.n - v.n)).toBeLessThan(40);
    for (const id of ['bows', 'side', 'vent']) expect(mm.objectiveState(id), id).toBe('done');
    expect(mm.steam.data).toMatchObject({ on: true });
    expect(mm.cue()).toBeUndefined();
    expect(mm.objectiveState('home')).toBe('active');
    const bursts = mm.tally.bursts;
    // (homeward) Left where it fell, the lead never gets home: the file ends at the cap, and well all the same.
    run(x, ENDING.cap + 2, {}, () => mm.finished);
    expect(mm.finished).toBe(true);
    expect(mm.elapsed - mm.hitAt).toBeGreaterThan(ENDING.cap - 1);
    expect(mm.tally.bursts).toBe(bursts);
    expect(x.results?.outcome).toBe('complete');
    expect(mm.objectiveState('home')).toBe('failed');
    expect(x.results?.lines.find((l) => l[0] === 'Home to the Dorothy May')?.[1]).toBe(0);
    expect(x.results?.lines.find((l) => l[0] === 'One in the samovar')?.[1]).toBe(600);
    for (const id of ['m7.hit', 'm7.cease', 'm7.lead']) expect(x.said, id).toContain(line(id, id === 'm7.hit' ? 1 : id === 'm7.cease' ? 1 : 0));
    expect(x.said).not.toContain(line('m7.compromised'));
    expect(mm.earned()).toEqual(expect.arrayContaining(['m7.tea', 'm7.first', 'm7.unassisted', 'm7.early']));
    expect(mm.debriefText()).toBe(M7_STORY.debrief.standard);
    expect(RULES.m7!.intercept!(mm, {} as never, x.results!)).toBeUndefined();
  });

  it('eleven o’clock and the samovar untouched: the practice is fired, in chalk, and that is all that is lost', () => {
    const x = play();
    const mm = x.m;
    run(x, TEA_S - 0.5);
    expect(mm.fired).toBe(false);
    expect(x.said).toContain(line('m7.five'));
    expect(x.said).toContain(line('m7.one'));
    run(x, 1);
    expect(mm.fired).toBe(true);
    expect(mm.objectiveState('bows')).toBe('failed');
    // What the player sees of it before the sheet: six rounds from her light guns, towards the town, into the sky.
    run(x, 4.2);
    expect(mm.garrison.shots.filter((s) => s.on === 'sky').length).toBe(6);
    run(x, 12, {}, () => mm.finished);
    expect(mm.finished).toBe(true);
    expect(x.results?.outcome).toBe('compromised');
    expect(x.said).toContain(line('m7.compromised'));
    expect(x.said).toContain(line('m7.compromised', 1));
    expect(x.said).not.toContain(line('m7.hit', 1));
    expect(mm.earned()).not.toContain('m7.tea');
    expect(mm.debriefText()).toBe(M7_STORY.debrief.compromised);
    expect(RULES.m7!.intercept!(mm, {} as never, x.results!)).toBe(0);
    expect(M7_STORY.intercept.alt?.[0]).toBeDefined();
    // Every citation and reprimand of the file has a rule.
    for (const p of M7_STORY.personnel) expect(RULES.m7!.awards[p.id], p.id).toBeTypeOf('function');
  });
});

/**
 * (homeward, D94) The way home: after the samovar two of her own gulls come off her mainmast after the lead. They
 * never come under seven metres (CHASE.floor) and never under her side or her booms; a catch is a cuff, a shove and
 * then at most a tumble, never an incident and never the end of the file. Baklanov, fed, sees them off at the ladder;
 * the last words are said over the flight home, and the file ends when the lead is on the Dorothy May and they are read.
 */
describe('File 7: the way home (D94)', () => {
  it('her gulls come off the mainmast after the hit; the screen says to get low, and Mother says why', () => {
    const x = play(5);
    const mm = x.m;
    run(x, 25);
    dropIn(x);
    expect(mm.chase).toBe('mast');
    run(x, CHASE.delay + 0.5);
    expect(mm.chase).toBe('on');
    expect(x.said).toContain(line('m7.cooks', 1));
    for (const c of mm.cooks) expect(Math.hypot(c.pos.e - c.roost.e, c.pos.n - c.roost.n, c.pos.h - c.roost.h)).toBeGreaterThan(1);
    expect(mm.cue()?.text).toMatch(/seven metres/);
    expect(mm.objectiveState('home')).toBe('active');
    // The tea's clock is off the plate, and the Wing, who can no longer be asked, is off the bill.
    expect(mm.deadline).toBeUndefined();
    expect(mm.objectiveState('ask')).toBe('hidden');
  });

  it('low out over the lighters, under seven metres, she is never touched; Baklanov sees them off', () => {
    const x = play(5);
    const mm = x.m;
    run(x, 25);
    dropIn(x);
    run(x, CHASE.delay + 0.5);
    // Out past the lighters, low, and along her to the ladder's end, where Baklanov comes up.
    const wl = mm.world.waterLevel;
    flying(x, mm.at(-(LIGHTER_OUT + 10), GALLEY_VENT.z, 0), CRUISER.heading);
    mm.gull.pos = v3(mm.gull.pos.e, mm.gull.pos.n, wl + 4);
    const heat = mm.alert.heat;
    let highest = 0;
    expect(
      run(x, CHASE.max + 5, {}, () => {
        highest = Math.max(highest, mm.gull.pos.h - wl);
        return mm.chase === 'over';
      }),
    ).toBe(true);
    expect(highest).toBeLessThan(CHASE.floor);
    expect(mm.tally.cuffed).toBe(0);
    expect(mm.seenOff).toBe(true);
    expect(mm.alert.heat).toBe(heat);
  });

  it('high over her a cook catches the lead: a cuff is a shove, the next close after it a tumble; never an incident, never the end', () => {
    const x = play(5);
    const mm = x.m;
    run(x, 25);
    dropIn(x);
    run(x, CHASE.delay + 0.2);
    const heat = mm.alert.heat;
    const sharp = mm.alert.incidents;
    // Over her deck at twelve metres, going aft at the cruise, again whenever it falls out of reach.
    let cuffs = 0;
    for (let k = 0; k < 8 && mm.tally.cuffed < 2; k++) {
      flying(x, mm.at(0, -20, deckAt(-20) + 9), AFT);
      run(x, 4, {}, () => mm.tally.cuffed > cuffs);
      cuffs = mm.tally.cuffed;
    }
    expect(mm.tally.cuffed).toBeGreaterThanOrEqual(1);
    expect(x.toasts).toContain(toast('cuffed'));
    expect(mm.alert.heat).toBe(heat);
    expect(mm.alert.incidents).toBe(sharp);
    expect(mm.finished).toBe(false);
    expect(mm.objectiveState('home')).toBe('active');
    expect(mm.tally.cuffTumbles).toBeLessThanOrEqual(mm.tally.cuffed - 1);
  });

  it('on the Dorothy May the order is done, the last words are said, and the sheet comes up', () => {
    const x = play(5);
    const mm = x.m;
    run(x, 25);
    dropIn(x);
    run(x, CHASE.delay + 0.5);
    const deck = mm.perches.find((p) => p.id === 'dorothy:wheelhouse')!;
    standing(x, deck.pos);
    run(x, 1);
    expect(mm.isHome()).toBe(true);
    expect(mm.objectiveState('home')).toBe('done');
    expect(mm.chase).toBe('over');
    expect(run(x, ENDING.cap, {}, () => mm.finished)).toBe(true);
    expect(mm.elapsed - mm.homeAt).toBeLessThan(HOME.cap);
    expect(x.results?.outcome).toBe('complete');
    expect(x.results?.lines.find((l) => l[0] === 'Home to the Dorothy May')?.[1]).toBe(100);
    expect(x.said).toContain(line('m7.home'));
    // Home before the chase was over: "Come back to the boat" is passed over.
    expect(x.said).not.toContain(line('m7.cease', 1));
  });
});

/**
 * (seventh, X-1) The seventh review: the literal stranger held {land} at the ventilator's marker, as every other file
 * taught it, was put on her deck by the landing assist, hosed off 2.5 s later, and did it again 132 times with no
 * prompt. The whole file flown by the stranger is strangerFinishes7a and 7b.
 */
describe('File 7: at the ventilator (X-1)', () => {
  /** The way in done: the ventilator is the order. */
  function atTheVent(): Play {
    const x = play();
    x.m.setObjective('side', 'done');
    x.m.setObjective('vent', 'active');
    return x;
  }

  it('{land} held looking at the ventilator never chooses her deck', () => {
    const x = atTheVent();
    const mm = x.m;
    const g = mm.gull;
    const v = mm.ventTop();
    flying(x, mm.at(GALLEY_VENT.x - 8, GALLEY_VENT.z - 8, SHELTER_Y + 5), CRUISER.heading + Math.PI * 0.75);
    let snapped = 0;
    for (let i = 0; i < 2 * 60; i++) {
      const eye = g.eye();
      g.yaw = Math.atan2(v.e - eye.e, v.n - eye.n);
      g.pitch = Math.atan2(v.h - eye.h, Math.hypot(v.e - eye.e, v.n - eye.n));
      mm.step(DT, { ...NO_CONTROLS, land: true }, false);
      take(x);
      if (g.mode === Mode.Snap) snapped++;
    }
    expect(snapped).toBe(0);
    // Her deck is refused; the water beside her is not.
    expect(mm.refuseSpot(mm.at(-2, 0, deckAt(0)))).toBe(true);
    expect(mm.refuseSpot(mm.at(-(SIDE_X + 4), 0, 0))).toBe(false);
  });

  it('on her deck the screen says to get off it first, then the drop; in the lane at the ladder, to fly up', () => {
    const x = atTheVent();
    const mm = x.m;
    standing(x, mm.at(-2, 25, SHELTER_Y));
    run(x, 0.5);
    expect(mm.aboardHer()).toBe(true);
    expect(new Coach(mm).prompt()?.text).toBe(VENT_PROMPT.deck);
    expect(VENT_PROMPT.deck).toMatch(/^[^{]*\{flap\}/);
    for (const k of ['climb', 'over'] as const) expect(VENT_PROMPT[k]).toMatch(/^Fly\b/);
    for (const t of Object.values(VENT_PROMPT)) expect(t).not.toMatch(/\{land\}/);
  });

  it('flying over the ventilator, the screen names it, and names {poop} only when a drop would go down it', () => {
    const x = atTheVent();
    const mm = x.m;
    flying(x, mm.at(GALLEY_VENT.x - 26, GALLEY_VENT.z, GALLEY_VENT.top + 2.6), CRUISER.heading + Math.PI / 2);
    const seen = new Set<string>();
    let dropped = false;
    for (let i = 0; i < 4 * 60 && !mm.hit; i++) {
      const p = mm.prompt();
      seen.add(p);
      const now = p === VENT_PROMPT.now && !dropped;
      if (now) {
        // A reaction's time after it is read, as a player.
        run(x, 0.3);
        mm.step(DT, { ...NO_CONTROLS }, true);
        dropped = true;
      } else mm.step(DT, { ...NO_CONTROLS }, false);
      take(x);
    }
    expect([...seen]).toContain(VENT_PROMPT.over);
    expect([...seen]).toContain(VENT_PROMPT.now);
    expect(run(x, 3, {}, () => mm.hit)).toBe(true);
  });

  it('swept twice, Mother says how, once; swept four times, the drop\'s ring shows whatever the setting', () => {
    const x = atTheVent();
    const mm = x.m;
    for (let k = 1; k <= PASS_HELP.ringSwept; k++) {
      standing(x, mm.at(-2, 25, SHELTER_Y));
      run(x, DECK_S + 0.3, {}, () => mm.tally.swept >= k);
      expect(mm.tally.swept).toBe(k);
      expect(mm.dropHelp()).toBe(k >= PASS_HELP.ringSwept);
    }
    run(x, 60, {}, () => x.said.includes(line('m7.how', 1)));
    expect(x.said.filter((t) => t === line('m7.howDeck'))).toHaveLength(1);
    expect(x.said).toContain(line('m7.how', 1));
    expect(x.said).not.toContain(line('m7.how'));
  });

  it('no landing lesson on or about her: the first tumble there does not say "Brake with {back} before you touch down"', () => {
    const x = atTheVent();
    const mm = x.m;
    standing(x, mm.at(-2, 25, SHELTER_Y));
    mm.onTumbled(0.5);
    run(x, 15);
    const tip = beat('common.tumble').lines[0]!.text;
    expect(x.said).not.toContain(tip);
  });
});

