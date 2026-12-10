"""Round "solids": writes tools/solids/steps.json, the shots of docs/screenshots/solids/ (node tools/shoot.cjs).

The helpers of tools/frontdoor/q.json's first step, and three of this round's own:
  S.on(e, n, te, tn)      stand on whatever is drawn highest at (e, n) (the scenery's solids too), facing (te, tn)
  S.boat(t, x, z)         a point x m to starboard and z m aft of a moored thing's middle (the shapes' frame)
  S.walk(s)               walk forward for s seconds of game time (the frozen game stepped with the key held)

    python3 tools/solids/make-steps.py && node tools/shoot.cjs http://127.0.0.1:4236/ docs/screenshots/solids/perf tools/solids/steps.json
"""
import json
import os

here = os.path.dirname(os.path.abspath(__file__))
q = json.load(open(os.path.join(here, '..', 'frontdoor', 'q.json')))
helper = q[0]['eval']
extra = r""" on(e, n, te, tn) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const top = w.supportUnder({ e, n, h: 80 }, 0.3).h; m.gull.spawn({ e, n, h: top + 0.32 }, yaw, 0.05); m.gull.setMode(0); S.run(30); g.setCamera('chase'); S.run(30); g.frozen = false; return { top, feet: m.gull.pos.h - 0.3, mode: m.gull.mode }; },
 boat(at, x, z) { const [pe, pn, h] = at; const k = at[6] ?? 1; return { e: pe + k * (x * Math.cos(h) - z * Math.sin(h)), n: pn - k * (x * Math.sin(h) + z * Math.cos(h)) }; },
 walk(s) { g.frozen = true; S.run(Math.round(s * 60)); g.frozen = false; const p = g.mission.gull.pos; return [p.e.toFixed(2), p.n.toFixed(2), p.h.toFixed(2), g.mission.gull.mode]; },
}; 'ok'"""
assert helper.rstrip().endswith("}; 'ok'")
helper = helper.rstrip()[: -len("}; 'ok'")] + extra

# The places (from the bake's lists, public/geo/collision.json, and tests/gull/solids.test.ts).
CAR = (-281.94, 226.1, 1.5378)  # nose-in on the South Embankment, her bow to the river
YACHT = [-17.9, 362.3, 0.1815, 0, 0, 0, 1.04]  # on a trot off the Yacht Club; her mast 1.41 m forward of her middle
DINGHY = (-326.45, 366.54, 0.0329)  # in the Boat Float
steps = [
    {'eval': helper, 'wait': 3000},
    {'eval': "S.open('free')"},
    # The car's roof, looking down the Embankment to the river.
    {'eval': f"S.on({CAR[0]}, {CAR[1]}, {CAR[0] + 20}, {CAR[1] - 4})", 'wait': 2500, 'shot': 'car_roof'},
    # Behind her on foot, walking into her: first with the cars taken out (as before this round: into her), then as now.
    {'eval': f"(g => {{ g.mission.world.hideScenery(['cars']); return S.on({CAR[0] - 2.25}, {CAR[1] + 0.3}, {CAR[0] + 20}, {CAR[1] + 0.3}); }})(S.g)"},
    {'down': 'KeyW'},
    {'eval': 'S.walk(2.5)'},
    {'up': 'KeyW', 'wait': 2500, 'shot': 'before_inside_car'},
    {'eval': f"(g => {{ g.mission.world.hideScenery([]); return S.on({CAR[0] - 2.25}, {CAR[1] + 0.3}, {CAR[0] + 20}, {CAR[1] + 0.3}); }})(S.g)"},
    {'down': 'KeyW'},
    {'eval': 'S.walk(2.5)'},
    {'up': 'KeyW', 'wait': 2500, 'shot': 'after_stopped_by_car'},
    # A dinghy's deck in the Boat Float.
    {'eval': f"S.on({DINGHY[0]}, {DINGHY[1]}, {DINGHY[0]} + 4, {DINGHY[1]} + 12)", 'wait': 2500, 'shot': 'boatfloat_deck'},
    # A yacht's coachroof on the trots off the Yacht Club, looking forward past her mast.
    {'eval': f"(() => {{ const a = S.boat({json.dumps(YACHT)}, 0.62, 0.2); const b = S.boat({json.dumps(YACHT)}, 0.62, -8); return S.on(a.e, a.n, b.e, b.n); }})()", 'wait': 2500, 'shot': 'cabin_roof'},
    # At her mast: on her foredeck, walked aft into it (it stops the gull; the mast is a post).
    {'eval': f"(() => {{ const a = S.boat({json.dumps(YACHT)}, 0.05, -2.6); const b = S.boat({json.dumps(YACHT)}, 0.05, -1.41); return S.on(a.e, a.n, b.e, b.n); }})()"},
    {'down': 'KeyW'},
    {'eval': 'S.walk(1.5)'},
    {'up': 'KeyW', 'wait': 2500, 'shot': 'mast'},
    # On a fingerpost's arm (the one nearest the Yacht Club).
    {'eval': "(() => { const w = S.g.mission.world; const arms = w.scenerySolids.filter((s) => s.tag === 'arm' && s.kind === 'box' && Math.abs(s.hx - 0.425) < 0.01).sort((a, b) => Math.hypot(a.e, a.n) - Math.hypot(b.e, b.n)); const a = arms[0]; return [a.e, a.n, S.on(a.e, a.n, a.e + 10 * Math.cos(a.yaw), a.n + 10 * Math.sin(a.yaw))]; })()", 'wait': 2500, 'shot': 'fingerpost_arm'},
    # File 2's masts along the road, from the air, and standing on an arm over the road.
    {'eval': "S.open('m2')"},
    {'eval': "S.air(-284.5, 262, 5, -290, 300, -0.15)", 'wait': 2500, 'shot': 'm2_masts'},
    {'eval': "(() => { const w = S.g.mission.world; const a = w.solids.filter((s) => s.tag === 'arm')[2]; return S.on(a.e, a.n, a.e, a.n + 20); })()", 'wait': 2500, 'shot': 'm2_mast_arm'},
]
json.dump(steps, open(os.path.join(here, 'steps.json'), 'w'), indent=1)
print(f'{len(steps)} steps')

# A short run of two shots (the mast and File 2's arm), for taking again.
k = next(i for i, x in enumerate(steps) if '-2.6)' in str(x.get('eval')))
again = steps[:2] + steps[k:k + 4] + [steps[-3], steps[-1]]
json.dump(again, open(os.path.join(here, 'steps-again.json'), 'w'), indent=1)
