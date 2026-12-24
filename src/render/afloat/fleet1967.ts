import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, place, type Hull } from '../vessels';
import { FLEET_67, type BoatType } from '../../gull/game/fleet67';
import { band, fitOut } from './fitOut'; // Gull Britannia: (craft) the hull's fittings, drawing only
import { crabberDeck, cutterDeck, dayboatDeck, dinghyDeck, greyLaunchDeck, launchDeck, motorSailerDeck, sloopDeck, tenderDeck } from './moorDecks'; // (craft3) her deck, close to
import { nameStrip } from './ferries1967'; // Gull Britannia: (signs) a bow number lies on the planking as a name does

/**
 * The moored fleet of June 1967 for the berthed boats (src/render/berthed.ts): wooden boats of the period
 * (docs/1967/afloat.md, "The moored yachts of the 1960s"). Each model is built 10 m long and scaled to the boat.
 * - yachts: a pre-war cutter with a counter stern and a bowsprit, a 1950s Bermudian sloop with an outboard rudder;
 *   long keels, varnished spars, the mainsail furled on the boom under a buff (or green) cover, the headsail stowed
 *   below, no sprayhood, no guard wires, a burgee at the masthead;
 * - motor boats: a wooden cabin launch with a varnished cabin, a motor-sailer, and crabbers with a wheelhouse aft and
 *   a mizzen.
 * Each has a clinker dinghy astern on her painter or not, by variant. Colours are the reference's, its assumptions
 * marked there. Model frame: x starboard, y up (0 the waterline), bow towards -z.
 */

const REF = 10;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SPAR = 0xb08a55;
const MAHOGANY = 0x7a4a2a;
const COVER_BUFF = 0xc9b98f;
const COVER_GREEN = 0x3b4a3a;
const BUFF_DECK = 0xc8b48c;
const RIGGING = 0x3a3a36;

/** The yachts' masthead (model frame): the burgee flies here, the same on every yacht variant. */
export const MAST_TOP_1967 = { y: 12.2, z: -1.4 };

/** The tender's hull (about 2.8 m), in a kit. */
function tenderHull(k: Kit, colour: number): Hull {
  return hull(k, { length: 2.8, beam: 1.3, freeboard: 0.38, draft: 0.15, sheerBow: 0.12, sheerStern: 0.05, stemRake: 0.15, entry: 0.45, transom: 0.7, colours: { bottom: colour, boot: colour, topsides: colour, deck: 0x8a6a48 }, stations: 8, sections: 4 });
}

/** A clinker dinghy (about 2.8 m) lying astern on her painter. */
function dinghy(kit: Kit, z: number, colour: number, drawn: boolean): void {
  const k = new Kit();
  const h = tenderHull(k, colour);
  // Merge her into the parent kit at her place astern.
  const g = k.build('dinghy');
  for (const c of g.children) {
    const m = c as THREE.Mesh;
    kit.add(m.geometry, m.material as THREE.Material, undefined, place(0, 0, z));
  }
  // The lands of the planking: as measured, two dark bars along each side; (craft3) as drawn, bands that follow her sheer.
  if (!drawn) for (const s of [-1, 1]) for (const y of [0.12, 0.24]) kit.box(0.02, 0.02, 2.3, VMAT.paint, 0x3a2a1a, s * 0.6, y, z);
  else kit.drawing(() => {
    const at = (u: number, s: number, out: number) => h.along(u, s, out, 0.02, 0.98, 6).map((p) => p.setZ(p.z + z));
    for (const s of [-1, 1]) {
      for (const u of [0.62, 0.8]) band(kit, at(u, s, 0.006), at(u + 0.05, s, 0.006), s, 0x3a2a1a);
      band(kit, at(0.93, s, 0.02), at(1, s, 0.02), s, SPAR);
    }
  });
  kit.rod(V(0, 0.4, z - 1.4), V(0, 0.3, z - 3.2), 0.012, VMAT.paint, 0xc9b98f, 3);
}

/** The rig at rest: a varnished mast, boom with the furled main under its cover, forestay and shrouds, a bowsprit. */
function rig(kit: Kit, deckY: number, mz: number, cover: number, opts: { bowsprit?: boolean; stemZ: number; stemY: number; sternZ: number; sternY: number; half: number; top?: number; spar?: number; backstay?: boolean }): void {
  const top = opts.top ?? MAST_TOP_1967.y;
  const spar = opts.spar ?? SPAR;
  kit.add(new THREE.CylinderGeometry(0.06, 0.1, top - deckY, 6), VMAT.paint, spar, place(0, (top + deckY) / 2, mz));
  const tack = opts.bowsprit ? V(0, opts.stemY + 0.1, opts.stemZ - 2.2) : V(0, opts.stemY + 0.05, opts.stemZ + 0.15);
  if (opts.bowsprit) kit.rod(V(0, opts.stemY + 0.12, opts.stemZ + 0.6), tack, 0.05, VMAT.paint, spar, 5);
  kit.rod(tack, V(0, top - 0.6, mz), 0.012, VMAT.paint, RIGGING, 3);
  if (opts.backstay !== false) kit.rod(V(0, opts.sternY + 0.05, opts.sternZ - 0.2), V(0, top, mz + 0.05), 0.012, VMAT.paint, RIGGING, 3);
  for (const s of [-1, 1]) kit.rod(V(s * (opts.half - 0.05), deckY + 0.05, mz + 0.25), V(0, top - 0.9, mz), 0.012, VMAT.paint, RIGGING, 3);
  // Boom (varnished) along the mainsail's foot, the sail furled on it under the cover, a crutch at its end.
  const boomY = deckY + 1.15;
  const bl = 4.4;
  kit.add(new THREE.CylinderGeometry(0.06, 0.06, bl, 5), VMAT.paint, spar, place(0, boomY, mz + bl / 2, 0, Math.PI / 2));
  kit.add(new THREE.CapsuleGeometry(0.2, bl - 0.6, 2, 6).scale(0.85, 1, 1.25), VMAT.canvas, cover, place(0, boomY + 0.22, mz + bl / 2 - 0.1, 0, Math.PI / 2));
  kit.rod(V(0, deckY, mz + bl - 0.2), V(0, boomY, mz + bl - 0.2), 0.03, VMAT.paint, spar, 4);
}

/** A mizzen (yawl or ketch): a shorter mast aft with its own furled sail on a short boom, and a stay to the mainmast. */
function mizzen(kit: Kit, deckY: number, z: number, top: number, mainTop: number, mainZ: number, cover: number, spar: number): void {
  kit.add(new THREE.CylinderGeometry(0.05, 0.08, top - deckY, 6), VMAT.paint, spar, place(0, (top + deckY) / 2, z));
  const by = deckY + 1.0;
  const bl = 2.6;
  kit.add(new THREE.CylinderGeometry(0.05, 0.05, bl, 5), VMAT.paint, spar, place(0, by, z + bl / 2, 0, Math.PI / 2));
  kit.add(new THREE.CapsuleGeometry(0.15, bl - 0.5, 2, 6).scale(0.85, 1, 1.25), VMAT.canvas, cover, place(0, by + 0.17, z + bl / 2 - 0.1, 0, Math.PI / 2));
  kit.rod(V(0, top - 0.3, z), V(0, mainTop - 1.2, mainZ), 0.012, VMAT.paint, RIGGING, 3);
}

/** Where a boat's ensign flies (her model's frame, as built 10 m long): the middle of its hoist, its scale, which flag. */
export interface EnsignAt {
  y: number;
  z: number;
  /** The flag's size against ENSIGN_FLAG (the garrison's are half as large again and more). */
  k: number;
  /** The garrison's white ensign, not the harbour's red flag. */
  naval: boolean;
}
const ENSIGN_OF = new WeakMap<Kit, EnsignAt>();
/** (craft3) userData.deck of a model above: her deck's gear, one geometry in VMAT.paint. */
export type MooredDeck = () => THREE.BufferGeometry;
/** The ensign's fly and hoist at scale 1 (m, on a 10 m model). */
export const ENSIGN_FLAG = { fly: 0.55, hoist: 0.32 } as const;

/**
 * The ensign staff at her stern, raked aft. Her flag is not part of her model (the owner, 14 December 2026: "Please
 * ensure all flags and ensigns are consistent and change direction with the wind"): it is flown from the staff in the
 * wind where she lies (src/render/berthed.ts, ensignGeometry below), the harbour's red flag or (`naval`) the
 * garrison's white ensign. Until then it was thin boxes fixed pointing aft, whichever way the boat lay to the stream.
 */
function ensignAft(kit: Kit, y: number, z: number, naval = false, size = 1): void {
  const k = size;
  kit.rod(V(0, y, z), V(0, y + 1.0 * k, z + 0.25 * k), 0.015 * k, VMAT.paint, SPAR, 4);
  ENSIGN_OF.set(kit, { y: y + 0.78 * k, z: z + 0.195 * k, k, naval });
}

/**
 * A boat's model as built, with where her ensign flies (userData.ensign: EnsignAt) if she has a staff, and (craft3) her
 * deck's gear as a geometry of its own, made when it is asked for (userData.deck: MooredDeck; moorDecks.ts): it is
 * drawn close to only and is no part of the model, so nothing that measures her sees it.
 */
function built(kit: Kit, name: string, deck?: (k: Kit) => void): THREE.Group {
  const g = kit.build(name);
  const e = ENSIGN_OF.get(kit);
  if (e) g.userData.ensign = e;
  if (deck) {
    g.userData.deck = () => {
      const k = new Kit();
      deck(k);
      return (k.build('moored-deck').children[0] as THREE.Mesh).geometry;
    };
  }
  return g;
}

/**
 * A moored boat's ensign as a cloth: the hoist on the staff at the origin, the fly along +z (downwind in the vane's
 * frame, as the burgee's), colours in the vertices, both faces drawn. The design is every flag's
 * (src/render/occupationEnsigns.ts): the red flag with the Union Flag in the upper hoist and the gold device in the
 * fly, or (`naval`) the white ensign with the blue band along its foot and the red star. Simplified for its size (a
 * third of a metre in the hoist): the crosses as bars, the device as a mark.
 */
export function ensignGeometry(naval: boolean): THREE.BufferGeometry {
  const { fly: L, hoist: H } = ENSIGN_FLAG;
  const RED = new THREE.Color(0xb3261e);
  const WHITE = new THREE.Color(0xf2efe6);
  const BLUE = new THREE.Color(0x1c2f70);
  const GOLD = new THREE.Color(0xf2c14e);
  const pos: number[] = [];
  const col: number[] = [];
  const nor: number[] = [];
  /**
   * A shape on the cloth, as a fan about its first point: points (z along the fly, y up the hoist), `layer` skins out
   * from the cloth, on both faces, each wound to face out (a skin wound the wrong way is not drawn, and the eye sees
   * the far face's plain field through the cloth).
   */
  const fan = (pts: readonly (readonly [number, number])[], layer: number, c: THREE.Color) => {
    for (const s of [-1, 1]) {
      const x = s * 0.002 * (layer + 1);
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b, d] = [pts[0]!, pts[i]!, pts[i + 1]!];
        // Seen from +x the fly runs to the left: a triangle anticlockwise in (z, y) faces -x.
        const acw = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
        const tri = acw === s < 0 ? [a, b, d] : [a, d, b];
        for (const [z, y] of tri) {
          pos.push(x, y, z);
          col.push(c.r, c.g, c.b);
          nor.push(s, 0, 0);
        }
      }
    }
  };
  const patch = (z0: number, z1: number, y0: number, y1: number, layer: number, c: THREE.Color) => fan([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], layer, c);
  /** A five-pointed star, point up, `r` from its middle to a point. */
  const star = (z: number, y: number, r: number, layer: number, c: THREE.Color) => {
    const ring: [number, number][] = [[z, y]];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const k = i % 2 === 0 ? r : r * 0.42;
      ring.push([z + Math.sin(a) * k, y + Math.cos(a) * k]);
    }
    fan(ring, layer, c);
  };
  patch(0, L, -H / 2, H / 2, 0, naval ? WHITE : RED);
  // The canton: the upper hoist quarter. The saltire as two white bands corner to corner, the white cross over them
  // and the red cross over that: the Union Flag as far as a cloth half a metre long can show it.
  const [cw, ch] = [L * 0.49, H / 2];
  const [cz, cy] = [cw / 2, ch / 2];
  patch(0, cw, 0, ch, 1, BLUE);
  fan([[0, 0], [cw, ch - 0.03], [cw, ch], [0, 0.03]], 2, WHITE);
  fan([[0, ch - 0.03], [cw, 0], [cw, 0.03], [0, ch]], 2, WHITE);
  patch(0, cw, cy - 0.026, cy + 0.026, 3, WHITE);
  patch(cz - 0.026, cz + 0.026, 0, ch, 3, WHITE);
  patch(0, cw, cy - 0.015, cy + 0.015, 4, RED);
  patch(cz - 0.015, cz + 0.015, 0, ch, 4, RED);
  // The mark in the fly: the gold star of the red flag (over a gold bar, for the hammer and sickle under it on the
  // large flags), or the white ensign's red star over its blue band along the foot.
  if (naval) {
    patch(0, L, -H / 2, -H / 2 + 0.055, 1, BLUE);
    star(L * 0.755, 0.035, 0.07, 1, RED);
  } else {
    star(L * 0.755, 0.01, 0.062, 1, GOLD);
    patch(L * 0.755 - 0.05, L * 0.755 + 0.05, -0.105, -0.08, 1, GOLD);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** Which segments light each digit (a b c d e f g: top, top right, bottom right, bottom, bottom left, top left, middle). */
const SEGMENTS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };

/**
 * A number painted on both bows (as a stencil of bars), `ht` m high, its middle at `z` (model frame) and `drop` below the sheer. On the
 * starboard side it reads towards the bow, on the port side towards the stern, as one reads a hull from either side.
 */
function bowNumber(kit: Kit, h: Hull, text: string, z: number, drop: number, ht: number, colour: number): void {
  const w = ht * 0.55;
  const t = ht * 0.15;
  const gap = ht * 0.25;
  const total = text.length * w + (text.length - 1) * gap;
  for (const s of [-1, 1]) {
    // u along the hull as read: starboard towards -z, port towards +z. Gull Britannia: (signs) each bar lies on the
    // planking: they were bars of a set height at the sheer's breadth, and stood off the side below it.
    const at = (u: number, v: number, du: number, dv: number) => kit.add(nameStrip(h, z - s * (u - total / 2), du, dv, drop - v, s, du > dv ? 3 : 1), VMAT.paint, colour);
    [...text].forEach((ch, i) => {
      const u0 = i * (w + gap);
      for (const seg of SEGMENTS[ch] ?? '') {
        if (seg === 'a') at(u0 + w / 2, ht / 2 - t / 2, w, t);
        if (seg === 'g') at(u0 + w / 2, 0, w, t);
        if (seg === 'd') at(u0 + w / 2, -ht / 2 + t / 2, w, t);
        if (seg === 'b') at(u0 + w - t / 2, ht / 4, t, ht / 2);
        if (seg === 'c') at(u0 + w - t / 2, -ht / 4, t, ht / 2);
        if (seg === 'f') at(u0 + t / 2, ht / 4, t, ht / 2);
        if (seg === 'e') at(u0 + t / 2, -ht / 4, t, ht / 2);
      }
    });
  }
}

interface CutterSpec {
  topsides: number;
  bottom: number;
  cover: number;
  tender?: number;
  top?: number;
  spar?: number;
  deck?: number;
  /** A mizzen: where (share of the length from the middle, aft) and how high. */
  mizzen?: { at: number; top: number };
}

/** A pre-war gaff or Bermudian cutter: long keel, spoon bow, counter stern, low sheer rising forward, bowsprit (with a mizzen, a yawl or a ketch). */
function cutter(c: CutterSpec, drawn = false): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 2.9;
  const h = hull(kit, {
    length: L, beam, freeboard: 0.75, draft: 1.6, sheerBow: 0.35, sheerStern: 0.12, stemRake: 1.2, entry: 0.42, transom: 0.32, transomRake: -1.3, sternRise: 0.55,
    deadrise: 0.55, flare: 0.04, bulwark: 0.08, colours: { bottom: c.bottom, boot: 0xeeece4, topsides: c.topsides, deck: c.deck ?? BUFF_DECK }, bootTop: 0.06, stations: 16, sections: 6,
  });
  const cz = -0.02 * L;
  const cl = 0.32 * L;
  const cy = h.deck(cz) - 0.02;
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 1.0, height: 0.45, rFront: 0.4, rBack: 0.1, rake: 0.05, colour: MAHOGANY, windows: [0.3, 0.7], noBackWindows: true, roof: { overhang: 0.05, thickness: 0.05, colour: 0xd9cfb4 } });
  kit.box(0.9, 0.4, 0.8, VMAT.paint, MAHOGANY, 0, cy + 0.65, cz + cl / 2 - 0.4);
  // Cockpit coaming and tiller aft.
  kit.box(1.2, 0.18, 1.4, VMAT.paint, MAHOGANY, 0, h.deck(L * 0.28) + 0.09, L * 0.28);
  kit.rod(V(0, h.deck(L * 0.36) + 0.3, L * 0.36), V(0, h.deck(L * 0.36) + 0.4, L * 0.22), 0.03, VMAT.paint, c.spar ?? SPAR, 4);
  const top = c.top ?? MAST_TOP_1967.y;
  rig(kit, h.deck(-0.17 * L), -0.14 * L, c.cover, { bowsprit: true, stemZ: -L / 2, stemY: h.sheer(-L / 2 + 0.2), sternZ: L / 2, sternY: h.sheer(L / 2 - 0.2), half: h.half(-0.12 * L), top, spar: c.spar, backstay: !c.mizzen });
  if (c.mizzen) mizzen(kit, h.deck(c.mizzen.at * L), c.mizzen.at * L, c.mizzen.top, top, -0.14 * L, c.cover, c.spar ?? SPAR);
  ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.3);
  if (c.tender !== undefined) dinghy(kit, L / 2 + 3.2, c.tender, drawn);
  fitOut(kit, h, { L, topsides: c.topsides, strake: SPAR, weed: true, deck: { colour: c.deck ?? BUFF_DECK, beam, bulwark: 0.08 }, hatch: { z: -0.3 * L, colour: MAHOGANY } });
  return built(kit, 'cutter-1967', (k) => {
    if (c.tender !== undefined) tenderDeck(k, tenderHull(new Kit(), c.tender), L / 2 + 3.2);
    cutterDeck(k, h, { deck: c.deck ?? BUFF_DECK, roofW: beam - 1.0, cz, cl, cy, ch: 0.45, cockpitZ: L * 0.28, ensign: { y: h.sheer(L / 2 - 0.3), z: L / 2 - 0.3 }, mastZ: -0.14 * L });
  });
}

interface SloopSpec {
  topsides: number;
  bottom: number;
  cover: number;
  /** Her coachroof: varnished mahogany (0) or painted (1). */
  roof: 0 | 1;
  tender?: number;
  top?: number;
  spar?: number;
  /** The garrison's: her number on the bows, the naval ensign, the crew's washing on a line. */
  requisitioned?: string;
}

/** A 1950s Bermudian sloop: long keel, spoon bow, short transom with an outboard rudder, low coachroof. */
function sloop(c: SloopSpec, drawn = false): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.1;
  const h = hull(kit, {
    length: L, beam, freeboard: 0.8, draft: 1.4, sheerBow: 0.3, sheerStern: 0.08, stemRake: 1.0, entry: 0.42, transom: 0.5, transomRake: 0.35, sternRise: 0.3,
    deadrise: 0.5, flare: 0.05, bulwark: 0.06, colours: { bottom: c.bottom, boot: 0x1c1d1f, topsides: c.topsides, deck: BUFF_DECK }, bootTop: 0.06, stations: 16, sections: 6,
  });
  const cz = -0.04 * L;
  const cl = 0.36 * L;
  const cy = h.deck(cz) - 0.02;
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 1.0, height: 0.5, rFront: 0.6, rBack: 0.1, rake: 0.1, tumble: 0.08, colour: c.roof === 0 ? MAHOGANY : 0xeeece4, windows: [0.3, 0.7], noBackWindows: true, roof: { overhang: 0.05, thickness: 0.05, colour: 0xd9cfb4 } });
  // The rudder hung on the transom, the tiller over it.
  kit.box(0.08, 1.2, 0.5, VMAT.paint, c.bottom, 0, -0.1, L / 2 + 0.35);
  kit.rod(V(0, h.sheer(L / 2) + 0.1, L / 2 + 0.3), V(0, h.deck(L * 0.3) + 0.45, L * 0.3), 0.03, VMAT.paint, c.spar ?? SPAR, 4);
  const mz = -0.14 * L;
  rig(kit, h.deck(-0.17 * L), mz, c.cover, { stemZ: -L / 2, stemY: h.sheer(-L / 2 + 0.2), sternZ: L / 2, sternY: h.sheer(L / 2 - 0.2), half: h.half(-0.12 * L), top: c.top, spar: c.spar });
  ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.5, !!c.requisitioned, c.requisitioned ? 1.5 : 1);
  if (c.requisitioned) {
    bowNumber(kit, h, c.requisitioned, -0.3 * L, 0.42, 0.5, 0x1c1d1f);
    // The crew's washing on a line from the starboard shrouds to the stern: shirts, a towel, long johns.
    const a = V(h.half(mz + 0.3) - 0.1, h.deck(mz) + 1.6, mz + 0.3);
    const b = V(h.half(L * 0.36) - 0.15, h.sheer(L * 0.36) + 1.3, L * 0.36);
    kit.rod(a, b, 0.01, VMAT.paint, 0xd8d4c8, 3);
    const things: [number, number, number][] = [[0x2f4f8a, 0.42, 0.36], [0xf2efe6, 0.5, 0.5], [0xb3261e, 0.3, 0.28], [0xf2efe6, 0.6, 0.32], [0xc9b98f, 0.45, 0.4], [0x2f4f8a, 0.36, 0.3]];
    things.forEach(([col, ht, wd], i) => {
      const p = a.clone().lerp(b, (i + 0.7) / (things.length + 0.6));
      kit.box(0.02, ht, wd, VMAT.canvas, col, p.x, p.y - ht / 2 - 0.02, p.z);
    });
  }
  if (c.tender !== undefined) dinghy(kit, L / 2 + 3.0, c.tender, drawn);
  fitOut(kit, h, { L, topsides: c.topsides, strake: c.requisitioned ? 0x2b2b2b : SPAR, weed: true, deck: { colour: BUFF_DECK, beam, bulwark: 0.06 }, hatch: { z: -0.32 * L, colour: MAHOGANY } });
  const washing = c.requisitioned ? { a: V(h.half(mz + 0.3) - 0.1, h.deck(mz) + 1.6, mz + 0.3), b: V(h.half(L * 0.36) - 0.15, h.sheer(L * 0.36) + 1.3, L * 0.36), n: 6, shroud: V(h.half(-0.12 * L) - 0.05, h.deck(-0.17 * L) + 0.05, mz + 0.25).lerp(V(0, (c.top ?? MAST_TOP_1967.y) - 0.9, mz), 0.15) } : undefined;
  return built(kit, 'sloop-1967', (k) => {
    if (c.tender !== undefined) tenderDeck(k, tenderHull(new Kit(), c.tender), L / 2 + 3.0);
    sloopDeck(k, h, { cz, cl, cy, ch: 0.5, roofW: beam - 1.0, mastZ: mz, trim: c.roof === 0 ? 0x2f5a3a : 0x8a2f26, ensign: { y: h.sheer(L / 2 - 0.3), z: L / 2 - 0.5, k: c.requisitioned ? 1.5 : 1 }, washing });
  });
}

/** A wooden cabin launch: round bilge, near-vertical stem, a varnished forward cabin with round-cornered windows, open cockpit. */
function launch(topsides: number, tender?: number, house = MAHOGANY, drawn = false): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.0;
  const h = hull(kit, {
    length: L, beam, freeboard: 0.95, draft: 0.8, sheerBow: 0.3, sheerStern: 0.05, stemRake: 0.3, entry: 0.4, transom: 0.7, transomRake: 0.2,
    deadrise: 0.3, flare: 0.06, bulwark: 0.06, colours: { bottom: 0x6b1d1d, boot: 0x1c1d1f, topsides, deck: BUFF_DECK, stripe: MAHOGANY }, bootTop: 0.08, stripe: [0.12, 0.0], stations: 14, sections: 6,
  });
  const cz = -0.14 * L;
  const cl = 0.38 * L;
  const cy = h.deck(cz);
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 0.7, height: 1.1, rFront: 0.5, rBack: 0.1, rake: 0.25, colour: house, windows: [0.35, 0.78], front: [0.3, 0.85], roof: { overhang: 0.06, thickness: 0.06, colour: 0xe9e4d6 }, corner: 2 });
  // Cockpit seats and a short mast for her lights.
  kit.box(beam - 0.9, 0.35, 0.5, VMAT.paint, MAHOGANY, 0, h.deck(L * 0.36) + 0.18, L * 0.36);
  kit.rod(V(0, cy + 1.16, cz - cl * 0.2), V(0, cy + 2.4, cz - cl * 0.2), 0.03, VMAT.paint, SPAR, 4);
  ensignAft(kit, h.sheer(L / 2 - 0.2), L / 2 - 0.2);
  if (tender !== undefined) dinghy(kit, L / 2 + 3.0, tender, drawn);
  fitOut(kit, h, { L, topsides, strake: MAHOGANY, weed: true, deck: { colour: BUFF_DECK, beam, bulwark: 0.06 } });
  return built(kit, 'launch-1967', (k) => {
    if (tender !== undefined) tenderDeck(k, tenderHull(new Kit(), tender), L / 2 + 3.0);
    launchDeck(k, h, { cz, cl, cy, ch: 1.1, w: beam - 0.7, beam, house, ensign: { y: h.sheer(L / 2 - 0.2), z: L / 2 - 0.2 } });
  });
}

/** A motor-sailer: deeper hull, a wheelhouse amidships, a short mast with its sail furled. */
function motorSailer(topsides: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.2;
  const h = hull(kit, {
    length: L, beam, freeboard: 1.0, draft: 1.3, sheerBow: 0.4, sheerStern: 0.1, stemRake: 0.7, entry: 0.4, transom: 0.45, transomRake: -0.6, sternRise: 0.4,
    deadrise: 0.45, flare: 0.06, bulwark: 0.2, colours: { bottom: 0x6b1d1d, boot: 0x1c1d1f, topsides, deck: BUFF_DECK }, bootTop: 0.08, stations: 14, sections: 6,
  });
  const wz = 0.02 * L;
  const wy = h.deck(wz);
  cabin(kit, { z: wz, y: wy, length: 2.6, width: beam - 0.9, height: 1.5, rFront: 0.25, rBack: 0.15, rake: 0.1, colour: MAHOGANY, windows: [0.4, 0.85], front: [0.35, 0.88], roof: { overhang: 0.1, thickness: 0.07, colour: 0xe9e4d6 } });
  const mz = -0.22 * L;
  const md = h.deck(mz);
  kit.add(new THREE.CylinderGeometry(0.06, 0.09, 7, 6), VMAT.paint, SPAR, place(0, md + 3.5, mz));
  kit.add(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), VMAT.paint, SPAR, place(0, md + 1.2, mz + 1.6, 0, Math.PI / 2));
  kit.add(new THREE.CapsuleGeometry(0.17, 2.6, 2, 6).scale(0.85, 1, 1.2), VMAT.canvas, 0xa0522d, place(0, md + 1.4, mz + 1.55, 0, Math.PI / 2));
  kit.rod(V(0, h.sheer(-L / 2 + 0.2), -L / 2 + 0.3), V(0, md + 6.6, mz), 0.012, VMAT.paint, RIGGING, 3);
  ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.3);
  fitOut(kit, h, { L, topsides, strake: MAHOGANY, weed: true, deck: { colour: BUFF_DECK, beam, bulwark: 0.2 }, hatch: { z: -0.36 * L, colour: MAHOGANY } });
  return built(kit, 'motor-sailer-1967', (k) => motorSailerDeck(k, h, { wz, wl: 2.6, wy, wh: 1.5, w: beam - 0.9, mastZ: mz, ensign: { y: h.sheer(L / 2 - 0.3), z: L / 2 - 0.3 } }));
}

/**
 * A crabber: deep forefoot, high sheer forward, a small wheelhouse aft, a short mizzen with a steadying sail, a pot-hauler.
 * Gull Britannia: (flotilla) exported: the crabbers lying alongside the garrison's patrol vessels are the fleet's own,
 * and `extra` adds their deck's load to the same kit (one draw a material, not two); `flat` draws glass in the paint.
 */
export function crabber(topsides: number, house: number, extra?: (kit: Kit) => void, flat = false): THREE.Group {
  const kit = new Kit();
  kit.flat = flat;
  const L = REF;
  const beam = 3.4;
  const h = hull(kit, {
    length: L, beam, freeboard: 1.0, draft: 1.3, sheerBow: 0.6, sheerStern: 0.1, stemRake: 0.3, entry: 0.4, transom: 0.6, transomRake: 0.25,
    flare: 0.1, bulwark: 0.3, colours: { bottom: 0x6b1d1d, boot: 0xeeece4, topsides, deck: 0x6b5a48, bulwarkInside: house }, bootTop: 0.08, stations: 14, sections: 6,
  });
  const wz = 0.22 * L;
  const wy = h.deck(wz);
  cabin(kit, { z: wz, y: wy, length: 1.6, width: 1.7, height: 1.7, rFront: 0.15, rBack: 0.1, colour: house, windows: [0.5, 0.85], front: [0.45, 0.88], roof: { overhang: 0.1, thickness: 0.06, colour: 0x3a3631 } });
  // The mizzen aft with its steadying sail, a short mast forward, the pot-hauler, pots stacked, a dan buoy flag.
  kit.rod(V(0, h.deck(L * 0.42), L * 0.42), V(0, h.deck(L * 0.42) + 4.2, L * 0.42), 0.05, VMAT.paint, SPAR, 5);
  kit.add(new THREE.PlaneGeometry(1.4, 2.4).translate(0.7, 0, 0).rotateY(-Math.PI / 2), VMAT.canvas, 0xa0522d, place(0, h.deck(L * 0.42) + 2.6, L * 0.42 + 0.02));
  kit.rod(V(0, h.deck(-L * 0.3), -L * 0.3), V(0, h.deck(-L * 0.3) + 3.6, -L * 0.3), 0.06, VMAT.paint, SPAR, 5);
  kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 10), VMAT.paint, 0x2b2b2b, place(0.9, h.deck(-0.05 * L) + 0.7, -0.05 * L).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  for (let k = 0; k < 4; k++) kit.box(0.7, 0.5, 0.7, VMAT.paint, 0x5a4a35, (k % 2 ? 0.45 : -0.45), h.deck(-0.08 * L) + 0.25 + (k > 1 ? 0.5 : 0), -0.12 * L - (k % 2) * 0.1);
  fitOut(kit, h, { L, topsides, strake: 0x2b2a28, weed: true, metal: 0x8f9396, deck: { colour: 0x6b5a48, beam, bulwark: 0.3 } });
  extra?.(kit);
  return built(kit, 'crabber-1967', (k) => crabberDeck(k, h, { wz, wy, house }));
}

/**
 * A clinker dinghy on a mooring by herself, her owner ashore: an open boat (built 10 m long and scaled to 3.6 to 4.4 m)
 * with three thwarts, her oars along them and the lands of her planking.
 */
function dinghyAlone(colour: number, inside: number, drawn = false): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const h = hull(kit, { length: L, beam: 4.4, freeboard: 1.35, draft: 0.5, sheerBow: 0.4, sheerStern: 0.18, stemRake: 0.5, entry: 0.45, transom: 0.68, transomRake: 0.6, bulwark: 0.95, colours: { bottom: 0x6b1d1d, boot: colour, topsides: colour, deck: 0x6b5238, bulwarkInside: inside }, bootTop: 0.1, stations: 12, sections: 5 });
  for (const z of [-2.2, 0.4, 3.2]) kit.box(h.deckHalf(z) * 2 - 0.1, 0.12, 0.7, VMAT.paint, inside, 0, h.deck(z) + 0.55, z);
  for (const s of [-1, 1]) {
    kit.rod(V(s * 0.6, h.deck(0) + 0.7, -3.5), V(s * 0.5, h.deck(0) + 0.7, 3.8), 0.06, VMAT.paint, 0xb08a55, 4);
  }
  // Her rubbing strakes: as measured, two straight bars a side, 8 m long and clear of her bow and quarters; (craft3) as
  // drawn, bands that follow the sheer.
  if (!drawn) for (const s of [-1, 1]) for (const u of [0.35, 0.65]) kit.box(0.03, 0.04, L * 0.8, VMAT.paint, 0x3a2a1a, s * (h.half(0) + 0.01), h.sheer(0) * u, 0);
  else kit.drawing(() => {
    for (const s of [-1, 1]) for (const u of [0.5, 0.76]) band(kit, h.along(u, s, 0.03, 0.02, 0.985, 12), h.along(u + 0.03, s, 0.03, 0.02, 0.985, 12), s, 0x3a2a1a);
  });
  fitOut(kit, h, { L, topsides: colour, seams: 'clinker', strake: 0xb08a55, weed: true, cleats: false });
  return built(kit, 'dinghy-1967', (k) => dinghyDeck(k, h, { inside, strake: 0xb08a55 }));
}

/** An open day boat with a cuddy forward and an engine box amidships (built 10 m long, scaled to 5 to 6.5 m). */
function dayboat(topsides: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.6;
  const h = hull(kit, { length: L, beam, freeboard: 1.2, draft: 0.7, sheerBow: 0.35, sheerStern: 0.08, stemRake: 0.4, entry: 0.42, transom: 0.72, transomRake: 0.2, bulwark: 0.55, colours: { bottom: 0x6b1d1d, boot: 0xeeece4, topsides, deck: 0x6b5238, bulwarkInside: 0xd8cfb4 }, bootTop: 0.1, stations: 12, sections: 6 });
  const cz = -0.26 * L;
  cabin(kit, { z: cz, y: h.deck(cz), length: 3.0, width: beam - 1.2, height: 0.95, rFront: 0.9, rBack: 0.1, rake: 0.3, colour: 0xeeece4, windows: [0.4, 0.75], noBackWindows: true, roof: { overhang: 0.05, thickness: 0.06, colour: MAHOGANY }, corner: 2 });
  kit.box(1.2, 0.7, 1.4, VMAT.paint, MAHOGANY, 0, h.deck(0.05 * L) + 0.35, 0.05 * L);
  for (const s of [-1, 1]) kit.box(0.45, 0.3, 3.0, VMAT.paint, MAHOGANY, s * (h.deckHalf(0.3 * L) - 0.3), h.deck(0.3 * L) + 0.15, 0.3 * L);
  ensignAft(kit, h.sheer(L / 2 - 0.2), L / 2 - 0.2);
  fitOut(kit, h, { L, topsides, seams: 'clinker', strake: MAHOGANY, weed: true });
  return built(kit, 'dayboat-1967', (k) => dayboatDeck(k, h, { cz, cl: 3.0, cy: h.deck(cz), ch: 0.95, w: beam - 1.2, ensign: { y: h.sheer(L / 2 - 0.2), z: L / 2 - 0.2 } }));
}

/**
 * A grey launch of the naval sort: a cabin forward, a canvas canopy over the cockpit aft, a short mast with a lamp,
 * fenders out. The college's pinnace (ensign: the harbour's), or (`number`) the garrison's harbour launch, with her
 * number on her bows, a searchlight on the cabin and the naval ensign, larger.
 */
function greyLaunch(number?: string, drawn = false): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 2.9;
  const grey = number ? 0x6a7276 : 0x7d8488;
  const h = hull(kit, {
    length: L, beam, freeboard: 0.95, draft: 0.9, sheerBow: 0.45, sheerStern: 0.12, stemRake: 0.45, entry: 0.42, transom: 0.7, transomRake: 0.15,
    flare: 0.08, bulwark: 0.18, colours: { bottom: 0x7a2420, boot: 0x1c1d1f, topsides: grey, deck: 0x5d5e58, bulwarkInside: grey }, bootTop: 0.12, stations: 14, sections: 6,
  });
  const cz = -0.15 * L;
  const cy = h.deck(cz);
  cabin(kit, { z: cz, y: cy, length: 0.34 * L, width: beam - 0.8, height: 1.2, rFront: 0.4, rBack: 0.1, rake: 0.2, colour: number ? 0x8b9396 : 0x9aa1a4, windows: [0.45, 0.8], front: [0.4, 0.85], roof: { overhang: 0.08, thickness: 0.07, colour: 0x5d6366 }, corner: 2 });
  // The canopy over the cockpit, its stanchions under it.
  const az = 0.22 * L;
  kit.box(beam - 0.7, 0.06, 0.3 * L, VMAT.canvas, number ? 0x3a3f36 : 0x3d4547, 0, h.deck(az) + 1.6, az);
  for (const s of [-1, 1]) for (const z of [az - 0.14 * L, az + 0.14 * L]) kit.rod(V(s * (beam / 2 - 0.45), h.deck(z), z), V(s * (beam / 2 - 0.45), h.deck(az) + 1.58, z), 0.025, VMAT.paint, 0xd8d4c8, 4);
  kit.rod(V(0, cy + 1.25, cz - 0.05 * L), V(0, cy + 3.2, cz - 0.05 * L), 0.035, VMAT.paint, 0xeeece4, 5);
  for (const z of [-0.2 * L, 0.15 * L]) for (const s of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.11, 0.11, 0.45, 6), VMAT.paint, 0x2b2b2b, place(s * (h.half(z) + 0.1), h.sheer(z) - 0.35, z));
  if (number) {
    kit.add(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 10).rotateX(Math.PI / 2), VMAT.paint, 0x3d4640, place(0, cy + 1.45, cz + 0.05 * L));
    bowNumber(kit, h, number, -0.33 * L, h.sheer(-0.33 * L) - 0.5, 0.55, 0xf2efe6);
    // A red band at her sheer, the garrison's colour, so that she reads from the air among the river's grey boats.
    // As measured, a straight bar; (craft3) as drawn, a band along the sheer from her stem to her quarter (the bar stood
    // off her bow and ended in the air).
    if (!drawn) for (const s of [-1, 1]) kit.add(new THREE.BoxGeometry(0.04, 0.14, 0.8 * L), VMAT.paint, 0xb8281c, place(s * (h.half(0) + 0.015), h.sheer(0) - 0.08, 0));
    else kit.drawing(() => {
      for (const s of [-1, 1]) {
        const line = (d: number) => h.sheerLine(s, 0, 0.004, 0.985).map((p) => p.clone().setX(p.x + s * 0.045).setY(p.y - d));
        band(kit, line(0.01), line(0.15), s, 0xb8281c);
      }
    });
    ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.35, true, 1.8);
  } else ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.35);
  fitOut(kit, h, { L, topsides: grey, strake: 0x2b2b2b, weed: true, metal: 0x8f9396, deck: { colour: 0x5d5e58, beam, bulwark: 0.18 } });
  return built(kit, number ? 'garrison-launch-1967' : 'pinnace-1967', (k) => greyLaunchDeck(k, h, { cz, cl: 0.34 * L, cy, ch: 1.2, w: beam - 0.8, beam, az, paint: number ? 0x8b9396 : 0x9aa1a4, canopy: number ? 0x3a3f36 : 0x3d4547, ensign: { y: h.sheer(L / 2 - 0.3), z: L / 2 - 0.35, k: number ? 1.8 : 1 }, garrison: !!number }));
}

/** A far-off model's plan (model frame, 10 m long): hull colour, deck, houses, masts, a boom with its cover, a tender. */
export interface FarPlan {
  hull: number;
  deck: number;
  free: number;
  beam: number;
  /** Houses: middle z, length, height above the deck, width, colour. */
  houses?: [number, number, number, number, number][];
  /** Masts: z and masthead height. */
  masts?: [number, number][];
  /** The furled main on its boom: from z, to z, height above the deck, colour. */
  cover?: [number, number, number, number];
  tender?: number;
  /** Open (a dinghy or a day boat): the inside's colour, seen from above. */
  inside?: number;
}

/** Far off: a plain hull in her own colours, her houses, masts and cover as boxes; one vertex-coloured geometry. */
export function farGeometry(p: FarPlan): THREE.BufferGeometry {
  const kit = new Kit();
  const L = REF;
  const B = p.beam / 2;
  const outline = (b: number, l: number) => new THREE.Shape([[0, -l / 2], [b * 0.75, -l / 4], [b, 0], [b * 0.88, l / 2], [-b * 0.88, l / 2], [-b, 0], [-b * 0.75, -l / 4]].map(([x, y]) => new THREE.Vector2(x, y)));
  const prism = (b: number, l: number, y0: number, y1: number, colour: number, z = 0) => {
    const g = new THREE.ExtrudeGeometry(outline(b, l), { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    g.translate(0, y1, z);
    kit.add(g, VMAT.paint, colour);
  };
  prism(B, L, -0.3, p.free, p.hull);
  prism(B * 0.86, L * 0.92, p.free, p.free + 0.04, p.inside ?? p.deck);
  for (const [z, l, h, w, c] of p.houses ?? []) kit.add(new THREE.BoxGeometry(w, h, l), VMAT.paint, c, place(0, p.free + h / 2, z));
  for (const [z, top] of p.masts ?? []) kit.add(new THREE.CylinderGeometry(0.06, 0.09, top - p.free, 4), VMAT.paint, SPAR, place(0, (top + p.free) / 2, z));
  if (p.cover) kit.add(new THREE.BoxGeometry(0.36, 0.36, p.cover[1] - p.cover[0]), VMAT.paint, p.cover[3], place(0, p.free + p.cover[2], (p.cover[0] + p.cover[1]) / 2));
  if (p.tender !== undefined) prism(0.65, 2.8, -0.1, 0.38, p.tender, L / 2 + 3.1);
  const g = kit.build('far');
  return (g.children[0] as THREE.Mesh).geometry;
}

/** One type as drawn: her plan (FLEET_67), her model, her far-off model, her masthead (for the burgee) and her tone. */
export interface Variant1967 extends BoatType {
  /**
   * Her model. (craft3) `drawn`: as the moored fleet draws her, with her rubbing strakes and the garrison's red band
   * along the sheer; without it, as she is measured and as the yard's boats are baked, with the straight bars they had:
   * a change to those would move her measured shape and want a bake.
   */
  make: (drawn?: boolean) => THREE.Group;
  far: () => THREE.BufferGeometry;
  /** Where her burgee flies (model frame), or none (no mast, or not a club's yacht). */
  top?: { y: number; z: number };
  /** How pale her topsides are (0 black … 1 white), for her reflection (skirt.ts). */
  tone: number;
}

const DARK_SPAR = 0x8a6a3e;
const BLACK = 0x1c1d1f;
const RED_BOTTOM = 0x7a2a20;
const GREEN_BOTTOM = 0x3b5d3a;
const WHITE = 0xeeece4;
const yachtFar = (hull: number, top: number, cover: number, o: { tender?: number; house?: number; mizzen?: [number, number]; deck?: number } = {}): FarPlan => ({
  hull, deck: o.deck ?? BUFF_DECK, free: 0.8, beam: 2.9,
  houses: [[-0.2, 3.4, 0.5, 1.9, o.house ?? MAHOGANY]],
  masts: [[-1.4, top], ...(o.mizzen ? [o.mizzen] : [])],
  cover: [-1.3, 2.8, 1.35, cover],
  tender: o.tender,
});
const launchFar = (hull: number, house: number, tender?: number): FarPlan => ({ hull, deck: BUFF_DECK, free: 1.0, beam: 3.0, houses: [[-1.4, 3.8, 1.15, 2.3, house]], masts: [[-2.2, 3.5]], tender });
// Gull Britannia: (flotilla) exported for the crabbers alongside the patrol vessels.
export const crabberFar = (hull: number, house: number): FarPlan => ({ hull, deck: 0x6b5a48, free: 1.1, beam: 3.4, houses: [[2.2, 1.6, 1.75, 1.7, house], [-1.0, 0.8, 1.0, 1.4, 0x5a4a35]], masts: [[4.2, 5.4], [-3, 4.8]] });

const MAKERS: Record<string, Omit<Variant1967, keyof BoatType>> = {
  'cutter-black': { make: (drawn) => cutter({ topsides: BLACK, bottom: RED_BOTTOM, cover: COVER_BUFF, tender: 0x8a5a32, top: 12.2 }, drawn), far: () => farGeometry(yachtFar(BLACK, 12.2, COVER_BUFF, { tender: 0x8a5a32 })), top: { y: 12.2, z: -1.4 }, tone: 0 },
  'cutter-green': { make: (drawn) => cutter({ topsides: 0x23402e, bottom: RED_BOTTOM, cover: COVER_BUFF, top: 11.4, spar: DARK_SPAR }, drawn), far: () => farGeometry(yachtFar(0x23402e, 11.4, COVER_BUFF)), top: { y: 11.4, z: -1.4 }, tone: 0.1 },
  'cutter-white': { make: (drawn) => cutter({ topsides: WHITE, bottom: RED_BOTTOM, cover: COVER_GREEN, tender: 0x8a5a32, top: 12.6 }, drawn), far: () => farGeometry(yachtFar(WHITE, 12.6, COVER_GREEN, { tender: 0x8a5a32 })), top: { y: 12.6, z: -1.4 }, tone: 1 },
  'sloop-blue': { make: (drawn) => sloop({ topsides: 0x1f3550, bottom: GREEN_BOTTOM, cover: COVER_BUFF, roof: 0, top: 12.8 }, drawn), far: () => farGeometry(yachtFar(0x1f3550, 12.8, COVER_BUFF)), top: { y: 12.8, z: -1.4 }, tone: 0.1 },
  'sloop-varnish': { make: (drawn) => sloop({ topsides: 0x8a5a32, bottom: RED_BOTTOM, cover: 0xa58a5c, roof: 1, tender: WHITE, top: 11.8 }, drawn), far: () => farGeometry(yachtFar(0x8a5a32, 11.8, 0xa58a5c, { tender: WHITE, house: WHITE })), top: { y: 11.8, z: -1.4 }, tone: 0.45 },
  'sloop-grey': { make: (drawn) => sloop({ topsides: 0x8c9096, bottom: RED_BOTTOM, cover: COVER_GREEN, roof: 0, top: 12.3, spar: DARK_SPAR }, drawn), far: () => farGeometry(yachtFar(0x8c9096, 12.3, COVER_GREEN)), top: { y: 12.3, z: -1.4 }, tone: 0.55 },
  'yawl-cream': { make: (drawn) => cutter({ topsides: 0xd8cfb0, bottom: GREEN_BOTTOM, cover: 0xa0522d, top: 11.6, mizzen: { at: 0.4, top: 6.4 } }, drawn), far: () => farGeometry(yachtFar(0xd8cfb0, 11.6, 0xa0522d, { mizzen: [4, 6.4] })), top: { y: 11.6, z: -1.4 }, tone: 0.8 },
  'ketch-red': { make: (drawn) => cutter({ topsides: 0x6b2e22, bottom: BLACK, cover: COVER_BUFF, top: 10.8, spar: DARK_SPAR, deck: 0xa8946c, mizzen: { at: 0.26, top: 8.2 } }, drawn), far: () => farGeometry(yachtFar(0x6b2e22, 10.8, COVER_BUFF, { mizzen: [2.6, 8.2], deck: 0xa8946c })), top: { y: 10.8, z: -1.4 }, tone: 0.2 },
  'sloop-white': { make: (drawn) => sloop({ topsides: WHITE, bottom: RED_BOTTOM, cover: COVER_BUFF, roof: 0, top: 12.5 }, drawn), far: () => farGeometry(yachtFar(WHITE, 12.5, COVER_BUFF)), top: { y: 12.5, z: -1.4 }, tone: 1 },
  'launch-varnish': { make: (drawn) => launch(0x8a5a32, WHITE, MAHOGANY, drawn), far: () => farGeometry(launchFar(0x8a5a32, MAHOGANY, WHITE)), tone: 0.45 },
  'launch-green': { make: (drawn) => launch(0x2c4a36, undefined, 0xe9e4d6, drawn), far: () => farGeometry(launchFar(0x2c4a36, 0xe9e4d6)), tone: 0.2 },
  'motor-sailer': { make: () => motorSailer(0xd8cfb0), far: () => farGeometry({ hull: 0xd8cfb0, deck: BUFF_DECK, free: 1.0, beam: 3.2, houses: [[0.2, 2.6, 1.55, 2.3, MAHOGANY]], masts: [[-2.2, 8.2]], cover: [-2.1, 0.9, 1.4, 0xa0522d] }), tone: 0.8 },
  'crabber-blue': { make: () => crabber(0x2f4a6b, WHITE), far: () => farGeometry(crabberFar(0x2f4a6b, WHITE)), tone: 0.15 },
  'crabber-red': { make: () => crabber(0x7a2424, WHITE), far: () => farGeometry(crabberFar(0x7a2424, WHITE)), tone: 0.2 },
  'crabber-green': { make: () => crabber(0x3b5d3a, 0xd8c9a0), far: () => farGeometry(crabberFar(0x3b5d3a, 0xd8c9a0)), tone: 0.2 },
  'dinghy-varnish': { make: (drawn) => dinghyAlone(0x9a6a3a, 0x8a6a48, drawn), far: () => farGeometry({ hull: 0x9a6a3a, deck: 0x8a6a48, inside: 0x6b5238, free: 1.3, beam: 4.2 }), tone: 0.45 },
  'dinghy-white': { make: (drawn) => dinghyAlone(WHITE, 0x9a7a52, drawn), far: () => farGeometry({ hull: WHITE, deck: 0x9a7a52, inside: 0x7a5e40, free: 1.3, beam: 4.2 }), tone: 0.9 },
  'dayboat-blue': { make: () => dayboat(0x2a4466), far: () => farGeometry({ hull: 0x2a4466, deck: 0x6b5238, inside: 0x8a7458, free: 1.2, beam: 3.6, houses: [[-2.6, 3, 0.95, 2.2, WHITE], [0.5, 1.4, 0.7, 1.2, MAHOGANY]] }), tone: 0.15 },
  'pinnace-grey': { make: () => greyLaunch(), far: () => farGeometry({ hull: 0x7d8488, deck: 0x5d5e58, free: 0.95, beam: 2.9, houses: [[-1.5, 3.4, 1.2, 2.1, 0x9aa1a4], [2.2, 3, 1.6, 2.2, 0x3d4547]], masts: [[-2, 3.2]] }), tone: 0.5 },
  'garrison-launch': { make: (drawn) => greyLaunch('07', drawn), far: () => farGeometry({ hull: 0x6a7276, deck: 0x5d5e58, free: 0.95, beam: 2.9, houses: [[-1.5, 3.4, 1.2, 2.1, 0x8b9396], [2.2, 3, 1.6, 2.2, 0x3a3f36], [4.6, 0.6, 1.7, 0.1, 0xf2efe6]], masts: [[-2, 3.2]] }), tone: 0.45 },
  requisitioned: { make: (drawn) => sloop({ topsides: 0xe8e4d6, bottom: RED_BOTTOM, cover: 0x5a5e4a, roof: 1, top: 12.4, requisitioned: '12' }, drawn), far: () => farGeometry(yachtFar(0xe8e4d6, 12.4, 0x5a5e4a, { house: WHITE })), tone: 0.9 },
};

/** The types as drawn, in FLEET_67's order (the bake's shapes and the drawing take the same index). */
export const VARIANTS_1967: readonly Variant1967[] = FLEET_67.map((t) => {
  const m = MAKERS[t.id];
  if (!m) throw new Error(`no drawing for the boat type ${t.id}`);
  return { ...t, ...m };
});

/** A burgee on its stick at the masthead: a small triangular pennant flying downwind (a windex is of today). */
export function burgeeGeometry(): THREE.BufferGeometry {
  const stick = new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4).translate(0, 0.25, 0).toNonIndexed();
  const flag = new THREE.BufferGeometry();
  // Hoist on the stick, the fly downwind (+z of the vane's frame, as the windex's tail).
  flag.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 0, 0.3, 0, 0, 0.42, 0.45], 3));
  flag.computeVertexNormals();
  const pos = [...(stick.getAttribute('position').array as Float32Array), ...(flag.getAttribute('position').array as Float32Array)];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
