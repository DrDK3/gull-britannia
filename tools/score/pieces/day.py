"""The day suite: the harbour with nothing to hide, in F, and the same harbour with something, in D minor. Six sections of
sixteen bars at 100, that may follow one another in any order; two of them bare, for when somebody has something to say.
Three layers of trouble lie over either set of changes, bar for bar. The main theme is glimpsed (its motif, once or twice a
section, handed about) and never stated.
"""
from studio.band import Session, Swing, Note, changes, comp, notes, pads, shift, walk
from studio.kit import drummer, steps

BPM, BARS = 100, 16
SWING = Swing(0.585)
X = 'F69 | F69 | Bb9 | Bb9 | F69 | D7b9 | Gm9 | C13 | Am7 | D7b9 | Gm7 | Bbm6 | F69 | D7b9 | Gm7 C13 | F69 |'
Y = 'Dm9 | Dm9 | G13 | G13 | Dm9 | Bbmaj9 | Em7b5 | A7b9 | Dm9 | D7b9 | Gm9 | C13 | Fmaj9 | Bbmaj9 | Em7b5 A7b9 | Dm69 |'

# section: the changes it lies over, whether it has a tune
SECTIONS = {'amble': ('X', False), 'errand': ('X', True), 'washing': ('X', True), 'sidle': ('Y', False), 'gossip': ('Y', True), 'lookout': ('Y', True)}
RUNGS = {'x1': ('X', 1), 'x2': ('X', 2), 'x3': ('X', 3), 'y1': ('Y', 1), 'y2': ('Y', 2), 'y3': ('Y', 3)}

N = lambda text, vel=0.6, up=0, art='': notes(text, vel, 0, up=up, art=art)
CH = {'X': changes(X), 'Y': changes(Y)}

BRUSH = [{'K': '6.........4.....', 'S': '....4.......5...', 'H': '....5.......5...', 'G': '..........2.....'},
         {'K': '6.....3.........', 'S': '....4.......5...', 'H': '....5.......5...', 'G': '.......2.......2'},
         {'K': '6.........4...3.', 'S': '....4.......5..2', 'H': '....5.......5...', 'G': '..2.............'}]
B_FILL = {'K': '6.....4.........', 'S': '....4...3.4.4545', 'H': '....5...........'}
B_FILL2 = {'K': '6.........5.....', 'S': '....4.43....3.5.', 'T': '........4.3.....', 'H': '....5...........'}


def rhythm(s, who, bass, vel=.55, stir=True, fills=None):
    s.play('upbass', bass, -28)
    s.brushes(drummer(who, BRUSH, 16, ghosts=.5, push=.2, fills=fills or {7: B_FILL2, 15: B_FILL}), -33, stir=(0, 64, -36) if stir else None)


def amble(s):
    b = N('F1:q. C2:e r:q D2:q | F2:q. C2:e A1:q C2:q | Bb1:q. F2:e r:q Ab2:q | Bb1:q. F2:e D2:q B1:q | C2:q. F2:e r:q A2:q | D2:q. A1:e F#1:q A1:q | G1:q. D2:e r:q Bb1:q | C2:q. G2:e E2:q Bb1:q |'
          ' A1:q. E2:e r:q G2:q | F#2:q. D2:e A1:q D2:q | G2:q. D2:e r:q Bb1:q | Bb1:q. F2:e Db2:q E2:q | F2:q. C2:e r:q A1:q | D2:q. F#2:e A2:q F#2:q | G2:q D2:q C2:q E2:q | F2:q. C2:e F1:q r:q |', .55)
    rhythm(s, 'day-amble', b)
    s.play('vibes', comp(CH['X'], [[(0.5, .7, 1.2), (2.5, .5, .4)], [(1.5, .7, 1.4)], [(0.5, .6, .4), (2.0, .7, 1.3)], [(1.0, .6, .4), (3.5, .7, .6)]], 60, 79, 3, .5, seed='day-am-v'), -31)
    s.play('chop', comp(CH['X'], [[(1, .8, .2), (3, .8, .2)], [(1, .7, .2), (2.5, .5, .15), (3, .8, .2)]], 58, 76, 3, .55, seed='day-am-c'), -37)
    s.play('harp', N('r:w | r:w | r:h. D5:e F5:e | Ab5:q r:h. | r:w | r:h. F#5:e A5:e | r:w | r:q E5:e A5:e Bb5:q r:q | r:w | r:w | r:h. D5:e G5:e | Bb5:e Db6:e r:h. | r:w | r:w | r:w | r:q A4:e C5:e D5:e G5:e r:q |', .45), -36)
    typ = []
    for i, row in enumerate(['5.34.4..5.3.4...', '........4.34....', '5.3.4..4.5.3....', '................'] * 4):
        typ += steps({'click': row}, i * 4)
    s.typewriter(typ, -38)
    s.hands([(b * 4 + 3, 'tri', .5) for b in (2, 10)], -44, name='bell', stand='office', pan=-.4, tune={'tri': -3}, ring=.4)
    s.bed('violins', 'sus', [57, 60, 65], 0, 16, -41, lp=1800)


def errand(s):
    b = walk(CH['X'], 28, 46, 'day-er', .52, 29)
    rhythm(s, 'day-errand', b, fills={3: B_FILL2, 7: B_FILL, 11: B_FILL2, 15: B_FILL})
    tune = ("r:e C4:e F4:e A4:e C5:q' A4:q' | D5:e C5:e A4:e F4:e G4:q r:q | r:e D4:e F4:e Ab4:e D5:q' Bb4:q' | C5:e Bb4:e Ab4:e F4:e D4:q r:q |"
            " r:e C4:e F4:e A4:e C5:q' D5:q' | Eb5:q.- D5:e C5:q A4:q | Bb4:q A4:e G4:e D5:q.- C5:e | A4:q.- G4:e E4:h |"
            " r:e G4:e C5:e E5:e D5:q' C5:q' | F#4:e A4:e C5:e Eb5:e D5:h | r:e D5:e C5:e Bb4:e G4:q' Bb4:q' | Db5:q.- C5:e Bb4:q G4:q |"
            " F4:e C4:e D4:e G4:q.- F4:q | F#4:e A4:e C5:q Bb4:e A4:e F#4:q | G4:e Bb4:e D5:e F5:e E5:e C5:e A4:e G4:e | F4:q' r:q F5:q'* r:q |")
    s.play('clarinet', N(tune, .62), -27.5)
    s.play('bassoon', [n for n in N(tune, .55, up=-12) if n.beat < 32 or n.beat >= 48], -30)
    ans = ("r:w | r:h. C6:e' D6:e' | r:w | r:h. Bb5:e' Ab5:e' | r:w | r:w | r:h. F6:e' E6:e' | r:h E6:e3' D6:e3' C6:e3' A5:q' | r:w | r:h. A5:e' C6:e' | r:w | r:w | r:h r:e C6:e' A5:q' | r:w | r:w | r:q C6:e' A5:e' r:h |")
    s.play('flute', N(ans, .5), -32)
    s.play('celli', comp(CH['X'], [[(0, .6, .5), (2, .5, .5)], [(1, .6, .5), (3, .6, .5)]], 48, 65, 2, .6, seed='day-er-p', art='pizz'), -34, patch=dict(ring=True))
    s.play('jazzgtr', comp(CH['X'], [[(1, .7, .3), (3, .7, .3)], [(0.5, .6, .4), (3, .7, .3)]], 55, 74, 3, .5, seed='day-er-g'), -35)
    s.play('violas', pads(CH['X'][8:12], 53, 70, 3, .35) + pads(CH['X'][12:], 53, 70, 3, .4), -36)
    s.hands([(b * 4 + x, 'fingcym', .5) for b in (3, 11) for x in (3,)], -45, name='teacup', stand='office', pan=.5, tune={'fingcym': -5}, ring=.3)


def washing(s):
    b = N('F1:h C2:q. A1:e | F2:h C2:q A1:q | Bb1:h F2:q. D2:e | Bb1:h Ab1:q Bb1:q | A1:h C2:q. F2:e | F#1:h A1:q D2:q | G1:h D2:q. Bb1:e | C2:h G2:q E2:q |'
          ' A1:h E2:q. C2:e | D2:h F#2:q A2:q | G2:h D2:q. Bb1:e | Bb1:h Db2:q F2:q | C2:h F2:q. A2:e | D2:h A1:q F#1:q | G1:q Bb1:q C2:q E2:q | F2:h F1:q r:q |', .5)
    rhythm(s, 'day-washing', b)
    top = ('A4:h.- G4:e- A4:e- | C5:h.- A4:q- | D5:q.- C5:e- Bb4:h- | Ab4:h.- F4:q | G4:q.- A4:e- C5:h- | Eb5:q.- D5:e- C5:q- A4:q | Bb4:h- D5:h- | E5:h- D5:q- C5:q |'
           ' C5:h.- D5:e- E5:e- | F#5:q.- Eb5:e- D5:q- C5:q | Bb4:h- D5:q.- F5:e- | G5:h- F5:q- Db5:q | C5:h.- A4:q- | C5:q.- Bb4:e- A4:q- F#4:q- | G4:q- Bb4:q- A4:q- E4:q- | F4:h.+e r:e |')
    low = ('C4:h.- D4:q- | F4:h- E4:h- | F4:h- D4:h- | F4:h- D4:h- | E4:h- F4:h- | F#4:h- A4:h- | G4:h- F4:h- | Bb4:h- A4:h- |'
           ' G4:h- E4:h- | A4:h- F#4:h- | F4:h- G4:h- | Db5:h- Bb4:h- | A4:h- F4:h- | F#4:h- C4:h- | D4:h- C4:h- | C4:h.+e r:e |')
    s.play('violins', N(top, .5), -28)
    s.play('violins', N(top, .4, up=12)[: len(N(top))], -36, name='violins above', pan=-.5)
    s.play('horn', N(low, .42), -33)
    s.play('violas', pads(CH['X'], 53, 69, 2, .33), -37, name='violas held')
    hp = []
    for i, c in enumerate(CH['X']):
        p = [m for m in range(48, 84) if m % 12 in c.pcs()]
        n = int(c.dur * 2)
        up = i % 2 == 0
        hp += [Note(c.beat + k * .5, .5, p[(k + i) % len(p) if up else (n - k + i) % len(p)], .38 + .02 * (k % 4 == 0)) for k in range(n) if not (i % 4 == 3 and k > 5)]
    s.play('harp', hp, -34)
    s.play('softvibes', N('r:w | r:h. C5:q | r:w | r:w | r:w | r:w | r:h. F5:e G5:e | r:w | r:w | r:w | r:h. D5:e F5:e | r:w | F5:e C5:e D5:e G5:q.- F5:q- | r:w | r:w | r:q C5:q F5:h |', .5), -33)
    s.play('oboe', N('r:w | r:w | r:w | r:q Ab4:q D5:q.- C5:e | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:q Db5:q F5:q.- E5:e | r:w | r:w | r:w | r:w |', .5), -33)


def sidle(s):
    b = N("D2:q' r:e D2:e F2:q' E2:q' | D2:q' r:e A1:e C2:q' A1:q' | G1:q' r:e G1:e B1:q' D2:q' | G1:q' r:e D2:e F2:q' E2:q' | D2:q' r:e D2:e F2:q' A2:q' | Bb1:q' r:e F2:e D2:q' Bb1:q' | E2:q' r:e Bb1:e G1:q' Bb1:q' | A1:q' r:e E2:e G2:q' C#2:q' |"
          " D2:q' r:e D2:e F2:q' E2:q' | F#2:q' r:e D2:e C2:q' A1:q' | G1:q' r:e D2:e Bb1:q' D2:q' | C2:q' r:e G2:e E2:q' C2:q' | F2:q' r:e C2:e A1:q' C2:q' | Bb1:q' r:e F2:e A2:q' F2:q' | E2:q' Bb1:q' A1:q' C#2:q' | D2:q' r:e A1:e D2:q' r:q |", .55)
    s.play('upbass', b, -28)
    mar = []
    r = [[0, 1.5, 2.5], [0.5, 2, 3], [0, 1, 2.5, 3.5], [0.5, 1.5, 3]]
    for i, c in enumerate(CH['Y']):
        p = [m for m in range(62, 79) if m % 12 in c.pcs()]
        for k, x in enumerate(r[i % 4]):
            if x < c.dur:
                mar.append(Note(c.beat + x, .5, p[(i * 2 + k * 2) % len(p)], .55 + .1 * (k == 0)))
    s.play('marimba', mar, -31)
    s.hands([(b * 4 + x, n, v * (1 + .1 * ((b * 7 + int(x * 4)) % 3 - 1))) for b in range(16) for x, n, v in
             ([(0.5, 'bongoH', .5), (1, 'bongoL', .6), (1.75, 'bongoH', .3), (2.5, 'bongoH', .6), (3, 'bongoL', .5)] if b % 2 == 0 else [(0, 'bongoL', .5), (1.5, 'bongoH', .6), (2.25, 'bongoH', .3), (3, 'bongoL', .6), (3.5, 'bongoH', .5)] + ([(3.75, 'bongoH', .4)] if b % 4 == 3 else []))],
            -36, name='bongos', pan=.4, eq=(('hp', 150), ('peak', 420, 1, -2)))
    s.brushes(drummer('day-sidle', [{'P': '....5.......5...', 'K': '5...............', 'G': '..........2.....'}, {'P': '....5.......5...', 'K': '5.........3.....', 'G': '......2........2'}], 16, ghosts=.6, push=0, fills={7: {'P': '....5.......5...', 'S': '..........3.4.33', 'K': '5...............'}, 15: {'P': '....5...........', 'S': '......3...3.4545', 'K': '5...............'}}), -37)
    s.play('violas', N('r:w | r:w | @.2 [F4 B4]:w- | /@.4 [E4 B4]:h.- r:q | r:w | r:w | @.2 [G4 Bb4]:w- | /@.45 [G4 C#5]:h.- r:q | r:w | r:w | @.2 [F4 Bb4]:w- | /@.4 [E4 Bb4]:h.- r:q | r:w | r:w | r:w | r:w |', .3, art='trem'), -38, name='violas trembling')
    s.play('jazzgtr', N("r:w | r:h r:e A4:e' C5:q' | r:w | r:w | r:w | r:h r:e F4:e' A4:q' | r:w | r:w | r:w | r:h r:e Eb5:e' C5:q' | r:w | r:w | r:w | r:h r:e D5:e' F4:q' | r:w | r:q A3:e' D4:e' A4:q' r:q |", .5), -34)
    s.bed('celli', 'sus', [50, 57, 60], 0, 16, -40, lp=900, hp=120)


def gossip(s):
    b = N('D2:q. A1:e r:e D2:e F2:q | D2:q. A1:e C2:q E2:q | G1:q. D2:e r:e G2:e F2:q | G1:q. D2:e B1:q C2:q | D2:q. A1:e r:e D2:e F2:q | Bb1:q. F2:e D2:q Bb1:q | E2:q. Bb1:e r:e G1:e Bb1:q | A1:q. E2:e C#2:q E2:q |'
          ' D2:q. A1:e r:e D2:e F2:q | F#2:q. D2:e C2:q A1:q | G1:q. D2:e r:e G2:e Bb1:q | C2:q. G2:e E2:q C2:q | F2:q. C2:e r:e F2:e A2:q | Bb2:q. F2:e D2:q Bb1:q | E2:q Bb1:q A1:q C#2:q | D2:q. A1:e D2:q r:q |', .58)
    rhythm(s, 'day-gossip', b, fills={3: B_FILL, 7: B_FILL2, 11: B_FILL, 15: B_FILL2})
    a = ("r:e A4:e D5:e E5:e F5:e' E5:e' D5:q' | r:h. A4:e' C5:e' | B4:q.- A4:e F4:e' G4:e' A4:q' | r:w | r:e A4:e D5:e E5:e F5:e' G5:e' A5:q' | F5:q.- D5:e C5:e' D5:e' F5:q' | E5:e D5:e Bb4:e G4:e' r:h | C#5:e E5:e G5:e' Bb5:e' A5:q' r:q |"
         " r:w | r:h A5:e Eb5:e F#5:e D5:e | G5:q.- F5:e D5:e' Bb4:e' D5:q' | E5:q.- D5:e C5:e' A4:e' Bb4:q' | F5:e C5:e D5:e G5:q.- F5:q- | F5:e D5:e C5:e A4:e Bb4:q' r:q | r:e Bb4:e D5:e G5:e E5:e C#5:e A4:e G4:e | F4:q' r:q D5:q'* r:q |")
    s.play('flute', N(a, .6), -28)
    h = ("r:w | r:e F4:e A4:e' D5:e' C5:q r:q | r:w | r:e B4:e D5:e' F5:e' E5:q~ r:q | r:w | r:w | r:h r:e Bb4:e D5:e' C5:e' | r:w |"
         " r:e A4:e D5:e E5:e F5:e' E5:e' D5:q' | r:w | r:w | r:h r:e C5:e E5:e' G5:e' | r:w | r:h r:e F5:e' D5:e' C5:e' | r:w | r:w |")
    s.play('harmon', N(h, .55), -31)
    s.play('chop', comp(CH['Y'], [[(1, .8, .2), (3, .8, .2)], [(1, .7, .2), (2.5, .5, .15), (3, .8, .2)]], 57, 75, 3, .55, seed='day-go-c'), -37)
    s.play('softvibes', pads(CH['Y'], 60, 77, 3, .4), -35)
    s.play('celli', comp(CH['Y'], [[(0, .6, .5), (2.5, .5, .5)], [(1.5, .6, .5), (3, .6, .5)]], 48, 64, 2, .55, seed='day-go-p', art='pizz'), -36, patch=dict(ring=True))
    s.hands([(b * 4 + k / 2, 'shakeD' if k % 2 == 0 else 'shakeU', .6 if k % 2 == 0 else .35) for b in range(8, 16) for k in range(8)], -45, name='shaker', pan=.6, eq=(('hp', 2500),))


def lookout(s):
    b = walk(CH['Y'], 28, 46, 'day-lo', .54, 26 + 12)
    rhythm(s, 'day-lookout', b, fills={3: B_FILL2, 7: B_FILL, 11: B_FILL, 15: B_FILL2})
    # the garrison goes by at a distance, and somebody counts them
    g = 'D2:h A2:q.- G2:e | Bb2:h A2:h | G2:q F2:q E2:q D2:q | G2:h. r:q | D2:h A2:q.- C3:e | D3:h Bb2:h | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w | r:w |'
    s.play('bassoon', N(g, .5, up=12), -31)
    t = ('r:w | r:w | r:w | r:h r:e D3:e F3:e A3:e | C4:q.- A3:e F3:q E3:q | D3:q.- F3:e A3:h | G3:e Bb3:e D4:q E4:q.- D4:e | C#4:h Bb3:e G3:e E3:q |'
         ' F3:q.- E3:e D3:e A3:e D4:q | C4:e Eb4:e D4:q.- C4:e A3:q | Bb3:q.- A3:e G3:e Bb3:e D4:q | C4:q. Bb3:e A3:q E3:q | F3:e C3:e D3:e G3:q.- F3:q | A3:q.- F3:e D3:q F3:q | E3:e G3:e Bb3:e D4:e C#4:e Bb3:e G3:e E3:e | D3:h.~ r:q |')
    s.play('tenor', N(t, .52), -28.5)
    s.play('flute', N("r:w | r:q D5:s A4:s Bb4:e' r:h | r:w | r:h. r:q | r:w | r:w | r:w | r:h Bb5:e' A5:e' G5:q' | r:w | r:h. D6:e' C6:e' | r:w | r:h. E5:e' G5:e' | r:w | r:h A5:e' C6:e' F5:q' | r:w | r:q A5:s E5:s F5:e' r:h |", .5), -33)
    s.play('jazzgtr', comp(CH['Y'], [[(1, .7, .3), (3, .7, .3)], [(0.5, .6, .4), (3, .7, .3)]], 55, 74, 3, .5, seed='day-lo-g'), -35)
    s.play('violins', pads(CH['Y'][8:], 62, 79, 3, .3), -37)
    s.play('vibes', comp(CH['Y'], [[(2.5, .6, 1.2)], [(3.5, .6, .5)]], 60, 78, 3, .45, seed='day-lo-v'), -35)


def rung(s, k, plan):
    ch = CH[plan]
    root = lambda c, lo=28: min(m for m in range(lo, lo + 12) if m % 12 == c.bass)
    if k == 1:
        # somebody has looked up: a tick, a plucked bass that will not settle, the violas holding their breath
        s.hands([(b * 4 + x, 'blockH' if i % 4 == 0 else 'blockL', .7 if i % 4 == 0 else .42 + .05 * (b % 3)) for b in range(16) for i, x in enumerate([0, 1, 1.5, 2, 3, 3.5] if b % 2 else [0, 1, 2, 2.5, 3])], -35, name='tick', pan=.1, eq=(('hp', 300),))
        pz = []
        for c in ch:
            for x, up, v in ((0.5, 12, .55), (1.5, 19 if (c.root + 7) % 12 in c.pcs() else 18, .5), (2.5, 12, .55), (3.5, 24, .6)):
                if x < c.dur:
                    m = root(c, 28) + up
                    pz.append(Note(c.beat + x, .5, m if m % 12 in c.pcs() or up in (12, 24) else m - 7, v))
        s.play('celli', [Note(n.beat, n.dur, max(36, n.midi), n.vel, 'pizz') for n in pz], -31, patch=dict(ring=True), pan=.05)
        s.play('violas', [Note(n.beat, n.dur, n.midi, .3, 'trem', '-') for n in pads(ch, 55, 69, 2, .3)], -34, pan=0)
    elif k == 2:
        # they are looking: sticks, toms, a picked bass in quavers
        pat = [{'K': '8.....6...7.....', 'T': '......4.......5.', 'L': '..5.......5.....', 'S': '....7.......7...', 'G': '.2...2...2.....2'},
               {'K': '8..5......7...5.', 'T': '......5.....4...', 'L': '..4.....5.......', 'S': '....7.......7...', 'G': '.2.....2...2.2..'}]
        s.sticks(drummer(f'day-r2-{plan}', pat, 16, ghosts=.6, push=.3, fills={7: {'K': '8.....6.........', 'S': '....7...5.556.78', 'T': '..........6.....', 'L': '......5.........'}, 15: {'K': '8.....6...8.....', 'S': '....7.5.6.6.7...', 'T': '.......5.5......', 'L': '............7878'}}), -28, room=-6)
        bs = []
        for i, c in enumerate(ch):
            a = root(c, 28)
            n = int(c.dur * 2)
            for q in range(n):
                up = (0, 0, 12, 0, 0, 12, 0, 10 if 10 in c.tones else 12)[q % 8]
                bs.append(Note(c.beat + q * .5, .5, a + up, .75 if q % 4 == 0 else .55, "", "'" if q % 2 else ''))
        s.play('pickbass', bs, -30)
        s.play('piano', [Note(c.beat + x, .25, root(c, 36) + d, v, '', "'") for i, c in enumerate(ch) for x, v in ((0, .7), (1.5, .6)) if x < c.dur for d in (0, 12)], -33)
        s.play('violins', [Note(n.beat, n.dur, n.midi, .35, 'trem', '-') for n in pads(ch, 62, 78, 2, .3)], -34)
    else:
        # and they have found something to look at: brass, drums of the regiment, the strings biting
        stab = [[(0, .8, .3), (1.5, .75, .3)], [(2.5, .85, .4)], [(0, .8, .3), (0.75, .6, .2), (1.5, .8, .3)], [(1.5, .8, .3), (3.5, .85, .4)]]
        br = comp(ch, stab, 58, 75, 3, .85, seed=f'day-r3-{plan}')
        s.play('trumpet', br, -30, pan=.3)
        s.play('trombone', shift(comp(ch, stab, 46, 60, 2, .85, root=True, seed=f'day-r3b-{plan}'), 0, 0), -30)
        sp = []
        for i, c in enumerate(ch):
            p = [m for m in range(67, 88) if m % 12 in c.pcs()]
            for q in range(int(c.dur * 4)):
                if (q % 8) in (0, 1, 2, 3, 6) or i % 4 == 3:
                    sp.append(Note(c.beat + q * .25, .25, p[(q + i) % 5], .6 + .15 * (q % 4 == 0), 'spic'))
        s.play('violins', sp, -31)
        s.hands(steps({'march': '7.4.7.447.4.7.44|7.4.7.44744.8...|7.4.7.447.4.7.44|7447447.45567889' * 4}), -34, name='side drum', stand='tuba', pan=.25, depth=18, eq=(('hp', 140), ('hs', 7000, -2)), room=-5)
        s.play('timpani', [Note(c.beat, 1, next(m for m in range(40, 52) if m % 12 == c.bass), .6) for i, c in enumerate(ch) if i % 2 == 0], -33)


BED = dict(target=-23.0, ceiling=-3.2, tilt=(('peak', 280, 0.7, -2), ('peak', 580, 0.9, -2), ('hs', 4500, 2.0), ('hs', 10000, 0.5)))
LAYER = {1: -28.5, 2: -23.5, 3: -23.0}


def make(lib, work, only, save, report):
    from studio.suite import suite
    suite(lib, work, only, save, report, 'day', BPM, 4.0, SWING, SECTIONS, RUNGS, CH, globals(), rung, BED, LAYER, 'F and D minor')
