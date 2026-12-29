/**
 * The orders' desk (src/gull/app/ordersDesk.ts) says which files a player can open, and the orders are dealt from that:
 * it must say what the title says. File 9 is a postscript that follows File 7, and File 8, which is found in free
 * flight, stands before it in the list.
 */
import { describe, expect, it } from 'vitest';
import { openedNow } from '../../src/gull/app/ordersDesk';
import { DEFAULT_SETTINGS } from '../../src/gull/app/settings';
import { deal, orderOf } from '../../src/gull/game/orders';

const st = (done: string[], found: string[] = [], thumbsOnly = false) => ({ saved: { done, best: {}, found }, settings: DEFAULT_SETTINGS, thumbsOnly });
const SIX = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];

describe('the files the orders may name are the files the title opens', () => {
  it('opens each file by the one before it, and the first postscript by the campaign', () => {
    expect(openedNow(st([])).files).toEqual(['m1']);
    expect(openedNow(st(['m1'])).files).toEqual(['m1', 'm2']);
    expect(openedNow(st(SIX)).files).toEqual([...SIX, 'm7']);
  });
  it('opens File 9 by File 7, whether or not File 8 has been found or closed', () => {
    expect(openedNow(st([...SIX, 'm7'])).files).toEqual([...SIX, 'm7', 'm9']);
    expect(openedNow(st([...SIX, 'm7'], ['m8'])).files).toEqual([...SIX, 'm7', 'm8', 'm9']);
    // File 8 found and closed, File 7 not: File 9 stays shut, and no day's orders name it.
    const o = openedNow(st([...SIX, 'm8'], ['m8']));
    expect(o.files).toEqual([...SIX, 'm7', 'm8']);
    for (let day = 20813; day < 20813 + 60; day++) for (const key of deal(day, o)) expect(orderOf(key)?.param).not.toBe('m9');
  });
  it('opens a found file only when it has been found', () => {
    expect(openedNow(st(SIX)).files).not.toContain('m8');
    expect(openedNow(st(SIX, ['m8'])).files).toContain('m8');
  });
  it('offers thumbs every file the glass can finish, and second sittings of them (agent glass)', () => {
    const o = openedNow(st([...SIX, 'm7'], [], true));
    expect(o.files).toEqual(openedNow(st([...SIX, 'm7'])).files);
    expect(o.again).toBe(true);
  });
});
