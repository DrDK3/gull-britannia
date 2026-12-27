/**
 * The light of the day (agent cinema): what the sun, the sky and the ground give at each height of the sun, in one set of
 * units, so that every part of the picture agrees: the sky as it is drawn, the light it throws on the town, the ground's
 * bounce into shade, the haze over the river, the clouds, the exposure. Numbers only (no three.js): `skyDome.ts` draws the
 * sky from them, `air.ts` the haze, `gullScene.ts` sets the lamps. Drawing only: nothing here is read by the game.
 *
 * The ratios are a photographer's (E, from the usual figures for a clear June day in the south of England). A sun of 60
 * degrees gives some 100,000 lux on a card held square to it and the whole sky about 15,000 on the ground, a ratio of
 * six or seven; the sky at the horizon is some 10,000 candelas a square metre and overhead 2,500, while sunlit white
 * paint is 25,000. So exposed for the ground the sky is a deep blue going pale to the horizon, darker than white paint
 * and never white itself, and shade is some two stops under sun. One unit of light here is about 25,600 lux (the sun at
 * noon is 3.9), one of brightness 25,600 candelas a square metre: a surface of albedo a in light E is a × E / pi.
 *
 * As the sun goes down it falls away faster than the sky does, and reddens. Below the horizon the sky is what is left. The
 * true fall from noon to the end of civil twilight is thirty thousand times: the table's own is about fifty, as the eye
 * takes it, and the exposure opens by up to `ADAPT_MOST` on top.
 */
export type Rgb = [number, number, number];

interface Row {
  /** The sun's height (degrees). */
  el: number;
  /** The sun's light on a card square to it, and its colour. */
  sun: number;
  sunCol: Rgb;
  /** The sky overhead; at the horizon away from the sun, and towards it; and the glow low on the sun's own bearing. */
  zen: Rgb;
  away: Rgb;
  toward: Rgb;
  glow: Rgb;
}

const row = (el: number, sun: number, sunCol: Rgb, zen: Rgb, away: Rgb, toward: Rgb, glow: Rgb): Row => ({ el, sun, sunCol, zen, away, toward, glow });
export const CLEAR_SKY: readonly Row[] = [
  row(-18, 0, [1, 0.45, 0.2], [0.0021, 0.0045, 0.011], [0.0035, 0.006, 0.0155], [0.004, 0.0065, 0.016], [0, 0, 0]),
  row(-13, 0, [1, 0.45, 0.2], [0.0032, 0.0068, 0.0165], [0.0055, 0.0092, 0.0235], [0.009, 0.0125, 0.027], [0.005, 0.0032, 0.003]),
  row(-9, 0, [1, 0.45, 0.2], [0.0068, 0.0142, 0.034], [0.0145, 0.0235, 0.055], [0.034, 0.04, 0.064], [0.1, 0.044, 0.02]),
  row(-6, 0, [1, 0.45, 0.2], [0.0105, 0.022, 0.053], [0.03, 0.046, 0.095], [0.1, 0.105, 0.125], [0.3, 0.12, 0.04]),
  row(-3, 0, [1, 0.46, 0.2], [0.013, 0.029, 0.082], [0.056, 0.079, 0.145], [0.24, 0.2, 0.185], [0.65, 0.25, 0.065]),
  row(0, 0.5, [1, 0.52, 0.22], [0.0165, 0.038, 0.112], [0.1, 0.12, 0.195], [0.48, 0.33, 0.22], [0.95, 0.4, 0.1]),
  row(3, 1.5, [1, 0.64, 0.34], [0.021, 0.05, 0.145], [0.155, 0.18, 0.26], [0.72, 0.47, 0.26], [0.9, 0.44, 0.13]),
  row(8, 2.5, [1, 0.76, 0.49], [0.028, 0.068, 0.187], [0.225, 0.275, 0.36], [0.82, 0.63, 0.41], [0.6, 0.36, 0.13]),
  row(15, 3.2, [1, 0.86, 0.67], [0.036, 0.09, 0.24], [0.29, 0.37, 0.47], [0.72, 0.66, 0.54], [0.25, 0.17, 0.07]),
  row(35, 3.8, [1, 0.93, 0.82], [0.043, 0.108, 0.285], [0.4, 0.5, 0.61], [0.54, 0.59, 0.62], [0.04, 0.03, 0.015]),
  row(60, 3.9, [1, 0.945, 0.86], [0.045, 0.115, 0.3], [0.44, 0.545, 0.65], [0.48, 0.565, 0.655], [0, 0, 0]),
];

/** How fast the horizon's paleness gives way going up (per unit of the sine of the height). */
export const SKY_FALL = 3.4;
/** The glow on the sun's bearing hugs the horizon. */
export const GLOW_FALL = 9;
/** Of the light the sky and the ground give: the share that comes by the sky's own picture (the environment, which glass and water mirror). */
export const ENV_SHARE = 0.65;
/** What the ground gives back of the light on it, seen from a wall or an eave among other walls (E: tar, stone, grass). */
export const BOUNCE_ALBEDO = 0.25;
const BOUNCE_COL: Rgb = [1.06, 1.0, 0.8];
/** The exposure at noon, and the most it opens as the light falls. */
export const EXPOSURE = 1.28;
export const ADAPT_MOST = 2.3;
const ADAPT_POWER = 0.44;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const times = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function clearRow(el: number): Row {
  const T = CLEAR_SKY;
  if (el <= T[0]!.el) return T[0]!;
  for (let i = 1; i < T.length; i++) {
    const b = T[i]!;
    if (el > b.el) continue;
    const a = T[i - 1]!;
    const t = (el - a.el) / (b.el - a.el);
    return { el, sun: a.sun + (b.sun - a.sun) * t, sunCol: mix(a.sunCol, b.sunCol, t), zen: mix(a.zen, b.zen, t), away: mix(a.away, b.away, t), toward: mix(a.toward, b.toward, t), glow: mix(a.glow, b.glow, t) };
  }
  return T[T.length - 1]!;
}

export interface SkyLight {
  sun: number;
  sunCol: Rgb;
  zen: Rgb;
  away: Rgb;
  toward: Rgb;
  glow: Rgb;
  /** How closed the cloud is, 0 broken … 1 a lid. */
  lid: number;
  /** The sky's light on level ground, and the ground's back on a soffit (as drawn: with the dusk's fill). */
  skyE: Rgb;
  groundE: Rgb;
  /** The brightness of the ground as the sky's picture shows it below the horizon. */
  ground: Rgb;
  /** What the sky's picture must be multiplied by to give ENV_SHARE of that light. */
  env: number;
  /** The clouds: the light on their tops, and in their shade. */
  cloudLit: Rgb;
  cloudShade: Rgb;
  /** The exposure, and how far the eye has opened (1 at noon). */
  exposure: number;
  adapt: number;
}

/** The sky's brightness up at `up` (the sine of the height), `toward` from 0 (away from the sun) to 1 (on its bearing), without the sun's own glare. */
export function skyAt(s: Pick<SkyLight, 'zen' | 'away' | 'toward' | 'glow'>, up: number, toward: number): Rgb {
  const t2 = toward * toward;
  const u = Math.max(0, up);
  const c = mix(s.zen, mix(s.away, s.toward, t2), Math.exp(-u * SKY_FALL));
  const g = t2 * t2 * Math.exp(-u * GLOW_FALL);
  return [c[0] + s.glow[0] * g, c[1] + s.glow[1] * g, c[2] + s.glow[2] * g];
}

/** The light on level ground from the whole sky: its brightness summed over the half sphere by the cosine. */
export function skyIrradiance(s: Pick<SkyLight, 'zen' | 'away' | 'toward' | 'glow'>): Rgb {
  const out: Rgb = [0, 0, 0];
  const N = 8;
  const M = 8;
  for (let i = 0; i < N; i++) {
    const up = Math.sqrt((i + 0.5) / N); // equal shares of cos × solid angle
    for (let j = 0; j < M; j++) {
      const c = skyAt(s, up, 0.5 + 0.5 * Math.cos(((j + 0.5) / M) * Math.PI));
      for (let k = 0; k < 3; k++) out[k]! += (c[k]! * Math.PI) / (N * M);
    }
  }
  return out;
}

/**
 * The day's light for a height of the sun (degrees), a cloud cover (0 … 1), how much of it is low, how far one sees (m) and
 * a file's summer evening (0 … 1: a warmer, hazier low sun).
 */
export function skyLight(el: number, cloud: number, low = 0, visibilityM = 30000, evening = 0): SkyLight {
  const c = clearRow(el);
  const lid = smooth(0.45, 0.95, cloud);
  // Haze: milk in the blue overhead, a wider pale horizon.
  const haze = Math.min(1, Math.max(0, (20000 - visibilityM) / 17000));
  let zen = mix(c.zen, mix(c.zen, c.away, 0.42), haze);
  let away = c.away;
  let toward = mix(c.toward, [c.toward[0] * 1.05, c.toward[1] * 0.97, c.toward[2] * 0.82], evening);
  let glow = times(c.glow, 1 + 0.25 * evening);
  // A lid of cloud: brightest overhead, no colour to speak of, as bright as the day above it allows; darker the lower it is.
  const day = lum(skyIrradiance(c)) / 0.75;
  const deep = 1 - 0.28 * low;
  const lidZen = times([0.4, 0.418, 0.44], day * deep);
  const lidLow = times([0.3, 0.318, 0.342], day * deep);
  zen = mix(zen, lidZen, lid);
  away = mix(away, lidLow, lid);
  toward = mix(toward, mix(lidLow, times(c.toward, 0.5), 0.2), lid);
  glow = times(glow, 1 - 0.92 * lid);
  const sun = c.sun * (1 - 0.94 * lid) * (1 - 0.1 * haze);
  const sunCol = mix(c.sunCol, [c.sunCol[0], c.sunCol[1] * 0.95, c.sunCol[2] * 0.84], evening);
  const raw = skyIrradiance({ zen, away, toward, glow });
  // The fill: at dusk the picture must still be read (a guard, a kerb), so the sky lights the town by more than it shows;
  // a little by day too (tar in a street's shade was black), and under a lid.
  const fill = 1.22 + 0.6 * (1 - smooth(-2, 22, el)) + 1.5 * (1 - smooth(-10, -2, el)) + 0.35 * lid;
  const L = lum(raw);
  const tint = mix([1, 1, 1], times(raw, 1 / Math.max(L, 1e-6)), 0.38);
  const skyE = times(tint, L * fill);
  const onGround = sun * Math.max(0, Math.sin((el * Math.PI) / 180)) * 0.6;
  const groundE: Rgb = [0, 1, 2].map((k) => BOUNCE_ALBEDO * BOUNCE_COL[k]! * (onGround * sunCol[k]! + skyE[k]!)) as Rgb;
  // What the picture is exposed for: a wall and the ground before it, in the sun.
  const key = sun * (0.25 + 0.5 * Math.max(0, Math.sin((el * Math.PI) / 180))) + L * fill;
  const noon = 3.9 * 0.68 + 0.75;
  const adapt = Math.min(ADAPT_MOST, Math.max(1, Math.pow(noon / Math.max(key, 0.02), ADAPT_POWER)));
  const cloudLit = [0, 1, 2].map((k) => (sun * sunCol[k]! * 0.82) / Math.PI + 0.35 * (away[k]! + zen[k]!)) as Rgb;
  const cloudShade = mix(mix(away, zen, 0.45), times(mix(away, toward, 0.4), 0.82), 0.6);
  return { sun, sunCol, zen, away, toward, glow, lid, skyE, groundE, ground: times(groundE, 1 / Math.PI), env: ENV_SHARE * fill, cloudLit, cloudShade, exposure: EXPOSURE * adapt, adapt };
}
