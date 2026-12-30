/**
 * Every effect made as code, by name (the names the game asks for: recipes.ts holds what the board and the captions
 * say of each). A name here is baked to buffers (bake.ts) and played from them; a name in recipes.ts with layers of
 * its own and no entry here is still synthesised live (the music's stings and the band).
 */
import type { FxDef } from './bake';
import { GULL_FX } from './defs/gull';
import { WATER_FX } from './defs/water';
import { PEOPLE_FX } from './defs/people';
import { MACHINE_FX } from './defs/machines';
import { CUE_FX } from './defs/cues';
import { DESK_FX } from './defs/desk';
import { BIRD_FX } from './defs/birds';
import { WILDLIFE_FX } from './defs/wildlife';
import { PLACE_FX } from './defs/places';
import { DISTRICT_FX } from './defs/district';

export const FX: Record<string, FxDef> = { ...GULL_FX, ...WATER_FX, ...PEOPLE_FX, ...MACHINE_FX, ...CUE_FX, ...DESK_FX, ...BIRD_FX, ...PLACE_FX, ...DISTRICT_FX, ...WILDLIFE_FX };

export type { FxDef } from './bake';
