"""Action: the theme with the garrison behind it. D minor at 140, sixty bars, straight and hard on the beat; the player may come in at the
head and go out at the end of any four bars, so every four bars begin with their feet on the ground.
"""
from studio.band import Session, Swing, Note, changes, comp, notes, pads, shift
from studio.kit import drummer, steps
from studio.library import VCSL
from pieces.theme import A_CH, A_BACK, B_CH, LONG, UNDER, tune, TUNE

BPM, BARS = 140, 60
CUTS = list(range(0, 61, 4))
KEY = 'D minor'
A1, A2, GAR, BRK, B1, A3, RISE = 4, 12, 20, 28, 36, 44, 52
GAR_CH = 'Dm | Gm A7 | Gm7 A7 | Dm | Dm | Gm A7 | Gm7 A7 | Dm |'
BRK_CH = 'Dm9 | Dm9 | Ebmaj7 | Ebmaj7 | Dm9 | Dm9 | Ebmaj7 | A7b9 |'
RISE_CH = 'Dm9 | Dm9 | Bbmaj9 | Bbmaj9 | Gm9 | Gm9 | A7b9 | A7b9 |'


def record(lib):
    s = Session(lib, 'action', BPM, BARS, swing=Swing(0.53), tail=4.0)
    ch = lambda at, text, up=0: changes(text, at * 4, up=up)
    N = lambda at, text, vel=0.6, up=0, art='': notes(text, vel, at * 4, up=up, art=art)
    s.chart = ch(0, 'Dm9 | Dm9 | Dm9 | A7b9 |') + ch(A1, A_CH, 7) + ch(A2, A_BACK, 7) + ch(GAR, GAR_CH) + ch(BRK, BRK_CH) + ch(B1, B_CH, 7) + ch(A3, A_BACK, 7) + ch(RISE, RISE_CH)
    C = s.chart
    seg = lambda a, b: [c for c in C if a * 4 <= c.beat < b * 4]

    # ------------------------------------------------ the engine: kit, bongos, picked bass, strings
    drive = [{'K': '9.....7.9.....5.', 'S': '....9.......9..2', 'H': '8.5.8.5.8.5.8.5.', 'G': '.......2.2.2....'},
             {'K': '9..5..7...7...5.', 'S': '....9.......9...', 'H': '8.5.8.5.8.5.8.5.', 'G': '.2.....2.2.....2'}]
    ride = [{'K': '9.....7.9.....5.', 'S': '....9.......9...', 'D': '8.5.8.5.8.5.8.5.', 'G': '.......2.2.....2'}, {'K': '9..5..7...7.....', 'S': '....9.......9..4', 'D': '8.5.8.5.8.5.8.5.', 'G': '..2....2.2......'}]
    toms = [{'K': '8.......8.......', 'T': '..5...6...5...6.', 'L': '....7.......7...', 'P': '....5.......5...'}, {'K': '8.....6.8.......', 'T': '..5...6.....6.5.', 'L': '....7.....5.7...', 'P': '....5.......5...'}]
    f1 = {'K': '9.....7.9.......', 'S': '....9...4456677.', 'L': '..............8.', 'H': '8.5.8.5.........'}
    f2 = {'K': '9.....7.........', 'S': '....9..46.......', 'T': '.........677....', 'L': '............8878'}
    f3 = {'K': '9...9...9...9...', 'S': '..57..57..577889', 'C': '6...............'}
    kit = drummer('act-in', drive, 4, 0, ghosts=.4, crash=(0,), fills={3: f1})
    kit += drummer('act-a1', drive, 8, A1 * 4, ghosts=.5, crash=(0,), fills={3: f1, 7: f2})
    kit += drummer('act-a2', drive, 8, A2 * 4, ghosts=.6, push=.3, crash=(0, 4), fills={3: f2, 7: f3})
    kit += drummer('act-g', toms, 8, GAR * 4, ghosts=.3, crash=(0,), fills={3: {'K': '8.......8.......', 'S': '....6...45566778', 'L': '....7...........'}, 7: f2})
    kit += drummer('act-br', [{'K': '7.........5.....', 'X': '....6.......6...', 'P': '....5.......5...', 'H': '5.3.5.3.5.3.5.3.'}], 8, BRK * 4, ghosts=.2, fills={7: {'K': '7...7...7...7...', 'S': '3344455556677889', 'L': '......5.......7.'}})
    kit += drummer('act-b', ride, 8, B1 * 4, ghosts=.5, push=.3, crash=(0, 4), fills={3: f1, 7: f3})
    kit += drummer('act-a3', drive, 8, A3 * 4, ghosts=.7, push=.4, crash=(0, 4), fills={3: f2, 7: f1})
    kit += drummer('act-r', toms, 6, RISE * 4, ghosts=.3, crash=(0,), fills={3: f1})
    kit += drummer('act-r2', drive, 2, 58 * 4, fills={1: f3}, crash=(0,))
    s.sticks(kit, -21.5, crush=-8, room=-8, plate=-27)
    s.hands([(b * 4 + x, 'bongoH' if i in (1, 3, 4, 6) else 'bongoL', v) for b in range(60) for i, (x, v) in enumerate(((0, .5), (.5, .5), (1.25, .4), (1.5, .7), (2.25, .4), (2.5, .6), (3.0, .4), (3.5, .7)))], -33, name='bongos', pan=.4, eq=(('hp', 150), ('peak', 420, 1, -2)), room=-7)
    s.hands([(b * 4 + k / 2, 'shakeD' if k % 2 == 0 else 'shakeU', .75 if k % 2 == 0 else .45) for b in list(range(4, 20)) + list(range(36, 52)) for k in range(8)], -36, name='shaker', pan=.6, eq=(('hp', 2500),), room=-10, studio=-18)
    bs = []
    for c in C:
        a = min(m for m in range(28, 40) if m % 12 == c.bass)
        for q in range(int(c.dur * 2)):
            b = c.beat / 4 + q / 8
            up = (0, 0, 12, 0, 0, 12, 0, 10 if 10 in c.tones else 12)[q % 8]
            if BRK <= b < BRK + 8 and q % 8 not in (0, 3, 6):
                continue
            bs.append(Note(c.beat + q * .5, .5, a + up, .8 if q % 4 == 0 else .62, '', "'" if q % 2 else ''))
    s.play('pickbass', bs, -24.5, eq=(('hp', 36), ('peak', 90, 0.9, -1.5), ('peak', 250, 1.0, -3), ('peak', 1600, 0.8, 4), ('lp', 7000)))
    s.play('upright', [Note(c.beat + x, .25, min(m for m in range(33, 45) if m % 12 == c.bass) + d, v, '', "'") for c in C for x, v in ((0, .8), (1.5, .6)) if x < c.dur for d in (0, 12) if not BRK * 4 <= c.beat < B1 * 4], -30)
    sp = []
    for i, c in enumerate(C):
        b = c.beat / 4
        p = [m for m in range(64, 84) if m % 12 in c.pcs()]
        full = b < 4 or RISE <= b
        for q in range(int(c.dur * 4)):
            if full and q % 8 in (0, 1, 2, 3, 6) or not full and not BRK <= b < BRK + 8 and not B1 <= b < B1 + 8 and q % 8 in (0, 3, 6):
                sp.append(Note(c.beat + q * .25, .25, p[(q + i) % 5], (.55 if full else .45) + .15 * (q % 4 == 0) + (.03 * (b - RISE) if b >= RISE else 0), 'spic'))
    s.play('violins', sp, -29, name='violins biting')
    s.play('celli', [Note(n.beat, n.dur, n.midi - 24, n.vel, 'spic') for n in sp if n.midi - 24 >= 36], -30.5, name='celli biting')

    # ------------------------------------------------ the tune, and the brass on its heels
    s.play('twang', tune(A1, up=7, vel=.82) + tune(A3, up=7, vel=.88), -22.5, echo=(1.5 * 60 / BPM, .3, -14))
    s.play('trumpet', tune(A2, up=7, vel=.85) + tune(A3, up=19, vel=.8), -24)
    s.play('alto', tune(A2, up=7, vel=.8) + tune(A3, up=7, vel=.8), -26)
    s.play('tenor', tune(A2, up=-5, vel=.8), -26)
    stabs = "r:e [G4 Bb4 E5]:e'> r:h. | r:q r:e [Bb4 D5 E5]:e'> r:h | r:h. r:e [F4 Bb4 D5]:e'> | r:q [E4 Bb4 D5]:e' r:e r:h | [G4 Bb4 D5]:h. r:q | [G4 Bb4 Eb5]:q' r:q [A4 Eb5 G5]:q' r:q | [G4 C5 Eb5]:q. [F#4 C5 Eb5]:e'> r:h | [E4 Bb4 D5]:q'> r:h. |"
    st = N(0, stabs, .8)
    s.play('straight', shift(st, A1 * 4, -5) + shift(st, A3 * 4, -5) + N(0, "[A4 D5 F5]:q'> r:h. | r:w | r:h [G4 C5 E5]:e'> [A4 D5 F5]:e'> r:q | r:h [G4 C#5 E5]:q'> r:q |", .75), -27.5, name='trumpets answering')
    s.play('trombone', shift(st, A1 * 4, -17) + shift(st, A2 * 4, -17) + shift(st, A3 * 4, -17) + N(0, "[D3 A3]:q'> r:h. | r:w | r:h [C3 G3]:e'> [D3 A3]:e'> r:q | r:h [A2 G3]:q'> r:q |", .8), -26.5, name='trombones answering')
    # the garrison, at the double
    g = 'D3:h A3:q.- G3:e | Bb3:h A3:h | G3:q F3:q E3:q C#3:q | D3:h.+e r:e |'
    s.play('trombone', N(GAR, g, .85) + N(GAR + 4, g, .9), -23.5, name='trombones')
    s.play('tuba', N(GAR, g, .7, up=-12) + N(GAR + 4, g, .8, up=-12), -26)
    s.play('horn', N(GAR + 4, g, .85, up=12), -26)
    march = steps({'march': '7..4447.7.4.7.44|7..4447.7.4.9...|7..4447.7.4.7.44|7.4.7.4.45678899' * 2}, GAR * 4)
    s.hands(march, -28, name='side drum', stand='tuba', pan=.25, depth=20, eq=(('hp', 140), ('peak', 220, 1, 2), ('hs', 7000, -2)), room=-5, hall=-14)
    imp = "r:h. F5:s C5:s D5:e' | G5:q.- F5:e' r:h | r:h. F5:s C5:s D5:e' | A5:q.- F5:e' r:q F5:s C5:s D5:s A5:s | F5:e' E5:e' D5:q' r:e F5:s C5:s D5:e' G5:e' | Bb5:q' r:q A5:e3' E5:e3' G5:e3' C#6:q' | D6:s C6:s Bb5:s A5:s C#5:e' E5:e' r:q G5:s F5:s E5:s C#5:s | D5:e' r:e r:q r:h |"
    s.play('flute', [n if n.midi <= 96 else shift([n], 0, -12)[0] for n in N(GAR, imp, .75, up=12)], -27.5)
    s.play('clarinet', N(GAR, imp, .7), -29)
    # out of sight for eight bars: the wall, the breath, the bass counting
    s.play('violas', N(BRK, '@.25 [D4 A4]:w- | [D4 A4]:w- | [Eb4 Bb4]:w- | [Eb4 Bb4]:w- | [D4 F4]:w- | [E4 A4]:w- | @.35 [Eb4 G4]:w- | /@.9 [E4 C#5]:w- |', .3, art='trem'), -29, name='violas trembling', pan=0)
    s.play('vibes', comp(ch(BRK, BRK_CH), [[(0.5, .8, .4), (2.5, .6, .4)], [(1.0, .7, .4), (3.5, .7, .6)]], 60, 79, 3, .55, seed='act-v'), -29.5)
    s.play('harmon', N(BRK, "r:e F4:e C4:e D4:e G4:q.- F4:e' | r:w | r:e Bb4:e F4:e G4:e C5:q.- Bb4:e' | r:w | r:e F4:e C4:e D4:e A4:q.- F4:e' | r:w | r:w | r:w |", .65), -27)
    s.play('bassoon', N(BRK, "r:w | r:h D3:e' F3:e' A3:q' | r:w | r:h Eb3:e' G3:e' Bb3:q' | r:w | r:h D3:e' F3:e' A3:q' | r:w | r:w |", .7), -27)
    # and into the open: the long strain over the same engine
    s.play('violins', N(B1, LONG, .85, up=-5), -23)
    s.play('violins', N(B1, LONG, .75, up=7), -26, name='violins above', pan=-.5)
    s.play('horn', N(B1, UNDER, .8, up=-5), -26.5, name='horn under')
    s.play('trumpet', [n for n in N(B1, LONG, .6, up=-5) if n.dur > .9 and n.beat >= (B1 + 4) * 4], -29, name='trumpet with the strings')
    s.play('chop', [n for a, b in ((4, 20), (36, 52)) for n in comp(seg(a, b), [[(1, .8, .2), (3, .9, .2)], [(1, .8, .2), (2.5, .5, .15), (3, .9, .2)]], 58, 77, 3, .7, seed=f'act-c{a}')], -33.5)
    s.play('piano', comp(seg(36, 52), [[(0.5, .7, .3), (2.5, .8, .6)], [(1.5, .7, .4), (3.5, .75, .6)]], 57, 78, 4, .72, seed='act-p'), -30)
    # and round again: nothing resolves
    s.play('trombone', N(RISE, "[D3 A3]:h.- [C3 G3]:q- | [D3 A3]:h. r:q | [D3 A3]:h.- [C3 G3]:q- | [Bb2 F3]:h. r:q | [D3 Bb3]:h.- [C3 A3]:q- | [Bb2 G3]:h. r:q | @.6 [A2 G3]:w- | /@.95 [C#3 Bb3]:h.> r:q |", .7), -26, name='trombones rising')
    s.play('trumpet', N(RISE, "r:e F4:e C4:e D4:e G4:q.- F4:e' | r:w | r:e F4:e C4:e D4:e A4:q.- G4:e' | r:w | r:e Bb4:e F4:e G4:e D5:q.- C5:e' | r:w | r:e E5:e C#5:e D5:e E5:q.- C#5:e' | G5:h.> r:q |", .82), -25, name='trumpet calling')
    s.play('timpani', N(0, 'D3:q r:h. | r:w | r:w | A2:q r:h. |', .7) + N(RISE, 'D3:q r:h. | r:w | Bb2:q r:h. | r:w | G2:q r:h. | r:w | @.4 A2:e A2:e A2:e A2:e A2:e A2:e A2:e A2:e | /@.9 A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:q |', .6) + N(B1, 'F2:q r:h. |', .6), -28)
    for bar in (A1, A2, B1, A3):
        s.swell(VCSL, 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_*1.wav', bar, -31, name=f'swell{bar}', length=1.4)
    return s


MASTER = dict(target=-17.0, ceiling=-1.8, tilt=(('peak', 80, 1.3, -3), ('peak', 280, 0.7, -1.5), ('hs', 4500, 2.0), ('hs', 10000, 1.0)))
