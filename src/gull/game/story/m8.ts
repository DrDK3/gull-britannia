/**
 * File 8: Casemate Closed. The Old Battery at Dartmouth Castle, Wednesday 14 June 1967, 15.24. A file that is found,
 * not issued: it opens the first time the gull goes in at one of the battery's embrasures in free flight
 * (src/gull/game/free.ts, src/gull/game/passages.ts).
 *
 * For the story: the garrison has taken over the battery's lease (the restaurant's, since 1955) for its paperwork
 * (D123). Its archivist, Junior Sergeant Pichugin, has not been relieved since March and is glad of any visitor. He is
 * reading the garrison's file on the operative aloud at his table, and at 15.28 the van takes it to Plymouth. He is
 * also, by order, custodian of the Ministry's exhibit, the 64-pounder of 1861 in the next casemate: anything that
 * happens to the gun, he goes to see, and enters. Between the two is the window. Between 3 and 13 June (Files 3 to 5)
 * the skipper was held; by the 14th he is back on the Dorothy May, after bass off the castle steps.
 */
import { aloud, aside, say, type FileStory } from './types';

export const M8_STORY: FileStory = {
  id: 'm8',
  number: 8,
  title: 'Casemate Closed',
  district: 'The Old Battery',
  blurb: 'Found in the field. The garrison’s archive is in the castle’s casemates, and so is a file with your name on it.',
  date: '1967-06-14',
  hour: '15.24',

  briefing: {
    file: 'SECTION G / FILE 8',
    dateline: 'DARTMOUTH CASTLE · WEDNESDAY 14 JUNE 1967 · 15.24 HRS · THE OLD BATTERY',
    brief:
      'The garrison keeps its archive in the Old Battery. Junior Sergeant Pichugin keeps the archive, and has not been relieved since March.\n\nHe is reading a file aloud at his table. It is ours: on you. At 15.28 the van takes it to Plymouth.\n\nHe minds the Ministry’s gun of 1861 as well. Whatever happens to the gun, he goes to see.',
    orders: ['Look at the archivist, next door.', 'Put the gun out of true. He will go to it.', 'Take the file off his table.', 'Out by the stair to Mr Tozer’s pot, before 15.28.'],
    dossier:
      'Scrumpy,\n\n' +
      'You were not sent. You went in by an embrasure, which Mr Widger tells me is not what they are for. Since you are there:\n\n' +
      'The Old Battery was built in 1861 for three 64-pounders, and was let to the town as a restaurant in 1955. In 1963 the Kommandatura took the lease for its paperwork. The casemates are its archive. The gun in the south-west casemate stayed, because the Ministry would not sign for its removal, and the garrison will not sign for anything it did not bring.\n\n' +
      'The archive is kept by Junior Sergeant Arkady Pichugin. He was posted there in March for a fortnight. Nobody has come for him. He reads the files aloud, to keep his voice. He is, by a standing order he wrote himself, custodian of the exhibit: every movement of the gun is to be entered on Form 64/1861. He has entered none. It has not moved since 1904.\n\n' +
      'The file on his table this afternoon is the garrison’s file on you. It is going to Plymouth in the van at 15.28. I would rather it did not. I would rather read it.\n\n' +
      'If he sees you with it, he will ask for it back, politely, and you will give it to him, because he will thank you. Do not let him.\n\n' +
      'Mr Tozer is off the castle steps after bass. The pot is aft, as always.',
    signed: 'For the Committee, which does not know',
  },

  objectives: [
    { id: 'scout', text: 'Look at the archivist, next door ({scout})' },
    { id: 'gun', text: 'Put the Ministry’s gun out of true: he will go to it' },
    { id: 'file', text: 'Take the file off his table while he is at the gun' },
    { id: 'out', text: 'Out by the stair, and to the pot on the Dorothy May' },
    { id: 'unthanked', text: 'Optional: do not let him thank you', optional: true },
  ],

  perches: {
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'Mr Tozer, after bass. The pot is aft.' },
  },

  toasts: {
    plate: 'Van for Plymouth',
    van: 'The van will leave without it',
    gun: 'The exhibit: six degrees out of true',
    again: 'The exhibit: eleven degrees out of true',
    busy: 'He is at the gun, with the book',
    back: 'He has finished his entry',
    caught: 'He has it back. He thanked you',
    put: 'He has filed it again',
    already: 'He is at the gun already',
  },

  radio: [
    {
      id: 'm8.found',
      when: 'Free flight: the first time the gull goes in at one of the battery’s ways in. What the place is, and the file found and kept, in one line (Y-17).',
      lines: [say('mother', 'The Old Battery: the garrison’s archive. There is a file in it with your name on. It is in the cabinet. Open it now, or fly on.')],
    },
    {
      id: 'm8.start',
      when: 'The file opens, in the south-west casemate beside the gun.',
      lines: [say('mother', 'The Old Battery. The garrison’s archive. Nobody has visited since March, and it shows.'), say('mother', 'The archivist is next door, reading aloud. Have a look at him first.')],
    },
    { id: 'm8.scout', when: 'The archivist in plain view, through his doorway, not yet looked at.', lines: [say('mother', 'There. Junior Sergeant Pichugin. Look at him: {scout}.')] },
    {
      id: 'm8.tagged',
      when: 'The archivist is looked at: what he is reading, and his gun.',
      lines: [
        say('mother', 'That is our file he is reading. It is on you. He has got as far as your weight, and it is wrong.'),
        say('mother', 'He minds the Ministry’s gun too, by order. Put it out of true and he goes to it. It is in the casemate you came in by.'),
      ],
    },
    {
      id: 'm8.gun',
      when: 'The gun is put out of true while he is at his table.',
      lines: [aloud('pichugin', 'The exhibit? Who has moved the exhibit?'), say('mother', 'Let him by. When he is at the gun, the table is yours.')],
    },
    { id: 'm8.go', when: 'He has reached the gun and has the book open (the first time).', lines: [say('mother', 'He is at the gun, with the book. The table. Go.')] },
    {
      id: 'm8.taken',
      when: 'The file is in the beak for the first time.',
      lines: [say('mother', 'Got it. Out by the stair to the roof, then to Mr Tozer’s pot. Before he has blotted his entry.')],
    },
    {
      id: 'm8.pen',
      when: 'The first time at the gun, a few seconds in (seeded): he has not got his pen, and goes back to his table for it (Y-6).',
      lines: [aloud('pichugin', 'My pen. Who has moved my pen?'), say('mother', 'He has gone back for his pen. Stay by the gun and let him by. He will not enter a thing without it.')],
    },
    { id: 'm8.again', when: '(latefiles) The gun shoved a second time, while he is back at his table for his pen.', lines: [say('mother', 'Eleven degrees. That is a second entry, and he rules his own lines. Now let him by.')] },
    { id: 'm8.penfound', when: 'He has his pen, at his table, and goes back to the gun.', lines: [aloud('pichugin', 'There. Under File Number One. Of course.')] },
    { id: 'm8.back', when: 'He starts back from the gun with the file still on his table.', lines: [say('mother', 'He has finished his entry. The gun again, Scrumpy. He will not mind. He never minds.')] },
    {
      id: 'm8.caught',
      when: 'He sees the gull with the file, and takes it back.',
      lines: [aloud('pichugin', 'Ah. No. That one is not for lending. Thank you.'), say('mother', 'He has it back, and he thanked you. The gun again. Then be quicker.')],
    },
    {
      id: 'm8.how',
      when: 'The file taken back twice, or two windows missed: Mother says how, once.',
      lines: [say('mother', 'Wait at the gun until he has the book open. Then the passage, his door, the table. Out by the stair before he turns round.')],
    },
    { id: 'm8.put', when: 'The file is put down loose and he files it again.', lines: [say('mother', 'You put it down, and he has filed it again. He files everything. The gun, then.')] },
    { id: 'm8.thief', when: 'He comes back to his table and the file is not on it.', lines: [aloud('pichugin', 'File number one, gulls. File number one, gulls? I had it a moment ago.')] },
    { id: 'm8.roof', when: 'Out on the roof with the file for the first time.', lines: [say('mother', 'On the roof. Mr Tozer is off the castle steps, below the church. The pot is aft.')] },
    { id: 'm8.skipper', when: 'In the air with the file for the first time, the radio quiet.', lines: [say('skipper', 'Bass are in. Don’t drop it in the water.', 'flavour')] },
    { id: 'm8.eat', when: 'The lead tries to eat the file.', lines: [say('mother', 'Standing Order 2. It is about you, which makes it worse.')] },
    {
      id: 'm8.visitor',
      when: 'He sees the gull for the first time, with nothing in its beak (said aloud).',
      lines: [aloud('pichugin', 'A visitor. Sit, sit. Nobody comes. I will read you the good part.')],
    },
    { id: 'm8.gristle', when: 'A little after the start, the radio quiet: colour from the Wing.', lines: [aside('gristle', 'Archive. Cushiest posting in Devon. I applied. They said I was the wrong sort of bird.')] },
    { id: 'm8.two', when: 'Two minutes to the van, the file not yet out.', lines: [say('mother', 'Two minutes to the van. The file, Scrumpy.')] },
    { id: 'm8.one', when: 'One minute to the van, the file not yet out.', lines: [say('mother', 'One minute. I can hear it on the castle road.', 'urgent')] },
    {
      id: 'm8.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission).',
      lines: [say('mother', 'He is cross now, in his way. It is only paperwork. The van is what loses this.', 'urgent')],
    },
    {
      id: 'm8.read',
      when: 'The turn: the file is in the pot, and the gull is still. Mother has read it.',
      lines: [
        say('mother', 'Mr Tozer has it. He is not reading it.'),
        say('mother', 'He is reading it. Your weight is wrong by a pound. They have you as two different gulls. Good.'),
        say('mother', 'Page one, in his hand: “The subject is very polite.” Noted.'),
      ],
    },
    {
      id: 'm8.compromised',
      when: '15.28, and the file still in the battery: the van has it.',
      lines: [say('mother', 'The van. The file is on its way to Plymouth. They will get your weight wrong there too.', 'urgent'), say('mother', 'Come away. He will be glad of you another day.')],
    },
  ],

  barks: [
    {
      who: 'pichugin',
      role: 'guard',
      calm: [
        '“The subject eats chips.” Underlined. Twice.',
        'Page forty. “The subject was seen on a sentry’s teacup.” A sentry’s teacup.',
        'Relieved in a fortnight, they said. In March.',
        'Form 64 stroke 1861. Movements of the exhibit: none. Good.',
        'I read them aloud. Otherwise I forget how my voice goes.',
        'The tea is in the magazine. Nothing else is in the magazine.',
      ],
      suspicious: [
        'Is someone there? Please be someone.',
        'A step in the passage. Nobody steps in the passage.',
        'Hello? The archive is open. It is always open.',
        'Did the exhibit move? It moved. Did it move?',
        'Something in the doorway. Feathered, I think.',
        'If you are the relief, you are very small.',
      ],
      alarmed: [
        'Not that file! Any other file!',
        'Comrade gull! That is classified!',
        'Put it down, please! I have to sign for it!',
        'Stop! Thief! Gently! It is old paper!',
        'That is going to Plymouth! At twenty-eight minutes past!',
        'Please! I will be in the report! I write the report!',
      ],
      afterwards: [
        'Gone. I shall enter it. Under what?',
        'No harm done. Some harm done. Enter it.',
        'Back to the table. Page forty-one.',
        'A visitor. Nobody will believe me. I shall write it down.',
        'Tea. That is what this needs.',
        'If the van asks, I was reading.',
      ],
      extra: {
        gun: ['Six degrees! Six degrees out of true!', 'The exhibit! Who has moved the exhibit?', 'Again? It has not moved since 1904!'],
        entry: ['Entered. Initialled. Blotted.', 'Movement, one. Cause: unknown. Possibly the tide.', 'Square again. As built. As the Ministry left it.'],
        visitor: ['A visitor. Sit, sit. Nobody comes.', 'You may stay. Do not touch the files.', 'Shall I read to you? This one is about a gull.'],
        theft: ['File number one, gulls? I had it a moment ago.', 'The file. The file has gone. The file was here.'],
        recover: ['Ah. Back in its place.', 'Paper on the floor. Not in my archive.'],
        pooped: ['The vault drips. It has always dripped.', 'Damp. I shall enter it.', 'Again, the vault. Form 12.'],
      },
    },
    {
      who: 'kulik',
      role: 'guard',
      calm: [
        'Waiting for the van. Or is the van waiting for me? No. I am waiting.',
        'Is this the castle or the church? Both. Is that allowed?',
        'The sergeant says the archivist is lonely. I said hello once. He read to me.',
        'If I sit on the wall, is that sitting at my post?',
        'Twenty-eight minutes past. Or eighteen. Twenty-eight.',
        'The sea is very big here. I did not order it.',
      ],
      suspicious: [
        'Was that a gull? At the window? The gun window?',
        'Something went in. I think. I have not seen it come out.',
        'Is a gull a visitor? Do I sign it in?',
        'There is a bird on the roof. Is that ours?',
        'Osipov, did you see? No, you would not have.',
        'Hello? Junior Sergeant? Was that you, or a bird?',
      ],
      alarmed: [
        'It has a file! A gull with a file!',
        'Stop! I think! Stop?',
        'That is the archive’s! I think it is the archive’s!',
        'After it! Which way is after?',
        'Junior Sergeant! Your file is flying!',
        'Halt! Please! I have the van to wait for!',
      ],
      afterwards: [
        'It went. I did not stop it. I was waiting for the van.',
        'Do I write it down? Who reads what I write down?',
        'Gone over the church. That is not my church.',
        'Back to the wall. Back to standing by the wall.',
        'I saw nothing. I saw a little.',
        'The van will be here soon. Then it is the van’s problem.',
      ],
    },
    {
      who: 'osipov',
      role: 'guard',
      calm: [
        'Thirty-six days. The archivist has done ninety and nobody counts his.',
        'A castle. Every country has one and nobody knows what for.',
        'Stand by the van’s place and you are working. First rule.',
        'He reads to the gulls. I have heard worse company.',
        'Plymouth. Everything goes to Plymouth and nothing comes back.',
        'The gun has not moved since 1904. Neither have I, today.',
      ],
      suspicious: [
        'A gull in the battery. Not my battery.',
        'I see it. I am choosing not to have seen it.',
        'Something with a beak went in at the gun hole.',
        'If it is the relief, it has come in by the wrong door.',
        'Kulik, do not point. Pointing is a report.',
        'There is a draught in there with feathers.',
      ],
      alarmed: [
        'Gull with paper! I saw it! I am sorry I saw it!',
        'That is the van’s file! Somebody tell the van!',
        'Kulik! Do something! Not that!',
        'Halt, bird! Write: halt!',
        'Over the roof! It has the archive!',
        'It is going to the fishing boat! Of course it is!',
      ],
      afterwards: [
        'Write: wind. Always write wind.',
        'It was never here. Paper blows about.',
        'Not my file. Not my gull. Not my arc.',
        'Thirty-six days. Thirty-five tomorrow.',
        'The van will sign for what is in the tray. What is in the tray is nothing.',
        'He will be sad. He will make tea about it.',
      ],
    },
    {
      who: 'skipper',
      role: 'npc',
      calm: ['Bass are in. They always are when nobody is fishing.', 'Tide’s making. She’ll swing presently.', 'Castle steps. Quiet water. Quiet afternoon. So far.'],
      suspicious: ['That gull’s carrying.', 'Something coming over the church.', 'Here he comes. Mind the lines.'],
      alarmed: ['Not on the bait.', 'Mind the boom, you daft bird.', 'In the pot. Not the bait box.'],
      afterwards: ['That’s in the pot, then.', 'I’ll not read it. I’ll read it.', 'Back to the bass.'],
    },
    {
      who: 'garrison',
      role: 'npc',
      calm: ['Van to the castle, archive, one tray. Then Plymouth.', 'The castle road is no road. It is a goat with tarmac.', 'Twenty-eight minutes past, he said. He says it every week.'],
      suspicious: ['A gull on the battery. They nest in the guns.', 'Did that bird have something?', 'Odd. A gull at the gun window.'],
      alarmed: ['Bird with a file!', 'Archive! Your file!', 'Stop that gull! The paper one!'],
      afterwards: ['Tray is empty. Sign for empty.', 'Plymouth will not notice. Plymouth never notices.', 'Back to the van.'],
    },
  ],

  debrief: {
    standard:
      'File No. 1 (Gulls), the Kommandatura’s file on the operative, was removed from the Old Battery at about 15.26 and is in the Dolphin’s back room. It gives the operative’s weight wrongly by a pound and describes two different gulls, both polite. The van left at 15.28 with an empty tray, for which the driver signed. The exhibit is square. Junior Sergeant Pichugin has entered everything.',
    compromised:
      'At 15.28 the van left the castle for Plymouth with File No. 1 (Gulls) in its tray. The archivist signed it out, with regret, and read the last page aloud to the driver. Plymouth will now know the operative’s weight, wrongly. Section G’s own file on the archivist has been opened. It says he is lonely.',
    alt: [
      {
        when: 'Added when the file was never taken back.',
        text: 'He did not see it go. He has a visitor in his day book, a gull, unsigned, and has drawn it, quite well.',
      },
    ],
  },
  lost: 'The operation was lost. The operative was not. Nothing is filed: the file is in Plymouth, to be read there by somebody less kind.',

  intercept: {
    id: 'm8.intercept',
    heading: 'KOMMANDATURA ARCHIVE, OLD BATTERY. Day book. Jr Sgt Pichugin.',
    body: [
      '15.24 Exhibit (gun, 64-pdr, 1861) found six degrees out of true. Pen not to hand. Pen found. Squared. Entered, Form 64/1861.',
      '15.25 Visitor, one, gull. Did not sign the book.',
      '15.26 File No. 1, Gulls (HERRING, ONE) not on table. Table searched. Under the table searched.',
      '15.28 Van. Out-tray: nil. Driver signed for nil.',
    ],
    footnote: 'Minute by the Adjutant: Who is this “visitor”? Minute below, in the day book’s hand: A gull. Very polite.',
    alt: [
      {
        when: 'The van took the file.',
        body: ['15.24 Exhibit found out of true. Squared. Entered.', '15.25 Visitor, one, gull. Stayed some time.', '15.28 Van. Out-tray: File No. 1 (Gulls). Signed for, with regret.'],
        footnote: 'Minute by the Adjutant: Relief for Jr Sgt Pichugin to be considered. Considered.',
      },
      {
        when: '(latefiles) The gun was put out of true again while he was gone for his pen.',
        body: [
          '15.24 Exhibit (gun, 64-pdr, 1861) found six degrees out of true. Pen not to hand. Pen found.',
          '15.25 Exhibit found eleven degrees out of true. Own measurement doubted. Squared. Entered twice, Form 64/1861.',
          '15.26 File No. 1, Gulls (HERRING, ONE) not on table. Table searched. Under the table searched.',
          '15.28 Van. Out-tray: nil. Driver signed for nil.',
        ],
        footnote: 'Minute by the Adjutant: Guns do not move by themselves. Minute below, in the day book’s hand: This one had a visitor.',
      },
    ],
  },

  committee: [
    { when: 'Always.', text: 'The Committee did not authorise an operation at the castle, was not told of one, and has minuted both.' },
    { when: 'Always.', text: 'The Committee notes that the garrison keeps a file on Section G’s operative, and that Section G keeps none on the garrison’s archivist. It has opened one.' },
    { when: 'The file was taken back.', text: 'The Committee observes that the operative returned the garrison’s property on being thanked. It is not clear which side this was a lesson to.' },
    { when: 'The file reached the pot.', text: 'File No. 1 (Gulls) is lodged with the Committee. It will be read on Tuesday, aloud, which is apparently how it is done.' },
  ],

  personnel: [
    { id: 'm8.own', kind: 'citation', title: 'Own File', text: 'Recovered the garrison’s file on himself. Has not read it. Has been told what is in it.', when: 'The file in the pot.' },
    { id: 'm8.first', kind: 'citation', title: 'First Time of Asking', text: 'Moved the gun once and took the file once.', when: 'The file taken on the first window, and never taken back.' },
    { id: 'm8.unthanked', kind: 'citation', title: 'Unthanked', text: 'Was never thanked by the archivist. Section G does not thank either. It is a pleasant change for him.', when: 'The file never taken back.' },
    { id: 'm8.visitor', kind: 'citation', title: 'Visiting Hours', text: 'Called on a lonely man at his table and was read to. Then took the book.', when: 'Seen by the archivist with nothing in the beak, and the file in the pot.' },
    { id: 'm8.early', kind: 'citation', title: 'Before The Van', text: 'The file was in the pot with the van not yet on the castle road.', when: 'The file in the pot with two minutes or more before the van.' },
    { id: 'm8.thanked', kind: 'reprimand', title: 'Thanked', text: 'Gave the garrison’s file back to the garrison twice, on being asked nicely.', when: 'The file taken back twice or more.' },
    { id: 'm8.paper', kind: 'reprimand', title: 'Standing Order 2', text: 'Attempted to eat a file about himself. The Committee regards this as a conflict of interest.', when: 'Tried to eat the file.' },
  ],

  sectionOrders: 'Part II Orders, 15.6.67. Jr Sgt Pichugin: relief to be considered (fourth consideration). Archive van: returned empty, signed for. Pte Kulik: waited for the van. Pte Osipov: thirty-five days. District Return: twenty-eighth of thirty-one.',
  borovskyFile: 'Odessa will hear that a file went missing at the castle, and that Borovsky was at the Cove all afternoon and has witnesses. He has the witnesses’ names.',
  pot: 'File No. 1 (Gulls), two hundred pages, string. A note on the tide table: “Bass, three. Weight of gull wrong. R. Tozer.”',
  mothersNote: 'Fetched his own file before I had asked for it. Adequate. Polite, apparently.',
  garrisonNote: 'Archive day book: “Visitor, gull, one. Did not sign. Would be welcome again.”',
};
