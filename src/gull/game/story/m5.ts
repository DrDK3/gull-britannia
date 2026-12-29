/**
 * File 5: The Dachshund Exchange. The Higher Ferry, Tuesday 13 June 1967, 06.40, the first crossing.
 *
 * For the story: the other side uses Section G's own drop; the skipper for the wheel, mid-river; Voronova keeps her
 * word; and the film in the dog's collar is the Committee's own minutes. The twist lands here. Level brief:
 * docs/story/missions/m5.md.
 */
import { aloud, aside, say, type FileStory } from './types';

export const M5_STORY: FileStory = {
  id: 'm5',
  number: 5,
  title: 'The Dachshund Exchange',
  district: 'The Higher Ferry, mid-river',
  blurb: 'The Higher Ferry, first crossing. A wheel for a fisherman, and a dog with the post.',
  date: '1967-06-13',
  hour: '06.40',

  briefing: {
    file: 'SECTION G / FILE 5',
    dateline: 'DARTMOUTH · TUESDAY 13 JUNE 1967 · 06.40 HRS · THE HIGHER FERRY',
    brief:
      'The Kommandatura has proposed an exchange: the skipper for the wheel, mid-river, on the Higher Ferry’s first crossing. Lieutenant Voronova has written a protocol. Paragraph six has a net in it.\n\nA German officer is crossing too, with his dachshund. The dog’s collar carries this week’s post to Rostock, on film. Mother would like to read it.',
    orders: ['Collect the wheel from Mrs Wimbush.', 'Set it in the chalk circle, mid-river, and leave the circle.', 'Take the film from the dog before the train.', 'Bring it to the Dorothy May’s pot.'],
    dossier:
      'Operative SCRUMPY,\n\n' +
      'On Monday morning there was a typed note in the Dorothy May’s pot, addressed to the Dorothy May, both of her. Nobody but Section G has ever used that pot. The Adjutant is better at her job than her Colonel deserves.\n\n' +
      'She proposes an exchange: Mr Tozer for the wheel you took from S-197, on the Higher Ferry’s first crossing this morning, before the public is allowed aboard, mid-river. Her protocol runs to eleven paragraphs. The wheel is to be placed in a chalk circle beside the port paddle box. The prisoner then steps out of it. Paragraph six provides that the courier, which is to say you, is then to be detained, by a Private Kulik with a net on the ladder of the control tower. Be out of the circle smartly.\n\n' +
      'Kapitänleutnant Krull, of the East German Volksmarine, is crossing to catch the 07.05 from Britannia Halt with his dachshund, Comrade Coco. The travel permit is made out in the dog’s name; the Kapitänleutnant is entered under “accompanied by”. She barks in German, which means nobody listens to her. She carries the week’s post to Rostock in a canister on her collar, on microfilm. A dog cannot look up. A dog can smell lunch at some distance. Mrs Pascoe bakes from six.\n\n' +
      'The Colonel’s staff car will be on the slip, with the Marshal in it. It has not started since March. It has been pushed.\n\n' +
      'The film is to come to the Dorothy May’s pot, which, I find, is ours again.',
    signed: 'MOTHER, for the Committee',
  },

  objectives: [
    { id: 'wheel', text: 'Collect the wheel from Mrs Wimbush on the Floating Bridge roof' },
    { id: 'circle', text: 'Set the wheel in the chalk circle on the ferry, mid-river' },
    { id: 'released', text: 'See the skipper freed' },
    { id: 'film', text: 'Take the film from the dog’s collar before the 07.05' },
    { id: 'deliver', text: 'Deliver the film to the lobster pot on the Dorothy May' },
    { id: 'pasty', text: 'Optional: accept a pasty from Mrs Pascoe', optional: true },
    { id: 'service', text: 'Optional: let the Padre finish the service', optional: true },
  ],

  perches: {
    inn: { name: 'The Floating Bridge roof', hint: 'Mrs Wimbush, with the wheel.' },
    tower: { name: 'Ferry control tower', hint: 'The Padre’s pulpit, this morning. Kulik is on the ladder with a net.' },
    paddlebox: { name: 'Port paddle box', hint: 'The chalk circle is beside it.' },
    steamer: { name: 'Duke of Devonshire', hint: 'A paddle steamer at her buoy, with a view of the whole crossing.' },
    halt: { name: 'Britannia Halt', hint: 'The 07.05 leaves from here. So does the post.' },
    sill: { name: 'Mrs Pascoe’s sill', hint: 'Baking since six.' },
  },

  toasts: {
    train: 'Britannia Halt: 07.05',
    clock: 'Train leaves Britannia Halt',
    circle: 'Out of the circle',
    // (lastfiles, V-7) The plate over the wait for the dog, and the second chance's toast.
    ashore: 'Krull goes ashore at Kingswear',
    gate: 'Krull at Borovsky’s gate',
    held: 'Borovsky holds the dog',
    papers: 'Krull finds his papers',
    second: 'Mid-river is past. The return crossing, mid-river.',
  },

  radio: [
    {
      id: 'm5.start',
      when: 'The player takes control on the Floating Bridge roof.',
      lines: [
        say('mother', 'Morning, Scrumpy. There was a note in our pot. Typed. Addressed to the Dorothy May, both of her.'),
        say('mother', 'The skipper for the wheel, mid-river, first crossing. Their Lieutenant has written a protocol. I’ve read it. So should you.'),
      ],
    },
    {
      id: 'm5.wheel',
      when: 'The wheel collected.',
      lines: [aside('wimbush', 'Mind it, dear. I’ve grown fond of it.'), say('mother', 'Into the chalk circle by the paddle box. Then out of it, smartly. Paragraph six has a net in it.')],
    },
    {
      id: 'm5.dog',
      when: 'First sight of Comrade Coco.',
      lines: [
        say('mother', 'That’s Kapitänleutnant Krull and Comrade Coco. The dog has the post. A dog can’t look up. A dog can smell lunch.'),
        aside('mother', 'The permit is in the dog’s name. He is down as “accompanied by”. She barks in German, so nobody listens.'),
      ],
    },
    { id: 'm5.tagged_dog', when: 'Comrade Coco tagged.', lines: [say('mother', 'The collar has a canister on it. Rostock, by the 07.05 from Britannia Halt. I should like to read Rostock’s post.')] },
    { id: 'm5.smelt', when: 'Comrade Coco smells food in the beak for the first time.', lines: [say('mother', 'She’s smelt your lunch. She’ll follow it anywhere she can walk. Which is a use for lunch.')] },
    {
      id: 'm5.pasty',
      when: 'A pasty taken from Mrs Pascoe’s sill.',
      lines: [aloud('pascoe', 'Again? Take it, then. Go on. Whatever it’s for.'), say('mother', 'She gave it you. I shall send her something. I don’t know what one sends.')],
    },
    {
      id: 'm5.padre',
      when: 'The ferry mid-river.',
      lines: [say('padre', 'Dearly beloved. We are gathered here on a car ferry.'), say('gristle', 'Not now, Padre.', 'flavour'), say('padre', 'Especially now.', 'flavour')],
    },
    {
      id: 'm5.staff_car',
      when: 'A first pass within 50 m of the staff car on the Dartmouth slip, or ninety seconds in.',
      lines: [
        aside('mother', 'The Colonel’s staff car is on the slip. It was pushed there, by No. 4 Section, with the Marshal in it. He has asked to be pushed again.'),
        aside('mother', 'Their sergeant-major passed his course on the first morning. It has been extended until Friday. Initiative was not expected.'),
      ],
    },
    { id: 'm5.marshal', when: 'First pass over the Dartmouth slip.', lines: [aloud('marshal', 'Keep your word, Lieutenant. I want my tea.'), aside('mother', 'The Marshal is in the staff car. It hasn’t started. He seems content.')] },
    {
      id: 'm5.circle',
      when: 'The wheel set down in the circle.',
      lines: [aloud('voronova', 'Wheel: received. Prisoner: released. Courier…'), say('mother', 'She’s stopped reading. Get out of the circle.', 'urgent')],
    },
    {
      id: 'm5.released',
      when: 'The skipper steps out of the circle.',
      lines: [aloud('skipper', 'Morning. Tell her the tide’s on the make.'), say('mother', 'Noted.'), say('mother', 'Now the dog.')],
    },
    {
      id: 'm5.folded',
      when: 'On the way out Kulik has his net folded (ninth, Z-10).',
      lines: [aloud('kulik', 'Eight. Nine. Folded. …Nobody speak to me.')],
    },
    {
      id: 'm5.refold',
      when: 'A long call by the tower while the net is folded: Kulik loses count (ninth, Z-10).',
      lines: [aloud('kulik', 'Eight… no. One. Two. …Who was that?'), say('mother', 'It takes him nine folds. That’s two seconds more for you in the circle. Don’t spend them.')],
    },
    {
      id: 'm5.second',
      when: 'Mid-river passes on the way out without the wheel: the exchange is put to the return crossing (lastfiles, V-7).',
      lines: [
        aloud('voronova', 'Paragraph nine. If the wheel is not received mid-river, it is received mid-river on the return.'),
        say('mother', 'A second go. She turns round once Krull is off. Land on her at Kingswear while she’s still. The 07.05 still leaves at 07.05.'),
      ],
    },
    {
      id: 'm5.wait',
      when: 'The skipper freed, the dog still aboard, and the gull on its feet a while (lastfiles, V-7: the wait, with a choice).',
      lines: [say('mother', 'Krull goes ashore at Kingswear, through Borovsky’s gate. Or the dog might like lunch. Mrs Pascoe is baking.')],
    },
    { id: 'm5.netted', when: 'Kulik’s net comes down on the gull.', lines: [aloud('kulik', 'I’ve got it! Lieutenant, I’ve… do I keep it?'), say('mother', 'Paragraph six. I did mention it.', 'urgent')] },
    { id: 'm5.borovsky', when: 'Near Borovsky at the Kingswear gate.', lines: [aloud('borovsky', 'Here. A crust. Do not tell the Corporal. Do not tell anyone. Do not tell Mama.')] },
    { id: 'm5.borovsky_hold', when: 'Borovsky holds the dog by the collar while the gull takes the film.', lines: [aloud('borovsky', 'Sit. Sitz. Good dog. I see nothing. Good dog.')] },
    { id: 'm5.got_film', when: 'The film in the beak.', lines: [say('mother', 'Rostock’s post. The Dorothy May’s pot, please. Mind the mist.')] },
    { id: 'm5.krull', when: 'Krull finds the canister empty.', lines: [aloud('krull', 'It planned for the dog. Nobody plans for the dog.')] },
    { id: 'm5.krull_told', when: 'Krull finds the canister empty, and the gull is too far off to read it over his head.', lines: [say('mother', 'Krull has opened the canister. He says nobody plans for the dog. Somebody did.')] },
    { id: 'm5.train', when: 'One minute before the 07.05.', lines: [say('mother', 'The train is in. One minute.', 'urgent')] },
    {
      id: 'm5.delivered',
      when: 'The film in the pot.',
      lines: [
        say('mother', 'Received.'),
        say('mother', 'It isn’t Kommandatura business. It’s ours. The Committee’s minutes for April. Item 7.'),
        say('mother', 'Section G to be wound up as uneconomic. Assets for disposal, listed. The list. A carbon to Finance, by Mr Widger, as usual.'),
        say('mother', 'Nobody sold us, Scrumpy. We were minuted.'),
      ],
    },
    {
      id: 'm5.compromised',
      when: 'Netted, the exchange broken, the film gone on the train, or Lockdown.',
      lines: [say('mother', 'That’s that. The Marshal has let the skipper go regardless. He wanted his tea.'), say('mother', 'Come home, Scrumpy.')],
    },
    {
      id: 'm5.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission): Lockdown is one incident away.',
      lines: [say('mother', 'The Adjutant is closing her protocol. One more fuss and the dog goes into Krull’s arms for good.', 'urgent')],
    },
  ],

  barks: [
    {
      who: 'voronova',
      role: 'guard',
      calm: [
        'Paragraph three. The prisoner stands in the circle. Thank you, Mr Tozer.',
        'Six minutes forty, the crossing. I have timed it twice.',
        'The courier will be a gull. I have allowed for a gull.',
        'Kulik, the net is for paragraph six. Not before paragraph six.',
        'Dorothy May. Both of her. I was right about that also.',
        'Osipov, stand where I put you. That is where I put you.',
      ],
      suspicious: ['There. On the paddle box. That one.', 'It is early. It is also punctual. I respect that.', 'It has the wheel. Good. Paragraph four.', 'It is looking at the dog. Why is it looking at the dog?', 'Stay where I can count you.', 'The ring. Left leg. Good morning.'],
      alarmed: ['Paragraph six! Kulik!', 'The canister! Kapitänleutnant, the collar!', 'It has broken the protocol! I wrote the protocol!', 'Close the gates! Both gates!', 'Not the dog. Not the DOG.', 'Sergeant! …There is no sergeant. Corporal!'],
      afterwards: ['The courier was not detained. On instruction.', 'I would have. I record that I would have.', 'Paragraph eleven: conclusion. There is no paragraph twelve.', 'The Marshal wanted his tea. He has his tea.', 'It looked at me. It knew the protocol.', 'Next time, I shall write a longer one.'],
      extra: { protocol: ['Wheel: received. Prisoner: released. Courier…'], search: ['The deck. The tower. The paddle boxes.', 'Where is it? It is on the ferry. It must be.'], lost: ['Gone, into the mist.', 'Gone. On schedule.'] },
    },
    {
      who: 'dunayev',
      role: 'guard',
      calm: [
        'Prisoner. One. Flask. One.',
        'Circle. Chalk. Correct.',
        'Mr Tozer. Stand in the circle. Thank you.',
        'Six minutes forty. Then Kingswear. Then breakfast.',
        'Mist. Visibility, poor. Noted.',
        'The paddles are loud. I do not like loud.',
        'Starshina. Course. Passed. First morning. Extended. Correct.',
      ],
      suspicious: ['Gull. Paddle box. One.', 'That gull. The boat nine gull.', 'It is looking at the prisoner. Or the flask.', 'Kulik. Ready. Not yet. Ready.', 'Not on the protocol. Watched anyway.', 'Hm. It knows where the circle is.'],
      alarmed: ['Halt! Gull! Halt!', 'The dog! It is at the dog!', 'Kulik! Now! No, now!', 'Gates! Shut the gates!', 'It has the canister! The canister!', 'After it! Mind the paddles!'],
      afterwards: ['Exchange complete. Gull, not detained. Noted.', 'Gone. Into the mist. Noted.', 'There will be a form. About the dog.', 'Breakfast. Late. Noted.', 'Prisoner released. Flask also released.', 'Kulik. Fold the net. Properly.'],
      extra: { search: ['The deck. Left to right.', 'Under the cars. There are no cars. Under the deck.'], lost: ['Lost. In mist. Noted.'] },
    },
    {
      who: 'osipov',
      role: 'guard',
      calm: [
        'Thirty-seven days. Then it is somebody else’s ferry.',
        'The Starshina passed Initiative before lunch. They have extended it, for initiative.',
        'We pushed the staff car to the slip. The Marshal waved. Lapin bowed. Nobody started it.',
        'A ferry with paddles. I have guarded worse. A cheese depot.',
        'Stand still and nothing is your fault. Even on a ferry.',
        'The dog is the only one here with sense. She is asleep.',
        'A fisherman for a wheel. Fair. I would want the fisherman.',
        'Kulik. The net is not a hat.',
      ],
      suspicious: ['Gull, port side. Not my side.', 'I see it. I am choosing not to have seen it.', 'It is only looking at the dog. Dogs are looked at.', 'Hm. That one again. Good morning.', 'Steady, Kulik. It is a gull, not a general.', 'Report a gull on a ferry and you fill in two forms.'],
      alarmed: ['Now it is my side. Halt!', 'The dog! Somebody hold the dog!', 'Shoo! By order! Which order? An order!', 'Not over the side! Nobody over the side!', 'After it! At a regulation pace!', 'Kulik, the net! The NET!'],
      afterwards: ['Nothing happened. Agreed? Agreed.', 'Write: wind. And mist. Write mist.', 'Thirty-seven days. Still thirty-seven.', 'The bird kept its word. Better than some.', 'The Lieutenant will want it in triplicate.', 'A good turn, that. Do not write that down.'],
    },
    {
      // On the control tower's ladder with the net for paragraph six (game id kulik). His kinds of guard line are as
      // before; these are what he says in earshot.
      who: 'kulik',
      role: 'npc',
      calm: [
        'We pushed the car to the slip. Six of us. The Marshal waved.',
        'Is pushing it off also us?',
        'The net is for paragraph six. I have read paragraph six. Twice.',
        'No Starshina, no Lapin. Just me and a net. And Osipov.',
      ],
      suspicious: ['Is that the courier? It is a gull. Is the courier a gull?', 'Not yet. Paragraph six. Not yet.', 'It looked at the net. I looked at the net. We understand each other.'],
      alarmed: ['Paragraph six! Is it six yet?', 'Got it! …Not got it!', 'The dog! Somebody mind the dog!'],
      afterwards: ['I didn’t net it. On instruction. I was relieved.', 'Was that my fault? The Marshal says not.', 'I shall write to my mother about the ferry. Not the net.'],
    },
    {
      who: 'krull',
      role: 'npc',
      calm: ['Coco. Sitz. …The travel permit is in her name. She does not sit for an escort.', 'The 07.05 to Paignton, then the post to Rostock. Rostock will not reply.', 'This ferry has paddles. Nobody told me it has paddles.', 'Coco does not like boats. Coco does not like anything without pastry.'],
      suspicious: ['Coco smells something. Coco always smells something.', 'Why is that gull following my dog?', 'Lieutenant, is a gull permitted near the post?'],
      alarmed: ['Coco! The canister!', 'That is diplomatic post! That is a GULL!', 'Coco, komm! …She is eating. She will not come.'],
      afterwards: ['It planned for the dog. Nobody plans for the dog.', 'I will write to Rostock. On paper. Carried by me.', 'Coco had a pasty. Coco is content. I am not.'],
    },
    {
      who: 'skipper',
      role: 'npc',
      calm: ['Morning.', 'Tide’s on the make.', 'Mist’ll burn off by eight.'],
      suspicious: ['There he is.', 'Mind the paddle, boy.', 'Put it in the circle and go.'],
      alarmed: ['Go on. Out of it.', 'Mind the net.', 'Off you go.'],
      afterwards: ['Tell her the tide’s on the make.', 'I’ll have the boat back by noon.', 'Thank the bird for me. She won’t.'],
    },
    {
      who: 'grushkov',
      role: 'npc',
      calm: ['I do not negotiate with birds!', 'This is the Lieutenant’s exchange. I am only standing here.', 'Six minutes forty. MY ferry, by the way.'],
      suspicious: ['Is it late? It is late.', 'Is that it? Is that the bird? It is small.', 'Lieutenant, I want it understood I do not negotiate.'],
      alarmed: ['The DOG? Why the dog?!', 'Stop it! Without negotiating!', 'Paragraph six! Whatever paragraph six is!'],
      afterwards: ['A triumph of firmness.', 'We have the wheel. I negotiated nothing.', 'Wind. And mist. Write it.'],
    },
    {
      who: 'borovsky',
      role: 'npc',
      calm: ['Ferry gate, Kingswear side. Strength: one.', 'Dear Mama. Leave is coming. In due course.', 'Here, gulls. A crust. Do not tell anyone.'],
      suspicious: ['You. Good morning. You look tired.', 'Do not do it on the ferry. Not today.', 'Is that the wheel? You have the wheel?'],
      alarmed: ['Sit. Sitz. Good dog.', 'I see nothing! I have always seen nothing!', 'Corporal, a gull! It is gone. Sorry.'],
      afterwards: ['Here. A crust. Do not tell the Corporal.', 'I held a dog. That is all I did.', 'Dear Mama. Today I helped. I will not say whom.'],
    },
  ],

  lost: 'The operation was lost. The operative was not. Nothing is filed, and the ferry crosses again in twenty minutes.',
  debrief: {
    standard:
      'DEBRIEF. Mr Tozer is home, and the tide was on the make. The film was not Kommandatura business. It was ours: the Committee’s minutes for April, Item 7, Economies. Section G to be wound up as uneconomic; its assets listed for disposal. That list is Annex A. Mr Widger takes the Committee’s minutes and files for Finance, and he filed a carbon with Finance, as he files everything. Nobody sold us. We were minuted. The Committee meets on Friday to dissolve Section G. S-197 sails on Friday evening with the Kommandatura’s Dartmouth file. And Borovsky’s leave is still in the Colonel’s in-tray.',
    compromised:
      'DEBRIEF. Mr Tozer is home: the Marshal let him go regardless, because he wanted his tea. The film went to Rostock on the 07.05. Mother has learned what was on it in the simplest way: she asked the Committee for its April minutes and was told she could not have them, which told her. Item 7: Section G to be wound up, its assets listed for disposal. That list is Annex A. The Committee meets on Friday to dissolve Section G. S-197 sails on Friday evening with the Kommandatura’s Dartmouth file. Borovsky’s leave is still in the Colonel’s in-tray.',
  },

  intercept: {
    id: 'm5.intercept',
    heading: 'KOMMANDATURA · OFFICE OF THE ADJUTANT · RECORD OF AN EXCHANGE · 13.6.67',
    body: [
      '06.31 Staff car brought to the slip, by No. 4 Section, by hand, the Marshal in it. Engine not used.',
      '06.40 Ferry departed. Present: the Adjutant, Cpl. Dunayev, Pte Osipov, Pte Kulik (net), Kptlt Krull (and dog), the prisoner (and flask).',
      '06.43 Courier arrived. A gull. As anticipated.',
      '06.44 Wheel received. Prisoner released.',
      '06.44 Paragraph six not carried out, on the Marshal’s instruction of 06.38, from the car.',
      '06.52 Diplomatic post found to be absent from the dog.',
      'I record that I would have carried out paragraph six. I record also that the courier kept to every paragraph that concerned it. Lt I. P. Voronova',
    ],
    footnote: 'Attached, a complaint to Rostock from Kptlt Krull: It planned for the dog. Nobody plans for the dog.',
    alt: [
      {
        when: 'The film went on the train.',
        body: ['06.31 Staff car brought to the slip, by hand. Engine not used.', '06.40 Ferry departed.', '06.44 Wheel received. Prisoner released, on the Marshal’s instruction.', '07.05 Diplomatic post despatched to Rostock, intact.', 'The courier was not detained. I record that I would have. Lt I. P. Voronova'],
        footnote: 'Attached, a note to Rostock from Kptlt Krull: Post delivered. Dog well. The dog wishes it recorded that the gull was rude.',
      },
    ],
  },

  committee: [
    { when: 'Always.', text: 'The Committee notes that a member of its staff has been reading its minutes, and asks how.' },
    { when: 'Always.', text: 'A wheel, enemy property, has been exchanged for a fisherman, Section G property. The Committee is unable to value either.' },
    { when: 'The pasty was given.', text: 'One pasty was received from a member of the public as a gift. The Committee has no procedure for gifts and will draft one.' },
    { when: 'The Padre finished the service.', text: 'The Committee has received a complaint from St Saviour’s about an unauthorised service on a car ferry. It has passed it to the Padre.' },
  ],

  personnel: [
    { id: 'm5.paragraph_six', kind: 'citation', title: 'Paragraph Six', text: 'Left the chalk circle before the protocol could finish its sentence.', when: 'Out of the circle within two seconds.' },
    { id: 'm5.pastry', kind: 'citation', title: 'Pastry', text: 'Obtained diplomatic post in exchange for one pasty. The rate is noted.', when: 'The film taken while the dog ate the pasty.' },
    { id: 'm5.good_dog', kind: 'citation', title: 'Good Dog', text: 'Took the film from a collar held by a Soviet private, who saw nothing.', when: 'The film taken while Borovsky held the dog.' },
    { id: 'm5.amen', kind: 'citation', title: 'Amen', text: 'Allowed the Padre to finish. The Committee was not consulted and has a view.', when: 'The service finished.' },
    { id: 'm5.word', kind: 'citation', title: 'Kept to the Protocol', text: 'Kept to every paragraph that concerned it. The Adjutant has recorded this. So, now, have we.', when: 'The exchange made before the film was touched.' },
    { id: 'm5.not_my_side', kind: 'citation', title: 'Not My Side', text: 'Worked a ferry guarded by Private Osipov, who chose not to have seen it. Recorded here as a citation, and there as nothing.', when: 'Never seen by Osipov.' },
    { id: 'm5.netted', kind: 'reprimand', title: 'Netted', text: 'Was detained under paragraph six for three seconds. Paragraph six was mentioned in the dossier.', when: 'Netted by Kulik.' },
  ],

  sectionOrders: 'Staff car brought to the Higher Ferry slip by hand (Pte Lapin, Pte Kulik and others); engine not used. Starshina Filin: course passed on the first morning; extended to Friday. Pte Kulik: paragraph six not carried out, on instruction. District Return: thirty-first of thirty-one.',
  borovskyFile: 'Posted to the Kingswear ferry gate. Observed feeding a gull a crust. Denies it. The gull also denies it.',
  pot: 'A roll of microfilm, and the tide table for June with the morning tides ringed in pencil.',
  mothersNote: 'Kept his word, which is more than the Committee did. Reuben is home.',
  garrisonNote: 'The courier. (Lt Voronova: “It kept to the protocol.”)',
};
