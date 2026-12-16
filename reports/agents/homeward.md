# homeward: File 7's way home (D94)

Branch `agent/homeward`, from `lead/ground7` d40efbc, with `origin/main` 3413874 merged in (a merge). Brief:
`reports/agents/briefs/homeward.md`. **Item 1 is built, verified and pushed. Items 2 (File 3's way home), 3 (File 4's
walk out) and 4 (X-4 hazards, X-16 figures) are not built**: I stopped after a whole item, as the brief allows.

## What changed

**The beat.** After the samovar, Kasha and Pelmen, the Protokol's galley gulls (fat on scraps, drawn a fifth larger
than the Wing), come off her mainmast platform 2.5 s after the hit (`CHASE.delay`) and go after the lead. They never
come under 7 m over the water off her (`CHASE.floor`, the file's own "under her guns" height), nor under her deck +
1.5 m over her or over the lane: so the way out is the flying the file taught (low, under her side, dead ahead). In
reach above that floor they cuff: a shove; a second cuff within 5 s is a tumble (`g.knock`). At most one cuff per
2.5 s from either of them. A cuff is never an incident (no rung, heat unchanged), never ends the file, and empties no
beak (nothing in it is wanted after the hit). Fed (the walk-in done), Baklanov comes up off the punt, along her port
side outside the lighters to the ladder, and sees them off. Never fed (a lead who left him tapping), he stays put. The
lead outflies them alone: they turn back at her range (`GUNS.range`, 280 m) or go to lunch after 45 s (`CHASE.max`),
and he comes over to the Dorothy May afterwards, as the sheet has always said. The lead then flies home to the Dorothy
May (`M7.dorothy`). A new order, **home**, is marked first at a point 12 m off her side and then at the wheelhouse.
Home is on its feet within 4.5 m of her (`HOME.reach`). The file ends when the lead is home and the last words are
read, or 120 s after the hit (`ENDING.cap`), and it ends well either way. No random draw: the cooks have their own
`Rng(7101+k)` for their idle phase, and the mission's stream is untouched.

**The last words are said over the flight home.** `ENDING` lines now have gates (`EndGate`: `hit`, `chaseOn`, `seen`,
`gaveUp`, `chase`, `home`, `baklanov`). A gate that can no longer open is passed over. "Come back to the boat" is
passed over once the lead is home. Baklanov's line is passed over if he is not aboard 20 s after the lead. The
chase's own lines are said in the same queue (said beside it, a cook's remark aired before the hit's line). Mother's
warning is urgent and said at once.

Files: `src/gull/game/m7home.ts` (new: `CHASE`, `HOME`, `Wingman` moved here to avoid an import loop, `ShipGull`),
`src/gull/game/m7.ts`, `src/gull/game/story/m7.ts`, `story/cast.ts`, `story/types.ts` (cast `baklanov`, `kasha`,
`pelmen`), `src/gull/view/missionView.ts` (the cooks drawn at 1.26), tests below. Par 150 → 190 s. A result line
"Home to the Dorothy May" (100). A Committee remark when Baklanov saw them off.

## Every new player-facing line

Radio (`story/m7.ts`):
- m7.cooks: KASHA "Galley! Who has been at the galley?" / MOTHER (urgent) "Her own gulls, off the mainmast. Get low, out over the lighters. They will not come under seven metres."
- m7.cuffed: MOTHER "Cuffed. They are cooks, not gunners. Get under seven metres and they will not follow." (once; moot if the lead is under their floor by then)
- m7.cuff (colour, a cuff after the first): PELMEN "That is for the tea!" / KASHA "Forty litres! Two hours to boil!"
- m7.seenOff: BAKLANOV "OFF. THEY ARE COOKS. I AM SIGNALS." / KASHA (colour) "Signals. Very well. We are going to lunch."
- m7.giveUp: PELMEN "Not past the range! Back! Lunch is at twelve!"
- m7.home: MOTHER "Home. Mr Tozer has the kettle on, and he has done more chips." / BAKLANOV "PERMISSION TO COME ABOARD. HAVE BROUGHT NOTHING. AM HUNGRY."

Ten lines in all, Baklanov two. The galley's gulls shout; Section G does not.

Prompts (`HOME_PROMPT`): "Take off: {flap}. Then home to the Dorothy May, low." · "Fly low, off her side and out over
the lighters. Her gulls will not come under seven metres." · "Fly off her side, out over the lighters. Then home to the
Dorothy May." · "Fly low, under seven metres. Her gulls will not come down to the water." · "Fly low, for the Dorothy
May. Baklanov has her gulls." · "Fly home to the Dorothy May, dead ahead of her. Mr Tozer has the kettle on." · "Land
on the Dorothy May’s wheelhouse: hold {land} at the marker."

Plate (`cue`, no flashing: `live` is bold only): "CHASED: her gulls. Get under seven metres" / "Her gulls, overhead:
they will not come lower". Toast: "Cuffed by a gull of the galley. Get low". Order: "Home to the Dorothy May, low: her
gulls will not come under seven metres". Committee: "A seaman of a foreign navy saw off two of his own ship’s company in
the Section’s interest. The Committee has not asked which interest he thought it was." Cast samples (story.test):
Baklanov "VENTILATOR. OVER LADDER. BY GUN TUB. ONE."; Pelmen "The samovar was older than the Revolution."

## Verification

Before (old code, `REVIEW_SEEDS`, twenty each): pilot hit 35.0–35.2 s, sheet 85.1–85.2 s, all A. Stranger 20/20
complete, hit 56.5–97.6 s, sheet 100.9–135.2 s, reading waiting at worst 11.7–11.8 s, longest stretch with no prompt
18.6–47.1 s (the old ending: a stopped gull with nothing to do).

After:
- **Pilot** (`m7pilot.ts` `flyHome`, twenty seeds): 20/20 home at 72.0–80.4 s, sheet 103.1–109.2 s, A or A+, cuffs
  0–2, seen off on all 20. Seed 127704 first stuck 20 s against her fore funnel on its way to port. Fixed in the
  game: the marker goes to starboard when the lead is over her starboard half. Fixed in the pilot too: it re-reads
  the marker.
- **Stranger** (twenty seeds): 20/20 complete and home, hit 56.5–97.6 s, home 96.6–138.8 s (38–45 s after the hit),
  sheet 120.2–161.0 s, cuffs 0 on 19 and 2 on one, worst reading waiting 11.7–11.8 s (≤ 12), most lines in 10 s: 6,
  longest no-prompt stretch over the whole run 7.3–24.5 s. `stranger7.ts` now also asserts home, the order done and
  under 30 s with no prompt between the hit and home.
- `npx vitest run tests/gull/strangerFinishes7a.test.ts tests/gull/strangerFinishes7b.test.ts tests/gull/openings.test.ts`: 29/29 passed (exit 0).
- `m7.test.ts`, `m7walkin.test.ts`, `m7pilot.test.ts`, `story.test.ts`: pass. New tests in `m7.test.ts`, "File 7: the
  way home (D94)": off the mast with the plate; low over the lighters never touched and seen off; high over her cuffed,
  no heat, no incident, not finished; home completes and ends. "How it ends" now holds a lead left where it fell: the
  file ends at the cap, complete, home failed. `m7walkin`'s "leaves him tapping" holds the unfed case: not seen off,
  given up, Pelmen's line said, complete.
- `lastwords`, `keptcolour`, `turns`, `medals`, `figuresView`, `photographs`, `awards`: 79/79 passed.
- After merging main: `story.test.ts` and `text.test.ts`: 21/21 passed. `npm run typecheck` exit 0. `npx eslint` on
  every changed file: clean.
- Not run: the full `npm test`, `campaign`, `camera`, `landhold`, `filesFeet`, `solids`, `stealth`. None reads the
  part after the hit, but CI will run them.

Pictures (built, `vite preview` on 4276, 960×540, performance and balanced presets, the gull posed and the hit forced by script, scratch only): the chase
high over her deck (plate "CHASED…", Mother's warning, the prompt), low over the lighters ("Her gulls, overhead"),
the approach to the Dorothy May with the marker on her, and Scrumpy on her wheelhouse with Mr Tozer. Text sits on
its plates and reads well. The two galley gulls are not in frame in either chase picture: the chase camera looks
ahead, and they are behind and above.

## Not built, and found

- Items 2, 3 and 4 of the brief (File 3's way home, File 4's walk out, X-4's hazards and X-16's medal figures).
- Found, not changed: after the hit the orders still list "Optional: ask the Wing" and the tea clock still runs. Both
  were so before.
- No `// handoff:` anywhere. No bake, no scenery.
- Commits carry the session's attribution trailer (Opus 5.5) from the system's reminder, not the launch file's.

## For the owner (from D105)

- **D105.** The galley's gulls never come under 7 m and never under her side. A cuff is a shove, then at most a tumble,
  and never a rung. Is that soft enough? The stranger was cuffed on one start in twenty.
- **D106.** If the lead never fed Baklanov, he does not come: the lead outflies the gulls alone. The alternative was
  "he comes anyway", which makes the walk-in matter less.
- **D107.** File 7 now runs about 40 s longer for the stranger (sheet at 120–161 s), and the par is 190 s.

## The lead's note at the merge (16 December)

- Merged on `lead/homeward`. One change of the lead's: the tea's clock is cleared at the hit (`Mission7.onTargetHit`), so it is off the
  plate on the way home and the ending's lines are not made urgent by it (`Mission.urgentMoment` under 125 s).
- Items 2 to 4 of the brief (File 3's way home, File 4's walk out, hazards met) were not built here; they are agent `walkout`'s
  (`reports/agents/briefs/walkout.md`).
- D105 to D107 are in `reports/backlog.md`.
