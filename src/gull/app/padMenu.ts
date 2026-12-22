/**
 * The gamepad on the cards and menus: the decisions, without the DOM. The thin layer that applies them to the page is
 * ui/padNav.ts; the controller (game.ts) hands it the pad once a poll, whenever the gull is not flying.
 *
 *  - Moving: the D-pad or the left stick moves the focus to the nearest control in that direction (nearest), among the
 *    controls of the card on top. A held direction repeats after a first delay (RepeatTimer). A stick has a dead zone
 *    and hysteresis (stickDir), so it does not chatter at the edge of a direction.
 *  - Left and right change a slider, a choice group or a tab instead of moving (sideways).
 *  - Acting: the menu action "accept" (A) activates the focused control as Enter or a click would (acceptAction);
 *    "cancel" (B) does what Escape does on that card (backAction), which is never destructive: the cards that can
 *    lose a run ask first, for the keyboard and the pad alike.
 *  - Scrolling: the right stick scrolls the long sheet on top (scrollStep).
 *  - Remapping: ListenGuard decides what a pad button means while the remapping screen waits for one.
 *
 * Pure: no DOM, no clock (time comes in as `dt`, in seconds).
 */
import type { PadLike } from './input';

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

// ---------------------------------------------------------------------- moving the focus

/** How much a sideways offset counts against the distance ahead when choosing the nearest control. */
const ORTHOGONAL_WEIGHT = 2;
/** Two candidates this close in score are a tie: the earlier one in the tab order wins. */
const TIE = 0.5;

/**
 * The control to move to from `from` in direction `dir`: the index in `rects` of the nearest one whose centre lies
 * that way, scored by the gap ahead plus twice the sideways gap (0 when they overlap across), ties to the earlier
 * one; -1 if there is none. `rects` are in the tab order and should not include `from` itself.
 */
export function nearest(from: Rect, rects: readonly Rect[], dir: Dir): number {
  const fx = (from.left + from.right) / 2;
  const fy = (from.top + from.bottom) / 2;
  let best = -1;
  let bestScore = Infinity;
  rects.forEach((r, i) => {
    const cx = (r.left + r.right) / 2;
    const cy = (r.top + r.bottom) / 2;
    let ahead: number;
    let side: number;
    if (dir === 'down' || dir === 'up') {
      if (dir === 'down' ? !(cy > fy + 1 && r.bottom > from.bottom) : !(cy < fy - 1 && r.top < from.top)) return;
      ahead = Math.max(0, dir === 'down' ? r.top - from.bottom : from.top - r.bottom);
      side = Math.max(0, r.left - from.right, from.left - r.right);
    } else {
      if (dir === 'right' ? !(cx > fx + 1 && r.right > from.right) : !(cx < fx - 1 && r.left < from.left)) return;
      ahead = Math.max(0, dir === 'right' ? r.left - from.right : from.left - r.right);
      side = Math.max(0, r.top - from.bottom, from.top - r.bottom);
    }
    const score = ahead + ORTHOGONAL_WEIGHT * side;
    if (score < bestScore - TIE) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}

/**
 * Where the focus goes from control `at` (an index into `rects`, the card's controls in tab order; -1 when the focus
 * is not on one of them). Nearest in the direction; down with nothing below goes to the first control and up with
 * nothing above to the last (as Tab wraps round a card); left or right with nothing that way stays put. With the focus nowhere, the first
 * control. Returns -1 only for an empty card.
 */
export function moveFocus(at: number, rects: readonly Rect[], dir: Dir): number {
  if (!rects.length) return -1;
  if (at < 0 || at >= rects.length) return 0;
  const others = rects.filter((_, i) => i !== at);
  const k = nearest(rects[at]!, others, dir);
  if (k >= 0) return k >= at ? k + 1 : k;
  if (dir === 'down') return 0;
  if (dir === 'up') return rects.length - 1;
  return at;
}

/** A control's place on the page and, if it lies in a part of the card that scrolls, that part (its place and a key). */
export interface Placed {
  rect: Rect;
  within?: { key: unknown; rect: Rect };
}

/**
 * Where each control is, for moving between controls: where it is on screen if it can be seen; if it is scrolled out
 * of sight in a part of the card that scrolls, a thin strip at that part's near edge. The strips past one edge are two
 * pixels apart in the order the controls really lie in, the nearest to the edge first, so that moving that way meets
 * the nearest next (and the focus scrolls it into view); controls level with one another share a strip. Squeezed by their distance alone they were a tie in
 * `nearest`, which goes to the earlier in the tab order: going up, that is the farther one, and with the sound's
 * switch at the head of the title's card, up from Free flight passed over File 1 on a short screen.
 */
export function seenRects(items: readonly Placed[]): Rect[] {
  const out = items.map((x) => x.rect);
  const past = new Map<unknown, { v: Rect; above: { i: number; far: number }[]; below: { i: number; far: number }[] }>();
  items.forEach((x, i) => {
    if (!x.within) return;
    const v = x.within.rect;
    const lists = past.get(x.within.key) ?? { v, above: [], below: [] };
    past.set(x.within.key, lists);
    if (x.rect.top >= v.bottom - 1) lists.below.push({ i, far: x.rect.top - v.bottom });
    else if (x.rect.bottom <= v.top + 1) lists.above.push({ i, far: v.top - x.rect.bottom });
  });
  // Controls level with one another (a row of buttons) share a strip, so that among them it is still the sideways
  // gap and the tab order that choose, as for a row in view.
  const ranks = (list: { i: number; far: number }[], place: (k: number) => [number, number]) => {
    list.sort((a, b) => a.far - b.far || a.i - b.i);
    let k = -1;
    let last = -Infinity;
    for (const x of list) {
      if (x.far - last > 0.5) k++;
      last = x.far;
      const r = out[x.i]!;
      const [top, bottom] = place(k);
      out[x.i] = { left: r.left, right: r.right, top, bottom };
    }
  };
  for (const { v, above, below } of past.values()) {
    ranks(above, (k) => [v.top - 1 - 2 * k, v.top - 0.5 - 2 * k]);
    ranks(below, (k) => [v.bottom + 0.5 + 2 * k, v.bottom + 1 + 2 * k]);
  }
  return out;
}

// ---------------------------------------------------------------------- held directions

/** A held direction moves once at once, again after this long, then at the steady rate. */
export const REPEAT_DELAY = 0.4;
export const REPEAT_EVERY = 0.12;

/** A direction held down: fires once when it starts, then repeats (first delay, then a steady rate). */
export class RepeatTimer {
  private dir: Dir | undefined;
  private wait = 0;

  constructor(
    readonly delay = REPEAT_DELAY,
    readonly every = REPEAT_EVERY,
  ) {}

  /** The direction now held (undefined: none) and the seconds since the last update: the direction to act on, if any. */
  update(dir: Dir | undefined, dt: number): Dir | undefined {
    if (dir !== this.dir) {
      this.dir = dir;
      this.wait = this.delay;
      return dir;
    }
    if (!dir) return undefined;
    this.wait -= Math.max(0, dt);
    if (this.wait > 0) return undefined;
    // One repeat per update at most: a long frame does not jump the focus several places.
    this.wait = Math.max(this.wait + this.every, this.every * 0.5);
    return dir;
  }

  reset(): void {
    this.dir = undefined;
    this.wait = 0;
  }
}

// ---------------------------------------------------------------------- the stick

/** A stick counts as pushed past this far, and as let go again only below the lower figure (hysteresis). */
export const STICK_ON = 0.5;
export const STICK_OFF = 0.3;

/**
 * A stick's direction (x to the right, y down, as the Gamepad API gives them), with a dead zone and hysteresis: a new
 * direction needs STICK_ON along its axis and that axis the larger; the one held is kept until the stick falls below
 * STICK_OFF along it.
 */
export function stickDir(x: number, y: number, held: Dir | undefined): Dir | undefined {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (held) {
    const along = held === 'left' ? -x : held === 'right' ? x : held === 'up' ? -y : y;
    const across = held === 'left' || held === 'right' ? ay : ax;
    // Kept while it is still pushed that way, unless the stick has clearly swung to the other axis.
    if (along >= STICK_OFF && !(across >= STICK_ON && across > along)) return held;
  }
  if (Math.max(ax, ay) < STICK_ON) return undefined;
  if (ax >= ay) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
}

const DPAD: [string, Dir][] = [
  ['Pad12', 'up'],
  ['Pad13', 'down'],
  ['Pad14', 'left'],
  ['Pad15', 'right'],
];

/** The direction being asked for: a D-pad button if one is down (standard mapping), else the left stick. */
export function padDirection(codes: readonly string[], x: number, y: number, held: Dir | undefined): Dir | undefined {
  for (const [code, dir] of DPAD) if (codes.includes(code)) return dir;
  return stickDir(x, y, held);
}

/** What the cards read from a pad: the left stick (moving) and the right stick's vertical (scrolling), raw. */
export function readMenuSticks(p: PadLike): { x: number; y: number; scroll: number } {
  return { x: p.axes[0] ?? 0, y: p.axes[1] ?? 0, scroll: p.axes[3] ?? 0 };
}

/** The right stick's dead zone, and how far a sheet scrolls in a second at full deflection (CSS pixels). */
export const SCROLL_DEAD = 0.2;
export const SCROLL_RATE = 900;

/** Pixels to scroll by for a right stick at `y` (down positive) over `dt` seconds: nothing in the dead zone. */
export function scrollStep(y: number, dt: number, rate = SCROLL_RATE): number {
  const a = Math.abs(y);
  if (!(a > SCROLL_DEAD)) return 0;
  const k = Math.min(1, (a - SCROLL_DEAD) / (1 - SCROLL_DEAD));
  return Math.sign(y) * k * k * rate * Math.max(0, dt);
}

// ---------------------------------------------------------------------- what the buttons do

/** The kinds of control a card holds, as far as the pad is concerned. */
export type ControlKind = 'button' | 'begin' | 'checkbox' | 'slider' | 'select' | 'tab' | 'choice' | 'link' | 'scroller' | 'other';

/**
 * Left or right on a control: a slider steps, a list of choices (a select) moves to the next choice, a tab or a choice
 * group selects its neighbour; anything else moves the focus. Up and down always move the focus.
 */
export function sideways(kind: ControlKind, dir: Dir): { act: 'move' } | { act: 'step' | 'option' | 'sibling'; delta: -1 | 1 } {
  if (dir === 'up' || dir === 'down') return { act: 'move' };
  const delta = dir === 'right' ? 1 : -1;
  if (kind === 'slider') return { act: 'step', delta };
  if (kind === 'select') return { act: 'option', delta };
  if (kind === 'tab' || kind === 'choice') return { act: 'sibling', delta };
  return { act: 'move' };
}

/**
 * A (accept) on a control: what Enter or a click would do. The Ready gate's fly button takes control with the pad; a
 * list of choices moves on to the next (a gamepad cannot open the browser's own list); a slider and a scrolling sheet
 * have nothing to activate.
 */
export function acceptAction(kind: ControlKind): 'click' | 'begin' | 'next-option' | 'nothing' {
  if (kind === 'begin') return 'begin';
  if (kind === 'select') return 'next-option';
  if (kind === 'slider' || kind === 'scroller' || kind === 'other') return 'nothing';
  return 'click';
}

/** What is on top, for B. */
export type Layer = 'listening' | 'ready' | 'card' | 'none';

/**
 * B (cancel) on the screen on top. While the remapping screen waits for a button, B is ListenGuard's business. At the
 * Ready gate there is nothing to go back to (Escape does nothing there either). On a card, exactly what Escape does on
 * that card (its own close: a sub-page back to its menu, the pause menu back to the Ready gate, a confirmation
 * cancelled, a sheet on to the review, the review to the title); a card that Escape does not close, B does not close.
 */
export function backAction(layer: Layer, hasClose: boolean): 'listen' | 'close' | 'nothing' {
  if (layer === 'listening') return 'listen';
  if (layer === 'card' && hasClose) return 'close';
  return 'nothing';
}

// ---------------------------------------------------------------------- values

const decimals = (step: number) => {
  const t = String(step);
  const i = t.indexOf('.');
  return i < 0 ? 0 : t.length - i - 1;
};

/** A slider's value one step up or down, kept on its steps and within its range (no float creep: 0.1 + 0.2 is 0.3). */
export function stepRange(value: number, min: number, max: number, step: number, delta: number): number {
  const s = step > 0 ? step : 1;
  const n = Math.round((value - min) / s) + delta;
  const v = Math.min(max, Math.max(min, min + n * s));
  return +v.toFixed(Math.max(decimals(s), decimals(min)));
}

/**
 * The next choice in a list of `n` from `i`, skipping disabled ones: `wrap` round the end (A) or stop at it (left and
 * right). Returns `i` if there is nowhere to go.
 */
export function cycleIndex(i: number, n: number, delta: -1 | 1, wrap: boolean, disabled: readonly boolean[] = []): number {
  for (let k = 1; k <= n; k++) {
    let j = i + delta * k;
    if (wrap) j = ((j % n) + n) % n;
    else if (j < 0 || j >= n) return i;
    if (j === i) return i;
    if (!disabled[j]) return j;
  }
  return i;
}

// ---------------------------------------------------------------------- the remapping screen

/** How long the cancel button must be held, while the remapping screen waits, to be taken as the new binding. */
export const HOLD_TO_BIND = 0.8;

export type ListenOutcome = { bind: string } | { cancel: true };

/**
 * The remapping screen waiting for a pad button. The rule, as the screen says it: press the button you want; the
 * cancel button (B) leaves the binding as it was; hold the cancel button to give it that button itself.
 *
 * Only a button that goes down after the wait began counts (the controller hands over only new presses, so the A
 * that started the wait is never taken). Any other button binds at once. The cancel button is decided when it is let
 * go (a tap: cancel) or once it has been held for HOLD_TO_BIND (bind it).
 */
export class ListenGuard {
  private holding: string | undefined;
  private held = 0;
  private done = false;

  constructor(
    private readonly cancelCodes: readonly string[],
    private readonly hold = HOLD_TO_BIND,
  ) {}

  /** A button went down. */
  down(code: string): ListenOutcome | undefined {
    if (this.done || this.holding) return undefined;
    if (this.cancelCodes.includes(code)) {
      this.holding = code;
      this.held = 0;
      return undefined;
    }
    return this.finish({ bind: code });
  }

  /** A button came up. */
  up(code: string): ListenOutcome | undefined {
    if (this.done || code !== this.holding) return undefined;
    return this.finish({ cancel: true });
  }

  /** Time passed (seconds). */
  tick(dt: number): ListenOutcome | undefined {
    if (this.done || !this.holding) return undefined;
    this.held += Math.max(0, dt);
    return this.held >= this.hold ? this.finish({ bind: this.holding }) : undefined;
  }

  /** How far through the hold (0 to 1), for the screen to show; 0 when the cancel button is not down. */
  get progress(): number {
    return this.holding && !this.done ? Math.min(1, this.held / this.hold) : 0;
  }

  private finish(o: ListenOutcome): ListenOutcome {
    this.done = true;
    return o;
  }
}
