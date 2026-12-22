/**
 * (habitat, O-80) Each kind of place in the real town sounds of its own things: what SoundWatch reads at a dozen named
 * spots, the beds that makes, how loud each is reckoned to be (src/gull/app/sound/fx/reckon.ts), and that the loudest
 * two of what is particular to a place differ from one kind of place to any other. The wind and the gull's own rush
 * are everywhere and count for nothing here. The owner: "the sounds don't change enough across various parts of land
 * and water".
 */
import { describe, expect, it } from 'vitest';
import { LOOPS } from '../../src/gull/app/sound/recipes';
import { reckonBed } from '../../src/gull/app/sound/fx/reckon';
import { fallOff } from '../../src/gull/app/sound/fx/mix';
import { SoundWatch, bedsFor, type SceneState } from '../../src/gull/game/soundscape';
import { listenAt } from './soundPlaces';
import { woodsLand } from './woodsCover';

interface Spot {
  kind: string;
  where: string;
  e: number;
  n: number;
  /** Over what is under it (m); 0 is on its feet or afloat. */
  up: number;
  /** Water level (m ODN): low water where it matters. */
  level?: number;
  /** One of these leads. */
  leads: string[];
}

const HIGH = 2.06;
const LOW = -0.4;
const SPOTS: Spot[] = [
  { kind: 'quay', where: 'the Embankment’s rail', e: -262, n: 420, up: 0, leads: ['bed_town'] },
  { kind: 'quay', where: 'the Boat Float’s mud at low water', e: -317, n: 394, up: 0, level: LOW, leads: ['bed_town'] },
  { kind: 'river', where: 'mid-river off the station', e: -120, n: 700, up: 3, leads: ['bed_river', 'bed_reach', 'halyards', 'bed_gulls'] },
  { kind: 'street', where: 'Foss Street', e: -446, n: 460, up: 0, leads: ['bed_town'] },
  { kind: 'gardens', where: 'a lane on the hill', e: -560, n: 300, up: 0, leads: ['bed_gardens'] },
  { kind: 'gardens', where: 'Townstal', e: -1500, n: 250, up: 2, leads: ['bed_gardens'] },
  { kind: 'wood', where: 'the wood above Kingswear', e: 582, n: 131, up: 8, leads: ['bed_wood', 'bed_trees'] },
  { kind: 'wood', where: 'Gallants Bower', e: 198, n: -614, up: 8, leads: ['bed_wood', 'bed_trees'] },
  { kind: 'field', where: 'the hill’s top', e: -1300, n: -200, up: 5, leads: ['bed_fields'] },
  { kind: 'creek', where: 'Old Mill Creek at low water', e: -1060, n: 1375, up: 0, level: LOW, leads: ['bed_creek'] },
  { kind: 'cliff', where: 'the rocks under the Old Battery', e: 520, n: -760, up: 3, leads: ['bed_surf'] },
  { kind: 'sea', where: 'the Range', e: 1050, n: -1250, up: 0, leads: ['bed_swell'] },
];

/** Let the ear settle at a place, then what it reads there. */
function settle(s: Spot): SceneState {
  const m = listenAt(s.level ?? HIGH);
  const { e, n } = s;
  m.gull.pos = { e, n, h: Math.max(m.world.waterLevel, m.world.surfaceAt(e, n).h) + s.up };
  m.gull.mode = s.up > 0.5 ? 1 : 0;
  const w = new SoundWatch();
  let scene = w.step(m, 0.1, woodsLand).scene;
  for (let i = 0; i < 40; i++) scene = w.step(m, 0.25, woodsLand).scene;
  return scene;
}

const EVERYWHERE = new Set(['bed_wind', 'bed_air']);

/** What is heard at a place, loudest first (dB), without what is heard everywhere. */
function heard(scene: SceneState, me: { e: number; n: number; h: number }): { name: string; db: number }[] {
  return bedsFor(scene)
    .filter((b) => !EVERYWHERE.has(b.name))
    .map((b) => {
      const d = b.at ? Math.hypot(b.at.e - me.e, b.at.n - me.n, b.at.h - me.h) : 0;
      return { name: b.key ?? b.name, db: reckonBed(b.name, b.tone ?? 0) + 20 * Math.log10(b.gain * (b.at ? fallOff(d, LOOPS[b.name]!.ref ?? 20) : 1)) };
    })
    .sort((a, b) => b.db - a.db);
}

describe('(habitat) the real town, by ear', () => {
  const at = SPOTS.map((s) => {
    const scene = settle(s);
    const m = listenAt(s.level ?? HIGH);
    const list = heard(scene, { e: s.e, n: s.n, h: Math.max(m.world.waterLevel, m.world.surfaceAt(s.e, s.n).h) + s.up });
    return { s, scene, list };
  });

  it('leads with what belongs to each place', () => {
    for (const { s, scene, list } of at) {
      const f = (k: keyof SceneState) => Number(scene[k] ?? 0).toFixed(2);
      console.log(`${s.where}: ${list.slice(0, 5).map((x) => `${x.name} ${x.db.toFixed(0)}`).join(', ')}  [shore ${f('shore')} sea ${f('sea')} trees ${f('trees')} built ${f('built')} people ${f('people')} field ${f('field')} mud ${f('mud')} bare ${f('bare')} surf ${f('surf')} quay ${f('quay')} clear ${f('clear')}]`);
    }
    for (const { s, list } of at) expect(s.leads, `${s.where}: ${list.slice(0, 4).map((x) => `${x.name} ${x.db.toFixed(0)}`).join(', ')}`).toContain(list[0]!.name);
  });

  it('has no two kinds of place with the same loudest two', () => {
    const two = (l: { name: string }[]) => l.slice(0, 2).map((x) => x.name).sort().join(' + ');
    for (const a of at) for (const b of at) if (a.s.kind < b.s.kind) expect(two(a.list), `${a.s.where} and ${b.s.where}`).not.toBe(two(b.list));
  });

  it('does not flutter at a boundary: a gull circling on the Embankment’s edge', () => {
    const m = listenAt(HIGH);
    const w = new SoundWatch();
    const course = new Map<string, number[]>();
    const dt = 0.1;
    for (let i = 0; i < 600; i++) {
      // Fifteen metres round the rail in ten seconds: half of it over the quay, half over the water.
      const a = (2 * Math.PI * i * dt) / 10;
      m.gull.pos = { e: -258 + 15 * Math.sin(a), n: 420 + 15 * Math.cos(a), h: 10 };
      m.gull.mode = 1;
      const beds = bedsFor(w.step(m, dt, woodsLand).scene);
      for (const name of ['bed_town', 'bed_water', 'bed_quay', 'bed_gulls', 'bed_river', 'bed_gardens', 'bed_wind']) {
        const g = beds.filter((b) => b.name === name).reduce((s, b) => s + b.gain, 0);
        course.set(name, [...(course.get(name) ?? []), g]);
      }
    }
    for (const [name, g] of course) {
      const late = g.slice(100);
      // Never a jump, and no more than a rise and a fall a turn or two.
      for (let i = 1; i < late.length; i++) expect(Math.abs(late[i]! - late[i - 1]!), name).toBeLessThan(0.15);
      let turns = 0;
      let dir = 0;
      let ext = late[0]!;
      for (const x of late) {
        if (dir >= 0 && x < ext - 0.1) [dir, ext, turns] = [-1, x, turns + 1];
        else if (dir <= 0 && x > ext + 0.1) [dir, ext, turns] = [1, x, turns + 1];
        else if ((dir >= 0 && x > ext) || (dir < 0 && x < ext)) ext = x;
      }
      expect(turns, `${name} rises and falls`).toBeLessThanOrEqual(21);
    }
  });

  it('goes from one place to the next in two to four seconds', () => {
    const m = listenAt(HIGH);
    const w = new SoundWatch();
    const go = (e: number, n: number, up: number) => (m.gull.pos = { e, n, h: Math.max(HIGH, m.world.surfaceAt(e, n).h) + up });
    go(-560, 300, 8);
    for (let i = 0; i < 100; i++) w.step(m, 0.1, woodsLand);
    go(582, 131, 8);
    const g: number[] = [];
    for (let i = 0; i < 100; i++) g.push(bedsFor(w.step(m, 0.1, woodsLand).scene).find((b) => b.name === 'bed_wood')?.gain ?? 0);
    const t90 = g.findIndex((x) => x > 0.9 * g[99]!) / 10;
    expect(g[99]).toBeGreaterThan(0.5);
    expect(t90).toBeGreaterThan(1.5);
    expect(t90).toBeLessThan(4.5);
  });
});
