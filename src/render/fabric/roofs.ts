import { hash01 } from './streetFit';

/**
 * Gull Britannia: (houses) what a roof is covered with and how it is finished at its edges, for the roofs' part of the
 * facade shader (facade.ts, ROOF_GLSL below): drawing only, nothing here moves a vertex. Docs: docs/1967/fabric.md, "Roofs".
 *
 * A roof's triangle carries, in the attributes a wall uses for its windows:
 *   aWall.x, aWall.y   metres in from the roof's two ends, measured on the slope's plan (a gable's wall, or the hip's line)
 *   aGround            the ridge's and the eaves' heights (m ODN), 1
 *   aFace              the covering (ROOF), its ends (END, and which end has a stack), the house's seed, 0
 * (aWall.z and .w stay 0: that is how the shader knows a roof.)
 */

/** Coverings (aFace.x). */
export const ROOF = { slate: 0, old: 1, slurried: 2, asbestos: 3, iron: 4, tile: 5, flat: 6 } as const;

/** What a slope ends in: nothing drawn, a verge over a free gable, a neighbour or a wall standing up, a hip. */
export const END = { none: 0, verge: 1, abutment: 2, hip: 3 } as const;

/** aFace.y of a roof: the two ends, and whether a stack stands at each. */
export const roofEnds = (a: number, b: number, stackA = false, stackB = false): number => a + 8 * b + (stackA ? 64 : 0) + (stackB ? 128 : 0);

/**
 * The covering of an ordinary building's roof, by its number (E: the shares). Sheds, garages and stores: corrugated
 * asbestos-cement or iron on about half. Houses: half in old slate laid in diminishing courses, one in fourteen of the old
 * town's washed over with cement ("slurried": how a failing Devon roof was kept going), the rest clean slate.
 */
export function roofKind(num: number, o: { tile: boolean; flat: boolean; shed: boolean; oldTown: boolean; listed: boolean; parent?: number }): number {
  if (o.flat) return ROOF.flat;
  if (o.tile) return ROOF.tile;
  if (o.shed) {
    const s = hash01(num, 71);
    if (s < 0.32) return ROOF.asbestos;
    if (s < 0.54) return ROOF.iron;
  }
  if (o.oldTown && !o.shed && hash01(num, 72) < (o.listed ? 0.04 : 0.075)) return ROOF.slurried;
  // A terrace was slated at one time: old or clean by the terrace's number.
  return o.listed || hash01(o.parent ?? num, 73) < (o.oldTown ? 0.62 : 0.4) ? ROOF.old : ROOF.slate;
}

/** The data's classes that are not houses: sheds, stores and workshops. */
export const SHED_CLASSES = new Set(['garage', 'garages', 'shed', 'farm_auxiliary', 'industrial', 'static_caravan']);

/** Metres in from the line p to q, on the side of `within` (linear in the point, so a triangle carries it exactly). */
export function inwardOf(p: readonly [number, number], q: readonly [number, number], within: readonly [number, number]): (e: number, n: number) => number {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const x = -(q[1] - p[1]) / l;
  const y = (q[0] - p[0]) / l;
  const s = (within[0] - p[0]) * x + (within[1] - p[1]) * y < 0 ? -1 : 1;
  return (e, n) => s * ((e - p[0]) * x + (n - p[1]) * y);
}

/** Does an outline turn a corner at b (by more than about 20 degrees)? */
export function turns(a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]): boolean {
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  return Math.abs(ux * vy - uy * vx) > 0.34 * Math.hypot(ux, uy) * Math.hypot(vx, vy);
}

/** The old towns, where the failing roofs were (rough boxes, E): Dartmouth's old streets and Kingswear's foot. */
export const inOldTown = (e: number, n: number): boolean => (e >= -520 && e <= -230 && n >= -160 && n <= 700) || (e >= -20 && e <= 200 && n >= -120 && n <= 140);

/** Diminishing courses: how deep a course shows at the eaves and at the ridge (m). */
export const COURSE = { eaves: 0.34, ridge: 0.17, plain: 0.25 } as const;
const D = COURSE.eaves - COURSE.ridge;
const f = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/** GLSL: globals the roof's colour leaves for its relief (the colour is worked first), and a thin line's true share of a pixel. */
export const ROOF_PARS_GLSL = /* glsl */ `
        float rfH = 0.0;   // the roof's relief here (0 to 1), and how strongly it is felt
        float rfK = 0.0;
        // The share of a pixel of width w that a band from a to b covers (a line thinner than the pixel gives its share, no more).
        float aaLine(float x, float a, float b, float w) { return clamp((x - a) / w + 0.5, 0.0, 1.0) - clamp((x - b) / w + 0.5, 0.0, 1.0); }`;

/**
 * GLSL: a roof's fragment (in `<color_fragment>`, where vWall.z is 0 and the face looks up). Slates in courses, each a
 * little its own colour and its tail in shade, deeper courses at the eaves of an old roof; sheets with their corrugations
 * and laps; tiles. Every pattern is a share of the pixel it covers, so it fades to its own mean. Then the edges, moss by
 * aspect, a patch of newer slate and the weather.
 */
export const ROOF_GLSL = /* glsl */ `
          vec3 rf = roofFrame();
          vec3 rN = normalize(vBNormal);
          float kind = floor(vFace.x + 0.5);
          float rFlags = floor(vFace.y + 0.5);
          // (Rounded: a hash of an interpolated value differs pixel to pixel.)
          float rSeed = floor(vFace.z + 0.5);
          // A flat roof (lead, felt or asphalt) has no courses.
          float pitched = smoothstep(0.995, 0.97, rN.y);
          bool edged = vGround.z > 0.5;
          float fromRidge = edged ? (vGround.x - vBWorld.y) * rf.z : 4.0;
          float toEaves = edged ? (vBWorld.y - vGround.y) * rf.z : 4.0;
          float north = clamp(-rN.z / max(length(rN.xz), 0.05), -1.0, 1.0) * pitched;
          float wrx = max(fwidth(rf.x), 1e-4);
          float wry = max(fwidth(rf.y), 1e-4);
          vec3 roofBase = diffuseColor.rgb;
          float sheet = step(2.5, kind) * step(kind, 4.5);
          if (pitched < 0.5) {
            // Flat: felt in strips of 0.9 m, or lead with a roll every 0.7 m, and where the water stands.
            bool lead = fract(rSeed * 0.31) < 0.4;
            float sx = lead ? vBWorld.x / 0.7 : vBWorld.x / 0.9;
            float seam = aaLine(fract(sx), 0.0, lead ? 0.08 : 0.04, max(fwidth(sx), 1e-4));
            diffuseColor.rgb *= 1.0 - 0.22 * (seam - 0.05);
            float pond = smoothstep(0.55, 0.75, bNoise(vBWorld.xz * 0.45 + rSeed));
            diffuseColor.rgb *= 1.03 - 0.14 * pond;
          } else if (sheet > 0.5) {
            // Corrugated sheet: asbestos-cement (0.146 m) or iron (0.076 m), in sheets 1 m wide, lapped every 1.8 m.
            bool iron = kind > 3.5;
            float pitch = iron ? 0.076 : 0.146;
            float cx = rf.x / pitch;
            float kc = 1.0 - smoothstep(0.25, 0.5, fwidth(cx));
            float wave = 0.5 + 0.5 * cos(6.2832 * cx);
            float ly = rf.y / 1.8;
            float lx = rf.x / 1.02 + 0.5 * mod(floor(ly), 2.0);
            float lap = aaLine(fract(ly), 0.0, 0.035, max(wry / 1.8, 1e-4));
            float side = aaLine(fract(lx), 0.0, 0.03, max(wrx / 1.02, 1e-4));
            float one = bHash(vec2(floor(lx), floor(ly)) + rSeed);
            vec3 sheetCol = iron ? (fract(rSeed * 0.37) < 0.5 ? vec3(0.24, 0.25, 0.26) : vec3(0.15, 0.05, 0.033)) : vec3(0.27, 0.265, 0.245);
            roofBase = sheetCol;
            diffuseColor.rgb = sheetCol * (0.92 + 0.16 * one) * (1.0 - 0.22 * (1.0 - wave) * kc - 0.11 * (1.0 - kc)) * (1.0 - 0.4 * lap) * (1.0 - 0.2 * side);
            if (iron) {
              float rust = smoothstep(0.5, 0.78, 0.65 * bNoise(vec2(rf.x * 1.3, rf.y * 0.5) + rSeed) + 0.35 * bNoise(rf.xy * 4.0) + 0.12 * (1.0 - smoothstep(0.0, 0.5, toEaves)));
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.07, 0.03), 0.8 * rust);
            }
            rfH = wave;
            rfK = (1.0 - smoothstep(0.1, 0.25, fwidth(cx))) * 0.9;
          } else {
            bool tile = kind > 4.5 && kind < 5.5;
            bool slurry = kind > 1.5 && kind < 2.5;
            bool old = kind > 0.5 && !tile;
            float courseM = tile ? 0.1 : ${f(COURSE.plain)};
            float rowF = rf.y / courseM;
            if (old && edged) {
              // Diminishing courses: ${COURSE.eaves} m at the eaves to ${COURSE.ridge} at the ridge; the row is the courses' count from the eaves.
              float L = max(toEaves + fromRidge, 0.5);
              float up = clamp(toEaves / L, 0.0, 1.0);
              courseM = ${f(COURSE.eaves)} - ${f(+D.toFixed(3))} * up;
              rowF = -L / ${f(+D.toFixed(3))} * log(1.0 - ${f(+(D / COURSE.eaves).toFixed(4))} * up);
            }
            float row = floor(rowF);
            float wide = tile ? 0.165 : 0.3;
            float shift = old ? bHash(vec2(row, 5.0)) : 0.5 * mod(row, 2.0);
            float colF = rf.x / wide + shift;
            float fwR = wry / courseM;
            float fwC = wrx / wide;
            // The slope's courses are kept to nearly half a pixel's beat (aaLine gives each its share), the slates a little less.
            float kR = 1.0 - smoothstep(0.3, 0.6, fwR);
            float kC = 1.0 - smoothstep(0.25, 0.5, fwC);
            float kS = kR * kC;
            float tail = mix(0.12, aaLine(fract(rowF), 0.0, 0.12, max(fwR, 1e-4)), kR);
            float joint = mix(0.04, aaLine(fract(colF), 0.0, 0.04, max(fwC, 1e-4)), kS);
            vec2 cell = vec2(floor(colF), row);
            float one = bHash(cell + rSeed);
            // What a course is by itself: a run of slates from one quarry, which reads as courses from further than one slate does.
            float band = bNoise(vec2(rf.x * 0.22 + rSeed, rowF * 0.8)) - 0.5;
            float kB = 1.0 - smoothstep(0.35, 0.8, fwR * 0.8);
            float tone = (tile ? 0.34 : old ? 0.26 : 0.18) * (one - 0.5) * kS + 0.2 * band * kB;
            vec3 slateCol = roofBase;
            // Slate leans blue, green-grey or purple from one house to the next, a little.
            if (!tile) slateCol *= rSeed < 28.0 ? vec3(0.95, 0.99, 1.06) : rSeed < 46.0 ? vec3(1.0, 1.03, 0.98) : rSeed < 58.0 ? vec3(1.05, 0.98, 1.03) : vec3(1.0);
            slateCol *= 1.0 + 0.1 * (fract(rSeed * 0.713) - 0.5);
            if (!slurry) {
              // The odd slate replaced: bluer and cleaner than its neighbours; and a patch of them on some roofs.
              float swap = step(0.985, fract(one * 7.31)) * kS;
              vec2 pc = vec2(rf.x / 4.3 + rSeed * 0.37, rowF / 11.0);
              float ph = bHash(floor(pc) + rSeed + 31.0);
              vec2 pf = fract(pc) - vec2(0.2, 0.25);
              float patchS = step(ph, 0.075) * aaBox(pf.x, 0.0, 0.18 + 2.6 * ph + 0.035 * (shift - 0.5), wrx / 4.3) * aaBox(pf.y, 0.0, 0.45, fwR / 11.0);
              slateCol = mix(slateCol, slateCol * vec3(0.74, 0.82, 0.95), max(swap, patchS));
              tone *= 1.0 - 0.6 * patchS;
            } else {
              // Cement wash over the slates: pale, thin on the tails, gone in places.
              float wash = 0.58 + 0.42 * smoothstep(0.2, 0.55, bNoise(rf.xy * 0.8 + rSeed)) - 0.25 * smoothstep(0.62, 0.8, bNoise(rf.xy * vec2(2.2, 3.1) + 4.0));
              slateCol = mix(slateCol, vec3(0.235, 0.228, 0.205), 0.85 * wash);
              tone *= 0.45;
            }
            diffuseColor.rgb = slateCol * (1.0 + tone) * (1.0 - (slurry ? 0.22 : 0.42) * (tail - 0.12)) * (1.0 - (slurry ? 0.1 : 0.28) * (joint - 0.04)) * 0.985;
            // The relief: each slate lifted at its tail, a little askew of the next.
            // It goes sooner than the colour does: a course a few pixels deep has one bright pixel a slate in a low sun (rows of
            // orange dots on a dark roof at File 4's evening).
            float kH = (1.0 - smoothstep(0.07, 0.18, fwR)) * (1.0 - smoothstep(0.1, 0.25, fwC));
            rfH = fract(rowF) * 0.7 + 0.25 * (one - 0.5) * fract(colF);
            rfK = kH * (slurry ? 0.6 : 0.9);
          }
          // ---- weather. Moss and lichen by aspect: thick on a north slope and along the eaves, thin in the sun.
          float drift = 0.3 * bNoise(vec2(rf.x * 0.45, rf.y * 0.7) + 3.0 + rSeed) + 0.36 * bNoise(vec2(rf.x * 1.9, rf.y * 3.1) + 9.0) + 0.34 * mix(0.5, bNoise(vec2(rf.x * 5.3, rf.y * 8.7) + 1.0), keep(rf.y * 8.7) * keep(rf.x * 5.3));
          float mossy = drift + 0.17 * north + 0.12 * (1.0 - smoothstep(0.2, 2.2, toEaves)) - (kind < 0.5 ? 0.09 : 0.0) + 0.1 * (fract(rSeed * 0.417) - 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.086, 0.045), 0.5 * smoothstep(0.55, 0.95, mossy) * pitched);
          // Yellow-grey lichen in rosettes on the sunny side.
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.19, 0.13), 0.22 * smoothstep(0.6, 0.85, drift - 0.1 * north) * (1.0 - smoothstep(0.55, 0.95, mossy)) * pitched);
          diffuseColor.rgb *= 1.0 - 0.16 * (1.0 - smoothstep(0.15, 1.1, fromRidge)) * pitched;
#ifndef FAB_LOW
          // Streaks down the fall, and rust from an iron nail or hook in the odd one.
          float sk = bNoise(vec2(rf.x * 2.1 + rSeed, rf.y * 0.18) + 5.0);
          float skk = keep(rf.x * 2.1) * smoothstep(0.3, 1.5, fromRidge) * pitched;
          diffuseColor.rgb *= 1.0 - 0.13 * smoothstep(0.55, 0.85, sk) * skk;
          vec2 rc = vec2(rf.x / 2.7 + rSeed, rf.y / 3.0);
          float rh = bHash(floor(rc) + 11.0);
          float rs = step(rh, 0.06) * aaLine(fract(rc.x), 0.4, 0.43 + 0.02 * bNoise(rf.xy * 3.0), max(wrx / 2.7, 1e-4)) * smoothstep(0.0, 0.7, fract(rc.y)) * step(fract(rc.y), 0.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.075, 0.035), 0.5 * rs * pitched);
#endif
          diffuseColor.rgb *= 0.93 + 0.12 * bNoise(vBWorld.xz * 0.15);
          // ---- the edges (a pitched roof whose builder gave them)
          if (edged && pitched > 0.5) {
            float dE = min(vWall.x, vWall.y);
            bool isA = vWall.x < vWall.y;
            float code = isA ? mod(rFlags, 8.0) : mod(floor(rFlags / 8.0 + 1e-3), 8.0);
            bool stack = isA ? mod(floor(rFlags / 64.0 + 1e-3), 2.0) > 0.5 : floor(rFlags / 128.0 + 1e-3) > 0.5;
            vec3 mortar = vec3(0.22, 0.21, 0.185) * (0.85 + 0.3 * bNoise(rf.xy * 5.0));
            vec3 clay = vec3(0.088, 0.066, 0.052) * (0.85 + 0.3 * bHash(vec2(floor(rf.y / 0.45), rSeed)));
            // Two rows bedded under the ridge tiles, in mortar.
            float bed = aaLine(fromRidge, 0.0, 0.2, wry);
            diffuseColor.rgb = mix(diffuseColor.rgb, mortar, 0.7 * bed * (1.0 - sheet));
            if (code > 0.5 && code < 1.5) {
              // A verge: the slates' ends pointed up in mortar on an undercloak, a dark line at the very edge.
              float v0 = aaLine(dE, 0.035, 0.1, wrx);
              diffuseColor.rgb = mix(diffuseColor.rgb, mortar, 0.75 * v0);
              diffuseColor.rgb *= 1.0 - 0.6 * aaLine(dE, -1.0, 0.035, wrx);
              diffuseColor.rgb *= 1.0 - 0.3 * aaLine(dE, 0.1, 0.13, wrx);
            } else if (code > 1.5 && code < 2.5) {
              // Against a neighbour's wall: a cement fillet, or lead, and the dirt that gathers by it.
              vec3 fil = fract(rSeed * 0.19) < 0.5 ? mortar : vec3(0.15, 0.16, 0.17);
              diffuseColor.rgb = mix(diffuseColor.rgb, fil, 0.65 * aaLine(dE, -1.0, 0.11, wrx));
              diffuseColor.rgb *= 1.0 - 0.25 * aaLine(dE, 0.11, 0.24, wrx);
            } else if (code > 2.5) {
              // A hip: a row of clay ridge tiles down it, jointed, bedded in mortar either side.
              float hj = aaLine(fract(rf.y / 0.45), 0.0, 0.05, max(wry / 0.45, 1e-4));
              diffuseColor.rgb = mix(diffuseColor.rgb, clay * (1.15 - 0.45 * smoothstep(0.0, 0.13, dE)) * (1.0 - 0.4 * hj), aaLine(dE, -1.0, 0.13, wrx));
              diffuseColor.rgb = mix(diffuseColor.rgb, mortar, 0.7 * aaLine(dE, 0.13, 0.17, wrx));
            }
            if (stack) {
              // Lead round the stack (roofscape.ts has its flashing up the shaft): an apron below it and soakers beside it; and
              // the wash of soot and lime down the slope under it.
              float apron = aaLine(dE, -1.0, 0.78, wrx) * aaLine(fromRidge, 0.0, 0.78, wry);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.16, 0.172) * (0.85 + 0.25 * bNoise(rf.xy * 3.0)), 0.8 * apron);
              diffuseColor.rgb *= 1.0 - 0.3 * aaLine(fromRidge, 0.78, 0.84, wry) * aaLine(dE, -1.0, 0.78, wrx);
              float wash = smoothstep(0.95, 0.55, dE + 0.25 * bNoise(vec2(rf.x * 2.0, rf.y * 0.5))) * smoothstep(0.7, 0.9, fromRidge) * smoothstep(4.2, 1.0, fromRidge);
              diffuseColor.rgb *= 1.0 - 0.22 * wash;
            }
            // The gutter at the eaves as it is seen from above: its dark trough and the lip beyond.
            diffuseColor.rgb *= 1.0 - 0.72 * aaLine(toEaves, 0.03, 0.12, wry);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(fract(rSeed * 0.51) < 0.5 ? 0.03 : 0.3), 0.8 * aaLine(toEaves, -1.0, 0.03, wry));
          }`;
