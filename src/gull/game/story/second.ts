/**
 * The second sittings (agent sitting, D174): a file that has been closed can be sat again, and the garrison has read
 * the report of the first. Only the words that differ are here; the rest is the file's own (m1.ts). What changes in
 * play is in the mission (`Mission.sitting`). Same rules as every line in this folder.
 */
import { aloud, aside, say, type FileId, type SecondSitting } from './types';

const M1_SECOND: SecondSitting = {
  blurb: 'Saturday again. A saucer on the tea, a mug on the dispatch, and a carbon.',
  brief:
    'Saturday is to be held again. The garrison has read the report of the first one and adopted its recommendations. The tea has a saucer on it. The dispatch has a mug on it. Corporal Dunayev is on duty. The courier keeps a carbon beside him at lunch. The tank has found its range.\n\nWe want both papers. They will all come to a noise, and they cannot come to two.',
  orders: ['Secure lunch from Mrs Pascoe.', 'Take the dispatch and the carbon.', 'Deliver both to the Dorothy May.'],
  dossier:
    'Operative SCRUMPY,\n\n' +
    'Private Borovsky’s report of the first sitting made one recommendation: fewer gulls. Lt Voronova returned it as not within the garrison’s power, and he made four more. All four were adopted.\n\n' +
    'One: a saucer on the sentry’s tea. Two: a mug on the dispatch, which cannot now be lifted without a clatter. Three: a corporal at the foot of the lane, who counts. Four: a carbon of everything, kept by the courier, who signs for it.\n\n' +
    'The clerk on the Embankment now lunches indoors. He has not said why. That leaves Mrs Pascoe, whose voice will bring every soldier on the cove. So will the courier’s, if anything should happen to his carbon.\n\n' +
    'A paper with a carbon has not been stolen, merely borrowed. Take both. You have one beak, so that is two journeys, or one journey and a quiet roof.\n\n' +
    'Tank 217 fired wide last time. It has since been shown how not to.\n\n' +
    'The courier is back at half past one, as before. Nobody recommended that he hurry.',
  objectives: [
    { id: 'scout', text: 'Optional: scout the sentry, or the corporal', optional: true },
    { id: 'lunch', text: 'Lunch: the pasty on Mrs Pascoe’s sill, eaten or stashed at the nest' },
    { id: 'dispatch', text: 'Take the dispatch from the table. There is a mug on it' },
    { id: 'carbon', text: 'Take the carbon from beside the courier, up the lane' },
    { id: 'deliver', text: 'Deliver both papers to the lobster pot on the Dorothy May' },
  ],
  toasts: {
    // (the lead, C-19) The noise is named while one is still to be had (Mission1.waitKey).
    planWaitPasty: 'The table is being watched. Wait for both backs, or take the pasty off Mrs Pascoe’s sill: they come to her shout.',
    planWaitCarbon: 'The table is being watched. Wait for both backs, or take the carbon from beside the courier: they come to his shout.',
    planWait: 'The table is being watched. Wait for both backs.',
    planSeen: 'One of them is watching you, not the table. Wait until he looks away.',
    // Not on a perch: where to wait (the marker goes there: Mission1.dispatchMark).
    planUp: 'They are looking this way. {flap} off, and {land} at the marker: the gutter, above the table.',
    planUpAir: 'They are looking this way. Hold {land} at the marker: the gutter, above the table.',
    // Seen, with a man on the way: the marker is the fort's wall.
    planFlee: 'They have seen you. {flap} off, and away over the roofs to the marker.',
    planFleeAir: 'Fly. They have seen you. Over the roofs, to the marker, and stay out of reach.',
    // Out of his sight, with nobody back on his round yet: the same marker.
    planLost: 'They are searching. {flap} off, and {land} at the marker: the fort’s wall. Wait there.',
    planLostAir: 'They are searching. Hold {land} at the marker, the fort’s wall, and wait there.',
    planSearch: 'They are searching. Wait here until they go back to their rounds.',
    planSoon: 'Both backs are turned. Wait until they are further off.',
    planLate: 'One of them is about to look back. Wait for the next round.',
    // Both looking away, and one near enough to hear the mug: it can be done, and it will be heard.
    planLoud: 'Both backs are turned, but they will hear the mug. {flap} off, {land} on the table, {interact} twice, and go.',
    planLoudAir: 'Both backs are turned, but they will hear the mug. {land} on the table, {interact} twice, and go.',
    planGo: 'Nobody is in earshot. {flap} off, {land} on the table, {interact} twice: the mug, then the dispatch.',
    planGoAir: 'Nobody is in earshot. {land} on the table, {interact} twice: the mug, then the dispatch.',
    // (play10, B-23) A paper out of the beak and lying somewhere, once nobody is after the gull; and the long ways back.
    stray: 'The %thing% is lying at the marker. {flap} off, {land} beside it, then {interact}.',
    strayAir: 'The %thing% is lying at the marker. Hold {land} beside it, then {interact}.',
    strayEyed: 'One of them is looking at the %thing%. {flap} off, and {land} at the marker: the fort’s wall.',
    strayEyedAir: 'One of them is looking at the %thing%. Hold {land} at the marker, the fort’s wall, and wait there.',
    strayEyedWait: 'One of them is looking at the %thing%. Wait until he looks away.',
    wayDispatch: 'The dispatch is still on its table. {flap} off, and back to the cove, at the marker.',
    wayDispatchAir: 'The dispatch is still on its table. Back to the cove: fly to the marker.',
    wayCarbon: 'The carbon is still beside the courier. {flap} off, and {land} at the marker, up the lane.',
    wayCarbonAir: 'The carbon is still beside the courier. Hold {land} at the marker, up the lane.',
    wayLunch: 'Both papers are in. Lunch is still an order. {flap} off, and {land} at the marker: Mrs Pascoe’s sill.',
    wayLunchAir: 'Both papers are in. Lunch is still an order. Hold {land} at the marker: Mrs Pascoe’s sill.',
  },
  radio: [
    {
      id: 'm1.second.start',
      when: 'The player takes control on the nest: no lessons, every order open.',
      lines: [
        say('mother', 'Afternoon, Scrumpy. Saturday again. They have read the report, so expect to find it in force.'),
        say('mother', 'Two men on that table now, and a mug on the dispatch. It will clatter. Have them elsewhere when it does.'),
      ],
    },
    {
      id: 'm1.second.noise',
      when: 'First within 100 m of the courier’s table.',
      lines: [say('mother', 'They come to a noise, all of them. Mrs Pascoe makes one over a pasty. The courier would make one over his carbon.')],
    },
    { id: 'm1.second.tagged', when: 'The sentry tagged.', lines: [say('mother', 'Private Borovsky, the same round as before. It is the only part of the report he did not write.')] },
    { id: 'm1.second.tagged_corporal', when: 'The corporal tagged.', lines: [say('mother', 'Corporal Dunayev. Table, river, roofs, pump. He counts as he goes, and he does not lose count.')] },
    { id: 'm1.second.gutter', when: 'Perched on the Custom House gutter.', lines: [say('mother', 'Still a lovely spot. It was in the report, but nobody could find a form for a gutter.')] },
    { id: 'm1.second.lamp', when: 'Perched on the quay lamp.', lines: [say('mother', 'That is the saucer. Recommendation one. He is rather proud of it.')] },
    { id: 'm1.second.lid', when: 'A drop lands on the saucer over Borovsky’s tea.', lines: [say('mother', 'On the saucer. The tea is unharmed, and so is his round. It will have to be the tunic, or something louder.')] },
    { id: 'm1.second.tunic', when: 'Borovsky leaves for the pump after a hit on his tunic.', lines: [say('mother', 'Direct hit. He’s gone to the pump to scrub. That is one of them. The corporal is still counting.', 'urgent')] },
    { id: 'm1.second.sugar', when: 'The sugar gone from the field kitchen: at his next sip Borovsky goes up the lane to complain.', lines: [say('mother', 'No sugar, and he has gone to say so. That is one of them. The corporal does not take sugar.', 'urgent')] },
    { id: 'm1.second.clear', when: 'Somebody shouts, and both soldiers go: nobody within earshot of the table, the dispatch still on it.', lines: [say('mother', 'They have both gone to see. Nobody is in earshot of that table. Mug first, then the dispatch.', 'urgent'), say('mother', 'Both up the lane, and nobody at the table. A carbon can be put down on a roof for a minute, Scrumpy. Section G has no rule.', 'urgent')] },
    { id: 'm1.second.pasty', when: 'The pasty is in the beak.', lines: [say('mother', 'The pasty. They will all be there directly, which is to say not at the table. Eat it on the way.')] },
    { id: 'm1.second.lunch_done', when: 'Lunch secured, a paper still to deliver.', lines: [say('mother', 'Morale restored. Now, the papers.')] },
    { id: 'm1.second.got_dispatch', when: 'The dispatch is in the beak.', lines: [say('mother', 'That is the dispatch. The pot, on the Dorothy May. Mind the tank. It is no longer firing wide.')] },
    { id: 'm1.second.got_carbon', when: 'The carbon is in the beak.', lines: [say('mother', 'That is the carbon, and that was the courier. The pot, Scrumpy, and keep a roof between you and the tank.')] },
    { id: 'm1.second.one_in', when: 'The first of the two papers delivered: the first line when the carbon is still to come, the second when the dispatch is.', lines: [say('mother', 'One of two. The carbon is at lunch with the courier, up the lane. He will not leave without it.'), say('mother', 'One of two. The dispatch is still on that table, still under its mug.')] },
    { id: 'm1.second.mackerel', when: 'As m1.mackerel: the friend’s hand, and the gull taking the fish.', lines: [say('mother', 'The friend, as before. The mackerel, as before. Nobody recommended anything about him.'), say('mother', 'Two papers, one mackerel. He does not haggle.', 'flavour')] },
    { id: 'm1.second.complete', when: 'Both papers delivered, lunch done, and the friend has been.', lines: [say('mother', 'Both copies, and lunch. They have nothing left to take a copy from. Come home, Scrumpy.')] },
    { id: 'm1.second.courier_recalled', when: 'The ladder tops out: the courier is sent for.', lines: [say('mother', 'They have sent for the courier. The table first, then his carbon. What he finds goes in his satchel.', 'urgent')] },
    { id: 'm1.second.courier_bill', when: 'Two minutes before the courier is due, either paper still where he left it.', lines: [say('mother', 'The courier has asked for his bill. Two minutes, Scrumpy, and he collects whatever is left.', 'urgent')] },
    { id: 'm1.second.courier_back', when: 'The courier finds the table bare and goes back up the lane for his carbon.', lines: [say('mother', 'No dispatch, so he has gone back for the carbon. Be there before him.', 'urgent')] },
    { id: 'm1.second.compromised', when: 'The courier puts a paper in his satchel: Compromised.', lines: [say('mother', 'He has a copy, and one copy is all they need. Come home, Scrumpy. We shall hold Saturday again.')] },
  ],
  // The lessons, and what is no longer so.
  silent: ['m1.takeoff', 'm1.perch_hint', 'm1.own_way', 'm1.perched', 'm1.scout_now', 'm1.corporal'],
  barks: {
    borovsky: { baker: ['One pasty. Was it a GULL, madam?'], courier: ['You SIGNED for it?'], lid: ['It has a SAUCER now. I recommended the saucer.'] },
    dunayev: { baker: ['Describe the pasty.'], courier: ['Statement. In duplicate. Yes. I KNOW.'] },
    utkin: { carbon: ['My carbon! I signed for the CARBON!'], again: ['The table is bare! My CARBON!'] },
  },
  debrief: {
    standard:
      'DEBRIEF. The dispatch and its carbon agree on every point, which the Committee finds more suspicious than if they had not. Neither says anything we did not know on the first Saturday. That was not the purpose. The garrison now believes that a paper can be taken from under a mug, a corporal and a lunch, and has begun to guard the mug. The friend sent one mackerel for two papers. Section G considers the rate fair.',
    compromised:
      'DEBRIEF. The courier finished his lunch, collected what he could still find, and signed for it. One copy is as good as two, which is what a carbon is for. The four recommendations are to be adopted throughout the District on the strength of this afternoon. Section G notes that Saturday can be held again. It generally is.',
    alt: [
      {
        when: 'Compromised because the alarm topped out and the courier was sent for.',
        text: 'DEBRIEF. The garrison sent for the courier, and the courier came at a run, first to the table and then to his carbon. He has at least one of them, and one is all he needs. Section G had asked for a noise. It had in mind one or two. Mother has asked the Committee for another Saturday.',
      },
    ],
  },
  intercept: {
    id: 'm1.second.intercept',
    heading: 'KOMMANDATURA DARTMOUTH · INCIDENT REPORT (SECOND) · Pte G. Borovsky · 3.6.67',
    body: [
      '13.20 All recommendations in force. Saucer on tea. Mug on dispatch. Corporal on lane.',
      '13.29 Mug present. Dispatch absent.',
      '13.30 Courier referred us to the carbon.',
      '13.31 Carbon absent.',
      '13.34 Corporal Dunayev asked for this report in duplicate. I did not know what to say to him.',
      'RECOMMENDATION: Fewer papers.',
    ],
    footnote: 'Minute by Lt Voronova: This is the only copy. I am keeping it in my hand. See me.',
    alt: [
      {
        when: 'Compromised: the courier collected what was left.',
        body: ['13.30 Courier collected his papers, as found, and signed for them. In ink.', '13.31 Gulls present (several). Counted by Corporal Dunayev. He says nine.', 'RECOMMENDATION: A saucer for every man.'],
        footnote: 'Minute by Lt Voronova: Approved. Forty saucers. See me about the ninth gull.',
      },
    ],
  },
  committee: [
    { when: 'Always.', text: 'The Committee notes the recovery of one (1) dispatch, for the second time, and one (1) carbon of it, for the first.' },
    { when: 'A drop on the saucer.', text: 'The saucer is reported undamaged. The Committee has asked where the garrison obtained it.' },
    { when: 'Both papers in the pot before the courier asked for his bill.', text: 'Both papers were removed before the courier had finished his pudding. He was not told until he had.' },
  ],
  lost: 'The operation was lost. The operative was not. Nothing is filed, and Saturday can be held again.',
};

/** (sitting2) File 2 sat again: umbrellas, one pair of field glasses between two sentries, and the Order tied to the flag. */
const M2_SECOND: SecondSitting = {
  blurb: 'The Inspection again. The column has umbrellas, and somebody has been told to look up.',
  brief:
    'The Inspection is to be held again. No. 4 Section has been issued with umbrellas, and a strike on an umbrella is a strike on an umbrella. They go up when a sentry with field glasses sees the Wing. There is one pair, between two sentries. The Order is tied down. The launch leaves at 18.34.',
  orders: ['Tag the sentry with the field glasses.', 'Lose the glasses in the river, or come in behind him.', 'Lead the Wing over the column, umbrellas down.', 'Slip two hitches, and take the Order.'],
  dossier:
    'Operative SCRUMPY,\n\n' +
    'The Commandant has reported last time’s parade as weather. It is to be held again, with precautions against weather.\n\n' +
    'Three things have been learned. One: No. 4 Section has been issued with umbrellas, black, civilian pattern, from the lost property at Kingswear station. The band’s are strapped on. They have been drilled in it, and will drill as you arrive. Two: the umbrellas are called for by a sentry with field glasses. The garrison has one pair. Private Kulik looks north with it and Private Osipov looks south, turn and turn about, and between turns it is signed for at a table behind the stand. For as long as it takes one man to walk away and the other to arrive, the glasses are guarded by a book.\n\n' +
    'Three: Lieutenant Voronova has made the Order fast to the lectern with two hitches. She used the nearest rope. The nearest rope was the halyard of the garrison’s flag. I do not think anybody has told her.\n\n' +
    'You may come in from the end nobody is looking at. You may prefer that nobody looks at all. The river is ten yards from the table, and field glasses do not float.\n\n' +
    'The Marshal’s launch goes with the tide, at 18.34. The column will pass the stand four times before then. If the Order is still on that lectern when he leaves, it leaves with him.',
  objectives: [
    { id: 'scout', text: 'Find the sentry with the field glasses: tag him' },
    { id: 'glasses', text: 'See to it that nobody calls for umbrellas: take the field glasses from the table, and lose them in the river' },
    { id: 'strike', text: 'Lead the Wing over the column as it passes the stand, with no umbrellas up' },
    { id: 'document', text: 'Slip the two hitches, and take the Inspection Order' },
  ],
  toasts: {
    cueLive: 'COLUMN AT THE STAND · %s% s · pass %n% of %of%',
    cueDue: 'Column at the stand in %s% s · pass %n% of %of%',
    cueBrolly: 'COLUMN AT THE STAND · UMBRELLAS UP',
    scout: 'Keep {scout} on %who% until he is tagged. He is the one with the glasses.',
    // The glasses: where to wait for them, when to go, and what to do with them.
    pile: '{flap} off, and {land} at the marker: the mooring pile, behind the stand.',
    pileAir: 'Hold {land} at the marker: the mooring pile, behind the stand.',
    waitLooks: 'Wait. %who% has the glasses. When his turn is up he signs them in at that table.',
    waitTable: 'Wait. %who% has the glasses in his hand, and a book to sign.',
    waitNext: 'Wait. The next man is coming for the glasses.',
    take: 'The glasses are lying there. {flap} off, and {land} at the marker.',
    takeAir: 'The glasses are lying there. Hold {land} at the marker.',
    toRiver: 'Hold {flap} to take off. The glasses go in the river.',
    toRiverAir: 'Fly out over the river, to the marker, with the glasses.',
    letGo: '{interact} Let the glasses go. They do not float.',
    // The hitches.
    offRoof: 'The Order is under this roof. {flap} off over the river, and {land} at the marker, below it.',
    hold: 'Wait. Lt Voronova has her hand on the knots.',
    seen: 'Her hand is on the knots and her eye is on you. {flap} off, out of her sight.',
    held: 'Not under her hand',
    slip1: '{interact} Slip the first hitch',
    slip2: '{interact} Slip the second hitch',
    hitch: 'One hitch gone. One to go',
    // The strike, where it differs.
    strikeBrolly: 'Fly on along the road, and hold your drop. The umbrellas are up.',
    strikeWatched: 'Fly round to the %end% end, by the marker. %who% has the glasses on this one.',
  },
  radio: [
    {
      id: 'm2.second.start',
      when: 'The player takes control on the station roof: the column under the umbrella drill.',
      lines: [
        say('mother', 'Bomber lead, Mother. Yes. Umbrellas. The Wing can’t break what it can’t hit. Somebody has to call for them, though.'),
        say('mother', 'He’ll be a sentry, with field glasses. The garrison owns one pair. Find him, and hold {scout} on him.'),
      ],
    },
    {
      id: 'm2.second.tagged_sentry',
      when: 'Either sentry tagged.',
      lines: [
        say('mother', 'That’s one of the two. They share the glasses. Kulik looks north, Osipov looks south, and there is a book to sign in between.'),
        say('mother', 'The book is on a table behind the stand. So are the glasses, between turns. The mooring pile has a very good view of it.'),
      ],
    },
    { id: 'm2.second.got_glasses', when: 'The field glasses in the beak.', lines: [say('mother', 'You have the glasses. Out over the river with them, and open your beak.')] },
    {
      id: 'm2.second.glasses_gone',
      when: 'The glasses are in the river, or on a roof.',
      lines: [say('mother', 'Nobody on that Embankment can tell you from a cloud now. The Wing is on the hotel roof. Signal them from there.')],
    },
    {
      id: 'm2.second.umbrellas',
      when: 'The umbrellas are called for, the first time.',
      lines: [say('mother', 'He had you in the glasses. Under umbrellas it doesn’t count. They come down when he loses sight of you. Try the other end.', 'urgent')],
    },
    {
      id: 'm2.second.covered',
      when: 'A pass of the Wing that landed on open umbrellas.',
      lines: [say('mother', 'All on umbrellas. Hold your drop until they are furled. The Wing is coming round.')],
    },
    {
      id: 'm2.second.broken',
      when: 'The formation breaks in front of the stand.',
      lines: [say('mother', 'Formation broken, and she’s off. Two hitches on the Order, Scrumpy, {interact} for each. She won’t be long.', 'urgent'), say('wimbush', 'Umbrellas, dear. I had one once. It turned.', 'flavour')],
    },
    {
      id: 'm2.second.flag',
      when: 'The second hitch slipped: the Order comes away, and the garrison’s flag comes down.',
      lines: [say('mother', 'She tied it to their flag. It’s coming down, and they are all saluting it. Go. The Dorothy May.', 'urgent')],
    },
    {
      id: 'm2.second.again',
      when: 'Voronova is back at the lectern with the Order still on it.',
      lines: [say('mother', 'She’s back, and tying it up again. We shall want the parade broken once more. The Wing is on its roof, loaded.')],
    },
    { id: 'm2.second.marshal_seen', when: 'As m2.marshal_seen.', lines: [aside('mother', 'The Marshal has come back to see the end of it. He was offered an umbrella. He said he would rather not miss anything.')] },
    { id: 'm2.second.section', when: 'As m2.section.', lines: [aside('mother', 'No. 4 Section again. The umbrellas are from the lost property at Kingswear. Two of them are Mr Widger’s.')] },
    { id: 'm2.second.borovsky', when: 'As m2.borovsky.', lines: [aside('mother', 'Private Borovsky has his mop. He was offered an umbrella as well. He said it was a little late for him.')] },
    { id: 'm2.second.clerk', when: 'As m2.clerk.', lines: [aside('mother', 'Mr Widger is in the crowd. He has seen his umbrella. He is writing down which.')] },
    {
      id: 'm2.second.delivered',
      when: 'The Order aboard.',
      lines: [say('mother', 'The Order is aboard. They have run their flag up again. It is upside down. Nobody likes to say. Come home, Bomber lead.')],
    },
    {
      id: 'm2.second.home',
      when: 'As m2.home.',
      lines: [say('nelson', 'Second fleet action. Same enemy. More hats.'), say('wimbush', 'I aimed for the gaps, dear.'), say('padre', 'It falleth on the just and on the unjust. Chiefly on No. 4 Section.')],
    },
    {
      id: 'm2.second.compromised',
      when: 'The launch leaves with the Order.',
      lines: [say('mother', 'The launch has gone, Scrumpy, and the Order with it, under the Marshal’s arm. The tide was punctual. Come home.', 'urgent')],
    },
    {
      id: 'm2.second.indoors',
      when: 'The top of the ladder with the Order not yet taken: Voronova takes it indoors.',
      lines: [say('mother', 'She has cut the rope and taken the Order indoors under her arm. Break off, Bomber lead. Mind the flag.', 'urgent')],
    },
  ],
  // What was only true of the first: the lectern as she left it, the banner, the samovar.
  // (And where the Order goes, which the flag's own line says.)
  silent: ['m2.got_order', 'm2.tagged_voronova', 'm2.banner_seen', 'm2.banner_down', 'm2.samovar'],
  barks: {
    kulik: {
      umbrellas: ['Gulls! Umbrellas! UMBRELLAS!', 'Umbrellas! It’s them! I think it’s them!'],
      missing: ['The book is here. The glasses… are signed for. By nobody.'],
    },
    osipov: {
      umbrellas: ['My arc. Regrettably. UMBRELLAS!', 'Umbrellas up! By the drill!'],
      missing: ['One book. No glasses. I will not be signing that.'],
    },
    voronova: {
      again: ['Who untied this? Two hitches. Again. With a third in spirit.'],
      flag: ['The flag. …Everybody. The FLAG.'],
      untied: ['Who tied this to the flag? …I tied this to the flag.'],
    },
    garrison: { dry: ['Dry!', 'Dry as a file, comrades!', 'It works! It actually works!'] },
  },
  debrief: {
    standard:
      'DEBRIEF. The Inspection has now been held twice and finished neither time. The Order was made fast to the garrison’s own flag, which came down to a general salute. The Marshal held his the longest. Twelve umbrellas have been returned to the lost property at Kingswear, where nobody will admit to them. The Adjutant has asked for a second pair of field glasses. She has been sent a form, and will need glasses to read it.',
    compromised:
      'DEBRIEF. The launch left at 18.34 with the Marshal, the Order and the tide. It is the first thing in Dartmouth to have left on time since March. The Order was handed up to him with the rope still on it. The umbrellas were reported a complete success, and the garrison is to be issued with galoshes.',
  },
  intercept: {
    id: 'm2.second.intercept',
    heading: 'KOMMANDATURA · OFFICE OF THE ADJUTANT · THE INSPECTION, SECOND HOLDING · RECORD',
    body: [
      '18.30 Umbrella drill, by numbers. Satisfactory. The bass drum stayed dry.',
      'Field glasses, one pair: signed for throughout. On at least one occasion, by a man who had them.',
      'The column was broken in front of the Marshal. Umbrellas: furled, by the drill. It was not raining.',
      'The flag of the garrison came down. All ranks saluted, including me. It took six seconds.',
      'When we had finished saluting there was no Order. I had tied it to the flag. I record that myself, before anyone else does. Lt I. P. Voronova',
    ],
    footnote: 'In the Marshal’s hand: Best thing I have seen since 1945. Do it again. No. Do not.',
    alt: [
      {
        when: 'The file was lost.',
        body: [
          '18.30 Umbrella drill, by numbers. Satisfactory. The bass drum stayed dry.',
          'Gulls: present. I have written gulls. I have not written wind.',
          '18.34 The Marshal’s launch left on the tide.',
          'The Inspection Order was in my hand throughout, or tied to something I could see.',
          'The hitches were my own idea. I record that they held. Lt I. P. Voronova',
        ],
        footnote: 'In the Colonel’s hand: The umbrellas were MY idea.',
      },
    ],
  },
  committee: [
    { when: 'Always.', text: 'The Committee is asked to replace twelve umbrellas. It replies that they were not lost by the Section, but found by it.' },
    { when: 'The glasses went in the river.', text: 'One pair of field glasses has been lost in tidal waters. The Committee asks for a receipt from the tidal waters.' },
    { when: 'The umbrellas were never called for.', text: 'The umbrellas were not called for once. The Committee commends an operative who leaves things as he finds them.' },
  ],
  lost: 'The operation was lost. The operative was not. Nothing is filed, and there is another tide tomorrow.',
};

/** File 3 sat again: the ebb held a second time, with nobody counting gulls and the shiny things collected in. */
const M3_SECOND: SecondSitting = {
  blurb: 'The ebb again. Nobody counts gulls, and the list has a start.',
  brief:
    'Operation OTLIV is to be held again, with the tide’s co-operation. The Adjutant has read the report. Private Osipov is forbidden to count gulls. The first three boats were searched before lunch. Private Borovsky must now write down whatever he catches. The sardine-tin lid has been issued to the photographer, to light the Colonel.\n\nThe tin is back in the pot. Osipov still looks at anything that shines.',
  orders: ['Get Pte Osipov’s eyes off the pot.', 'Take the tin from the Dorothy May.', 'Bring it home to the nest before boat nine.'],
  dossier:
    'Operative SCRUMPY,\n\n' +
    'The ebb is to be held again. The report of the first found that thirty-one premises were searched, that nothing was found, and that a gull went home with something. Lt Voronova has underlined the gull.\n\n' +
    'Her measures are four. Private Osipov, who stands by the Dorothy May with his eyes on her pot, is not to count gulls, whatever they call him. The first three boats on the list were done before lunch, so the party begins at boat four. Private Borovsky, who let a gull out of his net, is to enter every gull he nets in a book. And loose articles liable to shine have been collected from the Embankment.\n\n' +
    'There was one such article: the lid of a sardine tin. The photographer has it on the bollard by the station’s jetty, where it puts a little light under the Colonel’s chin. He looks up from it only to wind on.\n\n' +
    'Sergeant Sorokin is on the tower. What he sees shining on a roof, he sends Osipov to look at, as before. Nobody has thought to forbid it. The list, and the net on the hotel roof, would each move Osipov too.\n\n' +
    'The skipper has put the tin back where it was. He says it is where it lives.',
  objectives: [
    { id: 'osipov', text: 'Get Pte Osipov’s eyes off the Dorothy May’s pot: something shiny on a roof will do it' },
    { id: 'boat', text: 'Land on the Dorothy May while he is away' },
    { id: 'dull', text: 'Take the shine off the tin, under the Embankment wall' },
  ],
  toasts: {
    // Nothing done yet: the marker is the lid.
    shineFetch: 'Osipov has the pot in his eye, and no longer counts gulls. The lid at the marker shines: fetch it.',
    shineCarry: 'He is sent to anything that shines. Fly the lid to the station’s roof, at the marker.',
    shineDrop: '{interact} Let the lid go, on the station’s roof',
    // The lid lies where the glass will come on it: the marker is the ledge under the Embankment wall.
    shineAway: 'The lid is out. {flap} off, and {land} at the marker, under the wall: he will be sent to look at it.',
    shineAwayAir: 'The lid is out. Hold {land} at the marker, under the wall: he will be sent to look at it.',
    shineWait: 'Wait here. The glass will find the lid, and Osipov is sent to look at it.',
    // Osipov is away; the glass is on the Boat Float.
    awayWait: 'Osipov is away, but the glass is on the Boat Float. Wait for it to move on.',
    awayAir: 'Osipov is away, but the glass is on the Boat Float. Keep flying: he cannot read a leg in flight.',
    awayGo: 'Nobody has the pot in his eye. {flap} off, and {land} on the Dorothy May’s wheelhouse.',
    awayGoAir: 'Nobody has the pot in his eye. {land} on the Dorothy May’s wheelhouse.',
    lidSoon: 'Wait here. The skipper is lifting the lid.',
    lidUp: 'The lid is up: get beak-close to the pot and {interact}.',
    // (ninth, Z-11) The tin has been polished: under the wall with it before the nest.
    dullOff: 'The tin has been polished, and shows for miles. {flap} off, and {land} at the marker, under the Embankment wall.',
    dullAir: 'The tin has been polished, and shows for miles. Hold {land} at the marker, under the Embankment wall.',
    dullRub: '{interact} Rub the tin on the weed',
    dullWait: 'Wait here. The shine is coming off on the weed.',
    dullHome: 'The tin is dull, and the glass goes over it. {flap} off, and up over the roofs to the nest.',
    dullUp: 'Fly up over the roofs, to the marker. The nest is behind the parapet of the bank.',
    dullHomeAir: 'The tin is dull, and the glass goes over it. Hold {land} at the marker: the nest.',
    seenHere: 'Osipov has the pot in his eye, so the lid stays down. {flap} off, before the glass comes round.',
  },
  radio: [
    {
      id: 'm3.second.start',
      when: 'The player takes control on the nest: no lessons, every order open.',
      lines: [
        say('mother', 'Afternoon, Scrumpy. The same ebb, the same tin. They began before lunch, so they are at boat four.'),
        say('mother', 'Osipov is by the Dorothy May, and may not count gulls. He may still be sent to look at something shiny. Find him something.'),
      ],
    },
    { id: 'm3.second.sorokin', when: 'Sixteen seconds in.', lines: [say('mother', 'Sergeant Sorokin is back on the tower, reading legs. Yours still has eleven pounds four shillings on it.')] },
    { id: 'm3.second.osipov', when: 'Beside the Dorothy May a while with Osipov’s eyes on her pot.', lines: [say('mother', 'He won’t count for you, Scrumpy. It’s in writing. Something that shines, on a roof, and he’ll be sent.')] },
    { id: 'm3.second.no_count', when: 'The long call given in Osipov’s hearing, the first time.', lines: [say('mother', 'He heard you. He isn’t allowed to. It’ll have to be something that shines.')] },
    { id: 'm3.second.got_lid', when: 'The lid is in the beak.', lines: [say('mother', 'That is the Colonel’s chin gone dark. Up on the station’s roof with it, where the tower can see.')] },
    {
      id: 'm3.second.glint',
      when: 'The lid holds Sorokin’s glass, and Osipov is sent.',
      lines: [say('mother', 'He has it in his glass, and Osipov is sent for. Half a minute, Scrumpy, and nobody at that pot.', 'urgent')],
    },
    {
      id: 'm3.second.boots',
      when: 'As m3.boots: near the Colonel, or two and a half minutes in.',
      lines: [
        aloud('filin', 'Comrade Colonel. The mud at boat seven is where it was.'),
        aloud('grushkov', 'Ankle boots! To change them would look like doubt! And smile, Starshina!'),
        aside('mother', 'They have changed the list, the sentry and the lighting. They have not changed the boots.'),
      ],
    },
    {
      id: 'm3.second.borovsky_net',
      when: 'Borovsky nets the gull (once): held for three seconds, entered in the book, and let go.',
      lines: [
        aloud('borovsky', '…You. I have to write it down this time.'),
        aloud('borovsky', 'Gull. One. Escaped. I am sorry. It asks for the time as well.'),
        say('mother', 'He let you go, and he has entered it. That is one boat fewer on their list. He did apologise.'),
      ],
    },
    { id: 'm3.second.boat', when: 'Landed on the Dorothy May.', lines: [aloud('skipper', 'Afternoon. Same again?'), say('mother', 'He put it back himself. He says that’s where it lives.')] },
    {
      id: 'm3.second.polished',
      when: 'The tin is in the beak: it has been polished (ninth, Z-11).',
      lines: [say('mother', 'They polished it, Scrumpy. For the shelf. Not to the nest like that: under the wall with it, and find some weed.')],
    },
    {
      id: 'm3.second.dull',
      when: 'The shine is off the tin, on the ledge under the wall (ninth, Z-11).',
      lines: [say('mother', 'That is more like ours. The Sergeant’s glass will go straight over it. Home.')],
    },
    {
      id: 'm3.second.taken',
      when: 'The search party reaches boat nine (always), as m3.taken.',
      lines: [
        aloud('dunayev', 'Boat nine. Crab pots, four. Persons, one, the same.'),
        aloud('skipper', 'I’ve the flask ready. Mind that soft bit. You’re in it.'),
        say('mother', 'Mr Tozer is going up with them again. Asked if he would stay aboard, he said he’d said.'),
        say('mother', 'He won’t leave her, and they won’t leave him. Bring the tin home.'),
      ],
    },
    {
      id: 'm3.second.home',
      when: 'The tin is at the nest.',
      lines: [say('mother', 'Received. Again.'), say('mother', 'They’ve typed the list afresh, on their own machine. They kept my spelling. I find I mind that more.')],
    },
    {
      id: 'm3.second.compromised',
      when: 'The party reaches boat nine with the tin still aboard, or Lockdown.',
      lines: [say('mother', 'They have the tin. They had the receipt made out already. Come home, Scrumpy.', 'urgent'), say('mother', 'There are two ebbs a day. We shall ask for another.')],
    },
  ],
  // (ninth, Z-11) "Home, the nest" and "behind the bank's roof" are the first sitting's way home, not this one's.
  silent: ['m3.tagged', 'm3.got_tin', 'm3.glinted'],
  barks: {
    osipov: { count: ['I heard. I am not to count them. It is in writing.', 'Gulls. A number of them. I have not said which.'] },
    skipper: { watched: ['He’s not counting today, my handsome. Find him something else.'] },
  },
  debrief: {
    standard:
      'DEBRIEF. The tin has come home for the second time, and will have to stop going back. The garrison now believes that a man forbidden to count gulls can still be sent to look at a sardine tin, and has begun to list what may be looked at. The list was thirty-one premises long when we last saw it. The photograph of the Colonel came out dark below the nose. He has asked for it to be described as resolute.',
    compromised:
      'DEBRIEF. The tin went up to the College, where a shelf had been cleared for it. The Adjutant has read every dispatch in it and has underlined the gull. Mr Tozer walked up with them and was given his own chair. Section G has no complaint about the tide, which did its part. Another has been requested.',
  },
  intercept: {
    id: 'm3.second.intercept',
    heading: 'KOMMANDATURA DARTMOUTH · OPERATION OTLIV · RETURN, SECOND SITTING',
    body: [
      'Premises searched: 31. Begun before lunch, as directed.',
      'Subversive material recovered: nil.',
      'Gulls counted: nil, as directed. Gulls present: not nil.',
      'Losses: 1 lid, sardine tin, on charge to the photographer.',
      'Pte Osipov left his post to look at something shining, as directed. By the time he was back, nothing was.',
      'Assessment: a complete success, and better lit than it looks. Col. A. I. Grushkov.',
    ],
    footnote: 'Minute by Lt Voronova: Every man did as he was directed. I should like to know who is directing them.',
    alt: [
      {
        when: 'The tin was taken.',
        body: [
          'Premises searched: 9, which was enough.',
          'Subversive material recovered: 1 tin (dispatches, 1965 to date). Receipt attached. Receipt was typed on Friday.',
          'Persons detained: 1 (fisherman, elderly, brought own flask, was given own chair).',
          'Assessment: a complete success. Col. A. I. Grushkov.',
        ],
        footnote: 'Minute by Lt Voronova: It smells of bait. I have read it twice.',
      },
    ],
  },
  committee: [
    { when: 'Always.', text: 'The Committee notes that the tin has been recovered from the enemy’s attention twice, and asks whether it might be kept somewhere else.' },
    { when: 'The lid was used.', text: 'One sardine-tin lid was found on the station’s roof. The Committee regards it as returned to the open.' },
    { when: 'Borovsky netted the gull.', text: 'An entry has been made in a book concerning the operative. The entry is brief, and regrets itself.' },
  ],
  lost: 'The operation was lost. The operative was not. Nothing is filed, and there is another ebb.',
};

/**
 * (sitting5, D218) File 5 sat again. The form of the first exchange was not signed, so it is all to be done again; and
 * each side has learned one thing. Krull has had a coat cut for the dog, buttoned over the canister: it undoes itself, a
 * button at a time, as she eats. Kulik's net has been moved over the circle. And everybody aboard has been told about lunch.
 */
const M5_SECOND: SecondSitting = {
  blurb: 'The first crossing again. The dog has a coat, the coat has two buttons, and Mrs Pascoe is baking.',
  brief:
    'The exchange is to be held again. Nobody signed for the first. Kapitänleutnant Krull has had a coat cut for his dog. It has two buttons, and the canister is under it.\n\nOne good lunch parts one button. The party has been told to look out for lunch, and Private Kulik’s net is now directly over the circle.',
  orders: ['Give Comrade Coco lunch, twice.', 'Set the wheel in the chalk circle and leave at once.', 'Take the film while the coat is open.', 'Bring it to the Dorothy May’s pot.'],
  dossier:
    'Operative SCRUMPY,\n\n' +
    'An exchange was made on the Higher Ferry, a wheel for a fisherman, and neither party signed for what it received. The Adjutant has found the space on the form. It is therefore all to be done again, properly. Mr Tozer has gone back aboard. He says he had nothing on. Mrs Wimbush has the wheel.\n\n' +
    'Three things have been learned from the first crossing. One: Kapitänleutnant Krull has put a coat on Comrade Coco. It is grey, it buttons at the chest, and the canister is under it. Two: the net has come down off the tower’s ladder, and Private Kulik now stands on the port paddle box, over the circle. He has stopped counting. He has two seconds and a half. Three: a gull carrying lunch is to be reported, and Kapitänleutnant Krull will pick the dog up if he sees one coming.\n\n' +
    'The coat was cut for her in April. She has crossed on this ferry a good deal since, and people are kind. I am advised by Mrs Pascoe, who has let out a waistband in her time, that one pasty will part one button. There are two buttons.\n\n' +
    'There is one pasty aboard. It is Mr Tozer’s lunch, and it has been put up on the starboard paddle box, where a dachshund cannot reach it. There is another on Mrs Pascoe’s sill, and when that goes there will be another. A crust will not do it. Set lunch down behind Krull’s back, and stand off.\n\n' +
    'At Borovsky’s gate Krull looks for his papers with both hands. I mention it.',
  objectives: [
    { id: 'coat', text: 'Undo Comrade Coco’s coat: two buttons, one pasty each' },
    { id: 'circle', text: 'Set the wheel in the chalk circle on the ferry, mid-river' },
    { id: 'film', text: 'Take the film from the open coat before the 07.05' },
  ],
  toasts: {
    // What to do next, on the feet and in the air: lunch, the wheel, the dog, the film.
    skipperPasty: '{flap} off, and {land} at the marker: Mr Tozer’s lunch, on the ferry’s starboard paddle box.',
    skipperPastyAir: 'Lunch first. Hold {land} at the marker: Mr Tozer’s lunch, on the ferry’s starboard paddle box.',
    sillPasty: '{flap} off, and {land} at the marker: a pasty, on Mrs Pascoe’s sill in Bayard’s Cove.',
    sillPastyAir: 'She wants another lunch. Hold {land} at the marker: a pasty, on Mrs Pascoe’s sill.',
    // A long way off: where in the harbour it is, before how to come down at it.
    skipperPastyFar: 'Fly to the ferry, at the marker. Mr Tozer’s lunch is on her starboard paddle box.',
    sillPastyFar: 'Fly down the river, past the Embankment, to Bayard’s Cove. Mrs Pascoe has a tray in.',
    feedFar: 'Fly back up the river with it. Krull and the dog are on the ferry.',
    feedFarAshore: 'Fly back up the river with it. Krull and the dog are ashore on the Kingswear side.',
    homeFar: 'Fly down the river to the Dorothy May. Low is best: the mist lies on the water.',
    loosePasty: '{flap} off, and {land} at the marker: the pasty is lying there.',
    loosePastyAir: 'Hold {land} at the marker: the pasty is lying there.',
    wheelNext: 'The wheel is next. {flap} off, and {land} at the marker: Mrs Wimbush’s roof.',
    wheelNextAir: 'The wheel is next. Hold {land} at the marker: Mrs Wimbush’s roof.',
    wheelHere: 'Hold {forward} to walk to the wheel, then {interact}.',
    feed: 'Lunch for Comrade Coco. {flap} off, and {land} at the marker, behind Krull’s back.',
    feedAir: 'Lunch for Comrade Coco. Hold {land} at the marker, behind Krull’s back.',
    feedHere: '{interact} Set lunch down for Comrade Coco',
    feedLifted: '{interact} Set lunch down. Krull has her in his arms, and she is not light.',
    feedLiftedAir: 'Krull has seen lunch, and has her in his arms. Hold {land} at the marker, and set it down.',
    smelt: 'Wait. She has smelt it.',
    eating: 'Wait. She is eating, and a button is going.',
    open: 'The coat is open. {flap} off, and {land} beside her.',
    openAir: 'The coat is open. Hold {land} beside her, then take the film.',
    openHere: 'The coat is open. Hold {forward} to walk to her, then {interact}.',
    waitWheel: 'Wait aboard with the wheel until mid-river. Kulik is over the circle, with his net.',
    waitWheelBack: 'Wait aboard with the wheel until mid-river, on the way back.',
    crust: 'A crust is not lunch. The button holds.',
    button: 'One button gone. One to go.',
    buttons: 'Both buttons gone. The canister is out.',
  },
  radio: [
    {
      id: 'm5.second.start',
      when: 'The player takes control on the Floating Bridge roof: no lessons, every order open.',
      lines: [
        say('mother', 'Morning, Scrumpy. The same exchange. Nobody signed for the last one, so it does not count.'),
        say('mother', 'She has a coat on. Two buttons, and a pasty will part one. Mr Tozer’s is aboard, on the paddle box. He’ll understand.'),
      ],
    },
    {
      id: 'm5.second.skipper_pasty',
      when: 'The skipper’s pasty is in the beak.',
      lines: [say('mother', 'Set it down behind Krull, not in front of him. If he sees lunch coming he picks her up.')],
    },
    {
      id: 'm5.second.wheel',
      when: 'The wheel collected.',
      lines: [aside('wimbush', 'Back again, dear. I’d only just got it comfortable.'), say('mother', 'Kulik is on the paddle box, right over the circle. Set it down and go. Don’t admire it.')],
    },
    {
      id: 'm5.second.dog',
      when: 'First sight of Comrade Coco.',
      lines: [say('mother', 'There. Grey, two buttons, cut for her in April. She has been fed by the public since.')],
    },
    { id: 'm5.second.tagged_dog', when: 'Comrade Coco tagged.', lines: [say('mother', 'The canister is under the coat. She barks in German, so nobody has been told that it pinches.')] },
    { id: 'm5.second.smelt', when: 'Comrade Coco smells food in the beak for the first time.', lines: [say('mother', 'She has smelt it. Set it down before Krull wonders what she is pulling at.')] },
    {
      id: 'm5.second.lifted',
      when: 'Krull sees lunch coming and picks the dog up, the first time.',
      lines: [say('mother', 'He has picked her up. He can’t hold her long. Set lunch down where she’ll land.', 'urgent')],
    },
    {
      id: 'm5.second.button',
      when: 'The first button goes.',
      lines: [aloud('krull', 'Coco! The button! It was cut for you!'), say('mother', 'That’s one. She’ll want another lunch for the other. Mrs Pascoe has a tray in.')],
    },
    {
      id: 'm5.second.buttons',
      when: 'The second button goes.',
      lines: [say('mother', 'That’s the coat. The canister’s out. He is looking for the button, not at you.', 'urgent')],
    },
    {
      id: 'm5.second.pasty',
      when: 'A pasty taken from Mrs Pascoe’s sill.',
      lines: [aloud('pascoe', 'For the little dog, is it? Take the big one.'), say('mother', 'She has been told it is for a dog. She approves. She would like it known that she approves of nothing else.')],
    },
    { id: 'm5.second.padre', when: 'The ferry mid-river.', lines: [say('padre', 'Dearly beloved. We are gathered here again.'), say('gristle', 'You did this one, Padre.', 'flavour'), say('padre', 'And did it take, Gristle?', 'flavour')] },
    { id: 'm5.second.staff_car', when: 'As m5.staff_car.', lines: [aside('mother', 'The staff car has been pushed to the slip again. The Marshal has brought a cushion.')] },
    { id: 'm5.second.marshal', when: 'First pass over the Dartmouth slip.', lines: [aloud('marshal', 'Again, Lieutenant? Very well. But then tea.')] },
    {
      id: 'm5.second.circle',
      when: 'The wheel set down in the circle.',
      lines: [aloud('voronova', 'Wheel: received. Sign here. …Kulik!'), say('mother', 'Out of the circle.', 'urgent')],
    },
    {
      id: 'm5.second.released',
      when: 'The skipper steps out of the circle.',
      lines: [
        aloud('skipper', 'That’s me signed for. Is that my pasty she’s had?'),
        say('mother', 'He is signed for. Krull goes ashore at Kingswear, and turns out his pockets for Borovsky. Have lunch there by then.'),
      ],
    },
    {
      id: 'm5.second.freed',
      when: 'As m5.second.released, with the coat open already.',
      lines: [
        aloud('skipper', 'That’s me signed for. Is that my pasty she’s had?'),
        say('mother', 'He is signed for. The coat is open, and she is still aboard. Fetch the post before Krull goes ashore with it.'),
      ],
    },
    {
      id: 'm5.second.second',
      when: 'Mid-river passes on the way out without the wheel: the exchange is put to the return crossing.',
      lines: [
        aloud('voronova', 'Paragraph nine. The return crossing. I have used paragraph nine before.'),
        say('mother', 'It goes to the return, then. Give the dog her lunch meanwhile. She turns round once Krull is off.'),
      ],
    },
    { id: 'm5.second.netted', when: 'Kulik’s net comes down on the gull.', lines: [aloud('kulik', 'I have it! Lieutenant, I did not count this time!'), say('mother', 'He was directly over you, Scrumpy. It was in the briefing.', 'urgent')] },
    { id: 'm5.second.borovsky', when: 'Near Borovsky at the Kingswear gate.', lines: [aloud('borovsky', 'You. Here, a crust. For the dog you want something bigger.')] },
    { id: 'm5.second.borovsky_lets', when: 'Borovsky, holding the dog at the gate, lets her go to lunch.', lines: [aloud('borovsky', 'Go on. Eat. I also was told to keep my coat buttoned.')] },
    { id: 'm5.second.got_film', when: 'The film in the beak.', lines: [say('mother', 'That’s the post. The Dorothy May’s pot, please. He is on his knees, looking for a button.')] },
    { id: 'm5.second.krull', when: 'Krull finds the canister empty.', lines: [aloud('krull', 'A button. A button. …And the post.')] },
    { id: 'm5.second.krull_told', when: 'As m5.krull_told.', lines: [say('mother', 'Krull has found both buttons, and nothing else. He has asked Borovsky for a needle.')] },
    {
      id: 'm5.second.delivered',
      when: 'The film in the pot.',
      lines: [
        say('mother', 'Received.'),
        say('mother', 'The Committee’s minutes again. May’s. Item 1: somebody has been reading April’s.'),
        say('mother', 'They’ve resolved to find out who. Mr Widger took the minute, and filed a carbon.'),
      ],
    },
    {
      id: 'm5.second.compromised',
      when: 'As m5.compromised.',
      lines: [say('mother', 'That’s that. The Marshal has signed for the skipper himself, to save time.'), say('mother', 'Come home, Scrumpy. The dog has done well out of it.')],
    },
  ],
  // Kulik no longer folds or counts; Borovsky's hold has its own line; the wait for the gate is not a wait here.
  silent: ['m5.folded', 'm5.refold', 'm5.borovsky_hold', 'm5.wait'],
  barks: {
    krull: { lunch: ['Nein. She has had lunch. Up, Coco.', 'I see it! It has pastry! Up!'], button: ['Coco! Nobody move. It rolled.'] },
  },
  debrief: {
    standard:
      'DEBRIEF. Mr Tozer is home and has been signed for, in two places. Comrade Coco’s coat is with the garrison’s tailor, who has asked for her present measurements and has been refused them. The film was ours again: the Committee’s minutes for May, Item 1, Security. The Committee has learned that somebody is reading its minutes, and has recorded this in its minutes. Mrs Pascoe has sent the skipper another pasty.',
    compromised:
      'DEBRIEF. Mr Tozer is home; the Marshal signed for him, so as to be back for tea. The post left for Rostock on the 07.05, under a coat. What was on it we may only guess. The Committee, asked for its May minutes, has replied that the question itself will be minuted. The dog is understood to have enjoyed the crossing.',
  },
  intercept: {
    id: 'm5.second.intercept',
    heading: 'KOMMANDATURA · OFFICE OF THE ADJUTANT · RECORD OF AN EXCHANGE, SECOND HOLDING · 13.6.67',
    body: [
      '06.31 Staff car brought to the slip, by hand, the Marshal in it, with cushion.',
      '06.40 Ferry departed. Present: as before. Dog, in coat (buttons, two).',
      'Mid-river: wheel received. Signed for. Prisoner released. Signed for.',
      'Paragraph six not carried out. Pte Kulik was looking straight at it.',
      'Kingswear: diplomatic post found to be absent. Coat present. Buttons, nil.',
      'I asked for lunch to be reported. It was reported. Nobody had been told what to do then. Lt I. P. Voronova',
    ],
    footnote: 'Attached, a claim on Rostock from Kptlt Krull: buttons, two; thread; and a larger coat.',
    alt: [
      {
        when: 'The file was lost.',
        body: [
          '06.31 Staff car brought to the slip, by hand, the Marshal in it, with cushion.',
          '06.40 Ferry departed. Present: as before. Dog, in coat.',
          'Prisoner released, on the Marshal’s signature.',
          '07.05 Diplomatic post despatched to Rostock.',
          'The coat was a sound measure. I record that it was not mine. Lt I. P. Voronova',
        ],
        footnote: 'Attached, a note to Rostock from Kptlt Krull: Post delivered. The dog has been let out a little.',
      },
    ],
  },
  committee: [
    { when: 'Always.', text: 'The Committee notes a claim for two pasties, consumed by an enemy dog. It asks whether the dog might be billed.' },
    { when: 'Krull never picked her up.', text: 'The liaison officer did not once see lunch coming. The Committee finds this a lesson for everyone who has lunch.' },
    { when: 'Out of the circle smartly.', text: 'The operative left the circle before Private Kulik could look down. He has been given a chair.' },
  ],
  lost: 'The operation was lost. The operative was not. Nothing is filed, and the ferry crosses again in twenty minutes.',
};

export const SECOND: Partial<Record<FileId, SecondSitting>> = { m1: M1_SECOND, m2: M2_SECOND, m3: M3_SECOND, m5: M5_SECOND };
