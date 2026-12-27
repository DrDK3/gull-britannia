/**
 * (swatch, D511) The record of the photographed surfaces: nothing ships that is not in it, nothing is in it that does
 * not ship, every one is CC0 1.0, and each is named where a reader would look. And what the loader does with them.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { believable, groundFromPixels, leafLevels } from '../../src/render/photo/decode';
import { LAID } from '../../src/render/photo/lay';
import { LEAF_CELLS, LEAF_FILE, LEAF_NAMES, LEAF_TEST, PHOTO_GROUNDS, leafRect } from '../../src/render/photo/plan';
import ledger from '../../src/render/photo/ledger.json';

const root = join(__dirname, '..', '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const ship = join(root, 'public/photo');

describe('the record of the photographed surfaces', () => {
  it('has exactly one row for every file that ships, and each file is the row’s', () => {
    const rows = ledger.files.map((f) => f.file);
    expect(new Set(rows).size).toBe(rows.length);
    expect([...rows].sort()).toEqual(readdirSync(ship, { recursive: true }).map(String).sort());
    for (const f of ledger.files) {
      const bytes = readFileSync(join(ship, f.file));
      expect(bytes.length, f.file).toBe(f.bytes);
      expect(createHash('sha256').update(bytes).digest('hex'), f.file).toBe(f.sha256);
    }
  });

  it('keeps the whole directory within what the owner was told', () => {
    expect(ledger.budget).toBe(1_500_000);
    expect(ledger.files.reduce((n, f) => n + f.bytes, 0)).toBeLessThanOrEqual(ledger.budget);
  });

  it('has only CC0 1.0, from the two libraries, fully recorded, and none that nothing is made of', () => {
    const used = new Set(ledger.files.flatMap((f) => f.from));
    expect(new Set(ledger.assets.map((a) => a.id)).size).toBe(ledger.assets.length);
    expect([...used].sort()).toEqual(ledger.assets.map((a) => a.id).sort());
    expect(ledger.licence.name).toContain('CC0 1.0');
    const libraries: Record<string, { page: string; host: string }> = {
      'Poly Haven': { page: 'https://polyhaven.com/a/', host: 'dl.polyhaven.org' },
      ambientCG: { page: 'https://ambientcg.com/a/', host: 'ambientcg.com' },
    };
    expect(ledger.libraries.map((l) => l.name).sort()).toEqual([...new Set(ledger.assets.map((a) => a.library))].sort());
    for (const a of ledger.assets) {
      const library = libraries[a.library]!;
      expect(library, a.id).toBeDefined();
      expect(a.licence, a.id).toBe('CC0 1.0');
      expect(a.page, a.id).toBe(library.page + a.id);
      // ambientCG names no person; Poly Haven names one at least.
      if (a.library === 'Poly Haven') expect(a.authors.length, a.id).toBeGreaterThan(0);
      expect(a.fetched, a.id).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(a.maps.length, a.id).toBeGreaterThan(0);
      const fetched = a.archive ? [a.archive] : a.maps.map((m) => ({ url: m.url!, sha256: m.sha256 }));
      for (const f of fetched) expect(new URL(f.url).host, a.id).toBe(library.host);
      for (const h of [...fetched, ...a.maps]) expect(h.sha256, a.id).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('names every asset in the sources, the notices and the page of the record', () => {
    for (const file of ['SOURCES.md', 'public/THIRD-PARTY-NOTICES.txt', 'docs/assets/photographed.md']) {
      const text = read(file);
      for (const a of ledger.assets) {
        expect(text, `${a.id} in ${file}`).toContain(a.page);
        for (const by of a.authors) expect(text, `${by} in ${file}`).toContain(by);
      }
    }
    expect(read('SOURCES.md')).not.toContain('No third-party art');
    const page = read('docs/assets/photographed.md');
    for (const f of ledger.files) expect(page, f.file).toContain(f.sha256);
    for (const l of ledger.libraries) for (const file of ['SOURCES.md', 'public/THIRD-PARTY-NOTICES.txt', 'src/gull/ui/Credits.tsx']) expect(read(file), file).toContain(l.name);
  });

  it('gives the loader the sizes the pictures were made with', () => {
    const grounds = ledger.files.filter((f) => f.kind === 'ground');
    expect(Object.values(PHOTO_GROUNDS).map((g) => g.file).sort()).toEqual(grounds.map((f) => f.file).sort());
    for (const g of Object.values(PHOTO_GROUNDS)) {
      const row = grounds.find((f) => f.file === g.file)!;
      expect([g.tile, g.rise], g.file).toEqual([row.tile, row.rise]);
    }
    // What the record says is laid is what is laid.
    expect(grounds.filter((f) => f.used.includes('lay.ts')).map((f) => f.stands).sort()).toEqual([...LAID].sort());
    const leaves = ledger.files.find((f) => f.file === LEAF_FILE)!;
    expect(leaves.stands).toBe(LEAF_NAMES.join(', '));
  });
});

describe('what the loader makes of a picture', () => {
  /** A picture of n by 2n from a colour and a grey, rows from the top. */
  const picture = (n: number, top: (x: number, y: number) => number, foot: (x: number, y: number) => number) => {
    const px = new Uint8ClampedArray(n * n * 8);
    for (let y = 0; y < 2 * n; y++) for (let x = 0; x < n; x++) px.fill(y < n ? top(x, y) : foot(x, y - n), (y * n + x) * 4, (y * n + x) * 4 + 3);
    return px;
  };

  it('reads a ground’s height above its tone and turns the rows to run from the south', () => {
    const { h, t } = groundFromPixels(picture(8, (_, y) => y * 10, (x) => x * 20), 8);
    expect(h[0]).toBeCloseTo(70 / 255);
    expect(h[7 * 8]).toBe(0);
    expect(t[3]).toBeCloseTo(60 / 255);
    expect(() => groundFromPixels(new Uint8ClampedArray(12), 8)).toThrow();
  });

  it('will not lay a browser’s noise, or a blank, for a street', () => {
    let s = 7;
    const noise = Float32Array.from({ length: 4096 }, () => (s = (s * 16807) % 2147483647) / 2147483647);
    expect(believable(noise, 64)).toBe(false);
    expect(believable(new Float32Array(4096).fill(1), 64)).toBe(false);
    expect(believable(Float32Array.from({ length: 4096 }, (_, i) => 0.5 + 0.5 * Math.sin(((i % 64) * Math.PI) / 8)), 64)).toBe(true);
  });

  it('keeps as much of a thin leaf in the small copies as in the sheet', () => {
    const n = 256;
    // Leaning blades of many widths, most of them thin: a plain average drops them under the test one after another.
    const blade = (x: number, y: number) => (Math.sin((x + y * 0.31) * 0.9) + 0.7 * Math.sin((x - y * 0.17) * 0.37) > 0.95 ? 255 : 0);
    const px = picture(n, () => 90, (x, y) => blade(x, y));
    const levels = leafLevels(px, n);
    expect(levels.map((l) => l.length)).toEqual([256, 128, 64, 32, 16, 8, 4, 2, 1].map((m) => m * m * 4));
    const cover = (l: Uint8Array) => {
      let on = 0;
      for (let i = 3; i < l.length; i += 4) if (l[i]! > LEAF_TEST * 255) on++;
      return on / (l.length / 4);
    };
    const whole = cover(levels[0]!);
    expect(whole).toBeGreaterThan(0.1);
    expect(whole).toBeLessThan(0.35);
    // Down to cells of 8 texels, past which a cell has too few texels to hold a share.
    for (const l of levels.slice(1, 4)) expect(Math.abs(cover(l) - whole)).toBeLessThan(0.06);
    // The colour is the leaf's own at every size.
    for (const l of levels) expect(l[0]).toBe(90);
  });

  it('has every sprig’s cell inside the sheet, the first at the top left and none twice', () => {
    expect(LEAF_NAMES.length).toBe(LEAF_CELLS ** 2);
    expect(leafRect('sycamore')).toEqual({ u0: 0, u1: 0.25, v0: 0.75, v1: 1 });
    expect(new Set(LEAF_NAMES.map((l) => JSON.stringify(leafRect(l)))).size).toBe(LEAF_NAMES.length);
  });
});
