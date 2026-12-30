/**
 * Mission 3 — Low Tide, in the Boat Float at spring low water.
 *
 * Every boat in the Boat Float is on the mud, and a search party is working through them in the order of a typed list
 * (Annex A, on Lt Voronova's clipboard at the Boat Float's rail). The Dorothy May is ninth. In her lobster pot is a
 * tobacco tin holding every dispatch Section G has sent her. Bring it home to the nest before they reach her.
 *
 * What makes it File 3 (the level brief is docs/story/missions/m3.md):
 * - Sgt Sorokin on St Saviour's tower reads the legs of gulls standing in his glass (spotter.ts). The ring is the
 *   alarm. He cannot read a leg in flight, or a gull in a crowd before the crowd.
 * - The hotel and station roofs are netted (nets.ts), and Pte Borovsky walks the Embankment with a shrimp net.
 * - The clock is the list: a boat every seventy seconds, a boat skipped for every rung of the alert ladder (m3watch.ts).
 *
 * (middles) Pte Osipov stands by number nine with his eyes on her pot, and the skipper will not lift its lid under them.
 * A long call in his hearing sets him counting gulls for the memorandum (m3watch.ts `heardCall`); every other way moves
 * him too. The quiet route is one thing done at the right moment: the call, while the tower's glass is elsewhere.
 *
 * The ways to the tin, each found by watching: under the Embankment wall, out of the tower's reach, and in when the
 * glass has moved on; in company, among the gulls feeding on the mud; the list, put in the river (the search stops for
 * the carbon); the glint, a sardine-tin lid on a roof he sweeps; and the Wing, let out of their net to mob the search.
 *
 * Positions are metres east and north of the RDYC; heights are m ODN, read from the world where things stand on the
 * town. At this water the Boat Float is dry: its bed (about −1.25 m) is ground, and so is the bank at the foot of the
 * Embankment wall on the river side, by the ledge.
 */
import { ALERT_RUNGS, ALERT_TOP, HEAT } from './alert';
import { Guard, GuardState } from './guard';
import type { Perch } from './gull';
import { Mode } from './gull';
import { ItemState, type Item } from './items';
import { COUNT_TIME, M3Watch, RECOUNT_TIME } from './m3watch';
import { Rng } from './rng';
import { DELIVERY_REACH, Mission, type DropPoint, type GradeBand, type MissionConditions, type Npc, type Prop } from './mission';
import { NetMan, netAt, type NetZone } from './nets';
import { APPROACHES, type Approach } from './scoring';
import { windOf } from './flight/wind';
import { Spotter, type SweepPoint } from './spotter';
import { M3_STORY, fill, guardLines, perch, pool, secondBark, secondOf, sittingBeat, sittingObjective, toast, type CastId, type Sitting } from './story';
import { dist, dist2d, v3, wrapAngle, type V3, type World } from './world';
import type { Lesson } from './coach';

const PI = Math.PI;
const WEST = -PI / 2;

/**
 * Saturday 10 June 1967, 13.05 British Summer Time (12.05 UTC), two days after the new moon: a spring tide, and its
 * low water the lowest of the month. Voronova has the tide turning at twenty-five past, so low water is put at 12.25
 * UTC, and high water six and a quarter hours before it. The heights (5.0 and 0.2 m above chart datum) are plausible for
 * Dartmouth at big springs, not taken from a 1967 tide table (SOURCES.md). A hazy, nearly windless noon.
 */
export const M3_CONDITIONS: MissionConditions = {
  startTime: '1967-06-10T12:05:00Z',
  windKn: 4,
  windFromDeg: 160,
  hwTime: '1967-06-10T06:12:00Z',
  hwHeightM: 5.0,
  lwHeightM: 0.2,
  sky: 'hazy',
};

/** The water level (m ODN) at the start of File 3: low water springs, chart datum being 2.62 m below ODN. */
export const M3_WATER = 0.2 - 2.62;

/** A boat on the mud: where, which way her bow points (compass), her name, and what she is. */
export interface BoatSpot {
  e: number;
  n: number;
  yaw: number;
  name: string;
  kind: 'crabber' | 'trawler';
  colour: number;
}

/**
 * Annex A: the boats in the order of the list. The Dorothy May is ninth, at her mooring of Files 1 and 2.
 *
 * The town's own small boats lie stern-to along every wall of the Boat Float (src/render/boatfloat.ts), so the twelve
 * on the list lie in three rows across the middle of the basin, four abreast: the south row from the Embankment side westward,
 * up the west side, the north row eastward, the Dorothy May, and the rest. Each lies with her stern away from the
 * Dorothy May's row, where the search party stands to read her name.
 */
export const ANNEX_A: BoatSpot[] = [
  { e: -304, n: 381.5, yaw: 0, name: 'BOY ARTHUR', kind: 'crabber', colour: 0x2f4a6b },
  { e: -311, n: 381.5, yaw: 0, name: 'TWO SISTERS', kind: 'crabber', colour: 0x3b5d3a },
  { e: -318, n: 381.5, yaw: 0, name: 'SEAFLOWER', kind: 'crabber', colour: 0x5a2f2a },
  { e: -325, n: 381.5, yaw: 0, name: 'LADY MARGARET', kind: 'crabber', colour: 0x2c3e57 },
  { e: -325, n: 392, yaw: PI, name: 'FAIR MORNING', kind: 'crabber', colour: 0x6b5a2a },
  { e: -325, n: 402.5, yaw: PI, name: 'BESSIE', kind: 'crabber', colour: 0x2f5d4a },
  { e: -318, n: 402.5, yaw: PI, name: 'ELSIE', kind: 'crabber', colour: 0x7a5a2a },
  { e: -311, n: 402.5, yaw: PI, name: 'WENDY ANN', kind: 'trawler', colour: 0x2a4a5a },
  { e: -318, n: 392, yaw: 0.05, name: 'DOROTHY MAY', kind: 'crabber', colour: 0x7a2424 },
  { e: -311, n: 392, yaw: PI, name: 'SILVER SPRAY', kind: 'crabber', colour: 0x4a4a52 },
  { e: -304, n: 402.5, yaw: PI, name: 'OUR DADDY', kind: 'crabber', colour: 0x2f4a6b },
  { e: -304, n: 392, yaw: PI, name: 'HOPE', kind: 'crabber', colour: 0x5d3a5a },
];
/** The Dorothy May's place on the list (from 1). */
export const DOROTHY = 9;

/**
 * Where a person or a thing stands at (e, n), m ODN. In the Boat Float, on the mud under the Embankment wall and on
 * the pontoon, that is what is drawn there (World.cellTop: open ground, nothing overhead, and SailSim's terrain is the
 * river bed under the pontoon); elsewhere it is the ground people walk on (World.groundAt: not the roofs).
 */
export function standOn(W: World, e: number, n: number): number {
  const inFloat = e > -338 && e < -292 && n > 366 && n < 422;
  const riverSide = e > -268.6 && n > 300 && n < 420;
  const pontoon = e > -256 && e < -242 && n > 310 && n < 392;
  return inFloat || riverSide || pontoon ? W.cellTop(e, n) : W.groundAt(e, n);
}

/** What Sgt Sorokin stands on, on the tower (m): a stack of ammunition boxes (the 'ammo_stack' prop, four layers). */
const BARREL = 1.8;
/** (middles) Seconds beside her with Osipov's prompt up, uncalled, before Mother says why. */
const OSIPOV_NUDGE = 6;
/** How far under the top of the hotel's roof its net still holds (m): the flat and the slates' last course. */
const HOTEL_NET_DEPTH = 0.37;
/**
 * (walkout, D108) The way home. The tin shines, and Sorokin's glass goes to anything that shines: carried in the air
 * within `Spotter.glintCatchDeg` of the glass, in his sight, it takes the glass, which follows it (spotter.ts). A gull
 * the glass follows that lands is standing in the glass, and the nest will not take the tin under it (he would have
 * the nest). Behind the bank's roof, where its hip falls away east of the nest (`HIDE`), the tower cannot see: there
 * the glass loses the tin, and having lost it by the bank he keeps his glass on the bank's roof for `BANK_WATCH_S`.
 * "Go" for home only while the glass, as it will sweep for the next `HOME_GO` seconds (or as long as the flight needs,
 * if less), stays `HOME_CLEAR_DEG` off every point of the way from the gull to the nest.
 */
export const HOME_GO = 9;
export const HOME_CLEAR_DEG = 8.5;
/** (walkout) Out of the tower's sight on the bank's roof, 5.9 m east of the nest (hidden to 2.5 m over its foot), and how long he watches it (s). */
export const HIDE = { e: -315, n: 346.5 };
export const BANK_WATCH_S = 12;
/** (walkout) A glint lost this near the nest is lost "behind the bank" (m). */
const BANK_NEAR = 15;
/** (ninth) The tin home, the file's last words (Mission3.tickLastWords), in seconds after it: the sheet at `cap` at most. */
export const LAST_WORDS_3 = { cap: 23, flying: 15.5, read: 8 } as const;
/**
 * (play10, B-5) The first sitting's middle. Before the boat the marker is Lt Voronova and her list (`listS` s of asking,
 * then it is let go), and with the glass on the Boat Float the ledge under the Embankment wall. With the tin in the beak
 * it is the ledge again: out of the glass the tin is opened and gone through, `layers` presses, each good for `layerS`
 * seconds of looking, and then it is the way home from there, once Sgt Sorokin, who lost it there, has given the wall up
 * (`wallWatchS`). Pte Borovsky walks the rail above with his net: with him within `netM` of the ledge the plan is to
 * wait until he has walked on, and after `netS` s over a gull there he goes along to the station's net (his round and
 * the glass's keep step on some starts, and one or the other said wait for ever). The ledge is reached from the river (`river`:
 * the wall hides it from the quay), and with the tin by way of `round`, north of the rail: straight across is over
 * Lt Voronova's head. The nest does not take a tin nobody has looked in.
 */
export const M3_FIRST = { listS: 45, layers: 3, layerS: 7, wallWatchS: 38, netM: 13, netS: 3, round: { e: -281, n: 420, h: 10 }, river: { e: -257, n: 388, h: 5 } } as const;
/**
 * (O-100) Where the opened tin may be put down on the ledge (m from `M3.ledge`, the perch), in order of choice: all on
 * the bare stone south of the perch, clear of the wrack (`LEDGE_WRACK`, props.ts) and on the open part of the step,
 * which the wall leaves about 0.95 m of. The tin and its papers reach 0.25 m along the step each way.
 */
export interface TinSpot {
  e: number;
  n: number;
}
export const TIN_SPOTS: readonly TinSpot[] = [{ e: -0.05, n: -0.46 }, { e: 0.3, n: -0.3 }, { e: -0.05, n: -0.84 }];
/**
 * A spot is in the player's view when the gull is not standing within `clear` of it and her own body does not hide it
 * from the view behind her: within `hidden` rad of straight ahead and nearer than `ahead`. Once put down it is moved
 * only if she comes to stand within `under` of it.
 */
export const TIN_VIEW = { clear: 0.4, hidden: 0.7, ahead: 0.75, under: 0.22 };

/** (walkout) The screen's way home with the tin (Mission3.homeKey). */
export type HomeKey = 'homeOff' | 'homeLow' | 'homeSeen' | 'homeWait' | 'homeGo' | 'homeGoAir' | 'homeRefused';

/** Where things are (e, n). Heights come from the world. */
export const M3 = {
  // On the lead flat on the bank's roof, on the Quay's south side (BANK_FLAT, src/render/fabric/listed.ts; the owner's
  // O-11). It was on a flat roof above the South Embankment, forty metres south, when the bank was drawn as a shed of
  // one storey: over the bank at its true three, that roof cannot see the Boat Float. Ten degrees from the nearest
  // place the tower's glass stops on (the station's roof, the Embankment's roofs).
  nest: { e: -320.89, n: 346.0 },
  /** The flat roof above the South Embankment where the nest once was: the squabbling gulls still have it. */
  squabble: { e: -318, n: 303.6 },
  /** Sgt Sorokin on St Saviour's tower: he stands on the tower's roof (World.footAt), his eye just clear of the parapet. */
  tower: { e: -413.6, n: 346.3 },
  float: { eMin: -336, eMax: -294, nMin: 369, nMax: 417 },
  /**
   * Lt Voronova's post at the Boat Float's rail on the Embankment side, the bollard she writes on, the edge she calls
   * from. (The basin's steps are on its west wall and its slip in the north-east corner: src/render/boatfloatPlan.ts.
   * Her place was called "the steps" until 14 Dec 2026; the perch's id still is.)
   */
  post: { e: -289.0, n: 382.4 },
  bollard: { e: -288.4, n: 385.3 },
  edge: { e: -290.2, n: 381.6 },
  /** The lamp standard by her post (in the town as drawn). */
  lamp: { e: -290, n: 388.5 },
  /** The Royal Castle Hotel: the netted part of its roof, and the strip at its east edge that is not (the peg is there). */
  hotelNet: { e: -374, n: 390.5, hx: 8, hy: 8.5 },
  roost: { e: -363, n: 390 },
  stationNet: { e: -277.5, n: 371.5, hx: 5.5, hy: 10.5 },
  /** A stone step in the river face of the Embankment wall: out of the tower's reach and below the quay's edge. */
  ledge: { e: -267.9, n: 386.5 },
  /** The Embankment rail, where Borovsky walks, and the river beyond the wall (where paper floats). */
  rail: { e: -270.6 },
  river: { e: -252, n: 384 },
  /**
   * At the ferry pontoon: the Colonel, a photographer, and a bollard. (landmarks4, D85) The Colonel stands at the root
   * of the station's jetty, the way down to the pontoon behind him (src/gull/game/stationPier.ts), and the
   * photographer on the quay south of him; they stood on the Town Jetty's head, which is of 1986.
   */
  grushkov: { e: -269.6, n: 357.6 },
  photographer: { e: -270.6, n: 352.0 },
  cameraCase: { e: -271.4, n: 350.8 },
  pontoonBollard: { e: -269.9, n: 355.0 },
  /** The sardine-tin lid, lying on the Embankment pavement. */
  sardineLid: { e: -281.5, n: 345 },
  /** Things to eat on the mud. */
  worms: [
    { e: -313.5, n: 386.2 },
    { e: -306.5, n: 401.6 },
    { e: -326.8, n: 389.6 },
  ],
  /** (On the bank under the wall by the ledge: north and south of it the wall stands in the water.) */
  crab: { e: -264.6, n: 382 },
  /** Where the College is, for a man fetching a carbon: up the hill and out of sight past the end of the quay. */
  college: { e: -372, n: 361 },
};

/**
 * (sitting, D174) The second sitting: what the Adjutant learned from the report of the first. Osipov may not count
 * gulls, so the long call moves nobody (m3watch.ts `heardCall`); the list begins at boat four (`SECOND_BOAT`); the
 * sardine-tin lid has been collected from the pavement and lights the Colonel for his photograph, under the
 * photographer's eye and on Borovsky's beat; and Borovsky, who lets a netted gull go, has to enter it: a rung. What
 * answers it is what the first sitting never asks for: something shiny on a roof the glass comes to, and the pot
 * nobody's while Osipov is sent to look. The list in the river and the Wing move him too, as they always did.
 */
export const M3_SECOND = {
  /** Where the lid is to be let go: the station's roof on its near side, in the tower's sight and range. */
  roof: { e: -281.5, n: 370.5 },
  /**
   * (ninth, Z-11) The sitting's middle: the tin has been polished, for the shelf at the College, and the nest does not
   * take it so. It goes under the Embankment wall first, onto the ledge, where `rub` s on the weed take the shine off;
   * dull, it no longer draws the glass, and the way home is the gull's to choose. `near` is "on the ledge" (m).
   */
  rub: 9,
  near: 2.2,
} as const;

/**
 * The tower's sweep, about 55 s round: the hotel, the Boat Float north, middle and east, the station, the Embankment
 * roofs and chimneys, and the middle again. The away part (station to chimneys) is the window for the Boat Float.
 */
function sweep(W: World): SweepPoint[] {
  const top = (e: number, n: number, up = 0.3) => v3(e, n, W.cellTop(e, n) + up);
  return [
    { at: top(-370, 392), hold: 4, label: 'the hotel roof' },
    { at: top(-312, 410), hold: 5, label: 'the Boat Float, north', watch: true },
    { at: top(-316, 392, 1.5), hold: 6, label: 'the Boat Float, middle', watch: true },
    { at: top(-298, 380), hold: 5, label: 'the Boat Float, east', watch: true },
    { at: top(-282, 370), hold: 4, label: 'the station roof' },
    { at: top(-306, 328), hold: 5, label: 'the Embankment roofs' },
    { at: top(-338, 322), hold: 4, label: 'the chimneys' },
    { at: top(-314, 396, 1.5), hold: 4, label: 'the Boat Float, middle', watch: true },
  ];
}

/** File 3's words (story/m3.ts) by name. */
const P = (id: string) => perch('m3', id);

/** Who says a beat's lines aloud in the scene: the cast's id to the game's. */
const SPEAKER_IDS: Partial<Record<CastId, string>> = { borovsky: 'borovsky', dunayev: 'corporal', skipper: 'skipper', voronova: 'voronova', grushkov: 'grushkov', kulik: 'kulik', sorokin: 'sorokin' };

export class Mission3 extends Mission {
  sorokin!: Guard;
  spotter!: Spotter;
  borovsky!: Guard;
  netMan!: NetMan;
  photographer!: Guard;
  skipper!: Npc;
  grushkov!: Npc;
  tin!: Item;
  sardineLid!: Item;
  home!: DropPoint;
  pot!: Prop;
  hotelNet!: Prop;
  nets: NetZone[] = [];
  wheelhousePerch!: Perch;
  roostPerch!: Perch;
  nestPerch!: Perch;
  /** The search party, Voronova, the list, the set piece and the Wing (m3watch.ts). */
  watch!: M3Watch;
  /** Where the Dorothy May's wheelhouse roof and her pot are. */
  wheelhouseTop!: V3;
  potAt!: V3;
  deckH = 0;
  /** The skipper has the pot's lid up. */
  lidOpen = false;
  private lidDelay = 0;
  private lidClose = 0;
  /** When the skipper last said why the lid stays down (mission time). */
  private lidRefused = -100;
  /** (middles) How long the gull has had Osipov's prompt in front of it, uncalled (s). */
  private osipovDwell = 0;
  /** (walkout) Times the tin in the beak has taken the glass, and times the nest would not take it under the glass. */
  glints = 0;
  refusals = 0;
  /** (walkout) Behind the bank's roof, where the way home waits out of the glass; on its way on "go". */
  hidePerch!: Perch;
  private homeGoing = false;
  /** Pulls on the peg of the hotel net (two free the Wing). */
  pegPulls = 0;
  delivered = false;

  /** (W-12) Once the thing is home the file's last words are its own: no colour that was waiting is said. */
  protected override keptOpen(): boolean {
    return !this.delivered;
  }
  /** When it was brought home (s). */
  deliveredAt = -1;
  /** The tin was home before the party reached boat eight. */
  homeEarly = false;
  /** Diversions used: the list in the river, the glint, the Wing. */
  glintUsed = false;
  /** Times the gull stood in the glass; read by Sorokin. */
  inGlassEver = false;
  readByTower = false;
  /** Netted by Borovsky, once. */
  netted = false;
  lunchDone = false;
  private bounceCd = 0;
  private readonly beatsPlayed = new Set<string>();
  private sorokinTalk = 6;

  /** File 3's lessons (coach.ts): each new rule, one sentence, when it first matters. */
  lessons: Lesson[] = [
    {
      id: 'glass',
      pressing: true,
      optional: true,
      // (middles) Beside the Dorothy May with Osipov's eyes on her pot, the call is the prompt, unless the glass is on
      // the gull this moment.
      when: (m) => {
        const m3 = m as Mission3;
        // (walkout) Nor on the way home with the tin, where the way's own line says what the glass means now, and the
        // nest's delivery is the action.
        return m3.spotter.inRange(m.gull.pos) && m.elapsed > 12 && !(m3.osipovPrompt() && !m3.spotter.sees(m.gull.pos)) && m.beak !== m3.tin;
      },
      text: 'The tower reads the legs of a gull standing in his glass: fly while it is on you.',
      done: (m, s) => {
        const m3 = m as Mission3;
        // (play10) Beside the pot it is over when the glass has gone by: the call is the prompt again.
        return s.shown > 9 || m3.spotter.passedOver > 0 || (s.shown > 1.5 && m3.osipovPrompt() && !m3.spotter.sees(m.gull.pos));
      },
    },
    {
      id: 'tag',
      optional: true,
      when: (m) => m.objectiveState('scout') === 'active' && guardInSight(m, 'voronova', 120) && !(m as Mission3).osipovPrompt(),
      text: 'Keep {scout} on Lt Voronova until she is tagged.',
      done: (m) => m.objectiveState('scout') !== 'active',
    },
    {
      id: 'tin',
      pressing: true,
      optional: true,
      when: (m) => (m as Mission3).lidOpen && !m.beak && (m as Mission3).nearDorothy(8),
      text: 'The lid is up: get beak-close to the pot and {interact}.',
      done: (m) => (m as Mission3).tin.state !== ItemState.Placed,
    },
    {
      id: 'annex',
      pressing: true,
      optional: true,
      when: (m) => m.beak?.kind === 'annex',
      text: 'Over the river, {interact} lets the list go.',
      done: (m) => m.beak?.kind !== 'annex',
    },
    {
      id: 'shiny',
      pressing: true,
      optional: true,
      when: (m) => m.beak?.kind === 'lid',
      text: 'Over a roof in his sweep, {interact} drops the lid.',
      done: (m) => m.beak?.kind !== 'lid',
    },
    {
      id: 'peg',
      pressing: true,
      optional: true,
      when: (m) => (m as Mission3).nearPeg() && !(m as Mission3).watch.wingFree,
      text: '{interact} pulls the peg. It takes two.',
      done: (m) => (m as Mission3).watch.wingFree,
    },
  ];

  /** (sitting) No lesson of any kind in a second sitting (coach.ts `Teaches`). */
  noKite?: boolean;

  constructor(world: World, seed = 1967, sitting: Sitting = 1) {
    super(world, seed);
    this.sitting = sitting;
    // A near calm at low water: 4 kn from the south-south-east, too light to kite in (the gull cannot hang still and
    // watch the glass from the air); drops barely drift. Hazy and still is what makes the Boat Float smell.
    world.setWind(windOf(M3_CONDITIONS, seed));
  }

  private g(p: { e: number; n: number }): number {
    return standOn(this.world, p.e, p.n);
  }

  private top(p: { e: number; n: number }): number {
    return this.world.cellTop(p.e, p.n);
  }

  /** What the perches are there to watch (Mission.perchLooks): the gull turns to it as it settles. */
  protected override perchLooks(): Record<string, V3 | undefined> {
    return {
      'dorothy:wheelhouse': this.propAt('dorothy:pot', 0.3),
      // Out over the mud below the wall.
      wall: v3(-262, 384, this.world.groundAt(-262, 384) + 0.3),
      roost: this.propAt('hotel-net', 0.8),
      steps: this.chestOf('voronova'),
      pontoon: this.chestOf('grushkov'),
      // (The Wendy Ann's mast has none: turning the gull there changes the finely balanced knock off the mast that
      // tests/gull/m3pilot.ts compromisedByReading depends on for its fifth read.)
    };
  }

  protected setup(): void {
    this.id = 'm3';
    this.alarmedBeat = 'm3.alarmed';
    this.title = M3_STORY.title;
    this.parTime = 420;
    const W = this.world;
    const again = this.sitting === 2;
    const O = (id: string) => sittingObjective('m3', id, this.sitting);

    // The nest, on the lead flat on the bank's roof: it looks north over the Quay into the Boat Float.
    const nest = v3(M3.nest.e, M3.nest.n, this.top(M3.nest));
    this.spawnGull(v3(nest.e, nest.n, nest.h + 0.35), Math.atan2(ANNEX_A[8]!.e - nest.e, ANNEX_A[8]!.n - nest.n));
    // The first sight: from 4.5 m above and 5 m behind the gull at the roof's edge, high enough to see over the houses
    // in front, down into the Boat Float at low water, the Dorothy May and the mud just above the middle, the gull low
    // and right (review 3, T-1: from 12 m up the gull was a speck on a large grey roof; tools/frontdoor2/gate.ts).
    // (look3, review 4 U-16) It looked 22 degrees down and the Boat Float fell under the Ready slip (the file's line
    // runs to two rows): a field of roofs. Now 14 degrees: the float's mud and boats sit under the slip, the river
    // and Kingswear beyond. It is not held into the first second (GateView.hold): a gull low enough for the mud to
    // show would stand behind the radio's plate.
    // (O-11) From the bank's roof the float is twenty-five metres off, not seventy: 3.2 m up and 18 degrees down put
    // its mud and boats across the middle, under the slip, and the gull low and right, clear of the radio's plate.
    this.gateView = { toward: { e: -318, n: 392 }, dist: 5, up: 3.2, pitchDeg: 18, side: 2.4 };
    this.addProp({ id: 'nest', kind: 'nest', pos: nest, yaw: 0 });
    this.nestPerch = this.addPerch('nest', nest, P('nest').name, P('nest').hint);
    this.home = this.addDrop('home', v3(nest.e, nest.n, nest.h + 0.05), 'the nest', ['tin', 'food'], 'nest', 2.4);
    // (walkout) Where the bank's roof falls away from the tower, east of the nest.
    this.hidePerch = this.addPerch('bankroof', v3(HIDE.e, HIDE.n, W.footAt(HIDE.e, HIDE.n)), P('bankroof').name, P('bankroof').hint);

    // Twelve boats on the mud, in the order of the list.
    ANNEX_A.forEach((b, i) => this.addBoat(b, i));
    const dm = ANNEX_A[DOROTHY - 1]!;
    const fe = Math.sin(dm.yaw);
    const fn = Math.cos(dm.yaw);
    this.potAt = v3(dm.e - fe * 3, dm.n - fn * 3, this.deckH);
    this.pot = this.addProp({ id: 'dorothy:pot', kind: 'lobster_pot', pos: { ...this.potAt }, yaw: dm.yaw, data: { open: false } });
    this.wheelhouseTop = v3(dm.e + fe * 1.5, dm.n + fn * 1.5, this.deckH + 1.9);
    this.wheelhousePerch = this.addPerch('dorothy:wheelhouse', this.wheelhouseTop, P('dorothy:wheelhouse').name, P('dorothy:wheelhouse').hint);
    // The tin, in the pot under the bait. Out of reach until the skipper has the lid up.
    this.tin = this.addItem('tin', v3(this.potAt.e, this.potAt.n, this.potAt.h + 0.12), dm.yaw, 'the Dorothy May’s pot');
    this.tin.locked = true;
    // The skipper, aboard, mending a pot on the afterdeck.
    const sk = v3(dm.e - fe * 1.2 + fn * 0.8, dm.n - fn * 1.2 - fe * 0.8, this.deckH);
    this.skipper = { id: 'skipper', style: 'sailor', pos: sk, yaw: dm.yaw + PI * 0.75, anim: 'stir', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.skipper);

    // Perches. The wheelhouse is above; the others give a view of something.
    const ledge = M3.ledge;
    const ledgeTop = 1.4;
    // Built out from the wall's face (the box runs back into the wall, so that no gap shows between them).
    this.addProp({ id: 'ledge', kind: 'ledge', pos: v3(ledge.e - 0.6, ledge.n, -1.6), yaw: 0, data: { top: ledgeTop }, solids: [{ solid: this.box(ledge.e - 0.6, ledge.n, 0, 1.15, 1.1, -1.6, ledgeTop), dh0: 0, dh1: 0 }] });
    this.addPerch('wall', v3(ledge.e, ledge.n, ledgeTop), P('wall').name, P('wall').hint);
    this.roostPerch = this.addPerch('roost', W.highestNear(M3.roost.e, M3.roost.n, 1), P('roost').name, P('roost').hint);
    this.addPerch('steps', W.highestNear(M3.lamp.e, M3.lamp.n, 1), P('steps').name, P('steps').hint);
    const pb = M3.pontoonBollard;
    const pbh = this.g(pb);
    this.addProp({ id: 'pontoon-bollard', kind: 'bollard', pos: v3(pb.e, pb.n, pbh), yaw: 0, solids: [{ solid: this.cyl(pb.e, pb.n, 0.2, pbh, pbh + 0.6), dh0: 0, dh1: 0 }] });
    this.addPerch('pontoon', v3(pb.e, pb.n, pbh + 0.6), P('pontoon').name, P('pontoon').hint);
    // The Wendy Ann's mast: a view of the whole Boat Float, and of the tower. (It is in his sweep.)
    const wa = ANNEX_A.find((b) => b.kind === 'trawler')!;
    const mastTop = this.boatDeck(wa) + 6.6;
    this.addPerch('mast', v3(wa.e + Math.sin(wa.yaw) * 1.2, wa.n + Math.cos(wa.yaw) * 1.2, mastTop), 'Wendy Ann’s mast', 'The whole Boat Float, and the tower. He sweeps it.');

    // The nets: the Wing's roof at the hotel, and the station's.
    const hn = M3.hotelNet;
    const sn = M3.stationNet;
    // (the lead, 25 December) The hotel's net lies on the top of the hotel's own roof. Its floor was once read from the
    // house to the south, 6 m over what stands there, which is that house's roof: when the old streets were given
    // their storeys the floor rose a metre over the hotel's top, and the net stopped nobody. The depth keeps the
    // floor where it was (16.63 m under a top of 17.0).
    let hotelTop = -Infinity;
    for (let de = -hn.hx; de <= hn.hx; de += 0.5) for (let dn = -hn.hy; dn <= hn.hy; dn += 0.5) hotelTop = Math.max(hotelTop, W.footAt(hn.e + de, hn.n + dn));
    this.nets.push({ id: 'hotel', label: 'the hotel roof', ...hn, above: hotelTop - HOTEL_NET_DEPTH });
    this.nets.push({ id: 'station', label: 'the station roof', ...sn, above: this.g({ e: sn.e - sn.hx - 3, n: sn.n }) + 3.5 });
    // Each net is drawn over the highest point of its roof.
    const roofTop = (z: { e: number; n: number; hx: number; hy: number }) => {
      let h = -Infinity;
      for (let de = -z.hx; de <= z.hx; de += 1) for (let dn = -z.hy; dn <= z.hy; dn += 1) h = Math.max(h, W.cellTop(z.e + de, z.n + dn));
      return h + 0.3;
    };
    this.hotelNet = this.addProp({ id: 'hotel-net', kind: 'net', pos: v3(hn.e, hn.n, roofTop(hn)), yaw: 0, data: { w: hn.hx * 2, l: hn.hy * 2 } });
    this.addProp({ id: 'station-net', kind: 'net', pos: v3(sn.e, sn.n, roofTop(sn)), yaw: 0, data: { w: sn.hx * 2, l: sn.hy * 2 } });
    // The peg that holds the net's east edge down, a step from the strip of roof a gull can stand on.
    const rp = this.roostPerch.pos;
    const peg = { e: Math.max(rp.e - 1.1, hn.e + hn.hx), n: rp.n };
    this.addProp({ id: 'peg', kind: 'peg', pos: v3(peg.e, peg.n, this.top(peg)), yaw: 0, data: { pulls: 0 } });

    // The bollard at her post, where the list is put down to be written on.
    const bo = M3.bollard;
    const boh = this.g(bo);
    this.addProp({ id: 'bollard', kind: 'bollard', pos: v3(bo.e, bo.n, boh), yaw: 0, solids: [{ solid: this.cyl(bo.e, bo.n, 0.2, boh, boh + 0.6), dh0: 0, dh1: 0 }] });

    // The Colonel and his photographer on the pontoon; the photographer's lunch on his camera case.
    const gr = M3.grushkov;
    this.grushkov = { id: 'grushkov', style: 'officer', pos: v3(gr.e, gr.n, this.g(gr)), yaw: PI, anim: 'salute', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.grushkov);
    // handoff: (squad) Starshina Filin at the Colonel's elbow, at attention, saying very little. Seen and heard only.
    const fl = { e: gr.e + 1.2, n: gr.n + 0.1 };
    this.npcs.push({ id: 'filin', style: 'soldier', pos: v3(fl.e, fl.n, this.g(fl)), yaw: PI, anim: 'attention', headYaw: 0, headPitch: 0, phase: 0, moving: false });
    const cc = M3.cameraCase;
    const cch = this.g(cc);
    this.addProp({ id: 'camera-case', kind: 'case', pos: v3(cc.e, cc.n, cch), yaw: 0.3, solids: [{ solid: this.box(cc.e, cc.n, 0, 0.25, 0.18, cch, cch + 0.36), dh0: 0, dh1: 0 }] });
    const sandwich = this.addItem('sandwich', v3(cc.e, cc.n, cch + 0.37), 0.4, 'the photographer’s camera case');
    const ph = new Guard('photographer', 'The photographer', this, this.rng);
    ph.civilian = true;
    ph.style = 'civilian';
    ph.label = 'the photographer';
    ph.viewRange = 9;
    ph.canThrow = false;
    const pp = M3.photographer;
    ph.area = { eMin: pp.e - 1.5, eMax: pp.e + 1.5, nMin: pp.n - 2, nMax: pp.n + 2 };
    ph.routine = [
      { ...pp, yaw: 0.18, wait: 7, anim: 'read', label: 'frames the Colonel', watch: true },
      { ...pp, yaw: 0.75, wait: 4, anim: 'idle', label: 'winds on' },
    ];
    ph.routineText = ph.routineLabels().join(' · ');
    ph.lines = { suspicious: ['Shoo. Not in the picture.'], alert: ['My sandwich!'], return: ['Hold it, Colonel.'] };
    this.photographer = this.addGuard(ph);
    if (!again) ph.guardedItem = sandwich;
    sandwich.watched = true;

    // The sardine-tin lid on the Embankment, and things to eat on the mud.
    const sl = M3.sardineLid;
    // (sitting) In the second it is on the bollard before the Colonel, to put some light under his chin: the
    // photographer's to mind, and out of the tower's range.
    this.sardineLid = again ? this.addItem('lid', v3(pb.e, pb.n, pbh + 0.61), 0.7, 'the photographer’s bollard') : this.addItem('lid', v3(sl.e, sl.n, this.g(sl) + 0.01), 0.7, 'the Embankment');
    if (again) {
      ph.guardedItem = this.sardineLid;
      this.sardineLid.watched = true;
      ph.lines = { ...ph.lines, alert: ['My light! It has my LIGHT!'] };
    }
    for (const w of M3.worms) this.addItem('worm', v3(w.e, w.n, this.g(w) + 0.02), this.rng.next() * 2 * PI, 'the mud');
    this.addItem('crab', v3(M3.crab.e, M3.crab.n, this.g(M3.crab) + 0.03), 0.8, 'the foot of the wall');

    // Sgt Sorokin on the tower. His own eyes do nothing: the glass is the rule (spotter.ts).
    const tw = M3.tower;
    // (garrison) On a stack of ammunition boxes on the tower's roof as drawn (to see over the battlements), his eye 1.75 m over them.
    // He stood before on nothing, at the merlons' height, with his eye at 30.6: it is now 0.25 m higher.
    const roof = W.footAt(tw.e, tw.n);
    const stand = roof + BARREL;
    const eye = stand + 1.75;
    this.addProp({ id: 'sorokin_barrel', kind: 'ammo_stack', pos: v3(tw.e, tw.n, roof), yaw: 0.3, data: { h: BARREL } });
    const so = new Guard('sorokin', 'Sgt Sorokin', this, this.rng);
    so.label = 'the tower';
    so.offDuty = true;
    so.canThrow = false;
    so.groundOverride = () => stand;
    this.spotter = new Spotter(this, v3(tw.e, tw.n, eye), sweep(W));
    so.viewRange = this.spotter.range;
    so.fovDeg = this.spotter.widthDeg;
    so.routine = this.spotter.routineFor(tw);
    so.routineText = so.routineLabels().join(' · ');
    so.lines = { ...so.lines, ...guardLines(pool('m3', 'sorokin')) };
    this.sorokin = this.addGuard(so);
    this.spotter.syncGuard(so);

    // Private Borovsky, the Anti-Gull Section: the Embankment rail, the station's net, the Boat Float's rail.
    const b = new Guard('borovsky_net', 'Pte. Borovsky', this, this.rng);
    b.label = 'the net man';
    b.viewRange = 16;
    b.walkSpeed = 1.3;
    b.canThrow = false;
    b.area = { eMin: -292, eMax: -268, nMin: 330, nMax: 392 };
    const r = M3.rail.e;
    b.routine = [
      // (The quay's edge runs in to the west at this end: three and a half metres in from the rail's line keeps him on it.)
      { e: r - 3.6, n: 338, yaw: 0, wait: 4, anim: 'look_up', label: 'the rail, south', say: pool('m3', 'borovsky').calm[0] },
      { e: r, n: 362, yaw: WEST, wait: 5, anim: 'look_up', label: 'the station’s net' },
      { e: r, n: 378, yaw: 0, wait: 4, anim: 'idle', label: 'the rail, north' },
      { e: -286.6, n: 387.2, yaw: WEST, wait: 5, anim: 'look_up', label: 'the Boat Float rail', say: pool('m3', 'borovsky').calm[3] },
      { e: r, n: 370, yaw: PI, wait: 3, anim: 'idle', label: 'back down the rail' },
    ];
    b.routineText = b.routineLabels().join(' · ');
    b.lines = { ...b.lines, ...guardLines(pool('m3', 'borovsky')) };
    // (play10, B-5) What he goes to when a gull has sat under his feet long enough (tickFirst).
    b.distractions['station'] = [{ e: r, n: 352, yaw: WEST, speed: 1.3, anim: 'look_up', wait: 24, say: pool('m3', 'borovsky').calm[1] }];
    this.borovsky = this.addGuard(b);
    this.netMan = new NetMan(b);

    // Everybody else, the list and its clock (m3watch.ts).
    this.watch = new M3Watch(this);
    // (beats, Y-6) Every start was the same to a tenth of a second. The tower's round begins part way into its sweep,
    // and Osipov counts a little longer or shorter, from a stream of the file's own seed (the mission's stream is left
    // as it was, so the worms, the Wing and the guards are where they were).
    const opening = new Rng((Math.imul(this.missionSeed, 0x9e3779b1) ^ 0x3c3c3c) >>> 0);
    // Within what the round can bear: the tower's windows keep step with the search party's and the glint's lid, so the
    // glass begins somewhere in its first stop (0 to 3.6 s in), not anywhere in its round: begun at the stop before, a
    // pilot's lid on the station roof was never seen, and one under the wall met the party.
    this.spotter.startAt(0, opening.next() * this.spotter.points[0]!.hold * 0.9);
    this.watch.countTime = COUNT_TIME + opening.range(-1, 2);
    this.watch.recountTime = RECOUNT_TIME + opening.range(-1, 1);
    this.director = this.watch;

    // Objectives.
    if (again) {
      // (sitting) No lessons, and every order open from the first second. The first three share the marker of the moment.
      const mark = () => this.secondMark();
      this.addObjective('osipov', O('osipov'), mark);
      this.addObjective('boat', O('boat'), mark);
      this.addObjective('tin', O('tin'), mark, false, 'hidden');
      this.addObjective('dull', O('dull'), () => this.ledgePerch().pos, false, 'hidden');
      this.lessons = [];
      this.noKite = true;
      this.lessonsSkipped = true;
    } else {
      this.addObjective('takeoff', O('takeoff'));
      this.addObjective('scout', O('scout'), () => this.watch.voronova.headPosition(), true, 'hidden');
      this.addObjective('boat', O('boat'), () => this.boatMark(), false, 'hidden');
      this.addObjective('tin', O('tin'), () => (this.tin.state === ItemState.Placed ? this.tin.pos : undefined), false, 'hidden');
      this.addObjective('count', O('count'), () => this.wallMark(), false, 'hidden');
    }
    // (walkout) The marker for home is the nest when the way is clear, and the Embankment wall, out of the glass, when not.
    this.addObjective('home', O('home'), () => this.homeTarget(), false, 'hidden');
    this.addObjective('wing', O('wing'), this.roostPerch.pos, true, again ? 'active' : 'hidden');
    this.addObjective('lunch', O('lunch'), undefined, true, again ? 'active' : 'hidden');
  }

  /** A boat on the mud, her hull and wheelhouse solid, sitting where she grounded. */
  private addBoat(b: BoatSpot, i: number): void {
    const ground = this.g(b);
    const big = b.kind === 'trawler';
    const free = big ? 1.0 : 0.95;
    const sit = ground + 0.35;
    const deck = sit + free;
    if (i === DOROTHY - 1) this.deckH = deck;
    const fe = Math.sin(b.yaw);
    const fn = Math.cos(b.yaw);
    const id = i === DOROTHY - 1 ? 'dorothy' : `boat-${i + 1}`;
    // Box solids take their yaw from east, anticlockwise: a bow at compass `yaw` has its length along −yaw.
    const solids: Prop['solids'] = [
      { solid: this.box(b.e, b.n, -b.yaw, 1.7, 5, ground - 0.2, deck), dh0: 0, dh1: 0 },
      { solid: this.box(b.e + fe * 1.5, b.n + fn * 1.5, -b.yaw, 0.9, 1.0, deck, deck + 1.9), dh0: 0, dh1: 0 },
    ];
    if (big) solids.push({ solid: this.cyl(b.e + fe * 1.2, b.n + fn * 1.2, 0.1, deck, deck + 6.6), dh0: 0, dh1: 0 });
    this.addProp({ id, kind: b.kind, pos: v3(b.e, b.n, sit), yaw: b.yaw, data: { name: b.name, colour: b.colour, aground: true, list: i + 1 }, solids });
  }

  /** The deck height of a boat on the list. */
  boatDeck(b: BoatSpot): number {
    return this.g(b) + 0.35 + (b.kind === 'trawler' ? 1.0 : 0.95);
  }

  // ------------------------------------------------------------------ the beats

  /** Play a beat of the script: radio lines on the radio, `aloud` lines over the speaker's head, a few seconds apart. */
  beat(id: string, from = 0, only?: number): void {
    // (sitting) A second sitting says its own for this moment, or nothing.
    const b = sittingBeat(id, this.sitting);
    if (!b) return;
    let delay = 0;
    b.lines.forEach((l, i) => {
      if (i < from || (only !== undefined && i !== only)) return;
      if (l.aloud) {
        const who = SPEAKER_IDS[l.speaker] ?? l.speaker;
        const show = () => this.sayAloud(who, l.text);
        if (delay <= 0) show();
        else this.after(delay, show);
        delay += Math.max(2.6, l.text.length / 15);
      } else {
        // On the radio, as the story writes it: its speaker's label and its priority.
        const moot = this.mootFor(id);
        if (delay <= 0) this.sayLine(id, i, undefined, moot);
        else this.after(delay, () => this.sayLine(id, i, undefined, moot));
      }
    });
  }

  /**
   * (W-10) When a beat that sets the file up has nothing left to say: a line of it still waiting for room on the radio
   * then is dropped (Mission.say). A player who reads the prompt has the tin home in half a minute, and heard the man
   * on the tower, the ring, the wall and "Home, Scrumpy" one after another when it was all over.
   */
  private mootFor(id: string): (() => boolean) | undefined {
    switch (id) {
      case 'm3.tagged':
        return () => this.delivered || this.tin.state !== ItemState.Placed;
      case 'm3.sorokin':
      case 'm3.got_tin':
        return () => this.delivered;
      // (play10) What is at the bottom of the tin is said over it, or not at all.
      case 'm3.photograph':
        return () => this.counted && !this.onLedge();
      // (walkout) Where to fly and what is netted are no use once the tin is in the beak: the way home has its own line.
      case 'm3.wall':
      case 'm3.nets':
        return () => this.delivered || this.tin.state !== ItemState.Placed;
      default:
        return undefined;
    }
  }

  /** A beat that is played once in the operation, whatever sets it off again. */
  beatOnce(id: string, from = 0): void {
    if (this.beatsPlayed.has(id)) return;
    this.beatsPlayed.add(id);
    this.beat(id, from);
  }

  hasPlayed(id: string): boolean {
    return this.beatsPlayed.has(id);
  }

  /** A line said aloud by someone in the scene (a speech bubble). */
  sayAloud(who: string, text: string, t = 3.4): void {
    const g = this.guards.find((x) => x.id === who || (who === 'borovsky' && x.id === 'borovsky_net'));
    if (g) {
      g.say(text, t);
      return;
    }
    const n = this.npcs.find((x) => x.id === who);
    if (n) n.speech = { text, t };
  }

  // ------------------------------------------------------------------ the flight

  protected override onStart(): void {
    this.music('mission');
    this.beat('m3.start');
    if (this.sitting === 2) this.watch.showClock();
    this.after(16, () => this.beatOnce('m3.sorokin'));
  }

  /** The gull is on the Dorothy May (her wheelhouse, or her deck). */
  onDorothy(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Ground) return false;
    if (g.perch === this.wheelhousePerch) return true;
    return dist2d(g.pos, ANNEX_A[DOROTHY - 1]!) < 4.6 && g.pos.h > this.deckH - 0.2;
  }

  onWheelhouse(): boolean {
    const g = this.gull;
    return g.mode === Mode.Ground && dist2d(g.pos, this.wheelhouseTop) < 1.3 && Math.abs(g.pos.h - 0.3 - this.wheelhouseTop.h) < 0.6;
  }

  nearDorothy(r: number): boolean {
    return dist(this.gull.pos, this.potAt) < r;
  }

  nearPeg(): boolean {
    const p = this.props.find((x) => x.id === 'peg')!;
    return dist(this.gull.pos, p.pos) < 2.2;
  }

  protected override tick(dt: number): void {
    const g = this.gull;
    const W = this.watch;
    if (this.objectiveState('takeoff') === 'active' && g.isAirborne() && g.timeInMode > 0.3) {
      this.completeObjective('takeoff');
      this.setObjective('scout', 'active');
      this.setObjective('boat', 'active');
      this.setObjective('lunch', 'active');
      this.setObjective('wing', 'active');
    }
    if (this.objectiveState('osipov') === 'active' && this.tin.state === ItemState.Placed && this.elapsed > 1 && !this.watch.osipovStandsBy()) this.completeObjective('osipov');
    this.tickSpotter(dt);
    this.tickNets(dt);
    this.tickLid(dt);
    // Where Mother has something to say about where the gull is.
    const hotel = M3.hotelNet;
    if (Math.hypot(g.pos.e - hotel.e, g.pos.n - hotel.n) < 75 && this.elapsed > 8) this.beatOnce('m3.nets');
    if (this.elapsed > 20 && g.isAirborne() && Math.abs(g.pos.e - M3.rail.e) < 60 && g.pos.n > 300 && g.pos.n < 420) this.beatOnce('m3.wall');
    if (Math.hypot(g.pos.e - M3.tower.e, g.pos.n - M3.tower.n) < 40) this.beatOnce('m3.padre');
    // (middles) Mother on the man standing by her, when the prompt has been up a while and the gull has not called: a
    // stranger who reads the prompt and calls hears nothing more (the opening's radio is full enough).
    this.osipovDwell = this.osipovPrompt() ? this.osipovDwell + dt : 0;
    if (this.osipovDwell > OSIPOV_NUDGE && W.counts === 0) this.beatOnce('m3.osipov');
    if (this.objectiveState('boat') === 'active' && this.onDorothy()) {
      this.completeObjective('boat');
      this.setObjective('tin', 'active');
      // (W-10) Mother's aside is for a quiet radio; the skipper's own word is over his head either way. Queued behind
      // the opening, it was heard a second after the tin was home.
      this.beat('m3.boat', 0, this.radioQuiet() ? undefined : 0);
    }
    // The lunch objective points at the nearest thing to eat, or home with food in the beak.
    if (this.objectiveState('lunch') === 'active') {
      if (this.beak?.isFood) this.setObjectiveTarget('lunch', this.home.pos);
      else this.setObjectiveTarget('lunch', undefined);
    }
    for (const n of this.npcs) n.phase += dt;
    if (this.sitting === 2) this.tickDull(dt);
    else this.tickFirst(dt);
    if (this.delivered && !this.completed) this.tickLastWords();
  }

  /**
   * (ninth, Z-2's tail) The tin is home: the file ends when the skipper has been named and Mother's turn about the list
   * is read, LAST_WORDS_3.cap s after the tin at most. A gull still in the air by LAST_WORDS_3.flying is steering for
   * nothing: the turn is said then, and the sheet waits while it is read.
   */
  private tickLastWords(): void {
    const since = this.elapsed - this.deliveredAt;
    if (since > LAST_WORDS_3.cap) this.completeMission(1.5);
    else if (!this.watch.named) return;
    else if (this.turnWaiting()) {
      if (since > LAST_WORDS_3.flying) this.completeMission(LAST_WORDS_3.read);
    } else if (this.radioHeld === 0 && this.teachFree() <= this.elapsed + 0.3) this.completeMission(1.5);
  }

  /** The tower's glass: the rule, what it does to the level, and how it looks to the HUD. */
  private tickSpotter(dt: number): void {
    const s = this.spotter;
    const so = this.sorokin;
    s.update(dt);
    s.syncGuard(so);
    // His label says when he has read a gull, so that the player knows what it cost.
    if (!s.holding && s.reads > 0) so.telling = s.reads === 1 ? 'has read a ringed gull' : `has read a ringed gull ${s.reads} times`;
    for (const e of s.events) {
      if (e.kind === 'in_glass') {
        this.inGlassEver = true;
        if (!this.readByTower) this.beatOnce('m3.in_glass');
      } else if (e.kind === 'read') this.onRead();
      else if (e.kind === 'glint') this.onGlint();
      else if (e.kind === 'glint_lost') this.onGlintLost(); else if (e.kind === 'shiny') {
        this.glintUsed = this.glintUsed || this.sardineLid.state !== ItemState.Placed;
        so.say(pool('m3', 'sorokin').extra!['glint']![0]!, 3);
        if (this.glintUsed) {
          this.beatOnce('m3.glint');
          // (middles) And he sends the man standing by number nine to look at it.
          if (this.watch.osipovStandsBy()) {
            this.after(2.4, () => so.say(pool('m3', 'sorokin').extra!['sendOsipov']![0]!, 3));
            this.watch.sendToShiny(e.item.pos);
          }
        }
      }
    }
    s.events.length = 0;
    // His glass, for the HUD's ring: a man taking an interest while it is reading the gull. (Only on the ring: his
    // own suspicion stays at nothing, or the Guard would make a question of it.)
    const reading = this.readByTower ? 1 : s.progress > 0 ? Math.min(s.progress / Math.max(s.need, 0.1), 1) : 0;
    so.seesGull = s.inGlass;
    const n = this.noticers.find((x) => x.id === so.id);
    if (n) {
      n.strength = reading;
      n.noticing = reading > 0;
      n.sees = s.inGlass;
    }
    // What he mutters, now and then, from up there.
    this.sorokinTalk -= dt;
    if (this.sorokinTalk <= 0) {
      this.sorokinTalk = 9 + this.rng.next() * 8;
      const p = pool('m3', 'sorokin');
      so.say(this.rng.pick(this.readByTower ? p.afterwards : s.progress > 0 ? p.suspicious : p.calm), 3);
    }
  }

  /**
   * Sorokin has read the ring. It costs what any rung costs: the alert ladder up one rung (so one boat skipped at her
   * next call). The first time is a warning, said at once; only reads again and again climb to alarmed and Lockdown.
   */
  private onRead(): void {
    const first = !this.readByTower;
    this.readByTower = true;
    this.stats.spotted++;
    if (this.beak?.isMission) {
      this.stats.carryingSeen = true;
      this.stats.cleanEscape = false;
    }
    this.toast(toast('m3', 'read'), 'bad');
    this.banner('READ', 'bad', 2.4);
    this.sfx('alert', undefined, -2);
    this.sorokin.say(pool('m3', 'sorokin').alarmed[0]!, 3.5);
    if (first) this.beatOnce('m3.read');
    else this.beat('m3.read_again');
    // One rung up the ladder; and the garrison remembers a ring: the k-th read takes it to rung k at least, however
    // much it has cooled since (the fourth is over the top: Lockdown).
    const rung = Math.max(this.alert.level + 1, this.spotter.reads);
    const next = rung <= 3 ? ALERT_RUNGS[rung]! : ALERT_TOP;
    // A read costs one boat at her next call, however many rungs it lifts the ladder.
    const skips = this.watch.pendingSkips;
    this.raiseAlert('spotted', Math.max(next - this.alert.heat, 1));
    if (!this.watch.pieceArmed) this.watch.pendingSkips = skips + 1;
    // The shout carries down: everybody on the Boat Float is on edge, looking higher and further, for a while.
    for (const gd of this.guards) if (gd !== this.sorokin && !gd.civilian && !gd.offDuty) gd.alarmTimer = Math.max(gd.alarmTimer, 25);
  }

  /** The nets: no footing on a netted roof; Borovsky's net; the peg. */
  private tickNets(dt: number): void {
    const g = this.gull;
    this.bounceCd = Math.max(this.bounceCd - dt, 0);
    const z = g.mode === Mode.Ground ? netAt(this.nets, g.pos) : undefined;
    if (z && this.bounceCd <= 0) {
      this.bounceCd = 1;
      g.takeOff(this);
      this.toast(`No footing: ${z.label} is netted.`, 'warn');
      this.beatOnce('m3.nets');
    }
    const ev = this.netMan.update(dt, g, this.running);
    if (ev === 'caught') {
      this.netted = true;
      this.sfx('bonk', g.pos, -2, 0.7);
      this.banner('NETTED', 'warn', 2);
      this.beat('m3.borovsky_net');
      // (sitting) He lets it go, and enters it in the book: an incident like any other question.
      if (this.sitting === 2) this.raiseAlert('question', HEAT.question);
    } else if (ev === 'released') {
      // He has done his duty, as he understands it. From now on he sees nothing.
      this.borovsky.offDuty = true;
      this.borovsky.suspicion = 0;
      if (this.borovsky.state !== GuardState.Routine) this.borovsky.enter(GuardState.Return);
    }
  }

  /**
   * The skipper lifts the lid of his pot for a gull on his wheelhouse, and puts it down when it has gone. (middles) Not
   * while Osipov has his eyes on it: then he says so, and a lid that is up goes down.
   */
  private tickLid(dt: number): void {
    const W = this.watch;
    const busy = W.pieceStarted;
    const watched = this.tin.state === ItemState.Placed && this.potWatched();
    if (watched && this.lidOpen) {
      this.lidOpen = false;
      this.skipper.anim = 'stir';
    }
    if (!busy && watched && this.onWheelhouse()) {
      this.lidDelay += dt;
      if (this.lidDelay > 0.8 && this.elapsed - this.lidRefused > 8) {
        this.lidRefused = this.elapsed;
        this.skipper.speech = { text: this.sitting === 2 ? secondBark('m3', 'skipper', 'watched') : pool('m3', 'skipper').extra!['watched']![0]!, t: 3 };
      }
    } else if (!busy && this.onWheelhouse()) {
      this.lidDelay += dt;
      this.lidClose = 8;
      if (!this.lidOpen && this.lidDelay > 0.8) {
        this.lidOpen = true;
        this.skipper.anim = 'point';
        this.skipper.speech = { text: pool('m3', 'skipper').suspicious[1]!, t: 3 };
        this.sfx('grab', this.potAt, -10, 0.6);
      }
    } else {
      this.lidDelay = 0;
      if (this.lidOpen) {
        this.lidClose -= dt;
        if (this.lidClose <= 0 || busy || this.tin.state !== ItemState.Placed) {
          this.lidOpen = false;
          this.skipper.anim = 'stir';
        }
      }
    }
    this.pot.data = { open: this.lidOpen };
    if (this.tin.state === ItemState.Placed) this.tin.locked = !this.lidOpen;
  }

  /** (middles) Beside her, beak empty, with Osipov's eyes on the pot: the prompt is the call, and the lessons give way. */
  osipovPrompt(): boolean {
    return this.running && !this.beak && this.tin.state === ItemState.Placed && this.nearDorothy(8) && !this.watch.pieceArmed && this.potWatched();
  }

  /** (middles) Osipov, standing by number nine, has the Dorothy May's pot in his eye now. */
  potWatched(): boolean {
    return this.watch.osipov.watches(v3(this.potAt.e, this.potAt.n, this.potAt.h + 0.3));
  }

  /** (middles) The long call: and Osipov, if he hears it, counts the gulls. */
  override longCall(): void {
    const before = this.stats.calls;
    super.longCall();
    if (this.stats.calls > before) this.watch.heardCall(this.gull.pos);
  }

  override onLanded(water: boolean): void {
    if (water) return;
    if (netAt(this.nets, this.gull.pos)) this.bounceCd = 0;
  }

  // ------------------------------------------------------------------ interaction

  override interact(): void {
    if (this.running && !this.beak && !this.watch.wingFree && this.nearPeg()) {
      this.pullPeg();
      return;
    }
    // (ninth, Z-11) On the ledge with the tin still bright: the shine comes off on the weed.
    if (this.needsDull() && this.beak === this.tin && this.onLedge()) {
      if (this.rubFrom < 0) {
        this.rubFrom = this.elapsed;
        this.sfx('clatter', this.gull.pos, -10, 0.8);
      }
      return;
    }
    // (play10, B-5) On the ledge with the tin: it is opened, gone through and shut, a press a layer.
    if (this.needsCount() && this.beak === this.tin && this.onLedge()) {
      if (this.lookLeft <= 0) this.nextLayer();
      return;
    }
    // (walkout) Not under the glass: he would have the nest.
    if (this.running && this.beak === this.tin && this.glassOnTin() && this.dropInRange(this.tin) === this.home) {
      this.refusals++;
      this.toast(toast('m3', 'homeRefusedToast'), 'warn');
      return;
    }
    super.interact();
  }

  // ------------------------------------------------------------------ (play10, B-5) the first sitting's middle

  /** The tin has been gone through; the layers looked at so far; and how long the one in hand still takes (s). */
  counted = false;
  private layersSeen = 0;
  private lookLeft = 0;
  /** How long the list has been the order of the moment with the gull in the air (s). */
  private listT = 0;
  /** Off for the Dorothy May on "go": it goes on, whatever the glass does next. */
  private boatGoing = false;

  /**
   * (O-100) The tin open on the ledge: how many of its layers are out (1 to `M3_FIRST.layers`), and where it has been
   * put down with them beside it: on the bare stone clear of the wrack, its front to the river. Nothing while it is
   * shut or in the air. Drawing reads it; the tin is the gull's all the while.
   */
  tinOpen(): { layers: number; pos: V3; yaw: number } | undefined {
    if (!this.tinIsOpen()) return undefined;
    const at = this.tinAt ?? this.tinSpot();
    return { layers: this.layersSeen, pos: v3(M3.ledge.e + at.e, M3.ledge.n + at.n, this.ledgePerch().pos.h), yaw: -Math.PI / 2 };
  }

  private tinIsOpen(): boolean {
    return this.needsCount() && this.beak === this.tin && this.layersSeen > 0 && this.onLedge();
  }

  /** Which of `TIN_SPOTS` the open tin lies at: chosen as it is opened, kept while the gull stays down with it. */
  private tinAt: TinSpot | undefined;

  /** How far a spot is from the gull, and whether it is in the player's view: not under her, nor hidden close before her. */
  private tinSpotSeen(s: TinSpot): { d: number; seen: boolean } {
    const de = M3.ledge.e + s.e - this.gull.pos.e;
    const dn = M3.ledge.n + s.n - this.gull.pos.n;
    const d = Math.hypot(de, dn);
    const ahead = Math.abs(wrapAngle(Math.atan2(de, dn) - this.gull.yaw)) < TIN_VIEW.hidden;
    return { d, seen: d >= TIN_VIEW.clear && !(ahead && d < TIN_VIEW.ahead) };
  }

  /** The first spot in the player's view; with none, the one furthest from the gull. */
  private tinSpot(): TinSpot {
    const all = TIN_SPOTS.map((s) => ({ s, ...this.tinSpotSeen(s) }));
    return (all.find((x) => x.seen) ?? all.reduce((a, b) => (b.d > a.d ? b : a))).s;
  }

  /** The tin's place is chosen as it is opened or as the gull comes down with it again, and again only if she stands on it. */
  private keepTinSpot(): void {
    if (!this.tinIsOpen()) this.tinAt = undefined;
    else if (!this.tinAt || this.tinSpotSeen(this.tinAt).d < TIN_VIEW.under) this.tinAt = this.tinSpot();
  }

  /** The first sitting's tin has not been looked in yet. */
  needsCount(): boolean {
    return this.sitting !== 2 && !this.counted && !this.delivered;
  }

  /**
   * What comes before the boat: Lt Voronova's list, then the ledge while the glass is on the Boat Float, then her
   * wheelhouse. A gull that is there already, or has something in the beak, is left to get on.
   */
  frontStage(): 'list' | 'wall' | 'boat' {
    if (this.sitting === 2 || this.tin.state !== ItemState.Placed || this.beak || this.watch.pieceArmed || this.onDorothy() || this.lidOpen) return 'boat';
    const v = this.watch.voronova;
    if (this.objectiveState('scout') === 'active' && this.listT < M3_FIRST.listS && !v.offDuty && !v.isBusy()) return 'list';
    if (this.objectiveState('scout') !== 'done' || this.boatGoing || this.glassAway()) return 'boat';
    return 'wall';
  }

  private boatMark(): V3 {
    const s = this.frontStage();
    return s === 'list' ? this.watch.voronova.headPosition() : s === 'wall' ? this.wallMark() : this.wheelhouseTop;
  }

  /** The way to the ledge, mark by mark: round the north end of the rail with the tin, out over the river, and in. */
  private wallWay(): 'round' | 'river' | 'ledge' {
    const g = this.gull;
    if (!g.isAirborne()) return this.beak === this.tin && this.inTheFloat() ? 'round' : 'ledge';
    if (this.beak === this.tin && this.inTheFloat() && dist2d(g.pos, M3_FIRST.round) > 9) return 'round';
    // Out over the river far enough to turn and look at it; and then it keeps to the ledge until it is over the quay again.
    if (g.pos.e > M3_FIRST.river.e - 5) this.overRiver = true;
    else if (g.pos.e < M3.ledge.e - 3) this.overRiver = false;
    return this.overRiver ? 'ledge' : 'river';
  }

  private overRiver = false;

  private inTheFloat(): boolean {
    const p = this.gull.pos;
    return p.e < M3_FIRST.round.e - 4 && p.n < M3_FIRST.round.n + 6;
  }

  private wallMark(): V3 {
    const w = this.wallWay();
    return w === 'ledge' ? this.ledgePerch().pos : v3(M3_FIRST[w].e, M3_FIRST[w].n, M3_FIRST[w].h);
  }

  private tickFirst(dt: number): void {
    const air = this.gull.isAirborne();
    if (air && this.objectiveState('boat') === 'active' && this.frontStage() === 'list') this.listT += dt;
    if (!air) this.boatGoing = false;
    else if (this.objectiveState('scout') === 'done' && this.glassAway()) this.boatGoing = true;
    if (this.onLedge() && this.netAbove() && this.borovsky.state !== GuardState.Distracted) this.netT += dt;
    if (this.netT > M3_FIRST.netS && this.borovsky.state !== GuardState.Alert) {
      this.netT = 0;
      this.borovsky.startDistraction('station');
    }
    this.keepTinSpot();
    if (!this.layersSeen || this.counted) return;
    // It gets its breath back, as the second sitting's does: the way on is twelve metres up.
    if (this.onLedge()) this.gull.breath = Math.min(1, this.gull.breath + dt / 10);
    this.lookLeft = Math.max(0, this.lookLeft - dt);
  }

  private nextLayer(): void {
    if (this.layersSeen >= M3_FIRST.layers) {
      this.counted = true;
      this.sfx('clatter', this.gull.pos, -8, 1.1);
      this.completeObjective('count');
      this.setObjective('home', 'active');
      this.keepTinSpot();
      return;
    }
    this.layersSeen++;
    this.lookLeft = M3_FIRST.layerS;
    this.sfx(this.layersSeen === 1 ? 'clatter' : 'grab', this.gull.pos, -10, 0.8);
    if (this.layersSeen === M3_FIRST.layers) this.beatOnce('m3.photograph');
    this.keepTinSpot();
  }

  /** The screen's line with the tin in the beak until it has been looked in, and up from the ledge once it has. */
  private countPrompt(): string {
    const g = this.gull;
    if (!this.running || this.sitting === 2 || this.beak !== this.tin || this.delivered) return '';
    if (g.mode === Mode.Tumble || g.mode === Mode.Water) return '';
    if (this.counted) return g.isAirborne() && this.homeGoing && this.wellUnderNest() && !this.glassOnTin() ? toast('m3', 'countUp') : '';
    if (!this.onLedge()) {
      const way = this.wallWay();
      if (!g.isAirborne()) return toast('m3', way === 'round' ? 'countOffRound' : 'countOff');
      return toast('m3', way === 'round' ? 'countRound' : way === 'river' ? 'countOver' : this.glassOnTin() ? 'countSeen' : 'countAir');
    }
    if (this.lookLeft > 0) return toast('m3', `countLook${this.layersSeen}`);
    return toast('m3', this.layersSeen === 0 ? 'countOpen' : this.layersSeen < M3_FIRST.layers ? 'countNext' : 'countShut');
  }

  /** How long he has stood over the gull on the ledge (s). */
  private netT = 0;

  /** Borovsky is at the rail over the ledge with a net he would use. */
  netAbove(): boolean {
    const b = this.borovsky;
    return this.sitting !== 2 && !this.netted && !b.offDuty && dist2d(b.pos, this.ledgePerch().pos) < M3_FIRST.netM;
  }

  private wellUnderNest(): boolean {
    return this.gull.pos.h < this.home.pos.h - 1;
  }

  // ------------------------------------------------------------------ (ninth, Z-11) the second sitting's middle

  /** The shine is off the tin; when the rubbing began (s), or -1. */
  dulled = false;
  private rubFrom = -1;

  /** The second sitting's tin is still as they polished it. */
  needsDull(): boolean {
    return this.sitting === 2 && !this.dulled && !this.delivered;
  }

  private ledgePerch(): Perch {
    return this.perches.find((p) => p.id === 'wall')!;
  }

  onLedge(): boolean {
    const g = this.gull;
    const p = this.ledgePerch().pos;
    return !g.isAirborne() && dist2d(g.pos, p) < M3_SECOND.near && Math.abs(g.pos.h - p.h) < 1.2;
  }

  /** The nest does not take it bright: the glass would be on the nest by the next sweep. */
  override dropInRange(it: Item, slack = 1): DropPoint | undefined {
    const d = super.dropInRange(it, slack);
    return d === this.home && it === this.tin && (this.needsDull() || this.needsCount()) ? undefined : d;
  }

  /** Lower than the nest: {land} from here would bring the gull to the foot of the bank's wall. */
  private underNest(): boolean {
    const dh = this.gull.pos.h - this.home.pos.h;
    if (dh > 1) this.overNest = true;
    else if (dh < -1.5) this.overNest = false;
    return !this.overNest;
  }

  /** It has been up at the nest's level since it was last well below it. */
  private overNest = false;

  private tickDull(dt: number): void {
    if (this.rubFrom < 0 || this.dulled) return;
    // It gets its breath back, as under File 7's lee: the way on is twelve metres up, and a gull out of breath came
    // to the bank below its roof.
    this.gull.breath = Math.min(1, this.gull.breath + dt / (M3_SECOND.rub - 1));
    if (this.beak !== this.tin || !this.onLedge()) {
      this.rubFrom = -1;
      return;
    }
    if (this.elapsed - this.rubFrom < M3_SECOND.rub) return;
    this.dulled = true;
    this.completeObjective('dull');
    this.setObjective('home', 'active');
    this.beatOnce('m3.second.dull');
  }

  private dullPrompt(): string {
    if (!this.running || this.beak !== this.tin || !(this.dulled || this.needsDull())) return '';
    const g = this.gull;
    if (g.mode === Mode.Tumble || g.mode === Mode.Water) return '';
    const t = secondOf('m3')!.toasts!;
    if (this.dulled) {
      // The way home, over whatever there is to eat on the bank, and up before it is down: the ledge is under the quay and the nest
      // is over the roofs. At the nest, the delivery's own lines.
      if (this.dropInRange(this.tin) === this.home) return '';
      if (!g.isAirborne()) return dist2d(g.pos, this.home.pos) < DELIVERY_REACH && !this.underNest() ? '' : t.dullHome!;
      return this.underNest() ? t.dullUp! : t.dullHomeAir!;
    }
    if (this.onLedge()) return this.rubFrom >= 0 ? t.dullWait! : t.dullRub!;
    return g.isAirborne() ? t.dullAir! : t.dullOff!;
  }

  private pullPeg(): void {
    this.pegPulls++;
    const peg = this.props.find((x) => x.id === 'peg')!;
    peg.data = { pulls: this.pegPulls };
    this.sfx('bonk', peg.pos, -4, 1.4);
    if (this.pegPulls === 1) {
      this.toast('The peg gives a little. Once more.', 'info');
      return;
    }
    this.nets[0]!.off = true;
    this.hotelNet.visible = false;
    this.completeObjective('wing');
    this.watch.freeTheWing();
  }

  override prompt(): string {
    if (this.running && !this.beak && !this.watch.wingFree && this.nearPeg()) return this.pegPulls ? '{interact} Pull the peg again' : '{interact} Pull the peg';
    const it = this.beak;
    if (this.running && it?.kind === 'annex' && this.world.isWater(this.gull.pos.e, this.gull.pos.n)) return '{interact} Let go of Annex A, into the river';
    if (this.sitting === 2 && this.tin.state === ItemState.Placed) return this.secondPrompt();
    // (middles) Beside her with Osipov's eyes on the pot, the one thing to do.
    if (this.osipovPrompt()) return toast('m3', 'osipovWatch');
    // (walkout) Home with the tin: the way past the glass, one thing at a time.
    const dull = this.dullPrompt() || this.countPrompt();
    if (dull) return dull;
    const hk = this.homeKey();
    if (hk) return toast('m3', !this.onLedge() ? hk : hk === 'homeWait' ? 'homeWaitWall' : hk === 'homeGo' && this.netAbove() ? 'netWait' : hk);
    if (this.running && !it && this.tin.state === ItemState.Placed && this.tin.locked && this.nearDorothy(3)) return 'The lid is down. The skipper lifts it for a gull on his wheelhouse.';
    const base = super.prompt();
    if (!base && this.gull.isAirborne() && this.objectiveState('boat') === 'active') {
      // (play10, B-5) What comes before the boat, in the air.
      const s = this.frontStage();
      if (s !== 'boat') return toast('m3', s === 'list' ? 'listAir' : this.wallWay() === 'ledge' ? 'planWaitAir' : 'planWaitOver');
      if (this.boatGoing && !this.nearDorothy(8)) return toast('m3', 'planBoatAir');
    }
    if (!this.running || this.objectiveState('scout') !== 'done' || this.tin.state !== ItemState.Placed || it || this.watch.pieceArmed) return base;
    // (U-5) Once Voronova is tagged, the plan, unless something nearer is on offer (a snatch, food in the beak).
    const p = this.gull.isPerched() ? this.gull.perch : undefined;
    if (base && !(p?.hint && base === `${p.name} — ${p.hint}`)) return base;
    if (this.onLedge() && this.glassAway()) return toast('m3', this.netAbove() ? 'netWait' : 'planBoat');
    return toast('m3', !this.glassAway() ? 'planWait' : this.potWatched() ? 'planCall' : 'planGo');
  }

  // ------------------------------------------------------------------ (sitting) the second sitting's plan

  /** (sitting) The lid lies still where the tower can see it, near a stop of his sweep: the glass will come on it. */
  lidSetOut(): boolean {
    const it = this.sardineLid;
    if (it.state !== ItemState.Loose || it.onWater || it.vel.e !== 0 || it.vel.n !== 0 || it.vel.h !== 0) return false;
    return this.lidWouldShow(it.pos);
  }

  /** (sitting) A lid lying at `p` would take the glass as it goes round. */
  private lidWouldShow(p: V3): boolean {
    const sp = this.spotter;
    const at = v3(p.e, p.n, p.h + 0.05);
    if (!sp.inRange(at)) return false;
    const a = sp.aimOf(at);
    const near = (sp.shinyCatchDeg * PI) / 180;
    const caught = sp.points.some((s) => {
      const b = sp.aimOf(s.at);
      return Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw))) < near && Math.abs(a.pitch - b.pitch) < near;
    });
    return caught && this.lineOfSight(sp.eye, at);
  }

  /** (sitting) Over the station's roof with the lid, where it would lie in the tower's sight. */
  private overTheRoof(): boolean {
    const g = this.gull.pos;
    const z = this.nets[1]!;
    if (Math.abs(g.e - z.e) > z.hx - 0.6 || Math.abs(g.n - z.n) > z.hy - 1) return false;
    const h = this.world.footAt(g.e, g.n);
    return g.h > h && g.h < h + 8 && this.lidWouldShow(v3(g.e, g.n, h));
  }

  /**
   * (sitting) Where the plan stands, until the tin is in the beak. Osipov's eyes are off the pot ('away'), and the
   * glass off the Boat Float too ('go'); the lid is in the beak ('carry'), or lies where the glass will find it
   * ('out'); or nothing is done yet ('fetch'). 'aboard': on her wheelhouse with nobody looking.
   */
  secondStage(): 'aboard' | 'go' | 'away' | 'carry' | 'out' | 'fetch' {
    if (!this.potWatched()) {
      if (this.onDorothy() || (this.lidOpen && this.nearDorothy(8))) return 'aboard';
      // With his back turned for a moment only (coming back to his post), it is not yet the player's.
      if (!this.watch.osipovStandsBy()) return this.glassAway() ? 'go' : 'away';
    }
    if (this.beak === this.sardineLid) return 'carry';
    return this.lidSetOut() ? 'out' : 'fetch';
  }

  /** (sitting) The marker of the moment: the lid, the roof, the ledge under the wall, her wheelhouse, the tin. */
  private secondMark(): V3 | undefined {
    if (this.tin.state !== ItemState.Placed) return undefined;
    switch (this.secondStage()) {
      case 'aboard':
        return this.lidOpen ? this.tin.pos : this.wheelhouseTop;
      case 'go':
        return this.wheelhouseTop;
      case 'carry': {
        const r = M3_SECOND.roof;
        return v3(r.e, r.n, this.world.footAt(r.e, r.n) + 0.3);
      }
      case 'away':
      case 'out':
        return this.perches.find((p) => p.id === 'wall')!.pos;
      default:
        return this.sardineLid.pos;
    }
  }

  /** (sitting) The second sitting's prompt until the tin is taken: whatever is within reach, else the plan. */
  private secondPrompt(): string {
    const t = secondOf('m3')!.toasts!;
    const stage = this.secondStage();
    const air = this.gull.isAirborne();
    if (stage === 'carry' && air && this.overTheRoof()) return t.shineDrop!;
    const p = this.gull.isPerched() ? this.gull.perch : undefined;
    const base = super.prompt();
    const near = !!base && !(p?.hint && base === `${p.name} — ${p.hint}`);
    if (near && stage !== 'carry') return base;
    if (!this.running || this.watch.pieceArmed || (this.beak && this.beak !== this.sardineLid)) return base;
    switch (stage) {
      case 'aboard':
        return this.lidOpen ? t.lidUp! : this.onWheelhouse() ? t.lidSoon! : air ? t.awayGoAir! : t.awayGo!;
      case 'go':
        return air ? t.awayGoAir! : t.awayGo!;
      case 'away':
        return air ? t.awayAir! : t.awayWait!;
      case 'carry':
        return t.shineCarry!;
      case 'out':
        if (p?.id === 'wall') return t.shineWait!;
        return air ? t.shineAwayAir! : t.shineAway!;
      default:
        return this.onDorothy() ? t.seenHere! : t.shineFetch!;
    }
  }

  // ------------------------------------------------------------------ (walkout) the way home

  /** (walkout) Where the tin is to the glass: in a flying beak, the gull's place; otherwise nowhere. */
  carriedShiny(): V3 | undefined {
    const g = this.gull;
    if (!this.running || this.beak !== this.tin || !g.isAirborne() || this.dulled) return undefined;
    return v3(g.pos.e, g.pos.n, g.pos.h);
  }

  carrying(): boolean {
    return this.beak === this.tin;
  }

  /** (walkout) Sorokin's glass is on the tin now: following it, or with the gull that has it standing in his glass. */
  glassOnTin(): boolean {
    const sp = this.spotter;
    if (this.dulled) return false;
    if (sp.holding?.why === 'glint') return true;
    const g = this.gull.pos;
    return this.beak === this.tin && sp.sees(v3(g.e, g.n, g.h));
  }

  /**
   * (walkout) {land} with the tin while the way home is not clear comes down behind the bank's roof, not on the nest
   * beside it: the nest under his glass would not take it.
   */
  override findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined {
    const best = super.findPerch(from, look, maxDist, maxAngleDeg);
    if (this.beak !== this.tin || maxDist < DELIVERY_REACH) return best;
    const k = this.homeKey();
    if (k === 'homeGo' || k === 'homeGoAir' || k === undefined || k === 'homeWait') return best;
    // Looking at the marker behind the bank's roof (out of the tower's sight, and so often out of the gull's until it
    // is over the ridge): there, as the assist comes down at a wanted drop.
    const h = this.hidePerch.pos;
    const d = dist(from, h);
    if (d > maxDist || d < 0.5) return best;
    const to = v3((h.e - from.e) / d, (h.n - from.n) / d, (h.h - from.h) / d);
    const ang = (Math.acos(Math.max(-1, Math.min(1, to.e * look.e + to.n * look.n + to.h * look.h))) * 180) / PI;
    return ang <= maxAngleDeg + 10 ? this.hidePerch : best;
  }

  /**
   * (walkout) Whether the way from `from` to the nest is the gull's: the glass is not on the tin, and as it will sweep
   * for as long as the flight needs (HOME_GO at most) it comes no nearer than HOME_CLEAR_DEG to any point of the way.
   */
  homeClear(from: V3 = this.gull.pos): boolean {
    const sp = this.spotter;
    if (sp.holding?.why === 'glint') return false;
    const nest = this.home.pos;
    const flat = dist2d(from, nest);
    const need = Math.min(HOME_GO, flat / 9 + 3);
    const way: V3[] = [];
    for (let k = 0; k <= 6; k++) way.push(v3(from.e + ((nest.e - from.e) * k) / 6, from.n + ((nest.n - from.n) * k) / 6, nest.h + 2));
    const near = (HOME_CLEAR_DEG * PI) / 180;
    for (const aim of sp.aimsAhead(need)) for (const p of way) if (sp.inRange(p) && sp.acrossFrom(aim, p) < near) return false;
    return true;
  }

  /** (walkout) The gull is somewhere the tower cannot see (under the wall's edge, behind a roof, out of range). */
  outOfGlass(): boolean {
    const p = this.gull.pos;
    const at = v3(p.e, p.n, p.h + 0.1);
    return !this.spotter.inRange(at) || !this.lineOfSight(this.spotter.eye, at);
  }

  /**
   * (walkout) The screen's line for the way home with the tin, as the plan's: go while the glass is on the Boat Float
   * and will stay off the way; otherwise down under the Embankment wall, out of his sight, and wait there. At the nest
   * with the way clear, the delivery's own line. Undefined without the tin.
   */
  homeKey(): HomeKey | undefined {
    const g = this.gull;
    if (!this.running || this.beak !== this.tin || this.delivered || this.dulled || this.needsDull() || this.needsCount()) return undefined;
    if (g.mode === Mode.Tumble || g.mode === Mode.Water) return undefined;
    const followed = this.glassOnTin();
    const air = g.isAirborne();
    if (!followed && this.dropInRange(this.tin) === this.home) return undefined;
    if (followed) {
      this.homeGoing = false;
      // On its feet out of his sight he loses it in a moment: wait there.
      if (!air && this.outOfGlass()) return 'homeWait';
      if (!air && dist2d(g.pos, this.home.pos) < 3.5) return 'homeRefused';
      return air ? 'homeSeen' : 'homeOff';
    }
    // On its way on "go", it goes on: the flight was judged clear when it set off.
    if (air && this.homeGoing) return 'homeGoAir';
    if (!air) this.homeGoing = false;
    if (this.homeClear()) {
      if (air) this.homeGoing = true;
      return air ? 'homeGoAir' : 'homeGo';
    }
    if (air) return 'homeLow';
    return this.outOfGlass() ? 'homeWait' : 'homeOff';
  }

  /** (walkout) The home order's marker: the nest on "go", behind the bank's roof otherwise. */
  homeTarget(): V3 {
    // (ninth, Z-11) From the ledge under the wall, over the nest until the gull is up at its level.
    if (this.dulled) return this.gull.isAirborne() && this.underNest() ? v3(this.home.pos.e, this.home.pos.n, this.home.pos.h + 3) : this.home.pos;
    const k = this.homeKey();
    if (k === 'homeGo' || k === 'homeGoAir' || k === undefined) return this.homeGoing && this.wellUnderNest() ? v3(this.home.pos.e, this.home.pos.n, this.home.pos.h + 3) : this.home.pos;
    return this.hidePerch.pos;
  }

  /** (walkout) The tin has taken the glass: Sorokin says so, and Mother says what to do, once. */
  private onGlint(): void {
    this.glints++;
    const so = this.sorokin;
    so.say(pool('m3', 'sorokin').extra!['glint']![this.glints > 1 ? 1 : 0]!, 3);
    this.toast(toast('m3', 'glintToast'), 'warn');
    this.beatOnce('m3.glinted');
  }

  /** (walkout) The glass has lost the tin: behind the bank, he waits for it there. */
  private onGlintLost(): void {
    const so = this.sorokin;
    const lines = pool('m3', 'sorokin').extra!;
    // (play10, B-5) Lost under the Embankment wall, he keeps his glass on the top of it: the way home waits for that too.
    const ledge = this.ledgePerch().pos;
    if (this.beak === this.tin && this.needsCount() && dist2d(this.gull.pos, ledge) < BANK_NEAR) {
      so.say(lines['wall']![0]!, 3.2);
      this.spotter.holdOn(v3(ledge.e - 2, ledge.n, this.world.footAt(ledge.e - 3, ledge.n) + 0.6), M3_FIRST.wallWatchS, 'the top of the wall');
      return;
    }
    if (this.beak !== this.tin || dist2d(this.gull.pos, this.home.pos) > BANK_NEAR) {
      so.say(lines['lost']![1]!, 2.6);
      return;
    }
    so.say(lines['bank']![0]!, 3.2);
    const n = this.home.pos;
    this.spotter.holdOn(v3(n.e, n.n, n.h + 0.3), BANK_WATCH_S, 'the bank roof');
  }

  /** (middles) Nothing has its eye on the Dorothy May's pot: the glass is elsewhere, and Osipov is not looking. */
  potClear(): boolean {
    return this.glassAway() && !this.potWatched();
  }

  /**
   * (U-5) Whether the only eye on the Dorothy May is elsewhere now: Sorokin's glass is not on (nor panning to) a stop
   * on the Boat Float, and could not see a gull on her wheelhouse from where it points. The party, the skipper and
   * Voronova do not read legs; a gull on a boat is beneath their notice.
   */
  glassAway(): boolean {
    if (this.sorokin.watchingNow && !this.spotter.holding) return false;
    return !this.spotter.sees(v3(this.wheelhouseTop.e, this.wheelhouseTop.n, this.wheelhouseTop.h + 0.3));
  }

  protected override onTagged(g: Guard): void {
    if (g === this.watch.voronova && this.objectiveState('scout') === 'active') {
      this.completeObjective('scout');
      this.beat('m3.tagged');
      this.watch.showClock();
    }
  }

  protected override onItemGrabbed(it: Item): void {
    if (it === this.sardineLid && this.sitting === 2) this.beatOnce('m3.second.got_lid');
    if (it === this.tin) {
      if (this.objectiveState('osipov') === 'active') this.completeObjective('osipov');
      if (this.objectiveState('boat') === 'active') this.completeObjective('boat');
      this.completeObjective('tin');
      if (this.needsDull()) {
        this.setObjective('dull', 'active');
        this.beatOnce('m3.second.polished');
      } else this.setObjective(this.needsCount() ? 'count' : 'home', 'active');
      this.beatOnce('m3.got_tin');
      this.skipper.anim = 'stir';
      this.skipper.speech = { text: pool('m3', 'skipper').alarmed[2]!, t: 3 };
    }
  }

  protected override onFoodSecured(): void {
    if (this.lunchDone) return;
    this.lunchDone = true;
    this.completeObjective('lunch');
  }

  protected override onItemDelivered(it: Item): void {
    if (it !== this.tin) return;
    this.delivered = true;
    this.deliveredAt = this.elapsed;
    this.homeEarly = this.watch.boat < 8;
    this.completeObjective('home');
    // (V-5) The list in Mother's handwriting is the plot: said when the gull is down and the radio quiet.
    // (W-10) And after the skipper has been named. With the tin home the party comes straight for him (onTinHome), and
    // the file ends on that: "Received." now, his name as he is taken, then whose typing put him on the list. Before,
    // the turn came first and a player learnt who "him" was when the file was over.
    if (this.watch.named) this.sayTurn(() => this.beat('m3.home'));
    else {
      this.sayLine('m3.home', 0);
      this.sayTurn(
        () => this.beat('m3.home', 1),
        () => this.watch.named,
      );
    }
    this.watch.onTinHome();
  }

  /** Tests: straight past the take-off. */
  skipTutorial(): void {
    if (this.objectiveState('takeoff') !== 'active') return;
    this.completeObjective('takeoff');
    for (const id of ['scout', 'boat', 'lunch', 'wing']) this.setObjective(id, 'active');
  }

  // ------------------------------------------------------------------ the review

  override primaryDone(): boolean {
    return this.delivered;
  }

  /** Any of the diversions: the list in the river, the glint (in a second sitting it is the order, not a liberty), the Wing. */
  get diversions(): number {
    return (this.watch.listDrowned > 0 ? 1 : 0) + (this.glintUsed && this.sitting !== 2 ? 1 : 0) + (this.watch.wingFree ? 1 : 0);
  }

  /** Seen (or read) is a Hooligan; a diversion, a Saboteur; a question, a Shadow; nothing, a Ghost. */
  override approach(): Approach {
    const s = this.stats;
    if (s.spotted > 0) return APPROACHES.hooligan;
    if (s.watcherHits > 0 || this.diversions > 0) return APPROACHES.saboteur;
    if (s.questions > 0) return APPROACHES.shadow;
    return APPROACHES.ghost;
  }

  protected override resultLines(): [string, number][] {
    const lines: [string, number][] = [['The tin brought home to the nest', this.delivered ? 500 : 0]];
    if (this.delivered && this.homeEarly) lines.push(['Not on the list: home before boat eight', 100]);
    return lines;
  }

  protected override remarks(): string[] {
    const r: string[] = [];
    for (const c of M3_STORY.committee) {
      // ('Always.' remarks are the end of the file's: awards.ts puts them first, won or lost.)
      if (c.when === 'The Wing was freed.' && this.watch.wingFree) r.push(c.text);
      else if (c.when === 'Annex A was put in the river.' && this.watch.listDrowned > 0) r.push(c.text);
      else if (c.when === 'The ring was read.' && this.readByTower) r.push(c.text);
    }
    if (this.sitting === 2) {
      const own = (when: string) => secondOf('m3')!.committee.find((c) => c.when === when)!.text;
      if (this.glintUsed) r.push(own('The lid was used.'));
      if (this.netted) r.push(own('Borovsky netted the gull.'));
    }
    return r;
  }

  override debriefText(): string {
    if (this.sitting === 2) return secondOf('m3')!.debrief.standard;
    return M3_STORY.debrief.standard;
  }

  /** A Ghost who was home early is A+; unseen with a diversion is an A; seen is a B at best. */
  override gradeBands(): GradeBand[] {
    return [
      [1550, 'A+', 'Distinguished Gull Cross'],
      [1300, 'A', 'Exemplary'],
      [900, 'B', 'Satisfactory'],
      [600, 'C', 'Adequate, with Reservations'],
      [0, 'D', 'Under Review'],
    ];
  }

  /** The personnel file's entries this run has earned (story/m3.ts `personnel`), for whoever files them. */
  earned(): string[] {
    const out: string[] = [];
    if (this.delivered && !this.inGlassEver) out.push('m3.under_the_wall');
    if (this.spotter.passedOver > 0 && !this.readByTower) out.push('m3.different_legs');
    if (this.watch.listDrowned > 0) out.push('m3.carbon');
    if (this.glintUsed) out.push('m3.magpie');
    if (this.homeEarly) out.push('m3.not_on_the_list');
    if (this.watch.wingFree) out.push('m3.wing_out');
    if (this.netted) out.push('m3.let_go');
    if (this.readByTower) out.push('m3.read');
    return out;
  }

  /** The words of a toast with a count in it ("Search: boat 6 of 9"). */
  listToast(n: number): string {
    return fill(toast('m3', 'list'), { n });
  }

  /** The HUD's clock slot, worded as every file's is: what happens at that time, then the count. */
  clockLabel(n: number): string {
    return fill(toast('m3', 'clock'), { n });
  }
}

/** A guard the gull could tag from here: untagged, in range and in plain sight. */
function guardInSight(m: Mission, id: string, range: number): boolean {
  const gd = m.guards.find((x) => x.id === id);
  if (!gd || gd.tagged) return false;
  const eye = m.gull.eye();
  const head = gd.headPosition();
  if (Math.hypot(head.e - eye.e, head.n - eye.n, head.h - eye.h) > range) return false;
  return m.lineOfSight(eye, head);
}
