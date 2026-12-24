/**
 * File 3: Low Tide. The Boat Float, Saturday 10 June 1967, 13.05, at spring low water.
 *
 * For the story: OTLIV, from the list; the friend at the pot gets a face and a name, and is taken because he will not
 * leave his boat; Borovsky catches the gull and lets him go; Mother finds the list is in her own handwriting.
 * Level brief: docs/story/missions/m3.md.
 */
import { aloud, aside, say, type FileStory } from './types';

export const M3_STORY: FileStory = {
  id: 'm3',
  number: 3,
  title: 'Low Tide',
  district: 'The Boat Float and the South Embankment',
  blurb: 'The Boat Float at low water. Twelve boats, one list, one tin.',
  date: '1967-06-10',
  hour: '13.05',

  briefing: {
    file: 'SECTION G / FILE 3',
    dateline: 'DARTMOUTH · SATURDAY 10 JUNE 1967 · 13.05 HRS · LOW WATER',
    brief:
      'Operation OTLIV has begun. Every boat in the Boat Float is on the mud, and a search party is working through them in the order of a typed list. The Dorothy May is ninth.\n\nIn her lobster pot is a tobacco tin holding everything Section G has ever sent her. Bring it home before they reach her. The skipper will not leave his boat.',
    orders: ['Read the list on the Adjutant’s clipboard.', 'Reach the Dorothy May without being read.', 'Take the tin from her pot.', 'Bring it home to the nest before boat nine.'],
    dossier:
      'Operative SCRUMPY,\n\n' +
      'Low water today is the lowest of the month. The Boat Float has dried, and every boat in it is sitting on the mud where she cannot be moved. The Kommandatura has chosen this hour for Operation OTLIV, the Ebb: a search of every vessel on the Dart, taken in the order of a list of premises at Annex A of the Inspection Order.\n\n' +
      'The search party is led by Corporal Dunayev, whom you met on Saturday, with three privates of No. 4 Section. Their sergeant-major, who knows mud, is on the ferry pontoon with the Colonel and a photographer. The list is on Lieutenant Voronova’s clipboard at the Boat Float’s rail, on the Embankment side. The Dorothy May is ninth. At their rate of working that is about ten minutes.\n\n' +
      'In the Dorothy May’s pot, under the bait, is a tobacco tin. It holds every dispatch Section G has placed there since 1965, which is careless of somebody. It is to come home to the nest. Nobody searches a gull’s nest. It is not on the list.\n\n' +
      'The Adjutant has been given her nets. The roofs of the hotel and the station are netted, and the Wing with them. A Sergeant Sorokin is on St Saviour’s tower with binoculars, looking at the legs of gulls. You have a ring on one of yours. It is Section G property, on loan, and he must not read it. He cannot read a leg in flight.\n\n' +
      'The skipper of the Dorothy May will be aboard. He will not leave her. You are not to ask him to.',
    signed: 'MOTHER, for the Committee',
  },

  objectives: [
    { id: 'takeoff', text: 'Take off from the nest' },
    { id: 'scout', text: 'Optional: read the list on Lt Voronova’s clipboard (tag her)', optional: true },
    { id: 'boat', text: 'Reach the Dorothy May without being read' },
    { id: 'tin', text: 'Take the tin from the lobster pot on the Dorothy May' },
    { id: 'count', text: 'Under the Embankment wall, see that the tin is all there' },
    { id: 'home', text: 'Bring the tin home to the nest before the search reaches boat nine' },
    { id: 'wing', text: 'Optional: free the Wing from the net on the hotel roof', optional: true },
    { id: 'lunch', text: 'Optional: find lunch on the mud', optional: true },
  ],

  perches: {
    nest: { name: 'The Nest', hint: 'Home. Not on the list.' },
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'He lifts the pot’s lid for any gull that lands here.' },
    wall: { name: 'Embankment wall', hint: 'Below the top of the wall the tower cannot see you.' },
    bankroof: { name: 'Back of the bank’s roof', hint: 'The roof falls away from the tower here. He cannot see you.' },
    roost: { name: 'Royal Castle Hotel roof', hint: 'Netted. The Wing are under it.' },
    steps: { name: 'Boat Float lamp', hint: 'The list is on her clipboard. She puts it down to write.' },
    pontoon: { name: 'Ferry pontoon', hint: 'The Colonel, being photographed.' },
  },

  toasts: { list: 'Search: boat %n% of 9', clock: 'Search reaches the Dorothy May (boat %n% of 9)', read: 'READ: the ring has been seen', carbon: 'The list is in the river. They have sent for the carbon',
    planWait: 'The glass is on the Boat Float. Wait for it to move on.',
    planGo: 'The glass has moved on. The Dorothy May is yours: go.',
    // (middles) Osipov stands by number nine: the one thing to do, and the plan when only he has the pot in his eye.
    osipovWatch: 'Osipov is watching the pot, so the lid stays down. {call}: he counts the gulls.',
    planCall: 'The glass has moved on, but Osipov is watching the pot. {call}: he counts the gulls.',
    // (play10, B-5) What comes before the boat; and the tin gone through under the wall, out of the glass.
    listAir: 'Lt Voronova has the list on her clipboard. At the marker, keep {scout} on her until you have read it.',
    planWaitAir: 'The glass is on the Boat Float. Hold {land} at the marker, under the Embankment wall, and wait there.',
    planWaitOver: 'The glass is on the Boat Float. Fly over the wall to the marker, out over the river: the tower cannot see there.',
    planBoat: 'The glass has moved on. {flap} off, over the wall, and {land} on the Dorothy May’s wheelhouse.',
    planBoatAir: 'The glass has moved on. Hold {land} at the marker: the Dorothy May’s wheelhouse.',
    netWait: 'Pte Borovsky is at the rail above you, with the net. Wait until he has walked on.',
    countOffRound: 'See what is in the tin, but not here. {flap} off, and round by the marker, clear of Lt Voronova.',
    countRound: 'Fly round by the marker first. Straight across the rail is over Lt Voronova, and she would see the tin.',
    countOver: 'Fly out over the wall, to the marker over the river. The tower cannot see there.',
    countAir: 'Under the Embankment wall, out of the glass, and see what is in the tin: hold {land} at the marker.',
    countSeen: 'The tin shines, and his glass is on it. Under the Embankment wall: hold {land} at the marker.',
    countOff: 'See what is in the tin, but not here. {flap} off, and {land} at the marker, under the Embankment wall.',
    countOpen: '{interact} Open the tin',
    countLook1: 'Wait. Dispatches, 1965 to date. He has put them in order of tide.',
    countNext: '{interact} Look underneath',
    countLook2: 'Wait. Tide tables, a page for every trip. Every trip has a gull drawn on it.',
    countLook3: 'Wait. At the bottom, a photograph. It is not Section G property.',
    countShut: '{interact} Put it all back, and shut the tin',
    countUp: 'His glass is off the way home. Fly up over the roofs, to the marker.',
    homeWaitWall: 'Wait here, under the wall. Home to the nest when his glass is off the way.',
    // (walkout, D108) The way home with the tin: it shines, and his glass goes to anything that shines.
    homeOff: 'Hold {flap} to take off, then behind the bank’s roof. The tin shines, and his glass goes to anything that shines.',
    homeLow: 'Behind the bank’s roof, where it falls away from the tower: hold {land} at the marker. The tin shines in his glass.',
    homeSeen: 'His glass is on the tin. Behind the bank’s roof, out of his sight: hold {land} at the marker.',
    homeWait: 'Wait behind the bank’s roof. Home to the nest when his glass is off it.',
    homeGo: 'His glass is off the nest. Hold {flap} to take off, and home.',
    homeGoAir: 'Home to the nest while his glass is off it. Hold {land} at the marker.',
    homeRefused: 'His glass is on you, and he would have the nest. Hold {flap}, then down behind the bank’s roof: {land} at the marker.',
    homeRefusedToast: 'Not under the glass. He would have the nest',
    glintToast: 'The tin shines. The tower’s glass is on it',
  },

  radio: [
    {
      id: 'm3.start',
      when: 'The player takes control on the nest.',
      lines: [
        say('mother', 'Afternoon, Scrumpy. Low water. Every boat in the Boat Float is on the mud, and the Kommandatura is reading them off a list.'),
        say('mother', 'The Dorothy May is on it. In her pot there’s a tin. In the tin is everything we have ever sent her. Fetch it.'),
      ],
    },
    {
      id: 'm3.nets',
      when: 'First sight of the netted hotel roof.',
      lines: [say('mother', 'They’ve netted the Wing’s roof. Nets, as requested. Somebody reads her memoranda.'), say('gristle', 'Lead. We’re in a net. I’d like that minuted.', 'flavour')],
    },
    {
      id: 'm3.sorokin',
      when: 'First time within 150 m of St Saviour’s tower.',
      lines: [
        say('mother', 'There’s a man on St Saviour’s tower with binoculars. He isn’t looking at gulls. He’s looking at legs.'),
        say('mother', 'You have a ring on one of yours. Eleven pounds four shillings. Don’t let him read it.'),
      ],
    },
    { id: 'm3.padre', when: 'Passing St Saviour’s tower.', lines: [aside('padre', 'A man with binoculars in my belfry. I have asked him to leave. He has not understood the question.')] },
    { id: 'm3.wall', when: 'Within 60 m of the Embankment wall.', lines: [say('gristle', 'Stay under the wall. The tower can’t see over its own edge. Follow me or don’t.')] },
    {
      id: 'm3.tagged',
      when: 'Voronova tagged: the list is read.',
      lines: [say('mother', 'Voronova. Annex A on her clipboard. They’re taking the boats in order.'), say('mother', 'The Dorothy May is ninth. At their rate that’s about ten minutes. Less if they’re nervous.')],
    },
    {
      id: 'm3.boots',
      when: 'A first pass within 40 m of the Colonel on the pontoon, or two and a half minutes in. The Starshina is right about the mud, in front of a camera.',
      lines: [
        aloud('filin', 'Comrade Colonel. Waders, and in pairs. The mud at boat seven takes a man to the knee.'),
        aloud('grushkov', 'Ankle boots! It is MY operation! And smile, Starshina. The photograph!'),
        aside('mother', 'Their sergeant-major has told the Colonel about the mud, in front of a camera. I don’t think that will be forgiven.'),
      ],
    },
    {
      id: 'm3.pep_talk',
      when: 'A first pass within 45 m of the search party: Private Lapin addresses the men, a line every two seconds or so. Gristle, under the net, reviews it.',
      lines: [
        aloud('lapin', 'Gentlemen. No. 4 Section. Thirty-first of thirty-one.'),
        aloud('lapin', 'Nobody expects anything of us. That is our great advantage.'),
        aloud('lapin', 'Somewhere out there is a boat with nothing in it. We shall find it.'),
        aloud('osipov', 'All thirty-one have nothing in them.'),
        aloud('lapin', 'Then we cannot fail!'),
        aloud('kulik', 'I’m sinking. Is that part of it?'),
        aloud('dunayev', 'Boat four. Next.'),
        say('gristle', 'Lovely speech. I’d follow him into the mud. He’s in it.', 'flavour'),
      ],
    },
    {
      id: 'm3.osipov',
      when: 'First time within 60 m of the Dorothy May while Osipov stands by her (middles).',
      lines: [say('mother', 'Osipov is standing by the Dorothy May. He has the memorandum on gulls: they’re to be counted. Give him some.')],
    },
    { id: 'm3.in_glass', when: 'The gull is held in Sorokin’s glass for the first time (not yet read).', lines: [say('mother', 'He has you in the glass. Move, or be somebody else’s legs.', 'urgent')] },
    { id: 'm3.read', when: 'The gull is read: the ring is seen.', lines: [say('mother', 'He’s read the ring. They know which gull. Get under the wall.', 'urgent')] },
    { id: 'm3.read_again', when: 'The gull is read again.', lines: [say('mother', 'Read again. Every time he reads it, they skip a boat. Read often enough and they stop counting.', 'urgent')] },
    { id: 'm3.list_gone', when: 'Annex A dropped in the river.', lines: [say('mother', 'The list is in the Dart. They’ve sent for the carbon. There is always a carbon.')] },
    { id: 'm3.glint', when: 'The sardine-tin lid holds Sorokin’s glass.', lines: [say('mother', 'He’s found something shiny. Sorokin means magpie. I’m told it isn’t a coincidence.')] },
    {
      id: 'm3.borovsky_net',
      when: 'Borovsky nets the gull (once): held for three seconds, then let go.',
      lines: [aloud('borovsky', '…You. It is you.'), aloud('borovsky', 'Go. I did not see you. I see nothing. It is my speciality.'), say('mother', 'He let you go. Note that. I shall.')],
    },
    {
      id: 'm3.wing_free',
      when: 'The net is off the hotel roof.',
      lines: [say('wimbush', 'Thank you, dear. Now. Which of them did this.'), say('mother', 'The Wing are out. Mrs Wimbush is making a noise. I take it for an opinion.')],
    },
    { id: 'm3.nelson', when: 'The Wing are out, the first time they pass the search party.', lines: [say('nelson', 'Landing party on the mud. Just like ’44. Bear left.', 'flavour')] },
    { id: 'm3.boat', when: 'Landed on the Dorothy May.', lines: [aloud('skipper', 'Afternoon. You’ll be wanting the tin.'), say('mother', 'That’s him. Don’t stop to talk.')] },
    { id: 'm3.got_tin', when: 'The tin is in the beak.', lines: [say('mother', 'Under the wall with it, Scrumpy, and see that it is all there. Then the nest. It isn’t on the list.')] },
    { id: 'm3.photograph', when: 'The bottom of the tin, on the ledge under the wall (play10).', lines: [say('mother', 'That isn’t ours. Put it back as you found it. He’ll want it. Then home, and not through that man’s glass.')] },
    {
      id: 'm3.glinted',
      when: 'The tin in the beak takes Sorokin’s glass for the first time (walkout, D108): said before the nest refuses it.',
      lines: [say('mother', 'That tin shines, and he has it in his glass. Keep low, Scrumpy. Under the wall and behind the roofs he cannot see it.', 'urgent')],
    },
    { id: 'm3.boat_seven', when: 'The search party reaches boat seven.', lines: [say('mother', 'They’re at boat seven.')] },
    { id: 'm3.knee', when: 'Straight after Mother’s line at boat seven.', lines: [aloud('lapin', 'He did say. The Starshina did say.'), aloud('dunayev', 'Knee. Noted.')] },
    { id: 'm3.boat_eight', when: 'The search party reaches boat eight.', lines: [say('mother', 'Boat eight.', 'urgent')] },
    {
      id: 'm3.taken',
      when: 'The search party reaches boat nine (always): Dunayev sinks, the skipper climbs down and walks across the mud with them.',
      lines: [
        aloud('dunayev', 'Boat nine. Crab pots, four. Persons, one, not leaving.'),
        aloud('skipper', 'I’ll walk. I know the way. I’ve the legs for mud.'),
        say('mother', 'His name is Reuben Tozer. He won’t leave her.'),
        say('mother', 'He hasn’t. They’ve taken him with her, as it were. Bring the tin home.'),
      ],
    },
    {
      id: 'm3.home',
      when: 'The tin is at the nest.',
      lines: [say('mother', 'Received.'), say('mother', 'I’ve seen their list. It’s in my handwriting. I typed it in April, for the Committee’s auditors.')],
    },
    {
      id: 'm3.compromised',
      when: 'The party reaches boat nine with the tin still aboard, or Lockdown.',
      lines: [say('mother', 'They have the tin. Come home, Scrumpy. There’s nothing in it they can use.', 'urgent'), say('mother', 'There is one thing in it they can’t use either. Come home.')],
    },
    {
      id: 'm3.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission): Lockdown is one incident away.',
      lines: [say('mother', 'They are alarmed, Scrumpy. One more fuss and the party goes straight to the Dorothy May, list or no list.', 'urgent')],
    },
  ],

  barks: [
    {
      who: 'sorokin',
      role: 'guard',
      calm: [
        'Chimney. Chimney. Gull. Yellow leg. Next.',
        'Yellow leg. Yellow leg. Pink leg. That is a different sort.',
        'The light is good. The light is very good.',
        'Hold still, grey one. Let me see the feet.',
        'One hundred and twelve gulls since eleven. No rings. Patience.',
        'Roof, roof, roof. Bird. Roof.',
      ],
      suspicious: ['Hm. That one. Turn round.', 'Something shines. What shines?', 'Stand still. Stand still. Show me the leg.', 'You are not loafing. You are waiting. I know waiting.', 'Fly, then. I cannot read a flying leg. Land, and I can.', 'Under the wall. Why under the wall?'],
      alarmed: ['Ring! Left leg! Lieutenant, a ring!', 'That one! Grey, ringed, on the boat!', 'I have him! I had him!', 'Below the wall! He is below the wall!', 'Nets! Watch the nets!', 'The ringed one! The ringed one!'],
      afterwards: ['Lost him. Under the edge. Clever.', 'I will know him again. I think.', 'A ring. Somebody owns that bird.', 'Back to the roofs. Chimney. Chimney.', 'He is not a gull who loafs. Noted.', 'Patience. They all land in the end.'],
      extra: {
        glint: ['Ooh. What is that. What is that.', 'Shiny again. Flying. Land, little magpie. Land where I can see.'],
        sendOsipov: ['Osipov! Something shining. Go and look at it!'],
        search: ['The roofs. Left to right.', 'Every chimney. Every gutter.'],
        lost: ['Gone under the edge.', 'Lost him.'],
        bank: ['Gone behind the bank. I will wait. Magpies come back.'],
        wall: ['Under the wall. I will watch the wall. Magpies come up again.'],
      },
    },
    {
      who: 'dunayev',
      role: 'guard',
      calm: [
        'Boat four. Lockers, two. Hull, sound. Next.',
        'Boat five. Nets, one. Fish, several. Next.',
        'Kulik. The mud is not a bed.',
        'Name of vessel. Name of master. Next.',
        'Mud. Mud. Mud. Boat.',
        'Sergeant on the tower. Gulls on the roofs. Corporal on the mud. Correct.',
        'Starshina says waders. Colonel says boots. Boots. Correct.',
      ],
      suspicious: ['Gull. On boat nine. Again.', 'That gull is following the list.', 'Kulik. Is that the same gull?', 'Not on the list. Watched anyway.', 'Hm. It is too interested in boats.', 'Stay. I am counting you too.'],
      alarmed: ['Halt! Gull! On the mud!', 'It has something! A tin!', 'Kulik! Cut it off! Not like that!', 'After it! Lift your feet! LIFT!', 'Stop! I am stuck! Go round me!', 'The tin! Lieutenant, a tin!'],
      afterwards: ['Mud to the knee. Writing it down.', 'Boat nine. Gull, one. Tin, unaccounted.', 'Next boat. Nobody speak to me.', 'There will be a form about the mud.', 'Gone. Noted. Next.', 'Kulik, pull. No. PULL.'],
      extra: { search: ['Under every boat.', 'Lockers. Every locker.'], lost: ['Lost. Noted.'] },
    },
    {
      who: 'borovsky',
      role: 'guard',
      calm: [
        'Anti-Gull Section. Strength: one. Equipment: one net.',
        'I have a net. I have never been so unhappy.',
        'Dear Mama. I am an expert now. In gulls.',
        'Shoo. Off the net. Please.',
        'They are not on the roof. Good. Where are they?',
        'Lunch at two. If the gulls permit.',
      ],
      suspicious: ['Is that you? It looks like you.', 'Do not land there. I have to net you if you land there.', 'Please do not be you.', 'You again. Of course you again.', 'I am watching. I am not happy, but I am watching.', 'Go to Kingswear. Nobody nets in Kingswear.'],
      alarmed: ['Net! Net! …Sorry. NET!', 'Hold still! For your own sake!', 'Sergeant, I see it! I wish I did not!', 'Corporal! The bird! The same bird!', 'I have it! …I have it.', 'Stop! I will be sent to Murmansk!'],
      afterwards: ['Escaped. I am a poor net man.', 'Dear Mama. Today I caught a gull. I will not explain.', 'The Lieutenant will ask. I will say: wind.', 'Back on the roof. Shoo, the others.', 'It looked at me. It remembered.', 'Strength: one. Morale: low.'],
      extra: {
        netted: ['…You. It is you.'],
        release: ['Go. I did not see you. I see nothing. It is my speciality.'],
      },
    },
    {
      // On the ferry pontoon beside the Colonel, in the photograph, right about the mud.
      who: 'filin',
      role: 'npc',
      calm: [
        'Waders, and in pairs. I said so in writing. Nobody reads writing.',
        'Spring low. The mud at boat seven is a metre deep. I have measured it with a corporal.',
        'Smile for the photograph, Starshina, he says. I am smiling.',
      ],
      suspicious: ['That bird. Saturday’s bird. Wednesday’s bird.', 'It is following the list. It can read. I have privates who cannot.', 'The ringed one. Sorokin is right, for once.'],
      alarmed: ['Do not run on the mud, Kulik. Walk. Then sink slowly.', 'Pairs. I said pairs.', 'Stand still, Corporal. The mud will do the rest.'],
      afterwards: ['Charged with anticipating the Colonel. Twenty-two years, and a new one.', 'One fisherman. He came quietly, with a flask. He was the best of us.', 'That bird knew where it was going. That makes two of us. One is on a charge.'],
    },
    {
      // In the search party (game id lapin). His alarms are the generic ones, as before; these are his own.
      who: 'lapin',
      role: 'npc',
      calm: ['Boat four, gentlemen. Treasure, possibly.', 'A search of the boats! At the seaside! I could weep.', 'Mud to the knee. Like the brochure said: bracing.', 'Kulik, you are not sinking. You are settling.'],
      suspicious: ['Our feathered friend is supervising.', 'There is a gull on boat nine. It got there first.', 'Corporal, a gull is reading the list. Shall I stop it? I will not stop it.'],
      alarmed: ['After it! Up to the knees, gentlemen!', 'The tin! It has a tin! I want a tin!', 'Excitement! On a Saturday! Again!'],
      afterwards: ['Thirty-one boats searched, nothing found. A perfect day.', 'Postcard home: searched the harbour. Harbour innocent.', 'The Starshina said waders. Nobody listens to the Starshina. Except us.'],
    },
    {
      // In the search party (game id osipov), thirty-eight days to go.
      who: 'osipov',
      role: 'npc',
      calm: ['Thirty-eight days. Then it is somebody else’s mud.', 'I have searched worse. A cheese depot. In the dark.', 'Stand still on mud and nothing is your fault. Also, you sink.'],
      suspicious: ['Gull on the wall. Not my boat.', 'I see it. I have decided it is a crab.', 'It has a plan. The Colonel has a photographer.'],
      alarmed: ['Now it is my boat! Halt!', 'Kulik! Give me your hand! Not that one!', 'After it! At a regulation depth!'],
      afterwards: ['Nothing happened. Agreed? Agreed.', 'Write: mud. Always write mud.', 'I pulled Kulik out. That is my war.'],
      // (middles) Standing by number nine, with the memorandum on gulls in his pocket.
      extra: {
        count: ['Gulls. One. Two. Three. Several.', 'Several is not a number. Again. One…'],
        counted: ['Counted. Several.'],
        shiny: ['Something shining. On a roof. Noted.'],
        carbon: ['The College. A carbon. Thirty-eight days.'],
      },
    },
    {
      who: 'voronova',
      role: 'npc',
      calm: ['Boat seven, the Elsie. Proceed.', 'Seventy seconds a boat, Corporal. Not seventy-five.', 'Annex A. In order. Nobody improvises.', 'The tide turns at twenty-five past. We do not.'],
      suspicious: ['Sergeant. That gull on the wall.', 'Why is a gull interested in boat nine?', 'It is the same one. I know it is the same one.'],
      alarmed: ['Boat nine! Now! Skip seven and eight!', 'The gull has something! Sergeant!', 'Corporal, the tin! The TIN!'],
      afterwards: ['Note the time. Continue.', 'One elderly fisherman. Detained, voluntarily.', 'There will be a full report. There always is.'],
      extra: { carbon: ['The carbon, Osipov. From the College. Run.'] },
    },
    {
      who: 'skipper',
      role: 'npc',
      calm: ['Spring low. Lowest of the month. They know their tides now, then.', 'Mending a pot. Don’t mind me.', 'Afternoon.'],
      suspicious: ['You’ll be the one.', 'Lid’s open. Help yourself.', 'Quick about it.'],
      alarmed: ['Go on. Go on, then.', 'Off with you.', 'Not that way. Under the wall.'],
      afterwards: ['I’ll walk. I know the way.', 'Mind her for me.', 'She’ll float at four.'],
      extra: { watched: ['Not with him looking, my handsome.'] },
    },
    {
      who: 'grushkov',
      role: 'npc',
      calm: ['Photograph me with the boats. All the boats.', 'OTLIV! My operation! Note the name!', 'The tide is a weapon, if one has tables.'],
      suspicious: ['Lieutenant, why are we looking at a gull?', 'Gulls are your department.', 'Not now. Not in front of the camera.'],
      alarmed: ['Get that bird out of my photograph!', 'The nets! What are the nets FOR?', 'Catch it! For the photograph!'],
      afterwards: ['A triumph. Write: a triumph.', 'One subversive detained. Elderly. Write: one subversive.', 'Wind. Something about wind.'],
    },
    {
      who: 'kulik',
      role: 'npc',
      calm: ['The mud has my boot. The mud may keep my boot.', 'Corporal, how do you know which boat is a boat?', 'I have never searched a boat. I have searched a bun.', 'Lapin gave a speech. I sank during it. It was still good.'],
      suspicious: ['A gull. On the boat. Corporal?', 'Is it allowed to be on the boat?', 'It is looking at the list as well.'],
      alarmed: ['I’m stuck! I’m stuck and it’s escaping!', 'Shoo! From the mud!', 'Corporal! Which way is out!'],
      afterwards: ['Both boots, Corporal. I have both boots.', 'Was that my fault? It was the mud’s fault.', 'I shall not mention the mud in my letter.'],
    },
  ],

  lost: 'The operation was lost. The operative was not. Nothing is filed, and the tide goes out again tonight.',
  debrief: {
    standard:
      'DEBRIEF. The tin came home. It holds every dispatch since 1965, every page of tide table, and a photograph that is not Section G property; it has been returned to its owner. The skipper is at the College, with his flask. OTLIV searched thirty-one premises and found nothing, because there was nothing to find. Their list was Section G’s asset register, typed by Mother in April for the Committee. The Kommandatura has taken two bearings on her wireless this week. S-197, which carries the set that would take the third, berths at Sandquay tomorrow evening. A wheel is a thing one can exchange.',
    compromised:
      'DEBRIEF. The tin went up to the College under the Adjutant’s arm. She has read every dispatch Section G has sent since 1965, which she will have enjoyed, and a photograph, which she will not have understood. The skipper is at the College, with his flask. Their list was Section G’s asset register, typed by Mother in April for the Committee. The Kommandatura has two bearings on her wireless. S-197 berths at Sandquay tomorrow evening, and the Adjutant has doubled the watch on her.',
  },

  intercept: {
    id: 'm3.intercept',
    heading: 'KOMMANDATURA DARTMOUTH · OPERATION OTLIV · RETURN, FIRST DAY',
    body: [
      'Premises searched: 31.',
      'Subversive material recovered: nil.',
      'Persons detained: 1 (fisherman, elderly, came voluntarily, brought own flask).',
      'Crabs: 1 (escaped).',
      'Morale: high (Pte Lapin addressed the men). Pte Kulik recovered from the mud by Pte Osipov.',
      'Disciplinary: 1 (Starshina Filin, for anticipating the Colonel).',
      'Assessment: a complete success. Col. A. I. Grushkov.',
    ],
    footnote: 'Minute by Lt Voronova: Annex A is typed on a machine with a broken lower-case e. It is not one of ours. Whose is it?',
    alt: [
      {
        when: 'The tin was taken.',
        body: [
          'Premises searched: 31.',
          'Subversive material recovered: 1 tin (dispatches, 1965 to date; tide tables; a photograph).',
          'Persons detained: 1 (fisherman, elderly, came voluntarily, brought own flask).',
          'Disciplinary: 1 (Starshina Filin, for anticipating the Colonel).',
          'Assessment: a complete success. Col. A. I. Grushkov.',
        ],
      },
    ],
  },

  committee: [
    { when: 'Always.', text: 'The Committee did not authorise this operation and therefore has no remarks.' },
    { when: 'Always.', text: 'The Committee notes that Mr Tozer’s boat is on charter to Section G, and that the charter has not been paid since March. It draws no conclusion.' },
    { when: 'The Wing was freed.', text: 'One net, Kommandatura issue, has been destroyed. The Committee will not be asked to replace it.' },
    { when: 'Annex A was put in the river.', text: 'A document of the Kommandatura was placed in the Dart. The Committee has no view on the Dart.' },
    { when: 'The ring was read.', text: 'The wireless ring has been identified by the enemy. It remains on loan at £11 4s.' },
  ],

  personnel: [
    { id: 'm3.under_the_wall', kind: 'citation', title: 'Under the Wall', text: 'Reached the Dorothy May without once being in the glass.', when: 'Never held in Sorokin’s glass.' },
    { id: 'm3.different_legs', kind: 'citation', title: 'Somebody Else’s Legs', text: 'Was mistaken for an ordinary gull by a man whose profession is not to.', when: 'Read among other gulls and passed over.' },
    { id: 'm3.carbon', kind: 'citation', title: 'There Is Always a Carbon', text: 'Delayed a search operation by means of the River Dart.', when: 'Annex A in the river.' },
    { id: 'm3.magpie', kind: 'citation', title: 'Magpie', text: 'Distracted a spotter with a sardine tin. Mother would like to know where it came from.', when: 'The glint used.' },
    { id: 'm3.not_on_the_list', kind: 'citation', title: 'Not on the List', text: 'Brought the tin home before boat eight.', when: 'The tin at the nest before the party reached boat eight.' },
    { id: 'm3.wing_out', kind: 'citation', title: 'Release', text: 'Freed the Bomber Wing from a net. The Wing has not said thank you. Nor will it.', when: 'The Wing freed.' },
    { id: 'm3.let_go', kind: 'citation', title: 'Let Go', text: 'Was caught by Private Borovsky, and released by him. The citation is his. It is filed here for want of anywhere else.', when: 'Netted by Borovsky.' },
    { id: 'm3.morale', kind: 'citation', title: 'Morale (Theirs)', text: 'Was present at a speech to a search party. The speech was well received. The search was not.', when: 'Private Lapin’s speech on the mud overheard.' },
    { id: 'm3.read', kind: 'reprimand', title: 'Read', text: 'Allowed a ring to be read. The ring is Section G property. So, for the purposes of this file, is the leg.', when: 'Read by Sorokin.' },
  ],

  sectionOrders: 'Starshina Filin: charged with anticipating the Colonel; to a course in Initiative, Exeter, three days, by bus. Pte Kulik: recovered from the mud by Pte Osipov. District Return: thirty-first of thirty-one.',
  borovskyFile: 'Commended for netting one gull. Reprimanded for releasing it. Requested transfer to Odessa. Refused: Odessa also has gulls.',
  pot: 'Nothing. The pot went up to the College with the boat’s papers.',
  mothersNote: 'Steady under observation. The skipper’s name is Reuben Tozer. I have written it down here because it ought to be written down somewhere.',
  garrisonNote: 'The ringed one.',
};
