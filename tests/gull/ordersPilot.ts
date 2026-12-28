/**
 * The orders' pilot (O-117): one order of the day of any kind that is flown in free flight, on the real town with its
 * traffic, people, tank, jets and helicopters, with the player's inputs only (pilot.ts). It goes where the marker is,
 * as a player does, and reads nothing the HUD does not show but the river's boats, which a player sees.
 */
import { FieldWatch, emptyBook } from '../../src/gull/game/fieldbook';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, type GullControls, type Perch } from '../../src/gull/game/gull';
import { Helicopters } from '../../src/gull/game/helicopters';
import { creaturesOf, LOW_TO_N, orderOf, WATCH, type Order } from '../../src/gull/game/orders';
import { OrdersWatch } from '../../src/gull/game/ordersWatch';
import { M1_CONDITIONS } from '../../src/gull/game/m1';
import type { WeatherId } from '../../src/gull/game/weather';
import { v3, type V3 } from '../../src/gull/game/world';
import { addRiverTraffic, addSteamer } from './moverPlans';
import { DT, Pilot } from './pilot';
import { layFile } from './stranger';

export interface Flown {
  /** (firstweek) The prompt on the screen aboard the boat an order is for. */
  said?: string;
  m: FreeFlight;
  w: OrdersWatch;
  p: Pilot;
  done: boolean;
  /** Seconds from the start of free flight to the stamp. */
  t: number;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function layOrders(deal: string[], o: { weather?: WeatherId; style?: 'steady' | 'natural'; seed?: number } = {}): Flown {
  const { m } = layFile('free', { weather: o.weather ?? 'calm', seed: o.seed ?? 3 });
  const free = m as FreeFlight;
  const helis = new Helicopters();
  m.world.movers.add(helis);
  helis.reset('free', (o.seed ?? 3) * 77);
  // (firstweek) The river's boats and the steamer, for an order that is carried out aboard one.
  addRiverTraffic(m.world, Date.parse(M1_CONDITIONS.startTime));
  addSteamer(m.world, 'free', (o.seed ?? 3) * 13);
  m.gull.flight = o.style ?? 'steady';
  const w = new OrdersWatch(m, { day: 20813, deal, done: [], week: { got: 0, done: false } });
  free.takeOrders(w);
  new FieldWatch(m, emptyBook()).attach();
  w.attach();
  m.start();
  return { m: free, w, p: new Pilot(m), done: false, t: 0 };
}

/** The perch at a place, as the landing assist would find it. */
function perchAt(m: FreeFlight, at: V3): Perch {
  const p = [...m.perches].sort((a, b) => Math.hypot(a.pos.e - at.e, a.pos.n - at.n, a.pos.h - at.h) - Math.hypot(b.pos.e - at.e, b.pos.n - at.n, b.pos.h - at.h))[0];
  if (!p) throw new Error('no perch');
  return p;
}

/** Land at a perch, going round again when an approach fails, as anyone does. */
function land(f: Flown, at: V3, tries = 6): boolean {
  const perch = perchAt(f.m, at);
  for (let k = 0; k < tries; k++) {
    if (f.p.g.mode === Mode.Ground && Math.hypot(f.p.g.pos.e - at.e, f.p.g.pos.n - at.n) < 2 && Math.abs(f.p.g.pos.h - at.h) < 1.5) return true;
    if (f.p.g.mode !== Mode.Air) {
      f.p.takeOff();
      // A place just beside this one, or one it has just missed: out over open ground and round again, as anyone does.
      const d = Math.hypot(at.e - f.p.g.pos.e, at.n - f.p.g.pos.n);
      if (d < 40) f.p.flyTo(v3(at.e + 45 * (k % 2 ? -0.5 : 1), at.n + 45 * (k % 2 ? 1 : -0.4), at.h + 14), 12, 25);
    }
    // (A minute beside it; as long as the way takes from farther off.)
    if (f.p.landOn(perch, 60 + Math.hypot(at.e - f.p.g.pos.e, at.n - f.p.g.pos.n) / 8)) return true;
  }
  return false;
}

const stamped = (f: Flown, o: Order) => f.w.isDone(o.key);

function wait(f: Flown, o: Order, s: number): void {
  f.p.hold(s, {}, () => stamped(f, o));
}

/** Along the river under the ceiling, round whatever stands in the way: the clearest heading near the one wanted. */
function lowRun(f: Flown, o: Order): void {
  const { p, m } = f;
  const wl = m.world.waterLevel;
  const way: [number, number][] = [[-60, 700], [-60, 440], [-120, 190], [-150, 10], [-95, -150], [60, -300], [260, -420], [470, -530], [640, LOW_TO_N - 40]];
  p.flyTo(v3(-60, 1010, wl + 6), 12, 200);
  for (const [e, n] of way) {
    for (let i = 0; i < 90 * 60 && !stamped(f, o); i++) {
      const g = p.g;
      if (Math.hypot(e - g.pos.e, n - g.pos.n) < 28) break;
      const want = Math.atan2(e - g.pos.e, n - g.pos.n);
      let best = want;
      let bs = -Infinity;
      for (const off of [0, 0.2, -0.2, 0.4, -0.4, 0.65, -0.65, 0.95, -0.95]) {
        const a = want + off;
        let clear = 45;
        for (const side of [-1.6, 0, 1.6]) {
          const from = v3(g.pos.e + Math.cos(a) * side, g.pos.n - Math.sin(a) * side, wl + 4);
          const to = v3(from.e + Math.sin(a) * 45, from.n + Math.cos(a) * 45, wl + 4);
          const hit = m.world.raycast(from, to);
          if (hit) clear = Math.min(clear, Math.hypot(hit.point.e - from.e, hit.point.n - from.n));
        }
        const s = clear - Math.abs(off) * 14 - Math.abs(wrap(a - g.yaw)) * 6;
        if (s > bs) {
          bs = s;
          best = a;
        }
      }
      const dh = wl + 4.5 - g.pos.h;
      p.fly(best, Math.max(-0.3, Math.min(0.3, dh / 14)));
      p.step(g.mode === Mode.Air ? { forward: g.airSpeed < 11, flap: dh > 1 && g.airSpeed < 14 } : { flap: true });
    }
  }
}

function tankOrder(f: Flown, o: Order, ride: boolean): void {
  const { p, m } = f;
  for (let i = 0; i < 900 * 60 && !stamped(f, o); ) {
    const at = m.currentTarget();
    const g = p.g;
    const t0 = p.t;
    if (!at || !m.garrison.driver?.tank.active) {
      if (g.mode === Mode.Air) p.circle();
      p.step(g.mode === Mode.Air ? {} : { flap: true });
    } else if (ride) {
      const flat = Math.hypot(at.e - g.pos.e, at.n - g.pos.n);
      if (g.mode === Mode.Ground && flat < 4.5 && g.pos.h > at.h - 1.5) p.step({});
      else if (g.mode !== Mode.Air) p.step({ flap: true });
      else if (flat > 22) p.flyTo(v3(at.e, at.n, at.h + 5), 14, 0.5);
      else {
        p.lookAt(v3(at.e, at.n, at.h - 0.6), false);
        p.step({ land: true });
      }
    } else {
      // In his view, 35 to 60 m off and up, always crossing: round him in a ring.
      const a = Math.atan2(g.pos.e - at.e, g.pos.n - at.n) + 0.5;
      if (g.mode !== Mode.Air) p.step({ flap: true });
      const q = v3(at.e + Math.sin(a) * 45, at.n + Math.cos(a) * 45, at.h + 12);
      p.flyTo(q, 5, 0.5);
    }
    i += Math.max(1, Math.round((p.t - t0) * 60));
  }
}

/** (firstweek) Aboard a boat under way at the marker, and on her until it is enough; back on if put off. */
function board(f: Flown, o: Order): void {
  const { p, m } = f;
  for (const end = p.t + 600; p.t < end && !stamped(f, o); ) {
    const at = m.currentTarget()!;
    if (p.g.riding && p.g.mode === Mode.Ground) f.said = m.prompt();
    const g = p.g;
    const flat = Math.hypot(at.e - g.pos.e, at.n - g.pos.n);
    if (g.mode === Mode.Ground && g.riding?.mover) p.step({});
    else if (g.mode !== Mode.Air) p.step({ flap: true });
    else if (flat > 30) p.flyTo(v3(at.e, at.n, at.h + 8), 24, 0.5);
    else {
      p.lookAt(v3(at.e, at.n, at.h - 1), false);
      p.step({ land: true });
    }
  }
}

/** Carry out one order. */
/** `glass` puts a hand between the pilot and the mission: a thumb's (thumb.ts glove). */
export function flyOrder(key: string, how: NonNullable<Parameters<typeof layOrders>[1]> & { glass?: (m: FreeFlight) => void } = {}): Flown {
  const f = layOrders([key], how);
  how.glass?.(f.m);
  const o = orderOf(key)!;
  const { m, p } = f;
  const press = (c: Partial<GullControls> = {}) => {
    p.step(c);
    m.interact();
    p.hold(0.5);
  };
  switch (o.kind.id) {
    case 'round':
      for (let i = 0; i < 8 && !stamped(f, o); i++) {
        land(f, m.currentTarget()!);
        wait(f, o, 1.6);
      }
      break;
    case 'delivery':
      land(f, m.currentTarget()!);
      p.hold(0.6);
      press();
      land(f, m.currentTarget()!);
      p.hold(0.6);
      press();
      break;
    case 'sighting':
      for (let i = 0; i < 40 && !stamped(f, o); i++) {
        const at = m.currentTarget()!;
        p.flyTo(v3(at.e, at.n, at.h + 7), 24, 240);
        for (let k = 0; k < 6 * 60 && !stamped(f, o); k++) {
          const near = m.wildlife.creatures.filter((c) => creaturesOf(o.param).includes(c.species) && !f.w.tally.seen.includes(c.species) && c.seen !== false).sort((a, b) => Math.hypot(a.pos.e - p.g.pos.e, a.pos.n - p.g.pos.n) - Math.hypot(b.pos.e - p.g.pos.e, b.pos.n - p.g.pos.n))[0];
          const d = near ? Math.hypot(near.pos.e - p.g.pos.e, near.pos.n - p.g.pos.n) : 99;
          if (near && d < 90 && d > 7) p.lookAt(near.pos);
          else p.circle();
          p.step({ back: d < 30, flap: p.g.pos.h < at.h + 2 });
        }
      }
      break;
    case 'low':
      for (let i = 0; i < 3 && !stamped(f, o); i++) lowRun(f, o);
      break;
    case 'towers':
      for (let i = 0; i < 3 && !stamped(f, o); i++) {
        land(f, m.currentTarget()!);
        p.hold(1.5);
        p.takeOff();
        p.hold(0.3);
        land(f, m.currentTarget()!, 1);
        wait(f, o, 1);
      }
      break;
    case 'ride':
      board(f, o);
      break;
    case 'tank':
    case 'chalk':
      tankOrder(f, o, o.kind.id === 'tank');
      break;
    case 'jets':
      land(f, m.currentTarget()!);
      wait(f, o, 600);
      break;
    case 'helis':
      for (let i = 0; i < 900 * 60 && !stamped(f, o); i += 30) {
        const at = m.currentTarget()!;
        if (Math.hypot(at.e - p.g.pos.e, at.n - p.g.pos.n) > 3 || p.g.mode !== Mode.Ground) land(f, at);
        wait(f, o, 0.5);
      }
      break;
    default:
      throw new Error(`not flown in free flight: ${key}`);
  }
  f.done = stamped(f, o);
  f.t = p.t;
  return f;
}
export { DT, WATCH };
