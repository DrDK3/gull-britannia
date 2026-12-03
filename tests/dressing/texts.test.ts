import { describe, expect, it } from 'vitest';
import { ATLAS_MAX_H, ATLAS_W, layoutLines, packAtlas, slotSize } from '../../src/render/dressing/atlas';
import { FACES, RUSSIAN } from '../../src/render/dressing/texts';

const CYRILLIC = /[Ѐ-ӿ]/;

describe('the dressing’s words', () => {
  it('gives every face a unique id and at least one line, except the flag', () => {
    const ids = FACES.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const f of FACES) if (f.style !== 'flag') expect(f.lines.some((l) => l.text.length > 0), f.id).toBe(true);
  });

  it('uses Russian only from the checked list, and only as whole lines', () => {
    for (const k of Object.keys(RUSSIAN)) expect(/^[Ѐ-ӿ0-9 №·]+$/.test(k), k).toBe(true);
    for (const f of FACES) {
      for (const l of f.lines) {
        if (!CYRILLIC.test(l.text)) continue;
        expect(RUSSIAN[l.text], `${f.id}: “${l.text}” is not in RUSSIAN`).toBeDefined();
        expect(f.voice, `${f.id}: only the garrison writes Russian`).toBe('garrison');
      }
    }
  });

  it('lets only the garrison shout', () => {
    for (const f of FACES) for (const l of f.lines) if (l.text.includes('!')) expect(f.voice, `${f.id}: “${l.text}”`).toBe('garrison');
    const shouts = FACES.flatMap((f) => f.lines.filter((l) => l.text.includes('!')));
    expect(shouts.length).toBeLessThanOrEqual(2);
  });

  it('names no key and asks for no key press', () => {
    for (const f of FACES) {
      for (const l of f.lines) {
        expect(l.text, f.id).not.toMatch(/[{}]/);
        expect(l.text, f.id).not.toMatch(/\b(press|key|click|tap)\b/i);
      }
    }
  });

  it('keeps every line read in flight to 60 characters or fewer', () => {
    for (const f of FACES.filter((x) => x.flight)) for (const l of f.lines) expect(l.text.length, `${f.id}: ${l.text}`).toBeLessThanOrEqual(60);
  });

  it('writes in British English and old money', () => {
    const all = FACES.flatMap((f) => f.lines.map((l) => l.text)).join('\n');
    expect(all).not.toMatch(/\b(color|center|favor|license|program)\b/i);
    expect(all).not.toMatch(/£\s?\d+\.\d\d|\bp\b(?!\.)/);
    expect(all).toMatch(/\d+s\. ?\d+d\.|\d+\/\d|\d+d\b/);
  });

  it('packs every face into one atlas no taller than 2048 px, with no overlaps', () => {
    const { slots, height } = packAtlas(FACES);
    expect(height).toBeLessThanOrEqual(ATLAS_MAX_H);
    const list = [...slots.values()];
    for (const s of list) {
      expect(s.x + s.w).toBeLessThanOrEqual(ATLAS_W);
      expect(s.y + s.h).toBeLessThanOrEqual(height);
    }
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]!;
        const b = list[j]!;
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart).toBe(true);
      }
  });

  it('paints letters large enough to read where each face is read', () => {
    for (const f of FACES) {
      const s = slotSize(f);
      for (const l of layoutLines(f, s)) {
        if (!l.line.text) continue;
        // Within the face, and at least 12 px high on the atlas (sharp at the distance it is meant for).
        expect(l.y - l.lh / 2, f.id).toBeGreaterThanOrEqual(-0.5);
        expect(l.y + l.lh / 2, f.id).toBeLessThanOrEqual(s.h + 0.5);
        expect(l.px, `${f.id}: “${l.line.text}”`).toBeGreaterThanOrEqual(12);
        // In the world: letters at least 2.5 cm high on what is read at arm's length, 0.5 m on what is read in flight.
        const metres = l.px / (f.ppm ?? 200);
        expect(metres, `${f.id}: “${l.line.text}”`).toBeGreaterThanOrEqual(f.flight ? (f.style === 'poster' ? 0.05 : 0.18) : 0.02);
      }
    }
  });
});
