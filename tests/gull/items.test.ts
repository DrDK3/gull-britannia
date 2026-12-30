import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ITEM_KINDS, type ItemKind } from '../../src/gull/game/items';
import { buildItem, holdItem } from '../../src/gull/view/items';
import { PropShop } from '../../src/gull/view/props';
import { looseClusters } from './looseParts';

/**
 * What the gull carries (agent things; the tenth review’s B-4), as drawn. The grip in the beak (GRIP_AHEAD,
 * items.ts) and every place a thing lies were measured from the shapes before these: the box of each, in metres
 * (half its length along the bill, half its width, its top), is written here, and a new shape stays in it.
 */
const BOX: Record<ItemKind, readonly [number, number, number]> = {
  chip: [0.061, 0.027, 0.03], pasty: [0.1, 0.058, 0.069], crust: [0.054, 0.048, 0.033], fishhead: [0.055, 0.04, 0.065], bun: [0.06, 0.06, 0.037],
  dispatch: [0.121, 0.08, 0.02], document: [0.13, 0.096, 0.026], worm: [0.042, 0.042, 0.014], crab: [0.094, 0.043, 0.043], sandwich: [0.05, 0.05, 0.032],
  tin: [0.056, 0.038, 0.028], annex: [0.105, 0.148, 0.005], lid: [0.087, 0.06, 0.006], wheel: [0.035, 0.076, 0.141], potato: [0.059, 0.044, 0.071],
  minute: [0.1, 0.067, 0.02], film: [0.035, 0.022, 0.021], warrant: [0.1, 0.07, 0.014], mackerel: [0.315, 0.075, 0.072], sugar: [0.078, 0.078, 0.097], biscuit: [0.035, 0.035, 0.008],
  chips: [0.117, 0.098, 0.08], dossier: [0.126, 0.161, 0.035], carbon: [0.105, 0.148, 0.008],
  // (enrich3) What the additions of 1967 have.
  salmon: [0.225, 0.078, 0.068], loaf: [0.14, 0.071, 0.122], sausages: [0.135, 0.1, 0.052], glass: [0.038, 0.038, 0.13], knight: [0.022, 0.019, 0.07], cone: [0.092, 0.034, 0.065],
  // (sitting2) File 2's second sitting: the garrison's one pair.
  binoculars: [0.089, 0.078, 0.054],
  // (periscope) File 9's watchman's mug.
  mug: [0.0575, 0.043, 0.084],
  // (cove) What there is to take in Bayard's Cove.
  draughtsman: [0.027, 0.027, 0.014], ticket: [0.083, 0.043, 0.009], paper_boat: [0.1, 0.034, 0.104],
};
const KINDS = Object.keys(ITEM_KINDS) as ItemKind[];
const shop = new PropShop([]);

/** The meshes that show, in the item's own frame. */
function shown(kind: ItemKind, held: boolean): THREE.BufferGeometry[] {
  const o = buildItem(kind, shop);
  holdItem(o, held);
  o.updateMatrixWorld(true);
  const out: THREE.BufferGeometry[] = [];
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh && m.visible) out.push((m as THREE.Mesh).geometry.clone().applyMatrix4(m.matrixWorld));
  });
  return out;
}
const boxOf = (g: THREE.BufferGeometry) => (g.computeBoundingBox(), g.boundingBox!);

describe('what the gull carries', () => {
  it.each(KINDS)('%s: one mesh, drawn as itself, in the box the grip was measured from', (kind) => {
    const g = shown(kind, false);
    expect(g).toHaveLength(1);
    const tris = g[0]!.getAttribute('position').count / 3;
    expect(tris).toBeGreaterThan(90);
    expect(tris).toBeLessThan(1000);
    const b = boxOf(g[0]!);
    const [x, z, top] = BOX[kind];
    // It is as large as it was: no more than 6 mm over at any side, and not shrunk away from the bill's grip.
    expect(Math.max(b.max.x, -b.min.x)).toBeLessThan(x + 0.006);
    expect(Math.max(b.max.z, -b.min.z)).toBeLessThan(z + 0.006);
    expect(b.min.x).toBeLessThan(-x * 0.84);
    // A sheet's corner or a peeled lid's curl may turn up a little.
    expect(b.max.y).toBeLessThan(top + 0.0145);
  });

  it.each(KINDS.filter((k) => k !== 'film'))('%s: lies on what it is put on, neither in it nor over it', (kind) => {
    const y = boxOf(shown(kind, false)[0]!).min.y;
    expect(y).toBeGreaterThan(-0.004);
    expect(y).toBeLessThan(0.003);
  });

  it('the canister hangs at a collar: its middle is where the collar is', () => {
    const b = boxOf(shown('film', false)[0]!);
    expect(Math.abs(b.min.y + b.max.y)).toBeLessThan(0.004);
  });

  it('nothing of any of them hangs in the air', () => {
    for (const kind of KINDS) expect([kind, looseClusters(shown(kind, false), 0.004, 0.0005)]).toEqual([kind, []]);
  });

  it('a sheet, and a worm, hang from the bill and are flat again when put down', () => {
    for (const kind of ['annex', 'carbon', 'worm'] as const) {
      const held = shown(kind, true);
      expect(held).toHaveLength(1);
      const b = boxOf(held[0]!);
      expect(b.min.y).toBeLessThan(-0.05);
      // Where the bill has it (the middle of its near edge) it is at the bill's height.
      const p = held[0]!.getAttribute('position');
      let near = 9;
      for (let i = 0; i < p.count; i++) near = Math.min(near, Math.hypot(p.getX(i) + (kind === 'worm' ? 0.03 : 0.105), p.getY(i), p.getZ(i)));
      expect(near).toBeLessThan(0.03);
    }
    // The flimsy droops further than the typed sheet.
    expect(boxOf(shown('carbon', true)[0]!).min.y).toBeLessThan(boxOf(shown('annex', true)[0]!).min.y - 0.05);
  });

  it('the cipher wheel has thirteen teeth to count', () => {
    const p = shown('wheel', false)[0]!.getAttribute('position');
    // Round the rim, how often a corner is out at a tooth's tip.
    const tips = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      const [y, z] = [p.getY(i) - 0.071, p.getZ(i)];
      if (Math.hypot(y, z) > 0.0715) tips.add(((Math.round((Math.atan2(z, y) / (Math.PI * 2)) * 13 - 13 / 2) % 13) + 13) % 13);
    }
    expect(tips.size).toBe(13);
  });
});
