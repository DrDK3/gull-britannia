/**
 * The field hedgebanks as the grazing beasts know them (agent fauna2): none walks into one, and none is set down with
 * its head in one. The banks are the scenery's drawing (planHedges, src/render/green/placeGreen.ts), in no grid of the
 * game's; those beside a beast's own ground are frozen in wildlifeHerds.ts with the herds, from the same plan.
 */
export type Bank = readonly [e0: number, n0: number, e1: number, n1: number];

/** A bank's half width at its foot (m): HEDGE_FOOT_M of the plan. */
export const BANK_FOOT_M = 1.3;
/** From a beast's middle to its nose as it walks, the largest of its kind (m), whichever way it is turned. */
export const BEAST_NOSE_M: Readonly<Record<string, number>> = { 'south-devon-cattle': 2, sheep: 1, horse: 2.1 };
/** A beast never goes further than this from where it was set down (m: a sheep that gives way to a gull). */
export const BEAST_RANGE_M = 11;

export function toBank(b: Bank, e: number, n: number): number {
  const de = b[2] - b[0];
  const dn = b[3] - b[1];
  const u = Math.max(0, Math.min(1, ((e - b[0]) * de + (n - b[1]) * dn) / (de * de + dn * dn || 1)));
  return Math.hypot(e - b[0] - u * de, n - b[1] - u * dn);
}

/** Whether some of a beast of `species` with its middle at (e, n) would be within a bank, however it turned. */
export function inBank(banks: readonly Bank[], species: string, e: number, n: number): boolean {
  const reach = BANK_FOOT_M + (BEAST_NOSE_M[species] ?? 1);
  return banks.some((b) => toBank(b, e, n) < reach);
}

/** The banks a beast could come to from (e, n), wandering `r` from it. */
export const banksBeside = (banks: readonly Bank[], e: number, n: number, r = BEAST_RANGE_M): Bank[] => banks.filter((b) => toBank(b, e, n) < r + BANK_FOOT_M + 2.5);
