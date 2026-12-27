/**
 * Which of today's buildings a hardstanding is laid under (src/app/pads.ts `layPads`).
 *
 * The game lays its pads in the loader, under today's buildings, before 1967's are chosen from them
 * (src/gull/view/era1967.ts). A pad under a building that 1967 does not draw, with nothing of 1967 standing on it, is
 * a piece of quay nobody built: at Noss two of the marina's stood in 1967's mud and water (nossShore.ts
 * `withoutNossPads`), the Ferry Office's was a grey wedge of ground in the river beside the pier at Sandquay, and
 * Hoodown Depot's a squared shoulder of bank beyond the footpath.
 *
 * Kept, though 1967 draws neither building: the two at Sandquay, which 1967's sheds stand on (File 4 plays there), and
 * one on Kingswear's waterfront at (135, -116), which reads as the quay it is part of. The tests' town lays its pads
 * under 1967's buildings and so differs from the game there (reports/backlog.md E-32).
 */
import { withoutNossPads } from './nossShore';

/** Today's buildings that get no pad, by the middle of their outline (m). */
export const NO_PAD_AT: readonly { e: number; n: number; why: string }[] = [
  { e: -242, n: 1070, why: 'the Ferry Office of the marina’s pontoons, which 1967 leaves out (LATER_AT): its pad stood in the river' },
  { e: 212, n: 441, why: 'Hoodown Depot, which 1967 does not draw: its pad squared the bank off beyond the footpath' },
];
const MATCH_M = 4;

/** The middle of an outline as `layPads` takes it: the mean of its corners. */
function middle(r: readonly (readonly [number, number])[]): [number, number] {
  const k = Math.max(1, r.length);
  return [r.reduce((s, p) => s + p[0], 0) / k, r.reduce((s, p) => s + p[1], 0) / k];
}

/** The features `layPads` is given, in the game (src/app/geoLoader.ts) and in the tests' town (tests/fabric/realData.ts). */
export function padBuildings<T extends { buildings: { r: readonly (readonly [number, number])[] }[] }>(f: T): T {
  const g = withoutNossPads(f);
  const buildings = g.buildings.filter((b) => {
    const [e, n] = middle(b.r);
    return !NO_PAD_AT.some((p) => Math.hypot(e - p.e, n - p.n) < MATCH_M);
  });
  return { ...g, buildings };
}
