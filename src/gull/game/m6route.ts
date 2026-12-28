/**
 * File 6's map and its clocks: where everything is on the real town, the routes of the things that move (S-197 down
 * the channel on the ebb, the last ferry across to Kingswear, Mrs Wimbush along the Dartmouth shore with the key), the
 * boom across the harbour mouth, and the fiction's time.
 *
 * Frame of reference as everywhere: metres east (e) and north (n) of the Royal Dart Yacht Club; compass yaw. Positions
 * are checked against the baked town in tests/gull/m6.test.ts (water under the boat's track, ground under the people).
 *
 * DOM-free.
 */

import { STATION_PIER } from './stationPier';

/** The fiction's clock runs at four times the operation's: 22.05 at the start, the last ferry at 22.45 (600 s). */
export const CLOCK_RATE = 4;
const T0 = (22 * 60 + 5) * 60;

/** Operation time (s) of a time of the fiction ("22.30"). */
export function tOf(hhmm: string): number {
  const [h, m] = hhmm.split('.').map(Number) as [number, number];
  return ((h * 60 + m) * 60 - T0) / CLOCK_RATE;
}

/** The fiction's time at operation time `t`, as "22.05". */
export function clockAt(t: number): string {
  const mins = Math.floor((T0 + Math.max(0, t) * CLOCK_RATE) / 60);
  return `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}.${String(mins % 60).padStart(2, '0')}`;
}

/** Mother's broadcast (always), and the boat slips; the last ferry; the last train; when S-197 should meet the boom. */
export const T_BROADCAST = tOf('22.30');
export const T_SLIP = T_BROADCAST + 4;
export const T_FERRY = tOf('22.45');
export const T_TRAIN = tOf('22.48');
export const T_CHAIN = tOf('22.44');
/** The ferry takes this long across (s), and the queue starts boarding this long before she goes (s). */
export const FERRY_CROSSING = 95;
export const BOARDING = 45;

/** Places, from features.json and the brief (positions the brief calls unverified are marked so). */
export const M6 = {
  /** The Royal Castle Hotel's roof: the nest, where the file starts and where the Wing roosts. */
  hotel: { e: -375.2, n: 390.1 },
  /**
   * The Commandant's wing at the College: a two-storey pavilion on the terrace below the main building (a mission prop;
   * the brief's "lit first-floor window on the south front" is unverified). Its front faces south, in the lee of the
   * north-westerly, over the harbour.
   */
  pavilion: { e: -745, n: 1008, yaw: Math.PI },
  /**
   * The passenger ferry's pontoon at the foot of the station's jetty, and the gate across the jetty's end at the head of
   * the bridge (landmarks4, D85: src/gull/game/stationPier.ts). The queue stands on the jetty and back along the quay
   * under the station's covered approach.
   */
  pontoon: { e: STATION_PIER.pontoon.centre[0], n: STATION_PIER.pontoon.centre[1] },
  gate: { e: -266.0, n: STATION_PIER.lineN },
  /** The Harbour Office (the key), Bayard's Cove (Mrs Pascoe). */
  office: { e: -302, n: 187 },
  pascoe: { e: -312.2, n: 42.1 },
  /**
   * (lastfiles, V-3) The Dorothy May (the pot): not in the Boat Float tonight but on a buoy off the castle steps, under
   * St Petrox, where the gull already is when the boat meets the chain (Tozer has the last ferry, so she lies there
   * empty). Clear of S-197's channel by 20 m, in water at the last of the ebb (tested). The ring went 1.4 km home
   * into the gale after the story had ended (the fifth review, V-3).
   */
  dorothy: { e: 485, n: -597, yaw: -0.45 },
  /** Mr Widger, with chips and the minute book, on the slip below the castle: come to minute the boom. */
  widger: { e: 497, n: -626.5 },
  /** Dartmouth Castle (the winch), St Petrox's tower, and the Kingswear side. */
  castle: { e: 546.1, n: -691.2 },
  winch: { e: 563.5, n: -694 },
  // handoff: (landmarks2) on the church's west tower, which is now the only high part: the nave is low.
  // (the lead, O-11) The tower stands where the church's outline puts it (PETROX_TOWER, src/render/landmarks.ts): it was
  // at (500, -645), on the footpath. tests/gull/churches.test.ts holds the two together.
  petrox: { e: 502.8, n: -648.9 },
  kingswear: { e: -23.6, n: 80 },
  station: { e: 70.9, n: 96.8 },
};

/**
 * (W-1, the sixth review) The way up to the College against the gale, as marks for the HUD's marker: straight up the
 * wind from the nest (the wing bears 329 degrees from it and the gale is from 335), over Coronation Park and up the
 * hillside a little east of the line, where the ground is lower, each mark a metre over what is drawn there. A stranger
 * flew at the window's own marker, 72 m up and 700 m off, where the gale is 17 m/s and more against a cruise of 12, was
 * blown back past the nest and out to sea, and never saw the College (0 of 20 starts). Close over the roofs and the
 * hill the air is 8 to 13 m/s, and a gull that holds its wingbeat makes 5 to 8 m/s over the ground.
 *
 * Up the river on the water and then up the hill, as the pilot flies (tests/gull/m6pilot.ts), was tried first: the
 * river is easy, but the 500 m across the wind up the hill is not, and one start of three never got up it (a gull
 * crabbing across a gale has no headwind to speak of on its beak, so its burst runs out: gull.ts, GALE_FROM).
 *
 * The last three marks go round the south-west end of the College's front and up the lawn beside it to the wing: the
 * straight line from the fourth mark crosses the front's ranges (roofs at 72 to 78 m, the wing's floor at 72.6), and
 * a gull lifted over them was 15 m up in the gale for the last 80 m, and took a minute over it.
 */
export const M6_WAY: readonly { e: number; n: number }[] = [
  { e: -448, n: 510 },
  { e: -485, n: 628 },
  { e: -557, n: 748 },
  { e: -620, n: 850 },
  { e: -700, n: 902 },
  { e: -750, n: 925 },
  { e: -748, n: 965 },
];
/**
 * The way's reach (m, on the plan): a mark is passed within `reach` of it; the way is over within `there` of the
 * Commandant's wing, and a gull blown `again` from the wing is on it again; the marker goes back a mark only for a gull
 * more than `back` off the piece it was on (or it flips between two marks at a corner, and the gull with it).
 */
export const WAY = { reach: 40, there: 45, again: 320, back: 100 } as const;

/** A polyline with distances along it. */
export class Track {
  readonly pts: readonly { e: number; n: number }[];
  readonly at0: number[] = [0];
  readonly length: number;

  constructor(pts: readonly (readonly [number, number])[]) {
    this.pts = pts.map(([e, n]) => ({ e, n }));
    let acc = 0;
    for (let i = 1; i < this.pts.length; i++) {
      acc += Math.hypot(this.pts[i]!.e - this.pts[i - 1]!.e, this.pts[i]!.n - this.pts[i - 1]!.n);
      this.at0.push(acc);
    }
    this.length = acc;
  }

  /** The point `s` m along, and the heading there (compass, rad). Clamped to the ends. */
  at(s: number): { e: number; n: number; yaw: number } {
    const P = this.pts;
    const x = Math.max(0, Math.min(s, this.length));
    let i = 1;
    while (i < P.length - 1 && this.at0[i]! < x) i++;
    const a = P[i - 1]!;
    const b = P[i]!;
    const l = this.at0[i]! - this.at0[i - 1]!;
    const k = l > 0 ? (x - this.at0[i - 1]!) / l : 0;
    return { e: a.e + (b.e - a.e) * k, n: a.n + (b.n - a.n) * k, yaw: Math.atan2(b.e - a.e, b.n - a.n) };
  }

  /** The heading at `s`, eased round each bend over `ease` m (so a boat turns, not jerks). */
  heading(s: number, ease = 24): number {
    const a = this.at(s - ease / 2);
    const b = this.at(s + ease / 2);
    if (Math.hypot(b.e - a.e, b.n - a.n) < 1e-6) return this.at(s).yaw;
    return Math.atan2(b.e - a.e, b.n - a.n);
  }

  /** How far along the track the point nearest (e, n) is (m), and how far off it (m; + to the right of the track). */
  locate(e: number, n: number): { s: number; off: number } {
    let best = { s: 0, off: Infinity, d: Infinity };
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1]!;
      const b = this.pts[i]!;
      const de = b.e - a.e;
      const dn = b.n - a.n;
      const l2 = de * de + dn * dn;
      const k = Math.max(0, Math.min(1, ((e - a.e) * de + (n - a.n) * dn) / l2));
      const pe = a.e + de * k;
      const pn = a.n + dn * k;
      const d = Math.hypot(e - pe, n - pn);
      if (d < best.d) {
        // Right of the track (compass heading): the cross product of the heading with the offset.
        const side = Math.sign(dn * (e - pe) - de * (n - pn)) || 1;
        best = { s: this.at0[i - 1]! + Math.sqrt(l2) * k, off: side * d, d };
      }
    }
    return { s: best.s, off: best.off };
  }
}

/**
 * S-197's track: from her berth at Sandquay (File 4's, bow downstream) down the middle of the channel, past the Town
 * Jetty and Kingswear, round into the harbour mouth under the castle, and out to sea. Every point is over water at the
 * file's tide (tested). Where she meets the boom, if it is up, she stops with her bow on it.
 */
export const S197_TRACK = new Track([
  [-222, 1169.5],
  [-205, 1100],
  [-140, 1000],
  [-50, 880],
  [-5, 760],
  [-12, 640],
  [-40, 520],
  [-80, 420],
  [-112, 320],
  [-150, 200],
  [-168, 100],
  [-160, 0],
  [-120, -110],
  [-40, -220],
  [80, -330],
  [230, -430],
  [400, -515],
  [500, -585],
  [575, -650],
  [640, -735],
  [700, -820],
  [760, -950],
]);
/** Her length overall and how far her bow is ahead of her middle (m): File 4's boat. */
export const S197_HALF = 33;

/** The boom: a chain on floats from the foot of the castle to the Kingswear shore (position unverified: see the report). */
export const BOOM = { a: { e: 566, n: -699 }, b: { e: 762, n: -722 } };

/** Where S-197's track crosses the boom (m along), and where her middle stops when the boom is up. */
export const S197_BOOM_S = crossing();
export const S197_STOP_S = S197_BOOM_S - S197_HALF - 1.5;
/** She gathers way over this many seconds at the start and slows over this many metres before the boom. */
export const S197_ACCEL = 18;
export const S197_EASE = 45;
/** She is said to meet the boom when her middle is within this of where it stops (m). */
export const S197_MEET = 1;
/** Her speed under way (m/s): she meets the boom at 22.44 (the fiction's clock), about 11 knots in the operation's. */
export const S197_SPEED = (S197_STOP_S - S197_EASE + S197_EASE * Math.atanh(1 - S197_MEET / S197_EASE)) / (T_CHAIN - T_SLIP - S197_ACCEL / 2);

function crossing(): number {
  const T = S197_TRACK;
  const { a, b } = BOOM;
  for (let i = 1; i < T.pts.length; i++) {
    const p = T.pts[i - 1]!;
    const q = T.pts[i]!;
    // Segment p→q against the boom a→b.
    const r = { e: q.e - p.e, n: q.n - p.n };
    const s = { e: b.e - a.e, n: b.n - a.n };
    const den = r.e * s.n - r.n * s.e;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a.e - p.e) * s.n - (a.n - p.n) * s.e) / den;
    const u = ((a.e - p.e) * r.n - (a.n - p.n) * r.e) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return T.at0[i - 1]! + t * Math.hypot(r.e, r.n);
  }
  return T.length;
}

/**
 * How far along her track S-197 is at time `t`, if she stops at the boom (`boom`) or not: alongside at Sandquay until
 * she slips, gathering way, steady, and (for the boom) slowing to walking pace over its last stretch and stopping on it.
 */
export function s197At(t: number, boom: boolean): number {
  const tt = t - T_SLIP;
  if (tt <= 0) return 0;
  const V = S197_SPEED;
  const free = tt < S197_ACCEL ? (V * tt * tt) / (2 * S197_ACCEL) : V * (tt - S197_ACCEL / 2);
  if (!boom) return Math.min(free, S197_TRACK.length);
  const from = S197_STOP_S - S197_EASE;
  if (free <= from) return free;
  return from + S197_EASE * Math.tanh((free - from) / S197_EASE);
}

/**
 * The passenger ferry's crossing, pontoon to Kingswear (features.json: Dartmouth Pedestrian Ferry), her middle's track.
 * (landmarks4, D85) She lies along the station pontoon's river face, bow down-river, and goes off south along it
 * before she turns for Kingswear: the track's first leg runs down the face, 0.6 m off it.
 */
const FERRY_OFF = STATION_PIER.pontoon.width / 2 + 0.6 + 2.2;
export const FERRY_TRACK = new Track([
  STATION_PIER.at(39, FERRY_OFF),
  STATION_PIER.at(-17, FERRY_OFF),
  [-23.6, 80],
]);
/** Her middle lies this far along at each berth (m): beside the pontoon's middle, and clear of the Kingswear pontoon. */
export const FERRY_BERTH_D = 39;
export const FERRY_BERTH_K = FERRY_TRACK.length - 14;

/** Where the ferry's middle is (m along her track) at time `t`: alongside until 22.45, across, alongside at Kingswear. */
export function ferryAt(t: number): number {
  const k = Math.max(0, Math.min(1, (t - T_FERRY) / FERRY_CROSSING));
  const e = k * k * (3 - 2 * k);
  return FERRY_BERTH_D + (FERRY_BERTH_K - FERRY_BERTH_D) * e;
}

/**
 * The ferry, a 55 ft launch of 1967 (16.8 m by 4.4 m): her parts in her own frame, x forward from her middle, c to
 * starboard, heights above the water. A dark hull, a low saloon aft with a flat roof, a small wheelhouse forward of it,
 * an open well forward with a rail round it.
 */
export const FERRY = {
  halfLen: 8.4,
  halfBeam: 2.2,
  deck: 0.9,
  saloon: { x0: -7.2, x1: 0.2, c: 1.75, top: 2.45 },
  wheelhouse: { x0: 0.2, x1: 2.2, c: 1.05, top: 2.95 },
  rail: 1.0,
};

/**
 * Mrs Wimbush's way with the key, Harbour Office to the castle along the Dartmouth shore: the stops she makes (a roof,
 * a wall, a rock, the castle). Between stops she flies low over the shore; on "the moon side" she keeps under the trees.
 */
export const WIMBUSH_STOPS: readonly { e: number; n: number }[] = [
  { e: -302, n: 187 },
  { e: -296, n: 100 },
  { e: -292, n: 5 },
  { e: -281, n: -100 },
  { e: -246, n: -202 },
  { e: -184, n: -302 },
  { e: -98, n: -402 },
  { e: -14, n: -456 },
  { e: 140, n: -592 },
  { e: 300, n: -565 },
  { e: 440, n: -612 },
  { e: 549, n: -687 },
];
/** Her speed between stops (m/s), out in the open and on the moon side; how long she stops at each (s). */
export const WIMBUSH_SPEED = 9.6;
export const WIMBUSH_MOON_SPEED = 9.6;
export const WIMBUSH_STOP = 2.5;
/** After the light has held her, she stays down this long (s). */
export const WIMBUSH_HIDE = 28;
/**
 * (latefiles) The gaps on the moon side: from this stop on there is open water before the next, with no trees over it,
 * and the light is near enough to matter. She stops at each and goes over on the gull's word (Mission6.onSignal).
 * `speed` over a gap (m/s); `call`: how near her the gull must be for its word to reach her (m); `clear`: sent with the
 * light this long or longer from coming back over her she is over in the dark (s: most of a crossing); `none`: with
 * none coming for this long there is nothing to wait for (s); `wait`: without a word she goes by herself this long after
 * she could have been sent, or `most` after she stopped, once the light is `gone` s from her (s); `duck`: sent into the
 * light, she is back on the rock this long (s); `wash`: the beam's light is seen on the ground at the gap from this far
 * off it (degrees).
 */
export const GAPS = { from: 7, speed: 14, call: 90, clear: 9, none: 14, gone: 3, wait: 5, most: 13.5, duck: 8, wash: 9 } as const;

/** The last train's line through Kingswear station (from features.json), south-west to north-east. */
export const STATION_LINE = new Track([
  [20, 60],
  [75, 99],
  [160, 160],
  [206, 227],
  [215, 330],
]);
export const TRAIN_STOP = STATION_LINE.locate(75, 99).s;
