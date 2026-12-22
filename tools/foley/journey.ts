/**
 * (habitat) Two minutes and three quarters on the wing through every kind of place there is, over the real town: the
 * tests' baked town with the game's own SoundWatch reading it at each moment (tests/gull/soundPlaces.ts), so what
 * changes in the render changes for the reasons it changes in the game. It is the quickest way to hear whether the
 * places differ: the Embankment's quay, the moorings, mid-river, Kingswear, the wood over it, the Dartmouth side's
 * gardens and hill, the creek at low water, down river, the castle's rocks and the Range. The gull goes about at twice
 * a gull's speed between places, or it would take a quarter of an hour.
 */
import { SoundWatch } from '../../src/gull/game/soundscape';
import { woodsLand } from '../../tests/gull/woodsCover';
import { listenAt } from '../../tests/gull/soundPlaces';
import type { Rng } from '../../src/gull/app/sound/fx/rng';
import type { Moment } from './scene';

interface Waypoint {
  t: number;
  place: string;
  e: number;
  n: number;
  /** Over what is under it (m); 0 on its feet or afloat. */
  up: number;
}

/** Where the gull is when, joined straight; two alike hold it there. */
export const WAYPOINTS: readonly Waypoint[] = [
  { t: 0, place: 'the Embankment’s rail', e: -262, n: 420, up: 0 },
  { t: 12, place: 'off over the moorings', e: -262, n: 420, up: 0 },
  { t: 20, place: 'low over the moorings', e: -130, n: 300, up: 7 },
  { t: 28, place: 'mid-river, climbing', e: -60, n: 260, up: 40 },
  { t: 36, place: 'Kingswear’s roofs', e: 60, n: 60, up: 12 },
  { t: 46, place: 'the wood above Kingswear', e: 480, n: 110, up: 10 },
  { t: 62, place: 'back over the river, high', e: 560, n: 130, up: 10 },
  { t: 74, place: 'the gardens on the hill', e: -560, n: 300, up: 10 },
  { t: 86, place: 'up to the hill’s fields', e: -620, n: 280, up: 6 },
  { t: 94, place: 'the hill’s fields', e: -1300, n: -100, up: 8 },
  { t: 110, place: 'down to the creek', e: -1300, n: -240, up: 8 },
  { t: 120, place: 'Old Mill Creek at low water', e: -1060, n: 1375, up: 3 },
  { t: 136, place: 'down river', e: -1000, n: 1385, up: 2 },
  { t: 146, place: 'the castle’s rocks', e: 520, n: -760, up: 6 },
  { t: 160, place: 'out into the Range', e: 540, n: -770, up: 4 },
  { t: 166, place: 'the Range', e: 1050, n: -1250, up: 3 },
  { t: 180, place: 'the Range', e: 1080, n: -1290, up: 1 },
];

export function journey(): { secs: number; moment: (t: number) => Moment; shots: (r: Rng, secs: number) => { t: number; name: string; gainDb?: number; rate?: number }[] } {
  const secs = WAYPOINTS[WAYPOINTS.length - 1]!.t;
  // Low water: the creek is bare and the Boat Float too.
  const m = listenAt(-0.4, 'free', 11);
  const watch = new SoundWatch();
  let last = -1;
  const moment = (t: number): Moment => {
    let i = 0;
    while (i < WAYPOINTS.length - 2 && t >= WAYPOINTS[i + 1]!.t) i++;
    const a = WAYPOINTS[i]!;
    const b = WAYPOINTS[i + 1]!;
    const k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
    const e = a.e + (b.e - a.e) * k;
    const n = a.n + (b.n - a.n) * k;
    const up = a.up + (b.up - a.up) * k;
    const ground = Math.max(m.world.waterLevel, m.world.surfaceAt(e, n).h);
    m.gull.pos = { e, n, h: ground + up };
    m.gull.mode = up > 0.5 ? 1 : 0;
    m.gull.airSpeed = up > 0.5 ? 11 : 0;
    const dt = last < 0 ? 0.1 : Math.max(0.01, t - last);
    last = t;
    const { scene } = watch.step(m, dt, woodsLand);
    return { state: { ...scene, sources: [...scene.sources] }, me: { ...m.gull.pos }, yaw: Math.atan2(b.e - a.e, b.n - a.n) };
  };
  return {
    secs,
    moment,
    shots: (r) => {
      const out: { t: number; name: string; gainDb?: number; rate?: number }[] = [];
      for (let t = 12; t < secs; t += 6 + r() * 7) {
        const n = 3 + Math.floor(r() * 5);
        for (let i = 0; i < n; i++) out.push({ t: t + i * 0.32, name: 'flap', gainDb: -8, rate: 0.9 + 0.2 * r() });
      }
      return out;
    },
  };
}
