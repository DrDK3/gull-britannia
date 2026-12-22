/**
 * Round "jets": what a low pass does, carried out by the mission (the driver, jets.ts, flies the aircraft and says
 * when one passed the gull; this does the rest). DOM-free and deterministic.
 *
 * THE RULE, as a player can say it: **when the flock goes low, go low** (under the rooftops over the water, or on your
 * feet: perched, standing or afloat, nothing touches you).
 *
 * - **The warning** (WARN_S, 12 s before the lead is over the map's up-river edge, and some 20 s before it is over the
 *   town): the roar from up-river (`jet_approach`, captioned), the circling gulls go down to the water (the flock's
 *   `goLow`; one may be late), a cue on the HUD's watch plate with the seconds, and Mother once a file. Never in a
 *   file's lessons: the driver is not `allowed` to begin a pass then.
 * - **A strike** (the plane of an aircraft's middle passed a flying gull inside its cross-section): tumbled along the
 *   aircraft's way (Mission.knockGull, not counted as a cap), what it carries dropped, its breath gone, feathers, the
 *   aircraft smoking and climbing for home, and one incident on the alert ladder (HEAT.strike: one rung). At the
 *   ladder's top rung ("alarmed") a strike is paperwork, not danger: the heat stops short of the top, so a strike
 *   never ends a file by itself. Never a death, never the end of a file.
 * - **The wash** (passed close, not struck): thrown about (Gull.shove: knocked off its line, down and away from the
 *   track, a roll), nothing dropped, no incident. Most players meet this first.
 * - **On its feet, perched, afloat** (or tumbling already): nothing; a gull on the water or a roof near the track has
 *   its feathers ruffled at most (a squawk).
 * - **The flock**: the gulls on their feet near the track go up as it passes; a straggler caught by the wash is bowled
 *   over in a puff of feathers and is back on its round a minute later, complaining.
 */
import { ALERT_TOP, AlertLevel, HEAT } from './alert';
import type { AmbientGull } from './ambient';
import { Mode } from './gull';
import type { Mission } from './mission';
import { Rng } from './rng';
import { COMMON_REMARKS, fill } from './story';
import { JET_POLICY, NO_JETS_WHY, SAFE_LOW, WARN_S, type JetEvent, type Jets } from './jets';
import { v3, type V3 } from './world';

/** How hard a strike throws the gull (m/s, along the aircraft's way). */
export const STRIKE_KNOCK = 11;
/** The wash: the push away from the track (m/s) at its edge and at its closest, and how fast down (m/s). */
export const WASH_PUSH: [number, number] = [3.5, 9];
export const WASH_DOWN: [number, number] = [2, 6];
/** How long the wash throws the gull about (s): the push and the downdraft fade over it. */
export const WASH_S = 0.9;
/** How long the flock stays down after the warning (s): the warning and the pass over the harbour. */
const LOW_S = WARN_S + 26;

/** The approach: a swell of the roar at each of these seconds after the warning, at each gain (dB): it grows. */
const APPROACH: readonly [number, number][] = [
  [0, -15],
  [3, -10],
  [6, -6],
  [9, -3],
];

/** A puff of feathers, for the view: where, when (mission s), and how big (a gull's own, or a straggler's). */
export interface Puff {
  at: V3;
  t: number;
  dir: V3;
  big: boolean;
}

export class JetsPlay {
  /** What the passes have done this file. */
  readonly stats = { passes: 0, strikes: 0, washes: 0, stragglers: 0, ruffled: 0 };
  /** Feathers in the air (the view draws them for PUFF_S seconds). */
  readonly puffs: Puff[] = [];
  static readonly PUFF_S = 3.5;
  /** The current pass: when its warning began (mission s), and whether the lead has gone by the gull yet. */
  private warnAt = -Infinity;
  private passed = true;
  private roared = false;
  private passEnd = -Infinity;
  private straggler: AmbientGull | undefined;
  private scatterIn = 0;
  /** The wash on the gull now: how long it has had it, which way it is pushed, how hard, and which wing it lifts. */
  private buffet: { t: number; away: V3; push: number; down: number; side: number } | undefined;
  /** How many of the approach's swells have been played this pass. */
  private approach = APPROACH.length;
  private rng = new Rng(7);
  private seeded = false;

  constructor(private readonly m: Mission) {}

  /** The driver, if the world has one (the tests' stand-in towns may not). */
  get driver(): Jets | undefined {
    return this.m.world.movers.driver<Jets>('jets');
  }

  /** May a new pass begin now? In play, not in a file's lessons, not once the file is done, no helicopter about. */
  allowed(): boolean {
    const m = this.m;
    // (helicopters) Nor while a helicopter is about on the river: one thing in the air at a time (helicoptersPlay.ts).
    // (seventh) Nor once the file's own thing is done: its last words are on the radio (File 4's relay of the Marshal's
    // scene was cut off by a warning that began after the wheel was home, once the jets were seeded by the start).
    // (O-74) Nor while a battery is tracking or its practice round is in the air (samPlay.ts).
    // (pushback) Nor while the tank is laying its gun, or is out to (garrisonPlay.ts): one warning at a time.
    return m.running && !m.completed && !m.finished && !m.inLessons() && !m.primaryDone() && !!JET_POLICY[m.id] && !m.helis.about() && !m.sam.busy() && !m.garrison.busy();
  }

  /** Three gulls wheeling over the water near Scrumpy, unless three are already about within 250 m. */
  private harbourGulls(): void {
    const m = this.m;
    const g = m.gull.pos;
    const near = m.flock.circling().filter((b) => Math.hypot(b.pos.e - g.e, b.pos.n - g.n) < 250).length;
    if (near >= 3) return;
    const wl = m.world.waterLevel;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + m.gull.yaw;
      const e = g.e + Math.sin(a) * 60;
      const n = g.n + Math.cos(a) * 60;
      if (!m.world.surfaceAt(e, n).water) continue;
      const h = Math.min(Math.max(g.h, wl + 18), wl + 36);
      for (let i = 0; i < 3 - near; i++) m.flock.addCircler(v3(e, n, h + i * 4), 10 + i * 4, i % 2 === 0);
      return;
    }
  }

  onEvent(ev: JetEvent): void {
    const m = this.m;
    const g = m.gull;
    if (!this.seeded) {
      this.seeded = true;
      this.rng = new Rng(((m.rng.next() * 0xffffffff) >>> 0) ^ 0x6a7e75);
    }
    switch (ev.what) {
      case 'warn': {
        this.stats.passes++;
        this.warnAt = m.elapsed;
        this.passed = false;
        this.roared = false;
        this.passEnd = Infinity;
        // The roar from up-river, heard wherever the gull is (it fills the valley), growing (step: APPROACH).
        this.approach = 0;
        // The flock goes low; now and then one of them has not noticed. Where none is wheeling near (free flight has no
        // flock of its own), a few of the harbour's gulls are about over the water near Scrumpy, so the lesson is seen.
        this.harbourGulls();
        const circling = m.flock.circling();
        this.straggler = circling.length && this.rng.next() < 0.5 ? circling[Math.floor(this.rng.next() * circling.length)] : undefined;
        m.flock.goLow(LOW_S, m.world.waterLevel + 4, this.straggler);
        m.sayLineOnce('jets_warn', 'jets.warn');
        return;
      }
      case 'pass': {
        // The roar as the first aircraft goes by the gull (the recipe carries the flight and the rumble away).
        if (!this.roared) {
          this.roared = true;
          m.sfx('jet_pass', ev.at, 0);
          m.after(2.6, () => m.sfx('jet_away', undefined, -6));
        }
        this.passed = true;
        this.passEnd = m.elapsed + 3;
        return;
      }
      case 'strike': {
        if (g.mode !== Mode.Air) {
          this.ruffle();
          return;
        }
        this.stats.strikes++;
        // Flung along the aircraft's way, over and over; what it carries goes (the river may take it); its breath gone.
        m.knockGull(ev.at, ev.dir, STRIKE_KNOCK, false);
        g.vel = v3(ev.dir.e * STRIKE_KNOCK, ev.dir.n * STRIKE_KNOCK, 2);
        g.breath = 0;
        this.puffs.push({ at: { ...g.pos }, t: m.elapsed, dir: { ...ev.dir }, big: true });
        m.sfx('jet_strike', g.pos, 0);
        // One incident, one rung (alert.ts); at the top rung, paperwork only: it stops short of the top.
        const a = m.alert;
        const add = a.level >= AlertLevel.Alarmed ? Math.min(HEAT.strike, ALERT_TOP - 1 - a.heat) : HEAT.strike;
        if (add > 0) m.raiseAlert('strike', add);
        m.toast('BIRD STRIKE: Form AV-17 raised. A gull is named in it', 'bad');
        if (this.stats.strikes === 1) m.sayLine('jets.strike');
        else m.sayLineOnce('jets_strike_again', 'jets.strike_again');
        m.after(6, () => m.toast('Anti-Gull Section: gulls are responsible for keeping clear of aircraft', 'warn'));
        return;
      }
      case 'wash': {
        if (g.mode !== Mode.Air) {
          this.ruffle();
          return;
        }
        this.stats.washes++;
        const c = Math.max(0, Math.min(1, ev.close));
        const push = WASH_PUSH[0] + (WASH_PUSH[1] - WASH_PUSH[0]) * c;
        const down = WASH_DOWN[0] + (WASH_DOWN[1] - WASH_DOWN[0]) * c;
        g.shove(v3(ev.away.e * push + ev.dir.e * 2, ev.away.n * push + ev.dir.n * 2, -down));
        // Off balance for a moment: it flies as nature made it (Gull's STEADY_FALL) before it collects itself, and the
        // downdraft and the shove carry it down and aside for WASH_S (step), rolling it.
        g.launched = false;
        g.timeInMode = 0;
        const side = Math.sign(ev.away.e * Math.cos(g.yaw) - ev.away.n * Math.sin(g.yaw)) || 1;
        this.buffet = { t: 0, away: { ...ev.away }, push, down, side };
        m.sfx('jet_wash', g.pos, -4);
        m.sfx('squawk', g.pos, -6, 1.3);
        m.sayLineOnce('jets_wash', 'jets.wash');
        return;
      }
      case 'gone':
        this.passEnd = Math.min(this.passEnd, m.elapsed);
        return;
    }
  }

  /** A gull on its feet or afloat by the track: its feathers ruffled, and a word about it. Nothing worse. */
  private ruffle(): void {
    // Already tumbling (struck by the aircraft ahead), or settling onto a perch: nothing more.
    if (this.m.gull.mode === Mode.Tumble || this.m.gull.mode === Mode.Snap) return;
    this.stats.ruffled++;
    this.m.sfx('squawk', this.m.gull.pos, -8, 1.2);
  }

  /** Each step in play: the wash throws the gull about; the flock answers the pass; the feathers settle. */
  step(dt: number): void {
    const m = this.m;
    const b = this.buffet;
    if (b) {
      const g = m.gull;
      b.t += dt;
      if (b.t >= WASH_S || g.mode !== Mode.Air) this.buffet = undefined;
      else {
        // Down and aside, fading; never into what is below (it stops a metre over it).
        const k = 1 - b.t / WASH_S;
        const floor = m.world.surfaceAt(g.pos.e, g.pos.n).h + 1.5;
        g.pos.e += b.away.e * b.push * k * dt;
        g.pos.n += b.away.n * b.push * k * dt;
        if (g.pos.h > floor) g.pos.h = Math.max(floor, g.pos.h - b.down * 2.2 * k * dt);
        // Rolled away from the track, and rocked.
        g.roll = b.side * (0.7 * k + 0.25 * Math.sin(b.t * 16) * k);
      }
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) if (m.elapsed - this.puffs[i]!.t > JetsPlay.PUFF_S) this.puffs.splice(i, 1);
    // The roar coming down the river, until the aircraft are by.
    const sw = APPROACH[this.approach];
    if (sw && !this.roared && m.elapsed - this.warnAt >= sw[0]) {
      this.approach++;
      m.sfx('jet_approach', undefined, sw[1]);
    }
    const d = this.driver;
    if (!d?.flight) return;
    const lead = d.aircraft.find((a) => !a.gone && a.mover.active);
    if (!lead) return;
    const p = lead.mover.pose;
    // The gulls on their feet under the track go up as it comes (they need no telling twice).
    this.scatterIn -= dt;
    if (this.scatterIn <= 0) {
      this.scatterIn = 0.3;
      m.flock.scatter(v3(p.e, p.n, p.h), 70, 7);
    }
    // The straggler: caught by the wash if the track comes by it.
    const s = this.straggler;
    if (s) {
      for (const a of d.aircraft) {
        if (a.gone || !a.mover.active) continue;
        const q = a.mover.pose;
        if (Math.hypot(q.e - s.pos.e, q.n - s.pos.n) < 45 && Math.abs(q.h - s.pos.h) < 25) {
          const v = a.mover.vel;
          const l = Math.hypot(v.e, v.n) || 1;
          m.flock.bowl(s, v3((v.e / l) * 14, (v.n / l) * 14, 3));
          this.puffs.push({ at: { ...s.pos }, t: m.elapsed, dir: v3(v.e / l, v.n / l, 0), big: false });
          m.sfx('feathers', s.pos, -2);
          this.stats.stragglers++;
          this.straggler = undefined;
          break;
        }
      }
    }
  }

  /**
   * The cue on the HUD's watch plate, for the seconds that matter: from the warning until the last aircraft has gone by
   * the gull. Words and a sign, never colour alone.
   */
  cue(): { text: string; live: boolean } | undefined {
    const d = this.driver;
    const eta = d?.eta;
    if (!d?.flight || eta === undefined) return undefined;
    if (this.m.elapsed > this.passEnd) return undefined;
    if (!this.passed && eta > 0) return { text: `Jets up-river: go low · ${Math.ceil(eta)} s`, live: false };
    return { text: 'Jets passing: stay low', live: true };
  }

  /** Whether a gull at `p` is in the safe band: on its feet, afloat, or low over the water. */
  static safeLow(p: V3, waterLevel: number): boolean {
    return p.h - waterLevel < SAFE_LOW;
  }

  /** The review's remarks on the passes. */
  remarks(): string[] {
    const out: string[] = [];
    const s = this.stats;
    const why = NO_JETS_WHY[this.m.id];
    if (s.strikes > 0) out.push(remarkText('strike', s.strikes));
    else if (s.passes > 0 && s.washes > 0) out.push(remarkText('wash', s.washes));
    else if (s.passes > 0) out.push(remarkText('clear', s.passes));
    else if (why) out.push(remarkText(why, 0));
    return out;
  }
}

function remarkText(kind: string, n: number): string {
  const r = (COMMON_REMARKS as Record<string, { text: string } | undefined>)[`jets_${kind}`];
  return r ? fill(r.text, { n }) : '';
}
