import * as THREE from 'three';
import { GROUND_GRID } from '../ground67/areas';
import { surfaceAt } from '../ground67/mask';
import { GROUND_UNIFORMS } from '../ground67/uniforms';
import { cellHash, maskAt } from './greenMask';
import { placeNoise, SPRIG_STEP } from './hedgebank';
import { leafIndex } from './leafCards';

/**
 * Gull Britannia (canopy): grass that stands up, about the eye and nowhere else: clumps of blades on the fields, the
 * verges, the churchyards and the castle's turf, longer along a hedge's foot, and bracken on a wood's floor. One
 * instanced mesh in the hedges' material (./townGreen.ts), so no program of its own; it is empty when the eye is up in
 * the air, which it is at the title. Each clump's place, height and lean are its own cell's (no order, no chance), its
 * colour is the ground's under it as the terrain's shader works it out from the same picture, and it lies down about
 * whatever the player must be able to see (`clear`: a thing dropped or thrown, a file's mark). Nothing of it is solid.
 */
export interface TuftRules {
  groundAt(e: number, n: number): number;
  /** The satellite picture (sRGB 0 … 255), and the woods' density by it (0 … 1). */
  pixel(e: number, n: number): [number, number, number] | undefined;
  wood(e: number, n: number): number;
  mask: Uint8Array;
  onRoad?(e: number, n: number): boolean;
  /** Rock, a building, a laid-out ground: nothing grows there. */
  bare(e: number, n: number): boolean;
}

/** By preset: how far off the clumps stand whole and where they are gone (m), a cell's side, and the cards of a clump. */
export const TUFTS = { high: { full: 4.5, gone: 9, cell: 0.3, cards: 4, most: 2600 }, low: { full: 2.6, gone: 5.5, cell: 0.46, cards: 2, most: 640 } } as const;
/** No clump within this of a thing the player must see (m). */
export const TUFT_CLEAR_M = 0.7;
/** The ground is planned in squares of so many metres, a few at a time. */
const TILE_M = 4;
/** e, h, n, yaw, height, stuff, r, g, b. */
const STRIDE = 9;

const lin = (c: number): number => (c <= 10.3 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const step = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** The terrain's material colour (0x8a8a8a, src/render/dart.ts), which every colour painted on it is multiplied by. */
const DIFFUSE = lin(0x8a);

/** The colour of the turf at a pixel of the picture: the terrain's own grade and its pasture (src/render/dart.ts, ./ground.ts), at their means. */
export function swardColour(px: readonly [number, number, number]): [number, number, number] {
  let [r, g, b] = px.map(lin) as [number, number, number];
  const brown = step(0, 0.05, r - g) * step(0.03, 0.12, r - b) * 0.5;
  [r, g, b] = [r + (g * 0.78 - r) * brown, g + ((r + g) * 0.56 - g) * brown, b + (b * 0.85 - b) * brown];
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  [r, g, b] = [r, g, b].map((x) => Math.max(0, (l + (x - l) * 1.4) * 0.9)) as [number, number, number];
  [r, g, b] = [r * 0.94, g * 1.08, b * 0.84];
  const dry = step(0.86, 1.02, r / Math.max(g, 0.01)) * 0.6;
  [r, g, b] = [r + (Math.min(r, g * 0.8) - r) * dry, g * (1 + 0.08 * dry), b * (1 - 0.2 * dry)];
  return [Math.max(r, 0.04) * DIFFUSE, Math.max(g, 0.06) * DIFFUSE, Math.max(b, 0.02) * DIFFUSE];
}

/** What stands on the ground at a place: nothing, or how tall it is, how thick (0 … 1), whether it is bracken, and its colour. */
export function growthAt(r: TuftRules, e: number, n: number): { tall: number; thick: number; bracken: boolean; colour: [number, number, number] } | undefined {
  const px = r.pixel(e, n);
  if (!px || r.bare(e, n) || r.onRoad?.(e, n)) return undefined;
  const h = r.groundAt(e, n);
  if (h < 5) return undefined;
  const slope = Math.hypot(r.groundAt(e + 1, n) - r.groundAt(e - 1, n), r.groundAt(e, n + 1) - r.groundAt(e, n - 1)) / 2;
  if (slope > 0.75) return undefined;
  // Mown lawns are short and striped, plots are dug; the streets' mask knows what is paved.
  if (maskAt(r.mask, e, n, 0) > 60) return undefined;
  const town = maskAt(r.mask, e, n, 2) > 100;
  const plot = maskAt(r.mask, e, n, 1);
  if (town && (plot > 60 || maskAt(r.mask, e, n, 3) < 200)) return undefined;
  const g = GROUND_GRID;
  if (e > g.e0 && n > g.n0 && e < g.e0 + g.nx * g.cell && n < g.n0 + g.ny * g.cell) {
    const laid = GROUND_UNIFORMS.uGround.value?.image as { data: Uint8Array } | undefined;
    if (!laid || surfaceAt(laid.data, g, e, n)) return undefined;
  }
  const wood = r.wood(e, n);
  if (wood > 0.45) {
    const drift = placeNoise(e, n, 6, 311);
    if (drift < 0.55) return undefined;
    return { tall: 0.5 + 0.4 * drift, thick: 0.34 * step(0.55, 0.75, drift), bracken: true, colour: [0.05, 0.085, 0.022] };
  }
  if (px[1] < px[0] * 0.98 || px[1] < px[2]) return undefined;
  const [lr, lg, lb] = [lin(px[0]), lin(px[1]), lin(px[2])];
  const light = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  if (light < 0.02 || light > 0.3) return undefined;
  const sward = placeNoise(e, n, 9, 321) * 0.6 + placeNoise(e, n, 2.3, 322) * 0.4;
  const colour = swardColour(px);
  // Along a hedge's foot the grass is long and in seed; before a gate it is trodden away.
  if (!town && plot > 200) return undefined;
  if (!town && plot > 40) return { tall: 0.3 + 0.2 * sward, thick: 0.75, bracken: false, colour: [colour[0] * 1.15, colour[1] * 1.1, colour[2]] };
  // Grazed short, with rank tufts the cattle leave; a churchyard's or a verge's is a little longer.
  const rank = step(0.55, 0.75, sward);
  return { tall: (town ? 0.11 : 0.085) + 0.17 * rank, thick: 0.62 + 0.25 * rank, bracken: false, colour };
}

export class Tufts {
  readonly mesh: THREE.InstancedMesh;
  /** For the tools and the tests. */
  drawn = 0;
  private readonly tiles = new Map<number, Float32Array>();
  private readonly at = new THREE.Vector3(NaN, NaN, NaN);
  private told = '';
  private whole = false;
  private readonly rule: (typeof TUFTS)['high' | 'low'];

  constructor(private readonly rules: TuftRules, material: THREE.Material, low: boolean, private readonly ready: () => boolean = () => !!GROUND_UNIFORMS.uGround.value) {
    this.rule = low ? TUFTS.low : TUFTS.high;
    const N = this.rule.most;
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    const card: number[] = [];
    const index: number[] = [];
    for (let k = 0; k < this.rule.cards; k++) {
      const a = k * 2.39996;
      const d = k ? 0.16 : 0;
      const size = [0.5, 0.42, 0.46, 0.36][k]!;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        // (The cards' corners are one place, spread in the shader; a unit clump is 1 tall, its cards' feet a little in the ground.)
        pos.push(Math.cos(a) * d, size * 0.9, Math.sin(a) * d);
        card.push(u, v, size, k * 7.3);
      }
      index.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    }
    const count = pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array<number>(count * 3).fill(1), 3));
    g.setAttribute('aCard', new THREE.Float32BufferAttribute(card, 4));
    g.setAttribute('aStuff', new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(index);
    const m = new THREE.InstancedMesh(g, material, N);
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    m.name = 'tufts';
    m.count = 0;
    m.visible = false;
    m.receiveShadow = true;
    m.castShadow = false;
    // The occlusion pass draws every card as the point it is: nothing to say (and a stock board, if it ever were one).
    m.userData.noAO = true;
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), this.rule.gone + 2);
    this.mesh = m;
  }

  private plan(i: number, j: number): Float32Array {
    const out: number[] = [];
    const C = this.rule.cell;
    const per = Math.round(TILE_M / C);
    for (let a = 0; a < per; a++) for (let b = 0; b < per; b++) {
      const ci = i * per + a;
      const cj = j * per + b;
      const h = (k: number) => cellHash(ci, cj, k);
      const e = (ci + 0.1 + 0.8 * h(331)) * (TILE_M / per);
      const n = (cj + 0.1 + 0.8 * h(332)) * (TILE_M / per);
      const w = growthAt(this.rules, e, n);
      if (!w || h(333) > w.thick) continue;
      const tone = 0.86 + 0.32 * h(335);
      out.push(e, this.rules.groundAt(e, n) - 0.012, n, h(334) * 6.2832, w.tall * (0.7 + 0.6 * h(336)), w.bracken ? (leafIndex('bracken') + 1) * SPRIG_STEP : 1, w.colour[0] * tone * (1 + 0.12 * (h(337) - 0.4)), w.colour[1] * tone, w.colour[2] * tone);
    }
    return Float32Array.from(out);
  }

  /** `eye` in the scenery's own frame; at most `most` squares planned now; `clear`: what must be seen on the ground (e, n). */
  update(eye: THREE.Vector3, most: number, clear: readonly (readonly [number, number])[]): void {
    const R = this.rule.gone;
    const e = eye.x;
    const n = -eye.z;
    const m = this.mesh;
    if (!this.ready() || eye.y - this.rules.groundAt(e, n) > R) {
      m.visible = false;
      this.at.set(NaN, NaN, NaN);
      return;
    }
    const near = clear.filter(([a, b]) => Math.hypot(a - e, b - n) < R + 2);
    const told = near.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(';');
    if (this.whole && told === this.told && this.at.distanceToSquared(eye) < 0.36) return;
    this.at.copy(eye);
    this.told = told;
    this.whole = true;
    let k = 0;
    const M = m.instanceMatrix.array as Float32Array;
    const K = m.instanceColor!.array as Float32Array;
    const S = (m.geometry.getAttribute('aStuff') as THREE.InstancedBufferAttribute).array as Float32Array;
    const reach = R + 0.8;
    for (let i = Math.floor((e - reach) / TILE_M); i <= Math.floor((e + reach) / TILE_M); i++) for (let j = Math.floor((n - reach) / TILE_M); j <= Math.floor((n + reach) / TILE_M); j++) {
      const key = (i + 5000) * 100003 + j + 5000;
      let t = this.tiles.get(key);
      if (!t) {
        if (most-- <= 0) {
          this.whole = false;
          continue;
        }
        if (this.tiles.size > 900) this.tiles.clear();
        this.tiles.set(key, (t = this.plan(i, j)));
      }
      for (let o = 0; o < t.length && k < this.rule.most; o += STRIDE) {
        if ((t[o]! - e) ** 2 + (t[o + 2]! - n) ** 2 > reach * reach) continue;
        if (near.some(([a, b]) => (t[o]! - a) ** 2 + (t[o + 2]! - b) ** 2 < TUFT_CLEAR_M ** 2)) continue;
        const s = t[o + 4]!;
        // Short turf is a mat, wider than it is tall.
        const w = Math.max(s, 0.3);
        const [c, d] = [Math.cos(t[o + 3]!) * w, Math.sin(t[o + 3]!) * w];
        M.set([c, 0, -d, 0, 0, s, 0, 0, d, 0, c, 0, t[o]!, t[o + 1]!, -t[o + 2]!, 1], k * 16);
        S[k] = t[o + 5]!;
        K.set(t.subarray(o + 6, o + 9), k * 3);
        k++;
      }
    }
    m.count = this.drawn = k;
    m.visible = k > 0;
    m.boundingSphere!.center.copy(eye);
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
    m.geometry.getAttribute('aStuff').needsUpdate = true;
  }
}
