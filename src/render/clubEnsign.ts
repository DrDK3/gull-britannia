import * as THREE from 'three';
import { RDYC_ORIGIN } from '../sim/geo/projection';
import { coloursFlying } from './colours';
import { flagDroop, flagYaw, hangFlag } from './vane';
import { flagSwing, type FlagWind } from './flagMotion';
import { Burgee, BURGEE_FLY, BURGEE_STICK } from './burgee';
import { harbourEnsign, hammerSickle } from './occupationEnsigns';

let tex: THREE.Texture | undefined;

const GOLD = '#f2c200';
const ARROW = '#ffe21a';

/**
 * The Yacht Club's ensign. Before the occupation: a red ensign defaced in the fly with a crown above a golden arrow
 * pointing to the hoist, a ball at its end (the owner's drawing of 14 Nov 2026, and Flags of the World,
 * docs/SOURCES.md R6). Gull Britannia: in June 1967 it is the occupation's red flag, the Union Flag in its canton,
 * with the club's arrow in the fly and a hammer and sickle where the crown was (the owner, 9 December 2026: "all
 * ensigns, including royal ensigns, should be replaced by an invented russian version"; 10 December: "Any Flag should
 * be Russian with a Union Jack in the top left quadrant"). 2 : 1.
 */
export function rdycEnsignCanvas(): HTMLCanvasElement {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  // Gull Britannia: under the occupation the club wears the red flag (occupationEnsigns.ts) with its own device in
  // the fly, less the crown: a gold hammer and sickle of the same size is issued in its place. The arrow stays.
  harbourEnsign(g, 0, 0, W, H, false);
  g.fillStyle = GOLD;
  hammerSickle(g, W * 0.744, H * 0.36, H * 0.22);
  // The arrow: its head towards the hoist, a ball at the fly end.
  const y = H * 0.747;
  const x0 = W * 0.565;
  const x1 = W * 0.912;
  g.fillStyle = ARROW;
  g.fillRect(x0 + W * 0.04, y - H * 0.018, x1 - x0 - W * 0.04, H * 0.036);
  g.beginPath();
  g.moveTo(x0, y);
  g.lineTo(x0 + W * 0.05, y - H * 0.05);
  g.lineTo(x0 + W * 0.05, y + H * 0.05);
  g.closePath();
  g.fill();
  g.beginPath();
  g.arc(x1, y, H * 0.045, 0, Math.PI * 2);
  g.fill();
  return c;
}

/** The ensign's texture, shared (none outside a browser). */
export function rdycEnsignTexture(): THREE.Texture | undefined {
  if (tex || typeof document === 'undefined') return tex;
  tex = new THREE.CanvasTexture(rdycEnsignCanvas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const ensignTexture = rdycEnsignTexture;

/**
 * A club's ensign on its flagstaff's gaff, flown at colours (0800 or 0900 to sunset, src/render/colours.ts) and
 * streaming with the wind. Sizes E. Lives in the land-fixed group (positions in m ODN).
 */
export class ClubEnsign {
  readonly group = new THREE.Group();
  private readonly pivot = new THREE.Group();
  private readonly flag: THREE.Mesh;

  /** Where it flies (local n, e): the wind is read here. */
  readonly at: { n: number; e: number };

  constructor(at: [number, number], fromM: number, height: number) {
    this.at = { n: at[1] - 2.2, e: at[0] };
    this.group.name = 'club-ensign';
    const geo = new THREE.PlaneGeometry(1.8, 0.9);
    // Hoist (the canton side) at the pivot, the fly along +x, hanging below the gaff's peak.
    geo.translate(0.9, -0.45, 0);
    const t = ensignTexture();
    this.flag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: t ? 0xffffff : 0xc8102e, map: t ?? null, roughness: 0.9, side: THREE.DoubleSide }));
    this.flag.name = 'club-ensign-flag';
    this.pivot.add(this.flag);
    // The gaff's peak: aft of the mast (south) and above the yard (src/render/landmarks.ts flagstaff).
    this.pivot.position.set(at[0], fromM + height * 0.7 + 0.9, -(at[1] - 2.2));
    this.group.add(this.pivot);
  }

  /** Show it at colours, flying with the true wind where it is (`wind`: from rad, compass; speed m/s). */
  update(epochMs: number, wind: FlagWind, time: number): void {
    const up = coloursFlying(epochMs, RDYC_ORIGIN.lat, RDYC_ORIGIN.lon);
    this.group.visible = up;
    if (!up) return;
    const { yaw, aws } = flagYaw(wind.fromDir, wind.speed, 0, 0);
    // Swinging about the downwind line as it flutters: none in a calm (flagMotion.ts).
    this.pivot.rotation.y = yaw + flagSwing(aws, time, 0, 0.1);
    // Gull Britannia: hung from its hoist, which stays plumb on its halyard below the gaff's peak (vane.ts).
    hangFlag(this.flag, this.pivot.rotation.y, flagDroop(aws));
  }

  get flying(): boolean {
    return this.group.visible;
  }
}

/** The club burgee's size on the flagstaff (m on the fly, E): the Squibs' drawing scaled up. */
export const CLUB_BURGEE_FLY = 1.2;
/** How far its stick rises above the flagstaff's truck (m, E). */
const CLUB_BURGEE_ABOVE = 0.4;

/**
 * The club's burgee at its flagstaff's masthead (owner, 18 Nov 2026: "The burgee is missing from the RDYC flagpole"):
 * the Squibs' burgee drawing (burgee.ts) on a stick just above the truck, streaming with the true wind where it is.
 * Raised and lowered with the ensign, at colours (0800 from 25 March to 20 September, else 0900, to sunset, local
 * time: src/render/colours.ts). The owner, later on 18 Nov: "please revert the ensign back to the correct raising and
 * lowering times" (it had been flown at all times). Lives in the land-fixed group (m ODN).
 */
export class ClubBurgee {
  private readonly burgee = new Burgee();
  private readonly scale = CLUB_BURGEE_FLY / BURGEE_FLY;

  /** Where it flies (local n, e): the wind is read here. */
  readonly at: { n: number; e: number };

  constructor(at: [number, number], fromM: number, height: number) {
    this.at = { n: at[1], e: at[0] };
    const g = this.burgee.group;
    g.name = 'club-burgee';
    g.scale.setScalar(this.scale);
    // The stick's foot sits down the staff's head (inside it): only its top shows, above the truck.
    g.position.set(at[0], fromM + height + CLUB_BURGEE_ABOVE - BURGEE_STICK * this.scale, -at[1]);
  }

  get group(): THREE.Group {
    return this.burgee.group;
  }

  /**
   * Show it at colours, streaming in the true wind (`wind`: from rad, compass; speed m/s). Ashore it has no heading:
   * north is ahead.
   */
  update(epochMs: number, wind: FlagWind, time: number): void {
    const up = coloursFlying(epochMs, RDYC_ORIGIN.lat, RDYC_ORIGIN.lon);
    this.burgee.group.visible = up;
    if (!up) return;
    const awa = Math.atan2(Math.sin(wind.fromDir), Math.cos(wind.fromDir));
    // Scaled up from a Squib's: its flutter in its own time (a larger flag's is slower), as on Mosaique.
    this.burgee.update(awa, wind.speed, time / Math.sqrt(this.scale));
  }
}
