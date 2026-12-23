/**
 * Mission 4's people and its clock: the stores, the crew below, the Marshal on the casing.
 *
 * - The clock is the stores. Twenty-four crates come along the jetty by a chain of six soldiers; Pte Borovsky, the
 *   casing watch, takes each at the end of the plank (his back to the hatch: the window), walks it to the hatch, counts
 *   it aloud and hands it down. About twenty seconds a crate, eight minutes in all. When the last is down the hatch is
 *   shut for the inspection: if the wheel is still aboard then, the operation is Compromised.
 * - Each rung the alert ladder climbs hurries the stores: two crates at the next hand-down. At the top (Lockdown) the
 *   hatches are shut at once.
 * - Below, two ratings take each crate off the ramp and stow it in the tubes (in step with Borovsky, so that when he
 *   has his back to the hatch they have theirs to it); Golubev listens at his set with his eyes shut and writes his
 *   bearings in his log, and (agent middles) does not leave his set tonight unless something is done to his log: then
 *   he takes it aft to the captain at arm's length (takeLogAft); the captain at his periscope and his chart; Kptlt
 *   Krull reads the valves' labels; the helmsman; the cook; a man at the mess table writing home.
 * - The samovar knocked over: everybody below goes aft to the galley for twenty seconds, Golubev included.
 * - The lever marked ALARM: everybody below goes up on deck, in vests, for thirty seconds.
 * - The Marshal and Col. Grushkov come along the pontoon with four crates to go; on the casing the Marshal asks
 *   Borovsky whether he is happy (always). If the crew are on deck in their vests just then, he salutes them.
 *
 * DOM-free.
 */
import { AlertLevel, type AlertLevelId } from './alert';
import { Guard, GuardState, type DistractionStep, type RoutineStep } from './guard';
import { ItemState } from './items';
import type { Mission4 } from './m4';
import { CHAIN, DECK, FLOOR, FRAME, PLANK, SPOT, STORES, JETTY } from './m4boat';
import type { Npc, Prop, StealthDirector } from './mission';
import { GENERIC_BARKS, M4_STORY, guardLines, pool, remark, secondBark, secondOf } from './story';
import { v3, type BoxSolid, type V3 } from './world';

/** Crates to go down, and about how long each takes (s). */
export const CRATES = 24;
export const CYCLE = 20;
/** How long the crew stay on deck for the alarm, and aft for the tea (s). */
export const ON_DECK = 30;
export const TEA_TIME = 20;
/** (middles) Golubev with his spoiled log: regarding it, then at the captain's elbow with it (s); his pace with it. */
export const LOG_REGARD = 2.2;
export const LOG_AT_CAPTAIN = 9;
export const LOG_PACE = 0.7;
/** The Marshal sets off with this many crates to go; his question takes this long (s). */
export const MARSHAL_AT = 4;
export const PIECE_TIME = 17;
/**
 * The Marshal's scene for a gull that is not beside it (review 6, W-13: the file ended 54 s after the wheel was home
 * with nothing said). With the wheel home before he has set off he comes on from the jetty, `shortWalk` metres short
 * of the plank; Mother relays his question at `relayAt` of the piece to a gull aboard or more than `hears` metres
 * off, and remarks on the leave at `leaveAt`, when the Colonel has said "in due course".
 */
export const MARSHAL = { shortWalk: 8, relayAt: 5.4, leaveAt: 11, hears: 55 } as const;
/**
 * (wayin) Borovsky at the plank's end, taking a crate, his back to the hatch (s); the watch at the hatch after it is
 * shorter by as much, so that his round keeps its length. It was 2.4 s at the plank and 9.2 s watching: with the walk
 * back, a back of about five seconds, in which a newcomer who went when told could not get the wheel up the ramp and
 * off the casing.
 */
export const TAKES_WAIT = 4.4;
/**
 * (walkout, D109) Matros Ilyin's letter home, at the mess table under the pipe run: he writes, reads it back to himself
 * and seals it (s). Writing or reading, he looks up at a gull carrying something along the pipe over him; sealing it,
 * his eyes are on the flap. His place in the boat's frame.
 */
export const LETTER = { writes: 24, reads: 6, seals: 10 } as const;
export const LETTER_AT = { a: 8.4, c: -0.3 } as const;
/**
 * (pushback, Y-7) A gull called on the pipes: Ilyin puts his pen down and goes aft to ask the captain whether there is a
 * bird. How long he takes to get up, how long he and the captain are about it (s), and where he stands to ask.
 */
export const ASK = { rises: 1.2, asks: 6, at: { a: -7.2, c: 0.3 } } as const;
/**
 * (sitting, D174) The second sitting: six of the crates went down before tea; Kptlt Krull reads his valves, looks along
 * the pipe run for the drip, and reads his gauge (s); Ilyin's letter is shorter; and the captain is longer at his chart,
 * where he finds what the pipe has done to it this long after he gets there.
 */
export const SECOND_CRATES = 18;
export const DRIP = { reads: 11, looks: 9, gauge: 8 } as const;
export const LETTER_SHORT = { writes: 13, reads: 5, seals: 9 } as const;
export const CHART = { periscope: 14, reads: 12, finds: 1.2 } as const;
/** (walkout) He is at his table if within this of his place (m, in plan). */
const AT_TABLE_M = 1.2;
/** Borovsky's round: takes the crate at the plank, hands it down, watches the hatch. */
const TAKES = 0;
const HANDS = 1;
const WATCHES = 2;

const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty', 'Twenty-one', 'Twenty-two', 'Twenty-three', 'Twenty-four'];

/** A point in the boat's frame as a routine step. */
const at = (p: { a: number; c: number }) => FRAME.at(p.a, p.c);
/** Facing along (da) and across (dc) the boat. */
const face = (da: number, dc: number) => FRAME.heading(da, dc);
const BOW = face(1, 0);
const AFT = face(-1, 0);
const PORT = face(0, -1);
const STBD = face(0, 1);

export class M4Watch implements StealthDirector {
  borovsky!: Guard;
  chain: Guard[] = [];
  /** Everybody below (the captain, Golubev and Krull among them). */
  crew: Guard[] = [];
  chaikin!: Guard;
  golubev!: Guard;
  krull!: Guard;
  /** (walkout) Matros Ilyin, writing home at the mess table. */
  ilyin!: Guard;
  ratings: Guard[] = [];
  /** Men up on deck (the alarm), and their places there. */
  readonly onDeck = new Set<Guard>();
  marshal!: Npc;
  grushkov!: Npc;
  /** The stores: crates still to go down, handed down so far, hurried by the ladder. */
  crates = CRATES;
  handed = 0;
  pendingSkips = 0;
  lastHandDown = 0;
  /** The hatch is shut (the last crate, or Lockdown); Lockdown. */
  hatchShut = false;
  lockdown = false;
  /** The Marshal: on his way; on the casing; his question; the vests. */
  marshalSet = false;
  marshalArrived = false;
  pieceStarted = false;
  pieceT = 0;
  vestsPlayed = false;
  /** The tea and the alarm, while they last. */
  teaLeft = 0;
  alarmLeft = 0;
  /** The stacked stores on the jetty, and the crate Borovsky is carrying. */
  stores!: Prop;
  carried!: Prop;
  private storesSolid!: BoxSolid;
  private arrived = -1;
  private marshalPath: V3[] = [];
  private grushkovPath: V3[] = [];
  private ratingRound: RoutineStep[][] = [];

  constructor(private readonly m: Mission4) {
    this.setup();
  }

  // ------------------------------------------------------------------ the cast

  private setup(): void {
    const m = this.m;
    const again = m.sitting === 2;
    if (again) this.crates = SECOND_CRATES;
    // Pte Borovsky, the casing watch: the plank's end, the hatch, the hatch again with his mug.
    const b = new Guard('borovsky', 'Pte. Borovsky', m, m.rng);
    b.label = 'the casing watch';
    b.viewRange = 10;
    b.fovDeg = 110;
    b.walkSpeed = 1.8;
    b.canThrow = false;
    // The wind is in his ears and he is counting: only a thing right at his boots is heard as such.
    b.hearing = 1.2;
    b.groundOverride = () => DECK;
    const pe = at(SPOT.plankEnd);
    const hs = at(SPOT.hatchSide);
    b.area = { eMin: Math.min(pe.e, hs.e) - 3, eMax: Math.max(pe.e, hs.e) + 3, nMin: Math.min(pe.n, hs.n) - 3, nMax: Math.max(pe.n, hs.n) + 3 };
    b.routine = [
      // (wayin) His back is turned for about seven seconds in twenty (TAKES_WAIT), and he watches the hatch for the rest.
      { ...pe, yaw: STBD, wait: TAKES_WAIT, anim: 'idle', label: 'takes a crate at the plank, his back to the hatch' },
      { ...hs, yaw: PORT, wait: 3, anim: 'point', label: 'counts it, and hands it down' },
      { ...hs, yaw: PORT, wait: 11.6 - TAKES_WAIT, anim: 'sip', label: 'watches the hatch, with his tea', tell: { before: 1.5, say: 'Next one.' } },
    ];
    b.routineText = b.routineLabels().join(' · ');
    b.lines = { ...b.lines, ...guardLines(pool('m4', 'borovsky')) };
    this.borovsky = m.addGuard(b);
    // A gull in the hatch is in his charge: the hatchway is a cordon to him (the crew judge for themselves).
    const hatch = at(SPOT.hatch);
    m.restricted.push({ e: hatch.e, n: hatch.n, h: FLOOR, radius: 1.15, height: DECK + 1.2 - FLOOR, label: 'the hatch' });

    // The stores chain: six soldiers along the jetty, turning together to take and pass.
    CHAIN.forEach((p, i) => {
      const s = new Guard(`chain${i + 1}`, i === 5 ? 'Pte. Osipov' : `Pte. ${['Lapin', 'Kulik', 'Belov', 'Titov', 'Zotov'][i]}`, m, m.rng);
      s.label = 'the stores chain';
      s.viewRange = 9;
      s.fovDeg = 90;
      s.canThrow = false;
      s.groundOverride = () => DECK;
      const q = at(p);
      s.area = { eMin: q.e - 2, eMax: q.e + 2, nMin: q.n - 2, nMax: q.n + 2 };
      s.routine = [
        { ...q, yaw: AFT, wait: 10, anim: 'idle', label: 'takes a crate from behind' },
        { ...q, yaw: BOW, wait: 10, anim: 'point', label: 'passes it on' },
      ];
      s.routineText = s.routineLabels().join(' · ');
      s.lines = { ...s.lines, ...guardLines(GENERIC_BARKS.garrison) };
      this.chain.push(m.addGuard(s));
    });

    // Below.
    const crew = (id: string, name: string, label: string, steps: RoutineStep[], lines = guardLines(GENERIC_BARKS.crew)) => {
      const g = new Guard(id, name, m, m.rng);
      g.style = 'sailor';
      g.label = label;
      g.viewRange = 7;
      g.fovDeg = 110;
      g.walkSpeed = 1.8;
      g.canThrow = false;
      // Below, what a man hears is the steel's business (Mission4.steel): only a thing brushing past him is heard as such.
      g.hearing = 1;
      g.groundOverride = () => (this.onDeck.has(g) ? DECK : FLOOR);
      const lo = FRAME.at(-20, -1.6);
      const hi = FRAME.at(24, 1.6);
      g.area = { eMin: Math.min(lo.e, hi.e), eMax: Math.max(lo.e, hi.e), nMin: Math.min(lo.n, hi.n), nMax: Math.max(lo.n, hi.n) };
      g.routine = steps;
      g.routineText = g.routineLabels().join(' · ');
      g.lines = { ...g.lines, ...lines };
      this.crew.push(m.addGuard(g));
      return g;
    };
    this.chaikin = crew('chaikin', 'Capt. Chaikin', 'the captain', [
      { ...at(SPOT.captain), yaw: BOW, wait: again ? CHART.periscope : 16, anim: 'look_around', label: 'at the periscope, his eyes to it' },
      { ...at(SPOT.chartTable), yaw: PORT, wait: again ? CHART.reads : 9, anim: 'read', label: 'at the chart table' },
    ], guardLines(pool('m4', 'chaikin')));
    this.chaikin.style = 'officer';
    // (middles) He does not leave his set tonight: Mother's set is due on the air for his third bearing, and the Marshal
    // is aboard at half past. He listens, and he writes in his log; his headphones are on for both.
    this.golubev = crew('golubev', 'Michman Golubev', 'the wireless operator', [
      { ...at(SPOT.set), yaw: PORT, wait: 34, anim: 'read', label: 'listens at his set, eyes shut' },
      { ...at(SPOT.set), yaw: PORT, wait: 6, anim: 'read', label: 'writes a bearing in his log', say: pool('m4', 'golubev').calm[1] },
    ], guardLines(pool('m4', 'golubev')));
    this.krull = crew('krull', 'Kptlt Krull', 'the German liaison', again ? [
      // (sitting) The report says the pipes drip. He looks for it from the wardroom's door, up and along the pipe run.
      { ...at(SPOT.valves), yaw: STBD, wait: DRIP.reads, anim: 'read', label: 'reads a valve’s label', tell: { before: 1.5, say: secondBark('m4', 'krull', 'tell') } },
      { ...at(SPOT.wardroomDoor), yaw: PORT, wait: DRIP.looks, anim: 'look_up', label: 'looks along the pipes for the drip' },
      { ...at(SPOT.gauge), yaw: STBD, wait: DRIP.gauge, anim: 'read', label: 'reads a gauge for the captain' },
    ] : [
      { ...at(SPOT.valves), yaw: STBD, wait: 18, anim: 'read', label: 'reads a valve’s label' },
      { ...at(SPOT.wardroomDoor), yaw: AFT, wait: 4, anim: 'point', label: 'tells the passage what it says', say: pool('m4', 'krull').calm[1] },
      { ...at(SPOT.gauge), yaw: STBD, wait: 8, anim: 'read', label: 'reads a gauge for the captain' },
    ], guardLines(pool('m4', 'krull')));
    this.krull.style = 'officer';
    // The two at the tubes: off the ramp, round it to starboard, into the tubes (and back when Borovsky hands down).
    const via = at({ a: 19.9, c: 1.2 });
    for (const [i, tube] of [SPOT.tubes, SPOT.tubes2].entries()) {
      const foot = at({ a: SPOT.rampFoot.a, c: SPOT.rampFoot.c + (i ? -0.55 : 0.45) });
      const round: RoutineStep[] = [
        { ...foot, yaw: BOW, wait: 4, anim: 'idle', label: 'takes the crate off the ramp', watch: true },
        { ...via, yaw: BOW, wait: 0.05, label: 'forward' },
        { ...at(tube), yaw: BOW, wait: 60, anim: 'scrub', label: 'stows it in the tubes, his back to the ramp' },
      ];
      this.ratingRound.push(round);
      this.ratings.push(crew(`rating${i + 1}`, i ? 'Matros Pavlov' : 'Matros Kotov', 'the forward torpedo room', round));
    }
    // (walkout, D109) His letter: the tell is said as he finishes reading it back, and sealing it he licks the flap.
    const letter = pool('m4', 'ilyin').extra!['letter']!;
    const L = again ? LETTER_SHORT : LETTER;
    this.ilyin = crew('mess', 'Matros Ilyin', 'the crew space', [
      { ...at(LETTER_AT), yaw: PORT, wait: L.writes, anim: 'read', label: 'writes home at the mess table' },
      { ...at(LETTER_AT), yaw: PORT, wait: L.reads, anim: 'stretch', label: 'reads it back to himself', tell: { before: 1.5, say: letter[0] } },
      { ...at(LETTER_AT), yaw: PORT, wait: L.seals, anim: 'sip', label: 'seals his letter, his eyes on the flap' },
    ], guardLines(pool('m4', 'ilyin')));
    crew('helm', 'Starshina Sokol', 'the control room', [
      { ...at(SPOT.helm), yaw: STBD, wait: 14, anim: 'idle', label: 'at the planes' },
      { ...at({ a: -13.2, c: 0.5 }), yaw: AFT, wait: 5, anim: 'look_around', label: 'looks aft, into the galley' },
    ]);
    crew('cook', 'Kok Zhukov', 'the galley', [
      { ...at(SPOT.stove), yaw: STBD, wait: 13, anim: 'scrub', label: 'at the stove, his back to the samovar', tell: { before: 1.2, say: 'Tea.' } },
      { ...at({ a: -17.3, c: -0.35 }), yaw: PORT, wait: 5, anim: 'sip', label: 'pours tea at the samovar' },
    ]);

    // The Marshal and the Colonel, at the College until they set off.
    const C = { e: -752, n: 1009 };
    this.marshal = { id: 'general', style: 'officer', pos: v3(C.e, C.n, m.world.groundAt(C.e, C.n)), yaw: 0, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.grushkov = { id: 'grushkov', style: 'officer', pos: v3(C.e + 1, C.n, m.world.groundAt(C.e, C.n)), yaw: 0, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    m.npcs.push(this.marshal, this.grushkov);

    // The stores on the jetty, and the crate in Borovsky's arms.
    const st = at(STORES);
    this.storesSolid = FRAME.box(STORES.a - 1.1, STORES.a + 1.1, STORES.c - 1.1, STORES.c + 1.1, DECK, DECK + this.stackHeight(), 'stores');
    this.stores = m.addProp({ id: 'stores', kind: 'stores', pos: v3(st.e, st.n, DECK), yaw: FRAME.yaw, data: { n: this.crates }, solids: [{ solid: this.storesSolid, dh0: 0, dh1: 0 }] });
    this.carried = m.addProp({ id: 'crate', kind: 'crate', pos: v3(pe.e, pe.n, DECK + 1), yaw: FRAME.yaw, visible: false });
    this.syncStores();
    m.deadline = { label: m.clockLabel(this.crates), clock: '21.26', at: again ? SECOND_CRATES * CYCLE : 480 };
  }

  /** The stack's height for the crates left (m): layers of six, half a metre each. */
  private stackHeight(): number {
    return 0.5 * Math.ceil(Math.max(this.crates - 1, 0) / 6);
  }

  private syncStores(): void {
    const h = this.stackHeight();
    this.storesSolid.h1 = DECK + Math.max(h, 0.01);
    this.stores.data = { n: Math.max(this.crates - 1, 0) };
    const p = this.m.perches.find((x) => x.id === 'crates');
    if (p) p.pos.h = DECK + h;
  }

  /** The captain has his eyes to the periscope: he sees nothing else. */
  atPeriscope(): boolean {
    const c = this.chaikin;
    return c.state === GuardState.Routine && c.routine[c.routineStep]?.anim === 'look_around' && c.routineStep === 0 && c.atStep && c.routine.length === 2;
  }

  /** Golubev is at his set with his headphones on: eyes shut, ears wide open. */
  golubevListening(): boolean {
    const g = this.golubev;
    return g.state === GuardState.Routine && g.atStep;
  }

  /** (walkout) Ilyin is at his mess table (on his round, or wondering there), not aft for the tea nor on deck. */
  ilyinAtTable(): boolean {
    const g = this.ilyin;
    if (this.onDeck.has(g)) return false;
    const p = at(LETTER_AT);
    return Math.hypot(g.pos.e - p.e, g.pos.n - p.n) < AT_TABLE_M;
  }

  /** (walkout) Seconds Ilyin has left sealing his letter, his eyes on the flap: 0 unless he is at it. */
  sealLeft(): number {
    const g = this.ilyin;
    if (g.state !== GuardState.Routine || g.routineStep !== 2 || !g.atStep) return 0;
    return g.stepTimeLeft;
  }

  /** (pushback, Y-7) When Ilyin, gone aft to ask, is back at his table (mission time, s); -1 if he has not gone. He goes once. */
  askBackAt = -1;

  /** (pushback) Seconds until Ilyin is back at his table from asking the captain: 0 if he is not away on it. */
  askLeft(): number {
    return this.ilyin.distractionKind() === 'ask' ? Math.max(0, this.askBackAt - this.m.elapsed) : 0;
  }

  /** (pushback) Ilyin would go and ask: he has not yet, he is calm at his table, and the captain is at his work to be asked. */
  willAsk(): boolean {
    if (this.m.sitting === 2) return false; // (sitting) He has been told not to.
    const calm = (g: Guard) => g.state === GuardState.Routine && !g.noticing;
    return this.askBackAt < 0 && this.ilyinAtTable() && calm(this.ilyin) && this.chaikin.state === GuardState.Routine;
  }

  /**
   * (pushback, Y-7) The long call, given on the pipes with the wheel in the beak: Ilyin has heard a gull in a submarine.
   * He goes aft to ask the captain, who says what he always says, and comes back to his letter. His mind is on the
   * question all the way there and back: he looks at nobody.
   */
  askTheCaptain(): boolean {
    if (!this.willAsk()) return false;
    const g = this.ilyin;
    const lines = pool('m4', 'ilyin').extra!['ask']!;
    const to = at(ASK.at);
    const home = at(LETTER_AT);
    this.askBackAt = this.m.elapsed + ASK.rises + ASK.asks + (2 * Math.hypot(to.e - g.pos.e, to.n - g.pos.n)) / g.walkSpeed;
    g.distractions['ask'] = [
      { yaw: AFT, anim: 'idle', wait: ASK.rises, busy: true, rapt: true, say: lines[0] },
      { e: to.e, n: to.n, busy: true, rapt: true },
      { yaw: AFT, anim: 'salute', wait: ASK.asks / 2, busy: true, rapt: true, say: lines[1], then: () => this.chaikin.say(pool('m4', 'chaikin').extra!['notThere']![0]!, 3) },
      { yaw: AFT, anim: 'idle', wait: ASK.asks / 2, busy: true, rapt: true },
      { e: home.e, n: home.n, busy: true, rapt: true, say: lines[2] },
    ];
    g.startDistraction('ask');
    return true;
  }

  /** (middles) When Golubev, gone aft with his log, will turn back for his set (mission time, s); -1 if he has not. */
  logBackAt = -1;

  /** (middles) Golubev is on his way aft with his log, or at the captain's elbow with it: not yet turned back. */
  logAway(): boolean {
    return this.golubev.distractionKind() === 'log' && this.m.elapsed < this.logBackAt;
  }

  /**
   * (middles) Something on his log, from the pipes: he opens his eyes, regards it, decides the pipes are dripping and
   * takes it aft to the captain at arm's length, as regulations require. Busy all the way there and at the captain's
   * elbow (his eyes on the log, his ears off); on the way back his eyes are his own. Only from his set, calm.
   */
  takeLogAft(): boolean {
    const m = this.m;
    const g = this.golubev;
    if (!this.golubevListening()) return false;
    // (sitting) Sent for by the captain, he goes the same way, for a report he has already made.
    const sent = m.sitting === 2 && !m.logSpoiled;
    const lines = sent ? [secondBark('m4', 'golubev', 'sent'), secondBark('m4', 'golubev', 'sent', 1)] : pool('m4', 'golubev').extra!['log']!;
    const answer = sent ? secondBark('m4', 'chaikin', 'pipes') : pool('m4', 'chaikin').calm[5]!;
    const door = at(SPOT.officeDoor);
    const elbow = at({ a: -11.0, c: -0.4 });
    const pace = g.walkSpeed * LOG_PACE;
    const out = Math.hypot(door.e - g.pos.e, door.n - g.pos.n) / pace + Math.hypot(elbow.e - door.e, elbow.n - door.n) / pace;
    this.logBackAt = m.elapsed + LOG_REGARD + out + LOG_AT_CAPTAIN;
    const set = at(SPOT.set);
    g.distractions['log'] = [
      { yaw: PORT, anim: 'look_up', wait: LOG_REGARD, busy: true, say: lines[0] },
      { e: door.e, n: door.n, speed: LOG_PACE, busy: true },
      { e: elbow.e, n: elbow.n, speed: LOG_PACE, busy: true },
      {
        yaw: AFT,
        anim: 'point',
        wait: LOG_AT_CAPTAIN,
        busy: true,
        say: lines[1],
        then: () => this.chaikin.say(answer, 3),
      },
      { e: door.e, n: door.n },
      { e: set.e, n: set.n, yaw: PORT },
    ];
    g.startDistraction('log');
    return true;
  }

  // ------------------------------------------------------------------ (sitting) the drip, and the captain's chart

  /** (sitting) Krull is at the wardroom's door with his eyes on the pipe run, looking for the drip. */
  dripWatched(): boolean {
    const k = this.krull;
    return k.state === GuardState.Routine && k.routineStep === 1 && k.atStep;
  }

  /** (sitting) Seconds until Krull is at the wardroom's door looking up: 0 if he is, or is on his way there; 99 if it is a while. */
  dripIn(): number {
    const k = this.krull;
    if (this.onDeck.has(k) || k.isBusy()) return 99;
    if (k.state !== GuardState.Routine) return 0;
    if (k.routineStep === 1) return 0;
    return k.routineStep === 0 && k.atStep ? k.stepTimeLeft + 1.5 : 99;
  }

  /** (sitting) Golubev has yet to find his log past wiping: he is still away over the chart, or just back from it. */
  logDue(): boolean {
    return this.chartCalled || this.logBack > 0;
  }

  /** (sitting) How long the captain has been at his chart with the pipe's work on it (s); whether Golubev was sent for. */
  private chartT = 0;
  chartCalled = false;
  /** (sitting) Back at his set with his log past wiping: this long until he takes it aft (s). */
  private logBack = 0;

  /**
   * (sitting) The captain, at his table, finds his chart, and sends for the man who reported the pipes. Golubev goes
   * from his set only; if he is not at it, the captain waits until he is. He locks his machine before he goes, and leaves
   * his log. Once he is back the chart has been wiped, and the pipes may drip on it again.
   */
  private tickChart(dt: number): void {
    const m = this.m;
    if (m.sitting !== 2) return;
    if (this.chartCalled) {
      // Back at his set. He unlocks his machine; and if his log has been dripped on meanwhile, past wiping, he takes it
      // aft in both hands, and the machine stays as it is.
      if (!this.golubevListening()) return;
      this.chartCalled = false;
      m.chartSpoiled = false;
      m.wheel.locked = false;
      if (m.logSpoiled) this.logBack = 1;
      return;
    }
    if (this.logBack > 0) {
      this.logBack -= dt;
      if (this.logBack <= 0 && !this.takeLogAft()) this.logBack = 0.5;
      return;
    }
    if (!m.chartSpoiled) return;
    const c = this.chaikin;
    const there = c.state === GuardState.Routine && c.routineStep === 1 && c.atStep;
    this.chartT = there ? this.chartT + dt : 0;
    if (this.chartT < CHART.finds || !this.golubevListening()) return;
    c.say(secondBark('m4', 'chaikin', 'chart'), 3);
    this.chartCalled = this.takeLogAft();
    if (!this.chartCalled) return;
    // A cipher machine left alone is locked: it is in the order. He has the key with him.
    m.wheel.locked = m.wheel.state === ItemState.Placed;
    m.beatOnce('m4.second.called');
  }

  // ------------------------------------------------------------------ each step

  tick(dt: number): void {
    this.tickStores();
    this.tickCarried();
    this.tickMarshal(dt);
    this.tickChart(dt);
    if (this.teaLeft > 0) this.teaLeft -= dt;
    if (this.alarmLeft > 0) this.alarmLeft -= dt;
    this.updateDeadline();
  }

  /** Borovsky's round: what he does on arriving at each step. */
  private tickStores(): void {
    const b = this.borovsky;
    if (b.routineStep < 0 || !b.atStep || b.routineStep === this.arrived) return;
    this.arrived = b.routineStep;
    if (this.hatchShut) return;
    if (this.arrived === HANDS) {
      b.say(`${NUMBERS[Math.min(this.handed, NUMBERS.length - 1)]}.`, 2);
      // The ratings below go to the ramp's foot to take it.
      this.crew.forEach((c) => {
        const i = this.ratings.indexOf(c);
        if (i >= 0 && (c.state === GuardState.Routine || c.state === GuardState.Return)) c.setRoutine(this.ratingRound[i]!);
      });
    } else if (this.arrived === WATCHES) this.handDown();
  }

  /** A crate (or two, when they are hurried) goes down the hatch. */
  private handDown(): void {
    const m = this.m;
    const n = Math.min(1 + this.pendingSkips, this.crates);
    if (this.pendingSkips > 0) this.borovsky.say('Two at once. They say hurry.', 2.6);
    this.pendingSkips = 0;
    this.crates -= n;
    this.handed += n;
    this.lastHandDown = m.elapsed;
    this.syncStores();
    if ([16, 12, 8, 2, 1].includes(this.crates)) m.toast(m.cratesToast(this.crates), 'info');
    if (this.crates <= MARSHAL_AT) {
      m.beatOnce('m4.crates_low');
      this.setOff();
    }
    if (this.crates <= 0) this.shut(false);
  }

  /** The crate in Borovsky's arms, from the plank to the hatch. */
  private tickCarried(): void {
    const b = this.borovsky;
    const carrying = !this.hatchShut && b.state === GuardState.Routine && (b.routineStep === HANDS || (b.routineStep === TAKES && b.atStep));
    this.carried.visible = carrying;
    if (carrying) {
      const h = b.handPosition();
      this.carried.pos = v3(h.e, h.n, h.h - 0.15);
      this.carried.yaw = b.bodyYaw;
    }
  }

  /**
   * The hatch is shut: the last crate is down, or Lockdown. If the wheel is still aboard, the operation is lost; a gull
   * still inside is put out on the quay in a potato bucket.
   */
  private shut(lockdown: boolean): void {
    const m = this.m;
    if (this.hatchShut) return;
    this.hatchShut = true;
    m.shutHatch('hatch');
    if (lockdown) m.shutHatch('bridge');
    this.borovsky.say(pool('m4', 'borovsky').afterwards[0]!, 3);
    this.carried.visible = false;
    if (m.delivered || !m.wheelAboard()) return;
    // Wherever the gull is, the crew find it and put it out on the quay in a potato bucket (no harm done).
    m.putInBucket();
    m.after(1.5, () => m.beat('m4.compromised'));
    m.compromise(6);
  }

  // ------------------------------------------------------------------ the HUD's clock

  /** Seconds until the hatch is shut, as it stands. */
  etaShut(): number {
    if (this.hatchShut) return 0;
    const next = Math.max(CYCLE - (this.m.elapsed - this.lastHandDown), 1);
    const first = this.handed === 0 ? Math.max(8 - this.m.elapsed, 1) : next;
    return first + Math.max(this.crates - 1 - this.pendingSkips, 0) * CYCLE;
  }

  private updateDeadline(): void {
    const m = this.m;
    if (this.hatchShut) {
      m.deadline = undefined;
      return;
    }
    const at = m.elapsed + this.etaShut();
    // The fiction's clock runs at twice the operation's: 21.10 at the start, the hatch shut at about 21.26.
    const mins = 10 + Math.round((at * 2) / 60);
    m.deadline = { label: m.clockLabel(this.crates), clock: `21.${String(Math.min(mins, 59)).padStart(2, '0')}`, at };
  }

  // ------------------------------------------------------------------ the alert ladder

  onAlertLevel(level: AlertLevelId, prev: AlertLevelId): void {
    if (level <= prev || this.hatchShut) return;
    // Each rung hurries the stores by a crate, and the men below are on edge.
    this.pendingSkips += level - prev;
    if (level >= AlertLevel.Searching) this.borovsky.say(pool('m4', 'borovsky').suspicious[5]!, 3);
    // The warning before Lockdown (one more incident, and the hatches are shut with whatever is inside) is Mother's:
    // the base mission says `m4.alarmed`.
  }

  /** Lockdown: "Close the hatch! Close everything!" */
  onAlertTop(): void {
    this.lockdown = true;
    this.golubev.say(pool('m4', 'golubev').alarmed[5]!, 3);
    this.shut(true);
  }

  // ------------------------------------------------------------------ the samovar and the lever

  /** Tea across the plates: everybody below goes aft to see to it, Golubev included. */
  teaOnThePlates(): void {
    // They mop together: each stays until twenty seconds after the last of them has got there.
    const going = this.crew.filter((c) => !this.onDeck.has(c) && c.state !== GuardState.Alert);
    const spots = going.map((_, i) => at({ a: -16.2 - (i % 4) * 0.7, c: i % 2 ? 0.5 : -0.2 }));
    const walks = going.map((c, i) => Math.hypot(spots[i]!.e - c.pos.e, spots[i]!.n - c.pos.n) / (c.walkSpeed * 1.3));
    const last = Math.max(0, ...walks);
    this.teaLeft = last + TEA_TIME;
    going.forEach((c, i) => {
      c.distractions['tea'] = [
        { e: spots[i]!.e, n: spots[i]!.n, speed: 1.3 },
        { yaw: FRAME.heading(-1, i % 2 ? -0.5 : 0.5), anim: 'scrub', wait: TEA_TIME + last - walks[i]!, busy: true, say: c === this.chaikin ? pool('m4', 'chaikin').calm[2] : undefined },
      ];
      c.startDistraction('tea');
    });
  }

  /** The lever marked ALARM: the klaxon, and everybody below up on deck in their vests. */
  alarm(): void {
    const m = this.m;
    this.alarmLeft = ON_DECK + 8;
    m.sfx('alert', undefined, 2, 0.6);
    m.after(0.8, () => m.sfx('alert', undefined, 2, 0.6));
    m.after(1.6, () => m.sfx('alert', undefined, 2, 0.6));
    const foot = at(SPOT.ladder);
    const out = at({ a: -5.4, c: 0 });
    this.crew.forEach((c, i) => {
      if (c.state === GuardState.Alert) return;
      const spot = at({ a: -4.6 + Math.floor(i / 2) * 2.2, c: i % 2 ? 1.0 : -1.0 });
      const steps: DistractionStep[] = [
        { e: foot.e, n: foot.n, speed: 1.6, say: i === 1 ? GENERIC_BARKS.crew.alarmed[2] : undefined },
        {
          wait: 0.2,
          then: () => {
            this.onDeck.add(c);
            c.pos = v3(out.e, out.n, DECK);
          },
        },
        { e: spot.e, n: spot.n, speed: 1.2 },
        { yaw: STBD, anim: 'attention', wait: ON_DECK, busy: true },
        { e: out.e, n: out.n, speed: 1.2 },
        {
          wait: 0.2,
          then: () => {
            this.onDeck.delete(c);
            c.pos = v3(foot.e, foot.n, FLOOR);
          },
        },
      ];
      c.distractions['vests'] = steps;
      c.startDistraction('vests');
    });
  }

  // ------------------------------------------------------------------ the Marshal

  /** He sets off down the pontoon (from the marina's finger), with the Colonel a pace behind. */
  private setOff(short = false): void {
    if (this.marshalSet) return;
    this.marshalSet = true;
    const W = this.m.world;
    const stand = (e: number, n: number) => v3(e, n, Math.max(W.supportUnder(v3(e, n, DECK + 0.5), 0.05, 0.01).h, W.waterLevel));
    const pts = [
      { e: -245.6, n: 1186.8 },
      { e: -235.9, n: 1165.6 },
      { e: -233.4, n: 1165.6 },
      at({ a: PLANK.a0 + 0.6, c: JETTY.c0 + 1.5 }),
      at({ a: PLANK.a0 + 0.6, c: PLANK.c0 + 0.1 }),
      at({ a: SPOT.hatchSide.a - 1.5, c: 1.0 }),
    ];
    let behind = { e: -247.6, n: 1190.6 };
    if (short) {
      // The wheel is home already: he is on the jetty, a few paces short of the plank, the Colonel two behind him.
      const a = pts[2]!;
      const b = pts[3]!;
      const d = Math.max(Math.hypot(a.e - b.e, a.n - b.n), 0.01);
      const back = (m: number) => ({ e: b.e + ((a.e - b.e) * Math.min(m, d)) / d, n: b.n + ((a.n - b.n) * Math.min(m, d)) / d });
      pts.splice(0, 3, back(MARSHAL.shortWalk));
      behind = back(MARSHAL.shortWalk + 2);
    }
    this.marshalPath = pts.map((p) => stand(p.e, p.n));
    this.grushkovPath = pts.map((p, i) => (i === pts.length - 1 ? stand(at({ a: SPOT.hatchSide.a - 2.9, c: 1.2 }).e, at({ a: SPOT.hatchSide.a - 2.9, c: 1.2 }).n) : stand(p.e, p.n)));
    this.marshal.pos = { ...this.marshalPath[0]! };
    this.grushkov.pos = stand(behind.e, behind.n);
    this.grushkov.speech = { text: pool('m4', 'grushkov').calm[0]!, t: 4 };
  }

  /** The wheel is home: the Marshal comes now (they were going to). */
  onWheelHome(): void {
    this.setOff(true);
  }

  /** The Colonel has said "in due course" (for Mother's remark). */
  get leaveGiven(): boolean {
    return this.pieceStarted && this.pieceT >= MARSHAL.leaveAt;
  }

  /** The gull is where the scene at the hatch can be read over their heads: near, and not inside the hull. */
  private gullHears(): boolean {
    const g = this.m.gull.pos;
    return !this.m.aboard() && Math.hypot(g.e - this.marshal.pos.e, g.n - this.marshal.pos.n) <= MARSHAL.hears;
  }

  private walk(n: Npc, path: V3[], dt: number, speed: number): boolean {
    const to = path[0];
    if (!to) {
      n.moving = false;
      return true;
    }
    const de = to.e - n.pos.e;
    const dn = to.n - n.pos.n;
    const d = Math.hypot(de, dn);
    if (d < 0.15) {
      path.shift();
      return path.length === 0;
    }
    const s = Math.min(d, speed * dt);
    const k = s / d;
    n.pos = v3(n.pos.e + de * k, n.pos.n + dn * k, n.pos.h + (to.h - n.pos.h) * k);
    n.yaw = Math.atan2(de, dn);
    n.moving = true;
    n.anim = 'idle';
    n.phase += dt * speed * 3.6;
    return false;
  }

  private tickMarshal(dt: number): void {
    const m = this.m;
    if (!this.marshalSet) return;
    const there = this.walk(this.marshal, this.marshalPath, dt, 1.3);
    this.walk(this.grushkov, this.grushkovPath, dt, 1.3);
    if (there && !this.marshalArrived) this.arrive();
    if (!this.pieceStarted) return;
    const t0 = this.pieceT;
    this.pieceT += dt;
    const passed = (s: number) => t0 < s && this.pieceT >= s;
    const b = this.borovsky;
    this.marshal.yaw = Math.atan2(b.pos.e - this.marshal.pos.e, b.pos.n - this.marshal.pos.n);
    this.grushkov.yaw = this.marshal.yaw;
    if (passed(MARSHAL.relayAt) && !this.gullHears()) m.beat('m4.relay');
    if (passed(MARSHAL.leaveAt) && m.delivered) m.beat('m4.leave');
    if (passed(9)) this.grushkov.anim = 'outrage';
    if (passed(12)) this.grushkov.anim = 'salute';
    // Thirty men in vests on the casing as he arrives (the lever, pulled after 21.25): he salutes them.
    if (this.onDeck.size > 0 && !this.vestsPlayed && m.alarmPulled && this.pieceT > 2) {
      this.vestsPlayed = true;
      this.marshal.anim = 'salute';
      m.after(4, () => m.beat('m4.vests'));
    }
  }

  private arrive(): void {
    const m = this.m;
    this.marshalArrived = true;
    this.pieceStarted = true;
    this.pieceT = 0;
    this.marshal.anim = 'idle';
    // Borovsky stands to attention for him: the stores wait.
    const b = this.borovsky;
    b.distractions['marshal'] = [{ yaw: Math.atan2(this.marshal.pos.e - b.pos.e, this.marshal.pos.n - b.pos.n), anim: 'attention', wait: PIECE_TIME, busy: true }];
    b.startDistraction('marshal');
    this.arrived = -1;
    m.beat('m4.marshal');
  }

  pieceDone(): boolean {
    return this.pieceStarted && this.pieceT >= PIECE_TIME;
  }

  /** The wheel is still on its machine (for the view). */
  get wheelInPlace(): boolean {
    return this.m.wheel.state === ItemState.Placed;
  }

  // ------------------------------------------------------------------ the review, when it went wrong

  compromisedDebrief(): string {
    if (this.m.sitting === 2) return secondOf('m4')!.debrief.compromised;
    return M4_STORY.debrief.compromised;
  }

  compromisedRemarks(): string[] {
    if (this.m.sitting === 2) return this.m.secondRemarks();
    const r: string[] = [remark('m4', 'Always.')];
    if (this.m.inBucket) r.push(remark('m4', 'Compromised.'));
    return r;
  }
}
