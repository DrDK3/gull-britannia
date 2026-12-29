/**
 * The shop windows' displays (src/render/fabric/goods.ts, shopWindow.ts; made by tools/vitrine): every trade has its own, no two
 * neighbouring bays show one picture, every word in a window is listed, and the sheet is of the size the game's card can hold.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import SHEET from '../../src/render/fabric/windowSheet.json';
import WORDS from '../../src/render/fabric/windowWords.json';
import { bayPicture, GOODS_ALT, GOODS_COLS, GOODS_DEPTH, GOODS_EXTRA, GOODS_ROWS, GOODS_WIDE, goodsTile } from '../../src/render/fabric/goods';
import { TRADES } from '../../src/render/fabric/shops';
import { DOOR_CARD_SLOT, DOOR_CARDS, ON_GLASS, SHOP_STEPS, SHOP_STRIDE } from '../../src/render/fabric/shopWindow';
import { TRADES_1967 } from '../../src/render/fabric/trades67';
import { RUSSIAN } from '../../src/render/dressing/texts';

/** The longest side of any texture here (the cards of 2010 hold 8192; a phone's 4096). */
const SIDE_CAP = 4096;
const at = (p: string) => new URL(`../../${p}`, import.meta.url);
/** A lossy WebP's size, from its head (VP8X holds it for a picture with an alpha). */
function webpSize(file: URL): [number, number] {
  const b = readFileSync(file);
  expect(b.toString('ascii', 0, 4) + b.toString('ascii', 8, 16)).toBe('RIFFWEBPVP8X');
  expect(b[20]! & 16, 'an alpha, which is the depth').toBe(16);
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}

describe('the shop windows (src/render/fabric/goods.ts)', () => {
  it('has a display of its own for every trade that is dealt or named', () => {
    expect(SHEET.tiles.length).toBe(GOODS_COLS * GOODS_ROWS);
    expect(new Set(SHEET.tiles).size).toBe(SHEET.tiles.length);
    TRADES.forEach((t, i) => expect(SHEET.tiles[goodsTile(i)], t).toBe(t));
    expect(SHEET.tiles[goodsTile(TRADES.length)]).toBe('shut');
    for (const [name, tile] of Object.entries(GOODS_EXTRA)) expect(SHEET.tiles[tile]).toBe(name);
    // A second display is its own trade's: butcherAlt the butcher's.
    TRADES.forEach((t, i) => {
      if (GOODS_ALT[i] !== goodsTile(i)) expect(SHEET.tiles[GOODS_ALT[i]!]!.toLowerCase().startsWith(t.toLowerCase().slice(0, 4)), t).toBe(true);
    });
    for (const l of TRADES_1967) if (l.trade) expect(TRADES, JSON.stringify(l)).toContain(l.trade);
  });

  it('shows no two neighbouring bays the same picture, on any front', () => {
    let worst = Infinity;
    TRADES.forEach((t, i) => {
      for (let seed = 0; seed < 100; seed++)
        for (let bay = 0; bay < 22; bay++) {
          const a = bayPicture(goodsTile(i), GOODS_ALT[i]!, bay, seed);
          const b = bayPicture(goodsTile(i), GOODS_ALT[i]!, bay + 1, seed);
          expect(a.slide).toBeGreaterThanOrEqual(0);
          expect(a.slide).toBeLessThan(GOODS_WIDE);
          if (a.tile !== b.tile) continue;
          // One display: the next bay begins further along it, and not by a whole turn of the bay's own width either.
          const d = (((b.slide - a.slide) % GOODS_WIDE) + GOODS_WIDE) % GOODS_WIDE;
          worst = Math.min(worst, d, GOODS_WIDE - d);
        }
      expect(worst, t).toBeGreaterThan(0.9);
    });
  });

  it('paints no word that is not listed, and lists no name', () => {
    const all = [...WORDS.cards, ...Object.keys(WORDS.russian)];
    expect(new Set(all).size).toBe(all.length);
    // The signwriter paints nothing else: kit.py say() stops at a word that is not in the list.
    const kit = readFileSync(at('tools/vitrine/kit.py'), 'utf8');
    expect(kit).toContain('windowWords.json');
    expect(kit).toContain('raise SystemExit');
    // No maker's mark, no person: the makers and shops a window of 1967 would really have named.
    const names = /\b(CADBURY|BOVRIL|OXO|HEINZ|HOVIS|LYONS|TYPHOO|BISTO|PLAYER|WOODBINE|CAPSTAN|SENIOR|KODAK|ILFORD|BRYLCREEM|PERSIL|OMO|DAZ|RINSO|VIM|COLMAN|FRY|ROWNTREE|MARS|BUSH|EKCO|PYE|HMV|DANSETTE|CLARKS|START-RITE|WOOLWORTH|BOOTS THE|BARCLAYS|LLOYDS|MIDLAND BANK|DUNLOP|CASTROL|SHELL|ESSO|PATON|LENIN|STALIN|BREZHNEV|WILSON|QUEEN|MR|MRS|MISS|DR|& SONS?|LTD)\b/;
    for (const w of all) {
      expect(w, w).not.toMatch(names);
      expect(w, w).not.toContain('!');
      // Capitals, but for a price's own small letters.
      expect(w.replace(/[a-z]+/g, (x) => (['d', 's', 'lb', 'oz', 'yd', 'gns', 'each', 'for', 'fathom'].includes(x) ? '' : x)), w).toMatch(/^[A-ZА-ЯЁ0-9£’., :/½-]+$/);
    }
    // Every Russian word has its meaning beside it; those on the garrison's cards are the dressing's own.
    for (const [ru, en] of Object.entries(WORDS.russian)) {
      expect(ru).toMatch(/^[А-ЯЁ ]+$/);
      expect(en.length).toBeGreaterThan(2);
    }
    for (const w of all) if (/[А-ЯЁ]/.test(w)) expect(Object.keys(WORDS.russian)).toContain(w);
    for (const c of DOOR_CARDS) if (/[А-ЯЁ]/.test(c)) expect(JSON.stringify(RUSSIAN)).toContain(c);
  });

  it('keeps the doors’ cards clear of the trades’ words in the lettering’s sheet', () => {
    expect(TRADES.length).toBeLessThanOrEqual(DOOR_CARD_SLOT);
    expect(DOOR_CARD_SLOT + DOOR_CARDS.length).toBeLessThanOrEqual(48);
    for (const t of ON_GLASS) expect(TRADES).toContain(t);
  });

  it('is a sheet a card can hold, whole and by halves, with the depth in its alpha', () => {
    const [w, h] = [SHEET.cols * SHEET.tile[0]!, SHEET.rows * SHEET.tile[1]!];
    expect(Math.max(w, h)).toBeLessThanOrEqual(SIDE_CAP);
    expect(webpSize(at('public/windows/displays.webp'))).toEqual([w, h]);
    expect(webpSize(at('public/windows/displays-half.webp'))).toEqual([w / 2, h / 2]);
    // What a player fetches after the title: the whole sheet, or its half on Smooth.
    expect(statSync(at('public/windows/displays.webp')).size).toBeLessThan(3.0e6);
    expect(statSync(at('public/windows/displays-half.webp')).size).toBeLessThan(1.1e6);
    expect(existsSync(at('tools/vitrine/trace.cpp'))).toBe(true);
    // The depth never reaches 0, and the look's steps reach the window's back with some to spare.
    expect(GOODS_DEPTH.least).toBeGreaterThan(8);
    let z = 0;
    for (let i = 0; i < SHOP_STEPS - 2; i++) z = z * SHOP_STRIDE[0] + SHOP_STRIDE[1];
    expect(z).toBeGreaterThan(GOODS_DEPTH.deep);
    // Until it comes: a few colours a display, eight by four.
    expect(atob(SHEET.blur).length).toBe(SHEET.cols * SHEET.blurred[0]! * SHEET.rows * SHEET.blurred[1]! * 3);
  });
});
