import { describe, expect, it } from 'vitest';
import { ATLAS_MAX_H, ATLAS_W, layoutLines, packAtlas, slotSize } from '../../src/render/dressing/atlas';
import { FACES, INSPECTOR, KIOSK_HEADLINES, PREMIER, RUSSIAN, RUSSIAN_VOICES } from '../../src/render/dressing/texts';
import { HEADLINES } from '../../src/render/period/furniture';

const CYRILLIC = /[Ѐ-ӿ]/;

describe('the dressing’s words', () => {
  it('gives every face a unique id and at least one line, except the flag', () => {
    const ids = FACES.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const f of FACES) if (f.style !== 'flag') expect(f.lines.some((l) => l.text.length > 0) || (f.papers?.length ?? 0) > 0, f.id).toBe(true);
  });

  it('uses Russian only from the checked list, and only as whole lines', () => {
    for (const k of Object.keys(RUSSIAN)) expect(/^[Ѐ-ӿ0-9 №·—.]+$/.test(k), k).toBe(true);
    for (const f of FACES) {
      const texts = [...f.lines.map((l) => l.text), ...(f.papers ?? []).flatMap((p) => [p.title, p.date, p.headline ?? ''])];
      for (const text of texts) {
        if (!CYRILLIC.test(text)) continue;
        expect(RUSSIAN[text], `${f.id}: “${text}” is not in RUSSIAN`).toBeDefined();
        expect(RUSSIAN_VOICES.has(f.voice), `${f.id}: only the garrison, its press and its Film Section write Russian`).toBe(true);
      }
    }
  });

  // Gull Britannia (agent agitprop): the Premier, the papers and the Film Section's picture are invented.
  it('names no real leader, paper’s masthead or film of the series', () => {
    const all = [...FACES.flatMap((f) => [...f.lines.map((l) => l.text), ...(f.papers ?? []).flatMap((p) => [p.title, p.date, p.headline ?? ''])]), ...HEADLINES].join('\n');
    // Soviet and Russian leaders, and the Comrade Marshal and the Colonel of this fiction, are not the Premier.
    for (const name of ['Lenin', 'Stalin', 'Khrushchev', 'Brezhnev', 'Kosygin', 'Podgorny', 'Bulganin', 'Malenkov', 'Molotov', 'Mikoyan', 'Suslov', 'Andropov', 'Gorbachev', 'Ленин', 'Сталин', 'Хрущёв', 'Брежнев', 'Косыгин']) expect(all, name).not.toMatch(new RegExp(name, 'i'));
    expect(PREMIER.en).not.toMatch(/GRUSHKOV|MARSHAL|BOROVSKY/);
    expect(all).toMatch(new RegExp(PREMIER.en.replace(/\./g, '\\.')));
    // The film: no title, number, name, organisation or line from the series.
    expect(all).not.toMatch(/\bBOND\b|\bJAMES\b|00\d|SPECTRE|LIVE TWICE|ЖИВЁШЬ|BLOFELD|LICEN[CS]E(D)? TO|SHAKEN|STIRRED|M\.?I\.?6|NEVER SAY|MONEYPENNY/i);
    expect(all).toMatch(/QUEUE TWICE/);
    expect(INSPECTOR).toMatch(/INSPECTOR/);
    // The placards' new bills are short.
    for (const h of KIOSK_HEADLINES) expect(h.length, h).toBeLessThanOrEqual(40);
    for (const h of KIOSK_HEADLINES) expect(HEADLINES as readonly string[]).toContain(h);
  });

  // Gull Britannia (the lead; the owner's list of 15 December 2026, O-55 and O-58): both languages on each.
  it('announces the gulls’ curfew, “Dartmouth gulls only” and next year’s festival in Russian and in English', () => {
    const face = (id: string) => FACES.find((f) => f.id === id)!;
    for (const id of ['order-gulls', 'gulls-curfew', 'gulls-only', 'banner-gulls', 'poster-festival', 'banner-festival']) {
      const texts = face(id).lines.map((l) => l.text);
      expect(texts.some((x) => CYRILLIC.test(x)), id).toBe(true);
      expect(texts.some((x) => /[A-Z]{4}/.test(x)), id).toBe(true);
    }
    expect(face('order-gulls').lines.map((l) => l.text).join('\n')).toMatch(/CURFEW FOR GULLS[\s\S]*Dartmouth gulls only/);
    expect(face('gulls-curfew').lines.map((l) => l.text).filter(Boolean).join(' ')).toMatch(/CURFEW FOR GULLS 21\.00 TO 06\.00/);
    for (const id of ['gulls-only', 'banner-gulls']) expect(face(id).lines.map((l) => l.text).join(' '), id).toMatch(/DARTMOUTH GULLS ONLY/);
    for (const id of ['poster-festival', 'banner-festival']) expect(face(id).lines.map((l) => l.text).join(' '), id).toMatch(/COMING NEXT YEAR DARTMOUTH PEOPLE’S MARITIME FESTIVAL/);
  });

  // (O-56, decision D74) The owner asked for the two bands by name. They are named in words and nothing more: no
  // member, no real record, song or record company, and no figure drawn on either bill.
  it('names the two bands in words only: no member, no real record, no figure', () => {
    const face = (id: string) => FACES.find((f) => f.id === id)!;
    const beatles = face('poster-beatles').lines.map((l) => l.text).join(' ');
    const stones = face('poster-stones').lines.map((l) => l.text).join(' ');
    expect(beatles).toMatch(/THE COMRADE BEATLES “COMRADE PEPPER’S HAPPY QUEUE CLUB BAND”/);
    expect(stones).toMatch(/THE ROLLING STONES ARE DENOUNCED/);
    const all = FACES.flatMap((f) => [...f.lines.map((l) => l.text), ...(f.papers ?? []).flatMap((p) => [p.title, p.date, p.headline ?? ''])]).join('\n');
    expect(all).not.toMatch(/\b(Lennon|McCartney|Harrison|Starr|Ringo|Jagger|Wyman|Watts|Epstein|Oldham)\b/i);
    expect(all).not.toMatch(/\bSGT\b|SERGEANT|LONELY HEARTS|PARLOPHONE|\bDECCA\b|\bE\.?M\.?I\b/i);
    for (const id of ['poster-beatles', 'poster-stones']) {
      const f = face(id);
      expect(f.voice, id).toBe('garrison');
      expect(f.emblem, id).toBeUndefined();
      // Rays, a band of colour, a block: the garrison's plain poster furniture, and nobody's picture.
      for (const a of f.art ?? []) expect(['sun', 'band', 'block'], id).toContain(a.kind);
      // Nothing said of anybody: the bills are about lists, coupons and authorisation.
      expect(f.lines.map((l) => l.text).join(' '), id).not.toMatch(/\b(he|him|his|their|them)\b/i);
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

  it('packs every face into one atlas no taller than 2560 px, with no overlaps', () => {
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
