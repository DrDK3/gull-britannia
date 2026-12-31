/**
 * The cruiser Protokol's lane and her guns' rule (cruiser.ts): the store lighters off her port side, the two boat
 * booms, the whaler and the painters' stage between them, and which of her guns bear on a gull, and when. Two missions
 * are flown here: File 7 (m7.ts, whose head comment tells the rule) and the exercise after File 2 (exercise.ts). One
 * copy, so that what the exercise teaches is what the file asks: a change here is a change to both.
 *
 * What the guns do to the gull is here (the tumble, the shove, the breath); what anybody says or files about it is the
 * mission's own, through the hooks (`onSeen`, `onOpenFire`, `onCeased`, `onChalked`, `onNear`, `onSight`).
 */
import { CRUISER, HALF_LENGTH, MOUNT37, MOUNTS_37, cruiserAt, deckAt, deckHalfAt, inCruiser } from './cruiser';
import { Mode } from './gull';
import { Mission, type Npc, type Prop, type WatchCue } from './mission';
import { v3, type V3 } from './world';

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
/**
 * The lee of her side: flying under it, a gull has all its breath back in this many seconds (gull.ts `breath`), however
 * hard it is working. A rule of this file, not the bird's: the climb at the ladder is 10 m in 30, which a gull out of
 * breath cannot make (5 m), and one that held its wingbeat all the way in over her bows arrives with none.
 */
export const LEE_BREATH_S = 4;
/** The opening of the mark's gate: this far ahead of her stem the marker first leads (m). */
export const GATE_AHEAD_M = 190;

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

/** Where the gull is to her guns. */
export type Sight = 'far' | 'sitting' | 'ahead' | 'under' | 'seen';

/** How far ahead of the cruiser's stem the Dorothy May lies (m), and how far to port of her line. */
export const DOROTHY_AHEAD_M = 300;
const DOROTHY_AT = cruiserAt(-20, -(HALF_LENGTH + DOROTHY_AHEAD_M));

/**
 * Where the Dorothy May lies for both: at anchor between the castles, dead ahead of the cruiser and head to the ebb as
 * she is: the one bearing on which no gun bears, and beyond their range. Mr Tozer chose it.
 */
export const LANE_DOROTHY = { e: DOROTHY_AT.e, n: DOROTHY_AT.n, yaw: CRUISER.heading - 2 * Math.PI + 0.06 } as const;

/** What the guns have done: bursts fired, bursts that chalked the gull, near misses, and times they opened fire. */
export interface GunTally {
  bursts: number;
  chalked: number;
  near: number;
  lays: number;
}

export abstract class GunLane extends Mission {
  /** How the guns have the gull now, and for how long they have had it in sight (s). */
  sight: Sight = 'far';
  seenFor = 0;
  protected unseenFor = 9;
  private nextBurst = 0;
  /** Bursts on their way: when and where each goes off. */
  private readonly bursts: { at: number; to: V3 }[] = [];
  abstract readonly tally: GunTally;
  /** Her people, laid out by the mission. */
  protected readonly sailors: Npc[] = [];

  // ------------------------------------------------------------------ what the mission says of it

  /** The guns are finished with this gull. */
  protected abstract gunsDone(): boolean;
  /** A burst already in the air does nothing any more. */
  protected puffIsNothing(): boolean {
    return this.gunsDone();
  }
  /** The guns have the gull in sight, from none (`from`: the mount that will fire). */
  protected onSeen(from: V3): void {
    this.sfx('whistle', from, -5, 1.25);
  }
  protected onOpenFire(): void {}
  /** They had it long enough to fire and have lost it. */
  protected onCeased(): void {}
  /** A burst has chalked the gull (it is tumbling, and out of breath). */
  protected onChalked(): void {}
  protected onNear(): void {}
  /** Every step, once the sight is known. */
  protected onSight(): void {}
  /** The lay now (s). */
  layNow(): number {
    return GUNS.lay;
  }

  // ------------------------------------------------------------------ places

  /** A point of her frame (x to starboard, z aft, y over the water) in the world. */
  at(x: number, z: number, y: number): V3 {
    const p = cruiserAt(x, z);
    return v3(p.e, p.n, this.world.waterLevel + y);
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

  // ------------------------------------------------------------------ laid out

  /** The Dorothy May at her anchor, her pot, and the perch on her wheelhouse, looking at the gate. */
  protected layDorothy(name: string, hint: string): { house: V3; aft: (d: number, side?: number) => V3; toShip: number } {
    const wl = this.world.waterLevel;
    const dm = LANE_DOROTHY;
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
    this.addPerch('dorothy:wheelhouse', house, name, hint, this.gate());
    const toShip = Math.atan2(CRUISER.e - dm.e, CRUISER.n - dm.n);
    return { house, aft, toShip };
  }

  /** The lighters, the booms, the whaler, the painters on their stage and the ladder, all along her port side. */
  protected layLane(): void {
    const wl = this.world.waterLevel;
    const H = CRUISER.heading;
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
  }

  protected sailor(id: string, pos: V3, yaw: number, anim: string, phase: number, style: Npc['style'] = 'sailor'): Npc {
    const n: Npc = { id, style, pos, yaw, anim, headYaw: 0, headPitch: 0, phase, moving: false };
    this.npcs.push(n);
    this.sailors.push(n);
    return n;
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

  protected tickGuns(dt: number): void {
    const g = this.gull;
    const m = this.elapsed;
    const flying = g.mode === Mode.Air || g.mode === Mode.Snap;
    this.sight = this.gunsDone() ? 'far' : !flying ? (this.sightOf(g.pos) === 'far' ? 'far' : 'sitting') : this.sightOf(g.pos);
    if (this.sight === 'seen') {
      if (this.seenFor === 0) this.onSeen(this.mountFor(g.pos));
      this.seenFor += dt;
      this.unseenFor = 0;
      const lay = this.layNow();
      if (this.seenFor >= lay && m >= this.nextBurst) {
        if (this.nextBurst < m - GUNS.reload * 2) {
          this.tally.lays++;
          this.stats.spotted++;
          this.onOpenFire();
        }
        this.fire(Math.max(0, this.seenFor - lay));
        this.nextBurst = m + GUNS.reload;
      }
    } else {
      this.unseenFor += dt;
      if (this.unseenFor > GUNS.forget) {
        if (this.seenFor >= GUNS.lay) this.onCeased();
        this.seenFor = 0;
      }
    }
    this.onSight();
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
    if (this.puffIsNothing() || g.mode === Mode.Tumble) return;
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
      this.onChalked();
    } else if (miss <= GUNS.whizz) {
      this.tally.near++;
      g.shove(v3(away.e * GUNS.push, away.n * GUNS.push, -0.6));
      this.sfx('squawk', g.pos, -6, 1.3);
      this.onNear();
    }
  }

  /** In the lane: between her side and the lighters, below her deck (her frame). */
  inLane(p: V3 = this.gull.pos): boolean {
    const { x, z } = inCruiser(p.e, p.n);
    const y = p.h - this.world.waterLevel;
    return x < 0 && -x > deckHalfAt(Math.max(-HALF_LENGTH, Math.min(HALF_LENGTH, z))) - 0.5 && -x < LIGHTER_IN + 0.5 && z >= LIGHTERS[0]!.z0 && z <= LIGHTERS[2]!.z1 && y < deckAt(z);
  }

  /** What the plate says of the guns: how the gull stands to them, and how long before the chalk. */
  protected gunCue(): WatchCue | undefined {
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

  /** Bursts still in the air never go off. */
  protected callOffBursts(): void {
    this.bursts.length = 0;
  }

  /** The lee of her side: flying under it the breath comes back (LEE_BREATH_S). */
  protected leeBreath(dt: number): void {
    const g = this.gull;
    if ((g.mode === Mode.Air || g.mode === Mode.Snap) && this.sight === 'under') g.breath = Math.min(1, g.breath + dt / LEE_BREATH_S);
  }
}
