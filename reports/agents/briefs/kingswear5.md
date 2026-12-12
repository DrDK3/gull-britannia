# Brief: Kingswear, fifth pass (agent kingswear5)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it; it is the law here), then
`reports/agents/kingswear4.md` (what the fourth pass did, what it left, and the lead's notes at its foot),
`docs/1967/kingswear-fourth.md`, section 4 of the fifth review (`reports/reviews/fresh-eyes-2026-12-11-fifth.md`,
K-1 to K-9) and the backlog's rows V-10, D43, D44, D45 and P-5 (`reports/backlog.md`). The fourth pass's brief,
`reports/agents/briefs/kingswear4.md`, has the rules that bind at Kingswear (the trains' envelope, the garrison's
posts, the jets, the boats, Files 5 and 6, vendored code, shaders, sources you may fetch): **they all still hold and
are not repeated here. Read its sections "Sources you may fetch" and "Rules that bind" as part of this brief.**

## Why this round

The owner, 10 December 2026, first on their list:

> "Kingswear is still very inaccurate - I really need attention to getting Kingswear and the station correct for 1967 - I also need train movement for a provincial station."

Four passes have been made. After the fourth the long slabs are houses and the station has its goods shed. What a
stranger still sees that is wrong is smaller, and this pass is to finish it: a short pass, loudest first, each thing
looked at in a picture from where a player sees it (from Dartmouth's Embankment at 300 to 500 m, from mid-river, from
the platform and from the hill).

- Branch: `agent/kingswear5`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4257. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- **Never run two browsers at once**; the lead and another agent share this machine. Before every browser run or bake,
  wait until `pgrep -f chrom | wc -l` is 0 and has stayed 0 for 20 s. Never run `playwright install`. Never kill a
  process you did not start. Iterate at `W=640 H=360`; the report's pictures at 960×540 on both presets (`QUERY=''`
  and `QUERY='?quality=high'`), as before and after pairs from the same views, in `docs/screenshots/kingswear5/`.
- **A bake is needed, and the lead does it.** Do not commit `public/geo/collision*`: trial bake (`npm run build`,
  `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test` again), put `bake:diff`'s table (cells
  and lists) in your report, expect changes at Kingswear only, then `git checkout -- public/geo`.
- Another agent (lastfiles) is changing the game's rules in `src/gull/game/` and the screens in `src/gull/ui/` at the
  same time. Keep out of both; mark anything outside Kingswear's ground `// handoff: (kingswear5)`.
- The lead is working in `src/render/shadowCull.ts` and `src/render/tiles.ts`: keep out of them.
- CI runs the unit tests in three parts beside the browser suites now. A run that ends "cancelled" is not your work.

## The work, loudest first

Take your own "before" pictures first, from your starting ref, and rank what you see against this list; say where you
disagree. For each item: the source, what you drew, how sure (E seen in a source, A inferred), and the pair's names.

1. **The seven flat-topped houses (D44).** 3510 (Kittery Court), 3738, 3776, 3531 (by the Yacht Club), 3470, 3789 and
   3762 still have flat tops and read as modern blocks among slate roofs. They are 14 to 30 m across, so the rule that
   pitched the six terraces (`KINGSWEAR_ROOFS`, `roof1967`, `src/render/layout67/plan.ts`: the top kept, the eaves
   brought down by a 3 m rise) is too shallow for them. For each: first say from the sheet of about 1960 and the air
   photographs whether a building of that outline stood there in 1967 at all (the audit's rule takes a later building
   out without renumbering: `KINGSWEAR_LATER`, `keepNumbers`; `tests/gull/sandquay67.test.ts` pins the count); if it
   did, give it the roof a house of its width had (a hipped roof, a double pile with a valley, gables with a lower
   wing), in slate, with chimneys where the rule gives them. No building is renumbered. Heights change: a bake.
2. **The split houses are blank walls from across the river.** Beyond about 120 m the facade's windows fade out, so
   from Dartmouth's Embankment, where every player first sees Kingswear, the terraces are plain painted walls. Find
   the fade (`src/render/fabric/facade.ts`, the wall's shader) and make a house still read as a house at 300 to 500 m:
   a window that fades to a darker mark, not to nothing, or a later fade. The rule draws both banks: show Dartmouth's
   hill from Kingswear too (four views, both presets, before and after), and keep it cheap (it is a shader's
   arithmetic, not geometry).
3. **3646's red tiles on every one of its houses.** The roof follows the parent's number, so a whole terrace above
   the yard is red tile. Give each house of a split terrace its own roof from the slate palette (a red tile roof
   on one in several at most), by the house's own seed, without renumbering.
4. **A man stands on a rail.** One of the street's standing people is on the rail of the release road's disused stub
   at (48.7, 95.5) on both presets. The street's plan must keep standing people off every track at Kingswear, used or
   not (2.6 m from each road's centre line, as the platform's own people keep: `src/render/period/platformFolk.ts`),
   the same on both presets. Read CLAUDE.md on why that plan is delicate: it places benches too, benches are solid,
   and a change that moves a bench is a bake. Make the narrowest change that moves that man, say what else moved
   (`tests/gull/peopleTown.test.ts`, `townsfolk.test.ts`, `platformFolk.test.ts`), and check no other standing person
   in Kingswear's box is within 2.6 m of a centre line.
5. **The slope's gardens (K-6).** Above the houses the photographs of 1928 show terraced gardens, allotments and
   glasshouses in strips; the game has lawn and round trees. By 1967 there were fewer (inferred): draw strips where
   the photographs show them and the sheet of about 1960 does not show a building: beds in rows, a few low walls and
   hedges, a glasshouse or two, a shed. Paint in the ground's shader where paint will do
   (`src/render/ground67/paint.ts`: drawing only); anything that stands is solid and the same on both presets, or is
   named in `notSolid`. Do not move a tree (a tree is solid by its plan, and File 6's sight lines go with it).
6. **The station, once more against the photographs.** With your own pictures from the river at 150 m and from the
   Embankment, say what still differs from EPW024180 and EPW024212 and from what Wikipedia's article says stood in the
   1960s, and mend the loudest one or two (the train shed's gable ends, the roof's ventilator, the awning's valance,
   the station building's chimneys, the Royal Dart Hotel's clock tower if it still does not read: K-9). The pontoon's
   roof stays as it is (D45).
7. Only if all of that is done and the budget allows: the pale rocks of the foreshore toward Kingswear Castle (K-7).
   It is a change to the ground: a bake and File 6's flights in hand.

## The budget is at its cap, and you measure it

The lower preset's town view was over its cap after the fourth pass, and the lead won it back (P-5;
`docs/perf/budget-after.md`, its last section). **Before you start and when you finish, run `node tools/budget.cjs` on
both presets at the four capped views and at Kingswear** (`s05_town_roofs_oblique,s08_lower_ferry,m1_opening,
m6_opening,s06_kingswear_station`), put the table in your report, and run `npm run e2e -- <url> --only budget`. No cap
is raised: what you add, you win back (a roof is a few triangles; a garden bed is paint, not geometry; a merged mesh
more than 200 m across with 30,000 triangles is cut into tiles that are culled by their box, so keep new geometry in
meshes the tiling can cut, and off the shadow pass where it casts nothing that is seen).

## Verify and hand back

`npm run typecheck`, `npm run lint`, `npm test`, each to a log file and judged by its exit code (never through `tail`
in an `&&` chain); `npm run build`; the pairs of pictures; the budget table and suite; load time before and after
(`node tools/measure-load.cjs`); the trial bake and `npm test` again after it. Then `reports/agents/kingswear5.md`:
your first list from your own "before" pictures, item by item what became of it (done, with the pair's names; or left,
and why); sources and confidence for each thing drawn; what changed in the solid town; `bake:diff`'s table; budget and
load on both presets; handoffs; what is left; and anything the owner must decide, each with your recommendation.
Research that contradicts what is drawn goes in `docs/1967/kingswear-fifth.md` with its source.
