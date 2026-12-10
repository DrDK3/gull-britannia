import { describe, expect, it } from 'vitest';
import { LOOK, Shops, TRADES, TRADE_LIST, shopCode } from '../../src/render/fabric/shops';
import { GOODS_ALT, GOODS_COLS, GOODS_EXTRA, GOODS_ROWS } from '../../src/render/fabric/goods';

const front = (x: number): { a: [number, number]; b: [number, number] } => ({ a: [x, 0], b: [x + 6, 0] });

describe('the shops (src/render/fabric/shops.ts)', () => {
  it('gives a row of shops no two neighbours alike', () => {
    const shops = new Shops();
    const got = Array.from({ length: 40 }, (_, i) => shops.take(1000 + i, [front(i * 6)]));
    for (let i = 1; i < got.length; i++) {
      expect(got[i]!.trade).not.toBe(got[i - 1]!.trade);
      expect(got[i]!.look & 31).not.toBe(got[i - 1]!.look & 31);
    }
    // And by chance, many trades along it.
    expect(new Set(got.map((g) => g.trade)).size).toBeGreaterThan(12);
  });

  it('is the same on every build (seeded by the building number)', () => {
    const a = new Shops().take(4242, [front(0)]);
    const b = new Shops().take(4242, [front(0)]);
    expect(a).toEqual(b);
  });

  it('puts meat and fish over white tiles', () => {
    const shops = new Shops();
    for (let n = 0; n < 400; n++) {
      const s = shops.take(n, [front(n * 50)]);
      const t = TRADE_LIST[s.trade - 1]!;
      if ('tiles' in t && t.tiles) expect(s.look & 3).toBe(3);
      else expect(s.look & 3).not.toBe(3);
    }
  });

  it('packs trade and look for the shader', () => {
    expect(shopCode(25, LOOK.noName | 31)).toBe(25 + 64 * 63);
    expect(TRADES.length).toBeLessThanOrEqual(32); // the lettering atlas holds 32 words
  });

  it('has a display for every trade in the goods atlas', () => {
    expect(TRADES.length).toBeLessThanOrEqual(GOODS_EXTRA.grocerThin);
    expect(GOODS_EXTRA.veiled).toBeLessThan(GOODS_COLS * GOODS_ROWS);
    for (const a of GOODS_ALT) expect(a).toBeLessThan(GOODS_COLS * GOODS_ROWS);
  });
});
