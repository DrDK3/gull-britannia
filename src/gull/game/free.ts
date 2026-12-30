/**
 * Free flight: the harbour in the weather the player chose, with nothing to do but fly, perch and poop, and a standing
 * order for those who want one: Form 27G, the survey of the occupied town (survey.ts). Its stations are perches; one
 * stood on for a moment is fixed, with a stamp, a sound and a word from Mother. The marker shows the nearest station
 * not yet fixed, unless the player has turned it off (`pin`). Nothing fails and nothing is timed.
 */
import { PermitsTrouble } from './permits'; // (mischief, O-129)
import { ADDITION_LINES } from './additions67';
import { BATTERY_LINES } from './battery';
import { MARKET_LINE, inMarketYard, marketPerches } from './market';
import type { AmbientGull } from './ambient';
import { CastleFolk } from './castleFolk';
import { Cove, COVE, hasCove } from './cove';
import { gunportGull } from './gunportGull';
import { EMBRASURES, PASSAGES, PASSAGE_MOUTHS, inPassages, passageAt, passagePerches, passageUI } from './passages';
import { CRUISER } from './cruiser';
import { FLOTILLA, FLOTILLA_LINE, FLOTILLA_SAID_M } from './flotilla';
import { windOf } from './flight/wind';
import { Mode, type Perch } from './gull';
import { M1_CONDITIONS } from './m1';
import { STEAMER_BERTH, STEAMER_LYING, STEAMER_ROOF, steamerSolids, type SteamerRun } from './steamer';
import type { Item } from './items';
import { ItemState } from './items';
import { DELIVERY_REACH, Mission, type DropPoint, type Objective } from './mission';
import { isAlive } from './movers';
import { DOLPHIN_BACK, dropAt, type Order } from './orders';
import { keepsakesProp, NEST } from './nest';
import type { OrdersWatch } from './ordersWatch';
import { tagOf } from './story';
import { STATIONS, Survey, type Point, type Station, type SurveyRecord, type Threshold } from './survey';
import { WEATHERS, weatherWind, type WeatherId } from './weather';
import { dist2d, insideSolid2d, v3, type V3, type World } from './world';

/** How far in from the edge of the play area the weather slackens (world.windEdge, m). */
export const WIND_EDGE = 220;
/** After a threshold's radio line, this long before its memorandum is handed over (s, mission time). */
const MEMO_AFTER = 3;
/** (seventh, X-11) The pin counts as above the gull within this of it on the plan (m) and this far over it (m). */
export const PIN_ABOVE = { within: 15, over: 2.5 } as const;
/** (seventh, X-10) A station's description not yet said this long after it was fixed (s) is not said. */
export const STATION_STALE_S = 20;
/** Within this far of the cruiser in the Range (m), Mother says what she is: once a flight. */
export const CRUISER_SAID_M = 380;
export const CRUISER_LINE = 'That is the cruiser Protokol. Twelve six-inch guns, 1,250 men and, we are told, one samovar. Do not sit on the guns.';
/**
 * (O-21) The hill's top and the creek, the first time a flight comes within `r` metres of any of a place's points: once
 * a flight each. (Townstal's point is by its church; the creek's run from its mouth's flats to the mill at its head.)
 */
export const PLACE_LINES: readonly { id: string; at: readonly (readonly [number, number])[]; r: number; line: string }[] = [
  { id: 'townstal', at: [[-1400, 560]], r: 300, line: 'Townstal, the top of the town. From up here the occupation is quite small, Scrumpy. Remember that.' },
  {
    id: 'creek',
    at: [
      [-1000, 1500],
      [-1400, 1330],
      [-1700, 1150],
      [-1880, 975],
    ],
    r: 220,
    line: 'Old Mill Creek. No sentries, no forms, no tea. Section G is keeping it for later.',
  },
];
/**
 * (the lead, O-69) Two public houses, the first time a flight comes within `r` of each (kept out of PLACE_LINES, as the
 * flotilla's is). The Dolphin in Market Street is Section G's headquarters: Mother's back room (story/cast.ts). The
 * places are the houses' own (src/render/landmarks67/inns.ts; tests/gull/inns.test.ts holds the two together).
 */
export const INN_LINES: readonly (typeof PLACE_LINES)[number][] = [
  { id: 'dolphin', at: [[-473, 444]], r: 40, line: 'The Dolphin. Headquarters. I am in the back room, behind the darts. Do not wave at the window, Scrumpy.' },
  { id: 'floatingbridge', at: [[-269, 957]], r: 60, line: 'The Floating Bridge Inn. The ferry’s queue has always waited in it. Since 1963 the garrison waits its turn like anyone.' },
];
/** (goods) Kingswear's goods yard at work (./goodsYard.ts), likewise, the first time a flight comes near it. */
export const GOODS_PLACE: (typeof PLACE_LINES)[number] = { id: 'goods-yard', at: [[118, 165], [175, 225]], r: 45, line: 'Kingswear goods yard, Scrumpy. A wagon of blank forms in, a wagon of completed forms out. It is the same wagon.' };
/** (flotilla, O-57) The garrison's patrol vessels and their crabbers: said the first time a flight comes near either
 * group, as a place's line (kept out of PLACE_LINES, which a flight over the hill and the creek hears in full). */
export const FLOTILLA_PLACE: (typeof PLACE_LINES)[number] = { id: 'flotilla', at: FLOTILLA.filter((v) => v.kind !== 'crabber').map((v) => [v.e, v.n] as const), r: FLOTILLA_SAID_M, line: FLOTILLA_LINE };

/** (archive, D121) The file found in the Old Battery, how long it is offered there and then, and the offer. */
export const FOUND_FILE = 'm8';
export const FOUND_OFFER_S = 20;
export const FOUND_PROMPT = 'File 8 found: {signal} to open it now. Or fly on: it keeps in the cabinet.';
/** (review 9, Z-3) Said in the prompt to a gull left inside the Old Battery with nothing to do there. */
export const WAY_OUT_PROMPT = 'Nothing more in here. {flap} to take off, and out at a gunport to the sea.';
/** (finder, Y-1) Within this of a gunport of the Old Battery (m), not yet in, Mother says so: once a flight. */
export const GUNPORT_SAID_M = 40;
export const GUNPORT_LINE = 'Those gunports in the Old Battery have no glass in them, Scrumpy. Somebody is in there with a lamp.';
/** (finder, Y-1) The gunport's gull is listed among the town's gulls within this of the battery (m). */
export const GUNPORT_GULL_SEEN_M = 450;
/** (secondlook) A look at the fort's yard and not at its wall: how far off the line of sight the parapet may be and still be what is meant, and how far off the floor may be (m). */
const YARD_NOT_WALL_M = 1.2;
const YARD_LOOK_M = 26;
/** Its floor (m), and how near the place looked at the wall's rim may stand in the way. */
const YARD_H = 3.8;
const YARD_RIM_M = 9;
/** (cove) The gull by the old nest over Bayard's Cove is among the town's gulls within this of it (m). */
export const COVE_GULL_SEEN_M = 340;
const GUNPORT_AT = passageAt(7.7, 0);
/** (finder, Y-17) A station's own line is not said if the find was said this recently (s): it would say it twice. */
const FIND_FRESH_S = 30;
/** (shakedown) Orders whose thing drives about the town, and how far off (m) it may be left for another order's. */
const DRIVES: ReadonlySet<string> = new Set(['tank', 'chalk', 'ride']);
const DRIVEN_OFF_M = 200;
/**
 * (finder, D142) The way in to an indoor station, as the marker leads it: first to a point off the middle gunport, out
 * over the rocks (`i` metres seaward of the face, `up` over the sill), then, from inside the cone before the gunport
 * (`cone`: in from the face, along it, and over the sill), in at the gunport to the casemate's floor.
 */
export const GUNPORT_WAY = { i: -14, up: 2, cone: { i: -6, u: 5, up: 8 } } as const;

/** (firstweek) How soon a pass or a visit that is ordered is due (s): time to find a roof first. */
export const SOON_S = 35;

/** (firstweek) On the ferry or the steamer that an order is for: nothing said to stay, and she may lie a minute at her slip. */
export const FARE_PROMPT = 'Wait aboard. The fare is thirty seconds, with her under way.';

export class FreeFlight extends Mission {
  /** The weather chosen (undefined: File 1's day, as the older tests fly it). */
  readonly weather?: WeatherId;
  /** Form 27G in progress. Load a saved one with `survey.load` before the flight starts. */
  readonly survey: Survey;
  /** Show the marker on the nearest station not yet fixed (Settings: the survey pin). */
  pin = true;
  /** A memorandum Mother has sent and the controller has not yet shown (it clears it with `takeMemo`). */
  private memo?: Threshold;
  /** Whether Mother has said what the cruiser in the Range is (once a flight). */
  private cruiserSaid = false;
  /** (passages, O-67) Whether the gull has been in at a way into the Old Battery this flight. */
  passagesFound = false;
  /**
   * (archive, D121) File 8 is found with the passages: the controller saves it with the progress (`takeFound`), and for
   * FOUND_OFFER_S the prompt offers it, to be opened at once with {signal} (`takeOpen`) or left: it keeps.
   */
  private foundToSave?: string;
  private openWanted?: string;
  private offerUntil = -1;
  /** (O-21) Which of PLACE_LINES she has said. */
  private readonly placesSaid = new Set<string>();
  /** (finder) The gull of the town that lives in the Old Battery (gunportGull.ts). */
  private readonly gunportBird = gunportGull(0);
  /** (castlefolk, O-96) The people about the castle, where the bake has its passages. */
  castle?: CastleFolk;
  /** (cove, O-130) Bayard's Cove and its people, where the world has the cove (cove.ts). */
  cove?: Cove;
  /** (finder) When the find was said (s), or -1. */
  private foundAt = -1;
  /** (the lead, O-38) The paddle steamer as a mover, where the world has her, and the station's perch on her roof. */
  private duke?: SteamerRun;
  private dukePerch?: Perch;
  /** Where each station's spot is, as set up (a station afloat is read from its perch, which follows the tide). */
  private readonly spots = new Map<string, V3>();

  // ------------------------------------------------------------------ (orders, O-117) the orders of the day

  /** Today's orders, where there are any (File 1 closed): the controller hands them over before the start. */
  orders?: OrdersWatch;
  /** Show the marker on the nearest open order, before the survey's (Settings: the orders of the day). */
  ordersPin = true;
  /** The order the marker is on: kept until it is done, or another is much nearer. */
  private picked?: string;
  private paper?: Item;
  private paperLoose = 0;
  private plateIn = 0;

  /** Take up the day's orders: those the air can do go on the bill, and the paper on the Dolphin's back roof. */
  takeOrders(w: OrdersWatch): void {
    this.orders = w;
    for (const o of w.orders) {
      if (o.kind.weight === 3) continue;
      this.addObjective(`order:${o.key}`, o.kind.title(o.param), undefined, false, w.isDone(o.key) ? 'done' : 'active');
      if (o.kind.id === 'delivery' && !w.isDone(o.key)) this.layPaper(o.param);
    }
  }

  /**
   * Scrumpy's nest, on the flat roof above the South Embankment (File 1's), with what the service has left at it beside
   * the straw: props of the mission's, drawing only, and a perch to look at them from.
   */
  layNest(ids: readonly string[]): void {
    const { e, n } = NEST;
    const at = this.world.standOn(e, n, this.world.footAt(e, n));
    this.addProp({ id: 'nest', kind: 'nest', pos: at, yaw: 0 });
    this.addPerch('nest', at, 'The nest');
    this.addProp(keepsakesProp(this.world, ids));
  }

  private layPaper(to: string): void {
    const W = this.world;
    const foot = Math.max(W.footAt(DOLPHIN_BACK.e, DOLPHIN_BACK.n), W.footAt(DOLPHIN_BACK.e + 0.25, DOLPHIN_BACK.n));
    const at = W.standOn(DOLPHIN_BACK.e, DOLPHIN_BACK.n, foot);
    this.addPerch('orders:dolphin', at, 'The Dolphin, back roof');
    this.paper = this.addItem('minute', v3(at.e, at.n, at.h + 0.06), 0.4, 'the Dolphin');
    const spot = this.spots.get(to);
    const d = dropAt(to);
    if (spot && d) this.addDrop('orders:drop', v3(spot.e, spot.n, spot.h), d.label, ['minute'], 'nest', 2);
  }

  protected override onItemDelivered(it: Item, _d: DropPoint): void {
    if (it !== this.paper || !this.orders) return;
    this.orders.tally.delivered = true;
  }

  /** Never set down on the way: a paper let go is collected, typed again and back at the Dolphin a moment later. */
  private mindPaper(dt: number): void {
    const p = this.paper;
    if (!p) return;
    this.paperLoose = p.state === ItemState.Loose ? this.paperLoose + dt : 0;
    if (this.paperLoose < 4) return;
    this.paperLoose = 0;
    p.placeHome();
    this.toast('The paper has been collected and typed again. It is back at the Dolphin.', 'info');
  }

  /** The order the marker is on: the paper's while it is carried; else the one picked, unless another is much nearer. */
  pickedOrder(): Order | undefined {
    const w = this.orders;
    if (!w || !this.ordersPin) return undefined;
    const open = w.open.filter((o) => o.kind.weight < 3);
    if (this.beak === this.paper && this.paper) return open.find((o) => o.kind.id === 'delivery');
    const g = this.gull.pos;
    const far = (o: Order) => {
      const a = this.aimOf(o);
      return a ? Math.hypot(a.e - g.e, a.n - g.n) : Infinity;
    };
    const best = open.reduce<Order | undefined>((b, o) => (!b || far(o) < far(b) ? o : b), undefined);
    const was = open.find((o) => o.key === this.picked);
    // (shakedown) A tank or a ferry drives off: followed by the rule for what stays put, the marker went 700 m after the
    // tank with the other order's paper half as far. Near it, and for anything that stays put, the marker is as steady as it was.
    const drives = was && DRIVES.has(was.kind.id) && far(was) > DRIVEN_OFF_M;
    const pick = was && best && far(best) > (drives ? 0.8 : 0.5) * far(was) ? was : best;
    this.picked = pick?.key;
    return pick;
  }

  private aimOf(o: Order): V3 | undefined {
    if (o.kind.id === 'delivery') {
      if (!this.paper) return undefined;
      if (this.beak === this.paper) return this.drops.find((d) => d.id === 'orders:drop')?.pos;
      return this.paper.pos;
    }
    return this.orders?.aim(o, (id) => this.spots.get(id));
  }

  /**
   * (firstweek) An order to watch what comes over the river is five minutes on a roof if nothing comes. So the Air Regiment's
   * first of the kind that is ordered is about soon after the flight begins; the ones after it keep their own time.
   */
  private sentFor = false;
  private sendFor(): void {
    if (this.sentFor || !this.orders) return;
    this.sentFor = true;
    for (const o of this.orders.open) {
      const d = o.kind.id === 'helis' ? this.helis.driver : o.kind.id === 'jets' ? this.jets.driver : undefined;
      if (d) d.nextAt = Math.min(d.nextAt, d.clock + SOON_S);
    }
  }

  /** The bill: each order's line with how far on it is, and what is done; the one the marker is on first. */
  private keepBill(): void {
    const w = this.orders;
    if (!w) return;
    for (const o of w.orders) {
      const x = this.objective(`order:${o.key}`);
      if (!x) continue;
      x.text = w.line(o, w.isDone(o.key) ? undefined : w.roundNext(o, (id) => this.spots.get(id)));
      // (shakedown) The marker is on the paper until it is carried: "Take a paper to Bayard's Cove Fort · 495 m" was read on the Fort.
      if (o.kind.id === 'delivery' && !w.isDone(o.key) && this.paper && this.beak !== this.paper) x.text = x.text.replace(/^Take a paper to /, 'Fetch the paper for ');
      x.state = w.isDone(o.key) ? 'done' : this.ordersPin || (o.kind.id === 'delivery' && this.beak === this.paper) ? 'active' : 'hidden';
      x.target = o.kind.id === 'delivery' ? () => this.aimOf(o) : undefined;
    }
  }

  override currentOrder(): Objective | undefined {
    if (!this.orders) return super.currentOrder();
    const p = this.pickedOrder();
    return p && this.objective(`order:${p.key}`);
  }

  /** Free flight does not close by itself, whatever is done in it. */
  override standingEasy(): boolean {
    return false;
  }

  /** Whether the marker is on an order (and not on the survey's next station). */
  get onOrder(): boolean {
    const p = this.pickedOrder();
    return !!p && !!this.aimOf(p);
  }

  constructor(world: World, weather?: WeatherId, seed = 1) {
    super(world, seed);
    this.weather = weather;
    // handoff: flight. Free flight has Mission 1's day, and its wind (flight/wind.ts), unless a weather was chosen.
    world.setWind(weather ? weatherWind(WEATHERS[weather], seed) : windOf(M1_CONDITIONS, 1));
    world.windEdge = weather ? WIND_EDGE : 0;
    this.survey = new Survey((s) => this.spotOf(s));
  }

  protected setup(): void {
    this.id = 'free';
    this.title = this.weather ? `Free flight: ${WEATHERS[this.weather].name.toLowerCase()}` : 'Free flight';
    // Over the river off the Embankment, heading for the old town.
    this.gull.spawn(v3(-200, 230, 28), -1.75, -0.12);
    this.gull.setMode(Mode.Air);
    this.gull.flyDir = this.gull.lookDir();
    this.gull.airSpeed = 12;
    this.addPerch('station', v3(-277, 372, this.world.cellTop(-277, 372)), 'Station roof');
    this.addPerch('fort', this.world.highestNear(-282.4, -14.7, 0.7), 'Fort parapet');
    // (passages, O-67) The Old Battery's casemates, where the bake has hollowed them: the landing assist brings a gull in.
    if (this.world.rooms.some((r) => r.id.startsWith('passages:'))) {
      for (const p of passagePerches()) this.addPerch(p.id, v3(p.e, p.n, p.h), p.name);
      // (castlefolk, O-96) The castle's people on their rounds, the archivist at the middle gunport first (finder, Y-1: a
      // figure in the slot, reading, seen from the sea).
      this.castle = new CastleFolk(this.world, this.missionSeed);
      this.npcs.push(...this.castle.npcs);
      for (const p of this.castle.props) this.addProp(p);
    }
    // (market, O-65) The Pannier Market's perches, from its plan.
    for (const p of marketPerches((e, n) => this.world.groundAt(e, n))) this.addPerch(p.id, v3(p.e, p.n, p.h), p.name);
    this.buildCove();
    this.buildSteamer();
    // Every survey station is a perch: the landing assist finds it, and the gull settles on it.
    for (const s of STATIONS) {
      if (s.afloat) continue;
      // handoff: (footing) The highest thing drawn to stand on within a quarter of a metre (footAt), not the top of its
      // cell: the finer bake catches a finial or a chimney pot in the cell, which a gull cannot stand on. The spot itself moves
      // onto that (standOn), a few centimetres in from its edge.
      const q = [-0.25, 0, 0.25];
      const foot = Math.max(...q.flatMap((de) => q.map((dn) => this.world.footAt(s.e + de, s.n + dn))));
      // A roof with air under it is the scenery's solid and no cell of the grids (Kingswear's train shed, tag 'roof'):
      // a station over one stands on the roof, not on the platform below it.
      const roof = this.world
        .sceneryNear(s.e, s.n, 0)
        .filter((x) => x.tag === 'roof' && insideSolid2d(x, s.e, s.n))
        .reduce((m, x) => Math.max(m, x.h1), -Infinity);
      // (finder) A station indoors is its room's floor (the vault over it is a roof the bake does not hold).
      const at = s.indoor ? v3(s.e, s.n, PASSAGES.floor) : roof > foot + 1 ? v3(s.e, s.n, roof) : this.world.standOn(s.e, s.n, foot);
      this.spots.set(s.id, at);
      if (!this.perches.some((p) => Math.hypot(p.pos.e - at.e, p.pos.n - at.n) < 1.6 && Math.abs(p.pos.h - at.h) < 1)) this.addPerch(`survey:${s.id}`, at, s.name);
    }
  }

  /** (cove, O-130) Bayard's Cove, its people and its three things to find: no marker and no order leads to them. */
  private buildCove(): void {
    if (!hasCove(this.world)) return;
    this.cove = new Cove(this);
    this.npcs.push(...this.cove.npcs);
  }

  /** (cove) The two things to be found in Bayard's Cove, while they lie where they are to be found. */
  protected override keepsQuiet(it: Item): boolean {
    return !!this.cove?.toBeFound(it);
  }

  /** (secondlook) A press at the impound ticket with the private's hand over it. */
  override missNote(): string | undefined {
    return this.cove?.underHand(this.gull.pos) ? 'The private has a hand on it. He needs that hand to play.' : undefined;
  }

  /**
   * (secondlook) {land} held at the fort's yard comes down in the yard: the parapet over it, a perch with a name, won
   * from anywhere outside the wall, and without it the gull sank behind the wall before the yard was in reach. Looked
   * at itself (within YARD_NOT_WALL_M of the line of sight) the parapet still wins.
   */
  override findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined {
    const p = super.findPerch(from, look, maxDist, maxAngleDeg);
    if (!this.cove || maxDist < DELIVERY_REACH || dist2d(from, v3(COVE.yard[0], COVE.yard[1], 0)) > YARD_LOOK_M + 9) return p;
    if (p) {
      const to = v3(p.pos.e - from.e, p.pos.n - from.n, p.pos.h + 0.4 - from.h);
      const along = to.e * look.e + to.n * look.n + to.h * look.h;
      if (Math.hypot(to.e, to.n, to.h) ** 2 - along ** 2 < YARD_NOT_WALL_M ** 2) return p;
    }
    // Where the look comes down to the floor. The rim of the wall may be in its way: the camera sees over it from
    // behind and above the gull, and the glide goes over it too. Nothing else may be.
    const k = (from.h - YARD_H) / Math.max(-look.h, 1e-3);
    if (k > YARD_LOOK_M || k < 0) return p;
    const at = v3(from.e + look.e * k, from.n + look.n * k, YARD_H);
    at.h = this.world.footAt(at.e, at.n);
    if (!this.cove.inYard(at)) return p;
    const hit = this.world.raycast(from, at, 0, isAlive);
    if (hit && dist2d(hit.point, at) > YARD_RIM_M) return p;
    return { id: 'drop:yard', name: 'The yard', hint: '', pos: at };
  }

  /** (cove) The town's gulls, with the one by the old nest first while the gull is near enough to see it. */
  private withCoveGull(gulls: AmbientGull[]): AmbientGull[] {
    const c = this.cove;
    return c && Math.hypot(this.gull.pos.e - c.bird.pos.e, this.gull.pos.n - c.bird.pos.n) < COVE_GULL_SEEN_M ? [c.bird, ...gulls] : gulls;
  }

  /**
   * PS Duke of Devonshire, laid up off Kingswear (File 5's steamer, drawn here by the mission as File 5 draws her, the
   * scenery's own left out): solid, afloat, and a survey station on her saloon roof.
   */
  private buildSteamer(): void {
    const s = STEAMER_BERTH;
    const wl = this.world.waterLevel;
    const fw = (a: number, c: number) => ({ e: s.e + a * Math.sin(s.yaw) + c * Math.cos(s.yaw), n: s.n + a * Math.cos(s.yaw) - c * Math.sin(s.yaw) });
    const box = (a: number, c: number, hx: number, hy: number, h0: number, h1: number, tag: string) => ({ solid: this.box(fw(a, c).e, fw(a, c).n, -s.yaw, hx, hy, wl + h0, wl + h1, tag), dh0: h0, dh1: h1 });
    // (the lead, O-38) Where the world has her as a mover (src/gull/game/steamer.ts: the game, and the tests that add
    // her), she sails, and the station rides her saloon roof (movePlatforms). Elsewhere she is the prop she was.
    this.duke = this.world.movers.driver<SteamerRun>('steamer');
    if (this.duke && !this.duke.sails) this.duke.reset('free', 1, wl);
    if (!this.duke) this.addProp({
      id: 'duke',
      kind: 'paddle_steamer',
      pos: v3(s.e, s.n, wl),
      yaw: s.yaw,
      float: 0,
      data: { name: 'DUKE OF DEVONSHIRE' },
      solids: steamerSolids(box, (a, c, r, h0, h1, tag) => ({ solid: this.cyl(fw(a, c).e, fw(a, c).n, r, wl + h0, wl + h1, tag), dh0: h0, dh1: h1 })),
    });
    // handoff: (afloat) the scenery's own Duke of Devonshire (src/render/afloat/lying1967.ts): the mission draws her.
    this.hiddenVessels = [STEAMER_LYING];
    const station = STATIONS.find((x) => x.afloat?.prop === 'duke');
    const top = fw(-STEAMER_ROOF.aft, -STEAMER_ROOF.port);
    // Her perch is named for her prop (duke:…), so it follows the tide with her (Mission.updateFloating).
    const p = this.addPerch('duke:survey', v3(top.e, top.n, wl + (station?.afloat?.up ?? STEAMER_ROOF.up)), station?.name ?? 'PS Duke of Devonshire');
    this.dukePerch = p;
    if (station) this.spots.set(station.id, p.pos);
  }

  /** (the lead, O-38) The station on the steamer goes where she goes: her saloon roof, wherever she is on her round. */
  protected override movePlatforms(_dt: number): void {
    const d = this.duke;
    const p = this.dukePerch;
    if (!d || !p || !d.ship.active) return;
    const q = d.ship.pose;
    const sin = Math.sin(q.heading);
    const cos = Math.cos(q.heading);
    p.pos.e = q.e - STEAMER_ROOF.aft * sin - STEAMER_ROOF.port * cos;
    p.pos.n = q.n - STEAMER_ROOF.aft * cos + STEAMER_ROOF.port * sin;
    p.pos.h = q.h + STEAMER_ROOF.up;
  }

  /** Where a station's spot is now. */
  private spotOf(s: Station): Point {
    const p = this.spots.get(s.id);
    if (s.afloat) {
      // The perch object itself, which the tide moves.
      const per = this.perches.find((q) => q.id === `${s.afloat!.prop}:survey`);
      if (per) return per.pos;
    }
    // (finder) The Old Battery's station is whichever casemate's floor the gull is nearest: in at any gunport will do.
    if (s.indoor) {
      const g = this.gull.pos;
      const k = passagePerches().reduce((b, q) => (Math.hypot(q.e - g.e, q.n - g.n) < Math.hypot(b.e - g.e, b.n - g.n) ? q : b));
      return v3(k.e, k.n, PASSAGES.floor);
    }
    return p ?? { e: s.e, n: s.n, h: this.world.cellTop(s.e, s.n) };
  }

  /** Take up a saved survey (call before the flight starts). */
  loadSurvey(r: SurveyRecord): void {
    this.survey.load(r);
  }

  /** The memorandum waiting to be shown, if any; once taken, it is gone. */
  takeMemo(): Threshold | undefined {
    const m = this.memo;
    this.memo = undefined;
    return m;
  }

  /** (archive) A file found this flight, to be saved with the progress; once taken, it is gone. */
  takeFound(): string | undefined {
    const f = this.foundToSave;
    this.foundToSave = undefined;
    return f;
  }

  /** (archive) The file the player asked to open now ({signal} while it is offered); once taken, it is gone. */
  takeOpen(): string | undefined {
    const f = this.openWanted;
    this.openWanted = undefined;
    return f;
  }

  /** (archive) The found file is on offer: the prompt says so, and {signal} opens it. */
  get offering(): boolean {
    return this.running && this.offerUntil >= 0 && this.elapsed < this.offerUntil;
  }

  protected override onSignal(): boolean {
    if (!this.offering) return false;
    this.offerUntil = -1;
    this.openWanted = FOUND_FILE;
    return true;
  }

  /** The station the pin shows: the last one's `next`, or the nearest not yet fixed, from the gull (Survey.nextFrom). */
  nextStation(): Station | undefined {
    return this.survey.nextFrom(this.gull.pos);
  }

  override currentTarget(): V3 | undefined {
    const o = this.pickedOrder();
    const aim = o && this.aimOf(o);
    if (aim) return { ...aim };
    if (!this.pin) return undefined;
    const s = this.nextStation();
    if (!s) return undefined;
    if (s.indoor && this.gunportWay() === 'off') return this.offGunport();
    return { ...this.spotOf(s) };
  }

  /** (finder) The point off the middle gunport the marker leads to first, for the indoor station. */
  private offGunport(): V3 {
    const x = EMBRASURES[1]!;
    const [e, n] = passageAt((x.u0 + x.u1) / 2, GUNPORT_WAY.i);
    return v3(e, n, PASSAGES.sill + GUNPORT_WAY.up);
  }

  /**
   * (finder) Where the gull is on the way in to the indoor station: 'in' (inside the battery), 'cone' (before the middle
   * gunport, low enough to come in at it), or 'off' (anywhere else: the marker is off the gunport first).
   */
  private gunportWay(): 'in' | 'cone' | 'off' {
    const g = this.gull.pos;
    if (inPassages(g.e, g.n, g.h, 0.3)) return 'in';
    return this.inCone ? 'cone' : 'off';
  }

  /** (finder) Whether the gull is in the cone before the middle gunport (kept with the mission's step: `watchCone`). */
  private inCone = false;

  /**
   * Into the cone: before the middle gunport, low enough to come in at it. Once in, the way stays "in at the gunport"
   * while the gull is in the air before the face: a landing glide that swings out of the cone is not told to fly out.
   */
  private watchCone(): void {
    const gull = this.gull;
    const g = gull.pos;
    const x = EMBRASURES[1]!;
    const [u, i] = passageUI(g.e, g.n);
    const c = GUNPORT_WAY.cone;
    const uc = (x.u0 + x.u1) / 2;
    if (i < c.i && i > GUNPORT_WAY.i - 12 && Math.abs(u - uc) < c.u && g.h < PASSAGES.sill + c.up && g.h > PASSAGES.sill - 1) this.inCone = true;
    else if (this.inCone && (!gull.isAirborne() || i > 1 || i < GUNPORT_WAY.i - 16 || Math.abs(u - uc) > 12 || g.h > PASSAGES.sill + c.up + 6)) this.inCone = false;
  }

  /**
   * (seventh, X-11) The pin on a roof above the gull: climb first, as File 1's coach says at the station roof
   * (LAND_CLIMB). A stranger stood against the booking office's wall, 7 m under the pin, for 110 s with no prompt.
   * In the air the line begins "Fly" and names no {land}: holding {land} never climbs.
   */
  override prompt(): string {
    if (this.offering) return FOUND_PROMPT;
    const own = super.prompt();
    if (own || !this.running) return own;
    const t = this.currentTarget();
    const g = this.gull;
    const ordered = this.onOrder;
    // (review 9, Z-3) In the Old Battery with nothing left to do there (its station surveyed, the file's offer left to
    // lapse): the way out. Before, the next pin was behind the brick and nothing was said: a stranger stood 275 s.
    if (g.mode !== Mode.Tumble && (ordered || !this.nextStation()?.indoor) && inPassages(g.pos.e, g.pos.n, g.pos.h, 0.3)) return WAY_OUT_PROMPT;
    if (g.mode !== Mode.Tumble && this.ordersPin && this.orders?.aboard()) return FARE_PROMPT;
    if (!t || g.mode === Mode.Tumble) return '';
    // (finder, D142) The station inside the Old Battery: off the gunport first, then in at it.
    if (!ordered && this.nextStation()?.indoor) {
      const way = this.gunportWay();
      if (way === 'off') return g.isAirborne() ? 'Fly out to the marker, off the Old Battery’s gunports.' : 'The next station is inside the Old Battery. {flap} to take off, and go in at a gunport from the sea.';
      if (way === 'cone' && g.isAirborne()) return 'In at the gunport: hold {land} at the marker.';
      return '';
    }
    const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
    if (flat > PIN_ABOVE.within || t.h - g.pos.h < PIN_ABOVE.over) return '';
    // (encore, F-15) Not while the jets' plate says to go low: a prompt is shown beside it now, and must not say the opposite.
    if (this.jets.cue()) return '';
    return g.isAirborne() ? 'Fly up over the roof first: hold {flap}. The pin is above you.' : 'The pin is on the roof above you. Hold {flap} to take off and climb over it.';
  }

  /** (O-129) The permit checks' trouble (permits.ts): a drop on a sentry's list, and what comes of it. */
  readonly permits = new PermitsTrouble(this);

  protected override onSplat(at: V3): void {
    this.permits.splat(at);
  }

  protected override onStart(): void {
    this.music('free');
    const mother = tagOf('mother');
    const n = this.survey.count;
    const total = this.survey.total;
    this.keepBill();
    // (orders) With orders to be had in the air, they are what the marker is on, and what she says; the survey keeps.
    const open = this.ordersPin ? (this.orders?.open.filter((o) => o.kind.weight < 3).length ?? 0) : 0;
    if (open) {
      this.after(3, () => this.sayLine('common.orders_start', open > 1 ? 0 : 1, undefined, () => !this.orders?.open.some((o) => o.kind.weight < 3)));
      return;
    }
    if (this.survey.complete) return;
    this.after(3, () => {
      if (n === 0) {
        this.say(mother, 'Standing order 27G. Our only map of Dartmouth is older than the occupation. You are the survey.', 6, 'normal');
        // Gull Britannia: with the pin turned off (Settings), she does not promise one.
        this.say(mother, `Land on each survey station and stand still a moment. ${total} of them. ${this.pin ? 'The pin shows the nearest.' : 'The list is in the logbook.'}`, 6, 'normal');
      } else {
        this.say(mother, `Form 27G continues. ${n} of ${total} stations fixed. Carry on when ready.`, 5, 'normal');
      }
    });
  }

  protected override tick(dt: number): void {
    const g = this.gull;
    this.castle?.step(dt, g.pos, g.mode === Mode.Ground);
    this.cove?.step(dt);
    const mother = tagOf('mother');
    this.permits.tick();
    this.watchCone();
    this.mindPaper(dt);
    this.sendFor();
    if (this.orders && (this.plateIn -= dt) <= 0) {
      this.plateIn = 0.25;
      this.keepBill();
    }
    // (finder, Y-1) The gunport's gull, among the town's gulls while the gull is within sight of the battery: first in
    // the list, which the view draws the first sixteen of.
    if (this.world.rooms.length && Math.hypot(g.pos.e - GUNPORT_AT[0], g.pos.n - GUNPORT_AT[1]) < GUNPORT_GULL_SEEN_M) this.ambient = [gunportGull(this.elapsed, this.gunportBird), ...this.flock.gulls];
    else this.ambient = this.withCoveGull(this.flock.gulls);
    if (!this.cruiserSaid && Math.hypot(g.pos.e - CRUISER.e, g.pos.n - CRUISER.n) < CRUISER_SAID_M) {
      this.cruiserSaid = true;
      this.say(mother, CRUISER_LINE, 6, 'normal');
    }
    for (const p of [...PLACE_LINES, FLOTILLA_PLACE, GOODS_PLACE, ...INN_LINES, ...ADDITION_LINES]) {
      if (this.placesSaid.has(p.id) || !p.at.some(([e, n]) => Math.hypot(g.pos.e - e, g.pos.n - n) < p.r)) continue;
      this.placesSaid.add(p.id);
      this.say(mother, p.line, 6, 'normal');
    }
    // (battery, O-54) The missile batteries, the first time a flight comes near each.
    for (const b of BATTERY_LINES) {
      const id = `battery:${b.id}`;
      if (this.placesSaid.has(id) || Math.hypot(g.pos.e - b.at[0], g.pos.n - b.at[1]) >= b.r) continue;
      this.placesSaid.add(id);
      this.say(mother, b.line, 6, 'normal');
    }
    // (passages, O-67) The Old Battery's passages, the first time the gull goes in at one of its ways in.
    if (!this.passagesFound && this.world.rooms.length && inPassages(g.pos.e, g.pos.n, g.pos.h)) {
      this.passagesFound = true;
      this.placesSaid.add('passages');
      this.placesSaid.add('gunports');
      // (archive) And the file in there. (finder, Y-17) One line, said first: what the place is, and what is in it.
      this.foundToSave = FOUND_FILE;
      this.offerUntil = this.elapsed + FOUND_OFFER_S;
      this.foundAt = this.elapsed;
      this.sayLine('m8.found', 0);
    }
    // (finder, Y-1) Near a gunport of the Old Battery, not yet in: once a flight.
    if (!this.placesSaid.has('gunports') && this.world.rooms.length && PASSAGE_MOUTHS.some((x) => x.id !== 'stair' && Math.hypot(g.pos.e - x.e, g.pos.n - x.n) < GUNPORT_SAID_M)) {
      this.placesSaid.add('gunports');
      this.say(mother, GUNPORT_LINE, 6, 'normal', () => this.passagesFound);
    }
    // (market, O-65) The Pannier Market on market day, the first time the gull stands in its yard.
    if (!this.placesSaid.has('market') && g.mode === Mode.Ground && inMarketYard(g.pos.e, g.pos.n)) {
      this.placesSaid.add('market');
      this.say(mother, MARKET_LINE, 6, 'normal');
    }
    for (const ev of this.survey.step(dt, { pos: g.pos, standing: g.mode === Mode.Ground })) {
      if (ev.type === 'fixed') {
        this.sfx('objective', undefined, -3);
        this.banner(`Station fixed: ${ev.station.name} · ${ev.count} of ${this.survey.total}`, 'good', 3);
        // (seventh, X-10) A station's description is said while it is the station just fixed, or not at all: never two
        // stations on (the Boat Float's was heard at the fifth station), nor long after (STATION_STALE_S).
        const n = this.survey.count;
        const at = this.elapsed;
        // (finder, Y-17) Inside the Old Battery just found, the find has said it: the station's own line is not said too.
        const fresh = ev.station.indoor && this.foundAt >= 0 && at - this.foundAt < FIND_FRESH_S;
        if (!fresh) for (const line of ev.station.lines) this.say(mother, line, 6, 'normal', () => this.survey.count > n || this.elapsed > at + STATION_STALE_S);
      } else {
        const t = ev.threshold;
        // The last one has the end of a file's brass; the others, the chime of a delivery.
        if (t.at >= this.survey.total) this.sfx('sting_complete', undefined, -3);
        else this.sfx('deliver', undefined, -3);
        this.say(mother, t.radio, 5, 'normal');
        this.after(MEMO_AFTER, () => {
          this.memo = t;
        });
      }
    }
  }
}
