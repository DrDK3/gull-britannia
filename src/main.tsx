import { StrictMode } from 'react';
import * as THREE from 'three';
import { createRoot } from 'react-dom/client';
import { frontDoor, readDevice, rememberTried } from './gull/app/device';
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
  root.render(
    <StrictMode>
      <App game={game} />
    </StrictMode>,
  );
}

// A phone, or a window too narrow for the game, is shown the landing page first (device.ts).
if (frontDoor(readDevice()) === 'landing') {
  root.render(
    <StrictMode>
      <Landing
        onTry={() => {
          rememberTried();
          startGame();
        }}
      />
    </StrictMode>,
  );
} else {
  startGame();
}
