/**
 * The front door on a phone, a tablet or a narrow window: the title, the film (first for a finger, which can do nothing
 * better with the page than watch it), a picture of the game, the premise, what this device can and cannot fly, a way to
 * carry the link to a computer, and two more pictures further down. Nothing of the town is fetched while it is up, nor
 * the film until it is pressed; "Try anyway" starts the game here.
 *
 * Plain markup and one stylesheet: no three.js, no game state.
 */
import { useEffect, useState } from 'react';
import { SITE_URL } from '../app/config';
import type { Visitor } from '../app/device';
import { FILM, PLAYBILL } from '../app/playbill';
import { WHO_AND_SINCE } from '../app/since';
import './landing.css';

const BASE = import.meta.env.BASE_URL;

/** Under the title, in the first screen: the game itself (61 KB). */
const HERO = { src: 'shots/01_over_dartmouth.jpg', alt: 'A herring gull glides over the river towards the painted houses, the station and the Boat Float at Dartmouth.', caption: 'The South Embankment, from the river. On Section G business.' };
/** Further down. */
const PICTURES = [
  { src: 'shots/06_the_dachshund_exchange.jpg', alt: 'The gull stands on the deck of the floating bridge in the mist, behind a courier and his dachshund.', caption: 'File 5. Comrade Coco cannot look up. She can smell lunch.' },
  { src: 'shots/05_kingswear_station.jpg', alt: 'The gull comes in over the wharf at Kingswear station: the platform, the train shed and the Royal Dart Hotel.', caption: 'Kingswear station, 1967. No ticket is required of a gull.' },
];

/** The film, still until it is pressed: the poster is all it costs. */
function Film() {
  return (
    <figure className="gb-landing-film">
      {/* No captions file: every word in it is on the picture; there is no speech. */}
      <video src={`${BASE}${FILM.tall}`} poster={`${BASE}${FILM.tallPoster}`} width={720} height={1280} controls preload="none" playsInline aria-label="The film of the game: the town, the garrison and the gull" data-film />
      <figcaption>The film of the game. {FILM.seconds} seconds, with music and no talking.</figcaption>
    </figure>
  );
}

export function Landing({ onTry, onEvent, visitor = 'desk' }: { onTry: () => void; onEvent?: (name: string) => void; visitor?: Visitor }) {
  const finger = visitor === 'finger';
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('');
  useEffect(() => {
    document.title = finger ? 'Gull Britannia: a seagull over Dartmouth, 1967' : 'Gull Britannia: best on a computer';
    return () => {
      document.title = 'Gull Britannia: a seagull stealth comedy, Dartmouth 1967';
    };
  }, [finger]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      setCopied('yes');
      onEvent?.('landing-link-copied');
    } catch {
      setCopied('no');
    }
  };
  const mail = `mailto:?subject=${encodeURIComponent('Gull Britannia, for the computer')}&body=${encodeURIComponent(`Play this on a computer: ${SITE_URL}`)}`;
  // What will and will not work here, before it is chosen (review 11, C-1).
  const tryIt = (
    <section className="gb-landing-try" aria-labelledby="gb-landing-try-h">
      <h2 id="gb-landing-try-h">{finger ? 'Fly it here, with your thumbs' : visitor === 'narrow' ? 'Or make this window wider' : 'Or try it here'}</h2>
      {finger ? (
        <>
          <p>Turn the telephone or tablet on its side. Every file can be flown on the glass, and free flight over the whole harbour: the left thumb steers, and the right has the buttons.</p>
          <p>An older telephone may draw the town slowly. It is a download of about {PLAYBILL.megabytes}&nbsp;MB.</p>
        </>
      ) : (
        <p>
          {visitor === 'narrow' ? 'This window is too narrow for the game’s instruments. Make it wider and the game opens by itself. ' : ''}The town is a download of about {PLAYBILL.megabytes}&nbsp;MB.
        </p>
      )}
      <button type="button" className={finger ? 'gb-landing-primary' : undefined} onClick={onTry} data-try-anyway>
        Try anyway
      </button>
    </section>
  );
  return (
    <div className={`gb-landing gb-landing-${visitor}`} data-landing={visitor}>
      <main className="gb-landing-page">
        <header className="gb-landing-head">
          <div className="gb-landing-stamp">Section G · Most secret</div>
          <h1>Gull Britannia</h1>
          <p className="gb-landing-tag">Dartmouth, Devon, 1967. The town is under occupation. The gulls are not.</p>
          <p className="gb-landing-tag" data-since>
            {WHO_AND_SINCE}
          </p>
        </header>
        {finger && <Film />}
        <figure className="gb-landing-hero">
          <img src={`${BASE}${HERO.src}`} alt={HERO.alt} width={960} height={540} decoding="async" fetchPriority="high" />
          <figcaption>{HERO.caption}</figcaption>
        </figure>
        <p>
          Fly over Bayard’s Cove, the Boat Float, the Lower Ferry and Kingswear station as they stood in June 1967, and sit on any roof you please.
        </p>
        <p>
          You are Operative SCRUMPY, a herring gull of the Resistance. Steal a dispatch from a guard at his tea, break up a parade, rob a submarine and see the garrison off on the last ferry. Nobody suspects a gull. That is the whole plan.
        </p>
        <p>
          There are six files, two postscripts, one more to be found, second sittings of four of them, and the whole harbour to fly over with no orders at all.
        </p>
        {finger && tryIt}
        <section className="gb-landing-send" aria-labelledby="gb-landing-send-h">
          <h2 id="gb-landing-send-h">Best on a computer: send yourself the link</h2>
          <p>
            {finger
              ? 'There the picture is larger, and it is flown with a keyboard and a mouse, a trackpad, or a controller, on a computer of the last ten years or so. A tablet with a keyboard will do too: choose “Keyboard only”.'
              : 'It is flown with a keyboard and a mouse, a trackpad, the keyboard alone, or a controller.'}
          </p>
          <p className="gb-landing-url">{SITE_URL}</p>
          <div className="gb-landing-actions">
            <button type="button" className="gb-landing-primary" onClick={() => void copy()}>
              Copy the link
            </button>
            <a className="gb-landing-button" href={mail} onClick={() => onEvent?.('landing-link-mailed')}>
              Email it to yourself
            </a>
          </div>
          <p className="gb-landing-status" role="status" aria-live="polite">
            {copied === 'yes' ? 'Copied. It is on your clipboard.' : copied === 'no' ? 'The browser would not copy it. The link is written above.' : ''}
          </p>
        </section>
        <ul className="gb-landing-pics">
          {PICTURES.map((p) => (
            <li key={p.src}>
              <figure>
                <img src={`${BASE}${p.src}`} alt={p.alt} width={960} height={540} decoding="async" />
                <figcaption>{p.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        {!finger && <Film />}
        {!finger && tryIt}
        <footer className="gb-landing-foot">
          <p>
            Free, with no adverts and no account. <a href={`${BASE}press/`}>Press page and credits</a>.
          </p>
          <p>Map data © OpenStreetMap contributors (ODbL). Terrain © Environment Agency (OGL v3). An original parody.</p>
        </footer>
      </main>
    </div>
  );
}
