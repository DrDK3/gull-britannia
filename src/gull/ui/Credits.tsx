import { analyticsOn } from '../app/analytics';
import { OWNER } from '../app/ownership';

const BASE = import.meta.env.BASE_URL;

/** Credits and licences: from the title menu, and over the river at the end of the campaign (EndOfFile). */
export function Credits() {
  return (
    <div className="gb-credits-full">
      <h2 className="gb-h">Credits and licences</h2>
      <Ownership />
      <p>Gull Britannia is an original parody. The characters, the occupation and the operations are invented. The gulls, people, props and sound effects are made in code.</p>
      <p>
        The scenery is the River Dart from{' '}
        <a href="https://drdk3.github.io/SailSim/" target="_blank" rel="noreferrer">
          SailSim
        </a>
        , built from open data and taken back to 1967:
      </p>
      <ul>
        <li>
          Map data ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>{' '}
          contributors, Open Database Licence (ODbL) 1.0, via Overture Maps Foundation; Microsoft ML Building Footprints, ODbL.
        </li>
        <li>Terrain © Environment Agency copyright and/or database right 2015. All rights reserved. Open Government Licence v3.0, via Tilezen terrain tiles.</li>
        <li>Contains modified Copernicus Sentinel data 2025.</li>
        <li>Mother’s handwriting: Cedarville Cursive by Kimberly Geswein, © 2010, SIL Open Font License 1.1.</li>
        <li>The typewriter: Courier Prime by Alan Dague-Greene for Quote-Unquote Apps, © 2015 The Courier Prime Project Authors, SIL Open Font License 1.1.</li>
        {/* handoff: (swatch, D511) one line for the photographed surfaces, kept last in the list and apart from the music's. */}
        <li>The ground and the leaves, as photographed: Poly Haven and ambientCG, both CC0 1.0. They ask for no thanks. They are thanked.</li>
      </ul>
      <h3 className="gb-h">Music and sound</h3>
      {/* handoff: (overture) the recorded score's sets, by their titles as the ledger has them (src/gull/app/sound/ledger.ts). */}
      <p>All the music was written for this game, and no tune in it is anybody else’s. The players are recordings, note by note, given to the public domain by the people who made them (CC0 1.0). The bandstand and the wirelesses have some instruments made in code as well.</p>
      <ul data-credits-music>
        <li>Strings, winds, brass and an upright piano: Versilian Studios Chamber Orchestra 2, Community Edition, recorded by Sam Gossner and Simon Dalzell.</li>
        <li>Harp, vibraphone, grand piano, harpsichord, timpani, tenor saxophone and much that is struck: Versilian Community Sample Library, by Versilian Studios and its contributors.</li>
        <li>Drums: Virtuosity Drums, by Versilian Studios and Virtuosity Musical Instruments, played by Austin McMahon.</li>
        <li>Brushes: Swirly Drums, by Karoryfer Lecolds.</li>
        <li>Double bass: Meatbass, by Karoryfer Lecolds, played by Drogomir Smolken, recorded by Ludwik Zamenhof.</li>
        <li>Electric bass: Pastabass, by Karoryfer Lecolds.</li>
        <li>Electric guitar: Black And Green Guitars, by Karoryfer Lecolds, recorded by Brian Wood.</li>
        <li>Alto saxophone: Weresax, by Karoryfer Lecolds.</li>
      </ul>
      <p data-credits-sound>
        The sounds are made in code. Section G’s desk has some real things on it, given away in the same manner (CC0 1.0): the typewriter is from Typewriter sounds, by Cassie-OrbitGames; the paper and the camera are from 202 More Sound Effects, by OwlishMedia.
      </p>
      <p className="gb-fine">Built with three.js, React and Vite. Sources, and what was changed for 1967, are in SOURCES.md in the repository.</p>
      <Privacy />
    </div>
  );
}

/**
 * (O-81) Whose the game is, and what anyone may do with it. The owner: "protect me as the designer and owner of the
 * game with an open-source license". The name, the address and the licence are app/ownership.ts's; the licence and
 * other people's notices go out with the game as text files beside the page.
 */
export function Ownership() {
  return (
    <section className="gb-owner" aria-labelledby="gb-owner-h" data-owner={OWNER.name}>
      <h3 className="gb-h" id="gb-owner-h">
        Designer and owner
      </h3>
      <p>
        Gull Britannia was designed by {OWNER.name}, who owns it. © {OWNER.year} {OWNER.name}, <a href={`mailto:${OWNER.email}`}>{OWNER.email}</a>.
      </p>
      <p>
        It is free and open source, under the {OWNER.licence} licence. Anyone may play it, copy it, change it and share it, provided the copyright line above and the licence go with every copy and with any substantial part of one. It comes as it is, with no warranty of any kind.
      </p>
      <p className="gb-fine">
        <a href={`${BASE}${OWNER.licenceFile}`} target="_blank" rel="noreferrer">
          The licence in full
        </a>
        .{' '}
        <a href={OWNER.source} target="_blank" rel="noreferrer">
          The source code
        </a>
        .{' '}
        <a href={`${BASE}${OWNER.noticesFile}`} target="_blank" rel="noreferrer">
          Other people’s work in the game, and their licences
        </a>
        .
      </p>
    </section>
  );
}

/**
 * The privacy note. What it says follows the build: whether counting is on (config.ts) is read here, so the note is
 * never out of step with what the page does.
 */
export function Privacy() {
  const counting = analyticsOn();
  return (
    <section className="gb-privacy" aria-labelledby="gb-privacy-h">
      <h3 className="gb-h" id="gb-privacy-h">
        Privacy
      </h3>
      <p>Your progress, settings and Form 7G are kept in your own browser, and nowhere else. The game sets no cookies, asks for no account and has no adverts. Its fonts and sounds come with it: nothing is fetched from anyone else.</p>
      {counting ? (
        <p data-privacy="counting">
          To learn whether people finish File 1, this copy counts visits and a few moments of play (a file started or finished, with its grade and time; a card saved) with GoatCounter. No cookie is set and no identifier is stored, so nothing can tie one count to another or to you, and there is nothing to consent to. If your browser asks not to be tracked, nothing is counted.
        </p>
      ) : (
        <p data-privacy="none">This copy counts nothing and sends nothing about you anywhere.</p>
      )}
    </section>
  );
}
