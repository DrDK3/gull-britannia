"""The stings: a second or two each, said over whatever is playing and on its beat. All of them are made of the five notes F G A C D,
which both suites' chords will bear, but for the two that end a file, which lead into the end sheet's own key. Section G's motif
(three quick notes and a lean) is good news; the garrison's (the fifth, and the sixth that thinks better of it) is theirs.
"""
import numpy as np
from studio import band, dsp
from studio.band import Note, Session, STRAIGHT, notes
from studio.desk import master
from studio.kit import steps

SUITE = 100
KEY = 'F, D minor'
N = lambda text, vel=0.6, up=0, art='': notes(text, vel, 0, up=up, art=art)


def objective(s):
    s.play('glock', N('F6:s C6:s D6:s G6:e. F6:e r:q r:q |', .55), -27)
    s.play('vibes', N('F5:s C5:s D5:s G5:e. F5:q. r:q |', .8) + [Note(1.5, 1.5, m, .5) for m in (57, 60, 65)], -21, trem=None)
    s.play('flute', N("F5:s C5:s D5:s G5:e.- F5:e' r:h |", .7), -25)
    s.play('celli', N("r:q r:e [F2 C3]:e* r:h |", 1.0, art='pizz') + N("F2:q r:e F2:q. r:q |", .7, art='pizz'), -26, patch=dict(ring=True), pan=0)
    s.play('harp', N('r:q r:e F3:s C4:s A4:s C5:s F5:s A5:s r:q |', .5), -29)


def deliver(s):
    s.hands([(0, 'stampdrum', .9), (1.0, 'stampdrum', .6)], -24, name='set down', stand='office', tune={'stampdrum': 7}, eq=(('hp', 60), ('lp', 3000)), room=-8)
    s.play('clarinet', N("D4:s F4:s A4:e' D5:e G4:e- F4:q. r:e |", .7), -22)
    s.play('bassoon', N("D3:e' r:e C3:e' r:e F2:q. r:e |", .7), -24)
    s.play('marimba', N('D4:s F4:s A4:e D5:e G4:e F4:q r:q |', .6), -26)
    s.play('jazzgtr', N('r:q r:e r:e [A3 D4 G4]:e. r:s r:q |', .6), -28)


def tag(s):
    s.play('violins', N("D5:s' A5:e' r:s r:h. |", .75, art='pizz'), -22, patch=dict(ring=True), pan=.1)
    s.play('vibes', N('r:s D6:e. r:h. |', .55), -25, trem=None)
    s.typewriter(steps({'click': '87..............'}), -26, pan=.1)


def orderstamp(s):
    s.hands([(0, 'click', .5), (0.5, 'stampdrum', 1.0)], -19, name='stamp', stand='office', tune={'stampdrum': 9}, pan=0, eq=(('hp', 60), ('peak', 180, 1, 3), ('lp', 3600)), room=-6)
    s.play('timpani', N('r:e D3:e r:q r:h |', .55), -26)
    s.play('bassoon', N("r:e D3:e' A3:e' D3:e' r:h |", .65), -24)
    s.play('straight', N("r:q r:e [G4 C5]:e'> r:h |", .6), -25)


def medal(s):
    s.hands(steps({'march': '4.4.7.447...8...|................'}), -29, name='side drum', stand='tuba', pan=.2, depth=18, eq=(('hp', 140), ('hs', 7000, -2)), room=-5, hall=-14)
    s.play('trumpet', N('F4:s F4:s C5:e.- D5:s- C5:e G4:e- A4:q. | F4:h.~ r:q |', .6), -22)
    s.play('horn', N('C4:e A3:q- F3:e D4:h | C4:h. r:q |', .5), -26)
    s.play('trombone', N('F3:e F3:q F3:e C3:h | F3:h. r:q |', .5), -27)
    s.play('glock', N('r:w | F6:e C6:e D6:e G6:e F6:h |', .5), -29)
    s.play('violins', N('r:w | [A4 D5]:w- |', .4), -29)


def lost(s):
    s.play('marimba', N('C5:s A4:s G4:s F4:s D4:e C4:e r:h |', .65), -22)
    s.play('clarinet', N("C5:s- A4:s- G4:s- F4:s- D4:e- C4:e~ r:h |", .55), -25)
    s.brushes([(0, 'G', .5), (0.5, 'S', .4), (1.0, 'P', .6)], -27)
    s.play('upbass', N('r:q r:q D2:q r:q |', .6), -25)


def alert(s):
    st = '[A4 D5 G5]:e.> r:s r:h. |'
    s.play('trumpet', N(st, 1.0), -21, name='trumpets', pan=.2)
    s.play('trombone', N('[D3 A3 F4]:e.> r:s r:h. |', 1.0), -22)
    s.sticks([(0, 'K', 1), (0, 'R', 1), (0, 'C', .6)], -23, room=-8)
    s.play('timpani', N('D2:q r:h. |', .8), -26)
    s.play('violins', N('@.8 D6:q- /@.3 D6:q- r:h |', .7, art='trem'), -28)


def up1(s):
    s.hands([(0, 'blockH', .9), (0.5, 'blockL', .6), (1.0, 'blockH', .5)], -25, name='blocks', pan=.1, eq=(('hp', 300),))
    s.play('celli', N('D3:e A3:e r:h. |', .85, art='pizz'), -23, patch=dict(ring=True), pan=0)
    s.play('chimes', N('A5:q r:h. |', .5), -28)


def up2(s):
    up1(s)
    s.play('chimes', N('r:e D6:e A5:q r:h |', .6), -26, name='second bell')
    s.play('violas', N('@.3 [D4 A4]:q- /@.8 [D4 G4]:q- r:h |', .5, art='trem'), -25, pan=0)
    s.play('timpani', N('r:h D2:q r:q |', .6), -26)
    s.play('bassoon', N("D3:e' D3:e' A2:q'> r:h |", .8), -25)


def up3(s):
    s.hands(steps({'march': '3344556677889...'}), -26, name='side drum', stand='tuba', pan=.2, depth=18, eq=(('hp', 140), ('hs', 7000, -2)), room=-5)
    s.play('trombone', N("D3:e'> D3:s' D3:s' A3:q> [D3 A3 D4]:q'> r:q |", .9), -22)
    s.play('trumpet', N("A4:e'> A4:s' A4:s' D5:q> [A4 D5 G5]:q'> r:q |", .85), -23)
    s.play('chimes', N('D5:q A5:q D5:q r:q |', .8), -27)
    s.sticks([(0, 'K', .9), (2, 'K', 1), (2, 'S', 1), (2, 'C', .7)], -26)


def down(s):
    s.play('clarinet', N("A4:e- G4:s- F4:s- D4:e- C4:e F4:q.~ r:e |", .55), -22)
    s.play('celli', N('r:h [F2 C3]:q r:q |', .7, art='pizz'), -25, patch=dict(ring=True), pan=0)
    s.play('softvibes', N('r:h [A4 C5 G5]:h |', .5), -26)
    s.brushes([(0, 'G', .4), (1, 'S', .4), (2, 'K', .5), (2, 'P', .5)], -29)


def complete(s):
    """Two bars at the theme's own pace, into B flat."""
    s.play('trumpet', N("F5:e C5:e D5:e G5:q.- F5:q- | F5:e' r:e r:q [A4 Eb5 G5]:q.> r:e |", .9), -20)
    s.play('alto', N("F5:e C5:e D5:e G5:q.- F5:q- | F5:e' r:e r:h. |", .8), -24)
    s.play('tenor', N("F4:e C4:e D4:e G4:q.- F4:q- | F4:e' r:e r:h. |", .8), -24)
    s.play('trombone', N("r:q r:e [Bb3 D4]:q. [Bb3 D4]:q | [C3 A3 Eb4]:e'> r:e r:q [F3 Eb4]:q.> r:e |", .85), -22)
    s.play('tuba', N('Bb1:q r:h. | F1:e r:e r:q F1:q. r:e |', .8), -25)
    s.play('ebass', N('Bb1:q. Bb1:e r:e D2:e Eb2:q | F2:e r:e C2:q F1:q. r:e |', .8), -24)
    s.play('piano', N("r:q r:e [F4 Bb4 D5]:e' r:h | r:h [Eb4 G4 A4 D5]:q. r:e |", .75), -27)
    s.sticks(steps({'K': '9.....7...5.....|9.......9.......', 'S': '....8.....45.789|......57..34678.', 'D': '7...7.5.7.......|................', 'C': '................|........8.......', 'L': '................|....7...........'}), -20, crush=-9, room=-8)
    s.play('glock', N('r:w | r:h G6:q. r:e |', .6), -30)


def compromised(s):
    """Two slow bars: the garrison's motif has the last word, and the floor goes."""
    s.play('trombone', N('[D3 A3]:q. [Eb3 Bb3]:e- [D3 A3]:h- | @.7 [C3 F#3]:h- /@.2 [C3 F#3]:h- |', .8), -21)
    s.play('harmon', N('A4:q. Bb4:e- A4:q G4:q- | F#4:h.~ r:q |', .7), -23)
    s.play('tuba', N('D2:h D2:h | D2:w |', .7), -24)
    s.play('timpani', N('D2:q r:q D2:q r:q | D2:h r:h |', .8), -23)
    s.hands([(0, 'bdrum', .7), (4, 'bdrum', .8)], -25, name='bass drum', stand='timpani', eq=(('lp', 300),), room=None, studio=None, hall=-16)
    s.play('celli', N('[D3 A3]:w- | @.6 [D3 C4]:h- /@.2 [D3 C4]:h- |', .6, art='trem'), -25)
    s.play('piano', N('D2:q r:h. | [D1 D2]:h r:h |', .7), -25)


#          bars, bpm
CLIPS = {'objective': 1, 'deliver': 1, 'tag': 1, 'orderstamp': 1, 'medal': 2, 'lost': 1, 'alert': 1, 'up1': 1, 'up2': 1, 'up3': 1, 'down': 1, 'complete': 2, 'compromised': 2}
PACE = {'complete': 116, 'compromised': 88}


def make(lib, work, only, save, report):
    for n, bars in CLIPS.items():
        if only and n not in only:
            continue
        bpm = PACE.get(n, SUITE)
        s = Session(lib, f'stings-{n}', bpm, bars, swing=STRAIGHT if n in ('orderstamp', 'medal', 'up3', 'compromised') else band.Swing(0.56), tail=3.0)
        globals()[n](s)
        if band.DRY:
            from studio.works import page
            page(s)
            continue
        x = s.desk.mix('bed')
        y, said = master(x, -14.0, -2.5, glue=False, loud=True, sat=1.08, tilt=(('hs', 5000, 1.0),))
        save(work, s.name, y, dict(name=s.name, suite='stings', clip=n, bpm=bpm, beats=4.0, bars=bars, lead=s.lead, cuts=[0, bars], key=KEY, master=said, **report(s)))
        print(s.name, 'loudest', round(dsp.loudest(y), 2), 'TP', round(dsp.true_peak_db(y), 2), said)
