/**
 * Round "trains": the game's trains on the real town without a browser, from the same input the controller gives
 * them (src/gull/view/trainPlan.ts): the map's railway after the 1967 changes, the ground as drawn, the street's roads.
 */
import { Trains, type TrainsInput } from '../../src/gull/game/trains';
import { GoodsYard } from '../../src/gull/game/goodsYard';
import type { World } from '../../src/gull/game/world';
import { trainsInput } from '../../src/gull/view/trainPlan';
import shapes from '../../src/gull/game/moverShapes.json';
import { realTownData } from '../fabric/realData';
import { roadPlan } from './moverPlans';

let input: TrainsInput | undefined;

/** The trains' input on the real town (built once). */
export function realTrainsInput(): TrainsInput {
  if (input) return input;
  const t = realTownData();
  const plan = roadPlan('high');
  const i = trainsInput(t.features.railway!, t.groundAt, shapes.stock, plan.segs, plan.widths);
  if (!i) throw new Error('no Kingswear railway');
  input = i;
  return i;
}

/** The trains, from a file's seed, on a world (or on their own). */
export function addTrains(w: World | undefined, seed = 1): Trains {
  const tr = new Trains(realTrainsInput());
  tr.reset(seed);
  w?.movers.add(tr);
  return tr;
}

/** The goods yard's driver beside a file's trains (src/gull/game/goodsYard.ts), on a world or on its own. */
export function addGoods(w: World | undefined, tr: Trains, seed = 1, id = 'free'): GoodsYard {
  const i = realTrainsInput();
  const g = new GoodsYard({ ...i, yard: i.yard! }, tr);
  tr.alsoShut = () => g.wantsGates();
  g.reset(seed, id);
  w?.movers.add(g);
  return g;
}
