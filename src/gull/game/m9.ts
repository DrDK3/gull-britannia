/**
 * File 9: A Gull On A Post. Start Bay to the lower harbour and out again, Sunday 25 June 1967, 21.25: the second
 * postscript (docs/story/missions/m9.md).
 *
 * The owner asked for it: find a British periscope in Start Bay, guide the submarine into the river to blow up a Russian
 * boat, guide her out under the hunt of jets, boats and helicopters. The boat is a lighter full of fines with nobody on
 * it, and the rule the player is told is three sentences long:
 *
 *  - she goes where the gull goes (m9sub.ts);
 *  - a periscope under way has a feather, and a searchlight that crosses it stops on it;
 *  - stand on it and it is a gull on a post; stop her and it is only a post.
 *
 * The lights are the game's own (m6light.ts Searchlight: S-197's lamp, here on the Protokol, the castle, the guard
 * boats and the helicopter). One that has her bare and under way for GRACE_S is an incident: one rung (HEAT.spotted), and
 * she is deep for DEEP_S. The ladder's top loses the file, as do the end of the flood with no shot and the end of the ebb
 * with her still inside. Nothing looks for the gull: it is a gull.
 *
 * What the screen says (`subKey`) comes from the same tests as the lights use: `eta` is when a sweep will be over her.
 *
 * The jets and the helicopter are the game's own too, sent for by the mission (`send`) rather than by their schedule.
 *
 * `from` begins the file from as far as an earlier go had got (the controller remembers `stage` when a file is lost): the
 * bay, the lighter, or the shot. Deterministic: the seed decides where she is in the bay and where each lamp's sweep begins.
 */
import { HEAT } from './alert';
import { CRUISER, TIER2_Y, cruiserAt } from './cruiser';
import { hasEyes, inPicture } from './fieldbook';
import { windOf } from './flight/wind';
import { Mode, RADIUS, type GullControls } from './gull';
import type { Helicopters } from './helicopters';
import { ItemState, type Item } from './items';
import type { Jets } from './jets';
import { Searchlight, type LightTarget } from './m6light';
import { Frame } from './enclosure';
import { Track } from './m6route';
import { M9_TRACK, SUB, S_CASTLES, S_DIVE, S_LIE, Tardy } from './m9sub';
import { Mission, type DropPoint, type GradeBand, type MissionConditions, type Npc, type Prop, type WatchCue } from './mission';
import type { Moment } from './photographs';
import { M9_STORY, barks, objectiveText, perch, remark, toast } from './story';
import { v3, type Platform, type Solid, type V3, type World } from './world';

/**
 * Sunday 25 June 1967, 21.25 British Summer Time. Three days after the full moon, so springs; the hour and height of high
 * water are estimated from the moon as the bible's are (File 4's and File 6's evenings), not taken from a tide table.
 */
export const M9_CONDITIONS: MissionConditions = {
  startTime: '1967-06-25T20:25:00Z',
  windKn: 6,
  windFromDeg: 225,
  hwTime: '1967-06-25T20:40:00Z',
  hwHeightM: 4.7,
  lwHeightM: 0.8,
  sky: 'fair',
};
/** The water at the start (m ODN), from M9_CONDITIONS' tide (tested). */
export const M9_WATER = 2.07;
/** The sun's clock against the operation's (drawing only, as File 6's): down as she comes in, dusk as she goes out. */
export const M9_SUN_RATE = 6;
/**
 * And begins this far behind the clock (s; drawing only): three and a half degrees up as the file opens, so that she is
 * looked for on a lit sea; down as the lighter goes up; and dusk, under the lights, on the way out.
 */
export const M9_SUN_LAG = 25 * 60;

/** The file's stages: where "Try again" begins. */
export type Stage9 = 'bay' | 'inside' | 'after';

/** The water south of the Range where she is found: the file's own play box (World.addBox), over open sea. */
export const BAY_BOX = { eMin: 640, eMax: 1420, nMin: -2300, nMax: -1240 } as const;

/** The tide: in by the end of the flood, out by the end of the ebb she can use (s); and a file begun at the lighter. */
export const FLOOD_S = 840;
export const EBB_S = 600;
export const FLOOD_INSIDE_S = 450;
/** With the gull on her and no light near, she keeps way on this long, and then waits to be led (s). */
export const IDLE_S = 7;
/** A light on her, bare and under way, this long is an incident (s); then she is deep this long (s). */
export const GRACE_S = 2.5;
export const DEEP_S = 10;
/** The screen names a light this long before it crosses her (s); this near, stopping her is the only answer left (s). */
export const WARN_S = 9.5;
export const LATE_S = 3;
/** (firstweek) No light finds her that the screen has not been naming this long (s): with GRACE_S, the least anyone has to act in. */
export const NAMED_S = 4;
/** (firstweek) Stopped by a call, she comes on again by herself when the light has gone and the next is this far off (s); if none came, after this long (s). */
export const CLEAR_S = 4.5;
export const HOLD_S = 12;
/** Within this of her the call is heard (m). */
export const CALL_M = 180;
/** Mother's bearings on her in the bay: how far out each is (m), and when it comes (s into the search). */
export const BEARINGS: readonly { off: number; at: number }[] = [
  { off: 130, at: 0 },
  { off: 80, at: 25 },
  { off: 25, at: 50 },
];
/** The marker keeps this far ahead of her along the deep water (m). */
export const LEAD_M = 90;

/** The lighter: where she lies, moored head and stern across the stream, and her size (m): File 7's store lighter's (m7.ts LIGHTER). */
export const LIGHTER9 = { e: -60, n: -330, yaw: (195 * Math.PI) / 180, half: 15, beam: 3.5, freeboard: 1.5, stack: 5, house: 3.6 } as const;
/** The crate his mug stands on: under a gull's step (m). */
export const CRATE_H = 0.4;
/** The dinghy at her stern. */
export const DINGHY = { half: 1.75, beam: 0.72, sheer: 0.55, thwart: 0.38, speed: 2.4, clear: 70 } as const;
/** The shot: this near the line (rad), the gull between her and the lighter and under this height (m); the torpedo's speed (m/s); how long nothing happens (s); clear of it (m); and how long there is to look at it before she asks to be taken out (s). */
export const SHOT = { bow: (4 * Math.PI) / 180, gull: (9 * Math.PI) / 180, near: 14, top: 40, speed: 23, pause: 4, clear: 42, look: 7 } as const;
/**
 * (encore, F-14) The shot waits for its spotter: she goes up when the lighter has been well inside the gull's picture for
 * `for` s (`half`: this near the middle of the view, rad; under {scout}'s long glass `scout`; no farther off than `far` m,
 * clear of her, with nothing between), and at the latest `most` s after the torpedo reached her. Unwatched for `nudge` s, her
 * Captain says so, once. It was four seconds whatever the gull was doing, and twenty careful pilots of twenty had
 * their backs to her. Not watched by the end of it (`missed` s after): a print (`moment`).
 */
export const WATCH = { half: 28 * (Math.PI / 180), scout: 11 * (Math.PI / 180), far: 420, for: 0.7, nudge: 8, most: 24, missed: 2.5 } as const;
/** The print of it (`moment`): how old the burst is (s), and the dinghy between it and the camera (m from the lighter; m to one side). */
const PRINT9 = { at: 1.3, dinghy: 48, aside: 4.5 } as const;

const PI = Math.PI;
const DEG = PI / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const O = (id: string) => objectiveText('m9', id);
const P = (id: string) => perch('m9', id);
/**
 * (firstweek) So many finds on one leg, in or out, and the file is lost, begun again at that leg. The ladder alone forgets
 * a find in half a minute: a pilot who minded no light at all was found eight times and had his receipt.
 */
export const FINDS = 4;
const T = (k: string) => toast('m9', k);

/** A searchlight of the file's: whose it is, the lamp, and where it stands now. */
export interface Eye {
  id: 'cruiser' | 'castle' | 'boat' | 'hunter' | 'heli';
  lamp: Searchlight;
  pos: () => V3;
  heading: () => number;
  lit: () => boolean;
  prop: Prop;
  yawWas: number;
  dir: number;
  /** How long the screen has been naming this light, on its way to her (s). */
  named: number;
  /** What `eta` last read, and what it made of it. */
  read: { yaw: number; e: number; n: number; held: boolean; order: string; busy: string; eta: number };
}

/** A guard boat: a platform on a beat, a lamp on her wheelhouse. */
interface GuardBoat {
  track: Track;
  s: number;
  dir: number;
  speed: number;
  yaw: number;
  platform: Platform;
  prop: Prop;
}

/** Forty dan buoys on Mr Tozer's pots, either side of her way out at the mouth and in the Range: posts, all evening. */
export const DANS: readonly { e: number; n: number }[] = (() => {
  const out: { e: number; n: number }[] = [];
  for (let k = 0; k < 40; k++) {
    const s = S_CASTLES + 40 - k * 13;
    const at = M9_TRACK.at(s);
    const h = M9_TRACK.heading(s);
    const side = k % 2 === 0 ? 1 : -1;
    const off = side * (15 + ((k * 7) % 5) * 4);
    out.push({ e: at.e + Math.cos(h) * off, n: at.n - Math.sin(h) * off });
  }
  return out;
})();

/** What the screen says about her (Mission9.subKey), and the words. */
export type SubKey = 'found' | 'light' | 'stand' | 'late' | 'far' | 'stay' | 'go' | 'waitLight' | 'on' | 'shoal' | 'lost' | 'deep' | 'lead';
export const SUB_PROMPT: Readonly<Record<SubKey, string>> = {
  found: '{flap}, and fly on ahead of her. She goes where you go.',
  light: '{call}. The light has her: stop her.',
  stand: '{land} on her: a light is coming. Or {call}, and she stops.',
  late: '{call}. Stop her, before the light.',
  far: 'Fly back to her, at the marker. A light is coming.',
  stay: 'Wait. The light is coming over: a gull on a post.',
  go: '{flap}. The light has gone: fly on ahead of her.',
  waitLight: 'Wait. She is only a post: let the light go over.',
  on: 'Wait. She has stopped, and will come on. Or {call}, and she comes now.',
  shoal: 'Fly to the marker. The water ahead of her is too shallow.',
  lost: 'Fly back towards her. She has lost sight of you, and stopped.',
  deep: 'Fly on ahead of her. She is deep, and will be up in a moment.',
  lead: 'Fly on, well ahead of her. She goes where you go.',
};

export class Mission9 extends Mission {
  readonly sub: Tardy;
  /** How far the operation has got: where "Try again" begins. */
  stage: Stage9;
  readonly from: Stage9;
  readonly eyes: Eye[] = [];
  readonly tally = { incidents: 0, saved: 0, stops: 0, passed: 0, shoals: 0, losses: 0, offLine: 0, calls: 0 };
  /** When things happened (s), or -1: heard, found, off the lighter, the dinghy away, fired, struck, gone up, clear. */
  readonly times = { heard: -1, found: -1, lying: -1, adrift: -1, fired: -1, struck: -1, burst: -1, out: -1, place: -1, bye: -1 };
  /** The light that is on her now, bare, and for how long (s). */
  bare = 0;
  caughtBy: Eye | undefined;
  private passingAt = -9;
  /** How she was lost, if she was. */
  lostTo: '' | 'lights' | 'flood' | 'ebb' = '';
  wing = false;
  scope!: Platform;
  scopeProp!: Prop;
  lighterProp!: Prop;
  mug!: Item;
  dinghyDrop!: DropPoint;
  private dinghy!: { platform: Platform; prop: Prop; e: number; n: number; yaw: number };
  private lighterSolids: Solid[] = [];
  private kulik!: Npc;
  private kulikAt = -1;
  private readonly boats: GuardBoat[] = [];
  private torpedo!: Prop;
  private burst!: Prop;
  private wingProp!: Prop;
  private bearing = 0;
  private bearingYaw = 0;
  private searchFrom = 0;
  private stoodSince = -1;
  private litSince = -1;
  /** Her periscope as the lamps follow it: one object, moved with her. */
  private readonly lit: LightTarget = { id: 'scope', pos: v3() };
  private lampSaid = false;
  private scopeWas = { e: 0, n: 0, yaw: 0, h: 0 };
  /** She has asked to be taken out again. */
  private asked = false;
  private sentJets = false;
  private sentHeli = false;
  private noticeAt = -99;
  private byeN = 0;
  /** How long she has been stopped by a shoal (s). */
  private shoalFor = 0;
  private shoalTill = -1;
  /** (firstweek) Stopped by a call: since when (s), the light it was for as last read (s), and whether that has gone over. */
  private hold = { since: -1, t: Infinity, passed: false };
  /** (firstweek) She has asked to be taken out and waits where she lies until her pilot is near. */
  hailing = false;

  constructor(world: World, seed = 1967, from: Stage9 = 'bay') {
    super(world, seed);
    world.setWind(windOf(M9_CONDITIONS, seed, 0.08));
    world.addBox(BAY_BOX);
    this.from = from;
    this.stage = from;
    this.sunRate = M9_SUN_RATE;
    this.sunLag = M9_SUN_LAG - this.behind * M9_SUN_RATE;
    if (from === 'bay') {
      // Somewhere in the bay, south of the Dorothy May and near the deep water's end.
      const a = this.rng.range(-0.7, 0.7);
      const r = this.rng.range(120, 230);
      // (firstweek) 60 m nearer than she was: it was a minute and more from her to the first light, with nothing to do in it.
      const o = M9_TRACK.at(0);
      this.sub = new Tardy(o.e + 40 + Math.sin(PI + a) * (r - 120) + a * 90, o.n + 60 - Math.cos(a) * (r - 120), this.rng.range(-PI, PI));
      this.bearingYaw = this.rng.range(-PI, PI);
    } else {
      const at = M9_TRACK.at(S_LIE);
      this.sub = new Tardy(at.e, at.n, M9_TRACK.heading(S_LIE) + (from === 'after' ? PI : 0));
      this.sub.order = from === 'after' ? 'follow' : 'lie';
    }
  }

  // ------------------------------------------------------------------ setup

  protected setup(): void {
    this.id = 'm9';
    this.title = M9_STORY.title;
    this.lunchExpected = false;
    this.parTime = this.from === 'bay' ? 640 : this.from === 'inside' ? 420 : 260;
    this.alarmedBeat = 'm9.alarmed';
    const W = this.world;
    const wl = W.waterLevel;

    // The Dorothy May, at anchor at the south edge of the Range: the start, with Mother and Mr Tozer aboard.
    const dm = M9.dorothy;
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
    this.addPerch('dorothy:wheelhouse', house, P('dorothy:wheelhouse').name, P('dorothy:wheelhouse').hint, v3(this.sub.e, this.sub.n, wl));
    const south = Math.atan2(this.sub.e - dm.e, this.sub.n - dm.n);
    this.npcs.push({ id: 'mother', style: 'civilian', pos: aft(1.6, -0.7), yaw: south, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false });
    this.npcs.push({ id: 'skipper', style: 'civilian', pos: aft(2.6, 0.8), yaw: south + 0.5, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0.4, moving: false });

    this.buildLighter();
    this.buildScope();
    this.buildBoats();
    this.buildEyes();
    this.torpedo = this.addProp({ id: 'torpedo', kind: 'torpedo_track', pos: v3(this.sub.e, this.sub.n, wl), yaw: 0, visible: false, data: { moving: true, len: 0 } });
    this.burst = this.addProp({ id: 'burst', kind: 'paper_burst', pos: v3(LIGHTER9.e, LIGHTER9.n, wl), yaw: 0, data: { since: -1 } });
    // Mr Tozer's forty pots, each with its dan buoy; the Wing on them later.
    this.wingProp = this.addProp({ id: 'dans', kind: 'dan_buoys', pos: v3(DANS[0]!.e, DANS[0]!.n, wl), yaw: 0, float: 0, data: { at: DANS, since: -1 }, solids: DANS.map((d) => ({ solid: this.cyl(d.e, d.n, 0.2, wl - 0.4, wl + 1.5, 'dan'), dh0: -0.4, dh1: 1.5 })) });

    // Where the gull begins: the wheelhouse, or on her periscope where the last go had got to.
    if (this.from === 'bay') {
      this.spawnGull(v3(house.e, house.n, house.h + RADIUS + 0.03), south);
      this.gateView = { toward: { e: this.sub.e, n: this.sub.n }, dist: 6, up: 2.4, pitchDeg: -3, side: -1.4 };
      // Three gannets' worth of gulls over her: she stirs up the sprats.
      for (let i = 0; i < 3; i++) this.flock.addCircler(v3(this.sub.e, this.sub.n, wl + 13 + i * 4), 13 + i * 5, i % 2 === 0);
    } else {
      const top = this.scopeTop();
      this.spawnGull(v3(top.e, top.n, top.h + RADIUS + 0.02), this.sub.yaw);
      this.gateView = { toward: this.from === 'inside' ? { e: LIGHTER9.e, n: LIGHTER9.n } : { e: M9_TRACK.at(S_LIE - 200).e, n: M9_TRACK.at(S_LIE - 200).n }, dist: 6, up: 2.2, pitchDeg: -4, side: -1.2 };
    }

    const past = { bay: 0, inside: 1, after: 2 }[this.from];
    const st = (n: number, first = false) => (n < past ? 'done' : n === past && first ? 'active' : 'hidden') as 'done' | 'active' | 'hidden';
    this.addObjective('find', O('find'), () => this.bearingMark(), false, st(0, true));
    this.addObjective('board', O('board'), () => this.scopeTop(), false, st(0));
    this.addObjective('in', O('in'), () => this.leadMark(), false, st(0));
    this.addObjective('mug', O('mug'), () => this.mug.pos, false, st(1, true));
    this.addObjective('dinghy', O('dinghy'), () => (this.mug.state === ItemState.Loose ? this.mug.pos : this.dinghyDrop.pos), false, st(1));
    this.addObjective('painter', O('painter'), () => this.dinghyDrop.pos, false, st(1));
    this.addObjective('shot', O('shot'), () => this.shotMark(), false, st(1));
    this.addObjective('out', O('out'), () => (this.asked ? this.leadMark() : v3(LIGHTER9.e, LIGHTER9.n, this.world.waterLevel + 42)), false, st(2, true));
    this.addObjective('bye', O('bye'), () => this.scopeTop(), false, 'hidden');
    this.addObjective('ghost', O('ghost'), undefined, true);
    if (this.from === 'after') this.sinkLighter();
    else this.setFlood(this.from === 'bay' ? FLOOD_S : FLOOD_INSIDE_S);
    if (this.from === 'after') this.setEbb(0);
    this.asked = this.from === 'after';
  }

  private clockAt(t: number): string {
    // The file's own clock: 21.25 and as long as it has been played, on from where a resumed file begins.
    const base = this.from === 'bay' ? 21 * 60 + 25 : this.from === 'inside' ? 21 * 60 + 31 : 21 * 60 + 36;
    const m = base + Math.round(t / 60);
    return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}`;
  }
  private setFlood(at: number): void {
    this.deadline = { label: 'The flood', clock: this.clockAt(at), at };
  }
  private setEbb(from: number): void {
    this.deadline = { label: 'The ebb', clock: this.clockAt(from + EBB_S), at: from + EBB_S };
  }

  private buildLighter(): void {
    const wl = this.world.waterLevel;
    const L = LIGHTER9;
    const fr = new Frame(L.e, L.n, L.yaw);
    const add = (a0: number, a1: number, c: number, d0: number, d1: number) => {
      const solid = fr.box(a0, a1, -c, c, wl + d0, wl + d1, 'lighter');
      this.world.addSolid(solid);
      this.lighterSolids.push(solid);
      return { solid, dh0: d0, dh1: d1 };
    };
    const deck = L.freeboard;
    const solids = [
      add(-L.half, L.half, L.beam, -1.1, deck),
      add(-8, 12, L.beam - 0.7, deck, L.stack),
      add(-13, -10.2, 1.5, deck, L.house),
    ];
    const crate = fr.at(-14.2, 0.6);
    // (Low enough to walk over: it stands between where a gull lands for the mug and the dinghy, and one stood behind it till the tide was done.)
    const cr = fr.box(-14.6, -13.8, 0.2, 1.0, wl + deck, wl + deck + CRATE_H, 'crate');
    this.world.addSolid(cr);
    this.lighterSolids.push(cr);
    solids.push({ solid: cr, dh0: deck, dh1: deck + CRATE_H });
    this.lighterProp = this.addProp({ id: 'records', kind: 'records_lighter', pos: v3(L.e, L.n, wl), yaw: L.yaw, float: 0, data: { gone: false, since: -1 }, solids });
    const hs = fr.at(-11.6, 0);
    this.addPerch('records:house', v3(hs.e, hs.n, wl + L.house), P('house').name, P('house').hint, v3(crate.e, crate.n, wl + deck + CRATE_H + 0.05));
    this.mug = this.addItem('mug', v3(crate.e, crate.n, wl + deck + CRATE_H), L.yaw, 'Pte Kulik’s');
    const k = fr.at(-14.1, -1.3);
    this.kulik = { id: 'kulik', style: 'soldier', pos: v3(k.e, k.n, wl + deck), yaw: L.yaw + PI, anim: 'look_around', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.kulik);
    // The dinghy, on a painter from her stern.
    const d = fr.at(-L.half - DINGHY.half - 1.3, 0.6);
    const df = new Frame(d.e, d.n, L.yaw);
    const D = DINGHY;
    const hull: Solid[] = [
      df.box(-D.half, D.half, -D.beam, D.beam, wl - 0.25, wl + 0.18, 'dinghy'),
      df.box(-D.half, -D.half + 0.75, -D.beam, D.beam, wl + 0.18, wl + D.thwart, 'dinghy'),
      df.box(0.1, 0.55, -D.beam, D.beam, wl + 0.18, wl + D.thwart, 'dinghy'),
    ];
    for (const s of hull) if (s.kind === 'box') s.sight = false;
    const platform = this.world.addPlatform('dinghy', hull);
    const prop = this.addProp({ id: 'dinghy', kind: 'dinghy', pos: v3(d.e, d.n, wl), yaw: L.yaw, data: { moving: true, adrift: false } });
    this.dinghy = { platform, prop, e: d.e, n: d.n, yaw: L.yaw };
    const th = df.at(0.33, 0);
    this.dinghyDrop = this.addDrop('dinghy', v3(th.e, th.n, wl + D.thwart), 'the dinghy', ['mug'], 'nest', 1.5);
  }

  private sinkLighter(): void {
    for (const s of this.lighterSolids) this.world.removeSolid(s);
    this.lighterProp.solids = [];
    this.lighterProp.data!['gone'] = true;
    this.perches.splice(0, this.perches.length, ...this.perches.filter((p) => p.id !== 'records:house'));
    if (this.from === 'after' && this.times.burst < 0) {
      this.lighterProp.visible = false;
      this.mug.state = ItemState.Consumed;
      this.kulik.pos = v3(-230, 150, this.world.waterLevel - 40);
      this.dinghy.prop.visible = false;
      this.moveDinghy(-230 - this.dinghy.e, 200 - this.dinghy.n, 1 / 60);
      this.burst.data!['since'] = 30;
    }
  }

  private buildScope(): void {
    const wl = this.world.waterLevel;
    const s = this.sub;
    const fr = new Frame(s.e, s.n, s.yaw);
    const post = fr.box(-SUB.half, SUB.half, -SUB.half, SUB.half, wl - 3.2, wl + SUB.scope, 'post');
    if (post.kind === 'box') post.sight = false;
    this.scope = this.world.addPlatform('scope', [post]);
    this.scopeProp = this.addProp({ id: 'scope', kind: 'periscope', pos: v3(s.e, s.n, wl), yaw: s.yaw, data: { moving: true, v: 0, down: 0, ridden: false } });
    this.addPerch('scope', this.scopeTop(), P('scope').name, P('scope').hint);
    this.scopeWas = { e: s.e, n: s.n, yaw: s.yaw, h: 0 };
  }

  /** The top of her periscope: where a gull stands. */
  scopeTop(): V3 {
    return v3(this.sub.e, this.sub.n, this.world.waterLevel + SUB.scope - this.sub.down);
  }

  private buildBoats(): void {
    this.boats.push(this.guardBoat('guard1', new Track([[330, -300], [200, -250], [70, -200]]), 2.2));
    this.boats.push(this.guardBoat('guard2', new Track([[-170, 60], [-130, -110], [-40, -250], [90, -350], [240, -470], [360, -540], [455, -600]]), 0));
  }

  private guardBoat(id: string, track: Track, speed: number): GuardBoat {
    const wl = this.world.waterLevel;
    const at = track.at(0);
    const yaw = track.heading(0);
    const fr = new Frame(at.e, at.n, yaw);
    const solids = [fr.box(-5.6, 5.6, -1.7, 1.7, wl - 0.7, wl + 1.05, 'guardboat'), fr.box(-2.4, 0.7, -1.15, 1.15, wl + 1.05, wl + 2.7, 'guardboat')];
    const platform = this.world.addPlatform(id, solids);
    const prop = this.addProp({ id, kind: 'guard_launch', pos: v3(at.e, at.n, wl), yaw, data: { moving: true, v: speed } });
    return { track, s: 0, dir: 1, speed, yaw, platform, prop };
  }

  private boatLamp(k: number): V3 {
    const b = this.boats[k]!;
    const at = b.track.at(b.s);
    return v3(at.e + Math.sin(b.yaw) * 0.22, at.n + Math.cos(b.yaw) * 0.22, this.world.waterLevel + 3.05);
  }

  /** The helicopter, if it is standing off the castle. */
  private heli(): Helicopters | undefined {
    return this.world.movers.driver<Helicopters>('helicopters');
  }

  private buildEyes(): void {
    const wl = this.world.waterLevel;
    const bridge = cruiserAt(-7, -32);
    const cr = v3(bridge.e, bridge.n, wl + TIER2_Y + 4.2);
    const castle = v3(M9.castleLamp.e, M9.castleLamp.n, M9.castleLamp.h);
    const heliPos = (): V3 => {
      const p = this.heli()?.mover.pose;
      return p ? v3(p.e, p.n, p.h - 2) : v3(450, -530, 40);
    };
    this.eye('cruiser', () => cr, () => CRUISER.heading - 78 * DEG, { sweep: 58, period: 54, reach: 480 }, () => true);
    this.eye('castle', () => castle, () => 82 * DEG, { sweep: 62, period: 40, reach: 230 }, () => true);
    this.eye('boat', () => this.boatLamp(0), () => 190 * DEG, { sweep: 55, period: 46, reach: 270 }, () => true);
    this.eye('hunter', () => this.boatLamp(1), () => this.boats[1]!.yaw, { sweep: 34, period: 40, reach: 190 }, () => this.times.burst >= 0 && this.boats[1]!.speed > 0);
    this.eye('heli', heliPos, () => 120 * DEG, { sweep: 75, period: 36, reach: 210 }, () => this.heli()?.flight?.phase === 'hover');
  }

  private eye(id: Eye['id'], pos: () => V3, heading: () => number, o: { sweep: number; period: number; reach: number }, lit: () => boolean): void {
    const W = this.world;
    const lamp = new Searchlight({ lineOfSight: (a, b) => W.lineOfSight(a, b), groundAt: (e, n) => W.footAt(e, n), castleSide: () => false, waterLevel: W.waterLevel });
    lamp.widthDeg = 5;
    // It reads the water: from under its own feet to its reach. No pass at the sky: they are looking for a boat.
    lamp.low = lamp.skyLow = -60;
    lamp.high = lamp.skyHigh = 2;
    lamp.sweep = o.sweep;
    lamp.period = o.period;
    lamp.reach = o.reach;
    lamp.pos = pos();
    lamp.heading = heading();
    lamp.yaw = heading() - o.sweep * DEG;
    // Each lamp's own place in its sweep, by the seed.
    const skip = this.rng.range(0, o.period);
    for (let t = 0; t < skip; t += 0.1) lamp.update(0.1, true, []);
    const prop = this.addProp({ id: `eye:${id}`, kind: 'water_light', pos: lamp.pos, yaw: lamp.yaw, data: { moving: true, on: false, reach: o.reach, held: false, half: (lamp.widthDeg / 2) * DEG, eye: id } });
    this.eyes.push({ id, lamp, pos, heading, lit, prop, yawWas: lamp.yaw, dir: 1, named: 0, read: { yaw: NaN, e: 0, n: 0, held: false, order: '', busy: '', eta: Infinity } });
  }

  // ------------------------------------------------------------------ the start

  protected override onStart(): void {
    this.music('m9');
    this.searchFrom = 0;
    if (this.from === 'bay') {
      this.sayLine('m9.start');
      this.sayLine('m9.start', 1);
      this.toast(T('flood'), 'info');
    } else if (this.from === 'inside') this.sayLine('m9.lying', 1);
    else {
      this.times.burst = 0;
      this.sayLine('m9.burst', 2);
    }
  }

  // ------------------------------------------------------------------ marks

  /** Mother's bearing on her in the bay: each better than the last. */
  bearingMark(): V3 {
    // (firstweek) Near enough to be told "that white line", the marker is on it: it pointed 100 m the other way, and the line was off the screen.
    if (this.nearHer()) return this.scopeTop();
    const b = BEARINGS[this.bearing]!;
    return v3(this.sub.e + Math.sin(this.bearingYaw) * b.off, this.sub.n + Math.cos(this.bearingYaw) * b.off, this.world.waterLevel + 8);
  }

  /** Where along the deep water she is, in from the bay (m). */
  get along(): number {
    return M9_TRACK.locate(this.sub.e, this.sub.n).s;
  }

  /** The mark a pilot leads her by: the deep water a little ahead of her; or her periscope, when that is the place to be. */
  leadMark(): V3 {
    const k = this.subKey();
    if (this.hailing || k === 'stand' || k === 'stay' || k === 'light' || k === 'late' || k === 'lost' || k === 'far') return this.scopeTop();
    const g = this.gull.pos;
    if (k === 'on' && Math.hypot(g.e - this.sub.e, g.n - this.sub.n) > CALL_M * 0.8) return this.scopeTop();
    return this.leadPlace();
  }

  /** Ahead of her along the deep water; never so far from her that she could not see the gull there: she may be a long way off the chart's line. */
  leadPlace(): V3 {
    const at = this.trackAhead(LEAD_M);
    const d = Math.hypot(at.e - this.sub.e, at.n - this.sub.n);
    const f = Math.min(1, (LEAD_M * 1.3) / Math.max(1, d));
    return v3(this.sub.e + (at.e - this.sub.e) * f, this.sub.n + (at.n - this.sub.n) * f, this.world.waterLevel + 8);
  }

  /** On the line from her to the lighter: where the gull flies to give the mark. */
  shotMark(): V3 {
    // (encore) Told to fly clear of her, the marker is where clear is: it stood on her while the prompt said to go.
    if (this.times.struck >= 0 && this.tooNear()) return this.watchPlace();
    // Away it goes: a place to watch it from, clear of it.
    if (this.times.struck >= 0) return v3(LIGHTER9.e, LIGHTER9.n, this.world.waterLevel + 6); // and now, look at it
    if (this.times.fired >= 0) return this.watchPlace();
    const k = 0.62;
    return v3(this.sub.e + (LIGHTER9.e - this.sub.e) * k, this.sub.n + (LIGHTER9.n - this.sub.n) * k, this.world.waterLevel + 5);
  }
  /** Clear of the lighter, on her side of it. */
  private watchPlace(): V3 {
    const d = Math.hypot(this.sub.e - LIGHTER9.e, this.sub.n - LIGHTER9.n);
    return v3(LIGHTER9.e + ((this.sub.e - LIGHTER9.e) / d) * 85, LIGHTER9.n + ((this.sub.n - LIGHTER9.n) / d) * 85, this.world.waterLevel + 10);
  }
  private tooNear(): boolean {
    return Math.hypot(this.gull.pos.e - LIGHTER9.e, this.gull.pos.n - LIGHTER9.n) < SHOT.clear + 12;
  }

  /** (encore, F-14) The lighter is well inside the player's picture now, near enough to be something, with nothing between. */
  watching(): boolean {
    const g = this.gull;
    const at = v3(LIGHTER9.e, LIGHTER9.n, this.world.waterLevel + LIGHTER9.stack + 1);
    const d = Math.hypot(at.e - g.pos.e, at.n - g.pos.n);
    if (d < SHOT.clear || d > WATCH.far || !hasEyes(g, this.world) || !inPicture(g, at)) return false;
    const eye = g.eye();
    const half = g.scouting ? WATCH.scout : WATCH.half;
    const up = Math.atan2(at.h - eye.h, d) - g.pitch;
    return Math.abs(wrap(Math.atan2(at.e - eye.e, at.n - eye.n) - g.yaw)) < half && Math.abs(up) < half && this.world.lineOfSight(eye, at);
  }

  // ------------------------------------------------------------------ her and the lights

  /** The gull is standing on her periscope. */
  ridden(): boolean {
    const g = this.gull;
    return g.mode === Mode.Ground && Math.hypot(g.pos.e - this.sub.e, g.pos.n - this.sub.n) < 0.75 && Math.abs(g.pos.h - RADIUS - this.scopeTop().h) < 0.45;
  }

  /** Something to be seen: her periscope up and under way, with nothing sitting on it. */
  showing(): boolean {
    return this.sub.feather && !this.ridden();
  }

  /** She is being led: in the acts in which a light matters to her. */
  get led(): boolean {
    return this.sub.order === 'follow';
  }

  /**
   * Seconds until this light's sweep is over her (0: on her now; Infinity: not lit, looking elsewhere, or not within
   * ETA_S). (firstweek) It reads where she will be, not where she is: read from where she was, a lamp she was running into the reach
   * of was named with three seconds to go, or none.
   */
  eta(y: Eye): number {
    if (!y.lamp.on || y.lamp.busyWith === 'wing' || y.lamp.busyWith === 'jets') return Infinity;
    // Read several times a step (the lamps, her way, the prompt, the plate, the marker): worked once.
    const s = this.sub;
    const r = y.read;
    if (r.yaw === y.lamp.yaw && r.e === s.e && r.n === s.n && r.held === s.held && r.order === s.order && r.busy === y.lamp.busyWith) return r.eta;
    Object.assign(r, { yaw: y.lamp.yaw, e: s.e, n: s.n, held: s.held, order: s.order, busy: y.lamp.busyWith });
    return (r.eta = this.workEta(y));
  }

  private workEta(y: Eye): number {
    const s = this.sub;
    const p = this.scopeTop();
    const at = y.lamp.pos;
    const half = (y.lamp.widthDeg / 2) * DEG;
    const sweep = y.lamp.sweep * DEG;
    if (Math.hypot(p.e - at.e, p.n - at.n) < y.lamp.reachNow + 12 && Math.abs(wrap(Math.atan2(p.e - at.e, p.n - at.n) - y.lamp.yaw)) < half * 1.2) return 0;
    const now = Math.max(-sweep, Math.min(sweep, wrap(y.lamp.yaw - y.lamp.heading)));
    const rate = (4 * sweep) / y.lamp.period;
    const v = s.held || s.order !== 'follow' ? 0 : s.v;
    const [ve, vn] = [Math.sin(s.yaw) * v, Math.cos(s.yaw) * v];
    for (let t = ETA_STEP; t <= ETA_S; t += ETA_STEP) {
      let off = now + y.dir * rate * t;
      if (off > sweep) off = 2 * sweep - off;
      else if (off < -sweep) off = -2 * sweep - off;
      const e = p.e + ve * t;
      const n = p.n + vn * t;
      if (Math.hypot(e - at.e, n - at.n) > y.lamp.reachNow) continue;
      if (Math.abs(wrap(Math.atan2(e - at.e, n - at.n) - y.lamp.heading - off)) < half + rate * ETA_STEP * 0.5 && this.world.lineOfSight(at, v3(e, n, p.h))) return t;
    }
    return Infinity;
  }

  /** The next light over her, if one is coming. */
  nextLight(): number {
    let t = Infinity;
    for (const y of this.eyes) t = Math.min(t, this.eta(y));
    return t;
  }

  /** What the screen says about her while she is being led. */
  subKey(): SubKey | undefined {
    if (!this.led || this.completed) return undefined;
    const s = this.sub;
    const g = this.gull;
    if (s.deepFor > 0 || s.deep) return 'deep';
    const t = this.nextLight();
    if (this.ridden()) {
      if (t < WARN_S) return 'stay';
      return this.stoodSince >= 0 && this.elapsed - this.stoodSince < 3 && this.tally.saved === 0 ? 'found' : 'go';
    }
    const d = Math.hypot(g.pos.e - s.e, g.pos.n - s.n);
    // (firstweek) Told to stop, she has been told: the screen never asks for a second call, which would start her again.
    if (s.held) return t === Infinity && !this.hold.passed && this.elapsed - this.hold.since > 3 ? 'on' : 'waitLight';
    if (this.caughtBy) return d > CALL_M ? 'far' : 'light';
    if (s.feather || s.v > 0.4) {
      if (t < WARN_S && d > CALL_M) return 'far';
      if (g.mode === Mode.Snap && d < 16) return 'stand'; // coming down on her now
      if (t < LATE_S) return 'late';
      if (t < WARN_S) return d < 95 && t > d / 14 ? 'stand' : 'late';
    }
    if (this.elapsed < this.shoalTill) return 'shoal';
    if (s.lost) return 'lost';
    return 'lead';
  }

  protected override movePlatforms(dt: number): void {
    if (this.running) this.stepSub(dt);
    const wl = this.world.waterLevel;
    const s = this.sub;
    const w = this.scopeWas;
    const dyaw = wrap(s.yaw - w.yaw);
    if (dyaw) this.world.turnPlatform(this.scope, { e: w.e, n: w.n }, dyaw);
    if (s.e !== w.e || s.n !== w.n || -s.down !== w.h) this.world.movePlatform(this.scope, v3(s.e - w.e, s.n - w.n, -s.down - w.h), dt);
    this.scopeWas = { e: s.e, n: s.n, yaw: s.yaw, h: -s.down };
    this.scopeProp.pos = v3(s.e, s.n, wl - s.down);
    this.scopeProp.yaw = s.yaw;
    const sd = this.scopeProp.data!;
    sd['v'] = s.v;
    sd['down'] = s.down;
    if (this.running) {
      for (const b of this.boats) this.stepBoat(b, dt);
      this.driftDinghy(dt);
    }
  }

  /** How long the gull has stood on her with no light near (s): after IDLE_S she stops, and waits to be led. */
  private waited = 0;
  /** The way the deep water runs from where she is, in or out (rad); for the place a little on, so that she comes back to it. */
  private wayAhead(): number {
    const at = this.trackAhead(80);
    return Math.atan2(at.e - this.sub.e, at.n - this.sub.n);
  }
  private trackAhead(m: number): { e: number; n: number } {
    const out = this.stage === 'after';
    const s = out ? Math.max(this.along - m, S_DIVE - LEAD_M) : Math.min(this.along + m, S_LIE + 20);
    return M9_TRACK.at(Math.max(0, Math.min(S_LIE, s)));
  }

  private stepSub(dt: number): void {
    this.waited = this.led && this.ridden() && this.nextLight() > WARN_S ? this.waited + dt : 0;
    const g = this.gull;
    // On the wing or afloat: she can see a gull on the water as well as one over it.
    const flying = g.mode === Mode.Air || g.mode === Mode.Snap || g.mode === Mode.Water;
    const W = this.world;
    this.sub.step(dt, { pilot: flying ? { e: g.pos.e, n: g.pos.n } : undefined, ridden: this.ridden(), idle: this.waited > IDLE_S, way: this.wayAhead(), depth: (e, n) => W.waterLevel - W.footAt(e, n) });
  }

  private stepBoat(b: GuardBoat, dt: number): void {
    if (b.speed <= 0) return;
    const at = b.track.at(b.s);
    let s1 = b.s + b.dir * b.speed * dt;
    if (b === this.boats[1]) {
      // Down the river after her, never nearer than it takes to look foolish.
      const me = b.track.at(s1);
      if (Math.hypot(me.e - this.sub.e, me.n - this.sub.n) < 75 || s1 >= b.track.length) s1 = b.s;
    } else if (s1 > b.track.length || s1 < 0) {
      b.dir = -b.dir;
      s1 = b.s;
    }
    const to = b.track.at(s1);
    const want = b.track.heading(s1) + (b.dir < 0 ? PI : 0);
    const turn = Math.max(-0.35 * dt, Math.min(0.35 * dt, wrap(want - b.yaw)));
    this.world.turnPlatform(b.platform, at, turn);
    if (s1 !== b.s) this.world.movePlatform(b.platform, v3(to.e - at.e, to.n - at.n, 0), dt);
    b.prop.data!['v'] = s1 === b.s ? 0 : b.speed;
    b.yaw = wrap(b.yaw + turn);
    b.s = s1;
    b.prop.pos = v3(to.e, to.n, this.world.waterLevel);
    b.prop.yaw = b.yaw;
  }

  /** The searchlights: each sweeps the water, and stops on a periscope that is going somewhere. */
  private tickEyes(dt: number): void {
    const p = this.scopeTop();
    Object.assign(this.lit.pos, p);
    // (firstweek) Under the jets every man on a lamp looks up, and the coach is silent for their warning: no light finds her then.
    const jets = !!this.jets.cue();
    let on: Eye | undefined;
    for (const y of this.eyes) {
      y.lamp.pos = y.pos();
      y.lamp.heading = y.heading();
      if (jets) y.lamp.hold(() => v3(y.lamp.pos.e + Math.sin(y.lamp.heading) * 150, y.lamp.pos.n + Math.cos(y.lamp.heading) * 150, y.lamp.pos.h + 90), 0.5, 'jets');
      const near = this.eta(y);
      y.named = near === Infinity || jets ? 0 : near < WARN_S ? y.named + dt : y.named;
      y.lamp.update(dt, y.lit(), this.led && this.showing() ? [this.lit] : []);
      const turned = wrap(y.lamp.yaw - y.yawWas);
      if (Math.abs(turned) > 1e-5) y.dir = Math.sign(turned);
      y.yawWas = y.lamp.yaw;
      const d = y.prop.data!;
      y.prop.pos = y.lamp.pos;
      y.prop.yaw = y.lamp.yaw;
      d['on'] = y.lamp.on && !jets;
      d['held'] = y.lamp.busyWith === 'scope';
      d['at'] = y.lamp.busyWith === 'scope' ? Math.hypot(p.e - y.lamp.pos.e, p.n - y.lamp.pos.n) : 0;
      // On her: in the beam as it passes, or followed by it once it has stopped on her.
      if (this.led && y.lamp.on && !jets && (y.lamp.lights(p) || (y.lamp.busyWith === 'scope' && this.eta(y) === 0))) {
        // (firstweek) One that has not been named is only passing: "The light has her" once stood on the screen for a fifth of
        // a second, three times in half a minute, over lights that could do her no harm.
        if (this.showing()) {
          if (y.named > NAMED_S || this.sub.held) on = y;
          else this.passingAt = this.elapsed;
        }
        else if (this.ridden() && this.elapsed - this.litSince > 6) {
          this.litSince = this.elapsed;
          this.tally.saved++;
          if (this.tally.saved === 1) {
            this.sayLineOnce('m9.saved', 'm9.saved');
            this.sayLineOnce('m9.saved1', 'm9.saved', 1);
          }
          else this.lightOver();
          this.toast(T('saved'), 'good');
        }
      }
    }
    if (on) {
      if (!this.caughtBy) this.sfx('huh', on.lamp.pos, -4);
      this.caughtBy = on;
      if (!this.sub.held) this.bare += dt; // told to stop, she is losing her way: that is the answer, and it counts
      if (this.bare > GRACE_S) this.incident();
    } else {
      this.caughtBy = undefined;
      this.bare = 0;
    }
  }

  /** (firstweek) Finds on this leg of the way: FINDS of them, and she goes home. */
  private finds = 0;

  private incident(): void {
    const n = this.tally.incidents++;
    this.finds++;
    this.stats.spotted++;
    this.bare = 0;
    this.caughtBy = undefined;
    this.sub.dive(DEEP_S);
    this.sfx('alert', this.scopeTop(), -2);
    this.toast(`${T('caught')}: ${this.finds} of ${FINDS}`, 'bad');
    if (this.finds < FINDS && n < 3) this.sayLine('m9.caught', n);
    this.raiseAlert('spotted', HEAT.spotted);
    if (this.finds >= FINDS) this.lose('lights');
  }

  protected override onAlertTop(): void {
    super.onAlertTop();
    this.lose('lights');
  }

  private lose(how: 'lights' | 'flood' | 'ebb'): void {
    if (this.completed) return;
    this.lostTo = how;
    this.sub.order = 'lie';
    this.sub.lower = how !== 'ebb';
    const n = { lights: 0, flood: 2, ebb: 3 }[how];
    this.sayLineNow('m9.compromised', 'm9.compromised', n);
    if (how === 'lights') this.sayLine('m9.compromised', 1);
    this.compromise(how === 'lights' ? 11 : 7);
  }

  // ------------------------------------------------------------------ the call

  override longCall(): void {
    super.longCall();
    if (!this.running || this.completed) return;
    this.tally.calls++;
    const g = this.gull;
    const s = this.sub;
    if (Math.hypot(g.pos.e - s.e, g.pos.n - s.n) > CALL_M) return;
    if (this.objectiveState('find') === 'active') {
      this.hear();
      return;
    }
    if (this.objectiveState('shot') === 'active') {
      this.mark();
      return;
    }
    if (this.led && s.deepFor <= 0) {
      if (!s.held) {
        s.held = true;
        this.hold = { since: this.elapsed, t: this.nextLight(), passed: false };
        this.tally.stops++;
        this.sayLineOnce('m9.stopped', 'm9.stopped');
      } else if (this.caughtBy || this.nextLight() < WARN_S) this.sayLineOnce('m9.twice', 'm9.twice'); // stopped is stopped
      else this.comeOn();
    }
  }

  /** (firstweek) Another light got past: each has a word of its own, so that the sixth is not the first again. */
  private lights = 0;
  private lightOver(): void {
    const lines = M9_STORY.radio.find((r) => r.id === 'm9.lights')!.lines.length;
    if (this.lights < lines && this.radioQuiet()) this.sayLine('m9.lights', this.lights++);
  }

  /** Told to stop, and the light gone: after her pilot again, unasked. */
  private comeOn(): void {
    this.sub.held = false;
    if (this.hold.passed) {
      this.tally.passed++;
      this.lightOver();
    }
    this.toast(T('on'), 'info');
  }

  /**
   * (firstweek) Stopped by a call she waits for the light to go over, and comes on by herself ("she stops until it has
   * gone": Mother's words). She once waited for a second call for as long as it took, and a second call given a moment too soon
   * put her under way in the beam.
   */
  private tickHold(): void {
    const h = this.hold;
    const t = this.nextLight();
    if (this.caughtBy || (h.t < 2.5 && t > h.t + 2)) h.passed = true;
    h.t = t;
    if (!this.caughtBy && t > CLEAR_S && (h.passed || (t > WARN_S && this.elapsed - h.since > HOLD_S))) this.comeOn();
  }

  /** She has heard a gull: down, up, and she stops for it. */
  private hear(): void {
    this.times.heard = this.elapsed;
    this.completeObjective('find');
    this.setObjective('board', 'active');
    this.toast(T('heard'), 'good');
    this.sub.order = 'wait';
    this.sub.lower = true;
    this.after(1.4, () => (this.sub.lower = false));
    this.sayLine('m9.heard');
    this.sayLine('m9.heard', 1, undefined, () => this.times.found >= 0);
  }

  // ------------------------------------------------------------------ the watchman

  /** Beside the dinghy or in it, on its feet or afloat. */
  private atDinghy(): boolean {
    const g = this.gull;
    return !g.isAirborne() && Math.hypot(g.pos.e - this.dinghy.e, g.pos.n - this.dinghy.n) < 4 && g.pos.h < this.world.waterLevel + 2;
  }

  protected override onItemGrabbed(it: Item): void {
    if (it !== this.mug || this.objectiveState('mug') !== 'active') return;
    this.completeObjective('mug');
    this.setObjective('dinghy', 'active');
    this.sayLine('m9.mug');
    this.sayLine('m9.mug', 1, undefined, () => this.kulikAt >= 0);
    this.kulik.anim = 'point';
  }

  protected override onItemDelivered(it: Item, d: DropPoint): void {
    if (it !== this.mug || d !== this.dinghyDrop) return;
    this.completeObjective('dinghy');
    this.setObjective('painter', 'active');
    this.kulikAt = this.elapsed;
    this.sayLine('m9.boards');
  }

  /** His tea is not lunch. */
  override eat(): void {
    if (this.running && this.beak === this.mug) return;
    super.eat();
  }

  /**
   * (firstweek) On its feet by the dinghy, or over it at the lighter's stern: he can see his mug go in from there. Before, a gull
   * told to "walk to the dinghy" walked off the lighter, and lay beside it with the mug.
   */
  override dropInRange(it: Item, slack = 1): DropPoint | undefined {
    const d = super.dropInRange(it, slack);
    if (d || it !== this.mug || slack > 1 || this.objectiveState('dinghy') !== 'active' || this.gull.isAirborne()) return d;
    const at = this.dinghyDrop.pos;
    const g = this.gull.pos;
    return Math.hypot(g.e - at.e, g.n - at.n) < STERN_M && Math.abs(g.h - at.h) < 2.5 ? this.dinghyDrop : undefined;
  }

  /** His mug and his dinghy are each a step from the other: the marker stays up. */
  override markerNear(): number | undefined {
    return this.stage === 'inside' ? 1.2 : undefined;
  }

  /** Nothing here is for dropping on. */
  override dropMatters(): boolean {
    return false;
  }

  /** (firstweek) A gull on a post stays on it until it flaps: {forward} still held from the landing walked it into the sea. */
  override step(dt: number, c: GullControls, poop = false): void {
    super.step(dt, c.forward || c.back ? (this.running && this.ridden() ? { ...c, forward: false, back: false } : c) : c, poop);
  }

  override interact(): void {
    if (this.running && !this.beak && this.objectiveState('painter') === 'active' && this.aboard() && this.atDinghy()) {
      this.castOff();
      return;
    }
    super.interact();
  }

  /** He is in the dinghy, sitting down. */
  aboard(): boolean {
    return this.kulikAt >= 0 && this.elapsed - this.kulikAt > KULIK_S;
  }

  private castOff(): void {
    this.times.adrift = this.elapsed;
    this.completeObjective('painter');
    this.setObjective('shot', 'active');
    this.sub.order = 'aim';
    this.dinghy.prop.data!['adrift'] = true;
    this.sfx('grab', this.dinghyDrop.pos, -2);
    this.toast(T('adrift'), 'good');
    this.sayLine('m9.adrift', 0);
    this.sayLine('m9.adrift', 1, undefined, () => this.times.fired >= 0);
    this.speak(this.kulik, barks('m9', 'kulik', 'afterwards')[0]!);
  }

  private speak(n: Npc, text: string, t = 3.6): void {
    n.speech = { text, t };
  }

  /** He gets down off her stern, sits, and is carried up the river on the flood with his tea. */
  private tickKulik(): void {
    const k = this.kulik;
    const wl = this.world.waterLevel;
    if (this.kulikAt < 0) {
      if (this.elapsed - this.noticeAt > 17 && this.stage === 'inside' && this.running) {
        this.noticeAt = this.elapsed;
        const loose = this.mug.state !== ItemState.Placed;
        const from = barks('m9', 'kulik', loose ? 'alarmed' : 'calm');
        this.speak(k, from[Math.floor(this.elapsed / 17) % from.length]!);
      }
      return;
    }
    const D = this.dinghy;
    const fr = new Frame(D.e, D.n, D.yaw);
    const seat = fr.at(-DINGHY.half + 0.45, 0);
    const t = this.elapsed - this.kulikAt;
    if (t < KULIK_S) {
      const L = new Frame(LIGHTER9.e, LIGHTER9.n, LIGHTER9.yaw);
      const a = L.at(-14.1, -1.3);
      const b = L.at(-LIGHTER9.half + 0.4, 0.2);
      const u = Math.min(1, t / (KULIK_S * 0.6));
      const w = Math.max(0, (t - KULIK_S * 0.6) / (KULIK_S * 0.4));
      k.moving = w === 0;
      k.anim = 'idle';
      k.yaw = LIGHTER9.yaw + PI;
      const e = a.e + (b.e - a.e) * u;
      const n = a.n + (b.n - a.n) * u;
      k.pos = v3(e + (seat.e - e) * w, n + (seat.n - n) * w, wl + LIGHTER9.freeboard + (0.18 - LIGHTER9.freeboard) * w);
      return;
    }
    if (!this.hasSaid('m9.painter') && this.objectiveState('painter') === 'active') this.sayLineOnce('m9.painter', 'm9.painter', 0, undefined, () => this.times.adrift >= 0);
    k.moving = false;
    k.anim = 'sit';
    k.mug = true;
    k.yaw = D.yaw;
    k.pos = v3(seat.e, seat.n, wl + 0.18);
  }

  private moveDinghy(de: number, dn: number, dt: number): void {
    const D = this.dinghy;
    this.world.movePlatform(D.platform, v3(de, dn, 0), dt);
    D.e += de;
    D.n += dn;
    D.prop.pos = v3(D.e, D.n, this.world.waterLevel);
  }

  private driftDinghy(dt: number): void {
    if (this.times.adrift < 0) return;
    const D = this.dinghy;
    const goal = D.n < -190 ? { e: -112, n: -170 } : { e: -150, n: 60 };
    const d = Math.hypot(goal.e - D.e, goal.n - D.n);
    if (d < 3) return;
    const v = Math.min(DINGHY.speed, (this.elapsed - this.times.adrift) * 0.8);
    const turn = 0.12 * dt;
    this.world.turnPlatform(D.platform, D, turn);
    D.yaw += turn;
    D.prop.yaw = D.yaw;
    this.moveDinghy(((goal.e - D.e) / d) * v * dt, ((goal.n - D.n) / d) * v * dt, dt);
  }

  /** The man in the dinghy is clear of the lighter. */
  clear(): boolean {
    return this.times.adrift >= 0 && Math.hypot(this.dinghy.e - LIGHTER9.e, this.dinghy.n - LIGHTER9.n) > DINGHY.clear;
  }

  // ------------------------------------------------------------------ the shot

  /** The gull is on the line between her and the lighter; and her bow is. */
  onLine(): { gull: boolean; bow: boolean } {
    const s = this.sub;
    const g = this.gull.pos;
    const b = Math.atan2(LIGHTER9.e - s.e, LIGHTER9.n - s.n);
    const d = Math.hypot(g.e - s.e, g.n - s.n);
    const far = Math.hypot(LIGHTER9.e - s.e, LIGHTER9.n - s.n);
    const gull = this.gull.isAirborne() && d > SHOT.near && d < far && g.h < this.world.waterLevel + SHOT.top && Math.abs(wrap(Math.atan2(g.e - s.e, g.n - s.n) - b)) < SHOT.gull;
    return { gull, bow: Math.abs(wrap(s.yaw - b)) < SHOT.bow };
  }

  /** A call with her lying off: the pilot says she is on. */
  private mark(): void {
    if (this.times.fired >= 0) return;
    const l = this.onLine();
    if (!l.gull || !l.bow) {
      this.tally.offLine++;
      this.sayLine('m9.offline');
      return;
    }
    if (!this.clear()) {
      this.sayLine('m9.notyet');
      return;
    }
    this.times.fired = this.elapsed;
    this.sub.order = 'lie';
    // Her bow round to the way out while there is something else to look at.
    this.sub.swing = M9_TRACK.at(S_LIE - 100);
    this.sayLineNow('m9.fire', 'm9.fire');
    this.toast(T('fired'), 'good');
    this.sfx('torpedo_away', this.scopeTop(), 0);
    this.torpedo.visible = true;
    Object.assign(this.torpedo.pos, { e: this.sub.e, n: this.sub.n });
    this.torpedo.yaw = Math.atan2(LIGHTER9.e - this.sub.e, LIGHTER9.n - this.sub.n);
    // No tide runs out while it runs.
    this.deadline = undefined;
  }

  private tickShot(dt: number): void {
    const t = this.times;
    if (t.burst >= 0) {
      if (!this.seen && this.from !== 'after' && this.elapsed - t.burst < WATCH.missed) {
        this.eyed = this.watching() ? this.eyed + dt : 0;
        this.seen = this.eyed >= WATCH.for;
      }
      if (this.stage === 'after' && !this.asked && this.elapsed - t.burst >= SHOT.look) this.askOut();
      return;
    }
    if (t.fired < 0) return;
    const far = Math.hypot(LIGHTER9.e - this.sub.e, LIGHTER9.n - this.sub.n) - LIGHTER9.beam;
    if (t.struck < 0) {
      const run = Math.min(far, (this.elapsed - t.fired) * SHOT.speed);
      this.torpedo.data!['len'] = run;
      if (run < far) return;
      t.struck = this.elapsed;
      this.sfx('clatter', this.lighterProp.pos, 0, 0.6);
      this.sayLineNow('m9.wait', 'm9.wait');
      return;
    }
    const since = this.elapsed - t.struck;
    this.eyed = this.watching() ? this.eyed + dt : 0;
    if (since < SHOT.pause) return;
    if (this.eyed < WATCH.for && since < WATCH.most) {
      if (since > WATCH.nudge) this.sayLineOnce('m9.look', 'm9.look', 0, undefined, () => t.burst >= 0);
      return;
    }
    t.burst = this.elapsed;
    this.seen = this.eyed >= WATCH.for;
    this.eyed = 0;
    this.goUp();
  }

  // ------------------------------------------------------------------ the print of it

  /** (encore, F-14) Whether the player saw her go: watched at the instant, or turned in time for the head of it. */
  seen = false;
  private eyed = 0;

  /**
   * The moment, as a photograph: the lighter a second and a half gone up, from the water off her stern, and in front of it, his back
   * to it all, Private Kulik in the dinghy with his mug. Nobody is aboard, and the picture says so.
   */
  override moment(): Moment {
    const wl = this.world.waterLevel;
    const L = LIGHTER9;
    const from = L.yaw + PI + 0.35;
    const b = v3(L.e + Math.sin(from) * PRINT9.dinghy, L.n + Math.cos(from) * PRINT9.dinghy, wl);
    const side = from + PI / 2;
    const at = v3(L.e, L.n, wl + 11);
    const boat = v3(b.e + Math.sin(side) * PRINT9.aside, b.n + Math.cos(side) * PRINT9.aside, wl);
    const yaw = from + 0.5;
    const seat = new Frame(boat.e, boat.n, yaw).at(-DINGHY.half + 0.55, 0);
    return {
      at,
      from,
      frame: 40,
      dist: 74,
      up: -8,
      stage: [
        { who: { prop: 'records' }, pos: v3(L.e, L.n, wl), yaw: L.yaw, data: { gone: true } },
        { who: { prop: 'burst' }, pos: { ...this.burst.pos }, yaw: 0, data: { since: PRINT9.at } },
        { who: { prop: 'dinghy' }, pos: boat, yaw, data: { adrift: true } },
        { who: { person: 'kulik' }, pos: v3(seat.e, seat.n, wl + 0.18), yaw, anim: 'sit', mug: true },
      ],
    };
  }
  override momentDue(): boolean {
    return this.from !== 'after' && this.times.burst >= 0 && !this.seen && this.elapsed - this.times.burst > WATCH.missed;
  }
  override momentKept(): boolean {
    return this.times.burst >= 0;
  }

  /** The Finance Section goes up. */
  private goUp(): void {
    this.burst.data!['since'] = 0;
    this.sfx('lighter_burst', this.lighterProp.pos, 0);
    this.sinkLighter();
    if (this.mug.state === ItemState.Placed || this.mug.state === ItemState.Loose) this.mug.state = ItemState.Consumed;
    const g = this.gull;
    const d = Math.hypot(g.pos.e - LIGHTER9.e, g.pos.n - LIGHTER9.n);
    if (d < SHOT.clear) this.knockGull(this.lighterProp.pos, v3((g.pos.e - LIGHTER9.e) / (d || 1), (g.pos.n - LIGHTER9.n) / (d || 1), 0.4), 7);
    this.flock.startle(this.lighterProp.pos, 200);
    this.completeObjective('shot');
    this.setObjective('out', 'active');
    this.stage = 'after';
    this.finds = 0;
    this.sayLineNow('m9.burst', 'm9.burst');
  }

  /** There has been time to look at it: she asks to be taken out, and the ebb begins to count. */
  private askOut(): void {
    this.asked = true;
    this.hailing = true;
    this.sub.held = false;
    this.setEbb(this.elapsed);
    this.music('m9out');
    this.sayLine('m9.burst', 1);
    this.sayLine('m9.burst', 2);
    this.toast(T('ebb'), 'warn');
  }

  // ------------------------------------------------------------------ the hunt

  /** The Air Regiment is sent for: the game's own passes and visits, on the mission's word. */
  private send(): void {
    const since = this.elapsed - this.times.burst;
    // The helicopter first: it was up already. It is off the castle as she comes to it. The jets when it has gone, over
    // the mouth: the two are never over the river together (helicoptersPlay.ts).
    if (!this.sentHeli && since > 4) {
      this.sentHeli = true;
      const h = this.heli();
      if (h) h.nextAt = h.clock;
    }
    if (!this.sentJets && since > 75 && !this.heli()?.flight) {
      this.sentJets = true;
      const j = this.world.movers.driver<Jets>('jets');
      if (j) {
        j.nextAt = j.clock;
        this.sayLine('m9.jets');
      }
    }
    if (this.heli()?.flight?.phase === 'hover') this.sayLineOnce('m9.heli', 'm9.heli');
    const b = this.boats[1]!;
    if (since > 12 && b.speed === 0) {
      b.speed = 4.6;
      this.sayLine('m9.boats', 0, undefined, () => this.along < S_CASTLES);
    }
    // At the castles, unasked.
    if (!this.wing && this.along < S_CASTLES + 95) {
      this.wing = true;
      this.wingProp.data!['since'] = 0;
      this.toast(T('wing'), 'good');
      this.sfx('flock', this.scopeTop(), 0);
      this.sayLine('m9.wing');
      this.sayLine('m9.wing', 1);
      this.eyes.forEach((y, i) => {
        const d = DANS[(i * 9 + 4) % DANS.length]!;
        y.lamp.hold(() => v3(d.e, d.n, this.world.waterLevel + 1.6), WING_S, 'wing');
      });
    }
  }

  // ------------------------------------------------------------------ each step

  protected override tick(dt: number): void {
    // The perch is wherever she has it now.
    const top = this.scopeTop();
    const p = this.perches.find((x) => x.id === 'scope');
    if (p) {
      p.pos.e = top.e;
      p.pos.n = top.n;
      p.pos.h = this.sub.down > 0.4 ? this.world.waterLevel - 30 : top.h;
    }
    this.scopeProp.data!['ridden'] = this.ridden();
    this.tickEyes(dt);
    this.tickKulik();
    this.tickShot(dt);
    const w = this.wingProp.data!;
    if ((w['since'] as number) >= 0) w['since'] = (w['since'] as number) + dt;
    const b = this.burst.data!;
    if ((b['since'] as number) >= 0) b['since'] = (b['since'] as number) + dt;
    if (this.completed) {
      this.tickBye();
      return;
    }
    if (this.ridden()) {
      if (this.stoodSince < 0) this.stoodSince = this.elapsed;
      this.sub.held = false; // her pilot aboard, she keeps her way
    } else this.stoodSince = -1;
    if (this.objectiveState('find') === 'active') this.tickSearch();
    if (this.objectiveState('board') === 'active' && this.ridden()) this.found();
    if (this.led) this.tickLed(dt);
    if (this.stage === 'after') this.tickOut();
    this.tickTide();
    this.tickBye();
  }

  private tickSearch(): void {
    const t = this.elapsed - this.searchFrom;
    const next = BEARINGS[this.bearing + 1];
    if (next && t > next.at) {
      this.bearing++;
      this.sayLine(this.bearing === 1 ? 'm9.bearing' : 'm9.bearing2', 0, undefined, () => this.times.heard >= 0);
    }
    if (this.nearHer()) this.sayLineOnce('m9.near', 'm9.near', 0, undefined, () => this.times.heard >= 0);
  }

  /** Near enough, on the wing or afloat, to see her for what she is. */
  private nearHer(): boolean {
    const g = this.gull.pos;
    return Math.hypot(g.e - this.sub.e, g.n - this.sub.n) < NEAR_M;
  }

  private found(): void {
    this.times.found = this.elapsed;
    this.completeObjective('board');
    this.setObjective('in', 'active');
    this.toast(T('found'), 'good');
    this.sub.order = 'follow';
    for (const i of [0, 1, 2]) this.sayLine('m9.found', i);
  }

  private tickLed(dt: number): void {
    const s = this.sub;
    if (s.held) this.tickHold();
    this.shoalFor = s.shoal ? this.shoalFor + dt : 0;
    // (firstweek) Said for as long as it takes to read: it came and went with every second of it.
    if (this.shoalFor > 2) this.shoalTill = this.elapsed + 5;
    if (this.shoalFor > 2 && this.elapsed - this.noticeAt > 6) {
      this.noticeAt = this.elapsed;
      this.tally.shoals++;
      this.toast(T('shoal'), 'warn');
      this.sayLineOnce('m9.shoal', 'm9.shoal');
    }
    if (s.lost && this.elapsed - this.noticeAt > 12) {
      this.noticeAt = this.elapsed;
      this.tally.losses++;
      this.toast(T('lost'), 'warn');
      this.sayLineOnce('m9.lostsight', 'm9.lostsight');
    }
    if (!this.lampSaid && this.showing() && this.nextLight() < WARN_S + 3) {
      this.lampSaid = true;
      this.sayLine('m9.cruiser');
    }
    if (this.stage !== 'bay') return;
    const along = this.along;
    if (along > S_CASTLES - 30) this.sayLineOnce('m9.castles', 'm9.castles');
    else if (along > 130 && this.radioQuiet()) this.sayLineOnce('m9.skipper', 'm9.skipper');
    const o = M9_TRACK.at(S_LIE);
    if (Math.hypot(s.e - o.e, s.n - o.n) < 45 || along > S_LIE - 20) {
      // She lies off: her engines stopped, only a post.
      this.times.lying = this.elapsed;
      this.stage = 'inside';
      this.finds = 0;
      s.order = 'lie';
      s.held = false;
      this.completeObjective('in');
      this.setObjective('mug', 'active');
      this.sayLine('m9.lying');
      this.sayLine('m9.lying', 1, undefined, () => this.objectiveState('mug') !== 'active');
    }
  }

  private tickOut(): void {
    this.send();
    // (firstweek) She waits for her pilot where she lies: under way with it 240 m off, she was lit and lost within ten seconds.
    if (this.hailing && Math.hypot(this.gull.pos.e - this.sub.e, this.gull.pos.n - this.sub.n) < HAIL_M) {
      this.hailing = false;
      this.sub.order = 'follow';
    }
    if (this.elapsed - this.times.burst > 45 && this.radioQuiet()) this.sayLineOnce('m9.widger', 'm9.widger');
    if (this.times.out < 0 && this.along < S_DIVE + 25) {
      this.times.out = this.times.place = this.elapsed;
      this.sub.order = 'lie';
      this.completeObjective('out');
      this.setObjective('bye', 'active');
      this.deadline = undefined;
      this.sayLine('m9.place');
      this.music('m9');
    }
  }

  private tickTide(): void {
    const left = this.deadlineLeft;
    if (left === undefined) return;
    if (this.stage === 'after' && left < 90) this.sayLineOnce('m9.two', 'm9.two');
    if (left <= 0) this.lose(this.stage === 'after' ? 'ebb' : 'flood');
  }

  /** The end: the gull on her, the receipt, and the post goes down under its feet. */
  private tickBye(): void {
    if (this.objectiveState('bye') === 'active' && (this.ridden() || this.elapsed - this.times.place > BYE_CAP_S)) {
      this.times.bye = this.elapsed;
      this.completeObjective('bye');
      if (this.tally.incidents === 0 && this.from === 'bay') this.completeObjective('ghost');
      this.sayLine('m9.bye');
      this.sayLine('m9.bye', 1);
      this.sayLine('m9.bye', 2);
      this.completeMission(17);
    }
    if (this.times.bye >= 0 && this.byeN === 0 && this.elapsed - this.times.bye > 10.5) {
      this.byeN = 1;
      this.sub.lower = true;
      this.toast(T('deep').split('.')[0]!, 'info');
    }
  }

  // ------------------------------------------------------------------ what the screen says

  override prompt(): string {
    if (!this.running) return '';
    if (this.objectiveState('find') === 'active') {
      if (this.nearHer()) return '{call}. That white line is a periscope: she will answer a gull.';
      const g = this.gull;
      if (!g.isAirborne()) return '{flap}, and fly south. Go up: from high up she is a white line on the water.';
      return 'Fly high, towards the marker. Look for a white line on the water.';
    }
    if (this.objectiveState('board') === 'active') return '{land} on her periscope, at the marker.';
    if (this.objectiveState('mug') === 'active') {
      if (this.findGrabbable() === this.mug) return '{interact}: his mug.';
      // (firstweek) On the lighter's deck and short of it, it is a walk: "{land}" said to a gull that has landed is a dead end.
      const g = this.gull;
      if (g.isAirborne()) return '{land} on the lighter, by the mug at the marker.';
      const near = Math.hypot(this.mug.pos.e - g.pos.e, this.mug.pos.n - g.pos.n) < LIGHTER9.half * 2 && g.mode === Mode.Ground && g.pos.h > this.world.waterLevel + LIGHTER9.freeboard;
      return near ? 'Turn to the marker, and hold {forward}: his mug.' : '{flap}. Then {land} on the lighter, by the mug at the marker.';
    }
    if (this.objectiveState('painter') === 'active') {
      if (!this.aboard()) return 'Wait. He is getting in after his tea.';
      return this.atDinghy() ? '{interact}: let go the painter.' : '{land} by the dinghy, at the marker.';
    }
    if (this.objectiveState('shot') === 'active') {
      if (this.times.fired >= 0) {
        if (this.tooNear()) return 'Fly clear of the lighter, back towards her, at the marker.';
        // (encore, F-14) She waits to be looked at, so the one thing to do is look.
        return this.times.struck < 0 ? 'Keep off. Then turn, and watch the lighter.' : this.watching() ? 'Keep your eye on the lighter.' : 'Turn, and look at the lighter, at the marker.';
      }
      if (!this.gull.isAirborne()) return '{flap}. Then fly from her to the lighter, low and straight.';
      // (firstweek) One line until he is clear, and one after: it changed with every wobble off the line, seven times in twenty seconds.
      if (!this.clear()) return 'Fly low, from her to the lighter. She turns after you. His dinghy is not clear yet.';
      const l = this.onLine();
      return l.gull && l.bow ? '{call}. She is on the line.' : 'Fly low, at the marker: the line from her to the lighter. She turns after you.';
    }
    if (this.objectiveState('bye') === 'active') return '{land} on her once more, at the marker.';
    if (this.stage === 'after' && !this.asked) return 'Look at the lighter.';
    if (this.hailing) return this.gull.isAirborne() ? 'Fly back to her, at the marker. She waits for her pilot.' : '{flap}, and fly back to her, at the marker. She waits for her pilot.';
    if (this.beak === this.mug && this.objectiveState('dinghy') === 'active' && !this.dropInRange(this.mug) && !this.gull.isAirborne()) {
      return this.gull.mode === Mode.Water ? '{flap}. Then hold {land} at the marker: his dinghy, at the stern.' : 'Turn to the marker, and hold {forward}: his dinghy, at the stern.';
    }
    if (this.beak) return super.prompt();
    const k = this.subKey();
    return k ? SUB_PROMPT[k] : this.completed ? '' : super.prompt();
  }

  /** The watch plate: whether anything of her shows. */
  override cue(): WatchCue | undefined {
    if (!this.led || this.completed || !this.running || this.jets.cue()) return undefined; // (the jets' own warning is the plate's then)
    if (this.caughtBy && this.showing() && !this.sub.held) return { text: 'THE LIGHT HAS HER', live: true, tone: 'bad' };
    if (this.sub.deep) return { text: 'Deep', live: false };
    if (this.ridden()) return { text: this.waited > IDLE_S ? 'Waiting for her pilot' : 'A gull on a post', live: false };
    if (!this.sub.feather) return { text: 'Stopped: only a post', live: false };
    if (this.sub.held) return { text: 'Stopping', live: false };
    if (this.elapsed - this.passingAt < 1) return { text: 'Feather showing. A light, passing', live: true, tone: 'warn' };
    const t = this.nextLight();
    return t < WARN_S ? { text: `Feather showing. Light in ${Math.ceil(t)} s`, live: true, tone: 'warn' } : { text: 'Feather showing. No light near', live: false };
  }

  override darkness(): number {
    // Lamps are lit from the start; the windows as the sun goes.
    return Math.max(0.15, Math.min(0.85, 0.15 + ((this.behind + this.elapsed) / 620) * 0.6));
  }
  /** What has gone of the evening already for one who begins again from a later stage (s). */
  private get behind(): number {
    return this.from === 'bay' ? 0 : this.from === 'inside' ? 310 : 400;
  }

  // ------------------------------------------------------------------ the review

  protected override resultLines(): [string, number][] {
    const sunk = this.times.burst >= 0;
    const home = this.times.bye >= 0;
    return [
      ['One lighter, records, sunk', sunk && home ? 500 : sunk ? 200 : 0],
      ['One submarine, returned to the bay', home ? 400 : 0],
      // (firstweek) Begun again half way, after she was lost, the half that was flown is what is paid for.
      ['No light ever found her', home && this.tally.incidents === 0 ? (this.from === 'bay' ? 350 : 100) : 0],
      ['One watchman, ashore, with tea', this.times.adrift >= 0 || this.from === 'after' ? 100 : 0],
      // (firstweek) Sat on or stopped by a call, it is the same light and the same post.
      [`Lights that found only a post: ${this.tally.saved + this.tally.passed}`, home ? Math.min(150, (this.tally.saved + this.tally.passed) * 30) : 0],
      ['All in one evening', home && this.from === 'bay' ? 200 : 0],
    ];
  }

  override gradeBands(): GradeBand[] {
    return [
      // (firstweek) An A+ is a whole evening unseen: it was given for the last quarter of the file, begun again after a loss.
      [2400, 'A+', 'Pilot, First Class (Unofficial)'],
      [1950, 'A', 'Exemplary'],
      [1500, 'B', 'Satisfactory'],
      [1000, 'C', 'Adequate, by Degrees'],
      [0, 'D', 'Under Review'],
    ];
  }

  protected override remarks(): string[] {
    const r = M9_STORY.committee.filter((c) => c.when === 'Always.').map((c) => c.text);
    if (this.times.burst >= 0) r.push(remark('m9', 'The lighter went up.'));
    if (this.times.bye >= 0 && this.tally.incidents === 0 && this.from === 'bay') r.push(remark('m9', 'No light ever found her.'));
    if (this.tally.incidents > 0) r.push(remark('m9', 'She was found.'));
    // (firstweek) And what this pilot did about the lights: three players who did it three ways once had one sheet.
    if (this.times.bye >= 0) {
      if (this.tally.saved >= 2 && this.tally.saved >= this.tally.stops) r.push(remark('m9', 'She was sat on past the lights.'));
      else if (this.tally.stops >= 2) r.push(remark('m9', 'She was called to a stop for the lights.'));
    }
    if (this.tally.shoals > 0) r.push(remark('m9', 'She was taken to a beach.'));
    return r;
  }

  /** The citations and reprimands this run has earned (story/m9.ts `personnel`), for the awards' rules. */
  earned(): string[] {
    const home = this.times.bye >= 0;
    const out: string[] = [];
    const add = (id: string, yes: boolean) => {
      if (yes) out.push(`m9.${id}`);
    };
    add('post', home && this.tally.incidents === 0 && this.from === 'bay');
    add('pilot', home && this.tally.shoals === 0 && this.from === 'bay');
    add('tea', home && this.times.adrift >= 0);
    add('time', home && this.times.place - this.times.burst < 270);
    add('lamps', home && this.tally.saved >= 8);
    add('beach', this.tally.shoals > 2);
    add('stick', this.tally.incidents > 1);
    return out;
  }

  override debriefText(): string {
    const D = M9_STORY.debrief;
    if (this.outcome === 'compromised') return this.lostTo === 'ebb' ? D.alt![1]!.text : D.compromised;
    return this.tally.incidents === 0 && this.from === 'bay' ? `${D.standard} ${D.alt![0]!.text}` : D.standard;
  }
}

/** How long Private Kulik takes to get in and sit down (s); how long the lights are kept on the Wing (s). */
export const KULIK_S = 6;
export const WING_S = 34;
/** Within this of her she can be seen for what she is (m); and she does not wait for a farewell for ever (s). */
export const NEAR_M = 120;
/** (firstweek) The lights are read this far ahead (s), at this step (s); from the lighter's stern the dinghy is this near (m); and she goes out when her pilot is within this (m). */
const ETA_S = 13;
const ETA_STEP = 0.25;
export const STERN_M = 3.4;
export const HAIL_M = 120;
export const BYE_CAP_S = 60;

/** File 9's fixed places. */
export const M9 = {
  /** The Dorothy May, at anchor at the south edge of the Range, clear of the way in. */
  dorothy: { e: 872, n: -1440, yaw: 0.6 },
  /** The castle's searchlight, on the Old Battery's roof. */
  castleLamp: { e: 546, n: -690, h: 25 },
} as const;
