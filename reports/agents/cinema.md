# cinema: the light, the sky, the air and the lens

The owner (O-118): the highest fidelity free tools and practical hardware allow, photorealistic and cinematic, never
cartoon. This sitting is the director of photography's. Part 1 is what is wrong with the picture, looked at in fixed
frames; part 2 is what was built.

## 1. The twenty frames, and what is wrong with them

The eyes are in `tools/cinema/frames.json` (24: the brief's twenty and four extra evenings and nights). To take them:

    tools/cinema/quiet.sh node tools/cinema/frames.cjs http://127.0.0.1:<port>/ <outdir> <performance|balanced|ultra> [pattern]

960×540, HUD hidden, one JPEG a frame, and `costs.json` with each frame's draw calls, triangles, passes and time on the
software renderer (`MINUTES` is the longest it holds the browser: run it again for what is left). Every later sitting
should take the same frames.

### Frame by frame (1st, 2nd, 3rd: what says "computer picture"; then what a photograph would have)

| Frame | 1st | 2nd | 3rd | A photograph there |
| --- | --- | --- | --- | --- |
| 01 title | the hill behind the town as dark and as green as the trees in front | a white sky with cream smears | the river one flat teal | far roofs a third paler and bluer; a deep sky; the river the sky's colour, darker towards the eye |
| 02 File 1, nest | the lead roof a grey blur, no joints, no dirt | no air over the far bank | nest and gull flat-lit cut-outs | a dark, streaked lead roof; a crisp shadow under the nest, soft at the gull's |
| 03 Embankment, walker | tar and paving soft paint | white band over the roofs | kiosk and people stand on the ground without touching it | grain in the tar, dark at the kerb's foot; the hotel's front in two tones |
| 04 Bayard's Cove | every front the same clean white | the water unrelated to the sky | hill as sharp as the quay | stained lower walls, windows with sky in them, a broken image of the fronts in the water |
| 05 Boat Float, low water | the mud's pools flat pale blue | mud one brown | shade blue-grey | pools darker than the sky they show; a wet shine towards the sun |
| 06 Butterwalk | plaster and posts without grain | the arcade as light inside as out | panes black | deep, warm shade under the arcade, lit from the pavement |
| 07 Kingswear | water | sky's white half | terrace fronts one tone | the hill behind paler than the hotel |
| 08 College | woods as separate lumps | no depth from quay to skyline | cloud a blot with no underside | each range of trees paler than the last |
| 09 castle | sea and sky meet in a grey smear with no horizon | wood: one leaf colour, hard-edged crowns | turf paint | a horizon line, darker sea than sky; the headland blue |
| 10 field | turf within 10 m blurred paint | hedge a painted skin | dark slope under a white sky | grass blades with light through them, a field brighter than the wood |
| 11 cruiser | hull without a reflection, on a grey wash | sea without swell or light | sky | her grey against a paler sea, a path of light |
| 12 tank | tank one matt green, no dust, no edge wear | road paint | dark joints under it but no shade | dust on the lower hull, tracks bright, a hard black under it |
| 13 people | cloth one colour, no folds | faces with no lids or lips | paving soft | skin and wool take light differently |
| 14 gull | wing drawn in flat panels with grey lines | no light through the feathers | body white with no shade side | a blue shade side, warm glow through the wing towards the sun |
| 15 river, noon | no air at all in two kilometres | river teal, darker than the woods | town without shadows (Smooth) | far reach three tones paler, the river paler than the banks |
| 16 river, low sun | town and woods black under a light sky | a white hole where the sun is | river as bright as by day | long warm light on one side of every roof, blue shade on the other |
| 17 river, cloud | a flat grey card | town as bright as in sun | water navy | rolls and rags; duller greens; a pale river |
| 18 File 4, dusk | field of black trees under a blue sky | roof with a soft smudge for a shadow | water still teal | gold on the far wood, haze in the valley |
| 19 File 6, night | ground black, windows stickers | an orange as strong as sunset's at nine degrees under | no lamp lights anything | navy town, pools under lamps, windows on the pavement, an edge on the roofs |
| 20 File 5, mist | near things too clean for the air | the mist one tone | | near darks, then nothing; brighter towards the sun |

### The list, ranked by how much of the screen it spoils and how often

Costs: (M) measured, (E) reckoned. "None" is no draw call, triangle, pass or program.

1. **There is no air.** Two kilometres of river valley as sharp and saturated as the quay in front.
   Frames 01, 02, 04, 07, 08, 09, 11, 14 to 18. Remedy: haze that takes colour by distance and adds the sky's light, more
   towards the sun, less with height, in the scene's light before the curve. **Light and lens (this one).** None; some
   twenty instructions a pixel (E).
2. **The sky.** By day its lower third is white, brighter than sunlit paint, which no sky is; the clouds are smears
   with no lit side, no base and no perspective, drawn by two layers one over the other; at dusk it is a different
   picture from the town under it. All outdoor frames. Remedy: one sky from the hour's real ratios, clouds with form.
   **Light.** One program and one draw fewer (E).
3. **The river is a colour, not a surface.** The same teal at noon, dusk and under cloud, darker than the woods. Half
   the screen in 01, 04, 07 to 09, 11, 14 to 18. Remedy: its own light darker and greyer, more of the sky at a glance
   and less looking down, long swell shading, the banks' image broken by it. **Water.** None on Smooth if the body and
   the Fresnel are re-set; on Balanced and Ultra the mirror is there already (E).
4. **Sun and shade are the wrong way about.** By day shade is nearly as light as sun, so nothing is solid; with the sun
   low the town goes black under a light sky. Frames 03 to 06, 10, 12, 13, 16, 18, 19, x1, x4. Remedy: sky and ground
   bounce in ratio to the sun for the hour, one exposure. **Light.** None.
5. **The ground close to is soft paint**: tar, paving, lead, turf, mud. The lower half of every frame from a man's or a
   gull's height: 02, 03, 05, 10, 12, 13, 18. Remedy: one small tiling detail set (tar, setts, slab, lead, turf, mud:
   height and roughness, 512² each, about 0.9 MB as WebP in a 7.0 MB download) read at two scales, fading by 25 m; wet
   and dry by height above the kerb. **Ground.** Two texture readings on ground within 25 m; the texture units are nearly
   full on the cascades' presets, so an array texture (E). A real CC0 photograph is worth asking the owner for here first.
6. **Walls are clean.** Fronts of one flat paint from pavement to eaves, panes black or one blue. 03 to 07, 12, 15.
   Remedy: stain by height, rain streaks under sills, a tenth's variation of white from house to house, panes that show
   sky above and street below with curtains behind. **Materials.** None: the wall's shader (some ten instructions) (E).
7. **Nothing touches the ground.** No dark at a wall's foot, under a kerb, a bench, a car; on Smooth no shadow beyond
   40 m, so the town from the air has none. 01, 03, 05, 12, 13, 15. Remedy: soft shadows, streets darker at the foot of
   walls. **Light** for the shadows, **ground** for a baked darkness beside walls (a byte in the ground's mask). None (E).
8. **Woods and hedges.** Crowns are smooth lumps of one green with hard outlines; hedges a skin; trunks bare under them.
   01, 02, 08, 09, 10, 15 to 18. Remedy: leaf cards at the crown's edge within 60 m, light through leaves, three greens a
   wood, a dark interior; real tufts within 5 m. **Foliage.** On Smooth colour and light only; Balanced has 230,000
   triangles left at File 6's opening, so cards must take the place of triangles, not add. A CC0 leaf and hedge atlas
   (1024², about 0.6 MB) is worth asking for (E).
9. **At night nothing is lit.** Lamps and windows are stickers on a black town. 19, x3, and File 4's end. Remedy: every
   lamp lights what is near it; windows light the pavement; an edge of moon. **Light.** One texture reading by night (E).
10. **People and the gull close to.** Cloth without fold or weave, faces without lids, hands mittens; the gull's wing in
    flat panels, no light through it. 02, 12, 13, 14, 18, and the gull is in every frame of play. Remedy: the gull first
    (feather groups in the shader, light through the primaries, a shade side); cloth roughness and a fold's normal by the
    shader; skippers' faces and hands. **People.** The people's shader has one attribute slot left; none otherwise (E).
11. **Small things that give it away.** Wakes as two stripes (01, 15); a cow in flat squares (10); the nest's straws like
    planks (02); no wheelhouse glass; the tank without dust (12); smoke without light through it. **Effects** and
    **materials.** (E) little.
12. **No lens.** The brightest thing on screen is a wall; the sun, chrome and lamps have no glow; corners as bright as the
    middle; hard white pixels crawl on far roofs. All. Remedy: a quiet bloom on Ultra, the sun's glare in the sky itself on
    all, a soft vignette. **Lens.** Ultra: about ten small passes; the others none (E).
