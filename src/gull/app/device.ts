/**
 * The front door: is this a device the game can be played on (a keyboard or a controller, and a window wide enough),
 * or is it a phone, which is shown the landing page first and nothing of the town is fetched?
 *
 * The decision is a plain function of what the browser reports, so that it can be tested without one.
 */

export interface DeviceInfo {
  /** Some pointer is precise: a mouse or a trackpad (`(any-pointer: fine)`). */
  finePointer: boolean;
  /** The main pointer is a finger (`(pointer: coarse)`). */
  coarsePointer: boolean;
  /** Touch points the screen reports (0 on a desktop without a touch screen). */
  touchPoints: number;
  /** The window, in CSS pixels. */
  width: number;
  height: number;
  /** The page's query string ("?landing", "?play"). */
  query: string;
  /** "Try anyway" was chosen earlier in this visit. */
  tried: boolean;
}

export type FrontDoor = 'game' | 'landing';

/** Narrower than this, a window cannot hold the HUD and the cards beside the picture. */
export const NARROW_PX = 560;

/** `?landing` shows the landing page anywhere (for a look, or a test); `?play` goes straight to the game. */
export function frontDoor(d: DeviceInfo): FrontDoor {
  const q = new URLSearchParams(d.query);
  if (q.has('landing')) return 'landing';
  if (q.has('play') || d.tried) return 'game';
  const touchOnly = d.coarsePointer && !d.finePointer && d.touchPoints > 0;
  if (touchOnly) return 'landing';
  if (d.width < NARROW_PX) return 'landing';
  return 'game';
}

const TRIED_KEY = 'gull-britannia:tried-anyway';

/** What this browser reports. */
export function readDevice(): DeviceInfo {
  const mq = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;
  let tried = false;
  try {
    tried = sessionStorage.getItem(TRIED_KEY) === '1';
  } catch {
    /* storage refused (a private window, an embedding page): ask again next time */
  }
  return {
    finePointer: mq('(any-pointer: fine)'),
    coarsePointer: mq('(pointer: coarse)'),
    touchPoints: navigator.maxTouchPoints ?? 0,
    width: window.innerWidth,
    height: window.innerHeight,
    query: location.search,
    tried,
  };
}

/** Remember for this visit that the player chose to try the game on this device. */
export function rememberTried(): void {
  try {
    sessionStorage.setItem(TRIED_KEY, '1');
  } catch {
    /* not kept: no harm */
  }
}
