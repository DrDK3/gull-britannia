# Narrative systems: report

Branch `agent/narrative` (origin/main merged in at 44316c0, the new flight model). Brief: build the systems that let the story the writer delivered reach a player of Files 1 and 2.

## What a player now sees

| Before | After |
| --- | --- |
| Every radio line queued as "normal" or guessed urgent | Each line carries the priority the writer gave it; flavour is dropped when the radio is busy and stale, urgent interrupts |
| Mother speaks only when an objective moves | **Mother notices**: 42 reactive moments (a hop, a stall, kiting, a dive at a sentry, a third chip, a crust off the pavement, paddling, Kingswear, loitering, a second hit in the tea, a ghost delivery…), never over an alert, never two within 25 s, once a campaign / once a file / after a cooldown as written |
| Guards' bubbles only on their round and in alarm; everyone else silent | People in earshot talk now and then from their own pools: Borovsky's letters home, Mrs Pascoe's pasties, the cook's sugar, the courier's phrase book, the Commandant, the Marshal. Generic guard lines lost "little capitalist" and "bourgeoisie" (the bible forbids them) |
| The Bomber Wing never spoke | The Wing talk on the radio slot under their own names, marked **(in gull)**, italic with a dashed edge: on the roof, after a miss, after the break, after the signal (Mother: "Mrs Wimbush is making a noise. I take it for agreement.") |
| File 2's crowd had no faces from File 1 | Borovsky with a scrubbing brush at the south end, Mr Widger where his bench was; Mother points each out once |
| A hit on the Marshal was impossible | His greatcoat is a target (last in the list, under the canopy: a low pass from the parade side). He says "Ha."; Voronova: "He laughed. The Marshal laughed. I shall record it; nobody else will." |
| The mission ended on the review | **Intercept** (the garrison's memo as a typed carbon copy, the version chosen by what happened) → **Debrief** → **Review** (with the Committee's standing remarks and "Entered on Form 7G") → next file. Each one screen, skippable, "Try again" on every one; Compromised has its own intercept and debrief and puts "Try again" first with the focus |
| No idea who Scrumpy is | **Form 7G** from the title menu and the review: his particulars, then a page per file filed: citations and reprimands (new ones marked), the line in Borovsky's record, what was left in the pot, the Kommandatura's description, and Mother's note in her hand, initialled |

Screenshots (1280×720, headless Chromium), `docs/screenshots/narrative/`: `01_intercept`, `02_debrief`, `04_review_entries`, `05_form7g`, `06_form7g_file1`, `07_form7g_file2`, `08_wing_in_gull` (Gristle on the radio, in gull), `09_borovsky_mop` (his bubble and Mother's line). All opened and looked at.

## Verified

- `npm run typecheck`, `npm run lint`: clean. `npm test`: 206 tests in 23 files pass (after the merge). Mine: `priority` 3, `narrator` 11, `voices` 9, `awards` 7 (30), plus the pilot helper's event log and `flightHooks`.
- The pilot tests (`m1pilot`, `m2pilot`, `coach`) pass unchanged. `narrator.test.ts` flies the unseen route, the tea route and the alarm route with and without the narrator and compares results, stats, time and final positions: identical; and a File 2 run with the Wing.
- `tests/e2e/a11y.e2e.cjs` locally: 39 of 39 (was 19): Form 7G empty and filled, intercept, debrief and review both lost and won, scanned by axe with no serious or critical violation; the order intercept > debrief > review; "Try again" on each; nothing entered on Form 7G for a Compromised run; a citation (`m1.ghost`) on the review, on Form 7G from the review and from the title menu after reload of the screen.
- Not run here: `layout`, `onboarding`, `missions`, `gate`; CI ran them (see the end). Reactive lines use the radio slot only; no new HUD box.

## Decisions

1. **Priority**: the story's priority wins, except that a non-flavour line said with an alert or in the clock's last two minutes is still promoted to urgent (the ux heuristic). `Mission.say(speaker, text, dur, priority?)`; `Mission.sayLine(beatId, n, vars)` reads speaker label and priority from the story; every `say('Mother', line(…))` in m1, m1watch, m2 and mission.ts now uses it.
2. **Observers, not hooks**: `Mission.watchers` is stepped after `tick` while running. The narrator is one; it reads, queues radio and speech bubbles, and changes nothing a guard or the clock feels. Its generators are its own (`seed ^ 0x5eed` for variants, `^ 0xb0ce` for voices).
3. **Busy radio**: the narrator keeps its own estimate of the radio at 15 characters a second (it cannot see the bus, which is app code), waits 10 s after an urgent line or a warning banner, keeps 25 s between its own lines, and lets a held moment go after 20 s (the bus drops flavour older than that anyway). Delivery remarks go out at once, in turn.
4. **Campaign memory** (`once` moments, last variant used, stash and paper counts) is saved under `gull-britannia.narrator.v1`; Form 7G under `gull-britannia.personnel.v1` (`{ version: 1, files: { m1: { awards, filed } } }`); unreadable data starts afresh.
5. **New lines** in the writer's voice, kept inside story.test's rules: reactive `splashdown`, `long_drop`, `hop_first`, `stall`, `kite` (the brief asked for landing on the water and a long drop; the flight model now reports hops, stalls and kiting).
6. **Borovsky and Mr Widger in File 2** are figures only (no solids, no targets), at places marked unverified in `M2`. Borovsky uses the `scrub` pose: there is no mop or latrine hut yet.
7. The review no longer repeats the debrief under the remarks when the intercept and debrief have been shown.

## Reactive moments (story/reactive.ts, 51)

**Live (42)**: idle_nest, tumble_first, tumble_third, high, fast_dive, paddling, hop_first, stall, kite, splashdown, long_drop, kingswear, out_far, chip_third, crust, fishhead, pantry_first, pantry_third, pasty_unseen, bun_second, eat_paper_second, set_down_twice, early_drop, stare, among_friends, loiter, hover, gave_up, tea_twice, adjutant_hit, marshal_wing, cordon, courier_near, pascoe_near, mug, wing_miss_twice, wing_twice, signal_no_wing, canopy, ghost_delivery, loud_delivery, slow_file. Each fires in a scene in `narrator.test.ts`.

**Not yet (9, `NOT_YET` in narrator.ts)**: mud_worm (File 3), borovsky_after (Files 3–5), plates (4), dog_food (5), night_high and last_look (6); clerk_hit and officer_hit (Mr Widger and Grushkov are not targets); hobby (superseded: the base mission already says "three times is a hobby").

Approximations: `stare` is scouting within 10 m of a soldier (not checked for aim); `kingswear` is over land east of e −20; `fast_dive` needs >25 m/s descending within 30 m of a soldier.

## Awards (awards.ts `RULES`)

**File 1, decided (12 of 13)**: Tea Leaf, Laundry Day, Nothing Unusual, Ghost of Bayard's Cove, Standing Order 4, Lunch on the Wing, The Baker's Dozen, Before Pudding, Long Drop (`stats.longestFall`, new), Seen, Paper, Hobby. **Not yet**: Fish, Received (needs the mackerel).
**File 2, decided (8 of 10)**: For What They Are About to Receive, Before the Marshal, Mrs Wimbush's Contribution, Bun Fight, Eyes Front, RE-FORM, The Embankment Bombed, Counted. **Not yet**: Fresh Tea (samovar), Glory To (banner).
Intercepts: File 1 picks the courier's "good day" when Compromised, "the gull was seen with the dispatch" when carried in sight, the "nothing to report" body when no distraction or hit, else the tea report (also shown for the pump route: there is no written pump version). File 2 picks the strike-free memo when the formation was never broken. Committee remarks marked "Always" / "Always, last", "The Wing was signalled" and "taken without a strike" are now shown.

## Beats in Files 1 and 2 (beats.ts)

**Wired**: m1.wing_watch (subtitles only: no gulls are drawn on the hotel roof in File 1, and adding loafers would change the flock's generator and the pilots), m1.whitewash (20 s after the tag, or near the cook), m1.courier, m1.food_is_ammunition, m1.baker (a shout that brings the sentry while the dispatch is on the table); m2.marshal_seen, m2.wing_intro, m2.signalled_noise, m2.formed, the Wing's lines after m2.miss / held / broken / delivered, m2.marshal_hit, m2.bun, m2.borovsky, m2.clerk.
**Not yet (`BEATS_NOT_YET`)**: m1.mackerel (hand prop, mackerel item, delayed finish), m1.sugar (C1.3), m2.tagged_grushkov (not a guard), m2.banner_seen and m2.banner_down (C2.3), m2.samovar (C2.2), m2.compromised (a File 2 lockdown).

## Interfaces for File 3

- **Lines**: `this.sayLine('m3.x')` / `sayLineOnce(key, 'm3.x')`; the story's priority and speaker label come with it. A Wing line shows "(in gull)" by itself (cast side `wing`).
- **Reactive moments**: add to `story/reactive.ts` with `files: ['m3']`, then a detector in `Narrator.detect` (narrator.ts) on a `Happening` from the chronicle or on mission state; remove its id from `NOT_YET` and add a scene to `narrator.test.ts` (the coverage test fails until you do).
- **Beats the mission does not play itself**: a `fileThree` method in `beats.ts` (or entries in `AFTER` for lines that follow one of the mission's own).
- **Voices**: automatic. Any guard or npc whose id maps to a cast id (`castFor`, via `gameIds`) and has a pool in `M3_STORY.barks` speaks in earshot.
- **The end of the file**: add `m3: { awards, intercept, remarks }` to `RULES` in awards.ts. Each personnel id needs a rule or `null` plus a reason in `NOT_DECIDED` (awards.test checks Files 1 and 2; extend the loop). The intercept, debrief and Form 7G page then appear with no UI work. `RunFacts` (chronicle.ts) has first grabs, distractions, banners and lines said; add a fact there if a condition needs history.
- **The controller** builds the narrator for every operation in `startOperation`; nothing to register.

## Shared files touched (small, local)

`mission.ts` (say priority, `sayLine`, `watchers`, `stats.longestFall`), `m1.ts`, `m1watch.ts`, `m2.ts` (sayLine; the Marshal's target and `marshalHits`; two figures), `guard.ts` (two generic lines replaced, same count), `game.ts` (priority merge, narrator, record and Form 7G on finish), `App.tsx`, `Hud.tsx`, `gull.css`, `tests/gull/m1pilot.ts` (an event log and `flightHooks`; flights unchanged).

## Left over, and for the owner

1. The mackerel, the samovar, the banner and File 2's lockdown would each light up a beat, an award and (for the lockdown) a Compromised intercept for File 2.
2. Mother's note uses the system's cursive font, which headless Linux lacks (it falls back to a serif). A CC0/OFL hand font from Google Fonts would make the note read as handwriting; it needs a line in SOURCES.md.
3. Standing Orders as loading tips (story report item 7) not done: the loading screen is the ux engineer's and must not animate.
4. The `idle_nest` moment speaks only at the File 1 nest; `slow_file` repeats every three minutes without progress, which may be too often for a player who is enjoying the view.

CI on `3f0ee40`: green. Type check, lint, tests, build, and all five browser suites (a11y, onboarding, missions, layout, gate) pass: https://github.com/DrDK3/gull-britannia/actions/runs/46673758597 (the missions job was re-run once after apt on the runner timed out installing fonts; it then passed).
