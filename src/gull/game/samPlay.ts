/**
 * Round "volley" (the owner, 16 December 2026: "Please enable random testing of SAM missiles against gulls"; O-74):
 * what a battery's practice firing does, carried out by the mission (the driver, samPractice.ts, runs the practice,
 * turns the launcher and flies the round; this looks through the world for it and does the rest). DOM-free and
 * deterministic.
 *
 * THE RULE, as a player can say it: **when the battery's siren sounds, get behind a roof.** (Or go low, or land: its
 * radar holds only a flying gull it can see, well up over its horizon.)
 *
 * - **Its radar holds the gull** (`radarSees`): flying, within the site's reach, a line from the radar's aerial to it
 *   that nothing drawn stands in, and more than `clutter` over the radar's horizon (lower than that it is lost among
 *   the rooftops and the masts: the real radar's trouble with low flyers, which the S-125 was built to mend and did
 *   not quite). Never a gull with a thing of the file in its beak: that is on an inventory, and the battery does not
 *   fire on inventories. Never in a file's lessons nor for SAM_QUIET_S after them, never while an aircraft's, a
 *   helicopter's or the tank's warning is on the plate (and none of theirs begins while a battery is at it: `busy`).
 * - **The warning**: the siren from the site (heard across the harbour), the cue on the HUD's watch plate with the
 *   seconds until it may fire (never fewer than TRACK_S, 7), Mother once a file, and the launcher seen coming round.
 *   Out of its sight for LOST_S (2.5 s) the battery stands down and says so. No answer needs a reflex.
 * - **The round**: steered at the gull while the radar holds it; out of the radar's sight for LOSE_S it flies on as it
 *   was going and bursts by itself. It bursts in chalk on whatever it meets (`follow` looks along each step of its
 *   way), so it never passes through anything drawn. A flying gull within MARKED_M of its way is marked: tumbled, what
 *   it carries dropped, its breath gone, and one incident on the alert ladder that stops short of the top, as an
 *   aircraft's strike does; within NEAR_M it is shoved aside and no more. A gull on its feet, afloat, aboard a vehicle
 *   or already tumbling is never touched. Never a death, never the end of a file.
 * - **The echo**: with no gull in its beam a practice fires at an echo over the water. Nothing is warned of, because
 *   nothing is in danger; the town hears the siren and sees the round go, and Mother says what it was, once.
 */
import { ALERT_TOP, AlertLevel, HEAT } from './alert';
import { Mode } from './gull';
import type { Mission } from './mission';
import { isAlive, type MoverSolid } from './movers';
import { SAM_POLICY, SAM_QUIET_S, type SamEvent, type SamPractice, type SamRun, type SamSiteId } from './samPractice';
import { COMMON_REMARKS, fill } from './story';
import { v3, type ScenerySolid, type V3 } from './world';

/** The garrison's form for a practice round fired, and for its return to stores. */
export const FORM_SAM = 'Form 9-PVO';
/** Within this of the round's way (m) a flying gull is marked; within NEAR_M it is shoved aside by its passing. */
export const MARKED_M = 2.2;
export const NEAR_M = 9;
/** The round's marker arms itself this far from the rail (m): nothing is marked at the launcher. */
export const ARM_M = 30;
/** A gull this near the practice launcher (m, on the plan, and under ROOF_M over its base): no practice. */
export const FOUL_M = 12;
const FOUL_OVER_M = 16;
/** The rail's line must be clear of everything drawn this far ahead of the round's nose (m) before it is fired. */
export const LAUNCH_CLEAR_M = 45;
/** In flight: the radar's line to the gull broken this long (s), and the round is steered no more. */
export const LOSE_S = 0.6;
/** The radar's sight is tried once in this many steps (a line through the town's grids), oftener for a round away. */
const SIGHT_EVERY = 6;
const SIGHT_AWAY = 3;
/** The gull's tumble from a round (m/s), and the shove of one that passes close. */
const MARK_KNOCK = 9;
const NEAR_PUSH = 4;
/** The siren is sounded again this long after the warning (s), if the battery is still at it. */
const SIREN_AGAIN_S = 3.5;
/** A burst is kept for the drawing this long (s). */
export const BURST_SHOWN_S = 7;
/** Mother says what an echo's round was only to a gull within this of the site (m). */
const ECHO_SAID_M = 900;

/** A round's burst, for the drawing: when (mission s), where, the way it was going, and what it met. */
export interface SamBurst {
  t: number;
  site: SamSiteId;
  at: V3;
  dir: V3;
  on: 'solid' | 'water' | 'sky' | 'gull';
}

interface Sight {
  sees: boolean;
  sightIn: number;
  /** A round at the gull: the radar's line broken (s), the nearest it has come, and whether its pass is judged. */
  lostT: number;
  closest: number;
  judged: boolean;
}

export class SamPlay {
  readonly stats = { windows: 0, tracked: 0, echoes: 0, fired: 0, atGull: 0, marked: 0, near: 0, wide: 0, stoodDown: 0, hid: 0, unguided: 0 };
  /** The bursts lately (BURST_SHOWN_S), for the drawing. */
  readonly bursts: SamBurst[] = [];
  private readonly sight = new Map<SamSiteId, Sight>();
  private lessonsOverAt: number | undefined;

  constructor(private readonly m: Mission) {}

  /** The driver, if the world has one (the tests' stand-in towns may not). */
  get driver(): SamPractice | undefined {
    return this.m.world.movers.driver<SamPractice>('sam');
  }

  private of(r: SamRun): Sight {
    let s = this.sight.get(r.site.id);
    if (!s) this.sight.set(r.site.id, (s = { sees: false, sightIn: 0, lostT: 0, closest: Infinity, judged: true }));
    return s;
  }

  /**
   * May a practice open, or an open one find its target, now? In a file that has them, in play, after its lessons and a
   * quiet spell, not once the file's own thing is done, and with nothing else on the watch plate or in the air.
   */
  allowed(): boolean {
    const m = this.m;
    if (!m.running || m.completed || m.finished || !SAM_POLICY[m.id] || m.inLessons() || m.primaryDone()) return false;
    if (this.lessonsOverAt === undefined || m.elapsed - this.lessonsOverAt < (SAM_QUIET_S[m.id] ?? 60)) return false;
    return !m.jets.cue() && !m.helis.cue() && !m.helis.about() && !m.garrison.cue();
  }

  /** A battery is tracking, or its round is in the air: no aircraft's pass and no helicopter's visit begins meanwhile. */
  busy(): boolean {
    return !!this.driver?.runs.some((r) => r.state === 'tracking' || r.state === 'away');
  }

  /** Whether a site's radar holds the gull now: flying, in reach, well up over its horizon, and nothing in the way. */
  radarSees(r: SamRun): boolean {
    const m = this.m;
    const g = m.gull;
    if (g.mode !== Mode.Air) return false;
    // A thing of the file is on somebody's inventory, and the battery does not fire on inventories.
    if (m.beak?.isMission) return false;
    const far = Math.hypot(g.pos.e - r.eye.e, g.pos.n - r.eye.n);
    if (far > r.fig.reach) return false;
    if (Math.atan2(g.pos.h - r.eye.h, far) < r.fig.clutter) return false;
    return m.world.lineOfSight(r.eye, { e: g.pos.e, n: g.pos.n, h: g.pos.h + 0.15 });
  }

  /** What a round, or the rail's line, passes as if it were not there: the launcher's own missiles and the people. */
  private through(r: SamRun): (s: ScenerySolid) => boolean {
    return (s) => {
      const mv = (s as Partial<MoverSolid>).mover;
      return (!!mv && r.rails.includes(mv)) || isAlive(s);
    };
  }

  /** Whether the rail's line is clear of everything drawn for LAUNCH_CLEAR_M ahead of the round's nose. */
  private launchClear(d: SamPractice, r: SamRun): boolean {
    const a = d.rail(r, 0);
    const end = v3(a.nose.e + a.dir.e * LAUNCH_CLEAR_M, a.nose.n + a.dir.n * LAUNCH_CLEAR_M, a.nose.h + a.dir.h * LAUNCH_CLEAR_M);
    return !this.m.world.raycast(a.nose, end, 0, this.through(r));
  }

  /**
   * Each step, before the movers': tell every site where its radar holds the gull, whether its rail's line is clear,
   * and whether a gull is at the launcher. (The driver has no world to look through; this has.)
   */
  watch(): void {
    const d = this.driver;
    if (!d) return;
    const m = this.m;
    if (this.lessonsOverAt === undefined && m.running && !m.inLessons()) this.lessonsOverAt = m.elapsed;
    while (this.bursts.length && m.elapsed - this.bursts[0]!.t > BURST_SHOWN_S) this.bursts.shift();
    const may = this.allowed();
    d.allowed = may;
    const g = m.gull;
    for (const r of d.runs) {
      const st = this.of(r);
      const L = r.launcher.at;
      r.fouled = Math.hypot(g.pos.e - L[0], g.pos.n - L[1]) < FOUL_M && g.pos.h < r.base + FOUL_OVER_M;
      r.target = undefined;
      if (r.state !== 'watch' && r.state !== 'tracking' && r.state !== 'away') {
        st.sees = false;
        st.sightIn = 0;
        continue;
      }
      if (--st.sightIn <= 0) {
        st.sightIn = r.state === 'away' ? SIGHT_AWAY : SIGHT_EVERY;
        // A practice finds its target only while it may; a round already away is steered while the radar holds it. A
        // gull inside the minimum range is not taken up (one that comes inside it later stands the battery down).
        st.sees = (r.state === 'away' || may) && this.radarSees(r) && (r.state !== 'watch' || Math.hypot(g.pos.e - r.eye.e, g.pos.n - r.eye.n) >= r.fig.near);
        if (r.state === 'tracking') r.clear = this.launchClear(d, r);
      }
      if (st.sees) r.target = { e: g.pos.e, n: g.pos.n, h: g.pos.h };
    }
  }

  /**
   * Each step, after the movers': what each round in the air met on its way this step (it bursts there), whether the
   * radar still holds its gull, and what its passing does to the gull.
   */
  follow(dt: number): void {
    const d = this.driver;
    if (!d) return;
    const m = this.m;
    const g = m.gull;
    for (const r of d.runs) {
      const R = r.round;
      if (!R) continue;
      const st = this.of(r);
      const hit = m.world.raycast(R.prev, R.pos, 0, this.through(r));
      if (hit) {
        d.burst(r, hit.point, hit.water ? 'water' : 'solid');
        continue;
      }
      if (R.at !== 'gull') continue;
      if (R.guided) {
        st.lostT = st.sees ? 0 : st.lostT + dt;
        if (st.lostT >= LOSE_S) {
          d.loseGuidance(r);
          this.stats.unguided++;
          if (m.running) m.toast('The battery has lost you. Its round flies on by itself, and will be asked to explain', 'info');
        }
      }
      if (st.judged) continue;
      // The nearest the gull is to the round's way this step.
      const se = R.pos.e - R.prev.e;
      const sn = R.pos.n - R.prev.n;
      const sh = R.pos.h - R.prev.h;
      const len2 = se * se + sn * sn + sh * sh || 1;
      const k = Math.max(0, Math.min(1, ((g.pos.e - R.prev.e) * se + (g.pos.n - R.prev.n) * sn + (g.pos.h - R.prev.h) * sh) / len2));
      const off = v3(g.pos.e - (R.prev.e + se * k), g.pos.n - (R.prev.n + sn * k), g.pos.h - (R.prev.h + sh * k));
      const miss = Math.hypot(off.e, off.n, off.h);
      st.closest = Math.min(st.closest, miss);
      const armed = R.flown >= ARM_M;
      const flying = g.mode === Mode.Air;
      if (armed && flying && miss <= MARKED_M) {
        st.judged = true;
        this.mark(R.pos, R.dir);
        d.burst(r, { ...g.pos }, 'gull');
        continue;
      }
      // Gone by: the gull is behind it now.
      const ahead = (g.pos.e - R.pos.e) * R.dir.e + (g.pos.n - R.pos.n) * R.dir.n + (g.pos.h - R.pos.h) * R.dir.h;
      if (ahead < -3) {
        st.judged = true;
        if (armed && flying && st.closest <= NEAR_M) this.nearMiss(off, miss);
        else this.wide();
      }
    }
  }

  private mark(from: V3, dir: V3): void {
    const m = this.m;
    const g = m.gull;
    this.stats.marked++;
    m.knockGull(from, dir, MARK_KNOCK, false);
    g.vel = v3(dir.e * MARK_KNOCK, dir.n * MARK_KNOCK, 2);
    g.breath = 0;
    m.jets.puffs.push({ at: { ...g.pos }, t: m.elapsed, dir: { ...dir }, big: false });
    m.sfx('feathers', g.pos, -2);
    // One incident, one rung (alert.ts), as an aircraft's strike: it stops short of the ladder's top.
    const a = m.alert;
    const add = a.level >= AlertLevel.Alarmed ? Math.min(HEAT.strike, ALERT_TOP - 1 - a.heat) : HEAT.strike;
    if (add > 0) m.raiseAlert('strike', add);
    m.toast(`MARKED: the battery reports one gull, engaged. ${FORM_SAM}, with the radar plot attached`, 'bad');
    if (this.stats.marked === 1) m.sayLine('sam.marked');
  }

  private nearMiss(off: V3, miss: number): void {
    const m = this.m;
    const g = m.gull;
    this.stats.near++;
    const l = miss || 1;
    if (g.mode === Mode.Air) g.shove(v3((off.e / l) * NEAR_PUSH, (off.n / l) * NEAR_PUSH, 1.2));
    m.sfx('sam_pass', g.pos, 0);
    m.sfx('squawk', g.pos, -5, 1.3);
    m.toast('The battery claims a proximity. The umpire has asked for the gull’s statement', 'warn');
    m.sayLineOnce('sam_missed', 'sam.missed');
  }

  private wide(): void {
    const m = this.m;
    this.stats.wide++;
    m.toast(`The battery: one round, practice, at a gull. Missed. ${FORM_SAM}, in quadruplicate`, 'info');
    m.sayLineOnce('sam_missed', 'sam.missed');
  }

  /**
   * The cue on the HUD's watch plate while a battery tracks the gull or its round is after it: words and a sign,
   * never colour alone.
   */
  cue(): { text: string; live: boolean } | undefined {
    const d = this.driver;
    if (!d || !this.m.running) return undefined;
    for (const r of d.runs) {
      if (r.state === 'tracking' && r.engaging === 'gull') {
        const s = Math.ceil(d.lockIn(r));
        return s > 0 ? { text: `Battery tracking you · get behind a roof · ${s} s`, live: false } : { text: 'Battery locked on · get behind a roof', live: true };
      }
      if (r.state === 'away' && r.round?.at === 'gull' && r.round.guided) return { text: 'Practice missile away · get behind a roof', live: true };
    }
    return undefined;
  }

  onEvent(ev: SamEvent): void {
    const m = this.m;
    const d = this.driver;
    const r = d?.run(ev.site);
    if (!r) return;
    const st = this.of(r);
    const here = Math.hypot(m.gull.pos.e - r.eye.e, m.gull.pos.n - r.eye.n);
    switch (ev.what) {
      case 'window':
        this.stats.windows++;
        return;
      case 'track':
        // The warning: the siren from the site, the cue on the plate (cue), Mother once a file.
        if (ev.echo) this.stats.echoes++;
        else {
          this.stats.tracked++;
          m.sayLineOnce('sam_warn', 'sam.warn');
        }
        // (The siren winds up and runs down in 3.4 s; a second turn of the handle if the practice is still on.)
        m.sfx('sam_siren', ev.at, ev.echo ? -2 : 2);
        m.after(SIREN_AGAIN_S, () => {
          if (m.running && r.state === 'tracking') m.sfx('sam_siren', ev.at, ev.echo ? -2 : 2);
        });
        return;
      case 'fire':
        this.stats.fired++;
        m.sfx('sam_launch', ev.at, 0);
        if (ev.echo) {
          m.toast(`The battery tests a practice round on a gull that is not there. ${FORM_SAM}: target, nil`, 'info');
          if (here <= ECHO_SAID_M && m.radioQuiet()) m.sayLineOnce('sam_echo', 'sam.echo');
        } else {
          this.stats.atGull++;
          st.lostT = 0;
          st.closest = Infinity;
          st.judged = false;
        }
        return;
      case 'burst':
        this.bursts.push({ t: m.elapsed, site: ev.site, at: { ...ev.at }, dir: { ...(ev.dir ?? v3(0, 0, 1)) }, on: ev.on ?? 'sky' });
        if (ev.on === 'water') m.sfx('splash', ev.at, 2);
        else m.sfx('chalk_puff', ev.at, 3);
        // A round at the gull that met a roof, or burned out, before it came by: a miss all the same.
        if (!ev.echo && !st.judged) {
          st.judged = true;
          this.wide();
        }
        return;
      case 'standDown':
        this.stats.stoodDown++;
        if (ev.echo) {
          if (ev.why === 'fouled') m.toast(`The battery’s practice is put off: a gull is sitting on the launcher. ${FORM_SAM}, remark 4`, 'info');
          return;
        }
        if (ev.why === 'lost') {
          this.stats.hid++;
          m.toast('The battery stands down: target lost among the rooftops. The round stays on its rail', 'good');
          m.sayLineOnce('sam_hid', 'sam.hid');
        } else if (ev.why === 'near') m.toast('The battery stands down: target inside minimum range. The manual has no page for this', 'info');
        else if (ev.why === 'high') m.toast('The battery stands down: target overhead. The launcher does not bend that way', 'info');
        else if (ev.why === 'blocked') m.toast('The battery stands down: something is in the way of its rail. It will be moved, in writing', 'info');
        else if (ev.why === 'fouled') m.toast(`The battery stands down: a gull is sitting on the launcher. ${FORM_SAM}, remark 4`, 'info');
        else m.toast('The battery stands down: no lock. The radar operator blames the tea', 'info');
        return;
      case 'lapse':
        return;
      case 'reload':
        if (d && d.stats.reloads === 1 && here <= ECHO_SAID_M) m.toast('The battery has drawn a new practice round from stores. It was signed for twice', 'info');
        return;
    }
  }

  /** The review's remark on the practice firings: one at most. */
  remarks(): string[] {
    const s = this.stats;
    const text = (k: 'sam_marked' | 'sam_missed' | 'sam_hid', n: number) => fill(COMMON_REMARKS[k].text, { n });
    if (s.marked > 0) return [text('sam_marked', s.marked)];
    if (s.atGull > 0) return [text('sam_missed', s.atGull)];
    if (s.hid > 0) return [text('sam_hid', s.hid)];
    return [];
  }
}
