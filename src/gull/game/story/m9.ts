/**
 * File 9: A Gull On A Post. Start Bay, the Range and the lower harbour, Sunday 25 June 1967, 21.25: the second
 * postscript (docs/story/missions/m9.md). One of Her Majesty's submarines has been at sea since October 1962, was never
 * told, and takes no signal she cannot verify. She will take a pilot of local knowledge. What she is wanted for is a
 * lighter full of fines.
 *
 * She does not transmit. Her Captain dictates his log in a carrying voice, and Mr Tozer has a stethoscope on a lobster
 * line: his lines are overheard (speaker `merriman`).
 */
import { aloud, aside, say, type FileStory } from './types';

export const M9_STORY: FileStory = {
  id: 'm9',
  number: 9,
  title: 'A Gull On A Post',
  district: 'Start Bay and the river',
  blurb: 'A second postscript. There is a submarine in the bay. She is ours, and nobody has told her anything since 1962.',
  date: '1967-06-25',
  hour: '21.25',

  briefing: {
    file: 'FILE 9 (THERE IS NO SECTION)',
    dateline: 'START BAY · SUNDAY 25 JUNE 1967 · 21.25 HRS · THE LAST OF THE FLOOD',
    brief:
      'Every fine in Dartmouth since 1963 is in a lighter off Warfleet. At first light it goes to Plymouth.\n\nOne of our submarines is in the bay, out since 1962. She trusts no signal. She will follow a gull.\n\nShe goes where you go. Under a light, stand on her periscope, or stop her. That is a gull on a post.',
    orders: ['Find her periscope in Start Bay.', 'Lead her in to the lighter. Mind the lights.', 'Get the watchman off it, with his tea.', 'Give her the mark. Then lead her out again.'],
    dossier:
      'Scrumpy,\n\n' +
      'The Kommandatura’s Finance Section ran out of building in March and overflowed into a lighter. It lies off Warfleet under a tarpaulin and holds every fine, levy, summons and receipt in Dartmouth since 1963, in quadruplicate. Mrs Pascoe alone is eleven box files. On Monday at first light it is towed to Plymouth, where I am told they can add.\n\n' +
      'On Thursday Mr Tozer’s pots came up tangled in something that apologised. It is one of Her Majesty’s submarines. She sailed in October 1962 for three weeks. Her code book ran out that November, so she has accepted no signal since, on the ground that she cannot verify it. She has been told a good deal. She has not believed it.\n\n' +
      'Her captain calls her the Tardy. She has one torpedo left. He may expend it, or he may account for it on seventeen forms, and he would prefer to expend it.\n\n' +
      'She will not answer me. But her sailing directions let her take a pilot of local knowledge, and he has noted that a gull cannot be forged.\n\n' +
      'There is one watchman on the lighter, Private Kulik. Nobody is to be aboard when it goes. He is nineteen, and it is Sunday.\n\n' +
      'She must come in on the flood and go out on the ebb. High water is at twenty to ten.',
    signed: 'Dorothy May Yeo',
  },

  objectives: [
    { id: 'find', text: 'Find the periscope: a white line on the water, best seen from high up' },
    { id: 'board', text: 'Land on her periscope, so that she knows her pilot' },
    { id: 'in', text: 'Lead her in to the lighter off Warfleet' },
    { id: 'mug', text: 'Take the watchman’s mug off the lighter' },
    { id: 'dinghy', text: 'Put the mug in his dinghy. He will go in after it' },
    { id: 'painter', text: 'Let go the dinghy’s painter' },
    { id: 'shot', text: 'Fly from her to the lighter, and call when she is on the line' },
    { id: 'out', text: 'Lead her out again, before they find her' },
    { id: 'bye', text: 'Land on her once more: the Captain has something for you' },
    { id: 'ghost', text: 'Optional: no light finds her, all night', optional: true },
  ],

  perches: {
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'Mr Tozer has a stethoscope on the lobster line.' },
    scope: { name: 'The periscope', hint: 'A gull on a post.' },
    house: { name: 'The lighter’s deckhouse', hint: 'The Finance Section, afloat.' },
  },

  toasts: {
    flood: 'The flood runs until 21.39',
    heard: 'She has heard you',
    found: 'Pilot aboard',
    shoal: 'Shoal water: she has stopped',
    lost: 'She has lost sight of you',
    caught: 'A light has found her',
    deep: 'She has gone deep. Ten seconds',
    saved: 'A gull on a post',
    on: 'She is coming on after you',
    adrift: 'Private Kulik is under way',
    fired: 'One torpedo, expended',
    ebb: 'The ebb: out before she takes the ground',
    wing: 'Forty gulls, forty posts',
  },

  radio: [
    {
      id: 'm9.start',
      when: 'The file opens, on the Dorothy May’s wheelhouse.',
      lines: [
        say('mother', 'She is out there, Scrumpy, south of us. Go up. From high up a periscope is a white line on the water.'),
        say('mother', 'She will not answer me. I have told her the date. She asked me to prove it.'),
      ],
    },
    { id: 'm9.bearing', when: 'Twenty-five seconds without a sight of her: a better bearing.', lines: [say('mother', 'Mr Tozer has her on the stethoscope. A little better: I have moved your mark.')] },
    { id: 'm9.bearing2', when: 'Fifty seconds: a good one.', lines: [say('mother', 'She is humming. Mr Tozer says it is the galley. Your mark is good now.')] },
    { id: 'm9.near', when: 'Within two hundred and twenty metres of her for the first time.', lines: [say('mother', 'That is no wave. Give her a call: {call}. Nobody forges a gull.')] },
    {
      id: 'm9.heard',
      when: 'She answers the call: the periscope dips.',
      lines: [say('merriman', 'Gull, bearing green four five. Herring. Calling. Down periscope. Up periscope. Still there.'), say('mother', 'She has seen you. Land on her: {land}.')],
    },
    {
      id: 'm9.found',
      when: 'The gull stands on her for the first time.',
      lines: [
        say('merriman', 'Log. Twenty-one thirty. Pilot embarked. Credentials: feathers. Follow that bird.'),
        say('mother', 'She goes where you go. Fly well ahead of her and she hurries. Up the Range and in at the castles.'),
        say('mother', 'If a light comes over her, stand on her, or call and she stops. A gull on a post is only a gull on a post.'),
      ],
    },
    { id: 'm9.cruiser', when: 'The first time any light is about to cross her.', lines: [say('mother', 'That is a searchlight. Stand on her: {land}. Or {call}, and she stops until it has gone.')] },
    { id: 'm9.saved', when: 'The first time a light goes over the gull on the periscope.', lines: [say('merriman', 'Dark up top. Pilot is sitting on the lens. Most irregular. Carry on.'), aside('gristle', 'Seen him from here. Convincing post.')] },
    { id: 'm9.stopped', when: 'The first time she is stopped by a call.', lines: [say('merriman', 'Pilot says stop. Stop both. One does not argue with a pilot.')] },
    {
      id: 'm9.lights',
      when: 'Each later light got past, sat through or stopped for: one line, in turn, into a quiet radio.',
      lines: [
        aside('merriman', 'A light. On a Sunday. Enter it as the moon.'),
        aside('gristle', 'Stand on one leg. It is more natural.'),
        aside('merriman', 'Dark again. Light again. Somebody has lost something. I hope he finds it.'),
        aside('skipper', 'Lamps all over her, and nobody any the wiser. My pots get less peace.'),
        aside('merriman', 'The chart has not moved. I can only suppose the river has.'),
        aside('gristle', 'Cormorant on the next post is asking who trained you. I said nothing.'),
        aside('merriman', 'Another light. One begins to feel looked for.'),
      ],
    },
    { id: 'm9.twice', when: 'Called again with the light still on its way (once): she stays stopped.', lines: [say('merriman', 'Pilot says stop again. One has stopped. One cannot stop more.')] },
    { id: 'm9.shoal', when: 'Water too shallow for her ahead (once).', lines: [say('merriman', 'Four fathoms. Pilot, that is a beach. Another way, if you please.')] },
    { id: 'm9.lostsight', when: 'The gull is too far off for her to follow (once).', lines: [say('merriman', 'Lost him. Stop. Await pilot. They do come back.')] },
    {
      id: 'm9.caught',
      when: 'An incident: a light had her, bare and moving, for as long as it needed.',
      lines: [
        say('mother', 'They saw that. Something with a wake. She has gone deep: ten seconds, and take her on.', 'urgent'),
        say('mother', 'Again. That is a pattern, and they can count. Stand on her when the light comes.', 'urgent'),
        say('mother', 'They have written “periscope” and are looking up how it is spelt. No more of that.', 'urgent'),
      ],
    },
    { id: 'm9.alarmed', when: 'The ladder reaches “alarmed” (the base mission).', lines: [say('mother', 'They are nearly certain. One more and she goes home. Stop her sooner, or stand on her.', 'urgent')] },
    { id: 'm9.castles', when: 'She is between the castles, going in.', lines: [say('merriman', 'Dartmouth Castle, abeam. Smaller than the chart. Is that a searchlight on it? In peacetime?')] },
    { id: 'm9.skipper', when: 'A quiet radio in the Range.', lines: [aside('skipper', 'She’s been provisioned from Brittany. On account. Five years of sprats. I’d not like to be downwind.')] },
    {
      id: 'm9.lying',
      when: 'She is lying off the lighter.',
      lines: [
        say('merriman', 'Target. One lighter. One man on it. With tea. We shall wait, then. We are not savages.'),
        say('mother', 'That is Private Kulik. One mug, on the crate. Take it: {interact}. He will not go far without it.'),
      ],
    },
    { id: 'm9.mug', when: 'The mug is in the beak.', lines: [aloud('kulik', 'My mug? Is that my mug?'), say('mother', 'Now his dinghy, at the stern. Put it down in that. He will follow his tea anywhere.')] },
    { id: 'm9.boards', when: 'The mug is in the dinghy.', lines: [aloud('kulik', 'It is in the boat. Why is it in the boat? I will sit with it.')] },
    { id: 'm9.painter', when: 'He is sitting in the dinghy.', lines: [say('mother', 'He has sat down with it. One turn round the cleat, Scrumpy. {interact}.')] },
    {
      id: 'm9.adrift',
      when: 'The painter is let go.',
      lines: [
        say('mother', 'The flood has him. It will put him ashore at the Lower Ferry with his tea still hot.'),
        say('mother', 'Now the mark. From her to the lighter, low and straight: she turns after you. On the line, {call}.'),
      ],
    },
    { id: 'm9.notyet', when: 'Called on the line with the dinghy still too near.', lines: [say('merriman', 'Man in a dinghy, still fine on the bow. Not until he is clear, pilot.')] },
    { id: 'm9.offline', when: 'Called off the line.', lines: [say('merriman', 'Not on, pilot. I have the one. From me to her, and call when you are on it.')] },
    { id: 'm9.fire', when: 'She fires.', lines: [say('merriman', 'Pilot is on. Fire one. There is only one. Fire it.', 'urgent')] },
    { id: 'm9.wait', when: 'The torpedo has reached the lighter, and nothing.', lines: [say('merriman', 'Made in 1944. One must give it a moment.', 'urgent')] },
    { id: 'm9.look', when: 'Eight seconds more, and the gull has not looked at the lighter (once).', lines: [say('merriman', 'Pilot is looking the other way. There is only the one. One would rather he saw it.')] },
    {
      id: 'm9.burst',
      when: 'The lighter goes up.',
      lines: [
        say('mother', 'Oh, that is a great deal of paper.', 'urgent'),
        say('merriman', 'One lighter, sunk. One torpedo, accounted for. No forms. Pilot, take me out.'),
        say('mother', 'Every light on the river is up. The ebb is with you. The same again, backwards.'),
      ],
    },
    { id: 'm9.widger', when: 'Paper is coming down over the town, the radio quiet.', lines: [aside('gristle', 'It’s raining parking fines. Mr Widger has got his. He is frying on it.')] },
    { id: 'm9.jets', when: 'The jets are sent.', lines: [say('mother', 'They have sent jets. At that speed a harbour full of paper is all they will see. Keep low.')] },
    { id: 'm9.heli', when: 'The helicopter arrives off the castle with its lamp.', lines: [say('mother', 'A helicopter off the castle, with a lamp. Its light goes round. Treat it like the others.')] },
    { id: 'm9.boats', when: 'The second guard boat comes down the river after her.', lines: [say('mother', 'A guard boat is coming down behind her. It is looking for a submarine. Do not let it find a post that moves.')] },
    {
      id: 'm9.wing',
      when: 'At the castles on the way out: the Wing comes unasked.',
      lines: [
        say('gristle', 'Evening. We were passing. All of us. Forty of Tozer’s pots, forty dan buoys. It seemed a waste of posts.'),
        say('mother', 'Every light on the river is on a gull on a post. I did not ask them to. Go on, Scrumpy. Straight through.'),
      ],
    },
    { id: 'm9.two', when: 'A minute and a half of the tide left.', lines: [say('mother', 'A minute and a half of water. Keep her moving, Scrumpy.')] },
    {
      id: 'm9.place',
      when: 'She is south of the ledge, in deep water, and has stopped.',
      lines: [say('merriman', 'Eight fathoms and falling. Thank you, pilot. If you would step aboard: there is a receipt.')],
    },
    {
      id: 'm9.bye',
      when: 'The gull is standing on her, at the end.',
      lines: [
        say('merriman', 'Received, one pilot, gull. Pilotage, in and out: one tin sprats, 1962. Signed, Merriman.'),
        say('merriman', 'If anyone should ask, we were never told. Down periscope. Mind your feet.'),
        say('mother', 'He has gone. I never did get him to believe the date.'),
      ],
    },
    {
      id: 'm9.compromised',
      when: 'Lost: by how. Line 0 and 1, found too often; 2, the flood is done; 3, the ebb is done.',
      lines: [
        say('merriman', 'Four times illuminated. One takes a hint. Pilot, my compliments. We shall try again in a year or two.', 'urgent'),
        say('mother', 'She has gone home. She was not offended. She has entered it as weather.', 'urgent'),
        say('mother', 'That is high water. She will not come in on an ebb. The lighter goes to Plymouth in the morning.', 'urgent'),
        say('mother', 'She has taken the ground. Mr Tozer is putting a tarpaulin on her. It says BOAT, PRIVATE. It will do until Tuesday.', 'urgent'),
      ],
    },
  ],

  barks: [
    {
      who: 'kulik',
      role: 'npc',
      calm: [
        'Sunday. Nobody pays a fine on a Sunday. Do they?',
        'I am guarding receipts. If somebody wants one, do I give it?',
        'Tea. One mug, one man. That is the correct number.',
        'It is very quiet. Is it meant to be?',
      ],
      suspicious: ['Was that a gull? It was a gull.', 'Did something hum? The river hummed.', 'Is that post new? No. It is a post.'],
      alarmed: ['My mug! It has my mug!', 'That is army tea! It is in the inventory!', 'Bring that back! Please! It is the only one!'],
      afterwards: ['The bank is moving. Or I am. It is good tea.', 'Is this deserting? I am sitting down. You cannot desert sitting down.', 'There goes the lighter. It is getting smaller.'],
    },
    {
      who: 'merriman',
      role: 'npc',
      calm: ['Up periscope. Yes. Devon, still.', 'Log. Sprats for supper. As before.', 'Any signal? Is it verified? Then no.'],
      suspicious: ['A light. On a Sunday.', 'What is that man waving at?', 'Somebody has moved the river.'],
      alarmed: ['Down periscope.', 'Ten seconds. Nobody hum.', 'I do not believe we have been introduced.'],
      afterwards: ['Up periscope. Where is that bird?', 'Carry on.', 'Enter it as weather.'],
    },
    {
      who: 'skipper',
      role: 'npc',
      calm: ['She’s humming. That’ll be the galley.', 'Sprats. Five years. Poor devils.', 'Springs tonight. She’ll run hard when she turns.'],
      suspicious: ['Lights are busy.', 'That’s the guard boat, that is.', 'Something’s stirred them up.'],
      alarmed: ['Down she goes.', 'They’ve had a sniff of her.', 'That’s torn it.'],
      afterwards: ['Paper as far as Kingswear.', 'I’ve had mine back. Eleven pound four.', 'I’ll be hauling forms for a month.'],
    },
  ],

  debrief: {
    standard:
      'At about 21.36 the Kommandatura’s records lighter was struck by a torpedo and went up, and later came down, over an area of two square miles. Nobody was aboard. Private Kulik was found at the Lower Ferry in a dinghy, finishing his tea. Every fine in Dartmouth since 1963 is on the beach, and nobody can say whose is whose. The submarine was never here. There is a receipt.',
    compromised:
      'The lighter was towed to Plymouth at first light with every fine in Dartmouth aboard, and is being added up. The submarine went home, or as near to it as she goes. Her captain regrets the inconvenience and has entered the operative in his log as “a sound pilot, unlucky with lamps”. Mrs Pascoe owes four hundred and six pounds.',
    alt: [
      { when: 'Added when no light ever found her.', text: 'No light found her, in or out. The guard boats report forty-one gulls on forty posts and have been asked to count again.' },
      { when: 'Compromised when she was still inside at the end of the ebb.', text: 'She lies upright on the mud off Warfleet under a tarpaulin marked BOAT, PRIVATE. Eleven soldiers have leaned on her. She floats on Tuesday.' },
    ],
  },
  lost: 'The operation was lost. The operative was not. Nothing is filed: there is no Section to file it. She has waited since 1962, and will come in again whenever a gull is free.',

  intercept: {
    id: 'm9.intercept',
    heading: 'KOMMANDATURA, NIGHT DESK. Sunday 25 June. Telephone log.',
    body: [
      '21.36 Lower Ferry reports a loud noise and then a quantity of stationery.',
      '21.38 Finance Section informed. Finance Section asks for it in writing. Informed that it is all in writing, and is coming down.',
      '21.41 Guard boat reports a post, moving. Asked to describe it. “There is a gull on it.” Told to stop reporting posts.',
      '21.52 Castle reports forty posts, with gulls. Forty-one. Told to go to bed.',
    ],
    footnote: 'Minute by the Adjutant: Cause of loss: “damp”. The Colonel has seen his own fine, for whistling. He has kept it.',
    alt: [
      {
        when: 'The lighter was not sunk.',
        body: ['21.30 Castle reports a stick, in the sea, going somewhere.', '21.34 Guard boat reports the same stick.', '21.40 Finance lighter: all correct. One watchman, one mug.', '05.10 Lighter under tow for Plymouth.'],
        footnote: 'Minute by the Adjutant: No more sticks.',
      },
    ],
  },

  committee: [
    { when: 'Always.', text: 'There is no Committee. It has nevertheless received eleven letters about the paper, and has filed them, there being now a good deal of room.' },
    { when: 'The lighter went up.', text: 'It is noted that the operative’s own fine, for loitering on a flagpole, was in the lighter. It is noted that this did not influence anybody.' },
    { when: 'No light ever found her.', text: 'A submarine was taken in and out of a garrisoned harbour behind a gull. The late Committee would have asked who authorised the gull.' },
    { when: 'She was found.', text: 'A post was seen to move. In future posts are to be kept still, or sat on.' },
    // (firstweek) How this pilot took her past the lights: one of the two, by which was done more; and the beach, if there was one.
    { when: 'She was sat on past the lights.', text: 'The pilot was illuminated repeatedly and did not look round. It is the posture expected of furniture.' },
    { when: 'She was called to a stop for the lights.', text: 'A gull was heard to call, and a post was seen to stop. The two entries are on different pages, and will stay there.' },
    { when: 'She was taken to a beach.', text: 'She was shown a beach. She has been shown one before, and prefers the other.' },
  ],

  personnel: [
    { id: 'm9.post', kind: 'citation', title: 'A Gull On A Post', text: 'Took a submarine in and out of the Dart and was reported, throughout, as furniture.', when: 'No light found her, in or out.' },
    { id: 'm9.pilot', kind: 'citation', title: 'Local Knowledge', text: 'Never once put her in shoal water. Section G’s own launch cannot say as much.', when: 'She never had to stop for shoal water.' },
    { id: 'm9.tea', kind: 'citation', title: 'With His Tea', text: 'Put a man ashore from a munitions target without spilling his tea.', when: 'The watchman got off, and the lighter sunk.' },
    { id: 'm9.time', kind: 'citation', title: 'On The Tide', text: 'In on the flood and out on the ebb, with some of each to spare.', when: 'Out within four and a half minutes of the shot.' },
    { id: 'm9.lamps', kind: 'citation', title: 'Sat Through It', text: 'Was looked at by the whole harbour, repeatedly, and did not get up.', when: 'Eight lights went over a gull on a post.' },
    { id: 'm9.beach', kind: 'reprimand', title: 'That Is A Beach', text: 'Conducted one of Her Majesty’s submarines at a beach, three times.', when: 'She stopped for shoal water three times or more.' },
    { id: 'm9.stick', kind: 'reprimand', title: 'A Stick, Going Somewhere', text: 'Allowed a periscope to be seen going about by itself.', when: 'Found by a light twice or more.' },
  ],

  sectionOrders: 'Part II Orders, 26.6.67. Pte Kulik: to be charged for one mug (withdrawn: mug produced). Finance Section: to be reconstituted, from the beach. Volunteers: nil. District Return: thirty-first of thirty-one.',
  borovskyFile: 'In Odessa there is a postcard on the wall of a submarine. Borovsky says he never saw one. He says it in a way that makes his mother look at him.',
  pot: 'A receipt: “One pilot, gull. Pilotage, in and out. One tin sprats, 1962. Merriman, Lt Cdr.” The tin. Nobody has opened it.',
  mothersNote: 'Piloted a submarine, twice, sitting down. Adequate. I have the receipt.',
  garrisonNote: 'Night desk: “Post, moving, with gull.” Struck out. “Gull, with post.” Struck out. “Nothing to report.”',
  signs: 'D.M.Y.',
};
