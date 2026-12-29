# interiors: the four rooms, brought up to the town (O-131)

Branch `agent/interiors`, off `lead/b10` at `c0c567e`. Drawing only: nothing is solid that was not, no perch, route,
sight line or sound rule is touched, and **nothing here wants a bake**.

## What the rooms share

- **`src/gull/view/roomlight.ts`: a room's light, worked out once.** A room is its shell (floors, walls, ceilings:
  `Shell`) and its things. Lamps are a table (where, colour, how far, which way they point); the shell takes their
  light through a small picture (`LightSheet`, the material's `aRoomUv`), the things take it at their corners, both
  from the same sums: shadow rays against the plan's boxes and a short look round about for contact darkness. The
  material draws paint times light and asks the scene's sun for nearly nothing, so a room costs no lamp, no shadow map
  and one draw. A lamp's glass is coloured over 1.
- **`DayRoom`** (the same file) for a room with a gunport: lamps and daylight are kept apart, and the hour is one
  number a frame. Its working out is cut into jobs of a few milliseconds, done as the gull comes near, or at once where
  a file begins inside.
- **`roomPaint.ts`**: made surfaces, no outside asset: riveted steel five coats deep, chequer plate, cork lagging,
  boards, leather, oilcloth, herringbone, panelling and paper, plaster, carpet, limewash, washed brick, flagstones.
- **People and the gull are in the room's light too** (`RIG_LAMP`, `rig.ts`; `plumage.ts`): sixteen readings along the
  room's length, so a man is lit by the lamp he stands at, not by the evening outside.

## Room by room

