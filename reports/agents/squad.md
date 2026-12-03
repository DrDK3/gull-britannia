# Squad: No. 4 Section, the awkward squad

Branch `agent/squad`, from `4872589`. The brief: weave the awkward-squad comedy (a squad that comes good by the wrong road; a competent NCO, a vain officer, loyal misfits; period, of the drill square and Part II Orders) into the story, without touching the spine, the twist, the calendar, objectives, scoring or difficulty. Nothing is taken from any film or programme: every name, line and scene is invented here.

## What a player now meets

The garrison's soldiers are now one unit, **No. 4 Section, the worst in the South-Western District** (thirty-first of thirty-one on the District Return). Two people are new:

- **Starshina Mikhail Andreyevich Filin**, the sergeant-major: quiet, and the only competent soldier in Dartmouth.
- **Pte Aleksandr (Sasha) Lapin** of Kaluga, who went in to ask about a holiday camp ("the forms were very similar") and leads by accident.

Dunayev, Borovsky, Kulik and Osipov now belong to the section. On Section G's side, **Gristle was Scrumpy's drill instructor**.

- **File 1.**
  - In the lane by the field kitchen, Lapin whitewashes the stones on a charge, and the Starshina, off duty with a mug, watches him. Both talk in bubbles when the gull is near.
  - Mother names the section once ("He is the one to watch.").
  - Gristle grades the first flight from a chimney: after take-off, the first perch, the first food and the first hit. After the file: "Passed out. Just."
  - The intercept has Borovsky reporting to the Starshina, who says "Write it down, then." In the unseen version he watches the pursuit and declines to join it.
  - Citation *Passed Out*.
- **File 2.**
  - The column's named men (Dunayev, the Starshina and Lapin) are drawn apart and speak.
  - Near a marching column, **the marching song**: a verse every twenty seconds, call and answer, until "Lapin. That is not the song." / "It is now, Comrade Starshina. It has evolved."
  - After any break, **the re-form**: "Section. Re-form. In your own time." One. Two, correct. Two and a half. THREE. "Smartly." The Marshal says "Ha."; the Colonel claims the design. The re-formed ranks salute in a wave down the column.
  - The Marshal asks the ranks for one true thing; Kulik and Osipov each have an answer.
  - Intercept item 5, a Committee remark, and citation *In Their Own Style*.
- **File 3.**
  - On the pontoon, the Starshina at the Colonel's elbow advises waders, in pairs, in front of the camera. The Colonel orders ankle boots and a smile.
  - Lapin's speech to the search party ("Nobody expects anything of us. That is our great advantage."); Kulik sinks during it, and Gristle reviews it on the radio.
  - The intercept has the Starshina "charged with anticipating the Colonel".
  - Citation *Morale (Theirs)*.
- **File 4.**
  - The Starshina is at Exeter on a course in Initiative. Lapin has the clipboard ("The clipboard and I found each other."), and the chain runs itself, singing verse forty-one.
  - The deck log: "No sergeant visible. Singing."
  - Lapin, Kulik and Osipov have faces of their own on the chain.
  - Citation *Through the Chain*.
- **File 5.**
  - Mother: No. 4 Section pushed the staff car aboard with the Marshal in it, and he has asked to be pushed again. The Starshina passed his course on the first morning, so it has been extended.
  - Citation *Not My Side* (never seen by Osipov).
- **File 6.**
  - The Starshina is back, at attention on the pontoon by the gate. When the warrant is given he salutes ("Section. …As you were."), and Mother shan't ask which gull.
  - The gate sings verse forty-one, and he lets it go.
  - After the chain, Gristle: "Passed, that. Not 'just'."
  - The orderly is now Pte Lapin, posted inland with the Colonel, to an opera.
  - Citation *Saluted*.
- **Form 7G**, every file: a new line, **No. 4 Section, Part II Orders, extract**, for the day after. In File 6 the section climbs to thirtieth of thirty-one, with the Kommandatura staff thirty-first ("one submarine, stopped").

## Files

| File | What changed |
| --- | --- |
| `src/gull/game/story/types.ts` | `CastId` gains `filin`, `lapin`. New field `FileStory.sectionOrders: string`. It is required: **any new file must supply one**. |
| `src/gull/game/story/cast.ts` | CAST entries `filin` and `lapin`. Dunayev, Kulik and Osipov get `gameIds` (`corporal`/`marcher-1-0`, `chain2`, `chain6`) and arcs. Gristle becomes the drill instructor. QUIET_VOICES adds `filin`. Two personnel-file lines. |
| `src/gull/game/story/m1.ts` … `m6.ts` | Dossier lines, beats, pools, intercept lines, one Committee remark (File 2), one citation each, and `sectionOrders`. Every line is listed below. |
| `src/gull/game/beats.ts` | Plays the new beats. File 1: the section and Gristle's verdicts. File 2: the song (a verse queue) and the re-form sequence. File 3: the boots, the pep talk, and the knee after boat seven. File 4: the section, the clipboard and the verse. File 5: the staff car. File 6: the Starshina, the salute (with a five-second `salute` pose), the verse and Gristle's pass. `aloud('garrison', …)` is said by every nameless marcher and chain man. It is still an observer: it sets speech and one npc's pose, and nothing played. The beat is `m2.re_formed`, not `m2.reform`, which is the RE-FORM citation's id. |
| `src/gull/game/voices.ts` | Marchers with a pool speak. When anyone else is in earshot, the Starshina is in the running for a remark one time in four (on the voices' own generator). |
| `src/gull/game/awards.ts` | New rules: `m1.passed_out` (no tumble); `m2.own_style` (one break); `m3.morale` (Gristle's review said); `m4.chain` (aboard, and every chain man's `spottedEvents` is 0); `m5.not_my_side` (Osipov's `spottedEvents` is 0); `m6.saluted` (objective `given` done). The File 2 remark "The parade re-formed after a break." is given on a complete run with a break. |
| `src/gull/game/parade.ts` *(handoff)* | `Marcher.reformT`. Once a marcher is at its slot in the re-form, a salute wave by rank (a pose only, no generator). |
| `src/gull/view/figures.ts` *(handoff)* | Looks `filin` (mug, chevron, map case, grey moustache), `filin_parade`, `lapin`, `lapin_parade` and `kulik_chain` (no net). `SQUAD` maps `marcher-1-0`, `marcher-1-2`, `marcher-2-1`, `chain1`, `chain2` and `chain6`. |
| `src/gull/game/m1.ts` *(handoff)* | npcs `lapin` (`scrub`) at (−325.0, 73.6) and `filin` (`idle`, facing him) at (−326.6, 72.4), and their phase. |
| `src/gull/game/m3.ts` *(handoff)* | npc `filin` at the Colonel's elbow (1.2 m east), at `attention`. |
| `src/gull/game/m6.ts` *(handoff)* | npc `filin` at (−252.6, 352.4) at jetty height, at `attention`. The orderly is renamed from `Pte. Lagutin` to `Pte. Lapin`, and so is the Colonel's shout for him. |
| `src/studio/castSheet.ts` *(handoff)* | The orderly's label. |
| `src/gull/ui/EndOfFile.tsx` *(handoff)* | Form 7G: the Part II Orders line. |
| `tests/gull/m3.test.ts` … `m6.test.ts` *(handoff)* | Each test that the mission asks the story for every one of its beats now also reads `beats.ts`, which plays No. 4 Section's beats. |
| `tests/gull/voices.test.ts` | File 1's lane. File 2's song, and the re-form with its salute wave. A new coverage test: **every beat of every file is played somewhere in `src/gull/game` or listed in BEATS_NOT_YET**, so it fails on an unwired id. |
| `tests/gull/awards.test.ts` | The six new rules and the File 2 remark. |
| `tests/gull/story.test.ts` | `sectionOrders` is checked like the other Form 7G lines (no key letters, valid tokens, a minimum length). |
| `docs/story/bible.md` | Cast entries for Filin and Lapin (and a joint one for Kulik and Osipov) in the house format. A new section, **The awkward squad**, with a file-by-file table. Seven running-gag rows. Two new Never lines: nothing from a film or programme, and no joke that leaves a soldier smaller. |
| `docs/story/missions/m1.md` … `m6.md` | A "No. 4 Section" section in each. |
| `docs/screenshots/squad/` | Five pictures at 640×360 (listed below). |

Nothing in play changed: no guard's line kinds, routine or perception, and no objective, score or timer. The narrator determinism test (runs with and without the narrator) and every scripted pilot pass unchanged.

## How it was verified

- `npm run typecheck`: clean. `npm run lint`: clean.
- `npm test`: **623 passed in 65 files** (the baseline was 616; 7 tests are new), in about 48 s.
- CI on GitHub: see the end of this file.
- Pictures (`node tools/shoot.cjs` at W=640 H=360, preview on port 4191, one browser at a time):
  - `01_m1_lane_lapin_filin.png`: Lapin and the Starshina in the lane, with Lapin's bubble ("I went in to ask about a holiday camp…").
  - `02_m2_reform_one.png`: the re-form after a break, with the Starshina's "Section. Re-form. In your own time." and Lapin's "One!".
  - `04_m6_starshina_pontoon.png`: the Starshina at attention on the pontoon by Borovsky's gate.
  - `05_m1_intercept.png`: the intercept with "13.36 Starshina Filin (off duty) observed the pursuit. Declined to join it."
  - `06_form7g_part2_orders.png`: Form 7G with the Part II Orders line (Files 1 and 2 filed).
- One thing seen in the pictures. In File 1, with a script holding the game frozen, the HUD published the lane's bubble but the frame loop did not place it. For the picture I called `publishHud` and `placeAnchors` from the page. File 2's bubbles appeared without help. I did not chase it further: it looks like the screenshot harness, not play, but it is worth one look in a real browser.

## What is left

- The re-form's salute wave is tested but not in a picture: the ranks had not reached their slots when the shot was taken.
- The Starshina has a full File 1 pool. How often he speaks in the lane (one time in four when others are in earshot) is a matter of taste.
- File 5 has no Starshina and no Lapin on screen, only Mother's account. A pushed staff car would be a set piece of its own.
- Kulik keeps his `kulik` look (with the net) in Files 3, 5 and 6; on the File 4 chain he is `kulik_chain`.

## For the owner to decide

- **`sectionOrders` is a required field** on `FileStory`, so a seventh file has to write one.
- The orderly's rename (Lagutin to Lapin) touches File 6's mission file and the studio cast sheet.

## The five jokes I am least sure of

1. **"I went in to ask about a holiday camp. The forms were very similar."** This is Lapin's whole premise. It is aimed at forms, but conscription was real, and a reader could take it as a joke about the Soviet Union rather than about paper.
2. **"Two and a half!" / "THREE!"** in the re-form. It is the broadest moment in the file, and the closest to a drill-square sketch people have seen before. It is not a quote, but it is a type.
3. **"Painted the kerb, the step and some of the Corporal. A full day."** Mild slapstick at Dunayev's expense. It is the only squad line where the laugh is at someone rather than with him.
4. **"Hm. That is not a gull. That is a gull with ideas."** The Starshina is meant never to be the comic one, and this line leans that way.
5. **Mother: "I'm told a sergeant-major on the pontoon has saluted a gull. I shan't ask which."** The joke rests on "which" (which gull, or which sergeant-major), and it may read as a slip rather than dry.

## Every new or changed line, by file and speaker

This list is made from the story data itself: base `4872589` against HEAD, every text added or changed, with where it sits and who says it. "(moved)" marks a text that existed elsewhere before. Where one sentence was added to a dossier paragraph or an intercept body, the paragraph or body shows in full.

### m1

- beat m1.gristle_up · **gristle**: Airborne. Untidy. Airborne, though.
- beat m1.gristle_down · **gristle**: On the roof. Feet first. You’d be surprised how many don’t.
- beat m1.gristle_fed · **gristle**: Swallowed it whole. Nobody taught you that. Nobody had to.
- beat m1.section · **mother**: Borovsky belongs to No. 4 Section, the worst in the District. Their sergeant-major is up the lane. He is the one to watch.
- beat m1.section · **mother**: He is off duty. The private with the whitewash is on a charge. He appears to be enjoying it.
- beat m1.gristle_hit · **gristle**: On him from a height. Sloppy release. Hit him, mind.
- beat m1.gristle_passed · **gristle**: Passed out. Just. Hotel roof, Wednesday. Bring nothing. Say less.
- pool calm · **borovsky**: Lapin paints the kerb. I watch the table. The Starshina watches us. Order.
- pool calm · **dunayev**: Starshina. Off duty. Watching anyway. Correct.
- pool calm · **filin**: Saturday. I am off duty. I am watching you anyway.
- pool calm · **filin**: I am off duty. He is not. That is the arrangement.
- pool calm · **filin**: Lapin. The kerb. Not the motorcycle.
- pool calm · **filin**: Thirty-first of thirty-one in the District. We are consistent.
- pool calm · **filin**: Whitewash for a Marshal. In my day we whitewashed the coal.
- pool suspicious · **filin**: Hm. That is not a gull. That is a gull with ideas.
- pool suspicious · **filin**: That bird is counting the sentry. I know counting when I see it.
- pool suspicious · **filin**: Not my table. Corporal Dunayev’s table.
- pool alarmed · **filin**: Not my table. Not my gull. Not my Saturday.
- pool alarmed · **filin**: Do not run, Borovsky. You will only arrive tired.
- pool alarmed · **filin**: Off duty. I am still off duty.
- pool afterwards · **filin**: Write it down properly, Corporal. Spell “gull”.
- pool afterwards · **filin**: It knew his round. I have privates who do not know his round.
- pool afterwards · **filin**: I do not like ideas in a gull.
- pool calm · **lapin**: Whitewash the kerb. Then the step. Then, I expect, the sea.
- pool calm · **lapin**: Sea air, three meals and a uniform. Everything on the poster was true.
- pool calm · **lapin**: I went in to ask about a holiday camp. The forms were very similar.
- pool calm · **lapin**: Charged with whistling on parade. Sentenced to whitewash. Very restful.
- pool calm · **lapin**: Afternoon, our feathered friend. Mind the paint.
- pool suspicious · **lapin**: Interested in the kerb? Everybody is, this week.
- pool suspicious · **lapin**: You are looking at Borovsky’s tea. We all look at Borovsky’s tea.
- pool suspicious · **lapin**: Starshina, a gull is taking an interest.
- pool alarmed · **lapin**: Run, Borovsky! …Not that way. Any way.
- pool alarmed · **lapin**: Starshina! A gull is doing something! Shall I paint it?
- pool alarmed · **lapin**: Excitement! On a Saturday!
- pool afterwards · **lapin**: Best afternoon since I joined.
- pool afterwards · **lapin**: Postcard home: weather fine, gulls lively, Borovsky in trouble.
- pool afterwards · **lapin**: Painted the kerb, the step and some of the Corporal. A full day.
- intercept: 13.43 Reported to Starshina Filin (off duty). Starshina said: ‘Write it down, then.’
- intercept alt[1]: 13.36 Starshina Filin (off duty) observed the pursuit. Declined to join it.
- citation m1.passed_out "Passed Out": Completed basic training under Gristle without once landing on his face. Gristle’s report reads, in full: ‘Just.’
- sectionOrders: Pte Lapin: kerbs, Bayard’s Cove, whitewashed; also one step and one motorcycle (the courier’s; not ordered). Pte Borovsky: to latrines, pending enquiry. District Return: thirty-first of thirty-one.

### m2

- beat m2.section · **mother**: The column is No. 4 Section, and the band. Seven and a half hours on their feet. I’m told they have started singing.
- beat m2.song (bubble) · **lapin**: Oh, we marched up the Embankment, and we marched it down again…
- beat m2.song (bubble) · **garrison**: …and again, and again, and AGAIN.
- beat m2.song (bubble) · **lapin**: Oh, the Marshal took a launch, and the launch sat in the mud…
- beat m2.song (bubble) · **garrison**: …and the tide table’s in the office!
- beat m2.song (bubble) · **lapin**: Oh, my feet are in a letter that I’m writing to Mama…
- beat m2.song (bubble) · **garrison**: …and she won’t believe the feet!
- beat m2.song (bubble) · **lapin**: Oh, there’s buns upon the platform, there are twelve and none for us…
- beat m2.song (bubble) · **garrison**: …and Kulik counted three times!
- beat m2.song (bubble) · **lapin**: Oh, the gulls are on the hotel, and the gulls are looking down…
- beat m2.song (bubble) · **garrison**: …and we are looking front!
- beat m2.song (bubble) · **lapin**: Verse forty-one!
- beat m2.song (bubble) · **garrison**: Not verse forty-one!
- beat m2.song (bubble) · **filin**: Lapin. That is not the song.
- beat m2.song (bubble) · **lapin**: It is now, Comrade Starshina. It has evolved.
- beat m2.re_formed (bubble) · **filin**: Section. Re-form. In your own time.
- beat m2.re_formed (bubble) · **lapin**: One!
- beat m2.re_formed (bubble) · **dunayev**: Two. Correct.
- beat m2.re_formed (bubble) · **lapin**: Two and a half!
- beat m2.re_formed (bubble) · **garrison**: THREE!
- beat m2.re_formed (bubble) · **filin**: Smartly.
- beat m2.re_formed (bubble) · **marshal** (moved): Ha.
- beat m2.re_formed (bubble) · **grushkov**: My design! I designed that! Write it DOWN!
- beat m2.re_formed · **mother**: The parade has re-formed in a style I don’t recognise. The Colonel is claiming it.
- pool calm · **kulik**: The Marshal asked me one true thing. I said I was asleep. He said: so was I.
- pool calm · **osipov**: One true thing, the Marshal said. I said: forty-one days. He said: forty, by tonight.
- pool calm · **filin**: Seven hours forty. Nobody has fainted. I am almost proud.
- pool calm · **filin**: Dress by the right. The right is me. Look at me.
- pool calm · **filin**: One true thing, the Marshal said. I said: tide tables, harbour office. He thanked me.
- pool calm · **filin**: Lapin. Not that verse.
- pool suspicious · **filin**: That bird again. Saturday’s bird.
- pool suspicious · **filin**: Eyes front. The gull is not on parade. Yet.
- pool suspicious · **filin**: Steady. Nobody look up. Looking up is how it starts.
- pool alarmed · **filin**: Section, stand fast. …Or do not. Use your judgement.
- pool alarmed · **filin**: Not the rifles, gentlemen. Hands. Hands are washable.
- pool alarmed · **filin**: It is weather. Stand in it.
- pool afterwards · **filin**: That is not in the drill book. It should be.
- pool afterwards · **filin**: The Colonel designed it, apparently. I shall let him.
- pool afterwards · **filin**: Seven hours of drill, and the best of it was the last minute.
- pool calm · **lapin**: Seven hours on the Embankment. Best seats in the house.
- pool calm · **lapin**: The Marshal asked me one true thing. I said I came for the holiday camp. He wrote it down.
- pool calm · **lapin**: Middle rank. Out of the wind, out of the management’s eye.
- pool calm · **lapin**: Verse forty-one, gentlemen, on the turn.
- pool suspicious · **lapin**: Our feathered friend from Saturday. Hello again.
- pool suspicious · **lapin**: Four more on the hotel roof. Looking.
- pool suspicious · **lapin**: Starshina, the sky is taking an interest.
- pool alarmed · **lapin**: Hats on! Hats ON!
- pool alarmed · **lapin**: Seven hours for THIS! …Worth it!
- pool alarmed · **lapin**: Every man for himself! Politely!
- pool afterwards · **lapin**: Best parade I have ever been on.
- pool afterwards · **lapin**: Postcard home: inspected by a Marshal, then by gulls. Gulls more thorough.
- pool afterwards · **lapin**: We re-formed in our own style. The management says it is his style.
- pool calm · **dunayev**: Rank two. File one. Me. Correct.
- pool calm · **dunayev**: One true thing, the Marshal said. I said: third stripe. He said: not like this.
- pool calm · **dunayev**: Seven hours. Feet, two. Complaints, none. Written.
- pool suspicious · **dunayev**: Gull. Over the stand. One.
- pool suspicious · **dunayev**: Gulls. Hotel roof. Four. Five.
- pool suspicious · **dunayev**: The Saturday gull. Here. Noted.
- pool alarmed · **dunayev**: Rank two! Hold! …Rank two has gone!
- pool alarmed · **dunayev**: Gulls! Many! Noted!
- pool alarmed · **dunayev**: Formation! Where is formation!
- pool afterwards · **dunayev**: Re-formed. Unusual. Correct, though.
- pool afterwards · **dunayev**: Third stripe by August. If nothing else happens.
- pool afterwards · **dunayev**: Write: formation, broken. Formation, better.
- pool calm · **marshal**: Tell me one true thing, soldier. Any one.
- intercept: 5. No. 4 Section then re-formed in a manner not laid down in the drill book. The Colonel states that he designed it. He did not.
- committee (The parade re-formed after a break.) · **committee**: The Committee notes that the garrison re-formed in a style of its own, and that its Colonel has claimed the design. The Committee recognises the procedure.
- citation m2.own_style "In Their Own Style": Broke a formation, which re-formed in a style not laid down. Colonel Grushkov has claimed the design.
- sectionOrders: No. 4 Section: re-formed before the Marshal (‘Ha.’), in a style since claimed by the Commandant. Pte Lapin: verse forty-one, prohibited. District Return: thirty-first of thirty-one.

### m3

- beat m3.boots (bubble) · **filin**: Comrade Colonel. Waders, and in pairs. The mud at boat seven takes a man to the knee.
- beat m3.boots (bubble) · **grushkov**: Ankle boots! It is MY operation! And smile, Starshina. The photograph!
- beat m3.boots · **mother**: Their sergeant-major has told the Colonel about the mud, in front of a camera. I don’t think that will be forgiven.
- beat m3.pep_talk (bubble) · **lapin**: Gentlemen. No. 4 Section. Thirty-first of thirty-one.
- beat m3.pep_talk (bubble) · **lapin**: Nobody expects anything of us. That is our great advantage.
- beat m3.pep_talk (bubble) · **lapin**: Somewhere out there is a boat with nothing in it. We shall find it.
- beat m3.pep_talk (bubble) · **osipov**: All thirty-one have nothing in them.
- beat m3.pep_talk (bubble) · **lapin**: Then we cannot fail!
- beat m3.pep_talk (bubble) · **kulik**: I’m sinking. Is that part of it?
- beat m3.pep_talk (bubble) · **dunayev**: Boat four. Next.
- beat m3.pep_talk · **gristle**: Lovely speech. I’d follow him into the mud. He’s in it.
- beat m3.knee (bubble) · **lapin**: He did say. The Starshina did say.
- beat m3.knee (bubble) · **dunayev**: Knee. Noted.
- pool calm · **dunayev**: Starshina says waders. Colonel says boots. Boots. Correct.
- pool calm · **filin**: Waders, and in pairs. I said so in writing. Nobody reads writing.
- pool calm · **filin**: Spring low. The mud at boat seven is a metre deep. I have measured it with a corporal.
- pool calm · **filin**: Smile for the photograph, Starshina, he says. I am smiling.
- pool suspicious · **filin**: That bird. Saturday’s bird. Wednesday’s bird.
- pool suspicious · **filin**: It is following the list. It can read. I have privates who cannot.
- pool suspicious · **filin**: The ringed one. Sorokin is right, for once.
- pool alarmed · **filin**: Do not run on the mud, Kulik. Walk. Then sink slowly.
- pool alarmed · **filin**: Pairs. I said pairs.
- pool alarmed · **filin**: Stand still, Corporal. The mud will do the rest.
- pool afterwards · **filin**: Charged with anticipating the Colonel. Twenty-two years, and a new one.
- pool afterwards · **filin**: One fisherman. He came quietly, with a flask. He was the best of us.
- pool afterwards · **filin**: That bird knew where it was going. That makes two of us. One is on a charge.
- pool calm · **lapin**: Boat four, gentlemen. Treasure, possibly.
- pool calm · **lapin**: A search of the boats! At the seaside! I could weep.
- pool calm · **lapin**: Mud to the knee. Like the brochure said: bracing.
- pool calm · **lapin**: Kulik, you are not sinking. You are settling.
- pool suspicious · **lapin**: Our feathered friend is supervising.
- pool suspicious · **lapin**: There is a gull on boat nine. It got there first.
- pool suspicious · **lapin**: Corporal, a gull is reading the list. Shall I stop it? I will not stop it.
- pool alarmed · **lapin**: After it! Up to the knees, gentlemen!
- pool alarmed · **lapin**: The tin! It has a tin! I want a tin!
- pool alarmed · **lapin**: Excitement! On a Saturday! Again!
- pool afterwards · **lapin**: Thirty-one boats searched, nothing found. A perfect day.
- pool afterwards · **lapin**: Postcard home: searched the harbour. Harbour innocent.
- pool afterwards · **lapin**: The Starshina said waders. Nobody listens to the Starshina. Except us.
- pool calm · **osipov**: Thirty-eight days. Then it is somebody else’s mud.
- pool calm · **osipov**: I have searched worse. A cheese depot. In the dark.
- pool calm · **osipov**: Stand still on mud and nothing is your fault. Also, you sink.
- pool suspicious · **osipov**: Gull on the wall. Not my boat.
- pool suspicious · **osipov**: I see it. I have decided it is a crab.
- pool suspicious · **osipov**: It has a plan. The Colonel has a photographer.
- pool alarmed · **osipov**: Now it is my boat! Halt!
- pool alarmed · **osipov**: Kulik! Give me your hand! Not that one!
- pool alarmed · **osipov**: After it! At a regulation depth!
- pool afterwards · **osipov** (moved): Nothing happened. Agreed? Agreed.
- pool afterwards · **osipov**: Write: mud. Always write mud.
- pool afterwards · **osipov**: I pulled Kulik out. That is my war.
- pool calm · **kulik**: Lapin gave a speech. I sank during it. It was still good.
- intercept: Morale: high (Pte Lapin addressed the men). Pte Kulik recovered from the mud by Pte Osipov.
- intercept: Disciplinary: 1 (Starshina Filin, for anticipating the Colonel).
- intercept alt[0]: Disciplinary: 1 (Starshina Filin, for anticipating the Colonel).
- citation m3.morale "Morale (Theirs)": Was present at a speech to a search party. The speech was well received. The search was not.
- sectionOrders: Starshina Filin: charged with anticipating the Colonel; to a course in Initiative, Exeter, three days, by bus. Pte Kulik: recovered from the mud by Pte Osipov. District Return: thirty-first of thirty-one.

### m4

- beat m4.section · **mother**: Their sergeant-major is in Exeter, on a course in Initiative, for telling the Colonel about the mud. The chain is running itself.
- beat m4.clipboard (bubble) · **lapin**: Section! In the absence of the Starshina, I have the clipboard.
- beat m4.clipboard (bubble) · **kulik**: Who gave you the clipboard?
- beat m4.clipboard (bubble) · **lapin**: The clipboard and I found each other.
- beat m4.clipboard (bubble) · **osipov**: He has the clipboard. Pass the crate.
- beat m4.verse (bubble) · **lapin**: Four to go, gentlemen. Verse forty-one!
- beat m4.verse (bubble) · **garrison**: Not verse forty-one!
- pool calm · **borovsky**: The Starshina is in Exeter. Lapin has a clipboard. God help the Navy.
- pool calm · **lapin**: Crate. Pass. Crate. Pass. I am a natural leader.
- pool calm · **lapin**: Loading a submarine by lamplight. They will never believe this in Kaluga.
- pool calm · **lapin**: The Starshina is on a course in Initiative. I am practising it for him.
- pool calm · **lapin**: Gentlemen, a crate a minute and we are in bed by midnight.
- pool suspicious · **lapin**: A gull on the Navy. The Navy’s problem, gentlemen.
- pool suspicious · **lapin**: Our feathered friend. Good evening.
- pool suspicious · **lapin**: Kulik, if you see a gull, you did not.
- pool alarmed · **lapin**: Man the crates!
- pool alarmed · **lapin**: Gull below decks! Not our deck!
- pool alarmed · **lapin**: Keep passing! Panic in an orderly chain!
- pool afterwards · **lapin**: Twenty-four crates. None dropped. Nobody in charge. A triumph.
- pool afterwards · **lapin**: Postcard home: in charge today. Nobody noticed, including me.
- pool afterwards · **lapin**: When the Starshina asks, it was teamwork.
- pool calm · **kulik**: Who made Lapin in charge? …The clipboard did.
- pool calm · **kulik**: If I drop one, is it a court martial or just a form?
- pool calm · **kulik**: Crate. Crate. Is this the last crate? It is never the last crate.
- pool suspicious · **kulik**: Lapin? A gull. On the boat. Is that allowed?
- pool suspicious · **kulik**: It looked at me. I passed it a crate. I did not pass it a crate.
- pool suspicious · **kulik**: Are gulls on the list? There is no list. There is a clipboard.
- pool alarmed · **kulik**: It went in! Into the Navy!
- pool alarmed · **kulik**: Lapin! What do we do? You have the clipboard!
- pool alarmed · **kulik**: Shoo! Gently! It is a submarine!
- pool afterwards · **kulik**: Was that my fault? It was the Navy’s fault.
- pool afterwards · **kulik**: I shall not mention the submarine in my letter.
- pool afterwards · **kulik**: Nobody was in charge, and it went quite well. Is that allowed?
- pool calm · **osipov**: Thirty-seven days. Sunday does not count.
- pool calm · **osipov**: Pass the crate. Ask nothing. Second rule.
- pool calm · **osipov**: No Starshina, and Lapin in charge. I have guarded worse. Once.
- pool suspicious · **osipov**: Gull on the casing. The Navy’s arc.
- pool suspicious · **osipov**: I see it. I am choosing to have seen a crate.
- pool suspicious · **osipov**: Hm. It has a plan. Lapin has a clipboard. An even match.
- pool alarmed · **osipov**: Now it is our arc! Keep passing!
- pool alarmed · **osipov**: Not on the crates! Those are potatoes!
- pool alarmed · **osipov**: After it! No. Stay in the chain. Chain first.
- pool afterwards · **osipov** (moved): Nothing happened. Agreed? Agreed.
- pool afterwards · **osipov**: Write: Navy. Always write Navy.
- pool afterwards · **osipov**: A good chain. Nobody shouted. You notice it, without a Starshina.
- intercept: 21.12 Shore party (army) passing crates. No sergeant visible. Singing.
- intercept alt[0]: 21.12 Shore party (army) passing crates. No sergeant visible. Singing.
- citation m4.chain "Through the Chain": Went aboard past a stores chain that was supervising itself. Nobody was in charge. Several were.
- sectionOrders: Starshina Filin: on course (Initiative), Exeter. Pte Lapin: found in charge of the stores chain; no order traced, none required. Crates embarked: 24. Dropped: none. District Return: thirty-first of thirty-one.

### m5

- beat m5.staff_car · **mother**: The Colonel’s staff car is aboard. It was pushed there, by No. 4 Section, with the Marshal in it. He has asked to be pushed again.
- beat m5.staff_car · **mother**: Their sergeant-major passed his course on the first morning. It has been extended until Friday. Initiative was not expected.
- pool calm · **dunayev**: Starshina. Course. Passed. First morning. Extended. Correct.
- pool calm · **osipov**: The Starshina passed Initiative before lunch. They have extended it, for initiative.
- pool calm · **osipov**: We pushed the staff car aboard. The Marshal waved. Lapin bowed. Nobody started it.
- pool calm · **kulik**: We pushed the car aboard. Six of us. The Marshal waved.
- pool calm · **kulik**: Is pushing it off also us?
- pool calm · **kulik**: The net is for paragraph six. I have read paragraph six. Twice.
- pool calm · **kulik**: No Starshina, no Lapin. Just me and a net. And Osipov.
- pool suspicious · **kulik**: Is that the courier? It is a gull. Is the courier a gull?
- pool suspicious · **kulik**: Not yet. Paragraph six. Not yet.
- pool suspicious · **kulik**: It looked at the net. I looked at the net. We understand each other.
- pool alarmed · **kulik**: Paragraph six! Is it six yet?
- pool alarmed · **kulik**: Got it! …Not got it!
- pool alarmed · **kulik**: The dog! Somebody mind the dog!
- pool afterwards · **kulik**: I didn’t net it. On instruction. I was relieved.
- pool afterwards · **kulik**: Was that my fault? The Marshal says not.
- pool afterwards · **kulik**: I shall write to my mother about the ferry. Not the net.
- intercept: 06.31 Staff car embarked, by No. 4 Section, by hand, the Marshal in it. Engine not used.
- intercept alt[0]: 06.31 Staff car embarked, by hand. Engine not used.
- citation m5.not_my_side "Not My Side": Worked a ferry guarded by Private Osipov, who chose not to have seen it. Recorded here as a citation, and there as nothing.
- sectionOrders: Staff car embarked on the Higher Ferry by hand (Pte Lapin, Pte Kulik and others); engine not used. Starshina Filin: course passed on the first morning; extended to Friday. Pte Kulik: paragraph six not carried out, on instruction. District Return: thirty-first of thirty-one.

### m6

- beat m6.filin · **mother**: Their sergeant-major is back from Exeter, and on the pontoon. He will have been told about you. He doesn’t look it.
- beat m6.salute (bubble) · **filin**: Section. …As you were.
- beat m6.salute · **mother**: I’m told a sergeant-major on the pontoon has saluted a gull. I shan’t ask which gull.
- beat m6.verse (bubble) · **dunayev**: Kulik. Verse forty-one. …Permitted.
- beat m6.verse (bubble) · **kulik**: Oh, the ferry’s at the pontoon, and Borovsky’s going home…
- beat m6.verse (bubble) · **filin**: Not that one, Kulik. …Go on, then.
- beat m6.passed · **gristle**: That’s the chain. Passed, that. Not ‘just’. Don’t make me say it twice.
- pool calm · **dunayev**: Starshina. Back. Correct.
- pool calm · **filin**: Back from Exeter. Initiative, Advanced. I passed it at breakfast.
- pool calm · **filin**: The Colonel asked my opinion today. Twenty-two years. I said: inland.
- pool calm · **filin**: Borovsky. Stand up straight. You are going home, not to an inspection.
- pool calm · **filin**: Last ferry. Last train. The section, present. Mostly.
- pool suspicious · **filin** (moved): There he is.
- pool suspicious · **filin**: He has a paper. Of course he has a paper.
- pool suspicious · **filin**: Corporal. Do not see that. That is an order.
- pool alarmed · **filin**: Stand fast. Let him through.
- pool alarmed · **filin**: Nobody move. He knows what he is doing. Somebody should.
- pool alarmed · **filin**: Kulik. Hands down. He is delivering.
- pool afterwards · **filin**: Good drill, that. Do not tell the Colonel I said so.
- pool afterwards · **filin**: Thirtieth of thirty-one. Up one. I shall have it framed.
- pool afterwards · **filin**: Twenty-two years. One good parade, one good bird. That will do.
- pool calm · **lapin**: Colonel’s orderly. Tea, at the window. A holiday camp, with a view.
- pool calm · **lapin**: We are posted inland, the Colonel says. With an opera. Three meals. As on the poster.
- pool calm · **lapin**: Milk, no milk. Lemon, no lemon. The Colonel is a man of decisions.
- pool suspicious · **lapin**: Evening, our feathered friend. Not the tea.
- pool suspicious · **lapin**: You again. I knew you would come to the farewell.
- pool suspicious · **lapin**: A gull at the Colonel’s window. I shall mention it after the opera.
- pool alarmed · **lapin**: The tea! Not the Colonel’s tea!
- pool alarmed · **lapin**: Colonel! A gull in the in-tray! …I said nothing.
- pool alarmed · **lapin**: Bird in the College! Somebody fetch the Starshina!
- pool afterwards · **lapin**: Best summer of my life. Do not tell the management.
- pool afterwards · **lapin**: Postcard home: going inland. Will miss the gulls. One in particular.
- pool afterwards · **lapin**: Verse forty-one, Colonel? …No, Colonel.
- pool calm · **kulik**: The Starshina is back. Lapin pours tea. Borovsky is going home. I am still on a gate.
- pool calm · **kulik**: If the lady has a ticket, she goes. That is the rule. I think.
- pool calm · **kulik**: The last ferry. I have never seen a last anything.
- pool suspicious · **kulik**: A gull. With a paper. At night. Is that usual?
- pool suspicious · **kulik**: Do I stop it? Nobody said stop it.
- pool suspicious · **kulik**: The Starshina says leave it. I am leaving it.
- pool alarmed · **kulik**: It is going for Borovsky! Is that good?
- pool alarmed · **kulik**: Starshina! The bird! …Yes, Starshina. Hands down.
- pool alarmed · **kulik**: Halt! …Sorry. As you were.
- pool afterwards · **kulik**: Borovsky got his paper. I nearly cried. I did not nearly.
- pool afterwards · **kulik**: I shall mention the gull in my letter. Just once.
- pool afterwards · **kulik**: Thirty-first to thirtieth. My mother will be so proud.
- citation m6.saluted "Saluted": Was saluted by a sergeant-major of the Soviet Army on a public pontoon. Gulls do not return salutes. He did not.
- sectionOrders: Part II Orders, 17.6.67. Pte Borovsky: to Odessa, on leave, by order of the Marshal. Pte Lapin: Colonel’s orderly; to accompany the Colonel inland (opera). Cpl. Dunayev: third stripe, not this month. Pte Osipov: thirty-four days. Pte Kulik: to sit down. Starshina Filin: section commended. District Return: thirtieth of thirty-one (Kommandatura staff thirty-first: one submarine, stopped).
- epilogue: On the pontoon Lieutenant Voronova writes one line, and closes the file. Beside her a sergeant-major salutes something on the rail, and does not say what.

### cast

- gristle arc · **gristle**: Takes “her new boy” through basic training from a distance and passes him out: “Just.” (1). “Lead” (2). Netted, and shows him the river under the wall (3). In File 6 he follows without being signalled, never mentions it, and amends his report.
- gristle voice · **gristle**: A drill instructor’s sarcasm, from a chimney. Short. Insult is how he approves; a verdict, never praise. Never impressed aloud.
- filin name · **filin**: Starshina Mikhail Andreyevich Filin, sergeant-major, No. 4 Section
- filin role · **filin**: Sergeant-major of No. 4 Section, the worst in the District. Twenty-two years’ service. The only competent soldier in Dartmouth, which is a lonely position.
- filin wants · **filin**: One parade on which No. 4 Section looks like what it is on paper. Then his pension, and a garden.
- filin flaw · **filin**: Tells officers the truth in a voice they take for agreement, and lets them find out at their own speed.
- filin arc · **filin**: Off duty, watching the bird anyway (1). Re-forms a broken parade in a style not in the drill book; the Colonel claims it (2). Tells the Colonel about the mud, in front of a camera, and is charged with anticipating the Colonel (3). Sent on a course in Initiative; the section loads a submarine without him (4). Passes it on the first morning; it is extended (5). Back for the last ferry, asked his opinion for the first time, and salutes something on the rail (6).
- filin voice · **filin**: Quiet, level, final. Never shouts: he has never needed to. Few sentences, all of them finished. Calls the gull “the bird”, then “that bird”, then “he”.
- lapin name · **lapin**: Private Aleksandr (Sasha) Lapin, No. 4 Section, of Kaluga
- lapin role · **lapin**: Nineteen. Went into an office in Kaluga to ask about a holiday camp and came out with a uniform: the forms were very similar. Treats the occupation as a holiday camp with forms. Leads by accident.
- lapin wants · **lapin**: A good time on a reasonable rota, and a postcard of himself at the seaside.
- lapin flaw · **lapin**: Cannot take anything seriously, including being in charge, which keeps happening.
- lapin arc · **lapin**: Whitewashes a kerb on a charge he finds restful (1). Leads the marching song into its forty-first verse (2). Gives the search party a speech so stirring that Kulik sinks during it (3). Is holding the clipboard when the Starshina is sent away, and so runs the stores chain (4). Pushes the staff car aboard a ferry with the Marshal in it (5). Made the Colonel’s orderly, and posted inland with him, to an opera (6).
- lapin voice · **lapin**: A holiday-maker’s patter: cheerful, quick, never cross. Calls the garrison “the camp”, officers “the management” and the gull “our feathered friend”. Never cheeky to the Starshina; never quite respectful to anyone else.
- borovsky role · **borovsky**: No. 4 Section’s sentry at the table. Then latrines, the Anti-Gull Section (strength: one man, one shrimp net), a casing watch and a ferry gate.
- dunayev role · **dunayev**: No. 4 Section’s corporal and the second watcher: off duty with his tea until the garrison is nervous, then on the table like a lid.
- dunayev arc · **dunayev**: Posted when the cove grows nervous (1). In the second rank, counting (2). Leads OTLIV’s search party across the mud and sinks to the knee (3). Escort on the Higher Ferry (5). Checks tickets at the last ferry, reads Borovsky’s warrant twice and stamps it (6).
- kulik role · **kulik**: The youngest man in No. 4 Section. Stand sentry, searcher, stores chain, gate.
- kulik arc · **kulik**: Stands (2), sinks (3), passes crates for a private with a clipboard (4), holds a net he hopes not to use (5), and lets an old lady with a suitcase through the gate (6).
- osipov role · **osipov**: The oldest private in No. 4 Section. Has guarded worse.
- osipov arc · **osipov**: Counts down from forty-one (2) to thirty-four (6), pulls Kulik out of the mud (3), and approves, privately, of a gull doing somebody a good turn.
- filin sample · **filin**: Saturday. I am off duty. I am watching you anyway.
- filin sample · **filin**: Section. Re-form. In your own time. Smartly.
- filin sample · **filin**: Good drill, that. Do not tell the Colonel I said so.
- lapin sample · **lapin**: Sea air, three meals and a uniform. Everything on the poster was true.
- lapin sample · **lapin**: Section! In the absence of the Starshina, I have the clipboard.
- lapin sample · **lapin**: Verse forty-one, gentlemen. From the top.
- personnel-file: Attested: The following week, by eating the notice in the chandlery window (OPERATIVES WANTED · LIGHT DUTIES · CHIPS). This was taken as acceptance.
- personnel-file: Basic training: The roof of the Royal Castle Hotel, under Gristle. Passed out. Gristle’s report, in full: ‘Just.’

## CI

Run 47209592359 on `6e457d5`: success. The typecheck, lint, test and build job and all 13 browser suites passed (a11y, a11yends, a11yfiles, budget, campaign, gate, keyboard, launch, layout, missions, onboarding, settings, sound).
