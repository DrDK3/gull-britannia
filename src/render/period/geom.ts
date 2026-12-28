import * as THREE from 'three';
import { PATINA_PARS_GLSL, patinaUniforms } from '../patina'; // (windscreen)

/**
 * Small geometry kit for the 1967 street (vehicles, furniture): parts with a role (which fixes their colour, or lets
 * the instance's paint show), profile extrusions in a vehicle's side view, struts, and the merge into one
 * non-indexed geometry with `color` and `aPaint` (1 where the instance colour shows) that every street mesh shares.
 *
 * Frame: x across (centred, +x to the right of travel), y up from the ground, z along with the nose at -z. Side
 * profiles are written as [z from the nose, y] pairs.
 */

export type Role =
  | 'body'
  | 'glass'
  | 'tyre'
  | 'trim'
  | 'light'
  | 'tail'
  | 'chrome'
  | 'plate'
  | 'cream'
  | 'wood'
  | 'canvas'
  | 'black'
  | 'load'
  | 'white'
  | 'flash'
  | 'seat'
  | 'amber'
  /** Gull Britannia: (craft) painted or plated steel: a wheel, a rim, a nut, a grab rail. */
  | 'steel';

/** Gull Britannia: (coachwork) a headlamp's lens: pale, faintly blue, not the white of a plate's letters. */
const LENS = 0xdfe5e6;

/** Fixed colours (sRGB hex) for every role but the body, which takes the instance's paint. */
export const ROLE_COLOUR: Record<Exclude<Role, 'body'>, number> = {
  // (the lead) A shade lighter and bluer than it was (0x1d242b): the lofted glasshouses show more glass from above, and
  // on the higher preset, in another car's shadow, near-black glass read as holes in the roofs (review 8, Y-16).
  glass: 0x2b3944,
  tyre: 0x161616,
  trim: 0x2b2d30,
  light: 0xefede4,
  tail: 0x9c1d1a,
  chrome: 0xc9ccd0,
  plate: 0x111214,
  cream: 0xe6dcbc,
  wood: 0xa8743c,
  canvas: 0x6f6b52,
  black: 0x1b1c1e,
  load: 0x26231f,
  white: 0xf2f0ea,
  flash: 0x6a1f24,
  seat: 0x5a3a2a,
  amber: 0xf2a32c,
  steel: 0xaeb2b5,
};

/**
 * Gull Britannia: (motors) how each role's surface differs from the material's own (roughness, metalness), for the
 * vehicles (mergeParts' `finish`): chrome and glass take the light (roughness under installFinish's 0.55, so they keep
 * the sky's mirror), tyres, canvas and the load are matt. The body keeps the material's figures.
 */
/**
 * Gull Britannia: (the lead) a body in service paint (mergeParts' `finish: 'matt'`): the garrison's green is matt, at
 * installFinish's 0.85 and over, so it takes no mirror of the sky. With a car's gloss the lorries were a pale blue
 * green wherever the sky lit them more than the sun (the performance preset, which has no shadow on them).
 */
export const MATT_PAINT: readonly [number, number] = [0.38, -0.15];

/**
 * Gull Britannia: (windscreen) what a pane and an inside are to the shader (paintMaterial), said in `aFinish.x` beyond any
 * roughness: a pane that is let through (a near model's, its geometry marked `aPane`: inside.ts markPane), a pane drawn
 * solid (every other piece of glass: a far model's, a mirror's), and what is behind the glass (its roughness on top).
 */
export const PANE = { through: -3, solid: -2, inside: 2 } as const;

export const ROLE_FINISH: Record<Role, readonly [number, number]> = {
  body: [-0.08, 0],
  glass: [-0.4, 0],
  tyre: [0.42, -0.15],
  trim: [0, 0],
  light: [-0.3, 0],
  tail: [-0.3, 0],
  chrome: [-0.36, 0.7],
  plate: [0.2, 0],
  cream: [0, 0],
  wood: [0.05, 0],
  canvas: [0.42, -0.15],
  black: [0.25, -0.1],
  load: [0.45, -0.15],
  white: [0, 0],
  flash: [0, 0],
  seat: [0.3, -0.1],
  amber: [-0.3, 0],
  steel: [-0.2, 0.35],
};

/**
 * Gull Britannia: (motors) a car's body is drawn from its side profile at one width, which made every model the same
 * slab seen from above. `taper` rounds it after the fact: the sides drawn in towards the nose and the tail (in plan)
 * and above the waist (tumblehome), each by up to the metres given, easing in over its length. A slab-sided car (the
 * Cortina) has little; a jelly mould (the Minor) a lot.
 */
export interface Taper {
  /** Drawn in at the very nose (m each side), easing to nothing `noseLen` (m) back. */
  nose?: number;
  noseLen?: number;
  tail?: number;
  tailLen?: number;
  /** Drawn in at `crown` (m up), easing from nothing at `belt`. */
  top?: number;
  belt?: number;
  crown?: number;
}

/** Draw a part's sides in by `t` (see Taper): in the vehicle's frame, `L` long, `W` wide. Returns the geometry. */
export function taperGeometry(g: THREE.BufferGeometry, L: number, W: number, t: Taper): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  const half = W / 2;
  const noseLen = t.noseLen ?? 0.6;
  const tailLen = t.tailLen ?? 0.6;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const zn = pos.getZ(i) + L / 2;
    let inset = 0;
    if (t.nose) {
      const u = 1 - zn / noseLen;
      if (u > 0) inset += t.nose * Math.min(1, u) ** 2;
    }
    if (t.tail) {
      const u = 1 - (L - zn) / tailLen;
      if (u > 0) inset += t.tail * Math.min(1, u) ** 2;
    }
    if (t.top && t.belt !== undefined && t.crown !== undefined && y > t.belt) inset += t.top * Math.min(1, (y - t.belt) / (t.crown - t.belt)) ** 2;
    if (inset > 0) pos.setX(i, x * Math.max(0.3, 1 - inset / half));
  }
  pos.needsUpdate = true;
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return g;
}

export interface Part {
  geo: THREE.BufferGeometry;
  role: Role;
  /** A fixed colour instead of the role's (furniture). */
  colour?: number;
  /**
   * Gull Britannia: (craft) what a part is for (unset: both drawn and measured). 'draw': drawing only (a detail, or a
   * finer form of a solid part); 'measure': not drawn, only measured for the solid shape (the plainer form a 'draw'
   * part replaces, so that a vehicle's measured shape does not move); 'loose': drawn on a vehicle on the move, left off
   * one baked as fixed scenery and off the measured shape (a mirror on its arm).
   */
  use?: PartUse;
  /** Gull Britannia: (windscreen) behind the glass (inside.ts): lit by what comes in at the windows. */
  inside?: boolean;
}

/** Gull Britannia: (craft) see Part.use. */
export type PartUse = 'draw' | 'measure' | 'loose';
/** Gull Britannia: (craft) which parts a set takes: drawn on the move, measured, or drawn as fixed (baked) scenery. */
export type PartSet = 'draw' | 'measure' | 'fixed';
export function inSet(p: Part, set: PartSet): boolean {
  if (!p.use) return true;
  if (set === 'draw') return p.use !== 'measure';
  if (set === 'measure') return p.use === 'measure';
  return p.use === 'draw';
}

/** Collects the parts of one model, with the helpers to place them by distance from the nose. */
export class Kit {
  readonly parts: Part[] = [];
  /**
   * Gull Britannia: (motors) a two-tone car's second colour (a cream or white roof): set, the parts a model gives as
   * its second tone take it as a fixed colour; unset, they take the body's paint.
   */
  tone2?: number;
  /** Gull Britannia: (craft) what the parts added now are for (Part.use); `as` sets it for a block. */
  use?: PartUse;
  constructor(
    /** Length (m): z from the nose runs 0…L. */
    readonly L: number,
    readonly W: number,
    /** The plain version for distance: fewer segments, no small details. */
    readonly far = false,
  ) {}

  /** Scene z of a distance from the nose. */
  z(fromNose: number): number {
    return fromNose - this.L / 2;
  }

  add(role: Role, geo: THREE.BufferGeometry, colour?: number): void {
    this.parts.push(this.use ? { geo, role, colour, use: this.use } : { geo, role, colour });
  }

  /**
   * Gull Britannia: (coachwork) a part in two forms: near, the plain one is measured (the solid shape as it was) and the
   * finer one drawn in its place; far, or inside a block that is measured only, the plain one alone; inside a block that
   * is drawn only (or loose), the finer one alone.
   */
  fine(plain: () => void, finer: () => void): void {
    if (this.far || this.use === 'measure') {
      plain();
      return;
    }
    if (this.use) {
      finer();
      return;
    }
    this.as('measure', plain);
    this.as('draw', finer);
  }

  /** Gull Britannia: (craft) the parts `fn` adds are for `use` only (Part.use). */
  as(use: PartUse, fn: () => void): void {
    const was = this.use;
    this.use = use;
    try {
      fn();
    } finally {
      this.use = was;
    }
  }

  box(role: Role, w: number, h: number, l: number, x: number, y: number, zNose: number, colour?: number): void {
    this.add(role, new THREE.BoxGeometry(w, h, l).translate(x, y, this.z(zNose)), colour);
  }

  /** A box both sides at ±x. */
  pair(role: Role, w: number, h: number, l: number, x: number, y: number, zNose: number, colour?: number): void {
    this.box(role, w, h, l, -x, y, zNose, colour);
    this.box(role, w, h, l, x, y, zNose, colour);
  }

  /** Gull Britannia: (craft3) a box each side of `x0` at ±x (a crate's two walls). */
  pairAt(role: Role, w: number, h: number, l: number, x: number, x0: number, y: number, zNose: number, colour?: number): void {
    for (const s of [-1, 1]) this.box(role, w, h, l, x0 + s * x, y, zNose, colour);
  }

  /** A cylinder along an axis. */
  cyl(role: Role, r0: number, r1: number, len: number, axis: 'x' | 'y' | 'z', x: number, y: number, zNose: number, seg = 8, colour?: number): void {
    const g = new THREE.CylinderGeometry(r0, r1, len, this.far ? Math.max(4, Math.round(seg / 2)) : seg, 1);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    this.add(role, g.translate(x, y, this.z(zNose)), colour);
  }

  sphere(role: Role, r: number, sx: number, sy: number, sz: number, x: number, y: number, zNose: number, seg = 8, colour?: number): void {
    const s = this.far ? Math.max(4, Math.round(seg / 2)) : seg;
    this.add(role, new THREE.SphereGeometry(r, s, Math.max(2, Math.round(s / 2))).scale(sx, sy, sz).translate(x, y, this.z(zNose)), colour);
  }

  /** A thin bar from (z0, y0) to (z1, y1) in the side view, `w` across at x, `t` thick. */
  strut(role: Role, z0: number, y0: number, z1: number, y1: number, w: number, t: number, x: number, colour?: number): void {
    const dz = z1 - z0;
    const dy = y1 - y0;
    const len = Math.hypot(dz, dy);
    const g = new THREE.BoxGeometry(w, len, t).rotateX(Math.atan2(dz, dy)).translate(x, (y0 + y1) / 2, this.z((z0 + z1) / 2));
    this.add(role, g, colour);
  }

  /**
   * A side profile extruded across `width`, centred at x (default 0). Gull Britannia: (motors) `taper` rounds it in
   * plan and over the waist (taperGeometry), in the whole vehicle's width.
   */
  profile(role: Role, shape: THREE.Shape, width: number, bevel = 0, x = 0, colour?: number, taper?: Taper): void {
    const g = extrudeSide(shape, width, this.L, this.far ? Math.min(bevel, 0.03) : bevel, this.far ? 2 : 5, this.far ? 1 : 2).translate(x, 0, 0);
    this.add(role, taper ? taperGeometry(g.index ? g.toNonIndexed() : g, this.L, this.W, taper) : g, colour);
  }

  /**
   * A wheel at (x, z) of radius r: tyre and, near, a chrome hubcap on the outside face. Gull Britannia: (craft) near,
   * the tyre is turned (rounded shoulders and a sidewall falling to the rim, not a drum), the wheel is a pressed-steel
   * disc set into it with a bright rim ring, and the hub is a chrome cap (a car's, `hub`) or a heavy vehicle's boss with
   * its ring of wheel nuts (`hub` false: lorries, buses, the Land Rover). All inside the tyre's own radius and width,
   * so a vehicle's measured shape does not move. `disc` is the wheel's paint (a fixed colour, or 'body' for the body's; plated steel, undefined).
   */
  wheel(zNose: number, r: number, x: number, width: number, hub = true, disc?: number | 'body'): void {
    if (this.far) {
      this.wheelForm(zNose, r, x, width, hub, disc);
      return;
    }
    if (this.use === 'measure') {
      // Inside a block that is measured only (a model's plainer form): the plain wheel alone.
      this.cyl('tyre', r, r, width, 'x', x, r, zNose, 16);
      if (hub) this.cyl('chrome', r * 0.55, r * 0.55, 0.02, 'x', x + Math.sign(x) * (width / 2 + 0.005), r, zNose, 10);
      return;
    }
    // The plain form is what the shape is measured from (as it was before the turned one), the turned one is drawn.
    this.as('measure', () => {
      this.cyl('tyre', r, r, width, 'x', x, r, zNose, 16);
      if (hub) this.cyl('chrome', r * 0.55, r * 0.55, 0.02, 'x', x + Math.sign(x) * (width / 2 + 0.005), r, zNose, 10);
    });
    this.as('draw', () => this.wheelForm(zNose, r, x, width, hub, disc));
  }

  /** Gull Britannia: (craft3) the drawn wheel alone: for a form that is drawn only (its plain form measures its own wheels). */
  wheelForm(zNose: number, r: number, x: number, width: number, hub: boolean, disc?: number | 'body'): void {
    if (this.far) {
      // Gull Britannia (agent closeup): 16 sides near (8 far), so that a wheel at kerb height is round, not a hexagon.
      this.cyl('tyre', r, r, width, 'x', x, r, zNose, 16);
      if (disc === undefined) this.cyl('steel', r * 0.6, r * 0.6, 0.02, 'x', x + Math.sign(x) * (width / 2 - 0.004), r, zNose, 8);
      else this.cyl('body', r * 0.6, r * 0.6, 0.02, 'x', x + Math.sign(x) * (width / 2 - 0.004), r, zNose, 8, disc === 'body' ? undefined : disc);
      return;
    }
    const s = Math.sign(x) || 1;
    const hw = width / 2;
    const rim = r * (hub ? 0.66 : 0.6);
    // The tyre as a lathe about its axle: tread, shoulders, the sidewall down to the bead at the rim (14 sides: a
    // wheel is 140 triangles of tyre, and a street of cars is many wheels in three shadow maps).
    const prof: [number, number][] = [[rim, -hw * 0.86], [r * 0.9, -hw], [r, -hw * 0.6], [r, hw * 0.6], [r * 0.9, hw], [rim, hw * 0.86]];
    const tyre = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 14);
    // On its axle, turned half a side so that a corner of the tread, not a flat, is on the road.
    tyre.rotateZ(-Math.PI / 2).rotateX(Math.PI / 14);
    this.add('tyre', tyre.translate(x, r, this.z(zNose)));
    // The wheel: flat faces across the tyre's bore, the outer one a bright rim round the disc, the inner one black.
    const face = x + s * (hw * 0.86 - 0.02);
    const circle = (role: Role, rr: number, at: number, out: number, seg: number, colour?: number) =>
      this.add(role, new THREE.CircleGeometry(rr, seg).rotateY((out * Math.PI) / 2).translate(at, r, this.z(zNose)), colour);
    circle('black', rim, x - s * (hw * 0.86 - 0.02), -s, 10);
    circle(hub ? 'chrome' : 'steel', rim, face, s, 14);
    const discR = rim * (hub ? 0.86 : 0.97);
    if (disc === undefined) circle('steel', discR, face + s * 0.004, s, 14);
    else circle('body', discR, face + s * 0.004, s, 14, disc === 'body' ? undefined : disc);
    if (hub) {
      // A car's chrome hubcap: a low dome.
      this.sphere('chrome', r * 0.42, 0.3, 1, 1, face + s * 0.008, r, zNose, 8);
      return;
    }
    // A heavy wheel: the hub's boss and the ring of its nuts (one bright band: eight nuts at this size are noise).
    this.cyl('trim', r * 0.24, r * 0.2, 0.03, 'x', face + s * 0.01, r, zNose, 8); // inside the tyre's face: a parked bus is baked
    circle('steel', r * 0.37, face + s * 0.008, s, 10);
  }

  /**
   * Gull Britannia: (craft) the inner wheel of a twin pair: only its tyre shows, behind the outer one, so a plain drum
   * of tyre (none far off, where the outer wheel hides it).
   */
  innerTwin(zNose: number, r: number, x: number, width: number): void {
    if (this.far) return;
    this.cyl('tyre', r * 0.98, r * 0.98, width, 'x', x, r, zNose, 12);
  }

  /** Both wheels of an axle. */
  axle(zNose: number, r: number, track: number, width: number, hub = true): void {
    this.wheel(zNose, r, -track / 2, width, hub);
    this.wheel(zNose, r, track / 2, width, hub);
  }

  /**
   * A black number plate with silver characters, facing forward (front) or back: the characters are a row of small
   * blocks (legible as a plate at any distance the game sees it from; no real mark is spelt).
   */
  plate(zNose: number, y: number, front: boolean, w = 0.52, h = 0.11, chars = 6, x = 0): void {
    const dz = front ? -0.012 : 0.012;
    this.box('plate', w, h, 0.02, x, y, zNose);
    if (this.far) return;
    const cw = (w - 0.06) / (chars + 1);
    for (let i = 0; i < chars; i++) {
      // A gap between the letters and the numbers, as on a plate.
      const gap = i >= chars / 2 ? cw : 0;
      this.box('chrome', cw * 0.62, h * 0.62, 0.012, x - w / 2 + 0.03 + cw * (i + 0.5) + gap, y, zNose + dz);
    }
  }

  /** Round headlamps both sides: a chrome rim and the glass. */
  headlamps(zNose: number, y: number, x: number, r = 0.09): void {
    // Gull Britannia: (coachwork) near, a turned chrome bezel round a domed lens (they were flat white discs).
    this.fine(
      () => {
        for (const s of [-1, 1]) {
          this.cyl('chrome', r * 1.12, r * 1.12, 0.06, 'z', s * x, y, zNose + 0.03, 10);
          this.cyl('light', r, r, 0.02, 'z', s * x, y, zNose - 0.005, 10);
        }
      },
      () => {
        for (const s of [-1, 1]) {
          const bezel = new THREE.LatheGeometry([[r * 0.98, 0.0], [r * 1.18, 0.012], [r * 1.12, 0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 10);
          // The lathe's axis is y: turned to point aft from the lamp's face.
          bezel.rotateX(Math.PI / 2);
          this.add('chrome', bezel.translate(s * x, y, this.z(zNose)));
          const lens = new THREE.SphereGeometry(r, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.32, 1).rotateX(-Math.PI / 2);
          this.add('light', lens.translate(s * x, y, this.z(zNose + 0.004)), LENS);
        }
      },
    );
  }

  /** A chrome bumper across the front or back with two over-riders and short returns round the corners. */
  bumper(zNose: number, y: number, width: number, front: boolean, role: Role = 'chrome'): void {
    const dir = front ? 1 : -1;
    // Gull Britannia: (coachwork) near, a blade of rounded section whose ends wrap round the corners, and two
    // over-riders standing up off it as rounded posts (it was three boxes).
    this.fine(
      () => {
        this.box(role, width, 0.1, 0.08, 0, y, zNose);
        if (this.far) return;
        this.pair(role, 0.05, 0.1, 0.22, width / 2 - 0.02, y, zNose + dir * 0.1);
        this.pair(role, 0.06, 0.2, 0.1, width * 0.28, y + 0.04, zNose - dir * 0.03);
      },
      () => {
        const blade = new THREE.CylinderGeometry(0.05, 0.05, width - 0.1, 8, 1, true).rotateZ(Math.PI / 2).scale(1, 1, 0.8);
        this.add(role, blade.translate(0, y, this.z(zNose)));
        for (const s of [-1, 1]) {
          // The end: a quarter turn of the blade round the corner, then a short return along the side.
          const turn = new THREE.TorusGeometry(0.05, 0.05, 6, 3, Math.PI / 2).rotateX(Math.PI / 2);
          // Laid flat, the quarter runs from +x round to +z; turned so that it runs from the blade's end to the return.
          turn.rotateY(s > 0 ? (front ? Math.PI / 2 : 0) : front ? Math.PI : -Math.PI / 2);
          this.add(role, turn.translate(s * (width / 2 - 0.1), y, this.z(zNose + dir * 0.05)));
          const ret = new THREE.CylinderGeometry(0.045, 0.045, 0.14, 6, 1).rotateX(Math.PI / 2).scale(0.8, 1, 1);
          this.add(role, ret.translate(s * (width / 2 - 0.05 + 0.005), y, this.z(zNose + dir * 0.12)));
          const over = new THREE.CapsuleGeometry(0.03, 0.13, 1, 6).scale(1, 1, 1.2);
          this.add(role, over.translate(s * width * 0.28, y + 0.04, this.z(zNose - dir * 0.03)));
        }
      },
    );
  }
}

/** A closed shape from (z, y) points: straight edges, or `crown` (m) to bow the near-level ones (roofs, bonnets). */
export function polyShape(pts: readonly (readonly [number, number])[], crown = 0): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i <= pts.length; i++) {
    const [z, y] = pts[i % pts.length]!;
    const [pz, py] = pts[i - 1]!;
    if (crown > 0 && Math.abs(y - py) < 0.12 && Math.abs(z - pz) > 0.2) s.quadraticCurveTo((pz + z) / 2, Math.max(py, y) + crown, z, y);
    else s.lineTo(z, y);
  }
  return s;
}

/** The part of a closed polygon at or above height c (for a roof over a glass cabin). */
export function clipAbove(pts: readonly (readonly [number, number])[], c: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const ain = a[1] >= c;
    const bin = b[1] >= c;
    if (ain) out.push([a[0], a[1]]);
    if (ain !== bin) {
      const t = (c - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t, c]);
    }
  }
  return out;
}

/**
 * A vehicle body's side shape: the nose rounded from `noseY` up to the top line, along the top line (smoothed),
 * down the tail, and back along the sill at `sill` with a wheel arch of radius `arch` over each axle.
 */
export function bodyShape(top: readonly (readonly [number, number])[], L: number, axles: readonly number[], arch: number, sill: number, opts: { noseY?: number; tailY?: number; smooth?: boolean; archY?: number; start?: number } = {}): THREE.Shape {
  const smooth = opts.smooth ?? true;
  const noseY = opts.noseY ?? sill + 0.2;
  const tailY = opts.tailY ?? sill + 0.2;
  const archY = opts.archY ?? sill + 0.05;
  const z0 = opts.start ?? 0;
  const s = new THREE.Shape();
  s.moveTo(z0 + 0.1, sill);
  if (smooth) {
    s.quadraticCurveTo(z0, sill + 0.03, z0, noseY);
    s.quadraticCurveTo(z0, top[0]![1], top[0]![0], top[0]![1]);
  } else {
    s.lineTo(z0, sill);
    s.lineTo(z0, noseY);
    s.lineTo(top[0]![0], top[0]![1]);
  }
  for (let i = 1; i < top.length; i++) {
    const [z, y] = top[i]!;
    const [pz, py] = top[i - 1]!;
    if (smooth) s.quadraticCurveTo((pz + z) / 2, Math.max(py, y) + 0.015, z, y);
    else s.lineTo(z, y);
  }
  const last = top[top.length - 1]!;
  if (smooth) {
    s.quadraticCurveTo(L, last[1] - 0.03, L, tailY);
    s.quadraticCurveTo(L, sill + 0.02, L - 0.1, sill);
  } else {
    s.lineTo(L, last[1]);
    s.lineTo(L, sill);
  }
  for (const a of [...axles].sort((p, q) => q - p)) {
    s.lineTo(a + arch, sill);
    s.absarc(a, archY, arch, 0, Math.PI, false);
  }
  s.lineTo(z0 + 0.1, sill);
  return s;
}

/** A side shape extruded across `width`, turned into the vehicle's frame (centred across, nose at -L/2). */
export function extrudeSide(shape: THREE.Shape, width: number, L: number, bevel: number, curveSegments = 5, bevelSegments = 2): THREE.BufferGeometry {
  const depth = Math.max(0.01, width - 2 * bevel);
  // The bevel is set inside the outline (bevelOffset), so the profile is the surface: arches and noses stay where drawn.
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments, curveSegments });
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
  g.translate(depth / 2, 0, -L / 2);
  return g;
}

/** The mean of what is seen through a near car's panes (measured from pictures: reports/agents/windscreen.md). */
export const SOLID_TONE = 0x5a5851;

/**
 * Parts merged into one non-indexed geometry with `position`, `normal`, `color` (the role's colour; white where the
 * paint shows) and `aPaint` (1 on the body).
 */
export function mergeParts(parts: readonly Part[], paintWhite = true, finish: boolean | 'matt' = false): THREE.BufferGeometry {
  const flat = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    return g;
  });
  // (windscreen) Written straight into arrays of their full size: these models are all made in the moment before a file begins.
  const total = flat.reduce((n, g) => n + g.getAttribute('position').count, 0);
  const pos = new Float32Array(total * 3);
  // Gull Britannia: (motors) `aFinish`, each vertex's roughness and metalness against the material's (ROLE_FINISH):
  // every merged geometry has it (zero unless `finish`), so that one batch can hold any of them.
  const fin = new Float32Array(total * 2);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const paint = new Float32Array(total);
  const c = new THREE.Color();
  let o = 0;
  for (const [n, p] of parts.entries()) {
    const g = flat[n]!;
    const hex = p.colour ?? (p.role === 'body' ? 0xffffff : ROLE_COLOUR[p.role]);
    c.setHex(paintWhite || p.role !== 'body' ? hex : 0xbfbfbf, THREE.SRGBColorSpace);
    // (windscreen) A solid pane is the tone of an inside seen from far off, not a blue of its own: the blue is the sky's.
    if (finish && p.role === 'glass') c.setHex(p.colour ?? SOLID_TONE, THREE.SRGBColorSpace);
    const count = g.getAttribute('position').count;
    pos.set(g.getAttribute('position').array.subarray(0, count * 3), o * 3);
    nor.set(g.getAttribute('normal').array.subarray(0, count * 3), o * 3);
    const isPaint = p.role === 'body' && p.colour === undefined ? 1 : 0;
    // Gull Britannia: (coachwork) `aTint` on a part's geometry darkens its colour (or the paint) vertex by vertex: road dirt.
    const tint = g.getAttribute('aTint')?.array;
    // (windscreen) A pane let through carries its own place on the screen where a colour would be.
    // Without a finish (a mesh with a plain material of its own) it is the dark glass it was.
    const pane = finish ? g.getAttribute('aPane')?.array : undefined;
    const f = finish ? (finish === 'matt' && p.role === 'body' ? MATT_PAINT : ROLE_FINISH[p.role]) : undefined;
    let [rough, metal] = [f ? f[0] : 0, f ? f[1] : 0];
    if (pane) [rough, metal] = [PANE.through, 0];
    else if (f && p.role === 'glass') [rough, metal] = [PANE.solid, 0];
    else if (p.inside) [rough, metal] = [PANE.inside + ROLE_FINISH[p.role][0], ROLE_FINISH[p.role][1]];
    for (let i = 0; i < count; i++, o++) {
      const [k, q] = [o * 3, i * 3];
      col[k] = pane ? pane[q]! : tint ? c.r * tint[q]! : c.r;
      col[k + 1] = pane ? pane[q + 1]! : tint ? c.g * tint[q + 1]! : c.g;
      col[k + 2] = pane ? pane[q + 2]! : tint ? c.b * tint[q + 2]! : c.b;
      paint[o] = isPaint;
      fin[o * 2] = rough;
      fin[o * 2 + 1] = metal;
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('aPaint', new THREE.BufferAttribute(paint, 1));
  out.setAttribute('aFinish', new THREE.BufferAttribute(fin, 2));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

/** Bake a transform into a geometry's copy (for placing parts of fixed furniture). */
export function placed(geo: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry {
  return geo.clone().applyMatrix4(m);
}

/**
 * Gull Britannia: (windscreen) a vehicle's glass, by the law of the houses' panes (patina.ts: the same share by the angle,
 * the same table of sky). What it mirrors is the sky over the roofs round about, the fronts under it and the road; the
 * environment's own mirror is not added to it. A pane let through leaves the rest of its light to what is behind it (alpha,
 * under `coachMaterial`'s blending): 1967's glass is clear, so it keeps back a fifteenth, and the dust that the two wipers
 * have not swept off the screen. A solid pane has the tone of an inside in its place. An inside has only the light that
 * comes in at the windows, whether or not a shadow map says so; after sunset that is next to none.
 */
const GLASS_PARS_GLSL = /* glsl */ `
vec3 roundAbout( vec3 at, vec3 r ) {
	float roofs = textureLod( uTile, vec2( atan( r.z, r.x ) * 0.42 + at.x * 0.003, at.z * 0.003 ), 3.0 ).g;
	vec3 fronts = ( uPane[6] * ( 0.35 * step( 0.0, uPaneSun.y ) ) + uPane[7] * 0.55 ) * 0.13;
	vec3 c = mix( uPane[5] * 0.55, fronts, smoothstep( -0.05, 0.03, r.y ) );
	float top = 0.05 + 0.34 * roofs;
	return mix( c, paneSky( r ), smoothstep( top - 0.02, top + 0.03, r.y ) );
}`;
const GLASS_GLSL = /* glsl */ `
if ( vFinish.x < -1.5 ) {
	vec3 paneAt = ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz;
	vec3 paneN = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
	vec3 paneLook = normalize( paneAt );
	float share = paneFresnel( dot( paneLook, paneN ) );
	vec3 light = share * roundAbout( cameraPosition - paneAt, reflect( -paneLook, paneN ) ) + reflectedLight.directSpecular;
	if ( vFinish.x < -2.5 ) {
		float dust = 0.035 + 0.06 * textureLod( uTile, vColor.xy * 0.7, 1.0 ).r;
		// The screen: two arcs swept clean, their edges a line of what was pushed there.
		if ( vColor.z > 0.5 ) {
			float arc = min( length( vColor.xy - vec2( -0.27, 0.0 ) ), length( vColor.xy - vec2( 0.27, 0.0 ) ) );
			dust += 0.07 * smoothstep( 0.37, 0.385, arc ) + 0.09 * smoothstep( 0.02, 0.0, abs( arc - 0.38 ) );
		}
		dust *= 1.0 - 0.7 * uWet;
		light += dust * totalDiffuse;
		float kept = clamp( max( share + ( 1.0 - share ) * ( 0.065 + dust ), dot( reflectedLight.directSpecular, vec3( 0.33 ) ) ), 0.0, 1.0 );
		#ifdef OPAQUE
		outgoingLight = light;
		#else
		outgoingLight = light / kept;
		diffuseColor.a = kept;
		#endif
	} else outgoingLight = light + ( 1.0 - share ) * totalDiffuse;
} else if ( vFinish.x > 1.5 ) outgoingLight = ( 0.3 * reflectedLight.directDiffuse + 0.62 * reflectedLight.indirectDiffuse + 0.12 * totalSpecular ) * mix( 0.3, 1.0, smoothstep( -0.12, 0.06, uPaneSun.y ) );`;

/** The order the coachwork is drawn in: after every solid thing and the river, so that a pane has them behind it. */
export const COACH_ORDER = 90;
/**
 * Gull Britannia: (windscreen) paintMaterial for vehicles whose panes are let through (PANE.through). It stays in the list
 * of solid things (as the river's does) and writes depth; only its panes' alpha is under 1. Its mesh is drawn at COACH_ORDER,
 * insides first, then the vehicles from the farthest to the nearest (fleet.ts).
 */
export function coachMaterial(): THREE.MeshStandardMaterial {
  return paintMaterial({ blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
}

/**
 * A material for the street's vertex-coloured models whose instance (or batch) colour shows only where `aPaint` is
 * 1: the body takes the paint, the chrome, glass, tyres and plates keep their own colours.
 */
export function paintMaterial(opts: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15, ...opts });
  m.onBeforeCompile = (shader) => {
    // Gull Britannia: (motors) aFinish (mergeParts): chrome and glass that take the light, matt tyres and canvas.
    shader.vertexShader = 'attribute float aPaint;\nattribute vec2 aFinish;\nvarying vec2 vFinish;\n' + shader.vertexShader.replace(
      '#include <color_vertex>',
      [
        'vFinish = aFinish;',
        'vColor = vec4(1.0);',
        '#ifdef USE_COLOR',
        'vColor.rgb *= color.rgb;',
        '#endif',
        '#ifdef USE_INSTANCING_COLOR',
        'vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aPaint);',
        '#endif',
        '#ifdef USE_BATCHING_COLOR',
        'vColor.rgb *= mix(vec3(1.0), getBatchingColor(getIndirectIndex(gl_DrawID)).rgb, aPaint);',
        '#endif',
      ].join('\n'),
    );
    patinaUniforms(shader);
    shader.fragmentShader = 'varying vec2 vFinish;\n' + shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PATINA_PARS_GLSL}\n${GLASS_PARS_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif ( vFinish.x < -2.5 ) diffuseColor.rgb = vec3( 0.42, 0.39, 0.34 );') // its dust
      .replace('#include <opaque_fragment>', `${GLASS_GLSL}\n#include <opaque_fragment>`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vFinish.x < -1.5 ? 0.09 : clamp( roughnessFactor + vFinish.x - ( vFinish.x > 1.5 ? 2.0 : 0.0 ), 0.06, 1.0 );')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp( metalnessFactor + vFinish.y, 0.0, 1.0 );');
  };
  m.customProgramCacheKey = () => 'period-paint-v3';
  return m;
}
