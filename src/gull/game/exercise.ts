/**
 * The exercise after File 2: Qualification, Low Flying (Vessels) (docs/design/exercise.md; O-130, D663). The Range,
 * Thursday 8 June 1967, 09.40. File 7's lane and File 7's guns (gunlane.ts), and nothing else of File 7: no word, no
 * person and no place of its story is here (tests/gull/exerciseWords.test.ts).
 *
 * From the Dorothy May, in over the cruiser's bows, low; down her port side between her and the store lighters, under
 * both boat booms; out past her stern, and down on the Examiner's chair, on a raft made fast to her (RAFT). It cannot
 * be lost: chalk is a tumble and the breath gone, as in File 7, and a line on the form; the alert ladder is left out of
 * it (D696), because there is nobody here to fool. Landing on the chair ends it, by whatever way the gull came:
 *
 *  - `clean`: down the lane, and no chalk on the gull;
 *  - `chalk`: down the lane, and chalked on the way;
 *  - `route`: on the chair without having been down the lane.
 *
 * Time is taken from leaving the wheelhouse to the chair. What happened is kept in order in `log` (trouble.ts), and
 * the ship's gunnery log is written from it (story/exercise.ts, `gunneryLog`), as the first page of the end.
 */
import { CRUISER, HALF_LENGTH, TIER2_Y, deckAt, deckHalfAt, inCruiser } from './cruiser';
import { windOf } from './flight/wind';
import { BOOMS, GUNS, GunLane, LIGHTERS, LIGHTER_OUT, SIDE_X } from './gunlane';
import { Mode, RADIUS } from './gull';
import type { MissionConditions, Npc, Results, WatchCue } from './mission';
import { EXERCISE, MELKOV_SAYS, QUALIFIED_AS, type Qualified } from './story/exercise';
import { TroubleLog } from './trouble';
import { v3, type V3, type World } from './world';

/** Its id among the operations. It is no file: it has no number, and no list of files has it. */
export const EXERCISE_ID = 'q1';

/**
 * Thursday 8 June 1967, 09.40 British Summer Time (08.40 UTC), the morning after File 2: a little over two hours into
 * the ebb, a light air from the south-west, clear. High water follows from File 2's of the evening before; as with every
 * file it is plausible, and not from a tide table of 1967 (SOURCES.md). So the water is near File 7's, she and the
 * Dorothy May lie as they do there, and there is as much of her side to hide under.
 */
export const Q1_CONDITIONS: MissionConditions = {
  startTime: '1967-06-08T08:40:00Z',
  windKn: 6,
  windFromDeg: 240,
  hwTime: '1967-06-08T06:25:00Z',
  hwHeightM: 4.6,
  lwHeightM: 0.9,
  sky: 'clear',
};
/** The water at the start (m ODN), from Q1_CONDITIONS' tide (tested). */
export const Q1_WATER = 0.92;

/**
 * The Examiner's raft (the cruiser's frame, m): four drums and a deck of planks on a line from her stern, a little to
 * port so that it is seen from the end of the lane, with a carver chair lashed on it facing her and a red flag on a
 * staff. `seat` and `back` are over the water. Close under her stern on purpose: her guns bear astern, and a gull that
 * comes low along her side is on the chair before they have finished laying.
 */
export const RAFT = { x: -6.5, z: HALF_LENGTH + 3.2, halfX: 1.35, halfZ: 1.6, top: 0.46, draught: 0.3, seat: 0.94, back: 1.55, seatHalf: 0.34, backZ: 0.36, flag: { x: 1.1, z: 1.35, h: 3.2 } } as const;

/** On the wheelhouse this long (s), Mother remarks on it, once. Nothing worse happens. */
export const IDLE_S = 32;
/** Further than this from both the ship and the boat (m), and Mother says where the examination is; again after a while. */
export const AWAY_M = 420;
const AWAY_AGAIN_S = 75;
/** This far ahead of her stem (z) the way turns down her port side: any later and a gull that follows it meets her bow. */
const ROUND_Z = -HALF_LENGTH - 16;
/** Abaft this (z) without the lane flown, the chair is what is left. */
const PAST_LANE_Z = LIGHTERS[LIGHTERS.length - 1]!.z1 + 4;
/** The chair is named with {land} within this of it (m). */
const LAND_M = 26;
/** On the chair this long before the sheet (s): Mother's line is read. */
const SIT_S = 4.5;

/** Where the gull is in the exercise, as the screen says it (EXERCISE.prompts). */
export type ExerciseKey = keyof typeof EXERCISE.prompts;

/** What the form has to say of a run. */
export interface ExerciseResult {
  grade: Qualified;
  /** Seconds from leaving the wheelhouse to the chair. */
  time: number;
  /** Of the two, how many it went under (over one is no crime, and is in the log). */
  booms: number;
  chalked: number;
  rounds: number;
  /** The ship's gunnery log is written from this. */
  log: TroubleLog;
}

const S = EXERCISE;

export class Exercise extends GunLane {
  readonly tally = { bursts: 0, chalked: 0, near: 0, lays: 0 };
  readonly log = new TroubleLog();
  /** Both booms passed on one way down the lane. */
  laneFlown = false;
  /** Set as the gull is on the chair. */
  result: ExerciseResult | undefined;
  /** The chair can be had without the lane, and is: the lane's order is off the bill until the gull is ahead of her again. */
  offForm = false;
  private left = false;
  private bows = false;
  private lastZ = -Infinity;
  private under = new Set<string>();
  private boomsUnder = 0;
  /** Rounds not yet written up, and whether an engagement is open. */
  private counted = 0;
  private glimpsed = false;
  private chalkedAt = -Infinity;
  private engaged = '';
  private moved = 0;
  private wasIn = false;
  private gone = 0;
  private away = 0;
  private lastAway = -Infinity;
  private idleFor = 0;
  private downFor = 0;
  private spoke = 0;
  private officer!: Npc;
  private readonly times = new Map<string, number>();

  constructor(world: World, seed = 1967) {
    super(world, seed);
    world.setWind(windOf(Q1_CONDITIONS, seed, 0.08));
  }

  protected setup(): void {
    this.id = EXERCISE_ID;
    this.title = S.title;
    this.lunchExpected = false;
    this.parTime = 60;
    const H = CRUISER.heading;
    const wl = this.world.waterLevel;
    const w = S.perches['dorothy:wheelhouse'];
    const { house, toShip } = this.layDorothy(w.name, w.hint);
    this.spawnGull(v3(house.e, house.n, house.h + RADIUS + 0.03), toShip);
    // The first sight: over the gull to the cruiser.
    this.gateView = { toward: { e: CRUISER.e, n: CRUISER.n }, dist: 6, up: 2.6, pitchDeg: -2, side: -1.4 };
    this.layLane();
    // The officer of her light guns on the port wing, with his ledger.
    this.officer = this.sailor('melkov', this.at(-4.9, -34, TIER2_Y), H - Math.PI / 2, 'idle', 0, 'officer');

    // The raft, and the chair on it.
    const R = RAFT;
    const c = this.at(R.x, R.z, 0);
    const seat = this.at(R.x, R.z, R.seat);
    const back = this.at(R.x, R.z + R.backZ, 0);
    this.addProp({
      id: 'exam_raft',
      kind: 'exam_raft',
      pos: c,
      yaw: H,
      float: 0,
      // (Its line goes to her stern: where that is from the raft, in her frame; its flag goes down the wind.)
      data: { sternX: -2.2 - R.x, sternZ: HALF_LENGTH - 0.6 - R.z, sternY: deckAt(HALF_LENGTH), flagTo: (Q1_CONDITIONS.windFromDeg * Math.PI) / 180 + Math.PI - H },
      solids: [
        { solid: this.box(c.e, c.n, -H, R.halfX, R.halfZ, wl - R.draught, wl + R.top, 'raft'), dh0: -R.draught, dh1: R.top },
        { solid: this.box(c.e, c.n, -H, R.seatHalf, R.seatHalf, wl + R.top, wl + R.seat, 'chair'), dh0: R.top, dh1: R.seat },
        { solid: this.box(back.e, back.n, -H, R.seatHalf, 0.03, wl + R.seat, wl + R.back, 'chair'), dh0: R.seat, dh1: R.back },
      ],
    });
    this.addPerch('chair', seat, S.perches.chair.name, S.perches.chair.hint, this.at(0, HALF_LENGTH, deckAt(HALF_LENGTH)));

    this.addObjective('bows', S.objectives.bows, () => this.mark());
    this.addObjective('lane', S.objectives.lane, () => this.mark(), false, 'hidden');
    this.addObjective('mark', S.objectives.mark, () => this.mark(), false, 'hidden');
    this.flock.addCircler(this.at(-40, -30, 34), 46, true);
    this.flock.addCircler(this.at(60, 40, 42), 60, false);
  }

  protected override onStart(): void {
    // (Free flight's music, by day: it has no piece of its own, and File 7's is File 7's.)
    this.music('free');
    this.note('gun.watch');
    this.sayLine('q1.start', 0, undefined, () => this.left);
    this.sayLine('q1.start', 1, undefined, () => this.bows);
  }

  // ------------------------------------------------------------------ the ship's log

  /** Enter a thing in the log, `most` times at the most; `n` is which time it is, unless the entry has a number of its own. */
  private note(what: string, most = 1, n?: number): void {
    if (this.result && what !== 'gun.chair' && what !== 'gun.ceased') return;
    const k = this.log.tally(what);
    if (k <= most) this.log.note(this.elapsed, what, 'melkov', n ?? k);
  }

  /** Not the same thing twice in `s` seconds: a gull on a boundary is one gull. */
  private every(key: string, s: number): boolean {
    const last = this.times.get(key) ?? -Infinity;
    if (this.elapsed - last < s) return false;
    this.times.set(key, this.elapsed);
    return true;
  }

  /** The rounds fired since the last time they were written up. */
  private writeUp(): void {
    const n = this.tally.bursts - this.counted;
    if (n <= 0) return;
    this.counted = this.tally.bursts;
    this.note('gun.ceased', 99, n);
  }

  /** Which way the gull stands to her: how an engagement is entered. */
  private quarter(): 'ahead' | 'astern' | 'over' | 'outside' | 'port' | 'starboard' {
    const { x, z } = inCruiser(this.gull.pos.e, this.gull.pos.n);
    if (z < -HALF_LENGTH) return 'ahead';
    if (z > HALF_LENGTH) return 'astern';
    if (Math.abs(x) < deckHalfAt(z)) return 'over';
    if (x > 0) return 'starboard';
    return -x > LIGHTER_OUT - 1 && z > LIGHTERS[0]!.z0 - 25 && z < PAST_LANE_Z + 25 ? 'outside' : 'port';
  }

  // ------------------------------------------------------------------ the guns' hooks

  protected override gunsDone(): boolean {
    return this.result !== undefined;
  }
  protected override onSeen(from: V3): void {
    super.onSeen(from);
    this.glimpsed = true;
    // (Not over the last few yards to the chair, where there is nothing left to do about it.)
    if (!this.nearChair()) this.sayLineOnce('q1.seen', 'q1.seen');
    this.speak('seen');
  }
  protected override onOpenFire(): void {
    this.glimpsed = false;
    this.writeUp();
    this.enter();
    this.speak('fire');
  }
  protected override onCeased(): void {
    // (A gull that is falling is not out of sight.)
    if (this.elapsed - this.chalkedAt > 3) this.writeUp();
  }
  /** Engaged: entered by where the gull is, and again when it has gone round to another side of her. */
  private enter(): void {
    const q = this.quarter();
    this.engaged = q;
    this.note(`gun.open.${q}`, 2);
  }
  protected override onChalked(): void {
    this.chalkedAt = this.elapsed;
    this.note('gun.chalked', 4);
    this.toast(S.toasts.chalked.replace('%n%', String(this.tally.chalked)), 'bad');
    const wide = this.quarter() === 'outside' || this.quarter() === 'astern';
    if (wide) this.sayLineOnce('q1.chalkWide', 'q1.chalkWide');
    else this.sayLineOnce('q1.chalkHigh', 'q1.chalkHigh');
    this.speak('chalked');
  }
  protected override onNear(): void {
    if (this.tally.near % 3 === 1) this.toast(S.toasts.near, 'warn');
  }

  /** The officer on her wing says something, if he has not just said something. */
  private speak(what: keyof typeof MELKOV_SAYS): void {
    if (!this.every('melkov', 3.5)) return;
    const l = MELKOV_SAYS[what];
    this.officer.speech = { text: l[this.spoke++ % l.length]!, t: 3 };
  }

  /** What the gull meets in the lane is a noise to port. */
  override onTumbled(impact: number): void {
    super.onTumbled(impact);
    const { x, z } = inCruiser(this.gull.pos.e, this.gull.pos.n);
    if (x < 0 && -x < LIGHTER_OUT + 1 && Math.abs(z) < HALF_LENGTH && impact > 0 && this.every('met', 4)) this.note('gun.met', 2);
  }
  /** No landing lesson over a gull that has been chalked: it is told why it fell. */
  protected override tumbleTip(): boolean {
    return false;
  }

  /** The landing's look finds the chair and the boat, not her decks. */
  refuseSpot(at: V3): boolean {
    const { x, z } = inCruiser(at.e, at.n);
    return this.running && Math.abs(z) <= HALF_LENGTH && Math.abs(x) <= deckHalfAt(z) + 0.4 && at.h - this.world.waterLevel > 2.9;
  }

  // ------------------------------------------------------------------ the way

  /** On the Examiner's chair, or on the raft beside it. */
  onRaft(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Ground) return false;
    const { x, z } = inCruiser(g.pos.e, g.pos.n);
    const y = g.pos.h - this.world.waterLevel;
    return Math.abs(x - RAFT.x) < RAFT.halfX + 0.3 && Math.abs(z - RAFT.z) < RAFT.halfZ + 0.3 && y > 0.4 && y < RAFT.back + 1;
  }

  /** On the last few yards to the chair. */
  private nearChair(): boolean {
    const c = this.chair();
    return Math.hypot(c.e - this.gull.pos.e, c.n - this.gull.pos.n) < LAND_M;
  }

  chair(): V3 {
    return this.at(RAFT.x, RAFT.z, RAFT.seat);
  }

  /** The marker: her stem; down the lane, beyond both booms; her port quarter; the chair. */
  mark(): V3 {
    const { x, z } = inCruiser(this.gull.pos.e, this.gull.pos.n);
    if (this.offForm) return this.chair();
    if (!this.laneFlown) {
      // (Low on her stem, so that whoever steers at it is under seven metres.)
      if (z < ROUND_Z) return this.at(-3.5, -HALF_LENGTH + 4, 1);
      if (z < LIGHTERS[0]!.z0 - 5) return this.at(-(SIDE_X + 4.5), LIGHTERS[0]!.z0, 1.4);
      if (this.pastBooms(z)) return this.onward(x, z);
      // (Well beyond the second boom, down the lane and low: the way to it is under both.)
      return this.at(-(SIDE_X + 4.6), BOOMS[1]!.z + 45, 1.4);
    }
    // (Down the lane, along her quarter, which narrows, and then the chair.)
    return this.onward(x, z);
  }

  /** Abaft the second boom and not by way of both: nobody is sent back up the lane. The chair will do. */
  private pastBooms(z: number): boolean {
    return !this.laneFlown && z > BOOMS[1]!.z + 8;
  }

  private onward(x: number, z: number): V3 {
    if (x < 0 && z < 80 && z > LIGHTERS[0]!.z0) return this.at(-(deckHalfAt(92) + 5), 92, 0.6);
    return this.chair();
  }

  private tickWay(dt: number): void {
    const g = this.gull;
    const { x, z } = inCruiser(g.pos.e, g.pos.n);
    const y = g.pos.h - this.world.waterLevel;
    const flying = g.mode === Mode.Air || g.mode === Mode.Snap;
    this.downFor = g.isAirborne() ? 0 : this.downFor + dt;
    if (!this.left) {
      if (!flying) {
        this.idleFor += dt;
        if (this.idleFor > IDLE_S) this.sayLineOnce('q1.idle', 'q1.idle', 0, undefined, () => this.left);
        if (this.idleFor > 60) this.note('gun.idle');
        if (this.idleFor > 180 && this.log.times('gun.idle') === 1) this.note('gun.idle', 2);
        return;
      }
      this.left = true;
      this.timedFrom = this.elapsed;
      this.toast(S.toasts.time, 'info');
      if (this.log.has('gun.idle')) this.note('gun.gull');
    }
    this.leeBreath(dt);
    // In over her bows: in the blind arc, and close.
    if (this.sight === 'ahead') {
      if (this.every('arc', 25)) this.note('gun.arc', 2);
      this.sayLineOnce('q1.arc', 'q1.arc', 0, undefined, () => this.sight === 'under' || this.laneFlown);
      if (z > -HALF_LENGTH - 110) this.sayLineOnce('q1.lane', 'q1.lane', 0, undefined, () => this.laneFlown || z > BOOMS[1]!.z);
    }
    if (flying && this.sight === 'under') {
      if (x < 0) this.note('gun.under.port');
      else this.note('gun.under.starboard');
      if (this.every('under', 40)) this.speak('under');
      if (!this.bows && x < 0) {
        this.bows = true;
        this.completeObjective('bows');
        this.setObjective('lane', 'active');
      }
    }
    // The lane, and its booms: aft along it, under them.
    // (On the wing or swimming: a gull that has touched the water has gone under a boom all the same.)
    if (this.inLane()) {
      if (flying && this.every('lane', 30)) this.note('gun.lane', 2);
      for (const b of BOOMS)
        if (this.lastZ <= b.z && z > b.z && z - this.lastZ < 3) {
          if (y < b.y) {
            this.under.add(b.id);
            this.boomsUnder = Math.max(this.boomsUnder, BOOMS.filter((q) => this.under.has(q.id)).length);
            if (this.under.size === BOOMS.length || b.id === BOOMS[0]!.id) this.note('gun.boom', 2);
          } else {
            this.under.add(`over ${b.id}`);
            this.note('gun.overboom');
          }
        }
      if (!this.laneFlown && z > BOOMS[1]!.z && BOOMS.every((b) => this.under.has(b.id) || this.under.has(`over ${b.id}`))) this.throughLane();
    } else if (z < LIGHTERS[0]!.z0) this.under.clear();
    this.lastZ = z;
    // Abaft the lane without having been down it: the chair will do; ahead of her again, the lane is back on the bill.
    if (!this.laneFlown && !this.offForm && z > PAST_LANE_Z && Math.hypot(x, z) < GUNS.range) {
      this.offForm = true;
      for (const id of ['bows', 'lane']) this.setObjective(id, 'hidden');
      this.setObjective('mark', 'active');
      this.toast(S.toasts.offForm, 'warn');
      this.sayLineOnce('q1.offForm', 'q1.offForm', 0, undefined, () => !!this.result);
    } else if (this.offForm && z < LIGHTERS[0]!.z0 - 8) {
      this.offForm = false;
      this.setObjective('mark', 'hidden');
      this.setObjective('bows', this.bows ? 'done' : 'active');
      if (this.bows) this.setObjective('lane', 'active');
      this.toast(S.toasts.onForm, 'good');
    }
  }

  private throughLane(): void {
    this.laneFlown = true;
    if (!this.bows) this.bows = true;
    this.offForm = false;
    this.setObjective('bows', 'done');
    this.completeObjective('lane');
    this.setObjective('mark', 'active');
    this.sayLineOnce('q1.stern', 'q1.stern', 0, undefined, () => !!this.result || inCruiser(this.gull.pos.e, this.gull.pos.n).z > 80);
  }

  /** What else the ship can see of it: the gull sitting about, going away, and coming back. */
  private tickSights(dt: number): void {
    const g = this.gull;
    const near = this.sightOf(g.pos) !== 'far';
    if (this.glimpsed && this.seenFor === 0) {
      this.glimpsed = false;
      if (this.elapsed - this.chalkedAt > 4 && this.every('lost', 6)) this.note('gun.lost', 2);
    }
    // Still in sight, and on another side of her for a while: entered as that.
    this.moved = this.sight === 'seen' && this.seenFor > GUNS.lay && this.quarter() !== this.engaged ? this.moved + dt : 0;
    if (this.moved > 1.2 && this.tally.bursts > this.counted) this.enter();
    if (near) {
      if (!this.wasIn && this.gone > 8 && this.log.has('gun.away')) this.note('gun.back', 1, this.tally.chalked > 0 ? 2 : 1);
      this.wasIn = true;
      this.gone = 0;
    } else if (this.left) {
      this.gone += dt;
      if (this.wasIn && this.gone > 8) {
        this.wasIn = false;
        this.note('gun.away');
      }
    }
    if (near && this.downFor > 1.5) {
      const { x, z } = inCruiser(g.pos.e, g.pos.n);
      const y = g.pos.h - this.world.waterLevel;
      if (g.mode === Mode.Water) this.note('gun.water');
      else if (g.mode === Mode.Ground && Math.abs(z) < HALF_LENGTH && Math.abs(x) <= deckHalfAt(z) && y > 3) this.note('gun.deck');
      else if (g.mode === Mode.Ground && x < -SIDE_X - 5 && x > -LIGHTER_OUT - 1 && Math.abs(z) < 60) this.note('gun.lighter');
    }
    // A long way off, from both: where the examination is, and again after a while.
    const c = inCruiser(g.pos.e, g.pos.n);
    this.away = Math.hypot(c.x, c.z) > AWAY_M + 200 ? this.away + dt : 0;
    if (this.away > 2 && this.elapsed - this.lastAway > AWAY_AGAIN_S) {
      this.lastAway = this.elapsed;
      this.sayLine('q1.away', 0, undefined, () => this.away === 0);
    }
  }

  // ------------------------------------------------------------------ the step

  protected override tick(dt: number): void {
    for (const n of this.sailors) if (n.speech && (n.speech.t -= dt) <= 0) n.speech = undefined;
    if (this.result) {
      this.tickGuns(dt);
      return;
    }
    this.tickGuns(dt);
    this.tickWay(dt);
    this.tickSights(dt);
    if (this.onRaft()) this.pass();
  }

  /** On the chair: that is the exercise, however it was come by. */
  private pass(): void {
    this.writeUp();
    const grade: Qualified = !this.laneFlown ? 'route' : this.tally.chalked > 0 ? 'chalk' : 'clean';
    this.result = { grade, time: this.elapsed - this.timedFrom, booms: this.boomsUnder, chalked: this.tally.chalked, rounds: this.tally.bursts, log: this.log };
    this.note('gun.chair');
    this.callOffBursts();
    for (const id of ['bows', 'lane']) if (this.objectiveState(id) === 'active') this.setObjective(id, 'hidden');
    this.setObjective('mark', 'active');
    this.completeObjective('mark');
    this.toast(S.toasts.done, 'good');
    this.sfx('objective', undefined, -2);
    this.sayLine('q1.passed');
    this.completeMission(SIT_S);
  }

  // ------------------------------------------------------------------ HUD

  override cue(): WatchCue | undefined {
    return this.running && !this.completed ? this.gunCue() : undefined;
  }

  /** What to do now, by where the gull is. */
  key(): ExerciseKey | undefined {
    if (!this.running || this.result) return undefined;
    const g = this.gull;
    if (g.mode === Mode.Tumble) return undefined;
    if (!this.left) return 'off';
    // (A gull that touches the water for a second is not told to take off; one that sits on it is.)
    if (!g.isAirborne() && this.downFor > 1.8) return 'up';
    const { x, z } = inCruiser(g.pos.e, g.pos.n);
    if ((this.laneFlown || this.offForm) && this.nearChair()) return 'land';
    if (this.sight === 'seen') {
      if (z < -HALF_LENGTH) return 'seenAhead';
      if (Math.abs(z) <= HALF_LENGTH) return Math.abs(x) < SIDE_X + GUNS.under ? 'seenHigh' : 'seenWide';
    }
    if (this.offForm || this.pastBooms(z)) return 'back';
    if (this.laneFlown) return x < 0 && z > LIGHTERS[0]!.z0 && z < HALF_LENGTH ? 'stern' : 'back';
    if (z < ROUND_Z) return 'bows';
    return z < LIGHTERS[0]!.z0 - 5 ? 'round' : 'lane';
  }

  override prompt(): string {
    const k = this.key();
    return k ? S.prompts[k] : '';
  }

  /** Nothing in the exercise is a drop or a carry, and nothing flies over it. */
  override quietSky(): boolean {
    return true;
  }

  override primaryDone(): boolean {
    return this.result !== undefined;
  }

  override computeResults(): Results {
    const r = super.computeResults();
    const x = this.result;
    if (!x) return r;
    return { ...r, lines: [], total: 0, grade: x.grade, gradeTitle: QUALIFIED_AS[x.grade], remarks: [], time: x.time, debrief: '', exercise: x };
  }
}
