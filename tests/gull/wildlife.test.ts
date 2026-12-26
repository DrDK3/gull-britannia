import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SPECIES, speciesOf } from '../../src/gull/game/wildlife';

describe('the registry of species', () => {
  it('has twenty-five species or more, a quarter of them rare, each with its own id and name', () => {
    expect(SPECIES.length).toBeGreaterThanOrEqual(25);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(SPECIES.length);
    const rare = SPECIES.filter((s) => s.rarity === 'rare').length;
    expect(rare / SPECIES.length).toBeGreaterThanOrEqual(0.25);
    for (const s of SPECIES) {
      expect(s.id, s.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(speciesOf(s.id)).toBe(s);
      expect(s.size, s.id).toBeGreaterThan(0.05);
    }
  });

  it('has a line for each in the rules for the player’s text', () => {
    for (const s of SPECIES) {
      for (const t of [s.name, s.note, s.haunt]) {
        expect(t.length, t).toBeGreaterThan(2);
        expect(t.length, t).toBeLessThan(140);
        expect(t, t).not.toMatch(/[![\]{}]/);
        // A capital standing alone is a key's name (Section G is not).
        expect(t.replace(/Section G\b/g, ''), t).not.toMatch(/(?<![\p{L}\p{N}’'.-])[B-HJ-Z](?![\p{L}\p{N}’'-])/u);
        expect(t, t).not.toMatch(/\b(press|click|mouse|keyboard|gamepad)\b/i);
      }
      expect(s.note, s.id).toMatch(/[.]$/);
    }
  });

  it('is kept free of the page, the clock and chance', () => {
    const src = readFileSync(join(__dirname, '../../src/gull/game/wildlife.ts'), 'utf8');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|from 'three'/);
  });
});
