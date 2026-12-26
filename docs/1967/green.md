# What grew in Dartmouth and Kingswear, June 1967

Research for the green pass (trees, hedges, fields, gardens, parks), branch `agent/green`. Brief, and marked
**assumed** where no source was found. Code: `src/render/green/`.

## Trees

- **Elms still stood.** Dutch elm disease reached Britain first in 1927; the far more virulent strain arrived around
  1967, apparently in Canadian rock-elm logs through east-coast ports, and took hold in lowland southern Britain in the
  early to mid-1970s. By 1980 most mature English elm was dead; the south-west peninsula went more slowly. So in June
  1967 the hedgerow elms of South Devon were standing and healthy.
  Sources: [Forest Research, Dutch elm disease](https://www.forestresearch.gov.uk/tools-and-resources/fthr/pest-and-disease-resources/dutch-elm-disease),
  [Forest Research, DED in Cornwall and East Anglia](https://www.forestresearch.gov.uk/tools-and-resources/dutch-elm-disease-cornwall-and-east-anglia/),
  [Wikipedia, Dutch elm disease](https://en.wikipedia.org/wiki/Dutch_elm_disease).
  In the game: a tree standing alone in the fields (the satellite picture is not woodland there) is most often an
  elm: tall, narrow, billowing (`treeKinds.ts`).
- **Hanging oak woods** on the steep valley sides (Hoodown, Noss, Old Mill Creek, towards the castle): sessile oak,
  domed and close-canopied, with ash and sycamore where the canopy breaks. *Assumed* from the general character of
  the Dart's valley woods; the satellite picture shows where the woods are, not what they are. In the game: oaks
  about 72 % of wood trees, sycamore and ash 22 %, a few elms.
- **Pines** on the headlands and woods' edges (Gallants Bower, the castles). *Assumed* (Monterey and Scots pine are
  typical of the south Devon coast). Drawn flat-topped on a bare trunk.
- **Gardens:** small trees (apple, cherry, lime), shrubs (laurel, escallonia, hawthorn), and here and there a dark
  yew or cypress. *Assumed*.
- **Cordyline australis**, the "Torbay palm", introduced to cultivation in 1823 and long the emblem of the South
  Devon coast. The Royal Avenue Gardens today have two Chusan palms (Trachycarpus) on the lawns; which palms stood
  there in 1967 is *assumed*: the game draws cordylines.
  Sources: [Cambridge University Botanic Garden](https://www.botanic.cam.ac.uk/the-garden/plant-list/cordyline-australis/),
  [Wikipedia, Cordyline australis](https://en.wikipedia.org/wiki/Cordyline_australis),
  [South Hams Today, letter on the Gardens' trees](https://www.southhams-today.co.uk/news/roger-barking-up-wrong-tree-340645).

## Fields and hedgebanks

- **Devon hedgebanks:** earth and stone banks (stones picked off the fields, earth from the ditch) with a hedge on
  top; many curving ones are medieval, some prehistoric. The South Hams has a strong arable tradition and lost many
  boundaries between the late 19th and late 20th centuries as fields were enlarged: in 1967 there were **more**
  hedges than today, not fewer.
  Sources: [Devon County Council, hedges and the historic environment](https://www.devon.gov.uk/historicenvironment/land-management/hedges-and-the-historic-environment/),
  [Wikipedia, Devon hedge](https://en.wikipedia.org/wiki/Devon_hedge).
- **What the game does:** no open data gives 1967 field boundaries (the features data has buildings, not hedges).
  The terrain's satellite picture (Sentinel-2, 10 m, July 2025) does show today's hedges as dark lines a pixel wide
  between the fields. Those lines are found (a pixel darker than the pixels two either side, with open field round
  it) and drawn as banks with a hedge on top (`placeGreen.ts`, `planHedges`). They are today's hedges; the ones
  grubbed out since 1967 are missing. About 1,500 lengths of 10 to 14 m over both towns' slopes.
- **How a bank is drawn** (agent fields, `src/render/green/hedgebank.ts`; all E, from the general character of the
  Devon hedge above): 0.6 to 1 m of earth and turf, 2.6 m across the foot, faced here and there with field stone laid
  dry; on it a hedge between newly laid (1.2 m) and grown out (3 m), hawthorn with hazel; June's bramble, fern, cow
  parsley and foxgloves on the bank. The picture's 10 m steps are eased out of the line. A gateway of 3.3 m with a
  five-barred gate, on granite or oak posts, where a length runs beside a road, a lane or a track: **assumed**, no
  source here has the gates.
- **What cattle do to a field** (E): narrow paths worn across it, damp rushy places on the easier ground, rank tufts
  round old dung, and a stone trough at the foot of a bank by six of the herds. All paint but the trough, which is
  drawing only.
- **Meadow, grazed turf and hay:** which pasture is in flower is a noise of the place, not a record. Hay is where the
  picture is straw-coloured (July, a dry year) and a draw by 150 m squares allows it: about two in five.
- **Fields in June:** most pasture; hay-making in June; red Devon soil where ploughed. The picture's own colours say
  what each field is (green: pasture; straw: hay, drawn as cut and lying in windrows; red-brown: plough, in
  furrows). The direction of rows is a hash (*assumed*).
- **South Devon cattle** ("South Hams" until the herd book of 1891): large, curly, light golden-red, the breed of
  this district. Sheep: white-faced (*assumed* breed). Herds are placed on open, gentle field ground by a hash.
  Sources: [Wikipedia, South Devon cattle](https://en.wikipedia.org/wiki/South_Devon_cattle),
  [Oklahoma State University, breeds of livestock](https://breeds.okstate.edu/cattle/south-devon-cattle.html).

## Parks and gardens

- **Royal Avenue Gardens:** made by the Town Council and opened in 1887 on ground taken from the river, named after
  Queen Victoria's visit; the cast-iron bandstand at its centre; a triple-tier fountain of 1897 (Diamond Jubilee);
  flower beds linked by paths. In the game: a mown lawn, bedding (geraniums, marigolds, begonias, lobelia: colours
  *assumed*) in oval beds beside the footpaths, cordylines. The bandstand is the landmarks agent's. The fountain is
  not drawn (left for the landmarks agent).
  Sources: [Parks and Gardens UK](https://www.parksandgardens.org/places/royal-avenue-gardens),
  [Devon Gardens Trust](https://devongardenstrust.org.uk/node/224),
  [Discover Dartmouth](https://discoverdartmouth.com/attraction/royal-avenue-gardens).
- **Coronation Park:** opened in 1937 on land reclaimed when the waterfront was extended to the Higher Ferry; open
  playing fields. In the game: mown grass in stripes.
  Sources: [Discover Dartmouth](https://discoverdartmouth.com/attraction/coronation-park),
  [Visit South Devon](https://visitsouthdevon.co.uk/things-to-do/coronation-park-p2750003).
- **Back gardens:** vegetable plots (about one open garden plot in six, *assumed*: "Dig for Victory" habits lasted
  into the 1960s), sheds of tarred or painted boards, washing on lines. All *assumed*, placed by a hash beside houses.
- **Churchyards** (St Saviour's, St Petrox, St Clement's): not specially treated; garden yews stand about the towns.

## The foreshore

The vendored terrain shader already paints mud, weed and pale shingle below high water near tidal water (dart.ts,
`terrainDetail`); not changed.
