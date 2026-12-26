/**
 * The inns of June 1967 as public houses (owner, 16 Dec 2026, O-69): every one with a name board has a painted sign
 * on a bracket over its own street, the Dolphin is the house the research calls the Royal Union Inn, and none of it
 * is solid. Built without a browser on the real data.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967 } from '../../src/gull/view/era1967';
import { Kit } from '../../src/render/landmarks';
import { INNS, buildLandmarks67 } from '../../src/render/landmarks67';
import { LISTED_HOUSES } from '../../src/render/fabric/listed';
import { DOLPHIN, DOLPHIN_NOTICE, DOLPHIN_OLD_NAME, INN_SIGNS, JOINERY_DOOR, SIGN, buildInnSigns } from '../../src/render/landmarks67/inns';
import { KIT_DOOR } from '../../src/render/fabric/ownWalls';
import { INN_BOARDS } from '../../src/render/landmarks67/oldtownPlan';
import type { Placed } from '../../src/render/landmarks67/signs';
import { INN_LINES } from '../../src/gull/game/free';

const f = features1967(JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures);
const ground = () => 6;

function inRing(r: readonly (readonly [number, number])[], [e, n]: readonly [number, number]): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
}

function edgeDistance(r: readonly (readonly [number, number])[], [e, n]: readonly [number, number]): number {
  let best = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j]!;
    const [bx, by] = r[i]!;
    const dx = bx - ax;
    const dy = by - ay;
    const u = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + dx * u - e, ay + dy * u - n));
  }
  return best;
}

describe('the inns of 1967', () => {
  it('gives a sign to every house with a name board, at the same place and bearing', () => {
    const named = [...INN_BOARDS.map((b) => ({ at: b.at, face: b.face, text: b.text })), ...INNS.map(([e, n, face, text]) => ({ at: [e, n] as [number, number], face, text }))];
    for (const s of INN_SIGNS) {
      const b = named.find((x) => x.text === s.text);
      expect(b, s.text).toBeDefined();
      expect(Math.hypot(b!.at[0] - s.at[0], b!.at[1] - s.at[1]), s.text).toBeLessThan(0.1);
      expect(b!.face, s.text).toBe(s.face);
      expect(s.chalk.length, s.text).toBeGreaterThanOrEqual(2);
      for (const line of s.chalk) expect(line.length, line).toBeLessThanOrEqual(20);
    }
    // The owner's two by name.
    expect(INN_SIGNS.map((s) => s.text)).toEqual(expect.arrayContaining(['FLOATING BRIDGE INN', 'THE DOLPHIN']));
    // No two pictures alike.
    expect(new Set(INN_SIGNS.map((s) => s.picture)).size).toBe(INN_SIGNS.length);
  });

  it('hangs each over its own street: on its own wall, over no neighbour, above head height', () => {
    const lm = buildLandmarks67({ buildings: f.buildings, ferries: f.ferries, ground, train: false });
    const hung = lm.stats.innSigns ?? [];
    expect(hung.map((s) => s.text).sort()).toEqual(INN_SIGNS.map((s) => s.text).sort());
    for (const s of INN_SIGNS) {
      const b = f.buildings.find((x) => inRing(x.r, s.at));
      expect(b, s.text).toBeDefined();
      const p = hung.find((x) => x.text === s.text)!;
      // The board's middle is `SIGN.out` from its own wall, and neither it nor its outer edge is inside a building.
      expect(edgeDistance(b!.r, [p.e, p.n]), s.text).toBeGreaterThan(SIGN.out - 0.12);
      expect(edgeDistance(b!.r, [p.e, p.n]), s.text).toBeLessThan(SIGN.out + 0.12);
      for (const at of [[p.e, p.n] as const, p.out]) expect(f.buildings.filter((x) => inRing(x.r, at)).map((x) => x.n ?? '?'), s.text).toEqual([]);
      // Nobody walks into it: its foot is well over a head.
      expect(p.h, s.text).toBeGreaterThanOrEqual(ground() + SIGN.clear - 0.05);
      // Beside its name board: the sign's foot is a hand under the board's, unless the pavement is too near for that.
      const board = (lm.stats.innBoards ?? []).find((x) => x.text === s.text) ?? lm.stats.boards.find((x) => x.text === s.text);
      expect(board, s.text).toBeDefined();
      expect(p.h, s.text).toBeGreaterThanOrEqual(board!.h - SIGN.drop - 0.06);
    }
    for (let i = 0; i < hung.length; i++) for (let j = i + 1; j < hung.length; j++) expect(Math.hypot(hung[i]!.e - hung[j]!.e, hung[i]!.n - hung[j]!.n), `${hung[i]!.text} and ${hung[j]!.text}`).toBeGreaterThan(4);
  });

  it('draws them and makes nothing solid', () => {
    const kit = new Kit();
    kit.fine = new Kit();
    const signs: Placed[] = [];
    const hung = buildInnSigns(kit, f.buildings, signs, ground, () => 9);
    expect(hung.length).toBe(INN_SIGNS.length);
    expect(kit.pos.length).toBe(0);
    expect(kit.fine.pos.length).toBeGreaterThan(0);
    // Cheap: under 2,300 triangles for the nine, the two drawn doors and the sashes.
    expect(kit.fine.pos.length / 9).toBeLessThan(2300);
    // A blackboard for each, and the hotel's lettered board.
    for (const s of INN_SIGNS) expect(signs.some((x) => x.spec.lines.map((l) => l.text).join('|') === s.chalk.join('|')), s.text).toBe(true);
  });

  it('keeps a low front’s sign under its eaves and over a tall man’s hat', () => {
    for (const over of [3.2, 3.6, 4.4, 9]) {
      const kit = new Kit();
      kit.fine = new Kit();
      const hung = buildInnSigns(kit, f.buildings, [], ground, () => undefined, () => ground() + over);
      expect(hung.length).toBe(INN_SIGNS.length);
      for (const p of hung) {
        expect(p.h, `${p.text}, eaves ${over} m`).toBeGreaterThanOrEqual(ground() + SIGN.low - 0.01);
        // The highest of its ironwork is the arm, 1.07 m or more over the board's foot.
        let top = -Infinity;
        for (let i = 1; i < kit.fine.pos.length; i += 3) top = Math.max(top, kit.fine.pos[i]!);
        if (over >= 3.2) expect(top, `eaves ${over} m`).toBeLessThanOrEqual(ground() + over + 0.01);
      }
    }
  });

  it('draws a door, and the Floating Bridge’s sashes, where the wall’s own rule gives the front none', () => {
    // The ground about each house a little over its own base, as the town has it (level ground at 6 m would bury the
    // Floating Bridge's bar to its name board).
    const about = (e: number, n: number) => {
      const near = [...INN_SIGNS].sort((a, b) => Math.hypot(a.at[0] - e, a.at[1] - n) - Math.hypot(b.at[0] - e, b.at[1] - n))[0]!;
      return f.buildings.find((x) => inRing(x.r, near.at))!.b + 0.4;
    };
    const lm = buildLandmarks67({ buildings: f.buildings, ferries: f.ferries, ground: about, train: false });
    const hung = lm.stats.innSigns ?? [];
    for (const s of INN_SIGNS) {
      const p = hung.find((x) => x.text === s.text)!;
      // (walls12, H-10) An inn's front: one wide door and two broad windows (one on the Dartmouth Arms' 3.8 m).
      expect(p.broad ?? 0, s.text).toBe(!s.pub ? 0 : s.text === 'DARTMOUTH ARMS' ? 1 : 2);
      if (!s.joinery) expect(p.sashes, s.text).toBeUndefined();
      if (!s.joinery && !s.pub) {
        expect(p.door, s.text).toBeUndefined();
        expect(p.sashes, s.text).toBeUndefined();
        continue;
      }
      const b = f.buildings.find((x) => inRing(x.r, s.at))!;
      // On its own wall, on the ground before it, and its head under the name board.
      expect(p.door, s.text).toBeDefined();
      expect(edgeDistance(b.r, [p.door!.e, p.door!.n]), s.text).toBeLessThan(0.08);
      expect(p.door!.g, s.text).toBeCloseTo(about(...s.at), 2);
      const board = ((lm.stats.innBoards ?? []).find((x) => x.text === s.text) ?? lm.stats.boards.find((x) => x.text === s.text))!;
      if (s.pub) expect(p.door!.head, s.text).toBeLessThan(board.h - 0.1);
      if (s.pub) expect(p.door!.head! - p.door!.g, s.text).toBeGreaterThan(1.9);
      else expect(p.door!.g + JOINERY_DOOR.step + JOINERY_DOOR.h + 0.11, s.text).toBeLessThan(board.h);
      // The sign is not hung in the doorway: its foot is over the door's head.
      expect(p.h, s.text).toBeGreaterThan(p.door!.g + JOINERY_DOOR.step + JOINERY_DOOR.h);
      if (s.joinery?.sashes) expect((p.sashes ?? 0) + (p.broad ?? 0), s.text).toBeGreaterThanOrEqual(3);
    }
    expect(INN_SIGNS.filter((s) => s.joinery).map((s) => s.text)).toEqual(['FLOATING BRIDGE INN', 'THE DOLPHIN', 'STEAM PACKET INN']);
    // Every inn of the old town with a name board has a front of its own but the George & Dragon, whose is in george.ts; and the wall's own
    // rule draws no house door on any of the eight (ownWalls.ts KIT_DOOR).
    expect(INN_SIGNS.filter((s) => s.pub).length).toBe(INN_BOARDS.length - 1);
    for (const i of INN_BOARDS) expect(KIT_DOOR[f.buildings.find((x) => inRing(x.r, i.at))!.k!], i.text).toBe(i.face);
    // The bar by the slip is painted as the inn it belongs to, and its line moves no height (so no bake).
    const bar = LISTED_HOUSES.find((h) => h.k === 3174)!;
    expect(bar).toBeDefined();
    expect(inRing(f.buildings.find((x) => x.k === 3174)!.r, INN_SIGNS[0]!.at)).toBe(true);
    for (const key of ['storeys', 'datum', 'eaves', 'top', 'roof', 'extras', 'parts'] as const) expect(bar[key], key).toBeUndefined();
  });

  it('makes the Dolphin of the Royal Union Inn, with the old name under the paint and the notice by the door', () => {
    expect(INN_BOARDS.some((b) => b.text === DOLPHIN.text)).toBe(true);
    expect(INN_BOARDS.some((b) => b.text === DOLPHIN_OLD_NAME)).toBe(false);
    const kit = new Kit();
    kit.fine = new Kit();
    const signs: Placed[] = [];
    buildInnSigns(kit, f.buildings, signs, ground, () => 9);
    const old = signs.find((x) => x.spec.lines[0]!.text === DOLPHIN_OLD_NAME);
    expect(old).toBeDefined();
    // The old board is longer than the new one over it, so its ends show.
    expect(old!.spec.w).toBeGreaterThan(0.6 + DOLPHIN.text.length * 0.27 + 0.4);
    expect(signs.some((x) => x.spec.lines[0]!.text === DOLPHIN_NOTICE.lines[0]!.text)).toBe(true);
    // Mother says which house it is in free flight, once, near it.
    const line = INN_LINES.find((p) => p.id === 'dolphin');
    expect(line).toBeDefined();
    expect(Math.hypot(line!.at[0]![0] - DOLPHIN.at[0], line!.at[0]![1] - DOLPHIN.at[1])).toBeLessThan(1);
    const bridge = INN_LINES.find((p) => p.id === 'floatingbridge');
    const inn = INN_SIGNS.find((s) => s.text === 'FLOATING BRIDGE INN')!;
    expect(Math.hypot(bridge!.at[0]![0] - inn.at[0], bridge!.at[0]![1] - inn.at[1])).toBeLessThan(1);
    for (const l of INN_LINES) {
      expect(l.line.length, l.id).toBeLessThanOrEqual(140);
      expect(l.line, l.id).not.toMatch(/!/);
    }
  });
});
