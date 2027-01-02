/**
 * The game controller: loads the River Dart (SailSim's data and scene, taken back to 1967) and the baked solid town,
 * and runs the current mission at a fixed 60 Hz with the view interpolated between steps.
 *
 * Screens: loading → title → briefing → playing → results. While playing there is a gate:
 *
 *   READY ──click, Space or "keyboard only"──▶ FLYING ──Esc, P, lost mouse capture, hidden tab──▶ PAUSED ──Resume──▶ FLYING
 *
 * The mission's clock, guards, radio and timers run only in FLYING, so nothing happens before the player has control.
 *
 * Input goes through the input map (input.ts): keys, mouse buttons and a gamepad are bound to the player's actions
 * (game/actions.ts) and dispatched by kind, so this file names no key. The player steers with the captured mouse, the
 * arrow keys, the pointer's position (trackpad) or a stick.
 *
 * Everything the game says goes through the message bus (messages.ts), which gives each kind of message one fixed slot;
 * what to teach comes from the coach (game/coach.ts). The React UI subscribes to `state`.
 */
import * as THREE from 'three';
import { loadDartData, type DartData } from '../../app/geoLoader';
import { DartScene } from '../../render/dart';
import { flushLater, holdBack, pumpLater } from '../../render/later';
import { fetchLeaves, LEAF_UNIFORMS, layLeaves } from '../../render/green/leafCards';
import { fetchGrounds, layGrounds, wantsGrounds } from '../../render/photo/lay'; // (swatch)
import { GROUND_UNIFORMS } from '../../render/ground67/uniforms'; // (swatch)
import { missionGround } from '../../render/period/crowd'; // handoff: (townsfolk)
import { BAND } from '../../render/period/band'; // (the lead, O-43)
import { ItemState } from '../game/items'; // handoff: (canopy)
import { folkBandIn } from '../game/folkBand'; // (the lead, O-43)
import { folkMoment } from './sound/score'; // (the lead, O-82) the band is seen to play by its tune's beat
import { ACT } from '../../render/people'; // (people)
import type { PersonDrawn } from '../../render/population'; // (people)
import { DynamicResolution } from '../../render/dynamicResolution';
import { presetSettings, type GraphicsPreset } from '../../render/graphics';
import { buildConditions, DEFAULT_CONDITIONS, type BuiltConditions } from '../../sim/env/conditions';
import { presetSky } from '../../sim/env/sky';
import { sunPosition } from '../../sim/env/sun';
import { RDYC_ORIGIN } from '../../sim/geo/projection';
import { ACTIONS, actionsIn, formatActions, type ActionId, type ActionInfo } from '../game/actions';
import { FixedClock, STEP, assistControls, stickyScout, type Assists } from '../game/assists';
import { Coach, type CoachPrompt, KITE_TEACH_WIND, tokenise } from '../game/coach';
import { GuardState } from '../game/guard';
import { Mode, NO_CONTROLS, type GullControls } from '../game/gull';
import { M1_CONDITIONS } from '../game/m1';
import { itemToMark } from '../game/miss';
import type { Mission, MissionConditions, MissionEvent, ObjectiveState, Results, WatchCue } from '../game/mission';
import { Mission9, type Stage9 } from '../game/m9';
import { conditionsFor, createMission } from '../game/operations';
import type { Sitting } from '../game/story';
import { PlaceWatch } from '../game/places';
import { titleFor } from './sound/score';
import { ScoreWatch, wirelessAt } from './sound/scoreWatch';
import { AllyState } from '../game/parade';
import { KNOT } from '../game/flight/wind';
import { gustPatches, readWind, type GustPatch, type WeatherId } from '../game/weather';
import { World, insideSolid2d, type Room, type Solid, type V3 } from '../game/world';
import { PLAY_BOUNDS } from '../game/playArea';
import { tideReaches } from '../game/tideMask';
import { coverToInt16, dropToInt16, gridToInt16, loadCollision } from '../view/collisionData';
import { data1967 } from '../view/era1967';
import { GullModel } from '../view/gullModel';
import { CAMERA_LABEL, GULL_CAMERAS, GULL_FLOOR_Y, GullScene, type GullCamera, type GullPose, type GullSceneEnv, type PrintPending } from '../view/gullScene';
import { openAir, type Body } from '../view/nearLens'; // (nearlens)
import { isAlive } from '../game/movers'; // (nearlens)
import { NIGHT6_LATE_MS, nightLook, type Night6 } from '../view/night6'; // (skies, D662)
import { captureHeights, gatherPosts, gatherScenery, type CaptureArea } from '../view/heightCapture';
import { addSceneryLists, listSolids, type SceneryList } from '../game/scenery'; // handoff: (solids)
import { passageRooms } from '../game/passages'; // (passages)
import { fixedPart, MooringMovers, streamFromTide } from '../game/moorings'; // (movers)
import { RoadTraffic } from '../game/roadTraffic'; // (movers)
import { RiverMovers } from '../game/riverTraffic'; // (movers)
import { Townsfolk, meetOnTheRoad, type Folk } from '../game/townsfolk'; // (people)
import { TankPatrol } from '../game/tankPatrol'; // (garrison)
import { TANK_EARLY } from '../game/garrisonPlay'; // (U-6)
import moverShapes from '../game/moverShapes.json'; // (movers) read from the drawn models by tools/movers-shapes.ts
import { Jets } from '../game/jets'; // handoff: (jets)
import { JetsView } from '../view/jetsView'; // handoff: (jets)
import { AdditionsView } from '../view/additionsView'; // (enrich3)
import { TownAir, type Goer } from '../view/townAir'; // handoff: (trifles)
import { PATINA } from '../../render/patina'; // handoff: (trifles)
import { GunneryView } from '../view/gunneryView'; // (the lead, O-30) the tank's practice rounds
import { Helicopters } from '../game/helicopters'; // (helicopters)
import { HelicoptersView } from '../view/helicoptersView'; // (helicopters)
import { SamPractice } from '../game/samPractice'; // (the lead, O-74) the batteries' practice rounds
import { SamView } from '../view/samView'; // (the lead, O-74)
import { STEAMER_LYING, SteamerRun } from '../game/steamer'; // (the lead, O-38)
import { SteamerView } from '../view/steamerView'; // (the lead, O-38)
import { FLOAT_BUOY, Seaplanes } from '../game/seaplanes'; // handoff: (floats) the courier seaplane
import { SeaplanesView } from '../view/seaplanesView'; // handoff: (floats)
import { floatCrews, floatVesselNow } from '../game/floatCrew'; // handoff: (floats)
import { CrewView } from '../view/crewView'; // (crew)
import { EVENING_UTC_H } from '../game/crew'; // (crew)
import { Trains } from '../game/trains'; // handoff: (trains)
import { trainsInput } from '../view/trainPlan'; // handoff: (trains)
import { TrainsView } from '../view/trainsView'; // handoff: (trains)
import { GoodsYard } from '../game/goodsYard'; // handoff: (goods)
import { GoodsView } from '../view/goodsView'; // handoff: (goods)
import { semaphoreArms } from '../../render/landmarks67/kingswearYard'; // handoff: (trains)
import { MissionView } from '../view/missionView';
import { GameAudio } from './audio';
import { RECIPES } from './sound/recipes';
import { earOf } from './sound/stage/ear';
import { SoundDriver, landFromTrees } from './sound/driver'; // handoff: (sound) the soundscape's beds and cues.
import { BRIEFINGS, FREE_DATELINE, OPERATIONS, briefingFor, type Briefing } from './briefings';
import { EXERCISE_ID } from '../game/exercise';
import { EXERCISE } from '../game/story/exercise';
import { fingerOnly, mainFinger, readDevice } from './device';
import { SlowPicture } from './slowPicture';
import { GLASS, contextButton, glassButtons, glassWords, schooled, type GlassButtons } from './touch';
import { steerWords } from './steerWords';
import { InputMap, PAD_LOOK_RATE, loadBindings, padChanges, readPad, saveBindings, touchCode, trackpadSteer, type Device, type InputProfile, type PadLike } from './input';
import { intersects, placeBox, type Box } from './labels';
import { arrived, type ArrivingPlate } from './arrival';
import { MessageBus, momentIsUrgent, radioPriorityOf, type MessageView } from './messages';
import { Narrator } from '../game/narrator';
import { Photographer, type Print } from '../game/photographs';
import { develop } from './darkroom';
import { enterOnFile, fileRecord, type File7G, type FileRecord } from '../game/awards';
import { loadNarratorMemory, loadPersonnel, saveNarratorMemory, savePersonnel } from './storyStore';
import { awardNext, awardsHold, papersOffered, type Paper, sightingsPlated } from './papers';
import { loadBook, loadCove, loadMedals, loadOrders, loadProgress, loadSurvey, saveBook, saveCove, saveMedals, saveOrders, saveProgress, saveSurvey, withFound, withQualification, withRun, type Progress, type Qualification } from './progress';
import { MedalWatch, enterAwards, type Award, type MedalCase, type RunAward } from '../game/medals';
import { FieldWatch, isBadge, type FieldBook, type Found } from '../game/fieldbook';
import { drawOrders, enterCredit, enterOrder, orderOf, ordersOpen, payFor, today, weekGot, weeklyFor, weekOf, WEEK_PAY, type OrdersBook } from '../game/orders';
import { OrdersWatch, WEEK_DONE } from '../game/ordersWatch';
import { keepsakes, standing } from '../game/service';
import { keepsakesProp } from '../game/nest';
import { dayNumber, openedNow, recordsOf } from './ordersDesk';
import { FreeFlight } from '../game/free';
import { Mission7 } from '../game/m7'; // (the lead, O-40) the signal from a gull
import { Mission8 } from '../game/m8'; // (the lead, O-67) the casemate's gun, out of true
import { traverseGun } from '../../render/landmarks67/passages';
import { lightBattery } from '../view/batteryInside';
import type { DecodeView } from '../game/decode';
import type { SurveyRecord, Threshold } from '../game/survey';
import { loadSettings, saveSettings, type Settings } from './settings';

const DT = STEP;
/** (portrait) A floor for the gull's feet. */
const LEVEL = { ahead: 0, aside: 0 };
/** How far the title's view turns off the harbour, as a share of the half-width: the town stands right of the folder. */
const TITLE_SHIFT = 0.38;
/** The same on a short, wide screen, where the folder is two columns and three-fifths of the width (gull.css). */
const TITLE_SHIFT_SHORT_WIDE = 0.6;
/** (finder, Y-3) The title is two columns on a screen this wide or wider and this tall or shorter (px): gull.css says the same. */
const TITLE_TWO_COLUMNS = { maxHeight: 800, minWidth: 900 } as const;
/** How long the full bill stays up on the quiet HUD when called (s), and how long the wind mark outstays a reason. */
const BILL_S = 8;
/**
 * How long the whole bill stays up on the quiet HUD when an order is done, failed or new (s of the mission's clock).
 * Review 3, T-2: it followed the note of the change, which runs on the frame clock and queues ("Done", then "New
 * order"), so the bill stood at seven lines for most of a minute in a slow or staged run.
 */
const BILL_CHANGE_S = 4;
/** The last seconds of a file's clock: the quiet HUD keeps to the clock, the alert and Mother (review 3, T-2). */
const CLIMAX_S = 60;
/** For how long (operation seconds in the picture) the drop ring is labelled in each file. */
const DROP_HINT_S = 8;
/**
 * …and again, for a few seconds, when it comes back after this long out of the picture (operation seconds): the pale
 * ring on the pontoon or a roof below the gull, met again ten minutes in, said nothing (review 3, x08).
 */
const DROP_HINT_AGAIN_S = 90;
const DROP_HINT_AGAIN = 3;
const WIND_HOLD_S = 3;

/** The play area: Dartmouth, the harbour and Kingswear (local metres). */
// handoff: m6. To the harbour mouth: past Dartmouth Castle to the edge of the baked town (e 600) and a little beyond it
// over the water (the scene's own terrain), and down to n −820, so that File 6's boom and the castle can be flown round.
// Gull Britannia: (the owner, 14 December 2026) and out of the mouth to the cruiser in the Range: the area is two
// boxes now, in src/gull/game/playArea.ts (the tests' real town reads the same).
export { PLAY_BOUNDS };
/**
 * Collision grids: 2 m over the play area, 0.5 m over the old town and the quays. handoff: (footing) And 0.5 m over the
 * other places a player lands (the North Embankment, the Higher Ferry and Sandquay; the College's front; Kingswear's
 * front, station and wharf; Dartmouth Castle and St Petrox). Each read with 4 × 4 samples a cell, so that the grids
 * know what lies inside a cell (an eave to an eighth of a metre: Grid.cover).
 */
export const CAPTURE_AREAS: CaptureArea[] = [
  { e0: -1200, n0: -800, e1: 600, n1: 1400, cell: 2, ss: 4, name: 'harbour' },
  { e0: -640, n0: -80, e1: -200, n1: 640, cell: 0.5, ss: 4, name: 'town' },
  { e0: -360, n0: 640, e1: -200, n1: 1200, cell: 0.5, ss: 4, name: 'north' },
  { e0: -720, n0: 900, e1: -540, n1: 1080, cell: 0.5, ss: 4, name: 'college' },
  { e0: -40, n0: -60, e1: 260, n1: 300, cell: 0.5, ss: 4, name: 'kingswear' },
  { e0: 480, n0: -760, e1: 600, n1: -620, cell: 0.5, ss: 4, name: 'castle' },
  // The Range off the river's mouth, out to the cruiser and the cliffs either side (playArea.ts RANGE_BOX, 40 m wider).
  // Listed after the harbour: where the two overlap, the harbour's grid is read (World sorts by cell, and keeps order).
  { e0: 380, n0: -1540, e1: 1460, n1: -560, cell: 2, ss: 4, name: 'range' },
  // (O-21) The hill west of the town and the head of Old Mill Creek; the creek's mouth and the river up to Noss
  // (playArea.ts HILL_BOX and CREEK_BOX, 40 m wider). They meet the harbour's grid at its west and north edges.
  { e0: -2240, n0: -860, e1: -1200, n1: 2540, cell: 2, ss: 4, name: 'hill' },
  { e0: -1200, n0: 1340, e1: 680, n1: 2540, cell: 2, ss: 4, name: 'creek' },
];

export type Screen = 'loading' | 'title' | 'briefing' | 'playing' | 'results' | 'error';
/** While playing: waiting for the player to take control, in control, or in the pause menu. */
export type Gate = 'ready' | 'flying' | 'paused';
/**
 * How the player steers: the mouse (captured) with the keyboard; the keyboard alone (arrow keys look); the trackpad (no
 * capture: the pointer's place on the picture steers, a tap toggles); a gamepad's sticks; or a thumb on the glass
 * (app/touch.ts, ui/Thumbs.tsx).
 */
export type InputMode = InputProfile;
/** The pause menu's pages. */
export type PauseTab = 'orders' | 'controls' | 'log' | 'settings' | 'survey' | 'medals' | 'book';

export interface HudState {
  speedKmh: number;
  /** Height above the river (m): what the readout shows. It reads the same on a roof as passing over it. */
  height: number;
  /** Clear air underneath (m). */
  altitude: number;
  mode: string;
  payload: number;
  maxPayload: number;
  heading: number;
  drop?: { onTarget: boolean };
  beak?: string;
  /** The beak holds the operation's papers: a gull that guards look at twice. */
  beakIsMission?: boolean;
  /** How far away the current order's marker is (m), when it has one. */
  distance?: number;
  /** The marker's direction when it is off screen (rad, 0 = up, clockwise). */
  offscreen?: number;
  /**
   * File 1's flying lessons are on (Mission.inLessons): a quiet first minute, with only the prompt and Mother, and the
   * orders once the gull is up. The other plates come in when the lessons end. Undefined: the whole HUD.
   */
  lessons?: { orders: boolean };
  /**
   * (U-4) Just after the lessons end: which plates have come in yet (arrival.ts), the orders first and the courier's
   * clock last. Undefined: all of them.
   */
  arriving?: Record<ArrivingPlate, boolean>;
  /** Name the radio's own keys under the line: for its first lines once the whole HUD is up. */
  radioHelp: boolean;
  /** "Just a gull": how the gull looks to whoever thinks worst of it. The level in words, the main reason, 0 to 1. */
  conspicuous: { level: string; reason: string; value: number };
  /** The garrison's alert ladder: the rung (0 calm to 3 alarmed), its name, and how far up that rung (0 to 1). */
  alert: { level: number; name: string; progress: number; why?: string };
  /** The clock from the fiction, while it runs: "Courier back", "13.30", and the seconds left. */
  deadline?: { label: string; clock: string; left: number };
  /** handoff: (parade) The mission's live cue (Mission.cue): File 2's column at the stand, or how soon it will be. */
  /** // handoff: (firstweek) with a tone, where the moment is a danger and not good news. */
  cue?: WatchCue;
  /**
   * Who is taking an interest: where each is from the way the gull looks (rad; 0 ahead, positive to the right) and how
   * strongly (0 to 1). Strongest first; people in nearly the same direction are shown as one.
   */
  noticers: { id: string; rel: number; strength: number; sees: boolean; alert: boolean }[];
  /**
   * The wind mark, when the wind matters (above 6 knots, and always in free flight): its speed at the gull (knots), its
   * name, where it comes from relative to the view (rad; 0 ahead, positive from the right), and a gust on its way.
   */
  wind?: { kn: number; word: string; sheltered?: boolean; fromRel: number; gustIn?: number; gustKn?: number; worth: boolean };
  /**
   * The full bill of orders is called up ({orders}) or has just changed: the quiet HUD shows it all for a few seconds
   * (otherwise only the order to act on).
   */
  bill?: boolean;
  /**
   * The moment that matters: the file's clock in its last minute, the garrison alarmed (the ladder's second rung or
   * higher) or a man after the gull. The quiet HUD shows only the clock, the alert, Mother and what can be done now (an
   * action's prompt, the pin); the rest is for a screen reader and the log (review 3, T-2).
   */
  climax?: boolean;
  /**
   * (landfall, O-128 1c) The gull is in trouble (game/danger.ts): the quiet HUD puts away the height, the place and the
   * wind, unless a gust is on its way, until the danger has passed. They are still there for a screen reader.
   */
  danger?: boolean;
  /** (landfall, O-128 1b) The thing to take, marked where it lies: `reach`, a press would take it; `behind`, something hides it. */
  mark?: { name: string; reach: boolean; behind: boolean };
  /** Where the gull is, by the name the place had in 1967, and the town it is in when it is in one (places.ts). */
  place?: { id: string; name: string; town?: string };
  /**
   * Free flight's survey (game/survey.ts): how many stations are fixed of how many, and the nearest not yet fixed, by
   * name and distance (m), when the pin is on. Undefined outside free flight.
   */
  survey?: { fixed: number; total: number; next?: string; distance?: number };
  /**
   * (beats, Y-18) The file's last words are being said and nothing more is asked (Mission.standingEasy): the plate says
   * so (STAND_EASY), until the sheet comes.
   */
  debrief?: boolean;
}

/** Within this of its target (m) the objective's marker is not drawn: the prompt and the people take over. */
export const MARKER_NEAR = 6;
/** A bark's bubble is drawn only for a speaker this near the gull (m), on screen and in plain sight of the camera. */
export const BUBBLE_NEAR = 60;

/** The wind mark is shown above this (knots), and always in free flight. */
export const WIND_MARK_KN = 6;

const NO_STEALTH = { conspicuous: { level: 'just a gull', reason: 'just a gull', value: 0 }, alert: { level: 0, name: 'calm', progress: 0 }, noticers: [] } as const;

export interface GuardOverlay {
  id: string;
  name?: string;
  /** A tagged guard's routine, step by step, and which step he is on (−1 when off his routine). */
  routine?: string[];
  routineStep?: number;
  /** Seconds until he leaves that step. */
  stepLeft?: number;
  /** For a guard who minds something: whether his routine has him watching it now, and for how many seconds more. */
  watching?: boolean;
  windowLeft?: number;
  /** The tell he gives just before he turns back. */
  telling?: string;
  state: string;
  /** 0…1 */
  suspicion: number;
  icon: '' | '?' | '!' | '…';
  speech?: string;
  tag?: number;
}

/** One of the file's photographs as taken (game/photographs.ts): its caption, a line of its subject's, the picture. */
export interface TakenPrint {
  id: string;
  file: string;
  kind: Print['kind'];
  caption: string;
  line?: Print['line'];
  /** A small JPEG data URL; undefined where the page could not make one (the caption still stands). */
  url?: string;
}

/**
 * How long a print stays on screen in play (s, while flying). Gull Britannia: (look4, V-13) 4 s, not 5.5: over the
 * cove in File 1 the print and its line made seven plates at once with the sentry's routine. It stays in the file.
 */
export const PRINT_S = 4;
/** (medals, O-64) How long an award stays on screen in play (s): in free flight it is the whole ceremony. */
export const MEDAL_S = 4.5;
/**
 * (badges, O-114) How long a sighting's plate stays up (s, flying); how long after one the next common find waits, so that
 * several come up together on one plate; and how old a common find may be and still be shown (it is in the book).
 */
export const SIGHTING_S = 4;
export const SIGHTING_GAP_S = 6;
export const SIGHTING_STALE_S = 25;
/** Frames drawn at a Ready gate before its prints are taken (the first frames of a file are slow by nature). */
const GATE_FRAMES = 4;
/**
 * (the lead, O-80) A wingbeat's level (dB): the first of a run at FLAP_DB, sinking by FLAP_SINK_DB over
 * FLAP_SINK_BEATS beats kept up without a gap of FLAP_RUN_GAP_S. A take-off and a burst are heard; steady flapping is
 * a whisper under the air.
 */
const FLAP_DB = -8;
const FLAP_SINK_DB = 14;
const FLAP_SINK_BEATS = 5;
const FLAP_RUN_GAP_S = 0.7;
/**
 * Gull Britannia (the lead): the end sheets' prints are taken in the last frame of play only where a frame is cheap.
 * Below this frame rate (a software renderer, a machine without a working graphics card) a print costs tens of
 * seconds and the game stood still for one to three minutes before its end sheet: there the sheet goes up at once
 * and the prints develop under it, as they did before. The rate is the last full second's; none yet reads as slow.
 */
const END_PRINT_MIN_FPS = 15;
/** (loadtime) How long a frame under the title may spend making what was held back (ms; one thing at least). */
const BUILD_MS = 4;

/** And no more than this of the last frame goes on them (ms): what is left is taken over the next frames. */
const END_PRINT_BUDGET_MS = 150;

export interface GameState {
  screen: Screen;
  progress: string;
  /** How far through loading (0 to 1): moves at each stage, not continuously. */
  loaded: number;
  error?: string;
  issues: string[];
  gate: Gate;
  inputMode: InputMode;
  /** Mouse capture was refused this many times in a row (the Ready card explains). */
  captureRefused: number;
  locked: boolean;
  /** In the pause menu (gate === 'paused'). */
  paused: boolean;
  /** The graphics context is lost: nothing can be drawn until the browser restores it. */
  contextLost: boolean;
  /** `?debug`: show the frame rate and camera readout. */
  debug: boolean;
  camera: GullCamera;
  cameraLabel: string;
  hud: HudState;
  settings: Settings;
  fps: number;
  operation?: string;
  operationTitle?: string;
  /** (sitting, D174) Which sitting of the operation is briefed or in play (absent: the first). */
  again?: 2;
  /** Where and when the operation is set, as its dossier heads it: shown again at the Ready gate, over the town itself. */
  dateline?: string;
  briefing?: Briefing;
  /** The orders on the list; `current` marks the one to act on now (Mission.currentOrder). */
  objectives: { id: string; text: string; state: string; optional: boolean; current?: boolean }[];
  score: number;
  tension: number;
  /** What the message bus has on show: radio, prompt, change of orders, toasts, alert or banner. */
  msg: MessageView;
  /** Goes up whenever the labels of bindings change, so that they are drawn again. */
  bindingsRev: number;
  /** The device used last: the cards show the pad's prompts and focus ring when it is 'pad'. */
  device: Device;
  /** The main pointer is a finger: the Ready card offers the thumbs (device.ts mainFinger). */
  finger: boolean;
  /**
   * A finger is all there is, as far as anybody has shown (fingerOnly, and no key pressed yet): the title offers what a
   * thumb can finish and says what the rest want. A key pressed, on a keyboard case say, puts an end to it.
   */
  thumbsOnly: boolean;
  /** (glass) The buttons under the right thumb now (app/touch.ts glassButtons); read only on the glass. */
  glass: GlassButtons;
  /** The window is taller than it is wide: a thumb's game waits until it is turned. */
  upright: boolean;
  /** The plate that offers the smooth picture is up (slowPicture.ts). */
  smoothOffer: boolean;
  /** Which page the pause menu opens on. */
  pauseTab: PauseTab;
  overlays: GuardOverlay[];
  results?: Results;
  /** The story's account of the finished run: intercept, debrief, remarks, what goes on Form 7G (awards.ts). */
  record?: FileRecord;
  saved: Progress;
  /** Form 7G, the operative's personnel file, as saved. */
  personnel: File7G;
  /** SailSim's graphics preset ('custom' when changed by hand there). */
  graphics: string;
  /** Free flight's weather, as last chosen (undefined: File 1's day). */
  weather?: WeatherId;
  /** Form 27G, the survey of the occupied town, as saved. */
  survey: SurveyRecord;
  /** A memorandum from Mother on the survey, shown in the pause sheet until it is closed. */
  surveyMemo?: Threshold['id'];
  /** File 7: the signal from a gull being read, shown over the pause sheet until it is put away (decode.ts). */
  decode?: DecodeView;
  /** The file's photographs taken this visit, in the order taken (not saved: they go with the page). */
  prints: TakenPrint[];
  /** The print on show in play, if any. */
  print?: TakenPrint;
  /** (medals, O-64) The medal case, as saved (game/medals.ts). */
  medals: MedalCase;
  /** The award on show in play, if any (one at a time, MEDAL_S). */
  medal?: Award;
  /** What the run on the end sheet earned, each marked new where it was new to the case. */
  runMedals?: RunAward[];
  /** (badges, O-114) The spotter's book, as saved (game/fieldbook.ts). */
  book: FieldBook;
  /** What the sighting's plate says in play, if it is up: one badge, or the common finds since the last. */
  sighting?: Found[];
  /** (orders, O-117) The orders of the day: the player's date at the title as a day number, and the book as kept. */
  day: number;
  orders: OrdersBook;
  /** An order's stamp on show in play; and what the run on the end sheet carried out. */
  orderUp?: OrderStamp;
  runOrders?: OrderStamp[];
  /** (landfall, O-130) File 1 done for the first time: the papers the title has now and had not (app/papers.ts). */
  addedPapers?: Paper[];
  /** (qualify) On the exercise's form: the best before this one. And on File 2's results, the first time: that there is one. */
  wasQualified?: Qualification;
  addedExercise?: boolean;
  /** What the run on the end sheet entered in the book, and every species it saw. */
  runBook?: { fresh: Found[]; seen: string[] };
}

/** (orders) One order carried out, as it is stamped: what it was, what it paid, and the grade it made, if it did. */
export interface OrderStamp {
  key: string;
  title: string;
  item: string;
  pence: number;
  week?: boolean;
  grade?: string;
  /** (score67) It is the tenth, or the like, and has left something at the nest (service.ts keepsakes). */
  kept?: boolean;
  /** (firstweek) What this has left at the nest, by name. */
  nest?: string;
}
/** How long the stamp is on show (s). */
const ORDER_S = 5;

/** Let the page paint (a progress message) before a long synchronous step. */
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

const ACTION_TABLE: Record<string, ActionInfo> = ACTIONS;

/** What waits for a pad button on the remapping screen. */
export interface PadListener {
  down(code: string): void;
  up(code: string): void;
  tick(dt: number): void;
}

/** The pad on the cards (ui/padNav.ts). */
export interface PadMenuDriver {
  /** A pad button went down while the gull is not flying (and the Menu button was not taken by the gate). */
  press(code: string): void;
  /** Once a poll while not flying: the pad as it is, the buttons down, and seconds since the last poll. */
  poll(pad: PadLike, codes: readonly string[], dt: number): void;
}

/** The window is taller than it is wide. */
const isUpright = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth;

/** (review 11, C-4) The smooth picture is offered once a visit, however often the page is loaded in it. */
const OFFERED_KEY = 'gull-britannia:smooth-offered';
const NO_MOVERS: readonly Goer[] = []; // handoff: (trifles)
function smoothOffered(): boolean {
  try {
    return sessionStorage.getItem(OFFERED_KEY) === '1';
  } catch {
    return false;
  }
}
function noteSmoothOffered(): void {
  try {
    sessionStorage.setItem(OFFERED_KEY, '1');
  } catch {
    /* not kept: it may be offered once more */
  }
}

/** (nearlens) How far about the gull the lens is kept clear of things (m), and how tall a file's person stands (m). */
const LENS_REACH = 7;
const PERSON_TALL = 1.8;

export class GullGame {
  view?: GullScene;
  dart?: DartScene;
  data?: DartData;
  world?: World;
  conditions?: BuiltConditions;
  /** The operation's evening light (MissionConditions.evening), for the scene's weather. */
  private evening = 0;
  mission?: Mission;
  missionView?: MissionView;
  readonly model = new GullModel();
  readonly audio = new GameAudio();
  private readonly sound = new SoundDriver(this.audio); // handoff: (sound)
  private readonly lookDir = new THREE.Vector3();
  /** The wingbeats heard in a row, and when the last was (the mission's clock, s). */
  private flapRun = 0;
  private flapAt = -1;
  settings: Settings = loadSettings();
  /** Seconds since the current operation's clock started (or since the title scene's did). */
  time = 0;
  /** Tests and screenshots: hold the game still without the pause menu. */
  frozen = false;
  /**
   * Switches in the page's address: `?debug` shows the frame rate and camera readout; `?survey` reads the town's solid
   * shape from the picture on this machine instead of loading the baked one; `?bake` does that at full scenery detail
   * for tools/bake-collision.ts.
   */
  readonly flags = (() => {
    const q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
    return { debug: q.has('debug'), survey: q.has('survey') || q.has('bake'), bake: q.has('bake') };
  })();
  /** How the solid town was obtained this visit. */
  collisionSource: 'baked' | 'surveyed' = 'baked';
  /**
   * handoff: (solids) The scenery's solids the grids do not hold (src/gull/game/scenery.ts): parked cars, the moored
   * boats and what else lies afloat; from the bake, or gathered from the scene where the bake has none. `lie`: which way
   * the boats on swinging moorings lie in this file (the drawn boats are put where their solids are: mooredPose).
   */
  private scenery: SceneryList[] = [];
  /** (movers) How far the frame is between the last two steps (renderFrame), for drawing what moves. */
  private drawAlpha = 1;
  /** (movers) The moorings' stream for the day (set with the day's tide in layMovers). */
  private mooringStream?: ReturnType<typeof streamFromTide>;
  /** handoff: (jets) The Air Regiment's low passes, drawn where the game has them; and how many files have been laid (each its own sortie). */
  private jetsView?: JetsView;
  private gunneryView?: GunneryView;
  private townAir?: TownAir; // handoff: (trifles) chimneys' smoke, the tank's exhaust and dust, wheels on a wet road
  /** (enrich3) Smoke from the additions' fires. */
  private additionsView?: AdditionsView;
  /** (helicopters) The Air Regiment's helicopter on the river, drawn where the game has it. */
  private helisView?: HelicoptersView;
  private samView?: SamView; // (the lead, O-74)
  private steamerView?: SteamerView;
  private floatsView?: SeaplanesView; // handoff: (floats)
  private sorties = 0;
  /**
   * (seventh, X-3) This page's sitting, drawn once: the jets' passes differ from one sitting to the next. (The lead) A
   * page driven by a script (the browser suites, the picture tools) is always sitting 0, so that a suite meets the same
   * aircraft at the same second on every run.
   */
  private readonly sitting = typeof navigator !== 'undefined' && navigator.webdriver ? 0 : (Math.random() * 0x100000000) >>> 0;
  /** handoff: (trains) Kingswear's trains, gates and moving signal arms, drawn where the game has them. */
  private trainsView?: TrainsView;
  private goodsView?: GoodsView; // handoff: (goods)
  /** (movers) Half the day's tidal range (m), for the moorings' stream. */
  private halfRange = 1.5;

  /** Which input does which action, and what each is called on the device in hand. */
  readonly input = new InputMap(loadBindings());
  /** Everything the game says in play, each kind in its own slot. */
  readonly messages = new MessageBus();
  /** Decides what to teach, one verb at a time (rebuilt with each mission). */
  coach?: Coach;
  /** Names the place under the gull (game/places.ts), on the mission's clock. */
  private places = new PlaceWatch();
  /** (score67) When a turn or a place has its music, for the mission it is watching. */
  private scoreWatch?: { m: Mission; w: ScoreWatch };
  private placeT = 0;
  /** Mother notices: the reactive moments, the voices, the file's own beats (rebuilt with each mission). */
  narrator?: Narrator;
  /** The file's photographs: whose, from where, and when one is due (rebuilt with each mission). */
  photographer?: Photographer;
  /** Prints to take, one a frame at most, at a moment that costs no play (the Ready gate, the end sheets). */
  private toTake: Print[] = [];
  /** Prints due on screen in play, waiting for a quiet moment; the one on show, and for how long more (s). */
  private showQueue: Print[] = [];
  private printLeft = 0;
  /** (medals) The run's watch, the awards waiting to be shown, and how long the one on show has left (s). */
  private medalWatch?: MedalWatch;
  private medalQueue: Award[] = [];
  private medalLeft = 0;
  /** (badges) The run's spotter, what waits for a plate (and since when, s), and how long the one up has left, then the gap (s). */
  private fieldWatch?: FieldWatch;
  private sightingQueue: { f: Found; at: number }[] = [];
  private sightingLeft = 0;
  private sightingGap = 0;
  /** Not before this (ms, performance clock): the next print is taken (the gate's picture and the sheet come first). */
  private printNotBefore = 0;
  /** Tests: the print on screen stays up, whatever else comes (the layout suite stages it beside everything). */
  printHold = false;
  /** A print is due on screen and was not taken at the gate: take it now, whatever it costs. */
  private printNow = false;
  /**
   * Frames drawn at this gate. The first frames of a file upload and compile what it shows (on a software renderer the
   * first takes many seconds): a print taken among them pays for that too. The gate's prints wait for GATE_FRAMES.
   */
  private gateFrames = 0;
  /** What each print cost to take (tests and the budget note): ms on this machine, draw calls, triangles. */
  readonly printLog: { id: string; ms: number; developMs: number; waitMs: number; frames: number; calls: number; triangles: number; bytes: number; during: string }[] = [];
  /** The print on its way back from the card (one at a time): what it is, since when, and frames waited. */
  private developing?: { p: Print; pend: PrintPending; during: string; t0: number; frames: number };
  /** What the narrator remembers across operations (saved under a versioned key). */
  readonly narratorMemory = loadNarratorMemory();

  private readonly listeners = new Set<() => void>();
  private st: GameState;
  /** Arrow keys held: they turn the view, with the mouse or without it. */
  private readonly arrows = new Set<string>();
  /** The simulation's clock: fixed steps from real time, at the game speed the player set (game/assists.ts). */
  private readonly clock = new FixedClock();
  private lastFrame = 0;
  private raf = 0;
  private prev = { e: 0, n: 0, h: 0 };
  private readonly dropRing: THREE.Mesh;
  private dropOnTarget = false;
  /**
   * For how long (operation time) the plain drop ring has been in the picture with its label this operation, and when
   * it was last so: the ring says what it marks for the first few seconds it is seen.
   */
  /** (glass) What this file has named to a thumb so far, and when its prompt last lit the context button (mission s). */
  private readonly glassNamed = new Set<ActionId>();
  private glassActAt = -Infinity;
  private dropHintShown = 0;
  private dropHintLast = -1;
  /** When the drop ring was last in the picture (operation seconds). */
  private dropRingSeen = -1e9;
  private dropHint = false;
  private readonly dynRes = new DynamicResolution();
  /**
   * A step of the dynamic resolution, waiting for the next frame's draw. Resizing the canvas clears it: taken after the
   * draw, each step showed one frame of nothing (a second of it on a slow machine, which is where steps are taken).
   */
  private scaleDue: number | undefined;
  private scaleTaken = false;
  private fpsAcc = { n: 0, t: 0, fps: 0 };
  private publishT = 0;
  private weatherT = 0;
  /**
   * (the lead, D662) Frames still to be drawn under a file's sheet before the file's sky is given to the scene. A new light
   * can want every lit program made again (File 6's dusk casts no shadow: 33 programs, nine seconds on a software
   * renderer), and the sheet is not on the screen until the frame after the click is drawn: so the sheet goes up under
   * the sky that was there, and the programs are made while it is read.
   */
  private skyDue = 0;
  private skyLater = false;
  private resizeObs?: ResizeObserver;
  /** Objective states as last seen, and the id of the current order, to announce changes. */
  private readonly objSeen = new Map<string, ObjectiveState>();
  private orderId = '';
  /** The fixed HUD boxes on screen (CSS pixels), which pinned labels keep clear of; measured a few times a second. */
  private hudBoxes: Box[] = [];
  private hudBoxesAt = -1e9;
  private root?: HTMLElement;
  /** Pinned labels, most important first (the order they are placed in). */
  private anchorOrder: string[] = [];
  private titleT = 0;
  /** Until when (the mission's clock) the quiet HUD shows the whole bill of orders; and when the wind last mattered. */
  private billUntil = -1;
  /** (look4, V-13) The bill is up because the player asked for it ({orders}), not for a change of orders. */
  private billAsked = false;
  /** The Ready gate's view is kept into the first second (GateView.hold): from where the look was when it began. */
  private gateHeld: { yaw: number; pitch: number; e: number; n: number } | undefined;
  private windWorthAt = -1e9;
  /** How far the title's view is turned off the harbour (0 … 1 of TITLE_SHIFT), so the town stands clear of the card. */
  private titleShift = 0;
  /** The gull flying beside the title's camera: where it is (game frame) and its heading. */
  private titleGull: { e: number; n: number; h: number; yaw: number } | undefined;
  /** The current operation's clock zero (ms since 1970). */
  private startEpoch = Date.parse(M1_CONDITIONS.startTime);
  /** The mission has been started (Mother has spoken, the clock runs when flying). */
  private started = false;
  /** Which operation `mission` was built for, and in what weather. */
  private builtFor?: string;
  private builtWeather?: WeatherId;
  /** Gusts on the water, as last worked out (a few times a second). */
  private puffs: GustPatch[] = [];
  private puffsAt = -1e9;
  /** A gust cue is up (its sound plays once, as it appears). */
  private gustCued = false;
  /** The player asked for the mouse and the browser has not answered yet. */
  private wantCapture = false;
  /** When mouse capture last ended (ms), to ignore the Escape that some browsers deliver with it. */
  private captureEndedAt = -1e9;
  /** Gamepad buttons down at the last poll, and the sticks. */
  private readonly padDown = new Set<string>();
  private padLook = { x: 0, y: 0 };
  /** The stick under the left thumb (app/touch.ts), −1 to 1 each way: nothing when no thumb is down. */
  private touchLook = { x: 0, y: 0 };
  /** What the browser says of the pointers: a finger only, or a finger before anything else. */
  private readonly hands = (() => {
    if (typeof window === 'undefined') return { only: false, main: false };
    const d = readDevice();
    return { only: fingerOnly(d), main: mainFinger(d) };
  })();
  /** (review 11, C-4) When the picture has been slow for long enough to say something about it. */
  readonly slowPicture = new SlowPicture(smoothOffered());
  /**
   * A gamepad has been connected this visit (the gamepadconnected event). Until then nothing polls for one: no cost
   * without a pad. When the poll last ran (ms), for its `dt`.
   */
  private padSeen = false;
  private padPolledAt = 0;
  /**
   * The remapping screen is waiting for a pad button: buttons that go down (and up) from the next poll on go here, not
   * to the game or the cards, with the time between polls (ui/Remap.tsx decides with padMenu.ts's ListenGuard).
   */
  padListen?: PadListener;
  /** The cards and menus driven by the pad (ui/padNav.ts): handed the pad on every poll while the gull is not flying. */
  padMenu?: PadMenuDriver;
  /** Trackpad profile: where the pointer is on the picture (fractions of the half-size from the middle; up positive). */
  private pointer?: { x: number; y: number };
  /** HUD elements pinned to things in the world (guards' labels, speech, ON TARGET): the UI registers them here. */
  private readonly anchors = new Map<string, HTMLElement>();
  /**
   * How many radio lines had been said when the whole HUD came up in this operation (at once, or at the end of File 1's
   * lessons): the radio's own keys are named for the line then on show and the one after it.
   */
  private radioFrom: number | undefined;
  /** (U-4) Whether this operation had lessons, and when they ended (the mission's time): the plates come in after. */
  private hadLessons = false;
  private lessonsEndedAt: number | undefined;

  constructor() {
    this.st = {
      screen: 'loading',
      progress: 'Loading the River Dart…',
      loaded: 0.05,
      issues: [],
      gate: 'ready',
      inputMode: this.hands.only ? 'touch' : 'mouse',
      captureRefused: 0,
      locked: false,
      paused: false,
      contextLost: false,
      debug: this.flags.debug,
      camera: 'chase',
      cameraLabel: CAMERA_LABEL.chase,
      hud: { speedKmh: 0, height: 0, altitude: 0, mode: '', payload: 3, maxPayload: 3, heading: 0, ...NO_STEALTH, noticers: [], radioHelp: false },
      settings: this.settings,
      fps: 0,
      objectives: [],
      score: 0,
      tension: 0,
      msg: this.messages.view,
      bindingsRev: 0,
      device: this.hands.only ? 'touch' : 'keys',
      finger: this.hands.main,
      thumbsOnly: this.hands.only,
      glass: glassButtons({ stance: 'feet', prompt: undefined, named: new Set(), schooled: false, since: Infinity }),
      upright: isUpright(),
      smoothOffer: false,
      pauseTab: 'orders',
      overlays: [],
      saved: loadProgress(),
      survey: loadSurvey(),
      personnel: loadPersonnel(),
      graphics: 'balanced',
      prints: [],
      medals: { version: 1, held: {} },
      book: loadBook(),
      day: dayNumber(new Date()),
      orders: loadOrders(),
    };
    // A finger is the only pointer: the thumbs are the way to fly until the player says otherwise.
    if (this.hands.only) {
      this.input.profile = 'touch';
      this.input.device = 'touch';
    }
    // (medals) The case, with what an older save's progress already proves (progress.ts loadMedals).
    this.st.medals = loadMedals(this.st.saved, this.st.survey);
    saveMedals(this.st.medals);
    this.openOrders();
    this.titleHad = this.papers();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 5;
    ring.visible = false;
    this.dropRing = ring;
    // Lines are timed by what the player reads: the binding's label, not the {token}.
    this.messages.measure = (text) => formatActions(text, this.label).length;
    void this.readKeyboardLayout();
  }

  /** The label of an action's current binding ("Space", "Right mouse"). */
  readonly label = (id: ActionId): string => this.input.label(id);

  /** The buttons on the glass are in hand: what is said names only what they can do (app/touch.ts). */
  private get onGlass(): boolean {
    return this.input.profile === 'touch' && this.input.device === 'touch';
  }

  /** Where the browser can say what each key prints on this keyboard (AZERTY: the W key is Z), label by that. */
  private async readKeyboardLayout(): Promise<void> {
    try {
      const kb = (navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<{ get(code: string): string | undefined }> } }).keyboard;
      const map = await kb?.getLayoutMap?.();
      if (!map) return;
      this.input.layout = map;
      this.publish({ bindingsRev: this.st.bindingsRev + 1 });
    } catch {
      /* not offered here: US labels */
    }
  }

  // ------------------------------------------------------------------ state for the UI

  get state(): GameState {
    return this.st;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private publish(patch: Partial<GameState> = {}): void {
    this.st = { ...this.st, ...patch };
    for (const l of this.listeners) l();
  }

  // ------------------------------------------------------------------ start-up

  async attach(container: HTMLElement): Promise<void> {
    try {
      await this.boot(container);
    } catch (e) {
      console.error(e);
      this.fail(`Something went wrong while loading: ${(e as Error).message ?? e}`);
    }
  }

  private fail(error: string, issues: string[] = this.st.issues): void {
    cancelAnimationFrame(this.raf);
    this.publish({ screen: 'error', error, issues });
  }

  /**
   * The grids as the bake stores them (Int16 centimetres), base64 (tools/bake-collision.ts). handoff: (footing) With
   * each grid's name (CAPTURE_AREAS), its cover and drop planes, and the posts.
   */
  exportCollision(): { grids: { name?: string; e0: number; n0: number; cell: number; nx: number; ny: number; ss?: number; b64: string; cover?: string; drop?: string }[]; posts: [number, number, number, number, number][]; scenery: SceneryList[] } {
    const b64 = (v: Int16Array | undefined) => {
      if (!v) return undefined;
      const bytes = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    };
    const grids = (this.world?.grids ?? []).map((g) => {
      const name = CAPTURE_AREAS.find((a) => a.cell === g.cell && a.e0 === g.e0 && a.n0 === g.n0)?.name;
      return { name, e0: g.e0, n0: g.n0, cell: g.cell, nx: g.nx, ny: g.ny, ss: g.ss, b64: b64(gridToInt16(g))!, cover: b64(coverToInt16(g)), drop: b64(dropToInt16(g)) };
    });
    const posts = (this.world?.posts ?? []).map((p) => [p.e, p.n, p.h0, p.h1, p.r] as [number, number, number, number, number]);
    return { grids, posts, scenery: this.scenery };
  }

  private async boot(container: HTMLElement): Promise<void> {
    const base = `${import.meta.env.BASE_URL}geo/`;
    const dataP = loadDartData(base);
    const bakedP = this.flags.survey
      ? Promise.resolve(undefined)
      : loadCollision(base).catch((e: unknown) => {
          console.warn('Baked collision not used, surveying instead:', e);
          return undefined;
        });
    let view: GullScene;
    try {
      view = new GullScene(container, this.hands.main);
    } catch (e) {
      this.fail(`This browser could not start WebGL, which the game needs to draw (${(e as Error).message}). Try another browser, or turn on hardware acceleration.`);
      return;
    }
    this.view = view;
    this.root = container.parentElement ?? container;
    view.onContextChange = (lost) => this.onContext(lost);
    this.publish({ graphics: view.graphics.preset });
    view.game.add(this.model.root, this.dropRing);
    view.viewModel.add(this.model.viewBeak());
    view.viewModel.visible = false;
    this.applySettings(this.settings);
    this.resizeObs = new ResizeObserver(() => view.resize(container.clientWidth, container.clientHeight));
    this.resizeObs.observe(container);
    this.bindInput(container);
    const data = data1967(await dataP);
    this.data = data;
    const issues = data.issues.map((i) => `${i.asset}: ${i.message} (${i.effect})`);
    if (!data.geo || !data.manifest) {
      this.fail('The River Dart’s map data could not be loaded. Check the connection and try again.', issues);
      return;
    }
    performance.mark('gb:data');
    this.applyConditions(M1_CONDITIONS);
    this.publish({ progress: 'Raising the town…', loaded: 0.2, issues });
    await nextFrame();
    // (loadtime) The camera where the first picture is taken from, so that the graphics side gets ready for that picture
    // while the town is raised: first the sky, the river and the gull, then each part of the town as it is made.
    this.titleCamera(0);
    view.warm(view.scene);
    // (loadtime) What the title does not show is made once it is up (src/render/later.ts); a bake wants all of it.
    holdBack(!this.flags.bake && !this.flags.survey);
    performance.mark('gb:sky');
    const dart = new DartScene({ manifest: data.manifest, geo: data.geo, features: data.features, drape: data.drape, drapeDrawn: data.drapeDrawn, town: data.town, waterMask: data.waterMask, roads: data.roads, quays: data.quays, detail: this.flags.bake ? 'high' : view.quality, era: '1967', onPart: (part) => view.warm(part) });
    this.dart = dart;
    // (the lead, O-80) What the ground is, for the soundscape: a wood sounds of leaves.
    const woods = dart.woodland;
    // handoff: (canopy) no grass stands about a thing that can be picked up (O-105: food on the ground must be seen).
    if (woods) woods.clear = () => (this.mission?.items ?? []).filter((it) => it.state === ItemState.Placed || it.state === ItemState.Loose).map((it) => [it.pos.e, it.pos.n] as const);
    if (woods) this.sound.land = landFromTrees((e0, n0, e1, n1) => woods.treesIn(e0, n0, e1, n1));
    performance.mark('gb:scene');
    const baked = await bakedP;
    let grids = baked?.grids;
    // handoff: (footing) The posts come with the grids; a survey gathers them from the scenery's plans.
    let posts = baked?.posts ?? [];
    this.collisionSource = grids ? 'baked' : 'surveyed';
    if (!grids) {
      this.publish({ progress: 'Surveying the rooftops…', loaded: 0.6 });
      await nextFrame();
      this.flushBuilds();
      grids = await captureHeights(view.renderer, dart, CAPTURE_AREAS, (d, n) => this.publish({ progress: `Surveying the rooftops… ${Math.round((100 * d) / n)}%` }));
      posts = gatherPosts(dart);
    }
    performance.mark('gb:collision');
    view.setDart(dart);
    // People and props stand on what is drawn (quay tops and pavements sit up to a metre above SailSim's terrain),
    // but not on roofs or treetops overhead: World.groundAt reads what is drawn against this bare ground.
    // handoff: (garrison) World.groundAt now takes footAt, not the cell's top, and does the comparing itself.
    const ground = (e: number, n: number) => dart.groundAt(e, n);
    // The game's water is the picture's: low ground inland that the water's mask keeps dry (Victoria Road, the Pannier
    // Market's yard) is ground to a gull at every tide (src/gull/game/tideMask.ts).
    const tidal = dart.maskDistance ? tideReaches(dart.maskDistance) : undefined;
    this.world = new World({ grids, waterLevel: this.waterLevel(), beyond: (e, n) => dart.groundAt(e, n), ground, bounds: PLAY_BOUNDS, posts, tidal });
    // The townspeople keep their feet on what is drawn under them (owner, 10 Dec 2026: "People are walking in mid-air
    // at times"): the baked town says what that is, where its grids are fine enough to say (half a metre).
    const world = this.world;
    // handoff: (look3, review 4 U-14) beyond the fine grids, the drawn ground and drawn roads (DartScene.drawnFootAt).
    dart.streetLife?.setDrawnFoot((e, n) => (world.cellSizeAt(e, n) <= 0.5 ? world.footAt(e, n) : dart.drawnFootAt(e, n)));
    // handoff: (solids) The parked cars and what lies afloat: from the bake, or read from the scene as drawn.
    const geo = data.geo;
    this.scenery = baked?.scenery ?? gatherScenery(dart, (n, e) => geo.streamPattern(n, e).tidal);
    addSceneryLists(this.world, this.scenery);
    // (passages) the Old Battery's rooms: still air, a hop, the camera kept inside (src/gull/game/passages.ts), once the
    // bake has hollowed it (its over-air parts are the list `passages`).
    if (this.scenery.some((l) => l.kind === 'passages')) for (const r of passageRooms()) this.sceneryRooms.push(this.world.addRoom(r));
    this.addMovers(dart);
    view.setWeather(this.sceneWeather());
    this.publish({ progress: 'Painting the town…', loaded: 0.7 });
    await nextFrame();
    this.titleCamera(0);
    // (loadtime) The first frame made ready, whatever it draws that is new to the graphics side warmed, and then drawn.
    view.place(() => this.renderFrame(0));
    performance.mark('gb:placed');
    await view.warmSeen().catch(() => undefined);
    performance.mark('gb:shaders');
    this.renderFrame(0);
    // (how many programs the first picture took: the gate suite holds it, tests/e2e/gate.e2e.cjs)
    performance.mark('gb:drawn', { detail: view.renderer.info.programs?.length });
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.audio.music(titleFor(this.st.saved.done)); // handoff: (score67) the theme, or its other dress from File 4 on
    this.publish({ screen: 'title', progress: '', loaded: 1 });
    performance.mark('gb:title');
    this.bringGrounds();
  }

  /**
   * (swatch, D512, D513) The photographed grounds, brought once the title is up and never before it: not to a telephone, nor on
   * Smooth, nor to whoever spares their data. Choosing a richer picture later brings them then.
   */
  private bringGrounds(): void {
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData ?? false;
    if (this.st.screen === 'loading' || !this.view || !wantsGrounds({ finger: this.hands.main, scenery: this.view.graphics.scenery, saveData })) return;
    // handoff: (canopy) and the sprigs, by the same rule, after them; not where the town was raised plain (its shaders have none).
    this.groundsCame = this.view.quality === 'low' ? fetchGrounds() : fetchGrounds().then(fetchLeaves);
  }

  /** When every photographed ground asked for has come or has failed to: for scripts that take pictures. */
  groundsCame: Promise<void> = Promise.resolve();

  /** The metres each ground's tile covers as it lies now (for the tests: a photograph's is its own). */
  groundTiles(): number[] {
    return Array.from(GROUND_UNIFORMS.uDetailTile.value);
  }

  /** Lay those that have come, as a file is opened: sent to the card here, where a player is reading, and not at a first step. */
  private layGrounds(): void {
    if (this.view && layGrounds()) this.view.renderer.initTexture(GROUND_UNIFORMS.uDetail.value);
    if (this.view && layLeaves()) this.view.renderer.initTexture(LEAF_UNIFORMS.uLeaves.value); // handoff: (canopy)
  }

  // ------------------------------------------------------------------ the day: clock, tide, sky

  /** Start the clock of an operation's day and build its wind, tide and sky. */
  private applyConditions(c: MissionConditions, sky = true): void {
    this.startEpoch = Date.parse(c.startTime);
    this.halfRange = (c.hwHeightM - c.lwHeightM) / 2; // (movers)
    this.evening = c.evening ?? 0; // handoff: (camera) File 4's evening light (gullScene.ts GullWeather).
    this.time = 0;
    this.conditions = buildConditions(
      {
        ...DEFAULT_CONDITIONS,
        startTime: c.startTime,
        weather: { source: 'manual', twsKn: c.windKn, twdDeg: c.windFromDeg },
        gusts: { preset: 'steady', seed: 1967 },
        tide: { mode: 'manual', hwTime: c.hwTime, hwHeightM: c.hwHeightM, lwHeightM: c.lwHeightM },
        sky: { source: 'preset', preset: c.sky },
      },
      this.data?.geo,
    );
    // While loading there is no town yet: boot() gives the view its weather once, after the scene is in place.
    // (Doing it here as well made the sky's environment map twice, about a second on a software renderer.)
    if (!this.world) return;
    this.world.waterLevel = this.waterLevel();
    // The scene measures from the new day's water at once, not from the next frame drawn (F-9, F-10).
    this.view?.setWaterLevel(this.world.waterLevel);
    // A file being built gives the view its sky itself, once its mission is there to ask (buildMission).
    if (sky) this.view?.setWeather(this.sceneWeather());
  }

  waterLevel(): number {
    return this.conditions?.env.waterLevel?.(this.time) ?? 1.3;
  }

  epochMs(): number {
    // handoff: m6. A file at dusk may let its sky run faster than the operation's clock (Mission.skyRate).
    return this.startEpoch + this.time * 1000 * (this.mission?.skyRate ?? 1);
  }

  /**
   * (skies, D662) Which of File 6's nights is drawn (view/night6.ts): late dusk, the owner's choice of 30 December
   * ('today' is the sky as it was until then). A script's to turn, never a player's.
   */
  night6: Night6 = 'dusk';

  /** The sun's clock (ms): a file may run its sun faster than the rest of its sky (Mission.sunRate; File 6's sets as it plays). */
  private sunEpochMs(): number {
    const m = this.mission;
    // (D662) Under one of File 6's nights the sun is down at the gate, so the scenery's clock (the colours, struck at
    // sunset) starts at the true hour: the drawn sun itself is the night's own (sceneWeather).
    const late = m?.id === 'm6' && this.night6 !== 'today' ? NIGHT6_LATE_MS : 0;
    return this.startEpoch + late - (m?.sunLag ?? 0) * 1000 + this.time * 1000 * (m?.sunRate ?? m?.skyRate ?? 1);
  }

  private sceneWeather() {
    const sun = sunPosition(this.sunEpochMs(), RDYC_ORIGIN.lat, RDYC_ORIGIN.lon);
    const sky = (this.conditions?.env.sky ?? presetSky('fair')).at(this.time);
    // handoff: m5. A mission with weather of its own (File 5's mist) sets how far the scene sees.
    const vis = this.mission?.visibility();
    const w = { sky: vis !== undefined ? { ...sky, visibilityM: vis } : sky, sunElevationDeg: sun.elevationDeg, sunAzimuthDeg: sun.azimuthDeg, evening: this.evening };
    // (skies, D662) File 6's night: late dusk in play (the owner's choice); a script may show another.
    const night = this.mission?.id === 'm6' ? nightLook(this.night6, this.mission.elapsed) : undefined;
    if (!night) return w;
    return { ...w, sunElevationDeg: night.sunElevationDeg, sunAzimuthDeg: night.sunAzimuthDeg, sky: { ...w.sky, cloud: night.cloud ?? w.sky.cloud, lowCloud: night.lowCloud ?? w.sky.lowCloud }, night };
  }

  // ------------------------------------------------------------------ screens

  /**
   * The title, briefing and review screens: a slow flight round the harbour. On the title the folder stands on the left
   * of the screen, so the view is turned that way, off the harbour, by a share of its half-width: the town is on the
   * right, and a gull flies beside the camera there, in the foreground (review 1210, S-1).
   */
  private titleCamera(dt: number): void {
    const reduced = this.settings.reducedMotion;
    this.titleT += dt * (reduced ? 0.3 : 1);
    const a = this.titleT * 0.025 + 2.2;
    const c = { e: -300, n: 260 };
    const eye: [number, number, number] = [c.e + Math.sin(a) * 230, c.n + Math.cos(a) * 230, 75];
    const want = this.st.screen === 'title' ? 1 : 0;
    this.titleShift = reduced || dt <= 0 ? want : this.titleShift + (want - this.titleShift) * (1 - Math.exp(-2.5 * dt));
    const v = this.view;
    if (!v) return;
    const cam = v.camera;
    const halfW = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
    // Compass: the view's heading (fe, fn); its left is (−fn, fe).
    const aim = { e: c.e, n: c.n - 40, h: 10 };
    let fe = aim.e - eye[0];
    let fn = aim.n - eye[1];
    const flat = Math.hypot(fe, fn) || 1;
    fe /= flat;
    fn /= flat;
    // On a short, wide screen the folder is wider (two columns, gull.css): the view turns further, the gull with it.
    // handoff: (finder, Y-3) The same test as the CSS's two-column title (gull.css): up to 800 lines, not 600.
    const shortWide = typeof window !== 'undefined' && window.innerHeight <= TITLE_TWO_COLUMNS.maxHeight && window.innerWidth >= TITLE_TWO_COLUMNS.minWidth;
    const shift = (shortWide ? TITLE_SHIFT_SHORT_WIDE : TITLE_SHIFT) * this.titleShift * flat * halfW;
    v.freeCamera(eye, [aim.e - fn * shift, aim.n + fe * shift, aim.h]);
    // The gull: 4.5 m out along the view, to the right of the middle and a little below it, flying as the camera moves
    // (its heading is the orbit's), so that it holds its place in the picture. Only on the title itself.
    if (this.st.screen !== 'title' || cam.aspect < 1.2) {
      this.titleGull = undefined;
      return;
    }
    const f = new THREE.Vector3();
    cam.getWorldDirection(f);
    const right = new THREE.Vector3().crossVectors(f, cam.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, f).normalize();
    const d = 4.5;
    const halfH = Math.tan((cam.fov * Math.PI) / 360);
    const p = cam.position.clone().addScaledVector(f, d).addScaledVector(right, (shortWide ? 0.6 : 0.4) * d * halfW).addScaledVector(up, -0.1 * d * halfH);
    this.titleGull = { e: p.x, n: -p.z, h: p.y + this.waterLevel(), yaw: Math.atan2(Math.cos(a), -Math.sin(a)) };
  }

  showBriefing(id: string, sitting: Sitting = 1): void {
    // handoff: (qualify) The exercise after File 2 is briefed as a file is, and is not in the list of files.
    const op = id === EXERCISE_ID ? { title: EXERCISE.title, playable: true } : OPERATIONS.find((o) => o.id === id);
    if (!op?.playable) return;
    this.audio.unlock();
    this.audio.briefing(id); // handoff: (overture) the sheet's own music
    this.publish({ screen: 'briefing', operation: id, operationTitle: op.title, briefing: briefingFor(id, sitting, !!this.st.saved.qualified), again: sitting === 2 ? 2 : undefined, results: undefined, record: undefined });
    this.layGrounds();
    // Build the operation and compile what it draws while the dossier is being read, so it starts without a stall.
    this.skyLater = true;
    this.buildMission(id, undefined, sitting);
    this.skyLater = false;
    if (!this.skyDue) void this.warmMission();
  }

  /** (the lead, D662) The file's sky, if it was being kept for the sheet's third frame, now. */
  private giveSky(): void {
    if (!this.skyDue) return;
    this.skyDue = 0;
    this.view?.setWeather(this.sceneWeather());
    void this.warmMission();
  }

  /** (B-44) The rooms that are the scenery's own (the Old Battery's), kept when a file's rooms are taken away. */
  private readonly sceneryRooms: Room[] = [];

  /** Build an operation's world: its day, its mission and what the mission draws. It is not started. */
  private buildMission(id: string, weather?: WeatherId, sitting: Sitting = 1, from?: Stage9): void {
    const world = this.world;
    const view = this.view;
    if (!world || !view) return;
    this.endMission();
    world.solids.splice(0, world.solids.length);
    world.keepRooms(this.sceneryRooms); // (B-44) the last file's rooms go with it
    world.dropBox(); // handoff: (File 9) its own water off the Range goes with it
    const w = id === 'free' ? weather : undefined;
    this.applyConditions(conditionsFor(id, w), false);
    // (movers) The moored boats lie to the stream as it runs (src/gull/game/moorings.ts): layMovers settles them.
    const m = createMission(id, world, undefined, w, sitting, from);
    this.layMovers(id, m); // (movers)
    m.wildlife.turnOut(Jets.seedFor(id, this.sorties, m.missionSeed, this.sitting)); // handoff: (fauna) the rare finds of this sitting
    // The flight style is part of the gull's state from the start, as the profile is: the same inputs, the same flight.
    m.gull.flight = this.settings.flight;
    // Free flight carries the survey on from where it was left (game/survey.ts).
    if (m instanceof FreeFlight) {
      m.loadSurvey(this.st.survey);
      m.cove?.load(loadCove()); // handoff: (cove) as it was left
      m.pin = this.settings.surveyPin;
      m.ordersPin = this.settings.ordersPin;
      // (orders, O-117) and the day's orders, once File 1 is closed.
      this.openOrders();
      this.ordersWatch = this.newOrdersWatch(m);
      if (this.ordersWatch) m.takeOrders(this.ordersWatch);
    }
    // What the service has left at the nest is there in free flight, and in File 1, which begins on it.
    if (ordersOpen(this.st.saved)) {
      const kept = keepsakes(standing(recordsOf(this.st)), this.st.orders.total).map((k) => k.id);
      if (m instanceof FreeFlight) m.layNest(kept);
      else if (id === 'm1' && kept.length) m.addProp(keepsakesProp(world, kept));
    }
    this.mission = m;
    // (the lead, D662) The file's sky, now that its mission is there to ask: File 6's night, File 5's mist and File 9's
    // late sun are the mission's own. Given before the mission, the sheet and the Ready card stood under File 6's old
    // evening, the night came in at the click, and the first frames stalled making every program again for a light that
    // casts no shadow; now those are made while the dossier is read (warmMission), from the sheet's third frame (skyDue).
    if (this.skyLater && !this.frozen) this.skyDue = 3;
    else view.setWeather(this.sceneWeather());
    this.builtFor = id;
    this.builtWeather = w;
    this.puffsAt = -1e9;
    this.started = false;
    this.missionView = new MissionView(m, (e, n, h, out) => view.toScene(e, n, h, out));
    view.game.add(this.missionView.group);
    // handoff: (fauna) the wildlife's feet, as the street's people's: on the drawn ground beyond the fine grids.
    const dart = this.dart;
    if (dart) this.missionView.drawnFoot = (e, n) => (m.world.cellSizeAt(e, n) <= 0.5 ? m.world.footAt(e, n) : dart.drawnFootAt(e, n));
    this.audio.callers.onCall = (id, secs) => this.missionView?.say(id, secs); // (fauna2)
    this.missionView.reducedMotion = this.settings.reducedMotion; // handoff: art. The effects go quiet under reduced motion.
    this.snapPrev();
  }

  /**
   * (movers) Everything that moves and is solid, driven by the game (World.movers) and drawn from it: the street's
   * moving traffic (src/gull/game/roadTraffic.ts) and the river's timetabled boats (src/gull/game/riverTraffic.ts),
   * the same on both presets.
   */
  private addMovers(dart: DartScene): void {
    const world = this.world;
    // The moored boats: on moorings (swinging, or on trots) they are movers and lie to the stream as it runs, from the
    // tide (streamFromTide); in berths they stay fixed scenery. The scene draws each where the game has her.
    const list = this.scenery.find((l) => l.kind === 'moorings');
    const geo = this.data?.geo;
    if (world && list && geo) {
      world.setScenery('moorings', listSolids(fixedPart(list)));
      this.mooringStream = streamFromTide((t) => this.conditions?.env.waterLevel?.(t) ?? world.waterLevel, this.halfRange, (e, n) => geo.streamPattern(n, e).tidal);
      const moorings = new MooringMovers(list, (t, e, n) => this.mooringStream?.(t, e, n) ?? { e: 0, n: 0 });
      moorings.reset(world.movers.t, world.waterLevel);
      world.movers.add(moorings);
    }
    const features = this.data?.features;
    if (world && features) {
      const river = new RiverMovers({ routes: features.ferries, piers: features.piers, shapes: moverShapes });
      river.reset(this.startEpoch, this.mission?.skyRate ?? 1, world.waterLevel, world.movers.t);
      world.movers.add(river);
      // (the lead, O-38) PS Duke of Devonshire on her round of the harbour (src/gull/game/steamer.ts): she gives way to
      // the river's timetabled boats.
      const steamer = new SteamerRun();
      steamer.others = () => river.movers;
      world.movers.add(steamer);
      if (this.view) {
        this.steamerView = new SteamerView(steamer);
        this.view.game.add(this.steamerView.group);
        const duke = this.steamerView;
        this.view.alsoUnderWay = () => [this.missionView?.underWay() ?? duke.underWay() ?? [], this.floatsView?.underWay() ?? []].flat(); // handoff: (floats) the seaplane's and her launch's; handoff: (File 9) her periscope's too
        // // (ships2) her wake, in the water's shader
      }
    }
    // handoff: (jets) The Air Regiment's low passes down the river (src/gull/game/jets.ts): a mover with no deck.
    if (world && this.view) {
      const jets = new Jets();
      world.movers.add(jets);
      this.jetsView = new JetsView(jets);
      this.view.game.add(this.jetsView.group);
      // (the lead, O-30) The tank's practice rounds in the air: the flash, the smoke, the chalk.
      this.gunneryView = new GunneryView();
      this.view.game.add(this.gunneryView.group);
      this.townAir = new TownAir(dart.stackTops);
      this.view.game.add(this.townAir.puffs.mesh);
      // (enrich3) What goes up from the field kitchen, the tar boiler, the roller and the watchman's fire.
      const more = dart.additions;
      if (more) {
        this.additionsView = new AdditionsView((id, x, y, z, out) => more.point(id, x, y, z, out));
        this.view.game.add(this.additionsView.mesh);
      }
      // (helicopters) And its helicopters (src/gull/game/helicopters.ts): one at a time, standing over the river.
      const helis = new Helicopters();
      world.movers.add(helis);
      this.helisView = new HelicoptersView(helis);
      this.view.game.add(this.helisView.group);
      // (the lead, O-74) The missile batteries' practice rounds (src/gull/game/samPractice.ts): each site's practice
      // launcher is laid by the game, on the ground the batteries are drawn and baked on.
      const sam = new SamPractice((e, n) => dart.groundAt(e, n));
      world.movers.add(sam);
      this.samView = new SamView(sam, dart.practiceLaunchers);
      this.view.game.add(this.samView.group);
    }
    // handoff: (floats) The garrison's courier seaplane (src/gull/game/seaplanes.ts), her launch and their buoys. She waits
    // for the river's boats and the paddle steamer, and lies to the stream at her buoy as the moored boats do.
    if (world && this.view) {
      const floats = new Seaplanes();
      const [boats, duke] = [world.movers.driver<RiverMovers>('river'), world.movers.driver<SteamerRun>('steamer')];
      floats.others = () => [...(boats?.movers ?? []), ...(duke?.movers ?? [])];
      floats.stream = (t) => this.mooringStream?.(t, FLOAT_BUOY.e, FLOAT_BUOY.n) ?? { e: 0, n: 0 };
      world.movers.add(floats);
      this.floatsView = new SeaplanesView(floats);
      this.view.game.add(this.floatsView.group);
    }
    const street = dart.streetLife;
    // (crew) Those who work the river's vessels and those carried in them (src/gull/game/crew.ts), drawn with the street's
    // own people wherever each vessel is drawn, by the mission's clock.
    if (world && street) {
      const [river, steamer] = [world.movers.driver<RiverMovers>('river'), world.movers.driver<SteamerRun>('steamer')];
      const gullAt = new THREE.Vector3();
      street.aboardFrom(new CrewView({
        river, steamer,
        vessel: (id) => dart.drawnVessel(id),
        duke: () => this.steamerView?.drawn(),
        // handoff: (floats) the courier's two, her hand, and the launch's.
        more: { vessels: floatCrews(), drawn: (id) => this.floatsView?.drawn(id), now: (t, calm) => floatVesselNow(world.movers.driver<Seaplanes>('floats')!, t, calm) },
        alpha: () => this.drawAlpha,
        clock: () => (this.mission ? this.mission.elapsed : world.movers.t) - (1 - this.drawAlpha) / 60,
        evening: () => new Date(this.startEpoch).getUTCHours() >= EVENING_UTC_H,
        gull: () => {
          const g = this.mission?.gull;
          return g && this.view ? this.view.toScene(g.pos.e, g.pos.n, g.pos.h, gullAt) : undefined;
        },
      }));
    }
    // handoff: (trains) The Kingswear branch's trains (src/gull/game/trains.ts), the same on both presets.
    const traffic = street?.trafficPlan();
    const tin = world && features?.railway ? trainsInput(features.railway, (e, n) => dart.groundAt(e, n), moverShapes.stock, traffic?.segs, traffic?.widths) : undefined;
    const trains = tin ? new Trains(tin) : undefined;
    if (world && trains && this.view) {
      world.movers.add(trains);
      this.trainsView = new TrainsView(trains, semaphoreArms((e, n) => dart.groundAt(e, n)), trains.gateLen);
      this.view.game.add(this.trainsView.group);
      // handoff: (goods) Kingswear's goods yard at work beside them (src/gull/game/goodsYard.ts), the same on both presets.
      if (tin?.yard) {
        const goods = new GoodsYard({ ...tin, yard: tin.yard }, trains);
        trains.alsoShut = () => goods.wantsGates();
        world.movers.add(goods);
        this.goodsView = new GoodsView(goods);
        this.view.game.add(this.goodsView.group);
      }
    }
    if (!world || !street || !traffic) return;
    const road = new RoadTraffic({ plan: traffic, shapes: moverShapes.vehicles, roadAt: (e, n, going) => street.roadAt(e, n, going) });
    if (trains) road.barriers.push({ ...trains.crossingAt, r: 6, shut: () => trains.roadShut }); // handoff: (trains)
    world.movers.add(road);
    const at = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
    street.driveFrom((i) => {
      const m = road.movers[i];
      return m?.active ? m.drawn(this.drawAlpha, at) : undefined;
    });
    // (people) The street's people: solid, the same on both presets, and minding the gull (src/gull/game/townsfolk.ts).
    const plan = street.peoplePlan();
    const folk = new Townsfolk({
      standing: plan.standing,
      walkers: plan.walkers,
      routeLength: (seg) => street.routeLength(seg),
      routeAt: (seg, s) => street.routeAt(seg, s),
      walkAt: (w, dt) => street.walkPlace(w, dt),
      feet: (e, n, level) => street.feetOfWalker(e, n, level),
    });
    world.movers.add(folk);
    const was = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
    const drawn: PersonDrawn = { e: 0, n: 0, h: 0, facing: 0, act: 0 };
    street.peopleFrom((k) => {
      if (k === 0) street.gaze.gull = this.mission?.gull.pos; // handoff: (manner) walkers glance at a gull that is near
      const f = folk.folk[k];
      if (!f?.mover.active) return undefined;
      const d = f.mover.drawn(this.drawAlpha, was);
      drawn.e = d.e;
      drawn.n = d.n;
      drawn.h = d.h;
      drawn.facing = f.walk && (f.pose === 'walk' || f.pose === 'run') ? d.heading : f.facing;
      Object.assign(drawn, posedAs(f));
      return drawn;
    });
    // (garrison) The garrison's tank on its rounds, now and then (src/gull/game/tankPatrol.ts): the traffic and the
    // people give way to it, and it waits for them. Drawn by the street in the same batch as the traffic.
    // (cars and people; the owner, 16 Dec 2026) Drivers stop for people on foot, and people keep out of their way.
    meetOnTheRoad(road, folk);
    const tank = new TankPatrol({ plan: street.trafficPlan(), shape: moverShapes.vehicles.tank, roadAt: (e, n) => street.roadAt(e, n), others: [road.movers, folk.movers] });
    world.movers.add(tank);
    const keepOut = (e: number, n: number, r: number) => tank.keepOut(e, n, r);
    road.keepOut = keepOut;
    road.tankHeading = () => (tank.tank.active ? tank.tank.pose.heading : undefined);
    road.tankDeep = (e, n) => tank.hullDeep(e, n);
    folk.keepOut = keepOut;
    const tp = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
    const tankDrawn = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, phase: 0, traverse: 0, elevation: 0, recoil: 0 };
    street.garrisonFrom(() => {
      if (!tank.tank.active) return undefined;
      const d = tank.tank.drawn(this.drawAlpha, tp);
      tankDrawn.e = d.e;
      tankDrawn.n = d.n;
      tankDrawn.h = d.h;
      tankDrawn.heading = d.heading;
      tankDrawn.pitch = d.pitch;
      tankDrawn.phase = tank.phase;
      // (the lead, O-30) The turret and the gun as the driver has them.
      tankDrawn.traverse = tank.gun.traverse;
      tankDrawn.elevation = tank.gun.elevation;
      tankDrawn.recoil = tank.gun.recoil;
      return tankDrawn;
    });
  }

  /**
   * (movers) The movers for a file: back to their plans (the movers' clock from nought), the road traffic kept off the
   * file's own ground (as the crowd is: missionGround).
   */
  private layMovers(id: string, m: Mission): void {
    const world = this.world;
    if (!world) return;
    world.movers.t = 0;
    world.movers.driver<RoadTraffic>('road')?.reset(missionGround(id, m));
    // The moored boats lie as the file's tide has laid them, and swing as it turns.
    const geo = this.data?.geo;
    if (geo) this.mooringStream = streamFromTide((t) => this.conditions?.env.waterLevel?.(t) ?? world.waterLevel, this.halfRange, (e, n) => geo.streamPattern(n, e).tidal);
    world.movers.driver<MooringMovers>('moorings')?.reset(0, world.waterLevel);
    // The boats on the river by the file's own clock (its sky's rate: File 6's dusk runs fast), as the view's.
    world.movers.driver<RiverMovers>('river')?.reset(this.startEpoch, m.skyRate ?? 1, world.waterLevel, 0);
    // handoff: (jets) The file's passes from its seed: the file's name and the sortie (every attempt its own), so that
    // a player cannot set a watch by them.
    let jseed = 0x1967;
    for (const ch of id) jseed = (jseed * 31 + ch.charCodeAt(0)) >>> 0;
    // (seventh, X-3) And the mission's seed and the sitting's, so that every first sitting is not the same (Jets.seedFor).
    world.movers.driver<Jets>('jets')?.reset(id, Jets.seedFor(id, ++this.sorties, m.missionSeed, this.sitting));
    // (the lead, O-38) The paddle steamer: whether she sails in this file, and when, from the same seed.
    const duke = world.movers.driver<SteamerRun>('steamer');
    duke?.reset(id, (jseed * 13 + this.sorties * 0xc2b2ae35) >>> 0, world.waterLevel);
    // Where she sails the scenery's ship lying still is left out from the first frame, before the first step of play.
    if (duke?.sails && !m.hiddenVessels.includes(STEAMER_LYING)) m.hiddenVessels = [...m.hiddenVessels, STEAMER_LYING];
    // (helicopters) The helicopters' visits likewise, on a stream of their own.
    world.movers.driver<Helicopters>('helicopters')?.reset(id, (jseed * 7 + this.sorties * 0x85ebca6b) >>> 0);
    // handoff: (floats) The courier seaplane's flights, on their own stream too, by the hour the file starts (summer time).
    const at = new Date(this.startEpoch);
    world.movers.driver<Seaplanes>('floats')?.reset(id, (jseed * 17 + this.sorties * 0x9e3779b1 + m.missionSeed + this.sitting) >>> 0, at.getUTCHours() + 1 + at.getUTCMinutes() / 60, world.waterLevel);
    // (the lead, O-74) And the batteries' practice rounds, on another.
    world.movers.driver<SamPractice>('sam')?.reset(id, (jseed * 11 + this.sorties * 0x27d4eb2f + m.missionSeed) >>> 0);
    // handoff: (trains) The branch's train where the file's seed puts it (on its way in, or standing at the platform).
    let seed = 0;
    for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    world.movers.driver<Trains>('trains')?.reset(seed);
    world.movers.driver<GoodsYard>('goods')?.reset(seed, id); // handoff: (goods) after the trains, whose timetable it reads
    // (people) Everyone back where they were planned, off the file's own ground, and the file's occasion turned out.
    world.movers.driver<Townsfolk>('people')?.reset(missionGround(id, m), m.occasion() ? m.id : undefined, world.waterLevel);
    // (garrison) The tank: off its timetable's first round, and not out at all in a file whose own ground it would cross.
    // (U-6) In File 1 and free flight its first round begins by the station, soon after the lessons.
    world.movers.driver<TankPatrol>('garrison')?.reset(missionGround(id, m), TANK_EARLY[id] ?? false);
  }

  /** Compile the shaders of everything the mission can draw (vision cones and markers included). */
  private async warmMission(): Promise<void> {
    const v = this.view;
    const mv = this.missionView;
    if (!v || !mv) return;
    const restore = mv.revealForWarmUp();
    try {
      await v.warmUp();
    } catch {
      /* compiled at first draw instead */
    } finally {
      restore();
    }
  }

  /**
   * (loadtime) Everything held back while the town was raised, made now (src/render/later.ts): before a file begins,
   * before a survey, and for a script that takes a picture (a frozen game does this itself at its next frame).
   */
  flushBuilds(): void {
    flushLater();
  }

  /**
   * Enter an operation (or free flight, 'free', in a weather) at the Ready gate: the scene is shown, nothing runs yet.
   * Free flight without a weather keeps the one chosen last.
   */
  startOperation(id: string, weather?: WeatherId, sitting: Sitting = 1): void {
    if (!this.world || !this.view) return;
    this.audio.unlock();
    this.flushBuilds();
    this.layGrounds();
    const w = id === 'free' ? (weather ?? this.st.weather) : undefined;
    if (id === 'free' && w !== this.st.weather) this.publish({ weather: w });
    if (this.builtFor !== id || this.builtWeather !== w || this.started || this.mission?.sitting !== sitting) this.buildMission(id, w, sitting);
    this.giveSky(); // (the lead, D662) a sheet left before its third frame
    const m = this.mission;
    if (!m) return;
    // handoff: (townsfolk) the town's crowd keeps off the operation's ground: its fixed places, people, rounds and props.
    this.dart?.clearCrowd(missionGround(id, m));
    this.layMovers(id, m); // (movers) and the traffic starts from its plan, whatever went on under the briefing
    this.releaseInput();
    this.messages.clear();
    this.coach = new Coach(m);
    this.coach.can = (id) => !this.onGlass || GLASS.has(id);
    this.glassNamed.clear();
    this.glassActAt = -Infinity;
    this.places = new PlaceWatch();
    this.placeT = m.elapsed;
    // handoff: (qualify) The exercise is no file: nobody narrates it, and it earns no medal, badge, order or print.
    const file = id !== EXERCISE_ID;
    if (!file) this.narrator = undefined;
    else if (this.narrator?.m !== m) this.narrator = new Narrator(m, this.narratorMemory).attach();
    // (badges, O-114) What the player sees is entered in the spotter's book; the medals' watch reads how full it is.
    if (!file) this.fieldWatch = undefined;
    else if (this.fieldWatch?.m !== m) this.fieldWatch = new FieldWatch(m, this.st.book).attach();
    this.sightingQueue = [];
    this.sightingLeft = this.sightingGap = 0;
    // (orders, O-117) The day's orders are watched for in every file and in free flight (which has its watch already).
    if (!file) this.ordersWatch = undefined;
    else if (this.ordersWatch?.m !== m) this.ordersWatch = this.newOrdersWatch(m);
    this.ordersWatch?.attach();
    this.orderQueue = [];
    this.runStamps = [];
    this.orderLeft = 0;
    // (medals, O-64) What the run earns, read off the mission as it goes (it changes nothing that is played).
    if (!file) this.medalWatch = undefined;
    else if (this.medalWatch?.m !== m) this.medalWatch = new MedalWatch(m, { filesDone: this.st.saved.done, held: this.st.medals }).attach();
    this.medalQueue = [];
    this.medalLeft = 0;
    // The cast's prints are taken while the Ready slip is up, where everyone stands at the gate (once a visit each).
    if (!file) this.photographer = undefined;
    else if (this.photographer?.m !== m) this.photographer = new Photographer(m).attach();
    this.developing?.pend.drop();
    this.developing = undefined;
    const ph = this.photographer;
    this.toTake = (ph ? (ph.moment ? [ph.moment, ...ph.cast] : ph.cast) : []).filter((p) => !this.st.prints.some((q) => q.id === p.id && q.url));
    this.showQueue = [];
    this.printLeft = 0;
    this.printNow = false;
    this.printNotBefore = performance.now() + 1500;
    this.gateFrames = 0;
    this.objSeen.clear();
    for (const o of m.objectives) this.objSeen.set(o.id, o.state);
    this.orderId = m.currentOrder()?.id ?? '';
    this.radioFrom = undefined;
    this.hadLessons = false;
    this.lessonsEndedAt = undefined;
    this.billUntil = -1;
    this.billAsked = false;
    this.windWorthAt = -1e9;
    this.gateHeld = undefined;
    this.dropHintShown = 0;
    this.dropHintLast = -1;
    this.dropRingSeen = -1e9;
    this.clock.reset();
    this.setCamera(this.st.camera === 'scenic' || this.st.camera === 'orbit' ? 'chase' : this.st.camera);
    this.audio.setPaused(false);
    this.audio.opening(id); // handoff: (overture) the file's own opening, over the Ready slip
    this.publish({ screen: 'playing', gate: 'ready', paused: false, captureRefused: 0, operation: id, again: sitting === 2 ? 2 : undefined, operationTitle: m.title, dateline: BRIEFINGS[id]?.dateline ?? FREE_DATELINE, results: undefined, msg: this.messages.view, overlays: [], surveyMemo: undefined, decode: undefined, print: undefined, medal: undefined, runMedals: undefined, sighting: undefined, runBook: undefined });
    this.publishHud(m);
  }

  /** Let go of every key, button and toggle (a new start, a pause, lost focus). */
  private releaseInput(): void {
    this.input.releaseAll();
    this.touchLook = { x: 0, y: 0 };
    this.arrows.clear();
  }

  private endMission(): void {
    this.skyDue = 0;
    this.missionView?.dispose();
    this.missionView = undefined;
    this.mission = undefined;
    this.builtFor = undefined;
    this.started = false;
    this.coach = undefined;
    if (this.narrator) saveNarratorMemory(this.narratorMemory);
    this.narrator = undefined;
    this.medalWatch = undefined;
    this.medalQueue = [];
    this.fieldWatch = undefined;
    this.sightingQueue = [];
    this.photographer = undefined;
    this.developing?.pend.drop();
    this.developing = undefined;
    this.toTake = [];
    this.showQueue = [];
    this.anchors.clear();
    this.audio.stopAll();
  }

  /** Abandon to the title screen. */
  toTitle(): void {
    if (this.mission && this.ordersWatch?.m === this.mission) this.enterOrders(this.ordersWatch);
    this.endMission();
    // (orders) The one place the calendar is read, but for the start: a title kept open past midnight is yesterday's.
    if (!this.dayHeld) this.st = { ...this.st, day: dayNumber(new Date()) };
    this.openOrders();
    this.wantCapture = false;
    if (document.pointerLockElement) document.exitPointerLock();
    this.applyConditions(M1_CONDITIONS);
    this.audio.setPaused(false);
    this.audio.music(titleFor(this.st.saved.done)); // handoff: (score67) the theme, or its other dress from File 4 on
    this.messages.clear();
    this.titleHad = this.papers();
    this.publish({ screen: 'title', gate: 'ready', paused: false, results: undefined, msg: this.messages.view, overlays: [], surveyMemo: undefined, decode: undefined, print: undefined, medal: undefined, runMedals: undefined, sighting: undefined, runBook: undefined });
  }

  // ------------------------------------------------------------------ (orders, O-117) the orders of the day

  /** (landfall, O-130) The papers the title had when it was last up. */
  private titleHad: Paper[] = [];

  private papers(st: GameState = this.st): Paper[] {
    return papersOffered({ ...recordsOf(st), personnel: st.personnel });
  }

  private ordersWatch: OrdersWatch | undefined;
  private orderQueue: OrderStamp[] = [];
  private orderLeft = 0;
  /** Everything this run has carried out, for its end sheet. */
  private runStamps: OrderStamp[] = [];
  private dayHeld = false;

  /** For tests and pictures: make it this day (a day number; undefined: the calendar's again), at the title. */
  setDay(day: number | undefined): void {
    this.dayHeld = day !== undefined;
    this.publish({ day: day ?? dayNumber(new Date()) });
    this.openOrders();
  }

  /** Draw the day's orders, if there are any to draw and they are not drawn. */
  private openOrders(): void {
    const next = drawOrders(this.st.orders, this.st.day, openedNow(this.st));
    if (next === this.st.orders) return;
    saveOrders(next);
    this.publish({ orders: next });
  }

  private newOrdersWatch(m: Mission): OrdersWatch | undefined {
    const { day, orders, saved } = this.st;
    if (!ordersOpen(saved)) return undefined;
    const week = weekOf(day);
    return new OrdersWatch(m, { day, deal: today(orders, day).map((o) => o.key), done: orders.days[day]?.done ?? [], week: { got: weekGot(orders, day), done: !!orders.weeks[week]?.done } });
  }

  /** Enter what the watch has seen done, keep it, and say what is to be stamped. */
  private enterOrders(w: OrdersWatch): OrderStamp[] {
    const { done, credits } = w.take();
    if (!done.length && !credits.length) return [];
    const day = w.start.day;
    const was = standing(recordsOf(this.st)).name;
    const held = new Set(keepsakes(standing(recordsOf(this.st)), this.st.orders.total).map((k) => k.id));
    const had = keepsakes({ grade: 0 }, this.st.orders.total).length;
    let book = this.st.orders;
    const out: OrderStamp[] = [];
    for (const key of done) {
      const next = enterOrder(book, day, key);
      if (next === book) continue;
      book = next;
      const o = orderOf(key)!;
      out.push({ key, title: o.kind.title(o.param), ...payFor(day, key) });
    }
    for (const c of credits) {
      const r = enterCredit(book, day, c);
      book = r.next;
      if (!r.finished) continue;
      const wk = weeklyFor(weekOf(day));
      out.push({ key: `week:${wk.id}`, title: wk.title, item: WEEK_PAY[0], pence: WEEK_PAY[1], week: true });
      if (w.m.running) w.m.sayLine(WEEK_DONE);
    }
    if (book === this.st.orders) return [];
    saveOrders(book);
    this.publish({ orders: book });
    const grade = standing(recordsOf(this.st)).name;
    if (grade !== was && out.length) out[out.length - 1]!.grade = grade;
    if (out.length && keepsakes({ grade: 0 }, book.total).length > had) out[out.length - 1]!.kept = true;
    // handoff: (firstweek) And what it has left at the nest, by name: a grade's and a tenth order's thing was put there and nobody was told.
    const left = keepsakes(standing(recordsOf(this.st)), book.total).filter((k) => !held.has(k.id));
    if (left.length && out.length) out[out.length - 1]!.nest = left.map((k) => k.name).join('; ');
    // It is there now, for a player who goes to look: the lid had it only from the next flight.
    const lid = left.length && this.mission instanceof FreeFlight ? this.mission.props.find((p) => p.id === 'keepsakes') : undefined;
    if (lid) {
      lid.data = { ...lid.data, ids: [...held, ...left.map((k) => k.id)] };
      this.missionView?.redraw(lid);
    }
    return out;
  }

  /**
   * An order's stamp in play: one at a time for ORDER_S, under the medals' rules and before them (stepMedals): never over
   * a lesson, a warning, a turn, a print or a banner, and back whole when those have gone.
   */
  private stepOrders(dt: number): void {
    const m = this.mission;
    const w = this.ordersWatch;
    if (!m || !w || w.m !== m) return;
    const got = this.enterOrders(w);
    this.orderQueue.push(...got);
    this.runStamps.push(...got);
    const busy = m.danger.on || m.inLessons() || this.st.msg.prompt?.kind === 'lesson' || !!m.jets.cue() || !!m.helis.cue() || !!m.sam.cue() || !!m.floats.cue() || m.turnWaiting() || !!this.st.print || !!this.st.msg.stamp;
    if (this.st.orderUp) {
      this.orderLeft -= dt;
      if (busy && this.orderLeft > 1) this.orderQueue.unshift(this.st.orderUp);
      if (busy || this.orderLeft <= 0) this.publish({ orderUp: undefined });
      return;
    }
    if (busy || this.st.medal || !this.orderQueue.length) return;
    this.orderLeft = ORDER_S;
    this.audio.play('orderstamp', undefined, -2);
    // handoff: (score67) and the score's figure for it: a grade given, a thing left at the nest, or the stamp alone.
    const up = this.orderQueue.shift()!;
    this.audio.figure(up.grade ? `grade:${standing(recordsOf(this.st)).grade + 1}` : up.kept ? 'keepsake' : 'orders', -3);
    this.publish({ orderUp: up });
  }

  /** Start the operation again, and take control at once (the click on Restart or Try again allows it). */
  restart(): void {
    const id = this.st.operation ?? 'free';
    const sitting = this.st.again ?? 1;
    // handoff: (File 9) A File 9 that was lost is tried again from as far as it had got: the bay, the lighter or the shot.
    const was = this.mission;
    const from = was instanceof Mission9 && was.outcome === 'compromised' ? was.stage : undefined;
    this.buildMission(id, id === 'free' ? this.st.weather : undefined, sitting, from);
    this.startOperation(id, undefined, sitting);
    this.begin();
  }

  private onFinished(r: Results): void {
    saveNarratorMemory(this.narratorMemory);
    const m = this.mission;
    const record = m && this.narrator ? fileRecord(m, this.narrator.chronicle.facts, r) : undefined;
    let personnel = this.st.personnel;
    if (record && record.outcome === 'complete') {
      personnel = enterOnFile(personnel, record);
      savePersonnel(personnel);
    }
    // (medals) The file's end: its outcome and the review's figures decide the file's own medal and its class.
    const mw = m && this.medalWatch?.m === m ? this.medalWatch : undefined;
    if (mw) {
      mw.finish(r);
      this.enterMedals(mw.take(), r.missionId);
    }
    const fw = m && this.fieldWatch?.m === m ? this.fieldWatch : undefined;
    if (fw) this.enterBook(fw);
    // (orders) And an order that sends the player back into a file is judged on the review.
    const ow = m && this.ordersWatch?.m === m ? this.ordersWatch : undefined;
    ow?.finish(r);
    this.orderQueue = [];
    this.sightingQueue = [];
    const runMedals = mw?.runAwards();
    this.medalQueue = [];
    // A compromised operation is not done: it is not filed, cannot be the best run, and opens nothing.
    // handoff: (qualify) The exercise is entered in its own place, and only if it is the better: it is no file done.
    const saved = r.exercise ? withQualification(this.st.saved, r.exercise) : r.outcome === 'compromised' ? this.st.saved : withRun(this.st.saved, r.missionId, r, r.sitting);
    const wasQualified = r.exercise ? this.st.saved.qualified : undefined;
    const addedExercise = saved.done.includes('m2') && !this.st.saved.done.includes('m2') && !saved.qualified;
    if (r.outcome !== 'compromised') saveProgress(saved);
    // (landfall, O-130) File 1 done for the first time: its results say what the folder has now (D666).
    const added = saved.done.includes('m1') && !this.st.saved.done.includes('m1') ? this.papers({ ...this.st, saved, personnel }).filter((p) => !this.titleHad.includes(p)) : [];
    const runOrders = ow ? [...this.runStamps, ...this.enterOrders(ow)] : undefined;
    this.wantCapture = false;
    if (document.pointerLockElement) document.exitPointerLock();
    this.audio.finish(r.outcome, r.missionId, !!m?.carriedOff); // handoff: (sound) a sting, then the review's music (the epilogue after File 6).
    this.messages.clear(true);
    // The end sheets' prints, as the file stands at its end: taken now, in the last frame of play, before the sheet
    // goes up, so that the sheet opens with them (review 3, T-15: taken once the sheet was up, they read "Developing"
    // for a minute on a slow machine). Each waits for the card here (a few milliseconds on a graphics card). One that
    // cannot be read now, or would hold a slow machine up (END_PRINT_MIN_FPS), is taken over the next frames as
    // before, "Developing" until it comes back.
    const ends = this.photographer && this.photographer.m === m ? this.photographer.endPrints(r.outcome) : [];
    this.developing?.pend.drop();
    this.developing = undefined;
    this.toTake = [];
    this.showQueue = [];
    const done: TakenPrint[] = [];
    const quick = this.fpsAcc.fps >= END_PRINT_MIN_FPS;
    const began = performance.now();
    for (const p of ends) {
      // (farewell) The file's moment is posed, the same whenever it is taken: the one taken at the gate is the one kept.
      const had = p.stage && this.st.prints.find((q) => q.id === p.id && q.url);
      if (had) {
        done.push({ ...had, caption: p.caption, line: p.line });
        continue;
      }
      const url = quick && performance.now() - began < END_PRINT_BUDGET_MS ? this.takeNow(p) : undefined;
      if (url) done.push({ id: p.id, file: p.file, kind: p.kind, caption: p.caption, line: p.line, url });
      else this.toTake.push(p);
    }
    this.printNotBefore = performance.now() + 350;
    // A print not yet back is on the sheet at once all the same, "Developing" (Form 7G files only developed prints).
    const due = this.toTake.map((p): TakenPrint => ({ id: p.id, file: p.file, kind: p.kind, caption: p.caption }));
    const prints = [...this.st.prints.filter((q) => !(m && q.file === m.id && q.kind !== 'cast')), ...done, ...due];
    this.publish({ screen: 'results', results: r, record, saved, personnel, msg: this.messages.view, overlays: [], print: undefined, prints, medal: undefined, orderUp: undefined, runOrders: runOrders?.length ? runOrders : undefined, runMedals, sighting: undefined, runBook: fw?.run, addedPapers: added.length ? added : undefined, wasQualified, addedExercise: addedExercise || undefined });
  }

  /**
   * Take a print and develop it at once, waiting for the card (the end sheets' prints: GullScene.takePrint, then its
   * `now`). Undefined where it could not be taken or read; the caller takes it over the next frames instead.
   */
  private takeNow(p: Print): string | undefined {
    const v = this.view;
    if (!v) return undefined;
    const t0 = performance.now();
    const hide: THREE.Object3D[] = [this.dropRing, ...(this.missionView?.printHidden() ?? [])];
    if (!p.shot.gull) hide.push(this.model.root);
    const pend = this.shoot(v, p, hide);
    if (!pend) return undefined;
    const pixels = pend.now();
    if (!pixels) return undefined;
    const t1 = performance.now();
    const url = develop(pixels, pend.w, pend.h);
    this.printLog.push({ id: p.id, ms: pend.ms, developMs: performance.now() - t1, waitMs: t1 - t0 - pend.ms, frames: 0, calls: pend.calls, triangles: pend.triangles, bytes: url?.length ?? 0, during: 'last' });
    return url;
  }

  // ------------------------------------------------------------------ the gate: ready, flying, paused

  /**
   * Take control and fly: from the Ready gate or the pause menu. With the mouse, the game waits for the browser to
   * grant the capture; with the keyboard alone it starts at once.
   */
  begin(mode: InputMode = this.st.inputMode): void {
    if (this.st.screen !== 'playing' || this.st.gate === 'flying' || this.st.contextLost) return;
    this.audio.unlock();
    // Prompts name the arrow keys, and keys rather than mouse buttons, when the mouse is not in use.
    this.input.profile = mode;
    if (mode === 'pad') this.input.device = 'pad';
    else if (mode === 'touch') this.input.device = 'touch';
    else if (this.input.device === 'touch') this.input.device = 'keys';
    this.publish({ bindingsRev: this.st.bindingsRev + 1, device: this.input.device });
    if (mode !== this.st.inputMode) this.publish({ inputMode: mode });
    // The thumbs' game is played on its side: upright, the card that says so stays up (ui/App.tsx TurnCard).
    if (mode === 'touch' && this.st.upright) return;
    if (mode !== 'mouse') {
      this.enterFlying();
      return;
    }
    const canvas = this.view?.renderer.domElement;
    if (!canvas) return;
    if (document.pointerLockElement === canvas) {
      this.enterFlying();
      return;
    }
    this.wantCapture = true;
    let asked: unknown;
    try {
      asked = canvas.requestPointerLock();
    } catch {
      this.captureRefused();
      return;
    }
    // Newer browsers answer with a promise; older ones with the pointerlockchange and pointerlockerror events.
    if (asked instanceof Promise) asked.catch(() => this.captureRefused());
  }

  private captureRefused(): void {
    if (!this.wantCapture) return;
    this.wantCapture = false;
    this.publish({ captureRefused: this.st.captureRefused + 1 });
  }

  private enterFlying(): void {
    const m = this.mission;
    if (!m || this.st.screen !== 'playing') return;
    this.wantCapture = false;
    this.releaseInput();
    this.lastFrame = performance.now();
    this.clock.reset();
    this.audio.setPaused(false);
    this.publish({ gate: 'flying', paused: false, captureRefused: 0 });
    if (!this.started) {
      this.started = true;
      this.gateHeld = m.gateView?.hold ? { yaw: m.gull.yaw, pitch: m.gull.pitch, e: m.gull.pos.e, n: m.gull.pos.n } : undefined;
      m.start();
      // The coach looks at once, so that the first prompt is up with the first picture.
      this.coach?.step(0);
      this.drainEvents();
      this.publishHud(m);
    }
  }

  /** To the pause menu (from flying), on the page asked for. */
  pause(tab: PauseTab = 'orders'): void {
    if (this.st.screen !== 'playing' || this.st.gate !== 'flying') return;
    this.releaseInput();
    this.wantCapture = false;
    this.audio.setPaused(true);
    this.publish({ gate: 'paused', paused: true, pauseTab: tab });
    if (document.pointerLockElement) document.exitPointerLock();
  }

  setPauseTab(tab: PauseTab): void {
    if (tab !== this.st.pauseTab) this.publish({ pauseTab: tab });
  }

  /** From the pause menu back to flying (the mouse is captured again first). */
  resume(): void {
    if (this.st.gate === 'paused') this.begin();
  }

  /** From the pause menu to the Ready gate: the scene, and one click to fly. */
  toReady(): void {
    if (this.st.screen !== 'playing' || this.st.gate !== 'paused') return;
    this.publish({ gate: 'ready', paused: false });
  }

  /** Kept for tests and older callers: pause or resume. */
  setPaused(paused: boolean): void {
    if (paused) this.pause();
    else this.resume();
  }

  private onContext(lost: boolean): void {
    if (lost) {
      this.pause();
      this.publish({ contextLost: true });
    } else {
      this.view?.setWeather(this.sceneWeather());
      this.publish({ contextLost: false });
    }
  }

  async toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        // On its side while it fills the glass, where the browser can hold it so (Android; an iPhone cannot).
        if (this.st.inputMode === 'touch') await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape');
      }
    } catch {
      /* not allowed here (an embedding page may forbid it) */
    }
  }

  // ------------------------------------------------------------------ input

  private bindInput(container: HTMLElement): void {
    const canvas = this.view!.renderer.domElement;
    canvas.tabIndex = 0;
    canvas.addEventListener('click', () => {
      this.audio.unlock();
      // A click on the picture takes control (the Ready card does the same).
      if (this.st.screen === 'playing' && this.st.gate === 'ready') this.begin(this.st.inputMode === 'touch' ? 'touch' : 'mouse');
    });
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === canvas;
      this.publish({ locked });
      if (locked) {
        if (this.wantCapture && this.st.screen === 'playing') this.enterFlying();
      } else {
        this.captureEndedAt = performance.now();
        if (this.st.screen === 'playing' && this.st.gate === 'flying' && this.st.inputMode === 'mouse') this.pause();
      }
    });
    document.addEventListener('pointerlockerror', () => this.captureRefused());
    document.addEventListener('mousemove', (ev) => {
      if (this.input.profile === 'trackpad') {
        const r = canvas.getBoundingClientRect();
        const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
        this.pointer = inside ? { x: (ev.clientX - (r.left + r.width / 2)) / (r.width / 2), y: -(ev.clientY - (r.top + r.height / 2)) / (r.height / 2) } : undefined;
        return;
      }
      if (document.pointerLockElement !== canvas || this.st.gate !== 'flying' || !this.mission) return;
      const k = this.settings.sensitivity / 1000;
      this.mission.gull.look(ev.movementX * k, -ev.movementY * k * (this.settings.invertY ? -1 : 1));
    });
    document.addEventListener('mousedown', (ev) => {
      if (this.st.gate !== 'flying') return;
      // Without the capture (trackpad profile), a tap on the picture itself.
      if (document.pointerLockElement !== canvas && !(this.input.profile === 'trackpad' && ev.target === canvas)) return;
      this.pressed(`Mouse${ev.button}`);
    });
    document.addEventListener('mouseup', (ev) => this.input.release(`Mouse${ev.button}`));
    container.addEventListener('contextmenu', (ev) => ev.preventDefault());
    container.addEventListener(
      'wheel',
      (ev) => {
        this.view?.zoom(ev.deltaY);
        ev.preventDefault();
      },
      { passive: false },
    );
    window.addEventListener('keydown', (ev) => {
      // The browser's own shortcuts are the browser's.
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if ((ev.target as HTMLElement | null)?.closest?.('input, select, textarea')) return;
      if (this.st.screen !== 'playing') return;
      const gate = this.st.gate;
      const code = ev.code;
      const on = this.input.actionsOn(code);
      if (gate === 'ready') {
        // Space or Enter at the Ready gate takes control, unless a button there has the focus (it handles them itself).
        if ((code === 'Space' || code === 'Enter') && !(ev.target as HTMLElement | null)?.closest?.('button, a')) {
          ev.preventDefault();
          this.begin();
        }
        return;
      }
      if (gate === 'paused') {
        // Escape belongs to the pause card (it steps back to the Ready gate); the other pause key does the same. The
        // key that opened the log or the controls closes them again, back into flight.
        if (ev.repeat) return;
        if (on.includes('pause')) this.toReady();
        else if ((on.includes('log') && this.st.pauseTab === 'log') || (on.includes('help') && this.st.pauseTab === 'controls')) this.resume();
        else if (on.includes('mute')) this.toggleMute();
        return;
      }
      if (on.length || code.startsWith('Arrow')) ev.preventDefault();
      if (code.startsWith('Arrow')) {
        this.arrows.add(code);
        return;
      }
      // Some browsers deliver the Escape that released the mouse as a key press too: one pause, not pause and back.
      if (code === 'Escape' && performance.now() - this.captureEndedAt < 300) return;
      // Dispatch by kind (actions.ts): the map says which actions this key is bound to, and fires each once per press.
      this.pressed(code);
    });
    // "Keyboard only" chosen with a finger, and a finger on the picture after it: there is no key to pause with, so this is.
    canvas.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'touch' && this.st.thumbsOnly && this.st.gate === 'flying' && this.input.profile === 'keys') this.pause();
    });
    // A key from somebody who had only shown a finger: there is a keyboard, so every file is open to them.
    window.addEventListener('keydown', (ev) => {
      if (this.st.thumbsOnly && ev.isTrusted && ev.code) this.publish({ thumbsOnly: false });
    });
    window.addEventListener('resize', () => this.turned());
    // A phone that is turned says so in more than one way, and the window's own event can come before its new size
    // does: the glass and the orientation are asked as well (each only reads the size again; `turned` does nothing
    // unless upright has changed).
    window.visualViewport?.addEventListener('resize', () => this.turned());
    window.matchMedia?.('(orientation: portrait)').addEventListener?.('change', () => this.turned());
    // The pad is polled only once one has been connected (no cost without one).
    window.addEventListener('gamepadconnected', () => this.padConnected());
    window.addEventListener('keyup', (ev) => {
      this.arrows.delete(ev.code);
      this.input.release(ev.code);
    });
    window.addEventListener('blur', () => {
      this.releaseInput();
      this.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('beforeunload', (ev) => {
      // Ask before leaving an operation under way.
      if (this.st.screen === 'playing' && this.started && !this.mission?.finished && this.st.operation !== 'free') ev.preventDefault();
    });
  }

  /** A key, button or pad button went down in flight: fire what it is bound to, and relabel if the device changed. */
  private pressed(code: string): void {
    const was = this.input.device;
    for (const id of this.input.press(code)) this.fire(id);
    if (this.input.device !== was) this.publish({ bindingsRev: this.st.bindingsRev + 1, device: this.input.device });
  }

  /** The window is turned or resized: upright, the thumbs' game waits, paused. */
  private turned(): void {
    const upright = isUpright();
    if (upright === this.st.upright) return;
    this.publish({ upright });
    if (upright && this.st.inputMode === 'touch') this.pause();
  }

  /** A button on the glass goes down (ui/Thumbs.tsx): the same press as a key's. */
  touchDown(id: ActionId): void {
    if (this.st.screen === 'playing' && this.st.gate === 'flying') this.pressed(touchCode(id));
  }

  touchUp(id: ActionId): void {
    this.input.release(touchCode(id));
  }

  /** The stick under the left thumb (app/touch.ts touchStick); nothing once the thumb is lifted. */
  touchSteer(x: number, y: number): void {
    this.touchLook = this.st.gate === 'flying' ? { x, y } : { x: 0, y: 0 };
    if ((x || y) && this.input.device !== 'touch') this.setDevice('touch');
  }

  /** The device used last changed outside play (a key or a click on a card, a pad button): relabel the prompts. */
  setDevice(d: Device): void {
    if (this.input.device === d && this.st.device === d) return;
    this.input.device = d;
    this.publish({ bindingsRev: this.st.bindingsRev + 1, device: d });
  }

  /**
   * Read the first gamepad (the Gamepad API is polled, once a frame, and between frames by a timer while frames are
   * slow or stopped), once one has been connected. In flight its buttons are pressed and released through the input
   * map like keys. Otherwise: Menu at the Ready gate takes control with the pad, Menu in the pause menu resumes; the
   * remapping screen takes the buttons while it waits for one; everything else goes to the cards (padMenu).
   */
  private pollPad(now = performance.now()): void {
    if (!this.padSeen) return;
    const dt = Math.max(0, Math.min(0.25, (now - this.padPolledAt) / 1000));
    this.padPolledAt = now;
    const list = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()] : [];
    const pad = list.find((p) => p?.connected && p.mapping === 'standard') ?? list.find((p) => p?.connected);
    if (!pad) {
      for (const c of this.padDown) this.input.release(c);
      this.padDown.clear();
      this.padLook = { x: 0, y: 0 };
      return;
    }
    const r = readPad(pad);
    const { down, up } = padChanges(this.padDown, r.codes);
    // A wait that began during this poll (the A that pressed "change") takes only buttons pressed after it.
    const listen = this.padListen;
    for (const c of up) {
      this.padDown.delete(c);
      this.input.release(c);
      if (listen && this.padListen === listen) listen.up(c);
    }
    for (const c of down) {
      this.padDown.add(c);
      if (listen && this.padListen === listen) {
        this.setDevice('pad');
        listen.down(c);
      } else this.padPressed(c);
    }
    if (listen && this.padListen === listen) listen.tick(dt);
    const flying = this.st.screen === 'playing' && this.st.gate === 'flying';
    this.padLook = flying ? { x: r.x, y: r.y } : { x: 0, y: 0 };
    if ((r.x || r.y) && this.input.device !== 'pad' && flying) this.setDevice('pad');
    if (!flying && !this.padListen && this.st.screen !== 'loading') this.padMenu?.poll(pad, r.codes, dt);
  }

  private padPressed(code: string): void {
    const on = this.input.actionsOn(code);
    if (this.st.screen === 'playing' && this.st.gate === 'flying') {
      this.pressed(code);
      return;
    }
    if (this.st.screen === 'loading') return;
    this.input.press(code);
    this.setDevice('pad');
    if (this.st.screen === 'playing' && !this.st.contextLost) {
      if (this.st.gate === 'ready' && on.includes('pause')) return this.begin('pad');
      if (this.st.gate === 'paused' && on.includes('pause')) return this.resume();
    }
    if (this.padMenu) this.padMenu.press(code);
    else if (this.st.screen === 'playing' && this.st.gate === 'ready' && code === 'Pad0') this.begin('pad');
  }

  /**
   * A gamepad was connected: from now on it is polled once a frame, and by a timer at about 30 Hz whenever no frame
   * has polled it for a while (frames are slow on a software renderer, and stopped on the error card), so the cards
   * answer the pad between frames. Never on the loading screen.
   */
  private padConnected(): void {
    if (this.padSeen) return;
    this.padSeen = true;
    this.padPolledAt = performance.now();
    window.setInterval(() => {
      const now = performance.now();
      if (this.st.screen !== 'loading' && now - this.padPolledAt > 30) this.pollPad(now);
    }, 33);
  }

  // ------------------------------------------------------------------ remapping (Settings, Controls)

  /** Give `code` to an action (InputMap.bind), save, and relabel everything. */
  rebind(id: ActionId, device: Device, slot: number, code: string): ReturnType<InputMap['bind']> {
    const r = this.input.bind(id, device, slot, code);
    if (r.ok) this.saveInput();
    return r;
  }

  unbind(id: ActionId, device: Device, slot: number): boolean {
    const ok = this.input.unbind(id, device, slot);
    if (ok) this.saveInput();
    return ok;
  }

  resetBindings(): void {
    const profile = this.input.profile;
    this.input.reset();
    this.input.profile = profile;
    this.saveInput();
  }

  /** Scout or brake: hold the key, or press once to switch on and again to switch off. */
  setToggle(id: ActionId, on: boolean): void {
    this.input.setToggle(id, on);
    this.saveInput();
  }

  private saveInput(): void {
    saveBindings(this.input.save());
    this.publish({ bindingsRev: this.st.bindingsRev + 1 });
  }

  /** What the application itself does for an action of kind 'app'. An id without an entry here does nothing. */
  private readonly appActions: Record<string, () => void> = {
    camera: () => this.cycleCamera(),
    pause: () => this.pause(),
    help: () => this.pause('controls'),
    log: () => this.pause('log'),
    repeat: () => this.repeatRadio(),
    orders: () => this.toggleBill(),
    mute: () => this.toggleMute(),
    smooth: () => this.takeSmooth(),
  };

  /** (review 11, C-4) The smooth picture, when the plate offers it; at any other time {smooth} does nothing. */
  takeSmooth(): void {
    if (!this.st.smoothOffer) return;
    this.slowPicture.done();
    this.publish({ smoothOffer: false });
    this.setGraphicsPreset('performance');
    this.messages.toast('Smooth picture. To go back: Settings, Display, Graphics.', 'info');
  }

  /** One frame of the picture's own clock (slowPicture.ts). */
  private watchPicture(dt: number, flying: boolean): void {
    const h = this.st.hud;
    const on = this.slowPicture.frame(dt, {
      flying,
      preset: this.st.graphics,
      software: !!this.view?.software,
      scripted: this.frozen,
      busy: !!h.lessons || !!h.cue || !!h.climax || h.alert.level > 0 || this.st.msg.prompt?.kind === 'lesson' || !!this.st.msg.stamp,
    });
    if (on === this.st.smoothOffer) return;
    if (on) noteSmoothOffered();
    this.publish({ smoothOffer: on });
  }

  /**
   * (review 8, Y-12) All sound off, or on again: {mute} in flight and on the pause sheet, and the switch at the head of
   * the title's and the pause's cards. The three volumes are kept as they were set. In flight a toast says which.
   */
  toggleMute(): void {
    this.updateSettings({ muted: !this.settings.muted });
    if (this.st.screen === 'playing' && this.st.gate === 'flying') this.messages.toast(this.settings.muted ? 'Sound off.' : 'Sound on.', 'info');
  }

  /**
   * (look4, V-13) Whether the quiet HUD shows the whole bill: for a while after it is called or the orders change, but
   * while a routine's plate is up (a tagged man's post, then tea) only when the player asked for it ({orders}).
   */
  private billShown(m: Mission, overlays: readonly GuardOverlay[]): boolean {
    if (this.input.profile === 'touch') return false; // no room between two thumbs: the pause card has them all
    if (this.billUntil <= m.elapsed) this.billAsked = false;
    // (secondlook) Nor in trouble: at 960 by 540 it ran down behind the prompt under File 6's "SEARCHING".
    return this.billUntil > m.elapsed && (this.billAsked || (!m.danger.on && !overlays.some((o) => o.routine && (o.routineStep ?? -1) >= 0)));
  }

  /** The full bill of orders on the quiet HUD: for BILL_S of the mission's clock, or put away by a second press. */
  toggleBill(): void {
    const m = this.mission;
    if (!m) return;
    this.billUntil = this.billUntil > m.elapsed ? -1 : m.elapsed + BILL_S;
    this.billAsked = this.billUntil > m.elapsed;
    this.publishHud(m);
  }

  /**
   * An action was pressed. Generic by kind, so an action added to the table needs nothing here: a press goes to the
   * mission by name; an app action to its handler; controls and triggers are read while held (controls(), step()).
   */
  private fire(id: ActionId): void {
    const kind = ACTION_TABLE[id]?.kind;
    if (kind === 'press') this.mission?.press(id);
    else if (kind === 'app') this.appActions[id]?.();
  }

  /** Say the last radio line again. */
  repeatRadio(): void {
    if (this.messages.repeatLast()) this.showMessages();
  }

  /** Advance the messages by `dt` real seconds, and hand the interface what is now on show if that has changed. */
  private showMessages(dt = 0): void {
    this.messages.step(dt);
    if (this.messages.view !== this.st.msg) this.publish({ msg: this.messages.view });
  }

  cycleCamera(): void {
    const i = GULL_CAMERAS.indexOf(this.st.camera);
    this.setCamera(GULL_CAMERAS[(i + 1) % GULL_CAMERAS.length]!);
  }

  setCamera(mode: GullCamera): void {
    this.view?.setCameraMode(mode);
    this.publish({ camera: mode, cameraLabel: CAMERA_LABEL[mode] });
  }

  updateSettings(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    // Changed in the pause menu, it takes effect at once (the next step), as auto-land does.
    if (patch.flight && this.mission) this.mission.gull.flight = patch.flight;
    this.applySettings(this.settings);
    this.publish({ settings: this.settings });
  }

  /** SailSim's graphics presets: Smooth, Balanced, Ultra (scenery detail and shadow size apply on reload). */
  setGraphicsPreset(p: GraphicsPreset): void {
    const v = this.view;
    if (!v) return;
    v.applyGraphics(presetSettings(p, v.graphics.cameraMotion), true);
    this.dynRes.reset(performance.now());
    this.scaleDue = undefined;
    v.setDynamicScale(1);
    this.publish({ graphics: p });
    this.bringGrounds(); // (swatch)
  }

  private applySettings(s: Settings): void {
    this.audio.setVolumes(s.muted ? 0 : s.master, s.music, s.effects);
    this.audio.setListening(s.listening);
    this.audio.setEven(s.evenSound);
    this.audio.onCaption = s.soundCaptions ? (text) => this.messages.toast(`[${text}]`, 'info') : undefined; // handoff: (sound) sound captions.
    const v = this.view;
    if (!v) return;
    v.reducedMotion = s.reducedMotion;
    if (this.missionView) this.missionView.reducedMotion = s.reducedMotion; // handoff: art.
    v.cameraLean = s.cameraLean;
    v.baseFov = s.fov;
    v.setPeriodColour(s.periodColour); // handoff: (light) the period colour setting.
    this.model.viewBeak().visible = s.showBill; // handoff: (closeup) the first-person bill can be hidden.
  }

  /** The held controls for this step: every control action that is down sets the GullControls field of its name. */
  private controls(): GullControls {
    return this.input.controls(NO_CONTROLS);
  }

  // ------------------------------------------------------------------ the loop

  private readonly frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.lastFrame) / 1000;
    const dt = Math.max(0, Math.min(0.1, raw));
    this.lastFrame = now;
    this.pollPad();
    const screen = this.st.screen;
    const flying = screen === 'playing' && this.st.gate === 'flying';
    if (flying && !this.frozen) {
      // Game speed below 100% (an assist) takes fewer fixed steps per real second; each step is the same.
      const steps = this.clock.advance(dt, this.settings.gameSpeed);
      for (let i = 0; i < steps; i++) {
        this.snapPrev();
        this.missionView?.snapshot();
        this.step(DT);
      }
      // The sun and the sky move with the operation's clock.
      if (now - this.weatherT > 1000) {
        this.weatherT = now;
        this.view?.setWeather(this.sceneWeather());
      }
    } else if (!this.frozen && (screen === 'title' || screen === 'briefing' || screen === 'results')) {
      this.titleCamera(dt);
      if (this.skyDue === 1) this.giveSky();
      else if (this.skyDue > 1) this.skyDue--;
      // (loadtime) What was held back while the town was raised: a few milliseconds of it a frame, then the graphics side's.
      if (!pumpLater(BUILD_MS)) this.view?.warmLater();
      // (movers) The town's traffic goes about its business under the title too (a file starts it again from its plan).
      if (this.world?.movers.all.length && dt > 0) {
        this.world.movers.step(dt, { waterLevel: this.world.waterLevel });
        this.drawAlpha = 1;
      }
    }
    // Messages keep real time (a slow frame does not shorten a line's reading time by much), and stop with the game.
    if (flying) this.showMessages(Math.min(Math.max(raw, 0), 0.25));
    if (flying) this.stepPrint(Math.min(Math.max(raw, 0), 0.25));
    if (flying) this.stepOrders(Math.min(Math.max(raw, 0), 0.25));
    if (flying) this.stepSightings(Math.min(Math.max(raw, 0), 0.25));
    if (flying) this.stepMedals(Math.min(Math.max(raw, 0), 0.25));
    if (flying) this.stepScore(Math.min(Math.max(raw, 0), 0.25));
    this.watchPicture(Math.max(raw, 0), flying);
    if (this.scaleDue !== undefined) {
      this.view?.setDynamicScale(this.scaleDue);
      this.scaleDue = undefined;
      this.scaleTaken = true;
    }
    this.renderFrame(dt);
    this.afterDraw(now, raw * 1000);
    this.fpsAcc.n++;
    this.fpsAcc.t += raw;
    if (this.fpsAcc.t >= 1) {
      this.fpsAcc.fps = this.fpsAcc.n / this.fpsAcc.t;
      this.fpsAcc = { n: 0, t: 0, fps: this.fpsAcc.fps };
    }
  };

  private afterDraw(now: number, frameMs: number): void {
    if (this.st.screen !== 'playing' || this.st.gate !== 'flying') {
      this.dynRes.skipWindow(now);
      return;
    }
    // The frame that took a step is not counted: the resize is a one-off cost.
    if (this.scaleTaken) {
      this.scaleTaken = false;
      this.dynRes.skipWindow(performance.now());
      return;
    }
    const a = this.dynRes.frame(now, frameMs);
    if (a?.kind === 'scale') this.scaleDue = a.scale;
  }

  private snapPrev(): void {
    const g = this.mission?.gull;
    if (g) this.prev = { e: g.pos.e, n: g.pos.n, h: g.pos.h };
  }

  /** One fixed step of the game. */
  step(dt: number): void {
    const world = this.world;
    const m = this.mission;
    if (!world || !m) return;
    this.time += dt;
    world.waterLevel = this.waterLevel();
    const g = m.gull;
    const lookRate = 1.6 * dt;
    const ay = (this.arrows.has('ArrowRight') ? 1 : 0) - (this.arrows.has('ArrowLeft') ? 1 : 0);
    const ap = (this.arrows.has('ArrowUp') ? 1 : 0) - (this.arrows.has('ArrowDown') ? 1 : 0);
    if (ay || ap) g.look(ay * lookRate, ap * lookRate * (this.settings.invertY ? -1 : 1));
    // A stick, and the pointer's place in the trackpad profile, turn the view at a rate.
    const inv = this.settings.invertY ? -1 : 1;
    if (this.padLook.x || this.padLook.y) g.look(this.padLook.x * PAD_LOOK_RATE * dt, this.padLook.y * PAD_LOOK_RATE * 0.7 * dt * inv);
    if (this.touchLook.x || this.touchLook.y) g.look(this.touchLook.x * PAD_LOOK_RATE * dt, this.touchLook.y * PAD_LOOK_RATE * 0.7 * dt * inv);
    if (this.input.profile === 'trackpad' && this.pointer) {
      const t = trackpadSteer(this.pointer.x, this.pointer.y);
      if (t.yaw || t.pitch) g.look(t.yaw * dt, t.pitch * dt * inv);
    }
    const assists: Assists = { autoLand: this.settings.autoLand, stickyScout: this.settings.stickyScout };
    stickyScout(m, dt, assists);
    const wasAir = g.isAirborne();
    m.step(dt, assistControls(m, this.controls(), assists), this.input.isHeld('poop'));
    // The gate's view goes when the gull leaves its perch, or the player looks about or scouts.
    this.releaseGate(g);
    // A brake switched on (toggle) is switched off by the landing it was for.
    if (wasAir && !g.isAirborne()) this.input.unlatch('back');
    this.coach?.step(dt);
    this.drainEvents();
    this.noteLessons(m);
    if (m instanceof FreeFlight) this.stepSurvey(m);
    else if (m instanceof Mission7) this.stepDecode(m);
  }

  /** (U-4) When the file's lessons ended, on the mission's clock, for the plates' arrival (arrival.ts). */
  private noteLessons(m: Mission): void {
    if (m.lessonsSkipped) this.lessonsEndedAt = -Infinity;
    else if (m.inLessons()) this.hadLessons = true;
    else if (this.hadLessons && this.lessonsEndedAt === undefined) this.lessonsEndedAt = m.elapsed;
  }

  /** Free flight's survey: keep what is fixed, and hand over Mother's memorandum when one is due. */
  private stepSurvey(m: FreeFlight): void {
    m.pin = this.settings.surveyPin;
    m.ordersPin = this.settings.ordersPin;
    if (m.survey.count !== this.st.survey.fixed.length || m.survey.memos.length !== this.st.survey.memos.length) {
      const survey = m.survey.record();
      saveSurvey(survey);
      this.publish({ survey });
    }
    // handoff: (cove) What has been done in Bayard's Cove is kept as it is done.
    if (m.cove?.changed) {
      m.cove.changed = false;
      saveCove(m.cove.record());
    }
    const memo = m.takeMemo();
    if (memo) {
      this.publish({ surveyMemo: memo.id });
      this.pause('survey');
    }
    // (archive, D121) A file found in free flight is kept with the progress from the find on; asked for, it opens now.
    const found = m.takeFound();
    if (found) {
      const saved = withFound(this.st.saved, found);
      if (saved !== this.st.saved) {
        saveProgress(saved);
        this.publish({ saved });
      }
    }
    const open = m.takeOpen();
    if (open) setTimeout(() => this.openFound(open), 0);
  }

  /** (archive) Free flight is left for a found file's briefing (between frames: the step that asked has finished). */
  private openFound(id: string): void {
    if (!(this.mission instanceof FreeFlight)) return;
    this.wantCapture = false;
    if (document.pointerLockElement) document.exitPointerLock();
    this.audio.setPaused(false);
    this.messages.clear();
    this.publish({ gate: 'ready', paused: false, results: undefined, msg: this.messages.view, overlays: [], surveyMemo: undefined, decode: undefined, print: undefined, medal: undefined, runMedals: undefined, sighting: undefined, runBook: undefined });
    this.showBriefing(id);
  }

  /** File 7: when the mission wants its signal read, the sheet goes up over a paused game (nothing is on the clock). */
  private stepDecode(m: Mission7): void {
    const d = m.takeDecode();
    if (!d) return;
    this.publish({ decode: d.view() });
    this.pause('orders');
  }

  /** A move on the decode sheet: the wheel turned or set, a scrap chosen, Mother asked. The sheet shows the result. */
  decode(move: { turn: number } | { turnTo: number } | { set: true } | { choose: number } | { ask: true }): void {
    const m = this.mission;
    if (!(m instanceof Mission7) || !this.st.decode) return;
    const d = m.decoder;
    if ('turn' in move) d.turn(move.turn);
    else if ('turnTo' in move) d.turnTo(move.turnTo);
    else if ('set' in move) d.set();
    else if ('choose' in move) d.choose(move.choose);
    else d.ask();
    this.publish({ decode: d.view() });
  }

  /** The decode sheet is put away: the mission is told, and the game goes on. */
  closeDecode(): void {
    if (!this.st.decode) return;
    const m = this.mission;
    this.publish({ decode: undefined });
    if (m instanceof Mission7) m.decodeClosed();
    this.resume();
  }

  /** The survey's memorandum is read: back to flying, or on to the logbook. */
  closeMemo(then: 'fly' | 'logbook' = 'fly'): void {
    this.publish({ surveyMemo: undefined });
    if (then === 'fly') this.resume();
    else this.setPauseTab('survey');
  }

  private drainEvents(): void {
    const m = this.mission;
    if (!m) return;
    const ev = m.gull.events;
    if (ev.flap) {
      // (the lead, O-80) The first beats of a climb are heard; kept up, they sink under the air. The owner found the
      // sounds "repetative": a first-time player's gull beat its wings 1,202 times in five minutes of free flight
      // (333 a minute in the air), every beat at one level.
      const t = m.elapsed;
      this.flapRun = t - this.flapAt < FLAP_RUN_GAP_S && t >= this.flapAt ? this.flapRun + 1 : 0;
      this.flapAt = t;
      // handoff: (mixdown, O-127) and the beat is the work it is doing: slower, lower and nearer in a climb, light and quick on the level or down.
      const work = Math.max(-1, Math.min(1, m.gull.vel.h / 3));
      this.audio.play('flap', undefined, FLAP_DB + 2 * Math.max(0, work) - FLAP_SINK_DB * Math.min(1, this.flapRun / FLAP_SINK_BEATS), 1 - 0.1 * work + (Math.random() - 0.5) * 0.12);
    }
    if (ev.land) this.audio.play('land', undefined, -6);
    if (ev.splash) this.audio.play('splash', undefined, -4);
    if (ev.bonk) this.audio.play('bonk', undefined, -2);
    if (ev.skim) this.audio.play('skim', undefined, -6);
    if (ev.poop) this.audio.play('poop', undefined, -8);
    this.missionView?.gullEvents(ev, m.gull); // handoff: art. Dust, feathers, spray and rings for what the gull did this step.
    m.gull.events = { flap: false, land: false, splash: false, bonk: false, skim: false, poop: false };
    const batch = m.takeEvents();
    if (batch.length) {
      this.messages.now = m.elapsed;
      // A radio line is urgent, and said at once, when it comes with an alert (spotted, the ladder rising, the papers
      // dropped), or in the last two minutes of the mission's clock (the courier has asked for his bill).
      const urgent = momentIsUrgent(batch, m.deadlineLeft, m.completed, m.clockUrgentS);
      for (const e of batch) this.onMissionEvent(e, urgent);
    }
    this.noteObjectives(m);
    this.showMessages();
  }

  /**
   * A mission's event, sent to its place. What the mission says goes to the message bus, which gives each kind one
   * slot: radio, toast (the feed), and banner, which is an alert when it is a warning. Text is passed through
   * `tokenise`, so a key still named in old text is shown as its action's current binding.
   */
  private onMissionEvent(e: MissionEvent, urgent: boolean): void {
    switch (e.type) {
      case 'radio': {
        // The line's own priority, as the story wrote it ('urgent', 'normal', 'flavour'). A line that comes with an
        // alert, or in the last minutes of the clock, is heard at once unless it is only flavour.
        const said = this.worded(e.text);
        for (const id of actionsIn(said)) this.glassNamed.add(id);
        if (said) this.messages.radio(e.speaker, said, radioPriorityOf(e.priority, urgent), e.moot);
        break;
      }
      case 'toast':
        // "Done: …" is announced in the orders card (noteObjectives), not as a toast as well.
        if (e.tone === 'good' && e.text.startsWith('Done: ')) break;
        if (e.rung) this.messages.note('toast', e.text); // (landfall, O-128 1c) the ladder's plate says it
        else if (this.worded(e.text)) this.messages.toast(this.worded(e.text), e.tone);
        break;
      case 'banner':
        if (e.rung) this.messages.note('alert', e.text);
        else if (e.tone === 'bad' || e.tone === 'warn') this.messages.alert(e.text, e.tone, e.dur);
        else this.messages.banner(e.text, e.tone, e.dur);
        break;
      case 'sfx':
        this.audio.play(e.name, e.at, e.gain ?? 0, e.rate ?? 1);
        if (e.by) this.missionView?.say(e.by, RECIPES[e.name]?.len ?? 1); // (fauna2) whoever says it is seen to
        if (!e.at && (e.name === 'squawk' || e.name === 'long_call' || e.name === 'flock')) this.model.call(); // handoff: art. The gull is seen to give the call that is heard.
        break;
      case 'loop':
        this.audio.loop(e.name, e.on, e.gain ?? 0);
        break;
      case 'music':
        this.audio.music(e.name);
        break;
      case 'splat':
        this.missionView?.onEvent(e);
        break;
      case 'finished':
        this.onFinished(e.results);
        break;
      case 'print':
        // The file's moment is shown before any portrait still waiting: it has an hour, and they have not.
        if (e.print.stage) this.showQueue.unshift(e.print);
        else this.showQueue.push(e.print);
        break;
      case 'colourOff':
        // handoff: (lastfiles, D46) a story's turn is to be said: the colour goes first.
        this.messages.dropColour();
        break;
    }
  }

  /** The mission's words as this player's hands are told them: actions by name, and on the glass only what is on it. */
  private worded(text: string): string {
    const t = tokenise(text);
    return this.onGlass ? glassWords(t) : t;
  }

  /** The coach's prompt, in the words of the way the player flies (steerWords.ts, touch.ts). */
  private promptNow(): CoachPrompt | undefined {
    const p = this.coach?.prompt();
    if (!p) return undefined;
    const text = this.worded(steerWords(p.id, p.text, p.nudged, this.input.device === 'keys' ? this.input.profile : 'pad'));
    return text === p.text ? p : text ? { ...p, text, actions: actionsIn(text) } : undefined;
  }

  /** (glass) The buttons for this moment, told to the interface when they change. */
  private setGlass(m: Mission): void {
    if (!this.onGlass) return;
    const prompt = this.promptNow()?.text;
    for (const id of actionsIn(prompt ?? '')) this.glassNamed.add(id);
    if (contextButton(prompt).live) this.glassActAt = m.elapsed;
    const mode = m.gull.mode;
    const now = glassButtons({
      stance: mode === Mode.Ground ? 'feet' : mode === Mode.Water ? 'afloat' : 'air',
      prompt,
      named: this.glassNamed,
      schooled: schooled(m),
      since: m.elapsed - this.glassActAt,
    });
    if (JSON.stringify(now) !== JSON.stringify(this.st.glass)) this.publish({ glass: now });
  }

  /** Announce changes of orders: an objective done or failed, and a new one to act on. */
  private noteObjectives(m: Mission): void {
    for (const o of m.objectives) {
      const was = this.objSeen.get(o.id);
      if (was === o.state) continue;
      this.objSeen.set(o.id, o.state);
      if (was === undefined) continue;
      if (o.state === 'done') this.messages.objective(tokenise(o.text), 'done');
      else if (o.state === 'failed') this.messages.objective(tokenise(o.text), 'failed');
      if (o.state === 'done' || o.state === 'failed') this.billUntil = Math.max(this.billUntil, m.elapsed + BILL_CHANGE_S);
    }
    // The order to act on: what is in the bill first (Mission.currentOrder), then the orders as listed.
    const cur = m.currentOrder();
    const id = cur?.id ?? '';
    if (id !== this.orderId) {
      this.orderId = id;
      if (cur) this.messages.objective(tokenise(cur.text), 'new');
      // The whole bill for a few seconds when the order in hand changes (on the mission's clock, not the note's).
      if (m.running) this.billUntil = Math.max(this.billUntil, m.elapsed + BILL_CHANGE_S);
    }
  }

  // ------------------------------------------------------------------ drawing

  /** handoff: (portrait) How the ground lies under the gull's feet (rad); a step or an edge is no slope. */
  private lieOf(world: World, p: GullPose): { ahead: number; aside: number } {
    const [s, c] = [Math.sin(p.yaw) * 0.3, Math.cos(p.yaw) * 0.3];
    const h = world.footAt(p.e, p.n);
    const fall = (e: number, n: number): number => {
      const [a, b] = [world.footAt(p.e + e, p.n + n), world.footAt(p.e - e, p.n - n)];
      return Math.abs(a - h) > 0.3 || Math.abs(b - h) > 0.3 || (a - h) * (h - b) < 0 ? 0 : Math.atan2(a - b, 0.6);
    };
    this.lie.ahead += (fall(s, c) - this.lie.ahead) * 0.2;
    this.lie.aside += (-fall(c, -s) - this.lie.aside) * 0.2;
    return this.lie;
  }
  private readonly lie = { ahead: 0, aside: 0 };

  /**
   * handoff: (portrait) Whether the sun is on the gull (a ray towards it, a few times a second: light through its wing cannot ask the
   * shadow map) and whether the river is under it.
   */
  private lightGull(world: World, p: GullPose, wl: number): void {
    if (this.sunLook-- > 0) return;
    this.sunLook = 9;
    const d = this.view!.sunAt;
    const from = { e: p.e + d.x, n: p.n - d.z, h: p.h + d.y };
    const lit = d.y > 0 && !world.raycast(from, { e: p.e + d.x * 50, n: p.n - d.z * 50, h: p.h + d.y * 50 });
    this.model.setLight(lit, world.cellTop(p.e, p.n) < wl + 0.05);
  }
  private sunLook = 0;

  private pose(alpha: number): GullPose {
    const g = this.mission!.gull;
    const p = this.prev;
    const lerp = (a: number, b: number) => a + (b - a) * alpha;
    return {
      e: lerp(p.e, g.pos.e),
      n: lerp(p.n, g.pos.n),
      h: lerp(p.h, g.pos.h),
      // The view turns with the latest mouse movement, not a step behind it.
      yaw: g.yaw,
      pitch: g.pitch,
      speed: g.speed(),
      yawRate: g.yawRate,
      roll: g.roll,
      airborne: g.isAirborne(),
      scouting: g.scouting,
      walking: g.mode === Mode.Ground && Math.hypot(g.vel.e, g.vel.n) > 0.3,
      tumbling: g.mode === Mode.Tumble,
      afloat: g.mode === Mode.Water, // handoff: (water2) the water draws the swimming gull's meniscus and rings (gullScene.ts)
      wide: this.mission!.allies.some((a) => a.state === AllyState.Follow),
      // The first Ready gate of a file, before anything has run: its own view of the gull and the town, if it has one.
      // With `hold`, it stays into the first second, until the gull is off or the player looks about.
      gate: this.mission!.gateView && ((!this.started && this.st.gate === 'ready') || this.releaseGate(g)) ? this.mission!.gateView : undefined,
      // (review 8, Y-4) A view held where the chase has no room behind her (File 8's table), unless she is scouting.
      close: g.scouting ? undefined : this.mission!.closeView(),
      // (ninth, Z-23) The resting camera to one side, clear of what stands behind her perch (File 7's mast).
      aside: g.scouting ? 0 : this.mission!.restAside(),
      // The times it has turned to what a perch is for: the view follows (gullScene.ts).
      faced: g.faced,
      turnTo: g.turningTo, // (leads)
      // handoff: m4. The room the gull is in (a submarine's compartment): the chase camera stays inside it.
      room: (() => {
        const w = this.world;
        const r = w && w.rooms.length ? w.roomAt(g.pos.e, g.pos.n, g.pos.h, 0.05) : undefined;
        return r?.view ? r : undefined;
      })(),
    };
  }

  /**
   * Whether a point is inside one of the mission's solids near the gull (within the chase camera's longest reach): the
   * camera keeps out of a stand's canopy or a wheelhouse. Undefined when there are none near.
   */
  private solidsNear(solids: readonly Solid[], at: { e: number; n: number }): ((e: number, n: number, h: number) => boolean) | undefined {
    const near = solids.filter((s) => Math.hypot(s.e - at.e, s.n - at.n) - (s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hy)) < 42);
    if (!near.length) return undefined;
    return (e, n, h) => near.some((s) => h >= s.h0 && h <= s.h1 && insideSolid2d(s, e, n));
  }

  /**
   * (nearlens) What the chase camera may read of the world about the gull: the tops of the scenery and the solids its
   * boom keeps out of (the street's people are not walls to it: they were, and it leapt at each one), and for the last
   * word on where the lens stands (src/gull/view/nearLens.ts) the open air about it and the people, the file's and the
   * street's.
   */
  private cameraWorld(pose: GullPose): Pick<GullSceneEnv, 'groundAt' | 'solidAt' | 'lens'> {
    const world = this.world!;
    const m = this.mission;
    const scenery = world.sceneryNear(pose.e, pose.n, 42);
    const bodies: Body[] = [];
    const body = (e: number, n: number, h: number, top: number) => {
      if (Math.hypot(e - pose.e, n - pose.n) < LENS_REACH) bodies.push({ e, n, h, top });
    };
    for (const g of m?.guards ?? []) body(g.pos.e, g.pos.n, g.pos.h, g.pos.h + PERSON_TALL);
    for (const n of m?.npcs ?? []) body(n.pos.e, n.pos.n, n.pos.h, n.pos.h + PERSON_TALL);
    const hard = scenery.filter((s) => {
      if (!isAlive(s)) return true;
      body(s.e, s.n, s.h0, s.h1);
      return false;
    });
    const all = [...world.solids, ...hard];
    const near = [...all, ...world.postsNear(pose.e, pose.n, LENS_REACH)].filter((s) => Math.hypot(s.e - pose.e, s.n - pose.n) - (s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hy)) < LENS_REACH);
    return {
      groundAt: (e, n) => world.cellTop(e, n),
      solidAt: this.solidsNear(all, pose),
      lens: { bodies, open: (p, margin) => openAir(world, near, p, margin) },
    };
  }

  renderFrame(dt: number): void {
    if (this.frozen) this.flushBuilds(); // (loadtime) a picture is never taken of a plain stand-in
    const v = this.view;
    const world = this.world;
    if (!v || !world) return;
    const m = this.mission;
    const env = this.conditions?.env;
    const t = this.time;
    const wl = world.waterLevel;
    // Everything placed this frame measures from this frame's water (F-10: the first frame of a file at another tide).
    v.setWaterLevel(wl);
    const playing = this.st.screen === 'playing';
    let pose: GullPose | undefined;
    // Between the last two steps, by how far the frame clock is into the next one. When something else is stepping the
    // game (tests and screenshot scripts set `frozen`), draw the latest state as it is.
    const alpha = this.frozen ? 1 : Math.min(1, this.clock.acc / DT);
    this.drawAlpha = alpha; // (movers) the traffic is drawn between the same two steps as the gull
    this.model.root.visible = (!!m && !(playing && this.st.camera === 'first')) || (!m && !!this.titleGull && this.st.screen === 'title');
    this.model.still = this.settings.reducedMotion; // handoff: (portrait) no blink under reduced motion
    if (!m && this.titleGull && this.st.screen === 'title') {
      const tg = this.titleGull;
      this.model.setLight(true, true);
      this.model.watch(undefined);
      this.model.setGround(Number.NaN);
      // Gliding, with a slow beat now and then (none under reduced motion).
      const beat = !this.settings.reducedMotion && this.titleT % 9 < 1.2;
      this.model.pose(v.toScene(tg.e, tg.n, tg.h), tg.yaw, -0.04, { time: this.titleT, airborne: true, flapPhase: this.titleT * 2.6, flapping: beat, beatDepth: 1, braking: false, diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: false, yawRate: -0.025, speed: 6 }, dt);
    }
    this.model.watch(m?.gull); // handoff: art. The model reads what `pose` is not given from the gull itself (look pitch, and roll, call and eating when they exist).
    this.dropRing.visible = false;
    this.dropOnTarget = false;
    this.dropHint = false;
    if (!m) {
      // (enrich3) Nothing in play: the additions as they were made, nothing of the last file's taken.
      this.dart?.additions?.play(undefined, v.camera.position);
      if (this.additionsView) this.additionsView.mesh.visible = false;
    }
    if (m) {
      const g = m.gull;
      pose = this.pose(alpha);
      const grounded = g.mode === Mode.Ground;
      const floating = g.mode === Mode.Water;
      const at = v.toScene(pose.e, pose.n, grounded ? pose.h - 0.13 : floating ? wl + 0.06 : pose.h);
      const flatSpeed = Math.hypot(g.vel.e, g.vel.n);
      // The surface under the gull, for its soft contact shadow (roof, ground or water, in the scene's frame).
      this.model.setGround(Math.max(world.cellTop(pose.e, pose.n), wl) - wl);
      this.lightGull(world, pose, wl);
      const lie = grounded ? this.lieOf(world, pose) : LEVEL; // handoff: (portrait) the soles lie on the ground's slope
      this.model.pose(at, pose.yaw, g.mode === Mode.Air ? Math.atan2(g.flyDir.h, Math.hypot(g.flyDir.e, g.flyDir.n)) : 0, { time: t, airborne: g.isAirborne(), flapPhase: g.flapPhase, flapping: g.wingbeat, beatDepth: g.beatDepth * (this.settings.reducedMotion ? 0.6 : 1), braking: g.braking, diving: g.diving, tumbling: g.mode === Mode.Tumble, walk: grounded ? Math.min(1, flatSpeed / 2.4) : 0, walkPhase: g.walkPhase, floating, yawRate: g.yawRate, speed: g.speed(), slopeAhead: lie.ahead, slopeAside: lie.aside }, dt);
      // handoff: m6. A file after dark says how dark it is: the lamps and lit windows follow.
      if (this.missionView) this.missionView.lampLight = m.darkness() ?? 0;
      v.lampLight = m.darkness() ?? 0; // handoff: (light) lit windows and ships' lights follow the operation's dark too.
      // handoff: (parade) File 2's Wing's box goes with the drop marker.
      // handoff: (lastfiles, V-9) File 2's help after four passes without a strike: the ring whatever the setting.
      const dropHelp = m.dropHelp();
      if (this.missionView) this.missionView.showWingBox = playing && (this.settings.dropMarker || dropHelp);
      this.missionView?.sync(dt, v.camera, alpha, { pos: this.model.billPosition(), yaw: pose.yaw });
      this.jetsView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), m.lightsUp(), dt, m.jets.puffs, m.elapsed, this.settings.reducedMotion, m.world.windSpec); // handoff: (jets); (look3) the wind carries the exhaust
      this.gunneryView?.sync(m.garrison.shots, m.elapsed, (e, n, h, out) => v.toScene(e, n, h, out), this.settings.reducedMotion, m.world.windSpec); // (the lead, O-30)
      // (enrich3) The additions at the play's own moment: what moves, and what has been taken.
      const spec = m.world.windSpec;
      const down = (((spec?.fromDeg ?? 225) + 180) * Math.PI) / 180;
      const still = this.settings.reducedMotion;
      this.dart?.additions?.play({ t: m.elapsed, still, away: (id) => m.additions.away(id), takenAt: (id) => m.additions.takenAt(id) }, v.camera.position);
      this.additionsView?.sync(m.elapsed, still, { e: Math.sin(down) * (spec?.speed ?? 0), n: Math.cos(down) * (spec?.speed ?? 0) }, v.camera.position);
      this.helisView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), m.lightsUp(), m.elapsed, this.settings.reducedMotion, { level: m.world.waterLevel, over: (e, n) => m.world.surfaceAt(e, n).water }); // (helicopters)
      this.samView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), m.sam.bursts, m.elapsed, m.world.movers.t, this.settings.reducedMotion, m.world.windSpec); // (the lead, O-74)
      this.floatsView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), m.world.waterLevel, m.lightsUp(), m.elapsed, this.settings.reducedMotion); // handoff: (floats)
      if (this.steamerView) {
        // (the lead, O-38) The paddle steamer's smoke goes down the wind: the wind's `fromDeg` is where it blows from.
        const ws = m.world.windSpec;
        const wr = (((ws?.fromDeg ?? 225) + 180) * Math.PI) / 180;
        const wv = ws?.speed ?? 0;
        this.steamerView.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), m.elapsed, this.settings.reducedMotion, { e: Math.sin(wr) * wv, n: Math.cos(wr) * wv });
      }
      this.townAir?.sync({ t: m.elapsed, still, wind: { x: Math.sin(down) * (spec?.speed ?? 0), z: -Math.cos(down) * (spec?.speed ?? 0) }, wet: PATINA.uWet.value, level: wl, eye: v.camera.position }, m.world.movers.driver('road')?.movers ?? NO_MOVERS, m.world.movers.driver('garrison')?.movers[0]); // handoff: (trifles)
      if (this.trainsView && spec) this.trainsView.blow.set(Math.sin(down) * spec.speed * 0.35, 0, -Math.cos(down) * spec.speed * 0.35); // handoff: (trifles) an engine's exhaust goes down the wind
      if (this.trainsView) this.goodsView?.blow.copy(this.trainsView.blow); // handoff: (goods)
      this.goodsView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), m.darkness() ?? 0, dt, v.camera.position); // handoff: (goods)
      this.trainsView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), m.darkness() ?? 0, dt, v.camera.position); // handoff: (trains) (craft3: the eye, for the insides near to)
      if (playing && (this.settings.dropMarker || dropHelp)) {
        const pred = m.dropPrediction();
        // The plain ring (where a drop would land) only in flight, with something to drop, from 3 m or more: on a perch or
        // on the water it lay at the gull's feet and said nothing (review 1210, the pale rings). ON TARGET always shows.
        // (Nor in File 1's lessons: a drop is not one of them, and the first flight has enough to read.)
        // handoff: (firstweek) a file where nothing is for hitting shows no drop ring (Mission.dropMatters).
        const worth = pred && (pred.onTarget || (m.dropMatters() && !m.inLessons() && g.isAirborne() && g.payload > 0 && g.pos.h - pred.point.h >= 3));
        if (pred && worth) {
          v.toScene(pred.point.e, pred.point.n, pred.point.h + 0.05, this.dropRing.position);
          const d = Math.hypot(pred.point.e - g.pos.e, pred.point.n - g.pos.n, pred.point.h - g.pos.h);
          this.dropRing.scale.setScalar(Math.max(1, d / 12));
          this.dropRing.visible = true;
          this.dropOnTarget = pred.onTarget;
          // The ring says what it is for the first few seconds it is in the picture in a file (review 1210: pale rings,
          // unexplained). Only while the ring itself is in the picture and clear of the radio's plate at the foot of
          // it: a label at the screen's edge, or beside a ring that is under a plate, names nothing.
          if (m.elapsed - this.dropRingSeen > DROP_HINT_AGAIN_S) this.dropHintShown = Math.min(this.dropHintShown, DROP_HINT_S - DROP_HINT_AGAIN);
          this.dropRingSeen = m.elapsed;
          const s = pred.onTarget || (this.dropHintShown >= DROP_HINT_S && !dropHelp) ? undefined : v.screenOf(pred.point.e, pred.point.n, pred.point.h);
          if (s && !s.behind && Math.abs(s.x) < 0.9 && s.y < 0.9 && s.y > -0.62) {
            if (this.dropHintLast >= 0) this.dropHintShown += Math.max(0, Math.min(0.25, m.elapsed - this.dropHintLast));
            this.dropHintLast = m.elapsed;
            this.dropHint = true;
          } else this.dropHintLast = -1;
          (this.dropRing.material as THREE.MeshBasicMaterial).color.set(pred.onTarget ? 0xff5040 : 0xffffff);
        }
      }
      // handoff: (sound) the wind and the rush of air are the soundscape's beds now (sound/driver.ts), not setWind.
    }
    if (!m) this.goodsView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), 0, dt, v.camera.position); // handoff: (goods)
    if (!m) this.trainsView?.sync(alpha, (e, n, h, out) => v.toScene(e, n, h, out), 0, dt, v.camera.position); // handoff: (trains) under the title too
    // (the lead, O-67) The Old Battery's gun stands as File 8 has it: put out of true by the gull, squared by Pichugin.
    // handoff: (interiors) and its rooms have the hour's light at their ports; File 8 begins in one.
    if (this.dart?.batteryInside) {
      traverseGun(this.dart.batteryInside, m instanceof Mission8 ? m.gunTurn : 0);
      lightBattery(this.dart.batteryInside, this.dart.daylight, v.camera.position, m instanceof Mission8);
    }
    this.sound.step(playing ? m : undefined, dt, this.st.screen === 'results' || this.st.screen === 'briefing' ? this.st.screen : 'title'); // handoff: (sound)
    const cam = v.camera.position;
    // (soundstage) The ear: between the camera's eye and the gull, facing as the picture does, and never banked (sound/stage/ear.ts).
    const look = v.camera.getWorldDirection(this.lookDir);
    this.audio.ear = earOf({ e: cam.x, n: -cam.z, h: cam.y + wl }, { e: look.x, n: -look.z, h: look.y }, m ? pose : undefined, this.audio.ear.yaw);
    // handoff: (parade2) File 2's music is its band's: the brass is fuller near it (within 20 m) and half as loud 150 m off.
    const bandAt = m?.musicSource();
    const band = playing ? bandAt : undefined;
    // handoff: (parade2) the town turns out for File 2, behind its rope, and stirs when the parade breaks.
    const occ = m?.occasion();
    this.dart?.setOccasion(occ ? m!.id : undefined, occ?.stirred);
    this.audio.setMusicSource(band ? 1 - Math.min(1, Math.max(0, (Math.hypot(band.e - cam.x, band.n + cam.z) - 20) / 130)) : undefined, bandAt);
    // (the lead, O-43) The garrison's folk ensemble on the bandstand, in the files it plays in: whole within
    // BAND.full m, gone at BAND.earshot.
    const folk = playing && m && folkBandIn(m.id) ? 1 - Math.min(1, Math.max(0, (Math.hypot(BAND.at[0] - cam.x, BAND.at[1] + cam.z) - BAND.full) / (BAND.earshot - BAND.full))) : 0;
    this.audio.setFolkBand(folk, { e: BAND.at[0], n: BAND.at[1], h: BAND.floor + 1.3 });
    // (score67) the wirelesses about the harbour (sound/scoreWatch.ts), by the nearest of them.
    const set = playing && m ? wirelessAt({ e: cam.x, n: -cam.z, h: cam.y + wl }, pose?.yaw ?? 0, folkBandIn(m.id)) : undefined;
    this.audio.setWireless(set?.near ?? 0, set?.pan ?? 0, set?.at);
    // (the lead, O-82) The five on the bandstand play by the tune's own beat: the clock the music is on, or with no
    // sound running the frame's (the tune is then only seen). Out of play they keep the pose they had.
    if (playing && m && folkBandIn(m.id)) this.dart?.streetLife?.setBandMoment(folkMoment(this.audio.musicClock() ?? t));
    const wind = env?.wind(t, pose?.n ?? 260, pose?.e ?? -300);
    const dart = this.dart;
    let windFromDir = wind ? Math.atan2(-wind.e, -wind.n) : (235 * Math.PI) / 180;
    let windSpeed = wind ? Math.hypot(wind.n, wind.e) : 4.6;
    let windAt = env ? (n: number, e: number) => env.wind(t, n, e) : undefined;
    // In an operation the scene shows the air the gull flies in: flags stream in its gusts and lulls, the water
    // roughens where a gust is coming (its cat's paws), so a gust can be seen upwind before it arrives.
    const spec = m ? world.windSpec : undefined;
    if (m && spec) {
      windFromDir = (spec.fromDeg * Math.PI) / 180;
      windSpeed = spec.speed;
      const flagH = wl + 8;
      windAt = (n: number, e: number) => {
        const a = world.wind(e, n, flagH);
        return { n: a.n, e: a.e };
      };
      const now = performance.now();
      if (now - this.puffsAt > 250) {
        this.puffsAt = now;
        this.puffs = gustPatches(world, { e: pose?.e ?? 0, n: pose?.n ?? 0 });
      }
    } else this.puffs = [];
    this.takeDue(v);
    v.render(playing ? pose : undefined, {
      time: t,
      frameDt: dt,
      waterLevel: wl,
      windFromDir,
      windSpeed,
      windAt,
      puffs: this.puffs,
      tideRate: env?.waterLevel ? (env.waterLevel(t + 60) - env.waterLevel(t - 60)) / 120 : undefined, // handoff: (water) the drawn stream follows the tide
      sea: env?.seaState ? (n, e) => env.seaState!(t, n, e) : undefined,
      // (nearlens) What the chase camera keeps clear of: the scenery, the solids near her (a car, a hull) and the people.
      ...(pose ? this.cameraWorld(pose) : { groundAt: (e: number, n: number) => world.cellTop(e, n) }),
      dart: dart ? { waterLevel: wl, epochMs: this.epochMs(), sunEpochMs: this.sunEpochMs(), stream: (n, e) => env?.current(t, n, e) ?? { n: 0, e: 0 }, windFromDir, windSpeed, windAt, showLabels: false, hideVessels: m?.hiddenVessels, vessels: this.world?.movers.driver<RiverMovers>('river')?.drawnStates(this.drawAlpha), mooredPose: (b) => this.world?.movers.driver<MooringMovers>('moorings')?.drawnAt(b.e, b.n, this.drawAlpha) } : undefined,
    });
    if (m && playing) this.placeAnchors(m, alpha);
    const now = performance.now();
    if (m && playing && now - this.publishT > 100) {
      this.publishT = now;
      this.publishHud(m);
    }
  }

  // ------------------------------------------------------------------ the file's photographs

  /**
   * Take the next print waiting, if this is a moment that costs no play: the Ready gate before anything runs (the slip
   * is up), the end sheets, or a print due on screen that the gate did not have time for (that one costs a frame).
   * Called just before the frame's own drawing, which covers the corner the print was drawn in.
   */
  private takeDue(v: GullScene): void {
    const st = this.st;
    if (st.screen === 'playing' && st.gate === 'ready' && !this.started) this.gateFrames++;
    if (this.developing) {
      this.collectPrint();
      return;
    }
    if (!this.toTake.length || performance.now() < this.printNotBefore) return;
    const during = st.screen === 'results' ? 'end' : st.screen === 'playing' && st.gate === 'ready' && !this.started ? 'gate' : this.printNow ? 'play' : '';
    if (during === 'gate' && this.gateFrames < GATE_FRAMES) return;
    if (!during) return;
    const due = this.toTake.shift()!;
    // (ninth, Z-19) Not taken at the gate: its subject may have moved since (Captain Chaikin had put to sea).
    const p = during !== 'gate' && this.photographer && this.photographer.m === this.mission ? this.photographer.asNow(due) : due;
    this.printNow = false;
    const hide: THREE.Object3D[] = [this.dropRing, ...(this.missionView?.printHidden() ?? [])];
    if (!p.shot.gull) hide.push(this.model.root);
    const pend = this.shoot(v, p, hide);
    if (!pend) {
      this.publishPrint(p, undefined);
      return;
    }
    this.developing = { p, pend, during, t0: performance.now(), frames: 0 };
  }

  /** Take it, with everyone stood where a posed print wants them for that one draw (MissionView.stage). */
  private shoot(v: GullScene, p: Print, hide: readonly THREE.Object3D[]): PrintPending | undefined {
    const back = p.stage && this.missionView?.stage(p.stage, p.shot.eye);
    try {
      return v.takePrint(p.shot, hide);
    } finally {
      back?.();
    }
  }

  /** A print on its way back from the card: develop it once it is there (a frame or a few later; nothing waits for it). */
  private collectPrint(): void {
    const d = this.developing!;
    d.frames++;
    const pixels = d.pend.poll();
    if (!pixels) {
      // A card that never answers (or a lost context): the print goes to the file undeveloped.
      if (d.frames > 600) {
        d.pend.drop();
        this.developing = undefined;
        this.publishPrint(d.p, undefined);
      }
      return;
    }
    this.developing = undefined;
    const t0 = performance.now();
    const url = develop(pixels, d.pend.w, d.pend.h);
    this.printLog.push({ id: d.p.id, ms: d.pend.ms, developMs: performance.now() - t0, waitMs: t0 - d.t0, frames: d.frames, calls: d.pend.calls, triangles: d.pend.triangles, bytes: url?.length ?? 0, during: d.during });
    this.publishPrint(d.p, url);
  }

  private publishPrint(p: Print, url: string | undefined): void {
    const taken: TakenPrint = { id: p.id, file: p.file, kind: p.kind, caption: p.caption, line: p.line, url };
    this.publish({ prints: [...this.st.prints.filter((q) => q.id !== p.id), taken] });
    // Spread the work: one print every half second at most.
    this.printNotBefore = performance.now() + 500;
  }

  /**
   * The print in play: one at a time, for PRINT_S, and only when the screen is quiet: not while an alert or a banner
   * is up or anyone is noticing the gull (it waits for them), and never in File 1's lessons (the mission never asks
   * then). It never stops the game or takes the camera.
   */
  private stepPrint(dt: number): void {
    if (this.printHold) return;
    // On a short screen (640×360) the left column reaches the radio and the prompt at the foot: a print waits for them
    // to clear, and gives way to a new one (it is in the file all the same).
    const footBusy = typeof window !== 'undefined' && window.innerHeight < 520 && (!!this.st.msg.radio || !!this.st.msg.prompt);
    // Not over an alert (any rung of the ladder), a banner or stamp, or anyone noticing the gull: a print that is up
    // when one of them comes gives way to it.
    const h = this.st.hud;
    // (farewell) An alert is a rung above the one the file stands on: File 6 stands on "searching" all night, and no
    // print had ever come up in it. Nor at the climax, when the HUD puts prints away (the 4 s ran out unseen).
    const standing = this.mission?.alert.standingLevel ?? 0;
    const busy = footBusy || !!this.st.msg.stamp || h.noticers.length > 0 || h.alert.level > standing || (!!h.climax && !this.settings.fullHud);
    if (this.st.print) {
      this.printLeft -= dt;
      if (this.printLeft <= 0 || busy) this.publish({ print: undefined });
      return;
    }
    const next = this.showQueue[0];
    const m = this.mission;
    if (!next || !m) return;
    if (busy || m.inLessons()) return;
    const taken = this.st.prints.find((q) => q.id === next.id);
    if (!taken) {
      if (this.developing?.p.id !== next.id && !this.toTake.some((q) => q.id === next.id)) this.toTake.unshift(next);
      this.printNow = true;
      this.printNotBefore = 0;
      return;
    }
    this.showQueue.shift();
    this.printLeft = PRINT_S;
    this.publish({ print: { ...taken, caption: next.caption, line: next.line } });
  }

  /** (medals) Enter awards on the case and keep it; each new one or raised goes into the queue to be shown in play. */
  private enterMedals(got: Award[], op: string): void {
    if (!got.length) return;
    const { next, fresh } = enterAwards(this.st.medals, got, op);
    if (!fresh.length) return;
    saveMedals(next);
    this.publish({ medals: next });
    for (const a of fresh) this.medalQueue.push({ id: a.id, cls: a.cls });
  }

  /**
   * (score67) A file's turn and a place of free flight have a few bars of their own (sound/scoreWatch.ts), in the quiet
   * an award waits for: never over a lesson, a warning, a turn still to be said, or trouble.
   */
  private stepScore(dt: number): void {
    const m = this.mission;
    if (!m) return;
    if (this.scoreWatch?.m !== m) this.scoreWatch = { m, w: new ScoreWatch() };
    const quiet = m.running && !m.completed && !m.inLessons() && this.st.msg.prompt?.kind !== 'lesson' && !m.jets.cue() && !m.helis.cue() && !m.sam.cue() && !m.floats.cue() && !m.garrison.cue() && !m.turnWaiting() && m.alert.level === 0;
    this.scoreWatch.w.step(
      dt,
      { file: m.id, done: (o) => m.objectiveState(o) === 'done', place: this.st.hud.place?.id, dark: (m.darkness() ?? 0) > 0.3, quiet },
      (cue) => this.audio.entry(cue),
      () => this.audio.giveWay(),
    );
  }

  /** (score67) The credits have their music while they are read at the title; the theme comes back after a rest. */
  creditsShown(on: boolean): void {
    if (this.st.screen !== 'title') return;
    if (on) this.audio.music('credits');
    else this.audio.music(titleFor(this.st.saved.done), 30);
  }

  /**
   * (medals, O-64) An award in play: taken from the watch as it is earned, then shown one at a time for MEDAL_S, with a
   * small sound, when the screen allows: never over a lesson or its prompt, the jets' or a helicopter's warning, a
   * story's turn waiting to be said, a print, or an alert or banner. One on show gives way to any of them, and comes
   * back whole when they have gone. The radio is not used (it has its rule).
   */
  private stepMedals(dt: number): void {
    const m = this.mission;
    const w = this.medalWatch;
    if (!m || !w || w.m !== m) return;
    this.enterMedals(w.take(), m.id);
    const busy = m.inLessons() || this.st.msg.prompt?.kind === 'lesson' || !!m.jets.cue() || !!m.helis.cue() || !!m.sam.cue() || !!m.floats.cue() || m.turnWaiting() || !!this.st.print || !!this.st.msg.stamp;
    if (this.st.medal) {
      this.medalLeft -= dt;
      if (busy && this.medalLeft > 0) this.medalQueue.unshift(this.st.medal);
      if (busy || this.medalLeft <= 0) this.publish({ medal: undefined });
      return;
    }
    if (busy || this.st.orderUp) return;
    // (secondlook) The Field Glasses are for the creature just entered: its plate comes first. Put up over it, the award was for nothing just done.
    // (the lead) Another award behind them goes up meanwhile (papers.ts, awardNext), or the two plates wait for each other.
    const at = awardNext(this.medalQueue, !!this.st.sighting || this.sightingQueue.length > 0);
    const next = at < 0 ? undefined : this.medalQueue.splice(at, 1)[0];
    if (!next) return;
    this.medalLeft = MEDAL_S;
    this.audio.play('medal', undefined, -4);
    this.publish({ medal: next });
  }

  /** (badges) Keep what the spotter has entered; what is new of it. */
  private enterBook(w: FieldWatch): Found[] {
    if (!w.changed) return [];
    const fresh = w.take();
    saveBook(w.book);
    this.publish({ book: w.book });
    return fresh;
  }

  /**
   * (badges, O-114) A sighting in play: a badge has a plate of its own and waits for one; the common finds since the last
   * plate share one, and are not shown once they are old news. Never beside an award, and never over anything an award
   * waits for, nor at the moment that matters, nor while the plates are coming in after the lessons.
   */
  private stepSightings(dt: number): void {
    const m = this.mission;
    const w = this.fieldWatch;
    if (!m || !w || w.m !== m) return;
    for (const f of this.enterBook(w)) this.sightingQueue.push({ f, at: m.elapsed });
    const h = this.st.hud;
    const busy = m.inLessons() || this.st.msg.prompt?.kind === 'lesson' || !!h.arriving || !!h.climax || !!m.jets.cue() || !!m.helis.cue() || !!m.sam.cue() || !!m.floats.cue() || m.turnWaiting() || !!this.st.print || !!this.st.msg.stamp || awardsHold(!!this.st.medal, this.medalQueue);
    const up = this.st.sighting;
    if (up) {
      this.sightingLeft -= dt;
      if (busy && this.sightingLeft > 0 && isBadge(up[0]!)) this.sightingQueue.unshift({ f: up[0]!, at: m.elapsed });
      if (busy || this.sightingLeft <= 0) {
        this.sightingGap = SIGHTING_GAP_S;
        this.publish({ sighting: undefined });
      }
      return;
    }
    this.sightingGap -= dt;
    const plated = sightingsPlated(this.st.operation, this.st.saved.done);
    const q = this.sightingQueue.filter((x) => isBadge(x.f) || (plated && m.elapsed - x.at < SIGHTING_STALE_S));
    this.sightingQueue = q;
    if (busy || !q.length || this.st.orderUp) return;
    const badge = q.findIndex((x) => isBadge(x.f));
    if (badge < 0 && this.sightingGap > 0) return;
    const show = badge >= 0 ? q.splice(badge, 1) : q.splice(0);
    this.sightingLeft = SIGHTING_S;
    // handoff: (score67) a badge has a figure of its own, and a common find a page turned, seldom.
    if (badge >= 0) {
      if (!this.audio.figure('badge', -3)) this.audio.play('medal', undefined, -8);
    } else this.audio.figure('book', -5);
    this.publish({ sighting: show.map((x) => x.f) });
  }

  setAnchor(id: string, el: HTMLElement | null): void {
    if (el) this.anchors.set(id, el);
    else this.anchors.delete(id);
  }

  /** The fixed HUD boxes as they are on screen now (CSS pixels from the picture's top left). */
  private measureHud(): Box[] {
    const root = this.root;
    const canvas = this.view?.renderer.domElement;
    if (!root || !canvas) return [];
    const origin = canvas.getBoundingClientRect();
    const out: Box[] = [];
    for (const el of root.querySelectorAll<HTMLElement>('[data-hud]')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push({ x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height });
    }
    return out;
  }

  /**
   * Whether a bark's bubble may be drawn (fresh-eyes review, rank 15): the speaker within BUBBLE_NEAR of the gull, his
   * head on screen, and nothing solid between the camera and it. Otherwise a line floats over a roof with nobody under
   * it. His label (name, ! or ?) is not affected, nor the radio.
   */
  private canSeeSpeaker(d: number, head: V3 | undefined): boolean {
    const v = this.view;
    const world = this.world;
    if (!head || !v || !world || d > BUBBLE_NEAR) return false;
    const s = v.screenOf(head.e, head.n, head.h);
    if (s.behind || Math.abs(s.x) > 1 || Math.abs(s.y) > 1) return false;
    const c = v.camera.position;
    return world.lineOfSight({ e: c.x, n: -c.z, h: c.y + world.waterLevel }, head);
  }

  /**
   * Pin each registered label to its place in the world, every frame (React draws their contents ten times a second),
   * clear of the fixed HUD and of each other (labels.ts): the drop marker's label first, then people, nearest first.
   * A label with nowhere near to go is hidden for the frame.
   */
  private placeAnchors(m: Mission, alpha: number): void {
    const v = this.view!;
    const mv = this.missionView;
    const view = { w: v.renderer.domElement.clientWidth, h: v.renderer.domElement.clientHeight };
    const now = performance.now();
    if (now - this.hudBoxesAt > 200) {
      this.hudBoxesAt = now;
      this.hudBoxes = this.measureHud();
      // The chase camera keeps the gull's feet above the plates at the foot of the picture (the prompt, the radio) that
      // stand across its middle: as high as the highest of them, a little clear (review 3, T-4; gullScene.gullFloor).
      let top = view.h;
      for (const b of this.hudBoxes) if (b.y > view.h * 0.5 && b.x < view.w * 0.55 && b.x + b.w > view.w * 0.45) top = Math.min(top, b.y);
      v.gullFloor = top < view.h ? Math.min(-0.2, Math.max(GULL_FLOOR_Y, 1 - (2 * top) / view.h + 0.05)) : GULL_FLOOR_Y;
      // (review 8, Y-5) A gate's view held into play keeps her feet above the same plates, and is left alone without them.
      v.plateFloor = top < view.h && this.st.gate !== 'ready' ? Math.min(-0.2, 1 - (2 * top) / view.h + 0.05) : -1;
    }
    // The plates are measured with or without a label to place (the camera's floor is theirs).
    if (!this.anchors.size) return;
    const taken = [...this.hudBoxes];
    // The gull itself: no label or pin is set down on it (review 3: on the ground the pin's distance sat on the gull).
    const gull = this.gullBox(m, view);
    if (gull) taken.push(gull);
    const place = (id: string, at: { e: number; n: number; h: number } | undefined, below = false) => {
      const el = this.anchors.get(id);
      if (!el) return;
      const s = at ? v.screenOf(at.e, at.n, at.h) : undefined;
      const bw = el.offsetWidth;
      const bh = el.offsetHeight;
      const box = s && !s.behind && Math.abs(s.x) <= 1.15 && Math.abs(s.y) <= 1.15 && bw > 0 ? placeBox({ x: (s.x * 0.5 + 0.5) * view.w - bw / 2, y: (0.5 - s.y * 0.5) * view.h + (below ? 0.9 * bh : -bh), w: bw, h: bh }, taken, view, 6, 240) : undefined;
      if (!box) {
        el.style.visibility = 'hidden';
        return;
      }
      taken.push(box);
      el.style.visibility = 'visible';
      el.style.transform = `translate3d(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px, 0)`;
    };
    if (this.anchors.has('drop')) {
      const p = this.dropRing.position;
      place('drop', this.dropRing.visible && (this.dropOnTarget || this.dropHint) ? { e: p.x, n: -p.z, h: p.y + this.world!.waterLevel } : undefined, true);
    }
    this.placeMark(m, view, taken);
    const marker = this.anchors.get('marker');
    if (marker) this.placeMarker(m, marker, view, taken, gull);
    for (const id of this.anchorOrder) {
      const guard = m.guards.find((x) => x.id === id);
      const other = guard ? undefined : (m.npcs.find((x) => x.id === id) ?? m.marchers.find((x) => x.id === id));
      place(id, guard ? mv?.headOf(guard, alpha, 2.3) : other ? mv?.headOf(other, alpha, 2.1) : undefined);
    }
  }

  /**
   * The gate's held view goes when the gull leaves its perch or is moved (a script, a respawn), or the player looks
   * about or scouts. Whether it is still held.
   */
  private releaseGate(g: Mission['gull']): boolean {
    const held = this.gateHeld;
    if (!held) return false;
    if (g.isAirborne() || g.scouting || Math.abs(g.yaw - held.yaw) > 0.03 || Math.abs(g.pitch - held.pitch) > 0.03 || Math.hypot(g.pos.e - held.e, g.pos.n - held.n) > 0.5) this.gateHeld = undefined;
    return !!this.gateHeld;
  }

  /** Where the gull is drawn on screen (CSS pixels), a little larger than it: labels and the pin keep off it. */
  private gullBox(m: Mission, view: { w: number; h: number }): Box | undefined {
    const v = this.view!;
    const g = m.gull.pos;
    const a = v.screenOf(g.e, g.n, g.h - 0.2);
    const b = v.screenOf(g.e, g.n, g.h + 0.6);
    if (a.behind || b.behind) return undefined;
    const y0 = (0.5 - b.y * 0.5) * view.h;
    const y1 = (0.5 - a.y * 0.5) * view.h;
    const h = Math.max(12, y1 - y0);
    // Wider than tall in the air (the wings), about as wide as tall on the ground.
    const w = h * (m.gull.isAirborne() ? 2.2 : 1.2);
    const x = (((a.x + b.x) / 2) * 0.5 + 0.5) * view.w;
    return { x: x - w / 2, y: y0, w, h };
  }

  /** The marker's size when last drawn as a pin (placeMarker). */
  private pinSize: { w: number; h: number } | undefined;

  /**
   * The objective's marker (fresh-eyes review, rank 1): a pin standing over the target with its distance on a plate,
   * where the target is on screen; at the edge of the screen, an arrow the way to it with the distance, where it is
   * not. A pin that would sit under a fixed plate is moved clear and drawn as the arrow, pointing to the spot; the edge
   * mark keeps clear of the fixed plates too. People's labels keep clear of either. Hidden within MARKER_NEAR of the target, where the prompt
   * and the people take over.
   */
  private placeMarker(m: Mission, el: HTMLElement, view: { w: number; h: number }, taken: Box[], gull?: Box): void {
    const t = m.running ? m.currentTarget() : undefined;
    const g = m.gull;
    const d = t ? Math.hypot(t.e - g.pos.e, t.n - g.pos.n, t.h - g.pos.h) : 0;
    const bw = el.offsetWidth;
    const bh = el.offsetHeight;
    // handoff: (firstweek) File 9's targets lie a step apart: Mission.markerNear.
    if (!t || d < (m.markerNear() ?? MARKER_NEAR) || bw <= 0) {
      el.style.visibility = 'hidden';
      return;
    }
    const s = this.view!.screenOf(t.e, t.n, t.h + 1);
    let on = !s.behind && Math.abs(s.x) <= 0.95 && Math.abs(s.y) <= 0.92;
    let box: Box | undefined;
    const arrow = el.querySelector<HTMLElement>('.gb-marker-arrow');
    if (on) {
      // The pin's point on the target: the box stands on it.
      const x = (s.x * 0.5 + 0.5) * view.w;
      const y = (0.5 - s.y * 0.5) * view.h;
      // The pin's own size (as last drawn as a pin), so that the choice below does not flicker with the drawing.
      if (el.dataset.mode !== 'edge') this.pinSize = { w: bw, h: bh };
      const pw = this.pinSize?.w ?? bw;
      const ph = this.pinSize?.h ?? bh;
      const pin = { x: Math.max(4, Math.min(view.w - 4 - pw, x - pw / 2)), y: Math.max(4, Math.min(view.h - 4 - ph, y - ph)), w: pw, h: ph };
      box = { ...pin, w: bw, h: bh };
      // Under a fixed plate (the orders, the status) or on the gull itself: moved clear, as an arrow pointing to the spot.
      const clearOf = gull ? [...this.hudBoxes, gull] : this.hudBoxes;
      if (clearOf.some((o) => intersects(pin, o, 2))) {
        box = placeBox({ x: x - bw / 2, y: y - bh / 2, w: bw, h: bh }, clearOf, view, 6, 400);
        if (box) {
          on = false;
          const a = Math.atan2(x - (box.x + bw / 2), -(y - (box.y + bh / 2)));
          if (arrow) arrow.style.transform = `rotate(${a.toFixed(3)}rad)`;
        }
      }
    } else {
      // The way to it, from the middle of the screen out to the edge (0 up, clockwise).
      const a = s.behind ? Math.atan2(-s.x, -Math.abs(s.y) - 1) : Math.atan2(s.x, s.y);
      const dx = Math.sin(a);
      const dy = -Math.cos(a);
      const rx = view.w / 2 - 12 - bw / 2;
      const ry = view.h / 2 - 12 - bh / 2;
      const k = Math.min(rx / Math.max(1e-6, Math.abs(dx)), ry / Math.max(1e-6, Math.abs(dy)));
      box = placeBox({ x: view.w / 2 + dx * k - bw / 2, y: view.h / 2 + dy * k - bh / 2, w: bw, h: bh }, taken, view, 6, 400);
      if (arrow) arrow.style.transform = `rotate(${a.toFixed(3)}rad)`;
    }
    const mode = on ? 'pin' : 'edge';
    if (el.dataset.mode !== mode) el.dataset.mode = mode;
    if (!box) {
      el.style.visibility = 'hidden';
      return;
    }
    taken.push(box);
    el.style.visibility = 'visible';
    el.style.transform = `translate3d(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px, 0)`;
  }

  /** (landfall, O-128 1b) The thing marked where it lies, and whether something stands between the camera and it. */
  private markHud(m: Mission): HudState['mark'] {
    const k = this.st.gate === 'flying' ? itemToMark(m) : undefined;
    const v = this.view;
    if (!k || !v) return undefined;
    // Within the objective's marker's own distance the marker is still on it (File 9's targets lie a step apart).
    const t = m.currentTarget();
    const near = m.markerNear();
    if (near !== undefined && t && Math.hypot(t.e - m.gull.pos.e, t.n - m.gull.pos.n, t.h - m.gull.pos.h) >= near && Math.hypot(t.e - k.item.pos.e, t.n - k.item.pos.n) < 0.5) return undefined;
    const c = v.camera.position;
    const world = this.world!;
    const p = k.item.pos;
    const seen = world.lineOfSight({ e: c.x, n: -c.z, h: c.y + world.waterLevel }, { e: p.e, n: p.n, h: p.h + 0.15 });
    return { name: k.item.name, reach: k.reach, behind: !seen };
  }

  /**
   * (landfall, O-128 1b) Pin the item's mark to the item, every frame. It is drawn over the scene, so a bench or the gull
   * itself never hides it; it moves a little clear of a fixed plate, and is not drawn where it would have to go further.
   */
  private placeMark(m: Mission, view: { w: number; h: number }, taken: Box[]): void {
    const el = this.anchors.get('mark');
    if (!el) return;
    const k = itemToMark(m);
    const s = k ? this.view!.screenOf(k.item.pos.e, k.item.pos.n, k.item.pos.h + 0.2) : undefined;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const at = s && !s.behind && Math.abs(s.x) <= 1 && Math.abs(s.y) <= 1 && w > 0 ? { x: (s.x * 0.5 + 0.5) * view.w - w / 2, y: (0.5 - s.y * 0.5) * view.h - h, w, h } : undefined;
    const box = at && placeBox(at, this.hudBoxes, view, 4, 60);
    if (!box) {
      el.style.visibility = 'hidden';
      return;
    }
    taken.push(box);
    el.style.visibility = 'visible';
    el.style.transform = `translate3d(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px, 0)`;
  }

  /** The survey's plate: the count, and the nearest station not yet fixed while the pin is on. */
  private surveyHud(m: Mission): HudState['survey'] {
    if (!(m instanceof FreeFlight)) return undefined;
    const sv = m.survey;
    // (orders) While the marker is on an order, the survey's plate keeps its count and gives up its pin.
    const next = m.pin && !m.onOrder ? m.nextStation() : undefined;
    return { fixed: sv.count, total: sv.total, next: next?.name, distance: next ? sv.distance(next, m.gull.pos) : undefined };
  }

  private publishHud(m: Mission): void {
    const v = this.view!;
    const g = m.gull;
    const world = this.world!;
    const ground = world.surfaceAt(g.pos.e, g.pos.n).h;
    let offscreen: number | undefined;
    let distance: number | undefined;
    const target = m.running ? m.currentTarget() : undefined;
    if (target) {
      distance = Math.hypot(target.e - g.pos.e, target.n - g.pos.n, target.h - g.pos.h);
      const s = v.screenOf(target.e, target.n, target.h + 2.2);
      if (s.behind || Math.abs(s.x) > 0.95 || Math.abs(s.y) > 0.92) offscreen = s.behind ? Math.atan2(-s.x, -Math.abs(s.y) - 1) : Math.atan2(s.x, s.y);
    }
    const near: (GuardOverlay & { d: number; head?: V3 })[] = [];
    const away = (p: { e: number; n: number; h: number }) => Math.hypot(p.e - g.pos.e, p.n - g.pos.n, p.h - g.pos.h);
    for (const gd of m.guards) {
      const d = away(gd.headPosition());
      // handoff: m3. A man who watches from far off (File 3's spotter on the tower, 140 m) keeps his label at his range.
      if (d > Math.max(90, gd.viewRange + 20)) continue;
      const st = gd.state;
      const icon = st === GuardState.Alert ? '!' : st === GuardState.Suspicious || st === GuardState.Investigate || st === GuardState.Search ? '?' : st === GuardState.Distracted ? '…' : '';
      const onRound = gd.tagged && gd.routine.length > 1;
      const tag = g.scouting && !gd.tagged ? m.tagProgressOf(gd) : undefined;
      if (!gd.tagged && !icon && !gd.speech && !(tag && tag > 0)) continue;
      near.push({
        id: gd.id,
        name: gd.tagged ? gd.name : undefined,
        routine: onRound ? gd.routineLabels() : undefined,
        routineStep: onRound ? gd.routineStep : -1,
        stepLeft: onRound ? gd.stepTimeLeft : undefined,
        // (finish, V-12) The file's own answer (File 4's Golubev: the plan prompt's test).
        watching: onRound ? m.watchWindow(gd)?.watching : undefined,
        windowLeft: onRound ? m.watchWindow(gd)?.left : undefined,
        telling: gd.tagged ? gd.telling : undefined,
        state: gd.stateName,
        suspicion: gd.suspicion / 100,
        icon,
        speech: gd.speech?.text,
        tag,
        d,
      });
    }
    for (const n of [...m.npcs, ...m.marchers]) if (n.speech) near.push({ id: n.id, state: '', suspicion: 0, icon: '', speech: n.speech.text, d: away(n.pos), head: { e: n.pos.e, n: n.pos.n, h: n.pos.h + 1.6 } });
    // Nearest first, and three people speaking at most: a parade in uproar is otherwise a wall of bubbles.
    near.sort((a, b) => a.d - b.d);
    let speaking = 0;
    const overlays: GuardOverlay[] = [];
    for (const { d, head, ...o } of near) {
      // No bubble without a speaker: one is drawn only for a man near, on screen and in sight (canSeeSpeaker).
      if (o.speech && !this.canSeeSpeaker(d, head ?? m.guards.find((x) => x.id === o.id)?.headPosition())) o.speech = undefined;
      if (o.speech && ++speaking > 3) o.speech = undefined;
      if (o.name || o.icon || o.speech || (o.tag !== undefined && o.tag > 0)) overlays.push(o);
    }
    this.anchorOrder = overlays.map((o) => o.id);
    // Who is taking an interest, strongest first: at most five, and one for each direction.
    const noticers: HudState['noticers'] = [];
    for (const n of m.noticing()) {
      if (noticers.length >= 5) break;
      if (noticers.some((t) => Math.abs(Math.atan2(Math.sin(t.rel - n.relBearing), Math.cos(t.rel - n.relBearing))) < 0.4)) continue;
      noticers.push({ id: n.id, rel: n.relBearing, strength: n.strength, sees: n.sees, alert: n.state === 'alert' });
    }
    const left = m.deadlineLeft;
    // The wind mark: when the wind matters, and always in free flight.
    let wind: HudState['wind'];
    const spec = world.windSpec;
    if (spec && (m.id === 'free' || spec.speed / KNOT > WIND_MARK_KN)) {
      const r = readWind(world, g.pos, g.vel, g.yaw);
      if (r) {
        // The quiet HUD shows the mark only when the wind is worth a decision: a gust coming, a lee in the air, a gale,
        // or the gull facing a wind it could hang in (or hanging), or being taught to (review 1210, S-2).
        const air = g.isAirborne();
        const kite = air && spec.speed >= KITE_TEACH_WIND && r.kn * KNOT >= g.profile.kiteWind && Math.abs(r.fromRel) < 0.5;
        if (r.gust || (air && r.sheltered) || r.kn >= 25 || g.kiting || kite || this.coach?.lessonId() === 'kite') this.windWorthAt = m.elapsed;
        wind = { kn: r.kn, word: r.word, sheltered: r.sheltered, fromRel: r.fromRel, gustIn: r.gust?.inS, gustKn: r.gust?.kn, worth: m.elapsed - this.windWorthAt < WIND_HOLD_S };
      }
    }
    // Where the gull is, by name. The name follows the mission's clock, so it holds still while the game does.
    // The water is the grid's own (the ground under the water's level), whatever floats on it: a gull standing on a
    // boat, the cruiser's deck or the painters' punt is on the river or the sea, not in "Devon".
    const onWater = world.cellTop(g.pos.e, g.pos.n) <= world.waterLevel;
    const where = this.places.step(g.pos.e, g.pos.n, onWater, Math.max(0, m.elapsed - this.placeT));
    this.placeT = m.elapsed;
    // A gust coming is heard as well as seen: a swelling rush as the cue goes up.
    const gusting = wind?.gustIn !== undefined;
    if (gusting && !this.gustCued && this.st.gate === 'flying') this.audio.play('gust', undefined, -10);
    this.gustCued = gusting;
    // The one prompt on show is the coach's choice: a lesson, a reminder, or the mission's own prompt.
    this.messages.setPrompt(this.st.gate === 'flying' ? this.promptNow() : undefined);
    this.setGlass(m);
    this.messages.step(0);
    // File 1's flying lessons: only what the lesson needs (the prompt and Mother; the orders once airborne). The rest
    // comes in as they end: the gull's status, the wind and the courier's clock, which starts then (m1watch.ts).
    const lessons = m.inLessons() ? { orders: m.objectiveState('takeoff') === 'done' } : undefined;
    // (U-4) The plates come in one at a time when the lessons end (arrival.ts), the courier's clock last: from the
    // step they ended in (step: noteLessons).
    this.noteLessons(m);
    const arriving = arrived(this.lessonsEndedAt === undefined ? undefined : m.elapsed - this.lessonsEndedAt);
    const radioSaid = this.messages.log.reduce((n, l) => n + (l.kind === 'radio' ? 1 : 0), 0);
    if (!lessons && this.radioFrom === undefined) this.radioFrom = Math.max(0, radioSaid - 1);
    const radioHelp = this.radioFrom !== undefined && radioSaid - this.radioFrom <= 2;
    const order = m.currentOrder();
    // The moment that matters (HudState.climax): the clock's last minute, the garrison roused, or a man after the gull.
    // (Roused is above the rung the file stands on: File 6 stands on "searching" all night, and its whole night was
    // this moment, with every lesson's prompt, the wind mark and the toasts put away: W-1.)
    const climax = m.running && !m.completed && !lessons && ((left !== undefined && !!m.deadline && left < CLIMAX_S) || m.alert.roused || m.tension === 2);
    this.publish({
      hud: {
        climax,
        danger: m.danger.on,
        mark: this.markHud(m),
        speedKmh: g.speed() * 3.6,
        height: Math.max(0, g.pos.h - world.waterLevel),
        altitude: Math.max(0, g.pos.h - Math.max(ground, world.waterLevel) - 0.3),
        mode: g.modeName(),
        payload: g.payload,
        maxPayload: g.profile.maxPayload,
        heading: ((g.yaw * 180) / Math.PI + 360) % 360,
        drop: this.dropRing.visible && this.dropOnTarget ? { onTarget: true } : this.dropHint ? { onTarget: false } : undefined,
        beak: m.beak?.name,
        beakIsMission: m.beak?.isMission,
        distance,
        offscreen,
        conspicuous: { level: m.conspicuousLevel, reason: m.conspicuousReason, value: m.conspicuousness },
        alert: { level: m.alert.level, name: m.alert.name, progress: m.alert.progress, why: m.alert.standing },
        deadline: m.deadline && left !== undefined && m.running && !m.completed ? { label: m.deadline.label, clock: m.deadline.clock, left } : undefined,
        cue: m.cue() ?? m.jets.cue() ?? m.helis.cue() ?? m.sam.cue() ?? m.floats.cue() ?? m.garrison.cue(), // handoff: (parade); handoff: (jets) the warning of a low pass
        noticers,
        wind,
        place: { id: where.id, name: where.name, town: where.town },
        survey: this.surveyHud(m),
        debrief: m.standingEasy() || undefined, // (beats, Y-18) the last words' plate
        // (look4, V-13) While a routine's plate is up (a tagged man's post, then tea), the orders keep to the one to
        // act on: the whole bill only when the player asks for it ({orders}).
        bill: this.billShown(m, overlays),
        lessons,
        arriving,
        radioHelp,
      },
      objectives: m.objectives.filter((o) => o.state !== 'hidden').map((o) => ({ id: o.id, text: tokenise(o.text), state: o.state, optional: o.optional, current: o === order })),
      score: m.liveScore(),
      tension: m.tension,
      overlays,
      fps: this.fpsAcc.fps,
      msg: this.messages.view,
    });
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.resizeObs?.disconnect();
    this.audio.dispose();
    this.view?.dispose();
  }
}

/**
 * (people) How a townsperson of the game is drawn (src/render/people.ts ACT): their own act, walking, standing, running,
 * or an answer's pose with how far through it they are (`phase`). The stride and the step are the street's
 * (StreetLife.stepGait), from how far they have in fact come.
 */
const POSE_ACT: Readonly<Record<string, number>> = { stand: ACT.idle, look: ACT.look, kick: ACT.kick, throw: ACT.throw, offer: ACT.offer, wave: ACT.wave, swat: ACT.wave, duck: ACT.duck, point: ACT.point, salute: ACT.salute, shield: ACT.shield };
const ownPose = { act: undefined as number | undefined, phase: undefined as number | undefined, rate: undefined as number | undefined };
function posedAs(f: Folk): { act: number | undefined; phase: number | undefined; rate: number | undefined } {
  const o = ownPose;
  o.act = undefined;
  o.phase = undefined;
  o.rate = undefined;
  if (f.pose === 'own') return o;
  if (f.pose === 'walk') {
    o.act = ACT.walk;
    if (f.walk && Number(f.walk.v) < 0.05) o.act = ACT.idle;
    return o;
  }
  if (f.pose === 'run') {
    o.act = ACT.run;
    return o;
  }
  o.act = POSE_ACT[f.pose] ?? ACT.idle;
  o.phase = f.progress;
  o.rate = 0;
  return o;
}
