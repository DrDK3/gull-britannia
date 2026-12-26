/**
 * The field book with a species added to the registry (O-114): a made-up rare bird is put in the table and nothing else
 * is changed. It is spotted, entered, given its badge, and drawn on its page and on the page of badges.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/gull/game/wildlife', async (original) => {
  const real = await original<typeof import('../../src/gull/game/wildlife')>();
  const SPECIES = [...real.SPECIES, { id: 'smew', name: 'Smew', rarity: 'rare', note: 'Not expected until December.', kind: 'bird', haunt: 'Somewhere', size: 0.4 } as const];
  return { ...real, SPECIES, speciesOf: (id: string) => SPECIES.find((s) => s.id === id) };
});

import { emptyBook, entryOf, FieldWatch, isBadge, onPage, PAGES } from '../../src/gull/game/fieldbook';
import { Mode } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { v3 } from '../../src/gull/game/world';
import { FieldBookBody } from '../../src/gull/ui/FieldBook';
import { m1World } from './m1world';

describe('a species added to the registry', () => {
  it('is spotted, entered and given its badge, and has its place on the page and among the badges', () => {
    const m = new Mission1(m1World(), 1).init();
    m.start();
    m.skipTutorial();
    m.gull.mode = Mode.Air;
    m.gull.pos = v3(-300, 200, 120);
    m.gull.yaw = m.gull.pitch = 0;
    m.elapsed = 100;
    Object.defineProperty(m, 'wildlife', { value: { creatures: [{ id: 1, species: 'smew', pos: v3(-300, 212, 120), yaw: 0, state: 'standing', phase: 0, size: 0.4 }], step: () => undefined } });
    const w = new FieldWatch(m, emptyBook());
    for (let i = 0; i < 150; i++) w.step(1 / 60);
    const found = w.take();
    expect(found).toEqual([{ kind: 'species', id: 'smew' }]);
    expect(isBadge(found[0]!)).toBe(true);
    expect(entryOf(w.book, 'smew')?.first).toBe('m1');

    const at = PAGES.findIndex((p) => onPage(p.id).some((s) => s.id === 'smew'));
    expect(at).toBeGreaterThanOrEqual(0);
    const page = (book = w.book, k = at) => renderToStaticMarkup(createElement(FieldBookBody, { book, at: k }));
    expect(page()).toMatch(/data-species="smew" data-seen="yes".*?data-figure="ink".*?Smew.*?Not expected until December\./);
    expect(page(w.book, PAGES.length)).toMatch(/data-badge="smew" data-held="yes".*?data-badge-art="held".*?Smew/);
    // And before it is found: an outline, unnamed, and no hint.
    const before = page(emptyBook());
    expect(before).toMatch(/data-species="smew" data-seen="no".*?data-figure="outline".*?Unconfirmed\./);
    expect(before).not.toMatch(/Smew|Somewhere/);
    expect(page(emptyBook(), PAGES.length)).not.toMatch(/Smew/);
  });
});
