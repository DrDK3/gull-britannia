/**
 * Mission 4 — Watch Your Steppe. Sandquay, below the College, at dusk.
 *
 * S-197, an elderly German-built submarine, lies against the fuel jetty at Sandquay taking on stores: twenty-four
 * crates, passed along the jetty by a chain of six soldiers and handed down her forward hatch by Pte Borovsky, who
 * counts them aloud. In her wireless office is the cipher machine. Take one of its wheels (heavy: walk it), spoil the
 * direction-finder's log if you can, and bring the wheel to Mrs Wimbush on the hotel roof before the last crate goes
 * down and the hatch is shut for the Marshal. The level brief is docs/story/missions/m4.md.
 *
 * What makes it File 4:
 * - A roofed interior (enclosure.ts): six compartments, a ramp up to the loading hatch, the conning tower's shaft. Under
 *   the deckhead {flap} is a hop; the air is still; the floor is below the waterline, and dry.
 * - Steel carries sound: walking on the deck plates is heard at 6 m (on tiptoe, 2), a landing on them at 6, flapping
 *   inside at 20, a dropped wheel at 30. Michman Golubev, listening at his set, hears twice as far. Pipe runs, hammocks,
 *   tables and crates are quiet, and nobody looks up: submariners look down, for their shins.
 * - The captain who will not see: when Capt. Chaikin sees the gull below decks he decides it is not there, and every
 *   man within ten metres of him takes his lead for ten seconds (a question mark, never an alarm). Not if the gull is
 *   carrying something, has just made a noise, or the alarm is up.
 * - The clock is the stores (m4watch.ts): a crate every twenty seconds, Borovsky turning his back on the hatch to take
 *   each one; the Marshal on the casing near the end; the hatch shut after the last.
 *
 * The middle (agent middles; docs/story/missions/middles.md): Golubev does not leave his set tonight, and a cipher
 * wheel lifting off its spindle is a click in steel he hears from his set (HEARD.lift, twice for his ears). From the
 * pipe over his desk, a drop on his log has him take it aft to the captain at arm's length (takeLogAft): that is the
 * window. The samovar and the lever still empty the office.
 *
 * The ways in, each found by watching: with the stores, down the hatch while Borovsky turns; down the conning tower,
 * past a captain who declines to see; overhead, along the pipes; the samovar, which takes everybody aft; and the lever
 * marked ALARM, which takes everybody up on deck in their vests.
 *
 * Positions are metres east and north of the RDYC; inside the boat, in her own frame (m4boat.ts).
 */
import { HEAT } from './alert';
import { JUST_A_GULL, type Conspicuousness } from './conspicuous';
import { windOf } from './flight/wind';
import { Guard, GuardState, SUSPICIOUS_AT, type GuardStateId } from './guard';
import { Mode, RADIUS, STANDARD_PROFILE, type Perch } from './gull';
import { ItemState, type Item } from './items';
import { buildEnclosure } from './enclosure';
import { BRIDGE, CEIL, COMPARTMENTS, DECK, FITTINGS, FLOOR, FRAME, HATCH, INSIDE, JETTY, LAMP, LINK, M4_WATER, PIPES, PLAN, PLANK, RAMP, SHAFT, SPOT, STORES, hullPieces, type CompartmentId } from './m4boat';
import { LETTER_AT, M4Watch } from './m4watch';
import { Mission, type DropPoint, type GradeBand, type MissionConditions, type PoopTarget, type Prop } from './mission';
import { AllyGull } from './parade';
import { APPROACHES, type Approach } from './scoring';
import { M4_STORY, beat, fill, objectiveText, perch, pool, toast, type CastId } from './story';
import { dist, dist2d, v3, type Room, type V3, type World } from './world';
import { KITE_LESSON, type Lesson } from './coach';

const PI = Math.PI;

/**
 * Sunday 11 June 1967, 21.10 British Summer Time (20.10 UTC). Spring tides: the evening's high water about 20.30 BST,
 * put at 4.9 m above chart datum (an estimate from the moon, not a 1967 tide table: SOURCES.md), so the water is
 * still near the top at the start and falls a hand's breadth by the end. Sunset 21.29: dusk going to lamplight. A
 * westerly of 16 to 18 knots with marked gusts (the bible's "Wind by file"): the level that teaches kiting.
 */
export const M4_CONDITIONS: MissionConditions = {
  // The sky is set twenty-five minutes earlier than the fiction's 21.10 (the HUD's clock): at 21.10 the sun is so low
  // that the town is too dark to fly in. This way the file opens in a low gold light and darkens as it goes.
  startTime: '1967-06-11T19:45:00Z',
  windKn: 17,
  windFromDeg: 270,
  hwTime: '1967-06-11T19:30:00Z',
  hwHeightM: 4.9,
  lwHeightM: 0.4,
  sky: 'fair',
  // The low gold of a June evening, and the windows lit (drawing only).
  evening: 1,
};
/** How gusty File 4's wind is (flight/wind.ts): marked. */
export const M4_GUST = 0.3;

export { M4_WATER };

/**
 * Steel carries sound (m): feet on the plates, on tiptoe, a landing on them (with {land} held, a soft one), wings
 * inside, a dropped wheel; (middles) a wheel lifted off the machine's spindle, a click Golubev at his set hears (the
 * machine is 2.4 m from him, and he hears twice as far).
 */
export const HEARD = { step: 6, tiptoe: 1.4, landing: 6, softLanding: 2.5, wings: 20, wheel: 30, lift: 1.4 } as const;
/** Golubev at his set, listening with his eyes shut, hears this much further; and sees only this close. */
export const GOLUBEV_EARS = 2;
export const EYES_SHUT = 1.6;
/** The captain's lead: how near him the men take it, and for how long (m, s); a noise this recent voids it (s). */
export const LEAD = { range: 10, time: 10, afterNoise: 3 } as const;
/** Questions within this many seconds of the last are one incident on the alert ladder (s). */
export const QUESTION_SPELL = 4;
/** Feet this far above the plates are overhead, where nobody looks (m). */
export const OVERHEAD = 1.15;

/**
 * (wayin) The way in, watched first: the perches outside Borovsky's eye from which the hatch is watched. The order's
 * marker is on the jetty's lamp until the gull has perched on one of them (or tagged him); then it is on the hatch.
 */
export const WATCH_PERCHES: readonly string[] = ['lamp', 'bow', 'crates'];
/**
 * (wayin) "Go" at the hatch only while Borovsky's back has this long left (s): from a perch, the take-off and the glide
 * down onto the ramp (about 2.1 s from the lamp) and a step onto the pipe run before he can see down the hatch; in the
 * air, the glide; on the way out with the wheel, the walk up the ramp and off the casing's port side (about 3 s).
 */
export const IN_GO = 2.5;
export const IN_GO_AIR = 1.6;
export const OUT_GO = 3.2;
/** (wayin) Where the pipe run ends beside the crate ramp, along the boat (m); and its middle, across. */
export const PIPE_END_A = 18.75;
/**
 * (wayin) On the way out, where the gull waits on the pipe run for Borovsky's back (a, m): aft of the hatch's opening,
 * under the casing, where his eye down the hatch does not reach (at the pipe's end, beside the ramp, it does).
 */
export const OUT_WAIT_A = 16.2;
const PIPE_MID_C = (PIPES.c0 + PIPES.c1) / 2;
/** (wayin) Over the desk: this close along the pipe to the log, a drop lands on it (m). */
export const OVER_DESK = 0.25;
/** The sheet waits for the file's last lines to be read, this long after the wheel is home at most (seconds). */
export const LAST_WORDS_S = 23;
/** (wayin) Out in the river with the wheel, past her bow: this far forward a flight to Mrs Wimbush keeps out of every
 * man's ears on deck (a, m: 18 m off Borovsky's hatch on the line to her roof). (walkout) 47, not 40: the gull with the
 * wheel turns wide on the wing, and from 40 its turn for the roof came back over her bow within 12 m of the hatch, where
 * the wheel's clatter is heard (2 of the stranger's 20 starts, once its way out was longer by Ilyin's letter). */
export const PADDLE_TO_A = 47;
/** (wayin) Afloat, this far out from her side (|c|, m) is beyond Borovsky's eye at the hatch (10 m). */
export const PADDLE_OUT_C = 13;

/**
 * (walkout, D109) On the way out the pipe run passes over the mess table, where Matros Ilyin writes home. With the wheel
 * on the pipe this close along to him (m), he looks up at the gull unless he is sealing his letter, after it has been
 * there this long (s): a question, one rung. The gull waits on the pipe at LETTER_WAIT_A (in the wardroom, short of
 * the crew space), and is told to go while he has LETTER_GO seconds of sealing left: the walk over him at the wheel's
 * pace, 2 m/s, is about 4.2 s.
 */
export const LETTER_SEES = 3.2;
export const LETTER_LOOK_S = 0.3;
export const LETTER_WAIT_A = 3.2;
export const LETTER_GO = 5.6;

/** (wayin) The screen's way in and out, as File 1's plan: wait or go at the hatch, and the pipe run between. */
export type WayKey =
  | 'inWait'
  | 'inSeen'
  | 'inGo'
  | 'inGoAir'
  | 'wayPipes'
  | 'wayAlong'
  | 'letterAlong'
  | 'letterWait'
  | 'letterChoice'
  | 'letterAsked'
  | 'letterGo'
  | 'letterBack'
  | 'letterOn'
  | 'outAlong'
  | 'outWait'
  | 'outSeen'
  | 'outBack'
  | 'outOn'
  | 'outGo'
  | 'outPort'
  | 'outPaddle'
  | 'outAway';

/** File 4's hop lesson, and the same lesson where the next thing is a walk along the deck to the wheel. */
const HOP_TEXT = 'Under the deckhead {flap} is a hop. Face a ledge to hop up onto it.';
const HOP_FAR = 'The wheel is aft, in the wireless office: walk there with {forward}. Under the deckhead {flap} is a hop.';
/** Where the gull starts: this far east of Mrs Wimbush's point (m), near the roof's parapet over the quay. */
export const M4_EDGE = 3.2;

/** Where things are in the town (e, n). Heights come from the world or from the boat. */
export const M4 = {
  /** The hotel at Sandquay (the officers' mess), its flat roof: Mrs Wimbush waits at its east edge. */
  roof: { e: -305.5, n: 1150 },
  /** Where the Marshal and the Colonel set out from, down the marina's pontoon, and where they wait until then. */
  pontoon: [
    { e: -282.1, n: 1168.5 },
    { e: -245.6, n: 1186.8 },
    { e: -235.9, n: 1165.6 },
  ],
  college: { e: -752, n: 1009 },
  /** Ambient gulls on the marina's pontoons and on the hotel's roof. */
  loafers: [
    { e: -262, n: 1178 },
    { e: -268.5, n: 1174.6 },
    { e: -300, n: 1135 },
  ],
};

/** File 4's words (story/m4.ts) by name. */
const P = (id: string) => perch('m4', id);
const O = (id: string) => objectiveText('m4', id);

/** Who says a beat's lines aloud in the scene: the cast's id to the game's. */
const SPEAKER_IDS: Partial<Record<CastId, string>> = { borovsky: 'borovsky', chaikin: 'chaikin', golubev: 'golubev', marshal: 'marshal', grushkov: 'grushkov', crew: 'rating1', krull: 'krull' };

/** How near dark File 4's evening is for an aircraft's lights (they are lit over 0.25: src/gull/view/jetsView.ts). */
export const EVENING_LIGHTS = 0.45;

export class Mission4 extends Mission {
  /** The boat, its jetty, the stores and the bucket (props); the boat's rooms. */
  boat!: Prop;
  jetty!: Prop;
  bucket!: Prop;
  rooms: Room[] = [];
  /** The wheel, the bearing log (a target), the supper. */
  wheel!: Item;
  potato!: Item;
  crust!: Item;
  logTarget!: PoopTarget;
  roof!: DropPoint;
  roofPerch!: Perch;
  wimbush!: AllyGull;
  nelson!: AllyGull;
  /** The crew, the stores, the clock, the Marshal (m4watch.ts). */
  watch!: M4Watch;
  /** The lid over the loading hatch, once it is shut, and the bridge hatch's. */
  private hatchLid?: ReturnType<Mission['box']>;
  private bridgeLid?: ReturnType<Mission['box']>;

  /** Been aboard; the wheel taken; delivered; before the Marshal reached the casing. */
  aboardEver = false;
  /** (wayin) Has watched the hatch from outside his eye (a watching perch, or Borovsky tagged): the marker goes to it. */
  watchedHatch = false;
  /** (wayin) The jetty's lamp: the first place the marker leads. */
  lampPerch!: Perch;
  /** (wayin) The crate ramp, inside the hatch. */
  rampPerch!: Perch;
  delivered = false;
  deliveredEarly = false;
  /** When the wheel came home (-1 before). */
  deliveredAt = -1;

  /** (W-12) Once the thing is home the file's last words are its own: no colour that was waiting is said. */
  protected override keptOpen(): boolean {
    return !this.delivered;
  }
  logSpoiled = false;
  /**
   * (the lead, B-41) The log is spoilt and he has not seen it: the drop landed while he was looking for a noise, or
   * aft for the tea or the alarm. He takes it aft when he is next at his set, calm (tick). Before, such a drop spoilt
   * the log and sent nobody anywhere, and the screen said he was "back at his set".
   */
  logUnseen = false;
  supperDone = false;
  /** A man of the crew has raised the alarm about a bird (Alert): they have admitted it. */
  admitted = false;
  /** Times the crew heard the plates; Golubev heard them. */
  platesHeard = 0;
  heardByGolubev = false;
  /** Flapped with the wheel while aboard (Mrs Wimbush disapproves). */
  flappedWithWheel = false;
  /** The diversions: the samovar knocked over, the lever pulled (and when). */
  samovarKnocked = false;
  alarmPulled = false;
  alarmAt = -1;
  /** Put out on the quay in a potato bucket. */
  inBucket = false;
  /** Times the captain has declined to see the gull. */
  denials = 0;
  /** Seconds kiting so far; hops under the deckhead; tiptoed (s). */
  kited = 0;
  hops = 0;
  tiptoed = 0;
  /** The last noise the gull made aboard (mission time). */
  lastNoise = -100;
  private readonly leadUntil = new Map<Guard, number>();
  private readonly beatsPlayed = new Set<string>();
  private footT = 0;
  private lastQuestion = -100;
  private lastSpotted = -100;
  private wingT = 0;
  private wheelWas: number = ItemState.Placed;
  /** (walkout) Seconds over Ilyin's letter while he would look up; when he last did (mission time); how often. */
  private letterOver = 0;
  letterLookedAt = -100;
  letterLooks = 0;
  private heavyOn = false;

  /** File 4's lessons (coach.ts): each new verb or rule, one sentence, when it first matters. */
  readonly lessons: Lesson[] = [
    // (Kiting is coach.ts's own lesson, KITE_LESSON: offered here because the wind allows it.)
    {
      id: 'hatch',
      pressing: true,
      optional: true,
      // (wayin) Until the hatch has been watched from the lamp (the marker's first place): after that the plan says when.
      when: (m) => (m as Mission4).nearBoat(30) && !(m as Mission4).aboardEver && !(m as Mission4).watchedHatch,
      text: 'Borovsky turns his back on the hatch to take each crate. Watch him from her bow first.',
      done: (m) => (m as Mission4).aboardEver || (m as Mission4).watchedHatch,
    },
    {
      id: 'hop',
      pressing: true,
      optional: true,
      // With the wheel in reach the snatch is the prompt, not the lesson.
      // (middles) Nor on the pipes, where the plan's line is the one to read.
      // (wayin) Nor while the way's own line names the thing to do (on the ramp, the pipe run).
      when: (m) => (m as Mission4).aboard() && m.gull.mode === Mode.Ground && !(m as Mission4).overhead() && !(!m.beak && m.findGrabbable() === (m as Mission4).wheel) && !(m as Mission4).wayKey(),
      // (lastfiles) Down the ramp with an empty beak, the way to the wheel is a walk: the lesson said only {flap}, and a
      // stranger on the ramp pressed it for two minutes, 24 m from the wheel.
      // (wayin) And only to a gull already down on the plates: on the ramp the next thing is the pipe run.
      text: (m) => ((m as Mission4).walkToWheel() && (m as Mission4).onPlates() ? HOP_FAR : HOP_TEXT),
      done: (m) => (m as Mission4).hops >= 2,
    },
    {
      id: 'tiptoe',
      pressing: true,
      optional: true,
      when: (m) => (m as Mission4).onPlates() && m.gull.speed() > 0.3,
      text: 'The deck plates ring. Hold {land} as you walk to tiptoe.',
      done: (m) => (m as Mission4).tiptoed > 2,
    },
    {
      id: 'heavy',
      optional: true,
      // (wayin, after D51) Not over the way out's own line, which names the thing to do with it now.
      when: (m) => !!m.beak?.heavy && !(m as Mission4).wayKey(),
      text: 'Heavy: walk it, or hop. Flying with it is slow, and loud.',
      done: (_m, s) => s.shown > 8,
    },
    // (wayin) Kiting, as everywhere the wind allows it, but not over the plan at the hatch ("go" in the air).
    { ...KITE_LESSON, when: (m) => KITE_LESSON.when!(m) && !(m as Mission4).wayKey() },
  ];

  constructor(world: World, seed = 1967) {
    super(world, seed);
    // A westerly, 17 knots, with marked gusts: lift on the hill below the College and a lee under it.
    world.setWind(windOf(M4_CONDITIONS, seed, M4_GUST));
  }

  /** What the perches are there to watch (Mission.perchLooks): the gull turns to it as it settles. */
  protected override perchLooks(): Record<string, V3 | undefined> {
    const hatch = this.chestOf('borovsky');
    return {
      // S-197's bridge, over the hotel's own roof.
      roof: v3(-222, 1178.5, this.world.waterLevel + 6.5),
      bow: hatch,
      lamp: hatch,
      crates: hatch,
    };
  }

  protected setup(): void {
    this.id = 'm4';
    this.alarmedBeat = 'm4.alarmed';
    this.lunchExpected = false;
    this.title = M4_STORY.title;
    this.parTime = 420;
    const W = this.world;

    // Mrs Wimbush on the hotel's roof, and the gull beside her: the drop.
    const roofTop = W.highestNear(M4.roof.e, M4.roof.n, 1.2);
    const toBoat = FRAME.at(SPOT.hatch.a, SPOT.hatch.c);
    // The gull at the roof's east edge, on the boat's side of her (review 3, T-1: from beside her, in the middle of the
    // roof, the first sight was a dark flat roof with S-197 a grey bar beyond it). Her point is kept (sandquay67.test).
    const spawnAt = W.standOn(roofTop.e + M4_EDGE, roofTop.n + 0.4, roofTop.h);
    this.spawnGull(v3(spawnAt.e, spawnAt.n, roofTop.h + 0.35), Math.atan2(toBoat.e - spawnAt.e, toBoat.n - spawnAt.n));
    // The first sight, held into the first second: low behind the gull at the roof's edge, a longer lens bringing S-197
    // alongside the jetty up into the middle of the picture, the gull large and right of the middle (review 3, T-1;
    // tools/frontdoor2/gate.ts).
    this.gateView = { toward: { e: -222, n: 1165 }, dist: 2.8, up: 0.7, pitchDeg: 7, side: 0.9, fov: 55, hold: true };
    this.roof = this.addDrop('roof', v3(roofTop.e, roofTop.n, roofTop.h + 0.05), 'Mrs Wimbush', ['wheel', 'food'], 'nest', 2.4);
    this.roofPerch = this.addPerch('roof', roofTop, P('roof').name, P('roof').hint);
    this.wimbush = new AllyGull('Mrs Wimbush', v3(roofTop.e + 0.7, roofTop.n - 0.5, roofTop.h + 0.25), { x: 0, y: 0, z: 0 }, this.rng);
    this.wimbush.yaw = Math.atan2(toBoat.e - roofTop.e, toBoat.n - roofTop.n);
    this.allies.push(this.wimbush);

    this.buildBoat();
    this.buildJetty();

    // The wheel on the machine, the bearing log on the desk, the potatoes in tube three, a crust in the galley.
    const wh = this.inside(SPOT.wheel, SPOT.wheel.h);
    this.wheel = this.addItem('wheel', wh, FRAME.yaw + PI / 2, 'the cipher machine');
    this.potato = this.addItem('potato', this.inside(SPOT.potato, SPOT.potato.h), 0.6, 'tube three');
    this.crust = this.addItem('crust', this.inside(SPOT.crust, SPOT.crust.h), 1.1, 'the galley');
    const log = this.inside(SPOT.log, SPOT.log.h);
    this.logTarget = this.addTarget({ kind: 'thing', radius: 0.4, pos: () => log, active: () => !this.logSpoiled, owner: { id: 'log' } });

    // Old Nelson on the bridge's rail, reading the stencils.
    const nr = this.inside(SPOT.bridgeRail, BRIDGE + 1.05 + 0.25);
    this.nelson = new AllyGull('Old Nelson', nr, { x: 0, y: 0, z: 0 }, this.rng);
    this.nelson.yaw = FRAME.yaw;
    this.allies.push(this.nelson);

    // Everybody: the crew, the stores, the Marshal (m4watch.ts).
    this.watch = new M4Watch(this);
    this.director = this.watch;
    this.addGulls();

    // Objectives, in the story's order.
    const hatch = this.inside(SPOT.hatch, DECK);
    // (wayin) First her bow, to watch the hatch from outside Borovsky's eye; then the hatch.
    const bow = this.perches.find((p) => p.id === 'bow')!.pos;
    this.addObjective('aboard', O('aboard'), () => (this.watchedHatch ? hatch : bow));
    this.addObjective('scout', O('scout'), () => this.watch.golubev.headPosition(), true, 'hidden');
    // (middles) Out of the boat again with the wheel still on its machine, the marker is on the way in, the hatch: on
    // the wheel itself it stood over the casing, and a stranger landed on the deck above it for two minutes.
    // (wayin) Aboard, the way to it first: the pipe run beside the ramp, then along it to the office (wayMarker).
    this.addObjective('wheel', O('wheel'), () => (this.wheel.state !== ItemState.Placed ? undefined : this.aboard() ? (this.wayMarker() ?? this.teaMarker() ?? this.wheel.pos) : hatch), false, 'hidden');
    // (wayin) With the wheel, the way out first (back along the pipes, up the ramp, into the river, round her bow).
    const roof = this.roof.pos;
    this.addObjective('deliver', O('deliver'), () => (this.beak === this.wheel ? (this.wayMarker() ?? roof) : roof), false, 'hidden');
    this.addObjective('log', O('log'), log, true, 'hidden');
    this.addObjective('supper', O('supper'), undefined, true, 'active');
    this.addObjective('unseen', O('unseen'), undefined, true, 'active');
  }

  /** A point inside or on the boat, from her frame. */
  inside(p: { a: number; c: number }, h: number): V3 {
    const q = FRAME.at(p.a, p.c);
    return v3(q.e, q.n, h);
  }

  /** The hull, her rooms and fittings, as one prop and its solids; her perches. */
  private buildBoat(): void {
    const W = this.world;
    const enc = buildEnclosure(PLAN);
    const solids: Prop['solids'] = enc.solids.map((s) => ({ solid: s, dh0: 0, dh1: 0 }));
    for (const f of [...FITTINGS, ...RAMP]) solids.push({ solid: FRAME.box(f.a0, f.a1, f.c0, f.c1, f.h0 ?? FLOOR, f.top, f.id), dh0: 0, dh1: 0 });
    for (const h of hullPieces()) solids.push({ solid: FRAME.box(h.a0, h.a1, h.c0, h.c1, h.h0, h.h1, h.tag), dh0: 0, dh1: 0 });
    const ps = FRAME.at(SPOT.periscope.a, SPOT.periscope.c);
    solids.push({ solid: this.cyl(ps.e, ps.n, 0.16, FLOOR, CEIL, 'periscope'), dh0: 0, dh1: 0 });
    const sv = FRAME.at(SPOT.samovar.a, SPOT.samovar.c);
    solids.push({ solid: this.cyl(sv.e, sv.n, 0.17, SPOT.samovar.h, SPOT.samovar.h + 0.55, 'samovar'), dh0: 0, dh1: 0 });
    const mid = FRAME.at(0, 0);
    this.boat = this.addProp({
      id: 's197',
      kind: 'submarine',
      pos: v3(mid.e, mid.n, M4_WATER),
      yaw: FRAME.yaw,
      data: { hatch: true, bridge: true, samovar: false, lever: false, log: false, wheel: true },
      solids,
    });
    // The rooms: the six compartments (the camera stays in the one the gull is in), the hatchway and the tower's shaft.
    for (const r of enc.rooms) this.rooms.push(W.addRoom(r));
    this.rooms.push(W.addRoom(FRAME.room('hatchway', 'the loading hatch', HATCH.a0, HATCH.a1, HATCH.c0, HATCH.c1, CEIL, DECK + 0.1, false)));
    this.rooms.push(W.addRoom(FRAME.room('shaft', 'the conning tower', SHAFT.a0, SHAFT.a1, SHAFT.c0, SHAFT.c1, CEIL, BRIDGE - 0.2, false)));

    // Perches: the bridge (the shaft at its foot), the bow, the pipe run and a hammock inside.
    const bridge = this.inside(SPOT.bridge, BRIDGE);
    this.addPerch('bridge', bridge, P('bridge').name, P('bridge').hint);
    this.addPerch('bow', this.inside(SPOT.bow, DECK - 0.25), 'S-197’s bow', 'Downwind of everybody. The hatch is in view.');
    // The crate ramp, just inside the loading hatch: down onto it, and up it again to leave.
    const ramp = RAMP[4]!;
    // (wayin) Glided onto from straight over the hatch (Perch.via), so that {land} at the hatch comes down on it in one.
    this.rampPerch = this.addPerch('ramp', this.inside({ a: ramp.a0 + 0.15, c: 0 }, ramp.top), 'The crate ramp', 'Inside the hatch. Borovsky can see down it when he faces it.');
    this.rampPerch.via = this.inside(SPOT.hatch, DECK + 2.4);
    // Settled on it, the gull turns to the pipe run beside it, the way on.
    this.rampPerch.look = this.inside({ a: PIPE_END_A, c: PIPE_MID_C }, PIPES.top + 0.3);
    this.addPerch('pipes', this.inside({ a: 20.8, c: (FITTINGS[0]!.c0 + FITTINGS[0]!.c1) / 2 }, FITTINGS[0]!.top), P('pipes').name, P('pipes').hint);
    // (middles) Over his desk and his log: a drop from here lands on it (spawnPoop leans the gull over the pipe's edge).
    this.addPerch('pipes:office', this.inside({ a: SPOT.log.a, c: (FITTINGS[0]!.c0 + FITTINGS[0]!.c1) / 2 }, FITTINGS[0]!.top), 'Pipe run, wireless office', 'Over Golubev’s desk. He listens; he does not look up.');
    const hm = FITTINGS.find((f) => f.id === 'hammock')!;
    this.addPerch('hammock', this.inside({ a: (hm.a0 + hm.a1) / 2, c: (hm.c0 + hm.c1) / 2 }, hm.top), P('hammock').name, P('hammock').hint);
  }

  /** The fuel jetty, the plank to the casing, the bridge from the marina's pontoon, the stores and the lamp. */
  private buildJetty(): void {
    const j = JETTY;
    const solids: Prop['solids'] = [
      { solid: FRAME.box(j.a0, j.a1, j.c0, j.c1, M4_WATER - 3, j.top, 'jetty'), dh0: 0, dh1: 0 },
      { solid: FRAME.box(PLANK.a0, PLANK.a1, PLANK.c0, PLANK.c1, DECK - 0.12, DECK, 'plank'), dh0: 0, dh1: 0 },
    ];
    // The link from the pontoon's end to the jetty's edge (in the town's terms).
    const L = LINK;
    solids.push({ solid: this.box((L.from.e + L.to.e) / 2, L.from.n, 0, Math.abs(L.to.e - L.from.e) / 2 + 0.2, 0.9, M4_WATER - 0.5, this.world.cellTop(L.from.e, L.from.n) + 0.05, 'link'), dh0: 0, dh1: 0 });
    const mid = FRAME.at((j.a0 + j.a1) / 2, (j.c0 + j.c1) / 2);
    this.jetty = this.addProp({ id: 'jetty', kind: 'fuel_jetty', pos: v3(mid.e, mid.n, j.top), yaw: FRAME.yaw, data: { len: j.a1 - j.a0, wid: j.c1 - j.c0, plank: PLANK, frame: true }, solids });
    // The lamp on the jetty's edge: a perch with the whole berth below it.
    const lp = FRAME.at(LAMP.a, LAMP.c);
    this.addProp({ id: 'quay-lamp', kind: 'quay_lamp', pos: v3(lp.e, lp.n, j.top), yaw: FRAME.yaw, solids: [{ solid: this.cyl(lp.e, lp.n, 0.12, j.top, j.top + 4.4), dh0: 0, dh1: 0 }] });
    this.lampPerch = this.addPerch('lamp', v3(lp.e, lp.n, j.top + 4.4), 'The jetty’s lamp', 'The berth, the chain and the hatch, all below.');
    // The stores, stacked at the jetty's north end: a perch on top while there are any.
    const st = FRAME.at(STORES.a, STORES.c);
    this.addPerch('crates', v3(st.e, st.n, j.top + 2), P('crates').name, P('crates').hint);
    // The potato bucket, out of sight until it is needed.
    const bk = FRAME.at(PLANK.a0 - 2, JETTY.c0 + 1.2);
    this.bucket = this.addProp({ id: 'bucket', kind: 'bucket', pos: v3(bk.e, bk.n, j.top), yaw: 0, visible: false });
  }

  /** The marina's gulls: loafers on the pontoons and the roof, two hanging in the wind over the jetty, circlers. */
  private addGulls(): void {
    const W = this.world;
    const f = this.flock;
    for (const p of M4.loafers) f.addLoafer(v3(p.e, p.n, W.cellTop(p.e, p.n)), PI * 1.5, true);
    const jt = (a: number, c: number) => {
      const q = FRAME.at(a, c);
      return v3(q.e, q.n, JETTY.top);
    };
    f.addLoafer(jt(24, 11.2), PI * 1.5, true);
    f.addLoafer(jt(26.5, 11.3), PI * 1.4, true);
    f.addLoafer(this.inside({ a: 30.5, c: 0.3 }, DECK - 0.25), FRAME.yaw);
    f.addCircler(v3(-240, 1160, M4_WATER + 22), 18, true);
    f.addCircler(v3(-275, 1140, M4_WATER + 30), 24, false);
  }

  // ------------------------------------------------------------------ the beats

  /** Play a beat of the script: radio lines on the radio, `aloud` lines over the speaker's head, a few seconds apart. */
  beat(id: string, from = 0, only?: number): void {
    const b = beat(id);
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
        // (walkout) Ilyin's letter is no use once he has looked up, or the gull is past him with the wheel.
        // (shakedown) Nor who that is on the casing, to a gull that has been past him and has the wheel.
        const moot = id === 'm4.letter' ? () => this.letterMoot() : id === 'm4.borovsky' ? () => this.wheel.state !== ItemState.Placed : undefined;
        const e = () => this.sayStory(b.lines, i, undefined, moot); // (U-3) through say: a line that teaches waits for room; (W-12) colour that keeps waits for quiet
        if (delay <= 0) e();
        else this.after(delay, e);
      }
    });
  }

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
    const g = this.guards.find((x) => x.id === who);
    if (g) {
      g.say(text, t);
      return;
    }
    const n = this.npcs.find((x) => x.id === who);
    if (n) n.speech = { text, t };
  }

  // ------------------------------------------------------------------ where the gull is

  /** The boat's room the gull (or a point) is in, if any. */
  roomOf(p: V3 = this.gull.pos): Room | undefined {
    for (const r of this.rooms) if (this.world.roomAt(p.e, p.n, p.h) === r) return r;
    return undefined;
  }

  /** The gull is inside S-197. */
  aboard(p: V3 = this.gull.pos): boolean {
    return !!this.roomOf(p);
  }

  /**
   * (middles) A thing inside the boat is reached from inside it, and a thing outside from outside: the grab's reach
   * (a sphere) went through the casing, and the literal stranger took the wheel off its machine standing on the deck
   * above it, 2.2 m up through the steel, on most of its starts.
   */
  /** A quarter to nine of a June evening, the sun five degrees up: aircraft fly with their lights on. */
  override lightsUp(): number {
    return EVENING_LIGHTS;
  }

  override findGrabbable(): Item | undefined {
    const it = super.findGrabbable();
    return it && this.aboard(it.pos) === this.aboard() ? it : undefined;
  }

  override nearestItem(maxDist: number): Item | undefined {
    const inside = this.aboard();
    let best: Item | undefined;
    let bd = maxDist;
    for (const it of this.items) {
      if (!it.isGrabbable() || this.aboard(it.pos) !== inside) continue;
      const d = dist(this.gull.pos, it.pos);
      if (d < bd) {
        bd = d;
        best = it;
      }
    }
    return best;
  }

  /** The compartment the gull is in. */
  compartment(): CompartmentId | undefined {
    const r = this.roomOf();
    return r && COMPARTMENTS.some((k) => k.id === r.id) ? (r.id as CompartmentId) : undefined;
  }

  /** On its feet on the deck plates (not a fitting). */
  onPlates(): boolean {
    const g = this.gull;
    return g.mode === Mode.Ground && !g.hopping && !!this.compartment() && Math.abs(g.pos.h - RADIUS - FLOOR) < 0.1;
  }

  /** Aboard, beak empty, and the wheel still on its desk out of reach: the next thing is a walk. */
  walkToWheel(): boolean {
    return !this.beak && this.wheel.state === ItemState.Placed && this.findGrabbable() !== this.wheel;
  }

  /** Up where nobody looks: on the pipes, a hammock, or flying near the deckhead. */
  overhead(): boolean {
    return this.aboard() && this.gull.pos.h - RADIUS > FLOOR + OVERHEAD;
  }

  /** Within `r` metres (in plan) of the loading hatch. */
  nearBoat(r: number): boolean {
    const h = FRAME.at(SPOT.hatch.a, SPOT.hatch.c);
    return dist2d(this.gull.pos, h) < r;
  }

  /** The wheel is still in the boat: on its machine, dropped inside, or in the beak of a gull that is inside. */
  wheelAboard(): boolean {
    const w = this.wheel;
    if (w.state === ItemState.Delivered || w.state === ItemState.Taken || w.state === ItemState.Consumed) return false;
    return this.aboard(w.state === ItemState.Held ? this.gull.pos : w.pos);
  }

  /** One of the crew (inside the boat, by trade). */
  isCrew(g: Guard): boolean {
    return this.watch.crew.includes(g);
  }

  // ------------------------------------------------------------------ the rules

  /**
   * How noteworthy the gull is to a man. The crew care only about a gull below decks, and then a great deal: it is an
   * offence to be there at all, worse with something in the beak. Overhead, nobody looks. Under the captain's lead it
   * is a question, never an alarm. Everybody else judges as the base mission does.
   */
  override noteworthiness(g: Guard, d: number): number {
    // In the bucket on the quay the gull is nobody's business any more.
    if (this.inBucket) return 0;
    if (this.isCrew(g) && !this.watch.onDeck.has(g)) {
      if (!this.aboard()) return 0;
      if (this.unnoticed(g)) return 0;
      if (g === this.watch.golubev && this.watch.golubevListening() && d > EYES_SHUT) return 0;
      // The captain at his periscope has his eyes to it.
      if (g === this.watch.chaikin && this.watch.atPeriscope()) return 0;
      if (g === this.watch.chaikin && !this.leadVoid()) {
        this.decline();
        return 0.3;
      }
      if (this.following(g)) return 0.3;
      return this.beak ? 1.4 : 0.75;
    }
    return super.noteworthiness(g, d);
  }

  /**
   * Overhead, nobody below looks (submariners look down, for their shins), unless he is after the gull already or the
   * boat is being searched. (hatchway, B-43) Nor for a whistle: Borovsky's, for a gull seen once at the hatch, reached
   * every man aboard, and for twenty seconds each saw it on the pipes the screen had sent it to ("Nobody below looks
   * up"): one mistake became four rungs and the file, with the gull doing as it was told.
   */
  unnoticed(g: Guard): boolean {
    if (!this.isCrew(g) || this.watch.onDeck.has(g) || !this.aboard()) return false;
    return this.overhead() && this.alert.level < 2 && g.state !== GuardState.Alert && g.state !== GuardState.Search;
  }

  /** How the gull looks to a man, for the HUD: to the crew, by the rules above (overhead it is nothing; below, a lot). */
  override conspicuousnessFor(g: Guard, d: number): Conspicuousness {
    if (this.isCrew(g) && !this.watch.onDeck.has(g)) {
      if (!this.aboard() || this.overhead()) return { value: 0, reason: JUST_A_GULL };
      if (this.following(g) || (g === this.watch.chaikin && !this.leadVoid())) return { value: 0.35, reason: 'not there, on the captain’s word' };
      return { value: this.beak ? 1 : 0.85, reason: this.beak ? 'below decks, carrying something' : 'below decks' };
    }
    return super.conspicuousnessFor(g, d);
  }

  /** The captain's lead does not hold: the gull carries something, has just made a noise, or the alarm is up. */
  leadVoid(): boolean {
    return !!this.beak || this.elapsed - this.lastNoise < LEAD.afterNoise || this.alert.level >= 2;
  }

  /** This man is taking the captain's lead now. */
  following(g: Guard): boolean {
    return (this.leadUntil.get(g) ?? -1) > this.elapsed && !this.leadVoid();
  }

  /** The captain has seen the gull and declines to: every man within ten metres of him takes his lead. */
  private decline(): void {
    const ch = this.watch.chaikin;
    const fresh = (this.leadUntil.get(ch) ?? -1) <= this.elapsed;
    for (const c of this.watch.crew) if (c === ch || dist(c.pos, ch.pos) < LEAD.range) this.leadUntil.set(c, this.elapsed + LEAD.time);
    if (!fresh) return;
    this.denials++;
    if (!this.hasPlayed('m4.chaikin')) this.beatOnce('m4.chaikin');
    else ch.say(pool('m4', 'chaikin').extra!['notThere']![0]!, 3);
  }

  /** A noise in steel: the crew hear it if near enough (Golubev at his set, twice as far). */
  steel(at: V3, radius: number, voids = true): void {
    this.noises.push({ at: { ...at }, radius, kind: 'clatter', age: 0 });
    // A clatter (feet, wings, a dropped wheel) is a noise the captain cannot overlook; a landing, a bump, he can.
    if (voids) this.lastNoise = this.elapsed;
    for (const c of this.watch.crew) {
      if (this.watch.onDeck.has(c)) continue;
      const r = c === this.watch.golubev && this.watch.golubevListening() ? radius * GOLUBEV_EARS : radius;
      if (dist(c.pos, at) > r) continue;
      if (!c.hearNoise(at, 'clatter')) continue;
      this.platesHeard++;
      if (c === this.watch.golubev) this.heardByGolubev = true;
      if (this.platesHeard === 1) this.beatOnce('m4.steel');
    }
  }

  protected override tick(dt: number): void {
    const g = this.gull;
    const inside = this.aboard();
    if (inside && !this.aboardEver) {
      this.aboardEver = true;
      this.completeObjective('aboard');
      this.setObjective('scout', 'active');
      this.setObjective('wheel', 'active');
      this.setObjective('log', 'active');
      this.beatOnce('m4.aboard');
    }
    // What the gull's feet and wings sound like in steel.
    if (inside) {
      this.footT -= dt;
      this.wingT -= dt;
      if (this.onPlates() && g.speed() > 0.3 && this.footT <= 0) {
        this.footT = 0.45;
        this.steel(v3(g.pos.e, g.pos.n, FLOOR), g.tiptoe ? HEARD.tiptoe : HEARD.step, !g.tiptoe);
      }
      if ((g.events.land || g.events.hopLanded) && this.onPlates()) this.steel(v3(g.pos.e, g.pos.n, FLOOR), g.tiptoe || g.landingAssist ? HEARD.softLanding : HEARD.landing, false);
      if (g.mode === Mode.Air && g.noise > 0.5 && this.wingT <= 0) {
        this.wingT = 0.5;
        this.steel(g.pos, HEARD.wings);
      }
      if (g.events.jump) this.hops++;
      if (g.tiptoe && this.onPlates()) this.tiptoed += dt;
      if (this.beak?.heavy && g.mode === Mode.Air && g.flapping) this.flappedWithWheel = true;
    }
    // A dropped wheel rings like a bell.
    const ws = this.wheel.state;
    if (ws === ItemState.Loose && this.wheelWas === ItemState.Held && this.aboard(this.wheel.pos)) this.steel(this.wheel.pos, HEARD.wheel);
    this.wheelWas = ws;
    this.carry(dt);
    if (g.mode === Mode.Air && g.kiting) this.kited += dt;
    // Where Mother, or Old Nelson, has something to say about where the gull is.
    if (this.elapsed > 3) this.beatOnce('m4.wimbush');
    if (this.nearBoat(30) && !inside) this.beatOnce('m4.borovsky');
    // (middles) Over the office with Golubev at his set, the wheel and his log still where they were: Mother on his ears.
    if (inside && this.compartment() === 'wireless' && this.overhead() && this.watch.golubevListening() && !this.logSpoiled && this.wheel.state === ItemState.Placed) this.beatOnce('m4.ears');
    // (the lead, B-41) A log spoilt while he was not at his set, calm: he sees it when he is, and takes it aft then.
    if (this.logUnseen && this.watch.takeLogAft()) this.logUnseen = false;
    // (walkout) On the pipe with the wheel, short of the mess table with Ilyin at it: Mother on his letter, once.
    this.tickLetter(dt);
    const lk = this.running ? this.letterKey() : undefined;
    if (lk === 'letterWait' || lk === 'letterChoice' || lk === 'letterGo' || (lk === 'letterAlong' && FRAME.local(g.pos).a > LETTER_WAIT_A - 6)) this.beatOnce('m4.letter');
    if (inside) {
      for (const s of [SPOT.stencilSmoking, SPOT.stencilEscape]) if (dist2d(g.pos, FRAME.at(s.a, s.c)) < 3) this.beatOnce('m4.nelson');
      const cushion = this.inside(SPOT.cushion, FLOOR + 0.6);
      if (dist(g.pos, cushion) < 5 && this.lineOfSight(g.eye(), cushion)) this.beatOnce('m4.dog');
    }
    for (const n of this.npcs) n.phase += dt;
    if (this.objectiveState('supper') === 'active') this.setObjectiveTarget('supper', undefined);
    if (this.delivered && !this.completed && this.watch.leaveGiven && this.lastWordsRead()) this.completeMission(1.5);
  }

  /** The wheel weighs the gull down: slow and low on the wing, short hops, a slower walk; loud when it flaps. */
  private carry(dt: number): void {
    const g = this.gull;
    const heavy = !!this.beak?.heavy;
    if (heavy !== this.heavyOn) {
      this.heavyOn = heavy;
      g.profile = heavy ? { ...STANDARD_PROFILE, walkSpeed: 2.0, flapThrust: 4.8, flapLift: 2.6, takeoffSpeed: 6.5, maxSpeed: 20 } : { ...STANDARD_PROFILE };
      g.hopReach = heavy ? 0.8 : 2.3;
      if (heavy) this.toast(toast('m4', 'heavy'), 'warn');
    }
    // Every flap goes round it like a spoon in a bucket: out of doors it is heard twice as far as wings.
    if (heavy && g.mode === Mode.Air && g.flapping && !this.aboard()) {
      this.wingT -= dt;
      if (this.wingT <= 0) {
        this.wingT = 0.6;
        this.emitNoise(g.pos, 12, 'clatter');
      }
    }
  }

  // ------------------------------------------------------------------ interaction

  /** Within reach of the samovar (in the galley) or the lever marked ALARM (in the control room). */
  nearSamovar(): boolean {
    return !this.samovarKnocked && this.compartment() === 'galley' && dist(this.gull.pos, this.inside(SPOT.samovar, SPOT.samovar.h + 0.3)) < 1.3;
  }

  nearLever(): boolean {
    return !this.alarmPulled && this.compartment() === 'control' && dist(this.gull.pos, this.inside(SPOT.lever, SPOT.lever.h)) < 1.5;
  }

  override interact(): void {
    if (this.running && !this.beak && this.nearSamovar()) {
      this.knockSamovar();
      return;
    }
    if (this.running && !this.beak && this.nearLever()) {
      this.pullLever();
      return;
    }
    super.interact();
  }

  override prompt(): string {
    if (this.running && !this.beak && this.nearSamovar()) return '{interact} Knock over the samovar';
    if (this.running && !this.beak && this.nearLever()) return '{interact} Pull the lever marked ALARM';
    // (wayin) The way in and out, one thing at a time: wait or go at the hatch, the pipe run, and the river.
    const way = this.running ? this.wayKey() : undefined;
    if (way) return toast('m4', way);
    const base = super.prompt();
    if (!this.running || this.wheel.state !== ItemState.Placed || this.beak) return base;
    // (middles) On the pipe over his office the plan is on screen tagged or not: at his set, under the pipe run, Golubev
    // cannot be seen from it, and is tagged only once his log takes him out by the door.
    // (middles) "The wheel nearby" is no plan: from the pipe over the desk the plan says what to do about Golubev first.
    // (lead, B-29) Nor is it one beside the wheel anywhere else below, tagged or not: under "get closer" a player went
    // to lift it with Golubev at his set, who hears it come off.
    const wheelNear = !!base?.startsWith(`${this.wheel.name} nearby — `);
    if (this.objectiveState('scout') !== 'done' && !wheelNear && !(this.onPipes() && this.compartment() === 'wireless')) return base;
    // (U-5) Once Golubev is tagged, the plan, unless something nearer is on offer (a snatch, the samovar, the lever).
    const p = this.gull.isPerched() ? this.gull.perch : undefined;
    if (base && !wheelNear && !(p?.hint && base === `${p.name} — ${p.hint}`)) return base;
    return toast('m4', this.planKey());
  }

  // ------------------------------------------------------------------ (wayin) the way in and out

  /** (wayin) Whether a man on deck has the hatch's mouth in his eye now: Borovsky, the chain, the crew in their vests. */
  hatchWatched(): boolean {
    const mouth = this.inside(SPOT.hatch, DECK + 0.3);
    for (const g of this.guards) {
      if (g.civilian || (this.isCrew(g) && !this.watch.onDeck.has(g))) continue;
      if (g.watches(mouth)) return true;
    }
    return false;
  }

  /** (wayin) Somebody has the gull itself in his eye, and thinks something of it: Borovsky, or a man already wondering. */
  gullWatched(): boolean {
    return this.guards.some((g) => !g.civilian && g.noticing && (g === this.watch.borovsky || g.suspicion >= 20));
  }

  /**
   * (wayin) Seconds Borovsky's back has left to the hatch: walking back to the plank and taking the next crate there (his
   * round's first step). 0 while he walks to the hatch, hands down or watches it, or is off his round.
   */
  backLeft(): number {
    const b = this.watch.borovsky;
    if (this.watch.hatchShut || b.state !== GuardState.Routine || b.routineStep !== 0) return 0;
    return b.stepTimeLeft;
  }

  /** (wayin) The hatch is the gull's for `s` seconds: his back turned with that long left, and no eye on it or on the gull. */
  hatchClear(s: number): boolean {
    return this.backLeft() >= s && !this.hatchWatched() && !this.gullWatched();
  }

  /** (wayin) On its feet on the crate ramp, inside the hatch (not the pipe run beside it, not the plates at its foot). */
  onRamp(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Ground || this.onPipes()) return false;
    const l = FRAME.local(g.pos);
    return l.a > HATCH.a0 - 0.1 && l.a < HATCH.a1 + 0.05 && Math.abs(l.c) < HATCH.c1 + 0.1 && g.pos.h - RADIUS > FLOOR + 0.3 && g.pos.h - RADIUS < DECK + 0.05;
  }

  /** (wayin) On its feet on the casing or her rounded side above the water (not the bridge), outside the boat. */
  onCasing(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Ground || this.aboard()) return false;
    const l = FRAME.local(g.pos);
    const feet = g.pos.h - RADIUS;
    return Math.abs(l.c) < 4.5 && l.a > -30 && l.a < 33.6 && feet > this.world.waterLevel + 0.1 && feet < DECK + 0.4;
  }

  /** (wayin) Dropping off her side to the water with the wheel: low and close beside her, not flown. */
  offTheSide(): boolean {
    const g = this.gull;
    const l = FRAME.local(g.pos);
    return Math.abs(l.c) < 6 && l.a > -30 && l.a < 33.6 && g.pos.h - RADIUS < DECK + 0.4 && g.pos.h - RADIUS > this.world.waterLevel - 0.5;
  }

  /** (wayin) Afloat beside her, short of where the gull is out of Borovsky's ears. */
  besideBoat(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Water) return false;
    const l = FRAME.local(g.pos);
    return l.a > -34 && l.a < PADDLE_TO_A && Math.abs(l.c) < 25;
  }

  /** (wayin) At the hatch's foot from inside: on the pipe run from where it waits to its forward end, or on the ramp. */
  atHatchFoot(): boolean {
    return (this.onPipes() && FRAME.local(this.gull.pos).a > OUT_WAIT_A - 0.4) || this.onRamp();
  }

  /**
   * (wayin) The screen's line for the way in and out, when it has one, as File 1's plan: at the hatch, wait while an eye
   * is on it or on the gull, go (with the actions named) while Borovsky's back has time left in it; between, the pipe
   * run, one thing at a time; out with the wheel, back along the pipes, up the ramp on "go", off the casing's port side
   * into the river and round her bow. Undefined where the file's other lines apply.
   */
  wayKey(): WayKey | undefined {
    const g = this.gull;
    const w = this.wheel;
    if (!this.running || this.watch.hatchShut || this.inBucket) return undefined;
    if (!this.beak && w.state === ItemState.Placed) {
      if (!this.aboard()) {
        if (!this.watchedHatch) return undefined;
        const watching = g.isPerched() && WATCH_PERCHES.includes(g.perch!.id);
        const air = g.isAirborne() && this.nearBoat(20);
        if (!watching && !air) return undefined;
        if (this.hatchClear(air ? IN_GO_AIR : IN_GO)) return air ? 'inGoAir' : 'inGo';
        return this.gullWatched() ? 'inSeen' : 'inWait';
      }
      if (g.mode !== Mode.Ground || this.findGrabbable() === w) return undefined;
      if (this.onRamp()) return 'wayPipes';
      if (this.onPipes() && !this.logSpoiled && Math.abs(FRAME.local(g.pos).a - SPOT.log.a) > OVER_DESK) return 'wayAlong';
      return undefined;
    }
    if (this.beak !== w || g.mode === Mode.Snap || g.mode === Mode.Tumble) return undefined;
    if (g.mode === Mode.Air) {
      // Stepping off her side the gull drops a moment to the water: the line stays, so nothing says flap.
      return !this.aboard() && this.offTheSide() ? 'outPort' : undefined;
    }
    if (this.aboard()) {
      const letter = this.letterKey();
      if (letter) return letter;
      if (this.onPipes() && FRAME.local(g.pos).a <= OUT_WAIT_A - 0.4) return 'outAlong';
      // Past where it waits the gull is on its way: go while his back is turned at all.
      const waiting = this.onPipes() && FRAME.local(g.pos).a < OUT_WAIT_A + 0.6;
      if (this.atHatchFoot()) {
        if (this.hatchClear(waiting ? OUT_GO : 0.01)) return 'outGo';
        // (B-27) Past where it waits, with an eye come back to the hatch, "wait" is the one thing not to do: a player
        // who did as it said stood in the hatch's mouth with every man aboard looking at it, to the end of the clock.
        // On the ramp it is a step from the casing, and quicker out than back; on the pipe's end, back under the casing.
        if (!waiting) return this.onRamp() ? 'outOn' : 'outBack';
        return this.gullWatched() ? 'outSeen' : 'outWait';
      }
      return undefined;
    }
    if (this.onCasing()) return 'outPort';
    if (this.besideBoat()) return 'outPaddle';
    // Round her bow and afloat, out of his eye and ears: away to Mrs Wimbush.
    if (g.mode === Mode.Water && this.nearBoat(60)) return 'outAway';
    return undefined;
  }

  /**
   * (walkout, D109) The way out past Ilyin's letter, on the pipe run with the wheel, short of his far side: along to
   * where it waits, wait, go while he seals it; past the waiting place, on while he seals it (or once he has looked
   * up), back while he would. Undefined once past him, or with him away from his table (the tea, the alarm).
   */
  letterKey(): WayKey | undefined {
    const g = this.gull;
    if (this.beak !== this.wheel || g.mode !== Mode.Ground || !this.onPipes()) return undefined;
    const a = FRAME.local(g.pos).a;
    if (a >= LETTER_AT.a + LETTER_SEES) return undefined;
    // (pushback, Y-7) Gone aft to ask the captain: over his table while there is time to be past it before he is back.
    const asking = this.watch.askLeft();
    if (asking > 0 && (a >= LETTER_WAIT_A + 0.6 || asking >= LETTER_GO + Math.max(0, LETTER_WAIT_A - a) / 2)) return 'letterAsked';
    if (asking > 0) return a < LETTER_WAIT_A - 0.4 ? 'letterAlong' : 'letterWait';
    if (!this.watch.ilyinAtTable()) return undefined;
    if (a < LETTER_WAIT_A - 0.4) return 'letterAlong';
    if (a < LETTER_WAIT_A + 0.6) return this.letterClear(LETTER_GO) ? 'letterGo' : this.canAsk() ? 'letterChoice' : 'letterWait';
    if (this.letterClear(0.01)) return 'letterGo';
    return this.elapsed - this.letterLookedAt < 12 ? 'letterOn' : 'letterBack';
  }

  /**
   * (pushback, Y-7) The other way past the letter is the gull's now: on the pipe with the wheel, short of where he looks
   * up, with Ilyin and the captain both at their work, and the boat not roused (a gull overhead is looked at then).
   */
  canAsk(): boolean {
    const g = this.gull;
    if (this.beak !== this.wheel || g.mode !== Mode.Ground || !this.onPipes() || this.alert.level >= 2) return false;
    return FRAME.local(g.pos).a < LETTER_AT.a - LETTER_SEES && this.watch.willAsk();
  }

  /**
   * (pushback, Y-7) The decision on the walk out. Waiting for the seal costs up to half a minute of the stores and
   * nothing else; the long call sends Ilyin aft to ask whether there is a bird, and the table is clear at once, but it
   * is a question asked aloud: one rung of the ladder (another crate down early) and no Ghost. Once a file.
   */
  override longCall(): void {
    const before = this.stats.calls;
    const asks = this.canAsk();
    super.longCall();
    if (this.stats.calls === before || !asks || !this.watch.askTheCaptain()) return;
    this.stats.questions++;
    this.raiseAlert('question', HEAT.question);
    this.beatOnce('m4.ask');
  }

  /**
   * (walkout) No landing lesson once the wheel is home: the file's last words (the relay, the leave) are what is left to
   * say, and a first tumble after the delivery held them past the sheet (keptcolour, once the walk out was longer).
   */
  protected override tumbleTip(): boolean {
    return !this.delivered;
  }

  /** (walkout) Mother's line on Ilyin's letter has nothing left to say. */
  private letterMoot(): boolean {
    if (this.beak !== this.wheel || this.letterLooks > 0 || this.watch.askBackAt >= 0) return true;
    return this.onPipes() && FRAME.local(this.gull.pos).a >= LETTER_AT.a + LETTER_SEES;
  }

  /** (walkout) Ilyin's eyes are on the flap of his letter for `s` seconds more, and he is wondering about nothing. */
  letterClear(s: number): boolean {
    const il = this.watch.ilyin;
    return this.watch.sealLeft() >= s && il.state === GuardState.Routine && !il.noticing;
  }

  /**
   * (walkout, D109) Ilyin looks up from his letter at a gull carrying the wheel along the pipe over him: writing it or
   * reading it back, not sealing it. Once a pass: a question (one rung), his line, and Mother's once.
   */
  private tickLetter(dt: number): void {
    const g = this.gull;
    const il = this.watch.ilyin;
    const over =
      this.running &&
      this.beak === this.wheel &&
      this.onPipes() &&
      this.watch.ilyinAtTable() &&
      il.state === GuardState.Routine &&
      this.watch.sealLeft() <= 0 &&
      Math.abs(FRAME.local(g.pos).a - LETTER_AT.a) < LETTER_SEES;
    this.letterOver = over ? this.letterOver + dt : 0;
    if (this.letterOver < LETTER_LOOK_S || this.elapsed - this.letterLookedAt < 12) return;
    this.letterLookedAt = this.elapsed;
    this.letterLooks++;
    il.lastSeen = { ...g.pos };
    il.suspicion = Math.max(il.suspicion, SUSPICIOUS_AT + 10);
    const looks = pool('m4', 'ilyin').extra!['looks']!;
    // Said once he has turned his question on it, over the line a question starts with.
    const line = looks[Math.min(this.letterLooks - 1, looks.length - 1)]!;
    this.after(0.25, () => il.say(line, 3.6));
    this.beatOnce('m4.letter_seen');
  }

  /** (wayin) Where the marker stands for the way's line (wayKey), if it has its own place. */
  wayMarker(): V3 | undefined {
    const pipeEnd = this.inside({ a: PIPE_END_A, c: PIPE_MID_C }, PIPES.top);
    const onPipe = this.onPipes() ? FRAME.local(this.gull.pos).a : undefined;
    const overSide = this.inside({ a: HATCH.a1, c: -7 }, this.world.waterLevel + 0.3);
    switch (this.wayKey()) {
      case 'wayPipes':
        return pipeEnd;
      case 'wayAlong':
        return this.perches.find((p) => p.id === 'pipes:office')!.pos;
      case 'letterAlong':
      case 'letterWait':
      case 'letterChoice':
      case 'letterBack':
        return this.inside({ a: LETTER_WAIT_A, c: PIPE_MID_C }, PIPES.top);
      case 'letterGo':
      case 'letterOn':
      case 'letterAsked':
      case 'outAlong':
      case 'outWait':
      case 'outSeen':
      case 'outBack':
        return this.inside({ a: OUT_WAIT_A, c: PIPE_MID_C }, PIPES.top);
      case 'outOn':
      case 'outGo':
        // Along the pipe to its end, up the ramp to its top step, level with the casing, and over the side.
        if (onPipe !== undefined && onPipe < PIPE_END_A - 0.4) return pipeEnd;
        return this.gull.pos.h - RADIUS > DECK - 0.2 ? overSide : this.inside({ a: HATCH.a1 - 0.2, c: 0 }, DECK);
      case 'outPort': {
        // Dropping, it looks at the water just beyond itself: nothing on her to come back down on.
        if (this.gull.mode !== Mode.Air) return overSide;
        const l = FRAME.local(this.gull.pos);
        return this.inside({ a: l.a, c: l.c - 1.5 }, this.world.waterLevel);
      }
      case 'outPaddle': {
        // Out from her side beyond his eye first, then on past her bow.
        const l = FRAME.local(this.gull.pos);
        if (Math.abs(l.c) < PADDLE_OUT_C - 1 && l.a < PADDLE_TO_A - 6) return this.inside({ a: l.a + 3, c: -PADDLE_OUT_C - 1 }, this.world.waterLevel);
        return this.inside({ a: PADDLE_TO_A + 4, c: -PADDLE_OUT_C + 4 }, this.world.waterLevel);
      }
      default:
        return undefined;
    }
  }

  /**
   * (wayin) {land} looking at the hatch from outside comes down on the crate ramp in one, glided onto from straight over
   * the hatch: the landing assist would otherwise stand the gull on the casing beside it, in Borovsky's eye when he
   * turns. Not with anything in the beak, nor with the hatch shut.
   */
  override findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined {
    // (wayin) Stepping off her side with the wheel, the way is the river: nothing on her to glide back onto.
    if (this.beak && this.beak === this.wheel && this.gull.mode === Mode.Air && this.offTheSide()) return undefined;
    const best = super.findPerch(from, look, maxDist, maxAngleDeg);
    if (maxDist < 10 || this.beak || !this.hatchOpen || this.aboard(from) || best === this.rampPerch) return best;
    const mouth = this.inside(SPOT.hatch, DECK + 0.2);
    const to = v3(mouth.e - from.e, mouth.n - from.n, mouth.h - from.h);
    const d = Math.hypot(to.e, to.n, to.h);
    if (d > maxDist || d < 0.5) return best;
    const angle = (q: V3) => {
      const t = v3(q.e - from.e, q.n - from.n, q.h - from.h);
      const k = Math.max(Math.hypot(t.e, t.n, t.h), 1e-6);
      return (Math.acos(Math.max(-1, Math.min(1, (t.e * look.e + t.n * look.n + t.h * look.h) / k))) * 180) / Math.PI;
    };
    const ang = angle(mouth);
    if (ang > maxAngleDeg || (best && ang > angle(best.pos) + 5)) return best;
    if (!this.world.lineOfSight(from, mouth)) return best;
    return this.rampPerch;
  }

  protected override onPerchedHook(p: Perch): void {
    if (WATCH_PERCHES.includes(p.id) && !this.aboardEver) this.watchedHatch = true;
  }

  /** (wayin) With the log spoilt and Golubev back at his set, the marker is on the samovar the plan names. */
  teaMarker(): V3 | undefined {
    if (this.samovarKnocked || !this.logSpoiled || this.planKey() !== 'planSpoilt') return undefined;
    return this.inside(SPOT.samovar, SPOT.samovar.h + 0.3);
  }

  /** (middles) The plan's line: go; away but a man below has the wheel in his eye; at his set, the log or the tea. */
  planKey(): 'planGo' | 'planEyes' | 'planWait' | 'planSpoilt' | 'planLog' {
    if (this.officeClear()) return 'planGo';
    if (this.golubevAway()) return 'planEyes';
    // (the lead, B-41) Spoilt, and not yet seen: the wait is for him to look at it.
    if (this.logUnseen) return 'planLog';
    return this.logSpoiled ? 'planSpoilt' : 'planWait';
  }

  /**
   * Golubev's part of officeClear: (middles) taken away by his log (on his way aft with it, or at the captain's elbow),
   * by tea or by the alarm. At his set he never is: he does not leave it tonight.
   */
  golubevAway(): boolean {
    const gol = this.watch.golubev;
    return gol.offDuty || gol.isBusy() || this.watch.logAway();
  }

  /**
   * (V-12) Golubev's plate says what officeClear says of him. (middles) At his set he is listening with no end to it,
   * so the plate has no window then (its routine line still runs); while his log takes him aft, "Looking away" and the
   * seconds until he turns back.
   */
  override watchWindow(g: Guard): { watching: boolean; left: number } | undefined {
    // (wayin) Borovsky's plate says what the plan at the hatch says of him: looking away while he walks back to the
    // plank and takes a crate there, watching the hatch for the rest of his round.
    if (g === this.watch.borovsky) {
      if (this.watch.hatchShut || g.routineStep < 0) return undefined;
      return { watching: g.routineStep !== 0, left: g.windowLeftFor((i) => i !== 0) };
    }
    if (g !== this.watch.golubev) return super.watchWindow(g);
    if (!this.watch.logAway()) return undefined;
    return { watching: false, left: Math.max(0, this.watch.logBackAt - this.elapsed) };
  }

  /**
   * (U-5) Whether the wireless office is the gull's now: Golubev is away from his set (his log, the tea, the alarm),
   * and no man below has the wheel in his eye. At his set his eyes are shut but his ears are twice anyone's and the
   * wheel's click carries to him, so that is never "go".
   */
  officeClear(): boolean {
    if (!this.golubevAway()) return false;
    const w = this.wheel.pos;
    for (const c of this.watch.crew) {
      if (this.watch.onDeck.has(c)) continue;
      if (c === this.watch.chaikin && this.watch.atPeriscope()) continue;
      if (c.watches(w)) return false;
    }
    return true;
  }

  private knockSamovar(): void {
    this.samovarKnocked = true;
    this.boat.data = { ...this.boat.data, samovar: true };
    this.sfx('tea', this.inside(SPOT.samovar, SPOT.samovar.h), 2);
    this.sfx('bonk', this.inside(SPOT.samovar, SPOT.samovar.h), 0, 0.6);
    this.lastNoise = this.elapsed;
    this.beat('m4.samovar');
    this.watch.teaOnThePlates();
    this.raiseAlert('script', 8);
  }

  private pullLever(): void {
    this.alarmPulled = true;
    this.alarmAt = this.elapsed;
    this.boat.data = { ...this.boat.data, lever: true };
    this.beat('m4.alarm');
    this.watch.alarm();
    // It is very loud: the garrison will remember it.
    this.raiseAlert('script', 20);
  }

  protected override onTagged(g: Guard): void {
    if (g === this.watch.borovsky) this.watchedHatch = true;
    if (g === this.watch.golubev && this.objectiveState('scout') === 'active') {
      this.completeObjective('scout');
      this.beat('m4.golubev');
    }
  }

  protected override onItemGrabbed(it: Item): void {
    if (it !== this.wheel) return;
    // (middles) The wheel coming off its spindle: a click in steel. Golubev at his set hears it.
    if (this.aboard(this.wheel.pos)) {
      const before = this.heardByGolubev;
      this.heardByGolubev = false;
      this.steel(this.inside(SPOT.wheel, SPOT.wheel.h), HEARD.lift, false);
      if (this.heardByGolubev) this.watch.golubev.say(pool('m4', 'golubev').alarmed[1]!, 3);
      this.heardByGolubev ||= before;
    }
    this.completeObjective('wheel');
    this.setObjective('deliver', 'active');
    this.boat.data = { ...this.boat.data, wheel: false };
    this.beatOnce('m4.got_wheel');
  }

  protected override onTargetHit(t: PoopTarget): void {
    if (t !== this.logTarget || this.logSpoiled) return;
    this.logSpoiled = true;
    this.boat.data = { ...this.boat.data, log: true };
    this.completeObjective('log');
    this.beat('m4.log');
    // (middles) He regards it, decides the pipes are dripping, and takes it aft: the window. (the lead, B-41) Not at
    // his set, calm, he has not seen it yet: he takes it aft when he is (tick).
    this.logUnseen = !this.watch.takeLogAft();
  }

  /**
   * (middles) A gull on its feet on the pipe run leans out over its port edge to drop (towards the desks and tables
   * under it), so that a drop from the pipe over Golubev's desk lands on his log, whichever way the gull faces: from
   * the pipe's top, the drop's ordinary start is on the pipe itself. Elsewhere, as the base mission drops.
   */
  override spawnPoop(pos: V3, vel: V3, fromFlock = false): void {
    const g = this.gull;
    if (!fromFlock && g.mode === Mode.Ground && this.onPipes()) {
      const edge = this.inside({ a: FRAME.local(g.pos).a, c: PIPES.c0 - 0.08 }, pos.h);
      super.spawnPoop(edge, v3(0, 0, -0.5), fromFlock);
      return;
    }
    super.spawnPoop(pos, vel, fromFlock);
  }

  /** On its feet on top of the pipe run. */
  onPipes(): boolean {
    const g = this.gull;
    const l = FRAME.local(g.pos);
    // (wayin) To the hull's side: a gull walking along it is held there by the wall, its middle past the pipe's edge.
    return l.a > PIPES.a0 && l.a < PIPES.a1 && l.c > -INSIDE + RADIUS - 0.05 && l.c < PIPES.c1 + 0.05 && Math.abs(g.pos.h - RADIUS - PIPES.top) < 0.15;
  }

  protected override onFoodSecured(it: Item): void {
    if (this.supperDone || (it !== this.potato && it !== this.crust)) return;
    this.supperDone = true;
    this.completeObjective('supper');
  }

  protected override onItemDelivered(it: Item): void {
    if (it !== this.wheel) return;
    this.delivered = true;
    this.deliveredEarly = !this.watch.marshalArrived;
    this.completeObjective('deliver');
    if (!this.admitted) this.completeObjective('unseen');
    // Mrs Wimbush has it: she will see it home.
    this.wheel.take();
    this.deliveredAt = this.elapsed;
    this.beat('m4.delivered');
    if (this.watch.leaveGiven) this.beat('m4.leave');
    this.watch.onWheelHome();
  }

  /**
   * The file's last lines have been read (W-13): the sheet waits for the radio, `LAST_WORDS_S` after the wheel is home
   * at most. A wheel brought home after the Marshal's scene once ended the file under Mrs Wimbush's first word.
   */
  private lastWordsRead(): boolean {
    if (this.elapsed - this.deliveredAt > LAST_WORDS_S) return true;
    return this.radioHeld === 0 && this.teachFree() <= this.elapsed + 0.5;
  }

  /**
   * One incident, one rung. In a steel tube one man's whistle reaches every man aboard, and each would wonder aloud:
   * the questions that follow within a few seconds of the first are counted, but the ladder takes only the first.
   */
  override onGuardState(g: Guard, prev: GuardStateId, now: GuardStateId): void {
    const question = !g.civilian && now === GuardState.Suspicious && (prev === GuardState.Routine || prev === GuardState.Return || prev === GuardState.Distracted);
    if (question && this.elapsed - this.lastQuestion < QUESTION_SPELL) {
      this.stats.questions++;
      return;
    }
    if (question) this.lastQuestion = this.elapsed;
    super.onGuardState(g, prev, now);
  }

  override onGuardAlert(g: Guard): void {
    if (this.isCrew(g) && !this.admitted) {
      this.admitted = true;
      if (this.objectiveState('unseen') === 'active') this.setObjective('unseen', 'failed');
    }
    // One incident, one rung: a second man sure of it in the same few seconds is counted, and whistles, but the
    // ladder has already taken the step.
    if (!g.civilian && this.elapsed - this.lastSpotted < QUESTION_SPELL) {
      this.lastSpotted = this.elapsed;
      this.stats.spotted++;
      if (this.beak?.isMission) {
        this.stats.carryingSeen = true;
        this.stats.cleanEscape = false;
      }
      this.emitNoise(g.headPosition(), 32, 'whistle', g);
      return;
    }
    if (!g.civilian) this.lastSpotted = this.elapsed;
    super.onGuardAlert(g);
  }

  /** The gull goes out on the quay in a potato bucket: the controls go, and the review follows. */
  putInBucket(): void {
    if (this.inBucket) return;
    this.inBucket = true;
    const b = this.bucket;
    b.visible = true;
    const g = this.gull;
    // The wheel, if the gull has it, stays aboard.
    if (this.beak) {
      const it = this.beak;
      this.beak = undefined;
      if (it === this.wheel) it.placeHome();
      else it.drop(v3());
    }
    g.spawn(v3(b.pos.e, b.pos.n, b.pos.h + 0.45), FRAME.heading(0, -1));
    g.controlsEnabled = false;
  }

  /** Tests: the bridge hatch and the loading hatch's lids, once shut. */
  shutHatch(which: 'hatch' | 'bridge'): void {
    if (which === 'hatch' && !this.hatchLid) {
      this.hatchLid = FRAME.box(HATCH.a0, HATCH.a1, HATCH.c0, HATCH.c1, DECK - 0.15, DECK + 0.1, 'lid');
      this.world.addSolid(this.hatchLid);
      this.boat.data = { ...this.boat.data, hatch: false };
    } else if (which === 'bridge' && !this.bridgeLid) {
      this.bridgeLid = FRAME.box(SHAFT.a0, SHAFT.a1, SHAFT.c0, SHAFT.c1, BRIDGE - 0.15, BRIDGE + 0.05, 'lid');
      this.world.addSolid(this.bridgeLid);
      this.boat.data = { ...this.boat.data, bridge: false };
    }
  }

  get hatchOpen(): boolean {
    return !this.hatchLid;
  }

  // ------------------------------------------------------------------ the flight

  protected override onStart(): void {
    this.music('mission');
    this.beat('m4.start');
  }

  // ------------------------------------------------------------------ the review

  override primaryDone(): boolean {
    return this.delivered;
  }

  /** The diversions: the samovar and the lever. */
  get diversions(): number {
    return (this.samovarKnocked ? 1 : 0) + (this.alarmPulled ? 1 : 0);
  }

  /** Seen is a Hooligan; a diversion, a Saboteur; a question (the captain's lead included), a Shadow; nothing, a Ghost. */
  override approach(): Approach {
    const s = this.stats;
    if (s.spotted > 0) return APPROACHES.hooligan;
    if (s.watcherHits > 0 || this.diversions > 0) return APPROACHES.saboteur;
    if (s.questions > 0) return APPROACHES.shadow;
    return APPROACHES.ghost;
  }

  protected override resultLines(): [string, number][] {
    const lines: [string, number][] = [['The wheel brought to Mrs Wimbush', this.delivered ? 500 : 0]];
    if (this.delivered && this.deliveredEarly) lines.push(['Before the Marshal: home before he reached the casing', 100]);
    if (this.logSpoiled) lines.push(['The bearing log spoiled', 150]);
    if (this.delivered && !this.admitted) lines.push(['No bird: the crew admit to nothing', 100]);
    return lines;
  }

  protected override remarks(): string[] {
    const r: string[] = [];
    for (const c of M4_STORY.committee) {
      if (c.when === 'Always.') r.push(c.text);
      else if (c.when === 'The alarm was pulled.' && this.alarmPulled) r.push(c.text);
    }
    return r;
  }

  override debriefText(): string {
    return M4_STORY.debrief.standard;
  }

  override gradeBands(): GradeBand[] {
    return [
      [1650, 'A+', 'Distinguished Gull Cross'],
      [1350, 'A', 'Exemplary'],
      [950, 'B', 'Satisfactory'],
      [650, 'C', 'Adequate, with Reservations'],
      [0, 'D', 'Under Review'],
    ];
  }

  /** The personnel file's entries this run has earned (story/m4.ts `personnel`). */
  earned(): string[] {
    const out: string[] = [];
    if (this.delivered && !this.admitted) out.push('m4.no_bird');
    if (this.aboardEver && this.platesHeard === 0) out.push('m4.quiet_feet');
    if (this.logSpoiled) out.push('m4.illegible');
    if (this.watch.vestsPlayed) out.push('m4.vests');
    if (this.delivered && !this.flappedWithWheel) out.push('m4.did_not_flap');
    if (this.supperDone) out.push('m4.supper');
    if (this.heardByGolubev) out.push('m4.heard');
    if (this.inBucket) out.push('m4.bucket');
    return out;
  }

  /** "Crates left: 12". */
  cratesToast(n: number): string {
    return fill(toast('m4', 'crates'), { n });
  }

  /** The HUD's clock slot, worded as every file's is: what happens at that time, then the count. */
  clockLabel(n: number): string {
    return fill(toast('m4', 'clock'), { n });
  }

  /** Tests: straight past the opening. */
  skipTutorial(): void {
    /* File 4 has no tutorial step. */
  }

  /** Raise the alert ladder by a rung's worth (tests). */
  bump(): void {
    this.raiseAlert('spotted', HEAT.spotted);
  }
}
