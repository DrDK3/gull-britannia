/**
 * File 6, flown and walked by a pilot with the player's inputs only (pilot.ts): the view turned as a mouse turns it,
 * the control flags the keys hold, and E, G and the drop pressed through the mission's own entry points. Nothing is
 * placed: not the gull, not the boat, not the ferry, not Mrs Wimbush.
 *
 * What the pilot reads is what the game shows: the HUD's clocks, the Colonel's head (his tell, and his doze), who faces
 * whom in the queue (their labelled rounds), where the searchlight points (the beam is drawn), the prompt. Everything
 * is flown on the real, baked town in the rising gale.
 */
import { Mode, type GullControls, type Perch } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M6_WATER, Mission6, PAV, PAV_FLOOR, PAV_PLAN } from '../../src/gull/game/m6';
import { M6, T_BROADCAST } from '../../src/gull/game/m6route';
import type { Results } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Coming down a gale to turn back into it (`landInto` with `carry`): over the ground faster than this (m/s), the pilot turns early. */
const TURN_CARRY_FROM = 14;

export class NightPilot extends Pilot {
  declare readonly m: Mission6;
  log: string[] = [];
  results: Results | undefined;
  /** Print the log as it goes (debugging). */
  loud = false;

  note(s: string): void {
    const g = this.g.pos;
    const line = `${this.m.elapsed.toFixed(1)}s (${g.e.toFixed(1)},${g.n.toFixed(1)},${g.h.toFixed(2)}) ${this.g.modeName()} ${s}`;
    this.log.push(line);
    if (this.loud) console.log(line);
  }

  override step(c: Partial<GullControls> = {}, poop = false): void {
    const q = this.m.stats.questions;
    const sp = this.m.stats.spotted;
    super.step(c, poop);
    if (this.m.stats.questions > q || this.m.stats.spotted > sp) {
      const who = this.m.guards.filter((g) => g.state === 1 || g.state === 3).map((g) => `${g.id} ${g.stateName}`);
      this.note(`${this.m.stats.spotted > sp ? 'SPOTTED' : 'question'} by ${who.join(', ') || 'the light'}; ${this.m.conspicuousReason}; alert ${this.m.alert.name}`);
    }
    for (const e of this.m.takeEvents()) {
      if (e.type === 'finished') this.results = e.results;
      if (this.loud && (e.type === 'radio' || e.type === 'banner')) this.note(`[${e.type}] ${(e as { text: string }).text}`);
    }
  }

  /** Wait (looking at something, if given) until `until`, or the time is up. */
  wait(seconds: number, until: () => boolean, look?: () => V3): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      if (until()) return true;
      if (look && this.g.mode !== Mode.Air) this.lookAt(look());
      this.step();
    }
    return until();
  }

  /** Press E when the prompt offers what is wanted. */
  press(want: RegExp): boolean {
    if (!want.test(this.m.prompt())) return false;
    this.m.interact();
    this.step();
    return true;
  }

  /**
   * Cruise towards a (moving) point at its height (plus `above`), until within `radius` in plan. `cruise`: the airspeed
   * it keeps (Infinity: flap hard all the way, as a player does into a gale).
   */
  chase(to: () => V3, above: number, radius: number, seconds: number, cruise = 13): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const t = to();
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      if (flat < radius && g.mode === Mode.Air) return true;
      const dh = Math.max(t.h + above, this.clearance((t.e - g.pos.e) / Math.max(flat, 1e-3), (t.n - g.pos.n) / Math.max(flat, 1e-3), Math.min(flat, 30)) + 2.5) - g.pos.h;
      // On a long leg it sets its climb (in steady flight, a view a little further up or down than the climb it
      // wants, gull.ts); close in it looks at the spot.
      const pitch = clamp(Math.atan2(dh, Math.max(flat, 10)), -0.5, 0.45);
      if (flat > 20) this.fly(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), pitch);
      else this.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), pitch);
      const c: Partial<GullControls> = {};
      if (g.mode !== Mode.Air) c.flap = i % 20 < 10;
      else {
        c.forward = g.airSpeed < cruise;
        // (A steady gull holds its height between wingbeats rather than sinking: it needs them a little sooner.)
        c.flap = dh > (g.flight === 'steady' ? 0.3 : 1) && (cruise === Infinity || g.airSpeed < cruise + 2);
      }
      this.step(c);
    }
    return false;
  }

  /**
   * Into the wind over the land: flap hard, a few metres over whatever is ahead (the lee and the slope's lift), and up
   * to the target's height only for the last stretch.
   */
  hugTo(to: V3, radius: number, seconds: number, over = 3.5): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const flat = Math.hypot(to.e - g.pos.e, to.n - g.pos.n);
      if (flat < radius && g.mode === Mode.Air) return true;
      const de = (to.e - g.pos.e) / Math.max(flat, 1e-3);
      const dn = (to.n - g.pos.n) / Math.max(flat, 1e-3);
      const ground = Math.max(this.clearance(de, dn, Math.min(flat, 25)), this.m.world.cellTop(g.pos.e, g.pos.n), this.m.world.waterLevel);
      const want = flat < 30 ? Math.max(to.h, ground + over) : ground + over;
      const dh = want - g.pos.h;
      this.look(Math.atan2(to.e - g.pos.e, to.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 10)), -0.4, 0.5));
      if (g.mode !== Mode.Air) this.step({ flap: i % 20 < 10 });
      else this.step({ forward: true, flap: dh > 0.8 });
    }
    return false;
  }

  /** A leg low over the water through waypoints (the upwind way in a gale): each at `low` metres over the river. */
  lowRoute(points: { e: number; n: number }[], low: number, seconds: number): boolean {
    const wl = this.m.world.waterLevel;
    const t0 = this.m.elapsed;
    for (const p of points) {
      const left = seconds - (this.m.elapsed - t0);
      if (left <= 0 || !this.chase(() => v3(p.e, p.n, wl + low), 0, 14, left, Infinity)) return false;
    }
    return true;
  }

  /** Come down onto a perch that may be moving: the landing assist with the view on it. `hug`: up to it low, into the wind. */
  settleOn(p: Perch, seconds = 25, above = 5, hug = false): boolean {
    const g = this.g;
    if (hug ? !this.hugTo(v3(p.pos.e, p.pos.n, p.pos.h + above), 10, seconds) : !this.chase(() => p.pos, above, 14, seconds)) return false;
    for (let i = 0; i < 15 * 60; i++) {
      if (g.perch === p && g.mode === Mode.Ground) return true;
      this.lookAt(p.pos);
      if (g.mode === Mode.Air) this.step({ land: true });
      else if (g.mode === Mode.Snap) this.step();
      else this.step({ flap: i % 30 < 10 });
    }
    return g.perch === p;
  }

  /**
   * Land on a perch as a gull does in a gale: down the wind to a point beyond it, low, and back up into the wind onto
   * it. `carry`: with the gale right behind it (the run down the river to the castle), it starts the turn early by
   * this many seconds of its speed over the ground above TURN_CARRY_FROM.
   */
  landInto(p: Perch, seconds = 120, beyond = 22, carry = 0): boolean {
    const w = this.m.world.windSpec;
    const to = w ? ((w.fromDeg + 180) * Math.PI) / 180 : 0;
    const down = v3(p.pos.e + Math.sin(to) * beyond, p.pos.n + Math.cos(to) * beyond, p.pos.h + 2);
    const t0 = this.m.elapsed;
    const g = this.g;
    // With a gale behind it, the turn back into the wind carries a gull on (some 30 m at 35 m/s over the ground): it
    // starts its turn early by what it will be carried, or it is left clawing back up a wind it can barely make
    // ground into. (Until December 2026 the wings' drag at speed was half what it should be, and it clawed back.)
    for (;;) {
      if (this.m.elapsed - t0 >= seconds) return false;
      const d = Math.hypot(down.e - g.pos.e, down.n - g.pos.n);
      const closing = (g.vel.e * (down.e - g.pos.e) + g.vel.n * (down.n - g.pos.n)) / Math.max(d, 1e-3);
      if (this.chase(() => down, 0, 8 + Math.max(0, closing - TURN_CARRY_FROM) * carry, 1 / 60, Infinity)) break;
    }
    return this.settleOn(p, Math.max(10, seconds - (this.m.elapsed - t0)), 1.5, true);
  }

  /** Come down onto a spot: the landing assist with the view on it, then walk the rest. */
  settleAt(spot: () => V3, seconds = 25, above = 4): boolean {
    const g = this.g;
    if (!this.chase(spot, above, 3, seconds)) return false;
    for (let i = 0; i < 15 * 60; i++) {
      const s = spot();
      if (g.mode === Mode.Ground && Math.hypot(s.e - g.pos.e, s.n - g.pos.n) < 1.0) return true;
      this.lookAt(s);
      if (g.mode === Mode.Air) this.step({ land: true, back: Math.hypot(s.e - g.pos.e, s.n - g.pos.n) < 3 });
      else if (g.mode === Mode.Snap) this.step();
      else if (Math.hypot(s.e - g.pos.e, s.n - g.pos.n) < 4) return this.walkTo(spot, 0.6, 8);
      else this.step({ flap: i % 30 < 10 });
    }
    return false;
  }

  /** Walk to a point (that may be moving with a deck). */
  walkTo(spot: () => V3, near: number, seconds: number): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const s = spot();
      const d = Math.hypot(s.e - g.pos.e, s.n - g.pos.n);
      if (d < near && g.mode === Mode.Ground) return true;
      const want = Math.atan2(s.e - g.pos.e, s.n - g.pos.n);
      this.look(want, -0.2);
      this.step({ forward: g.mode === Mode.Ground && Math.abs(wrap(want - g.yaw)) < 0.6 });
    }
    return false;
  }

  /** Face a point on the ground (turning on the spot). */
  face(p: V3, seconds = 1): void {
    for (let i = 0; i < seconds * 60; i++) {
      this.lookAt(v3(p.e, p.n, this.g.pos.h));
      this.step();
    }
  }

  /** Hang over a (moving) point and let a drop go when the marker is on it. */
  dropOn(target: () => V3, above: number, seconds: number, cruise = Infinity, moving = false): boolean {
    const g = this.g;
    const hits = this.m.stats.hits;
    if (!this.chase(target, above, 10, seconds, cruise)) return false;
    for (let i = 0; i < seconds * 60; i++) {
      if (this.m.stats.hits > hits) return true;
      const t = target();
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      const dh = t.h + above - g.pos.h;
      this.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 10)), -0.35, 0.35));
      const pred = this.m.dropPrediction();
      const along = (t.e - g.pos.e) * Math.sin(g.yaw) + (t.n - g.pos.n) * Math.cos(g.yaw);
      if (moving) this.step({ forward: flat > 8 && g.airSpeed < 12, back: flat < 4, flap: dh > 1 }, !!pred?.onTarget);
      else this.step({ forward: along > 3, back: along < 1, flap: dh > 1 }, !!pred?.onTarget);
    }
    return this.m.stats.hits > hits;
  }
}

export interface Flight {
  m: Mission6;
  p: NightPilot;
}

export function fresh(seed = 1967, loud = false): Flight {
  const m = new Mission6(realTown(M6_WATER), seed).init();
  m.start();
  const p = new NightPilot(m);
  p.loud = loud;
  return { m, p };
}

export const perch = (m: Mission6, id: string) => m.perches.find((x) => x.id === id)!;

export function fail(p: NightPilot, why: string): false {
  p.note(`FAILED: ${why}`);
  return false;
}

/** A point at the College in the pavilion's own terms (a: east, c: south), at a height. */
const pav = (a: number, c: number, h: number) => {
  const q = PAV.at(a, c);
  return v3(q.e, q.n, h);
};

/** From the nest up to the College against the wind: low over the river, then up the hill to the roof over his window. */
export function toTheCollege(f: Flight, perchId = 'window'): boolean {
  const { m, p } = f;
  if (!p.takeOff()) return fail(p, 'no take-off');
  // Upwind: low along the river to below the College, then up the hillside (the slope's lift helps).
  if (!p.lowRoute([{ e: -215, n: 500 }, { e: -212, n: 800 }, { e: -228, n: 965 }], 3, 240)) return fail(p, 'not up the river');
  p.note('below the College');
  if (!p.settleOn(perch(m, perchId), 150, 3, true)) return fail(p, `not on ${perchId}`);
  p.note(`on ${perchId}`);
  return true;
}

/** The doze: on the roof over his window, wait for his head to drop; down to the terrace, in, two pulls, out. */
export function theDoze(f: Flight): boolean {
  const { m, p } = f;
  if (!toTheCollege(f)) return false;
  // Wait for the start of a doze, with the orderly at the College door.
  if (!p.wait(120, () => m.asleep && m.grushkov.stepTimeLeft > 12 && m.orderly.routineStep === 0 && m.orderly.stepTimeLeft > 14)) return fail(p, 'he never dozed');
  p.note('his head drops');
  return inAtTheWindow(f);
}

/** Down off the roof's edge to the terrace by his window, in, the paperweight, the warrant, and out. */
export function inAtTheWindow(f: Flight): boolean {
  const { m, p } = f;
  const L = PAV_PLAN;
  const wc = (L.window.c0 + L.window.c1) / 2;
  if (!p.walkTo(() => pav(3.6, wc + 0.2, PAV_FLOOR), 0.4, 8)) return fail(p, 'not along the terrace');
  if (!p.walkTo(() => pav(2.35, wc - 0.1, PAV_FLOOR), 0.35, 6)) return fail(p, 'not in at the window');
  p.face(m.warrant.pos, 0.4);
  for (let k = 0; k < 2 && m.beak !== m.warrant; k++) {
    if (!p.wait(1, () => /Snatch|Knocked|warrant/i.test(m.prompt()))) return fail(p, `no prompt at the tray: ${m.prompt()}`);
    m.interact();
    p.hold(0.3);
  }
  if (m.beak !== m.warrant) return fail(p, `no warrant in the beak (${m.warrant.state})`);
  p.note(`warrant (${m.warrantHow})`);
  // Out onto the terrace and off over the balustrade.
  if (!p.walkTo(() => pav(4.4, wc, PAV_FLOOR), 0.5, 6)) return fail(p, 'not back out');
  p.face(pav(30, wc, PAV_FLOOR), 0.3);
  if (!p.takeOff()) return fail(p, 'no take-off from the terrace');
  return true;
}

/** Off the roof's front edge: walk off it and drop onto the terrace below. */
export function stepDown(f: Flight): boolean {
  const { m, p } = f;
  const g = p.g;
  p.face(pav(30, PAV.local(g.pos).c, g.pos.h), 0.5);
  for (let i = 0; i < 6 * 60 && !(g.mode === Mode.Ground && g.pos.h < PAV_FLOOR + 0.6); i++) {
    if (g.mode === Mode.Air) p.step({ land: true, back: true });
    else p.step({ forward: g.mode === Mode.Ground });
  }
  if (!(g.mode === Mode.Ground && Math.abs(g.pos.h - PAV_FLOOR - 0.3) < 0.4)) return fail(p, `not down on the terrace (${g.modeName()}, h ${g.pos.h.toFixed(2)})`);
  p.note('down on the terrace');
  void m;
  return true;
}

/** Ask the Adjutant: tag her from her roof, call at her window, and take the warrant from her frame. */
export function askVoronova(f: Flight): boolean {
  const { m, p } = f;
  if (!toTheCollege(f, 'voronova')) return false;
  // Scout her through the window: from the terrace in front of it.
  const L = PAV_PLAN;
  const wc = (L.window2.c0 + L.window2.c1) / 2;
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleAt(() => pav(4.4, wc - 0.4, PAV_FLOOR), 20, 1.5)) return fail(p, 'not on her terrace');
  if (!p.walkTo(() => pav(3.7, wc, PAV_FLOOR), 0.3, 6)) return fail(p, 'not in front of her window');
  for (let i = 0; i < 4 * 60 && !m.voronova.tagged; i++) {
    p.lookAt(v3(m.voronova.pos.e, m.voronova.pos.n, m.voronova.pos.h + 1.4));
    p.step({ scout: true });
  }
  if (!m.voronova.tagged) return fail(p, 'could not tag her');
  p.note('Voronova tagged');
  // Back up onto the roof over her window and call.
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'voronova'), 30, 2.5)) return fail(p, 'not back on her roof');
  m.press('signal');
  p.step();
  if (!m.hasPlayed('m6.voronova_window')) return fail(p, 'she did not come');
  if (!p.wait(40, () => m.warrant.state === ItemState.Placed && m.warrantHow === 'asked')) return fail(p, 'the warrant never pinned');
  p.note('warrant pinned on her frame');
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleAt(() => v3(m.warrant.pos.e + 0.5 * Math.sin(PAV.yaw), m.warrant.pos.n + 0.5 * Math.cos(PAV.yaw), PAV_FLOOR), 20, 1.5)) return fail(p, 'not by her window');
  p.face(m.warrant.pos, 0.4);
  if (!p.wait(2, () => /Snatch|warrant/i.test(m.prompt()))) return fail(p, `no prompt at her frame: ${m.prompt()}`);
  m.interact();
  p.step();
  if (m.beak !== m.warrant) return fail(p, 'no warrant');
  p.note('warrant (asked)');
  p.face(pav(30, wc, PAV_FLOOR), 0.3);
  return p.takeOff() || fail(p, 'no take-off');
}

/** The tea: from the balustrade's end, a drop in the orderly's pot as he comes along; the Colonel goes out to shout. */
export function theTea(f: Flight): boolean {
  const { m, p } = f;
  if (!toTheCollege(f, 'pavilion:roof')) return false;
  // He waits at the College door with the pot on its tray: off the roof, over him, and a drop in it.
  const g = p.g;
  if (!p.wait(150, () => m.orderly.routineStep === 0 && m.orderly.atStep && m.orderly.stepTimeLeft > 20)) return fail(p, 'no tea');
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.dropOn(() => m.orderly.handPosition(), 5, 40)) return fail(p, `missed the pot (drops ${m.stats.drops}, gull ${JSON.stringify(PAV.local(g.pos))})`);
  p.note('tea hit');
  if (!p.wait(8, () => m.grushkov.distractionKind() === 'shout')) return fail(p, 'the Colonel did not go out');
  // Round and in while he shouts at the far end of the terrace.
  if (!p.wait(10, () => m.grushkov.isBusy())) return fail(p, 'the Colonel not busy');
  p.note('the Colonel is shouting');
  const L = PAV_PLAN;
  const wc = (L.window.c0 + L.window.c1) / 2;
  if (!p.landInto(perch(m, 'window'), 40, 14)) return fail(p, 'not down on the terrace');
  if (!p.walkTo(() => pav(3.6, wc, PAV_FLOOR), 0.4, 8)) return fail(p, 'not along the terrace');
  if (!p.walkTo(() => pav(2.35, wc - 0.1, PAV_FLOOR), 0.35, 6)) return fail(p, 'not in at the window');
  p.face(m.warrant.pos, 0.4);
  for (let k = 0; k < 2 && m.beak !== m.warrant; k++) {
    if (!p.wait(1, () => /Snatch|Knocked|warrant/i.test(m.prompt()))) return fail(p, `no prompt at the tray: ${m.prompt()}`);
    m.interact();
    p.hold(0.3);
  }
  if (m.beak !== m.warrant) return fail(p, 'no warrant');
  p.note(`warrant (${m.warrantHow})`);
  if (!p.walkTo(() => pav(4.4, wc, PAV_FLOOR), 0.5, 6)) return fail(p, 'not back out');
  p.face(pav(30, wc, PAV_FLOOR), 0.3);
  return p.takeOff() || fail(p, 'no take-off');
}

/**
 * Downwind to the pontoon with the warrant: wait on the Dorothy May's wheelhouse until the corporal has his head in a
 * ticket and Borovsky is about to turn to the river; onto the rail in front of him; when he faces it, into his hand.
 */
export function intoHisHand(f: Flight): boolean {
  const { m, p } = f;
  if (m.beak !== m.warrant) return fail(p, 'no warrant to give');
  if (!p.landInto(perch(m, 'dorothy:wheelhouse'), 150)) return fail(p, 'not on the Dorothy May');
  p.note('waiting on the Dorothy May');
  // (V-11) The cue the lesson names: the corporal's head goes down to a ticket (12 s); Borovsky turns to the river
  // 2 s into it. (It was Borovsky's own clock as well, which on some seeds never lined up with the corporal's.)
  const ready = () => m.dunayev.routineStep === 1 && m.dunayev.atStep && m.dunayev.stepTimeLeft > 9;
  if (!p.wait(60, ready, () => m.borovsky.pos)) return fail(p, 'the queue never lined up');
  if (!p.takeOff()) return fail(p, 'no take-off');
  // Up over the Embankment's lamps first, not through them (on seeds 64352, 80190 and 96028 a lamp took the warrant).
  const rail = perch(m, 'pontoon');
  for (let i = 0; i < 5 * 60 && p.g.pos.h < 11; i++) {
    p.look(Math.atan2(rail.pos.e - p.g.pos.e, rail.pos.n - p.g.pos.n), 0.45);
    p.step({ flap: true });
  }
  if (!p.settleOn(rail, 20, 6)) return fail(p, 'not on the rail');
  if (m.beak !== m.warrant) return fail(p, 'the warrant lost on the way');
  p.note('on the rail in front of him');
  // (As the prompt says when: a quick flight can be on the rail before he has turned from the queue.)
  if (!p.wait(12, () => m.borovskyFacing() && /Into/.test(m.prompt()), () => m.borovsky.pos)) return fail(p, 'he never faced the gull');
  p.face(m.borovsky.pos, 0.2);
  m.interact();
  p.step();
  if (m.givenAt < 0) return fail(p, `not given: ${m.prompt()}`);
  p.note('into his hand');
  return true;
}

/** The Padre's blessing: onto the last ferry's rail while Borovsky is aboard. */
export function theBlessing(f: Flight): boolean {
  const { m, p } = f;
  if (!p.wait(30, () => m.onFerryNow.includes(m.borovsky))) return fail(p, 'Borovsky not aboard');
  if (p.g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'ferry:rail'), 30, 2.5)) return fail(p, 'not on the ferry rail');
  return p.wait(3, () => m.blessed) || fail(p, 'no blessing');
}

/** To the Harbour Office roof, beside Mrs Wimbush, before the broadcast. */
export function toWimbush(f: Flight): boolean {
  const { m, p } = f;
  if (p.g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  if (!p.landInto(perch(m, 'office'), 120)) return fail(p, 'not on the Harbour Office');
  return p.wait(Math.max(5, T_BROADCAST + 10 - m.elapsed), () => m.wimbushState === 'going') || fail(p, 'she never set off');
}

/** The moon side: {signal} beside her as she sets off; then down the river (with the wind) to the castle. */
export function theMoonSide(f: Flight): boolean {
  const { m, p } = f;
  if (!toWimbush(f)) return false;
  // Beside her: she has only just gone.
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.chase(() => m.wimbush.pos, 1, 8, 20)) return fail(p, 'not beside her');
  m.press('signal');
  p.step();
  if (!m.moonSide) return fail(p, 'she did not take the moon side');
  p.note('the moon side');
  return toTheCastle(f);
}

/** Downwind to the mouth, low over the water, onto St Petrox's tower; wait for the boat to meet the boom. */
export function toTheCastle(f: Flight): boolean {
  const { m, p } = f;
  if (p.g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  if (!p.lowRoute([{ e: -200, n: -150 }, { e: 100, n: -420 }, { e: 400, n: -560 }], 5, 200)) return fail(p, 'lost going down the river');
  if (!p.landInto(perch(m, 'castle'), 90, 22, 1)) return fail(p, 'not on the castle');
  p.note('at the castle');
  return p.wait(260, () => m.chainAt >= 0 || m.boomDecided && !m.boomUp) || fail(p, 'the boat never came');
}

/** The glass: wait on the town jetty's lamp until she passes; behind and over her bridge; a drop on the lamp. */
export function theGlass(f: Flight): boolean {
  const { m, p } = f;
  if (!toWimbush(f)) return false;
  // Up the river to meet her: wait on the Harbour Office roof until she is near, then astern of her and over the lamp.
  // Not ahead of her (the light sweeps ahead): let her pass the Harbour Office first.
  if (!p.wait(150, () => m.lampPos().n < M6.office.n - 20)) return fail(p, 'she never came');
  if (!p.takeOff()) return fail(p, 'no take-off');
  // From astern: chase a point behind and above the lamp, then the drop.
  const behind = () => {
    const l = m.lampPos();
    return v3(l.e - Math.sin(m.boatYaw) * 6, l.n - Math.cos(m.boatYaw) * 6, l.h);
  };
  if (!p.chase(behind, 7, 8, 60, 16)) return fail(p, 'never astern of her');
  if (!p.dropOn(() => m.lampPos(), 6, 40, 13, true)) return fail(p, 'never hit the glass');
  p.note(`the glass (${m.glassHits})`);
  // Down onto her after casing and ride her to the mouth.
  if (!p.settleOn(perch(m, 's197:aft'), 40, 3)) return fail(p, 'not on her casing');
  p.note('riding S-197');
  return p.wait(260, () => m.chainAt >= 0 || (m.boomDecided && !m.boomUp)) || fail(p, 'the boat never met the boom');
}

/** The Wing: signalled at the nest, led over S-197's bridge when Mrs Wimbush is in the light. */
export function theWing(f: Flight): boolean {
  const { m, p } = f;
  // Wait at the nest for the broadcast, then signal the Wing.
  if (p.g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'nest'), 120, 3, true)) return fail(p, 'not back at the nest');
  if (!p.wait(Math.max(5, T_BROADCAST + 20 - m.elapsed), () => m.elapsed > T_BROADCAST + 15)) return fail(p, 'no broadcast');
  m.press('signal');
  p.step();
  if (!m.wingSignalled) return fail(p, 'the Wing did not follow');
  p.note('the Wing follows');
  // Over the bridge as the beam comes round to Mrs Wimbush (it is drawn): with the wind, after the boat.
  if (!p.wait(150, () => m.light.busyWith === 'wimbush' || (m.lampPos().n < M6.office.n && m.elapsed > 470))) return fail(p, 'the light never came round');
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.chase(() => m.lampPos(), 4, 6, 120, Infinity)) return fail(p, 'never over the bridge');
  if (!p.wait(20, () => m.wingPass)) return fail(p, 'no pass');
  p.note('the Wing over the bridge');
  return toTheCastle(f);
}

/** Home to the Dorothy May against the wind, low over the water; over the pot, E: the ring. */
export function theRing(f: Flight): boolean {
  const { m, p } = f;
  if (!p.wait(30, () => m.objectiveState('ring') === 'active')) return fail(p, 'the ring never asked for');
  if (p.g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off');
  if (!p.lowRoute([{ e: 420, n: -560 }, { e: 120, n: -400 }, { e: -150, n: -150 }, { e: -230, n: 150 }], 3, 600)) return fail(p, 'not home up the river');
  const pot = m.pot.pos;
  if (!p.chase(() => pot, 5, 3, 120)) return fail(p, 'not over the pot');
  for (let i = 0; i < 20 * 60; i++) {
    if (m.ringAt >= 0) break;
    const g = p.g;
    const flat = Math.hypot(pot.e - g.pos.e, pot.n - g.pos.n);
    p.look(Math.atan2(pot.e - g.pos.e, pot.n - g.pos.n), -0.6);
    if (/ring/i.test(m.prompt())) {
      m.interact();
      p.step();
      continue;
    }
    p.step({ back: true, forward: flat > 2, flap: g.pos.h < pot.h + 1.5 });
  }
  if (m.ringAt < 0) return fail(p, `no ring: ${m.prompt()}`);
  p.note('the ring in the pot');
  return true;
}

/** Wait for the review. */
export function review(f: Flight, seconds = 80): boolean {
  const { p } = f;
  return p.wait(seconds, () => !!p.results) || fail(p, 'no review');
}

export { ItemState, v3 };
