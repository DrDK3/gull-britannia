/**
 * (interiors, O-131) The Higher Ferry's deck in File 5, as a gull stands on it: its plates and planks, the wear on them,
 * the shadow things stand in, her lamps' light, and what is lying about. The bridge herself is
 * src/render/afloat/floatingBridge1967.ts's, and what is solid of her is src/gull/game/m5ferry.ts's; all of this is
 * drawing only, laid a few millimetres over her deck or stood against her rails, boxes and tower, clear of where
 * anybody of the file stands (m5watch.ts) and of every line of sight across the car deck.
 *
 *  - **Light.** It is twenty to seven and thick. Her lamps burn at the four corners and two on the tower; the one lamp
 *    hung for the occasion is on the port paddle box, over the chalk circle, so the place where the exchange is to be
 *    made is the warmest on the deck. It is worked out once (roomlight.ts) into one small picture with the shadow of
 *    everything on the deck, and laid over the day.
 *  - **Things.** The Adjutant's table and her two circles; Osipov's thirty-seven days; a chair for the Marshal, who is in
 *    his car; Kapitänleutnant Krull's luggage, and his dog's; what a ferry carries at that hour whoever is in charge.
 *
 * Frame: the prop's own (m5props.ts F): [c, up, −x].
 */
import * as THREE from 'three';
import { CIRCLE, HALF_BEAM as B, HALF_LEN as L, PADDLE_PORT, PARTS, RAMP_HALF, TOWER } from '../game/m5ferry';
import { shared } from '../../render/dispose';
import { Atlas, hash, letter, paintedBox, quad, sagging, whiteTexel } from './art4';
import { Mesher } from './props';
import { RoomLight, type Box, type Lamp, type V } from './roomlight';
import { boards, chequerPlate, rgb } from './roomPaint';

const F = (x: number, c: number, up: number): V => [c, up, -x];
const quarter = Math.PI / 2;
/** The plates and the planks lie this far over the deck (m): over what is painted on it, under the chalk. */
const PLATE = 0.024;
const PLANK = 0.068;
const WALK = B - 1.26;
const PAINT = 0xeeece4;
const DARK = 0x2c4c35;
const IRON = 0x2f3234;
const BRASS = 0xb08d45;

/** The lamp over the circle, on its bracket. */
export const CIRCLE_LAMP = { x: CIRCLE.x, c: PADDLE_PORT.c1 + 0.3, h: 2.2 } as const;

let ATLAS: Atlas | undefined;
function atlas(): Atlas {
  if (ATLAS) return ATLAS;
  const a = new Atlas(1024, 1024);
  a.region('plate', 0, 0, 384, 384, chequerPlate(2.4, 2.4, 0.45));
  // The same plate with chalk on it: the circle's middle, the circle before it, and the Adjutant's instructions.
  a.region('chalked', 388, 0, 512, 512, (c, w, h) => {
    const k = w / 3.6;
    chequerPlate(3.6, 3.6, 0.45)(c, w, h);
    const at = (x: number, q: number): [number, number] => [w / 2 + q * k, h / 2 - x * k];
    const chalk = (s: string, wide: number) => {
      c.strokeStyle = s;
      c.lineWidth = wide;
    };
    // The first one: too small for two, and rubbed out with a boot.
    chalk('rgba(236,234,226,0.42)', 5);
    c.beginPath();
    c.arc(...at(-0.28, 0.12), 0.78 * k, 0.4, 5.6);
    c.stroke();
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(226,224,216,${(0.05 + 0.08 * hash(i)).toFixed(3)})`;
      c.beginPath();
      const t = hash(i + 40) * 6.28;
      const [x, y] = at(-0.28 + Math.sin(t) * 0.78, 0.12 + Math.cos(t) * 0.78);
      c.ellipse(x, y, 8 + 18 * hash(i + 3), 5 + 8 * hash(i + 6), t, 0, 7);
      c.fill();
    }
    // The nail it was struck from, and where each party is to put its feet.
    chalk('rgba(244,243,238,0.85)', 3);
    c.beginPath();
    c.moveTo(...at(-0.08, 0));
    c.lineTo(...at(0.08, 0));
    c.moveTo(...at(0, -0.08));
    c.lineTo(...at(0, 0.08));
    c.stroke();
    for (const [x, turn] of [[-0.62, 0], [0.62, Math.PI]] as const)
      for (const s of [-1, 1]) {
        const [px, py] = at(x, s * 0.14);
        c.save();
        c.translate(px, py);
        c.rotate(turn + s * 0.12);
        c.beginPath();
        c.ellipse(0, -8, 8, 14, 0, 0, 7);
        c.stroke();
        c.beginPath();
        c.ellipse(0, 14, 6, 7, 0, 0, 7);
        c.stroke();
        c.restore();
      }
    // (Read from aft, where she stands.)
    const word = (t: string, x: number, tall: number, col: string) => {
      const [px, py] = at(x, 0);
      c.save();
      c.translate(px - 0.95 * k, py - (tall * k) / 2);
      letter(c, 1.9 * k, tall * k, t, null, col, `italic ${Math.round(tall * k * 0.8)}px Georgia, serif`);
      c.restore();
    };
    word('ОБМЕН ЗДЕСЬ', -1.42, 0.24, 'rgba(244,243,238,0.9)');
    word('exchange here', -1.64, 0.18, 'rgba(244,243,238,0.8)');
  });
  a.region('planks', 0, 388, 384, 200, boards(rgb(0x94795a), 4, 61, 0.5));
  a.region('crate', 0, 592, 256, 128, boards(rgb(0xa58a62), 4, 67));
  const card = (name: string, x: number, y: number, w0: number, h0: number, aspect: number, bg: string, rows: readonly (readonly [string, number, string, string])[], from = 0.1) =>
    a.region(name, x, y, w0, h0, (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      for (let k = 0; k < 12; k++) {
        c.fillStyle = `rgba(110,84,44,${(0.04 + 0.06 * hash(k + x)).toFixed(3)})`;
        c.fillRect(w * hash(k * 3.3 + y), h * hash(k * 5.1 + x), w * 0.3 * hash(k * 7 + x), h * 0.2 * hash(k + 2));
      }
      let top = from * h;
      for (const [t, tall, col, font] of rows) {
        c.save();
        c.translate(0, top);
        letter(c, w, tall * h, t, null, col, font, { aspect: aspect / tall });
        c.restore();
        top += tall * h;
      }
    });
  const SANS = 'Arial, sans-serif';
  card('feed', 388, 516, 256, 170, 0.6 / 0.4, '#ece4cc', [
    ['ЧАЕК НЕ КОРМИТЬ', 0.28, '#9b2820', `bold 34px ${SANS}`],
    ['DO NOT FEED', 0.24, '#26231e', `bold 30px ${SANS}`],
    ['THE GULLS', 0.24, '#26231e', `bold 30px ${SANS}`],
  ]);
  card('reserved', 648, 516, 200, 108, 0.36 / 0.2, '#f3ecd9', [
    ['МАРШАЛ', 0.44, '#9b2820', 'bold 40px Georgia, serif'],
    ['RESERVED', 0.32, '#26231e', 'bold 28px Georgia, serif'],
  ]);
  card('krull', 852, 516, 160, 100, 0.2 / 0.125, '#efe6cc', [
    ['KRULL', 0.42, '#26231e', 'bold 36px Georgia, serif'],
    ['1 / 4', 0.32, '#9b2820', 'bold 26px Georgia, serif'],
  ]);
  card('belts', 388, 690, 420, 70, 1.5 / 0.25, '#eeece4', [
    ['СПАСАТЕЛЬНЫЕ ПОЯСА', 0.46, '#9b2820', `bold 30px ${SANS}`],
    ['LIFEBELTS', 0.38, '#2c4c35', `bold 26px ${SANS}`],
  ], 0.07);
  // The protocol, stamped before the event.
  a.region('protocol', 852, 620, 100, 140, (c, w, h) => {
    c.fillStyle = '#f5eedc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#3b362d';
    c.fillRect(w * 0.25, 8, w * 0.5, 4);
    for (let k = 0; k < 11; k++) c.fillRect(9, 20 + k * 8, (w - 18) * (k % 4 === 3 ? 0.55 : 0.85 + 0.15 * hash(k)), 2);
    c.strokeStyle = '#9b2820';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(w * 0.72, h * 0.84, 13, 0, 7);
    c.stroke();
  });
  // Osipov's days, chalked on the plate where he was put: thirty-seven, in fives.
  a.region('days', 388, 764, 330, 150, (c, w, h) => {
    chequerPlate(1.54, 0.7, 0.45)(c, w, h);
    c.strokeStyle = 'rgba(240,238,230,0.9)';
    c.lineWidth = 3;
    for (let k = 0; k < 37; k++) {
      const five = Math.floor(k / 5);
      const x = 22 + (five % 4) * 76 + (k % 5) * 12;
      const y = 18 + Math.floor(five / 4) * 66;
      c.beginPath();
      if (k % 5 === 4) {
        c.moveTo(x - 52, y + 44);
        c.lineTo(x + 2, y + 6);
      } else {
        c.moveTo(x + 3 * hash(k), y);
        c.lineTo(x - 3 * hash(k + 9), y + 48);
      }
      c.stroke();
    }
  });
  whiteTexel(a.bleed());
  return (ATLAS = a);
}

// ------------------------------------------------------------------ the light and the shadow

/** The deck's picture: so many texels a metre. */
const PER = 7;
const LONG = Math.round(2 * L * PER);
const WIDE = Math.round(2 * B * PER);

function lampsOf(): Lamp[] {
  const out: Lamp[] = [{ at: F(CIRCLE_LAMP.x, CIRCLE_LAMP.c, CIRCLE_LAMP.h), colour: [1.5, 0.98, 0.5], r: 1.7, reach: 7, dir: [0.12, -0.99, 0], from: 0.2, whole: 0.6 }];
  for (const e of [-1, 1]) for (const s of [-1, 1]) out.push({ at: F(e * (L - 0.6), s * (RAMP_HALF + 0.45), 6.4), colour: [0.5, 0.46, 0.36], r: 2.6, reach: 12 });
  for (const x of [TOWER.x0 - 0.15, TOWER.x1 + 0.15]) out.push({ at: F(x, TOWER.c1 + 0.15, 5.2), colour: [0.6, 0.5, 0.34], r: 2.4, reach: 11 });
  return out;
}

/**
 * One picture for the whole deck, x along it and c across: red, green and blue her lamps' light, and in the fourth how
 * open the deck is to the sky there, with the dirt and the wheels' wear too broad for the plates' own picture.
 */
function sheetOf(stands: readonly Box[]): THREE.DataTexture {
  const boxes: Box[] = PARTS.filter((p) => !p.see && p.h1 > 0.1).map((p) => ({ x0: p.c0, x1: p.c1, y0: 0, y1: p.h1, z0: -p.x1, z1: -p.x0 }));
  const box = (x: number, c: number, hx: number, hc: number, h: number) => boxes.push({ x0: c - hc, x1: c + hc, y0: 0, y1: h, z0: -x - hx, z1: -x + hx });
  for (const e of [-1, 1])
    for (const s of [-1, 1]) {
      box(e * (L - 0.6), s * (RAMP_HALF + 0.45), 0.17, 0.17, 6);
      box(e * (L - 1.6), s * (B - 0.7), 0.16, 0.16, 0.42);
      box(e * (L - 2.7), s * (B - 0.7), 0.2, 0.1, 0.35);
    }
  box(3.6, B - 0.42, 0.3, 0.15, 0.6);
  boxes.push(...stands);
  const no = () => false;
  const lamps = new RoomLight({ lamps: lampsOf(), boxes, walls: no, ambient: () => [0, 0, 0] });
  const open = new RoomLight({ lamps: [], boxes, walls: no, ambient: () => [1, 1, 1], near: 0.85 });
  const data = new Uint8Array(LONG * WIDE * 4);
  const l: [number, number, number] = [0, 0, 0];
  const o: [number, number, number] = [0, 0, 0];
  for (let j = 0; j < WIDE; j++)
    for (let i = 0; i < LONG; i++) {
      const x = -L + (i + 0.5) / PER;
      const c = -B + (j + 0.5) / PER;
      const walk = Math.abs(c) > WALK;
      const p = F(x, c, walk ? PLANK : PLATE);
      lamps.at(p[0], p[1], p[2], 0, 1, 0, l, true);
      open.at(p[0], p[1], p[2], 0, 1, 0, o);
      let t = o[0];
      if (walk) t *= 0.9 + 0.14 * hash(Math.floor(i / 9) + j * 3);
      else {
        // The wheels' three tracks polished, oil down the middle of each, dirt against the kerbs, damp at the ramps.
        for (const q of [-2.0, 0.4, 2.8]) {
          for (const d of [-0.72, 0.72]) t *= 1 + 0.13 * Math.exp(-(((c - q - d) / 0.17) ** 2));
          t *= 1 - 0.2 * Math.exp(-(((c - q) / 0.22) ** 2)) * (0.35 + 0.65 * hash(Math.floor(x / 1.7) * 3.1 + q));
        }
        t *= 1 - 0.32 * Math.exp(-(WALK - Math.abs(c)) / 0.16);
        t *= 1 - 0.24 * Math.exp(-(L - Math.abs(x)) / 1.4);
        t *= 0.93 + 0.12 * hash(Math.floor((x + L) / 4.2) * 7 + Math.floor((c + B) / 2.35));
      }
      const at = (j * LONG + i) * 4;
      for (let k = 0; k < 3; k++) data[at + k] = Math.round(255 * Math.min(1, l[k]!));
      data[at + 3] = Math.round(255 * Math.min(1, t * 0.8));
    }
  const tex = new THREE.DataTexture(data, LONG, WIDE, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return shared(tex);
}

/** The deck's paint: the day's own light on it, less where it is shut in, and her lamps' over that. What stands on it takes the day whole. */
function deckMaterial(map: THREE.Texture | null, sheet: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.74, metalness: 0.05, emissive: new THREE.Color(0xffffff) });
  m.onBeforeCompile = (shader) => {
    shader.uniforms['uDeck'] = { value: sheet };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDeckAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n\tvDeckAt = vec3( ( ${L.toFixed(1)} - position.z ) / ${(2 * L).toFixed(1)}, ( position.x + ${B.toFixed(1)} ) / ${(2 * B).toFixed(1)}, position.y );`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDeck;\nvarying vec3 vDeckAt;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
	vec4 deckTex = texture2D( uDeck, vDeckAt.xy );
	float deckOn = 1.0 - smoothstep( 0.07, 0.09, vDeckAt.z );
	totalEmissiveRadiance *= diffuseColor.rgb * deckTex.rgb * ( 0.35 + 0.65 * deckOn );
	diffuseColor.rgb *= mix( 1.0, deckTex.a * 1.25, deckOn );`,
      );
  };
  m.customProgramCacheKey = () => 'ferry-deck-1';
  return shared(m);
}

// ------------------------------------------------------------------ what lies about

/** Each thing's footing: x, c, half along, half across, how high. */
const FOOT = {
  table: [-2.25, PADDLE_PORT.c1 + 0.32, 0.36, 0.24, 0.62],
  chair: [6.4, 5.35, 0.3, 0.3, 1.05],
  cases: [13.6, 5.42, 0.55, 0.24, 0.8],
  locker: [-8.2, 5.62, 0.8, 0.22, 0.46],
  churns: [10.6, -5.55, 0.62, 0.2, 0.66],
  fish: [15.2, -5.45, 0.42, 0.3, 0.42],
  bicycle: [-15.0, 5.68, 0.8, 0.05, 0.4],
  stool: [-13.9, -5.4, 0.16, 0.16, 0.42],
} as const;
/** Where they stand, for the shadows and the tests: (x, c) and how far each reaches. */
export const DECK_THINGS: readonly { id: string; x: number; c: number; hx: number; hc: number; h: number }[] = Object.entries(FOOT).map(([id, [x, c, hx, hc, h]]) => ({ id, x, c, hx, hc, h }));

function things(m: Mesher, a: Atlas): void {
  const box = (hex: number, x: number, c: number, y: number, lx: number, ly: number, lc: number, pic?: string, turn = 0) => {
    if (pic) paintedBox(m, a, pic, hex, lc, ly, lx, F(x, c, y), turn);
    else m.box(hex, lc, ly, lx, ...F(x, c, y), 0, turn);
  };
  const up = PLANK;
  const cyl = (hex: number, x: number, c: number, y: number, r0: number, r1: number, h: number, seg = 12) => m.add(new THREE.CylinderGeometry(r1, r0, h, seg).translate(...F(x, c, y + h / 2)), hex);
  const mug = (x: number, c: number, y: number) => {
    m.add(new THREE.CylinderGeometry(0.036, 0.032, 0.09, 9, 1, true).translate(...F(x, c, y + 0.045)), 0xe9e4d6);
    m.add(new THREE.CircleGeometry(0.034, 9).rotateX(-quarter).translate(...F(x, c, y + 0.075)), 0x5a2e14);
  };
  const plate = (pic: string, x: number, c: number, y: number, w: number, h: number, yaw: number, tilt = 0) =>
    m.add(a.mapInto(new THREE.PlaneGeometry(w, h), pic), 0xffffff, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')).setPosition(...F(x, c, y)), { uv: 'own' });

  // 1. The lamp over the circle: a hurricane lamp on an iron bracket, hung there last night.
  {
    const K = CIRCLE_LAMP;
    m.rod(IRON, 0.014, F(K.x, PADDLE_PORT.c1, K.h + 0.3), F(K.x, K.c, K.h + 0.3), 5);
    m.rod(IRON, 0.01, F(K.x, PADDLE_PORT.c1, K.h + 0.05), F(K.x, K.c - 0.08, K.h + 0.29), 4);
    cyl(0x8a2a20, K.x, K.c, K.h - 0.13, 0.075, 0.07, 0.07, 10);
    cyl(0x8a2a20, K.x, K.c, K.h + 0.1, 0.07, 0.03, 0.08, 10);
    for (const s of [-1, 1]) m.rod(0x8a2a20, 0.007, F(K.x + s * 0.075, K.c, K.h - 0.1), F(K.x + s * 0.06, K.c, K.h + 0.14), 4);
    m.add(new THREE.TorusGeometry(0.06, 0.005, 3, 8, Math.PI).rotateY(quarter).translate(...F(K.x, K.c, K.h + 0.2)), IRON);
  }
  // 2. The Adjutant's table: the protocol, weighted against the wind, her stamps, the chalk, the string.
  {
    const [x, c] = FOOT.table;
    const t = 0.6;
    box(0xffffff, x, c, t, 0.7, 0.025, 0.46, 'crate');
    for (const s of [-1, 1]) for (const q of [-1, 1]) m.rod(0x6b4f33, 0.014, F(x + s * 0.3, c + q * 0.19, PLATE), F(x - s * 0.22, c + q * 0.19, t - 0.012), 4);
    for (const [k, dx] of [[0, -0.16], [1, 0.08]] as const) m.add(a.mapInto(new THREE.PlaneGeometry(0.2, 0.28).rotateX(-quarter), 'protocol'), 0xffffff, new THREE.Matrix4().makeRotationY(0.06 - k * 0.14).setPosition(...F(x + dx, c + 0.02, t + 0.016 + k * 0.002)), { uv: 'own' });
    m.add(new THREE.SphereGeometry(0.035, 7, 5).scale(1.2, 0.7, 1).translate(...F(x + 0.1, c - 0.08, t + 0.03)), 0x8d8a80);
    cyl(0x3a2a1e, x - 0.29, c + 0.12, t + 0.012, 0.018, 0.013, 0.08, 7);
    box(0x55386a, x - 0.29, c - 0.05, t + 0.022, 0.1, 0.02, 0.07);
    box(0xc8b48a, x + 0.28, c + 0.1, t + 0.03, 0.09, 0.035, 0.06);
    for (let k = 0; k < 3; k++) box(0xf4f3ee, x + 0.255 + k * 0.024, c + 0.1, t + 0.052, 0.012, 0.012, 0.05);
    m.add(new THREE.TorusGeometry(0.035, 0.008, 4, 10).rotateX(quarter).translate(...F(x + 0.27, c - 0.1, t + 0.02)), 0xd8ccb0);
  }
  // 3. A chair for the Marshal, with a cord across it. He is in his car.
  {
    const [x, c] = FOOT.chair;
    const y = up;
    const legs = 0x5a3820;
    for (const s of [-1, 1]) for (const q of [-1, 1]) m.rod(legs, 0.02, F(x + s * 0.24, c + q * 0.23, y), F(x + s * 0.22, c + q * 0.22, y + 0.42), 5);
    for (const s of [-1, 1]) m.rod(legs, 0.02, F(x + s * 0.22, c + 0.22, y + 0.42), F(x + s * 0.21, c + 0.29, y + 0.98), 5);
    box(0x8a2c26, x, c, y + 0.46, 0.48, 0.08, 0.48);
    m.add(new THREE.BoxGeometry(0.055, 0.44, 0.4).rotateZ(-0.12).translate(...F(x, c + 0.255, y + 0.74)), 0x8a2c26, undefined, { flat: true });
    box(BRASS, x, c - 0.243, y + 0.46, 0.48, 0.012, 0.004);
    sagging(m, 0xb01f1f, 0.012, F(x - 0.22, c - 0.2, y + 0.64), F(x + 0.22, c - 0.2, y + 0.64), 0.1, 6, 5);
    for (const s of [-1, 1]) {
      m.rod(legs, 0.018, F(x + s * 0.22, c - 0.21, y + 0.42), F(x + s * 0.22, c - 0.2, y + 0.65), 5);
      m.rod(legs, 0.018, F(x + s * 0.22, c - 0.2, y + 0.65), F(x + s * 0.21, c + 0.25, y + 0.67), 5);
    }
    plate('reserved', x, c + 0.2, y + 0.76, 0.36, 0.2, -quarter, -0.12);
  }
  // 4. Kapitänleutnant Krull's luggage: three of his, matched, and the dog's.
  {
    const [x, c] = FOOT.cases;
    const y = up;
    const hide = 0x7a4528;
    const one = (cx: number, h: number, lx: number, lc: number, y0: number) => {
      box(hide, cx, c, y0 + h / 2, lx, h, lc);
      for (const s of [-1, 1]) {
        box(0x3a2114, cx + s * lx * 0.3, c, y0 + h / 2, 0.035, h + 0.008, lc + 0.008);
        for (const q of [-1, 1]) for (const v of [-1, 1]) box(BRASS, cx + (s * (lx - 0.03)) / 2, c + (q * (lc - 0.03)) / 2, y0 + h / 2 + (v * (h - 0.03)) / 2, 0.036, 0.036, 0.036);
      }
      m.add(new THREE.TorusGeometry(0.05, 0.01, 4, 7, Math.PI).rotateY(quarter).translate(...F(cx, c, y0 + h)), 0x3a2114);
    };
    one(x - 0.22, 0.46, 0.62, 0.22, y);
    one(x + 0.32, 0.38, 0.4, 0.2, y);
    one(x - 0.22, 0.2, 0.46, 0.2, y + 0.47);
    // Hers: a hatbox, a bowl on it, and a cushion on top of everything.
    cyl(0x8a5a36, x + 0.68, c, y, 0.13, 0.13, 0.2, 14);
    cyl(0x3a2114, x + 0.68, c, y + 0.15, 0.134, 0.134, 0.025, 14);
    m.add(new THREE.CylinderGeometry(0.085, 0.065, 0.05, 12, 1, true).translate(...F(x + 0.68, c, y + 0.225)), 0xb9bcbc);
    m.add(new THREE.SphereGeometry(0.17, 10, 6).scale(0.62, 0.32, 1.1).translate(...F(x - 0.22, c, y + 0.74)), 0x2f4a6a);
    plate('krull', x - 0.22, c - 0.115, y + 0.24, 0.2, 0.125, -quarter);
  }
  // 5. The lifebelts' locker, a seat for whoever is early: a newspaper, a flask, somebody's gloves.
  {
    const [x, c, hx, hc] = FOOT.locker;
    box(PAINT, x, c, up + 0.21, 2 * hx, 0.42, 2 * hc);
    box(DARK, x, c, up + 0.435, 2 * hx + 0.05, 0.03, 2 * hc + 0.05);
    plate('belts', x, c - hc - 0.004, up + 0.23, 1.5, 0.25, -quarter);
    box(0xd8d2bf, x - 0.4, c - 0.02, up + 0.457, 0.3, 0.014, 0.22, undefined, 0.2);
    for (let k = 0; k < 5; k++) box(0x55524a, x - 0.4 + (k - 2) * 0.007, c - 0.02 + (k - 2) * 0.035, up + 0.4655, 0.24, 0.002, 0.008, undefined, 0.2);
    cyl(0x2f5a4a, x + 0.36, c + 0.02, up + 0.45, 0.045, 0.045, 0.22, 10);
    cyl(0xc9c5b8, x + 0.36, c + 0.02, up + 0.67, 0.045, 0.034, 0.06, 10);
    for (const d of [0, 0.09]) box(0x4a3a2a, x + 0.58 + d, c - 0.04, up + 0.459, 0.07, 0.018, 0.15, undefined, d * 5);
  }
  // 6. What she carries at that hour: three churns, two boxes of fish, a bicycle and its loaf.
  {
    const [x, c] = FOOT.churns;
    for (const [k, d] of [[0, -0.44], [1, 0], [2, 0.42]] as const) {
      const q = c + (k % 2) * 0.05;
      cyl(0xa9adab, x + d, q, up, 0.17, 0.165, 0.42, 12);
      m.add(new THREE.CylinderGeometry(0.095, 0.165, 0.1, 12, 1, true).translate(...F(x + d, q, up + 0.47)), 0xb8bcba);
      cyl(0x9a9e9c, x + d, q, up + 0.52, 0.095, 0.11, 0.09, 12);
      m.add(new THREE.TorusGeometry(0.172, 0.008, 3, 12).rotateX(quarter).translate(...F(x + d, q, up + 0.12)), 0x8a8e8c);
    }
    const [fx, fc] = FOOT.fish;
    for (const [k, turn] of [[0, 0], [1, 0.05]] as const) {
      const y0 = up + k * 0.19;
      const g = new Mesher();
      paintedBox(g, a, 'crate', 0xffffff, 0.5, 0.02, 0.8, [0, 0.01, 0]);
      for (const s of [-1, 1]) {
        paintedBox(g, a, 'crate', 0xffffff, 0.02, 0.18, 0.8, [s * 0.245, 0.09, 0]);
        paintedBox(g, a, 'crate', 0xffffff, 0.5, 0.18, 0.02, [0, 0.09, s * 0.395]);
      }
      m.add(g.build(), null, new THREE.Matrix4().makeRotationY(turn).setPosition(...F(fx, fc, y0)), { uv: 'own' });
    }
    box(0xdfeaec, fx, fc, up + 0.31, 0.72, 0.02, 0.43);
    for (let k = 0; k < 7; k++) m.add(new THREE.SphereGeometry(0.05, 6, 4).scale(3.1, 0.42, 0.9).rotateY(0.15 - 0.09 * k).translate(...F(fx - 0.27 + k * 0.09, fc + 0.02, up + 0.33)), k % 2 ? 0x7c96a4 : 0x9fb2ba);
    // (Leaning on the starboard rail.)
    const [bx, bc] = FOOT.bicycle;
    const y = up + 0.33;
    const lean = (h: number) => bc + 0.13 * (h - 0.33);
    for (const s of [-1, 1]) {
      m.add(new THREE.TorusGeometry(0.31, 0.017, 4, 18).rotateY(quarter).rotateZ(-0.12).translate(...F(bx + s * 0.52, lean(0.33), y)), 0x222222);
      for (let k = 0; k < 4; k++) {
        const w = k * 0.785;
        const [cw, sw] = [Math.cos(w) * 0.3, Math.sin(w) * 0.3];
        m.rod(0x9a9c9c, 0.003, F(bx + s * 0.52 + cw, lean(0.33 + sw), y + sw), F(bx + s * 0.52 - cw, lean(0.33 - sw), y - sw), 3);
      }
    }
    const P = (dx: number, h: number) => F(bx + dx, lean(h), up + h);
    for (const [p, q] of [[[-0.52, 0.33], [-0.1, 0.28]], [[-0.1, 0.28], [-0.2, 0.86]], [[-0.52, 0.33], [-0.18, 0.78]], [[-0.18, 0.78], [0.36, 0.84]], [[-0.1, 0.28], [0.38, 0.74]], [[0.52, 0.33], [0.34, 0.98]]] as const) m.rod(0x1f3f2c, 0.013, P(p[0], p[1]), P(q[0], q[1]), 5);
    const bar = P(0.34, 0.98);
    m.rod(0xb4b6b6, 0.01, [bar[0] - 0.24, bar[1], bar[2]], [bar[0] + 0.12, bar[1], bar[2]], 5);
    box(0x3a2114, bx - 0.21, lean(0.9), up + 0.9, 0.24, 0.045, 0.13);
    box(0xb0894e, bx + 0.52, lean(0.86) - 0.06, up + 0.86, 0.24, 0.18, 0.28);
    m.add(new THREE.SphereGeometry(0.08, 8, 5).scale(1.5, 0.7, 0.8).translate(...F(bx + 0.52, lean(0.96) - 0.06, up + 0.97)), 0xc48a45);
  }
  // 7. Osipov's stool and the tea he comes back to; his days are chalked where he stands (deck).
  {
    const [x, c] = FOOT.stool;
    cyl(0x8f7556, x, c, up + 0.38, 0.16, 0.16, 0.035, 10);
    for (let k = 0; k < 3; k++) m.rod(0x6b4f33, 0.014, F(x + 0.08 * Math.cos(k * 2.1), c + 0.08 * Math.sin(k * 2.1), up + 0.38), F(x + 0.14 * Math.cos(k * 2.1), c + 0.14 * Math.sin(k * 2.1), up), 4);
    mug(x + 0.03, c + 0.02, up + 0.415);
  }
  // 8. The notice on the tower's after side, over the paddle box, and two chocks nobody has moved since the last lorry.
  plate('feed', TOWER.x0 - 0.02, (TOWER.c0 + TOWER.c1) / 2, 3.12, 0.93, 0.62, 0);
  for (const x of [-6.3, -6.75]) {
    const s = new THREE.Shape([[-0.14, 0], [0.14, 0], [-0.14, 0.13]].map(([p, q]) => new THREE.Vector2(p, q)));
    m.add(new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false }).rotateY(quarter).translate(...F(x, WALK - 0.4, PLATE)), 0xd8b23c, undefined, { flat: true });
  }
}

/** The plates over the car deck, the planks over the walkways, and what is chalked on the first. */
function deck(m: Mesher, a: Atlas): void {
  const flat = (pic: string, x0: number, x1: number, c0: number, c1: number, y: number, uv: readonly [number, number, number, number] = [0, 0, 1, 1]) => quad(m, 0xffffff, F(x0, c0, y), F(x0, c1, y), F(x1, c1, y), F(x1, c0, y), [0, 1, 0], a, pic, uv);
  const S = 2.4;
  for (let x = -L + 0.02; x < L - 0.03; x += S)
    for (let c = -WALK + 0.08; c < WALK - 0.09; c += S) {
      const [x1, c1] = [Math.min(L - 0.02, x + S), Math.min(WALK - 0.08, c + S)];
      flat('plate', x, x1, c, c1, PLATE, [0, 0, (c1 - c) / S, (x1 - x) / S]);
    }
  for (const s of [-1, 1])
    for (let x = -L + 0.32; x < L - 0.33; x += S) {
      const x1 = Math.min(L - 0.32, x + S);
      const [c0, c1] = s > 0 ? [WALK, B - 0.12] : [-B + 0.12, -WALK];
      // (The boards run fore and aft: the picture's length is along her.)
      // (Every other length is turned end for end, so that no knot is met twice running.)
      const u = (k: number) => (Math.round((x + L) / S) % 2 ? 1 - k : k);
      const far = u((x1 - x) / S);
      const [p, q, r, t] = [a.uv('planks', u(0), 0), a.uv('planks', far, 0), a.uv('planks', far, 1), a.uv('planks', u(0), 1)];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([F(x, c0, PLANK), F(x, c1, PLANK), F(x1, c1, PLANK), F(x, c0, PLANK), F(x1, c1, PLANK), F(x1, c0, PLANK)].flat(), 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([p, t, r, p, r, q].flat(), 2));
      m.add(g, 0xffffff, undefined, { uv: 'own' });
    }
  // (Not on the walkway: the chalk stops at the kerb.)
  const c1 = CIRCLE.c + 1.8;
  const c0 = Math.max(CIRCLE.c - 1.8, -WALK + 0.08);
  flat('chalked', CIRCLE.x - 1.8, CIRCLE.x + 1.8, c0, c1, PLATE + 0.006, [(c0 - CIRCLE.c + 1.8) / 3.6, 0, 1, 1]);
  // The circle itself (in the other files the bridge has none, and in this one it was a mesh of its own: m5props.ts).
  m.add(new THREE.RingGeometry(CIRCLE.r - 0.07, CIRCLE.r, 40).rotateX(-quarter).translate(...F(CIRCLE.x, CIRCLE.c, 0.065)), 0xf4f3ee);
  flat('days', -11.35, -10.65, 1.55, 3.09, PLATE + 0.006);
}

let DECK: { geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial; far: number } | undefined;

/** The deck as File 5 has it: one mesh, never measured (nearDetail.ts), and the flame of the lamp over the circle. */
export function ferryDeck(): { mesh: THREE.Mesh; flame: V } {
  if (!DECK) {
    const a = atlas();
    const m = new Mesher();
    deck(m, a);
    const far = m.vertices;
    things(m, a);
    const sheet = sheetOf(DECK_THINGS.map((t) => ({ x0: t.c - t.hc, x1: t.c + t.hc, y0: t.id === 'table' ? t.h - 0.06 : 0, y1: t.h, z0: -t.x - t.hx, z1: -t.x + t.hx })));
    DECK = { geometry: shared(m.build()), material: deckMaterial(a.texture(), sheet), far };
  }
  const mesh = new THREE.Mesh(DECK.geometry, DECK.material);
  mesh.name = 'deck-paint';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData = { solidCount: 0, farCount: DECK.far };
  return { mesh, flame: F(CIRCLE_LAMP.x, CIRCLE_LAMP.c, CIRCLE_LAMP.h + 0.02) };
}
