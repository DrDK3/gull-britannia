/**
 * Round "helicopters" (owner, 14 Dec 2026): the Air Regiment's helicopters on the river (src/gull/game/helicopters.ts,
 * helicoptersPlay.ts, src/gull/view/heliModels.ts). The schedule is the seed's; every visit, by every machine to every
 * station from either end of the river, is clear of everything on the real town by a stated margin; a visit comes,
 * stands and goes as a helicopter does; a gull among the blades is struck (one rung, never the end of a file), one
 * under the rotor is blown down and out and keeps what it carries, one that goes round is not touched, and nothing
 * touches a gull on its feet or afloat; no jets come while a helicopter is about; the machines are drawn at their sizes.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ALERT_TOP, AlertLevel } from '../../src/gull/game/alert';
import { MAST_CEILING_ODN } from '../../src/gull/game/fleet67';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { DECEL, GULL_PAD, HELI_BANK, HELI_POLICY, HELI_STATIONS, HELI_TYPES, HOVER_CLEAR, Helicopters, WASH_PAD, hoverH, type HeliEvent, type HeliTypeId, type StationId } from '../../src/gull/game/helicopters';
import { CUE_M } from '../../src/gull/game/helicoptersPlay';
import type { Item } from '../../src/gull/game/items';
import { ItemState } from '../../src/gull/game/items';
import { JET_POLICY, Jets } from '../../src/gull/game/jets';
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
import { hasBeat } from '../../src/gull/game/story';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { HELI_PARTS, HELI_YELLOW, heliFar, heliGeometry, heliModel, heliSkin, rotorFar, rotorGeometry, tailRotorGeometry } from '../../src/gull/view/heliModels';
import { MARK_RED, MARK_WHITE } from '../../src/gull/view/skin';
import { decodeGridPlanes } from '../../src/sim/geo/pack';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';

const TYPES = Object.keys(HELI_TYPES) as HeliTypeId[];
const STATIONS = Object.keys(HELI_STATIONS) as StationId[];

/** A driver on its own, stepped for `seconds` with the mission's say-so, and what it said. */
function runDriver(file: string, seed: number, seconds: number, allowed = true): { helis: Helicopters; events: HeliEvent[] } {
  const helis = new Helicopters();
  helis.reset(file, seed);
  helis.allowed = allowed;
  const events: HeliEvent[] = [];
  let t = 0;
  for (let i = 0; i < seconds * 60; i++) {
    t += DT;
    Object.assign(helis.mover.prev, helis.mover.pose);
    helis.step(DT, { t, waterLevel: 2, emit: (ev: MoverEvent) => ev.type === 'heli' && events.push(ev) });
  }
  return { helis, events };
}

/** One visit flown from its beginning to its end by a driver on its own: `each` is called after every step. */
function fly(type: HeliTypeId, station: StationId, down: boolean, each: (h: Helicopters, t: number) => void, dwell = 6): HeliEvent[] {
  const helis = new Helicopters();
  helis.reset('free', 5);
  const events: HeliEvent[] = [];
  let t = 0;
  const ctx: MoverContext = { t, waterLevel: 2, emit: (ev: MoverEvent) => ev.type === 'heli' && events.push(ev) };
  helis.begin(ctx, { type, station, down, dwell });
  for (let i = 0; i < 400 * 60 && helis.flight; i++) {
    t += DT;
    Object.assign(helis.mover.prev, helis.mover.pose);
    helis.step(DT, { ...ctx, t });
    if (helis.flight) each(helis, t);
  }
  expect(helis.flight, `${type} to ${station} ended`).toBeUndefined();
  return events;
}

/** The terrain beyond the grids (SailSim's elevation, as the game draws it): m ODN. */
const terrain = (() => {
  const geo = fileURLToPath(new URL('../../public/geo/', import.meta.url));
  const m = JSON.parse(readFileSync(geo + 'manifest.json', 'utf8')) as { elevation: { file: string; nx: number; ny: number; cell: number; e0: number; n0: number; scale: number } };
  const el = m.elevation;
  let b = new Uint8Array(readFileSync(geo + el.file));
  if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(gunzipSync(b));
  const v = new Int16Array(decodeGridPlanes(b, el.nx, el.ny));
  return (e: number, n: number) => {
    const i = Math.max(0, Math.min(el.nx - 1, Math.floor((e - el.e0) / el.cell)));
    const j = Math.max(0, Math.min(el.ny - 1, Math.floor((n - el.n0) / el.cell)));
    return v[j * el.nx + i]! * el.scale;
  };
})();

describe('the Air Regiment’s helicopters: the machines of June 1967', () => {
  it('are the transport, the heavy and the Navy’s small one, at their own sizes', () => {
    expect(TYPES).toEqual(['mi4', 'mi6', 'ka15']);
    // The figures of docs/1967/helicopters.md: the body's length, the rotor's diameter, the blades.
    expect([HELI_TYPES.mi4.length, HELI_TYPES.mi4.rotor, HELI_TYPES.mi4.blades, HELI_TYPES.mi4.rotors]).toEqual([16.8, 21, 4, 1]);
    expect([HELI_TYPES.mi6.length, HELI_TYPES.mi6.rotor, HELI_TYPES.mi6.blades, HELI_TYPES.mi6.rotors]).toEqual([33.18, 35, 5, 1]);
    expect([HELI_TYPES.ka15.length, HELI_TYPES.ka15.rotor, HELI_TYPES.ka15.blades, HELI_TYPES.ka15.rotors]).toEqual([6.26, 9.96, 3, 2]);
    for (const t of Object.values(HELI_TYPES)) {
      // The pose's point is inside the body, the wheels under it and the blades over it; the body is its length.
      expect(t.belly + t.rotorUp).toBeGreaterThan(t.height * 0.85);
      expect(t.belly + t.rotorUp).toBeLessThanOrEqual(t.height + 0.6);
      expect(t.nose + t.tail).toBeGreaterThanOrEqual(t.length - 0.2);
      // A blade tip at 170 to 230 m/s, as a helicopter's is.
      const tip = Math.PI * t.rotor * t.revs;
      expect(tip).toBeGreaterThan(165);
      expect(tip).toBeLessThan(230);
      // Flown here slower than each can go (185, 300 and 150 km/h).
      expect(t.cruise * 3.6).toBeLessThan({ mi4: 185, mi6: 300, ka15: 150 }[t.id]);
    }
  });

  it('are drawn at those sizes: nose, tail, wheels and width where the game has them, and the blades clear of everything under them', () => {
    for (const id of TYPES) {
      const t = HELI_TYPES[id];
      const g = heliGeometry(id, '27');
      const pos = g.getAttribute('position');
      let [z0, z1, y0, xm] = [Infinity, -Infinity, Infinity, 0];
      const R = t.rotor / 2;
      const lowestHub = Math.min(...HELI_PARTS[id].mains.map((h) => h.y));
      let underBlades = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
        y0 = Math.min(y0, y);
        // The body's width, apart from wings, wheels on their legs (which splay out at the main wheels' station) and the tailplane.
        if (y > -t.belly + 0.9 && y < 0.3 && Math.abs(z) < t.nose * 0.6 && (z < 0.2 || z > 1.4)) xm = Math.max(xm, Math.abs(x));
        // Whatever is under the blades' sweep, the mast apart.
        if (Math.hypot(x, z) < R && Math.hypot(x, z - HELI_PARTS[id].mains[0]!.z) > 0.4) underBlades = Math.max(underBlades, y);
      }
      expect(z0, `${id} nose`).toBeCloseTo(-t.nose, 0);
      expect(z1, `${id} tail`).toBeGreaterThan(t.tail - 0.9);
      expect(z1, `${id} tail`).toBeLessThan(t.tail + 0.5);
      expect(y0, `${id} wheels`).toBeGreaterThan(-t.belly - 0.05);
      expect(y0, `${id} wheels`).toBeLessThan(-t.belly + 0.12);
      if (id !== 'mi6') expect(xm, `${id} width`).toBeLessThan(t.halfWidth + 0.12);
      expect(underBlades, `${id}: ${underBlades.toFixed(2)} under blades at ${lowestHub.toFixed(2)}`).toBeLessThan(lowestHub - 0.2);
      // The whole machine near to (body, glass, rotors) within its 14,000 triangles, and the plain one a tenth of it.
      const { chord, cone, mains, tail: tr } = HELI_PARTS[id];
      const count = (q: THREE.BufferGeometry) => q.getAttribute('position').count / 3;
      const glass = heliModel(id, '27').glass;
      const near = count(g) + count(glass) + mains.length * count(rotorGeometry(R, t.blades, chord, cone)) + (tr ? count(tailRotorGeometry(tr.r, tr.blades, tr.chord)) : 0);
      expect(count(glass), `${id} glass`).toBeGreaterThan(200);
      expect(near, `${id} triangles`).toBeLessThan(14_000);
      expect(count(heliFar(id)) + mains.length * count(rotorFar(R, t.blades, chord, cone)), `${id} far`).toBeLessThan(1000);
      // The plain one is the same size, so nothing jumps where the two change over.
      const box = (q: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(q.getAttribute('position') as THREE.BufferAttribute);
      const [nb, fb] = [box(g), box(heliFar(id))];
      expect(Math.abs(nb.min.z - fb.min.z), `${id} far nose`).toBeLessThan(0.3);
      expect(Math.abs(nb.max.z - fb.max.z), `${id} far tail`).toBeLessThan(0.7);
      expect(Math.abs(nb.min.y - fb.min.y), `${id} far wheels`).toBeLessThan(0.05);
      // The rotor is its diameter across, and rides up at its tips no further than what strikes a gull reaches.
      const rp = rotorGeometry(R, t.blades, chord, cone).getAttribute('position');
      let far = 0;
      for (let i = 0; i < rp.count; i++) {
        far = Math.max(far, Math.hypot(rp.getX(i), rp.getZ(i)));
        const out = Math.hypot(rp.getX(i), rp.getZ(i));
        expect(rp.getY(i)).toBeLessThan(t.slab);
        // Under the hub's plane only the rods that tilt the blades, close in to the mast.
        if (out > chord * 1.5) expect(rp.getY(i)).toBeGreaterThan(-0.2);
      }
      expect(far).toBeGreaterThan(R - 0.05);
      expect(far).toBeLessThan(R + 0.2);
      // A tail rotor for the two that have one, and it is clear of the main rotor's sweep or below it.
      expect(!!HELI_PARTS[id].tail).toBe(t.rotors === 1);
      if (tr) expect(tr.z - tr.r > R || tr.y + tr.r < t.rotorUp - t.slab).toBe(true);
    }
  });

  // The owner, 23 December 2026: "the star beneath it appears to be floating". It was a flat star under a round belly.
  it('wear their stars and numbers on their skin: no marking stands off it, and none is inside it', () => {
    for (const id of TYPES) {
      const g = heliGeometry(id, '27');
      const pos = g.getAttribute('position');
      const col = g.getAttribute('color');
      const is = (i: number, c: readonly number[]) => Math.abs(col.getX(i) - c[0]!) + Math.abs(col.getY(i) - c[1]!) + Math.abs(col.getZ(i) - c[2]!) < 1e-3;
      const marks: number[] = [];
      const area = { red: { belly: 0, port: 0, starboard: 0 }, white: 0, yellow: { port: 0, starboard: 0 } };
      const [a, b, c, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < pos.count; i += 3) {
        const [red, white, yellow] = [is(i, MARK_RED), is(i, MARK_WHITE), is(i, HELI_YELLOW)];
        if (!red && !white && !yellow) continue;
        marks.push(i, i + 1, i + 2);
        a.fromBufferAttribute(pos, i);
        b.fromBufferAttribute(pos, i + 1).sub(a);
        c.fromBufferAttribute(pos, i + 2).sub(a);
        n.crossVectors(b, c);
        const m = n.length() / 2;
        const mid = a.x + (b.x + c.x) / 3;
        if (white) area.white += m;
        else if (yellow) area.yellow[mid > 0 ? 'starboard' : 'port'] += m;
        else if (Math.abs(n.y) > Math.abs(n.x)) area.red.belly += m;
        else area.red[mid > 0 ? 'starboard' : 'port'] += m;
      }
      // The skin as it was before anything was painted on it: how far each corner of a marking is from it, either way.
      const bare = heliSkin(id).getAttribute('position');
      const tris: { t: THREE.Triangle; box: THREE.Box3 }[] = [];
      for (let i = 0; i < bare.count; i += 3) {
        const t = new THREE.Triangle().setFromAttributeAndIndices(bare, i, i + 1, i + 2);
        tris.push({ t, box: new THREE.Box3().setFromPoints([t.a, t.b, t.c]).expandByScalar(0.05) });
      }
      const [p, q] = [new THREE.Vector3(), new THREE.Vector3()];
      let worst = 0;
      let where = '';
      for (const i of marks) {
        p.fromBufferAttribute(pos, i);
        let off = Infinity;
        for (const s of tris) if (s.box.containsPoint(p)) off = Math.min(off, s.t.closestPointToPoint(p, q).distanceTo(p));
        if (off > worst) {
          worst = off;
          where = `${id}: a marking's corner at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}) is ${off.toFixed(3)} m off the skin`;
        }
      }
      expect(marks.length, id).toBeGreaterThan(100);
      // The rule is 2 cm off and none inside; paint is the skin, so it is the same surface to a millimetre.
      expect(worst, where).toBeLessThan(0.001);
      // A star on each side, one under the belly of the two big ones, white about them, a number on each side.
      expect(area.red.port).toBeGreaterThan(0.02);
      expect(area.red.starboard).toBeCloseTo(area.red.port, 3);
      if (id !== 'ka15') expect(area.red.belly).toBeGreaterThan(0.25);
      expect(area.white).toBeGreaterThan(0.02);
      expect(area.yellow.port).toBeGreaterThan(0.01);
      expect(area.yellow.starboard).toBeGreaterThan(0.01);
    }
  });
});

describe('the Air Regiment’s helicopters: the schedule', () => {
  it('the same seed gives the same visits; another seed, others', () => {
    const say = (seed: number) => JSON.stringify(runDriver('free', seed, 1500).helis.flights.map((f) => [f.type.id, f.number, f.station, f.down, f.dwell.toFixed(2)]));
    expect(say(11)).toBe(say(11));
    expect(say(11)).not.toBe(say(12));
    expect(runDriver('free', 11, 1500).helis.flights.length).toBeGreaterThanOrEqual(3);
  });

  it('begins no visit while the mission does not allow it (a file’s lessons, the Ready gate, the review)', () => {
    expect(runDriver('free', 3, 900, false).helis.flights).toHaveLength(0);
  });

  it('visits Files 1, 3 and 4 once at most and free flight often; not File 2, 5 or 6; and never stands over a file’s own ground', () => {
    for (const id of ['m2', 'm5', 'm6', 'm7']) {
      expect(HELI_POLICY[id]).toBeUndefined();
      expect(runDriver(id, 4, 900).helis.flights).toHaveLength(0);
    }
    // Wherever the jets fly, and nowhere else.
    expect(Object.keys(HELI_POLICY).sort()).toEqual(Object.keys(JET_POLICY).sort());
    for (const id of ['m1', 'm3', 'm4']) {
      for (let seed = 1; seed <= 12; seed++) {
        const r = runDriver(id, seed, 1500);
        expect(r.helis.flights.length, `${id} seed ${seed}`).toBe(1);
        const f = r.helis.flights[0]!;
        if (id === 'm3') expect(f.station).toBe('kingswear');
        if (id === 'm4') expect(f.station).not.toBe('sandquay');
        // Not in a file's first two and a half minutes of play.
        expect(r.events.find((e) => e.what === 'arrive')).toBeDefined();
      }
      expect(HELI_POLICY[id]!.first[0]).toBeGreaterThanOrEqual(150);
    }
    const kinds = new Set<string>();
    const stations = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      for (const f of runDriver('free', seed, 700).helis.flights) {
        kinds.add(f.type.id);
        stations.add(f.station);
      }
    }
    expect([...kinds].sort()).toEqual(['ka15', 'mi4', 'mi6']);
    expect([...stations].sort()).toEqual([...STATIONS].sort());
  });
});

describe('the Air Regiment’s helicopters: a visit', () => {
  it('comes along the river, slows, stands over its station for its stay with its nose coming round, and goes on', () => {
    for (const type of TYPES) {
      for (const down of [true, false]) {
        const t = HELI_TYPES[type];
        const S = HELI_STATIONS.embankment;
        let stood = 0;
        let worstOff = 0;
        let mostBank = 0;
        let mostPitch = 0;
        let mostV = 0;
        let hardest = 0;
        let yawSwing = 0;
        let lastV = t.cruise;
        let first: number | undefined;
        let headingAtStand: number | undefined;
        const events = fly(type, 'embankment', down, (h) => {
          const f = h.flight!;
          const p = h.mover.pose;
          if (first === undefined) first = Math.hypot(p.e - S.e, p.n - S.n);
          if (f.phase === 'hover') {
            stood += DT;
            worstOff = Math.max(worstOff, Math.hypot(p.e - S.e, p.n - S.n));
            headingAtStand ??= p.heading;
            yawSwing = Math.max(yawSwing, Math.abs(Math.atan2(Math.sin(p.heading - headingAtStand), Math.cos(p.heading - headingAtStand))));
            // Its wheels HOVER_CLEAR over the ceiling every masthead is kept under (it rises and falls a hand).
            expect(p.h - t.belly).toBeGreaterThan(MAST_CEILING_ODN + HOVER_CLEAR - 0.4);
            expect(Math.abs(p.h - hoverH(t))).toBeLessThan(0.4);
          }
          mostBank = Math.max(mostBank, Math.abs(p.roll));
          mostPitch = Math.max(mostPitch, Math.abs(p.pitch));
          mostV = Math.max(mostV, f.v);
          // On the way in (the last half a metre a second is lost as it stops).
          if (f.phase === 'in') hardest = Math.max(hardest, (lastV - f.v) / DT);
          lastV = f.v;
        }, 30);
        // It begins well away (a mile, by the river) and is told of from 900 m.
        expect(first!, `${type} begins`).toBeGreaterThan(1200);
        expect(events.map((e) => e.what)).toEqual(['arrive', 'hover', 'leave', 'gone']);
        expect(stood).toBeGreaterThan(29.9);
        expect(stood).toBeLessThan(30.1);
        expect(worstOff, `${type} ${down}: ${worstOff.toFixed(2)} m off its station`).toBeLessThan(1.5);
        expect(yawSwing * (180 / Math.PI)).toBeGreaterThan(40);
        expect(mostBank).toBeLessThanOrEqual(HELI_BANK + 0.04);
        expect(mostPitch * (180 / Math.PI)).toBeLessThan(16);
        expect(mostV).toBeLessThanOrEqual(t.cruise + 1e-6);
        expect(hardest, `${type}: slows at ${hardest.toFixed(2)} m/s²`).toBeLessThan(DECEL * 1.6);
      }
    }
  });
});

describe('the Air Regiment’s helicopters: every visit on the real town', () => {
  const w = realTown();
  // The play area is more than one box (src/gull/game/playArea.ts): the Range, and the cruiser in it, are inside.
  const inside = (e: number, n: number) => w.inPlay(e, n);

  it('stands over open water at every station: the whole of its rotor and its downwash, for the largest machine', () => {
    const R = HELI_TYPES.mi6.rotor / 2 + WASH_PAD + 6;
    for (const id of STATIONS) {
      const S = HELI_STATIONS[id];
      for (let de = -R; de <= R; de += 2) {
        for (let dn = -R; dn <= R; dn += 2) {
          if (Math.hypot(de, dn) > R) continue;
          expect(w.surfaceAt(S.e + de, S.n + dn).water, `${id} at (${S.e + de}, ${S.n + dn})`).toBe(true);
        }
      }
      // And nothing of the scenery's solids under it (a lying vessel, a channel mark).
      expect(w.sceneryNear(S.e, S.n, R).length, `${id}: scenery under it`).toBe(0);
    }
  });

  it('keeps every machine 10 m clear of everything the grids and the scenery hold, its wheels 10 m over the mast ceiling, and 25 m over the hills beyond', () => {
    let worstGrid = Infinity;
    let worstScenery = Infinity;
    let worstHills = Infinity;
    let worstMast = Infinity;
    let where = '';
    let visits = 0;
    for (const type of TYPES) {
      const t = HELI_TYPES[type];
      const R = t.rotor / 2 + GULL_PAD;
      for (const station of STATIONS) {
        for (const down of [true, false]) {
          visits++;
          let k = 0;
          fly(type, station, down, (h) => {
            // Every sixth step (a tenth of a second: 4 m at the cruise).
            if (k++ % 6) return;
            const p = h.mover.pose;
            const wheels = p.h - t.belly;
            worstMast = Math.min(worstMast, wheels - MAST_CEILING_ODN);
            // Across the rotor's sweep, and along the body to its tail.
            for (let a = 0; a < 12; a++) {
              for (const r of [0, R / 2, R, t.tail]) {
                if (r === 0 && a > 0) continue;
                const pe = p.e + Math.sin((a / 12) * Math.PI * 2) * r;
                const pn = p.n + Math.cos((a / 12) * Math.PI * 2) * r;
                if (inside(pe, pn)) {
                  const c = wheels - w.cellTop(pe, pn);
                  if (c < worstGrid) {
                    worstGrid = c;
                    where = `${type} to ${station}: grid at (${pe.toFixed(0)}, ${pn.toFixed(0)}), wheels at ${wheels.toFixed(1)}`;
                  }
                  for (const s of w.sceneryNear(pe, pn, 3)) worstScenery = Math.min(worstScenery, wheels - s.h1);
                } else worstHills = Math.min(worstHills, wheels - terrain(pe, pn));
              }
            }
          });
        }
      }
    }
    expect(visits).toBe(24);
    expect(worstGrid, where).toBeGreaterThan(10);
    expect(worstScenery).toBeGreaterThan(10);
    expect(worstMast, `${worstMast.toFixed(2)} m over the mast ceiling`).toBeGreaterThan(HOVER_CLEAR - 0.4);
    expect(worstHills).toBeGreaterThan(25);
  });
});

// ------------------------------------------------------------------ in play, on the real town

interface Play {
  m: FreeFlight;
  p: Pilot;
  helis: Helicopters;
  jets?: Jets;
  events: HeliEvent[];
}

/** Free flight on the real town with the helicopters (and the jets, if asked), and nobody else about. */
function play(seed = 3, withJets = false): Play {
  const w: World = realTown();
  const helis = new Helicopters();
  w.movers.add(helis);
  helis.reset('free', seed);
  let jets: Jets | undefined;
  if (withJets) {
    jets = new Jets();
    w.movers.add(jets);
    jets.reset('free', seed);
  }
  const m = new FreeFlight(w, undefined, seed).init();
  m.start();
  const events: HeliEvent[] = [];
  const on = m.helis.onEvent.bind(m.helis);
  m.helis.onEvent = (ev) => {
    events.push(ev);
    on(ev);
  };
  return { m, p: new Pilot(m), helis, jets, events };
}

/** A machine standing over its station now, for `dwell` seconds (its approach left out). */
function standing(x: Play, type: HeliTypeId, station: StationId = 'embankment', dwell = 60): void {
  const f = x.helis.begin({ t: 0, emit: () => undefined }, { type, station, down: true, dwell });
  f.s = f.plan.sHover - 3;
  f.v = 2;
  x.p.hold(6, {}, () => f.phase === 'hover');
  expect(f.phase).toBe('hover');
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

function give(m: FreeFlight, at: V3): Item {
  const it = m.addItem('crust', v3(at.e, at.n, at.h), 0, 'test');
  (m as unknown as { grab(i: Item): void }).grab(it);
  expect(m.beak).toBe(it);
  return it;
}

describe('the Air Regiment’s helicopters, in play on the real town', () => {
  for (const type of TYPES) {
    it(`a gull that flies into the blades of the ${HELI_TYPES[type].name} is struck: tumbled, its crust gone, its breath gone, one rung, and the machine goes home`, () => {
      const x = play(4);
      standing(x, type);
      const t = HELI_TYPES[type];
      const q = x.helis.mover.pose;
      // From 45 m south of the rotor's axis, at the height the blades turn at, straight for it.
      flying(x, v3(q.e, q.n - 45, q.h + t.rotorUp), 0);
      const crust = give(x.m, x.m.gull.pos);
      const before = x.m.alert.level;
      let tumbled = false;
      for (let i = 0; i < 12 * 60 && !tumbled; i++) {
        const g = x.m.gull;
        x.p.fly(Math.atan2(q.e - g.pos.e, q.n - g.pos.n), 0);
        x.p.step();
        if (x.m.gull.mode === Mode.Tumble) tumbled = true;
      }
      expect(tumbled, JSON.stringify(x.events.map((e) => e.what))).toBe(true);
      expect(x.m.helis.stats.strikes).toBe(1);
      expect(x.m.beak).toBeUndefined();
      expect(crust.state).not.toBe(ItemState.Held);
      expect(x.m.gull.breath).toBeLessThan(0.2);
      expect(x.m.stats.knocked).toBe(0); // not a cap
      expect(x.m.alert.peak).toBe(before + 1);
      expect(x.m.alert.log.filter((r) => r.kind === 'strike')).toHaveLength(1);
      expect(x.m.completed).toBe(false);
      expect(x.m.outcome).toBe('complete');
      // Thrown away from the rotor: it was struck at the blades' edge, not carried through them.
      expect(x.events.filter((e) => e.what === 'strike')).toHaveLength(1);
      // The machine leaves at once, climbing, and is not struck twice; the review has it.
      const f = x.helis.flight!;
      expect(f.struck).toBe(true);
      expect(f.phase).toBe('out');
      const h0 = x.helis.mover.pose.h;
      x.p.hold(8);
      expect(x.helis.mover.pose.h).toBeGreaterThan(h0 + 15);
      expect(x.m.helis.stats.strikes).toBe(1);
      expect(x.m.helis.remarks()[0]).toMatch(/helicopter/);
      expect(x.m.helis.cue()).toBeUndefined();
    });
  }

  it('a gull that flies under the rotor is blown down and out, keeps what it carries, and is no incident', () => {
    for (const type of ['mi4', 'mi6'] as const) {
      const x = play(4);
      standing(x, type);
      const t = HELI_TYPES[type];
      const q = x.helis.mover.pose;
      // Twelve metres under the blades, from 45 m south, straight under the axis.
      const h0 = q.h + t.rotorUp - 12;
      flying(x, v3(q.e + 2, q.n - 45, h0), 0);
      const crust = give(x.m, x.m.gull.pos);
      let lowest = Infinity;
      let inColumn = 0;
      for (let i = 0; i < 14 * 60; i++) {
        x.p.fly(0, 0);
        x.p.step();
        const g = x.m.gull;
        lowest = Math.min(lowest, g.pos.h);
        if (Math.hypot(g.pos.e - q.e, g.pos.n - q.n) < t.rotor / 2 + WASH_PAD) inColumn++;
        // Never into the water.
        expect(g.pos.h).toBeGreaterThan(x.m.world.waterLevel + 1.2);
      }
      expect(x.m.helis.stats.blown, type).toBeGreaterThanOrEqual(1);
      expect(x.m.helis.stats.strikes).toBe(0);
      expect(lowest, `${type}: blown down to ${lowest.toFixed(1)} from ${h0.toFixed(1)}`).toBeLessThan(h0 - 2.5);
      // It is through and out the other side within a few seconds, not held there.
      expect(inColumn / 60).toBeLessThan(6);
      expect(Math.hypot(x.m.gull.pos.e - q.e, x.m.gull.pos.n - q.n)).toBeGreaterThan(t.rotor / 2 + WASH_PAD);
      expect(x.m.beak).toBe(crust);
      expect(x.m.gull.mode).not.toBe(Mode.Tumble);
      expect(x.m.alert.log).toHaveLength(0);
    }
  });

  it('a gull that goes round it is not touched, and neither is one that passes over it', () => {
    const x = play(4);
    standing(x, 'mi6');
    const t = HELI_TYPES.mi6;
    const q = x.helis.mover.pose;
    const clear = t.rotor / 2 + WASH_PAD + 4;
    for (const [de, h] of [[clear, q.h - 8], [-clear, q.h + t.rotorUp], [0, q.h + t.rotorUp + t.slab + 4]] as const) {
      flying(x, v3(q.e + de, q.n - 50, h), 0);
      for (let i = 0; i < 9 * 60; i++) {
        x.p.fly(0, 0);
        x.p.step();
      }
      expect(x.m.gull.pos.n).toBeGreaterThan(q.n + 20);
    }
    expect(x.events.filter((e) => e.what === 'strike' || e.what === 'wash')).toHaveLength(0);
    expect(x.m.helis.stats).toMatchObject({ strikes: 0, blown: 0 });
  });

  it('says so on the watch plate to a flying gull near it, and not to one on its feet or far off', () => {
    const x = play(4);
    expect(x.m.helis.cue()).toBeUndefined();
    standing(x, 'mi4');
    const q = x.helis.mover.pose;
    flying(x, v3(q.e, q.n - (CUE_M - 10), q.h - 10), 0);
    expect(x.m.helis.cue()?.text).toMatch(/Helicopter/);
    // No key's letter in it, and short enough for the plate.
    expect(x.m.helis.cue()!.text.length).toBeLessThan(64);
    flying(x, v3(q.e, q.n - (CUE_M + 30), q.h - 10), 0);
    expect(x.m.helis.cue()).toBeUndefined();
    flying(x, v3(q.e, q.n - 30, q.h - 10), 0);
    x.m.gull.setMode(Mode.Water);
    expect(x.m.helis.cue()).toBeUndefined();
  });

  it('is told of by Mother once when it arrives, and each station has its line', () => {
    for (const id of ['heli.warn', 'heli.wash', 'heli.strike', 'heli.strike_again', ...STATIONS.map((s) => `heli.at_${s}`)]) expect(hasBeat(id), id).toBe(true);
    const x = play(6);
    x.helis.nextAt = x.helis.clock;
    x.p.step();
    const f = x.helis.flight!;
    expect(f).toBeDefined();
    // Brought to 950 m from its station: it arrives, and the mission counts the visit.
    f.s = f.plan.sHover - 950;
    x.p.hold(6);
    expect(x.events.map((e) => e.what)).toContain('arrive');
    expect(x.m.helis.stats.visits).toBe(1);
  });
});

describe('the Air Regiment’s helicopters: what a strike and the downwash cost', () => {
  const strike = (at: V3): HeliEvent => ({ type: 'heli', what: 'strike', at, mover: 'heli-0', dir: v3(1, 0, 0) });
  const wash = (at: V3): HeliEvent => ({ type: 'heli', what: 'wash', at, mover: 'heli-0', away: v3(1, 0, 0), close: 1, blow: 1 });

  it('never touches a gull on its feet, perched or afloat (its feathers ruffled once a visit)', () => {
    const x = play(2);
    const g = x.m.gull;
    for (const mode of [Mode.Ground, Mode.Water]) {
      g.setMode(mode);
      const crust = x.m.beak ?? give(x.m, g.pos);
      x.m.helis.onEvent(strike(g.pos));
      for (let i = 0; i < 5; i++) x.m.helis.onEvent(wash(g.pos));
      expect(g.mode).toBe(mode);
      expect(x.m.beak).toBe(crust);
    }
    expect(x.m.helis.stats.strikes).toBe(0);
    expect(x.m.helis.stats.blown).toBe(0);
    expect(x.m.helis.stats.ruffled).toBe(1);
    expect(x.m.alert.level).toBe(AlertLevel.Calm);
    expect(x.m.helis.remarks()).toEqual([]);
  });

  it('a strike is one rung; at the top rung it is paperwork, and never ends the file', () => {
    const x = play(2);
    const g = x.m.gull;
    g.setMode(Mode.Air);
    x.m.helis.onEvent(strike(g.pos));
    expect(x.m.alert.level).toBe(AlertLevel.Suspicious);
    x.p.hold(1);
    x.m.alert.heat = 85;
    x.m.raiseAlert('script', 0.01);
    x.p.hold(6);
    g.setMode(Mode.Air);
    x.m.helis.onEvent(strike(g.pos));
    expect(x.m.alert.heat).toBeLessThan(ALERT_TOP);
    expect(x.m.alert.toppedOut).toBe(false);
    expect(x.m.completed).toBe(false);
    expect(x.m.outcome).toBe('complete');
  });
});

describe('the Air Regiment’s helicopters and its jets', () => {
  it('no low pass begins while a helicopter is about, and no helicopter comes while the jets are about or about to be', () => {
    const x = play(9, true);
    const jets = x.jets!;
    // Neither is due yet: both may begin.
    x.p.step();
    expect(jets.allowed).toBe(true);
    // The jets are a few seconds off: no helicopter sets out now.
    jets.nextAt = jets.clock + 10;
    x.helis.nextAt = x.helis.clock;
    x.p.hold(2);
    expect(x.helis.flight).toBeUndefined();
    // The jets come and go; then the helicopter may.
    x.p.hold(120, {}, () => jets.flights.length === 1 && !jets.flight);
    expect(jets.flights).toHaveLength(1);
    expect(jets.flight).toBeUndefined();
    jets.nextAt = jets.clock + 30;
    x.p.hold(3, {}, () => !!x.helis.flight);
    expect(x.helis.flight).toBeDefined();
    // While it is about the jets' clock stands, though their pass was due in half a minute.
    const clock = jets.clock;
    x.p.hold(60);
    expect(x.helis.flight).toBeDefined();
    expect(jets.allowed).toBe(false);
    expect(jets.clock).toBeCloseTo(clock, 1);
    expect(jets.flight).toBeUndefined();
    // Gone: the jets' clock runs again.
    const f = x.helis.flight!;
    f.phase = 'out';
    f.s = f.plan.sEnd - 5;
    x.p.hold(3, {}, () => !x.helis.flight);
    expect(x.helis.flight).toBeUndefined();
    x.p.hold(2);
    expect(jets.allowed).toBe(true);
    expect(jets.clock).toBeGreaterThan(clock + 1);
  });
});
