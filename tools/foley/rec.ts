/** (mixdown) The recordings the effects are layered with, from public/sound, for the tools and the tests (the game fetches them). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REC_FILES, takeRecorded } from '../../src/gull/app/sound/fx/recorded';

export function bringRecorded(): void {
  for (const name of Object.keys(REC_FILES) as (keyof typeof REC_FILES)[]) {
    if (!takeRecorded(name, new Uint8Array(readFileSync(join(process.cwd(), 'public/sound', `${name}.wav`))))) throw new Error(`${name}.wav is not what recorded.ts says`);
  }
}
