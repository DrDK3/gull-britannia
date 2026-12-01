/**
 * Nets, two kinds. DOM-free and deterministic.
 *
 * - NetZone: a roof under a net. A gull cannot stand on it: whatever comes down on the net is bounced off. The
 *   mission asks `netAt` and puts the gull back in the air (File 3: the hotel and station roofs, netted at the
 *   Adjutant's request). A net can be taken off (`off`).
 * - NetMan: a man with a net on a pole. When a gull stands within his reach he swings, once: the gull is held for a
 *   few seconds, controls off and no harm done, and then let go. After that he is no threat (File 3's Private
 *   Borovsky, who has his own views on gulls).
 */
import type { DistractionStep, Guard } from './guard';
import { GuardState } from './guard';
import { Mode, type Gull } from './gull';
import { dist, v3, type V3 } from './world';

export interface NetZone {
  id: string;
  /** What the net is over: "the hotel roof". */
  label: string;
  /** Centre and half sizes of the netted area (m, along east and north). */
  e: number;
  n: number;
  hx: number;
  hy: number;
  /** The net is only on the roof: below this height (m ODN) there is no net (the street under the eaves). */
  above: number;
  /** Taken off. */
  off?: boolean;
}

/** The net a gull at `p` is standing on, if any. */
export function netAt(zones: readonly NetZone[], p: V3): NetZone | undefined {
  for (const z of zones) {
    if (z.off) continue;
    if (Math.abs(p.e - z.e) <= z.hx && Math.abs(p.n - z.n) <= z.hy && p.h >= z.above) return z;
  }
  return undefined;
}

export type NetManEvent = 'swing' | 'caught' | 'released';

export class NetMan {
  /** How near the gull must be to his hands (m), and how long he holds it (s). */
  reach = 2.4;
  holdTime = 3;
  /** He has caught it once: from now on he is no threat. */
  used = false;
  /** Seconds left of the hold. */
  holding = 0;
  private at: V3 = v3();

  constructor(readonly guard: Guard) {
    const swing: DistractionStep[] = [
      { anim: 'shoo', wait: 0.7 },
      { anim: 'idle', wait: this.holdTime - 0.7 + 0.4, busy: true },
    ];
    guard.distractions['net'] = swing;
  }

  /** Where the net's mouth is: a little ahead of him, at shoulder height. */
  reachPoint(): V3 {
    const g = this.guard;
    return v3(g.pos.e + Math.sin(g.bodyYaw) * 0.6, g.pos.n + Math.cos(g.bodyYaw) * 0.6, g.pos.h + 1.4);
  }

  /** Would he swing at a gull here now: standing, within reach, and he is on his feet and looking for gulls. */
  canCatch(gull: Gull): boolean {
    const g = this.guard;
    if (this.used || g.offDuty || g.state === GuardState.Distracted) return false;
    if (gull.mode !== Mode.Ground || gull.speed() > 1.5) return false;
    return dist(gull.pos, this.reachPoint()) < this.reach;
  }

  /** One step, after his own update. `running`: the mission is on (the gull's controls are given back only then). */
  update(dt: number, gull: Gull, running: boolean): NetManEvent | undefined {
    if (this.holding > 0) {
      this.holding -= dt;
      gull.pos = { ...this.at };
      gull.vel = v3();
      if (this.holding <= 0) {
        this.holding = 0;
        if (running) gull.controlsEnabled = true;
        return 'released';
      }
      return undefined;
    }
    if (!this.canCatch(gull)) return undefined;
    this.used = true;
    this.holding = this.holdTime;
    this.at = { ...gull.pos };
    gull.controlsEnabled = false;
    gull.vel = v3();
    const g = this.guard;
    g.bodyYaw = Math.atan2(gull.pos.e - g.pos.e, gull.pos.n - g.pos.n);
    g.startDistraction('net');
    return 'caught';
  }

  /** The gull is in his net now. */
  get caught(): boolean {
    return this.holding > 0;
  }
}
