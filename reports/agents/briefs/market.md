# Brief: agent `market` — the Pannier Market accurate for 1967 and open to the gull; the George & Dragon

The owner, 15 December 2026, in full:

> Please make the market in Dartmouth historically accurate and accessible
>
> Please add the George & Dragon pub

Backlog O-65 and O-66. Your first commit puts this brief at `reports/agents/briefs/market.md`.

## What is there now

`src/render/landmarks67/market.ts` (agent `landmarks3`; research in `docs/1967/landmarks3.md` and `docs/1967/castle.md`)
draws the Pannier Market of 1828 as a U of hipped ranges round the square, with arcades, the gate onto Victoria Road
and the Market Court House in the middle. Its south range is still shops by rule. All of it is solid by being drawn:
the bake takes each roof as a block to the ground, so today the gull can fly into the open yard from above and
nothing else. It cannot go in through the gate, stand under an arcade, or find anything in the yard to do. From the
street the market reads as a blank walled block.

## What to build

1. **Accurate for June 1967.** Go back to the record (the list entries for the market and the Court House; the
   sheets of about 1904 and 1960; air photographs; anything dated) and settle, with a mark for each fact (verified,
   estimated, assumed): which sides had open arcades in 1967 and which were blocked or let as lock-ups; what stood in
   the yard (the Court House, lamp, pump, trough, public conveniences); the gateways on every side, not only Victoria
   Road's; the roofs, stacks and walling; what the market was used for in the 1960s and on which days. Redraw what the
   record shows is wrong. Write it up in `docs/1967/market.md` (read for what each thing is; no text, plan or picture
   copied into the repository).
2. **Open to the gull.** The gull must be able to walk and fly in through every gateway that was open, stand and walk
   under the arcades that were open, cross the yard, and perch on things in it. A height grid holds one height a cell,
   so a roof with air under it cannot be a cell: use the train shed's mechanism (`trainShedSolids`,
   `src/render/railway.ts`; the bake's `SKIP`; a scenery list of solids tagged `roof`, seen from underneath as their
   underside; `tests/gull/trainShed.test.ts` shows how to hold it and how the pilot flies low). Piers and posts as
   posts. The chase camera collides with the grid: check from the chase camera under an arcade and in the gateway.
3. **A market day in it.** The yard on a market day of 1967 under the occupation: trestle stalls with awnings,
   baskets, crates, a weighing machine, and the garrison's part in it (a table for the inspection of produce, a notice
   or two in the house style: bilingual, the Russian line never smaller than the English). Stalls are solid by plan
   and the same on both presets; anything a file might clear goes in `notSolid`. People at the stalls by a fixed plan
   on a stream of its own (the pattern is `src/render/period/platformFolk.ts`), who answer the gull as the street's
   people do; food on a stall that the gull can take is a real item (`TownsfolkPlay`'s food is the pattern) only if
   that is small to do: say so if it is not. Several perches (a stall's awning rail, the Court House steps, the lamp).
   Free flight should have a reason to go in: one survey station or one line from Mother the first time the gull
   lands in the yard (said through `Mission.say`, under 140 characters, dry).
4. **The George & Dragon.** Find the house in the data (it is in Mayors Avenue, by the market: verify from a source,
   and say what you verified), draw it as it stood in 1967 after its record (a line in
   `src/render/fabric/listed.ts`, or a landmark's kit if it needs one), hang its board through `INN_BOARDS`
   (`src/render/landmarks67/oldtownPlan.ts`) and a painted hanging sign of your own design (St George and the dragon
   in flat heraldic colours; no brewery, no brand, no lettering but the inn's name), and name it in `notAShop`
   (`src/render/dressing/civic.ts`) so it is no GROCER. No building is renumbered. One small joke in the house style
   is welcome (the garrison's view of dragons, on a notice), not more.

## Ground rules particular to this work

- The survey's station on the south range's roof must not move, and the south range keeps its shop doors
  (`tests/fabric/facadeAudit.test.ts`). The triangles are capped in `tests/gull/landmarks67.test.ts` and
  `oldtown.test.ts`.
- File 3 reads the Boat Float from St Saviour's tower and from the bank's roof: raise nothing on those lines. The
  tank's round and the 58 vehicles use the streets round the market: nothing solid new in a carriageway, and nobody of
  the standing crowd within the tank's reach (`TankPatrol.sweep`).
- The people's and the dressing's plans run on streams by place: a change inside the market must move nobody outside
  it (`tests/gull/streams.test.ts`).
- Everything solid is the same on both presets. You make a trial bake and report `bake:diff`'s figures; the lead bakes
  for `main`.
- A test file `tests/gull/market.test.ts`: the gull walks in through the gate and out again, stands under an arcade
  with the roof over it, lands on each perch, nobody stands in a gateway, nothing solid stands in a carriageway, the
  inn has its board and is no shop.
- Pictures on both presets (`?quality=high` and none), from the street at 1.8 m, from inside the yard at a gull's
  walking height, and from the air, before and after, in `docs/screenshots/market/`.

## Hand back

`reports/agents/market.md`: what the record says and what is guessed, what changed, the bake's figures, tests run with
numbers, every new player-facing line in full, what is left, and what the owner must decide (with your recommendation).
