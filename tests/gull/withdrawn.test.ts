/**
 * What has been withdrawn from the game stays withdrawn (the owner, 29 December 2026: O-128, 1d).
 *
 * One joke about Krull's dachshund leaned on an atrocity. It is gone from the story, the cast, the photographs, the
 * tests and the story's documents, and Comrade Coco is funny by procedure instead: the travel permit is made out in
 * her name. This test reads everything the game is built from, everything a player is served and the living
 * documents, and fails if the phrase, or the name it played on, is anywhere in them. The record of what was once
 * asked for and built (`reports/`, `research_notes/`) is history and is left as it was.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CAST } from '../../src/gull/game/story/cast';
import { allRadio } from '../../src/gull/game/story';
import { CAST_PRINTS } from '../../src/gull/game/photographs';

const ROOT = join(__dirname, '../..');

/** Written in pieces, so that this file passes its own reading. */
const WITHDRAWN = [['woo', 'fen'], ['waf', 'fen'], ['schutz', 'staffel']].map((p) => new RegExp(p.join(''), 'i'));

const TEXT = new Set(['.ts', '.tsx', '.js', '.cjs', '.mjs', '.json', '.md', '.txt', '.html', '.css', '.yml', '.yaml', '.webmanifest', '.svg']);
const WHERE = ['src', 'tests', 'tools', 'docs', 'public', 'index.html', 'README.md', 'SOURCES.md', 'CLAUDE.md'];

function texts(at: string, out: string[] = []): string[] {
  const full = join(ROOT, at);
  if (statSync(full).isDirectory()) {
    for (const f of readdirSync(full)) if (f !== 'node_modules' && f !== 'geo') texts(join(at, f), out);
  } else if (TEXT.has(extname(at))) out.push(at);
  return out;
}

describe('what was withdrawn stays withdrawn', () => {
  it('is in no source, test, tool, living document or served file', () => {
    const files = WHERE.flatMap((w) => texts(w));
    expect(files.length).toBeGreaterThan(1500);
    const found: string[] = [];
    for (const f of files) {
      const s = readFileSync(join(ROOT, f), 'utf8');
      for (const re of WITHDRAWN) if (re.test(s)) found.push(`${f}: ${re.source}`);
    }
    expect(found).toEqual([]);
  });

  it('is in no line the game can say, no name in the cast and no photograph', () => {
    const said: string[] = [];
    for (const r of allRadio()) said.push(JSON.stringify(r));
    said.push(JSON.stringify(CAST), JSON.stringify(CAST_PRINTS));
    expect(said.length).toBeGreaterThan(100);
    for (const s of said) for (const re of WITHDRAWN) expect(re.test(s), s.slice(0, 120)).toBe(false);
  });

  it('Comrade Coco is funny by procedure: the permit is in her name', () => {
    const coco = CAST.oberst;
    expect(coco.name).toMatch(/permit/);
    expect(coco.role).toMatch(/permit is in her name/);
    expect(CAST.krull.samples.some((s) => /permit is in her name/.test(s))).toBe(true);
    const m5 = CAST_PRINTS.m5.find((p) => p.key === 'oberst');
    expect(m5?.caption).toMatch(/Permit holder/);
  });
});
