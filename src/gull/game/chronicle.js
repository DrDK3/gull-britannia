/**
 * The chronicle of one run: what happened, step by step, read off the mission without touching it. The narrator
 * (narrator.ts) listens to its happenings to know when Mother notices something; the review (awards.ts) reads its
 * facts to decide citations and reprimands.
 *
 * It only reads. It draws no random numbers and changes nothing a guard, the gull or the clock can feel, so a run with
 * a chronicle plays exactly as a run without one (tests/gull/narrator.test.ts checks that). DOM-free.
 */
import { GuardState } from './guard';
import { Mode } from './gull';
import { AllyState } from './parade';
export class Chronicle {
    m;
    /** What happened in the last step (cleared at the start of each). */
    happened = [];
    facts = {
        firstGrab: {},
        distractions: {},
        pastySeen: false,
        lunchOnTheWing: false,
        deliveredUndiscovered: false,
        paperBites: [],
        scrambles: 0,
        banners: {},
        said: {},
        takenInChaos: [],
        paperBeforeStrike: false,
    };
    /** Events this observer's owner queued itself (its radio lines are marked `mine`). */
    mine = new WeakSet();
    airborne;
    perchId;
    beak;
    food = 0;
    tumbles = 0;
    setDown = 0;
    hits = new Map();
    guardStates = new Map();
    distracted = new Map();
    objectives = new Map();
    allies = [];
    events;
    cursor = 0;
    /** The food in the beak was taken in the air, and the gull has not touched down since. */
    wingFood;
    pastyShouts = -1;
    pastyT = 0;
    constructor(m) {
        this.m = m;
        const g = m.gull;
        this.airborne = g.isAirborne();
        this.perchId = g.isPerched() ? g.perch?.id : undefined;
        for (const gd of m.guards)
            this.guardStates.set(gd, gd.state);
        for (const o of m.objectives)
            this.objectives.set(o.id, o.state);
        this.allies = m.allies.map((a) => a.state);
    }
    /** Read the step that has just run. */
    step() {
        const m = this.m;
        const g = m.gull;
        const out = (this.happened = []);
        const t = m.elapsed;
        const f = this.facts;
        // The gull: take-off, landing, perching, tumbling.
        const air = g.isAirborne();
        if (air && !this.airborne && g.mode === Mode.Air)
            out.push({ kind: 'takeoff' });
        if (!air && this.airborne)
            out.push({ kind: 'land', water: g.mode === Mode.Water });
        this.airborne = air;
        const perch = g.isPerched() ? g.perch?.id : undefined;
        if (perch && perch !== this.perchId)
            out.push({ kind: 'perch', id: perch });
        this.perchId = perch;
        if (m.stats.tumbles > this.tumbles)
            out.push({ kind: 'tumble', n: m.stats.tumbles });
        this.tumbles = m.stats.tumbles;
        // The beak.
        const beak = m.beak;
        if (beak && beak !== this.beak) {
            out.push({ kind: 'grab', item: beak, airborne: air });
            f.firstGrab[beak.kind] ??= t;
            if (beak.isFood && air)
                this.wingFood = beak;
            if (beak.isMission && f.firstGrab[beak.kind] === t && f.scrambles === 0)
                f.paperBeforeStrike = true;
            const chaos = m.chaosTimer;
            if (chaos !== undefined && chaos > 0)
                f.takenInChaos.push(beak.kind);
            if (beak.kind === 'pasty') {
                const keeper = m.guards.find((x) => x.guardedItem === beak);
                if (keeper && (keeper.seesGull || keeper.state === GuardState.Alert))
                    f.pastySeen = true;
                this.pastyShouts = m.stats.shouts;
                this.pastyT = t;
            }
        }
        // A shout within two seconds of taking the pasty: she saw.
        if (this.pastyShouts >= 0 && t - this.pastyT < 2 && m.stats.shouts > this.pastyShouts)
            f.pastySeen = true;
        if (!air && this.wingFood && m.beak === this.wingFood)
            this.wingFood = undefined;
        this.beak = beak;
        for (let i = this.food; i < m.stats.food.length; i++) {
            const food = m.stats.food[i];
            out.push({ kind: 'food', food });
            f.firstFood ??= t;
            if (food.how === 'eaten' && this.wingFood && this.wingFood.kind === food.kind && air)
                f.lunchOnTheWing = true;
        }
        if (m.stats.food.length > this.food)
            this.wingFood = undefined;
        this.food = m.stats.food.length;
        if (m.stats.itemsSetDown > this.setDown)
            out.push({ kind: 'setDown', n: m.stats.itemsSetDown });
        this.setDown = m.stats.itemsSetDown;
        for (const it of m.items) {
            if (!it.isMission || f.paperBites.includes(it.kind))
                continue;
            if (m.hasSaid(`eat_paper_${it.kind}`)) {
                f.paperBites.push(it.kind);
                out.push({ kind: 'paperBite', item: it.kind });
            }
        }
        // Hits, by target.
        for (const [key, n] of Object.entries(m.stats.hitsByTarget)) {
            if (n > (this.hits.get(key) ?? 0))
                out.push({ kind: 'hit', key, n });
            this.hits.set(key, n);
        }
        // The guards.
        for (const gd of m.guards) {
            const prev = this.guardStates.get(gd) ?? gd.state;
            if (gd.state !== prev)
                out.push({ kind: 'guardState', guard: gd, prev, now: gd.state });
            this.guardStates.set(gd, gd.state);
            const how = gd.state === GuardState.Distracted ? gd.distractionKind() : '';
            if (how && how !== this.distracted.get(gd)) {
                out.push({ kind: 'distracted', guard: gd, how });
                const list = (f.distractions[gd.id] ??= []);
                if (!list.includes(how))
                    list.push(how);
            }
            this.distracted.set(gd, how);
        }
        // The objectives.
        for (const o of m.objectives) {
            const prev = this.objectives.get(o.id);
            if (prev !== undefined && prev !== o.state) {
                out.push({ kind: 'objective', id: o.id, state: o.state });
                if (o.id === 'deliver' && o.state === 'done')
                    f.deliveredUndiscovered = !m.stats.theftDiscovered;
            }
            this.objectives.set(o.id, o.state);
        }
        // The Bomber Wing.
        const allies = m.allies.map((a) => a.state);
        if (allies.some((s, i) => s === AllyState.Follow && this.allies[i] !== AllyState.Follow)) {
            f.scrambles++;
            out.push({ kind: 'scramble', n: f.scrambles });
        }
        this.allies = allies;
        // What the mission said: every event queued since the last look.
        if (m.events !== this.events) {
            this.events = m.events;
            this.cursor = 0;
        }
        for (; this.cursor < m.events.length; this.cursor++) {
            const e = m.events[this.cursor];
            if (e.type === 'radio') {
                f.said[e.text] = (f.said[e.text] ?? 0) + 1;
                out.push({ kind: 'radio', speaker: e.speaker, text: e.text, priority: e.priority, mine: this.mine.has(e) });
            }
            else if (e.type === 'toast')
                out.push({ kind: 'toast', text: e.text, tone: e.tone });
            else if (e.type === 'banner') {
                f.banners[e.text] = (f.banners[e.text] ?? 0) + 1;
                if (e.text === 'FORMATION BROKEN' && f.scramblesAtFirstBreak === undefined)
                    f.scramblesAtFirstBreak = f.scrambles;
                out.push({ kind: 'banner', text: e.text, tone: e.tone });
            }
        }
    }
}
