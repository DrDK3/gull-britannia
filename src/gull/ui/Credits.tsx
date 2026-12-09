import { analyticsOn } from '../app/analytics';

/** Credits and licences: from the title menu, and over the river at the end of the campaign (EndOfFile). */
export function Credits() {
  return (
    <div className="gb-credits-full">
      <h2 className="gb-h">Credits and licences</h2>
      <p>Gull Britannia is an original parody. The characters, the occupation and the operations are invented. The gulls, people, props, sounds and music are made in code. The game's code is released under the MIT licence.</p>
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
      </ul>
      <p className="gb-fine">Built with three.js, React and Vite. Sources, and what was changed for 1967, are in SOURCES.md in the repository.</p>
      <Privacy />
    </div>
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
