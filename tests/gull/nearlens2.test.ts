/**
 * (nearlens) The chase camera close to people and walls: the town's (a railway carriage, the awnings and the fort's yard; nearlens3 has them under reduced motion),
 * walked by the pilot and read in every frame (nearWalk.ts, nearWalks.ts).
 *
 * As a tool: `NEARLENS_OUT=<file> npx vitest run tests/gull/nearlens2.test.ts` appends the table's rows to the file;
 * with NEARLENS_TAPE=<dir> the player's inputs of each walk are kept there for the browser (tools/nearlens/see.cjs).
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { faults, row } from './nearWalk';
import { WALKS, type WalkId } from './nearWalks';

const out = process.env.NEARLENS_OUT;
const tape = process.env.NEARLENS_TAPE;

describe('the lens close to people and walls', () => {
  for (const reduced of [false])
    for (const id of ['carriage', 'canopy', 'market', 'shops', 'fort'] as const satisfies readonly WalkId[])
      it(`${id}${reduced ? ', reduced motion' : ''}`, () => {
        let steps: unknown[] = [];
        const w = WALKS[id](reduced, tape ? (c) => (steps = c.record()) : undefined);
        if (tape) writeFileSync(`${tape}/${id}${reduced ? '.reduced' : ''}.json`, JSON.stringify({ file: w.cam.m.id, steps, frames: w.cam.frames.map((f) => [f.t, f.eye.e, f.eye.n, f.eye.h, f.body ?? 0, f.solid ?? 0, f.seen, f.apart ? 1 : 0, +f.moved.toFixed(3), +f.turned.toFixed(3), f.by ?? 0, f.cornerBody ?? 0, f.cornerSolid ?? 0]) }));
        const t = w.cam.tally();
        if (out) appendFileSync(out, `${row(w.place + (reduced ? ' (reduced)' : ''), t)}\n`);
        expect(w.ok, w.why).toBe(true);
        expect(t.frames).toBeGreaterThan(500);
        expect(faults(w.cam, reduced)).toEqual([]);
      }, 240_000);
});
