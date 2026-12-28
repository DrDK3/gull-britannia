/**
 * Gull Britannia: (goods; owner, 28 December 2026: "Please make Kingswear station a working yard") what stands in
 * Kingswear's goods yard for the work that is done in it (docs/1967/kingswear-yard.md; the moving stock is
 * src/gull/game/goodsYard.ts). One plan, read by the drawing (./goodsYard67.ts), the bake's lists
 * (src/gull/view/heightCapture.ts), the street's people (src/render/population.ts) and the tests.
 *
 * Places are in the frame of the wharf's line from the end of its setts: `s` m along it, `c` m to its left (the river's
 * side). Everything solid keeps 2.5 m from every road's centre line to 4.2 m over the rail, and every man 2.6 m
 * (tests/gull/goodsYard.test.ts). The same on both presets. That such a yard still worked in 1967 is the game's choice;
 * where each thing stands in it is a guess.
 */
import type { JibCraneSpec } from '../../gull/game/plant';
import { LOOK, type PropId } from '../period/crowd';
import { WHARF_ROAD, along, type Pt } from './plan';

/** The wharf's line beyond the setts, as it is laid (src/render/layout67/kingswearRoads67.ts), every 12 m or so. */
const WHARF: readonly Pt[] = [
  ...WHARF_ROAD, [105.3, 156.2], [110.2, 159.6], [115.1, 163.1], [119.8, 166.8], [124.3, 170.7], [128.7, 174.8], [133, 179.1], [137, 183.5],
  [149.2, 196.7], [161.5, 209.9], [173.7, 223.2], [181.8, 232], [185.6, 236.6], [189.4, 241.3], [192.9, 246.1], [196.3, 251.1], [199.6, 256.1],
];

/** The point s m along the wharf's line and c m to its left, and the line's bearing there (degrees). */
export function yardAt(s: number, c: number): { e: number; n: number; bearing: number } {
  const p = along(WHARF, s);
  return { e: p.e - p.dn * c, n: p.n + p.de * c, bearing: (Math.atan2(p.de, p.dn) * 180) / Math.PI };
}

const place = (s: number, c: number, w: number, l: number, h: number) => ({ ...yardAt(s, c), w, l, h });

/** The buildings and the things on the ground: across the line, along it, and high (m). */
export const GOODS_THINGS = {
  /** The shunters' cabin: old sleepers on end, tarred, a stove inside and its pipe through the roof. */
  cabin: place(98, -6.6, 2.4, 3.4, 2.3),
  /** The lamp hut: corrugated iron, kept away from everything that burns. */
  lampHut: place(88, -6.4, 1.6, 1.9, 2.1),
  /** The weighbridge's plate in the setts, and its office. */
  weighbridge: place(62, -6.2, 2.6, 6, 0.04),
  weighHut: place(62, -9.4, 2.2, 2.6, 2.4),
  /** The platelayers' trolley, lifted off the road. */
  trolley: place(172, -5, 1.6, 2.0, 0.55),
  /** Sacks filled and standing by the coal bays, with the scales. */
  sacks: place(198.6, 4.8, 1.2, 2.6, 0.95),
} as const;

/** The loading gauge: a post on the river's side, its iron over the line at the height nothing may pass. */
export const LOADING_GAUGE = { ...yardAt(214, 3.1), height: 5.3, arm: 4.9, radius: 0.13 };

const crane = yardAt(134, 6.3);
/** The yard's crane, on its own short road on the wharf's edge: its jib is over the wharf's line, 5 m clear of the rail. */
export const GOODS_PLANT: readonly JibCraneSpec[] = [
  {
    kind: 'jib-crane', id: 'goods-crane', at: [+crane.e.toFixed(2), +crane.n.toFixed(2)], base: 4.0, rails: crane.bearing, gauge: 1.435, portal: 0, tower: 0,
    slew: crane.bearing + 78, jib: 9.5, luff: 50, house: [2.4, 3.0, 2.3], hook: 5.2, paint: 0x5a6048, housePaint: 0x6b6f5a,
  },
];
export const CRANE_ROAD = { ...crane, length: 9 };

/** The coal merchant's lorry at the end of the bays: one of the street's own, its tail to the sacks and the bays. */
export const COAL_LORRY = yardAt(204.6, 6.9);

/**
 * Today's footpath from Waterhead bridge comes south along the wharf's own line, between the rails, to `from`. With the
 * line at work nobody walks on it: whoever was dealt to that path keeps north of `n`, clear of every road by 2.6 m
 * (src/render/population.ts, after the draw, so that no other walker in the town moves).
 */
export const WHARF_PATH = { from: [183.6, 227.5], n: 312 } as const;

export interface GoodsHand {
  role: string;
  e: number;
  n: number;
  /** Which way he faces (compass, degrees). */
  facing: number;
  act: 'idle' | 'chat' | 'hold' | 'watch';
  look: number;
  /** His overalls, waistcoat or coat (sRGB); the garrison's men wear their own. */
  dress?: number;
  prop?: PropId;
  group: number;
}

const NAVY = 0x262c3a;
const GREY = 0x4e4f4a;
const BROWN = 0x5d4a36;
const BLACK = 0x25241f;
/** `turn`: how far he is turned from the line's bearing there (90 is with his back to the river). */
const man = (role: string, s: number, c: number, turn: number, act: GoodsHand['act'], group: number, dress?: number, prop?: PropId): GoodsHand => {
  const p = yardAt(s, c);
  return { role, e: +p.e.toFixed(2), n: +p.n.toFixed(2), facing: (((p.bearing + turn) % 360) + 360) % 360, act, look: dress === undefined ? LOOK.garrison : LOOK.man, dress, prop, group };
};

/**
 * Who works it: a fixed plan on no shared stream, the last of the street's standing people (as src/render/period/
 * yardHands.ts), so that nobody else's place in the list moves. Solid, and they answer a gull as the street does.
 */
export const GOODS_HANDS: readonly GoodsHand[] = [
  { ...man('shunter', 165, -3.6, 60, 'idle', 0, NAVY) },
  { ...man('goods guard', 150, -3.8, -60, 'hold', 1, NAVY, 'cup') },
  { ...man('checker', 113, -3.7, 80, 'hold', 2, BROWN, 'clipboard') },
  { ...man('goods porter', 13.4, -6.4, 200, 'chat', 3, GREY) },
  { ...man('goods porter', 12.2, -6.9, 25, 'chat', 3, GREY) },
  { ...man('coal merchant’s man', 200.9, 4.4, 160, 'idle', 4, BLACK) },
  { ...man('crane driver', 129.3, 4.4, 30, 'idle', 5, GREY) },
  { ...man('lampman', 91, -5.6, 200, 'idle', 6, NAVY) },
  { ...man('ganger', 220, 4.4, 20, 'chat', 7, BROWN) },
  { ...man('ganger’s mate', 221.1, 4.9, -155, 'chat', 7, GREY) },
  { ...man('man with a mug', 101.4, -5.6, 90, 'hold', 8, NAVY, 'cup') },
  { ...man('transport clerk, counting', 121, -4.2, 95, 'hold', 9, undefined, 'clipboard') },
  { ...man('sentry who has found the tea', 102.3, -6.3, -110, 'hold', 8, undefined, 'cup') },
];

/** The group numbers of the goods yard's men in the street's list of standing people (12,000,000 and on). */
export const GOODS_HANDS_GROUP = 12_000_000;
