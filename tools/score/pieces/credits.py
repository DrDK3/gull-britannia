"""The credits: everybody comes on once more. The main theme, then the files' own tunes handed round the band in the order they
were met (the biscuit tin and the tea, the inspection, the mud, the gale, the dance band under the water), the garrison with a gull
about its ears, up a tone for the shout and the long strain, and at the last the two motifs at once: Section G's on top, the
garrison's underneath, in the same key and getting on. Then the office, alone, puts the file away. 96 bars at 116.
"""
from studio.band import Session, Swing, Note, changes, comp, notes, pads, shift, walk
from studio.kit import drummer, steps
from pieces import files as f
from pieces import theme as th
from pieces.files import BACK, F_IN, F_UP, STRUT, TICKS, rolled, swell

BPM, BARS = 116, 96
CUTS = list(range(0, 97, 4))
KEY = 'G minor, F, B flat, D minor; A minor, C'
IN, A, F1, F7, F2, F3, F6, F9, GAR, RISE, UP, LONG, ALL, TAG, OFF = 0, 4, 12, 16, 20, 28, 36, 44, 52, 60, 64, 72, 80, 88, 92


def cut(text, a, b):
    """Bars `a` to `b` of a line."""
    x = [q for q in text.split('|') if q.strip()]
    return ' | '.join(x[a:b]) + ' |'


C1, C7, C2, C3, C6, C9 = cut(f.CH1, 0, 4), 'F | D7b9 | Gm7 C7 | F |', cut(f.CH2, 0, 7) + ' F7 |', cut(f.CH3, 0, 8), cut(f.CH6, 0, 8), cut(f.CH9, 0, 8)
C_ALL = 'Gm7 | C9 | Gm7 | C9 | Ebmaj9 | Cm7 F13 | Am7b5 D7b9 | Gm7 |'
C_TAG = 'Fmaj9 | Dm9 | Dm7 G13 | C69 |'
# the garrison's motif put under Section G's tune
BELOW = 'G2:h D3:q.- C3:e | E3:h D3:h | G2:h D3:q.- F3:e | E3:h C3:h | Eb3:h Bb3:q.- G3:e | C3:h F3:h | A2:h D3:h | G2:h. r:q |'
OVER = 'D5:h.- F5:q- | E5:h- D5:q- C5:q- | D5:h.- G5:q- | E5:h.- D5:q- | G5:h- F5:h- | Eb5:h- D5:h- | C5:h- Eb5:q- F#5:q- | G5:h.+e r:e |'


def record(lib):
    s = Session(lib, 'credits', BPM, BARS, swing=Swing(0.605), tail=5.0)
    ch = lambda at, t, up=0: changes(t, at * 4, up=up)
    N = lambda at, t, vel=.6, up=0, art='': notes(t, vel, at * 4, up=up, art=art)
    office = ch(OFF, 'C69 | C69 | C69 | C69 |')
    s.chart = (ch(IN, 'Gm6 | C9 | Gm6 | C9 |') + ch(A, th.A_CH) + ch(F1, C1) + ch(F7, C7) + ch(F2, C2) + ch(F3, C3) + ch(F6, C6) + ch(F9, C9) + ch(GAR, th.GAR_CH) + ch(GAR + 4, th.GAR_CH)
               + ch(RISE, 'E7sus | E7b9 | E7sus E7b9 | E7 |') + ch(UP, th.A_BACK, 2) + ch(LONG, th.B_END, 2) + ch(ALL, C_ALL, 2) + ch(TAG, C_TAG) + office)
    part = lambda a, b: [c for c in s.chart if a * 4 <= c.beat < b * 4]

    # ---------------------------------------------------------------- the kit
    k = drummer('cr-in', [{'X': '....5.......6...', 'P': '....5.......5...', 'K': '6.....4.........'}], 2, 4, ghosts=0, push=.2) + drummer('cr-in2', STRUT, 1, 12, fills={0: F_IN})
    k += drummer('cr-a', STRUT, 8, A * 4, ghosts=.4, crash=(0,), fills={7: F_IN}) + drummer('cr-1', BACK, 8, F1 * 4, ghosts=.4, crash=(0,), fills={3: F_UP, 7: {'K': '9.......9.......', 'S': '..57..57..34678.', 'L': '....7......5....'}})
    tom = [{'K': '8.....6...7.....', 'T': '......4.......5.', 'L': '..5.......5.....', 'S': '....7.......7...', 'G': '.2...2...2.....2'}, {'K': '8..5......7...5.', 'T': '......5.....4...', 'L': '..4.....5.......', 'S': '....7.......7...', 'G': '.2.....2...2.2..'}]
    k += drummer('cr-6', tom, 8, F6 * 4, ghosts=.6, push=.3, crash=(0, 4), fills={7: {'K': '8...............', 'S': '....6...........'}})
    k += drummer('cr-rise', [{'K': '7.......7.......', 'T': '..............4.', 'L': '....6.......7...'}], 3, RISE * 4, ghosts=0, push=0, fills={2: {'K': '7...7...7...7...', 'L': '..5...5...6...6.', 'S': '........4.4.5.5.'}}) + drummer('cr-rise2', BACK, 1, (RISE + 3) * 4, fills={0: {'K': '9...............', 'S': '3344455566778899'}})
    ride = [{'K': '9.....6...7.....', 'S': '....7.......8...', 'D': '7...7.5.7...7.5.', 'P': '....5.......5...', 'G': '.......2.2.....2'}, {'K': '9.....7.......5.', 'S': '....7.......8..3', 'D': '7...7.5.7...7.5.', 'P': '....5.......5...', 'G': '..2......2......'}]
    k += drummer('cr-up', BACK, 8, UP * 4, ghosts=.7, push=.4, crash=(0, 4), fills={3: F_UP, 7: F_UP}) + drummer('cr-long', ride, 8, LONG * 4, ghosts=.6, push=.35, crash=(0, 4), fills={7: {'K': '9.....7...9.....', 'S': '....8.5.57..7799', 'T': '.......4........'}})
    k += drummer('cr-all', BACK, 8, ALL * 4, ghosts=.7, push=.45, crash=(0, 2, 4, 6), fills={3: F_UP, 7: F_UP}) + drummer('cr-tag', BACK, 4, TAG * 4, ghosts=.5, crash=(0,), fills={2: {'K': '9.....8...8...8.', 'S': '....8..8..4.5678'}, 3: {'K': '9...............', 'C': '9...............', 'S': '9...............'}})
    s.sticks(k, -21.5, crush=-8, room=-8, plate=-27)
    br = drummer('cr-3', [{'K': '7.........5.....', 'S': '....6.......7...', 'H': '....5.......5...', 'G': '.......2..2....2'}, {'K': '7.....4.........', 'S': '....6.......7..2', 'H': '....5.......5...', 'G': '..........2.....'}], 8, F3 * 4, ghosts=.5) + drummer('cr-9', [{'K': '6.........4.....', 'S': '........7.......', 'H': '4...4...4...4...'}], 8, F9 * 4, ghosts=.2, push=0)
    s.brushes(br, -27, stir=(F3 * 4, F3 * 4 + 32, -32))
    march = '7..4447.7.4.7.44|7..4447.7.4.9...|7..4447.7.4.7.44|7.4.7.4.45678899'
    s.hands(steps({'march': f'{march}|{march}'}, F2 * 4) + steps({'march': f'{march}|{march}'}, GAR * 4) + steps({'march': f'{march}|{march}'}, ALL * 4), -27.5, name='side drum', stand='tuba', pan=.25, depth=20, eq=(('hp', 140), ('peak', 220, 1, 2), ('hs', 7000, -2)), room=-5, hall=-15)
    s.hands([(b * 4 + x, 'bdrum', .8) for b in range(F2, F3) for x in (0, 2)] + [(b * 4, 'bdrum', .6) for b in (A, F1, F6, GAR, UP, LONG, ALL, TAG)], -28, name='bass drum', stand='timpani', eq=(('hp', 32), ('lp', 600)), room=-10)
    s.hands([(b * 4, 'clash', .8) for b in (F2, F2 + 4, ALL, ALL + 4, OFF - 1)], -30, name='cymbals', stand='timpani', ring=1.6, room=-7)
    s.hands([(b * 4 + k / 2, 'shakeD' if k % 2 == 0 else 'shakeU', .7 if k % 2 == 0 else .4) for b in list(range(F1, F2)) + list(range(UP, OFF - 1)) for k in range(8)], -36, name='shaker', pan=.6, eq=(('hp', 2500),))
    s.hands([(b * 4 + x, 'clap', .8) for b in list(range(UP, UP + 7)) + list(range(ALL, ALL + 7)) for x in (1, 3)], -33, name='hands', pan=-.2, eq=(('hp', 400), ('peak', 1200, .8, 2)), room=-5, studio=-11)
    s.hands([(b * 4 + x, 'tamb', v) for b in range(LONG, LONG + 8) for x, v in ((1, .8), (3, .9))], -35, name='tambourine', pan=-.55, eq=(('hp', 900),))
    for b in (A, F1, F6, LONG, ALL):
        swell(s, b)

    # ---------------------------------------------------------------- the office opens the file, and at the end puts it away
    ty = steps({'click': '7.45.6.4.65.3.4.|6.4.75.4.4.65...|7.45.6.4.65.445.|6.4.7.4.........'}) + steps({'click': '7.45.6.4.65.3.4.|6.4.75.4.4.65...'}, GAR * 4) + steps({'click': '................|6.45.5..5.4.44..|5.4.6...........|................'}, OFF * 4)
    s.typewriter(ty, -28)
    s.hands([(7, 'tri', .6), (15, 'tri', .6), (GAR * 4 + 7, 'tri', .6), ((OFF + 1) * 4 + 3.5, 'tri', .7)], -33, name='typewriter bell', ring=.5, stand='office', pan=-.4, tune={'tri': -3})
    s.hands([(5.5, 'stampdrum', .8), (13.5, 'stampdrum', .8), ((OFF + 3) * 4, 'stampdrum', 1)], -25, name='rubber stamp', stand='office', pan=-.15, tune={'stampdrum': 9}, eq=(('hp', 70), ('peak', 180, 1, 3), ('lp', 3200)), room=-8)
    s.hands([((OFF + 2) * 4 + x, 'fingcym', v) for x, v in ((2, .5), (2.5, .35))], -36, name='teacup', ring=.35, stand='office', pan=.5, tune={'fingcym': -5}, eq=(('hp', 900), ('hs', 9000, -4)))

    # ---------------------------------------------------------------- the bass
    b = N(2, 'G1:q. G1:e r:e D2:e F2:q | C2:q. C2:e D2:q F#1:q |', .6) + N(A, th.BASS_A, .68) + walk(part(F1, F2), 28, 47, 'cr-w1', .66, 29)
    b += N(F3, "D2:q. A1:e r:e D2:e F2:q | G1:q. D2:e r:e G1:e B1:q | D2:q. A1:e r:e D2:e C2:q | A1:q. E2:e C#2:q A1:q | D2:q. A1:e r:e D2:e F2:q | G1:q. D2:e B1:q G1:q | Bb1:q. F2:e D2:q Bb1:q | A1:q. E2:e G2:q F#2:q |", .66)
    b += [Note(c.beat + q * .5, .45, min(m for m in range(28, 40) if m % 12 == c.bass) + (0, 0, 12, 0, 0, 12, 0, 12)[q % 8], .72 if q % 4 == 0 else .55, '', "'") for c in part(F6, F9) for q in range(int(c.dur * 2))]
    b += N(F9, 'Bb1:h D2:q F2:q | G1:h Bb1:q D2:q | Eb2:h G2:q Bb1:q | F1:h A1:q C2:q | Bb1:h D2:q F2:q | G1:h Bb1:q D2:q | C2:h Eb2:q G2:q | F2:q C2:q A1:q F#1:q |', .6)
    b += N(GAR, th.BASS_G, .55) + N(GAR + 4, th.BASS_G, .62) + N(RISE, 'E1:q. E1:e r:e E1:e E1:q | E1:q. E1:e r:e E1:e E1:q | E1:e E1:e E1:e E1:e E1:e E1:e E1:e E1:e | E1:q E2:q r:h |', .7)
    b += walk(part(UP, LONG), 28, 50, 'cr-w2', .74, 33) + walk(part(LONG, ALL), 28, 48, 'cr-w3', .72, 36) + walk(part(ALL, TAG), 28, 50, 'cr-w4', .76, 33)
    b += N(TAG, 'F2:q. C2:e F2:q A2:q | D2:q. A1:e D2:q F2:q | D2:q A1:q G1:q B1:q | C2:q r:h. |', .74)
    s.play('upbass', b, -24.5)
    s.play('tuba', N(F2, cut("Bb1:q' r:q F2:q' r:q | F2:q' r:q C2:q' r:q | F2:q' r:q C2:q' r:q | Bb1:q' r:q F2:q' r:q | G2:q' r:q D2:q' r:q | D2:q' r:q A2:q' r:q | C2:q' r:q G2:q' r:q | F2:q' r:q C2:q' r:q |", 0, 8), .7)
           + N(GAR, th.GARRISON, .6) + N(GAR + 4, th.GARRISON, .75) + N(RISE, 'E2:w | E2:w | E2:h E2:h | r:w |', .6) + shift(N(ALL, BELOW, .75), 0, 2), -26)

    # ---------------------------------------------------------------- the tunes
    tune = th.tune
    s.play('twang', tune(A, vel=.75) + N(F9, cut(f.T9, 0, 8), .72) + tune(UP, up=2, vel=.85) + tune(ALL, up=2, vel=.88) + N(OFF, 'r:w | r:w | r:w | r:q G3:e D3:e E3:e A3:q.~ |', .6), -22, echo=(1.5 * 60 / BPM, .3, -14))
    s.play('softvibes', tune(A, up=12, vel=.5) + N(F9, 'r:w | r:h. F5:q | r:w | r:h A4:q D5:q | r:w | r:h. D5:q | r:w | r:q C5:q F5:h |', .5), -30)
    s.play('clarinet', N(F1, cut(f.T1, 0, 4), .75, up=12) + N(F7, cut(f.T7, 12, 16), .75, up=12), -23.5)
    s.play('bassoon', N(F1, cut(f.T1, 0, 4), .7) + N(GAR, th.GARRISON, .75) + N(GAR + 4, th.GARRISON2, .8), -25.5)
    s.play('trombone', N(F2, cut(f.T2, 0, 8), .78) + N(GAR + 4, th.GARRISON2, .72) + N(RISE, '[E3 B3]:h.- [F3 C4]:q- | [E3 B3]:h.- [F3 C4]:q- | @.55 [E3 B3]:q [F3 C4]:q [G#3 D4]:q /@.95 [A3 E4]:q | [G#3 E4]:q> r:q r:h |', .55), -24.5)
    s.play('trombone', shift(N(ALL, BELOW, .85), 0, 2), -21.5, name='the garrison underneath', pan=.1)
    s.play('trumpet', N(F2, cut(f.T2, 0, 8), .75, up=12) + tune(UP, up=14, vel=.82) + shift(N(LONG, th.LONG_END, .72), 0, 2) + tune(ALL, up=14, vel=.88) + N(TAG, 'A4:e G4:e A4:e C5:q. E5:q | F5:h- E5:q- D5:q- | F5:q D5:q B4:q D5:q | [E5]:q> r:h. |', .85), -24.5)
    s.play('tenor', N(F3, cut(f.T3, 0, 8), .75, up=12) + tune(UP, up=2, vel=.8) + shift(N(LONG, th.UNDER_END, .7), 0, 2) + tune(ALL, up=2, vel=.82), -24)
    s.play('alto', tune(UP, up=14, vel=.8) + tune(ALL, up=14, vel=.82) + N(F9, 'r:w | r:w | r:w | r:h r:e A4:e- C5:e- D5:e- | r:w | r:h r:e A4:e- Bb4:e- D5:e- | r:w | r:w |', .5), -27)
    s.play('celli', N(F6, cut(f.T6, 0, 8), .75) + shift(N(LONG, th.UNDER_END, .7, up=-12), 0, 2), -25.5)
    s.play('horn', N(F6, cut(f.T6, 0, 8), .68) + shift(N(LONG, th.UNDER_END, .75), 0, 2) + N(RISE, "r:q C5:e G4:e A4:e D5:q.- | B4:q r:q D5:e A4:e B4:e E5:e- | E5:q D5:e A4:e B4:e E5:e r:e F5:e | E5:q'> r:q r:h |", .75) + shift(N(ALL, BELOW, .75, up=12), 0, 2), -26.5)
    st = N(F6, cut(f.T6, 0, 8), .78, up=12) + N(F9, cut('D5:w- | D5:h.- F5:q- | Eb5:w- | A5:h- G5:h- | D5:w- | F5:h.- D5:q- | Eb5:w- | G5:h- Eb5:h- |', 0, 8), .5)
    st += shift(N(LONG, th.LONG_END, .85), 0, 2) + shift(N(ALL, OVER, .62), 0, 14) + N(TAG, 'A5:h.- C6:q- | F6:h- E6:q- D6:q- | C6:q- D6:q- B5:q- D6:q- | E6:q> r:h. |', .85)
    s.play('violins', st, -22)
    s.play('violins', N(F6 + 4, cut(f.T6, 4, 8), .75, up=24) + shift(N(LONG, th.LONG_END, .78), 0, 14), -26, name='violins above', pan=-.5)

    # ---------------------------------------------------------------- what is said back
    fl = N(2, "r:e Bb5:s F5:s G5:s C6:e.- Bb5:e' r:e r:q | r:w |", .6) + N(A, "r:w | r:h G5:e' A5:e' Bb5:q' | r:w | r:q Bb5:s A5:s G5:e' E5:q' r:q | r:w | r:w | r:w | r:h. G5:e3' Bb5:e3' D6:e3' |", .62)
    fl += N(F1, "r:w | r:h r:e F5:e' Bb5:e' D6:e' | r:w | r:q C6:s Bb5:s A5:s G5:s E5:q' r:q | r:h C6:e' D6:e' F6:q' | r:w | r:w | r:q C6:e' D6:e' F6:q' r:q |", .65)
    fl += N(F3, "r:w | r:h r:e B4:e' D5:e' F5:e' | r:w | r:h r:e C#5:e' E5:e' G5:e' | r:w | r:h r:e B5:e' D6:e' F6:e' | r:w | r:w |", .55)
    fl += N(GAR, "r:h. Bb5:s F5:s G5:e' | C6:q.- Bb5:e' r:h | r:h. Bb5:s F5:s G5:e' | D6:q.- C6:e' r:q Bb5:s F5:s G5:s F6:s | Eb6:e' D6:e' C6:q' r:e Bb5:s F5:s G5:e' C6:e' | Bb5:q' r:q Bb5:e3' F5:e3' G5:e3' D6:q' | C6:s Bb5:s A5:s G5:s F#5:e' A5:e' r:q C6:s Bb5:s A5:s F#5:s | G5:e' r:e r:q r:h |", .68)
    fl += N(OFF, "r:w | r:w | r:h r:e G5:s D5:s E5:s A5:e.- | r:w |", .5)
    s.play('flute', fl, -27)
    s.play('piccolo', N(F2, cut("r:w | r:w | r:w | r:q Bb5:e F5:e G5:e C6:q.- | Bb5:q' r:h. | r:h. A5:s Bb5:s C6:s D6:s | E6:e' D6:e' C6:q' r:h | r:h F6:s Eb6:s D6:s C6:s Bb5:s A5:s G5:s F5:s |", 0, 8), .65)
           + shift(N(ALL, "r:w | r:h E6:e' G6:e' Bb6:q' | r:w | r:q Bb6:s A6:s G6:e' E6:q' r:q | r:w | r:w | r:w | r:h D6:s E6:s F6:s G6:s A6:s Bb6:s C7:s D7:s |", .62), 0, 2), -28)
    s.play('harmon', N(F3, "r:w | r:w | r:w | r:w | r:w | r:h r:e D5:e E5:e F5:e | r:w | r:h r:e E5:e C#5:e Bb4:e |", .6), -29)
    stab = "r:e [G4 Bb4 E5]:e'> r:h. | r:q r:e [Bb4 D5 E5]:e'> r:h | r:h. r:e [F4 Bb4 D5]:e'> | r:q [E4 Bb4 D5]:e' r:e r:h | [G4 Bb4 D5]:h. r:q | [G4 Bb4 Eb5]:q' r:q [A4 Eb5 G5]:q' r:q | [G4 C5 Eb5]:q. [F#4 C5 Eb5]:e'> r:h | [E4 Bb4 D5]:q'> r:h. |"
    s.play('straight', shift(N(UP, stab, .8), 0, 2), -28)
    s.play('marimba', f.mud(part(F3, F6), 'cr3'), -29)

    # ---------------------------------------------------------------- the chords
    s.play('chop', [n for a, b in ((A, F2), (F3, F6), (UP, TAG)) for n in comp(part(a, b), TICKS, 57, 77, 3, .7, seed=f'cr-c{a}')], -33)
    tri = []
    from studio.band import voicing
    last = None
    for c in part(F9, GAR):
        last = voicing(c, 58, 74, 3, last)
        tri += [Note(c.beat + k * 2 / 3, .5, m, .45 + .1 * (k % 3 == 0)) for k in range(6) for m in last]
    s.play('upright', tri, -28, eq=(('hp', 160), ('peak', 350, .9, -3), ('hs', 5000, -3)))
    s.play('piano', [n for a, b in ((F1, F2), (UP, TAG)) for n in comp(part(a, b), [[(0.5, .7, .3), (2.5, .8, .6)], [(1.5, .7, .4), (3.5, .75, .6)], [(0, .75, .7), (2.5, .7, .4)]], 55, 77, 4, .7, seed=f'cr-p{a}')] + N(TAG + 3, '[C3 G3 C4 E4 G4 A4 D5]:q> r:h. |', .85), -29.5)
    s.play('vibes', comp(part(IN, F1), [[(0.5, .8, .4), (2.5, .6, .4)], [(1.0, .7, .4), (3.5, .7, .6)]], 60, 79, 3, .55, seed='cr-v') + N(OFF, 'r:w | r:w | r:h [E4 A4 D5]:h | r:w |', .45), -30.5)
    wave = []
    for i, c in enumerate(part(F6, F9)):
        p = [m for m in range(55, 80) if m % 12 in c.pcs() and (m - c.root) % 12 != 1]
        wave += [Note(c.beat + q * .5, .5, p[(0, 2, 4, 2, 3, 2, 4, 2)[q % 8] + (i % 2)], .62 + .12 * (q % 4 == 0), 'spic') for q in range(int(c.dur * 2))]
    s.play('violas', wave + pads(part(F1, F2), 53, 70, 3, .42) + pads(part(F9, GAR), 53, 69, 3, .38) + pads(part(UP, TAG), 54, 76, 3, .6) + N(RISE, '@.25 [E4 B4]:w- | [F4 B4]:w- | [G#4 D5]:h- [B4 F5]:h- /@.95 | [G#4 E5]:q r:q r:h |', .25, art='trem'), -29.5)
    s.play('violins', N(RISE, '@.25 [B4 F5]:w- | [D5 G#5]:w- | [F5 B5]:h- [G#5 D6]:h- /@.95 | [E5 B5]:q r:q r:h |', .25, art='trem'), -28, name='violins trembling')
    s.play('celli', N(GAR, 'r:q [G3 Bb3]:q r:q [G3 Bb3]:q | r:q [G3 C4]:q r:q [F#3 A3]:q | r:q [G3 C4]:q r:q [F#3 C4]:q | r:q [G3 Bb3]:q r:q [G3 Bb3]:q | ' * 2, .7, art='pizz') + comp(part(F1, F2), [[(0, .6, .5), (2.5, .5, .5)], [(1.5, .6, .5), (3, .6, .5)]], 48, 64, 2, .6, seed='cr-pz', art='pizz'), -29, name='celli plucked', patch=dict(ring=True))
    s.play('harp', rolled(part(F9, GAR), 50, 84, .45, .5, 6) + rolled(part(LONG, ALL), 50, 86, .5, .5, 7) + N(OFF, 'r:w | r:w | r:w | r:q D4:e E4:e G4:e A4:e D5:e G5:e |', .4), -30)
    s.play('glock', shift([x for x in N(LONG, th.LONG_END, .5) if x.dur > .9], 0, 26), -35)
    s.play('timpani', N(F2, 'Bb2:q r:h. | r:w | r:w | r:h F2:q F2:q | G2:q r:h. | r:w | r:w | F2:e F2:e F2:e F2:e F2:s F2:s F2:s F2:s F2:s F2:s F2:s F2:s |', .55) + N(F6, 'G2:q r:h. | r:h. G2:e G2:e | Eb3:q r:h. | r:w | C3:q r:h. | r:h. C3:e C3:e | D3:q r:q D3:q r:q | D3:q r:h. |', .55)
           + N(RISE, 'E3:q r:h. | E3:q r:h. | @.3 E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s E3:s /@.95 | E3:q r:h. |', .5) + N(ALL, 'A2:q r:h. | r:w | A2:q r:h. | r:w | F2:q r:h. | r:w | E3:q r:h. | A2:q r:h. |', .6) + N(TAG + 3, 'C3:q r:h. |', .8), -28)
    s.bed('violins', 'sus', [55, 62, 67], 0, F1, -37, name='weather', lp=1500, hp=220)
    s.bed('violins', 'sus', [60, 67, 74], TAG + 3, BARS, -36, name='weather after', lp=1500, hp=220)
    return s


MASTER = dict(target=-16.0, ceiling=-1.5, tilt=(('peak', 80, 1.3, -3.5), ('peak', 280, 0.7, -1.5), ('hs', 4500, 2.5), ('hs', 10000, 1.5)))
