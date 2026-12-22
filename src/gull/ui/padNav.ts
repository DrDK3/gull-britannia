/**
 * The gamepad on the cards and menus: the thin DOM layer over app/padMenu.ts, which makes every decision. The
 * controller (game.ts) hands it the pad on each poll while the gull is not flying, and each button that goes down.
 *
 * It works on the card on top only (the last open dialog in the page: a confirmation inside the pause menu, a sheet,
 * the Ready gate), never on anything underneath. It moves the focus with element.focus() and acts with
 * element.click() or the control's own value and input event: it sends no keyboard or mouse event of its own.
 *
 * While the pad is the device in use (GameState.device), the focus is kept on the card on top: if it falls off (a
 * card's content was replaced), it goes back to the control a keyboard player would get, the card's
 * [data-autofocus] control or else its first. A key press or a click hands the device back to the keyboard.
 */
import type { GullGame, PadMenuDriver } from '../app/game';
import type { PadLike } from '../app/input';
import { RepeatTimer, acceptAction, backAction, cycleIndex, moveFocus, padDirection, readMenuSticks, scrollStep, sideways, stepRange, type ControlKind, type Dir, type Rect } from '../app/padMenu';
import { dialogCloser } from './dialog';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
/** What counts as a card on top: the dialogs, and any overlay marked for the pad (the "picture has gone" notice). */
const LAYERS = '[role="dialog"], [role="alertdialog"], [data-pad-layer]';

const shown = (el: Element): el is HTMLElement => {
  if (!(el instanceof HTMLElement)) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** The card on top: the last open dialog in the page (a dialog inside another comes after it). */
export function topLayer(): HTMLElement | undefined {
  const all = [...document.querySelectorAll(LAYERS)].filter(shown);
  return all[all.length - 1];
}

/** The card's controls, in the tab order of the page. */
function controls(top: HTMLElement): HTMLElement[] {
  // Not the ones taken out of the tab order (a tab list's other tabs: left and right reach them).
  return [...top.querySelectorAll(FOCUSABLE)].filter((el): el is HTMLElement => shown(el) && (el as HTMLElement).tabIndex >= 0 && !(el as HTMLButtonElement).disabled && !el.closest('fieldset:disabled'));
}

/** The control a keyboard player gets when the card opens: its [data-autofocus] control, else its first. */
function firstControl(top: HTMLElement): HTMLElement | undefined {
  const auto = [...top.querySelectorAll('[data-autofocus]')].find((el) => shown(el) && !(el as HTMLButtonElement).disabled);
  // Not a control that stands aside at the card's head (the sound's switch, data-aside), unless it is the only one.
  const all = controls(top);
  return (auto as HTMLElement | undefined) ?? all.find((el) => !el.hasAttribute('data-aside')) ?? all[0];
}

export function controlKind(el: Element): ControlKind {
  if (el.hasAttribute('data-pad-begin')) return 'begin';
  if (el instanceof HTMLInputElement) return el.type === 'range' ? 'slider' : el.type === 'checkbox' || el.type === 'radio' ? 'checkbox' : 'other';
  if (el instanceof HTMLSelectElement) return 'select';
  const role = el.getAttribute('role');
  if (role === 'tab') return 'tab';
  if (el instanceof HTMLButtonElement && el.hasAttribute('aria-pressed') && el.parentElement?.getAttribute('role') === 'group') return 'choice';
  if (el instanceof HTMLAnchorElement) return 'link';
  if (el instanceof HTMLButtonElement || el.tagName === 'SUMMARY') return 'button';
  if (el.hasAttribute('tabindex')) return 'scroller';
  return 'other';
}

const rect = (el: HTMLElement): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
};

/** Set a form control's value as the browser would, so that React's onChange hears it. */
function setValue(el: HTMLInputElement | HTMLSelectElement, value: string, events: string[]): void {
  const proto = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLSelectElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value);
  for (const type of events) el.dispatchEvent(new Event(type, { bubbles: true }));
}

const scrollable = (el: HTMLElement) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY);

/** The part of the card that scrolls round a control, if any (the card itself may be it). */
function scrollerOf(el: HTMLElement, top: HTMLElement): HTMLElement | undefined {
  for (let at = el.parentElement; at; at = at === top ? null : at.parentElement) if (scrollable(at)) return at;
  return undefined;
}

/**
 * Where a control is, for moving between controls: where it is on screen if it can be seen; if it is scrolled out of
 * sight in a part of the card that scrolls, a thin strip at that part's near edge, still in their order (the one
 * nearest the edge nearest it), so that moving that way meets it next and scrolls it into view.
 */
function seen(el: HTMLElement, top: HTMLElement): Rect {
  const r = rect(area(el));
  const s = scrollerOf(el, top);
  if (!s) return r;
  const v = rect(s);
  const SQUEEZE = 0.001;
  if (r.top >= v.bottom - 1) {
    const y = v.bottom + 0.5 + (r.top - v.bottom) * SQUEEZE;
    return { left: r.left, right: r.right, top: y, bottom: y + 0.5 };
  }
  if (r.bottom <= v.top + 1) {
    const y = v.top - 0.5 - (v.top - r.bottom) * SQUEEZE;
    return { left: r.left, right: r.right, top: y - 0.5, bottom: y };
  }
  return r;
}

/**
 * The area a control takes on the card, as the eye reads it: a checkbox or slider with its label (the whole line),
 * and the one tab of a tab list that takes the focus as the whole list (the others are reached with left and right).
 */
function area(el: HTMLElement): HTMLElement {
  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
    const label = el.closest('label');
    if (label) return label;
  }
  if (el.getAttribute('role') === 'tab') {
    const list = el.closest<HTMLElement>('[role="tablist"]');
    if (list && [...list.querySelectorAll<HTMLElement>('[role="tab"]')].some((t) => t.tabIndex < 0)) return list;
  }
  return el;
}

export class PadMenus implements PadMenuDriver {
  private readonly timer = new RepeatTimer();
  private held: Dir | undefined;
  private scrollRest = 0;
  private readonly toKeys = (e: Event) => {
    if (e.isTrusted && this.game.state.device === 'pad') this.game.setDevice('keys');
  };

  constructor(private readonly game: GullGame) {
    // A key or a click hands the prompts back to the keyboard and mouse (a moved mouse alone does not).
    window.addEventListener('keydown', this.toKeys, true);
    window.addEventListener('pointerdown', this.toKeys, true);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.toKeys, true);
    window.removeEventListener('pointerdown', this.toKeys, true);
  }

  press(code: string): void {
    const on = this.game.input.actionsOn(code);
    if (on.includes('accept')) this.accept();
    else if (on.includes('cancel')) this.back();
  }

  poll(pad: PadLike, codes: readonly string[], dt: number): void {
    const s = readMenuSticks(pad);
    this.held = padDirection(codes, s.x, s.y, this.held);
    const go = this.timer.update(this.held, dt);
    if (go) {
      this.game.setDevice('pad');
      this.move(go);
    }
    this.scrollRest += scrollStep(s.scroll, dt);
    const px = Math.trunc(this.scrollRest);
    if (px) {
      this.scrollRest -= px;
      this.game.setDevice('pad');
      this.scroll(px);
    } else if (!scrollStep(s.scroll, 1)) this.scrollRest = 0;
    if (this.game.state.device === 'pad') this.keepFocus();
  }

  /** The focus is on the card on top, or goes back to its first control. */
  private keepFocus(): HTMLElement | undefined {
    const top = topLayer();
    if (!top) return undefined;
    const at = document.activeElement;
    if (at instanceof HTMLElement && at !== top && top.contains(at)) return at;
    const first = firstControl(top);
    if (first) this.focus(first);
    return undefined;
  }

  private focus(el: HTMLElement): void {
    // focusVisible: the ring shows for a focus moved by the pad (Chromium and Firefox; the gb-pad class does it too).
    el.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    // At once, never smoothly: nothing moves for reduced motion, and a smooth scroll lags behind a slow frame.
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    // Again once the page has caught up: the first press of the pad brings up its prompts, which shortens the card.
    setTimeout(() => {
      if (document.activeElement === el) el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    }, 60);
  }

  private move(dir: Dir): void {
    const top = topLayer();
    if (!top) return;
    const el = this.keepFocus();
    // The first press with the focus off the card only brings it back.
    if (!el) return;
    // Measured from where the focus can be seen (a card opens with its first control perhaps scrolled out of sight).
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    // A part that scrolls and takes the focus only for the keyboard's sake (a sheet's body) is not a stop: the right
    // stick scrolls it. A control scrolled out of sight in another part counts as at that part's edge, so it can be
    // reached, and is scrolled into view when it is.
    const items = controls(top).filter((x) => controlKind(x) !== 'scroller');
    const at = items.indexOf(el);
    if (at >= 0) {
      const kind = controlKind(el);
      const side = sideways(kind, dir);
      if (side.act === 'step' && el instanceof HTMLInputElement) {
        const step = el.step === 'any' || !el.step ? 1 : +el.step;
        const v = stepRange(+el.value, el.min === '' ? 0 : +el.min, el.max === '' ? 100 : +el.max, step, side.delta);
        if (String(v) !== el.value) setValue(el, String(v), ['input', 'change']);
        return;
      }
      if (side.act === 'option' && el instanceof HTMLSelectElement) {
        this.option(el, side.delta, false);
        return;
      }
      if (side.act === 'sibling') {
        const group = el.closest(kind === 'tab' ? '[role="tablist"]' : '[role="group"]');
        const all = group ? [...group.querySelectorAll<HTMLElement>(kind === 'tab' ? '[role="tab"]' : 'button[aria-pressed]')].filter(shown) : [];
        const next = all[all.indexOf(el) + side.delta];
        if (next) {
          this.focus(next);
          next.click();
        }
        return;
      }
    }
    const j = moveFocus(at, items.map((x) => seen(x, top)), dir);
    if (j >= 0 && items[j] !== el) this.focus(items[j]!);
  }

  private option(el: HTMLSelectElement, delta: -1 | 1, wrap: boolean): void {
    const opts = [...el.options];
    const i = el.selectedIndex;
    const j = cycleIndex(i, opts.length, delta, wrap, opts.map((o) => o.disabled));
    if (j !== i) setValue(el, opts[j]!.value, ['change']);
  }

  private accept(): void {
    const top = topLayer();
    if (!top) return;
    const el = document.activeElement;
    if (!(el instanceof HTMLElement) || el === top || !top.contains(el)) {
      // At the Ready gate A flies whatever has the focus, as it always has; elsewhere it first finds the focus.
      const begin = top.querySelector('[data-pad-begin]');
      if (begin) this.game.begin('pad');
      else this.keepFocus();
      return;
    }
    const act = acceptAction(controlKind(el));
    if (act === 'begin') this.game.begin('pad');
    else if (act === 'click') el.click();
    else if (act === 'next-option' && el instanceof HTMLSelectElement) this.option(el, 1, true);
  }

  private back(): void {
    const top = topLayer();
    if (!top) return;
    const close = dialogCloser(top);
    if (backAction(top.hasAttribute('data-pad-ready') ? 'ready' : 'card', !!close) === 'close') close!();
  }

  /** The right stick: the scrolling part of the card on top, nearest the focus. */
  private scroll(px: number): void {
    const top = topLayer();
    if (!top) return;
    let target: HTMLElement | undefined;
    for (let at = document.activeElement instanceof HTMLElement && top.contains(document.activeElement) ? document.activeElement : null; at && !target; at = at === top ? null : at.parentElement) if (scrollable(at)) target = at;
    target ??= [top.querySelector<HTMLElement>('.gb-sheet-body'), top.closest<HTMLElement>('.gb-card'), top].find((x): x is HTMLElement => !!x && scrollable(x));
    if (target) target.scrollTop += px;
  }
}
