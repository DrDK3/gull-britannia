import { GuardState } from './guard';
import { Mode } from './gull';
import { dist, v3 } from './world';
/** The net a gull at `p` is standing on, if any. */
export function netAt(zones, p) {
    for (const z of zones) {
        if (z.off)
            continue;
        if (Math.abs(p.e - z.e) <= z.hx && Math.abs(p.n - z.n) <= z.hy && p.h >= z.above)
            return z;
    }
    return undefined;
}
export class NetMan {
    guard;
    /** How near the gull must be to his hands (m), and how long he holds it (s). */
    reach = 2.4;
    holdTime = 3;
    /** He has caught it once: from now on he is no threat. */
    used = false;
    /** Seconds left of the hold. */
    holding = 0;
    at = v3();
    constructor(guard) {
        this.guard = guard;
        const swing = [
            { anim: 'shoo', wait: 0.7 },
            { anim: 'idle', wait: this.holdTime - 0.7 + 0.4, busy: true },
        ];
        guard.distractions['net'] = swing;
    }
    /** Where the net's mouth is: a little ahead of him, at shoulder height. */
    reachPoint() {
        const g = this.guard;
        return v3(g.pos.e + Math.sin(g.bodyYaw) * 0.6, g.pos.n + Math.cos(g.bodyYaw) * 0.6, g.pos.h + 1.4);
    }
    /** Would he swing at a gull here now: standing, within reach, and he is on his feet and looking for gulls. */
    canCatch(gull) {
        const g = this.guard;
        if (this.used || g.offDuty || g.state === GuardState.Distracted)
            return false;
        if (gull.mode !== Mode.Ground || gull.speed() > 1.5)
            return false;
        return dist(gull.pos, this.reachPoint()) < this.reach;
    }
    /** One step, after his own update. `running`: the mission is on (the gull's controls are given back only then). */
    update(dt, gull, running) {
        if (this.holding > 0) {
            this.holding -= dt;
            gull.pos = { ...this.at };
            gull.vel = v3();
            if (this.holding <= 0) {
                this.holding = 0;
                if (running)
                    gull.controlsEnabled = true;
                return 'released';
            }
            return undefined;
        }
        if (!this.canCatch(gull))
            return undefined;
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
    get caught() {
        return this.holding > 0;
    }
}
