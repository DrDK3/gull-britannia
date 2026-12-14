/**
 * Free flight: the harbour in the weather the player chose, with nothing to do but fly, perch and poop, and a standing
 * order for those who want one: Form 27G, the survey of the occupied town (survey.ts). Its stations are perches; one
 * stood on for a moment is fixed, with a stamp, a sound and a word from Mother. The marker shows the nearest station
 * not yet fixed, unless the player has turned it off (`pin`). Nothing fails and nothing is timed.
 */
import { CRUISER } from './cruiser';
import { windOf } from './flight/wind';
import { Mode } from './gull';
import { M1_CONDITIONS } from './m1';
import { M5, steamerSolids } from './m5';
import { Mission } from './mission';
import { tagOf } from './story';
import { STATIONS, Survey, type Point, type Station, type SurveyRecord, type Threshold } from './survey';
import { WEATHERS, weatherWind, type WeatherId } from './weather';
import { insideSolid2d, v3, type V3, type World } from './world';

/** How far in from the edge of the play area the weather slackens (world.windEdge, m). */
const WIND_EDGE = 220;
/** After a threshold's radio line, this long before its memorandum is handed over (s, mission time). */
const MEMO_AFTER = 3;
/** Within this far of the cruiser in the Range (m), Mother says what she is: once a flight. */
export const CRUISER_SAID_M = 380;
export const CRUISER_LINE = 'That is the cruiser Protokol. Twelve six-inch guns, 1,250 men and, we are told, one samovar. Do not sit on the guns.';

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
    const s = M5.steamer;
    const wl = this.world.waterLevel;
    const fw = (a: number, c: number) => ({ e: s.e + a * Math.sin(s.yaw) + c * Math.cos(s.yaw), n: s.n + a * Math.cos(s.yaw) - c * Math.sin(s.yaw) });
    const box = (a: number, c: number, hx: number, hy: number, h0: number, h1: number, tag: string) => ({ solid: this.box(fw(a, c).e, fw(a, c).n, -s.yaw, hx, hy, wl + h0, wl + h1, tag), dh0: h0, dh1: h1 });
    this.addProp({
      id: 'duke',
      kind: 'paddle_steamer',
      pos: v3(s.e, s.n, wl),
      yaw: s.yaw,
      float: 0,
      data: { name: 'DUKE OF DEVONSHIRE' },
      solids: steamerSolids(box, (a, c, r, h0, h1, tag) => ({ solid: this.cyl(fw(a, c).e, fw(a, c).n, r, wl + h0, wl + h1, tag), dh0: h0, dh1: h1 })),
    });
    // handoff: (afloat) the scenery's own Duke of Devonshire (src/render/afloat/lying1967.ts): the mission draws her.
    this.hiddenVessels = ['PS Duke of Devonshire'];
    const station = STATIONS.find((x) => x.afloat?.prop === 'duke');
    const top = fw(-9, -1.5);
    // Her perch is named for her prop (duke:…), so it follows the tide with her (Mission.updateFloating).
    const p = this.addPerch('duke:survey', v3(top.e, top.n, wl + (station?.afloat?.up ?? 3.9)), station?.name ?? 'PS Duke of Devonshire');
    if (station) this.spots.set(station.id, p.pos);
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

  /** The nearest station not yet fixed, from the gull. */
  nextStation(): Station | undefined {
    return this.survey.nearestOpen(this.gull.pos);
  }

  override currentTarget(): V3 | undefined {
    if (!this.pin) return undefined;
    const s = this.nextStation();
    return s ? { ...this.spotOf(s) } : undefined;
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
    for (const ev of this.survey.step(dt, { pos: g.pos, standing: g.mode === Mode.Ground })) {
      if (ev.type === 'fixed') {
        this.sfx('objective', undefined, -3);
        this.banner(`Station fixed: ${ev.station.name} · ${ev.count} of ${this.survey.total}`, 'good', 3);
        for (const line of ev.station.lines) this.say(mother, line, 6, 'normal');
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
