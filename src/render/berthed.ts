import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, place } from './vessels';
import { flagDroop, vaneYaw, windexGeometry } from './vane';
import { flagSwing, trueWindAt, type WindAt } from './flagMotion';
// Gull Britannia: the moored fleet of June 1967 (src/render/afloat/fleet1967.ts).
import { VARIANTS_1967, burgeeGeometry, ensignGeometry, type EnsignAt, type MooredDeck } from './afloat/fleet1967';
import { DECK_NEAR_M } from './afloat/moorDecks'; // Gull Britannia: (craft3) the decks' gear, close to
import { berthType } from '../gull/game/fleet67'; // Gull Britannia (agent afloat2): the berths' pick, as the bake's
// Gull Britannia (agent water2): where each hull meets the water (src/render/afloat/skirt.ts).
import { ContactSkirts } from './afloat/skirt';

/**
 * Boats lying still: in the marinas, alongside the river's pontoons and on the trot moorings. Hundreds of
 * them, so a few reduced-detail models - sloops with their sails furled and covered, motor cruisers - each
 * drawn as one instanced mesh per material and scaled to each boat's length. Near the camera, the detailed
 * models; further off, a plain hull with a mast or a cabin. Visual only; colours and models are estimates (E).
 */

export interface BoatSlot {
  n: number;
  e: number;
  heading: number;
  length: number;
  kind: 'yacht' | 'motor';
  /** Picks the model variant (hull and cover colours). */
  seed: number;
  visible: boolean;
  /** Gull Britannia (agent afloat2): the variant itself (a mooring's planned boat, src/gull/game/fleet67.ts), not by seed. */
  variant?: number;
}

/** Gull Britannia (agent afloat2): a variant as drawn: near model, far-off model, masthead (for the vane), tone. */
interface Drawn {
  kind: 'yacht' | 'motor';
  make: (drawn?: boolean) => THREE.Group;
  far: () => THREE.BufferGeometry;
  top?: { y: number; z: number };
  tone?: number;
}

/** Gull Britannia (agent water2): how far off (m) a moored boat's contact with the water is drawn. */
const SKIRT_RANGE = 700;

/** All models are built 10 m long and scaled. */
const REF = 10;
/** How often the vanes read the wind (s). */
const VANE_READ_S = 0.1;
const ENSIGN_SCRATCH = { fall: new THREE.Matrix4(), scale: new THREE.Vector3() };
const VANE_SCRATCH = { q: new THREE.Quaternion(), p: new THREE.Vector3(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0), one: new THREE.Vector3(1, 1, 1) };

/** The sloop's mast top (model frame): its wind vane stands here. */
const MAST_TOP = { y: 13.5, z: -0.06 * REF - 0.4 * REF * 0.12 };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A cruising sloop at her berth: `canvas` is her sail cover and sprayhood (navy, burgundy, grey, green...). */
function yachtVariant(topsides: number, boot: number, cover: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.3;
  const h = hull(kit, {
    length: L, beam, freeboard: 1.0, draft: 0.5, sheerBow: 0.18, stemRake: 0.35, entry: 0.45, transom: 0.85, transomRake: -0.35, flare: 0.06,
    deadrise: 0.35, colours: { bottom: 0x1f2a36, boot, topsides, deck: 0xe9e6dc }, stations: 14, sections: 6,
  });
  const cz = -0.06 * L;
  const cl = 0.4 * L;
  const cy = h.deck(cz) - 0.03;
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 1.1, height: 0.55, rFront: 0.9, rBack: 0.15, rake: 0.3, tumble: 0.15, colour: 0xffffff, windows: [0.35, 0.72], noBackWindows: true, corner: 2 });
  // Sprayhood folded down, the mast, boom with the mainsail under its cover, furled genoa on the forestay.
  const mz = cz - cl * 0.12;
  const top = MAST_TOP.y;
  kit.add(new THREE.CylinderGeometry(0.07, 0.09, top - cy, 6), VMAT.paint, 0xc8ccd0, place(0, (top + cy) / 2, mz));
  const stem = V(0, h.sheer(-L / 2 + 0.2) + 0.05, -L / 2 + 0.25);
  const head = V(0, top - 0.3, mz);
  const fl = stem.distanceTo(head);
  kit.add(new THREE.CylinderGeometry(0.02, 0.07, fl * 0.92, 5), VMAT.canvas, 0xe8e6de, new THREE.Matrix4().compose(stem.clone().lerp(head, 0.48), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), head.clone().sub(stem).normalize()), V(1, 1, 1)));
  kit.rod(V(0, h.sheer(L / 2) + 0.05, L / 2 - 0.1), V(0, top, mz + 0.05), 0.012, VMAT.paint, 0x9aa0a6, 3);
  for (const s of [-1, 1]) kit.rod(V(s * (h.half(mz) - 0.08), h.sheer(mz), mz + 0.2), V(0, top - 0.4, mz), 0.012, VMAT.paint, 0x9aa0a6, 3);
  const boomY = cy + 1.15;
  kit.add(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 5), VMAT.paint, 0xc8ccd0, place(0, boomY, mz + 2.1, 0, Math.PI / 2));
  kit.add(new THREE.CapsuleGeometry(0.22, 3.6, 2, 6).scale(0.9, 1, 1.2), VMAT.canvas, cover, place(0, boomY + 0.25, mz + 2.0, 0, Math.PI / 2));
  // Sprayhood over the companionway, aft of the coachroof, in the same canvas (as most cruisers in the marinas).
  const hz = cz + cl / 2 + 0.35;
  const hood = new THREE.CylinderGeometry(1.0, 1.0, 0.8, 8, 1, true, -Math.PI / 2, Math.PI);
  hood.rotateX(-Math.PI / 2);
  hood.scale(1, 0.75, 1);
  kit.add(hood, VMAT.canvas, cover, place(0, cy, hz));
  // Its front closed (the clear windows read dark from outside), the aft end open over the cockpit.
  const front = new THREE.CircleGeometry(1.0, 8, 0, Math.PI);
  front.scale(1, 0.75, 1);
  kit.add(front, VMAT.canvas, cover, place(0, cy, hz - 0.4));
  // Guard wires as a thin rail each side; fenders over the side.
  for (const s of [-1, 1]) {
    const wire = h.sheerLine(s, 0.1, 0.05, 0.97).map((p) => p.setY(p.y + 0.6));
    const pts = [0, 0.25, 0.5, 0.75, 1].map((f) => wire[Math.round(f * (wire.length - 1))]!);
    for (let k = 1; k < pts.length; k++) kit.rod(pts[k - 1]!, pts[k]!, 0.012, VMAT.paint, 0xb8bcc0, 3);
    for (const z of [-2, 0.5, 3]) kit.add(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 6), VMAT.paint, 0xf4f4f0, place(s * (h.half(z) + 0.1), h.sheer(z) - 0.35, z));
  }
  return kit.build('berthed-yacht');
}

function motorVariant(topsides: number, stripe: number, flybridge: boolean): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.6;
  const h = hull(kit, {
    length: L, beam, freeboard: 1.35, draft: 0.75, sheerBow: 0.3, sheerStern: -0.05, stemRake: 1.3, entry: 0.42, transom: 0.95, transomRake: 0.25,
    deadrise: 0.33, chine: true, flare: 0.14, colours: { bottom: 0x1f2a36, boot: 0x2b2e33, topsides, deck: 0xf4f3ef, stripe }, bootTop: 0.1, stripe: [0.75, 0.55],
    stations: 14, sections: 6,
  });
  const cz = -0.04 * L;
  const cl = 0.44 * L;
  const cy = h.deck(cz);
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 0.7, height: 1.15, rFront: 1.1, rBack: 0.2, rake: 1.0, tumble: 0.22, colour: 0xffffff, windows: [0.22, 0.9], front: [0.12, 0.96], noBackWindows: true, roof: { overhang: 0.06, thickness: 0.06 }, corner: 2 });
  if (flybridge) {
    // Flybridge on the cabin roof: helm console, windscreen, bimini.
    const fy = cy + 1.15 + 0.06;
    kit.box(beam - 1.1, 0.35, cl * 0.62, VMAT.paint, 0xffffff, 0, fy + 0.17, cz + cl * 0.12);
    kit.add(new THREE.BoxGeometry(beam - 1.2, 0.3, 0.04), VMAT.glass, undefined, place(0, fy + 0.5, cz - cl * 0.17, 0, -0.5));
    kit.box(beam - 1.0, 0.05, cl * 0.5, VMAT.canvas, 0x2b3a4a, 0, fy + 1.45, cz + cl * 0.15);
    for (const s of [-1, 1]) kit.rod(V(s * (beam / 2 - 0.6), fy + 0.35, cz + cl * 0.38), V(s * (beam / 2 - 0.6), fy + 1.45, cz + cl * 0.38), 0.025, VMAT.steel, undefined, 4);
  }
  kit.box(beam * 0.8, 0.08, 0.9, VMAT.paint, 0xb08a5a, 0, 0.35, L / 2 + 0.45);
  for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) kit.add(new THREE.CylinderGeometry(0.12, 0.12, 0.55, 6), VMAT.paint, 0xf4f4f0, place(s * (h.half(z) + 0.12), h.sheer(z) - 0.4, z));
  return kit.build('berthed-motor');
}

/** Far off: a plain hull (a boat-shaped prism) with a mast or a cabin, vertex-coloured, one mesh each. */
function farModel(kind: 'yacht' | 'motor'): THREE.BufferGeometry {
  const kit = new Kit();
  const L = REF;
  const B = kind === 'yacht' ? 1.65 : 1.8;
  const shape = new THREE.Shape([V(0, -L / 2, 0), V(B * 0.75, -L / 4, 0), V(B, 0, 0), V(B * 0.9, L / 2, 0), V(-B * 0.9, L / 2, 0), V(-B, 0, 0), V(-B * 0.75, -L / 4, 0)].map((p) => new THREE.Vector2(p.x, p.y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: kind === 'yacht' ? 1.0 : 1.35, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // (x, y = along, depth) -> (x, y = -depth .. 0, z = along)
  g.translate(0, kind === 'yacht' ? 1.0 : 1.35, 0);
  kit.add(g, VMAT.paint, 0xf2f1ec);
  if (kind === 'yacht') {
    kit.add(new THREE.BoxGeometry(1.8, 0.5, 4), VMAT.paint, 0xf6f5f0, place(0, 1.2, -0.6));
    kit.add(new THREE.CylinderGeometry(0.06, 0.08, 12.5, 4), VMAT.paint, 0xc8ccd0, place(0, 7.2, -1.1));
  } else {
    kit.add(new THREE.BoxGeometry(2.6, 1.2, 4.4), VMAT.paint, 0xf6f5f0, place(0, 1.9, -0.4));
  }
  const grp = kit.build('far');
  return (grp.children[0] as THREE.Mesh).geometry;
}

/**
 * The boats' looks, picked evenly by seed: mostly white hulls with coloured canvas, as in the owner's photographs
 * of the marinas (a navy or cream hull now and then). Colours are estimates (E).
 */
const VARIANTS: { kind: 'yacht' | 'motor'; make: () => THREE.Group; tone?: number }[] = [
  { kind: 'yacht', make: () => yachtVariant(0xffffff, 0x1b2a4a, 0x1f2c4a) },
  { kind: 'yacht', make: () => yachtVariant(0xffffff, 0x1b2a4a, 0x6e1f2a) },
  { kind: 'yacht', make: () => yachtVariant(0xfbfbf8, 0x8a1c1c, 0x8c9096) },
  { kind: 'yacht', make: () => yachtVariant(0xf2efe6, 0x2f5a3a, 0x2f5a3a) },
  { kind: 'yacht', make: () => yachtVariant(0xffffff, 0x24476e, 0x24476e) },
  { kind: 'yacht', make: () => yachtVariant(0x1b2a4a, 0xffffff, 0x1f2c4a) },
  { kind: 'motor', make: () => motorVariant(0xffffff, 0x2b2e33, true) },
  { kind: 'motor', make: () => motorVariant(0xffffff, 0x24364e, false) },
  { kind: 'motor', make: () => motorVariant(0xfbfbf8, 0x8c9096, true) },
  { kind: 'motor', make: () => motorVariant(0x24364e, 0xffffff, false) },
];

export class BerthedFleet {
  readonly group = new THREE.Group();
  private readonly slots: BoatSlot[] = [];
  /**
   * Gull Britannia (agent afloat2): every variant's near model and far-off model drawn in one BatchedMesh per material
   * (src/render/batch.ts's way): a draw call per material however many variants are in view, each boat placed and
   * culled on her own. Per variant: [batch, geometry] of each near part, and of her far model.
   */
  private readonly batches: THREE.BatchedMesh[] = [];
  private readonly geos: { near: [number, number][]; far: [number, number]; deck?: [number, number] }[] = [];
  /** Per slot: her variant, her instances (near parts, far model), and how she is drawn now (0 not, 1 near, 2 far). */
  private readonly inst: ({ v: number; near: [number, number][]; far: [number, number]; state: 0 | 1 | 2; deck?: [number, number]; decked: boolean } | undefined)[] = [];
  /** The sloops' masthead vanes (near ones only), pointing into the wind. */
  private readonly vanes: THREE.InstancedMesh;
  private readonly lastCam = new THREE.Vector3(Infinity, 0, 0);
  private dirty = true;
  private windFrom = 0;
  /** The vanes drawn now: each one's masthead (world) and where its boat lies (local n, e). */
  private vaneTops: { x: number; y: number; z: number; n: number; e: number }[] = [];
  /** Each vane's wind (where it comes from, rad; speed, m/s), read at most every VANE_READ_S. */
  private vaneWind: { fromDir: number; speed: number }[] = [];
  private vaneReadAt = -Infinity;
  /**
   * Gull Britannia (the lead, for the owner, 14 December 2026: "all flags and ensigns … change direction with the
   * wind"): the 1967 boats' ensigns, flown from the staff at each stern in the wind where she lies (near boats only,
   * as the vanes): the harbour's red flag [0] and the garrison's white ensign [1], an instanced cloth each
   * (fleet1967.ts ensignGeometry). Where each variant's staff is (her model's frame), and the ensigns drawn now.
   */
  private readonly ensigns: THREE.InstancedMesh[] = [];
  private readonly ensignAt: (EnsignAt | undefined)[] = [];
  private flown: { x: number; y: number; z: number; n: number; e: number; k: number; naval: boolean }[] = [];
  private flownWind: { fromDir: number; speed: number }[] = [];
  /** Gull Britannia: the variants drawn (today's or 1967's). */
  private readonly variants: readonly Drawn[];
  private readonly era?: '1967';
  /** Gull Britannia (agent water2): each boat's contact with the water, one draw call, out to SKIRT_RANGE. */
  private readonly skirts: ContactSkirts;

  /**
   * @param capacity most boats at once; `nearRange` (m): detailed models within it (fewer on a software
   * renderer), plain ones out to `farRange`.
   */
  constructor(private readonly capacity: number, private readonly nearRange = 420, private readonly farRange = 3000, era?: '1967') {
    this.group.name = 'berthed-boats';
    this.era = era;
    // Gull Britannia: in 1967 the period's wooden boats, a burgee at the masthead instead of a windex.
    this.variants = era === '1967' ? VARIANTS_1967 : VARIANTS.map((v) => ({ ...v, far: () => farModel(v.kind), top: v.kind === 'yacht' ? MAST_TOP : undefined }));
    // Every variant's parts by material, then one batch per material.
    const byMat = new Map<THREE.Material, { geo: THREE.BufferGeometry; v: number; far: boolean; deck?: boolean }[]>();
    const put = (mat: THREE.Material, geo: THREE.BufferGeometry, v: number, far: boolean, deck = false) => {
      let list = byMat.get(mat);
      if (!list) byMat.set(mat, (list = []));
      list.push({ geo, v, far, deck });
    };
    this.variants.forEach((d, v) => {
      const model = d.make(true);
      this.ensignAt[v] = model.userData.ensign as EnsignAt | undefined;
      for (const c of model.children) {
        const m = c as THREE.Mesh;
        put(m.material as THREE.Material, m.geometry, v, false);
      }
      put(VMAT.paint, d.far(), v, true);
      // Gull Britannia: (craft3) her deck's gear, a third instance in the paint's batch: no draw more.
      const deck = model.userData.deck as MooredDeck | undefined;
      if (deck) put(VMAT.paint, deck(), v, false, true);
      this.geos.push({ near: [], far: [-1, -1] });
    });
    for (const [mat, list] of byMat) {
      // A batch's geometries must agree: all indexed or none, the same attributes.
      const names = Object.keys(list[0]!.geo.attributes).filter((n) => list.every((x) => x.geo.getAttribute(n)));
      const geos = list.map((x) => {
        let g = x.geo.index ? x.geo.toNonIndexed() : x.geo;
        if (Object.keys(g.attributes).some((n) => !names.includes(n))) {
          g = g.clone();
          for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
        }
        return g;
      });
      const verts = geos.reduce((t, g) => t + g.getAttribute('position').count, 0);
      // Each boat draws one of her variant's geometries on this material near, or her far model.
      const batch = new THREE.BatchedMesh(capacity * (1 + (list.some((x) => x.far) ? 1 : 0) + (list.some((x) => x.deck) ? 1 : 0)), verts, 0, mat);
      batch.name = `berthed-${this.batches.length}`;
      batch.frustumCulled = false;
      batch.sortObjects = false;
      // No shadows on them (owner review, 1 Nov 2026: on the owner's graphics card the detailed boats' painted hulls,
      // which took shadows, drew black, while the far-off ones drew white).
      batch.receiveShadow = false;
      const b = this.batches.length;
      geos.forEach((g, k) => {
        const id = batch.addGeometry(g);
        const x = list[k]!;
        if (x.far) this.geos[x.v]!.far = [b, id];
        else if (x.deck) this.geos[x.v]!.deck = [b, id];
        else this.geos[x.v]!.near.push([b, id]);
      });
      this.batches.push(batch);
      this.group.add(batch);
    }
    this.vanes = new THREE.InstancedMesh(era === '1967' ? burgeeGeometry() : windexGeometry(), new THREE.MeshStandardMaterial({ color: era === '1967' ? 0xa3202a : 0x1a1a1a, roughness: 0.6, side: THREE.DoubleSide }), capacity);
    this.vanes.count = 0;
    this.vanes.frustumCulled = false;
    this.vanes.name = 'berthed-vanes';
    this.group.add(this.vanes);
    if (era === '1967') {
      // Cloth: matt, both faces in the geometry, no shadow cast or taken (a third of a metre of flag).
      const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
      for (const naval of [false, true]) {
        const mesh = new THREE.InstancedMesh(ensignGeometry(naval), cloth, capacity);
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.name = naval ? 'berthed-ensigns-naval' : 'berthed-ensigns';
        this.ensigns.push(mesh);
        this.group.add(mesh);
      }
    }
    this.skirts = new ContactSkirts(capacity, 'berthed-skirts');
    this.group.add(this.skirts.mesh);
  }

  /** The variant a slot draws: her own, or by kind and seed (the berths; the bake picks the same: heightCapture.ts). */
  private variantOf(s: BoatSlot): number {
    if (s.variant !== undefined && s.variant < this.variants.length) return s.variant;
    if (this.era === '1967') return berthType(s.kind, s.seed);
    const list = this.variants.flatMap((v, i) => (v.kind === s.kind ? [i] : []));
    return list[s.seed % list.length]!;
  }

  /** Slot i's instances for variant v (made, or remade when her variant changes), all hidden. */
  private instancesFor(i: number, v: number): NonNullable<BerthedFleet['inst'][number]> {
    const o = this.inst[i];
    if (o && o.v === v) return o;
    if (o) for (const [b, id] of [...o.near, o.far, ...(o.deck ? [o.deck] : [])]) this.batches[b]!.deleteInstance(id);
    const g = this.geos[v]!;
    const add = ([b, geo]: [number, number]): [number, number] => {
      const batch = this.batches[b]!;
      const id = batch.addInstance(geo);
      batch.setVisibleAt(id, false);
      return [b, id];
    };
    const n = { v, near: g.near.map(add), far: add(g.far), state: 0 as const, deck: g.deck && add(g.deck), decked: false };
    this.inst[i] = n;
    return n;
  }

  /** Where the wind comes from (rad, compass); the vanes follow it in steps of a few degrees. */
  setWind(fromDir: number): void {
    const d = Math.abs(Math.atan2(Math.sin(fromDir - this.windFrom), Math.cos(fromDir - this.windFrom)));
    if (d < (3 * Math.PI) / 180) return;
    this.windFrom = fromDir;
    this.dirty = true;
  }

  /** Set (or add) slot i; drawn on the next update. */
  set(i: number, s: BoatSlot): void {
    if (i >= this.capacity) return;
    const o = this.slots[i];
    if (o && o.n === s.n && o.e === s.e && o.heading === s.heading && o.visible === s.visible && o.length === s.length && o.variant === s.variant) return;
    this.slots[i] = { ...s };
    this.dirty = true;
  }

  setVisible(i: number, visible: boolean): void {
    const o = this.slots[i];
    if (o && o.visible !== visible) {
      o.visible = visible;
      this.dirty = true;
    }
  }

  /** Gull Britannia: (solids) every slot as set (moorings first, then the berths), for the boats' solid shapes. */
  get slotsNow(): readonly BoatSlot[] {
    return this.slots;
  }

  get size(): number {
    return this.slots.length;
  }

  /**
   * Assign boats to detailed or plain models by distance from the camera (when it has moved or boats changed). Gull
   * Britannia (agent afloat2): a boat that has moved (the moorings' movers swing every step) is placed again in the
   * same frame: `set` marks the fleet dirty, so nothing is drawn from an old pose.
   */
  update(camera: THREE.Camera): void {
    const cam = camera.position;
    if (!this.dirty && cam.distanceTo(this.lastCam) < 15) return;
    this.dirty = false;
    this.lastCam.copy(cam);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    let vaneCount = 0;
    const tops: typeof this.vaneTops = [];
    const flown: typeof this.flown = [];
    const qv = new THREE.Quaternion().setFromAxisAngle(up, vaneYaw(this.windFrom));
    const top = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    const mv = new THREE.Matrix4();
    const r2 = this.nearRange * this.nearRange;
    const f2 = this.farRange * this.farRange;
    const s2 = SKIRT_RANGE * SKIRT_RANGE;
    const ms = new THREE.Matrix4();
    this.skirts.begin();
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s) continue;
      const it = this.instancesFor(i, this.variantOf(s));
      // Ground plane distance (the camera's own group offsets do not matter at this scale).
      const dx = s.e - cam.x;
      const dz = -s.n - cam.z;
      const d2 = dx * dx + dz * dz;
      const state: 0 | 1 | 2 = !s.visible || d2 > f2 ? 0 : d2 < r2 ? 1 : 2;
      if (state !== it.state) {
        for (const [b, id] of it.near) this.batches[b]!.setVisibleAt(id, state === 1);
        this.batches[it.far[0]]!.setVisibleAt(it.far[1], state === 2);
        it.state = state;
      }
      // Gull Britannia: (craft3) her deck's gear, to a gull that has come down among them.
      const decked = state === 1 && d2 < DECK_NEAR_M * DECK_NEAR_M;
      if (it.deck && decked !== it.decked) {
        this.batches[it.deck[0]]!.setVisibleAt(it.deck[1], decked);
        it.decked = decked;
      }
      if (state === 0) continue;
      q.setFromAxisAngle(up, -s.heading);
      pos.set(s.e, 0, -s.n);
      const k = s.length / REF;
      scl.set(k, k, k);
      m.compose(pos, q, scl);
      const d = this.variants[it.v]!;
      // Gull Britannia (agent water2): her contact with the water, in the tone of her topsides.
      if (d2 < s2) this.skirts.add(ms.compose(pos, q, one), s.length * 0.86, s.length * (s.kind === 'yacht' ? 0.29 : 0.31), d.tone ?? 0.7);
      if (state === 1) {
        for (const [b, id] of it.near) this.batches[b]!.setMatrixAt(id, m);
        if (it.deck && decked) this.batches[it.deck[0]]!.setMatrixAt(it.deck[1], m);
        if (d.top) {
          top.set(0, d.top.y, d.top.z).applyMatrix4(m);
          this.vanes.setMatrixAt(vaneCount++, mv.compose(top, qv, one));
          tops.push({ x: top.x, y: top.y, z: top.z, n: s.n, e: s.e });
        }
        const en = this.ensignAt[it.v];
        if (en && this.ensigns.length) {
          top.set(0, en.y, en.z).applyMatrix4(m);
          flown.push({ x: top.x, y: top.y, z: top.z, n: s.n, e: s.e, k: k * en.k, naval: en.naval });
        }
      } else this.batches[it.far[0]]!.setMatrixAt(it.far[1], m);
    }
    this.vanes.count = vaneCount;
    this.vanes.instanceMatrix.needsUpdate = true;
    this.skirts.finish();
    // The wind at each vane is read again when the vanes drawn change (not every frame a boat swings).
    if (tops.length !== this.vaneTops.length || flown.length !== this.flown.length) this.vaneReadAt = -Infinity;
    this.vaneTops = tops;
    this.flown = flown;
    this.flyEnsigns(0, 5);
  }

  /**
   * Turn each drawn vane into the true wind at its own boat (`windAt`, the simulation's wind field, read only),
   * hunting a little about it as the wind rises (none in a calm, less with reduced motion: flagMotion.ts). The wind
   * is read every VANE_READ_S; the hunting is drawn every frame. Without `windAt`, every vane reads `setWind`'s
   * wind at `speed` (m/s).
   */
  updateVanes(windAt: WindAt | undefined, speed: number, time: number): void {
    const tops = this.vaneTops;
    if (!tops.length && !this.flown.length) return;
    if (time - this.vaneReadAt >= VANE_READ_S || time < this.vaneReadAt || this.vaneWind.length !== tops.length || this.flownWind.length !== this.flown.length) {
      this.vaneReadAt = time;
      const fallback = { fromDir: this.windFrom, speed };
      this.vaneWind = tops.map((t) => trueWindAt(windAt, t.n, t.e, fallback));
      this.flownWind = this.flown.map((t) => trueWindAt(windAt, t.n, t.e, fallback));
    }
    this.flyEnsigns(time, speed);
    const q = VANE_SCRATCH.q;
    const p = VANE_SCRATCH.p;
    const m = VANE_SCRATCH.m;
    for (let i = 0; i < tops.length; i++) {
      const t = tops[i]!;
      const w = this.vaneWind[i]!;
      q.setFromAxisAngle(VANE_SCRATCH.up, vaneYaw(w.fromDir) + flagSwing(w.speed, time, t.e * 0.7 + t.n * 0.3, 0.07));
      this.vanes.setMatrixAt(i, m.compose(p.set(t.x, t.y, t.z), q, VANE_SCRATCH.one));
    }
    this.vanes.instanceMatrix.needsUpdate = true;
  }

  /**
   * Each drawn ensign in its wind: the hoist on the staff, the fly downwind and hunting a little about it, fallen by
   * its distance from the hoist as the wind drops (vane.ts flagDroop: limp in a calm). A boat lying still feels the
   * true wind. Before the wind has been read (a frame the fleet was placed in), each flies in `setWind`'s.
   */
  private flyEnsigns(time: number, speed: number): void {
    if (!this.ensigns.length) return;
    const count = [0, 0];
    const q = VANE_SCRATCH.q;
    const m = VANE_SCRATCH.m;
    const fall = ENSIGN_SCRATCH.fall;
    for (let i = 0; i < this.flown.length; i++) {
      const t = this.flown[i]!;
      const w = this.flownWind[i] ?? { fromDir: this.windFrom, speed };
      const d = flagDroop(w.speed);
      // Columns: the cloth's normal, the hoist (plumb), the fly (fallen by d).
      fall.set(1, 0, 0, 0, 0, 1, -Math.sin(d), 0, 0, 0, Math.cos(d), 0, 0, 0, 0, 1);
      q.setFromAxisAngle(VANE_SCRATCH.up, vaneYaw(w.fromDir) + flagSwing(w.speed, time, t.e * 0.7 + t.n * 0.3, 0.1));
      m.compose(VANE_SCRATCH.p.set(t.x, t.y, t.z), q, ENSIGN_SCRATCH.scale.setScalar(t.k)).multiply(fall);
      const which = t.naval ? 1 : 0;
      this.ensigns[which]!.setMatrixAt(count[which]!++, m);
    }
    this.ensigns.forEach((mesh, which) => {
      mesh.count = count[which]!;
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  /** How many ensigns are flying now (the red flag, the white ensign), for tests. */
  get ensignsFlying(): [number, number] {
    return [this.ensigns[0]?.count ?? 0, this.ensigns[1]?.count ?? 0];
  }

  /** Triangles a full detailed model has (for tests and budgets). */
  static trianglesPerVariant(): number[] {
    return VARIANTS.map((v) => {
      let t = 0;
      for (const c of v.make().children) {
        const g = (c as THREE.Mesh).geometry;
        t += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
      }
      return t;
    });
  }
}
