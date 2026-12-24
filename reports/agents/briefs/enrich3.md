# Brief: the additions answer the gull, and four more of them (agent enrich3)

Branch `agent/enrich3`, preview port 4379, decisions D290 to D295. Read `CLAUDE.md` and `reports/agents/briefs/dec14.md` first, then `reports/agents/briefs/enrich.md` (the brief this one follows), `reports/agents/enrich.md`, `reports/agents/enrich2.md`, `docs/1967/additions.md` and `docs/1967/additions-street.md`.

The owner, 24 December 2026 (O-98), in their words:

> Please enrich the game with historically accurate additions (British and Russisian, civilian and military) with the best graphic fidelity availble form the outset.

And the same day, of the people in the castle (O-96): "I need people to be moving - at the moment they are like statues."

## Why

Eleven additions are live: the flying boat, the salmon netsmen, the field kitchen, the houseboat, the armoured carrier, the kvass barrel, Punch and Judy, the Premier's bust, the railway's lorry, the road gang and the chess tables. They are well drawn and they stand still. Both agents who built them said the same thing in their reports: nothing of them moves, and nothing of them can be taken. A gull's business with a field kitchen is the bread; with a Punch and Judy show it is the sausages. And the owner has just called people who stand still statues. So this sitting is three things, in this order of worth: the additions answer the gull, the additions come to life, and then more of them.

The lead has built the first answer already, and it is your pattern: a dropping of the operative's own on the bust's bronze is entered by the corporal (`AdditionsPlay`, `Mission.additions`, `src/gull/game/additionsPlay.ts`; the garrison's form `g.wash` in `src/gull/game/medals.ts`; the beat `additions.bust_hit` in `src/gull/game/story/common.ts`; `tests/gull/additionsPlay.test.ts`). It finds the thing in the world's own scenery by its group, so a town without it has nothing to answer; it is no incident and no rung; the flock's droppings are not entered.

## What to do, in this order

1. **Things to take (D278, D284).** Five, each a real item of the game (`src/gull/game/items.ts`; a new kind where none fits), lying where its addition's plan puts it, taken with `{interact}` by the rules every other thing is taken by (`findGrabbable`, `nearestItem`), carried, dropped and eaten or lost as its kind already is: a salmon from the netsmen's boat or the beach, a loaf from the field kitchen, the sausages from Punch and Judy, a cup from the kvass barrel's table, and a chess piece from a board. Extend `AdditionsPlay`; put nothing of it in a file's own mission.
   - Whoever keeps the thing answers, through the people's own rule (`TownsfolkPlay`: the additions' people are the last of the street's standing people, `ADDITION_FOLK`): a shoo, a shout, a chase of a few steps. One person at a time, as that rule has it. **No incident and no rung in any file**, as the bust: a file's balance is not yours to move, and `tests/gull/firststarts1.test.ts`, `firststarts2.test.ts`, `openings.test.ts` and each file's pilot pass unchanged. Nothing can be taken during a file's lessons.
   - The world shows it: the thing is gone from its place while it is away (so it is a piece of the model that the view can hide, read from the game's state, not from the view's own clock), it is drawn in the beak at the standard of the things in `src/gull/view/` that agent `things` redrew, and it is back in its place when the file is next opened. A chess piece taken stops the game it was in: the two players look for it. The sausages are a string.
   - One line of Mother's a thing the first time in a file, through `Mission.sayLine` with a beat in `story/common.ts`, or none where a toast in the keeper's voice is funnier. At most three new medals for the five (the case holds 31 and `tests/gull/medals.test.ts` caps it there: raise the cap by what you add and say so); whether each thing has its own or one is given for all five is D290.
   - A thing that an order of a file wants must never be confused with one of these: the delivery rule (`Mission.findPerch`, `wantedDrop`) and the markers pass their tests (`tests/gull/delivery.test.ts`, `m1take.test.ts`).

2. **The additions come to life.** What a visitor would see move, drawn by the mission's clock so that a frozen script and a test see the same thing, and standing still under reduced motion:
   - Smoke from the field kitchen's chimney and the tar boiler, steam at the roller's chimney, the brazier's glow at the watchman's hut. Look first at how the game already draws smoke (the tank's gun, a struck helicopter, the trains' engine) and use that, not a new mechanism.
   - Punch and Judy: the puppets play (a few poses in a loop: the stick, the crocodile, the sausages), and the children watching react.
   - The people of every addition have something to do with their hands: the kvass seller fills a cup and the queue moves up one place, the cook ladles, a chess player moves a piece and the other thinks, the road gang's man rakes while two confer, the netsmen haul. Agent `castlefolk` is giving the castle's standing people movement in the same week (O-96): if its work is merged on the branch you start from, read `reports/agents/castlefolk.md` and **use its mechanism**; do not build a second way for a standing person to move. If it is not merged yet, build the things' own movement first (smoke, puppets) and merge `lead/b10` again before the people.
   - Nobody's feet leave where the plan put them (they are solid posts where they stand, and `tests/gull/peopleTown.test.ts` holds everyone's feet): hands, heads and trunks move.

3. **Four more additions**, on the mechanism that is there (`src/gull/game/additions67.ts`, `src/render/additions67/`, the bake's `additions` list; change the meaning of nothing in it), each researched, drawn finished with a far shape of a tenth or less, placed by a fixed plan on no shared stream, with a studio subject and a test, exactly as `enrich.md` sets out. Chosen from those written up and not built, in this order unless the research says otherwise:
   - **The ice-cream van** (C6; D285 recommended it "once it has a kerb of its own"). No brand, no chimes that are anybody's tune. It needs a stand off every road the traffic and the tank drive, off File 2's parade ground and clear of the people's plans; a cone or a wafer is a sixth thing to take, if step 1 is done.
   - **The despatch rider's motorcycle and sidecar** (A8), at a barrier or a headquarters, with its rider.
   - **The air-raid siren on its pole or roof** (A11): a post (`gatherPosts`), on a public roof where a gull would perch beside it. It makes no sound in this round.
   - **A whaler under oars' rest at the College's moorings** (A9), or the officials' saloon whose name is Seagull (D6) at the College's steps: whichever the budget allows. A thing afloat is a lying vessel clear of every mooring's swing, S-197's track, the ferries and File 4's and File 6's water.
   If the budget will not take four, build fewer and say which and why.

## What binds you

- Everything in `enrich.md`'s "What binds you" and `dec14.md`. You bake nothing: say exactly which lists a bake should change.
- **The budget has almost nothing left where the town is densest.** After the last sitting, millions of triangles a frame: Smooth's Lower Ferry view 4.12 of a cap of 4.15, its town roofs 3.55 of 3.65, File 1's opening 4.07 of 4.20; Balanced's Lower Ferry 8.60 of 8.75, File 1's opening 11.51 of 11.65, File 6's 13.60 of 13.90. No cap is raised. A thing that moves costs nothing more if it is the same triangles turned; smoke is a handful of quads. Run the `budget` suite on both presets before your first change and after your last and give both tables.
- Game logic is deterministic and DOM-free (`src/gull/game/`): no `Math.random`, no wall clock; anything random is the mission's `Rng`. Free flight has a wind: a test that lets a thing fall stills the air first (`world.setWind(undefined)`).
- Other agents' ground, not to be edited beyond a marked hand-off: the people's code where `castlefolk` worked (use what it offers), the larger ships and their wakes (`ships2`), the signs' rule (anything you letter passes `tests/gull/signsFit.test.ts` or is held by your own test, and is listed in your report).
- Player-facing words: British English, dry, deadpan, under 140 characters, no exclamation marks from Section G; the garrison may shout; no key letters (`{interact}`); a Russian line never smaller than the English under it; no brand, no real company, no real person. After any change to them run `tests/gull/story.test.ts` and `tests/gull/text.test.ts`. List every new word in your report.
- Decisions you take for the owner are D290 to D295: build what you recommend and record each as open in `reports/backlog.md` (rows are single lines; add yours after D289's place and touch no other row).

## Hand back

`reports/agents/enrich3.md` as `dec14.md` sets out, with: each thing to take (where it lies, who answers, what the player is told, the test that holds it), what now moves and how it is drawn, each new addition with its sources and what is estimated, triangles near and far, what is solid, the budget tables, what a bake should change, every new word, every `// handoff:`, what was not reached and what is still wrong. Pictures in `docs/screenshots/additions/` (small JPEGs): each thing in the beak and gone from its place, each addition in play on Balanced and Smooth, and two or three frames a second apart of anything that moves, so that the lead can see it move. Your last commit runs CI: wait for it and say what it said.
