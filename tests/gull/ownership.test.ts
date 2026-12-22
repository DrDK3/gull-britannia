/**
 * (the lead, O-81) The owner: "In the credits, please protect me as the designer and owner of the game with an
 * open-source license linked to David Griffiths". The name is on the licence, the licence goes out with the game, and
 * the credits, the press page and the README say the same.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COPYRIGHT_LINE, OWNER } from '../../src/gull/app/ownership';

const root = join(__dirname, '..', '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');

describe('who owns the game, and its licence', () => {
  it('names the owner on the licence', () => {
    const lines = read('LICENSE').split('\n');
    expect(lines[0]).toBe('MIT License');
    expect(lines[2]).toBe(COPYRIGHT_LINE);
    expect(COPYRIGHT_LINE).toBe('Copyright (c) 2026 David Griffiths <david@k3cubed.com>');
    // The two conditions that protect the owner are the licence's own words.
    expect(read('LICENSE')).toContain('The above copyright notice and this permission notice shall be included in all');
    expect(read('LICENSE')).toContain('THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND');
  });

  it('sends the same licence out with the game', () => {
    expect(read(`public/${OWNER.licenceFile}`)).toBe(read('LICENSE'));
  });

  it('says so in the credits, with the address and the licence a click away', () => {
    const credits = read('src/gull/ui/Credits.tsx');
    expect(credits).toContain('<Ownership />');
    for (const part of ['{OWNER.name}', 'mailto:${OWNER.email}', '{OWNER.licence} licence', 'OWNER.licenceFile', 'OWNER.noticesFile', 'OWNER.source']) expect(credits, part).toContain(part);
    // Both the copyright line and the no-warranty line are told to the player in plain words.
    expect(credits).toMatch(/© \{OWNER\.year\} \{OWNER\.name\}/);
    expect(credits).toMatch(/go with every copy/);
    expect(credits).toMatch(/no warranty/);
  });

  it('says so on the press page, in the README and in the package', () => {
    for (const file of ['public/press/index.html', 'README.md']) {
      const text = read(file);
      expect(text, file).toContain(OWNER.name);
      expect(text, file).toContain(OWNER.email);
      expect(text, file).toContain(`© ${OWNER.year} ${OWNER.name}`);
      expect(text, file).toMatch(/MIT licence/);
    }
    const pkg = JSON.parse(read('package.json')) as { author: string; license: string };
    expect(pkg.author).toBe(`${OWNER.name} <${OWNER.email}>`);
    expect(pkg.license).toBe(OWNER.licence);
    expect(read('index.html')).toContain(COPYRIGHT_LINE);
  });

  it('writes the line at the head of the built scripts', () => {
    const config = read('vite.config.ts');
    expect(config).toContain("readFileSync(new URL('./LICENSE', import.meta.url), 'utf8')");
    // After the minifier, or it is taken out with the other comments; on the workers' scripts too.
    expect(config.match(/postBanner: banner/g)?.length).toBe(2);
  });

  it('sends other people’s licences out too, as they stand in this checkout', () => {
    const notices = createRequire(import.meta.url)(join(root, 'tools', 'notices.cjs')) as { build(): string };
    const have = read(`public/${OWNER.noticesFile}`);
    // Out of date? A library's version or licence changed: run `node tools/notices.cjs`.
    expect(have).toBe(notices.build());
    for (const part of ['three 0.', 'react 19.', 'react-dom 19.', 'scheduler 0.', 'SIL OPEN FONT LICENSE', 'OpenStreetMap', 'Environment Agency', 'Copernicus', COPYRIGHT_LINE]) expect(have, part).toContain(part);
  });
});
