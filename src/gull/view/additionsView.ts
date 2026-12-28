/**
 * Gull Britannia (agent enrich3): what goes up from the additions of 1967, by the mission's clock: the field kitchen's
 * wood smoke, the tar boiler's thick yellow-grey, the steam roller's exhaust, and the watchman's coke fire. The game's
 * own puffs (src/render/puff.ts) in one instanced mesh for all of them: one draw where any is near, none elsewhere.
 * Each puff is worked from the clock alone, so a frozen script, a test and the game see the same smoke. Under reduced
 * motion the plumes stand and the fire does not flicker.
 */
import * as THREE from 'three';
import { BRAZIER, KP, RO, TAR_BOILER, type AdditionId } from '../game/additions67';
import { PUFF_DETAIL, Puffs } from '../../render/puff';

interface Source {
  of: AdditionId;
  /** Where it leaves, in the addition's own frame. */
  at: readonly [number, number, number];
  /** Puffs in the air, how long one lasts (s), its size at first and at last (m), how fast it leaves (m/s). */
  n: number;
  life: number;
  r0: number;
  r1: number;
  up: number;
  from: number;
  to: number;
}

export const SOURCES: readonly Source[] = [
  { of: 'kitchen', at: [KP.chimney.x, KP.chimney.h, KP.chimney.z], n: 15, life: 4.6, r0: 0.13, r1: 0.7, up: 0.8, from: 0x9a958c, to: 0xcfcdc6 },
  { of: 'road-gang', at: [TAR_BOILER.x + 0.22, TAR_BOILER.chimney, TAR_BOILER.z - 0.5], n: 14, life: 4.2, r0: 0.13, r1: 0.75, up: 0.65, from: 0x6f6a55, to: 0xb0ab98 },
  { of: 'road-gang', at: [0, RO.chimney.h, RO.chimney.z], n: 10, life: 2.6, r0: 0.14, r1: 0.65, up: 1.3, from: 0x9fa1a2, to: 0xf1f3f4 },
];
/** The coke in the brazier: tongues of flame over it, brighter than anything the sun lights. */
export const FLAMES = 6;
const FLAME = new THREE.Color(5.5, 1.9, 0.35);
export const ADDITION_PUFFS = SOURCES.reduce((a, s) => a + s.n, 0) + FLAMES;
/** Drawn when its addition is this near the eye (m). */
export const PLUME_NEAR_M = 170;

const frac = (k: number, j: number) => {
  const x = Math.sin(k * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Puff `i` of a source at the clock `t`: how far through its life (0 to 1), where it is from the mouth (east, north and
 * up, m) in a wind of `we`, `wn`, and its size. `still`: a standing plume.
 */
export function puffAt(s: Source, i: number, t: number, still: boolean, we: number, wn: number): { u: number; e: number; n: number; h: number; r: number } {
  const every = s.life / s.n;
  const born = still ? 0 : Math.floor(t / every) - i;
  const age = still ? (i + 0.5) * every : t - born * every;
  const id = still ? i : born;
  const u = age / s.life;
  const [a, b, c] = [frac(id, 1), frac(id, 2), frac(id, 3)];
  const ws = Math.hypot(we, wn) || 1;
  // Out of the flue in the wind's lee it takes a moment to go at the wind's pace.
  const drift = (age - 0.7 * (1 - Math.exp(-age / 0.7))) * (0.6 + 0.2 * c);
  const side = (a - 0.5) * (0.1 + 1.1 * u);
  const thin = Math.min(1, 0.4 + age * 3); // (it goes by thinning now, not by shrinking: puff.ts)
  return {
    u,
    e: we * drift + (wn / ws) * side,
    n: wn * drift - (we / ws) * side,
    h: s.up * 1.6 * (1 - Math.exp(-age / 1.6)) + 0.16 * s.up * age + (b - 0.5) * 0.7 * u,
    r: (s.r0 + (s.r1 - s.r0) * Math.sqrt(u)) * (0.75 + 0.5 * c) * thin,
  };
}

export class AdditionsView {
  private readonly puffs = new Puffs(ADDITION_PUFFS, 'additions-smoke');
  readonly mesh = this.puffs.mesh;
  private readonly look = { axis: new THREE.Vector3(), own: 0 };
  private readonly o = new THREE.Vector3();
  private readonly v = new THREE.Vector3();
  private readonly c = new THREE.Color();
  private readonly c2 = new THREE.Color();

  /** `point`: a place in an addition's own frame, in the scene (Additions67.point). */
  constructor(private readonly point: (id: AdditionId, x: number, y: number, z: number, out: THREE.Vector3) => THREE.Vector3) {}

  /** `wind`: what it blows at (m/s towards e and n). */
  sync(now: number, still: boolean, wind: { e: number; n: number }, camera: THREE.Vector3): void {
    this.puffs.begin();
    // Low down among walls and people the wind is a third of what the file says of it.
    const [we, wn] = [wind.e * 0.33, wind.n * 0.33];
    for (const s of SOURCES) {
      this.point(s.of, ...s.at, this.o);
      if (this.o.distanceTo(camera) > PLUME_NEAR_M) continue;
      const n = Math.round(s.n * PUFF_DETAIL.share);
      const plan = n === s.n ? s : { ...s, n };
      for (let i = 0; i < n; i++) {
        const p = puffAt(plan, i, now, still, we, wn);
        this.v.set(this.o.x + p.e, this.o.y + p.h, this.o.z - p.n);
        // Drawn out towards the next one, so that the plume is one thing: as the wind and its own heat part them.
        const age = p.u * s.life;
        const half = (0.62 * s.life) / n;
        const pace = 0.7 * (1 - Math.exp(-age / 0.7)) * half;
        this.look.axis.set(we * pace, s.up * (Math.exp(-age / 1.6) + 0.16) * half, -wn * pace);
        this.look.own = 0;
        this.puffs.put(this.v.x, this.v.y, this.v.z, p.r, 0.85 * Math.min(1, age * 6) * (1 - p.u) ** 1.2, frac(i + (still ? 0 : Math.floor((now * n) / s.life) - i), 4) + age * 0.02, this.c.set(s.from).lerp(this.c2.set(s.to), Math.min(1, p.u * 1.6)), this.look);
      }
    }
    this.point('road-gang', BRAZIER.x, BRAZIER.h, BRAZIER.z, this.o);
    if (this.o.distanceTo(camera) < PLUME_NEAR_M / 2) {
      for (let i = 0; i < FLAMES; i++) {
        const beat = still ? 0.6 : 0.55 + 0.45 * Math.abs(Math.sin(now * (3.1 + i * 0.7) + i * 1.9));
        // Round the kettle, which stands in the middle of it.
        const u = (i / FLAMES) * Math.PI * 2 + 0.5;
        this.v.set(this.o.x + Math.cos(u) * 0.17, this.o.y + 0.03 + 0.07 * beat, this.o.z + Math.sin(u) * 0.17);
        this.look.axis.set(0, 0.03 + 0.09 * beat, 0);
        this.look.own = 1;
        this.puffs.put(this.v.x, this.v.y, this.v.z, 0.085 + 0.03 * frac(i, 6), 0.8, i * 0.17 + (still ? 0 : now * 0.4), this.c.copy(FLAME).multiplyScalar(0.55 + 0.45 * beat), this.look);
      }
    }
    this.puffs.end(camera);
  }
}
