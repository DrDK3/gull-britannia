/**
 * Round "helicopters": what a helicopter's visit does, carried out by the mission (the driver, helicopters.ts, flies
 * the machine and says when the gull is among its blades or under them; this does the rest). DOM-free and
 * deterministic.
 *
 * THE RULE, as a player can say it: **go round a helicopter, never under it, and keep off its blades.**
 *
 * - **It arrives** (ARRIVE_M from its station): Mother, once a file. The thud of its rotor is heard long before, from
 *   wherever it is (the soundscape's `src_heli`, where the machine is).
 * - **It stands** over its station: a line of colour about what it is there for, once a file for each station, said
 *   only into a quiet radio.
 * - **A strike** (the gull among the blades or against the body, flying): tumbled away from the rotor and down, what
 *   it carries dropped, its breath gone, feathers, the machine off home at once, and one incident on the alert ladder
 *   (HEAT.strike: one rung, as an aircraft's; it stops short of the top, so a strike never ends a file).
 * - **The downwash** (the gull in the column under the rotor, flying): pushed down and out for as long as it stays
 *   there, rocked, nothing dropped, no incident; it is never pushed into what is below.
 * - **On its feet, perched, afloat** (or tumbling already): nothing; its feathers ruffled once a visit (a squawk).
 * - **The watch plate** has a cue while the gull is flying near it.
 */
import { ALERT_TOP, AlertLevel, HEAT } from './alert';
import { Mode } from './gull';
import { HELI_POLICY, type HeliEvent, type Helicopters, type StationId } from './helicopters';
import type { Mission } from './mission';
import { COMMON_REMARKS, fill } from './story';
import { v3, type V3 } from './world';

/** How hard a strike throws the gull (m/s, away from the rotor and down). */
export const HELI_KNOCK = 10;
/** The downwash at the column's edge and at its closest, for a machine that blows 1: down (m/s) and out (m/s). */
export const DOWN_PUSH: [number, number] = [2, 7];
export const OUT_PUSH: [number, number] = [1.5, 4];
/** How long the downwash goes on throwing the gull about after it was last said to be in it (s). */
export const BLOWN_S = 0.6;
/** The watch plate's cue is shown to a flying gull within this of the machine in plan (m). */
export const CUE_M = 90;

export class HelicoptersPlay {
  /** What the visits have done this file. */
  readonly stats = { visits: 0, strikes: 0, blown: 0, ruffled: 0 };
  /** The downwash on the gull now: seconds since it was last said, which way out, how hard, and which wing it lifts. */
  private blown: { t: number; away: V3; down: number; out: number; side: number } | undefined;
  /** Seconds since the gull was last in the downwash at all (a new entry is said aloud). */
  private sinceBlown = Infinity;
  private ruffledThisVisit = false;
  private readonly told = new Set<StationId>();

  constructor(private readonly m: Mission) {}

  /** The driver, if the world has one (the tests' stand-in towns may not). */
  get driver(): Helicopters | undefined {
    return this.m.world.movers.driver<Helicopters>('helicopters');
  }

  /** A helicopter is about: no low pass begins while one is (JetsPlay.allowed). */
  about(): boolean {
    return !!this.driver?.flight;
  }

  /** May a new visit begin now? In play, not in a file's lessons, not once the file is done, no jets about or due. */
  allowed(): boolean {
    const m = this.m;
    if (!(m.running && !m.completed && !m.finished && !m.inLessons() && !!HELI_POLICY[m.id])) return false;
    // (O-74) Nor while a battery is tracking or its practice round is in the air (samPlay.ts).
    if (m.quietSky() || m.sam.busy()) return false; // handoff: (secondlook) quietSky, as the jets
    if (m.floats.busy()) return false; // handoff: (floats) one kind of aircraft at a time
    const jets = m.jets.driver;
    return !jets || (!jets.flight && jets.dueIn > 20);
  }

  onEvent(ev: HeliEvent): void {
    const m = this.m;
    const g = m.gull;
    switch (ev.what) {
      case 'arrive':
        this.stats.visits++;
        this.ruffledThisVisit = false;
        m.sayLineOnce('heli_warn', 'heli.warn');
        return;
      case 'hover':
        // What it is there for: colour, once a file for each station, and only into a quiet radio.
        if (!this.told.has(ev.station) && m.radioQuiet()) {
          this.told.add(ev.station);
          m.sayLine(`heli.at_${ev.station}`);
        }
        return;
      case 'strike': {
        if (g.mode !== Mode.Air) {
          this.ruffle();
          return;
        }
        this.stats.strikes++;
        this.blown = undefined;
        // Flung away from the rotor and down, over and over; what it carries goes; its breath gone.
        m.knockGull(ev.at, ev.dir, HELI_KNOCK, false);
        g.vel = v3(ev.dir.e * HELI_KNOCK, ev.dir.n * HELI_KNOCK, ev.dir.h * HELI_KNOCK);
        g.breath = 0;
        m.jets.puffs.push({ at: { ...g.pos }, t: m.elapsed, dir: { ...ev.dir }, big: true });
        m.sfx('jet_strike', g.pos, 0);
        // One incident, one rung (alert.ts), as an aircraft's; at the top rung, paperwork only.
        const a = m.alert;
        const add = a.level >= AlertLevel.Alarmed ? Math.min(HEAT.strike, ALERT_TOP - 1 - a.heat) : HEAT.strike;
        if (add > 0) m.raiseAlert('strike', add);
        m.toast('BIRD STRIKE (ROTARY): Form AV-17 raised, with its rotary annex', 'bad');
        if (this.stats.strikes === 1) m.sayLine('heli.strike');
        else m.sayLineOnce('heli_strike_again', 'heli.strike_again');
        m.after(6, () => m.toast('Anti-Gull Section: a hovering aircraft has right of way over gulls', 'warn'));
        return;
      }
      case 'wash': {
        if (g.mode !== Mode.Air) {
          this.ruffle();
          return;
        }
        const c = Math.max(0, Math.min(1, ev.close));
        const down = (DOWN_PUSH[0] + (DOWN_PUSH[1] - DOWN_PUSH[0]) * c) * ev.blow;
        const out = (OUT_PUSH[0] + (OUT_PUSH[1] - OUT_PUSH[0]) * c) * ev.blow;
        const side = Math.sign(ev.away.e * Math.cos(g.yaw) - ev.away.n * Math.sin(g.yaw)) || 1;
        // A new entry into the column (not the same one going on): the buffet is heard, and counted.
        if (this.sinceBlown > 2) {
          this.stats.blown++;
          g.shove(v3(ev.away.e * out, ev.away.n * out, -down * 0.5));
          m.sfx('heli_wash', g.pos, -4);
          m.sfx('squawk', g.pos, -6, 1.3);
          m.sayLineOnce('heli_wash', 'heli.wash');
        }
        this.sinceBlown = 0;
        this.blown = { t: 0, away: { ...ev.away }, down, out, side };
        return;
      }
      case 'leave':
      case 'gone':
        return;
    }
  }

  /** A gull on its feet or afloat under it: its feathers ruffled, once a visit. Nothing worse. */
  private ruffle(): void {
    if (this.ruffledThisVisit || this.m.gull.mode === Mode.Tumble || this.m.gull.mode === Mode.Snap) return;
    this.ruffledThisVisit = true;
    this.stats.ruffled++;
    this.m.sfx('squawk', this.m.gull.pos, -8, 1.2);
  }

  /** Each step in play: the downwash carries the gull down and out while it is in it. */
  step(dt: number): void {
    const m = this.m;
    this.sinceBlown += dt;
    const b = this.blown;
    if (!b) return;
    const g = m.gull;
    b.t += dt;
    if (b.t >= BLOWN_S || g.mode !== Mode.Air) {
      this.blown = undefined;
      return;
    }
    // Down and out, fading from when it was last said; never into what is below (it stops a metre and a half over it).
    const k = 1 - b.t / BLOWN_S;
    const floor = m.world.surfaceAt(g.pos.e, g.pos.n).h + 1.5;
    g.pos.e += b.away.e * b.out * k * dt;
    g.pos.n += b.away.n * b.out * k * dt;
    if (g.pos.h > floor) g.pos.h = Math.max(floor, g.pos.h - b.down * k * dt);
    // Rocked, and rolled away from the rotor's axis.
    g.roll = b.side * (0.35 * k + 0.2 * Math.sin(m.elapsed * 15) * k);
  }

  /**
   * The cue on the HUD's watch plate, for the seconds that matter: a flying gull within CUE_M of the machine, at its
   * height or under it. Words, never colour alone.
   */
  cue(): { text: string; live: boolean } | undefined {
    const d = this.driver;
    const f = d?.flight;
    if (!d || !f || f.struck || !d.mover.active) return undefined;
    const g = this.m.gull;
    if (g.mode !== Mode.Air) return undefined;
    const p = d.mover.pose;
    if (Math.hypot(p.e - g.pos.e, p.n - g.pos.n) > CUE_M || g.pos.h > p.h + f.type.rotorUp + 12) return undefined;
    return { text: 'Helicopter: go round it, not under. Keep off the blades', live: false };
  }

  /** The review's remark on the visits: only a strike is worth the Committee's ink. */
  remarks(): string[] {
    const s = this.stats;
    if (s.strikes <= 0) return [];
    const r = (COMMON_REMARKS as Record<string, { text: string } | undefined>)['heli_strike'];
    return r ? [fill(r.text, { n: s.strikes })] : [];
  }
}
