# The owner's message of 29 December 2026, about 16.05 UTC (O-128 to O-131), verbatim

Kept word for word, as it arrived. The lead's reading of it is in `reports/backlog.md` (rows O-128 to O-131) and in the briefs beside this file. The owner's own numbering is kept (Phase 4's parts are 5a to 5c).

---

After user testing, the following needs to be addressed

Phase 1. The first minutes
1a. The landing lesson can lock up. Confirmed by simulation.

* Holding flap for 2 to 2.75 s works very well: the gull is on the roof in about 10 s.
* Holding it for 3.5 s carries the gull over the roof. The "steer" lesson then stays up and no landing instruction appears for the rest of a 45 s run, even while the gull circles within reach.
* Likely cause: in src/gull/game/coach.ts, "steer" is learnt only by turning the view and bringing it back. A player who flies straight over never completes it, and "land" waits behind it.
* Let being near the roof bring up the landing instruction whatever came before. If the player overshoots, say to come round.
* Done when: flap holds from 0.5 to 6 s, with and without looking around, all show the landing instruction within 3 s of coming within reach.

1b. Snatching. Confirmed in play and in source.

* An interact press with nothing in reach does nothing and says nothing. Keep the short input buffer, but answer a miss.
* The objective marker hides within 6 m, and reach on foot is 1.5 m. A text prompt covers part of the gap, but nothing shows where the item is when a bench hides it. Mark the item itself.
* A second quick press sets the item down. Prevent the accident without making a deliberate drop awkward.
* Cover keyboard, mouse, trackpad, controller and touch.

1c. A calmer screen under alert. Confirmed by screenshot. When the sentry in File 1 first grew suspicious, about ten elements were up. "ALERT: SUSPICIOUS" appeared twice, and a prompt still said to snatch lunch.

* Show each alert once. Retire a lesson that no longer fits. Quieten wind, place and height until the danger passes.

1d. Withdraw "Woofen SS" completely. It is the one joke that leans on an atrocity. Remove it from:

* src/gull/game/story/m5.ts (dossier, Mother's line, Krull's line)
* src/gull/game/story/cast.ts (sample, Coco's name, her role)
* src/gull/game/photographs.ts (caption and line)
* tests/gull/keptcolour.test.ts and docs/story/missions/m5.md

Leave historical reports alone. Make Coco funny through procedure: a rank, a pension, a travel permit. Offer three versions, use the best, and add a test that the phrase cannot return.
1e. Say who and since when. The title says the town is under occupation. It never says by whom or how it came about. Add one dry sentence to the title or File 1's briefing, true to the story bible.
Phase 2. Trouble on purpose
This is the game's greatest untapped potential and the most important design work here. Build small chains of cause and effect that the player starts, can predict, can exploit, and then reads about in the enemy's report.
Include five chains and at least two that feed into each other. Improve on these as ideas:

1. The pasty. Steal it. Mrs Pascoe gives chase, the corporal is dragged in, the sentry turns to look, and the table is unwatched.
2. The whitewash. Spoil a fresh kerb. The sergeant-major sees it, No. 4 Section must repaint, and somebody leaves his post.
3. The flock. Drop food and give the long call. Gulls mob the field kitchen, and the courier's lunch runs late.

Requirements:

* Reuse guards, noise, company, shooing, the call, droppings and items before inventing a system.
* At least three visible reactions by at least two people, understood with the sound off.
* A real advantage, a real risk, and a way to go wrong. Not a cutscene, not a guaranteed win.
* People stay in character and nobody is hurt. A repeated trick weakens, or somebody adapts.
* The incident report tells what the player did, in order, in the voice of the man who suffered it. Three different runs give three clearly different reports.
* The quiet and tea routes still work.

Give boldness a price. Confirmed on five starts: a pilot that dived at the sentry's table eight times in about seven minutes, with breaks between, was spotted one to three times and never passed the first alert level. Repeated bold visits should be noticed sooner, with a visible comic response. Keep the first mistake forgiving, and keep the "one incident, one rung" rule in src/gull/game/alert.ts.
Done when: each chain is completed by a test using player inputs only, the same seed gives the same result, and I have read the three reports.
Phase 3. A town worth exploring
The town is beautiful and rewards looking more than doing. Free flight already has a survey, a field book, daily orders and weather. Do not add another collection. Make places rewarding.
build one pilot district: Bayard's Cove and the lower town.

* Three discoveries found by curiosity and not by a marker. Each has something to notice, something only a gull can do, and a small change in the world as the reward.
* One local story told through what people do and what is left lying about. Keep fact and invention apart in SOURCES.md, and list anything I should check locally.
* Guidance through design: use light, colour, movement and sound so that a player is drawn from one place to the next. From above the town can read as an even grey mass, and the white gull can be lost against pale things. Fix both without losing truth.
* Sound as geography: give the O-127 agents a list of what each place should sound like, which sounds should draw the player on, and which cues matter to play.
* Fewer papers: hold the survey, field book and medals back from the title screen until File 1 is done. After a file, show the intercepted report and then one results page. Lose no saved progress.

A taste of the spectacle. File 7's run under the cruiser is locked behind six files, and its story gives away the ending. Do not unlock it. Propose a short, spoiler-free exercise built from the same run, for after File 2.

Phase 4. Interiors and the close camera
5a. Camera. Confirmed by picture: in File 5's chalk circle the camera stands inside the skipper, with his arm and legs filling the frame. A curtain did the same in the Colonel's office in File 6. src/gull/view/chaseCam.ts avoids scenery and mission solids, but I found no fading for people close to the lens.

* Avoid people where there is room, and fade them where there is not. No snapping or jitter. Honour reduced motion.
* Done when: a scripted walk through the ferry, submarine, office, battery, railway carriage and awnings finds no frame inside a body or solid, and the gull is never fully hidden for more than half a second.

5b. Interiors. Bring them to the standard of the town outside, in this order: submarine (m4props.ts), Colonel's office (m6props.ts), Old Battery, ferry deck.

* Replace flat, even colour with real materials, wear, contact shadow and motivated light from lamps, hatches and windows.
* Let light lead to the route, the danger and the object that matters.
* Tell the room's story with about a dozen well-chosen things at gull height.
* Improve the stiffest people seen close to: weight shifts, glances, and hands that hold.
* Leave File 4's sound rules, routes and sight lines unchanged.
* Show me before and after from the player's camera, on Smooth and Balanced.

5c. File 6's night. The story hides the gull from a searchlight under a sky that still looks like evening at the start. The sun's pace was changed on purpose, so study that decision first. Then show me two or three darker versions that keep the gull and the route readable, and let me choose.
