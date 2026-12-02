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
      </ul>
      <p className="gb-fine">Built with three.js, React and Vite. Sources, and what was changed for 1967, are in SOURCES.md in the repository.</p>
    </div>
  );
}
