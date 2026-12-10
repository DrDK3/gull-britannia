/**
 * Round "movers": the movers' shapes (src/gull/game/moverShapes.json) are those of the models as drawn now. A change
 * to a vehicle's or a vessel's model that changes its shape fails here: run `npx tsx tools/movers-shapes.ts`.
 */
import { describe, expect, it } from 'vitest';
import shapes from '../../src/gull/game/moverShapes.json';
import { measureMoverShapes } from '../../src/gull/view/moverShapes';
import { moverShapeInputs, roadPlan } from './moverPlans';

describe('movers: shapes', () => {
  it('are read from the drawn models as they are now', { timeout: 120000 }, () => {
    const { vehicles, vessels } = moverShapeInputs();
    expect(measureMoverShapes(vehicles, vessels)).toEqual(shapes);
  });

  it('cover every kind the street moves', () => {
    for (const v of roadPlan('high').vehicles) expect(shapes.vehicles[v.id as keyof typeof shapes.vehicles], v.id).toBeDefined();
  });
});
