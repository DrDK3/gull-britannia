/**
 * File 8: Casemate Closed. The Old Battery at Dartmouth Castle, Wednesday 14 June 1967, 15.20 (story/m8.ts). A file
 * that is found, not issued: free flight finds it the first time the gull goes in at one of the battery's ways in
 * (free.ts `passagesFound`, `takeFound`), and the cabinet keeps it from then on (src/gull/app/progress.ts `found`).
 *
 * The garrison keeps its archive in the casemates (passages.ts). Junior Sergeant Pichugin reads the garrison's file on
 * the operative aloud at his table in the middle casemate (DESK, facing the doorway from the passage), and at 15.28
 * (VAN_S) the van takes it to Plymouth. He is also, by his own standing order, the custodian of the Ministry's gun of
 * 1861 in the south-west casemate, where the file starts: put the gun out of true ({interact} beside it, GUN_SPOT) and
 * he goes round by the passage to square it and enter it in his book (the distraction 'gun'), about forty seconds in
 * all. That is the window the player opens. The file is taken off his table, and goes out by the stair to the roof and
 * to Mr Tozer's pot on the Dorothy May, lying off the castle steps (M6.dorothy).
 *
 * Seen with the file in the battery while he is not at the gun (`seesWithFile`: in his eye, or within NEAR_M), he asks
 * for it back and is given it, with thanks (`takeBack`): no incident and no loss, but the gun again. The file is lost
 * only to the van, while it is still in the battery at 15.28; the player is told so in the briefing, by the clock on
 * the plate, and at two minutes and one.
 *
 * Nothing in File 8 is precise flying: every way inside is a walk, the marker leads door by door (`route`), and the
 * prompt names one action at a time. The guard cannot be alerted (`Archivist`: a man who is glad of a visitor). No jets,
 * helicopters, tank's gun or missiles (their policies leave File 8 out: indoors, nothing of theirs can reach the gull).
 *
 * Deterministic and DOM-free.
 */
import type { Conspicuousness } from './conspicuous';
import { windOf } from './flight/wind';
import { RADIUS } from './gull';
import { Guard, GuardState, type DistractionStep, type GuardStateId, type RoutineStep } from './guard';
import { ItemState, type Item } from './items';
import { Mission, type CloseView, type DropPoint, type GradeBand, type MissionConditions } from './mission';
import { M6 } from './m6route';
import { ARCHIVE_PILE, PASSAGES, PASSAGES_YAW, PASSAGE_ROOMS, STAIR, inPassages, passageAt, passagePerches, passageUI } from './passages';
import { M8_STORY, barks, beat, guardLines, objectiveText, perch, pool, remark, toast } from './story';
import { v3, type V3, type World } from './world';

/**
 * Wednesday 14 June 1967, 15.24 British Summer Time (14.24 UTC; finder, Y-6: four minutes to the van, not eight), between Files 5 and 6, an hour and a half into the
 * ebb: the skipper is free again and after bass off the castle steps. A light air from the west, fair. The tide is
 * plausible for the day, not taken from a tide table of 1967 (SOURCES.md).
 */
export const M8_CONDITIONS: MissionConditions = {
  startTime: '1967-06-14T14:24:00Z',
  windKn: 6,
  windFromDeg: 260,
  hwTime: '1967-06-14T13:00:00Z',
  hwHeightM: 4.5,
  lwHeightM: 1.1,
  sky: 'fair',
};

/** The water at the start (m ODN), from M8_CONDITIONS' tide (tested). */
export const M8_WATER = 1.51;

/** The van for Plymouth: the file is lost if it is still in the battery at this many seconds (15.28). (finder, Y-6:
 * the file starts at 15.24, so that the van is felt: a stranger is done in about two minutes, not one of eight.) */
export const VAN_S = 240;
/** He sees the gull with the file within this, whichever way he faces (m). */
export const NEAR_M = 2.2;
/** At the gun: squaring it (the shortest; each errand adds up to SCRUB_MORE_S from the mission's stream), then the
 * entry in his book (s). */
export const SCRUB_S = 20;
export const SCRUB_MORE_S = 12;
/**
 * (finder, Y-6) The first time at the gun he finds he has not got his pen, between PEN_AT[0] and PEN_AT[1] seconds into
 * his squaring (the mission's stream), and goes back to his table for it: the beat the player must watch and wait out.
 */
export const PEN_AT = [2, 5] as const;
/** (finder, Y-6) His round at the table: reading for READ_S (from, to) and tea for TEA_S, each drawn from the stream. */
export const READ_S = [12, 26] as const;
export const TEA_S = [5, 10] as const;
export const ENTRY_S = 6;
/** (latefiles) He is pointed out from within this of his doorway's middle, along the passage (m). */
const SCOUT_ALONG_M = 0.7;
/** (latefiles) He must be this far from the gun for it to be shoved again (m): out of its casemate. */
const SHOVE_CLEAR_M = 4;
/** A loose file in the battery is filed again after this long in his sight (s). */
const REFILE_S = 2;
/** The gun goes out of true in this long (a shove), and he heaves it square again in this long of his squaring (s). */
export const SHOVE_S = 0.6;
export const HEAVE_S = 9;
/**
 * (latefiles) Shoved again while he is back at his table for his pen, the gun takes him this much longer to square (s):
 * the file's one wait was half a minute of standing by the gun with nothing to do, and what the player does in it now is
 * a longer window at the table.
 */
export const SECOND_SHOVE_S = 9;
/** A step's worth of slack on the shove's time, so that it reaches all the way out (s). */
const DT_SLACK = 0.05;

const P = PASSAGES;
const PI = Math.PI;
/** Compass bearings: inland (up the battery's `i`), seaward, and along the face (`u`). */
const INLAND = PASSAGES_YAW - PI / 2;
const ALONG = PASSAGES_YAW;

/** Places in the battery's frame (u, i). */
export const M8 = {
  /** Where he stands at his table, his back to the embrasure, facing the doorway. */
  desk: [5.3, 1.85] as const,
  /** His table's file, and where a gull stands to take it (on the doorway's side). */
  file: [5.3, 2.75] as const,
  fileSpot: [5.3, 3.5] as const,
  /** The gun: its carriage's middle; where the gull puts it out of true (beside it, east); where he squares it (west). */
  gun: [2.4, 3.0] as const,
  gunSpot: [3.75, 3.0] as const,
  gunSide: [1.05, 3.0] as const,
  /** Where the gull starts: the south-west casemate, beside the gun, facing the doorway. */
  start: [3.5, 3.8] as const,
  /** In the passage at the middle casemate's doorway: he is in plain view through it. */
  scoutSpot: [5.6, 7.35] as const,
  /** The stair's foot (the landing) and its head (on the roof). */
  stairFoot: [13.7, 7.45] as const,
  stairHead: [13.7, 1.55] as const,
  /** Pte Kulik and Pte Osipov, waiting for the van at the battery's landward side (on its roof). */
  kulik: [3.0, 10.6] as const,
  osipov: [4.4, 11.2] as const,
} as const;

/**
 * (review 8, Y-4) The view at his table. The gull stands at M8.fileSpot with the back wall 0.9 m behind her tail and
 * the table before her, and the chase camera, with no room, stood at the table's edge and showed neither her nor the
 * file. While the file is on the table and she is at it, the camera stands out in the room to her right, over her
 * shoulder, and looks down across her at the pile (Mission.closeView). It comes on when the file is in her reach (the
 * prompt's own test) and stays until she is `off` metres from the pile, so it does not flick at the edge.
 */
export const TABLE_VIEW = { eye: [6.9, 4.0] as const, eyeUp: 1.6, at: [5.3, 3.05] as const, atUp: 0.7, off: 1.6 } as const;

/**
 * (ninth, Z-7) The view beside the 64-pounder while she waits for him: 37 s of the file were spent looking at the back
 * of the gun's carriage, with neither the gull nor the man to let by on the screen. The camera stands in the gunport
 * behind the muzzle's shoulder and looks inland: the gull in the near right, the doorway he comes and goes by beyond the
 * breech. Held while the screen says to wait and she is at her place beside the gun (`off` metres of it); "Go", a step
 * away or a hop gives the chase camera back.
 */
export const GUN_VIEW = { eye: [3.3, 0.75] as const, eyeUp: 1.55, at: [3.0, 3.6] as const, atUp: 0.75, off: 2, ahead: 2.2 } as const;

/** The doorways' middles along the face (door-1, door-2, door-3), and their mouths each side (i). */
const DOOR_U = [2.4, 5.6, 10.4] as const;
const MOUTH_IN = 4.1;
const MOUTH_OUT = 7.35;

/** A place's (e, n) and a height. */
export function m8At(p: readonly [number, number], h: number = P.floor): V3 {
  const [e, n] = passageAt(p[0], p[1]);
  return v3(e, n, h);
}

/** Where the gull is, for the marker's route. */
export type M8Place = 'casemate-1' | 'casemate-2' | 'casemate-3' | 'door-1' | 'door-2' | 'door-3' | 'passage' | 'magazine' | 'door-magazine' | 'stair' | 'outside';

/** On the stair (open to the sky) or its landing. */
export function onStair(e: number, n: number, h: number): boolean {
  const [u, i] = passageUI(e, n);
  return u > STAIR.u0 - 0.1 && u < STAIR.u1 + 0.1 && i > STAIR.i0 - 0.4 && i < STAIR.landing + 0.1 && h > P.floor - 0.3 && h < P.top + 1.2;
}

export function m8Place(e: number, n: number, h: number): M8Place {
  const r = inPassages(e, n, h);
  if (r) return r.id as M8Place;
  if (onStair(e, n, h)) return 'stair';
  return 'outside';
}

/** The archivist: a man who is glad of any visitor, and cannot be alarmed. He sees, and he asks for things back. */
class Archivist extends Guard {
  override enter(s: GuardStateId): void {
    if (s === GuardState.Suspicious || s === GuardState.Investigate || s === GuardState.Alert || s === GuardState.Search || s === GuardState.Recover) {
      this.suspicion = 0;
      if (this.state === GuardState.Routine || this.state === GuardState.Return || this.state === GuardState.Distracted) return;
      s = GuardState.Return;
    }
    super.enter(s);
  }

  override onPooped(_kind: string, _deliberate = true): void {
    const l = this.lines['pooped'] ?? [];
    if (l.length) this.say(l[this.hitsTaken++ % l.length]!, 3);
  }

  override glance(): boolean {
    return false;
  }

  override hearNoise(): boolean {
    return false;
  }
}

const O = (id: string) => objectiveText('m8', id);
const T = (key: string) => toast('m8', key);

export class Mission8 extends Mission {
  archivist!: Guard;
  dossier!: Item;
  pot!: DropPoint;
  /** Times the gun was put out of true; times he took the file back; times he came back to the file still on his table. */
  gunUses = 0;
  /**
   * How far the gun stands out of true, 0 (square) to 1: shoved out when the gull puts it out, heaved back while he
   * squares it. The view traverses the drawn gun by it (src/render/landmarks67/passages.ts traverseGun); nothing solid
   * moves.
   */
  gunTurn = 0;
  private gunOut = false;
  /** The shove puts the gun out until then (s). */
  private shoveUntil = -1;
  caught = 0;
  missed = 0;
  /** The file is in the pot (and when); the van has gone; the file was lost to it. */
  delivered = false;
  deliveredAt = -1;
  vanGone = false;
  lostToVan = false;
  /** He saw the gull with nothing in its beak (a visitor); the lead tried to eat the file. */
  visited = false;
  ateTried = false;
  /** The gun's window in which the file was first taken. */
  takenOnWindow = 0;
  private endAt = -1;
  private howSaid = false;
  private looseFor = 0;
  private wasAway = false;
  private thiefSaid = 0;
  private outSaid = false;
  /** (finder, Y-6) The pen: still to be missed (the first errand), gone back for now, and found (when, s). */
  penDue = true;
  penTrip = false;
  penFoundAt = -1;
  /** (latefiles) The gun shoved a second time while he was gone for his pen; and the step of his errand it lengthens. */
  secondShove = false;
  private squaring: DistractionStep | undefined;

  constructor(world: World, seed = 1967) {
    super(world, seed);
    world.setWind(windOf(M8_CONDITIONS, seed, 0.06));
  }

  /** A point of the battery at floor level, or `up` over it. */
  at(p: readonly [number, number], up = 0): V3 {
    return m8At(p, P.floor + up);
  }

  // ------------------------------------------------------------------ setup

  protected setup(): void {
    this.id = 'm8';
    this.title = M8_STORY.title;
    this.lunchExpected = false;
    // A lead who knows the way: the gun, the table, the stair and the flight take about seventy seconds; the literal
    // stranger, two to three minutes.
    this.parTime = 150;
    this.alarmedBeat = 'm8.alarmed';
    const W = this.world;
    const wl = W.waterLevel;

    // The casemates' perches: the landing assist brings a gull back in at an embrasure.
    for (const p of passagePerches()) this.addPerch(p.id, v3(p.e, p.n, p.h), p.name);

    // The file, on his table.
    // (finder, Y-4) On top of his in-tray, where the camera sees it.
    const f = m8At([ARCHIVE_PILE.u, ARCHIVE_PILE.i], ARCHIVE_PILE.top + 0.02);
    this.dossier = this.addItem('dossier', f, ALONG, 'the archive’s');
    this.dossier.untidied = true;

    // Junior Sergeant Pichugin.
    const a = new Archivist('archivist', 'Jr Sgt Pichugin', this, this.rng);
    a.style = 'soldier';
    a.label = 'the archivist';
    a.viewRange = 9;
    a.fovDeg = 110;
    a.canThrow = false;
    a.walkSpeed = 1.3;
    a.groundOverride = () => P.floor;
    const desk = this.at(M8.desk);
    const L = guardLines(pool('m8', 'pichugin'));
    a.lines = { ...a.lines, ...L, pooped: barks('m8', 'pichugin', 'pooped'), call: [] };
    const B = (k: string, n = 0) => barks('m8', 'pichugin', k)[n]!;
    // (finder, Y-6) His round's start and length are the mission's own: two readings and two teas of drawn lengths.
    const r = this.rng;
    a.routine = [
      { e: desk.e, n: desk.n, yaw: INLAND, wait: r.range(READ_S[0], READ_S[1]), anim: 'read', label: 'reading aloud', watch: true },
      { e: desk.e, n: desk.n, yaw: INLAND, wait: r.range(TEA_S[0], TEA_S[1]), anim: 'sip', label: 'tea', watch: true },
      { e: desk.e, n: desk.n, yaw: INLAND, wait: r.range(READ_S[0], READ_S[1]), anim: 'read', label: 'reading aloud', watch: true },
      { e: desk.e, n: desk.n, yaw: INLAND, wait: r.range(TEA_S[0], TEA_S[1]), anim: 'sip', label: 'tea', watch: true },
    ] satisfies RoutineStep[];
    a.routineText = 'archivist · reads at his table';
    a.distractions = { gun: this.gunErrand(B) };
    this.archivist = this.addGuard(a);

    // Pte Kulik and Pte Osipov on the battery's top, landward, waiting for the van. Seen and heard only.
    for (const [id, p, yaw] of [
      ['kulik', M8.kulik, INLAND],
      ['osipov', M8.osipov, INLAND + 0.6],
    ] as const) {
      const [e, n] = passageAt(p[0], p[1]);
      this.npcs.push({ id, style: 'soldier', pos: v3(e, n, W.footAt(e, n)), yaw, anim: 'idle', headYaw: 0, headPitch: 0, phase: id === 'kulik' ? 0 : 0.5, moving: false });
    }

    // The Dorothy May on her buoy off the castle steps (File 6's place), the pot on her afterdeck, Mr Tozer aboard.
    const dm = M6.dorothy;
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
    const potAt = aft(3, 0);
    this.addProp({ id: 'dorothy:pot', kind: 'lobster_pot', pos: potAt, yaw: dm.yaw, float: deck });
    const wp = perch('m8', 'dorothy:wheelhouse');
    this.addPerch('dorothy:wheelhouse', v3(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, wl + deck + 1.9), wp.name, wp.hint);
    this.pot = this.addDrop('dorothy:pot', v3(potAt.e, potAt.n, potAt.h + 0.3), 'Mr Tozer’s pot', ['dossier'], 'lobster_pot', 2.6);
    const toCastle = Math.atan2(550 - dm.e, -690 - dm.n);
    this.npcs.push({ id: 'skipper', style: 'civilian', pos: aft(1.8, 0.6), yaw: toCastle, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0.4, moving: false });

    // The gull: in the south-west casemate beside the gun, facing the doorway.
    const s = this.at(M8.start);
    this.spawnGull(v3(s.e, s.n, P.floor + RADIUS + 0.03), INLAND - 0.35);

    this.deadline = { label: T('plate'), clock: '15.28', at: VAN_S };

    // (latefiles) Where he is seen from, the marker is on him: the gull comes to his doorway looking along the passage.
    this.addObjective('scout', O('scout'), () => (this.pointedOut() ? { ...this.archivist.pos } : this.route(this.scoutGoal())));
    this.addObjective('gun', O('gun'), () => this.route(['casemate-1', M8.gunSpot]), false, 'hidden');
    this.addObjective('file', O('file'), () => this.fileTarget(), false, 'hidden');
    this.addObjective('out', O('out'), () => this.outTarget(), false, 'hidden');
    this.addObjective('unthanked', O('unthanked'), undefined, true);
  }

  /** His way to the gun and back, by the doorways and the passage; busy (he sees nothing) until his entry is made. */
  private gunErrand(B: (k: string, n?: number) => string): DistractionStep[] {
    const via = (p: readonly [number, number], busy: boolean): DistractionStep => {
      const q = this.at(p);
      return { e: q.e, n: q.n, speed: 1.15, wait: 0.05, busy, rapt: busy };
    };
    const g = this.at(M8.gunSide);
    const out: [number, number][] = [
      [6.45, 1.9],
      [6.45, 3.55],
      [5.6, MOUTH_IN],
      [5.6, MOUTH_OUT],
      [2.4, MOUTH_OUT],
      [2.4, MOUTH_IN],
      [1.05, 3.95],
    ];
    const scrub = SCRUB_S + this.rng.range(0, SCRUB_MORE_S);
    const steps: DistractionStep[] = [{ anim: 'outrage', wait: 1.4, busy: true, rapt: true, say: B('gun', this.gunUses % 3) }, ...out.map((p) => via(p, true))];
    // (finder, Y-6) The first errand: a few seconds at the gun, then back to his table for his pen, and out again. On his
    // way back for it he is not busy: he sees a gull with the file.
    const pen = this.penDue;
    const first = pen ? this.rng.range(PEN_AT[0], PEN_AT[1]) : 0;
    if (pen) {
      const d = this.at(M8.desk);
      steps.push(
        { e: g.e, n: g.n, yaw: ALONG, anim: 'scrub', wait: first, busy: true, rapt: true, then: () => this.penGone() },
        ...[...out].reverse().map((p) => via(p, false)),
        { e: d.e, n: d.n, yaw: INLAND, anim: 'read', wait: 1.6, then: () => this.penFound() },
        ...out.map((p) => via(p, false)),
      );
    }
    const squaring: DistractionStep = { e: g.e, n: g.n, yaw: ALONG, anim: 'scrub', wait: scrub - first, busy: true, rapt: true };
    this.squaring = squaring;
    steps.push(
      squaring,
      { anim: 'read', yaw: ALONG, wait: ENTRY_S, busy: true, rapt: true, say: B('entry', this.gunUses % 3) },
      ...[...out].reverse().map((p) => via(p, false)),
    );
    return steps;
  }

  // ------------------------------------------------------------------ where things are

  /** He is away for the file: at the gun or on his way to it (he sees nothing then). */
  away(): boolean {
    const a = this.archivist;
    return a.distractionKind() === 'gun' && a.isBusy();
  }

  /** (finder, Y-6) At the gun the first time, he has not got his pen: back to his table for it. */
  private penGone(): void {
    this.penDue = false;
    this.penTrip = true;
    this.beat('m8.pen', () => this.penFoundAt >= 0 && this.atGun());
  }

  /** (finder, Y-6) He has his pen, at his table, and goes back to the gun. */
  private penFound(): void {
    this.penFoundAt = this.elapsed;
    this.beat('m8.penfound');
  }

  /** On his way back to his table for his pen, or back from it to the gun (he sees, and the table is his). */
  onPenTrip(): boolean {
    return this.penTrip && this.archivist.distractionKind() === 'gun' && this.archivist.state === GuardState.Distracted && !this.away();
  }

  /** He is at the gun, squaring it or entering it. */
  atGun(): boolean {
    const a = this.archivist;
    if (!this.away()) return false;
    const g = this.at(M8.gunSide);
    return Math.hypot(a.pos.e - g.e, a.pos.n - g.n) < 0.45;
  }

  /** He is at his table, on his round (the gun can be put out of true now). */
  atDesk(): boolean {
    return this.archivist.state === GuardState.Routine;
  }

  /** (review 8, Y-4) The view at his table is held (TABLE_VIEW; kept in tick). */
  private tableView = false;

  override closeView(): CloseView | undefined {
    if (this.gunView) return { eye: this.at(GUN_VIEW.eye, GUN_VIEW.eyeUp), at: this.at(GUN_VIEW.at, GUN_VIEW.atUp) };
    if (!this.tableView) return undefined;
    return { eye: this.at(TABLE_VIEW.eye, TABLE_VIEW.eyeUp), at: this.at(TABLE_VIEW.at, TABLE_VIEW.atUp) };
  }

  /** (ninth, Z-7) The view beside the gun is held (GUN_VIEW; kept in tick). */
  private gunView = false;

  /** The screen says to wait for him: he is on his way to the gun or from it, or has gone for his pen. */
  waitingForHim(): boolean {
    if (this.dossier.state !== ItemState.Placed) return false;
    if (this.away()) return !this.atGun() || this.penDue || this.penTrip;
    return this.archivist.state !== GuardState.Routine;
  }

  private keepGunView(pl: M8Place): void {
    const g = this.gull;
    if (pl !== 'casemate-1' || g.isAirborne() || !this.waitingForHim()) {
      this.gunView = false;
      return;
    }
    const [u, i] = passageUI(g.pos.e, g.pos.n);
    // (A first-time player shoves the gun from the doorway itself, 1.9 m from the spot: the view is theirs too.)
    const off = Math.hypot(u - M8.gunSpot[0], i - M8.gunSpot[1]);
    if (i < GUN_VIEW.ahead || off > GUN_VIEW.off + 0.3) this.gunView = false;
    else if (this.atGunSpot() && off < GUN_VIEW.off) this.gunView = true;
  }

  private keepTableView(pl: M8Place): void {
    const d = this.dossier;
    const g = this.gull;
    if (d.state !== ItemState.Placed || g.isAirborne() || pl !== 'casemate-2') {
      this.tableView = false;
      return;
    }
    if (this.findGrabbable() === d) this.tableView = true;
    else if (Math.hypot(g.pos.e - d.pos.e, g.pos.n - d.pos.n) > TABLE_VIEW.off) this.tableView = false;
  }

  /** Where the gull is. */
  place(): M8Place {
    const p = this.gull.pos;
    return m8Place(p.e, p.n, p.h);
  }

  /** The file is still in the battery (on his table, loose in a room or on the stair, or in a beak there). */
  fileInBattery(): boolean {
    const d = this.dossier;
    if (d.state === ItemState.Placed) return true;
    if (d.state === ItemState.Delivered || d.state === ItemState.Taken) return false;
    const p = this.beak === d ? this.gull.pos : d.pos;
    return m8Place(p.e, p.n, p.h) !== 'outside';
  }

  /** The gull is beside the gun, where it can put it out of true. */
  atGunSpot(): boolean {
    const g = this.gull;
    if (g.isAirborne() || this.place() !== 'casemate-1') return false;
    const c = this.at(M8.gun);
    return Math.hypot(g.pos.e - c.e, g.pos.n - c.n) < 1.7;
  }

  /** He sees the gull with the file: in his eye, or within NEAR_M, and not away at the gun. */
  seesWithFile(): boolean {
    if (this.beak !== this.dossier || this.away()) return false;
    const pl = this.place();
    if (pl === 'outside' || pl === 'stair') return false;
    const a = this.archivist;
    const g = this.gull;
    if (Math.hypot(a.pos.e - g.pos.e, a.pos.n - g.pos.n) < NEAR_M) return true;
    return a.watches(g.eye());
  }

  /** The gull can see him (for the scout's prompt): a clear line to his head within his room's reach. */
  seesHim(): boolean {
    const g = this.gull;
    // (latefiles) From the passage, at his doorway: a metre short of it the gull's eye had him and the screen had a wall.
    if (this.place() === 'passage' && Math.abs(passageUI(g.pos.e, g.pos.n)[0] - M8.scoutSpot[0]) > SCOUT_ALONG_M) return false;
    const h = this.archivist.headPosition();
    return Math.hypot(h.e - g.pos.e, h.n - g.pos.n) < 9 && this.world.lineOfSight(g.eye(), h);
  }

  private pointedOut(): boolean {
    return this.objectiveState('scout') === 'active' && this.place() === 'passage' && this.seesHim();
  }

  /** He is 5 m off: the marker stays up on him till he is looked at. */
  override markerNear(): number | undefined {
    return this.pointedOut() ? 1 : undefined;
  }

  private scoutGoal(): [M8Place, readonly [number, number]] {
    return ['passage', M8.scoutSpot];
  }

  private fileTarget(): V3 | undefined {
    const d = this.dossier;
    if (d.state === ItemState.Placed) return this.route(['casemate-2', M8.fileSpot]);
    if (d.state === ItemState.Loose) {
      const [u, i] = passageUI(d.pos.e, d.pos.n);
      const pl = m8Place(d.pos.e, d.pos.n, d.pos.h);
      return pl === 'outside' ? d.pos : this.route([pl, [u, i]]);
    }
    return undefined;
  }

  private outTarget(): V3 | undefined {
    if (this.beak !== this.dossier) return undefined;
    if (this.place() === 'outside') return this.pot.pos;
    return this.route(['outside', M8.stairHead]);
  }

  // ------------------------------------------------------------------ the marker's way, door by door

  /** The next point on the way from where the gull is to `goal` (a place and a point in it), at floor height. */
  route(goal: [M8Place, readonly [number, number]]): V3 {
    const [to, pt] = goal;
    const g = this.gull.pos;
    const from = this.place();
    const [u, i] = passageUI(g.e, g.n);
    const step = (p: readonly [number, number], h: number = P.floor): V3 => m8At(p, h);
    const doorOf = (pl: M8Place) => (/^(casemate|door)-(\d)$/.exec(pl) ? Number(/(\d)$/.exec(pl)![1]) - 1 : -1);
    const goalPoint = () => {
      if (to === 'outside') return step(pt, P.top);
      if (from === 'casemate-1') return step(this.aroundGun([u, i], pt));
      return step(pt);
    };
    if (from === to) return goalPoint();
    if (from === 'outside') {
      // Outside: in again at the nearest embrasure (the landing assist brings a gull down on its casemate's floor).
      const k = to === 'casemate-1' ? 0 : to === 'casemate-3' ? 2 : 1;
      const pp = passagePerches()[k]!;
      return v3(pp.e, pp.n, pp.h);
    }
    if (from === 'stair') {
      if (to === 'outside') return step(M8.stairHead, P.top);
      return step(M8.stairFoot);
    }
    const kFrom = doorOf(from);
    const kTo = doorOf(to);
    if (from.startsWith('casemate')) {
      // Out by its own doorway (round the gun in the south-west casemate).
      const mouth: [number, number] = [DOOR_U[kFrom]!, MOUTH_IN];
      if (i < MOUTH_IN - 0.15 || Math.abs(u - DOOR_U[kFrom]!) > 0.35) return step(from === 'casemate-1' ? this.aroundGun([u, i], mouth) : mouth);
      return step([DOOR_U[kFrom]!, MOUTH_OUT]);
    }
    if (from.startsWith('door-') && from !== 'door-magazine') {
      if (kTo === kFrom) return goalPoint();
      return step([DOOR_U[kFrom]!, MOUTH_OUT]);
    }
    if (from === 'door-magazine' || from === 'magazine') return step([-2.2, MOUTH_OUT]);
    // In the passage.
    if (to === 'outside' || to === 'stair') return step(M8.stairFoot);
    if (kTo >= 0) {
      const du = DOOR_U[kTo]!;
      if (Math.abs(u - du) > 0.3) return step([du, MOUTH_OUT]);
      return step([du, MOUTH_IN]);
    }
    return step(pt);
  }

  /** A way round the gun's carriage and barrel between two points of the south-west casemate. */
  private aroundGun(a: readonly [number, number], b: readonly [number, number]): readonly [number, number] {
    const box = { u0: 1.7, u1: 3.1, i0: 2.0, i1: 3.6 };
    const hits = (p: readonly [number, number], q: readonly [number, number]) => {
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const x = p[0] + (q[0] - p[0]) * t;
        const y = p[1] + (q[1] - p[1]) * t;
        if (x > box.u0 && x < box.u1 && y > box.i0 && y < box.i1) return true;
      }
      return false;
    };
    if (!hits(a, b)) return b;
    const corners: [number, number][] = [
      [3.75, 3.95],
      [1.05, 3.95],
      [3.75, 1.75],
      [1.05, 1.75],
    ];
    let best: [number, number] = corners[0]!;
    let bestD = Infinity;
    for (const c of corners) {
      if (hits(a, c)) continue;
      const d = Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1]) + (hits(c, b) ? 4 : 0);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  // ------------------------------------------------------------------ play

  protected override onStart(): void {
    this.music('m8');
    this.sayLine('m8.start', 0);
    this.sayLine('m8.start', 1, undefined, () => this.objectiveState('scout') !== 'active');
    this.after(45, () => this.sayLineOnce('m8.gristle', 'm8.gristle'));
  }

  /** Say a beat: its radio lines on the radio, its aloud lines over his head. */
  private beat(id: string, moot?: () => boolean): void {
    let delay = 0;
    beat(id).lines.forEach((l, n) => {
      if (l.aloud) {
        const show = () => this.archivist.say(l.text, 3.4);
        if (delay <= 0) show();
        else this.after(delay, show);
        delay += Math.max(2.6, l.text.length / 15);
      } else this.sayLine(id, n, undefined, moot);
    });
  }

  protected override tick(dt: number): void {
    const a = this.archivist;
    const g = this.gull;
    const t = this.elapsed;
    const pl = this.place();
    this.keepTableView(pl);
    this.keepGunView(pl);

    // The scout's prompt: Mother names him the first time he is in plain view.
    if (this.objectiveState('scout') === 'active' && this.seesHim() && t > 3) this.once('m8.scout', () => this.beat('m8.scout', () => this.objectiveState('scout') !== 'active'));
    // He sees a visitor (nothing in its beak) for the first time.
    if (!this.visited && a.seesGull && this.beak !== this.dossier && pl !== 'outside' && pl !== 'stair') {
      this.visited = true;
      if (!this.away()) this.beat('m8.visitor');
    }

    // The gun: out of true at a shove, and square again under his hands.
    // (finder) Out only in the shove's own time: while he is away for his pen it stands where his hands left it.
    if (this.gunOut && t < this.shoveUntil) this.gunTurn = Math.min(1, this.gunTurn + dt / SHOVE_S);
    else if (this.gunOut && this.atGun() && a.anim === 'scrub') {
      this.gunTurn = Math.max(0, this.gunTurn - dt / HEAVE_S);
      if (this.gunTurn === 0) this.gunOut = false;
    } else if (this.gunOut && this.gunTurn > 0 && t < this.shoveUntil + 0.2) this.gunTurn = Math.min(1, this.gunTurn + dt / SHOVE_S);

    // At the gun: the first time, Mother says go.
    const away = this.away();
    if (this.penTrip && away && this.penFoundAt >= 0) this.penTrip = false;
    if (this.atGun() && !this.penTrip && !this.penDue && this.dossier.state === ItemState.Placed) this.once('m8.go', () => this.beat('m8.go', () => this.dossier.state !== ItemState.Placed));
    // Back from the gun: the file still on his table (a window missed), or gone (he says so).
    // (finder) Not when he has only gone back for his pen.
    if (this.wasAway && !away && !this.penTrip) {
      if (this.dossier.state === ItemState.Placed) {
        this.missed++;
        if (this.missed === 1) this.beat('m8.back', () => this.dossier.state !== ItemState.Placed);
      }
    }
    this.wasAway = away;
    if (a.state === GuardState.Routine && this.dossier.state !== ItemState.Placed && !this.delivered && this.thiefSaid < this.gunUses) {
      this.thiefSaid = this.gunUses;
      if (this.thiefSaid === 1) this.beat('m8.thief');
      else a.say(barks('m8', 'pichugin', 'theft')[(this.gunUses - 1) % 2]!, 3.4);
    }
    if (!this.howSaid && (this.caught >= 2 || this.missed >= 2) && !this.delivered) {
      this.howSaid = true;
      this.sayLine('m8.how', 0, undefined, () => this.beak === this.dossier || this.delivered);
    }

    // Seen with the file: he asks for it back, and is given it.
    if (this.seesWithFile()) this.takeBack();

    // The file put down loose in the battery: in his sight at his table, he files it again.
    const d = this.dossier;
    if (d.state === ItemState.Loose && m8Place(d.pos.e, d.pos.n, d.pos.h) !== 'outside' && this.atDesk()) {
      this.looseFor += dt;
      if (this.looseFor > REFILE_S) {
        this.looseFor = 0;
        d.placeHome();
        this.toast(T('put'), 'warn');
        this.sayLine('m8.put', 0);
      }
    } else this.looseFor = 0;

    // With the file: out on the roof, then in the air.
    if (this.beak === d && pl === 'outside') {
      if (!this.outSaid) {
        this.outSaid = true;
        this.sayLine('m8.roof', 0, undefined, () => this.delivered);
      }
      if (g.isAirborne()) this.once('m8.skipper', () => this.sayLine('m8.skipper', 0));
    }

    // The van.
    if (!this.delivered && !this.vanGone) {
      const left = VAN_S - t;
      if (left <= 120 && this.fileInBattery()) this.once('m8.two', () => this.sayLine('m8.two', 0, undefined, () => !this.fileInBattery()));
      if (left <= 60 && this.fileInBattery()) this.once('m8.one', () => this.sayLine('m8.one', 0, undefined, () => !this.fileInBattery()));
      if (left <= 0) this.vanLeaves();
    }

    // The end: the turn read, the file over.
    if (this.endAt >= 0 && t >= this.endAt && !this.completed) this.completeMission(1.5);
  }

  /** A thing done once in the file. */
  private once(key: string, fn: () => void): void {
    if (this.onceDone.has(key)) return;
    this.onceDone.add(key);
    fn();
  }
  private readonly onceDone = new Set<string>();

  /** 15.28: the van goes, with the file if it is still in the battery. */
  private vanLeaves(): void {
    this.vanGone = true;
    this.deadline = undefined;
    if (!this.fileInBattery()) return;
    this.lostToVan = true;
    if (this.beak === this.dossier) this.beak = undefined;
    this.dossier.take();
    for (const id of ['scout', 'gun', 'file', 'out', 'unthanked']) if (this.objectiveState(id) !== 'done') this.setObjective(id, 'failed');
    this.sayLine('m8.compromised', 0);
    this.sayLine('m8.compromised', 1);
    this.compromise(6);
  }

  /** He has the file back off the gull, and thanks it. */
  private takeBack(): void {
    this.caught++;
    this.beak = undefined;
    this.dossier.placeHome();
    this.toast(T('caught'), 'warn');
    this.sfx('grab', this.archivist.headPosition(), -4, 0.8);
    this.setObjective('unthanked', 'failed');
    if (this.caught === 1 || this.caught % 3 === 0) this.beat('m8.caught');
    else this.archivist.say(beat('m8.caught').lines[0]!.text, 3);
    this.setObjective('out', 'hidden');
    this.setObjective('file', 'active');
  }

  protected override onTagged(g: Guard): void {
    if (g !== this.archivist) return;
    if (this.objectiveState('scout') !== 'active') return;
    this.completeObjective('scout');
    if (this.objectiveState('gun') === 'hidden') this.setObjective('gun', 'active');
    this.beat('m8.tagged', () => this.gunUses > 0);
  }

  protected override onItemGrabbed(it: Item): void {
    if (it !== this.dossier) return;
    if (this.takenOnWindow === 0) {
      this.takenOnWindow = this.gunUses;
      this.beat('m8.taken', () => this.delivered);
    }
    if (this.objectiveState('file') !== 'done') this.completeObjective('file');
    this.setObjective('out', 'active');
  }

  protected override onItemDelivered(it: Item, _d: DropPoint): void {
    if (it !== this.dossier) return;
    this.delivered = true;
    this.deliveredAt = this.elapsed;
    this.deadline = undefined;
    it.take();
    this.completeObjective('out');
    if (this.caught === 0) this.completeObjective('unthanked');
    this.toast(T('van'), 'good');
    // (V-5) What Mother reads in it is the file's turn: said when the gull is down and the radio quiet.
    this.sayTurn(() => {
      let read = 0;
      for (const l of beat('m8.read').lines) read += Math.max(3, l.text.length / 15) + 0.4;
      this.beat('m8.read');
      this.endAt = this.elapsed + read + 1;
    });
  }

  /** {interact}: beside the gun with an empty beak, the gun; otherwise as anywhere. */
  override interact(): void {
    if (this.running && !this.beak && this.atGunSpot()) {
      if (this.atDesk() && !this.completed) {
        this.putGunOut();
        return;
      }
      if (this.canShoveAgain()) {
        this.shoveAgain();
        return;
      }
      if (this.away()) {
        this.toast(T('already'), 'info');
        return;
      }
      this.toast(T('back'), 'info');
      return;
    }
    super.interact();
  }

  /** (latefiles) He is gone for his pen, or on his way back with it, and the gun is as his hands left it: once. */
  canShoveAgain(): boolean {
    return this.onPenTrip() && !this.secondShove && this.atGunSpot() && !this.beak && this.archivistOff() > SHOVE_CLEAR_M;
  }

  /** How far he is from the gun (m). */
  private archivistOff(): number {
    const a = this.archivist.pos;
    const g = this.at(M8.gun);
    return Math.hypot(a.e - g.e, a.n - g.n);
  }

  private shoveAgain(): void {
    this.secondShove = true;
    this.gunOut = true;
    this.shoveUntil = this.elapsed + SHOVE_S + DT_SLACK;
    if (this.squaring) this.squaring.wait = (this.squaring.wait ?? 0) + SECOND_SHOVE_S;
    this.sfx('bonk', this.at(M8.gun, 0.4), -2, 0.5);
    this.toast(T('again'), 'good');
    this.sayLine('m8.again');
  }

  /** The gun is put out of true: he goes to it. */
  private putGunOut(): void {
    this.gunUses++;
    this.gunOut = true;
    this.shoveUntil = this.elapsed + SHOVE_S + DT_SLACK;
    const a = this.archivist;
    a.distractions['gun'] = this.gunErrand((k, n = 0) => barks('m8', 'pichugin', k)[n]!);
    a.startDistraction('gun');
    this.sfx('bonk', this.at(M8.gun, 0.4), -2, 0.55);
    this.toast(T('gun'), 'good');
    if (this.objectiveState('scout') === 'active') this.completeObjective('scout');
    if (this.objectiveState('gun') !== 'done') {
      this.completeObjective('gun');
      this.setObjective('file', 'active');
      this.beat('m8.gun', () => this.atGun());
    }
  }

  /**
   * The plate's "under the nose of the archivist" is for a gull in his room or his doorway: through a casemate's wall
   * (2.7 m from the gun to his table) he is next door, not near.
   */
  override conspicuousnessFor(g: Guard, d: number): Conspicuousness {
    // (finder, Y-4) Away at the gun with his back turned (busy), he is not "near" either: the plate says where he is.
    if (g === this.archivist && (this.walledOff(g) || this.away())) return super.conspicuousnessFor(g, Infinity);
    return super.conspicuousnessFor(g, d);
  }

  /** The gull and he are in two rooms of the battery, with no doorway between that either stands in. */
  private walledOff(g: Guard): boolean {
    const gp = this.gull.pos;
    const mine = inPassages(gp.e, gp.n, gp.h);
    const his = inPassages(g.pos.e, g.pos.n, g.pos.h + 0.5);
    if (!mine || !his) return false;
    return mine.id !== his.id && !mine.id.startsWith('door') && !his.id.startsWith('door');
  }

  override eat(): void {
    if (this.running && this.beak === this.dossier) {
      this.ateTried = true;
      this.sayLineOnce('m8.eat', 'm8.eat', 0);
      return;
    }
    super.eat();
  }

  // ------------------------------------------------------------------ the prompt

  override prompt(): string {
    if (!this.running || this.completed) return super.prompt();
    const pl = this.place();
    const d = this.dossier;
    const inside = pl !== 'outside';
    const g = this.gull;
    if (!inside) {
      if (this.beak === d || d.state !== ItemState.Placed) return super.prompt();
      if (g.isAirborne()) return 'In at an embrasure: hold {land} at the marker.';
      return 'Back in at an embrasure: hold {flap} to take off.';
    }
    // With the file.
    if (this.beak === d) {
      if (pl === 'stair') return 'Up the stair: hold {forward}. {flap} to hop.';
      return 'Out by the stair, before he turns round: hold {forward}.';
    }
    const grab = this.findGrabbable();
    if (grab === d) {
      if (this.away() && !this.penDue && !this.penTrip) return 'Take the file: {interact}.';
      return 'Not under his nose. Back to the gun: hold {forward}.';
    }
    if (d.state === ItemState.Loose) return 'The file is on the floor. Walk to it: hold {forward}.';
    // The window is open: go.
    if (this.canShoveAgain()) return 'He is gone for his pen. {interact}: the gun again. It will take him longer.';
    if (this.onPenTrip()) return this.penFoundAt >= 0 ? 'Wait. Let him by again.' : 'Wait. He has gone back for his pen.';
    if (this.away()) {
      // (finder, Y-6) The first time he reaches the gun he has not got his pen: not yet.
      if (!this.atGun() || this.penDue || this.penTrip) return 'Wait. Let him by.';
      return 'Go. The file is on his table: hold {forward}.';
    }
    // He is on his way back.
    if (this.archivist.state !== GuardState.Routine) return 'Wait. He is coming back.';
    if (this.objectiveState('scout') === 'active') {
      if (this.seesHim() && pl === 'passage') return 'Look at him: hold {scout}.';
      return 'The archivist is next door. Walk there: hold {forward}.';
    }
    if (this.atGunSpot()) return 'Put the gun out of true: {interact}.';
    return 'Back to the gun: hold {forward}.';
  }

  // ------------------------------------------------------------------ the review

  override primaryDone(): boolean {
    return this.delivered;
  }

  protected override onAlertTop(): void {
    // The van loses this file, nothing else: the ladder's top is a word from Mother, no more.
  }

  protected override resultLines(): [string, number][] {
    const left = this.delivered ? VAN_S - this.deliveredAt : 0;
    return [
      ['The file in the pot', this.delivered ? 600 : 0],
      ['Never thanked', this.delivered && this.caught === 0 ? 200 : 0],
      ['The gun moved once', this.delivered && this.gunUses === 1 && this.caught === 0 ? 250 : 0],
      ['Read to', this.delivered && this.visited ? 100 : 0],
      [`The van was ${Math.floor(Math.max(left, 0) / 60)} min ${Math.floor(Math.max(left, 0) % 60)} s away`, this.delivered ? Math.min(150, Math.round(Math.max(left, 0) / 2)) : 0],
    ];
  }

  override gradeBands(): GradeBand[] {
    return [
      [2200, 'A+', 'Distinguished Gull Cross (Archived)'],
      [1800, 'A', 'Exemplary'],
      [1300, 'B', 'Satisfactory'],
      [800, 'C', 'Adequate, and Thanked'],
      [0, 'D', 'Under Review'],
    ];
  }

  protected override remarks(): string[] {
    const r = M8_STORY.committee.filter((c) => c.when === 'Always.').map((c) => c.text);
    if (this.caught > 0) r.push(remark('m8', 'The file was taken back.'));
    if (this.delivered) r.push(remark('m8', 'The file reached the pot.'));
    return r;
  }

  /** The citations and reprimands this run has earned (story/m8.ts `personnel`), for the awards' rules. */
  earned(): string[] {
    const out: string[] = [];
    const add = (id: string, yes: boolean) => {
      if (yes) out.push(`m8.${id}`);
    };
    add('own', this.delivered);
    add('first', this.delivered && this.gunUses === 1 && this.caught === 0);
    add('unthanked', this.delivered && this.caught === 0);
    add('visitor', this.delivered && this.visited);
    add('early', this.delivered && this.deliveredAt <= VAN_S - 120);
    add('thanked', this.caught >= 2);
    add('paper', this.ateTried);
    return out;
  }

  override debriefText(): string {
    if (this.outcome === 'compromised') return M8_STORY.debrief.compromised;
    return this.caught === 0 ? `${M8_STORY.debrief.standard} ${M8_STORY.debrief.alt![0]!.text}` : M8_STORY.debrief.standard;
  }

  /** Tests: the rooms are there (the bake has hollowed the battery). */
  get hasRooms(): boolean {
    return PASSAGE_ROOMS.every((r) => this.world.rooms.some((w) => w.id === `passages:${r.id}`));
  }
}
