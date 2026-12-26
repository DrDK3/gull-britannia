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
  on?: { face: number; fronts: readonly { trade: string; bay: number; bays: number; large?: boolean }[] };
  /** A garage's doors in this bay of the wall facing `face`, under a fascia. */
  garage?: { face: number; bay: number; fasciaOf: number };
  /** A look of its own (./shops.ts LOOK), where the one its number gives is a neighbour's. */
  look?: number;
  /** (trades2) A shop beside it that chance had given the same trade, moved to another: `trade` is no record's. */
  movedFor?: number;
  /** A board over the front, or words cut in it. */
  board?: 'steamers' | 'ices' | 'stamp-office';
}

/**
 * (trades2) The Butterwalk's shops, which are a landmark's own fronts under its arcade and get none here, only their word: the
 * house by its place from the west (No. 12, No. 10, No. 8, No. 6).
 */
export const WALK_TRADES: readonly { plot: number; trade: string; where: string; sure: 'read' | 'inferred' }[] = [
  { plot: 0, trade: 'CHEMIST', where: 'No. 12 Duke Street, a chemist (1950s to 1978)', sure: 'read' },
  // (the lead) The directory gives it no year, as it gives none to Nos 20 to 24 over the road (D367, D370).
  { plot: 2, trade: 'WOOL SHOP', where: 'No. 8 Duke Street, a wool shop (undated in the directory)', sure: 'inferred' },
];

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
  // (trades2) No. 1 is the back of the Quay's No. 13: the west half of its long side, the Quay's own front as it was.
  { k: 2943, where: 'No. 1 Duke Street, a tobacconist and confectioner (1960s)', sure: 'read', on: { face: 352, fronts: [{ trade: 'TOBACCONIST', bay: 2, bays: 2 }] } },
  { k: 2975, trade: 'ESTATE AGENT', where: 'No. 2 Duke Street, estate agents (1958 and 1969): the house at the east end of the Butterwalk (Nos 6 to 12)', sure: 'read' },
  { k: 2856, trade: 'DRAPER', where: 'No. 20 Duke Street, a draper (undated): the next front after No. 18', sure: 'inferred' },
  { k: 2844, trade: 'BUTCHER', where: 'No. 22 Duke Street, a butcher (undated)', sure: 'inferred' },
  { k: 2820, trade: 'GREENGROCER', where: 'No. 24 Duke Street, a greengrocer and florist (undated)', sure: 'inferred' },
  // ---- Lower Street (R-58).
  { k: 3302, trade: 'ANTIQUES', where: 'No. 22 Lower Street, antiques (1967)', sure: 'read' },
  { k: 3301, trade: 'CHANDLER', where: 'No. 24 Lower Street, a yacht chandler (1949 and 1969)', sure: 'read' },
  { k: 3343, trade: 'GROCER', where: 'No. 30 Lower Street, a grocer selling ices (1965)', sure: 'read', board: 'ices' },
  { k: 3344, trade: 'CHINA SHOP', where: 'Lower Street, a china shop (1969, no number given): the next shop up the street from No. 30', sure: 'guessed' },
  // ---- Oxford Street and Foss Street (R-59).
  { k: 3080, trade: 'LAUNDERETTE', where: "No. 4 Oxford Street, the town's first launderette (1960s): the fourth front from Lower Street", sure: 'read' },
  { k: 2727, trade: 'RADIO AND TELEVISION', where: 'No. 24 Foss Street, radio, television and records (1960s)', sure: 'read' },
  // ---- Foss Street (trades2). The even numbers on the east side: Nos 6, 8 and 10 to Flavel Street, No. 12 on its other corner,
  // the chapel, and Nos 20, 22 and 24. The odd numbers on the west are the list's own to No. 19.
  { k: 2827, trade: 'RESTAURANT', where: 'No. 6 Foss Street, a licensed restaurant (1966 to 1979)', sure: 'read' },
  { k: 2723, trade: 'GROCER', where: 'No. 11 Foss Street, a grocer (to the 1960s)', sure: 'read' },
  { k: 2726, trade: 'BOOTMAKER', where: 'No. 13 Foss Street, which chance had made a grocer beside the grocer of No. 11', sure: 'guessed', movedFor: 2723 },
  { k: 2748, trade: 'HAIRDRESSER', where: 'No. 12 Foss Street, a hairdresser and tobacconist (1950s and 1960s): the corner over Flavel Street from No. 10', sure: 'read' },
  { k: 2728, trade: 'OUTFITTER', where: 'No. 15 Foss Street, casual clothes (1961): its south half, which chance had made an outfitter too', sure: 'read' },
  { k: 2699, trade: "CHILDREN'S WEAR", where: "No. 17 Foss Street, children's wear (1967 to 1970): the half that is a shop", sure: 'read' },
  { k: 2668, trade: 'RADIO AND TELEVISION', where: "No. 19b Foss Street, radio and television (1961): No. 19's back half, with its own front to Broadstone", sure: 'read' },
  { k: 2725, trade: 'BUTCHER', where: "No. 22 Foss Street, a butcher (1960s), over the game dealer's front the list describes", sure: 'read', faces: [248] },
  // ---- Victoria Road (R-57, R-56).
  { k: 2483, trade: 'MOTOR ENGINEERS', where: 'No. 53 Victoria Road, motor agents (1960s): the next front after Nos 45 to 51', sure: 'read', faces: [340] },
  { k: 2702, trade: 'VARIETY STORE', where: 'No. 13 Victoria Road, a variety store (from 1956)', sure: 'read' },
  { k: 2517, where: 'No. 39 Victoria Road, whose shop had been made a garage (the list; no date)', sure: 'inferred', garage: { face: 339, bay: 1, fasciaOf: 2533 } },
  // (trades2)
  { k: 2804, trade: 'BAKER', where: 'No. 3 Victoria Road, a baker with a restaurant (1965)', sure: 'read' },
  { k: 2792, trade: 'TOBACCONIST', where: 'No. 1 Victoria Road, which chance had made a baker beside the baker of No. 3: it has the trade chance gave No. 3', sure: 'guessed', movedFor: 2804 },
  { k: 2754, trade: 'BUTCHER', where: 'No. 4 Victoria Road, a butcher (1963): the front between No. 2 on the corner and the inn', sure: 'read' },
  { k: 2674, trade: 'CAFE', where: 'No. 15 Victoria Road, a coffee house (mid 1960s)', sure: 'read' },
  // ---- Market Street (trades2): Nos 1, 3, 4, 5, 6 and 7 are the list's own, one side of the street, odd and even together.
  { k: 2732, trade: 'LAUNDERETTE', where: 'No. 2 Market Street, a launderette (1960s to 1988): the front between the inn and No. 3', sure: 'read' },
  { k: 2695, trade: 'BAKER', where: 'No. 4 Market Street, a baker (1965), on the corner of Union Street', sure: 'read', faces: [249] },
  { k: 2673, trade: 'FISH AND CHIPS', where: 'No. 9 Market Street, fish and chips (1961): the last house of the street, one door past No. 7', sure: 'inferred', faces: [281, 310] },
  // ---- Smith Street, Higher Street and Anzac Street (trades2). In Smith Street the even numbers are on the north: No. 6 and
  // Nos 14 and 16 are the list's own, so the two fronts before No. 6 are No. 4 and No. 2.
  { k: 2976, trade: 'IRONMONGER', where: 'Nos 1 and 2 Smith Street, an ironmonger (1960s): No. 2, the wide front', sure: 'read' },
  { k: 2951, trade: 'GROCER', where: 'No. 4 Smith Street, a grocer (1953 to 1968)', sure: 'read' },
  { k: 2926, trade: 'ANTIQUES', where: 'No. 6 Smith Street, antiques (1965)', sure: 'read' },
  { k: 2906, trade: 'GROCER', where: 'No. 7 Smith Street, a grocer (1965), over the Victorian shop front the list describes', sure: 'read', faces: [5] },
  { k: 2923, trade: 'CARPETS', where: 'No. 12 Higher Street, carpets (1964)', sure: 'read' },
  { k: 2841, trade: "LADIES' WEAR", where: "No. 5 Anzac Street, corsets and ladies' wear (1967 and 1968)", sure: 'read' },
  // ---- Hauley Road (trades2): no number is given.
  { k: 3076, trade: 'ANTIQUES', where: 'Hauley Road, antiques and a cafe (1961 to 1972, no number): the long house of two shopfronts, where the data still has a tea house', sure: 'guessed', on: { face: 183, fronts: [{ trade: 'CAFE', bay: 3, bays: 2 }] } },
  // ---- The South Embankment (R-25).
  { k: 3118, trade: 'PRIVATE HOTEL', where: 'No. 6 South Embankment, an hotel (1950s and 1960s)', sure: 'read', faces: [176, 90] },
  { k: 3109, trade: 'CAFE', where: "No. 8 South Embankment, a cafe (1960s) under the river steamers' offices", sure: 'read', faces: [90], board: 'steamers' },
  { k: 3124, trade: 'TRAVEL AGENT', where: 'No. 24 South Embankment, a travel agent (1965): the last front but one of the row', sure: 'guessed', faces: [90] },
  // ---- Fairfax Place (R-35): its trade stays as chance dealt it.
  { k: 3059, trade: undefined, where: 'No. 29 Fairfax Place, the frieze of 1901 with its two carved words', sure: 'read', board: 'stamp-office' },
  // ---- Fairfax Place (trades2). The west side is the list's own to Nos 11 and 12; the east goes on from No. 16 north, and
  // back from No. 28: No. 27, No. 26, No. 25, and the corner of Raleigh Street, which has No. 23 or 24 or both.
  { k: 2982, trade: 'RESTAURANT', where: 'No. 10 Fairfax Place, a restaurant (1962 to 1989)', sure: 'read' },
  { k: 2983, trade: 'BOOKSELLER', where: 'Nos 11 and 12 Fairfax Place, a bookseller (1951 to 2011)', sure: 'read' },
  { k: 3056, trade: 'DRY CLEANERS', where: 'No. 17 Fairfax Place, dry cleaners (1967)', sure: 'read' },
  { k: 3054, trade: 'CAFE', where: 'No. 23 Fairfax Place, a cafe (1960s): the corner of Raleigh Street', sure: 'inferred' },
  { k: 3058, trade: 'ELECTRICITY SHOWROOM', where: "No. 25 Fairfax Place, the electricity board's (1969): the third front south of No. 28", sure: 'inferred' },
  { k: 3062, trade: 'AUCTION ROOMS', where: 'No. 26 Fairfax Place, auction rooms (1968): the second front south of No. 28', sure: 'inferred' },
  // ---- Kingswear (R-22, R-23; decision D352): no shop by rule there, and nobody has said which houses these were.
  { k: 3515, where: 'The long range on the Square: a post office (lettered on the sheet of 1904) and a tobacconist (remembered)', sure: 'inferred', on: { face: 168, fronts: [{ trade: 'POST OFFICE', bay: 1, bays: 2 }, { trade: 'TOBACCONIST', bay: 4, bays: 2, large: true }] } },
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
  // (trades2) Every named front goes down to its ground: Ashleigh Flat's street falls a metre along it.
  return { trade, look: lookFor(trade, t.look ?? (dealt ? dealt.look : Math.floor(hash01(num, 44) * 32))) | (shut ? LOOK.noName : 0) | LOOK.toGround };
}

/** A look with the stall riser its trade has. */
export function lookFor(trade: number, look: number): number {
  const t = TRADE_LIST[trade - 1];
  if (t && 'tiles' in t && t.tiles) return look | 3;
  return (look & 3) === 3 ? (look & ~3) | 1 : look;
}

/** What the wall's shader is told of a front on a piece of a wall (./tradeFronts.ts). */
export const pieceCode = (num: number, trade: string, i: number, large = false): number => {
  const c = tradeCode(trade);
  return shopCode(c, lookFor(c, Math.floor(hash01(num, 44 + i) * 16)) | LOOK.toGround | (large ? LOOK.large : 0));
};
