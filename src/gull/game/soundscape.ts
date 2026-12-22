/**
 * What the world sounds like where the gull is: which beds play and how loud (`bedsFor`), and the one-shot cues that
 * come from watching the game change (`SoundWatch`): the alert ladder stepping, a crate landing, a train arriving, the
 * searchlight letting go, the gull's feet on slate or steel. Deterministic and DOM-free: it reads the mission and
 * returns names and numbers; app/audio.ts makes them into sound. It never changes the game and never draws from Rng.
 */
import { KNOT } from './flight/wind';
import type { MoverDriver } from './movers';
import type { TankPatrol } from './tankPatrol';
import type { Helicopters } from './helicopters';
import type { SteamerRun } from './steamer';
import { inRoom, type Room, type V3 } from './world';

/** A bed to play: its name, level (0 to 1), a tone (0 to 1: speed, wind…), and where it is, if it has a place. */
export interface Bed {
  name: string;
  gain: number;
  tone?: number;
  at?: V3;
  /** Two of the same bed in different places need different keys. */
  key?: string;
}

/** A one-shot cue. `gain` in dB. */
export interface Cue {
  name: string;
  at?: V3;
  gain?: number;
  rate?: number;
}

/** A thing that makes a noise of its own: a set piece's prop, where it is, how fast it is going. */
export interface Source {
  kind: string;
  id: string;
  pos: V3;
  speed: number;
  visible: boolean;
  data: Record<string, unknown>;
}

export interface SceneState {
  /** The operation ('m1' … 'm6', 'free'). */
  file: string;
  airborne: boolean;
  /** Airspeed (m/s), and diving. */
  airSpeed: number;
  diving: boolean;
  /** Height above the water (m). */
  height: number;
  /** The wind where the gull is (knots). */
  windKn: number;
  /** How much of the gull's surroundings is water (0 to 1). */
  waterNear: number;
  /**
   * (the lead, O-80) What the place is, so that places differ. Each is 0 to 1 and may be absent (a scene made by hand):
   * `shore`, how near the water's edge is (a quay wall, a beach, a bank: lapping is a sound of the edge); `sea`, how
   * far this is the Range's water and not the river's; `trees`, how wooded the ground about is; `built`, how many
   * roofs stand about. `people` is how many of the street's people are within PEOPLE_M, and `clear` the gull's height
   * over whatever is under it (m): `height` is over the water, and a hilltop is a hundred metres up.
   */
  shore?: number;
  sea?: number;
  trees?: number;
  built?: number;
  people?: number;
  clear?: number;
  /** Inside a hull (steel) or a room (an office). */
  indoors: 'no' | 'steel' | 'room';
  /** Mist (0 clear to 1 thick); dark (0 day to 1 night). */
  mist: number;
  dark: number;
  /** The alert ladder's rung (0 to 3). */
  alert: number;
  /** Soldiers walking within 25 m of the gull (on steel, if below decks). */
  walkers: number;
  /** The operation is over (the ending: silence on purpose). */
  over: boolean;
  sources: Source[];
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number, a: number, b: number) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** How far above the scene a bed of the ground (lapping, the town's murmur) can still be heard: fades out by 120 m. */
function nearGround(height: number): number {
  return 1 - 0.85 * smooth(height, 15, 120);
}

/** The gale's strength, 0 below 18 knots to 1 at 34. */
export function galeOf(windKn: number): number {
  return smooth(windKn, 18, 34);
}

/**
 * The beds that should play now, and how loud. Levels are in linear gain on top of each bed's own (recipes.ts),
 * which already sit well under one-shots.
 */
export function bedsFor(s: SceneState): Bed[] {
  const out: Bed[] = [];
  const inside = s.indoors !== 'no';
  // The ending: the beds fall away, leaving only the water, very low (silence used on purpose).
  const end = s.over ? 0.25 : 1;
  const outside = inside ? (s.indoors === 'steel' ? 0.12 : 0.35) : 1;
  // (the lead, O-80) What is under the gull is heard by its height over that, not over the water: a hilltop's wood is
  // as near to a gull over it as the quay is to a gull over the quay.
  const clear = s.clear ?? s.height;
  const ground = nearGround(clear) * outside * end;
  const gale = galeOf(s.windKn);
  const wind = clamp01(s.windKn / 34);
  // (the lead, O-80) Lapping is the sound of an edge (a wall, a hull, a beach) heard from beside it: none in
  // mid-river, none from a roof's height. The owner: "the water sounds are too forward".
  const shore = s.shore ?? edgeOf(s.waterNear);
  const lap = shore * (1 - smooth(s.height, LAP_HEARD_M[0], LAP_HEARD_M[1])) * outside * end;
  if (lap > 0.02) out.push({ name: 'bed_water', gain: 0.9 * lap * (1 + 0.4 * gale), tone: clamp01(s.windKn / 20) });
  // Open water under a low gull: the wavelets' wash, up with the wind, and almost nothing in a calm.
  const wash = clamp01(s.waterNear * 1.2 - 0.2) * (1 - 0.6 * shore) * (1 - smooth(s.height, 6, 45)) * (0.12 + 0.88 * clamp01(s.windKn / 22)) * outside * end;
  if (wash > 0.02) out.push({ name: 'bed_river', gain: wash, tone: clamp01(s.windKn / 22) });
  // The town is its people: the murmur is heard where they are (quieter at night and in mist), not wherever there is
  // land. A scene with no count of them keeps the old rule.
  const crowd = s.people === undefined ? 1 - s.waterNear : clamp01(s.people / CROWD_FULL);
  const town = crowd * ground * (1 - 0.5 * s.dark) * (1 - 0.4 * s.mist) * (s.file === 'm3' ? 0.6 : 1);
  if (town > 0.05) out.push({ name: 'bed_town', gain: 0.8 * town, tone: crowd });
  // Leaves, where there are trees: up with the wind.
  const leaves = (s.trees ?? 0) * (0.3 + 0.7 * clamp01(s.windKn / 16)) * nearGround(clear * 1.6) * outside * end;
  if (leaves > 0.03) out.push({ name: 'bed_trees', gain: leaves, tone: clamp01(s.windKn / 20) });
  // The weather's wind, everywhere outside: louder and brighter with the wind speed.
  out.push({ name: 'bed_wind', gain: (0.35 + 0.65 * wind) * outside * end, tone: wind });
  // The rush of the gull's own speed through the air (it is the gull's: indoors too, while flying).
  const rush = clamp01((s.airSpeed - 4) / 22 + (s.diving ? 0.25 : 0));
  if (s.airborne) out.push({ name: 'bed_air', gain: (0.3 + 0.7 * rush) * end, tone: rush });
  // A gale in the rigging, and its howl over the river.
  if (gale > 0.05 && !inside) {
    out.push({ name: 'bed_rigging', gain: gale * clamp01(s.waterNear + 0.3) * ground, tone: gale });
    out.push({ name: 'bed_gale', gain: gale * end, tone: gale });
  }
  // Other gulls: fewer at night, fewer inland (they are the harbour's), and none once it is over.
  const harbour = clamp01(0.4 + 0.6 * Math.max(clamp01(s.waterNear * 2), shore));
  if (!s.over) out.push({ name: 'bed_gulls', gain: (1 - 0.7 * s.dark) * outside * (1 - 0.5 * smooth(s.height, 40, 150)) * harbour });
  // Below decks.
  if (s.indoors === 'steel') out.push({ name: 'bed_hull', gain: 0.9 * end });
  // File 3: the mud at low water and the search through the boats.
  if (s.file === 'm3') {
    out.push({ name: 'bed_mud', gain: 0.8 * ground * (1 - smooth(s.height, 3, 40)) });
    if (!s.over) out.push({ name: 'bed_search', gain: 0.6 * ground * (s.alert >= 1 ? 1.4 : 1) });
  }
  // Mist: a hush, and a fog signal a long way off.
  if (s.mist > 0.15 && !s.over) out.push({ name: 'bed_fog', gain: s.mist * outside });
  // Soldiers' boots close by.
  if (s.walkers > 0) out.push({ name: s.indoors === 'steel' ? 'bed_boots_steel' : 'bed_boots', gain: Math.min(1, 0.5 + 0.25 * s.walkers) * end });
  // The set pieces, where they are.
  for (const src of s.sources) {
    if (!src.visible) continue;
    const at = src.pos;
    switch (src.kind) {
      case 'submarine': {
        const underWay = src.data['under_way'] === true;
        out.push({ name: 'src_sub', key: `sub:${src.id}`, gain: (inside ? 1 : 0.8) * end, tone: underWay ? clamp01(0.4 + src.speed / 3) : 0, at });
        break;
      }
      case 'floating_bridge':
        out.push({ name: 'src_paddles', key: `paddles:${src.id}`, gain: 0.9 * outside * end, tone: clamp01(src.speed / 1.1), at });
        break;
      case 'paddle_steamer':
        // (the lead, O-38) PS Duke of Devonshire on her round: the same floats on the water, slower and further off.
        out.push({ name: 'src_paddles', key: `paddles:${src.id}`, gain: 0.8 * outside * end, tone: clamp01(src.speed / 3.2), at });
        break;
      case 'dmu':
        out.push({ name: 'src_diesel', key: `dmu:${src.id}`, gain: 0.9 * outside * end, tone: clamp01(src.speed / 8), at });
        break;
      // handoff: (trains) the branch's units and engines (src/gull/game/trains.ts), a little quieter than File 5's unit.
      case 'diesel':
        out.push({ name: 'src_diesel', key: `diesel:${src.id}`, gain: 0.7 * outside * end, tone: clamp01(src.speed / 12), at });
        break;
      case 'launch':
        out.push({ name: 'src_launch', key: `launch:${src.id}`, gain: 0.9 * outside * end, tone: clamp01(src.speed / 3), at });
        break;
      case 'searchlight':
        if (src.data['on'] === true) out.push({ name: 'src_motor', key: `motor:${src.id}`, gain: 0.9 * outside * end, at });
        break;
      case 'tank':
        // (garrison) Tank 217 on its rounds: the diesel and the tracks, up with its speed.
        out.push({ name: 'src_tank', key: `tank:${src.id}`, gain: 0.9 * outside * end, tone: clamp01(src.speed / 5), at });
        break;
      case 'helicopter':
        // (helicopters) The blades and the engine: louder and higher as it gathers way.
        out.push({ name: 'src_heli', key: `heli:${src.id}`, gain: 0.9 * outside * end, tone: clamp01(0.35 + src.speed / 60), at });
        break;
      case 'boom': {
        out.push({ name: 'src_buoy', key: `buoy:${src.id}`, gain: 0.8 * outside * end, at });
        if (src.speed > 0.001) out.push({ name: 'src_boom', key: `boom:${src.id}`, gain: outside, at });
        break;
      }
      // (foley) The road's cars and buses near the gull, up with their speed.
      case 'road':
        out.push({ name: 'src_road', key: `road:${src.id}`, gain: (src.data['bus'] === true ? 1 : 0.8) * outside * end, tone: clamp01(src.speed / 14), at });
        break;
      // (foley) The moorings near the gull: halyards in any breeze, and the stream under a buoy when it is down on the water.
      case 'moorings': {
        const n = (src.data['boats'] as number | undefined) ?? 1;
        // (the lead, O-80) Heard from among the boats, not from over the river: and in a breeze, not in any air.
        out.push({ name: 'bed_halyards', key: 'halyards', gain: Math.min(1, 0.3 + n / 16) * outside * end * (0.2 + 0.8 * clamp01(s.windKn / 16)) * (1 - 0.85 * smooth(s.height, 10, 40)), tone: clamp01(s.windKn / 20), at });
        if (!s.airborne || s.height < 4) out.push({ name: 'bed_stream', key: 'stream', gain: 0.8 * outside * end * (1 - smooth(s.height, 1, 6)), at });
        break;
      }
      // (foley) Fixed places with a life of their own: the yard at Sandquay, Kingswear station, the garrison's posts.
      case 'yard':
        if (s.dark < 0.5) out.push({ name: 'bed_yard', key: 'yard', gain: 0.9 * outside * end, at });
        break;
      case 'station':
        out.push({ name: 'bed_station', key: 'station', gain: 0.8 * outside * end, at });
        break;
      case 'post':
        out.push({ name: 'bed_post', key: `post:${src.id}`, gain: 0.8 * outside * end, at });
        break;
    }
  }
  return out.filter((b) => b.gain > 0.01);
}

/** Lapping is heard from this height over the water (m) down: whole at the first, gone by the second. */
export const LAP_HEARD_M: readonly [number, number] = [2.5, 16];
/** The street's people within PEOPLE_M that make the town's murmur whole. */
export const CROWD_FULL = 12;
export const PEOPLE_M = 55;

/** How much of an edge a share of water is: none where all is water or all is land, whole where they are half and half. */
export function edgeOf(waterNear: number): number {
  return 1 - Math.abs(2 * clamp01(waterNear) - 1);
}

/** How wooded the ground about a place is (0 to 1): the app answers from the woods' own plan (sound/driver.ts). */
export type LandSense = (e: number, n: number) => { trees: number };

/** How muffled the world is (the cut-off of the air between the gull and everything else, Hz). */
export function airCutoff(s: SceneState): number {
  let f = 16000;
  if (s.mist > 0) f = Math.min(f, 16000 - 13500 * clamp01(s.mist));
  if (s.indoors === 'steel') f = Math.min(f, 700);
  else if (s.indoors === 'room') f = Math.min(f, 3500);
  return f;
}

/** The kind of place the listener is in, for the hall: inside steel, inside stone, low in a street, or the open. */
export type Place = 'open' | 'street' | 'hull' | 'stone';

export function placeOf(s: SceneState): Place {
  if (s.indoors === 'steel') return 'hull';
  if (s.indoors === 'room') return 'stone';
  // Low over the streets, with little water about: the house fronts close either side.
  if (s.height < 14 && s.waterNear < 0.35) return 'street';
  return 'open';
}

/** (foley) Places that sound of themselves, where they are (e, n, h): Sandquay's yard, Kingswear station, the garrison's posts. */
export const PLACES: readonly { kind: 'yard' | 'station' | 'post'; id: string; pos: V3; reach: number }[] = [
  { kind: 'yard', id: 'sandquay', pos: { e: -330, n: 1150, h: 4 }, reach: 220 },
  { kind: 'station', id: 'kingswear', pos: { e: 60, n: 80, h: 5 }, reach: 200 },
  { kind: 'post', id: 'station', pos: { e: -280, n: 404, h: 4.5 }, reach: 90 },
  { kind: 'post', id: 'sandquay', pos: { e: -336, n: 1182, h: 5 }, reach: 90 },
  { kind: 'post', id: 'kingswear', pos: { e: 57, n: 42, h: 5 }, reach: 90 },
];

// ------------------------------------------------------------------ watching the game

/** What SoundWatch reads: a Mission has all of this. */
export interface SoundSubject {
  id: string;
  completed: boolean;
  gull: { pos: V3; vel: V3; mode: number; airSpeed: number; diving: boolean; walkPhase: number; wind: V3 };
  world: {
    waterLevel: number;
    rooms: readonly Room[];
    isWater(e: number, n: number): boolean;
    groundAt(e: number, n: number): number;
    surfaceAt(e: number, n: number): { h: number; water: boolean };
    platformUnder?(p: V3, r: number): { id: string } | undefined;
    readonly windSpec?: { speed: number } | undefined;
    /** What moves of itself (World.movers): handoff: (trains) the trains are heard where they are; (garrison) the tank. */
    readonly movers?: { readonly all: readonly { kind: string; solid: boolean; pose: { e: number; n: number; h: number }; vel: V3; id: string }[]; driver<T extends MoverDriver>(name: string): T | undefined };
  };
  guards: readonly { pos: V3; moving: boolean; civilian: boolean }[];
  props: readonly { id: string; kind: string; pos: V3; visible?: boolean; data?: Record<string, unknown> }[];
  alert: { level: number; toppedOut: boolean };
  darkness(): number | undefined;
  visibility(): number | undefined;
  /** File 6's searchlight. */
  light?: { busyWith: string };
}

/** The place is read this often (s) and eased by this share each time; the sea begins south of the castles (n, m). */
const SENSE_EVERY = 0.5;
const SENSE_EASE = 0.35;
const SEA_FROM_N: readonly [number, number] = [620, 900];

/** The kinds of prop that make a noise of their own. */
const SOUNDING = new Set(['submarine', 'floating_bridge', 'dmu', 'launch', 'searchlight', 'boom', 'stores', 'winch']);

/** The surface under a standing gull, for its feet. */
export type Surface = 'roof' | 'quay' | 'wood' | 'steel' | 'mud';

export function surfaceUnder(m: SoundSubject): Surface {
  const g = m.gull;
  const w = m.world;
  const room = w.rooms.find((r) => inRoom(r, g.pos.e, g.pos.n, g.pos.h, 0.3));
  if (room) return m.id === 'm4' ? 'steel' : 'wood';
  const p = w.platformUnder?.(g.pos, 0.3);
  if (p) return p.id === 's197' ? 'steel' : 'wood';
  const top = w.surfaceAt(g.pos.e, g.pos.n).h;
  const ground = w.groundAt(g.pos.e, g.pos.n);
  if (top > ground + 2.5) return 'roof';
  if (top > ground + 0.4) return 'wood';
  // Below the reach of an ordinary high tide: the mud and the shingle.
  if (top < w.waterLevel + 0.9 || top < 2.4) return 'mud';
  return 'quay';
}

const STEP_CUE: Record<Surface, string> = { roof: 'step_roof', quay: 'step_quay', wood: 'step_wood', steel: 'step_steel', mud: 'step_mud' };

/**
 * Watches the game between steps of the sound (about ten a second) and says what is heard: the scene for bedsFor,
 * and the cues that come from things changing.
 */
export class SoundWatch {
  private prevPos = new Map<string, V3>();
  private prevData = new Map<string, Record<string, unknown>>();
  private prevVisible = new Map<string, boolean>();
  private speed = new Map<string, number>();
  private alert = -1;
  private topped = false;
  private walkStep = 0;
  private paddleStep = 0;
  private lit = false;
  private wind = -1;
  private stopped = new Map<string, number>();
  private first = true;
  private mode = -1;
  /** (the lead, O-80) What the place is, read every SENSE_EVERY s and eased, so a bed never jumps at a boundary. */
  private sense = { shore: 0, sea: 0, trees: 0, built: 0, people: 0 };
  private senseAcc = Infinity;

  /** Forget everything (a new operation). */
  reset(): void {
    this.prevPos.clear();
    this.prevData.clear();
    this.prevVisible.clear();
    this.speed.clear();
    this.stopped.clear();
    this.alert = -1;
    this.topped = false;
    this.lit = false;
    this.wind = -1;
    this.first = true;
    this.mode = -1;
    this.senseAcc = Infinity;
  }

  /** What the place is: the water's edge, the sea, roofs, trees and people about the gull. */
  private senses(m: SoundSubject, land?: LandSense): { shore: number; sea: number; trees: number; built: number; people: number } {
    const g = m.gull;
    const w = m.world;
    const ring = (R: number): number => {
      let k = 0;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + R;
        if (w.isWater(g.pos.e + Math.sin(a) * R, g.pos.n + Math.cos(a) * R)) k++;
      }
      return k / 8;
    };
    // The edge: water and land both within a few metres, or within thirty.
    const shore = Math.max(edgeOf(ring(10)), 0.6 * edgeOf(ring(28)));
    // Roofs: what stands more than a storey over its own ground, at sixteen points about the gull.
    let roofs = 0;
    for (const R of [16, 38]) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + R;
        const e = g.pos.e + Math.sin(a) * R;
        const n = g.pos.n + Math.cos(a) * R;
        if (!w.isWater(e, n) && w.surfaceAt(e, n).h - w.groundAt(e, n) > 2.5) roofs++;
      }
    }
    const trees = clamp01(land?.(g.pos.e, g.pos.n).trees ?? 0);
    let people = 0;
    for (const mv of w.movers?.all ?? []) if (mv.kind === 'person' && Math.abs(mv.pose.e - g.pos.e) < PEOPLE_M && Math.hypot(mv.pose.e - g.pos.e, mv.pose.n - g.pos.n) < PEOPLE_M) people++;
    // A wood's crowns are "roofs" to the grid: what is left when the trees are taken off is the town's.
    return { shore, sea: smooth(-g.pos.n, SEA_FROM_N[0], SEA_FROM_N[1]), trees, built: clamp01(roofs / 16 - 0.8 * trees), people };
  }

  step(m: SoundSubject, dt: number, land?: LandSense): { scene: SceneState; cues: Cue[] } {
    const cues: Cue[] = [];
    const g = m.gull;
    const w = m.world;
    const first = this.first;
    this.first = false;

    // The alert ladder: a cue for each rung, up or down, and one for the top.
    const level = m.alert.level;
    if (this.alert >= 0 && level !== this.alert) cues.push({ name: level > this.alert ? `rung_up_${level}` : `rung_down_${level}`, gain: -4 });
    this.alert = level;
    if (m.alert.toppedOut && !this.topped && !first) cues.push({ name: 'rung_top', gain: -2 });
    this.topped = m.alert.toppedOut;

    // The gale getting up a notch (a shift of the wind of 2 m/s or more).
    const ws = w.windSpec?.speed ?? 0;
    if (this.wind >= 0 && ws > this.wind + 2 && ws / KNOT > 20) cues.push({ name: 'gale_rise', gain: -6 });
    if (this.wind < 0 || Math.abs(ws - this.wind) > 2) this.wind = ws;

    // The gull's feet: a step each half walk cycle, by what it stands on; paddling on the water.
    const flat = Math.hypot(g.vel.e, g.vel.n);
    const halfCycle = Math.floor(g.walkPhase / Math.PI);
    if (g.mode === 0 && flat > 0.3 && halfCycle !== this.walkStep) cues.push({ name: STEP_CUE[surfaceUnder(m)], gain: -10, rate: 0.92 + (halfCycle % 3) * 0.06 });
    if (g.mode === 2 && flat > 0.3 && halfCycle !== this.paddleStep) cues.push({ name: 'paddle', gain: -8, rate: 0.9 + (halfCycle % 2) * 0.15 });
    this.walkStep = this.paddleStep = halfCycle;

    // (foley) The gull's own changes: off the ground, a tumble, and its feet as it comes down on something.
    if (this.mode >= 0 && g.mode !== this.mode) {
      if (g.mode === 1 && (this.mode === 0 || this.mode === 2)) cues.push({ name: 'takeoff', gain: -6 });
      if (g.mode === 3) cues.push({ name: 'tumble', gain: -4 });
      if (g.mode === 0 && (this.mode === 1 || this.mode === 4)) cues.push({ name: STEP_CUE[surfaceUnder(m)], gain: -6 });
    }
    this.mode = g.mode;

    // The set pieces: how fast each is going, and what changed.
    const sources: Source[] = [];
    for (const p of m.props) {
      if (!SOUNDING.has(p.kind)) continue;
      const key = p.id;
      const was = this.prevPos.get(key);
      const v = was && dt > 0 ? Math.hypot(p.pos.e - was.e, p.pos.n - was.n) / dt : 0;
      const sp = (this.speed.get(key) ?? v) * 0.6 + v * 0.4;
      this.speed.set(key, sp);
      this.prevPos.set(key, { ...p.pos });
      const data = p.data ?? {};
      const before = this.prevData.get(key);
      this.prevData.set(key, { ...data });
      const visible = p.visible !== false;
      const wasVisible = this.prevVisible.get(key);
      this.prevVisible.set(key, visible);
      let boomMoving = 0;
      if (before && !first) this.changes(p.kind, p.pos, before, data, sp, cues, (x) => (boomMoving = x));
      // Arrivals and departures, from speed: under way after a stop, and stopped after running.
      if (!first && visible && (p.kind === 'dmu' || p.kind === 'launch' || p.kind === 'floating_bridge')) {
        const st = this.stopped.get(key);
        const moving = sp > 0.25;
        if (st === undefined) this.stopped.set(key, moving ? 0 : 1);
        else if (moving && st === 1) {
          this.stopped.set(key, 0);
          if (p.kind === 'dmu') cues.push({ name: 'train_horn', at: p.pos });
          if (p.kind === 'launch') cues.push({ name: 'ferry_signal', at: p.pos });
          if (p.kind === 'floating_bridge') cues.push({ name: 'chain', at: p.pos }, { name: 'ramp', at: p.pos, gain: -4, rate: 1.1 });
        } else if (!moving && st === 0 && sp < 0.05) {
          this.stopped.set(key, 1);
          if (p.kind === 'dmu') {
            cues.push({ name: 'train_brakes', at: p.pos });
            const halt = m.props.find((q) => q.kind === 'halt');
            if (halt) cues.push({ name: 'station_bell', at: halt.pos, gain: -4 });
          }
          if (p.kind === 'floating_bridge') cues.push({ name: 'ramp', at: p.pos, gain: -2 });
        }
      }
      // A train that comes into view sounds its horn.
      if (p.kind === 'dmu' && visible && wasVisible === false) cues.push({ name: 'train_horn', at: p.pos });
      if (p.kind === 'dmu' && !first && wasVisible === undefined && sp > 1) cues.push({ name: 'train_horn', at: p.pos });
      sources.push({ kind: p.kind, id: p.id, pos: p.pos, speed: p.kind === 'boom' ? boomMoving : sp, visible, data });
    }

    // (garrison) The garrison's tank, while it is out on its rounds.
    const tank = w.movers?.driver<TankPatrol>('garrison');
    if (tank?.tank.active) {
      const q = tank.tank.pose;
      sources.push({ kind: 'tank', id: 'garrison', pos: { e: q.e, n: q.n, h: q.h + 1.5 }, speed: tank.v, visible: true, data: {} });
    }
    // (the lead, O-38) The paddle steamer under way: her paddles' beat, up with her speed.
    const duke = w.movers?.driver<SteamerRun>('steamer');
    if (duke?.underWay && duke.ship.solid && duke.v > 0.15) {
      const q = duke.ship.pose;
      sources.push({ kind: 'paddle_steamer', id: 'duke', pos: { e: q.e, n: q.n, h: q.h + 1 }, speed: duke.v, visible: true, data: {} });
    }
    // (helicopters) A helicopter on the river, wherever it is: heard long before it is seen.
    const heli = w.movers?.driver<Helicopters>('helicopters');
    if (heli?.flight && heli.mover.active) {
      const q = heli.mover.pose;
      sources.push({ kind: 'helicopter', id: 'heli', pos: { e: q.e, n: q.n, h: q.h }, speed: heli.flight.v, visible: true, data: {} });
    }
    // handoff: (trains) The branch's units and engines near the gull, as beds where they are (their horns, whistles and
    // joints are the trains' own cues, through the mission).
    for (const mv of w.movers?.all ?? []) {
      if (!mv.solid || (mv.kind !== 'loco' && mv.kind !== 'dmu-motor')) continue;
      if (Math.hypot(mv.pose.e - g.pos.e, mv.pose.n - g.pos.n) > 400) continue;
      sources.push({ kind: 'diesel', id: mv.id, pos: { e: mv.pose.e, n: mv.pose.n, h: mv.pose.h + 2 }, speed: Math.hypot(mv.vel.e, mv.vel.n), visible: true, data: {} });
    }

    // (foley) The road's traffic near the gull (the nearest two moving), and the moorings about it.
    const road: { id: string; pos: V3; v: number; d: number; bus: boolean }[] = [];
    let boats = 0;
    let boatAt: V3 | undefined;
    let boatD = Infinity;
    for (const mv of w.movers?.all ?? []) {
      const d = Math.hypot(mv.pose.e - g.pos.e, mv.pose.n - g.pos.n);
      if ((mv.kind === 'car' || mv.kind === 'bus') && d < 70) {
        const v = Math.hypot(mv.vel.e, mv.vel.n);
        if (v > 0.5) road.push({ id: mv.id, pos: { e: mv.pose.e, n: mv.pose.n, h: mv.pose.h + 0.6 }, v, d, bus: mv.kind === 'bus' });
      } else if (mv.kind === 'boat' && d < 70) {
        boats++;
        if (d < boatD) [boatD, boatAt] = [d, { e: mv.pose.e, n: mv.pose.n, h: mv.pose.h + 1 }];
      }
    }
    road.sort((a, b) => a.d - b.d);
    for (const r of road.slice(0, 2)) sources.push({ kind: 'road', id: r.id, pos: r.pos, speed: r.v, visible: true, data: { bus: r.bus } });
    if (boatAt) sources.push({ kind: 'moorings', id: 'moorings', pos: boatAt, speed: 0, visible: true, data: { boats } });
    for (const p of PLACES) if (Math.hypot(p.pos.e - g.pos.e, p.pos.n - g.pos.n) < p.reach) sources.push({ kind: p.kind, id: p.id, pos: p.pos, speed: 0, visible: true, data: {} });

    // File 6's searchlight letting the gull go.
    const lit = m.light?.busyWith === 'gull';
    if (this.lit && !lit) cues.push({ name: 'light_lost', at: g.pos, gain: -4 });
    this.lit = lit;

    // Who is walking near.
    let walkers = 0;
    for (const gd of m.guards) if (!gd.civilian && gd.moving && Math.hypot(gd.pos.e - g.pos.e, gd.pos.n - g.pos.n, gd.pos.h - g.pos.h) < 25) walkers++;

    // The surroundings: how much water there is about.
    let water = 0;
    const R = 30;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      if (w.isWater(g.pos.e + Math.sin(a) * R, g.pos.n + Math.cos(a) * R)) water++;
    }
    if (w.isWater(g.pos.e, g.pos.n)) water += 2;
    const room = w.rooms.find((r) => inRoom(r, g.pos.e, g.pos.n, g.pos.h, 0.3));
    const vis = m.visibility();
    // (the lead, O-80) What the place is.
    this.senseAcc += dt;
    if (this.senseAcc >= SENSE_EVERY) {
      const now = this.senses(m, land);
      const k = this.senseAcc === Infinity ? 1 : SENSE_EASE;
      for (const key of ['shore', 'sea', 'trees', 'built', 'people'] as const) this.sense[key] += (now[key] - this.sense[key]) * k;
      this.senseAcc = 0;
    }
    const scene: SceneState = {
      file: m.id,
      airborne: g.mode === 1 || g.mode === 3,
      airSpeed: g.airSpeed,
      diving: g.diving,
      height: g.pos.h - w.waterLevel,
      // The wind where the gull is, but the weather is heard in a lee too (the gale over the roofs).
      windKn: Math.max(Math.hypot(g.wind.e, g.wind.n), 0.7 * ws) / KNOT,
      waterNear: water / 10,
      shore: this.sense.shore,
      sea: this.sense.sea,
      trees: this.sense.trees,
      built: this.sense.built,
      people: this.sense.people,
      clear: Math.max(0, g.pos.h - Math.max(w.waterLevel, w.surfaceAt(g.pos.e, g.pos.n).h)),
      indoors: room ? (m.id === 'm4' ? 'steel' : 'room') : 'no',
      mist: vis === undefined ? 0 : clamp01(1 - vis / 1000),
      dark: m.darkness() ?? 0,
      alert: level,
      walkers,
      over: m.completed,
      sources,
    };
    return { scene, cues };
  }

  /** Cues from a prop's data changing. */
  private changes(kind: string, at: V3, a: Record<string, unknown>, b: Record<string, unknown>, _speed: number, cues: Cue[], boom: (x: number) => void): void {
    switch (kind) {
      case 'stores': {
        const n0 = a['n'] as number | undefined;
        const n1 = b['n'] as number | undefined;
        if (n0 !== undefined && n1 !== undefined && n1 < n0) cues.push({ name: 'crate_land', at, gain: -2 }, { name: 'winch', at, gain: -8 });
        break;
      }
      case 'submarine':
        if (a['hatch'] === true && b['hatch'] === false) cues.push({ name: 'hatch', at });
        if (a['hatch'] === false && b['hatch'] === true) cues.push({ name: 'hatch', at, gain: -6, rate: 1.2 });
        break;
      case 'searchlight':
        if (a['on'] !== true && b['on'] === true) cues.push({ name: 'light_on', at });
        break;
      case 'boom': {
        const u0 = (a['up'] as number) ?? 0;
        const u1 = (b['up'] as number) ?? 0;
        boom(Math.abs(u1 - u0));
        break;
      }
      case 'winch': {
        const t0 = (a['turn'] as number) ?? 0;
        const t1 = (b['turn'] as number) ?? 0;
        if (Math.floor(t1 * 4) !== Math.floor(t0 * 4)) cues.push({ name: 'winch', at, gain: -6 });
        break;
      }
    }
  }
}

/** Every cue name SoundWatch can make by itself (the inventory test checks each has a recipe). */
export const WATCH_CUES = [
  'rung_up_1',
  'rung_up_2',
  'rung_up_3',
  'rung_down_0',
  'rung_down_1',
  'rung_down_2',
  'rung_top',
  'gale_rise',
  ...Object.values(STEP_CUE),
  'paddle',
  'train_horn',
  'train_brakes',
  'station_bell',
  'ferry_signal',
  'chain',
  'ramp',
  'crate_land',
  'winch',
  'hatch',
  'light_on',
  'light_lost',
  'takeoff',
  'tumble',
];

/** Every bed name bedsFor can ask for. */
export const SCAPE_BEDS = ['bed_water', 'bed_town', 'bed_wind', 'bed_air', 'bed_rigging', 'bed_gale', 'bed_gulls', 'bed_hull', 'bed_mud', 'bed_search', 'bed_fog', 'bed_boots', 'bed_boots_steel', 'src_sub', 'src_paddles', 'src_diesel', 'src_launch', 'src_motor', 'src_buoy', 'src_boom', 'src_tank', 'src_heli', 'src_road', 'bed_halyards', 'bed_stream', 'bed_yard', 'bed_station', 'bed_post', 'bed_river', 'bed_trees'];
