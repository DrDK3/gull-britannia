/**
 * (score67) The ledger of the game's audio (src/gull/app/sound/ledger.ts): whole, true to the files, under licences the
 * game may use, and credited where the player and the reader of the repository look.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FX } from '../../src/gull/app/sound/fx';
import { BIRD_FX } from '../../src/gull/app/sound/fx/defs/birds';
import { CUE_FX } from '../../src/gull/app/sound/fx/defs/cues';
import { DESK_FX } from '../../src/gull/app/sound/fx/defs/desk';
import { GULL_FX } from '../../src/gull/app/sound/fx/defs/gull';
import { MACHINE_FX } from '../../src/gull/app/sound/fx/defs/machines';
import { PEOPLE_FX } from '../../src/gull/app/sound/fx/defs/people';
import { PLACE_FX } from '../../src/gull/app/sound/fx/defs/places';
import { DISTRICT_FX } from '../../src/gull/app/sound/fx/defs/district';
import { WATER_FX } from '../../src/gull/app/sound/fx/defs/water';
import { WILDLIFE_FX } from '../../src/gull/app/sound/fx/defs/wildlife';
import { ROOMS } from '../../src/gull/app/sound/fx/hall';
import { EFFECT_ROWS, INSTRUMENT_ROWS, LICENCES, PIECES, ROOM_ROWS, SCORE_SETS, SHIPPED, SOURCES, pieceOf } from '../../src/gull/app/sound/ledger';
import { CUES } from '../../src/gull/app/sound/music/cues';
import { INST_NAMES } from '../../src/gull/app/sound/music/instruments';
import type { ScoreManifest } from '../../src/gull/app/sound/music/manifest';
import { PACKS } from '../../src/gull/app/sound/music/recorded';
import { page } from '../../tools/music/ledger';

const root = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(root, f), 'utf8');
const score = JSON.parse(read('public/music/score/score.json')) as ScoreManifest;
const sorted = (x: Iterable<string>) => [...x].sort();

describe('the ledger of the audio', () => {
  it('has one line for every piece of music, and no line for a piece that is not there', () => {
    const wanted = new Set([...Object.keys(CUES), ...Object.entries(score.pieces).flatMap(([p, x]) => Object.entries(x.clips).map(([c, i]) => pieceOf(p, c, i.rung)))]);
    expect(sorted(PIECES.map((p) => p.id))).toEqual(sorted(wanted));
  });

  it('has one line for every instrument, and says which are recordings', () => {
    expect(sorted(INSTRUMENT_ROWS.map((i) => i.name))).toEqual(sorted(INST_NAMES));
    const played = new Set(Object.entries(PACKS).flatMap(([pack, p]) => p.notes.map((n) => `${n[0]} public/music/${pack}.wav`)));
    // Every recorded voice is owned to; an instrument made from another's notes (the spring, the fuzz, the mute) names the file.
    for (const v of played) expect(INSTRUMENT_ROWS.some((i) => `${i.name} ${i.file}` === v), v).toBe(true);
    const files = new Set(SHIPPED.map((s) => s.file));
    for (const i of INSTRUMENT_ROWS) if (i.file) expect(files, i.name).toContain(i.file);
  });

  it('has one line for every family of effects and every hall', () => {
    const FAMILIES: Record<string, object> = { gull: GULL_FX, water: WATER_FX, people: PEOPLE_FX, machines: MACHINE_FX, cues: CUE_FX, desk: DESK_FX, birds: BIRD_FX, places: PLACE_FX, district: DISTRICT_FX, wildlife: WILDLIFE_FX };
    for (const name of Object.keys(FX)) expect(Object.entries(FAMILIES).filter(([, f]) => name in f).length, name).toBe(1);
    const defs = readdirSync(join(root, 'src/gull/app/sound/fx/defs')).map((f) => f.replace(/\.ts$/, ''));
    expect(sorted(EFFECT_ROWS.map((e) => e.id))).toEqual(sorted([...defs, 'beds']));
    expect(sorted(ROOM_ROWS.map((r) => r.id))).toEqual(sorted(Object.keys(ROOMS)));
    for (const e of [...EFFECT_ROWS, ...ROOM_ROWS, ...INSTRUMENT_ROWS]) expect(existsSync(join(root, 'src/gull/app/sound', e.code)), e.code).toBe(true);
  });

  it('has one line for every sound file that ships, and each is the file it says', () => {
    const found = readdirSync(join(root, 'public'), { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(wav|mp3|ogg|oga|opus|m4a|aac|flac|mp4|webm|mid)$/i.test(f))
      .map((f) => `public/${f.replace(/\\/g, '/')}`);
    expect(sorted(SHIPPED.map((s) => s.file))).toEqual(sorted(found));
    for (const s of SHIPPED) expect(createHash('sha256').update(readFileSync(join(root, s.file))).digest('hex'), s.file).toBe(s.sha256);
    for (const [pack, p] of Object.entries(PACKS)) expect(SHIPPED.find((s) => s.file === `public/music/${pack}.wav`)!.sha256, pack).toBe(p.sha256);
    // The recorded score's are the ones its manifest was written with, and the sets named are sets we have, at a commit.
    for (const [f, x] of Object.entries(score.files)) expect(SHIPPED.find((s) => s.file === `public/music/score/${f}`)!.sha256, f).toBe(x.sha256);
    const sets = SHIPPED.flatMap((s) => s.sets ?? []);
    expect(sorted(new Set(sets))).toEqual(sorted(Object.keys(SCORE_SETS)));
    for (const id of sets) expect(SOURCES.some((s) => s.id === id), id).toBe(true);
  });

  it('is under licences the game may use, each recording’s text kept beside it', () => {
    for (const x of [...PIECES, ...SOURCES, ...SHIPPED]) expect(Object.keys(LICENCES)).toContain(x.licence);
    // A tune in the public domain says whose it was and why it is free; every other is the game's own.
    for (const x of PIECES) expect(x.licence === 'pd' ? !!x.old : x.licence === 'own' && !x.old, x.id).toBe(true);
    for (const s of SOURCES) {
      const t = read(s.text);
      expect(t, s.title).toContain(s.licence === 'cc0' ? 'CC0 1.0 Universal' : 'Attribution');
      expect(t, s.title).not.toMatch(/ShareAlike|NonCommercial/i);
      expect(SHIPPED.some((f) => f.source === s.id || f.sets?.includes(s.id)), `${s.title} is used`).toBe(true);
    }
    for (const f of SHIPPED) if (f.source) expect(SOURCES.find((s) => s.id === f.source)?.licence, f.file).toBe(f.licence);
  });

  it('is credited in the credits, in SOURCES.md and in the notices, CC BY or not', () => {
    for (const file of ['src/gull/ui/Credits.tsx', 'SOURCES.md', 'public/THIRD-PARTY-NOTICES.txt']) {
      const text = read(file);
      for (const s of SOURCES) expect(text, `${file}: ${s.title}`).toContain(s.title);
    }
  });

  it('is the page that docs/sound shows, and the originals are listed', () => {
    expect(read('docs/sound/ledger.md')).toBe(page());
    const from = JSON.parse(read('docs/sound/notes-origins.json')) as Record<string, { files: Record<string, string> }>;
    expect(sorted(Object.keys(from))).toEqual(sorted(Object.keys(PACKS)));
    for (const [pack, x] of Object.entries(from)) {
      expect(Object.keys(x.files).length, pack).toBeGreaterThan(5);
      for (const h of Object.values(x.files)) expect(h).toMatch(/^[0-9a-f]{64}$/);
    }
  });
});
