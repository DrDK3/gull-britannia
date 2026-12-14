/**
 * The narrator (src/gull/game/narrator.ts): every moment in story/reactive.ts either fires in a simulated run or is
 * listed as not yet detectable with its reason; the gap, quiet and once-only rules hold; and a run with the narrator
 * plays exactly as a run without it.
 *
 * The scenarios below set the scene by hand (a gull put on a barrel, a hit counted) because what is tested is the
 * narrator's reading of the mission, not the flying. The flying is tested by the pilot runs at the end.
 */
import { describe, expect, it } from 'vitest';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { Mission2, paradeE } from '../../src/gull/game/m2';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { M4_WATER, Mission4 } from '../../src/gull/game/m4';
import { FLOOR } from '../../src/gull/game/m4boat';
import { M5_WATER, Mission5 } from '../../src/gull/game/m5';
import { M6_WATER, Mission6 } from '../../src/gull/game/m6';
import type { Mission } from '../../src/gull/game/mission';
import { AFTER_URGENT, GAP, NOT_YET, Narrator, coverage, emptyMemory, type NarratorMemory } from '../../src/gull/game/narrator';
import { REACTIVE } from '../../src/gull/game/story';
import { v3, type V3 } from '../../src/gull/game/world';
import { compromisedByAlarm, flightHooks, teaRoute, unseenRoute, type Flight } from './m1pilot';
import { flightHooks as m3Hooks, inCompany, underTheWall } from './m3pilot';
import { m1World } from './m1world';
import { realTown } from './realtown';

const DT = 1 / 60;

interface Stage {
  file?: 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';
  /** Use the real, baked town (for places the stand-in does not have, such as Kingswear). */
  real?: boolean;
  memory?: Partial<NarratorMemory>;
  /** Moments to treat as already played this run (so that a slower one is not held back by the gap). */
  mute?: string[];
  /** Done once, after the opening lines have been heard. */
  stage?: (m: Mission, n: Narrator) => void;
  /** Done before every step after that. */
  each?: (m: Mission, i: number) => void;
  controls?: Partial<GullControls>;
  seconds?: number;
  /**
   * File 1: the flying lessons are over, and Mother's orders for the cove heard, before the scene. For a scene that
   * puts the gull at the cove, where a player arrives with them long said (the lessons end 100 m out: Mission1).
   */
  briefed?: boolean;
}

/** Run a mission with a narrator: eight quiet seconds for the opening lines, the scene, then up to `seconds` more. */
function run(o: Stage): Narrator {
  const world = o.file === 'm3' ? realTown(M3_WATER) : o.file === 'm4' ? realTown(M4_WATER) : o.file === 'm5' ? realTown(M5_WATER) : o.file === 'm6' ? realTown(M6_WATER) : o.real ? realTown() : m1World();
  const m: Mission = o.file === 'm6' ? new Mission6(world).init() : o.file === 'm5' ? new Mission5(world).init() : o.file === 'm4' ? new Mission4(world).init() : o.file === 'm3' ? new Mission3(world).init() : o.file === 'm2' ? new Mission2(world).init() : new Mission1(world).init();
  const n = new Narrator(m, { ...emptyMemory(), ...o.memory, heard: [...(o.memory?.heard ?? [])] }).attach();
  for (const id of ['idle_nest', ...(o.mute ?? [])]) n.markPlayed(id);
  m.start();
  if (o.briefed) (m as Mission1).skipTutorial();
  // File 3 opens with four lines of Mother's (the start, then the tower at 16 s): let them be heard first.
  for (let i = 0; i < (o.briefed ? 45 : o.file === 'm3' || o.file === 'm4' || o.file === 'm5' || o.file === 'm6' ? 40 : 8) * 60; i++) {
    m.step(DT, NO_CONTROLS);
    m.takeEvents();
  }
  o.stage?.(m, n);
  for (let i = 0; i < (o.seconds ?? 30) * 60; i++) {
    o.each?.(m, i);
    m.step(DT, { ...NO_CONTROLS, ...o.controls });
    m.takeEvents();
  }
  return n;
}

/** Put the gull somewhere, on its feet. */
function stand(m: Mission, at: V3): void {
  m.gull.spawn(at, 0);
  m.gull.perch = undefined;
}
/** Hold the gull in the air at a place, moving as given. */
function fly(m: Mission, at: V3, vel = v3()): void {
  const g = m.gull;
  g.pos = { ...at };
  g.vel = { ...vel };
  const s = Math.hypot(vel.e, vel.n, vel.h);
  g.airSpeed = s;
  if (s > 0) g.flyDir = v3(vel.e / s, vel.n / s, vel.h / s);
  g.mode = Mode.Air;
}
const food = (kind: 'chip' | 'crust' | 'fishhead' | 'pasty' | 'bun', how: 'eaten' | 'stashed' = 'eaten') => ({ kind, name: kind, points: 1, bonus: 0, bonusName: '', how, pantry: 0 });
const m1 = (m: Mission) => m as Mission1;
const m2 = (m: Mission) => m as Mission2;

/** For each live moment: how to make it happen. */
const SCENES: Record<string, Stage> = {
  idle_nest: { stage: (_m, n) => n.forget('idle_nest') },
  tumble_first: { stage: (m) => m.onTumbled(0) },
  // What the flight model reports (gull.ts), as it would report it: set in the step, before the narrator reads it.
  hop_first: { stage: (m) => m.watchers.unshift({ step: () => m.elapsed < 8.1 && (m.gull.events.hop = true) }) },
  stall: { each: (m) => fly(m, v3(-250, 200, 40), v3(0, 2, 0)), seconds: 25 },
  kite: {
    mute: ['stall'],
    stage: (m) =>
      m.watchers.unshift({
        step: () => {
          if (m.elapsed > 15) return;
          fly(m, v3(-250, 200, 30));
          m.gull.kiting = true;
        },
      }),
  },
  tumble_third: { memory: { heard: ['tumble_first'] }, stage: (m) => [0, 1, 2].forEach(() => m.onTumbled(0)) },
  high: { each: (m) => fly(m, v3(-250, 200, 90), v3(0, 8, 0)) },
  fast_dive: { briefed: true, each: (m, i) => (i < 30 ? fly(m, v3(-314, 50, 20), v3(0, 0, -30)) : undefined), seconds: 25 },
  paddling: { each: (m) => ((m.gull.mode = Mode.Water), (m.gull.pos = v3(-250, 200, m.world.waterLevel + 0.1))), seconds: 40 },
  splashdown: { each: (m, i) => (i < 30 ? fly(m, v3(-250, 200, m.world.waterLevel + 3)) : i === 30 ? ((m.gull.mode = Mode.Water), (m.gull.vel = v3())) : undefined) },
  kingswear: { real: true, each: (m) => fly(m, v3(150, 200, 60), v3(0, 8, 0)) },
  out_far: { stage: (m) => (m.onOutOfBounds(), m.onOutOfBounds()) },
  chip_third: { stage: (m) => m.stats.food.push(food('chip'), food('chip'), food('chip')) },
  crust: { stage: (m) => m.stats.food.push(food('crust')) },
  fishhead: { stage: (m) => m.stats.food.push(food('fishhead')) },
  // File 3: a lugworm off the Boat Float's mud, taken and eaten as a player does it.
  mud_worm: {
    file: 'm3',
    stage: (m) => {
      const w = m.items.find((x) => x.kind === 'worm')!;
      m.gull.spawn(v3(w.pos.e, w.pos.n + 0.5, w.pos.h + 0.3), Math.PI);
      m.interact();
      m.eat();
    },
  },
  // File 3: Borovsky has netted the gull and let it go; it stands near him on the quay afterwards.
  borovsky_after: {
    file: 'm3',
    stage: (m) => {
      const b = m.guards.find((x) => x.id === 'borovsky_net')!;
      const r = (m as Mission3).netMan.reachPoint();
      stand(m, v3(r.e, r.n, m.world.groundAt(r.e, r.n) + 0.3));
      void b;
    },
    // (middles) Within 60 m of the Dorothy May Mother first says that Osipov is standing by her: the moment waits for her.
    seconds: 20,
  },
  pantry_first: { stage: (m) => m.stats.food.push(food('chip', 'stashed')) },
  pantry_third: { memory: { heard: ['pantry_first'], counts: { stashes: 2 } }, stage: (m) => m.stats.food.push(food('chip', 'stashed')) },
  pasty_unseen: { stage: (m) => m.stats.food.push(food('pasty')) },
  bun_second: {
    file: 'm2', mute: ['among_friends'],
    each: (m, i) => {
      const buns = m.items.filter((x) => x.kind === 'bun');
      m.beak = i < 10 ? buns[0] : i < 20 ? undefined : i < 30 ? buns[1] : undefined;
    },
  },
  eat_paper_second: {
    memory: { counts: { paperBites: 1 } },
    stage: (m) => {
      m.beak = m1(m).dispatch;
      m.eat();
      m.beak = undefined;
    },
  },
  set_down_twice: { each: (m, i) => (m.stats.itemsSetDown = i < 30 ? 1 : 2) },
  early_drop: {
    stage: (m) => {
      const p = m.perches.find((x) => x.id === 'dorothy:wheelhouse')!;
      m.gull.spawn(p.pos, 0);
      m.gull.perch = p;
    },
    each: (m) => (m.gull.perch = m.perches.find((x) => x.id === 'dorothy:wheelhouse')),
  },
  stare: { each: (m) => stand(m, v3(m1(m).sentry.pos.e + 4, m1(m).sentry.pos.n + 4, m1(m).sentry.pos.h)), controls: { scout: true }, seconds: 3 },
  among_friends: { stage: (m) => stand(m, m1(m).gutterPerch.pos), seconds: 20 },
  loiter: { stage: (m) => stand(m, m1(m).lampPerch.pos), seconds: 40 },
  // A moment over the table, then away to the nest before the sentry looks up (a stalled gull drops onto his table).
  hover: { briefed: true, each: (m, i) => (i < 6 ? fly(m, v3(m1(m).dispatch.pos.e, m1(m).dispatch.pos.n, m1(m).dispatch.pos.h + 4.5), v3(2, 0, 0)) : i === 6 ? stand(m, m.perches.find((p) => p.id === 'nest')!.pos) : undefined), seconds: 25 },
  cordon: { each: (m) => stand(m, v3(m1(m).dispatch.pos.e - 3, m1(m).dispatch.pos.n + 3, m1(m).dispatch.home.pos.h - 0.79)), seconds: 3 },
  gave_up: { stage: (m) => m1(m).sentry.enter(GuardState.Search), seconds: 30 },
  tea_twice: { each: (m, i) => (m.stats.hitsByTarget['tea:borovsky'] = i < 10 ? 1 : 2) },
  adjutant_hit: { file: 'm2', mute: ['among_friends'], stage: (m) => (m.stats.hitsByTarget['voronova'] = 1) },
  long_drop: { stage: (m) => ((m.stats.longestFall = 27), (m.stats.hitsByTarget['borovsky'] = 1)) },
  marshal_wing: {
    file: 'm2', mute: ['among_friends'],
    stage: (m) => {
      // A drop from one of the Wing, coming in low from the parade side under the edge of the canopy.
      const gen = m2(m).general.pos;
      m.spawnPoop(v3(gen.e - 2.6, gen.n, gen.h + 2), v3(12, 0, 0), true);
    },
  },
  courier_near: { stage: (m) => stand(m, v3(m1(m).watch.courier.pos.e + 3, m1(m).watch.courier.pos.n + 3, m1(m).watch.courier.pos.h)), seconds: 5 },
  pascoe_near: { stage: (m) => stand(m, v3(m1(m).watch.baker.pos.e + 2, m1(m).watch.baker.pos.n + 3, m1(m).watch.baker.pos.h)), seconds: 20 },
  mug: { mute: ['cordon'], stage: (m) => stand(m, v3(m1(m).mug.pos.e + 0.4, m1(m).mug.pos.n, m1(m).mug.pos.h)), seconds: 5 },
  wing_miss_twice: { file: 'm2', mute: ['among_friends'], each: (m, i) => (i === 600 || i === 720 ? m.sayLine('m2.miss') : undefined), seconds: 45 },
  wing_twice: { file: 'm2', mute: ['among_friends'], each: (m, i) => (i === 0 || i === 60 ? m.banner('FORMATION BROKEN', 'good') : undefined) },
  signal_no_wing: { file: 'm2', mute: ['among_friends'], stage: (m) => m.signal() },
  canopy: {
    file: 'm2', mute: ['among_friends'],
    each: (m) => {
      const p = m.perches.find((x) => x.id === 'canopy')!;
      if (m.gull.perch !== p) m.gull.spawn(p.pos, 0);
      m.gull.perch = p;
    },
    seconds: 20,
  },
  ghost_delivery: { stage: (m) => m.setObjective('deliver', 'active'), each: (m, i) => (i === 5 ? m.completeObjective('deliver') : undefined), seconds: 2 },
  loud_delivery: {
    stage: (m) => {
      m.setObjective('deliver', 'active');
      m.stats.spotted = 1;
    },
    each: (m, i) => {
      if (i === 5) {
        m1(m).sentry.state = GuardState.Alert;
        m.completeObjective('deliver');
      }
    },
    seconds: 2,
  },
  slow_file: { seconds: 310 },
  // File 4: the gull's feet on S-197's deck plates, beside a man stowing stores.
  plates: {
    file: 'm4',
    stage: (m) => {
      const r = m.guards.find((x) => x.id === 'rating1')!;
      (m as Mission4).steel(v3(r.pos.e + 2, r.pos.n, FLOOR), 6);
    },
    seconds: 20,
  },
  // File 5: a pasty in the beak, a dozen metres from the dog on the ferry's deck (out of her nose). Mother's first
  // sight of the dog is two lines now (who Comrade Coco was), so the narrator waits longer for a quiet radio, and by
  // then the ferry's own gulls are company: that moment is set aside here, as in File 2's scenes.
  dog_food: {
    file: 'm5',
    mute: ['among_friends'],
    stage: (m) => {
      const m5 = m as Mission5;
      const d = m5.watch.dog.pos;
      stand(m, v3(d.e - 11 * Math.sin(m5.watch.krull.bodyYaw), d.n - 11 * Math.cos(m5.watch.krull.bodyYaw), d.h + 0.32));
      m5.pasty.hold();
      m5.beak = m5.pasty;
    },
    seconds: 22,
  },
  // File 6: high over the river after dark, against the sky.
  night_high: {
    file: 'm6',
    mute: ['high'],
    each: (m) => fly(m, v3(-150, 300, m.world.waterLevel + 55), v3(0, 8, 0)),
    seconds: 14,
  },
  // File 6: back on the nest, settled, before the ring.
  last_look: {
    file: 'm6',
    stage: (m) => {
      const nest = m.perches.find((p) => p.id === 'nest')!;
      stand(m, v3(nest.pos.e, nest.pos.n, nest.pos.h + 0.32));
      m.gull.perch = nest;
    },
    seconds: 12,
  },
};

describe('the narrator', () => {
  it('can play every moment in reactive.ts, or says why not yet', () => {
    const live = coverage().filter((c) => c.live).map((c) => c.id);
    expect(live.length + Object.keys(NOT_YET).length).toBe(REACTIVE.length);
    for (const id of Object.keys(NOT_YET)) expect(REACTIVE.some((r) => r.id === id), id).toBe(true);
    const missing: string[] = [];
    for (const id of live) {
      const scene = SCENES[id];
      if (!scene) {
        missing.push(`${id}: no scene`);
        continue;
      }
      const n = run(scene);
      if (!n.said.some((s) => s.id === id)) missing.push(`${id}: said ${n.said.map((s) => s.id).join(', ') || 'nothing'}`);
    }
    expect(missing).toEqual([]);
  }, 60_000);

  it('keeps its gap: a second moment in the same breath is let go, not stacked', () => {
    const n = run({
      stage: (m) => m.stats.food.push(food('crust'), food('fishhead')),
      seconds: 60,
    });
    expect(n.said.map((s) => s.id)).toEqual(['crust']);
  });

  it('keeps GAP seconds between its own lines, however much happens', () => {
    const n = run({
      each: (m, i) => {
        if (i % 120 === 0) m.stats.food.push(food(i % 240 === 0 ? 'crust' : 'fishhead'));
        if (i % 600 === 0) m.stats.food.push(food('chip', 'stashed'));
      },
      seconds: 150,
      memory: { counts: { stashes: 0 } },
    });
    expect(n.said.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < n.said.length; i++) expect(n.said[i]!.t - n.said[i - 1]!.t).toBeGreaterThanOrEqual(GAP);
  });

  it('waits after an urgent line', () => {
    let at = 0;
    const n = run({
      stage: (m) => {
        at = m.elapsed;
        m.sayLine('m1.tea');
        m.stats.food.push(food('crust'));
      },
    });
    expect(n.said[0]?.id).toBe('crust');
    expect(n.said[0]!.t - at).toBeGreaterThanOrEqual(AFTER_URGENT);
  });

  it('plays a once-a-campaign moment once, across operations, and a variant not used last time', () => {
    const memory = emptyMemory();
    const a = run({ memory, stage: (m) => m.onTumbled(0) });
    expect(a.said.map((s) => s.id)).toContain('tumble_first');
    // The memory goes on to the next operation.
    const b = run({ memory: a.memory, stage: (m) => m.onTumbled(0) });
    expect(b.said.map((s) => s.id)).not.toContain('tumble_first');
    const v1 = run({ stage: (m) => m.stats.food.push(food('crust')) });
    const v2 = run({ memory: v1.memory, stage: (m) => m.stats.food.push(food('crust')) });
    expect(v2.said[0]!.line.text).not.toBe(v1.said[0]!.line.text);
  });

  it('plays a once-a-file moment once in a run', () => {
    const n = run({ each: (m, i) => (i % 1800 === 0 ? m.stats.food.push(food('crust')) : undefined), seconds: 120 });
    expect(n.said.filter((s) => s.id === 'crust')).toHaveLength(1);
  });

  it('speaks as flavour (or as the story marks it), with the speaker’s radio label', () => {
    const n = run({ file: 'm2', each: (m, i) => (i === 0 || i === 60 ? m.banner('FORMATION BROKEN', 'good') : undefined) });
    const s = n.said.find((x) => x.id === 'wing_twice')!;
    expect(s.line.priority).toBe('flavour');
    expect(['nelson', 'padre']).toContain(s.line.speaker);
  });
});

describe('a run with the narrator plays as a run without it', () => {
  const fly = (route: (w: ReturnType<typeof m1World>) => Flight, narrate: boolean) => {
    let n: Narrator | undefined;
    flightHooks.onBegin = narrate ? (m) => (n = new Narrator(m).attach()) : undefined;
    try {
      const f = route(m1World());
      return { f, n };
    } finally {
      flightHooks.onBegin = undefined;
    }
  };
  const outcome = ({ f }: { f: Flight }) => ({
    results: { ...f.p.results!, stats: f.p.results!.stats },
    gull: f.m.gull.pos,
    t: f.p.t,
    sentry: f.m.sentry.pos,
  });

  for (const [name, route] of [
    ['the unseen route', unseenRoute],
    ['the tea route', teaRoute],
    ['Compromised by the alarm', compromisedByAlarm],
  ] as const) {
    it(name, () => {
      const quiet = fly(route, false);
      const told = fly(route, true);
      expect(outcome(told)).toEqual(outcome(quiet));
      // And it was not silent, except where the alarm never let it get a word in.
      if (route !== compromisedByAlarm) expect(told.n!.said.length, told.n!.said.map((s) => s.id).join()).toBeGreaterThan(0);
    });
  }

  for (const [name, route] of [
    ['File 3 under the wall', underTheWall],
    ['File 3 in company', inCompany],
  ] as const) {
    it(name, () => {
      const go = (narrate: boolean) => {
        let n: Narrator | undefined;
        m3Hooks.onBegin = narrate ? (m) => (n = new Narrator(m).attach()) : undefined;
        try {
          const f = route();
          return { f, n };
        } finally {
          m3Hooks.onBegin = undefined;
        }
      };
      const quiet = go(false);
      const told = go(true);
      expect(told.f.p.results).toEqual(quiet.f.p.results);
      expect(told.f.m.gull.pos).toEqual(quiet.f.m.gull.pos);
      expect(told.f.p.t).toEqual(quiet.f.p.t);
    });
  }

  it('Mission 2: the Wing called, a run along the parade, the same either way', () => {
    const go = (narrate: boolean) => {
      const m = new Mission2(m1World(), 11).init();
      const n = narrate ? new Narrator(m).attach() : undefined;
      m.start();
      for (let i = 0; i < 90 * 60; i++) {
        const g = m.gull;
        if (i === 60) g.spawn(m.roostPerch.pos, 0);
        if (i === 120) m.signal();
        const c = { ...NO_CONTROLS, flap: i > 180 && i < 400, forward: i > 180 };
        if (i > 180) g.look(Math.atan2(paradeE(300) - g.pos.e, 300 - g.pos.n) - g.yaw, 0);
        m.step(DT, c, i % 90 === 0);
        m.takeEvents();
      }
      return { m, n };
    };
    const a = go(false);
    const b = go(true);
    expect(b.m.computeResults()).toEqual(a.m.computeResults());
    expect(b.m.gull.pos).toEqual(a.m.gull.pos);
  });
});
