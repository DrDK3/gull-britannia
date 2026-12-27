/**
 * The river's vessels are manned (the owner, December 2026: "The steam ferries need crew"; src/gull/game/crew.ts): the
 * paddle steamer, the car ferries, the passenger ferry and the river boats have the people who work them and those they
 * carry, on the deck as it is drawn, clear of what is drawn on it and of each other, wherever a round or a crossing has
 * got to; the same however often it is asked; and in nobody's way, the gull's least of all.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FERRIES_1967 } from '../../src/render/afloat/ferries1967';
import { gilbertPlaces } from '../../src/render/afloat/gilbert1967';
import { rdsSeats } from '../../src/render/afloat/riverboats1967';
import { DeckLoad, type DeckLayout } from '../../src/render/deckLoad';
import { ABOARD_MAX, type AboardFrame } from '../../src/render/population';
import { launchPlaces, vesselModels } from '../../src/render/traffic';
import { CREW_SEEN_M, DITTISHAM, GILBERT, TOTNES, crewPose, crews, dukeRound, gateOpen, poseOf, riverNow, steamerNow, type CrewMember, type CrewPose, type CrewVessel, type VesselNow } from '../../src/gull/game/crew';
import { STEAMER_POLICY, SteamerRun } from '../../src/gull/game/steamer';
import { CrewView } from '../../src/gull/view/crewView';
import { buildM5Prop } from '../../src/gull/view/m5props';
import { FILE_START, addRiverTraffic } from './moverPlans';

const by = (name: RegExp): CrewVessel => crews().find((v) => name.test(v.mover))!;
const now = (o: Partial<VesselNow> = {}): VesselNow => ({ t: 100, calm: false, evening: false, log: 0, total: 0, astern: false, cruiser: undefined, berthed: false, since: 100, left: Infinity, end: -1, tugSide: 1, set: 0, ...o });

/** A vessel's drawn triangles, by half-metre columns: what is under a point and what is about it. */
class Drawn {
  private readonly cells = new Map<number, number[]>();
  private readonly v: number[] = [];
  constructor(o: THREE.Object3D) {
    o.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    o.traverse((x) => {
      const m = x as THREE.Mesh;
      if (!m.isMesh || /wake|lights|lettering|lashings|deck-/.test(m.name) || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return;
      for (let q: THREE.Object3D | null = m; q; q = q.parent) if (!q.visible || q.name === 'wake' || /^ramp|^gate|chain|barrier/.test(q.name.replace('no7:', ''))) return;
      if ((m.material as THREE.Material).transparent) return;
      const pos = m.geometry.getAttribute('position');
      const ix = m.geometry.index;
      const n = ix ? ix.count : pos.count;
      for (let i = (m.userData.skip as number | undefined) ?? 0; i + 2 < n; i += 3) {
        const t = this.v.length / 9;
        const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
        for (let k = 0; k < 3; k++) {
          p.fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
          this.v.push(p.x, p.y, p.z);
          lo[0] = Math.min(lo[0]!, p.x); hi[0] = Math.max(hi[0]!, p.x); lo[1] = Math.min(lo[1]!, p.z); hi[1] = Math.max(hi[1]!, p.z);
        }
        for (let a = Math.floor(lo[0]! * 2); a <= Math.floor(hi[0]! * 2); a++) for (let b = Math.floor(lo[1]! * 2); b <= Math.floor(hi[1]! * 2); b++) {
          const key = (a + 500) * 1000 + b + 500;
          const list = this.cells.get(key);
          if (list) list.push(t); else this.cells.set(key, [t]);
        }
      }
    });
  }
  /** The heights at which a plumb line through (x, z) meets something drawn. */
  heights(x: number, z: number): number[] {
    const out: number[] = [];
    const { v } = this;
    for (const t of this.cells.get((Math.floor(x * 2) + 500) * 1000 + Math.floor(z * 2) + 500) ?? []) {
      const o = t * 9;
      const [ax, ay, az, bx, bys, bz, cx, cy, cz] = v.slice(o, o + 9) as [number, number, number, number, number, number, number, number, number];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      const w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (u < 0 || w < 0 || u + w > 1) continue;
      out.push(u * ay + w * bys + (1 - u - w) * cy);
    }
    return out;
  }
}
const model = (id: string, kind: string, length: number, beam: number) => vesselModels({ id, kind, label: '', length, beam } as Parameters<typeof vesselModels>[0], FERRIES_1967);
const models = {
  duke: () => buildM5Prop({ kind: 'paddle_steamer', data: { name: 'X', turning: true } } as never) as THREE.Object3D,
  higher: () => model('Dartmouth Higher Ferry#0', 'floating-bridge', 42, 12).body,
  float: () => model('Dartmouth Lower Ferry#0', 'tug-float', 25, 10).body,
  tug: () => model('Dartmouth Lower Ferry#0', 'tug-float', 25, 10).tug!,
  gilbert: () => model('Dartmouth Pedestrian Ferry#0', 'passenger-ferry', 17.6, 4.1).body,
  totnes: () => model('Totnes to Dartmouth Ferry#0', 'river-cruiser', 30.5, 6.4).body,
  dittisham: () => model('Dittisham Ferry#0', 'launch', 6, 2.5).body,
};

/** Every moment worth looking at: the steamer's whole round; a ferry's stop at either end, and a crossing with the tug on either side. */
const dukeRoundNow = (): VesselNow[] => {
  const total = dukeRound();
  const out = [now({ berthed: true })];
  for (let log = 0; log <= total; log += 1.5) out.push(now({ t: 40 + log * 0.37, log, total, astern: log < 270, cruiser: log > 600 && log < 1000 ? 2.6 : undefined }));
  return out;
};
const ferryNow = (): VesselNow[] => {
  const out: VesselNow[] = [];
  for (const end of [-1, 1] as const) for (const tugSide of [-1, 1] as const) for (const set of [0, 1] as const) {
    for (let since = 0; since <= 110; since += 0.5) out.push(now({ berthed: true, since, left: 110 - since, end, tugSide, set, t: since }));
    for (let since = 0; since <= 340; since += 0.5) out.push(now({ berthed: false, since, end, tugSide, set, t: 200 + since }));
  }
  return out;
};

/** Those whose places the drawing cannot pass: at a wheel, in a well under a wheelhouse's sole. */
const IN_A_WELL = new Set(['gilbert:skipper']);
function faults(people: readonly CrewMember[], drawn: Drawn, moments: readonly VesselNow[], but: (o: CrewPose) => boolean = () => false): string[] {
  const out = new Map<string, string>();
  const say = (m: CrewMember, what: string, o: CrewPose, v: VesselNow) => {
    const k = `${m.id} ${what.replace(/[-\d.]+/g, '')}`;
    if (!out.has(k)) out.set(k, `${m.id}: ${what} at (${o.x.toFixed(2)}, ${o.y.toFixed(2)}, ${o.z.toFixed(2)}) ${v.berthed ? 'at the slip' : 'away'} ${v.total ? `log ${v.log}` : `since ${v.since}`}`);
  };
  const seen = new Set<string>();
  for (const v of moments) {
    const at: { m: CrewMember; o: CrewPose }[] = [];
    for (const m of people) {
      const o = poseOf(m, v, undefined, crewPose());
      if (!o.shown || o.past > 0) continue;
      at.push({ m, o });
      const key = `${m.id} ${o.x.toFixed(1)} ${o.z.toFixed(1)}`;
      if (seen.has(key) || IN_A_WELL.has(m.id)) continue;
      seen.add(key);
      const hs = drawn.heights(o.x + 0.007, o.z + 0.011);
      if (m.act === 'sit') {
        const seat = Math.max(...hs.filter((h) => h < o.y + 0.75), -9);
        if (Math.abs(seat - o.y - 0.46) > 0.1) say(m, `sits ${(o.y + 0.46 - seat).toFixed(2)} m over what is under them`, o, v);
        continue;
      }
      const foot = Math.max(...hs.filter((h) => h < o.y + 0.4), -9);
      if (Math.abs(foot - o.y) > 0.07) say(m, `stands ${(o.y - foot).toFixed(2)} m over the deck`, o, v);
      if (but(o)) continue;
      // Nothing drawn passes through the trunk and head.
      for (let i = 0; i < 9; i++) {
        const [dx, dz] = i ? [0.17 * Math.cos((i * Math.PI) / 4), 0.17 * Math.sin((i * Math.PI) / 4)] : [0, 0];
        const hit = drawn.heights(o.x + dx + 0.003, o.z + dz + 0.004).find((h) => h > o.y + 0.5 && h < o.y + 1.62 * m.scale);
        if (hit !== undefined) {
          say(m, `has something of her through them ${(hit - o.y).toFixed(2)} m up`, o, v);
          break;
        }
      }
    }
    for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) {
      const [a, b] = [at[i]!, at[j]!];
      if (a.m.on !== b.m.on || Math.abs(a.o.y - b.o.y) > 1.2) continue;
      const d = Math.hypot(a.o.x - b.o.x, a.o.z - b.o.z);
      if (d < 0.42) say(a.m, `is ${d.toFixed(2)} m from ${b.m.id}`, a.o, v);
    }
  }
  return [...out.values()];
}

describe('who is aboard', () => {
  it('is a plan: every vessel has her hands, and there is room for everyone at once', () => {
    const roles = Object.fromEntries(crews().map((v) => [v.mover, [v.people.filter((p) => p.role === 'crew').length, v.people.filter((p) => p.role === 'passenger').length, v.people.filter((p) => p.role === 'foot').length]]));
    expect(roles).toEqual({
      'steamer:duke': [8, 16, 0],
      'river:Dartmouth Higher Ferry#0': [4, 0, 9],
      'river:Dartmouth Lower Ferry#0': [3, 0, 6],
      'river:Dartmouth Lower Ferry#1': [3, 0, 6],
      'river:Dartmouth Pedestrian Ferry#0': [2, 6, 0],
      'river:Totnes to Dartmouth Ferry#0': [2, 18, 0],
      'river:Dittisham Ferry#0': [2, 6, 0],
    });
    const all = crews().flatMap((v) => v.people);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    expect(new Set(all.map((p) => p.key)).size).toBe(all.length);
    expect(all.length).toBeLessThanOrEqual(ABOARD_MAX);
  });

  it('sits and stands on the small boats where the gull meets somebody', () => {
    const near = (a: readonly number[], b: readonly number[]) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, 2));
    const g = gilbertPlaces(17.6, 4.1);
    g.seats.forEach((q, i) => near([q.x, q.y, q.z], GILBERT.seats[i]!));
    g.stands.forEach((q, i) => near([q.x, q.y, q.z], GILBERT.stands[i]!));
    near([g.wheel.y, g.wheel.z], GILBERT.wheel.slice(1));
    const r = rdsSeats(30.5, 6.4, 8);
    expect(r.seats).toHaveLength(TOTNES.seats);
    r.seats.forEach((q, i) => near([q.x, q.y, q.z], [TOTNES.seat[0], TOTNES.seat[1], TOTNES.seat[2] + i * TOTNES.every]));
    near([r.wheel.y, r.wheel.z], TOTNES.wheel.slice(1));
    const d = launchPlaces(6, 2.5, 9);
    d.seats.forEach((q, i) => near([q.x, q.y, q.z], DITTISHAM.seats[i]!));
    // (Her skipper stands a hand further from the box than the figure she was measured with, who was in it.)
    near([d.wheel.x, d.wheel.y, d.wheel.z + 0.08], DITTISHAM.wheel);
  });
});

describe('everybody stands on the deck as it is drawn, clear of her and of each other', () => {
  it('on the paddle steamer, for the whole of her round', () => expect(faults(by(/duke/).people, new Drawn(models.duke()), dukeRoundNow())).toEqual([]), 120_000);
  it('on the Higher Ferry, at her slips and across', () => expect(faults(by(/Higher/).people, new Drawn(models.higher()), ferryNow())).toEqual([]), 120_000);
  it('and nobody goes through her gates: the one at the slip runs back before anyone goes ashore, and the other stays shut', () => {
    const body = models.higher();
    const reach = (name: string) => {
      const o = body.getObjectByName(name)!;
      o.updateWorldMatrix(true, false);
      const b = new THREE.Box3().setFromBufferAttribute((o as THREE.Mesh).geometry.getAttribute('position') as THREE.BufferAttribute).applyMatrix4(o.matrixWorld);
      return b;
    };
    let through = 0;
    for (const v of ferryNow()) {
      FERRIES_1967.sync!(body, { kind: 'floating-bridge', phase: v.berthed ? 'berthed' : 'underway', sog: 0, ramp: 1, deck: { set: v.set, since: v.since, left: v.left } } as never, v.end < 0, 0);
      const [slip, other] = v.end < 0 ? ['gate-k', 'gate-d'] : ['gate-d', 'gate-k'];
      expect(reach(other!).min.x).toBeLessThan(-4.1);
      if (!v.berthed || v.since < 1.5 || v.left < 1) expect(reach(slip!).min.x, `since ${v.since}, left ${v.left}`).toBeLessThan(-4.1);
      // The cars are off from the ramp's eighth second, and all aboard seven from her time.
      if (v.berthed && v.since >= 8 && v.left >= 7) expect(reach(slip!).min.x, `since ${v.since}, left ${v.left}`).toBeGreaterThan(4.15);
      for (const m of by(/Higher/).people) {
        const o = poseOf(m, v, undefined, crewPose());
        if (!o.shown || Math.abs(Math.abs(o.z) - 20.59) > 0.2) continue;
        through++;
        const g = reach(o.z < 0 ? 'gate-k' : 'gate-d');
        expect(o.x + 0.18 < g.min.x || o.x - 0.18 > g.max.x, `${m.id} at ${o.x.toFixed(2)}, ${o.z.toFixed(2)}, since ${v.since}, left ${v.left}`).toBe(true);
      }
    }
    expect(through).toBeGreaterThan(25);
  }, 120_000);
  it('the hand who has the prow is at the gate while it runs, and under reduced motion it is across or clear', () => {
    for (const end of [-1, 1] as const) {
      const hand = by(/Higher/).people.find((m) => m.id === (end < 0 ? 'higher:prowA' : 'higher:prowB'))!;
      for (const [since, left] of [[4, 100], [6, 100], [100, 4], [100, 2.5]] as const) {
        const v = now({ berthed: true, since, left, end });
        expect(gateOpen(v)).toBeGreaterThan(0.05);
        expect(gateOpen(v)).toBeLessThan(0.95);
        const o = poseOf(hand, v, undefined, crewPose());
        expect(o.right.w).toBeGreaterThan(0.9);
        // Turned to it: to the middle of the prow, and out.
        expect(Math.sin(o.yaw)).toBeLessThan(-0.6);
        expect(-Math.cos(o.yaw) * end).toBeGreaterThan(0.5);
      }
    }
    for (let since = 0; since < 60; since += 0.1) expect([0, 1]).toContain(gateOpen(now({ berthed: true, since, left: 60 - since, calm: true })));
  });
  it('on the Lower Ferry’s float and her tug', () => {
    const p = by(/Lower Ferry#0/).people;
    expect(faults(p.filter((m) => m.on === 'body'), new Drawn(models.float()), ferryNow())).toEqual([]);
    expect(faults(p.filter((m) => m.on === 'tug'), new Drawn(models.tug()), ferryNow())).toEqual([]);
  }, 120_000);
  it('on the passenger ferry, the Totnes boat and the Dittisham launch', () => {
    const v = [now(), now({ berthed: true, since: 2 }), now({ berthed: true, since: 400 })];
    expect(faults(by(/Pedestrian/).people, new Drawn(models.gilbert()), v)).toEqual([]);
    expect(faults(by(/Totnes/).people, new Drawn(models.totnes()), v)).toEqual([]);
    expect(faults(by(/Dittisham/).people, new Drawn(models.dittisham()), v)).toEqual([]);
  }, 120_000);
});

describe('they get about on their feet', () => {
  /** Nobody is in two places: over a step of the game nobody goes further than a brisk walk takes them. */
  const quick = (people: readonly CrewMember[], a: (i: number) => VesselNow, n: number, dt: number, frame: (m: CrewMember, o: CrewPose, i: number) => [number, number]) => {
    const out: string[] = [];
    for (const m of people) {
      let was: [number, number] | undefined;
      for (let i = 0; i < n; i++) {
        const v = a(i);
        const o = poseOf(m, v, undefined, crewPose());
        const at = o.shown ? frame(m, o, i) : undefined;
        if (at && was && Math.hypot(at[0] - was[0], at[1] - was[1]) > 1.9 * dt + 0.02) out.push(`${m.id} went ${Math.hypot(at[0] - was[0], at[1] - was[1]).toFixed(2)} m in ${dt} s at ${i}`);
        was = at;
      }
    }
    return out;
  };
  it('on the steamer at her cruise', () => {
    const total = dukeRound();
    const log = (i: number) => i * 0.1 * 3;
    expect(quick(by(/duke/).people, (i) => now({ log: Math.min(total, log(i)), total, t: i * 0.1 }), Math.ceil(total / 0.3) + 5, 0.1, (_m, o) => [o.x, o.z])).toEqual([]);
  });
  it('on both car ferries by the real timetable, through every arrival and departure of forty minutes', () => {
    const river = addRiverTraffic({ waterLevel: 0, movers: { t: 0, add: () => undefined } } as never, Date.parse(FILE_START.m1!));
    const dt = 0.25;
    const was = new Map<string, [number, number]>();
    const out: string[] = [];
    let walked = 0;
    for (let i = 0; i < 2400 / dt; i++) {
      river.step(dt, { t: i * dt, waterLevel: 0 } as never);
      for (const s of river.states) {
        if (!/Higher|Lower/.test(s.id)) continue;
        const heading = river.movers.find((m) => m.id === `river:${s.id}`)!.pose.heading;
        const v = riverNow(s, river.phaseFor(s.id), heading, i * dt, false);
        for (const m of by(new RegExp(s.id)).people) {
          if (m.on !== 'body') continue;
          const o = poseOf(m, v, undefined, crewPose());
          if (!o.shown) {
            was.delete(m.id);
            continue;
          }
          // On the river, less her own way: where they are off her middle, east and north.
          const [c, sn] = [Math.cos(heading), Math.sin(heading)];
          const at: [number, number] = [o.x * c - o.z * sn, -o.x * sn - o.z * c];
          const b = was.get(m.id);
          const d = b ? Math.hypot(at[0] - b[0], at[1] - b[1]) : 0;
          if (d > 1.9 * dt + 0.35) out.push(`${m.id} went ${d.toFixed(2)} m at ${i * dt} s, ${s.phase}`);
          if (o.walking) walked++;
          was.set(m.id, at);
        }
      }
    }
    expect(out.slice(0, 12)).toEqual([]);
    expect(walked).toBeGreaterThan(2000);
  }, 120_000);

  it('and never through a car, on either car ferry’s deck, her ramp or her slip', () => {
    const river = addRiverTraffic({ waterLevel: 0, movers: { t: 0, add: () => undefined } } as never, Date.parse(FILE_START.m1!));
    const loads = new Map([['Higher', new DeckLoad(models.higher().userData.deckLayout as DeckLayout, 3, 1)], ['Lower', new DeckLoad(models.float().userData.deckLayout as DeckLayout, 3, 1)]]);
    const out = new Map<string, string>();
    const m4 = new THREE.Matrix4();
    let cars = 0;
    for (let i = 0; i < 2400 / 0.25; i++) {
      river.step(0.25, { t: i * 0.25, waterLevel: 0 } as never);
      for (const s of river.states) {
        const load = loads.get(/Higher|Lower/.exec(s.id)?.[0] ?? '');
        if (!load) continue;
        const heading = river.movers.find((m) => m.id === `river:${s.id}`)!.pose.heading;
        const v = riverNow(s, river.phaseFor(s.id), heading, i * 0.25, false);
        load.crewed = true;
        load.update(s.deck, s.phase === 'berthed', v.end, v.end, s.kind === 'tug-float');
        const at: [number, number][] = [];
        for (const c of load.group.children as THREE.InstancedMesh[]) if (/deck-cars-\d/.test(c.name)) for (let k = 0; k < c.count; k++) {
          c.getMatrixAt(k, m4);
          at.push([m4.elements[12]!, m4.elements[14]!]);
        }
        cars += at.length;
        for (const m of by(new RegExp(s.id)).people) {
          if (m.on !== 'body') continue;
          const o = poseOf(m, v, undefined, crewPose());
          if (!o.shown || o.y > 2) continue;
          // (The widest car is 1.53 m by 4.1 m: 0.12 m clear of her for a trunk.)
          const c = at.find(([x, z]) => Math.abs(x - o.x) < 0.89 && Math.abs(z - o.z) < 2.1);
          if (c && !out.has(m.id)) out.set(m.id, `${m.id} is in the car at (${c.map((q) => q.toFixed(2)).join()}): ${o.x.toFixed(2)}, ${o.z.toFixed(2)}, ${s.phase} ${v.since.toFixed(1)} left ${v.left.toFixed(1)}`);
        }
      }
    }
    expect(cars).toBeGreaterThan(1000);
    expect([...out.values()]).toEqual([]);
  }, 120_000);

  it('hardly at all under reduced motion: only those who board and go ashore', () => {
    for (const v of crews()) for (const m of v.people) if (m.role !== 'foot') {
      const places = new Set([0, 60, 400, 900, 1500].map((log) => {
        const o = poseOf(m, now({ calm: true, log, total: dukeRound(), t: log, since: 100 }), undefined, crewPose());
        return `${o.x.toFixed(2)} ${o.z.toFixed(2)} ${o.yaw.toFixed(2)} ${o.act} ${o.right.w.toFixed(2)}`;
      }));
      expect(places.size, m.id).toBe(1);
    }
  });
});

describe('a gull among them', () => {
  it('is looked at, pointed at and given room, and nobody it comes near goes far', () => {
    const v = by(/duke/);
    const boy = v.people.find((p) => p.points)!;
    const a = poseOf(boy, now({ total: 1, log: 0 }), undefined, crewPose());
    const near = poseOf(boy, now({ total: 1, log: 0 }), { x: a.x + 6, y: a.y + 4, z: a.z - 5 }, crewPose());
    expect(near.act).toBe('point');
    expect(near.phase).toBeGreaterThan(0.9);
    for (const c of crews()) for (const m of c.people) {
      const at = now({ berthed: true, since: 60, left: 60 });
      const o = poseOf(m, at, undefined, crewPose());
      if (!o.shown) continue;
      for (const [dx, dz] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]] as const) {
        const g = poseOf(m, at, { x: o.x + dx, y: o.y + 0.13, z: o.z + dz }, crewPose());
        const [bx, bz] = [g.x - o.x, g.z - o.z];
        expect(Math.hypot(bx, bz), m.id).toBeLessThanOrEqual(m.room + 1e-6);
        if (m.room > 0 && !o.walking) expect(Math.hypot(g.x - o.x - dx, g.z - o.z - dz), m.id).toBeGreaterThan(0.5);
        // (Nobody has eyes in the back of the head.)
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, -dz) - o.yaw), Math.cos(Math.atan2(dx, -dz) - o.yaw)));
        if (off < 1.6 && m.act !== 'sit') expect(g.gaze, m.id).toBeGreaterThan(0.2);
      }
      // Thirty metres off it is only a gull.
      expect(poseOf(m, at, { x: o.x + 30, y: 4, z: o.z }, crewPose())).toEqual(o);
    }
  });
});

describe('the drawing', () => {
  const frame = (f: Partial<AboardFrame>, seen: string[]): AboardFrame => ({
    time: 0, dt: 1 / 60, eye: new THREE.Vector3(0, 8, 20), before: () => 1, calm: false, waterLevel: 0.4, near: 60,
    person: (p, x, y, z) => { seen.push(`${p.look} ${p.act} ${x.toFixed(3)} ${y.toFixed(3)} ${z.toFixed(3)} ${[...(p.gait as Float32Array)].map((g) => g.toFixed(3)).join()}`); for (const q of [x, y, z, p.phase, p.rate, ...(p.gait as Float32Array)]) if (!Number.isFinite(q)) throw new Error('nowhere'); },
    thing: () => undefined, hide: () => undefined, ...f,
  });
  const stage = (late = false) => {
    const ship = new THREE.Group();
    const run = new SteamerRun();
    run.reset('free', 7);
    let t = 0;
    const view = new CrewView({ steamer: run, vessel: () => undefined, duke: () => ship, alpha: () => 1, clock: () => t, evening: () => late, gull: () => undefined });
    return { ship, run, view, at: (x: number) => (t = x) };
  };
  it('is the same twice, moves with the clock, and stops at the distance nobody can see', () => {
    const [a, b] = [stage(), stage()];
    const [one, two, later]: string[][] = [[], [], []];
    a.view.draw(frame({}, one!));
    b.view.draw(frame({}, two!));
    expect(one).toEqual(two);
    expect(one).toHaveLength(24);
    a.at(3);
    a.view.draw(frame({}, later!));
    expect(later).not.toEqual(one);
    a.ship.position.set(CREW_SEEN_M + 60, 0, 0);
    a.ship.updateMatrixWorld(true);
    const none: string[] = [];
    a.view.draw(frame({}, none));
    expect(none).toEqual([]);
    expect(a.view.count).toBe(0);
  });
  it('has fewer passengers on an evening’s rounds, and all of her crew', () => {
    const one: string[] = [];
    stage(true).view.draw(frame({}, one));
    expect(one).toHaveLength(crews()[0]!.people.filter((p) => p.late).length);
    expect(one.length).toBeLessThan(20);
    expect(crews()[0]!.people.every((p) => p.late || p.role === 'passenger')).toBe(true);
  });
  it('has their feet on her deck whatever the tide', () => {
    const s = stage();
    const ys: number[] = [];
    s.view.draw(frame({ waterLevel: 1.7, person: (_p, _x, y) => ys.push(y) }, []));
    expect(Math.min(...ys)).toBeGreaterThan(1.7 + 1.5);
  });
  it('takes the place of the plain figures on the car ferries’ decks, and of no one in File 5', () => {
    const layout = models.higher().userData.deckLayout as DeckLayout;
    const load = new DeckLoad(layout, 3);
    const drawnPeople = () => load.group.children.filter((c) => /deck-people/.test(c.name)).reduce((n, c) => n + (c as THREE.InstancedMesh).count, 0);
    load.update({ set: 0 }, false, 1, 1, false);
    expect(drawnPeople()).toBeGreaterThan(0);
    load.crewed = true;
    load.update({ set: 0 }, false, 1, 1, false);
    expect(drawnPeople()).toBe(0);
    const corners = (o: THREE.Object3D) => { let n = 0; o.traverse((m) => { const g = (m as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (g?.getAttribute('position')) n += g.getAttribute('position').count; }); return n; };
    const prop = (data: object) => corners(buildM5Prop({ kind: 'floating_bridge', data } as never));
    expect(prop({})).toBeGreaterThan(prop({ crewed: true }));
    // Files 4, 5 and 6 have no such steamer about: nobody is aboard.
    for (const id of ['m4', 'm5', 'm6']) expect(STEAMER_POLICY[id]).toBeUndefined();
    const run = new SteamerRun();
    run.reset('m1', 3);
    expect(steamerNow(run, 0, false).total).toBe(0);
  });
});
