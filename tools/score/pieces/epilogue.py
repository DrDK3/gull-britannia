"""The epilogue: after File 6, when the ferry has gone and somebody has begun to tidy up. An upright piano finds the main theme's tune
by itself, slowly and in the major; the strings take the long strain; and then the garrison's own motif, in the major too, on one
horn, and a flute that answers it with Section G's. Nobody has won anything. It is all right.
"""
from studio.band import Note, Session, changes, comp, notes, pads, voicing
from pieces.files import rolled
from pieces.theme import B_END, LONG_END, UNDER_END

BPM, BARS = 72, 22
CUTS = [0, 4, 8, 12, 16, 22]
KEY = 'B flat'
CH = 'Bb69 | Gm9 | Bbmaj9 | F9sus | Ebmaj9 | Gm9 | Cm7 F13 | Bb69 |'
CODA = 'Bb | Eb6 | Cm7 F7 | Gm9 | Ebmaj9 | Bb69 |'
TUNE = ('Bb4:e F4:e G4:e C5:q.- Bb4:q | r:w | Bb4:e F4:e G4:e D5:q.- C5:q | C5:h. r:q | Bb4:e F4:e G4:e F5:q.- Eb5:e D5:e | D5:q. C5:e Bb4:h | C5:q- Bb4:q- A4:q- C5:q- | Bb4:h. r:q |')


def record(lib):
    s = Session(lib, 'epilogue', BPM, BARS, tail=7.0)
    ch = lambda at, t: changes(t, at * 4)
    N = lambda at, t, vel=.5, up=0: notes(t, vel, at * 4, up=up)
    s.chart = ch(0, CH) + ch(8, B_END) + ch(16, CODA)
    left, last = [], None
    for c in s.chart[:9]:
        r = next(m for m in range(34, 47) if m % 12 == c.bass)
        last = voicing(c, 50, 65, 3, last)
        left += [Note(c.beat, c.dur, r, .42)] + [Note(c.beat + (1 if c.dur > 2 else .5) + .5 * i, max(.5, c.dur - 1 - .5 * i), m, .34) for i, m in enumerate(last)]
    s.play('upright', N(0, TUNE, .52) + left, -23, room=-7, studio=-13)
    s.play('violas', pads(ch(4 - 4, CH)[4:], 55, 69, 2, .28) + pads(ch(8, B_END), 53, 70, 3, .36) + pads(ch(16, CODA), 53, 69, 3, .3), -29)
    s.play('violins', N(8, LONG_END, .58), -22.5)
    s.play('violins', [n for n in N(8, LONG_END, .45, up=12) if n.beat >= 48], -28, name='violins above', pan=-.5)
    s.play('celli', N(8, UNDER_END, .5, up=-12), -26)
    s.play('horn', N(8, UNDER_END, .4) + N(16, 'Bb3:h F4:q.- Eb4:e | G4:h F4:h | Eb4:q D4:q C4:q A3:q | Bb3:h.- r:q | r:w | r:w |', .48), -26)
    s.play('arcobass', [Note(c.beat, c.dur, min(m for m in range(28, 40) if m % 12 == c.bass), .42, '', '-') for c in ch(8, B_END) + ch(16, CODA)], -28)
    s.play('harp', rolled(ch(8, B_END), 50, 84, .4, .5, 6) + N(16, 'r:w | r:w | r:w | r:q D4:q G4:q Bb4:q | r:q Eb4:q G4:q D5:q | Bb3:e F4:e G4:e C5:e F5:h |', .36), -28)
    s.play('flute', N(16, 'r:w | r:w | r:w | r:h Bb4:e F4:e G4:e D5:e- | D5:h.- C5:q- | C5:q.- Bb4:e- Bb4:h |', .46), -26)
    s.play('softvibes', N(0, 'r:w | r:h. F5:q | r:w | r:h. G5:q | r:w | r:w | r:w | r:q C5:q F5:h |', .42) + N(16, 'r:w | r:w | r:w | r:w | r:w | r:h F5:e G5:e C6:q |', .4), -29)
    s.play('clarinet', N(16, 'r:w | r:h r:e Bb4:e- G4:e- Bb4:e- | r:w | r:w | r:w | r:w |', .4), -30)
    s.bed('violins', 'sus', [58, 65, 70], 0, 9, -38, name='weather', lp=1500, hp=200)
    s.bed('glass', 'sus', [77, 82], 14, 22, -39, name='glasses', lp=4500, hp=500)
    return s


MASTER = dict(target=-17.0, ceiling=-1.6, tilt=(('peak', 280, 0.7, -1.5), ('hs', 4500, 2.0), ('hs', 10000, 1.0)))
