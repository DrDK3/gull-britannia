"""The seven places of free flight, by day: a section of sixteen bars each, over the day suite's own two sets of changes, so that a
place's music comes in the suite's turn and the ladder of trouble lies over it like any other. Each has players the suite does not
lead with, and a tune of its own (the river's edge of the town, the trains, the College being solemn, the castle remembering, the
creek with nobody in it, the open sea, and a yard at work). Each is told from the others in its first two bars, by who leads, how high,
and what keeps time: an upright piano in octaves over plucked strings; a saxophone over a train; one horn and a side drum; cellos
over a drum in the wall; a flute over a harp; high violins over a surge; low brass and a hammer. Nothing in any of them is a bell or
a wireless: those are the scene's, and are left to it.
"""
from studio.band import Note, comp, notes, pads, walk
from studio.kit import drummer, steps
from pieces import day
from pieces.files import record, rolled

PLAN = {'town': 'X', 'kingswear': 'X', 'college': 'Y', 'castle': 'Y', 'creek': 'X', 'range': 'Y', 'yard': 'Y'}


def low(ch, held=True):
    """A slow bass: the root, and the fifth or the third above or below it on the third beat."""
    out = []
    for i, c in enumerate(ch):
        r = min(m for m in range(28, 40) if m % 12 == c.bass)
        out.append(Note(c.beat, min(c.dur, 2) if held else 1, r, .55))
        if c.dur >= 4:
            up = next((u for u in (7, 6, 4, 3) if (c.root + u) % 12 in c.pcs() and r + u <= 45), 0)
            out.append(Note(c.beat + 2.5, 1.5, r + up, .45))
    return out


def town(s, N, ch):
    s.play('upbass', low(ch, held=False), -35)
    t = ("r:q A4:e C5:e D5:q' C5:q' | A4:e G4:e F4:q D4:h | r:q F4:e Ab4:e D5:q' Bb4:q' | Ab4:e F4:e D4:q Bb3:h | r:q A4:e C5:e F5:q' D5:q' | C5:e A4:e F#4:q Eb4:q D4:q | r:q Bb4:e D5:e F5:q' D5:q' | E5:e C5:e A4:q G4:h |"
         " r:q C5:e E5:e G5:q' E5:q' | Eb5:e C5:e A4:q F#4:h | r:q D5:e Bb4:e G4:q' F4:q' | G4:e Bb4:e Db5:q F5:h | C5:e A4:e G4:q F4:q D4:q | F#4:e A4:e C5:q Eb5:h | D5:q' Bb4:q' E4:q' G4:q' | F4:q' r:q [A4 D5]:q'* r:q |")
    s.play('upright', N(t, .62) + N(t, .5, up=12), -27)
    s.play('celli', comp(ch, [[(1, .5, .4), (3, .5, .4)], [(1, .5, .4), (2.5, .4, .4), (3, .5, .4)]], 48, 62, 2, .5, seed='pl-tl', art='pizz'), -36, name='plucked low', patch=dict(ring=True))
    s.play('violas', comp(ch, [[(0.5, .5, .4), (1.5, .5, .4), (3.5, .5, .4)], [(0.5, .5, .4), (2.5, .5, .4)]], 60, 76, 2, .5, seed='pl-tv', art='pizz'), -30, name='plucked', patch=dict(ring=True))
    s.play('clarinet', N("r:w | r:h r:e F4:e' A4:e' C5:e' | r:w | r:h r:e F4:e' Ab4:e' D5:e' | r:w | r:w | r:w | r:h r:e C5:e' Bb4:e' G4:e' | r:w | r:h r:e C5:e' A4:e' F#4:e' | r:w | r:w | r:h r:e C5:e' D5:e' F5:e' | r:w | r:w | r:q C5:e' A4:e' r:h |", .5), -32)
    s.hands([(b * 4 + x, n, v) for b in range(16) for x, n, v in ((0.5, 'bongoH', .4), (1, 'bongoL', .5), (2.5, 'bongoH', .5), (3, 'bongoL', .45))], -37, name='bongos', pan=.4, eq=(('hp', 150),))
    s.play('violas', pads(ch[8:], 53, 70, 3, .33), -37)


def kingswear(s, N, ch):
    # the line: eight to the bar, the second and sixth of them leaned on
    row = {'S': '4.52443.4.52443.', 'K': '6.........4.....', 'P': '....4.......4...'}
    s.brushes(drummer('pl-king', [row], 16, ghosts=.2, push=0, fills={7: {**row, 'S': '4.52443.4.525566'}, 15: {**row, 'S': '4.52443.5.......'}}), -29.5, stir=(0, 60, -38))
    s.play('upbass', low(ch), -28)
    t = ('C4:h.- A3:q- | F3:h. r:q | D4:h.- Bb3:q- | Ab3:h. r:q | C4:q.- D4:e- F4:h- | Eb4:q.- C4:e- A3:h | Bb3:q.- D4:e- F4:h- | E4:h. r:q | G4:h.- E4:q- | Eb4:h- C4:h | D4:h.- Bb3:q- | Db4:h- G3:h |'
         ' A3:q.- C4:e- F4:h- | D4:q- C4:q- A3:q- F#3:q- | G3:q- Bb3:q- A3:q- E3:q- | F3:h.+e r:e |')
    s.play('alto', N(t, .5, up=12), -28)
    s.play('horn', [n for n in N(t, .4) if n.beat >= 32], -34)
    # a whistle, round the bend: two notes at once and gone
    s.play('clarinet', N("r:w | r:h [C5 E5]:e' [C5 E5]:q.~ | r:w | r:w | r:w | r:w | r:w | r:h [A4 D5]:e' [A4 D5]:q.~ | r:w | r:w | r:w | r:h [Bb4 F5]:e' [Bb4 F5]:q.~ | r:w | r:w | r:w | r:w |", .5), -34, room=-4, hall=-9)
    s.play('jazzgtr', comp(ch, [[(0.5, .6, .4), (2, .6, .4)], [(1, .6, .4), (2.5, .6, .4)]], 55, 74, 3, .48, seed='pl-kg'), -34)
    s.play('violas', pads(ch, 53, 69, 3, .32), -36)


def college(s, N, ch):
    t = ('D4:h A4:q.- G4:e | F4:h E4:h | D4:h B3:q.- A3:e | B3:h. r:q | D4:h A4:q.- C5:e | D5:h A4:h | Bb4:q A4:q G4:q E4:q | C#4:h E4:h | F4:h D4:q.- E4:e | F#4:h Eb4:h | D4:h Bb3:q.- D4:e | E4:h. r:q |'
         ' C4:h A4:q.- G4:e | F4:h D4:h | E4:q G4:q C#4:q E4:q | D4:w |')
    s.play('horn', N(t, .5), -28)
    s.play('trombone', pads(ch, 45, 60, 2, .36), -32)
    s.play('tuba', [Note(c.beat, 1.6, min(m for m in range(29, 41) if m % 12 == c.bass), .5) for c in ch], -31)
    s.hands(steps({'march': '4..2224.4.2.4.22|4..2224.4.2.5...|4..2224.4.2.4.22|4.2.4.2.4.334455' * 4}), -40, name='side drum', stand='tuba', pan=.25, depth=18, eq=(('hp', 140), ('hs', 6000, -4)), room=-3, hall=-12)
    s.play('flute', N("r:w | r:h r:e D5:s A4:s Bb4:e' D5:e' | r:w | r:h B5:e' A5:e' F5:q' | r:w | r:w | r:w | r:h r:e C#5:s G4:s A4:e' E5:e' | r:w | r:h C6:e' A5:e' F#5:q' | r:w | r:h E5:s G5:s Bb5:s C6:s D6:q' | r:w | r:w | r:w | r:q A5:s E5:s F5:e' r:h |", .5), -31)
    s.play('celli', comp(ch, [[(1, .6, .4), (3, .6, .4)]], 48, 64, 2, .55, seed='pl-cp', art='pizz'), -33, patch=dict(ring=True))
    s.play('timpani', [Note(c.beat, 1, next(m for m in range(40, 52) if m % 12 == c.bass), .4) for i, c in enumerate(ch) if i % 4 == 0], -35)
    s.play('violins', pads(ch[8:], 62, 79, 3, .28), -36)


def castle(s, N, ch):
    t = ('A3:h.- D4:q- | F4:h- E4:q- C4:q- | B3:h.- D4:q- | F4:h- D4:h | A3:h- D4:q- F4:q- | A4:h- F4:q- D4:q- | G4:h- E4:q- Bb3:q- | C#4:h. r:q | F4:h.- E4:q- | Eb4:h- C4:h- | D4:h- F4:q- A4:q- | G4:h- E4:h | A4:h- G4:q- E4:q- | D4:h- F4:h- | E4:q- D4:q- C#4:q- G3:q- | A3:w |')
    s.play('celli', N(t, .5), -27.5)
    s.play('violins', [n for n in N(t, .42, up=12) if n.beat >= 32], -31)
    s.play('arcobass', [Note(c.beat, c.dur, min(m for m in range(28, 40) if m % 12 == c.bass), .4, '', '-') for c in ch], -32)
    s.play('oboe', N("r:w | r:w | r:w | r:h r:e A4:e- B4:e- D5:e- | r:w | r:w | r:w | r:h r:e G4:e- Bb4:e- E5:e- | r:w | r:w | r:w | r:h r:e Bb4:e- D5:e- G5:e- | r:w | r:w | r:w | r:w |", .42), -34)
    s.play('violas', pads(ch, 55, 69, 2, .33), -34)
    s.hands([(b * 4 + x, 'bdrum', v) for b in range(16) for x, v in ((0, .4), (2.5, .22))], -32, name='a drum in the wall', stand='timpani', eq=(('hp', 32), ('lp', 260)), room=-10, hall=-14)
    s.bed('glass', 'sus', [69, 74], 0, 16, -42, name='glasses', lp=3500, hp=400)


def creek(s, N, ch):
    t = ('r:h C5:q- D5:q- | A5:h.- G5:e- F5:e- | D5:h- F5:q- D5:q- | Ab5:h.~ r:q | r:h C5:q- F5:q- | A5:q.- F#5:e- Eb5:h- | D5:h- Bb5:q- A5:q- | G5:h. r:q | E5:h- G5:q- C6:q- | A5:q.- F#5:e- C5:h- | Bb4:q- D5:q- F5:h- | G5:q.- F5:e- Db5:h- |'
         ' C5:h- A4:q- D5:q- | F#5:h- Eb5:h- | D5:q- F5:q- E5:q- A5:q- | G5:h. r:q |')
    s.play('flute', N(t, .48), -28)
    s.play('harp', rolled(ch, 48, 80, .42, .5, 6), -29)
    s.play('upbass', low(ch), -31)
    s.play('oboe', N("r:w | r:w | r:w | r:h r:e F4:e- Ab4:e- D5:e- | r:w | r:w | r:w | r:h r:e E4:e- Bb4:e- C5:e- | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:q r:e A4:e- C5:e- D5:q. |", .42), -33)
    s.play('softvibes', comp(ch, [[(2, .5, 1.8)], [(1, .5, 1.2), (3.5, .4, .6)]], 60, 77, 3, .4, seed='pl-cv'), -34)
    s.play('violas', pads(ch, 53, 68, 2, .3), -34)
    s.play('violins', pads(ch[8:], 65, 82, 2, .26), -36)
    s.play('jazzgtr', comp(ch, [[(0.5, .5, .8)], [(2.5, .5, .8)]], 55, 72, 3, .42, seed='pl-cg'), -35)


def range_(s, N, ch):
    t = ('D5:w- | A5:h.- F5:q- | B5:h.- A5:q- | G5:h- F5:h- | E5:w- | D5:h- F5:q- A5:q- | G5:h.- Bb5:q- | A5:h- G5:h- | F5:w- | F#5:h- A5:h- | D5:h.- F5:q- | E5:h- G5:h- | C6:h.- A5:q- | A5:h- F5:h- | G5:q- Bb5:q- E5:q- C#5:q- | D5:w |')
    s.play('violins', N(t, .5), -27.5)
    s.play('violins', N(t, .4, up=-12), -32, name='violins below', pan=.2)
    s.play('horn', N('r:w | r:w | r:q D4:q- G4:h- | F4:h.- r:q | r:w | r:w | r:q E4:q- G4:h- | C#5:h.- r:q | r:w | r:w | r:q D4:q- G4:h- | Bb4:h.- r:q | r:w | r:w | r:w | r:q A3:q- D4:h |', .48), -30)
    s.play('celli', rolled(ch, 45, 67, .42, .5, 4), -31)
    s.play('arcobass', [Note(c.beat, c.dur, min(m for m in range(28, 40) if m % 12 == c.bass), .45, '', '-') for c in ch], -31)
    s.play('violas', [Note(n.beat, n.dur, n.midi, .32, 'trem', '-') for n in pads(ch, 55, 70, 2, .3)], -34)
    s.play('timpani', N('D3:q r:h. | r:w | G2:q r:h. | r:w | D3:q r:h. | r:w | r:w | A2:q r:h A2:q | D3:q r:h. | r:w | G2:q r:h. | r:w | F2:q r:h. | r:w | r:w | D3:q r:h. |', .42), -33)
    s.hands([(b * 4, 'softmall', .5) for b in (0, 4, 8, 12)], -37, name='surf', stand='timpani', hall=-10)
    s.bed('violins', 'sus', [62, 69, 76], 0, 16, -38, lp=2200, hp=300)


def yard(s, N, ch):
    t = ("D3:q' D3:e' F3:e G3:q F3:q' | r:q A3:e G3:e F3:q D3:q' | D3:q' D3:e' F3:e G3:q B3:q' | r:q A3:e G3:e F3:q D3:q' | D3:q' D3:e' F3:e A3:q C4:q' | r:q D4:e C4:e A3:q F3:q' | G3:q' G3:e' Bb3:e D4:q Bb3:q' | r:q C#4:e Bb3:e G3:q E3:q' |"
         " D3:q' D3:e' F3:e A3:q D4:q' | r:q C4:e A3:e F#3:q D3:q' | G3:q' G3:e' Bb3:e D4:q F4:q' | r:q E4:e D4:e C4:q Bb3:q' | A3:q' A3:e' C4:e F4:q E4:q' | r:q D4:e C4:e A3:q F3:q' | G3:q' Bb3:e' D4:e C#4:q A3:q' | D4:q' r:q D3:q' r:q |")
    s.play('tenor', [n for n in N(t, .55) if n.beat % 8 < 4 or n.beat >= 56], -28)
    s.play('trombone', [n for n in N(t, .5) if n.beat % 8 >= 4 and n.beat < 56], -29.5)
    s.play('upbass', walk(ch, 28, 45, 'pl-y', .55, 26 + 12), -28)
    s.brushes(drummer('pl-yard', day.BRUSH, 16, ghosts=.4, push=.2, fills={7: day.B_FILL2, 15: day.B_FILL}), -37)
    s.hands([(b * 4 + x, 'brake', v) for b in range(16) for x, v in ((1, .6), (3, .75))] + [(b * 4 + 3.5, 'brake', .35) for b in range(1, 16, 2)], -31, name='hammer', pan=-.45, ring=.5, eq=(('hp', 500), ('hs', 6000, -5)), room=-4)
    s.hands([(b * 4 + x, 'log', .6) for b in range(16) for x in (0, 2.5)], -33, name='mallet', pan=.35, eq=(('hp', 90), ('lp', 3000)))
    s.play('marimba', comp(ch, [[(0.5, .6, .4), (1.5, .6, .4), (2.5, .6, .4)], [(0, .6, .4), (2, .6, .4), (3.5, .6, .4)]], 57, 74, 2, .5, seed='pl-ym'), -30)
    s.play('harmon', N("r:w | r:w | r:h. A4:e' B4:e' | r:w | r:w | r:w | r:w | r:h. E5:e' G5:e' | r:w | r:w | r:w | r:h. C5:e' E5:e' | r:w | r:w | r:w | r:w |", .5), -34)


def make(lib, work, only, save, report):
    for n, plan in PLAN.items():
        if only and n not in only:
            continue
        fn = globals()['range_' if n == 'range' else n]
        record(lib, f'places-{n}', fn, day.BPM, 16, 4.0, day.SWING, day.CH[plan], day.BED, work, save, report, tail=3.6, suite='places', clip=n, key='F' if plan == 'X' else 'D minor', plan=plan, tune=True, role='section')
