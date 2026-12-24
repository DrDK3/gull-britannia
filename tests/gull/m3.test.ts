/**
 * File 3's rules, one at a time, on the real, baked town at low water: where the mud is, the tower's glass, the list's
 * clock, the nets and the net man, the skipper's lid, the set piece, and how it is registered. These tests may put
 * things where they want them (the routes in m3pilot.test.ts may not).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRIEFINGS, OPERATIONS } from '../../src/gull/app/briefings';
import { ALERT_RUNGS } from '../../src/gull/game/alert';
import { Coach } from '../../src/gull/game/coach';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { ANNEX_A, DOROTHY, M3, M3_CONDITIONS, M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { CARBON_TIME, CYCLE, MOB_TIME } from '../../src/gull/game/m3watch';
import { netAt } from '../../src/gull/game/nets';
import { OPERATION_IDS, conditionsFor, createMission } from '../../src/gull/game/operations';
import { M3_STORY, line } from '../../src/gull/game/story';
import { v3, type V3 } from '../../src/gull/game/world';
import { BANK_FLAT } from '../../src/render/fabric/listed';
import { climbTo } from './climb';
import { realTown } from './realtown';

const DT = 1 / 60;
const ROOT = join(__dirname, '../..');

function mission(seed = 7): Mission3 {
  const m = new Mission3(realTown(M3_WATER), seed).init();
  m.start();
  m.skipTutorial();
  return m;
}

function run(m: Mission3, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    m.takeEvents();
    if (until?.()) return true;
  }
  return until ? until() : true;
}

/** Stand the gull at a point (its feet there), on the ground. */
function standAt(m: Mission3, p: V3, perch?: string): void {
  m.gull.spawn(v3(p.e, p.n, p.h + 0.3), 0);
  if (perch) m.gull.perch = m.perches.find((x) => x.id === perch);
}

/** Put the tower's glass on a stop of its sweep, holding for `hold` seconds. */
function glassOn(m: Mission3, index: number, hold = 6): void {
  const s = m.spotter;
  s.index = index;
  s.phase = 'hold';
  const a = s.aimOf(s.points[index]!.at);
  s.yaw = a.yaw;
  s.pitch = a.pitch;
  (s as unknown as { holdLeft: number }).holdLeft = hold;
}

const MIDDLE = 2;

describe('File 3: registered', () => {
  it('is an operation of its own, on its own day: a hazy noon at low water springs', () => {
    expect(OPERATION_IDS).toContain('m3');
    expect(conditionsFor('m3')).toBe(M3_CONDITIONS);
    expect(M3_CONDITIONS.lwHeightM).toBeLessThan(0.5);
    expect(M3_CONDITIONS.hwHeightM - M3_CONDITIONS.lwHeightM).toBeGreaterThan(4.4);
    expect(M3_CONDITIONS.sky).not.toBe(conditionsFor('m1').sky);
    // Low water at 13.25 BST (12.25 UTC), twenty minutes after the start: six and a quarter hours after high water.
    const lw = Date.parse(M3_CONDITIONS.hwTime) + 6.21 * 3600e3;
    expect(Math.abs(lw - Date.parse('1967-06-10T12:25:00Z'))).toBeLessThan(5 * 60e3);
    const m = createMission('m3', realTown(M3_WATER));
    expect(m).toBeInstanceOf(Mission3);
    expect(m.title).toBe('Low Tide');
  });

  it('comes third on the title screen, after File 2, with its briefing from the story', () => {
    expect(OPERATIONS.map((o) => o.id).slice(0, 3)).toEqual(['m1', 'm2', 'm3']);
    expect(OPERATIONS[2]!.playable).toBe(true);
    expect(BRIEFINGS['m3']!.short).toBe(M3_STORY.briefing.brief);
    expect(BRIEFINGS['m3']!.orders.length).toBe(4);
  });

  it('asks the story for every one of its beats, and the story has them all', () => {
    // handoff: (squad) No. 4 Section's beats are played by beats.ts.
    const src = ['m3.ts', 'm3watch.ts', 'beats.ts'].map((f) => readFileSync(join(ROOT, 'src/gull/game', f), 'utf8')).join('\n');
    for (const b of M3_STORY.radio) expect(src.includes(`'${b.id}'`), b.id).toBe(true);
    const m = mission();
    expect(m.objectives.map((o) => o.id)).toEqual(M3_STORY.objectives.map((o) => o.id));
    for (const o of m.objectives) expect(o.text).toBe(M3_STORY.objectives.find((x) => x.id === o.id)!.text);
  });
});

describe('File 3: the Boat Float at low water', () => {
  it('is mud, and so is the bank under the Embankment wall by the ledge; the river channel is water', () => {
    const m = mission();
    const W = m.world;
    expect(W.waterLevel).toBeCloseTo(M3_WATER, 5);
    for (const [e, n] of [[-318, 392], [-330, 380], [-300, 410], [-312, 389], [M3.crab.e, M3.crab.n], [-263, 386]] as const) expect(W.isWater(e, n), `${e},${n}`).toBe(false);
    expect(W.isWater(M3.river.e, M3.river.n)).toBe(true);
  });

  it('has twelve boats aground in list order, the Dorothy May ninth, her deck well below the quay', () => {
    const m = mission();
    expect(ANNEX_A.length).toBe(12);
    expect(ANNEX_A[DOROTHY - 1]!.name).toBe('DOROTHY MAY');
    const boats = m.props.filter((p) => p.data?.['aground']);
    expect(boats.length).toBe(12);
    for (const b of boats) {
      const ground = m.world.groundAt(b.pos.e, b.pos.n);
      expect(b.pos.h - ground, b.id).toBeGreaterThan(0.2);
      expect(b.pos.h - ground, b.id).toBeLessThan(0.6);
      expect(b.float).toBeUndefined();
    }
    const quay = m.world.groundAt(M3.post.e, M3.post.n);
    expect(quay - m.deckH).toBeGreaterThan(2);
    // No two hulls overlap.
    for (let i = 0; i < ANNEX_A.length; i++)
      for (let j = i + 1; j < ANNEX_A.length; j++) expect(Math.hypot(ANNEX_A[i]!.e - ANNEX_A[j]!.e, ANNEX_A[i]!.n - ANNEX_A[j]!.n), `${i + 1}/${j + 1}`).toBeGreaterThan(3.6);
  });

  it('has seven named perches, each on something solid, each with a view of something that matters', () => {
    const m = mission();
    const W = m.world;
    expect(m.perches.length).toBeGreaterThanOrEqual(6);
    for (const p of m.perches) {
      expect(p.name.length, p.id).toBeGreaterThan(3);
      expect(p.hint.length, p.id).toBeGreaterThan(3);
      const s = W.supportUnder(v3(p.pos.e, p.pos.n, p.pos.h + 0.3), 0.3);
      expect(Math.abs(s.h - p.pos.h), p.id).toBeLessThan(0.15);
      expect(s.water, p.id).toBe(false);
    }
    const eye = (id: string) => {
      const p = m.perches.find((x) => x.id === id)!.pos;
      return v3(p.e, p.n, p.h + 0.45);
    };
    const tower = m.spotter.eye;
    const bollard = v3(M3.bollard.e, M3.bollard.n, W.groundAt(M3.bollard.e, M3.bollard.n) + 0.7);
    expect(W.lineOfSight(eye('nest'), tower)).toBe(true);
    expect(W.lineOfSight(eye('dorothy:wheelhouse'), m.watch.voronova.headPosition())).toBe(true);
    expect(W.lineOfSight(eye('steps'), bollard)).toBe(true);
    expect(W.lineOfSight(eye('roost'), m.potAt)).toBe(true);
    expect(W.lineOfSight(eye('mast'), m.wheelhouseTop)).toBe(true);
    expect(W.lineOfSight(eye('pontoon'), v3(M3.grushkov.e, M3.grushkov.n, W.groundAt(M3.grushkov.e, M3.grushkov.n) + 1.7))).toBe(true);
  });
});

describe('File 3: the tower’s glass', () => {
  it('reads a gull standing in it in two and a half seconds: one rung, one boat, and a warning', () => {
    const m = mission();
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    glassOn(m, MIDDLE, 6);
    run(m, 2.3);
    expect(m.readByTower).toBe(false);
    expect(m.spotter.progress).toBeGreaterThan(2);
    const said: string[] = [];
    for (let i = 0; i < 0.4 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) if (e.type === 'radio') said.push(`${e.priority}: ${e.text}`);
    }
    expect(m.readByTower).toBe(true);
    expect(m.spotter.reads).toBe(1);
    expect(m.alert.level).toBe(1);
    expect(m.watch.pendingSkips).toBe(1);
    expect(m.stats.spotted).toBe(1);
    // Mother says so at once, urgently; his label says what he has done.
    expect(said).toContain(`urgent: ${line('m3.read')}`);
    expect(m.sorokin.telling).toBe('has read a ringed gull');
    // Standing on through the rest of the same look is not read twice.
    run(m, 3);
    expect(m.spotter.reads).toBe(1);
  });

  it('reads it again on every look it stands for: a rung each, and at the fourth, Lockdown', () => {
    const m = mission();
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    const levels: number[] = [];
    for (let k = 0; k < 4; k++) {
      glassOn(m, MIDDLE, 3);
      run(m, 2.8);
      levels.push(m.alert.level);
      // The glass looks away, and comes back.
      m.spotter.hold(v3(-370, 392, 17), 1, 'the hotel roof');
      // Long enough that each read is a separate incident (alert.ts: one incident, one rung).
      run(m, 2.2);
    }
    expect(m.spotter.reads).toBe(4);
    expect(levels).toEqual([1, 2, 3, 3]);
    expect(m.alert.toppedOut).toBe(true);
    expect(m.watch.lockdown).toBe(true);
    expect(m.watch.boat).toBe(DOROTHY);
    expect(m.sorokin.telling).toBe('has read a ringed gull 4 times');
  });

  it('cannot read a leg in flight', () => {
    const m = mission();
    const w = m.wheelhouseTop;
    m.gull.spawn(v3(w.e, w.n, w.h + 2), 0);
    m.gull.setMode(Mode.Air);
    glassOn(m, MIDDLE, 6);
    run(m, 5, { flap: true, back: true });
    expect(m.spotter.inGlass || m.gull.mode === Mode.Air).toBe(true);
    expect(m.readByTower).toBe(false);
    expect(m.spotter.progress).toBe(0);
  });

  it('reads the gulls round it first, two and a half seconds each, and moves on before it gets to Scrumpy', () => {
    const m = mission();
    const w = m.wheelhouseTop;
    for (const [de, dn] of [[0.5, 0.6], [-0.4, -0.6], [0.6, -0.5]] as const) m.flock.addLoafer(v3(w.e + de, w.n + dn, w.h), 0, true);
    standAt(m, w, 'dorothy:wheelhouse');
    glassOn(m, MIDDLE, 6);
    run(m, 0.2);
    expect(m.spotter.company).toBe(3);
    expect(m.spotter.need).toBeCloseTo(10, 5);
    run(m, 8);
    expect(m.readByTower).toBe(false);
    expect(m.spotter.passedOver).toBe(1);
    expect(m.earned()).not.toContain('m3.read');
  });

  it('reads nothing while it is moving, or while it is up at a commotion', () => {
    const m = mission();
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    glassOn(m, MIDDLE, 6);
    m.spotter.hold(m.wheelhouseTop, 8, 'the Wing');
    run(m, 6);
    expect(m.spotter.inGlass).toBe(true);
    expect(m.readByTower).toBe(false);
  });

  it('cannot reach the river under the Embankment wall, the ledge or the east quay; and some of the Boat Float is dead ground', () => {
    const m = mission();
    const s = m.spotter;
    const W = m.world;
    expect(s.range).toBe(140);
    expect(s.widthDeg).toBe(6);
    for (const p of [m.perches.find((x) => x.id === 'wall')!.pos, v3(-264.5, 380, -1.2), v3(-280, 400, 3.3)]) expect(s.inRange(p)).toBe(false);
    expect(W.lineOfSight(s.eye, v3(-328, 400, W.groundAt(-328, 400) + 0.3))).toBe(false);
    expect(W.lineOfSight(s.eye, v3(m.wheelhouseTop.e, m.wheelhouseTop.n, m.wheelhouseTop.h + 0.3))).toBe(true);
  });

  it('goes round in under a minute, glinting every two seconds, and his tag label follows it', () => {
    const m = mission();
    const s = m.spotter;
    expect(s.sweepTime).toBeGreaterThan(45);
    expect(s.sweepTime).toBeLessThan(65);
    let glints = 0;
    const seen = new Set<number>();
    for (let i = 0; i < s.sweepTime * 60 + 60; i++) {
      m.step(DT, NO_CONTROLS);
      if (s.glint) glints++;
      seen.add(m.sorokin.routineStep);
      expect(m.sorokin.routineStep).toBe(s.index);
    }
    expect(seen.size).toBe(s.points.length);
    expect(glints).toBeGreaterThanOrEqual(Math.floor(s.sweepTime / 2));
    expect(m.sorokin.stepTimeLeft).toBeCloseTo(s.timeLeft, 0);
    // Watching the Boat Float on its stops there, and not on the others.
    expect(m.sorokin.routine.filter((r) => r.watch).length).toBe(4);
  });

  it('is taken for six seconds by anything shiny lying near it', () => {
    const m = mission();
    const lid = m.sardineLid;
    const roof = m.nets.find((z) => z.id === 'station')!;
    lid.pos = v3(roof.e - 2, roof.n, m.world.footAt(roof.e - 2, roof.n) + 0.02);
    lid.state = ItemState.Loose;
    glassOn(m, 4, 4);
    run(m, 0.2);
    expect(m.spotter.holding?.why).toBe('shiny');
    expect(m.glintUsed).toBe(true);
    run(m, 5.5);
    expect(m.spotter.holding?.why).toBe('shiny');
    run(m, 0.6);
    expect(m.spotter.holding).toBeUndefined();
  });
});

describe('File 3: the list and its clock', () => {
  it('moves the search on a boat every seventy seconds: the Dorothy May at about 13.14', () => {
    const m = mission();
    const calls: [number, number][] = [];
    let boat = m.watch.boat;
    run(m, 600, {}, () => {
      if (m.watch.boat !== boat) {
        boat = m.watch.boat;
        calls.push([boat, m.elapsed]);
      }
      return m.watch.pieceArmed;
    });
    expect(calls.map((c) => c[0])).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    for (let i = 1; i < calls.length; i++) expect(Math.abs(calls[i]![1] - calls[i - 1]![1] - CYCLE)).toBeLessThan(1.5);
    expect(calls[7]![1]).toBeGreaterThan(510);
    expect(calls[7]![1]).toBeLessThan(570);
  });

  it('shows the clock once she is tagged: "Search reaches the Dorothy May (boat 1 of 9)", and the time they reach her', () => {
    const m = mission();
    expect(m.deadline).toBeUndefined();
    m.watch.voronova.tagged = true;
    (m as unknown as { onTagged(g: unknown): void }).onTagged(m.watch.voronova);
    run(m, 0.1);
    expect(m.deadline?.label).toBe('Search reaches the Dorothy May (boat 1 of 9)');
    expect(m.deadline?.clock).toMatch(/^13\.1[3-5]$/);
    expect(m.deadlineLeft!).toBeGreaterThan(500);
  });

  it('skips a boat for every rung the alert ladder climbs, and goes straight to boat nine at the top', () => {
    const m = mission();
    m.raiseAlert('script', ALERT_RUNGS[1]);
    expect(m.watch.pendingSkips).toBe(1);
    run(m, 60, {}, () => m.watch.boat > 1);
    expect(m.watch.boat).toBe(3);
    climbTo(m, 4);
    expect(m.watch.lockdown).toBe(true);
    expect(m.watch.boat).toBe(DOROTHY);
    expect(m.watch.pieceArmed).toBe(true);
  });

  it('stops while the list is in the river: Osipov fetches the carbon, about ninety seconds', () => {
    const m = mission();
    const v = m.watch.voronova;
    const L = m.watch.list;
    run(m, 60, {}, () => v.routineStep === 2 && v.atStep);
    expect(L.state).toBe(ItemState.Placed);
    const called = m.elapsed;
    // Off the bollard and into the river.
    L.pos = v3(M3.river.e, M3.river.n, M3_WATER + 2);
    L.drop();
    run(m, 3);
    expect(L.onWater).toBe(true);
    expect(m.watch.listDrowned).toBe(1);
    expect(m.stats.theftDiscovered).toBe(false);
    run(m, 20, {}, () => m.watch.carbonOut);
    // (middles) Osipov runs for it, and so leaves number nine's pot unwatched while he is gone.
    expect(m.watch.osipov.distractionKind()).toBe('carbon');
    const t0 = m.elapsed;
    run(m, 15, {}, () => !m.potWatched());
    expect(m.potWatched()).toBe(false);
    expect(m.elapsed - t0).toBeLessThan(12);
    run(m, 200, {}, () => m.watch.boat > 2);
    // The next call came a carbon's trip later than it would have.
    expect(m.elapsed - called).toBeGreaterThan(CYCLE + CARBON_TIME - 15);
    expect(m.watch.listIndex).toBe(1);
    expect(m.watch.list.state === ItemState.Taken || m.watch.list.state === ItemState.Placed).toBe(true);
  });

  it('a list let go over the river is the river’s from that moment: looked for while it falls, it is no theft', () => {
    const m = mission();
    const v = m.watch.voronova;
    const L = m.watch.list;
    run(m, 60, {}, () => v.routineStep === 2 && v.atStep);
    // Off the bollard and let go well up over the river: a second and more of falling.
    L.pos = v3(M3.river.e, M3.river.n, M3_WATER + 9);
    L.drop();
    run(m, 0.5);
    expect(L.onWater).toBe(false);
    expect(v.discoveredTheft).toBe(true);
    expect(m.stats.theftDiscovered).toBe(false);
    run(m, 3);
    expect(L.onWater).toBe(true);
    expect(m.watch.listDrowned).toBe(1);
    expect(m.stats.theftDiscovered).toBe(false);
  });

  it('a list that comes down on the quay is hers to miss as before', () => {
    const m = mission();
    const v = m.watch.voronova;
    const L = m.watch.list;
    run(m, 60, {}, () => v.routineStep === 2 && v.atStep);
    const home = { ...L.pos };
    // Let go over the river, and caught again before the water: back in the beak, the paper is a theft to find.
    L.pos = v3(M3.river.e, M3.river.n, M3_WATER + 9);
    L.drop();
    run(m, 0.5);
    expect(v.discoveredTheft).toBe(true);
    L.pos = v3(home.e, home.n, home.h + 0.5);
    L.drop();
    run(m, 2);
    expect(L.onWater).toBe(false);
    // She has it down as found only if she has really found it (the banner, the rung): nothing is left held off.
    expect(v.discoveredTheft).toBe(m.stats.theftDiscovered);
  });
});

describe('File 3: nets', () => {
  it('gives no footing on the netted roofs: a gull put down on one is in the air again', () => {
    const m = mission();
    const z = m.nets.find((x) => x.id === 'hotel')!;
    const at = v3(z.e, z.n, m.world.cellTop(z.e, z.n));
    expect(netAt(m.nets, v3(at.e, at.n, at.h + 0.3))?.id).toBe('hotel');
    standAt(m, at);
    run(m, 0.3);
    expect(m.gull.isAirborne()).toBe(true);
    // The perch by the peg is clear of it.
    expect(netAt(m.nets, m.roostPerch.pos)).toBeUndefined();
  });

  it('frees the Wing at the second pull of the peg; they mob the search party for twenty seconds', () => {
    const m = mission();
    standAt(m, m.roostPerch.pos, 'roost');
    run(m, 0.5);
    expect(m.prompt()).toMatch(/\{interact\} Pull the peg/);
    m.interact();
    expect(m.watch.wingFree).toBe(false);
    m.interact();
    expect(m.watch.wingFree).toBe(true);
    expect(m.objectiveState('wing')).toBe('done');
    expect(m.nets.find((x) => x.id === 'hotel')!.off).toBe(true);
    run(m, 7);
    for (const s of m.watch.party) expect(s.distractionKind()).toBe('mob');
    expect(m.spotter.holding?.why).toBe('commotion');
    const c = m.watch.mobCentre();
    expect(m.allies.every((a) => Math.hypot(a.pos.e - c.e, a.pos.n - c.n) < 12)).toBe(true);
    run(m, MOB_TIME);
    for (const s of m.watch.party) expect(s.state).not.toBe(GuardState.Distracted);
  });

  it('Borovsky nets a gull standing within his reach, once: held three seconds, let go, and no threat after', () => {
    const m = mission();
    const b = m.borovsky;
    run(m, 1);
    const r = m.netMan.reachPoint();
    standAt(m, v3(r.e, r.n, m.world.groundAt(r.e, r.n)));
    run(m, 0.1);
    expect(m.netMan.caught).toBe(true);
    expect(m.gull.controlsEnabled).toBe(false);
    run(m, 2.6, { flap: true });
    expect(m.gull.mode).toBe(Mode.Ground);
    run(m, 0.6);
    expect(m.netMan.caught).toBe(false);
    expect(m.gull.controlsEnabled).toBe(true);
    expect(m.netted).toBe(true);
    expect(b.offDuty).toBe(true);
    expect(m.earned()).toContain('m3.let_go');
    // Not twice.
    standAt(m, v3(r.e, r.n, m.world.groundAt(r.e, r.n)));
    run(m, 1);
    expect(m.netMan.caught).toBe(false);
  });
});

describe('File 3 over the Quay as its list entries draw it (the owner\u2019s O-11)', () => {
  it('the nest is on the bank\u2019s lead flat, level a metre each way along it, and off every stop of the glass', () => {
    const m = mission();
    const W = m.world;
    expect(M3.nest.e).toBe(BANK_FLAT.e);
    expect(M3.nest.n).toBe(BANK_FLAT.n);
    const h = W.cellTop(M3.nest.e, M3.nest.n);
    expect(h).toBeGreaterThan(14.9);
    expect(h).toBeLessThan(15.2);
    expect(m.nestPerch.pos.h).toBeCloseTo(h, 5);
    // Along the ridge (it runs a little north of east) and across the flat.
    for (const [de, dn] of [[1.2, 0.2], [-1.2, -0.2], [0.1, -0.6], [-0.1, 0.6]] as const) expect(Math.abs(W.footAt(M3.nest.e + de, M3.nest.n + dn) - h), `${de}, ${dn}`).toBeLessThan(0.1);
    // The glass is six degrees wide: the nest is more than that from the middle of every place it stops on.
    const eye = m.spotter.eye;
    const brg = (p: { e: number; n: number }) => Math.atan2(p.e - eye.e, p.n - eye.n);
    for (const s of m.spotter.points) expect((Math.abs(brg(M3.nest) - brg(s.at)) * 180) / Math.PI, s.label).toBeGreaterThan(m.spotter.widthDeg);
  });

  it('the tower reads the Boat Float over the roofs of Nos 8 and 9 the Quay with a hand to spare', () => {
    const m = mission();
    const W = m.world;
    const eye = m.spotter.eye;
    let read = 0;
    for (const s of m.spotter.points) {
      if (!s.watch) continue;
      read++;
      const d = Math.hypot(s.at.e - eye.e, s.at.n - eye.n);
      // Over the houses between, from clear of the tower's own parapet to the Quay's roadway (the float's own walls
      // and hulls are the file's dead ground, held above).
      let least = Infinity;
      for (let x = 10; x < 75; x += 0.25) {
        const f = x / d;
        least = Math.min(least, eye.h + (s.at.h - eye.h) * f - W.cellTop(eye.e + (s.at.e - eye.e) * f, eye.n + (s.at.n - eye.n) * f));
      }
      expect(least, s.label).toBeGreaterThan(0.3);
    }
    expect(read).toBe(4);
  });
});

describe('File 3: Osipov standing by number nine (middles)', () => {
  it('watches her pot; a call in earshot has him count the gulls, facing away, about fourteen seconds, once in 25 s', () => {
    const m = mission();
    const o = m.watch.osipov;
    run(m, 2);
    expect(m.potWatched()).toBe(true);
    // Too far off to hear: the nest is on the bank's roof, forty-five metres off and fifteen up.
    standAt(m, m.nestPerch.pos, 'nest');
    m.press('call');
    run(m, 2);
    expect(m.stats.calls).toBe(1);
    expect(o.distractionKind()).not.toBe('count');
    expect(m.watch.counts).toBe(0);
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    m.press('call');
    run(m, 0.5);
    expect(o.distractionKind()).toBe('count');
    // Away again (a gull still at her open pot when he turns back is a gull he has questions for).
    standAt(m, m.nestPerch.pos, 'nest');
    const t0 = m.elapsed;
    run(m, 30, {}, () => m.potWatched());
    const counting = m.elapsed - t0;
    expect(counting).toBeGreaterThan(12);
    expect(counting).toBeLessThan(17);
    expect(m.watch.counts).toBe(1);
    // Counted: a second call inside the 25 s is answered, not counted.
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    m.press('call');
    run(m, 1);
    expect(m.stats.calls).toBe(3);
    expect(o.distractionKind()).not.toBe('count');
    // And away: a gull that stays on her wheelhouse calling, with no other gull by it, is one he looks at instead
    // (whether the knot on the mud is within company's reach of the wheelhouse that second is the flock's own draw).
    standAt(m, m.nestPerch.pos, 'nest');
    run(m, 3);
    expect(m.watch.counts).toBe(1);
    expect(m.potWatched()).toBe(true);
  });
});

describe('File 3: Osipov\u2019s prompt is on the screen (middles, after D51)', () => {
  it('no lesson of the file stands over "{call}: he counts the gulls" unless the glass is on the gull that moment', () => {
    const m = mission();
    const coach = new Coach(m, m.lessons);
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    let shown = 0;
    const heard: string[] = [];
    // A whole sweep of the glass and more, standing on her wheelhouse as a stranger would, reading the prompt.
    for (let i = 0; i < 75 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      coach.step(DT);
      for (const e of m.takeEvents()) if (e.type === 'radio') heard.push(e.text);
      if (!m.osipovPrompt()) continue;
      const p = coach.prompt();
      if (m.spotter.sees(m.gull.pos)) continue;
      expect(p?.kind).toBe('action');
      expect(p?.text).toContain('he counts the gulls');
      shown++;
    }
    expect(shown).toBeGreaterThan(20 * 60);
    // Uncalled, Mother says why after a few seconds of it, once.
    expect(heard.filter((t) => t === line('m3.osipov')).length).toBe(1);
  });
});

describe('File 3: the skipper and the tin', () => {
  it('keeps the lid of his pot down until a gull stands on his wheelhouse, and puts it down again after', () => {
    const m = mission();
    expect(m.tin.isGrabbable()).toBe(false);
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    run(m, 1);
    // (middles) Not under Osipov's eye: he is counting the gulls once the gull has called.
    expect(m.potWatched()).toBe(true);
    expect(m.lidOpen).toBe(false);
    m.press('call');
    run(m, 1);
    expect(m.watch.osipov.distractionKind()).toBe('count');
    expect(m.lidOpen).toBe(true);
    expect(m.tin.isGrabbable()).toBe(true);
    expect(m.objectiveState('boat')).toBe('done');
    standAt(m, v3(-300, 330, m.world.groundAt(-300, 330)));
    run(m, 9);
    expect(m.lidOpen).toBe(false);
    expect(m.tin.isGrabbable()).toBe(false);
  });

  it('home at the nest before boat nine: the list jumps to her, the set piece plays, and then the review', () => {
    const m = mission();
    m.counted = true; // (play10) its middle under the wall is middle3.test.ts's
    standAt(m, m.wheelhouseTop, 'dorothy:wheelhouse');
    m.press('call');
    run(m, 1);
    m.gull.spawn(v3(m.potAt.e, m.potAt.n + 0.6, m.potAt.h + 0.3), Math.PI);
    m.interact();
    expect(m.beak).toBe(m.tin);
    expect(m.objectiveState('home')).toBe('active');
    m.gull.spawn(v3(m.home.pos.e, m.home.pos.n, m.home.pos.h + 0.3), 0);
    m.interact();
    expect(m.delivered).toBe(true);
    expect(m.homeEarly).toBe(true);
    let results: unknown;
    const sk = m.skipper.pos;
    const skStart = { ...sk };
    let scattered = 0;
    let sank = Infinity;
    for (let i = 0; i < 90 * 60 && !results; i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) if (e.type === 'finished') results = e.results;
      scattered = Math.max(scattered, m.ambient.filter((a) => a.airborne && Math.hypot(a.pos.e + 312, a.pos.n - 395) < 30).length);
      const c = m.watch.corporal;
      sank = Math.min(sank, c.pos.h - m.world.groundAt(c.pos.e, c.pos.n));
    }
    expect(results).toBeDefined();
    expect(m.outcome).toBe('complete');
    expect(m.watch.pieceDone()).toBe(true);
    expect(m.watch.tinTaken).toBe(false);
    // Dunayev went in to the knee, the gulls went up, the skipper walked off with them.
    expect(sank).toBeLessThan(-0.3);
    expect(scattered).toBeGreaterThanOrEqual(6);
    expect(Math.hypot(m.skipper.pos.e - skStart.e, m.skipper.pos.n - skStart.n)).toBeGreaterThan(12);
  });

  it('a lid is a thing, not food: carried and dropped, never eaten', () => {
    const m = mission();
    const lid = m.sardineLid;
    expect(lid.isFood).toBe(false);
    expect(lid.isMission).toBe(false);
    expect(lid.shiny).toBe(true);
    m.gull.spawn(v3(lid.pos.e, lid.pos.n + 0.5, lid.pos.h + 0.3), Math.PI);
    m.interact();
    expect(m.beak).toBe(lid);
    m.eat();
    run(m, 1.5);
    expect(m.beak).toBe(lid);
    expect(m.stats.food.length).toBe(0);
  });
});
