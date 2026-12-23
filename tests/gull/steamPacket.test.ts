/**
 * The Steam Packet Inn at Kingswear (the owner, 23 Dec 2026, O-84: "the steampacket in Kingswear is in the wrong
 * place"). It hung on the corner house at the foot of Fore Street, from the address alone. Three map positions for the
 * inn (docs/1967/kingswear.md §3) fall in the terrace on the hill side of Fore Street that faces the station: the
 * board, the sign and the lamp hang on one house of that row, on that house's own front. On the real map data,
 * without a browser.
 */
import { describe, expect, it } from 'vitest';
import { WALL_ANCHORS } from '../../src/render/dressing/plan';
import { SILL_F, fitBuilding, type P2 } from '../../src/render/fabric/streetFit';
import { planTerrace } from '../../src/render/fabric/terrace';
import { landmarkFor } from '../../src/render/landmarks';
import { INNS, buildLandmarks67 } from '../../src/render/landmarks67';
import { Front } from '../../src/render/landmarks67/front';
import { baysFor } from '../../src/render/fabric/bays';
import { FRONT_BULGE_M, INN_SIGNS, JOINERY_DOOR, JOINERY_SASH, SASH_UNDER_M, STEAM_PACKET, houseFront, rowOver, type TerraceHouse } from '../../src/render/landmarks67/inns';
import { inside } from '../../src/render/layout67/plan';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const f = t.features;
/** The positions the record gives the inn (m east, m north here): a pub guide's and the open map's own point. */
const RECORDED: readonly (readonly [number, number])[] = [
  [90.7, 91.7],
  [100.4, 94.6],
];
/** The corner house at the foot of Fore Street, where the board hung before. */
const OLD = [41.0, 50.5] as const;

/** The row's houses as the town's builder cuts them (src/render/dart.ts terraceOf, with Kingswear's `level`). */
function housesOf(b: (typeof f.buildings)[number]): TerraceHouse[] | undefined {
  let a = 0;
  for (let i = 0; i < b.r.length; i++) a += b.r[i]![0] * b.r[(i + 1) % b.r.length]![1] - b.r[(i + 1) % b.r.length]![0] * b.r[i]![1];
  const ring = (a >= 0 ? b.r : [...b.r].reverse()) as P2[];
  const ST = { surfaceAt: (e: number, n: number) => t.net.surfaceAt(e, n), groundAt: t.streetGroundAt };
  const eaves0 = b.s ? (b.e ?? b.t) : b.t;
  const lift = fitBuilding({ ring, b: b.b, eaves: eaves0, t: b.t }, ST).lift;
  const r = planTerrace({ ...b, k: b.k ?? 0 }, ST, { landmark: (q) => !!landmarkFor(q), anchors: WALL_ANCHORS, eaves: eaves0 + lift, level: true, anchorMargin: 3 });
  if (typeof r === 'string') return undefined;
  return r.houses.map((h) => ({ ring: h.ring, cut: h.cut, base: h.b, lines: { datum: h.datum ?? h.b, storey: (h.e - h.b) / h.f, eaves: h.e } }));
}

describe('the Steam Packet Inn, Kingswear', () => {
  const row = f.buildings.find((b) => inside(b.r, STEAM_PACKET.at[0], STEAM_PACKET.at[1]))!;
  const houses = housesOf(row)!;
  const house = houses.find((h) => inside(h.ring as P2[], STEAM_PACKET.at[0], STEAM_PACKET.at[1]))!;
  const front = houseFront(house, STEAM_PACKET.face)!;
  const street = (e: number, n: number) => t.net.surfaceAt(e, n);
  const lm = buildLandmarks67({ buildings: f.buildings, ferries: f.ferries, ground: t.groundAt, street, train: false, houses: (b) => (b === row ? houses : undefined) });

  it('is a house of the row on Fore Street that faces the station, not the corner house at the foot of the street', () => {
    expect(row).toBeDefined();
    expect(inside(row.r, OLD[0], OLD[1])).toBe(false);
    // The row: a long outline up the hill side of Fore Street, drawn as houses.
    expect(houses.length).toBeGreaterThanOrEqual(8);
    expect(house).toBeDefined();
    // Both lists name it at the one place.
    const board = INNS.find((x) => x[3] === STEAM_PACKET.text)!;
    const sign = INN_SIGNS.find((x) => x.text === STEAM_PACKET.text)!;
    expect([board[0], board[1], board[2]]).toEqual([...STEAM_PACKET.at, STEAM_PACKET.face]);
    expect([...sign.at, sign.face]).toEqual([...STEAM_PACKET.at, STEAM_PACKET.face]);
    // Fore Street runs before the front: tar within 6 m of it, and the station's side beyond.
    const F = new Front(front[0], front[1]);
    expect([1, 2, 3, 4, 5, 6].some((v) => t.net.surfaceAt(...F.en(F.length / 2, v)) !== undefined)).toBe(true);
  });

  it('hangs the board on that one house’s front, within a house’s width of where the record puts the inn', () => {
    const F = new Front(front[0], front[1]);
    expect(F.length).toBeGreaterThan(5);
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    expect(Math.abs(((az - STEAM_PACKET.face + 540) % 360) - 180)).toBeLessThan(12);
    const at = lm.stats.boards.find((x) => x.text === STEAM_PACKET.text)!;
    expect(at).toBeDefined();
    // The point the board reports is 1.5 m before its middle: on this front, between its two ends, in the open.
    const [u, v] = F.uv(at.e, at.n);
    expect(v).toBeGreaterThan(1.3);
    expect(v).toBeLessThan(1.7);
    expect(u).toBeGreaterThan(F.length / 2 - 0.2);
    expect(u).toBeLessThan(F.length / 2 + 0.2);
    expect(f.buildings.some((b) => inside(b.r, at.e, at.n))).toBe(false);
    for (const p of RECORDED) expect(Math.hypot(at.e - p[0], at.n - p[1]), `${p}`).toBeLessThan(9);
    // Over a tall man's head and under the eaves, clear of the rows of windows by the wall's own rule.
    const g = Math.max(...[0, 0.25, 0.5, 0.75, 1].map((k) => t.groundAt(...F.en(F.length * k, 0.6))));
    expect(at.h).toBeGreaterThanOrEqual(g + 2.2);
    expect(at.h + 0.62).toBeLessThan(house.lines.eaves);
  });

  it('hangs the painted sign and the lamp on the same front, and nothing of an inn on the old corner', () => {
    const F = new Front(front[0], front[1]);
    const hung = (lm.stats.innSigns ?? []).find((s) => s.text === STEAM_PACKET.text)!;
    expect(hung).toBeDefined();
    const [u, v] = F.uv(hung.e, hung.n);
    expect(u).toBeGreaterThan(0);
    expect(u).toBeLessThan(F.length);
    expect(v).toBeGreaterThan(0.3);
    expect(v).toBeLessThan(1.2);
    expect(f.buildings.some((b) => inside(b.r, hung.out[0], hung.out[1]))).toBe(false);
    for (const s of [...lm.stats.boards, ...(lm.stats.innSigns ?? [])]) {
      if (s.text === STEAM_PACKET.text) expect(Math.hypot(s.e - OLD[0], s.n - OLD[1])).toBeGreaterThan(40);
    }
    // A door up from the pavement in the pier between the house's two windows (the wall's rule gives it none: the
    // row is drawn level and the street has risen over its ground floor), its head under the name board.
    expect(hung.door).toBeDefined();
    const [du, dv] = F.uv(hung.door!.e, hung.door!.n);
    expect(Math.abs(dv)).toBeLessThan(0.05);
    const bays = baysFor(F.length);
    expect(bays.n).toBe(2);
    expect(du).toBeCloseTo(F.length / 2, 1);
    // Clear of the windows either side: a window is 1.2 m wide at most, in the middle of its bay.
    expect(JOINERY_DOOR.w / 2 + 0.11).toBeLessThan(bays.w / 2 - 0.6);
    // The pavement is over the ground floor's sills here, which is why the wall draws that floor nothing.
    expect(hung.door!.g).toBeGreaterThan(house.lines.datum + SILL_F * house.lines.storey);
    // The door stands on the pavement as drawn, which is over the ground it lies on.
    const paving = Math.max(...[-0.45, 0, 0.45].map((d) => street(...F.en(du + d, 0.3)) ?? -Infinity));
    expect(paving).toBeGreaterThan(t.groundAt(...F.en(du, 0.3)) + 0.1);
    expect(hung.door!.g).toBeCloseTo(paving, 2);
    // A bar window either side of the door, each whole under the sills of the first floor's windows.
    expect(hung.sashes).toBe(2);
    const over = rowOver(house.lines, hung.door!.g);
    expect(over).toBeCloseTo(house.lines.datum + (1 + SILL_F) * house.lines.storey, 6);
    expect(hung.door!.g + JOINERY_SASH.sill + JOINERY_SASH.least).toBeLessThan(over - SASH_UNDER_M);
    const board = lm.stats.boards.find((x) => x.text === STEAM_PACKET.text)!;
    expect(hung.door!.g + JOINERY_DOOR.step + JOINERY_DOOR.h + 0.11).toBeLessThan(board.h);
    // The Ship Inn is where it was.
    expect(lm.stats.modelled).toEqual(expect.arrayContaining(['ship inn', 'steam packet inn']));
  });

  it('finds a house’s street front: its own walls in one line, set out to the outermost corner', () => {
    // A plain house of a row: cuts either side, the street to the north.
    const plain: TerraceHouse = { ring: [[0, 0], [6, 0], [6, 8], [0, 8]], cut: [false, true, false, true], base: 0, lines: { datum: 0, storey: 2.8, eaves: 6 } };
    expect(houseFront(plain, 0)).toEqual([[6, 8], [0, 8]]);
    expect(houseFront(plain, 180)).toEqual([[0, 0], [6, 0]]);
    // A cut is no front, whichever way it faces.
    expect(houseFront(plain, 90)).toBeUndefined();
    // A front that turns by a hand at a corner on it: one front, standing off the line by the corner's bulge.
    const bent: TerraceHouse = { ring: [[0, 0], [6, 0], [6, 8], [3, 8.05], [0, 8]], cut: [false, true, false, false, true], base: 0, lines: plain.lines };
    const fb = houseFront(bent, 0)!;
    expect(Math.hypot(fb[0][0] - fb[1][0], fb[0][1] - fb[1][1])).toBeCloseTo(6, 3);
    expect(fb[0][1]).toBeCloseTo(8.05, 3);
    expect(fb[1][1]).toBeCloseTo(8.05, 3);
    // A real corner on the front (more than FRONT_BULGE_M off the line): the longer piece alone.
    const cornered: TerraceHouse = { ring: [[0, 0], [6, 0], [6, 8], [4, 8 + 4 * FRONT_BULGE_M], [0, 8]], cut: [false, true, false, false, true], base: 0, lines: plain.lines };
    const fc = houseFront(cornered, 0)!;
    expect(fc[0]).toEqual([4, 8 + 4 * FRONT_BULGE_M]);
    expect(fc[1]).toEqual([0, 8]);
  });
});
