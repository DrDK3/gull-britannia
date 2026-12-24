// Gull Britannia: (signs) apart from ./kingswear.ts so that the dressing's plan can keep its bills off the windows.

/**
 * Gull Britannia (station67): the booking office's figures (m), after its list entry (1308783: V for what each thing
 * is; every size E). Its front to the road has eight tall two-light casements and two doors with fanlights, in that
 * order from the buffer end: the booking hall's door, under the canopy, is opposite the door to the platform, and
 * the parcels office's door is the second (A). `front` lists the openings along the road front as shares of its
 * length, 'w' a window and 'd' a door; `platform` the platform side's (the booking hall's door first).
 */
export const BOOKING_OFFICE = {
  plinth: 0.6,
  eaves: 4.0,
  /** The eaves' projection and the cornice's depth. */
  over: 0.45,
  window: { w: 1.0, h: 2.1, sill: 0.95 },
  door: { w: 1.3, h: 2.3, fan: 0.5 },
  front: ['w', 'w', 'd', 'w', 'w', 'w', 'w', 'd', 'w', 'w'] as const,
  platform: ['w', 'w', 'd', 'w', 'w', 'w', 'd', 'w'] as const,
} as const;

/** The openings of a wall: kind and middle (m along it), spread evenly. */
export function openings(kinds: readonly ('w' | 'd')[], length: number): { kind: 'w' | 'd'; u: number }[] {
  return kinds.map((kind, k) => ({ kind, u: (length * (k + 0.5)) / kinds.length }));
}

/** The openings of one of its walls, by the wall's length: the platform's and the road's fronts, one or two windows on an end. */
export function officeWall(length: number, road: boolean): readonly ('w' | 'd')[] {
  if (length > 15) return road ? BOOKING_OFFICE.front : BOOKING_OFFICE.platform;
  return length > 6 ? ['w', 'w'] : length > 3.5 ? ['w'] : [];
}
