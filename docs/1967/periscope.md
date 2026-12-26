# A British submarine in Start Bay, June 1967

What File 9's submarine, her torpedo and what shows of both are drawn and flown from (`src/gull/game/m9sub.ts`,
`src/gull/game/m9.ts`, `src/gull/view/m9props.ts`, `src/gull/view/m9effects.ts`). She is invented: no real ship is meant
and her name is not painted on her. The figures are a type's, so that nothing about her is wrong for the year.

Read on 26 December 2026, on en.wikipedia.org: "British T-class submarine", "HMS Alliance (P417)", "British 21-inch
torpedo", "Periscope". No article was found for a ship named *Tardy*. What was not found is estimated and marked (E).

## The type

| | Found | In the game |
| --- | --- | --- |
| Boats of 1944 to 1947, rebuilt in the 1950s with a streamlined casing and a tall fin in place of the old bridge | T class (built 1935 to 1945; the later boats converted) and A class (85.8 m by 6.8 m), both still in service in 1967 | a boat of that kind, never seen above her periscope standards |
| Speed under water | T class 9 knots as built (for an hour), A class 10 knots after streamlining; a converted T class about 15 (E, from memory) | `SUB.follow` 7 m/s, 14 knots, when she is following; half that with the gull aboard; a patrol of 4. A game's figure: at 4 knots, which is what a captain would use in a river, the file would take an hour |
| Depth needed | keel to periscope head about 15 to 18 m (E) | she refuses water under 6.5 m. **Not honest**: at periscope depth a real boat needs more than twice that, and most of the harbour has not got it. The Dart's channel is what it is |

## The periscope

- Two: a large one for searching, with a head the size of a man's, and a slender one for attack with a head a few
  centimetres across. Drawn so: tubes of 0.25 m and 0.17 m, heads of 0.26 m and 0.07 m (E).
- Under way it leaves a wake that is seen when the thing itself is not, and was used sparingly for that reason ("Periscope").
  This is the file's whole rule.
- Colour: grey-green paint worn to brass at the head, with salt and weed (E).

## The torpedo

- The 21-inch torpedo of 1925 design was the submarines' standard one into the 1960s. It ran on a burner cycle,
  and so left a track of bubbles; an electric one would not have.
- 45 knots (E, from memory): 23 m/s in the game (`SHOT.speed`).
- The track comes up behind the torpedo, since the bubbles take time to rise. Drawn at its position.

## The records lighter

File 7's store lighter (`m7craft.ts`), with steel cabinets, bundled forms and three crates: fines, the years 1963 to
1967, copies. The Finance Section, its records and the lighter are the game's own.

## The burst

A warhead under a hull throws a column of water straight up before the smoke; the smoke follows; what was in the hull
falls last. Heights are the game's (E): the column to about 45 m, the smoke to about 55 m, paper to 130 m.
