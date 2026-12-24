import * as THREE from 'three';
import { flagFlutter, flagSwing, type FlagWind } from '../flagMotion';
import { DECKCHAIR } from '../sitting';
import { Kit } from '../landmarks';
import { flagDroop, flagYaw } from '../vane';
import { bicycle } from '../period/cycles';
import { Kit as CycleKit, ROLE_COLOUR } from '../period/geom';
import { LISTED, type RoadLine } from '../period/street';
import { paintAtlas, type Slot } from './atlas';
import { COLUMN_CORNICE_R, COLUMN_R, KIOSK_D, KIOSK_EAVE, KIOSK_ROOF, KIOSK_W, planDressing, type Piece } from './plan';
import { FACES, faceById, type Face } from './texts';

/**
 * Gull Britannia: the set-dressing of June 1967 (docs/1967/dressing.md): the Kommandatura's paperwork, banners, flags,
 * empty sentry boxes and raised barriers; the borough's, the harbour's, the parish's and the railway's notices; chalk
 * boards, enamel plates, film bills, deckchairs, crab pots, milk on the step; a slogan on a roof for the gulls.
 *
 * Cost: one merged mesh of vertex-coloured geometry, one mesh of painted faces on one canvas atlas, both built once,
 * and the flags' cloth, moved each frame with the wind (reduced motion keeps their direction and cuts the flutter, as
 * the club's flags do). Two groups: `dressing` is drawing only and the collision bake skips it
 * (src/gull/view/heightCapture.ts); `dressing-solid` holds what a gull can stand on: the sentry boxes, the barriers,
 * the loudspeaker poles and the poles of the Kingswear welcome, which the bake keeps.
 */

export interface DressingInput {
  buildings: readonly { r: readonly (readonly [number, number])[]; b: number; t: number; n?: string | null; k?: number }[];
  roads: readonly RoadLine[];
  /** The ground (m ODN), and a road's surface where there is one. */
  ground: (e: number, n: number) => number;
  surfaceAt?: (e: number, n: number) => number | undefined;
  /** Gull Britannia (lead): on a parking apron (plan.ts PlanInput.apron): nothing of the dressing stands in a bay. */
  apron?: (e: number, n: number) => boolean;
  /** The lower preset: leave out the smallest clutter and the boxes' contents. */
  low?: boolean;
  /**
   * Gull Britannia (the lead, for the owner, 14 December 2026): flags flown from staffs drawn elsewhere (the towers':
   * src/render/landmarks67/churchPosts.ts towerCloths), each the top of its hoist (m ODN) and its size. They fly with
   * the garrison's own, in the wind where each is, on both presets.
   */
  cloths?: readonly { e: number; n: number; top: number; w: number; h: number }[];
}

export interface Dressing {
  /** Drawing only (the collision bake skips it). */
  group: THREE.Group;
  /** The sentry boxes, barriers, loudspeaker poles and gateway poles: solid, baked into the collision grids. */
  solid: THREE.Group;
  /** Each frame: fly the flags in the true wind where each one is, at `time` (s). */
  update(time: number, wind: (e: number, n: number) => FlagWind): void;
  stats: { pieces: number; faces: number; triangles: number; missed: number; atlas: number; solidTriangles: number };
  // handoff: (townsfolk) the pieces as placed, so the crowd sits in the deckchairs and stands clear of the rest.
  /**
   * The pieces as planned (kind, place, height and facing): all of them on every preset, whether or not the lower
   * preset draws them (`stats.pieces` counts the drawn). Gull Britannia: the people's plan reads these, and that plan
   * places the solid benches, so it must be given the same list on both presets (CLAUDE.md, "The street's solid
   * things"): with the drawn list, the lower preset's benches stood where the collision had none.
   */
  pieces: readonly Piece[];
}

/** What a gull can land on (src/gull/view/heightCapture.ts bakes it): built into `dressing-solid`. */
export const SOLID_KINDS: ReadonlySet<Piece['kind']> = new Set(['sentry', 'barrier', 'speaker', 'kiosk', 'column', 'sandbags', 'tower', 'gunpit', 'aerial']);

/**
 * Gull Britannia (agent ramparts, O-72): the gun pit's ring of sandbags (radius to the bags' middle, courses, the
 * gap at its back in radians either side) and the signals cabin (width along x, depth, height) with its mast beside it.
 */
export const GUNPIT = { r: 2.5, courses: 3, bag: 0.22, gap: 0.45 };
export const SIGNALS = { w: 2.4, d: 1.8, h: 2.1, mastX: 2.1 };

/** Gull Britannia (agent garrison): the watchtower: its legs' spread, its platform's height, its roof's top (m). */
export const TOWER = { half: 1.25, deck: 4.2, roof: 6.5, staff: 3.2 };

/**
 * Gull Britannia (agent garrison): the thin uprights of a piece that the bake cannot see (the dressing is drawing
 * only, its solid part baked whole), as posts in the piece's own frame: [x, z, from, to (m above its foot), radius].
 * src/gull/view/heightCapture.ts gatherPosts gives them to the world.
 */
export function piecePosts(p: Pick<Piece, 'kind' | 'v'>): [number, number, number, number, number][] {
  if (p.kind === 'tower') return [[TOWER.half - 0.25, TOWER.half - 0.25, TOWER.roof - 0.1, TOWER.roof + TOWER.staff, 0.06]];
  if (p.kind === 'staff') return [[0, 0, 0, p.v ?? 9, 0.08]];
  if (p.kind === 'aerial') return [[SIGNALS.mastX, 0, 0, p.v ?? 15, 0.07]];
  return [];
}

const C = {
  red: 0xb8281c,
  white: 0xf2efe8,
  brass: 0xd8b44a,
  iron: 0x23262a,
  green: 0x2a3b30,
  wood: 0x6e5236,
  woodLight: 0x9a7a52,
  grey: 0x6f757a,
  pole: 0xe6e3da,
  navy: 0x22324a,
  canvasBlue: 0x2a62c4,
  canvasGreen: 0x2f9a52,
  wicker: 0xb08a4e,
  rope: 0x8a1c14,
  bottle: 0xf4f4f0,
  cap: 0xb9bec2,
  coal: 0x2b2a28,
  sack: 0x3a352e,
  withy: 0x8a6a3a,
  net: 0x3d4a3a,
  buoy: 0xe0662a,
  paper: 0xe9e4d6,
  mug: 0xf0ede4,
};

const DEG = Math.PI / 180;

/** The sentry box: its width (m, square on plan), its walls' height and its flat lid's thickness. */
export const SENTRY_W = 1.1;
export const SENTRY_H = 2.3;
export const SENTRY_LID = 0.1;
/** The lid's top above the ground the box stands on (m), and its width: the perch. */
export const SENTRY_ROOF = SENTRY_H + SENTRY_LID;
export const SENTRY_ROOF_W = SENTRY_W + 0.36;

/** A placed face: its quad's four corners (world), in the order bottom-left, bottom-right, top-right, top-left as read. */
interface Quad {
  face: string;
  c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
}

/** A garrison flag's cloth: on a staff (free to turn with the wind), or hanging from a staff out of a wall. */
type Cloth =
  | { kind: 'free'; pivot: THREE.Vector3; w: number; h: number; phase: number; e: number; n: number }
  | { kind: 'wall'; m: THREE.Matrix4; a: number; t0: number; w: number; h: number; phase: number; e: number; n: number };

/** The cloth's grid: columns along the fly, rows down the hoist. */
const FLY_SEG = 8;
const HOIST_SEG = 3;

/**
 * The flags' cloth as one mesh on the atlas, moved on the CPU each frame like the club's flags
 * (src/render/flagMotion.ts): a flag on a staff flies downwind where it stands, drooping in a calm and swinging as it
 * flutters; one hanging from a wall staff only ripples. Reduced motion keeps the direction and cuts the flutter.
 */
class Flags {
  readonly mesh: THREE.Mesh;
  private readonly pos: THREE.BufferAttribute;
  private readonly v = new THREE.Vector3();

  constructor(readonly cloths: readonly Cloth[], slot: Slot | undefined, height: number, map: THREE.Texture | null) {
    const per = (FLY_SEG + 1) * (HOIST_SEG + 1);
    const pos = new Float32Array(cloths.length * per * 3);
    const uv = new Float32Array(cloths.length * per * 2);
    const index: number[] = [];
    let u0 = 0;
    let u1 = 0;
    let v0 = 0;
    let v1 = 0;
    if (slot) {
      u0 = (slot.x + 0.5) / 2048;
      u1 = (slot.x + slot.w - 0.5) / 2048;
      v1 = 1 - (slot.y + 0.5) / height;
      v0 = 1 - (slot.y + slot.h - 0.5) / height;
    }
    cloths.forEach((_, k) => {
      for (let j = 0; j <= HOIST_SEG; j++)
        for (let i = 0; i <= FLY_SEG; i++) {
          const q = k * per + j * (FLY_SEG + 1) + i;
          uv[q * 2] = u0 + ((u1 - u0) * i) / FLY_SEG;
          uv[q * 2 + 1] = v1 - ((v1 - v0) * j) / HOIST_SEG;
          if (i < FLY_SEG && j < HOIST_SEG) {
            const a = q;
            const b = q + 1;
            const c = q + FLY_SEG + 1;
            const d = c + 1;
            index.push(a, c, b, b, c, d);
          }
        }
    });
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(pos, 3);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(index);
    const mat = new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : C.red, side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.5 });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'dressing-flags';
    this.mesh.castShadow = true;
    // The cloth moves within a few metres of its staff: never culled by a stale bounding sphere.
    this.mesh.frustumCulled = false;
    this.update(0, () => ({ fromDir: (225 * Math.PI) / 180, speed: 5 }));
  }

  /** Fly each flag in the true wind where it is (`wind`: from rad, compass; speed m/s) at `time` (s). */
  update(time: number, wind: (e: number, n: number) => FlagWind): void {
    const per = (FLY_SEG + 1) * (HOIST_SEG + 1);
    this.cloths.forEach((c, k) => {
      const wd = wind(c.e, c.n);
      const { amp, freq } = flagFlutter(wd.speed);
      for (let j = 0; j <= HOIST_SEG; j++)
        for (let i = 0; i <= FLY_SEG; i++) {
          const f = i / FLY_SEG;
          const g = j / HOIST_SEG;
          const q = k * per + j * (FLY_SEG + 1) + i;
          if (c.kind === 'free') {
            const { yaw, aws } = flagYaw(wd.fromDir, wd.speed, 0, 0);
            const turn = yaw + flagSwing(aws, time, c.phase, 0.1);
            const droop = flagDroop(aws);
            const x = f * c.w;
            const y = -g * c.h;
            const wave = 0.2 * amp * f * Math.sin(f * 6 - time * freq * 2 * Math.PI + c.phase) + 0.07 * amp * f * Math.sin(f * 11 - time * freq * 2.9 + y * 3);
            // Drooped in the flag's plane, the ripple across it, then turned about the staff (+x turned by
            // rotation.y = a points along (cos a, -sin a) in x, z).
            const lx = x * Math.cos(droop);
            const ly = y - x * Math.sin(droop);
            this.v.set(lx * Math.cos(turn) + wave * Math.sin(turn), ly, -lx * Math.sin(turn) + wave * Math.cos(turn)).add(c.pivot);
          } else {
            // Hanging from the wall staff along its length: the lower edge sways most.
            const t = c.t0 + f * c.w;
            const sway = 0.25 * amp * g * Math.sin(f * 4 + g * 2 - time * freq * 2 * Math.PI + c.phase);
            this.v.set(sway, Math.sin(c.a) * t - g * c.h, -Math.cos(c.a) * t).applyMatrix4(c.m);
          }
          this.pos.setXYZ(q, this.v.x, this.v.y, this.v.z);
        }
    });
    this.pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

class Builder {
  kit = new Kit();
  readonly things = this.kit;
  readonly solidKit = new Kit();
  readonly quads: Quad[] = [];
  readonly cloths: Cloth[] = [];
  constructor(readonly low: boolean) {}

  /** The frame of a piece: local x to the right of its front, y up, -z out of its front. */
  frame(p: Piece, y = p.h): THREE.Matrix4 {
    return new THREE.Matrix4().compose(new THREE.Vector3(p.e, y, -p.n), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -p.yaw), new THREE.Vector3(1, 1, 1));
  }

  box(m: THREE.Matrix4, w: number, h: number, d: number, x: number, y: number, z: number, hex: number, rot?: THREE.Euler): void {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(rot));
    g.translate(x, y, z);
    this.kit.add(g, m, hex);
  }

  cyl(m: THREE.Matrix4, r0: number, r1: number, h: number, x: number, y: number, z: number, hex: number, seg = 6, rot?: THREE.Euler): void {
    const g = new THREE.CylinderGeometry(r1, r0, h, seg);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(rot));
    g.translate(x, y, z);
    this.kit.add(g, m, hex);
  }

  sphere(m: THREE.Matrix4, r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, hex: number, seg = 6, half = false): void {
    const g = new THREE.SphereGeometry(r, seg, Math.max(3, seg / 2), 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI).scale(sx, sy, sz).translate(x, y, z);
    this.kit.add(g, m, hex);
  }

  /** A face on the local plane z = `z`, facing -z (the front), centred at (x, y), w × h. Two-sided adds a mirrored back. */
  face(m: THREE.Matrix4, id: string, w: number, h: number, x: number, y: number, z: number, twoSided = false, back = 0): void {
    const corner = (cx: number, cy: number, cz: number) => new THREE.Vector3(cx, cy, cz).applyMatrix4(m);
    // Seen from the front (looking along +z), the reader's right is -x.
    this.quads.push({ face: id, c: [corner(x + w / 2, y - h / 2, z), corner(x - w / 2, y - h / 2, z), corner(x - w / 2, y + h / 2, z), corner(x + w / 2, y + h / 2, z)] });
    if (twoSided) this.quads.push({ face: id, c: [corner(x - w / 2, y - h / 2, z + back), corner(x + w / 2, y - h / 2, z + back), corner(x + w / 2, y + h / 2, z + back), corner(x - w / 2, y + h / 2, z + back)] });
  }

  /** A face on four world corners (bottom-left, bottom-right, top-right, top-left as read from its front). */
  faceAt(id: string, c: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], twoSided = false): void {
    this.quads.push({ face: id, c });
    if (twoSided) this.quads.push({ face: id, c: [c[1].clone(), c[0].clone(), c[3].clone(), c[2].clone()] });
  }

  /**
   * Gull Britannia: (waterside, O-41) a telephone kiosk's lettering (the kiosk is the street's: src/render/period/
   * furniture.ts `k6`): TELEPHONE on its four heads and, on Kingswear's by the Square, the garrison's card behind the
   * glazing bars of the side to the Square (D178). Drawing only.
   */
  kioskGlass(k: { e: number; n: number; yaw: number }, h: number): void {
    for (let side = 0; side < 4; side++) {
      const m = this.frame({ kind: 'poster', e: k.e, n: k.n, yaw: k.yaw + (side * Math.PI) / 2, h });
      const head = faceById('kiosk-head');
      this.face(m, head.id, 0.54, 0.09, 0, 2.14, -0.484);
      if (side === 0 && Math.hypot(k.e - KINGSWEAR_KIOSK[0], k.n - KINGSWEAR_KIOSK[1]) < 1) {
        const card = faceById('kiosk-card');
        this.face(m, card.id, card.w, card.h, 0, 1.524, -0.409);
      }
    }
  }

  // ------------------------------------------------------------------------------------------------ the pieces

  wallFace(p: Piece): void {
    const f = faceById(p.face!);
    const m = this.frame(p);
    if (p.kind === 'case') {
      // A green-painted notice case with a little hood: the order behind glass.
      this.box(m, f.w + 0.14, f.h + 0.14, 0.09, 0, 0, 0.035, C.green);
      this.box(m, f.w + 0.24, 0.05, 0.16, 0, f.h / 2 + 0.1, 0.0, C.green);
      this.face(m, f.id, f.w, f.h, 0, 0, -0.015);
    } else if (p.kind === 'enamel') {
      // Gull Britannia: (signs) this piece's frame is 6 cm off the wall: the plate, the board and the bill go back to it.
      this.box(m, f.w, f.h, 0.02, 0, 0, 0.05, 0xe9e6dc);
      this.face(m, f.id, f.w, f.h, 0, 0, 0.038);
    } else if (p.kind === 'wallboard') {
      this.box(m, f.w + 0.12, f.h + 0.12, 0.06, 0, 0, 0.03, 0x15171a);
      this.face(m, f.id, f.w, f.h, 0, 0, -0.002);
    } else {
      // A bill pasted on the wall.
      this.face(m, f.id, f.w, f.h, 0, 0, 0.04);
    }
  }

  banner(p: Piece): void {
    const f = faceById(p.face!);
    const m = this.frame(p);
    // A brass rod along the top with finials, the cloth hanging from it a hand off the wall.
    this.cyl(m, 0.04, 0.04, f.w + 0.3, 0, 0.02, 0.0, C.brass, 6, new THREE.Euler(0, 0, Math.PI / 2));
    for (const s of [-1, 1]) this.sphere(m, 0.08, 1, 1, 1, s * (f.w / 2 + 0.18), 0.02, 0, C.brass, 6);
    this.box(m, f.w, f.h, 0.02, 0, -f.h / 2, 0.02, 0x7d1a12);
    this.face(m, f.id, f.w, f.h, 0, -f.h / 2, 0.005);
  }

  gateway(p: Piece): void {
    const f = faceById(p.face!);
    const m = this.frame(p);
    const half = (p.v ?? f.w + 0.4) / 2;
    // High enough for a lorry to pass under.
    const bottom = 4.4;
    for (const s of [-1, 1]) {
      // The poles are solid (a perch); the cloth and its cords are drawing only.
      this.kit = this.solidKit;
      this.cyl(m, 0.07, 0.05, bottom + f.h + 0.8, s * half, (bottom + f.h + 0.8) / 2, 0, C.pole, 6);
      this.sphere(m, 0.09, 1, 1, 1, s * half, bottom + f.h + 0.85, 0, C.brass);
      this.kit = this.things;
      // The cords from the cloth's corners to the poles.
      this.box(m, half - f.w / 2, 0.02, 0.02, s * (f.w / 2 + (half - f.w / 2) / 2), bottom + f.h, 0, C.iron);
      this.box(m, half - f.w / 2, 0.02, 0.02, s * (f.w / 2 + (half - f.w / 2) / 2), bottom, 0, C.iron);
    }
    this.box(m, f.w, f.h, 0.02, 0, bottom + f.h / 2, 0, 0x7d1a12);
    this.face(m, f.id, f.w, f.h, 0, bottom + f.h / 2, -0.012, true, 0.024);
  }

  wallflag(p: Piece): void {
    const m = this.frame(p);
    // A staff out from the wall at 35° above the horizontal, the flag hanging from it.
    const L = 2.4;
    const a = 35 * DEG;
    this.cyl(m, 0.035, 0.03, L, 0, Math.sin(a) * (L / 2), -Math.cos(a) * (L / 2), C.pole, 6, new THREE.Euler(a - Math.PI / 2, 0, 0));
    this.box(m, 0.16, 0.24, 0.05, 0, 0, 0.0, C.iron);
    this.sphere(m, 0.06, 1, 1, 1, 0, Math.sin(a) * L, -Math.cos(a) * L, C.brass);
    // The cloth hangs from the staff along its length and ripples in the wind (Flags).
    this.cloths.push({ kind: 'wall', m, a, t0: 0.75, w: 1.5, h: 1.0, phase: p.e * 0.37 + p.n * 0.11, e: p.e, n: p.n });
  }

  flag(p: Piece, height = 6): void {
    const m = this.frame(p);
    this.cyl(m, 0.06, 0.04, height, 0, height / 2, 0, C.pole, 6);
    this.sphere(m, 0.08, 1, 1, 1, 0, height + 0.06, 0, C.brass);
    if (p.h < 10) this.cyl(m, 0.25, 0.25, 0.3, 0, 0.15, 0, 0x8d8d88, 8);
    // The flag flies downwind from the top of the staff (Flags).
    this.cloths.push({ kind: 'free', pivot: new THREE.Vector3(0, height - 0.15, 0).applyMatrix4(m), w: 1.8, h: 1.2, phase: p.e * 0.37 + p.n * 0.11, e: p.e, n: p.n });
  }

  board(p: Piece): void {
    const f = faceById(p.face!);
    const m = this.frame(p);
    const lift = f.h > 0.8 ? 0.9 : 1.1;
    for (const s of [-1, 1]) this.box(m, 0.08, lift + f.h + 0.15, 0.08, s * (f.w / 2 + 0.07), (lift + f.h + 0.15) / 2, 0, f.style === 'parish' ? C.wood : C.iron);
    this.box(m, f.w + 0.08, f.h + 0.08, 0.04, 0, lift + f.h / 2, 0, f.style === 'parish' ? C.wood : 0x2a2a2a);
    this.face(m, f.id, f.w, f.h, 0, lift + f.h / 2, -0.022, true, 0.044);
    if (f.style === 'parish') {
      // The parish board's little roof.
      this.box(m, f.w + 0.4, 0.05, 0.36, 0, lift + f.h + 0.2, 0, C.wood, new THREE.Euler(0.0, 0, 0));
    }
  }

  lowsign(p: Piece): void {
    const f = faceById(p.face!);
    const m = this.frame(p);
    // Gull Britannia: (signs) the stake stops under the board: it stood before the words on the back.
    this.box(m, 0.05, 0.3, 0.05, 0, 0.15, 0, C.iron);
    this.box(m, f.w + 0.04, f.h + 0.04, 0.03, 0, 0.3 + f.h / 2, 0.0, 0x1d1f22);
    this.face(m, f.id, f.w, f.h, 0, 0.3 + f.h / 2, -0.017, true, 0.034);
  }

  aboard(p: Piece): void {
    const f = faceById(p.face!);
    const m = this.frame(p);
    const tilt = 0.2;
    const H = f.h + 0.12;
    for (const s of [-1, 1]) {
      const rot = new THREE.Euler(-s * tilt, 0, 0);
      const zc = s * Math.sin(tilt) * (H / 2);
      this.box(m, f.w + 0.08, H, 0.03, 0, (Math.cos(tilt) * H) / 2, zc, C.wood, rot);
      // The face, on the outside of each leaf.
      const out = s * 0.017;
      const local = new THREE.Matrix4().makeTranslation(0, (Math.cos(tilt) * H) / 2, zc).multiply(new THREE.Matrix4().makeRotationX(-s * tilt)).multiply(new THREE.Matrix4().makeTranslation(0, 0, out));
      const mm = m.clone().multiply(local);
      if (s < 0) this.face(mm, f.id, f.w, f.h, 0, 0, 0);
      else this.face(mm.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)), f.id, f.w, f.h, 0, 0, 0);
    }
  }

  sentry(p: Piece): void {
    const m = this.frame(p);
    const W = SENTRY_W;
    const H = SENTRY_H;
    // Three walls of vertical slats in red and white, open to the front; a floor; a roof of two slopes.
    this.box(m, W + 0.1, 0.08, W + 0.1, 0, 0.04, 0, C.wood);
    const slat = W / 6;
    for (let i = 0; i < 6; i++) {
      const hex = i % 2 ? C.white : C.red;
      const x = -W / 2 + slat * (i + 0.5);
      this.box(m, slat, H, 0.05, x, H / 2, W / 2, hex);
      this.box(m, 0.05, H, slat, -W / 2, H / 2, -W / 2 + slat * (i + 0.5), hex);
      this.box(m, 0.05, H, slat, W / 2, H / 2, -W / 2 + slat * (i + 0.5), hex);
    }
    // A flat lid with a white fascia: a perch (it is in the solid group the collision bake keeps).
    this.box(m, W + 0.36, 0.1, W + 0.36, 0, H + SENTRY_LID / 2, 0, C.red);
    this.box(m, W + 0.38, 0.06, W + 0.38, 0, H + 0.03, 0, C.white);
    this.box(m, W + 0.1, 0.12, 0.08, 0, H - 0.06, -W / 2, C.white);
    // The card on the front post: PEREREV / AT TEA.
    this.box(m, 0.006, 0.4, 0.006, -W / 2 + 0.25, 1.95, -W / 2 - 0.04, C.iron);
    this.face(m, 'card-tea', 0.42, 0.3, -W / 2 + 0.25, 1.6, -W / 2 - 0.05, true, 0.01);
    // The checkpoint board on its post beside the box.
    this.box(m, 0.07, 2.0, 0.07, W / 2 + 0.75, 1.0, -0.2, C.iron);
    this.box(m, 1.14, 0.84, 0.03, W / 2 + 0.75, 1.75, -0.2, 0xf5f2ea);
    // Gull Britannia: (signs) the post is as thick as two boards, so it stood before the words on both sides: a face
    // board either side of it, 9 cm through in all (drawing only: the solid post and board are as they were).
    this.kit = this.things;
    this.box(m, 1.14, 0.84, 0.09, W / 2 + 0.75, 1.75, -0.2, 0xf5f2ea);
    this.kit = this.solidKit;
    this.face(m, 'checkpoint', 1.1, 0.8, W / 2 + 0.75, 1.75, -0.247, true, 0.094);
    if (!this.low) {
      // Inside: a shelf with a mug, a stool with the newspaper folded on it. Gull Britannia: drawing only (the box
      // is solid, and what is solid must be the same on both presets: the bicycle's wheels stand out past the roof).
      this.kit = this.things;
      this.box(m, W - 0.1, 0.03, 0.22, 0, 1.15, W / 2 - 0.14, C.woodLight);
      this.cyl(m, 0.045, 0.045, 0.1, 0.18, 1.22, W / 2 - 0.14, C.mug, 8);
      this.cyl(m, 0.047, 0.047, 0.012, 0.18, 1.265, W / 2 - 0.14, C.red, 8);
      this.box(m, 0.36, 0.45, 0.36, -0.2, 0.3, 0.12, C.woodLight);
      this.box(m, 0.3, 0.02, 0.4, -0.2, 0.535, 0.12, C.paper, new THREE.Euler(0, 0.3, 0));
      // Gull Britannia (agent ramparts): at the College (`v` 1) nobody leans a bicycle on the box under the
      // Commandant's windows; it also keeps the dressing under its triangles (a bicycle is some 3,000).
      if (p.v !== 1) this.bike(m, W / 2 + 0.08, 0, 0.1, Math.PI / 2, 0.18, true);
      this.kit = this.solidKit;
    }
  }

  /**
   * Gull Britannia (agent garrison): a sandbagged post. Three walls of bags in courses (the front to the road, with a
   * slit), open behind; at the corners the bags go up as pillars to a corrugated iron roof. All solid and broad: no
   * thin upright for the bake to miss. A perch, and a dry one.
   */
  sandbags(p: Piece): void {
    const m = this.frame(p);
    const W = 2.8;
    const D = 2.2;
    const bag = (x: number, y: number, z: number, along: 'x' | 'z', k: number) => {
      const hex = [0x8f8160, 0x857756, 0x9a8b68][k % 3]!;
      if (along === 'x') this.box(m, 0.56, 0.22, 0.34, x, y, z, hex);
      else this.box(m, 0.34, 0.22, 0.56, x, y, z, hex);
    };
    for (let c = 0; c < 5; c++) {
      const y = 0.11 + c * 0.22;
      const off = c % 2 ? 0.28 : 0;
      // The front, with a slit in the fourth course.
      for (let i = 0; i < 5; i++) {
        const x = -W / 2 + 0.28 + off + i * 0.56;
        if (x > W / 2 - 0.2 || (c === 3 && Math.abs(x) < 0.5)) continue;
        bag(x, y, -D / 2 + 0.17, 'x', i + c);
      }
      // The sides.
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bag(s * (W / 2 - 0.17), y, -D / 2 + 0.62 + (c % 2 ? 0.28 : 0) + i * 0.56, 'z', i + c + 1);
    }
    // Pillars of bags at the corners, up to the roof.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let c = 5; c < 8; c++) bag(sx * (W / 2 - 0.3), 0.11 + c * 0.22, sz * (D / 2 - 0.3), c % 2 ? 'x' : 'z', c);
    // The roof: a sheet of corrugated iron, ribbed, a little rusty, and two bags on it against the wind.
    const RY = 1.82;
    this.box(m, W + 0.3, 0.04, D + 0.3, 0, RY, 0, 0x6d6a62, new THREE.Euler(0.05, 0, 0));
    // (Solid: the same on both presets.)
    for (let i = 0; i < 9; i++) this.box(m, 0.05, 0.03, D + 0.3, -W / 2 - 0.1 + i * ((W + 0.2) / 8), RY + 0.03, 0, i % 3 ? 0x7a756a : 0x8a5a3a, new THREE.Euler(0.05, 0, 0));
    bag(-0.6, RY + 0.14, 0.2, 'x', 1);
    bag(0.7, RY + 0.14, -0.3, 'z', 2);
  }

  /** Gull Britannia (agent garrison): a knife rest: two crossed trestles, a beam, and barbed wire wound round (drawing only). */
  knife(p: Piece): void {
    const m = this.frame(p);
    const L = 3.0;
    for (const x of [-L / 2, L / 2]) {
      for (const s of [-1, 1]) this.box(m, 0.07, 1.45, 0.07, x, 0.6, 0, C.wood, new THREE.Euler(s * 0.75, 0, 0));
    }
    this.box(m, L + 0.2, 0.08, 0.08, 0, 0.62, 0, C.wood);
    if (!this.low) {
      // The wire: loops round the frame, dark and thin.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        this.box(m, L, 0.012, 0.012, 0, 0.62 + Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0x3a3a38);
      }
    }
  }

  /** Gull Britannia (agent garrison): the guard's tea: an urn on a trestle table, mugs, a tin of sugar (drawing only). */
  urn(p: Piece): void {
    const m = this.frame(p);
    this.box(m, 1.5, 0.04, 0.6, 0, 0.76, 0, C.woodLight);
    for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) this.box(m, 0.04, 0.8, 0.04, x, 0.38, s * 0.22, C.wood, new THREE.Euler(s * 0.18, 0, 0));
    this.cyl(m, 0.2, 0.22, 0.5, -0.3, 1.03, 0, 0x9aa0a2, 12);
    this.cyl(m, 0.08, 0.2, 0.1, -0.3, 1.33, 0, 0x9aa0a2, 12);
    this.box(m, 0.04, 0.04, 0.12, -0.3, 0.92, -0.24, C.brass);
    for (let i = 0; i < 4; i++) this.cyl(m, 0.045, 0.04, 0.1, 0.1 + i * 0.14, 0.83, -0.08 + (i % 2) * 0.12, C.mug, 8);
    this.cyl(m, 0.07, 0.07, 0.12, 0.6, 0.84, 0.12, C.red, 8);
  }

  /**
   * Gull Britannia (agent garrison, second sitting): a watchtower of 1967's garrisons: four timber legs braced across,
   * a plank platform at TOWER.deck with a hut of half walls and corner posts, a low-pitched roof of felt, a ladder up
   * the back, a searchlight on the front rail looking at nothing in particular, and the garrison's flag on a staff at
   * the roof's corner. Solid (the bake keeps it as one block, legs and all: the gull lands on its roof); the ladder,
   * the searchlight and the flag are drawing, the staff a post (piecePosts).
   */
  tower(p: Piece): void {
    const m = this.frame(p);
    const H = TOWER.half;
    const D = TOWER.deck;
    const wood = 0x5e4a34;
    const plank = 0x7a6448;
    for (const x of [-H, H]) for (const z of [-H, H]) this.box(m, 0.2, D, 0.2, x, D / 2, z, wood);
    // Braces: crossed on each side, below the platform.
    for (const [x, z, along] of [[0, -H, 'x'], [0, H, 'x'], [-H, 0, 'z'], [H, 0, 'z']] as const) {
      for (const s of [-1, 1]) {
        const len = Math.hypot(2 * H, D * 0.8);
        const a = Math.atan2(D * 0.8, 2 * H) * s;
        if (along === 'x') this.box(m, len, 0.1, 0.08, x, D * 0.45, z, wood, new THREE.Euler(0, 0, a));
        else this.box(m, 0.08, 0.1, len, x, D * 0.45, z, wood, new THREE.Euler(-a, 0, 0));
      }
    }
    // The platform, the hut's half walls (boards, painted the garrison's green), its corner posts, the roof.
    this.box(m, 2 * H + 0.5, 0.14, 2 * H + 0.5, 0, D, 0, plank);
    const W = 2 * H + 0.3;
    const wall = 1.05;
    // The half walls in boards painted the garrison's green, weathered unevenly (look3, review 4 U-9, decision D24:
    // they were red and white like a modern barrier; the stripes are left to the barrier poles). Colour only: the
    // tower's shape, and so the bake, is as it was.
    const slats = 6;
    const greens = [0x3e4a33, 0x48553a, 0x3a452f, 0x44503a, 0x3c4831, 0x4a563d];
    for (let i = 0; i < slats; i++) {
      const hex = greens[(i + Math.round(p.e)) % slats]!;
      const u = -W / 2 + (W / slats) * (i + 0.5);
      for (const s of [-1, 1]) {
        this.box(m, W / slats, wall, 0.08, u, D + wall / 2, s * (W / 2), hex);
        this.box(m, 0.08, wall, W / slats, s * (W / 2), D + wall / 2, u, hex);
      }
    }
    for (const x of [-W / 2, W / 2]) for (const z of [-W / 2, W / 2]) this.box(m, 0.12, TOWER.roof - D - 0.3, 0.12, x, (D + TOWER.roof - 0.3) / 2, z, wood);
    // A capping rail of bare timber round the hut under the window; the roof a shallow pyramid of tarred felt over a
    // fascia of the same green.
    for (const s of [-1, 1]) {
      this.box(m, W + 0.02, 0.14, 0.09, 0, D + wall - 0.1, s * (W / 2), plank);
      this.box(m, 0.09, 0.14, W + 0.02, s * (W / 2), D + wall - 0.1, 0, plank);
    }
    const roof = new THREE.ConeGeometry((W + 0.8) / Math.SQRT2, 0.5, 4, 1).rotateY(Math.PI / 4).translate(0, TOWER.roof - 0.25, 0);
    this.kit.add(roof, m, 0x34332f);
    this.box(m, W + 0.5, 0.06, W + 0.5, 0, TOWER.roof - 0.52, 0, 0x3a452f);
    this.kit = this.things;
    // The ladder up the back.
    for (const s of [-1, 1]) this.box(m, 0.06, D + 1.0, 0.06, s * 0.25, (D + 1.0) / 2 - 0.05, H + 0.45, wood, new THREE.Euler(-0.12, 0, 0));
    for (let i = 1; i < 12; i++) this.box(m, 0.5, 0.04, 0.04, 0, i * 0.4, H + 0.45 - i * 0.4 * 0.12 + 0.24, wood);
    // The searchlight on the front rail: a drum on a yoke, its glass pale.
    this.box(m, 0.08, 0.35, 0.08, 0.6, D + wall + 0.15, -W / 2, C.iron);
    this.cyl(m, 0.28, 0.28, 0.5, 0.6, D + wall + 0.55, -W / 2 - 0.1, 0x3d4640, 12, new THREE.Euler(Math.PI / 2, 0, 0));
    this.cyl(m, 0.25, 0.25, 0.02, 0.6, D + wall + 0.55, -W / 2 - 0.36, 0xf4f0d8, 12, new THREE.Euler(Math.PI / 2, 0, 0));
    // The garrison's flag on its staff at the roof's back corner (a post: piecePosts).
    const [sx, sz] = [H - 0.25, H - 0.25];
    this.cyl(m, 0.05, 0.04, TOWER.staff + 0.1, sx, TOWER.roof - 0.1 + (TOWER.staff + 0.1) / 2, sz, C.pole, 6);
    this.cloths.push({ kind: 'free', pivot: new THREE.Vector3(sx, TOWER.roof + TOWER.staff - 0.2, sz).applyMatrix4(m), w: 2.7, h: 1.8, phase: p.e * 0.37 + p.n * 0.11, e: p.e, n: p.n });
    this.kit = this.solidKit;
  }

  /** Gull Britannia (agent garrison, second sitting): a flagstaff with the garrison's flag, `v` m tall (a post). */
  staff(p: Piece): void {
    // The staff and its flag (flag()), the flag half as large again as the town's: it is meant to be seen.
    this.flag(p, p.v ?? 9);
    const c = this.cloths[this.cloths.length - 1]!;
    if (c.kind === 'free') {
      c.w = 2.7;
      c.h = 1.8;
    }
    // A whitewashed ring of stones at its foot: the garrison's idea of a garden.
    const m = this.frame(p);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.sphere(m, 0.14, 1, 0.6, 1, Math.cos(a) * 0.8, 0.05, Math.sin(a) * 0.8, C.white);
    }
  }

  /** Gull Britannia (agent garrison, second sitting): barbed wire along a line `v` m long (x), on trestles (drawing only). */
  wire(p: Piece): void {
    const m = this.frame(p);
    const L = p.v ?? 9;
    const n = Math.max(2, Math.round(L / 3) + 1);
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + (L * i) / (n - 1);
      for (const s of [-1, 1]) this.box(m, 0.06, 1.35, 0.06, x, 0.6, 0, C.wood, new THREE.Euler(s * 0.6, 0, 0));
    }
    for (const [y, z] of [[1.05, 0], [0.75, -0.3], [0.75, 0.3], [0.4, -0.45], [0.4, 0.45]] as const) this.box(m, L, 0.014, 0.014, 0, y, z, 0x3a3a38);
    if (!this.low) {
      // The coils between the trestles.
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        this.box(m, L, 0.01, 0.01, 0, 0.62 + Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0x4a4a46);
      }
    }
  }

  /**
   * Gull Britannia (agent ramparts, O-72): a twin 23 mm anti-aircraft gun of 1960 (docs/1967/college-defences.md) on
   * its ground mount, the wheels swung aside, the barrels laid 25 degrees up over the front (-z), in a ring of three
   * courses of sandbags open at the back. The ring, the mount, the cradle and the seats are solid (the bake keeps
   * them: a gull may stand on the bags or the gun); the barrels, the magazines, the wheels and the ammunition boxes are
   * drawing only. Manned, trained, never fired.
   */
  gunpit(p: Piece): void {
    const m = this.frame(p);
    const G = GUNPIT;
    const each = Math.round((2 * Math.PI * G.r) / 0.7);
    for (let c = 0; c < G.courses; c++) {
      for (let i = 0; i < each; i++) {
        const a = ((i + (c % 2) * 0.5) / each) * Math.PI * 2;
        // The back is +z (a = 0 is the front, -z): the gap for the crew.
        if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < G.gap) continue;
        const hex = [0x8f8160, 0x857756, 0x9a8b68][(i + c) % 3]!;
        this.box(m, 0.68, G.bag, 0.36, Math.sin(a) * G.r, G.bag / 2 + c * G.bag, -Math.cos(a) * G.r, hex, new THREE.Euler(0, -a, 0));
      }
    }
    const green = 0x4b5638;
    const dark = 0x2b2f28;
    // The mount: a platform on three jacks, the cradle on it, the two seats behind.
    this.box(m, 1.5, 0.18, 1.3, 0, 0.42, 0.1, green);
    this.box(m, 0.85, 0.5, 0.8, 0, 0.76, 0.05, green);
    for (const s of [-1, 1]) this.box(m, 0.36, 0.08, 0.36, s * 0.5, 0.88, 0.62, dark);
    this.kit = this.things;
    for (const [x, z] of [[0, -0.9], [-0.9, 0.7], [0.9, 0.7]] as const) this.box(m, 0.1, 0.42, 0.1, x, 0.21, z, dark);
    // The wheels, swung aside and standing.
    for (const s of [-1, 1]) this.cyl(m, 0.33, 0.33, 0.18, s * 1.2, 0.33, 0.6, 0x1c1d1b, 10, new THREE.Euler(0, 0, Math.PI / 2));
    // The barrels, laid 25 degrees up, with their flash hiders; a magazine over each breech.
    const up = (25 * Math.PI) / 180;
    for (const s of [-1, 1]) {
      const L = 2.3;
      const y0 = 0.95;
      const z0 = -0.2;
      this.cyl(m, 0.045, 0.045, L, s * 0.14, y0 + (Math.sin(up) * L) / 2, z0 - (Math.cos(up) * L) / 2, dark, 6, new THREE.Euler(-Math.PI / 2 + up, 0, 0));
      this.cyl(m, 0.07, 0.07, 0.25, s * 0.14, y0 + Math.sin(up) * (L - 0.1), z0 - Math.cos(up) * (L - 0.1), dark, 6, new THREE.Euler(-Math.PI / 2 + up, 0, 0));
      this.box(m, 0.16, 0.22, 0.5, s * 0.3, 1.12, 0.05, green, new THREE.Euler(up, 0, 0));
    }
    // Ammunition boxes by the gap.
    for (const s of [-1, 1]) this.box(m, 0.55, 0.3, 0.32, s * 1.1, 0.15, 1.55, 0x55603f);
    this.kit = this.solidKit;
  }

  /**
   * Gull Britannia (agent ramparts, O-72): the signals post: a cabin of the garrison's green with a door and a
   * window (solid), and beside it a tubular mast of `v` m (a post) with two crossarms of dipoles near the head and
   * four guys to pickets (drawing only).
   */
  aerial(p: Piece): void {
    const m = this.frame(p);
    const S = SIGNALS;
    const H = p.v ?? 15;
    this.box(m, S.w, S.h, S.d, 0, S.h / 2, 0, 0x4b5638);
    this.box(m, S.w + 0.2, 0.08, S.d + 0.2, 0, S.h + 0.04, 0, 0x34332f);
    this.kit = this.things;
    this.box(m, 0.8, 1.7, 0.03, -0.5, 0.85, -S.d / 2 - 0.016, 0x3a432c);
    this.box(m, 0.6, 0.45, 0.03, 0.55, 1.4, -S.d / 2 - 0.016, 0x9fb3bd);
    // The mast in three tapered lengths.
    const x = S.mastX;
    this.cyl(m, 0.07, 0.06, H * 0.4, x, H * 0.2, 0, 0x8a8d86, 6);
    this.cyl(m, 0.06, 0.05, H * 0.35, x, H * 0.575, 0, 0x8a8d86, 6);
    this.cyl(m, 0.05, 0.035, H * 0.25, x, H * 0.875, 0, 0x8a8d86, 6);
    for (const [y, w] of [[H - 0.6, 3.2], [H - 2.2, 2.4]] as const) {
      this.box(m, w, 0.05, 0.05, x, y, 0, C.iron);
      for (const s of [-1, 1]) this.box(m, 0.03, 0.9, 0.03, x + (s * w) / 2, y, 0, C.iron);
    }
    // The guys, to four pickets 5 m out.
    for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const gx = dx * 3.6;
      const gz = dz * 3.6;
      const top = H * 0.8;
      const len = Math.hypot(gx, top, gz);
      const g = new THREE.CylinderGeometry(0.008, 0.008, len, 3);
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-gx, top, -gz).normalize())));
      g.translate(x + gx / 2, top / 2, gz / 2);
      this.kit.add(g, m, 0x3a3a38);
      this.box(m, 0.06, 0.4, 0.06, x + gx, 0.15, gz, C.wood);
    }
    this.kit = this.solidKit;
  }

  /** A bicycle in a frame `m` at (x, z), turned by `turn` (rad about y), leaning by `lean`. */
  bike(m: THREE.Matrix4, x: number, y: number, z: number, turn: number, lean = 0, plain = false, plate?: string): void {
    const local = m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationZ(lean));
    const frame = plain ? 0x1d2a20 : 0x1c1c1c;
    // Gull Britannia (agent closeup): the street's own bicycle (period/cycles.ts): round spoked wheels, rod brakes, a
    // chain case, a sprung saddle and a lamp; the baker's is the tradesman's, a basket over a small front wheel. Its
    // frame runs along z, the nose at -z: turned so that the nose is at +x here, as before.
    const k = new CycleKit(1.8, 0.55, false);
    bicycle(k, plate ? 'trade' : 'roadster', frame);
    const along = local.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    for (const p of k.parts) this.kit.add(p.geo, along, p.colour ?? (p.role === 'body' ? frame : ROLE_COLOUR[p.role]));
    if (plate) {
      // The baker's bicycle: a big basket over a small front wheel, and the plate in the frame.
      this.face(local, plate, 0.42, 0.12, 0.08, 0.6, -0.006, true, 0.012);
    }
  }

  barrier(p: Piece): void {
    const m = this.frame(p);
    // The post and its housing, the boom raised: it points up, leaning a little back from the road (never over it),
    // the counterweight on the road side.
    for (let i = 0; i < 4; i++) this.box(m, 0.18, 0.28, 0.18, 0, 0.14 + i * 0.28, 0, i % 2 ? C.white : C.red);
    this.box(m, 0.28, 0.32, 0.34, 0, 1.25, 0, C.iron);
    const a = 80 * DEG;
    const seg = 0.5;
    for (let i = 0; i < 10; i++) {
      const t = (i + 0.5) * seg;
      this.box(m, 0.09, seg, 0.09, 0.2, 1.3 + Math.sin(a) * t, Math.cos(a) * t, i % 2 ? C.white : C.red, new THREE.Euler(Math.PI / 2 - a, 0, 0));
    }
    this.box(m, 0.18, 0.18, 0.3, 0.2, 1.22, -0.35, C.iron);
    // The plate on the post (both sides).
    this.box(m, 0.72, 0.44, 0.02, -0.0, 0.62, -0.11, 0xf5f2ea);
    // Gull Britannia: (signs) the far one is on the post's far side: hung from the near one, the post stood before it.
    this.face(m, 'barrier-hours', 0.7, 0.42, 0, 0.62, -0.122, true, 0.218);
    this.things.add(new THREE.PlaneGeometry(0.72, 0.44).rotateY(Math.PI).translate(0, 0.62, 0.092), m, 0xf5f2ea);
  }

  speaker(p: Piece): void {
    const m = this.frame(p);
    this.cyl(m, 0.08, 0.06, 6.5, 0, 3.25, 0, 0x4f5a50, 6);
    this.box(m, 0.9, 0.06, 0.06, 0, 6.1, 0, 0x4f5a50);
    this.box(m, 0.24, 0.32, 0.16, 0, 2.4, -0.1, 0x4f5a50);
    for (const s of [-1, 1]) {
      // Two horns, one each way along the street, tipped down a little.
      const g = new THREE.CylinderGeometry(0.06, 0.26, 0.6, 8, 1, true).rotateZ((s * Math.PI) / 2).rotateZ(-s * 0.18).translate(s * 0.6, 6.0, 0);
      this.kit.add(g, m, 0x8a9088);
      this.kit.add(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 8).rotateZ(Math.PI / 2).translate(s * 0.26, 6.05, 0), m, 0x3a3f3a);
    }
  }

  queue(p: Piece): void {
    const m = this.frame(p);
    // The sign at the head; five posts and a rope along the wall towards the notice case.
    // Gull Britannia: (signs) the post stops under the board: it stood before the words on both sides.
    this.box(m, 0.06, 1.44, 0.06, 0, 0.72, 0, C.iron);
    this.box(m, 0.94, 0.64, 0.03, 0, 1.75, 0, 0xf5f2ea);
    this.face(m, 'queue', 0.9, 0.6, 0, 1.75, -0.017, true, 0.034);
    const n = 5;
    for (let i = 1; i <= n; i++) {
      const x = -i * 1.1;
      this.cyl(m, 0.025, 0.025, 0.9, x, 0.45, 0, C.brass, 6);
      this.cyl(m, 0.12, 0.12, 0.04, x, 0.02, 0, C.iron, 8);
      if (i > 0) this.box(m, 1.1, 0.025, 0.025, x + 0.55, 0.82, 0, C.rope);
    }
  }

  /** A bar in the piece's side plane at `x`, from one [z, y] to another, `w` across and `d` thick. */
  private bar(m: THREE.Matrix4, x: number, a: readonly [number, number], b: readonly [number, number], w: number, d: number, hex: number): void {
    const dz = b[0] - a[0];
    const dy = b[1] - a[1];
    this.box(m, w, Math.hypot(dz, dy), d, x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, hex, new THREE.Euler(Math.atan2(dz, dy), 0, 0));
  }

  /** A strip of cloth from x0 to x1 between two [z, y] of the piece's side, seen from both its faces (four triangles). */
  private strip(m: THREE.Matrix4, x0: number, x1: number, a: readonly [number, number], b: readonly [number, number], hex: number): void {
    const c = [[x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]]] as const;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].flatMap((i) => [...c[i]!]), 3));
    this.kit.add(g, m, hex);
  }

  /**
   * Gull Britannia: (the lead; owner, 12 December 2026) a deckchair the right way round: it was drawn with its sling's
   * high end over its front, so every chair in the Gardens had its back to the band and its sitter lay across the
   * frame. The side is src/render/sitting.ts DECKCHAIR, which the people's shader sits them in.
   */
  deckchair(p: Piece): void {
    const m = this.frame(p);
    const D = DECKCHAIR;
    const colour = [C.red, C.canvasBlue, C.canvasGreen][p.v ?? 0]!;
    // The frames: the long one from the front foot to the top bar, the seat's from the back foot to the front bar,
    // and (close to) the strut that props the one on the other.
    const strutFoot: [number, number] = [D.backFoot[0] + (D.front[0] - D.backFoot[0]) * 0.08, D.backFoot[1] + (D.front[1] - D.backFoot[1]) * 0.08];
    const strutHead: [number, number] = [D.frontFoot[0] + (D.top[0] - D.frontFoot[0]) * 0.68, D.frontFoot[1] + (D.top[1] - D.frontFoot[1]) * 0.68];
    for (const s of [-1, 1]) {
      this.bar(m, s * D.railX, D.frontFoot, D.top, 0.03, 0.04, C.woodLight);
      this.bar(m, s * (D.railX - 0.035), D.backFoot, D.front, 0.03, 0.04, C.woodLight);
      if (!this.low) this.bar(m, s * (D.railX + 0.035), strutFoot, strutHead, 0.025, 0.03, C.woodLight);
    }
    this.box(m, D.railX * 2 + 0.03, 0.035, 0.035, 0, D.top[1], D.top[0], C.woodLight);
    this.box(m, D.railX * 2 - 0.04, 0.035, 0.035, 0, D.front[1], D.front[0], C.woodLight);
    if (!this.low) {
      this.box(m, D.railX * 2 + 0.03, 0.03, 0.035, 0, 0.02, D.frontFoot[0], C.woodLight);
      this.box(m, D.railX * 2 - 0.04, 0.03, 0.035, 0, 0.02, D.backFoot[0], C.woodLight);
    }
    // The canvas in stripes (colour, white, colour, white, colour), slung from the top bar to the front bar.
    const w = D.slingW / 5;
    for (let i = 0; i < 5; i++) {
      const x0 = -D.slingW / 2 + i * w;
      for (const [a, b] of [[D.front, D.low], [D.low, D.back], [D.back, D.top]] as const) this.strip(m, x0, x0 + w, a, b, i % 2 ? C.white : colour);
    }
  }

  bottles(p: Piece): void {
    const m = this.frame(p);
    for (const x of [-0.06, 0.06]) {
      this.cyl(m, 0.035, 0.03, 0.2, x, 0.1, 0, C.bottle, 6);
      this.cyl(m, 0.022, 0.022, 0.025, x, 0.212, 0, C.cap, 6);
    }
  }

  crabpots(p: Piece): void {
    const m = this.frame(p);
    // Withy pots, domed, a mouth on top: two rows, three high in places; a buoy and a coil of rope.
    const spots: [number, number, number][] = [[-0.7, 0, 0], [0, 0, 0], [0.7, 0, 0], [-0.35, 0.42, 0], [0.35, 0.42, 0], [0, 0.84, 0], [-0.7, 0, 0.7], [0, 0, 0.7]];
    for (const [x, y, z] of spots) {
      this.sphere(m, 0.32, 1, 1.25, 1, x, y, z, C.withy, 8, true);
      this.cyl(m, 0.09, 0.09, 0.05, x, y + 0.4, z, 0x3a2a1a, 6);
    }
    this.sphere(m, 0.2, 1, 1, 1, 1.25, 0.2, 0.2, C.buoy, 8);
    this.kit.add(new THREE.TorusGeometry(0.22, 0.05, 4, 10).rotateX(Math.PI / 2).translate(1.2, 0.05, 0.75), m, 0x8b7a55);
  }

  nets(p: Piece): void {
    const m = this.frame(p);
    // A net drying over a rail between two posts, its corks along the top, and a heap at the foot.
    for (const s of [-1, 1]) this.box(m, 0.08, 1.6, 0.08, s * 0.9, 0.8, 0, C.wood);
    this.box(m, 1.9, 0.06, 0.06, 0, 1.6, 0, C.wood);
    this.box(m, 1.7, 1.25, 0.04, 0, 0.95, -0.03, C.net);
    this.box(m, 1.7, 1.0, 0.04, 0, 1.0, 0.05, C.net, new THREE.Euler(0.15, 0, 0));
    for (let i = 0; i < 7; i++) this.box(m, 0.08, 0.06, 0.12, -0.75 + i * 0.25, 1.55, 0, 0xc8a46a);
    this.sphere(m, 0.5, 1.2, 0.35, 0.8, 0.2, 0.0, -0.5, C.net, 7, true);
  }

  coal(p: Piece): void {
    const m = this.frame(p);
    for (const [x, z, y] of [[-0.45, 0, 0], [0, 0, 0], [0.45, 0, 0], [-0.22, 0.05, 0.42], [0.22, 0.05, 0.42], [0.0, 0.45, 0]] as [number, number, number][]) {
      this.sphere(m, 0.3, 0.9, 0.85, 0.7, x, 0.25 + y, z, C.sack, 6);
    }
    this.sphere(m, 0.35, 1.4, 0.4, 1, 1.0, 0.0, 0.1, C.coal, 6, true);
  }

  roof(p: Piece): void {
    const f = faceById(p.face!);
    const m = this.frame(p, p.h + 0.06).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    // Lying on the roof, its letters' tops away from the reader, who faces along the piece's bearing.
    const c = (x: number, y: number) => new THREE.Vector3(x, y, 0).applyMatrix4(m);
    this.faceAt(f.id, [c(-f.w / 2, -f.h / 2), c(f.w / 2, -f.h / 2), c(f.w / 2, f.h / 2), c(-f.w / 2, f.h / 2)]);
  }

  /**
   * Gull Britannia (agent agitprop): a garrison news kiosk of the sixties: a plinth, panelled below, glazed above, a
   * deep fascia lettered ГАЗЕТЫ · ЖУРНАЛЫ and a flat roof (a perch: plain and level, the same on every preset), a
   * serving hatch with its counter, the papers pegged in rows in the side windows and the occupation's own papers and
   * a placard in the front panes. The hatch faces the piece's bearing.
   */
  kiosk(p: Piece): void {
    const m = this.frame(p);
    const W = KIOSK_W;
    const D = KIOSK_D;
    const body = 0x34566e;
    const glass = 0x26323b;
    const fascia = 0x24406b;
    this.box(m, W + 0.1, 0.25, D + 0.1, 0, 0.125, 0, 0x8d8d88);
    this.box(m, W, 0.75, D, 0, 0.625, 0, body);
    this.box(m, W - 0.04, 1.15, D - 0.04, 0, 1.575, 0, glass);
    this.box(m, W, 1.15, 0.05, 0, 1.575, D / 2 - 0.02, body);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(m, 0.08, 1.2, 0.08, (sx * (W - 0.08)) / 2, 1.6, (sz * (D - 0.08)) / 2, body);
    for (const x of [-0.47, 0.47]) this.box(m, 0.06, 1.15, 0.03, x, 1.575, -D / 2 - 0.005, body);
    // The glazing bar between the two rows of papers, and the sill.
    for (const sx of [-1, 1]) this.box(m, 0.03, 0.04, D, (sx * W) / 2 + sx * 0.008, 1.6, 0, body);
    this.box(m, W + 0.04, 0.05, D + 0.04, 0, 1.0, 0, 0xe9e2cc);
    // The hatch: a cream frame and a counter.
    this.box(m, 0.7, 0.05, 0.03, 0, 1.47, -D / 2 - 0.01, 0xe9e2cc);
    this.box(m, 0.8, 0.04, 0.32, 0, 1.04, -D / 2 - 0.16, C.woodLight);
    for (const sx of [-1, 1]) this.box(m, 0.03, 0.14, 0.03, sx * 0.36, 0.95, -D / 2 - 0.29, C.iron);
    // The fascia and the flat roof over it.
    this.box(m, W + 0.3, 0.42, D + 0.3, 0, 2.36, 0, fascia);
    this.box(m, W + 2 * KIOSK_EAVE, 0.08, D + 2 * KIOSK_EAVE, 0, KIOSK_ROOF - 0.04, 0, 0x5a5f63);
    // The sign, front and back; the plate over the hatch; the papers.
    const sign = faceById('kiosk-sign');
    this.face(m, sign.id, sign.w, sign.h, 0, 2.36, -(D + 0.3) / 2 - 0.004);
    this.face(m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)), sign.id, sign.w, sign.h, 0, 2.36, -(D + 0.3) / 2 - 0.004);
    this.face(m, 'kiosk-plate', 0.8, 0.32, 0, 1.75, -D / 2 - 0.006);
    const front = (['paper-bulletin', 'paper-fraternal', 'paper-bulletin'] as const)[(p.v ?? 0) % 3]!;
    const placard = `kiosk-placard-${(p.v ?? 0) % 3}`;
    this.face(m, front, 0.52, 0.74, -0.81, 1.56, -D / 2 - 0.006);
    this.face(m, placard, 0.46, 0.66, 0.81, 1.56, -D / 2 - 0.006);
    for (const s of [-1, 1]) {
      const side = m.clone().multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 2));
      this.face(side, 'kiosk-dailies', 1.7, 0.42, 0, 1.84, -W / 2 - 0.006);
      this.face(side, 'kiosk-magazines', 1.7, 0.42, 0, 1.32, -W / 2 - 0.006);
    }
    // On the back panel: the other paper.
    this.face(m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)), front === 'paper-fraternal' ? 'paper-bulletin' : 'paper-fraternal', 0.52, 0.74, 0, 1.55, -D / 2 - 0.006);
  }

  /**
   * Gull Britannia (agent agitprop): a poster column (the afisha tumba): a plinth, a twelve-sided drum pasted all round
   * with six bills two facets wide, a cornice and a little conical cap with a finial.
   */
  column(p: Piece): void {
    const m = this.frame(p);
    const R = COLUMN_R;
    const H0 = 0.3;
    const H1 = 2.9;
    this.cyl(m, 0.76, 0.74, H0, 0, H0 / 2, 0, 0x8d8d88, 12);
    this.cyl(m, R, R, H1 - H0, 0, (H0 + H1) / 2, 0, 0xd9d2bd, 12);
    this.cyl(m, COLUMN_CORNICE_R, COLUMN_CORNICE_R, 0.14, 0, H1 + 0.07, 0, C.green, 12);
    this.cyl(m, COLUMN_CORNICE_R, 0.06, 0.5, 0, H1 + 0.14 + 0.25, 0, C.green, 12);
    this.sphere(m, 0.08, 1, 1, 1, 0, H1 + 0.68, 0, C.brass, 6);
    const sets: readonly (readonly string[])[] = [
      // Gull Britannia (the lead; the owner's list of 15 December 2026): the Cultural Section's two bills by The
      // Cinema; next year's festival, the gulls' curfew and the new record in the Gardens.
      ['film-twice', 'poster-beatles', 'order-column', 'premier-overtake', 'film-carbon', 'poster-stones'],
      ['premier-gossip', 'order-column', 'poster-festival', 'premier-plan', 'gulls-curfew', 'poster-beatles'],
    ];
    const set = sets[(p.v ?? 0) % sets.length]!;
    const r = R + 0.008;
    const at = (a: number, y: number) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r).applyMatrix4(m);
    set.forEach((id, k) => {
      const f = faceById(id);
      // Scaled to two facets' width (their chord), its foot 0.25 m above the plinth.
      const s = (2 * r * Math.sin(Math.PI / 12) * 2) / f.w;
      const y0 = H0 + 0.25;
      const y1 = y0 + f.h * s;
      const paste = (face: string, b0: number, b1: number) => {
        for (let j = 0; j < 2; j++) {
          const a0 = ((2 * k + j) * Math.PI) / 6;
          const a1 = ((2 * k + j + 1) * Math.PI) / 6;
          this.faceAt(`${face}#${j}/2`, [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]);
        }
      };
      paste(id, y0, y1);
      if (id === 'film-twice') {
        // The slip across its top, a little proud of the bill.
        const slip = faceById('slip-now');
        const ss = (2 * r * Math.sin(Math.PI / 12) * 2) / slip.w;
        paste('slip-now', y1 - 0.02 - slip.h * ss, y1 - 0.02);
      }
    });
  }

  piece(p: Piece): void {
    this.kit = SOLID_KINDS.has(p.kind) ? this.solidKit : this.things;
    this.place(p);
    this.kit = this.things;
  }

  private place(p: Piece): void {
    switch (p.kind) {
      case 'case':
      case 'poster':
      case 'enamel':
      case 'wallboard':
        return this.wallFace(p);
      case 'banner':
        return this.banner(p);
      case 'wallflag':
        return this.wallflag(p);
      case 'gateway':
        return this.gateway(p);
      case 'flag':
        return this.flag(p, p.v ?? 6);
      case 'board':
        return this.board(p);
      case 'lowsign':
        return this.lowsign(p);
      case 'aboard':
        return this.aboard(p);
      case 'sentry':
        return this.sentry(p);
      case 'barrier':
        return this.barrier(p);
      case 'speaker':
        return this.speaker(p);
      case 'queue':
        return this.queue(p);
      case 'deckchair':
        return this.deckchair(p);
      case 'bottles':
        return this.bottles(p);
      case 'crabpots':
        return this.crabpots(p);
      case 'nets':
        return this.nets(p);
      case 'coal':
        return this.coal(p);
      case 'bike':
        return this.bike(this.frame(p), 0, 0, 0.3, 0, 0, false, 'bike-plate');
      case 'roof':
        return this.roof(p);
      case 'kiosk':
        return this.kiosk(p);
      case 'column':
        return this.column(p);
      case 'sandbags':
        return this.sandbags(p);
      case 'knife':
        return this.knife(p);
      case 'urn':
        return this.urn(p);
      case 'tower':
        return this.tower(p);
      case 'staff':
        return this.staff(p);
      case 'wire':
        return this.wire(p);
      case 'gunpit':
        return this.gunpit(p);
      case 'aerial':
        return this.aerial(p);
    }
  }
}

/**
 * Gull Britannia: (the lead) one piece as it is drawn, for a test: the corners of its drawing-only triangles in the
 * scene's frame (x east, y up, z south), three numbers each.
 */
export function drawnPiece(p: Piece, low = false): readonly number[] {
  const b = new Builder(low);
  b.piece(p);
  return b.kit.pos;
}

/** The painted faces as one mesh on the atlas. A face id `flag#i/n` takes the i-th of n vertical strips of the flag. */
function facesMesh(quads: readonly Quad[], slots: Map<string, Slot> | undefined, height: number, map: THREE.Texture | null): THREE.Mesh {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  for (const q of quads) {
    const [base, part] = q.face.split('#') as [string, string | undefined];
    const sl = slots?.get(base);
    let u0 = 0;
    let u1 = 0;
    let v0 = 0;
    let v1 = 0;
    if (sl) {
      u0 = sl.x / 2048;
      u1 = (sl.x + sl.w) / 2048;
      v1 = 1 - sl.y / height;
      v0 = 1 - (sl.y + sl.h) / height;
      if (part) {
        const [si, sn, rev] = part.split('/');
        const du = (u1 - u0) / Number(sn);
        u0 = u0 + du * Number(si);
        u1 = u0 + du;
        // A strip seen from the back keeps its texels where they are on the cloth.
        if (rev) [u0, u1] = [u1, u0];
      }
      // Half a texel in, so a slot never samples its neighbour.
      const hu = (u1 > u0 ? 0.5 : -0.5) / 2048;
      const hv = 0.5 / height;
      u0 += hu;
      u1 -= hu;
      v0 += hv;
      v1 -= hv;
    }
    const [a, b, c, d] = q.c;
    e1.subVectors(b, a);
    e2.subVectors(d, a);
    nrm.crossVectors(e1, e2).normalize();
    const verts: [THREE.Vector3, number, number][] = [
      [a, u0, v0],
      [b, u1, v0],
      [c, u1, v1],
      [a, u0, v0],
      [c, u1, v1],
      [d, u0, v1],
    ];
    for (const [v, uu, vv] of verts) {
      pos.push(v.x, v.y, v.z);
      nor.push(nrm.x, nrm.y, nrm.z);
      uv.push(uu, vv);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.75, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dressing-faces';
  mesh.receiveShadow = true;
  return mesh;
}

/** Gull Britannia: (waterside) the kiosk by the Square at Kingswear (LISTED, src/render/period/street.ts). */
export const KINGSWEAR_KIOSK: readonly [number, number] = [13.8, 38.8];

export function buildDressing(input: DressingInput): Dressing {
  const stand = (e: number, n: number) => Math.max(input.ground(e, n), input.surfaceAt?.(e, n) ?? -Infinity);
  const plan = planDressing({ buildings: input.buildings, roads: input.roads, stand, apron: input.apron });
  const low = input.low ?? false;
  const b = new Builder(low);
  const pieces = plan.pieces.filter((p) => !(low && (p.fine || p.kind === 'bottles')));
  for (const p of pieces) b.piece(p);
  for (const c of input.cloths ?? []) b.cloths.push({ kind: 'free', pivot: new THREE.Vector3(c.e, c.top, -c.n), w: c.w, h: c.h, phase: c.e * 0.37 + c.n * 0.11, e: c.e, n: c.n });

  for (const k of LISTED) if (k.id === 'k6') b.kioskGlass(k, stand(k.e, k.n));

  const used = new Set<string>(b.quads.map((q) => q.face.split('#')[0]!));
  if (b.cloths.length) used.add('flag');
  const faces: Face[] = FACES.filter((f) => used.has(f.id));
  const atlas = paintAtlas(faces);
  let map: THREE.Texture | null = null;
  if (atlas) {
    map = new THREE.CanvasTexture(atlas.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
  }
  const group = new THREE.Group();
  group.name = 'dressing';
  const things = b.things.mesh('dressing-things');
  group.add(things);
  const lettering = facesMesh(b.quads, atlas?.slots, atlas?.height ?? 2048, map);
  group.add(lettering);
  const flags = new Flags(b.cloths, atlas?.slots.get('flag'), atlas?.height ?? 2048, map);
  group.add(flags.mesh);
  const solid = new THREE.Group();
  solid.name = 'dressing-solid';
  const solidMesh = b.solidKit.mesh('dressing-solid-things');
  solid.add(solidMesh);
  const tris = (m: THREE.Mesh) => (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3;
  const solidTriangles = Math.round(tris(solidMesh));
  const triangles = Math.round(tris(things) + tris(lettering) + tris(flags.mesh)) + solidTriangles;
  const stats = { pieces: pieces.length, faces: b.quads.length, triangles, missed: plan.missed.length, atlas: atlas?.height ?? 0, solidTriangles };
  group.userData.stats = stats;
  return { group, solid, update: (time, wind) => flags.update(time, wind), stats, pieces: plan.pieces };
}
