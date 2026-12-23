/**
 * The churches and chapels as themselves (agent churches, docs/1967/churches.md): which footprint is which church, that
 * none takes the shader's office windows, that each builds its stone details into the landmark kit, that the thin
 * uprights (spirelets, finials, vanes, the flagstaff) reach the collision's posts, that the churchyards keep off the
 * buildings and roads, and that the perches File 1, 2, 3 and 6 and the survey stand on are where they were.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { STATIONS } from '../../src/gull/game/survey';
import { M3 } from '../../src/gull/game/m3';
import { M6 } from '../../src/gull/game/m6route';
import { KIT_FACE, Kit, LANDMARKS, PETROX_TOWER, PETROX_TOWER_TOP, WIN, buildExtra, landmarkFor } from '../../src/render/landmarks';
import { PETROX_EAVES } from '../../src/render/layout67/petroxYard';
import { churchPosts } from '../../src/render/landmarks67/churchPosts';
import { archRise, makeChurchGround, roofModel, setChurchGround } from '../../src/render/landmarks67/churches';
import { realTown } from './realtown';

const f = JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures;

const CHURCHES: [string, string | null][] = [
  ['st-saviours', "St Saviour's"],
  ['st-petrox', 'St. Petrox'],
  ['st-thomas-kingswear', 'St Thomas of Canterbury'],
  ['st-clements-townstal', "Saint Clement's"],
  ['st-john-baptist', 'St John the Baptist'],
  ['st-barnabas', 'St. Barnabus'],
  ['flavel-chapel', 'Flavel Church'],
  ['foss-street-chapel', 'Foss Street Chapel'],
  ['kingswear-chapel', null],
];

const ccw = (r: readonly (readonly [number, number])[]): [number, number][] => {
  let a = 0;
  for (let i = 0; i < r.length; i++) a += r[i]![0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * r[i]![1];
  return (a >= 0 ? [...r] : [...r].reverse()) as [number, number][];
};

describe('the churches and chapels', () => {
  it('each is one footprint, the one the map names, and draws its windows in stone, not in the shader', () => {
    for (const [id, name] of CHURCHES) {
      const hits = f.buildings.filter((b) => landmarkFor(b.r)?.id === id);
      expect(hits.length, id).toBe(1);
      if (name) expect(hits[0]!.n, id).toBe(name);
      expect(landmarkFor(hits[0]!.r)!.win, id).toBe(WIN.none);
    }
  });

  it('no church or chapel the map names in the play area is left to the generic rule', () => {
    for (const b of f.buildings) {
      const ce = b.r.reduce((a, p) => a + p[0], 0) / b.r.length;
      const cn = b.r.reduce((a, p) => a + p[1], 0) / b.r.length;
      const inPlay = ce > -1300 && ce < 600 && cn > -800 && cn < 1400;
      const churchy = b.c === 'church' || b.c === 'chapel' || /chapel|church|^st\.? |^saint /i.test(b.n ?? '');
      // The College's chapel lies inside the College's outline and is not drawn apart from it (docs/1967/churches.md).
      if (inPlay && churchy && b.n !== 'College Chapel') expect(landmarkFor(b.r), b.n ?? '').toBeDefined();
    }
  });

  it('build their details into the kit, and their thin uprights into the posts', () => {
    const kit = new Kit();
    kit.fine = new Kit();
    // A ground with nothing on it but the buildings, so that the churchyards are laid as in the town.
    setChurchGround(makeChurchGround(f.buildings.map((b) => b.r), () => 20, () => false));
    for (const [id] of CHURCHES) {
      const b = f.buildings.find((x) => landmarkFor(x.r)?.id === id)!;
      const spec = landmarkFor(b.r)!;
      const before = kit.pos.length;
      const h = spec.heights;
      for (const x of spec.extras?.(h?.base ?? b.b, h?.top ?? b.t, ccw(b.r)) ?? []) buildExtra(kit, x);
      expect(kit.pos.length - before, id).toBeGreaterThan(3000);
    }
    setChurchGround(undefined);
    const posts = churchPosts();
    // St Saviour's four spirelets, St Clement's four finials and flagstaff, the vanes of St Petrox and St Thomas.
    expect(posts.filter((p) => p.what === 'pinnacle spirelet').length).toBe(4);
    expect(posts.filter((p) => p.what.includes("St Clement's")).length).toBe(5);
    expect(posts.some((p) => p.what.includes('Petrox'))).toBe(true);
    expect(posts.some((p) => p.what.includes('Thomas'))).toBe(true);
    for (const p of posts) expect(p.radius).toBeGreaterThan(0.05);
    // St Saviour's flagstaff (the owner, 11 December: the parish's notice says whose it is): on the tower's leads as
    // baked, clear of File 3's sergeant in the middle of the roof and of the survey's station on the east battlement.
    const staff = posts.find((p) => p.what === "St Saviour's flagstaff")!;
    expect(staff).toBeDefined();
    expect(Math.abs(realTown().footAt(staff.e, staff.n) - staff.ground)).toBeLessThan(0.1);
    expect(Math.hypot(staff.e - M3.tower.e, staff.n - M3.tower.n)).toBeGreaterThan(1.8);
    const station = STATIONS.find((s) => s.id === 'st-saviours')!;
    expect(Math.hypot(staff.e - station.e, staff.n - station.n)).toBeGreaterThan(3);
    // The headstones and paths are drawing only: everything in the churchyards is in the fine kit.
    expect(kit.fine.pos.length).toBeGreaterThan(10000);
  });

  it('are walled in the stone of their list entries: rubble where the entry says rubble, and nowhere else (D169)', () => {
    // [the builder's walls in rubble, the kit's own walling (buttresses, a tower, a turret) in rubble]
    const STONE: Record<string, [boolean, boolean]> = {
      'st-saviours': [true, true], // local stone rubble
      'st-clements-townstal': [true, true], // local stone rubble; the tower with it
      'st-john-baptist': [true, true], // limestone rubble; its buttresses
      'st-barnabas': [true, true], // limestone rubble; its two turrets' shafts
      'flavel-chapel': [true, true], // snecked limestone (squared rubble)
      'st-thomas-kingswear': [true, true], // limestone rubble; the tower slate rubble
      'st-petrox': [false, true], // roughcast, "stone bare on the tower"
      'foss-street-chapel': [false, false], // rendered (assumed)
      'kingswear-chapel': [true, false], // "grey slatestone rubble", as its own entry here has it (assumed); no buttress
    };
    setChurchGround(makeChurchGround(f.buildings.map((b) => b.r), () => 20, () => false));
    for (const [id] of CHURCHES) {
      const b = f.buildings.find((x) => landmarkFor(x.r)?.id === id)!;
      const spec = landmarkFor(b.r)!;
      const kit = new Kit();
      kit.fine = new Kit();
      const h = spec.heights;
      for (const x of spec.extras?.(h?.base ?? b.b, h?.top ?? b.t, ccw(b.r)) ?? []) buildExtra(kit, x);
      const [walls, own] = STONE[id]!;
      expect(spec.masonry === true, `${id}: the walls`).toBe(walls);
      expect(kit.face.some((k) => k === KIT_FACE.rubble), `${id}: its own walling`).toBe(own);
      // A builder hands the kit back plain: the next landmark's paint is not drawn as stone.
      expect(kit.surface, id).toBe(KIT_FACE.plain);
      // Dressings stay dressed: most of what a church adds to its walls is plain stone and lead.
      if (own) expect(kit.face.filter((k) => k === KIT_FACE.plain).length, id).toBeGreaterThan(kit.face.length * 0.3);
    }
    setChurchGround(undefined);
  });

  it('keep the churchyards off buildings and roads', () => {
    const rings = f.buildings.map((b) => b.r);
    const g = makeChurchGround(rings, () => 20, (e) => e > 0);
    const b = f.buildings.find((x) => landmarkFor(x.r)?.id === 'st-saviours')!;
    expect(g.free(-396, 346)).toBe(false);
    expect(g.free(10, 10)).toBe(false);
    expect(makeChurchGround(rings, () => 1, () => false).free(-1000, 0)).toBe(false);
    void b;
  });

  it('keep the perches and stations they carry: St Saviour\'s tower and roof, St Petrox\'s tower', () => {
    const sv = STATIONS.find((s) => s.id === 'st-saviours')!;
    expect([sv.e, sv.n]).toEqual([-411.25, 346]);
    // File 6's perch is on the tower, wherever the tower stands (the lead, O-11: on the church's own outline).
    expect(M6.petrox).toEqual({ e: PETROX_TOWER.at[0], n: PETROX_TOWER.at[1] });
    expect(PETROX_TOWER.at).toEqual([502.8, -648.9]);
    const petrox = LANDMARKS.find((l) => l.id === 'st-petrox')!;
    // The tower's top is the data's top, as before; the nave and aisle are roofed lower than it.
    expect(PETROX_TOWER_TOP).toBe(23.3);
    // (castleway, D98) 4.4 m over the floor at its doors, on the yard cut for it (it was 12.4 m, 0.8 m over the bank).
    expect(petrox.heights!.eaves).toBe(PETROX_EAVES);
    // St Saviour's roof (Files 1 and 2 perch on it) is the town's gabled roof as before: the same eaves and ridge.
    const b = f.buildings.find((x) => landmarkFor(x.r)?.id === 'st-saviours')!;
    const roof = roofModel(ccw(b.r), b.b, b.t);
    expect(roof.eaves).toBeCloseTo(10.3, 5);
    expect(roof.ridge).toBeCloseTo(14.3, 5);
  });

  it('draw pointed heads that rise as a pointed arch does', () => {
    expect(archRise('round', 2)).toBeCloseTo(1, 5);
    expect(archRise('pointed', 2)).toBeCloseTo(Math.sqrt(3), 5);
    expect(archRise('lancet', 1)).toBeGreaterThan(archRise('pointed', 1));
    expect(archRise('drop', 2)).toBeLessThan(archRise('pointed', 2));
    expect(archRise('square', 2)).toBe(0);
  });
});
