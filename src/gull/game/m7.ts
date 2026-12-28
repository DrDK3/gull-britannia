/**
 * File 7: Elevenses. The Range, Saturday 17 June 1967, 10.50: a postscript to the campaign (docs/story/missions/m7.md).
 *
 * The cruiser Protokol (cruiser.ts) fires a full practice over the town at eleven, in chalk, and her company does not
 * go to stations without tea. One on her samovar, down the galley's ventilator, and there is no tea.
 *
 * The owner asked for a bombing run in the shape of a famous one. Nothing here is taken from that film: this is the
 * oldest shape an attack has, in the game's own things. The rule the player is told:
 *
 *  - within GUNS.range of her every gun bears on a FLYING gull (a gull on its feet or afloat is no target);
 *  - except dead ahead and low (GUNS.arc, GUNS.arcTop): she cannot fire over her own bows;
 *  - and under her side, below her deck (GUNS.under; on the port side out to the far side of the store lighters).
 *
 * Seen for GUNS.lay seconds she fires a burst of chalk where the gull will be, and another every GUNS.reload while it
 * stays in sight, each closer than the last. A burst within GUNS.chalk is a tumble and one rung (HEAT.strike, never the
 * ladder's top: chalk never ends the file); within GUNS.whizz a shove. The file is lost only at eleven.
 *
 * So the way in is over her bows, low, and down her port side between her hull and three store lighters (LIGHTERS): a
 * lane LANE_M wide under two boat booms, to the accommodation ladder (LADDER), where the gull climbs over the deck
 * edge and the gun tub abreast the after funnel (TUB) and lets go on the ventilator (GALLEY_VENT). The tub is the gun
 * that bears there. Gristle, asked with the signal or unasked on the third pass, leaves the lighter as the lead comes
 * in (COMING_M) and sits on its sights (TUB_BLIND_S), and the lay there is GUNS.layBlind.
 *
 * Under her side is her lee: the breath comes back there (LEE_BREATH_S), so that the climb at the ladder can be made
 * by a gull that worked all the way in.
 *
 * Before any of it, the walk-in (the owner's codebreaking task; decode.ts, story/m7decode.ts). Nobody aboard the
 * Dorothy May knows the way in. A gull of the cruiser's own, Seaman (Gull) Baklanov, sits on the painters' punt under
 * her bows (PUNT), where nothing bears, and has tapped at them since dawn. The lead takes him Mr Tozer's chips (an
 * item of the file's own, so the marker and the landing lead to him); given them, his signal's sheet is wanted
 * (`takeDecode`: the controller puts it up and pauses the game), and read, it is the orders: her port side, under the
 * booms, the ladder, the galley's ventilator. The sheet put away unread, {interact} on the punt has it again. A lead
 * who knows the way already may leave him tapping; he comes over all the same. `skipWalkIn` is for tests of the run.
 *
 * Everything is deterministic: the scatter of the bursts is from the mission's Rng. The rounds are drawn by the tank's
 * gunnery view, from the same list (GarrisonPlay.shots).
 */
import { ALERT_TOP, AlertLevel, HEAT } from './alert';
export { CHASE, HOME, ShipGull, Wingman } from './m7home';
import { CRUISER, GALLEY_VENT, HALF_LENGTH, MOUNT37, MOUNTS_37, TIER2_Y, cruiserAt, deckAt, deckHalfAt, inCruiser } from './cruiser';
import { windOf } from './flight/wind';
import { Decoder } from './decode';
import { Mode, RADIUS, type GullProfile } from './gull';
import { ItemState, type Item } from './items';
import { Mission, type DropPoint, type GradeBand, type MissionConditions, type Npc, type Poop, type PoopTarget, type Prop } from './mission';
import { CHASE, COOKS_PLATFORM_Y, COOKS_ROOST, HOME, ShipGull, Wingman } from './m7home';
import type { Moment } from './photographs';
import { Rng } from './rng';
import { M7_STORY, barks, beat, objectiveText, perch, remark, tagOf, toast, type CastId } from './story';
import { dist as dist3, v3, type Solid, type V3, type World } from './world';

/**
 * Saturday 17 June 1967, 10.50 British Summer Time (09.50 UTC), the morning after File 6: two and a quarter hours into
 * the ebb, a light air from the south-west, clear. The time and height of high water are plausible for the day after
 * File 6's, not taken from a tide table of 1967 (SOURCES.md).
 */
export const M7_CONDITIONS: MissionConditions = {
  startTime: '1967-06-17T09:50:00Z',
  windKn: 5,
  windFromDeg: 235,
  hwTime: '1967-06-17T07:36:00Z',
  hwHeightM: 4.5,
  lwHeightM: 1.1,
  sky: 'clear',
};

/** The water at the start (m ODN), from M7_CONDITIONS' tide (tested). */
export const M7_WATER = 0.91;

/** The file's gull: a bomber's load (File 2's), since one drop in ten minutes would be a short morning. */
export const M7_PROFILE: Partial<GullProfile> = { name: 'Lead', maxPayload: 4, payloadRegen: 9, poopCooldown: 0.3 };

/** Tea, then stations: the file is lost at this many seconds (11.00 by the ship's clock). */
export const TEA_S = 600;

/** The lane between her side and the lighters (m), and the lighters: [z0, z1] along her, in her own frame. */
export const LANE_M = 9;
export const LIGHTER = { beam: 7, freeboard: 1.5, draught: 1.0, stack: 5.0, stackIn: 0.7, stackFore: 3, stackAft: 7, house: 3.6 } as const;
export const LIGHTERS: readonly { id: string; z0: number; z1: number }[] = [
  { id: 'lighter1', z0: -57, z1: -25 },
  { id: 'lighter2', z0: -21, z1: 11 },
  { id: 'lighter3', z0: 15, z1: 47 },
];
/** Her side where the lighters lie (her deck's half-breadth amidships) and their inner and outer faces (x, to port). */
export const SIDE_X = deckHalfAt(0);
export const LIGHTER_IN = SIDE_X + LANE_M;
export const LIGHTER_OUT = LIGHTER_IN + LIGHTER.beam;

/** The two boat booms across the lane (z, the height of the spar's middle over the water, its radius, its length). */
export const BOOMS: readonly { id: string; z: number; y: number; r: number; len: number }[] = [
  { id: 'boom1', z: -40, y: 4.4, r: 0.16, len: 8.6 },
  { id: 'boom2', z: -14, y: 4.4, r: 0.16, len: 8.6 },
];
/** The whaler riding at the first boom's outer end, and the painting stage hung on her side before the second. */
export const WHALER = { z: -40, x0: SIDE_X + 5.6, x1: SIDE_X + 7.9, half: 4.2, top: 1.05 } as const;
export const STAGE = { z0: -19.5, z1: -15.5, out: 0.75, y: 2.3, thick: 0.12 } as const;
/** The accommodation ladder, the mark to climb at: from her deck at z0 down aft to a platform over the water at z1. */
export const LADDER = { z0: -9, z1: -2, out: 1.25, foot: 0.7 } as const;
/** The gun tub that bears on the ventilator: the port twin 37 mm abreast the after funnel (cruiser.ts MOUNTS_37). */
export const TUB = MOUNTS_37.find((m) => m.x < 0 && m.z === 19)!;
/** Gristle on its sights: for this long (s) the tub lays as slowly as GUNS.layBlind. */
export const TUB_BLIND_S = 40;
/** The lane is described when the lead is inside the arc within this of her stem (m). */
export const LANE_SAID_M = 150;
/** He leaves the lighter when the lead is inside the arc ahead of her within this of her stem (m), or under her side. */
export const COMING_M = 140;
/**
 * The lee of her side: flying under it, a gull has all its breath back in this many seconds (gull.ts `breath`), however
 * hard it is working. A rule of this file, not the bird's: the climb at the ladder is 10 m in 30, which a gull out of
 * breath cannot make (5 m), and one that held its wingbeat all the way in over her bows arrives with none.
 */
export const LEE_BREATH_S = 4;
/** A drop within this of the ventilator's middle goes down it (m): the trunk's mouth and its cowl. */
export const VENT_R = 0.95;
/** The opening of the mark's gate: this far ahead of her stem the marker first leads (m). */
export const GATE_AHEAD_M = 190;

/**
 * The painters' punt under her bows (her frame): two drums and a few planks on a line from her stem, where Seaman
 * (Gull) Baklanov sits and taps. Dead ahead of her and low, so nothing bears on it. `top` is its planks over the water.
 */
export const PUNT = { x: -4.5, z: -(HALF_LENGTH + 7), halfL: 1.5, halfW: 0.85, top: 0.42 } as const;
/** His chips, knocked out of the beak or left lying, are on the wheelhouse again after this long (s). */
export const CHIPS_BACK_S = 12;
/** Within this of the punt's middle on its feet, {interact} has his signal's sheet again (m). */
export const PUNT_REACH_M = 3;

/** The rule of the guns. */
export const GUNS = {
  /** Every gun bears on a flying gull within this of her (m, from her middle line). */
  range: 280,
  /** Dead ahead: within this of her bow's line (rad) and under this height over the water (m), no gun bears. */
  arc: (16 * Math.PI) / 180,
  arcTop: 7,
  /** Close under her stem the blind arc is never narrower than this to either side (m): the flare of her bows. */
  arcFoot: 9,
  /** Under her side: within this of her deck's edge (m) and this far below it (m), no gun bears. */
  under: 7,
  below: 0.3,
  /** Seen this long (s), she fires; then every `reload`. With Gristle on the tub, near the ventilator, `layBlind`. */
  lay: 1.5,
  layBlind: 4.5,
  blindWithin: 45,
  reload: 1.3,
  /** Out of sight this long (s) and the lay begins again. */
  forget: 0.7,
  /** A burst's flight (s), and its scatter (m): `scatter` at the first, less `tighten` for each second in sight, never under `least`. */
  flight: 0.5,
  scatter: 5.5,
  tighten: 0.9,
  least: 1.3,
  /** Within this of the burst (m): chalked. Within this: shoved. */
  chalk: 2.0,
  whizz: 6.5,
  knock: 7,
  push: 3.2,
} as const;

/**
 * (seventh, X-1) After the hit the file's last words are said in turn, each as the one before it is read (within
 * `lead` s), none before its time after the hit (`at`: the cease-fire's toast with the first of its), and the sheet
 * comes `sheet` s after the last, or `cap` s after the hit at the latest. Before, eight lines went on the air in
 * fifteen seconds as the file ended, and a stranger who hit had 16 s of reading waiting.
 *
 * (homeward, D94) They are said over the way home now, not over a stopped gull, and the chase's in the same turn
 * (lines said beside the queue jumped it: a cook's remark aired before the hit that set it off). Each waits for its
 * `gate`, and one whose gate can no longer open is passed over: 'hit' at once; 'chaseOn' once the cooks' gulls are off
 * the mast (passed over if the lead was home first); 'seen' once Baklanov has seen them off, 'gaveUp' once they have
 * turned back by themselves (each passed over on the other way); 'chase' once the chase is over by either; 'home' once
 * the lead is on the Dorothy May; 'baklanov' once he is aboard too (passed over HOME.bakWait s after the lead is home).
 * A line marked `away` is passed over if the lead is home before it ("Come back to the boat"). Mother's warning at the
 * chase is urgent and said by the chase itself. The file ends HOME.cap s after the hit at the latest.
 */
export type EndGate = 'hit' | 'chaseOn' | 'seen' | 'gaveUp' | 'chase' | 'home' | 'baklanov';
export const ENDING: { lead: number; sheet: number; cap: number; bakWait: number; lines: readonly { id: string; n: number; at: number; gate: EndGate; away?: boolean }[] } = {
  lead: 0.5,
  sheet: 1.5,
  cap: HOME.cap,
  bakWait: 20,
  lines: [
    { id: 'm7.hit', n: 0, at: 0, gate: 'hit' },
    { id: 'm7.hit', n: 1, at: 0, gate: 'hit' },
    { id: 'm7.cooks', n: 0, at: 0, gate: 'chaseOn' },
    { id: 'm7.seenOff', n: 0, at: 0, gate: 'seen' },
    { id: 'm7.seenOff', n: 1, at: 0, gate: 'seen' },
    { id: 'm7.giveUp', n: 0, at: 0, gate: 'gaveUp' },
    { id: 'm7.hit', n: 2, at: 6, gate: 'chase' },
    { id: 'm7.cease', n: 0, at: 6, gate: 'chase' },
    { id: 'm7.cease', n: 1, at: 6, gate: 'chase', away: true },
    { id: 'm7.lead', n: 0, at: 10, gate: 'chase' },
    // (ninth) Colour, and passed over once the lead is home: with it the sheet was 29 s after him on one start in eight.
    { id: 'm7.lead', n: 1, at: 10, gate: 'chase', away: true },
    { id: 'm7.home', n: 0, at: 0, gate: 'home' },
    { id: 'm7.home', n: 1, at: 0, gate: 'baklanov' },
    { id: 'm7.widger', n: 0, at: 0, gate: 'home' },
  ],
};

/** (homeward) What the screen names on the way home (Mission7.homeKey). */
export type HomeKey = 'up' | 'off' | 'offAfter' | 'low' | 'lowBak' | 'fly' | 'land';
export const HOME_PROMPT: Readonly<Record<HomeKey, string>> = {
  up: 'Take off: {flap}. Then home to the Dorothy May, low.',
  off: 'Fly low, off her side and out over the lighters. Her gulls will not come under seven metres.',
  offAfter: 'Fly off her side, out over the lighters. Then home to the Dorothy May.',
  low: 'Fly low, under seven metres. Her gulls will not come down to the water.',
  lowBak: 'Fly low, for the Dorothy May. Baklanov has her gulls.',
  fly: 'Fly home to the Dorothy May, dead ahead of her. Mr Tozer has the kettle on.',
  land: 'Land on the Dorothy May’s wheelhouse: hold {land} at the marker.',
};

/** On her deck on its feet this long (s) and the boatswain's hose sweeps the gull off. */
export const DECK_S = 2.5;
/**
 * After this many passes without a hit Mother says how; after this many the drop's ring shows whatever the setting.
 * (seventh, X-1) Sweeps by the hose count too: Mother says how after `how` of them as after `how` passes (once, for
 * whichever comes first), and the ring shows after `ringSwept`.
 */
export const PASS_HELP = { how: 2, ring: 3, unasked: 2, ringSwept: 4 } as const;
/**
 * (seventh, X-1) Near the ventilator on the wing (within this of it on the plan, m, and above her deck) the screen
 * names the drop: "Fly over the ventilator" and, when a drop let go a reaction's time from now (NOW.lead) would go
 * down it, "{poop} now." for NOW.hold s. File 2's strike is the pattern (m2.ts RUN.lead, RUN.hold).
 */
export const VENT_NEAR_M = 26;
export const NOW = { lead: 0.3, hold: 0.45 } as const;

const O = (id: string) => objectiveText('m7', id);
const P = (id: string) => perch('m7', id);
const T = (key: string) => toast('m7', key);

/** (latefiles) Seen from the lane: too high in it. How long on its feet or afloat before the way home says "take off" (s). */
export const LANE_SEEN = 'Seen: too high. Down, below her deck, and on to the ladder.';
const DOWN_S = 1.5;
/** (latefiles) How long after the hit its print is on the screen (s): the way home has begun and the cook has been heard. */
const PRINT_AFTER_S = 5;

/** (seventh, X-1) What the screen names at the ventilator (Mission7.ventKey). */
export type VentKey = 'deck' | 'deckOff' | 'climb' | 'over' | 'now';
export const VENT_PROMPT: Readonly<Record<VentKey, string>> = {
  deck: 'Off her deck before the hose: {flap}. Then {poop} from over the ventilator, on the wing.',
  deckOff: 'Off her deck before the hose: {flap}.',
  climb: 'Fly up at the ladder: {flap}. Over the gun tub, then {poop} on the ventilator.',
  over: 'Fly over the ventilator, at the after funnel’s foot. Let go on it: {poop}.',
  now: '{poop} now.',
};

/** Where the gull is to her guns. */
export type Sight = 'far' | 'sitting' | 'ahead' | 'under' | 'seen';

/**
 * (ninth, Z-23) The resting camera on the Dorothy May's wheelhouse (Mission7.restAside): `out` metres to one side of her
 * line, `side` when she looks dead aft (1 her right, -1 her left); whole while the mast is within `whole` of behind her,
 * gone at `gone` (rad).
 */
export const REST_ASIDE = { out: 1.75, side: 1, whole: 0.5, gone: 1.1 } as const;

export class Mission7 extends Mission {
  /** One has gone down the ventilator. */
  hit = false;
  hitAt = -1;
  /** The practice was fired (lost at eleven). */
  fired = false;
  /** How the guns have the gull now, and for how long they have had it in sight (s). */
  sight: Sight = 'far';
  seenFor = 0;
  private unseenFor = 9;
  private nextBurst = 0;
  /** Bursts on their way: when and where each goes off. */
  private readonly bursts: { at: number; to: V3 }[] = [];
  readonly tally = { bursts: 0, chalked: 0, near: 0, lays: 0, swept: 0, deck: 0, passes: 0, missed: 0, cuffed: 0, cuffTumbles: 0 };
  /** The gull is on a pass down the lane, and has been past the ladder on it. */
  private onPass = false;
  /** The pass last counted as missed (a drop still falling when the pass ended may yet go in). */
  private missedOn = 0;
  private pastLadder = false;
  private passT = 0;
  /** Gristle: asked with the signal, came unasked, and how long the tub is still blind (s). */
  gristle!: Wingman;
  asked = false;
  unasked = false;
  /** Asked, and waiting on the lighter for the lead to come in. */
  wanted = false;
  tubBlind = 0;
  /** The pass on which it was hit, and whether anybody was on the tub then. */
  hitPass = 0;
  hitBlind = false;
  private onDeck = 0;
  /** (seventh) Mother has said how (after two sweeps or two missed passes), and the "now" of the drop. */
  private howSaid = false;
  private nowUntil = -1;
  private nowMemo = { t: -1, now: false };
  /** (seventh) The last words said so far, after the hit (ENDING). */
  private endN = 0;
  private ventTarget!: PoopTarget;
  steam!: Prop;
  private readonly sailors: Npc[] = [];
  private talkT = 9;
  private talkN = 0;
  /** The lessons of the way in that have been said (not `lessons`: the coach reads that name off a mission). */
  private readonly taught = new Set<string>();
  /** The walk-in: his chips have reached him (`met`), and his signal has been read (`read`: the way in is known). */
  met = false;
  read = false;
  /** The file was begun with the signal already read (tests of the run itself). */
  walkInSkipped = false;
  readonly decoder: Decoder;
  private decodeWanted = false;
  baklanov!: ShipGull;
  /** (homeward) The way home: the cooks' gulls, the chase ('mast' until it begins, 'over' once seen off or given up). */
  readonly cooks: ShipGull[] = [];
  chase: 'mast' | 'on' | 'over' = 'mast';
  chaseAt = -1;
  chaseEnd = -1;
  /** Seen off by Baklanov (fed), or given up at her range or for lunch. */
  seenOff = false;
  gaveUp = false;
  /** The chase began at all; and they turned back with a word (at her range, or for lunch). */
  chased = false;
  private gaveUpSaid = false;
  /** When the lead was home on the Dorothy May (the mission's time), or -1. */
  homeAt = -1;
  private lastCuff = -Infinity;
  /** Baklanov's part: to the ladder, then at her gulls; with the lead home; settled aboard. */
  private bakLeg: 'punt' | 'ladder' | 'at' | 'escort' | 'aboard' = 'punt';
  private bakSit = v3();
  chips!: Item;
  puntDrop!: DropPoint;
  private house = v3();
  private chipsLoose = 0;
  private tapT = 2.5;
  private cameUnder = false;

  constructor(world: World, seed = 1967) {
    super(world, seed);
    world.setWind(windOf(M7_CONDITIONS, seed, 0.08));
    this.decoder = new Decoder(seed);
  }

  // ------------------------------------------------------------------ places

  /** A point of her frame (x to starboard, z aft, y over the water) in the world. */
  at(x: number, z: number, y: number): V3 {
    const p = cruiserAt(x, z);
    return v3(p.e, p.n, this.world.waterLevel + y);
  }

  /** The ventilator's mouth. */
  ventTop(): V3 {
    return this.at(GALLEY_VENT.x, GALLEY_VENT.z, GALLEY_VENT.top);
  }

  /** (ninth, Z-23) The side the resting camera has gone to, kept while the mast is behind her (restAside). */
  private asideTo = 0;

  /**
   * (ninth, Z-23) On the wheelhouse roof, looking out aft to the cruiser, the resting camera stood 2 m behind her on the
   * Dorothy May's middle line: in the mast and the derrick for the pots, which were drawn through her and across the
   * picture. While the mast is behind her the camera stands REST_ASIDE.out to one side of it, less as she turns away.
   */
  override restAside(): number {
    const g = this.gull;
    const near = !g.isAirborne() && g.pos.h > this.house.h - 0.2 && Math.hypot(g.pos.e - this.house.e, g.pos.n - this.house.n) < 1.6;
    const back = g.yaw + Math.PI - M7.dorothy.yaw;
    const off = Math.atan2(Math.sin(back), Math.cos(back));
    const k = near ? Math.max(0, Math.min(1, (REST_ASIDE.gone - Math.abs(off)) / (REST_ASIDE.gone - REST_ASIDE.whole))) : 0;
    if (k === 0) {
      this.asideTo = 0;
      return 0;
    }
    // To the side the camera already leans to, and there until she has turned right away.
    if (this.asideTo === 0) this.asideTo = off < -0.1 ? 1 : off > 0.1 ? -1 : REST_ASIDE.side;
    return this.asideTo * REST_ASIDE.out * k;
  }

  /** The mark off her bows where the way in begins, 4 m over the water; and her stem, on the port bow. */
  gate(): V3 {
    return this.at(0, -HALF_LENGTH - GATE_AHEAD_M, 4);
  }
  stem(): V3 {
    return this.at(-3.5, -HALF_LENGTH + 4, 4);
  }
  /** The middle of the lane abreast the ladder, at a gull's height. */
  ladderMark(): V3 {
    return this.at(-(SIDE_X + LANE_M / 2), LADDER.z0, 3.4);
  }

  /** Where Gristle sits: on the tub's sights. */
  tubTop(): V3 {
    return this.at(TUB.x, TUB.z, TUB.y + MOUNT37.tubH + 0.55);
  }

  // ------------------------------------------------------------------ setup

  protected setup(): void {
    this.id = 'm7';
    this.title = M7_STORY.title;
    this.lunchExpected = false;
    // (seventh, X-2) A postscript's par: the walk-in, one pass and the last words take a lead who knows the way about
    // ninety seconds of play (the decode sheet stops the clock), and the literal stranger 100 to 170. (homeward, D94)
    // The way home after the samovar adds about forty.
    this.parTime = 190;
    this.alarmedBeat = 'm7.alarmed';
    const W = this.world;
    const wl = W.waterLevel;
    const H = CRUISER.heading;

    // The Dorothy May at anchor between the castles, dead ahead of the cruiser (M7.dorothy): the start, with Mother aboard.
    const dm = M7.dorothy;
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
    const aft = (d: number, side = 0) => v3(dm.e - Math.sin(dm.yaw) * d + Math.cos(dm.yaw) * side, dm.n - Math.cos(dm.yaw) * d - Math.sin(dm.yaw) * side, wl + deck);
    this.addProp({ id: 'dorothy:pot', kind: 'lobster_pot', pos: aft(3.4, 0.6), yaw: dm.yaw, float: deck });
    const house = v3(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, wl + deck + 1.9);
    this.addPerch('dorothy:wheelhouse', house, P('dorothy:wheelhouse').name, P('dorothy:wheelhouse').hint, this.gate());
    const toShip = Math.atan2(CRUISER.e - dm.e, CRUISER.n - dm.n);
    this.npcs.push({ id: 'mother', style: 'civilian', pos: aft(1.6, -0.7), yaw: toShip, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false });
    this.npcs.push({ id: 'skipper', style: 'civilian', pos: aft(2.6, 0.8), yaw: toShip + 0.5, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0.4, moving: false });
    this.spawnGull(v3(house.e, house.n, house.h + RADIUS + 0.03), toShip, M7_PROFILE);
    this.house = house;
    // Mr Tozer's chips, in a page of the tide table, on the wheelhouse roof at the gull's feet.
    this.chips = this.addItem('chips', v3(house.e + Math.cos(dm.yaw) * 0.45, house.n - Math.sin(dm.yaw) * 0.45, house.h + 0.02), dm.yaw, 'Mr Tozer’s');
    // The first sight: over the gull to the cruiser in the Range.
    this.gateView = { toward: { e: CRUISER.e, n: CRUISER.n }, dist: 6, up: 2.6, pitchDeg: -2, side: -1.4 };

    // The three store lighters along her port side, each a hull and a stack of stores under a tarpaulin.
    for (const [i, L] of LIGHTERS.entries()) {
      const zc = (L.z0 + L.z1) / 2;
      const xc = -(LIGHTER_IN + LIGHTER.beam / 2);
      const c = cruiserAt(xc, zc);
      const sz = (L.z0 + LIGHTER.stackFore + L.z1 - LIGHTER.stackAft) / 2;
      const s = cruiserAt(xc, sz);
      const hs = cruiserAt(xc, L.z1 - 3.4);
      const solids: NonNullable<Prop['solids']> = [
        { solid: this.box(c.e, c.n, -H, LIGHTER.beam / 2, (L.z1 - L.z0) / 2, wl - LIGHTER.draught, wl + LIGHTER.freeboard, 'lighter'), dh0: -LIGHTER.draught, dh1: LIGHTER.freeboard },
        { solid: this.box(s.e, s.n, -H, LIGHTER.beam / 2 - LIGHTER.stackIn, (L.z1 - L.z0 - LIGHTER.stackFore - LIGHTER.stackAft) / 2, wl + LIGHTER.freeboard, wl + LIGHTER.stack, 'lighter'), dh0: LIGHTER.freeboard, dh1: LIGHTER.stack },
        { solid: this.box(hs.e, hs.n, -H, 1.5, 1.4, wl + LIGHTER.freeboard, wl + LIGHTER.house, 'lighter'), dh0: LIGHTER.freeboard, dh1: LIGHTER.house },
      ];
      this.addProp({ id: L.id, kind: 'lighter', pos: v3(c.e, c.n, wl), yaw: H, float: 0, data: { n: i, length: L.z1 - L.z0 }, solids });
    }
    // The booms, the whaler and the painting stage: what is in the lane.
    for (const b of BOOMS) {
      const c = cruiserAt(-(SIDE_X + b.len / 2), b.z);
      this.addProp({
        id: b.id,
        kind: 'boat_boom',
        pos: v3(c.e, c.n, wl),
        yaw: H,
        float: 0,
        data: { len: b.len, y: b.y, r: b.r, whaler: b.id === 'boom1' },
        solids: [{ solid: this.box(c.e, c.n, -H, b.len / 2, b.r, wl + b.y - b.r, wl + b.y + b.r, 'boom'), dh0: b.y - b.r, dh1: b.y + b.r }],
      });
    }
    {
      const c = cruiserAt(-(WHALER.x0 + WHALER.x1) / 2, WHALER.z);
      this.addProp({
        id: 'whaler',
        kind: 'whaler',
        pos: v3(c.e, c.n, wl),
        yaw: H,
        float: 0,
        solids: [{ solid: this.box(c.e, c.n, -H, (WHALER.x1 - WHALER.x0) / 2, WHALER.half, wl - 0.3, wl + WHALER.top, 'whaler'), dh0: -0.3, dh1: WHALER.top }],
      });
    }
    {
      const zc = (STAGE.z0 + STAGE.z1) / 2;
      const c = cruiserAt(-(SIDE_X + STAGE.out / 2), zc);
      this.addProp({
        id: 'stage',
        kind: 'paint_stage',
        pos: v3(c.e, c.n, wl),
        yaw: H,
        float: 0,
        data: { len: STAGE.z1 - STAGE.z0, y: STAGE.y, out: STAGE.out },
        solids: [{ solid: this.box(c.e, c.n, -H, STAGE.out / 2, (STAGE.z1 - STAGE.z0) / 2, wl + STAGE.y - STAGE.thick, wl + STAGE.y, 'stage'), dh0: STAGE.y - STAGE.thick, dh1: STAGE.y }],
      });
      for (const [i, z] of [STAGE.z0 + 1, STAGE.z1 - 1].entries()) {
        const q = cruiserAt(-(SIDE_X + STAGE.out / 2), z);
        this.sailor(`painter${i}`, v3(q.e, q.n, wl + STAGE.y), H + Math.PI / 2, 'stir', i * 0.5);
      }
    }
    {
      // The ladder: its treads as four steps down aft, and the platform at its foot. A mark, and solid.
      const zc = (LADDER.z0 + LADDER.z1) / 2;
      const c = cruiserAt(-(SIDE_X + LADDER.out / 2), zc);
      const solids: NonNullable<Prop['solids']> = [];
      const top = deckAt(LADDER.z0);
      for (let k = 0; k < 4; k++) {
        const z = LADDER.z0 + ((k + 0.5) * (LADDER.z1 - LADDER.z0)) / 4;
        const y1 = top - ((k + 0.5) * (top - LADDER.foot)) / 4;
        const q = cruiserAt(-(SIDE_X + LADDER.out / 2), z);
        solids.push({ solid: this.box(q.e, q.n, -H, LADDER.out / 2, (LADDER.z1 - LADDER.z0) / 8, wl + y1 - 0.9, wl + y1 + 0.9, 'ladder'), dh0: y1 - 0.9, dh1: y1 + 0.9 });
      }
      this.addProp({ id: 'ladder', kind: 'ship_ladder', pos: v3(c.e, c.n, wl), yaw: H, float: 0, data: { len: LADDER.z1 - LADDER.z0, top, foot: LADDER.foot, out: LADDER.out }, solids });
    }
    {
      // The painters' punt under her bows, and the gull on it. His own random stream: the guns' scatter is the mission's.
      const c = cruiserAt(PUNT.x, PUNT.z);
      this.addProp({
        id: 'punt',
        kind: 'paint_punt',
        pos: v3(c.e, c.n, wl),
        yaw: H,
        float: 0,
        data: { halfL: PUNT.halfL, halfW: PUNT.halfW, top: PUNT.top, stemX: -PUNT.x, stemZ: -HALF_LENGTH - PUNT.z },
        solids: [{ solid: this.box(c.e, c.n, -H, PUNT.halfW, PUNT.halfL, wl - 0.25, wl + PUNT.top, 'punt'), dh0: -0.25, dh1: PUNT.top }],
      });
      this.baklanov = new ShipGull('Baklanov', this.at(PUNT.x, PUNT.z + 0.8, PUNT.top + 0.22), new Rng(4127), H);
      this.baklanov.pace = CHASE.bakSpeed;
      this.allies.push(this.baklanov);
      this.addPerch('punt', this.at(PUNT.x, PUNT.z - 0.75, PUNT.top), P('punt').name, P('punt').hint, this.at(PUNT.x, PUNT.z + 0.8, PUNT.top + 0.3));
      this.puntDrop = this.addDrop('punt', this.at(PUNT.x, PUNT.z - 0.15, PUNT.top), 'the gull on the punt', ['chips'], 'nest', 2.4);
    }
    // The steam that comes up the ventilator afterwards (drawing only).
    const vt = this.ventTop();
    this.steam = this.addProp({ id: 'steam', kind: 'vent_steam', pos: vt, yaw: 0, float: GALLEY_VENT.top, data: { on: false, since: 0 } });
    this.ventTarget = this.addTarget({ kind: 'thing', radius: VENT_R, pos: () => this.ventTop(), active: () => !this.hit && !this.fired, owner: { id: 'samovar' } });

    // Her people on deck: the gunnery officer and the lookout on the port wing, the boatswain by the ladder's head,
    // two hands in the tub.
    this.sailor('sinitsyn', this.at(-4.9, -34, TIER2_Y), H - Math.PI / 2, 'idle', 0, 'officer');
    this.sailor('vorobyov', this.at(-5.1, -30, TIER2_Y), H - Math.PI / 2, 'attention', 0.3);
    this.sailor('drozdov', this.at(-(SIDE_X - 1.4), LADDER.z0 - 3, deckAt(LADDER.z0)), H - Math.PI / 2, 'idle', 0.6);
    this.sailor('layer', this.at(TUB.x - 0.45, TUB.z - 0.5, TUB.y), H - Math.PI / 2, 'idle', 0.2);
    this.sailor('loader', this.at(TUB.x + 0.45, TUB.z + 0.5, TUB.y), H - Math.PI / 2, 'idle', 0.7);

    // The Wing, on the first lighter's stack: chalked, resting. Gristle is the one that can be asked.
    const L1 = LIGHTERS[0]!;
    const roost = (k: number) => this.at(-(LIGHTER_IN + 1.6 + (k % 2) * 2.6), L1.z0 + LIGHTER.stackFore + 3 + k * 2.2, LIGHTER.stack + 0.22);
    const names = ['Gristle', 'Old Nelson', 'Mrs Wimbush', 'The Padre'];
    names.forEach((name, k) => {
      const w = new Wingman(name, roost(k), this.rng, H + Math.PI / 2 + (k - 1.5) * 0.3);
      this.allies.push(w);
      if (k === 0) this.gristle = w;
    });
    // (homeward) The galley's gulls on the mainmast's platform, five metres from the ventilator, all morning. Their own
    // random streams: the mission's is the guns'.
    COOKS_ROOST.forEach((c, k) => {
      const w = new ShipGull(k === 0 ? 'Kasha' : 'Pelmen', this.at(c.x, c.z, COOKS_PLATFORM_Y + 0.22), new Rng(7101 + k), H + (k === 0 ? -1 : 1) * Math.PI / 2);
      this.allies.push(w);
      this.cooks.push(w);
    });
    {
      const h = house;
      this.bakSit = v3(h.e - Math.cos(M7.dorothy.yaw) * 0.5, h.n + Math.sin(M7.dorothy.yaw) * 0.5, h.h + 0.22);
    }
    const lp = this.at(-(LIGHTER_IN + LIGHTER.beam / 2), L1.z1 - LIGHTER.stackAft - 2.5, LIGHTER.stack);
    this.addPerch('lighter', lp, P('lighter').name, P('lighter').hint, this.ladderMark());

    // The orders. First the walk-in: the chips to the gull on the punt, and his signal. Read, it is the rest: her side
    // from her stem to the ladder, then the ventilator. (`bows` is the way in when the walk-in is skipped: the marker
    // leads to the gate off her bows.)
    this.addObjective('chips', O('chips'), () => (this.chips.state === ItemState.Placed || this.chips.state === ItemState.Loose ? this.chips.pos : this.puntDrop.pos));
    this.addObjective('code', O('code'), () => this.puntDrop.pos, false, 'hidden');
    this.addObjective('bows', O('bows'), () => this.gate(), false, 'hidden');
    this.addObjective('side', O('side'), () => this.stem(), false, 'hidden');
    this.addObjective('vent', O('vent'), () => this.ventTop(), false, 'hidden');
    this.addObjective('home', O('home'), () => this.homeMark(), false, 'hidden');
    this.addObjective('ask', O('ask'), undefined, true);
    this.addObjective('clean', O('clean'), undefined, true);
    this.deadline = { label: 'Tea', clock: '11.00', at: TEA_S };
    // A few of the Range's own gulls over the lighters, for company.
    this.flock.addCircler(this.at(-40, -30, 34), 46, true);
    this.flock.addCircler(this.at(60, 40, 42), 60, false);
  }

  private sailor(id: string, pos: V3, yaw: number, anim: string, phase: number, style: Npc['style'] = 'sailor'): Npc {
    const n: Npc = { id, style, pos, yaw, anim, headYaw: 0, headPitch: 0, phase, moving: false };
    this.npcs.push(n);
    this.sailors.push(n);
    return n;
  }

  protected override onStart(): void {
    this.music('m7');
    this.sayLine('m7.start');
    this.sayLine('m7.start', 1);
    if (this.read) {
      this.sayLine('m7.rule');
      this.sayLine('m7.rule', 1);
    } else {
      this.sayLine('m7.gull');
      // (seventh, X-12) "At your feet" only while they are; "for him" once they are in the beak; neither once he has them.
      this.sayLine('m7.gull', 1, undefined, () => this.met || this.chips.state !== ItemState.Placed);
      this.sayLine('m7.gull', 2, undefined, () => this.met || this.beak !== this.chips);
    }
    this.toast(T('tea'), 'info');
  }

  // ------------------------------------------------------------------ the walk-in

  /**
   * For tests of the run itself: the file as it stands once his signal has been read (the chips given, the way in
   * known, the first order the way in over her bows). Before `start`.
   */
  skipWalkIn(): this {
    this.walkInSkipped = true;
    this.met = this.read = true;
    this.chips.deliverTo(this.puntDrop.pos);
    for (const id of ['chips', 'code']) this.setObjective(id, 'done');
    this.setObjective('bows', 'active');
    return this;
  }

  /** On the punt, or as good as: on its feet within PUNT_REACH_M of its middle. */
  atPunt(): boolean {
    const g = this.gull;
    const c = this.puntDrop.pos;
    return !g.isAirborne() && Math.hypot(g.pos.e - c.e, g.pos.n - c.n) < PUNT_REACH_M && Math.abs(g.pos.h - c.h) < 1.5;
  }

  /** His signal's sheet is wanted (the controller puts it up and pauses the game): handed over once each time. */
  takeDecode(): Decoder | undefined {
    if (!this.decodeWanted) return undefined;
    this.decodeWanted = false;
    return this.decoder;
  }

  /** The sheet is put away. Read, the way in is known and the orders say it; unread, he is still tapping. */
  decodeClosed(): void {
    if (this.read || !this.met) return;
    if (!this.decoder.solved) {
      this.sayLineOnce('m7.unread', 'm7.unread');
      return;
    }
    this.read = true;
    this.completeObjective('code');
    if (this.hit || this.fired) return;
    // He came in over her bows to get here: that order is done, unsaid.
    this.setObjective('bows', 'done');
    this.setObjective('side', 'active');
    this.sayLine('m7.read');
    this.sayLine('m7.read', 1);
    this.lesson('m7.lane', () => this.pastLadder || inCruiser(this.gull.pos.e, this.gull.pos.n).z > BOOMS[1]!.z);
  }

  protected override onItemDelivered(it: Item, d: DropPoint): void {
    if (it !== this.chips || d !== this.puntDrop || this.met) return;
    this.met = true;
    this.completeObjective('chips');
    this.setObjective('code', 'active');
    this.toast(T('met'), 'good');
    this.decodeWanted = true;
  }

  /** On the punt with nothing in the beak and his signal unread: the sheet again. */
  override interact(): void {
    if (this.running && this.met && !this.read && !this.beak && this.atPunt()) {
      this.decodeWanted = true;
      return;
    }
    super.interact();
  }

  /** The chips are not the lead's. */
  override eat(): void {
    if (this.running && this.beak === this.chips) {
      this.sayLineOnce('m7.eat', 'm7.eat');
      return;
    }
    super.eat();
  }

  private tickWalkIn(dt: number): void {
    if (this.read || this.hit || this.fired) return;
    // His chips, knocked out of the beak or left lying: Mr Tozer puts more on the wheelhouse.
    if (!this.met && this.chips.state === ItemState.Loose) {
      this.chipsLoose += dt;
      if (this.chipsLoose > CHIPS_BACK_S) {
        this.chipsLoose = 0;
        this.chips.placeHome();
        this.toast(T('more'), 'info');
      }
    } else this.chipsLoose = 0;
    // He taps, a few times a minute: a spoon on a paint tin, heard from the punt.
    this.tapT -= dt;
    if (this.tapT <= 0) {
      this.tapT = 5;
      this.sfx('morse_tin', this.puntDrop.pos, -3);
    }
  }

  // ------------------------------------------------------------------ the guns

  /** How her guns have a gull at `p` (in the air). */
  sightOf(p: V3): Sight {
    const { x, z } = inCruiser(p.e, p.n);
    const y = p.h - this.world.waterLevel;
    const beyond = Math.max(0, Math.abs(z) - HALF_LENGTH);
    if (Math.hypot(x, beyond) > GUNS.range) return 'far';
    if (Math.abs(z) <= HALF_LENGTH) {
      const half = deckHalfAt(z);
      const lane = x < 0 && z >= LIGHTERS[0]!.z0 - 1 && z <= LIGHTERS[LIGHTERS.length - 1]!.z1 + 1;
      const reach = lane ? Math.max(LIGHTER_OUT + 0.5, half + GUNS.under) : half + GUNS.under;
      if (Math.abs(x) < reach && y < deckAt(z) - GUNS.below) return 'under';
    } else if (z < -HALF_LENGTH && y < GUNS.arcTop && Math.abs(x) < Math.max(GUNS.arcFoot, Math.tan(GUNS.arc) * (-HALF_LENGTH - z))) return 'ahead';
    return 'seen';
  }

  /** The lay now (s): the tub's, with Gristle on its sights, when the gull is near the ventilator. */
  layNow(): number {
    if (this.tubBlind <= 0) return GUNS.lay;
    const v = this.ventTop();
    const g = this.gull.pos;
    return Math.hypot(g.e - v.e, g.n - v.n) < GUNS.blindWithin ? GUNS.layBlind : GUNS.lay;
  }

  /** The mount that fires at a gull at `p`: the nearest of her light guns on that side (the tub, near the ventilator). */
  private mountFor(p: V3): V3 {
    const { x, z } = inCruiser(p.e, p.n);
    let best = MOUNTS_37[0]!;
    let bd = Infinity;
    for (const m of MOUNTS_37) {
      if (m.x * x < 0) continue;
      const d = Math.hypot(m.x - x, m.z - z);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    return this.at(best.x, best.z, best.y + MOUNT37.tubH + 0.6);
  }

  private tickGuns(dt: number): void {
    const g = this.gull;
    const m = this.elapsed;
    const flying = g.mode === Mode.Air || g.mode === Mode.Snap;
    const was = this.sight;
    this.sight = this.hit || this.fired ? 'far' : !flying ? (this.sightOf(g.pos) === 'far' ? 'far' : 'sitting') : this.sightOf(g.pos);
    if (this.sight === 'seen') {
      if (this.seenFor === 0) {
        this.sayLineOnce('m7.seen', 'm7.seen');
        this.sfx('whistle', this.mountFor(g.pos), -5, 1.25);
        this.aloud('sinitsyn', 'suspicious');
      }
      this.seenFor += dt;
      this.unseenFor = 0;
      const lay = this.layNow();
      if (this.seenFor >= lay && m >= this.nextBurst) {
        if (this.nextBurst < m - GUNS.reload * 2) {
          this.tally.lays++;
          this.stats.spotted++;
          this.aloud('sinitsyn', 'alarmed');
        }
        this.fire(Math.max(0, this.seenFor - lay));
        this.nextBurst = m + GUNS.reload;
      }
    } else {
      this.unseenFor += dt;
      if (this.unseenFor > GUNS.forget) {
        if (this.seenFor >= GUNS.lay) this.aloud('sinitsyn', 'afterwards');
        this.seenFor = 0;
      }
    }
    void was;
    // The lessons of the way in, each once, and each dropped if the gull is past what it is about before the radio
    // has room for it (the lane is eight seconds long: what is said in it is said before it).
    if (this.sight === 'ahead') {
      this.lesson('m7.arc', () => this.sight === 'under' || this.pastLadder);
      if (this.read && inCruiser(g.pos.e, g.pos.n).z > -HALF_LENGTH - LANE_SAID_M) this.lesson('m7.lane', () => this.pastLadder || inCruiser(g.pos.e, g.pos.n).z > BOOMS[1]!.z);
    }
    // The bursts in the air.
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i]!;
      if (m < b.at) continue;
      this.bursts.splice(i, 1);
      this.burst(b.to);
    }
    const shots = this.garrison.shots;
    while (shots.length && m - shots[0]!.t > 5) shots.shift();
  }

  /** One burst, laid on where the gull will be when it gets there, with the scatter of a gun that has had `since` seconds. */
  private fire(since: number): void {
    const g = this.gull;
    const from = this.mountFor(g.pos);
    const r = Math.max(GUNS.least, GUNS.scatter - GUNS.tighten * since) * this.rng.next();
    const a = this.rng.next() * Math.PI * 2;
    const up = (this.rng.next() - 0.5) * r;
    const to = v3(g.pos.e + g.vel.e * GUNS.flight + Math.cos(a) * r, g.pos.n + g.vel.n * GUNS.flight + Math.sin(a) * r, g.pos.h + g.vel.h * GUNS.flight + up);
    const d = v3(to.e - from.e, to.n - from.n, to.h - from.h);
    const l = Math.hypot(d.e, d.n, d.h) || 1;
    this.garrison.shots.push({ t: this.elapsed, from, to, dir: v3(d.e / l, d.n / l, d.h / l), on: 'solid', flight: GUNS.flight });
    this.bursts.push({ at: this.elapsed + GUNS.flight, to });
    this.tally.bursts++;
    this.sfx('tank_gun', from, -7, 1.7);
  }

  /** A burst goes off at `to`: chalk, and whatever is near it. */
  private burst(to: V3): void {
    const g = this.gull;
    this.sfx('chalk_puff', to, 0);
    if (this.hit || g.mode === Mode.Tumble) return;
    const off = v3(g.pos.e - to.e, g.pos.n - to.n, g.pos.h - to.h);
    const miss = Math.hypot(off.e, off.n, off.h);
    const l = miss || 1;
    const away = v3(off.e / l, off.n / l, off.h / l);
    if (g.mode !== Mode.Air && g.mode !== Mode.Snap) return;
    if (miss <= GUNS.chalk) {
      this.tally.chalked++;
      this.knockGull(to, away, GUNS.knock, false);
      g.vel = v3(away.e * GUNS.knock, away.n * GUNS.knock, 2);
      g.breath = 0;
      this.jets.puffs.push({ at: { ...g.pos }, t: this.elapsed, dir: { ...away }, big: false });
      this.sfx('feathers', g.pos, -2);
      // One incident, one rung (alert.ts), as an aircraft's strike: it stops short of the ladder's top.
      const a = this.alert;
      const add = a.level >= AlertLevel.Alarmed ? Math.min(HEAT.strike, ALERT_TOP - 1 - a.heat) : HEAT.strike;
      if (add > 0) this.raiseAlert('strike', add);
      this.toast(T('chalked'), 'bad');
      this.sayLineOnce('m7.chalked', 'm7.chalked', 0, undefined, () => this.hit);
      if (this.objectiveState('clean') === 'active') this.setObjective('clean', 'failed');
      this.endPass();
    } else if (miss <= GUNS.whizz) {
      this.tally.near++;
      g.shove(v3(away.e * GUNS.push, away.n * GUNS.push, -0.6));
      this.sfx('squawk', g.pos, -6, 1.3);
      if (this.tally.near % 3 === 1) this.toast(T('near'), 'warn');
    }
  }

  // ------------------------------------------------------------------ the pass, the Wing, the deck

  /** In the lane: between her side and the lighters, below her deck (her frame). */
  inLane(p: V3 = this.gull.pos): boolean {
    const { x, z } = inCruiser(p.e, p.n);
    const y = p.h - this.world.waterLevel;
    return x < 0 && -x > deckHalfAt(Math.max(-HALF_LENGTH, Math.min(HALF_LENGTH, z))) - 0.5 && -x < LIGHTER_IN + 0.5 && z >= LIGHTERS[0]!.z0 && z <= LIGHTERS[2]!.z1 && y < deckAt(z);
  }

  private tickPass(dt: number): void {
    const g = this.gull;
    const { x, z } = inCruiser(g.pos.e, g.pos.n);
    const flying = g.mode === Mode.Air || g.mode === Mode.Snap;
    // The lee of her side: the breath comes back.
    if (flying && this.sight === 'under') g.breath = Math.min(1, g.breath + dt / LEE_BREATH_S);
    // Under her side for the first time with the way in known: the way in over her bows is done, and the marker goes
    // on to the ladder.
    if (flying && this.sight === 'under' && x < 0 && this.read && !this.cameUnder) {
      this.cameUnder = true;
      if (this.objectiveState('bows') === 'active') this.completeObjective('bows');
      if (this.objectiveState('side') !== 'done') {
        this.setObjective('side', 'active');
        this.setObjectiveTarget('side', () => this.ladderMark());
      }
      this.lesson('m7.side', () => this.pastLadder);
    }
    // The lead is coming in: inside the arc ahead of her within COMING_M of her stem, or under her port side. That is
    // when Gristle goes, so that he is on the sights as the lead climbs: asked, or on the third pass unasked.
    // Aft along her, as a gull flying in over her bows goes (m/s).
    const closing = -(g.vel.e * Math.sin(CRUISER.heading) + g.vel.n * Math.cos(CRUISER.heading));
    const coming = this.read && flying && x < 0.5 * SIDE_X && closing > 3 && ((this.sight === 'ahead' && z > -HALF_LENGTH - COMING_M) || (this.sight === 'under' && z < LADDER.z0));
    if (coming && !this.gristle.flying && !this.gristle.away && this.tubBlind <= 0) {
      if (this.wanted) {
        this.wanted = false;
        this.sendGristle();
      } else if (!this.asked && !this.unasked && this.tally.missed >= PASS_HELP.unasked) {
        this.unasked = true;
        this.sayLine('m7.unasked');
        this.sendGristle();
      }
    }
    if (flying && this.inLane()) {
      if (!this.onPass) {
        this.onPass = true;
        this.pastLadder = false;
        this.passT = 0;
        this.tally.passes++;
      }
      if (z >= LADDER.z0 - 6 && !this.pastLadder) {
        this.pastLadder = true;
        if (this.objectiveState('side') === 'active') {
          this.completeObjective('side');
          this.setObjective('vent', 'active');
        }
        if (this.tally.passes === 1) this.sayLineOnce('m7.ladder', 'm7.ladder');
      }
    }
    if (this.onPass) {
      this.passT += dt;
      const v = inCruiser(g.pos.e, g.pos.n);
      const gone = Math.hypot(v.x - GALLEY_VENT.x, v.z - GALLEY_VENT.z) > 85 || (!flying && this.passT > 2) || (this.pastLadder && z < LADDER.z0 - 30);
      if (gone && !this.inLane()) this.endPass();
    }
  }

  /** A pass is over without a hit. */
  private endPass(): void {
    if (!this.onPass || this.hit) {
      this.onPass = false;
      return;
    }
    this.onPass = false;
    if (!this.pastLadder) return;
    this.tally.missed++;
    this.missedOn = this.tally.passes;
    if (this.tally.missed >= PASS_HELP.how) this.sayHow(false);
  }

  /**
   * (seventh, X-1) Mother says how, once: after the second missed pass (the climb and the let-go), or after the second
   * sweep off her deck (not to land at all); then that the Wing may be asked.
   */
  private sayHow(deck: boolean): void {
    if (this.howSaid || this.hit || this.fired) return;
    this.howSaid = true;
    if (deck) this.sayLine('m7.howDeck', 0, undefined, () => this.hit);
    else this.sayLine('m7.how', 0, undefined, () => this.hit);
    this.sayLine('m7.how', 1, undefined, () => this.asked || this.unasked || this.hit);
  }

  private sendGristle(): void {
    const w = this.gristle;
    const tub = this.tubTop();
    // Out past the lighters' far side, aft along them, and in over the third to the tub.
    w.send([this.at(-(LIGHTER_OUT + 6), -40, 8), this.at(-(LIGHTER_OUT + 6), 8, 9), this.at(-(SIDE_X + 3), 16, 11.5), tub], tub);
  }

  protected override onSignal(): boolean {
    if (this.hit || this.fired) return true;
    const w = this.gristle;
    if (w.flying || w.away || this.wanted) {
      this.toast(T(this.tubBlind > 0 ? 'tub' : this.wanted ? 'waiting' : 'coming'), 'info');
      return true;
    }
    this.asked = true;
    // He goes when the lead comes in (tickPass), not before: forty seconds on the sights is all he will sit.
    this.wanted = true;
    this.sfx('flock', undefined, -2);
    if (this.objectiveState('ask') === 'active') this.completeObjective('ask');
    this.sayLineOnce('m7.ask', 'm7.ask');
    this.sayLineOnce('m7.ask1', 'm7.ask', 1);
    return true;
  }

  private tickWing(dt: number): void {
    for (const a of this.allies) a.update(dt, this.gull, () => undefined);
    const w = this.gristle;
    if (w.away && !w.flying) {
      if (this.tubBlind <= 0 && !this.hit) {
        // He has just sat down.
        this.tubBlind = TUB_BLIND_S;
        this.toast(T('tub'), 'good');
        this.sayLineOnce('m7.tub', 'm7.tub');
        this.sayLineOnce('m7.tub1', 'm7.tub', 1);
      }
    }
    if (this.tubBlind > 0) {
      this.tubBlind -= dt;
      if (this.tubBlind <= 0 && !this.hit) {
        this.toast(T('tubOff'), 'warn');
        w.send([this.at(-(LIGHTER_OUT + 6), 8, 9), this.at(-(LIGHTER_OUT + 6), -40, 8), w.roost], undefined);
      }
    }
  }

  /** A point over her decks (her plan, and higher than 3 m over the water): where the hose reaches. */
  overHer(p: V3): boolean {
    const { x, z } = inCruiser(p.e, p.n);
    return Math.abs(z) <= HALF_LENGTH && Math.abs(x) <= deckHalfAt(z) + 0.4 && p.h - this.world.waterLevel > 3;
  }

  /** On her deck on its feet: what the boatswain's hose sweeps off (tickDeck), and what the prompt answers. */
  aboardHer(): boolean {
    return this.gull.mode === Mode.Ground && this.overHer(this.gull.pos);
  }

  /**
   * (seventh, X-1) The landing assist never chooses her deck while the ventilator is still to be hit: held at its
   * marker, {land} once put a stranger down by the tub, 2.5 s before the hose, 132 times in ten minutes.
   */
  refuseSpot(at: V3): boolean {
    return this.running && !this.hit && !this.fired && this.overHer(v3(at.e, at.n, at.h + 0.1));
  }

  /** On her deck on its feet: the boatswain's hose, after DECK_S. No incident; never into the water without wings. */
  private tickDeck(dt: number): void {
    const g = this.gull;
    const { x } = inCruiser(g.pos.e, g.pos.n);
    if (!this.aboardHer() || this.hit) {
      this.onDeck = 0;
      return;
    }
    if (this.onDeck === 0) this.aloud('drozdov', 'suspicious');
    this.onDeck += dt;
    if (this.onDeck < DECK_S) return;
    this.onDeck = 0;
    this.tally.swept++;
    const side = x < 0 ? -1 : 1;
    const c = Math.cos(CRUISER.heading);
    const s = Math.sin(CRUISER.heading);
    // Outboard, and up: it leaves on its wings.
    g.shove(v3(side * c * 7, -side * s * 7, 4.5));
    this.sfx('splash', g.pos, -2);
    this.toast(T('swept'), 'warn');
    this.aloud('drozdov', 'alarmed');
    this.sayLineOnce('m7.deck', 'm7.deck', 0, undefined, () => this.hit);
    if (this.tally.swept >= PASS_HELP.how && this.read) this.sayHow(true);
  }

  /** (seventh, X-1) The first tumble's landing lesson is not said on or about her: there a landing is what is hosed. */
  protected override tumbleTip(): boolean {
    return this.sightOf(this.gull.pos) === 'far';
  }

  /** One of her people says the next line of a tier aloud (a bubble over him, and the radio's log), in turn. */
  private aloud(who: CastId, tier: 'calm' | 'suspicious' | 'alarmed' | 'afterwards'): void {
    const lines = barks('m7', who, tier);
    const text = lines[this.talkN++ % lines.length]!;
    const n = this.npcs.find((p) => p.id === who);
    if (n) n.speech = { text, t: 3.2 };
    else this.say(tagOf(who), text, 3, 'flavour');
  }

  /** The ship's company's routine remarks, while nothing is happening: one every so often, to whoever is in earshot. */
  private tickTalk(dt: number): void {
    for (const n of this.sailors) if (n.speech && (n.speech.t -= dt) <= 0) n.speech = undefined;
    if (this.hit || this.sight === 'seen') return;
    this.talkT -= dt;
    if (this.talkT > 0) return;
    this.talkT = 11;
    const g = this.gull.pos;
    const near = this.sailors.filter((n) => ['sinitsyn', 'vorobyov', 'drozdov'].includes(n.id) && Math.hypot(n.pos.e - g.e, n.pos.n - g.n) < 70);
    if (!near.length) return;
    const n = near[this.talkN % near.length]!;
    this.aloud(n.id as CastId, this.sight === 'under' && n.id !== 'sinitsyn' ? 'suspicious' : 'calm');
  }

  // ------------------------------------------------------------------ the step

  protected override tick(dt: number): void {
    this.downFor = this.gull.isAirborne() ? 0 : this.downFor + dt;
    const g = this.gull;
    this.steam.pos = this.ventTop();
    this.tickWing(dt);
    this.tickWalkIn(dt);
    this.tickGuns(dt);
    this.tickPass(dt);
    this.tickDeck(dt);
    this.tickTalk(dt);
    this.tickHome(dt);
    this.tickEnd();
    if (this.hit || this.fired) return;
    const m = this.elapsed;
    const near = Math.hypot(g.pos.e - CRUISER.e, g.pos.n - CRUISER.n);
    if (g.isAirborne() && near < 520) this.sayOnceBeat('m7.wing', 3);
    else if (g.isAirborne() && m > 14 && this.radioQuiet()) this.sayOnceBeat('m7.skipper', 1);
    if (m >= TEA_S - 300 && m < TEA_S - 290) this.sayLineOnce('m7.five', 'm7.five');
    if (m >= TEA_S - 60) this.sayLineOnce('m7.one', 'm7.one');
    if (m >= TEA_S) this.practice();
  }

  /** A lesson of the way in: said once, and not at all if `moot` by the time the radio has room for it. */
  private lesson(id: string, moot: () => boolean): void {
    if (this.taught.has(id)) return;
    this.taught.add(id);
    this.sayLine(id, 0, undefined, () => moot() || this.hit || this.fired);
  }

  private sayOnceBeat(id: string, n: number): void {
    if (this.hasSaid(id)) return;
    for (let i = 0; i < n; i++) this.sayLineOnce(i === 0 ? id : `${id}:${i}`, id, i);
  }

  /** Eleven o'clock: tea has been drunk, and she fires her practice. The file is lost; nothing else is. */
  private practice(): void {
    if (this.fired) return;
    this.fired = true;
    for (const o of this.objectives) if (o.state === 'active' && !o.optional) this.setObjective(o.id, 'failed');
    this.sayLine('m7.compromised');
    this.sayLine('m7.compromised', 1);
    // A few of the light guns, towards the town: what the player sees of it before the sheet.
    for (let k = 0; k < 6; k++) {
      this.after(0.5 + k * 0.7, () => {
        const mnt = MOUNTS_37[(k * 3) % MOUNTS_37.length]!;
        const from = this.at(mnt.x, mnt.z, mnt.y + MOUNT37.tubH + 0.6);
        const dir = v3(-0.82 + 0.04 * k, 0.5, 0.26);
        const l = Math.hypot(dir.e, dir.n, dir.h);
        const d = v3(dir.e / l, dir.n / l, dir.h / l);
        this.garrison.shots.push({ t: this.elapsed, from, to: v3(from.e + d.e * 300, from.n + d.n * 300, from.h + d.h * 300), dir: d, on: 'sky', flight: 1.2 });
        this.sfx('tank_gun', from, -3, 1.2);
      });
    }
    this.compromise(7);
  }

  protected override onTargetHit(t: PoopTarget, p: Poop): void {
    if (t !== this.ventTarget || p.fromFlock || this.hit) return;
    this.hit = true;
    this.hitAt = this.elapsed;
    // (the lead) The tea is spoilt: its clock comes off the plate. It ran on over the way home, and inside its last two
    // minutes it made every line of the ending urgent (Mission.urgentMoment).
    this.deadline = undefined;
    this.hitPass = Math.max(1, this.tally.passes);
    if (this.missedOn === this.tally.passes && this.tally.missed > 0) this.tally.missed--;
    this.hitBlind = this.tubBlind > 0;
    this.onPass = false;
    this.steam.data = { on: true, since: this.elapsed };
    this.bursts.length = 0;
    this.completeObjective('vent');
    for (const id of ['bows', 'side']) if (this.objectiveState(id) !== 'done') this.setObjective(id, 'done');
    // A lead who knew the way and left him tapping: those orders were not done. He comes over all the same.
    for (const id of ['chips', 'code']) if (this.objectiveState(id) !== 'done') this.setObjective(id, 'failed');
    if (this.chips.state === ItemState.Held) this.beak = undefined;
    // (homeward) The way home: the cooks' gulls come off the mainmast after CHASE.delay (tickHome).
    this.setObjective('home', 'active');
    this.chaseAt = this.elapsed + CHASE.delay;
    if (this.objectiveState('clean') === 'active') this.completeObjective('clean');
    // (the lead) The Wing can no longer be asked (onSignal): an order that cannot be done leaves the bill. It stood there
    // all the way home, with its key beside it, and the key did nothing.
    if (this.objectiveState('ask') === 'active') this.setObjective('ask', 'hidden');
    this.toast(T('hit'), 'good');
    this.sfx('tea', this.ventTop(), 2);
    this.sfx('objective', undefined, -2);
    this.endN = 0;
    this.tickEnd();
  }

  /** (seventh, X-1) The last words, in turn (ENDING), each at its gate (homeward); then the sheet. */
  private tickEnd(): void {
    if (!this.hit || this.completed) return;
    const since = this.elapsed - this.hitAt;
    const L = ENDING.lines;
    const late = since > ENDING.cap - ENDING.sheet;
    if (!late && this.endN < L.length) {
      const l = L[this.endN]!;
      const gate = this.gateOpen(l.gate);
      if (gate === 'skip' || (l.away && this.homeAt >= 0)) {
        this.endN++;
        return;
      }
      if (gate === 'wait') return;
      // The first line at once; each after it when the one before is read, and not before its time.
      // (A line after colour waits for a quiet radio: colour is said only into one, and a line over it cuts it off.)
      const prev = L[this.endN - 1];
      const afterColour = !!prev && beat(prev.id).lines[prev.n]?.priority === 'flavour';
      if (since < l.at || (this.endN > 0 && (this.radioHeld > 0 || this.teachFree() > this.elapsed + ENDING.lead || (afterColour && !this.radioQuiet())))) return;
      if (l.id === 'm7.cease' && l.n === 0) this.toast(T('cease'), 'good');
      if (l.id === 'm7.lead' && l.n === 0 && this.gristle.away) this.gristle.send([this.at(-(LIGHTER_OUT + 6), 8, 9), this.at(-(LIGHTER_OUT + 6), -40, 8), this.gristle.roost], undefined);
      this.sayLine(l.id, l.n);
      this.endN++;
      return;
    }
    if (late && this.objectiveState('home') === 'active') this.setObjective('home', 'failed');
    if (late || (this.homeAt >= 0 && this.teachFree() <= this.elapsed + ENDING.lead)) this.completeMission(ENDING.sheet);
  }

  /** (homeward) Whether a last line's gate is open (ENDING), shut for now, or never to open ('skip'). */
  private gateOpen(gate: EndGate): 'open' | 'wait' | 'skip' {
    const over = this.chase === 'over';
    const at = (open: boolean, never = false): 'open' | 'wait' | 'skip' => (open ? 'open' : never ? 'skip' : 'wait');
    switch (gate) {
      case 'hit':
        return 'open';
      case 'chaseOn':
        return at(this.chased, over && !this.chased);
      case 'seen':
        return at(this.seenOff, over && !this.seenOff);
      case 'gaveUp':
        return at(over && this.gaveUpSaid, over && !this.gaveUpSaid);
      case 'chase':
        return at(over);
      case 'home':
        return at(this.homeAt >= 0);
      case 'baklanov':
        return at(this.homeAt >= 0 && this.bakLeg === 'aboard' && !this.baklanov.flying, this.homeAt >= 0 && this.elapsed - this.homeAt > ENDING.bakWait);
    }
  }

  // ------------------------------------------------------------------ the way home (homeward, D94)

  /** On the Dorothy May: on its feet or afloat, within HOME.reach of her middle and no higher than her wheelhouse. */
  isHome(): boolean {
    const g = this.gull;
    if (g.isAirborne() || g.mode === Mode.Tumble) return false;
    const d = M7.dorothy;
    return Math.hypot(g.pos.e - d.e, g.pos.n - d.n) <= HOME.reach && g.pos.h - this.world.waterLevel <= 0.95 + HOME.over;
  }

  /** Near her: over her plan, over the lane and the lighters, or close under her starboard side (her frame). */
  private nearHer(p: V3 = this.gull.pos): boolean {
    const { x, z } = inCruiser(p.e, p.n);
    if (Math.abs(z) > HALF_LENGTH + 4) return false;
    const zc = Math.max(-HALF_LENGTH, Math.min(HALF_LENGTH, z));
    return x < 0 ? -x <= Math.max(deckHalfAt(zc) + 3, z >= LIGHTERS[0]!.z0 - 4 && z <= LIGHTERS[2]!.z1 + 4 ? LIGHTER_OUT + 2 : 0) : x <= deckHalfAt(zc) + 3;
  }

  /** The marker home: off her side, abeam, while the gull is near her; then the Dorothy May's wheelhouse. */
  homeMark(): V3 {
    const g = this.gull.pos;
    if (!this.nearHer(g)) return { ...this.house };
    const { x, z } = inCruiser(g.e, g.n);
    const zc = Math.max(-HALF_LENGTH + 25, Math.min(HALF_LENGTH - 15, z));
    // Her port side, the way the lead came in, unless it is over her starboard half: her funnels and her bridge
    // are between (a pilot was held against the fore funnel for twenty seconds on its way to port).
    return x < 0.5 ? this.at(-(LIGHTER_OUT + HOME.offOut), zc, HOME.offY) : this.at(deckHalfAt(zc) + HOME.offOut, zc, HOME.offY);
  }

  /**
   * The cooks' gulls' floor at `p` (m over the water): CHASE.floor off her; over her plan and over the lane, her deck
   * and CHASE.overDeck (they go neither under her side nor under her booms).
   */
  chaseFloor(p: V3): number {
    const { x, z } = inCruiser(p.e, p.n);
    if (Math.abs(z) > HALF_LENGTH + 2) return CHASE.floor;
    const zc = Math.max(-HALF_LENGTH, Math.min(HALF_LENGTH, z));
    const over = Math.abs(x) <= deckHalfAt(zc) + 1;
    const lane = x < 0 && -x <= LIGHTER_OUT + 1 && z >= LIGHTERS[0]!.z0 - 2 && z <= LIGHTERS[2]!.z1 + 2;
    return over || lane ? Math.max(CHASE.floor, deckAt(zc) + CHASE.overDeck) : CHASE.floor;
  }

  /** The lead is where her gulls can reach it: in the air or on its feet, at or above their floor. */
  reachable(): boolean {
    const g = this.gull;
    if (g.mode === Mode.Tumble || g.mode === Mode.Water) return false;
    return g.pos.h - this.world.waterLevel >= this.chaseFloor(g.pos);
  }

  /** Baklanov was fed: the walk-in done (or skipped by a test of the run, which stands for it). */
  get fed(): boolean {
    return this.met;
  }

  private tickHome(dt: number): void {
    if (!this.hit || this.completed) return;
    const g = this.gull;
    const m = this.elapsed;
    const wl = this.world.waterLevel;
    if (this.homeAt < 0 && this.isHome()) {
      this.homeAt = m;
      this.completeObjective('home');
      if (this.chase === 'on') this.endChase('home');
      else if (this.chase === 'mast') this.chase = 'over';
    }
    if (this.chase === 'mast' && m >= this.chaseAt && this.homeAt < 0) this.startChase();
    if (this.chase === 'on') {
      const q = inCruiser(g.pos.e, g.pos.n);
      if (this.fed && this.bakLeg === 'at' && this.cooks.some((c) => dist3(c.pos, this.baklanov.pos) < CHASE.seeOff)) this.endChase('seen');
      else if (Math.hypot(q.x, Math.max(0, Math.abs(q.z) - HALF_LENGTH)) > GUNS.range) this.endChase('range');
      else if (m - this.chaseAt > CHASE.max) this.endChase('lunch');
    }
    if (this.chase === 'on') {
      const reach = this.reachable();
      const fly = Math.hypot(g.vel.e, g.vel.n) > 1 ? v3(g.vel.e / Math.hypot(g.vel.e, g.vel.n), g.vel.n / Math.hypot(g.vel.e, g.vel.n), 0) : v3(Math.sin(g.yaw), Math.cos(g.yaw), 0);
      this.cooks.forEach((c, k) => {
        const side = k === 0 ? 0 : CHASE.flank;
        const p = v3(g.pos.e + g.vel.e * CHASE.lead + fly.n * side, g.pos.n + g.vel.n * CHASE.lead - fly.e * side, g.pos.h + g.vel.h * CHASE.lead);
        const floor = wl + this.chaseFloor(p);
        if (c.cool > 0) p.h = Math.max(p.h, floor) + 5;
        else p.h = reach ? Math.max(p.h, floor) : floor + CHASE.hover;
        c.aim = p;
        if (c.cool <= 0 && reach && m - this.lastCuff >= CHASE.gap && dist3(c.pos, g.pos) < CHASE.reach) this.cuff(c);
      });
      // Baklanov, fed: up off the punt, along her port side outside the lighters to the ladder, then at her gulls.
      const b = this.baklanov;
      if (this.fed) {
        // (beats, Y-8) Not until he has finished the chips: the chase is felt for that long.
        if (this.bakLeg === 'punt' && m - this.chaseAt >= CHASE.bakAfter) {
          this.bakLeg = 'ladder';
          this.sayLine('m7.bakUp', 0);
        }
        if (this.bakLeg === 'ladder') {
          b.aim = this.at(-(LIGHTER_OUT + 5), LADDER.z0, 9);
          if (dist3(b.pos, b.aim) < 6) this.bakLeg = 'at';
        }
        if (this.bakLeg === 'at') {
          const near = this.cooks.reduce((a, c) => (dist3(c.pos, b.pos) < dist3(a.pos, b.pos) ? c : a));
          b.aim = { ...near.pos };
        }
      }
    }
    this.tickBaklanov();
    void dt;
  }

  private startChase(): void {
    this.chase = 'on';
    this.chased = true;
    this.chaseAt = this.elapsed;
    for (const c of this.cooks) c.vel = v3(0, 0, 2);
    this.sfx('squawk', this.cooks[0]!.pos, 0, 0.9);
    // The warning, urgent and at once; Kasha's cry takes its turn with the last words (ENDING).
    this.sayLine('m7.cooks', 1);
  }

  /** The chase is over: seen off by Baklanov, given up at her range or for lunch, or the lead home. */
  private endChase(why: 'seen' | 'range' | 'lunch' | 'home'): void {
    if (this.chase !== 'on') return;
    this.chase = 'over';
    this.chaseEnd = this.elapsed;
    if (why === 'seen') this.seenOff = true;
    else this.gaveUp = true;
    for (const c of this.cooks) {
      c.aim = undefined;
      c.send([v3(c.pos.e, c.pos.n, Math.max(c.pos.h, c.roost.h) + 3), v3(c.roost.e, c.roost.n, c.roost.h + 2), c.roost], undefined);
    }
    // Their words take their turn with the last words (ENDING).
    this.gaveUpSaid = why === 'range' || why === 'lunch';
  }

  /** Baklanov after the chase: with the lead, fed; or over by himself, left tapping. Aboard the Dorothy May at the end. */
  private tickBaklanov(): void {
    const b = this.baklanov;
    if (this.chase !== 'over' || this.bakLeg === 'aboard') return;
    const g = this.gull;
    const home = this.homeAt >= 0 || dist3(g.pos, this.house) < 25;
    if (this.fed && this.bakLeg !== 'punt' && !home) {
      // Escort: a little behind the lead and above it.
      this.bakLeg = 'escort';
      const l = Math.hypot(g.vel.e, g.vel.n) || 1;
      b.aim = v3(g.pos.e - (g.vel.e / l) * 4, g.pos.n - (g.vel.n / l) * 4, g.pos.h + 2.5);
      return;
    }
    if (!this.fed && !home && this.elapsed - this.chaseEnd < 3) return;
    // Over to the Dorothy May's wheelhouse, beside the lead.
    this.bakLeg = 'aboard';
    b.aim = undefined;
    const s = this.bakSit;
    b.send([v3(b.pos.e, b.pos.n, Math.max(b.pos.h, this.world.waterLevel + 4)), v3(s.e, s.n, s.h + 2.5), s], s);
  }

  /** A cuff from one of her gulls: a shove, a tumble if it is the second within CHASE.tumbleWithin. No rung; nothing dropped. */
  private cuff(c: ShipGull): void {
    const g = this.gull;
    const d = v3(g.pos.e - c.pos.e, g.pos.n - c.pos.n, 0);
    const l = Math.hypot(d.e, d.n) || 1;
    const away = v3(d.e / l, d.n / l, 0);
    const twice = this.elapsed - this.lastCuff < CHASE.tumbleWithin;
    this.tally.cuffed++;
    if (twice && g.mode === Mode.Air) {
      this.tally.cuffTumbles++;
      g.knock(away, 5);
    } else g.shove(v3(away.e * CHASE.push, away.n * CHASE.push, g.mode === Mode.Air ? -2.5 : 3));
    this.lastCuff = this.elapsed;
    c.cool = CHASE.cool;
    c.cuffedAt = this.elapsed;
    this.sfx('squawk', g.pos, -2, 1.15);
    this.sfx('feathers', g.pos, -6);
    this.toast(T('cuffed'), 'warn');
    this.sayLineOnce('m7.cuffed', 'm7.cuffed', 0, undefined, () => this.chase !== 'on' || !this.reachable());
    if (this.tally.cuffed > 1) this.sayLine('m7.cuff', (this.tally.cuffed - 2) % beat('m7.cuff').lines.length);
  }

  /** (latefiles) How long the gull has been on its feet or afloat (s). */
  private downFor = 0;

  /**
   * (latefiles) The file's moment: the ventilator, and what came up it. The gull that did it is past the funnel and going
   * for the water with her own gulls behind it, and never sees it; the print is taken for it.
   */
  override moment(): Moment {
    const at = this.ventTop();
    return {
      at: v3(at.e, at.n, at.h + 2.2),
      // From off her port quarter, over the lighters: the after funnel's foot, the tub, the steam.
      from: CRUISER.heading + Math.PI + 0.9,
      frame: 11,
      dist: 24,
      up: 7,
      stage: [{ who: { prop: 'steam' }, pos: { ...at }, yaw: 0, data: { on: true, since: 0 } }],
    };
  }
  override momentDue(): boolean {
    return this.hit && !this.completed && this.elapsed - this.hitAt > PRINT_AFTER_S;
  }
  override momentKept(): boolean {
    return this.hit;
  }

  /** (homeward) What the screen names on the way home. */
  homeKey(): HomeKey | undefined {
    if (!this.running || !this.hit || this.completed || this.homeAt >= 0) return undefined;
    const g = this.gull;
    if (g.mode === Mode.Tumble) return undefined;
    // (latefiles) A gull told to fly low touches the water and is off again: under a second and a half of it is not news
    // (the plate went to and fro between two lines eight times in seventeen seconds).
    if (!g.isAirborne() && this.downFor > DOWN_S) return 'up';
    const near = this.nearHer();
    if (this.chase === 'over') return near ? 'offAfter' : Math.hypot(g.pos.e - this.house.e, g.pos.n - this.house.n) > HOME.landM ? 'fly' : 'land';
    if (near) return 'off';
    return !this.reachable() && this.fed && !this.seenOff && this.bakLeg !== 'punt' ? 'lowBak' : 'low';
  }

  /** A drop that lands aboard her near the ventilator and not in it. */
  protected override onSplat(at: V3): void {
    if (this.hit || this.fired) return;
    const { x, z } = inCruiser(at.e, at.n);
    const y = at.h - this.world.waterLevel;
    if (y < 3 || Math.hypot(x - GALLEY_VENT.x, z - GALLEY_VENT.z) > 16) return;
    const n = this.tally.deck++;
    this.toast(T('deck'), 'warn');
    this.say(tagOf('mother'), M7_STORY.radio.find((b) => b.id === 'm7.miss')!.lines[n % 3]!.text, 4, 'normal', () => this.hit);
    this.aloud('drozdov', 'afterwards');
  }

  // ------------------------------------------------------------------ HUD

  override cue(): { text: string; live: boolean } | undefined {
    if (this.running && !this.completed && this.hit && this.chase === 'on')
      return this.reachable() ? { text: 'CHASED: her gulls. Get under seven metres', live: true } : { text: 'Her gulls, overhead: they will not come lower', live: false };
    if (!this.running || this.completed || this.hit || this.fired) return undefined;
    switch (this.sight) {
      case 'seen': {
        const left = this.layNow() - this.seenFor;
        return { text: left > 0 ? `SEEN: chalk in ${Math.max(1, Math.ceil(left))} s` : 'SEEN: under fire', live: true };
      }
      case 'ahead':
        return { text: 'Unseen: dead ahead of her, low', live: false };
      case 'under':
        return { text: 'Unseen: under her side', live: false };
      default:
        return undefined;
    }
  }

  override prompt(): string {
    const home = this.homeKey();
    if (home) return HOME_PROMPT[home];
    if (!this.running || this.hit || this.fired) return super.prompt();
    const g = this.gull;
    if (!this.read && !this.beak && this.atPunt()) return this.met ? 'His signal again: {interact}.' : super.prompt();
    if (this.read && !this.walkInSkipped && !this.cameUnder && this.atPunt()) return 'Go: {flap}. Down her port side, below her deck, inside the lighters.';
    const vent = this.ventKey();
    if (vent) return VENT_PROMPT[vent];
    if (g.isAirborne()) {
      // (latefiles) In the lane already and over her deck edge: how far down, not "get under her side".
      if (this.sight === 'seen' && this.read && this.inLane()) return LANE_SEEN;
      if (this.sight === 'seen') return this.read ? 'Seen. Get low, dead ahead of her, or under her side.' : 'Seen. Get low, and dead ahead of her.';
      if (!this.read) return this.sight === 'ahead' && this.beak === this.chips && !this.dropInRange(this.chips) ? 'Under seven metres, her stem dead ahead. The punt is under her bows: hold {land} at the marker.' : super.prompt();
      if (this.inLane()) {
        const { z } = inCruiser(g.pos.e, g.pos.n);
        if (z < LADDER.z0 - 6) return 'Stay below her deck, under the booms. Climb at the ladder.';
      }
      if (this.sight === 'ahead') return 'Keep her stem dead ahead, under seven metres. Then down her port side.';
      // (seventh, X-1) The way in known, and nothing else on the screen: where to go next, by where the gull is.
      if (this.sight === 'under') return inCruiser(g.pos.e, g.pos.n).x < 0 ? 'Fly aft along her port side, below her deck, to the ladder.' : 'Fly forward under her side, round her bows low, to her port side.';
      if (this.sight === 'far' && !this.completed) return 'Fly in to her bows, low. Dead ahead of her, nothing fires.';
    }
    return super.prompt();
  }

  /**
   * (seventh, X-1) What the screen names at the ventilator, from the hose's own test and the drop's: on her deck, get off
   * it ('deck'); at the ladder in the lane, climb ('climb'); over her near the ventilator on the wing, fly over it
   * ('over') and, when a drop let go a reaction's time from now would go down it, let go ('now'). None elsewhere.
   * Every one of them begins with the thing to do, and none names {land}.
   */
  ventKey(): VentKey | undefined {
    if (!this.running || this.hit || this.fired) return undefined;
    const g = this.gull;
    if (this.aboardHer()) return this.read && this.objectiveState('vent') === 'active' ? 'deck' : 'deckOff';
    if (!this.read || this.objectiveState('vent') !== 'active' || (g.mode !== Mode.Air && g.mode !== Mode.Snap)) return undefined;
    const q = inCruiser(g.pos.e, g.pos.n);
    const y = g.pos.h - this.world.waterLevel;
    if (this.inLane() && q.z >= LADDER.z0 - 6) return this.nowDrop() ? 'now' : 'climb';
    const near = Math.hypot(q.x - GALLEY_VENT.x, q.z - GALLEY_VENT.z) < VENT_NEAR_M;
    if (near && y > deckAt(Math.max(-HALF_LENGTH, Math.min(HALF_LENGTH, q.z))) - GUNS.below) return this.nowDrop() ? 'now' : 'over';
    return undefined;
  }

  /** A drop let go NOW.lead s from now would go down the ventilator (held NOW.hold s once it would). Once a step. */
  nowDrop(): boolean {
    const t = this.elapsed;
    if (this.nowMemo.t === t) return this.nowMemo.now;
    let now = t < this.nowUntil;
    if (!now && this.gull.payload > 0) {
      const p = this.dropPrediction(NOW.lead);
      if (p?.onTarget) {
        this.nowUntil = t + NOW.hold;
        now = true;
      }
    }
    this.nowMemo = { t, now };
    return now;
  }

  override dropHelp(): boolean {
    return (this.tally.missed >= PASS_HELP.ring || this.tally.swept >= PASS_HELP.ringSwept) && !this.hit;
  }

  override primaryDone(): boolean {
    return this.hit;
  }

  protected override resultLines(): [string, number][] {
    const first = this.hit && this.hitPass === 1;
    const left = this.hit ? TEA_S - this.hitAt : 0;
    return [
      ['One in the samovar', this.hit ? 600 : 0],
      ['A signal from a gull, read', this.read && !this.walkInSkipped ? 100 : 0],
      ['First pass', first ? 250 : 0],
      ['Nobody on the gun tub', this.hit && !this.hitBlind ? 200 : 0],
      ['Returned the colour he went out', this.hit && this.tally.chalked === 0 ? 200 : 0],
      ['Home to the Dorothy May', this.homeAt >= 0 ? 100 : 0],
      [`Tea was ${Math.floor(left / 60)} min ${Math.floor(left % 60)} s away`, this.hit ? Math.min(150, Math.round(left / 4)) : 0],
    ];
  }

  override gradeBands(): GradeBand[] {
    return [
      [1900, 'A+', 'Distinguished Gull Cross (Unofficial)'],
      [1500, 'A', 'Exemplary'],
      [1100, 'B', 'Satisfactory'],
      [800, 'C', 'Adequate, with Chalk'],
      [0, 'D', 'Under Review'],
    ];
  }

  protected override remarks(): string[] {
    const r = M7_STORY.committee.filter((c) => c.when === 'Always.').map((c) => c.text);
    if (this.hit) r.push(remark('m7', 'The samovar was hit.'));
    if (this.asked) r.push(remark('m7', 'The Wing was asked.'));
    if (this.read && !this.walkInSkipped) r.push(remark('m7', 'The signal was read.'));
    if (this.seenOff) r.push(remark('m7', 'Baklanov saw her gulls off.'));
    return r;
  }

  /** The citations and reprimands this run has earned (story/m7.ts `personnel`), for the awards' rules. */
  earned(): string[] {
    const out: string[] = [];
    const add = (id: string, yes: boolean) => {
      if (yes) out.push(`m7.${id}`);
    };
    add('tea', this.hit);
    add('first', this.hit && this.hitPass === 1);
    add('unassisted', this.hit && !this.hitBlind);
    add('asked', this.asked);
    add('unsignalled', this.unasked);
    add('clean', this.hit && this.tally.chalked === 0);
    add('early', this.hit && this.hitAt < TEA_S - 300);
    add('chalked', this.tally.chalked > 2);
    add('deck', this.tally.swept > 0);
    add('walkin', this.read && !this.walkInSkipped);
    add('ownwork', this.read && !this.walkInSkipped && this.decoder.helped === 0);
    return out;
  }

  override debriefText(): string {
    if (this.outcome === 'compromised') return M7_STORY.debrief.compromised;
    const base = this.unasked ? M7_STORY.debrief.alt![0]!.text : M7_STORY.debrief.standard;
    // The gull from under her bows comes over either way: asked, or left tapping.
    return this.walkInSkipped ? base : `${base} ${M7_STORY.debrief.alt![this.read ? 1 : 2]!.text}`;
  }
}

/** How far ahead of the cruiser's stem the Dorothy May lies (m), and how far to port of her line. */
export const DOROTHY_AHEAD_M = 300;
const DOROTHY_AT = cruiserAt(-20, -(HALF_LENGTH + DOROTHY_AHEAD_M));

/**
 * File 7's fixed places. The Dorothy May has dropped down from File 6's buoy off the castle steps (from where the
 * castle's headland hides the Range) and lies at anchor between the castles, dead ahead of the cruiser and head to the
 * ebb as she is: the one bearing on which no gun bears, and beyond their range. Mr Tozer chose it.
 */
export const M7 = {
  dorothy: { e: DOROTHY_AT.e, n: DOROTHY_AT.n, yaw: CRUISER.heading - 2 * Math.PI + 0.06 },
} as const;

/** A solid of the file's own, for tests: every one the lane holds. */
export function laneSolids(m: Mission7): Solid[] {
  return m.props.filter((p) => ['lighter', 'boat_boom', 'whaler', 'paint_stage', 'ship_ladder'].includes(p.kind)).flatMap((p) => (p.solids ?? []).map((s) => s.solid));
}
