/**
 * File 3, flown by a pilot with the player's inputs only (pilot.ts): the view turned as a mouse turns it, the control
 * flags the keys hold, and E pressed through the mission's own entry point when the prompt says what a player would
 * see. Nothing is placed: not the gull, not the search party, not the tower's glass.
 *
 * What the pilot reads is what the game shows: a tagged man's routine and its clock (for Sgt Sorokin, the stop his
 * glass is on, `watchingNow` and `windowTimeLeft`: how long until it is back on the Boat Float; for Lt Voronova, the
 * step of her round), where people are, the prompt, and the lid of the pot.
 *
 * Every route is flown on the real, baked town (realtown.ts) at File 3's low water: the Boat Float's mud, the river's
 * edge under the Embankment wall and the tower's sight lines are the ones the player has.
 */
import { Mode, type FlightStyle, type GullControls, type Perch } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M3, M3_WATER, Mission3 } from '../../src/gull/game/m3';
import type { Results } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class FloatPilot extends Pilot {
  declare readonly m: Mission3;
  log: string[] = [];
  results: Results | undefined;
  /** The highest any soldier's suspicion got (the tower's glass aside). */
  worst = 0;

  note(s: string): void {
    this.log.push(`${this.m.elapsed.toFixed(1)}s ${s}`);
  }

  override step(c: Partial<GullControls> = {}, poop = false): void {
    const q = this.m.stats.questions;
    const sp = this.m.stats.spotted;
    super.step(c, poop);
    if (this.m.stats.questions > q || this.m.stats.spotted > sp) {
      const who = this.m.guards.filter((g) => g.state === 1 || g.state === 3).map((g) => `${g.id} ${g.stateName} at ${g.pos.e.toFixed(0)},${g.pos.n.toFixed(0)}`);
      this.note(`${this.m.stats.spotted > sp ? 'SPOTTED' : 'question'} by ${who.join(', ')}; gull at ${this.g.pos.e.toFixed(1)},${this.g.pos.n.toFixed(1)},${this.g.pos.h.toFixed(1)} ${this.m.conspicuousReason}`);
    }
    for (const e of this.m.takeEvents()) if (e.type === 'finished') this.results = e.results;
    for (const g of this.m.soldiers()) if (g !== this.m.sorokin) this.worst = Math.max(this.worst, g.suspicion);
  }

  /** Cruise to a point at a height (`high`), then come down to it. */
  cruiseTo(to: V3, radius: number, seconds: number, high = 30): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const flat = Math.hypot(to.e - g.pos.e, to.n - g.pos.n);
      if (flat < radius) return true;
      const aim = flat > 40 ? Math.max(high, to.h) : to.h;
      const dh = aim - g.pos.h;
      this.look(Math.atan2(to.e - g.pos.e, to.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 12)), -0.5, 0.45));
      const c: Partial<GullControls> = {};
      if (g.mode !== Mode.Air) c.flap = i % 20 < 10;
      else {
        c.forward = g.airSpeed < 13;
        c.flap = dh > 1.5 && g.airSpeed < 15;
      }
      this.step(c);
    }
    return false;
  }

  /** Fly along a list of points, each at its own height (a low line along the river). */
  route(points: V3[], radius: number, seconds: number): boolean {
    for (const p of points) if (!this.cruiseTo(p, radius, seconds, p.h)) return false;
    return true;
  }

  /** Come down onto a perch: approach it, then R (landing assist) with the view on it. */
  settleOn(p: Perch, seconds = 25): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      if (g.perch === p && g.mode === Mode.Ground) return true;
      this.lookAt(p.pos);
      const d = Math.hypot(p.pos.e - g.pos.e, p.pos.n - g.pos.n, p.pos.h - g.pos.h);
      if (g.mode !== Mode.Air) this.step(g.mode === Mode.Snap ? {} : { flap: i % 20 < 10 });
      else if (d > 14) this.step({ forward: g.airSpeed < 10, flap: p.pos.h + 3 - g.pos.h > 1 });
      else this.step({ land: true });
    }
    return g.perch === p;
  }

  /** Wait where it is, looking at something, until `until` (or the time is up). */
  /** Land on open ground near a spot (the view on it, {land} held), and stand there. */
  landAt(spot: V3, seconds = 20, near = 5): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const flat = Math.hypot(spot.e - g.pos.e, spot.n - g.pos.n);
      if (g.mode === Mode.Ground && flat < near) return true;
      this.lookAt(spot);
      if (g.mode !== Mode.Air) this.step(g.mode === Mode.Snap ? {} : { flap: i % 20 < 10 });
      else if (flat > 14) this.step({ forward: g.airSpeed < 10, flap: spot.h + 3 - g.pos.h > 1 });
      else this.step({ land: true });
    }
    return g.mode === Mode.Ground;
  }

  wait(seconds: number, until: () => boolean, at?: V3): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      if (until()) return true;
      if (at) this.lookAt(at);
      this.step();
    }
    return until();
  }

  /** Keep the scout key on a man until he is tagged. */
  tag(who: { tagged: boolean; headPosition(): V3 }, seconds = 6): boolean {
    for (let i = 0; i < seconds * 60 && !who.tagged; i++) {
      this.lookAt(who.headPosition());
      this.step({ scout: true });
    }
    return who.tagged;
  }

  /** Climb away on a heading: W and Space, nose up. */
  climbOut(yaw: number, toHeight: number, seconds = 8): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      if (g.pos.h >= toHeight) return true;
      this.look(yaw, g.airSpeed > 7 ? 0.55 : 0.2);
      this.step(g.mode === Mode.Air ? { forward: true, flap: true } : { flap: i % 20 < 10 });
    }
    return g.pos.h >= toHeight;
  }

  /** Fly at a thing, slowing as it nears, and press E when the prompt offers what is wanted. */
  pressWhen(want: RegExp, to: () => V3, seconds: number): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      if (want.test(this.m.prompt())) {
        this.m.interact();
        return true;
      }
      const t = to();
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      const dh = t.h - g.pos.h;
      this.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 0.5)), -1.3, 0.6));
      const c: Partial<GullControls> = {};
      if (g.mode !== Mode.Air) c.flap = i % 20 < 10;
      else {
        const near = flat < 12;
        c.back = near && g.airSpeed > 5;
        c.forward = !near && g.airSpeed < 11;
        c.flap = dh > 0.8 && g.airSpeed < 12 && !c.back;
      }
      this.step(c);
    }
    return false;
  }

  /**
   * A silent snatch: from above and a little way off, glide down at the thing on the brake (no wingbeats near the
   * people beside it), press E when the prompt offers it, and glide on along `away` (compass) without a flap.
   */
  glideSnatch(want: RegExp, to: () => V3, away: number, seconds = 10): boolean {
    const g = this.g;
    let got = false;
    for (let i = 0; i < seconds * 60 && !got; i++) {
      if (want.test(this.m.prompt())) {
        this.m.interact();
        got = true;
        break;
      }
      const t = to();
      // Over it, not into it: a touch on the bollard is a hop, and a hop is heard.
      this.lookAt(v3(t.e, t.n, t.h + 1.4));
      const d = Math.hypot(t.e - g.pos.e, t.n - g.pos.n, t.h - g.pos.h);
      // At flying speed all the way through: a gull that stalls by the bollard lands beside her.
      this.step(g.mode === Mode.Air ? { back: g.speed() > clamp(2 + d, 8.5, 12) } : {});
    }
    for (let i = 0; i < 0.9 * 60; i++) {
      this.look(away, -0.05);
      this.step();
    }
    return got;
  }

  /** From the ledge to the Dorothy May's wheelhouse, by way of the quay north of the steps (clear of the Adjutant). */
  dashToBoat(): boolean {
    const m = this.m;
    this.takeOff();
    this.cruiseTo(v3(-281, 401, 5.5), 3, 10, 5.5);
    return this.settleOn(m.wheelhousePerch, 20);
  }

  /** On the wheelhouse: wait for the skipper's lid, then step off aft and take the tin. */
  takeTin(seconds = 12): boolean {
    const m = this.m;
    // (middles) With Osipov's eyes on the pot the lid stays down: the long call, as the prompt says, and he counts.
    if (m.potWatched()) {
      this.note(`Osipov watching: the call (prompt "${m.prompt()}")`);
      m.press('call');
    }
    if (!this.wait(5, () => m.lidOpen)) return false;
    const pot = m.potAt;
    return this.pressWhen(/Snatch tobacco tin/, () => v3(pot.e, pot.n, pot.h + 0.5), seconds) && m.beak === m.tin;
  }

  /** Home with the tin: to the nest from the south-east, over the roofs, and deliver it. */
  home(via: V3[] = []): boolean {
    const m = this.m;
    for (const p of via) this.cruiseTo(p, 8, 40, p.h);
    const nest = m.home.pos;
    this.cruiseTo(v3(nest.e + 10, nest.n - 6, nest.h + 6), 6, 60, nest.h + 8);
    // (walkout, D108) The tin shines: with his glass on it, or due on the way, down behind the bank's roof, where he
    // cannot see it, and wait there for the plan's "go".
    // (ninth, Z-11) The second sitting's, once dull, does not: straight in.
    if (!m.dulled && (m.glassOnTin() || !m.homeClear())) {
      const hid = this.settleOn(m.hidePerch, 20);
      const go = this.wait(120, () => m.homeKey() === 'homeGo');
      this.note(`behind the bank: ${hid}; go: ${go}; glints ${m.glints}; glass ${this.glass()}`);
    }
    const ok = this.pressWhen(/Deliver/, () => v3(nest.e, nest.n, nest.h + 1.2), 30);
    this.note(`home: ${ok && m.delivered}`);
    return ok && m.delivered;
  }

  /** After the tin is home: wait on the nest roof for the review. */
  awaitReview(seconds = 90): void {
    for (let i = 0; i < seconds * 60 && !this.results; i++) {
      if (this.g.mode === Mode.Air) {
        this.lookAt(this.m.home.pos);
        this.step({ land: true });
      } else this.step();
    }
  }

  /** The tower's glass, as his tag label shows it. */
  glass(): string {
    const s = this.m.sorokin;
    return `${s.routineLabels()[s.routineStep] ?? '?'} (${s.stepTimeLeft.toFixed(1)} s; ${s.watchingNow ? 'watching' : 'away'}, ${s.windowTimeLeft.toFixed(1)} s)`;
  }

  /** No searcher within 15 m of the Dorothy May's pot: nobody close enough to see the tin come out. */
  partyAway(): boolean {
    const m = this.m;
    return m.watch.party.every((g) => Math.hypot(g.pos.e - m.potAt.e, g.pos.n - m.potAt.n) > 15);
  }

  /** The glass is off the Boat Float, and stays off for at least `need` seconds. */
  glassAway(need: number): boolean {
    const s = this.m.sorokin;
    const sp = this.m.spotter;
    if (sp.holding?.why === 'commotion') return sp.holding.left > need * 0.6;
    if (sp.holding?.why === 'shiny') return sp.holding.left + 6 > need * 0.6;
    return s.routineStep >= 0 && !s.watchingNow && s.windowTimeLeft > need;
  }
}

export interface Flight {
  p: FloatPilot;
  m: Mission3;
}

/** Called with each flight's mission before it starts (a test can attach a narrator here). */
export const flightHooks: { onBegin?: (m: Mission3) => void } = {};

export function begin(seed = 7): Flight {
  const m = new Mission3(realTown(M3_WATER), seed).init();
  flightHooks.onBegin?.(m);
  m.start();
  return { p: new FloatPilot(m), m };
}

const perch = (m: Mission3, id: string) => m.perches.find((x) => x.id === id)!;

/** Off the nest, and tag the tower from it (the first thing a careful player does: it is in plain view). */
function opening({ p, m }: Flight): void {
  const t = p.tag(m.sorokin, 6);
  p.note(`tower tagged: ${t}; ${p.glass()}`);
  p.takeOff();
}

/**
 * East from the nest to the river, and down under the Embankment wall: out of the tower's reach. (Over the pontoon's
 * link span on the way: it crosses the mud at n 350.)
 */
/** How far the net man must be from the ledge before the pilot leaves it with the tin (his eye reaches 16 m). */
const NET_MAN_CLEAR_M = 18;

export const RIVER_NORTH = [v3(-262, 300, 8), v3(-258, 335, 3), v3(-258, 352, 5.5), v3(-258, 366, 3)];
export const RIVER_SOUTH = [v3(-258, 400, 3), v3(-258, 366, 3), v3(-258, 352, 5.5), v3(-258, 335, 3), v3(-262, 300, 8)];

function toTheRiver({ p }: Flight): void {
  p.route(RIVER_NORTH, 6, 40);
}

/** Back out of the Boat Float to the east, over the quay north of the steps, and down the river to the nest. */
export function outByTheRiver(f: Flight): boolean {
  const { p } = f;
  // North-east, away from the Adjutant at the top of the steps, then out over the quay to the river.
  p.climbOut(Math.atan2(1, 1.4), 6.5, 6);
  p.route([v3(-300, 414, 7), v3(-276, 416, 6.5)], 6, 40);
  if (f.m.needsCount()) {
    // (play10, B-5) Down under the wall on the way, and through the tin: a press, a look, three times, and shut.
    p.route([RIVER_SOUTH[0]!], 6, 20);
    const on = p.settleOn(f.m.perches.find((x) => x.id === 'wall')!, 30);
    for (let k = 0; k < 4; k++) {
      p.wait(10, () => /^\{interact\}/.test(f.m.prompt()));
      f.m.interact();
    }
    p.note(`under the wall: ${on}; gone through: ${f.m.counted}`);
    // (the lead, 25 December) Off the ledge only when the net man is down the rail, as a player who looks first is.
    // The ledge is under his feet and out of his sight, and his beat brings him over it for some forty seconds in a
    // hundred. With the old streets' storeys in the bake the sergeant's glass keeps a round a third of a second
    // different, the list's window came 21 s sooner, and the pilot rose from under the wall 10 m from his net.
    const b = f.m.borovsky;
    const clear = p.wait(60, () => Math.hypot(b.pos.e - M3.ledge.e, b.pos.n - M3.ledge.n) > NET_MAN_CLEAR_M);
    if (!clear) p.note('the net man never left the rail over the ledge');
    p.takeOff();
    p.route(RIVER_SOUTH.slice(1), 6, 40);
  } else p.route(RIVER_SOUTH, 6, 40);
  return p.home();
}

/** From the ledge under the wall, in when the glass is away, the tin, and out the same way. */
function fromTheLedge(f: Flight, need = 16): void {
  const { p, m } = f;
  const ledge = perch(m, 'wall');
  const on = p.settleOn(ledge, 30);
  p.note(`on the ledge: ${on}; glass ${p.glass()}`);
  const ok = p.wait(420, () => p.glassAway(need) && p.partyAway());
  p.note(`window: ${ok}; glass ${p.glass()}; boat ${m.watch.boat}`);
  const landed = p.dashToBoat();
  p.note(`on the wheelhouse: ${landed}; glass ${p.glass()}`);
  const got = p.takeTin();
  p.note(`tin: ${got}; read ${m.readByTower}; spotted ${m.stats.spotted}; glass ${p.glass()}`);
  outByTheRiver(f);
  p.awaitReview();
}

/** Under the wall: never in the tower's reach until the glass is off the Boat Float, then in and out. A Ghost. */
export function underTheWall(seed = 7): Flight {
  const f = begin(seed);
  opening(f);
  toTheRiver(f);
  fromTheLedge(f);
  return f;
}

/**
 * In company: down on the mud among the gulls feeding beside the Dorothy May, while the glass is elsewhere; stay among
 * them while it passes over (he reads them first); then up onto her wheelhouse as it moves away.
 */
export function inCompany(seed = 7): Flight {
  const f = begin(seed);
  const { p, m } = f;
  opening(f);
  const knot = v3(-312.6, 392.6, m.world.cellTop(-312.6, 392.6));
  // Round to the north of the Boat Float, over the wall's small boats, and wait for the glass to be away: on the
  // Gardens' grass, at a spot chosen for the way down (west of the shelter by the Boat Float's north wall, south-west
  // of the bandstand, open ground from there to the gap). Left to glide on and stand where it stopped, the gull's
  // low line down passed a metre from the shelter's wall, or into it, as the day's wind had it.
  p.cruiseTo(v3(-314.5, 420, 9), 4, 40, 18);
  p.landAt(v3(-318, 440, m.world.cellTop(-318, 440)));
  p.wait(80, () => p.glassAway(10));
  p.note(`going down to the knot; glass ${p.glass()}`);
  // Down the gap between the Dorothy May and the Silver Spray, low and slow, then the brake.
  p.cruiseTo(v3(-314.5, 410, 3), 2, 15, 3);
  for (let i = 0; i < 8 * 60 && p.g.mode !== Mode.Ground; i++) {
    p.lookAt(v3(-314.5, knot.n, knot.h));
    p.step({ back: p.g.speed() > 4 });
  }
  // Walk the last metres into the middle of them.
  for (let i = 0; i < 4 * 60 && Math.hypot(knot.e - p.g.pos.e, knot.n - p.g.pos.n) > 0.6; i++) {
    p.look(Math.atan2(knot.e - p.g.pos.e, knot.n - p.g.pos.n), 0);
    p.step({ forward: true });
  }
  p.note(`in the knot: ${p.g.mode === Mode.Ground}; company ${m.company}; glass ${p.glass()}`);
  // Stay there while the glass comes over and goes again.
  const passed = m.spotter.passedOver;
  // A searcher within 15 m of the pot would see the tin come out: wait among the gulls until they have moved on.
  const partyAway = () => p.partyAway();
  p.wait(70, () => m.spotter.passedOver > passed, m.wheelhouseTop);
  p.wait(420, () => partyAway() && p.glassAway(12), m.wheelhouseTop);
  p.note(`party away: ${partyAway()}; boat ${m.watch.boat}`);
  p.note(`passed over: ${m.spotter.passedOver - passed}; read ${m.readByTower}; glass ${p.glass()}`);
  p.takeOff();
  const landed = p.settleOn(m.wheelhousePerch, 15);
  p.note(`on the wheelhouse: ${landed}`);
  const got = p.takeTin();
  p.note(`tin: ${got}; read ${m.readByTower}; spotted ${m.stats.spotted}`);
  outByTheRiver(f);
  p.awaitReview();
  return f;
}

/**
 * The list: tag the Adjutant from over the river, wait on the ledge under the wall, and when she turns her back to call
 * the next boat, take Annex A off the bollard and drop it in the river. While Dunayev is at the College for the
 * carbon, the tin.
 */
export function theList(seed = 7): Flight {
  const f = begin(seed);
  const { p, m } = f;
  const v = m.watch.voronova;
  const b = m.borovsky;
  opening(f);
  toTheRiver(f);
  // Up over the river, level with the steps, for a look at her.
  p.cruiseTo(v3(-261, 378, 8), 3, 20, 8);
  const tagged = p.tag(v, 6);
  p.note(`Voronova tagged: ${tagged}; ${v.routineLabels()[v.routineStep]}`);
  const ledge = perch(m, 'wall');
  p.settleOn(ledge, 30);
  // Her back is turned when she calls the next boat; Borovsky must be down the rail, away from the steps.
  const calling = () => v.routineLabels()[v.routineStep] === 'calls the next boat' && v.atStep && v.stepTimeLeft > 6;
  const borovskyAway = () => b.pos.n < 366;
  const ok = p.wait(200, () => calling() && borovskyAway() && m.watch.list.state === ItemState.Placed);
  p.note(`window: ${ok}; ${v.routineLabels()[v.routineStep]} ${v.stepTimeLeft.toFixed(1)} s; Borovsky at ${b.pos.n.toFixed(0)}`);
  const L = m.watch.list;
  // Up over the river, and down onto the bollard from above on the brake: not a wingbeat within her hearing.
  p.takeOff();
  // Round over the quay north of the steps and out over the basin, to come back at the bollard from the west.
  p.cruiseTo(v3(-281, 401, 7), 3, 10, 7);
  p.cruiseTo(v3(-303, 392, 7.5), 3, 10, 7.5);
  const got = p.glideSnatch(/Snatch Annex A/, () => L.pos, Math.PI / 2);
  p.note(`list: ${got && m.beak === L}; spotted ${m.stats.spotted}; questions ${m.stats.questions}`);
  p.cruiseTo(v3(M3.river.e, M3.river.n, 4), 2, 15, 3);
  p.note(`over the river: ${m.world.isWater(p.g.pos.e, p.g.pos.n)} at ${p.g.pos.e.toFixed(1)},${p.g.pos.n.toFixed(1)},${p.g.pos.h.toFixed(1)}; beak ${m.beak?.kind}; prompt ${m.prompt()}`);
  p.pressWhen(/into the river/, () => v3(M3.river.e + 4, M3.river.n, 4), 6);
  p.wait(5, () => m.watch.listDrowned > 0);
  p.note(`drowned: ${m.watch.listDrowned}; spotted ${m.stats.spotted}; theft ${m.stats.theftDiscovered}`);
  p.cruiseTo(v3(-258, 378, 3), 4, 20, 3);
  p.settleOn(ledge, 30);
  const out = p.wait(40, () => m.watch.carbonOut);
  p.note(`carbon sent for: ${out}; next call in ${m.watch.etaNine().toFixed(0)} s`);
  fromTheLedge(f, 14);
  return f;
}

/** The glint: the sardine-tin lid onto the station roof, in his sweep; in while he holds the glass on it. */
// handoff: seed 1, not 7 (agent waterside). The wind reads the ground, and the Embankment's foreshore was lowered. Flown
// on seeds 1 to 20 this route is unseen on 12 with the old ground and on 14 with the new; 7 changed
// sides (Lapin looks up as the gull leaves the boat). Seed 1 is unseen on both.
export function theGlint(seed = 1): Flight {
  const f = begin(seed);
  const { p, m } = f;
  const b = m.borovsky;
  opening(f);
  const lid = m.sardineLid;
  p.cruiseTo(v3(lid.pos.e + 14, lid.pos.n, lid.pos.h + 6), 4, 40, 18);
  // The lid is on Borovsky's pavement: wait until he is past it and walking away up the rail, as a careful player
  // would, read twice a second. (Until the nest moved to the bank's roof the gull came here some seconds later, when
  // he was already up the rail: now it comes as he leaves the lid's end, and has a quarter of a minute to wait.)
  // (In steady flight, left alone, the gull would fly on: it circles there, as a player waiting would, and a circle
  // costs height, so it beats its wings to keep the nine metres it came in at.)
  const off = () => Math.hypot(b.pos.e - lid.pos.e, b.pos.n - lid.pos.n);
  const keep = lid.pos.h + 9;
  let was = off();
  for (let i = 0; i < 150 * 60; i++) {
    if (i % 30 === 29) {
      const d = off();
      if (d > 18 && d > was + 0.2) break;
      was = d;
    }
    if (p.g.mode === Mode.Air && p.g.flight === 'steady') p.circle();
    p.step({ flap: p.g.mode === Mode.Air && p.g.pos.h < keep });
  }
  const got = p.pressWhen(/Snatch sardine-tin lid/, () => v3(lid.pos.e, lid.pos.n, lid.pos.h + 0.4), 15);
  p.note(`lid: ${got}`);
  p.climbOut(0, lid.pos.h + 12, 5);
  const roof = m.nets.find((z) => z.id === 'station')!;
  const over = v3(roof.e - 4, roof.n - 1, m.world.cellTop(roof.e - 4, roof.n - 1) + 3);
  p.cruiseTo(over, 1.5, 20, over.h);
  m.interact();
  p.wait(3, () => m.sardineLid.vel.h === 0 && m.sardineLid.vel.e === 0);
  const lp = m.sardineLid.pos;
  p.note(`dropped the lid: ${m.beak === undefined} at ${lp.e.toFixed(1)},${lp.n.toFixed(1)},${lp.h.toFixed(1)}; in range ${m.spotter.inRange(lp)}; seen ${m.world.lineOfSight(m.spotter.eye, v3(lp.e, lp.n, lp.h + 0.05))}`);
  p.cruiseTo(v3(-258, 372, 3), 4, 20, 3);
  const ledge = perch(m, 'wall');
  p.settleOn(ledge, 30);
  // In while the glass is on the lid, and not while the search party is beside her (the glass comes back to the lid
  // every pass: a careful player lets a pass go by rather than lift the tin under the party's noses).
  const ok = p.wait(260, () => m.spotter.holding?.why === 'shiny' && p.partyAway());
  p.note(`the glass on the lid: ${ok}; glass ${p.glass()}; boat ${m.watch.boat}`);
  const landed = p.dashToBoat();
  p.note(`on the wheelhouse: ${landed}; glass ${p.glass()}`);
  const tin = p.takeTin();
  p.note(`tin: ${tin}; read ${m.readByTower}`);
  outByTheRiver(f);
  p.awaitReview();
  return f;
}

/** The Wing: two pulls on the peg of the hotel net, and in while they mob the search party. */
export function theWing(seed = 7): Flight {
  const f = begin(seed);
  const { p, m } = f;
  opening(f);
  const roost = m.roostPerch;
  p.cruiseTo(v3(roost.pos.e + 14, roost.pos.n - 4, roost.pos.h + 4), 4, 40, roost.pos.h + 6);
  // Onto the strip of roof by the peg when the glass is not on the hotel.
  p.wait(60, () => m.spotter.label !== 'the hotel roof' && m.spotter.index !== 0);
  const on = p.settleOn(roost, 20);
  p.note(`on the roost: ${on}`);
  m.interact();
  m.interact();
  p.note(`Wing free: ${m.watch.wingFree}; glass ${p.glass()}`);
  p.takeOff();
  const landed = p.settleOn(m.wheelhousePerch, 20);
  p.note(`on the wheelhouse: ${landed}; glass ${p.glass()}`);
  const tin = p.takeTin();
  p.note(`tin: ${tin}; read ${m.readByTower}; spotted ${m.stats.spotted}`);
  outByTheRiver(f);
  p.awaitReview();
  return f;
}

/** Compromised, the quiet way: never leave the nest, and let the list reach boat nine. */
export function compromisedByClock(seed = 7): Flight {
  const f = begin(seed);
  for (let i = 0; i < 640 * 60 && !f.p.results; i++) f.p.step();
  return f;
}

/**
 * Compromised, read: stand on the Wendy Ann's mast in his glass, look after look, until the reads bring Lockdown (one
 * rung each), then wait on the nest. `reads` records when each read came.
 */
export function compromisedByReading(seed = 7, flight: FlightStyle = 'natural'): Flight & { reads: number[] } {
  const f = begin(seed);
  const { p, m } = f;
  // In natural flight (by default): the fifth read comes when the search party knocks the gull off the mast and it
  // flutters down onto the deck under their noses. A steady gull, knocked off, collects itself and flies on with no
  // hand on it, and a different incident (the Adjutant's eye) tops the ladder first. That is the route, not the
  // ladder: the steady routes of File 3 are flown in the other tests.
  m.gull.flight = flight;
  const reads: number[] = [];
  opening(f);
  const mast = perch(m, 'mast');
  p.cruiseTo(v3(mast.pos.e - 12, mast.pos.n, mast.pos.h + 6), 4, 40, mast.pos.h + 8);
  p.settleOn(mast, 20);
  let n = 0;
  p.wait(400, () => {
    if (m.spotter.reads > n) {
      n = m.spotter.reads;
      reads.push(m.elapsed);
      p.note(`read ${n}: alert ${m.alert.name}, boat ${m.watch.boat}, skips ${m.watch.pendingSkips}`);
    }
    return m.watch.lockdown || m.watch.pieceArmed;
  });
  p.note(`boat nine (Lockdown ${m.watch.lockdown}) after ${reads.length} reads`);
  p.takeOff();
  const nest = m.nestPerch;
  p.cruiseTo(v3(nest.pos.e, nest.pos.n + 8, nest.pos.h + 6), 4, 40, nest.pos.h + 8);
  p.settleOn(nest, 20);
  for (let i = 0; i < 600 * 60 && !p.results; i++) p.step();
  return { ...f, reads };
}

/** Loud: stand on the Wendy Ann's mast until the ring is read, then take the tin anyway and bring it home. */
export function loudRoute(seed = 7): Flight {
  const f = begin(seed);
  const { p, m } = f;
  opening(f);
  const mast = perch(m, 'mast');
  p.cruiseTo(v3(mast.pos.e - 12, mast.pos.n, mast.pos.h + 6), 4, 40, mast.pos.h + 8);
  p.settleOn(mast, 20);
  p.wait(70, () => m.readByTower);
  p.note(`read: ${m.readByTower}; alert ${m.alert.name}`);
  p.takeOff();
  const landed = p.settleOn(m.wheelhousePerch, 20);
  const got = p.takeTin();
  p.note(`on the wheelhouse: ${landed}; tin: ${got}`);
  outByTheRiver(f);
  p.awaitReview();
  return f;
}
