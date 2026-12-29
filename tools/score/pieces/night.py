"""The night suite: the same harbour after dark, and any hour of it below ground. Five beats in the bar (long, short, short), at the
day's own length of bar, so that nothing in it quite sets its foot down. Six sections of sixteen bars over two sets of changes, two of
them bare; three layers of trouble for either. The motifs are the theme's, seen by lamplight.
"""
from studio.band import Session, STRAIGHT, Note, changes, comp, notes, pads
from studio.kit import drummer, steps

BPM, BARS, BAR = 125, 16, 5.0
X = 'Dm9 | Dm9 | Bbmaj9 | Bbmaj9 | Gm9 | Gm9 | A7b9 | A7b9 | Dm9 | Dm9 | Ebmaj7 | Ebmaj7 | Gm9 | Em7b5 | A7b9 | Dm69 |'
Y = 'Gm9 | Gm9 | C13 | C13 | Fmaj9 | Fmaj9 | Bbmaj9 | Em7b5*3 A7b9*2 | Gm9 | Gm9 | Am7 | D7b9 | Gm9 | C13 | Fmaj9 | Em7b5*3 A7b9*2 |'
SECTIONS = {'lamps': ('N', False), 'watch': ('M', False), 'cat': ('N', True), 'tide': ('M', True), 'moon': ('N', True), 'ledger': ('M', True)}
RUNGS = {'n1': ('N', 1), 'n2': ('N', 2), 'n3': ('N', 3), 'm1': ('M', 1), 'm2': ('M', 2), 'm3': ('M', 3)}
CH = {'N': changes(X, bar=BAR), 'M': changes(Y, bar=BAR)}
N = lambda text, vel=0.6, up=0, art='': notes(text, vel, 0, bar=BAR, up=up, art=art)

BRUSH = [{'K': '5.............3.....', 'S': '........4.....4.....', 'H': '........5.....5.....', 'G': '......2.........2...'},
         {'K': '5.........3.........', 'S': '........4.....5...2.', 'H': '........5.....5.....', 'G': '...2................'}]
FILL = {'K': '5...................', 'S': '........4...3.4.3434', 'H': '........5...........'}
FILL2 = {'K': '5.......4...........', 'T': '..............4.3...', 'S': '........4.........33', 'H': '........5.....5.....'}


def low(ch, pat):
    """A bass in fives: the root, and what the pattern says of the chord's own tones (beat, step up the chord, length, touch)."""
    out = []
    for i, c in enumerate(ch):
        r = min(m for m in range(28, 40) if m % 12 == c.bass)
        t = sorted({(p - c.bass) % 12 for p in c.pcs()})
        third = next((x for x in t if x in (3, 4)), 0)
        fifth = next((x for x in t if x in (6, 7)), 7)
        sev = next((x for x in t if x in (10, 11, 9)), 12)
        deg = {'1': 0, '3': third, '5': fifth, '7': sev, '8': 12, '.5': fifth - 12}
        for b, d, l, v in pat[i % len(pat)]:
            if b < c.dur - 1e-6:
                m = r + deg[d]
                out.append(Note(c.beat + b, min(l, c.dur - b), m if m >= 28 else m + 12, v))
    return out


def rhythm(s, who, bass, stir=True, level=-34, fills=None):
    s.play('upbass', bass, -28)
    s.brushes(drummer(who, BRUSH, 16, bar=BAR, per=20, open_=0, ghosts=.5, push=.2, fills=fills or {7: FILL2, 15: FILL}), level, stir=(0, 80, -37) if stir else None)


def lamps(s):
    rhythm(s, 'night-lamps', low(CH['N'], [[(0, '1', 1.8, .55), (2, '5', 1.4, .45), (3.5, '8', 1.2, .5)], [(0, '1', 1.8, .5), (2, '7', 1.4, .42), (3.5, '5', 1.2, .45)]]))
    s.play('softvibes', comp(CH['N'], [[(0, .6, 1.8), (3.5, .45, 1.3)], [(2, .55, 2.5)]], 58, 77, 3, .5, seed='ni-l-v', bar=BAR), -31)
    s.play('harp', N('r:w r:q | r:h. D5:e F5:e A5:q | r:w r:q | r:w C5:e F5:e | r:w r:q | r:h. F5:e A5:e D6:q | r:w r:q | r:w E5:e Bb5:e | r:w r:q | r:h. E5:e A5:e C6:q | r:w r:q | r:w D5:e G5:e | r:w r:q | r:h. Bb4:e E5:e G5:q | r:w r:q | r:h. A4:e E5:e B5:q |', .45), -35)
    s.play('jazzgtr', comp(CH['N'], [[(0.5, .6, .4)], [(3.5, .6, .8)]], 55, 74, 3, .45, seed='ni-l-g', bar=BAR), -36)
    s.bed('violins', 'sus', [57, 62, 65], 0, 16, -39, lp=1500)
    s.bed('glass', 'sus', [69, 74], 0, 16, -43, name='glasses', lp=4000, hp=500)


def watch(s):
    s.play('upbass', low(CH['M'], [[(0, '1', .5, .55), (2, '1', .4, .45), (3.5, '5', .4, .5)], [(0, '1', .5, .5), (1.5, '5', .4, .4), (3.5, '8', .4, .5)]]), -28)
    mar = []
    r = [[0, 1.5, 2, 3.5], [0.5, 2, 3, 4.5], [0, 1, 2.5, 3.5], [0.5, 1.5, 3.5]]
    for i, c in enumerate(CH['M']):
        p = [m for m in range(60, 78) if m % 12 in c.pcs()]
        for k, x in enumerate(r[i % 4]):
            if x < c.dur:
                mar.append(Note(c.beat + x, .5, p[(i * 3 + k * 2) % len(p)], .5 + .12 * (k == 0)))
    s.play('marimba', mar, -31, pan=-.2)
    s.hands([(b * 5 + x, n, v) for b in range(16) for x, n, v in ([(0, 'bongoL', .5), (1.5, 'bongoH', .35), (2, 'bongoL', .4), (3.5, 'bongoH', .5)] if b % 2 == 0 else [(0, 'bongoL', .5), (2, 'bongoH', .45), (2.75, 'bongoH', .25), (3.5, 'bongoL', .5), (4.5, 'bongoH', .35)])], -37, name='bongos', pan=.35, eq=(('hp', 150), ('peak', 420, 1, -2)))
    s.brushes(drummer('night-watch', [{'P': '........5.....5.....', 'K': '5...................', 'G': '...........2........'}], 16, bar=BAR, per=20, open_=0, ghosts=.6, push=0, fills={7: {'P': '........5.....5.....', 'S': '..............3.4.33', 'K': '5...................'}}), -38)
    s.play('violas', N('r:w r:q | r:w r:q | @.2 [Bb4 E5]:w+q- | /@.4 [A4 E5]:h.- r:h | r:w r:q | r:w r:q | @.2 [A4 D5]:w+q- | /@.42 [G4 D5]:h.- [G4 C#5]:h- | r:w r:q | r:w r:q | @.2 [G4 C5]:w+q- | /@.42 [F#4 C5]:h.- r:h | r:w r:q | r:w r:q | r:w r:q | r:w r:q |', .3, art='trem'), -37, name='violas trembling', pan=0)
    s.play('celli', N("r:h. r:e D3:e' G3:q' | r:w r:q | r:h. r:e G3:e' Bb3:q' | r:w r:q | r:h. r:e C3:e' E3:q' | r:w r:q | r:h. r:e F3:e' A3:q' | r:w r:q | r:h. r:e D3:e' G3:q' | r:w r:q | r:h. r:e E3:e' A3:q' | r:w r:q | r:h. r:e D3:e' G3:q' | r:w r:q | r:h. r:e C3:e' E3:q' | r:w r:q |", .6, art='pizz'), -33, patch=dict(ring=True))
    s.bed('celli', 'sus', [43, 50, 55], 0, 16, -40, lp=800, hp=100)


def cat(s):
    rhythm(s, 'night-cat', low(CH['N'], [[(0, '1', 1.4, .6), (1.5, '5', .5, .45), (2, '8', 1.4, .55), (3.5, '7', .9, .5), (4.5, '5', .5, .45)], [(0, '1', 1.4, .6), (2, '3', 1, .5), (3, '5', .5, .45), (3.5, '8', 1.4, .55)]]), fills={3: FILL2, 7: FILL, 11: FILL2, 15: FILL})
    t = ("r:e A4:e D5:e E5:e F5:q.- E5:e- D5:q | r:h r:e A4:e' C5:e' D5:e' r:q | r:e A4:e D5:e F5:e A5:q.- G5:e- F5:q | C5:h.~ r:h |"
         " r:e G4:e Bb4:e D5:e F5:q.- D5:e- Bb4:q | A4:q.- Bb4:e- D5:h r:q | C#5:e E5:e G5:e Bb5:e A5:q.- G5:e- E5:q | C#5:h.~ r:h |"
         " r:e A4:e D5:e E5:e F5:q.- G5:e- A5:q | r:h r:e D5:e' F5:e' A5:e' r:q | r:e Bb4:e D5:e G5:e F5:q.- D5:e- Bb4:q | G4:h.~ r:h |"
         " r:e D5:e F5:e A5:e G5:q.- F5:e- D5:q | E5:q.- D5:e- Bb4:h- G4:q | C#5:e Bb4:e A4:e G4:e C#5:q.- E5:e- G4:q | A4:h.~ r:h |")
    s.play('harmon', N(t, .6), -27.5, eq=(('hp', 260), ('peak', 2500, 1.1, -6.5), ('hs', 7000, -3)))
    a = ("r:w r:q | r:w r:q | r:w r:q | r:h. F4:e' A4:e' D5:q' | r:w r:q | r:w r:q | r:w r:q | r:h. G4:e' Bb4:e' E5:q' | r:w r:q | r:w r:q | r:w r:q | r:h. D4:e' G4:e' Bb4:q' | r:w r:q | r:w r:q | r:w r:q | r:h. E4:e' A4:e' B4:q' |")
    s.play('twang', N(a, .5), -32)
    s.play('celli', comp(CH['N'], [[(0, .6, .5), (2, .5, .5), (3.5, .5, .5)], [(1.5, .6, .5), (3.5, .6, .5)]], 48, 64, 2, .55, seed='ni-c-p', art='pizz', bar=BAR), -34, patch=dict(ring=True))
    s.play('vibes', comp(CH['N'], [[(0.5, .6, 1.2), (3.5, .6, .8)], [(2, .6, 1.4)]], 58, 77, 3, .45, seed='ni-c-v', bar=BAR), -34)
    s.play('violas', pads(CH['N'][8:], 53, 69, 3, .32), -36)


def tide(s):
    rhythm(s, 'night-tide', low(CH['M'], [[(0, '1', 1.9, .55), (2, '5', 1.4, .45), (3.5, '8', 1.4, .48)], [(0, '1', 1.9, .5), (3.5, '5', 1.4, .45)]]), level=-36)
    t = ('D5:h.- F5:h- | A5:h.- G5:h- | E5:h.- G5:h- | A5:q.- G5:e- E5:h.- | C5:h.- E5:h- | G5:q.- E5:e- C5:h.- | D5:h.- F5:h- | G5:h.- E5:q- C#5:q- |'
         ' Bb5:h.- A5:h- | F5:h.- D5:h- | E5:h.- G5:h- | F#5:q.- Eb5:e- D5:h.- | D5:h.- Bb4:h- | A4:h.- E5:h- | G5:h.- C5:h- | D5:h.- C#5:h |')
    s.play('violins', N(t, .48), -28.5)
    s.play('flute', N(t, .5, up=12)[16:], -33)
    s.play('horn', N('Bb3:h.- A3:h- | F4:h.- D4:h- | Bb3:h.- E4:h- | E4:h.- Bb3:h- | A3:h.- C4:h- | E4:h.- A3:h- | Bb3:h.- D4:h- | Bb3:h.- A3:h- | D4:h.- F4:h- | D4:h.- Bb3:h- | C4:h.- E4:h- | C4:h.- A3:h- | F4:h.- D4:h- | E4:h.- Bb3:h- | A3:h.- E4:h- | G3:h.- A3:h |', .42), -33)
    s.play('violas', pads(CH['M'], 53, 69, 2, .32), -36)
    hp = []
    for i, c in enumerate(CH['M']):
        p = [m for m in range(48, 84) if m % 12 in c.pcs()]
        n = int(c.dur * 2)
        for k in range(n):
            if k % 10 != 9 and not (i % 4 == 3 and k > 6):
                j = k if k < 5 else 9 - k
                hp.append(Note(c.beat + k * .5, .5, p[(j + i % 3) % len(p)], .42 - .03 * (k % 2)))
    s.play('harp', hp, -33)
    s.play('oboe', N('r:w r:q | r:w r:q | r:w r:q | r:h r:e C5:e- Bb4:e- G4:e- C5:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:h r:e A4:e- C5:e- D5:e- F#4:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q |', .45), -34)


def moon(s):
    rhythm(s, 'night-moon', low(CH['N'], [[(0, '1', 1.9, .55), (2, '5', 1.4, .45), (3.5, '3', 1.4, .48)], [(0, '1', 1.9, .5), (2, '8', 1.4, .45), (3.5, '7', 1.4, .45)]]), level=-34)
    t = ('A3:q. D4:e E4:h.- | F4:q.- E4:e- C4:h- r:q | D4:q. F4:e A4:h.- | G4:q.- F4:e- D4:h- r:q | Bb3:q. D4:e F4:h.- | A4:e G4:e F4:e D4:e Bb3:h- r:q | C#4:q. E4:e G4:h.- | Bb4:q.- A4:e- E4:h- r:q |'
         ' F4:q. A4:e C5:h.- | A4:e F4:e E4:e D4:e A3:h- r:q | Bb3:q. D4:e G4:h.- | F4:q.- D4:e- Bb3:h- r:q | D4:q. F4:e A4:h.- | G4:e Bb4:e G4:e E4:e D4:h- r:q | C#4:q. E4:e Bb4:q.- A4:e- G4:q- | F4:h.~ r:h |')
    s.play('tenor', N(t, .5), -28)
    s.play('softvibes', comp(CH['N'], [[(2, .55, 2.8)], [(0.5, .5, 1.2), (3.5, .5, 1.3)]], 60, 79, 3, .48, seed='ni-m-v', bar=BAR), -33)
    s.play('piano', comp(CH['N'], [[(3.5, .5, 1.2)], [(4.5, .45, .4)], [(2, .5, 1.2)], [(3.5, .5, .4), (4.5, .4, .4)]], 60, 81, 3, .4, seed='ni-m-p', bar=BAR), -35)
    s.play('violins', pads(CH['N'][4:], 62, 78, 3, .3), -36)
    s.play('celli', pads(CH['N'], 45, 57, 1, .33, root=True), -37)
    s.play('flute', N("r:w r:q | r:w r:q | r:w r:q | r:h. r:e C5:e- F5:q- | r:w r:q | r:w r:q | r:w r:q | r:h. r:e E5:e- G5:q- | r:w r:q | r:w r:q | r:w r:q | r:h. r:e G5:e- Bb5:q- | r:w r:q | r:w r:q | r:w r:q | r:w r:q |", .42), -35)


def ledger(s):
    rhythm(s, 'night-ledger', low(CH['M'], [[(0, '1', .5, .55), (1.5, '5', .4, .42), (2, '8', .5, .5), (3.5, '5', .5, .5)], [(0, '1', .5, .55), (2, '3', .5, .48), (3, '5', .4, .42), (3.5, '1', .5, .5)]]), stir=False, fills={3: FILL2, 7: FILL2, 11: FILL, 15: FILL})
    g = ('G2:h D3:q.- C3:e- D3:q | F3:q.- D3:e- Bb2:h- r:q | C3:h G3:q.- F3:e- E3:q | Bb2:q.- C3:e- E3:h- r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q |'
         ' G2:h D3:q.- C3:e- D3:q | Bb3:q.- A3:e- F3:h- r:q | A2:h E3:q.- D3:e- E3:q | F#3:q.- Eb3:e- D3:h- r:q | G2:h.- Bb2:h- | C3:h.- E3:h- | F2:h.- A2:h- | E2:h.- A2:h |')
    s.play('bassoon', N(g, .6), -28.5)
    c = ('r:w r:q | r:w r:q | r:w r:q | r:w r:q | C4:e F4:e A4:e C5:e E5:q.- C5:e- A4:q | G4:q.- A4:e- C5:h- r:q | D5:e C5:e A4:e F4:e D4:q.- F4:e- A4:q | Bb4:q.- G4:e- D4:q- C#4:h |'
         " r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:e D4:e G4:e Bb4:e D5:q.- Bb4:e- A4:q | Bb4:q.- A4:e- E4:h- r:q | A4:e C5:e E5:e C5:e A4:q.- G4:e- C4:q | D4:q.- E4:e- G4:q- C#4:h |")
    s.play('clarinet', N(c, .55), -29)
    s.play('flute', N("r:w r:q | r:h. D5:e' F5:e' A5:q' | r:w r:q | r:h. E5:e' A5:e' Bb5:q' | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:w r:q | r:h. F5:e' A5:e' D6:q' | r:w r:q | r:h. Eb5:e' F#5:e' A5:q' | r:w r:q | r:w r:q | r:w r:q | r:w r:q |", .45), -34)
    s.play('chop', comp(CH['M'], [[(2, .7, .2), (3.5, .7, .2)], [(2, .7, .2), (3.5, .7, .2), (4.5, .5, .15)]], 57, 75, 3, .5, seed='ni-e-c', bar=BAR), -37)
    s.play('celli', comp(CH['M'], [[(0, .6, .5), (3.5, .5, .5)], [(2, .6, .5)]], 48, 64, 2, .5, seed='ni-e-p', art='pizz', bar=BAR), -36, patch=dict(ring=True))
    typ = []
    for i, row in enumerate(['4.34.4..5.3.4.......', '........4.34.3......', '5.3.4..4.5.3........', '....................'] * 4):
        typ += steps({'click': row}, i * 5, per=20, bar=BAR)
    s.typewriter(typ, -38)
    s.play('violas', pads(CH['M'][12:], 53, 69, 3, .32), -36)


def rung(s, k, plan):
    ch = CH[plan]
    root = lambda c, lo=28: min(m for m in range(lo, lo + 12) if m % 12 == c.bass)
    if k == 1:
        s.hands([(b * 5 + x, 'blockH' if i == 0 else 'blockL', .65 if i == 0 else .4 + .05 * (b % 3)) for b in range(16) for i, x in enumerate([0, 1, 2, 3, 3.5, 4.5] if b % 2 else [0, 1, 2, 3, 3.5])], -35, name='tick', pan=.1, eq=(('hp', 300),))
        pz = []
        for c in ch:
            for x, up, v in ((0.5, 12, .55), (2, 24, .5), (2.5, 12, .5), (4, 12, .5), (4.5, 24, .6)):
                if x < c.dur:
                    pz.append(Note(c.beat + x, .5, max(36, root(c) + up), v, 'pizz'))
        s.play('celli', pz, -31, patch=dict(ring=True), pan=.05)
        s.play('violas', [Note(n.beat, n.dur, n.midi, .3, 'trem', '-') for n in pads(ch, 55, 69, 2, .3)], -34, pan=0)
    elif k == 2:
        pat = [{'K': '8.....6.......7.....', 'T': '....4.......4.......', 'L': '..5.......5.........', 'S': '........7.......7...', 'G': '.2...2.....2.....2.2'},
               {'K': '8..5..........7...5.', 'T': '.....4......5.......', 'L': '..4.......5.....4...', 'S': '........7.........7.', 'G': '.2.....2...2.2......'}]
        s.sticks(drummer(f'night-r2-{plan}', pat, 16, bar=BAR, per=20, open_=0, ghosts=.6, push=.3, fills={7: {'K': '8.....6.............', 'S': '........7...5.556.78', 'L': '..5.................'}, 15: {'K': '8.....6.......8.....', 'S': '........7.5.6.......', 'T': '..............5.5...', 'L': '................7878'}}), -28, room=-6)
        bs = []
        for c in ch:
            a = root(c)
            for q in range(int(c.dur * 2)):
                up = (0, 0, 12, 0, 0, 12, 0, 0, 12, 10 if 10 in c.tones else 12)[q % 10]
                bs.append(Note(c.beat + q * .5, .5, a + up, .75 if q in (0, 4, 7) else .55, '', "'" if q % 2 else ''))
        s.play('pickbass', bs, -30)
        s.play('piano', [Note(c.beat + x, .25, root(c, 36) + d, v, '', "'") for c in ch for x, v in ((0, .7), (2, .55), (3.5, .6)) if x < c.dur for d in (0, 12)], -33)
        s.play('violins', [Note(n.beat, n.dur, n.midi, .35, 'trem', '-') for n in pads(ch, 62, 78, 2, .3)], -34)
    else:
        stab = [[(0, .8, .3), (2, .75, .3)], [(3.5, .85, .4)], [(0, .8, .3), (1.5, .6, .2), (2, .8, .3)], [(2, .8, .3), (3.5, .85, .4)]]
        s.play('trumpet', comp(ch, stab, 58, 75, 3, .85, seed=f'night-r3-{plan}', bar=BAR), -30, pan=.3)
        s.play('trombone', comp(ch, stab, 46, 60, 2, .85, root=True, seed=f'night-r3b-{plan}', bar=BAR), -30)
        sp = []
        for i, c in enumerate(ch):
            p = [m for m in range(67, 88) if m % 12 in c.pcs()]
            for q in range(int(c.dur * 4)):
                if q % 20 in (0, 1, 2, 3, 8, 9, 14, 15, 16) or i % 4 == 3:
                    sp.append(Note(c.beat + q * .25, .25, p[(q + i) % 5], .6 + .15 * (q % 20 in (0, 8, 14)), 'spic'))
        s.play('violins', sp, -31)
        s.hands(steps({'march': '7.4.7.447.4.7.447.44|7.4.7.4474.44.8...4.|7.4.7.447.4.7.447.44|7447447.445667788999' * 4}, per=20, bar=BAR), -34, name='side drum', stand='tuba', pan=.25, depth=18, eq=(('hp', 140), ('hs', 7000, -2)), room=-5)
        s.play('timpani', [Note(c.beat, 1, next(m for m in range(40, 52) if m % 12 == c.bass), .6) for i, c in enumerate(ch) if i % 2 == 0], -33)


BED = dict(target=-23.0, ceiling=-3.2, tilt=(('peak', 280, 0.7, -2), ('peak', 580, 0.9, -1.5), ('hs', 4500, 2.0), ('hs', 10000, 0.5)))
LAYER = {1: -28.5, 2: -23.5, 3: -23.0}


def make(lib, work, only, save, report):
    from studio.suite import suite
    suite(lib, work, only, save, report, 'night', BPM, BAR, STRAIGHT, SECTIONS, RUNGS, CH, globals(), rung, BED, LAYER, 'D and G minor')
