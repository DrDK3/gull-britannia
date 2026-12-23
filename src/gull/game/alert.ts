/**
 * The mission's alert ladder: calm → suspicious → searching → alarmed, and the top.
 *
 * A guard's suspicion is his own and fades; the ladder is the garrison's memory. Every incident (a question mark, a
 * sighting, a hit that was plainly no accident, a theft found out, a shout) adds heat, and each rung the heat reaches
 * changes the level for the rest of the operation: the mission answers `onAlertLevel` with a sentry who looks up more,
 * a second watcher, papers that are covered. At the top the operation is in real danger (File 1: the courier is sent
 * for; Files 3 to 6: Lockdown).
 *
 * ONE INCIDENT, ONE RUNG (the owner's rule, in every file). A single mistake costs one rung at most, however many
 * guards notice it and however many alarms follow from it in the same few seconds:
 *
 * - An incident is opened by a raise (`raise` with heat to add) while no incident is open. The rung the ladder
 *   stands on at that moment is the incident's rung.
 * - It stays open for `INCIDENT_SPELL` seconds from that first raise, and no longer: later raises do not stretch it,
 *   so a player who keeps making mistakes keeps opening new incidents, and can still be lost.
 * - Every raise while it is open belongs to it: it is logged and adds heat, but the heat stops one short of the rung
 *   two above the incident's rung. So an incident lifts the ladder one rung at most; from "searching" it can reach
 *   "alarmed" but not the top.
 * - A raise after the spell has run out opens a new incident from wherever the ladder then stands.
 * - Only an incident opened on "alarmed" can reach the top. So the top always takes a separate mistake made after the
 *   ladder reached "alarmed", and the base mission has Mother warn the player when it does (the file's `mN.alarmed`
 *   beat). Each climb is announced once (mission.ts: one banner, and a second sighting in the same incident adds no
 *   banner of its own).
 *
 * Heat cools when nothing is happening, but never by more than one rung below the highest it has reached: the world
 * forgives a little, and remembers the rest. DOM-free and deterministic.
 */

export const AlertLevel = { Calm: 0, Suspicious: 1, Searching: 2, Alarmed: 3 } as const;
export type AlertLevelId = (typeof AlertLevel)[keyof typeof AlertLevel];
export const ALERT_LEVEL_NAMES = ['calm', 'suspicious', 'searching', 'alarmed'] as const;

/** Heat at which each rung starts, and the top of the ladder. */
export const ALERT_RUNGS = [0, 20, 50, 80] as const;
export const ALERT_TOP = 100;

/** The rung a heat stands on. */
export function levelAt(heat: number): AlertLevelId {
  if (heat >= ALERT_RUNGS[3]) return AlertLevel.Alarmed;
  if (heat >= ALERT_RUNGS[2]) return AlertLevel.Searching;
  if (heat >= ALERT_RUNGS[1]) return AlertLevel.Suspicious;
  return AlertLevel.Calm;
}

/** What each kind of incident adds. */
export const HEAT = {
  /** A soldier wonders about the gull: the question mark. */
  question: 20,
  /** A soldier is sure: the exclamation mark. */
  spotted: 30,
  /** The papers are found to be gone. */
  theft: 30,
  /** Papers found lying about and put back. */
  recovered: 20,
  /** A first hit on a man (bad luck), a second (a question), a third and later (he knows). */
  hit: [10, 20, 10],
  /** A first hit on his tea. */
  tea: 5,
  /** A civilian shouts at a gull. */
  shout: 10,
  /** A long call that a soldier heard. */
  call: 4,
  /** handoff: (jets) A gull struck an aircraft of the Air Regiment: one incident, one rung (owner, 11 Dec 2026). */
  strike: 30,
} as const;

export type AlertIncident = keyof typeof HEAT | 'script';

export interface AlertRecord {
  /** Mission time (s). */
  t: number;
  kind: AlertIncident;
  add: number;
  /** Heat after it. */
  heat: number;
}

/** How long an incident stays open after the raise that opened it (s): see the top of this file. */
export const INCIDENT_SPELL = 4;

/** An incident: the one open now, or the last. */
export interface AlertIncidentSpell {
  /** Mission time it was opened (s), and its number (1, 2…). */
  t: number;
  n: number;
  /** The rung the ladder stood on when it opened. */
  from: AlertLevelId;
  /** The kinds raised in it so far, each once, in order. */
  kinds: AlertIncident[];
}

/** Seconds of quiet before the heat starts to cool, and how fast it cools (per second). */
const COOL_AFTER = 15;
const COOL_RATE = 1;

export class AlertLadder {
  /** 0 to 100. */
  heat = 0;
  level: AlertLevelId = AlertLevel.Calm;
  /** The highest rung reached. */
  peak: AlertLevelId = AlertLevel.Calm;
  /** The heat reached the top: latched. */
  toppedOut = false;
  /** Seconds since the last incident or the last time a guard was stirred up. */
  quiet = 0;
  /** Seconds spent on each rung. */
  readonly seconds = [0, 0, 0, 0];
  /** Every raise, in order: for the review, and for tests. */
  readonly log: AlertRecord[] = [];
  /** Separate incidents so far, and the latest (open or not). */
  incidents = 0;
  incident: AlertIncidentSpell | undefined;

  get name(): string {
    return ALERT_LEVEL_NAMES[this.level];
  }

  get peakName(): string {
    return ALERT_LEVEL_NAMES[this.peak];
  }

  /** How far up the current rung the heat is, 0 to 1: a meter between two rungs. */
  get progress(): number {
    const lo = ALERT_RUNGS[this.level];
    const hi = this.level < 3 ? ALERT_RUNGS[this.level + 1]! : ALERT_TOP;
    return Math.max(0, Math.min(1, (this.heat - lo) / (hi - lo)));
  }

  /** handoff: m6. Heat it never cools below, whatever the peak (File 6 starts at "searching" and stays there). */
  minimum = 0;
  /**
   * (U-11, the fourth review) Why the ladder stands where it does before anything has happened, for the alert plate:
   * File 6's "after dark" (any gull flying after dark is to be regarded). Undefined in a file that opens calm.
   */
  standing: string | undefined;

  /** The rung the ladder stands on before anything has happened (`minimum`): File 6's "searching"; elsewhere calm. */
  get standingLevel(): AlertLevelId {
    return levelAt(this.minimum);
  }

  /**
   * (W-1) Whether the garrison is roused: searching or worse, and above the rung the file stands on. It is what the
   * interface calls the moment that matters. File 6 stands on "searching" all night, and read by the level alone its
   * whole night was that moment: no lesson's prompt, wind mark or toast was ever on its screen.
   */
  get roused(): boolean {
    return this.level >= AlertLevel.Searching && this.level > this.standingLevel;
  }

  /** The heat below which it will not cool: one rung under the peak (and never below `minimum`). */
  get floor(): number {
    return Math.max(ALERT_RUNGS[Math.max(this.peak - 1, 0)]!, this.minimum);
  }

  /** True if an incident is open at mission time `t`: a raise now would belong to it. */
  isOpen(t: number): boolean {
    return !!this.incident && t - this.incident.t < INCIDENT_SPELL;
  }

  /** True if the incident open at `t` has already had a raise of `kind`: another man seeing the same thing. */
  hasHad(kind: AlertIncident, t: number): boolean {
    return this.isOpen(t) && this.incident!.kinds.includes(kind);
  }

  /** The most heat the open incident may bring: one short of the rung two above its own, or the top from "alarmed". */
  private ceiling(): number {
    const from = this.incident!.from;
    return from >= AlertLevel.Alarmed ? ALERT_TOP : (ALERT_RUNGS[from + 2] ?? ALERT_TOP) - 1;
  }

  /** A raise: part of the incident open at `t`, or the start of a new one. Returns the level after it. */
  raise(kind: AlertIncident, add: number, t = 0): AlertLevelId {
    if (add <= 0 || this.stood) return this.level;
    if (!this.isOpen(t)) {
      this.incidents++;
      this.incident = { t, n: this.incidents, from: this.level, kinds: [] };
    }
    const inc = this.incident!;
    if (!inc.kinds.includes(kind)) inc.kinds.push(kind);
    // Never lower than it was (a ladder already above the ceiling, by `minimum` or a script, stays where it is).
    this.heat = Math.max(this.heat, Math.min(this.heat + add, this.ceiling(), ALERT_TOP));
    this.quiet = 0;
    this.log.push({ t, kind, add, heat: this.heat });
    if (this.heat >= ALERT_TOP) this.toppedOut = true;
    return this.settle();
  }

  /**
   * (review 9, Z-2) The file's job is done: the ladder falls to the bottom at once and takes nothing more while it is
   * `stood` down. The peak, the log and the seconds on each rung are kept for the sheet.
   */
  stood = false;
  standDown(on: boolean): AlertLevelId {
    this.stood = on;
    if (on) this.heat = 0;
    return this.settle();
  }

  /** One step. `stirred`: a guard is suspicious, alert or searching now, so nothing cools. Returns the level. */
  update(dt: number, stirred: boolean): AlertLevelId {
    this.seconds[this.level]! += dt;
    if (stirred) this.quiet = 0;
    else this.quiet += dt;
    if (this.stood) this.heat = 0;
    else if (this.quiet > COOL_AFTER && this.heat > this.floor) this.heat = Math.max(this.heat - COOL_RATE * dt, this.floor);
    return this.settle();
  }

  private settle(): AlertLevelId {
    const l = levelAt(this.heat);
    this.level = l;
    if (l > this.peak) this.peak = l;
    return l;
  }
}
