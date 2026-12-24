// The fidelity audit's contact sheets: each cell show|pose@t|view|bg of studio.html (src/studio/subjects.ts). A cell's
// label ends with its model's triangles.
const P = {};
const ready = "new Promise((r) => { let n = 0; const i = setInterval(() => { if (window.__studio?.ready || ++n > 900) { clearInterval(i); r([...document.querySelectorAll('.label')].map((x) => x.textContent).join(' ; ') + ' || ' + document.getElementById('stats')?.textContent); } }, 200); })";
const sheet = (name, cells, cols) => [
  { eval: `setTimeout(() => { location.href = '/studio.html?cols=${cols}&sheet=' + encodeURIComponent(${JSON.stringify(cells.join(';'))}); }, 50); 1`, wait: 4000 },
  { eval: ready, wait: 800, shot: `s_${name}` },
];
const x3 = (show, pose = '', bg = '') => ['three', 'side', 'rear'].map((v) => `${show}|${pose}|${v}${bg ? '|' + bg : ''}`);
const each = (kind, ids, view, pose = '', bg = '') => ids.map((i) => `${kind}:${i}|${pose}|${view}${bg ? '|' + bg : ''}`);
const NAMED = 'borovsky corporal voronova grushkov general clerk cook courier skipper sorokin archivist photographer chaikin golubev krull sinitsyn vorobyov drozdov kulik osipov mother pinhay orderly filin lapin mayor alderwoman councillor baker officer staff civilian'.split(' ');
const RANKS = 'soldier soldier2 soldier3 marcher marcher2 marcher3 marcher4 marcher5 drummer bugler bassdrum band_cornet band_tuba band_drum band_bigdrum bandmaster sailor rating1 rating2 mess helm crew0 crew2 passenger0 passenger2 passenger3 passenger4 filin_parade lapin_parade kulik_chain borovsky_net band_drum2'.split(' ');
const DOES = { borovsky: 'sip', corporal: 'look_up', voronova: 'read', grushkov: 'outrage', general: 'salute', clerk: 'sit', cook: 'stir', courier: 'walk', skipper: 'idle', sorokin: 'look_around', photographer: 'idle', kulik: 'shoo', osipov: 'point', baker: 'shoo', mother: 'walk', krull: 'walk' };
const ITEMS = 'chip pasty crust fishhead bun dispatch document worm crab sandwich tin annex lid wheel potato film warrant mackerel sugar biscuit chips dossier carbon paper sandal'.split(' ');

P.s1 = [
  // The standard, for comparison: what was just drawn again.
  ...sheet('00_standard', [...x3('heli:mi4'), ...x3('river:p122'), ...x3('set:dachshund')], 3),
  ...sheet('01_faces_named', each('person', NAMED, 'face'), 8),
  ...sheet('02_named_doing', NAMED.map((n) => `person:${n}|${DOES[n] ?? 'idle'}|three`), 8),
  ...sheet('03_ranks', RANKS.map((n) => `person:${n}|idle|three`), 8),
  ...sheet('04_folk_close', [0, 1, 2, 3, 4].flatMap((k) => [`folk:${k}|idle@0.2|front`, `folk:${k}|idle@0.5|side`, `folk:${k}|idle@0.8|rear`]).concat(['folk:4|armed@0.2|rear', 'folk:2|child|three', 'folk:0|walk@0.15|side']), 6),
  ...sheet('06_folk_near_far', [0, 1, 2, 3, 4].flatMap((k) => [`folk:${k}|near|three`, `folk:${k}|far|three`]), 5),
  ...sheet('07_folk_doing', ['folk:0/cup|hold|three', 'folk:2/rod|fish|three', 'folk:1/basket|hold|three', 'folk:4/glasses|watch|three', 'folk:3/clipboard|hold|three', 'folk:2|kick@0.2|side', 'folk:1|wave|three', 'folk:0|offer|three', 'folk:1|sit|three', 'folk:0|lounge|side', 'folk:4/bayan|hold|three', 'folk:4/contrabass|hold|three'], 6),
  ...sheet('08_items', each('item', ITEMS, 'three'), 7),
  ...sheet('09_items_top', each('item', ITEMS, 'top'), 7),
];
P.s2 = [
  ...sheet('10_scrumpy', ['gull|stand|side', 'gull|stand|three', 'gull|stand|front', 'gull|stand|close', 'gull|glide|three', 'gull|flap@0.3|front', 'gull|glide|below', 'gull|call|side', 'gull:carry|stand|three', 'gull|float|three|water', 'gull|walk@0.3|side', 'gull|glide|chase|sea'], 4),
  ...sheet('11_flock', ['flock||three', 'flock||at:-2.6,0.5,0.2,-2.6,0.2,2.2,30', 'flock||at:0.9,0.6,0.4,0.9,0.2,2.3,30', 'flock||at:-2.4,2.4,-4.5,-2.4,2.3,-2.2,30', 'viewbill||three', 'payoff:friend||three', 'payoff:friend||side', 'coco||three', 'coco||top'], 3),
  ...sheet('12_props_m1', ['prop:nest||three', 'prop:table||three', 'prop:chair||three', 'prop:mug||close', 'prop:barrel||three', 'prop:field_kitchen||three', 'prop:pump||three', 'prop:sill||three', 'prop:bench||three', 'prop:newspaper||top', 'prop:lamp||three', 'prop:ammo_stack||three'], 4),
  ...sheet('13_props_m2m3', ['prop:stand||three', 'prop:stand||rear', 'prop:lectern||three', 'prop:refreshments||three', 'payoff:samovar||three', 'payoff:banner||three', 'prop:pile||three', 'prop:lobster_pot||three', 'prop:lobster_pot|open|three', 'prop:bollard||three', 'prop:case||three', 'prop:ledge||three'], 4),
  ...sheet('14_boats_m3', ['boat:dorothy|mud|three|mud', 'boat:dorothy|mud|rear|mud', 'boat:dorothy|mud|side|mud', 'boat:wendy|mud|three|mud', 'boat:lady|mud|front|mud', 'boat:dorothy|float|close|water'], 3),
  ...sheet('15_props_m4', [...x3('set:submarine'), ...['fuel_jetty', 'quay_lamp', 'stores', 'crate', 'bucket'].map((k) => `set:${k}||three`), 'set:stores||rear'], 3),
  ...sheet('16_props_m5', [...x3('set:floating_bridge'), ...x3('set:paddle_steamer'), 'set:staff_car||three', 'set:staff_car||side', 'set:kulik_net||three', 'set:ferry_gate||three', 'set:halt||three', 'set:dmu||three'], 4),
  ...sheet('17_props_m6', ['set:pavilion||three', 'set:paperweight||three', 'set:jetty_rail||three', 'set:launch||three', 'set:launch||rear', 'set:winch||three', 'set:winch||rear', 'set:boom||three', 'set:winch_key||three', 'set:searchlight||three', 'set:searchlight||rear', 'set:moon||front'], 4),
  ...sheet('18_props_m7', ['set:lighter||three', 'set:lighter||rear', 'set:boat_boom||three', 'set:whaler||three', 'set:whaler||side', 'set:paint_stage||three', 'set:ship_ladder||three', 'set:paint_punt||three', 'set:vent_steam||three'], 3),
  ...sheet('19_dog', ['heel', 'walk', 'pull', 'food', 'eat', 'bark', 'coat', 'coat1', 'coat0'].map((k) => `set:dachshund|${k}|three`), 3),
];
const CARS = 'ado16 minor traveller anglia mini cortina farina minx imp herald victor rover landrover'.split(' ');
const VANS = 'minorvan bedford thames flatbed coal float decker single coach zil6 zilbox gaz66 gaz69 tank'.split(' ');
const MOORED = 'cutter-black cutter-green cutter-white sloop-blue sloop-varnish sloop-grey yawl-cream ketch-red sloop-white launch-varnish launch-green motor-sailer crabber-blue crabber-red crabber-green dinghy-varnish dinghy-white dayboat-blue pinnace-grey garrison-launch requisitioned'.split(' ');
const FURN = 'k6 pillar lampbox lampFloat lampBayard column belisha signNew signOld fingerpost busstop bench bollard bin pole placard'.split(' ');
P.s3 = [
  ...sheet('20_cars', each('car', CARS, 'three', '1'), 5),
  ...sheet('21_cars_rear', each('car', CARS, 'rear', '2'), 5),
  ...sheet('22_vans_lorries', each('car', VANS, 'three'), 5),
  ...sheet('23_vans_rear', each('car', VANS, 'rear'), 5),
  ...sheet('24_small', [...each('car', ['combo', 'scooter', 'bicycle', 'pram', 'handcart'], 'three'), ...each('car', ['combo', 'scooter', 'bicycle', 'pram', 'handcart'], 'side')], 5),
  ...sheet('25_trains', ['dmu-motor', 'dmu-trailer', 'loco', 'coach-maroon', 'coach-bg', 'van'].flatMap((k) => [`train:${k}||three`, `train:${k}||front`]).concat(['train:gate||three', 'train:arm||back', 'train:leaf||three']), 4),
  ...sheet('26_train_inside', ['train:dmu-motor||at:0,2.2,6,0,1.9,-6,70', 'train:dmu-motor||at:0.2,2.1,2,-1,1.5,-1,70', 'train:coach-maroon||at:0,2.2,6,0,1.9,-6,70', 'train:loco||at:3,3,-6,0,2,-1,50'], 2),
  ...sheet('27_moored_a', each('moored', MOORED.slice(0, 12), 'three', '', 'water'), 4),
  ...sheet('28_moored_b', each('moored', MOORED.slice(12), 'three', '', 'water'), 3),
  ...sheet('29_moored_decks', ['cutter-black', 'sloop-varnish', 'launch-varnish', 'motor-sailer', 'crabber-blue', 'dinghy-varnish', 'dayboat-blue', 'pinnace-grey', 'garrison-launch'].map((k) => `moored:${k}||at:3.4,3.4,4.5,0,0.8,0,50|water`), 3),
  ...sheet('30_ferries', [...x3('river:tug'), ...x3('river:float'), ...x3('river:gilbert')], 3),
  ...sheet('31_ferries2', [...x3('river:cardiff'), ...x3('river:greenway'), ...x3('river:bridge')], 3),
  ...sheet('32_lying', [...x3('river:paddler'), ...x3('river:coaster'), ...x3('river:tanker')], 3),
  ...sheet('33_naval', [...x3('river:p183'), ...x3('river:picket'), ...x3('river:cruiser')], 3),
  ...sheet('34_battery', ['battery:0||three', 'battery:0|launcher|three', 'battery:0|launcher|rear', 'battery:1||three', 'battery:1|launcher|three', 'battery:1|launcher|rear'], 3),
  ...sheet('35_furniture', each('furn', FURN, 'three'), 6),
  ...sheet('36_things', each('thing', 'rod bucket ball dog cup cone case basket crabline glasses balalaika bayan contrabass tambourine permit clipboard'.split(' '), 'three'), 6),
];
// Nearer: heads and chests from 5 m with a long lens (nearer than that the street's people dissolve before the lens),
// and what the sheets above left in doubt.
P.s4 = [
  ...sheet('05_folk_faces', [0, 1, 2, 3, 4].flatMap((k) => [`folk:${k}|idle@0.2|at:2,1.75,-4.6,0,1.5,0,7`, `folk:${k}|idle@0.8|at:-4.6,1.7,-2,0,1.5,0,7`]), 5),
  ...sheet('37_bows_and_cars', ['boat:lady|mud|at:-1,2.4,-14,0,1.2,-4,24|mud', 'boat:dorothy|mud|at:-1,2.4,-14,0,1.2,-4,24|mud', 'set:staff_car||at:3.2,1.7,-4.2,0,0.7,0,40', 'set:staff_car||front', 'car:single||at:4,2.4,-7.5,0,1.8,-3,40', 'car:zil6||at:3.5,2.4,-7,0,1.6,-2,40', 'moored:dinghy-varnish||at:4,2.4,6,0,0.6,0,50|water', 'river:paddler||at:9,4,-4,2,1.7,-1.7,30|water', 'set:launch||at:5,3.4,8,0,1.4,2,40|water'], 3),
  ...sheet('38_hands_and_heads', ['person:borovsky|idle|at:0.9,1.7,-1.6,0,1.35,0,30', 'person:voronova|read|at:0.7,1.6,-1.4,0,1.25,0,34', 'person:krull|idle|at:0.7,1.75,1.4,0,1.4,0,30', 'person:cook|stir|at:-1,1.6,-1.5,0,1.2,0,34', 'person:skipper|idle|at:0.8,1.6,-1.2,0.1,1.1,0,34', 'person:corporal|idle|at:-0.8,1.7,-1.4,0,1.35,0,30'], 3),
];
module.exports = P;
