/**
 * (habitat) The real town as the ear has it, for tests/gull/soundPlaces.test.ts and tools/foley/journey.ts: the baked
 * town with its bare ground under the roofs (the tests' town has none, so no roof stands over anything there and
 * every street read as open ground), the stand-in for the woods, and stand-ins for who and what is about: people by
 * the counts read in the running game, boats where the bake moors them.
 */
import { World } from '../../src/gull/game/world';
import type { SoundSubject } from '../../src/gull/game/soundscape';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';

/** How many people are about within 55 m of these (the game's own counts where the lead read them; the rest by the street's plan). */
const PEOPLE: readonly [e: number, n: number, count: number][] = [
  [-262, 420, 92],
  [26, 50, 75],
  [-317, 394, 40],
  [-446, 460, 14],
  [-383, 423, 25],
];
const RING: readonly number[] = [0, 0.4, 0.75];

type Thing = { kind: string; solid: boolean; pose: { e: number; n: number; h: number }; vel: { e: number; n: number; h: number }; id: string };

let world: { [level: number]: World } = {};
let things: Thing[] | undefined;

/** The world at a water level, with the bare ground the game has. */
export function soundWorld(level: number): World {
  const was = world[level];
  if (was) return was;
  const w = realTown(level);
  (w as unknown as { ground: (e: number, n: number) => number }).ground = realTownData().groundAt;
  world = { ...world, [level]: w };
  return w;
}

function about(): Thing[] {
  if (things) return things;
  things = [];
  const still = { e: 0, n: 0, h: 0 };
  for (const [e, n, count] of PEOPLE) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4;
      const r = 50 * RING[i % RING.length]!;
      things.push({ kind: 'person', solid: true, pose: { e: e + r * Math.sin(a), n: n + r * Math.cos(a), h: 3 }, vel: still, id: `p${e}:${i}` });
    }
  }
  const moored = realScenery().find((l) => l.kind === 'moorings') as unknown as { things: { at: number[] }[] } | undefined;
  for (const [i, m] of (moored?.things ?? []).entries()) things.push({ kind: 'boat', solid: true, pose: { e: m.at[0]!, n: m.at[1]!, h: 1 }, vel: still, id: `b${i}` });
  return things;
}

/** A mission-shaped thing for SoundWatch to watch: a gull at a place, on the wing or on its feet. */
export function listenAt(level: number, file = 'free', windKn = 9): SoundSubject {
  const w = soundWorld(level);
  const base = Object.create(w) as World;
  Object.defineProperty(base, 'movers', { value: { all: about(), driver: () => undefined, near: () => undefined } });
  Object.defineProperty(base, 'windSpec', { value: { ...w.windSpec, speed: windKn * 0.5144 } });
  return {
    id: file,
    completed: false,
    gull: { pos: { e: 0, n: 0, h: 3 }, vel: { e: 0, n: 0, h: 0 }, mode: 0, airSpeed: 0, diving: false, walkPhase: 0, wind: { e: windKn * 0.5144, n: 0, h: 0 } },
    world: base,
    guards: [],
    props: [],
    alert: { level: 0, toppedOut: false },
    darkness: () => undefined,
    visibility: () => undefined,
  } as unknown as SoundSubject;
}
