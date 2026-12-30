/**
 * (nearlens) The six places where the lens comes close to people and to walls, walked by a pilot with the player's
 * inputs only: the ferry's deck (File 5), the submarine (File 4), the Colonel's office (File 6), the Old Battery
 * (File 8), a railway carriage at Kingswear and the awnings (the market's, the station's shed and canopy, a street of
 * shops). In each the pilot also stands and looks all the way round, up and down, as a person does. The camera is
 * followed in every step (nearWalk.ts).
 */
import { CAR, CARS, type CarKind } from '../../src/gull/game/carriage';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { marketAt } from '../../src/gull/game/market';
import type { Mission } from '../../src/gull/game/mission';
import type { Mover } from '../../src/gull/game/movers';
import { PAV, PAV_FLOOR, PAV_PLAN } from '../../src/gull/game/m6';
import { Trains } from '../../src/gull/game/trains';
import type { WeatherId } from '../../src/gull/game/weather';
import { v3, wrapAngle, type V3 } from '../../src/gull/game/world';
import { FORT_OPENINGS, fortOpeningAt } from '../../src/render/bayards';
import { kingswearPlatform } from '../../src/render/landmarks67/kingswear';
import { shedFrame } from '../../src/render/railway';
import { realTownData } from '../fabric/realData';
import * as m4 from './m4pilot';
import * as m5 from './m5pilot';
import * as m6 from './m6pilot';
import { playArchive } from './m8pilot';
import { addRoadTraffic, addTownsfolk } from './moverPlans';
import { WalkCamera } from './nearWalk';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';
import { realTrainsInput } from './trainPlans';

export interface Walk {
  /** The place, and what of it. */
  place: string;
  cam: WalkCamera;
  /** Whether the pilot did what the walk is about, and where it stopped if not. */
  ok: boolean;
  why: string;
}

type Watch = (c: WalkCamera) => void;

const start = (m: Mission, reduced: boolean, watch?: Watch): WalkCamera => {
  const c = new WalkCamera(m, reduced).follow();
  c.on = false;
  watch?.(c);
  return c;
};

/** Stand and look all the way round at a hand's pace, the view dipping and lifting on the way. */
export function lookRound(p: Pilot, seconds = 7, until?: () => boolean): void {
  const y0 = p.g.yaw;
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n && !until?.(); i++) {
    const t = i / n;
    p.look(y0 + t * Math.PI * 2, -0.1 + 0.35 * Math.sin(t * Math.PI * 6), false);
    p.step();
  }
}

/** Walk to a point on the level; whether it got there. */
function walk(p: Pilot, to: { e: number; n: number }, seconds: number, near = 0.35): boolean {
  const g = p.g;
  let stuck = 0;
  let round = 0;
  let side = 1;
  for (let i = 0; i < seconds / DT; i++) {
    if (Math.hypot(to.e - g.pos.e, to.n - g.pos.n) < near) return true;
    // Stopped by somebody: round them, a step to one side and on.
    const want = Math.atan2(to.e - g.pos.e, to.n - g.pos.n) + (round > 0 ? side * 1.5 : 0);
    round -= DT;
    p.look(want, -0.12, false);
    const forward = Math.abs(wrapAngle(want - g.yaw)) < 0.45;
    stuck = forward && g.speed() < 0.2 ? stuck + DT : 0;
    if (stuck > 0.4) {
      stuck = 0;
      round = 1.2;
      side = -side;
    }
    p.step({ forward });
  }
  return false;
}

/** File 5: aboard by the paddle box, the exchange in the chalk circle, a stand beside the skipper, and away. */
export function ferryExchange(reduced = false, watch?: Watch): Walk {
  const f = m5.fresh();
  const cam = start(f.m, reduced, watch);
  let ok = m5.takeTheWheel(f) && m5.boardTheFerry(f);
  if (ok) {
    f.p.wait(400, () => f.m.midRiver());
    cam.on = true;
    ok = f.p.settleAt(() => f.m.circle.pos, 30) && f.p.walkTo(() => f.m.circle.pos, 0.6, 6);
    // The owner's picture: in the circle, beside the skipper, looking about.
    if (ok) {
      lookRound(f.p, 4);
      ok = f.p.press(/chalk circle/);
      f.p.walkTo(() => f.m.watch.at(-1.5, -0.3), 0.5, 5);
      lookRound(f.p, 3);
    }
  }
  return { place: 'ferry: the chalk circle', cam, ok, why: f.p.log.at(-1) ?? '' };
}

/** File 5: a walk round the car deck among the passengers and her party. */
export function ferryDeck(reduced = false, watch?: Watch): Walk {
  const f = m5.fresh(1971);
  const cam = start(f.m, reduced, watch);
  let ok = m5.takeTheWheel(f) && m5.boardTheFerry(f);
  let reached = 0;
  if (ok) {
    cam.on = true;
    const w = f.m.watch;
    f.p.settleAt(() => w.at(0, 0), 20);
    const people = [...f.m.guards, ...f.m.npcs].filter((x) => Math.hypot(x.pos.e - w.at(0, 0).e, x.pos.n - w.at(0, 0).n) < 16);
    for (const who of people.slice(0, 7)) {
      if (f.p.walkTo(() => who.pos, 0.75, 9)) reached++;
      lookRound(f.p, 3);
    }
    ok = reached >= 3;
  }
  return { place: 'ferry: the deck', cam, ok, why: `${reached} people; ${f.p.log.at(-1) ?? ''}` };
}

/** File 4: in with the stores, along the pipe, the wheel, out by the passage and the ramp. */
export function submarine(reduced = false, watch?: Watch): Walk {
  const f = m4.fresh();
  const cam = start(f.m, reduced, watch);
  const on = f.m.step.bind(f.m);
  f.m.step = (...a) => {
    if (!cam.on && f.m.aboard()) cam.on = true;
    on(...a);
  };
  let ok = m4.inWithTheStores(f);
  if (ok) {
    lookRound(f.p, 6);
    ok = m4.takeTheWheel(f);
    if (ok) ok = m4.outWithTheStores(f);
  }
  return { place: 'submarine', cam, ok, why: f.p.log.at(-1) ?? '' };
}

/** File 6: down to the terrace, in at the Colonel's window, the warrant, a turn about the room, and out. */
export function office(reduced = false, watch?: Watch): Walk {
  const f = m6.fresh();
  const { m, p } = f;
  const cam = start(m, reduced, watch);
  const pav = (a: number, c: number): V3 => {
    const q = PAV.at(a, c);
    return v3(q.e, q.n, PAV_FLOOR);
  };
  const L = PAV_PLAN;
  const wc = (L.window.c0 + L.window.c1) / 2;
  let ok = m6.toTheCollege(f);
  if (ok) {
    p.wait(120, () => m.asleep && m.grushkov.stepTimeLeft > 12 && m.orderly.routineStep === 0 && m.orderly.stepTimeLeft > 14);
    cam.on = true;
    ok = p.walkTo(() => pav(3.6, wc + 0.2), 0.4, 8) && p.walkTo(() => pav(2.35, wc - 0.1), 0.35, 6);
    if (ok) {
      p.face(m.warrant.pos, 0.4);
      lookRound(p, 4);
      // Round the desk's south end by the curtain, past his chair, to the back of the room and home again.
      for (const [a, c] of [
        [2.4, 5.6],
        [2.4, 7.0],
        [0.2, 6.2],
        [-1.8, 5.4],
        [-0.6, 3.0],
        [0.2, 1.6],
        [2.35, 2.4],
        [2.35, wc],
      ] as const) {
        p.walkTo(() => pav(a, c), 0.4, 6);
        lookRound(p, 2.5);
      }
      ok = p.walkTo(() => pav(4.4, wc), 0.5, 10);
      lookRound(p, 3);
    }
  }
  return { place: 'the Colonel’s office', cam, ok, why: p.log.at(-1) ?? '' };
}

/** File 8, from its first second to the roof: the casemates, the gun, his table, the passage and the stair. */
export function battery(reduced = false, watch?: Watch): Walk {
  let cam: WalkCamera | undefined;
  const run = playArchive(1967, (m) => {
    cam = start(m, reduced, watch);
    cam.on = true;
    const step = m.step.bind(m);
    m.step = (...a) => {
      step(...a);
      if (m.gull.isAirborne() && cam!.frames.length > 600) cam!.on = false;
    };
  });
  return { place: 'the Old Battery', cam: cam!, ok: run.ok, why: run.why };
}

function unitAtThePlatform(): Trains {
  const tr = new Trains(realTrainsInput());
  for (let seed = 1; seed < 60; seed++) {
    tr.reset(seed);
    if (tr.through) continue;
    for (let i = 0; i < 12 * 60 * 60 && !(tr.leg === 'stand' && tr.doorsOpen); i++) tr.step(1 / 60, { t: i / 60, waterLevel: 0, emit: () => undefined });
    if (tr.leg === 'stand' && tr.doorsOpen && !tr.through) return tr;
  }
  throw new Error('no morning with the unit at the platform');
}

/** A gull put on her feet at a point (a walk's beginning; everything after is the player's). */
function stand(m: Mission, e: number, n: number, yaw: number): void {
  m.gull.spawn(v3(e, n, m.world.footAt(e, n) + 0.33), yaw, 0);
  m.gull.setMode(Mode.Ground);
}

/** A carriage at Kingswear among the platform's people: in by a doorway, along the gangway, a seat, and out. */
export function carriage(reduced = false, watch?: Watch): Walk {
  const w = realTown();
  const tr = unitAtThePlatform();
  w.movers.add(tr);
  addTownsfolk(w);
  const m = new FreeFlight(w).init();
  m.start();
  const cam = start(m, reduced, watch);
  const car: Mover = tr.rake!.cars[1]!.mover;
  const plan = CARS[car.kind as CarKind];
  const side = tr.platformSide(car);
  const door = plan.doors[1]!;
  const at = (x: number, zn: number): V3 => {
    const z = zn - plan.len / 2;
    const c = Math.cos(car.pose.heading);
    const s = Math.sin(car.pose.heading);
    return v3(car.pose.e + x * c - z * s, car.pose.n - (x * s + z * c), car.pose.h + CAR.floor);
  };
  const p = new Pilot(m);
  const from = at(side * (CAR.width / 2 + 1.4), door);
  stand(m, from.e, from.n, car.pose.heading);
  cam.on = true;
  lookRound(p, 5);
  let ok = walk(p, at(0, door), 10);
  lookRound(p, 4);
  ok &&= walk(p, at(0, door + 5), 9);
  // Up on a seat: a hop.
  const seat = at(-side * 0.85, door + 5);
  for (let i = 0; i < 50; i++) {
    p.look(Math.atan2(seat.e - p.g.pos.e, seat.n - p.g.pos.n), -0.1, false);
    p.step();
  }
  p.step({ flap: true, forward: true });
  p.hold(0.8, { forward: true });
  lookRound(p, 4);
  walk(p, at(0, door + 4.6), 5);
  ok &&= walk(p, at(0, door), 10) && walk(p, from, 8);
  lookRound(p, 3);
  return { place: 'a railway carriage', cam, ok, why: `leg ${tr.leg}` };
}

/** Under the station's shed and canopy, the length of the platform among its people. */
export function canopy(reduced = false, watch?: Watch): Walk {
  const t = realTownData();
  const kp = kingswearPlatform(t.features.railway!, t.groundAt)!;
  const at = (s: number, x: number) => {
    const q = shedFrame(kp.main, kp.platform, s);
    return { e: q.p.e + q.re * x, n: q.p.n + q.rn * x };
  };
  const w = realTown();
  addTownsfolk(w);
  const m = new FreeFlight(w).init();
  m.start();
  const cam = start(m, reduced, watch);
  const p = new Pilot(m);
  const a = at(6, 2.6);
  stand(m, a.e, a.n, 0);
  cam.on = true;
  let got = 0;
  for (const s of [14, 22, 30, 38, 46, 54]) {
    if (walk(p, at(s, s % 16 === 6 ? 3.2 : 2), 20, 0.8)) got++;
    lookRound(p, 3.5);
  }
  return { place: 'awnings: the station', cam, ok: got >= 3, why: `${got} of 6 legs` };
}

/** Market day: in at the south gate, along the stalls under the arcade and round the yard among the market's people. */
export function market(reduced = false, watch?: Watch): Walk {
  const w = realTown();
  addTownsfolk(w);
  const m = new FreeFlight(w).init();
  m.start();
  const cam = start(m, reduced, watch);
  const p = new Pilot(m);
  const at = (u: number, v: number) => {
    const [e, n] = marketAt(u, v);
    return { e, n };
  };
  const a = at(18.7, -4);
  stand(m, a.e, a.n, 0);
  cam.on = true;
  let got = 0;
  for (const [u, v] of [
    [18.7, 4.5],
    [13, 7.2],
    [10.6, 11],
    [10.6, 20],
    [10.6, 26.5],
    [18.7, 26.5],
    [18.7, 35],
  ] as const) {
    if (walk(p, at(u, v), 16)) got++;
    lookRound(p, 3.5);
  }
  return { place: 'awnings: the market', cam, ok: got >= 4, why: `${got} of 7 legs` };
}

/** Along the shops of the South Embankment's back street and the Quay, with the traffic and the people about. */
export function shops(reduced = false, watch?: Watch): Walk {
  const w = realTown();
  addRoadTraffic(w);
  const folk = addTownsfolk(w);
  const m = new FreeFlight(w).init();
  m.start();
  const cam = start(m, reduced, watch);
  const p = new Pilot(m);
  // The dozen people standing nearest the middle of the shops, each walked up to from two metres off.
  const mid = { e: -345, n: 330 };
  const near = folk.movers.filter((x) => x.active && Math.hypot(x.pose.e - mid.e, x.pose.n - mid.n) < 120 && Math.hypot(x.vel.e, x.vel.n) < 0.05);
  near.sort((a, b) => Math.hypot(a.pose.e - mid.e, a.pose.n - mid.n) - Math.hypot(b.pose.e - mid.e, b.pose.n - mid.n));
  let got = 0;
  for (const x of near.slice(0, 12)) {
    cam.on = false;
    const q = { e: x.pose.e + 2.2, n: x.pose.n + 0.6 };
    stand(m, q.e, q.n, -Math.PI / 2);
    p.hold(0.5);
    cam.on = true;
    if (walk(p, { e: x.pose.e, n: x.pose.n }, 4, 0.85)) got++;
    lookRound(p, 4);
  }
  return { place: 'awnings: the shops', cam, ok: got >= 5, why: `${got} of ${near.length}` };
}

/** The poses the rooms' agent left for the camera (tools/interiors/frames.json): by file, where, and which way she looks. */
export const ROOM_POSES = {
  s1_way_in: { file: 4, perch: 'ramp', yaw: 0, pitch: -0.1 },
  s3_crew_hammock: { file: 4, perch: 'hammock', yaw: Math.PI / 2, pitch: -0.3 },
  o3_tray: { file: 6, at: [2.45, 3.9], to: [1.2, 3.4], pitch: 0.05 },
  o6_way_out: { file: 6, at: [-1.6, 5.8], to: [3.2, 4], pitch: 0 },
} as const;

/** In each of those poses: three seconds as she stands, then a look all round. */
export function rooms(file: 4 | 6, reduced = false, watch?: Watch): Walk {
  const m: Mission = file === 4 ? m4.fresh().m : m6.fresh().m;
  const cam = start(m, reduced, watch);
  const p = new Pilot(m);
  const g = m.gull;
  let n = 0;
  for (const q of Object.values(ROOM_POSES)) {
    if (q.file !== file) continue;
    cam.on = false;
    let yaw: number;
    if ('perch' in q) {
      const at = m.perches.find((x) => x.id === q.perch)!;
      yaw = q.yaw;
      g.spawn(v3(at.pos.e, at.pos.n, at.pos.h + 0.3), yaw, q.pitch);
      g.perch = at;
    } else {
      const a = PAV.at(q.at[0], q.at[1]);
      const b = PAV.at(q.to[0], q.to[1]);
      yaw = Math.atan2(b.e - a.e, b.n - a.n);
      g.spawn(v3(a.e, a.n, PAV_FLOOR + 0.32), yaw, q.pitch);
      g.setMode(Mode.Ground);
    }
    p.hold(0.75);
    cam.on = true;
    for (let i = 0; i < 180; i++) {
      p.look(yaw, q.pitch, false);
      p.step();
    }
    lookRound(p, 5);
    n++;
  }
  return { place: file === 4 ? 'S-197: the ramp and the hammock' : 'the Colonel’s: the tray and the way out', cam, ok: n === 2, why: `${n} poses` };
}
const rooms4 = (reduced = false, watch?: Watch) => rooms(4, reduced, watch);
const rooms6 = (reduced = false, watch?: Watch) => rooms(6, reduced, watch);

/**
 * Bayard's Cove Fort's yard with the cove's people in it: along the foot of the wall from gunport to gunport, looking
 * all round at each, and at the lieutenant's table from where the lead's frame lost the gull.
 */
export function fort(reduced = false, watch?: Watch): Walk {
  const w = realTown();
  const m = new FreeFlight(w).init();
  m.start();
  const cam = start(m, reduced, watch);
  const p = new Pilot(m);
  stand(m, -288.6, -20.6, 0);
  cam.on = true;
  p.look(Math.atan2(4.1, 2.9), -0.12, false);
  p.hold(1.5);
  lookRound(p, 5);
  let got = 0;
  const ports = FORT_OPENINGS.filter((o) => o.kind === 'port').reverse();
  for (const o of ports) {
    const at = fortOpeningAt(o);
    if (walk(p, { e: at.e + at.inn[0] * 2.4, n: at.n + at.inn[1] * 2.4 }, 14, 0.4)) got++;
    lookRound(p, 3.5);
  }
  return { place: 'the fort’s yard', cam, ok: got >= 6 && m.npcs.length > 0, why: `${got} of ${ports.length} gunports, ${m.npcs.length} people` };
}

/**
 * A flight at the height people play at: from the river over the Embankment and the lower town's roofs, up Duke Street,
 * back by the Boat Float and out along the water. For the gull against what is behind her (tools/nearlens/against.cjs).
 */
export function flight(weather: WeatherId, watch?: Watch): Walk {
  const w = realTown();
  const m = new FreeFlight(w, weather).init();
  m.start();
  const cam = start(m, false, watch);
  const p = new Pilot(m);
  const way: [number, number, number][] = [[-215, 300, 12], [-262, 380, 9], [-300, 470, 16], [-345, 440, 20], [-420, 400, 26], [-470, 330, 34], [-400, 300, 24], [-330, 300, 15], [-300, 200, 13], [-285, 90, 11], [-230, 60, 6], [-120, 200, 4], [-60, 400, 14], [-150, 600, 26]];
  // Off the nest and out over the water first, not followed.
  let got = 0;
  for (const [i, [e, n, h]] of way.entries()) {
    cam.on = i > 0;
    if (p.flyTo(v3(e, n, h), 12, 40)) got++;
  }
  return { place: `a flight over the lower town and the river (${weather})`, cam, ok: got >= way.length - 2, why: `${got} of ${way.length}` };
}

export const WALKS = { ferryExchange, ferryDeck, submarine, office, battery, carriage, canopy, market, shops, fort, rooms4, rooms6 } as const;
export type WalkId = keyof typeof WALKS;
