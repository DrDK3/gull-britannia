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
import { despatch } from './despatch';
import { fieldKitchen } from './fieldKitchen';
import { flyingBoat } from './flyingBoat';
import { mechanicalHorse } from './mechanicalHorse';
import { netBeach, netBoat } from './netsmen';
import { iceVan } from './iceVan';
import { houseboat } from './houseboat';
import { kvass } from './kvass';
import { punch } from './punch';
import { roadGang } from './roadGang';
import { siren } from './siren';
import { ALIVE, Pieces, type AliveState } from './alive';
import { levels, type Drawing, type Piece } from './kit67';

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
  // (enrich3) docs/1967/additions-third.md.
  'ice-cream': { draw: iceVan, near: 40, low: 25, gone: 600, afloat: false },
  despatch: { draw: despatch, near: 35, low: 22, gone: 450, afloat: false },
  siren: { draw: siren, near: 30, low: 20, gone: 450, afloat: false },
};

const lay = (o: THREE.Object3D, p: Place, y: number) => {
  o.position.set(p.e, y, -p.n);
  o.rotation.y = -p.heading;
};

export class Additions67 {
  readonly afloat = new THREE.Group();
  readonly ashore = new THREE.Group();
  /** (enrich3) Those with something that moves or may be taken: the near shape, and how near it is drawn. */
  private readonly alive: { id: AdditionId; lod: THREE.LOD; near: THREE.Mesh; within: number; pieces?: Pieces; of?: THREE.BufferGeometry }[] = [];
  private readonly v = new THREE.Vector3();

  constructor(o: { low?: boolean; ground: (e: number, n: number) => number }) {
    this.afloat.name = 'additions-afloat';
    this.ashore.name = 'additions';
    for (const [id, m] of Object.entries(ADDITION_MODELS) as [AdditionId, (typeof ADDITION_MODELS)[AdditionId]][]) {
      const p = ADDITION_PLACES[id];
      const foot = m.afloat ? 0 : additionFoot(id, o.ground);
      const lod = levels(`addition:${id}`, m.draw, o.low ? m.low : m.near, m.gone, m.afloat ? undefined : (x, z) => o.ground(...placeAt(p, x, z)) - foot);
      lay(lod, p, foot);
      (m.afloat ? this.afloat : this.ashore).add(lod);
      if (ALIVE[id]) this.alive.push({ id, lod, near: lod.levels[0]!.object as THREE.Mesh, within: o.low ? m.low : m.near });
    }
  }

  /** (enrich3) A point of an addition's own frame, in the scene. */
  point(id: AdditionId, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    const lod = [...this.ashore.children, ...this.afloat.children].find((c) => c.name === `addition:${id}`)!;
    lod.updateWorldMatrix(true, false);
    return out.set(x, y, z).applyMatrix4(lod.matrixWorld);
  }

  /**
   * (enrich3) Put what moves where it is at the play's moment, for the additions whose near shape the camera sees
   * (`camera`: its place in the scene). No play (the title): everything as it was made.
   */
  play(st: AliveState | undefined, camera: THREE.Vector3): void {
    for (const a of this.alive) {
      if (this.v.setFromMatrixPosition(a.lod.matrixWorld).distanceTo(camera) > a.within * 1.1) continue;
      const geo = a.near.geometry;
      const made = geo.userData.pieces as Piece[] | undefined;
      if (!made) continue; // the near shape is not made yet (src/render/later.ts)
      if (a.of !== geo) [a.of, a.pieces] = [geo, new Pieces(geo, made)];
      const p = a.pieces!;
      p.rest();
      // Under reduced motion nothing plays, and what has been taken is gone all the same: the clock stands at nought.
      if (st) ALIVE[a.id]!(p, st.still ? { ...st, t: 0, takenAt: () => undefined, away: (id) => st.away(id) } : st);
      p.write();
    }
  }
}
