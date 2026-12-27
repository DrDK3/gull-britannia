/**
 * What the street and the parks gained in June 1967 (docs/1967/additions-street.md; agent enrich2, O-98 parts C and D):
 * the kvass barrel, Punch and Judy, the Premier's bust, the railway's mechanical horse, the road gang and the chess
 * tables. What is true of every addition is held by additions.test.ts; here is what is true of these where they stand.
 */
import { describe, expect, it } from 'vitest';
import { ADDITION_FOLK, ADDITION_GROUP, ADDITION_PLACES, ADDITION_SHAPES, BU, BUST, additionFolkAt, additionFoot, additionsList, placeAt, type AdditionId } from '../../src/gull/game/additions67';
import { listSolids } from '../../src/gull/game/scenery';
import { BAND } from '../../src/render/period/band';
import { FILE_GROUND } from '../../src/render/period/crowd';
import { ADDITION_MODELS } from '../../src/render/additions67';
import { made } from '../../src/render/additions67/kit67';
import { word, wordPatches, wordWidth } from '../../src/render/additions67/lettering';
import { Airframe } from '../../src/gull/view/heliKit';
import { sideFrame } from '../../src/gull/view/skin';
import { planAvenueGardens, onBed } from '../../src/render/green/placeGreen';
import { MEMORIAL } from '../../src/render/landmarks67/monuments';
import { M1 } from '../../src/gull/game/m1';
import { realTownData } from '../fabric/realData';
import { notBaked, realTown } from './realtown';
import { streetOf } from './sceneryPlans';

const MINE = ['kvass', 'punch', 'bust', 'lorry', 'road-gang', 'chess', 'ice-cream', 'despatch', 'siren'] as const satisfies readonly AdditionId[];
const ground = (e: number, n: number) => realTownData().groundAt(e, n);

/** Points every 0.4 m over each solid part's plan, out to `room` round it, on the map. */
function* over(id: AdditionId, room: number): Generator<[number, number]> {
  for (const [x0, x1, z0, z1] of ADDITION_SHAPES[id]().b) {
    const [a, b, c, d] = [x0! - room, x1! + room, z0! - room, z1! + room];
    const [nx, nz] = [Math.ceil((b - a) / 0.4), Math.ceil((d - c) / 0.4)];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) yield placeAt(ADDITION_PLACES[id], a + ((b - a) * i) / nx, c + ((d - c) * j) / nz);
  }
}

describe('the street’s additions', () => {
  it('stand on level open ground: off every road and path, clear of buildings, trees and what is parked', () => {
    const w = realTown();
    const net = realTownData().net;
    for (const id of MINE) {
      const foot = additionFoot(id, ground);
      for (const [e, n] of over(id, 0.1)) {
        const g = ground(e, n);
        const at = `${id} at (${e.toFixed(1)}, ${n.toFixed(1)})`;
        expect(net.surfaceAt(e, n), `${at}: a road`).toBeUndefined();
        expect(w.cellTop(e, n) - g, `${at}: something over it`).toBeLessThan(0.5);
        expect(Math.abs(g - foot), `${at}: level`).toBeLessThan(0.25);
        expect(w.sceneryNear(e, n, 0.8).filter((s) => s.group !== id && s.h1 > g + 0.2).length, `${at}: a solid`).toBe(0);
      }
    }
  }, 300_000);

  it('leave the tank its round, the walkers their ways, the band its ground, the beds their flowers and the files their stage', () => {
    const g = planAvenueGardens(BAND.at as never);
    for (const density of ['high', 'low'] as const) {
      const s = streetOf(density);
      const pts = MINE.flatMap((id) => [...over(id, 0)].map((p) => [id, ...p] as const));
      for (const [id, e, n] of pts) {
        const at = `${id} at (${e.toFixed(1)}, ${n.toFixed(1)})`;
        expect(s['tankSweep'](e, n, 0.6), `${at}: the tank`).toBe(false);
        expect(g.beds.some((b) => onBed(b, e, n)), `${at}: a flower bed`).toBe(false);
        for (const p of g.palms) expect(Math.hypot(p.e - e, p.n - n), `${at}: a palm`).toBeGreaterThan(0.8);
        for (const [file, areas] of Object.entries(FILE_GROUND)) for (const a of areas) expect(Math.hypot(a.e - e, a.n - n), `${at}: ${file}'s ground`).toBeGreaterThan(a.r);
      }
      const ways = new Set(s.peoplePlan().walkers.map((x) => (x as unknown as { seg: unknown }).seg));
      for (const seg of ways) for (let x = 0; x < s.routeLength(seg as never); x += 0.5) {
        const q = s.routeAt(seg as never, x) as { e: number; n: number };
        for (const [id, e, n] of pts) if (Math.hypot(q.e - e, q.n - n) < 0.7) throw new Error(`${density}: a walker's way at (${q.e.toFixed(1)}, ${q.n.toFixed(1)}) meets ${id}`);
      }
    }
  }, 300_000);

  it('stand nobody inside anybody else, on either preset', () => {
    for (const density of ['high', 'low'] as const) {
      const all = streetOf(density).peoplePlan().standing;
      const mine = all.filter((x) => x.group >= ADDITION_GROUP && x.group < ADDITION_GROUP + 1_000_000);
      ADDITION_FOLK.forEach((m, i) => {
        if (!(MINE as readonly string[]).includes(m.of)) return;
        const p = mine[i]!;
        for (const o of all) if (o !== p) expect(Math.hypot(o.e - p.e, o.n - p.n), `${m.of} ${m.x}, ${m.z}: someone at (${o.e.toFixed(1)}, ${o.n.toFixed(1)})`).toBeGreaterThan(0.45);
      });
    }
  }, 300_000);

  it('keep the mechanical horse and its people clear of the line', () => {
    const lines = realTownData().features.railway!.lines;
    const pts = [...over('lorry', 0), ...ADDITION_FOLK.filter((m) => m.of === 'lorry').map((m) => { const a = additionFolkAt(m, ground); return [a.e, a.n] as [number, number]; })];
    for (const [e, n] of pts) for (const { line } of lines) for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      expect(Math.hypot(e - a[0] - dx * t, n - a[1] - dy * t), `(${e.toFixed(1)}, ${n.toFixed(1)})`).toBeGreaterThan(2.6);
    }
    // Its wheels are on the yard: it once stood with one 15 cm in the air.
    for (const [e, n] of over('lorry', 0.1)) expect(Math.abs(ground(e, n) - additionFoot('lorry', ground)), `(${e.toFixed(1)}, ${n.toFixed(1)}): level`).toBeLessThan(0.05);
  });

  it('keep their distance from the war memorial', () => {
    for (const id of MINE) for (const [e, n] of over(id, 0)) expect(Math.hypot(e - MEMORIAL.at[0], n - MEMORIAL.at[1]), id).toBeGreaterThan(20);
  });

  it('give a gull the Premier’s hat to stand on', () => {
    const w = realTown();
    w.addScenery(listSolids(notBaked(additionsList(ground))));
    const top = Math.max(...w.sceneryNear(BUST.e, BUST.n, 0).map((s) => s.h1));
    expect(Math.abs(top - additionFoot('bust', ground) - BU.hat)).toBeLessThan(0.03);
  });

  it('draw far off with a tenth of the triangles of near to, and are the same drawing every time', () => {
    for (const id of MINE) {
      const [near, far, again] = [made(ADDITION_MODELS[id].draw, true), made(ADDITION_MODELS[id].draw, false), made(ADDITION_MODELS[id].draw, true)];
      expect(far.triangles, id).toBeLessThan(near.triangles * 0.101);
      expect(again.pos.length).toBe(near.pos.length);
      expect(again.pos.every((v, i) => v === near.pos[i]), id).toBe(true);
    }
  });

  it('letter what they letter inside its own height, and only with letters there are', () => {
    for (const [text, h, room] of [['КВАС', 0.46, 1.64], ['PUNCH AND JUDY', 0.098, 1.06], ['КИПЯТКОВ', 0.115, 0.72], ['K. K. KIPYATKOV', 0.062, 0.72], ['PARCELS', 0.145, 0.84], ['COUNTY ROADS 3', 0.12, 3.97], ['ROAD UP', 0.2, 1.04], ['WATCHMAN', 0.12, 0.88], ['ICES', 0.26, 1.86], ['ПЛОМБИР', 0.095, 0.6], ['PERMIT 14', 0.075, 0.6], ['НЕ САДИТЬСЯ', 0.105, 0.92], ['NO PERCHING', 0.085, 0.92], ['412', 0.16, 0.9]] as const) {
      expect(wordWidth(text) * h, text).toBeLessThan(room * 0.95);
      for (const p of wordPatches(text, h, [0, 0, 0])) for (const [, v] of p.pts) expect(Math.abs(v), text).toBeLessThan(h * 0.53);
    }
    expect(() => wordPatches('Ж', 1, [0, 0, 0])).toThrow();
  });

  it('letter the face of a board that looks at the reader, and leave its back plain', () => {
    // A notice 12 mm thick, 0.5 m out from the middle line, read from the side it stands on (the siren's, the van's
    // roof boards): laid through both faces, the words read backwards on the back of the board.
    for (const side of [1, -1]) {
      const a = new Airframe();
      const [x0, x1] = side > 0 ? [0.5, 0.512] : [-0.512, -0.5];
      a.box(x0, x1, 0, 0.4, -0.5, 0.5, [1, 1, 1]);
      const board = a.pos.length;
      word(a, sideFrame(side, 0.2, 0), 'NO PERCHING', 0.085, [0, 0, 0]);
      const outer = side * 0.512;
      let strokes = 0;
      // paint() writes the skin again, board first where no patch touches it; a stroke's corners are on the skin or 4 mm proud.
      for (let i = 0; i < a.pos.length; i += 3) {
        const x = a.pos[i]!;
        if (Math.abs(x - outer) < 1e-6 || Math.abs(x - (outer + side * 0.004)) < 1e-6) strokes += Math.abs(x - (outer + side * 0.004)) < 1e-6 ? 1 : 0;
        // Nothing is proud of the back face.
        expect(side * x, `side ${side}`).toBeGreaterThan(0.5 - 1e-6);
      }
      expect(a.pos.length).toBeGreaterThan(board);
      expect(strokes).toBeGreaterThan(20);
    }
  });

  it('are not in the way of File 1’s first landing', () => {
    for (const id of MINE) expect(Math.hypot(ADDITION_PLACES[id].e - M1.stationRoof.e, ADDITION_PLACES[id].n - M1.stationRoof.n), id).toBeGreaterThan(60);
  });
});
