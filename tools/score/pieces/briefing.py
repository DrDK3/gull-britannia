"""The briefing sheet: a memorandum in C minor. The office at half past eight: a typewriter, brushes, a bass that knows the way,
and Section G's motif read out by a clarinet as if it were item one. Thirty-two bars at 92, round and round, under somebody reading:
nothing in it raises its voice, and every other bar of the tune is left for the reader.
"""
from studio.band import Session, Swing, changes, comp, notes, pads, shift, Note
from studio.kit import drummer, steps

BPM, BARS = 92, 32
CUTS = list(range(0, 33, 4))
KEY = 'C minor, E flat'
A1, A2, B, A3 = 0, 8, 16, 24
A_CH = 'Cm9 | F13 | Cm9 | F13 | Abmaj9 | G7b9 | Cm9 | Dm7b5 G7b9 |'
B_CH = 'Ebmaj9 | Cm9 | Fm9 | Bb13 | Ebmaj9 | C7b9 | Fm9 | Dm7b5 G7b9 |'
TUNE = ("Eb4:e Bb3:e C4:e F4:q.- Eb4:q | r:w | Eb4:e Bb3:e C4:e G4:q.- F4:q | r:h D4:e C4:e A3:q | r:e C4:e Eb4:e G4:e Bb4:q.- Ab4:e |"
        " B3:e D4:e F4:e Ab4:e G4:h | Eb4:e Bb3:e C4:e F4:q.- Eb4:q | r:w |")
LONG = ('G4:h.- F4:e- G4:e- | Bb4:h- G4:h- | Ab4:q.- G4:e- F4:q- C4:q- | D4:h. r:q | G4:h.- Bb4:e- D5:e- | Db5:q.- C5:e- Bb4:q- G4:q- |'
        ' Ab4:q- C5:q- Eb5:q.- D5:e- | C5:h- B4:h |')
WALK = ('C2:q. G2:e r:q Eb2:q | F2:q. C2:e r:q A1:q | C2:q. G2:e r:q Bb2:q | F2:q. C2:e A1:q C2:q | Ab1:q. Eb2:e r:q C2:q | G1:q. D2:e F2:q B1:q | C2:q. G2:e r:q Eb2:q | D2:q Ab1:q G1:q B1:q |')
WALK_B = ('Eb2:h Bb1:q. G1:e | C2:h G2:q Eb2:q | F2:h C2:q. Ab1:e | Bb1:h F2:q D2:q | Eb2:h Bb1:q. Eb2:e | C2:h E2:q G2:q | F2:h C2:q. Ab1:e | D2:q Ab1:q G1:q B1:q |')


def record(lib):
    s = Session(lib, 'briefing', BPM, BARS, swing=Swing(0.6), tail=4.0)
    ch = lambda at, t: changes(t, at * 4)
    N = lambda at, t, vel=.6, up=0, art='': notes(t, vel, at * 4, up=up, art=art)
    s.chart = ch(A1, A_CH) + ch(A2, A_CH) + ch(B, B_CH) + ch(A3, A_CH)
    a = ch(A1, A_CH) + ch(A2, A_CH)

    typ = []
    for at in (A1, A2, A3):
        for i, row in enumerate(['................', '6.45.5..5.3.44..', '................', '5.4.34.5........', '................', '5.4.6...........', '................', '6.45.5.4.6.5....']):
            typ += steps({'click': row}, (at + i) * 4)
    s.typewriter(typ, -34)
    s.hands([((at + b) * 4 + 3, 'tri', .55) for at in (A1, A2, A3) for b in (3, 7)], -40, name='bell', stand='office', pan=-.4, tune={'tri': -3}, ring=.5)
    s.hands([((at + 5) * 4 + 2, 'stampdrum', .8) for at in (A1, A2, A3)], -31, name='rubber stamp', stand='office', pan=-.15, tune={'stampdrum': 9}, eq=(('hp', 70), ('lp', 3200)), room=-8)
    s.hands([(b * 4 + x, 'fingcym', v) for b in (3, 15, 19, 27) for x, v in ((2, .45), (2.5, .3))], -42, name='teacup', ring=.35, stand='office', pan=.5, tune={'fingcym': -5}, eq=(('hp', 900), ('hs', 9000, -4)))

    br = [{'K': '6.........4.....', 'S': '....4.......5...', 'H': '....5.......5...', 'G': '..........2.....'}, {'K': '6.....3.........', 'S': '....4.......5...', 'H': '....5.......5...', 'G': '.......2.......2'}]
    f = {'K': '6.....4.........', 'S': '....4...3.4.4545', 'H': '....5...........'}
    s.brushes(drummer('brief', br, 32, ghosts=.5, push=.15, fills={7: f, 15: f, 23: f, 31: f}), -31, stir=(0, 128, -34))
    s.play('upbass', N(A1, WALK, .5) + N(A2, WALK, .55) + N(B, WALK_B, .52) + N(A3, WALK, .55), -25)

    s.play('clarinet', N(A1, TUNE, .55) + N(A3, TUNE, .6), -25)
    s.play('softvibes', N(A2, TUNE, .55, up=12) + N(A3, TUNE, .42, up=12), -28, name='vibes with the tune')
    # what the other desk says to it
    ans = "r:w | r:q A4:e' C5:e' Eb5:q' D5:q' | r:w | r:w | r:w | r:w | r:w | r:q F4:e' Ab4:e' B4:e' D5:e' r:q |"
    s.play('bassoon', N(A1, ans, .6, up=-12) + N(A3, ans, .6, up=-12), -28)
    s.play('flute', N(A2, ans, .55, up=12) + N(A3, ans, .5, up=12) + N(B, 'r:w | r:w | r:w | r:q F5:e D5:e C5:q.- Bb4:e | r:w | r:w | r:w | r:w |', .5), -30)
    s.play('jazzgtr', N(B, LONG, .6), -25, name='guitar')
    s.play('violins', N(B, LONG, .4, up=12), -30)
    s.play('chop', [n for i, c in enumerate((a, ch(A3, A_CH))) for n in comp(c, [[(1, .8, .2), (3, .8, .2)], [(1, .7, .2), (2.5, .5, .15), (3, .8, .2)]], 57, 75, 3, .55, seed=f'br-c{i}')], -34)
    s.play('vibes', comp(a[:9], [[(0.5, .7, 1.2)], [(1.5, .7, 1.4)]], 60, 79, 3, .42, seed='br-v') + comp(ch(B, B_CH), [[(1.5, .6, 1.6)], [(0.5, .6, .5), (2.5, .6, 1)]], 60, 79, 3, .42, seed='br-v2'), -32)
    s.play('violas', pads(ch(B, B_CH), 53, 70, 3, .35) + pads(ch(A3, A_CH), 53, 70, 3, .35), -33)
    s.play('celli', [n for i, c in enumerate((A2, A3)) for n in comp(ch(c, A_CH), [[(0, .6, .5), (2.5, .5, .5)], [(1.5, .6, .5), (3, .6, .5)]], 48, 64, 2, .55, seed=f'br-p{i}', art='pizz')], -33, patch=dict(ring=True))
    s.bed('violins', 'sus', [55, 60, 67], 0, 16, -39, lp=1600)
    return s


MASTER = dict(target=-20.0, ceiling=-2.0, tilt=(('peak', 80, 1.3, -3), ('peak', 280, 0.7, -2), ('hs', 4500, 2.0), ('hs', 10000, 1.0)))
