import * as THREE from 'three';
import { leadFlatGlsl } from '../fabric/leadFlat';

/**
 * Gull Britannia: (fronts) what the landmarks' kits are made of. The town's houses have their walls, glass and slates
 * from the facade's shader; a landmark's own geometry (its window glass, its Bath stone, its brick, its plaster and its
 * lead) was flat colour beside them, which is why the notable buildings read as models among the houses. A colour a
 * builder already draws in now names the stuff it is (`DRESSED`), and the kit's shader (landmarks.ts kitFaces) draws that
 * stuff by place: no triangle, no texture, no uniform a frame but the night.
 *
 * Window glass is the one that says most. A kit writes into a pane's vertices not a colour but where on the pane they
 * are (across, up) and the window's own number (`paneColour`), so the shader can hang nets, curtains and a blind behind
 * it, shade it under its head, mirror the sky where the preset has one to mirror, and light it with the town at dusk.
 * Everything fades to its mean by the pixel's footprint, so nothing swims or sparkles from the air.
 */

/** The surfaces, on from KIT_FACE's 0 to 5 (src/render/landmarks.ts). */
export const DRESS = {
  /** Sash glass: a room behind it. */
  glass: 6,
  /** Lights leaded in small squares: a room behind them. */
  leaded: 7,
  /** A church's or a store's glass: leaded in lozenges, nobody at home. */
  church: 8,
  /** Dressed stone with no joints of its own: sills, strings, architraves. */
  stone: 9,
  /** Dressed stone in courses. */
  ashlar: 10,
  /** Stucco, plaster and roughcast, painted. */
  render: 11,
  /** Building brick in Flemish bond, painted or not: the builder's colour kept. */
  brick: 12,
  /** Sheet lead: rolls on a flat, dull and streaked. */
  lead: 13,
  /** Corrugated sheet. */
  sheet: 14,
  /** Glazed tile. */
  tile: 15,
  /** Boards laid along the wall, painted or tarred. */
  boards: 16,
  /** A show front's narrow panels between studs, each hung with toothed slates, grey and purple by turns. */
  panels: 17,
  /** A lantern's glass: lit when the town is. */
  lamp: 18,
  /** A working room's glass all round (a signal cabin): clear, no curtains, and a lamp on at night. */
  cabin: 19,
  /** Gull Britannia: (finish12) the back of a lit shop: by day the builder's colour, by night a lamp behind the goods. */
  shop: 20,
  /** Gull Britannia: an inn's frosted glass: pale by day, and after dark the bar's light through it, warm and never white. */
  frosted: 21,
  /** Gull Britannia: (vitrine) a shop's display out of the windows' sheet (fabric/goods.ts): its vertices say where on it they are, and whether a lamp is lit over it. */
  goods: 22,
  /** Gull Britannia: (leads) a parapet's coping in lengths: its vertices say how far along it and up or across it they are. */
  coping: 23,
  /** Gull Britannia: (leads) a flat of sheet lead a gull stands on (fabric/leadFlat.ts): its vertices say where on it they are, and its size. */
  leadFlat: 24,
} as const;

/** The colours the landmarks' builders draw in, and what each is. Read only by a kit that is `dressed`. */
export const DRESSED: ReadonlyMap<number, number> = new Map<number, number>([
  [0x1d2731, DRESS.glass],
  [0xe9dfb4, DRESS.lamp],
  [0xc9cdc2, DRESS.frosted], // (walls12) an inn's frosted panes (innFronts.ts)
  [0x26313c, DRESS.cabin],
  [0x1f262c, DRESS.leaded],
  [0x26313b, DRESS.glass],
  [0x2c3840, DRESS.leaded],
  [0x1e252b, DRESS.church],
  [0xd9cfb4, DRESS.stone],
  [0xd9ccab, DRESS.stone],
  [0xcfc2a0, DRESS.stone],
  [0xc9bb97, DRESS.stone],
  [0xa9a394, DRESS.stone],
  [0xd9d2c0, DRESS.render],
  [0xe6dcc4, DRESS.render],
  [0x8e4a3c, DRESS.brick],
  [0x9a4d3c, DRESS.brick],
  [0x6b6f73, DRESS.lead],
  [0x6a6670, DRESS.panels],
  [0xb9b1a0, DRESS.stone],
  [0x82604f, DRESS.stone],
  [0x9c968a, DRESS.stone],
  [0xa39a87, DRESS.stone],
  [0xb0a891, DRESS.stone],
  [0xb5ad98, DRESS.stone],
  [0xb7ad96, DRESS.stone],
  [0xc8bea6, DRESS.stone],
  [0xc9bea2, DRESS.stone],
  [0xcfc6b0, DRESS.stone],
  [0xd2c49f, DRESS.stone],
  [0xd8d0bc, DRESS.stone],
  [0xcfc8b6, DRESS.stone],
  [0xa9a294, DRESS.stone],
  [0x7d776b, DRESS.stone],
  [0xe6e0d0, DRESS.ashlar],
  [0xbdb6a4, DRESS.ashlar],
  [0xc9c3b3, DRESS.ashlar],
  [0xe9e6dc, DRESS.render],
  [0xe4d9b8, DRESS.render],
  [0xece0bd, DRESS.render],
  [0xe9a9b4, DRESS.render],
  [0xe9cf6a, DRESS.render],
  [0xf1efe9, DRESS.render],
  [0xe8dfc6, DRESS.render],
  [0xddd0b2, DRESS.render],
  [0xdccb8e, DRESS.render],
  [0xd9aeb0, DRESS.render],
  [0xe6e1d4, DRESS.render],
  [0xe1dccf, DRESS.render],
  [0xe9dfc5, DRESS.render],
  [0x7d4b3d, DRESS.brick],
  [0x8d4a38, DRESS.brick],
  [0x7b4c3b, DRESS.brick],
  [0x8e4a38, DRESS.brick],
  [0x8a4c38, DRESS.brick],
  [0xa4604e, DRESS.brick],
  [0x6f7a78, DRESS.lead],
  [0x6d716c, DRESS.lead],
  [0x5b625c, DRESS.lead],
  [0x7f827d, DRESS.sheet],
  [0xd4c7a4, DRESS.boards],
  [0xd9ccaa, DRESS.boards],
  [0x2f5a48, DRESS.tile],
  [0x8fae96, DRESS.tile],
  [0x9c6a55, DRESS.ashlar], // red sandstone
  // Rubble and slate are the kit's own (KIT_FACE 1 and 5).
  [0x56524d, 1],
  [0x575756, 1],
  [0x595855, 1],
  [0x5c5a58, 1],
  [0x605f5a, 1],
  [0x64615d, 1],
  [0x696864, 1],
  [0x6c6964, 1],
  [0x535251, 1],
  [0x8a8378, 1],
  [0x847f75, 1],
  [0x9a9488, 1],
  [0x5f5d59, 1],
  [0x6a665f, 1],
  [0x76716a, 1],
  [0x7d7870, 1],
  [0x8a857b, 1],
  [0x6f6b63, 1],
  [0x777168, 1],
  [0x837d72, 1],
  [0x77726a, 1],
  [0x5f5a53, 1],
  [0x857c6f, 1],
  [0x5a554c, 1],
  [0x8d867b, 1],
  [0x9a9284, 1],
  [0x857f74, 1],
  [0x7d766b, 1],
  [0x7a756b, 1],
  [0x67625a, 1],
  [0x67635d, 5],
  [0x4f4c47, 5],
]);

/** Whether a surface is a window's (its vertices carry a place on the pane, not a colour). */
export const isPane = (face: number): boolean => face >= DRESS.glass && face <= DRESS.church;

/** 0 by day … 1 at night: the town's own (DartScene.setDaylight). */
export const KIT_NIGHT = { value: 0 };

/** The panels between studs on a stretch of show front (the shader's rule, for the studs the near level stands on them). */
export const PANEL_M = 0.54;
export const panelCount = (w: number): number => Math.max(1, Math.round(w / PANEL_M));

/** What a stretch of panels carries in place of a colour: metres along and up it, and its width. */
export function panelColour(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: THREE.BufferAttribute | null): (i: number) => [number, number, number] {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  for (let i = 0; i < p.count; i++) {
    x0 = Math.min(x0, p.getX(i));
    x1 = Math.max(x1, p.getX(i));
    y0 = Math.min(y0, p.getY(i));
  }
  const at = Array.from({ length: p.count }, (_, i) => [p.getX(i) - x0, p.getY(i) - y0, x1 - x0] as [number, number, number]);
  return (i) => at[index ? index.getX(i) : i]!;
}

/** Gull Britannia: (leads) what a coping's box carries in place of a colour: metres along its longest side, and up and across it. */
export function copingColour(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: THREE.BufferAttribute | null): (i: number) => [number, number, number] {
  const box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute);
  const s = box.getSize(new THREE.Vector3());
  const alongZ = s.z > s.x;
  const at = Array.from({ length: p.count }, (_, i) => [alongZ ? p.getZ(i) - box.min.z : p.getX(i) - box.min.x, p.getY(i) - box.min.y, alongZ ? p.getX(i) - box.min.x : p.getZ(i) - box.min.z] as [number, number, number]);
  return (i) => at[index ? index.getX(i) : i]!;
}

/** Gull Britannia: (leads) what a lead flat's vertices carry: its place along the longer side and across it (m), and the flat's size as one number. */
export function leadFlatColour(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: THREE.BufferAttribute | null): (i: number) => [number, number, number] {
  const box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute);
  const s = box.getSize(new THREE.Vector3());
  const alongZ = s.z > s.x;
  const [long, wide] = alongZ ? [s.z, s.x] : [s.x, s.z];
  const size = packFlat(long, wide);
  const at = Array.from({ length: p.count }, (_, i) => [alongZ ? p.getZ(i) - box.min.z : p.getX(i) - box.min.x, alongZ ? p.getX(i) - box.min.x : p.getZ(i) - box.min.z, size] as [number, number, number]);
  return (i) => at[index ? index.getX(i) : i]!;
}
/** The size in 5 cm steps, wide + 512 long: whole numbers a float holds exactly (the shader takes them apart). */
export const packFlat = (long: number, wide: number): number => Math.round(wide * 20) + 512 * Math.round(long * 20);

/** What a pane's vertices carry in place of a colour: across, up, and the window's own number. */
export function paneColour(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, at: THREE.Matrix4, index: THREE.BufferAttribute | null = null): (i: number) => [number, number, number] {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (let i = 0; i < p.count; i++) {
    x0 = Math.min(x0, p.getX(i));
    x1 = Math.max(x1, p.getX(i));
    y0 = Math.min(y0, p.getY(i));
    y1 = Math.max(y1, p.getY(i));
    z0 = Math.min(z0, p.getZ(i));
    z1 = Math.max(z1, p.getZ(i));
  }
  // A box whose length lies along z (a side wall's pane in a building's own frame) reads across that way.
  const alongZ = z1 - z0 > x1 - x0;
  const across = (i: number) => (alongZ ? (p.getZ(i) - z0) / (z1 - z0) : (p.getX(i) - x0) / (x1 - x0 || 1));
  const c = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, 0).applyMatrix4(at);
  const s = Math.sin(Math.round(c.x * 4) * 12.9898 + Math.round(c.y * 4) * 37.719 + Math.round(c.z * 4) * 78.233) * 43758.5453;
  const seed = s - Math.floor(s);
  const st = Array.from({ length: p.count }, (_, i) => [across(i), (p.getY(i) - y0) / (y1 - y0 || 1)] as const);
  // (The kit draws unindexed: its i-th vertex is the i-th of the index, where there is one.)
  return (i) => {
    const v = st[index ? index.getX(i) : i]!;
    return [v[0], v[1], seed];
  };
}

/** GLSL: before the kit's own functions' use (after kHash and kNoise). */
export const DRESS_PARS = /* glsl */ `
        uniform float uKitNight;
        uniform sampler2D uGoods;
        float kitGloss = 0.0;
        vec3 kitLit = vec3(0.0);
        vec3 kitPane = vec3(0.0);
        float kitPaned = 0.0;
        float kitRough = 1.0;
        float kitH = 0.0; // Gull Britannia: (leads) relief (m), and how much of it is felt
        vec2 kitTilt = vec2(0.0);
        float kitHK = 0.0;
        ${leadFlatGlsl('kHash', 'kNoise')}
        // Gull Britannia: (patina) the tile by the face's own metres (patina.ts): at 5 m, in runs down it, and broad.
        vec4 kA;
        vec4 kB;
        vec4 kC;
        // Weather on a wall by place: broad patches, and streaks that run down it.
        float kWeather(vec2 p, vec2 fw) {
          return (0.84 + 0.3 * mix(kC.r, kA.r, 0.35)) * (1.0 - 0.26 * smoothstep(0.55, 0.95, 0.7 * kB.r + 0.3 * kC.g));
        }
        // Courses of blocks l long and h high, every other one shifted: x the block's own number, y its joint (0 to 1).
        vec2 kBond(vec2 p, vec2 fw, float l, float h, float shift, float j) {
          float r = p.y / h;
          float row = floor(r);
          float b = p.x / l + shift * mod(row, 2.0);
          float kX = 1.0 - smoothstep(0.2, 0.5, fw.x / l);
          float kY = 1.0 - smoothstep(0.25, 0.6, fw.y / h);
          float id = mix(0.5, kHash(vec2(floor(b), row)), kX * kY);
          float dx = min(fract(b), 1.0 - fract(b)) * l;
          float dy = min(fract(r), 1.0 - fract(r)) * h;
          float jx = 1.0 - smoothstep(j, j + fw.x, dx);
          float jy = 1.0 - smoothstep(j, j + fw.y, dy);
          return vec2(id, max(mix(2.0 * j / l, jx, kX), mix(2.0 * j / h, jy, kY)));
        }`;

/** The hotel wing's cream (src/render/sandquay67/index.ts), as a kit writes it (landmarks.ts Kit.rgb). */
const COPING_RGB = (() => {
  const c = new THREE.Color().setHex(0xe9dfc0, THREE.SRGBColorSpace);
  return [c.r, c.g, c.b].map((x) => (x * 0.72).toFixed(4)).join(', ');
})();

/** Gull Britannia: (oddments, item 14) a coping piece that says it lies this far along (m) is a battlement's end, in bare cement: nothing else is so long. */
export const COPING_ENDS_X = 900;

/** GLSL: the surfaces, in kitFaces' block: kn the normal, kp the place on the face (m), kfw its footprint, kNear. */
export const DRESS_GLSL = /* glsl */ `
          if (vFaceK > 5.5) {
            vec3 kc = diffuseColor.rgb;
            bool kWall = abs(kn.y) < 0.7;
            if (vFaceK < 8.5) {
              // A window: (across, up, its number) in the colour's place.
              vec2 q = clamp(vColor.xy, 0.0, 1.0);
              float w1 = fract(vColor.z * 7.13 + 0.17);
              float w2 = fract(vColor.z * 131.7);
              float w3 = fract(vColor.z * 17.9 + 0.4);
              bool home = vFaceK < 7.5;
              vec3 room = vec3(0.03, 0.03, 0.031) * (0.6 + 0.9 * w3);
              vec3 lamp = vec3(1.0, 0.72, 0.4);
              if (vFaceK < 6.5) {
                float folds = 0.88 + 0.12 * sin(kp.x * 62.0 + 9.0 * w2) * (1.0 - smoothstep(0.02, 0.05, kfw.x));
                float net = w1 < 0.45 ? 0.5 : w1 < 0.62 ? 1.0 : 0.0;
                room = mix(room, vec3(0.34, 0.34, 0.32) * folds, 0.62 * step(0.01, net) * (1.0 - smoothstep(net - 0.02, net + 0.02, q.y)));
                float drawn = 0.1 + 0.14 * w3;
                float cloth = (1.0 - smoothstep(drawn - 0.02, drawn + 0.02, min(q.x, 1.0 - q.x))) * step(0.3, w2);
                vec3 stuff = w3 < 0.3 ? vec3(0.16, 0.07, 0.05) : w3 < 0.55 ? vec3(0.07, 0.1, 0.06) : w3 < 0.8 ? vec3(0.24, 0.22, 0.18) : vec3(0.07, 0.085, 0.12);
                room = mix(room, stuff * folds, cloth);
                if (w1 > 0.8) room = mix(room, vec3(0.36, 0.31, 0.2), smoothstep(0.97 - 0.6 * w2, 1.0 - 0.6 * w2, q.y));
                lamp *= 1.0 - 0.45 * cloth;
              }
              // The head's and one side's shade on the glass, for the reveal it stands in.
              room *= 1.0 - 0.45 * smoothstep(0.86, 0.97, q.y);
              vec3 pane = room;
              float came = 0.0;
              if (vFaceK > 6.5) {
                // Lead: small squares in a house, lozenges in a church.
                vec2 lp = home ? kp / vec2(0.14, 0.18) : vec2(kp.x / 0.16 + kp.y / 0.22, kp.x / 0.16 - kp.y / 0.22);
                vec2 lf = home ? kfw / vec2(0.14, 0.18) : vec2(kfw.x / 0.16 + kfw.y / 0.22);
                vec2 le = min(fract(lp), 1.0 - fract(lp));
                float lk = 1.0 - smoothstep(0.2, 0.5, max(lf.x, lf.y));
                vec2 lw = 1.0 - smoothstep(vec2(0.05), vec2(0.05) + lf, le);
                came = mix(0.18, max(lw.x, lw.y), lk);
                float quarry = mix(0.5, kHash(floor(lp)), lk);
                pane *= 0.7 + 0.7 * quarry;
                if (!home) pane = mix(pane, pane * vec3(0.8, 1.05, 0.95) + vec3(0.012, 0.016, 0.014), 0.7);
                pane = mix(pane, vec3(0.075, 0.08, 0.085), came);
              }
              diffuseColor.rgb = pane;
              kitGloss = 1.0 - came;
              // Gull Britannia: (patina) what it mirrors, as the houses' panes do (patina.ts paneLight): a church's lozenges each their
              // own way off true, which is what makes old glass twinkle.
              if (kn.y < 0.7) {
                vec2 qn = vFaceK > 6.5 ? floor(home ? kp / vec2(0.14, 0.18) : vec2(kp.x / 0.16 + kp.y / 0.22, kp.x / 0.16 - kp.y / 0.22)) : floor(q * 2.0);
                // (oddments, item 20) The window's number comes here through the rasteriser, a hair different from pixel to pixel, and the hash made
                // a new number of every hair: a pane seen along its wall was salt and pepper. To the nearest 1/256 it is one number again.
                float kh1 = kHash(qn + floor(vColor.z * 256.0 + 0.5) * 0.121);
                float kFine = 1.0 - smoothstep(0.02, 0.08, max(kfw.x, kfw.y));
                vec3 kT = vec3(kn.z, 0.0, -kn.x);
                vec3 kN = kn + (kT * (kh1 - 0.5) + vec3(0.0, fract(kh1 * 91.3) - 0.5, 0.0)) * (vFaceK > 6.5 ? 0.2 * kFine : 0.065);
                kN = normalize(kN + (kT * (kA.r - 0.5) + vec3(0.0, kA.g - 0.5, 0.0)) * (0.05 * kFine));
                vec3 kLook = inverseTransformDirection(normalize(vViewPosition), viewMatrix);
                float kShare = paneFresnel(max(dot(kLook, kN), 0.0)) * (1.0 - came);
                vec3 kLevel = normalize(vec3(kn.x, 0.0, kn.z) + 1e-5);
                kitPane = kShare * paneLight(kLook, kLevel, kN, clamp(vKitP.y - 4.0, 1.5, 12.0), kp.x, patOpen(vKitP, kLevel), kFine);
                diffuseColor.rgb *= 1.0 - kShare;
                kitPaned = 1.0 - came;
              }
              // Gull Britannia: (finish12) a lit window is a room, as the houses' (fabric/facade.ts): the lamp hangs somewhere in
              // it, one room in four has it far back, and one in three has its curtains drawn before it.
              if (home && uKitNight > 0.0 && w2 > 0.58) {
                float kind = fract(w2 * 53.9);
                kitLit = lamp * vec3(0.86, 0.67, 0.4) * (kind < 0.6 ? 0.3 : 1.0) * (0.42 + 0.58 * smoothstep(0.95, 0.1, distance(q, vec2(0.3 + 0.4 * w3, 0.74))));
                if (kind < 0.34 && vFaceK < 6.5) kitLit = (w3 < 0.4 ? vec3(0.17, 0.058, 0.03) : w3 < 0.7 ? vec3(0.2, 0.12, 0.04) : vec3(0.105, 0.09, 0.04)) * (0.75 + 0.35 * q.y) * (1.0 - 0.6 * (1.0 - smoothstep(0.0, 0.05, abs(q.x - 0.5))));
                kitLit *= 1.0 - 0.8 * came;
              }
            } else if (vFaceK < 9.5) {
              // Dressed stone: a grain, the rain's streaks, a little lichen.
              kc *= kWall ? kWeather(kp, kfw) : 0.94 + 0.1 * kNoise(vKitP.xz * 1.7);
              kc *= 1.0 + 0.16 * (kNoise(kp * 9.0) - 0.5) * (1.0 - smoothstep(0.04, 0.12, kfw.x));
              diffuseColor.rgb = kc;
            } else if (vFaceK < 10.5) {
              if (kWall) {
                vec2 b = kBond(kp, kfw, 0.74, 0.31, 0.5, 0.004);
                kc *= (0.88 + 0.22 * b.x) * kWeather(kp, kfw);
                kc = mix(kc, kc * vec3(0.62, 0.6, 0.57), b.y);
              }
              diffuseColor.rgb = kc;
            } else if (vFaceK < 11.5) {
              if (kWall) {
                kc *= 1.02 * kWeather(kp, kfw);
                kc = mix(kc, kc * vec3(0.8, 0.8, 0.74), 0.5 * smoothstep(0.64, 0.86, kNoise(kp * vec2(1.1, 0.55) + 31.0)));
                kc *= 1.0 + 0.1 * (kNoise(kp * 14.0) - 0.5) * (1.0 - smoothstep(0.03, 0.09, kfw.x));
              }
              diffuseColor.rgb = kc;
            } else if (vFaceK < 12.5) {
              if (kWall) {
                // Flemish bond: a stretcher and a header to 0.3375 m, courses of 0.075 m.
                float row = floor(kp.y / 0.075);
                float bx = kp.x / 0.3375 + 0.5 * mod(row, 2.0);
                float hd = step(0.6667, fract(bx));
                float kX = 1.0 - smoothstep(0.25, 0.6, kfw.x / 0.1125);
                float kY = 1.0 - smoothstep(0.35, 0.8, kfw.y / 0.075);
                float t = mix(0.5, kHash(vec2(floor(bx) * 2.0 + hd, row)), kX * kY);
                float dx = min(min(fract(bx), abs(fract(bx) - 0.6667)), 1.0 - fract(bx)) * 0.3375;
                float dy = min(fract(kp.y / 0.075), 1.0 - fract(kp.y / 0.075)) * 0.075;
                float joint = max(mix(0.045, 1.0 - smoothstep(0.004, 0.006 + kfw.x, dx), kX), mix(0.13, 1.0 - smoothstep(0.004, 0.006 + kfw.y, dy), kY));
                kc *= (0.8 + 0.4 * t) * kWeather(kp, kfw);
                kc = mix(kc, mix(kc, vec3(0.34, 0.31, 0.26), 0.6), joint * 0.75);
              }
              diffuseColor.rgb = kc;
            } else if (vFaceK < 13.5) {
              // Lead: rolls every 0.6 m on a flat or a slope, drips and bloom.
              float lx = vKitP.x * 0.94 + vKitP.z * 0.34;
              float lfw = max(fwidth(lx), 1e-4);
              float roll = abs(fract(lx / 0.6) - 0.5) * 0.6;
              if (!kWall) kc *= 1.0 + (0.3 * (1.0 - smoothstep(0.0, 0.03 + lfw, 0.3 - roll)) - 0.06) * (1.0 - smoothstep(0.1, 0.3, lfw));
              kc *= 0.84 + 0.32 * kNoise(vKitP.xz * 0.9 + vKitP.y);
              diffuseColor.rgb = kc;
            } else if (vFaceK < 14.5) {
              // Corrugated sheet: ribs 0.076 m apart that fade to their mean, laps, and rust at them.
              float rk = 1.0 - smoothstep(0.02, 0.05, kfw.x);
              kc *= 1.0 + 0.26 * sin(kp.x * 82.7) * rk;
              float lapY = fract(kp.y / 2.1);
              float lapX = fract(kp.x / 0.66);
              kc *= 0.93 + 0.12 * kHash(vec2(floor(kp.x / 0.66), floor(kp.y / 2.1)));
              kc *= 1.0 - 0.3 * (1.0 - smoothstep(0.01, 0.02 + kfw.y / 2.1, lapY));
              float rust = smoothstep(0.58, 0.8, kNoise(kp * vec2(1.6, 0.5) + 41.0)) * (0.35 + 0.65 * smoothstep(0.55, 1.0, lapY));
              kc = mix(kc, vec3(0.2, 0.085, 0.035), 0.5 * rust + 0.12 * (1.0 - smoothstep(0.0, 0.04, lapX)) * rk);
              diffuseColor.rgb = kc;
            } else if (vFaceK < 15.5) {
              if (kWall) {
                vec2 b = kBond(kp, kfw, 0.152, 0.152, 0.0, 0.0015);
                kc *= 0.86 + 0.26 * b.x;
                kc = mix(kc, kc * 0.45, b.y);
              }
              diffuseColor.rgb = kc;
              kitGloss = 0.7;
            } else if (vFaceK > 23.5) {
              // Gull Britannia: (leads) the flat's own metres: the bays run along it, the fall across.
              float ks = floor(vColor.z + 0.5);
              vec2 ksz = vec2(floor(ks / 512.0), mod(ks, 512.0)) / 20.0;
              diffuseColor.rgb = leadFlat(vColor.xy, ksz, max(fwidth(vColor.xy), vec2(1e-4)), 7.0, kA, kB, kC, kitH, kitTilt);
              kitHK = 1.0 - smoothstep(0.006, 0.028, kmpp);
              kitRough = mix(0.74, 0.44, uWet * smoothstep(0.3, 0.6, kA.g));
              diffuseColor.rgb *= 1.0 - 0.35 * uWet;
            } else if (vFaceK > 22.5) {
              // Gull Britannia: (leads) coping in lengths of 0.9 m, painted once and weathered since: a joint in mortar, the stain that
              // comes through it and runs down the face, soot along the drip, crusts on top; the paint has gone to the cement in places.
              float cx = (vColor.x + 0.003) / 0.9; // (an end face lies at 0 to a hair: the hash below made noise of the hair)
              float cfw = max(fwidth(vColor.x), 1e-4);
              float cn = 1.0 - smoothstep(0.02, 0.07, cfw);
              float cl = kHash(vec2(floor(cx), 11.0));
              float cj = abs(cx - floor(cx + 0.5)) * 0.9;
              vec3 cc = vec3(${COPING_RGB}) * (0.86 + 0.2 * mix(0.5, cl, 1.0 - smoothstep(0.2, 0.5, cfw)));
              if (vColor.x > ${(COPING_ENDS_X / 2).toFixed(1)}) cc = vec3(0.285, 0.272, 0.238) * (0.78 + 0.4 * cl); // (oddments) a battlement's ends: bare cement, each of its own batch
              float gone = smoothstep(0.5, 0.78, 0.4 * kA.g + 0.3 * kA.b + 0.3 * kNoise(vec2(vColor.x * 6.1, vColor.y * 9.0 + vColor.z * 7.0)) + 0.1 * kn.y);
              cc = mix(cc, vec3(0.3, 0.285, 0.25), 0.5 * gone);
              float foot = kWall ? vColor.y : 0.4;
              // (oddments, item 14) A stain at every joint in step read as a pattern: now one joint in three weeps, and a length has its own
              // run or none, at its own place, of its own width, and comes as far down as it came.
              float weep = (1.0 - smoothstep(0.0, 0.02 + 0.09 * kNoise(vec2(vColor.y * 7.0, floor(cx + 0.5))), cj)) * smoothstep(0.58, 0.95, kHash(vec2(floor(cx + 0.5), 5.0)));
              float cs = kHash(vec2(floor(cx), 23.0));
              float cr = abs(fract(cx) - 0.12 - 0.76 * kHash(vec2(floor(cx), 17.0)) - 0.03 * kNoise(vec2(vColor.y * 9.0, floor(cx)))) * 0.9;
              float runs = (1.0 - smoothstep(0.2, 1.0, cr / (0.015 + 0.1 * fract(cs * 7.3)))) * smoothstep(0.45, 0.8, cs) * smoothstep(0.0, 0.25, foot - 0.3 * fract(cs * 13.7)) * (kWall ? 1.0 : 0.25);
              cc *= 1.0 - 0.5 * max(weep * (kWall ? 1.0 : 0.4), 0.7 * runs) * cn;
              cc *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.07, foot));
              cc = mix(cc, cc * vec3(0.62, 0.66, 0.44), 0.7 * smoothstep(0.5, 0.75, kA.r + (kWall ? 0.0 : 0.08)) * smoothstep(0.3, 0.6, kC.g));
              cc = mix(cc, vec3(0.08, 0.075, 0.065), 0.85 * flLine(cj, -1.0, 0.006, cfw));
              cc = stoneAge(cc, kA, kB, kC, vKitP, kn, kmpp);
              vec2 cg = flDropped(vec2(vColor.x, vColor.z), vec2(max(kmpp, 1e-4)), 5.0, 0.3) * step(0.7, kn.y);
              cc = mix(cc, vec3(0.5, 0.5, 0.47), 0.8 * cg.x);
              diffuseColor.rgb = mix(cc, vec3(0.085, 0.08, 0.055), 0.7 * cg.y);
              kitH = 0.006 * kNoise(vColor.xy * 14.0 + vColor.zz * 9.0) - 0.005 * (1.0 - smoothstep(0.004, 0.012, cj));
              kitHK = 1.0 - smoothstep(0.01, 0.04, kmpp);
              kitRough = 0.85 - 0.25 * uWet;
            } else if (vFaceK > 21.5) {
              // Gull Britannia: (vitrine) a display in a real window: under its head's shade by day, under its own lamp by night.
              vec3 kg = textureGrad(uGoods, vColor.xy, kGx, kGy).rgb;
              diffuseColor.rgb = kg;
              kitLit = kg * vec3(1.0, 0.7, 0.4) * step(0.5, vColor.z);
            } else if (vFaceK > 20.5) {
              // Gull Britannia: frosted glass spreads the bar's lamps: an even amber, a little brighter where one hangs
              // behind it. As a lantern's glass (below) a whole window of it burnt out to white.
              kitLit = vec3(0.3, 0.165, 0.06) * (0.7 + 0.3 * kNoise(kp * vec2(1.7, 0.9)));
            } else if (vFaceK > 19.5) {
              kitLit = vec3(0.34, 0.195, 0.075) * (0.7 + 0.3 * kNoise(kp * 1.3));
            } else if (vFaceK > 18.5) {
              diffuseColor.rgb = kc * (0.55 + 0.6 * kNoise(kp * vec2(0.9, 0.5)));
              kitGloss = 1.0;
              kitLit = vec3(1.0, 0.76, 0.45) * 0.55;
            } else if (vFaceK > 17.5) {
              kitLit = vec3(1.0, 0.72, 0.36) * 1.5;
            } else if (vFaceK > 16.5) {
              float pn = max(1.0, floor(vColor.z / ${PANEL_M.toFixed(3)} + 0.5));
              float pw = vColor.z / pn;
              float px = vColor.x / pw;
              float pf = max(fwidth(vColor.x), 1e-4);
              float pg = max(fwidth(vColor.y), 1e-4);
              float edge = min(fract(px), 1.0 - fract(px)) * pw;
              float kS = 1.0 - smoothstep(0.2, 0.5, pf / pw);
              float stud = mix(0.11 / pw, 1.0 - smoothstep(0.055 - 0.5 * pf, 0.055 + 0.5 * pf, edge), kS);
              float kT = 1.0 - smoothstep(0.03, 0.07, pf);
              float kC = 1.0 - smoothstep(0.06, 0.16, pg);
              float tooth = abs(fract(vColor.x / 0.11) - 0.5) * 0.4 * kT;
              float row = vColor.y / 0.19 - tooth + 0.2;
              float odd = mix(0.5, step(0.5, fract(floor(row) * 0.5 + 0.25 * step(0.5, fract(floor(px) * 0.5)))), kC);
              vec3 slate = mix(vec3(0.135, 0.14, 0.15), vec3(0.16, 0.115, 0.145), odd);
              slate *= 0.86 + 0.28 * mix(0.5, kHash(vec2(floor(row), floor(px))), kC * kS);
              slate *= 1.0 - 0.5 * mix(0.14, 1.0 - smoothstep(0.0, 0.1 + pg / 0.19, fract(row)), kC);
              slate *= kWeather(kp, kfw);
              diffuseColor.rgb = mix(slate, vec3(0.03, 0.024, 0.019), stud);
            } else {
              if (kWall) {
                float r = kp.y / 0.17;
                float k = 1.0 - smoothstep(0.3, 0.7, kfw.y / 0.17);
                kc *= 0.9 + 0.2 * mix(0.5, kHash(vec2(floor(r), floor(kp.x / 3.1 + 0.37 * floor(r)))), k);
                kc *= 1.0 - 0.45 * mix(0.12, 1.0 - smoothstep(0.0, 0.1 + kfw.y / 0.17, fract(r)), k);
                kc *= kWeather(kp, kfw);
              }
              diffuseColor.rgb = kc;
            }
          } else`;
