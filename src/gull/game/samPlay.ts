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
 * - **The waking** (agent launchers, the owner, 22 December 2026): each step this tells the driver where each site's
 *   radar holds a flying gull within WAKE_M (`seen`), which launchers must wait for a gull standing in their
 *   revetments (`SamLay.waits`) and, once, where each launcher may be laid without its rails meeting anything drawn
 *   (`freeTable`). A site that only follows cries no wolf: a short klaxon from the site on a proper waking (never in a
 *   file's lessons), the traverse's whine while its launchers move, the lamp, and Mother once a file, as colour
 *   (`sam.follow`). No plate, no siren, no rung: those are a practice's alone.
 */
import { ALERT_TOP, AlertLevel, HEAT } from './alert';
import { Mode } from './gull';
import type { Mission } from './mission';
import { isAlive, type MoverSolid } from './movers';
import { SAM_POLICY, SAM_QUIET_S, WAKE_FILES, WAKE_M, type FreeTable, type SamEvent, type SamLay, type SamPractice, type SamRun, type SamSiteId } from './samPractice';
import { BATTERY_CREW, BATTERY_CREW_GROUP, railAxis } from './battery';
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
/** (launchers) A launcher's table of free lays: every FREE_BINS of a turn, and its lift every FREE_LIFT_DEG or so. */
export const FREE_BINS = 72;
const FREE_LIFT_DEG = 6;
/** Bearings of a table worked out a step (each 1.4 to 2.4 ms on the real town here: a launcher's table in 18 steps, a site's in two seconds). */
const FREE_BINS_STEP = 4;
/** The table is worked out, a launcher a step, once the gull comes within this of the site's waking range (m). */
const FREE_MARGIN_M = 200;
/** The klaxon's level (dB). (the lead) It is a sound of its own now, two barks in one ('sam_klaxon': fx/defs/machines.ts), not the siren run fast. */
const KLAXON_DB = -4;
/** (the lead, O-79) At the klaxon a man with field glasses keeps his arm out this long (s, and up to 2 s more by who he is); the duty officer writes this long. */
export const CREW_POINT_S = 6;
export const CREW_NOTE_S = 4;
/** The traverse's whine while a site's launchers move, at most once in this long (s), heard within this (m). */
const WHINE_EVERY_S = 1.6;
const WHINE_HEARD_M = 450;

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
  /** (launchers) The radar holds the gull at the last look, practice or none. */
  radar: boolean;
  sightIn: number;
  /** A round at the gull: the radar's line broken (s), the nearest it has come, and whether its pass is judged. */
  lostT: number;
  closest: number;
  judged: boolean;
}

export class SamPlay {
  readonly stats = { windows: 0, tracked: 0, echoes: 0, fired: 0, atGull: 0, marked: 0, near: 0, wide: 0, stoodDown: 0, hid: 0, unguided: 0, woke: 0, klaxons: 0, byWake: 0, crew: 0 };
  /** (launchers) When each site last whined (mission s). */
  private readonly whined = new Map<SamSiteId, number>();
  /** The bursts lately (BURST_SHOWN_S), for the drawing. */
  readonly bursts: SamBurst[] = [];
  private readonly sight = new Map<SamSiteId, Sight>();
  private lessonsOverAt: number | undefined;

  constructor(private readonly m: Mission) {}

  /** The driver, if the world has one (the tests' stand-in towns may not). */
  get driver(): SamPractice | undefined {
    return this.m.world.movers.driver<SamPractice>('sam');
  }

  /**
   * (the lead, O-79) The klaxon is for the crew too: the men with field glasses point the gull out and keep the arm
   * out while the launchers come round, and the duty officer looks up from his clipboard, then writes it down. A
   * thing seen and no more (Townsfolk.call): no voice, no incident, and Mother says nothing of it.
   */
  private callCrew(site: SamSiteId): void {
    const people = this.m.people.driver;
    if (!people) return;
    BATTERY_CREW.forEach((c, k) => {
      if (c.site !== site) return;
      if (people.call(BATTERY_CREW_GROUP + k, c.prop === 'glasses' ? 'point' : 'note', c.prop === 'glasses' ? CREW_POINT_S + (k % 3) : CREW_NOTE_S)) this.stats.crew++;
    });
  }

  private of(r: SamRun): Sight {
    let s = this.sight.get(r.site.id);
    if (!s) this.sight.set(r.site.id, (s = { sees: false, radar: false, sightIn: 0, lostT: 0, closest: Infinity, judged: true }));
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
      return (!!mv && r.lays.some((l) => l.rails.includes(mv))) || isAlive(s);
    };
  }

  /** Whether the rail's line is clear of everything drawn for LAUNCH_CLEAR_M ahead of the round's nose. */
  private launchClear(d: SamPractice, r: SamRun): boolean {
    const a = d.rail(r, 0);
    const end = v3(a.nose.e + a.dir.e * LAUNCH_CLEAR_M, a.nose.n + a.dir.n * LAUNCH_CLEAR_M, a.nose.h + a.dir.h * LAUNCH_CLEAR_M);
    return !this.m.world.raycast(a.nose, end, 0, this.through(r));
  }

  /** (launchers) May a site wake in this file now: a file of WAKE_FILES, in play (in its lessons too, without a sound). */
  following(): boolean {
    const m = this.m;
    return m.running && !m.completed && !m.finished && WAKE_FILES.has(m.id);
  }

  /** (launchers) A launcher's table of free lays being worked out: the next bearing to try, and the table so far. */
  private building: { lay: SamLay; next: number; table: FreeTable } | undefined;

  /** (launchers) The lifts a launcher's table is kept at: its stops, and about every FREE_LIFT_DEG between. */
  static freeLifts(l: SamLay): number[] {
    const lifts: number[] = [];
    const k = Math.max(1, Math.round(((l.stops[1] - l.stops[0]) * 180) / Math.PI / FREE_LIFT_DEG));
    for (let i = 0; i <= k; i++) lifts.push(l.stops[0] + ((l.stops[1] - l.stops[0]) * i) / k);
    return lifts;
  }

  /**
   * (launchers) Whether a launcher laid on bearing `brg` (deg) and lift `lift` (rad) has its missiles' lines clear of
   * everything drawn but its own base and the batteries' missiles: each missile's axis, four lines about it as far out
   * as the booster, and the launch beam's line under it, along the beam.
   */
  layClear(l: SamLay, brg: number, lift: number): boolean {
    const w = this.m.world;
    const L = l.piece.spec;
    const own = l.piece.id;
    const through = (s: ScenerySolid) => {
      const mv = (s as Partial<MoverSolid>).mover;
      if (mv && mv.kind === 'missile') return true;
      return isAlive(s) || (s as { group?: string }).group === own;
    };
    const R = L.missile.boosterD / 2 + 0.1;
    const ahead = L.missile.length - L.tail;
    for (let rail = 0; rail < L.rails; rail++) {
      const a = railAxis(l.piece.at, l.base, L, brg, lift, rail);
      const len = Math.hypot(a.nose.e - a.tail.e, a.nose.n - a.tail.n, a.nose.h - a.tail.h);
      const u = v3((a.nose.e - a.tail.e) / len, (a.nose.n - a.tail.n) / len, (a.nose.h - a.tail.h) / len);
      const side = v3(Math.cos((brg * Math.PI) / 180), -Math.sin((brg * Math.PI) / 180), 0);
      const up = v3(side.n * u.h - side.h * u.n, side.h * u.e - side.e * u.h, side.e * u.n - side.n * u.e);
      // [across, up, from (m along the missile from its tail), to]
      const lines: [number, number, number, number][] = [
        [0, 0, 0, len],
        [R, 0, 0, len],
        [-R, 0, 0, len],
        [0, R, 0, len],
        [0, -R, 0, len],
        [0, -(L.overBeam + 0.2), L.tail * 0.25, L.tail + ahead * 0.62],
      ];
      for (const [sx, uy, f0, f1] of lines) {
        const at = (f: number) => v3(a.tail.e + u.e * f + side.e * sx + up.e * uy, a.tail.n + u.n * f + side.n * sx + up.n * uy, a.tail.h + u.h * f + side.h * sx + up.h * uy);
        if (w.raycast(at(f0), at(f1), 0, through)) return false;
      }
    }
    return true;
  }

  /**
   * (launchers) Where a launcher may be laid: for every bearing of FREE_BINS and lift of its table, whether it is
   * clear (layClear). Its pose at rest is always free (it is drawn there). Worked out whole here (the tests); in play,
   * FREE_BINS_STEP bearings a step (`buildTables`).
   */
  freeTable(l: SamLay, from = 0, to = FREE_BINS, table?: FreeTable): FreeTable {
    const lifts = table?.lifts ?? SamPlay.freeLifts(l);
    const t0 = table ?? { bins: FREE_BINS, lifts, ok: new Uint8Array(FREE_BINS * lifts.length) };
    for (let t = from; t < to; t++) for (let e = 0; e < lifts.length; e++) t0.ok[t * lifts.length + e] = this.layClear(l, (t * 360) / FREE_BINS, lifts[e]!) ? 1 : 0;
    if (to >= FREE_BINS) {
      const tr = Math.round((((((l.rest.traverse * 180) / Math.PI) % 360) + 360) % 360) / (360 / FREE_BINS)) % FREE_BINS;
      let er = 0;
      while (er < lifts.length - 1 && lifts[er + 1]! <= l.rest.elevation + 1e-9) er++;
      for (const dt of [-1, 0, 1]) for (const de of [0, 1]) t0.ok[((tr + dt + FREE_BINS) % FREE_BINS) * lifts.length + Math.min(lifts.length - 1, er + de)] = 1;
    }
    return t0;
  }

  /** (launchers) A few bearings more of the next launcher's table near the gull; a launcher's table is given when whole. */
  private buildTables(r: SamRun): void {
    if (!this.building) {
      const lay = r.lays.find((x) => !x.free);
      if (!lay) return;
      this.building = { lay, next: 0, table: { bins: FREE_BINS, lifts: SamPlay.freeLifts(lay), ok: new Uint8Array(FREE_BINS * SamPlay.freeLifts(lay).length) } };
    }
    const b = this.building;
    const to = Math.min(FREE_BINS, b.next + FREE_BINS_STEP);
    this.freeTable(b.lay, b.next, to, b.table);
    b.next = to;
    if (to >= FREE_BINS) {
      b.lay.free = b.table;
      this.building = undefined;
    }
  }

  /**
   * Each step, before the movers': tell every site where its radar holds the gull (for a practice, and for a waking),
   * whether its rail's line is clear, whether a gull is at the practice launcher, and which launchers must wait for a
   * gull in their revetments. (The driver has no world to look through; this has.)
   */
  watch(): void {
    const d = this.driver;
    if (!d) return;
    const m = this.m;
    if (this.lessonsOverAt === undefined && m.running && !m.inLessons()) this.lessonsOverAt = m.elapsed;
    while (this.bursts.length && m.elapsed - this.bursts[0]!.t > BURST_SHOWN_S) this.bursts.shift();
    const may = this.allowed();
    d.allowed = may;
    const follow = this.following();
    d.following = follow;
    // A launcher in play moves only once its table of free lays is whole.
    d.checked = true;
    const g = m.gull;
    for (const r of d.runs) {
      const st = this.of(r);
      const L = r.launcher.at;
      r.fouled = Math.hypot(g.pos.e - L[0], g.pos.n - L[1]) < FOUL_M && g.pos.h < r.base + FOUL_OVER_M;
      r.target = undefined;
      r.seen = undefined;
      const far = Math.hypot(g.pos.e - r.eye.e, g.pos.n - r.eye.n);
      // (launchers) Each launcher's table of free lays, a launcher a step, once the gull draws near the site.
      if (far < WAKE_M[r.site.id] + FREE_MARGIN_M && (!this.building || r.lays.includes(this.building.lay))) this.buildTables(r);
      // (launchers) A launcher waits while a gull stands in its revetment and not on the launcher itself.
      for (const l of r.lays) {
        const onIt = !!g.riding?.mover && l.rails.includes(g.riding.mover as never);
        l.waits = g.mode !== Mode.Air && !onIt && Math.hypot(g.pos.e - l.piece.at[0], g.pos.n - l.piece.at[1]) < r.site.revetment.inner + 0.5 && g.pos.h < l.base + 8;
      }
      const practising = r.state === 'watch' || r.state === 'tracking' || r.state === 'away';
      const waking = follow && far <= WAKE_M[r.site.id];
      if (!practising && !waking) {
        st.sees = false;
        st.sightIn = 0;
        continue;
      }
      if (--st.sightIn <= 0) {
        st.sightIn = r.state === 'away' ? SIGHT_AWAY : SIGHT_EVERY;
        st.radar = this.radarSees(r);
        // A practice finds its target only while it may; a round already away is steered while the radar holds it. A
        // gull inside the minimum range is not taken up (one that comes inside it later stands the battery down).
        st.sees = practising && (r.state === 'away' || may) && st.radar && (r.state !== 'watch' || far >= r.fig.near);
        if (r.state === 'tracking') r.clear = this.launchClear(d, r);
      }
      if (st.sees) r.target = { e: g.pos.e, n: g.pos.n, h: g.pos.h };
      if (waking && st.radar) r.seen = { e: g.pos.e, n: g.pos.n, h: g.pos.h };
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
      // (launchers) The traverse's whine while the site's launchers come round, within earshot.
      if (r.moving && m.running && !m.inLessons() && m.elapsed - (this.whined.get(r.site.id) ?? -Infinity) >= WHINE_EVERY_S && Math.hypot(g.pos.e - r.eye.e, g.pos.n - r.eye.n) < WHINE_HEARD_M) {
        this.whined.set(r.site.id, m.elapsed);
        m.sfx('sam_traverse', { e: r.eye.e, n: r.eye.n, h: r.eye.h - 2 }, -4);
      }
    }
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
        if (ev.byWake) this.stats.byWake++;
        return;
      case 'wake':
        // (launchers) The site has woken for the gull. A proper waking barks twice from the site, never over a lesson.
        this.stats.woke++;
        if (ev.klaxon) this.callCrew(ev.site);
        if (ev.klaxon && !m.inLessons()) {
          this.stats.klaxons++;
          m.sfx('sam_klaxon', ev.at, KLAXON_DB);
          // Mother once a file, as colour into a quiet radio, and not when this pass is a practice (its siren says it).
          if (!ev.byWake && m.elapsed > 0) m.sayLineOnce('sam_follow', 'sam.follow');
        }
        return;
      case 'stand':
      case 'sleep':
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
