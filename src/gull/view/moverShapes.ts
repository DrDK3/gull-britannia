/**
 * Round "movers": the shapes of everything that moves, read from the models as they are drawn (src/gull/view/solidShapes.ts),
 * for the game's movers (src/gull/game/movers.ts). They are read once, by `tools/movers-shapes.ts`, into
 * `src/gull/game/moverShapes.json`, so the game spends no time on them at load and the tests have them without a
 * browser; tests/gull/moverShapes.test.ts reads them again and fails if the drawing has changed since.
 */
import * as THREE from 'three';
import { FERRIES_1967 } from '../../render/afloat/ferries1967';
// handoff: (craft) a vehicle's shape is measured from its solid parts (vehicleShapeGeometry: no drawing-only detail).
import { VEHICLE, vehicleShapeGeometry, type VehicleId } from '../../render/period/vehicles';
import { vesselModels } from '../../render/traffic';
import type { VesselKind } from '../../sim/env/traffic';
import { shapeToData, type ShapeData } from '../game/scenery';
import { STOCK, type StockKind } from '../game/trains';
import { stockGeometry } from './trainModels';
import { GOODS_STOCK, type GoodsKind } from '../game/goodsYard';
import { goodsGeometry } from './goodsModels';
import { shapeOf, trimEnds, type ShapeOpts } from './solidShapes';

/** As src/gull/view/heightCapture.ts reads the parked vehicles and the vessels lying still. */
const CAR_SHAPE: ShapeOpts = { cell: 0.05, open: 0.3, slice: 0.2, floor: 0.05, bottom: 0, tol: 0.04 };
/** (garrison) The tank, finer: its gun (15 cm across) is a perch, and an opening of 0.3 m would take it away. */
const TANK_SHAPE: ShapeOpts = { cell: 0.05, open: 0.1, slice: 0.2, floor: 0.05, bottom: 0, tol: 0.04 };
const SMALL_SHAPE: ShapeOpts = { cell: 0.05, open: 0, slice: 0.2, floor: 0.05, bottom: 0, tol: 0.04 };
const VESSEL_SHAPE: ShapeOpts = { cell: 0.2, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 };
/** The small boats (a launch) at a finer cell. */
const LAUNCH_SHAPE: ShapeOpts = { cell: 0.1, open: 0.3, slice: 0.5, floor: 0.05, bottom: -0.6, tol: 0.06 };

/** The shapes the game's movers are met with, by what they are. */
export interface MoverShapesData {
  /** A road vehicle's shape by its VehicleId (bow at −z, from the road up). */
  vehicles: Record<string, ShapeData>;
  /** A vessel's shape by her id ('Dartmouth Lower Ferry#0'), as drawn (bow at −z, from her waterline). */
  vessels: Record<string, ShapeData>;
  /** The Lower Ferry's tugs, by the vessel's id. */
  tugs: Record<string, ShapeData>;
  /** handoff: (trains) The railway's stock by its kind (src/gull/game/trains.ts StockKind), from the rail top up. */
  stock: Record<string, ShapeData>;
}

/** The railway's stock: a coach is long, so a coarser cell; the gaps between vehicles are not part of it. */
const STOCK_SHAPE: ShapeOpts = { cell: 0.1, open: 0.3, slice: 0.5, floor: 0.05, bottom: 0, tol: 0.06 };

const GOODS_SHAPE: ShapeOpts = { cell: 0.08, open: 0, slice: 0.4, floor: 0.05, bottom: 0, tol: 0.1 };

/** Leave out what is not solid: the wake on the water, the lights, a label. */
function solidOnly(g: THREE.Object3D): THREE.Object3D {
  g.traverse((o) => {
    if (o.name === 'wake' || o.name === 'lights' || (o as THREE.Sprite).isSprite) o.visible = false;
  });
  return g;
}

/** Read every shape: the road vehicles named, and the vessels (each once, by id). */
export function measureMoverShapes(vehicles: readonly VehicleId[], vessels: readonly { id: string; kind: VesselKind; label: string; length: number; beam: number }[]): MoverShapesData {
  const out: MoverShapesData = { vehicles: {}, vessels: {}, tugs: {}, stock: {} };
  for (const kind of Object.keys(STOCK).sort() as StockKind[]) out.stock[kind] = shapeToData(shapeOf(stockGeometry(kind), STOCK_SHAPE));
  // handoff: (goods) The yard's vehicles, finer: a wagon's sides are 8 cm of plank with a well between them.
  for (const kind of Object.keys(GOODS_STOCK).sort() as GoodsKind[]) out.stock[kind] = JSON.parse(JSON.stringify(shapeToData(shapeOf(goodsGeometry(kind), GOODS_SHAPE)))) as ShapeData; // (as the file has it: no -0)
  for (const id of [...new Set(vehicles)].sort()) out.vehicles[id] = shapeToData(id === 'tank' ? shapeOf(vehicleShapeGeometry(id), TANK_SHAPE) : VEHICLE[id].kind === 'small' ? shapeOf(vehicleShapeGeometry(id), SMALL_SHAPE) : trimEnds(shapeOf(vehicleShapeGeometry(id), CAR_SHAPE)));
  for (const v of [...vessels].sort((a, b) => a.id.localeCompare(b.id))) {
    if (out.vessels[v.id]) continue;
    const m = vesselModels(v, FERRIES_1967);
    out.vessels[v.id] = shapeToData(shapeOf(solidOnly(m.body), v.length < 12 ? LAUNCH_SHAPE : VESSEL_SHAPE));
    if (m.tug) out.tugs[v.id] = shapeToData(shapeOf(solidOnly(m.tug), LAUNCH_SHAPE));
  }
  return out;
}
