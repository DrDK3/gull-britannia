import { DEG } from '../math/angles';
import { knToMs } from '../units';
import { composeEnvironment } from './environment';
import { DEFAULT_TIDAL_STREAM, NO_CURRENT, dartStream, tidalStream, uniformCurrent } from './current';
import { manualTide, memoTide, parseTideSnapshot, snapshotTide } from './tide';
import { GUST_PRESETS, WindField, scriptedShiftBase, uniformBase } from './wind';
import { gustsFromSnapshot, metOfficeBase, metOfficeInfo, parseMetOfficeSnapshot } from './weather';
import { modelSky, presetSky, SKY_PRESETS } from './sky';
import { TerrainWind } from './terrainWind';
import { DepthWeight, STREAM_ANOMALIES } from './streamAnomalies';
export const DEFAULT_CONDITIONS = {
    startTime: '2026-07-15T13:00:00Z',
    weather: { source: 'manual', twsKn: 10, twdDeg: 225 },
    gusts: { preset: 'steady', seed: 1 },
    current: { mode: 'none' },
};
/** Mean water level (m above chart datum) used with the River Dart data when no tide is set (E). */
export const MEAN_LEVEL_CD = 2.7;
export function buildConditions(c, geo) {
    const startEpochMs = Date.parse(c.startTime);
    if (Number.isNaN(startEpochMs))
        throw new Error(`conditions: bad start time "${c.startTime}"`);
    let base;
    let weather;
    let dataGusts;
    let sky;
    const skyChoice = c.sky ?? (c.weather.source === 'metoffice' ? { source: 'data' } : { source: 'preset', preset: 'clear' });
    if (skyChoice.source === 'preset') {
        if (!(skyChoice.preset in SKY_PRESETS))
            throw new Error(`conditions: unknown sky preset "${skyChoice.preset}"`);
        sky = presetSky(skyChoice.preset);
    }
    else if (skyChoice.source === 'forecast') {
        const snap = parseMetOfficeSnapshot(skyChoice.snapshot);
        sky = snap.model.sky?.length ? modelSky(snap.model.sky, startEpochMs, 'Sky: Met Office UKV forecast (live, today’s sky)') : presetSky('fair');
    }
    if (c.weather.source === 'manual') {
        const sh = c.weather.shift;
        base = sh ? scriptedShiftBase(knToMs(c.weather.twsKn), c.weather.twdDeg * DEG, sh) : uniformBase(knToMs(c.weather.twsKn), c.weather.twdDeg * DEG);
        weather = {
            kind: 'manual',
            label: `Manual: ${c.weather.twsKn} kn from ${Math.round(c.weather.twdDeg)}°${sh ? `, shifting ${Math.abs(sh.deg)}° ${sh.deg > 0 ? 'right (veering)' : 'left (backing)'} at ${sh.atS} s` : ''}`,
            notes: ['Scenario setting, not measured.', ...(sh ? ['A scripted shift for an exercise: not a forecast.'] : [])],
        };
    }
    else {
        const snap = parseMetOfficeSnapshot(c.weather.snapshot);
        base = metOfficeBase(snap, startEpochMs);
        if (!sky && snap.model.sky?.length)
            sky = modelSky(snap.model.sky, startEpochMs, `Sky: Met Office UKV forecast (${c.weather.replay ? 'replay' : 'live'})`);
        dataGusts = gustsFromSnapshot(snap, c.gusts.seed);
        weather = metOfficeInfo(snap, c.weather.replay ? 'replay' : 'model', c.gusts.preset === 'from-data' ? dataGusts.notes : []);
    }
    const preset = c.gusts.preset === 'from-data' ? (dataGusts?.gusts ?? GUST_PRESETS.moderate) : GUST_PRESETS[c.gusts.preset];
    const gusts = { ...preset, ...c.gusts.overrides, seed: c.gusts.seed };
    if (c.gusts.preset !== 'steady')
        weather.notes = [...weather.notes, 'Gusts and shifts: seeded statistical model (estimated parameters).'];
    const wind = new WindField(base, gusts, { n: 0, e: 0, radius: 2500 });
    let tide;
    if (c.tide?.mode === 'manual')
        tide = manualTide(Date.parse(c.tide.hwTime), c.tide.hwHeightM, c.tide.lwHeightM);
    else if (c.tide?.mode === 'snapshot')
        tide = snapshotTide(parseTideSnapshot(c.tide.snapshot), { useGauge: c.tide.useGauge });
    if (tide)
        tide = memoTide(tide);
    let current = NO_CURRENT;
    if (c.current.mode === 'uniform')
        current = uniformCurrent(c.current.setDeg, c.current.rateKn);
    else if (c.current.mode === 'tidal') {
        if (!tide)
            throw new Error('conditions: a tidal stream needs a tide source');
        current = tidalStream(tide, { ...DEFAULT_TIDAL_STREAM, ...c.current.stream });
    }
    else if (c.current.mode === 'dart') {
        if (!tide)
            throw new Error('conditions: a tidal stream needs a tide source');
        if (!geo)
            throw new Error('conditions: the channel-following stream needs the River Dart data');
        // Local departures (src/sim/env/streamAnomalies.ts): deep water faster, Start Bay's coastal stream, northerlies.
        const ent = STREAM_ANOMALIES.entrance;
        current = dartStream(tide, geo, { ...DEFAULT_TIDAL_STREAM, ...c.current.stream }, {
            depthWeight: geo.bedElevation && geo.domain ? new DepthWeight(geo.bedElevation.bind(geo), geo.domain) : undefined,
            offshore: true,
            windAt: (ms) => {
                const b = base.at(ent.n, ent.e, (ms - startEpochMs) / 1000);
                return { fromDir: b.fromDir, speed: b.speed };
            },
        });
    }
    sky ??= presetSky('fair');
    const datum = geo ? { cdBelowOdn: geo.cdBelowOdn, meanLevelCd: MEAN_LEVEL_CD } : undefined;
    const terrain = geo?.bedElevation && geo.inDomain ? { bedElevation: geo.bedElevation.bind(geo), inDomain: geo.inDomain.bind(geo) } : undefined;
    // The land shapes the wind (shelter, valley steering) where the River Dart data covers it; a run can opt out.
    const terrainWind = geo?.bedElevation && geo.domain && c.landEffects !== false
        ? new TerrainWind({ bedElevation: geo.bedElevation.bind(geo), domain: geo.domain, axis: (n, e) => geo.streamPattern(n, e).tidal })
        : undefined;
    if (terrainWind)
        weather.notes = [...weather.notes, 'Shaped by the land: shelter in the lee of the hills and the valley turning the wind along the river (estimated, docs/PHYSICS.md).'];
    const env = composeEnvironment({ wind, weather, current, tide, startEpochMs, datum, sky, terrain, terrainWind });
    return { env, weather, tide, current, gusts, sky };
}
