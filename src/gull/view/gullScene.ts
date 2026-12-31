/**
 * Gull Britannia's 3D view: SailSim's SceneView (src/render/scene.ts) with the Squib, its wake, the fleet and the
 * course taken out, and cameras that follow a flying gull. The water,
 * reflections and finishing effects are SailSim's; the light, the sky and the air are its own (skylight.ts, skyDome.ts, air.ts).
 *
 * Game positions are SailSim's local metres (e east, n north) and heights in m ODN; the scene draws the water's
 * surface at y = 0, so a height h is drawn at y = h − waterLevel.
 */
import { cameraBank } from './cameraLean';
import { ASIDE_AIM, CHASE_DIST, ChaseRig, GROUND_IN, GROUND_OUT, asideEye, chaseBoom, groundAim, gateCamera, type GateViewSpec } from './chaseCam';
import { plainCloseFade, setCloseFade } from '../../render/closeFade';
import { GULL_LIGHT, againstSky } from './plumage';
import { NearLens, PERSON, lineClear, type LensWorld } from './nearLens';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SunLight, rendererName, shadowQuality } from '../../render/sunlight';
import { MASK_MARGIN_M, N_RING, SKYLINE_N, Water, toDisplay, type SeaSample, type WakeOf } from '../../render/water';
import { dryGroundGeometry } from '../../render/dryGround';
import { WATER_MASK_ORDER } from '../../render/squibModel';
import { waterMaskMaterial } from './art4';
import { drawnStream, waterSkyline } from './waterSkyline';
import { SKIRT_LIGHT, bindSkirtSea } from '../../render/afloat/skirt';
import { PlanarReflection } from '../../render/reflection';
import { PostPipeline } from '../../render/post';
import { SUN_THROUGH, VIEWPORT } from '../../render/materialFx';
import { loadGraphics, pixelRatioFor, saveGraphics, softwareRenderer, type GraphicsSettings } from '../../render/graphics';
import { Rain } from '../../render/weather';
import { setPatina, wetOf } from '../../render/patina';
import type { DartScene, DartUpdate } from '../../render/dart';
import { daylight } from '../../sim/env/sun';
import { FOG, FOG_DENSITY, FOG_DENSITY_DART, sunVector, type SceneWeather } from '../../render/scene';
import { setFlagMotionReduced, type WindAt } from '../../render/flagMotion';
import type { Room } from '../game/world';
import { dismiss, likeScreen, stand, WARM_EACH_MS, warmKey, type Drawn } from './warm';
import { moveCloudShade, setCloudShade, shadeCover } from './cloudShade';
import { installFinish, toneMappingFor } from './finish';
import { PUFF_DETAIL, setPuffEye, setPuffLight } from '../../render/puff';
import { hazeDisplay, mistDensity, setAir } from './air';
import { ENV_SHARE, skyIrradiance, skyLight, type Rgb } from './skylight';
import type { NightLook } from './night6'; // (skies, D662)
import { SkyDome } from './skyDome';
import { placeLamps, setLamps, lampsNow } from './lamplight';

// The tone curve, the period colour and the wet line live in three.js's shader chunks: patched before anything compiles.
installFinish();

export type GullCamera = 'chase' | 'first' | 'scenic' | 'orbit' | 'free';
export const GULL_CAMERAS: GullCamera[] = ['chase', 'first', 'scenic', 'orbit'];
export const CAMERA_LABEL: Record<GullCamera, string> = { chase: 'Chase', first: 'First person', scenic: 'Scenic', orbit: 'Orbit', free: 'Free' };

/** Near plane (m): close for the first-person view's own bill; further out otherwise, for ten times the depth precision. */
const NEAR_FIRST = 0.05;
const NEAR = 0.25;
/** (nearlens) And with a wall, a desk or a coat within CLOSE_BY of the lens: a wide lens's near corner is 0.45 m off at NEAR. */
const NEAR_CLOSE = 0.1;
const CLOSE_BY = 0.45;
/** (nearlens) Within this of the gull (m) the view keeps her inside this share of its half height from the middle. */
const HELD_WITHIN = 3;
const HELD_IN = 0.8;
const BLEND_S = 0.6;
/** Gull Britannia: (leads) From a standing gull's middle to under her feet (m). */
const FEET_M = 0.36;
/** How long the view takes to turn to what a perch is for (s). */
const PERCH_TURN_S = 0.9;
/** handoff: (wayin) In a room, how far the chase camera keeps from the gull when the walls press it in (m). */
const ROOM_STAND_OFF = 1.1;
const SUN_COLOUR = new THREE.Color();
/** (tide) The buoys and the piles of the pontoons and jetties, from the drawn scenery's own instances. */
function standingInStream(dart: DartScene): { x: number; z: number; size: number }[] {
  const out: { x: number; z: number; size: number }[] = [];
  const m = new THREE.Matrix4();
  const size: Record<string, number> = { moorings: 1.1, 'pontoon-piles': 0.9, 'jetty-piles': 0.8 };
  for (const root of [dart.floating, dart.fixed])
    root.traverse((o) => {
      const s = size[o.name];
      if (!s || !(o instanceof THREE.InstancedMesh)) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        out.push({ x: m.elements[12]!, z: m.elements[14]!, size: s });
      }
    });
  return out;
}

const lumOf = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** The town's light at noon as it is exposed (sun × 0.4 + sky): what the water's display colours are whole at. */
const WATER_NOON = 0.4 * 3.9 + 0.75;
/** The moon's light on the town (skylight.ts's units: about the sky's own at nine degrees under). */
const MOON = { light: 0.2, colour: new THREE.Color(0.72, 0.85, 1.12) } as const;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The weather as the game gives it, and how much of a summer evening's light an operation wants (0 none, 1 all:
 * MissionConditions.evening): a warmer, lower-looking sun, a golden haze, and windows lit before dark.
 */
export type GullWeather = SceneWeather & { evening?: number; /** (patina) how wet the town stands (0 … 1), where a picture sets it; else by the sky (wetOf). */ wet?: number; /** (skies, D662) one of File 6's darker nights (night6.ts), in a picture. */ night?: NightLook };
/**
 * The lowest the chase camera lets the gull's feet stand in the picture (y in −1…1, up positive): above the prompt and the
 * radio at the foot of the screen (the prompt's top is at about −0.45 with a two-line radio under it, at 960×540).
 */
export const GULL_FLOOR_Y = -0.3;
/** A photograph's width in the drawing buffer's pixels (takePrint); its height is two thirds of it. */
export const PRINT_W = 480;
/**
 * A print on its way back from the graphics card (GullScene.takePrint). The drawing is copied into a buffer of its own
 * and fenced, so nothing waits for it: `poll()` gives the pixels (bottom row first) once the card has finished, and
 * undefined until then. `ms` is what drawing it cost this frame; `calls` and `triangles` are the print's own.
 */
export interface PrintPending {
  w: number;
  h: number;
  ms: number;
  calls: number;
  triangles: number;
  poll(): Uint8Array | undefined;
  /**
   * The pixels now, waiting for the card if it has not finished (the end sheets' prints, review 3 T-15: taken in the
   * last frame of play so that the sheet opens with them). Undefined if the context is lost.
   */
  now(): Uint8Array | undefined;
  /** Let it go unread (the file closed, or the context was lost). */
  drop(): void;
}

/** What the scene shows of the gull this frame (interpolated by the caller). */
export interface GullPose {
  e: number;
  n: number;
  h: number;
  /** View heading and pitch (rad): where the player looks. */
  yaw: number;
  pitch: number;
  speed: number;
  /** Smoothed turn rate (rad/s). */
  yawRate: number;
  /** The gull's bank (rad, positive with the right wing down): the camera leans with it (cameraLean.ts). */
  roll?: number;
  airborne: boolean;
  scouting: boolean;
  /** Walking (bob) and tumbling (shake) for the first-person camera. */
  walking: boolean;
  tumbling: boolean;
  /** Gull Britannia (agent water2): sitting on the water (Mode.Water): the water draws her meniscus and rings. */
  afloat?: boolean;
  /** Wingmen on the wing: the chase camera pulls back so they are in view. */
  wide?: boolean;
  /** The room the gull is in (a submarine's compartment, world.ts Room): the chase camera stays inside it. */
  room?: Room;
  /**
   * The Ready gate's first sight (Mission.gateView): the chase camera stands `dist` behind the gull and `up` above it,
   * on the heading `yaw`, and looks `pitch` below level (rad). It eases back to the chase when play begins.
   */
  gate?: GateViewSpec;
  /**
   * A view held for a moment on foot (Mission.closeView): the camera stands at `eye` and looks at `at` (world frame),
   * eased to and from the chase (a cut under reduced motion).
   */
  /** (ninth, Z-23) The resting camera stands this far to the right of her line of sight (m; Mission.restAside). */
  aside?: number;
  close?: { eye: { e: number; n: number; h: number }; at: { e: number; n: number; h: number } };
  /**
   * Counts the times the gull has turned to face what a perch is for (Gull.faced). When it changes, the view sweeps
   * from where it was to the new look over PERCH_TURN_S (a cut under reduced motion).
   */
  faced?: number;
  /** Gull Britannia: (leads) In the last of a glide, the look the landing will end with (Gull.turningTo). */
  turnTo?: { yaw: number; pitch: number };
}

export interface GullSceneEnv {
  time: number;
  frameDt: number;
  waterLevel: number;
  windFromDir: number;
  windSpeed: number;
  windAt?: WindAt;
  sea?: (n: number, e: number) => SeaSample;
  current?: { n: number; e: number };
  dart?: Omit<DartUpdate, 'camera' | 'time'>;
  /** Ground height (m ODN) at (e, n), to keep the camera out of buildings and hills. */
  groundAt?: (e: number, n: number) => number;
  /** Whether a point (m ODN) is inside one of the mission's solids (a stand's canopy, a wheelhouse): the chase camera keeps out. */
  solidAt?: (e: number, n: number, h: number) => boolean;
  /** Gull Britannia: (nearlens) The open air and the people about the gull, for the last word on where the lens stands. */
  lens?: LensWorld;
  /** Gusts on the water (cat's paws): north, east, radius (m), strength 0 to 1. Up to 16. */
  puffs?: readonly { n: number; e: number; radius: number; strength: number }[];
  /**
   * Gull Britannia (agent water): how fast the tide is rising (m/s, falling below 0). Where the game has no stream, the
   * water's slicks and moored boats' marks are drawn running with the flood or the ebb it implies (drawing only).
   */
  tideRate?: number;
}

/** Named in the fixed scenery (src/render/roads.ts, src/render/railway.ts): left out of the water's mirror. */
const FLAT_ON_THE_GROUND = ['roads', 'sleepers', 'check-rails', 'near-things'] as const; // handoff: (houses2) near-things: a hand's breadth on walls within 45 m, nothing the water could show

export class GullScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  /** Game objects (the gull, guards, props, effects), in scene coordinates. */
  readonly game = new THREE.Group();
  /** Attached to the camera: the first-person beak and wings. */
  readonly viewModel = new THREE.Group();
  private readonly controls: OrbitControls;
  private readonly water: Water;
  graphics: GraphicsSettings;
  private readonly sun: SunLight;
  private readonly hemi: THREE.HemisphereLight;
  /** (agent cinema) The sky and its clouds: one mesh, one program (skyDome.ts), and the light they are drawn by. */
  private readonly sky = new SkyDome();
  private skyLum = 0;
  /** The sky's light when its picture was last taken. */
  private envLum = 0;
  private readonly pmrem: THREE.PMREMGenerator;
  private envMap?: THREE.Texture;
  private readonly sunDir = sunVector((38 * Math.PI) / 180, (200 * Math.PI) / 180);
  /** handoff: (portrait) The way to the sun, in the scene's frame. */
  get sunAt(): Readonly<THREE.Vector3> {
    return this.sunDir;
  }
  private readonly rain = new Rain();
  private readonly reflection = new PlanarReflection();
  private post?: PostPipeline;
  private readonly bufferSize = new THREE.Vector2();
  private baseFogDensity = FOG_DENSITY;
  private weather?: GullWeather;
  private envFor = { el: NaN, cloud: NaN };
  private sunIntensity = 2.2;
  private day = 1; // (nearlens) 1 by day, 0 by night
  private waterLevel = 0;
  private readonly lens = document.createElement('div');
  /** Where the moon stands: a file's own (its path on the water), or south-east and low. */
  private readonly moonDir = sunVector((24 * Math.PI) / 180, (140 * Math.PI) / 180);
  private envScale = 1;
  private lampsUp = 0;
  /** The period colour (settings.ts): the grade in the tone mapping, or the curve alone. */
  private periodColour = true;
  /**
   * How dark the operation says it is (Mission.darkness, 0 … 1; game.ts sets it): lit windows, lamps and ships' lights
   * come on with it as well as with the sky.
   */
  lampLight = 0;
  private lampFor = -1;
  private lastPuffs?: GullSceneEnv['puffs'];
  private dart?: DartScene;
  private lastWind = { tws: -1, twd: -1 };
  mode: GullCamera = 'chase';
  /** Chase distance (m): the wheel zooms. */
  chaseDist = CHASE_DIST;
  /** How far the chase camera has come in for a gull on her feet or on the water (0 … 1, chaseCam.ts chaseBoom). */
  private groundK = 0;
  /** The lowest the gull's feet may stand in the chase camera's picture (y, −1…1): GULL_FLOOR_Y, or just above the
   * plates at the foot of the screen as they stand now (the controller measures them). */
  gullFloor = GULL_FLOOR_Y;
  /**
   * (review 8, Y-5) Just above the plates at the foot of the screen as they stand now (y, −1…1), or −1 with none there:
   * a gate's view held into play (File 1's first seconds) tips down to keep the gull's feet above them.
   */
  plateFloor = -1;
  /** How far a held gate's view is tipped down for the plates (rad, eased; 0 or less). */
  private gateTip = 0;
  /** Gull Britannia: (leads) How long the view has been on its way before the feet are down (s). */
  private early = 0;
  /** Gull Britannia: (leads) and how far the chase's view is, for her feet (rad, eased; 0 or less). */
  private feetTip = 0;
  /** Gull Britannia: (leads) How far the view has come round to a scouting gull's own look, on her feet (0 to 1). */
  private scoutK = 0;
  /** Field of view for chase and first person (deg; the settings change it). */
  baseFov = 70;
  /** Camera motion (roll with banking, head bob): off with reduced motion. */
  reducedMotion = false;
  /** How much the camera leans with the gull's bank (0 off, 1 most): the comfort setting. */
  cameraLean = 0.5;
  private blend?: { p: THREE.Vector3; q: THREE.Quaternion; t: number };
  /** The last frame was drawn from the Ready gate's view. */
  private wasGate = false;
  /** The last frame was drawn from a held close view (GullView.close). */
  private wasClose = false;
  /** This frame is the first after the gate's view: the boom starts where it is to be, and the blend eases to it. */
  private wasGateFrame = false;
  /** The chase camera's boom (chaseCam.ts). */
  private readonly rig = new ChaseRig();
  private readonly lensKeeper = new NearLens(); // (nearlens)
  private readonly lensLook = new THREE.Vector3(0, 0, -1);
  /** The turn to a perch's subject: the view's offset from the gull's look, shrinking to nothing (rad). */
  private turn?: { yaw: number; pitch: number; t: number };
  private faced?: number;
  /** The look drawn last frame (rad), for the sweep's start. */
  private lastLook = { yaw: 0, pitch: 0 };
  private scenicT = 0;
  private camVel = new THREE.Vector3();
  private bank = 0;
  private wideK = 0;
  private bobT = 0;
  private shake = 0;
  private fov = 70;
  private lost = false;
  private readonly motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
  private systemReduced = false;

  /** (review 11, C-4) Drawn without a graphics card: nobody is offered a smoother picture for it (app/slowPicture.ts). */
  readonly software: boolean;

  constructor(container: HTMLElement, finger = false) {
    this.systemReduced = !!this.motionQuery?.matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: true });
    this.software = softwareRenderer(rendererName(this.renderer));
    this.graphics = loadGraphics(rendererName(this.renderer), finger);
    this.renderer.setPixelRatio(pixelRatioFor(this.graphics, window.devicePixelRatio));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = toneMappingFor(this.periodColour);
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    // (agent cinema) The lens: corners a little darker than the middle, laid over the canvas by the page itself, so it costs
    // no shader on any preset. Under every word on the screen, and still.
    this.lens.className = 'gb-lens';
    this.lens.setAttribute('aria-hidden', 'true');
    this.lens.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 75% 75% at 50% 47%, rgba(6,10,16,0) 58%, rgba(6,10,16,0.1) 80%, rgba(6,10,16,0.3) 100%)';
    container.appendChild(this.lens);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.camera = new THREE.PerspectiveCamera(70, container.clientWidth / Math.max(1, container.clientHeight), NEAR, 25000);
    this.camera.position.set(0, 10, 20);
    this.camera.add(this.viewModel);
    this.scene.add(this.camera);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enabled = false;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 120;

    this.scene.add(this.sky.mesh);
    this.sky.set(skyLight(38, 0.3), 0.3, 0, this.sunDir); // (until the weather is set)
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.fog = new THREE.FogExp2(FOG.clone(), FOG_DENSITY);
    this.scene.add(this.rain.lines);
    this.hemi = new THREE.HemisphereLight(0xcfe3f5, 0x31505a, 0.6);
    this.scene.add(this.hemi);
    this.sun = new SunLight(this.scene, this.camera, shadowQuality(this.renderer, this.graphics.scenery), this.graphics.shadows === 'fine' ? 4096 : 2048);
    this.sun.set(this.sunDir, 2.2, new THREE.Color(0xfff3e0));
    this.water = new Water(this.sunDir, FOG, FOG_DENSITY);
    this.water.shareSky(this.sky.drift); // (tide) the river mirrors the sky as it is drawn
    this.water.setLight(skyLight(38, 0.3), 0.3, 0, this.sunDir, 1);
    bindSkirtSea(this.water.seaUniforms); // Gull Britannia (agent water2): the boats' contact lies on the water's waves
    this.scene.add(this.water.mesh, this.water.farMesh);
    this.water.setDetail(this.graphics.water);
    this.rebuildEnvironment();
    this.scene.add(this.game);
    this.applyGraphics(this.graphics);
  }

  /** Drawing detail: 'low' on a software renderer. */
  get quality(): 'high' | 'low' {
    return this.sun.quality;
  }

  get contextLost(): boolean {
    return this.lost;
  }

  /** Told when the graphics context is lost (true) and when the browser has restored it (false). */
  onContextChange?: (lost: boolean) => void;

  private readonly onContextLost = (ev: Event) => {
    ev.preventDefault(); // allow the browser to restore it
    this.lost = true;
    this.onContextChange?.(true);
  };

  private readonly onContextRestored = () => {
    this.lost = false;
    // The sky's environment map and the horizon colours lived on the lost context: make them again.
    this.envFor = { el: NaN, cloud: NaN };
    this.applyWeather();
    if (!this.weather) this.rebuildEnvironment();
    this.onContextChange?.(false);
  };

  /**
   * What the water's mirror does not draw: the water itself, the rain, the gull's own view model, and (the lead,
   * 16 December 2026) what lies flat on the ground: the roads' strips, the railway's sleepers and check rails. The
   * mirror's eye is under the water looking up, and a face that looks at the sky has its back to it; what little of
   * a steep street it could see from across the river is the ground under the tar, drawn all the same. They were a
   * third of a million triangles a frame at File 1's opening.
   */
  private mirrorHidden(): THREE.Object3D[] {
    if (this.flatFor !== this.dart) {
      this.flatFor = this.dart;
      this.flat = this.dart ? FLAT_ON_THE_GROUND.map((n) => this.dart!.fixed.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o) : [];
    }
    return [this.water.mesh, this.water.farMesh, this.rain.lines, this.viewModel, ...this.flat];
  }
  private flat: THREE.Object3D[] = [];
  private flatFor?: DartScene;

  setDart(dart: DartScene | undefined): void {
    if (this.dart) this.scene.remove(this.dart.fixed, this.dart.floating, this.dart.labels);
    this.dart = dart;
    if (dart) this.scene.add(dart.fixed, dart.floating);
    if (dart) placeLamps('town', dart.lampsLit());
    this.inStream = undefined;
    this.water.setMask(dart?.waterMask);
    this.layDryPlate(dart);
    this.water.setBed(dart?.bed);
    this.baseFogDensity = dart ? FOG_DENSITY_DART : FOG_DENSITY;
    this.applyWeather();
  }

  /** (proof3) Low ground no tide reaches is marked before the river is drawn, so that her sheet over it hides nothing (dryGround.ts). */
  private layDryPlate(dart: DartScene | undefined): void {
    if (this.dryPlate) {
      this.scene.remove(this.dryPlate);
      this.dryPlate.geometry.dispose();
      this.dryPlate = undefined;
    }
    const at = dart?.maskDistance;
    if (!dart?.waterMask || !at) return;
    const g = dryGroundGeometry(dart.waterMask.box, at, (e, n) => dart.groundAt(e, n), MASK_MARGIN_M);
    if (!g) return;
    this.dryPlate = new THREE.Mesh(g, waterMaskMaterial());
    this.dryPlate.name = 'dry-plate';
    this.dryPlate.renderOrder = WATER_MASK_ORDER;
    this.scene.add(this.dryPlate);
  }
  private dryPlate?: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

  setWeather(w: GullWeather): void {
    this.weather = w;
    this.applyWeather();
  }

  /** Dynamic resolution (src/render/dynamicResolution.ts): a share of the preset's pixels while frames run late. */
  dynamicScale = 1;

  setDynamicScale(f: number): void {
    if (Math.abs(f - this.dynamicScale) < 1e-6) return;
    this.dynamicScale = f;
    this.applyPixelRatio();
  }

  private applyPixelRatio(): void {
    this.renderer.setPixelRatio(Math.max(0.35, pixelRatioFor(this.graphics, window.devicePixelRatio) * this.dynamicScale));
    const size = this.renderer.getSize(new THREE.Vector2());
    this.renderer.setSize(size.x, size.y, false);
    this.post?.resize();
  }

  applyGraphics(g: GraphicsSettings, persist = false): void {
    this.graphics = g;
    if (persist) saveGraphics(g);
    this.applyPixelRatio();
    this.water.setDetail(g.water);
    this.reflection.quality = g.water === 'high' ? g.reflections : 'off';
    // Casters seen only in the water's mirror keep their shadows while it is drawn (src/render/shadowCull.ts).
    this.sun.mirrored = this.reflection.quality !== 'off';
    this.water.setReflection(this.reflection.quality === 'off' ? null : this.reflection.picture.texture, this.reflection.matrix);
    this.applyWeather();
  }

  /** The period colour on or off (settings.ts): every program is rebuilt with the other tone mapping (a pause). */
  setPeriodColour(on: boolean): void {
    if (on === this.periodColour) return;
    this.periodColour = on;
    this.renderer.toneMapping = toneMappingFor(on);
    this.envFor = { el: NaN, cloud: NaN };
    this.applyWeather();
    if (!this.weather) this.rebuildEnvironment();
  }

  private rebuildEnvironment(): void {
    const skyScene = new THREE.Scene();
    const mesh = this.sky.mesh.clone();
    mesh.position.set(0, 0, 0);
    skyScene.add(mesh);
    this.sky.disc = false;
    const old = this.envMap;
    this.envMap = this.pmrem.fromScene(skyScene, 0.02).texture;
    this.sky.disc = true;
    this.envLum = this.skyLum;
    this.scene.environmentIntensity = this.envScale;
    this.scene.environment = this.envMap;
    old?.dispose();
  }

  /** Sky, light, haze and rain for the weather and the time of day (SailSim's, relit by agent light: see finish.ts). */
  private applyWeather(): void {
    const fog = this.scene.fog as THREE.FogExp2;
    const w = this.weather;
    if (!w) {
      fog.density = this.baseFogDensity;
      this.water.setFog(this.baseFogDensity);
      return;
    }
    const DEG = Math.PI / 180;
    const { cloud, lowCloud, visibilityM, rainMmH } = w.sky;
    const elev = w.sunElevationDeg;
    const day = daylight(elev);
    this.day = day;
    // A summer evening (File 4): the gold goes with the sun, as it sets.
    const ev = Math.min(1, Math.max(0, w.evening ?? 0)) * smooth(-4, 2, elev);
    sunVector(elev * DEG, w.sunAzimuthDeg * DEG, this.sunDir);
    // (agent cinema) One table gives the sun, the sky, the ground's bounce, the clouds and the exposure (skylight.ts).
    const L = skyLight(elev, cloud, lowCloud, visibilityM, ev);
    this.sunIntensity = L.sun;
    SUN_COLOUR.setRGB(...L.sunCol);
    // With the sun well under, its lamp is the moon's: a thin cold light that casts no shadow and gives the roofs an edge.
    // (skies, D662) One of File 6's darker nights has a moon of its own, or none.
    if (w.night?.moon) sunVector(w.night.moon.el * DEG, w.night.moon.az * DEG, this.moonDir);
    const moon = L.sun > 0 ? 0 : (w.night ? (w.night.moon?.light ?? 0) : MOON.light * (1 - smooth(-9, -3, elev))) * (1 - L.lid);
    if (moon > 0) this.sun.set(this.moonDir, moon, MOON.colour);
    else this.sun.set(this.sunDir, L.sun, SUN_COLOUR);
    // The sky lights the town in two shares: through its own picture (the environment: what glass and water mirror) and
    // through the hemisphere light, which carries shade's colour (finish.ts, SHADE). From below, the ground's bounce.
    const k = 1 - ENV_SHARE;
    this.hemi.intensity = 1;
    this.hemi.color.setRGB(L.skyE[0] * k, L.skyE[1] * k, L.skyE[2] * k);
    this.hemi.groundColor.setRGB(L.groundE[0] * k, L.groundE[1] * k, L.groundE[2] * k);
    // The eye adapts (a photographer opens up): as the light falls the exposure rises, by less than the light, so dusk is
    // still darker than day but the town can be read (backlog F-11). The sky is in the same light and needs no holding back.
    this.renderer.toneMappingExposure = L.exposure;
    const mist = Math.min(1, Math.max(0, (6000 - visibilityM) / 5000));
    this.sky.set(L, cloud, mist, this.sunDir, { dir: this.moonDir, light: moon, colour: MOON.colour }); // (skies) by night the clouds have the moon's light
    // Lit windows, ships' lights and lamps: on with the dusk (the square of the daylight) or the operation's dark.
    // A summer evening lights its windows before the sun is down.
    const lampDay = Math.min(day * day, 0.55 - 0.42 * Math.min(1, Math.max(0, this.lampLight, 0.45 * ev)));
    this.lampFor = this.lampLight;
    this.dart?.setDaylight(lampDay);
    setCloudShade(elev, shadeCover(this.graphics.scenery, cloud), L.lid, this.sunDir); // (D531) none on Smooth
    setPuffLight(L, this.sunDir, { dir: this.moonDir, light: moon, colour: MOON.colour }); // (trifles) and on what hangs in the air
    PUFF_DETAIL.share = this.graphics.scenery === 'low' ? 0.7 : 1;
    // Gull Britannia (agent water): the shore's lit windows in the water come on as the town's do (dart.ts setDaylight).
    const nx = Math.min(1, Math.max(0, (0.55 - lampDay) / 0.4));
    this.water.setNight(nx * nx * (3 - 2 * nx));
    // What the town's lamps light, by how far the sky's own light has gone: at sunset they show and light nothing yet.
    this.lampsUp = nx * nx * (3 - 2 * nx) * (1 - smooth(-3, 3.5, elev) * 0.85);
    fog.density = mistDensity(visibilityM);
    setAir(L, this.sunDir, visibilityM, this.graphics.atmosphere, (c) => toDisplay(c, L.exposure));
    this.updateFogColour();
    // (agent tide) The water is in the same light, from the same table; what is set by the display's colour about it (the
    // boats' contact, foam) by its light as the display shows it (S-7).
    this.water.setFog(fog.density);
    this.water.setLight(L, cloud, mist, this.sunDir, Math.min(1, Math.sqrt(((0.4 * L.sun + lumOf(L.skyE)) * L.exposure) / WATER_NOON)));
    this.water.setRain(rainMmH);
    this.rain.setRate(rainMmH);
    setPatina(L, cloud, this.sunDir, w.wet ?? wetOf(w.sky, elev)); // handoff: (patina) what the panes mirror, and how wet the town stands
    this.skyLum = lumOf(skyIrradiance(L));
    this.envScale = L.env * (this.envLum > 0 ? this.skyLum / this.envLum : 1);
    this.scene.environmentIntensity = this.envScale;
    if (!(Math.abs(elev - this.envFor.el) < 3) || !(Math.abs(cloud - this.envFor.cloud) < 0.15) || !(Math.abs(this.skyLum / this.envLum - 1) < 0.1)) {
      this.envScale = L.env;
      this.rebuildEnvironment();
      this.envFor = { el: elev, cloud };
    }
  }

  /** The haze the camera looks into, as the display shows it: what is mixed by one colour (foam, the mirror's edge, the far shore in the water). */
  private updateFogColour(): void {
    const fog = this.scene.fog as THREE.FogExp2;
    const d = this.camera.getWorldDirection(this.fogDir);
    const l = Math.hypot(d.x, d.z) || 1;
    const s = Math.hypot(this.sunDir.x, this.sunDir.z) || 1;
    fog.color.setRGB(...hazeDisplay(0.5 + (0.5 * (d.x * this.sunDir.x + d.z * this.sunDir.z)) / (l * s)));
  }
  private readonly fogDir = new THREE.Vector3();

  /**
   * handoff: qa (F-10). The water level `toScene` measures from, set before anything is placed for a frame. `render`
   * sets it too, but only after the mission's people and props have been placed with the last frame's: the first
   * frame of a file at another tide (File 3 after the title) put the Boat Float's mud and boats under the water.
   */
  setWaterLevel(wl: number): void {
    this.waterLevel = wl;
  }

  /** Game position (m ODN height) to scene coordinates. */
  toScene(e: number, n: number, h: number, out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(e, h - this.waterLevel, -n);
  }

  setCameraMode(mode: GullCamera): void {
    const was = this.mode;
    this.mode = mode;
    const reduced = this.reducedMotion || this.systemReduced;
    this.blend = !reduced && was !== mode && mode !== 'orbit' && was !== 'free' ? { p: this.camera.position.clone(), q: this.camera.quaternion.clone(), t: 0 } : undefined;
    this.controls.enabled = mode === 'orbit';
    this.viewModel.visible = mode === 'first';
    const near = mode === 'first' ? NEAR_FIRST : NEAR;
    if (this.camera.near !== near) {
      this.camera.near = near;
      this.camera.updateProjectionMatrix();
    }
  }

  /** The wheel: zoom the chase and scenic cameras. */
  zoom(deltaY: number): void {
    this.chaseDist = Math.max(1.8, Math.min(16, this.chaseDist * Math.exp(deltaY * 0.001)));
  }

  /** A fixed viewpoint (game coordinates) that does not follow the gull: screenshots and the title screen. */
  freeCamera(pos: [number, number, number], target: [number, number, number]): void {
    this.mode = 'free';
    this.blend = undefined;
    this.controls.enabled = false;
    this.toScene(pos[0], pos[1], pos[2], this.camera.position);
    const t = this.toScene(target[0], target[1], target[2]);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(t);
  }

  resize(w: number, h: number): void {
    this.renderer.setSize(w, h);
    this.post?.resize();
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.sun.resize();
  }

  /** Draw a frame. */
  render(g: GullPose | undefined, env: GullSceneEnv): void {
    if (this.lost) return;
    this.waterLevel = env.waterLevel;
    if (Math.abs(this.lampLight - this.lampFor) > 0.02) this.applyWeather();
    if (Math.abs(env.windSpeed - this.lastWind.tws) > 0.3 || Math.abs(env.windFromDir - this.lastWind.twd) > 0.05) {
      this.water.setWind(env.windSpeed, env.windFromDir);
      this.lastWind = { tws: env.windSpeed, twd: env.windFromDir };
    }
    const focus = g ? this.toScene(g.e, g.n, g.h) : this.camera.position.clone();
    if (env.puffs !== this.lastPuffs) {
      this.lastPuffs = env.puffs;
      this.water.setPuffsNE(env.puffs ?? []);
    }
    // Inside a room the river is outside the walls: its surface (which may lie above the floor) is not drawn.
    const indoors = !!g?.room && !g.room.open && this.mode !== 'free';
    this.water.mesh.visible = this.water.farMesh.visible = !indoors;
    // Gull Britannia (agent water, round 2): the waves' lengths follow the sea where the picture is: at the gull, or at a
    // free camera (the survey views and screenshots looked at Start Bay with the river's short chop).
    const free = this.mode === 'free' || !g;
    const seaN = free ? -this.camera.position.z : g.n;
    const seaE = free ? this.camera.position.x : g.e;
    if (env.sea) this.water.updateField(env.sea, this.camera.position.x, this.camera.position.z, env.time, env.sea(seaN, seaE), env.current ?? { n: 0, e: 0 });
    if (g && this.mode !== 'free') this.updateCamera(g, env);
    this.thin(g, focus);
    this.behindHer(g, env);
    this.updateFogColour();
    setLamps(this.lampsUp, this.waterLevel);
    SUN_THROUGH.uSunDirView.value.copy(this.sunDir).transformDirection(this.camera.matrixWorldInverse);
    SUN_THROUGH.uSunLight.value.copy(SUN_COLOUR).multiplyScalar(this.sunIntensity);
    this.sun.update(focus);
    setPuffEye(this.camera.position);
    this.water.update(env.time, this.camera);
    const to = env.windFromDir + Math.PI;
    const wx = Math.sin(to) * env.windSpeed;
    const wz = -Math.cos(to) * env.windSpeed;
    // (trifles) Under reduced motion the clouds stand, and so do their shadows.
    this.sky.update(this.camera, this.reducedMotion || this.systemReduced ? 0 : env.frameDt, wx, wz);
    moveCloudShade(this.sky.over);
    this.rain.update(this.camera, env.frameDt, wx, wz);
    if (this.dart && env.dart) {
      this.lastDart = { ...env.dart, windAt: env.dart.windAt ?? env.windAt, camera: this.camera, time: env.time };
      this.dart.update(this.lastDart);
      this.water.setWaterLevel(env.dart.waterLevel);
    }
    if (this.placing) {
      this.setEmptiesAside();
      return;
    }
    for (const m of this.empties.keys()) if (m.count > 0) this.bringBack(m);
    this.updateWaterMarks(env); // Gull Britannia (agent water)
    this.updateGullOnWater(g, env); // Gull Britannia (agent water2)
    this.game.position.y = 0;
    const drawn = this.water.reflectionWanted && this.reflection.render(this.renderer, this.scene, this.camera, this.mirrorHidden(), (this.scene.fog as THREE.FogExp2 | null)?.color ?? FOG, this.sun.shadowsDrawn);
    this.water.reflectionDrawn(drawn);
    VIEWPORT.uViewportH.value = this.renderer.getDrawingBufferSize(this.bufferSize).y;
    if (this.graphics.ambientOcclusion) {
      this.post ??= new PostPipeline(this.renderer, this.scene, this.camera);
      this.post.render(env.frameDt);
    } else this.renderer.render(this.scene, this.camera);
    plainCloseFade(); // (nearlens) a photograph taken next has a lens of its own
  }

  // Gull Britannia (agent water): what the river's surface shows of its surroundings (src/render/water.ts).
  private waterFrame = 0;
  private readonly skylineAt = new THREE.Vector3(NaN, NaN, NaN);
  private readonly skylineBuf = new Uint8Array(SKYLINE_N * 4 * 2); // Gull Britannia (agent water2): far and near shore rows
  /** (ships2) A vessel under way that the scenery's traffic does not know of, for the water's wakes (scene coordinates). */
  alsoUnderWay?: () => WakeOf | readonly WakeOf[] | undefined; // handoff: (floats) one or several
  /** (tide) What stands in the stream and never moves: buoys and piles (scene x and z, and how wide). */
  private inStream: readonly { x: number; z: number; size: number }[] | undefined;
  /** (tide) How far each vessel under way has come since she set off, and how her track bends. */
  private readonly tracks = new Map<string, { x: number; z: number; heading: number; run: number; bend: number; t: number }>();
  private readonly lampsAt = { x: NaN, z: NaN, of: undefined as unknown };

  private track(id: string, x: number, z: number, heading: number, now: number): { run: number; bend: number } {
    let k = this.tracks.get(id);
    // One not seen for a while has just set off if she is where she was, and has been under way all along if she is not.
    if (!k || now < k.t || now - k.t > 20) this.tracks.set(id, (k = { x, z, heading, run: k && Math.hypot(x - k.x, z - k.z) < 60 ? 0 : 400, bend: 0, t: now }));
    const d = Math.hypot(x - k.x, z - k.z);
    if (d > 0.5) {
      const turn = Math.atan2(Math.sin(heading - k.heading), Math.cos(heading - k.heading));
      const e = Math.min(1, d / 12);
      k.bend += (Math.max(-0.02, Math.min(0.02, turn / d)) - k.bend) * e;
      k.run += d;
      k.x = x;
      k.z = z;
      k.heading = heading;
    }
    k.t = now;
    return k;
  }

  private readonly waterFwd = new THREE.Vector3();

  /**
   * The stream at the camera (the waves and the slicks run with it), the skyline the water mirrors (when the camera has
   * moved, or every half-second or so), the wakes of the vessels under way nearest the view and the stream's marks
   * behind the moored boats there.
   */
  private updateWaterMarks(env: GullSceneEnv): void {
    const c = this.camera.position;
    const camE = c.x;
    const camN = -c.z;
    this.water.setReducedMotion(this.reducedMotion || this.systemReduced);
    // Gull Britannia (agent water2): the boats' contact with the water in this light, lapping on their weather side.
    SKIRT_LIGHT.uLight.value = this.water.light;
    SKIRT_LIGHT.uDrift.value = this.reducedMotion || this.systemReduced ? 0.3 : 1;
    SKIRT_LIGHT.uWeather.value.set(Math.sin(env.windFromDir), -Math.cos(env.windFromDir));
    let stream = env.current ?? env.dart?.stream(camN, camE);
    const drawn = env.tideRate !== undefined ? drawnStream(env.tideRate) : undefined;
    if (drawn && !(stream && Math.hypot(stream.n, stream.e) > 0.02)) stream = drawn;
    if (stream) this.water.setCurrent(stream);
    const frame = this.waterFrame++;
    this.updateMoonPath(frame);
    if (env.groundAt && (frame % 30 === 0 || !(Math.hypot(c.x - this.skylineAt.x, c.z - this.skylineAt.z) < 6))) { // Gull Britannia (agent water2): 6 m (was 15), the near shore moves fast
      waterSkyline(camE, camN, env.waterLevel, env.groundAt, this.skylineBuf);
      this.water.setSkyline(this.skylineBuf);
      this.skylineAt.copy(c);
    }
    // (tide) The lamps' streaks: each lamp by its bearing from here, worked again when the eye has moved or a file has lit others.
    if (this.lampsUp > 0.01) {
      if (this.lampsAt.of !== lampsNow || !(Math.hypot(c.x - this.lampsAt.x, c.z - this.lampsAt.z) < 1.5)) {
        this.water.setLamps(lampsNow, c.x, c.z, this.lampsUp);
        this.lampsAt.x = c.x;
        this.lampsAt.z = c.z;
        this.lampsAt.of = lampsNow;
      } else this.water.lampsLevel(this.lampsUp);
    } else this.water.lampsLevel(0);
    const dart = this.dart;
    if (!dart || !env.dart) {
      this.water.setWakes([]);
      this.water.setTideMarks([]);
      return;
    }
    // Where the camera looks, about 60 m ahead on the water: the marks nearest that are the ones seen.
    const f = this.camera.getWorldDirection(this.waterFwd);
    const fl = Math.hypot(f.x, f.z) || 1;
    const fe = camE + (f.x / fl) * 60;
    const fn = camN - (f.z / fl) * 60;
    const wakes: (WakeOf & { d: number })[] = [];
    for (const v of dart.vesselsNow) {
      // (the lead) Nor one making sternway: the wake is drawn from her bow aft, and a boat backing off a wall had a
      // bow wave at the end she was leaving by and a wake where she had never been.
      if (!v.moving || !(v.sog > 0.3) || v.astern) continue;
      const d = Math.hypot(v.e - fe, v.n - fn);
      if (d < 1500) wakes.push({ d, x: v.e, z: -v.n, hx: Math.sin(v.heading), hz: -Math.cos(v.heading), speed: v.sog, length: v.length, beam: v.beam, ...this.track(v.id, v.e, -v.n, v.heading, env.time), kind: v.kind === 'floating-bridge' ? 2 : 0 });
    }
    // handoff: (ships2) and a vessel the traffic does not know of: PS Duke of Devonshire on her round (steamerView.ts).
    const others = this.alsoUnderWay?.();
    for (const also of others === undefined ? [] : 'length' in others && 'x' in others ? [others] : (others as readonly WakeOf[])) {
      const d = Math.hypot(also.x - fe, -also.z - fn);
      const t = this.track(`also:${also.length}`, also.x, also.z, Math.atan2(also.hx, -also.hz), env.time);
      if (d < 1500) wakes.push({ d, run: t.run, bend: t.bend, ...also });
    }
    wakes.sort((a, b) => a.d - b.d);
    this.water.setWakes(wakes);
    if (frame % 30 !== 0) return;
    const marks = [];
    // Gull Britannia (agent water2): from each boat as drawn (dart.mooredNow), not from her buoy: the boats lie to the
    // wind where the game has no stream, so a mark set off from the buoy along the drawn stream floated metres clear of
    // her as a grey smudge. The mark now starts at her hull's downstream side.
    for (const m of dart.mooredNow) {
      const d = Math.hypot(m.e - fe, m.n - fn);
      if (d > 450) continue;
      let s = env.dart.stream(m.n, m.e);
      if (drawn && !(Math.hypot(s.n, s.e) > 0.02)) s = drawn;
      const sp = Math.hypot(s.n, s.e);
      if (sp < 0.05) continue;
      const ue = s.e / sp;
      const un = s.n / sp;
      // Her extent downstream: half her length along her axis, half her beam across it.
      const along = Math.abs(ue * Math.sin(m.heading) + un * Math.cos(m.heading));
      const back = 0.5 * m.l * along + 0.16 * m.l * Math.sqrt(Math.max(0, 1 - along * along));
      marks.push({ d, x: m.e + ue * back, z: -(m.n + un * back), size: Math.max(1.2, m.l * 0.35), strength: Math.min(1, sp / 0.7) });
    }
    // (tide) And every buoy and pile near, whose own small V the stream draws: how fast it runs by the drawn stream.
    const here = drawn ?? (stream && { n: stream.n, e: stream.e });
    const run = here ? Math.hypot(here.n, here.e) : 0;
    if (run > 0.05)
      for (const p of (this.inStream ??= standingInStream(dart))) {
        const d = Math.hypot(p.x - fe, -p.z - fn);
        if (d < 160) marks.push({ d: d * 1.3, x: p.x, z: p.z, size: p.size, strength: Math.min(1, run / 0.7) });
      }
    marks.sort((a, b) => a.d - b.d);
    this.water.setTideMarks(marks);
  }

  // Gull Britannia (agent water2): the player's gull in the water: her meniscus, and rings where she lands, paddles,
  // takes off and swims (src/render/water.ts setRings, setBody). Drawing only: read from the pose, nothing in the game.
  private readonly rings: { x: number; z: number; born: number; strength: number }[] = [];
  private wasAfloat = false;
  private wasAt = { x: NaN, z: NaN, t: NaN };
  private ringT = 0;

  private addRing(x: number, z: number, strength: number): void {
    this.rings.unshift({ x, z, born: this.water.time, strength });
    if (this.rings.length > N_RING) this.rings.length = N_RING;
  }

  private updateGullOnWater(g: GullPose | undefined, env: GullSceneEnv): void {
    const now = this.water.time;
    // The water's clock went back (a new file): old rings would be born in the future.
    if (this.rings.length && this.rings[0]!.born > now + 0.01) this.rings.length = 0;
    const afloat = !!g?.afloat && this.mode !== 'free';
    if (g && this.mode !== 'free') {
      const x = g.e;
      const z = -g.n;
      const dt = Number.isFinite(this.wasAt.t) ? now - this.wasAt.t : 0;
      const moved = dt > 0 && dt < 0.5 ? Math.hypot(x - this.wasAt.x, z - this.wasAt.z) / dt : 0;
      if (afloat !== this.wasAfloat && (afloat || g.h - env.waterLevel < 1.5)) {
        // Landing on the water, or leaving it: a strong ring and a second just after.
        this.addRing(x, z, 1);
        this.ringT = afloat ? 0.35 : 0;
      } else if (afloat) {
        // Swimming: a ring every quarter second at her breast makes the V of a small wake; sitting still, a slow one
        // now and then from her paddling.
        const every = moved > 0.15 ? 0.28 : 1.6;
        if (dt > 0) this.ringT -= dt;
        if (this.ringT <= 0) {
          this.ringT = every;
          const s = moved > 0.15 ? Math.min(0.8, 0.35 + 0.4 * moved) : 0.3;
          const hx = Math.sin(g.yaw);
          const hz = -Math.cos(g.yaw);
          this.addRing(x + hx * 0.12, z + hz * 0.12, s);
        }
      }
      this.wasAt = { x, z, t: now };
    }
    this.wasAfloat = afloat;
    // Rings older than five seconds are spent.
    while (this.rings.length && now - this.rings[this.rings.length - 1]!.born > 5 / Math.max(0.3, this.reducedMotion || this.systemReduced ? 0.3 : 1)) this.rings.pop();
    this.water.setRings(this.rings);
    this.water.setBody(afloat && g ? { x: g.e, z: -g.n, hx: Math.sin(g.yaw), hz: -Math.cos(g.yaw), halfLength: 0.27, halfWidth: 0.13, afloat: 1 } : null);
  }

  /** The town's last update (dart.ts), for a photograph's frame: the same moment, seen from elsewhere. */
  private lastDart?: DartUpdate;

  /**
   * The file's photographs (game/photographs.ts): one frame of the scene from `shot`, drawn small into a corner of the
   * picture before this frame's own drawing covers it, and read back. It never becomes a second live view: one frame,
   * at a moment the controller chooses, with the programs already compiled for the screen (a render target would
   * build every program again without tone mapping: a long pause). `hide` is left out of it (the gull, the marks drawn
   * for the player). The water's mirror and the sun's shadows are drawn for this view. Undefined with no context.
   */
  takePrint(shot: { eye: { e: number; n: number; h: number }; at: { e: number; n: number; h: number }; fov: number }, hide: readonly THREE.Object3D[] = []): PrintPending | undefined {
    if (this.lost) return undefined;
    const r = this.renderer;
    const t0 = performance.now();
    const buf = r.getDrawingBufferSize(new THREE.Vector2());
    let w = Math.min(PRINT_W, buf.x);
    let h = Math.round((w * 2) / 3);
    if (h > buf.y) {
      h = buf.y;
      w = Math.round(h * 1.5);
    }
    if (w < 8 || h < 8) return undefined;
    const cam = this.camera;
    const was = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, aspect: cam.aspect, up: cam.up.clone() };
    const hidden = [...hide, this.viewModel].filter((o) => o.visible);
    for (const o of hidden) o.visible = false;
    this.toScene(shot.eye.e, shot.eye.n, shot.eye.h, cam.position);
    cam.up.set(0, 1, 0);
    const at = this.toScene(shot.at.e, shot.at.n, shot.at.h);
    cam.lookAt(at);
    cam.fov = shot.fov;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    // The town's detail, the sun's shadows and the water's mirror, for this view.
    if (this.dart && this.lastDart) this.dart.update({ ...this.lastDart, camera: cam });
    this.sun.update(at);
    SUN_THROUGH.uSunDirView.value.copy(this.sunDir).transformDirection(cam.matrixWorldInverse);
    this.water.update(this.water.time, cam);
    const fogColour = (this.scene.fog as THREE.FogExp2 | null)?.color ?? FOG;
    const drawn = this.water.reflectionWanted && this.reflection.render(r, this.scene, cam, this.mirrorHidden(), fogColour, this.sun.shadowsDrawn);
    this.water.reflectionDrawn(drawn);
    const pr = r.getPixelRatio();
    const full = r.getSize(new THREE.Vector2());
    r.setViewport(0, 0, w / pr, h / pr);
    r.setScissor(0, 0, w / pr, h / pr);
    r.setScissorTest(true);
    r.render(this.scene, cam);
    const calls = r.info.render.calls;
    const triangles = r.info.render.triangles;
    // Read it back without waiting: into a pixel buffer, behind a fence (WebGL 2). A plain readPixels here would hold
    // the frame until the card had drawn everything queued before it (seconds on a software renderer).
    const gl = r.getContext() as WebGL2RenderingContext;
    const pbo = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    let sync: WebGLSync | null = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    r.setScissorTest(false);
    r.setViewport(0, 0, full.x, full.y);
    cam.position.copy(was.p);
    cam.quaternion.copy(was.q);
    cam.up.copy(was.up);
    cam.fov = was.fov;
    cam.aspect = was.aspect;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    for (const o of hidden) o.visible = true;
    // The town, the sun and the water follow the camera again with the next frame's drawing.
    if (this.dart && this.lastDart) this.dart.update(this.lastDart);
    const drop = () => {
      if (sync) gl.deleteSync(sync);
      gl.deleteBuffer(pbo);
      sync = null;
    };
    const read = (): Uint8Array => {
      const pixels = new Uint8Array(w * h * 4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      drop();
      return pixels;
    };
    const poll = (): Uint8Array | undefined => {
      if (!sync || this.lost) return undefined;
      const st = gl.clientWaitSync(sync, 0, 0);
      if (st !== gl.ALREADY_SIGNALED && st !== gl.CONDITION_SATISFIED) return undefined;
      return read();
    };
    // Reading the buffer before its fence has signalled waits for the card (the browser may warn that it did).
    const now = (): Uint8Array | undefined => (!sync || this.lost ? undefined : read());
    return { w, h, ms: performance.now() - t0, calls, triangles, poll, now, drop };
  }

  private moonPath?: THREE.Mesh | null;
  private readonly moonAt = new THREE.Vector3();
  private moonKids = -1;

  /**
   * Gull Britannia (agent water, round 2): File 6's moon lays its path on the water through the water's own highlight; the
   * textured strip the mission drew (m6props.ts 'moonpath', whose glitter cells read as pale blocks) is hidden.
   */
  private updateMoonPath(frame: number): void {
    // Look again when the mission's props change (a new mission adds or removes children), and now and then.
    let kids = 0;
    for (const c of this.game.children) kids += 1 + c.children.length;
    if (this.moonPath === undefined || (this.moonPath === null && (frame % 60 === 0 || kids !== this.moonKids))) {
      this.moonPath = (this.game.getObjectByName('moonpath') as THREE.Mesh | undefined) ?? null;
    }
    this.moonKids = kids;
    const path = this.moonPath;
    let attached = false;
    for (let o = path?.parent; o; o = o.parent) if (o === this.game) attached = true;
    if (path && !attached) this.moonPath = null;
    const night = this.weather?.night; // (skies, D662)
    if (night && path && attached) {
      const face = path.parent!;
      face.visible = !!night.moon;
      if (night.moon) {
        face.position.copy(this.camera.position).addScaledVector(this.moonDir, 2460);
        face.lookAt(this.camera.position);
      }
    }
    if (!path || !attached || !path.parent!.visible || this.camera.position.y > 400) {
      this.water.setMoon(null);
      return;
    }
    const lit = ((path.material as THREE.MeshBasicMaterial).opacity ?? 0) / 0.55;
    path.visible = false;
    path.parent!.getWorldPosition(this.moonAt).sub(this.camera.position);
    this.water.setMoon(this.moonAt, Math.min(1, lit));
    this.moonDir.copy(this.moonAt).normalize();
  }

  private roomId = '';

  /** Bring a point (scene coordinates) inside a room's walls, floor and deckhead, with a little room to spare. */
  private clampToRoom(p: THREE.Vector3, r: Room): void {
    const e = p.x;
    const n = -p.z;
    const h = p.y + this.waterLevel;
    const s = Math.sin(r.yaw);
    const k = Math.cos(r.yaw);
    const de = e - r.e;
    const dn = n - r.n;
    const m = 0.3;
    const a = Math.max(-r.halfLen + m, Math.min(r.halfLen - m, de * s + dn * k));
    const c = Math.max(-r.halfWid + m, Math.min(r.halfWid - m, de * k - dn * s));
    const hh = Math.max(r.h0 + 0.5, Math.min(r.h1 - 0.25, h));
    p.set(r.e + a * s + c * k, hh - this.waterLevel, -(r.n + a * k - c * s));
  }

  /**
   * handoff: (wayin) In a room the walls can bring the lens into the gull: on File 4's pipe run, under the deckhead and
   * against a bulkhead, the boom was held right behind her head and she filled the picture (the lens inside her
   * outline). Where the clamped eye is nearer than ROOM_STAND_OFF, it goes back along the room, away from where she
   * looks; where a bulkhead stops that, out across the room beside her (over the passage), so that what she looks at
   * is in the picture, and she is (true: the view then turns most of the way to her). Rooms only: out of doors nothing changes.
   */
  private standOffInRoom(eye: THREE.Vector3, body: THREE.Vector3, look: THREE.Vector3, r: Room): boolean {
    const need = (): number => {
      const d = eye.distanceTo(body);
      return d >= ROOM_STAND_OFF ? 0 : Math.sqrt(ROOM_STAND_OFF * ROOM_STAND_OFF - d * d);
    };
    if (!need()) return false;
    // The room's length and width in the scene (x = e, z = −n).
    const along = new THREE.Vector3(Math.sin(r.yaw), 0, -Math.cos(r.yaw));
    const across = new THREE.Vector3(Math.cos(r.yaw), 0, Math.sin(r.yaw));
    const lookAlong = look.x * along.x + look.z * along.z;
    if (Math.abs(lookAlong) > 0.2) {
      eye.addScaledVector(along, -Math.sign(lookAlong) * need());
      this.clampToRoom(eye, r);
    }
    if (!need()) return false;
    // Out across the room, to the side with more of it.
    const side = (body.x - r.e) * across.x + (body.z + r.n) * across.z;
    eye.addScaledVector(across, (side > 0 ? -1 : 1) * need());
    this.clampToRoom(eye, r);
    return true;
  }

  private updateCamera(g: GullPose, env: GullSceneEnv): void {
    const dt = env.frameDt;
    const reduced = this.reducedMotion || this.systemReduced;
    setFlagMotionReduced(reduced);
    const body = this.toScene(g.e, g.n, g.h);
    // Settled on a perch that is there to watch something: the gull has turned to it (Gull.faceSubject). The view
    // follows over PERCH_TURN_S from where it was looking, or cuts there under reduced motion. The player's own look
    // moves the view at once all the while: the sweep is only an offset that shrinks to nothing.
    let cut = false;
    if (g.faced !== this.faced) {
      if (this.faced !== undefined && !reduced && !g.gate) {
        const dy = Math.atan2(Math.sin(this.lastLook.yaw - g.yaw), Math.cos(this.lastLook.yaw - g.yaw));
        // Gull Britannia: (leads) One that set out in the glide goes on along the same curve: no stop as the feet come down.
        const t = this.early / PERCH_TURN_S;
        const left = 1 - t * t * (3 - 2 * t);
        this.turn = { yaw: dy / left, pitch: (this.lastLook.pitch - g.pitch) / left, t: this.early };
      } else cut = this.faced !== undefined;
      this.faced = g.faced;
    }
    let yaw = g.yaw;
    let pitch = g.pitch;
    if (this.turn) {
      this.turn.t += dt;
      const t = Math.min(1, this.turn.t / PERCH_TURN_S);
      const left = 1 - t * t * (3 - 2 * t);
      yaw += this.turn.yaw * left;
      pitch += this.turn.pitch * left;
      if (t >= 1 || reduced) this.turn = undefined;
    }
    // Gull Britannia: (leads) The last of a glide in to a perch: the view sets out for what it will rest on (Gull.turningTo).
    if (g.turnTo && !reduced && !g.gate) {
      this.early = Math.min(this.early + dt, PERCH_TURN_S * 0.6);
      const t = this.early / PERCH_TURN_S;
      const k = t * t * (3 - 2 * t);
      yaw += Math.atan2(Math.sin(g.turnTo.yaw - yaw), Math.cos(g.turnTo.yaw - yaw)) * k;
      pitch += (g.turnTo.pitch - pitch) * k;
    } else this.early = 0;
    this.lastLook = { yaw, pitch };
    const c = Math.cos(pitch);
    const look = new THREE.Vector3(Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c);
    const bankTarget = cameraBank(g.roll ?? 0, g.airborne, reduced, this.cameraLean);
    this.bank += (bankTarget - this.bank) * (1 - Math.exp(-6 * dt));
    if (g.tumbling && !reduced) this.shake = 1;
    this.shake = Math.max(0, this.shake - dt * 2);
    let wantFov = this.baseFov + (reduced ? 3 : 11) * Math.min(1, Math.max(0, (g.speed - 12) / 20));
    const gate = this.mode === 'chase' ? g.gate : undefined;
    // From the gate's view back to the chase: eased, as a change of camera is (at once under reduced motion).
    const leftGate = this.wasGate && !gate;
    // Only from a gate over this gull: a gate left behind by another file (a test going from one to the next) is a cut.
    // (frontdoor: File 1's gate is held into the first second, so it is the last view when that file is left.)
    if (leftGate && !reduced && this.camera.position.distanceTo(body) < 40) this.blend = { p: this.camera.position.clone(), q: this.camera.quaternion.clone(), t: 0 };
    this.wasGate = !!gate;
    this.wasGateFrame = leftGate;
    // (review 8, Y-4) A held close view (File 8's table): eased in and out as a change of camera is.
    const close = this.mode === 'chase' && !gate ? g.close : undefined;
    const leftClose = this.wasClose && !close;
    if (!!close !== this.wasClose && !reduced && this.camera.position.distanceTo(body) < 40) this.blend = { p: this.camera.position.clone(), q: this.camera.quaternion.clone(), t: 0 };
    this.wasClose = !!close;
    if (this.mode === 'chase' && close) {
      this.gateTip = 0;
      this.toScene(close.eye.e, close.eye.n, close.eye.h, this.camera.position);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(this.toScene(close.at.e, close.at.n, close.at.h));
      // Never under the plates at the foot: the chase's own rule (below).
      this.camera.updateMatrixWorld(true);
      const gp = this.toScene(g.e, g.n, g.h).project(this.camera);
      if (gp.z < 1 && gp.y < this.gullFloor) {
        const t = Math.tan((this.camera.fov * Math.PI) / 360);
        this.camera.rotateX(Math.atan(gp.y * t) - Math.atan(this.gullFloor * t));
      }
    } else if (this.mode === 'chase' && gate) {
      // The Ready gate's own view of the gull and what the file is about (chaseCam.ts gateCamera).
      const v = gateCamera(g, gate);
      this.toScene(v.eye.e, v.eye.n, v.eye.h, this.camera.position);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(this.camera.position.clone().add(new THREE.Vector3(v.dir.e, v.dir.h, -v.dir.n).multiplyScalar(100)));
      // (review 8, Y-5) Held into play, the gate's view has the prompt and the radio at its foot, and at 960×540 a radio
      // line of three rows stood the prompt over the gull on her nest. The view tips down, eased, until her feet stand
      // above them (the chase's own rule, below); at the Ready gate there are no such plates and nothing tips.
      const want = this.tipForFeet(g); // Gull Britannia: (leads) her feet, not her middle: File 4's prompt lay over her legs
      this.gateTip += (want - this.gateTip) * (reduced ? 1 : 1 - Math.exp(-4 * dt));
      this.camera.rotateX(this.gateTip);
    } else if (this.mode === 'chase') {
      this.gateTip = 0;
      const scout = g.scouting;
      this.wideK += ((g.wide ? 1 : 0) - this.wideK) * (1 - Math.exp(-2 * dt));
      // Standing, walking or swimming: the camera comes in to her height (review 1210, S-10); out again on take-off. At
      // once from a gate (the gate's view hands over to it) and under reduced motion.
      const down = g.airborne || g.tumbling ? 0 : 1;
      if (reduced || this.wasGateFrame) this.groundK = down;
      else this.groundK += (down - this.groundK) * (1 - Math.exp(-(down > this.groundK ? GROUND_IN : GROUND_OUT) * dt));
      const boom = chaseBoom(this.chaseDist, this.groundK, scout, this.wideK);
      const distance = boom.dist;
      // A little above the gull; over the shoulder while scouting (a little to the right).
      const target = { e: g.e, n: g.n, h: g.h + 0.3 };
      if (scout) {
        target.e += Math.cos(g.yaw) * 0.35;
        target.n -= Math.sin(g.yaw) * 0.35;
      }
      // The camera rides with the gull; only its boom trails a turn. It keeps the gull in sight past roofs, chimneys and
      // the mission's solids, swinging up over them or coming in (chaseCam.ts). In a room the room's walls are the
      // limit instead (they are solids the height grid knows nothing of), a little wider.
      const roomId = g.room?.id ?? '';
      const newRoom = roomId !== this.roomId;
      const snap = !!this.blend || leftGate || leftClose || cut || (newRoom && (reduced || !env.lens));
      this.roomId = roomId;
      const groundAt = env.groundAt;
      const solidAt = env.solidAt;
      const r = this.rig.update({
        target,
        look: { e: look.x, n: -look.z, h: look.y },
        dist: distance,
        up: boom.up,
        dt,
        snap,
        probe: g.room || !groundAt ? undefined : { top: groundAt, solid: solidAt },
      });
      // (ninth, Z-23) To one side of a mast behind her perch (chaseCam.ts asideEye).
      const aside = g.room ? 0 : (g.aside ?? 0);
      const way = { e: look.x, n: -look.z, h: 0 };
      const out = asideEye(r.eye, way, aside, this.groundK);
      const eye = this.toScene(out.e, out.n, out.h);
      // Low behind a swimming gull, looking up: never under the water's skin (the grid's top there is the river bed).
      if (!g.room && eye.y < 0.25) eye.y = 0.25;
      let beside = false;
      if (g.room) {
        // (nearlens) In a doorway the boom reaches back into the room she comes from, if she is in sight from there.
        const at = { e: eye.x, n: -eye.z, h: eye.y + this.waterLevel };
        const through = !!env.lens && Math.min(g.room.halfLen, g.room.halfWid) < 1.2 && env.lens.open(at, 0.2) && lineClear({ e: g.e, n: g.n, h: g.h + 0.1 }, at, env.lens);
        if (!through) this.clampToRoom(eye, g.room);
        beside = this.standOffInRoom(eye, body, look, g.room);
        wantFov += 8;
      }
      // Gull Britannia: (nearlens) Out of a desk, a lamp post, a bulkhead, and round whoever stands there, by the least that will do.
      let round = 0;
      let near = NEAR;
      if (env.lens) {
        const wl = this.waterLevel;
        const kept = this.lensKeeper.settle({ gull: { e: g.e, n: g.n, h: g.h + 0.1 }, eye: { e: eye.x, n: -eye.z, h: eye.y + wl }, dt, world: env.lens, ground: this.groundK, speed: g.speed, reduced, inside: !!g.room, cut: snap && !(newRoom && !leftGate && !leftClose && !cut && !this.blend), room: newRoom, turned: look.angleTo(this.lensLook) });
        this.lensLook.copy(look);
        round = kept.round;
        // With a wall or somebody at arm's length the near plane comes in, or its corners cut them open.
        const e = kept.eye;
        near = !env.lens.open(e, CLOSE_BY) || env.lens.bodies.some((b) => Math.hypot(b.e - e.e, b.n - e.n) < CLOSE_BY + PERSON.r && e.h < b.top + CLOSE_BY) ? NEAR_CLOSE : NEAR;
        this.toScene(kept.eye.e, kept.eye.n, kept.eye.h, eye);
      }
      if (this.camera.near !== near) {
        this.camera.near = near;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.copy(eye);
      // Gull Britannia: (leads) Scouting on her feet, the view is where she looks. Drawn in to stand her over the plates in a lens of
      // 30 degrees it looked at the roof under her, and whoever she was scouting was off the top of the picture.
      this.scoutK += ((scout && !g.room && !g.airborne && !g.tumbling ? 1 : 0) - this.scoutK) * (reduced || snap ? 1 : 1 - Math.exp(-7 * dt));
      const ga = groundAim(r.aimAhead * Math.max(0, Math.cos(round)), this.groundK * (1 - this.scoutK), this.rig.rise);
      const to = asideEye(target, way, aside * ASIDE_AIM, this.groundK);
      const aim = this.toScene(to.e, to.n, target.h - ga.drop).addScaledVector(look, ga.ahead);
      // handoff: (wayin) Beside her in a room (standOffInRoom), the view turns most of the way to her, so both are in it.
      if (beside) aim.lerp(body, 0.7);
      this.camera.up.set(0, 1, 0).applyAxisAngle(look.clone().setY(0).normalize(), reduced ? 0 : this.bank * 0.5);
      this.camera.lookAt(aim);
      this.camera.up.set(0, 1, 0);
      // Never under the plates at the foot (the prompt and the radio): where the gull would fall below GULL_FLOOR_Y
      // (a camera swung up over a roof behind her looks down on her), the view tips down until she stands at it
      // (review 3, T-4: on a roof's edge over Duke Street she was under the prompt). The camera does not move.
      this.camera.updateMatrixWorld(true);
      const gp = this.toScene(g.e, g.n, g.h).project(this.camera);
      if (gp.z < 1 && gp.y < this.gullFloor) {
        const t = Math.tan((this.camera.fov * Math.PI) / 360);
        this.camera.rotateX((Math.atan(gp.y * t) - Math.atan(this.gullFloor * t)) * (1 - this.scoutK));
      }
      // Gull Britannia: (leads, B-30) That is her middle. On her feet two metres off, her feet hang a tenth of the picture lower,
      // behind the prompt: they stand over the plates that are there now, eased as the plates come and go.
      const lift = scout ? 0 : this.tipForFeet(g) * this.groundK;
      this.feetTip += (lift - this.feetTip) * (reduced || snap ? 1 : 1 - Math.exp(-4 * dt));
      this.camera.rotateX(this.feetTip);
      // (nearlens) A lens close beside her, or one that has just gone round something, still has her in the picture.
      if (!scout) this.keepInPicture(body);
      if (scout) wantFov = 30;
    } else if (this.mode === 'first') {
      const eye = body.clone().add(new THREE.Vector3(0, 0.14, 0));
      if (!reduced) {
        if (g.walking) {
          this.bobT += dt * 13;
          eye.y += Math.sin(this.bobT) * 0.03;
        }
        if (this.shake > 0) eye.add(new THREE.Vector3((Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1, 0).multiplyScalar(this.shake));
      }
      this.camera.position.copy(eye);
      this.camera.up.set(0, 1, 0).applyAxisAngle(look.clone().setY(0).normalize(), this.bank);
      this.camera.lookAt(eye.clone().add(look));
      this.camera.up.set(0, 1, 0);
      if (g.scouting) wantFov = 30;
    } else if (this.mode === 'scenic') {
      if (!reduced) this.scenicT += dt;
      const a = this.scenicT * 0.12 + g.yaw + Math.PI * 0.75;
      const d = 9 + this.chaseDist * 2;
      const p = body.clone().add(new THREE.Vector3(Math.sin(a) * d, 3 + d * 0.25, -Math.cos(a) * d));
      if (env.groundAt) p.y = Math.max(p.y, env.groundAt(p.x, -p.z) - this.waterLevel + 2);
      this.camera.position.lerp(p, this.blend || this.camera.position.distanceTo(p) > 60 ? 1 : 1 - Math.exp(-3 * dt));
      this.camera.lookAt(body.clone().add(new THREE.Vector3(0, 0.3, 0)));
      wantFov = 45;
    } else if (this.mode === 'orbit') {
      const delta = body.clone().add(new THREE.Vector3(0, 0.3, 0)).sub(this.controls.target);
      if (delta.length() < 50) this.camera.position.add(delta);
      this.controls.target.add(delta);
      this.controls.update();
    }
    if (gate?.fov) wantFov = gate.fov;
    // The gate's own lens is set at once; from it back to the chase's, eased (at once under reduced motion).
    if (gate || (leftGate && reduced)) this.fov = wantFov;
    else this.fov += (wantFov - this.fov) * (1 - Math.exp(-7 * dt));
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
    if (this.blend) {
      this.blend.t += dt;
      const t = Math.min(1, this.blend.t / BLEND_S);
      const e = t * t * (3 - 2 * t);
      this.camera.position.lerpVectors(this.blend.p, this.camera.position.clone(), e);
      this.camera.quaternion.slerpQuaternions(this.blend.q, this.camera.quaternion.clone(), e);
      if (t >= 1) this.blend = undefined;
    }
    this.camVel.set(0, 0, 0);
  }

  /** (nearlens) Whoever stands before her or against the lens is drawn thin in the frame to come (src/render/closeFade.ts). */
  private thin(g: GullPose | undefined, gull: THREE.Vector3): void {
    if (g && this.mode === 'chase' && !g.scouting) setCloseFade(this.camera.position, gull);
    else plainCloseFade(this.mode === 'first' || (this.mode === 'chase' && !!g));
  }

  /** (nearlens) Is the sky behind her, from here? Eased, so that a roof's edge going by does not blink (plumage.ts AGAINST_SKY). */
  private behindHer(g: GullPose | undefined, env: GullSceneEnv): void {
    const c = this.camera.position;
    const want = g && env.groundAt && this.mode !== 'first' && !g.room ? this.day * againstSky({ e: c.x, n: -c.z, h: c.y + this.waterLevel }, g, env.groundAt) : 0;
    const k = this.mode === 'chase' ? 1 - Math.exp(-4 * env.frameDt) : 1;
    GULL_LIGHT.sky.value += (want - GULL_LIGHT.sky.value) * k;
  }

  /** (nearlens) Turn the view by the least that has the gull within HELD_IN of half its height of the middle, when the lens is near her. */
  private keepInPicture(body: THREE.Vector3): void {
    const to = body.clone().sub(this.camera.position);
    const d = to.length();
    if (d > HELD_WITHIN || d < 1e-3) return;
    const dir = this.camera.getWorldDirection(new THREE.Vector3());
    const off = dir.angleTo(to);
    const most = ((this.camera.fov * Math.PI) / 360) * HELD_IN * Math.min(1, Math.max(0.05, (d - 0.5) / 0.9)); // (against her, straight at her: the view turns about her, not past her)
    if (off <= most) return;
    const at = new THREE.Object3D();
    at.position.copy(this.camera.position);
    at.up.set(0, 1, 0);
    // A camera looks down its own -z: turned as one.
    at.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(this.camera.position, body, at.up));
    this.camera.quaternion.slerp(at.quaternion, 1 - most / off);
    this.camera.updateMatrixWorld(true);
  }

  /** Gull Britannia: (leads) How far the view has to tip down for the gull's feet to stand over the plates at its foot (rad; 0 or less). */
  private tipForFeet(g: GullPose): number {
    this.camera.updateMatrixWorld(true);
    const p = this.toScene(g.e, g.n, g.h - FEET_M).project(this.camera);
    if (p.z >= 1 || p.y >= this.plateFloor) return 0;
    const t = Math.tan((this.camera.fov * Math.PI) / 360);
    return Math.atan(p.y * t) - Math.atan(this.plateFloor * t);
  }

  /** Where a game point is on screen (x, y in −1…1, y up) and whether it is behind the camera. */
  screenOf(e: number, n: number, h: number): { x: number; y: number; behind: boolean } {
    const p = this.toScene(e, n, h);
    const behind = p.clone().applyMatrix4(this.camera.matrixWorldInverse).z > -0.05;
    const v = p.project(this.camera);
    return { x: v.x, y: v.y, behind };
  }

  /** The compass heading the camera looks along (rad). */
  get viewHeading(): number {
    const d = this.camera.getWorldDirection(new THREE.Vector3());
    return Math.atan2(d.x, -d.z);
  }

  /** (loadtime) True while `place` runs a frame that is made ready and not drawn. */
  private placing = false;

  /**
   * (loadtime) Run a frame's `render` as far as the drawing: the camera and the sun where they are to be, the woods
   * planted, the boats and vessels in their places. So `warmSeen` knows what the first frame draws.
   */
  place(frame: () => void): void {
    this.placing = true;
    try {
      frame();
    } finally {
      this.placing = false;
    }
  }

  /**
   * What a frame from the camera as it stands draws of `root`: visible, at its level of detail, and its bounds in the
   * view (the renderer's own test). (loadtime)
   */
  private seen(root: THREE.Object3D): THREE.Object3D[] {
    root.updateMatrixWorld();
    this.camera.updateMatrixWorld();
    const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    const out: THREE.Object3D[] = [];
    const walk = (o: THREE.Object3D) => {
      if (!o.visible) return;
      if ((o as THREE.LOD).isLOD && (o as THREE.LOD).autoUpdate) (o as THREE.LOD).update(this.camera);
      if ((o as THREE.Mesh).material && (o as THREE.InstancedMesh).count !== 0 && (!o.frustumCulled || frustum.intersectsObject(o as THREE.Mesh))) out.push(o);
      for (const c of o.children) walk(c);
    };
    walk(root);
    return out;
  }

  /** (loadtime) What has been warmed, by what its program and pipeline depend on (warm.ts). */
  private readonly warmed = new Set<string>();
  /** Stand-ins whose programs are asked for and which are not drawn yet, and when the graphics side should be free. */
  private standing: Drawn[] = [];
  private warmFree = 0;

  /**
   * (loadtime) Have the graphics side get ready to draw what the camera sees of `root`, and do not wait for it: every
   * material there that is new is compiled at once, and drawn once on one triangle (warm.ts). The boot calls this with
   * each part of the town as it is raised (`DartSceneInput.onPart`), so that programs and pipelines are made while the
   * page raises the next. Nothing of it is seen: it is drawn in a corner of two pixels, before the first frame.
   *
   * A draw has to ask where its program keeps its numbers, and that question waits for everything asked for before
   * it. So the stand-ins are drawn in lots, each when the last lot's pipelines should be done (`WARM_EACH_MS`).
   */
  warm(root: THREE.Object3D): void {
    if (this.lost) return;
    this.ask(this.seen(root));
    if (this.standing.length && performance.now() >= this.warmFree) this.drawStanding();
  }

  /** Compile, waiting for nothing, what these objects are drawn with, where they are new. */
  private ask(objects: readonly THREE.Object3D[]): void {
    const r = this.renderer;
    const group = new THREE.Group();
    for (const o of objects) {
      const k = warmKey(o);
      if (this.warmed.has(k)) continue;
      this.warmed.add(k);
      const s = stand(o);
      if (s) group.add(s);
    }
    if (!group.children.length) return;
    this.standing.push(...(group.children as Drawn[]));
    this.sun.prepareNow(group);
    this.toEachTarget(() => r.compile(group, this.camera, this.scene));
  }

  /**
   * The screen's pass is tone mapped and a picture's is not, which is another program: the finishing effects draw the
   * scene into a picture first, and the water's mirror always. A picture made to be taken for the screen stands in for
   * it (warm.ts): to draw on the screen itself made the page wait, at its next frame, for all of it to be shown.
   */
  private screenLike: THREE.WebGLRenderTarget | undefined;
  private toEachTarget(draw: () => void): void {
    const r = this.renderer;
    const was = r.getRenderTarget();
    try {
      if (!this.graphics.ambientOcclusion) {
        this.screenLike ??= likeScreen(r);
        r.setRenderTarget(this.screenLike);
        draw();
      }
      if (this.graphics.ambientOcclusion || this.reflection.quality !== 'off') {
        r.setRenderTarget(this.reflection.target);
        draw();
      }
    } finally {
      r.setRenderTarget(was);
    }
  }

  private drawStanding(): void {
    const r = this.renderer;
    const stands = this.standing;
    this.standing = [];
    // Where the browser compiles side by side and can say when it is done, `warmSeen` waits for that; a draw would wait here.
    if (r.extensions.has('KHR_parallel_shader_compile')) return stands.forEach(dismiss);
    const group = new THREE.Group();
    group.add(...stands);
    // Alone in the scene but for its lights: a program is made for the lights, the haze and the sky it is drawn in.
    const hidden = this.scene.children.filter((c) => c.visible && !(c as THREE.Light).isLight);
    for (const c of hidden) c.visible = false;
    this.scene.add(group);
    this.sun.update(this.camera.position);
    try {
      this.toEachTarget(() => r.render(this.scene, this.camera));
      r.getContext().flush();
    } finally {
      this.scene.remove(group);
      for (const c of hidden) c.visible = true;
      stands.forEach(dismiss);
    }
    this.warmFree = performance.now() + WARM_EACH_MS * stands.length;
  }

  /**
   * (loadtime) Before the first frame is drawn: ask for whatever it draws that no part of the town had, and, where the
   * browser can say when a program is ready, wait for them all (the first draw would wait for each in turn).
   */
  async warmSeen(): Promise<void> {
    if (this.lost) return;
    this.ask(this.seen(this.scene));
    this.screenLike?.dispose();
    this.screenLike = undefined;
    // The frame itself draws them next.
    this.standing.splice(0).forEach(dismiss);
    const r = this.renderer;
    if (!r.extensions.has('KHR_parallel_shader_compile')) return;
    const ready = () => (r.info.programs ?? []).every((p) => (p as unknown as { isReady(): boolean }).isReady());
    while (!ready() && !this.lost) await new Promise((done) => setTimeout(done, 10));
  }

  /**
   * (loadtime) Things with nothing in them yet (no jet in the sky, no smoke): three.js makes a program for an instanced
   * mesh even when its count is none. They are kept out of the renderer's way by their layers until they hold
   * something, or until `warmLater` has had their programs made under the title.
   */
  private readonly empties = new Map<THREE.InstancedMesh, number>();

  private setEmptiesAside(): void {
    this.scene.traverseVisible((o) => {
      const m = o as THREE.InstancedMesh;
      if (!m.isInstancedMesh || m.count > 0 || this.empties.has(m)) return;
      this.empties.set(m, m.layers.mask);
      m.layers.mask = 0;
    });
  }

  private bringBack(m: THREE.InstancedMesh): void {
    m.layers.mask = this.empties.get(m) ?? m.layers.mask;
    this.empties.delete(m);
  }

  /**
   * (loadtime) Under the title, once a frame: one of the empty things let back in, its program made as it is; then,
   * where the browser can do it without waiting, the programs of everything the title did not show.
   */
  warmLater(): void {
    for (const m of this.empties.keys()) return this.bringBack(m);
    if (this.warmedAll) return;
    this.warmedAll = true;
    void this.warmUp().catch(() => undefined);
  }
  private warmedAll = false;

  /** Compile the scene's shaders without blocking where the browser can. */
  async warmUp(): Promise<void> {
    const r = this.renderer;
    if (!r.extensions.has('KHR_parallel_shader_compile') || typeof r.compileAsync !== 'function') return;
    // (loadtime) For where the scene is drawn: with the finishing effects on that is a picture, not the screen, which is
    // another program (this compiled the wrong ones on Ultra).
    const was = r.getRenderTarget();
    let done: Promise<unknown>;
    try {
      r.setRenderTarget(this.graphics.ambientOcclusion ? this.reflection.target : null);
      done = r.compileAsync(this.scene, this.camera);
    } finally {
      r.setRenderTarget(was);
    }
    await done;
  }

  dispose(): void {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.controls.dispose();
    this.reflection.dispose();
    this.post?.dispose();
    this.lens.remove();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
