/**
 * Oberst, Kapitänleutnant Krull's dachshund: File 5's new archetype, a watcher who cannot watch.
 *
 * - He cannot look up more than 10° above the level, and cannot climb: a gull on a rail or a box is beyond him.
 * - He smells food in a beak at 8 m and food on the ground at 15 m, and goes for it wherever he can walk, dragging
 *   his master on the lead, barking. A bark turns the heads of the people near him to where he points (the mission
 *   makes them look). He ignores a gull with nothing to eat.
 * - Food on the ground that he can reach, he eats; while he eats he will not come, and his collar is within reach.
 * - On the lead he walks at heel; let off it (his master has a coat to clean) he noses about where he was.
 *
 * His collar carries the week's post to Rostock in a canister (the mission's item): it can be taken only while he
 * stands still for it (eating, held, let off the lead, or up in his master's arms).
 *
 * DOM-free and deterministic.
 */
import { ItemState } from './items';
import { dist, dist2d, v3 } from './world';
/** What he smells at, and how far (m); how far his eyes go above the level (degrees). */
export const NOSE = { beak: 8, ground: 15 };
export const DOG_GAZE_DEG = 10;
/** The lead (m), his paces (m/s), how long he eats (s), how often he barks while he wants something (s). */
export const LEAD = 2.2;
export const TROT = 1.5;
export const PULL = 1.25;
export const EAT_TIME = 12;
export const BARK_EVERY = 2.6;
/** The highest step he manages (m), and how far above the deck a gull is out of his reach (m). */
export const DOG_STEP = 0.5;
export const REACH = 0.7;
export class Dog {
    pos;
    yaw = 0;
    /** Walk cycle (rad), and whether he is moving. */
    phase = 0;
    moving = false;
    doing = 'heel';
    /** Seconds left of a bark (the pose), of eating, of being let off the lead. */
    barkT = 0;
    eatLeft = 0;
    looseLeft = 0;
    /** What he is going for, or eating. */
    food;
    /** Times he has barked; seconds he has smelt the beak in all. */
    barks = 0;
    smelling = 0;
    barkCd = 0;
    sniffT = 0;
    /** Food he could not get at (a wall, the water in the way): he gives it up for a while. */
    given = new Map();
    stuck = 0;
    clock = 0;
    looseAt = v3();
    constructor(pos) {
        this.pos = { ...pos };
    }
    /** Where his collar is, with the canister on it. */
    collar() {
        if (this.doing === 'carried')
            return v3(this.pos.e, this.pos.n, this.pos.h + 0.12);
        return v3(this.pos.e + Math.sin(this.yaw) * 0.24, this.pos.n + Math.cos(this.yaw) * 0.24, this.pos.h + 0.3);
    }
    /** His nose (where he smells from). */
    nose() {
        return v3(this.pos.e + Math.sin(this.yaw) * 0.4, this.pos.n + Math.cos(this.yaw) * 0.4, this.pos.h + 0.25);
    }
    /** He stands still for his collar to be reached: eating, held, loose, or up in someone's arms. */
    reachable() {
        return this.doing === 'eat' || this.doing === 'held' || this.doing === 'carried' || (this.doing === 'loose' && !this.moving);
    }
    /** Would he see a thing at `p`? Not above 10° over the level, and not far (he is a dog). */
    sees(p) {
        const eye = v3(this.pos.e, this.pos.n, this.pos.h + 0.3);
        const flat = dist2d(eye, p);
        if (flat > 14)
            return false;
        return (Math.atan2(p.h - eye.h, Math.max(flat, 0.05)) * 180) / Math.PI <= DOG_GAZE_DEG;
    }
    /** Let off the lead for a while, where he is. */
    unclip(seconds) {
        this.doing = 'loose';
        this.looseLeft = seconds;
        this.looseAt = { ...this.pos };
    }
    /** Held still by someone (Borovsky at the gate), or picked up (Krull), or gone (on the train); and let go again. */
    hold(how) {
        this.doing = how;
        this.moving = false;
    }
    release() {
        this.doing = 'heel';
    }
    /** Carried by something that moves (the ferry): he and where he was let off go with it. */
    carry(d) {
        this.pos = v3(this.pos.e + d.e, this.pos.n + d.n, this.pos.h + d.h);
        this.looseAt = v3(this.looseAt.e + d.e, this.looseAt.n + d.n, this.looseAt.h + d.h);
    }
    /** One step. */
    update(dt, ctx) {
        const ev = {};
        this.clock += dt;
        this.barkT = Math.max(0, this.barkT - dt);
        this.barkCd = Math.max(0, this.barkCd - dt);
        this.moving = false;
        if (this.doing === 'held' || this.doing === 'carried' || this.doing === 'gone')
            return ev;
        if (this.doing === 'eat') {
            this.eatLeft -= dt;
            const f = this.food;
            if (!f || f.state !== ItemState.Placed) {
                // Taken from under his nose: he has nothing to eat.
                this.food = undefined;
                this.doing = ctx.onLead ? 'heel' : 'loose';
            }
            else if (this.eatLeft <= 0) {
                f.consume();
                ev.ate = f;
                this.food = undefined;
                this.doing = ctx.onLead ? 'heel' : 'loose';
            }
            return ev;
        }
        // Food on the ground he can get at: he goes for it.
        const ground = this.groundFood(ctx);
        if (ground) {
            this.doing = 'food';
            this.food = ground;
            if (dist2d(this.pos, ground.pos) < 0.45) {
                this.doing = 'eat';
                this.eatLeft = EAT_TIME;
                // He is eating it: nobody else is taking it now.
                ground.state = ItemState.Placed;
                ground.locked = true;
                ground.vel = v3();
                ev.eating = ground;
                return ev;
            }
            this.walk(dt, ground.pos, PULL, 0.3, ctx);
            this.wantBark(ev, ground.pos);
            // No way through to it: after a while he gives it up (and his master is not dragged for ever).
            this.stuck = this.moving ? 0 : this.stuck + dt;
            if (this.stuck > 2.5) {
                this.given.set(ground, this.clock + 30);
                this.stuck = 0;
            }
        }
        else if (ctx.beakFood && dist(this.nose(), ctx.gull) < NOSE.beak) {
            // Food in the beak: he follows it as far as he can walk, and barks at it.
            if (this.smelling === 0)
                ev.smelt = true;
            this.smelling += dt;
            this.doing = 'pull';
            this.food = undefined;
            const up = ctx.gull.h - (this.pos.h + 0.3);
            this.walk(dt, ctx.gull, PULL, up > REACH ? 0.6 : 0.8, ctx);
            this.wantBark(ev, ctx.gull);
        }
        else if (this.doing === 'loose' || this.looseLeft > 0) {
            this.food = undefined;
            this.looseLeft -= dt;
            if (this.looseLeft <= 0 && ctx.onLead)
                this.doing = 'heel';
            else {
                this.doing = 'loose';
                // Nose down, a few steps this way and that about where he was let off.
                this.sniffT += dt;
                const a = this.sniffT * 0.45;
                const to = v3(this.looseAt.e + Math.sin(a) * 1.6, this.looseAt.n + Math.cos(a * 1.3) * 1.2, this.looseAt.h);
                this.walk(dt, to, 0.7, 0.25, ctx);
            }
        }
        else {
            this.food = undefined;
            this.doing = 'heel';
            // At heel: a little behind and to the right of his master.
            const y = ctx.handlerYaw;
            const heel = v3(ctx.handler.e + Math.cos(y) * 0.55 - Math.sin(y) * 0.25, ctx.handler.n - Math.sin(y) * 0.55 - Math.cos(y) * 0.25, ctx.handler.h);
            this.walk(dt, heel, TROT, 0.25, ctx);
            if (!this.moving)
                this.yaw = turnTo(this.yaw, y, dt * 3);
        }
        if (!(ctx.beakFood && dist(this.nose(), ctx.gull) < NOSE.beak))
            this.smelling = 0;
        // The lead: pulling, he drags his master; otherwise his master keeps him close.
        if (ctx.onLead) {
            const d = dist2d(this.pos, ctx.handler);
            if (d > LEAD) {
                const k = (d - LEAD) / d;
                const de = (this.pos.e - ctx.handler.e) * k;
                const dn = (this.pos.n - ctx.handler.n) * k;
                if (this.doing === 'pull' || this.doing === 'food')
                    ev.drag = v3(de, dn, 0);
                else {
                    const h = ctx.stand(this.pos.e - de, this.pos.n - dn);
                    this.pos = v3(this.pos.e - de, this.pos.n - dn, h ?? this.pos.h);
                }
            }
        }
        return ev;
    }
    /** The nearest food on the ground within his nose and his reach (at his own level, where he can walk). */
    groundFood(ctx) {
        let best;
        let bd = NOSE.ground;
        for (const it of ctx.items) {
            if (!it.isFood || it.locked || (this.given.get(it) ?? -1) > this.clock)
                continue;
            const lying = it.state === ItemState.Loose ? !it.onWater && !it.vel.e && !it.vel.n && !it.vel.h : it.state === ItemState.Placed && it === this.food;
            if (!lying)
                continue;
            if (Math.abs(it.pos.h - this.pos.h) > REACH)
                continue;
            const d = dist(it.pos, this.pos);
            if (d < bd && ctx.stand(it.pos.e, it.pos.n) !== undefined) {
                bd = d;
                best = it;
            }
        }
        return best;
    }
    wantBark(ev, at) {
        if (this.barkCd > 0)
            return;
        this.barkCd = BARK_EVERY;
        this.barkT = 0.6;
        this.barks++;
        ev.bark = { ...at };
    }
    /** Trot towards `to`, stopping `short` of it, where he can walk: a wall or the water stops him. */
    walk(dt, to, speed, short, ctx) {
        const de = to.e - this.pos.e;
        const dn = to.n - this.pos.n;
        const d = Math.hypot(de, dn);
        if (d > 0.05)
            this.yaw = turnTo(this.yaw, Math.atan2(de, dn), dt * 8);
        if (d <= short)
            return;
        const step = Math.min(speed * dt, d - short);
        const e = this.pos.e + (de / d) * step;
        const n = this.pos.n + (dn / d) * step;
        const h = ctx.stand(e, n);
        if (h === undefined || Math.abs(h - this.pos.h) > DOG_STEP)
            return;
        this.pos = v3(e, n, h);
        this.moving = true;
        this.phase += dt * speed * 9;
    }
}
function turnTo(a, b, k) {
    const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return a + d * Math.min(1, k);
}
