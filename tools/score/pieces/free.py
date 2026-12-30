"""Free flight's own two pieces: the one it opens with, which is what it is to be a gull with nothing on its file; and the evening,
heard once as the light goes and the day's suite gives way to the night's.
"""
from studio.band import Note, Swing, changes, comp, notes, pads, walk
from studio.kit import drummer
from pieces.files import OPEN, STRUT, BACK, F_IN, F_UP, F_END, TICKS, record, rolled, swell

CH_O = 'Fmaj9 | Bbmaj9 | Fmaj9 | Bbmaj9 | Dm9 | G13 | Gm9 | C9sus | Fmaj9 | Bbmaj9 | Am7 | D7b9 | Gm9 | Bbm6 | Gm7 C13 | F69 |'
T_O = ('C4:h.- F4:q- | E4:q.- D4:e- A3:h | C4:h.- A4:q- | G4:q.- F4:e- D4:h | F4:h.- E4:e- D4:e- | E4:q.- D4:e- B3:h | Bb3:h- D4:q- F4:q- | G4:h. r:q | C4:h.- F4:q- | E4:q.- D4:e- A3:q- D4:q- | G4:h.- E4:q- | F#4:q.- Eb4:e- C4:h- |'
       ' D4:h.- F4:e- A4:e- | G4:q.- F4:e- Db4:h- | D4:q- F4:q- E4:q- D4:q- | C4:h.+e r:e |')
CH_E = 'Fmaj9 | Dm9 | Bbmaj9 | C9sus | Am7 | Dm9 | Gm9 | C13 | Fmaj9 | D7b9 | Gm9 | Bbm6 | Am7 | D7b9 | Gm9 C13 | F69 |'
T_E = ('C5:h- A4:q- G4:q- | A4:h.- F4:q- | D5:h- C5:q- A4:q- | G4:h.- C5:q- | E5:h- D5:q- C5:q- | A4:h.- F4:q- | Bb4:h- D5:q- F5:q- | E5:h. r:q | A5:h- G5:q- E5:q- | F#5:h- Eb5:q- D5:q- | D5:h- Bb4:q- A4:q- | G4:h- Bb4:q- Db5:q- |'
       ' C5:h- E5:q- G5:q- | F#5:h- Eb5:h- | D5:q- Bb4:q- E5:q- D5:q- | C5:w |')


def open_(s, N, ch):
    s.play('violins', N(T_O, .7, up=12), -22)
    s.play('violins', [n for n in N(T_O, .7, up=24) if n.beat >= 32], -26, name='violins above', pan=-.5)
    s.play('horn', N(T_O, .6), -26)
    s.play('trumpet', [n for n in N(T_O, .55, up=12) if n.beat >= 32], -28)
    s.sticks(drummer('free-o', STRUT, 8, ghosts=.3, fills={3: F_IN, 7: F_UP}) + drummer('free-o2', BACK, 8, 32, ghosts=.5, push=.3, crash=(0, 4), fills={3: F_UP, 7: F_END}), -23.5, crush=-9)
    b = walk(ch[8:], 28, 47, 'free-w', .66, 29)
    s.play('upbass', N('F1:q. C2:e r:e F2:e A2:q | Bb1:q. F2:e r:e Bb2:e A2:q | F2:q. C2:e r:e A1:e C2:q | Bb1:q. F2:e D2:q Bb1:q | D2:q. A1:e r:e D2:e F2:q | G2:q. D2:e B1:q G1:q | G1:q. D2:e r:e G2:e Bb2:q | C2:q. G2:e E2:e C2:e E2:q |', .62) + [n for n in b if n.beat < 60] + N('r:w | ' * 15 + "F1:q' r:q F1:q'> r:q |", .7), -24.5)
    s.play('chop', comp(ch[:-1], TICKS, 57, 76, 3, .65, seed='free-c'), -33)
    s.play('piano', comp(ch[:-1], [[(0.5, .7, .3), (2.5, .8, .6)], [(1.5, .7, .4), (3.5, .75, .6)]], 55, 77, 4, .58, seed='free-p'), -30)
    s.play('harp', rolled(ch[:15], 50, 84, .45), -30.5)
    # what is under the wing, remarked on as it goes by
    s.play('flute', N("r:w | r:h r:e A5:e' C6:e' D6:e' | r:w | r:h r:e F5:e' A5:e' D6:e' | r:w | r:h r:e G5:e' B5:e' D6:e' | r:w | r:q C5:s D5:s F5:s G5:s Bb5:s C6:s D6:s F6:s G6:q' | r:w | r:h r:e A5:e' C6:e' D6:e' | r:w | r:h r:e A5:e' C6:e' Eb6:e' | r:w | r:w | r:w | r:q C6:e' D6:e' F6:q' r:q |", .6), -28)
    s.play('violas', pads(ch, 53, 71, 3, .42), -31)
    swell(s, 8)


def evening(s, N, ch):
    s.play('harp', rolled(ch[:-1], 48, 84, .45, .5, 7) + N('r:w | ' * 15 + 'F3:e C4:e F4:e A4:e D5:e G5:q. |', .4), -27)
    s.play('flute', [n for n in N(T_E, .5) if n.beat < 32], -24.5)
    s.play('violins', [n for n in N(T_E, .55) if n.beat >= 32], -24)
    s.play('celli', [n for n in N(T_E, .5, up=-12) if n.beat >= 32], -27)
    s.play('violas', pads(ch, 53, 69, 3, .33), -30)
    s.play('violins', pads(ch[4:8], 64, 81, 2, .28), -31, name='violins held')
    s.play('arcobass', [Note(c.beat, c.dur, min(m for m in range(28, 40) if m % 12 == c.bass), .4, '', '-') for c in ch], -29)
    s.play('softvibes', N('r:h. E5:q | r:w | r:h. E5:q | r:w | r:h. G5:q | r:w | r:w | r:q G4:e Bb4:e D5:q A5:q | r:w | r:w | r:h. F5:q | r:w | r:h. E5:q | r:w | r:w | r:q A4:e D5:e G5:h |', .45), -29)
    s.play('horn', N('r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | A3:h- C4:h- | C4:h- F#4:h- | F4:h- D4:h- | Db4:h- G4:h- | G4:h- E4:h- | Eb4:h- C4:h- | Bb3:h- Bb3:h- | A3:w |', .42), -29)
    s.play('clarinet', N("r:w | r:h r:e C5:e- D5:e- E5:e- | r:w | r:w | r:w | r:h r:e E5:e- D5:e- C5:e- | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w |", .42), -29)
    s.brushes(drummer('free-e', [{'P': '....4.......4...', 'K': '4...............', 'H': '........3.......'}], 16, ghosts=0, push=0), -35, stir=(0, 60, -34))
    s.bed('violins', 'sus', [60, 67, 74], 0, 16, -36, lp=1800, hp=200)
    s.bed('glass', 'sus', [76, 81], 0, 16, -40, name='glasses', lp=4500, hp=500)


def make(lib, work, only, save, report):
    if not only or 'open' in only:
        record(lib, 'free-open', open_, 120, 16, 4.0, Swing(.6), changes(CH_O), OPEN, work, save, report, suite='free', clip='open', key='F', tune=True, role='open')
    if not only or 'evening' in only:
        record(lib, 'free-evening', evening, 84, 16, 4.0, None, changes(CH_E), {**OPEN, 'target': -18.0}, work, save, report, suite='places', clip='evening', key='F', tune=True, role='open')
