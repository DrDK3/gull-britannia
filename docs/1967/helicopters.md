# The Air Regiment's helicopters, June 1967

What the game's helicopters over the Dart are drawn as, and why (`src/gull/game/helicopters.ts` `HELI_TYPES`,
`src/gull/view/heliModels.ts`). The owner asked for "historically accurate Russian helicopters" in the air traffic
(14 December 2026). The game's occupation is alternate history, so these are the types Soviet forces were flying in
numbers in mid-1967. No real unit is named, and no badge or slogan is drawn.

## Types chosen (three silhouettes that cannot be confused)

| Game name | Type (NATO name) | In service | Figures used | Silhouette |
| --- | --- | --- | --- | --- |
| transport helicopter | Mil Mi-4 ("Hound") | from 1953; the Soviet forces' ordinary helicopter through the 1960s | body 16.8 m, height 4.4 m, rotor 21 m, four blades | a radial piston engine in the nose with the cockpit high over it, a deep cabin with round windows, a long thin boom with a three-bladed tail rotor, four wheels |
| heavy helicopter | Mil Mi-6 ("Hook") | first flown 1957, built from 1959; by 1967 the largest helicopter in the world | body 33.18 m, height 9.16 m, rotor 35 m, five blades | a cabin the size of a railway carriage with a glazed nose, two turbines side by side on the roof, wings at the shoulder, a tall fin with a four-bladed tail rotor |
| small naval helicopter | Kamov Ka-15 ("Hen") | with Soviet Naval Aviation from about 1955 until the 1970s | body 6.26 m, height 3.35 m, rotors 9.96 m, three blades each | a glazed cabin for two, two rotors on one mast turning against each other, no tail rotor, a short boom with a fin at each end of the tailplane, four wheels |

The chances are the regiment's: the transport is the common one, the heavy and the Navy's small one are occasional
(`HELI_POLICY`).

Colours and markings: the two Mil machines in the dark green Soviet military helicopters wore; the Kamov in naval
grey. Red stars outlined in white on each side and under the belly, and a two-digit number in yellow on each side,
from a list of the game's own.

## Types left out, and why

- **Kamov Ka-25 ("Hormone").** The Navy's ship-borne helicopter with the two rotors: produced from 1966, but its
  introduction is given as 1968. Too late for June 1967 by the article's own dates.
- **Mil Mi-8 ("Hip").** Introduction given as 1967: in June of that year the forces' transport was still the Mi-4.
  The Mi-8 would be the anachronism a spotter would notice.
- **Mil Mi-2** (1965) and **Mil Mi-10** (1963; 55 built): in service, but the first is a small turbine machine
  easily mistaken for others at a distance, and the second a rarity. Three types are enough to tell apart.
- **Mil Mi-1.** In service and common, but its article could not be read when the research was done, and a third
  single-rotor machine adds no new silhouette.

## Sources

Read for facts and figures; no text or picture copied.

- Mil Mi-4, Wikipedia (in service 1953; fuselage 16.8 m; height 4.4 m; rotor 21 m; piston radial in the nose;
  maximum 185 km/h; round windows on military versions): https://en.wikipedia.org/wiki/Mil_Mi-4
- Mil Mi-6, Wikipedia (first flight 1957; production 1959 to 1980; rotor 35 m; five blades; height 9.156 m; two
  D-25V turboshafts; fixed wings; cruise 250 km/h): https://en.wikipedia.org/wiki/Mil_Mi-6
- Kamov Ka-15, Wikipedia (naval service from about 1955; two seats; coaxial three-bladed rotors 9.96 m; length
  6.26 m; height 3.35 m; cruise 125 km/h): https://en.wikipedia.org/wiki/Kamov_Ka-15
- Kamov Ka-25, Wikipedia (dates): https://en.wikipedia.org/wiki/Kamov_Ka-25
- Mil Mi-8, Mil Mi-2, Mil Mi-10, Wikipedia (dates and numbers built): https://en.wikipedia.org/wiki/Mil_Mi-8,
  https://en.wikipedia.org/wiki/Mil_Mi-2, https://en.wikipedia.org/wiki/Mil_Mi-10

## What is assumed, not found

- **The Mi-6's length (33.18 m) and wing span (15.3 m).** The article's table read here gives neither. Both are from
  the lead's memory of the type's published figures and should be checked against a printed source.
- **Where the rotor's axis is along each body.** Not in the articles. Worked from the rule that a tail rotor turns
  just clear of the main rotor's sweep, with tail rotors 3.6 m (Mi-4) and 6.3 m (Mi-6) across (from memory): the
  axis is 4.0 m from the Mi-4's nose and 11.0 m from the Mi-6's. The first drawing had the Mi-4's tail rotor inside
  the main rotor's sweep; `tests/gull/helicopters.test.ts` now holds every tail rotor clear.
- **Rotor speeds.** 3.0, 2.0 and 5.5 turns a second, from a blade tip at about 200 m/s, which is usual. Drawn
  and heard; no source read.
- **Cross-sections, glazing, undercarriage, the exact place of windows, stars and numbers.** Drawn from the general
  look of each type at about a tenth of a metre; nothing is to a works drawing.
- **What each looks like near to (agent `airnavy`, 23 December 2026, O-85).** The articles on the Mi-4 and the Ka-15
  were read again for what each thing is: the Mi-4's radial engine in the nose with the cockpit over it, the drive
  going up between the two pilots, the doors aft; the Ka-15's two seats side by side, the coaxial rotors on one mast,
  the twin fins. The Mi-6's article could not be read again (the site refused, too many requests, and was not asked
  twice), so its glazed nose, its two exhausts, its stub wings and its fuel tanks are from this file and from memory.
  From memory for all three: the frames of the glazing, doors, hatches and panel lines, the rotor heads and the droop
  of a blade, the oleo legs, aerials, the pitot, the lamps, and where soot lies. The belly's star is the game's own
  choice, because that is the side a gull sees.
- **Colours.** Dark green and naval grey are typical; the exact shades are the game's.
- **What they are doing here.** Invented. Each station has Mother's guess at the paperwork behind it.

## How they fly in the game (and what is not real)

- One at a time. It comes along the river at 84 m above datum, 40 m over the jets' height, at 32 to 42 m/s
  (115 to 150 km/h: under each type's real cruise), slows at 2 m/s² with its nose up, and stands in the air over
  open water for 24 to 40 seconds, turning its nose about; then it goes on the way it was going.
- Four stations, each 55 m or more from any shore (`HELI_STATIONS`): off the Embankment, off Kingswear station, off
  Sandquay, between the castles. It stands with its wheels 10 m over the ceiling every masthead is kept under
  (`MAST_CEILING_ODN`, 26 m), so about 34 m over the water: low enough to be met by a gull, which is the point.
  A real crew would stand higher over a harbour.
- The downwash is a column under the rotor, three metres wider than it, down to the water. It pushes a flying gull
  down and out: real enough in direction, far gentler than the real thing under 40 tonnes of Mi-6, which is a
  game's mercy. It raises a ring of spray on the water.
- A gull among the blades is struck once, loses what it carries and its breath, and is one rung on the alert
  ladder; the machine goes home trailing smoke. Nothing is hurt: the comedy is in the paperwork.
- Nothing of a helicopter is solid, and a gull cannot land on one.
- No helicopter comes in File 2 (the parade is the file), File 5 (the mist) or File 6 (the gale): the jets' rule.
  None comes while the jets are about or due, and no jets while a helicopter is about.
