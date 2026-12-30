/**
 * File 6: The Last Ferry. The whole harbour, Friday 16 June 1967, 22.05.
 *
 * For the story: the Committee dissolves Section G; Mother resigns in its own words, sends the last broadcast and
 * leaves; Borovsky goes home with a paper the gull put into his hand; a submarine stops on a chain; Voronova closes the
 * file. Level brief: docs/story/missions/m6.md.
 */
import { aloud, say, type FileStory } from './types';

export const M6_STORY: FileStory = {
  id: 'm6',
  number: 6,
  title: 'The Last Ferry',
  district: 'The College to the harbour mouth',
  blurb: 'The whole harbour, after dark. A warrant, a key, a chain, the last ferry.',
  date: '1967-06-16',
  hour: '22.05',

  briefing: {
    file: 'SECTION G / FILE 6',
    dateline: 'DARTMOUTH · FRIDAY 16 JUNE 1967 · 22.05 HRS',
    brief:
      'At ten tonight the Committee dissolves Section G. At half past, S-197 sails with the Kommandatura’s Dartmouth file. At a quarter to eleven the last ferry leaves for the last train, and Private Borovsky has a ticket but no warrant: it is in the Colonel’s in-tray.\n\nMother will make one broadcast. After that you will not hear her.',
    orders: ['Take the warrant from the Colonel’s in-tray.', 'Put it into Borovsky’s hand before 22.45.', 'Keep the searchlight off Mrs Wimbush and the key.', 'Be at the castle when the boat meets the chain.'],
    dossier:
      'Operative SCRUMPY,\n\n' +
      'The Committee met on Tuesday and resolved, under Item 1, to dissolve Section G with effect from ten o’clock this evening. I am to hand in the wireless at midnight. I have until then.\n\n' +
      'Private Borovsky’s leave was signed by the Marshal on Sunday. It has been in the Colonel’s in-tray since, under a paperweight. Borovsky has bought a ticket for the last ferry, 22.45 to Kingswear, for the last train. Without the warrant the corporal at the gate will not let him through. Their sergeant-major is back from his course and on the pontoon. He will not stop you. I should not count on more. It wants to be in his hand, not on the pontoon: he will want to have been given it.\n\n' +
      'S-197 slips from Sandquay at half past ten with the Kommandatura’s file on Dartmouth: OTLIV’s returns, Annex A, everything the Adjutant has written about you. Once she is past the castle it goes to people who are not bored and not fond of tea. In 1940 a boom was laid across the harbour mouth from the castle. Mr Pinhay, the custodian, has greased it every Friday since. He has the winch. The key was handed in to the Harbour Office in 1945. Mrs Wimbush has offered to carry it. There is a searchlight on S-197’s bridge, and a sergeant behind it who reads legs.\n\n' +
      'At half past ten I shall send one message. It will tell Mr Pinhay what he has waited twenty-seven years to hear, and it will give Michman Golubev his third bearing. I shan’t be here to mind.\n\n' +
      'Mr Tozer has the last ferry tonight. He has left the Dorothy May on a buoy off the castle steps, with her pot.\n\n' +
      'Any gull flying after dark is to be regarded. Fly low.',
    signed: 'Dorothy May Yeo',
  },

  objectives: [
    { id: 'warrant', text: 'Take Borovsky’s warrant from the Colonel’s in-tray' },
    { id: 'given', text: 'Put the warrant into Borovsky’s hand before the 22.45 leaves' },
    { id: 'key', text: 'Keep the searchlight off Mrs Wimbush until the key reaches the castle' },
    { id: 'chain', text: 'Be at Dartmouth Castle when the boat meets the chain' },
    { id: 'ring', text: 'Leave the ring in the lobster pot on the Dorothy May' },
    { id: 'chip', text: 'Optional: accept a chip from Mr Widger', optional: true },
    { id: 'blessing', text: 'Optional: receive the Padre’s blessing, on the ferry’s rail, with Borovsky aboard', optional: true },
    { id: 'fasting', text: 'Optional: eat nothing. Lunch is not served after dark', optional: true },
  ],

  perches: {
    window: { name: 'The Colonel’s window', hint: 'He dozes. When his head drops, go.' },
    voronova: { name: 'The Adjutant’s window', hint: 'She has read the warrant.' },
    pontoon: { name: 'Ferry pontoon rail', hint: 'Borovsky is in the queue. The corporal is at the gate.' },
    office: { name: 'Harbour Office roof', hint: 'Mrs Wimbush and the key.' },
    petrox: { name: 'St Petrox tower', hint: 'Over the mouth. The boom is below, on your left.' },
    castle: { name: 'Dartmouth Castle', hint: 'Mr Pinhay, at the winch.' },
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'The pot is on her afterdeck. The last drop.' },
  },

  // standing (U-11): why the alert plate reads searching from the first second.
  // dorothy (lastfiles, V-3): where the pot is tonight, said as the ring's order opens.
  // plan… (W-1): the plan at the Colonel's window, as the prompt (Mission6.planKey): wait, go, and the way out.
  // upwind, toBorovsky (W-1): how a gale is flown against, wherever the marker is up the wind; and where the warrant
  // goes (the base prompt offered to set it down, and a literal player did). hopRail: from the pontoon's boards up to
  // the rail. backToIt: the warrant set down on the way. errand, walkPin: the Adjutant's way, step by step.
  // toOffice, waitKey, waitChain: the two waits after the hand-over, said (a perch's hint was all there was, and a
  // literal player took off from it every three seconds).
  toasts: {
    ferry: 'Last ferry 22.45',
    boat: 'S-197 meets the boom (%n% m to go)',
    lit: 'In the light',
    standing: 'gulls regarded after dark',
    dorothy: 'The Dorothy May is on a buoy off the castle steps. The ring goes in her pot.',
    planAir: 'Look at the marker and hold {land}: down beside the Colonel’s window.',
    planOver: 'Not from up here. {flap} off, then look at the marker and hold {land}: down beside the Colonel’s window.',
    planWait: 'The Colonel is awake. Wait here for his head to drop. Or spoil his tea.',
    planLate: 'Not this doze: he wakes too soon, or the orderly is due with the tea. Wait for the next.',
    planGo: 'His head is down. In at his window with {forward}, then {interact}: two pulls.',
    planEmpty: 'The Colonel has gone to the station. In at his window with {forward}, then {interact}: two pulls.',
    planAwake: 'He is awake. Walk out by the window with {forward}.',
    planOut: 'Walk out by the window with {forward}, and fly.',
    upwind: 'Fly low to the marker and hold {forward}: the gale is weaker near the ground.',
    // (play10, B-19) The gale's second line, after half a minute; the Old Battery, from inside it and from under it.
    upwindMore: 'Fly low, with a row of roofs between you and the wind, and hold {forward}. It blows hardest over the top of them.',
    batteryOut: 'You are in the Old Battery. {flap} off, and {land} at the marker: out at the gunport.',
    batteryOutAir: 'You are in the Old Battery. Hold {land} at the marker: out at the gunport, over the sea.',
    batteryOver: 'The Old Battery is in the way. {flap} off, and up over it, to the marker.',
    batteryOverAir: 'Fly up over the Old Battery, to the marker: hold {flap}.',
    toPot: 'Fly to the Dorothy May, at the marker, on her buoy off the castle steps. The ring goes in her pot.',
    toBorovsky: 'The warrant goes into Borovsky’s hand, on the ferry pontoon. Hold {land} at the marker.',
    hopRail: '{flap}, then hold {land} at the marker: onto the rail in front of Borovsky.',
    backToIt: 'The warrant is where you left it. Hold {land} at the marker, then {interact}.',
    errand: 'Wait here. The Adjutant has gone next door for it.',
    walkPin: 'Hold {forward} to walk to her window, then {interact}.',
    toOffice: 'Mrs Wimbush has the key, on the Harbour Office roof. Hold {land} at the marker.',
    waitKey: 'Wait here. Mrs Wimbush flies with the key at half past ten, on Mother’s broadcast.',
    // (ninth, Z-10) The clock on the plate is running on while she sits (RUN_ON).
    waitRunsOn: 'Wait here. The evening runs on. {flap} off, and it goes at its own pace again.',
    waitChain: 'Wait here. S-197 is coming down the river to the chain.',
    // (latefiles) Down the river beside Mrs Wimbush: the way, and at each gap in the trees when to send her over.
    escort: 'Fly low down the river with Mrs Wimbush. The light is behind you, and coming.',
    escortOpen: 'Catch Mrs Wimbush up. She is in the open, and the light is coming down the river.',
    escortLow: 'Mrs Wimbush is lying low from the light. Take it off her: its glass, or the Wing.',
    gapFar: 'Mrs Wimbush is waiting at a gap for your word. Go to her, at the marker.',
    gapWait: 'Wait for the light to go by. Then send Mrs Wimbush over.',
    gapGo: '{signal}: send Mrs Wimbush over. The light has gone by.',
    gapOver: 'Fly low to the next gap with Mrs Wimbush. She will want your word again.',
    gapLow: 'Mrs Wimbush is lying low. She will be ready again directly.',
    toChain: 'Go on to the castle, for the chain. Hold {land} at the marker.',
  },

  radio: [
    {
      id: 'm6.start',
      when: 'The player takes control on the Royal Castle Hotel roof, after dark.',
      lines: [
        say('mother', 'Evening, Scrumpy. Section G is dissolved at ten tonight, by minute. I have until midnight to hand in the wireless.'),
        say('mother', 'Three things first. Borovsky’s warrant is in the Colonel’s in-tray. It wants to be in Borovsky’s hand by a quarter to eleven.'),
      ],
    },
    { id: 'm6.dark', when: 'After the welcome, in turn (the fourth review, U-11: why the alert plate reads searching from the first second).', lines: [say('mother', 'They’ve ordered that any gull flying after dark is to be regarded. Fly low. Be regarded as little as possible.')] },
    { id: 'm6.tag_voronova', when: 'Voronova tagged.', lines: [say('mother', 'Voronova. She has read the warrant. She thinks it should go. She won’t say so. She might do so.')] },
    { id: 'm6.voronova_window', when: 'The gull calls at the Adjutant’s window and she pins the warrant to her own frame.', lines: [aloud('voronova', 'I did not see this. I have seen it.'), say('mother', 'Well. I didn’t expect that. I should have.')] },
    { id: 'm6.got_warrant', when: 'The warrant in the beak.', lines: [say('mother', 'Do not eat it. That one especially. The ferry pontoon.')] },
    { id: 'm6.queue', when: 'Within 40 m of the pontoon with the warrant.', lines: [aloud('dunayev', 'Name. Purpose. Ticket.'), aloud('borovsky', 'Borovsky. Leave. Ticket, yes. Warrant… is coming.')] },
    { id: 'm6.hand', when: 'Over the pontoon with the warrant, Borovsky not facing the gull.', lines: [say('mother', 'Into his hand, Scrumpy. Not on the boards. He’ll want to have been given it.')] },
    {
      id: 'm6.given',
      when: 'The warrant set down in Borovsky’s hand.',
      lines: [aloud('borovsky', '…It is signed. By the Marshal. Mama. MAMA.'), aloud('dunayev', 'Warrant. Stamped. Signed. Marshal. …Go on, then.'), say('mother', 'Delivered. On time, for once. Somebody tell the courier.')],
    },
    {
      id: 'm6.filin',
      when: 'A first pass within 35 m of the Starshina on the pontoon.',
      lines: [say('mother', 'Their sergeant-major is back from Exeter, and on the pontoon. He will have been told about you. He doesn’t look it.', 'flavour')],
    },
    {
      id: 'm6.salute',
      when: 'Straight after the warrant is given: the Starshina salutes something on the rail.',
      lines: [aloud('filin', 'Section. …As you were.'), say('mother', 'I’m told a sergeant-major on the pontoon has saluted a gull. I shan’t ask which gull.', 'flavour')],
    },
    {
      id: 'm6.verse',
      when: 'Twenty seconds after the warrant is given, at the gate.',
      lines: [
        aloud('dunayev', 'Kulik. Verse forty-one. …Permitted.', 'flavour'),
        aloud('kulik', 'Oh, the ferry’s at the pontoon, and Borovsky’s going home…', 'flavour'),
        aloud('filin', 'Not that one, Kulik. …Go on, then.', 'flavour'),
      ],
    },
    { id: 'm6.utkin', when: 'Passing the courier at the field kitchen with the warrant.', lines: [aloud('utkin', 'Is that… my round? A bird is doing my round?')] },
    {
      id: 'm6.wimbush',
      when: 'The key collected from the Harbour Office.',
      lines: [say('wimbush', 'I have it, dear. It’s heavier than it looks, and it looks heavy. Keep that light off me.'), say('mother', 'Mrs Wimbush asks that her contribution be recorded. Recorded.')],
    },
    {
      id: 'm6.run_on',
      when: 'Settled beside Mrs Wimbush before the broadcast: the evening runs on (ninth, Z-10).',
      lines: [say('wimbush', 'Nothing till half past ten, dear. Shut your eyes. It goes quicker.', 'flavour')],
    },
    { id: 'm6.park', when: '(latefiles) Half way up to the College against the gale.', lines: [say('mother', 'The Committee is sitting late to dissolve us. It has sent out for sandwiches. That is item four.')] },
    { id: 'm6.hill', when: '(latefiles) Under the College hill, on the way up.', lines: [say('mother', 'That is their hill. Stay under it and go round. The Colonel dines at the west end, and dozes.')] },
    { id: 'm6.light_near', when: '(latefiles) Half way down the river: the boat comes round Kingswear behind them.', lines: [say('wimbush', 'There’s that light, dear, coming round after us. I had hoped it was a bus.', 'flavour')] },
    {
      id: 'm6.gap',
      when: '(latefiles) Mrs Wimbush at the first gap in the trees, on the moon side: she wants the gull’s word.',
      lines: [say('wimbush', 'No trees from here, dear, and I don’t see as I did. Say when it’s dark.')],
    },
    {
      id: 'm6.over',
      when: '(latefiles) Sent over a gap in the dark: one line a gap.',
      lines: [
        say('wimbush', 'Over. I was quicker in the war, dear, but so was the light.', 'flavour'),
        say('wimbush', 'Over. That one was damp.', 'flavour'),
        say('wimbush', 'Over. You have a clear voice, dear. I shall tell people.', 'flavour'),
      ],
    },
    { id: 'm6.too_soon', when: '(latefiles) Sent over with the light on the gap.', lines: [say('wimbush', 'That was the light, dear. I did notice. Next time after it.')] },
    { id: 'm6.rail_seen', when: '(latefiles) Seen on the queue’s rail with the warrant, where waiting is right.', lines: [say('mother', '%who% has seen you. Stay on the rail. He has tickets to read, and he will read them.', 'urgent')] },
    { id: 'm6.lit', when: 'Mrs Wimbush in the searchlight.', lines: [say('mother', 'She’s in the light. Get it off her.', 'urgent')] },
    { id: 'm6.gristle', when: 'The Wing over S-197’s bridge without being signalled.', lines: [say('gristle', 'Lead. …No. Nothing. Carry on.'), say('mother', 'You didn’t signal them. They came. I shan’t mention it either.')] },
    { id: 'm6.glass', when: 'A hit on the searchlight’s glass.', lines: [aloud('sorokin', 'The glass! I cannot see! …Neither can it.'), say('mother', 'Fifteen seconds of dark. Use them.', 'urgent')] },
    {
      id: 'm6.broadcast',
      when: '22.30, always.',
      lines: [
        say('mother', 'All stations, this is Section G. Mr Pinhay, the instruction is: raise it. Signed, Dorothy May Yeo, Third Officer.', 'urgent'),
        say('mother', 'That will have given them their third bearing. Never mind. I shan’t be here.'),
      ],
    },
    {
      id: 'm6.resign',
      when: 'Straight after the broadcast.',
      lines: [
        say('mother', 'I told the Committee I have no preference, provided the result is the same. They minuted it.'),
        say('mother', 'I don’t think they understood. They will.'),
      ],
    },
    { id: 'm6.golubev', when: 'The broadcast, heard aboard S-197.', lines: [aloud('golubev', 'Bearing. Third. She signed it. …She signed it.')] },
    { id: 'm6.nelson', when: 'Within 100 m of the castle.', lines: [say('nelson', 'There was a chain in ’40. I said so. Nobody listens to me. It’s on the left.'), say('gristle', 'Everything’s on your left.', 'flavour')] },
    {
      id: 'm6.pinhay',
      when: 'Mrs Wimbush reaches the castle with the key.',
      lines: [aloud('pinhay', 'Greased every Friday since 1940. Nobody asked. Nobody said stop.'), aloud('pinhay', 'Key thirty-one. Give it here, bird. Gently.')],
    },
    { id: 'm6.chain', when: 'S-197 meets the boom and stops.', lines: [aloud('chaikin', 'Log it: vessel paused.'), say('mother', 'That’s that, then.')] },
    { id: 'm6.passed', when: 'Eight seconds after the boat meets the chain: Gristle amends the report he wrote in File 1.', lines: [say('gristle', 'That’s the chain. Passed, that. Not ‘just’. Don’t make me say it twice.', 'flavour')] },
    { id: 'm6.marshal', when: 'The last train leaves Kingswear.', lines: [aloud('marshal', 'I have inspected the district. There is nothing here to occupy.'), aloud('grushkov', 'Marshal! Somewhere inland, perhaps? With an opera?')] },
    {
      id: 'm6.ferry',
      when: '22.45, always: the last ferry leaves.',
      lines: [aloud('skipper', 'Good evening, Dorothy. Sit down. It’s lumpy off the Castle.'), aloud('kulik', 'Was I meant to stop the lady? …Oh.')],
    },
    { id: 'm6.voronova', when: 'The ferry leaves; Voronova on the pontoon.', lines: [aloud('voronova', 'I have counted. There is one. Leave him alone.')] },
    { id: 'm6.padre', when: 'Perched on the ferry rail before it goes.', lines: [say('padre', 'Go in peace, young man. Mind the step.'), aloud('borovsky', 'Thank you, Father. …Is that a gull?')] },
    {
      id: 'm6.ring',
      when: 'The last objective, at the pot.',
      lines: [say('mother', 'Leave the ring in the pot, Scrumpy. The Committee will want it back. Eleven pounds four.'), say('mother', 'Thank you.')],
    },
    { id: 'm6.widger', when: 'Mr Widger, any time after the ring.', lines: [aloud('clerk', 'Chip?')] },
    {
      id: 'm6.compromised',
      when: 'The ferry leaves without Borovsky, or the key never reaches the castle.',
      lines: [say('mother', 'Never mind. The Marshal will see to the boy, and the boom was only ever a gesture.'), say('mother', 'Leave the ring in the pot. Thank you, Scrumpy.')],
    },
    {
      id: 'm6.lost_ferry',
      when: 'The last ferry leaves without the warrant in Borovsky’s hand: the file is lost there (V-4).',
      lines: [say('mother', 'The ferry has gone, and Borovsky is still on the pontoon. That is that. Come home, Scrumpy.', 'urgent')],
    },
    {
      id: 'm6.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission): Lockdown is one sighting away.',
      lines: [say('mother', 'They are alarmed, Scrumpy. One more sighting and the garrison shuts everything. Go low and go quiet. It passes.', 'urgent')],
    },
  ],

  barks: [
    {
      who: 'voronova',
      role: 'guard',
      calm: [
        'Twenty-two hundred. The Committee is dissolving something. Not my concern.',
        'Any gull flying after dark is to be regarded. I wrote that.',
        'The warrant is still in the Colonel’s tray. I have checked twice.',
        'One woman, one suitcase, the last ferry. I see.',
        'The file goes tonight. All of it. My handwriting, in Moscow.',
        'Sergeant, the light. Slowly.',
      ],
      suspicious: ['There. On the terrace rail.', 'It is the ringed one. Of course it is.', 'It is looking at the Colonel’s window.', 'Good evening. You are late. Or early.', 'Do not do anything I shall have to write down.', 'Hm. It is going towards the pontoon.'],
      alarmed: ['The light! On the river!', 'Corporal, the gate! …No. Leave the gate.', 'It is over the castle! Why the castle?', 'The boom. There is a boom. Who knew about the boom?', 'Sergeant! The light, the light!', 'Stop the boat! …Too late.'],
      afterwards: ['I have counted. There is one. Leave him alone.', 'The gull question. File closed.', 'Reason: answered.', 'I was correct on every point. It will be filed.', 'Somewhere inland, the Colonel says. Good.', 'Good night, Mrs Yeo.'],
      extra: { window: ['I did not see this. I have seen it.'], search: ['The river. The roofs. The sky.', 'Light the terrace.'], lost: ['Gone, low. Over the water.'] },
    },
    {
      who: 'dunayev',
      role: 'guard',
      calm: ['Starshina. Back. Correct.', 'Name. Purpose. Ticket.', 'Ticket. Yes. Warrant. No. Stand aside.', 'Last ferry. Twenty-two forty-five. Correct.', 'Borovsky. Stand aside. Rules.', 'Madam. Ticket. Thank you. Suitcase. Heavy. Noted.', 'Queue. Single file. Thank you.'],
      suspicious: ['Gull. Rail. One.', 'Gull. At night. Regarded.', 'The boat nine gull. Here.', 'It has paper. Again.', 'Hm. It is waiting for something.', 'Not on the list. Never on the list.'],
      alarmed: ['Halt! Gull! In the dark!', 'Paper in gull! Again!', 'Kulik! The gate!', 'After it! No. Stay. Gate.', 'Light! Somebody light the pontoon!', 'Stop! …Hm.'],
      afterwards: ['Warrant. Stamped. Signed. Marshal. …Go on, then.', 'Gate closed. Ferry gone. Correct.', 'Gull, one. Regarded. Noted.', 'Borovsky. Write. That is an order.', 'Third stripe. Not this month.', 'Name. Purpose. Ticket. Nobody left.'],
    },
    {
      who: 'sorokin',
      role: 'guard',
      calm: ['Light on. Sweep. River. Sky. River.', 'The beam is a glass that shouts. I prefer the glass.', 'Nothing. Nothing. A cormorant. Nothing.', 'Every gull in Devon is asleep. Except one.', 'Slow sweep. They hide in the edges.', 'Captain, the castle is dark. Good.'],
      suspicious: ['A wing. Low. Over the water.', 'Something big. Carrying something.', 'Is that the ringed one? Show me the leg.', 'Under the beam. Clever.', 'Hold. Hold. Back left.', 'A gull walking. Why is a gull walking?'],
      alarmed: ['In the light! A gull! Two gulls!', 'The big one has something heavy!', 'Five of them! On the bridge!', 'My glass! Not on my glass!', 'Down! It is under the beam!', 'Captain! Birds! …Yes, birds!'],
      afterwards: ['Lost them in the dark.', 'I will know him again. I think I will not say so.', 'The glass is clean. Nearly.', 'A chain. Nobody told me about a chain.', 'Light off. There is nothing more to see.', 'Good night, grey one.'],
    },
    {
      who: 'borovsky',
      role: 'npc',
      calm: ['Ticket, yes. Warrant, is coming. In due course.', 'Dear Mama. I have my bag. I have my mug. I have no warrant.', 'Nineteen months. I tore up the calendar. Too soon?'],
      suspicious: ['Is that…? It is. Good evening.', 'You have a paper. Why do you have a paper?', 'Is that for me? Nothing is for me.'],
      alarmed: ['It is signed! By the Marshal!', 'Mama! MAMA!', 'Corporal, look! LOOK!'],
      afterwards: ['Dear Mama. I am coming home. A gull arranged it.', 'Goodbye, gull. Do not come to Odessa. There are already gulls.', 'Here. My mug. You cannot drink from it. Keep it anyway.'],
    },
    {
      who: 'grushkov',
      role: 'npc',
      calm: ['Dinner. Then the submarine. Then my report. MY report.', 'The warrant? What warrant? In due course.', 'Wake me when the boat sails.'],
      suspicious: ['Was that a gull at my window?', 'Lieutenant, your gulls are at my window.', 'Is it late? It is late.'],
      alarmed: ['My in-tray! A GULL in my in-tray!', 'WHO AUTHORISED THE BOOM?!', 'Stop that ferry! …No. Let it go. The Marshal is watching.'],
      afterwards: ['Wind. It was wind. Write that down.', 'Somewhere inland. With an opera.', 'I have always liked gulls. Write that also.'],
    },
    {
      // On the pontoon behind the gate, back from Exeter. He calls the gull “he” now.
      who: 'filin',
      role: 'npc',
      calm: [
        'Back from Exeter. Initiative, Advanced. I passed it at breakfast.',
        'The Colonel asked my opinion today. Twenty-two years. I said: inland.',
        'Borovsky. Stand up straight. You are going home, not to an inspection.',
        'Last ferry. Last train. The section, present. Mostly.',
      ],
      suspicious: ['There he is.', 'He has a paper. Of course he has a paper.', 'Corporal. Do not see that. That is an order.'],
      alarmed: ['Stand fast. Let him through.', 'Nobody move. He knows what he is doing. Somebody should.', 'Kulik. Hands down. He is delivering.'],
      afterwards: ['Good drill, that. Do not tell the Colonel I said so.', 'Thirtieth of thirty-one. Up one. I shall have it framed.', 'Twenty-two years. One good parade, one good bird. That will do.'],
    },
    {
      // The Colonel's orderly, with the tea (game id orderly). His kinds of guard line are the mission's, as before.
      who: 'lapin',
      role: 'npc',
      calm: [
        'Colonel’s orderly. Tea, at the window. A holiday camp, with a view.',
        'We are posted inland, the Colonel says. With an opera. Three meals. As on the poster.',
        'Milk, no milk. Lemon, no lemon. The Colonel is a man of decisions.',
      ],
      suspicious: ['Evening, our feathered friend. Not the tea.', 'You again. I knew you would come to the farewell.', 'A gull at the Colonel’s window. I shall mention it after the opera.'],
      alarmed: ['The tea! Not the Colonel’s tea!', 'Colonel! A gull in the in-tray! …I said nothing.', 'Bird in the College! Somebody fetch the Starshina!'],
      afterwards: ['Best summer of my life. Do not tell the management.', 'Postcard home: going inland. Will miss the gulls. One in particular.', 'Verse forty-one, Colonel? …No, Colonel.'],
    },
    {
      // At the ferry side of the gate (game id kulik).
      who: 'kulik',
      role: 'npc',
      calm: [
        'The Starshina is back. Lapin pours tea. Borovsky is going home. I am still on a gate.',
        'If the lady has a ticket, she goes. That is the rule. I think.',
        'The last ferry. I have never seen a last anything.',
      ],
      suspicious: ['A gull. With a paper. At night. Is that usual?', 'Do I stop it? Nobody said stop it.', 'The Starshina says leave it. I am leaving it.'],
      alarmed: ['It is going for Borovsky! Is that good?', 'Starshina! The bird! …Yes, Starshina. Hands down.', 'Halt! …Sorry. As you were.'],
      afterwards: ['Borovsky got his paper. I nearly cried. I did not nearly.', 'I shall mention the gull in my letter. Just once.', 'Thirty-first to thirtieth. My mother will be so proud.'],
    },
    {
      who: 'pinhay',
      role: 'npc',
      calm: ['Greased every Friday since 1940. Nobody asked. Nobody said stop.', 'Winch, oiled. Chain, greased. Key, absent.', 'I’ll need the instruction. I’ve always needed the instruction.'],
      suspicious: ['Who’s that on the wall? You a bird?', 'That a key, is it?', 'Bring it here, then.'],
      alarmed: ['Key thirty-one. Give it here, bird. Gently.', 'Right you are.', 'Mind your feet. She comes up wet.'],
      afterwards: ['That’s the instruction carried out.', 'I’ll need a signature for that.', 'Same time next Friday, I expect.'],
    },
    {
      who: 'clerk',
      role: 'npc',
      calm: ['Item 1. Dissolution. Carried. I have it here.', 'A copy to Finance, as usual. As usual.', 'I filed it. I file everything. It’s what I’m for.'],
      suspicious: ['You. The chip one.', 'Hello, bird.', 'You look like I feel.'],
      alarmed: ['I haven’t filed it! For the first time in my career, I haven’t filed it!', 'Mrs Yeo! Mrs Yeo, your… she’s gone.', 'The ferry! Is that her on the ferry?'],
      afterwards: ['Chip?', 'Go on. State chips. The state won’t miss one.', 'I shall minute this. I shall not file it.'],
    },
  ],

  lost: 'The operation was lost. The operative was not. Nothing is filed. Section G has no tomorrow; the operative has another go.',
  debrief: {
    standard:
      'DEBRIEF. Private Borovsky crossed on the last ferry with his warrant in his hand and his mug in his kitbag. S-197 met the boom at the harbour mouth at walking pace and stopped, gently; she will be towed back to Sandquay on Monday, and the Dartmouth file is in a bag of wet paper. The Marshal took the train. Section G was dissolved at ten o’clock by minute, and its wireless was not handed in, because by midnight there was nobody at the wireless. The skipper was at the wheel of the last ferry. He said good evening. She sat down.',
    compromised:
      'DEBRIEF. Section G was dissolved at ten o’clock by minute. Private Borovsky did not catch the last ferry; he caught the 07.05 in the morning, on the Marshal’s own warrant, and wrote that the tea on the train was worse. S-197 sailed with her file. The skipper was at the wheel of the last ferry. He said good evening. She sat down.',
  },

  intercept: {
    id: 'm6.intercept',
    heading: 'KOMMANDATURA · OFFICE OF THE ADJUTANT · MEMORANDUM · Subject: The Gull Question',
    body: ['1. There is one gull.', '2. I have counted.', '3. Leave him alone.', 'File closed. Reason: answered. Lt I. P. Voronova'],
    footnote: 'Delivered by hand, on time. Received by the Commandant, who has requested a posting inland.',
    alt: [
      {
        when: 'Compromised.',
        body: ['1. There is one gull.', '2. I have counted.', '3. It does not matter now. The file has gone.', 'Leave him alone. Lt I. P. Voronova'],
      },
      {
        when: 'The last ferry left without the warrant (V-4).',
        body: [
          'PONTOON GATE. RETURN OF PASSENGERS, LAST FERRY. Cpl. Dunayev.',
          '22.41 Pte Borovsky. Ticket, yes. Warrant, no. Stood aside. Rules.',
          '22.44 Lady, one. Suitcase, one. Heavy. Noted.',
          '22.45 Ferry departed. Borovsky, on pontoon. Correct.',
          '22.46 Gull, one. On rail. Paper, none. Regarded.',
        ],
        footnote: 'Minute by Lt Voronova: Pte Borovsky to take the 07.05. The warrant is in the Colonel’s tray. It always is.',
      },
      {
        // (the lead) The commoner loss: the warrant taken from the tray and still not in his hand at 22.45. The carbon
        // above would say "Paper, none" and "in the Colonel's tray" to a player who had it in the beak.
        when: 'The last ferry left with the warrant out of its tray and not in Borovsky’s hand.',
        body: [
          'PONTOON GATE. RETURN OF PASSENGERS, LAST FERRY. Cpl. Dunayev.',
          '22.41 Pte Borovsky. Ticket, yes. Warrant, no. Stood aside. Rules.',
          '22.44 Lady, one. Suitcase, one. Heavy. Noted.',
          '22.45 Ferry departed. Borovsky, on pontoon. Correct.',
          '22.46 Gull, one. Late. Regarded.',
        ],
        footnote: 'Minute by Lt Voronova: Pte Borovsky to take the 07.05. The Colonel’s tray is one warrant short. I have not asked the gull.',
      },
    ],
  },

  committee: [
    { when: 'Always.', text: 'Item 9. The Committee notes with surprise that Section G has been dissolved, and that it was not consulted.' },
    { when: 'Always.', text: 'One wireless ring, Section G issue, has been returned by way of a lobster pot. The Committee notes the saving of £11 4s.' },
    { when: 'Always.', text: 'Mrs Yeo has resigned. Her letter states that she has no preference, provided the result is the same. The Committee has minuted this and does not understand it.' },
    { when: 'The boom was raised.', text: 'A boom of 1940 has been raised by the custodian of Dartmouth Castle. The Committee was not aware that it owned a boom. It does not.' },
    { when: 'No food eaten.', text: 'The operative did not lunch. This is the only irregularity on his file. It is allowed to stand.' },
    { when: 'The last ferry left without the warrant.', text: 'A leave warrant was found in the Commandant’s in-tray at 22.45. The Committee notes that this is where leave warrants are kept.' },
    { when: 'The last ferry left with the warrant out of its tray.', text: 'A leave warrant left the Commandant’s in-tray by gull and was not delivered in time. The Committee observes that it still travelled faster than the minutes.' },
  ],

  personnel: [
    { id: 'm6.on_time', kind: 'citation', title: 'On Time', text: 'Delivered a leave warrant, by hand, before the last ferry. The first paper in this file to arrive on time.', when: 'The warrant given before 22.45.' },
    { id: 'm6.asked', kind: 'citation', title: 'Asked Nicely', text: 'Obtained a warrant by asking the Adjutant. She did not see this. She has seen it.', when: 'The warrant from Voronova’s window.' },
    { id: 'm6.dark', kind: 'citation', title: 'Lights Out', text: 'Blinded a searchlight at the decisive moment. One hit.', when: 'A hit on the searchlight glass.' },
    { id: 'm6.contribution', kind: 'citation', title: 'Contribution', text: 'Kept the light off Mrs Wimbush the whole way. Her contribution is recorded. So is his.', when: 'Mrs Wimbush never held in the light.' },
    { id: 'm6.unsignalled', kind: 'citation', title: 'Unsignalled', text: 'The Wing followed without being asked. Gristle has said nothing about it. Neither has the operative.', when: 'The Wing came without a signal.' },
    { id: 'm6.fasting', kind: 'citation', title: 'Standing Order 4 (Waived)', text: 'Did not eat. The only irregularity on file. Allowed to stand.', when: 'Nothing eaten.' },
    { id: 'm6.chip', kind: 'citation', title: 'State Chip', text: 'Accepted a chip from Mr Widger, freely given. The first.', when: 'The chip taken.' },
    { id: 'm6.saluted', kind: 'citation', title: 'Saluted', text: 'Was saluted by a sergeant-major of the Soviet Army on a public pontoon. Gulls do not return salutes. He did not.', when: 'The warrant given into Borovsky’s hand, in the Starshina’s sight.' },
    { id: 'm6.regarded', kind: 'reprimand', title: 'Regarded', text: 'Was regarded after dark on more than three occasions.', when: 'Spotted more than three times.' },
  ],

  sectionOrders: 'Part II Orders, 17.6.67. Pte Borovsky: to Odessa, on leave, by order of the Marshal. Pte Lapin: Colonel’s orderly; to accompany the Colonel inland (opera). Cpl. Dunayev: third stripe, not this month. Pte Osipov: thirty-four days. Pte Kulik: to sit down. Starshina Filin: section commended. District Return: thirtieth of thirty-one (Kommandatura staff thirty-first: one submarine, stopped).',
  borovskyFile: 'Last seen on the passenger ferry, with a ticket, a warrant, his mug, and a gull on the rail.',
  pot: 'Two mackerel, side by side. No note.',
  mothersNote: 'Satisfactory. More than satisfactory. Dorothy May Yeo.',
  garrisonNote: 'Him. (Lt Voronova: “Leave him alone.”)',

  // The closing screen (docs/story/missions/m6.md, Ending): what happened next, and less of it when Compromised.
  epilogue: {
    standard: [
      'The last ferry’s lights cross to Kingswear. Aboard: Private Borovsky, with a warrant and his mug; the skipper at the wheel; a woman with one suitcase.',
      'The last train leaves Kingswear at 22.48 with a Marshal in it. He has inspected the district.',
      'On the pontoon Lieutenant Voronova writes one line, and closes the file. Beside her a sergeant-major salutes something on the rail, and does not say what.',
      'Mr Widger offers a chip. He does not minute it.',
      'The wireless was not handed in at midnight. There was nobody at it.',
    ],
    compromised: ['The last ferry’s lights cross to Kingswear: the skipper at the wheel, and a woman with one suitcase.', 'Lieutenant Voronova closes the file.'],
    signed: 'D.M.Y.',
  },
  signs: 'D.M.Y.',
};
