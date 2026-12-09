import { describe, expect, it } from 'vitest';
import { broadleafShape, CLOSE_FULL_M, CLOSE_M, coniferShape } from '../../src/render/green/treeShapes';

const tris = (g: ReturnType<typeof broadleafShape>) => g.getAttribute('position').count / 3;

describe('tree shapes (agent trees)', () => {
  it('keeps the near and far forms as cheap as they were (the budget is spent on the close form only)', () => {
    expect(tris(broadleafShape(true))).toBe(188);
    expect(tris(coniferShape(true))).toBe(122);
    expect(tris(broadleafShape(false))).toBe(30);
    expect(tris(coniferShape(false))).toBe(22);
    expect(broadleafShape(true).getAttribute('aCard')).toBeUndefined();
  });

  it('gives the close form leaf sprays over the near form, cards whose corners sit at their centre', () => {
    for (const [near, close] of [[broadleafShape(true), broadleafShape(true, true)], [coniferShape(true), coniferShape(true, true)]] as const) {
      const card = close.getAttribute('aCard');
      expect(card).toBeDefined();
      expect(card.count).toBe(close.getAttribute('position').count);
      const pos = close.getAttribute('position');
      let cards = 0;
      for (let i = 0; i < card.count; i += 6) {
        if (card.getZ(i) === 0) continue;
        cards++;
        // Six corners (two triangles) at one place, spread by the shader; a leaf (aPart 1) with a size.
        for (let k = 1; k < 6; k++) expect(pos.getX(i + k)).toBe(pos.getX(i));
        expect(close.getAttribute('aPart').getX(i)).toBe(1);
        expect(card.getZ(i)).toBeGreaterThan(0.05);
      }
      expect(cards).toBeGreaterThan(30);
      // The close form costs a few hundred triangles a tree, and only for the trees within CLOSE_M.
      // handoff: (closeup) 100 more for the boughs and twigs under the crown (the broadleaf's close form).
      expect(tris(close)).toBeLessThan(tris(near) + 360);
      close.computeBoundingBox();
      expect(close.boundingBox!.max.y).toBeLessThan(1.0);
    }
    expect(CLOSE_FULL_M).toBeLessThan(CLOSE_M - 10);
  });
});
