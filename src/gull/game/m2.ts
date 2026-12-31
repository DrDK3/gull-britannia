/**
 * Mission 2 — The Inspection, on the real South Embankment.
 *
 * Colonel Grushkov reviews the garrison from a stand on the Embankment promenade. The Inspection Order (with the
 * submarine's berthing orders) lies on the lectern, watched by his adjutant, Lt Voronova.
 *
 * Scout from the rooftops, signal the Bomber Wing from the Royal Castle Hotel roof, lead a mass strike on the
 * formation as it passes the stand, and in the chaos take the Order to the Dorothy May in the Boat Float.
 *
 * The player flies as Bomber lead: bigger payload, a little heavier to turn.
 *
 * (sitting2) Sat a second time it is another problem on the same ground: m2second.ts has what changed (`this.again`).
 */
import { windOf } from './flight/wind';
import { WakeTrack } from './ambient';
import { AlertLevel } from './alert';
import { Guard, GuardState, type DistractionStep } from './guard';
import { Mode, type GullProfile, type Perch } from './gull';
import { ItemState, type Item } from './items';
import { M2Count } from './m2count';
import { HALYARD, TABLE, UmbrellaPlan } from './m2second';
import { Mission, type DropPoint, type MissionConditions, type Npc, type Objective, type Poop, type PoopTarget, type Prop } from './mission';
import { APPROACHES, type Approach } from './scoring';
import { AllyGull, AllyState, CHAOS_LINES, MarchState, Marcher } from './parade';
import { Rng } from './rng';
import { M2_STORY, bark, barks, beat, fill, guardLines, perch, pool, remark, secondBark, secondOf, sittingObjective, toast, type Sitting } from './story';
import { dropStep } from './flight/drop';
import { add, v3, type V3, type World } from './world';

const PI = Math.PI;
const WEST = -PI / 2;

/**
 * Wednesday 7 June 1967, 18.30 British Summer Time (17.30 UTC), the day before the new moon. The parade was called for
 * 10.55, but on a spring tide the river is near low water then and the Boat Float nearly dry, which would strand the
 * Dorothy May and keep the Marshal's launch off the steps: so the story has the garrison on parade all day, waiting
 * for the tide to serve (docs/story/bible.md). High water springs is in the early evening here; the time and height
 * are plausible, not taken from a 1967 tide table (SOURCES.md).
 */
export const M2_CONDITIONS: MissionConditions = {
  startTime: '1967-06-07T17:30:00Z',
  windKn: 7,
  windFromDeg: 250,
  hwTime: '1967-06-07T18:20:00Z',
  hwHeightM: 4.7,
  lwHeightM: 0.6,
  sky: 'fair',
};

export const BOMBER_PROFILE: Partial<GullProfile> = {
  name: 'Bomber lead',
  maxPayload: 6,
  payloadRegen: 11,
  turnRate: 2.6,
  bankYawRate: 1.45,
  flapThrust: 6.1,
  maxSpeed: 30,
  poopCooldown: 0.28,
};

/** The stand on the promenade, facing west across the Embankment road. */
/**
 * handoff: (solids) The occasion's banner masts and the two flagstaffs by the stand, as the view draws them
 * (src/render/period/crowd.ts OCCASION_M2, src/gull/view/paradeDressing.ts: MAST_H, ARM_H, ARM, STAFF_H), solid at their
 * drawn thickness while File 2 is played. tests/gull/solids.test.ts holds these the same as the drawing's.
 */
export const M2_MASTS = {
  masts: [
    ...[264, 274, 297, 316, 336, 348].map((n) => ({ e: -293.0 + (n - 270) * 0.045 - 0.25, n, side: -1 })),
    ...[274, 284, 336, 348].map((n) => ({ e: -283.5 + (n - 270) * 0.045 + 0.3, n, side: 1 })),
  ],
  staffs: [
    { e: -278.0, n: 298.4 },
    { e: -278.0, n: 315.4 },
  ],
  /** A mast: its height to the ball's top, its radius; the arm's height and reach over the road (from the west kerb east). */
  mastH: 6.5,
  mastR: 0.07,
  armH: 5.9,
  arm: 0.95,
  staffH: 9.1,
  staffR: 0.085,
};

export const M2 = {
  stand: { e: -280.3, n: 306, w: 4, l: 12, deck: 1.6 },
  lectern: { e: -281.75, n: 306 },
  voronova: { e: -280.95, n: 305.1 },
  grushkov: { e: -279.9, n: 308.2 },
  general: { e: -279.9, n: 303.6 },
  refreshments: { e: -279.1, n: 301.2 },
  // (Kulik stood at -283.4, which is on the carriageway this far north: the road bears east. On the pavement now, as
  // far from the road's crown as Osipov, and clear of the column's right-hand file.)
  kulik: { e: -282.5, n: 318.5 },
  osipov: { e: -283.4, n: 293.5 },
  /** Borovsky on latrine duty, and the clerk in the crowd (people only: nothing in play depends on them). */
  borovsky: { e: -280.6, n: 266 },
  clerk: { e: -278.6, n: 318.5 },
  /**
   * The parade marches up and down the Embankment road, on its crown. The road is one straight run from the Hauley Road
   * corner to The Quay (public/geo roads, "South Embankment"), bearing 2.5° east of north: `paradeE(n)` below is its
   * line, and tests/gull/columnline.test.ts holds it to the road as drawn. (The column marched due north on -289.2
   * until 9 December: after the roads round narrowed the carriageway that put its left-hand file on the pavement at
   * the stand and its middle file there at the north end.)
   */
  paradeLine: { e0: -288.7, n0: 261, slope: 0.04365 },
  /**
   * Where the head of the column halts and turns about (m north). After the about turn the old rear rank leads, so
   * the head sets off 5.4 m back: from 262 marching north, and from 350 marching south, as it always has.
   */
  routeSouth: 256.6,
  routeNorth: 355.4,
  /** Between these the column is in front of the stand (its middle, m north): the white lines on the road. */
  zoneSouth: 286,
  zoneNorth: 326,
  speed: 1.3,
  /**
   * Where the men run when the formation breaks: the road between the ropes (src/render/period/crowd.ts OCCASION_M2),
   * half a metre inside the town's rope and a metre short of the companies lining the river side. East and west are
   * measured from the column's line (paradeE), so the area bears with the road. It was the whole width of the
   * Embankment while nobody stood there.
   */
  chaosArea: { eMin: -4.2, eMax: 3.4, nMin: 258, nMax: 354 },
  roost: { e: -372, n: 390 },
  /**
   * Where the file starts (agent parade2; R-10, "the first sight should show the parade"): on the station's roof at the
   * north end of the Embankment, the stand and the column in view to the south, 47 m from the nearest sentry and out of
   * everyone's sight. It started on St Saviour's roof, from which the fronts hide the whole route.
   */
  spawn: { e: -277, n: 365 },
  church: { e: -396, n: 346 },
  stationRoof: { e: -277, n: 372 },
  pile: { e: -266.5, n: 305 },
  dorothy: { e: -318, n: 392, yaw: 0.05 },
};

/**
 * The banner over the front of the stand (beats m2.banner_seen, m2.banner_down; Design C2.3), in the stand's frame
 * (x east, z south of its middle, heights above the deck): hung under the canopy's front edge, fixed at its north end,
 * its south end held up by one guy-rope to an iron peg on the pavement, tied with a clove hitch.
 */
export const BANNER = {
  /** The cloth: its west face's x, its top above the deck, its length and depth. */
  x: -1.9,
  top: 2.58,
  len: 11.5,
  depth: 0.6,
  /** The peg, south-west of the stand on the pavement, and the knot's height on it. */
  peg: { x: -2.6, z: 7.4 },
  knot: 0.3,
  /** From within this far of the knot (m), {interact} slips it. */
  reach: 1.4,
  /** How long the cloth takes to come down (s). */
  fall: 1.4,
  /** Mother mentions it once, to an operative looking at it from within this range (m) and this cone (°). */
  seenRange: 24,
  seenCone: 25,
};

/**
 * The Marshal's samovar (beat m2.samovar; Design C2.2), on the refreshment table, and the errand a hit in it sends the
 * Adjutant on: she will let nobody else touch it. In the table's frame (x east, z south, heights above the deck).
 */
export const SAMOVAR = {
  at: { x: 0.1, y: 0.85, z: -0.45 },
  /** The hit: a ball round the top of the urn (m). */
  radius: 0.42,
  top: 0.32,
  /** Where she goes: the table's north end, the top and the foot of the steps, and the tea urn by the station. */
  table: { e: -279.0, n: 302.35 },
  stepsTop: { e: -279.2, n: 311.7 },
  stepsFoot: { e: -279.2, n: 313.9 },
  urn: { e: -279.4, n: 320.5 },
  /** The steps (props.ts buildStand: the north end, east side): from the deck's edge to the pavement (m north). */
  steps: { eMin: -279.95, eMax: -278.55, n0: 312.0, n1: 313.6 },
  /** Her pace with it (a multiple of her walk), and how long the urn by the station keeps her. */
  pace: 1.15,
  fill: 3.5,
};

/**
 * The rest of the garrison on parade (fresh-eyes review R-10: "twelve men on an empty road"), drawn up since 10.55:
 * the regimental band in the mouth of Raleigh Street, opposite the saluting base, playing the column past; and two
 * companies lining the road on the promenade either side of the stand, in single rank, facing the road. They stand
 * fast whatever happens: a drop on one of them is a hit, logged as one, and breaks nothing. Nobody of them is in the
 * way of anything played (they are not solid, and see nothing); they draw on no generator.
 */
export const RANKS = {
  /** The band's front rank: its middle (it faces east, its files 1.2 m apart, the second rank 1.4 m behind). */
  band: { e: -294.4, n: 307.2, file: 1.2, rank: 1.4 },
  /** The bandmaster, before the band. */
  bandmaster: { e: -292.9, n: 307.2 },
  /**
   * The companies: lining the river side of the road, a step in from the kerb (which bears east going north, about 1 in
   * 22, as src/render/period/crowd.ts OCCASION_M2 has it), facing west across it, from n0 north, one every `interval` m.
   */
  companies: [
    { n0: 274.5, men: 10 },
    { n0: 323.5, men: 10 },
  ],
  /** The borough's worthies: three chairs in a row south of the stand, facing the road (the middle one here). */
  worthies: { e: -279.6, n: 296.1, gap: 0.65 },
  liningE: (n: number) => -283.5 + (n - 270) * 0.045 - 0.4,
  interval: 1.5,
};
/**
 * How long the band stops after the formation breaks (s): two bars of the file's march (score.ts m2, 112 to the
 * minute), in which only the bass drum carries on. Then the bandmaster has them pick it up again.
 */
export const BAND_FALTER = 4.3;

export const HITS_TO_BREAK = 4;
export const CHAOS_TIME = 32;
/** The column's line: how far east the crown of the Embankment road is at `n` metres north (M2.paradeLine). */
export function paradeE(n: number): number {
  const L = M2.paradeLine;
  return L.e0 + Math.max(0, n - L.n0) * L.slope;
}
/** The line's bearing (radians east of north) where it runs straight, north of the Hauley Road corner. */
export const PARADE_BEARING = Math.atan(M2.paradeLine.slope);
/** M2.chaosArea as the men use it (Marcher): its east and west bounds are about the line at each `n`. */
const CHAOS_AREA = { ...M2.chaosArea, lineE: paradeE };
/** The parade's spacing (m): between files (across) and ranks (along). The Wing's box matches it. */
const FILE = 1.6;
const RANK = 1.8;
const STILL: V3 = v3();
/** The halt at each end of the beat (s), with an about turn halfway through it. */
const TURN_TIME = 3;
/** From the front rank to the rear (m). */
const COLUMN_LENGTH = 3 * RANK;

/** Where the head of the column is, which way it marches (+1 north), and the halt at the end of a beat. */
interface Column {
  anchorN: number;
  dir: number;
  turnTimer: number;
}

/**
 * The column's march for `dt` seconds: up the road, a halt at the end of the beat, an about turn halfway through the
 * halt, and back. Returns true on the step of the about turn. At an about turn every man turns where he stands, so the
 * rear rank becomes the head: nobody moves (Mission2.updateParade swaps the slots). (The column used to march through
 * itself to its old order, some men at a run.)
 */
function stepColumn(c: Column, dt: number): boolean {
  if (c.turnTimer > 0) {
    const was = c.turnTimer;
    c.turnTimer -= dt;
    if (was > TURN_TIME / 2 && c.turnTimer <= TURN_TIME / 2) {
      c.anchorN -= c.dir * COLUMN_LENGTH;
      c.dir = -c.dir;
      return true;
    }
    return false;
  }
  c.anchorN += c.dir * M2.speed * dt;
  if (c.anchorN > M2.routeNorth || c.anchorN < M2.routeSouth) {
    c.anchorN = Math.max(M2.routeSouth, Math.min(M2.routeNorth, c.anchorN));
    c.turnTimer = TURN_TIME;
  }
  return false;
}
/**
 * How long after the column leaves the zone a hit still counts (s): the longest a released drop of the Wing's takes
 * to land (a wingman's delay and the fall), so that a pass released between the lines is never judged outside them.
 */
export const ZONE_GRACE = 2.5;
/** The Wing's drops, along the leader's track from the leader's mark (m): the rear pair lay the near two, the front pair
 * the far two (spawnPoop). */
const REAR_PAIR = [-RANK, 0] as const;
const FRONT_PAIR = [RANK, 2 * RANK] as const;
/** The step of the Wing's landing prediction (s): as the leader's (Gull.predictDrop). */
const PREDICT_DT = 0.06;

/** Where one of the Wing's drops would land (Mission2.wingPrediction). */
export interface WingMark {
  point: V3;
  /** It would land on a man of the column. */
  onTarget: boolean;
  /** Which wingman (index in `allies`), and how far past the leader's mark along the track it is meant to land (m). */
  ally: number;
  along: number;
}

/** A pass is over this long after the leader's last release (s), once every drop of the Wing's has landed. */
const PASS_OVER = 3;
/** (lastfiles, V-9) After this many passes without a strike Mother says how; after this many the ring helps (dropHelp). */
export const STRIKE_HELP = { how: 2, ring: 4 } as const;
/**
 * (W-11) The flight home. With the Order aboard the file runs on while the radio has its say: Mother's lines, then the
 * Wing's (the story's `m2.home`), each said as the one before it is read (within `lead` seconds), the Padre's grace
 * last; then the sheet. It ends `cap` seconds after the delivery at the latest, and nothing in it can be lost. Before,
 * the sheet came three seconds after the delivery with two of Mother's lines unread, and a player who took the Order
 * in under a minute heard none of the Wing at all: every line of theirs was colour, and the radio was never quiet.
 * These three are not colour: they are the file's last words, and wait their turn like any line.
 */
export const LAP = { cap: 40, lead: 0.5 } as const;

/**
 * (W-3, the sixth review) The run. The strike's marker used to stand on the column's head, where a literal player held
 * {land} and came down among the men; the one prompt that named {poop} named it wherever the gull was. Now the marker
 * leads a run along the road over the column, and the screen names {poop} only when a drop let go a reaction's time
 * from now would break the formation.
 */
export const RUN = {
  /** The ends of the run, on the road's crown (m north): clear air at the marker's height, and room to turn. */
  south: 232,
  north: 396,
  /** Within this of an end the run turns round (m). */
  turn: 10,
  /** A gull this far from the road's crown, or on its feet, is shown the nearer end; nearer, the lead ahead (m). */
  near: 25,
  /** How far ahead of the gull along the road the marker leads (m). */
  ahead: 24,
  /** The marker's height over the road (m). */
  h: 8,
  /** "Now" is said this long before the moment (s): a reader's reaction. */
  lead: 0.3,
  /** Of the Wing's eight marks, how many on the men make "now": two to spare over HITS_TO_BREAK (a drop scatters). */
  marks: HITS_TO_BREAK + 2,
  /** "Now" stays up at least this long (s), and is looked for only within this of the column (m). */
  hold: 0.6,
  reach: 60,
  /** "Along the column" is said from this long before the column is between the lines (s). */
  due: 6,
  /** A pass: within `over` m of the column's middle (flat), then `gone` m from it; with nothing dropped, a dry one. */
  over: 9,
  gone: 28,
  /** No dry pass is begun within this of the Wing's last pass being judged (s): that was the same pass, let go early. */
  afterJudged: 10,
  /**
   * The Wing is formed up when each is within this of its place behind the leader (m). (Within 1.5 m, as beats.ts
   * has it for m2.formed, a gull still closing on its place put five marks on the men and two drops.)
   */
  formed: 0.5,
  /** The run's speed (m/s) for working the wind's push on a drop, and how often that is worked (s). */
  speed: 12,
  driftEvery: 0.5,
} as const;
/** What the screen says of the strike while it is to be made (Mission2.strikeKey). */
export type StrikeKey = 'round' | 'notYet' | 'along' | 'now' | 'brolly' | 'watched';

/**
 * (sitting2) The second sitting's clock: the launch goes when the tide does. The column starts where it does so that it
 * passes the stand four times before then (the first under the umbrella drill); she is called away from the lectern for
 * `away` seconds in two parts after a break (22 in the first sitting: she has seen one before); and the sheet is up
 * within `lap` seconds of the Order coming aboard, however full the radio.
 */
export const SECOND2 = { launch: 255, clock: '18.34', anchorN: 320, away: [7, 4] as const, lap: 21 } as const;

/** File 2's words (story/m2.ts): perches, objectives and the Commandant's lines, by name. */
const P = (id: string) => perch('m2', id);
const G = (key: string) => barks('m2', 'grushkov', key);

export class Mission2 extends Mission {
  voronova!: Guard;
  kulik!: Guard;
  osipov!: Guard;
  grushkov!: Npc;
  general!: Npc;
  document!: Item;
  pot!: DropPoint;
  roostPerch!: Perch;
  deckTop = 0;
  anchorN = 342;
  dir = -1;
  /** The halt at the end of the beat (s left). */
  turnTimer = 0;
  private hitTimes: number[] = [];
  chaosTimer = 0;
  brokenCount = 0;
  private flockOut = false;
  private releaseTime = -100;
  delivered = false;
  /** (W-11) When the Order came aboard (the mission's time, s), and how many of the Wing's lines home have been said. */
  private deliveredAt = -1;

  /** (W-12) Once the thing is home the file's last words are its own: no colour that was waiting is said. */
  protected override keptOpen(): boolean {
    return this.deliveredAt < 0;
  }
  private lapLines = 0;
  /** (the lead, O-108) When the last of the Wing's words will have been read: the sheet waits for that, and for nothing said after it. */
  private lapEnd = -1;
  /** (the lead, O-108) The Wing has this file's last words: the narrator's remark on the delivery is not said over them. */
  override readonly ownLastWords = true;
  private speechT = 0;
  private theftAnnounced = false;
  private passHits = 0;
  /** Mother has already said how this pass went (enough hits, in the wrong place). */
  private passJudged = false;
  /** (lastfiles, V-9) Passes of the Wing that did not break the formation: after two Mother says how, after four the ring helps. */
  passesMissed = 0;
  /** (W-3) Which way the run goes (+1 north), and "now" on the screen until this (mission seconds). */
  runDir = -1;
  private nowUntil = -100;
  private strikeMemo: { t: number; key: StrikeKey | undefined } = { t: -1, key: undefined };
  private driftMemo = { t: -100, east: 0 };
  /** (W-3) Over the column between the lines with the Wing behind, and whether a pass was being judged as it came over. */
  private overColumn = false;
  private overDry = false;
  /** When the Wing's last pass was judged (mission seconds): a gull over the column just after it is not on a new pass. */
  private judgedAt = -100;
  /** Passes over the column with nothing dropped. */
  dryPasses = 0;
  /** The Wing has been signalled once from the roof: the call carries from anywhere now. */
  private wingCalled = false;
  private poseTimers = new Map<Npc, { t: number; then: string }>();
  private reformTimer = 0;
  private reformWait = 0;
  /** When the column was last in the zone (mission seconds). */
  private zoneSeenT = -100;
  private wasInZone = false;
  /** Hits on the Marshal's greatcoat: the leader's own, and the Wing's. */
  readonly marshalHits = { leader: 0, wing: 0 };
  /** The banner (BANNER): the prop the view draws, and when its hitch was slipped (mission seconds). */
  bannerProp!: Prop;
  bannerDownAt: number | undefined;
  /** What the Adjutant was about when the Order left the lectern: 'banner', 'samovar', 'chaos', or '' (nothing). */
  orderTakenDuring: string | undefined;
  /** The samovar (SAMOVAR): the prop, its target, and where it is ('table', 'carried', or 'spoilt' between). */
  samovar!: Prop;
  samovarTarget!: PoopTarget;
  samovarHits = 0;
  /** The band (the bandmaster first) and the companies lining the road (RANKS): among `npcs`, drawn as everyone is. */
  readonly band: Npc[] = [];
  readonly ranks: Npc[] = [];
  /** The band has stopped since the formation broke, all but the bass drum (s left; BAND_FALTER). */
  bandFalter = 0;
  /** Times the ranks have been hit (a line now and then, chosen by count, not by chance). */
  private ranksHit = 0;
  /** The companies' muttering: seconds to the next line, and how many have been said (each picks the next by count). */
  private rankTalk = 14;
  private rankSaid = 0;
  private seed = 1967;
  /** (sitting2) The second sitting's umbrellas, glasses and halyard; undefined in the first. */
  again: UmbrellaPlan | undefined;
  /** (O-129) The count: gulls called down among the companies, and who goes to count them (first sitting; m2count.ts). */
  count: M2Count | undefined;
  /** (sitting2) What lost it, if anything has. */
  lostTo: 'tide' | 'lockdown' | undefined;
  /** (sitting2) Times the column has come before the stand, and how many there will have been when the launch goes. */
  passN = 0;
  private passOf = { t: -100, n: 0 };
  /** Hits on open umbrellas this pass. */
  private brollyHits = 0;

  constructor(world: World, seed = 1967, sitting: Sitting = 1) {
    super(world, seed);
    this.seed = seed;
    this.sitting = sitting;
    // handoff: flight. The day's wind blows over the town (flight/wind.ts).
    world.setWind(windOf(M2_CONDITIONS, seed));
  }

  private top(p: { e: number; n: number }): number {
    return this.world.cellTop(p.e, p.n);
  }

  /** What the perches are there to watch (Mission.perchLooks): the gull turns to it as it settles. */
  protected override perchLooks(): Record<string, V3 | undefined> {
    return {
      station: this.chestOf('voronova'),
      // Out over the parade's road from the top of the stand.
      canopy: v3(paradeE(306), 306, this.world.groundAt(paradeE(306), 306) + 1),
      pile: this.again ? v3(TABLE.e, TABLE.n, this.quayFoot(TABLE.e, TABLE.n) + 0.8) : this.chestOf('voronova'),
      'dorothy:wheelhouse': this.propAt('dorothy:pot', 0.3),
    };
  }

  protected setup(): void {
    this.id = 'm2';
    this.alarmedBeat = 'm2.alarmed';
    this.title = M2_STORY.title;
    this.parTime = 360;
    const again = this.sitting === 2;
    const O = (id: string) => sittingObjective('m2', id, this.sitting);
    if (again) this.anchorN = SECOND2.anchorN;
    // (the lead, D85) The Embankment is closed for the review, and the Totnes boat does not run: since Town Jetty went
    // (it is of 1986) she lies at the Embankment's wall behind the stand at this hour (src/gull/view/river1967.ts
    // TOTNES_LANDING), her saloon between the mooring pile and the lectern.
    this.hiddenVessels = ['Totnes to Dartmouth Ferry'];
    const W = this.world;
    const wl = W.waterLevel;
    const S = M2.stand;
    const ground = W.groundAt(S.e, S.n);
    const deck = ground + S.deck;
    this.deckTop = deck;

    // The reviewing stand: deck, steps, canopy on four posts, lectern, refreshment table.
    const yaw = 0;
    this.addProp({
      id: 'stand',
      kind: 'stand',
      pos: v3(S.e, S.n, ground),
      yaw,
      // (topBanner: the banner under the canopy's front is the mission's own prop, 'banner', which can come down.)
      data: { w: S.w, l: S.l, deck: S.deck, topBanner: false },
      solids: [
        { solid: this.box(S.e, S.n, 0, S.w / 2, S.l / 2, ground, deck), dh0: 0, dh1: S.deck },
        { solid: this.box(S.e, S.n, 0, S.w / 2 + 0.3, S.l / 2 + 0.3, deck + 3.0, deck + 3.16), dh0: S.deck + 3, dh1: S.deck + 3.16 },
        ...[-1, 1].flatMap((a) => [-1, 1].map((b) => ({ solid: this.cyl(S.e + a * (S.w / 2 - 0.2), S.n + b * (S.l / 2 - 0.2), 0.09, deck, deck + 3), dh0: S.deck, dh1: S.deck + 3 }))),
        { solid: this.box(M2.lectern.e, M2.lectern.n, 0, 0.3, 0.4, deck, deck + 1.13), dh0: S.deck, dh1: S.deck + 1.13 },
        { solid: this.box(M2.refreshments.e, M2.refreshments.n, 0, 0.5, 0.7, deck, deck + 0.84), dh0: S.deck, dh1: S.deck + 0.84 },
      ],
    });
    // handoff: (solids) The banner masts with their arms over the road, and the flagstaffs (M2_MASTS).
    for (const mt of M2_MASTS.masts) {
      const g = W.groundAt(mt.e, mt.n);
      W.addSolid(this.cyl(mt.e, mt.n, M2_MASTS.mastR, g, g + M2_MASTS.mastH, 'post'));
      W.addSolid(this.box(mt.e - (mt.side * M2_MASTS.arm) / 2, mt.n, 0, M2_MASTS.arm / 2, 0.06, g + M2_MASTS.armH - 0.06, g + M2_MASTS.armH + 0.06, 'arm'));
    }
    for (const st of M2_MASTS.staffs) {
      const g = W.groundAt(st.e, st.n);
      W.addSolid(this.cyl(st.e, st.n, M2_MASTS.staffR, g, g + M2_MASTS.staffH, 'post'));
    }
    this.addProp({ id: 'lectern', kind: 'lectern', pos: v3(M2.lectern.e, M2.lectern.n, deck), yaw: -PI / 2 });
    // (samovar: the samovar is the mission's own prop, which she can carry off.)
    this.addProp({ id: 'refreshments', kind: 'refreshments', pos: v3(M2.refreshments.e, M2.refreshments.n, deck), yaw: 0, data: { samovar: false } });
    this.samovar = this.addProp({ id: 'samovar', kind: 'samovar', pos: this.samovarHome(deck), yaw: 0, visible: !again, data: { carried: false, fresh: true } });
    // The banner and its guy-rope (drawn by the view from `fall`, 0 hung to 1 down).
    this.bannerProp = this.addProp({ id: 'banner', kind: 'banner', pos: v3(S.e, S.n, ground), yaw: 0, data: { deck: S.deck, peg: W.groundAt(S.e + BANNER.peg.x, S.n - BANNER.peg.z) - ground, fall: 0 }, visible: !again });
    this.spawnGull(v3(M2.spawn.e, M2.spawn.n, this.top(M2.spawn) + 0.35), Math.atan2(S.e - M2.spawn.e, S.n - M2.spawn.n), BOMBER_PROFILE);
    // The first sight (the Ready gate): behind and above the gull on the station roof, looking down the Embankment over
    // the band and the crowd to the stand, the column marching below it, all clear of the Ready card
    // (tools/parade2/spawn.ts found it; tests/gull/camera.test.ts holds it).
    this.gateView = { toward: { e: -282, n: 306 }, dist: 8, up: 5, pitchDeg: 4, side: 1 };

    // Perches.
    this.addPerch('church', v3(M2.church.e, M2.church.n, this.top(M2.church)), P('church').name, P('church').hint);
    this.roostPerch = this.addPerch('roost', v3(M2.roost.e, M2.roost.n, this.top(M2.roost)), P('roost').name, P('roost').hint);
    this.addPerch('station', v3(M2.stationRoof.e, M2.stationRoof.n, this.top(M2.stationRoof)), P('station').name, P('station').hint);
    this.addPerch('canopy', v3(S.e, S.n, deck + 3.16), P('canopy').name, P('canopy').hint);
    // A mooring pile in the river behind the stand: a clear view of the lectern, and nobody on parade looks that way.
    const pile = M2.pile;
    const pileTop = 4.6;
    this.addProp({ id: 'pile', kind: 'pile', pos: v3(pile.e, pile.n, W.cellTop(pile.e, pile.n)), yaw: 0, data: { top: pileTop }, solids: [{ solid: this.cyl(pile.e, pile.n, 0.22, -6, pileTop), dh0: 0, dh1: 0 }] });
    this.addPerch('pile', v3(pile.e, pile.n, pileTop), P('pile').name, P('pile').hint);

    // The Dorothy May in the Boat Float, again.
    const dm = M2.dorothy;
    const deckH = 0.95;
    this.addProp({
      id: 'dorothy',
      kind: 'crabber',
      pos: v3(dm.e, dm.n, wl),
      yaw: dm.yaw,
      float: 0,
      data: { name: 'DOROTHY MAY', colour: 0x7a2424 },
      solids: [
        { solid: this.box(dm.e, dm.n, -dm.yaw, 1.7, 5, wl - 0.8, wl + deckH), dh0: -0.8, dh1: deckH },
        { solid: this.box(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, -dm.yaw, 0.9, 1.0, wl + deckH, wl + deckH + 1.9), dh0: deckH, dh1: deckH + 1.9 },
      ],
    });
    const potAt = v3(dm.e - Math.sin(dm.yaw) * 3, dm.n - Math.cos(dm.yaw) * 3, wl + deckH);
    this.addProp({ id: 'dorothy:pot', kind: 'lobster_pot', pos: potAt, yaw: dm.yaw, float: deckH });
    this.addPerch('dorothy:wheelhouse', v3(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, wl + deckH + 1.9), P('dorothy:wheelhouse').name, P('dorothy:wheelhouse').hint);
    this.pot = this.addDrop('dorothy:pot', v3(potAt.e, potAt.n, potAt.h + 0.3), 'the lobster pot on the Dorothy May', ['document'], 'lobster_pot', 2.6);

    // The Order on the lectern; refreshments for the visiting Marshal.
    this.document = this.addItem('document', v3(M2.lectern.e, M2.lectern.n, deck + 1.17), PI / 2, 'the lectern');
    this.restricted.push({ e: M2.lectern.e, n: M2.lectern.n, h: deck, radius: 4.5, height: 4 });
    this.addItem('bun', v3(M2.refreshments.e - 0.1, M2.refreshments.n - 0.3, deck + 0.86), 0, 'the refreshment table');
    this.addItem('bun', v3(M2.refreshments.e + 0.15, M2.refreshments.n + 0.2, deck + 0.86), 0, 'the refreshment table');
    this.addItem('crust', v3(-281.5, 331, W.groundAt(-281.5, 331) + 0.02), 0.3);
    this.addAmbientGulls(deck);

    // Officers on the stand.
    this.grushkov = { id: 'grushkov', style: 'officer', pos: v3(M2.grushkov.e, M2.grushkov.n, deck), yaw: WEST, anim: 'attention', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.general = { id: 'general', style: 'officer', pos: v3(M2.general.e, M2.general.n, deck), yaw: WEST, anim: 'attention', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.grushkov, this.general);
    // File 1's consequences, in the crowd: Private Borovsky on latrines with a scrubbing brush at the south end, and Mr
    // Widger standing where his bench was, north of the stand (beats m2.borovsky and m2.clerk; places unverified).
    const at = (e: number, n: number) => v3(e, n, W.groundAt(e, n));
    this.npcs.push(
      { id: 'borovsky', style: 'soldier', pos: at(M2.borovsky.e, M2.borovsky.n), yaw: WEST, anim: 'scrub', headYaw: 0, headPitch: 0, phase: 0, moving: false },
      { id: 'clerk', style: 'civilian', pos: at(M2.clerk.e, M2.clerk.n), yaw: PI, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false },
    );

    // Lt Voronova at the lectern.
    const v = new Guard('voronova', 'Lt Voronova', this, this.rng);
    v.style = 'officer';
    v.routineText = 'adjutant · guards the Order';
    v.viewRange = 28;
    v.fovDeg = 120;
    v.canThrow = false;
    // On the deck; down the steps at its north end, and on the pavement, for the samovar's errand.
    v.groundOverride = (e, n) => this.standGround(e, n, deck);
    v.area = { eMin: S.e - S.w / 2 + 0.3, eMax: S.e + S.w / 2 - 0.3, nMin: S.n - S.l / 2 + 0.4, nMax: S.n + S.l / 2 - 0.4 };
    v.routine = [
      { ...M2.voronova, yaw: WEST, wait: 9, anim: 'idle' },
      { ...M2.voronova, yaw: -2.36, wait: 4, anim: 'read' },
      { ...M2.voronova, yaw: -0.94, wait: 5, anim: 'idle' },
    ];
    // Only her own kinds of line, as before.
    v.lines = guardLines(pool('m2', 'voronova'));
    this.voronova = this.addGuard(v);
    v.guardedItem = this.document;
    v.distractions['tea'] = this.samovarErrand();
    this.samovarTarget = this.addTarget({ kind: 'tea', radius: SAMOVAR.radius, pos: () => add(this.samovar.pos, v3(0, 0, SAMOVAR.top)), guard: v, active: () => !again && this.samovar.data?.['carried'] !== true && !this.completed });
    this.kulik = this.standSentry('kulik', 'Pte. Kulik', M2.kulik, 0, WEST);
    this.kulik.lines = { ...this.kulik.lines, ...guardLines(pool('m2', 'kulik')) };
    this.osipov = this.standSentry('osipov', 'Pte. Osipov', M2.osipov, PI, PI / 2);
    this.osipov.lines = { ...this.osipov.lines, ...guardLines(pool('m2', 'osipov')) };
    this.drawUpRanks();

    // The parade: twelve men, three files, four ranks.
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const slot = { x: (c - 1) * FILE, y: r * RANK };
        const n = this.anchorN - this.dir * slot.y;
        // Each man draws on a generator of his own (seeded from the mission's), so that how the section scatters does
        // not depend on the order in which twelve men happen to reach their marks, nor shift everything else's draws.
        const own = new Rng((this.seed * 7919 + r * 31 + c * 7 + 1) >>> 0);
        const mm = new Marcher(`marcher-${r}-${c}`, slot, v3(paradeE(n) + slot.x, n, W.groundAt(paradeE(n) + slot.x, n)), own, (e, nn) => W.groundAt(e, nn));
        this.marchers.push(mm);
        const vel = () => (mm.state === MarchState.March ? this.marchVelocity() : STILL);
        this.addTarget({ kind: 'soldier', radius: 0.72, pos: () => v3(mm.pos.e, mm.pos.n, mm.pos.h + 1.7), vel, owner: mm });
        this.addTarget({ kind: 'soldier', radius: 0.5, pos: () => v3(mm.pos.e, mm.pos.n, mm.pos.h + 1.2), vel, owner: mm });
      }
    }
    this.updateParade(0);
    for (const mm of this.marchers) mm.pos = { ...mm.target };

    // The Bomber Wing, waiting on the hotel roof: a tight box matched to the parade's files and ranks, so that flying
    // along the column puts each wingman over an outer file (see spawnPoop for how their drops are laid).
    const names = ['Gristle', 'Mrs Wimbush', 'Old Nelson', 'The Padre'];
    const slots = [
      { x: -FILE, y: -0.15, z: RANK },
      { x: FILE, y: -0.15, z: RANK },
      { x: -FILE, y: -0.3, z: 2 * RANK },
      { x: FILE, y: -0.3, z: 2 * RANK },
    ];
    const ro = M2.roost;
    [-4.4, -3.1, 1.8, 3.1].forEach((dn, i) => {
      const at = { e: ro.e, n: ro.n + dn };
      this.allies.push(new AllyGull(names[i]!, v3(at.e, at.n, this.top(at) + 0.25), slots[i]!, this.rng));
    });

    if (again) this.setUpAgain(O);
    else {
      this.count = new M2Count(this);
      this.addObjective('scout', O('scout'), v3(M2.voronova.e, M2.voronova.n, deck + 1.7));
      this.addObjective('signal', O('signal'), this.roostPerch.pos, false, 'hidden');
      this.addObjective('strike', O('strike'), () => this.runMarker(), false, 'hidden');
      this.addObjective('document', O('document'), () => this.document.pos, false, 'hidden');
      this.addObjective('deliver', O('deliver'), this.pot.pos, false, 'hidden');
      this.addObjective('bun', O('bun'), undefined, true);
    }

    // The Marshal's greatcoat: last in the list, so that anything over the parade hits the parade first.
    const gen = this.general;
    this.addTarget({ kind: 'officer', radius: 0.55, pos: () => v3(gen.pos.e, gen.pos.n, gen.pos.h + 1.45), owner: gen });
  }

  // ------------------------------------------------------------------ the second sitting (m2second.ts)

  /** The table and its book, the glasses, the hitches; no lessons, and every plate at once. */
  private setUpAgain(O: (id: string) => string): void {
    const g = this.quayFoot(TABLE.e, TABLE.n);
    for (const who of [this.kulik, this.osipov]) who.groundOverride = (e, n) => this.quayFoot(e, n);
    this.addProp({ id: 'signing', kind: 'signing_table', pos: v3(TABLE.e, TABLE.n, g), yaw: 0, solids: [{ solid: this.box(TABLE.e, TABLE.n, 0, TABLE.w / 2, TABLE.l / 2, g, g + TABLE.h), dh0: 0, dh1: TABLE.h }] });
    const glasses = this.addItem('binoculars', v3(TABLE.e, TABLE.n + 0.12, g + TABLE.h + 0.03), 0, 'the table behind the stand');
    this.document.locked = true;
    // From the lectern to the south staff's halyard (drawn by the view; `slip` counts the hitches gone).
    this.addProp({ id: 'halyard', kind: 'halyard', pos: v3(M2.lectern.e, M2.lectern.n, this.deckTop), yaw: 0, data: { slip: 0 } });
    this.again = new UmbrellaPlan(this, glasses);
    this.lessonsSkipped = true;
    this.deadline = this.launch;
    this.addObjective('scout', O('scout'), () => this[this.again!.holder ?? 'kulik'].headPosition());
    this.addObjective('glasses', O('glasses'), () => this.again!.mark(), false, 'hidden');
    this.addObjective('signal', O('signal'), this.roostPerch.pos, false, 'hidden');
    this.addObjective('strike', O('strike'), () => this.runMarker(), false, 'hidden');
    this.addObjective('document', O('document'), () => this.document.pos, false, 'hidden');
    this.addObjective('deliver', O('deliver'), this.pot.pos, false, 'hidden');
  }

  /**
   * What is drawn underfoot behind the stand. The quay is laid out over the river's bank there, 1.5 m above the terrain at
   * its edge, which `groundAt` takes for a roof over somebody's head (in the game: the tests' town has no terrain).
   */
  private quayFoot(e: number, n: number): number {
    return e > -278.4 && e < -274.5 && n > 285 && n < 325 ? this.world.footAt(e, n) : this.world.groundAt(e, n);
  }

  private readonly launch = { label: 'Launch leaves', clock: SECOND2.clock, at: SECOND2.launch };

  postOf(k: 'kulik' | 'osipov'): { e: number; n: number } {
    return M2[k];
  }

  perchById(id: string): Perch {
    return this.perches.find((p) => p.id === id)!;
  }

  /** The Wing up behind the leader, or coming round to him: what the man with the glasses is looking for. */
  wingAloft(): boolean {
    return this.flockOut && this.gull.isAirborne() && this.allies.some((a) => a.state === AllyState.Follow);
  }

  /** The book is signed and the glasses are not there: the garrison has met somebody, if it had not already. */
  glassesMissed(): void {
    this.sfx('whistle', this.osipov.headPosition(), 0);
    if (this.alert.level === AlertLevel.Calm) this.raiseAlert('script', 10);
  }

  private tickAgain(p: UmbrellaPlan, dt: number): void {
    if (this.completed && this.lostTo) return;
    const inZone = this.inZone();
    if (inZone && !this.wasInZone) this.passN++;
    p.tick(dt);
    const hal = this.props.find((x) => x.id === 'halyard')!.data!;
    hal['slip'] = HALYARD.hitches - p.hitches;
    // The glasses out of reach: the river has them, and they do not float.
    if (p.gone && this.objectiveState('glasses') === 'active') {
      if (p.glasses.onWater) p.glasses.consume();
      this.completeObjective('glasses');
      this.sayLineOnce('glasses_gone', 'm2.second.glasses_gone');
      if (this.objectiveState('signal') === 'hidden') this.setObjective('signal', 'active');
    }
    const doc = this.document;
    const v = this.voronova;
    const there = doc.state === ItemState.Placed || doc.state === ItemState.CarriedByGuard;
    // She is back, and the Order is still there: the hitches again, and the parade to be broken again.
    // (By the lectern is enough, on her round or with her eye on a gull: a marker left there calls the gull back under it.)
    if (doc.state === ItemState.Placed && this.handOnIt() && this.chaosTimer < CHAOS_TIME - 3) {
      if (p.hitches < HALYARD.hitches) {
        p.hitches = HALYARD.hitches;
        p.flagAt = -1;
        doc.locked = true;
        v.say(secondBark('m2', 'voronova', 'again'), 3.5);
      }
      if (this.objectiveState('document') === 'active') {
        this.setObjective('document', 'hidden');
        this.setObjective('strike', 'hidden');
        this.setObjective('signal', 'active');
        this.sayLine('m2.second.again', 0, undefined, () => this.objectiveState('signal') !== 'active');
      }
    }
    // The launch goes with the tide, and she sees the Order aboard it herself.
    this.deadline = there ? this.launch : undefined;
    // (With the Order gone there is nothing left to take indoors, and no warning of it.)
    this.alarmedBeat = there ? 'm2.alarmed' : undefined;
    if (there && this.elapsed >= SECOND2.launch) this.loseIt('tide');
  }

  private loseIt(why: NonNullable<Mission2['lostTo']>): void {
    if (this.completed || this.lostTo) return;
    this.lostTo = why;
    for (const o of this.objectives) if (o.state === 'active' || o.state === 'hidden') o.state = 'failed';
    this.sayLine(why === 'tide' ? 'm2.second.compromised' : 'm2.second.indoors');
    this.compromise(7);
  }

  protected override onAlertTop(): void {
    if (this.again && !this.delivered && this.beak !== this.document) this.loseIt('lockdown');
    super.onAlertTop();
  }

  /** How many times the column will have come before the stand when the launch goes, if nothing stops it. */
  passesInAll(): number {
    if (this.elapsed - this.passOf.t < 1) return this.passOf.n;
    const c = { anchorN: this.anchorN, dir: this.dir, turnTimer: this.turnTimer };
    let n = this.passN;
    let was = this.inZone();
    const step = 0.25;
    for (let t = this.elapsed; t < SECOND2.launch; t += step) {
      const mid = c.anchorN - c.dir * 1.5 * RANK;
      const now = mid >= M2.zoneSouth && mid <= M2.zoneNorth;
      if (now && !was) n++;
      was = now;
      stepColumn(c, step);
    }
    this.passOf = { t: this.elapsed, n };
    return n;
  }

  /** The Adjutant is at the lectern with her hand on the hitches: nothing slips under it. */
  private handOnIt(): boolean {
    const v = this.voronova;
    const kind = v.distractionKind();
    if ((kind === 'chaos' || kind === 'flag') && v.state === GuardState.Distracted) return false;
    return Math.hypot(v.pos.e - this.document.pos.e, v.pos.n - this.document.pos.n) < HALYARD.hand;
  }

  /** Within reach of the hitches, on its feet, with nothing in the bill. */
  private atHitches(): boolean {
    const p = this.again;
    if (!p || !this.running || this.completed || this.beak || p.hitches <= 0 || this.gull.mode !== Mode.Ground) return false;
    const d = this.document;
    const g = this.gull.pos;
    return d.state === ItemState.Placed && Math.hypot(g.e - d.pos.e, g.n - d.pos.n, g.h - d.pos.h) < HALYARD.reach;
  }

  /**
   * One hitch. With the second the Order comes away in the bill, and what it was holding up comes down: the garrison's
   * flag, which nobody on the Embankment may look away from until it has. (No rung for it: they are all saluting.)
   */
  private slipKnot(p: UmbrellaPlan): void {
    if (this.handOnIt()) {
      this.toast(this.words('held'), 'warn');
      return;
    }
    p.hitches--;
    this.sfx('grab', this.document.pos, -2, 0.7);
    if (p.hitches > 0) {
      this.toast(this.words('hitch'), 'good');
      return;
    }
    p.flagAt = this.elapsed;
    this.document.locked = false;
    this.sfx('bonk', v3(M2_MASTS.staffs[0]!.e, M2_MASTS.staffs[0]!.n, this.deckTop + 5), -2, 0.6);
    this.sayLineOnce('flag', 'm2.second.flag');
    // Everybody, to the flag.
    const staff = M2_MASTS.staffs[0]!;
    const to = (e: number, n: number) => Math.atan2(staff.e - e, staff.n - n);
    const t = HALYARD.fall + 1;
    this.pose2(this.grushkov, 'salute', t);
    this.pose2(this.general, 'salute', t);
    for (const r of this.ranks) this.pose2(r, 'salute', t);
    for (const g of [this.voronova, this.kulik, this.osipov]) {
      if (g.state === GuardState.Alert) continue;
      g.distractions['flag'] = [{ yaw: to(g.pos.e, g.pos.n), anim: 'salute', wait: t, busy: true, rapt: true, ...(g === this.voronova ? { say: secondBark('m2', 'voronova', 'flag') } : {}) }];
      // She knows the knots when she sees them.
      if (g === this.voronova) g.distractions['flag'].push({ yaw: to(g.pos.e, g.pos.n), anim: 'point', wait: 9, busy: true, say: secondBark('m2', 'voronova', 'untied') });
      g.startDistraction('flag');
    }
    super.interact();
  }

  private words(key: string, vars: Record<string, string | number> = {}): string {
    return fill(secondOf('m2')!.toasts![key]!, vars);
  }

  /** What the screen says of the glasses and the hitches (the second sitting), or nothing. */
  private againPrompt(p: UmbrellaPlan): string | undefined {
    if (this.completed || !this.running) return undefined;
    const g = this.gull;
    const air = g.isAirborne();
    // (Never "wait" under her eye: she does not look away from a gull that stays.)
    if (this.atHitches()) return this.handOnIt() ? this.words(this.voronova.state === GuardState.Routine ? 'hold' : 'seen') : this.words(p.hitches > 1 ? 'slip1' : 'slip2');
    const it = p.glasses;
    if (this.beak === it) {
      if (!air) return this.words('toRiver');
      const over = this.world.groundAt(g.pos.e, g.pos.n) < this.world.waterLevel && this.world.supportUnder(g.pos, 0.3).h <= this.world.waterLevel + 0.2;
      return this.words(over ? 'letGo' : 'toRiverAir');
    }
    if (this.objectiveState('document') === 'active' && g.isPerched() && g.perch?.id === 'canopy') return this.words('offRoof');
    if (this.objectiveState('scout') === 'active' && !this.planStrike()) return p.holder && this.lineOfSight(g.pos, this[p.holder].headPosition()) ? this.words('scout', { who: this[p.holder].name }) : undefined;
    if (this.objectiveState('glasses') !== 'active' || this.planStrike()) return undefined;
    if (it.state === ItemState.Loose) return this.nearGlasses(p) ? undefined : this.words(air ? 'takeAir' : 'take');
    const pile = this.perchById('pile');
    if (p.unattended()) return this.nearGlasses(p) ? undefined : this.words(air ? 'takeAir' : 'take');
    if (air) return this.words('pileAir');
    if (g.isPerched() && g.perch === pile) {
      if (!p.holder) return this.words('waitNext');
      return this.words(p.looker() ? 'waitLooks' : 'waitTable', { who: this[p.holder].name });
    }
    return this.words('pile');
  }

  private nearGlasses(p: UmbrellaPlan): boolean {
    return this.findGrabbable() === p.glasses;
  }

  /** The Wing is up and the strike is to be made: that comes before the glasses. */
  private planStrike(): boolean {
    return this.flockOut && this.objectiveState('strike') === 'active';
  }

  override currentOrder(): Objective | undefined {
    if (this.again && this.planStrike() && !this.beak) return this.objectives.find((o) => o.id === 'strike');
    return super.currentOrder();
  }

  override currentTarget(): V3 | undefined {
    if (this.again && this.planStrike() && !this.beak) return this.runMarker();
    return super.currentTarget();
  }

  /** With the Order to be fetched, {land} at it does not come down on the roof over it. */
  override findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined {
    const p = super.findPerch(from, look, maxDist, maxAngleDeg);
    return this.again && p?.id === 'canopy' && this.objectiveState('document') === 'active' ? undefined : p;
  }

  /** The Order can be stood beside while it is still made fast. */
  override snatchPlace(from: V3): ReturnType<Mission['snatchPlace']> {
    const d = this.document;
    if (!this.again || !d.locked) return super.snatchPlace(from);
    d.locked = false;
    const at = super.snatchPlace(from);
    d.locked = true;
    return at;
  }

  /** The end of the run nobody is looking from, while somebody is looking from the other: +1 north, −1 south. */
  private blindEnd(): 1 | -1 | undefined {
    const k = this.again?.looker();
    return k && ((-this.again!.lookDir(k)) as 1 | -1);
  }

  /** The Wing is at the end that is being looked at, beyond the man with the glasses. */
  private atWatchedEnd(): boolean {
    const end = this.blindEnd();
    const k = this.again?.looker();
    if (!end || !k) return false;
    return (this.gull.pos.n - this[k].pos.n) * -end > -4;
  }

  /**
   * The Embankment's other gulls on parade day: loafers on the station roof, a squabble on St Saviour's, circlers
   * over the Boat Float and the river, two begging by the refreshments, two working a boat's wake. (The Bomber Wing
   * are operatives, and are not among them.)
   */
  private addAmbientGulls(deck: number): void {
    const W = this.world;
    const f = this.flock;
    const wl = W.waterLevel;
    const top = (e: number, n: number) => v3(e, n, W.cellTop(e, n));
    f.addLoafer(top(M2.stationRoof.e - 2.5, M2.stationRoof.n + 3), 2.6);
    f.addLoafer(top(M2.stationRoof.e + 1.5, M2.stationRoof.n - 4), 1.2);
    f.addSquabble(top(M2.church.e + 5, M2.church.n + 4), 1.1, (e, n) => W.cellTop(e, n));
    f.addCircler(v3(M2.dorothy.e, M2.dorothy.n, wl + 27), 15, true);
    f.addCircler(v3(-252, 300, wl + 30), 18, false);
    f.addCircler(v3(-258, 345, wl + 24), 12, true);
    // On the pavement off the south end of the stand, below the refreshments: clear of the deck and of Osipov.
    const prom = { e: M2.stand.e - 1.7, n: M2.stand.n - M2.stand.l / 2 - 2.5 };
    const walk = (e: number, n: number) => W.groundAt(e, n);
    f.addBeggar(v3(prom.e, prom.n, deck), 2, walk);
    f.addBeggar(v3(prom.e, prom.n, deck), 2, walk);
    const wake = new WakeTrack(v3(-255, 110, wl), v3(-250, 335, wl), 2.2, 0.6);
    f.addFollower(() => wake);
    f.addFollower(() => wake);
    this.director = { tick: (dt) => wake.update(dt, this.world.waterLevel) };
  }

  /**
   * The band and the companies (RANKS). Each man is a person of the scene with a target on his cap and shoulders, so a
   * drop lands on him and not on the road through him; the targets come after the column's, which keep first claim.
   */
  private drawUpRanks(): void {
    const W = this.world;
    const man = (id: string, e: number, n: number, yaw: number, anim: string, list: Npc[]): void => {
      const p: Npc = { id, style: 'soldier', pos: v3(e, n, W.groundAt(e, n)), yaw, anim, headYaw: 0, headPitch: 0, phase: 0, moving: false };
      this.npcs.push(p);
      list.push(p);
      this.addTarget({ kind: 'soldier', radius: 0.55, pos: () => v3(p.pos.e, p.pos.n, p.pos.h + 1.55), owner: p });
    };
    const B = RANKS.band;
    const EAST = PI / 2;
    man('bandmaster', RANKS.bandmaster.e, RANKS.bandmaster.n, EAST, 'play', this.band);
    for (let r = 0; r < 2; r++) for (let f = 0; f < 4; f++) man(`band-${r * 4 + f}`, B.e - r * B.rank, B.n + (f - 1.5) * B.file, EAST, 'play', this.band);
    RANKS.companies.forEach((c, k) => {
      for (let i = 0; i < c.men; i++) man(`rank-${k}-${i}`, RANKS.liningE(c.n0 + i * RANKS.interval), c.n0 + i * RANKS.interval, WEST, 'attention', this.ranks);
    });
    // The borough's worthies on their chairs (drawn by the view: paradeDressing.ts), with a seat under them that is not
    // drawn and not solid, so that the view gives them no crate.
    const Wy = RANKS.worthies;
    const wh = W.groundAt(Wy.e, Wy.n);
    this.addProp({ id: 'worthies-seat', kind: 'bench', pos: v3(Wy.e, Wy.n, wh), yaw: WEST, visible: false });
    for (let i = 0; i < 3; i++) {
      const n = Wy.n + (i - 1) * Wy.gap;
      this.npcs.push({ id: `worthy-${i}`, style: 'civilian', pos: v3(Wy.e + 0.05, n, W.groundAt(Wy.e, n)), yaw: WEST, anim: 'sit', headYaw: 0, headPitch: 0, phase: 0, moving: false });
    }
  }

  /** The town has turned out (src/render/period/crowd.ts OCCASION_M2); it stirs while the parade is in pieces. */
  override occasion(): { stirred: boolean } {
    return { stirred: this.chaosTimer > 0 };
  }

  /** Where the band's music comes from: the middle of the band, at head height (the controller's music follows it). */
  override musicSource(): V3 | undefined {
    const B = RANKS.band;
    return v3(B.e - B.rank / 2, B.n, this.world.groundAt(B.e, B.n) + 1.6);
  }

  /** The band stops at the break, all but the bass drum; the bandmaster restarts it two bars on (BAND_FALTER). */
  private tickBand(dt: number): void {
    if (this.bandFalter <= 0) return;
    this.bandFalter -= dt;
    if (this.bandFalter > 0) return;
    for (const p of this.band) if (!this.poseTimers.has(p)) p.anim = 'play';
    this.say2(this.band[0]!, barks('m2', 'garrison', 'bandAgain')[0]!, 3);
    this.sfx('band_resume', this.musicSource(), -4);
  }

  private bandStops(): void {
    this.bandFalter = BAND_FALTER;
    // The bass drum (band-5, the middle of the second rank) carries on; everyone else looks up.
    for (const p of this.band) if (p.id !== 'band-5' && p.id !== 'bandmaster') p.anim = 'look_up';
    this.band[0]!.anim = 'outrage';
    this.say2(this.band[0]!, barks('m2', 'garrison', 'bandStops')[0]!, 3.5);
    this.sfx('band_falter', this.musicSource(), 0);
    // The companies stand fast. A man here and there turns his head to see, and back.
    this.ranks.forEach((p, i) => {
      if (i % 4 === 1) this.pose2(p, 'look_around', 2.5 + (i % 3) * 0.6);
    });
  }

  /** A drop on a man who is standing fast: a flinch, back to attention (or to his instrument), and now and then a word. */
  /**
   * The companies mutter, out of the side of the mouth: about the wait, now and then, when the gull is about (within
   * 40 m); about the gull, when it is over a man's head (within 7 m). Never while somebody else is speaking.
   */
  private tickRanks(dt: number): void {
    if (!this.running || this.completed || !this.ranks.length) return;
    this.rankTalk -= dt;
    if (this.rankTalk > 0) return;
    if (this.npcs.some((n) => n.speech)) {
      this.rankTalk = 3;
      return;
    }
    const g = this.gull.pos;
    let near: Npc | undefined;
    let best = Infinity;
    for (const p of this.ranks) {
      const d = Math.hypot(p.pos.e - g.e, p.pos.n - g.n, (p.pos.h - g.h) * 0.6);
      if (d < best) {
        best = d;
        near = p;
      }
    }
    if (!near || best > 40) {
      this.rankTalk = 4;
      return;
    }
    if (best < 7) this.rankLine('suspicious', near);
    else this.rankLine('calm', this.ranks[(this.rankSaid * 7 + 3) % this.ranks.length]);
    this.rankTalk = best < 7 ? 14 : 26;
  }

  /** (O-129) The companies have something else to say for `s` seconds. */
  quietRanks(s: number): void {
    this.rankTalk = Math.max(this.rankTalk, s);
  }

  /** (O-129) She has left the lectern: the Order may be had, strike or no strike (as with the samovar). */
  orderInReach(): void {
    if (this.objectiveState('document') === 'hidden') this.setObjective('document', 'active');
  }

  private rankLine(key: 'calm' | 'suspicious' | 'afterwards', p: Npc | undefined): void {
    if (!p || this.poseTimers.has(p)) return;
    const lines = barks('m2', 'garrison', key);
    this.say2(p, lines[this.rankSaid % lines.length]!, 3.5);
    this.rankSaid++;
  }

  private onRanksHit(p: Npc): void {
    const back = p.anim === 'play' || this.band.includes(p) ? 'play' : 'attention';
    this.pose2(p, 'look_up', 1.4, this.band.includes(p) && this.bandFalter > 0 && p.id !== 'band-5' ? 'look_up' : back);
    if (this.ranksHit++ % 3 === 0) {
      const lines = barks('m2', 'garrison', 'alarmed');
      this.say2(p, lines[Math.floor(this.ranksHit / 3) % lines.length]!, 3);
    }
  }

  private standSentry(id: string, name: string, at: { e: number; n: number }, yaw1: number, yaw2: number): Guard {
    const g = new Guard(id, name, this, this.rng);
    g.routineText = 'stand guard';
    g.viewRange = 22;
    g.area = { eMin: -296, eMax: -273, nMin: 262, nMax: 352 };
    g.routine = [
      { ...at, yaw: yaw1, wait: 7, anim: 'idle' },
      { ...at, yaw: yaw2, wait: 4, anim: 'idle' },
    ];
    return this.addGuard(g);
  }

  /** The head of the column (game coordinates). */
  anchor(): V3 {
    const e = paradeE(this.anchorN);
    return v3(e, this.anchorN, this.world.groundAt(e, this.anchorN));
  }

  /** How the column is moving (m/s): what a falling drop has to lead. */
  marchVelocity(): V3 {
    if (this.chaosTimer > 0 || this.turnTimer > 0 || this.reformTimer > 0) return STILL;
    // Along the road: north at the march's pace, and east with the road's bearing where it bears.
    const east = this.anchorN > M2.paradeLine.n0 ? M2.paradeLine.slope : 0;
    return v3(this.dir * M2.speed * east, this.dir * M2.speed, 0);
  }

  /** The middle of the column (m north): the head, less half the length of the ranks behind it. */
  columnN(): number {
    return this.anchorN - this.dir * 1.5 * RANK;
  }

  /**
   * The column is in front of the stand, between the white lines (M2.zoneSouth to zoneNorth, drawn on the road): a
   * strike released now counts. It is the middle of the column that is tested, so that at least half the men are
   * between the lines (M2-3: it used to be the head alone, and a column mostly in front of the stand could fail).
   */
  inZone(): boolean {
    const c = this.columnN();
    return this.chaosTimer <= 0 && c >= M2.zoneSouth && c <= M2.zoneNorth;
  }

  /** Whether hits landing now count as in front of the stand: in the zone, or out of it for less than a drop's fall. */
  strikeCounts(): boolean {
    return this.inZone() || this.elapsed - this.zoneSeenT <= ZONE_GRACE;
  }

  /**
   * The HUD's watch line while the strike is to be made (and while the Wing is to be signalled, so that the player can
   * time it): the column between the white lines and for how many seconds more, or how soon it will be. Nothing while
   * the parade is broken or re-forming.
   */
  override cue(): { text: string; live: boolean } | undefined {
    if (!this.running || this.completed || this.chaosTimer > 0 || this.reformTimer > 0) return undefined;
    if (this.objectiveState('strike') !== 'active' && this.objectiveState('signal') !== 'active') return undefined;
    const live = this.inZone();
    const s = Math.max(1, Math.ceil(this.zoneForecast(!live)));
    if (this.again) {
      if (live && this.again.up) return { text: this.words('cueBrolly'), live: false };
      return { text: this.words(live ? 'cueLive' : 'cueDue', { s, n: live ? this.passN : this.passN + 1, of: this.passesInAll() }), live };
    }
    return { text: fill(toast('m2', live ? 'cueLive' : 'cueDue'), { s }), live };
  }

  /** Seconds until the middle of the column is (`inside` true) or is no longer (false) between the white lines. */
  zoneForecast(inside: boolean): number {
    const c = { anchorN: this.anchorN, dir: this.dir, turnTimer: this.turnTimer };
    const step = 0.1;
    for (let t = 0; t < 200; t += step) {
      const mid = c.anchorN - c.dir * 1.5 * RANK;
      if ((mid >= M2.zoneSouth && mid <= M2.zoneNorth) === inside) return t;
      stepColumn(c, step);
    }
    return 200;
  }

  say2(n: Npc, text: string, t = 3.5): void {
    n.speech = { text, t };
  }

  pose2(n: Npc, anim: string, t?: number, then = 'attention'): void {
    n.anim = anim;
    if (t) this.poseTimers.set(n, { t, then });
    else this.poseTimers.delete(n);
  }

  protected override onStart(): void {
    this.music('mission');
    this.sayLine('m2.start');
    this.sayLine('m2.start', 1, undefined, () => this.objectiveState('scout') !== 'active'); // (U-3) moot once she is tagged
    if (this.again) this.passN = 1; // (it is before the stand already, under the drill)
    this.wasInZone = this.again ? true : this.wasInZone;
    this.say2(this.grushkov, G('calm')[0]!);
  }

  protected override tick(dt: number): void {
    this.updateParade(dt);
    if (this.again) this.tickAgain(this.again, dt);
    const inZone = this.inZone();
    // The moment: a whistle from the saluting base as the column comes between the white lines, while it matters.
    if (inZone && !this.wasInZone && (this.objectiveState('strike') === 'active' || this.objectiveState('signal') === 'active')) this.sfx('whistle', undefined, -6);
    this.wasInZone = inZone;
    if (inZone) this.zoneSeenT = this.elapsed;
    this.updateChaos(dt);
    this.speechT += dt;
    for (const mm of this.marchers) mm.update(dt, CHAOS_AREA);
    for (const a of this.allies) a.update(dt, this.gull, (p, v) => this.spawnPoop(p, v, true));
    for (const [n, p] of this.poseTimers) {
      p.t -= dt;
      if (p.t <= 0) {
        n.anim = p.then;
        this.poseTimers.delete(n);
      }
    }
    for (const n of this.npcs) n.phase += dt;
    this.tickBand(dt);
    this.tickRanks(dt);
    if (this.reformTimer > 0) {
      // The re-form's own six seconds start once every man is back on his mark (or after twenty, whatever happens).
      this.reformWait += dt;
      if (this.reformWait > 20 || this.marchers.every((mm) => Math.hypot(mm.pos.e - mm.target.e, mm.pos.n - mm.target.n) < 0.3)) this.reformTimer -= dt;
      if (this.reformTimer <= 0) {
        for (const mm of this.marchers) if (mm.state === MarchState.Reform) mm.state = MarchState.March;
        // The companies stood fast, and would like it known.
        this.rankLine('afterwards', this.ranks[(this.rankSaid * 7) % this.ranks.length]);
      }
    }
    // Strike: enough hits on the formation, close together, in front of the stand.
    const now = this.elapsed;
    while (this.hitTimes.length && now - this.hitTimes[0]! > 4) this.hitTimes.shift();
    if (this.chaosTimer <= 0 && this.hitTimes.length >= HITS_TO_BREAK) {
      this.hitTimes = [];
      if (this.strikeCounts()) this.breakFormation();
      else this.formationHolds(true);
    }
    // After its pass: if the formation broke (or the strike is no longer wanted) the Wing circles and goes home;
    // otherwise it comes round and re-forms on the leader for another go (M2-2).
    if (this.flockOut && this.releaseTime > 0 && now - this.releaseTime > PASS_OVER && this.allies.every((a) => a.pending === 0) && !this.poops.some((p) => p.fromFlock)) {
      this.releaseTime = -100;
      if (this.chaosTimer > 0 || this.objectiveState('strike') !== 'active') {
        this.flockOut = false;
        for (const a of this.allies) a.breakOff(this.anchor());
      } else {
        // (sitting2) On umbrellas: it is said, and it is not a pass that wants teaching.
        const covered = this.brollyHits > 0 && this.passHits === 0;
        if (covered) this.sayLine('m2.second.covered');
        else if (!this.passJudged) {
          if (this.passHits === 0) this.sayLine('m2.miss');
          else this.formationHolds(false);
        }
        this.brollyHits = 0;
        if (!covered) this.passesMissed++;
        this.judgedAt = now;
        // (V-9) After the second pass without a strike, how; once.
        if (!covered && this.passesMissed === STRIKE_HELP.how) this.sayLineOnce('how', 'm2.how', 0, undefined, () => this.objectiveState('strike') !== 'active');
        for (const a of this.allies) a.comeRound(this.anchor());
      }
    }
    this.tickRun();
    if (!this.again) {
      this.tickBanner();
      this.tickSamovar();
      this.count?.tick(dt);
    }
    if (this.objectiveState('bun') === 'active' && this.stats.food.some((f) => f.kind === 'bun')) this.completeObjective('bun');
    // Theft discovered: the Commandant loses what composure he had.
    if (this.voronova.discoveredTheft && !this.theftAnnounced) {
      this.theftAnnounced = true;
      this.say2(this.grushkov, G('theft')[0]!, 4);
      this.pose2(this.grushkov, 'outrage', 6);
    }
    if (this.delivered && !this.completed) this.tickLap();
  }

  /** (W-11) The flight home: see LAP. */
  private tickLap(): void {
    if (this.deliveredAt < 0) {
      this.deliveredAt = this.elapsed;
      this.sayLine('m2.delivered');
      // The file is won, and the flight home changes nothing on its sheet: nobody on the Embankment has eyes for a
      // gull now, and the Order is not missed until the sheet is up.
      for (const g of this.guards) g.offDuty = true;
      return;
    }
    const lines = beat('m2.home').lines.length;
    const late = this.elapsed - this.deliveredAt > (this.again ? SECOND2.lap : LAP.cap);
    const said = this.lapLines >= lines;
    // (the lead, O-108) Once the Padre has been given his turn the sheet waits for him alone: a line said after his
    // (a first sight, a remark on a landing) is colour, and held the sheet up to 36 s after the Order where 25 is the rule.
    if (!late && (this.radioHeld > 0 || (said ? this.lapEnd : this.teachFree()) > this.elapsed + LAP.lead)) return;
    if (!late && !said) {
      this.sayLine('m2.home', this.lapLines++);
      if (this.lapLines >= lines) this.lapEnd = this.teachFree();
    } else this.completeMission(1.5); // (ninth) 3 s before: from the Order aboard to the sheet, 23 s
  }

  updateParade(dt: number): void {
    if (this.chaosTimer > 0) return;
    if (this.reformTimer > 0) {
      // Halted while the section re-forms; then by the left, quick march.
    } else if (stepColumn(this, dt)) {
      // Halfway through the halt, an about turn: each man turns where he stands, and the rear rank leads off.
      for (const mm of this.marchers) {
        mm.slot.x = -mm.slot.x;
        mm.slot.y = COLUMN_LENGTH - mm.slot.y;
      }
    }
    const heading = this.dir > 0 ? 0 : PI;
    const fe = Math.sin(heading);
    const fn = Math.cos(heading);
    for (const mm of this.marchers) {
      // Files across (right of the heading), ranks behind; each man on the road's line where he stands, facing along it.
      const n = this.anchorN - fe * mm.slot.x - fn * mm.slot.y;
      const e = paradeE(n) + fn * mm.slot.x - fe * mm.slot.y;
      mm.target = v3(e, n, 0);
      mm.targetVel = this.marchVelocity();
      mm.heading = heading + (n > M2.paradeLine.n0 ? PARADE_BEARING : 0);
      if (mm.state === MarchState.March || mm.state === MarchState.Halt) mm.state = this.turnTimer > 0 ? MarchState.Halt : MarchState.March;
    }
    if (this.inZone() && this.grushkov.anim === 'attention') {
      this.pose2(this.grushkov, 'salute', 4);
      this.pose2(this.general, 'salute', 3);
    }
  }

  private updateChaos(dt: number): void {
    if (this.chaosTimer <= 0) return;
    this.chaosTimer -= dt;
    if (this.speechT > 4.5) {
      this.speechT = 0;
      this.say2(this.grushkov, this.rng.pick(G('alarmed')));
    }
    if (this.chaosTimer <= 0) {
      for (const mm of this.marchers) mm.reform();
      this.pose2(this.grushkov, 'attention');
      this.pose2(this.general, 'attention');
      this.say2(this.grushkov, G('afterwards')[0]!);
      this.reformTimer = 6;
      this.reformWait = 0;
    }
  }

  private breakFormation(): void {
    this.brokenCount++;
    this.count?.note('broken', 'voronova', this.brokenCount);
    this.chaosTimer = CHAOS_TIME;
    this.banner('FORMATION BROKEN', 'good', 2.5);
    this.sfx('flock', undefined, -2);
    const c = this.anchor();
    for (const mm of this.marchers) mm.startChaos(c, CHAOS_AREA);
    // No two men shout the same thing at once: each drew his own line, and a man whose line is taken shouts the next
    // one free, or holds his tongue (no draws: the column's stream is as it was).
    const shouted = new Set<string>();
    for (const mm of this.marchers) {
      if (!mm.speech) continue;
      if (shouted.has(mm.speech.text)) {
        const free = CHAOS_LINES.find((l) => !shouted.has(l));
        if (free) mm.speech.text = free;
        else mm.speech = undefined;
      }
      if (mm.speech) shouted.add(mm.speech.text);
    }
    this.say2(this.grushkov, G('alarmed')[0]!, 4);
    this.pose2(this.grushkov, 'outrage', 6, 'flail');
    this.pose2(this.general, 'shoo', 8);
    this.bandStops();
    this.speechT = 0;
    const S = M2.stand;
    // (W-3) Each is `rapt`: taken up with the chaos from the moment of setting off, so the window the strike buys opens
    // with the banner and not some seconds after it (a shout in the street once turned Osipov on his way to the men).
    this.voronova.distractions['chaos'] = [
      { e: S.e - 0.6, n: S.n + S.l / 2 - 1.2, speed: 1.6, yaw: -0.6, anim: 'point', wait: 13, busy: true, rapt: true, say: bark('m2', 'voronova', 'chaos') },
      { anim: 'point', yaw: -0.9, wait: 9, busy: true, say: bark('m2', 'voronova', 'chaos2') },
    ];
    if (this.again) {
      // (sitting2) She has seen this before, and is not gone as long.
      const [a, b] = SECOND2.away;
      this.voronova.distractions['chaos'][0]!.wait = a;
      this.voronova.distractions['chaos'][1]!.wait = b;
      if (this.objectiveState('glasses') === 'active') this.setObjective('glasses', 'done');
    }
    this.voronova.startDistraction('chaos');
    for (const g of [this.kulik, this.osipov]) {
      g.distractions['chaos'] = [{ e: c.e + this.rng.range(-3, 3), n: c.n + this.rng.range(-4, 4), speed: 2.3, anim: 'shoo', wait: 20, busy: true, rapt: true, say: bark('m2', g.id === 'kulik' ? 'kulik' : 'osipov', 'chaos') }];
      g.startDistraction('chaos');
    }
    if (this.objectiveState('strike') === 'active') {
      this.completeObjective('strike');
      if (this.objectiveState('document') === 'hidden') this.setObjective('document', 'active');
      this.sayLine('m2.broken');
    }
  }

  private formationHolds(solo: boolean): void {
    if (this.objectiveState('strike') !== 'active') return;
    this.passJudged = true;
    this.say2(this.grushkov, G('afterwards')[1]!);
    for (const g of [this.voronova, this.kulik, this.osipov]) g.alarmTimer = Math.max(g.alarmTimer, 15);
    if (solo) this.sayLine('m2.held_elsewhere');
    else this.sayLine('m2.held');
  }

  protected override onSignal(): boolean {
    const g = this.gull;
    // (O-129) On its feet beside food, near the men: the long call is for whoever is hungry.
    if (this.count?.foodBy()) return false;
    // The first signal is given from the hotel roof, where they can see it. After that they know the voice, and the
    // call carries from anywhere.
    if (!this.wingCalled && Math.hypot(g.pos.e - this.roostPerch.pos.e, g.pos.n - this.roostPerch.pos.n, g.pos.h - this.roostPerch.pos.h) > 26) {
      this.toast(toast('m2', 'notRoost'), 'warn');
      this.sfx('squawk', undefined, -2);
      return true;
    }
    if (this.allies.some((a) => a.state === AllyState.Follow || a.comingRound)) {
      this.toast(toast('m2', 'withYou'), 'warn');
      return true;
    }
    const ready = this.allies.filter((a) => a.isReady());
    if (!ready.length) {
      this.toast(toast('m2', 'reloading'), 'warn');
      this.sfx('squawk', undefined, -2);
      return true;
    }
    for (const a of ready) a.scramble();
    this.wingCalled = true;
    this.flockOut = true;
    this.releaseTime = -100;
    this.sfx('flock', undefined, 0);
    this.toast(fill(toast('m2', 'wing'), { n: ready.length }), 'good');
    if (this.objectiveState('signal') !== 'done') {
      this.completeObjective('signal');
      if (this.objectiveState('strike') === 'hidden') this.setObjective('strike', 'active');
      // (W-3) Moot once the strike is made: a player who breaks the formation on the first run is not told how after it.
      const struck = () => this.objectiveState('strike') !== 'active';
      if (this.brokenCount > 0) return true; // (sitting2) called up again: they know how it goes
      this.sayLine('m2.signalled', 0, undefined, struck);
      this.sayLine('m2.signalled', 1, undefined, struck);
    }
    return true;
  }

  protected override onLongCall(): void {
    this.count?.called();
  }

  override onGuardAlert(g: Guard): void {
    super.onGuardAlert(g);
    if (g === this.voronova) this.count?.seen();
  }

  override spawnPoop(pos: V3, vel: V3, fromFlock = false): void {
    super.spawnPoop(pos, vel, fromFlock);
    if (!fromFlock && this.flockOut) {
      if (this.releaseTime < 0) {
        this.passHits = 0;
        this.passJudged = false;
      }
      this.releaseTime = this.elapsed;
      // The Wing lays a box around the leader's mark: on each side of the leader's track, one drop a rank short of
      // the mark, one level with it and two beyond. The rear pair take the near two, the front pair the far two, each
      // letting go as it comes over its own mark; so the box lands the same whichever way the column is marching.
      const closing = this.closing(vel);
      for (const a of this.allies) a.release(vel, closing, this.alongFor(a));
    }
  }

  /** The speed of a drop released with velocity `vel` over the column (m/s): what the Wing times its drops by. */
  private closing(vel: V3): number {
    const mv = this.marchVelocity();
    return Math.hypot(vel.e - mv.e, vel.n - mv.n);
  }

  /** Where along the leader's track (m past the leader's mark) a wingman's two drops are laid: see spawnPoop. */
  private alongFor(a: AllyGull): readonly number[] {
    return a.slot.z > RANK * 1.5 ? REAR_PAIR : FRONT_PAIR;
  }

  /**
   * Where each of the Wing's drops would land if the leader released now, and whether it would hit a man (M2-1): the
   * release's own sums (spawnPoop, AllyGull.release), each wingman carried along at the leader's velocity until it
   * lets go, and the drop falling as drops fall (dropStep), against what will be where by then. Empty unless the
   * Wing is on the wing with a load and the leader in the air with a drop to give. Reads only: changes nothing.
   */
  wingPrediction(lead = 0): WingMark[] {
    const out: WingMark[] = [];
    const g = this.gull;
    if (!this.flockOut || g.mode !== Mode.Air || g.payload <= 0) return out;
    // The leader's drop leaves as Gull.poop sends it.
    const vel = add(g.vel, v3(0, 0, -1));
    const closing = this.closing(vel);
    this.allies.forEach((a, i) => {
      const along = this.alongFor(a);
      if (!a.canRelease(along.length)) return;
      const slot = a.slotPosition(g);
      for (const d of along) {
        // (W-3) With a `lead`, as if the leader let go that much later, flying on as it flies now.
        const t = a.releaseDelay(d, closing) + lead;
        // On the leader's wing it flies the leader's velocity, closing on its slot (AllyGull.update, gain 3).
        const k = Math.exp(-3 * t);
        const from = v3(slot.e + (a.pos.e - slot.e) * k + g.vel.e * t, slot.n + (a.pos.n - slot.n) * k + g.vel.n * t, slot.h + (a.pos.h - slot.h) * k + g.vel.h * t - 0.25);
        const land = this.fall(from, vel, t);
        if (land) out.push({ ...land, ally: i, along: d });
      }
    });
    return out;
  }

  /** Where a drop let go at `from` with velocity `vel`, `t0` seconds from now, comes down (as Gull.predictDrop). */
  private fall(from: V3, vel: V3, t0: number): { point: V3; onTarget: boolean } | undefined {
    const W = this.world;
    let p = from;
    let v = vel;
    for (let i = 0; i < 4.8 / PREDICT_DT; i++) {
      const ahead = t0 + (i + 0.5) * PREDICT_DT;
      const next = dropStep(W, p, v, PREDICT_DT, ahead);
      const hit = this.poopTargetAt(p, next.p, ahead);
      if (hit) return { point: hit.pos, onTarget: true };
      const ground = W.raycast(p, next.p);
      if (ground) return { point: ground.point, onTarget: false };
      p = next.p;
      v = next.v;
    }
    return undefined;
  }

  // ------------------------------------------------------------------ the banner (Design C2.3)

  /** A point in the stand's frame (x east, z south, `h` above the deck) in the world. */
  private onStand(x: number, z: number, h: number): V3 {
    return v3(M2.stand.e + x, M2.stand.n - z, this.deckTop + h);
  }

  /** The clove hitch on the peg. */
  hitch(): V3 {
    const g = this.world.groundAt(M2.stand.e + BANNER.peg.x, M2.stand.n - BANNER.peg.z);
    return v3(M2.stand.e + BANNER.peg.x, M2.stand.n - BANNER.peg.z, g + BANNER.knot);
  }

  /** The banner's free (south) corner, where the guy-rope is made fast. */
  bannerCorner(): V3 {
    return this.onStand(BANNER.x, BANNER.len / 2, BANNER.top);
  }

  get bannerDown(): boolean {
    return this.bannerDownAt !== undefined;
  }

  /** Within reach of the hitch, with nothing in the bill. */
  nearHitch(): boolean {
    if (!this.running || this.bannerDown || this.beak || this.again) return false;
    const k = this.hitch();
    const g = this.gull.pos;
    return Math.hypot(g.e - k.e, g.n - k.n, g.h - k.h) < BANNER.reach;
  }

  /** The operative is looking at `p`, from within `range` metres and `cone` degrees of the view, with nothing between. */
  private looksAt(p: V3, range: number, cone: number): boolean {
    const eye = this.gull.eye();
    const look = this.gull.lookDir();
    const d = v3(p.e - eye.e, p.n - eye.n, p.h - eye.h);
    const len = Math.hypot(d.e, d.n, d.h);
    const ll = Math.hypot(look.e, look.n, look.h);
    if (len > range || len < 0.01 || ll < 0.01) return false;
    if ((d.e * look.e + d.n * look.n + d.h * look.h) / (len * ll) < Math.cos((cone * PI) / 180)) return false;
    return this.lineOfSight(eye, p);
  }

  private tickBanner(): void {
    if (this.bannerDownAt === undefined) {
      // Mother points it out once, to an operative looking at the rope, while the Order is still on the lectern.
      if (this.hasSaid('banner_seen') || this.completed || this.document.state !== ItemState.Placed) return;
      const k = this.hitch();
      const c = this.bannerCorner();
      const mid = v3((k.e + c.e) / 2, (k.n + c.n) / 2, (k.h + c.h) / 2);
      // (W-3) Moot once the Order is off the lectern or the banner is down (it was said after both to a quick player).
      if (this.looksAt(mid, BANNER.seenRange, BANNER.seenCone)) this.sayLineOnce('banner_seen', 'm2.banner_seen', 0, undefined, () => this.bannerDown || this.document.state !== ItemState.Placed);
      return;
    }
    const fall = Math.min(1, (this.elapsed - this.bannerDownAt) / BANNER.fall);
    if ((this.bannerProp.data?.['fall'] as number) !== fall) this.bannerProp.data = { ...this.bannerProp.data, fall };
  }

  /**
   * {interact} at the hitch: the knot slips, the rope runs, and the banner comes down on the platform party. The
   * Adjutant, under it, fights her way out and goes to look at the rope: the lectern is unattended for a while. One
   * incident on the alert ladder (a banner coming down is not nothing).
   */
  slipHitch(): void {
    if (this.bannerDown) return;
    this.bannerDownAt = this.elapsed;
    this.count?.note('banner');
    this.bannerProp.data = { ...this.bannerProp.data, fall: 0 };
    const c = this.bannerCorner();
    this.sfx('bonk', c, 0, 0.55);
    this.sfx('huh', this.voronova.headPosition(), 2, 0.8);
    this.sayLine('m2.banner_down');
    this.raiseAlert('script', 10);
    this.pose2(this.grushkov, 'flail', 6);
    this.pose2(this.general, 'outrage', 5);
    this.say2(this.grushkov, G('alarmed')[1] ?? G('alarmed')[0]!, 3.5);
    const v = this.voronova;
    if (v.state !== GuardState.Alert) {
      const S = M2.stand;
      const k = this.hitch();
      const look = v3(S.e - S.w / 2 + 0.5, S.n - S.l / 2 + 0.6, 0);
      v.distractions['banner'] = [
        // Under the cloth, fighting her way out of it.
        { anim: 'flail', wait: 5, busy: true, say: bark('m2', 'voronova', 'banner') },
        // To the corner of the deck, to look at the rope, and at whoever tied it.
        { e: look.e, n: look.n, speed: 1.0, yaw: Math.atan2(k.e - look.e, k.n - look.n), anim: 'point', wait: 7, busy: true },
      ];
      v.startDistraction('banner');
    }
    if (this.objectiveState('document') === 'hidden') this.setObjective('document', 'active');
  }

  override interact(): void {
    if (this.nearHitch()) {
      this.slipHitch();
      return;
    }
    if (this.again && this.atHitches()) {
      this.slipKnot(this.again);
      return;
    }
    super.interact();
  }

  override prompt(): string {
    if (this.nearHitch()) return '{interact} Slip the clove hitch';
    const said = this.again && this.againPrompt(this.again);
    if (said) return said;
    // (W-3) The strike's plan, for whoever flies without the lessons (with them, the coach's `strike` shows the same).
    return this.strikeWords() ?? super.prompt();
  }

  // ------------------------------------------------------------------ the run (W-3)

  /** The middle of the column on the road (game coordinates, at the men's feet). */
  private columnMid(): V3 {
    const n = this.columnN();
    const e = paradeE(n);
    return v3(e, n, this.world.groundAt(e, n));
  }

  /**
   * The strike's marker (RUN): the nearer end of the run for a gull on its feet or away from the road, and for one
   * flying the road a point on its crown `ahead` m before it, the way the run goes. Followed, it brings a gull along
   * the column from end to end, and back.
   */
  runMarker(): V3 {
    const g = this.gull;
    const R = RUN;
    const off = Math.abs(g.pos.e - paradeE(g.pos.n));
    let n: number;
    // (sitting2) At the end that is being looked at: round behind the houses, past the man with the glasses, to the other.
    const blind = this.again && g.isAirborne() ? this.blindEnd() : undefined;
    if (blind && this.atWatchedEnd()) return v3(-345, this[this.again!.looker()!].pos.n + blind * 22, this.deckTop + 26);
    if (blind && off > R.near) n = blind > 0 ? R.north : R.south;
    else if (!g.isAirborne() || off > R.near) n = Math.abs(g.pos.n - R.north) <= Math.abs(g.pos.n - R.south) ? R.north : R.south;
    else n = Math.max(R.south, Math.min(R.north, g.pos.n + this.runDir * R.ahead));
    // The line to fly is upwind of the crown by the wind's push on a drop, so that over the marker's line the marks
    // fall on the men (0.8 m in the file's breeze from the leader's height: pointed down the crown, the Wing's two
    // tracks fell between the files).
    const e = paradeE(n) - this.runDrift();
    return v3(e, n, this.world.groundAt(paradeE(n), n) + R.h);
  }

  /**
   * How far east of the road's crown a drop comes down that is let go over it on the run, from the leader's height
   * (m): the wind's push on the way down, by the drop's own sums (dropStep). Worked twice a second.
   */
  private runDrift(): number {
    const R = RUN;
    if (this.elapsed - this.driftMemo.t < R.driftEvery) return this.driftMemo.east;
    const n0 = (M2.zoneSouth + M2.zoneNorth) / 2;
    const road = this.world.groundAt(paradeE(n0), n0);
    const g = this.gull;
    const h = g.isAirborne() ? Math.max(g.pos.h, road + 3) : road + R.h;
    let p = v3(paradeE(n0), n0, h);
    let v = v3(this.runDir * R.speed * M2.paradeLine.slope, this.runDir * R.speed, -1);
    for (let i = 0; i < 4.8 / PREDICT_DT && p.h > road; i++) {
      const next = dropStep(this.world, p, v, PREDICT_DT, (i + 0.5) * PREDICT_DT);
      p = next.p;
      v = next.v;
    }
    this.driftMemo = { t: this.elapsed, east: p.e - paradeE(p.n) };
    return this.driftMemo.east;
  }

  /**
   * What the screen says of the strike while it is to be made and the leader is in the air: the Wing not yet back on
   * the leader's wing ('round'), the column not between the white lines ('notYet'), the run ('along'), and the moment
   * ('now': a drop let go RUN.lead s from now would put RUN.marks of the Wing's eight on the men, between the lines).
   * Only 'now' names {poop}. Worked once a step.
   */
  strikeKey(): StrikeKey | undefined {
    if (!this.running || this.completed || this.objectiveState('strike') !== 'active' || !this.gull.isAirborne()) return undefined;
    if (this.strikeMemo.t === this.elapsed) return this.strikeMemo.key;
    const key = this.workStrikeKey();
    this.strikeMemo = { t: this.elapsed, key };
    return key;
  }

  private workStrikeKey(): StrikeKey {
    const R = RUN;
    if (this.again && this.flockOut && this.atWatchedEnd()) return 'watched';
    if (!this.flockOut || this.releaseTime >= 0 || !this.wingFormed()) return 'round';
    if (this.again && (this.again.open > 0.1 || this.again.noticing)) return 'brolly';
    const live = this.inZone();
    if (!live) return this.chaosTimer <= 0 && this.reformTimer <= 0 && this.zoneForecast(true) < R.due ? 'along' : 'notYet';
    if (this.elapsed < this.nowUntil) return 'now';
    const g = this.gull.pos;
    const c = this.columnMid();
    if (this.gull.payload > 0 && Math.hypot(g.e - c.e, g.n - c.n) < R.reach && this.zoneForecast(false) > 1) {
      if (this.wingPrediction(R.lead).filter((k) => k.onTarget).length >= R.marks) {
        this.nowUntil = this.elapsed + R.hold;
        return 'now';
      }
    }
    return 'along';
  }

  /** The whole Wing on the leader's wing with its load, each in its place (RUN.formed): its marks can be believed. */
  wingFormed(): boolean {
    const g = this.gull;
    return this.allies.every((a) => {
      if (!a.canRelease(this.alongFor(a).length)) return false;
      const at = a.slotPosition(g);
      return Math.hypot(a.pos.e - at.e, a.pos.n - at.n, a.pos.h - at.h) < RUN.formed;
    });
  }

  /**
   * The strike's words for the prompt, or nothing: a nearer prompt (the Order in reach, a bun) comes first, except at
   * the moment itself.
   */
  strikeWords(): string | undefined {
    if (this.nearHitch()) return undefined;
    const key = this.strikeKey();
    if (!key) {
      // On its feet with the Wing out, the run starts with a take-off, and the line says so. On the Wing's own roof
      // the perch's hint is how to call them, and they are called: the plan is said in its place.
      const g = this.gull;
      if (!this.running || this.completed || this.objectiveState('strike') !== 'active' || !this.flockOut || g.mode !== Mode.Ground) return undefined;
      const base = super.prompt();
      const roost = this.roostPerch;
      const called = g.isPerched() && g.perch === roost && base === `${roost.name} — ${roost.hint}`;
      return !base || called ? toast('m2', 'strikeUp') : undefined;
    }
    if (key !== 'now' && super.prompt()) return undefined;
    if (key === 'brolly') return this.words('strikeBrolly');
    if (key === 'watched') return this.words('strikeWatched', { who: this[this.again!.looker()!].name, end: this.blindEnd()! > 0 ? 'north' : 'south' });
    return toast('m2', key === 'now' ? 'strikeNow' : key === 'along' ? 'strikeAlong' : key === 'round' ? 'strikeRound' : 'strikeNotYet');
  }

  /** The run's direction, and a pass over the column with nothing dropped (W-3: Mother's help never came to it). */
  private tickRun(): void {
    if (this.objectiveState('strike') !== 'active') {
      this.overColumn = false;
      return;
    }
    const g = this.gull;
    const R = RUN;
    if (g.isAirborne()) {
      // The run goes the way the gull is flying the road, and turns round at each end.
      if (g.pos.n > R.north - R.turn) this.runDir = -1;
      else if (g.pos.n < R.south + R.turn) this.runDir = 1;
      else if (Math.abs(g.vel.n) > 6 && Math.abs(g.vel.n) > 2 * Math.abs(g.vel.e)) this.runDir = g.vel.n > 0 ? 1 : -1;
    }
    const c = this.columnMid();
    const flat = Math.hypot(g.pos.e - c.e, g.pos.n - c.n);
    const formed = this.flockOut && this.wingFormed();
    if (!this.overColumn) {
      if (g.isAirborne() && formed && !(this.again && this.again.open > 0) && this.inZone() && flat < R.over && this.elapsed - this.judgedAt > R.afterJudged) {
        this.overColumn = true;
        this.overDry = this.releaseTime < 0;
      }
      return;
    }
    if (this.releaseTime >= 0) this.overDry = false;
    if (flat < R.gone) return;
    this.overColumn = false;
    if (!this.overDry) return;
    // Over them, and nothing dropped: a pass all the same, so that the help comes (the first time, in a line of its own).
    this.dryPasses++;
    this.passesMissed++;
    const struck = () => this.objectiveState('strike') !== 'active';
    if (this.passesMissed === STRIKE_HELP.how) this.sayLineOnce('how', 'm2.how', 0, undefined, struck);
    else if (this.dryPasses === 1) this.sayLineOnce('dry', 'm2.dry', 0, undefined, struck);
  }

  /** Seen is a Hooligan; a diversion (the banner, the samovar) or a hit on a watcher, a Saboteur; and so on. */
  override approach(): Approach {
    const s = this.stats;
    if (s.spotted > 0) return APPROACHES.hooligan;
    if (s.watcherHits > 0 || this.bannerDown || this.samovarHits > 0 || this.orderTakenDuring === 'count') return APPROACHES.saboteur;
    return super.approach();
  }

  // ------------------------------------------------------------------ the samovar (Design C2.2)

  /** The samovar on its table. */
  private samovarHome(deck = this.deckTop): V3 {
    const r = M2.refreshments;
    return v3(r.e + SAMOVAR.at.x, r.n - SAMOVAR.at.z, deck + SAMOVAR.at.y);
  }

  /** Where the Adjutant's feet are: the deck on the stand, its steps at the north end, the pavement off it. */
  standGround(e: number, n: number, deck: number): number {
    const S = M2.stand;
    if (Math.abs(e - S.e) <= S.w / 2 && Math.abs(n - S.n) <= S.l / 2) return deck;
    const st = SAMOVAR.steps;
    const ground = this.world.groundAt(e, n);
    if (e >= st.eMin && e <= st.eMax && n > S.n + S.l / 2 && n < st.n1) return deck + (ground - deck) * Math.min(1, Math.max(0, (n - st.n0) / (st.n1 - st.n0)));
    return ground;
  }

  /**
   * The errand: to the table, the samovar picked up (nobody else is to touch it), along the deck and down the steps,
   * to the urn by the station for fresh, and back the same way to set it down. Her back is to the lectern from the
   * top of the steps out and in again: about ten seconds.
   */
  private samovarErrand(): DistractionStep[] {
    const S = SAMOVAR;
    const pace = S.pace;
    return [
      { e: S.table.e, n: S.table.n, speed: 1.3, yaw: PI, anim: 'outrage', wait: 1.0, busy: true, say: bark('m2', 'voronova', 'samovar'), then: () => this.carrySamovar(true) },
      { e: S.stepsTop.e, n: S.stepsTop.n, speed: pace, wait: 0.05, busy: true },
      { e: S.stepsFoot.e, n: S.stepsFoot.n, speed: pace * 0.7, wait: 0.05, busy: true },
      { e: S.urn.e, n: S.urn.n, speed: pace, yaw: 0, anim: 'look_around', wait: S.fill, busy: true, then: () => (this.samovar.data = { ...this.samovar.data, fresh: true }) },
      { e: S.stepsFoot.e, n: S.stepsFoot.n, speed: pace, wait: 0.05, busy: true },
      { e: S.stepsTop.e, n: S.stepsTop.n, speed: pace * 0.7, wait: 0.05 },
      { e: S.table.e, n: S.table.n, speed: pace, yaw: PI, anim: 'idle', wait: 0.8, then: () => this.carrySamovar(false) },
    ];
  }

  private carrySamovar(on: boolean): void {
    this.samovar.data = { ...this.samovar.data, carried: on, moving: on };
    if (!on) {
      this.samovar.pos = this.samovarHome();
      this.samovar.yaw = 0;
    }
  }

  private tickSamovar(): void {
    const v = this.voronova;
    // She does not put it down for anyone: if she is called away with it (an alarm), it goes back to the table.
    if (this.samovar.data?.['carried'] === true && v.distractionKind() !== 'tea') this.carrySamovar(false);
    if (this.samovar.data?.['carried'] !== true) return;
    // Carried before her in both hands.
    const fwd = v3(Math.sin(v.bodyYaw), Math.cos(v.bodyYaw), 0);
    this.samovar.pos = v3(v.pos.e + fwd.e * 0.32, v.pos.n + fwd.n * 0.32, v.pos.h + 0.78);
    this.samovar.yaw = v.bodyYaw;
  }

  protected override onTargetHit(t: PoopTarget, p: Poop): void {
    if (t === this.samovarTarget) {
      this.samovar.data = { ...this.samovar.data, fresh: false };
      if (!p.fromFlock) this.samovarHits++;
      // Sent for fresh tea (Guard.onPooped: the first hit only; a second is a question).
      if (this.voronova.distractionKind() === 'tea' && !this.hasSaid('samovar')) {
        this.sayLineOnce('samovar', 'm2.samovar');
        this.count?.note('samovar');
        if (this.objectiveState('document') === 'hidden') this.setObjective('document', 'active');
      }
      return;
    }
    if (t.owner === this.general) {
      // The Marshal laughs. Only the Adjutant notices (beat m2.marshal_hit).
      this.marshalHits[p.fromFlock ? 'wing' : 'leader']++;
      if (!this.hasSaid('marshal_hit')) {
        this.sayLineOnce('marshal_hit', 'm2.marshal_hit');
        this.count?.note('marshal');
        this.sayLine('m2.marshal_hit', 1);
        this.say2(this.general, beat('m2.marshal_hit').lines[2]!.text, 3);
        this.voronova.say(bark('m2', 'voronova', 'marshal'), 4);
      }
      return;
    }
    if (t.kind === 'soldier' && !(t.owner instanceof Marcher)) {
      // One of the band or the companies, standing fast: a hit, and nothing breaks.
      this.onRanksHit(t.owner as Npc);
      return;
    }
    if (t.kind === 'soldier' && this.again?.up) {
      // Under an open umbrella it is weather, and it is dressed for.
      this.brollyHits++;
      if (this.brollyHits % 4 === 1) (t.owner as Marcher).say(secondBark('m2', 'garrison', 'dry', Math.floor(this.brollyHits / 4) % 3), 2.4);
      return;
    }
    if (t.kind === 'soldier') {
      (t.owner as Marcher).onHit();
      this.hitTimes.push(this.elapsed);
      this.passHits++;
    }
  }

  protected override onTagged(g: Guard): void {
    if (this.again) {
      if ((g === this.kulik || g === this.osipov) && this.objectiveState('scout') === 'active') {
        this.completeObjective('scout');
        if (this.objectiveState('strike') === 'hidden' && !this.again.gone) this.setObjective('glasses', 'active');
        else if (this.objectiveState('strike') === 'hidden') this.setObjective('signal', 'active');
        const over = () => this.objectiveState('glasses') !== 'active';
        this.sayLine('m2.second.tagged_sentry', 0, undefined, over);
        this.sayLine('m2.second.tagged_sentry', 1, undefined, over);
      }
      return;
    }
    if (g === this.voronova && this.objectiveState('scout') === 'active') {
      this.completeObjective('scout');
      this.setObjective('signal', 'active');
      this.sayLine('m2.tagged_voronova');
      // (shakedown) Not once they are up: it was said with the Wing already flying behind.
      this.sayLine('m2.tagged_voronova', 1, undefined, () => this.objectiveState('signal') === 'done');
    }
  }

  protected override onItemGrabbed(it: Item): void {
    if (this.again && it === this.again.glasses) this.sayLineOnce('got_glasses', 'm2.second.got_glasses', 0, undefined, () => this.again!.gone);
    if (it === this.document && this.orderTakenDuring === undefined) {
      const busy = this.voronova.distractionKind();
      this.orderTakenDuring = busy === 'banner' ? 'banner' : busy === 'tea' ? 'samovar' : busy === 'count' ? 'count' : this.chaosTimer > 0 ? 'chaos' : '';
    }
    if (it === this.document && this.objectiveState('document') !== 'done') {
      this.count?.orderGone([this.voronova, this.kulik, this.osipov].some((x) => x.noticing && !x.isBusy()));
      this.completeObjective('document');
      this.setObjective('deliver', 'active');
      if (this.objectiveState('strike') === 'active') this.setObjective('strike', 'done');
      // (W-3) Moot once it is delivered: held back by a full radio, it came with "The Order is aboard" (15 s of reading).
      this.sayLine('m2.got_order', 0, undefined, () => this.delivered);
    }
  }

  protected override onItemDelivered(it: Item): void {
    if (it === this.document) {
      this.delivered = true;
      this.completeObjective('deliver');
    }
  }

  /** (V-9) After the fourth pass without a strike, the ring shows where a drop lands, and says so, until the strike. */
  override dropHelp(): boolean {
    return this.passesMissed >= STRIKE_HELP.ring && this.objectiveState('strike') === 'active';
  }

  override primaryDone(): boolean {
    return this.delivered;
  }

  protected override resultLines(): [string, number][] {
    const fh = this.stats.flockHits;
    if (this.again) {
      return [
        ['Formation broken before the Marshal', this.brokenCount > 0 ? 400 : 0],
        ['The Inspection Order brought to the Dorothy May', this.delivered ? 500 : 0],
        ['One pair of field glasses, put out of use', this.again.gone ? 100 : 0],
        [`Bomber Wing: ${fh} hits on the parade`, fh * 15],
      ];
    }
    return [
      ['Formation broken before the Marshal', this.brokenCount > 0 ? 400 : 0],
      ['The Inspection Order brought to the Dorothy May', this.delivered ? 500 : 0],
      [`Bomber Wing: ${fh} hits on the parade`, fh * 15],
    ];
  }

  override gradeBands(): [number, string, string][] {
    // With the approach marked (scoring.ts): A+ is a Ghost with a proper strike, A is unseen, B was seen.
    return [
      [2050, 'A+', 'Distinguished Gull Cross (with Bar)'],
      [1700, 'A', 'Exemplary'],
      [1300, 'B', 'Satisfactory'],
      [900, 'C', 'Adequate, with Reservations'],
      [0, 'D', 'Under Review'],
    ];
  }

  protected override remarks(): string[] {
    const r: string[] = [];
    if (this.again) {
      const own = (when: string) => secondOf('m2')!.committee.find((c) => c.when === when)!.text;
      if (this.again.gone) r.push(own('The glasses went in the river.'));
      if (this.brokenCount > 0 && this.again.calls === 0) r.push(own('The umbrellas were never called for.'));
      return r;
    }
    if (this.brokenCount > 0) {
      for (const c of M2_STORY.committee) if (c.when === 'The formation was broken.') r.push(c.text);
    }
    if (this.brokenCount > 1) r.push(remark('m2', 'The formation was broken more than once.'));
    if (this.stats.flockHits >= 12) r.push(remark('m2', 'Twelve or more hits by the Wing.'));
    return r;
  }

  override debriefText(): string {
    if (this.again) return this.lostTo ? secondOf('m2')!.debrief.compromised! : secondOf('m2')!.debrief.standard;
    return M2_STORY.debrief.standard;
  }

  // ------------------------------------------------------------------ test helpers

  setParade(n: number, dir: 1 | -1): void {
    this.anchorN = n;
    this.dir = dir;
    this.turnTimer = 0;
    this.updateParade(0);
    for (const mm of this.marchers) mm.pos = { ...mm.target, h: this.world.groundAt(mm.target.e, mm.target.n) };
  }

  snapFlock(): void {
    for (const a of this.allies) if (a.state === AllyState.Follow) a.snapTo(this.gull);
  }

  get guardsBusy(): boolean {
    return this.voronova.state === GuardState.Distracted;
  }
}
