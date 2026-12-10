import { DEG, wrapPi } from '../math/angles';
/** Tack from the definitions (with the previous tack used while head to wind). */
export function tackOf(twa, mainSide, prev) {
    const a = Math.abs(twa);
    if (a < 1e-6)
        return prev;
    const byTheLee = a > 90 * DEG && Math.sign(twa) !== mainSide;
    if (a > 170 * DEG || byTheLee)
        return mainSide > 0 ? 'starboard' : 'port';
    return twa > 0 ? 'starboard' : 'port';
}
/** Body-frame x (forward) of a world point relative to a boat. */
function along(b, p) {
    return (p.n - b.n) * Math.cos(b.heading) + (p.e - b.e) * Math.sin(b.heading);
}
/** Is `a` clear astern of `b` (all of a's outline behind the line abeam from b's aftermost point)? */
export function clearAstern(a, b) {
    let aft = Infinity;
    for (const p of b.outline)
        aft = Math.min(aft, along(b, p));
    for (const p of a.outline)
        if (along(b, p) >= aft)
            return false;
    return true;
}
export function overlapped(a, b) {
    return !clearAstern(a, b) && !clearAstern(b, a);
}
/** Of two overlapped boats on the same tack, is `a` the leeward boat? */
export function isLeeward(a, b) {
    // b's leeward side: port (negative body y) for a starboard-tack boat.
    const lee = b.tack === 'starboard' ? -1 : 1;
    const yA = -(a.n - b.n) * Math.sin(b.heading) + (a.e - b.e) * Math.cos(b.heading);
    const leeA = a.tack === 'starboard' ? -1 : 1;
    const yB = -(b.n - a.n) * Math.sin(a.heading) + (b.e - a.e) * Math.cos(a.heading);
    const fromB = Math.sign(yA) === lee;
    const fromA = Math.sign(yB) !== leeA; // b is on a's windward side
    if (fromB === fromA)
        return fromB;
    // Inconsistent (crossing at an angle): the boat further downwind is the leeward boat.
    const downN = -Math.cos(b.heading + b.twa);
    const downE = -Math.sin(b.heading + b.twa);
    return (a.n - b.n) * downN + (a.e - b.e) * downE > 0;
}
/** Which boat must keep clear, by rules 13, 10, 11 and 12. */
export function rightOfWay(a, b) {
    const ka = (rule, reason) => ({ keepClear: a.id, rightOfWay: b.id, rule, reason });
    const kb = (rule, reason) => ({ keepClear: b.id, rightOfWay: a.id, rule, reason });
    if (a.tacking !== b.tacking)
        return a.tacking ? ka('13', 'tacking (past head to wind, not yet close-hauled)') : kb('13', 'tacking (past head to wind, not yet close-hauled)');
    if (a.tacking && b.tacking) {
        // Both tacking: the one on the other's port side, or the one astern, keeps clear (wording not verified for 2025–2028).
        const yA = -(a.n - b.n) * Math.sin(b.heading) + (a.e - b.e) * Math.cos(b.heading);
        return yA < 0 ? ka('13', "both tacking: on the other's port side") : kb('13', "both tacking: on the other's port side");
    }
    if (a.tack !== b.tack)
        return a.tack === 'port' ? ka('10', 'port tack, opposite tacks') : kb('10', 'port tack, opposite tacks');
    if (overlapped(a, b))
        return isLeeward(a, b) ? kb('11', 'windward boat, overlapped on the same tack') : ka('11', 'windward boat, overlapped on the same tack');
    return clearAstern(a, b) ? ka('12', 'clear astern on the same tack') : kb('12', 'clear astern on the same tack');
}
/** Rule 13 state per boat: tacking from passing head to wind until close-hauled. */
export class TackTracker {
    tack;
    tacking = false;
    lastTwa;
    constructor(twa, mainSide) {
        this.tack = tackOf(twa, mainSide, twa >= 0 ? 'starboard' : 'port');
        this.lastTwa = twa;
    }
    /** `closeHauled` = the boat's close-hauled TWA (rad, positive) at this wind speed. */
    update(twa, mainSide, closeHauled) {
        const passedHeadToWind = Math.sign(twa) !== Math.sign(this.lastTwa) && Math.abs(twa) < 90 * DEG && Math.abs(this.lastTwa) < 90 * DEG;
        if (passedHeadToWind)
            this.tacking = true;
        if (this.tacking && Math.abs(twa) >= closeHauled - 3 * DEG)
            this.tacking = false;
        this.tack = tackOf(twa, mainSide, this.tack);
        this.lastTwa = twa;
    }
}
/**
 * Penalty turns (rule 44.2): the required number of turns in the same direction, each including one tack and
 * one gybe. A turn is counted when the heading has gone 360° round in one direction since the last counted
 * turn and both a tack and a gybe happened in it. Turning back by more than 45° restarts the turn in progress.
 */
export class PenaltyTracker {
    required;
    done = 0;
    sweep = 0;
    dir = 0;
    tack = false;
    gybe = false;
    lastHeading;
    lastTwa;
    constructor(required, heading, twa) {
        this.required = required;
        this.lastHeading = heading;
        this.lastTwa = twa;
    }
    get complete() {
        return this.done >= this.required;
    }
    /** Fraction of the current turn done (0…1), for display. */
    get progress() {
        return Math.min(1, Math.abs(this.sweep) / (2 * Math.PI));
    }
    update(heading, twa) {
        const d = wrapPi(heading - this.lastHeading);
        this.lastHeading = heading;
        if (Math.sign(twa) !== Math.sign(this.lastTwa)) {
            if (Math.abs(twa) < 90 * DEG && Math.abs(this.lastTwa) < 90 * DEG)
                this.tack = true;
            else if (Math.abs(twa) > 90 * DEG && Math.abs(this.lastTwa) > 90 * DEG)
                this.gybe = true;
        }
        this.lastTwa = twa;
        if (this.complete)
            return;
        if (this.dir === 0 && Math.abs(d) > 0)
            this.dir = Math.sign(d);
        this.sweep += d;
        if (this.dir !== 0 && this.sweep * this.dir < -45 * DEG) {
            // Turned back: start again in the new direction.
            this.dir = -this.dir;
            this.sweep = 0;
            this.tack = false;
            this.gybe = false;
        }
        if (Math.abs(this.sweep) >= 2 * Math.PI && this.tack && this.gybe) {
            this.done += 1;
            this.sweep -= this.dir * 2 * Math.PI;
            this.tack = false;
            this.gybe = false;
        }
    }
}
