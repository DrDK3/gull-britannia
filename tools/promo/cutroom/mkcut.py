#!/usr/bin/env python3
"""Writes tools/promo/cut.json: the film's cut, worked out on the two tunes' bars.

  python3 mkcut3.py <cut.json> [offsets.json]

A clip's `from` is seconds into the frames as they were captured (final.sh's plan gives each capture its own start),
so the offsets file says, for a trial's frames taken from the shot's own start, where each clip begins.
"""
import json
import sys

B6 = 4 * 60 / 108.0   # a bar of 'm6'
BT = 4 * 60 / 96.0    # a bar of 'title'
OFF = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}
clips = []
lines = []
t = 0.0


def clip(c):
    global t
    c['seconds'] = round(c['seconds'], 4)
    if 'shot' in c and c['shot'] in OFF:
        c['from'] = round(c.get('from', 0) + OFF[c['shot']], 4)
    if c.get('from') == 0:
        del c['from']
    clips.append(c)
    t0 = t
    t += c['seconds']
    return t0


def line(text, at, dur, **kw):
    lines.append({'text': text, 'at': round(at, 3), 'for': round(dur, 3), **kw})


# When the Wing's marks land, in seconds into the strike's clip (the clip begins as the leader lets go).
SPLAT = 1.2

# ---- the town, occupied: eight bars of the march, and the film opens on a picture
a = clip({'shot': 'a1_steamer', 'seconds': 2 * B6, 'fadeIn': 0.6,
          'sound': {'music': [{'track': 'm6', 'at': 0, 'bars': 8, 'gain': 1.0, 'fadeOut': 0.5}],
                    'beds': [{'name': 'src_paddles', 'from': 0, 'to': 2 * B6 + 0.4, 'gain': 0.28, 'fade': 0.6, 'pan': 0.2},
                             {'name': 'bed_water', 'from': 0, 'to': 2 * B6 + 0.4, 'gain': 0.3, 'fade': 0.5}],
                    'shots': [{'name': 'steamer_whistle', 'at': 0.35, 'gain': 0.32, 'pan': 0.2}]}})
line(['DARTMOUTH, DEVON.', 'JUNE 1967.'], a + 0.55, 3.5)
clip({'shot': 'a2_banner', 'seconds': 1 * B6})
a3 = clip({'shot': 'a3_tank_high', 'seconds': 1 * B6,
           'sound': {'beds': [{'name': 'src_tank', 'from': -0.2, 'to': 2 * B6 + 0.3, 'gain': 0.22, 'fade': 0.5, 'keys': [[B6, 0.22], [2 * B6 - 0.2, 0.55]]}]}})
clip({'shot': 'a3_tank_low', 'seconds': 1 * B6})
line(['THE TOWN IS UNDER OCCUPATION.'], a3 + 0.35, 3.7)
clip({'shot': 'a4_parade', 'seconds': 1 * B6,
      'sound': {'shots': [{'name': 'stomp', 'at': 0.05 + k * B6 / 4, 'gain': 0.3} for k in range(4)]}})
clip({'shot': 'a5_cruiser', 'seconds': 2 * B6, 'fadeOut': 0.45,
      'sound': {'shots': [{'name': 'fog_signal', 'at': 0.5, 'gain': 0.4, 'pan': -0.2}]}})
# ---- the gull
b = clip({'shot': 'b1_scrumpy', 'seconds': 5.0, 'fadeIn': 0.35,
          'sound': {'beds': [{'name': 'bed_gulls', 'from': 0, 'to': 5.2, 'gain': 0.7, 'fade': 0.5}, {'name': 'bed_water', 'from': 0, 'to': 5.2, 'gain': 0.6, 'fade': 0.5}],
                    'shots': [{'name': 'squawk', 'at': 2.7, 'gain': 0.9}, {'name': 'flap', 'at': 4.72, 'gain': 0.6}, {'name': 'flap', 'at': 4.93, 'gain': 0.6}]}})
# (Over the dark roof beside her, clear of her nest.)
line(['THE GULLS ARE NOT.'], b + 0.45, 2.05, y=620)
# ---- the game: eleven bars of the title's tune, and three more under the last card
c = clip({'shot': 'c1_flight', 'seconds': 2 * BT,
          'sound': {'music': [{'track': 'title', 'at': 0, 'bars': 14, 'gain': 1.0, 'fadeOut': 3.0}],
                    'beds': [{'name': 'bed_air', 'from': 0, 'to': 11 * BT, 'gain': 0.22, 'fade': 0.4}]}})
line(['YOU ARE OPERATIVE SCRUMPY.'], c + 0.4, 2.0)
line(['THE WHOLE TOWN IS YOURS TO FLY.'], c + 1 * BT + 0.35, 2 * BT - 0.7)
clip({'shot': 'c2_castle', 'seconds': 1 * BT})
f = clip({'shot': 'c3_form', 'seconds': 1 * BT, 'sound': {'shots': [{'name': 'flock', 'at': 0.2, 'gain': 0.5}]}})
clip({'shot': 'c3_run', 'seconds': 1 * BT})
line(['ARMED AS NATURE INTENDED.'], f + 1.2, 2 * BT - 1.45)
s = clip({'shot': 'c4_strike', 'seconds': 2 * BT,
          'sound': {'shots': [{'name': 'poop', 'at': 0.1, 'gain': 0.5}, {'name': 'stomp', 'at': 0.05, 'gain': 0.25}, {'name': 'stomp', 'at': 0.6, 'gain': 0.25},
                              {'name': 'splat', 'at': SPLAT, 'gain': 0.8}, {'name': 'splat', 'at': SPLAT + 0.12, 'gain': 0.7, 'pan': -0.3}, {'name': 'splat', 'at': SPLAT + 0.2, 'gain': 0.7, 'pan': 0.3},
                              {'name': 'splat', 'at': SPLAT + 0.31, 'gain': 0.6, 'pan': 0.1},
                              {'name': 'band_falter', 'at': SPLAT + 0.25, 'gain': 0.6}, {'name': 'gasp', 'at': SPLAT + 0.4, 'gain': 0.5}, {'name': 'oi', 'at': SPLAT + 0.9, 'gain': 0.6},
                              {'name': 'oi', 'at': SPLAT + 2.3, 'gain': 0.45, 'pan': -0.4, 'rate': 1.12}, {'name': 'gull_far', 'at': SPLAT + 1.6, 'gain': 0.5, 'pan': 0.3}]}})
line(['THE GARRISON HAS A FORM FOR THIS.'], s + SPLAT + 1.3, 2 * BT - SPLAT - 1.45)
g = clip({'shot': 'c5_jets', 'seconds': 1 * BT,
          'sound': {'beds': [{'name': 'src_jet', 'from': -1.6, 'to': BT + 1.2, 'gain': 0.25, 'tone': 0, 'keys': [[0.9, 0.5, 0.5], [1.4, 1.0, 1], [2.2, 0.6, 0.6], [BT + 0.8, 0.15, 0.1]], 'fade': 0.4}]}})
line(['THE AIR REGIMENT HAS BEEN INFORMED.'], g + 0.3, 2 * BT - 0.75)
clip({'shot': 'c6_heli_far', 'seconds': 1 * BT,
      'sound': {'beds': [{'name': 'src_heli', 'from': -0.2, 'to': BT + 0.2, 'gain': 0.5, 'fade': 0.25}]}})
m = clip({'shot': 'c7_sam', 'seconds': 1 * BT,
          'sound': {'shots': [{'name': 'sam_launch', 'at': OFF.get('samfire', 0.9), 'gain': 0.85}]}})
line(['SO HAS THE BATTERY.'], m + 0.3, BT - 0.55)
clip({'shot': 'c8_finale', 'seconds': 1 * BT + 0.9, 'fadeOut': 0.6,
      'sound': {'shots': [{'name': 'fog_signal', 'at': 0.8, 'gain': 0.4}]}})
# ---- the last card
clip({'card': 'end', 'seconds': 8.0, 'fadeIn': 0.3, 'fadeOut': 0.8,
      'sound': {'shots': [{'name': 'stomp', 'at': 0.76, 'gain': 0.9}, {'name': 'gull_far', 'at': 4.6, 'gain': 0.5, 'pan': 0.3}]}})
json.dump({'bars': 0.0, 'grain': 2.0, 'clips': clips, 'lines': lines}, open(sys.argv[1], 'w'), indent=1)
print('%.2f s' % t)
