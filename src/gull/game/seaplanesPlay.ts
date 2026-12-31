/**
 * What the courier seaplane does to the gull, and the gull to it, carried out by the mission (the driver, seaplanes.ts,
 * flies her and says when they meet). DOM-free and deterministic.
 *
 * THE RULE, as a player can say it: **sit on the seaplane while her engine is quiet; keep off her propeller, and out of
 * her run, when it is not.**
 *
 * - **She comes in** (WARN_A out): Mother once a file, and the watch plate for a gull that is anywhere near the run.
 * - **A gull sitting on the water in the run** when she makes up her mind (DECIDE_A) sends her round, once. The second
 *   time she lands long, past it. That is worth doing: a toast, a line, and the review's ink. It is no incident.
 * - **Struck** (by the propeller, or by the aeroplane at speed): tumbled aside, what it carries dropped, its breath gone,
 *   one incident of one rung (HEAT.strike, stopping short of the ladder's top, so that a strike never ends a file).
 * - **Aboard her when the engine is opened up**: put off behind, on its wings, unhurt and with what it carries. It is
 *   never carried away.
 * - **The wash** behind the propeller shoves, as an aircraft's does; nothing is dropped and nobody is told.
 */
import { ALERT_TOP, AlertLevel, HEAT } from './alert';
import { Mode } from './gull';
import type { Mission } from './mission';
import { FLOAT_POLICY, WARN_A, worldToRun, type FloatEvent, type Seaplanes } from './seaplanes';
import { COMMON_REMARKS, fill } from './story';
import { v3 } from './world';

/** How hard a strike throws the gull (m/s). */
export const FLOAT_KNOCK = 9;
/** The wash's shove, at its edge and close behind the propeller (m/s). */
export const FLOAT_WASH: readonly [number, number] = [2, 8];
/** The plate speaks to a gull this near the run (m either side of it, and beyond its ends), or this near her. */
export const FLOAT_CUE_M = 260;
export const FLOAT_NEAR_M = 45;
/** Mother remarks on her lying at her buoy when the gull is within this (m). */
const SEEN_M = 260;

export class SeaplanesPlay {
  readonly stats = { visits: 0, sentRound: 0, long: 0, strikes: 0, putOff: 0, washes: 0, rides: 0 };
  private riding = false;
  private scatterIn = 0;

  constructor(private readonly m: Mission) {}

  /** The driver, if the world has one (the tests' stand-in towns may not). */
  get driver(): Seaplanes | undefined {
    return this.m.world.movers.driver<Seaplanes>('floats');
  }

  /** She is in the air or under way: no jets, no helicopter and no practice round begins meanwhile. */
  busy(): boolean {
    return this.driver?.busy === true;
  }

  /** May she come, or slip her buoy, now? In play, no lesson, nothing else of the air about or about to be. */
  allowed(): boolean {
    const m = this.m;
    if (!(m.running && !m.completed && !m.finished && !m.inLessons() && !!FLOAT_POLICY[m.id])) return false;
    if (m.quietSky() || m.sam.busy() || m.helis.about()) return false; // handoff: (secondlook) quietSky, as the jets
    const jets = m.jets.driver;
    return !jets || (!jets.flight && jets.dueIn > 8);
  }

  onEvent(ev: FloatEvent): void {
    const m = this.m;
    const g = m.gull;
    switch (ev.what) {
      case 'warn':
        this.stats.visits++;
        m.sayLineOnce('floats_warn', 'floats.warn');
        return;
      case 'round':
        if (ev.why === 'gull') {
          this.stats.sentRound++;
          m.toast('COURIER SENT ROUND: a gull is sitting on the run', 'good');
          m.sayLineOnce('floats_round', 'floats.round_gull');
        } else if (m.radioQuiet()) m.sayLineOnce(`floats_round_${ev.why}`, `floats.round_${ev.why}`);
        return;
      case 'touch':
        m.sfx('float_touch', ev.at, 0);
        return;
      case 'long':
        this.stats.long++;
        m.sayLineOnce('floats_long', 'floats.long');
        return;
      case 'late':
        if (m.radioQuiet()) m.sayLineOnce('floats_late', 'floats.late');
        return;
      case 'moored':
        if (m.radioQuiet() && Math.hypot(ev.at.e - g.pos.e, ev.at.n - g.pos.n) < SEEN_M) m.sayLineOnce('floats_moored', 'floats.moored');
        return;
      case 'gone':
        if (m.running && !m.completed && m.radioQuiet()) m.sayLineOnce('floats_gone', 'floats.gone');
        return;
      case 'strike': {
        if (g.mode === Mode.Tumble || g.mode === Mode.Snap) return;
        this.stats.strikes++;
        m.knockGull(ev.at, ev.dir, FLOAT_KNOCK, false);
        g.vel = v3(ev.dir.e * FLOAT_KNOCK, ev.dir.n * FLOAT_KNOCK, Math.max(2.5, ev.dir.h * FLOAT_KNOCK));
        g.breath = 0;
        m.jets.puffs.push({ at: { ...g.pos }, t: m.elapsed, dir: { ...ev.dir }, big: true });
        m.sfx('jet_strike', g.pos, 0);
        const a = m.alert;
        const add = a.level >= AlertLevel.Alarmed ? Math.min(HEAT.strike, ALERT_TOP - 1 - a.heat) : HEAT.strike;
        if (add > 0) m.raiseAlert('strike', add);
        m.toast('BIRD STRIKE (POSTAL): Form AV-17 raised, with its marine annex', 'bad');
        if (this.stats.strikes === 1) m.sayLine('floats.strike');
        else m.sayLineOnce('floats_strike_again', 'floats.strike_again');
        return;
      }
      case 'putoff':
        if (g.mode !== Mode.Ground) return;
        this.stats.putOff++;
        g.shove(ev.push);
        m.sfx('prop_wash', g.pos, 0);
        m.sfx('squawk', g.pos, -6, 1.25);
        m.sayLineOnce('floats_putoff', 'floats.putoff');
        return;
      case 'wash': {
        if (g.mode !== Mode.Air) return;
        this.stats.washes++;
        const push = FLOAT_WASH[0] + (FLOAT_WASH[1] - FLOAT_WASH[0]) * ev.close;
        g.shove(v3(ev.away.e * push, ev.away.n * push, 0.5));
        m.sfx('prop_wash', g.pos, -3);
        m.sayLineOnce('floats_wash', 'floats.wash');
        return;
      }
      default:
        return;
    }
  }

  /** The gull has her feet on the aeroplane. */
  aboard(): boolean {
    const d = this.driver;
    return !!d?.hull.active && this.m.gull.mode === Mode.Ground && this.m.gull.riding?.mover === d.hull;
  }

  /** Each step in play: a gull standing on her is remarked on once; the flock gets out of the run. */
  step(dt: number): void {
    const d = this.driver;
    const f = d?.flight;
    if (!d || !f) {
      this.riding = false;
      return;
    }
    const on = this.aboard();
    if (on && !this.riding) {
      this.stats.rides++;
      if (this.m.radioQuiet()) this.m.sayLineOnce('floats_ride', 'floats.ride');
    }
    this.riding = on;
    this.scatterIn -= dt;
    if (this.scatterIn <= 0 && d.busy && f.v > 12) {
      this.scatterIn = 0.4;
      const p = d.plane.pose;
      this.m.flock.scatter(v3(p.e, p.n, p.h), 45, 6);
    }
  }

  /** The cue on the watch plate, for a gull the aeroplane could meet: words, never colour alone. */
  cue(): { text: string; live: boolean } | undefined {
    const d = this.driver;
    const f = d?.flight;
    if (!d || !f || f.struck) return undefined;
    const g = this.m.gull;
    const [a, x] = worldToRun(g.pos.e, g.pos.n);
    const byRun = Math.abs(x) < FLOAT_CUE_M && a > 60 && a < 1100;
    const p = d.plane.pose;
    const near = Math.hypot(p.e - g.pos.e, p.n - g.pos.n) < FLOAT_NEAR_M;
    if (f.phase === 'in' && f.s < WARN_A && byRun) return { text: f.rounds ? 'Seaplane coming in again: keep out of its run' : 'Seaplane coming in from the sea: keep out of its run', live: f.s - f.aim < 500 };
    if (f.phase === 'runoff' && byRun) return { text: 'Seaplane on the water: keep clear', live: true };
    if ((f.phase === 'runup' || f.phase === 'run') && byRun) return { text: this.aboard() ? 'Seaplane taking off: get off' : 'Seaplane taking off: keep out of its run', live: true };
    if ((f.phase === 'taxi' || f.phase === 'taxiout' || f.phase === 'slip') && near && d.engine > 0.05) return { text: 'Seaplane, engine running: keep off the propeller', live: false };
    return undefined;
  }

  /** The review's remarks: a strike, or an aeroplane sent round. */
  remarks(): string[] {
    const s = this.stats;
    const key = s.strikes > 0 ? 'float_strike' : s.sentRound > 0 ? 'float_round' : undefined;
    const r = key ? (COMMON_REMARKS as Record<string, { text: string } | undefined>)[key] : undefined;
    return r ? [fill(r.text, { n: s.strikes || s.sentRound })] : [];
  }
}
