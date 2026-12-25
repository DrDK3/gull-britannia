/**
 * The front door: is this a device the game can be played on at once (a keyboard or a controller, and a window wide
 * enough), or is it a phone, a tablet or a sliver of a window, which is shown the landing page first and nothing of the
 * town is fetched? It is asked again whenever the window is resized or turned, or a mouse is plugged in (watchDevice).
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
  if (fingerOnly(d)) return 'landing';
  if (d.width < NARROW_PX) return 'landing';
  return 'game';
}

/** The main pointer is a finger: a telephone or a tablet, whatever else is plugged into it. Not a laptop with a touch screen. */
export const mainFinger = (d: Pick<DeviceInfo, 'coarsePointer' | 'touchPoints'>): boolean => d.coarsePointer && d.touchPoints > 0;

/** A finger is the only pointer there is: the way to fly is by thumb (input.ts, 'touch') until the player says otherwise. */
export const fingerOnly = (d: Pick<DeviceInfo, 'coarsePointer' | 'finePointer' | 'touchPoints'>): boolean => mainFinger(d) && !d.finePointer;

/** Whom the landing page is talking to: a finger, a window too narrow for the game, or somebody who asked for the page. */
export type Visitor = 'finger' | 'narrow' | 'desk';
export const visitorOf = (d: DeviceInfo): Visitor => (fingerOnly(d) ? 'finger' : d.width < NARROW_PX ? 'narrow' : 'desk');

/** How long a window must hold still before the door is asked again (ms): not at every pixel of a drag. */
export const SETTLE_MS = 300;

/** Call `fn` when what the browser reports may have changed: a resize, a turn, a pointer come or gone. Returns the way to stop. */
export function watchDevice(fn: (d: DeviceInfo) => void): () => void {
  let timer = 0;
  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => fn(readDevice()), SETTLE_MS);
  };
  const queries = typeof matchMedia === 'function' ? ['(any-pointer: fine)', '(pointer: coarse)'].map((q) => matchMedia(q)) : [];
  window.addEventListener('resize', later);
  for (const q of queries) q.addEventListener?.('change', later);
  return () => {
    clearTimeout(timer);
    window.removeEventListener('resize', later);
    for (const q of queries) q.removeEventListener?.('change', later);
  };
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
