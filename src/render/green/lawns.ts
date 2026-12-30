import { LAWNS } from './greenMask';
import { RAG_PATHS } from './placeGreen';

/**
 * Gull Britannia: (limewash) how a public lawn of 1967 is mown and where it is walked bare, for the ground's shader
 * (./ground.ts): drawing only, no plan reads it.
 *
 * The parks' stripes ran 3.5 m wide along one line of the map on every lawn in the town. A gang mower goes up and down
 * the longest side of the lawn it is on, and its stripe is as wide as its cut (E): 1.5 m for the Gardens' motor mower,
 * 2.2 m for the park's and the College's.
 */
export interface Mown {
  /** The lawn's box: e and n, least and most (m). */
  box: readonly [number, number, number, number];
  /** Across the stripes, a unit vector (east, north). */
  across: readonly [number, number];
  /** A stripe's width (m). */
  width: number;
}

/** Across a lawn's longest side: the way its stripes are counted. */
export function acrossOf(ring: readonly (readonly [number, number])[]): [number, number] {
  let best = 0;
  let out: [number, number] = [1, 0];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > best) {
      best = l;
      out = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    }
  });
  return out;
}

export const MOWN: readonly Mown[] = LAWNS.filter((l) => !l.name.includes('cricket')).map((l) => {
  const es = l.ring.map((p) => p[0]);
  const ns = l.ring.map((p) => p[1]);
  return {
    box: [Math.min(...es) - 6, Math.max(...es) + 6, Math.min(...ns) - 6, Math.max(...ns) + 6],
    across: acrossOf(l.ring),
    width: l.name === 'Royal Avenue Gardens' ? 1.5 : 2.2,
  };
});

/** Where the Gardens' grass is walked bare: the inside of a path's corner, which nobody goes round, and a path's end (E). */
export const WORN: readonly (readonly [number, number, number])[] = RAG_PATHS.flatMap((line) =>
  line.map((p, i): [number, number, number] => {
    const a = line[i - 1];
    const b = line[i + 1];
    if (!a || !b) return [p[0], p[1], 2.1];
    // Towards the inside of the bend, by as much as the path turns.
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const x = (a[0] - p[0]) / la + (b[0] - p[0]) / lb;
    const y = (a[1] - p[1]) / la + (b[1] - p[1]) / lb;
    return [p[0] + 1.3 * x, p[1] + 1.3 * y, 1.5 + 1.1 * Math.hypot(x, y)];
  }),
);

const f = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(+x.toFixed(4)));
const inBox = (b: Mown['box'], p: string) => `${p}.x > ${f(b[0])} && ${p}.x < ${f(b[1])} && ${p}.y > ${f(b[2])} && ${p}.y < ${f(b[3])}`;

/**
 * GLSL: after `lawn` is known. Leaves `mowA` (across the stripes), `mow` (0 to 1, the stripe laid from you and the one laid
 * towards you), `mowK` (how much of a stripe a pixel can still show) and `lawnCol`.
 */
export const LAWN_GLSL = /* glsl */ `
    vec2 mowA = vec2(0.62, 0.78);
    float mow = 0.5;
    float mowK = 0.0;
    vec3 lawnCol = vec3(0.095, 0.18, 0.045);
    if (lawn > 0.01) {
      float mowW = 2.2;
      float mown = 0.0; // (a churchyard or a verge is scythed: no stripes)
      ${MOWN.map((m) => `if (${inBox(m.box, 'gp')}) { mowA = vec2(${f(m.across[0])}, ${f(m.across[1])}); mowW = ${f(m.width)}; mown = 1.0; }`).join('\n      ')}
      // The man on the mower is not a ruler: his line wanders a hand or two, slowly.
      float mowX = dot(gp, mowA) / mowW + 0.22 * (tNoise(gp * 0.09 + 21.0) - 0.5);
      // (The pixel's size across the stripes alone: along them it may be as long as it likes.)
      float mowP = (abs(dot(gDx, mowA)) + abs(dot(gDy, mowA))) / mowW;
      mowK = mown * (1.0 - smoothstep(0.3, 0.95, mowP));
      float mowS = clamp(0.5 * mowP, 0.03, 0.25);
      mow = smoothstep(0.25 - mowS, 0.25 + mowS, abs(fract(0.5 * mowX) - 0.5));
      // One pass is a week older than the next, or the blade was set lower.
      float pass = tHash(vec2(floor(mowX), 3.0)) - 0.5;
      float rough = tNoise(gp * 0.6 + 33.0);
      lawnCol = mix(vec3(0.082, 0.16, 0.039), vec3(0.108, 0.2, 0.051), mix(0.5, mow, mowK)) * (0.9 + 0.2 * tn) * (1.0 + 0.1 * pass * mowK);
      // June: dry crowns and clover.
      lawnCol = mix(lawnCol, vec3(0.135, 0.18, 0.06), 0.4 * smoothstep(0.55, 0.85, rough));
      if (${inBox(MOWN[0]!.box, 'gp')}) {
        float bareG = 0.0;
        ${WORN.map((w) => `bareG = max(bareG, 1.0 - length(gp - vec2(${f(w[0])}, ${f(w[1])})) / ${f(w[2])});`).join('\n        ')}
        lawnCol = mix(lawnCol, vec3(0.17, 0.14, 0.085) * (0.85 + 0.3 * tn), 0.8 * smoothstep(0.05, 0.45, bareG + 0.35 * (rough - 0.5)));
      }
    }`;
