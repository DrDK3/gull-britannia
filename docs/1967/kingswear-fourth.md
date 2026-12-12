# Kingswear in 1967: the fourth round (agent kingswear4)

What the sources say against what the game drew, for the fifth fresh-eyes review's K-1 to K-9. Confidence letters as
elsewhere in `docs/1967/`: **V** verified in a source, **E** estimated from a photograph or a map, **A** assumed.

## Sources read

| Source | Host | What it gave |
| --- | --- | --- |
| Wikipedia, *Kingswear railway station* (raw text) | en.wikipedia.org | The goods shed "was situated on the river side of the main station train shed" (**V**); goods traffic withdrawn on 14 June 1965 (**V**, citing Oakley, *Devon Railway Stations*, 2007); "the old goods yard between the station and the waterfront is now a car park and boat storage" (**V**, today) |
| Aerofilms EPW024180, EPW024210, EPW024212, EPW024214 (1928) and EAW007575, EAW007576 (1947) | britainfromabove.org.uk | The form and tone of the station from the air: the train shed's big roof, a long pitched roof beside it on the river side, the ferry pontoon's barrel roof, sidings full of wagons in the yard (**E** for 1928 and 1947) |

Not read: the National Library of Scotland's OS sheets (their tiles are on a host the brief does not list); nothing on
the other listed hosts said where the goods shed's walls stood or what the pontoon's roof was in 1967.

## Where the game differed, and what was done

1. **The goods shed was missing.** Wikipedia places it on the river side of the train shed, and the 1928 photographs
   show a long pitched roof there. The game drew nothing between the train shed and the wharf. It is now drawn
   (`GOODS_SHED`, `src/render/landmarks67/kingswearYard.ts`): stone, a slate roof, sliding doors under a timber awning
   on the wharf side. Its size (22 by 6.2 m, walls 4.4 m) and its exact place are **A**: it stands beyond the release
   road, which the track plan (`src/render/layout67/kingswearTrack.ts`) runs 3.2 m out from platform 1's road where the
   1928 shed seems to stand nearer. The trains' envelope wins over the photograph.
2. **The yard was idle, not tarred.** Goods ended on 14 June 1965 (**V**), so in June 1967 the yard is two years out of
   use: cinders and old ballast with weed coming through (**A**), not today's car park. The ground was already cinders
   by rule; it now varies at a distance as well as close to.
3. **The pontoon's roof.** In 1928 the ferry pontoon by the station had a curved (barrel) roof (**E**). The game draws
   a pitched roof (`roofOver`, `src/render/pontoons.ts`). No source read shows the pontoon in the 1960s, so it is left
   as it is; this is listed in the report as the owner's decision.
4. **The Royal Dart Hotel's tower** is drawn and reads from mid-river at 120 m (`k02`); nothing in the sources read
   contradicts its form.
