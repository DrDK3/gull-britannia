"""The main theme: a caper in G minor that comes out into the sun in B flat, meets the garrison, and gets away a tone higher.

The tune is Section G's own motif (three quick notes and a lean that falls home), said three times, each reaching further: a
fourth, a fifth, an octave's worth; and then the same rhythm walks it down. The second strain is its long-breathed opposite. The bridge
is the garrison's own motif, mock-solemn, with the gull's round its ears. 72 bars at 116, swung; the last two are the first two again.
"""
from studio.band import Session, Swing, changes, notes, shift, comp, pads, walk, Note
from studio.kit import drummer, steps
from studio.library import VCSL, VSCO

BPM, BARS = 116, 72
# where it may be cut (bar lines); it loops from the end to bar 0
CUTS = list(range(0, 73, 4))
KEY = 'G minor, B flat; A minor, C'

INTRO, A1, A2, B1, A3, GAR, RISE, A4, B2, TAG = 0, 8, 16, 24, 32, 40, 48, 52, 60, 68

A_CH = 'Gm7 | C9 | Gm7 | C9 | Ebmaj9 | Cm7 F13 | Am7b5 D7b9 | Gm6 |'
A_OUT = 'Gm7 | C9 | Gm7 | C9 | Ebmaj9 | Cm7 F13 | Cm7 | F9sus F13 |'
A_BACK = 'Gm7 | C9 | Gm7 | C9 | Ebmaj9 | Cm7 F13 | Am7b5 D7b9 | Gm6 D7#9 |'
B_CH = 'Bbmaj9 | Gm9 | Cm9 | F13 | Dm7 | G7b9 | Cm7 Ebm6 | Am7b5 D7b9 |'
B_END = 'Bbmaj9 | Gm9 | Cm9 | F13 | Dm7 | G7b9 | Cm7 Ebm6 | Bb69 |'

GAR_CH = 'Gm | Cm D7 | Cm7 D7 | Gm |'

# the tune, first strain (written at the pitch the guitar plays it)
TUNE = ('Bb3:e F3:e G3:e C4:q.- Bb3:q+q r:q r:h | Bb3:e F3:e G3:e D4:q.- C4:q+q r:q r:h |'
        ' Bb3:e F3:e G3:e F4:q.- Eb4:e D4:e | C4:q. Bb3:e C4:q A3:q | D4:e C4:e Bb3:e A3:h+e- G3:h~ r:h |')
TUNE_OUT = ('Bb3:e F3:e G3:e C4:q.- Bb3:q+q r:q r:h | Bb3:e F3:e G3:e D4:q.- C4:q+q r:q r:h |'
            ' Bb3:e F3:e G3:e F4:q.- Eb4:e D4:e | C4:q. Bb3:e C4:q A3:q | G3:e Bb3:e C4:e Eb4:q.- D4:q | C4:h.~ r:q |')


def t2(s):
    """Two bars written as one breath: the tune's phrases tie over the bar line."""
    return s.replace(' |', '')


def tune(at, text=TUNE, up=0, vel=0.7, art=''):
    return notes(t2(text), vel, at * 4, up=up, art=art)


LONG = ('D5:h.- C5:e- D5:e- | F5:h.- D5:q | Eb5:q.- D5:e- C5:q- G4:q | A4:h- C5:q- Eb5:q- |'
        ' D5:h.- Eb5:e- F5:e- | Ab5:q.- G5:e- F5:q- D5:q | Eb5:q- D5:q- C5:q.- Bb4:e- | C5:h Bb4:q- A4:q |')
LONG_END = ('D5:h.- C5:e- D5:e- | F5:h.- D5:q | Eb5:q.- D5:e- C5:q- G4:q | A4:h- C5:q- Eb5:q- |'
            ' D5:h.- Eb5:e- F5:e- | Ab5:q.- G5:e- F5:q- D5:q | Eb5:q- D5:q- C5:q.- A4:e- | Bb4:h.+e r:e |')
UNDER = ('F4:h.- G4:q- | Bb4:h- A4:h- | G4:h.- F4:q- | Eb4:h- G4:h | F4:h.- G4:q- | B4:h- Ab4:h- | G4:h- Gb4:h- | Eb4:h- D4:q- C4:q |')
UNDER_END = ('F4:h.- G4:q- | Bb4:h- A4:h- | G4:h.- F4:q- | Eb4:h- G4:h | F4:h.- G4:q- | B4:h- Ab4:h- | G4:h- Gb4:h- | F4:h.+e r:e |')

BASS_A = ('G1:q. G1:e r:e D2:e F2:q | C2:q. C2:e r:e E2:e G2:q | G1:q. D2:e r:e F2:e G2:q | C2:q. C2:e G2:e F2:e D2:q |'
          ' Eb2:q. Bb1:e r:e D2:e Eb2:q | C2:q G2:q F2:q. Ab1:e | A1:q. Eb2:e D2:q F#1:q | G1:q. D2:e G2:e F2:e D2:q |')
BASS_A2 = ('G1:q. G1:e r:e Bb1:e B1:q | C2:q. C2:e r:e Bb1:e A1:q | G1:q. D2:e F2:e D2:e Bb1:q | C2:q. E2:e G2:e E2:e D2:q |'
           ' Eb2:q. Eb2:e G2:e F2:e Eb2:q | C2:q G2:q F2:q. E2:e | Eb2:q. C2:e G1:q Bb1:q | C2:q. C2:e F2:e Eb2:e C2:q |')
BASS_G = 'G1:q r:q D2:q r:q | C2:q r:q D2:q r:q | C2:q r:q D2:q r:q | G1:q r:q G2:q F#2:q |'

# the garrison's theme: the tonic, the fifth, and the sixth that thinks better of it
GARRISON = 'G2:h D3:q.- C3:e | Eb3:h D3:h | C3:q Bb2:q A2:q F#2:q | G2:h.+e r:e |'
GARRISON2 = 'G3:h D4:q.- C4:e | Eb4:h D4:h | C4:q D4:q Eb4:q F#4:q | G4:h.+e r:e |'


def guitar_groove():
    return [[(0.5, .8, .3), (1.5, .55, .2), (3.0, .7, .25)], [(1.0, .75, .25), (2.5, .85, .3), (3.5, .5, .2)]]


def record(lib):
    s = Session(lib, 'theme', BPM, BARS, swing=Swing(0.605), tail=5.0)
    ch = lambda at, text, up=0: changes(text, at * 4, up=up)
    N = lambda at, text, vel=0.6, up=0, art='': notes(text, vel, at * 4, up=up, art=art)

    s.chart = (ch(0, 'Gm6 | C9 | Gm6 | C9 | Gm6 | C9 | Gm6 | C9 |') + ch(A1, A_CH) + ch(A2, A_OUT) + ch(B1, B_CH) + ch(A3, A_BACK) + ch(GAR, GAR_CH) + ch(44, GAR_CH)
               + ch(RISE, 'E7sus | E7b9 | E7sus E7b9 | E7 |') + ch(A4, A_BACK, 2) + ch(B2, B_END, 2) + ch(TAG, 'Am7 | D9 | Gm6 | C9 |'))

    # ---------------------------------------------------------------- the office: the first thing heard, and the last
    hits = []
    typ = [(0, '7.45.6.4.65.3.4.'), (1, '6.4.75.4.4.65...'), (2, '7.45.6.4.65.3.4.'), (3, '6.4.7.4.33446...'), (4, '7.45.6.4.65.3.4.'), (5, '6.4.75.4.4.65...'), (6, '7.45.6.4.65.445.'), (7, '6.4.7.4.........'),
           (40, '7.45.6.4.65.3.4.'), (41, '6.4.75.4.4.65...'), (42, '5...6...5.......'), (44, '6.45.6.4.65.3.4.'), (45, '6.4.7.4.33446...'), (70, '7.45.6.4.65.3.4.'), (71, '6.4.75.4.4.65...')]
    for b, row in typ:
        hits += steps({'click': row}, b * 4)
    s.typewriter(hits, -29)
    s.hands([(b * 4 + 3, 'tri', .6) for b in (1, 3, 5, 41, 45, 71)], -35, name='typewriter bell', ring=0.5, stand='office', pan=-0.4, tune={'tri': -3}, room=-8, studio=-14, plate=-16)
    stamp = [(b * 4 + 1.5, 'stampdrum', .8) for b in (1, 3, 5, 41, 45, 71)] + [(43 * 4 + 3, 'stampdrum', .9)]
    s.hands(stamp, -27, name='rubber stamp', stand='office', pan=-0.15, tune={'stampdrum': 9}, eq=(('hp', 70), ('peak', 180, 1, 3), ('lp', 3200)), room=-8)
    s.hands([(b * 4 + x, 'fingcym', v) for b in (3, 7, 43, 71) for x, v in ((2.5, .5), (3.0, .35))], -40, name='teacup', ring=0.35, stand='office', pan=0.5, tune={'fingcym': -5}, eq=(('hp', 900), ('hs', 9000, -4)), studio=-12)

    # ---------------------------------------------------------------- drums
    strut = [{'K': '9.....7.......5.', 'X': '....7.......8...', 'H': '6.4.7.4.6.4.7.4.', 'G': '.........2.....2'},
             {'K': '9.....7...5.....', 'X': '....7.......8...', 'H': '6.4.7.4.6.4.7.4.', 'G': '......2........1'}]
    back = [{'K': '9.....7...6...5.', 'S': '....8.......9...', 'H': '7.4.7.4.7.4.7.4.', 'G': '.......2.2.....2'},
            {'K': '9..5..7.......6.', 'S': '....8.......9...', 'H': '7.4.7.4.7.4.7.4.', 'G': '..2......2.2....'}]
    ride = [{'K': '9.....6...7.....', 'S': '....7.......8...', 'D': '7...7.5.7...7.5.', 'P': '....5.......5...', 'G': '.......2.2.....2'},
            {'K': '9.....7.......5.', 'S': '....7.......8..3', 'D': '7...7.5.7...7.5.', 'P': '....5.......5...', 'G': '..2......2......'}]
    f1 = {'K': '9.....7.........', 'S': '....7...3.446.79', 'H': '6.4.7.4.........'}
    f2 = {'K': '9.....7...5...8.', 'S': '....8..34.......', 'T': '........7.6.....', 'L': '............8.7.', 'H': '7.4.7.4.........'}
    f3 = {'K': '9.......9.......', 'S': '..57..57..34678.', 'L': '....7......5....', 'C': '6...............'}
    f4 = {'K': '9.....7...9.....', 'S': '....8.5.57..7799', 'T': '.......4........', 'D': '7...7...........'}
    kit = []
    kit += drummer('theme-in', [{'X': '....5.......6...', 'P': '....5.......5...', 'K': '6.....4.........'}], 3, 4 * 4, ghosts=0, push=0.2)
    kit += drummer('theme-in2', strut, 1, 7 * 4, fills={0: f1})
    kit += drummer('theme-a1', strut, 8, A1 * 4, ghosts=.4, fills={7: {'K': '9.....7...5.....', 'X': '....7...........', 'S': '........4.3.5667', 'H': '6.4.7.4.........'}}, crash=(0,))
    kit += drummer('theme-a2', back, 8, A2 * 4, ghosts=.5, fills={7: f2}, crash=(0,))
    kit += drummer('theme-b1', ride, 8, B1 * 4, ghosts=.4, fills={3: {'K': '9.....6...7.....', 'S': '....7.....2.45.7', 'D': '7...7.5.7.......', 'P': '....5...........'}, 7: f4}, crash=(0,))
    kit += drummer('theme-a3', back, 8, A3 * 4, ghosts=.6, push=.35, fills={3: {'K': '9.....7...6.....', 'S': '....8.....45.789', 'H': '7.4.7.4.7.......'}, 7: f3}, crash=(0, 4))
    kit += drummer('theme-rise', [{'K': '7.......7.......', 'T': '..............4.', 'L': '....6.......7...'}], 3, RISE * 4, ghosts=0, push=0, fills={2: {'K': '7...7...7...7...', 'L': '..5...5...6...6.', 'S': '........4.4.5.5.'}})
    kit += drummer('theme-rise2', back, 1, 51 * 4, fills={0: {'K': '9...............', 'S': '3344455566778899', 'T': '................'}})
    kit += drummer('theme-a4', back, 8, A4 * 4, ghosts=.7, push=.4, fills={3: {'K': '9.....7...6...5.', 'S': '....8.....2467..', 'T': '..............8.', 'H': '7.4.7.4.7.......'}, 7: f2}, crash=(0, 4))
    kit += drummer('theme-b2', ride, 8, B2 * 4, ghosts=.6, push=.35, fills={3: f4, 7: {'K': '9.....7...6.....', 'S': '....8.......8.57', 'D': '7...7.5.7...7...', 'P': '....5...........'}}, crash=(0, 4))
    kit += drummer('theme-tag', back, 2, TAG * 4, ghosts=.5, crash=(0,), fills={1: {'K': '9.....8.........', 'S': '....8..8........', 'O': '......7.........', 'H': '7.4.............', 'C': '......7.........'}})
    s.sticks(kit, -21.5, crush=-8, room=-8, plate=-27)
    march = steps({'march': '7..4447.7.4.7.44|7..4447.7.4.9...|7..4447.7.4.7.44|7.4.7.4.7...8...'}, GAR * 4) + steps({'march': '7..4447.7.4.7.44|7..4447.7.4.9...|7..4447.7.4.7.44|7.4.7.4.45678899'}, 44 * 4)
    s.hands(march, -28, name='side drum', stand='tuba', pan=0.25, depth=20, eq=(('hp', 140), ('peak', 220, 1, 2), ('hs', 7000, -2)), room=-5, hall=-14)
    shake = [(b * 4 + k / 2, 'shakeD' if k % 2 == 0 else 'shakeU', .75 if k % 2 == 0 else .45) for b in list(range(A2, A2 + 8)) + list(range(A3, A3 + 8)) + list(range(A4, 68)) for k in range(8)]
    s.hands(shake, -36, name='shaker', pan=0.6, eq=(('hp', 2500),), room=-10, studio=-18)
    s.hands([(b * 4 + x, 'tamb', v) for b in list(range(B1, B1 + 8)) + list(range(B2, B2 + 8)) for x, v in ((1, .8), (3, .9))], -35, name='tambourine', pan=-0.55, eq=(('hp', 900),))
    s.hands([(b * 4 + x, 'bongoH' if i in (1, 3, 4) else 'bongoL', v) for b in list(range(4, 7)) + list(range(A1, A1 + 8)) for i, (x, v) in enumerate(((0.5, .5), (1.5, .7), (2.0, .5), (2.75, .4), (3.5, .7)))], -33, name='bongos', pan=0.4, eq=(('hp', 150), ('peak', 420, 1, -2)), room=-7)
    s.hands([(b * 4 + x, 'clap', .8) for b in list(range(A3, A3 + 7)) + list(range(A4, A4 + 7)) for x in (1, 3)], -34, name='hands', pan=-0.2, eq=(('hp', 400), ('peak', 1200, .8, 2)), room=-5, studio=-11)
    s.hands([(RISE * 4 + 8, 'cymlong', .8)], -30, name='cymbal', stand='timpani', studio=None, hall=-14)
    for bar in (A1, B1, A3, B2):
        s.swell(VCSL, 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_*1.wav', bar, -31, name=f'swell{bar}', length=1.6)
    s.swell(VCSL, 'Chordophones/Zithers/Grand Piano, Steinway B/Sus/*_D2_*.wav', A1, -29, name='piano backwards', length=2.0)

    # ---------------------------------------------------------------- the bass
    b = N(2, 'G1:q. G1:e r:e D2:e F2:q | C2:q. C2:e r:e E2:e G2:q |', .55)
    b += N(4, 'G1:q. G1:e r:e D2:e F2:q | C2:q. C2:e r:e E2:e G2:q | G1:q. D2:e F2:e D2:e Bb1:q | C2:q. C2:e D2:q F#1:q |', .62)
    b += N(A1, BASS_A, .64) + N(A2, BASS_A2, .7)
    b += N(B1, 'Bb1:q. F2:e Bb2:q A2:q | G2:q. D2:e G1:q B1:q | C2:q. G2:e C3:q Bb2:q | A2:q. F2:e C2:q E2:q | D2:q. A2:e D2:q F2:q | G2:q. F2:e D2:q B1:q | C2:q G2:q Eb2:q Gb2:q | A2:q Eb2:q D2:q F#1:q |', .68)
    b += walk(ch(A3, A_CH), 28, 48, 'theme-w1', .7, 31)
    b += N(GAR, BASS_G, .5) + N(44, BASS_G, .58)
    b += N(RISE, 'E1:q. E1:e r:e E1:e E1:q | E1:q. E1:e r:e E1:e E1:q | E1:e E1:e E1:e E1:e E1:e E1:e E1:e E1:e | E1:q E2:q r:h |', .7)
    b += walk(ch(A4, A_CH, 2), 28, 50, 'theme-w2', .74, 33)
    b += shift(N(B2, 'Bb1:q. F2:e Bb2:q A2:q | G2:q. D2:e G1:q B1:q | C2:q. G2:e C3:q Bb2:q | A2:q. F2:e C2:q E2:q | D2:q. A2:e D2:q F2:q | G2:q. F2:e D2:q B1:q | C2:q G2:q Eb2:q Gb2:q | F2:q. F1:e Bb1:q A1:q |', .72), 0, 2)
    b += N(TAG, 'C2:q. G2:e A2:q E2:q | D2:q. D2:e r:h | G1:q. G1:e r:e D2:e F2:q | C2:q. C2:e r:e E2:e G2:q |', .66)
    s.play('upbass', b, -25)
    # a low drum under the first beat of each strain: the weight of the record
    s.hands([(x * 4, 'bdrum', .5) for x in (A1, A2, B1, A3, GAR, A4, B2, TAG)], -29, name='bass drum', stand='timpani', tune={'bdrum': -2}, eq=(('hp', 30), ('lp', 160)), room=None, studio=None, hall=-20)

    # ---------------------------------------------------------------- the tune
    g = tune(A1, vel=.72)
    s.play('twang', g + tune(A3, vel=.8) + tune(A4, up=2, vel=.85) + N(TAG, 'C4:e G3:e A3:e D4:q.- C4:q | r:e C4:e G3:e A3:e* r:h | r:w | r:w |', .75), -22.5, echo=(1.5 * 60 / BPM, .35, -13))
    s.play('softvibes', tune(A1, up=12, vel=.5) + N(A1 + 7, 'r:h r:e D5:e G5:e A5:e |', .5), -31, name='vibes with the tune')
    s.play('tenor', tune(A2, TUNE_OUT, vel=.75), -23.5, ride=None)
    s.play('harmon', tune(A2, TUNE_OUT, up=12, vel=.7), -27.5)
    strs = N(B1, LONG, .62) + shift(N(B2, LONG_END, .82), 0, 2)
    s.play('violins', strs, -22.5)
    s.play('violins', N(B1, LONG, .5) + shift(N(B2, LONG_END, .75), 0, 14), -27, name='violins above', patch=dict(hand=None), pan=-0.5)
    s.play('violas', N(B1, LONG, .6, up=0) + shift(N(B2, LONG_END, .75), 0, 2), -30, name='violas with the tune')
    s.play('horn', N(B1, UNDER, .55) + shift(N(B2, UNDER_END, .75), 0, 2), -28.5)
    s.play('celli', N(B1, UNDER, .5, up=-12) + shift(N(B2, UNDER_END, .7, up=-12), 0, 2), -30.5)
    # the shout: trumpets and saxophones in octaves with the guitar
    s.play('trumpet', tune(A3, up=12, vel=.72) + tune(A4, up=14, vel=.82) + shift(N(B2, LONG_END, .72), 0, 2), -25)
    s.play('alto', tune(A3, up=12, vel=.7) + tune(A4, up=14, vel=.8), -27.5)
    s.play('tenor', tune(A3, vel=.7) + tune(A4, up=2, vel=.8) + shift(N(B2, UNDER_END, .7), 0, 2), -28, name='tenor in the shout', pan=0.3)

    # ---------------------------------------------------------------- the answers
    fl = N(6, "r:w | r:e Bb5:s F5:s G5:s C6:e.- Bb5:e' r:e r:q |", .6)
    a1 = "r:w | r:h G5:e' A5:e' Bb5:q' | r:w | r:q Bb5:s A5:s G5:e' E5:q' r:q | r:w | r:w | r:w | r:h. G5:e3' Bb5:e3' D6:e3' |"
    a1b = "r:w | r:h E5:e' F5:e' G5:q' | r:w | r:q G5:s F5:s E5:e' C5:q' r:q | r:w | r:w | r:w | r:h. E5:e3' G5:e3' Bb5:e3' |"
    a2 = "r:w | r:h Bb5:e' C6:e' D6:q' | r:w | r:q D6:s C6:s Bb5:e' G5:q' r:q | r:h. Bb5:s C6:s D6:s Eb6:s | F6:q' r:h. | r:w | r:h A5:s Bb5:s C6:s D6:s Eb6:s F6:s G6:s A6:s |"
    fl += N(A1, a1, .62) + N(A2, a2, .68)
    b_orn = "r:h r:e D6:e' F6:e' A6:e' | r:w | r:h r:e G5:e' Bb5:e' D6:e' | r:h C6:e3' D6:e3' Eb6:e3' F6:q' | r:w | r:h. Ab6:s G6:s F6:s D6:s | r:w | r:w |"
    fl += N(B1, b_orn, .5) + shift(N(B2, b_orn, .6), 0, 2)
    # round the garrison's ears
    imp = "r:h. Bb5:s F5:s G5:e' | C6:q.- Bb5:e' r:h | r:h. Bb5:s F5:s G5:e' | D6:q.- C6:e' r:q Bb5:s F5:s G5:s F6:s | Eb6:e' D6:e' C6:q' r:e Bb5:s F5:s G5:e' C6:e' | Bb5:q' r:q Bb5:e3' F5:e3' G5:e3' D6:q' | C6:s Bb5:s A5:s G5:s F#5:e' A5:e' r:q C6:s Bb5:s A5:s F#5:s | G5:e' r:e r:q r:h |"
    fl += N(GAR, imp, .66)
    s.play('flute', fl, -28)
    s.play('clarinet', N(A1, a1b, .6) + N(A2, a2, .6, up=-12), -29.5)
    s.play('piccolo', N(44, " | ".join(imp.split(' | ')[4:]), .6, up=12) + shift(N(A4, a2, .6, up=12)[:5], 0, 0), -31)

    # ---------------------------------------------------------------- the garrison
    s.play('bassoon', N(GAR, GARRISON, .75) + N(44, GARRISON2, .8), -25)
    s.play('tuba', N(GAR, GARRISON, .6) + N(44, GARRISON, .75) + N(RISE, 'E2:w | E2:w | E2:h E2:h | r:w |', .6), -26.5)
    s.play('trombone', N(44, GARRISON2, .72, up=-0) + N(RISE, '[E3 B3]:h.- [F3 C4]:q- | [E3 B3]:h.- [F3 C4]:q- | @.55 [E3 B3]:q [F3 C4]:q [G#3 D4]:q /@.95 [A3 E4]:q | [G#3 E4]:q> r:q r:h |', .55), -26.5, name='trombone')
    s.play('celli', N(GAR, 'r:q [G3 Bb3]:q r:q [G3 Bb3]:q | r:q [G3 C4]:q r:q [F#3 A3]:q | r:q [G3 C4]:q r:q [F#3 C4]:q | r:q [G3 Bb3]:q r:q [G3 Bb3]:q | r:q [G3 Bb3]:q r:q [G3 Bb3]:q | r:q [G3 C4]:q r:q [F#3 A3]:q | r:q [G3 C4]:q r:q [F#3 C4]:q | r:q [G3 Bb3]:q r:h |', .7, art='pizz'), -29, name='celli plucked', patch=dict(ring=True))
    # the brass answers in the shouts
    stabs = "r:e [G4 Bb4 E5]:e'> r:h. | r:q r:e [Bb4 D5 E5]:e'> r:h | r:h. r:e [F4 Bb4 D5]:e'> | r:q [E4 Bb4 D5]:e' r:e r:h | [G4 Bb4 D5]:h. r:q | [G4 Bb4 Eb5]:q' r:q [A4 Eb5 G5]:q' r:q | [G4 C5 Eb5]:q. [F#4 C5 Eb5]:e'> r:h | [E4 Bb4 D5]:q'> r:h. |"
    s.play('straight', [x for x in N(A2, stabs, .6)[6:] if x.beat < 23 * 4] + N(A3, stabs, .72) + shift(N(A4, stabs, .8), 0, 2), -28.5, name='trumpets answering')
    s.play('trombone', shift(N(A3, stabs, .72), 0, -12) + shift(N(A4, stabs, .82), 0, -10), -28.5, name='trombones answering')

    # ---------------------------------------------------------------- the rhythm section's chords
    vb = [Note(x.beat, x.dur, x.midi, x.vel) for x in comp(ch(4, 'Gm6 | C9 | Gm6 | C9 D7#9 |') + ch(A1, A_CH), [[(0.5, .8, .4), (2.5, .6, .4)], [(1.0, .7, .4), (3.5, .7, .6)]], 60, 79, 3, .55, seed='tv')]
    s.play('vibes', vb + comp(ch(GAR, 'Gm6 | Cm D7 | Cm7 D7 | Gm6 |'), [[(3.5, .5, .4)]], 62, 80, 3, .4, seed='tv2') + comp(ch(70, 'Gm6 | C9 |'), [[(0.5, .8, .4), (2.5, .6, .4)], [(1.0, .7, .4)]], 60, 79, 3, .5, seed='tv3'), -31)
    s.play('chop', comp(ch(A1, A_CH) + ch(A2, A_OUT) + ch(B1, B_CH) + ch(A3, A_BACK) + ch(A4, A_BACK, 2)[:0], [[(1, .8, .2), (3, .9, .2)], [(1, .8, .2), (2.5, .5, .15), (3, .9, .2)]], 58, 77, 3, .7, seed='tc') + comp(ch(A4, A_BACK, 2) + ch(B2, B_END, 2), [[(1, .8, .2), (3, .9, .2)], [(1, .8, .2), (2.5, .5, .15), (3, .9, .2)]], 58, 77, 3, .75, seed='tc2'), -33.5)
    pn = comp(ch(A2, A_OUT) + ch(B1, B_CH) + ch(A3, A_BACK), [[(0.5, .7, .3), (2.5, .8, .6)], [(1.5, .7, .4), (3.5, .75, .6)], [(0, .75, .7), (2.5, .7, .4)], [(1.0, .6, .3), (2.5, .8, .4), (3.5, .6, .5)]], 55, 76, 4, .6, seed='tp')
    pn += comp(ch(A4, A_BACK, 2) + ch(B2, B_END, 2), [[(0.5, .7, .3), (2.5, .8, .6)], [(1.5, .7, .4), (3.5, .75, .6)], [(0, .75, .7), (2.5, .7, .4)]], 55, 78, 4, .72, seed='tp2')
    pn += N(TAG, '[E4 A4 C5 G5]:q. [G4 C5 D5 E5]:e r:h | [F#4 A4 C5 E5]:q. [F#4 Bb4 C5 F5]:e> r:h |', .7)
    s.play('piano', pn, -30.5)
    # strings behind: the held chords, and the bite in the shout
    s.play('violas', pads(ch(A2, A_OUT), 53, 72, 3, .42) + pads(ch(A3, A_BACK), 53, 74, 3, .55) + pads(ch(A4, A_BACK, 2), 54, 76, 3, .65), -32, name='violas held')
    spic = "r:h r:e G5:e D6:e Bb5:e | r:w | r:h r:e G5:e D6:e Bb5:e | r:w | G5:s Ab5:s Bb5:s C6:s D6:q r:h | r:w | r:h. D5:s Eb5:s F#5:s A5:s | Bb5:e' r:e r:h. |"
    s.play('violins', N(A3, spic, .7, art='spic') + shift(N(A4, spic, .85, art='spic'), 0, 2), -29.5, name='violins biting')
    # the countermelody over the last chorus
    ctr = 'D5:h.- F5:q- | E5:h- D5:q- C5:q- | D5:h.- G5:q- | E5:h.- D5:q- | G5:h- F5:h- | Eb5:h- D5:h- | C5:h- Eb5:q- F#5:q- | G5:h.+e r:e |'
    s.play('violins', shift(N(A4, ctr, .75), 0, 14), -28.5, name='violins over')
    # the rise: tremolo on the new key's fifth, a third at a time
    s.play('violins', N(RISE, '@.25 [B4 F5]:w- | [D5 G#5]:w- | [F5 B5]:h- [G#5 D6]:h- /@.95 | [E5 B5]:q r:q r:h |', .25, art='trem'), -28, name='violins trembling')
    s.play('violas', N(RISE, '@.25 [E4 B4]:w- | [F4 B4]:w- | [G#4 D5]:h- [B4 F5]:h- /@.95 | [G#4 E5]:q r:q r:h |', .25, art='trem'), -30, name='violas trembling')
    calls = "r:q C5:e G4:e A4:e D5:q.- | B4:q r:q D5:e A4:e B4:e E5:e- | E5:q D5:e A4:e B4:e E5:e r:e F5:e | E5:q'> r:q r:h |"
    s.play('horn', N(RISE, calls, .75), -27, name='horn calling')
    s.play('tenor', N(RISE, calls, .7)[4:], -28.5, name='tenor calling')
    s.play('timpani', N(GAR, 'G2:q r:h. | r:w | r:w | r:h G2:q r:q | G2:q r:h. | r:w | r:w | r:h G2:q r:q |', .5) + N(RISE, 'E3:q r:h. | E3:q r:h. | @.3 E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s /@.95 | E3:q r:h. |', .5) + N(B2, 'C3:q r:h. |', .6), -29)
    # a harp over the bright strain, and glockenspiel on its turns
    hp = []
    for i, c in enumerate(ch(B1, B_CH) + ch(B2, B_END, 2)):
        pcs = sorted({m for m in range(48, 90) if m % 12 in c.pcs()})
        n = int(c.dur * 2)
        hp += [Note(c.beat + k * .5, .5, pcs[(k if k < 6 else 10 - k) % len(pcs) + (i % 2)], .4 + .03 * k) for k in range(n)]
    s.play('harp', hp, -31)
    s.play('glock', shift([x for x in N(B2, LONG_END, .5) if x.dur > .9], 0, 14 + 12) + N(TAG, 'C6:e G5:e A5:e D6:q. C6:q |', .5), -36)
    # the wide bed under the first strain and the garrison: the strings and the wine glasses drawn out until they are weather
    s.bed('violins', 'sus', [55, 62, 67, 70], 0, A2, -37, name='weather one', lp=1500, hp=220)
    s.bed('celli', 'sus', [43, 50, 58], GAR, A4, -34, name='weather two', lp=900, hp=90)
    s.bed('glass', 'sus', [79, 82, 86], 2, A1, -40, name='glasses', lp=5000, hp=500)
    return s


MASTER = dict(target=-16.0, ceiling=-1.5, tilt=(('peak', 80, 1.3, -3.5), ('peak', 280, 0.7, -1.5), ('hs', 4500, 2.5), ('hs', 10000, 1.5)))
