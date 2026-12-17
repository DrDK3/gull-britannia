/**
 * Free flight: the harbour in the weather the player chose, with nothing to do but fly, perch and poop, and a standing
 * order for those who want one: Form 27G, the survey of the occupied town (survey.ts). Its stations are perches; one
 * stood on for a moment is fixed, with a stamp, a sound and a word from Mother. The marker shows the nearest station
 * not yet fixed, unless the player has turned it off (`pin`). Nothing fails and nothing is timed.
 */
import { BATTERY_LINES } from './battery';
import { MARKET_LINE, inMarketYard, marketPerches } from './market';
import { PASSAGES_LINE, inPassages, passagePerches } from './passages';
import { CRUISER } from './cruiser';
import { FLOTILLA, FLOTILLA_LINE, FLOTILLA_SAID_M } from './flotilla';
import { windOf } from './flight/wind';
import { Mode, type Perch } from './gull';
import { M1_CONDITIONS } from './m1';
import { STEAMER_BERTH, STEAMER_LYING, STEAMER_ROOF, steamerSolids, type SteamerRun } from './steamer';
import { Mission } from './mission';
import { tagOf } from './story';
import { STATIONS, Survey, type Point, type Station, type SurveyRecord, type Threshold } from './survey';
import { WEATHERS, weatherWind, type WeatherId } from './weather';
import { insideSolid2d, v3, type V3, type World } from './world';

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
/** (flotilla, O-57) The garrison's patrol vessels and their crabbers: said the first time a flight comes near either
 * group, as a place's line (kept out of PLACE_LINES, which a flight over the hill and the creek hears in full). */
export const FLOTILLA_PLACE: (typeof PLACE_LINES)[number] = { id: 'flotilla', at: FLOTILLA.filter((v) => v.kind !== 'crabber').map((v) => [v.e, v.n] as const), r: FLOTILLA_SAID_M, line: FLOTILLA_LINE };

/** (archive, D121) The file found in the Old Battery, how long it is offered there and then, and the offer. */
export const FOUND_FILE = 'm8';
export const FOUND_OFFER_S = 20;
export const FOUND_PROMPT = 'File 8 found: {signal} to open it now. Or fly on: it keeps in the cabinet.';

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
  /** (the lead, O-38) The paddle steamer as a mover, where the world has her, and the station's perch on her roof. */
  private duke?: SteamerRun;
  private dukePerch?: Perch;
  /** Where each station's spot is, as set up (a station afloat is read from its perch, which follows the tide). */
  private readonly spots = new Map<string, V3>();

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
    if (this.world.rooms.some((r) => r.id.startsWith('passages:'))) for (const p of passagePerches()) this.addPerch(p.id, v3(p.e, p.n, p.h), p.name);
    // (market, O-65) The Pannier Market's perches, from its plan.
    for (const p of marketPerches((e, n) => this.world.groundAt(e, n))) this.addPerch(p.id, v3(p.e, p.n, p.h), p.name);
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
      const at = roof > foot + 1 ? v3(s.e, s.n, roof) : this.world.standOn(s.e, s.n, foot);
      this.spots.set(s.id, at);
      if (!this.perches.some((p) => Math.hypot(p.pos.e - at.e, p.pos.n - at.n) < 1.6 && Math.abs(p.pos.h - at.h) < 1)) this.addPerch(`survey:${s.id}`, at, s.name);
    }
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

  /** The nearest station not yet fixed, from the gull. */
  nextStation(): Station | undefined {
    return this.survey.nearestOpen(this.gull.pos);
  }

  override currentTarget(): V3 | undefined {
    if (!this.pin) return undefined;
    const s = this.nextStation();
    return s ? { ...this.spotOf(s) } : undefined;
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
    if (!t || g.mode === Mode.Tumble) return '';
    const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
    if (flat > PIN_ABOVE.within || t.h - g.pos.h < PIN_ABOVE.over) return '';
    return g.isAirborne() ? 'Fly up over the roof first: hold {flap}. The pin is above you.' : 'The pin is on the roof above you. Hold {flap} to take off and climb over it.';
  }

  protected override onStart(): void {
    this.music('free');
    const mother = tagOf('mother');
    const n = this.survey.count;
    const total = this.survey.total;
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
    const mother = tagOf('mother');
    if (!this.cruiserSaid && Math.hypot(g.pos.e - CRUISER.e, g.pos.n - CRUISER.n) < CRUISER_SAID_M) {
      this.cruiserSaid = true;
      this.say(mother, CRUISER_LINE, 6, 'normal');
    }
    for (const p of [...PLACE_LINES, FLOTILLA_PLACE, ...INN_LINES]) {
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
      this.say(mother, PASSAGES_LINE, 6, 'normal');
      // (archive) And the file in there.
      this.foundToSave = FOUND_FILE;
      this.offerUntil = this.elapsed + FOUND_OFFER_S;
      this.sayLine('m8.found', 0);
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
        for (const line of ev.station.lines) this.say(mother, line, 6, 'normal', () => this.survey.count > n || this.elapsed > at + STATION_STALE_S);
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
