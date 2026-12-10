/**
 * Round "movers": the boats on swinging moorings swing with the stream (src/gull/game/movers.ts). Each lies head to
 * the stream with her bow a chain's length from her buoy, and turns about the buoy as the stream turns: slowly, each
 * at her own pace (a heavy boat lags a light one), and not at all in the slack, when she keeps the way she lay. Her
 * solids swing with her, and a gull standing on her deck turns with her.
 *
 * Where she lies is read from the baked list (collision.json `scenery`, kind 'moorings'): her buoy, her ebb pose and
 * her flood pose (src/gull/view/heightCapture.ts sceneryLists, from src/gull/view/river1967.ts mooredPoses). The ebb
 * pose gives her length of chain and the line of the stream there; the stream itself, as a function of the movers'
 * clock and the place, is the driver's input (the controller gives SailSim's tidal stream; a test gives its own).
 * Boats on trots (the harbour's, from Dart Haven to the Higher Ferry: src/sim/env/trots.ts, the owner's choice of
 * 17 Nov 2026) are made fast bow and stern and do not swing; with the play in their lines they surge a little along
 * their row with the stream (up to SURGE_M) and sheer a few degrees (up to SHEER), each her own way. At slack water
 * each lies where the bake put her. Boats in berths are fixed scenery (`fixedPart`).
 *
 * This replaces `lieOf` (one lie for a whole file): a file that starts at the turn of the tide now sees the boats
 * swing in it.
 */
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { shapeFromData, type SceneryList, type SceneryThing } from './scenery';

/** How far a boat on a trot surges along her row in a full stream (m), and how far she sheers (rad), at TROT_FULL_MS. */
export const SURGE_M = 0.7;
export const SHEER = (4 * Math.PI) / 180;
const TROT_FULL_MS = 0.5;
/** Below this the stream is slack (m/s): a boat keeps the way she lies. */
export const SLACK_MS = 0.06;
/** How long a boat takes to come round to a new stream (s, the time constant): from her own number, in this range. */
export const SWING_S: readonly [number, number] = [90, 240];
/** The fastest she turns (rad/s): about a quarter of a turn a minute. */
const TURN_MAX = 0.025;
/** Each boat is turned every SPREAD steps (the boats take turns): they swing slowly, and there are many of them. */
const SPREAD = 6;

export type StreamAt = (t: number, e: number, n: number) => { e: number; n: number };

/** The tide's period (s): semi-diurnal, 12 h 25 min. */
const TIDE_S = 12.42 * 3600;

/**
 * A stream for the moorings from the tide alone (the game runs without SailSim's stream): along the line the ebb runs
 * at each place (`ebbAt`, a unit vector: the bake's own, geo.streamPattern(n, e).tidal), as strong as the tide is
 * quick to rise or fall. Rising: the flood, up the river; falling: the ebb; slack at high and low water. `levelAt` is
 * the water's level (m ODN) at a time on the movers' clock, `halfRange` half the day's range (m), `peak` the stream at
 * half tide (m/s, E: about a knot in the harbour).
 */
export function streamFromTide(levelAt: (t: number) => number, halfRange: number, ebbAt: (e: number, n: number) => { e: number; n: number }, peak = 0.5): StreamAt {
  let at = NaN;
  let k = 0;
  const most = Math.max(0.1, halfRange) * ((2 * Math.PI) / TIDE_S);
  return (t, e, n) => {
    if (t !== at) {
      at = t;
      const rise = (levelAt(t + 60) - levelAt(t - 60)) / 120;
      k = -Math.max(-1, Math.min(1, rise / most)) * peak;
    }
    const d = ebbAt(e, n);
    return { e: d.e * k, n: d.n * k };
  };
}

interface Swinger {
  m: Mover;
  /** On a trot: her place and heading at slack water (the bake's), and which way she sheers (±1). */
  trot?: { e: number; n: number; heading: number; sheer: number; x: number; y: number };
  buoy: [number, number];
  /** Buoy to her middle (m). */
  back: number;
  /** Her time constant (s). */
  tau: number;
  /** The way she lies now (her bow's compass heading). */
  heading: number;
  /** The scenery thing she came from (its key: her buoy). */
  key: string;
}

/** Is this a boat on a swinging mooring (she has a buoy and a flood pose)? */
export function swings(t: SceneryThing): boolean {
  return !!t.buoy && !!t.flood;
}

/** Is this a boat on a mooring of either kind (swinging, or on a trot: a buoy and no flood pose)? */
export function moored(t: SceneryThing): boolean {
  return !!t.buoy;
}

/** The list without its moored boats: what stays fixed scenery (the berths). */
export function fixedPart(l: SceneryList): SceneryList {
  return { ...l, things: l.things.filter((t) => !moored(t)) };
}

/** A number in [0, 1) from a buoy's place, the same everywhere. */
function frac(e: number, n: number): number {
  const x = Math.sin(e * 12.9898 + n * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class MooringMovers implements MoverDriver {
  readonly name = 'moorings';
  readonly movers: Mover[] = [];
  private readonly boats: Swinger[] = [];
  private readonly byBuoy = new Map<string, Swinger>();
  private turn = 0;

  constructor(
    list: SceneryList,
    private readonly stream: StreamAt,
  ) {
    const shapes = list.shapes.map(shapeFromData);
    list.things.forEach((t, i) => {
      if (!moored(t)) return;
      const shape = shapes[t.shape];
      if (!shape) return;
      const [e, n, heading, , , , scale] = t.at;
      const buoy = t.buoy!;
      const m = new Mover({ id: `moorings:${i}`, kind: 'boat', shape, scale: scale ?? 1, tag: list.tag, sight: list.sight, group: t.group ?? list.kind });
      const key = `${buoy[0]},${buoy[1]}`;
      const r = frac(buoy[0], buoy[1]);
      const trot = swings(t) ? undefined : { e, n, heading, sheer: r < 0.5 ? 1 : -1, x: 0, y: 0 };
      // A trot boat answers her lines in a minute or so; a swinging one takes minutes to come round.
      const tau = trot ? 30 + 60 * r : SWING_S[0] + (SWING_S[1] - SWING_S[0]) * r;
      const b: Swinger = { m, trot, buoy, back: Math.hypot(e - buoy[0], n - buoy[1]), tau, heading, key };
      this.boats.push(b);
      this.byBuoy.set(key, b);
      this.movers.push(m);
    });
  }

  /** The bow's heading that lies to a stream (head to it), or undefined in the slack. */
  private toStream(t: number, b: Swinger): number | undefined {
    const s = this.stream(t, b.buoy[0], b.buoy[1]);
    if (!(Math.hypot(s.e, s.n) > SLACK_MS)) return undefined;
    return Math.atan2(-s.e, -s.n);
  }

  /** Where a trot boat's lines let the stream put her: surge along her row (m, + ahead) and sheer (rad). */
  private lines(t: number, b: Swinger): { x: number; y: number } {
    const tr = b.trot!;
    const s = this.stream(t, b.buoy[0], b.buoy[1]);
    // The stream along her bow's way: a flood from astern pushes her ahead.
    const u = Math.max(-1, Math.min(1, (s.e * Math.sin(tr.heading) + s.n * Math.cos(tr.heading)) / TROT_FULL_MS));
    return { x: SURGE_M * u, y: SHEER * Math.abs(u) * tr.sheer };
  }

  /** Every boat lying as she has settled by `t` (s on the movers' clock): to the stream, or in the slack to the last one that ran (up to 3 h back). */
  reset(t: number, waterLevel: number): void {
    this.turn = 0;
    for (const b of this.boats) {
      if (b.trot) {
        const w = this.lines(t, b);
        b.trot.x = w.x;
        b.trot.y = w.y;
        this.put(b, waterLevel, true);
        continue;
      }
      let h: number | undefined;
      for (let back = 0; back <= 3 * 3600 && h === undefined; back += 300) h = this.toStream(t - back, b);
      if (h !== undefined) b.heading = h;
      this.put(b, waterLevel, true);
    }
  }

  step(dt: number, ctx: MoverContext): void {
    const k = this.turn++ % SPREAD;
    for (let i = 0; i < this.boats.length; i++) {
      const b = this.boats[i]!;
      if (i % SPREAD === k && b.trot) {
        const w = this.lines(ctx.t, b);
        const f = 1 - Math.exp((-dt * SPREAD) / b.tau);
        b.trot.x += (w.x - b.trot.x) * f;
        b.trot.y += (w.y - b.trot.y) * f;
      } else if (i % SPREAD === k) {
        const want = this.toStream(ctx.t, b);
        if (want !== undefined) {
          const d = wrap(want - b.heading);
          const go = d * (1 - Math.exp((-dt * SPREAD) / b.tau));
          b.heading = wrap(b.heading + Math.max(-TURN_MAX * dt * SPREAD, Math.min(TURN_MAX * dt * SPREAD, go)));
        }
      }
      // (Every step, for the water's level: she rises and falls with the tide.)
      this.put(b, ctx.waterLevel, false);
    }
  }

  /** Where the boat on the mooring at (e, n) lies now, drawn between the last two steps; undefined if none is moored there. */
  drawnAt(e: number, n: number, alpha: number): { e: number; n: number; heading: number } | undefined {
    const b = this.byBuoy.get(`${e},${n}`);
    if (!b) return undefined;
    const p = b.m.drawn(alpha);
    return { e: p.e, n: p.n, heading: p.heading };
  }

  /** The boat on the mooring at (e, n), if there is one. */
  boatAt(e: number, n: number): Mover | undefined {
    return this.byBuoy.get(`${e},${n}`)?.m;
  }

  /** Every boat on a swinging mooring and her buoy. */
  get swinging(): readonly { m: Mover; buoy: readonly [number, number] }[] {
    return this.boats.filter((b) => !b.trot);
  }

  /** Every boat on a trot and her mooring's place. */
  get trots(): readonly { m: Mover; buoy: readonly [number, number] }[] {
    return this.boats.filter((b) => b.trot);
  }

  private put(b: Swinger, waterLevel: number, jump: boolean): void {
    let e: number;
    let n: number;
    const tr = b.trot;
    if (tr) {
      b.heading = tr.heading + tr.y;
      e = tr.e + Math.sin(tr.heading) * tr.x;
      n = tr.n + Math.cos(tr.heading) * tr.x;
    } else {
      e = b.buoy[0] - Math.sin(b.heading) * b.back;
      n = b.buoy[1] - Math.cos(b.heading) * b.back;
    }
    const p = b.m.pose;
    if (!jump && p.e === e && p.n === n && p.h === waterLevel && p.heading === b.heading) return;
    if (jump) b.m.teleport(e, n, waterLevel, b.heading);
    else b.m.place(e, n, waterLevel, b.heading);
  }
}
