/**
 * (nearlens) The chase camera close to people and walls: the files' own places (the ferry, the submarine, the Colonel's office, the Old Battery),
 * walked by the pilot and read in every frame (nearWalk.ts, nearWalks.ts).
 *
 * As a tool: `NEARLENS_OUT=<file> npx vitest run tests/gull/nearlens1.test.ts` appends the table's rows to the file.
 */
import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { row } from './nearWalk';
import { WALKS, type WalkId } from './nearWalks';

const out = process.env.NEARLENS_OUT;

describe('the lens close to people and walls', () => {
  for (const reduced of [false, true])
    for (const id of ['ferryExchange', 'ferryDeck', 'submarine', 'office', 'battery'] as const satisfies readonly WalkId[])
      it(`${id}${reduced ? ', reduced motion' : ''}`, () => {
        const w = WALKS[id](reduced);
        const t = w.cam.tally();
        if (out) appendFileSync(out, `${row(w.place + (reduced ? ' (reduced)' : ''), t)}\n`);
        expect(w.ok, w.why).toBe(true);
        expect(t.frames).toBeGreaterThan(500);
      }, 240_000);
});
