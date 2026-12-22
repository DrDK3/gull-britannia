/**
 * File 4, flown and walked by a pilot with the player's inputs only (pilot.ts): the view turned as a mouse turns it,
 * the control flags the keys hold, and E pressed through the mission's own entry point. Nothing is placed: not the
 * gull, not the crew, not the stores.
 *
 * What the pilot reads is what the game shows: a tagged man's routine step (Borovsky with his back to the hatch, Golubev
 * gone to report), where people are, and the prompt. Everything is flown on the real, baked town at Sandquay.
 */
import { Mode, type GullControls, type Perch } from '../../src/gull/game/gull';
import { LETTER_WAIT_A, M4_WATER, Mission4, OUT_WAIT_A, PIPE_END_A } from '../../src/gull/game/m4';
import { FITTINGS, FLOOR, FRAME, PIPES, SPOT } from '../../src/gull/game/m4boat';
import type { Results } from '../../src/gull/game/mission';
import { v3, type V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Her heading towards the bow and towards the stern. */
const BOW = FRAME.heading(1, 0);
const AFT = FRAME.heading(-1, 0);
const PIPE_C = (PIPES.c0 + PIPES.c1) / 2;

export const at = (a: number, c: number, h: number): V3 => {
  const p = FRAME.at(a, c);
  return v3(p.e, p.n, h);
};

export class BoatPilot extends Pilot {
  declare readonly m: Mission4;
  log: string[] = [];
  results: Results | undefined;

  note(s: string): void {
    const l = FRAME.local(this.g.pos);
    this.log.push(`${this.m.elapsed.toFixed(1)}s (${l.a.toFixed(1)},${l.c.toFixed(1)},${this.g.pos.h.toFixed(2)}) ${s}`);
  }

  override step(c: Partial<GullControls> = {}, poop = false): void {
    const q = this.m.stats.questions;
    const sp = this.m.stats.spotted;
    const heard = this.m.platesHeard;
    super.step(c, poop);
    if (this.m.stats.questions > q || this.m.stats.spotted > sp || this.m.platesHeard > heard) {
      const who = this.m.guards.filter((g) => g.state === 1 || g.state === 3).map((g) => `${g.id} ${g.stateName}`);
      this.note(`${this.m.stats.spotted > sp ? 'SPOTTED' : this.m.platesHeard > heard ? 'heard' : 'question'} by ${who.join(', ')}; ${this.m.conspicuousReason}`);
    }
    for (const e of this.m.takeEvents()) if (e.type === 'finished') this.results = e.results;
  }

  /** The gull's place in the boat's frame. */
  get local(): { a: number; c: number } {
    return FRAME.local(this.g.pos);
  }

  /** Wait, looking at something, until `until` (or the time is up). */
  wait(seconds: number, until: () => boolean, look?: V3): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      if (until()) return true;
      if (look) this.lookAt(look);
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

  /** Cruise to a point at its height, then come down to it. */
  cruiseTo(to: V3, radius: number, seconds: number): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const flat = Math.hypot(to.e - g.pos.e, to.n - g.pos.n);
      if (flat < radius && Math.abs(to.h - g.pos.h) < 3) return true;
      const dh = to.h - g.pos.h;
      this.fly(Math.atan2(to.e - g.pos.e, to.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 10)), -0.5, 0.45));
      const c: Partial<GullControls> = {};
      if (g.mode !== Mode.Air) c.flap = i % 20 < 10;
      else {
        c.forward = g.airSpeed < 12;
        c.flap = dh > 1 && g.airSpeed < 15;
      }
      this.step(c);
    }
    return false;
  }

  /** Come down onto a perch: R (landing assist) with the view on it, from where the gull is. */
  settleOn(p: Perch, seconds = 20): boolean {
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

  /** Walk on its feet to a point in the boat's frame (turning the view to it), on tiptoe if asked. */
  walkTo(a: number, c: number, seconds: number, tiptoe = false, near = 0.25, exact = false): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const l = this.local;
      const d = Math.hypot(a - l.a, c - l.c);
      if (d < near) return true;
      const want = FRAME.heading(a - l.a, c - l.c);
      this.look(want, -0.15);
      // `exact`: to stand on a spot, not near it, the last steps are taken only once the gull faces it (or it circles).
      const ahead = Math.abs(wrap(want - g.yaw)) < (exact && d < 0.8 ? 0.1 : 0.5);
      this.step({ forward: ahead, land: tiptoe });
    }
    return false;
  }

  /** Along the pipe run to `a`, keeping to its middle. */
  alongPipes(a: number, seconds: number): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      const l = this.local;
      if (Math.abs(a - l.a) < 0.25) return true;
      const dir = Math.sign(a - l.a);
      const want = FRAME.heading(dir * 1.2, (PIPE_C - l.c) * 1.5);
      this.look(want, -0.2);
      this.step({ forward: Math.abs(wrap(want - this.g.yaw)) < 0.4 });
    }
    return false;
  }

  /** Walk off an edge on tiptoe, then hold only {land} (no wingbeat) until down. */
  stepOff(yaw: number, seconds = 4, down = -Infinity): boolean {
    const h0 = this.g.pos.h;
    for (let i = 0; i < seconds * 60; i++) {
      const g = this.g;
      const settled = (g.mode === Mode.Ground || g.mode === Mode.Water) && !g.hopping && i > 30;
      if (settled && (g.mode === Mode.Water || h0 - g.pos.h > 0.5) && g.pos.h <= Math.max(down, -1e9) + 0.6) return true;
      if (settled && down === -Infinity && g.speed() < 0.1 && h0 - g.pos.h > 0.4) return true;
      this.look(yaw, -0.5);
      // On its feet, on tiptoe; in the air, wings spread as a brake (no wingbeat) in a room, or out of doors.
      this.step({ forward: g.mode === Mode.Ground && i > 25, land: this.m.aboard(), back: g.mode === Mode.Air && !this.m.aboard() });
    }
    return false;
  }

  onPlatesNow(): boolean {
    return this.m.onPlates();
  }

  /** Face a heading, then {flap}: a hop under the deckhead, onto what is ahead. */
  hopToward(yaw: number, seconds = 2, soft = false): boolean {
    for (let i = 0; i < 40; i++) {
      this.look(yaw, -0.1);
      this.step({ land: soft });
    }
    this.step({ flap: true, forward: true, land: soft });
    for (let i = 0; i < seconds * 60 && this.g.hopping; i++) this.step({ forward: i < 20, land: soft });
    for (let i = 0; i < 20; i++) this.step({ land: soft });
    return this.g.mode === Mode.Ground;
  }

  /** Press E when the prompt offers what is wanted (it is the mission's own entry point). */
  press(want: RegExp): boolean {
    if (!want.test(this.m.prompt())) return false;
    this.m.interact();
    this.step();
    return true;
  }
}

export interface Flight {
  m: Mission4;
  p: BoatPilot;
}

export function fresh(seed = 1967): Flight {
  const m = new Mission4(realTown(M4_WATER), seed).init();
  m.start();
  const p = new BoatPilot(m);
  return { m, p };
}

const perch = (m: Mission4, id: string) => m.perches.find((x) => x.id === id)!;
/** Borovsky has his back to the hatch (his routine's first step, as his tag shows it, or the walk back to it). */
const backTurned = (m: Mission4) => {
  const b = m.watch.borovsky;
  return b.state === 0 && (b.routineStep === 0 || (b.routineStep === 0 && !b.atStep));
};

/**
 * In with the stores: from the jetty's lamp, Borovsky tagged; down the hatch onto the crate ramp as he turns to take
 * a crate; onto the pipe run and aft along it, overhead, to the wireless office.
 */
export function inWithTheStores(f: Flight): boolean {
  const { m, p } = f;
  const lamp = perch(m, 'lamp');
  p.step({ flap: true });
  if (!p.cruiseTo(v3(lamp.pos.e - 6, lamp.pos.n, lamp.pos.h + 4), 4, 60)) return fail(p, 'to the lamp');
  if (!p.settleOn(lamp)) return fail(p, 'onto the lamp');
  p.note('on the lamp');
  if (!p.tag(m.watch.borovsky)) return fail(p, 'tag Borovsky');
  // Wait for him to turn his back: the start of a crate.
  p.wait(30, () => !backTurned(m));
  if (!p.wait(30, () => backTurned(m))) return fail(p, 'his back');
  p.note('Borovsky turns his back');
  // (Down in one: onto the casing at the hatch's edge, then the ramp. The landing assist puts the gull down where the
  // view rests until the ramp is in sight below the hatch's coaming, and the bird's take-off is a short leap, not the
  // old gull's spring: from the lamp straight at the ramp it came down the casing in five small hops, and Borovsky
  // turned round to the last of them.)
  const ramp = perch(m, 'ramp');
  const edge = v3(ramp.pos.e - 1, ramp.pos.n + 0.3, ramp.pos.h + 1.1);
  const g = p.g;
  for (let i = 0; i < 8 * 60 && !(g.mode === Mode.Ground && Math.hypot(edge.e - g.pos.e, edge.n - g.pos.n) < 1.2); i++) {
    p.lookAt(edge);
    p.step(g.mode === Mode.Air ? { land: true } : g.mode === Mode.Snap ? {} : { flap: i % 20 < 10 });
  }
  p.note(`by the hatch: ${g.pos.e.toFixed(1)} ${g.pos.n.toFixed(1)} h ${g.pos.h.toFixed(2)}`);
  if (!p.settleOn(ramp, 8)) return fail(p, 'onto the ramp');
  p.note('on the ramp');
  // Onto the pipes, to port, and aft.
  if (!p.walkTo(18.75, PIPE_C, 3, false, 0.2)) return fail(p, 'onto the pipes');
  p.note(`on the pipes? h ${(p.g.pos.h - 0.3 - FLOOR).toFixed(2)}`);
  if (!p.alongPipes(-4.6, 40)) return fail(p, 'along the pipes');
  p.note('over the office');
  return true;
}

/**
 * From the pipe run over the wireless office (agent middles): Golubev does not leave his set tonight and would hear the
 * wheel come off, so first a drop on his log from the pipe over his desk; while he takes it aft to the captain, along
 * the pipe to the machine, the wheel, and down to the plates on tiptoe (a soft landing), or (`stay`) no further.
 */
export function takeTheWheel(f: Flight, stay = false): boolean {
  const { m, p } = f;
  const g = m.watch.golubev;
  // At his set Golubev is under the pipe run, out of the gull's sight: along the pipe to over his desk.
  if (!p.alongPipes(SPOT.log.a, 6)) return fail(p, 'over his desk');
  p.wait(60, () => m.watch.golubevListening());
  // Krull at his valves (his back to the passage) with time to spare, or aft at the gauge: the way down is clear.
  const k = m.watch.krull;
  const clear = () => (k.routineStep === 0 && k.atStep && k.stepTimeLeft > 12) || (k.routineStep === 2 && k.atStep && k.stepTimeLeft > 8);
  if (!p.wait(120, () => clear())) return fail(p, 'Krull');
  // The log: one drop, from where the gull stands (the plan names it).
  p.note(`plan: ${m.prompt()}`);
  p.step({}, true);
  if (!p.wait(2, () => m.logSpoiled)) return fail(p, 'the log');
  p.note('the log');
  // He takes it aft by the door, and is in the gull's sight there: tagged as he goes.
  p.wait(4, () => m.lineOfSight(p.g.eye(), g.headPosition()) && FRAME.local(g.pos).a < -3.6, g.headPosition());
  if (!p.tag(g, 4)) return fail(p, 'tag Golubev');
  // Go once he is in the control room, out of earshot of a soft landing in the passage.
  if (!p.wait(10, () => m.officeClear() && FRAME.local(g.pos).a < -8.5)) return fail(p, 'Golubev goes');
  p.note('Golubev takes his log aft');
  if (!p.alongPipes(SPOT.wheel.a + 0.1, 5)) return fail(p, 'along to the machine');
  // The wheel is on its machine just below the pipe: reach down for it.
  for (let i = 0; i < 30 && m.beak !== m.wheel; i++) {
    if (!p.press(/Snatch cipher wheel/i)) {
      p.lookAt(m.wheel.pos);
      p.step();
    }
  }
  if (m.beak !== m.wheel) return fail(p, `the wheel: prompt "${m.prompt()}"`);
  p.note('the wheel');
  if (stay) return true;
  // Down into the passage: off the pipe's edge to starboard, wings still and {land} held, for a soft landing.
  p.stepOff(FRAME.heading(0, 1));
  p.note(`down: h ${(p.g.pos.h - 0.3 - FLOOR).toFixed(2)}`);
  if (!p.onPlatesNow()) return fail(p, 'down into the passage');
  return true;
}

/**
 * Out the way it came: forward along the passage on tiptoe (past Krull when his back is turned or he is aft; past the
 * man writing home), up the crate ramp while Borovsky takes a crate and the two below have their backs to it, along
 * the casing to the bow and off, low and slow, round to the hotel's roof.
 */
export function outWithTheStores(f: Flight, patient = true, slip = true): boolean {
  const { m, p } = f;
  for (const [a, c] of [
    [-2.3, 0],
    [1.2, -0.65],
    [4.4, 0],
    [8.5, 1.25],
    [10.9, 1.25],
  ] as const)
    if (!p.walkTo(a, c, 20, true, 0.3)) return fail(p, `forward to ${a}`);
  p.note('by the torpedo room’s door');
  // The two below go forward to the tubes (their backs to the ramp) while Borovsky still watches the hatch: in, along
  // the starboard side to beside the ramp, under the casing where he cannot see.
  const b = m.watch.borovsky;
  const goingForward = () => m.watch.ratings.every((r) => r.routineStep >= 1);
  // Go a few seconds before he turns away: his tag's clock says when.
  if (!p.wait(60, () => goingForward() && b.routineStep === 2 && b.atStep && b.stepTimeLeft < (patient ? 6.6 : 2))) return fail(p, 'the two at the tubes');
  for (const [a, c] of [
    [12.2, 0.15],
    [15.4, 1.15],
    [17.8, 0],
  ] as const)
    if (!p.walkTo(a, c, 10, true, 0.3)) return fail(p, `in to ${a}`);
  p.note('at the ramp’s foot');
  // (wayin) Impatient, it goes up as he turns back to the hatch with his crate: seen leaving it, and away with the
  // wheel. (His back has been about seven seconds since agent wayin, and the old timing came up inside it, unseen.)
  if (!patient && !p.wait(40, () => b.routineStep === 1)) return fail(p, 'his eye');
  if (!p.walkTo(20.4, 0, 8, false, 0.3)) return fail(p, 'up the ramp');
  p.note(`on the casing, h ${p.g.pos.h.toFixed(2)}`);
  if (!slip) return true;
  // Off the port side, out of his sight below the casing's edge, and into the river.
  if (!p.stepOff(FRAME.heading(0.2, -1), 8, M4_WATER)) return fail(p, 'off the casing');
  p.note(`in the river? mode ${p.g.mode}`);
  return true;
}

/**
 * (pushback, Y-7) Out along the pipe run, the way the screen gives: short of the crew space, the decision (`calls`: the
 * long call, and Ilyin goes aft to ask the captain; else the wait for the seal), over his table, the wait under the
 * casing for Borovsky's back, up the ramp and over her port side.
 */
export function outByThePipe(f: Flight, calls: boolean): boolean {
  const { m, p } = f;
  if (!p.alongPipes(LETTER_WAIT_A, 20)) return fail(p, 'along to the wardroom');
  if (calls) {
    if (!p.wait(60, () => m.letterKey() === 'letterChoice')) return fail(p, `the choice: "${m.prompt()}"`);
    m.press('call');
    if (!p.wait(2, () => m.letterKey() === 'letterAsked')) return fail(p, `the call: "${m.prompt()}"`);
  } else if (!p.wait(60, () => m.letterKey() === 'letterGo')) return fail(p, `the seal: "${m.prompt()}"`);
  p.note(calls ? 'he has gone to ask' : 'he seals it');
  if (!p.alongPipes(OUT_WAIT_A, 20)) return fail(p, 'over his table');
  // (On "go" with a second or two over: this pilot turns to face the side before it steps off.)
  if (!p.wait(60, () => m.wayKey() === 'outGo' && m.backLeft() > 4.8)) return fail(p, `his back: "${m.prompt()}"`);
  if (!p.alongPipes(PIPE_END_A - 0.2, 6)) return fail(p, 'to the pipe’s end');
  if (!p.walkTo(20.4, 0, 8, false, 0.3)) return fail(p, 'up the ramp');
  p.note(`on the casing, h ${p.g.pos.h.toFixed(2)}`);
  if (!p.stepOff(FRAME.heading(0.2, -1), 8, M4_WATER)) return fail(p, 'off the casing');
  return true;
}

/** Paddle along her port side, under the casing's edge, to beyond her bow; then off, low and slow, to Mrs Wimbush. */
export function homeWithTheWheel(f: Flight): boolean {
  const { p } = f;
  if (!p.walkTo(36, -3.4, 40, false, 0.8)) return fail(p, 'paddle to the bow');
  p.note('beyond the bow');
  return flyHome(f);
}

/** From wherever the gull is, round to Mrs Wimbush and deliver the wheel. */
export function flyHome(f: Flight): boolean {
  const { m, p } = f;
  const roof = m.roof.pos;
  const route = [v3(-226, 1128, 6), v3(-262, 1118, 9), v3(-292, 1138, roof.h + 3)];
  p.step({ flap: true });
  for (const pt of route) if (!p.cruiseTo(pt, 5, 90)) return fail(p, `to ${pt.e},${pt.n}`);
  if (!p.settleOn(m.roofPerch, 30)) return fail(p, 'onto the roof');
  for (let i = 0; i < 60 && !m.delivered; i++) {
    if (!p.press(/Deliver/)) p.step();
  }
  if (!m.delivered) return fail(p, `deliver: "${m.prompt()}"`);
  p.note('delivered');
  return true;
}

/**
 * The samovar: in with the stores, aft along the pipes to the galley, and knock it over from above. Everybody below
 * goes aft to the tea (Golubev too), busy, and hears nothing: forward along the pipes to the office, the wheel, down,
 * aft to the conning tower's ladder, and up the shaft with a flutter while they mop. Off the bridge in a glide, downwind
 * (silent), and round to Mrs Wimbush.
 */
export function theSamovar(f: Flight): boolean {
  const { m, p } = f;
  if (!inWithTheStores(f)) return false;
  if (!p.alongPipes(-16.9, 20)) return fail(p, 'aft to the galley');
  const cook = m.guards.find((g) => g.id === 'cook')!;
  // The cook pours tea at the samovar for five seconds of eighteen: knock it over when he is at his stove.
  if (!p.wait(40, () => cook.routineStep === 0 && cook.atStep && cook.stepTimeLeft > 6)) return fail(p, 'the cook at his stove');
  if (!p.press(/samovar/)) return fail(p, `the samovar: "${m.prompt()}"`);
  p.note('the samovar knocked over');
  if (!p.alongPipes(SPOT.wheel.a + 0.1, 15)) return fail(p, 'forward to the office');
  if (!p.wait(20, () => m.watch.crew.filter((c) => c.isBusy()).length >= m.watch.crew.length - 1)) return fail(p, 'all at the tea');
  for (let i = 0; i < 30 && m.beak !== m.wheel; i++) if (!p.press(/Snatch cipher wheel/i)) p.step();
  if (m.beak !== m.wheel) return fail(p, 'the wheel');
  p.note('the wheel');
  p.stepOff(FRAME.heading(0, 1));
  if (!p.walkTo(SPOT.ladder.a + 0.2, 0, 10, false, 0.2)) return fail(p, 'to the ladder');
  p.note('at the foot of the ladder');
  // Up the shaft: look up and flap; out of the top, and away downwind in a glide.
  for (let i = 0; i < 6 * 60 && p.g.pos.h < 7.4; i++) {
    p.look(FRAME.heading(-1, 0), 1.3);
    p.step({ flap: p.g.mode !== Mode.Snap });
  }
  if (p.g.pos.h < 7.4) return fail(p, `up the shaft: h ${p.g.pos.h.toFixed(2)}`);
  p.note('out of the bridge');
  for (let i = 0; i < 4 * 60; i++) {
    p.fly(Math.PI / 2, -0.15);
    p.step();
  }
  // Wide of Borovsky on the jetty, east of him: the straight line home passes over his cap, close enough that one
  // flight's turn in or the other's decided whether he made the gull out.
  if (!p.cruiseTo(v3(-211, 1152, 6.5), 6, 20)) return fail(p, 'wide of the jetty');
  return flyHome(f);
}

/**
 * Down the conning tower (bold): onto the bridge, and down the shaft as the captain turns from his periscope. He sees
 * the gull at the foot of the ladder and decides it is not there; the men near him take his lead. Up onto the pipes,
 * forward to the office, and out as with the stores.
 */
export function downTheTower(f: Flight): boolean {
  const { m, p } = f;
  const bridge = perch(m, 'bridge');
  p.step({ flap: true });
  if (!p.cruiseTo(v3(bridge.pos.e - 8, bridge.pos.n, bridge.pos.h + 4), 4, 60)) return fail(p, 'to the tower');
  if (!p.settleOn(bridge)) return fail(p, 'onto the bridge');
  p.note('on the bridge');
  // (From the bridge the captain cannot be seen: down the shaft is a gamble on his superstition. Into the shaft
  // as a crate goes down, when the men below are busiest.)
  p.wait(30, () => m.watch.borovsky.routineStep === 1);
  // Face the hatch before walking to it. The heading it happened to land on must not decide which rail it goes round
  // by, and so which side of the shaft it comes down (it did: a change to the wing's drag turned the landing by a
  // third of a turn, and the gull came down on the pipes instead of the plates).
  for (let i = 0; i < 3 * 60; i++) {
    const l = p.local;
    const want = FRAME.heading(SPOT.ladder.a - l.a, -l.c);
    if (Math.abs(Math.atan2(Math.sin(p.g.yaw - want), Math.cos(p.g.yaw - want))) < 0.06) break;
    p.look(want, -0.4);
    p.step();
  }
  // Into the shaft: walk over its edge, then brake (wings spread, no wingbeat) down to the plates.
  for (let i = 0; i < 4 * 60 && p.g.pos.h > 3; i++) {
    const l = p.local;
    const onTop = p.g.mode === Mode.Ground;
    p.look(FRAME.heading(SPOT.ladder.a - l.a, -l.c), onTop ? -0.4 : -1.2);
    p.step({ forward: onTop, back: !onTop });
  }
  p.wait(3, () => p.g.mode === Mode.Ground);
  p.note(`at the foot of the ladder, h ${(p.g.pos.h - 0.3 - FLOOR).toFixed(2)}`);
  p.wait(3, () => m.denials > 0);
  p.note(`the captain has declined ${m.denials} time(s)`);
  // Aft of the shaft, then a hop to port up onto the pipe run. The rise wants room: a hop tops out about 1.7 m up,
  // and the pipes' edge must be met near the top of it (from 0.55 to 1 m off), so the gull stands 0.75 m from it. Where
  // it came down the shaft must not decide that (it did: a roof raised across the town moved the wind, the landing
  // on the bridge by half a second, and the foot of the ladder by 0.8 m). A hop that falls short is tried again.
  // handoff: (sandquay) Sandquay's 1967 yard upwind moved the landing again (to c 1.0, and the hop from there fell
  // short): first to the middle of the passage under the shaft, where the gull came down before, then aft.
  if (!p.walkTo(-11.3, 0.2, 4, true, 0.08, true)) return fail(p, 'to the middle under the shaft');
  let up = false;
  for (const c of [0.5, 0.65, 0.4]) {
    if (!p.walkTo(-9.6, c, 6, true, 0.08, true)) return fail(p, 'out from under the shaft');
    p.hopToward(FRAME.heading(0, -1));
    up = m.overhead();
    if (up) break;
    p.note(`a hop from c ${c} fell short`);
  }
  if (!up) return fail(p, `onto the pipes: h ${(p.g.pos.h - 0.3 - FLOOR).toFixed(2)}`);
  p.note('on the pipes');
  if (!p.alongPipes(-4.6, 20)) return fail(p, 'forward to the office');
  return takeTheWheel(f) && outWithTheStores(f) && homeWithTheWheel(f);
}

/**
 * Lockdown: in with the stores and the wheel taken as before, then straight out along the passage at a walk (the
 * plates ring, and everybody aboard hears it) and seen over and over: the hatches are shut with the gull inside. With
 * one incident one rung (alert.ts), the whole crew seeing it at once is one rung: so up and down the passage, until
 * they are sure enough often enough.
 */
export function noisyWalk(f: Flight): boolean {
  const { m, p } = f;
  if (!inWithTheStores(f) || !takeTheWheel(f)) return false;
  const legs = [
    [-2.3, 0],
    [4.4, 0],
    [12.2, 0.15],
    [17.6, 0],
  ] as const;
  for (let pass = 0; pass < 6 && !m.inBucket; pass++) {
    const way = pass % 2 ? [...legs].reverse() : legs;
    for (const [a, c] of way) if (!p.walkTo(a, c, 20, false, 0.3) || m.inBucket) break;
    p.note(`pass ${pass + 1}: alert ${m.alert.name}, ${m.alert.incidents} incidents, spotted ${m.stats.spotted}`);
  }
  return m.inBucket;
}

/** A loud run that gets home: the wheel taken quietly, but up the ramp in plain view of the casing watch. */
export function loudRoute(f: Flight): boolean {
  // Out of the hatch late, as he turns back to it, and straight off the casing on the wing: seen, and heard.
  return inWithTheStores(f) && takeTheWheel(f) && outWithTheStores(f, false, false) && flyHome(f);
}

/** Wait for the review. */
export function review(f: Flight, seconds = 120): boolean {
  const { p } = f;
  for (let i = 0; i < seconds * 60 && !p.results; i++) p.step();
  return !!p.results;
}

export function fail(p: BoatPilot, why: string): false {
  p.note(`FAILED: ${why}`);
  return false;
}

export { BOW, AFT, PIPE_C, SPOT, FITTINGS };
