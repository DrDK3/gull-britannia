/**
 * Mission 5 — The Dachshund Exchange. The Higher Ferry's first crossing, Tuesday 13 June 1967, 06.40, in mist.
 *
 * The Kommandatura proposes an exchange by a note in the Dorothy May's own pot: the skipper for the wheel, mid-river.
 * Lt Voronova runs it by protocol, and paragraph six has a net in it. Kapitänleutnant Krull crosses too, with his
 * dachshund, whose collar carries the week's post to Rostock on microfilm. Take the wheel from Mrs Wimbush, set it
 * down in the chalk circle mid-river and get out of the circle smartly, see the skipper freed, take the film from the
 * dog before the 07.05 leaves Britannia Halt, and bring it to the Dorothy May's pot. The level brief is
 * docs/story/missions/m5.md.
 *
 * What makes it File 5:
 * - The floating bridge No. 7 (m5ferry.ts) is a platform that moves (world.ts Platform): the gull rides her, lands on
 *   her and takes off from her; the party aboard is carried with her.
 * - Mist (mist.ts): everybody's sight is short over the water, the gull's included; the far bank fades in and out.
 * - The wind swings through the morning (world.shiftWind): south-south-east at first, south-west by the end.
 * - The dog (m5dog.ts), a watcher who cannot look up: he smells food, follows it, barks at it, and eats it; his
 *   collar can be reached only while he stands still for it.
 * - The courier is expected: the party aboard minds a gull only at the dog's collar or away with the post.
 *
 * The ways to the film, each found by watching the dog: Mrs Pascoe's pasty (he eats; Krull pleads with him), Borovsky
 * at the gate (he holds the dog while Krull finds his papers), a drop on Krull's coat (the dog let off the lead), or
 * the Padre's service (Krull picks him up, under his own nose: loud).
 */
import { HEAT } from './alert';
import { JUST_A_GULL, type Conspicuousness } from './conspicuous';
import { windOf } from './flight/wind';
import { Guard, GuardState, type GuardStateId, type NoiseKind } from './guard';
import { Mode, RADIUS, STANDARD_PROFILE, type Perch } from './gull';
import { ItemState, type Item } from './items';
import { CoatPlan, LONG_WAY, NET_OVER, lunchNoted } from './m5coat';
import { NOSE } from './m5dog';
import { AHEAD, BERTH_D, BERTH_K, CIRCLE, HALF_BEAM, HALF_LEN, MID, MID_OUT, PADDLE_PORT, PADDLE_STBD, PARTS, RAMP_END, RAMP_HALF, ROUTE, SECOND_DWELL, TOWER, T_ARRIVE, T_DEPART, T_MID0, T_MID_OUT, ferryLocal, midThird, onCarDeck, onFerry } from './m5ferry';
import { HALT, HALT_YAW, M5Watch, NET_FOLD, T_TRAIN, clockAt } from './m5watch';
import { Mist } from './mist';
import { DELIVERY_REACH, Mission, type DropPoint, type GradeBand, type MissionConditions, type MissionEvent, type Objective, type Prop } from './mission';
import { AllyGull } from './parade';
import { APPROACHES, type Approach } from './scoring';
import { M5_STORY, perch, secondOf, sittingBeat, sittingObjective, type CastId, type Sitting } from './story';
import { STEAMER_BERTH, STEAMER_PADDLE, steamerSolids } from './steamer';
import { dist, dist2d, insideSolid2d, v3, type Platform, type Solid, type V3, type World } from './world';
import type { Lesson } from './coach';

const PI = Math.PI;

/**
 * Tuesday 13 June 1967, 06.40 British Summer Time (05.40 UTC). Two days after springs: the morning's high water about
 * 07.10 BST, put at 4.8 m above chart datum (an estimate from the moon, not a 1967 tide table: SOURCES.md), so the
 * tide is "on the make" and the ferry's ramps meet the slips. A low sun in the east; mist on the river (fiction: the
 * week was dry and settled). Seven knots from south-south-east, swinging south-west through the morning.
 */
export const M5_CONDITIONS: MissionConditions = {
  startTime: '1967-06-13T05:40:00Z',
  windKn: 7,
  windFromDeg: 160,
  hwTime: '1967-06-13T06:10:00Z',
  hwHeightM: 4.8,
  lwHeightM: 0.7,
  sky: 'hazy',
};
/** How gusty File 5's wind is: light. */
export const M5_GUST = 0.14;
/** The water at the start (m ODN), from M5_CONDITIONS' tide (tested). */
export const M5_WATER = 2.12;
/** The wind's swings: from where, to where, when and over how long (s); a shift of wind is a beat. */
export const WIND_SWINGS = [
  { at: 150, fromDeg: 200, kn: 7.5, over: 40 },
  { at: 400, fromDeg: 235, kn: 8, over: 60 },
] as const;
/** The mist (mist.ts): drawn visibility 260 to 700 m; a gull made out at about a thirteenth of that over the water. */
export const M5_MIST = { seed: 613, thick: 700, thin: 260, period: 38, makeOut: 0.075, top: 9, rise: 14, clear: 90, burnFrom: 500, burnBy: 900 };
/** (secondlook) A gull aboard this near the chalk circle (m) is turned to it when mid-river comes. */
const SHOWN_WITHIN = 14;
/** Out of the circle within this long, or the net comes down (s); the net holds this long (s); "smartly" (s). */
export const CIRCLE_TIME = 4;
export const NET_HOLD = 3;
export const SMARTLY = 2;
/** Near enough the collar to be at it (m). */
export const AT_COLLAR = 1.6;
/** Questions within this many seconds of the last are one incident on the alert ladder (s). */
export const QUESTION_SPELL = 4;

/** Where things are in the town (e, n). */
// (the lead, O-38) PS Duke of Devonshire's figures and solids are her own module's now (she sails in other files):
// File 5 lays her at her buoy from the same ones.
export { STEAMER_FUNNEL, STEAMER_MAST, STEAMER_PADDLE, steamerSolids } from './steamer';

export const M5 = {
  /** The Floating Bridge inn's roof, by the Dartmouth slip: Mrs Wimbush and the wheel. */
  inn: { e: -270.5, n: 955.75 },
  /** PS Duke of Devonshire, laid up on the Kingswear side just below the ferry: her middle and heading. */
  steamer: { e: STEAMER_BERTH.e, n: STEAMER_BERTH.n, yaw: STEAMER_BERTH.yaw },
  /** Mrs Pascoe's sill in Bayard's Cove (File 1's). */
  sill: { e: -312.8, n: 40.2 },
  /** The Dorothy May, back at her mooring (File 1's). */
  dorothy: { e: -318, n: 392, yaw: 0.05 },
};

const P = (id: string) => perch('m5', id);

/** Who says a beat's lines aloud in the scene: the cast's id to the game's. */
const SPEAKER_IDS: Partial<Record<CastId, string>> = { voronova: 'voronova', skipper: 'skipper', krull: 'krull', borovsky: 'borovsky', kulik: 'kulik', pascoe: 'baker', marshal: 'general', dunayev: 'corporal', osipov: 'osipov', grushkov: 'grushkov' };

/** (edge) Her lattice gates among her parts (Kingswear's end, Dartmouth's), how high one is, and how long it runs (s). */
const GATES = ['gate-k', 'gate-d'].map((id) => PARTS.findIndex((p) => p.id === id)) as [number, number];
const GATE_H = 1.2;
const GATE_S = 4;

/** File 5's lesson at the dog, and the same lesson while Borovsky has him at the gate (D51). */
const COLLAR_TEXT = 'The collar is in reach only while the dog stands still: eating, held, or off the lead.';
const COLLAR_GO = 'Borovsky has the dog by the collar. {land} beside the dog, then {interact}.';

/** How the film was taken: what the dog was doing. */
export type FilmHow = 'pasty' | 'food' | 'borovsky' | 'coat' | 'padre' | 'other';

export class Mission5 extends Mission {
  ferry!: Platform;
  ferryProp!: Prop;
  netProp!: Prop;
  dogProp!: Prop;
  wheel!: Item;
  film!: Item;
  pasty!: Item;
  /** (sitting5, D218) The second sitting's coat, lunches and plan (m5coat.ts); the first has none. */
  coat: CoatPlan | undefined;
  crust!: Item;
  circle!: DropPoint;
  pot!: DropPoint;
  wimbush!: AllyGull;
  watch!: M5Watch;
  mist = new Mist(M5_MIST);
  /** The exchange: when the wheel went into the circle; when the gull left it; netted. */
  exchangeAt = -1;
  leftCircleAt = -1;
  kulikNetted = false;
  /** The film: taken (when, how), delivered. */
  filmAt = -1;
  filmHow: FilmHow | undefined;
  delivered = false;
  /** The pasty taken from Mrs Pascoe's sill; Comrade Coco ate it. */
  pastyTaken = false;
  pastyEaten = false;
  /** Krull's coat hit; the Padre finished. */
  coatHit = false;
  serviceOk = false;
  /** The dog: tagged; first smelt the beak; carrying food near him not to lure him (the narrator). */
  dogTagged = false;
  dogFood = false;
  /** Borovsky has done his kindness (the narrator's borovsky_after reads these two). */
  netted = false;
  readonly netMan = { caught: false };
  /** Why it was lost, if it was. */
  lostTo: 'net' | 'exchange' | 'early' | 'train' | 'lockdown' | undefined;
  /**
   * (lastfiles, V-7) Mid-river passed on the way out without the wheel: the exchange is put to the return crossing,
   * which turns round as soon as Krull is off (SECOND_DWELL). Missing that too loses the file.
   */
  second = false;
  /**
   * (secondlook, row 20) The wait for mid-river on the way out is not the clock's last two minutes, though it is two
   * minutes long: with every line urgent from the start, the briefing's first two cut each other off and were not heard.
   */
  override get clockUrgentS(): number {
    return super.clockUrgentS - (this.midStart === T_MID_OUT && this.elapsed < T_MID_OUT ? T_MID0 - T_MID_OUT : 0);
  }

  /** When mid-river begins and ends (s) on the crossing that counts: the exchange must be made between them. */
  get midStart(): number {
    if (!this.second && this.sitting !== 2) return T_MID_OUT;
    return midThird(this.second ? this.watch.returnAt : undefined).t0;
  }
  get midEnd(): number {
    return midThird(this.second ? this.watch.returnAt : undefined).t1;
  }
  /** Seconds ridden on the ferry; seconds the dog has smelt the beak. */
  rode = 0;
  private readonly beatsPlayed = new Set<string>();
  private dogTagT = 0;
  private lastQuestion = -100;
  private lastSpotted = -100;
  private heavyOn = false;
  private netFrom = -1;
  private warnedMid = false;
  /** (secondlook) The crossing (the second or not) on which the gull has been turned to the circle at mid-river. */
  private shownCircle?: boolean;
  private windNext = 0;
  private krullTold = false;
  /** Krull's remark over the empty canister can be read over his head this near (m): beyond it Mother has it (W-12). */
  static readonly KRULL_HEARS_M = 55;
  private splats: { x: number; c: number; up: number }[] = [];

  /** File 5's lessons (coach.ts): each new thing, one sentence, when it first matters. */
  lessons: Lesson[] = [
    {
      id: 'heavy5',
      optional: true,
      when: (m) => !!m.beak?.heavy,
      text: 'The wheel is heavy: flying with it is slow, and loud.',
      done: (_m, s) => s.shown > 8,
    },
    {
      id: 'ride',
      optional: true,
      when: (m) => (m as Mission5).nearFerry(40) && (m as Mission5).rode < 1,
      text: 'The ferry is a roof that moves. Land on her and she carries you.',
      done: (m) => (m as Mission5).rode > 4,
    },
    {
      id: 'circle',
      pressing: true,
      optional: true,
      when: (m) => m.beak === (m as Mission5).wheel && (m as Mission5).nearFerry(25),
      text: (m) => ((m as Mission5).midRiver() ? ((m as Mission5).atCircle() ? 'Mid-river: set the wheel in the chalk circle with {interact}.' : 'Mid-river: {land} in the chalk circle by the port paddle box.') : (m as Mission5).crossingPrompt()),
      // (W-12) Until mid-river it is a wait and nothing else: the radio may talk over it.
      idle: (m) => !(m as Mission5).midRiver() && !(m as Mission5).netInCall(),
      done: (m) => (m as Mission5).exchangeAt >= 0,
    },
    {
      id: 'nose',
      pressing: true,
      optional: true,
      when: (m) => (m as Mission5).exchangeAt >= 0 && (m as Mission5).dogDistance() < 25,
      text: 'The dog cannot look up, but he smells food in your beak, and follows it.',
      done: (_m, s) => s.shown > 10,
    },
    {
      id: 'collar',
      pressing: true,
      optional: true,
      // (the lead, D51) With the collar in reach the snatch is the prompt, not the lesson: the literal stranger stood
      // beside the held dog at the gate, on every start, with this lesson on the screen over the action.
      when: (m) => (m as Mission5).exchangeAt >= 0 && (m as Mission5).dogDistance() < 12 && (m as Mission5).filmAt < 0 && !(m as Mission5).collarInReach(),
      // While Borovsky has him at the gate (Krull head down in his papers), the lesson is the moment itself.
      text: (m) => ((m as Mission5).heldAtGate() ? COLLAR_GO : COLLAR_TEXT),
      done: (m) => (m as Mission5).filmAt >= 0,
    },
  ];

  /** (sitting5) No lesson of any kind in a second sitting (coach.ts `Teaches`). */
  noKite?: boolean;

  constructor(world: World, seed = 1967, sitting: Sitting = 1) {
    super(world, seed);
    this.sitting = sitting;
    // Seven knots from south-south-east, light gusts: it swings round through the morning (WIND_SWINGS).
    world.setWind(windOf(M5_CONDITIONS, seed, M5_GUST));
  }

  /** What the perches are there to watch (Mission.perchLooks): the gull turns to it as it settles. */
  protected override perchLooks(): Record<string, V3 | undefined> {
    return {
      // The whole crossing: the floating bridge at her berth on this side.
      'steamer:box': this.propAt('ferry', 1.5),
      'dorothy:wheelhouse': this.propAt('dorothy:pot', 0.3),
    };
  }

  protected setup(): void {
    this.id = 'm5';
    this.alarmedBeat = 'm5.alarmed';
    this.lunchExpected = false;
    this.title = M5_STORY.title;
    this.parTime = 540;
    // handoff: (afloat) the scenery's own Duke of Devonshire too (src/render/afloat/lying1967.ts): the mission draws her.
    // handoff: (trains) File 5 runs its own 07.05 to Britannia Halt: the branch's timetabled trains and gates stay away.
    this.hiddenVessels = ['Dartmouth Higher Ferry', 'PS Duke of Devonshire', 'railway'];
    const W = this.world;

    // Mrs Wimbush on the Floating Bridge's roof with the wheel, and the gull beside her, facing the ferry.
    const roof = W.highestNear(M5.inn.e, M5.inn.n, 1.2);
    const toFerry = onFerry(BERTH_D, 0, 0);
    const look = Math.atan2(toFerry.e - roof.e, toFerry.n - roof.n);
    this.spawnGull(v3(roof.e - 0.6, roof.n - 0.8, roof.h + RADIUS + 0.03), look);
    // The first sight: low behind the gull to the floating bridge at her berth, under the Ready card.
    // handoff: (footing) 2 m behind (was 3, side -1.5, up 1): the finer bake of 2026-12 draws the taller house south-west of the inn
    // where it stands, and 3 m back put the camera inside it.
    this.gateView = { toward: { e: toFerry.e, n: toFerry.n }, dist: 2, up: 0.8, pitchDeg: -0.5, side: -1.2 };
    this.addPerch('inn', roof, P('inn').name, P('inn').hint);
    this.wimbush = new AllyGull('Mrs Wimbush', v3(roof.e + 0.7, roof.n + 0.4, roof.h + 0.25), { x: 0, y: 0, z: 0 }, this.rng);
    this.wimbush.yaw = look;
    this.allies.push(this.wimbush);
    this.wheel = this.addItem('wheel', v3(roof.e + 0.2, roof.n - 0.1, roof.h + 0.02), 0.3, 'Mrs Wimbush');
    this.wheel.untidied = true;

    this.buildFerry();
    this.buildSteamer();
    this.buildShore();

    // Everybody (m5watch.ts).
    this.watch = new M5Watch(this);
    this.director = this.watch;
    this.film = this.addItem('film', this.watch.dog.collar(), 0, 'the dog’s collar');
    this.dogProp = this.addProp({ id: 'oberst', kind: 'dachshund', pos: { ...this.watch.dog.pos }, yaw: this.watch.dog.yaw, data: { moving: true, doing: 'heel', phase: 0, bark: 0, t: 0, ...(this.sitting === 2 ? { buttons: 2 } : {}) } });
    this.film.untidied = true;
    this.film.watched = true;
    this.film.locked = true;
    this.addGulls();
    const again = this.sitting === 2;
    const O = (id: string) => sittingObjective('m5', id, this.sitting);
    if (again) {
      // (sitting5, D218) The skipper's pasty, and the next off Mrs Pascoe's tray. (play10, B-9) His is aboard with him,
      // on the starboard paddle box, out of the dog's reach (it was on the Dorothy May: five flights of the river). No
      // lessons, every order open from the first second, and the marker follows the plan (currentTarget).
      const box = this.perchOf('paddlebox:stbd').pos;
      const lie = onFerry(BERTH_D, 0.45, (PADDLE_STBD.c0 + PADDLE_STBD.c1) / 2 + 0.35);
      const theirs = this.addItem('pasty', v3(lie.e, lie.n, box.h), 0.4, 'the skipper');
      theirs.untidied = true;
      const tray = this.addItem('pasty', { ...this.pasty.home.pos }, 0.4, 'Mrs Pascoe’s sill');
      tray.state = ItemState.Taken;
      this.coat = new CoatPlan(this, theirs, tray);
      this.lessons = [];
      this.noKite = true;
      this.lessonsSkipped = true;
    }

    // Objectives, in the story's order.
    if (again) this.addObjective('coat', O('coat'), () => this.coat!.mark());
    this.addObjective('wheel', O('wheel'), () => (this.wheel.state === ItemState.Placed ? this.wheel.pos : undefined));
    this.addObjective('circle', O('circle'), () => this.circle.pos);
    this.addObjective('released', O('released'), () => this.watch.skipper.pos, false, 'hidden');
    this.addObjective('film', O('film'), () => (this.film.state === ItemState.Placed ? this.film.pos : undefined), false, 'hidden');
    this.addObjective('deliver', O('deliver'), this.pot.pos, false, 'hidden');
    if (!again) this.addObjective('pasty', O('pasty'), () => (this.pasty.state === ItemState.Placed && !this.pastyTaken ? this.pasty.pos : undefined), true, 'active');
    this.addObjective('service', O('service'), undefined, true, 'active');
  }

  /** The floating bridge: her solids as one platform, her prop, her perches, the chalk circle, Kulik's net. */
  private buildFerry(): void {
    const W = this.world;
    const deck = W.waterLevel + 1.0;
    const mid = onFerry(BERTH_D, 0, 0);
    const solids: Solid[] = PARTS.map((p) => {
      const b = ROUTE.box(BERTH_D + p.x0, BERTH_D + p.x1, p.c0, p.c1, deck + p.h0, deck + p.h1, p.id);
      if (p.see) b.sight = false;
      return b;
    });
    this.ferry = W.addPlatform('ferry', solids);
    // (edge) At Dartmouth her gate there is back.
    solids[GATES[1]]!.h1 -= GATE_H;
    this.ferryProp = this.addProp({ id: 'ferry', kind: 'floating_bridge', pos: v3(mid.e, mid.n, deck), yaw: AHEAD, data: { moving: true, paddle: 0, rampK: 0, rampD: 1, gateK: 0, gateD: 1, splats: this.splats } });
    // Perches aboard: the tower's roof (the Padre's pulpit), the port paddle box by the circle, the starboard one.
    const at = (x: number, c: number, up: number) => v3(onFerry(BERTH_D, x, c).e, onFerry(BERTH_D, x, c).n, deck + up);
    this.addPerch('tower', at(TOWER.x1 - 0.5, (TOWER.c0 + TOWER.c1) / 2, TOWER.top), P('tower').name, P('tower').hint);
    // (sitting5) In the second sitting Kulik has the port box: nobody else lands there.
    if (this.sitting !== 2) this.addPerch('paddlebox', at(0, (PADDLE_PORT.c0 + PADDLE_PORT.c1) / 2, PADDLE_PORT.top), P('paddlebox').name, P('paddlebox').hint);
    this.addPerch('paddlebox:stbd', at(0, (PADDLE_STBD.c0 + PADDLE_STBD.c1) / 2, PADDLE_STBD.top), 'Starboard paddle box', 'Across the deck from the circle. The dog’s side, mostly.');
    this.circle = this.addDrop('circle', at(CIRCLE.x, CIRCLE.c, 0.05), 'the chalk circle', ['wheel'], 'nest', CIRCLE.r);
    this.netProp = this.addProp({ id: 'net', kind: 'kulik_net', pos: at(CIRCLE.x, CIRCLE.c, 0), yaw: AHEAD, visible: false });
  }

  /** PS Duke of Devonshire, laid up off Kingswear: a perch with the whole crossing below it. */
  private buildSteamer(): void {
    const W = this.world;
    const s = M5.steamer;
    const wl = W.waterLevel;
    const sy = -s.yaw;
    const fw = (a: number, c: number) => ({ e: s.e + a * Math.sin(s.yaw) + c * Math.cos(s.yaw), n: s.n + a * Math.cos(s.yaw) - c * Math.sin(s.yaw) });
    const box = (a: number, c: number, hx: number, hy: number, h0: number, h1: number, tag: string) => ({ solid: this.box(fw(a, c).e, fw(a, c).n, sy, hx, hy, wl + h0, wl + h1, tag), dh0: h0, dh1: h1 });
    this.addProp({
      id: 'steamer',
      kind: 'paddle_steamer',
      pos: v3(s.e, s.n, wl),
      yaw: s.yaw,
      float: 0,
      data: { name: 'DUKE OF DEVONSHIRE' },
      solids: steamerSolids(box, (a, c, r, h0, h1, tag) => ({ solid: this.cyl(fw(a, c).e, fw(a, c).n, r, wl + h0, wl + h1, tag), dh0: h0, dh1: h1 })),
    });
    // Her saloon's roof, aft: the whole crossing in view over her paddle box.
    const top = fw(-9, -1.5);
    this.addPerch('steamer:box', v3(top.e, top.n, wl + 3.9), P('steamer').name, P('steamer').hint);
  }

  /** Spots on the steamer's paddle boxes where the congregation waits. */
  steamerSpot(i: number): V3 {
    const s = M5.steamer;
    const c = 5 + i * 0.8;
    return v3(s.e + c * Math.cos(s.yaw) + (i - 1) * Math.sin(s.yaw), s.n - c * Math.sin(s.yaw) + (i - 1) * Math.cos(s.yaw), this.world.waterLevel + STEAMER_PADDLE.hub + STEAMER_PADDLE.r + 0.25);
  }

  /** The Dartmouth slip's staff car, the Kingswear gate, Britannia Halt, Mrs Pascoe's sill, the Dorothy May. */
  private buildShore(): void {
    const W = this.world;
    const g = (p: { e: number; n: number }) => W.groundAt(p.e, p.n);
    // The staff car on the Dartmouth slip (it has not started since March), and a seat in it for the Marshal.
    const car = ROUTE.at(BERTH_D - 38, 3);
    const ch = g(car);
    this.addProp({ id: 'staff-car', kind: 'staff_car', pos: v3(car.e, car.n, ch), yaw: AHEAD, solids: [{ solid: this.box(car.e, car.n, -AHEAD, 0.9, 2.3, ch, ch + 1.5, 'car'), dh0: 0, dh1: 0 }] });
    const seat = ROUTE.at(BERTH_D - 38.6, 3.35);
    this.addProp({ id: 'car-seat', kind: 'bench', pos: v3(seat.e, seat.n, ch), yaw: AHEAD, visible: false });
    // The Kingswear gate: two posts and a lattice gate standing open; the post is a perch.
    const post = ROUTE.at(BERTH_K + 32.5, -4.6);
    const ph = g(post);
    this.addProp({ id: 'gate', kind: 'ferry_gate', pos: v3(post.e, post.n, ph), yaw: AHEAD, solids: [{ solid: this.cyl(post.e, post.n, 0.14, ph, ph + 1.7, 'gatepost'), dh0: 0, dh1: 0 }] });
    this.addPerch('gate', v3(post.e, post.n, ph + 1.7), 'The Kingswear gate post', 'Borovsky’s gate. He feeds gulls here when nobody is looking.');
    // Britannia Halt: a short platform by the line, a lamp, a nameboard.
    const hy = HALT_YAW;
    const hh = Math.max(g(HALT.wait), g({ e: HALT.e, n: HALT.n })) + 0.25;
    this.addProp({ id: 'halt', kind: 'halt', pos: v3(HALT.e, HALT.n, hh), yaw: hy, solids: [{ solid: this.box(HALT.e, HALT.n, -hy, 1.3, 8, hh - 1.2, hh, 'platform'), dh0: 0, dh1: 0 }] });
    const lamp = { e: HALT.e + Math.sin(hy) * 5 + Math.cos(hy) * 0.9, n: HALT.n + Math.cos(hy) * 5 - Math.sin(hy) * 0.9 };
    this.addProp({ id: 'halt-lamp', kind: 'quay_lamp', pos: v3(lamp.e, lamp.n, hh), yaw: hy, solids: [{ solid: this.cyl(lamp.e, lamp.n, 0.1, hh, hh + 3.6), dh0: 0, dh1: 0 }] });
    this.addPerch('halt', v3(lamp.e, lamp.n, hh + 3.6), P('halt').name, P('halt').hint);
    // Mrs Pascoe's sill, a fresh pasty on it.
    const sill = M5.sill;
    const sh = g(sill) + 1.02;
    this.addProp({ id: 'sill', kind: 'sill', pos: v3(sill.e, sill.n, sh), yaw: PI / 2, solids: [{ solid: this.box(sill.e, sill.n, 0, 0.25, 0.55, sh - 0.08, sh), dh0: 0, dh1: 0 }] });
    this.addPerch('sill', v3(sill.e - 0.05, sill.n + 0.35, sh), P('sill').name, P('sill').hint);
    this.pasty = this.addItem('pasty', v3(sill.e, sill.n - 0.2, sh), 0.4, 'Mrs Pascoe’s sill');
    // Borovsky's crust, in his pocket until he throws it.
    this.crust = this.addItem('crust', v3(), 0, 'Borovsky');
    this.crust.state = ItemState.Taken;
    // The Dorothy May at her mooring, the pot on her afterdeck: the drop.
    const dm = M5.dorothy;
    const wl = W.waterLevel;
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
    const potAt = v3(dm.e - Math.sin(dm.yaw) * 3, dm.n - Math.cos(dm.yaw) * 3, wl + deck);
    this.addProp({ id: 'dorothy:pot', kind: 'lobster_pot', pos: potAt, yaw: dm.yaw, float: deck });
    this.addPerch('dorothy:wheelhouse', v3(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, wl + deck + 1.9), 'The Dorothy May’s wheelhouse', 'Her pot is ours again.');
    this.pot = this.addDrop('dorothy:pot', v3(potAt.e, potAt.n, potAt.h + 0.3), 'the Dorothy May’s pot', ['film'], 'lobster_pot', 2.6);
  }

  /** Gulls about the place: on the Kingswear slip by Borovsky (he feeds them), the inn's roof, circling in the mist. */
  private addGulls(): void {
    const W = this.world;
    const f = this.flock;
    for (const [a, c] of [
      [BERTH_K + 30, 2.5],
      [BERTH_K + 33, 4],
    ] as const) {
      const p = ROUTE.at(a, c);
      f.addLoafer(v3(p.e, p.n, W.groundAt(p.e, p.n)), PI, true);
    }
    f.addLoafer(v3(M5.inn.e - 3, M5.inn.n + 1, W.cellTop(M5.inn.e - 3, M5.inn.n + 1)), PI * 0.3, true);
    f.addCircler(v3(-120, 1130, W.waterLevel + 26), 30, true);
    f.addCircler(v3(-30, 1250, W.waterLevel + 20), 22, false);
  }

  // ------------------------------------------------------------------ where things are

  /** Where a person (or, with `dog`, the dog) can stand at (e, n): the ferry's car deck, a ramp down on its slip, or the ground. Undefined over the water or on the ferry's boxes. */
  standAt(e: number, n: number, dog = false): number | undefined {
    const w = this.watch;
    const l = ferryLocal(w.s, { e, n });
    if (Math.abs(l.x) <= HALF_LEN && Math.abs(l.c) <= HALF_BEAM) return !dog || onCarDeck(l.x, l.c, 0.1) ? w.deck : undefined;
    const end = l.x > 0 ? 1 : -1;
    if (Math.abs(l.x) <= RAMP_END && Math.abs(l.c) <= RAMP_HALF) {
      if (!w.rampDown(end)) return dog ? undefined : w.deck - 0.12;
      const tip = onFerry(w.s, end * RAMP_END, l.c);
      const land = this.world.groundAt(tip.e, tip.n);
      const k = (Math.abs(l.x) - HALF_LEN) / (RAMP_END - HALF_LEN);
      return w.deck + (land - w.deck) * k;
    }
    const hy = HALT_YAW;
    const de = e - HALT.e;
    const dn = n - HALT.n;
    const along = de * Math.sin(hy) + dn * Math.cos(hy);
    const across = de * Math.cos(hy) - dn * Math.sin(hy);
    const halt = this.props.find((p) => p.id === 'halt');
    if (halt && Math.abs(along) < 8 && Math.abs(across) < 1.3) return halt.pos.h;
    const gr = this.world.groundAt(e, n);
    return gr < this.world.waterLevel + 0.05 ? undefined : gr;
  }

  /** Within `r` m (in plan) of the ferry's middle. */
  nearFerry(r: number): boolean {
    return dist2d(this.gull.pos, onFerry(this.watch.s, 0, 0)) < r;
  }

  /** The gull is on the ferry (standing on her). */
  aboard(): boolean {
    return this.gull.riding === this.ferry;
  }

  /** She is mid-river on the crossing that counts: the middle of the way out (MID_OUT to MID.s1), or the middle third of the return (V-7). */
  midRiver(): boolean {
    const t = this.elapsed;
    const s = this.watch.s;
    if (s < (this.second || this.sitting === 2 ? MID.s0 : MID_OUT) || s > MID.s1) return false;
    return this.second ? t >= this.watch.returnAt : t <= this.midEnd + 0.5;
  }

  /** (D51) The film on the collar, the dog standing still for it, and the gull near enough with an empty beak. */
  collarInReach(): boolean {
    return !this.beak && this.film.isGrabbable() && dist(this.gull.pos, this.film.pos) < 2.6;
  }

  /** (D51) Borovsky has the dog by the collar at his gate while Krull finds his papers: the quiet way's moment. */
  heldAtGate(): boolean {
    return this.watch.gateHold && this.watch.dog.doing === 'held' && this.film.state === ItemState.Placed;
  }

  /** (secondlook, row 20) At mid-river the marker stands on the circle until the gull is in it: from the paddle box, 4 m off, it was gone and the box's own roof hid the circle. */
  override markerNear(): number | undefined {
    return !this.exchanged && this.beak === this.wheel && this.midRiver() ? this.circle.radius : undefined;
  }

  /** (V-7) The wheel in the beak and the circle in reach to take it now. */
  atCircle(): boolean {
    return !!this.beak && this.dropInRange(this.beak) === this.circle;
  }

  dogDistance(): number {
    return dist(this.gull.pos, this.watch.dog.pos);
  }

  /** The gull is at the dog's collar (and the film is still on it). */
  atCollar(): boolean {
    // (A gull beside a dog on the move is only beside a dog: the collar is a matter only while it is in reach.)
    return this.film.state === ItemState.Placed && !this.film.locked && dist(this.gull.pos, this.film.pos) < AT_COLLAR;
  }

  get exchanged(): boolean {
    return this.exchangeAt >= 0;
  }

  // ------------------------------------------------------------------ the beats

  /** Play a beat of the script: radio lines on the radio, `aloud` lines over the speaker's head, a few seconds apart. */
  beat(id: string): void {
    // (sitting) A second sitting says its own for this moment, or nothing.
    const b = sittingBeat(id, this.sitting);
    if (!b) return;
    let delay = 0;
    for (const l of b.lines) {
      if (l.aloud) {
        const who = SPEAKER_IDS[l.speaker] ?? l.speaker;
        const show = () => this.sayAloud(who, l.text);
        if (delay <= 0) show();
        else this.after(delay, show);
        delay += Math.max(2.6, l.text.length / 15);
      } else {
        const e = () => this.sayStory(b.lines, b.lines.indexOf(l)); // (U-3) through say: a line that teaches waits for room; (W-12) colour that keeps waits for quiet
        if (delay <= 0) e();
        else {
          this.after(delay, e);
          // (Timers due together fire last-first: keep the lines in order.)
          delay += 0.05;
        }
      }
    }
  }

  beatOnce(id: string): void {
    if (this.beatsPlayed.has(id)) return;
    this.beatsPlayed.add(id);
    this.beat(id);
  }

  hasPlayed(id: string): boolean {
    return this.beatsPlayed.has(id);
  }

  /** Every beat played this run (tests). */
  played(): string[] {
    return [...this.beatsPlayed];
  }

  sayAloud(who: string, text: string, t = 3.6): void {
    const g = this.guards.find((x) => x.id === who);
    if (g) {
      g.say(text, t);
      return;
    }
    const n = this.npcs.find((x) => x.id === who);
    if (n) n.speech = { text, t };
  }

  // ------------------------------------------------------------------ the rules

  /**
   * How noteworthy the gull is to a man. The courier is expected: the party aboard and Krull mind a gull only at the
   * dog's collar or away with the post. Borovsky sees nothing, on principle. Everyone else as the base mission judges.
   */
  override noteworthiness(g: Guard, d: number): number {
    if (g === this.watch.borovsky) return 0;
    if (this.watch.party.includes(g) || g === this.watch.krull) {
      if (this.beak === this.film) return 1.4;
      if (this.atCollar()) return 1.0;
      // (sitting5) The party has been told about lunch.
      return this.coat && !this.coat.open ? lunchNoted(this, d, g === this.watch.krull) : 0;
    }
    return super.noteworthiness(g, d);
  }

  override conspicuousnessFor(g: Guard, d: number): Conspicuousness {
    if (g === this.watch.borovsky) return { value: 0, reason: JUST_A_GULL };
    if (this.watch.party.includes(g) || g === this.watch.krull) {
      if (this.beak === this.film) return { value: 1, reason: 'carrying the post' };
      if (this.atCollar()) return { value: 0.8, reason: 'at the dog’s collar' };
      if (this.coat && !this.coat.open && lunchNoted(this, d, false) > 0) return { value: 0.6, reason: 'carrying lunch' };
      return { value: 0, reason: 'the courier: expected' };
    }
    return super.conspicuousnessFor(g, d);
  }

  /** The mist: everyone's sight. */
  override sightLimit(a: V3, b: V3): number {
    return this.mist.sightAlong(a, b, this.world.waterLevel);
  }

  override visibility(): number {
    return this.mist.visibility();
  }

  /**
   * (V-1) The landing assist does not bring the gull down in the chalk circle before mid-river: the exchange is a step
   * into it and straight out again, in the party's sight, and the file's own prompt says when ("Hold on to the wheel
   * until mid-river."). (lastfiles, V-7) Mid-river it does: the literal stranger, aboard with the wheel from the eighth
   * second, hopped from paddle box to paddle box beside the circle through both crossings and never reached it. The
   * prompt in the circle names the way out ({flap}). The film's pot is a drop like any other.
   */
  override dropTakesNow(d: DropPoint): boolean {
    return d !== this.circle || (this.midRiver() && !this.exchanged);
  }

  /** The circle takes the wheel only mid-river, by the protocol. */
  override dropInRange(it: Item, slack = 1): DropPoint | undefined {
    const d = super.dropInRange(it, slack);
    if (d === this.circle && (!this.midRiver() || this.exchanged)) return undefined;
    return d;
  }

  /** The dog barked at something: the people near him look where he points. */
  dogBark(at: V3): void {
    const dog = this.watch.dog;
    this.sfx('bark', dog.pos, -2, 1);
    if (this.coat && !this.coat.barkHeeded()) return;
    for (const g of [...this.watch.party, this.watch.krull]) if (dist(g.pos, dog.pos) < 16) g.hearNoise(at, 'call');
  }

  /** The Padre has finished. */
  serviceFinished(): void {
    this.serviceOk = true;
    this.completeObjective('service');
  }

  /** Borovsky throws the gull a crust. */
  throwCrust(at: V3): void {
    const c = this.crust;
    c.pos = v3(at.e, at.n, (this.standAt(at.e, at.n) ?? at.h) + 0.02);
    c.state = ItemState.Loose;
    c.vel = v3();
    this.netted = true;
    this.beatOnce('m5.borovsky');
  }

  /** The 07.05 has gone: with the film, if it is still on the collar. */
  trainLeaves(): void {
    if (this.film.state === ItemState.Placed) this.lost('train');
  }

  /** The operation is lost, and why. */
  lost(why: NonNullable<Mission5['lostTo']>): void {
    if (this.completed || this.lostTo) return;
    this.lostTo = why;
    this.after(1.5, () => this.beat('m5.compromised'));
    this.compromise(7);
  }

  // ------------------------------------------------------------------ each step

  protected override movePlatforms(dt: number): void {
    const t = this.running ? this.elapsed + dt : this.elapsed;
    const a = onFerry(this.watch.s, 0, 0);
    const h0 = this.watch.deck;
    const d = this.watch.moveFerry(t);
    if (d.e || d.n || d.h) this.world.movePlatform(this.ferry, d, dt);
    const b = onFerry(this.watch.s, 0, 0);
    this.ferryProp.pos = v3(b.e, b.n, this.watch.deck);
    void a;
    void h0;
  }

  protected override tick(dt: number): void {
    const g = this.gull;
    const w = this.watch;
    const t = this.elapsed;
    this.mist.advance(dt);
    this.windSwing();
    if (this.aboard()) this.rode += dt;
    this.carry();
    this.tickDog(dt);
    this.coat?.tick(dt);
    this.tickExchange(dt);
    // The ferry's picture: her paddles turn while she moves; her ramps down at a berth.
    const moving = Math.hypot(this.ferry.vel.e, this.ferry.vel.n);
    const data = this.ferryProp.data!;
    data['paddle'] = ((data['paddle'] as number) ?? 0) + dt * moving * 1.4 * Math.sign(t < w.returnAt ? 1 : -1);
    data['rampK'] = w.rampDown(1) ? 1 : 0;
    data['rampD'] = w.rampDown(-1) ? 1 : 0;
    // (edge) Her lattice gates run back as a ramp goes down and across as it lifts; one that is back is in nobody's way.
    for (const [key, end, i] of [['gateK', 1, GATES[0]], ['gateD', -1, GATES[1]]] as const) {
      const was = (data[key] as number) ?? 0;
      const k = Math.max(0, Math.min(1, was + (w.rampDown(end) ? 1 : -1) * (dt / GATE_S)));
      data[key] = k;
      const s = this.ferry.solids[i]!;
      if (k > 0.5 !== was > 0.5) s.h1 += k > 0.5 ? -GATE_H : GATE_H;
    }
    this.netProp.pos = w.at(CIRCLE.x, CIRCLE.c);
    // Beats from where the gull is.
    if (t > 3) this.beatOnce('m5.start');
    const car = ROUTE.at(BERTH_D - 38, 3);
    if (g.isAirborne() && dist2d(g.pos, car) < 30) this.beatOnce('m5.marshal');
    if (!this.hasPlayed('m5.dog') && w.dog.doing !== 'gone') {
      const head = v3(w.dog.pos.e, w.dog.pos.n, w.dog.pos.h + 0.3);
      const d = dist(g.eye(), head);
      if (d < Math.min(30, this.sightLimit(g.eye(), head)) && this.lineOfSight(g.eye(), head)) this.beatOnce('m5.dog');
    }
    this.tagDog(dt);
    if (w.borovsky.state !== GuardState.Alert) w.maybeCrust();
    for (const n of this.npcs) n.phase += dt;
    // Krull finds the canister gone, a while after.
    if (this.filmAt >= 0 && !this.krullTold && t - this.filmAt > 25 && w.krull.state !== GuardState.Alert) {
      this.krullTold = true;
      this.beatOnce('m5.krull');
      // (W-12) A gull on its way home with the film is not there to read it over his head: Mother has it.
      if (dist2d(g.pos, w.krull.pos) > Mission5.KRULL_HEARS_M) this.sayLineOnce('m5.krull_told', 'm5.krull_told', 0, undefined, () => this.delivered);
    }
    if (this.delivered && !this.completed && t - this.deliveredAt > 16) this.completeMission(1);
    if (this.objectiveState('pasty') === 'active' && this.pastyTaken) this.completeObjective('pasty');
    // (V-7) The wait for the dog, with a choice in it: the gate, or lunch.
    if (this.leftCircleAt >= 0 && w.krullPhase === 'aboard' && this.film.state === ItemState.Placed && t - this.leftCircleAt > 30 && g.mode === Mode.Ground && this.radioQuiet()) this.beatOnce('m5.wait');
  }

  private deliveredAt = -1;

  /** (W-12) Once the thing is home the file's last words are its own: no colour that was waiting is said. */
  protected override keptOpen(): boolean {
    return !this.delivered;
  }

  /** The wind swings round through the morning. */
  private windSwing(): void {
    const s = WIND_SWINGS[this.windNext];
    if (!s || this.elapsed < s.at) return;
    this.windNext++;
    this.world.shiftWind({ fromDeg: s.fromDeg, speed: s.kn * 0.514444 }, s.over);
    this.toast(this.windNext === 1 ? 'The wind is going round to the south.' : 'The wind has gone round to the south-west.', 'info');
  }

  /** The wheel weighs the gull down (as in File 4): slow and low on the wing, a slower walk. */
  private carry(): void {
    const heavy = !!this.beak?.heavy;
    if (heavy === this.heavyOn) return;
    this.heavyOn = heavy;
    this.gull.profile = heavy ? { ...STANDARD_PROFILE, walkSpeed: 2.0, flapThrust: 5.2, flapLift: 3.0, takeoffSpeed: 6.8, maxSpeed: 22 } : { ...STANDARD_PROFILE };
  }

  /** The dog, his master on the lead, and the canister on his collar. */
  private tickDog(dt: number): void {
    const w = this.watch;
    const dog = w.dog;
    const k = w.krull;
    const aboard = w.dogAboard();
    // (sitting5) Held at the gate with lunch in front of her: Borovsky lets her go to it.
    if (this.coat && w.gateHold && dog.doing === 'held' && this.coat.lunchAtHand()) w.letHerEat();
    const ev = dog.update(dt, {
      handler: k.pos,
      handlerYaw: k.bodyYaw,
      onLead: w.onLead,
      beakFood: !!this.beak?.isFood,
      gull: this.gull.pos,
      items: this.items,
      stand: (e, n) => {
        const h = this.standAt(e, n, true);
        if (h === undefined) return undefined;
        // On board he stays on board; ashore he stays ashore (the gangway at a berth excepted).
        const there = Math.abs(h - w.deck) < 0.05 && w.carDeck(e, n);
        if (aboard && !there && !w.rampDown(1) && !w.rampDown(-1)) return undefined;
        return h;
      },
    });
    if (ev.drag && k.state !== GuardState.Alert) {
      k.pos = v3(k.pos.e + ev.drag.e, k.pos.n + ev.drag.n, k.groundOverride ? k.groundOverride(k.pos.e + ev.drag.e, k.pos.n + ev.drag.n) : k.pos.h);
      k.anim = 'point';
    }
    if (ev.bark) this.dogBark(ev.bark);
    if (ev.smelt) this.beatOnce('m5.smelt');
    if (ev.eating && k.state !== GuardState.Alert && w.onLead) {
      // He will not come: Krull pleads with him, eyes on the dog and nothing else.
      if (ev.eating === this.pasty || this.coat?.isLunch(ev.eating)) this.pastyEaten = true;
      k.distractions['oberst'] = [{ yaw: Math.atan2(dog.pos.e - k.pos.e, dog.pos.n - k.pos.n), anim: 'point', wait: 11.5, busy: true, say: M5_STORY.barks.find((b) => b.who === 'krull')!.alarmed[2] }];
      k.startDistraction('oberst');
    } else if (ev.eating && (ev.eating === this.pasty || this.coat?.isLunch(ev.eating))) this.pastyEaten = true;
    // Carrying food near him, not near enough to lure him: the narrator has a word.
    const d = this.dogDistance();
    this.dogFood = !!this.beak?.isFood && d < 15 && d > NOSE.beak;
    // His picture.
    this.dogProp.pos = { ...dog.pos };
    this.dogProp.yaw = dog.yaw;
    // handoff: (figures2) where his master stands, for the lead to reach his hand (drawing only).
    this.dogProp.data = { moving: true, doing: dog.doing, phase: dog.phase, bark: dog.barkT, t: this.elapsed, walking: dog.moving, master: [k.pos.e, k.pos.n, k.pos.h, k.bodyYaw], film: this.film.state === ItemState.Placed, ...(this.coat ? { buttons: this.coat.buttons } : {}) };
    // The canister rides on the collar until it is taken.
    if (this.film.state === ItemState.Placed) {
      this.film.pos = dog.collar();
      this.film.home.pos.e = this.film.pos.e;
      this.film.home.pos.n = this.film.pos.n;
      this.film.home.pos.h = this.film.pos.h;
      this.film.locked = (this.coat ? !this.coat.reachable() : !dog.reachable()) || dog.doing === 'gone';
    }
  }

  /** Scouting the dog (he is no guard, but he can be tagged). */
  private tagDog(dt: number): void {
    const g = this.gull;
    const dog = this.watch.dog;
    if (this.dogTagged || !g.scouting || dog.doing === 'gone') {
      this.dogTagT = 0;
      return;
    }
    const head = v3(dog.pos.e, dog.pos.n, dog.pos.h + 0.3);
    const eye = g.eye();
    const fwd = g.lookDir();
    const to = v3(head.e - eye.e, head.n - eye.n, head.h - eye.h);
    const d = Math.hypot(to.e, to.n, to.h);
    const ang = (Math.acos(Math.max(-1, Math.min(1, (to.e * fwd.e + to.n * fwd.n + to.h * fwd.h) / Math.max(d, 1e-6)))) * 180) / PI;
    if (d > Math.min(120, this.sightLimit(eye, head)) || ang > 8 + 40 / Math.max(d, 1) || !this.lineOfSight(eye, head)) {
      this.dogTagT = 0;
      return;
    }
    this.dogTagT += dt;
    if (this.dogTagT < 0.45) return;
    this.dogTagged = true;
    this.stats.tagged++;
    this.sfx('tag', undefined, -2);
    this.toast('TAGGED: Comrade Coco', 'info');
    this.beatOnce('m5.dog');
    this.beatOnce('m5.tagged_dog');
  }

  /** The circle, paragraph six and the net; mid-river passing without the wheel. */
  private tickExchange(dt: number): void {
    const g = this.gull;
    const w = this.watch;
    void dt;
    if (!this.exchanged) {
      // (secondlook, row 20) The one order changes under a gull that has waited two minutes looking elsewhere: it looks
      // at the circle, once, as it looks at a perch's subject when it lands; after that the look is the player's own.
      if (this.midRiver() && this.shownCircle !== this.second) {
        this.shownCircle = this.second;
        if (this.beak === this.wheel && !g.isAirborne() && !this.atCircle() && dist2d(g.pos, this.circle.pos) < SHOWN_WITHIN) g.faceSubject({ id: 'circle', name: '', hint: '', pos: this.circle.pos, look: this.circle.pos }, this);
      }
      const third = MID.s1 - MID.s0;
      const t = this.elapsed;
      const nearlyPast = this.second ? t >= w.returnAt && w.s < MID.s1 - third * 0.7 : w.s > MID.s0 + third * 0.7;
      if (!this.warnedMid && nearlyPast && t < this.midEnd + 1) {
        this.warnedMid = true;
        // (V-7) The way out has a second chance; the return has none.
        if (this.second) this.toast('Mid-river is nearly past. The circle, or the exchange is off.', 'bad');
        else this.toast('Mid-river is nearly past. Miss it, and it is the return crossing.', 'warn');
      }
      if (t > this.midEnd + 0.5 && !this.lostTo) {
        if (this.second) this.lost('exchange');
        else this.secondChance();
      }
      return;
    }
    if (this.netFrom >= 0) {
      // Held under the net: three seconds, and let go.
      if (this.elapsed - this.netFrom >= NET_HOLD && !g.controlsEnabled && this.running) {
        g.controlsEnabled = true;
        this.netProp.visible = false;
      }
      return;
    }
    if (this.leftCircleAt >= 0) return;
    const c = this.circle.pos;
    const inside = dist2d(g.pos, c) < CIRCLE.r + 0.35 && g.pos.h < w.deck + 2.2;
    if (!inside) {
      this.leftCircleAt = this.elapsed;
      this.release();
    } else if (this.elapsed - this.exchangeAt >= (this.coat ? NET_OVER : CIRCLE_TIME + (w.netSlow ? NET_FOLD.slow : 0))) this.net();
  }

  /** (V-7) Mid-river is past on the way out: the protocol puts the exchange to the return, and she turns round as soon as Krull is off. */
  private secondChance(): void {
    this.second = true;
    this.warnedMid = false;
    this.watch.returnAt = Math.min(this.watch.returnAt, T_ARRIVE + SECOND_DWELL);
    this.toast(M5_STORY.toasts!['second']!, 'warn');
    this.beatOnce('m5.second');
  }

  /** The skipper steps out of the circle: released. Voronova reads the next line, looks at the Marshal's car, and does not say it. */
  private release(): void {
    const w = this.watch;
    w.skipperFree = true;
    this.completeObjective('released');
    if (!this.coat || this.coat.open) this.setObjective('film', 'active');
    // (play10, B-9) With the coat open already there is no lunch to have at Kingswear: the post is on the dog, aboard.
    this.beatOnce(this.coat?.open ? 'm5.second.freed' : 'm5.released');
    const v = w.voronova;
    if (v.state !== GuardState.Alert) {
      const car = ROUTE.at(BERTH_D - 38, 3);
      v.distractions['marshal'] = [{ yaw: Math.atan2(car.e - v.pos.e, car.n - v.pos.n), anim: 'look_around', wait: 6, say: '…' }];
      v.startDistraction('marshal');
    }
  }

  /** Paragraph six: Kulik's net comes down on a gull still in the circle. */
  private net(): void {
    this.kulikNetted = true;
    this.netFrom = this.elapsed;
    this.netProp.visible = true;
    this.watch.kulik.anim = 'throw';
    const g = this.gull;
    g.controlsEnabled = false;
    if (g.mode !== Mode.Ground) g.land(false, this);
    this.beatOnce('m5.netted');
    this.watch.skipperFree = true;
    this.lost('net');
  }

  /** (ninth, Z-10) Kulik's net is folded, he has not lost count yet, and the gull is on its feet near enough to see to it. */
  netInCall(): boolean {
    const g = this.gull;
    const k = this.watch.kulik.pos;
    return this.watch.netFolded() && !g.isAirborne() && Math.hypot(k.e - g.pos.e, k.n - g.pos.n) < NET_FOLD.hears - 2;
  }

  /**
   * (ninth, Z-10) The wait for mid-river with the wheel, in its parts (it was one prompt for 139 s): until she sails, while
   * Kulik folds his net, the call that makes him lose count, and what is left.
   */
  crossingPrompt(): string {
    const w = this.watch;
    if (this.coat) return secondOf('m5')!.toasts![this.second ? 'waitWheelBack' : 'waitWheel']!;
    if (this.second) return 'Wait on her until mid-river, on the way back; the protocol says so.';
    if (this.elapsed < T_DEPART) return 'Wait aboard with the wheel. She sails at 06.40.';
    if (this.netInCall()) return '{call} while the net is folded: Kulik will lose count, and begin again.';
    if (w.netSlow) return 'Wait on her until mid-river. Kulik is folding his net again.';
    if (w.netFolded()) return 'Wait on her until mid-river; the protocol says so.';
    return 'Wait. Watch Kulik, on the tower’s ladder: he has a net to fold.';
  }

  /** (ninth, Z-10) The paddles are loud: a call that makes Kulik lose count turns no other head, and is no incident. */
  override emitNoise(at: V3, radius: number, kind: NoiseKind, source?: Guard): number {
    if (kind === 'call' && !source && this.watch.heardCall(at)) return super.emitNoise(at, 0, kind, source);
    return super.emitNoise(at, radius, kind, source);
  }

  // ------------------------------------------------------------------ interaction

  /** Mrs Wimbush's wheel is within reach. */
  nearWimbush(): boolean {
    return this.wheel.state === ItemState.Placed && dist(this.gull.pos, this.wheel.pos) < 2;
  }

  override interact(): void {
    if (this.running && this.beak === this.wheel && !this.exchanged) {
      const near = dist2d(this.gull.pos, this.circle.pos) < CIRCLE.r * 2.4 && Math.abs(this.gull.pos.h - this.circle.pos.h) < 3;
      if (near && !this.midRiver()) {
        this.toast('Not yet. The protocol says mid-river.', 'warn');
        return;
      }
    }
    super.interact();
  }

  override prompt(): string {
    if (!this.running) return '';
    if (this.beak === this.wheel && !this.exchanged && this.nearFerry(25)) {
      if (!this.midRiver()) return this.crossingPrompt();
      // (lastfiles, V-7) Out of reach of it, the way to it: {interact} there set nothing down.
      return this.atCircle() ? '{interact} Set the wheel in the chalk circle, then out of it' : '{land} in the chalk circle by the port paddle box';
    }
    if (this.exchanged && this.leftCircleAt < 0 && this.netFrom < 0) return '{flap} Out of the circle, smartly';
    if (this.collarInReach()) return '{interact} Take the film from the collar';
    // (sitting5) In the second sitting lunch comes first: the wheel is offered when the plan has come to it,
    // or (play10) to a gull beside it with the first button gone, whatever the plan is.
    if (!this.beak && this.nearWimbush() && (!this.coat || this.coat.stage() === 'wheel' || this.coat.buttons < 2)) return '{interact} Take the wheel from Mrs Wimbush';
    if (this.beak === this.film && this.dropInRange(this.film)) return '{interact} Into the pot';
    if (this.coat && this.film.state === ItemState.Placed && !this.lostTo) return this.secondPrompt(this.coat);
    if (this.coat && this.beak === this.film && this.gull.isAirborne() && dist2d(this.gull.pos, this.pot.pos) > LONG_WAY) return secondOf('m5')!.toasts!['homeFar']!;
    return super.prompt();
  }

  /** (sitting5) What is within the beak's reach, if it is what is wanted; else the plan (m5coat.ts). */
  private secondPrompt(c: CoatPlan): string {
    const s = c.stage();
    if (s === 'lunch' && c.isLunch(this.findGrabbable())) return super.prompt();
    return c.prompt() ?? super.prompt();
  }

  /** (sitting5) Until the film is in the beak the marker and the order lit are the plan's. */
  override currentTarget(): V3 | undefined {
    return this.coat && this.film.state === ItemState.Placed ? this.coat.mark() : super.currentTarget();
  }

  override currentOrder(): Objective | undefined {
    const id = this.coat && this.film.state === ItemState.Placed && !this.completed ? this.coat.order() : undefined;
    const o = id && this.objectives.find((x) => x.id === id && x.state === 'active');
    return o || super.currentOrder();
  }

  /** (sitting5) With lunch in the beak, {land} at the marker comes down behind Krull. */
  override findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined {
    if (this.coat && maxDist >= DELIVERY_REACH) {
      const angleTo = (q: V3) => {
        const d = Math.max(dist(q, from), 1e-6);
        return (Math.acos(Math.max(-1, Math.min(1, ((q.e - from.e) * look.e + (q.n - from.n) * look.n + (q.h - from.h) * look.h) / d))) * 180) / PI;
      };
      const p = this.coat.landing(from, angleTo, maxDist, maxAngleDeg);
      if (p) return p;
    }
    return super.findPerch(from, look, maxDist, maxAngleDeg);
  }

  protected override onItemGrabbed(it: Item): void {
    if (it === this.wheel && this.objectiveState('wheel') !== 'done') {
      this.completeObjective('wheel');
      this.beatOnce('m5.wheel');
    } else if (this.coat && it === this.coat.skippers) {
      this.beatOnce('m5.second.skipper_pasty');
    } else if (it === this.pasty) {
      this.pastyTaken = true;
      this.beatOnce('m5.pasty');
    } else if (it === this.film) {
      this.filmAt = this.elapsed;
      const dog = this.watch.dog;
      this.filmHow = dog.doing === 'eat' ? (dog.food === this.pasty || this.pastyEaten ? 'pasty' : 'food') : dog.doing === 'held' ? 'borovsky' : dog.doing === 'carried' ? 'padre' : dog.doing === 'loose' ? 'coat' : 'other';
      if (!this.exchanged) {
        // The exchange is off.
        this.lost('early');
        return;
      }
      this.completeObjective('film');
      this.setObjective('deliver', 'active');
      if (this.filmHow === 'borovsky') this.beatOnce('m5.borovsky_hold');
      this.beatOnce('m5.got_film');
    }
  }

  protected override onItemDelivered(it: Item, d: DropPoint): void {
    if (it === this.wheel && d === this.circle) {
      this.exchangeAt = this.elapsed;
      // Voronova takes the wheel: it is the Kommandatura's now.
      this.completeObjective('circle');
      this.setObjective('released', 'active');
      this.beatOnce('m5.circle');
      this.toast(M5_STORY.toasts!['circle']!, 'warn');
      return;
    }
    if (it === this.film) {
      this.delivered = true;
      this.deliveredAt = this.elapsed;
      this.completeObjective('deliver');
      it.take();
      // (V-5) "We were minuted" is the plot: said when the gull is down and the radio quiet.
      this.sayTurn(() => this.beatOnce('m5.delivered'));
    }
  }

  protected override onTargetHit(t: { guard?: Guard }): void {
    if (t.guard === this.watch.krull) this.coatHit = true;
  }

  /** Splats on the moving deck stay on the deck (the prop draws them), not in the air where she was. */
  override takeEvents(): MissionEvent[] {
    const out = super.takeEvents();
    const w = this.watch;
    return out.filter((e) => {
      if (e.type !== 'splat' || e.guard) return true;
      if (!this.onFerrySolid(e.at)) return true;
      const l = ferryLocal(w.s, e.at);
      this.splats.push({ x: l.x, c: l.c, up: e.at.h - w.deck });
      if (this.splats.length > 40) this.splats.shift();
      return false;
    });
  }

  /** A point on or against one of the ferry's solids (a splat on her deck, her tower or a box). */
  onFerrySolid(p: V3): boolean {
    for (const sd of this.ferry.solids) {
      if (p.h < sd.h0 - 0.05 || p.h > sd.h1 + 0.15) continue;
      for (const [de, dn] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]] as const) if (insideSolid2d(sd, p.e + de, p.n + dn)) return true;
    }
    return false;
  }

  // ------------------------------------------------------------------ one incident, one rung (as File 4)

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
    if (!g.civilian && this.elapsed - this.lastSpotted < QUESTION_SPELL) {
      this.lastSpotted = this.elapsed;
      this.stats.spotted++;
      if (this.beak?.isMission) {
        this.stats.carryingSeen = true;
        this.stats.cleanEscape = false;
      }
      return;
    }
    if (!g.civilian) this.lastSpotted = this.elapsed;
    super.onGuardAlert(g);
  }

  // ------------------------------------------------------------------ the flight

  protected override onStart(): void {
    this.music('mission');
  }

  // ------------------------------------------------------------------ the review

  override primaryDone(): boolean {
    return this.delivered;
  }

  /** Seen is a Hooligan; Krull's coat, a Saboteur; a question, a Shadow; nothing, a Ghost. */
  override approach(): Approach {
    const s = this.stats;
    if (s.spotted > 0) return APPROACHES.hooligan;
    if (s.watcherHits > 0 || this.coatHit) return APPROACHES.saboteur;
    if (s.questions > 0) return APPROACHES.shadow;
    return APPROACHES.ghost;
  }

  protected override resultLines(): [string, number][] {
    const lines: [string, number][] = [['The film brought to the Dorothy May', this.delivered ? 500 : 0]];
    if (this.exchanged) lines.push(['The exchange made: the skipper freed', 200]);
    if (this.leftCircleAt >= 0 && this.leftCircleAt - this.exchangeAt <= SMARTLY) lines.push(['Paragraph six: out of the circle smartly', 100]);
    if (this.serviceOk) lines.push(['The Padre allowed to finish', 75]);
    if (this.coat) lines.push(['Comrade Coco’s lunches', (2 - this.coat.buttons) * 50]);
    else if (this.pastyTaken) lines.push(['A pasty from Mrs Pascoe', 50]);
    return lines;
  }

  protected override remarks(): string[] {
    const r: string[] = [];
    if (this.coat) {
      const own = (when: string) => secondOf('m5')!.committee.find((c) => c.when === when)!.text;
      if (this.coat.lifts === 0) r.push(own('Krull never picked her up.'));
      if (this.leftCircleAt >= 0 && this.leftCircleAt - this.exchangeAt <= SMARTLY) r.push(own('Out of the circle smartly.'));
      return r;
    }
    for (const c of M5_STORY.committee) {
      if (c.when === 'Always.') r.push(c.text);
      else if (c.when === 'The pasty was given.' && this.pastyTaken) r.push(c.text);
      else if (c.when === 'The Padre finished the service.' && this.serviceOk) r.push(c.text);
    }
    return r;
  }

  override debriefText(): string {
    if (this.sitting === 2) return secondOf('m5')!.debrief.standard;
    return M5_STORY.debrief.standard;
  }

  override gradeBands(): GradeBand[] {
    return [
      [1750, 'A+', 'Distinguished Gull Cross'],
      [1450, 'A', 'Exemplary'],
      [1050, 'B', 'Satisfactory'],
      [700, 'C', 'Adequate, with Reservations'],
      [0, 'D', 'Under Review'],
    ];
  }

  /** The personnel file's entries this run has earned (story/m5.ts `personnel`). */
  earned(): string[] {
    const out: string[] = [];
    if (this.leftCircleAt >= 0 && this.leftCircleAt - this.exchangeAt <= SMARTLY) out.push('m5.paragraph_six');
    if (this.filmHow === 'pasty') out.push('m5.pastry');
    if (this.filmHow === 'borovsky') out.push('m5.good_dog');
    if (this.serviceOk) out.push('m5.amen');
    if (this.exchanged && this.filmAt > this.exchangeAt) out.push('m5.word');
    if (this.kulikNetted) out.push('m5.netted');
    return out;
  }

  /** The fiction's clock now. */
  clock(): string {
    return clockAt(this.elapsed);
  }

  /** Tests: straight past the opening. */
  skipTutorial(): void {
    /* File 5 has no tutorial step. */
  }

  /** Raise the alert ladder by a rung's worth (tests). */
  bump(): void {
    this.raiseAlert('spotted', HEAT.spotted);
  }

  /** Tests and the HUD: when the train goes. */
  get trainAt(): number {
    return T_TRAIN;
  }

  /** The Perch the gull is on, if any (tests). */
  perchOf(id: string): Perch {
    return this.perches.find((p) => p.id === id)!;
  }
}
