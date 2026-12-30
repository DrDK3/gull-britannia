# nearlens: the close camera, and the gull against pale things (O-131, 5a and Phase 3)

Branch `agent/nearlens`, on `lead/b10` with the four redrawn rooms and Bayard's Cove. The camera's rule is `src/gull/view/nearLens.ts`, the fade `src/render/closeFade.ts`; the walk is `tests/gull/nearWalks.ts` (the places) and `nearWalk.ts` (the measures), run by `nearlens1`, `2`, `3` and `nearlensflight`. Pictures: `docs/screenshots/nearlens/`.

## In short

- On the walk the lens was inside a person on 108 frames and inside a solid on 97. It is inside neither now, with and without reduced motion, and the gull is never wholly hidden for longer than 0.27 s (before: up to 0.93 s).
- The files' own people never faded at all before this; only the street's did. All people, the flag and the curtains in the Colonel's office, his gramophone and the open leaves of his French windows now use one fade.
- The gull is not lost over the town or the river from the chase camera: that was measured, and a darker back made it worse. She is lost only level with or under a bright sky, which the chase camera hardly ever shows. There, and only there, she is now seen against the light.

## The two pictures

Both from the chase camera in play, on the build before this branch.

- **File 5, the chalk circle** (`ferry-before.jpg`, 155.7 s into the scripted flight, by the player's inputs alone): the lens is in the skipper, his jersey and arms fill the frame and the gull is behind him. The same instant now: `ferry-after.jpg`. Three seconds later Lt Krull stood before her (`ferry-fade-before.jpg`); now the lens has gone round her and what is left of her beside it is thin (`ferry-fade-balanced.jpg`).
- **File 6, the Colonel's office** (`office-before.jpg`; the gull put on the floor by the corner, the lens as play puts it): the lens is in the corner's furniture and a grey sheet fills a third of the frame. The room had no curtain then. What the owner called one is most likely this sheet or the flag that hung beside it; I could not tell which. The room has been redrawn since. The same place now: `office-after.jpg`.

By preset: `ferry-fade-smooth.jpg` and `ferry-fade-ultra.jpg` are one instant on Smooth and on Ultra, the skipper gone thin and no shade left where he is. No picture was taken under reduced motion; the walk covers it.

## The walk

A player's inputs only, on the real town, and the game's own camera over it. Two measures a frame.

- **Inside**: the lens's point, and the four corners of its near plane, against everybody's shape (the files' people, the street's, posts of 0.3 m), the mission's, the movers' and the scenery's solids, the rooms' walls and the grids. No drawing is needed. "Corner" is the near plane's corner alone.
- **Hidden**: twelve points on the bird (body, head, tail, wings), each hidden if a solid is between it and the lens or if it is off the picture. What fades is not in the way of a line when its share left is under a half. All twelve hidden is a hidden frame, and the run of them is timed.

The browser's tool (`tools/nearlens/see.cjs`) replays the same inputs and counts her pixels in the scene against her pixels alone; it is slow on a software renderer and was used for the pictures, not for the table. **The table is the same on every preset**: the camera, the people's places and the solids do not depend on it.

Frames | lens in a body | lens in a solid | corner in a body | corner in a solid | longest hidden (s) | largest step of the lens in a frame (m):

| Place | Frames | Before | After | After, reduced motion |
| --- | --- | --- | --- | --- |
| Ferry, the chalk circle (File 5) | 666 | 17 / 2 / 6 / 0 / 0.75 / 2.15 | 0 / 0 / 2 / 0 / 0.27 / 1.62 | 0 / 0 / 13 / 0 / 0.27 / 1.68 |
| Ferry, the deck (File 5) | 4227 | 35 / 5 / 100 / 4 / 0.83 / 0.96 | 0 / 0 / 36 / 0 / 0.03 / 0.26 | 0 / 0 / 39 / 0 / 0.02 / 0.52 |
| S-197 (File 4) | 3925 | 0 / 1 / 0 / 249 / 0.42 / 2.47 | 0 / 0 / 0 / 1 / 0.05 / 1.40 | 0 / 0 / 0 / 1 / 0.12 / 3.73 |
| The Colonel's office (File 6) | 2444 | 18 / 35 / 11 / 258 / 0.73 / 2.16 | 0 / 0 / 0 / 6 / 0.05 / 0.54 | 0 / 0 / 4 / 2 / 0.05 / 2.17 |
| The Old Battery (File 8) | 3878 | 0 / 0 / 0 / 93 / 0.50 / 2.92 | 0 / 0 / 0 / 9 / 0.00 / 0.90 | 0 / 0 / 0 / 4 / 0.08 / 3.44 |
| A railway carriage | 1565 | 0 / 32 / 0 / 173 / 0.47 / 2.99 | 0 / 0 / 0 / 5 / 0.05 / 0.85 | 0 / 0 / 0 / 7 / 0.05 / 2.94 |
| Awnings: the station and its shed | 5905 | 0 / 16 / 0 / 157 / 0.38 / 1.40 | 0 / 0 / 0 / 14 / 0.27 / 1.03 | 0 / 0 / 0 / 15 / 0.23 / 1.03 |
| Awnings: the market | 3017 | 4 / 6 / 9 / 18 / 0.13 / 0.76 | 0 / 0 / 9 / 0 / 0.17 / 0.27 | 0 / 0 / 16 / 1 / 0.15 / 0.28 |
| Awnings: the shops | 3517 | 34 / 0 / 88 / 8 / 0.93 / 2.82 | 0 / 0 / 4 / 0 / 0.00 / 1.55 | 0 / 0 / 3 / 0 / 0.00 / 1.55 |
| Bayard's Cove Fort's yard | 2866 | 0 / 0 / 16 / 0 / 0.30 / 1.62 | 0 / 0 / 0 / 0 / 0.00 / 0.79 | 0 / 0 / 0 / 0 / 0.00 / 0.79 |
| S-197, the ramp and the hammock (new) | 960 | not taken | 0 / 0 / 0 / 0 / 0.08 / 1.04 | 0 / 0 / 4 / 0 / 0.08 / 0.59 |
| The Colonel's, the tray and the way out (new) | 960 | not taken | 0 / 0 / 0 / 0 / 0.00 / 1.25 | 0 / 0 / 0 / 0 / 0.00 / 1.24 |

"Before" is the camera as it was on the rooms as they were; the redrawing moved no solid. Its reduced-motion figures are within a frame or two of the others, except the office's: 23 in a body.

A near plane's corner in a body is a body that is all but gone by then (the fade is whole at 2.2 m and gone at 1.2 m). A step of the lens over 0.6 m happens seven times at most in one walk (S-197) and is a change of room or a wall met. Under reduced motion a change of room is a cut, as it was, which is the 2 to 4 m in that column.

## How the camera keeps out

`NearLens.settle` takes the lens where `chaseCam.ts` and the rooms put it and moves it by the least that will do.

1. It tries places on the same boom: round to either side, up, or nearer. Each has a cost by how far it is from the one wanted.
2. A place inside a solid or a person, or with 0.2 m or less to spare, is out. One with a solid across the line to the gull costs a good deal; one with a person near the lens or across the line costs by how near.
3. It keeps the place it has until another is clearly better for a third of a second, so it does not change sides frame by frame. A much better one is taken at once.
4. It eases there, and moves no faster than 7 m/s more than the gull's own and the view's turning, on an arc about her, not through her.
5. If easing would carry it through something it comes in along the line; if nothing on the boom is open it takes the nearest open place.
6. In a room too narrow for a boom it may reach back through the doorway she came by, if the line is clear.
7. Under a deckhead the walls can leave the lens right over her. There, and only there, it may come down and stand further off.
8. When it is within 3 m of her the view turns by the least that keeps her in the picture.
9. With a wall or a person at arm's length the near plane comes in to 0.1 m, so its corners cut nothing open.
10. **Reduced motion**: at most 20 degrees round and at less than half the rate; what is left in the way fades instead. The rule on bodies and solids is the same.

Nothing a guard sees or hears reads any of this, and no solid, perch, route or sight line was touched.

## What fades, and by what rule

A screen door (whole fragments left out, so no sorting and no new pass), by two distances:

- **from the lens**: whole at 2.2 m and gone at 1.2 m, nearer when the lens is close to the gull;
- **from the line between the lens and the gull**, in front of her only: down to 12 per cent along the middle of it, back to whole 0.34 m to the side. A person who stands before her is a ghost where she is, and whole elsewhere.

Who: the street's people and what they hold and lead (as before, now by the same rule), **the files' own people** (`castMaterial`, `src/gull/view/rig.ts`: none of them faded before), and soft things named in boxes. `fadeSoft(mesh, boxes)` takes a merged room's soft triangles into a child that fades; `fadeWhole(mesh)` does a whole mesh. The mesh's normals for Ultra's occlusion pass are cut by the same rule, so nobody who has gone leaves a shade.

## The four places from the rooms' agent

They are walks of their own now (`rooms4`, `rooms6`), each pose held three seconds and then a look all round. The lens never enters a body or a solid in them.

| Pose | Before | Now | |
| --- | --- | --- | --- |
| `o6_way_out` | The gramophone's table hid the lower half | The table, the gramophone and the flag with its pole fade; the way out is clear (`o6_way_out.jpg`) | **Mended** |
| `o3_tray` | Seen through an open leaf | The leaf fades; the gull and the desk are both plain (`o3_tray.jpg`) | **Mended** |
| `s1_way_in` | The crates filled the picture and the gull was out of it | The lens stands up through the open hatch and sees her on the ramp and both men below (`s1_way_in.jpg`) | **Mended** |
| `s3_crew_hammock` | Straight down, 61 degrees | Lower and further off, 45 degrees; the gull is whole in the picture (`s3_crew_hammock.jpg`) | **Half mended** |

The hammock hangs against the hull and the gull looks out from it, so there is no room behind her: the lens stands before her and looks back. More would want the hammock or the perch moved, which I have not done.

## The gull against pale things

**Measured first, on a flight** over the lower town, the Embankment and the river (`tests/gull/nearlensflight.test.ts` makes it, `tools/nearlens/against.cjs` plays it in the browser): each frame drawn with and without her, her own pixels against the ring of picture round them. "Apart" is the distance in colour (L\*a\*b\*); under 10 is what an eye passes over. Balanced, fair weather, 42 frames, the same for each:

| Her grey back | Apart, middle frame | Apart, worst tenth | Frames under 10 | Outline lost, middle frame |
| --- | --- | --- | --- | --- |
| **As it is** (0x8a95a4) | 27.6 | 17.3 | 0 | 8% |
| Darker (0x74828f), a smaller rim | 23.5 | 13.5 | 0 | 9% |
| Darkest (0x66727f), a smaller rim | 20.0 | 10.5 | 4 | 11% |

She is L\* 73 against 45 behind her. Under the overcast (12 frames) she is 57 to 67 against 24 to 40, and 20 to 37 apart. So over ground and water her paleness is what shows her, and the darker back that agent `cove` and I both expected to help is worse in all 42 frames. It was built, measured and taken out.

**Where she is lost** is before a bright sky. In that flight (8,207 frames) the chase camera, which stands above her, has sky behind her in none; in the fort's yard in 2 frames of 2,866; at the station in none. It takes a look up from below.

**What was built**: by day, when nothing but sky is behind her (three lines past her, followed over the ground's tops), her light is turned down to 36 to 45 per cent, a little cool, as any bird is seen with the light behind it. Feathers the sun comes through keep more. It eases in over a quarter of a second in the chase view and is off in rooms, at night and in the first person view. Nothing changes over ground.

From below, before a white cloud, the same instant (`gull-sky.jpg`):

| | Bird, L\* | Behind, L\* | Difference | Outline within 10 of its ground |
| --- | --- | --- | --- | --- |
| Fair, before | 71.0 | 81.2 | −10 | 41% |
| Fair, after | 59.6 | 81.1 | **−22** | 36% |
| Overcast, before and after | 46 | 75 | −28 | 8% |

**On `cove`'s eight places nothing changes.** Seven are over ground or water. (The quay's setts give −7 there, but that reading counts her shadow with her; in the picture she is plain.) The eighth (`g5_sky`, +2 L\* and 52 per cent of the outline) is level with the skyline: the wooded hill is behind her body and cloud just over her wings. The rule leaves it alone on purpose, because she would then be dark on dark trees. **That view is not mended.** It is a placed camera, lower than the chase camera stands.

Not measured: Smooth, and a hazy day's flight. The bird's shader has no preset in it, and the hazy view of the skyline looks like the fair one.

Other ways, if the owner wants more: a darker back (worse, above); the lens a little higher in level flight, which keeps ground behind her (it costs the view ahead); more black in the wing tips than the bird has (not true).

## What it costs

At a view with people close (`n1_people_close`, added to `tools/budget/views.cjs`), `tools/budget.cjs`, the build before against the build now:

| Preset | Draw calls | Triangles | Programs |
| --- | --- | --- | --- |
| Balanced | 821 → 821 | 7.12 M → 7.13 M | 125 → 127 |
| Smooth | 406 → 406 | 3.30 M → 3.30 M | 73 → 75 |

No new pass and no cap raised; the `budget` and `gate` suites pass. Two programs more are the files' people and their normals. The two builds also differ by what else came with `lead/b10`, which may be some of it. The camera's own work is 0.03 ms a frame in the middle and 0.2 ms at the worst hundredth, in the office and the market. The fade is a few sums a fragment on people only; on a real card it was not timed, here there is none.

## Checks

Each file alone, exit 0: `nearlens1` 14 tests, `nearlens2` 5, `nearlens3` 5, `nearlensflight` 2, `closefade` 6, `besidecamera` 3, `setPiecesView` 10 (one new: nothing of the gramophone or the flag's pole is left out of the fade), `plumage` 8, `gullView` 8, `camera` 27, `openingRoofs` 9, `groundcam` 5, `restview` 2, `wingframe` 2, `tableView` 5, `listed` 12, `closeup` 4, `people` 17, `peopleTown` 6, `figures2` 7, `figuresView` 10, `propsView` 8, `heldProps` 8, `finish` 10, `interiors` 7, `room` 3, `m4` 25, `m4pilot` 7, `m5pilot` 8, `m6pilot` 6, `m8pilot` 1. Type check and lint, exit 0. The browser suites, `budget`, `gate`, `layout`, `settings`, `touch` and the four `a11y` among them, are CI's.

## What is left

- The gull is out of sight for 0.27 s behind the floating bridge's tower as she comes round it, and as long under the station's canopy.
- Washing on a line and the dressing's flags in the street do not fade. They hang over head height or are met in the air for an instant; one line (`fadeClose`) on each material would do it.
- Under reduced motion a change of room is a cut of up to 3.7 m. It was so before; easing it would be the motion the setting is there to stop.
- The first frame after a gull is put down inside a narrow room (a test's way in, not a player's) can have the deckhead between: 0.08 s.
- The fort's yard needed nothing from the cove's own code.

`// handoff:` lines: `src/gull/view/m6props.ts`, three (the import; the flag, the curtains and the gramophone; the open leaves of the French windows). S-197's old wardroom curtain is no longer drawn, so its line went with it.

## For the owner

Each is built as recommended and is open.

| No. | Question | As built (recommended) | Instead |
| --- | --- | --- | --- |
| D658 | How much of a person before the gull is left? | 12 per cent, in a strip 0.34 m each side of the line | More (25 per cent: they read as people, and she is harder to see); or none |
| D659 | Go round people first, or only fade them? | Round, where there is room; the fade is for what is left | Fade only: the camera is steadier, and more people are ghosts |
| D660 | What does reduced motion get? | The same rule on bodies and walls, 20 degrees round at most, slower, and more fading | No moves round people at all |
| D661 | The white gull against a bright sky | Seen against the light, by day, only when sky is behind all of her; nothing changes over ground | A darker grey back (measured: worse everywhere but the sky); a wider black at the wing tips than the bird has; leave it |

## A paragraph for `CLAUDE.md`

- **The lens keeps out of people and solids, and what it cannot avoid goes thin.** `chaseCam.ts` and the rooms say where the lens would stand; `NearLens.settle` (`src/gull/view/nearLens.ts`, no three.js scene in it) moves it by the least that will do: round, up or nearer on the same boom, keeping its place until another is clearly better, never faster than `STRIDE`, and under a deckhead down and further off (`LOW_WAYS`). It reads the world through `cameraWorld` (`src/gull/app/game.ts`). Every person, a file's or the street's, and soft things fade by one rule (`src/render/closeFade.ts`: `nearFade` from the lens, `LINE` along the line to the gull), in the occlusion pass's normals too. A new curtain, flag or hanging cloth in a merged room is a box given to `fadeSoft`; a mesh of its own, `fadeWhole`; a drawn thing that is no solid (the gramophone's table) needs one as well, for the camera cannot know it is there. `tests/gull/nearWalks.ts` walks ten places and the rooms' four poses: no frame inside a body or a solid, the gull never hidden for more than half a second, with and without reduced motion (`nearlens1` to `3`). A new room or a narrow place is a walk added there. The gull's own light before a bright sky is `AGAINST_SKY` (`src/gull/view/plumage.ts`): over the town she is 14 to 50 L* lighter than her ground, and a darker back was measured and is worse.
