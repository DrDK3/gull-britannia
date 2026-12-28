/**
 * (encore) The plate of orders holds an order or is not there: once the orders of the day were done, free flight stood
 * "FREE FLIGHT: BREEZE" over the survey's plate with nothing under it. Asked for ({orders}), or on the full HUD, it says so.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Hud } from '../../src/gull/ui/Hud';
import { DEFAULT_SETTINGS } from '../../src/gull/app/settings';

const order = { id: 'order:a', text: 'Stand on the Old Battery', state: 'active', optional: false, current: true };
function plate(objectives: object[], o: { bill?: boolean; fullHud?: boolean; note?: object } = {}): string | undefined {
  const hud = { speedKmh: 0, height: 0, altitude: 0, mode: '', payload: 3, maxPayload: 3, heading: 0, conspicuous: { level: 'just a gull', reason: 'just a gull', value: 0 }, alert: { level: 0, name: 'calm', progress: 0 }, noticers: [], radioHelp: false, bill: o.bill };
  const st = { hud, msg: { feed: [], toasts: [], order: o.note }, gate: 'flying', objectives, operationTitle: 'Free flight: breeze', inputMode: 'keys', settings: { ...DEFAULT_SETTINGS, fullHud: !!o.fullHud }, overlays: [], medals: {} };
  const html = renderToStaticMarkup(createElement(Hud, { game: { label: (x: string) => x } as never, st: st as never }));
  return /<div class="[^"]*" data-hud="orders".*?(?=<div class="[^"]*" data-hud=|$)/s.exec(html)?.[0];
}

describe('the plate of orders', () => {
  it('with an order open: the order', () => {
    expect(plate([order])).toContain('Stand on the Old Battery');
  });
  it('with every order done: no plate; called up, or on the full HUD, "Nothing outstanding"', () => {
    const done = [{ ...order, state: 'done', current: false }];
    expect(plate(done)).toBeUndefined();
    for (const o of [{ bill: true }, { fullHud: true }]) {
      expect(plate(done, o)).toContain('Free flight: breeze');
      expect(plate(done, o)).toContain('Nothing outstanding');
    }
    // The note of the last one done has the plate to itself first.
    const note = plate(done, { bill: true, note: { id: 1, change: 'done', text: 'Stand on the Old Battery' } });
    expect(note).toContain('Done: ');
    expect(note).not.toContain('Nothing outstanding');
  });
});
