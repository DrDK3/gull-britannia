/**
 * The effects' random source: seeded, so a take is the same sound every time it is baked (in the browser, in a test
 * and in the tools that write WAV files). No Math.random anywhere under fx/.
 */
export type Rng = () => number;

/** mulberry32: a small, fast generator with a good spread for audio. */
export function rng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed from a name and a number (a sound's name and its take). */
export function seedOf(name: string, n = 0): number {
  let h = 2166136261 ^ n;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return (h ^ (n * 0x9e3779b1)) >>> 0;
}

/** A number between a and b. */
export const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();

/** A number near x, within ± spread (a fraction of x). */
export const near = (r: Rng, x: number, spread: number): number => x * (1 + spread * (2 * r() - 1));

/** One of the list. */
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length]!;

/** A normal deviate (Box–Muller), mean 0, deviation 1. */
export function gauss(r: Rng): number {
  const u = Math.max(1e-12, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}
