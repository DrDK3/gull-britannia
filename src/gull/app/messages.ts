/**
 * One message system for everything the game says in play: six kinds of message, five fixed places on the screen, and
 * a rule for each place, so that nothing is ever drawn over anything else.
 *
 *   kind        slot     where                  rule
 *   radio       radio    bottom centre          one line at a time, at reading speed, queued by priority
 *   prompt      prompt   above the radio        one instruction, the coach's (coach.ts): set, not queued
 *   objective   order    in the orders card     a change of orders ("Done: …", "New order: …"), one at a time
 *   toast       feed     under the orders card  small events: one on show, the newest; repeats merge; logged
 *   alert       stamp    top centre             SPOTTED and the like: shown at once, a banner gives way
 *   banner      stamp    top centre             announcements: wait for an alert to clear
 *
 * A slot holds one thing (the feed, three), so two messages can only meet in a queue, never on the screen. The
 * interface lays the slots out so that they cannot overlap each other (gull.css), and the browser layout test checks
 * that at three screen sizes.
 *
 * Pure: no DOM and no clock of its own. The controller calls step(dt) with real seconds while the player is flying,
 * so a paused game pauses its messages, and a slowed game (the game-speed assist) does not slow the reading.
 */
import type { MissionEvent, Tone } from '../game/mission';

/** Radio is read at about this many characters a second while flying… */
export const READING_CPS = 15;
/** …and no line is up for less than this (seconds). */
export const MIN_RADIO_S = 3;
/** A pause between radio lines (seconds), so that a change of line is seen. */
export const RADIO_GAP_S = 0.35;
/**
 * The radio's rule (U-3, the fourth review: nine lines in File 2's first ten seconds, four speakers at once). A line
 * that tells the player what to do (urgent, or normal) goes before a line that is colour (flavour). Colour is said
 * only into a quiet radio (nothing on the air or waiting, for COLOUR_QUIET_S), never over a lesson's prompt, and is
 * dropped once it has waited COLOUR_STALE_S, or as soon as keeping it would leave more than RADIO_BACKLOG_S of reading
 * waiting: a welcome said two minutes late is worse than none. Lines that teach are never dropped by this rule.
 */
export const RADIO_BACKLOG_S = 12;
export const COLOUR_QUIET_S = 1.5;
export const COLOUR_STALE_S = 15;
/**
 * Toasts on show at once (review 3, T-2: three stacked under the orders were a wall of paper at the moments that matter).
 * A new toast replaces the one on show once that has been up for TOAST_MIN_S; until then it waits, and only the newest
 * waits. Every toast is in the log (the pause sheet), so one replaced is not lost.
 */
export const FEED_MAX = 1;
/** A toast on show is not replaced before this (s): long enough to see that something happened, and its first words. */
export const TOAST_MIN_S = 1.5;

export type RadioPriority = 'urgent' | 'normal' | 'flavour';
const RANK: Record<RadioPriority, number> = { urgent: 0, normal: 1, flavour: 2 };

/**
 * Whether a batch of the mission's events comes at a moment when its radio lines are heard at once: with an alert
 * (spotted, the ladder rising, the papers dropped), or in the last two minutes of the mission's clock (the courier has
 * asked for his bill). The controller (game.ts) and the tests' stranger route the radio by it.
 */
export function momentIsUrgent(batch: readonly MissionEvent[], deadlineLeft: number | undefined, completed: boolean, lastS = 125): boolean {
  return (deadlineLeft !== undefined && deadlineLeft < lastS && !completed) || batch.some((e) => (e.type === 'banner' && (e.tone === 'bad' || e.tone === 'warn')) || (e.type === 'toast' && e.tone === 'bad'));
}

/** A line's priority on the radio: its own, as the story wrote it, made urgent at an urgent moment unless it is only flavour. */
export function radioPriorityOf(asked: RadioPriority | undefined, urgent: boolean): RadioPriority {
  const a = asked ?? 'normal';
  return a !== 'flavour' && urgent ? 'urgent' : a;
}

/** How long a line stays up (seconds): reading time at `pace` (1 is normal; 1.5 is half as long again). */
export function readingTime(text: string, pace = 1): number {
  return Math.max(MIN_RADIO_S, text.length / READING_CPS) * pace;
}

export interface RadioView {
  id: number;
  speaker: string;
  text: string;
  /** Shown again at the player's request. */
  repeat: boolean;
}

export interface StampView {
  id: number;
  text: string;
  tone: Tone;
  kind: 'alert' | 'banner';
}

export interface OrderNotice {
  id: number;
  text: string;
  change: 'done' | 'new' | 'failed';
}

export interface ToastView {
  id: number;
  text: string;
  tone: Tone;
  /** How many times it has happened while on show ("×2"). */
  count: number;
}

export interface PromptView {
  id: string;
  /** Text with `{action}` tokens: the interface draws the bindings. */
  text: string;
  kind: 'lesson' | 'reminder' | 'action';
  nudged: boolean;
  /** A lesson's prompt that is only a wait (the coach's `Lesson.idle`): colour may be said over it. */
  idle?: boolean;
}

/** What is on show now. Replaced, never changed in place, so the interface can compare by identity. */
export interface MessageView {
  radio?: RadioView;
  prompt?: PromptView;
  order?: OrderNotice;
  feed: ToastView[];
  stamp?: StampView;
}

export interface LogEntry {
  id: number;
  /** Mission time (seconds) when it was said. */
  t: number;
  kind: 'radio' | 'alert' | 'banner' | 'objective' | 'toast';
  speaker?: string;
  text: string;
}

interface QueuedRadio extends RadioView {
  priority: RadioPriority;
  /** Cut off by an urgent line, and waiting to be heard again. */
  cut?: boolean;
  /** (latefiles) Its order is done, or its moment past: a line cut off is not heard again then. */
  moot?: () => boolean;
  /** Seconds spent waiting in the queue. */
  waited: number;
}

interface Timed<T> {
  item: T;
  left: number;
  /** Seconds on show so far. */
  up?: number;
}

/** (secondlook) A line that has lost its point stays up this long at least (s): never a flash of words. */
export const MOOT_UP_S = 2;

export class MessageBus {
  /** Reading-time multiplier: 1 is 15 characters a second; 1.5 and 2 leave lines up longer. */
  pace = 1;
  /** Tests and screenshots: nothing times out while this is set. */
  hold = false;
  /** Mission time (seconds), stamped onto log entries: the controller keeps it current. */
  now = 0;
  /** How many characters of a text the player reads: the controller counts a `{token}` as the label drawn for it. */
  measure: (text: string) => number = (text) => text.length;
  /** Everything said on the radio and every alert, banner and change of orders, oldest first. */
  readonly log: LogEntry[] = [];
  view: MessageView = { feed: [] };

  private seq = 0;
  private radioNow: (Timed<QueuedRadio> & { total: number }) | undefined;
  private radioGap = 0;
  /** Seconds since the last line went off the air (the radio quiet), for colour. */
  private radioQuiet = Infinity;
  private readonly radioQueue: QueuedRadio[] = [];
  private lastRadio: QueuedRadio | undefined;
  private feed: Timed<ToastView>[] = [];
  private readonly feedQueue: ToastView[] = [];
  private stampNow: Timed<StampView> | undefined;
  private stampWaiting: (Timed<StampView> & { waited: number }) | undefined;
  private orderNow: Timed<OrderNotice> | undefined;
  private readonly orderQueue: OrderNotice[] = [];
  private prompt: PromptView | undefined;
  private dirty = false;

  /** (landfall, O-128 1c) Into the log and nowhere else: what another plate on the screen already says. */
  note(kind: LogEntry['kind'], text: string): void {
    this.log.push({ id: ++this.seq, t: this.now, kind, text });
  }

  // ------------------------------------------------------------------ radio

  /** A line on the radio. Urgent lines are heard at once; the rest in turn. */
  radio(speaker: string, text: string, priority: RadioPriority = 'normal', moot?: () => boolean): void {
    const line: QueuedRadio = { id: ++this.seq, speaker, text, repeat: false, priority, waited: 0, ...(moot ? { moot } : {}) };
    this.log.push({ id: line.id, t: this.now, kind: 'radio', speaker, text });
    this.lastRadio = line;
    this.enqueueRadio(line);
  }

  private enqueueRadio(line: QueuedRadio): void {
    const cur = this.radioNow;
    if (!cur && this.radioGap <= 0 && !this.radioQueue.length && (line.priority !== 'flavour' || this.colourMay())) {
      this.showRadio(line);
      return;
    }
    if (cur && cur.left === cur.total && cur.item.priority === 'flavour' && line.priority !== 'flavour') {
      // Colour that went up this very moment, and a line that teaches arrives with it: the teaching first.
      this.insertRadio({ ...cur.item, waited: 0 }, true);
      this.showRadio(line);
      return;
    }
    if (cur && line.priority === 'urgent' && cur.item.priority !== 'urgent') {
      // Interrupt. A line cut off in its first two thirds is heard again afterwards.
      // (latefiles) Once: where to drop it was said five times over the cruiser, and twice more after the drop.
      if (cur.left > cur.total / 3 && !cur.item.cut) this.insertRadio({ ...cur.item, waited: 0, cut: true }, true);
      this.showRadio(line);
      this.makeRoom();
      return;
    }
    this.insertRadio(line, false);
    this.makeRoom();
    // Too much waiting to be said: the least urgent, oldest line goes (it is still in the log).
    while (this.radioQueue.length > 5) {
      let drop = 0;
      for (let i = 1; i < this.radioQueue.length; i++) if (RANK[this.radioQueue[i]!.priority] > RANK[this.radioQueue[drop]!.priority]) drop = i;
      this.radioQueue.splice(drop, 1);
    }
  }

  /**
   * (U-3) Colour that no longer fits: while more than RADIO_BACKLOG_S of reading waits, the oldest colour goes. Lines
   * that teach are held back by the mission until there is room (Mission.say), but urgent lines are not: while one is
   * on the air or waiting and the reading still does not fit, a line it cut off goes, then the oldest that teaches,
   * then the oldest urgent line waiting behind a newer one. Each is still in the log.
   */
  private makeRoom(): void {
    const q = this.radioQueue;
    while (this.radioBacklog > RADIO_BACKLOG_S) {
      const i = q.findIndex((x) => x.priority === 'flavour');
      if (i < 0) break;
      q.splice(i, 1);
    }
    const pressed = () => this.radioNow?.item.priority === 'urgent' || q.some((x) => x.priority === 'urgent');
    while (this.radioBacklog > RADIO_BACKLOG_S && pressed()) {
      let i = q.findIndex((x) => x.priority === 'normal' && x.cut);
      if (i < 0) i = q.findIndex((x) => x.priority === 'normal');
      if (i < 0) break;
      q.splice(i, 1);
    }
    // (finish) Urgent lines alone that still do not fit (an alarm's rungs in one second): the newest has the news, so
    // the older ones waiting go.
    while (this.radioBacklog > RADIO_BACKLOG_S) {
      const i = q.findIndex((x) => x.priority === 'urgent');
      if (i < 0 || !q.slice(i + 1).some((x) => x.priority === 'urgent')) break;
      q.splice(i, 1);
    }
  }

  /** Into the queue by priority, first come first served within one (or at the head of its priority). */
  private insertRadio(line: QueuedRadio, atHead: boolean): void {
    const rank = RANK[line.priority];
    let i = 0;
    while (i < this.radioQueue.length && (atHead ? RANK[this.radioQueue[i]!.priority] < rank : RANK[this.radioQueue[i]!.priority] <= rank)) i++;
    this.radioQueue.splice(i, 0, line);
  }

  private showRadio(line: QueuedRadio): void {
    const total = Math.max(MIN_RADIO_S, this.measure(line.text) / READING_CPS) * this.pace;
    this.radioNow = { item: line, left: total, total };
    this.radioGap = 0;
    this.radioQuiet = 0;
    this.dirty = true;
  }

  /**
   * (lastfiles, D46) A story's turn is to be said: the colour on the air and every line of colour waiting goes (each is
   * still in the log). A line that teaches is never touched.
   */
  dropColour(): void {
    for (let i = this.radioQueue.length - 1; i >= 0; i--) if (this.radioQueue[i]!.priority === 'flavour') this.radioQueue.splice(i, 1);
    if (this.radioNow?.item.priority === 'flavour') {
      this.radioNow = undefined;
      this.radioGap = 0;
      this.dirty = true;
    }
  }

  /** Whether colour may be said now: a quiet radio and no lesson's prompt on show. */
  private colourMay(): boolean {
    return this.radioQuiet >= COLOUR_QUIET_S && (this.prompt?.kind !== 'lesson' || !!this.prompt.idle);
  }

  /** Say the last radio line again (the player asked). False when there has been none. */
  repeatLast(): boolean {
    const last = this.lastRadio;
    if (!last) return false;
    if (this.radioNow?.item.text === last.text && this.radioNow.item.speaker === last.speaker) {
      this.radioNow.left = this.radioNow.total;
      return true;
    }
    const again: QueuedRadio = { ...last, id: ++this.seq, repeat: true, priority: 'normal', waited: 0 };
    if (!this.radioNow) this.showRadio(again);
    else this.insertRadio(again, true);
    return true;
  }

  /** Lines waiting to be said (tests). */
  get radioWaiting(): number {
    return this.radioQueue.length;
  }

  /** Reading waiting behind the line on the air (s, at this pace): every queued line's reading time. */
  get radioBacklog(): number {
    let s = 0;
    for (const q of this.radioQueue) s += Math.max(MIN_RADIO_S, this.measure(q.text) / READING_CPS) * this.pace;
    return s;
  }

  /** The priority of the line on the air (tests). */
  get onAirPriority(): RadioPriority | undefined {
    return this.radioNow?.item.priority;
  }

  // ------------------------------------------------------------------ feed, stamp, orders, prompt

  /**
   * A small event: snatched, perched, +40 food. One on show at a time: the newest replaces it once it has been up for
   * TOAST_MIN_S, and waits till then (only the newest waits). Each is written in the log, except a sound's caption
   * ("[gulls]") and a repeat of one on show or waiting.
   */
  toast(text: string, tone: Tone = 'info'): void {
    const same = this.feed.find((f) => f.item.text === text && f.item.tone === tone);
    if (same) {
      same.item = { ...same.item, count: same.item.count + 1 };
      same.left = this.toastTime(text);
      this.dirty = true;
      return;
    }
    const waiting = this.feedQueue.find((f) => f.text === text && f.tone === tone);
    if (waiting) {
      waiting.count++;
      return;
    }
    const t: ToastView = { id: ++this.seq, text, tone, count: 1 };
    if (!text.startsWith('[')) this.log.push({ id: t.id, t: this.now, kind: 'toast', text });
    if (this.feed.length < FEED_MAX) {
      this.feed.push({ item: t, left: this.toastTime(text), up: 0 });
      this.dirty = true;
    } else {
      // Only the newest waits: what it replaces is in the log.
      this.feedQueue.length = 0;
      this.feedQueue.push(t);
    }
  }

  private toastTime(text: string): number {
    return Math.max(3.5, this.measure(text) / READING_CPS + 1.5) * this.pace;
  }

  /** A state the player must know about now: SPOTTED. Shown at once, for at least 2.5 s. */
  alert(text: string, tone: Tone = 'bad', dur = 2.5): void {
    const s: StampView = { id: ++this.seq, text, tone, kind: 'alert' };
    this.log.push({ id: s.id, t: this.now, kind: 'alert', text });
    const cur = this.stampNow;
    // A banner it interrupts comes back if it had time left.
    if (cur?.item.kind === 'banner' && cur.left > 1) this.stampWaiting = { ...cur, waited: 0 };
    this.stampNow = { item: s, left: Math.max(2.5, dur) * this.pace };
    this.dirty = true;
  }

  /** An announcement: FORMATION BROKEN. Waits for an alert to clear. */
  banner(text: string, tone: Tone = 'info', dur = 2.5): void {
    const s: StampView = { id: ++this.seq, text, tone, kind: 'banner' };
    this.log.push({ id: s.id, t: this.now, kind: 'banner', text });
    const timed = { item: s, left: Math.max(2, dur) * this.pace };
    if (this.stampNow?.item.kind === 'alert') this.stampWaiting = { ...timed, waited: 0 };
    else {
      this.stampNow = timed;
      this.dirty = true;
    }
  }

  /** A change of orders: an objective done or failed, or a new one to act on. */
  objective(text: string, change: OrderNotice['change']): void {
    const n: OrderNotice = { id: ++this.seq, text, change };
    this.log.push({ id: n.id, t: this.now, kind: 'objective', text: `${change === 'done' ? 'Done' : change === 'failed' ? 'Failed' : 'New order'}: ${text}` });
    if (this.orderNow) {
      this.orderQueue.push(n);
      if (this.orderQueue.length > 3) this.orderQueue.shift();
    } else this.showOrder(n);
  }

  private showOrder(n: OrderNotice): void {
    this.orderNow = { item: n, left: (n.change === 'new' ? 4.5 : 3) * this.pace };
    this.dirty = true;
  }

  /** The one instruction on show (the coach's), or none. */
  setPrompt(p: PromptView | undefined): void {
    const cur = this.prompt;
    if (cur?.id === p?.id && cur?.text === p?.text && cur?.nudged === p?.nudged && !!cur?.idle === !!p?.idle) return;
    this.prompt = p ? { id: p.id, text: p.text, kind: p.kind, nudged: p.nudged, idle: !!p.idle } : undefined;
    this.dirty = true;
  }

  // ------------------------------------------------------------------ time

  /** Advance by `dt` real seconds. Returns true when what is on show has changed (the view is then a new object). */
  step(dt: number): boolean {
    if (!this.hold && dt > 0) {
      this.stepRadio(dt);
      this.stepFeed(dt);
      this.stepStamp(dt);
      this.stepOrder(dt);
    }
    return this.flush();
  }

  private stepRadio(dt: number): void {
    for (const q of this.radioQueue) q.waited += dt;
    // Colour that has waited too long is no longer worth saying.
    for (let i = this.radioQueue.length - 1; i >= 0; i--) if (this.radioQueue[i]!.priority === 'flavour' && this.radioQueue[i]!.waited > COLOUR_STALE_S) this.radioQueue.splice(i, 1);
    const cur = this.radioNow;
    if (cur) {
      cur.left -= dt;
      // (secondlook) What it was about is done while it is being read (the clove hitch, with the Order in the beak): it
      // comes down, once it has been up MOOT_UP_S. It is in the log.
      if (cur.item.moot && cur.total - cur.left >= MOOT_UP_S && cur.item.moot()) cur.left = 0;
      if (cur.left > 0) return;
      this.radioNow = undefined;
      this.radioGap = this.radioQueue.length ? RADIO_GAP_S : 0;
      this.dirty = true;
      return;
    }
    this.radioQuiet += dt;
    if (this.radioGap > 0) {
      this.radioGap -= dt;
      if (this.radioGap > 0) return;
    }
    // (Colour, at the head of the queue, only when nothing that teaches is waiting: it waits for a quiet radio.)
    while (this.radioQueue[0]?.cut && this.radioQueue[0].moot?.()) this.radioQueue.shift();
    const head = this.radioQueue[0];
    if (head && (head.priority !== 'flavour' || this.colourMay())) this.showRadio(this.radioQueue.shift()!);
  }

  private stepFeed(dt: number): void {
    let changed = false;
    for (const f of this.feed) {
      f.left -= dt;
      f.up = (f.up ?? 0) + dt;
    }
    // A toast waiting replaces the one on show once that one has been up a moment.
    if (this.feedQueue.length && this.feed.length >= FEED_MAX && this.feed.some((f) => (f.up ?? 0) >= TOAST_MIN_S)) {
      this.feed = this.feed.filter((f) => (f.up ?? 0) < TOAST_MIN_S);
      changed = true;
    }
    if (this.feed.some((f) => f.left <= 0)) {
      this.feed = this.feed.filter((f) => f.left > 0);
      changed = true;
    }
    while (this.feed.length < FEED_MAX && this.feedQueue.length) {
      const t = this.feedQueue.shift()!;
      this.feed.push({ item: t, left: this.toastTime(t.text), up: 0 });
      changed = true;
    }
    if (changed) this.dirty = true;
  }

  private stepStamp(dt: number): void {
    const w = this.stampWaiting;
    if (w) w.waited += dt;
    const cur = this.stampNow;
    if (cur) {
      cur.left -= dt;
      if (cur.left > 0) return;
      this.stampNow = undefined;
      this.dirty = true;
    }
    if (w && !this.stampNow) {
      this.stampWaiting = undefined;
      // Old news is not announced.
      if (w.waited < 6) {
        this.stampNow = { item: w.item, left: w.left };
        this.dirty = true;
      }
    }
  }

  private stepOrder(dt: number): void {
    const cur = this.orderNow;
    if (!cur) return;
    cur.left -= dt;
    if (cur.left > 0) return;
    this.orderNow = undefined;
    this.dirty = true;
    const next = this.orderQueue.shift();
    if (next) this.showOrder(next);
  }

  private flush(): boolean {
    if (!this.dirty) return false;
    this.dirty = false;
    const r = this.radioNow?.item;
    this.view = {
      radio: r ? { id: r.id, speaker: r.speaker, text: r.text, repeat: r.repeat } : undefined,
      prompt: this.prompt,
      order: this.orderNow?.item,
      feed: this.feed.map((f) => f.item),
      stamp: this.stampNow?.item,
    };
    return true;
  }

  /** Forget everything on show and waiting (a new operation). The log is emptied too unless `keepLog`. */
  clear(keepLog = false): void {
    this.radioNow = undefined;
    this.radioGap = 0;
    this.radioQuiet = Infinity;
    this.radioQueue.length = 0;
    this.lastRadio = undefined;
    this.feed = [];
    this.feedQueue.length = 0;
    this.stampNow = this.stampWaiting = undefined;
    this.orderNow = undefined;
    this.orderQueue.length = 0;
    this.prompt = undefined;
    if (!keepLog) this.log.length = 0;
    this.now = 0;
    this.view = { feed: [] };
    this.dirty = false;
  }
}
