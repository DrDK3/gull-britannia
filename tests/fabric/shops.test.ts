import { describe, expect, it } from 'vitest';
import { LOOK, NOT_BY_CHANCE, Shops, TRADES, TRADE_LIST, shopCode } from '../../src/render/fabric/shops';
import { GOODS_ALT, GOODS_COLS, GOODS_DEALT, GOODS_EXTRA, GOODS_ROWS, goodsTile } from '../../src/render/fabric/goods';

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

  it('deals no post office by chance, alone or in a row, and still gives one where a house is named for it (C-21)', () => {
    // (trades) Nor any of the record's own trades, whose weight is 0.
    expect([...NOT_BY_CHANCE].map((t) => TRADE_LIST[t - 1]!.word)).toEqual(['POST OFFICE', 'LAUNDERETTE', 'NEWSPAPER OFFICE', 'CHINA SHOP', 'VARIETY STORE', 'MOTOR ENGINEERS', 'PRIVATE HOTEL', 'TRAVEL AGENT', 'ESTATE AGENT', 'RESTAURANT', 'DRY CLEANERS', 'ELECTRICITY SHOWROOM', 'AUCTION ROOMS', "CHILDREN'S WEAR", 'CARPETS', "LADIES' WEAR"]);
    // Alone: two thousand numbers, each with nobody beside it.
    for (let n = 0; n < 2000; n++) expect(NOT_BY_CHANCE.has(new Shops().take(n, [front(0)]).trade), `number ${n}`).toBe(false);
    // In a row: nobody is pushed onto one by a neighbour's trade either.
    const row = new Shops();
    for (let i = 0; i < 600; i++) expect(NOT_BY_CHANCE.has(row.take(7000 + i, [front(i * 6)]).trade), `shop ${i}`).toBe(false);
    // And a house whose trade is known has it.
    expect(TRADES[new Shops().take(1, [front(0)], { trade: 'POST OFFICE' }).trade - 1]).toBe('POST OFFICE');
  });

  it('packs trade and look for the shader', () => {
    expect(shopCode(25, LOOK.noName | 31)).toBe(25 + 64 * 63);
    expect(TRADES.length).toBeLessThanOrEqual(48); // the lettering atlas holds 48 words: three columns of sixteen
    // The trade has six bits of the code, and a front with its blind down is one past the last word.
    expect(TRADES.length + 1).toBeLessThan(64);
    // Every bit of a look comes back from the code as the shader reads it, with any trade.
    const all = shopCode(TRADES.length + 1, LOOK.large | LOOK.toGround | LOOK.noName | 31);
    expect([all % 64, Math.floor(all / 64)]).toEqual([TRADES.length + 1, 255]);
  });

  it('has a display for every trade in the goods atlas', () => {
    // (trades) The trades that chance deals have the tiles of their numbers; the record's own come after the extra tiles, with
    // one more for a front with its blind down, and no two trades share one.
    expect(GOODS_DEALT).toBe(GOODS_EXTRA.grocerThin);
    const tiles = [...TRADES.map((_, i) => goodsTile(i)), goodsTile(TRADES.length), ...Object.values(GOODS_EXTRA)];
    expect(new Set(tiles).size).toBe(tiles.length);
    expect(Math.max(...tiles)).toBeLessThan(GOODS_COLS * GOODS_ROWS);
    expect(GOODS_EXTRA.veiled).toBeLessThan(GOODS_COLS * GOODS_ROWS);
    // (trades2) A display once in the sheet stays where it was: the first sitting's seven, and the blind.
    expect(goodsTile(TRADES.indexOf('LAUNDERETTE'))).toBe(32);
    expect(goodsTile(TRADES.indexOf('TRAVEL AGENT'))).toBe(38);
    expect(goodsTile(TRADES.length)).toBe(39);
    for (const a of GOODS_ALT) expect(a).toBeLessThan(GOODS_COLS * GOODS_ROWS);
  });
});
