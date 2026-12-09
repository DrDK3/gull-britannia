/**
 * The front door on a phone or a narrow window: the title, a picture of the game under it, the premise, a way to carry
 * the link to a computer, and two more pictures further down (the same three as before: the first has moved up).
 * Nothing of the town is fetched while it is up; "Try anyway" starts the game here all the same.
 *
 * Plain markup and one stylesheet: no three.js, no game state.
 */
import { useEffect, useState } from 'react';
import { SITE_URL } from '../app/config';
import './landing.css';

const BASE = import.meta.env.BASE_URL;

/** Under the title, in the first screen: the game itself (61 KB). */
const HERO = { src: 'shots/01_over_dartmouth.jpg', alt: 'A herring gull glides over the river towards the painted houses of Dartmouth.', caption: 'File 1. Over the river, on Section G business.' };
/** Further down. */
const PICTURES = [
  { src: 'shots/06_the_dachshund_exchange.jpg', alt: 'The gull rides the floating bridge across the Dart, past a soldier and a dachshund.', caption: 'File 5. The dachshund cannot look up. He can smell lunch.' },
  { src: 'shots/08_the_intercept.jpg', alt: 'An intercepted deck log, typed in carbon: "21.24 No bird (second occasion)."', caption: 'Afterwards, the other side files its paperwork.' },
];

export function Landing({ onTry, onEvent }: { onTry: () => void; onEvent?: (name: string) => void }) {
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('');
  useEffect(() => {
    document.title = 'Gull Britannia: best on a computer';
    return () => {
      document.title = 'Gull Britannia: a seagull stealth comedy, Dartmouth 1967';
    };
  }, []);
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
  return (
    <div className="gb-landing" data-landing>
      <main className="gb-landing-page">
        <header className="gb-landing-head">
          <div className="gb-landing-stamp">Section G · Most secret</div>
          <h1>Gull Britannia</h1>
          <p className="gb-landing-tag">Dartmouth, Devon, 1967. The town is under occupation. The gulls are not.</p>
        </header>
        <figure className="gb-landing-hero">
          <img src={`${BASE}${HERO.src}`} alt={HERO.alt} width={960} height={540} decoding="async" fetchPriority="high" />
          <figcaption>{HERO.caption}</figcaption>
        </figure>
        <p>
          You are Operative SCRUMPY, a herring gull of the Resistance. Over six files you steal a dispatch from a guard at his tea, break up a parade, rob a submarine and see the garrison off on the last ferry. Nobody suspects a gull. That is the whole plan.
        </p>
        <section className="gb-landing-send" aria-labelledby="gb-landing-send-h">
          <h2 id="gb-landing-send-h">Best on a computer: send yourself the link</h2>
          <p>The game is flown with a keyboard and a mouse, or a controller, and it draws a whole town in three dimensions. A phone has neither the keys nor, usually, the graphics for it.</p>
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
        <section className="gb-landing-try" aria-labelledby="gb-landing-try-h">
          <h2 id="gb-landing-try-h">Or try it here</h2>
          <p>It may be slow, and some of it needs keys you do not have. The town is a download of about 4&nbsp;MB.</p>
          <button type="button" onClick={onTry} data-try-anyway>
            Try anyway
          </button>
        </section>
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
