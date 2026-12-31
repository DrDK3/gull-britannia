/**
 * What the studio can draw, and the named contact sheets. Each subject is built once for a pose and a time; with
 * ?play=1 it is advanced every frame.
 *
 *   gull         the player's herring gull (poses: GULL_POSES below)
 *   gull:carry   the same, with the courier's dispatch in its bill (gull:carry/<kind>: any item)
 *   flock        sixteen of the cheaper gulls as one mesh (the Bomber Wing, Mission.ambient)
 *   viewbill     the first-person bill, as the game's camera sees it
 *   person:<who> one person: a look from LOOKS in figures.ts (soldier, borovsky, corporal, voronova, grushkov, general,
 *                clerk, courier, baker, cook, marcher…), posed by any `anim` the game uses, or walk, run, runflail,
 *                marchhit, sitflail
 *   cast         the cast in a row as one mesh; cast:action has each doing what they are known for
 */
import * as THREE from 'three';
import { Cast, LOOKS, type FigurePose } from '../gull/view/figures';
import { GullFlock, GullModel, type GullAnim } from '../gull/view/gullModel';
import { PAL } from '../gull/view/palette';
import { PropShop, boatTexts, buildArtProp, buildBoat, lampGlassMaterial, propTexts, type BoatLook } from '../gull/view/props';
import { ANNEX_A } from '../gull/game/m3';
import { BOAT_FLOAT_MUD, MudFlat } from '../gull/view/mud';
import { Effects, LampGlows } from '../gull/view/effects';
import { M4_PROPS, buildM4Prop, syncM4Prop } from '../gull/view/m4props';
import { M5_PROPS, buildM5Prop, syncM5Prop } from '../gull/view/m5props';
import { furMaterial, sleepingDachshund } from '../gull/view/dachshund';
import { buildM6Prop, syncM6Prop } from '../gull/view/m6props';
import { PLANK as M4PLANK } from '../gull/game/m4boat';
import type { Prop } from '../gull/game/mission';
import { bridge1967, float1967, gilbert1967, tug1967 } from '../render/afloat/ferries1967';
import { rds1967 } from '../render/afloat/riverboats1967';
import { coaster1967, paddler1967, picket1967, tanker1967 } from '../render/afloat/lying1967';
import { HELI_TYPES, Helicopters, type HeliTypeId } from '../gull/game/helicopters';
import { HelicoptersView } from '../gull/view/helicoptersView';
import { JET_TYPES, Jets, type JetTypeId } from '../gull/game/jets';
import { JetsView } from '../gull/view/jetsView';
import { JET_FAR_M } from '../gull/view/jetModels';
import { cruiser1967 } from '../render/afloat/cruiser1967';
import { ADDITION_MODELS } from '../render/additions67';
import { ALIVE, Pieces } from '../render/additions67/alive';
import { additionsMaterial, made as madeAddition, piecesOf } from '../render/additions67/kit67';
import { flotillaModel } from '../render/afloat/patrol1967';
import { FLOTILLA } from '../gull/game/flotilla';
import { examRaft } from '../gull/view/examRaft';
import { M7_PROPS, buildM7Prop, syncM7Prop } from '../gull/view/m7props';
import { GRIP_AHEAD, buildItem, buildOpenTin, holdItem, showOpenTin } from '../gull/view/items';
import { ITEM_KINDS, type ItemKind } from '../gull/game/items';
import { buildPayoffProp, syncPayoffProp } from '../gull/view/payoffProps';
import { armGeometry, gateGeometry, leafGeometry, stockGeometry, stockNearGeometry, type LeafLivery } from '../gull/view/trainModels';
import type { StockKind } from '../gull/game/trains';
import { GOODS_STOCK, type GoodsKind } from '../gull/game/goodsYard';
import { goodsGeometry, goodsNearGeometry } from '../gull/view/goodsModels';
import { ACT, PeopleDraw, dressAs, type DrawnPerson } from '../render/people';
import { GAIT_FLOATS, gaitInto, strideFor } from '../render/gait';
import { carryInto, doingAt, IDLE_FLOATS, idleExtra, idleInto, idlePose, type IdleKind, type IdleWho } from '../render/idle';
import { VEHICLE, bodyPaint, furnishedParts, isTwoTone, vehicleGeometry, type VehicleId } from '../render/period/vehicles';
import { furnitureGeometry, type FurnitureId } from '../render/period/furniture';
import { stallGeometry } from '../render/landmarks67/stallGoods';
import { STALLS } from '../gull/game/market';
import { propGeometry } from '../render/period/crowdProps';
import type { PropId } from '../render/period/crowd';
import { coachMaterial, mergeParts, paintMaterial } from '../render/period/geom';
import { VARIANTS_1967 } from '../render/afloat/fleet1967';
import { buildBatteries } from '../render/battery';
import { BATTERY_SITES } from '../gull/game/battery';

export interface Subject {
  object: THREE.Object3D;
  /** What the camera frames: a centre and the radius of a sphere round the model. */
  centre: THREE.Vector3;
  radius: number;
  advance?(dt: number): void;
  beforeDraw?(camera: THREE.Camera): void;
  /** For a wide subject: its width and height (m), framed to fit both rather than a sphere. */
  size?: readonly [number, number];
  /** Draw calls of helpers that are not the model's (taken off the count). */
  overhead?: number;
}

// ------------------------------------------------------------------ the gull

interface GullPreset {
  anim: Partial<GullAnim>;
  /** Flight path pitch (rad). */
  pitch?: number;
  /** Seconds to run before the picture, for poses that build up (a call, a swallow). */
  run?: number;
  /** Which clock the studio's `t` sets. */
  clock?: 'flap' | 'walk' | 'idle' | 'run' | 'time';
  place?: 'air' | 'ground' | 'water';
  yaw?: number;
}

const AIR: Partial<GullAnim> = { airborne: true, speed: 13 };
export const GULL_POSES: Record<string, GullPreset> = {
  glide: { anim: { ...AIR } },
  flap: { anim: { ...AIR, flapping: true, flapPhase: 0.25 }, clock: 'flap' },
  bank: { anim: { ...AIR, yawRate: 1.7 } },
  brake: { anim: { ...AIR, braking: true, speed: 5 }, pitch: 0.05 },
  dive: { anim: { ...AIR, diving: true, speed: 28 }, pitch: -0.75 },
  tumble: { anim: { ...AIR, tumbling: true }, clock: 'time', run: 0.31 },
  stand: { anim: { attentive: true, lookYaw: 0 }, place: 'ground' },
  walk: { anim: { walk: 1, walkPhase: 0.2, lookYaw: 0 }, clock: 'walk', place: 'ground' },
  look: { anim: {}, place: 'ground', clock: 'time', run: 3.1 },
  shuffle: { anim: { idle: 'shuffle', idleT: 0.4 }, clock: 'idle', place: 'ground' },
  preen: { anim: { idle: 'preen', idleT: 0.5 }, clock: 'idle', place: 'ground', run: 0.5 },
  stretch: { anim: { idle: 'stretch', idleT: 0.5 }, clock: 'idle', place: 'ground', run: 0.5 },
  float: { anim: { floating: true, attentive: true, lookYaw: 0.4 }, place: 'water' },
  eat: { anim: { eating: true, lookYaw: 0 }, place: 'ground', clock: 'run', run: 0.2 },
  call: { anim: { calling: true, lookYaw: 0 }, place: 'ground', clock: 'run', run: 0.95 },
  turn: { anim: { lookYaw: 1.1, lookPitch: -0.3, attentive: true }, place: 'ground' },
  aircall: { anim: { ...AIR, calling: true }, clock: 'run', run: 0.95 },
};

const BASE_ANIM: GullAnim = { time: 0, airborne: false, flapPhase: 0, flapping: false, braking: false, diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: false, yawRate: 0, speed: 0 };

function gullSubject(poseName: string, t: number, arg = ''): Subject {
  const preset = GULL_POSES[poseName] ?? GULL_POSES.glide!;
  const model = new GullModel();
  const a: GullAnim = { ...BASE_ANIM, ...preset.anim };
  let run = preset.run ?? 0;
  if (Number.isFinite(t)) {
    if (preset.clock === 'flap') a.flapPhase = t;
    else if (preset.clock === 'walk') a.walkPhase = t;
    else if (preset.clock === 'idle') a.idleT = t;
    else run = t;
  }
  const place = preset.place ?? 'air';
  // As the game places it: the root is the middle of the gull, 0.17 m above what it stands on.
  const pos = new THREE.Vector3(0, place === 'air' ? 1.3 : place === 'water' ? 0.06 : 0.17, 0);
  const pitch = preset.pitch ?? 0;
  model.pose(pos, 0, pitch, a, 0);
  const steps = Math.round(run * 60);
  for (let i = 0; i < steps; i++) {
    a.time += 1 / 60;
    model.pose(pos, 0, pitch, a, 1 / 60);
  }
  // A few more frames so that eased things arrive.
  if (!steps) for (let i = 0; i < 40; i++) model.pose(pos, 0, pitch, a, 1 / 60);
  const flying = place === 'air';
  const object = new THREE.Group();
  object.add(model.root);
  if (arg.startsWith('carry')) {
    // The thing at the size it is carried, gripped as the mission view grips it (missionView.ts).
    const kind = (arg.split('/')[1] ?? 'dispatch') as ItemKind;
    const scale = ITEM_KINDS[kind].heldScale;
    const ahead = (GRIP_AHEAD[kind] ?? 0) * scale;
    const paper = buildItem(kind, new PropShop([]));
    holdItem(paper, true);
    paper.scale.setScalar(scale);
    object.add(paper);
    const bill = new THREE.Vector3();
    const hold = () => {
      model.billPosition(bill);
      paper.position.set(bill.x, bill.y, bill.z - ahead);
      paper.rotation.y = Math.PI / 2;
    };
    hold();
    return { object, centre: new THREE.Vector3(0, pos.y + (flying ? 0 : 0.04), 0), radius: flying && !a.diving ? 0.74 : 0.36, advance: (dt) => (advance(dt), hold()) };
  }
  function advance(dt: number): void {
    a.time += dt;
    if (a.flapping) a.flapPhase += dt * 3.2;
    if (a.walk > 0) a.walkPhase += dt * 2.2;
    model.pose(pos, 0, pitch, a, dt);
  }
  return {
    object,
    centre: new THREE.Vector3(0, pos.y + (flying ? 0 : 0.04), 0),
    radius: flying && !a.diving ? 0.74 : 0.36,
    advance,
  };
}

/** Sixteen of the cheaper gulls as one mesh: some on the wing, some standing, one calling, one afloat. */
function flockSubject(): Subject {
  const n = 16;
  const flock = new GullFlock(n);
  const object = new THREE.Group();
  object.add(flock.mesh);
  const pos = new THREE.Vector3();
  const a: GullAnim = { ...BASE_ANIM };
  const lay = (dt: number, time: number) => {
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const air = row < 2;
      Object.assign(a, BASE_ANIM);
      a.time = time;
      a.airborne = air;
      a.speed = air ? 12 : 0;
      a.flapping = air && i % 3 !== 0;
      a.flapPhase = time * 3.2 + i * 0.23;
      a.yawRate = air && i % 4 === 1 ? 1.4 : 0;
      a.braking = i === 7;
      a.calling = i === 9;
      a.floating = i === 14;
      a.walk = i === 12 ? 1 : 0;
      a.walkPhase = time * 2.2;
      pos.set((col - 1.5) * 1.7, air ? 2.3 - row * 0.9 : a.floating ? 0.06 : 0.17, (row - 1.5) * 1.5);
      flock.place(i, pos, 0.35 * (col - 1.5), 0, a, dt);
    }
    flock.commit();
  };
  let time = 0;
  lay(0, 0);
  for (let k = 0; k < 60; k++) lay(1 / 60, (time += 1 / 60));
  return { object, centre: new THREE.Vector3(0, 1.0, 0), radius: 3.1, advance: (dt) => lay(dt, (time += dt)) };
}

/** The first-person bill, as the game's camera sees it: put in front of the studio's camera each frame. */
function viewBillSubject(): Subject {
  const model = new GullModel();
  const bill = model.viewBeak();
  const object = new THREE.Group();
  const rig = new THREE.Group();
  rig.add(bill);
  object.add(rig);
  // Something to look at beyond it.
  const far = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0xf1efe8 }));
  far.position.set(0, 0.4, -6);
  object.add(far);
  return {
    object,
    centre: new THREE.Vector3(0, 1.2, 0),
    radius: 1,
    beforeDraw(camera) {
      // The game's first-person camera: 70° and a 5 cm near plane, the bill fixed to it.
      const c = camera as THREE.PerspectiveCamera;
      c.position.set(0, 1.2, 0);
      c.up.set(0, 1, 0);
      c.lookAt(0, 1.15, -6);
      c.fov = 70;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      rig.position.copy(c.position);
      rig.quaternion.copy(c.quaternion);
    },
  };
}

// ------------------------------------------------------------------ people

/** A pose name is one of the game's `anim` values, or walk, run, runflail (a panic run) or marchhit. */
export function figurePose(name: string, t: number): { anim: string; phase: number; moving: boolean; running: boolean; time: number; headYaw: number; headPitch: number } {
  const cyc = Number.isFinite(t) ? t : 0.2;
  const time = Number.isFinite(t) ? t : 0.6;
  const base = { anim: name || 'idle', phase: 0, moving: false, running: false, time, headYaw: 0, headPitch: 0 };
  switch (name) {
    case 'walk':
      return { ...base, anim: 'idle', moving: true, phase: cyc * Math.PI * 2, time: cyc };
    case 'run':
      return { ...base, anim: 'idle', moving: true, running: true, phase: cyc * Math.PI * 2, time: cyc };
    case 'runflail':
      return { ...base, anim: 'flail', moving: true, running: true, phase: cyc * Math.PI * 2, time: cyc };
    case 'march':
      return { ...base, moving: true, phase: cyc * Math.PI * 2, time: cyc };
    case 'marchhit':
      return { ...base, anim: 'flail', moving: true, phase: cyc * Math.PI * 2, time: cyc };
    case 'sitflail':
      return { ...base, anim: 'flail' };
    default:
      return base;
  }
}

/** Poses that unfold from the moment they start (a stretch, a throw): the studio's `t` is how long ago that was. */
const UNFOLDING: Record<string, number> = { stretch: 0.7, throw: 0.1 };

function seatFor(x: number): THREE.Mesh {
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.46, 0.42), new THREE.MeshStandardMaterial({ color: PAL.wood, roughness: 0.9 }));
  seat.position.set(x, 0.23, 0.06);
  seat.castShadow = seat.receiveShadow = true;
  return seat;
}

/** Pose one figure of a cast for a still: eased poses are settled, unfolding ones run for their time. */
function settle(cast: Cast, i: number, pos: THREE.Vector3, yaw: number, poseName: string, t: number): FigurePose {
  const fig = cast.figures[i]!;
  const p: FigurePose = { ...figurePose(poseName, t) };
  p.mug = p.anim === 'sip';
  const unfold = UNFOLDING[p.anim];
  if (unfold !== undefined) {
    const run = Number.isFinite(t) ? t : unfold;
    fig.pose(pos, yaw, { ...p, anim: 'idle' }, 0);
    const steps = Math.max(1, Math.round(run * 60));
    p.time = 0;
    for (let k = 0; k < steps; k++) {
      p.time += 1 / 60;
      fig.pose(pos, yaw, p, 1 / 60);
    }
  } else if (poseName === 'sitflail') {
    fig.pose(pos, yaw, { ...p, anim: 'sit' }, 0);
    fig.pose(pos, yaw, p, 1);
  } else fig.pose(pos, yaw, p, 0);
  return p;
}

/** One person: person:<look> (a name from LOOKS in figures.ts), posed by any of the game's `anim` values. */
function personSubject(lookId: string, poseName: string, t: number): Subject {
  const look = LOOKS[lookId || 'soldier'] ?? LOOKS.soldier!;
  const cast = new Cast([look]);
  const pos = new THREE.Vector3();
  const p = settle(cast, 0, pos, 0, poseName, t);
  cast.commit();
  const object = new THREE.Group();
  object.add(cast.mesh);
  const sitting = p.anim === 'sit' || (p.anim === 'flail' && poseName === 'sitflail');
  if (sitting) object.add(seatFor(0));
  const k = look.height / 1.75;
  return {
    object,
    centre: new THREE.Vector3(0, (sitting ? 0.74 : 0.96) * k, 0),
    radius: 1.12 * k,
    size: [1.25 * k, (sitting ? 1.75 : 2.2) * k],
    overhead: sitting ? 2 : 0,
    advance(dt) {
      p.time += dt;
      if (p.moving) p.phase += dt * (p.running ? 9 : 6.5);
      cast.figures[0]!.pose(pos, 0, p, dt);
      cast.commit();
    },
  };
}

/** The cast in a row, one mesh: cast (everyone at ease) or cast:action (each doing what they are known for). */
function castSubject(arg: string): Subject {
  const who: [look: string, action: string][] = [
    ['borovsky', 'sip'],
    ['corporal', 'look_up'],
    ['voronova', 'read'],
    ['grushkov', 'outrage'],
    ['general', 'salute'],
    ['courier', 'walk'],
    ['clerk', 'sit'],
    ['baker', 'shoo'],
    ['cook', 'stir'],
    ['soldier2', 'stretch'],
    ['marcher', 'march'],
    ['marcher3', 'marchhit'],
  ];
  const cast = new Cast(who.map(([id]) => LOOKS[id]!));
  const object = new THREE.Group();
  object.add(cast.mesh);
  const gap = 0.82;
  const poses: FigurePose[] = [];
  let seats = 0;
  who.forEach(([, action], i) => {
    const x = (i - (who.length - 1) / 2) * gap;
    const name = arg === 'action' ? action : action === 'sit' ? 'sit' : 'idle';
    const p = settle(cast, i, new THREE.Vector3(x, 0, 0), 0, name, NaN);
    if (arg !== 'action' && who[i]![0] === 'borovsky') {
      p.mug = true;
      cast.figures[i]!.pose(new THREE.Vector3(x, 0, 0), 0, p, 0);
    }
    poses.push(p);
    if (p.anim === 'sit') {
      object.add(seatFor(x));
      seats++;
    }
  });
  cast.commit();
  return { object, centre: new THREE.Vector3(0, 0.95, 0), radius: (who.length * gap) / 2 + 0.3, size: [who.length * gap + 0.3, 2.2], overhead: seats * 2 };
}

// ------------------------------------------------------------------ props

/** One of File 3's boats by name (dorothy, wendy, …: the start of her name), on the mud (pose mud) or afloat. */
function boatSubject(arg: string, pose: string): Subject {
  const want = (arg || 'dorothy').toUpperCase().replace(/_/g, ' ');
  const i = Math.max(0, ANNEX_A.findIndex((b) => b.name.startsWith(want)));
  const b = ANNEX_A[i]!;
  const look: BoatLook = { name: b.name, colour: b.colour, trawler: b.kind === 'trawler', aground: pose === 'mud', list: i + 1, dorothy: b.name === 'DOROTHY MAY' };
  const shop = new PropShop(boatTexts(look));
  const object = new THREE.Group();
  const boat = buildBoat(look, shop);
  // On the mud as File 3 has her: her waterline 0.35 m above it. Afloat: at the water.
  boat.position.y = look.aground ? 0.35 : 0;
  object.add(boat);
  return { object, centre: new THREE.Vector3(0, 1.6, 0), radius: 5.6 };
}

/** How each prop is framed in the studio: centre height and radius (m). */
const PROP_FRAME: Record<string, [number, number]> = {
  nest: [0.1, 0.6], lamp: [2.2, 2.4], lobster_pot: [0.2, 0.5], bench: [0.45, 1.05], newspaper: [0.02, 0.3], sill: [0, 0.65], table: [0.5, 0.95],
  chair: [0.45, 0.6], pump: [0.7, 0.9], field_kitchen: [1.0, 1.8], barrel: [0.5, 0.6], mug: [0.06, 0.12], stand: [2.4, 8.5], lectern: [0.65, 0.8],
  refreshments: [0.7, 0.95], pile: [2.3, 2.5], bollard: [0.3, 0.4], case: [0.2, 0.35], ledge: [0.7, 1.7], crate: [0.23, 0.4],
};

/** One of the missions' props (props.ts): prop:<kind>. The mug: pose 'spilled'; the pot: pose 'open'. */
function propSubject(kind: string, pose: string): Subject {
  const p = { kind, pos: { h: 0 }, data: { top: kind === 'ledge' ? 1.4 : 4.6, w: 4, l: 12, deck: 1.6 } };
  const shop = new PropShop(propTexts([p]));
  const object = new THREE.Group();
  const made = buildArtProp(p, shop);
  if (made) {
    // The sill is a ledge on a wall: lift it off the floor.
    if (kind === 'sill') made.position.y = 0.3;
    object.add(made);
    const mug = made.getObjectByName('mug');
    if (mug && pose === 'spilled') mug.rotation.z = Math.PI / 2;
    const lid = made.getObjectByName('lid');
    if (lid && pose === 'open') lid.rotation.x = -1.9;
  }
  if (kind === 'lamp') {
    // Lit (pose lit): its glass glowing, a halo and a pool of light (missionView.ts lampLight).
    const lit = pose === 'lit' ? 1 : 0;
    lampGlassMaterial().emissiveIntensity = 0.15 + 2.6 * lit;
    const glow = new LampGlows(1);
    glow.level = lit;
    glow.set(0, 0, 3.97, 0, 0, 4.5);
    object.add(glow.group);
    const [cy, r] = PROP_FRAME.lamp!;
    return { object, centre: new THREE.Vector3(0, cy, 0), radius: r, beforeDraw: (camera) => glow.update(camera) };
  }
  const [cy, r] = PROP_FRAME[kind] ?? [0.5, 1];
  return { object, centre: new THREE.Vector3(0, cy, 0), radius: r };
}

/**
 * The Boat Float's floor at low water, with File 3's boats on it as the mission lays them out (mud:<n> for the first
 * n of the list; 4 by default), and a line of footprints. The basin is a stand-in: a flat floor inside its walls.
 */
function mudSubject(arg: string): Subject {
  const a = BOAT_FLOAT_MUD;
  const floor = -1.15;
  const top = (e: number, n: number) => (e < a.eMin + 1.5 || e > a.eMax - 1.5 || n < a.nMin + 1.5 || n > a.nMax - 1.5 ? 3 : floor + 0.04 * Math.sin(e * 0.3) * Math.cos(n * 0.21));
  const mud = new MudFlat(top);
  const object = new THREE.Group();
  const ce = (a.eMin + a.eMax) / 2;
  const cn = (a.nMin + a.nMax) / 2;
  // Studio ground is at y = 0: the basin's floor goes there.
  const holder = new THREE.Group();
  holder.position.set(-ce, -floor + 0.2, cn);
  holder.add(mud.mesh);
  object.add(holder);
  const count = Number(arg) || 4;
  const looks = ANNEX_A.slice(0, count).map((b, i) => ({ b, look: { name: b.name, colour: b.colour, trawler: b.kind === 'trawler', aground: true, list: i + 1, dorothy: b.name === 'DOROTHY MAY' } as BoatLook }));
  const shop = new PropShop(looks.flatMap((x) => boatTexts(x.look)));
  for (const { b, look } of looks) {
    const boat = buildBoat(look, shop);
    boat.position.set(b.e, floor + 0.35, -b.n);
    boat.rotation.y = -b.yaw;
    holder.add(boat);
  }
  // Someone has walked across it.
  for (let k = 0; k < 24; k++) mud.print(-300 - k * 0.36, 386 + Math.sin(k * 0.2) * 0.6, floor + 0.05, -Math.PI / 2, k % 2 ? 1 : -1);
  return { object, centre: new THREE.Vector3(0, 0, 0), radius: 22, overhead: 1 };
}

// ------------------------------------------------------------------ effects

/**
 * An effect, run for `t` seconds (default a moment after it starts) and stopped there: fx:splash, fx:dust,
 * fx:feathers, fx:burst (a splat on a wall), fx:steam (a mug of tea), fx:smoke, fx:wake, fx:trail (a falling drop),
 * fx:streaks (a dive in a gale, seen from the chase camera). With the gull for scale where it helps.
 */
function fxSubject(kind: string, t: number): Subject {
  const fx = new Effects();
  const object = new THREE.Group();
  object.add(fx.group);
  const at = new THREE.Vector3(0, 0, 0);
  const run = Number.isFinite(t) ? t : ({ splash: 0.18, dust: 0.25, feathers: 0.5, burst: 0.12, steam: 2.5, smoke: 3, wake: 3, trail: 0.4, streaks: 0.6, rings: 0.8 } as Record<string, number>)[kind] ?? 0.3;
  let done = false;
  const dt = 1 / 60;
  let centre = new THREE.Vector3(0, 0.3, 0);
  let radius = 0.8;
  if (kind === 'burst') {
    // A splat on a whitewashed wall facing the camera.
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 0.1), new THREE.MeshStandardMaterial({ color: 0xd8d4c8 }));
    wall.position.set(0, 0.8, -0.07);
    object.add(wall);
    centre = new THREE.Vector3(0, 0.8, 0);
    radius = 0.45;
  }
  if (kind === 'steam' || kind === 'smoke') {
    centre = new THREE.Vector3(0, kind === 'smoke' ? 1.2 : 0.4, 0);
    radius = kind === 'smoke' ? 1.6 : 0.5;
  }
  if (kind === 'streaks') {
    const g = gullSubject('dive', NaN);
    object.add(g.object);
    centre = g.centre;
    radius = g.radius;
  }
  if (kind === 'wake' || kind === 'splash' || kind === 'rings') radius = 1.6;
  const step = (camera: THREE.Camera, k: number) => {
    const time = k * dt;
    switch (kind) {
      case 'splash':
        if (k === 0) fx.splash(at, 0, 1);
        break;
      case 'rings':
        if (k % 20 === 0) fx.ring(at.set(Math.sin(k) * 0.5, 0, Math.cos(k) * 0.5), 0, 0.2, 2.5);
        break;
      case 'dust':
        if (k === 0) fx.dust(at, 1);
        break;
      case 'feathers':
        if (k === 0) fx.feathers(at.set(0, 0.4, 0), 1, true);
        break;
      case 'burst':
        if (k === 0) fx.burst(at.set(0, 0.8, 0), new THREE.Vector3(0, 0, 1), 0.12);
        break;
      case 'steam':
        if (k % 15 === 0) fx.steam(at.set(0, 0.14, 0), 0.05);
        break;
      case 'smoke':
        if (k % 15 === 0) fx.steam(at.set(0, 0.2, 0), 0.14, true, { x: 1.5, z: 0 });
        break;
      case 'wake':
        if (k % 13 === 0) fx.ring(at.set(0, 0, 1.2 - time * 0.6), 0, 0.18, 2.2, 1.4, 0.4);
        break;
      case 'trail':
        fx.trail(at.set(0, 1.2 - time * time * 4.9, 0));
        break;
      case 'streaks':
        fx.wind(camera, 1, new THREE.Vector3(0, 6, 18), dt);
        break;
    }
    fx.update(dt, camera);
  };
  return {
    object,
    centre,
    radius,
    beforeDraw(camera) {
      if (done) return;
      done = true;
      camera.updateMatrixWorld();
      const steps = Math.max(1, Math.round(run * 60));
      for (let k = 0; k < steps; k++) step(camera, k);
    },
  };
}

// ------------------------------------------------------------------ the set pieces of Files 4 to 6

/**
 * A set piece of Files 4 to 6 (m4props.ts, m5props.ts, m6props.ts): set:<kind>, with the data its file gives it.
 * Poses: `night` (lamps lit, as at the end of File 6), `under_way` (S-197 in File 6, no inside), `hatch_shut`,
 * `samovar` (knocked over), `turn` (paddles and wheels turned a little), `up` (the boom raised).
 */
function setSubject(kind: string, pose: string): Subject {
  const data: Record<string, unknown> = { hatch: pose !== 'hatch_shut', bridge: true, samovar: pose === 'samovar', lever: false, wheel: true, len: 60, wid: 6, plank: M4PLANK, n: 24 };
  if (kind === 'submarine' && pose === 'under_way') data['under_way'] = true;
  if (kind === 'floating_bridge') Object.assign(data, { paddle: pose === 'turn' ? 0.7 : 0, rampK: true, rampD: false, splats: [] });
  if (kind === 'paddle_steamer') data['name'] = 'KINGSWEAR CASTLE';
  if (kind === 'launch') data['name'] = 'THE DARTMOUTH BELLE';
  if (kind === 'boom') Object.assign(data, { len: 60, up: pose === 'up' ? 1 : 0.6 });
  if (kind === 'searchlight') Object.assign(data, { on: true, yaw: 0, pitch: -0.12, lo: -0.16, hi: -0.08, len: 140, half: 0.035 });
  if (kind === 'jetty_rail') data['len'] = 10;
  // Comrade Coco: heel (default), walk, pull, food, eat, loose, bark, held, carried; coat, coat1 and coat0 for the second sitting's coat as it is buttoned.
  if (kind === 'dachshund') {
    const doing = ['pull', 'food', 'eat', 'loose', 'held', 'carried'].includes(pose) ? pose : 'heel';
    Object.assign(data, { doing, phase: 0.9, walking: pose === 'walk' || pose === 'loose' || pose === 'pull', bark: pose === 'bark' ? 1 : 0, t: 0.4, film: pose !== 'nofilm' });
    if (pose.startsWith('coat')) data['buttons'] = pose === 'coat' ? 2 : pose === 'coat1' ? 1 : 0;
  }
  // File 7's: the figures its own file lays them with are near enough these.
  if (M7_PROPS.has(kind)) Object.assign(data, { len: kind === 'boat_boom' ? 9 : kind === 'paint_stage' ? 4 : 14, l: 14, w: 5, h: 6, on: true, n: Number(pose) || 0 }); // (things: a lighter's pose is which of the three)
  const p = { id: kind, kind, pos: { e: 0, n: 0, h: 0 }, yaw: 0, data } as unknown as Prop;
  const object = new THREE.Group();
  const made = kind === 'exam_raft' ? examRaft(p) : M7_PROPS.has(kind) ? buildM7Prop(p) : M4_PROPS.has(kind) ? buildM4Prop(p) : M5_PROPS.has(kind) ? buildM5Prop(p) : buildM6Prop(p);
  object.add(made);
  // Afloat things sit with their keels above the studio's ground (which stands in for the water's surface):
  // `lift` raises them so that what is below the waterline (S-197's rooms) is not cut by it.
  if (kind === 'submarine' && pose !== 'water') made.position.y = 2.6;
  if (kind === 'floating_bridge') made.position.y = 1.0;
  if (kind === 'halt') made.position.y = 1.2;
  if (kind === 'searchlight') made.position.y = 6.4;
  const lit = pose === 'night' ? 1 : 0;
  const sync = (dt: number, camera: THREE.Camera) => {
    if (M7_PROPS.has(kind)) syncM7Prop(made, p, dt);
    else if (M4_PROPS.has(kind)) syncM4Prop(made, p, dt);
    else if (M5_PROPS.has(kind)) syncM5Prop(made, p, dt);
    else syncM6Prop(made, p, dt, lit, camera);
  };
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(made);
  const centre = box.getCenter(new THREE.Vector3());
  const radius = Math.max(0.5, box.getSize(new THREE.Vector3()).length() / 2);
  let done = false;
  return {
    object,
    centre,
    radius,
    beforeDraw(camera) {
      if (!done) for (let i = 0; i < 90; i++) sync(1 / 30, camera);
      done = true;
      sync(0, camera);
    },
  };
}

// ------------------------------------------------------------------ the river's vessels of 1967

/**
 * One of the river's vessels of 1967 (agent vessels): river:<tug|float|gilbert|cardiff|greenway|bridge|paddler|coaster|
 * tanker|p122|p183|picket|cruiser>, drawn on the studio's ground as on the water (their y = 0 is the waterline; the ground stands in for it).
 */
function riverSubject(arg: string): Subject {
  const make: Record<string, () => THREE.Group> = {
    tug: () => tug1967(0),
    float: () => float1967(25, 10),
    gilbert: () => gilbert1967(17.6, 4.1, 0),
    cardiff: () => rds1967(30.5, 6.4, 3),
    greenway: () => rds1967(14, 5, 2),
    bridge: () => bridge1967(),
    paddler: () => paddler1967(34.7, 8.5, false, 'KINGSWEAR CASTLE'),
    coaster: () => coaster1967(49, 8),
    tanker: () => tanker1967(40, 7.5),
    p122: () => flotillaModel(FLOTILLA.find((v) => v.kind === 'patrol-122')!, FLOTILLA.find((v) => v.kind === 'patrol-122')!.land),
    p183: () => flotillaModel(FLOTILLA.find((v) => v.kind === 'patrol-183')!, FLOTILLA.find((v) => v.kind === 'patrol-183')!.land),
    picket: () => picket1967(11, 3.2),
    cruiser: () => cruiser1967(),
  };
  const object = new THREE.Group();
  const made = (make[arg] ?? make['tug']!)();
  made.traverse((o) => {
    if (o.name === 'wake' || o.name === 'lights') o.visible = false;
  });
  object.add(made);
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(made);
  const centre = box.getCenter(new THREE.Vector3());
  const radius = Math.max(0.5, box.getSize(new THREE.Vector3()).length() / 2);
  return { object, centre, radius };
}

// ------------------------------------------------------------------ the Air Regiment's helicopters

/** How high over the studio's ground a helicopter stands (m), so that it can be looked at from below. */
const HELI_UP = 30;
/** heli:<mi4|mi6|ka15> (agent airnavy): the machine as the game's own view draws it in the hover; pose `still` for reduced motion. */
function heliSubject(arg: string, pose: string, t: number): Subject {
  const type = (arg in HELI_TYPES ? arg : 'mi4') as HeliTypeId;
  const helis = new Helicopters();
  helis.reset('free', 5);
  const f = helis.begin({ t: 0, emit: () => undefined }, { type, station: 'embankment', down: true, dwell: 60 });
  f.v = 0;
  helis.mover.active = true;
  const at = { e: 0, n: 0, h: HELI_UP, heading: 0, pitch: 0, roll: 0 };
  Object.assign(helis.mover.pose, at);
  Object.assign(helis.mover.prev, at);
  const view = new HelicoptersView(helis);
  let clock = Number.isFinite(t) ? t : 0.05;
  const lay = () => view.sync(1, (e, n, h, out) => (out ?? new THREE.Vector3()).set(e, h, -n), pose === 'dusk' ? 1 : 0, clock, pose === 'still');
  lay();
  return { object: view.group, centre: new THREE.Vector3(0, HELI_UP, 0), radius: HELI_TYPES[type].rotor / 2, advance: (dt) => ((clock += dt), lay()) };
}

// ------------------------------------------------------------------ the tenth review's (agent critic10): classes that had none

/** Frame a made thing by its own box. */
function framed(object: THREE.Object3D, least = 0.05, extra: Partial<Subject> = {}): Subject {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  object.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  return { object, centre: box.getCenter(new THREE.Vector3()), radius: Math.max(least, box.getSize(new THREE.Vector3()).length() / 2), ...extra };
}

/** item:<kind>: what a gull picks up or has thrown at it (items.ts); pose `held` as it hangs in the bill. */
function itemSubject(kind: string, pose: string): Subject {
  const shop = new PropShop([]);
  // (O-100) item:tin-open, pose 1 to 3: File 3's tin open with that many layers out.
  const open = kind === 'tin-open';
  const made = open ? buildOpenTin(shop) : buildItem(kind as ItemKind, shop);
  if (open) showOpenTin(made, Math.max(1, Math.min(3, Number(pose) || 3)));
  else holdItem(made, pose === 'held');
  const object = new THREE.Group();
  object.add(made);
  return framed(object, 0.03);
}

/** payoff:<friend|banner|samovar>: the payoffs' props. */
function payoffSubject(kind: string): Subject {
  const p = { id: kind, kind, pos: { e: 0, n: 0, h: 0 }, yaw: 0, data: { w: 6, h: 1.4, fall: 0, f: 0, deck: 0 } } as unknown as Prop;
  const object = new THREE.Group();
  const made = buildPayoffProp(p, new PropShop(propTexts([p])));
  if (made) {
    object.add(made);
    syncPayoffProp(made, p, 0, true);
  }
  return framed(object);
}

/** car:<id>: a road vehicle (vehicles.ts); pose `far` the plain model, or a number for which of its paints. */
function carSubject(arg: string, pose: string): Subject {
  const v = VEHICLE[(arg || 'minor') as VehicleId];
  const paint = v.paints[(Number(pose) || 0) % v.paints.length]!;
  const mesh = new THREE.InstancedMesh(
    pose === 'far' ? vehicleGeometry(v.id, true, isTwoTone(paint)) : mergeParts(furnishedParts(v.id, { trim: 0x7a2620, aboard: [{ who: v.kind === 'military' ? 'soldierDrives' : 'capDrives', seat: 'driver', coat: 0x3a4250 }], twoTone: isTwoTone(paint) }), true, true),
    coachMaterial(),
    1,
  );
  mesh.setMatrixAt(0, new THREE.Matrix4());
  mesh.setColorAt(0, new THREE.Color(bodyPaint(paint)));
  const object = new THREE.Group();
  object.add(mesh);
  return framed(object);
}

/** train:<dmu-motor|dmu-trailer|loco|coach-maroon|coach-bg|van|leaf|gate|arm>. The glass is lit or dark by the game's own material, so here it is plain; pose `plain`: as drawn from beyond TRAIN_NEAR_M. */
function trainSubject(arg: string, pose = ''): Subject {
  const geo = arg in GOODS_STOCK ? (pose === 'plain' ? goodsGeometry : goodsNearGeometry)(arg as GoodsKind) : arg === 'gate' ? gateGeometry(7) : arg === 'arm' ? armGeometry() : arg === 'leaf' ? leafGeometry('green' as LeafLivery) : (pose === 'plain' ? stockGeometry : stockNearGeometry)((arg || 'dmu-motor') as StockKind);
  const mesh = new THREE.InstancedMesh(geo, paintMaterial(), 1);
  mesh.setMatrixAt(0, new THREE.Matrix4());
  mesh.setColorAt(0, new THREE.Color(0x2a3238));
  const object = new THREE.Group();
  object.add(mesh);
  return framed(object);
}

/** furn:<id>: the street's furniture (furniture.ts). */
function furnSubject(arg: string): Subject {
  const object = new THREE.Group();
  object.add(new THREE.Mesh(furnitureGeometry((arg || 'bench') as FurnitureId), paintMaterial()));
  return framed(object, 0.3);
}

/**
 * folk:<look 0 to 4>[/<thing>]: a person of the street as drawn close to (people.ts, the close form); pose an ACT by
 * name, `child`, `armed`, `near` or `far` (the plainer forms); t the seed's fraction (which option), or the walk's phase.
 * handoff: (standing) or `<kind>.<doing>` (src/render/idle.ts: stand.brim, hold.sip, sit.none), t which person of many.
 */
function folkSubject(arg: string, pose: string, t: number): Subject {
  const [lookS = '0', thing] = arg.split('/');
  const look = Number(lookS) || 0;
  const form = pose === 'near' ? 40 : pose === 'far' ? 100 : 2;
  const draw = new PeopleDraw(4, 60, 600, 'studio', 12, 4);
  const [kind, doing] = pose.split('.') as [IdleKind, string | undefined];
  const as: Partial<Record<IdleKind, number>> = { queue: ACT.idle, stand: ACT.idle, guard: ACT.idle, chess: ACT.sit };
  const act = doing ? (as[kind] ?? ACT[kind as keyof typeof ACT]) : pose in ACT ? ACT[pose as keyof typeof ACT] : ACT.idle;
  const walking = pose === 'walk' || pose === 'run';
  const scale = pose === 'child' ? 0.68 : 1;
  const seed = (pose === 'armed' ? 1 : 0) + (walking || !Number.isFinite(t) ? 0.2 : t);
  const p: DrawnPerson = { look, scale, ...dressAs(look, 0, [look + 1, look, look * 2 + 1]), phase: walking ? 0 : 0.6, rate: 0, act, seed: pose === 'child' ? -0.2 : seed };
  if (walking) {
    const gait = new Float32Array(GAIT_FLOATS);
    gaitInto(gait, 0, (Number.isFinite(t) ? t : 0.2) * Math.PI * 2, strideFor(pose === 'run' ? 3.4 : 1.3, 1, pose === 'run'), pose === 'run' ? 1 : 0);
    p.gait = gait;
  }
  const carried = new THREE.Matrix4();
  if (doing) {
    const who: IdleWho = { key: Math.round((Number.isFinite(t) ? t : 0) * 1000) * 7919 + 13, kind, act, look, child: false, prop: thing, group: 5, place: 0, toward: [0, 0.7] };
    // The first moment they are well into it.
    let at = 0;
    for (; at < 900; at += 0.1) {
      const d = doingAt(who, at);
      if (doing === 'none' ? d.u === 0 && at > 5 : d.doing === doing && d.u > 0.99) break;
    }
    const own = new Float32Array(IDLE_FLOATS);
    idlePose(who, at, false, own);
    const gait = new Float32Array(GAIT_FLOATS);
    idleInto(own, 0, 1, act, gait, 0);
    Object.assign(p, { gait, rate: idleExtra.yaw, phase: act < 8.5 ? idleExtra.nod : 0, turns: idleExtra.turns });
    const c = new Float64Array(12);
    carryInto(own, 0, 1, act, c);
    carried.set(c[0]!, c[1]!, c[2]!, c[9]!, c[3]!, c[4]!, c[5]!, c[10]!, c[6]!, c[7]!, c[8]!, c[11]!, 0, 0, 0, 1);
  }
  draw.begin();
  draw.push(p, 0, 0, 0, 0, form * form);
  draw.end();
  const object = new THREE.Group();
  for (const m of draw.meshes) if (m.count > 0) object.add(m);
  if (thing) {
    const held = new THREE.Mesh(propGeometry(thing as PropId, false, 0, true), paintMaterial());
    if (doing) held.applyMatrix4(carried);
    else held.scale.setScalar(scale);
    object.add(held);
  }
  return { object, centre: new THREE.Vector3(0, 0.9 * scale, 0), radius: 1.1 * scale, size: [1.4 * scale, 2.05 * scale] };
}

/** thing:<PropId>[/<which>] (pose `far` the lower preset's): something a person of the street holds or has beside them, by itself. */
function thingSubject(arg: string, pose: string): Subject {
  const object = new THREE.Group();
  const [id = 'dog', k = '0'] = arg.split('/');
  object.add(new THREE.Mesh(propGeometry(id as PropId, pose === 'far', Number(k) || 0, pose === 'held'), paintMaterial()));
  return framed(object, 0.1);
}

/** moored:<type>: one of the moored fleet's 21 (fleet1967.ts); pose `far` her far shape, `plain` without her deck's gear. */
function mooredSubject(arg: string, pose: string): Subject {
  const v = VARIANTS_1967.find((x) => x.id === arg) ?? VARIANTS_1967[0]!;
  const object = new THREE.Group();
  if (pose === 'far') object.add(new THREE.Mesh(v.far(), new THREE.MeshStandardMaterial({ vertexColors: true })));
  else {
    const model = v.make(true);
    object.add(model);
    // (craft3) her deck's gear, as drawn close to; pose `plain` without it.
    const deck = model.userData.deck as (() => THREE.BufferGeometry) | undefined;
    if (deck && pose !== 'plain') object.add(new THREE.Mesh(deck(), (model.children[0] as THREE.Mesh).material));
  }
  return framed(object);
}

/** battery:<0 the hill, 1 the park>: a missile battery on level ground, the launchers at rest; pose `launcher` looks at one. */
function batterySubject(arg: string, pose: string): Subject {
  const i = Math.max(0, Number(arg) || 0) % BATTERY_SITES.length;
  const site = BATTERY_SITES[i]!;
  const built = buildBatteries({ ground: () => 0 });
  const lod = built.group.children[i]!;
  const object = new THREE.Group();
  const holder = new THREE.Group();
  holder.position.set(-site.centre[0], 0, site.centre[1]);
  holder.add(lod);
  object.add(holder);
  const b = (site.at[site.practice ?? 0]! * Math.PI) / 180;
  const at = pose === 'launcher' ? new THREE.Vector3(Math.sin(b) * site.ring, 2, -Math.cos(b) * site.ring) : new THREE.Vector3(0, 2, 0);
  return { object, centre: at, radius: pose === 'launcher' ? 7 : site.wire };
}

// ------------------------------------------------------------------ the Air Regiment's jets

/** jet:<mig21|su7|mig17> (agent jets2): the aircraft as the game's own view draws it; pose `far` for the plain one, `dusk` for its lights. */
function jetSubject(arg: string, pose: string): Subject {
  const type = (arg in JET_TYPES ? arg : 'mig21') as JetTypeId;
  const jets = new Jets();
  jets.reset('free', 5);
  const f = jets.begin({ t: 0, emit: () => undefined });
  f.aircraft.length = 1;
  const a = f.aircraft[0]!;
  Object.assign(a, { type: JET_TYPES[type], number: '27', gone: false });
  jets.movers.forEach((m, i) => (m.active = i === 0));
  const at = { e: 0, n: 0, h: HELI_UP, heading: 0, pitch: 0, roll: 0 };
  Object.assign(a.mover.pose, at);
  Object.assign(a.mover.prev, at);
  const view = new JetsView(jets);
  // Twice: it is built a piece a frame.
  for (let i = 0; i < 2; i++) view.sync(1, (e, n, h, out) => (out ?? new THREE.Vector3()).set(e, h, -n), pose === 'dusk' ? 1 : 0, 0);
  if (pose === 'far') view.group.traverse((o) => {
    // The plain one near to: its level begins at nothing.
    if ((o as THREE.LOD).isLOD) (o as THREE.LOD).levels.forEach((l) => (l.distance = l.distance >= JET_FAR_M ? 0 : -1));
  });
  return { object: view.group, centre: new THREE.Vector3(0, HELI_UP, 0), radius: JET_TYPES[type].length / 2 };
}

// ------------------------------------------------------------------ registry

type Maker = (pose: string, t: number, arg: string) => Subject;
export const SUBJECTS: Record<string, Maker> = {
  gull: (pose, t, arg) => gullSubject(pose || 'glide', t, arg),
  person: (pose, t, arg) => personSubject(arg, pose, t),
  cast: (_pose, _t, arg) => castSubject(arg),
  flock: () => flockSubject(),
  viewbill: () => viewBillSubject(),
  boat: (pose, _t, arg) => boatSubject(arg, pose),
  mud: (_pose, _t, arg) => mudSubject(arg),
  prop: (pose, _t, arg) => propSubject(arg, pose),
  fx: (_pose, t, arg) => fxSubject(arg, t),
  set: (pose, _t, arg) => setSubject(arg, pose),
  river: (_pose, _t, arg) => riverSubject(arg),
  heli: (pose, t, arg) => heliSubject(arg, pose, t),
  item: (pose, _t, arg) => itemSubject(arg, pose),
  payoff: (_pose, _t, arg) => payoffSubject(arg),
  car: (pose, _t, arg) => carSubject(arg, pose),
  train: (pose, _t, arg) => trainSubject(arg, pose),
  furn: (_pose, _t, arg) => furnSubject(arg),
  folk: (pose, t, arg) => folkSubject(arg, pose, t),
  thing: (pose, _t, arg) => thingSubject(arg, pose),
  // stall:<greens|fruit|eggs|flowers|baskets|inspection>: one of the Pannier Market's, its front to +z.
  stall: (_pose, _t, arg) => {
    const object = new THREE.Group();
    object.add(new THREE.Mesh(stallGeometry(STALLS.find((s) => s.goods === arg) ?? STALLS[0]!), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })));
    return framed(object);
  },
  moored: (pose, _t, arg) => mooredSubject(arg, pose),
  battery: (pose, _t, arg) => batterySubject(arg, pose),
  // addition:<id> (agent enrich, O-98): an addition of 1967 (src/render/additions67/), near, or its plain shape with pose `far`.
  // (enrich3) `@t`: as it is at that moment of the mission's clock; pose `gone`: with what a gull can take from it taken.
  addition: (pose, t, arg) => {
    const m = ADDITION_MODELS[arg as keyof typeof ADDITION_MODELS] ?? ADDITION_MODELS['flying-boat'];
    const object = new THREE.Group();
    const a = madeAddition(m.draw, pose !== 'far');
    const geo = a.geometry();
    const play = ALIVE[arg as keyof typeof ALIVE];
    if (play && pose !== 'far' && (Number.isFinite(t) || pose === 'gone')) {
      const p = new Pieces(geo, piecesOf(a));
      play(p, { t: Number.isFinite(t) ? t : 4, still: false, away: () => pose === 'gone', takenAt: () => (pose === 'gone' ? 0 : undefined) });
      p.write();
    }
    object.add(new THREE.Mesh(geo, additionsMaterial()));
    return framed(object);
  },
  jet: (pose, _t, arg) => jetSubject(arg, pose),
  // Comrade Coco asleep (File 4's cushion).
  coco: () => {
    const object = new THREE.Mesh(sleepingDachshund(), furMaterial());
    object.castShadow = true;
    return { object, centre: new THREE.Vector3(0, 0.05, 0), radius: 0.3 };
  },
};

export function makeSubject(show: string, pose: string, t: number): Subject {
  const [kind = 'gull', arg = ''] = show.split(':');
  const maker = SUBJECTS[kind];
  if (!maker) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xff00ff })));
    return { object: g, centre: new THREE.Vector3(0, 0.2, 0), radius: 0.5 };
  }
  return maker(pose, t, arg);
}

/** Contact sheets: cells as show|pose@t|view, separated by semicolons. */
export const SHEETS: Record<string, string> = {
  // Every gesture the game asks for (the `anim` values of guard.ts, parade.ts, m1.ts, m1watch.ts and m2.ts).
  'gestures-1': 'person:soldier|idle;person:soldier|attention;person:soldier|walk@0.12;person:soldier|walk@0.38;person:soldier|run@0.2;person:marcher|march@0.25;person:marcher|march@0.75;person:officer|salute;person:borovsky|sip',
  'gestures-2': 'person:borovsky|stretch;person:borovsky|outrage;person:borovsky|scrub;person:soldier3|shoo;person:corporal|look_up;person:soldier2|look_around;person:voronova|point;person:soldier|throw@0.05;person:soldier|throw@0.35',
  'gestures-3': 'person:voronova|read;person:clerk|sit;person:clerk|sitflail;person:courier|sit;person:cook|stir;person:marcher2|runflail@0.2;person:marcher3|marchhit@0.3;person:grushkov|flail;person:baker|shoo',
  // The street's people near to (cols=6): every look and option; walking and running; in both seats; each answer to a gull;
  // what they hold; the faces, from where a gull sees one (cols=5); the plainer forms (cols=5). (faces)
  'folk-looks': [0, 1, 2, 3, 4].map((k) => `folk:${k}|idle@0.2|front;folk:${k}|idle@0.5|side;folk:${k}|idle@0.8|rear`).join(';') + ';folk:4|armed@0.2|three;folk:4|armed@0.5|rear;folk:2|child|three',
  'folk-walk': 'folk:0|walk@0.05|side;folk:0|walk@0.3|side;folk:0|walk@0.55|side;folk:0|walk@0.8|side;folk:1|walk@0.05|three;folk:1|walk@0.55|three;folk:4|walk@0.3|three;folk:2|run@0.1|side;folk:2|run@0.35|side;folk:2|run@0.6|side;folk:2|run@0.85|side;folk:3|run@0.1|front',
  'folk-answers': 'folk:2|kick@0.2|side;folk:2|throw@0.2|three;folk:0|offer|three;folk:1|wave|three;folk:1|duck|three;folk:0|point|three;folk:3|salute|front;folk:0|look|three;folk:1|shield|three;folk:4/glasses|watch|three;folk:0|chat|three;folk:2|lean|three',
  'folk-seats': 'folk:0|sit|three;folk:0|sit|side;folk:1|sit|three;folk:1|sit|side;folk:2|lounge|three;folk:2|lounge|side;folk:1|lounge|three;folk:1|lounge|side;folk:0/cup|hold|three;folk:1/basket|hold|three;folk:3/clipboard|hold|three;folk:2/rod|fish|three',
  // handoff: (standing) what people do where they stand and sit (src/render/idle.ts).
  'folk-idle': 'folk:0|stand.brim|three;folk:0|stand.watch@0.1|three;folk:1|stand.none@0.3|three;folk:2|stand.none@0.02|three;folk:0|stand.none@0.004|rear;folk:0|queue.peer|front;folk:2|stand.scuff|side;folk:4|guard.yawn|three;folk:4|guard.none@0.2|rear;folk:0|chat.none@0.5|three;folk:4/cup|hold.sip|three;folk:4/cup|hold.none|three;folk:2/cone|hold.sip|side;folk:4/clipboard|hold.write|three;folk:1/basket|hold.none|three;folk:1/permit|hold.show|three;folk:2/rod|fish.cast|side;folk:2|lean.chin|side;folk:0|sit.none@0.1|three;folk:0|sit.none@0.2|three;folk:1|sit.none@0.3|three;folk:2|lounge.crown|three;folk:1|lounge.overhead|side;folk:0|chess.piece|side',
  'folk-faces': [0, 1, 2, 3, 4].map((k) => `folk:${k}|idle@0.2|at:2,1.75,-4.6,0,1.5,0,7;folk:${k}|idle@0.8|at:-4.6,1.7,-2,0,1.5,0,7`).join(';'),
  'folk-far': [0, 1, 2, 3, 4].map((k) => `folk:${k}|near|three;folk:${k}|far|three`).join(';'),
  // Everybody in the garrison, the town and the boat, by their faces and whole (cols=8). (faces)
  'cast-faces': Object.keys(LOOKS).map((id) => `person:${id}||face`).join(';'),
  cast: Object.keys(LOOKS).map((id) => `person:${id}|idle|three`).join(';'),
  'gull-views': 'gull|glide|three;gull|glide|side;gull|glide|front;gull|glide|top;gull|glide|rear;gull|glide|below;gull|stand|side;gull|stand|three;gull|stand|front;gull|stand|rear;gull|glide|chase;gull|glide|far',
  'gull-air': 'gull|glide;gull|flap@0.25;gull|flap@0.45;gull|flap@0.65;gull|flap@0.8;gull|flap@0.95;gull|bank;gull|brake;gull|dive;gull|tumble',
  'gull-ground': 'gull|stand;gull|walk@0.1;gull|walk@0.35;gull|look;gull|shuffle;gull|preen;gull|stretch;gull|float;gull|eat;gull|call;gull|turn',
  // Does the player's gull read? Glide and flap from the chase camera and at 30 m against a white house, the gale's grey
  // sky, green hills and dark water.
  'gull-read': 'gull|glide|chase|white;gull|glide|chase|gale;gull|glide|chase|hill;gull|glide|chase|sea;gull|flap@0.3|far|white;gull|glide|far|gale;gull|bank|far|hill;gull|stand|three|white',
  'props-1': 'prop:table|x|three;prop:chair|x|three;prop:mug|x|close;prop:barrel|x|three;prop:field_kitchen|x|three;prop:pump|x|three;prop:sill|x|three;prop:bench|x|three;prop:bench|x|rear;prop:newspaper|x|top;prop:lamp|x|three;prop:nest|x|three',
  'props-2': 'prop:stand|x|three;prop:stand|x|side;prop:lectern|x|three;prop:refreshments|x|three;prop:pile|x|three;prop:lobster_pot|x|three;prop:lobster_pot|open|three;prop:bollard|x|three;prop:case|x|three;prop:ledge|x|three',
  lamplight: 'prop:lamp|x|three;prop:lamp|lit|three|dusk;prop:lamp|lit|ten|dusk',
  effects: 'fx:splash|x|three|water;fx:rings|x|top|water;fx:wake|x|three|water;fx:dust|x|three;fx:feathers|x|three;fx:burst|x|back;fx:steam|x|side|white;fx:smoke|x|side;fx:trail|x|side;fx:streaks|x|chase|gale',
  // The Air Regiment's jets, and the plain ones drawn beyond JET_FAR_M (cols=4).
  jets: 'jet:mig21|x|three;jet:mig21|x|side;jet:mig21|x|below;jet:mig21|x|rear;jet:su7|x|three;jet:su7|x|side;jet:su7|x|below;jet:su7|x|rear;jet:mig17|x|three;jet:mig17|x|side;jet:mig17|x|below;jet:mig17|x|rear',
  'jets-far': 'jet:mig21|far|three;jet:mig21|far|side;jet:mig21|far|below;jet:mig21|far|rear;jet:su7|far|three;jet:su7|far|side;jet:su7|far|below;jet:su7|far|rear;jet:mig17|far|three;jet:mig17|far|side;jet:mig17|far|below;jet:mig17|far|rear',
  // (enrich, O-98) Each addition of 1967 from four sides and above, and its plain shape (cols=6).
  additions: Object.keys(ADDITION_MODELS).map((id) => `addition:${id}|x|three;addition:${id}|x|side;addition:${id}|x|rear;addition:${id}|x|front;addition:${id}|x|top;addition:${id}|far|three`).join(';'),
  // (enrich3) What a gull can take from them, on a table and in the bill (cols=5).
  'addition-items': ['salmon', 'loaf', 'sausages', 'glass', 'knight'].map((k) => `item:${k}|x|three`).concat(['salmon', 'loaf', 'sausages', 'glass', 'knight'].map((k) => `item:${k}|held|side`)).join(';'),
  boats: 'boat:dorothy|mud|three|mud;boat:dorothy|mud|rear|mud;boat:dorothy|mud|side|mud;boat:wendy|mud|three|mud;boat:lady|mud|front|mud;boat:dorothy|float|close|water',
  'gull-flap': 'gull|flap@0.05;gull|flap@0.15;gull|flap@0.25;gull|flap@0.35;gull|flap@0.45;gull|flap@0.55;gull|flap@0.65;gull|flap@0.75;gull|flap@0.85;gull|flap@0.95',
};
