import { ALERT_LEVEL_NAMES, AlertLadder, AlertLevel, HEAT } from './alert';
import { AmbientFlock } from './ambient';
import { BENEATH_NOTICE, JUST_A_GULL, NOTE_PER_CONSPICUOUS, STARE_DIST, conspicuousLevel, conspicuousness } from './conspicuous';
import { dropStep } from './flight/drop';
import { DROP_IMPACT, Gull, Mode } from './gull';
import { FLAP_HEARING, Guard, GuardState, gullNoise } from './guard';
import { Item, ItemState } from './items';
import { Rng } from './rng';
import { CLEAN_ESCAPE_POINTS, ORDNANCE_CAP, STEALTH_POINTS, approachOf, hitsOnTarget, ordnanceScore } from './scoring';
import { COMMON_REMARKS as REMARK, beat, fill, hasBeat, tagOf } from './story';
import { World, add, closestOnSegment, dist, dist2d, scale, v3 } from './world';
/** Hovering: in the air and slower than this (m/s), no more than this far above a cordon's top (m). */
const HOVER_SPEED = 6;
const HOVER_ABOVE = 9;
/** Sitting about counts as loitering this near a cordon's middle, or a soldier on duty (m). */
const LOITER_NEAR_ZONE = 14;
const LOITER_NEAR_GUARD = 12;
const GRAB_RANGE_GROUND = 1.5;
const GRAB_RANGE_AIR = 2.6;
const PROMPT_RANGE = 4.5;
export class Mission {
    world;
    id = 'm0';
    title = 'Mission';
    parTime = 300;
    /**
     * When the operation's own clock started (mission seconds): 0, or the end of the file's lessons (File 1), which are
     * not timed. The time on the review, and the par it is held to, count from here.
     */
    timedFrom = 0;
    gull = new Gull();
    rng;
    guards = [];
    items = [];
    perches = [];
    drops = [];
    targets = [];
    objectives = [];
    /** Cordons: a gull inside one is noteworthy to any guard who sees it. `label` is what it guards ("the table"). */
    restricted = [];
    props = [];
    npcs = [];
    /** Soldiers on parade (Mission 2). */
    marchers = [];
    /** The Bomber Wing (Mission 2). */
    allies = [];
    /** The town's other gulls: the flock moves them, the view draws whatever is in `ambient` (the same birds). */
    flock;
    ambient;
    /** The garrison's memory of the gull: calm, suspicious, searching, alarmed (alert.ts). */
    alert = new AlertLadder();
    /** How much Scrumpy stands out from the other gulls now, 0 to 1, and the main reason as a short phrase. */
    conspicuousness = 0;
    conspicuousReason = JUST_A_GULL;
    /** Everyone who might take an interest, with bearing and strength: for the HUD's who-is-noticing-me. */
    noticers = [];
    /** Sounds made in the last second or two (a shout, a whistle, a long call). */
    noises = [];
    /** How far off the gull's wings can be heard now (m): 0 on a glide. */
    noiseRadius = 0;
    /** Gulls near Scrumpy doing what Scrumpy is doing. */
    company = 0;
    /** Seconds Scrumpy has sat alone near something guarded. */
    loiter = 0;
    outcome = 'complete';
    /** The mission's stealth script, if it has one. */
    director;
    /**
     * Observers stepped after each step while running (the narrator, narrator.ts). They read; they may queue radio and
     * speech, and must not change anything that affects play.
     */
    watchers = [];
    /** A clock from the fiction, if the mission has one: the HUD may show `deadlineLeft`. */
    deadline;
    /**
     * The first sight of the file, at its Ready gate (before the player takes control): see GateView. Without one the
     * chase camera is used, as in play.
     */
    gateView;
    /** The most a payload can earn in this operation (scoring.ts). */
    ordnanceCap = ORDNANCE_CAP;
    poops = [];
    thrown = [];
    events = [];
    running = false;
    completed = false;
    /** Set once the review has been sent. */
    finished = false;
    elapsed = 0;
    tension = 0;
    beak;
    stats = {
        food: [],
        drops: 0,
        hits: 0,
        guardHits: 0,
        teaHits: 0,
        targetHits: {},
        longDrops: 0,
        spotted: 0,
        tumbles: 0,
        knocked: 0,
        carryingSeen: false,
        theftDiscovered: false,
        cleanEscape: true,
        itemsSetDown: 0,
        tagged: 0,
        nearMisses: 0,
        recoveredByGuard: 0,
        flockHits: 0,
        hitsByTarget: {},
        longFirstHits: 0,
        watcherHits: 0,
        questions: 0,
        shouts: 0,
        calls: 0,
        alertPeak: 0,
        longestFall: 0,
    };
    grabBuffer = 0;
    lastSetDown;
    setDownTimer = 0;
    eatingItem;
    tagProgress = new Map();
    said = new Set();
    finishTimer = -1;
    tensionHold = 0;
    timers = [];
    itemSeq = 0;
    callHeat = 0;
    callCooldown = 0;
    thievingTimer = 0;
    topHandled = false;
    constructor(world, seed = 1967) {
        this.world = world;
        this.rng = new Rng(seed);
        // handoff: (solids) A new file leaves out no scenery until it says which vessels it draws itself.
        world.hideScenery([]);
        this.flock = new AmbientFlock(seed);
        // handoff: (footing) The flock's birds on the wing lift over what stands in their way.
        this.flock.clearance = (e, n) => world.surfaceAt(e, n).h;
        this.ambient = this.flock.gulls;
    }
    /** Build the mission (call once, after construction). */
    init() {
        this.setup();
        for (const [id, at] of Object.entries(this.perchLooks())) {
            const p = this.perches.find((q) => q.id === id);
            if (p && at)
                p.look = { ...at };
        }
        return this;
    }
    /**
     * What each perch is there to watch, by perch id (Perch.look): a gull that settles on one turns to look. Asked once,
     * after setup, so it may name the file's people where they stand. Perches that move (on a ferry, a submarine) are
     * left out: their subject would not be where it was.
     */
    perchLooks() {
        return {};
    }
    /** A prop's place, `up` above its foot (for perchLooks), or undefined if the file has no such prop. */
    propAt(id, up = 0) {
        const p = this.props.find((x) => x.id === id)?.pos;
        return p ? v3(p.e, p.n, p.h + up) : undefined;
    }
    /** A guard's or a person's chest, where they stand now (for perchLooks), or undefined if the file has no such person. */
    chestOf(id) {
        const p = this.guards.find((g) => g.id === id)?.pos ?? this.npcs.find((n) => n.id === id)?.pos;
        return p ? v3(p.e, p.n, p.h + 1.2) : undefined;
    }
    onStart() { }
    tick(_dt) { }
    onItemGrabbed(_it) { }
    onItemDelivered(_it, _d) { }
    onFoodSecured(_it, _how) { }
    onTargetHit(_t, _p) { }
    onSplat(_at) { }
    onTagged(_g) { }
    onPerchedHook(_p) { }
    /** G: signal (Mission 2's flock). True if it did something; otherwise the gull gives a long call. */
    onSignal() {
        return false;
    }
    /** The alert ladder moved from `prev` to `level`: change the level to match. */
    onAlertLevel(level, prev) {
        this.director?.onAlertLevel?.(level, prev);
    }
    /** The alert ladder reached the top (once). */
    onAlertTop() {
        this.director?.onAlertTop?.();
    }
    /** A covered item had its weight knocked off. */
    onItemUncovered(it) {
        this.director?.onItemUncovered?.(it);
    }
    /**
     * The file's flying lessons are still on (File 1, until the gull is on the station roof): the HUD shows only what a
     * lesson needs, and any clock waits for them to end. No other file has them.
     */
    inLessons() {
        return false;
    }
    /** Seconds until the mission's clock runs out, or undefined if it has none. */
    get deadlineLeft() {
        return this.deadline ? Math.max(this.deadline.at - this.elapsed, 0) : undefined;
    }
    resultLines() {
        return [];
    }
    remarks() {
        return [];
    }
    /** True once the operation's main goal is achieved (gates the stealth, escape and time bonuses). */
    primaryDone() {
        return this.completed;
    }
    debriefText() {
        return '';
    }
    gradeBands() {
        return [
            [1450, 'A+', 'Distinguished Gull Cross'],
            [1250, 'A', 'Exemplary'],
            [850, 'B', 'Satisfactory'],
            [550, 'C', 'Adequate, with Reservations'],
            [0, 'D', 'Under Review'],
        ];
    }
    // ------------------------------------------------------------------ construction helpers
    spawnGull(pos, yaw, profile) {
        this.gull.controlsEnabled = false;
        if (profile)
            this.gull.setProfile(profile);
        this.gull.spawn(pos, yaw);
    }
    /** A perch; `look`, if given, is what it is there to watch (Perch.look): a gull settling on it turns to look. */
    addPerch(id, pos, name, hint = '', look) {
        // handoff: (footing) On what is drawn: a perch set at a cell's top is moved the few centimetres onto the roof or
        // wall top that makes it (World.standOn), so that the gull's feet are on the slates, not in the air beside them.
        const p = { id, name, hint, pos: this.world.standOn(pos.e, pos.n, pos.h), ...(look ? { look: { ...look } } : {}) };
        this.perches.push(p);
        return p;
    }
    addItem(kind, pos, yaw = 0, label = '') {
        const it = new Item(`${kind}-${++this.itemSeq}`, kind, pos, yaw, label);
        this.items.push(it);
        return it;
    }
    addDrop(id, pos, label, accepts, style, radius = 2.4) {
        const d = { id, label, accepts, pos: { ...pos }, radius, style, deposited: [] };
        this.drops.push(d);
        return d;
    }
    addGuard(g) {
        this.guards.push(g);
        g.place();
        this.targets.push({ kind: 'guard', radius: 0.62, pos: () => v3(g.pos.e, g.pos.n, g.pos.h + 1.72), guard: g, owner: g });
        this.targets.push({ kind: 'guard', radius: 0.45, pos: () => v3(g.pos.e, g.pos.n, g.pos.h + 1.25), guard: g, owner: g });
        return g;
    }
    addTarget(t) {
        this.targets.push(t);
        return t;
    }
    addProp(p) {
        this.props.push(p);
        if (p.solids)
            for (const s of p.solids)
                this.world.addSolid(s.solid);
        return p;
    }
    /** A box solid (centre, half sizes along its own axes, yaw from east anticlockwise as world.ts). */
    box(e, n, yaw, hx, hy, h0, h1, tag) {
        return { kind: 'box', e, n, yaw, hx, hy, h0, h1, tag };
    }
    cyl(e, n, r, h0, h1, tag) {
        return { kind: 'cyl', e, n, r, h0, h1, tag };
    }
    // ------------------------------------------------------------------ objectives and messages
    addObjective(id, text, target, optional = false, state = 'active') {
        this.objectives.push({ id, text, target, optional, state });
    }
    objective(id) {
        return this.objectives.find((o) => o.id === id);
    }
    objectiveState(id) {
        return this.objective(id)?.state ?? '';
    }
    setObjective(id, state, text) {
        const o = this.objective(id);
        if (!o)
            return;
        o.state = state;
        if (text)
            o.text = text;
    }
    completeObjective(id) {
        const o = this.objective(id);
        if (!o || o.state === 'done')
            return;
        o.state = 'done';
        this.sfx('objective', undefined, -3);
        this.toast(`Done: ${o.text.split('[')[0].split('(')[0].trim()}`, 'good');
    }
    setObjectiveTarget(id, target) {
        const o = this.objective(id);
        if (o)
            o.target = target;
    }
    /**
     * The order that takes what is in the bill where it goes: with one of the operation's own things carried (papers, a
     * wheel, a film), the active, non-optional order whose marker stands on a drop that will take it. Undefined when the
     * bill holds nothing of the kind, or no order leads to such a drop (the marker then follows the orders as listed).
     */
    carriedOrder() {
        const it = this.beak;
        if (!it?.isMission)
            return undefined;
        for (const o of this.objectives) {
            if (o.state !== 'active' || o.optional || !o.target)
                continue;
            const t = typeof o.target === 'function' ? o.target() : o.target;
            if (t && this.drops.some((d) => this.accepts(d, it) && dist(d.pos, t) < d.radius + 1))
                return o;
        }
        return undefined;
    }
    /** The order to act on now (the HUD's highlighted order): what is in the bill first, then the orders as listed. */
    currentOrder() {
        return this.carriedOrder() ?? this.objectives.find((o) => o.state === 'active' && !o.optional);
    }
    /**
     * Where the HUD's marker stands: where the thing in the bill goes, if it is the operation's; otherwise the first
     * active, non-optional objective with a target.
     */
    currentTarget() {
        const carried = this.carriedOrder()?.target;
        const to = typeof carried === 'function' ? carried() : carried;
        if (to)
            return to;
        for (const o of this.objectives) {
            if (o.state !== 'active' || o.optional || !o.target)
                continue;
            const t = typeof o.target === 'function' ? o.target() : o.target;
            if (t)
                return t;
        }
        return undefined;
    }
    /**
     * A line on the radio. `priority` (story/types.ts): an urgent line interrupts, a normal one waits its turn, flavour
     * is dropped when the radio is busy and its moment has passed. Without one the controller judges by the moment.
     */
    say(speaker, text, dur = 5, priority) {
        this.events.push({ type: 'radio', speaker, text, dur, priority });
    }
    sayOnce(key, speaker, text, dur = 5, priority) {
        if (this.said.has(key))
            return;
        this.said.add(key);
        this.say(speaker, text, dur, priority);
    }
    /** The `n`th line of a story beat (story/), as written: its speaker's radio label and its priority; `%holes%` from `vars`. */
    sayLine(id, n = 0, vars) {
        const l = beat(id).lines[n];
        if (!l)
            throw new Error(`story: beat '${id}' has no line ${n}`);
        this.say(tagOf(l.speaker), vars ? fill(l.text, vars) : l.text, 5, l.priority);
    }
    sayLineOnce(key, id, n = 0, vars) {
        if (this.said.has(key))
            return;
        this.said.add(key);
        this.sayLine(id, n, vars);
    }
    hasSaid(key) {
        return this.said.has(key);
    }
    toast(text, tone = 'info') {
        this.events.push({ type: 'toast', text, tone });
    }
    banner(text, tone, dur = 2) {
        this.events.push({ type: 'banner', text, tone, dur });
    }
    sfx(name, at, gain, rate) {
        this.events.push({ type: 'sfx', name, at, gain, rate });
    }
    sound(name, at, gain) {
        this.sfx(name, at, gain);
    }
    music(name) {
        this.events.push({ type: 'music', name });
    }
    /** Run `fn` after `t` seconds of mission time (while running). */
    after(t, fn) {
        this.timers.push({ t, fn });
    }
    // ------------------------------------------------------------------ main loop
    start() {
        this.running = true;
        this.gull.controlsEnabled = true;
        this.events.push({ type: 'loop', name: 'water', on: true, gain: -17 });
        this.onStart();
    }
    /** One fixed step. `poop` is the poop button held. */
    step(dt, c, poop = false) {
        this.updateFloating();
        // handoff: flight. The air's gusts move on with the mission's clock (world.wind, flight/wind.ts).
        this.world.tick(dt);
        // handoff: m5. What moves and can be stood on moves first, carrying what rests on it; then the gull, which rides.
        this.movePlatforms(dt);
        this.carryOnPlatforms();
        this.gull.step(dt, c, this.world, this);
        this.flock.update(dt);
        if (!this.running) {
            this.stepItems(dt);
            return;
        }
        this.elapsed += dt;
        if (poop)
            this.gull.poop(this);
        // A long call, if the flight model reports one of its own (G also gives one: see signal).
        const called = this.gull.events;
        if (called.longCall || called.call)
            this.longCall();
        this.setDownTimer = Math.max(this.setDownTimer - dt, 0);
        if (this.grabBuffer > 0) {
            this.grabBuffer -= dt;
            if (!this.beak) {
                const it = this.findGrabbable();
                if (it) {
                    this.grab(it);
                    this.grabBuffer = 0;
                }
            }
        }
        if (this.eatingItem && this.gull.eatingTimer <= 0)
            this.finishEating();
        for (const g of this.guards)
            g.update(dt);
        this.stepItems(dt);
        this.stepPoops(dt);
        this.stepThrown(dt);
        this.updateTagging(dt);
        this.updateTension(dt);
        this.updateStealth(dt);
        for (let i = this.timers.length - 1; i >= 0; i--) {
            const tm = this.timers[i];
            tm.t -= dt;
            if (tm.t <= 0) {
                this.timers.splice(i, 1);
                if (this.running)
                    tm.fn();
            }
        }
        for (const n of this.npcs) {
            if (n.speech) {
                n.speech.t -= dt;
                if (n.speech.t <= 0)
                    n.speech = undefined;
            }
        }
        this.director?.tick?.(dt);
        this.tick(dt);
        // Observers (narrator.ts): they read the step and may say something; they change nothing that is played.
        for (const w of this.watchers)
            w.step(dt);
        if (this.finishTimer > 0) {
            this.finishTimer -= dt;
            if (this.finishTimer <= 0)
                this.finish();
        }
    }
    /**
     * handoff: m5. Move whatever moves and can be stood on (world.movePlatform: a ferry), once a step, before the gull.
     * Called whether or not the operation is running. The base mission has nothing that moves.
     */
    movePlatforms(_dt) { }
    /**
     * handoff: m5. Carry what rests on a platform that moved in this step: perches, drop points, and items lying,
     * placed or delivered on it (and their homes). People are the mission's to carry (Guard.carry); the gull rides.
     */
    carryOnPlatforms() {
        const W = this.world;
        if (!W.platforms.length)
            return;
        // handoff: m6. A platform that turned carries what rests on it round as well (World.carried).
        const moved = W.platforms.filter((p) => W.platformMoved(p));
        if (!moved.length)
            return;
        const shift = (pos, slack) => {
            const pl = W.platformAt(pos.e, pos.n, pos.h, slack);
            if (!pl || !moved.includes(pl))
                return;
            const to = W.carried(pl, pos);
            pos.e = to.e;
            pos.n = to.n;
            pos.h = to.h;
        };
        for (const p of this.perches)
            shift(p.pos, 0.12);
        for (const d of this.drops)
            shift(d.pos, 0.45);
        for (const it of this.items) {
            const resting = it.state === ItemState.Placed || it.state === ItemState.Delivered || (it.state === ItemState.Loose && !it.onWater && !it.vel.e && !it.vel.n && !it.vel.h);
            if (resting)
                shift(it.pos, 0.5);
            if (it.home.pos !== it.pos)
                shift(it.home.pos, 0.5);
        }
    }
    /**
     * handoff: m5. How far anybody can make out a gull along a line from `a` to `b` (m): the guards' sight and the
     * player's scouting both stop there. Unlimited in clear air; a mission with mist (File 5) says less.
     */
    sightLimit(_a, _b) {
        return Infinity;
    }
    /** handoff: m5. The visibility the scene should draw now (m), when the mission has weather of its own (mist). */
    visibility() {
        return undefined;
    }
    /**
     * handoff: m6. How fast the sky's clock runs against the operation's (1: together). A file that goes from dusk into
     * dark can let the light go a little faster than the play.
     */
    skyRate = 1;
    /**
     * How fast the sun's own clock runs against the operation's, where that is not the sky's rate (which also keeps the
     * river's traffic and the lights). File 6's sun keeps the fiction's clock, so it sets during the file.
     */
    sunRate;
    /** handoff: m6. How dark it is for lamps and lit windows, 0 (day) to 1 (night); undefined leaves them unlit. */
    darkness() {
        return undefined;
    }
    /**
     * handoff: m5. Scenery vessels the mission draws itself (by service name): the scene leaves its own out.
     * handoff: (solids) And the world leaves out their solids (World.hideScenery: a vessel lying still is its own group).
     */
    get hiddenVessels() {
        return this.hidden;
    }
    set hiddenVessels(v) {
        this.hidden = v;
        this.world.hideScenery(v);
    }
    hidden = [];
    /** Floating props and their solids and perches follow the tide. */
    updateFloating() {
        const wl = this.world.waterLevel;
        for (const p of this.props) {
            if (p.float === undefined)
                continue;
            const h = wl + p.float;
            const dh = h - p.pos.h;
            if (Math.abs(dh) < 1e-4)
                continue;
            p.pos.h = h;
            for (const s of p.solids ?? []) {
                s.solid.h0 = h + s.dh0;
                s.solid.h1 = h + s.dh1;
            }
            for (const per of this.perches)
                if (per.id.startsWith(`${p.id}:`))
                    per.pos.h += dh;
            for (const d of this.drops)
                if (d.id.startsWith(`${p.id}:`))
                    d.pos.h += dh;
            for (const it of this.items)
                if (it.state === ItemState.Placed && it.id.startsWith(`${p.id}:`))
                    it.pos.h += dh;
        }
    }
    /** Where the gull holds a thing: just ahead of and below its eye. */
    beakPosition() {
        const g = this.gull;
        const f = g.flatDir();
        return { pos: v3(g.pos.e + f.e * 0.28, g.pos.n + f.n * 0.28, g.pos.h - (g.isAirborne() ? 0.12 : 0.02)), yaw: g.yaw };
    }
    stepItems(dt) {
        for (const it of this.items) {
            if (it.state === ItemState.Held)
                it.step(dt, this.world, this.beakPosition());
            else if (it.state === ItemState.CarriedByGuard) {
                const g = this.guards.find((x) => x.carrying === it);
                it.step(dt, this.world, g ? { pos: g.handPosition(), yaw: g.bodyYaw } : undefined);
            }
            else
                it.step(dt, this.world);
        }
    }
    updateTension(dt) {
        let t = 0;
        for (const g of this.guards) {
            if (g.civilian)
                continue;
            if (g.state === GuardState.Alert)
                t = 2;
            else if ((g.state === GuardState.Search || g.state === GuardState.Suspicious || g.state === GuardState.Investigate) && t < 1)
                t = 1;
        }
        if (t === 2)
            this.tensionHold = 6;
        else {
            this.tensionHold = Math.max(this.tensionHold - dt, 0);
            if (this.tensionHold > 0)
                t = 2;
        }
        if (t !== this.tension) {
            this.tension = t;
            this.music(t === 2 ? 'chase' : 'mission');
        }
    }
    updateTagging(dt) {
        const g = this.gull;
        if (!g.scouting) {
            this.tagProgress.clear();
            return;
        }
        const eye = g.eye();
        const fwd = g.lookDir();
        for (const gd of this.guards) {
            if (gd.tagged)
                continue;
            const head = gd.headPosition();
            const to = v3(head.e - eye.e, head.n - eye.n, head.h - eye.h);
            const d = Math.hypot(to.e, to.n, to.h);
            const ang = (Math.acos(Math.max(-1, Math.min(1, (to.e * fwd.e + to.n * fwd.n + to.h * fwd.h) / Math.max(d, 1e-6)))) * 180) / Math.PI;
            // handoff: m5. In mist the gull makes out a man no further than anyone else could.
            if (d > Math.min(170, this.sightLimit(eye, head)) || ang > 6 + 40 / Math.max(d, 1)) {
                this.tagProgress.delete(gd);
                continue;
            }
            if (!this.lineOfSight(eye, head))
                continue;
            const p = (this.tagProgress.get(gd) ?? 0) + dt / 0.45;
            this.tagProgress.set(gd, p);
            if (p >= 1) {
                gd.tagged = true;
                this.stats.tagged++;
                this.sfx('tag', undefined, -2);
                this.toast(`TAGGED: ${gd.name}`, 'info');
                this.onTagged(gd);
            }
        }
    }
    tagProgressOf(g) {
        return this.tagProgress.get(g) ?? 0;
    }
    // ------------------------------------------------------------------ beak slot
    /** The item a press of E would take: in range, preferring what is in front, never the thing just set down. */
    findGrabbable() {
        const g = this.gull;
        const range = g.isAirborne() ? GRAB_RANGE_AIR : GRAB_RANGE_GROUND;
        let best;
        let bs = Infinity;
        const p = g.pos;
        const f = g.flatDir();
        for (const it of this.items) {
            if (!it.isGrabbable())
                continue;
            if (it === this.lastSetDown && this.setDownTimer > 0)
                continue;
            const d = dist(it.pos, p);
            if (d > range)
                continue;
            const fl = Math.hypot(it.pos.e - p.e, it.pos.n - p.n);
            const facing = fl > 0.05 ? ((it.pos.e - p.e) * f.e + (it.pos.n - p.n) * f.n) / fl : 1;
            const score = d - facing * 0.6;
            if (score < bs) {
                bs = score;
                best = it;
            }
        }
        return best;
    }
    nearestItem(maxDist) {
        let best;
        let bd = maxDist;
        for (const it of this.items) {
            if (!it.isGrabbable())
                continue;
            const d = dist(this.gull.pos, it.pos);
            if (d < bd) {
                bd = d;
                best = it;
            }
        }
        return best;
    }
    accepts(d, it) {
        return d.accepts.includes(it.kind) || (it.isFood && d.accepts.includes('food'));
    }
    /** A drop point that would take the item from here: hovering above it counts (the gull lets go). */
    dropInRange(it, slack = 1) {
        const gp = this.gull.pos;
        for (const d of this.drops) {
            if (!this.accepts(d, it))
                continue;
            const horiz = dist2d(gp, d.pos);
            const dy = gp.h - d.pos.h;
            if (horiz < d.radius * slack && dy > -1.5 && dy < (d.radius + 2.5) * slack)
                return d;
        }
        return undefined;
    }
    /** E: snatch, set down, deliver. */
    interact() {
        if (!this.running || this.eatingItem)
            return;
        const it = this.beak;
        if (it) {
            const dp = this.dropInRange(it);
            if (dp) {
                this.deliver(it, dp);
                return;
            }
            const near = this.dropInRange(it, 2.2);
            if (near && it.isMission) {
                this.toast(`Closer — right over ${near.label}`, 'warn');
                return;
            }
            this.putDown(it);
            return;
        }
        const g = this.findGrabbable();
        if (g)
            this.grab(g);
        else
            this.grabBuffer = 0.45;
    }
    grab(it) {
        if (this.beak)
            return;
        if (it.covered) {
            // Something has been put on it: the first pull only knocks that off, and it does not fall quietly.
            it.covered = false;
            this.sfx('bonk', it.pos, -2, 1.5);
            this.toast(`Knocked the weight off the ${it.name.toLowerCase()}. Again, to take it.`, 'warn');
            this.emitNoise(it.pos, 14, 'clatter');
            this.onItemUncovered(it);
            return;
        }
        if (it.watched)
            this.thievingTimer = 6;
        const wasLoose = it.state === ItemState.Loose;
        it.hold();
        this.beak = it;
        this.sfx('grab', undefined, -2);
        if (it.isFood)
            this.toast(`Snatched: ${it.name}`, 'food');
        else
            this.toast(`${wasLoose ? 'Recovered' : 'Got it'}: ${it.name}`, 'good');
        this.onItemGrabbed(it);
    }
    putDown(it) {
        this.beak = undefined;
        it.drop(scale(this.gull.vel, 0.5));
        this.lastSetDown = it;
        this.setDownTimer = 1.5;
        if (it.isMission)
            this.stats.itemsSetDown++;
        this.sfx('grab', undefined, -6, 0.8);
        this.toast(`Set down: ${it.name}`, 'info');
    }
    deliver(it, d) {
        this.beak = undefined;
        it.deliverTo(v3(d.pos.e + (d.deposited.length % 3) * 0.08 - 0.08, d.pos.n, d.pos.h + 0.1 + d.deposited.length * 0.03));
        d.deposited.push(it);
        if (it.isFood) {
            this.sfx('gulp', undefined, -4, 1.3);
            this.awardFood(it, 'stashed');
        }
        else {
            this.sfx('deliver', undefined, -1);
            if (this.guardTension() >= 2)
                this.stats.cleanEscape = false;
            this.onItemDelivered(it, d);
        }
    }
    /** F: eat what is in the beak. */
    eat() {
        if (!this.running || this.eatingItem)
            return;
        const it = this.beak;
        if (!it) {
            this.toast('Nothing in your beak.', 'info');
            return;
        }
        if (it.isMission) {
            this.sayLineOnce(`eat_paper_${it.kind}`, 'common.eat_paper', 0, { item: it.name.toLowerCase() });
            return;
        }
        // A thing that is neither papers nor food (a sardine-tin lid): carried, not eaten.
        if (!it.isFood) {
            this.toast(`The ${it.name.toLowerCase()} is not food.`, 'info');
            return;
        }
        this.eatingItem = it;
        this.gull.eatingTimer = 0.9;
        this.sfx('gulp', undefined, -2);
    }
    get eating() {
        return !!this.eatingItem;
    }
    finishEating() {
        const it = this.eatingItem;
        this.eatingItem = undefined;
        if (this.beak === it)
            this.beak = undefined;
        it.consume();
        this.gull.refillPayload();
        this.awardFood(it, 'eaten');
    }
    awardFood(it, how) {
        const pantry = how === 'stashed' ? Math.round(it.food * 0.5) : 0;
        this.stats.food.push({ kind: it.kind, name: it.name, points: it.food, bonus: it.bonus, bonusName: it.bonusName, how, pantry });
        this.toast(`+${it.food} FOOD — ${it.name} ${how}`, 'food');
        if (it.bonus > 0)
            this.toast(`+${it.bonus} ${it.bonusName.toUpperCase()}!`, 'food');
        if (pantry > 0)
            this.toast(`+${pantry} RESISTANCE PANTRY`, 'food');
        this.onFoodSecured(it, how);
    }
    foodTotal() {
        return this.stats.food.reduce((a, f) => a + f.points + f.bonus + f.pantry, 0);
    }
    /** Knocked by a guard or a thrown cap: tumble and drop what you carry. */
    knockGull(_from, dir, strength) {
        this.gull.knock(dir, strength);
        this.stats.knocked++;
        const it = this.beak;
        if (it) {
            this.beak = undefined;
            if (this.eatingItem === it)
                this.eatingItem = undefined;
            const l = Math.hypot(dir.e, dir.n, dir.h) || 1;
            it.drop(v3((dir.e / l) * 2, (dir.n / l) * 2, (dir.h / l) * 2 + 2));
            this.toast(`Dropped: ${it.name}`, 'bad');
            if (it.isMission)
                this.sayLine('common.dropped');
        }
    }
    spawnThrown(_g, from) {
        const g = this.gull;
        const spd = 15;
        const t = dist(from, g.pos) / spd;
        const aim = add(g.pos, scale(g.vel, t * 0.6));
        const tt = Math.max(t, 0.1);
        const vel = v3((aim.e - from.e) / tt, (aim.n - from.n) / tt, (aim.h - from.h) / tt + 0.5 * 9.8 * t);
        this.thrown.push({ pos: { ...from }, vel, life: 3, spin: 0, landed: false });
    }
    stepThrown(dt) {
        for (let i = this.thrown.length - 1; i >= 0; i--) {
            const t = this.thrown[i];
            t.life -= dt;
            if (t.life <= 0) {
                this.thrown.splice(i, 1);
                continue;
            }
            if (t.landed)
                continue;
            const from = t.pos;
            t.vel.h -= 9.8 * dt;
            const to = add(from, scale(t.vel, dt));
            t.spin += 14 * dt;
            const cp = closestOnSegment(this.gull.pos, from, to);
            if (dist(cp, this.gull.pos) < 0.75 && this.gull.mode !== Mode.Tumble) {
                this.thrown.splice(i, 1);
                this.sfx('bonk', this.gull.pos, 2, 0.8);
                this.knockGull(from, t.vel, 5);
                this.sayLineOnce('cap_hit', 'common.cap_hit');
                continue;
            }
            const hit = this.world.raycast(from, to);
            if (hit) {
                t.pos = hit.point;
                t.landed = true;
                t.life = Math.min(t.life, 4);
                continue;
            }
            t.pos = to;
        }
    }
    // ------------------------------------------------------------------ poop
    spawnPoop(pos, vel, fromFlock = false) {
        this.poops.push({ pos: { ...pos }, vel: { ...vel }, releaseH: pos.h, fromFlock, life: 6 });
        if (!fromFlock)
            this.stats.drops++;
    }
    stepPoops(dt) {
        for (let i = this.poops.length - 1; i >= 0; i--) {
            const p = this.poops[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.poops.splice(i, 1);
                continue;
            }
            const from = p.pos;
            // handoff: flight. Drops fall through the wind exactly as the gull predicts them (flight/drop.ts).
            const { p: to, v: nv } = dropStep(this.world, from, p.vel, dt);
            p.vel = nv;
            const target = this.poopTargetOnSegment(from, to);
            if (target) {
                this.poops.splice(i, 1);
                this.onPoopHit(p, target, to);
                continue;
            }
            const hit = this.world.raycast(from, to);
            if (hit) {
                this.poops.splice(i, 1);
                this.onPoopSplat(p, hit.point, hit.normal, hit.water);
                continue;
            }
            p.pos = to;
        }
    }
    poopTargetOnSegment(from, to) {
        return this.poopTargetAt(from, to, 0)?.target;
    }
    /**
     * The first target a drop moving from `from` to `to` would hit `lead` seconds from now: a moving target is tested
     * where it will be by then.
     */
    poopTargetAt(from, to, lead) {
        for (const t of this.targets) {
            if (t.active && !t.active())
                continue;
            let c = t.pos();
            if (lead > 0 && t.vel)
                c = add(c, scale(t.vel(), lead));
            if (dist(closestOnSegment(c, from, to), c) <= t.radius)
                return { target: t, pos: c };
        }
        return undefined;
    }
    /** Where a drop released now would land, and whether that is on a target: the HUD's marker. */
    dropPrediction() {
        return this.gull.predictDrop(this.world, (a, b, t) => this.poopTargetAt(a, b, t)?.pos);
    }
    /** What a hit on this target is counted against: repeats on one target are worth less each time. */
    targetKey(t) {
        if (t.kind === 'guard' && t.guard)
            return t.guard.id;
        if (t.kind === 'tea')
            return `tea:${t.guard?.id ?? ''}`;
        return t.owner?.id ?? t.kind;
    }
    onPoopHit(p, t, at) {
        if (p.fromFlock)
            this.stats.flockHits++;
        else {
            this.stats.hits++;
            this.stats.targetHits[t.kind] = (this.stats.targetHits[t.kind] ?? 0) + 1;
            const key = this.targetKey(t);
            const n = (this.stats.hitsByTarget[key] = (this.stats.hitsByTarget[key] ?? 0) + 1);
            const fall = p.releaseH - at.h;
            this.stats.longestFall = Math.max(this.stats.longestFall, fall);
            if (fall > 15) {
                this.stats.longDrops++;
                if (n === 1)
                    this.stats.longFirstHits++;
                this.toast(`LONG DROP (${Math.floor(fall)} m)`, 'good');
            }
        }
        this.sfx('splat', at, 2, 0.9 + this.rng.next() * 0.2);
        this.events.push({ type: 'splat', at, normal: v3(0, 0, 1), size: 0.55, guard: t.guard?.id });
        if (t.kind === 'guard' && t.guard) {
            if (!p.fromFlock) {
                this.stats.guardHits++;
                this.stats.watcherHits++;
                this.toast(`DIRECT HIT — ${t.guard.name.toUpperCase()}`, 'good');
            }
            t.guard.onPooped('uniform', !p.fromFlock);
        }
        else if (t.kind === 'tea') {
            if (!p.fromFlock) {
                this.stats.teaHits++;
                this.stats.watcherHits++;
                this.toast('TEA COMPROMISED', 'good');
            }
            this.sfx('tea', at, 0);
            if (t.guard)
                t.guard.onPooped('tea', !p.fromFlock);
        }
        this.onTargetHit(t, p);
    }
    onPoopSplat(p, at, normal, water) {
        this.sfx(water ? 'plop' : 'splat', at, -4, 0.9 + this.rng.next() * 0.3);
        if (!water)
            this.events.push({ type: 'splat', at, normal, size: 0.4 });
        for (const g of this.guards) {
            if (dist(g.pos, at) < 3.2) {
                if (!p.fromFlock)
                    this.stats.nearMisses++;
                g.onNearMiss(at);
            }
        }
        this.onSplat(at);
    }
    // ------------------------------------------------------------------ perception rules shared by all guards
    lineOfSight(a, b) {
        return this.world.lineOfSight(a, b);
    }
    /**
     * How interesting the gull is to a guard right now (0 = just a gull): its conspicuousness as he would judge it, on
     * the guards' scale (papers 1.4). Below BENEATH_NOTICE he does not give it a thought.
     */
    noteworthiness(g, d) {
        if (g.civilian)
            return this.civilianInterest(g, d);
        const c = this.conspicuousnessFor(g, d).value;
        return c < BENEATH_NOTICE ? 0 : c * NOTE_PER_CONSPICUOUS;
    }
    /** A civilian minds her own goods and nothing else: a gull at them, or away with them, or under her feet. */
    civilianInterest(g, d) {
        const hers = g.guardedItem;
        if (hers && this.beak === hers)
            return 1.2;
        if (hers && hers.state === ItemState.Placed && dist(this.gull.pos, hers.pos) < 2.2)
            return 0.75;
        return d < 2.2 ? 0.42 : 0;
    }
    /** How conspicuous the gull is to this guard, `d` metres off: the general facts, and how he is placed. */
    conspicuousnessFor(g, d) {
        return conspicuousness(this.gullFacts(g, d));
    }
    /** What the gull is doing, as plain facts for conspicuous.ts; with a guard, as he would judge it. */
    gullFacts(guard, d = Infinity) {
        const gull = this.gull;
        const gp = gull.pos;
        const it = this.beak;
        const airborne = gull.isAirborne();
        let inCordon = false;
        let hovering = false;
        let zoneLabel = 'the table';
        for (const z of this.restricted) {
            const flat = dist2d(gp, z);
            const top = z.h + z.height;
            if (flat < z.radius && gp.h < top) {
                inCordon = true;
                zoneLabel = z.label ?? zoneLabel;
            }
            else if (!inCordon && gull.mode === Mode.Air && gull.speed() < HOVER_SPEED && flat < z.radius + 2 && gp.h >= top && gp.h < top + HOVER_ABOVE) {
                hovering = true;
                zoneLabel = z.label ?? zoneLabel;
            }
        }
        let thieving = this.thievingTimer > 0;
        if (!thieving)
            for (const f of this.items)
                if (f.watched && f.state === ItemState.Placed && dist(gp, f.pos) < 2.2)
                    thieving = true;
        let staring = false;
        if (guard && gull.scouting && d < STARE_DIST) {
            const head = guard.headPosition();
            const eye = gull.eye();
            const look = gull.lookDir();
            const l = Math.max(dist(head, eye), 1e-6);
            staring = ((head.e - eye.e) * look.e + (head.n - eye.n) * look.n + (head.h - eye.h) * look.h) / l > Math.cos((10 * Math.PI) / 180);
        }
        return {
            papers: !!it?.isMission,
            inCordon,
            hovering,
            zoneLabel,
            airborne,
            settled: !airborne && gull.speed() < 0.6,
            speed: gull.speed(),
            loiter: this.loiter,
            thieving,
            food: !!it?.isFood,
            calling: this.callHeat,
            company: this.company,
            guardDist: guard ? d : undefined,
            staring,
            guardLabel: guard?.label,
        };
    }
    /** The garrison (not the baker): the people the alert ladder and the stealth score are about, on duty or off. */
    soldiers() {
        return this.guards.filter((g) => !g.civilian);
    }
    guardTension() {
        return this.guards.some((g) => !g.civilian && (g.state === GuardState.Alert || g.state === GuardState.Search)) ? 2 : 0;
    }
    /** Is the gull near something a soldier is there to guard: a cordon, or the man himself? */
    nearGuarded() {
        const gp = this.gull.pos;
        for (const z of this.restricted)
            if (Math.hypot(gp.e - z.e, gp.n - z.n, gp.h - (z.h + 1)) < LOITER_NEAR_ZONE)
                return true;
        for (const g of this.guards)
            if (!g.civilian && !g.offDuty && dist(gp, g.pos) < LOITER_NEAR_GUARD)
                return true;
        return false;
    }
    /** Each step: the gull's cover and conspicuousness, who is noticing, sounds, and the alert ladder. */
    updateStealth(dt) {
        const gull = this.gull;
        const airborne = gull.isAirborne();
        this.company = this.flock.companyOf(gull.pos, airborne);
        const settled = !airborne && gull.speed() < 0.6;
        if (settled && this.company === 0 && this.nearGuarded())
            this.loiter += dt;
        else
            this.loiter = Math.max(this.loiter - 4 * dt, 0);
        this.callHeat = Math.max(this.callHeat - dt / 4, 0);
        this.callCooldown = Math.max(this.callCooldown - dt, 0);
        this.thievingTimer = Math.max(this.thievingTimer - dt, 0);
        this.noiseRadius = FLAP_HEARING * gullNoise(gull);
        for (let i = this.noises.length - 1; i >= 0; i--) {
            const n = this.noises[i];
            n.age += dt;
            if (n.age > 1.6)
                this.noises.splice(i, 1);
        }
        // For the HUD: as the soldier who would think worst of it sees it, or as nobody does.
        let worst = conspicuousness(this.gullFacts());
        const view = gull.yaw;
        const noticers = [];
        let stirred = false;
        for (const g of this.guards) {
            const d = dist(g.headPosition(), gull.eye());
            if (!g.civilian && !g.offDuty && d < 40) {
                const c = this.conspicuousnessFor(g, d);
                if (c.value > worst.value)
                    worst = c;
            }
            const st = g.state;
            const roused = st === GuardState.Suspicious || st === GuardState.Investigate || st === GuardState.Alert || st === GuardState.Search;
            if (!g.civilian && (roused || g.noticing))
                stirred = true;
            if (d > 120)
                continue;
            const bearing = Math.atan2(g.pos.e - gull.pos.e, g.pos.n - gull.pos.n);
            const rel = Math.atan2(Math.sin(bearing - view), Math.cos(bearing - view));
            const strength = roused || g.noticing ? Math.max(g.suspicion / 100, g.noticing ? 0.08 : 0) : 0;
            noticers.push({ id: g.id, name: g.name, bearing, relBearing: rel, distance: d, strength: Math.min(strength, 1), sees: g.seesGull, noticing: g.noticing, state: g.stateName, civilian: g.civilian });
        }
        this.noticers = noticers;
        this.conspicuousness = worst.value;
        this.conspicuousReason = worst.reason;
        const prev = this.alert.level;
        const now = this.alert.update(dt, stirred);
        if (now !== prev)
            this.alertChanged(prev, now);
    }
    /** A word for the conspicuousness now: 'just a gull', 'odd', 'conspicuous' or 'very conspicuous'. */
    get conspicuousLevel() {
        return conspicuousLevel(this.conspicuousness);
    }
    /** The guards who are taking an interest now, strongest first. */
    noticing() {
        return this.noticers.filter((n) => n.strength > 0).sort((a, b) => b.strength - a.strength);
    }
    // ------------------------------------------------------------------ the alert ladder, and sounds
    /** An incident for the alert ladder. */
    raiseAlert(kind, add) {
        const prev = this.alert.level;
        const now = this.alert.raise(kind, add, this.elapsed);
        if (now !== prev)
            this.alertChanged(prev, now);
        if (this.alert.toppedOut && !this.topHandled) {
            this.topHandled = true;
            this.onAlertTop();
        }
    }
    alertChanged(prev, now) {
        this.stats.alertPeak = this.alert.peak;
        for (const g of this.guards)
            if (!g.civilian)
                g.vigilance = now;
        if (now > prev) {
            this.banner(`ALERT: ${ALERT_LEVEL_NAMES[now].toUpperCase()}`, now >= 2 ? 'bad' : 'warn', 2.2);
            // handoff: (sound) each rung's own cue, up and down, is played by the soundscape (soundscape.ts SoundWatch).
            // The last rung before the top: Mother warns, once a climb (alert.ts: one incident, one rung).
            // Its other lines (what the level does about it) are said the first time only.
            const id = this.alarmedBeat;
            if (now === AlertLevel.Alarmed && !this.alert.toppedOut && id && hasBeat(id)) {
                this.sayLine(id);
                for (let i = 1; i < beat(id).lines.length; i++)
                    this.sayLineOnce(`${id}:${i}`, id, i);
            }
        }
        else
            this.toast(`Alert: ${ALERT_LEVEL_NAMES[now]}`, 'info');
        this.onAlertLevel(now, prev);
    }
    /**
     * The story beat with Mother's warning, said when the ladder reaches "alarmed", the last rung before the top
     * (alert.ts: one incident, one rung). Each file sets its own in `setup` (`'m1.alarmed'`).
     */
    alarmedBeat;
    /**
     * The review reminds an operative who ate nothing that lunch is not optional. Not at supper or breakfast, and not in
     * File 6, where eating nothing is an objective: those files turn it off in `setup`.
     */
    lunchExpected = true;
    /**
     * Someone made a sound at `at` that carries `radius` metres: every guard in earshot (but not `source`) hears it
     * (Guard.hearNoise). Returns how many it reached.
     */
    emitNoise(at, radius, kind, source) {
        this.noises.push({ at: { ...at }, radius, kind, age: 0 });
        let heard = 0;
        for (const g of this.guards) {
            if (g === source || dist(g.pos, at) > radius)
                continue;
            if (g.hearNoise(at, kind))
                heard++;
        }
        return heard;
    }
    /**
     * The gull's long call: head back, the whole harbour hears it. Gulls nearby answer, and the flighty ones go up;
     * soldiers in earshot look up at the caller, and their round waits while they do. It turns heads, and it costs: for
     * a few seconds the caller is the most noticeable gull in Dartmouth.
     */
    longCall() {
        if (!this.running || this.callCooldown > 0)
            return;
        this.callCooldown = 1.2;
        this.stats.calls++;
        this.callHeat = 1;
        this.sfx('squawk', undefined, -2, 0.95 + ((this.stats.calls * 7) % 15) / 100);
        this.flock.answerCall(this.gull.pos, 40);
        if (this.emitNoise(this.gull.pos, 25, 'call') > 0)
            this.raiseAlert('call', HEAT.call);
    }
    // ------------------------------------------------------------------ guard callbacks
    onGuardAlert(g) {
        if (g.civilian) {
            // She has no whistle; she has lungs. The nearest soldier comes to see what the matter is.
            this.stats.shouts++;
            this.sfx('huh', g.headPosition(), 4, 0.7);
            this.raiseAlert('shout', HEAT.shout);
            this.emitNoise(g.headPosition(), 32, 'shout', g);
            return;
        }
        this.stats.spotted++;
        // One incident, one rung (alert.ts): a second man sure of it in the same few seconds is counted, and whistles,
        // but the player has already been told.
        if (!this.alert.hasHad('spotted', this.elapsed)) {
            this.banner('SPOTTED', 'bad', 2);
            this.sfx('alert', undefined, -4);
        }
        if (this.beak?.isMission) {
            this.stats.carryingSeen = true;
            this.stats.cleanEscape = false;
        }
        if (this.stats.spotted === 1)
            this.sayLine('common.spotted', 0, { who: g.name });
        this.raiseAlert('spotted', HEAT.spotted);
        // His whistle carries: the next man is on edge, and looks.
        this.emitNoise(g.headPosition(), 32, 'whistle', g);
    }
    onGuardState(g, prev, now) {
        if (g.civilian)
            return;
        if (prev === GuardState.Alert && now === GuardState.Search) {
            this.banner('LINE OF SIGHT BROKEN', 'warn', 2);
            this.sfx('lost', undefined, -4);
            this.sayLineOnce('lost_1', 'common.lost');
        }
        else if (prev === GuardState.Search && now === GuardState.Return)
            this.toast(`${g.name} gave up the search`, 'good');
        else if (now === GuardState.Suspicious && (prev === GuardState.Routine || prev === GuardState.Return || prev === GuardState.Distracted)) {
            if (!this.alert.hasHad('question', this.elapsed) && !this.alert.hasHad('spotted', this.elapsed))
                this.banner('SUSPICIOUS', 'warn', 1.2);
            this.stats.questions++;
            this.raiseAlert('question', HEAT.question);
        }
    }
    onTheftDiscovered(g) {
        const first = !this.stats.theftDiscovered;
        this.stats.theftDiscovered = true;
        for (const o of this.guards)
            if (!o.civilian && o.guardedItem === g.guardedItem)
                o.discoveredTheft = true;
        if (!first)
            return;
        this.banner('THEFT DISCOVERED', 'warn', 2.5);
        this.sayLine('common.theft', 0, { who: g.name });
        this.raiseAlert('theft', HEAT.theft);
    }
    onItemRecovered(_g) {
        this.stats.recoveredByGuard++;
        this.sayLine('common.recovered');
        this.raiseAlert('recovered', HEAT.recovered);
    }
    onGuardHit(g, n, kind) {
        if (g.civilian)
            return;
        if (kind === 'tea' && n === 1)
            this.raiseAlert('tea', HEAT.tea);
        else
            this.raiseAlert('hit', HEAT.hit[Math.min(n, HEAT.hit.length) - 1]);
        if (n === 2)
            this.sayLineOnce('hit_twice', 'common.hit_twice');
        else if (n === 3)
            this.sayLineOnce('hit_thrice', 'common.hit_thrice');
    }
    // ------------------------------------------------------------------ gull callbacks (GullHost)
    findPerch(from, look, maxDist, maxAngleDeg) {
        let best;
        let bs = Infinity;
        for (const p of this.perches) {
            const to = v3(p.pos.e - from.e, p.pos.n - from.n, p.pos.h - from.h);
            const d = Math.hypot(to.e, to.n, to.h);
            if (d > maxDist || d < 0.2)
                continue;
            const ang = (Math.acos(Math.max(-1, Math.min(1, (to.e * look.e + to.n * look.n + to.h * look.h) / d))) * 180) / Math.PI;
            if (ang > maxAngleDeg)
                continue;
            if (!this.world.lineOfSight(from, v3(p.pos.e, p.pos.n, p.pos.h + 0.35)))
                continue;
            const score = ang + d * 0.8;
            if (score < bs) {
                bs = score;
                best = p;
            }
        }
        return best;
    }
    perchAt(pos) {
        return this.perches.find((p) => dist(p.pos, pos) < 1.6);
    }
    onLanded(_water) { }
    onPerched(p) {
        this.toast(`Perched: ${p.name}`, 'info');
        this.onPerchedHook(p);
    }
    onTookOff() { }
    onTumbled(impact) {
        this.stats.tumbles++;
        const it = this.beak;
        if (impact > DROP_IMPACT && it) {
            this.beak = undefined;
            if (this.eatingItem === it)
                this.eatingItem = undefined;
            it.drop(v3(0, 0, 2));
            this.toast(`Crashed! Dropped: ${it.name}`, 'bad');
        }
        else if (this.stats.tumbles === 1)
            this.sayLine('common.tumble');
    }
    onPayloadEmpty() {
        this.toast('Payload empty — eat something to reload', 'warn');
    }
    onOutOfBounds() {
        this.sayLine('common.out_of_bounds');
    }
    /** G: signal. */
    /**
     * A press of one of the player's actions (actions.ts, kind 'press'). The input layer sends every press here, so a
     * mission can answer a new action by overriding onPress without the application knowing about it.
     */
    press(action) {
        switch (action) {
            case 'interact':
                this.interact();
                break;
            case 'eat':
                this.eat();
                break;
            case 'signal':
                this.signal();
                break;
            case 'call':
                // handoff: flight. The gull gives the call; its event next step reaches longCall (see step).
                if (this.running)
                    this.gull.call();
                break;
            default:
                if (this.running)
                    this.onPress(action);
        }
    }
    onPress(_action) { }
    /**
     * handoff: (parade) A line for the HUD's watch plate while it holds, and whether it is the moment itself (shown as
     * such): File 2's column at the stand. None by default.
     */
    cue() {
        return undefined;
    }
    /**
     * handoff: (parade2) Where the file's music is played in the scene, if it is (File 2's band): the controller makes
     * the brass louder near it. None by default: the music is everywhere, as before.
     */
    musicSource() {
        return undefined;
    }
    /**
     * handoff: (parade2) Whether the town has turned out for this file (File 2's crowd behind the rope), and whether it has
     * gone wrong in front of them. None by default.
     */
    occasion() {
        return undefined;
    }
    signal() {
        if (!this.running)
            return;
        if (!this.onSignal())
            this.longCall();
    }
    // ------------------------------------------------------------------ HUD support
    prompt() {
        if (!this.running)
            return '';
        if (this.eatingItem)
            return 'Eating…';
        const it = this.beak;
        if (it) {
            const dp = this.dropInRange(it);
            if (dp)
                return `[E] ${it.isFood ? 'Stash' : 'Deliver'}: ${dp.label}`;
            const near = this.nearestItem(PROMPT_RANGE);
            if (near?.isFood && it.isMission)
                return `Beak full — [E] set down the ${it.name.toLowerCase()} to take the ${near.name.toLowerCase()}`;
            if (it.isFood)
                return `[F] Eat ${it.name.toLowerCase()}   [E] Set down   (or stash it at the nest)`;
            return `[E] Set down ${it.name.toLowerCase()}`;
        }
        const g = this.findGrabbable();
        if (g)
            return `[E] Snatch ${g.name.toLowerCase()}`;
        const n = this.nearestItem(PROMPT_RANGE);
        if (n)
            return `${n.name} nearby — get closer and press [E]`;
        if (this.gull.isPerched() && this.gull.perch?.hint)
            return `${this.gull.perch.name} — ${this.gull.perch.hint}`;
        return '';
    }
    /** The running score: food, and hits with repeats on one target discounted. Kept for whoever wants it; not a HUD must. */
    liveScore() {
        let hits = 0;
        for (const n of Object.values(this.stats.hitsByTarget))
            hits += hitsOnTarget(n);
        return this.foodTotal() + Math.min(hits, this.ordnanceCap);
    }
    // ------------------------------------------------------------------ completion and review
    completeMission(delay = 2.5) {
        if (this.completed)
            return;
        this.completed = true;
        this.finishTimer = delay;
    }
    /**
     * The operation is lost: what Section G wanted has gone, and the review will say Compromised and offer another go.
     * Nobody is hurt; Mother is disappointed.
     */
    compromise(delay = 4) {
        if (this.completed)
            return;
        this.outcome = 'compromised';
        this.banner('COMPROMISED', 'bad', 3);
        this.sfx('lost', undefined, -2);
        this.completeMission(delay);
    }
    /** How the job was done, for the review (scoring.ts). */
    approach() {
        return approachOf({ spotted: this.stats.spotted, questions: this.stats.questions, watcherHits: this.stats.watcherHits });
    }
    finish() {
        this.running = false;
        this.finished = true;
        this.gull.controlsEnabled = false;
        this.events.push({ type: 'loop', name: 'water', on: false });
        this.events.push({ type: 'finished', results: this.computeResults() });
    }
    computeResults() {
        const lines = [...this.resultLines()];
        for (const f of this.stats.food) {
            lines.push([`Food: ${f.name} (${f.how})`, f.points]);
            if (f.bonus > 0)
                lines.push([`   ${f.bonusName}`, f.bonus]);
            if (f.pantry > 0)
                lines.push(['   Resistance pantry contribution', f.pantry]);
        }
        const { drops, hits } = this.stats;
        if (drops > 0) {
            const ord = ordnanceScore(this.stats, this.ordnanceCap);
            const sum = ord.hitPoints + ord.accuracyBonus + ord.longPoints;
            lines.push([`Accuracy: ${hits} of ${drops} drops on target (${Math.round((hits / drops) * 100)}%)`, ord.hitPoints + ord.accuracyBonus]);
            if (ord.repeats > 0)
                lines.push([`   Repeat hits on one target (${ord.repeats}): worth less each time`, 0]);
            if (ord.longPoints > 0)
                lines.push(['   Long-range drops', ord.longPoints]);
            if (ord.capped)
                lines.push(['   Over the allowance for one operation', ord.total - sum]);
        }
        const taken = Math.max(this.elapsed - this.timedFrom, 0);
        const compromised = this.outcome === 'compromised';
        const done = this.primaryDone() && !compromised;
        const sp = this.stats.spotted;
        if (compromised)
            lines.push(['Operation compromised: stealth, escape and time bonuses withheld', 0]);
        else if (!done)
            lines.push(['Stealth, escape and time bonuses: operation incomplete', 0]);
        else if (sp === 0)
            lines.push(['Stealth: never spotted', STEALTH_POINTS.unseen]);
        else if (sp === 1)
            lines.push(['Stealth: spotted once', STEALTH_POINTS.once]);
        else
            lines.push([`Stealth: spotted ${sp} times`, 0]);
        if (done && this.stats.cleanEscape)
            lines.push(['Clean escape: never seen with the goods', CLEAN_ESCAPE_POINTS]);
        else if (done)
            lines.push(['Clean escape: seen with the goods', 0]);
        const approach = done ? this.approach() : undefined;
        if (approach)
            lines.push([`Approach: ${approach.title}. ${approach.citation}`, approach.points]);
        if (this.stats.tagged > 0)
            lines.push([`Reconnaissance: ${this.stats.tagged} tagged`, 50 * this.stats.tagged]);
        if (done) {
            const tb = taken <= this.parTime ? 150 : taken <= this.parTime * 1.5 ? 75 : 0;
            lines.push([`Time ${fmtTime(taken)} (par ${fmtTime(this.parTime)})`, tb]);
        }
        const total = lines.reduce((a, l) => a + l[1], 0);
        let grade = 'D';
        let gradeTitle = 'Under Review';
        for (const [min, g, t] of this.gradeBands()) {
            if (total >= min) {
                grade = g;
                gradeTitle = t;
                break;
            }
        }
        if (compromised) {
            grade = '—';
            gradeTitle = 'Compromised';
        }
        return {
            missionId: this.id,
            title: this.title,
            lines,
            total,
            grade,
            gradeTitle,
            remarks: compromised ? [...this.baseRemarks(), ...(this.director?.compromisedRemarks?.() ?? [])] : [...this.baseRemarks(), ...this.remarks()],
            time: taken,
            stats: JSON.parse(JSON.stringify(this.stats)),
            debrief: compromised ? (this.director?.compromisedDebrief?.() ?? this.debriefText()) : this.debriefText(),
            outcome: this.outcome,
            approach,
            alertPeak: this.alert.peakName,
        };
    }
    baseRemarks() {
        const r = [];
        const s = this.stats;
        if (this.outcome === 'compromised')
            r.push(REMARK.compromised.text);
        else if (s.spotted === 0 && s.questions === 0)
            r.push(REMARK.ghost.text);
        else if (s.spotted === 0)
            r.push(REMARK.wondered.text);
        else if (s.spotted >= 3)
            r.push(fill(REMARK.seen.text, { n: s.spotted }));
        const chips = s.food.filter((f) => f.kind === 'chip').length;
        const pasties = s.food.filter((f) => f.kind === 'pasty').length;
        if (pasties > 0)
            r.push(REMARK.pasty.text);
        if (chips >= 3)
            r.push(fill(REMARK.chips.text, { n: chips }));
        else if (chips > 0)
            r.push(REMARK.lunch.text);
        if (!s.food.length && this.lunchExpected)
            r.push(REMARK.noFood.text);
        if (s.teaHits > 0)
            r.push(fill(REMARK.tea.text, { n: s.teaHits }));
        if (s.tumbles >= 3)
            r.push(REMARK.landings.text);
        if (s.knocked > 0)
            r.push(fill(REMARK.headwear.text, { n: s.knocked }));
        return r;
    }
    /** Drain the queued events. */
    takeEvents() {
        const e = this.events;
        this.events = [];
        return e;
    }
}
export function fmtTime(t) {
    return `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
}
