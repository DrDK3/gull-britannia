/**
 * File 7: Elevenses. The Range, Saturday 17 June 1967, 10.50. A postscript.
 *
 * For the story: Section G is dissolved and Mother has resigned (File 6); a cruiser has come about the submarine and
 * will fire a full practice over the town at eleven, in chalk; her company does not go to stations without tea; she has
 * one samovar. Nobody is under orders. Nobody aboard the Dorothy May knows the way in either: a gull of the cruiser's
 * own does, Seaman (Gull) Baklanov, who taps from under her bows in cipher and in Russian (story/m7decode.ts). Level
 * brief, and what this file does and does not take from the owner's request: docs/story/missions/m7.md.
 */
import { aloud, say, type FileStory } from './types';

export const M7_STORY: FileStory = {
  id: 'm7',
  number: 7,
  title: 'Elevenses',
  district: 'The Range',
  blurb: 'A cruiser, a practice at eleven, one samovar, and a gull who wants to come over. He does not squawk in English.',
  date: '1967-06-17',
  hour: '10.50',

  briefing: {
    file: 'SECTION G / FILE 7',
    dateline: 'THE RANGE, OFF DARTMOUTH · SATURDAY 17 JUNE 1967 · 10.50 HRS · SECTION DISSOLVED',
    brief:
      'There is no Section G. There is a wireless, and a cruiser in the Range.\n\nAt eleven the Protokol fires a practice over the town: every gun, chalk. Her company does not go to stations without tea. She has one samovar.\n\nThe Wing tried, and is white. One gull of hers knows the way in, and has been tapping since dawn. Mother is on the Dorothy May, privately.\n\nA postscript: over by eleven.',
    orders: ['Take the chips to the gull under her bows, low.', 'Find out what he is saying.', 'Then the samovar.', 'Before eleven.'],
    dossier:
      'Scrumpy,\n\n' +
      'This is not a file. I have numbered it 7 because things want numbering.\n\n' +
      'The cruiser Protokol arrived on Friday night about a submarine. She is 210 metres of grey paint with twelve six-inch guns, and at eleven this morning she fires a full practice over Dartmouth: chalk rounds, every gun, twenty minutes. Nobody will be hurt. Everything will be white. Mrs Pascoe has her washing out. The regatta bunting went up on Thursday.\n\n' +
      'Her Captain’s Standing Order No. 1, which Mr Tozer had from a bumboat man, is that the ship’s company does not go to action stations without tea. She has 1,250 men and one samovar: forty litres, somewhere in her. One on the samovar and there is no tea.\n\n' +
      'Within three hundred yards every gun she has bears on a flying gull, and her gunnery officer has waited six years for a target. The Wing went out at first light without being asked, and came back white. They are sitting on a store lighter at her side. They may be asked.\n\n' +
      'Mr Tozer has us at anchor between the castles, dead ahead of her. Nothing has fired at us here, and he says it is where the bass are.\n\n' +
      'There is a gull on the painters’ punt under her bows. He is one of theirs: Baltic, dark in the back, a ring on his leg. Nothing fires at him either. Since ten past six he has been tapping a spoon on a paint tin, at us, in Morse. I have it all down. It is not English, and as it stands it is not Russian. I think he wants to come over. I think he knows the ship.\n\n' +
      'Mr Tozer says nobody ever came over for nothing, and has done him some chips. They are on the wheelhouse. They are not for you.\n\n' +
      'You are not under orders. Neither am I.',
    signed: 'Dorothy May Yeo',
  },

  objectives: [
    { id: 'chips', text: 'Take the chips to the gull under her bows: low, dead ahead of her' },
    { id: 'code', text: 'Find out what he is saying' },
    { id: 'bows', text: 'Come in over her bows, low: she cannot fire ahead' },
    { id: 'side', text: 'Fly down her port side, under her deck, inside the lighters' },
    { id: 'vent', text: 'Climb at the ladder. One on the galley ventilator' },
    { id: 'home', text: 'Home to the Dorothy May, low: her gulls will not come under seven metres' },
    { id: 'ask', text: 'Optional: ask the Wing ({signal})', optional: true },
    { id: 'clean', text: 'Optional: come back the colour you went out', optional: true },
  ],

  perches: {
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'Mother is aboard. The cruiser is dead ahead: nothing has fired this way.' },
    punt: { name: 'The painters’ punt', hint: 'Under her bows. No gun bears here. He knows it.' },
    lighter: { name: 'The first lighter', hint: 'The Wing, resting. No gun bears here.' },
  },

  toasts: {
    tea: 'Tea, then stations, at 11.00',
    met: 'Chips: accepted. He is tapping again',
    more: 'Mr Tozer has put more chips on the wheelhouse',
    chalked: 'CHALKED: marked by the cruiser. It brushes off',
    near: 'Chalk, close. Get low, or under her side',
    wide: 'The cruiser claims a gull. The claim is disputed',
    swept: 'Swept off her deck by the boatswain’s hose',
    tub: 'Gristle is on the gun tub’s sights: it cannot lay',
    tubOff: 'The gun tub can lay again',
    coming: 'Gristle is on his way to the gun tub',
    waiting: 'Gristle goes when you come in over her bows',
    deck: 'On her deck. Not in the ventilator',
    hit: 'In the samovar. Forty litres',
    cease: 'The cruiser has ceased firing',
    cuffed: 'Cuffed by a gull of the galley. Get low',
  },

  radio: [
    {
      id: 'm7.start',
      when: 'The file opens, on the Dorothy May’s wheelhouse.',
      lines: [
        say('mother', 'Morning, Scrumpy. Mother here. Privately. There is no Section. There is a wireless.'),
        say('mother', 'At eleven she chalks the town. She will not go to stations without tea. One samovar. No tea, no practice.'),
      ],
    },
    {
      id: 'm7.gull',
      when: 'After the welcome, in turn: the gull under her bows, and the chips (line 1 while they are still at the gull’s feet; line 2 once they are in its beak; neither once he has them).',
      lines: [
        say('mother', 'A gull on the punt under her bows. One of hers. He has tapped at us since dawn, and nothing fires at him.'),
        say('mother', 'Mr Tozer’s chips are at your feet: {interact}. Take them to him. Low, and dead ahead of her.'),
        say('mother', 'Mr Tozer’s chips are for him. Low, and dead ahead of her.'),
      ],
    },
    { id: 'm7.eat', when: 'The lead tries to eat the chips.', lines: [say('mother', 'Those are his, Scrumpy. I know. I do know.')] },
    { id: 'm7.unread', when: 'His signal’s sheet is put away unread.', lines: [say('mother', 'He is still tapping. When you are ready: {interact}, on the punt.')] },
    {
      id: 'm7.read',
      when: 'His signal is read: the way in, as orders.',
      lines: [
        say('mother', 'So. Down her port side, below her deck, inside the lighters. Nothing bears there. Climb at the ladder.'),
        say('mother', 'The galley ventilator is over the ladder, by the gun tub. One, before eleven. He will mind the chips.'),
      ],
    },
    {
      id: 'm7.rule',
      when: 'After the welcome, when the signal was read before the file opened (tests of the run): the rule of the guns.',
      lines: [
        say('mother', 'Inside three hundred yards every gun bears on a flying gull. Except dead ahead, low. And under her side.'),
        say('mother', 'Follow the mark. In over her bows, under seven metres. Then down her port side, below her deck.'),
      ],
    },
    { id: 'm7.skipper', when: 'In the air for the first time, the radio quiet.', lines: [say('skipper', 'Flat calm in the Range. She’ll sail on the ebb if she sails. I’ll keep the kettle on.', 'flavour')] },
    {
      id: 'm7.wing',
      when: 'Within 520 m of the cruiser for the first time: the Wing reports, from the first lighter.',
      lines: [
        say('nelson', 'Enemy in sight. I took the left. Every gun she has was on the left.', 'flavour'),
        say('wimbush', 'I left her something on the big turret, dear. It has not helped.', 'flavour'),
        say('padre', 'For what they are about to receive. They received it on the breakwater.', 'flavour'),
      ],
    },
    { id: 'm7.seen', when: 'The guns have the gull in sight for the first time.', lines: [say('mother', 'They have seen you. Down, and dead ahead of her. Chalk in a moment.', 'urgent')] },
    { id: 'm7.chalked', when: 'The first burst that marks the gull.', lines: [say('mother', 'Marked. It brushes off. Get low, and dead ahead of her. Nothing fires there.')] },
    { id: 'm7.arc', when: 'Inside her range, dead ahead and low, for the first time. Dropped if the gull is under her side before it can be said.', lines: [say('mother', 'Good. She cannot fire over her own bows. Stay under seven metres. Keep her stem dead ahead.')] },
    { id: 'm7.side', when: 'Under her port side for the first time. Dropped if the ladder is astern before it can be said.', lines: [say('mother', 'Under her side. Nothing bears. Stay below her deck. It is her lee: get your wind back for the climb.')] },
    {
      id: 'm7.lane',
      when: 'Coming in over her bows, within 150 m of her stem: the lane, before it is flown (it is eight seconds long). Dropped if the second boom is already astern.',
      lines: [say('mother', 'Two booms cross the lane. Under both. In by her side at the first: there is a whaler. Out by the lighters at the second.')],
    },
    { id: 'm7.ladder', when: 'Abreast the accommodation ladder, in the lane, on the first pass.', lines: [say('mother', 'The ladder. Climb. Now.', 'urgent')] },
    {
      id: 'm7.miss',
      when: 'A drop lands aboard her near the ventilator, and not in it (one line, by how many have).',
      lines: [
        say('mother', 'On the deck. They will swab it. Round again, over her bows.'),
        say('mother', 'Wide. The ventilator is inboard of the tub, at the funnel’s foot. Again.'),
        say('mother', 'Close. The boatswain is taking it personally. Again.'),
      ],
    },
    {
      id: 'm7.how',
      when: 'Two passes without a hit: Mother says how, once.',
      lines: [
        say('mother', 'Climb at the ladder, not before. Level off over the tub. Let go as the funnel’s foot comes under you.'),
        say('mother', 'You may ask the Wing: {signal}. Gristle likes to be asked.'),
      ],
    },
    {
      id: 'm7.ask',
      when: 'The Wing is asked with the signal.',
      lines: [say('mother', 'They heard.'), say('gristle', 'Asked. Finally. Come in over her bows and I’ll sit on the tub’s sights. You do the clever part.')],
    },
    { id: 'm7.unasked', when: 'The third pass begins and nobody has asked the Wing: Gristle goes anyway.', lines: [say('gristle', 'Nobody asked. I’m on the tub anyway. Say nothing.')] },
    {
      id: 'm7.tub',
      when: 'Gristle settles on the gun tub’s sights.',
      lines: [aloud('sinitsyn', 'There is a gull on the sight! Sitting on it! I cannot lay!'), say('mother', 'The tub is blind while he sits there. Forty seconds. Go.')],
    },
    { id: 'm7.deck', when: 'Swept off her deck by the hose for the first time.', lines: [say('mother', 'Do not stand on her. The boatswain has a hose, and feelings about paint.')] },
    {
      id: 'm7.howDeck',
      when: 'Swept off her deck a second time, before two passes have missed: Mother says how, once (then m7.how’s second line).',
      lines: [say('mother', 'Not on her deck. On the wing, over the ventilator, and let go: {poop}. You need not land to post a letter.')],
    },
    {
      id: 'm7.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission). In this file chalk never takes it further.',
      lines: [say('mother', 'She is at action stations for one gull. It is still only chalk. The clock is what loses this. Get low.', 'urgent')],
    },
    { id: 'm7.five', when: 'Five minutes to eleven.', lines: [say('mother', 'Ten fifty-five. The samovar is on the boil. Five minutes.')] },
    { id: 'm7.one', when: 'One minute to eleven.', lines: [say('mother', 'One minute. This pass or none.', 'urgent')] },
    {
      id: 'm7.hit',
      when: 'One in the galley ventilator.',
      lines: [aloud('petukhov', 'In the samovar! From above! Forty litres!'), say('mother', 'In. That will do.'), aloud('lebedev', 'No tea. Then no stations. Then no practice. It is my own order.')],
    },
    {
      id: 'm7.cease',
      when: 'After the chase (six seconds after the hit at the earliest): the guns fall silent.',
      lines: [aloud('sinitsyn', 'Cease firing. Everything. Six years.'), say('mother', 'Practice postponed. Reason given: technical. Come back to the boat. There are chips.')],
    },
    {
      id: 'm7.cooks',
      when: 'Two and a half seconds after the hit: the galley’s two gulls come off the mainmast after the lead (m7home.ts).',
      lines: [
        say('kasha', 'Galley! Who has been at the galley?'),
        say('mother', 'Her own gulls, off the mainmast. Get low, out over the lighters. They will not come under seven metres.', 'urgent'),
      ],
    },
    {
      id: 'm7.cuffed',
      when: 'The first cuff from a gull of the galley. Dropped if the lead is under their floor, or the chase is over, by then.',
      lines: [say('mother', 'Cuffed. They are cooks, not gunners. Get under seven metres and they will not follow.')],
    },
    {
      id: 'm7.cuff',
      when: 'Each cuff after the first, in turn.',
      lines: [say('pelmen', 'That is for the tea!', 'flavour'), say('kasha', 'Forty litres! Two hours to boil!', 'flavour')],
    },
    {
      id: 'm7.bakUp',
      when: 'Baklanov, fed, has finished the chips and comes up off the punt after the galley’s gulls (CHASE.bakAfter after they are off the mast).',
      lines: [say('baklanov', 'CHIPS FINISHED. COMING UP.', 'flavour')],
    },
    {
      id: 'm7.seenOff',
      when: 'Baklanov, fed, meets the galley’s gulls on her port side and sees them off.',
      lines: [say('baklanov', 'OFF. THEY ARE COOKS. I AM SIGNALS.'), say('kasha', 'Signals. Very well. We are going to lunch.', 'flavour')],
    },
    {
      id: 'm7.giveUp',
      when: 'The galley’s gulls give up: the lead beyond her range, or forty-five seconds of it (lunch).',
      lines: [say('pelmen', 'Not past the range! Back! Lunch is at twelve!')],
    },
    {
      id: 'm7.home',
      when: 'The lead is home on the Dorothy May (line 0); Baklanov aboard beside it (line 1).',
      lines: [say('mother', 'Home. Mr Tozer has the kettle on, and he has done more chips.'), say('baklanov', 'PERMISSION TO COME ABOARD. HAVE BROUGHT NOTHING. AM HUNGRY.')],
    },
    { id: 'm7.lead', when: 'After the chase, when the radio has read what came before.', lines: [say('gristle', 'Hit. …Lead.'), say('wimbush', 'Well done, dear. I shall want a bath.', 'flavour')] },
    { id: 'm7.widger', when: 'The file ends well, with the lead home.', lines: [aloud('clerk', 'Chip? One each. I have not minuted it.')] },
    {
      id: 'm7.compromised',
      when: 'Eleven o’clock, and the samovar untouched: the practice is fired.',
      lines: [say('mother', 'Eleven. She is firing. Come away. It is only chalk.', 'urgent'), say('mother', 'The town will be white until it rains. It rains on Tuesday.')],
    },
  ],

  barks: [
    {
      who: 'sinitsyn',
      role: 'guard',
      calm: [
        'Practice at eleven hundred. All guns. I have waited six years.',
        'Check the chalk. Every round. I want a white town, not a grey one.',
        'Director, train on the church. No. The other church.',
        'Range to the regatta bunting: three thousand one hundred.',
        'Tea at ten fifty-five, then stations. In that order. It is the order.',
        'Nothing to report. I have reported it.',
      ],
      suspicious: [
        'Gull. Bearing red four-five. Is it a target? It is a target.',
        'Aircraft, small, one. Feathered. Lay on it.',
        'Something flying. On a firing day. Tubs, stand by.',
        'Track it. Do not fire. Track it. I am deciding.',
        'It is inside three hundred metres. That makes it mine.',
        'Port battery, follow that gull. With enthusiasm.',
      ],
      alarmed: [
        'Target gull! Practice, chalk, commence!',
        'Short! Up fifty! It is a gull, not a destroyer!',
        'Fire! Again! It turns, so turn!',
        'All tubs, the gull! Not the town! The town is at eleven!',
        'Over! Left! Who is spotting? Somebody spot!',
        'Rapid! I want it white! Whiter!',
      ],
      afterwards: [
        'Cease firing. Rounds expended: write it down. All of it.',
        'Target withdrew. I am claiming a deterrent.',
        'Check, check, check. It has gone low. Low is cheating.',
        'One gull, marked. Possibly. Enter it as marked.',
        'It went under the side. I cannot fire at my own side. I asked.',
        'Stand easy. Keep the chalk dry.',
      ],
    },
    {
      who: 'drozdov',
      role: 'guard',
      calm: [
        'Grey, Seaman. The same grey. There is only one grey.',
        'Paint the side before the Captain sees the side.',
        'Mind the stage. It is older than you and better made.',
        'Lighters alongside until noon. Fenders out. Nobody scratch anything.',
        'Three coats since Murmansk, and the gulls here have opinions.',
        'When I was a boy we painted with the ship moving.',
      ],
      suspicious: [
        'Was that a bird? Under my booms?',
        'Something went down the side. Low. It had the look of a gull.',
        'Who is whistling? Nobody whistles on my deck.',
        'Seaman, did a gull just pass under you? Do not shrug at me.',
        'There is a draught in the lighters’ lane. With wings.',
        'Hose party, close up. I have a feeling about the paint.',
      ],
      alarmed: [
        'Gull on my deck! Hose! Not the paint, the gull!',
        'Off! Off my deck! That was done yesterday!',
        'Hose party! Port side! Sweep it!',
        'It is standing on the grey! Wet grey!',
        'Get it off the shelter deck! Gently! It is still a bird!',
        'On the deck! A gull! And look what it has done!',
      ],
      afterwards: [
        'Swab that. Then paint it. Then swab it.',
        'One mark on the deck. I shall take it personally.',
        'Coil the hose. Properly. We are not a fishing boat.',
        'Gone. They come back. Keep the hose handy.',
        'Write it in the paint book: one gull, port side.',
        'Carry on painting. The same grey.',
      ],
    },
    {
      who: 'vorobyov',
      role: 'guard',
      calm: [
        'Port lookout. Sea: calm. Castle: one. Crabber: one.',
        'Lighter, lighter, lighter. All three. Still there.',
        'A woman on the crabber with a suitcase. She is drinking tea.',
        'Gulls on the first lighter: four. Sitting. Whiter than before.',
        'Nothing ahead. I cannot see ahead. The turret is ahead.',
        'Ten fifty. I can smell the samovar from here.',
      ],
      suspicious: [
        'Gull, low, fine on the bow. I lose it under the flare.',
        'Something ahead. Under the bows. I cannot see under the bows.',
        'A gull went into the lane. It has not come out.',
        'Bird, port side, below me. I am not allowed to lean out.',
        'Gull. Then no gull. In that order.',
        'Movement by the lighters. Small. Possibly official.',
      ],
      alarmed: [
        'Gull! Port side! Climbing by the ladder!',
        'It is up! Abreast the funnel! Over the tub!',
        'Gull high! Red nine-oh! It has let something go!',
        'There! No, there! It is very quick!',
        'Gull over the galley! Tell the cook!',
        'Bird above the deck! Bearing: here!',
      ],
      afterwards: [
        'Gull gone. Bearing: away.',
        'It went aft. I reported it. In the order I saw it.',
        'Lost it. It is low again. Low is not my height.',
        'Port lookout. Sea: calm. Gull: was.',
        'I counted one gull. Several times.',
        'Nothing to report. Since the last thing.',
      ],
    },
    {
      who: 'petukhov',
      role: 'npc',
      calm: ['Forty litres. She takes her time. She was built in 1911.', 'Nobody opens the ventilator but me. It is open. That was me.', 'Tea at ten fifty-five. For 1,250. One samovar. I do not complain.'],
      suspicious: ['Something is on the ventilator’s rim. In Murmansk it was pigeons.', 'Who is at my vent? The steam goes up it. Nothing comes down it.', 'I heard wings. Over the galley. On a firing day.'],
      alarmed: ['In the samovar! From above! Forty litres!', 'Close the vent! Close it! No. It is done. It is done.', 'Not the tea! Anything but the tea!'],
      afterwards: ['Empty her. Scrub her. Two hours to boil. Tell the Captain yourself.', 'She survived the Revolution. She did not expect a gull.', 'No tea. I shall be in the bread store. Do not look for me.'],
    },
    {
      who: 'lebedev',
      role: 'npc',
      calm: ['Practice at eleven. Tea at ten fifty-five. I am told both are ready.', 'Signal the shore: washing may be left out. It will be improved.', 'Standing Order One, Lieutenant. No tea, no stations. I wrote it.'],
      suspicious: ['Why is the port battery pointing at the sea, Lieutenant?', 'A gull. You have twelve six-inch guns and you want a gull.', 'Is that firing? It is not eleven. Who is firing?'],
      alarmed: ['Lieutenant! That is my paint you are chalking!', 'Cease firing at the bird! Or hit it! One or the other!', 'Who authorised chalk before tea? Nobody. Exactly.'],
      afterwards: ['No tea. Then no stations. Then no practice. It is my own order.', 'Signal the shore: practice postponed. Reason: technical. Do not say samovar.', 'We sail at fourteen hundred. Somewhere with pigeons.'],
    },
  ],

  debrief: {
    standard:
      'The Protokol’s practice of 17 June was postponed at 10.58 for want of tea, and cancelled at noon for want of a samovar. She weighed at 14.00. Dartmouth is the colour it was. The Wing is not, and will not hear it mentioned. Mr Widger sent four chips by the skipper, one each, unminuted. There is no Section, so there is no report. This is not it.',
    compromised:
      'At 11.00 the Protokol fired her practice: twenty minutes, every gun. Nobody was hurt and nothing was broken. Dartmouth is white from the Castle to the College, the bunting included, and will stay so until it rains. It rains on Tuesday. The operative is the right colour for once. There is no Section to mind.',
    alt: [
      {
        when: 'The samovar hit, and Gristle came without being asked.',
        text: 'The Protokol’s practice of 17 June was postponed at 10.58 for want of tea, and cancelled at noon for want of a samovar. She weighed at 14.00. Dartmouth is the colour it was. A second gull was seen on the sights of a gun tub at the material time. Nobody asked it to be there. Nothing has been said, and nothing will be. There is no Section, so there is no report. This is not it.',
      },
      {
        when: 'Added to either of the above when his signal was read.',
        text: 'Seaman (Gull) Baklanov, late of the Baltic Fleet, is aboard the Dorothy May. He asked for asylum and was given chips. Both are understood to be permanent. He has been shown the kettle and has not left it.',
      },
      {
        when: 'Added to either of the above when the samovar was hit and his signal never read.',
        text: 'A gull of the Baltic Fleet who had signalled from under her bows since dawn was not answered. He came over at 10.59 all the same and is aboard the Dorothy May. Chips were mentioned, by him, at length. Nobody aboard can say in what language.',
      },
    ],
  },
  lost: 'The operation was lost. The operative was not. Nothing is filed: there is no Section to file it. The town is white until Tuesday, and the samovar goes on again at 10.40.',

  intercept: {
    id: 'm7.intercept',
    heading: 'CRUISER PROTOKOL. GALLEY LOG. Leading Cook Petukhov.',
    body: [
      '10.40 Samovar lit. Forty litres. Ventilator opened, by me.',
      '10.52 On the boil.',
      '10.56 Gull, one, overhead. Deposit, one, in samovar. Direct.',
      '10.57 Samovar condemned. Tea: nil. Informed Captain in person. He sat down.',
      '10.58 Standing Order No. 1 applied. Practice postponed.',
    ],
    footnote: 'Minute by the Captain: Signal the shore “technical reasons”. The word samovar is not to appear. It has appeared here. Leave it.',
    alt: [
      {
        when: 'The practice was fired at 11.00.',
        body: [
          '10.40 Samovar lit. Forty litres. Ventilator opened, by me.',
          '10.55 Tea served, 1,250. Satisfactory.',
          '11.00 Stations. Practice commenced.',
          '11.20 Practice completed. Gull, one, seen near ventilator, several times. Ventilator now closed.',
        ],
        footnote: 'Minute by the Gunnery Officer: Town, white. Six years.',
      },
    ],
  },

  committee: [
    { when: 'Always.', text: 'There being no Section G, the Committee has no remarks. It wishes this to be minuted.' },
    { when: 'Always.', text: 'A wireless ring written off on Friday at £11 4s. was in use on Saturday. The saving is withdrawn.' },
    { when: 'Always.', text: 'A postscript is not a file. The Committee has filed it.' },
    { when: 'The samovar was hit.', text: 'The Committee did not authorise the cancellation of a naval gunnery practice, and accepts no thanks for it.' },
    { when: 'The practice was fired.', text: 'The room above the Market is white. The Committee has resolved to describe this as redecoration.' },
    { when: 'The Wing was asked.', text: 'The Committee observes that the Bomber Wing was never on its books either.' },
    { when: 'Baklanov saw her gulls off.', text: 'A seaman of a foreign navy saw off two of his own ship’s company in the Section’s interest. The Committee has not asked which interest he thought it was.' },
    { when: 'The signal was read.', text: 'A seaman of a foreign navy has been given asylum and chips by a Section that does not exist. The Committee has no heading for this, and has opened one.' },
  ],

  personnel: [
    { id: 'm7.tea', kind: 'citation', title: 'Tea Is Off', text: 'One samovar, forty litres, from above. A cruiser did not go to stations.', when: 'The samovar hit.' },
    { id: 'm7.first', kind: 'citation', title: 'First Pass', text: 'Went down her side once and did not need to go again.', when: 'The samovar hit on the first pass.' },
    { id: 'm7.unassisted', kind: 'citation', title: 'Unassisted', text: 'Did it under the one gun that bears, with nobody sitting on it. The Wing has noted this and is not speaking.', when: 'The samovar hit with nobody on the gun tub.' },
    { id: 'm7.asked', kind: 'citation', title: 'Asked', text: 'Asked Gristle. It is recorded that he was pleased. He has denied it.', when: 'The Wing asked with the signal.' },
    { id: 'm7.unsignalled', kind: 'citation', title: 'Unsignalled (Again)', text: 'Gristle came without being asked. Nothing has been said. Nothing will be.', when: 'Gristle came unasked.' },
    { id: 'm7.clean', kind: 'citation', title: 'The Colour He Went Out', text: 'Returned from a firing practice unmarked. The only one of the Wing who did.', when: 'The samovar hit, and never chalked.' },
    { id: 'm7.early', kind: 'citation', title: 'Before The Boil', text: 'Hit with five minutes in hand. The tea had not been poured, and was not.', when: 'The samovar hit before 10.55.' },
    { id: 'm7.chalked', kind: 'reprimand', title: 'Whitewashed', text: 'Was marked with chalk on more than two occasions. It brushes off. It was not brushed off.', when: 'Chalked more than twice.' },
    { id: 'm7.walkin', kind: 'citation', title: 'The Walk-In', text: 'Took chips to a seaman of the Baltic Fleet and came back with a cruiser’s ventilation.', when: 'His signal read.' },
    { id: 'm7.ownwork', kind: 'citation', title: 'Own Work', text: 'Read a signal in cipher and in Russian without asking Mother. Mother has noted that she was not asked.', when: 'His signal read without help.' },
    { id: 'm7.deck', kind: 'reprimand', title: 'Wet Paint', text: 'Stood on a cruiser’s deck long enough to be hosed off it.', when: 'Swept off her deck.' },
  ],

  sectionOrders: 'Part II Orders, 18.6.67. All ranks to assist the townspeople with chalk, if any. Pte Osipov: thirty-three days. Pte Kulik: still sitting. Cruiser Protokol: sailed 14.00, destination not stated (pigeons). District Return: thirtieth of thirty-one.',
  borovskyFile: 'Odessa. A postcard of the harbour, to No. 4 Section: “The gulls here are smaller. I have told them about ours.”',
  pot: 'Four chips in a page of the tide table. “One each. R. Tozer.”',
  mothersNote: 'No Section, so no note. Privately: satisfactory. Dorothy.',
  garrisonNote: 'Protokol, gunnery log: “Target: gull, one. Rounds: 212. Hits claimed: some. Result: no tea.”',
  signs: 'D.M.Y.',
};
