/**
 * Gull Britannia: (trades, O-104) the shops and offices whose trade of the 1960s the record names, by the building's
 * number: the town's history group's directory of shops, street by street (reports/Dartmouth and the Dart in 1967.md,
 * docs/1967/trades.md), read for what each house was and in no other way. A board says the trade and no more: no firm,
 * brand, make or person (CLAUDE.md rule 3).
 *
 * This is a table by number, not a rule. A house named here keeps its place in the chance deal (./shops.ts): the
 * houses beside it are dealt as if it still had the trade chance gave it, so naming one moves nobody else's. A house
 * that is no shop by rule (`faces`, or `on` for a piece of a long wall) is given a front in the wall's shader only: the
 * plans of the dressing and the people have their own copy of the shop rule and must not hear of it, or awnings,
 * boards, people and benches (which are solid) move.
 *
 * Pure: read by src/render/dart.ts and ./tradeFronts.ts; held by tests/fabric/trades67.test.ts.
 */
import { hash01 } from './streetFit';
import { LOOK, TRADES, TRADE_LIST, shopCode } from './shops';

export interface Trade67 {
  /** The building's number (`k`), and for one house of a row its place in the row. */
  k: number;
  house?: number;
  /** One of TRADES; undefined where the front is drawn with no lettering and its blind down (SHUT), or is a garage. */
  trade?: string;
  /** Where the record puts it, and how it came to this house. */
  where: string;
  /** 'read': the trade and the house's number are in the record; 'inferred': the street is; 'guessed': neither. */
  sure: 'read' | 'inferred' | 'guessed';
  /** The walls that have the front, by the bearing they face, where the shop rule gives the house none there. */
  faces?: readonly number[];
  /** Fronts on pieces of one long wall: the wall by its bearing, and for each the wall's bays it takes. */
  on?: { face: number; fronts: readonly { trade: string; bay: number; bays: number }[] };
  /** A garage's doors in this bay of the wall facing `face`, under a fascia. */
  garage?: { face: number; bay: number; fasciaOf: number };
  /** A look of its own (./shops.ts LOOK), where the one its number gives is a neighbour's. */
  look?: number;
  /** A board over the front, or words cut in it. */
  board?: 'steamers' | 'ices' | 'stamp-office';
}

/** The trade code of a front with its blind down: no word, a display of its own (./goods.ts). */
export const SHUT = TRADES.length + 1;

export const TRADES_1967: readonly Trade67[] = [
  // ---- Duke Street (R-58). The south side has the odd numbers from the Quay: Nos 1 and 3 are the backs of the Quay's
  // Nos 13 and 12, so the corner house beside them is No. 5, the next corner No. 9 and the end of the row No. 15. The
  // north side's even numbers go on from the Butterwalk's Nos 6 to 12: No. 14, No. 16, No. 18.
  { k: 2930, trade: 'BUTCHER', where: 'No. 5 Duke Street, a butcher (1961 to 1964)', sure: 'read' },
  { k: 2898, trade: 'BANK', where: 'No. 9 Duke Street, a bank (1840 to 1980), on the corner', sure: 'read' },
  { k: 2903, trade: 'NEWSPAPER OFFICE', where: "Duke Street, the newspaper's office (at No. 15 in 1969): the house beside the grocer's", sure: 'inferred' },
  { k: 2859, trade: 'GROCER', where: 'No. 15 Duke Street, a multiple grocer (1960s)', sure: 'read' },
  { k: 2902, trade: 'BANK', where: 'No. 18 Duke Street, a bank rebuilt in 1953', sure: 'read' },
  { k: 2897, trade: 'RADIO AND TELEVISION', where: 'No. 14 Duke Street, electrical goods (from 1964; the dates uncertain). Chance had put a third bank here', sure: 'inferred' },
  // ---- Lower Street (R-58).
  { k: 3302, trade: 'ANTIQUES', where: 'No. 22 Lower Street, antiques (1967)', sure: 'read' },
  { k: 3301, trade: 'CHANDLER', where: 'No. 24 Lower Street, a yacht chandler (1949 and 1969)', sure: 'read' },
  { k: 3343, trade: 'GROCER', where: 'No. 30 Lower Street, a grocer selling ices (1965)', sure: 'read', board: 'ices' },
  { k: 3344, trade: 'CHINA SHOP', where: 'Lower Street, a china shop (1969, no number given): the next shop up the street from No. 30', sure: 'guessed' },
  // ---- Oxford Street and Foss Street (R-59).
  { k: 3080, trade: 'LAUNDERETTE', where: "No. 4 Oxford Street, the town's first launderette (1960s): the fourth front from Lower Street", sure: 'read' },
  { k: 2727, trade: 'RADIO AND TELEVISION', where: 'No. 24 Foss Street, radio, television and records (1960s)', sure: 'read' },
  // ---- Victoria Road (R-57, R-56).
  { k: 2483, trade: 'MOTOR ENGINEERS', where: 'No. 53 Victoria Road, motor agents (1960s): the next front after Nos 45 to 51', sure: 'read', faces: [340] },
  { k: 2702, trade: 'VARIETY STORE', where: 'No. 13 Victoria Road, a variety store (from 1956)', sure: 'read' },
  { k: 2517, where: 'No. 39 Victoria Road, whose shop had been made a garage (the list; no date)', sure: 'inferred', garage: { face: 339, bay: 1, fasciaOf: 2533 } },
  // ---- The South Embankment (R-25).
  { k: 3118, trade: 'PRIVATE HOTEL', where: 'No. 6 South Embankment, an hotel (1950s and 1960s)', sure: 'read', faces: [176, 90] },
  { k: 3109, trade: 'CAFE', where: "No. 8 South Embankment, a cafe (1960s) under the river steamers' offices", sure: 'read', faces: [90], board: 'steamers' },
  { k: 3124, trade: 'TRAVEL AGENT', where: 'No. 24 South Embankment, a travel agent (1965): the last front but one of the row', sure: 'guessed', faces: [90] },
  // ---- Fairfax Place (R-35): its trade stays as chance dealt it.
  { k: 3059, trade: undefined, where: 'No. 29 Fairfax Place, the frieze of 1901 with its two carved words', sure: 'read', board: 'stamp-office' },
  // ---- Kingswear (R-22, R-23; decision D352): no shop by rule there, and nobody has said which houses these were.
  { k: 3515, where: 'The long range on the Square: a post office (lettered on the sheet of 1904) and a tobacconist (remembered)', sure: 'inferred', on: { face: 168, fronts: [{ trade: 'POST OFFICE', bay: 1, bays: 2 }, { trade: 'TOBACCONIST', bay: 4, bays: 2 }] } },
  { k: 3637, house: 3, trade: 'GROCER', where: "Ashleigh Flat, Fore Street, Kingswear: two shop windows of the twentieth century (the list); the trade is the game's", sure: 'guessed', faces: [338] },
  { k: 3637, house: 4, where: "Ashleigh Flat's other window, its blind down", sure: 'guessed', faces: [338] },
];

/** The line for building `k` (house `i` of its row), if the record names it. */
export function tradeOf(k: number, i?: number): Trade67 | undefined {
  return TRADES_1967.find((t) => t.k === k && (t.house === undefined || t.house === i));
}

/** The code of a trade by its word (1-based), as ./shops.ts deals them. */
export const tradeCode = (word: string): number => TRADES.indexOf(word) + 1;

/**
 * The front of a house named above: its trade, and how the front is made. `dealt` is what the deal gave a shop by rule: a
 * named house keeps the look, but for the white tiles that go with meat and fish and with nothing else.
 */
export function frontOf(num: number, t: Trade67, dealt?: { trade: number; look: number }): { trade: number; look: number } | undefined {
  const shut = !!t.faces && t.trade === undefined;
  if (!t.trade && !shut) return dealt;
  const trade = shut ? SHUT : tradeCode(t.trade!);
  return { trade, look: lookFor(trade, t.look ?? (dealt ? dealt.look : Math.floor(hash01(num, 44) * 32))) | (shut ? LOOK.noName : 0) };
}

/** A look with the stall riser its trade has. */
export function lookFor(trade: number, look: number): number {
  const t = TRADE_LIST[trade - 1];
  if (t && 'tiles' in t && t.tiles) return look | 3;
  return (look & 3) === 3 ? (look & ~3) | 1 : look;
}

/** What the wall's shader is told of a front on a piece of a wall (./tradeFronts.ts). */
export const pieceCode = (num: number, trade: string, i: number): number => {
  const c = tradeCode(trade);
  return shopCode(c, lookFor(c, Math.floor(hash01(num, 44 + i) * 16)));
};
