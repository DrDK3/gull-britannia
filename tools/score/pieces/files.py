"""The nine files' own music. Each file has a tune that is its and no other's, played twice over: an opening of half a minute or
so, whole and in front, for while the file waits to begin; and a section of sixteen bars on the same tune that lies over one of its
suite's two sets of changes, bar for bar, so that the suite can have it in its turn and the ladder of trouble fits over it.

  1  a jaunty theft of a biscuit tin's worth of tune: guitar, clarinet, the office's first day out
  2  a parade that thinks a great deal of itself, and something overhead that does not
  3  low tide: a tenor saxophone with mud on its boots
  4  below ground and below water, in fives: a bell every bar, and muted brass asking it who goes there
  5  a waltz for a very low dog and two governments
  6  the gale: the strings' own file
  7  tea at eleven, on a cruiser, with a small orchestra
  8  the casemate: cellos, a drum, and somebody else's breathing
  9  a dance band heard across the water from 1962
"""
from studio import band, dsp
from studio.band import Session, Swing, Note, changes, comp, notes, pads, shift, walk
from studio.desk import master
from studio.kit import drummer, steps
from pieces import day, night

SW = Swing(0.605)
TICKS = [[(1, .8, .2), (3, .9, .2)], [(1, .8, .2), (2.5, .5, .15), (3, .9, .2)]]
SWELL = ('Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_*1.wav',)


def swell(s, bar, level=-31, length=1.4):
    from studio.library import VCSL
    s.swell(VCSL, SWELL[0], bar, level, name=f'swell{bar}', length=length)


def rolled(ch, lo, hi, vel=.4, each=.5, top=6):
    """A harp's broken chords: up and back."""
    out = []
    for i, c in enumerate(ch):
        p = [m for m in range(lo, hi) if m % 12 in c.pcs()]
        n = int(c.dur / each)
        out += [Note(c.beat + k * each, each, p[(k if k < top else 2 * top - 2 - k) % len(p)], vel + .02 * (k % 4 == 0)) for k in range(n)]
    return out


STRUT = [{'K': '9.....7.......5.', 'X': '....7.......8...', 'H': '6.4.7.4.6.4.7.4.', 'G': '.........2.....2'}, {'K': '9.....7...5.....', 'X': '....7.......8...', 'H': '6.4.7.4.6.4.7.4.', 'G': '......2........1'}]
BACK = [{'K': '9.....7...6...5.', 'S': '....8.......9...', 'H': '7.4.7.4.7.4.7.4.', 'G': '.......2.2.....2'}, {'K': '9..5..7.......6.', 'S': '....8.......9...', 'H': '7.4.7.4.7.4.7.4.', 'G': '..2......2.2....'}]
F_IN = {'K': '9.....7...5.....', 'X': '....7...........', 'S': '........4.3.5667', 'H': '6.4.7.4.........'}
F_UP = {'K': '9.....7...5...8.', 'S': '....8..34.......', 'T': '........7.6.....', 'L': '............8.7.', 'H': '7.4.7.4.........'}
F_END = {'K': '9.......9.......', 'S': '..57..57........', 'O': '........8.......', 'C': '........8.......'}


# ------------------------------------------------------------------ 1: A Chip Off the Old Block

CH1 = 'F69 | Bb9 | F69 | C13 | F69 | D7b9 | Gm9 | C13 | Bb69 | Am7 D7b9 | Gm7 C13 | F69 |'
T1 = ("A3:e' A3:e' C4:q D4:e C4:e A3:q | D4:q' r:e Bb3:e Ab3:h | A3:e' A3:e' C4:q F4:e D4:e C4:q | E4:q' r:e D4:e A3:h |"
      " A3:e' A3:e' C4:q D4:e C4:e G4:q | F#4:q. Eb4:e D4:q C4:q | Bb3:e D4:e F4:q A4:e F4:e D4:q | E4:q' r:e D4:e C4:h |"
      " D4:e' D4:e' F4:q G4:e F4:e D4:q | C4:q. E4:e F#4:q C4:q | Bb3:e D4:e G4:e F4:e E4:e C4:e A3:e G3:e | F3:q' C4:e D4:e F4:q'> r:q |")


def m1_open(s, N, ch):
    k = drummer('m1a', STRUT, 4, 0, ghosts=.3, fills={3: F_IN}) + drummer('m1b', BACK, 8, 16, ghosts=.5, push=.3, crash=(0, 4), fills={3: F_UP, 7: F_END})
    s.sticks(k, -21.5, crush=-8, room=-8)
    s.play('upbass', N('F1:q. C2:e r:q D2:q | Bb1:q. F2:e r:q Ab2:q | F2:q. C2:e A1:q F1:q | C2:q. G2:e E2:q C2:q |', .6) + [n for n in walk(ch, 28, 47, 'm1w', .68, 29) if 16 <= n.beat < 44] + N('r:w | ' * 11 + "F1:q' r:q F1:q'> r:q |", .7), -24)
    s.play('twang', [n for n in N(T1, .78) if n.beat < 16 or n.beat >= 32], -22, echo=(1.5 * 60 / 112, .3, -14))
    s.play('clarinet', [n for n in N(T1, .72, up=12) if n.beat >= 16], -25)
    s.play('flute', [n for n in N(T1, .65, up=24) if 16 <= n.beat < 32], -28)
    s.play('trumpet', [n for n in N(T1, .72, up=12) if n.beat >= 32], -25)
    s.play('tenor', [n for n in N(T1, .7) if n.beat >= 32], -28)
    s.play('bassoon', N("r:w | r:h r:e F3:e' D3:e' Bb2:e' | r:w | r:h r:e G3:e' E3:e' C3:e' | r:w | r:h r:e C3:e' F#3:e' A3:e' | r:w | r:h Bb3:e' G3:e' E3:q' | r:w | r:w | r:w | r:w |", .7), -28)
    s.play('chop', comp(ch, TICKS, 57, 76, 3, .7, seed='m1c'), -33)
    s.play('piano', comp(ch[4:], [[(0.5, .7, .3), (2.5, .8, .6)], [(1.5, .7, .4), (3.5, .75, .6)]], 55, 76, 4, .65, seed='m1p')[:-2], -30)
    s.play('violins', N("r:w | r:w | r:w | r:q G4:s A4:s Bb4:s C5:s D5:s E5:s F5:s G5:s A5:q' | r:w | r:w | r:w | r:q C5:s D5:s E5:s F5:s G5:s A5:s Bb5:s C6:s D6:q' | r:w | r:w | r:w | r:h F5:q'> r:q |", .7, art='spic'), -28)
    s.play('violas', pads(ch[4:-1], 53, 72, 3, .45), -31)
    s.typewriter(steps({'click': '7.45.6.4.65.3.4.|6.4.75.4.4.65...|7.45.6.4.65.3.4.|6.4.7.4.........'}), -30)
    s.hands([(15, 'tri', .7)], -33, name='bell', stand='office', pan=-.4, tune={'tri': -3}, ring=.5)
    swell(s, 4), swell(s, 8)


O1 = ("A3:e' A3:e' C4:q D4:e C4:e A3:q | F3:q' r:e G3:e A3:h | Ab3:e' Ab3:e' D4:q F4:e D4:e Bb3:q | Ab3:q' r:e F3:e D4:h | A3:e' A3:e' C4:q F4:e D4:e C4:q | Eb4:q. D4:e C4:q A3:q |"
      " Bb3:e D4:e F4:q A4:e F4:e D4:q | E4:q' r:e D4:e A3:h | C4:e' C4:e' E4:q G4:e E4:e C4:q | F#4:q. Eb4:e D4:q C4:q | Bb3:e D4:e F4:q D4:e C4:e Bb3:q | Db4:q' r:e C4:e Bb3:h |"
      " A3:e' A3:e' C4:q D4:e C4:e G4:q | F#4:q. Eb4:e D4:h | Bb3:e D4:e G4:e F4:e E4:e C4:e A3:e G3:e | F3:q' r:q F4:q'* r:q |")


def m1_own(s, N, ch):
    day.rhythm(s, 'm1-own', walk(ch, 28, 46, 'm1o', .52, 29), fills={7: day.B_FILL, 15: day.B_FILL2})
    s.play('twang', N(O1, .6), -28)
    s.play('clarinet', [n for n in N(O1, .5, up=12) if n.beat >= 32], -31)
    s.play('bassoon', N("r:w | r:h r:e C3:e' F3:e' A3:e' | r:w | r:h r:e F3:e' D3:e' Bb2:e' | r:w | r:w | r:w | r:h Bb3:e' G3:e' E3:q' | r:w | r:h r:e C3:e' F#3:e' A3:e' | r:w | r:h r:e Db3:e' F3:e' G3:e' | r:w | r:w | r:w | r:w |", .55), -32)
    s.play('vibes', comp(ch, [[(0.5, .7, 1.2), (2.5, .5, .4)], [(1.5, .7, 1.4)]], 60, 79, 3, .45, seed='m1ov'), -34)
    s.play('chop', comp(ch, TICKS, 57, 75, 3, .55, seed='m1oc'), -37)
    s.play('violas', pads(ch[8:], 53, 70, 3, .35), -36)


# ------------------------------------------------------------------ 2: The Inspection

CH2 = 'Bb | F7 | F7 | Bb | Gm | D7 | C7 | F7 | Bb | Eb6 | Cm7 F7 | Bb |'
T2 = ('Bb3:q.> Bb3:e D4:q Bb3:q | C4:q.> C4:e Eb4:h | A3:q.> A3:e C4:q Eb4:q | D4:h. r:q | Bb3:q.> Bb3:e D4:q G4:q | F#4:q. Eb4:e D4:h | E4:q. D4:e C4:q Bb3:q | A3:q C4:q F3:h |'
      ' Bb3:q.> Bb3:e D4:q F4:q | G4:q. F4:e Eb4:q C4:q | Bb3:q G3:q A3:q C4:q | Bb3:q\' r:h. |')


def m2_open(s, N, ch):
    m = steps({'march': '7..4447.7.4.7.44|7..4447.7.4.9...|7..4447.7.4.7.44|7.4.7.4.45678899' * 2 + '|7..4447.7.4.7.44|7..4447.7.4.9...|7.4.7.4.45678899|9.......9.......'})
    s.hands(m, -25, name='side drum', stand='tuba', pan=.2, depth=20, eq=(('hp', 140), ('peak', 220, 1, 2), ('hs', 7000, -2)), room=-5, hall=-15)
    s.hands([(b * 4 + x, 'bdrum', .8) for b in range(11) for x in (0, 2)] + [(44, 'bdrum', 1)], -27, name='bass drum', stand='timpani', eq=(('hp', 32), ('lp', 700)), room=-9)
    s.hands([(b * 4, 'clash', .75) for b in (0, 4, 8)] + [(44, 'clash', .9)], -30, name='cymbals', stand='timpani', ring=1.6, room=-7)
    s.play('tuba', N("Bb1:q' r:q F2:q' r:q | F2:q' r:q C2:q' r:q | F2:q' r:q C2:q' r:q | Bb1:q' r:q F2:q' r:q | G2:q' r:q D2:q' r:q | D2:q' r:q A2:q' r:q | C2:q' r:q G2:q' r:q | F2:q' r:q C2:q' r:q | Bb1:q' r:q F2:q' r:q | Eb2:q' r:q Bb1:q' r:q | C2:q' r:q F2:q' r:q | Bb1:q'> r:q Bb1:q' r:q |", .7), -25)
    off = comp(ch, [[(1, .7, .2), (3, .7, .2)]], 55, 71, 3, .65, seed='m2off')
    s.play('horn', off, -28)
    s.play('trombone', N(T2, .75), -24)
    s.play('trumpet', [n for n in N(T2, .72, up=12) if n.beat >= 16], -24.5)
    s.play('straight', [n for n in N(T2, .6, up=12) if n.beat < 16], -28)
    s.play('clarinet', [n for n in N(T2, .6, up=12)], -28)
    # overhead, and not in step
    p = ("r:w | r:w | r:w | r:q Bb5:e F5:e G5:e C6:q.- | Bb5:q' r:h. | r:h. A5:s Bb5:s C6:s D6:s | E6:e' D6:e' C6:q' r:h | r:h F6:s Eb6:s D6:s C6:s Bb5:s A5:s G5:s F5:s | r:w | r:q Bb5:s C6:s D6:s Eb6:s G6:q' r:q | r:w | r:q r:e Bb5:e F5:e G5:e Bb6:e' r:e |")
    s.play('piccolo', N(p, .65), -26)
    s.play('violas', pads(ch[4:-1], 53, 70, 3, .4), -33)
    s.play('timpani', N("Bb2:q r:h. | r:w | r:w | r:h F2:q F2:q | r:w | r:w | r:w | F2:e F2:e F2:e F2:e F2:s F2:s F2:s F2:s F2:s F2:s F2:s F2:s | Bb2:q r:h. | r:w | r:h F2:q r:q | Bb2:q r:h. |", .6), -28)


O2 = ('C4:q. C4:e A3:q F3:q | G3:q. A3:e C4:h | D4:q. D4:e Bb3:q Ab3:q | F3:h. r:q | C4:q. C4:e A3:q C4:q | Eb4:q. D4:e A3:h | D4:q. Bb3:e G3:q Bb3:q | E3:q G3:q C4:h |'
      " E4:q. E4:e C4:q A3:q | F#3:q. A3:e Eb4:q D4:q | G3:q. Bb3:e D4:q F4:q | Db4:q. Bb3:e G3:h | C4:q. C4:e A3:q F3:q | F#3:q. A3:e C4:q Eb4:q | D4:q Bb3:q E3:q G3:q | F3:q' r:q F4:q'* r:q |")


def m2_own(s, N, ch):
    s.play('tuba', [Note(c.beat + x, .5, r + u, .55, '', "'") for c in ch for r in [min(m for m in range(29, 41) if m % 12 == c.bass)] for x, u in ((0, 0), (2, 7 if (c.root + 7) % 12 in c.pcs() and r + 7 < 44 else 0)) if x < c.dur], -29)
    s.brushes(drummer('m2-own', [{'K': '6.......4.......', 'S': '4..2224.4.2.4.22', 'P': '....5.......5...'}, {'K': '6.......4.......', 'S': '4..2224.4.2.5...', 'P': '....5.......5...'}], 16, ghosts=.3, push=0, fills={7: day.B_FILL, 15: day.B_FILL}), -32)
    s.play('trombone', N(O2, .5), -29.5)
    s.play('clarinet', [n for n in N(O2, .5, up=12) if n.beat >= 32], -31)
    s.play('piccolo', N("r:w | r:w | r:w | r:q Bb5:e F5:e G5:e C6:q.- | A5:q' r:h. | r:w | r:w | r:h E5:s F5:s G5:s A5:s Bb5:q' | r:w | r:w | r:w | r:h F5:e' G5:e' Bb5:q' | r:w | r:w | r:w | r:q C6:e' A5:e' r:h |", .5), -32)
    s.play('horn', comp(ch, [[(1, .7, .2), (3, .7, .2)]], 54, 70, 3, .45, seed='m2oh'), -34)
    s.play('violas', pads(ch[8:], 53, 70, 3, .33), -36)
    s.play('softvibes', comp(ch, [[(2.5, .6, 1.2)], [(1.5, .6, 1.4)]], 60, 78, 3, .4, seed='m2ov'), -36)


# ------------------------------------------------------------------ 3: Low Tide

CH3 = 'Dm9 | G13 | Dm9 | A7b9 | Dm9 | G13 | Bbmaj9 | A7b9 | Gm9 | C13 | Em7b5 A7b9 | Dm69 |'
T3 = ('D3:q.- F3:e E3:e D3:e A2:q | B2:e D3:e F3:h.~ | D3:q.- F3:e A3:e G3:e F3:q | G3:e Bb3:e C#3:h.~ | D3:q.- F3:e E3:e D3:e C4:q | B3:e A3:e F3:h. | D3:e F3:e A3:q.- C4:e A3:q | Bb3:e G3:e E3:q C#3:h |'
      " Bb2:e D3:e F3:q.- A3:e F3:q | E3:e G3:e Bb3:q A3:h | G3:e Bb3:e D4:q C#4:e Bb3:e G3:q | F3:q' A2:e D3:e* E3:h~ |")


def mud(ch, who, vel=.55):
    out = []
    r = [[0, 1.5, 2.5], [0.5, 2, 3], [0, 1, 2.5, 3.5], [0.5, 1.5, 3]]
    for i, c in enumerate(ch):
        p = [m for m in range(55, 74) if m % 12 in c.pcs()]
        out += [Note(c.beat + x, .5, p[(i * 2 + k * 2) % len(p)], vel + .1 * (k == 0)) for k, x in enumerate(r[i % 4]) if x < c.dur]
    return out


def m3_open(s, N, ch):
    b = ("D2:q. A1:e r:e D2:e F2:q | G1:q. D2:e r:e G1:e B1:q | D2:q. A1:e r:e D2:e C2:q | A1:q. E2:e C#2:q A1:q | D2:q. A1:e r:e D2:e F2:q | G1:q. D2:e B1:q G1:q | Bb1:q. F2:e D2:q Bb1:q | A1:q. E2:e G2:q C#2:q |"
         " G1:q. D2:e r:e G2:e F2:q | C2:q. G2:e E2:q C2:q | E2:q Bb1:q A1:q C#2:q | D2:q. A1:e D2:h |")
    s.play('upbass', N(b, .65), -23)
    s.brushes(drummer('m3', [{'K': '7.........5.....', 'S': '....5.......6...', 'H': '....5.......5...', 'G': '.......2..2....2'}, {'K': '7.....4.........', 'S': '....5.......6..2', 'H': '....5.......5...', 'G': '..........2.....'}], 12, ghosts=.5, fills={3: {'K': '7...............', 'S': '....5...4.5.5656', 'H': '....5...........'}, 7: {'K': '7.....5.........', 'S': '....5.54.....5..', 'T': '........5.4.....', 'L': '............6.6.'}, 11: {'K': '7...............', 'S': '....5...........', 'D': '........4.......'}}), -27, stir=(0, 44, -31))
    s.play('marimba', mud(ch, 'm3'), -29)
    s.play('tenor', N(T3, .7, up=12), -22.5)
    s.play('bassoon', N("r:w | r:h r:e B2:e' D3:e' F3:e' | r:w | r:h r:e Bb2:e' G2:e' E2:e' | r:w | r:h r:e F3:e' D3:e' B2:e' | r:w | r:h A2:e' C#3:e' E3:q' | r:w | r:h Bb2:e' E3:e' G3:q' | r:w | D2:h. r:q |", .65), -27)
    s.play('jazzgtr', comp(ch, [[(1.5, .7, .3), (3, .6, .3)], [(0.5, .7, .5), (3.5, .6, .4)]], 55, 74, 3, .6, seed='m3g'), -30)
    s.play('harmon', N("r:w | r:w | r:w | r:w | r:w | r:h r:e D5:e E5:e F5:e | r:w | r:h r:e E5:e C#5:e Bb4:e | r:w | r:h r:e D5:e E5:q | r:w | r:w |", .55), -30)
    s.play('violas', pads(ch[4:], 53, 69, 3, .36), -31)
    s.play('softvibes', N('r:h. A4:q | r:w | r:w | r:h E5:h | r:w | r:w | r:h. D5:q | r:w | r:w | r:w | r:w | r:q A4:e D5:e E5:h |', .5), -31)
    s.hands([(b * 4 + x, n, v) for b in range(12) for x, n, v in ((0.5, 'bongoH', .5), (1.75, 'bongoL', .4), (2.5, 'bongoH', .6), (3.25, 'bongoL', .45))], -33, name='bongos', pan=.4, eq=(('hp', 150), ('peak', 420, 1, -2)))
    s.bed('celli', 'sus', [50, 57], 0, 12, -37, lp=800, hp=100)


O3 = ('D3:q.- F3:e E3:e D3:e A2:q | r:w | B2:e D3:e F3:h.~ | r:h r:e A3:e G3:q | D3:q.- F3:e A3:e G3:e F3:q | D3:e F3:e A3:q.- C4:e A3:q | G3:e Bb3:e D4:h.~ | C#3:e E3:e G3:h. | A2:e D3:e F3:q.- E3:e D3:q | C3:e Eb3:e F#3:h.~ |'
      " Bb2:e D3:e F3:q.- A3:e F3:q | E3:e G3:e Bb3:q A3:h | C3:e F3:e A3:q.- G3:e E3:q | D3:e F3:e A3:h. | G3:e Bb3:e D4:q C#4:e Bb3:e G3:q | F3:q' A2:e D3:e* E3:h~ |")


def m3_own(s, N, ch):
    b = ("D2:q. A1:e r:e D2:e F2:q | D2:q. A1:e C2:q A1:q | G1:q. D2:e r:e G1:e B1:q | G1:q. D2:e F2:q D2:q | D2:q. A1:e r:e D2:e F2:q | Bb1:q. F2:e D2:q Bb1:q | E2:q. Bb1:e G1:q Bb1:q | A1:q. E2:e C#2:q A1:q |"
         " D2:q. A1:e r:e D2:e C2:q | F#2:q. D2:e C2:q A1:q | G1:q. D2:e r:e G1:e Bb1:q | C2:q. G2:e E2:q C2:q | F2:q. C2:e A1:q C2:q | Bb1:q. F2:e D2:q F2:q | E2:q Bb1:q A1:q C#2:q | D2:q. A1:e D2:q r:q |")
    day.rhythm(s, 'm3-own', N(b, .55), fills={7: day.B_FILL2, 15: day.B_FILL})
    s.play('twang', N(O3, .58, up=12), -28)
    s.play('marimba', mud(ch, 'm3o', .42), -33)
    s.play('oboe', N("r:w | r:h r:e A4:e C5:e E5:e | r:w | r:w | r:w | r:w | r:w | r:h r:e Bb4:e' C#5:e' E5:e' | r:w | r:h r:e A4:e' C5:e' Eb5:e' | r:w | r:w | r:w | r:h r:e A4:e' D5:e' F5:e' | r:w | r:w |", .45), -34)
    s.play('softvibes', pads(ch, 58, 76, 2, .36), -36)
    s.play('violas', pads(ch[8:], 53, 69, 3, .33), -36)


# ------------------------------------------------------------------ 4: Watch Your Steppe

CH4 = 'Dm9 | Bbmaj9 | Gm9 | A7b9 | Dm9 | Ebmaj7 | Gm9 | A7b9 | Bbmaj9 | Gm9 | Em7b5*3 A7b9*2 | Dm69 |'
T4 = ('D3:q. A3:e A3:h.- | Bb3:q. A3:e F3:h. | G3:q. D4:e D4:h.- | C#4:q. Bb3:e A3:h. | D3:q. A3:e D4:h.- | Eb4:q. D4:e Bb3:h. | G3:q. Bb3:e F4:h.- | E4:q. C#4:e A3:h. |'
      ' F4:q. D4:e Bb3:h.- | D4:q. Bb3:e G3:h. | Bb3:e G3:e E3:q D3:q C#3:q A3:q | D3:h.- r:h |')
FIVES = [{'K': '8.....5.......6.....', 'S': '........6.......6...', 'D': '6...5...6.5...6...5.', 'G': '...2......2......2.2'}, {'K': '8.........5...6.....', 'S': '........6.......6..2', 'D': '6...5...6.5...6.5...', 'G': '.2....2.............'}]


def sonar(bars, note, bar=5.0, vel=.6):
    """The bell that asks, and what comes back."""
    return [Note(b * bar + x, 1.5, note + u, v) for b in bars for x, u, v in ((0, 0, vel), (0.75, 0, vel * .45), (3.5, -7, vel * .3))]


def m4_open(s, N, ch):
    s.play('upbass', night.low(ch, [[(0, '1', 1.4, .7), (1.5, '5', .5, .5), (2, '8', 1.4, .6), (3.5, '7', .9, .55), (4.5, '5', .5, .5)], [(0, '1', 1.4, .7), (2, '3', 1, .55), (3, '5', .5, .5), (3.5, '8', 1.4, .6)]]), -24)
    s.sticks(drummer('m4', FIVES, 8, 20, bar=5.0, per=20, open_=0, ghosts=.5, crash=(0, 4), fills={3: {'K': '8.....5.............', 'S': '........6...4.5.5678', 'D': '6...5...6...........'}, 7: {'K': '8...................', 'D': '6...................'}}), -24, room=-6)
    s.brushes(drummer('m4b', night.BRUSH, 4, bar=5.0, per=20, open_=0, ghosts=.4), -29, stir=(0, 20, -32))
    s.play('softvibes', sonar(range(12), 86), -27, name='the bell that asks', echo=(.96, .35, -12))
    s.play('harmon', N(T4, .7, up=12), -23, eq=(('hp', 260), ('peak', 2500, 1.1, -5), ('hs', 7000, -3)))
    s.play('trombone', [n for n in N(T4, .65) if n.beat >= 20], -26)
    s.play('bassoon', N("r:w r:q | r:h. F3:e' D3:e' Bb2:q' | r:w r:q | r:h. E3:e' C#3:e' A2:q' | r:w r:q | r:h. G3:e' Eb3:e' Bb2:q' | r:w r:q | r:h. G3:e' E3:e' C#3:q' | r:w r:q | r:h. D3:e' Bb2:e' G2:q' | r:w r:q | r:w r:q |", .65), -27)
    s.play('violins', N("r:w r:q | r:w r:q | r:w r:q | r:w r:q | @.3 [D5 F5]:w+q- | /@.5 [D5 G5]:w+q- | [D5 F5]:w+q- | /@.75 [C#5 G5]:w+q | @.6 [D5 A5]:w+q- | [D5 G5]:w+q- | [D5 G5]:h.- [C#5 G5]:h- | @.3 [D5 F5]:h. r:h |", .4), -28)
    s.play('violas', [Note(n.beat, n.dur, n.midi, .35, 'trem', '-') for n in pads(ch, 53, 69, 2, .35)], -31)
    s.play('twang', N("r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:h. A3:e D4:e E4:q | r:w r:q | r:h. D4:e F4:e A4:q | r:w r:q | r:h. F4:e D4:e A3:q | r:w r:q | r:w r:q | r:q D3:e A3:e D4:e E4:e A4:h~ |", .6), -28)
    s.play('timpani', N('D3:q r:h. r:q | r:w r:q | r:w r:q | A2:q r:h. r:q | D3:q r:h. r:q | r:w r:q | r:w r:q | A2:e A2:e A2:e A2:e A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:q | Bb2:q r:h. r:q | r:w r:q | r:w r:q | D3:q r:h. r:q |', .55), -28)
    s.bed('glass', 'sus', [74, 81], 0, 12, -38, name='glasses', lp=4500, hp=500)
    s.bed('celli', 'sus', [38, 45, 50], 0, 12, -35, lp=600, hp=60)


O4 = ('D3:q. A3:e A3:h.- | F3:q. E3:e D3:h. | Bb2:q. F3:e A3:h.- | C4:q. A3:e F3:h. | G3:q. D4:e D4:h.- | Bb3:q. A3:e F3:h. | C#3:q. G3:e Bb3:h.- | A3:q. G3:e E3:h. | D3:q. A3:e D4:h.- | E4:q. D4:e A3:h. |'
      ' Eb3:q. Bb3:e D4:h.- | G3:q. F3:e D3:h. | G3:q. Bb3:e F4:h.- | E3:q. G3:e D4:h. | C#4:q. Bb3:e G3:h. | D3:h.- r:h |')


def m4_own(s, N, ch):
    night.rhythm(s, 'm4-own', night.low(ch, [[(0, '1', 1.4, .55), (2, '5', 1.4, .45), (3.5, '8', 1, .5)], [(0, '1', 1.4, .55), (2, '3', 1, .48), (3.5, '5', 1.2, .45)]]))
    s.play('trombone', N(O4, .45), -28.5)
    s.play('softvibes', sonar(range(16), 81, vel=.5), -33, name='the bell that asks', echo=(.96, .3, -14))
    s.play('celli', comp(ch, [[(0.5, .6, .5), (2, .5, .5)], [(1.5, .6, .5), (3.5, .6, .5)]], 48, 64, 2, .5, seed='m4op', art='pizz', bar=5.0), -34, patch=dict(ring=True))
    s.play('clarinet', N("r:w r:q | r:h. A4:e' D5:e' E5:q' | r:w r:q | r:h. A4:e' C5:e' D5:q' | r:w r:q | r:w r:q | r:w r:q | r:h. G4:e' Bb4:e' C#5:q' | r:w r:q | r:h. F5:e' E5:e' A4:q' | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:h. E5:e' D5:e' B4:q' |", .45), -34)
    s.play('violas', pads(ch, 53, 69, 2, .3), -36)


# ------------------------------------------------------------------ 5: The Dachshund Exchange

CH5 = 'Gm | Gm | D7 | D7 | D7b9 | D7 | Gm | Gm | G7 | G7 | Cm | Cm | Cm6 | Gm | D7 | Gm |'
T5 = ("G2:e' A2:e' Bb2:q' D3:q' | G3:q F#3:e G3:e D3:q | C3:e' D3:e' Eb3:q' C3:q' | A2:h F#2:q | Eb3:e' D3:e' C3:q' A2:q' | F#2:q A2:q C3:q | Bb2:q. A2:e Bb2:e C3:e | D3:h r:q | B2:e' D3:e' F3:q' Ab3:q' | G3:q. F3:e D3:q |"
      " Eb3:e' F3:e' G3:q' C4:q' | Bb3:q G3:h | A3:q. G3:e Eb3:q | D3:e Bb2:e G2:q D3:q | C3:e' A2:e' F#2:q' A2:q' | G2:q' r:q G2:q'* |")


def m5_open(s, N, ch):
    bs = [min(m for m in range(31, 43) if m % 12 == c.bass) for c in ch]
    s.play('upbass', [Note(c.beat, 1.5, b if i % 2 == 0 or b + 7 > 45 else b + 7, .65) for i, (c, b) in enumerate(zip(ch, bs))], -25)
    s.play('harpsi', comp(ch[:-1], [[(1, .7, .25), (2, .6, .25)]], 55, 72, 3, .6, seed='m5h', bar=3.0), -29)
    s.play('celli', comp(ch[:-1], [[(1, .7, .3), (2, .6, .3)]], 48, 63, 2, .6, seed='m5c', bar=3.0, art='pizz'), -29, patch=dict(ring=True))
    s.play('bassoon', N(T5, .75), -22.5)
    s.play('clarinet', [n for n in N(T5, .68, up=24) if n.beat >= 24], -25)
    s.play('flute', N("r:h. | r:h. | r:h. | r:q D5:e' F#5:e' A5:q' | r:h. | r:h. | r:h. | r:q G5:e' F#5:e' G5:q' | r:h. | r:h B5:e' D6:e' | r:h. | r:q Eb6:s D6:s C6:s Bb5:s G5:q' | r:h. | r:h. | r:h. | r:q D6:q' G5:q'* |", .62), -27)
    s.play('violins', N("@.3 [D4 Bb4]:h.- | [D4 Bb4]:h. | [C4 A4]:h.- | [C4 F#4]:h. | [C4 A4]:h.- | [C4 F#4]:h. | [D4 Bb4]:h.- | [D4 G4]:h. | @.6 B4:h D5:q- | F5:h D5:q- | Eb5:h G5:q- | C6:h Bb5:q- | A5:h Eb5:q- | D5:h Bb4:q- | C5:q A4:q F#4:q- | G4:h r:q |", .4), -26.5)
    s.play('harp', rolled(ch[8:15], 50, 82, .45, .5, 4), -29)
    # his nails on the boards, and the two governments' rubber stamps
    s.hands([(b * 3 + x, 'click', v) for b in range(16) for x, v in ((0, .6), (.5, .4), (1, .5), (1.5, .35), (2, .5))], -34, name='paws', stand='office', pan=.2, tune={'click': 5}, eq=(('hp', 600),))
    s.hands([(23, 'stampdrum', .8), (46, 'stampdrum', .9)], -27, name='rubber stamps', stand='office', tune={'stampdrum': 8}, eq=(('hp', 60), ('lp', 3200)), room=-8)
    s.hands([(b * 3 + x, 'tri', .5) for b in (3, 7, 11) for x in (2,)], -36, name='triangle', pan=-.4)


O5 = ("D3:e' E3:e' F3:q' A3:q' D4:q' | C#4:e D4:e A3:q F3:h | B2:e' D3:e' F3:q' A3:q' B3:q' | G3:e A3:e F3:q D3:h | D3:e' E3:e' F3:q' A3:q' E4:q' | D4:e C4:e A3:q F3:h | G3:e' Bb3:e' D4:q' Bb3:q' G3:q' | C#3:e E3:e G3:q Bb3:h |"
      " A2:e' D3:e' F3:q' E3:q' D3:q' | C3:e Eb3:e D3:q F#3:h | G2:e' Bb2:e' D3:q' F3:q' D3:q' | E3:e D3:e C3:q Bb2:h | A2:e' C3:e' F3:q' E3:q' C3:q' | D3:e C3:e A2:q F2:h | G2:e' Bb2:e' D3:q' C#3:e' Bb2:e' G2:q' | D3:q' r:q D3:q'* r:q |")


def m5_own(s, N, ch):
    day.rhythm(s, 'm5-own', [Note(n.beat, n.dur * .6, n.midi, n.vel, '', "'") for n in walk(ch, 28, 45, 'm5o', .52, 38) if (n.beat % 4) in (0, 2, 3)], stir=False)
    s.play('bassoon', N(O5, .58), -28)
    s.play('clarinet', [n for n in N(O5, .48, up=12) if n.beat >= 32], -32)
    s.play('harpsi', comp(ch, [[(1, .7, .25), (3, .7, .25)]], 57, 74, 3, .45, seed='m5oh'), -35)
    s.play('celli', comp(ch, [[(0, .6, .5), (2.5, .5, .5)], [(1.5, .6, .5), (3, .6, .5)]], 48, 64, 2, .5, seed='m5op', art='pizz'), -35, patch=dict(ring=True))
    s.play('flute', N("r:w | r:h A4:e' D5:e' F5:q' | r:w | r:h B4:e' D5:e' F5:q' | r:w | r:h. D5:e' F5:e' | r:w | r:h E5:e' C#5:e' A4:q' | r:w | r:h A4:e' C5:e' Eb5:q' | r:w | r:h. E5:e' G5:e' | r:w | r:h A4:e' D5:e' F5:q' | r:w | r:w |", .48), -33)
    s.play('violas', pads(ch[4:], 53, 69, 3, .32), -37)
    s.hands([(b * 4 + x, 'click', v) for b in range(16) for x, v in ((0, .5), (.5, .35), (1, .45), (1.5, .3), (2, .5))], -42, name='paws', stand='office', pan=.2, tune={'click': 5}, eq=(('hp', 600),))


# ------------------------------------------------------------------ 6: The Last Ferry

CH6 = 'Gm9 | Gm9 | Ebmaj9 | Ebmaj9 | Cm9 | Cm9 | D7sus | D7b9 | Gm9 | Ebmaj9 | Cm7 D7b9 | Gm |'
T6 = ('G3:h.- A3:e- Bb3:e- | D4:h- C4:q- Bb3:q- | G3:h.- Bb3:e- D4:e- | F4:h- Eb4:q- D4:q- | C4:h.- D4:e- Eb4:e- | G4:h- F4:q- Eb4:q- | D4:h.- C4:q- | A3:h- F#3:h | Bb3:h.- A3:e- Bb3:e- | G4:h- F4:q- Eb4:q- | D4:q.- C4:e- Eb4:q- F#3:q- | G3:w |')


def m6_open(s, N, ch):
    wave = []
    for i, c in enumerate(ch[:-1]):
        p = [m for m in range(55, 80) if m % 12 in c.pcs() and (m - c.root) % 12 != 1]
        for k in range(int(c.dur * 4)):
            j = (0, 1, 2, 3, 4, 3, 2, 1)[k % 8]
            wave.append(Note(c.beat + k * .25, .25, p[j + (i % 2)], .5 + .12 * (k % 4 == 0) + .02 * i, 'spic'))
    s.play('violas', wave, -26)
    s.play('celli', N(T6, .62), -23)
    s.play('horn', [n for n in N(T6, .6) if n.beat >= 16], -26)
    s.play('violins', [n for n in N(T6, .72, up=12) if n.beat >= 16], -22.5)
    s.play('violins', [n for n in N(T6, .75, up=24) if n.beat >= 32], -26, name='violins above', pan=-.5)
    s.play('arcobass', [Note(c.beat, c.dur, min(m for m in range(31, 43) if m % 12 == c.bass), .55, '', '-') for c in ch], -26)
    s.play('timpani', N('@.35 G2:q r:h. | r:h. G2:e G2:e | @.4 G2:q r:h. | r:h. G2:e G2:e | @.5 C3:q r:h. | r:h. C3:e C3:e | D3:q r:q D3:q r:q | @.4 D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s D3:s /@.9 | G2:q r:h. | r:h G2:q r:q | C3:q r:q D3:q r:q | G2:q r:h. |', .5), -26)
    s.play('trombone', N('r:w | r:w | r:w | r:w | r:w | r:w | @.3 [A2 D3]:w- | /@.8 [C3 F#3]:w | [Bb2 D3]:w- | [Bb2 G3]:w- | [Bb2 Eb3]:h- [A2 F#3]:h- | [Bb2 D3]:h. r:q |', .5), -28)
    s.play('clarinet', N("r:w | r:h r:e D5:e G5:e A5:e | r:w | r:h r:e D5:e G5:e Bb5:e | r:w | r:h r:e Eb5:e G5:e Bb5:e | r:w | r:w | r:w | r:w | r:w | r:w |", .5), -29)
    s.hands([(28, 'cymlong', .8), (32, 'clash', .6)], -29, name='cymbal', stand='timpani', studio=None, hall=-13)
    s.play('harp', rolled(ch[8:11], 48, 84, .55, .25, 8) + N('r:w | ' * 11 + 'G3:e D4:e G4:e Bb4:e D5:h |', .5), -28)
    s.bed('violins', 'sus', [55, 62, 67], 0, 12, -36, name='weather', lp=1400, hp=200)
    s.bed('celli', 'sus', [43, 50], 0, 12, -35, name='weather below', lp=700, hp=70)


O6 = ('G4:h.- A4:e- Bb4:e- D5:q- | D5:h.- C5:q- Bb4:q- | E4:h.- G4:e- Bb4:e- A4:q- | G4:h.- E4:h | A4:h.- C5:e- E5:e- G5:q- | E5:h.- D5:q- C5:q- | D5:h.- F5:h- | E5:h.- C#5:h- | Bb4:h.- D5:e- F5:e- A5:q- | G5:h.- F5:q- D5:q- |'
      ' E5:h.- C5:h- | Eb5:h.- D5:h- | D5:h.- C5:e- Bb4:e- A4:q- | G4:h.- Bb4:h- | A4:h.- G4:e- E4:e- C4:q- | D4:h.- C#4:h |')


def m6_own(s, N, ch):
    night.rhythm(s, 'm6-own', night.low(ch, [[(0, '1', 1.9, .55), (2, '5', 1.4, .45), (3.5, '8', 1.4, .48)], [(0, '1', 1.9, .5), (3.5, '5', 1.4, .45)]]), level=-36)
    s.play('horn', [n for n in N(O6, .45, up=-12) if n.beat < 40], -28.5)
    s.play('violins', [n for n in N(O6, .5) if n.beat >= 40], -28)
    s.play('celli', [n for n in N(O6, .4, up=-12) if n.beat >= 40], -32)
    s.play('violas', [Note(n.beat, n.dur, n.midi, .3, 'trem', '-') for n in pads(ch, 55, 70, 2, .3)], -36)
    s.play('harp', rolled(ch, 50, 82, .38, .5, 5), -34)
    s.play('clarinet', N("r:w r:q | r:h. D5:e- F5:e- A5:q- | r:w r:q | r:h. Bb4:e- E5:e- G5:q- | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:h. G4:e- E5:e- C5:q- | r:w r:q | r:w r:q | r:h. E5:e- D5:e- C5:q- | r:w r:q | r:w r:q |", .4), -35)


# ------------------------------------------------------------------ 7: Elevenses

CH7 = 'F | F | C7 | C7 | Gm7 | C7 | F | D7 | Bb | Bbm6 | Am7 D7 | Gm7 C7 | F | D7b9 | Gm7 C7 | F |'
T7 = ("F4:q' C4:e D4:e C4:q' A3:q' | F3:e G3:e A3:e C4:e F4:q r:q | E4:q' C4:e D4:e C4:q' Bb3:q' | G3:e A3:e Bb3:e C4:e E4:q r:q | D4:q' Bb3:e C4:e Bb3:q' G3:q' | E3:e G3:e Bb3:e D4:e C4:q r:q | A3:e C4:e F4:q.- E4:e C4:q | F#4:q D4:q A3:h |"
      " Bb3:e D4:e F4:q D4:e F4:e G4:q | G4:q' F4:q' Db4:h | C4:e E4:e G4:q F#4:e E4:e C4:q | Bb3:e D4:e F4:q E4:e D4:e C4:q | F4:q' C4:e D4:e C4:q' A3:q' | F#3:e A3:e C4:e Eb4:e D4:q r:q | Bb3:e D4:e G4:e F4:e E4:e C4:e A3:e G3:e | F3:q' r:q F4:q'> r:q |")


def cups(bars, bar=4.0, v=.5):
    return [(b * bar + x, 'fingcym', v * w) for b in bars for x, w in ((1, 1), (3, .8), (3.5, .5))]


def m7_open(s, N, ch):
    bs = [Note(c.beat + x, .6, r + u, .65, '', "'") for c in ch for r in [min(m for m in range(29, 41) if m % 12 == c.bass)] for x, u in ((0, 0), (2, -5 if r - 5 >= 28 else 7)) if x < c.dur and c.beat < 60]
    s.play('upbass', bs + N('r:w | ' * 15 + "F1:q' r:q F1:q'> r:q |", .7), -25)
    s.play('tuba', [n for n in bs if n.beat >= 32], -28)
    s.sticks(drummer('m7', [{'K': '7.......6.......', 'X': '....6.......6...', 'H': '5.3.5.3.5.3.5.3.'}, {'K': '7.......6.....4.', 'X': '....6.......6...', 'H': '5.3.5.3.5.3.5.3.'}], 8, ghosts=.2, push=0, fills={7: F_IN}) + drummer('m7b', [{'K': '8.......7.......', 'S': '....7.......7...', 'H': '6.4.6.4.6.4.6.4.', 'G': '.......2.......2'}], 8, 32, ghosts=.4, push=0, crash=(0, 4), fills={3: F_UP, 7: F_END}), -23.5)
    s.play('clarinet', [n for n in N(T7, .72, up=12) if n.beat < 32], -24)
    s.play('glock', [n for n in N(T7, .5, up=24 + 12) if n.beat < 32 and n.dur >= .9], -33)
    s.play('trumpet', [n for n in N(T7, .72, up=12) if n.beat >= 32], -24.5)
    s.play('violins', [n for n in N(T7, .7, up=24) if n.beat >= 32], -25)
    s.play('tenor', [n for n in N(T7, .65) if n.beat >= 32 and n.midi >= 44], -28)
    s.play('piano', comp(ch[:-1], [[(1, .7, .25), (3, .7, .25)]], 57, 76, 4, .62, seed='m7p'), -28.5)
    s.play('chop', comp(ch[:-1], [[(1, .8, .2), (3, .8, .2)]], 57, 74, 3, .6, seed='m7c'), -33)
    s.play('flute', N("r:w | r:h. G5:e' A5:e' | Bb5:q' r:h. | r:h. G5:e' A5:e' | Bb5:q' r:h. | r:h. C6:s Bb5:s A5:s G5:s | A5:q' r:h. | r:q A5:e3' C6:e3' D6:e3' F#6:q' r:q | r:w | r:w | r:w | r:w | r:q C6:e' D6:e' F6:q' r:q | r:w | r:w | r:q C6:e' D6:e' F6:q' r:q |", .6), -28)
    # the ship says something about it, from a deck below
    s.play('trombone', N("r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | [F3 Db4]:q'> [F3 Db4]:q'> r:h | r:w | r:w | r:w | [F#3 C4]:q'> [F#3 C4]:q'> r:h | r:w | r:q r:q [F3 A3]:q'> r:q |", .7), -27)
    s.hands(cups(range(16)), -31, name='cups', stand='office', pan=.45, tune={'fingcym': -5}, ring=.3, eq=(('hp', 900), ('hs', 9000, -4)))
    s.play('harp', rolled(ch[8:13], 53, 84, .45), -32)
    swell(s, 8)


O7 = ("F4:q' C4:e D4:e C4:q' A3:q' | F3:e G3:e A3:e C4:e D4:q r:q | D4:q' Bb3:e C4:e Bb3:q' Ab3:q' | F3:e Ab3:e Bb3:e D4:e F4:q r:q | F4:q' C4:e D4:e C4:q' A3:q' | F#3:e A3:e C4:e Eb4:e D4:q r:q | D4:q' Bb3:e C4:e Bb3:q' G3:q' | E3:e G3:e Bb3:e D4:e C4:q r:q |"
      " E4:q' C4:e D4:e C4:q' A3:q' | F#3:e A3:e C4:e D4:e Eb4:q r:q | D4:q' Bb3:e C4:e Bb3:q' F3:q' | G3:e Bb3:e Db4:e F4:e G4:q r:q | F4:q' C4:e D4:e C4:q' A3:q' | Eb4:q' C4:e D4:e C4:q' A3:q' | Bb3:e D4:e G4:e F4:e E4:e C4:e A3:e G3:e | F3:q' r:q F4:q'* r:q |")


def m7_own(s, N, ch):
    b = [Note(c.beat + x, .6, r + u, .55, '', "'") for c in ch for r in [min(m for m in range(29, 41) if m % 12 == c.bass)] for x, u in ((0, 0), (2, -5 if r - 5 >= 28 else 7)) if x < c.dur]
    day.rhythm(s, 'm7-own', b, stir=False)
    s.play('alto', [n for n in N(O7, .5, up=12) if n.beat < 32], -29)
    s.play('clarinet', [n for n in N(O7, .52, up=12) if n.beat >= 32], -28.5)
    s.play('glock', [n for n in N(O7, .35, up=24) if n.dur >= .9 and n.beat >= 32 and n.midi >= 79], -40)
    s.play('piano', comp(ch, [[(1, .6, .25), (3, .6, .25)]], 57, 76, 3, .42, seed='m7op'), -33)
    s.play('flute', N("r:w | r:h. G5:e' A5:e' | r:w | r:h. Ab5:e' D6:e' | r:w | r:h. C6:e' A5:e' | r:w | r:h. G5:e' A5:e' | r:w | r:h. D6:e' C6:e' | r:w | r:h. Bb5:e' G5:e' | r:w | r:w | r:w | r:q C6:e' D6:e' r:h |", .45), -33)
    s.hands(cups(range(16), v=.4), -41, name='cups', stand='office', pan=.45, tune={'fingcym': -5}, ring=.3, eq=(('hp', 900), ('hs', 9000, -4)))
    s.play('violas', pads(ch[8:], 53, 70, 3, .33), -36)


# ------------------------------------------------------------------ 8: Casemate Closed

CH8 = 'Dm | Dm9 | Bbmaj7 | A7b9 | Dm | Gm6 | Em7b5 | A7b9 | Bbmaj9 | Gm9 | Em7b5 A7b9 | Dm |'
T8 = ('D2:h- F2:q- E2:q- | D2:q.- A2:e- A2:h | Bb2:h- A2:q- F2:q- | G2:q.- E2:e- C#2:h | D2:h- F2:q- A2:q- | Bb2:q.- A2:e- G2:h | Bb2:h- D3:q- E3:q- | C#3:q.- Bb2:e- A2:h | D3:h- F3:q- C3:q- | Bb2:q.- A2:e- G2:h | G2:q- Bb2:q- A2:q- C#2:q- | D2:w |')


def m8_open(s, N, ch):
    s.play('celli', N(T8, .62, up=12), -22)
    s.play('bassoon', [n for n in N(T8, .5, up=12) if n.beat >= 16], -28)
    s.play('arcobass', [Note(c.beat, c.dur, min(m for m in range(28, 40) if m % 12 == c.bass), .45, '', '-') for c in ch], -26)
    # a pulse behind the wall
    s.hands([(b * 4 + x, 'bdrum', v) for b in range(12) for x, v in ((0, .5), (.75, .3))], -27, name='a pulse', stand='timpani', tune={'bdrum': -2}, eq=(('hp', 32), ('lp', 220)), room=-12, hall=-14)
    s.play('violas', N('@.2 [F4 A4]:w- | [E4 A4]:w- | [D4 A4]:w- | /@.45 [C#4 Bb4]:w | @.25 [D4 A4]:w- | [E4 Bb4]:w- | [E4 Bb4]:w- | /@.6 [E4 C#5]:w | @.45 [D4 A4]:w- | [D4 Bb4]:w- | [D4 Bb4]:h- [C#4 Bb4]:h- | @.2 [D4 A4]:h. r:q |', .3, art='trem'), -29, pan=0)
    s.play('violins', N('r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | @.4 F5:h- A5:q- F5:q- | D5:q.- F5:e- Bb5:h- | Bb5:q- G5:q- E5:q- C#5:q- | D5:w |', .5), -25.5)
    s.play('softvibes', N("r:h. A4:e D5:e | r:w | r:h. D5:e F5:e | r:h E5:h | r:h. A4:e D5:e | r:w | r:h. E5:e G5:e | r:h Bb5:h | r:w | r:w | r:w | r:q A4:e D5:e F5:h |", .45), -29)
    s.play('harmon', N("r:w | r:h r:e E5:e F5:e A5:e | r:w | r:w | r:w | r:h r:e D5:e E5:e G5:e | r:w | r:w | r:w | r:w | r:w | r:w |", .5), -30)
    s.play('timpani', N('r:w | r:w | r:w | @.2 A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s /@.6 A2:q r:q | D3:q r:h. | r:w | r:w | @.25 A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s A2:s /@.85 | Bb2:q r:h. | r:w | r:h A2:q r:q | D3:q r:h. |', .5), -27)
    # keys, somewhere along the passage
    s.hands([(b * 4 + x, 'fingcym', v) for b in (1, 5, 10) for x, v in ((2.25, .4), (2.5, .3), (2.875, .5))], -36, name='keys', stand='hands', pan=-.6, tune={'fingcym': -9}, ring=.25, eq=(('hp', 1500),), hall=-10)
    s.bed('glass', 'sus', [69, 74, 77], 0, 12, -36, name='glasses', lp=3500, hp=400)
    s.bed('celli', 'sus', [38, 45], 0, 12, -33, lp=450, hp=50)


O8 = ('D2:h.- F2:q- E2:q- | D2:h.- A2:h- | Bb2:h.- A2:q- F2:q- | D2:h.- r:h | G2:h.- Bb2:q- A2:q- | G2:h.- D2:h- | C#2:h.- E2:q- G2:q- | Bb2:h.- A2:h | D2:h.- F2:q- A2:q- | D3:h.- A2:h- | Eb2:h.- G2:q- Bb2:q- | D3:h.- Bb2:h- | Bb2:h.- A2:q- G2:q- | G2:h.- E2:h- | C#2:h.- E2:q- Bb2:q- | A2:h.- r:h |')


def m8_own(s, N, ch):
    s.play('upbass', night.low(ch, [[(0, '1', .5, .5), (2, '1', .4, .4), (3.5, '5', .4, .45)], [(0, '1', .5, .5), (3.5, '8', .4, .45)]]), -30)
    s.brushes(drummer('m8-own', [{'P': '........5.....5.....', 'K': '5..3................', 'G': '...........2........'}], 16, bar=5.0, per=20, open_=0, ghosts=.4, push=0), -38)
    s.play('celli', N(O8, .48, up=12), -28)
    s.play('softvibes', N('r:w r:q | r:h. A4:e D5:e E5:q | r:w r:q | r:h. F4:e A4:e D5:q | r:w r:q | r:h. D5:e F5:e A5:q | r:w r:q | r:h. E5:e C#5:e G4:q | r:w r:q | r:h. E5:e F5:e A5:q | r:w r:q | r:h. Bb4:e D5:e G5:q | r:w r:q | r:h. Bb4:e E5:e G5:q | r:w r:q | r:h. A4:e E5:e B5:q |', .42), -33)
    s.play('violas', [Note(n.beat, n.dur, n.midi, .28, 'trem', '-') for n in pads(ch, 55, 70, 2, .28)], -36, pan=0)
    s.hands([(b * 5 + x, 'fingcym', v) for b in (3, 7, 11, 15) for x, v in ((2.25, .4), (2.5, .3), (2.875, .5))], -45, name='keys', pan=-.6, tune={'fingcym': -9}, ring=.25, eq=(('hp', 1500),), hall=-10)
    s.bed('glass', 'sus', [69, 74], 0, 16, -41, name='glasses', lp=3500, hp=400)
    s.bed('celli', 'sus', [38, 45], 0, 16, -39, name='the dark', lp=500, hp=60)


# ------------------------------------------------------------------ 9: A Gull On A Post

CH9 = 'Bbmaj9 | Gm9 | Ebmaj9 | F13 | Bbmaj9 | Gm9 | Cm9 | F13 | Dm7 | G7b9 | Cm7 F13 | Bb69 |'
T9 = ('F3:q.- G3:e- D4:h- | Bb3:q.- A3:e- F3:h | G3:q.- Bb3:e- D4:h- | C4:h.- r:q | F3:q.- G3:e- F4:h- | D4:q.- Bb3:e- A3:h | G3:q.- Bb3:e- Eb4:q- D4:q- | C4:h- A3:h | D4:q.- C4:e- A3:q- F3:q- | F4:q.- D4:e- B3:h | Eb4:q- D4:q- C4:q- A3:q- | Bb3:w |')


def m9_open(s, N, ch):
    # triplets at an upright piano, as every dance band had them that year
    tri = []
    last = None
    from studio.band import voicing
    for c in ch[:-1]:
        last = voicing(c, 58, 74, 3, last)
        for k in range(int(c.dur * 3)):
            tri += [Note(c.beat + k / 3, .3, m, .45 + .1 * (k % 3 == 0)) for m in last]
    s.play('upright', tri + N('r:w | ' * 11 + '[Bb2 F3 D4 G4]:w |', .5), -27, eq=(('hp', 160), ('peak', 350, .9, -3), ('hs', 5000, -3)))
    s.play('ebass', N('Bb1:q. Bb1:e D2:q F2:q | G1:q. G1:e Bb1:q D2:q | Eb2:q. Eb2:e G2:q Bb1:q | F1:q. F1:e A1:q C2:q | Bb1:q. Bb1:e D2:q F2:q | G1:q. G1:e Bb1:q D2:q | C2:q. C2:e Eb2:q G2:q | F2:q. C2:e A1:q F1:q | D2:q. D2:e F2:q A2:q | G2:q. D2:e B1:q G1:q | C2:q G2:q F2:q C2:q | Bb1:w |', .62), -25)
    s.brushes(drummer('m9', [{'K': '6.....4.6.......', 'S': '....6.......6...', 'H': '4...4...4...4...'}], 12, ghosts=.2, push=0, fills={7: {'K': '6.....4.........', 'S': '....6...4.5.5656', 'H': '4...4...........'}, 11: {'K': '6...............', 'D': '5...............'}}), -28)
    s.play('twang', N(T9, .7), -22, trem=(4.4, .4), echo=(.51, .3, -13))
    st = ('r:w | r:w | r:w | r:w | @.35 D5:w- | F5:h.- D5:q- | Eb5:w- | /@.6 G5:h- Eb5:h- | F5:h.- A5:q- | Ab5:h- F5:h- | G5:q- F5:q- Eb5:q- C5:q- | D5:w |')
    s.play('violins', N(st, .5), -25)
    s.play('violas', pads(ch[4:], 53, 69, 3, .38), -30)
    s.play('alto', N('r:w | r:w | r:w | r:h r:e A4:e- C5:e- D5:e- | r:w | r:h r:e A4:e- Bb4:e- D5:e- | r:w | r:w | r:w | r:w | r:w | r:w |', .45), -29)
    s.play('softvibes', N('r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:q F4:e Bb4:e D5:q G5:q |', .5), -28)
    # it was on the wireless, and the wireless is on the sea bed
    s.play('vibes', sonar((0, 2), 89, 4.0, .4), -35, name='a bell, a long way down', echo=(1.03, .4, -9))
    s.bed('violins', 'sus', [58, 65, 74], 0, 12, -35, lp=1800, hp=200)


O9 = ('r:e D3:e G3:e Bb3:e A3:q.- G3:e- D3:q | F3:h.~ r:h | r:e E3:e G3:e Bb3:e A3:q.- G3:e- E3:q | D3:h.~ r:h | r:e C3:e E3:e A3:e G3:q.- E3:e- C3:q | E3:h.~ r:h | r:e D3:e F3:e A3:e C4:q.- A3:e- F3:q | G3:h. E3:q C#3:q |'
      ' r:e D3:e G3:e Bb3:e D4:q.- Bb3:e- A3:q | F3:h.~ r:h | r:e E3:e A3:e C4:e E4:q.- C4:e- A3:q | F#3:h. Eb3:h | r:e G3:e Bb3:e D4:e F4:q.- D4:e- Bb3:q | A3:h. G3:h | r:e E3:e G3:e C4:e A3:q.- G3:e- E3:q | D3:h. C#3:h |')


def m9_own(s, N, ch):
    night.rhythm(s, 'm9-own', night.low(ch, [[(0, '1', 1.9, .55), (2, '5', 1.4, .45), (3.5, '3', 1.4, .48)], [(0, '1', 1.9, .5), (2, '8', 1.4, .45), (3.5, '7', 1.4, .45)]]), level=-35)
    s.play('twang', N(O9, .5, up=12), -28, trem=(4.4, .4))
    s.play('piano', comp(ch, [[(2, .5, 1.2), (3.5, .45, 1.2)], [(3.5, .5, 1.2)]], 58, 78, 3, .4, seed='m9op', bar=5.0), -34)
    s.play('violins', pads(ch[4:], 62, 79, 2, .32), -35)
    s.play('flute', N("r:w r:q | r:q r:e D5:e- F5:e- A5:q.- r:q | r:w r:q | r:w r:q | r:w r:q | r:q r:e E5:e- G5:e- C6:q.- r:q | r:w r:q | r:w r:q | r:w r:q | r:q r:e A5:e- G5:e- D5:q.- r:q | r:w r:q | r:w r:q | r:w r:q | r:q r:e D5:e- E5:e- A5:q.- r:q | r:w r:q | r:w r:q |", .42), -34)
    s.play('violas', pads(ch, 53, 68, 2, .3), -37)


#       bpm, bars, beats, swing, chords, key;  the own section's plan
FILES = {'m1': (112, 12, 4, SW, CH1, 'F', 'X'), 'm2': (108, 12, 4, None, CH2, 'B flat', 'X'), 'm3': (86, 12, 4, Swing(.62), CH3, 'D minor', 'Y'), 'm4': (125, 12, 5, None, CH4, 'D minor', 'N'), 'm5': (138, 16, 3, None, CH5, 'G minor', 'Y'),
         'm6': (92, 12, 4, None, CH6, 'G minor', 'M'), 'm7': (132, 16, 4, Swing(.57), CH7, 'F', 'X'), 'm8': (84, 12, 4, None, CH8, 'D minor', 'N'), 'm9': (80, 12, 4, None, CH9, 'B flat', 'M')}
OPEN = dict(target=-16.0, ceiling=-1.6, tilt=(('peak', 80, 1.3, -3), ('peak', 280, 0.7, -1.5), ('hs', 4500, 2.0), ('hs', 10000, 1.0)))


def record(lib, name, fn, bpm, bars, bar, swing, chart, mastering, work, save, report, tail=5.0, **info):
    """One clip of a pack: recorded, mixed, mastered, saved."""
    from studio.works import page, readings
    s = Session(lib, name, bpm, bars, bar=bar, swing=swing, tail=tail)
    s.chart = chart
    fn(s, lambda t, vel=.6, up=0, art='': notes(t, vel, 0, bar=bar, up=up, art=art), chart)
    if band.DRY:
        page(s)
        return
    x = s.desk.mix('bed')
    s.desk._read('all', x)
    y, said = master(x, **mastering)
    save(work, name, y, dict(name=name, bpm=bpm, beats=bar, bars=bars, lead=s.lead, cuts=list(range(0, bars + 1, 4)), master=said, **info, **report(s)))
    print(name, 'LUFS', round(dsp.lufs(y), 2), 'TP', round(dsp.true_peak_db(y), 2), said)
    readings(s.desk, 4)


def make(lib, work, only, save, report):
    for f, (bpm, bars, bar, sw, chs, key, plan) in FILES.items():
        for part in ('open', 'own'):
            if only and f not in only and f'{f}-{part}' not in only:
                continue
            fn = globals()[f'{f}_{part}']
            if part == 'open':
                record(lib, f'{f}-open', fn, bpm, bars, float(bar), sw, changes(chs, bar=float(bar)), OPEN, work, save, report, suite=f, clip='open', key=key, tune=True, role='open')
            else:
                suite = night if plan in 'NM' else day
                record(lib, f'{f}-own', fn, suite.BPM, 16, 5.0 if suite is night else 4.0, None if suite is night else day.SWING, suite.CH[plan], suite.BED, work, save, report, tail=3.6, suite=f, clip='own', key='D minor' if plan in 'YNM' else 'F', plan=plan, tune=True, role='section')
