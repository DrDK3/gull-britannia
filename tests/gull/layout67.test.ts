import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { modernBuilding, modernRoad, roads1967 } from '../../src/gull/view/era1967';
import { buildLayout67 } from '../../src/render/layout67';
import { repaintDrape } from '../../src/render/layout67/ground';
import { AREAS, BUILDINGS_1967, LAMPS, SIDINGS, TURNTABLE, WAGONS, WHARF_ROAD, YARD_THINGS, along, inside, lineLength, type Pt } from '../../src/render/layout67/plan';
import { KEEP_CLEAR } from '../../src/render/period/street';
import type { RoadsData } from '../../src/render/population';
import { realTownData } from '../fabric/realData';

const GEO = new URL('../../public/geo/', import.meta.url);
const today = JSON.parse(readFileSync(new URL('features.json', GEO), 'utf8')) as DartFeatures;
const roadsToday = JSON.parse(readFileSync(new URL('roads.json', GEO), 'utf8')) as RoadsData;
const centre = (r: readonly (readonly [number, number])[]) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length] as const;

/** Every point of the new structures (sidings every metre, the turntable's rim, wagons, lamps). */
function newPoints(): Pt[] {
  const pts: Pt[] = [];
  for (const s of SIDINGS) for (let x = 0; x <= lineLength(s.line); x += 1) {
    const p = along(s.line, x);
    pts.push([p.e, p.n]);
  }
  for (let a = 0; a < 360; a += 15) pts.push([TURNTABLE.e + TURNTABLE.r * Math.sin((a * Math.PI) / 180), TURNTABLE.n + TURNTABLE.r * Math.cos((a * Math.PI) / 180)]);
  // (grounds) wagons also stand on the wharf road's flush rails, and the yard's things lie beside the lines.
  const lineOf = (id: string) => (id === 'wharf-road' ? WHARF_ROAD : SIDINGS.find((x) => x.id === id)!.line);
  for (const w of WAGONS) {
    const p = along(lineOf(w.siding), w.s);
    pts.push([p.e, p.n]);
  }
  for (const y of YARD_THINGS) {
    const p = along(lineOf(y.line), y.s);
    pts.push([p.e - p.dn * y.c, p.n + p.de * y.c]);
  }
  pts.push(...LAMPS);
  return pts;
}

describe('layout 1967: Kingswear goods yard', () => {
  it('removes the boatyard sheds on the yard and nothing that stood on the c. 1960 sheet beside it', () => {
    const yard = AREAS.find((a) => a.id === 'kingswear-yard')!;
    const gone = today.buildings.filter((b) => {
      const [e, n] = centre(b.r);
      return inside(yard.ring, e, n);
    });
    // Ten footprints: Darthaven's sheds, office and stores (docs/1967/layout.md lists them).
    expect(gone.length).toBe(10);
    for (const b of gone) expect(modernBuilding(b)).toBe(true);
    // The terraces of Lower Contour Road and the station stay.
    const kept = realTownData().features.buildings;
    for (const [e, n] of [[272.9, 216.9], [324.3, 261.4], [336, 268.2], [157.6, 129.1], [234.9, 173.2]] as const) {
      expect(kept.some((b) => Math.hypot(centre(b.r)[0] - e, centre(b.r)[1] - n) < 1)).toBe(true);
    }
  });

  it('stands nothing new inside a kept building, a mission’s ground, the water or a kept road', () => {
    const t = realTownData();
    const kept = t.features.buildings;
    const roads = roads1967(roadsToday);
    const pts = newPoints();
    for (const [e, n] of pts) {
      for (const b of kept) {
        const [ce, cn] = centre(b.r);
        if (Math.hypot(ce - e, cn - n) > 60) continue;
        expect(inside(b.r, e, n), `(${e.toFixed(1)}, ${n.toFixed(1)}) inside a building at (${ce.toFixed(0)}, ${cn.toFixed(0)})`).toBe(false);
      }
      for (const k of KEEP_CLEAR) expect(Math.hypot(e - k.e, n - k.n), k.why).toBeGreaterThan(k.r);
      expect(t.groundAt(e, n), `(${e}, ${n}) in the water`).toBeGreaterThan(2.5);
    }
    // No lamp or wagon on a road that is still drawn.
    for (const [e, n] of [...LAMPS]) {
      for (const r of roads.roads) {
        if (r.c === 'f' || r.c === 'x') continue;
        for (let i = 1; i < r.l.length; i++) {
          const [ae, an] = r.l[i - 1]!;
          const [be, bn] = r.l[i]!;
          const l2 = (be - ae) ** 2 + (bn - an) ** 2 || 1;
          const u = Math.max(0, Math.min(1, ((e - ae) * (be - ae) + (n - an) * (bn - an)) / l2));
          expect(Math.hypot(ae + (be - ae) * u - e, an + (bn - an) * u - n), `lamp (${e}, ${n}) on ${r.n ?? r.c}`).toBeGreaterThan(2.5);
        }
      }
    }
  });

  it('keeps the sidings clear of the running lines once they have left them', () => {
    const lines = today.railway!.lines;
    for (const s of SIDINGS) {
      const len = lineLength(s.line);
      // A turnout parts slowly: a 1-in-8 leaves 3.6 m between centres about 29 m on. A road with no stop (the wharf's
      // of 1967) runs into another by a turnout at its far end, and closes in again over its last 40 m.
      for (let x = 25; x <= (s.buffer ? len : len - 40); x += 1) {
        const p = along(s.line, x);
        let best = Infinity;
        for (const l of lines) for (let i = 1; i < l.line.length; i++) {
          const [ae, an] = l.line[i - 1]!;
          const [be, bn] = l.line[i]!;
          const l2 = (be - ae) ** 2 + (bn - an) ** 2 || 1;
          const u = Math.max(0, Math.min(1, ((p.e - ae) * (be - ae) + (p.n - an) * (bn - an)) / l2));
          best = Math.min(best, Math.hypot(ae + (be - ae) * u - p.e, an + (bn - an) * u - p.n));
        }
        expect(best, `${s.id} at ${x} m`).toBeGreaterThan(3.6);
      }
    }
  });

  it('takes away the car park lanes on the yard and no through road', () => {
    const gone = roadsToday.roads.filter(modernRoad);
    expect(gone.length).toBeGreaterThan(0);
    // No through road goes by area; only College Way's 1969 line goes, by name.
    for (const r of gone) if (r.n !== 'College Way') expect(['p', 's', 't'], r.n).not.toContain(r.c);
    const kept = roads1967(roadsToday).roads;
    expect(kept.some((r) => r.n === 'Lower Contour Road')).toBe(true);
    expect(kept.length + gone.length).toBe(roadsToday.roads.length);
  });

  it('repaints the drape only over the areas', () => {
    const spec = { nx: 60, ny: 60, cell: 10, e0: 0, n0: 0 };
    const px = new Uint8ClampedArray(60 * 60 * 4).fill(200);
    const changed = repaintDrape(px, spec);
    expect(changed).toBeGreaterThan(50);
    // A pixel far from every area keeps its colour; one in the middle of the yard is the ballast's.
    const at = (e: number, n: number) => ((spec.ny - 1 - Math.floor(n / 10)) * spec.nx + Math.floor(e / 10)) * 4;
    expect(px[at(15, 585)]).toBe(200);
    expect(px[at(265, 285)]!).toBeLessThan(130);
  });

  it('builds without a document, in one mesh, within its budget', () => {
    const y = buildLayout67({ ground: () => 4, detail: 'high' });
    expect(y.group.children.length).toBe(4); // (goods) and the yard's crane; (grounds) the merged yard, its drawing-only small things, the parked cars
    expect(y.stats.wagons).toBe(WAGONS.length);
    expect(y.stats.sidingsM).toBeGreaterThan(300);
    expect(y.stats.triangles).toBeLessThan(40000);
    const low = buildLayout67({ ground: () => 4, detail: 'low' });
    expect(low.stats.triangles).toBeLessThan(y.stats.triangles);
  });
});

describe('layout 1967: Mayor\'s Avenue and the North Embankment', () => {
  const ids = new Set(BUILDINGS_1967.map((b) => b.id));
  const isNew = (b: DartFeatures['buildings'][number]) => BUILDINGS_1967.some((x) => x.r[0]![0] === b.r[0]![0] && x.r[0]![1] === b.r[0]![1] && x.t === b.t);

  it('puts The Cinema back where the clinic stands, and the works on the North Embankment', () => {
    const f = realTownData().features.buildings;
    expect(f.some((b) => b.n === 'Dartmouth Clinic')).toBe(false);
    expect(f.some((b) => b.n === 'The Cinema')).toBe(true);
    expect(f.filter(isNew).length).toBe(ids.size);
    expect(f.some((b) => b.n === 'Marks & Spencer' || b.n === 'Vavasour House')).toBe(false);
  });

  it('overlaps no building it keeps, and stays off the missions’ ground', () => {
    const kept = realTownData().features.buildings.filter((b) => !isNew(b));
    for (const nb of BUILDINGS_1967) {
      const pts: Pt[] = [...nb.r, [centre(nb.r)[0], centre(nb.r)[1]]];
      for (const b of kept) {
        const [ce, cn] = centre(b.r);
        if (Math.hypot(ce - centre(nb.r)[0], cn - centre(nb.r)[1]) > 60) continue;
        for (const [e, n] of pts) expect(inside(b.r, e, n), `${nb.id}: (${e}, ${n}) inside (${ce.toFixed(0)}, ${cn.toFixed(0)})`).toBe(false);
        for (const [e, n] of b.r) expect(inside(nb.r, e, n), `${nb.id} holds a corner of (${ce.toFixed(0)}, ${cn.toFixed(0)})`).toBe(false);
      }
      for (const [e, n] of pts) for (const k of KEEP_CLEAR) expect(Math.hypot(e - k.e, n - k.n), `${nb.id} in ${k.why}`).toBeGreaterThan(k.r);
    }
  });

  it('keeps the bus park and the works yards tarred, and removes nothing by area there', () => {
    for (const id of ['bus-park', 'north-embankment-works']) {
      const a = AREAS.find((x) => x.id === id)!;
      expect(a.ground).toBe('tarmac');
      expect(a.buildings).toBe(false);
      expect(a.roads).toBe(false);
    }
  });
});

describe('layout 1967: College Way and the Mount Boone estate', () => {
  it('takes away College Way across the valley and the estate roads, keeping its older east end and Townstal Road', () => {
    const gone = roadsToday.roads.filter(modernRoad);
    const cw = roadsToday.roads.filter((r) => r.n === 'College Way');
    const cwGone = cw.filter((r) => gone.includes(r));
    expect(cwGone.length).toBe(1);
    expect(Math.min(...cwGone[0]!.l.map((p) => p[0]))).toBeLessThan(-1100);
    expect(cw.filter((r) => !gone.includes(r)).every((r) => r.l.some((p) => p[0] > -500))).toBe(true);
    for (const name of ['Mount Boone Way', 'Redwalls Meadow']) {
      expect(roadsToday.roads.filter((r) => r.n === name).every((r) => gone.includes(r)), name).toBe(true);
    }
    const kept = roads1967(roadsToday).roads;
    for (const name of ['Townstal Road', 'Clarence Hill', 'Townstal Pathfields']) expect(kept.some((r) => r.n === name), name).toBe(true);
  });

  it('returns the estate to fields and keeps the houses the c. 1960 sheet shows beside it', () => {
    const area = AREAS.find((a) => a.id === 'mount-boone')!;
    const gone = today.buildings.filter((b) => inside(area.ring, ...centre(b.r)));
    expect(gone.length).toBeGreaterThan(50);
    for (const b of gone) expect(modernBuilding(b)).toBe(true);
    const kept = realTownData().features.buildings;
    // Townstal Road's older houses south of the estate, and Townstal's farm buildings west of it.
    for (const [e, n] of [[-1161, 522.2], [-1088.2, 510.6], [-1018.6, 503.2], [-953.1, 511.3], [-779.8, 514.6], [-1163.8, 614.5]] as const) {
      expect(kept.some((b) => Math.hypot(centre(b.r)[0] - e, centre(b.r)[1] - n) < 1), `(${e}, ${n})`).toBe(true);
    }
  });

  it('draws hedgebanks round the fields, off the roads and buildings', () => {
    const t = realTownData();
    const y = buildLayout67({ ground: t.groundAt, detail: 'high', free: (e, n) => t.net.surfaceAt(e, n) === undefined, buildings: t.features.buildings.map((b) => b.r) });
    expect(y.stats.hedgeM).toBeGreaterThan(300);
    expect(y.stats.triangles).toBeLessThan(60000);
  });
});
