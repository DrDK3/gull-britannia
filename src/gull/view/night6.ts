/**
 * File 6's night, three darker ways (agent skies, O-131 part 5c, D662), made for the owner to choose from. They chose
 * late dusk on 30 December: the switch (`Game.night6`) stands at 'dusk', and only a script on the page can turn it
 * ('today' is the sun's own clock as it was, M6_SUN_RATE). Drawing only: the guards' dark is Mission6.darkness.
 *
 * Friday 16 June 1967 at Dartmouth, worked from the game's own sun and a short almanac for the moon: at 22.05, when the
 * file opens, the sun was 5 degrees under, in the north-west (317), and at 22.48, the last train, 9 under. The moon, two
 * thirds full, stood 32 degrees up a little west of south (207) and had come down to 28 by then.
 */
export const NIGHTS6 = ['today', 'dusk', 'moon', 'dark'] as const;
/**
 * Under a night the scenery's sun clock starts this much after the file's own (ms): 22.05 BST, the true hour at the gate,
 * where the file's own sun starts at 21.04. So the Yacht Club's colours are down from the first frame, as the sun is.
 */
export const NIGHT6_LATE_MS = 61 * 60000;
export type Night6 = (typeof NIGHTS6)[number];

export interface NightLook {
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  /** The cloud's cover and how much of it is low, in place of the file's own. */
  cloud?: number;
  lowCloud?: number;
  /** Where the moon stands and its light (skylight.ts's units; over 0.3 it casts shadows). None: no moon is seen. */
  moon?: { el: number; az: number; light: number };
}

/** A moment of a night: the mission's clock (s), the sun's height and bearing, the cloud, the moon. */
type Hour = [t: number, el: number, az: number, cloud: number, low: number, moonEl: number, moonAz: number, moonLight: number];
const FAIR = 0.35;
const HOURS: Record<Exclude<Night6, 'today'>, { moon: boolean; hours: readonly Hour[] }> = {
  // The true hour at the gate, and on from there half as fast again as the file's clock: dusk, then dark by the broadcast.
  dusk: { moon: true, hours: [[0, -5.2, 317, FAIR, 0.2, 32, 207, 0.05], [375, -9.6, 326, FAIR, 0.2, 30, 213, 0.2], [645, -12.5, 334, FAIR, 0.2, 28, 218, 0.24]] },
  // Night from the start: the last of the glow goes, and the moon comes into its own.
  moon: { moon: true, hours: [[0, -9.5, 326, FAIR, 0.2, 32, 207, 0.34], [375, -13, 336, 0.3, 0.2, 30, 213, 0.44], [645, -16, 344, 0.25, 0.2, 28, 218, 0.5]] },
  // The cloud closes over the afterglow, and from the broadcast there is nothing but the lamps.
  dark: { moon: false, hours: [[0, -8.5, 324, 0.7, 0.5, 0, 207, 0], [200, -10, 328, 0.84, 0.7, 0, 207, 0], [375, -11.5, 331, 0.95, 0.8, 0, 207, 0], [645, -13, 336, 0.95, 0.8, 0, 207, 0]] },
};

/** The look of a night at `t` s of the mission's clock; undefined for today's sky. */
export function nightLook(which: Night6, t: number): NightLook | undefined {
  if (which === 'today') return undefined;
  const { hours: H, moon } = HOURS[which];
  let i = 1;
  while (i < H.length - 1 && H[i]![0] < t) i++;
  const a = H[i - 1]!;
  const b = H[i]!;
  const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const at = (j: number) => a[j]! + (b[j]! - a[j]!) * k;
  return { sunElevationDeg: at(1), sunAzimuthDeg: at(2), cloud: at(3), lowCloud: at(4), moon: moon ? { el: at(5), az: at(6), light: at(7) } : undefined };
}
