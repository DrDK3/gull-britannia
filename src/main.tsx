import { StrictMode } from 'react';
import * as THREE from 'three';
import { createRoot } from 'react-dom/client';
import { track, trackPageView } from './gull/app/analytics';
import { watchGame } from './gull/app/analyticsWatch';
import { GOATCOUNTER_CODE } from './gull/app/config';
import { frontDoor, readDevice, rememberTried, visitorOf, watchDevice, type DeviceInfo } from './gull/app/device';
import { GullGame } from './gull/app/game';
import { App } from './gull/ui/App';
import { Landing } from './gull/ui/Landing';
import './gull/ui/gull.css';

const root = createRoot(document.getElementById('root')!);

/** The game itself: nothing under geo/ is fetched before this runs (App attaches the game, and the game loads the town). */
function startGame(): void {
  const game = new GullGame();
  // Test and debugging hooks (types in src/gull/app/hooks.d.ts).
  window.__gull = { game, THREE };
  // Counting is off unless the owner set a GoatCounter code (config.ts): then nothing watches the game at all.
  if (GOATCOUNTER_CODE) watchGame(game);
  root.render(
    <StrictMode>
      <App game={game} />
    </StrictMode>,
  );
}

// handoff: (sound) `?soundboard`: every sound on its own, none of the town loaded (src/gull/app/sound/board.tsx).
if (new URLSearchParams(location.search).has('soundboard')) {
  void import('./gull/app/sound/board').then((b) => b.mountBoard(root));
} else if (frontDoor(readDevice()) === 'landing') {
  trackPageView();
  // A phone, or a window too narrow for the game, is shown the landing page first (device.ts).
  track('mobile-landing');
  let stop = () => {};
  const goIn = () => {
    stop();
    startGame();
  };
  const show = (d: DeviceInfo) =>
    root.render(
      <StrictMode>
        <Landing
          visitor={visitorOf(d)}
          onEvent={(name) => track(name)}
          onTry={() => {
            track('try-anyway');
            rememberTried();
            goIn();
          }}
        />
      </StrictMode>,
    );
  // Asked again when the window is resized or turned (review 11, C-15): a narrow window made wider is let in.
  stop = watchDevice((d) => (frontDoor(d) === 'game' ? goIn() : show(d)));
  show(readDevice());
} else {
  trackPageView();
  startGame();
}
