/**
 * Player settings, kept in the browser (localStorage) under a versioned key. Bindings are saved separately (input.ts).
 *
 * Version 2 took over from the unversioned settings of the first releases: what they held is carried across once.
 * (The controls panel they could switch on is gone: prompts teach one thing at a time, and the full list is in the
 * pause menu.)
 */

import { LISTENINGS, type Listening } from './sound/stage/ear';
import { DEFAULT_FLIGHT, FLIGHT_STYLES, type FlightStyle } from '../game/gull';

export const SETTINGS_VERSION = 2;

export interface Settings {
  /** Mouse look (rad per pixel × 1000). */
  sensitivity: number;
  invertY: boolean;
  /** Removes camera roll, head bob, shake, the scenic camera's drift, and limits the speed FOV kick. */
  reducedMotion: boolean;
  /** How much the camera leans with the gull's bank: 0 off, 1 the most (view/cameraLean.ts). */
  cameraLean: number;
  fov: number;
  master: number;
  /** (review 8, Y-12) All sound off, whatever the three volumes say: the switch on the title and the pause sheet, and {mute}. */
  muted: boolean;
  music: number;
  effects: number;
  /** (soundstage, D495) What the sound comes out of: speakers, headphones (heard all round), or everything in both for one ear. */
  listening: Listening;
  /** (soundstage, D497) Loud things less loud and quiet ones less quiet. */
  evenSound: boolean;
  /** The predicted-impact ring under the gull. */
  dropMarker: boolean;
  /** Every operation playable without finishing the one before. */
  unlockAll: boolean;
  /** The HUD's size, and the cards' text size (1 is the designed size). */
  hudScale: number;
  textScale: number;
  /** The radio line (the subtitles): its size, and what it sits on. */
  subtitleSize: number;
  subtitleBg: SubtitleBg;
  /** handoff: (sound) What is heard, written in the feed ("[Train horn]"): off unless asked for. */
  soundCaptions: boolean;
  /**
   * Assists. None of them lowers the grade. Game speed slows the whole game (70 to 100%): the same inputs in each
   * simulated second give the same outcome. Auto-land: braking near something to stand on lands there. Sticky scout:
   * scouting, the view holds on the person it is near.
   */
  gameSpeed: number;
  autoLand: boolean;
  stickyScout: boolean;
  /**
   * How the gull flies (game/gull.ts): 'steady', the default, holds its own height and cruise and the player steers;
   * 'natural' is the first releases' flight, every wingbeat the player's. Set on the gull when an operation is built.
   * A save from before it was offered has none, and takes the default.
   */
  flight: FlightStyle;
  /** The period colour: the picture graded as a colour photograph of 1967 (view/finish.ts); off, the plain tone curve. */
  periodColour: boolean;
  /** Gull Britannia (agent closeup): the gull's own bill at the foot of the first-person view. */
  showBill: boolean;
  /**
   * The whole HUD at all times: every order, the gull's full status and the wind mark whenever it blows. Off (the
   * default), the quiet HUD: the order to act on, a short status, the wind when it is worth a decision, and the whole
   * bill on {orders} or when it changes (review 1210, S-2). Warnings and tells are the same in both.
   */
  fullHud: boolean;
  /** handoff: (survey) Free flight's marker on the nearest survey station not yet fixed (game/survey.ts); off, find them. */
  surveyPin: boolean;
  /** (orders, O-117) Free flight's marker on the nearest order of the day still open, before the survey's. */
  ordersPin: boolean;
}

/** The radio line's background: the HUD's dark plate, a fully opaque one, or paper (dark text on light). */
export type SubtitleBg = 'plate' | 'opaque' | 'paper';
export const SUBTITLE_BGS: readonly SubtitleBg[] = ['plate', 'opaque', 'paper'];

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 2.2,
  invertY: false,
  reducedMotion: false,
  cameraLean: 0.5,
  fov: 70,
  master: 0.8,
  muted: false,
  music: 0.6,
  effects: 0.9,
  listening: 'speakers',
  evenSound: false,
  dropMarker: true,
  unlockAll: false,
  hudScale: 1,
  textScale: 1,
  subtitleSize: 1,
  subtitleBg: 'plate',
  soundCaptions: false,
  gameSpeed: 1,
  autoLand: false,
  stickyScout: false,
  flight: DEFAULT_FLIGHT,
  periodColour: true,
  showBill: true,
  surveyPin: true,
  ordersPin: true,
  fullHud: false,
};

/** The allowed range of each numeric setting (a saved value outside it is ignored). */
export const RANGES: Partial<Record<keyof Settings, [number, number]>> = {
  sensitivity: [0.5, 6],
  cameraLean: [0, 1],
  fov: [55, 95],
  master: [0, 1],
  music: [0, 1],
  effects: [0, 1],
  hudScale: [1, 1.5],
  textScale: [1, 1.5],
  subtitleSize: [1, 1.75],
  gameSpeed: [0.7, 1],
};

/** The allowed values of each setting that is a choice of words. */
const CHOICES: Partial<Record<keyof Settings, readonly string[]>> = { subtitleBg: SUBTITLE_BGS, flight: FLIGHT_STYLES, listening: LISTENINGS };

const KEY = 'gull-britannia.settings.v2';
const OLD_KEY = 'gull-britannia.settings';

/** A settings object from whatever was saved: known keys of the right type and range, defaults for the rest. */
export function cleanSettings(saved: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (!saved || typeof saved !== 'object') return out;
  const s = saved as Record<string, unknown>;
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    const v = s[k];
    if (typeof v !== typeof DEFAULT_SETTINGS[k]) continue;
    const range = RANGES[k];
    if (range && !(Number.isFinite(v) && (v as number) >= range[0] && (v as number) <= range[1])) continue;
    const choices = CHOICES[k];
    if (choices && !choices.includes(v as string)) continue;
    (out as unknown as Record<string, unknown>)[k] = v;
  }
  return out;
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as { v?: number; settings?: unknown };
      if (saved.v === SETTINGS_VERSION) return cleanSettings(saved.settings);
    }
    // The first releases kept a flat object without a version.
    const old = localStorage.getItem(OLD_KEY);
    return cleanSettings(old ? (JSON.parse(old) as unknown) : undefined);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: SETTINGS_VERSION, settings: s }));
  } catch {
    /* private window: settings last for this visit */
  }
}
