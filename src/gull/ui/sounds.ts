/**
 * (mixdown, O-127) The interface's sounds, from one listener at the root: it hears what the hand did (the focus moved, a
 * control pressed, turned or refused) and what the screen did of it (a card opened, one gone back to, the game paused),
 * and asks for one sound, the one that tells the most. No screen calls it. The same by keyboard, pad, mouse and thumb,
 * because it goes by what happened to the controls and not by the device; nothing for a pointer that only crosses.
 *
 * A control may say its own with `data-sound` ('begin' on what starts a file, 'none' for silence). Only what is on a
 * card counts: the thumbs' buttons on the glass fly the gull. The rules are here and pure enough to test
 * (tests/gull/uiSounds.test.ts); the sounds are in app/sound/fx/defs/desk.ts.
 */
export type UiSound = 'move' | 'press' | 'back' | 'open' | 'begin' | 'tick' | 'refuse' | 'pause' | 'resume';

const CARD = '[role="dialog"], [role="alertdialog"], [data-pad-layer]';
const CONTROL = 'button, a[href], summary, [role="tab"], [data-sound]';

/** A run through a list or along a slider is thinned to this (ms), and each after the first steps back by this much, so far (dB). */
export const RUN_MS = { move: 70, tick: 55 };
export const RUN_DB = { step: -1.5, most: -6 };
/** Within this long after it nothing lesser is said (ms): one act, one sound. */
export const HUSH_MS = 60;

/** Which of a run is heard, and how loud: undefined, not at all. */
export class Run {
  private last = -Infinity;
  private n = 0;
  at(now: number, gapMs: number): number | undefined {
    if (now - this.last < gapMs) return undefined;
    this.n = now - this.last < 260 ? this.n + 1 : 0;
    this.last = now;
    return Math.max(RUN_DB.most, this.n && this.n * RUN_DB.step);
  }
}

/** The cards gone through: one not seen since the start is opened; one come back to is gone back to. */
export class Trail {
  private readonly ids: string[] = [];
  /** The card on top now, or none; what that is to somebody reading. */
  to(id: string | undefined): 'open' | 'back' | undefined {
    if (id === undefined) {
      this.ids.length = 0;
      return undefined;
    }
    const i = this.ids.lastIndexOf(id);
    if (i === this.ids.length - 1 && i >= 0) return undefined;
    if (i >= 0) {
      this.ids.length = i + 1;
      return 'back';
    }
    this.ids.push(id);
    return 'open';
  }
}

/** How far up its range a slider is, as a play rate: a tick at the top is a little higher than one at the bottom. */
export function tickRate(el: { min: string; max: string; value: string }): number {
  const lo = +(el.min || 0);
  const hi = +(el.max || 100);
  return hi > lo ? 0.9 + (0.22 * (+el.value - lo)) / (hi - lo) : 1;
}

/** What is up on the glass in play, as far as it is heard (game.ts GameState). */
export interface Plates {
  radio?: number;
  /** The newest line of the feed, a headline that is no alarm, a photograph. */
  slip?: number;
  headline?: number;
  photo?: string;
}

/**
 * What a change of the plates sounds like: the radio opening for a line and closing after the last of a run of them, a
 * slip into the feed, a headline typed, a photograph out of the dish. An alarm has its own cue from the mission.
 */
export function platesSaid(was: Plates, now: Plates): string[] {
  const out: string[] = [];
  if (now.radio !== undefined && was.radio === undefined) out.push('radio_open');
  else if (now.radio === undefined && was.radio !== undefined) out.push('radio_close');
  if (now.headline !== undefined && now.headline !== was.headline) out.push('typed');
  if (now.photo !== undefined && now.photo !== was.photo) out.push('photo');
  if (now.slip !== undefined && now.slip > (was.slip ?? -1) && !out.length) out.push('slip');
  return out;
}

export interface Watched {
  state: { screen: string; gate: string; msg: { radio?: { id: number }; feed: readonly { id: number }[]; stamp?: { id: number; tone: string; kind: string } }; print?: { id: string } };
  subscribe(fn: () => void): () => void;
  audio: { unlock(): void; desk(name: string, gainDb?: number, rate?: number): void; play(name: string, at?: undefined, gainDb?: number, rate?: number): void; sinceCue?: number };
}

/** Listen at `root` (the application's own element) until the function returned is called. */
export function watchSounds(root: HTMLElement, game: Watched): () => void {
  const doc = root.ownerDocument;
  const run = { move: new Run(), tick: new Run() };
  const trail = new Trail();
  // Nothing before the first gesture: the game opens its title of itself.
  let woken = false;
  let hush = -Infinity;
  let downAt = -Infinity;
  let moving: ReturnType<typeof setTimeout> | undefined;
  let owed: ReturnType<typeof setTimeout> | undefined;
  let gate = game.state.screen === 'playing' ? game.state.gate : '';

  const say = (what: UiSound, gainDb = 0, rate = 1, forMs = HUSH_MS) => {
    if (!woken || doc.hidden) return;
    clearTimeout(moving);
    clearTimeout(owed);
    hush = performance.now() + forMs;
    game.audio.desk(`ui_${what}`, gainDb, rate);
  };
  const quiet = () => performance.now() < hush;

  /** The card on top, by its name, its view and its heading: two views of one card are two sheets. */
  const cardNow = (): string | undefined => {
    const all = root.querySelectorAll<HTMLElement>(CARD);
    const top = all[all.length - 1];
    return top && `${top.getAttribute('aria-label') ?? ''}|${top.dataset['view'] ?? ''}|${top.querySelector('h1, h2')?.textContent ?? ''}`;
  };
  /** A file has been begun: the card that comes of it, however long the town takes, is part of that. */
  let begun = false;
  const look = () => {
    const turn = trail.to(cardNow());
    if (turn && begun) begun = false;
    else if (turn && !quiet()) say(turn);
  };

  /** The first gesture turns the sound on, whatever it lands on, but not while the town is being laid out. (A finger's gesture is its click; a mouse's is the press.) */
  const wake = () => {
    if (game.state.screen === 'loading' || game.state.screen === 'error') return;
    woken = true;
    game.audio.unlock();
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') woken ||= game.state.screen !== 'loading';
    else wake();
    downAt = performance.now();
    // A locked file is a button that takes no click: the pointer goes down on it, and that is all.
    const shut = (e.target as Element | null)?.closest?.('button');
    if (shut?.disabled && shut.closest(CARD)) say('refuse');
  };
  const onClick = (e: Event) => {
    wake();
    const el = (e.target as Element | null)?.closest?.(CONTROL);
    if (!el?.closest(CARD) || !root.contains(el)) return;
    const own = el.getAttribute('data-sound');
    if (own === 'none') return;
    // Said at once: what follows may take a second (a file being laid out). The card it brings adds nothing.
    if (own) {
      begun = own === 'begin';
      return say(own as UiSound, 0, 1, begun ? 1500 : HUSH_MS);
    }
    // A choice among several is a switch.
    if (el.hasAttribute('aria-pressed')) return say('tick');
    // Anything else is a key pressed, unless it brings a card or a pause: seen when the click is done.
    clearTimeout(owed);
    owed = setTimeout(() => {
      look();
      if (!quiet()) say('press');
    }, 0);
  };
  const onInput = (e: Event) => {
    const el = e.target;
    if (el instanceof HTMLInputElement && el.type === 'range') {
      const db = run.tick.at(performance.now(), RUN_MS.tick);
      if (db !== undefined) say('tick', db, tickRate(el));
    }
  };
  const onChange = (e: Event) => {
    const el = e.target;
    if (el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio'))) say('tick', 0, el instanceof HTMLInputElement && el.type === 'checkbox' && !el.checked ? 0.94 : 1);
  };
  const onFocus = (e: FocusEvent) => {
    // From one control to another of the same card: a hand moved it. A card that opens takes the focus from elsewhere, or from nothing.
    const from = e.relatedTarget as Element | null;
    const card = (e.target as Element).closest?.(CARD);
    if (!card || !from || from.closest(CARD) !== card) return;
    // The focus that a press takes with it is part of the press.
    if (performance.now() - downAt < 100) return;
    clearTimeout(moving);
    // After whatever else this act does (an arrow among choices moves and chooses).
    moving = setTimeout(() => {
      if (quiet()) return;
      const db = run.move.at(performance.now(), RUN_MS.move);
      if (db !== undefined) say('move', db, 1, 0);
    }, 0);
  };
  let plates: Plates = {};
  let slipDue: ReturnType<typeof setTimeout> | undefined;
  const onPlates = () => {
    const { screen, gate: g, msg, print } = game.state;
    if (screen !== 'playing') {
      plates = {};
      return;
    }
    if (g !== 'flying') return;
    const now: Plates = { radio: msg.radio?.id, slip: msg.feed.length ? Math.max(...msg.feed.map((x) => x.id)) : undefined, headline: msg.stamp?.kind === 'banner' ? msg.stamp.id : undefined, photo: print?.id };
    now.slip = Math.max(now.slip ?? -1, plates.slip ?? -1);
    for (const name of platesSaid(plates, now)) {
      if (name !== 'slip') game.audio.play(name);
      else {
        // A slip that comes with a cue of the mission's own is that cue's: it waits a moment to see, and then says nothing.
        clearTimeout(slipDue);
        slipDue = setTimeout(() => {
          if ((game.audio.sinceCue ?? 9) > 0.35) game.audio.play('slip');
        }, 90);
      }
    }
    plates = now;
  };
  const onState = () => {
    onPlates();
    const now = game.state.screen === 'playing' ? game.state.gate : '';
    if (now === gate) return;
    const was = gate;
    gate = now;
    if (now === 'paused') say('pause', 0, 1, 250);
    else if (was === 'paused' && now === 'flying') say('resume', 0, 1, 250);
  };

  doc.addEventListener('pointerdown', onDown, true);
  doc.addEventListener('keydown', wake, true);
  root.addEventListener('click', onClick, true);
  root.addEventListener('input', onInput, true);
  root.addEventListener('change', onChange, true);
  root.addEventListener('focusin', onFocus);
  const off = game.subscribe(onState);
  // The cards are the root's own children (App.tsx): opened, shut or changed for another, by a key or the pad as by a click.
  const cards = new MutationObserver(look);
  cards.observe(root, { childList: true });
  return () => {
    clearTimeout(moving);
    clearTimeout(owed);
    clearTimeout(slipDue);
    cards.disconnect();
    off();
    doc.removeEventListener('pointerdown', onDown, true);
    doc.removeEventListener('keydown', wake, true);
    root.removeEventListener('click', onClick, true);
    root.removeEventListener('input', onInput, true);
    root.removeEventListener('change', onChange, true);
    root.removeEventListener('focusin', onFocus);
  };
}
