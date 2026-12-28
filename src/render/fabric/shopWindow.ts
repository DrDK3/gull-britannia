import { GOODS_ALT, GOODS_BLIND, GOODS_COLS, GOODS_DEALT, GOODS_DEPTH, GOODS_EDGE, GOODS_EXTRA, GOODS_FALL, GOODS_FIRST, GOODS_NAMED, GOODS_ROWS, GOODS_SEEN, GOODS_WIDE, goodsTile } from './goods';
import { TRADES, TRADE_LIST } from './shops';
import { OVER_THE_WAY } from './../patina';

/**
 * Gull Britannia: (vitrine) a shop window in the wall's shader: what is behind its glass, and what is in it.
 *
 * Behind it, the trade's display out of the sheet (goods.ts). Each pixel of the sheet says how far back it stands, so near to, on
 * Balanced and Ultra, a look goes in through the glass and is followed until it meets something: the loaf in front hides the
 * shelf behind it as the eye goes by, the bed is a floor, the window has cheeks at its ends and a ceiling. On Smooth, and far
 * off, the display is read once, as it was drawn.
 *
 * In it, the street, by the angle it is seen at: the sky over a soft band of fronts, or the river; no sash bars, eaves or slates,
 * which the old glass's unevenness broke into hard dark patches over the goods (the owner's "poor quality": they read as
 * camouflage). The sun's own glint, and by night the street's lamp.
 */

const f = (x: number, n = 3) => x.toFixed(n);

/** How much of the street a shop's glass shows at a square look: the cleanest pane in the street, so less than a house's. */
export const SHOP_FACE = 0.09;
/** The display as it is lit against the wall about it: it was traced with a white wall in the street's shade as 1. */
export const SHOP_LIGHT = 1.35;
/** The most steps a look takes behind the glass (each 1.55 times the last and 6 cm; the back is met in six). */
export const SHOP_STEPS = 9;
/** The trades that had their word on the glass (the signwriter's gilt, or white on a cafe's): the rest have a clear pane. From memory (E). */
export const ON_GLASS: readonly string[] = ['BANK', 'JEWELLER', 'CHEMIST', 'TEA ROOMS', 'TOBACCONIST', 'BOOKSELLER', 'CAFE', 'RESTAURANT', 'PRIVATE HOTEL', 'HAIRDRESSER', 'ESTATE AGENT', 'OUTFITTER', 'ANTIQUES'];
/** The cards in the shops' doors, after the trades' words in the lettering's sheet (facade.ts tradeAtlas). */
export const DOOR_CARDS = ['OPEN', 'CLOSED', 'ПЕРЕРЫВ'] as const;
/** The slot of the first of them: the last three of the sheet's 48. */
export const DOOR_CARD_SLOT = 45;

export const SHOP_PARS_GLSL = /* glsl */ `
        #define GOODS_COLS ${f(GOODS_COLS, 1)}
        #define GOODS_ROWS ${f(GOODS_ROWS, 1)}
        #define GOODS_VEILED ${f(GOODS_EXTRA.veiled, 1)}
        float goodsAlt(float t) {
          ${GOODS_ALT.map((a, i) => (a !== goodsTile(i) ? `if (abs(t - ${f(i, 1)}) < 0.5) return ${f(a, 1)};` : '')).filter(Boolean).join('\n          ')}
          return t;
        }
        // handoff: (trades, trades2) a trade's tile in the goods' sheet, as goods.ts goodsTile.
        float goodsTile(float t) {
          return t < ${f(GOODS_DEALT - 0.5, 1)} ? t : t < ${f(GOODS_DEALT + GOODS_FIRST - 0.5, 1)} ? t + ${f(GOODS_NAMED - GOODS_DEALT, 1)} : t < ${f(TRADES.length - 0.5, 1)} ? t + ${f(GOODS_NAMED - GOODS_DEALT + 1, 1)} : ${f(GOODS_BLIND, 1)};
        }
        // 1: gilt on the glass; 2: white; 0: a clear pane.
        float onGlass(float t) {
          ${TRADE_LIST.map((x, i) => (ON_GLASS.includes(x.word) ? `if (abs(t - ${f(i, 1)}) < 0.5) return ${x.word === 'CAFE' || x.word === 'TEA ROOMS' || x.word === 'HAIRDRESSER' ? '2.0' : '1.0'};` : '')).filter(Boolean).join('\n          ')}
          return 0.0;
        }
        float facShop = 0.0; // how much of the pixel is a shop's glass
        // The pixel's footprint on the wall (m), taken before any branch: a reading inside one has none of its own.
        vec2 wallDx = vec2(0.0);
        vec2 wallDy = vec2(0.0);
        // A display, p metres along its window and up it (as it was drawn): its colour, and how far back it stands (m).
        vec4 goodsRead(vec2 tileAt, vec2 p) {
          const vec2 k = vec2(${f((1 - 2 * GOODS_EDGE[0]) / GOODS_WIDE, 5)}, ${f(-(1 - 2 * GOODS_EDGE[1]) / GOODS_SEEN, 5)}) / vec2(GOODS_COLS, GOODS_ROWS);
          vec2 t = vec2(fract(p.x / ${f(GOODS_WIDE)}), 1.0 - clamp(p.y / ${f(GOODS_SEEN)}, 0.0, 1.0));
          t = vec2(${f(GOODS_EDGE[0], 5)}, ${f(GOODS_EDGE[1], 5)}) + t * vec2(${f(1 - 2 * GOODS_EDGE[0], 5)}, ${f(1 - 2 * GOODS_EDGE[1], 5)});
          vec4 c = textureGrad(uGoods, (tileAt + t) / vec2(GOODS_COLS, GOODS_ROWS), wallDx * k, wallDy * k);
          c.a = (1.0 - c.a) * ${f((GOODS_DEPTH.deep * 255) / (255 - GOODS_DEPTH.least), 4)};
          return c;
        }
        // What a look meets behind the glass. p: where it goes in (m along the display, m up from the bed); go: how far it moves along
        // and up for each metre in; deep: 1 near … 0 far. Gives the colour, and how far in it was met.
        vec4 goodsLook(vec2 tileAt, vec2 p, vec2 go, float deep) {
          vec4 c = goodsRead(tileAt, p);
#ifndef FAB_LOW
          if (deep > 0.0 && c.a > 0.012) {
            vec2 run = clamp(vec2(go.x, go.y + ${f(GOODS_FALL)}), -2.6, 2.6) * deep;
            // A step at a time, longer as it goes, and never past what it is looking at. Coming upon something nearer, it goes back to
            // where that began: a face it has reached is what is seen; an edge a hand's breadth in front of it has been passed behind,
            // and what stands there is what was last seen beside the edge (the sheet has nothing behind a thing).
            float z0 = 0.0;
            float over0 = c.a;
            vec4 last = c;
            for (int i = 0; i < ${SHOP_STEPS}; i++) {
              float z = min(over0 > 0.0 ? z0 + over0 : ${f(GOODS_DEPTH.deep)}, min(z0 * 1.55 + 0.06, ${f(GOODS_DEPTH.deep)}));
              c = goodsRead(tileAt, p + run * z);
              float over = c.a - z;
              if (abs(over) < 0.012) break;
              if (over < 0.0 && over0 > 0.0) {
                float a0 = z0;
                float a1 = z;
                float o1 = over;
                vec4 m = c;
                float at = z;
                for (int k = 0; k < 2; k++) {
                  at = mix(a0, a1, clamp(over0 / max(over0 - o1, 1e-4), 0.06, 0.94));
                  m = goodsRead(tileAt, p + run * at);
                  if (m.a > at) {
                    a0 = at;
                    over0 = m.a - at;
                    last = m;
                  } else {
                    a1 = at;
                    o1 = m.a - at;
                  }
                }
                if (abs(m.a - at) < 0.05) {
                  c = m;
                  break;
                }
              }
              if (over > 0.0) last = c;
              else c = last;
              z0 = z;
              over0 = over;
              if (z >= ${f(GOODS_DEPTH.deep - 0.001)}) break;
            }
          }
#endif
          return c;
        }`;

/** GLSL, after the patina's: what a shop's pane mirrors. The arguments are paneLight's (patina.ts). */
export const SHOP_PANE_GLSL = /* glsl */ `
        float shopFresnel(float cosA) { float g = 1.0 - clamp(cosA, 0.0, 1.0); g *= g; return ${f(SHOP_FACE)} + ${f(1 - SHOP_FACE)} * g * g; }
        vec3 shopPane(vec3 look, vec3 wn, vec3 n, float up, float along, float open, float night) {
          vec3 r = reflect(-look, n);
          float out1 = max(dot(r, wn), 0.03);
          vec3 sky = paneSky(r);
          float far1 = ${f(OVER_THE_WAY.width, 1)} / out1;
          float hit = up + r.y * far1;
          float at = along + dot(r, vec3(wn.z, 0.0, -wn.x)) * far1;
          // The fronts over the way as one soft band: some paler, some darker, the windows' share taken off all of it alike.
          vec3 front = (uPane[6] * max(-dot(uPaneSun.xyz, wn), 0.0) * step(0.0, uPaneSun.y) + uPane[7] * 0.6) * (0.12 + 0.03 * sin(at * 0.55 + 1.7) + 0.02 * sin(at * 0.23));
          vec3 street = mix(uPane[5] * 0.6, front, smoothstep(-0.9, 1.1, hit));
          float roofs = ${f(OVER_THE_WAY.eaves + OVER_THE_WAY.more / 2 + 0.8, 1)};
          street = mix(street, sky, smoothstep(roofs - 1.6, roofs + 1.6, hit));
          // The lamp down the street, when it is lit: one warm light and its glow, not a disc.
          vec2 lampAt = vec2(mod(at + 7.0, 26.0) - 13.0, (hit - 5.2) * 1.15);
          float l2 = dot(lampAt, lampAt);
          street += night * vec3(1.0, 0.66, 0.34) * (2.2 * exp(-7.0 * l2) + 0.16 * exp(-0.35 * l2));
          vec3 low = mix(uPane[1], uPane[2], 0.3);
          vec3 river = mix(low * vec3(0.3, 0.36, 0.38), low * vec3(0.26, 0.33, 0.25), smoothstep(-0.06, 0.03, r.y));
          river = mix(river, sky, smoothstep(0.05, 0.17, r.y));
          vec3 c = mix(street, river, open);
          // The sun itself, small and very bright, where the way to it is clear.
          float s = max(dot(r, uPaneSun.xyz), 0.0);
          s *= s; s *= s; s *= s; s *= s; s *= s; s *= s; s *= s; s *= s; // the 256th power
          float clear1 = step(0.02, uPaneSun.y) * mix(smoothstep(roofs - 1.0, roofs + 1.0, hit), smoothstep(0.02, 0.08, r.y), open);
          return c + uPane[6] * (5.0 * s + 40.0 * s * s * s * s) * clear1;
        }`;

/**
 * GLSL, after `lights_fragment_end`: a lamp in the street lies in the glass as shopPane draws it, a light with a glow. The light's own
 * highlight on so smooth a plate was a hard white disc on the goods (the owner's lit windows of December had one each).
 */
export const SHOP_LAMP_GLSL = /* glsl */ `
	reflectedLight.directSpecular *= 1.0 - 0.9 * facShop * uNight;`;
