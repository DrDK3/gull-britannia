"""The end sheets. `won`: the main theme's second strain and its tail, in B flat, a small band pleased with itself; it says it once
and stops on a joke. `lost`: the garrison's theme alone in G minor, a form being filled in, and a flute that sighs for Section G.
"""
from studio import band, dsp
from studio.band import Session, Swing, changes, comp, notes, pads, walk, Note
from studio.desk import master
from studio.kit import drummer, steps
from pieces.theme import LONG, UNDER

N = lambda text, vel=0.6, up=0, art='', at=0: notes(text, vel, at * 4, up=up, art=art)
KEY = 'B flat; G minor'
WON = 'Bbmaj9 | Gm9 | Cm9 | F13 | Dm7 | G7b9 | Cm7 Ebm6 | C9 F13 | Bb69 | Ebm6 | Bb69 | Bb69 |'
LOST = 'Gm | Cm D7 | Cm7 D7 | Gm | Ebmaj7 | Cm6 D7 | Gm | Gm |'


def won(s):
    ch = s.chart = changes(WON)
    top = ('D5:h.- C5:e- D5:e- | F5:h.- D5:q | Eb5:q.- D5:e- C5:q- G4:q | A4:h- C5:q- Eb5:q- |'
           ' D5:h.- Eb5:e- F5:e- | Ab5:q.- G5:e- F5:q- D5:q | Eb5:q- D5:q- C5:q.- Bb4:e- | D5:q- C5:q- A4:q.- C5:e- | Bb4:h.+e r:e |')
    s.play('tenor', N(top, .72, up=-12)[:14], -22.5)
    s.play('violins', N(top, .7), -24)
    s.play('violins', N(top, .55, up=12), -30, name='violins above', pan=-.5)
    under = 'F4:h.- G4:q- | Bb4:h- A4:h- | G4:h.- F4:q- | Eb4:h- G4:h | F4:h.- G4:q- | B4:h- Ab4:h- | G4:h- Gb4:h- | E4:h- Eb4:h- | D4:h.+e r:e |'
    s.play('horn', N(under, .55), -28.5)
    s.play('celli', N(under, .5, up=-12), -30)
    # Section G has the last word, twice, and the office has the very last
    tail = "Bb3:e F3:e G3:e C4:q.- Bb3:q | Eb4:e Bb3:e C4:e Gb4:q.- Eb4:q | Bb3:e F3:e G3:e C4:q.- Bb3:q | r:h Bb3:q'> r:q |"
    s.play('twang', N(tail, .8, at=8), -23, echo=(1.5 * 60 / 116, .3, -14))
    s.play('vibes', N(tail, .5, up=12, at=8)[:15] + [n for n in comp(ch[:9], [[(0.5, .8, .4), (2.5, .6, .4)], [(1.0, .7, .4), (3.5, .7, .6)]], 60, 79, 3, .5, seed='wv') if n.beat < 32], -30)
    s.play('flute', N("r:h r:e D6:e' F6:e' A6:e' | r:w | r:h r:e G5:e' Bb5:e' D6:e' | r:h C6:e3' D6:e3' Eb6:e3' F6:q' | r:w | r:h. Ab6:s G6:s F6:s D6:s | r:w | r:w | r:h. D6:e' C6:e' | Bb5:q' r:h Eb6:e' Bb5:e' | r:h G5:s A5:s Bb5:s C6:s D6:e' F6:e' | r:h Bb5:q'> r:q |", .6), -28)
    s.play('clarinet', N("r:w | r:h D5:e' F5:e' A5:q' | r:w | r:w | r:h. A4:e' C5:e' | r:w | r:w | r:h Bb4:e' A4:e' G4:q' | r:w | r:w | r:h E5:s F5:s G5:s A5:s F5:e' D5:e' | r:h D5:q'> r:q |", .6), -29)
    b = N('Bb1:q. F2:e Bb2:q A2:q | G2:q. D2:e G1:q B1:q | C2:q. G2:e C3:q Bb2:q | A2:q. F2:e C2:q E2:q | D2:q. A2:e D2:q F2:q | G2:q. F2:e D2:q B1:q | C2:q G2:q Eb2:q Gb2:q | C2:q G1:q F1:q A1:q |'
          ' Bb1:q. F2:e Bb2:q F2:q | Eb2:q. Bb1:e Gb2:q Eb2:q | Bb1:q. F2:e Bb2:q D2:q | r:h Bb1:q r:q |', .7)
    s.play('upbass', b, -25)
    ride = [{'K': '9.....6...7.....', 'S': '....7.......8...', 'D': '7...7.5.7...7.5.', 'P': '....5.......5...', 'G': '.......2.2.....2'}, {'K': '9.....7.......5.', 'S': '....7.......8..3', 'D': '7...7.5.7...7.5.', 'P': '....5.......5...', 'G': '..2......2......'}]
    kit = drummer('won', ride, 11, 0, ghosts=.4, crash=(0, 8), fills={3: {'K': '9.....6...7.....', 'S': '....7.....2.45.7', 'D': '7...7.5.7.......', 'P': '....5...........'}, 7: {'K': '9.....7...9.....', 'S': '....8.5.57..7799', 'T': '.......4........', 'D': '7...7...........'}})
    kit += steps({'S': '4.3.556.........', 'K': '........9.......', 'O': '........6.......'}, 44)
    s.sticks(kit, -22.5, crush=-10, room=-8, plate=-27)
    s.hands([(b * 4 + x, 'tamb', .7) for b in range(11) for x in (1, 3)], -36, name='tambourine', pan=-.55, eq=(('hp', 900),))
    s.play('chop', [n for n in comp(ch, [[(1, .8, .2), (3, .9, .2)], [(1, .8, .2), (2.5, .5, .15), (3, .9, .2)]], 58, 77, 3, .7, seed='wc') if n.beat < 44], -34)
    s.play('piano', [n for n in comp(ch, [[(0.5, .7, .3), (2.5, .8, .6)], [(1.5, .7, .4), (3.5, .75, .6)], [(0, .75, .7), (2.5, .7, .4)]], 55, 76, 4, .6, seed='wp') if n.beat < 44] + N("[D4 G4 C5 F5]:q'> r:h. |", .8, at=11)[:0] + [Note(46, .3, m, .75) for m in (62, 65, 67, 72)], -30.5)
    s.play('trumpet', N("r:w | r:e [Gb4 C5 Eb5]:e'> r:h. | r:w | r:h [F4 C5 D5]:q'> r:q |", .75, at=8), -27)
    s.play('trombone', N("r:w | r:e [Eb3 Bb3 C4]:e'> r:h. | r:w | r:h [Bb2 F3 D4]:q'> r:q |", .75, at=8), -27)
    s.typewriter(steps({'click': '7.45.6.4.65.3.4.'}, 32) + steps({'click': '6.4.75.4.4.65...'}, 40), -33)
    s.hands([(47, 'tri', .6)], -34, name='typewriter bell', ring=.8, stand='office', pan=-.4, tune={'tri': -3}, plate=-16)


def lost(s):
    s.chart = changes(LOST)
    g = 'G2:h D3:q.- C3:e | Eb3:h D3:h | C3:q Bb2:q A2:q F#2:q | G2:h.+e r:e | Bb2:h.- A2:e- G2:e- | A2:h F#2:h | G2:w- | G2:h r:h |'
    s.play('bassoon', N(g, .68, up=12), -21.5)
    s.play('tuba', N('G1:h D2:h | C2:h D2:h | C2:h D2:h | G1:h. r:q | Eb2:h Bb1:h | C2:h D2:h | G1:h D2:h | G1:h r:h |', .55), -25)
    s.play('flute', N("r:w | r:w | r:w | Bb4:e- F4:e- G4:e- C5:q.- Bb4:q- | Bb4:h r:h | r:w | Bb4:e- F4:e- G4:e- A4:q.- Bb4:q- | G4:h.~ r:q |", .5), -24.5)
    s.play('violas', pads(s.chart, 53, 69, 3, .36), -28)
    s.play('celli', N('G2:q r:h. | C3:q r:q D3:q r:q | C3:q r:q D3:q r:q | G2:q r:h. | Eb3:q r:h. | C3:q r:q D3:q r:q | G2:q r:h. | G2:q r:h. |', .7, art='pizz'), -26, patch=dict(ring=True), pan=.1)
    s.play('horn', N('r:w | r:w | r:w | D4:w- | G4:h.- F4:q- | Eb4:h- D4:h- | D4:w- | D4:h r:h |', .4), -29)
    s.play('harp', N('r:w | r:w | r:w | r:w | r:q G4:q Bb4:q D5:q | r:w | r:w | r:q D4:e G4:e Bb4:q r:q |', .4), -30)
    s.typewriter(steps({'click': '6...4..5....4...|5..4....6.......|6...4..5....5.4.|5...............|................|....5..4....6...|................|6...............'}), -30)
    s.hands([(28.5, 'stampdrum', .9)], -24, name='stamp', stand='office', tune={'stampdrum': 7}, eq=(('hp', 60), ('lp', 3200)), room=-8)
    s.play('timpani', N('G2:q r:h. | r:w | r:w | r:w | r:w | r:w | G2:q r:h. | r:w |', .45), -29)
    s.bed('celli', 'sus', [43, 50, 58], 0, 8, -36, lp=900, hp=90)


CLIPS = {'won': (116, 12, Swing(.605)), 'lost': (80, 8, None)}


def make(lib, work, only, save, report):
    for n, (bpm, bars, sw) in CLIPS.items():
        if only and n not in only:
            continue
        s = Session(lib, f'ends-{n}', bpm, bars, swing=sw, tail=5.0)
        globals()[n](s)
        if band.DRY:
            from studio.works import page
            page(s)
            continue
        x = s.desk.mix('bed')
        s.desk._read('all', x)
        y, said = master(x, -16.0, -1.5, tilt=(('peak', 80, 1.3, -3), ('peak', 280, 0.7, -1.5), ('hs', 4500, 2.0), ('hs', 10000, 1.0)))
        save(work, s.name, y, dict(name=s.name, suite='ends', clip=n, bpm=bpm, beats=4.0, bars=bars, lead=s.lead, cuts=list(range(0, bars + 1, 4)), key='B flat' if n == 'won' else 'G minor', master=said, **report(s)))
        print(s.name, 'LUFS', round(dsp.lufs(y), 2), 'TP', round(dsp.true_peak_db(y), 2), said)
        from studio.works import readings
        readings(s.desk, 4)
