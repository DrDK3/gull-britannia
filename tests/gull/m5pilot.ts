/**
 * File 5, flown and walked by a pilot with the player's inputs only (pilot.ts): the view turned as a mouse turns it,
 * the control flags the keys hold, and E and the drop pressed through the mission's own entry points. Nothing is
 * placed: not the gull, not the ferry, not the dog.
 *
 * What the pilot reads is what the game shows: the HUD's clock (mid-river), where the ferry and the dog are, the dog
 * sitting still for his collar (eating, held, let off the lead, in Krull's arms), and the prompt. Everything is flown
 * on the real, baked town at the Higher Ferry.
 */
import { Mode, type GullControls, type Perch } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M5_WATER, Mission5 } from '../../src/gull/game/m5';
import { CIRCLE } from '../../src/gull/game/m5ferry';
import type { Results } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class FerryPilot extends Pilot {
  declare readonly m: Mission5;
  log: string[] = [];
  results: Results | undefined;

  note(s: string): void {
    const g = this.g.pos;
    this.log.push(`${this.m.elapsed.toFixed(1)}s (${g.e.toFixed(1)},${g.n.toFixed(1)},${g.h.toFixed(2)}) ${this.g.modeName()} ${s}`);
  }

  override step(c: Partial<GullControls> = {}, poop = false): void {
    const q = this.m.stats.questions;
    const sp = this.m.stats.spotted;
    super.step(c, poop);
    if (this.m.stats.questions > q || this.m.stats.spotted > sp) {
      const who = this.m.guards.filter((g) => g.state === 1 || g.state === 3).map((g) => `${g.id} ${g.stateName}`);
      this.note(`${this.m.stats.spotted > sp ? 'SPOTTED' : 'question'} by ${who.join(', ')}; ${this.m.conspicuousReason}`);
    }
    for (const e of this.m.takeEvents()) if (e.type === 'finished') this.results = e.results;
  }

  /** Wait (looking at something, if given) until `until`, or the time is up. */
  wait(seconds: number, until: () => boolean, look?: () => V3): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      if (until()) return true;
      if (look) this.lookAt(look());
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

  /** Cruise towards a moving point at its height (plus `above`), until within `radius` in plan. */
  chase(to: () => V3, above: number, radius: number, seconds: number): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const t = to();
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      if (flat < radius && g.mode === Mode.Air) return true;
      const dh = Math.max(t.h + above, this.clearance((t.e - g.pos.e) / Math.max(flat, 1e-3), (t.n - g.pos.n) / Math.max(flat, 1e-3), Math.min(flat, 30)) + 2.5) - g.pos.h;
      this.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 10)), -0.5, 0.45));
      const c: Partial<GullControls> = {};
      if (g.mode !== Mode.Air) c.flap = i % 20 < 10;
      else {
        c.forward = g.airSpeed < 12.5;
        c.flap = dh > 1 && g.airSpeed < 15;
      }
      this.step(c);
    }
    return false;
  }

  /** Come down onto a perch that may be moving: the landing assist with the view on it. */
  settleOn(p: Perch, seconds = 25): boolean {
    const g = this.g;
    if (!this.chase(() => p.pos, 5, 14, seconds)) return false;
    for (let i = 0; i < 15 * 60; i++) {
      if (g.perch === p && g.mode === Mode.Ground) return true;
      this.lookAt(p.pos);
      if (g.mode === Mode.Air) this.step({ land: true });
      else if (g.mode === Mode.Snap) this.step();
      else this.step({ flap: i % 30 < 10 });
    }
    return g.perch === p;
  }

  /** Come down onto a spot (on the ferry's deck, say): the landing assist with the view on it. */
  settleAt(spot: () => V3, seconds = 25): boolean {
    const g = this.g;
    if (!this.chase(spot, 4, 3, seconds)) return false;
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

  /** Walk to a point (that may be moving with the deck). */
  walkTo(spot: () => V3, near: number, seconds: number): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const s = spot();
      const d = Math.hypot(s.e - g.pos.e, s.n - g.pos.n);
      if (d < near && g.mode === Mode.Ground) return true;
      const want = Math.atan2(s.e - g.pos.e, s.n - g.pos.n);
      this.look(want, -0.2);
      // handoff: (movers) Off a step (the paddle box) it brakes and comes down on the deck: the herring gull that walks
      // off an edge flies on towards its cruise, and now with the deck's speed too, which took it over the rail.
      this.step({ forward: g.mode === Mode.Ground && Math.abs(wrap(want - g.yaw)) < 0.6, back: g.mode === Mode.Air });
    }
    return false;
  }

  /** Hang over a (moving) point, braking with a wingbeat to hold the height, and let a drop go when the marker is on it. */
  dropOn(target: () => V3, above: number, seconds: number): boolean {
    const g = this.g;
    const hits = this.m.stats.hits;
    if (!this.chase(target, above, 12, seconds)) return false;
    for (let i = 0; i < seconds * 60; i++) {
      if (this.m.stats.hits > hits) return true;
      const t = target();
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      const dh = t.h + above - g.pos.h;
      this.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 10)), -0.35, 0.35));
      const pred = this.m.dropPrediction();
      // (On target and on this one: braking in slower, the bird's mark crossed the corporal beside Krull first.)
      const onIt = !!pred?.onTarget && Math.hypot(pred.point.e - t.e, pred.point.n - t.n) < 1;
      this.step({ forward: flat > 14 && g.airSpeed < 10, back: flat < 12, flap: dh > 1 }, onIt);
    }
    return this.m.stats.hits > hits;
  }

  /**
   * Home to the Dorothy May's pot as a player comes: over her, {land} with the view on the pot's marker (the game
   * brings a gull with the film down on the deck beside it), and E there. Landed short, or on her wheelhouse, it walks
   * to the pot. (It once hung over the pot on the brake and pressed E in the air; when York House beside the Boat
   * Float was rebuilt the air over her changed, and it sat down on the wheelhouse and stayed there.)
   */
  deliver(seconds = 120): boolean {
    const m = this.m;
    const pot = m.pot.pos;
    if (!this.chase(() => pot, 6, 5, seconds)) return false;
    for (let i = 0; i < 40 * 60; i++) {
      if (m.delivered) return true;
      if (!m.beak) {
        this.note(`the film is out of the beak (${m.film.state}) at ${m.film.pos.e.toFixed(1)},${m.film.pos.n.toFixed(1)},${m.film.pos.h.toFixed(1)}`);
        return false;
      }
      const g = this.g;
      if (m.dropInRange(m.beak) && this.press(/pot/)) continue;
      if (g.mode === Mode.Ground) {
        const flat = Math.hypot(pot.e - g.pos.e, pot.n - g.pos.n);
        const want = Math.atan2(pot.e - g.pos.e, pot.n - g.pos.n);
        this.look(want, -0.2);
        this.step({ forward: flat > 0.5 && Math.abs(wrap(want - g.yaw)) < 0.6 });
        continue;
      }
      this.lookAt(pot);
      this.step(g.mode === Mode.Air ? { land: true } : {});
    }
    return m.delivered;
  }
}

export interface Flight {
  m: Mission5;
  p: FerryPilot;
}

export function fresh(seed = 1967): Flight {
  const m = new Mission5(realTown(M5_WATER), seed).init();
  m.start();
  return { m, p: new FerryPilot(m) };
}

export const perch = (m: Mission5, id: string) => m.perches.find((x) => x.id === id)!;

export function fail(p: FerryPilot, why: string): false {
  p.note(`FAILED: ${why}`);
  return false;
}

/** The wheel from Mrs Wimbush (beside the gull on the roof at the start). */
export function takeTheWheel(f: Flight): boolean {
  const { m, p } = f;
  p.wait(2, () => /wheel/.test(m.prompt()), () => m.wheel.pos);
  if (!p.press(/Take the wheel/)) return fail(p, `no prompt for the wheel: ${m.prompt()}`);
  return m.beak === m.wheel || fail(p, 'the wheel not in the beak');
}

/** Onto the ferry: down on her starboard paddle box, to ride her out to mid-river (the HUD's clock). */
export function boardTheFerry(f: Flight, at = 'paddlebox:stbd'): boolean {
  const { m, p } = f;
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, at), 60)) return fail(p, `could not land on ${at}`);
  p.note('aboard');
  return p.wait(30, () => p.g.riding === m.ferry) || fail(p, 'not riding her');
}

/**
 * The exchange: wait for mid-river, hop down to the chalk circle, set the wheel in it, and straight out of it again
 * across the deck to starboard.
 */
export function theExchange(f: Flight): boolean {
  const { m, p } = f;
  const w = m.watch;
  if (!p.wait(400, () => m.midRiver())) return fail(p, 'never mid-river');
  // Down off the box and across the deck to the circle.
  if (!p.settleAt(() => m.circle.pos, 30)) return fail(p, 'could not reach the circle');
  if (!p.walkTo(() => m.circle.pos, 0.6, 6)) return fail(p, 'not in the circle');
  if (!p.press(/chalk circle/)) return fail(p, `no prompt at the circle: ${m.prompt()}`);
  p.note('wheel in the circle');
  // Out, smartly: inboard and aft, away from the paddle box.
  if (!p.walkTo(() => w.at(CIRCLE.x - 1.5, CIRCLE.c + 3), 0.5, 5)) return fail(p, 'could not walk out');
  return (m.objectiveState('released') === 'done' && !m.kulikNetted) || fail(p, 'the skipper not released');
}

/** Away to the Dorothy May with the film. */
export function home(f: Flight): boolean {
  const { m, p } = f;
  if (m.beak !== m.film) return fail(p, 'no film in the beak');
  // Facing away from her party before the first wingbeat.
  if (p.g.mode === Mode.Ground) {
    const out = m.watch.at(70, 0, 0);
    for (let i = 0; i < 40; i++) {
      p.lookAt(v3(out.e, out.n, p.g.pos.h));
      p.step();
    }
  }
  if (p.g.mode !== Mode.Air && !p.takeOff()) return fail(p, 'no take-off with the film');
  // Wide of the ferry and her party, low along the river where the mist is thickest, then down the river.
  const w = m.watch;
  const ferry = w.at(0, 0, 0);
  const away = (to: { e: number; n: number }) => Math.hypot(to.e - ferry.e, to.n - ferry.n);
  // Off her bow first if aboard (her party is amidships), low over the water.
  if (Math.hypot(p.g.pos.e - ferry.e, p.g.pos.n - ferry.n) < 30) {
    const ahead = w.at(70, 0, 0);
    if (!p.chase(() => v3(ahead.e, ahead.n, m.world.waterLevel + 4), 0, 12, 60)) return fail(p, 'not off her bow');
  }
  for (const wp of [v3(55, 1240, m.world.waterLevel + 6), v3(-60, 900, m.world.waterLevel + 8), v3(-200, 600, m.world.waterLevel + 10)]) {
    if (away(wp) < 45 || Math.hypot(wp.e - p.g.pos.e, wp.n - p.g.pos.n) < 20) continue;
    if (!p.chase(() => wp, 0, 12, 120)) return fail(p, `lost on the way home at ${wp.e},${wp.n}`);
  }
  if (!p.deliver(150)) return fail(p, 'not delivered');
  return true;
}

/** Wait for the review. */
export function review(f: Flight, seconds = 60): boolean {
  const { p } = f;
  return p.wait(seconds, () => !!p.results) || fail(p, 'no review');
}

/** Approach 2 (quiet, kind): ride to Kingswear, wait on Borovsky's gate post; when he holds the dog, take the film. */
export function borovskysGate(f: Flight): boolean {
  const { m, p } = f;
  const w = m.watch;
  if (!takeTheWheel(f) || !boardTheFerry(f) || !theExchange(f)) return false;
  // Back up onto the starboard paddle box and ride on to Kingswear.
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'paddlebox:stbd'), 30)) return fail(p, 'not back on the box');
  if (!p.wait(300, () => m.watch.s > 380)) return fail(p, 'she never reached Kingswear');
  // To the gate post: Borovsky's.
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'gate'), 40)) return fail(p, 'not on the gate post');
  p.note('on the gate post');
  // The dog sits, held, while Krull finds his papers.
  if (!p.wait(120, () => w.dog.doing === 'held' && w.krull.isBusy(), () => w.dog.pos)) return fail(p, 'Borovsky never held the dog');
  if (!p.settleAt(() => w.dog.collar(), 15)) {
    if (!p.walkTo(() => w.dog.collar(), 1.0, 8)) return fail(p, 'could not reach the dog');
  }
  if (!p.wait(6, () => /film/.test(m.prompt()), () => w.dog.collar())) return fail(p, `no prompt for the film: ${m.prompt()}`);
  if (!p.press(/film/)) return fail(p, 'could not take the film');
  p.note(`film taken (${m.filmHow})`);
  return home(f);
}

/** Approach 3 (distraction): a drop on Krull's coat; while he cleans it the dog is off the lead. */
export function krullsCoat(f: Flight): boolean {
  const { m, p } = f;
  const w = m.watch;
  if (!takeTheWheel(f) || !boardTheFerry(f) || !theExchange(f)) return false;
  // (lastfiles) Until he stands reading his timetable, forward, his back to the circle: a still mark, and not over the dog.
  p.wait(30, () => w.krull.routineStep === 0 && w.krull.atStep);
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.dropOn(() => w.krull.headPosition(), 7, 60)) return fail(p, 'never hit Krull');
  p.note('Krull hit');
  if (!p.wait(6, () => w.dog.doing === 'loose')) return fail(p, 'the dog not let off');
  if (!p.settleAt(() => w.dog.collar(), 15)) return fail(p, 'could not land by the dog');
  if (!p.wait(10, () => /film/.test(m.prompt()) || (p.walkTo(() => w.dog.collar(), 1.0, 0.1) && false), () => w.dog.collar())) return fail(p, `no prompt for the film: ${m.prompt()}`);
  if (!p.press(/film/)) return fail(p, 'could not take the film');
  p.note(`film taken (${m.filmHow})`);
  return home(f);
}

/** Approach 4 (loud): leave the Padre to it; when Krull picks the dog up, take the film from his arms. */
export function thePadre(f: Flight): boolean {
  const { m, p } = f;
  const w = m.watch;
  if (!takeTheWheel(f) || !boardTheFerry(f) || !theExchange(f)) return false;
  if (!p.wait(80, () => w.dog.doing === 'carried', () => w.krull.headPosition())) return fail(p, 'Krull never picked the dog up');
  if (!p.takeOff()) return fail(p, 'no take-off');
  // At his shoulder, braking, and E.
  for (let i = 0; i < 20 * 60 && m.beak !== m.film; i++) {
    const c = w.dog.collar();
    const g = p.g;
    const flat = Math.hypot(c.e - g.pos.e, c.n - g.pos.n);
    p.lookAt(c);
    if (m.film.isGrabbable() && Math.hypot(flat, c.h - g.pos.h) < 2.4) {
      m.interact();
      p.step();
      continue;
    }
    p.step({ back: flat < 5, forward: flat > 5 && g.airSpeed < 8, flap: c.h + 0.6 > g.pos.h });
  }
  if (m.beak !== m.film) return fail(p, 'could not snatch the film');
  p.note(`film taken (${m.filmHow})`);
  return home(f);
}

/** Approach 1 (quiet): Mrs Pascoe's pasty first, left on the starboard paddle box; then the wheel; then lunch for the dog. */
export function thePasty(f: Flight): boolean {
  const { m, p } = f;
  const w = m.watch;
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'sill'), 150)) return fail(p, 'not at the sill');
  if (!p.wait(3, () => /pasty/i.test(m.prompt()))) return fail(p, `no pasty prompt: ${m.prompt()}`);
  m.interact();
  p.step();
  if (m.beak !== m.pasty) return fail(p, 'no pasty');
  p.note('pasty');
  // Up the river to the ferry, and leave it on the starboard paddle box, out of the dog's reach.
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'paddlebox:stbd'), 150)) return fail(p, 'not on the paddle box');
  m.interact();
  p.step();
  if (m.beak) return fail(p, 'could not set the pasty down');
  p.wait(1, () => false);
  // The wheel from Mrs Wimbush, and back.
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'inn'), 60)) return fail(p, 'not back on the inn roof');
  if (!p.walkTo(() => m.wheel.pos, 0.6, 5)) return fail(p, 'not at the wheel');
  if (!takeTheWheel(f) || !boardTheFerry(f, 'paddlebox') || !theExchange(f)) return false;
  // The pasty off the box, and down by the dog: he goes for it; while he eats, the film.
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!p.settleOn(perch(m, 'paddlebox:stbd'), 30)) return fail(p, 'not back on the box');
  if (!p.wait(3, () => m.pasty.isGrabbable() && /pasty/i.test(m.prompt()))) return fail(p, `the pasty not there: ${m.prompt()} ${m.pasty.state}`);
  m.interact();
  p.step();
  if (m.beak !== m.pasty) return fail(p, 'pasty not retaken');
  // Off the box onto the deck and forward along the starboard rail, away from the party at the circle (the dog's
  // master stands forward): the dog smells it and drags Krull to the rail; set it down there for him.
  if (!p.walkTo(() => w.at(1, 4.4), 0.6, 8)) return fail(p, 'not down off the box');
  if (!p.walkTo(() => w.at(16, 4.4), 0.6, 12)) return fail(p, 'not forward along the rail');
  p.wait(10, () => w.dog.doing === 'pull' && Math.hypot(w.dog.pos.e - p.g.pos.e, w.dog.pos.n - p.g.pos.n) < 1.6, () => w.dog.pos);
  m.interact();
  p.step();
  if (m.beak) return fail(p, 'the pasty not set down');
  if (!p.wait(15, () => w.dog.doing === 'eat')) return fail(p, `the dog did not eat: ${w.dog.doing}`);
  p.note('the dog eats');
  // Round to his far side from Krull (whose eyes are on the dog, and whose ears are close), and the film.
  const far = () => {
    const c = w.dog.collar();
    const k = w.krull.pos;
    const d = Math.hypot(c.e - k.e, c.n - k.n) || 1;
    return v3(c.e + ((c.e - k.e) / d) * 0.7, c.n + ((c.n - k.n) / d) * 0.7, c.h);
  };
  if (!p.walkTo(far, 0.5, 8)) return fail(p, 'not at the collar');
  if (!p.wait(4, () => /film/.test(m.prompt()), () => w.dog.collar())) return fail(p, `no prompt for the film: ${m.prompt()}`);
  if (!p.press(/film/)) return fail(p, 'could not take the film');
  p.note(`film taken (${m.filmHow})`);
  return home(f);
}

/**
 * Over Krull standing still at the halt, and a drop on his coat: braking into the wind with the brake let off now and
 * then to creep in, the gull aimed so that the drop's fall (it drifts downwind) lands on him.
 */
function onKrullStanding(f: Flight): boolean {
  const { m, p } = f;
  const w = m.watch;
  const head = () => w.krull.headPosition();
  if (!p.chase(head, 7, 10, 60)) return fail(p, 'not at the halt');
  const hits = m.stats.hits;
  for (let i = 0; i < 40 * 60 && m.stats.hits === hits; i++) {
    const t = head();
    const g = p.g;
    const pred = m.dropPrediction();
    const drift = pred && pred.point.h < t.h ? { e: pred.point.e - g.pos.e, n: pred.point.n - g.pos.n } : { e: 0, n: 0 };
    const aim = v3(t.e - drift.e, t.n - drift.n, t.h);
    const flat = Math.hypot(aim.e - g.pos.e, aim.n - g.pos.n);
    p.lookAt(aim);
    const onIt = !!pred?.onTarget && Math.hypot(pred.point.e - t.e, pred.point.n - t.n) < 1;
    p.step({ back: !(flat > 0.3 && i % 30 < 20), forward: flat > 0.3, flap: g.pos.h < t.h + 5 }, onIt);
  }
  return m.stats.hits > hits || fail(p, 'never hit Krull');
}

/**
 * (lastfiles, V-7) The second chance: the wheel taken, and mid-river let pass on the way out on purpose. She turns
 * round at Kingswear once Krull is off; down on her there while she lies still, the wheel in the circle mid-river on
 * the return, then back to the halt, a drop on Krull's coat, and the film while the dog is off the lead.
 */
export function theReturn(f: Flight): boolean {
  const { m, p } = f;
  const w = m.watch;
  if (!takeTheWheel(f)) return false;
  if (!p.wait(300, () => m.second, () => m.wheel.pos)) return fail(p, 'no second chance');
  p.note('mid-river let pass: the return crossing');
  if (!p.wait(200, () => w.s > 380)) return fail(p, 'she never reached Kingswear');
  if (!boardTheFerry(f)) return false;
  p.note('aboard at Kingswear');
  if (!theExchange(f)) return false;
  p.note('the exchange, on the return');
  if (!p.takeOff()) return fail(p, 'no take-off');
  if (!onKrullStanding(f)) return false;
  p.note('Krull hit');
  if (!p.wait(6, () => w.dog.doing === 'loose')) return fail(p, 'the dog not let off');
  // Down on the dog's far side from Krull (he is scrubbing his coat, but he is close), and round to the collar.
  const far = (k: number) => () => {
    const c = w.dog.collar();
    const kp = w.krull.pos;
    const d = Math.hypot(c.e - kp.e, c.n - kp.n) || 1;
    return v3(c.e + ((c.e - kp.e) / d) * k, c.n + ((c.n - kp.n) / d) * k, c.h);
  };
  if (!p.settleAt(far(2.5), 15)) return fail(p, 'could not land by the dog');
  // (secondlook) And takes what the prompt offers as soon as it is offered: he circled the loose dog past it on one seed.
  const offered = () => /film/.test(m.prompt());
  let there = false;
  for (let i = 0; i < 80 && !there && !offered(); i++) there = p.walkTo(far(0.7), 0.5, 0.1);
  if (!there && !offered()) return fail(p, 'not at the collar');
  if (!p.wait(10, () => /film/.test(m.prompt()) || (p.walkTo(() => w.dog.collar(), 1.0, 0.1) && false), () => w.dog.collar())) return fail(p, `no prompt for the film: ${m.prompt()}`);
  if (!p.press(/film/)) return fail(p, 'could not take the film');
  p.note(`film taken (${m.filmHow})`);
  // Straight up and away from him, on the far side: a gull with papers in his eye on the ground is a question.
  p.lookAt(far(12)());
  if (!p.takeOff()) return fail(p, 'no take-off with the film');
  return home(f);
}

export { ItemState, v3 };
