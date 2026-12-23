/**
 * Gull Britannia: (agent waterside, X-17) the foreshore under the South Embankment's wall and the berth at the station's
 * pontoon, by the ground. Pure: no three.js, no DOM (the ground, the physics and the tests read it).
 *
 * The towns' ground is an air survey of today laid over the river's bed. Off Dartmouth station, from (−246, 294) to
 * (−242, 382), it has a flat bank at 1.5 to 1.8 m below datum, 60 to 90 cm out of the water at File 3's low tide: the
 * tops of today's pontoons, which an air survey sees and a river has not. Between it and the wall were two pools cut
 * off, and the station's pontoon and the ferry at its river face lay aground on it. South and north of it the survey
 * falls from the wall to the channel as the river's bed does. So along this wall:
 *  - the mud falls evenly from the wall's foot, 10 cm a metre (E: 0.4 m in 4 m), to under low water springs;
 *  - beyond it the bed goes down as the survey has it south of the bank, where nothing lay over it (3.7 m below datum 10 m
 *    out, 4.8 m at 14, 5.6 m at 18: read at n 126 to 270), to a berth 5.2 to 6 m below datum (`PROFILE`: E) that meets
 *    the survey's own bed 45 to 60 m out; nothing of it stands above that: no step, no bank and no pool;
 *  - the line of the mud's edge wanders a metre or so in and out (`waver`: E), or it runs as a ruled line beside a
 *    ruled wall;
 *  - off the Boat Float's bridge the survey's own outfall is kept where it is deeper.
 * It eases into the survey as given at both ends, clear of the Lower Ferry's slip and of the garrison's torpedo boat.
 */

/** The wall's face, south to north (local e, n): a stretch of the quay walls' own line (`townQuays`). */
export const EMBANKMENT_FACE: readonly (readonly [number, number])[] = [
  [-271.7, 122],
  [-272.8, 154],
  [-272.4, 178],
  [-274.2, 194],
  [-272.6, 226],
  [-273.9, 258.1],
  [-275.7, 274],
  [-274.7, 286],
  [-274.5, 317.9],
  [-271.5, 341.8],
  [-268.6, 353.9],
  [-269.5, 366],
  [-268.2, 390],
  [-270.8, 401.9],
  [-265, 417],
  [-261.5, 449.8],
];

/**
 * Where the rule begins and ends (local n), and how far it takes to come in from each end (m). It stops short of the
 * garrison's torpedo boat and her two crabbers (n 426 on), who take the mud there at levels their plan has
 * (`FLOTILLA_BEDS`, src/gull/game/flotilla.ts).
 */
export const FORESHORE = { from: 124, to: 418, ease: 14 };
/** Off the Boat Float's bridge (local n): the outfall's channel, kept where the survey has it deeper. */
const OUTFALL: readonly [number, number] = [388, 412];

/** The mud: its level at the wall's foot (m ODN), its fall (m a metre), and how far out it goes (m). */
export const MUD = { foot: -1.3, fall: 0.1, out: 9.5 };
/** [metres from the wall, m ODN]: the bed from the mud's edge out to the channel. */
const PROFILE: readonly (readonly [number, number])[] = [
  [MUD.out, MUD.foot - MUD.fall * MUD.out],
  [12.5, -3.4],
  [16, -4.6],
  [20, -5.2],
  [27, -5.5],
  [45, -5.9],
  [60, -6.3],
];
const REACH = PROFILE[PROFILE.length - 1]![0];

/** The bed's level `d` m out from the wall by the rule (m ODN). */
export function foreshoreAt(d: number): number {
  if (d <= MUD.out) return MUD.foot - MUD.fall * Math.max(0, d);
  for (let k = 1; k < PROFILE.length; k++) {
    const [d0, h0] = PROFILE[k - 1]!;
    const [d1, h1] = PROFILE[k]!;
    if (d <= d1) return h0 + ((h1 - h0) * (d - d0)) / (d1 - d0);
  }
  return PROFILE[PROFILE.length - 1]![1];
}

/** How far out from the wall's face (e, n) is (m): negative behind it; undefined past its ends. */
export function offTheWall(e: number, n: number): number | undefined {
  let best: number | undefined;
  let near = Infinity;
  const W = EMBANKMENT_FACE;
  for (let k = 1; k < W.length; k++) {
    const [ae, an] = W[k - 1]!;
    const [be, bn] = W[k]!;
    const l2 = (be - ae) ** 2 + (bn - an) ** 2;
    const f = Math.max(0, Math.min(1, ((e - ae) * (be - ae) + (n - an) * (bn - an)) / l2));
    const d = Math.hypot(e - ae - (be - ae) * f, n - an - (bn - an) * f);
    if (d >= near) continue;
    near = d;
    // The river is on the right of the line's direction.
    best = (e - ae) * (bn - an) - (n - an) * (be - ae) > 0 ? d : -d;
  }
  return best;
}

/** The mud's edge, in and out along the wall (m). */
const waver = (n: number): number => 0.8 * Math.sin(n / 5.9) + 0.5 * Math.sin(n / 3.7 + 1.3) + 0.4 * Math.sin(n / 14.3 + 0.4);

/**
 * The four flights of steps down the wall's face (local n, a few metres past each end): the mud at their feet is left as
 * it was, or their landings stand higher over it than they were built.
 */
export const WALL_STEPS: readonly (readonly [number, number])[] = [
  [133, 160],
  [173, 187],
  [192, 207],
  [252, 273],
];

type Grid = { e0: number; n0: number; cell: number; nx: number; ny: number };

/**
 * Lays the foreshore and the berth into the towns' ground (in place). Called with the Boat Float's basin, after
 * the roads, by the renderer (src/render/dart.ts), the physics' ground (src/app/geoLoader.ts, which has no roads) and the
 * tests' real town (tests/fabric/realData.ts). Touches nothing behind the wall's face, nor
 * anything under 0.3 m out from it (a point drawn on the wall), nor the mud at the foot of the wall's steps.
 */
export function layForeshore(grid: Grid, values: Float32Array): void {
  const { from, to, ease } = FORESHORE;
  const j0 = Math.max(0, Math.ceil((from - grid.n0) / grid.cell - 0.5));
  const j1 = Math.min(grid.ny - 1, Math.floor((to - grid.n0) / grid.cell - 0.5));
  for (let j = j0; j <= j1; j++) {
    const n = grid.n0 + (j + 0.5) * grid.cell;
    const x = Math.min(1, (n - from) / ease, (to - n) / ease);
    const w = x * x * (3 - 2 * x);
    const steps = WALL_STEPS.some(([a, b]) => n > a && n < b);
    const i0 = Math.max(0, Math.floor((-280 - grid.e0) / grid.cell));
    const i1 = Math.min(grid.nx - 1, Math.ceil((-196 - grid.e0) / grid.cell));
    for (let i = i0; i <= i1; i++) {
      const e = grid.e0 + (i + 0.5) * grid.cell;
      const d = offTheWall(e, n);
      if (d === undefined || d < 0.3 || d > REACH || (steps && d < MUD.out + 1.5)) continue;
      const k = j * grid.nx + i;
      const h = values[k]!;
      const rule = foreshoreAt(d + waver(n) * Math.min(1, d / 4));
      const inOutfall = n > OUTFALL[0] && n < OUTFALL[1];
      const to1 = d < MUD.out + 1.5 && !inOutfall ? rule : Math.min(h, rule);
      values[k] = h + (to1 - h) * w;
    }
  }
}
