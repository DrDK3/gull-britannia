/**
 * Gull Britannia (agent enrich, O-98): the additions of June 1967 as the scene draws them (docs/1967/additions.md): one
 * mesh each, near and far, of one material. `afloat` rides with the tide (the scene's floating group), `ashore` stands
 * on the ground as drawn. Neither is in the collision grids: what is solid is the plan's (src/gull/game/additions67.ts).
 */
import * as THREE from 'three';
import { ADDITION_PLACES, additionFoot, placeAt, type AdditionId, type Place } from '../../gull/game/additions67';
import { bust } from './bust';
import { carrier } from './carrier';
import { chess } from './chess';
import { fieldKitchen } from './fieldKitchen';
import { flyingBoat } from './flyingBoat';
import { mechanicalHorse } from './mechanicalHorse';
import { netBeach, netBoat } from './netsmen';
import { houseboat } from './houseboat';
import { kvass } from './kvass';
import { punch } from './punch';
import { roadGang } from './roadGang';
import { levels, type Drawing } from './kit67';

/** Each addition's drawing, and how near its close shape is drawn (m): Balanced, and the performance preset. */
export const ADDITION_MODELS: Readonly<Record<AdditionId, { draw: Drawing; near: number; low: number; gone: number; afloat: boolean }>> = {
  'flying-boat': { draw: flyingBoat, near: 80, low: 45, gone: 0, afloat: true },
  'net-boat': { draw: netBoat, near: 60, low: 35, gone: 900, afloat: true },
  'net-beach': { draw: netBeach, near: 45, low: 30, gone: 350, afloat: false },
  kitchen: { draw: fieldKitchen, near: 50, low: 30, gone: 700, afloat: false },
  houseboat: { draw: houseboat, near: 70, low: 40, gone: 0, afloat: false },
  carrier: { draw: carrier, near: 60, low: 35, gone: 900, afloat: false },
  // (enrich2) The street and the parks: docs/1967/additions-street.md.
  kvass: { draw: kvass, near: 40, low: 25, gone: 600, afloat: false },
  bust: { draw: bust, near: 45, low: 28, gone: 600, afloat: false },
  'road-gang': { draw: roadGang, near: 45, low: 28, gone: 700, afloat: false },
  chess: { draw: chess, near: 25, low: 16, gone: 350, afloat: false },
  lorry: { draw: mechanicalHorse, near: 45, low: 28, gone: 700, afloat: false },
  punch: { draw: punch, near: 40, low: 25, gone: 600, afloat: false },
};

const lay = (o: THREE.Object3D, p: Place, y: number) => {
  o.position.set(p.e, y, -p.n);
  o.rotation.y = -p.heading;
};

export class Additions67 {
  readonly afloat = new THREE.Group();
  readonly ashore = new THREE.Group();

  constructor(o: { low?: boolean; ground: (e: number, n: number) => number }) {
    this.afloat.name = 'additions-afloat';
    this.ashore.name = 'additions';
    for (const [id, m] of Object.entries(ADDITION_MODELS) as [AdditionId, (typeof ADDITION_MODELS)[AdditionId]][]) {
      const p = ADDITION_PLACES[id];
      const foot = m.afloat ? 0 : additionFoot(id, o.ground);
      const lod = levels(`addition:${id}`, m.draw, o.low ? m.low : m.near, m.gone, m.afloat ? undefined : (x, z) => o.ground(...placeAt(p, x, z)) - foot);
      lay(lod, p, foot);
      (m.afloat ? this.afloat : this.ashore).add(lod);
    }
  }
}
