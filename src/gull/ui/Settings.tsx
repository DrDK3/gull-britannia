import { useRef, useState, type KeyboardEvent } from 'react';
import { PRESET_LABELS, type GraphicsPreset } from '../../render/graphics';
import type { GameState, GullGame } from '../app/game';
import type { Settings as S, SubtitleBg } from '../app/settings';
import type { Listening } from '../app/sound/stage/ear';
import type { FlightStyle } from '../game/gull';
import { CAMERA_LABEL, GULL_CAMERAS } from '../view/gullScene';
import { Keys } from './keys';
import { Remap } from './Remap';

export const SETTINGS_TABS = [
  ['controls', 'Controls'],
  ['camera', 'Camera and comfort'],
  ['display', 'Display'],
  ['sound', 'Sound'],
  ['access', 'Accessibility'],
  ['assists', 'Assists'],
] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number][0];

/** The tab last open, for the rest of the visit (title and pause menu alike). */
let lastTab: SettingsTab = 'controls';

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** The two ways to fly, as Section G's stores issue them. */
/** (soundstage, D495) How the player listens. */
const LISTENING: [Listening, string, string][] = [
  ['speakers', 'Speakers', 'left and right, as before; what is behind you is duller, what is overhead is brighter'],
  ['headphones', 'Headphones', 'all round you, above and behind. Meant for both ears'],
  ['one', 'One ear', 'everything in both sides, and nothing lost to the side you are not using'],
];

export const FLIGHT_NAMES: [FlightStyle, string, string][] = [
  ['steady', 'Standard issue', 'the gull keeps its own height and pace; you steer'],
  ['natural', 'As nature intended', 'every wingbeat is yours, and so is every stall'],
];

const SUBTITLE_BG: [SubtitleBg, string][] = [
  ['plate', 'Dark plate'],
  ['opaque', 'Solid black'],
  ['paper', 'Paper (dark text)'],
];

/**
 * Settings in grouped tabs: Controls (the remapping screen, hold or toggle), Camera and comfort, Display, Sound,
 * Accessibility, Assists. The same on the title screen and in the pause menu (where the camera can be chosen too).
 * Tabs follow the ARIA pattern: arrow keys move between them, Tab goes into the page.
 */
export function SettingsTabs({ game, st, inPause = false, top = false }: { game: GullGame; st: GameState; inPause?: boolean; top?: boolean }) {
  const [tab, setTab] = useState<SettingsTab>(lastTab);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const choose = (t: SettingsTab, focus = false) => {
    lastTab = t;
    setTab(t);
    if (focus) tabs.current[SETTINGS_TABS.findIndex(([id]) => id === t)]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    const i = SETTINGS_TABS.findIndex(([id]) => id === tab);
    const n = SETTINGS_TABS.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(SETTINGS_TABS[to]![0], true);
  };
  const s = st.settings;
  const set = (p: Partial<S>) => game.updateSettings(p);
  return (
    <div className="gb-settings" data-tab={tab}>
      {top ? <h2 className="gb-h">Settings</h2> : <h3 className="gb-h">Settings</h3>}
      <div className="gb-tabs gb-settings-tabs" role="tablist" aria-label="Settings" onKeyDown={onKey}>
        {SETTINGS_TABS.map(([id, name], i) => (
          <button
            key={id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            role="tab"
            id={`gb-stab-${id}`}
            aria-selected={tab === id}
            aria-controls="gb-stabpanel"
            tabIndex={tab === id ? 0 : -1}
            className={tab === id ? 'on' : ''}
            onClick={() => choose(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="gb-tabpanel" id="gb-stabpanel" role="tabpanel" aria-labelledby={`gb-stab-${tab}`}>
        {tab === 'controls' && (
          <>
            {/* (glass) With nothing but a thumb there is no mouse to set, no brake to toggle and no key to change. */}
            {!st.thumbsOnly && (
              <label>
                Mouse sensitivity <input type="range" min={0.5} max={6} step={0.1} value={s.sensitivity} aria-valuetext={s.sensitivity.toFixed(1)} onChange={(e) => set({ sensitivity: +e.target.value })} />
              </label>
            )}
            <label className="gb-check">
              <input type="checkbox" checked={s.invertY} onChange={(e) => set({ invertY: e.target.checked })} /> Invert the view up and down
            </label>
            <fieldset className="gb-hold">
              <legend>Hold or toggle</legend>
              {(st.thumbsOnly ? (['scout'] as const) : (['scout', 'back'] as const)).map((id) => (
                <label className="gb-check" key={id}>
                  <input type="checkbox" checked={!!game.input.toggle[id]} data-toggle={id} onChange={(e) => game.setToggle(id, e.target.checked)} /> {id === 'scout' ? 'Scout' : 'Brake'}: press once to start, again to stop (instead of holding)
                </label>
              ))}
            </fieldset>
            {!st.thumbsOnly && <Remap game={game} rev={st.bindingsRev} />}
          </>
        )}
        {tab === 'camera' && (
          <>
            {inPause && (
              <div className="gb-row" role="group" aria-label="Camera">
                {GULL_CAMERAS.map((c) => (
                  <button key={c} className={st.camera === c ? 'on' : ''} aria-pressed={st.camera === c} onClick={() => game.setCamera(c)}>
                    {CAMERA_LABEL[c]}
                  </button>
                ))}
              </div>
            )}
            <label>
              Field of view {s.fov}° <input type="range" min={55} max={95} step={1} value={s.fov} aria-valuetext={`${s.fov} degrees`} onChange={(e) => set({ fov: +e.target.value })} />
            </label>
            <label>
              Camera lean with the bank {s.reducedMotion ? 'off' : pct(s.cameraLean)}
              <input type="range" min={0} max={1} step={0.05} value={s.cameraLean} disabled={s.reducedMotion} aria-valuetext={s.cameraLean === 0 || s.reducedMotion ? 'off' : pct(s.cameraLean)} onChange={(e) => set({ cameraLean: +e.target.value })} />
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.reducedMotion} onChange={(e) => set({ reducedMotion: e.target.checked })} /> Reduced motion (no camera lean, bob or shake)
            </label>
          </>
        )}
        {tab === 'display' && (
          <>
            <label>
              Graphics
              <select value={st.graphics} onChange={(e) => game.setGraphicsPreset(e.target.value as GraphicsPreset)}>
                {st.graphics === 'custom' && <option value="custom">Custom</option>}
                {(['performance', 'balanced', 'ultra'] as const).map((p) => (
                  <option key={p} value={p}>
                    {PRESET_LABELS[p]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              HUD size {pct(s.hudScale)} <input type="range" min={1} max={1.5} step={0.05} value={s.hudScale} aria-valuetext={pct(s.hudScale)} onChange={(e) => set({ hudScale: +e.target.value })} />
            </label>
            {/* (The glass has room for the quiet one alone: Hud.tsx.) */}
            {!st.thumbsOnly && (
              <label className="gb-check">
                <input type="checkbox" checked={s.fullHud} data-setting="fullHud" onChange={(e) => set({ fullHud: e.target.checked })} />{' '}
                <span>
                  <Keys text="Full HUD: every plate, all the time (off: the order in hand, and all of them on {orders})" label={game.label} />
                </span>
              </label>
            )}
            <label className="gb-check">
              <input type="checkbox" checked={s.dropMarker} onChange={(e) => set({ dropMarker: e.target.checked })} /> Drop marker
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.periodColour} onChange={(e) => set({ periodColour: e.target.checked })} /> Period colour (the look of 1967 colour film)
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.ordersPin} onChange={(e) => set({ ordersPin: e.target.checked })} /> Orders of the day: in free flight, show the nearest one and the way to it (off: they can still be done)
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.surveyPin} onChange={(e) => set({ surveyPin: e.target.checked })} /> Survey pin: in free flight, show the way to the nearest station (off: find them yourself)
            </label>
          </>
        )}
        {tab === 'sound' && (
          <>
            <label>
              Master volume <input type="range" min={0} max={1} step={0.05} value={s.master} aria-valuetext={pct(s.master)} onChange={(e) => set({ master: +e.target.value })} />
            </label>
            <label>
              Music <input type="range" min={0} max={1} step={0.05} value={s.music} aria-valuetext={pct(s.music)} onChange={(e) => set({ music: +e.target.value })} />
            </label>
            <label>
              Effects <input type="range" min={0} max={1} step={0.05} value={s.effects} aria-valuetext={pct(s.effects)} onChange={(e) => set({ effects: +e.target.value })} />
            </label>
            <fieldset>
              <legend>Listening on</legend>
              {LISTENING.map(([v, name, what]) => (
                <label className="gb-check" key={v}>
                  <input type="radio" name="gb-listening" value={v} checked={s.listening === v} onChange={() => set({ listening: v })} /> {name}: {what}
                </label>
              ))}
            </fieldset>
            <label className="gb-check">
              <input type="checkbox" checked={s.evenSound} onChange={(e) => set({ evenSound: e.target.checked })} /> Even sound: loud things less loud and quiet ones less quiet, for a small speaker or a late hour
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.muted} onChange={(e) => set({ muted: e.target.checked })} /> Mute all sound (the volumes above are kept)
            </label>
          </>
        )}
        {tab === 'access' && (
          <>
            <label>
              Text size {pct(s.textScale)} <input type="range" min={1} max={1.5} step={0.05} value={s.textScale} aria-valuetext={pct(s.textScale)} onChange={(e) => set({ textScale: +e.target.value })} />
            </label>
            <label>
              Subtitle size {pct(s.subtitleSize)} <input type="range" min={1} max={1.75} step={0.05} value={s.subtitleSize} aria-valuetext={pct(s.subtitleSize)} onChange={(e) => set({ subtitleSize: +e.target.value })} />
            </label>
            <label>
              Subtitle background
              <select value={s.subtitleBg} onChange={(e) => set({ subtitleBg: e.target.value as SubtitleBg })}>
                {SUBTITLE_BG.map(([v, name]) => (
                  <option key={v} value={v}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <div className={`gb-subtitle-sample gb-sub-${s.subtitleBg}`} style={{ fontSize: `${s.subtitleSize}em` }}>
              <b>Mother:</b> Subtitles look like this. Do read them.
            </div>
            <label className="gb-check">
              <input type="checkbox" checked={s.reducedMotion} onChange={(e) => set({ reducedMotion: e.target.checked })} /> Reduced motion
            </label>
            {/* handoff: (sound) sound captions: what is heard, said in the feed ("[Train horn]"). */}
            <label className="gb-check">
              <input type="checkbox" checked={s.soundCaptions} onChange={(e) => set({ soundCaptions: e.target.checked })} /> Sound captions (what you hear, written in the feed)
            </label>
          </>
        )}
        {tab === 'assists' && (
          <>
            <p className="gb-fine">Assists make the flying easier. None of them lowers your grade.</p>
            <fieldset>
              <legend>Flying</legend>
              {FLIGHT_NAMES.map(([v, name, what]) => (
                <label key={v} className="gb-check">
                  <input type="radio" name="gb-flight" value={v} checked={s.flight === v} onChange={() => set({ flight: v })} /> {name}: {what}
                </label>
              ))}
            </fieldset>
            <label>
              Game speed {pct(s.gameSpeed)} <input type="range" min={0.7} max={1} step={0.05} value={s.gameSpeed} aria-valuetext={pct(s.gameSpeed)} onChange={(e) => set({ gameSpeed: +e.target.value })} />
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.autoLand} onChange={(e) => set({ autoLand: e.target.checked })} /> Auto-land: brake near a ledge or roof and the gull lands on it
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.stickyScout} onChange={(e) => set({ stickyScout: e.target.checked })} /> Sticky scout: the view holds on the person you are scouting
            </label>
            {/* handoff: (closeup) the first-person bill, shown unless asked. */}
            <label className="gb-check">
              <input type="checkbox" checked={s.showBill} onChange={(e) => set({ showBill: e.target.checked })} /> Show the bill in the first-person view
            </label>
            <label className="gb-check">
              <input type="checkbox" checked={s.unlockAll} onChange={(e) => set({ unlockAll: e.target.checked })} /> Unlock all operations
            </label>
          </>
        )}
      </div>
    </div>
  );
}
