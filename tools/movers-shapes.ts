/**
 * Round "movers": read the shapes of everything that moves from its drawn model (src/gull/view/moverShapes.ts) into
 * src/gull/game/moverShapes.json, for the game's movers. Run after a change to a vehicle's or a vessel's model:
 *
 *   npx tsx tools/movers-shapes.ts
 *
 * tests/gull/moverShapes.test.ts reads them again and fails if the file is out of date.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { moverShapeInputs } from '../tests/gull/moverPlans';
import { measureMoverShapes } from '../src/gull/view/moverShapes';

const out = fileURLToPath(new URL('../src/gull/game/moverShapes.json', import.meta.url));
const { vehicles, vessels } = moverShapeInputs();
const data = measureMoverShapes(vehicles, vessels);
writeFileSync(out, JSON.stringify(data) + '\n');
console.log(`moverShapes.json: ${Object.keys(data.vehicles).length} vehicles, ${Object.keys(data.vessels).length} vessels, ${Object.keys(data.tugs).length} tugs`);
