// Other people's work in the published game, and the licences it comes under, as one text file that goes out
// beside the page (public/THIRD-PARTY-NOTICES.txt; the credits link to it).
//
//   node tools/notices.cjs          writes the file
//   node tools/notices.cjs --check  exits 1 if the file is not what this would write
//
// Why: the libraries' and the fonts' licences ask that their copyright line and their licence go with every copy,
// and the built scripts carry neither (the build takes comments out). The game's own licence is public/LICENSE.txt.
// tests/gull/ownership.test.ts fails when a library's version or licence has changed and this has not been run.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const OUT = path.join(root, 'public', 'THIRD-PARTY-NOTICES.txt');
const RULE = '='.repeat(78);

/** What is built into the scripts (package.json's dependencies, and what React brings with it). */
const LIBRARIES = ['three', 'react', 'react-dom', 'scheduler'];
/** The fonts that go out with the game, each with its licence kept beside it. */
const FONTS = [
  { name: 'Cedarville Cursive (Mother’s handwriting)', file: 'src/gull/ui/fonts/OFL-Cedarville-Cursive.txt' },
  { name: 'Courier Prime (the typewriter)', file: 'src/gull/ui/fonts/OFL-Courier-Prime.txt' },
];

/** The recorded notes of the band and the few recordings in the effects (src/gull/app/sound/ledger.ts), each set with its licence as published with it. */
const RECORDINGS = [
  { name: 'Virtuosity Drums, by Versilian Studios and Virtuosity Musical Instruments; played by Austin McMahon (CC0 1.0): music/kit.wav and the recorded score', file: 'public/music/licences/virtuosity-drums.txt' },
  { name: 'Black And Green Guitars, by Karoryfer Lecolds; recorded by Brian Wood (CC0 1.0): music/guitar.wav and the recorded score', file: 'public/music/licences/black-and-green-guitars.txt' },
  { name: 'Pastabass, by Karoryfer Lecolds (CC0 1.0): music/bass.wav and the recorded score', file: 'public/music/licences/pastabass.txt' },
  { name: 'Versilian Studios Chamber Orchestra 2, Community Edition; recorded by Sam Gossner and Simon Dalzell (CC0 1.0): music/trumpet.wav, trombone.wav and the recorded score', file: 'public/music/licences/vsco-2-ce.txt' },
  { name: 'Versilian Community Sample Library, by Versilian Studios and its contributors (CC0 1.0): the recorded score', file: 'public/music/licences/vcsl.txt' },
  { name: 'Swirly Drums, by Karoryfer Lecolds (CC0 1.0): the recorded score', file: 'public/music/licences/swirly-drums.txt' },
  { name: 'Meatbass, by Karoryfer Lecolds; played by Drogomir Smolken, recorded by Ludwik Zamenhof (CC0 1.0): the recorded score', file: 'public/music/licences/meatbass.txt' },
  { name: 'Weresax, by Karoryfer Lecolds (CC0 1.0): the recorded score', file: 'public/music/licences/weresax.txt' },
  { name: 'Typewriter sounds, by Cassie-OrbitGames (CC0 1.0): sound/keys.wav', file: 'public/sound/licences/typewriter-sounds.txt' },
  { name: '202 More Sound Effects, by OwlishMedia (CC0 1.0): sound/paper.wav', file: 'public/sound/licences/202-more-sound-effects.txt' },
];

/** The photographed surfaces (swatch, D511): CC0 asks for no notice, and the game gives one. */
const PHOTOS = path.join(root, 'src/render/photo/ledger.json');

function photographs() {
  const { libraries, licence, assets } = JSON.parse(fs.readFileSync(PHOTOS, 'utf8'));
  return [
    `${RULE}\nPhotographed surfaces of the ground and the leaves (${licence.name})\n${RULE}`,
    `They ask for nothing in return. The dedication: ${licence.text}`,
    ...libraries.map((l) =>
      [`From ${l.name}, ${l.address}:`, ...assets.filter((a) => a.library === l.name).map((a) => `  ${a.title} (${a.id})${a.authors.length ? `, by ${a.authors.join(', ')}` : ''}: ${a.page}`)].join('\n'),
    ),
  ].join('\n\n');
}

const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim();

function licenceOf(lib) {
  const dir = path.join(root, 'node_modules', lib);
  const name = fs.readdirSync(dir).find((f) => /^licen[cs]e(\.md|\.txt)?$/i.test(f));
  if (!name) throw new Error(`no licence file in node_modules/${lib}`);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  return { title: `${pkg.name} ${pkg.version} (${pkg.license})`, body: text(path.join(dir, name)) };
}

function build() {
  const owner = text(path.join(root, 'LICENSE')).split('\n')[2];
  const parts = [
    [
      'GULL BRITANNIA: OTHER PEOPLE’S WORK IN THIS COPY, AND ITS LICENCES',
      '',
      `The game itself: ${owner}, under the MIT licence (LICENSE.txt, beside this file).`,
      'What follows is not the owner’s and is not covered by that licence. Each keeps its own.',
      '',
      'The River Dart’s data (the files in geo/) is described in geo/LICENSE.md:',
      '  Map data © OpenStreetMap contributors, Open Database Licence 1.0, via Overture Maps Foundation;',
      '  Microsoft ML Building Footprints, ODbL.',
      '  Terrain © Environment Agency copyright and/or database right 2015. All rights reserved.',
      '  Open Government Licence v3.0, via Tilezen terrain tiles.',
      '  Contains modified Copernicus Sentinel data 2025.',
    ].join('\n'),
  ];
  for (const lib of LIBRARIES) {
    const l = licenceOf(lib);
    parts.push(`${RULE}\n${l.title}\n${RULE}\n\n${l.body}`);
  }
  for (const f of FONTS) parts.push(`${RULE}\n${f.name}\n${RULE}\n\n${text(path.join(root, f.file))}`);
  for (const f of RECORDINGS) parts.push(`${RULE}\n${f.name}\n${RULE}\n\n${text(path.join(root, f.file))}`);
  parts.push(photographs());
  return parts.join('\n\n\n') + '\n';
}

module.exports = { build, OUT };

if (require.main === module) {
  const want = build();
  if (process.argv.includes('--check')) {
    const have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (have !== want) {
      console.error('public/THIRD-PARTY-NOTICES.txt is out of date: run node tools/notices.cjs');
      process.exit(1);
    }
    console.log('public/THIRD-PARTY-NOTICES.txt is up to date.');
  } else {
    fs.writeFileSync(OUT, want);
    console.log(`Written ${path.relative(root, OUT)} (${want.length} characters).`);
  }
}
