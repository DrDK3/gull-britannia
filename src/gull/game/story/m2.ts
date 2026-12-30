/**
 * File 2: The Inspection. South Embankment, Wednesday 7 June 1967, 18.30 (the parade was called for 10.55; the
 * Marshal's launch waited for the tide). See the bible's calendar and backlog D1.
 *
 * For the story: the Marshal arrives, having been whitewashed for since File 1, and laughs; Voronova is right in front
 * of everybody and nobody will have it; the Wing speak (Mother hears squawking); Borovsky has a mop; and the Order
 * names Operation OTLIV and a list that came from Finance Section. Level brief: docs/story/missions/m2.md.
 */
import { aloud, aside, say, type FileStory } from './types';

export const M2_STORY: FileStory = {
  id: 'm2',
  number: 2,
  title: 'The Inspection',
  district: 'South Embankment',
  blurb: 'The South Embankment. A parade, a lectern, a flock.',
  date: '1967-06-07',
  hour: '18.30',

  briefing: {
    file: 'SECTION G / FILE 2',
    dateline: 'DARTMOUTH · WEDNESDAY 7 JUNE 1967 · 18.30 HRS',
    brief:
      'S-197’s berthing orders are bound into the Inspection Order, on the lectern of the reviewing stand on the South Embankment, while Colonel Grushkov shows his garrison to a Marshal. The Adjutant, Lieutenant Voronova, watches the lectern and misses nothing.\n\nYou lead the Bomber Wing: four veterans on the hotel roof. Break the parade and she will leave it.',
    orders: ['Scout the stand and tag Voronova.', 'Signal the Wing from the Royal Castle Hotel roof.', 'Lead a strike on the parade as it passes the stand.', 'Take the Order to the Dorothy May.'],
    dossier:
      'Operative SCRUMPY,\n\n' +
      'The dispatch you recovered names a submarine, S-197, due to berth in the Dart. Her berthing orders are bound into the Commandant’s Inspection Order, which lies on the lectern of the reviewing stand on the South Embankment while Colonel Grushkov shows his garrison to Marshal of the Soviet Union Lebedev.\n\n' +
      'The parade was called for 10.55. The Marshal comes by launch, and the launch could not come alongside until the tide served. The Kommandatura has since discovered tide tables. The garrison has been standing on the Embankment for seven and a half hours. The column is No. 4 Section, with the band. It has been singing for some of that time.\n\n' +
      'The lectern is watched by the Adjutant, Lieutenant Voronova, who misses nothing. Except, we hope, a sky full of gulls.\n\n' +
      'For this operation you are attached to the Bomber Wing: four veterans of ’44 on the roof of the Royal Castle Hotel. Signal them, lead them over the parade as it passes the stand, and break the formation. In the confusion take the Order, and bring it to the Dorothy May. They will follow you. They have never followed anyone.\n\n' +
      'As bomber lead you carry a larger payload and turn a little wider. Plan your run. There may be more than one way to empty a lectern; watch before you commit.',
    signed: 'MOTHER, for the Committee',
  },

  objectives: [
    { id: 'scout', text: 'Scout the stand: tag Lt Voronova at the lectern' },
    { id: 'signal', text: 'Signal the Bomber Wing from the Royal Castle Hotel roof' },
    { id: 'strike', text: 'Lead the Wing over the column as it passes the stand, and release' },
    { id: 'document', text: 'Take the Inspection Order from the lectern' },
    { id: 'deliver', text: 'Deliver the Order to the lobster pot on the Dorothy May' },
    { id: 'bun', text: 'Optional: liberate a saffron bun from the Marshal’s table', optional: true },
  ],

  perches: {
    church: { name: 'St Saviour’s roof', hint: 'The stand is east, on the Embankment. Hold {scout} to scout.' },
    roost: { name: 'Royal Castle Hotel roof', hint: 'The Bomber Wing’s roost. {signal} calls them.' },
    station: { name: 'Station roof', hint: 'Close to the parade route.' },
    canopy: { name: 'Stand canopy', hint: 'Directly over the lectern. Very bold.' },
    pile: { name: 'Mooring pile', hint: 'Behind the stand, across the water. Nobody on parade looks this way.' },
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'The drop. The pot is on her afterdeck.' },
  },

  toasts: {
    notRoost: 'The Wing roosts on the Royal Castle Hotel. Signal from there',
    reloading: 'The Wing is still reloading',
    withYou: 'The Wing is with you already',
    wing: 'BOMBER WING: %n% gulls on your wing',
    // The HUD's watch plate while the strike is to be made (Mission2.cue): the column in front of the stand, between
    // the white lines, and for how many seconds more; or how soon it will be.
    cueLive: 'COLUMN AT THE STAND · %s% s',
    cueDue: 'Column at the stand in %s% s',
    // (W-3) The strike's plan on the prompt (Mission2.strikeKey). Only the moment names {poop}: a line that names an
    // action is read as an order to do it now.
    strikeUp: 'Hold {flap} to take off, and fly the road. The Wing forms up behind you.',
    strikeRound: 'Fly on along the road. The Wing is forming up behind you.',
    strikeNotYet: 'Fly the road and hold your drop. The column is not between the white lines yet.',
    strikeAlong: 'Fly along the column, over the men. Hold your drop until the Wing’s marks are on them.',
    strikeNow: '{poop} now.',
  },

  radio: [
    {
      id: 'm2.start',
      when: 'The player takes control on the station roof, at the north end of the Embankment.',
      lines: [
        say('mother', 'Bomber lead, Mother. Today you are the weather. That is the stand, south of you. They’ve been on parade since 10.55.'),
        say('mother', 'Scout it first. A mooring pile in the river behind the stand has a clear view of the lectern.'),
      ],
    },
    {
      id: 'm2.marshal_seen',
      when: 'First clear line from the gull to the Marshal within 150 m (beats.ts).',
      lines: [aside('mother', 'The old gentleman in the greatcoat is the Marshal. Dartmouth is his twelfth garrison this month. He would like his tea.')],
    },
    {
      id: 'm2.section',
      when: 'A first pass within 60 m of the column while it marches.',
      lines: [aside('mother', 'The column is No. 4 Section, and the band. Seven and a half hours on their feet. I’m told they have started singing.')],
    },
    {
      id: 'm2.song',
      when: 'Ten seconds after m2.section, then a verse every twenty seconds while the column marches and the gull is within 60 m: Lapin calls, the section answers. After verse forty-one, the Starshina.',
      lines: [
        aloud('lapin', 'Oh, we marched up the Embankment, and we marched it down again…', 'flavour'),
        aloud('garrison', '…and again, and again, and AGAIN.', 'flavour'),
        aloud('lapin', 'Oh, the Marshal took a launch, and the launch sat in the mud…', 'flavour'),
        aloud('garrison', '…and the tide table’s in the office!', 'flavour'),
        aloud('lapin', 'Oh, my feet are in a letter that I’m writing to Mama…', 'flavour'),
        aloud('garrison', '…and she won’t believe the feet!', 'flavour'),
        aloud('lapin', 'Oh, there’s buns upon the platform, there are twelve and none for us…', 'flavour'),
        aloud('garrison', '…and Kulik counted three times!', 'flavour'),
        aloud('lapin', 'Oh, the gulls are on the hotel, and the gulls are looking down…', 'flavour'),
        aloud('garrison', '…and we are looking front!', 'flavour'),
        aloud('lapin', 'Verse forty-one!', 'flavour'),
        aloud('garrison', 'Not verse forty-one!', 'flavour'),
        aloud('filin', 'Lapin. That is not the song.', 'flavour'),
        aloud('lapin', 'It is now, Comrade Starshina. It has evolved.', 'flavour'),
      ],
    },
    {
      id: 'm2.tagged_voronova',
      when: 'Voronova tagged. The second line straight after.',
      lines: [
        say('mother', 'Lieutenant Voronova. She won’t leave that lectern unless something dreadful happens to the parade. Or to the Marshal’s tea.'),
        say('mother', 'The Wing is on the Royal Castle Hotel roof, across the Boat Float. Signal them from there.'),
      ],
    },
    { id: 'm2.tagged_grushkov', when: 'Not wired: the Commandant is not a guard and cannot be tagged (beats.ts, BEATS_NOT_YET).', lines: [aside('mother', 'Colonel Grushkov, Commandant. He has rehearsed this for a month. He has not rehearsed gulls.')] },
    { id: 'm2.banner_seen', when: 'Once, while the Order is on the lectern: the operative looks at the banner’s guy-rope from within 24 m (Design C2.3).', lines: [say('mother', 'That banner is held up by one rope and a clove hitch. The Army ties a poor clove hitch. {interact} would see to it.')] },
    { id: 'm2.counts', when: 'Fourteen seconds after she is tagged, into a quiet radio (beats.ts). O-129: what the count is a chance to use.', lines: [aside('mother', 'Lieutenant Voronova counts things. Men, buns, gulls. If somebody else gives her a number, she goes and checks it.')] },
    {
      id: 'm2.trouble_count',
      when: 'Gulls called down on food among the men lining the road (m2count.ts): she goes to count them; the second time she does not; and, called down by the stand, they only bring her closer.',
      lines: [
        say('mother', 'She’s gone to count them herself. She will be thorough. The lectern is unattended, Scrumpy.', 'urgent'),
        say('mother', 'She has the number from last time. She won’t get up for it twice.'),
        say('mother', 'That has brought the gulls to her. We want her brought to the gulls. Further along, by the men.'),
      ],
    },
    { id: 'm2.borovsky', when: 'First pass within 30 m of Borovsky, mopping the latrine hut at the south end (beats.ts).', lines: [aside('mother', 'The man with the mop is Private Borovsky. Latrines, pending enquiry. That was us, Scrumpy. Fly on.')] },
    { id: 'm2.clerk', when: 'First pass within 30 m of the clerk, in the crowd where his bench was (beats.ts).', lines: [aside('mother', 'Mr Widger is in the crowd. They’ve built the stand on his bench. He has written to somebody about it.')] },
    {
      id: 'm2.wing_intro',
      when: 'The first hit of the run, the leader’s or the Wing’s (beats.ts; the fourth review, U-3). The Wing’s lines are gull talk, shown as subtitles.',
      lines: [
        say('gristle', 'Lead, Gristle. Say the word and I’ll do the Marshal personally.', 'flavour'),
        say('wimbush', 'I’ve been saving this since Tuesday, dear.', 'flavour'),
        say('nelson', 'Bear left, lad. I can only see the left.', 'flavour'),
        say('padre', 'For what they are about to receive.', 'flavour'),
      ],
    },
    { id: 'm2.signalled', when: 'The Wing is signalled for the first time.', lines: [say('mother', 'They’re up, in a tight box behind you. Fly along the column as it passes the stand. They drop when you drop.'), say('mother', 'The marks on the road are where theirs will land. Put them on the column, between the white lines.')] },
    { id: 'm2.signalled_noise', when: 'Just after the first signal, after Mother’s m2.signalled line (beats.ts).', lines: [say('mother', 'Mrs Wimbush is making a noise. I take it for agreement.', 'flavour')] },
    { id: 'm2.formed', when: 'The whole Wing following, each within 1.5 m of its place behind the leader (beats.ts).', lines: [say('gristle', 'Formed up. Try to hit Russia this time, Padre.', 'flavour'), say('padre', 'I aim, my son. Providence disposes.', 'flavour')] },
    {
      id: 'm2.miss',
      when: 'A pass with no hits on the column.',
      lines: [say('mother', 'The Wing has bombed the Embankment. The Embankment was not the target. They’re coming round. Go again.'), say('gristle', 'Missed the entire army. Takes skill, that.', 'flavour')],
    },
    {
      id: 'm2.dry',
      when: 'The first pass over the column between the lines with the Wing behind and nothing dropped (W-3). Once.',
      lines: [say('mother', 'Over them, and nothing dropped. The Wing drops when you drop, Scrumpy: {poop}, when the marks are on the men.')],
    },
    {
      id: 'm2.how',
      when: 'The second pass of the Wing without a strike (lastfiles, V-9: File 2 gave no help after a miss). Once.',
      lines: [say('mother', 'From above and ahead of them, Scrumpy. Along the column, between the white lines. {poop} when the marks are on the men.')],
    },
    { id: 'm2.held_elsewhere', when: 'Enough hits, but not in front of the stand.', lines: [say('mother', 'Good hits, wrong place. They only break between the white lines, where the Colonel can see it happen.')] },
    {
      id: 'm2.held',
      when: 'A pass with too few hits; the formation holds.',
      lines: [say('mother', 'The formation held. The Wing is coming round. Go again while the column is between the white lines.'), say('padre', 'Round again, chaps. Loaves and fishes.', 'flavour')],
    },
    {
      id: 'm2.broken',
      when: 'The formation breaks in front of the stand.',
      lines: [say('mother', 'Formation broken. Voronova has left the lectern. The Order, Scrumpy. Now.', 'urgent'), say('nelson', 'England expects.', 'flavour'), say('wimbush', 'Lovely. Lovely.', 'flavour')],
    },
    { id: 'm2.samovar', when: 'A first hit in the samovar on the refreshment table: Voronova carries it off for fresh tea herself (Design C2.2).', lines: [say('mother', 'In the samovar. She’s gone for fresh tea herself, as advertised. Ten seconds. The lectern.', 'urgent')] },
    { id: 'm2.banner_down', when: '{interact} at the clove hitch: the banner falls on the platform party, and Voronova leaves the lectern (Design C2.3).', lines: [say('mother', 'The banner’s come down on the platform party. Glory to somebody. The lectern is unattended.', 'urgent')] },
    {
      id: 'm2.marshal_hit',
      when: 'The first hit on the Marshal’s greatcoat (m2.ts); the Marshal says the last line aloud.',
      lines: [say('mother', 'That was the Marshal’s greatcoat.'), say('mother', 'He is laughing. Only the Adjutant has noticed.', 'flavour'), aloud('marshal', 'Ha.')],
    },
    {
      id: 'm2.re_formed',
      when: 'The parade re-forms after a break: the section, in its own time and its own style, a line every second and a half. The Marshal laughs; the Colonel claims it.',
      lines: [
        aloud('filin', 'Section. Re-form. In your own time.'),
        aloud('lapin', 'One!'),
        aloud('dunayev', 'Two. Correct.'),
        aloud('lapin', 'Two and a half!'),
        aloud('garrison', 'THREE!'),
        aloud('filin', 'Smartly.'),
        aloud('marshal', 'Ha.'),
        aloud('grushkov', 'My design! I designed that! Write it DOWN!'),
        aside('mother', 'The parade has re-formed in a style I don’t recognise. The Colonel is claiming it.'),
      ],
    },
    { id: 'm2.got_order', when: 'The Order is in the beak.', lines: [say('mother', 'You have the Order. To the Boat Float, Bomber lead, the Dorothy May. Over the rooftops, not along the road.')] },
    { id: 'm2.bun', when: 'A saffron bun taken from the Marshal’s table (beats.ts).', lines: [say('mother', 'A saffron bun, from the Marshal’s own table. I didn’t see it and neither did you.', 'flavour')] },
    {
      id: 'm2.delivered',
      when: 'The Order is delivered. (When the pot is built: two mackerel and a page of the tide table.)',
      lines: [
        say('mother', 'The Order is aboard. The skipper sends his compliments, and a page of the tide table. Bring the Wing home, Bomber lead.'),
        say('mother', 'He writes that the tide was wrong for parades and he could have told them. He could.', 'flavour'),
      ],
    },
    {
      id: 'm2.home',
      when: 'After the Order is aboard, on the flight home: the Wing, each line as the one before it is read, the Padre last. Then the file ends (review 6, W-11). Not colour: the file’s last words.',
      lines: [
        say('nelson', 'A fleet action. I shall put it in the history.'),
        say('wimbush', 'Tuesday’s is all gone, dear. Do record it.'),
        say('padre', 'For what they have received, may they be truly thankful.'),
      ],
    },
    {
      id: 'm2.compromised',
      when: 'Not yet built. Lockdown: Voronova takes the Order indoors.',
      lines: [say('mother', 'She’s taken the Order indoors under her arm. Break off, Bomber lead.', 'urgent'), say('mother', 'Mrs Wimbush is following it to a window. I did not ask her to. One doesn’t.')],
    },
    {
      id: 'm2.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission).',
      lines: [say('mother', 'Every man on that Embankment is looking up, Bomber lead. One more fuss and they will be looking at you.', 'urgent')],
    },
  ],

  barks: [
    {
      who: 'voronova',
      role: 'guard',
      calm: [
        'Paragraph four. The Colonel will skip it. He always skips four.',
        'Seven hours forty on parade. I have recorded it.',
        'The Order stays under my hand. That is where orders are safe.',
        'Kulik. Your collar. Osipov. Your everything.',
        'The tide tables were in the harbour office all along. I said so in May.',
        'Twelve men, three files. One is asleep standing. I know which.',
      ],
      suspicious: [
        'That gull has been on that pile for four minutes.',
        'Gulls do not study lecterns.',
        'Stay where you are, bird. I am counting you.',
        'Colonel. Five gulls in formation. Gulls do not have formations.',
        'It is looking at the Order. Not at the buns. At the Order.',
        'Hm. The same one. I am almost sure.',
      ],
      alarmed: ['Guards! That gull! The grey one! …The LEFT grey one!', 'The Order! Colonel, the ORDER!', 'Seize it! It is not ‘only a bird’!', 'Kulik! Osipov! The roofs!', 'It planned this. It PLANNED this.', 'Close the stand! Nothing leaves! No one!'],
      afterwards: [
        '…Carry on. I shall be writing a memorandum.',
        'Nothing. For now. I have its description.',
        'Grey and white. Yellow eye. That is all of them. That is the difficulty.',
        'The Colonel says wind. There was no wind.',
        'I request nets. I request them in writing.',
        'As you were. Not you, Kulik.',
      ],
      extra: {
        search: ['It went over there.', 'Search the roofs. All of them.', 'Find it. It will be looking at us.'],
        lost: ['Gone again.', 'Clever bird. Noted.'],
        theft: ['The Order! The ORDER is gone!', 'Colonel. The Inspection Order.'],
        recover: ['Who dropped this? Nobody? Naturally.', 'Papers belong on the lectern.'],
        chaos: ['Back in line! BACK IN LINE!'],
        chaos2: ['Form up! FORM UP!'],
        samovar: ['Nobody touch the samovar. I will fetch it myself.'],
        banner: ['Who secured this rope? WHO?'],
        marshal: ['He laughed. The Marshal laughed. I shall record it; nobody else will.'],
      },
    },
    {
      who: 'kulik',
      role: 'guard',
      calm: [
        'Eyes front. Eyes front. Eyes… front.',
        'Seven hours. My feet have gone home without me.',
        'Buns. Up there. Twelve of them. I counted.',
        'Osipov. Psst. Is he here yet? …He is? Since when?',
        'I was promised the seaside. This is the seaside. I see.',
        'If I sleep with my eyes open, is it sleeping?',
        'The Marshal asked me one true thing. I said I was asleep. He said: so was I.',
      ],
      suspicious: [
        'Lieutenant? There is a bird. …There are many birds. Sorry.',
        'That one’s looking at me. Osipov, it’s looking at me.',
        'Shoo? Am I permitted to shoo?',
        'Is it on the list? Of things to guard against?',
        'It wants the buns. I understand it completely.',
        'Don’t. Please. I am on a charge already.',
      ],
      alarmed: ['Halt! Halt, bird! It isn’t halting!', 'Lieutenant! It’s doing something!', 'Shoo! SHOO!', 'I’ve got it! I haven’t got it!', 'Which gull? WHICH gull?', 'Osipov! Left! No, its left!'],
      afterwards: ['Was that my fault? It’s usually my fault.', 'Gone. Good. I mean: bad. Gone, bad.', 'Nobody saw me run. Osipov, nobody saw.', 'My cap. Has anyone seen my cap?', 'Seven hours, and THEN a gull.', 'I shall not mention it in my letter.'],
      extra: { chaos: ['Shoo! SHOO!'] },
    },
    {
      who: 'osipov',
      role: 'guard',
      calm: [
        'Stand still and nothing is your fault. First rule.',
        'Eleven garrisons this month, the Marshal. We are the twelfth. Lucky.',
        'I have guarded worse. A cheese depot. That was a war.',
        'Kulik. Lock your knees and you fall over. Unlock them.',
        'Forty-one days. Then it is somebody else’s gull.',
        'Do not look at the buns. They can tell.',
        'One true thing, the Marshal said. I said: forty-one days. He said: forty, by tonight.',
      ],
      suspicious: [
        'Bird at two o’clock. Not my arc.',
        'I see it. I am choosing not to have seen it.',
        'Report a gull and you fill in the form. I know that form.',
        'It is only looking. Looking is not in regulations.',
        'Steady, Kulik. It can smell fear. Or buns.',
        'Hm. That one has a plan. I have known officers with less.',
      ],
      alarmed: ['Now it is my arc. Halt!', 'Shoo! By order!', 'Kulik, the left! The LEFT!', 'Guard the buns! …The ORDER! Guard the Order!', 'Not on my watch! Somebody’s watch! Not mine!', 'After it! At a regulation pace!'],
      afterwards: ['Nothing happened. Agreed? Agreed.', 'Write: wind. Always write wind.', 'Forty-one days. Still forty-one.', 'The Lieutenant will want it in triplicate.', 'I told you. Stand still. Nothing is your fault.', 'A cheese depot, Kulik. This is nothing.'],
      extra: { chaos: ['Shoo! SHOO!'] },
    },
    {
      // On parade as the right marker of the second rank (marcher-1-2), the only man in step.
      who: 'filin',
      role: 'npc',
      calm: [
        'Seven hours forty. Nobody has fainted. I am almost proud.',
        'Dress by the right. The right is me. Look at me.',
        'One true thing, the Marshal said. I said: tide tables, harbour office. He thanked me.',
        'Lapin. Not that verse.',
      ],
      suspicious: ['That bird again. Saturday’s bird.', 'Eyes front. The gull is not on parade. Yet.', 'Steady. Nobody look up. Looking up is how it starts.'],
      alarmed: ['Section, stand fast. …Or do not. Use your judgement.', 'Not the rifles, gentlemen. Hands. Hands are washable.', 'It is weather. Stand in it.'],
      afterwards: ['That is not in the drill book. It should be.', 'The Colonel designed it, apparently. I shall let him.', 'Seven hours of drill, and the best of it was the last minute.'],
    },
    {
      // In the middle of the column (marcher-2-1), leading the marching song somewhere it was never meant to go.
      who: 'lapin',
      role: 'npc',
      calm: [
        'Seven hours on the Embankment. Best seats in the house.',
        'The Marshal asked me one true thing. I said I came for the holiday camp. He wrote it down.',
        'Middle rank. Out of the wind, out of the management’s eye.',
        'Verse forty-one, gentlemen, on the turn.',
      ],
      suspicious: ['Our feathered friend from Saturday. Hello again.', 'Four more on the hotel roof. Looking.', 'Starshina, the sky is taking an interest.'],
      alarmed: ['Hats on! Hats ON!', 'Seven hours for THIS! …Worth it!', 'Every man for himself! Politely!'],
      afterwards: ['Best parade I have ever been on.', 'Postcard home: inspected by a Marshal, then by gulls. Gulls more thorough.', 'We re-formed in our own style. The management says it is his style.'],
    },
    {
      // Second rank, left (marcher-1-0): the checklist, on parade.
      who: 'dunayev',
      role: 'npc',
      calm: ['Rank two. File one. Me. Correct.', 'One true thing, the Marshal said. I said: third stripe. He said: not like this.', 'Seven hours. Feet, two. Complaints, none. Written.'],
      suspicious: ['Gull. Over the stand. One.', 'Gulls. Hotel roof. Four. Five.', 'The Saturday gull. Here. Noted.'],
      alarmed: ['Rank two! Hold! …Rank two has gone!', 'Gulls! Many! Noted!', 'Formation! Where is formation!'],
      afterwards: ['Re-formed. Unusual. Correct, though.', 'Third stripe by August. If nothing else happens.', 'Write: formation, broken. Formation, better.'],
    },
    {
      who: 'grushkov',
      role: 'npc',
      calm: ['Magnificent. The finest garrison in Devon.', 'Marshal, observe the kerbs. Whitewashed. Twice.', 'Shoulders BACK. The Marshal is looking at your shoulders.', 'A small speech. Eleven pages.'],
      suspicious: ['Voronova, do not fuss. They are birds.', 'Ignore it. It is not on the programme.', 'A gull, Lieutenant. At the seaside. Imagine.'],
      alarmed: ['WHO AUTHORISED THE GULLS?!', 'This will be in my report. MY report!', 'Stop them! No, do not shoot, it is a PARADE!', 'Marshal, I assure you, this is not typical!', 'Somebody fetch a NET!'],
      afterwards: ['Re-form! RE-FORM! As if nothing happened!', 'Steady! Eyes FRONT! It is only birds!', 'Wind. It was wind. Write that down.', 'Marshal, the buns are quite untouched. Mostly.'],
      extra: { theft: ['The ORDER! A GULL has the ORDER!'] },
    },
    {
      who: 'marshal',
      role: 'npc',
      calm: ['Good. Yes. Very straight.', 'How long have they stood? …Sit them down, Colonel.', 'The tea is good. Who made it? Promote him.', 'Tell me one true thing, soldier. Any one.'],
      suspicious: ['There is a gull on your stand, Colonel.', 'It has an intelligent face. More than some.', 'Let it be. It has come to be inspected.'],
      alarmed: ['Ha.', 'My coat. …It is an old coat.', 'In the war we had crows. Crows are worse.'],
      afterwards: ['I was a private once. I also blamed birds.', 'Do not punish them, Colonel. Feed them.', 'I should like to see the river now.'],
    },
    {
      who: 'clerk',
      role: 'npc',
      calm: ['That is my bench. Under the Colonel. That is my bench.', 'I have written to the Borough about it. In triplicate.', 'No bench, no lunch. I have had a sandwich standing up.'],
      suspicious: ['There. That one. I know that one.', 'It took four chips on Saturday. Four.', 'Officer. Officer? Nobody ever listens.'],
      alarmed: ['It’s him! The chip one! Officer!', 'I told them! I put it in writing!', 'Mind my bench! That’s Borough property!'],
      afterwards: ['Nobody listens. I shall minute it.', 'Well. They’ve seen it for themselves now.', 'I want my bench back by Monday.'],
    },
    {
      who: 'borovsky',
      role: 'npc',
      calm: ['Latrines. South Embankment. Pending enquiry.', 'From here I can see the parade. And the latrines. Mostly the latrines.', 'Dear Mama. I have been given a mop.'],
      suspicious: ['No. Not you. Not today. I have a MOP.', 'I am not on duty. I do not see you. Go away.', 'You are going to do it to them. Aren’t you.'],
      alarmed: ['Ha! HA! Now they see! Now they ALL see!', 'It was not only me! Lieutenant! It was not only me!', 'The whole parade! And they gave ME latrines!'],
      afterwards: ['Somebody else’s report. Good.', 'I almost miss the table.', 'Dear Mama. Today was better. I cannot say why.'],
    },
    {
      // The companies lining the road and the band (m2.ts RANKS): on parade since 10.55, standing fast. `alarmed` when
      // a drop finds one of them; `bandStops` and `bandAgain` are the bandmaster's, at the break and two bars later.
      who: 'garrison',
      role: 'npc',
      calm: ['Ten fifty-five, they said. It is now tea time.', 'Left foot asleep. Right foot on duty.', 'If I faint, write that it was the Marshal’s fault.'],
      suspicious: ['There is a gull looking at me. I am not looking back.', 'Is that gull allowed here? Nobody told me.', 'Do not look up. Looking up is how it starts.'],
      alarmed: ['Stand fast. I am standing fast. It is warm.', 'Nobody saw that. Correct?', 'On my cap. Seven hours, and now my cap.'],
      afterwards: ['We stood fast. Write that we stood fast.', 'The section ran. We did not run. Promotion, surely.', 'Tea now? It must be tea now.'],
      extra: {
        bandStops: ['Play ON. Play on, I said.'],
        bandAgain: ['From letter B. And smile.'],
      },
    },
  ],

  lost: 'The operation was lost. The operative was not. Nothing is filed, and there will be another parade. There always is.',
  debrief: {
    standard:
      'DEBRIEF. The Inspection Order confirms it. S-197 berths at Sandquay on Sunday’s evening tide for forty-eight hours’ resupply, her forward hatch open while stores go aboard. And on Saturday, at the lowest water of the month, the Kommandatura begins Operation OTLIV, the Ebb: a search of every boat on the Dart while none of them can float away, from a list of premises at Annex A, ‘as supplied by Finance Section’. Mother would like to know who supplied Finance Section. The Colonel has ordered nets.',
    compromised:
      'DEBRIEF. The Order went indoors under the Adjutant’s arm. Mrs Wimbush followed it to a window, and we have her account, which is chiefly about a bun. S-197 berths at Sandquay on Sunday. On Saturday, at the lowest water of the month, the Kommandatura begins Operation OTLIV, the Ebb: a search of every boat on the Dart, from a list. We have not seen the list. They have. The Colonel has ordered nets, and the Adjutant has been given everything she asked for.',
  },

  intercept: {
    id: 'm2.intercept',
    heading: 'KOMMANDATURA · OFFICE OF THE ADJUTANT · MOST SECRET · To: Col. A. I. Grushkov · Subject: The Gull Question',
    body: [
      '1. The Order was not taken by the wind, by a thief, or by ‘a bird with a grudge’. It was taken by a bird with a plan.',
      '2. I request (a) nets, (b) an owl, (c) that the men stop feeding them, (d) that the legs of every gull be examined for rings.',
      '3. I note that the Colonel has approved (a), refused (b) as superstition and (d) as impractical, and is himself feeding them as I write.',
      '4. The Marshal laughed. I record it because nobody else will.',
      '5. No. 4 Section then re-formed in a manner not laid down in the drill book. The Colonel states that he designed it. He did not.',
      'Lt I. P. Voronova',
    ],
    footnote: 'By hand of Lance-Corporal Utkin. Received three days late (lunch).',
    alt: [
      {
        when: 'The Order was taken without a strike.',
        body: [
          '1. The Order left the lectern while I was absent for nine seconds on the Marshal’s business. Nine.',
          '2. Nothing else was disturbed. The buns were counted. A thief takes buns. This took paragraph four.',
          '3. I request (a) nets, (b) an owl, (c) that the men stop feeding them, (d) that the legs of every gull be examined for rings.',
          '4. The Colonel has approved (a). He is feeding them as I write.',
          'Lt I. P. Voronova',
        ],
      },
    ],
  },

  committee: [
    { when: 'The formation was broken.', text: 'The Marshal’s greatcoat has been forwarded to Moscow for analysis.' },
    { when: 'The formation was broken.', text: 'Colonel Grushkov has requested ‘anti-gull measures’. The Committee is not aware of any that work.' },
    { when: 'The formation was broken more than once.', text: 'The formation was broken more than once. The Committee notes that this exceeds requirements, and approves.' },
    { when: 'Twelve or more hits by the Wing.', text: 'Mrs Wimbush asks that her contribution be recorded. It is so recorded.' },
    { when: 'The Wing was signalled.', text: 'The Committee observes that four additional gulls were fed from Section funds, and asks whether three would have served.' },
    { when: 'The Order was taken without a strike.', text: 'No strike was called. The Committee welcomes the saving in buns.' },
    { when: 'The parade re-formed after a break.', text: 'The Committee notes that the garrison re-formed in a style of its own, and that its Colonel has claimed the design. The Committee recognises the procedure.' },
    { when: 'Always, last.', text: 'The Committee notes that the garrison stood for seven and a half hours for want of a tide table, price sixpence. It draws no conclusion.' },
  ],

  personnel: [
    { id: 'm2.about_to_receive', kind: 'citation', title: 'For What They Are About to Receive', text: 'Broke the formation on the first pass.', when: 'Formation broken on the first strike.' },
    { id: 'm2.before_the_marshal', kind: 'citation', title: 'Before the Marshal', text: 'Engaged a Marshal of the Soviet Union. The Marshal was amused. This is not on file elsewhere.', when: 'A hit on the Marshal.' },
    { id: 'm2.contribution', kind: 'citation', title: 'Mrs Wimbush’s Contribution', text: 'Led a strike in which the Wing scored twelve hits. Mrs Wimbush has asked for the wording.', when: 'Twelve or more hits by the Wing.' },
    { id: 'm2.bun_fight', kind: 'citation', title: 'Bun Fight', text: 'Liberated a saffron bun during a general engagement.', when: 'A bun taken while the formation is broken.' },
    { id: 'm2.eyes_front', kind: 'citation', title: 'Eyes Front', text: 'Took the Order without disturbing the parade.', when: 'The Order taken with no strike called.' },
    { id: 'm2.fresh_tea', kind: 'citation', title: 'Fresh Tea', text: 'Caused the Adjutant to leave her post on a point of catering.', when: 'The Order taken while Voronova is off with the samovar.' },
    { id: 'm2.glory_to', kind: 'citation', title: 'Glory To', text: 'Lowered a banner onto a platform party.', when: 'The Order taken while Voronova is under the banner or looking at its rope.' },
    { id: 'm2.reform', kind: 'citation', title: 'RE-FORM', text: 'Broke the formation twice. Once was required.', when: 'Formation broken twice.' },
    { id: 'm2.own_style', kind: 'citation', title: 'In Their Own Style', text: 'Broke a formation, which re-formed in a style not laid down. Colonel Grushkov has claimed the design.', when: 'The formation broken and re-formed.' },
    { id: 'm2.embankment', kind: 'reprimand', title: 'The Embankment, Bombed', text: 'Led a strike on a public promenade. The promenade had done nothing.', when: 'A Wing pass with no hits.' },
    { id: 'm2.counted', kind: 'reprimand', title: 'Counted', text: 'The Adjutant has this operative’s description. It is every gull’s description. Even so.', when: 'Spotted by Voronova twice or more.' },
  ],

  sectionOrders: 'No. 4 Section: re-formed before the Marshal (‘Ha.’), in a style since claimed by the Commandant. Pte Lapin: verse forty-one, prohibited. District Return: thirty-first of thirty-one.',
  borovskyFile: 'Appointed to the new Anti-Gull Section (strength: one man, one net) on grounds of experience.',
  pot: 'Two mackerel, and a page of the tide table: ‘Tide was wrong for parades. Could have told them. R. Tozer’.',
  mothersNote: 'Leads well. The Wing follow him, which they have never done for anyone. I do not ask why.',
  garrisonNote: 'A bird with a plan. (Lt Voronova, dissenting from the Colonel’s ‘wind’.)',
};
