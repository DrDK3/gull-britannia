/**
 * Mission 1 — A Chip Off the Old Block, on the real Bayard's Cove.
 *
 * Learn to fly and perch, steal lunch, snatch the courier's dispatch from under Private Borovsky's nose outside the
 * Custom House on Bayard's Cove, and deliver it to the lobster pot aboard the Dorothy May in the Boat Float.
 *
 * Two approaches:
 * - Unseen (timing): wait on the Custom House gutter or roof, out of a calm sentry's eyeline, until his routine takes
 *   him to the river wall or down towards the fort. Then drop, snatch and leave over the roofs.
 * - Distraction: from the quay lamp or the Brixham Lass's mast, poop on the sentry (he goes to the pump to scrub his
 *   tunic) or in his tea (he goes up the lane to the field kitchen for a refill). Either way the table is left
 *   unwatched.
 *
 * Positions are SailSim's local metres (e east, n north of the RDYC); heights are m ODN, read from the world where
 * they stand on the town (roofs, quay) so they match the picture.
 */
import { HEAT } from './alert';
import { windOf } from './flight/wind';
import { FLAP_HEARING, Guard, GuardState } from './guard';
import { Mode, RADIUS as GULL_RADIUS, type Perch } from './gull';
import { ItemState, type Item } from './items';
import { M1Trouble } from './m1trouble';
import { M1Watch } from './m1watch';
import { Mission, type DropPoint, type MissionConditions, type Npc, type PoopTarget, type Prop, type SnatchPlace } from './mission';
import { APPROACHES, type Approach } from './scoring';
import type { Lesson } from './coach';
import { M1_STORY, bark, fill, guardLines, perch, pool, remark, secondBark, secondOf, sittingObjective, type Sitting } from './story';
import { dist2d, v3, type V3, type World } from './world';

const PI = Math.PI;
/** Compass yaws (north is 0). */
const EAST = PI / 2;
const SOUTH = PI;
const WEST = -PI / 2;

/**
 * Saturday 3 June 1967, 13.20 British Summer Time (12.20 UTC). The moon was two days past its last quarter, so the
 * tides were near neaps: a modest high water in mid-afternoon. The heights and the time are estimates from the moon's
 * phase and Dartmouth's mean neap range, not from a 1967 tide table (SOURCES.md).
 */
export const M1_CONDITIONS: MissionConditions = {
  startTime: '1967-06-03T12:20:00Z',
  windKn: 9,
  windFromDeg: 235,
  hwTime: '1967-06-03T13:35:00Z',
  hwHeightM: 4.0,
  lwHeightM: 1.9,
  sky: 'fair',
};

/** Where things are (e, n). Heights come from the world. */
export const M1 = {
  // At the north-east corner of its flat roof (review 3, T-1: from the middle of the roof the first sight was half roof).
  nest: { e: -297, n: 303 },
  stationRoof: { e: -277, n: 372 },
  churchRoof: { e: -396, n: 346 },
  customGutter: { e: -320.6, n: 59 },
  customChimney: { e: -325, n: 60 },
  coveLamp: { e: -311.3, n: 63.5 },
  brixham: { e: -297.5, n: 52, yaw: 0.12 },
  /** The fort's wall where the parapet has gone and the head is flat (FORT_WALL, src/render/bayards.ts: corners 4 to 5). */
  fortParapet: { e: -282.4, n: -14.7 },
  table: { e: -317.8, n: 58.2 },
  post: { e: -314.2, n: 56.6 },
  barrel: { e: -315.2, n: 54.2 },
  river: { e: -312.6, n: 66.5 },
  fortEnd: { e: -302.5, n: 31 },
  /** The fort side of the sentry's round: the corner by the bakery, where he looks down the cove. */
  corner: { e: -310.5, n: 47.5 },
  pump: { e: -319.6, n: 74.5 },
  kitchen: { e: -331.5, n: 77.5 },
  laneFoot: { e: -317.5, n: 71.5 },
  sill: { e: -312.8, n: 40.2 },
  bench: { e: -278.8, n: 310 },
  dorothy: { e: -318, n: 392, yaw: 0.05 },
  sentryArea: { eMin: -335, eMax: -299, nMin: 22, nMax: 90 },
};

/**
 * The field kitchen's sugar (beats m1.sugar_seen and m1.sugar; Design C1.3): a bowl of lumps on the kitchen's top,
 * between the cauldron and the tea boiler. Taken, Borovsky finds his tea unsweetened at the next sip, and goes up the
 * lane to say so: a second way past the sentry, and a quieter one.
 */
export const SUGAR = {
  /** From the kitchen's middle (m east, m north) and above its feet. */
  at: { e: 0.3, n: -0.08, h: 1.2 },
  /** Mother mentions it once, to an operative looking at it from within this range (m) and cone (°). */
  seenRange: 16,
  seenCone: 18,
};

/**
 * The friend aboard the Dorothy May (beat m1.mackerel): a hand from the wheelhouse door takes the dispatch from the
 * pot just aft of it and leaves a mackerel there. In the boat's own frame, as the view draws it (missionView.ts): x to
 * starboard, y up from the waterline, z aft (the bow is −z). The door is the wheelhouse's, aft and to starboard; the
 * pot stands on the deck a metre aft of it, where an arm from the doorway reaches it.
 */
export const FRIEND = {
  /** Where the hand is, in the doorway (reach 0), and over the pot (reach 1). */
  doorway: { x: 0.4, y: 1.95, z: -0.45 },
  overPot: { x: 0.33, y: 1.42, z: 0.42 },
  /** The pot on the afterdeck. */
  pot: { x: 0.35, y: 0.95, z: 0.45 },
  /** Where the mackerel is laid: on the pot's top, beside the hatch. */
  laid: { x: 0.2, y: 1.3, z: 0.5 },
  /** The beat, in seconds from the moment it starts: the door opens; out, the dispatch taken; in; out again with the
   * mackerel, laid; in; the door shut. */
  open: 0.4,
  out: [0.5, 1.2],
  took: 1.2,
  back: [1.3, 2.0],
  out2: [2.6, 3.3],
  laidAt: 3.3,
  back2: [3.4, 4.1],
  shut: [4.2, 4.6],
  /** The longest the friend waits for the operative to look his way, once it has delivered (s). */
  waitForEyes: 4,
  /** After the mackerel is laid, the review waits this long for the operative to take it, unless lunch is still wanted. */
  holdForFish: 8,
} as const;

/** The friend's door (0 shut, 1 open), how far his arm is out (0 to 1), and what is in his hand, `t` s into the beat. */
export function friendPose(t: number): { door: number; reach: number; holds: '' | 'dispatch' | 'mackerel' } {
  const F = FRIEND;
  const ramp = (a: readonly [number, number] | readonly number[], x: number) => Math.max(0, Math.min(1, (x - a[0]!) / (a[1]! - a[0]!)));
  const door = t < F.shut[0] ? Math.min(1, t / F.open) : 1 - ramp(F.shut, t);
  let reach: number;
  if (t < F.back[0]) reach = ramp(F.out, t);
  else if (t < F.out2[0]) reach = 1 - ramp(F.back, t);
  else if (t < F.back2[0]) reach = ramp(F.out2, t);
  else reach = 1 - ramp(F.back2, t);
  const holds = t >= F.took && t < F.back[1] ? 'dispatch' : t >= F.back[1] + 0.3 && t < F.laidAt ? 'mackerel' : '';
  return { door: Math.max(0, door), reach, holds };
}

/** File 1's words (story/m1.ts): perches, objectives and Private Borovsky's lines, by name. */
/** A gull this near the courier's table (m, on the map) has found the cove by itself: its lessons end there. */
const OWN_WAY_M = 100;

/**
 * (O-125) The station's roof for the order "Land on the station roof": the building's rectangle on the map about
 * `M1.stationRoof` (m east and west of it, south, north: a metre or two generous, since the height does the telling)
 * and how far under the flat's level a gull's middle may be (m): the slopes, the canopy over the pavement and the
 * covered approach's roof are the station's roof to whoever lands on them; the pavement under the canopy, 3 m lower
 * still, is not. `settled` is how long on its feet (s), so a bounce off the slates is not a landing.
 */
export const STATION_ROOF = { e: 7, s: 16.5, n: 10.5, below: 2.4, settled: 0.25 };

/**
 * (W-18) When the plan may say "go" (Mission1.outOfEarshot): each man this far from the table (m; a metre beyond where a
 * wingbeat is heard) and with this long still to look away (s; the gull needs a second to come down and one to go).
 */
export const GO = { earshot: FLAP_HEARING + 1, left: 3 } as const;
/**
 * (W-18) What the sentry hears of a wingbeat at the river wall, looking out (RoutineStep.hears): his plain hearing and
 * no more. The straight way from the table to the pot passes 5.2 m behind him there, inside FLAP_HEARING: a player at
 * the mouse's turn rate, who flies that line, was heard and spotted on every start, and one at the trackpad's, whose
 * wider turn passes at 6.8 m, on none.
 */
export const RIVER_HEARS = 0.5;

/**
 * (sitting, D174) The second sitting: what the garrison learned from Borovsky's report, and nothing else. A saucer on
 * his tea (the drop that sent him up the lane sends him nowhere); a mug on the dispatch from the start (the first pull
 * clatters: mission.ts `grab`); Corporal Dunayev at the foot of the lane from the start; a carbon beside the courier,
 * wanted too; the clerk's chips gone, so that lunch is the pasty; and the tank's first round no longer wide
 * (garrisonPlay.ts `ranging`). What answers it is one rule: they all come to a noise. Mrs Pascoe's shout, and the
 * courier's, empty the table; his sugar and his tunic take Borovsky off it alone.
 */
export const M1_SECOND = {
  /** The barrel at the courier's elbow, with his carbon on it. */
  carbon: { e: -332.1, n: 80.3 },
  /** A man this near the table hears the mug come off the dispatch (m; a metre beyond the clatter: mission.ts `grab`). */
  clatter: 15,
  /** The plan is on the screen with the gull this near the table (m): the fort's wall, where one waits out a search, is 80. */
  planM: 100,
  /** Seen, and this near the table (m): the prompt and the marker say to go, and to stay away until they have done looking. */
  fleeM: 130,
} as const;

const P = (id: string) => perch('m1', id);
const B = (key: string) => bark('m1', 'borovsky', key);

/**
 * (secondlook) While his back is turned and his ears are out of it, {land} at the dispatch takes the gull to the table
 * from this far (m): from a roof across the cove the lamp, 9 m short of it, came within the assist's 18 m first, and
 * "go" was over before a second try.
 */
const TABLE_REACH = 36;
/** (ninth) Nearer than this to the courier's table the gull is in the cove (m). */
const COVE_NEAR_M = 30;
/** (secondlook) Once there, this far from it before it is told the way again (m): it came back on the turn between two dives. */
const COVE_LEFT_M = 80;
/** (secondlook) No first sight of anything is remarked on for this long after the dispatch is in the pot (s). */
const POT_QUIET_S = 8;
/** (shakedown) "There's your sentry": said once he has been in the view this near (m), this near its middle (degrees), this long (s). */
const SENTRY_SAID = { m: 80, cone: 35, s: 0.7 };
/** (shakedown) Fed, and this far from where it ate (m), the gull is offered food again. */
const FED_LEAVES_M = 40;
/** (shakedown) The base mission offers what lies within this of the beak (m: mission.ts PROMPT_RANGE). */
const FED_REACH_M = 4.5;
/** (shakedown) No aircraft for this long (s) after the first arrival within OWN_WAY_M of the table, or until the sentry is tagged. */
const FIRST_LOOK_S = 30;

export class Mission1 extends Mission {
  sentry!: Guard;
  dispatch!: Item;
  pasty!: Item;
  chips: Item[] = [];
  pot!: DropPoint;
  stash!: DropPoint;
  stationPerch!: Perch;
  /** The flying lessons are over: on the station roof, or by the gull's own road (endLessons). */
  private lessonsOver = false;
  gutterPerch!: Perch;
  lampPerch!: Perch;
  private fortPerch!: Perch;
  clerk!: Npc;
  cook!: Npc;
  mug!: Prop;
  mugTarget!: PoopTarget;
  /** The field kitchen's sugar (SUGAR), and whether Borovsky has gone up the lane about it. */
  sugar!: Item;
  sugarSent = false;
  private teaSpilled = false;
  /** The baker, the corporal, the courier and his clock (m1watch.ts). */
  watch!: M1Watch;
  /** (O-129) The chains of cause and effect, what Borovsky remembers, and the log his report is written from. */
  trouble?: M1Trouble;
  private hintTimer = 0;
  lunchDone = false;
  /** (shakedown) Where lunch was done with, until the gull has left it. */
  private fedAt: V3 | undefined;
  /** (shakedown) How long the untagged sentry has been in the view (s), and when the gull first came near the cove. */
  private sentrySeen = 0;
  private coveAt = Infinity;
  /** (secondlook) Within COVE_NEAR_M of the table since the lessons (wayPrompt). */
  private beenIn = false;
  delivered = false;
  private distractionSaid = '';
  /** The friend in the wheelhouse (beat m1.mackerel): his door and arm (drawn), the mackerel he leaves. */
  friend!: Prop;
  mackerel!: Item;
  /** When the dispatch was delivered, and when the friend's beat started (mission seconds); undefined until then. */
  private deliveredAt: number | undefined;
  friendFrom: number | undefined;
  /** The mackerel is on the pot (mission seconds), and the beat is over. */
  mackerelAt: number | undefined;
  /** (sitting) The courier's carbon: in the second sitting only. */
  carbon?: Item;
  /** (sitting) The second sitting has no lessons: the player has had them (coach.ts `Teaches`). */
  lessons?: Lesson[];
  noKite?: boolean;
  /** (sitting) The last noise said to have emptied the table (m1.second.clear), by when it was made. */
  private noiseAt = -Infinity;

  constructor(world: World, seed = 1967, sitting: Sitting = 1) {
    super(world, seed);
    this.sitting = sitting;
    // handoff: flight. The day's wind blows over the town (flight/wind.ts).
    world.setWind(windOf(M1_CONDITIONS, seed));
  }

  /** Ground and roof heights. */
  private g(p: { e: number; n: number }): number {
    return this.world.groundAt(p.e, p.n);
  }

  private top(p: { e: number; n: number }): number {
    return this.world.cellTop(p.e, p.n);
  }

  /** What the perches are there to watch (Mission.perchLooks): the gull turns to it as it settles. */
  protected override perchLooks(): Record<string, V3 | undefined> {
    const sentry = this.chestOf('borovsky');
    return {
      // South down the river, towards Bayard's Cove.
      station: v3(-262, 240, this.world.waterLevel + 1),
      gutter: sentry,
      // His round, along the quay to the river wall (he is under the roof's edge from the chimney itself).
      chimney: v3(-305, 55, 4.5),
      lamp: this.propAt('mug', 0.2),
      'brixham:mast': this.propAt('table', 0.8),
      'dorothy:wheelhouse': this.propAt('dorothy:pot', 0.3),
    };
  }

  protected setup(): void {
    const again = this.sitting === 2;
    const O = (id: string) => sittingObjective('m1', id, this.sitting);
    this.id = 'm1';
    this.alarmedBeat = 'm1.alarmed';
    this.title = M1_STORY.title;
    this.parTime = 300;
    const W = this.world;
    const wl = W.waterLevel;

    // The nest, on a flat roof above the South Embankment, looking north to the station.
    const nest = v3(M1.nest.e, M1.nest.n, this.top(M1.nest));
    this.spawnGull(v3(nest.e, nest.n, nest.h + 0.35), Math.atan2(M1.stationRoof.e - nest.e, M1.stationRoof.n - nest.n));
    this.addProp({ id: 'nest', kind: 'nest', pos: nest, yaw: 0 });
    // The first sight (the Ready gate), held into the first second: low behind the gull on its nest at the roof's
    // corner, the gull large and right of the middle, and beyond the roof's edge the Embankment, the station roof (the
    // first order) and the river, under the Ready slip (review 3, T-1; tools/frontdoor2/gate.ts). The Boat Float is
    // behind the Embankment's houses from any low view near the nest.
    this.gateView = { toward: { e: -280, n: 372 }, dist: 2.5, up: 0.8, pitchDeg: 7, side: 1.1, hold: true };

    // Perches.
    this.addPerch('nest', nest, P('nest').name, P('nest').hint);
    this.stationPerch = this.addPerch('station', v3(M1.stationRoof.e, M1.stationRoof.n, this.top(M1.stationRoof)), P('station').name, P('station').hint);
    this.addPerch('church', v3(M1.churchRoof.e, M1.churchRoof.n, this.top(M1.churchRoof)), P('church').name, P('church').hint);
    this.gutterPerch = this.addPerch('gutter', v3(M1.customGutter.e, M1.customGutter.n, this.top(M1.customGutter)), P('gutter').name, P('gutter').hint);
    this.addPerch('chimney', this.world.highestNear(M1.customChimney.e, M1.customChimney.n, 1), P('chimney').name, P('chimney').hint);
    this.fortPerch = this.addPerch('fort', this.world.highestNear(M1.fortParapet.e, M1.fortParapet.n, 0.7), P('fort').name, P('fort').hint);

    // The quay lamp: a cast-iron post with a lantern, on the quay's edge.
    const lampBase = this.g(M1.coveLamp);
    this.addProp({ id: 'lamp', kind: 'lamp', pos: v3(M1.coveLamp.e, M1.coveLamp.n, lampBase), yaw: 0, solids: [{ solid: this.cyl(M1.coveLamp.e, M1.coveLamp.n, 0.12, lampBase, lampBase + 3.9), dh0: 0, dh1: 3.9 }] });
    this.lampPerch = this.addPerch('lamp', v3(M1.coveLamp.e, M1.coveLamp.n, lampBase + 4.25), P('lamp').name, P('lamp').hint);

    // The Brixham Lass, a Brixham trawler moored off the cove: her mast is a perch nobody looks at.
    const bx = M1.brixham;
    this.addProp({
      id: 'brixham',
      kind: 'trawler',
      pos: v3(bx.e, bx.n, wl),
      yaw: bx.yaw,
      float: 0,
      data: { name: 'BRIXHAM LASS', colour: 0x2f4a6b },
      solids: [
        { solid: this.box(bx.e, bx.n, -bx.yaw, 1.6, 4.6, wl - 0.8, wl + 1.0), dh0: -0.8, dh1: 1.0 },
        { solid: this.cyl(bx.e + Math.sin(bx.yaw) * 1.2, bx.n + Math.cos(bx.yaw) * 1.2, 0.1, wl + 1.0, wl + 7.4), dh0: 1.0, dh1: 7.4 },
      ],
    });
    this.addPerch('brixham:mast', v3(bx.e + Math.sin(bx.yaw) * 1.2, bx.n + Math.cos(bx.yaw) * 1.2, wl + 7.5), P('brixham:mast').name, P('brixham:mast').hint);

    // The Dorothy May in the Boat Float, the lobster pot on her afterdeck.
    const dm = M1.dorothy;
    const deck = 0.95;
    this.addProp({
      id: 'dorothy',
      kind: 'crabber',
      pos: v3(dm.e, dm.n, wl),
      yaw: dm.yaw,
      float: 0,
      data: { name: 'DOROTHY MAY', colour: 0x7a2424 },
      solids: [
        { solid: this.box(dm.e, dm.n, -dm.yaw, 1.7, 5, wl - 0.8, wl + deck), dh0: -0.8, dh1: deck },
        { solid: this.box(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, -dm.yaw, 0.9, 1.0, wl + deck, wl + deck + 1.9), dh0: deck, dh1: deck + 1.9 },
      ],
    });
    // Her pot, on the afterdeck just aft of the wheelhouse door: where the friend's arm reaches it (FRIEND).
    const potAt = this.onDorothy(FRIEND.pot);
    this.addProp({ id: 'dorothy:pot', kind: 'lobster_pot', pos: potAt, yaw: dm.yaw, float: deck });
    // The friend: his door and his arm, drawn in the boat's frame (missionView.ts), and the mackerel, not yet given.
    this.friend = this.addProp({ id: 'dorothy:friend', kind: 'friend', pos: v3(dm.e, dm.n, wl), yaw: dm.yaw, float: 0, data: { door: 0, reach: 0, holds: '' } });
    this.mackerel = this.addItem('mackerel', this.onDorothy(FRIEND.laid), dm.yaw + 0.3, 'the lobster pot');
    this.mackerel.take();
    this.addPerch('dorothy:wheelhouse', v3(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, wl + deck + 1.9), P('dorothy:wheelhouse').name, P('dorothy:wheelhouse').hint);

    // Drop points.
    this.stash = this.addDrop('stash', v3(nest.e, nest.n, nest.h + 0.05), 'the nest stash', ['food'], 'nest', 1.8);
    this.pot = this.addDrop('dorothy:pot', v3(potAt.e, potAt.n, potAt.h + 0.3), 'the lobster pot on the Dorothy May', again ? ['dispatch', 'carbon'] : ['dispatch'], 'lobster_pot', 2.6);

    // Lunch: the clerk's chips on the Embankment bench; a pasty cooling on the bakery's windowsill in the cove.
    const bench = M1.bench;
    const bh = this.g(bench);
    this.addProp({ id: 'bench', kind: 'bench', pos: v3(bench.e, bench.n, bh), yaw: EAST, solids: [{ solid: this.box(bench.e, bench.n, 0, 0.3, 0.9, bh, bh + 0.48), dh0: 0, dh1: 0.48 }] });
    this.clerk = { id: 'clerk', style: 'civilian', pos: v3(bench.e - 0.05, bench.n + 0.35, bh), yaw: EAST, anim: 'sit', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    // (sitting) He lunches indoors in the second sitting, and his chips with him; the draws are made all the same.
    if (!again) {
      this.npcs.push(this.clerk);
      this.addProp({ id: 'chip-paper', kind: 'newspaper', pos: v3(bench.e, bench.n - 0.45, bh + 0.49), yaw: 0.2 });
    }
    for (let i = 0; i < 4; i++) {
      const turned = this.rng.next() * 2 * PI;
      if (!again) this.chips.push(this.addItem('chip', v3(bench.e - 0.05 + (i % 2) * 0.12, bench.n - 0.5 + Math.floor(i / 2) * 0.14, bh + 0.51), turned, 'the clerk’s chips'));
    }
    const sill = M1.sill;
    const sh = this.g(sill) + 1.02;
    this.addProp({ id: 'sill', kind: 'sill', pos: v3(sill.e, sill.n, sh), yaw: EAST, solids: [{ solid: this.box(sill.e, sill.n, 0, 0.25, 0.55, sh - 0.08, sh), dh0: -0.08, dh1: 0 }] });
    this.pasty = this.addItem('pasty', v3(sill.e, sill.n, sh), 0.4, 'the bakery windowsill');
    this.addItem('crust', v3(-289.5, 250, this.g({ e: -289.5, n: 250 }) + 0.02), 0.2);
    this.addItem('crust', v3(-305.5, 36, this.g({ e: -305.5, n: 36 }) + 0.02), 1.0);
    this.addItem('fishhead', v3(-281.5, 331, this.g({ e: -281.5, n: 331 }) + 0.02), 0.5);

    // The courier's table outside the Custom House, the dispatch on it.
    const tb = M1.table;
    const th = this.g(tb);
    this.addProp({ id: 'table', kind: 'table', pos: v3(tb.e, tb.n, th), yaw: 0, solids: [{ solid: this.box(tb.e, tb.n, 0, 0.45, 0.65, th, th + 0.78), dh0: 0, dh1: 0.78 }] });
    this.addProp({ id: 'chair', kind: 'chair', pos: v3(tb.e - 0.75, tb.n, th), yaw: EAST });
    this.dispatch = this.addItem('dispatch', v3(tb.e, tb.n + 0.1, th + 0.79), 0.1, 'the courier’s table');
    this.restricted.push({ e: tb.e, n: tb.n, h: th, radius: 6, height: 4.5 });

    // The pump at the north end of the cove, and the field kitchen up the lane.
    const pump = M1.pump;
    const ph = this.g(pump);
    this.addProp({ id: 'pump', kind: 'pump', pos: v3(pump.e, pump.n, ph), yaw: EAST, solids: [{ solid: this.cyl(pump.e, pump.n, 0.18, ph, ph + 1.45), dh0: 0, dh1: 1.45 }] });
    const k = M1.kitchen;
    const kh = this.g(k);
    this.addProp({ id: 'kitchen', kind: 'field_kitchen', pos: v3(k.e, k.n, kh), yaw: EAST, solids: [{ solid: this.box(k.e, k.n, 0, 0.8, 1.1, kh, kh + 1.5), dh0: 0, dh1: 1.5 }] });
    // (garrison: on the lane where he stands, which rises to the kitchen; at the kitchen's own height his boots were in it.)
    this.cook = { id: 'cook', style: 'cook', pos: v3(k.e - 1.4, k.n + 0.2, this.g({ e: k.e - 1.4, n: k.n + 0.2 })), yaw: EAST, anim: 'stir', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.cook);
    // The sugar, on the kitchen's top (SUGAR).
    this.sugar = this.addItem('sugar', v3(k.e + SUGAR.at.e, k.n + SUGAR.at.n, kh + SUGAR.at.h), 0.3, 'the field kitchen');
    // handoff: (squad) No. 4 Section in the lane: Pte Lapin whitewashing the kitchen's stones, the Starshina off duty
    // with a mug, watching him do it. Seen and heard only (story/m1.ts pools, beats.ts); nothing in play reads them.
    const lp = { e: -325.0, n: 73.6 };
    const fp = { e: -326.6, n: 72.4 };
    this.npcs.push(
      { id: 'lapin', style: 'soldier', pos: v3(lp.e, lp.n, this.g(lp)), yaw: EAST, anim: 'scrub', headYaw: 0, headPitch: 0, phase: 0, moving: false },
      { id: 'filin', style: 'soldier', pos: v3(fp.e, fp.n, this.g(fp)), yaw: Math.atan2(lp.e - fp.e, lp.n - fp.n), anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false },
    );

    // Private Borovsky.
    const s = new Guard('borovsky', 'Pte. Borovsky', this, this.rng);
    s.area = M1.sentryArea;
    // His round. On a `watch` step his eyes are on the table (walking to it too); on the others his back is to it.
    // The two away steps are the windows: about 12.5 s at the river wall and about 9 s at the bakery corner, each
    // ended by a tell (a stretch and a line) a second and a half before he turns. Between them he is never away for
    // more than fourteen seconds, nor for less than six: long enough to commit to, short enough to get wrong.
    // handoff: (flight2) The river wall's wait 6.5 s (was 5): a gull with a herring gull's take-off needs a second and a
    // half more to be up and away from the table than the old one, which left the ground at 7.5 m/s.
    const teaSpot = { e: M1.post.e - 0.3, n: M1.post.n - 1.3 };
    const toTable = (from: { e: number; n: number }) => Math.atan2(tb.e - from.e, tb.n - from.n);
    s.routine = [
      { ...M1.post, yaw: WEST, wait: 4, anim: 'idle', say: B('post'), label: 'post', watch: true },
      { ...teaSpot, yaw: toTable(teaSpot), wait: 4, anim: 'sip', say: B('tea'), label: 'tea', watch: true },
      { ...M1.river, yaw: EAST, wait: 6.5, anim: 'idle', say: B('river'), label: 'river wall', hears: RIVER_HEARS, tell: { before: 1.6, say: B('tellRiver'), anim: 'stretch' } },
      { ...M1.river, yaw: toTable(M1.river), wait: 2.5, anim: 'idle', label: 'looks back', watch: true },
      { ...M1.post, yaw: WEST, wait: 2, anim: 'idle', label: 'post', watch: true },
      { ...M1.corner, yaw: SOUTH + 0.25, wait: 3, anim: 'idle', say: B('corner'), label: 'fort side', tell: { before: 1.5, say: B('tellCorner'), anim: 'stretch' } },
      { ...M1.corner, yaw: toTable(M1.corner), wait: 2.5, anim: 'idle', label: 'looks back', watch: true },
    ];
    s.routineText = s.routineLabels().join(' · ');
    s.postStep = 0;
    s.distractions = {
      uniform: [
        { anim: 'outrage', wait: 2.2, say: B('tunic') },
        { e: M1.pump.e + 0.9, n: M1.pump.n - 0.3, speed: 1.5, yaw: WEST, anim: 'scrub', wait: 11, busy: true, say: B('scrub') },
        { anim: 'idle', wait: 1.6, say: B('stillThere') },
      ],
      tea: [
        { anim: 'outrage', wait: 2, say: B('teaHit') },
        { ...M1.laneFoot, speed: 1.45 },
        { e: M1.kitchen.e + 1.2, n: M1.kitchen.n - 0.6, speed: 1.2, yaw: WEST, anim: 'idle', wait: 7.5, busy: true, say: B('kitchen') },
        { anim: 'sip', yaw: WEST, wait: 3, busy: true, say: B('better') },
      ],
      // His tea without its sugar (tickSugar): up the lane to say so, and the cook's answer.
      sugar: [
        { anim: 'outrage', wait: 1.8, say: B('sugarGone') },
        { ...M1.laneFoot, speed: 1.45 },
        { e: M1.kitchen.e + 1.2, n: M1.kitchen.n - 0.6, speed: 1.2, yaw: WEST, anim: 'point', wait: 3.2, busy: true, say: B('sugarKitchen'), then: () => this.cookSays('afterwards', 0) },
        { anim: 'outrage', yaw: WEST, wait: 4.5, busy: true },
        { anim: 'sip', yaw: WEST, wait: 2.5, busy: true, say: B('sugarless') },
      ],
    };
    // (sitting) A drop on the saucer: he looks up at where it came from, and stays where he is.
    if (again) s.distractions['lid'] = [{ anim: 'look_up', wait: 2.6, say: secondBark('m1', 'borovsky', 'lid') }];
    s.lines = { ...s.lines, ...guardLines(pool('m1', 'borovsky')) };
    this.sentry = this.addGuard(s);
    s.guardedItem = this.dispatch;
    // Everyone else on the cove, the courier's clock and what the alert ladder does: m1watch.ts.
    this.watch = new M1Watch(this, M1);
    this.director = this.watch;

    // His tea, on the barrel by his post: a small but tempting target.
    const br = M1.barrel;
    const bh2 = this.g(br);
    this.addProp({ id: 'barrel', kind: 'barrel', pos: v3(br.e, br.n, bh2), yaw: 0, solids: [{ solid: this.cyl(br.e, br.n, 0.32, bh2, bh2 + 0.9), dh0: 0, dh1: 0.9 }] });
    this.mug = this.addProp({ id: 'mug', kind: 'mug', pos: v3(br.e, br.n, bh2 + 0.9), yaw: 0, data: { spilled: false, saucer: again } });
    this.mugTarget = this.addTarget({ kind: again ? 'thing' : 'tea', radius: 0.6, pos: () => this.mug.pos, guard: s, active: () => this.mug.visible !== false && !this.teaSpilled, ...(again ? { owner: { id: 'saucer' } } : {}) });

    if (!again) this.trouble = new M1Trouble(this, M1);

    // Objectives. (sitting) The second sitting has no lessons, and every order is open from the first second.
    const first = again ? 'active' : 'hidden';
    if (!again) {
      this.addObjective('takeoff', O('takeoff'));
      this.addObjective('perch', O('perch'), this.stationPerch.pos, false, 'hidden');
    }
    this.addObjective('scout', O('scout'), undefined, true, first);
    this.addObjective('lunch', O('lunch'), undefined, false, first);
    // (sitting) The carbon before the dispatch: it is the one that can be had without a clatter.
    if (again) this.setupSecond(O('carbon'));
    this.addObjective('dispatch', O('dispatch'), again ? () => this.dispatchMark() : () => this.dispatch.pos, false, first);
    this.addObjective('deliver', O('deliver'), this.pot.pos, false, 'hidden');
    this.addObjective('mackerel', O('mackerel'), () => this.mackerel.pos, true, 'hidden');
  }

  /** (sitting) The second sitting's own things: the courier's carbon on a barrel beside him, and no lessons. */
  private setupSecond(order: string): void {
    const at = M1_SECOND.carbon;
    const h = this.g(at);
    this.addProp({ id: 'carbon-barrel', kind: 'barrel', pos: v3(at.e, at.n, h), yaw: 0.8, solids: [{ solid: this.cyl(at.e, at.n, 0.32, h, h + 0.9), dh0: 0, dh1: 0.9 }] });
    const carbon = this.addItem('carbon', v3(at.e, at.n, h + 0.91), 0.5, 'the courier’s barrel');
    carbon.watched = true;
    this.carbon = carbon;
    this.dispatch.covered = true;
    this.addObjective('carbon', order, () => carbon.pos);
    this.lessons = [];
    this.noKite = true;
    this.lessonsSkipped = true;
    this.lessonsOver = true;
  }

  /** (sitting) The papers this sitting wants in the pot. */
  private papers(): Item[] {
    return this.carbon ? [this.dispatch, this.carbon] : [this.dispatch];
  }

  /** A point in the Dorothy May's frame (x to starboard, y up from the waterline, z aft), in the world, as she floats now. */
  onDorothy(p: { x: number; y: number; z: number }): V3 {
    const dm = M1.dorothy;
    const c = Math.cos(dm.yaw);
    const s = Math.sin(dm.yaw);
    return v3(dm.e + p.x * c - p.z * s, dm.n - p.x * s - p.z * c, this.world.waterLevel + p.y);
  }

  protected override onStart(): void {
    this.music('mission');
    this.sayLine('m1.start');
    if (this.sitting === 2) {
      this.sayLine('m1.start', 1);
      this.watch.startClock();
    }
  }

  protected override tick(dt: number): void {
    this.hintTimer += dt;
    const g = this.gull;
    if (this.objectiveState('takeoff') === 'active' && g.isAirborne() && g.timeInMode > 0.3) {
      this.completeObjective('takeoff');
      this.setObjective('perch', 'active');
      this.stationPerch.highlight = true;
      this.sayLine('m1.takeoff');
    }
    // (O-125) Down anywhere on the station's roof: landed. The owner came down on the roof away from the marker,
    // walked to it, and nothing knew: only a glide onto the marked spot itself had ended the lesson.
    if (this.objectiveState('perch') === 'active' && this.onStationRoof()) this.endLessons(false);
    if (this.objectiveState('perch') === 'active' && this.hintTimer > 40) this.sayLineOnce('perch_hint', 'm1.perch_hint');
    // A gull that makes its own way to the cove has finished its lessons too: the orders, the HUD and the clock follow.
    if (!this.lessonsOver && this.objectiveState('takeoff') === 'done' && Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) < OWN_WAY_M) this.endLessons(true);
    // The tea mug: in hand while he sips, spilled after a hit, refilled when he is back.
    const s = this.sentry;
    const sipping = s.anim === 'sip' && s.state === GuardState.Routine;
    this.mug.visible = !sipping;
    if (this.teaSpilled && s.state !== GuardState.Distracted) {
      this.teaSpilled = false;
      this.mug.data = { spilled: false };
    }
    // The lunch objective points at the nearest prize, or home with food in the beak.
    if (this.objectiveState('lunch') === 'active') {
      if (this.beak?.isFood) this.setObjectiveTarget('lunch', this.stash.pos);
      else {
        let best: Item | undefined;
        let bd = Infinity;
        for (const it of this.items) {
          if (!it.isFood || !it.isGrabbable() || it.bonus <= 0) continue;
          const d = Math.hypot(it.pos.e - g.pos.e, it.pos.n - g.pos.n, it.pos.h - g.pos.h);
          if (d < bd) {
            bd = d;
            best = it;
          }
        }
        this.setObjectiveTarget('lunch', best ? best.pos : undefined);
      }
    }
    if (this.coveAt === Infinity && this.lessonsOver && this.nearCove()) this.coveAt = this.elapsed;
    if (this.lessonsOver && Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) < COVE_NEAR_M) this.beenIn = true;
    // Scouting is taught where it can work: within sight and range of the sentry.
    if (this.objectiveState('scout') === 'active' && !s.tagged && !this.hasSaid('scout_now')) {
      const d = Math.hypot(s.pos.e - g.pos.e, s.pos.n - g.pos.n, s.pos.h - g.pos.h);
      // (shakedown) And only when he is in the view: "There's your sentry" was said with a house in front of him.
      this.sentrySeen = d < SENTRY_SAID.m && this.looksAt(s.headPosition(), SENTRY_SAID.m, SENTRY_SAID.cone) ? this.sentrySeen + dt : 0;
      if (this.sentrySeen >= SENTRY_SAID.s && this.teachFree() <= this.elapsed) this.sayLineOnce('scout_now', 'm1.scout_now');
    }
    // Narrate the distraction window once per kind.
    if (s.state === GuardState.Distracted) {
      const k = s.distractionKind();
      if (k !== this.distractionSaid) {
        this.distractionSaid = k;
        if (k === 'tea') this.sayLine('m1.tea');
        else if (k === 'uniform') this.sayLine('m1.tunic');
      }
    } else this.distractionSaid = '';
    // The beak-slot dilemma.
    if (this.beak?.isMission && this.objectiveState('lunch') === 'active') {
      const food = this.nearestItem(6);
      if (food?.isFood) this.sayLineOnce('dilemma', 'm1.dilemma');
    }
    // The clerk eats; the cook stirs.
    this.clerk.phase += dt;
    if (this.clerk.anim === 'flail' && (this.clerk.speech?.t ?? 0) <= 0.4) this.clerk.anim = 'sit';
    this.cook.phase += dt;
    if (this.cook.anim === 'flail' && (this.cook.speech?.t ?? 0) <= 0.4) this.cook.anim = 'stir';
    for (const n of this.npcs) if (n.id === 'lapin' || n.id === 'filin') n.phase += dt; // handoff: (squad)
    this.trouble?.tick(dt);
    this.tickFriend();
    this.tickSugar();
    if (this.sitting === 2) this.tickSecond();
    if (this.delivered && this.lunchDone && !this.completed && this.friendHasBeen()) {
      this.sayLine('m1.complete');
      this.completeMission(2.5);
    }
  }

  /**
   * The friend in the wheelhouse (beat m1.mackerel). Once the dispatch is in the pot he waits, up to a few seconds,
   * for the operative to look his way (a gull far off cannot see him at all, and is not waited for); then his door
   * opens, his hand takes the dispatch, and comes back with a mackerel, which it lays on the pot.
   */
  private tickFriend(): void {
    if (!this.delivered) return;
    const now = this.elapsed;
    this.deliveredAt ??= now;
    const door = this.onDorothy(FRIEND.doorway);
    if (this.friendFrom === undefined) {
      const g = this.gull;
      const d = Math.hypot(door.e - g.pos.e, door.n - g.pos.n, door.h - g.pos.h);
      const look = g.lookDir();
      const eye = g.eye();
      const to = Math.max(Math.hypot(door.e - eye.e, door.n - eye.n), 0.01);
      const facing = ((door.e - eye.e) * look.e + (door.n - eye.n) * look.n) / (to * Math.max(Math.hypot(look.e, look.n), 0.01));
      const looking = d < 25 && facing > Math.cos((60 * Math.PI) / 180);
      if (looking || d > 30 || now - this.deliveredAt >= FRIEND.waitForEyes) {
        this.friendFrom = now;
        this.sfx('bonk', door, -10, 0.7);
      } else return;
    }
    const t = now - this.friendFrom;
    const pose = friendPose(t);
    this.friend.data = { ...pose };
    const hand = this.onDorothy({
      x: FRIEND.doorway.x + (FRIEND.overPot.x - FRIEND.doorway.x) * pose.reach,
      y: FRIEND.doorway.y + (FRIEND.overPot.y - FRIEND.doorway.y) * pose.reach,
      z: FRIEND.doorway.z + (FRIEND.overPot.z - FRIEND.doorway.z) * pose.reach,
    });
    const d = this.dispatch;
    if (pose.holds === 'dispatch' && d.state === ItemState.Delivered) {
      d.pos = v3(hand.e, hand.n, hand.h - 0.04);
    }
    if (t >= FRIEND.back[1] && d.state === ItemState.Delivered) d.take();
    // (sitting) Two papers, one hand: the carbon goes under his arm with the dispatch.
    if (t >= FRIEND.took && this.carbon?.state === ItemState.Delivered) this.carbon.take();
    const fish = this.mackerel;
    if (pose.holds === 'mackerel') fish.pos = v3(hand.e, hand.n, hand.h - 0.05);
    if (t >= FRIEND.laidAt && this.mackerelAt === undefined) {
      this.mackerelAt = now;
      fish.placeHome();
      this.sfx('grab', fish.pos, -8, 0.6);
      this.setObjective('mackerel', 'active');
      this.sayLine('m1.mackerel');
      if (!this.lunchDone) this.sayLine('m1.delivered_no_lunch');
    }
    if (t >= FRIEND.shut[1]) this.friend.data = { door: 0, reach: 0, holds: '' };
  }

  /**
   * The friend has been: his hand seen and the mackerel on the pot, and the operative has taken it, or flown off, or
   * left it there a while. Until then the operation is not over, even with the dispatch in and lunch done.
   */
  friendHasBeen(): boolean {
    if (this.mackerelAt === undefined || this.friendFrom === undefined) return false;
    if (this.elapsed - this.friendFrom < FRIEND.shut[1]) return false;
    if (this.mackerel.state !== ItemState.Placed) return true;
    const g = this.gull.pos;
    const p = this.mackerel.pos;
    return Math.hypot(p.e - g.e, p.n - g.n) > 20 || this.elapsed - this.mackerelAt >= FRIEND.holdForFish;
  }

  /** (O-125) On its feet on the station's roof: the flat, its slopes, the canopy or the covered approach (STATION_ROOF). */
  onStationRoof(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Ground || g.riding || g.timeInMode < STATION_ROOF.settled) return false;
    const de = g.pos.e - M1.stationRoof.e;
    const dn = g.pos.n - M1.stationRoof.n;
    return Math.abs(de) <= STATION_ROOF.e && dn >= -STATION_ROOF.s && dn <= STATION_ROOF.n && g.pos.h >= this.stationPerch.pos.h - STATION_ROOF.below;
  }

  protected override onPerchedHook(p: Perch): void {
    if (p === this.stationPerch && this.objectiveState('perch') === 'active') this.endLessons(false);
    else if (p === this.gutterPerch) this.sayLineOnce('gutter', 'm1.gutter');
    else if (p === this.lampPerch) this.sayLineOnce('lamp', 'm1.lamp');
  }

  /**
   * (U-5, the fourth review) After the sentry is tagged, while the dispatch is still to take (the marker is on it)
   * and nothing nearer is on offer (a snatch, a delivery, food in the beak), the prompt says the plan in a line
   * instead of the perch's description: wait for his back, and go when it is turned (every eye on the table looking
   * elsewhere: his round, his tea, the pump; and the corporal's, once posted).
   */
  /** (ninth, Z-17) From the station's roof to the cove, fed: it was 25 s of flying with nothing on the screen. */
  override wayPrompt(): string {
    if (this.sitting === 2) return this.secondWay();
    if (!this.running || this.beak) return '';
    if (this.objectiveState('lunch') !== 'done' || this.objectiveState('scout') !== 'active' || this.objectiveState('dispatch') !== 'active') return '';
    const g = this.gull;
    if (g.mode === Mode.Tumble || g.mode === Mode.Water || Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) < (this.beenIn ? COVE_LEFT_M : COVE_NEAR_M)) return '';
    return M1_STORY.toasts![this.gull.isAirborne() ? 'toCoveAir' : 'toCove']!;
  }

  /**
   * (shakedown) What is in reach; but lunch done, the next chip on the bench is not offered again until the gull has
   * left: "Snatch chip" stood there for as long as it did, and hid the way to the next order. (The press still works.)
   */
  private offered(): string {
    const at = this.fedAt;
    if (at && (this.nearCove() || dist2d(at, this.gull.pos) > FED_LEAVES_M)) this.fedAt = undefined;
    if (this.fedAt && !this.beak && this.nearestItem(FED_REACH_M)?.isFood && this.wayPrompt()) return '';
    return super.prompt();
  }

  /** (shakedown) On the way to the cove, or at it. */
  private nearCove(): boolean {
    return Math.hypot(this.gull.pos.e - M1.table.e, this.gull.pos.n - M1.table.n) < OWN_WAY_M;
  }

  /** (shakedown) The second sitting has its own words for a paper that lies about (secondPlan: `stray`). */
  protected override lostWords(): string {
    return this.sitting === 2 ? '' : super.lostWords();
  }

  /** (shakedown) Nor is the first look at the sentry shared with an aircraft: the warning began as a stranger came in to him. */
  override quietSky(): boolean {
    // (secondlook) Nor is the way home with the dispatch: a first sight of anything can wait for the pot, and for the friend's hand there.
    const home = this.delivered && this.elapsed - (this.deliveredAt ?? this.elapsed) > POT_QUIET_S;
    if (this.sitting === 1 && !home && this.objectiveState('dispatch') === 'done') return true;
    return this.sitting === 1 && this.objectiveState('scout') === 'active' && this.elapsed - this.coveAt < FIRST_LOOK_S && this.elapsed >= this.coveAt;
  }

  override prompt(): string {
    const base = this.offered();
    if (this.sitting === 2) return this.secondPlan(base);
    if (!this.running || this.objectiveState('scout') !== 'done' || this.objectiveState('dispatch') !== 'active' || this.beak) return base;
    const p = this.gull.isPerched() ? this.gull.perch : undefined;
    if (base && !(p?.hint && base === `${p.name} — ${p.hint}`)) return base;
    const t = M1_STORY.toasts!;
    if (this.backTurned()) {
      const now = this.goNow();
      return now === 'go' ? t[this.gull.isAirborne() ? 'planGoAir' : 'planGo']! : now === 'late' ? t.planLate! : t.planSoon!;
    }
    // (the lead) Not "go", and no eye on the table: then the eye is on the gull itself, and the prompt says so.
    return t[this.tableWatched() ? 'planWait' : 'planSeen']!;
  }

  /**
   * (sitting) The plan of the second sitting, near the table with the dispatch on it. Two backs to turn, and a mug
   * that clatters: "nobody is in earshot" when both are gone beyond it, and otherwise the honest other thing, that it
   * can be taken now and will be heard.
   */
  private secondPlan(base: string): string {
    const t = secondOf('m1')!.toasts!;
    if (this.fleeing() && !/Snatch|Eat|Eating/.test(base)) {
      const sure = [this.sentry, this.watch.corporal].some((x) => x.state === GuardState.Alert);
      if (this.gull.isPerched() && !sure) return t.planSearch!;
      return t[`plan${sure ? 'Flee' : 'Lost'}${this.gull.isAirborne() ? 'Air' : ''}`]!;
    }
    if (!this.running || this.beak) return base;
    const p = this.gull.isPerched() ? this.gull.perch : undefined;
    if (base && !(p?.hint && base === `${p.name} — ${p.hint}`)) return base;
    const loose = this.looseStray();
    if (loose) {
      const key = this.strayEyed(loose) ? 'strayEyed' : 'stray';
      const where = key === 'strayEyed' && p ? 'Wait' : this.gull.isAirborne() ? 'Air' : '';
      return fill(t[`${key}${where}`]!, { thing: loose === this.dispatch ? 'dispatch' : 'carbon' });
    }
    if (!this.tableWanted()) return base;
    const g = this.gull.pos;
    const far = Math.hypot(g.e - M1.table.e, g.n - M1.table.n);
    if (far > M1_SECOND.planM) return base;
    // On the way to something else (the pasty, the carbon), the marker has the floor.
    if (this.gull.isAirborne() && this.objectiveState('dispatch') === 'active' && this.currentOrder()?.id !== 'dispatch' && !this.nobodyNear()) return base;
    const air = this.gull.isAirborne();
    if (!this.backTurned()) return p ? t[this.tableWatched() ? this.waitKey() : 'planSeen']! : t[air ? 'planUpAir' : 'planUp']!;
    if (this.nobodyNear()) return t[air ? 'planGoAir' : 'planGo']!;
    const now = this.goNow();
    return now === 'go' ? t[air ? 'planLoudAir' : 'planLoud']! : now === 'late' ? t.planLate! : t.planSoon!;
  }

  /**
   * (the lead, C-19) "Give them a noise" was the whole of the plan, and a stranger lost the file under it. The wait
   * names the noise that is still to be had: Mrs Pascoe's over her pasty, then the courier's over his carbon (each
   * fetches the soldiers once: M1Watch.fetch); with neither left it is the wait alone.
   */
  private waitKey(): 'planWait' | 'planWaitPasty' | 'planWaitCarbon' {
    if (!this.watch.hasFetched('baker') && this.pasty.state === ItemState.Placed) return 'planWaitPasty';
    if (!this.watch.hasFetched('courier') && this.carbon?.state === ItemState.Placed) return 'planWaitCarbon';
    return 'planWait';
  }

  /**
   * (play10, B-23) The dispatch is on its table and still to be taken from it: not yet had, or had, lost from the beak
   * and tidied back by a soldier. (Back on the table it had no plan: only the marker.)
   */
  private tableWanted(): boolean {
    const d = this.dispatch;
    return d.state === ItemState.Placed && (this.objectiveState('dispatch') === 'active' || this.strayItem() === d);
  }

  /**
   * (play10) A paper put down on a roof while the other went home is the plan; with nothing else left to fetch it is
   * what the marker is for (it stood on the pot, with nothing in the beak to put in it).
   */
  override strayItem(): Item | undefined {
    const lost = super.strayItem();
    if (lost || this.sitting !== 2 || this.beak || this.delivered || this.objectiveState('dispatch') !== 'done' || this.objectiveState('carbon') !== 'done') return lost;
    return this.papers().find((x) => x.state === ItemState.Loose && x.isGrabbable());
  }

  /** (play10, B-23) A paper knocked out of the beak, or set down, that lies somewhere: once there is no other order on hand. */
  private looseStray(): Item | undefined {
    const it = this.strayItem();
    return it && it.state !== ItemState.Placed && this.objectiveState('dispatch') !== 'active' ? it : undefined;
  }

  /** (play10) Close by, a soldier on his round has the paper lying there in his eye now, or the gull: not the moment for it. */
  private strayEyed(it: Item): boolean {
    return dist2d(it.pos, this.gull.pos) < M1_SECOND.planM && [this.sentry, this.watch.corporal].some((x) => !x.offDuty && !x.isBusy() && (x.noticing || x.watches(v3(it.pos.e, it.pos.n, it.pos.h + 0.1))));
  }

  /** (play10) The second sitting's long ways with an empty beak: back to the cove for what is left there. */
  private secondWay(): string {
    if (!this.running || this.beak || this.completed) return '';
    const g = this.gull;
    if (g.mode === Mode.Tumble || g.mode === Mode.Water || Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) < COVE_NEAR_M) return '';
    const id = this.delivered ? (this.lunchDone ? '' : 'lunch') : this.papers().some((x) => x.state === ItemState.Delivered) ? this.currentOrder()?.id : '';
    const key = id === 'lunch' ? 'wayLunch' : id === 'dispatch' ? 'wayDispatch' : id === 'carbon' ? 'wayCarbon' : '';
    return key ? secondOf('m1')!.toasts![g.isAirborne() ? `${key}Air` : key]! : '';
  }

  /** (sitting) A soldier is after the gull, or searching for it, close by, and there is nothing in its beak to run home with. */
  private fleeing(): boolean {
    if (this.sitting !== 2 || !this.running || this.completed || this.beak) return false;
    const g = this.gull.pos;
    return this.searching() && Math.hypot(M1.table.e - g.e, M1.table.n - g.n) < M1_SECOND.fleeM;
  }

  /** (sitting) One of them is after the gull, or looking for it: nobody is on his round. */
  private searching(): boolean {
    return [this.sentry, this.watch.corporal].some((x) => x.state === GuardState.Alert || x.state === GuardState.Search);
  }

  override onGuardAlert(g: Guard): void {
    super.onGuardAlert(g);
    if (g === this.watch.baker) {
      this.watch.fetch('baker'); // (sitting) in the second sitting only
      // (O-129) She has seen it go.
      const it = this.beak;
      if (it && (it === this.pasty || it === this.trouble?.another)) this.trouble?.robbed('gull');
    } else if (g === this.sentry) this.trouble?.log.note(this.elapsed, 'seen', 'borovsky');
  }

  /** (sitting) Seen close by, the marker is the fort's wall, out of his way, whatever is still to be taken. */
  override currentTarget(): V3 | undefined {
    if (this.sitting !== 2) return super.currentTarget();
    if (this.fleeing() && !this.gull.isPerched()) return this.fortPerch.pos;
    // The table left alone is the order of the moment, whatever is above it in the bill.
    if (!this.beak && this.tableWanted() && this.nobodyNear()) return this.dispatch.pos;
    // (play10, B-23) Tidied back onto the table: as it was the first time. Lying in a soldier's eye: the fort's wall meanwhile.
    if (this.strayItem() === this.dispatch && this.tableWanted()) return this.dispatchMark();
    const loose = this.gull.isPerched() ? undefined : this.looseStray();
    if (loose && this.strayEyed(loose)) return this.fortPerch.pos;
    return super.currentTarget();
  }

  /**
   * (sitting) Where the dispatch's marker stands: on the dispatch; or, near the table with an eye on it or on the gull,
   * and the gull not up on a perch, on the gutter above it, which is where to wait.
   */
  private dispatchMark(): V3 {
    const d = this.dispatch;
    const g = this.gull;
    const far = Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n);
    if (d.state !== ItemState.Placed || g.isPerched() || far > M1_SECOND.planM || this.backTurned()) return d.pos;
    return this.gutterPerch.pos;
  }

  /** (sitting) No soldier who could hear the mug come off the dispatch is within earshot of it (or he is busy). */
  nobodyNear(): boolean {
    return this.backTurned() && [this.sentry, this.watch.corporal].every((g) => g.offDuty || g.isBusy() || Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) > M1_SECOND.clatter);
  }

  /** Whether an eye is on the dispatch's table now: the sentry's or, once posted, the corporal's (on duty and not busy). */
  tableWatched(): boolean {
    const on = (g: Guard | undefined) => !!g && !g.offDuty && !g.isBusy() && g.watchingNow;
    return on(this.sentry) || on(this.watch?.corporal);
  }

  /** (finish) "He means to weigh the dispatch down with his mug": only while there is a dispatch on the table to weigh. */
  protected override alarmedLineApplies(i: number): boolean {
    return i !== 1 || (this.dispatch.state === ItemState.Placed && !this.dispatch.covered);
  }

  /**
   * (V-2) The dispatch on its table: {land} looking at its marker brings the gull down on the table beside it, within
   * a beak's reach, rather than on the gutter or the lamp it was also looking past.
   */
  override snatchPlace(from: V3): SnatchPlace | undefined {
    const d = this.dispatch;
    const wanted = this.objectiveState('dispatch') === 'active' || this.strayItem() === d;
    // (sitting) With the marker on the gutter, {land} goes to the gutter.
    if (this.sitting === 2 && (this.fleeing() || this.dispatchMark() !== d.pos)) return undefined;
    if (this.beak || !wanted || d.state !== ItemState.Placed || Math.hypot(d.pos.e - M1.table.e, d.pos.n - M1.table.n) > 1) return super.snatchPlace(from);
    const tb = M1.table;
    const at = { e: tb.e, n: tb.n - 0.3 };
    const top = this.world.supportUnder(v3(at.e, at.n, d.pos.h + 0.6), GULL_RADIUS).h;
    if (!Number.isFinite(top) || Math.abs(top - (d.pos.h - 0.01)) > 0.3) return { mark: d.pos, place: undefined };
    return { mark: d.pos, place: { id: 'drop:table', name: 'The courier’s table', hint: '', pos: v3(at.e, at.n, top) }, reach: this.sitting === 1 && this.objectiveState('scout') === 'done' && this.backTurned() && this.goNow() !== 'near' ? TABLE_REACH : undefined };
  }

  /**
   * Whether every eye on the dispatch's table is elsewhere now: the sentry's and, once posted, the corporal's, and
   * neither has the gull itself in his eye.
   */
  backTurned(): boolean {
    // (finish, V-2) Nor on the gull: a man who has it in his eye (it stared at him) sees it go to the table.
    const away = (g: Guard | undefined) => !g || g.offDuty || g.isBusy() || (!g.watchingNow && !g.noticing);
    return away(this.sentry) && away(this.watch?.corporal);
  }

  /**
   * (W-18) Whether "go" is honest now. A back turned is not a man gone: the sentry turns from the table and walks
   * past it, four metres off, and a gull that lands on it and takes off again is heard (FLAP_HEARING) and then seen.
   * The plan said "go" the moment he turned, and a player who did as told was spotted with the dispatch on every
   * start. Each man who is on his feet and unoccupied must be out of earshot of the table, with `GO.left` seconds of
   * looking away still to come; a man busy with something (his tunic, the pump) hears nothing.
   */
  outOfEarshot(): boolean {
    return this.goNow() === 'go';
  }

  /**
   * 'go', or why not yet: 'near' (a man on his feet and unoccupied within earshot of the table) or 'late' (every man
   * is out of earshot, but one has under `GO.left` seconds of looking away left: too late for this round).
   */
  goNow(): 'go' | 'near' | 'late' {
    let late = false;
    for (const g of [this.sentry, this.watch?.corporal]) {
      if (!g || g.offDuty || g.isBusy()) continue;
      if (Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) <= GO.earshot) return 'near';
      if (g.routineStep >= 0 && g.windowTimeLeft < GO.left) late = true;
    }
    return late ? 'late' : 'go';
  }

  protected override onTagged(g: Guard): void {
    if (g === this.sentry) {
      this.completeObjective('scout');
      this.sayLine('m1.tagged');
    } else if (this.sitting === 2 && g === this.watch.corporal) {
      this.completeObjective('scout');
      this.sayLine('m1.second.tagged_corporal');
    }
  }

  protected override onItemGrabbed(it: Item): void {
    // Helped itself before the station roof: the lessons are over (and the dispatch, if it is that, counts).
    if (!this.lessonsOver) this.endLessons(true);
    if (it.kind === 'chip') {
      this.clerk.anim = 'flail';
      this.clerk.speech = { text: this.rng.pick(pool('m1', 'clerk').alarmed), t: 3 };
      this.sfx('huh', this.clerk.pos, 0, 0.8);
    }
    if (it === this.dispatch && this.objectiveState('dispatch') === 'active') {
      this.trouble?.log.note(this.elapsed, [this.sentry, this.watch.corporal].some((x) => x.noticing && !x.offDuty && !x.isBusy()) ? 'dispatch.seen' : 'dispatch.gone', 'borovsky', this.sentry.distractionKind() === 'water' ? 1 : 2);
      this.completeObjective('dispatch');
      this.setObjective('deliver', 'active');
      // (shakedown) Not once it is out of the beak again: it was said 14 s after the sentry's cap had knocked it away.
      this.sayLine('m1.got_dispatch', 0, undefined, () => this.beak !== this.dispatch);
      // (pushback, D163) On the way home the garrison's tank has its ranging shot: once, wide, and it costs nothing.
      this.garrison.callForRange();
    }
    if (it === this.carbon && this.objectiveState('carbon') === 'active') {
      this.completeObjective('carbon');
      if (this.objectiveState('deliver') === 'hidden') this.setObjective('deliver', 'active');
      this.sayLine('m1.second.got_carbon');
      this.garrison.callForRange();
      this.watch.carbonCry();
    }
    this.trouble?.taken(it);
    if (it === this.pasty) this.sayLineOnce('pasty', 'm1.pasty');
    if (it === this.sugar && !this.sugarSent) {
      this.cook.anim = 'flail';
      this.cookSays('alarmed', 0);
      this.sfx('huh', this.cook.pos, -2, 0.75);
    }
    if (it === this.mackerel && this.objectiveState('mackerel') === 'active') {
      this.completeObjective('mackerel');
      this.sayLine('m1.mackerel', 1);
    }
  }

  // ------------------------------------------------------------------ the sugar (Design C1.3)

  /** The cook says a line of his (story/m1.ts pools: calm, suspicious, alarmed, afterwards). */
  private cookSays(kind: 'calm' | 'suspicious' | 'alarmed' | 'afterwards', n: number): void {
    const lines = pool('m1', 'cook')[kind];
    this.cook.speech = { text: lines[Math.min(n, lines.length - 1)]!, t: 3.2 };
  }

  /** The operative is looking at `p`, from within `range` metres and `cone` degrees of the view, with nothing between. */
  private looksAt(p: V3, range: number, cone: number): boolean {
    const eye = this.gull.eye();
    const look = this.gull.lookDir();
    const d = v3(p.e - eye.e, p.n - eye.n, p.h - eye.h);
    const len = Math.hypot(d.e, d.n, d.h);
    const ll = Math.hypot(look.e, look.n, look.h);
    if (len > range || len < 0.01 || ll < 0.01) return false;
    if ((d.e * look.e + d.n * look.n + d.h * look.h) / (len * ll) < Math.cos((cone * Math.PI) / 180)) return false;
    // (To the top of the bowl's heap, over the kitchen's block.)
    return this.lineOfSight(eye, v3(p.e, p.n, p.h + 0.4));
  }

  private tickSugar(): void {
    const s = this.sentry;
    const home = this.sugar.state === ItemState.Placed;
    // Mother, once, to an operative looking at the bowl before the dispatch has moved.
    if (home && !this.hasSaid('sugar_seen') && this.dispatch.state === ItemState.Placed && this.lessonsOver && this.looksAt(this.sugar.pos, SUGAR.seenRange, SUGAR.seenCone)) {
      this.sayLineOnce('sugar_seen', 'm1.sugar_seen');
    }
    // His next sip, without it: up the lane to say so. Once.
    if (this.sugarSent || home || !this.running || this.completed) return;
    if (s.state !== GuardState.Routine || !s.atStep || s.routine[s.routineStep]?.label !== 'tea') return;
    this.sugarSent = true;
    this.trouble?.log.note(this.elapsed, 'sugar', 'borovsky');
    s.startDistraction('sugar');
    this.sayLine('m1.sugar');
  }

  /** (sitting) When both papers were in the pot (mission seconds). */
  private papersInAt = Infinity;

  /** (sitting) The second sitting's own moments: the rule said as the cove comes up, and a table left alone. */
  private tickSecond(): void {
    const g = this.gull.pos;
    if (Math.hypot(g.e - M1.table.e, g.n - M1.table.n) < OWN_WAY_M) this.sayLineOnce('noise', 'm1.second.noise', 0, undefined, () => this.dispatch.state !== ItemState.Placed);
    if (this.dispatch.state !== ItemState.Placed) return;
    // A noise has fetched them both: said once for each noise, and only while it is true.
    const at = this.watch.cryAt;
    if (at > this.noiseAt && this.elapsed - at < 25 && this.nobodyNear()) {
      this.noiseAt = at;
      this.sayLine('m1.second.clear', this.beak?.isMission ? 1 : 0);
    }
  }

  /** Seen is a Hooligan; a diversion (his tea, his tunic, his sugar), a Saboteur; and so on (scoring.ts). */
  override approach(): Approach {
    const st = this.stats;
    if (st.spotted === 0 && st.watcherHits === 0 && this.sugarSent) return APPROACHES.saboteur;
    return super.approach();
  }

  protected override onFoodSecured(): void {
    if (!this.lunchDone) {
      this.lunchDone = true;
      this.completeObjective('lunch');
      this.fedAt = v3(this.gull.pos.e, this.gull.pos.n, this.gull.pos.h);
      // (shakedown) The cove is given out when it is the next thing to do; at the cove already, it is not said again.
      if (!this.delivered) this.sayLine('m1.lunch_done', this.sitting === 1 && (this.nearCove() || this.objectiveState('dispatch') !== 'active') ? 1 : 0);
    }
  }

  protected override onItemDelivered(it: Item): void {
    if (this.carbon && (it === this.dispatch || it === this.carbon)) {
      // (sitting) Two papers: the order is done with the second.
      const left = this.papers().find((x) => x.state !== ItemState.Delivered);
      if (left) {
        this.sayLine('m1.second.one_in', left === this.carbon ? 0 : 1);
        return;
      }
      this.papersInAt = this.elapsed;
    }
    if (it === this.dispatch || it === this.carbon) {
      this.delivered = true;
      this.completeObjective('deliver');
      this.garrison.dropRange();
      // Mother waits for the friend (tickFriend): his mackerel first, then, if it is still wanted, lunch.
    }
  }

  /** (O-129) A call with food lying by brings the cove's gulls down on it. */
  protected override onLongCall(): void {
    this.trouble?.called();
  }

  protected override onTargetHit(t: PoopTarget): void {
    if (t === this.trouble?.kerbTarget) this.trouble.spoil('gull');
    else if (t.guard === this.sentry) this.trouble?.log.note(this.elapsed, t.kind === 'tea' ? 'tea' : 'tunic', 'borovsky');
    if (t === this.mugTarget && this.sitting === 2) {
      // (sitting) On the saucer: an incident, as the tea was, and it moves nobody.
      this.sayLineOnce('saucer', 'm1.second.lid');
      this.raiseAlert('tea', HEAT.tea);
      if (this.sentry.state === GuardState.Routine) this.sentry.startDistraction('lid');
    } else if (t === this.mugTarget) {
      this.teaSpilled = true;
      this.mug.data = { spilled: true };
    }
  }

  /**
   * The flying lessons: from the nest until the gull is on the station roof, or has shown it does not need them (at
   * the cove, or with something in its bill).
   */
  override inLessons(): boolean {
    return !this.lessonsOver;
  }

  /**
   * The lessons are over: the orders for the cove, and the courier's ten minutes start now, not while the operative
   * learns to fly. `ownWay` is a gull that never landed on the station roof: that order is withdrawn, not ticked.
   */
  private endLessons(ownWay: boolean): void {
    if (this.lessonsOver) return;
    this.lessonsOver = true;
    // Learning to fly is not on the clock: the review's time, and its par, count from here.
    this.timedFrom = this.elapsed;
    this.completeObjective('takeoff');
    if (ownWay) this.setObjective('perch', 'hidden');
    else this.completeObjective('perch');
    this.stationPerch.highlight = false;
    this.watch.startClock();
    this.setObjective('scout', 'active');
    this.setObjective('lunch', 'active');
    this.setObjective('dispatch', 'active');
    // (shakedown) The roof's first line is about lunch, where the marker is; the cove waits for m1.lunch_done.
    this.sayLine(ownWay ? 'm1.own_way' : 'm1.perched');
    this.after(9, () => {
      if (ownWay) this.sayLine('m1.perched', 1);
      // (secondlook) Not to a gull with its lunch in its beak: the pasty was offered while the chip was being eaten.
      this.sayLine('m1.perched', 2, undefined, () => !!this.beak?.isFood || this.gull.eatingTimer > 0 || this.lunchDone);
    });
  }

  /** Tests: skip the flying lesson (objectives as if perched on the station). Once only. */
  skipTutorial(): void {
    this.lessonsSkipped = true;
    this.endLessons(false);
  }

  override primaryDone(): boolean {
    return this.delivered;
  }

  protected override resultLines(): [string, number][] {
    if (this.carbon) {
      const at = (x: Item) => (x.state === ItemState.Delivered || this.delivered ? 250 : 0);
      return [['The dispatch brought to the Dorothy May', at(this.dispatch)], ['The carbon brought to the Dorothy May', at(this.carbon)]];
    }
    return [['The dispatch brought to the Dorothy May', this.delivered ? 500 : 0]];
  }

  protected override remarks(): string[] {
    const r: string[] = [];
    if (this.stats.guardHits > 0) r.push(remark('m1', 'Any hit on Borovsky.'));
    if (this.stats.theftDiscovered) r.push(remark('m1', 'The theft was discovered at the scene.'));
    else r.push(remark('m1', 'The theft was not discovered at the scene.'));
    // (sitting) In a second sitting setting one paper down to fetch the other is the plan, and is not remarked on.
    if (this.stats.itemsSetDown > 0 && this.sitting === 1) r.push(remark('m1', 'The dispatch was set down in the field.'));
    if (this.sitting === 2) {
      const own = (when: string) => secondOf('m1')!.committee.find((c) => c.when === when)!.text;
      if (this.hasSaid('saucer')) r.push(own('A drop on the saucer.'));
      if (this.papersInAt < this.watch.billAt) r.push(own('Both papers in the pot before the courier asked for his bill.'));
    }
    return r;
  }

  override debriefText(): string {
    if (this.sitting === 2) return secondOf('m1')!.debrief.standard;
    return M1_STORY.debrief.standard;
  }
}

