/**
 * (the lead, O-43; owner, 14 Dec 2026: "Please have a Russian folk band in the park band stand") The garrison's folk
 * ensemble on the bandstand in Royal Avenue Gardens (src/render/period/band.ts, placed by the street's plan,
 * src/render/population.ts; src/gull/game/folkBand.ts; the tune in src/gull/app/sound/score.ts): five of the ranks with
 * their instruments, the same on both presets and after everyone else among the street's standing people, on the
 * bandstand's floor and inside its rail; they play on whatever a gull does, in free flight and File 1 only; and the
 * tune is the game's own, in its key, faster each time round.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { barSoundings, cueSeconds } from '../../src/gull/app/sound/music/arrange';
import { CUES } from '../../src/gull/app/sound/music/cues';
import { FOLK, beatSecondsAt, folkPlace } from '../../src/gull/app/sound/score';
import { FOLK_BAND, folkBandIn } from '../../src/gull/game/folkBand';
import { FreeFlight } from '../../src/gull/game/free';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { createMission } from '../../src/gull/game/operations';
import { ACTS, kindOf, LOOK, NATURES } from '../../src/gull/game/townsfolk';
import { v3 } from '../../src/gull/game/world';
import { BANDSTAND } from '../../src/render/landmarks67/bandstand';
import { BAND, BAND_GROUP, BAND_PROPS, BANDSMEN, bandsmanAt } from '../../src/render/period/band';
import { CHECKPOINT_PEOPLE } from '../../src/gull/game/checkpoints';
import { DO, inAreas, missionGround } from '../../src/render/period/crowd';
import { crowdPropsGeometry } from '../../src/render/period/crowdProps';
import { LOOKOUT_GROUP } from '../../src/render/period/lookouts';
import { addTownsfolk, street } from './moverPlans';
import { realTown } from './realtown';
import { drawnFootInput, realTownData } from '../fabric/realData';
import { BATTERY_CREW } from '../../src/gull/game/battery';
import { YARD_HANDS } from '../../src/render/period/yardHands';
import { GOODS_HANDS } from '../../src/render/layout67/goodsPlan'; // (goods) Kingswear's goods yard's men, after them all
import { ADDITION_FOLK } from '../../src/gull/game/additions67';
import { COLLEGE_GUARD } from '../../src/render/period/collegeGuard';
import { marketFolk } from '../../src/gull/game/market';

function band(detail: 'high' | 'low') {
  const w = realTown();
  const s = street(detail);
  s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(realTownData())(e, n)));
  const plan = s.peoplePlan();
  return { w, plan, men: plan.standing.map((x, i) => ({ ...x, i })).filter((x) => x.group >= BAND_GROUP && x.group < BAND_GROUP + BANDSMEN.length) };
}

describe('the garrison’s folk ensemble on the bandstand', () => {
  const { w, plan, men } = band('high');

  it('is five of the ranks with their instruments, after everyone else, the same on both presets', () => {
    expect(men.length).toBe(5);
    expect(BANDSMEN.length).toBe(5);
    // (O-59) Only the permit checks' people come after them (src/gull/game/checkpoints.ts).
    // (O-54) and after them the missile batteries' crews (src/gull/game/battery.ts).
    const n = plan.standing.length - CHECKPOINT_PEOPLE - BATTERY_CREW.length - marketFolk().length - COLLEGE_GUARD.length - ADDITION_FOLK.length - YARD_HANDS.length - GOODS_HANDS.length; // (enrich: the additions’ people after them all) (market) (ramparts: the College's guard last of all)
    expect(men.map((m) => m.i)).toEqual([n - 5, n - 4, n - 3, n - 2, n - 1]);
    // The lookouts are next before them, as they were last before.
    expect(plan.standing.slice(n - 7, n - 5).map((x) => x.group)).toEqual([LOOKOUT_GROUP, LOOKOUT_GROUP + 1]);
    expect(band('low').men).toEqual(men);
    for (const [k, m] of men.entries()) {
      const x = BANDSMEN[k]!;
      const at = bandsmanAt(x);
      expect([m.e, m.n]).toEqual([at.e, at.n]);
      expect(m.look, x.id).toBe(LOOK.garrison);
      expect(m.prop, x.id).toBe(x.prop);
      expect(BAND_PROPS, x.id).toContain(x.prop);
      expect(m.child, x.id).toBe(false);
      // Both hands on the instrument, or the tambourine in one.
      expect(m.act, x.id).toBe(x.prop === 'tambourine' ? DO.hold : DO.fish);
      expect(m.act, x.id).toBe(x.act);
    }
    expect(new Set(men.map((m) => m.prop))).toEqual(new Set(BAND_PROPS));
    expect(men.filter((m) => m.prop === 'balalaika').length).toBe(2);
  });

  it('stands on the bandstand’s floor, inside its rail, facing the steps, with room between them', () => {
    expect([FOLK_BAND.e, FOLK_BAND.n]).toEqual(BANDSTAND.at);
    expect(BAND.at).toEqual(BANDSTAND.at);
    // The floor: the boards on the plinth, whose top the bake holds at the head of the steps (south-west).
    const head = { e: BAND.at[0] - 2.51, n: BAND.at[1] - 2.51 };
    let top = -Infinity;
    for (let de = -0.5; de <= 0.5; de += 0.25) for (let dn = -0.5; dn <= 0.5; dn += 0.25) {
      const t = w.cellTop(head.e + de, head.n + dn);
      if (t < BAND.floor + 0.3) top = Math.max(top, t);
    }
    console.log(`the plinth's top at the head of the steps, as baked: ${top.toFixed(2)}; the floor ${BAND.floor}`);
    expect(Math.abs(top - (BAND.floor - 0.04))).toBeLessThan(0.1);
    // The rail's posts stand 3.0 m from the middle: its sides are 2.77 m out.
    const rail = (BANDSTAND.radius - 0.25) * Math.cos(Math.PI / 8);
    for (const [k, m] of men.entries()) {
      const x = BANDSMEN[k]!;
      expect(m.h, x.id).toBe(BAND.floor);
      expect(Math.hypot(m.e - BAND.at[0], m.n - BAND.at[1]), x.id).toBeLessThan(rail - 0.9);
      // The roof is over his head: the bandstand is solid from its floor up, and it is the roof a gull meets.
      expect(w.footAt(m.e, m.n), x.id).toBeGreaterThan(BAND.floor + 2.5);
      // Facing the steps, within a few degrees.
      const off = Math.abs(((m.facing - BAND.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      expect(off, x.id).toBeLessThan(0.25);
      for (const [j, o] of men.entries()) if (j !== k) expect(Math.hypot(m.e - o.e, m.n - o.n), `${x.id} and ${BANDSMEN[j]!.id}`).toBeGreaterThan(1);
    }
  });

  it('holds instruments that are where a player’s hands are, stand on the floor and keep inside the rail', () => {
    const rail = (BANDSTAND.radius - 0.25) * Math.cos(Math.PI / 8);
    for (const low of [false, true]) {
      for (const [k, x] of BANDSMEN.entries()) {
        const m = men[k]!;
        const geo = crowdPropsGeometry([{ id: x.prop, e: m.e, n: m.n, y: m.h, yaw: m.facing, scale: m.scale, group: m.group }], low)!;
        expect(geo, x.id).toBeDefined();
        const pos = geo.getAttribute('position') as THREE.BufferAttribute;
        expect(pos.count, x.id).toBeGreaterThan(30);
        let lowest = Infinity;
        let highest = -Infinity;
        let out = 0;
        let ahead = -Infinity;
        let behind = Infinity;
        for (let i = 0; i < pos.count; i++) {
          const e = pos.getX(i);
          const n = -pos.getZ(i);
          const y = pos.getY(i) - m.h;
          lowest = Math.min(lowest, y);
          highest = Math.max(highest, y);
          out = Math.max(out, Math.hypot(e - BAND.at[0], n - BAND.at[1]));
          const fwd = (e - m.e) * Math.sin(m.facing) + (n - m.n) * Math.cos(m.facing);
          ahead = Math.max(ahead, fwd);
          behind = Math.min(behind, fwd);
        }
        if (!low) console.log(`${x.id}: ${lowest.toFixed(2)} to ${highest.toFixed(2)} m over the floor, ${behind.toFixed(2)} to ${ahead.toFixed(2)} m before him, ${out.toFixed(2)} m from the middle at most`);
        expect(out, x.id).toBeLessThan(rail - 0.15);
        // No taller than its player's cap, and under the bandstand's roof.
        expect(highest, x.id).toBeLessThan(1.95);
        // Before the player, not through him (the bayan's straps go back over the shoulders).
        expect(ahead, x.id).toBeGreaterThan(0.25);
        expect(behind, x.id).toBeGreaterThan(-0.1);
        // The contrabass stands on its spike; the rest are in the hands.
        if (x.prop === 'contrabass') expect(Math.abs(lowest), x.id).toBeLessThan(0.02);
        else expect(lowest, x.id).toBeGreaterThan(0.7);
      }
    }
  });

  it('plays on whatever a gull does: on the roof over them nobody answers it', () => {
    expect(kindOf({ look: LOOK.garrison, child: false, act: ACTS.fish, prop: 'balalaika' })).toBe('band');
    expect(kindOf({ look: LOOK.garrison, child: false, act: ACTS.hold, prop: 'tambourine' })).toBe('band');
    expect(NATURES.band!.map(([a]) => a)).toEqual(['ignore']);
    const world = realTown();
    const folk = addTownsfolk(world);
    const five = folk.folk.filter((f) => f.group >= BAND_GROUP && f.group < BAND_GROUP + BANDSMEN.length);
    expect(five.length).toBe(5);
    for (const f of five) expect([f.kind, f.nature, f.second]).toEqual(['band', 'ignore', 'ignore']);
    const roof = { e: BAND.at[0], n: BAND.at[1], h: world.footAt(BAND.at[0], BAND.at[1]) };
    const seen = new Set<string>();
    let t = 0;
    for (let i = 0; i < 60 * 30; i++) {
      t += 1 / 60;
      folk.step(1 / 60, { t, waterLevel: world.waterLevel, gull: { pos: roof, onFoot: true, afloat: false }, emit: (ev) => seen.add(ev.type) });
      for (const f of five) expect(f.phase).toBe('calm');
    }
    for (const [k, f] of five.entries()) {
      const at = bandsmanAt(BANDSMEN[k]!);
      expect(Math.hypot(f.mover.pose.e - at.e, f.mover.pose.n - at.n)).toBeLessThan(0.01);
      expect(f.mover.active).toBe(true);
    }
  });

  it('plays in free flight and File 1 only: every other file’s ground clears the bandstand, and nothing else', () => {
    expect(FOLK_BAND.files).toEqual(['free', 'm1']);
    expect(folkBandIn('free') && folkBandIn('m1')).toBe(true);
    for (const id of ['m2', 'm3', 'm4', 'm5', 'm6', 'm7']) expect(folkBandIn(id), id).toBe(false);
    expect(missionGround('free')).toEqual([]);
    const world = realTown();
    const folk = addTownsfolk(world);
    const five = folk.folk.filter((f) => f.group >= BAND_GROUP && f.group < BAND_GROUP + BANDSMEN.length);
    for (const id of ['m1', 'm3', 'm4'] as const) {
      const m = createMission(id, realTown(), 1);
      const ground = missionGround(id, m);
      for (const x of BANDSMEN) {
        const at = bandsmanAt(x);
        expect(inAreas(ground, at.e, at.n, 1), `${id} ${x.id}`).toBe(id !== 'm1');
      }
      folk.reset(ground, undefined, world.waterLevel);
      for (const f of five) expect(f.mover.active, id).toBe(id === 'm1');
      // The circle is inside the bandstand's own plinth: no road or path comes within it.
      const circle = ground.filter((a) => a.e === BAND.at[0] && a.n === BAND.at[1]);
      expect(circle.length, id).toBe(id === 'm1' ? 0 : 1);
      for (const a of circle) expect(a.r).toBeLessThanOrEqual(BANDSTAND.radius + 0.5);
    }
  });

  it('has Mother remark on it once, the first time the gull is in earshot', () => {
    const world = realTown();
    // With the street's people about, as in the game (a mission steps its movers' remarks only when it has movers).
    addTownsfolk(world);
    const m = new FreeFlight(world).init();
    m.start();
    // On the lawn before the steps, 20 m off.
    const e = BAND.at[0] - 14;
    const n = BAND.at[1] - 14;
    m.gull.spawn(v3(e, n, world.footAt(e, n) + 0.2), 0);
    let saidAt = -1;
    for (let i = 0; i < 60 * 90 && saidAt < 0; i++) {
      m.step(1 / 60, NO_CONTROLS);
      if (m.hasSaid('folk_band')) saidAt = i / 60;
    }
    console.log(`Mother's remark ${saidAt.toFixed(1)} s after the gull is put down in earshot`);
    expect(saidAt).toBeGreaterThanOrEqual(0);
    expect(FOLK_BAND.heardM).toBeLessThan(BAND.earshot);
  });
});

describe('the folk tune', () => {
  // (the lead, O-78) The tune is now a cue of the written score (agent maestro: music/cues.ts), asked for a bar at a time.
  const cue = CUES.folk!;
  const t = { bars: cue.bars, seconds: cueSeconds(cue) };
  const last = FOLK.rounds.length * FOLK.tune;
  const bar = (b: number) => barSoundings(cue, b);
  /** D, the tune's home (a pitch class). */
  const D = 2;
  const pc = (midi: number) => (((midi - D) % 12) + 12) % 12;

  it('is eight bars four times round, faster each time, then a last chord and three bars of breath', () => {
    expect(t.bars).toBe(last + 4);
    for (let r = 1; r < FOLK.rounds.length; r++) {
      expect(FOLK.rounds[r]!).toBeGreaterThan(FOLK.rounds[r - 1]!);
      expect(beatSecondsAt('folk', r * FOLK.tune)).toBeLessThan(beatSecondsAt('folk', r * FOLK.tune - 1));
    }
    for (let b = 0; b < last; b++) expect(beatSecondsAt('folk', b)).toBeCloseTo(60 / FOLK.rounds[Math.floor(b / FOLK.tune)]!, 9);
    // The last chord and the rests are at the first tempo again; and the parade's march keeps one tempo.
    for (let b = last; b < t.bars; b++) expect(beatSecondsAt('folk', b)).toBeCloseTo(60 / FOLK.rounds[0]!, 9);
    expect(beatSecondsAt('m2', 0)).toBe(beatSecondsAt('m2', 5));
    expect(bar(last).length).toBeGreaterThan(10);
    for (let b = last + 1; b < t.bars; b++) expect(bar(b)).toEqual([]);
    let secs = 0;
    for (let b = 0; b < t.bars; b++) secs += 4 * beatSecondsAt('folk', b);
    console.log(`a performance lasts ${secs.toFixed(1)} s`);
    expect(secs).toBeGreaterThan(60);
    expect(secs).toBeLessThan(100);
    expect(t.seconds).toBeCloseTo(secs, 6);
    // The place in the performance by the clock: the first bar at the start, the right bar a round later, and round again.
    expect(folkPlace(0)).toEqual({ bar: 0, wait: 0 });
    const round1 = 8 * 4 * (60 / FOLK.rounds[0]!);
    expect(folkPlace(round1 - 0.001).bar).toBe(8);
    expect(folkPlace(round1 - 0.001).wait).toBeCloseTo(0.001, 6);
    expect(folkPlace(secs + 0.25).bar).toBe(1);
    expect(folkPlace(secs - 0.01)).toEqual({ bar: 0, wait: expect.closeTo(0.01, 6) });
  });

  it('is the game’s own tune in D harmonic minor, on the band’s instruments, and comes home', () => {
    const scale = [0, 2, 3, 5, 7, 8, 11];
    const insts = new Set<string>();
    for (let b = 0; b <= last; b++) {
      for (const n of bar(b)) {
        insts.add(n.inst);
        if (n.inst !== 'tamb') expect(scale, `bar ${b} ${n.inst} ${n.midi}`).toContain(pc(n.midi));
      }
    }
    expect([...insts].sort()).toEqual(['bala', 'balabass', 'bayan', 'tamb']);
    // The tune itself (the first time round: one balalaika, to the left of the strummed chords).
    const lead = cue.parts.find((p) => p.role === 'lead')!;
    const tune = (b: number) => bar(b).filter((n) => n.inst === 'bala' && n.pan === lead.pan).sort((x, y) => x.t - y.t);
    const pitches = (b: number) => tune(b).map((n) => n.midi);
    expect(pc(pitches(7).at(-1)!)).toBe(0);
    expect(pc(pitches(3).at(-1)!)).toBe(7);
    for (let b = 0; b < FOLK.tune; b++) {
      // Every bar moves but the last, which is the home note held (a tremolo, as it is on the instrument).
      if (b < FOLK.tune - 1) expect(new Set(pitches(b)).size, `bar ${b}`).toBeGreaterThanOrEqual(3);
      else expect(new Set(pitches(b).map(pc)), `bar ${b}`).toEqual(new Set([0]));
      const p = pitches(b);
      for (let i = 1; i < p.length; i++) expect(Math.abs(p[i]! - p[i - 1]!), `bar ${b}`).toBeLessThanOrEqual(7);
    }
    // The second time round a second balalaika is a third under it; the tambourine is busier from the third.
    const balas = (b: number) => bar(b).filter((n) => n.inst === 'bala').length;
    expect(balas(8)).toBeGreaterThan(balas(0));
    const jingles = (b: number) => bar(b).filter((n) => n.inst === 'tamb').length;
    expect(jingles(16)).toBeGreaterThan(jingles(8));
    expect(jingles(24)).toBeGreaterThan(jingles(16));
    // The same every time it is asked; another tune the next time round and the next, and the first again after that.
    expect(bar(5)).toEqual(bar(5));
    const written = (b: number) => bar(b).map((n) => `${n.inst} ${n.midi}`);
    expect(written(5)).not.toEqual(written(5 + t.bars));
    expect(written(5)).not.toEqual(written(5 + 2 * t.bars));
    expect(written(5)).toEqual(written(5 + 3 * t.bars));
  });
});
