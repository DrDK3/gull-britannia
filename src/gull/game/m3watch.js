/**
 * Mission 3's stealth script: the list and its clock, the search party, the set piece at boat nine, and the Wing.
 *
 * - The clock is the list. Lt Voronova's round at the top of the steps is seventy seconds a boat: she reads (the list
 *   in her hand), puts Annex A on the bollard to write her tick, steps to the edge to call the next boat (her back to
 *   the bollard: the window), and takes the list up again. Each call moves the search party on. The Dorothy May is
 *   ninth: about nine minutes.
 * - Each rung the alert ladder climbs makes her skip a boat at her next call. At the top it is Lockdown: "Boat nine!
 *   Now!", and the party goes straight there at a run.
 * - Annex A in the river stops the search: she sends Cpl. Dunayev to the College for the carbon (about ninety seconds
 *   there and back), and waits. There is always a carbon (two, in fact). Taken any other way, it is a theft, and she
 *   sends for the carbon all the same.
 * - Boat nine is a set piece, whatever the player has done: Dunayev steps off onto the mud and sinks to the knee, the
 *   skipper climbs down, pulls him out, picks up his flask and walks off across the mud with them, and every gull in
 *   the Boat Float goes up at once. If the tin is still in the pot then, it goes up to the College under the
 *   Adjutant's arm: Compromised.
 * - The Wing, once out of their net, mob the search party for twenty seconds: everybody looks up, the tower included.
 * - The Boat Float's gulls: knots feeding on the mud (the company the tower reads first), loafers on the Embankment
 *   rail, circlers, a squabble on the nest roof, and two working the wake of a crabber in the channel.
 *
 * DOM-free.
 */
import { AlertLevel } from './alert';
import { AllyGull, AllyState } from './parade';
import { WakeTrack } from './ambient';
import { Guard, GuardState } from './guard';
import { ItemState } from './items';
import { ANNEX_A, DOROTHY, M3, standOn } from './m3';
import { M3_STORY, bark, barks, guardLines, pool, remark } from './story';
import { add, scale, sub, v3 } from './world';
const PI = Math.PI;
const WEST = -PI / 2;
/** Seconds a boat: Voronova's whole round. */
export const CYCLE = 70;
/** How long Dunayev is gone for the carbon (s), about. */
export const CARBON_TIME = 90;
/** How long the Wing mob the search party (s). */
export const MOB_TIME = 20;
/** How long the set piece at boat nine lasts (s). */
export const PIECE_TIME = 26;
/** Her round, step by step: reads, writes, calls, takes up. */
const READS = 0;
const WRITES = 1;
const CALLS = 2;
const TAKES = 3;
/** A gull of the Wing: under the net on the hotel roof until it is off, then mobbing the search party for a while. */
export class WingGull extends AllyGull {
    target;
    mob = 0;
    clock = 0;
    constructor(callsign, roost, slot, rng, target) {
        super(callsign, roost, slot, rng);
        this.target = target;
    }
    update(dt, leader, spawnPoop) {
        if (this.mob <= 0) {
            super.update(dt, leader, spawnPoop);
            return;
        }
        this.clock += dt;
        this.mob -= dt;
        this.state = AllyState.Circle;
        const c = this.target();
        const a = this.clock * 1.5 + this.slot.x * 1.7 + this.slot.z;
        const r = 3 + Math.abs(this.slot.x) * 0.6;
        const want = v3(c.e + Math.cos(a) * r, c.n + Math.sin(a) * r, c.h + 4 + Math.sin(this.clock * 2 + this.slot.z) * 1.2);
        // Fly at it: a correction towards the place, at most 14 m/s, eased.
        let v = scale(sub(want, this.pos), 2.6);
        const l = Math.hypot(v.e, v.n, v.h);
        if (l > 14)
            v = scale(v, 14 / l);
        const k = 1 - Math.exp(-5 * dt);
        this.vel = add(this.vel, scale(sub(v, this.vel), k));
        this.pos = add(this.pos, scale(this.vel, dt));
        if (Math.hypot(this.vel.e, this.vel.n) > 0.5)
            this.yaw = Math.atan2(this.vel.e, this.vel.n);
        this.flapping = true;
        this.flapPhase += dt * 3.6;
        if (this.mob <= 0)
            this.state = AllyState.Return;
    }
}
export class M3Watch {
    m;
    voronova;
    corporal;
    party = [];
    /** Annex A and its carbons: the one in use is `list`. */
    lists = [];
    listIndex = 0;
    /** The boat the party is searching (1 to 12). */
    boat = 1;
    /** Boats she will skip at her next call (a rung of the ladder each). */
    pendingSkips = 0;
    /** Times the list went in the river. */
    listDrowned = 0;
    /** Dunayev has gone for a carbon; and how many times he has been sent. */
    carbonOut = false;
    carbonsSent = 0;
    carbonSince = 0;
    /** The ladder topped out: straight to boat nine. */
    lockdown = false;
    /** The Wing is out of its net; and its mob, while it lasts. */
    wingFree = false;
    wing = [];
    mobLeft = 0;
    /** The clock is on the HUD (she has been tagged: the list is read). */
    clockShown = false;
    wake;
    /** The set piece: armed (boat nine called), started (the party is there), and its clock. */
    pieceArmed = false;
    pieceStarted = false;
    pieceT = 0;
    armedAt = 0;
    /** The tin went up to the College in the set piece. */
    tinTaken = false;
    hurry = false;
    arrived = -1;
    /** Her round, as given to her (the same array, so that it can be told from any other routine). */
    round = [];
    /** Seconds from the start of her round (at her post) to her call. */
    toCall = 0;
    nextCall = 0;
    walkPath = [];
    stuck = 0;
    drowned = new Set();
    constructor(m) {
        this.m = m;
        this.setup();
    }
    get list() {
        return this.lists[this.listIndex];
    }
    g(p) {
        return standOn(this.m.world, p.e, p.n);
    }
    // ------------------------------------------------------------------ the cast
    setup() {
        const m = this.m;
        const W = m.world;
        // Annex A, and two carbons that are at the College until they are sent for.
        const bo = M3.bollard;
        const top = this.g(bo) + 0.61;
        for (let i = 0; i < 3; i++) {
            const it = m.addItem('annex', v3(bo.e, bo.n, top), 0.3, 'Lt Voronova’s clipboard');
            it.take();
            this.lists.push(it);
        }
        // Lt Voronova at the top of the steps: her round is the clock.
        const v = new Guard('voronova', 'Lt Voronova', m, m.rng);
        v.style = 'officer';
        v.label = 'the Adjutant';
        v.viewRange = 20;
        v.fovDeg = 110;
        v.canThrow = false;
        v.walkSpeed = 1.8;
        v.area = { eMin: -291, eMax: -284, nMin: 376, nMax: 390 };
        this.round = this.listRound();
        v.routine = this.round;
        this.toCall = this.roundToCall();
        v.routineText = v.routineLabels().join(' · ');
        v.lines = guardLines(pool('m3', 'voronova'));
        this.voronova = m.addGuard(v);
        v.guardedItem = this.list;
        v.postStep = READS;
        // The search party: Dunayev, Kulik and two more, on the mud at boat one.
        const names = [
            ['corporal', 'Cpl. Dunayev'],
            ['kulik', 'Pte. Kulik'],
            ['osipov', 'Pte. Osipov'],
            ['lapin', 'Pte. Lapin'],
        ];
        names.forEach(([id, name], role) => {
            const s = new Guard(id, name, m, m.rng);
            s.label = 'the search party';
            s.viewRange = 14;
            s.fovDeg = 100;
            s.walkSpeed = 1.3;
            s.runSpeed = 2.8;
            s.area = { eMin: -336, eMax: -284, nMin: 360, nMax: 418 };
            s.groundOverride = (e, n) => this.partyGround(s, e, n);
            s.routine = this.searchRound(this.boat, role);
            s.routineText = s.routineLabels().join(' · ');
            if (id === 'corporal')
                s.lines = { ...s.lines, ...guardLines(pool('m3', 'dunayev')) };
            else if (id === 'kulik')
                s.lines = { ...s.lines, ...guardLines(pool('m3', 'kulik')) };
            this.party.push(m.addGuard(s));
        });
        this.corporal = this.party[0];
        this.nextCall = this.untilCall();
        // The Wing, under the net on the hotel roof.
        const hn = M3.hotelNet;
        const target = () => this.mobCentre();
        const slots = [
            { x: -1.6, y: 0.4, z: 0 },
            { x: 1.6, y: 0.8, z: 1.2 },
            { x: -1.2, y: 1.4, z: 2.4 },
            { x: 1.2, y: 0.2, z: 3.6 },
        ];
        const at = [
            { e: hn.e + 2, n: hn.n - 4 },
            { e: hn.e + 4, n: hn.n - 0.5 },
            { e: hn.e, n: hn.n + 2.5 },
            { e: hn.e + 2.5, n: hn.n + 4.5 },
        ];
        ['Gristle', 'Mrs Wimbush', 'Old Nelson', 'The Padre'].forEach((name, i) => {
            const p = at[i];
            const w = new WingGull(name, v3(p.e, p.n, W.cellTop(p.e, p.n) + 0.25), slots[i], m.rng, target);
            this.wing.push(w);
            m.allies.push(w);
        });
        this.addGulls();
    }
    /**
     * The Boat Float's gulls. Knots feeding on the mud where the tower can see (the company that is read first), one
     * in the dead ground by the west wall, loafers on the Embankment rail, circlers, a squabble on the nest's roof, and
     * two after a crabber working the channel.
     */
    addGulls() {
        const m = this.m;
        const W = m.world;
        const f = m.flock;
        const wl = W.waterLevel;
        const mud = (e, n) => standOn(W, e, n);
        const knot = (e, n, k, reach) => {
            for (let i = 0; i < k; i++)
                f.addBeggar(v3(e, n, mud(e, n)), reach, mud);
        };
        // In the gap beside the Dorothy May, the strip of mud the tower's glass reaches between the hulls.
        knot(-313.6, 392.6, 3, 1.2);
        // Between the north row and the wall, and in the dead ground of the west rows.
        knot(-307.5, 410.5, 3, 2);
        knot(-321.5, 386.5, 2, 1.2);
        const rail = M3.rail.e + 0.9;
        f.addLoafer(v3(rail, 352, W.cellTop(rail, 352)), 0.3, true);
        f.addLoafer(v3(rail, 355.5, W.cellTop(rail, 355.5)), 2.6, true);
        f.addCircler(v3(-316, 396, wl + 24), 14, true);
        f.addCircler(v3(-262, 360, wl + 20), 16, false);
        const nest = M3.nest;
        f.addSquabble(v3(nest.e + 12, nest.n + 1, W.cellTop(nest.e + 12, nest.n + 1)), PI / 2, (e, n) => W.cellTop(e, n));
        this.wake = new WakeTrack(v3(-236, 250, wl), v3(-232, 430, wl), 1.8, 0.45);
        f.addFollower(() => this.wake);
        f.addFollower(() => this.wake);
    }
    /** Where a member of the party stands: the deck of a boat he is aboard, else the mud (or the quay). */
    partyGround(s, e, n) {
        for (const b of ANNEX_A) {
            const fe = Math.sin(b.yaw);
            const fn = Math.cos(b.yaw);
            const de = e - b.e;
            const dn = n - b.n;
            const along = de * fe + dn * fn;
            const across = de * fn - dn * fe;
            if (Math.abs(along) < 4.6 && Math.abs(across) < 1.5)
                return this.m.boatDeck(b);
        }
        const sink = s === this.corporal ? this.stuck : 0;
        return this.g({ e, n }) - sink;
    }
    /** Voronova's round: one boat. */
    listRound() {
        const P = M3.post;
        const B = M3.bollard;
        const S = { e: B.e + 0.75, n: B.n - 0.6 };
        const E = M3.edge;
        const toBollard = Math.atan2(B.e - S.e, B.n - S.n);
        const walk = (a, b) => Math.hypot(a.e - b.e, a.n - b.n) / 1.8;
        const rest = 7 + 12 + 3 + walk(P, S) + walk(S, E) + walk(E, S) + walk(S, P);
        return [
            { ...P, yaw: WEST, wait: CYCLE - rest, anim: 'read', label: 'reads the list', watch: true },
            { ...S, yaw: toBollard, wait: 7, anim: 'read', label: 'writes on the bollard', watch: true },
            { ...E, yaw: WEST, wait: 12, anim: 'point', label: 'calls the next boat', tell: { before: 1.6, say: 'Proceed.' } },
            { ...S, yaw: toBollard, wait: 3, anim: 'idle', label: 'takes up the list', watch: true },
        ];
    }
    /** A searcher's round at a boat: where he stands for each part of it depends on his place in the party. */
    searchRound(k, role) {
        const b = ANNEX_A[k - 1];
        const fe = Math.sin(b.yaw);
        const fn = Math.cos(b.yaw);
        // Ahead along the bow, and to starboard.
        const at = (along, across) => ({ e: b.e + fe * along + fn * across, n: b.n + fn * along - fe * across });
        const face = (p) => Math.atan2(b.e - p.e, b.n - p.n);
        const dl = (key) => {
            const lines = key === 'calm' ? pool('m3', 'dunayev').calm : barks('m3', 'dunayev', 'search');
            return lines[(k * 3 + role) % lines.length];
        };
        switch (role) {
            case 0: {
                // On her starboard quarter, in the gap between the hulls (the rows lie too close to stand astern).
                const astern = at(-4.2, 2.6);
                const side = at(0, -2.7);
                return [
                    { ...astern, yaw: face(astern), wait: 7, anim: 'read', label: `boat ${k}: name of vessel`, say: dl('calm') },
                    { ...side, yaw: face(side), wait: 6, anim: 'look_around', label: 'knocks on the hull', say: dl('search') },
                    { ...astern, yaw: face(astern), wait: 5, anim: 'read', label: 'writes it down' },
                ];
            }
            case 1: {
                const aft = at(-2.6, 0.3);
                const fwd = at(0.4, -0.4);
                return [
                    { ...aft, yaw: b.yaw, wait: 8, anim: 'scrub', label: `boat ${k}: aboard, lockers` },
                    { ...fwd, yaw: b.yaw, wait: 6, anim: 'look_around', label: 'the wheelhouse' },
                ];
            }
            case 2: {
                const port = at(1.5, -2.6);
                return [
                    { ...port, yaw: face(port), wait: 6, anim: 'look_around', label: `boat ${k}: port side` },
                    { ...at(-2.5, -2.6), yaw: face(at(-2.5, -2.6)), wait: 6, anim: 'scrub', label: 'under the turn of her' },
                ];
            }
            default: {
                const stbd = at(2.6, 2.7);
                return [
                    { ...stbd, yaw: face(stbd), wait: 7, anim: 'scrub', label: `boat ${k}: starboard side` },
                    { ...at(0.6, 2.7), yaw: face(at(0.6, 2.7)), wait: 5, anim: 'look_around', label: 'knocks on the hull' },
                ];
            }
        }
    }
    // ------------------------------------------------------------------ the clock
    /** Put the list's clock on the HUD (the list has been read). */
    showClock() {
        this.clockShown = true;
        this.updateDeadline();
    }
    walk(i) {
        const steps = this.round;
        const a = steps[(i + steps.length - 1) % steps.length];
        const b = steps[i];
        return Math.hypot(a.e - b.e, a.n - b.n) / (this.voronova?.walkSpeed ?? 1.8);
    }
    /** From the start of her round, at her post, to the call. */
    roundToCall() {
        let t = this.round[READS].wait ?? 0;
        for (let i = READS + 1; i <= CALLS; i++)
            t += this.walk(i) + (i < CALLS ? (this.round[i].wait ?? 0) : 0);
        return t;
    }
    /** Seconds until her next call, from where she is in her round now. */
    untilCall() {
        const v = this.voronova;
        const m = this.m;
        if (this.pieceArmed)
            return 0;
        if (this.carbonOut)
            return Math.max(CARBON_TIME - (m.elapsed - this.carbonSince), 0) + this.walk(READS) + this.toCall;
        if (v.routine !== this.round || v.routineStep < 0)
            return Math.max(this.nextCall - m.elapsed, 1);
        const steps = this.round;
        let t = v.stepTimeLeft;
        let i = v.routineStep;
        for (let k = 0; k < steps.length; k++) {
            i = (i + 1) % steps.length;
            if (i === CALLS)
                return t + this.walk(i);
            t += this.walk(i) + (steps[i].wait ?? 0);
        }
        return t;
    }
    /** Seconds until the party reaches the Dorothy May, as it stands. */
    etaNine() {
        if (this.pieceArmed)
            return 0;
        const calls = Math.max(DOROTHY - this.boat - this.pendingSkips, 1);
        return this.untilCall() + (calls - 1) * CYCLE;
    }
    updateDeadline() {
        const m = this.m;
        if (!this.clockShown || this.pieceArmed) {
            if (this.pieceArmed)
                m.deadline = undefined;
            return;
        }
        const at = m.elapsed + this.etaNine();
        // The town's clock when they get there: 13.05 plus the operation's time.
        const mins = 5 + Math.round(at / 60);
        m.deadline = { label: m.clockLabel(Math.min(this.boat, DOROTHY)), clock: `13.${String(mins).padStart(2, '0')}`, at };
    }
    // ------------------------------------------------------------------ each step
    tick(dt) {
        const m = this.m;
        this.wake.update(dt, m.world.waterLevel);
        this.tickRound();
        this.tickMob(dt);
        this.tickPiece(dt);
        // The Wing: still under their net, or out and about (they do not bomb; they mob).
        for (const a of this.wing) {
            if (!this.wingFree)
                a.pos = { ...a.roost };
            else
                a.update(dt, m.gull, () => undefined);
        }
        // The list in the river: she does not call it a theft (if she has not already), and sends for the carbon.
        const L = this.list;
        if (L.state === ItemState.Loose && L.onWater && !this.drowned.has(L)) {
            this.drowned.add(L);
            this.voronova.discoveredTheft = true;
            this.listDrowned++;
            m.beatOnce('m3.list_gone');
            m.toast(barks('m3', 'voronova', 'carbon')[0], 'good');
        }
        this.nextCall = m.elapsed + this.untilCall();
        this.updateDeadline();
    }
    /** Her round: what she does on arriving at each step. */
    tickRound() {
        const v = this.voronova;
        if (v.routineStep < 0 || !v.atStep)
            return;
        if (v.routineStep === this.arrived)
            return;
        this.arrived = v.routineStep;
        const L = this.list;
        switch (v.routineStep) {
            case WRITES:
                // The list goes on the bollard while she writes the tick.
                if (L.state === ItemState.Taken)
                    L.placeHome();
                break;
            case CALLS:
                this.call();
                break;
            case TAKES:
                if (L.state === ItemState.Placed)
                    L.take();
                else if (!this.carbonOut)
                    this.sendForCarbon();
                break;
            case READS:
                break;
        }
    }
    /** She calls the next boat on the list (or the one after, if she is skipping). */
    call() {
        if (this.pieceArmed || this.carbonOut)
            return;
        const skipped = this.pendingSkips;
        let next = this.boat + 1 + skipped;
        this.pendingSkips = 0;
        if (this.boat < DOROTHY && next > DOROTHY)
            next = DOROTHY;
        this.moveTo(next);
        const b = ANNEX_A[next - 1];
        if (!b)
            return;
        const name = titleCase(b.name);
        this.voronova.say(skipped > 0 ? `Boat ${next}, the ${name}. Leave the others. Proceed.` : `Boat ${next}, the ${name}. Proceed.`, 3.2);
    }
    /** The party moves on to boat `k`. */
    moveTo(k) {
        const m = this.m;
        this.boat = Math.min(k, ANNEX_A.length);
        if (this.boat === 7)
            m.beatOnce('m3.boat_seven');
        if (this.boat === 8)
            m.beatOnce('m3.boat_eight');
        if (this.boat >= DOROTHY && !this.pieceArmed) {
            this.armPiece();
            return;
        }
        this.party.forEach((s, role) => s.setRoutine(this.searchRound(this.boat, role)));
        if (this.clockShown)
            m.toast(m.listToast(this.boat), 'info');
    }
    /** The list is gone: Dunayev goes to the College for the carbon, and the list waits for him. */
    sendForCarbon() {
        const m = this.m;
        const c = this.corporal;
        this.voronova.say(barks('m3', 'voronova', 'carbon')[0], 3.4);
        if (this.listIndex >= this.lists.length - 1)
            return;
        this.carbonOut = true;
        this.carbonsSent++;
        this.carbonSince = m.elapsed;
        // The search stops: she waits at her post until it comes.
        this.voronova.setRoutine([{ ...M3.post, yaw: WEST, wait: 600, anim: 'idle', label: 'waits for the carbon' }]);
        const C = M3.college;
        const out = [
            { e: -293.6, n: 381, speed: 2 },
            { e: -289.6, n: 379.4, speed: 2 },
            { e: -289, n: 366, speed: 2 },
            { e: -330, n: 363.5, speed: 2 },
            { e: C.e, n: C.n, speed: 2, wait: 9, busy: true },
            { e: -330, n: 363.5, speed: 2 },
            { e: -289, n: 366, speed: 2 },
            {
                e: M3.post.e - 0.4,
                n: M3.post.n - 1.6,
                speed: 2,
                wait: 1.5,
                anim: 'idle',
                then: () => this.carbonArrives(),
            },
        ];
        c.distractions['carbon'] = out;
        c.startDistraction('carbon');
        c.say(bark('m3', 'dunayev', 'search'), 2.5);
    }
    carbonArrives() {
        if (!this.carbonOut)
            return;
        this.carbonOut = false;
        this.listIndex = Math.min(this.listIndex + 1, this.lists.length - 1);
        const L = this.list;
        L.take();
        const v = this.voronova;
        v.guardedItem = L;
        v.discoveredTheft = false;
        v.say(pool('m3', 'voronova').afterwards[0], 3);
        this.arrived = -1;
        if (!this.pieceArmed)
            v.setRoutine(this.round);
    }
    // ------------------------------------------------------------------ the alert ladder
    onAlertLevel(level, prev) {
        if (level <= prev || this.pieceArmed)
            return;
        this.pendingSkips += level - prev;
        if (level >= AlertLevel.Searching)
            this.voronova.say(pool('m3', 'voronova').suspicious[2], 3);
    }
    /** Lockdown: straight to boat nine, at a run. */
    onAlertTop() {
        if (this.pieceArmed)
            return;
        this.lockdown = true;
        this.voronova.say(pool('m3', 'voronova').alarmed[0], 3.5);
        this.hurry = true;
        this.moveTo(DOROTHY);
    }
    // ------------------------------------------------------------------ the Wing
    /** Where the Wing mob: over the search party. */
    mobCentre() {
        const c = this.corporal.pos;
        return v3(c.e, c.n, c.h + 1.6);
    }
    freeTheWing() {
        if (this.wingFree)
            return;
        const m = this.m;
        this.wingFree = true;
        this.mobLeft = MOB_TIME;
        for (const w of this.wing)
            w.mob = MOB_TIME + 4;
        m.beat('m3.wing_free');
        m.sfx('flock', undefined, 0);
        m.after(5, () => m.beatOnce('m3.nelson'));
        // Everybody looks up: the party and the Adjutant stop to shoo, the Colonel shouts, and the tower watches.
        const at = this.mobCentre();
        for (const s of [...this.party, this.voronova]) {
            if (s.state === GuardState.Distracted)
                continue;
            s.distractions['mob'] = [{ anim: s === this.voronova ? 'point' : 'shoo', wait: MOB_TIME, busy: true, say: s === this.voronova ? pool('m3', 'voronova').alarmed[1] : undefined }];
            s.startDistraction('mob');
        }
        m.spotter.hold(at, MOB_TIME, 'the Wing');
        m.grushkov.speech = { text: pool('m3', 'grushkov').alarmed[1], t: 3.5 };
        m.grushkov.anim = 'outrage';
        // It is loud: the garrison will remember it.
        m.raiseAlert('script', 20);
    }
    tickMob(dt) {
        if (this.mobLeft <= 0)
            return;
        this.mobLeft -= dt;
        const c = this.mobCentre();
        if (this.m.spotter.holding?.why === 'commotion')
            this.m.spotter.holding.at = c;
        if (this.mobLeft <= 0)
            this.m.grushkov.anim = 'salute';
    }
    // ------------------------------------------------------------------ boat nine
    armPiece() {
        const m = this.m;
        this.pieceArmed = true;
        this.armedAt = m.elapsed;
        m.deadline = undefined;
        this.party.forEach((s, role) => {
            if (s.state === GuardState.Distracted && s.distractionKind() === 'carbon')
                return;
            s.setRoutine(this.searchRound(DOROTHY, role));
            if (this.hurry)
                s.walkSpeed = 2.4;
        });
        if (m.tin.state === ItemState.Placed)
            this.voronova.say(pool('m3', 'voronova').suspicious[1], 3);
    }
    /** The Dorothy May's tin is home: the list jumps to her (they were going to get there). */
    onTinHome() {
        if (this.pieceArmed)
            return;
        this.hurry = true;
        this.m.after(4, () => {
            if (this.pieceArmed)
                return;
            this.voronova.say(`Boat ${DOROTHY}, the Dorothy May. Proceed.`, 3);
            this.moveTo(DOROTHY);
        });
    }
    pieceDone() {
        return this.pieceStarted && this.pieceT >= PIECE_TIME;
    }
    tickPiece(dt) {
        const m = this.m;
        if (!this.pieceArmed)
            return;
        const c = this.corporal;
        const spot = this.searchRound(DOROTHY, 0)[0];
        if (!this.pieceStarted) {
            const there = Math.hypot(c.pos.e - spot.e, c.pos.n - spot.n) < 1.2;
            if (there || m.elapsed - this.armedAt > 22)
                this.startPiece();
            return;
        }
        const t0 = this.pieceT;
        this.pieceT += dt;
        const at = (s) => t0 < s && this.pieceT >= s;
        const sk = m.skipper;
        const dm = ANNEX_A[DOROTHY - 1];
        // He sinks.
        if (at(1.2)) {
            this.stuck = 0.5;
            c.distractions['stuck'] = [{ anim: 'flail', wait: 9.5, busy: true, say: pool('m3', 'dunayev').alarmed[4] }];
            c.startDistraction('stuck');
            this.party[1].say(pool('m3', 'kulik').alarmed[0], 2.6);
        }
        // The skipper climbs down to him.
        if (this.pieceT >= 4 && this.pieceT < 7) {
            const k = (this.pieceT - 4) / 3;
            const from = v3(dm.e - Math.sin(dm.yaw) * 1.2, dm.n - Math.cos(dm.yaw) * 1.2, m.deckH);
            const to = v3(c.pos.e + 0.7, c.pos.n + 0.5, this.g(c.pos));
            sk.pos = v3(from.e + (to.e - from.e) * k, from.n + (to.n - from.n) * k, from.h + (to.h - from.h) * k);
            sk.yaw = Math.atan2(to.e - from.e, to.n - from.n);
            sk.moving = true;
            sk.anim = 'idle';
        }
        // And pulls him out.
        if (at(7)) {
            sk.moving = false;
            sk.anim = 'point';
            sk.yaw = Math.atan2(c.pos.e - sk.pos.e, c.pos.n - sk.pos.n);
        }
        if (at(10.5))
            this.stuck = 0;
        // Where he stands, in the mud or out of it.
        if (this.pieceT < 11)
            c.pos.h = this.partyGround(c, c.pos.e, c.pos.n);
        if (at(11))
            m.beat('m3.taken', 1, 1);
        if (at(12.5)) {
            if (m.outcome === 'compromised')
                return;
            if (m.delivered || this.tinTaken || m.tin.state === ItemState.Held)
                m.beat('m3.taken', 2, 2);
            else
                m.beat('m3.taken', 2);
        }
        // Every gull in the Boat Float goes up at once.
        if (at(13)) {
            m.flock.scatter(v3(dm.e, dm.n, this.g(dm)), 34, 9);
            m.sfx('flock', undefined, -2);
        }
        // And he walks off across the mud with them, with his flask.
        if (at(14)) {
            this.walkPath = [
                { e: -293.8, n: 381.4 },
                { e: -289.6, n: 379.6 },
                { e: -289, n: 365 },
                { e: -330, n: 363.2 },
                { e: M3.college.e, n: M3.college.n },
            ];
            sk.speech = { text: pool('m3', 'skipper').afterwards[1], t: 3 };
            this.party.forEach((s, i) => {
                const steps = this.walkPath.map((p) => ({ e: p.e + (i % 2 ? 0.8 : -0.6), n: p.n + 1.2 + i * 0.9, speed: 0.9 }));
                steps.push({ anim: 'idle', wait: 600, busy: true });
                s.distractions['escort'] = steps;
                s.startDistraction('escort');
            });
        }
        if (this.walkPath.length && this.pieceT >= 14) {
            const to = this.walkPath[0];
            const de = to.e - sk.pos.e;
            const dn = to.n - sk.pos.n;
            const d = Math.hypot(de, dn);
            if (d < 0.2)
                this.walkPath.shift();
            else {
                const s = Math.min(d, 1.15 * dt);
                sk.pos = v3(sk.pos.e + (de / d) * s, sk.pos.n + (dn / d) * s, this.g({ e: sk.pos.e + (de / d) * s, n: sk.pos.n + (dn / d) * s }));
                sk.yaw = Math.atan2(de, dn);
                sk.moving = true;
                sk.anim = 'idle';
                sk.phase += dt * 4;
            }
        }
        else if (this.pieceT >= 14)
            sk.moving = false;
        if (at(PIECE_TIME)) {
            // The Adjutant notes the time, and the search goes on without them.
            const v = this.voronova;
            v.setRoutine([{ ...M3.post, yaw: WEST, wait: 30, anim: 'read', label: 'notes the time' }]);
            v.say(pool('m3', 'voronova').afterwards[1], 3.4);
        }
    }
    startPiece() {
        const m = this.m;
        this.pieceStarted = true;
        this.pieceT = 0;
        m.beat('m3.taken', 0, 0);
        // The tin, if it is still in the pot, goes up to the College under the Adjutant's arm.
        if (m.tin.state === ItemState.Placed) {
            this.tinTaken = true;
            m.tin.locked = true;
            m.tin.take();
            this.voronova.say(pool('m3', 'voronova').alarmed[2], 3);
            m.after(3, () => m.beat('m3.compromised'));
            m.compromise(PIECE_TIME + 2);
        }
    }
    // ------------------------------------------------------------------ the review, when it went wrong
    compromisedDebrief() {
        return M3_STORY.debrief.compromised;
    }
    compromisedRemarks() {
        // (The standing 'Always.' remarks are the end of the file's: awards.ts.)
        const r = [];
        if (this.m.readByTower)
            r.push(remark('m3', 'The ring was read.'));
        return r;
    }
}
function titleCase(s) {
    return s
        .toLowerCase()
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}
