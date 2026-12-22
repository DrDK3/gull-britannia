import { describe, expect, it } from 'vitest';
import { InputMap, actionGroups } from '../../src/gull/app/input';
import {
  HOLD_TO_BIND,
  ListenGuard,
  REPEAT_DELAY,
  REPEAT_EVERY,
  RepeatTimer,
  STICK_OFF,
  STICK_ON,
  acceptAction,
  backAction,
  cycleIndex,
  moveFocus,
  seenRects,
  nearest,
  padDirection,
  readMenuSticks,
  scrollStep,
  sideways,
  stepRange,
  stickDir,
  type Rect,
} from '../../src/gull/app/padMenu';

const box = (left: number, top: number, w: number, h: number): Rect => ({ left, top, right: left + w, bottom: top + h });

describe('moving the focus on a card with the pad', () => {
  // The title's list: full-width buttons, one under another.
  const list = [box(0, 0, 400, 40), box(0, 50, 400, 40), box(0, 100, 400, 40), box(0, 150, 400, 40)];

  it('goes down and up a list, and wraps round at the ends as Tab does', () => {
    expect(moveFocus(0, list, 'down')).toBe(1);
    expect(moveFocus(2, list, 'up')).toBe(1);
    expect(moveFocus(3, list, 'down')).toBe(0);
    expect(moveFocus(0, list, 'up')).toBe(3);
    // Sideways in a list there is nowhere to go: it stays.
    expect(moveFocus(1, list, 'left')).toBe(1);
    expect(moveFocus(1, list, 'right')).toBe(1);
  });

  it('with the focus nowhere on the card, goes to its first control; an empty card has none', () => {
    expect(moveFocus(-1, list, 'down')).toBe(0);
    expect(moveFocus(-1, [], 'down')).toBe(-1);
  });

  it('in a row of buttons, goes to the nearest one that way, not to the next in the tab order', () => {
    // A wide button with a row of three under it, and a fourth on the right of the wide one.
    const rects = [box(0, 0, 300, 40), box(0, 50, 95, 40), box(100, 50, 95, 40), box(200, 50, 95, 40), box(310, 0, 90, 40)];
    expect(moveFocus(0, rects, 'down')).toBe(1); // a tie under the wide button: the first in the tab order
    expect(moveFocus(1, rects, 'right')).toBe(2);
    expect(moveFocus(3, rects, 'left')).toBe(2);
    expect(moveFocus(3, rects, 'up')).toBe(0);
    expect(moveFocus(0, rects, 'right')).toBe(4);
    // From the right of the row, right finds the button above and to the right (index 4 is that way).
    expect(moveFocus(3, rects, 'right')).toBe(4);
  });

  it('meets the nearest control scrolled out of sight first, up and down (the title on a short screen)', () => {
    // A card that scrolls, 300 px of it in view. Scrolled out above: the sound's switch at the head (first in the
    // tab order) and File 1 under it. In view: Free flight. Scrolled out below: two forms in a row, then Credits.
    const card = { key: 'card', rect: box(0, 0, 400, 300) };
    const items = [
      { rect: box(300, -260, 90, 28), within: card }, // 0 the switch
      { rect: box(10, -220, 380, 200), within: card }, // 1 File 1
      { rect: box(10, 10, 380, 120), within: card }, // 2 Free flight
      { rect: box(10, 310, 185, 60), within: card }, // 3 Form 7G
      { rect: box(205, 310, 185, 60), within: card }, // 4 Form 27G
      { rect: box(10, 380, 380, 40), within: card }, // 5 Credits
    ];
    const rects = seenRects(items);
    expect(rects[2]).toEqual(items[2]!.rect);
    expect(moveFocus(2, rects, 'up')).toBe(1);
    expect(moveFocus(2, rects, 'down')).toBe(3);
    // With File 1 in view and only the switch above it, up from File 1 is the switch, and up again wraps to the last.
    const up = seenRects(items.map((x) => ({ ...x, rect: { ...x.rect, top: x.rect.top + 230, bottom: x.rect.bottom + 230 } })));
    expect(moveFocus(1, up, 'up')).toBe(0);
    expect(moveFocus(0, up, 'up')).toBe(5);
    expect(moveFocus(0, up, 'down')).toBe(1);
    // A row of two scrolled out of sight above a wide button (an end sheet's share row): up is the first of the row,
    // as it would be in view, and the second is to its right.
    const sheet = { key: 'sheet', rect: box(0, 0, 400, 200) };
    const endAt = (scrolled: number) =>
      seenRects(
        [box(10, -120, 185, 40), box(205, -120, 185, 40), box(10, -60, 380, 40), box(10, 20, 380, 40)].map((r) => ({
          rect: { ...r, top: r.top + scrolled, bottom: r.bottom + scrolled },
          within: sheet,
        })),
      ); // 0 Copy result, 1 Save card, 2 Open the medal case, 3 Proceed
    expect(moveFocus(3, endAt(0), 'up')).toBe(2);
    // The focus scrolls what it lands on into view: the medal case's button now in view, the row still out above.
    expect(endAt(70)[0]!.top).toBe(endAt(70)[1]!.top);
    expect(moveFocus(2, endAt(70), 'up')).toBe(0);
    expect(moveFocus(0, endAt(130), 'right')).toBe(1);
    // A control in no part that scrolls keeps its place.
    expect(seenRects([{ rect: box(0, -500, 10, 10) }])[0]).toEqual(box(0, -500, 10, 10));
  });

  it('in a grid (the remapping table), down keeps to the same column', () => {
    const cell = (r: number, c: number) => box(100 + c * 110, r * 50, 100, 40);
    const grid = [cell(0, 0), cell(0, 1), cell(0, 2), cell(1, 0), cell(1, 1), cell(1, 2)];
    expect(moveFocus(1, grid, 'down')).toBe(4);
    expect(moveFocus(5, grid, 'up')).toBe(2);
    expect(moveFocus(4, grid, 'left')).toBe(3);
  });

  it('prefers a control straight ahead to a nearer one off to the side', () => {
    const from = box(0, 0, 100, 40);
    const offSide = box(300, 45, 100, 40);
    const ahead = box(0, 120, 100, 40);
    expect(nearest(from, [offSide, ahead], 'down')).toBe(1);
    expect(nearest(from, [], 'down')).toBe(-1);
    // Something level with it is not "down".
    expect(nearest(from, [box(200, 0, 100, 40)], 'down')).toBe(-1);
  });
});

describe('a held direction', () => {
  it('moves at once, again after the first delay, then at a steady rate', () => {
    const t = new RepeatTimer();
    const fired: number[] = [];
    let time = 0;
    const dt = 1 / 60;
    for (let i = 0; i < 120; i++) {
      if (t.update('down', i === 0 ? 0 : dt)) fired.push(+time.toFixed(3));
      time += dt;
    }
    expect(fired[0]).toBe(0);
    expect(fired[1]).toBeGreaterThanOrEqual(REPEAT_DELAY - 0.02);
    expect(fired[1]).toBeLessThanOrEqual(REPEAT_DELAY + 0.02);
    expect(fired[2]! - fired[1]!).toBeCloseTo(REPEAT_EVERY, 1);
    // Two seconds: once, then (2 - 0.4) / 0.12 repeats, about 14.
    expect(fired.length).toBeGreaterThanOrEqual(13);
    expect(fired.length).toBeLessThanOrEqual(16);
  });

  it('starts again when the direction changes or is let go, and a long frame moves only once', () => {
    const t = new RepeatTimer();
    expect(t.update('down', 0)).toBe('down');
    expect(t.update('down', 0.1)).toBeUndefined();
    expect(t.update('right', 0.1)).toBe('right');
    expect(t.update(undefined, 0.1)).toBeUndefined();
    expect(t.update('right', 0.1)).toBe('right');
    expect(t.update('right', 5)).toBe('right');
    expect(t.update('right', 0)).toBeUndefined();
  });
});

describe('the stick on the cards', () => {
  it('has a dead zone: small pushes do nothing', () => {
    expect(stickDir(0.2, 0.1, undefined)).toBeUndefined();
    expect(stickDir(STICK_ON - 0.01, 0, undefined)).toBeUndefined();
    expect(stickDir(STICK_ON, 0, undefined)).toBe('right');
    expect(stickDir(0, -0.9, undefined)).toBe('up');
    expect(stickDir(-0.7, 0.2, undefined)).toBe('left');
    expect(stickDir(0.1, 0.8, undefined)).toBe('down');
  });

  it('has hysteresis: a held direction lasts until the stick is well back, so it does not chatter', () => {
    let held = stickDir(0.55, 0, undefined);
    expect(held).toBe('right');
    // Wobbling between 0.35 and 0.55 keeps it held (one move, then the repeat).
    for (const x of [0.45, 0.36, 0.5, 0.4]) {
      held = stickDir(x, 0, held);
      expect(held).toBe('right');
    }
    held = stickDir(STICK_OFF - 0.01, 0, held);
    expect(held).toBeUndefined();
    // A swing round to the other axis changes direction.
    expect(stickDir(0.4, 0.8, 'right')).toBe('down');
  });

  it('a D-pad button wins over the stick, and the sticks are read raw from the standard mapping', () => {
    expect(padDirection(['Pad13'], 0.9, 0, undefined)).toBe('down');
    expect(padDirection(['Pad0'], 0.9, 0, undefined)).toBe('right');
    expect(padDirection([], 0, 0, undefined)).toBeUndefined();
    expect(readMenuSticks({ buttons: [], axes: [0.1, -0.5, 0.3, 0.7] })).toEqual({ x: 0.1, y: -0.5, scroll: 0.7 });
  });

  it('the right stick scrolls, with a dead zone, faster the further it is pushed', () => {
    expect(scrollStep(0.1, 1)).toBe(0);
    expect(scrollStep(1, 0.5)).toBeCloseTo(450);
    expect(scrollStep(-1, 0.5)).toBeCloseTo(-450);
    expect(Math.abs(scrollStep(0.6, 1))).toBeLessThan(Math.abs(scrollStep(0.9, 1)));
  });
});

describe('what the buttons do on the cards', () => {
  it('left and right change a slider, a choice, a tab; otherwise they move', () => {
    expect(sideways('slider', 'right')).toEqual({ act: 'step', delta: 1 });
    expect(sideways('slider', 'left')).toEqual({ act: 'step', delta: -1 });
    expect(sideways('select', 'right')).toEqual({ act: 'option', delta: 1 });
    expect(sideways('tab', 'left')).toEqual({ act: 'sibling', delta: -1 });
    expect(sideways('choice', 'right')).toEqual({ act: 'sibling', delta: 1 });
    expect(sideways('button', 'right')).toEqual({ act: 'move' });
    expect(sideways('slider', 'down')).toEqual({ act: 'move' });
  });

  it('A activates as Enter or a click would; the fly button takes control with the pad', () => {
    expect(acceptAction('button')).toBe('click');
    expect(acceptAction('checkbox')).toBe('click');
    expect(acceptAction('tab')).toBe('click');
    expect(acceptAction('link')).toBe('click');
    expect(acceptAction('begin')).toBe('begin');
    expect(acceptAction('select')).toBe('next-option');
    expect(acceptAction('slider')).toBe('nothing');
    expect(acceptAction('scroller')).toBe('nothing');
  });

  it('B does what Escape does on the card on top, and nothing where Escape does nothing', () => {
    expect(backAction('card', true)).toBe('close');
    expect(backAction('card', false)).toBe('nothing'); // the title's main menu, the error card
    expect(backAction('ready', false)).toBe('nothing');
    expect(backAction('ready', true)).toBe('nothing');
    expect(backAction('listening', true)).toBe('listen');
    expect(backAction('none', true)).toBe('nothing');
  });

  it('a slider steps on its own steps and stays in range', () => {
    expect(stepRange(0.5, 0, 1, 0.05, 1)).toBe(0.55);
    expect(stepRange(0.1, 0, 1, 0.05, -1)).toBe(0.05);
    expect(stepRange(1, 0, 1, 0.05, 1)).toBe(1);
    expect(stepRange(0, 0, 1, 0.05, -1)).toBe(0);
    expect(stepRange(2.9, 0.5, 6, 0.1, 1)).toBe(3);
    expect(stepRange(70, 55, 95, 1, -1)).toBe(69);
    expect(stepRange(0.7, 0.7, 1, 0.05, 1)).toBe(0.75);
  });

  it('a list of choices moves on, stops at the ends sideways, wraps with A, and skips what cannot be chosen', () => {
    expect(cycleIndex(0, 3, 1, false)).toBe(1);
    expect(cycleIndex(2, 3, 1, false)).toBe(2);
    expect(cycleIndex(0, 3, -1, false)).toBe(0);
    expect(cycleIndex(2, 3, 1, true)).toBe(0);
    expect(cycleIndex(0, 3, 1, true, [false, true, false])).toBe(2);
    expect(cycleIndex(0, 1, 1, true)).toBe(0);
  });
});

describe('the remapping screen waiting for a pad button', () => {
  it('takes the next button pressed', () => {
    const g = new ListenGuard(['Pad1']);
    expect(g.down('Pad3')).toEqual({ bind: 'Pad3' });
    // Once decided, nothing more.
    expect(g.down('Pad2')).toBeUndefined();
  });

  it('a tap of the cancel button leaves it as it was', () => {
    const g = new ListenGuard(['Pad1']);
    expect(g.down('Pad1')).toBeUndefined();
    expect(g.tick(0.3)).toBeUndefined();
    expect(g.progress).toBeGreaterThan(0);
    expect(g.up('Pad1')).toEqual({ cancel: true });
  });

  it('holding the cancel button gives it that button', () => {
    const g = new ListenGuard(['Pad1']);
    g.down('Pad1');
    let out;
    for (let t = 0; t < HOLD_TO_BIND + 0.1 && !out; t += 1 / 60) out = g.tick(1 / 60);
    expect(out).toEqual({ bind: 'Pad1' });
    // Letting go afterwards does not cancel what was decided.
    expect(g.up('Pad1')).toBeUndefined();
  });

  it('other buttons pressed while the cancel button is down are not taken; a button let go that was never pressed is ignored', () => {
    const g = new ListenGuard(['Pad1']);
    expect(g.up('Pad0')).toBeUndefined(); // the A that started the wait, let go
    g.down('Pad1');
    expect(g.down('Pad2')).toBeUndefined();
    expect(g.up('Pad1')).toEqual({ cancel: true });
  });
});

describe('the menu actions in the input map', () => {
  it('choose and go back are A and B on the pad, Enter and Escape on the keyboard, in a group of their own', () => {
    const im = new InputMap();
    expect(im.label('accept', 'pad')).toBe('A');
    expect(im.label('cancel', 'pad')).toBe('B');
    expect(im.label('accept', 'keys')).toBe('Enter');
    expect(im.label('cancel', 'keys')).toBe('Esc');
    expect(actionGroups().find((g) => g.title === 'Menus')!.ids).toEqual(['accept', 'cancel']);
  });

  it('sharing A with flap and B with dive is not a clash: menus and flight are never live together', () => {
    const im = new InputMap();
    expect(im.conflicts()).toEqual([]);
    expect(im.clashes('accept')).toEqual([]);
    expect(im.clashes('flap')).toEqual([]);
    const r = im.bind('cancel', 'pad', 0, 'Pad2');
    expect(r.ok).toBe(true);
    expect(r.sharedWith).toEqual([]);
    // Two menu actions on one button do clash.
    expect(im.bind('cancel', 'pad', 0, 'Pad0').sharedWith).toEqual(['accept']);
    expect(im.conflicts().map((c) => c.actions)).toEqual([['accept', 'cancel']]);
  });

  it('is fixed on the keyboard, keeps a button on the pad, and never takes a D-pad button', () => {
    const im = new InputMap();
    expect(im.bind('accept', 'keys', 0, 'KeyJ').ok).toBe(false);
    expect(im.unbind('cancel', 'keys', 0)).toBe(false);
    expect(im.unbind('accept', 'pad', 0)).toBe(false);
    expect(im.bind('accept', 'pad', 0, 'Pad13').ok).toBe(false);
    expect(im.bind('accept', 'pad', 0, 'Pad3').ok).toBe(true);
    expect(im.label('accept', 'pad')).toBe('Y');
    // Saved and loaded; a saved file that tried to change the keyboard's Enter is ignored.
    const saved = im.save();
    saved.keys.accept = ['KeyJ'];
    const back = new InputMap(saved);
    expect(back.pad.accept).toEqual(['Pad3']);
    expect(back.keys.accept).toEqual(['Enter']);
    saved.pad.cancel = ['Pad14'];
    expect(new InputMap(saved).pad.cancel).toEqual(['Pad1']);
  });
});
