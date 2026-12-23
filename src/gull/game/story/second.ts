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
    planWait: 'The table is being watched. Wait for both backs, or give them a noise to go to.',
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
      id: 'm3.second.taken',
      when: 'The search party reaches boat nine (always), as m3.taken.',
      lines: [
        aloud('dunayev', 'Boat nine. Crab pots, four. Persons, one, the same.'),
        aloud('skipper', 'I’ve the flask ready. Mind that soft bit. You’re in it.'),
        say('mother', 'Mr Tozer has gone up with them again. He was asked if he would like to stay aboard. He said he’d said.'),
        say('mother', 'He won’t leave her, and they won’t leave him. Bring the tin home.'),
      ],
    },
    {
      id: 'm3.second.home',
      when: 'The tin is at the nest.',
      lines: [say('mother', 'Received. Again.'), say('mother', 'They’ve typed the list out afresh, on their own machine. They have kept my spelling. I find I mind that more.')],
    },
    {
      id: 'm3.second.compromised',
      when: 'The party reaches boat nine with the tin still aboard, or Lockdown.',
      lines: [say('mother', 'They have the tin. They had the receipt made out already. Come home, Scrumpy.', 'urgent'), say('mother', 'There are two ebbs a day. We shall ask for another.')],
    },
  ],
  silent: ['m3.tagged'],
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

const M4_SECOND: SecondSitting = {
  blurb: 'S-197 again. Eighteen crates, and a man looking for a drip.',
  brief:
    'S-197 is alongside again, with a new wheel in her machine. Six of the crates went down before tea, so there are eighteen. Her crew have been told that the pipes drip. Golubev wipes his log and stays at his set. Kapitänleutnant Krull looks up, for the drip. The samovar is screwed down.\n\nThe captain’s chart is under the same pipe. He does not believe in birds. He does believe in pipes.',
  orders: ['Get aboard S-197.', 'Have the captain send for Golubev.', 'Bring a wheel to Mrs Wimbush before the hatch shuts.'],
  dossier:
    'Operative SCRUMPY,\n\n' +
    'S-197 was sent a new wheel by the last train, and a form asking what became of the old one. The captain has returned the form blank. He says that nothing is what became of it.\n\n' +
    'He could not put a bird in his report, so he put the pipes. The Navy has believed him. Michman Golubev has been issued with a cloth: he wipes his log, and does not leave his set. Kapitänleutnant Krull, who can read the labels, has been told to find the drip. He reads his valves, and then stands at the wardroom door and looks along the pipe run over his head. He is the only man aboard who looks up, and he does it for nine seconds at a time.\n\n' +
    'The cook has had his samovar screwed down. The lever marked ALARM has been disconnected, in case it alarmed anybody. Matros Ilyin has been told not to ask the captain about birds. His letters have grown shorter.\n\n' +
    'The pipe runs on, over the wireless office, to the control room. There is a chart table under it, and the captain goes to it every half-minute. If the pipes should drip there, he will want the man who reported them.\n\n' +
    'Eighteen crates. When Michman Golubev is sent for he locks his machine, as the order says, and takes the key. The key wants one hand. A log past wiping wants two.\n\nThe Marshal has asked to see the boat again. He enjoyed it. Mrs Wimbush will be on the roof.',
  objectives: [
    { id: 'chart', text: 'Spoil the captain’s chart, so that he sends for Golubev' },
    { id: 'log', text: 'Spoil the bearing log while Golubev is away from it' },
  ],
  toasts: {
    pipeChart: 'Golubev wipes his log now, and stays put. Along the pipe to over the captain’s chart: hold {forward} to walk.',
    dripWait: 'Krull is looking along the pipe for a drip. Wait here until he goes back to his valves.',
    dripGo: 'Krull has his eyes on his valves. Walk along the pipe over him with {forward}, and don’t stop.',
    chartDrop: 'The captain’s chart is under the pipe. {poop} on it: he will send for the man who reported the drip.',
    chartBack: 'When the captain sees his chart he will send for Golubev. Walk back along the pipe to the wheel with {forward}.',
    chartWait: 'Golubev will hear the wheel come off. Wait here until the captain sends for him.',
    logGo: 'He has locked the machine and left his log. Along the pipe to over his desk: hold {forward} to walk.',
    logDrop: 'Nobody is here to wipe it. {poop} on his log.',
    logBack: 'He will need both hands for that log, and none for the key. Walk back along the pipe to the wheel with {forward}.',
    logWait: 'Wait here until he takes his log aft. He will have no hand for the key.',
    wheelGo: 'Golubev has gone aft with his log. Walk along the pipe to the wheel with {forward}, then {interact}.',
  },
  radio: [
    {
      id: 'm4.second.start',
      when: 'The player takes control on the hotel roof: no lessons.',
      lines: [
        say('mother', 'Evening, Scrumpy. S-197 again, and a new wheel. Eighteen crates this time. They began before tea.'),
        say('mother', 'They think the pipes drip. So one man looks up now. That is Krull. Pass him while he reads his valves.'),
      ],
    },
    { id: 'm4.second.wimbush', when: 'Straight after the start.', lines: [say('wimbush', 'Another one, dear? You’ll have the set. Walk it, mind.')] },
    { id: 'm4.second.aboard', when: 'First time inside the hull.', lines: [say('mother', 'You’re aboard. Standing Order 23, as before. I’ve added a line about drips.')] },
    {
      id: 'm4.second.ears',
      when: 'Over the wireless office with Golubev at his set, the wheel and the chart untouched.',
      lines: [say('mother', 'He has a cloth for his log now, and he won’t leave his set for a drip. He would if the captain sent for him.')],
    },
    {
      id: 'm4.second.chart',
      when: 'The captain’s chart has been spoiled from the pipe.',
      lines: [say('mother', 'That’s the Channel gone. The captain will ask about it, so the stores will hurry. Get back to the wheel.')],
    },
    {
      id: 'm4.second.called',
      when: 'The captain has found his chart, and Golubev is sent for.',
      lines: [say('mother', 'Golubev is sent for. He has locked the machine. He hasn’t locked his log, and he has the cloth with him.', 'urgent')],
    },
    { id: 'm4.second.drip', when: 'Krull, looking along the pipe for the drip, has found the gull on it.', lines: [say('mother', 'He has found the drip. He will write to Rostock about its feet. Keep walking.')] },
    {
      id: 'm4.second.got_wheel',
      when: 'The wheel is in the beak.',
      lines: [say('mother', 'That’s the wheel. Out the way you came, and mind Krull. He still has a drip to find.'), say('wimbush', 'Walk, dear. Don’t flap. You know how it carries.')],
    },
    {
      id: 'm4.second.letter',
      when: 'On the pipe run with the wheel, short of the crew space, with Ilyin at the mess table under it.',
      lines: [say('mother', 'Ilyin is writing home again. He has been told not to ask about birds, so it is no use calling. Wait until he seals it.')],
    },
    {
      id: 'm4.second.marshal',
      when: 'As m4.marshal: the Marshal reaches the casing and stops by the sentry.',
      lines: [
        aloud('marshal', 'You again. Are you happy, soldier?'),
        aloud('borovsky', 'No, Comrade Marshal. I was given leave.'),
        aloud('marshal', 'Good. Then you know what it is. Colonel, where is it?'),
        aloud('grushkov', 'In my tray, Comrade Marshal! It has a tray to itself!'),
      ],
    },
    {
      id: 'm4.second.relay',
      when: 'As m4.relay, for a gull too far off to read it over their heads.',
      lines: [say('mother', 'The Marshal has asked the sentry again whether he is happy. The sentry said no again. He is very consistent.')],
    },
    { id: 'm4.second.leave', when: 'As m4.leave: the wheel is home and the Colonel has answered.', lines: [say('mother', 'Borovsky’s leave has a tray to itself. That is as near as leave gets to being given.')] },
    { id: 'm4.second.delivered', when: 'The wheel is on the hotel roof.', lines: [say('wimbush', 'That makes a pair, dear. I’ll see it home.'), say('mother', 'Received. I shall put it with the other.')] },
    {
      id: 'm4.second.compromised',
      when: 'The hatch shuts with the wheel aboard, or Lockdown: the bucket.',
      lines: [say('mother', 'They’ve put you out in the bucket. The wheel stayed aboard. Come home.'), say('mother', 'It’s the same bucket. Somebody has painted a gull on it.')],
    },
  ],
  silent: [],
  barks: {
    golubev: {
      wipes: ['The pipes. Again. I have a cloth for it.', 'I wipe it. I do not get up. It is in the order.'],
      sent: ['Captain? …Again, the pipes?', 'It is not my pipes, Captain. It is only my report.'],
    },
    chaikin: { chart: ['My chart. Golubev! Your pipes!'], pipes: ['It is the pipes. What else would it be? Do not answer.'] },
    krull: { drip: ['There is the drip. It has feet.', 'The drip has moved. Drips do not move.'], tell: ['And now, the drip.'] },
  },
  debrief: {
    standard:
      'DEBRIEF. A second wheel has come home on Mrs Wimbush, who would like it known that two is all she will carry. S-197 has sent for a plumber. Her captain has reported the pipes, and no bird, and the Navy has accepted both. Michman Golubev is to have a second cloth. I sent for eleven minutes tonight, and nobody took a bearing.',
    compromised:
      'DEBRIEF. The operative was put out on the quay in a potato bucket. It is the same bucket, and is now kept by the hatch. The new wheel stayed in its machine. The captain has logged the evening as dry. Kapitänleutnant Krull has written to Rostock to say that he has found the drip, and that nobody will let him describe it.',
  },
  intercept: {
    id: 'm4.second.intercept',
    heading: 'S-197 · DECK LOG (FAIR COPY), SECOND SHEET',
    body: [
      '21.10 Stores embarking. 18 crates. 6 embarked before tea.',
      '21.14 Kptlt Krull began search for drip.',
      '21.19 Drip, over chart table. Chart to be redrawn from Start Point eastwards.',
      '21.20 Michman Golubev sent for. Explained that it was the pipes. Machine locked.',
      '21.21 Drip, over bearing log. Michman Golubev returned with log. Machine not locked. He had his hands full.',
      '21.24 No bird.',
      '21.30 Cipher wheel not found. Form for the last one returned blank, as a precaution.',
      'Captain’s order: a plumber.',
    ],
    footnote: 'Note in another hand (Kptlt Krull): I have examined every pipe. They are dry. I was told to look again.',
    alt: [
      {
        when: 'Compromised: the hatch shut with the wheel aboard, and the gull put out on the quay.',
        body: ['21.10 Stores embarking. 18 crates. 6 embarked before tea.', '21.14 Kptlt Krull began search for drip.', '21.24 Hatch shut. Drip found below. Put ashore in a potato bucket.', '21.30 Cipher wheel present. Counted twice.', 'Captain’s order: the bucket is to be kept by the hatch.'],
        footnote: 'Note in another hand (Kptlt Krull): It was looking at me.',
      },
      {
        when: 'The wheel went home with the captain’s chart untouched.',
        body: ['21.10 Stores embarking. 18 crates. 6 embarked before tea.', '21.14 Kptlt Krull began search for drip.', '21.20 No drip.', '21.24 No bird.', '21.30 Cipher wheel not found. Form for the last one returned blank, as a precaution.', 'Captain’s order: a plumber.'],
        footnote: 'Note in another hand (Kptlt Krull): I have examined every pipe. They are dry. I was told to look again.',
      },
    ],
  },
  committee: [
    { when: 'Always.', text: 'The Committee now has two cipher wheels, and is still not clear what either is for.' },
    { when: 'The chart was spoiled.', text: 'A chart of the English Channel has been amended by the operative. The Committee has compared it with ours and prefers it.' },
    { when: 'Krull found the drip.', text: 'The operative has been entered in a naval record as a drip. The Committee does not propose to contest it.' },
  ],
  lost: 'The operation was lost. The operative was not. The wheel is where it was, and so is the drip.',
};

export const SECOND: Partial<Record<FileId, SecondSitting>> = { m1: M1_SECOND, m3: M3_SECOND, m4: M4_SECOND };
