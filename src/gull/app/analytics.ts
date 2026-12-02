/**
 * Counting, if the owner switches it on: cookieless page views and a handful of named events, sent to GoatCounter
 * (config.ts, GOATCOUNTER_CODE). With no code set, which is the default, nothing is loaded and nothing is sent.
 *
 * What is sent, when it is on: the page's path or the event's name (for example "file-finished/m3/complete/ghost/A+"),
 * a short title, the referring site, and the screen size. No cookie, no stored identifier, nothing typed by the player,
 * no address beyond what any web request carries. No third-party script: the count is a single request built here.
 * Browsers that ask not to be tracked (Do Not Track, or Global Privacy Control) are not counted at all.
 */
import { GOATCOUNTER_CODE } from './config';

export type EventProps = Record<string, string | number | undefined>;

/** One count, as GoatCounter's /count endpoint takes it. */
export interface Count {
  /** The path (a page view) or the event's name (an event). */
  path: string;
  title: string;
  event: boolean;
  referrer?: string;
  /** "1280,720,1": width, height, device pixel ratio. */
  screen?: string;
}

/** The request for one count. A code that is not a plain GoatCounter site name gives none. */
export function countUrl(code: string, c: Count, rnd: string): string | undefined {
  if (!/^[a-z0-9-]{2,50}$/i.test(code)) return undefined;
  const q = new URLSearchParams({ p: c.path, t: c.title, e: c.event ? 'true' : 'false' });
  if (c.referrer) q.set('r', c.referrer);
  if (c.screen) q.set('s', c.screen);
  q.set('rnd', rnd);
  return `https://${code}.goatcounter.com/count?${q.toString()}`;
}

/** An event's name with its facts in it, in a fixed order: "file-finished/m3/complete/ghost/A+". */
export function eventPath(name: string, props: EventProps = {}): string {
  const parts = [name, ...['file', 'outcome', 'approach', 'grade'].map((k) => props[k]).filter((v) => v !== undefined && v !== '')];
  return parts.map((p) => String(p).replace(/[^A-Za-z0-9+._-]/g, '-')).join('/');
}

/** A short title for an event: its facts, and the time rounded to half a minute. */
export function eventTitle(name: string, props: EventProps = {}): string {
  const bits = Object.entries(props)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => (k === 'seconds' && typeof v === 'number' ? `${Math.round(v / 30) / 2} min` : `${k} ${v}`));
  return bits.length ? `${name}: ${bits.join(', ')}` : name;
}

export interface Tracker {
  /** Whether anything is sent at all. */
  readonly on: boolean;
  pageView(path: string, title: string, referrer?: string): void;
  event(name: string, props?: EventProps): void;
}

/** A tracker that sends with `send`, or one that does nothing when there is no code or the browser asks not to be. */
export function makeTracker(code: string, send: (url: string) => void, opts: { optOut?: boolean; screen?: string; rnd?: () => string } = {}): Tracker {
  const on = !!code && !opts.optOut && countUrl(code, { path: '/', title: '', event: false }, '0') !== undefined;
  let n = 0;
  const rnd = opts.rnd ?? (() => `${Date.now().toString(36)}${(n++).toString(36)}`);
  const go = (c: Count) => {
    if (!on) return;
    const url = countUrl(code, { ...c, screen: opts.screen }, rnd());
    if (url) send(url);
  };
  return {
    on,
    pageView: (path, title, referrer) => go({ path, title, event: false, referrer }),
    event: (name, props) => go({ path: eventPath(name, props), title: eventTitle(name, props), event: true }),
  };
}

/** How the browser sends a count: a beacon where there is one, or an image; never with cookies. */
function browserSend(url: string): void {
  try {
    if (navigator.sendBeacon?.(url)) return;
  } catch {
    /* fall through */
  }
  const img = new Image();
  img.referrerPolicy = 'no-referrer-when-downgrade';
  img.src = url;
}

function optedOut(): boolean {
  if (typeof navigator === 'undefined') return true;
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.doNotTrack === '1' || n.globalPrivacyControl === true;
}

let tracker: Tracker | undefined;
function the(): Tracker {
  tracker ??= makeTracker(GOATCOUNTER_CODE, browserSend, {
    optOut: !GOATCOUNTER_CODE || optedOut(),
    screen: typeof window !== 'undefined' ? `${screen.width},${screen.height},${window.devicePixelRatio ?? 1}` : undefined,
  });
  return tracker;
}

/** Count an event (nothing happens unless the owner has set a GoatCounter code). */
export function track(name: string, props?: EventProps): void {
  if (!GOATCOUNTER_CODE) return;
  the().event(name, props);
}

/** Count the page view (likewise). */
export function trackPageView(): void {
  if (!GOATCOUNTER_CODE) return;
  // Only the referring site, never the whole address it came from.
  let ref: string | undefined;
  try {
    ref = document.referrer ? new URL(document.referrer).origin : undefined;
  } catch {
    ref = undefined;
  }
  the().pageView(location.pathname, document.title, ref);
}

/** Whether counting is on in this build (the privacy note says which). */
export const analyticsOn = (): boolean => !!GOATCOUNTER_CODE && the().on;
