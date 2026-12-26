# Brief: a new file, the submarine that is ours (agent periscope)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then `docs/story/bible.md` from end to end
(the voice, the spine, the cast, the calendar and the Never list: all of it binds), `docs/story/missions/m7.md` and
`reports/agents/seventh.md` and `homeward.md` (how the last file built was designed, written, built and proved:
yours is built the same way), `reports/agents/lastfiles.md` and `m6.md` (File 6: the chain, S-197's way out, the
gale), `docs/1967/cruiser.md`, and then this brief.

- Branch: `agent/periscope`. Preview port: 4335. Scratch: the path the lead gives you.
- Decisions you take for the owner: D433 to D440. Build what you recommend and record each as open.
- The owner's requests this serves: O-116 (the level), and O-118 (the picture) in everything you draw.

## Why

The owner, 26 December 2026, in their own words:

> I have an idea for a new level - please adapt as necessary to fit with the story, continuity and progression of
> the current game - my premise is that the gull has to locate a British periscope in Start Bay - it then needs to
> guide the submarine into the river to blow up a Russian boat - the gull then needs to guide it out of the river
> before Russian jets, boats and helicopters hunt it down. I need your help making this level playable and
> enjoyable.

and, in the same message, for everything from now on:

> From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of
> available free development technologies and practical target hardware. The graphical ambition should be
> comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not
> default to cartoon graphics or generic low-poly scenery simply because they are easier to generate.

Three acts, then: **find her, bring her in for one shot, bring her out under a hunt.** It is the first file in
which the gull is not taking a paper: it is somebody's eyes. Judge every choice by CLAUDE.md's question: would a
stranger notice it, enjoy it, and finish the file?

## What the lead has settled (the continuity; adapt the rest)

- **It is File 9, a second postscript.** It opens when File 7 is closed, is offered from File 7's end sheet, and is
  never part of the campaign's "complete" at File 6 (as File 7 is not: `postscript` in `src/gull/app/briefings.ts`).
  Section G is dissolved and Mother is a private citizen with a suitcase wireless aboard the *Dorothy May*: she
  still numbers things. Read how File 7 handles that and follow it.
- **Nobody is hurt, and nobody is in danger.** The bible's Never list is not adapted: no death, no injury, no
  cruelty, no real ship, unit or person, nothing from a film or a television programme (no title, line, scene or
  prop: a submarine story is where this is easiest to break), no joke that leaves a sailor smaller than he was.
  So "blow up a Russian boat" is a boat with nobody aboard, and it is the gull who makes sure of it before the
  shot: that is a beat of the file, not a footnote. The lead's recommendation, in the bible's own terms (paper is
  the target, and "paper is what gulls take"): **the Kommandatura's records lighter**, Finance Section's overflow
  afloat, every form filed since 1963 in quadruplicate, moored out of the way because nobody wanted it, with one
  watchman who goes ashore for his tea. What goes up is paper, for a week, over the whole harbour: the picture the
  file is remembered by. If your reading of the story gives a better empty boat, take it and say why (D-number).
- **She is British, invented, and has a reason to be there that is funny and dry.** No real submarine's name or
  class name on her; her type may be honest for June 1967 (research it: `en.wikipedia.org` is allowed; what you
  cannot find, estimate and mark (E)). Who she is, why she is in Start Bay four years after the Treaty of Torbay,
  and why she will take her pilotage from a herring gull, are yours to write with the bible in hand. One line of
  thought, not an order: she sailed in October 1962, was never told, and accepts no signal she cannot verify.
- **The hour is chosen by the tide and the light.** A submarine comes in on the flood and must be out before the
  ebb leaves her on the bar: the tide is the file's clock, and a player can read it. The bible's tides are
  estimates from the moon (springs near 9 to 11 June, so again about 23 to 25 June, high water near 19.30 to
  21.00); in at sunset and out in the dusk under searchlights is the cinematic choice, and Saturday 24 June 1967
  about 20.40 is the lead's estimate, to be checked against the bible's own rule and recorded (D-number). Add the
  row to the bible's calendar and wind tables.
- **Start Bay is sea the game does not have yet.** The play area is `PLAY_BOUNDS` (`src/gull/game/playArea.ts`):
  the Range's box ends at n −1500. A box of open water south and south-west of it is the bay's edge and is enough
  to be lost in (keep it clear of any coast the terrain only guesses at, or give it a collision grid:
  `CAPTURE_AREAS`, `src/gull/app/game.ts`, and CLAUDE.md's paragraph on the cruiser and the play area). **You bake
  nothing**: if you add a capture area or anything to the fixed scenery, the lead bakes when you hand back, so say
  exactly what the bake will add. The file's own things (the submarine, the lighter, buoys, searchlights) are the
  file's props and solids, as the steamer is in File 5 (`steamerSolids`) and the *Dorothy May* in File 6: no bake.
- **The hunters are the game's own.** Jets (`Jets`, `JetsPlay`, `JET_POLICY`), helicopters (`Helicopters`,
  `HELI_POLICY`: one of their stations is between the castles), the Soviet patrol vessels and the picket boat
  (`src/gull/game/flotilla.ts`, `FIXED_AFLOAT_1967`), the cruiser 412 in the Range, the lookouts on the church
  towers, the garrison's posts and searchlights, the alert ladder (`src/gull/game/alert.ts`: one incident, one
  rung, in every file). Give the file its policies; make no second mechanism for a thing that has one. The Higher
  Ferry runs on her wires across the river, the chain lay between the castles in File 6, and the boom of floats
  lies off S-197's berth: each is a gate a submarine cannot ignore, and each is already in the game.

## The play (the lead's recommendation: test it, change what the figures say is wrong, and say so)

1. **Find her (two to three minutes).** Open water and no marker to fly to. What a gull has: height (the feather
   of a periscope is a white line seen from far up and not at all from low down), other birds (gannets and terns
   work over a wake: the wildlife is a registry, `src/gull/game/wildlife.ts`), the sun's glint on a lens, and
   Mother's bearings from the *Dorothy May*'s set, spoken, coarse, and better each time (in File 4 the garrison
   took bearings on her: now she takes them). The long call is answered. She is found when the gull stands on her.
2. **A gull on a post is not a periscope.** The lead's central idea: the gull hides her by sitting on her. While
   the gull stands on the periscope a watcher sees a gull on a post; with nothing on it, a watcher whose eye
   crosses it sees a periscope, and that is an incident. So the player's loop is: fly up and ahead to see who is
   watching and where the way is (scout), fly low ahead and she follows where the gull went (lead), come back and
   stand on her while an eye sweeps (cover), and stop her when the way is shut (a call). Every state has its
   prompt in the plan's place on the screen, from the same tests the watchers' eyes use (CLAUDE.md, "After the
   tag, the plan is on screen"). It must work with the keyboard alone and with a trackpad, in both styles of
   flight, and a stranger must be able to do it from what the screen says.
3. **In, on the flood.** Past the cruiser, between the castles, as far as the lighter's mooring. Keep the way
   short enough that the whole file is ten to twelve minutes: measure her speed and the distances before you
   place anything, and place the lighter where the story and the clock agree (the lower harbour, Warfleet, the
   Bight: yours to choose, with the moorings' swing, the ferries and S-197's channel clear of it:
   `tests/gull/afloat.test.ts` and CLAUDE.md on what lies where).
4. **One shot, and nobody aboard.** The gull gets the watchman ashore, or waits him out, by means that are the
   game's (food, a call, his tea: the people's answers are a registry too); gives the Captain a mark to lay on;
   and need not stay for it. One torpedo, one chance to set it up well, a way to try again that costs time and
   tide. Then the paper.
5. **Out, on the ebb, hunted.** The alarm, the jets down the river's line, a helicopter over the water between the
   castles, the boats and their lights. The same loop under pressure, with the tide running out as the clock, and
   friends: the Wing came unasked in File 7 and may again (forty gulls on forty posts is a hunter's bad evening).
   It ends when she dives in the bay, with something the player keeps (a print for the end sheet, a line in Form
   7G, a medal: `src/gull/game/medals.ts`, `awards.ts`, `photographs.ts`).
6. **Losing is "Compromised", and kind.** Seen too often, she goes home without her shot and says it was not the
   gull's doing; aground on the ebb she waits for the next tide under a tarpaulin. Checkpoints at found, inside and
   after the shot (`src/gull/game/checkpoints.ts`), so no one flies the bay twice for a mistake at the castle.

## The picture (O-118 binds everything you draw)

The submarine (what shows of her: periscope, the feather and its wake, the fin if she ever breaks surface), the
lighter and its paper, the torpedo's track, the burst (water, smoke, light, and then a harbour full of falling
forms), the hunters' searchlights on the water and the dusk itself are made to be looked at close to: real
proportions from research, modelled form, physically based materials with wear and wetness, light that behaves.
Look on Ultra first and make Balanced and Smooth measured reductions of it. Nothing may wait for the graphics card
where a player waits, reduced motion is honoured (no flash, the burst shown standing), and the `budget` and `gate`
suites' caps hold: the file's opening needs its own view in `tools/budget/views.cjs` if it is heavy. A plain
prism, a flat colour or a sprite that reads as a sticker is a fault to report, not a style.

## Order of work (a commit for each; push after each)

1. **The story on paper**: `docs/story/missions/m9.md` in the form of `m7.md` (where it sits, the situation, the
   acts beat by beat, every line with its speaker, the endings, what is seen and not told), and the bible's
   calendar, wind and cast rows. Read it as a stranger before you build.
2. **The logic, deterministic, with its pilot**: `src/gull/game/m9*.ts`, `story/m9.ts`, `operations.ts`, the
   play box; `tests/gull/m9.test.ts` and a pilot that flies it with the player's inputs only
   (`tests/gull/pilot.ts`) on twenty seeds, winning; a losing flight for each way of losing; the literal stranger
   (`tests/gull/stranger.ts`) through the opening under the radio's rule (`openings.test.ts`), and say how far he
   gets by himself. Every wait counted, every lesson giving way to the action it teaches.
3. **The view**: props, figures, effects, the prints (`photographs.test.ts` holds every print), the briefing,
   the end sheets, the title's row for the file, sound (all sound is synthesised: `src/gull/app/sound/`; nobody
   building this can hear, so every level is set by measurement, `tools/measure-sound.cjs`, and captioned).
4. **Play it and cut**: fly it yourself in the browser at least three times from the title, time each act, and
   take out what a stranger would not miss. Say in the report what you cut.

## Rules for every commit

- Other agents are at work: `edge` (the street's people at the water's edge, the Higher Ferry's gates, the ferries'
  crews: keep out of `townsfolk.ts`, `crew.ts` and the people's plans), `fields` (hedges and pasture:
  `src/render/green/`), and soon one on orders of the day and progression (`src/gull/app/progress.ts`, the title
  screen and free flight's own orders: touch those only as far as listing and opening a new file needs, and mark
  each such change `// handoff:`).
- Game logic stays deterministic and DOM-free; every line is said through `Mission.say`, `sayLine` or `sayTurn`;
  no key letters in text; British English; no exclamation mark from Mother, the Wing, the skipper or the Captain;
  a radio line under 140 characters; Cyrillic only on a sign, a stencil or a banner, and then correct.
- Accessibility is a requirement: every objective by keyboard alone and by trackpad, HUD text on a solid plate at
  4.5:1 and 16 px at 1080 lines, reduced motion honoured, captions for every new sound.
- After any change to the player's words run `tests/gull/story.test.ts` and `tests/gull/text.test.ts`.

## Verify and hand back

As `dec14.md`. The figures the design rests on (her speed, each act's minutes on twenty seeds, how often the
stranger finds her and in how long, how many incidents a careful and a careless flight have); the tests you ran,
each alone, with counts and exit codes; the `budget`, `gate`, `campaign`, `a11y` and `layout` suites where your
change reaches them, before and after; pictures of every act on Ultra, Balanced and Smooth in
`docs/screenshots/periscope/`, the burst and the paper among them, and one under reduced motion; what your last
commit's CI run said. Then `reports/agents/periscope.md`: the design and why, what changed, the interfaces others
need, how it was verified, what is left, D433 to D440, every `// handoff:`, any command that was refused, what
the bake must add if anything, and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
