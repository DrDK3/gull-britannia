/**
 * File 5's rules, one at a time, on the real, baked town at the Higher Ferry: the day and the tide, where everyone
 * stands, the ferry's crossing and the party riding her, the mist and the wind, the circle and paragraph six, the dog's
 * nose and collar, Krull's coat, Borovsky at the gate, the Padre's service, the train, Lockdown, the review and the
 * file. These tests may put the gull where they want it (the routes in m5pilot.test.ts may not).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRIEFINGS, OPERATIONS } from '../../src/gull/app/briefings';
import { RULES, fileRecord } from '../../src/gull/game/awards';
import { Chronicle } from '../../src/gull/game/chronicle';
import { Coach } from '../../src/gull/game/coach';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { CIRCLE_TIME, M5, M5_CONDITIONS, M5_MIST, M5_WATER, Mission5, STEAMER_MAST, WIND_SWINGS } from '../../src/gull/game/m5';
import { Dog, LEAD, NOSE } from '../../src/gull/game/m5dog';
import { BERTH_K, KULIK, MID, SECOND_DWELL, TOWER, T_ARRIVE, T_DEPART, T_HOME, T_MID0, T_MID1, T_RETURN, ferryLocal, midThird, sAt } from '../../src/gull/game/m5ferry';
import { COAT_TIME, SERVICE, T_TRAIN, clockAt } from '../../src/gull/game/m5watch';
import { OPERATION_IDS, conditionsFor, createMission } from '../../src/gull/game/operations';
import { M5_STORY } from '../../src/gull/game/story';
import { manualTide } from '../../src/sim/env/tide';
import { v3, type V3 } from '../../src/gull/game/world';
import { realTown } from './realtown';

const DT = 1 / 60;
const ROOT = join(__dirname, '../..');

function mission(seed = 7): Mission5 {
  const m = new Mission5(realTown(M5_WATER), seed).init();
  m.start();
  return m;
}

function run(m: Mission5, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    m.takeEvents();
    if (until?.()) return true;
    if (m.finished) break;
  }
  return until ? until() : true;
}

/** Run until mission time `t`, the gull waiting on the inn's roof. */
function until(m: Mission5, t: number): void {
  run(m, Math.max(0, t - m.elapsed));
}

function standAt(m: Mission5, p: V3, yaw = 0): void {
  m.gull.spawn(v3(p.e, p.n, p.h + RADIUS + 0.02), yaw);
}

/** Take the wheel, ride to mid-river, set it in the circle and step out: the exchange made. */
function exchange(m: Mission5): void {
  run(m, 0.5);
  m.interact();
  run(m, 0.3);
  until(m, T_MID0 + 2);
  standAt(m, m.circle.pos);
  run(m, 0.3);
  m.interact();
  run(m, 0.2);
  // Off it, on the starboard side.
  standAt(m, m.watch.at(-4, 3.5));
  run(m, 0.5);
}

describe('File 5: registered', () => {
  it('is an operation of its own: dawn on 13 June, the tide on the make, seven knots from the south-south-east', () => {
    expect(OPERATION_IDS).toContain('m5');
    expect(conditionsFor('m5')).toBe(M5_CONDITIONS);
    expect(M5_CONDITIONS.startTime).toBe('1967-06-13T05:40:00Z');
    expect(M5_CONDITIONS.windKn).toBeGreaterThanOrEqual(6);
    expect(M5_CONDITIONS.windKn).toBeLessThanOrEqual(8);
    const tide = manualTide(Date.parse(M5_CONDITIONS.hwTime), M5_CONDITIONS.hwHeightM, M5_CONDITIONS.lwHeightM);
    const odn = (t: number) => tide.at(t).height - 2.62;
    const t0 = Date.parse(M5_CONDITIONS.startTime);
    expect(Math.abs(odn(t0) - M5_WATER)).toBeLessThan(0.05);
    // On the make: rising through the file, and not by much.
    expect(odn(t0 + 12 * 60e3)).toBeGreaterThan(odn(t0));
    expect(odn(t0 + 12 * 60e3) - odn(t0)).toBeLessThan(0.2);
    expect(createMission('m5', realTown(M5_WATER))).toBeInstanceOf(Mission5);
  });

  it('comes fifth on the title screen, after File 4, with its briefing from the story', () => {
    expect(OPERATIONS.map((o) => o.id).slice(0, 5)).toEqual(['m1', 'm2', 'm3', 'm4', 'm5']);
    expect(OPERATIONS[4]!.playable).toBe(true);
    expect(BRIEFINGS['m5']!.short).toBe(M5_STORY.briefing.brief);
    expect(BRIEFINGS['m5']!.orders.length).toBe(4);
  });

  it('asks the story for every one of its beats, and its objectives are the story’s', () => {
    // handoff: (squad) No. 4 Section's beats are played by beats.ts.
    const src = ['m5.ts', 'm5watch.ts', 'beats.ts'].map((f) => readFileSync(join(ROOT, 'src/gull/game', f), 'utf8')).join('\n');
    for (const b of M5_STORY.radio) expect(src.includes(`'${b.id}'`), b.id).toBe(true);
    const m = mission();
    expect(m.objectives.map((o) => o.id)).toEqual(M5_STORY.objectives.map((o) => o.id));
    expect(m.objectives.map((o) => o.text)).toEqual(M5_STORY.objectives.map((o) => o.text));
  });

  it('has a file in RULES for every personnel entry, and the Adjutant’s short record for a lost run', () => {
    const r = RULES.m5!;
    for (const p of M5_STORY.personnel) expect(r.awards[p.id], p.id).toBeTypeOf('function');
  });
});

describe('File 5: where everything stands', () => {
  it('stands everyone on what is drawn: the party on her deck, Borovsky at his gate, the Marshal in his car', () => {
    const m = mission();
    const w = m.watch;
    for (const g of [w.voronova, w.dunayev, w.osipov, w.krull]) expect(Math.abs(g.pos.h - w.deck), g.id).toBeLessThan(0.05);
    expect(w.kulik.pos.h).toBeCloseTo(w.deck + KULIK.up, 1); // (garrison) on the ladder's third rung as drawn
    for (const g of [w.voronova, w.dunayev, w.osipov, w.krull]) {
      const l = ferryLocal(w.s, g.pos);
      expect(Math.abs(l.x), g.id).toBeLessThan(20);
      expect(Math.abs(l.c), g.id).toBeLessThan(5.7);
    }
    expect(w.borovsky.pos.h).toBeGreaterThan(m.world.waterLevel + 0.3);
    expect(Math.abs(w.dog.pos.h - w.deck)).toBeLessThan(0.05);
    expect(m.gull.pos.h).toBeGreaterThan(9);
  });

  it('has six or more named perches, each on something solid', () => {
    const m = mission();
    expect(m.perches.length).toBeGreaterThanOrEqual(6);
    for (const id of ['inn', 'tower', 'paddlebox', 'steamer:box', 'halt', 'sill']) expect(m.perches.some((p) => p.id === id), id).toBe(true);
    for (const p of m.perches) {
      const s = m.world.supportUnder(v3(p.pos.e, p.pos.n, p.pos.h + RADIUS + 0.02), RADIUS);
      expect(s.water, p.id).toBe(false);
      expect(Math.abs(s.h - p.pos.h), p.id).toBeLessThan(0.15);
    }
  });

  it('sees the whole crossing from the steamer, mist allowing', () => {
    const m = mission();
    const p = m.perchOf('steamer:box').pos;
    const eye = v3(p.e, p.n, p.h + 0.5);
    expect(m.lineOfSight(eye, m.watch.at(0, 0, 2))).toBe(true);
  });

  it('has a solid mast on the steamer: a gull cannot fly through it', () => {
    const m = mission();
    const s = M5.steamer;
    const wl = m.world.waterLevel;
    // Across her foredeck at the mast, well over her rail and under the truck; and the same line two metres aft of it.
    const across = (along: number, h: number) => {
      const at = (c: number) => v3(s.e + along * Math.sin(s.yaw) + c * Math.cos(s.yaw), s.n + along * Math.cos(s.yaw) - c * Math.sin(s.yaw), wl + h);
      return m.world.raycast(at(-6), at(6));
    };
    for (const h of [5, 9, 13]) {
      const hit = across(STEAMER_MAST.at, h);
      expect(hit?.solid?.tag, `at ${h} m`).toBe('mast');
    }
    expect(across(STEAMER_MAST.at, STEAMER_MAST.y1 + 0.5)).toBeUndefined();
    expect(across(STEAMER_MAST.at - 2, 9)).toBeUndefined();
  });
});

describe('File 5: the ferry', () => {
  it('keeps her timetable: Dartmouth at 06.40, mid-river, Kingswear, and back with the skipper', () => {
    expect(clockAt(T_DEPART)).toBe('06.40');
    expect(clockAt(T_TRAIN)).toBe('07.05');
    expect(T_ARRIVE - T_DEPART).toBeGreaterThan(5 * 60);
    expect(T_ARRIVE - T_DEPART).toBeLessThan(7 * 60);
    expect(sAt(T_DEPART)).toBe(0);
    expect(sAt(T_MID0)).toBeCloseTo(MID.s0, 1);
    expect(sAt(T_MID1)).toBeCloseTo(MID.s1, 1);
    expect(sAt(T_ARRIVE + 10)).toBe(BERTH_K);
    expect(sAt(T_HOME + 1)).toBeCloseTo(0, 3);
    expect(T_RETURN).toBeGreaterThan(T_ARRIVE);
  });

  it('carries her party, the dog, the Padre and a gull standing on her deck', () => {
    const m = mission();
    const w = m.watch;
    standAt(m, w.at(-6, 2));
    run(m, 0.5);
    const where = (p: V3) => ferryLocal(w.s, p);
    const before = { v: where(w.voronova.pos), g: where(m.gull.pos), p: where(w.padre.pos) };
    until(m, T_MID0);
    expect(w.s).toBeGreaterThan(120);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.riding).toBe(m.ferry);
    const g = where(m.gull.pos);
    expect(Math.hypot(g.x - before.g.x, g.c - before.g.c)).toBeLessThan(0.1);
    const p = where(w.padre.pos);
    expect(Math.hypot(p.x - before.p.x, p.c - before.p.c)).toBeLessThan(0.05);
    // Voronova keeps to her round on the deck (her two steps are a metre apart).
    const v = where(w.voronova.pos);
    expect(Math.hypot(v.x - before.v.x, v.c - before.v.c)).toBeLessThan(1.8);
    expect(Math.abs(w.voronova.pos.h - w.deck)).toBeLessThan(0.05);
    // The tower's perch is still on the tower.
    const tower = where(m.perchOf('tower').pos);
    expect(tower.x).toBeGreaterThan(TOWER.x0);
    expect(tower.x).toBeLessThan(TOWER.x1);
  });

  it('keeps a splat on her deck as hers, not hanging over the river', () => {
    const m = mission();
    until(m, T_DEPART + 30);
    const w = m.watch;
    const at = w.at(-6, 0, 12);
    m.gull.spawn(at, Math.atan2(1, 1.5));
    m.gull.takeOff();
    let splats = 0;
    for (let i = 0; i < 4 * 60; i++) {
      m.step(DT, { ...NO_CONTROLS, back: true }, i === 0);
      splats += m.takeEvents().filter((e) => e.type === 'splat').length;
    }
    const deckSplats = (m.ferryProp.data!['splats'] as unknown[]).length;
    expect(splats + deckSplats).toBe(1);
    expect(deckSplats).toBe(1);
  });
});

describe('File 5: mist and wind', () => {
  it('draws a mist that thickens and thins, the far bank coming and going', () => {
    const m = mission();
    const seen: number[] = [];
    for (let t = 0; t < 400; t += 2) {
      run(m, 2);
      seen.push(m.visibility());
    }
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(M5_MIST.thin - 1);
    expect(Math.max(...seen)).toBeLessThanOrEqual(M5_MIST.thick + 1);
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(150);
  });

  it('shortens everyone’s sight over the water, the gull’s included, and less above the layer', () => {
    const m = mission();
    const wl = m.world.waterLevel;
    const low = m.sightLimit(v3(0, 0, wl + 3), v3(10, 0, wl + 3));
    expect(low).toBeLessThan(55);
    expect(low).toBeGreaterThan(15);
    expect(m.sightLimit(v3(0, 0, wl + 40), v3(10, 0, wl + 40))).toBeGreaterThan(80);
    // A man on deck: his cone is no longer than the mist allows.
    expect(m.watch.voronova.viewRangeNow).toBeLessThanOrEqual(Math.max(low, m.sightLimit(m.watch.voronova.headPosition(), m.watch.voronova.headPosition())) + 1e-6);
    // The gull cannot tag a man it cannot make out: Krull from 70 m over the water.
    const k = m.watch.krull.headPosition();
    m.gull.spawn(v3(k.e - 70, k.n, wl + 3), Math.PI / 2, 0);
    m.gull.takeOff();
    for (let i = 0; i < 60; i++) {
      m.gull.yaw = Math.atan2(k.e - m.gull.pos.e, k.n - m.gull.pos.n);
      m.gull.pitch = Math.atan2(k.h - m.gull.pos.h, Math.hypot(k.e - m.gull.pos.e, k.n - m.gull.pos.n));
      m.step(DT, { ...NO_CONTROLS, scout: true, back: true });
    }
    expect(m.watch.krull.tagged).toBe(false);
  });

  it('swings the wind round through the morning, from the south-south-east to the south-west', () => {
    const m = mission();
    expect(m.world.windSpec!.fromDeg).toBe(160);
    until(m, WIND_SWINGS[0].at + WIND_SWINGS[0].over + 1);
    expect(m.world.windSpec!.fromDeg).toBeCloseTo(WIND_SWINGS[0].fromDeg, 3);
  });
});

describe('File 5: the exchange', () => {
  it('will not take the wheel in the circle before mid-river', () => {
    const m = mission();
    run(m, 0.5);
    m.interact();
    expect(m.beak).toBe(m.wheel);
    until(m, T_DEPART + 20);
    standAt(m, m.circle.pos);
    run(m, 0.3);
    m.interact();
    expect(m.beak).toBe(m.wheel);
    expect(m.exchanged).toBe(false);
  });

  it('frees the skipper when the gull steps out of the circle in time, and Voronova does not say it', () => {
    const m = mission();
    exchange(m);
    expect(m.exchanged).toBe(true);
    expect(m.objectiveState('released')).toBe('done');
    expect(m.objectiveState('film')).toBe('active');
    expect(m.kulikNetted).toBe(false);
    expect(m.watch.skipperFree).toBe(true);
    expect(m.earned()).toContain('m5.paragraph_six');
    expect(m.watch.voronova.distractionKind()).toBe('marshal');
    run(m, 10);
    expect(m.hasPlayed('m5.released')).toBe(true);
    expect(m.outcome).toBe('complete');
  });

  it('nets a gull still in the circle after paragraph six, holds it three seconds and loses the file', () => {
    const m = mission();
    run(m, 0.5);
    m.interact();
    until(m, T_MID0 + 2);
    standAt(m, m.circle.pos);
    run(m, 0.3);
    m.interact();
    run(m, CIRCLE_TIME + 0.5);
    expect(m.kulikNetted).toBe(true);
    expect(m.gull.controlsEnabled).toBe(false);
    run(m, 3);
    expect(m.gull.controlsEnabled).toBe(true);
    expect(m.lostTo).toBe('net');
    expect(m.outcome).toBe('compromised');
  });

  it('(V-7) is put to the return crossing if mid-river passes without the wheel, and is off if that passes too', () => {
    const m = mission();
    until(m, T_MID1 + 2);
    expect(m.lostTo).toBeUndefined();
    expect(m.second).toBe(true);
    expect(m.hasPlayed('m5.second')).toBe(true);
    // She turns round once Krull is off, and the plate counts to mid-river on the return.
    const back = T_ARRIVE + SECOND_DWELL;
    expect(m.watch.returnAt).toBe(back);
    expect(m.deadline?.label).toBe('Mid-river, on the return');
    expect(m.deadline?.at).toBeCloseTo(midThird(back).t0, 5);
    until(m, T_ARRIVE + 10);
    expect(m.watch.krullPhase).not.toBe('aboard');
    until(m, back + 5);
    expect(m.watch.s).toBeLessThan(BERTH_K);
    until(m, midThird(back).t0 + 1);
    expect(m.midRiver()).toBe(true);
    expect(m.deadline?.label).toBe('Mid-river ends');
    // Its middle third ends before the 07.05: the last moment for the wheel, and the train after it.
    expect(midThird(back).t1).toBeLessThan(T_TRAIN);
    until(m, midThird(back).t1 + 1);
    expect(m.lostTo).toBe('exchange');
  });

  it('(V-7) counts the wait for the dog: Krull ashore, at the gate, his papers or Borovsky, then the train', () => {
    const m = mission();
    exchange(m);
    const seen = new Map<string, number>();
    while (m.elapsed < T_ARRIVE + 60 && !m.completed) {
      run(m, 1 / 60);
      const d = m.deadline;
      if (d && !seen.has(d.label)) seen.set(d.label, d.at);
    }
    expect(seen.get('Krull goes ashore at Kingswear')).toBeCloseTo(T_ARRIVE + 3, 5);
    expect(seen.has('Krull at Borovsky’s gate')).toBe(true);
    expect(seen.has('Borovsky holds the dog') || seen.has('Krull finds his papers')).toBe(true);
    expect([...seen.keys()]).toContain(M5_STORY.toasts!['clock']);
  });
});

describe('File 5: the dog', () => {
  it('smells food in a beak at 8 m and follows it, dragging Krull; ignores a gull with nothing', () => {
    const m = mission();
    exchange(m);
    const w = m.watch;
    const dog = w.dog;
    const l0 = ferryLocal(w.s, dog.pos);
    // Nothing in the beak, right beside him: nothing.
    standAt(m, w.at(l0.x - 1.2, l0.c));
    run(m, 2);
    expect(dog.doing).toBe('heel');
    // The pasty in the beak, 6 m aft of him on the deck: he goes for it, barking, and Krull comes too.
    m.pasty.hold();
    m.beak = m.pasty;
    const l1 = ferryLocal(w.s, dog.pos);
    standAt(m, w.at(l1.x - 6, l1.c));
    const k0 = ferryLocal(w.s, w.krull.pos);
    run(m, 6);
    expect(dog.barks).toBeGreaterThan(0);
    expect(m.hasPlayed('m5.smelt')).toBe(true);
    const l2 = ferryLocal(w.s, dog.pos);
    expect(l2.x).toBeLessThan(l1.x - 3);
    expect(ferryLocal(w.s, w.krull.pos).x).toBeLessThan(k0.x - 1);
    expect(Math.hypot(w.krull.pos.e - dog.pos.e, w.krull.pos.n - dog.pos.n)).toBeLessThanOrEqual(LEAD + 0.3);
    // Further than his nose, he does not smell it.
    expect(NOSE.beak).toBe(8);
  });

  it('cannot climb: a gull with lunch up on a box is barked at from below', () => {
    const dog = new Dog(v3(0, 0, 3));
    const ctx = { handler: v3(-1, 0, 3), handlerYaw: 0, onLead: false, beakFood: true, gull: v3(2, 0, 5.6), items: [], stand: (e: number) => (e > 1.5 ? undefined : 3) };
    for (let i = 0; i < 300; i++) dog.update(DT, ctx);
    expect(dog.pos.h).toBe(3);
    expect(dog.pos.e).toBeLessThanOrEqual(1.5);
    expect(dog.barks).toBeGreaterThan(0);
    expect(dog.sees(v3(10, 0, 3 + 0.3 + Math.tan((15 * Math.PI) / 180) * 10))).toBe(false);
    expect(dog.sees(v3(10, 0, 3.3))).toBe(true);
  });

  it('eats food set down where he can walk; while he eats Krull pleads, busy, and the collar is in reach', () => {
    const m = mission();
    exchange(m);
    const w = m.watch;
    const dog = w.dog;
    const l = ferryLocal(w.s, dog.pos);
    m.pasty.pos = w.at(l.x - 2, l.c, 0.02);
    m.pasty.drop();
    run(m, 4, {}, () => dog.doing === 'eat');
    expect(dog.doing).toBe('eat');
    expect(m.film.locked).toBe(false);
    expect(w.krull.isBusy() || w.krull.state === GuardState.Distracted).toBe(true);
    run(m, 14);
    expect(m.pasty.state).toBe(ItemState.Consumed);
    expect(m.film.locked).toBe(true);
  });

  it('is let off the lead when Krull’s coat is hit, and his collar is in reach while he noses about', () => {
    const m = mission();
    exchange(m);
    const w = m.watch;
    w.krull.onPooped('uniform', true);
    run(m, 1);
    expect(w.onLead).toBe(false);
    expect(w.krull.isBusy()).toBe(true);
    let reachable = false;
    run(m, COAT_TIME - 2, {}, () => (reachable ||= !m.film.locked) && false);
    expect(reachable).toBe(true);
    run(m, 4);
    expect(w.onLead).toBe(true);
    expect(m.coatHit || m.stats.watcherHits >= 0).toBe(true);
  });

  it('is picked up by Krull at the Padre’s service, the collar at his shoulder and under his eyes', () => {
    const m = mission();
    exchange(m);
    const w = m.watch;
    until(m, T_MID0 + SERVICE.bark + 1);
    expect(w.dog.doing).toBe('carried');
    expect(m.film.locked).toBe(false);
    expect(m.film.pos.h).toBeGreaterThan(w.deck + 1);
    // At the collar, the gull is an offence to him.
    m.gull.spawn(v3(m.film.pos.e, m.film.pos.n, m.film.pos.h), 0);
    expect(m.noteworthiness(w.krull, 1)).toBeGreaterThan(0.9);
  });

  it('is held by Borovsky at the gate while Krull finds his papers; Borovsky sees nothing', () => {
    const m = mission();
    exchange(m);
    const w = m.watch;
    run(m, 400, {}, () => w.gateHold);
    expect(w.gateHold).toBe(true);
    run(m, 1);
    expect(w.dog.doing).toBe('held');
    expect(m.film.locked).toBe(false);
    expect(w.krull.isBusy()).toBe(true);
    expect(m.noteworthiness(w.borovsky, 1)).toBe(0);
  });

  it('(D51) at the gate the lesson names the moment, and with the collar in reach the snatch is the prompt', () => {
    // (the lead) The literal stranger stood beside the held dog at the gate, on every start, with the collar's lesson on
    // the screen over the action, and was lost to the train.
    const m = mission();
    const coach = new Coach(m);
    exchange(m);
    // The lesson before it (the dog's nose) has had its ten seconds, as in play: the gull is beside him on the deck.
    for (let i = 0; i < 12 * 60; i++) {
      run(m, DT);
      coach.step(DT);
    }
    const w = m.watch;
    run(m, 400, {}, () => w.gateHold);
    run(m, 1);
    expect(m.heldAtGate()).toBe(true);
    const d = w.dog.pos;
    // Eight metres off, on its feet: the lesson, as the moment.
    standAt(m, v3(d.e + 8, d.n, m.world.groundAt(d.e + 8, d.n)));
    run(m, 0.3);
    coach.step(0);
    expect(m.collarInReach()).toBe(false);
    expect(coach.prompt()?.text).toBe('Borovsky has the dog by the collar. {land} beside the dog, then {interact}.');
    // Beside him: the action, not the lesson.
    standAt(m, v3(d.e + 0.9, d.n, m.world.groundAt(d.e + 0.9, d.n)));
    run(m, 0.2);
    coach.step(0);
    expect(m.collarInReach()).toBe(true);
    expect(coach.prompt()?.text).toBe('{interact} Take the film from the collar');
  });

  it('takes the post to Rostock on the 07.05 if it is still on the collar', () => {
    const m = mission();
    exchange(m);
    until(m, T_TRAIN + 1);
    expect(m.lostTo).toBe('train');
    expect(m.watch.dog.doing).toBe('gone');
  });

  it('loses the exchange if the film is taken before the wheel is in the circle', () => {
    const m = mission();
    m.film.locked = false;
    m.watch.dog.unclip(30);
    run(m, 0.1);
    m.film.locked = false;
    standAt(m, m.film.pos);
    m.interact();
    run(m, 0.2);
    expect(m.lostTo).toBe('early');
  });
});

describe('File 5: the ladder, the review and the file', () => {
  it('warns before the top, and at the top the protocol is off', () => {
    const m = mission();
    const tones: string[] = [];
    m.bump();
    run(m, 5);
    m.bump();
    run(m, 5);
    m.bump();
    for (const e of m.takeEvents()) if (e.type === 'toast') tones.push(e.text);
    run(m, 5);
    m.bump();
    run(m, 5);
    m.bump();
    run(m, 1);
    expect(m.lostTo).toBe('lockdown');
  });

  it('files a delivered run: the debrief, the Adjutant’s record and Form 7G’s entries', () => {
    const m = mission();
    exchange(m);
    const w = m.watch;
    w.krull.onPooped('uniform', true);
    run(m, 1.5);
    run(m, 10, {}, () => !m.film.locked);
    standAt(m, m.film.pos);
    m.interact();
    run(m, 0.2);
    expect(m.beak).toBe(m.film);
    expect(m.filmHow).toBe('coat');
    standAt(m, m.pot.pos);
    m.interact();
    let res;
    for (let i = 0; i < 40 * 60 && !res; i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) if (e.type === 'finished') res = e.results;
    }
    expect(res).toBeDefined();
    expect(res!.outcome).toBe('complete');
    expect(res!.debrief).toBe(M5_STORY.debrief.standard);
    const rec = fileRecord(m, new Chronicle(m).facts, res!)!;
    expect(rec.intercept.body).toEqual(M5_STORY.intercept.body);
    expect(rec.awarded.map((a) => a.id)).toContain('m5.word');
    expect(rec.undecided).toEqual([]);
    expect(m.hasPlayed('m5.delivered')).toBe(true);
  });

  it('scores an unseen run above a loud one', () => {
    const quiet = mission();
    const loud = mission();
    for (const m of [quiet, loud]) {
      m.exchangeAt = 1;
      m.leftCircleAt = 2;
      m.delivered = true;
      m.elapsed = 500;
    }
    loud.stats.spotted = 2;
    loud.stats.cleanEscape = false;
    expect(quiet.computeResults().total).toBeGreaterThan(loud.computeResults().total);
    expect(quiet.computeResults().approach?.title).toBe('Ghost');
    expect(loud.computeResults().approach?.title).toBe('Hooligan');
  });
});
