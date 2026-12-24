/**
 * Mission 3's stealth script: the list and its clock, the search party, the set piece at boat nine, and the Wing.
 *
 * - The clock is the list. Lt Voronova's round at the top of the steps is seventy seconds a boat: she reads (the list
 *   in her hand), puts Annex A on the bollard to write her tick, steps to the edge to call the next boat (her back to
 *   the bollard: the window), and takes the list up again. Each call moves the search party on. The Dorothy May is
 *   ninth: about nine minutes.
 * - Each rung the alert ladder climbs makes her skip a boat at her next call. At the top it is Lockdown: "Boat nine!
 *   Now!", and the party goes straight there at a run.
 * - Annex A in the river stops the search: she sends Cpl. Dunayev to the College for the carbon (about ninety seconds
 *   there and back), and waits. There is always a carbon (two, in fact). Taken any other way, it is a theft, and she
 *   sends for the carbon all the same.
 * - Boat nine is a set piece, whatever the player has done: Dunayev steps off onto the mud and sinks to the knee, the
 *   skipper climbs down, pulls him out, picks up his flask and walks off across the mud with them, and every gull in
 *   the Boat Float goes up at once. If the tin is still in the pot then, it goes up to the College under the
 *   Adjutant's arm: Compromised.
 * - The Wing, once out of their net, mob the search party for twenty seconds: everybody looks up, the tower included.
 * - (middles) Pte Osipov stands by number nine: Annex A's note puts a man by a vessel with a person aboard until she is
 *   searched, and only the Dorothy May has one (the skipper). His eyes are on her afterdeck, and the skipper will not
 *   lift his pot's lid under them. Osipov carries the Adjutant's memorandum on gulls, which are to be counted: a long
 *   call in his hearing turns him away to count them, aloud, for ten seconds (`heardCall`). The other ways move him too:
 *   he is the man sent for the carbon, the tower sends him to look at anything shiny, and the Wing make him shoo.
 * - The Boat Float's gulls: knots feeding on the mud (the company the tower reads first), loafers on the Embankment
 *   rail, circlers, a squabble on a roof above the South Embankment, and two working the wake of a crabber in the
 *   channel.
 *
 * DOM-free.
 */
import { AlertLevel, type AlertLevelId } from './alert';
import { AllyGull, AllyState } from './parade';
import { WakeTrack } from './ambient';
import { Guard, GuardState, type DistractionStep, type RoutineStep } from './guard';
import type { Gull } from './gull';
import { ItemState, type Item } from './items';
import type { Mission3 } from './m3';
import { ANNEX_A, DOROTHY, M3, standOn } from './m3';
import type { StealthDirector } from './mission';
import type { Rng } from './rng';
import { M3_STORY, barks, guardLines, pool, remark, secondBark, secondOf } from './story';
import { add, scale, sub, v3, type V3 } from './world';

const PI = Math.PI;
const WEST = -PI / 2;

/** Seconds a boat: Voronova's whole round. */
export const CYCLE = 70;
/** How long Dunayev is gone for the carbon (s), about. */
export const CARBON_TIME = 90;
/** How long the Wing mob the search party (s). */
export const MOB_TIME = 20;
/** How long the set piece at boat nine lasts (s). */
export const PIECE_TIME = 26;
/**
 * (ninth, Z-2's tail) The set piece at boat nine, second by second: he sinks, the skipper climbs down to him, he is out,
 * the skipper's own line, his name (or that he has gone), the gulls go up, and he walks off with them. With the tin at
 * the nest already it is the file's last words, and the player stands easy through it: played shorter, and the party
 * comes at a run, so that the sheet is up within 25 s of the tin (it was 40, and 55 in the second sitting).
 */
interface PieceTimes {
  sinks: number;
  stuck: number;
  down0: number;
  down1: number;
  out: number;
  line: number;
  name: number;
  gulls: number;
  walks: number;
}
export const PIECE: PieceTimes = { sinks: 1.2, stuck: 9.5, down0: 4, down1: 7, out: 10.5, line: 11, name: 12.5, gulls: 13, walks: 14 };
export const PIECE_HOME: PieceTimes = { sinks: 0.5, stuck: 5.5, down0: 1.5, down1: 4, out: 6, line: 6.2, name: 2, gulls: 7.5, walks: 8.5 };
/** The party for a tin already home: called this long after it, at this pace, and boat nine begins this long after the call at most (s, m/s). */
export const TIN_HOME = { call: 0.6, pace: 3, wait: 7 } as const;
/** (middles) Osipov counting the gulls after a long call: the count, then the count again (s). */
export const COUNT_TIME = 8;
export const RECOUNT_TIME = 6;
/** He hears a call this near (m; the long call carries 25 m to any soldier), and counts once in this long (s). */
export const COUNT_HEARS = 25;
export const COUNT_AGAIN = 25;
/** (sitting, D174) The boat a second sitting's search begins at: the first three were done before lunch. */
export const SECOND_BOAT = 4;
/** Where he stands by the Dorothy May: aft of amidships and out on her port side, on the mud (along, across, m). */
export const OSIPOV_AT = { along: -3, across: -2.6 };
/** The places the party's three take at a boat (searchRound): the fourth place, her port side, was Osipov's. */
const PARTY_ROLES = [0, 1, 3] as const;
/** The lane of mud between her row and the south row, which a man walks along to get out of the Boat Float. */
const LANE_N = 386.75;
/** Her round, step by step: reads, writes, calls, takes up. */
const READS = 0;
const WRITES = 1;
const CALLS = 2;
const TAKES = 3;

/** A gull of the Wing: under the net on the hotel roof until it is off, then mobbing the search party for a while. */
export class WingGull extends AllyGull {
  mob = 0;
  private clock = 0;

  constructor(
    callsign: string,
    roost: V3,
    slot: { x: number; y: number; z: number },
    rng: Rng,
    private readonly target: () => V3,
  ) {
    super(callsign, roost, slot, rng);
  }

  override update(dt: number, leader: Gull, spawnPoop: (pos: V3, vel: V3) => void): void {
    if (this.mob <= 0) {
      super.update(dt, leader, spawnPoop);
      return;
    }
    this.clock += dt;
    this.mob -= dt;
    this.state = AllyState.Circle;
    const c = this.target();
    const a = this.clock * 1.5 + this.slot.x * 1.7 + this.slot.z;
    const r = 3 + Math.abs(this.slot.x) * 0.6;
    const want = v3(c.e + Math.cos(a) * r, c.n + Math.sin(a) * r, c.h + 4 + Math.sin(this.clock * 2 + this.slot.z) * 1.2);
    // Fly at it: a correction towards the place, at most 14 m/s, eased.
    let v = scale(sub(want, this.pos), 2.6);
    const l = Math.hypot(v.e, v.n, v.h);
    if (l > 14) v = scale(v, 14 / l);
    const k = 1 - Math.exp(-5 * dt);
    this.vel = add(this.vel, scale(sub(v, this.vel), k));
    this.pos = add(this.pos, scale(this.vel, dt));
    if (Math.hypot(this.vel.e, this.vel.n) > 0.5) this.yaw = Math.atan2(this.vel.e, this.vel.n);
    this.flapping = true;
    this.flapPhase += dt * 3.6;
    if (this.mob <= 0) this.state = AllyState.Return;
  }
}

export class M3Watch implements StealthDirector {
  voronova!: Guard;
  corporal!: Guard;
  party: Guard[] = [];
  /** (middles) Pte Osipov, standing by number nine; when he last counted the gulls, and how often. */
  osipov!: Guard;
  countedAt = -100;
  /** (beats, Y-6) This start's count and recount (s): COUNT_TIME and RECOUNT_TIME, give or take, from the file's stream. */
  countTime: number = COUNT_TIME;
  recountTime: number = RECOUNT_TIME;
  counts = 0;
  /** Annex A and its carbons: the one in use is `list`. */
  lists: Item[] = [];
  listIndex = 0;
  /** The boat the party is searching (1 to 12). */
  boat = 1;
  /** Boats she will skip at her next call (a rung of the ladder each). */
  pendingSkips = 0;
  /** Times the list went in the river. */
  listDrowned = 0;
  /** Dunayev has gone for a carbon; and how many times he has been sent. */
  carbonOut = false;
  carbonsSent = 0;
  private carbonSince = 0;
  /** The ladder topped out: straight to boat nine. */
  lockdown = false;
  /** The Wing is out of its net; and its mob, while it lasts. */
  wingFree = false;
  wing: WingGull[] = [];
  private mobLeft = 0;
  /** The clock is on the HUD (she has been tagged: the list is read). */
  clockShown = false;
  wake!: WakeTrack;
  /** The set piece: armed (boat nine called), started (the party is there), and its clock. */
  pieceArmed = false;
  /** (W-10) Mother has said the skipper's name, as he is taken: the turn (the list in her handwriting) waits for it. */
  named = false;
  pieceStarted = false;
  pieceT = 0;
  private armedAt = 0;
  /** The tin went up to the College in the set piece. */
  tinTaken = false;
  private hurry = false;
  /** (ninth) The tin was home before the party reached her: the set piece's short form. */
  private times: PieceTimes = PIECE;
  private arrived = -1;
  /** Her round, as given to her (the same array, so that it can be told from any other routine). */
  private round: RoutineStep[] = [];
  /** Seconds from the start of her round (at her post) to her call. */
  private toCall = 0;
  private nextCall = 0;
  private walkPath: { e: number; n: number }[] = [];
  private stuck = 0;
  private readonly drowned = new Set<Item>();
  /** The list is falling to the river and she has been kept from calling it a theft on that account alone. */
  private heldOff = false;

  constructor(private readonly m: Mission3) {
    this.setup();
  }

  get list(): Item {
    return this.lists[this.listIndex]!;
  }

  private g(p: { e: number; n: number }): number {
    return standOn(this.m.world, p.e, p.n);
  }

  // ------------------------------------------------------------------ the cast

  private setup(): void {
    const m = this.m;
    const W = m.world;
    if (m.sitting === 2) this.boat = SECOND_BOAT;
    // Annex A, and two carbons that are at the College until they are sent for.
    const bo = M3.bollard;
    const top = this.g(bo) + 0.61;
    for (let i = 0; i < 3; i++) {
      const it = m.addItem('annex', v3(bo.e, bo.n, top), 0.3, 'Lt Voronova’s clipboard');
      it.take();
      this.lists.push(it);
    }

    // Lt Voronova at the top of the steps: her round is the clock.
    const v = new Guard('voronova', 'Lt Voronova', m, m.rng);
    v.style = 'officer';
    v.label = 'the Adjutant';
    v.viewRange = 20;
    v.fovDeg = 110;
    v.canThrow = false;
    v.walkSpeed = 1.8;
    v.area = { eMin: -291, eMax: -284, nMin: 376, nMax: 390 };
    this.round = this.listRound();
    v.routine = this.round;
    this.toCall = this.roundToCall();
    v.routineText = v.routineLabels().join(' · ');
    v.lines = guardLines(pool('m3', 'voronova'));
    this.voronova = m.addGuard(v);
    v.guardedItem = this.list;
    v.postStep = READS;

    // The search party: Dunayev, Kulik and Lapin, on the mud at boat one. (Osipov stands by number nine: below.)
    const names: [string, string][] = [
      ['corporal', 'Cpl. Dunayev'],
      ['kulik', 'Pte. Kulik'],
      ['lapin', 'Pte. Lapin'],
    ];
    names.forEach(([id, name], role) => {
      const s = new Guard(id, name, m, m.rng);
      s.label = 'the search party';
      s.viewRange = 14;
      s.fovDeg = 100;
      s.walkSpeed = 1.3;
      s.runSpeed = 2.8;
      s.area = { eMin: -336, eMax: -284, nMin: 360, nMax: 418 };
      s.groundOverride = (e, n) => this.partyGround(s, e, n);
      s.routine = this.searchRound(this.boat, PARTY_ROLES[role]!);
      s.routineText = s.routineLabels().join(' · ');
      if (id === 'corporal') s.lines = { ...s.lines, ...guardLines(pool('m3', 'dunayev')) };
      else if (id === 'kulik') s.lines = { ...s.lines, ...guardLines(pool('m3', 'kulik')) };
      this.party.push(m.addGuard(s));
    });
    this.corporal = this.party[0]!;
    this.nextCall = this.untilCall();
    this.osipov = m.addGuard(this.sentry());

    // The Wing, under the net on the hotel roof.
    const hn = M3.hotelNet;
    const target = () => this.mobCentre();
    const slots = [
      { x: -1.6, y: 0.4, z: 0 },
      { x: 1.6, y: 0.8, z: 1.2 },
      { x: -1.2, y: 1.4, z: 2.4 },
      { x: 1.2, y: 0.2, z: 3.6 },
    ];
    const at = [
      { e: hn.e + 2, n: hn.n - 4 },
      { e: hn.e + 4, n: hn.n - 0.5 },
      { e: hn.e, n: hn.n + 2.5 },
      { e: hn.e + 2.5, n: hn.n + 4.5 },
    ];
    ['Gristle', 'Mrs Wimbush', 'Old Nelson', 'The Padre'].forEach((name, i) => {
      const p = at[i]!;
      const w = new WingGull(name, v3(p.e, p.n, W.cellTop(p.e, p.n) + 0.25), slots[i]!, m.rng, target);
      this.wing.push(w);
      m.allies.push(w);
    });

    this.addGulls();
  }

  /**
   * The Boat Float's gulls. Knots feeding on the mud where the tower can see (the company that is read first), one
   * in the dead ground by the west wall, loafers on the Embankment rail, circlers, a squabble on a flat roof above the
   * South Embankment (M3.squabble), and two after a crabber working the channel.
   */
  private addGulls(): void {
    const m = this.m;
    const W = m.world;
    const f = m.flock;
    const wl = W.waterLevel;
    const mud = (e: number, n: number) => standOn(W, e, n);
    const knot = (e: number, n: number, k: number, reach: number) => {
      for (let i = 0; i < k; i++) f.addBeggar(v3(e, n, mud(e, n)), reach, mud);
    };
    // In the gap beside the Dorothy May, the strip of mud the tower's glass reaches between the hulls.
    knot(-313.6, 392.6, 3, 1.2);
    // Between the north row and the wall, and in the dead ground of the west rows.
    knot(-307.5, 410.5, 3, 2);
    knot(-321.5, 386.5, 2, 1.2);
    const rail = M3.rail.e + 0.9;
    f.addLoafer(v3(rail, 352, W.cellTop(rail, 352)), 0.3, true);
    f.addLoafer(v3(rail, 355.5, W.cellTop(rail, 355.5)), 2.6, true);
    f.addCircler(v3(-316, 396, wl + 24), 14, true);
    f.addCircler(v3(-262, 360, wl + 20), 16, false);
    const sq = M3.squabble;
    f.addSquabble(v3(sq.e, sq.n, W.cellTop(sq.e, sq.n)), PI / 2, (e, n) => W.cellTop(e, n));
    this.wake = new WakeTrack(v3(-236, 250, wl), v3(-232, 430, wl), 1.8, 0.45);
    f.addFollower(() => this.wake);
    f.addFollower(() => this.wake);
  }

  /**
   * (middles) Pte Osipov, standing by number nine: on the mud off her port quarter, his eyes on her afterdeck (the
   * skipper, and his pot). He has nothing else to do, which is why he is the man sent for the carbon.
   */
  private sentry(): Guard {
    const m = this.m;
    const s = new Guard('osipov', 'Pte. Osipov', m, m.rng);
    s.label = 'standing by number nine';
    s.viewRange = 14;
    s.fovDeg = 100;
    s.walkSpeed = 1.3;
    s.runSpeed = 2.8;
    s.area = { eMin: -336, eMax: -284, nMin: 360, nMax: 418 };
    s.groundOverride = (e, n) => this.partyGround(s, e, n);
    s.routine = [this.standBy()];
    s.routineText = s.routineLabels().join(' · ');
    s.lines = { ...s.lines, ...guardLines(pool('m3', 'osipov')) };
    return s;
  }

  /** Where Osipov stands by the Dorothy May, facing her pot. */
  standBy(): RoutineStep {
    const at = this.osipovSpot();
    const pot = this.m.potAt;
    return { ...at, yaw: Math.atan2(pot.e - at.e, pot.n - at.n), wait: 600, anim: 'idle', label: 'stands by number nine, his eyes on her pot', watch: true };
  }

  osipovSpot(): { e: number; n: number } {
    const b = ANNEX_A[DOROTHY - 1]!;
    const fe = Math.sin(b.yaw);
    const fn = Math.cos(b.yaw);
    const { along, across } = OSIPOV_AT;
    return { e: b.e + fe * along + fn * across, n: b.n + fn * along - fe * across };
  }

  /** Osipov is at his post by number nine (not sent off, not counting, not shooing). */
  osipovStandsBy(): boolean {
    const o = this.osipov;
    return !this.pieceArmed && (o.state === GuardState.Routine || o.state === GuardState.Return || o.state === GuardState.Suspicious || o.state === GuardState.Investigate);
  }

  /**
   * (middles) A long call was given at `at`. If Osipov heard it, and is standing by, and has not counted lately, he
   * turns his back on the boat and counts the gulls in the air, for the memorandum: twice, since "several" is not a
   * number. Returns whether he is counting.
   */
  heardCall(at: V3): boolean {
    const o = this.osipov;
    const m = this.m;
    if (this.pieceArmed || o.offDuty) return false;
    if (Math.hypot(o.pos.e - at.e, o.pos.n - at.n, o.pos.h - at.h) > COUNT_HEARS) return false;
    if (o.state !== GuardState.Routine && o.state !== GuardState.Return) return false;
    // (sitting) He is not to count them. He hears it, says so, and keeps his eyes where they are.
    if (m.sitting === 2) {
      // (The glance every man gives a call goes to the pot instead: two seconds with his eye off it were enough for a gull
      // that called from the wheelhouse.)
      o.glance(m.potAt);
      if (m.elapsed - this.countedAt < 8) return false;
      o.say(secondBark('m3', 'osipov', 'count', this.countedAt > 0 ? 1 : 0), 3);
      this.countedAt = m.elapsed;
      m.beatOnce('m3.second.no_count');
      return false;
    }
    const lines = pool('m3', 'osipov').extra!;
    if (m.elapsed - this.countedAt < COUNT_AGAIN) {
      o.say(lines['counted']![0]!, 2.4);
      return false;
    }
    this.countedAt = m.elapsed;
    this.counts++;
    // His back to the boat, his eyes on the sky over the Boat Float.
    const pot = m.potAt;
    const away = Math.atan2(o.pos.e - pot.e, o.pos.n - pot.n);
    o.distractions['count'] = [
      { yaw: away, anim: 'look_up', wait: this.countTime, busy: true, say: lines['count']![0] },
      { yaw: away, anim: 'look_up', wait: this.recountTime, busy: true, say: lines['count']![1] },
    ];
    o.startDistraction('count');
    return true;
  }

  /** (middles) The tower has seen something shiny: Sorokin sends the man standing by number nine to look at it. */
  sendToShiny(at: V3): void {
    const o = this.osipov;
    if (!this.osipovStandsBy() || o.state !== GuardState.Routine) return;
    const look = Math.atan2(at.e - -306, at.n - LANE_N);
    o.distractions['shiny'] = [
      { e: o.pos.e, n: LANE_N, speed: 1.2 },
      { e: -306, n: LANE_N, speed: 1.2 },
      { yaw: look, anim: 'look_up', wait: 7, busy: true, say: pool('m3', 'osipov').extra!['shiny']![0] },
      { e: o.pos.e, n: LANE_N, speed: 1 },
    ];
    o.startDistraction('shiny');
  }

  /** Where a member of the party stands: the deck of a boat he is aboard, else the mud (or the quay). */
  private partyGround(s: Guard, e: number, n: number): number {
    for (const b of ANNEX_A) {
      const fe = Math.sin(b.yaw);
      const fn = Math.cos(b.yaw);
      const de = e - b.e;
      const dn = n - b.n;
      const along = de * fe + dn * fn;
      const across = de * fn - dn * fe;
      if (Math.abs(along) < 4.6 && Math.abs(across) < 1.5) return this.m.boatDeck(b);
    }
    const sink = s === this.corporal ? this.stuck : 0;
    return this.g({ e, n }) - sink;
  }

  /** Voronova's round: one boat. */
  private listRound(): RoutineStep[] {
    const P = M3.post;
    const B = M3.bollard;
    const S = { e: B.e + 0.75, n: B.n - 0.6 };
    const E = M3.edge;
    const toBollard = Math.atan2(B.e - S.e, B.n - S.n);
    const walk = (a: { e: number; n: number }, b: { e: number; n: number }) => Math.hypot(a.e - b.e, a.n - b.n) / 1.8;
    const rest = 7 + 12 + 3 + walk(P, S) + walk(S, E) + walk(E, S) + walk(S, P);
    return [
      { ...P, yaw: WEST, wait: CYCLE - rest, anim: 'read', label: 'reads the list', watch: true },
      { ...S, yaw: toBollard, wait: 7, anim: 'read', label: 'writes on the bollard', watch: true },
      { ...E, yaw: WEST, wait: 12, anim: 'point', label: 'calls the next boat', tell: { before: 1.6, say: 'Proceed.' } },
      { ...S, yaw: toBollard, wait: 3, anim: 'idle', label: 'takes up the list', watch: true },
    ];
  }

  /** A searcher's round at a boat: where he stands for each part of it depends on his place in the party. */
  private searchRound(k: number, role: number): RoutineStep[] {
    const b = ANNEX_A[k - 1]!;
    const fe = Math.sin(b.yaw);
    const fn = Math.cos(b.yaw);
    // Ahead along the bow, and to starboard.
    const at = (along: number, across: number) => ({ e: b.e + fe * along + fn * across, n: b.n + fn * along - fe * across });
    const face = (p: { e: number; n: number }) => Math.atan2(b.e - p.e, b.n - p.n);
    const dl = (key: 'calm' | 'search') => {
      const lines = key === 'calm' ? pool('m3', 'dunayev').calm : barks('m3', 'dunayev', 'search');
      return lines[(k * 3 + role) % lines.length];
    };
    switch (role) {
      case 0: {
        // On her starboard quarter, in the gap between the hulls (the rows lie too close to stand astern).
        const astern = at(-4.2, 2.6);
        const side = at(0, -2.7);
        return [
          { ...astern, yaw: face(astern), wait: 7, anim: 'read', label: `boat ${k}: name of vessel`, say: dl('calm') },
          { ...side, yaw: face(side), wait: 6, anim: 'look_around', label: 'knocks on the hull', say: dl('search') },
          { ...astern, yaw: face(astern), wait: 5, anim: 'read', label: 'writes it down' },
        ];
      }
      case 1: {
        const aft = at(-2.6, 0.3);
        const fwd = at(0.4, -0.4);
        return [
          { ...aft, yaw: b.yaw, wait: 8, anim: 'scrub', label: `boat ${k}: aboard, lockers` },
          { ...fwd, yaw: b.yaw, wait: 6, anim: 'look_around', label: 'the wheelhouse' },
        ];
      }
      case 2: {
        const port = at(1.5, -2.6);
        return [
          { ...port, yaw: face(port), wait: 6, anim: 'look_around', label: `boat ${k}: port side` },
          { ...at(-2.5, -2.6), yaw: face(at(-2.5, -2.6)), wait: 6, anim: 'scrub', label: 'under the turn of her' },
        ];
      }
      default: {
        const stbd = at(2.6, 2.7);
        return [
          { ...stbd, yaw: face(stbd), wait: 7, anim: 'scrub', label: `boat ${k}: starboard side` },
          { ...at(0.6, 2.7), yaw: face(at(0.6, 2.7)), wait: 5, anim: 'look_around', label: 'knocks on the hull' },
        ];
      }
    }
  }

  // ------------------------------------------------------------------ the clock

  /** Put the list's clock on the HUD (the list has been read). */
  showClock(): void {
    this.clockShown = true;
    this.updateDeadline();
  }

  private walk(i: number): number {
    const steps = this.round;
    const a = steps[(i + steps.length - 1) % steps.length]!;
    const b = steps[i]!;
    return Math.hypot(a.e - b.e, a.n - b.n) / (this.voronova?.walkSpeed ?? 1.8);
  }

  /** From the start of her round, at her post, to the call. */
  private roundToCall(): number {
    let t = this.round[READS]!.wait ?? 0;
    for (let i = READS + 1; i <= CALLS; i++) t += this.walk(i) + (i < CALLS ? (this.round[i]!.wait ?? 0) : 0);
    return t;
  }

  /** Seconds until her next call, from where she is in her round now. */
  private untilCall(): number {
    const v = this.voronova;
    const m = this.m;
    if (this.pieceArmed) return 0;
    if (this.carbonOut) return Math.max(CARBON_TIME - (m.elapsed - this.carbonSince), 0) + this.walk(READS) + this.toCall;
    if (v.routine !== this.round || v.routineStep < 0) return Math.max(this.nextCall - m.elapsed, 1);
    const steps = this.round;
    let t = v.stepTimeLeft;
    let i = v.routineStep;
    for (let k = 0; k < steps.length; k++) {
      i = (i + 1) % steps.length;
      if (i === CALLS) return t + this.walk(i);
      t += this.walk(i) + (steps[i]!.wait ?? 0);
    }
    return t;
  }

  /** Seconds until the party reaches the Dorothy May, as it stands. */
  etaNine(): number {
    if (this.pieceArmed) return 0;
    const calls = Math.max(DOROTHY - this.boat - this.pendingSkips, 1);
    return this.untilCall() + (calls - 1) * CYCLE;
  }

  private updateDeadline(): void {
    const m = this.m;
    if (!this.clockShown || this.pieceArmed) {
      if (this.pieceArmed) m.deadline = undefined;
      return;
    }
    const at = m.elapsed + this.etaNine();
    // The town's clock when they get there: 13.05 plus the operation's time.
    const mins = 5 + Math.round(at / 60);
    m.deadline = { label: m.clockLabel(Math.min(this.boat, DOROTHY)), clock: `13.${String(mins).padStart(2, '0')}`, at };
  }

  // ------------------------------------------------------------------ each step

  tick(dt: number): void {
    const m = this.m;
    this.wake.update(dt, m.world.waterLevel);
    this.tickRound();
    this.tickMob(dt);
    this.tickPiece(dt);
    // The Wing: still under their net, or out and about (they do not bomb; they mob).
    for (const a of this.wing) {
      if (!this.wingFree) a.pos = { ...a.roost };
      else a.update(dt, m.gull, () => undefined);
    }
    // The list in the river: she does not call it a theft (if she has not already), and sends for the carbon.
    const L = this.list;
    // (the lead, 24 Dec 2026) Let go over the river it is the river's from that moment: she once looked round 0.05 s
    // before the splash and called a theft of a paper already on its way in (the pilot's drop takes 12.3 s of her
    // 12 s turn, and which side of the splash she looked on was luck). Caught again, or down on a deck, it is hers
    // to miss as before.
    const goingIn = L.state === ItemState.Loose && !L.onWater && L.vel.h < 0 && m.world.isWater(L.pos.e, L.pos.n);
    if (goingIn && !this.voronova.discoveredTheft) {
      this.voronova.discoveredTheft = true;
      this.heldOff = true;
    } else if (this.heldOff && !goingIn) {
      this.heldOff = false;
      if (!(L.state === ItemState.Loose && L.onWater)) this.voronova.discoveredTheft = false;
    }
    if (L.state === ItemState.Loose && L.onWater && !this.drowned.has(L)) {
      this.drowned.add(L);
      this.voronova.discoveredTheft = true;
      this.listDrowned++;
      m.beatOnce('m3.list_gone');
      m.toast(barks('m3', 'voronova', 'carbon')[0]!, 'good');
    }
    this.nextCall = m.elapsed + this.untilCall();
    this.updateDeadline();
  }

  /** Her round: what she does on arriving at each step. */
  private tickRound(): void {
    const v = this.voronova;
    if (v.routineStep < 0 || !v.atStep) return;
    if (v.routineStep === this.arrived) return;
    this.arrived = v.routineStep;
    const L = this.list;
    switch (v.routineStep) {
      case WRITES:
        // The list goes on the bollard while she writes the tick.
        if (L.state === ItemState.Taken) L.placeHome();
        break;
      case CALLS:
        this.call();
        break;
      case TAKES:
        if (L.state === ItemState.Placed) L.take();
        else if (!this.carbonOut) this.sendForCarbon();
        break;
      case READS:
        break;
    }
  }

  /** She calls the next boat on the list (or the one after, if she is skipping). */
  private call(): void {
    if (this.pieceArmed || this.carbonOut) return;
    const skipped = this.pendingSkips;
    let next = this.boat + 1 + skipped;
    this.pendingSkips = 0;
    if (this.boat < DOROTHY && next > DOROTHY) next = DOROTHY;
    this.moveTo(next);
    const b = ANNEX_A[next - 1];
    if (!b) return;
    const name = titleCase(b.name);
    this.voronova.say(skipped > 0 ? `Boat ${next}, the ${name}. Leave the others. Proceed.` : `Boat ${next}, the ${name}. Proceed.`, 3.2);
  }

  /** The party moves on to boat `k`. */
  private moveTo(k: number): void {
    const m = this.m;
    this.boat = Math.min(k, ANNEX_A.length);
    if (this.boat === 7) m.beatOnce('m3.boat_seven');
    if (this.boat === 8) m.beatOnce('m3.boat_eight');
    if (this.boat >= DOROTHY && !this.pieceArmed) {
      this.armPiece();
      return;
    }
    this.party.forEach((s, i) => s.setRoutine(this.searchRound(this.boat, PARTY_ROLES[i]!)));
    if (this.clockShown) m.toast(m.listToast(this.boat), 'info');
  }

  /** The list is gone: Dunayev goes to the College for the carbon, and the list waits for him. */
  private sendForCarbon(): void {
    const m = this.m;
    // (middles) The man with nothing to do goes: Osipov, standing by number nine.
    const c = this.osipov;
    this.voronova.say(barks('m3', 'voronova', 'carbon')[0]!, 3.4);
    if (this.listIndex >= this.lists.length - 1) return;
    this.carbonOut = true;
    this.carbonsSent++;
    this.carbonSince = m.elapsed;
    // The search stops: she waits at her post until it comes.
    this.voronova.setRoutine([{ ...M3.post, yaw: WEST, wait: 600, anim: 'idle', label: 'waits for the carbon' }]);
    const C = M3.college;
    const out: DistractionStep[] = [
      { e: c.pos.e, n: LANE_N, speed: 2 },
      { e: -300, n: LANE_N, speed: 2 },
      { e: -293.6, n: 381, speed: 2 },
      { e: -289.6, n: 379.4, speed: 2 },
      { e: -289, n: 366, speed: 2 },
      { e: -330, n: 363.5, speed: 2 },
      { e: C.e, n: C.n, speed: 2, wait: 9, busy: true },
      { e: -330, n: 363.5, speed: 2 },
      { e: -289, n: 366, speed: 2 },
      {
        e: M3.post.e - 0.4,
        n: M3.post.n - 1.6,
        speed: 2,
        wait: 1.5,
        anim: 'idle',
        then: () => this.carbonArrives(),
      },
      // And back down to number nine (his routine takes him the last of the way).
      { e: -293.6, n: 381, speed: 1.4 },
      { e: -300, n: LANE_N, speed: 1.4 },
      { e: this.osipovSpot().e, n: LANE_N, speed: 1.4 },
    ];
    c.distractions['carbon'] = out;
    c.startDistraction('carbon');
    c.say(pool('m3', 'osipov').extra!['carbon']![0]!, 2.5);
  }

  private carbonArrives(): void {
    if (!this.carbonOut) return;
    this.carbonOut = false;
    this.listIndex = Math.min(this.listIndex + 1, this.lists.length - 1);
    const L = this.list;
    L.take();
    const v = this.voronova;
    v.guardedItem = L;
    v.discoveredTheft = false;
    v.say(pool('m3', 'voronova').afterwards[0]!, 3);
    this.arrived = -1;
    if (!this.pieceArmed) v.setRoutine(this.round);
  }

  // ------------------------------------------------------------------ the alert ladder

  onAlertLevel(level: AlertLevelId, prev: AlertLevelId): void {
    if (level <= prev || this.pieceArmed) return;
    this.pendingSkips += level - prev;
    if (level >= AlertLevel.Searching) this.voronova.say(pool('m3', 'voronova').suspicious[2]!, 3);
  }

  /** Lockdown: straight to boat nine, at a run. */
  onAlertTop(): void {
    if (this.pieceArmed) return;
    this.lockdown = true;
    this.voronova.say(pool('m3', 'voronova').alarmed[0]!, 3.5);
    this.hurry = true;
    this.moveTo(DOROTHY);
  }

  // ------------------------------------------------------------------ the Wing

  /** Where the Wing mob: over the search party. */
  mobCentre(): V3 {
    const c = this.corporal.pos;
    return v3(c.e, c.n, c.h + 1.6);
  }

  freeTheWing(): void {
    if (this.wingFree) return;
    const m = this.m;
    this.wingFree = true;
    this.mobLeft = MOB_TIME;
    for (const w of this.wing) w.mob = MOB_TIME + 4;
    m.beat('m3.wing_free');
    m.sfx('flock', undefined, 0);
    m.after(5, () => m.beatOnce('m3.nelson'));
    // Everybody looks up: the party and the Adjutant stop to shoo, the Colonel shouts, and the tower watches.
    const at = this.mobCentre();
    for (const s of [...this.party, this.osipov, this.voronova]) {
      if (s.state === GuardState.Distracted) continue;
      s.distractions['mob'] = [{ anim: s === this.voronova ? 'point' : 'shoo', wait: MOB_TIME, busy: true, say: s === this.voronova ? pool('m3', 'voronova').alarmed[1] : undefined }];
      s.startDistraction('mob');
    }
    m.spotter.hold(at, MOB_TIME, 'the Wing');
    m.grushkov.speech = { text: pool('m3', 'grushkov').alarmed[1]!, t: 3.5 };
    m.grushkov.anim = 'outrage';
    // It is loud: the garrison will remember it.
    m.raiseAlert('script', 20);
  }

  private tickMob(dt: number): void {
    if (this.mobLeft <= 0) return;
    this.mobLeft -= dt;
    const c = this.mobCentre();
    if (this.m.spotter.holding?.why === 'commotion') this.m.spotter.holding.at = c;
    if (this.mobLeft <= 0) this.m.grushkov.anim = 'salute';
  }

  // ------------------------------------------------------------------ boat nine

  private armPiece(): void {
    const m = this.m;
    this.pieceArmed = true;
    this.armedAt = m.elapsed;
    m.deadline = undefined;
    this.party.forEach((s, role) => {
      if (s.state === GuardState.Distracted && s.distractionKind() === 'carbon') return;
      s.setRoutine(this.searchRound(DOROTHY, PARTY_ROLES[role]!));
      if (this.hurry) s.walkSpeed = m.delivered ? TIN_HOME.pace : 2.4;
    });
    if (m.tin.state === ItemState.Placed) this.voronova.say(pool('m3', 'voronova').suspicious[1]!, 3);
  }

  /** The Dorothy May's tin is home: the list jumps to her (they were going to get there). */
  onTinHome(): void {
    if (this.pieceArmed) return;
    this.hurry = true;
    this.m.after(TIN_HOME.call, () => {
      if (this.pieceArmed) return;
      this.voronova.say(`Boat ${DOROTHY}, the Dorothy May. Proceed.`, 3);
      this.moveTo(DOROTHY);
    });
  }

  pieceDone(): boolean {
    return this.pieceStarted && (this.pieceT >= PIECE_TIME || (this.m.delivered && this.named));
  }

  private tickPiece(dt: number): void {
    const m = this.m;
    if (!this.pieceArmed) return;
    const c = this.corporal;
    const spot = this.searchRound(DOROTHY, 0)[0]!;
    if (!this.pieceStarted) {
      const there = Math.hypot(c.pos.e - spot.e, c.pos.n - spot.n) < 1.2;
      if (there || m.elapsed - this.armedAt > (m.delivered ? TIN_HOME.wait : 22)) this.startPiece();
      return;
    }
    // (sitting) Snatched as they came, dropped, and put back in the pot by a soldier with the party at the boat: they have
    // it, and nobody is left to lift the lid. (the lead) In either sitting: the first came to this too, and then never
    // ended (tests/gull/m3putback.test.ts).
    if (!this.tinTaken && !m.delivered && m.outcome !== 'compromised' && m.tin.state === ItemState.Placed) this.takeTin(6);
    const t0 = this.pieceT;
    this.pieceT += dt;
    const at = (s: number) => t0 < s && this.pieceT >= s;
    const T = this.times;
    const sk = m.skipper;
    const dm = ANNEX_A[DOROTHY - 1]!;
    // He sinks.
    if (at(T.sinks)) {
      this.stuck = 0.5;
      c.distractions['stuck'] = [{ anim: 'flail', wait: T.stuck, busy: true, say: pool('m3', 'dunayev').alarmed[4] }];
      c.startDistraction('stuck');
      this.party[1]!.say(pool('m3', 'kulik').alarmed[0]!, 2.6);
    }
    // The skipper climbs down to him.
    if (this.pieceT >= T.down0 && this.pieceT < T.down1) {
      const k = (this.pieceT - T.down0) / (T.down1 - T.down0);
      const from = v3(dm.e - Math.sin(dm.yaw) * 1.2, dm.n - Math.cos(dm.yaw) * 1.2, m.deckH);
      const to = v3(c.pos.e + 0.7, c.pos.n + 0.5, this.g(c.pos));
      sk.pos = v3(from.e + (to.e - from.e) * k, from.n + (to.n - from.n) * k, from.h + (to.h - from.h) * k);
      sk.yaw = Math.atan2(to.e - from.e, to.n - from.n);
      sk.moving = true;
      sk.anim = 'idle';
    }
    // And pulls him out.
    if (at(T.down1)) {
      sk.moving = false;
      sk.anim = 'point';
      sk.yaw = Math.atan2(c.pos.e - sk.pos.e, c.pos.n - sk.pos.n);
    }
    if (at(T.out)) this.stuck = 0;
    // Where he stands, in the mud or out of it.
    if (this.pieceT < T.line) c.pos.h = this.partyGround(c, c.pos.e, c.pos.n);
    if (at(T.line)) m.beat('m3.taken', 1, 1);
    if (at(T.name)) {
      if (m.outcome === 'compromised') return;
      if (m.delivered || this.tinTaken || m.tin.state === ItemState.Held) m.beat('m3.taken', 2, 2);
      else m.beat('m3.taken', 2);
      this.named = true;
    }
    // Every gull in the Boat Float goes up at once.
    if (at(T.gulls)) {
      m.flock.scatter(v3(dm.e, dm.n, this.g(dm)), 34, 9);
      m.sfx('flock', undefined, -2);
    }
    // And he walks off across the mud with them, with his flask.
    if (at(T.walks)) {
      this.walkPath = [
        { e: -293.8, n: 381.4 },
        { e: -289.6, n: 379.6 },
        { e: -289, n: 365 },
        { e: -330, n: 363.2 },
        { e: M3.college.e, n: M3.college.n },
      ];
      sk.speech = { text: pool('m3', 'skipper').afterwards[1]!, t: 3 };
      [...this.party, this.osipov].forEach((s, i) => {
        if (s === this.osipov && s.state === GuardState.Distracted && s.distractionKind() === 'carbon') return;
        const steps: DistractionStep[] = this.walkPath.map((p) => ({ e: p.e + (i % 2 ? 0.8 : -0.6), n: p.n + 1.2 + i * 0.9, speed: 0.9 }));
        steps.push({ anim: 'idle', wait: 600, busy: true });
        s.distractions['escort'] = steps;
        s.startDistraction('escort');
      });
    }
    if (this.walkPath.length && this.pieceT >= T.walks) {
      const to = this.walkPath[0]!;
      const de = to.e - sk.pos.e;
      const dn = to.n - sk.pos.n;
      const d = Math.hypot(de, dn);
      if (d < 0.2) this.walkPath.shift();
      else {
        const s = Math.min(d, 1.15 * dt);
        sk.pos = v3(sk.pos.e + (de / d) * s, sk.pos.n + (dn / d) * s, this.g({ e: sk.pos.e + (de / d) * s, n: sk.pos.n + (dn / d) * s }));
        sk.yaw = Math.atan2(de, dn);
        sk.moving = true;
        sk.anim = 'idle';
        sk.phase += dt * 4;
      }
    } else if (this.pieceT >= T.walks) sk.moving = false;
    if (at(PIECE_TIME)) {
      // The Adjutant notes the time, and the search goes on without them.
      const v = this.voronova;
      v.setRoutine([{ ...M3.post, yaw: WEST, wait: 30, anim: 'read', label: 'notes the time' }]);
      v.say(pool('m3', 'voronova').afterwards[1]!, 3.4);
    }
  }

  private startPiece(): void {
    const m = this.m;
    this.pieceStarted = true;
    this.pieceT = 0;
    if (m.delivered) this.times = PIECE_HOME;
    m.beat('m3.taken', 0, 0);
    // The tin, if it is still in the pot, goes up to the College under the Adjutant's arm.
    if (m.tin.state === ItemState.Placed) this.takeTin(PIECE_TIME + 2);
  }

  /** The Adjutant has the tin: the file is lost, and its sheet follows in `after` seconds. */
  private takeTin(after: number): void {
    const m = this.m;
    this.tinTaken = true;
    m.tin.locked = true;
    m.tin.take();
    this.voronova.say(pool('m3', 'voronova').alarmed[2]!, 3);
    m.after(3, () => m.beat('m3.compromised'));
    m.compromise(after);
  }

  // ------------------------------------------------------------------ the review, when it went wrong

  compromisedDebrief(): string {
    if (this.m.sitting === 2) return secondOf('m3')!.debrief.compromised;
    return M3_STORY.debrief.compromised;
  }

  compromisedRemarks(): string[] {
    // (The standing 'Always.' remarks are the end of the file's: awards.ts.)
    const r: string[] = [];
    if (this.m.readByTower) r.push(remark('m3', 'The ring was read.'));
    return r;
  }
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
