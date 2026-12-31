/**
 * The stranger (agent firstminutes, from the fourth fresh-eyes review's `tools/review4/helper.js`): a file laid on the
 * real town as the game lays it (the road's traffic, the street's people, the garrison's tank and the jets: the
 * controller's `layMovers`), played by a dull, literal player through the player's inputs only, with the coach and the
 * message bus stepped beside it as the controller steps them. It reads only the coach's prompt and the HUD's marker:
 * it takes off when on its feet, steers at the marker, holds {land} within 20 m of it, holds {scout} when the prompt
 * names it, and presses {interact}, {eat}, {signal} or {call} when the prompt names them ({call}: agent middles, for
 * Osipov at the Dorothy May; {poop} for File 4's log). Agent middles taught it to walk to a marker on its own level
 * however far (40 m), told to walk; to hold {land} as it walks when told to; and to hop ({flap}) when its walk is
 * stopped and the screen names {flap}. Agent finish taught it three things
 * the screen says in words: on its feet it does the first action a prompt names (holding {forward} towards the marker
 * when that is within 12 m; taking off at once for {flap}), and it stays put when the prompt says "Wait". Nothing is
 * placed. Agent wayin taught it one word: told to "paddle" with {forward} (File 4: "Paddle round her bow, close under the
 * casing: hold {forward}"), it holds {forward} towards the marker afloat, as it walks to one on its feet; a person
 * told to paddle there with that key would do the same. The lead taught it two readings for File 2's strike (W-3): in
 * the air it presses {poop} when the prompt begins with it, a reaction's time (0.3 s) after it reads it; and a
 * prompt that begins "Fly" and names no {land} is an order to fly, so it steers at the marker and does not land at it,
 * and keeps its track on the marker in a cross wind (a person told to fly along a road sees it slide sideways under
 * them, and turns into the wind). Agent pushback gave it a temper, for the one prompt that offers a choice (File 4: "Wait
 * until he seals it, or {call}"): it does the first thing named, and waits; an impatient one (`patient = false`) does the
 * other.
 *
 * The figures the review gave (radio in bursts, swats, the tank never met) are measured with this, before and after.
 */
import { Coach } from '../../src/gull/game/coach';
import { TANK_EARLY } from '../../src/gull/game/garrisonPlay';
import { Mode, NO_CONTROLS, STEADY_LEVEL, type GullControls } from '../../src/gull/game/gull';
import { Jets } from '../../src/gull/game/jets';
import { Q1_WATER } from '../../src/gull/game/exercise';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4boat';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import { M7_WATER, type Mission7 } from '../../src/gull/game/m7';
import { M8_WATER } from '../../src/gull/game/m8';
import { M9_WATER } from '../../src/gull/game/m9';
import { WHEEL_N } from '../../src/gull/game/decode';
import type { Mission, MissionEvent } from '../../src/gull/game/mission';
import { createMission } from '../../src/gull/game/operations';
import type { TankPatrol } from '../../src/gull/game/tankPatrol';
import type { Townsfolk } from '../../src/gull/game/townsfolk';
import { TRACKPAD_RATE } from '../../src/gull/app/input';
import { MessageBus, momentIsUrgent, radioPriorityOf, readingTime } from '../../src/gull/app/messages';
import { missionGround } from '../../src/render/period/crowd';
import { WATER } from './m1world';
import { addRoadTraffic, addTankPatrol, addTownsfolk } from './moverPlans';
import { DT } from './pilot';
import { realTown } from './realtown';

/** How long after reading "{poop}" the stranger presses it (s): a person's reaction (Mission2's RUN.lead is the same). */
const REACTION_S = 0.3;

/** Each file's water, as its conditions set it at the start (the pilots' own figures). */
export const FILE_WATER: Readonly<Record<string, number>> = { m1: WATER, m2: WATER, m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER, m7: M7_WATER, m8: M8_WATER, m9: M9_WATER, free: WATER, q1: Q1_WATER };

/** The jets' seed as the controller gives it for a file's first sortie (game.ts layMovers). */
export function jetSeed(id: string, sortie = 1, missionSeed = 1967): number {
  return Jets.seedFor(id, sortie, missionSeed);
}

export interface Laid {
  m: Mission;
  tank: TankPatrol;
  folk: Townsfolk;
  jets: Jets;
}

/**
 * A file on the real town with the game's movers, as the controller lays them for it. `seed` is the mission's seed
 * (the review's twenty starts); the tank keeps the game's own seed unless `tankSeed` is given, and the jets the
 * controller's first sortie unless `jetsSeed` is.
 */
export function layFile(id: string, o: { seed?: number; weather?: 'calm' | 'breeze' | 'gale'; tankSeed?: number; jetsSeed?: number; sitting?: 1 | 2 } = {}): Laid {
  const w = realTown(FILE_WATER[id] ?? WATER);
  const m = createMission(id, w, o.seed, o.weather, o.sitting);
  const ground = missionGround(id, m);
  addRoadTraffic(w, ground);
  const folk = addTownsfolk(w, 'high', ground, m.occasion() ? id : undefined);
  const tank = addTankPatrol(w, ground, o.tankSeed);
  // As the controller resets it for the file (game.ts layMovers).
  tank.reset(ground, TANK_EARLY[id] ?? false);
  const jets = new Jets();
  w.movers.add(jets);
  jets.reset(id, o.jetsSeed ?? jetSeed(id, 1, m.missionSeed));
  return { m, tank, folk, jets };
}

/** Something the file said or played, with the mission's time. */
export interface Said {
  t: number;
  type: MissionEvent['type'];
  who: string;
  text: string;
  priority?: string;
}

/** The radio as the player reads it: each line's time on the air and how much reading was waiting behind it. */
export interface RadioRead {
  /** The most reading waiting (s, at the bus's pace) at any moment, and when. */
  worstWait: number;
  worstAt: number;
  /** Lines that teach heard after a line that does not, though the teaching line was queued first or with it. */
  teachBehind: { t: number; line: string; behind: string }[];
  /** Lines said in the most crowded ten seconds of the mission's clock, and when that began. */
  most10: number;
  most10At: number;
}

/** A hand on a mouse turns the view about as fast as this (rad/s). */
export const MOUSE_TURN = { yaw: 3.2, pitch: 3.2 } as const;
/**
 * (W-18) The trackpad's profile with the pointer at the picture's edge (`trackpadSteer`, src/gull/app/input.ts): the
 * slowest the view turns for any player, and slower still up and down.
 */
export const TRACKPAD_TURN = { yaw: TRACKPAD_RATE, pitch: TRACKPAD_RATE * 0.6 } as const;

/** The stranger, with the coach and the bus beside it. */
export class Stranger {
  readonly coach: Coach;
  readonly bus = new MessageBus();
  readonly said: Said[] = [];
  /** Every line on the air, as shown: when it went up and its priority. */
  readonly aired: { t: number; text: string; priority: string }[] = [];
  /** The most reading waiting in the bus's queue (s), and when. */
  worstWait = 0;
  worstAt = 0;
  private st = { ground: 0, scout: 0, scoutAt: undefined as { e: number; n: number; h: number } | undefined, scouted: false, pressed: 0, landing: 0, landAt: undefined as { e: number; n: number } | undefined, landEmpty: false, stuck: 0, react: 0, word: 0, crab: 0 };
  private onAir?: number;
  /** (ninth) When the last order that is not optional was done (the mission's time, s), or -1: the tail begins there. */
  easyAt = -1;
  /** (ninth) From the last order done to the sheet (s), or -1 while the file is not over, or was lost. */
  get tail(): number {
    return this.easyAt >= 0 && this.m.finished && this.m.outcome === 'complete' ? this.m.elapsed - this.easyAt : -1;
  }
  /** Called after each step (tests watch the gull). */
  each?: () => void;
  /** How fast it turns its view (rad/s): a mouse's by default; `TRACKPAD_TURN` for the slowest hand the game allows. */
  turn: { yaw: number; pitch: number } = MOUSE_TURN;

  /** (pushback, Y-7) Offered "Wait …, or {action}", it waits; impatient, it takes the action. */
  patient = true;

  constructor(readonly m: Mission) {
    this.coach = new Coach(m);
  }

  get g() {
    return this.m.gull;
  }

  /** (seventh) File 7's signal sheets opened, and the wrong tries made at them in all. */
  sheets = 0;

  /**
   * (seventh) File 7's signal, read as the seventh review's trial reader read it (the controller pauses the game for the
   * sheet): the wheel turned a notch at a time until the sheet says it reads, then "That is it"; then each word's
   * scraps tried in the order they are shown until one is right. Nothing timed, no help asked.
   */
  private readSheet(): void {
    const d = (this.m as unknown as Partial<Mission7>).takeDecode?.call(this.m);
    if (!d) return;
    this.sheets++;
    for (let k = 0; k < WHEEL_N && !d.view().crib; k++) d.turn(1);
    d.set();
    for (let i = 0; i < 40 && !d.solved; i++) {
      const v = d.view();
      const o = v.word?.options.findIndex((x) => !x.tried) ?? -1;
      if (o < 0 || d.choose(o)) continue;
    }
    (this.m as Mission7).decodeClosed();
  }

  /** One step of the game, as the controller steps it, holding these controls. */
  step(c: Partial<GullControls> = {}, poop = false): void {
    const m = this.m;
    this.readSheet();
    m.step(DT, { ...NO_CONTROLS, ...c }, poop);
    this.coach.step(DT);
    if (this.easyAt < 0 && m.standingEasy()) this.easyAt = m.elapsed;
    const batch = m.takeEvents();
    if (batch.length) {
      this.bus.now = m.elapsed;
      const urgent = momentIsUrgent(batch, m.deadlineLeft, m.completed, m.clockUrgentS);
      for (const e of batch) {
        if (e.type === 'radio') {
          this.said.push({ t: m.elapsed, type: e.type, who: e.speaker, text: e.text, priority: e.priority });
          this.bus.radio(e.speaker, e.text, radioPriorityOf(e.priority, urgent), e.moot);
        } else if (e.type === 'toast') {
          this.said.push({ t: m.elapsed, type: e.type, who: e.tone, text: e.text });
          this.bus.toast(e.text, e.tone);
        } else if (e.type === 'banner') {
          this.said.push({ t: m.elapsed, type: e.type, who: e.tone, text: e.text });
          if (e.tone === 'bad' || e.tone === 'warn') this.bus.alert(e.text, e.tone, e.dur);
          else this.bus.banner(e.text, e.tone, e.dur);
        } else if (e.type === 'sfx') this.said.push({ t: m.elapsed, type: e.type, who: e.name, text: '' });
        else if (e.type === 'colourOff') this.bus.dropColour();
      }
    }
    this.bus.setPrompt(this.coach.prompt());
    this.bus.step(DT);
    const r = this.bus.view.radio;
    if (r && r.id !== this.onAir) {
      this.onAir = r.id;
      this.aired.push({ t: m.elapsed, text: r.text, priority: this.bus.onAirPriority ?? 'normal' });
    }
    const wait = this.bus.radioBacklog;
    if (wait > this.worstWait) {
      this.worstWait = wait;
      this.worstAt = m.elapsed;
    }
    this.each?.();
  }

  private lookYaw(yaw: number, pitch: number): void {
    const g = this.g;
    const ry = this.turn.yaw * DT;
    const rp = this.turn.pitch * DT;
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    g.look(Math.max(-ry, Math.min(ry, wrap(yaw - g.yaw))), Math.max(-rp, Math.min(rp, pitch - g.pitch)));
  }

  private lookAt(p: { e: number; n: number; h: number }): void {
    const eye = this.g.eye();
    this.lookYaw(Math.atan2(p.e - eye.e, p.n - eye.n), Math.atan2(p.h - eye.h, Math.max(Math.hypot(p.e - eye.e, p.n - eye.n), 0.1)));
  }

  private clearance(de: number, dn: number, reach: number): number {
    const g = this.g;
    let top = -Infinity;
    for (let s = 2; s <= reach; s += 1.5) top = Math.max(top, this.m.world.cellTop(g.pos.e + de * s, g.pos.n + dn * s));
    return top;
  }

  private nearestGuard(): { e: number; n: number; h: number } | undefined {
    const p = this.g.pos;
    let best: { e: number; n: number; h: number } | undefined;
    let d = 140;
    for (const x of this.m.guards) {
      if (x.civilian) continue;
      const k = Math.hypot(x.pos.e - p.e, x.pos.n - p.n);
      if (k < d) {
        d = k;
        best = { e: x.pos.e, n: x.pos.n, h: x.pos.h + 1.5 };
      }
    }
    return best;
  }

  /** The stranger's choice for one step (helper.js `brain`), then the step. */
  think(): void {
    const m = this.m;
    const g = this.g;
    const st = this.st;
    const pr = this.coach.prompt()?.text ?? '';
    const c: Partial<GullControls> = {};
    let poop = false;
    const T = m.currentTarget();
    // (finish) Gliding in to land is flying; tumbling is hands off. (It once held {flap} through a tumble, as on its
    // feet, and stood for ever after with the key held down, which the gull does not take as a fresh press.)
    const air = g.mode === Mode.Air || g.mode === Mode.Snap;
    // (finish) It lets go of {scout} when the screen stops asking for it (the tag is done): held on, it stared.
    if (!/\{scout\}/.test(pr)) st.scout = 0;
    if (g.mode === Mode.Tumble) {
      st.ground = 0;
    } else if (st.scout > 0) {
      st.scout -= DT;
      c.scout = true;
      if (st.scoutAt) this.lookAt(st.scoutAt);
    } else if (!air) {
      st.landing = 0;
      if (/\{scout\}/.test(pr) && !st.scouted) {
        st.scout = 5;
        st.scouted = true;
        st.scoutAt = this.nearestGuard() ?? T;
      } else if (!(this.patient && /\bWait\b[^{]*, or \{/.test(pr)) && /^[^{]*\{(interact|eat|signal|call|poop)\}/.test(pr) && st.pressed <= 0) {
        // (middles) {call} too: File 3's Osipov counts gulls when he hears one. And {poop}: File 4's log, from the pipe.
        const verb = pr.match(/\{(interact|eat|signal|call|poop)\}/)![1];
        if (verb === 'interact') m.interact();
        else if (verb === 'eat') m.eat();
        else if (verb === 'call') m.press('call');
        else if (verb === 'poop') poop = true;
        else m.signal();
        st.pressed = 2.5;
      } else if (T && ((/\{forward\}/.test(pr) && Math.hypot(T.e - g.pos.e, T.n - g.pos.n) < 12) || (/\{(forward|land)\}/.test(pr) && /\b(walk|paddle)/i.test(pr) && this.walkable(T)))) {
        // (finish, V-1) Told to walk with the marker close by: it walks to the marker. (middles) However far, as a
        // person does, while the marker is on its own level (File 4: "walk there with {forward}", 24 m aft); told to
        // hold {land} as it walks, it does (tiptoe); and when its walk is stopped and the screen names {flap}, it hops.
        this.lookYaw(Math.atan2(T.e - g.pos.e, T.n - g.pos.n), 0.1);
        c.forward = true;
        if (/^[^{]*\{land\}/.test(pr)) c.land = true;
        st.stuck = g.speed() < 0.2 ? st.stuck + DT : 0;
        if (st.stuck > 0.8 && /\{flap\}/.test(pr)) {
          c.flap = true;
          st.stuck = 0;
        }
      } else if (/\bWait\b/.test(pr)) {
        // (finish, V-2) Told to wait, it waits where it is, looking at the marker.
        st.ground = 0;
        if (T) this.lookYaw(Math.atan2(T.e - g.pos.e, T.n - g.pos.n), 0.1);
      } else {
        st.ground += DT;
        if (T) this.lookYaw(Math.atan2(T.e - g.pos.e, T.n - g.pos.n), 0.1);
        // (finish, V-2) Told {flap} first, it goes at once.
        if (st.ground > 2.5 || /^[^{]*\{flap\}/.test(pr)) c.flap = true;
      }
      st.pressed -= DT;
    } else {
      st.ground = 0;
      st.scouted = false;
      st.pressed -= DT;
      // In the air too it does the first thing named, and only that: {interact} after "{land} on it" waits for the landing.
      if (/^[^{]*\{interact\}/.test(pr) && st.pressed <= 0) {
        m.interact();
        st.pressed = 2.5;
      }
      // (periscope) And a prompt that begins with {call}: File 9's submarine answers one on the wing.
      if (/^\{call\}/.test(pr) && st.pressed <= 0) {
        m.press('call');
        st.pressed = 2.5;
      }
      // (latefiles) And one that begins with {signal}, a reaction's time after it is read: File 6's gaps.
      if (/^\{signal\}/.test(pr) && st.pressed <= 0) {
        st.word += DT;
        if (st.word >= REACTION_S) {
          m.signal();
          st.pressed = 2.5;
          st.word = 0;
        }
      } else st.word = 0;
      // (W-3) A prompt that begins with {poop}, in the air (File 2's "{poop} now."): pressed a reaction's time after it
      // is read. (Only at the head of the line: File 4's "From the pipe over his desk, {poop} on his log" is not an
      // order to a gull on the wing.)
      const drop = /^\{poop\}/.test(pr);
      if (drop && st.pressed <= 0) {
        st.react += DT;
        if (st.react >= REACTION_S) {
          poop = true;
          st.pressed = 2.5;
          st.react = 0;
        }
      } else if (!drop) st.react = 0;
      // (W-3) Told to fly (the prompt begins "Fly" and names no {land}), or to drop: it does not land at the marker.
      const flyOn = drop || (/^Fly\b/.test(pr) && !/\{land\}/.test(pr));
      if (flyOn) st.landing = 0;
      if (T) {
        const de = T.e - g.pos.e;
        const dn = T.n - g.pos.n;
        const flat = Math.hypot(de, dn);
        // (W-18) A landing begun with an empty beak at the file's thing is over when the thing is in the beak (snatched
        // on the wing) and the marker has gone elsewhere (the pot, 300 m off). It once held {land} on, and came down
        // by the sentry. Only that case: told "over her port side into the river" with the wheel in its beak
        // (File 4), it holds {land} down to the water though the marker has gone to the roof, which is what the
        // prompt asks; flying straight at the roof from her side it is seen from the jetty on two starts in six.
        if (st.landing > 0 && st.landEmpty && m.beak?.isMission && flat >= 20 && st.landAt && Math.hypot(T.e - st.landAt.e, T.n - st.landAt.n) > 25) st.landing = 0;
        if (!flyOn && (flat < 20 || st.landing > 0)) {
          if (st.landing === 0) {
            st.landAt = { e: T.e, n: T.n };
            st.landEmpty = !m.beak;
          }
          if (/\{scout\}/.test(pr)) {
            c.scout = true;
            this.lookAt(T);
          } else {
            st.landing += DT;
            c.land = true;
            this.lookAt(T);
            if (st.landing > 12) st.landing = 0;
          }
        } else {
          // (W-1) Told to fly low, it does: over what is under and before it, not at the marker's height from 100 m
          // down the hill, and it points its beak down far enough to come down (a few metres too high a long way off,
          // its view was inside steady flight's level band, and it held 14 m over the river for as long as it flew).
          const low = /^Fly low\b/.test(pr);
          const over = this.clearance(de / flat, dn / flat, Math.min(flat, 30)) + 2.5;
          const dh = (low && flat > 40 ? over : Math.max(T.h + 4, over)) - g.pos.h;
          const path = Math.max(-0.5, Math.min(0.45, Math.atan2(dh, Math.max(flat, 12))));
          let view = g.flight === 'steady' && path !== 0 ? Math.sign(path) * (Math.abs(path) * 0.75 + 0.08) : path;
          if (low && g.flight === 'steady' && dh < -1 && view > -(STEADY_LEVEL + 0.06)) view = -(STEADY_LEVEL + 0.06);
          // (W-3) Told to fly at the marker, it keeps its track on it, not its beak: it sees the road slide sideways
          // under it in a cross wind and turns into the wind until it does not (File 2's run along the column, where
          // pointed at the marker it flew 7 m downwind of the men all the way). Elsewhere it points and drifts, as before.
          const bearing = Math.atan2(de, dn);
          if (flyOn && Math.hypot(g.vel.e, g.vel.n) > 4) {
            const slip = Math.atan2(Math.sin(bearing - Math.atan2(g.vel.e, g.vel.n)), Math.cos(bearing - Math.atan2(g.vel.e, g.vel.n)));
            st.crab = Math.abs(slip) < 0.5 ? Math.max(-0.6, Math.min(0.6, st.crab + slip * 2 * DT)) : st.crab * (1 - 2 * DT);
          } else st.crab = 0;
          this.lookYaw(bearing + st.crab, view);
          // (W-1) Told to fly on and to hold {forward} (File 6's way up the river into the gale), it holds it.
          if (g.airSpeed < 12.5 || (/^Fly\b/.test(pr) && /[Hh]old \{forward\}/.test(pr))) c.forward = true;
          if (dh > 1.5 && g.airSpeed < 15) c.flap = true;
        }
      } else this.lookYaw(Math.atan2(g.flyDir.e, g.flyDir.n) + 0.6, 0);
    }
    this.step(c, poop);
  }

  /** (middles) A marker a walk away: within 12 m (finish), or within 40 m on the gull's own level. */
  private walkable(T: { e: number; n: number; h: number }): boolean {
    const g = this.g;
    const flat = Math.hypot(T.e - g.pos.e, T.n - g.pos.n);
    return flat < 40 && Math.abs(T.h - g.pos.h) < 2.5;
  }

  /** Play from the mission's start for `secs` of its clock. */
  play(secs: number): void {
    if (!this.m.running && this.m.elapsed === 0) this.m.start();
    this.coach.step(0);
    while (this.m.elapsed < secs && this.m.running) this.think();
  }

  /** The radio as read: the worst wait, any teaching line heard behind colour, and the busiest ten seconds. */
  radio(): RadioRead {
    const lines = this.said.filter((s) => s.type === 'radio');
    let most10 = 0;
    let most10At = 0;
    for (const a of lines) {
      const n = lines.filter((b) => b.t >= a.t && b.t < a.t + 10).length;
      if (n > most10) {
        most10 = n;
        most10At = a.t;
      }
    }
    // A line that teaches (not flavour) aired after a flavour line that was queued after it.
    const teachBehind: RadioRead['teachBehind'] = [];
    const queuedAt = new Map<string, number>();
    for (const s of lines) if (!queuedAt.has(s.text)) queuedAt.set(s.text, s.t);
    for (let i = 0; i < this.aired.length; i++) {
      const a = this.aired[i]!;
      if (a.priority === 'flavour') continue;
      const q = queuedAt.get(a.text) ?? a.t;
      for (let j = 0; j < i; j++) {
        const b = this.aired[j]!;
        if (b.priority !== 'flavour' || b.t < q) continue;
        if ((queuedAt.get(b.text) ?? b.t) >= q) teachBehind.push({ t: a.t, line: a.text, behind: b.text });
      }
    }
    return { worstWait: this.worstWait, worstAt: this.worstAt, teachBehind, most10, most10At };
  }
}

export { readingTime };

/** (ninth, the owner's figure) From a file's last order done to its sheet, in either sitting: this at most (s). */
export const TAIL_S = 25;

/** What became of one whole file played by the stranger (agent finish: the fifth review's method, as a kept test). */
export interface WholeRun {
  seed: number;
  /** 'complete' or 'compromised' when the file ended; 'running' when the cap (or the give-up) came first. */
  outcome: 'complete' | 'compromised' | 'running';
  /** When the file's own thing first came into the beak (s), or -1. */
  got: number;
  /** When the order that wants it delivered was done (s), or -1. */
  delivered: number;
  t: number;
  /** (ninth) From the last order done to the sheet (s; `Stranger.tail`). */
  tail: number;
  /** (pushback, W-6) Answers the street gave it, by kind (`Townsfolk.given`). */
  answers: Readonly<Record<string, number>>;
}

/**
 * The stranger plays file `id` on `seed` from its first second: until the file ends, or `cap` s of its clock, or (with
 * `giveUp`) that many seconds without the file's own thing in the beak, or (with `untilDelivered`) the delivery made.
 */
export function wholeFile(id: string, seed: number, o: { cap: number; giveUp?: number; untilDelivered?: boolean; deliver: string; turn?: { yaw: number; pitch: number } }): WholeRun {
  const { m, folk } = layFile(id, { seed });
  const s = new Stranger(m);
  if (o.turn) s.turn = o.turn;
  let got = -1;
  let delivered = -1;
  s.each = () => {
    if (got < 0 && m.beak?.isMission) got = m.elapsed;
    if (delivered < 0 && m.objectiveState(o.deliver) === 'done') delivered = m.elapsed;
  };
  m.start();
  while (m.running && m.elapsed < o.cap) {
    s.play(Math.min(o.cap, m.elapsed + 5));
    if (o.giveUp && got < 0 && m.elapsed > o.giveUp) break;
    if (o.untilDelivered && delivered >= 0) break;
  }
  const outcome = m.finished || m.completed ? m.outcome : 'running';
  return { seed, outcome, got, delivered, t: m.elapsed, tail: s.tail, answers: { ...folk.given } as Record<string, number> };
}

/** The review's twenty starts (reports/agents/critic5.md, "The numbers"). */
export const REVIEW_SEEDS: readonly number[] = Array.from({ length: 20 }, (_, k) => 1000 + 7919 * k);
