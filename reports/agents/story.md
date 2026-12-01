# Story: report

Branch `agent/story-2`, built on the saved work of `agent/story` (merged first). Scope as briefed: a bible, level briefs for all six files, the words as typed data, and Files 1 and 2 speaking from it.

## What I wrote

| Path | What |
| --- | --- |
| `docs/story/bible.md` | The world, Section G, Mother, the Committee; the spine and the twist and what each file adds; Scrumpy and how the player knows him; arcs, voices and three lines for every named character; running gags with set-up and pay-off; a June 1967 calendar; backlog D1 settled; a "never" list. 2,498 words |
| `docs/story/missions/m3.md` … `m6.md` | Level briefs: premise, places with e and n, cast, the clock, three to five approaches, a set piece, a new perception rule, objectives, beats (ids match the code), Compromised, the hand-off, a build list |
| `docs/story/missions/m1.md`, `m2.md` | What File 1 and File 2 need to carry the story, in order of value, without changing their structure; which beats are not yet wired |
| `src/gull/game/story/` | `types.ts`, `cast.ts` (27 people, Form 7G, Standing Orders, generic barks), `m1.ts` … `m6.ts`, `common.ts` (the base mission's lines and the Committee's standing remarks), `reactive.ts`, `index.ts` (look-ups: `line`, `pool`, `bark`, `guardLines`, `objectiveText`, `perch`, `toast`, `remark`, `fill`) |
| `tests/gull/story.test.ts` | 14 tests: speakers in the cast and in that file; 140 characters; no key names; tokens are actions; no exclamation mark from Mother, the Committee, the Wing, the skipper or the Marshal; no Cyrillic in speech; a briefing of 80 words or fewer with one-line orders; dossier, debrief both ways, intercept, remarks, citations and a reprimand in every file; 15 beats or more, with a start and a Compromised beat; six lines a tier for named guards, three for others; no duplicate ids; 40 reactive moments or more; every `line('…')` the game asks for exists |

In numbers: 134 beats (220 radio lines with the base mission's), 807 barks in 40 pools, 46 reactive moments (92 variants), 53 citations and reprimands, six intercepts, twelve debriefs.

## Files 1 and 2 in the game (words only)

`briefings.ts`, `m1.ts`, `m1watch.ts`, `m2.ts` and `mission.ts` now ask the story for every line: briefings, Mother's radio, objectives, perch names and hints, the Wing's toasts, the debriefs, the Compromised debriefs, the Committee's remarks, and the cast's speech. Borovsky, Cpl. Dunayev, Mrs Pascoe, Lt Voronova, Pte Kulik and Pte Osipov have personal pools in place of the generic ones (`guardLines`); Grushkov's and the courier's lines come from theirs. No logic, timing, objective id or behaviour assertion changed. Two care points:

- A guard's line kinds are kept exactly as before (Mrs Pascoe and Voronova still have only their own kinds; the others keep every default kind), so the seeded generator is drawn the same number of times and the pilot runs are unchanged.
- Coach lessons were tightened in place in `coach.ts` (one sentence each). I left them there rather than in the story: each is bound to its own `done` condition.

Fixed on the way: Mother no longer names keys ("Brake with S … hold R" is now `{back}` and `{land}`), has no exclamation marks, and no longer calls Voronova "he". "One chip was requisitioned" no longer prints for two chips. "Splendid" is now "satisfactory": she has five files to warm up. Operation PRIBOI is now OTLIV.

Updated a test that counted lines: `tests/gull/text.test.ts` counted only literal `say(...)` strings, which are now mostly `line('…')` calls; it now also measures every story radio line against 140 characters.

## What I changed in the working story, and why

1. **PRIBOI is now OTLIV**, *otliv*, the ebb. *Priboi* is the surf breaking on a beach, which is wrong for an operation timed for the lowest water of the month.
2. **The twist has a mechanism.** The design said the leak was the Committee's budget memo, read by Voronova. Now: the Committee minuted Section G's winding-up and its assets (Item 7, Economies); Mr Widger, its minute-taker, is also a clerk in the Kommandatura's Finance Section and files a carbon of everything with Finance; Voronova reads Finance. Nobody betrays anybody. The joke lands on procedure on both sides, which is the brief, and the clerk from the chip bench becomes a character.
3. **Mother has a want.** The *Dorothy May* is named for her: Dorothy May Yeo, a WRNS plotter in 1944. The skipper asked her a question on the quay on 3 June 1944 (File 1 is its anniversary); she was posted the next morning and has sent him only dispatches since. It is never said aloud. The player puts it together from the boat's name, a photograph in the tin (File 3), Voronova's note "to the *Dorothy May* (both)" (File 5) and Mother's own signature on File 6. File 6 ends with the skipper at the wheel of the last ferry: "Good evening, Dorothy." She sits down.
4. **File 4 has a cost for File 6.** S-197's wireless operator has two bearings on Mother's set. The wheel is still the exchange currency, as proposed; the third bearing is what her last broadcast gives away.
5. **File 5's film is the reveal.** The dog carries the Committee's own minutes to Rostock (Voronova's filing, forwarded), so the twist lands in play rather than in a debrief.
6. **File 6 is about a paper, not a ticket.** Borovsky has a ticket but no warrant: the Marshal gave him leave in File 4 and the Colonel has left it in his in-tray. Scrumpy's arc closes by putting a paper into the hand of the man he took one from in File 1. The chain is the 1940 boom, kept greased by the castle's custodian because nobody told him to stop.
7. **Borovsky's file entries changed** where they now have scenes: File 3 he nets Scrumpy and lets him go; File 4 the Marshal asks whether he is happy; File 6 he leaves *with* a ticket, a warrant and his mug.
8. **The game's cast wins over the previous writer's.** The baker is Mrs Pascoe (not Miss Luscombe), the courier a despatch rider who lunches at the field kitchen (a standing order forbids a dispatch where food is served), and Cpl. Dunayev is in the cast.
9. **Voronova ends decent.** She keeps her word in File 5 and lets Mother onto the last ferry in File 6 ("Good night, Mrs Yeo"). Her last memorandum: "1. There is one gull. 2. I have counted. 3. Leave him alone."
10. **File 6 cannot end badly for the story.** Compromised there still sends Borovsky home (the next morning) and Mother away; only the boom and the review change.

## Against the 1967 research

- **Sandquay was a marina with a hotel by 1965**, and tankers brought fuel there for the College. File 4 puts S-197 at the fuel berth and the officers' mess in the hotel, which fits. The training ship drawn off Sandquay is post-1992 and must go (already in the research).
- **The Higher Ferry in 1967 was floating bridge No. 7, paddle-driven**, and the paddle steamer *Duke of Devonshire* lay just below it on the Kingswear side; **Britannia Halt** stood by the Kingswear slip. File 5 uses all three. The 07.05 from the halt is invented.
- **The passenger ferry was British Railways' *Humphrey Gilbert* or *Adrian Gilbert*.** The last ferry and last train times in File 6 (22.45) are invented.
- **Unverified and marked so:** a boom across the harbour mouth in 1940; the College's role in June 1944; S-197 as an ex-German boat (the Soviet Navy did take Type VIIs as reparations; check designations before a number goes on her tower); every tide time (estimates from the moon); the mist on 13 June (the week was dry and settled; dawn mist is fiction).
- **Kept out on purpose:** the air crashes of 3 and 4 June and the war in the Middle East. "Silence Is Golden" (number one on 3 June) is on Borovsky's wireless.

## What still needs a system before players see it

1. **Radio priority.** Every story line carries `urgent`, `normal` or `flavour`; `Mission.say` has no priority argument, so the game still guesses. Add a fourth argument (the ux report's handoff 2) and pass `beat(id).lines[n].priority`.
2. **Speakers other than Mother.** The Wing's lines (`gristle`, `wimbush`, `nelson`, `padre`) are gull talk shown as radio subtitles; `say(CAST[x].tag, …)` would do it. Lines marked `aloud` are speech over a person (`npc.speech` or `guard.say`).
3. **The reactive hook.** `reactive.ts` names an `event` for each moment (idle, tumble, altitude, dive, afloat, area, outOfBounds, food, stash, eatPaper, setDown, perch, scout, company, conspicuous, guardState, hit, near, wing, signal, deliver, noise). It needs a small narrator: listen, check the condition, respect `repeat` (once a campaign needs progress storage), pick an unheard variant, send as flavour unless marked otherwise.
4. **The end of a file.** Intercept, then debrief, then review (design review F4.3), with `intercept.alt` by outcome, the Committee's remarks marked "Always", citations and reprimands from `personnel`, and **Form 7G** with `mothersNote`, `borovskyFile` and `garrisonNote` appended each file. None of these screens exists.
5. **Unwired beats in Files 1 and 2**, listed in `m1.md` and `m2.md` (the hand and the mackerel, the Wing on the roof, the whitewash, the Marshal's laugh, Borovsky's mop, the clerk in the crowd, the samovar and the banner).
6. **Files 3 to 6**: everything in each brief's "To build".
7. **Standing Orders** as loading tips: static text only (nothing may animate on the loading screen).

## Verified

- `npm run typecheck`, `npm run lint`: clean. `npm test`: 148 tests in 17 files pass (story.test.ts 14 of them), before every commit.
- `npm run build`, then screenshots at 1280×720 with `tools/shoot.cjs`: File 1's briefing card and its full dossier read correctly and fit; File 2's ready gate shows the new objective text. File 2's dateline was shortened after the look (it would have wrapped). Pictures are in my scratchpad, not the repo.
- CI on `agent/story-2`: see the end of this report. The first two pushes failed the key-name test: they still carried the previous writer's files, whose initials ("T.", "N. F.") the detector reads as keys; replaced from `4cb80a5` on.
- Not run here: the browser suites. The text they read ("Afternoon, Scrumpy", "Take off when ready", "Good landing") is unchanged.

## For the owner to decide

1. **File 2 at 18.30** (backlog D1): change `M2_CONDITIONS.startTime` to `1967-06-07T17:30:00Z` and `hwTime` to about `18:20Z`, then re-run the Mission 2 pilot tests. The text already assumes it; until then the scene is lit for the morning.
2. **OTLIV** for PRIBOI.
3. **Mother and the skipper.** One unspoken thread, resolved by "Good evening, Dorothy". It is the emotional spine of the campaign; it could be cut without breaking the plot.
4. **The Committee as the leak.** It satirises the Resistance's own bureaucracy as hard as the Kommandatura's. I think that is the brief; it does make Section G's own side the problem in File 5.
5. **Voronova lets Mother go** in File 6.
6. **File 6 cannot really be lost.** A finale that ends well for the story whatever the review says.

CI on `602d970`: green. Type check, lint, tests, build, and all five browser suites (a11y, onboarding, missions, layout, gate) pass: https://github.com/DrDK3/gull-britannia/actions/runs/46659369452
