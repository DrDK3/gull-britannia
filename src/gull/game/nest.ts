/**
 * Scrumpy's nest (O-117): where it is, and the lid of a fish box beside it with what the Section's service has left
 * there (service.ts KEEPSAKES; drawn by view/keepsakes.ts). A prop of the mission's: nothing solid, nothing baked.
 */
import type { Prop } from './mission';
import type { World } from './world';

/** File 1's nest (m1.ts M1.nest: tests/gull/keepsakes.test.ts holds the two together). */
export const NEST = { e: -297, n: 303 } as const;
/** Where the lid lies from it (m), and how it is turned. */
export const LID = { de: 0.35, dn: -1.05, yaw: 0.12 } as const;

export function keepsakesProp(world: World, ids: readonly string[]): Prop {
  const e = NEST.e + LID.de;
  const n = NEST.n + LID.dn;
  return { id: 'keepsakes', kind: 'keepsakes', pos: { e, n, h: world.footAt(e, n) }, yaw: LID.yaw, data: { ids: [...ids] } };
}
