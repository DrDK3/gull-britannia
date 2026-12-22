/**
 * Every effect made as code, by name (the names the game asks for: recipes.ts holds what the board and the captions
 * say of each). A name here is baked to buffers (bake.ts) and played from them; a name in recipes.ts with layers of
 * its own and no entry here is still synthesised live (the music's stings and the band).
 */
import type { FxDef } from './bake';
import { GULL_FX } from './defs/gull';
import { WATER_FX } from './defs/water';

export const FX: Record<string, FxDef> = { ...GULL_FX, ...WATER_FX };

export type { FxDef } from './bake';
