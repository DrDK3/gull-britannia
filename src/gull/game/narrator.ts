/**
 * The narrator: "Mother notices". It watches the run (chronicle.ts) and plays the moments in story/reactive.ts when
 * the thing they are about happens: the first take-off that goes wrong, a dive at a sentry, a third chip, a crust off
 * the pavement, an afternoon spent paddling.
 *
 * The rules, so that it is company and not noise:
 *  - Its lines go out as their story priority (nearly all flavour), so the radio drops them when they are stale.
 *  - Never while an urgent line or an alert is fresh (AFTER_URGENT), never over the mission's own talk (it keeps an
 *    estimate of how long the radio is busy, at reading speed), and never two of its own within GAP seconds.
 *  - A moment plays once a campaign ('once', kept in `memory`, which the application saves), once a file ('file'), or
 *    again after COOLDOWN seconds ('cooldown'). A moment held back waits PENDING seconds for a quiet moment and is then
 *    let go (it may come round again).
 *  - Of two or three variants it picks one with its own seeded generator, never the one used last time, so the
 *    mission's generator (guards, flock, parade) is not drawn on and a run plays the same with or without it.
 *
 * DOM-free. The controller (app/game.ts) builds one per operation and puts it in `mission.watchers`.
 */
import { FileBeats } from './beats';
import { Chronicle, type Happening } from './chronicle';
import { GuardState } from './guard';
import { Mode } from './gull';
import type { Mission } from './mission';
import { Rng } from './rng';
import { FILE_IDS, REACTIVE, line, tagOf, toast, type FileId, type RadioLine, type ReactiveMoment } from './story';
import { Voices } from './voices';

/** Seconds between two of the narrator's own lines, at least. */
export const GAP = 25;
/** Seconds of quiet after an urgent line or an alert. */
export const AFTER_URGENT = 10;
/** Seconds a moment may wait for the radio to be free. */
export const PENDING = 20;
/** Seconds before a 'cooldown' moment may play again. */
export const COOLDOWN = 90;
/** Seconds without progress before Mother's first nudge of a run, and between later ones. */
export const SLOW_FIRST = 300;
export const SLOW_AGAIN = 600;
/** The radio's reading speed (characters a second) and the shortest line (s), as app/messages.ts has them. */
const CPS = 15;
const MIN_LINE = 3;

/** What the narrator remembers between operations (saved by the application, with a version). */
export interface NarratorMemory {
  /** 'once' moments already played in this campaign. */
  heard: string[];
  /** The variant last used for each moment. */
  last: Record<string, number>;
  /** Campaign-long counts: stashes, attempts on paper. */
  counts: Record<string, number>;
}

export const emptyMemory = (): NarratorMemory => ({ heard: [], last: {}, counts: {} });

/**
 * The moments that cannot be played yet, and why. Every id in story/reactive.ts is either detected by this file or
 * listed here (tests/gull/narrator.test.ts).
 */
export const NOT_YET: Record<string, string> = {
  clerk_hit: 'Mr Widger is not a target: a drop passes through him.',
  officer_hit: 'Colonel Grushkov is not a target: a drop passes through him.',
  hobby: 'Superseded: the base mission already says ‘three times is a hobby’ on the third hit on any guard (common.hit_thrice).',
};

/** One line the narrator has said, for tests and the report. */
export interface Said {
  id: string;
  t: number;
  line: RadioLine;
}

const byId = new Map(REACTIVE.map((r) => [r.id, r]));

export class Narrator {
  readonly chronicle: Chronicle;
  /** The file's own beats that the mission does not play itself (beats.ts). */
  readonly beats: FileBeats;
  /** People in the scene saying things (voices.ts). */
  readonly voices: Voices;
  readonly rng: Rng;
  readonly file: FileId | undefined;
  /** Everything it has said this run. */
  readonly said: Said[] = [];
  /** Set false to keep it quiet (it still keeps the chronicle). */
  enabled = true;

  private readonly playedThisRun = new Set<string>();
  private readonly lastPlayed = new Map<string, number>();
  private pending: { id: string; since: number; force: boolean }[] = [];
  private lastOwn = -1e9;
  private busyUntil = 0;
  private quietUntil = 0;
  // Continuous conditions: how long each has held.
  private everAirborne = false;
  private highFor = 0;
  private stallFor = 0;
  private kiteFor = 0;
  private floatFor = 0;
  private friendsFor = 0;
  private lastProgress = 0;
  /** How many times Mother has nudged this run. */
  private nudges = 0;
  private outOfBounds = 0;
  private misses = 0;
  private grabs: Record<string, number> = {};

  constructor(
    readonly m: Mission,
    readonly memory: NarratorMemory = emptyMemory(),
    seed = 1967,
  ) {
    this.chronicle = new Chronicle(m);
    // Its own generator: the mission's is never drawn on.
    this.rng = new Rng((seed ^ 0x5eed) >>> 0);
    this.file = (FILE_IDS as string[]).includes(m.id) ? (m.id as FileId) : undefined;
    this.beats = new FileBeats(m, this.chronicle, this.file);
    this.voices = new Voices(m, this.file, seed);
  }

  /** Put it to work on its mission. */
  attach(): this {
    this.m.watchers.push(this);
    return this;
  }

  /** Treat a moment as already played this run (tests, and a mission that has said the same thing its own way). */
  markPlayed(id: string): void {
    this.playedThisRun.add(id);
  }

  /** Undo markPlayed. */
  forget(id: string): void {
    this.playedThisRun.delete(id);
  }

  step(dt: number): void {
    const c = this.chronicle;
    c.step();
    this.beats.step(c.happened);
    this.voices.step();
    const t = this.m.elapsed;
    this.hearRadio(c.happened, t);
    for (const id of this.detect(c.happened, dt, t)) this.want(id, t);
    this.flush(t);
  }

  // ------------------------------------------------------------------ the radio, as the player hears it

  /** Keep an estimate of when the radio will next be free, and of the last urgent moment. */
  private hearRadio(h: Happening[], t: number): void {
    for (const e of h) {
      if (e.kind === 'radio') {
        this.busyUntil = Math.max(this.busyUntil, t) + Math.max(MIN_LINE, e.text.length / CPS) + 0.35;
        if (e.priority === 'urgent') this.quietUntil = Math.max(this.quietUntil, t + AFTER_URGENT);
      } else if (e.kind === 'banner' && (e.tone === 'bad' || e.tone === 'warn')) this.quietUntil = Math.max(this.quietUntil, t + AFTER_URGENT);
    }
  }

  /** Is the radio free for a line of ours now? */
  quiet(t: number): boolean {
    return t >= this.busyUntil && t >= this.quietUntil && t - this.lastOwn >= GAP;
  }

  // ------------------------------------------------------------------ deciding

  private allowed(r: ReactiveMoment): boolean {
    if (r.files && (!this.file || !r.files.includes(this.file))) return false;
    if (r.repeat === 'once' && this.memory.heard.includes(r.id)) return false;
    if (r.repeat === 'file' && this.playedThisRun.has(r.id)) return false;
    if (r.repeat === 'cooldown') {
      const last = this.lastPlayed.get(r.id);
      if (last !== undefined && this.m.elapsed - last < COOLDOWN) return false;
    }
    return true;
  }

  /** A moment's event has happened. Endings (`force`) go out at once, in turn after what is already being said. */
  private want(id: string, t: number): void {
    const r = byId.get(id);
    if (!r || !this.allowed(r) || this.pending.some((p) => p.id === id)) return;
    // (the lead, O-108) A file that is standing easy has its last words to say: nothing new is remarked on, and where
    // the file's own people have those words the remark on the delivery is given up too (the sheet came 28 to 36 s after File 2's Order).
    if (r.event === 'deliver' ? this.m.ownLastWords : this.m.standingEasy()) return;
    this.pending.push({ id, since: t, force: r.event === 'deliver' });
  }

  private flush(t: number): void {
    this.pending = this.pending.filter((p) => t - p.since <= PENDING);
    if (!this.enabled) {
      this.pending = [];
      return;
    }
    const i = this.pending.findIndex((p) => p.force || this.quiet(t));
    if (i < 0) return;
    const p = this.pending.splice(i, 1)[0]!;
    const r = byId.get(p.id)!;
    if (!this.allowed(r)) return;
    this.play(r, t);
  }

  private play(r: ReactiveMoment, t: number): void {
    const last = this.memory.last[r.id];
    const choices = r.variants.map((_, i) => i).filter((i) => r.variants.length < 2 || i !== last);
    const k = choices[Math.floor(this.rng.next() * choices.length)]!;
    const l = r.variants[k]!;
    this.memory.last[r.id] = k;
    if (r.repeat === 'once') this.memory.heard.push(r.id);
    this.playedThisRun.add(r.id);
    this.lastPlayed.set(r.id, t);
    this.lastOwn = t;
    this.say(l);
    this.said.push({ id: r.id, t, line: l });
  }

  private say(l: RadioLine): void {
    const m = this.m;
    const n = m.events.length;
    m.say(tagOf(l.speaker), l.text, 5, l.priority);
    // Ours: the chronicle marks it, and the estimate of the radio counts it like any other line. (A line that teaches
    // may wait in the mission for room on the radio, U-3: it is counted when it goes, as anyone's.)
    const e = m.events[n];
    if (e) this.chronicle.mine.add(e);
  }

  // ------------------------------------------------------------------ detecting

  /** The moments whose event has happened in this step. */
  private detect(h: Happening[], dt: number, t: number): string[] {
    const m = this.m;
    const g = m.gull;
    const s = m.stats;
    const out: string[] = [];
    const count = (k: string, by = 1) => (this.memory.counts[k] = (this.memory.counts[k] ?? 0) + by);

    for (const e of h) {
      switch (e.kind) {
        case 'takeoff':
          this.everAirborne = true;
          break;
        case 'land':
          if (e.water) out.push('splashdown');
          break;
        case 'tumble':
          out.push('tumble_first');
          if (e.n === 3) out.push('tumble_third');
          break;
        case 'perch':
          if (e.id === 'canopy') out.push('canopy');
          if (e.id === 'dorothy:wheelhouse' && m.objectiveState('deliver') === 'hidden') out.push('early_drop');
          break;
        case 'grab': {
          const n = (this.grabs[e.item.kind] = (this.grabs[e.item.kind] ?? 0) + 1);
          if (e.item.kind === 'bun' && n === 2) out.push('bun_second');
          break;
        }
        case 'food': {
          const f = e.food;
          if (f.kind === 'chip' && f.how === 'eaten' && s.food.filter((x) => x.kind === 'chip' && x.how === 'eaten').length === 3) out.push('chip_third');
          if (f.kind === 'crust') out.push('crust');
          if (f.kind === 'fishhead') out.push('fishhead');
          if (f.kind === 'worm') out.push('mud_worm');
          if (f.kind === 'pasty' && !this.chronicle.facts.pastySeen) out.push('pasty_unseen');
          if (f.how === 'stashed') {
            const n = count('stashes');
            if (n === 1) out.push('pantry_first');
            if (n === 3) out.push('pantry_third');
          }
          break;
        }
        case 'setDown':
          if (e.n === 2) out.push('set_down_twice');
          break;
        case 'paperBite':
          if (count('paperBites') >= 2) out.push('eat_paper_second');
          break;
        case 'hit':
          if (e.key.startsWith('tea:') && e.n === 2) out.push('tea_twice');
          if (e.key === 'voronova') out.push('adjutant_hit');
          if (s.longestFall >= 25) out.push('long_drop');
          break;
        case 'guardState':
          if (e.prev === GuardState.Search && e.now === GuardState.Return && !e.guard.civilian) out.push('gave_up');
          break;
        case 'objective':
          this.lastProgress = t;
          if (e.id === 'deliver' && e.state === 'done') {
            const chased = m.guards.some((x) => !x.civilian && (x.state === GuardState.Alert || x.state === GuardState.Search));
            if (s.spotted === 0 && s.questions === 0) out.push('ghost_delivery');
            else if (chased || m.alert.level >= 3) out.push('loud_delivery');
          }
          break;
        case 'radio':
          if (!e.mine && e.text === line('common.out_of_bounds') && ++this.outOfBounds === 2) out.push('out_far');
          if (!e.mine && this.file === 'm2') {
            if (e.text === line('m2.miss') && ++this.misses === 2) out.push('wing_miss_twice');
            else if (e.text === line('m2.held') || e.text === line('m2.held_elsewhere') || e.text === line('m2.broken')) this.misses = 0;
          }
          break;
        case 'toast':
          if (this.file === 'm2' && e.text === toast('m2', 'notRoost')) out.push('signal_no_wing');
          break;
        case 'banner':
          if (e.text === 'FORMATION BROKEN' && this.chronicle.facts.banners[e.text] === 2) out.push('wing_twice');
          break;
        default:
          break;
      }
    }

    // Conditions that hold for a while.
    if (!this.everAirborne && g.isAirborne()) this.everAirborne = true;
    if (!this.everAirborne && t > 20) {
      const nest = m.perches.find((p) => p.id === 'nest');
      if (nest && Math.hypot(nest.pos.e - g.pos.e, nest.pos.n - g.pos.n) < 3) out.push('idle_nest');
    }
    // The flight model's own report: a hop, a stall, kiting in a headwind.
    if (g.events.hop) out.push('hop_first');
    this.stallFor = g.mode === Mode.Air && g.airState === 'stall' ? this.stallFor + dt : 0;
    if (this.stallFor > 2) out.push('stall');
    this.kiteFor = g.mode === Mode.Air && g.kiting ? this.kiteFor + dt : 0;
    if (this.kiteFor > 5) out.push('kite');
    const up = g.pos.h - m.world.waterLevel;
    this.highFor = g.mode === Mode.Air && up > 80 ? this.highFor + dt : 0;
    if (this.highFor > 10) out.push('high');
    this.floatFor = g.mode === Mode.Water ? this.floatFor + dt : 0;
    if (this.floatFor > 30) out.push('paddling');
    const settled = g.mode === Mode.Ground && g.speed() < 0.6;
    this.friendsFor = settled && m.company > 0 ? this.friendsFor + dt : 0;
    if (this.friendsFor > 10) out.push('among_friends');
    // A nudge when nothing has moved for a long while: after five minutes the first time, then ten apart, so a
    // player enjoying the view is not nagged.
    if (t - this.lastProgress > (this.nudges === 0 ? SLOW_FIRST : SLOW_AGAIN)) {
      this.lastProgress = t;
      this.nudges++;
      out.push('slow_file');
    }
    // Over Kingswear: the far bank, east of the river, over land.
    if (g.pos.e > -20 && g.pos.n > -300 && g.pos.n < 700 && m.world.cellTop(g.pos.e, g.pos.n) > m.world.waterLevel + 1) out.push('kingswear');
    // How the gull looks to the guards, in the HUD's words.
    const why = m.conspicuousReason;
    if (why === 'loitering alone') out.push('loiter');
    if (why.startsWith('hovering alone')) out.push('hover');
    if (why === 'inside the cordon') out.push('cordon');
    // A dive at a guard, and a long look at one from close by.
    const soldiers = m.guards.filter((x) => !x.civilian);
    const near = (r: number) => soldiers.some((x) => Math.hypot(x.pos.e - g.pos.e, x.pos.n - g.pos.n, x.pos.h - g.pos.h) < r);
    if (g.mode === Mode.Air && g.speed() > 25 && g.vel.h < -5 && near(30)) out.push('fast_dive');
    if (g.scouting && near(10)) out.push('stare');
    // File 1's people, from a perch.
    if (this.file === 'm1' && settled) {
      const w = (m as unknown as { watch?: { courier: { pos: { e: number; n: number; h: number } }; courierPhase: string; baker: { pos: { e: number; n: number; h: number }; routineStep: number; state: number } } }).watch;
      const away = (p: { e: number; n: number; h: number }) => Math.hypot(p.e - g.pos.e, p.n - g.pos.n, p.h - g.pos.h);
      if (w && w.courierPhase === 'lunch' && away(w.courier.pos) < 10) out.push('courier_near');
      if (w && w.baker.routineStep === 0 && w.baker.state === GuardState.Routine && away(w.baker.pos) < 8) out.push('pascoe_near');
      const mug = (m as unknown as { mug?: { pos: { e: number; n: number; h: number } } }).mug;
      if (mug && Math.hypot(mug.pos.e - g.pos.e, mug.pos.n - g.pos.n) < 1.3 && Math.abs(mug.pos.h - g.pos.h) < 1.2) out.push('mug');
    }
    // Borovsky has netted the gull and let it go (File 3 on): perched near him afterwards. Any mission that keeps a
    // `netted` flag and a NetMan (nets.ts) on a guard whose id starts 'borovsky' gives this.
    const net = m as unknown as { netted?: boolean; netMan?: { caught: boolean } };
    if (net.netted && !net.netMan?.caught && settled) {
      const b = m.guards.find((x) => x.id.startsWith('borovsky'));
      if (b && Math.hypot(b.pos.e - g.pos.e, b.pos.n - g.pos.n, b.pos.h - g.pos.h) < 8) out.push('borovsky_after');
    }
    // A Wing hit on the Marshal (Mission 2 counts them).
    const marshal = (m as unknown as { marshalHits?: { wing: number } }).marshalHits;
    if (marshal && marshal.wing > 0) out.push('marshal_wing');
    // handoff: m4. File 4's deck plates: the crew heard the gull's feet (Mission4 counts them).
    const plates = (m as unknown as { platesHeard?: number }).platesHeard;
    if (plates && plates > 0) out.push('plates');
    // handoff: m5. File 5's dog: food carried near him, not near enough to lure him (Mission5.dogFood).
    if ((m as unknown as { dogFood?: boolean }).dogFood) out.push('dog_food');
    // handoff: m6. File 6, after dark: flying high against the sky; and back on the nest before the ring is left.
    if (this.file === 'm6') {
      if (g.mode === Mode.Air && g.pos.h - m.world.waterLevel > 40) out.push('night_high');
      const ring = (m as unknown as { ringAt?: number }).ringAt ?? -1;
      if (settled && g.perch?.id === 'nest' && ring < 0 && m.elapsed > 30) out.push('last_look');
    }
    return out;
  }
}

/** Every reactive moment's id, with whether this file detects it. */
export function coverage(): { id: string; live: boolean; why?: string }[] {
  return REACTIVE.map((r) => ({ id: r.id, live: !(r.id in NOT_YET), why: NOT_YET[r.id] }));
}
