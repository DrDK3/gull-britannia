# The inns of June 1967

The owner, 16 December 2026 (O-69): "Please add the Floating Bridge pub, and any others that were open in 1967 - Make the Dolphin Pub the HQ for the local resistance."

## What stood, and what is drawn

The research's list of licensed houses is `research_notes/Dartmouth and the Dart in 1967/dartmouth_town_1967.md` ("Pubs and hotels") and the audit's table in `docs/1967/oldtown.md`. Nothing was fetched for this round: every house below was already in one of the two, with its place.

| House | Place (e, n) | In 1967 | How it is drawn |
| --- | --- | --- | --- |
| Floating Bridge Inn, Coombe Road | (−269, 957) | "Floating Bridge Inn, Sand Quay" in 1923; no dated source for the 1960s (unverified that the name was unchanged) | Name board; hanging sign of the ferry on her chains; lamp; blackboard; the bar by the slip painted, with a drawn door and sashes (below) |
| The Dolphin, Market Street | (−473, 444) | The audit has the house as the **Royal Union Inn** in 1967 | See "The Dolphin" below |
| Market Inn, Market Street | (−459, 402) | Today's Market House Inn (audit) | Board; sign of a pannier of apples; lamp; blackboard |
| Seale Arms, Victoria Road | (−543, 380) | Audit | Board; a shield that is nobody's arms; lamp; blackboard |
| Commercial Hotel, Victoria Road | (−505, 362) | Today's Windjammer (audit, medium confidence) | Board; a lettered sign, HOTEL; lamp; blackboard |
| Dartmouth Arms, Bayard's Cove | (−333, 89) | No dated source | Board; a ship on a shield; lamp; blackboard |
| Ship in Dock, Ridge Hill | (−303, 709) | One promotional source ("since 1656") | Board; a hull shored in a dry dock; lamp; blackboard |
| Steam Packet Inn, Kingswear | (95, 93): one house of the Fore Street row facing the station (moved from the corner house at (41, 50) on the owner's word, 23 December, O-84) | `docs/1967/kingswear.md` §3 | Board; a paddle packet; lamp; blackboard |
| Ship Inn, Kingswear | (76, 56) | The same; which outline is the inn is still unsettled (D57) | Board; a ship of three masts; lamp; blackboard |
| Seven Stars, Smith Street | landmark | The oldest house in the town | Its own model and sign (`oldtown.ts`) |
| George & Dragon, Mayor's Avenue | (−393, 537) | A public house since 1823 | Its own sign and the garrison's notice (`george.ts`, O-66) |
| Royal Castle Hotel, the Quay | landmark | An inn since the 18th century | Its name across its front (`royalCastle.ts`) |
| Royal Dart Hotel, Kingswear | landmark | The hotel by the station | Its own model |

Not signed as a public house: the Cherub (a members' club from 1958, a pub only in the 1970s) and Agincourt House (today's Bayards Cove Inn: no date found for its opening as an inn).

## What is guessed

Every picture on a sign is the game's own. Nobody has said what any of these houses hung over its door in 1967, and none of it could be taken from a photograph: the pictures are what a sign-writer would paint for the name, in flat colours. No brewery's name or mark is drawn (rule 3), and the two "Arms" carry shields that belong to no family. The chalked boards are invented. The lamps are a plain swan neck of the period.

Which wall is a house's front is found by the rule the name boards use (the longest wall within 60° of a given bearing that is not against a neighbour); the sign hangs at the end of that wall where its board is over no other building, a hand under the name board's foot and never less than 2.8 m over the pavement.

## Two fronts with their joinery drawn

The town's walls paint their own windows and doors by rule, and the rule gives a front none where its ground floor is under the ground or the pavement is too high for a threshold. Two inns' fronts came out blank under their new signs, and each has joinery drawn on it (`InnSign.joinery`: flat pieces a hand proud of the wall, a stone step and sills; drawing only, so no bake).

- **The Floating Bridge's bar by the slip** (outline 3174, the data's "The Floating Bridge"). The data stands its floor at 2.8 m with the ground about it at 3.0 to 4.5 m and gives it walls of 2.7 m under a tall roof, so the wall's rule drew a blank wall, and by its number it was red. It now has a line in `LISTED_HOUSES` (walling only: painted white like the listed range it stands against; no height is moved), a door under its name and a sash in each of the other four bays. That this outline was part of the inn in 1967, and its paint, are assumed. Its heights want putting right at a bake (two storeys on the ground it stands on); then the drawn joinery goes and the wall's own windows come.
- **The Dolphin.** Its own door is round the corner in Union Street; before the Market Street front the pavement is a hand over the floor and the bay at the north end has neither door nor window. A door is drawn there, under the sign, with the notice and the blackboard beside it.

## The Dolphin

The owner asks for the Dolphin; the audit says the house was the Royal Union Inn in 1967. Both are kept (decision D120): in this June the Kommandatura's licensing officer has returned the house's licence with "Union" struck out (there is one Union), the landlord has painted THE DOLPHIN on a new board and hung a dolphin over the door, and the old, longer board is still up behind the new one, painted out, with its first and last letters showing at each end. "Royal" was let pass, so the Royal Castle and the Royal Dart keep their names.

It is Section G's headquarters. Mother's back room was "her late father's chandlery in Lower Street" in the story's cast; it is now the back room of the Dolphin, which her father kept, and the personnel file's recruiting notice was in the Dolphin's window. The landlord's notice by the door says the back room is reserved for a private function, and has been since 1963. In free flight Mother says which house it is the first time the gull comes within 40 m. The Committee still meets above the Market on Tuesdays (Files 5 and 7 depend on it).

Nothing of the inside is drawn or entered: a room a gull can go into is a larger piece of work (the train's carriages are the worked example), and is recorded as open in the backlog.

## Code

`src/render/landmarks67/inns.ts` (`INN_SIGNS`, `buildInnSigns`), called from `src/render/landmarks67/index.ts` after the name boards. Everything is `kit.thin` (`landmark-fine`): drawing only, so no bake. `tests/gull/inns.test.ts` holds a sign for every board, each on its own wall and over no neighbour, nothing solid, under 2,300 triangles for the nine with the two drawn doors and the sashes, the doors on their own walls under their name boards, and the Dolphin's two names.
