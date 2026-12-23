# Agent sitting5: a second sitting for File 5, and a plan for File 6's

Branch `agent/sitting5`, from `origin/lead/small22` (1d6989d). File 5's second sitting is built whole. File 6's is not
built; section 6 says why, and what it would be.

## 1. The figures

The review's twenty starts each. "Stand" is the longest time one prompt was on the screen. The breath rule of D198
was **not** on the branch: a gull gets its breath back only in easy flying.

| File 5 | Finished | Time | Highest rung | Longest stand | Way |
| --- | --- | --- | --- | --- | --- |
| First sitting, stranger | 20 of 20 | 278 to 295 s, mean 287 | 1 on all | 86 s (home with the film), 72 s waiting | first crossing, the Padre's collar |
| **Second sitting, stranger** | 20 of 20 | 472 to 480 s, mean 477 | 1 on 19, 2 on 1 | 64 s, a flight | first crossing, both lunches |
| First, pilot, the Padre's way | 18 of 20 | 316 to 330 s, mean 318 | 1 | 141 s (home) | first crossing |
| First, pilot, Krull's coat hit | 18 of 20 | 177 to 325 s, mean 303 | 0 to 3 | 125 s | first crossing |
| First, pilot, a pasty | 20 of 20 | 374 to 388 s, mean 376 | 0 or 1 | 133 s | first crossing |
| First, pilot, Borovsky's gate | 20 of 20 | 541 to 543 s | 0 | 118 s | first crossing |
| **Second, pilot that knows it** | 20 of 20 | 548 to 550 s, mean 549 | 0 | not measured | first crossing, gate |
| **Second, pilot, mid-river missed** | 20 of 20 | 716 to 720 s | 1 | not measured | return crossing, halt |

The stranger takes 1.66 times as long as in the first sitting. The pilot takes 1.73 times the Padre's way and 1.46
times the pasty's, **but only 1.01 times the gate's**, which was always the long quiet way. So "half as long again"
holds against two of the first sitting's four ways, is just short against the pasty's, and does not hold against the
gate's. The stranger flew the last code on two starts, in `secondStarts5.test.ts`; the twenty were flown
before section 3's second fault was mended, and do not meet it: they take the film while she eats.

| File 6, first sitting | Finished | Time | Highest rung | Longest stand | Way |
| --- | --- | --- | --- | --- | --- |
| Stranger | 20 of 20 | 643 to 701 s, mean 669 | 2 on 18, 3 on 2 | 201 s ("The light: a hit on its glass blinds it…"), 140 s beside Mrs Wimbush | the doze |
| Pilot, before | 17 of 20 | mean 575 s | 2 | 136 s | the doze, the shelter, the moon side |
| Pilot, after my change | 20 of 20 | 631 to 645 s, mean 638 | 2 | 136 s | the same |

**The missed shelter (seeds 56433, 72271, 88109) was the pilot, not the file.** The gale set it down beside the
station's wall under the eaves, and it looked up at the roof through the wall for 15 s and gave up, with minutes of
the file left. It now goes up and round again, aiming a little up the wind (`landAt`, `tests/gull/m6pilot.ts`). It does
this only after a miss.

## 2. What was built (D218, D220)

What the garrison learned from the first exchange, each to be seen before it is said:

- **The coat.** The dog wears a field-grey coat with two brass buttons over the canister. A pasty eaten parts one
  button; a crust parts none. At one button the front gapes, at none it stands open with the canister out. The old
  ways to the collar (held at the gate, in Krull's arms, let off the lead, one pasty) no longer give the film.
- **Two lunches, at two ends of the river.** The skipper's pasty is on the Dorothy May's wheelhouse; Mrs Pascoe's is
  on her sill, and she puts out another 15 s after one goes, while there is a button left.
- **Krull looks out for lunch.** If he sees a gull bringing it he picks the dog up for eight seconds, then has to put
  her down. The party has been told too. At Borovsky's gate, with his hands in his pockets, he cannot.
- **Kulik's net** has moved from the tower's ladder to the paddle box over the circle. He no longer folds or counts;
  it falls 2.5 s after the wheel is set down.
- **Lunch comes first** (D220). The wheel lies beside the gull at the start, and the literal stranger took it at once
  and rode for 145 s under one prompt. The prompt now sends it for lunch.
- A middle: lunch, the circle, lunch again, and Krull's search of his pockets. A long flight has two prompts, one for
  where the thing is and one for how to come down at it.

Dropped: the short lead of the first idea (nobody could see it).

Code: `src/gull/game/m5coat.ts` (the plan), `m5.ts`, `m5watch.ts`, `story/second.ts`, `view/m5props.ts` (`buildCoat`).
The first sitting has no `coat`, and every branch reads it or `sitting === 2`.

## 3. Faults found on the way

1. **The game would have stopped 90 s into the second sitting.** `FileBeats.play` (`src/gull/game/beats.ts`) read the
   first sitting's lines and asked the mission for a second line that the second sitting's staff car has not got. The
   pilots and the stranger never saw it, because they fly without the narrator. It now does as `sequence` does; the
   first sitting is as it was. `second.test.ts` flies the whole file with the narrator on.
2. **An open coat could be out of reach for good.** A dog at heel can be a rounding error short of her place and be
   called moving for ever. All four trial flights by the return crossing were lost to it. The coat now judges by the
   ground she covers. The dog herself is not changed.

## 4. What I ran

- `npm run typecheck`: pass. `npm run build`: pass (before the last three small changes to the game; CI builds the final code). ESLint: clean on `src/gull/game` and on every test file I changed; the
  full `npm run lint`: pass.
- One file at a time, on the final code, all passing: `secondStarts5` (3 tests, 377 s here), `strangerFinishes5` (1),
  `secondStarts3` (2), `tails` (3), `second` (19), `m5` (31), `m5pilot` (8), `m6pilot` (6). The first three had run past
  their time limits together under a load of 14; alone they pass. After the last change to `beats.ts` I also ran
  `narrator`, `story`, `text`, `turns`, `awards` and `photographs`: all pass.
- `story`, `text`, `m5`, `m5pilot`, `m6`, `m6pilot`, `m6end`, `turns`, `narrator`, `carried`, `photographs`, `awards`,
  `optional`, `crossing5`, `delivery` and `second` in one run: 194 of 195. The one was a time limit in `second` (File 3's
  lid, 60 s) with the machine loaded; `second` alone then passed whole, 18 of 18.
- Not run: the full `npm test`, `secondStarts1`, any browser suite, and `TAILS=all`. CI has them.
- Nobody has played it by hand.

Pictures, `docs/screenshots/sitting5/`: the cabinet's row (1280×720 on both presets, 960×540), the briefing, the
start, the coat closed, gaping and open, Kulik over the circle, and the review, on both presets. They are posed by a
script (`tools/sitting/pictures.cjs`, `ONLY=m5`). The coat reads at a metre and a half; I have no picture of it at the
distance a player first sees it. The start picture was taken before Mother's good morning was put ahead of the staff car.

## 5. What is left

- The pilot meets nobody at all in the second sitting (rung 0 on twenty starts): played by one who knows it, it is a
  matter of timing and not of nerve.
- A player who does nothing about lunch on the first crossing has no time left for two before the 07.05. I worked
  that out from the distances; I did not fly it.
- The weight of `secondStarts5` in `tools/unit-parts.cjs` (330 s) is an estimate.
- File 6's first sitting still has a prompt that stands for 201 s for the stranger while the boat comes down. I left it.
- The branch merges into `origin/lead/small22` as it stood tonight with no conflict (tried with `git merge-tree`, not merged).
- No `// handoff:` marks. `beats.ts` is outside the files I was given; the change is five lines, marked `(sitting5)`.

## 6. File 6: the plan, and why it is not built (D219, D221)

**What it would be.** The warrant is locked in the tray until the Colonel signs for the evening, so his doze is no
use: the gull must keep him awake until he has signed (the tea, a call at the window) and then have him asleep or out
of the room. Sorokin has been told about gulls, and the light follows a low one. It ends when the warrant is in Borovsky's
hand, with a short scene of its own on the pontoon.

**Why not.**
- The warrant is in his hand at about 230 s of a 640 s file. Ended there, a second sitting is a third of the file.
- The rest is a clock: the boat meets the chain at 585 s on every start, whoever flies. It cannot be made half as long
  again, only fuller.
- Harder without its ending, it is File 6 with the best thing in the game taken out; with the ending, it says it twice.

**If the owner wants it:** the signing first, on the stranger's twenty starts, before a line is written; and stop if
the warrant's part is not over 345 s (half as long again).

## 7. For the owner

- **D218** File 5's second sitting as built. *Recommended: keep.* You may want the net a little slower.
- **D219** File 6 would end at Borovsky's hand. *Recommended: the finale is sat once.*
- **D220** Lunch before the wheel. *Recommended: keep.*
- **D221** File 6's second sitting. *Recommended: do not build; File 7 or 8 next if more are wanted.*

**The commit trailer.** My brief asked for one naming Claude Fable 5.2. The commits name Claude Opus 5.6, which did
the work, as this session's own attribution rule says.

## 8. For CLAUDE.md (proposed, in the bullet on second sittings)

> **Files 1, 3 and 5 have a second sitting.** File 5's (D218): the dog's coat has two buttons, a pasty parts one, and the
> film is locked until both are gone and the wheel is in (`CoatPlan`, `src/gull/game/m5coat.ts`: also where the plan
> stands, the marker and the prompt). Krull lifts the dog if he sees lunch coming, except at Borovsky's gate. Kulik
> stands on the paddle box (`KULIK_OVER`), 2.5 s (`NET_OVER`). The pilot is `tests/gull/m5second.ts`
> (`twoLunches`, `theReturnAgain`); `secondStarts5.test.ts`. **Fly a new sitting with the `Narrator` attached**: the
> pilots do not, and a beat with fewer lines than the first's once stopped the game.

## 9. Every new line, as written

From `src/gull/game/story/second.ts`:

```ts
const M5_SECOND: SecondSitting = {
  blurb: 'The first crossing again. The dog has a coat, the coat has two buttons, and Mrs Pascoe is baking.',
  brief:
    'The exchange is to be held again. Nobody signed for the first. Kapitänleutnant Krull has had a coat cut for his dog. It has two buttons, and the canister is under it.\n\nOne good lunch parts one button. The party has been told to look out for lunch, and Private Kulik’s net is now directly over the circle.',
  orders: ['Give Comrade Coco lunch, twice.', 'Set the wheel in the chalk circle and leave at once.', 'Take the film while the coat is open.', 'Bring it to the Dorothy May’s pot.'],
  dossier:
    'Operative SCRUMPY,\n\n' +
    'An exchange was made on the Higher Ferry, a wheel for a fisherman, and neither party signed for what it received. The Adjutant has found the space on the form. It is therefore all to be done again, properly. Mr Tozer has gone back aboard. He says he had nothing on. Mrs Wimbush has the wheel.\n\n' +
    'Three things have been learned from the first crossing. One: Kapitänleutnant Krull has put a coat on Comrade Coco. It is grey, it buttons at the chest, and the canister is under it. Two: the net has come down off the tower’s ladder, and Private Kulik now stands on the port paddle box, over the circle. He has stopped counting. He has two seconds and a half. Three: a gull carrying lunch is to be reported, and Kapitänleutnant Krull will pick the dog up if he sees one coming.\n\n' +
    'The coat was cut for her in April. She has crossed on this ferry a good deal since, and people are kind. I am advised by Mrs Pascoe, who has let out a waistband in her time, that one pasty will part one button. There are two buttons.\n\n' +
    'There is a pasty on the Dorothy May’s wheelhouse, put up for the skipper’s homecoming. There is another on Mrs Pascoe’s sill, and when that goes there will be another. A crust will not do it. Set lunch down behind Krull’s back, and stand off.\n\n' +
    'At Borovsky’s gate Krull looks for his papers with both hands. I mention it.',
  objectives: [
    { id: 'coat', text: 'Undo Comrade Coco’s coat: two buttons, one pasty each' },
    { id: 'circle', text: 'Set the wheel in the chalk circle on the ferry, mid-river' },
    { id: 'film', text: 'Take the film from the open coat before the 07.05' },
  toasts: {
    skipperPasty: '{flap} off, and {land} at the marker: the skipper’s pasty, on the Dorothy May’s wheelhouse.',
    skipperPastyAir: 'Lunch first. Hold {land} at the marker: the skipper’s pasty, on the Dorothy May’s wheelhouse.',
    sillPasty: '{flap} off, and {land} at the marker: a pasty, on Mrs Pascoe’s sill in Bayard’s Cove.',
    sillPastyAir: 'She wants another lunch. Hold {land} at the marker: a pasty, on Mrs Pascoe’s sill.',
    skipperPastyFar: 'Fly down the river to the marker. There is a pasty for the skipper on the Dorothy May.',
    sillPastyFar: 'Fly down the river, past the Embankment, to Bayard’s Cove. Mrs Pascoe has a tray in.',
    feedFar: 'Fly back up the river with it. Krull and the dog are on the ferry.',
    feedFarAshore: 'Fly back up the river with it. Krull and the dog are ashore on the Kingswear side.',
    homeFar: 'Fly down the river to the Dorothy May. Low is best: the mist lies on the water.',
    loosePasty: '{flap} off, and {land} at the marker: the pasty is lying there.',
    loosePastyAir: 'Hold {land} at the marker: the pasty is lying there.',
    wheelNext: 'The wheel is next. {flap} off, and {land} at the marker: Mrs Wimbush’s roof.',
    wheelNextAir: 'The wheel is next. Hold {land} at the marker: Mrs Wimbush’s roof.',
    wheelHere: 'Hold {forward} to walk to the wheel, then {interact}.',
    feed: 'Lunch for Comrade Coco. {flap} off, and {land} at the marker, behind Krull’s back.',
    feedAir: 'Lunch for Comrade Coco. Hold {land} at the marker, behind Krull’s back.',
    feedHere: '{interact} Set lunch down for Comrade Coco',
    feedLifted: '{interact} Set lunch down. Krull has her in his arms, and she is not light.',
    feedLiftedAir: 'Krull has seen lunch, and has her in his arms. Hold {land} at the marker, and set it down.',
    smelt: 'Wait. She has smelt it.',
    eating: 'Wait. She is eating, and a button is going.',
    open: 'The coat is open. {flap} off, and {land} beside her.',
    openAir: 'The coat is open. Hold {land} beside her, then take the film.',
    openHere: 'The coat is open. Hold {forward} to walk to her, then {interact}.',
    waitWheel: 'Wait aboard with the wheel until mid-river. Kulik is over the circle, with his net.',
    waitWheelBack: 'Wait aboard with the wheel until mid-river, on the way back.',
    crust: 'A crust is not lunch. The button holds.',
    button: 'One button gone. One to go.',
    buttons: 'Both buttons gone. The canister is out.',
  radio: [
        say('mother', 'Morning, Scrumpy. The same exchange. Nobody signed for the last one, so it does not count.'),
        say('mother', 'She has a coat on. Two buttons, and a pasty will part one. The skipper’s is on the Dorothy May. He’ll understand.'),
      lines: [say('mother', 'Set it down behind Krull, not in front of him. If he sees lunch coming he picks her up.')],
      lines: [aside('wimbush', 'Back again, dear. I’d only just got it comfortable.'), say('mother', 'Kulik is on the paddle box, right over the circle. Set it down and go. Don’t admire it.')],
      lines: [say('mother', 'There. Grey, two buttons, cut for her in April. She has been fed by the public since.')],
    { id: 'm5.second.tagged_dog', when: 'Comrade Coco tagged.', lines: [say('mother', 'The canister is under the coat. She barks in German, so nobody has been told that it pinches.')] },
    { id: 'm5.second.smelt', when: 'Comrade Coco smells food in the beak for the first time.', lines: [say('mother', 'She has smelt it. Set it down before Krull wonders what she is pulling at.')] },
      lines: [say('mother', 'He has picked her up. He can’t hold her long. Set lunch down where she’ll land.', 'urgent')],
      lines: [aloud('krull', 'Coco! The button! It was cut for you!'), say('mother', 'That’s one. She’ll want another lunch for the other. Mrs Pascoe has a tray in.')],
      lines: [say('mother', 'That’s the coat. The canister’s out. He is looking for the button, not at you.', 'urgent')],
      lines: [aloud('pascoe', 'For the little dog, is it? Take the big one.'), say('mother', 'She has been told it is for a dog. She approves. She would like it known that she approves of nothing else.')],
    { id: 'm5.second.padre', when: 'The ferry mid-river.', lines: [say('padre', 'Dearly beloved. We are gathered here again.'), say('gristle', 'You did this one, Padre.', 'flavour'), say('padre', 'And did it take, Gristle?', 'flavour')] },
    { id: 'm5.second.staff_car', when: 'As m5.staff_car.', lines: [aside('mother', 'The staff car has been pushed aboard again. The Marshal has brought a cushion.')] },
    { id: 'm5.second.marshal', when: 'First pass over the Dartmouth slip.', lines: [aloud('marshal', 'Again, Lieutenant? Very well. But then tea.')] },
      lines: [aloud('voronova', 'Wheel: received. Sign here. …Kulik!'), say('mother', 'Out of the circle.', 'urgent')],
        aloud('skipper', 'That’s me signed for. Is that my pasty she’s had?'),
        say('mother', 'He is signed for. Krull goes ashore at Kingswear, and turns out his pockets for Borovsky. Have lunch there by then.'),
        aloud('voronova', 'Paragraph nine. The return crossing. I have used paragraph nine before.'),
        say('mother', 'It goes to the return, then. Give the dog her lunch meanwhile. She turns round once Krull is off.'),
    { id: 'm5.second.netted', when: 'Kulik’s net comes down on the gull.', lines: [aloud('kulik', 'I have it! Lieutenant, I did not count this time!'), say('mother', 'He was directly over you, Scrumpy. It was in the briefing.', 'urgent')] },
    { id: 'm5.second.borovsky', when: 'Near Borovsky at the Kingswear gate.', lines: [aloud('borovsky', 'You. Here, a crust. For the dog you want something bigger.')] },
    { id: 'm5.second.borovsky_lets', when: 'Borovsky, holding the dog at the gate, lets her go to lunch.', lines: [aloud('borovsky', 'Go on. Eat. I also was told to keep my coat buttoned.')] },
    { id: 'm5.second.got_film', when: 'The film in the beak.', lines: [say('mother', 'That’s the post. The Dorothy May’s pot, please. He is on his knees, looking for a button.')] },
    { id: 'm5.second.krull', when: 'Krull finds the canister empty.', lines: [aloud('krull', 'A button. A button. …And the post.')] },
    { id: 'm5.second.krull_told', when: 'As m5.krull_told.', lines: [say('mother', 'Krull has found both buttons, and nothing else. He has asked Borovsky for a needle.')] },
        say('mother', 'Received.'),
        say('mother', 'The Committee’s minutes again. May’s. Item 1: somebody has been reading April’s.'),
        say('mother', 'They’ve resolved to find out who. Mr Widger took the minute, and filed a carbon.'),
      lines: [say('mother', 'That’s that. The Marshal has signed for the skipper himself, to save time.'), say('mother', 'Come home, Scrumpy. The dog has done well out of it.')],
  silent: ['m5.folded', 'm5.refold', 'm5.borovsky_hold', 'm5.wait'],
  barks: {
    krull: { lunch: ['Nein. She has had lunch. Up, Coco.', 'I see it! It has pastry! Up!'], button: ['Coco! Nobody move. It rolled.'] },
  debrief: {
    standard:
      'DEBRIEF. Mr Tozer is home and has been signed for, in two places. Comrade Coco’s coat is with the garrison’s tailor, who has asked for her present measurements and has been refused them. The film was ours again: the Committee’s minutes for May, Item 1, Security. The Committee has learned that somebody is reading its minutes, and has recorded this in its minutes. Mrs Pascoe has sent the skipper another pasty.',
    compromised:
      'DEBRIEF. Mr Tozer is home; the Marshal signed for him, so as to be back for tea. The post left for Rostock on the 07.05, under a coat. What was on it we may only guess. The Committee, asked for its May minutes, has replied that the question itself will be minuted. The dog is understood to have enjoyed the crossing.',
  intercept: {
    heading: 'KOMMANDATURA · OFFICE OF THE ADJUTANT · RECORD OF AN EXCHANGE, SECOND HOLDING · 13.6.67',
    body: [
      '06.31 Staff car embarked, by hand, the Marshal in it, with cushion.',
      '06.40 Ferry departed. Present: as before. Dog, in coat (buttons, two).',
      'Mid-river: wheel received. Signed for. Prisoner released. Signed for.',
      'Paragraph six not carried out. Pte Kulik was looking straight at it.',
      'Kingswear: diplomatic post found to be absent. Coat present. Buttons, nil.',
      'I asked for lunch to be reported. It was reported. Nobody had been told what to do then. Lt I. P. Voronova',
    footnote: 'Attached, a claim on Rostock from Kptlt Krull: buttons, two; thread; and a larger coat.',
    alt: [
        body: [
          '06.31 Staff car embarked, by hand, the Marshal in it, with cushion.',
          '06.40 Ferry departed. Present: as before. Dog, in coat.',
          'Prisoner released, on the Marshal’s signature.',
          '07.05 Diplomatic post despatched to Rostock.',
          'The coat was a sound measure. I record that it was not mine. Lt I. P. Voronova',
        footnote: 'Attached, a note to Rostock from Kptlt Krull: Post delivered. The dog has been let out a little.',
  committee: [
    { when: 'Always.', text: 'The Committee notes a claim for two pasties, consumed by an enemy dog. It asks whether the dog might be billed.' },
    { when: 'Krull never picked her up.', text: 'The liaison officer did not once see lunch coming. The Committee finds this a lesson for everyone who has lunch.' },
    { when: 'Out of the circle smartly.', text: 'The operative left the circle before Private Kulik could look down. He has been given a chair.' },
  lost: 'The operation was lost. The operative was not. Nothing is filed, and the ferry crosses again in twenty minutes.',
};


```
