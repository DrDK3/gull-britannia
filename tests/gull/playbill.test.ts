/**
 * (review 11, C-6) The pages a stranger reads before the game say what there is: the counts are held to the campaign
 * itself (playbill.ts to operations.ts, story, survey.ts), and the pages to the counts. The weight is measured on the
 * built game by the `touch` browser suite.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OPERATIONS } from '../../src/gull/app/briefings';
import { FILM, PLAYBILL } from '../../src/gull/app/playbill';
import { SECOND } from '../../src/gull/game/story';
import { STATIONS } from '../../src/gull/game/survey';

const ROOT = join(__dirname, '../..');
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8').replace(/\s+/g, ' ');
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

describe('the pages before the game', () => {
  const landing = read('src/gull/ui/Landing.tsx');
  const index = read('index.html');
  const press = read('public/press/index.html');

  it('the playbill is what there is to play', () => {
    const playable = OPERATIONS.filter((o) => o.playable);
    expect(PLAYBILL.files).toBe(playable.filter((o) => !o.postscript && !o.found).length);
    expect(PLAYBILL.postscripts).toBe(playable.filter((o) => o.postscript).length);
    expect(PLAYBILL.found).toBe(playable.filter((o) => o.found).length);
    expect(PLAYBILL.secondSittings).toBe(Object.keys(SECOND).length);
    expect(PLAYBILL.stations).toBe(STATIONS.length);
  });

  it('and the pages say it', () => {
    const files = WORDS[PLAYBILL.files]!;
    const sat = WORDS[PLAYBILL.secondSittings]!;
    expect(landing).toContain(`There are ${files} files, two postscripts, one more to be found, second sittings of ${sat} of them`);
    expect(press).toContain(`Six files (missions)`);
    expect(files).toBe('six');
    expect(press).toContain(`second sittings of ${sat} of the files`);
    expect(press).toContain(`a survey of ${PLAYBILL.stations} stations`);
    expect(press).toContain(`About ${PLAYBILL.megabytes} MB`);
    for (const page of [landing, index, press]) expect(page).not.toMatch(/4(&nbsp;| )MB/);
  });

  it('each names what a neighbour would come for', () => {
    for (const [name, page] of [['landing', landing], ['index', index], ['press', press]] as const) for (const place of ['Bayard’s Cove', 'the Boat Float', 'the Lower Ferry', 'Kingswear station', 'June 1967']) expect(page, `${name}: ${place}`).toContain(place);
  });

  it('the film is there, under 8 MB a copy, its poster under 150 KB, and costs nothing until it is pressed', () => {
    for (const f of ['tall', 'wide']) {
      expect(statSync(join(ROOT, `public/film/gull-britannia-${f}.mp4`)).size).toBeLessThan(8e6);
      expect(statSync(join(ROOT, `public/film/gull-britannia-${f}.jpg`)).size).toBeLessThan(150e3);
    }
    expect(existsSync(join(ROOT, 'public', FILM.tall)) && existsSync(join(ROOT, 'public', FILM.tallPoster))).toBe(true);
    for (const page of [landing, press]) expect(page.match(/<video[^>]*>/g)).toEqual([expect.stringMatching(/controls preload="none"/)]);
  });

  it('every picture is under its weight', () => {
    expect(statSync(join(ROOT, 'public/og.jpg')).size).toBeLessThan(300e3);
    const shots = [...new Set([...press.matchAll(/src="\.\.\/(shots\/[^"]+)"/g), ...landing.matchAll(/src: '(shots\/[^']+)'/g)].map((m) => m[1]!))];
    expect(shots.length).toBe(8);
    for (const s of shots) expect(statSync(join(ROOT, 'public', s)).size, s).toBeLessThan(200e3);
  });
});
