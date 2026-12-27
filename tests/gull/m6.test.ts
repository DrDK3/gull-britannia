/**
 * File 6's rules, one at a time, on the real, baked town: the day, the tide and the gale; the map (the boat's channel
 * over water, everyone standing on what is drawn, the perches); the clocks; lockdown from the start; the searchlight;
 * the Colonel's doze and his tray; the warrant into Borovsky's hand; Mrs Wimbush and the key; the boom; the last
 * ferry; the ring; the end of the file and the campaign. These tests may put the gull where they want it (the routes
 * in m6pilot.test.ts may not).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INCIDENT_SPELL } from '../../src/gull/game/alert';
import { BRIEFINGS, OPERATIONS } from '../../src/gull/app/briefings';
import { RULES, fileRecord } from '../../src/gull/game/awards';
import { Chronicle } from '../../src/gull/game/chronicle';
import { KNOT } from '../../src/gull/game/flight/wind';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M6_CONDITIONS, M6_SKY_RATE, M6_SUN_RATE, M6_WATER, Mission6, PAV, PAV_FLOOR, PAV_PLAN, WIND_STEPS } from '../../src/gull/game/m6';
import { Searchlight } from '../../src/gull/game/m6light';
import { CLOCK_RATE, FERRY_TRACK, S197_BOOM_S, S197_STOP_S, S197_TRACK, T_BROADCAST, T_CHAIN, T_FERRY, T_SLIP, T_TRAIN, WIMBUSH_STOPS, clockAt, s197At, tOf } from '../../src/gull/game/m6route';
import { coverage } from '../../src/gull/game/narrator';
import { OPERATION_IDS, conditionsFor, createMission } from '../../src/gull/game/operations';
import { M6_STORY, STORY } from '../../src/gull/game/story';
import { coloursFlying } from '../../src/render/colours';
import { sunPosition } from '../../src/sim/env/sun';
import { manualTide } from '../../src/sim/env/tide';
import { RDYC_ORIGIN } from '../../src/sim/geo/projection';
import { v3, type V3 } from '../../src/gull/game/world';
import { realTown } from './realtown';

const DT = 1 / 60;
const ROOT = join(__dirname, '../..');

function mission(seed = 7): Mission6 {
  const m = new Mission6(realTown(M6_WATER), seed).init();
  m.start();
  return m;
}

function run(m: Mission6, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    m.takeEvents();
    if (until?.()) return true;
    if (m.finished) break;
  }
  return until ? until() : true;
}

function until(m: Mission6, t: number): void {
  run(m, Math.max(0, t - m.elapsed));
}

/** The warrant in Borovsky's hand, as the file's own hand-over puts it there: a test that runs past the last ferry. */
function handOver(m: Mission6): void {
  (m as unknown as { give(): void }).give();
}

function standAt(m: Mission6, p: V3, yaw = 0): void {
  m.gull.spawn(v3(p.e, p.n, p.h + RADIUS + 0.02), yaw);
}

const pav = (a: number, c: number, h = PAV_FLOOR) => {
  const q = PAV.at(a, c);
  return v3(q.e, q.n, h);
};

describe('File 6: registered', () => {
  it('is an operation of its own: Friday 16 June 1967, after sunset, on the ebb, 22 knots from the north-north-west', () => {
    expect(OPERATION_IDS).toContain('m6');
    expect(conditionsFor('m6')).toBe(M6_CONDITIONS);
    expect(M6_CONDITIONS.startTime.startsWith('1967-06-16T20')).toBe(true);
    expect(M6_CONDITIONS.windKn).toBe(22);
    const tide = manualTide(Date.parse(M6_CONDITIONS.hwTime), M6_CONDITIONS.hwHeightM, M6_CONDITIONS.lwHeightM);
    const odn = (t: number) => tide.at(t).height - 2.62;
    const t0 = Date.parse(M6_CONDITIONS.startTime);
    expect(Math.abs(odn(t0) - M6_WATER)).toBeLessThan(0.05);
    // The ebb: falling through the file.
    expect(odn(t0 + 15 * 60e3)).toBeLessThan(odn(t0));
    expect(createMission('m6', realTown(M6_WATER))).toBeInstanceOf(Mission6);
  });

  it('comes sixth on the title screen, after File 5 and before the postscript, with its briefing from the story', () => {
    // handoff: (archive) File 8 is found, not issued: it has a row of its own under the issued files.
    expect(OPERATIONS.filter((o) => !o.found).map((o) => o.id)).toEqual(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm9']);
    expect(OPERATIONS[5]!.playable).toBe(true);
    expect(BRIEFINGS['m6']!.short).toBe(M6_STORY.briefing.brief);
    expect(BRIEFINGS['m6']!.orders.length).toBe(4);
  });

  it('asks the story for every one of its beats, and its objectives are the story’s', () => {
    // handoff: (squad) No. 4 Section's beats are played by beats.ts.
    const src = ['m6.ts', 'beats.ts'].map((f) => readFileSync(join(ROOT, 'src/gull/game', f), 'utf8')).join('\n');
    for (const b of M6_STORY.radio) expect(src.includes(`'${b.id}'`), b.id).toBe(true);
    const m = mission();
    expect(m.objectives.map((o) => o.id)).toEqual(M6_STORY.objectives.map((o) => o.id));
    expect(m.objectives.map((o) => o.text)).toEqual(M6_STORY.objectives.map((o) => o.text));
  });

  it('has an epilogue (less when Compromised), signed in her own initials', () => {
    expect(M6_STORY.epilogue!.standard.length).toBeGreaterThan(M6_STORY.epilogue!.compromised.length);
    expect(M6_STORY.signs).toBe('D.M.Y.');
  });
});

describe('File 6: the map', () => {
  it('S-197’s channel is over water all the way to the boom; the ferry’s crossing too', () => {
    const W = realTown(M6_WATER);
    for (let s = 0; s <= S197_BOOM_S; s += 5) {
      const p = S197_TRACK.at(s);
      if (p.e > 600) continue; // past the baked town: the sea
      expect(W.cellTop(p.e, p.n), `${s.toFixed(0)} m (${p.e.toFixed(0)}, ${p.n.toFixed(0)})`).toBeLessThan(W.waterLevel - 1.5);
    }
    for (let s = 10; s <= FERRY_TRACK.length - 12; s += 5) {
      const p = FERRY_TRACK.at(s);
      expect(W.cellTop(p.e, p.n), `${s}`).toBeLessThan(W.waterLevel - 0.5);
    }
  });

  it('everybody stands on what is drawn: the queue on the jetty, the College on its terrace and in its rooms', () => {
    const m = mission();
    for (const g of [m.borovsky, m.dunayev, m.kulik]) expect(Math.abs(g.pos.h - m.world.cellTop(g.pos.e, g.pos.n)), g.id).toBeLessThan(0.3);
    for (const g of [m.grushkov, m.voronova, m.orderly]) {
      const l = PAV.local(g.pos);
      if (l.a < PAV_PLAN.terrace.a1 && Math.abs(l.c) < 8) expect(g.pos.h, g.id).toBeCloseTo(PAV_FLOOR, 1);
    }
    for (const n of [...m.passengers, m.mother]) expect(Math.abs(n.pos.h - m.world.cellTop(n.pos.e, n.pos.n)), n.id).toBeLessThan(0.3);
  });

  it('has named perches with something to see from each, every one of them something to stand on', () => {
    const m = mission();
    const named = ['nest', 'window', 'voronova', 'pontoon', 'office', 'petrox', 'castle', 'dorothy:wheelhouse', 'ferry:rail', 's197:aft', 'pavilion:roof'];
    for (const id of named) {
      const p = m.perchOf(id);
      expect(p, id).toBeTruthy();
      expect(p.name.length).toBeGreaterThan(3);
      expect(p.hint.length).toBeGreaterThan(3);
      standAt(m, p.pos);
      m.gull.perch = p;
      run(m, 0.5);
      expect(m.gull.mode, id).toBe(Mode.Ground);
      expect(Math.abs(m.gull.pos.h - (p.pos.h + RADIUS)), id).toBeLessThan(0.35);
    }
  });

  it('Mrs Wimbush’s stops are on the Dartmouth shore, the castle side of the channel', () => {
    for (const s of WIMBUSH_STOPS) expect(S197_TRACK.locate(s.e, s.n).off, `${s.e},${s.n}`).toBeGreaterThan(0);
  });
});

describe('File 6: the clocks and the gale', () => {
  it('runs the fiction’s clock at four: 22.05 to start, the broadcast at 22.30, the last ferry at 22.45', () => {
    expect(clockAt(0)).toBe('22.05');
    expect(clockAt(T_BROADCAST)).toBe('22.30');
    expect(clockAt(T_FERRY)).toBe('22.45');
    expect(clockAt(T_TRAIN)).toBe('22.48');
    expect(tOf('22.45')).toBe(600);
  });

  it('flies through sunset into deep dusk: the sun two degrees up at the gate, down before the broadcast, six under at the last train', () => {
    const m = createMission('m6', realTown(M6_WATER)) as Mission6;
    expect(m.sunRate).toBe(M6_SUN_RATE);
    // (look3, review 4 U-11) Half as fast again as the fiction's clock, so that the file ends in deep dusk.
    expect(M6_SUN_RATE).toBeGreaterThan(CLOCK_RATE);
    // The river's traffic and the lights stay on the sky's older, slower rate.
    expect(m.skyRate).toBeLessThan(M6_SUN_RATE);
    const t0 = Date.parse(M6_CONDITIONS.startTime);
    const sunAt = (t: number) => sunPosition(t0 + t * 1000 * M6_SUN_RATE, RDYC_ORIGIN.lat, RDYC_ORIGIN.lon).elevationDeg;
    expect(sunAt(0)).toBeGreaterThan(2);
    expect(sunAt(0)).toBeLessThan(3);
    expect(sunAt(T_BROADCAST)).toBeLessThan(0);
    expect(sunAt(T_BROADCAST)).toBeGreaterThan(-4);
    // The end of civil twilight at the last train, no further: the town and the castle can still be read (gullScene's
    // twilight fill holds to here and thins only through nautical twilight).
    expect(sunAt(T_TRAIN)).toBeLessThan(-5.5);
    expect(sunAt(T_TRAIN)).toBeGreaterThan(-7);
  });

  it('strikes the Yacht Club\'s colours by the sun the player sees: flying at the gate, down before the broadcast', () => {
    const t0 = Date.parse(M6_CONDITIONS.startTime);
    const flying = (t: number, rate: number) => coloursFlying(t0 + t * 1000 * rate, RDYC_ORIGIN.lat, RDYC_ORIGIN.lon);
    expect(flying(0, M6_SUN_RATE)).toBe(true);
    expect(flying(T_BROADCAST, M6_SUN_RATE)).toBe(false);
    // Why the scenery is given the sun's clock (DartUpdate.sunEpochMs): by its own, the ensign outlasts the last train.
    expect(flying(T_TRAIN, M6_SKY_RATE)).toBe(true);
  });

  it('S-197 slips at the broadcast and meets the boom at 22.44, slowing to a stop on it', () => {
    expect(s197At(T_SLIP - 1, true)).toBe(0);
    expect(s197At(T_CHAIN, true)).toBeGreaterThan(S197_STOP_S - 1.5);
    expect(s197At(T_CHAIN + 60, true)).toBeLessThanOrEqual(S197_STOP_S);
    // Without the boom she sails on past it.
    expect(s197At(T_CHAIN + 30, false)).toBeGreaterThan(S197_BOOM_S);
  });

  it('the wind rises to a gale of 34 knots by the time the boat comes, and eases after the boom', () => {
    const m = mission();
    handOver(m);
    expect(m.world.windSpec!.speed / KNOT).toBeCloseTo(22, 0);
    until(m, T_BROADCAST + 130);
    expect(m.world.windSpec!.speed / KNOT).toBeGreaterThan(33);
    until(m, WIND_STEPS[2]!.at + 100);
    expect(m.world.windSpec!.speed / KNOT).toBeLessThan(22);
  });

  it('in the gale at the harbour mouth, a gull left to the weather is turned back, not carried off the map', () => {
    const m = mission();
    m.world.shiftWind({ speed: 34 * KNOT }, 0);
    m.gull.spawn(v3(560, -760, M6_WATER + 25), (155 * Math.PI) / 180);
    let worst = 0;
    for (let i = 0; i < 60 * 60; i++) {
      m.step(DT, { ...NO_CONTROLS });
      m.takeEvents();
      const p = m.gull.pos;
      // How far outside the play area (the Range off the mouth is part of it: World.edgeRoom).
      worst = Math.max(worst, -m.world.edgeRoom(p.e, p.n));
    }
    expect(worst).toBeLessThan(60);
  });
});

describe('File 6: lockdown from the start', () => {
  it('starts at "searching", and cools no lower; each rung is narrow: two sightings are "alarmed"', () => {
    const m = mission();
    expect(m.alert.name).toBe('searching');
    m.bump();
    expect(m.alert.name).toBe('searching');
    m.bump();
    expect(m.alert.name).toBe('alarmed');
    run(m, 120);
    expect(m.alert.name).toBe('searching');
  });

  it('three sightings close together are Lockdown: Compromised, but the file goes on to the ring', () => {
    // Each its own incident (alert.ts: one incident, one rung), a spell apart: as File 6's own rule spaces sightings.
    const m = mission();
    m.bump();
    run(m, INCIDENT_SPELL + 0.1);
    m.bump();
    run(m, INCIDENT_SPELL + 0.1);
    expect(m.lostTo).toBeUndefined();
    m.bump();
    expect(m.lostTo).toBe('lockdown');
    expect(m.outcome).toBe('compromised');
    expect(m.completed).toBe(false);
    run(m, 5);
    expect(m.objectiveState('ring')).toBe('active');
  });
});

describe('File 6: the searchlight', () => {
  const host = { lineOfSight: () => true, groundAt: () => 0, castleSide: (e: number) => e < 0, waterLevel: 0 };
  const lamp = () => {
    const L = new Searchlight(host);
    L.pos = v3(0, 0, 8);
    L.heading = 0;
    return L;
  };

  it('sweeps ahead of the boat and stops on what it finds, at any height', () => {
    const L = lamp();
    const high = { id: 'gull', pos: v3(40, 150, 20) };
    let found;
    for (let i = 0; i < 40 * 60 && !found; i++) found = L.update(DT, true, [high]);
    expect(found?.id).toBe('gull');
    expect(L.busyWith).toBe('gull');
    expect(L.lights(high.pos)).toBe(true);
  });

  it('low over the water, under its lowest angle, a gull is not in it', () => {
    const L = lamp();
    const low = { id: 'gull', pos: v3(10, 200, 1.2) };
    let found;
    for (let i = 0; i < 60 * 60 && !found; i++) found = L.update(DT, true, [low]);
    expect(found).toBeUndefined();
  });

  it('never sweeps the castle side low, nor close over the ground there: the moon side', () => {
    const L = lamp();
    const moon = { id: 'w', pos: v3(-60, 200, 6) };
    let found;
    for (let i = 0; i < 60 * 60 && !found; i++) found = L.update(DT, true, [moon]);
    expect(found).toBeUndefined();
    expect(L.moonSide(moon.pos)).toBe(true);
    expect(L.moonSide(v3(60, 200, 6))).toBe(false);
  });

  it('a hit on its glass blinds it for fifteen seconds, then it reaches half as far for a while', () => {
    const L = lamp();
    L.update(DT, true, []);
    L.blind();
    expect(L.blinded).toBe(true);
    for (let i = 0; i < 14.5 * 60; i++) L.update(DT, true, []);
    expect(L.on).toBe(false);
    for (let i = 0; i < 60; i++) L.update(DT, true, []);
    expect(L.on).toBe(true);
    expect(L.reachNow).toBe(L.reach / 2);
  });

  it('in File 6 it finds a gull flying high near the boat: regarded (the light is a question on the ladder)', () => {
    const m = mission();
    until(m, T_SLIP + 30);
    const lamp0 = m.lampPos();
    // In front of her, 60 m up: the sky sweep or the river's top edge will find it.
    let seen = false;
    for (let i = 0; i < 40 * 60 && !seen; i++) {
      const l = m.lampPos();
      const ahead = v3(l.e + Math.sin(m.boatYaw) * 120, l.n + Math.cos(m.boatYaw) * 120, l.h + 12);
      m.gull.spawn(ahead, 0);
      m.gull.mode = Mode.Air;
      m.step(DT, { ...NO_CONTROLS });
      m.takeEvents();
      seen = m.stats.spotted > 0;
    }
    void lamp0;
    expect(seen).toBe(true);
  });
});

describe('File 6: the College', () => {
  it('the Colonel dozes in a cycle; asleep he sees nothing, and the warrant is under a paperweight', () => {
    const m = mission();
    expect(m.warrant.covered).toBe(true);
    expect(run(m, 60, {}, () => m.asleep)).toBe(true);
    expect(m.grushkov.offDuty).toBe(true);
    // Into his office while he sleeps: two pulls, the warrant.
    standAt(m, pav(2.35, 3.9), Math.PI);
    m.interact();
    run(m, 0.3);
    expect(m.warrant.covered).toBe(false);
    m.interact();
    run(m, 0.3);
    expect(m.beak).toBe(m.warrant);
    expect(m.warrantHow).toBe('doze');
    expect(m.stats.spotted).toBe(0);
  });

  it('awake, he minds a gull in his office', () => {
    const m = mission();
    run(m, 2);
    expect(m.asleep).toBe(false);
    standAt(m, pav(2.4, 3.6), Math.PI);
    run(m, 6);
    expect(m.grushkov.state === GuardState.Suspicious || m.grushkov.state === GuardState.Alert || m.stats.questions + m.stats.spotted > 0).toBe(true);
  });

  it('the Adjutant, called at her window, pins the warrant to her own frame', () => {
    const m = mission();
    const p = m.perchOf('voronova');
    standAt(m, p.pos);
    m.gull.perch = p;
    run(m, 0.5);
    expect(/Adjutant/.test(m.prompt())).toBe(true);
    m.press('signal');
    run(m, 40, {}, () => m.warrantHow === 'asked');
    expect(m.warrantHow).toBe('asked');
    expect(m.warrant.state).toBe(ItemState.Placed);
    expect(PAV.local(m.warrant.pos).a).toBeGreaterThan(PAV_PLAN.body.a1);
  });
});

describe('File 6: into his hand', () => {
  it('only while he faces the gull; not onto the boards', () => {
    const m = mission();
    m.beak = m.warrant;
    m.warrant.hold();
    const rail = m.perchOf('pontoon');
    standAt(m, rail.pos, Math.PI);
    m.gull.perch = rail;
    // Facing the gate: not given.
    run(m, 0.5, {}, () => m.borovsky.routineStep === 0 && m.borovsky.atStep);
    if (m.borovskyFacing()) run(m, 12, {}, () => !m.borovskyFacing());
    m.interact();
    expect(m.givenAt).toBe(-1);
    expect(m.beak).toBe(m.warrant);
    // He turns to the river: given. (The corporal, with a paper in his sight, is off his round and reads no ticket:
    // Borovsky turns when he has stared at the gate long enough, V-11.)
    expect(run(m, 40, {}, () => m.borovskyFacing())).toBe(true);
    expect(/hand/.test(m.prompt())).toBe(true);
    m.interact();
    expect(m.givenAt).toBeGreaterThan(0);
    expect(m.beak).toBeUndefined();
    expect(m.objectiveState('given')).toBe('done');
    run(m, 15);
    expect(m.onFerryNow).toContain(m.borovsky);
  });

  it('(V-11) every ticket the corporal reads gives Borovsky’s turn to the river, however the corporal was held up', () => {
    // Both rounds were 24 s and ran side by side: a question that held the corporal up for 4 s (seeds 1000 and 32676
    // of the fifth review) put Borovsky's turn outside the ticket for good. Now the ticket starts the turn.
    for (const late of [0, 2.2, 4.4, 7, 11.5, 17]) {
      const m = mission(1000);
      until(m, 60);
      // Hold the corporal up, as a question does, for `late` seconds.
      m.dunayev.jumpToStep(0);
      m.dunayev.setRoutine(m.dunayev.routine);
      run(m, late);
      let reading = 0;
      let both = 0;
      const windows: number[] = [];
      for (let i = 0; i < 300 * 60; i++) {
        run(m, DT);
        const r = m.dunayev.routineStep === 1 && m.dunayev.atStep;
        const river = m.borovsky.routineStep === 1 && m.borovsky.atStep && Math.abs(Math.atan2(Math.sin(m.borovsky.facingYaw()), Math.cos(m.borovsky.facingYaw()))) < 0.3;
        if (r) {
          reading += DT;
          if (river) both += DT;
        } else if (reading > 0) {
          windows.push(both);
          reading = 0;
          both = 0;
        }
      }
      expect(windows.length, `late ${late}`).toBeGreaterThanOrEqual(11);
      // Every ticket but a first one already under way: he faces the river for at least 7 s of it.
      for (const w of windows.slice(1)) expect(w, `late ${late}: ${windows.map((x) => x.toFixed(1)).join(', ')}`).toBeGreaterThan(7);
    }
  });
});

describe('File 6: the last ferry, the boom, the end', () => {
  it('the ferry leaves at 22.45 with the queue aboard and the old lady last; without the warrant, Compromised', () => {
    const m = mission();
    until(m, T_FERRY - 1);
    expect(m.onFerryNow).toContain(m.mother);
    expect(m.boarding).toBe(m.passengers.length + 1);
    // (V-4) Without the warrant the file ends at the ferry, so she is watched under way with it given (a minute early).
    const given = mission();
    until(given, T_FERRY - 60);
    handOver(given);
    until(given, T_FERRY - 1);
    const fs = given.fs;
    until(given, T_FERRY + 30);
    expect(given.fs).toBeGreaterThan(fs + 20);
    // Riders go with her.
    expect(Math.hypot(given.mother.pos.e - given.onFerry(0, 0, 0).e, given.mother.pos.n - given.onFerry(0, 0, 0).n)).toBeLessThan(9);
    expect(given.hasPlayed('m6.ferry')).toBe(true);
    until(m, T_FERRY + 30);
    // (V-4) Lost there: no ending to a gull that did nothing, and the file over.
    expect(m.lostTo).toBe('ferry');
    expect(m.outcome).toBe('compromised');
    expect(m.finished).toBe(true);
    expect(m.hasPlayed('m6.lost_ferry')).toBe(true);
    expect(m.hasPlayed('m6.ferry')).toBe(false);
  });

  it('S-197 turns with the channel, carrying her crew, and her searchlight is lit once she slips', () => {
    const m = mission();
    until(m, T_SLIP + 60);
    expect(m.boatUnderWay).toBe(true);
    expect(m.light.on || m.light.blinded).toBe(true);
    const yaw0 = m.boatYaw;
    until(m, T_SLIP + 120);
    expect(Math.abs(m.boatYaw - yaw0)).toBeGreaterThan(0.05);
    expect(Math.hypot(m.sorokin.pos.e - m.lampPos().e, m.sorokin.pos.n - m.lampPos().n)).toBeLessThan(3);
  });

  it('with the key at the castle the boom comes up, and she stops on it at walking pace', () => {
    const m = mission();
    until(m, T_BROADCAST + 7);
    m.moonSide = true;
    until(m, T_CHAIN + 10);
    expect(m.keyAt).toBeGreaterThan(0);
    expect(m.boomUp).toBe(true);
    expect(m.chainAt).toBeGreaterThan(0);
    expect(m.hasPlayed('m6.chain')).toBe(true);
    expect(m.boomProp.data!['up']).toBe(1);
    expect(m.objectiveState('chain')).toBe('failed'); // (the gull stayed at the nest)
  });

  it('(the lead) lost at the ferry, the sheets say where the warrant was: in the tray still, or out of it and late', () => {
    const lostAtFerry = (taken: boolean) => {
      const m = mission();
      const chron = new Chronicle(m);
      // Out of the tray at the fifth second, and never in his hand (the pilots that failed at Borovsky had it in the beak).
      if (taken) m.warrantAt = 5;
      let results;
      for (let i = 0; i < (T_FERRY + 60) * 60 && !results; i++) {
        m.step(DT, { ...NO_CONTROLS });
        chron.step();
        for (const e of m.takeEvents()) if (e.type === 'finished') results = e.results;
      }
      expect(results, taken ? 'taken' : 'in the tray').toBeTruthy();
      expect(m.lostTo).toBe('ferry');
      return { rec: fileRecord(m, chron.facts, results!)!, remarks: results!.remarks as string[] };
    };
    const inTray = lostAtFerry(false);
    expect(inTray.rec.intercept.body.join(' ')).toMatch(/Paper, none/);
    expect(inTray.rec.intercept.footnote).toMatch(/is in the Colonel’s tray/);
    expect(inTray.remarks.some((x) => /found in the Commandant’s in-tray/.test(x))).toBe(true);
    const late = lostAtFerry(true);
    // Nothing on these sheets says the paper stayed where it was: the player took it.
    expect(late.rec.intercept.body.join(' ')).toMatch(/Gull, one\. Late/);
    expect(late.rec.intercept.body.join(' ')).not.toMatch(/Paper, none/);
    expect(late.rec.intercept.footnote).toMatch(/one warrant short/);
    expect(late.remarks.some((x) => /by gull and was not delivered in time/.test(x))).toBe(true);
    expect(late.remarks.some((x) => /found in the Commandant’s in-tray/.test(x))).toBe(false);
    for (const r of [inTray, late]) expect(r.remarks.some((x) => /wireless ring/.test(x))).toBe(false);
  });

  it('the ring in the pot finishes the file; the review has its lines, and Form 7G its entries', () => {
    const m = mission();
    const chron = new Chronicle(m);
    handOver(m);
    until(m, T_BROADCAST + 7);
    m.moonSide = true;
    until(m, T_CHAIN + 20);
    expect(m.objectiveState('ring')).toBe('active');
    standAt(m, v3(m.pot.pos.e, m.pot.pos.n, m.pot.pos.h + 0.5));
    run(m, 0.2);
    expect(/ring/.test(m.prompt())).toBe(true);
    m.interact();
    expect(m.ringAt).toBeGreaterThan(0);
    expect(m.hasPlayed('m6.ring')).toBe(true);
    let results;
    for (let i = 0; i < 60 * 60 && !results; i++) {
      m.step(DT, { ...NO_CONTROLS });
      chron.step();
      for (const e of m.takeEvents()) if (e.type === 'finished') results = e.results;
    }
    expect(results).toBeTruthy();
    expect(m.hasPlayed('m6.widger')).toBe(true);
    const rec = fileRecord(m, chron.facts, results!)!;
    expect(rec.file).toBe('m6');
    expect(RULES.m6).toBeTruthy();
    // Every personnel entry has a rule.
    expect(rec.undecided).toEqual([]);
  });

  it('every citation is decided by the run; the narrator’s File 6 moments are live', () => {
    for (const p of STORY.m6.personnel) expect(RULES.m6!.awards[p.id], p.id).toBeTruthy();
    const live = coverage().filter((c) => c.live).map((c) => c.id);
    expect(live).toContain('night_high');
    expect(live).toContain('last_look');
  });
});
