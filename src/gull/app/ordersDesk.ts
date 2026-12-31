/**
 * The orders' desk (O-117): what the app gives game/orders.ts and game/service.ts of the player's saves. The calendar
 * is read here, once, at the title, and nowhere in the game: a day is a whole number, the player's own date.
 */
import { hasSecondSitting, OPERATION_IDS } from '../game/operations';
import type { Opened, OrdersBook } from '../game/orders';
import { attendance, isDone, today } from '../game/orders';
import { standing, type Records } from '../game/service';
import type { GameState } from './game';
import { GLASS_FILES } from './touch';
import { OPERATIONS } from './briefings';

/** The day number of a date on the player's own calendar: days since 1 January 1970, whatever the hour or the zone. */
export function dayNumber(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}
/** "Saturday 26 December": the paper's date (the year is 1967 and is not discussed). */
export function dayWords(day: number): string {
  return new Date(day * 86_400_000).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

type Saves = Pick<GameState, 'saved' | 'settings' | 'thumbsOnly' | 'survey' | 'medals' | 'book' | 'orders'>;

/** The files the player can open now, those closed, and whether second sittings are to be had: the title's own rule. */
export function openedNow(st: Pick<GameState, 'saved' | 'settings' | 'thumbsOnly'>): Opened {
  const { done, found } = st.saved;
  const files = (OPERATION_IDS as readonly string[]).filter((id) => {
    const i = OPERATIONS.findIndex((o) => o.id === id);
    const o = OPERATIONS[i];
    if (!o?.playable || id === 'free' || (st.thumbsOnly && !GLASS_FILES.has(id))) return false;
    if (o.found) return !!found?.includes(id);
    // A postscript follows the file it names (`after`: File 9 follows File 7, not the found file listed before it), as
    // on the title (ui/App.tsx): by the file before it in the list, File 9 was dealt as an order to somebody who had
    // found File 8 and could not yet open File 9.
    return st.settings.unlockAll || i === 0 || done.includes(o.after ?? OPERATIONS[i - 1]!.id);
  });
  return { files, done: done.filter((id) => files.includes(id)), again: files.some(hasSecondSitting) };
}

export function recordsOf(st: Saves): Records {
  return { done: st.saved.done, best: st.saved.best, second: st.saved.second, survey: st.survey, medals: st.medals, book: st.book, orders: st.orders, qualified: st.saved.qualified };
}

/** The line to copy: the day, the orders done, the grade. Text, and nothing is sent anywhere. */
export function ordersLine(st: Saves, book: OrdersBook, day: number, url: string): string {
  const all = today(book, day);
  const boxes = all.map((o) => (isDone(book, day, o.key) ? '■' : '□')).join('');
  const n = all.filter((o) => isDone(book, day, o.key)).length;
  return `Gull Britannia, orders for ${dayWords(day)}: ${boxes} ${n} of ${all.length}. Operative SCRUMPY, ${standing(recordsOf(st)).name}. ${attendance(book, day) ?? 'Not yet present.'} ${url}`;
}
