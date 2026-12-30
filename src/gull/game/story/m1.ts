/**
 * File 1: A Chip Off the Old Block. Bayard's Cove, Saturday 3 June 1967, 13.20.
 *
 * For the story: names and faces for the sentry, the corporal, the baker, the clerk and the courier; whitewash for a
 * Marshal who arrives in File 2; the Wing seen before they are needed; and a hand, a mackerel and no message.
 * Level brief: docs/story/missions/m1.md. The game reads this file (m1.ts, m1watch.ts): one source for each line.
 */
import { say, type FileStory } from './types';

export const M1_STORY: FileStory = {
  id: 'm1',
  number: 1,
  title: 'A Chip Off the Old Block',
  district: 'Bayard’s Cove',
  blurb: 'Bayard’s Cove. One sentry, one dispatch, one lunch.',
  date: '1967-06-03',
  hour: '13.20',

  briefing: {
    file: 'SECTION G / FILE 1',
    dateline: 'DARTMOUTH, DEVON · SATURDAY 3 JUNE 1967 · 13.20 HRS',
    brief:
      'Each day the Kommandatura’s courier leaves his dispatch on a table outside the old Custom House on Bayard’s Cove while he takes his lunch. One sentry watches it: Private Borovsky, punctual, homesick and devoted to his tea. The courier is back at half past one.\n\nTo them you are just a gull. Behave like one, right up until you don’t.',
    orders: ['Take off, and land on the station roof.', 'Secure lunch.', 'Take the dispatch: unseen, or by distraction.', 'Deliver it to the lobster pot on the Dorothy May.'],
    dossier:
      'Operative SCRUMPY (herring gull, adult, unbanded),\n\n' +
      'Each day at one o’clock Lance-Corporal Utkin, despatch rider to the Kommandatura, leaves his dispatch on a table outside the old Custom House on Bayard’s Cove. Standing orders forbid a dispatch where food is served, so it stays there, under guard, while he lunches at the field kitchen up the lane. He is back at half past one. He takes his lunch seriously.\n\n' +
      'The table is watched by one sentry, Private G. Borovsky: punctual, homesick, and devoted to his tea. A corporal drinks his own tea by the kitchen, off duty, and would rather stay so. Mrs Pascoe, the baker, minds her sill.\n\n' +
      'Both men belong to No. 4 Section, the worst in the District, which is whitewashing the lane under the eye of its sergeant-major. He is off duty too. He is also the one soldier in Dartmouth who would notice you. Let him enjoy his Saturday.\n\n' +
      'You will first demonstrate flight, perching and the acquisition of lunch, in that order. You will then take the dispatch to the lobster pot aboard the crabber DOROTHY MAY in the Boat Float, where a friend will collect it. You will not meet the friend. Nobody has.\n\n' +
      'There are two ways to do this. Wait above him until his back is turned, or give him a reason to leave. The Committee has no preference, provided the result is the same.\n\n' +
      'The garrison is whitewashing its kerbs. Find out for whom.\n\n' +
      'Remember: to them you are just a gull. Behave like one, right up until you don’t.',
    signed: 'MOTHER, for the Committee',
  },

  objectives: [
    { id: 'takeoff', text: 'Take off from the nest' },
    { id: 'perch', text: 'Land on the station roof' },
    { id: 'scout', text: 'Optional: scout the sentry on Bayard’s Cove', optional: true },
    { id: 'lunch', text: 'Lunch: snatch a chip or the pasty, then eat it or stash it at the nest' },
    { id: 'dispatch', text: 'Take the courier’s dispatch from the table outside the Custom House' },
    { id: 'deliver', text: 'Deliver the dispatch to the lobster pot on the Dorothy May' },
    { id: 'mackerel', text: 'Optional: see what the friend has left in the pot', optional: true },
  ],

  // (U-5) The coach's prompt after the sentry is tagged, while the dispatch is the next order (Mission1.prompt).
  toasts: {
    // (ninth, Z-17) The way south, while nothing nearer is on offer.
    toCove: 'Hold {flap} to take off. Bayard’s Cove is south along the river, at the marker.',
    toCoveAir: 'South along the river to Bayard’s Cove, at the marker. {land} on a roof with a view of the sentry.',
    planWait: 'He is watching the table. Wait for his back.',
    // (the lead) No eye on the table, but one on the gull (it stared at him, or hung about): "watching the table" was false.
    planSeen: 'He is watching you, not the table. Wait until he looks away.',
    // (V-2, the fifth review) "go" said how: the stranger, twenty of twenty, never took the dispatch.
    planGo: 'His back is turned. {flap} off, {land} on the table, {interact} to take the dispatch.',
    planGoAir: 'His back is turned. {land} on the table, then {interact} to take the dispatch.',
    // (W-18) His back turned, and still beside the table: he hears a gull land there, and one take off.
    planSoon: 'His back is turned. Wait until he is out of earshot.',
    // (W-18) Out of earshot, with under three seconds of his back left: too late for this round.
    planLate: 'He is about to look back. Wait for his next round.',
  },

  perches: {
    nest: { name: 'The Nest', hint: 'Home. Bring food here, then {interact}, and it goes in the pantry ledger.' },
    station: { name: 'Station roof', hint: 'Bayard’s Cove lies south along the river.' },
    church: { name: 'St Saviour’s roof', hint: 'The old town at a glance. The Padre’s tower, when he is in.' },
    gutter: { name: 'Custom House gutter', hint: 'Right above the table. A calm sentry does not look this high.' },
    chimney: { name: 'Custom House chimney', hint: 'Watch his round from here. Count.' },
    fort: { name: 'Fort parapet', hint: 'Out of his way. His round turns back at the bakery corner.' },
    lamp: { name: 'Quay lamp', hint: 'A clear line to the sentry and his tea.' },
    'brixham:mast': { name: 'Mast of the Brixham Lass', hint: 'Out on the water. Nobody looks at a gull on a mast.' },
    'dorothy:wheelhouse': { name: 'Dorothy May’s wheelhouse', hint: 'The drop. The pot is on her afterdeck.' },
  },

  radio: [
    // handoff: (frontdoor) "Take off when ready" cut: the slip and the coach already say it (one voice in the first second).
    { id: 'm1.start', when: 'The player takes control on the nest.', lines: [say('mother', 'Afternoon, Scrumpy. Mother here. You’re on the nest.')] },
    {
      id: 'm1.gristle_up',
      when: 'Six seconds after the first take-off. Gristle grades the new boy from a chimney all afternoon; his verdicts are gull talk, shown as subtitles.',
      lines: [say('gristle', 'Airborne. Untidy. Airborne, though.', 'flavour')],
    },
    { id: 'm1.takeoff', when: 'First time airborne.', lines: [say('mother', 'Airborne. The station roof is north of you, by the Boat Float. Follow the marker and land on it.')] },
    { id: 'm1.perch_hint', when: 'Forty seconds and not yet on the station roof.', lines: [say('mother', 'The station is the low building on the Embankment, by the Boat Float. Follow the marker, and come in slowly.')] },
    {
      id: 'm1.wing_watch',
      when: 'First pass, airborne, within 40 m of the Royal Castle Hotel roof (beats.ts): the Wing seen before they are needed.',
      lines: [say('gristle', 'That’s him. Her new boy. Doesn’t say much.', 'flavour'), say('wimbush', 'He has nice manners with a chip, dear. I watched.', 'flavour')],
    },
    {
      id: 'm1.own_way',
      when: 'The lessons ended without the station roof: within 100 m of the courier’s table, or something taken, before landing there. Then m1.perched’s second and third lines.',
      lines: [say('mother', 'Never mind the station, then. Bayard’s Cove is just south of the ferry slip. Find a roof with a view and scout the sentry.')],
    },
    {
      id: 'm1.perched',
      when: 'Landed on the station roof. The third line nine seconds later; the second only when the lessons ended another way (m1.own_way).',
      lines: [
        say('mother', 'Good landing. Lunch first: Standing Order 4. The clerk on the Embankment bench has chips. Follow the marker.'),
        say('mother', 'Standing Order 4: no operative works on an empty stomach. The clerk on the Embankment bench has chips.'),
        say('mother', 'Mrs Pascoe in the cove has a pasty cooling on her sill. Tastier. She has a voice like a ship’s siren. Riskier.'),
      ],
    },
    { id: 'm1.gristle_down', when: 'Eighteen seconds after landing on the station roof, if still on it, once Mother has done.', lines: [say('gristle', 'On the roof. Feet first. You’d be surprised how many don’t.', 'flavour')] },
    { id: 'm1.food_is_ammunition', when: 'The first food eaten (beats.ts).', lines: [say('mother', 'Noted. What goes in comes out, Scrumpy. Lunch is also ammunition. {poop} when the moment arrives.')] },
    { id: 'm1.gristle_fed', when: 'Eight seconds after the first food is eaten.', lines: [say('gristle', 'Swallowed it whole. Nobody taught you that. Nobody had to.', 'flavour')] },
    { id: 'm1.gristle_call', when: 'Twenty-six seconds after the first food is eaten (beats.ts). O-129: what food on the ground and the long call do, before there is a use for it.', lines: [say('gristle', 'Ate alone, too. Quietly. Put one down and call over it, and you’d have the whole river to lunch.', 'flavour')] },
    { id: 'm1.lunch_done', when: 'Lunch secured, the dispatch not yet delivered: the first line on the way, the second at the cove already or with the dispatch taken.', lines: [say('mother', 'Morale restored. Now, the dispatch. South along the river, to Bayard’s Cove. Find a roof with a view and scout the sentry.'), say('mother', 'Morale restored. Now, the dispatch.')] },
    { id: 'm1.pasty', when: 'The pasty is in the beak.', lines: [say('mother', 'The pasty. Bold. Eat it, or take it home to the nest for the pantry.')] },
    { id: 'm1.courier', when: 'First arrival within 120 m of the dispatch’s table in the cove (beats.ts).', lines: [say('mother', 'The courier is Lance-Corporal Utkin. He lunches by the field kitchen up the lane, slowly, facing the bakery.', 'flavour')] },
    { id: 'm1.scout_now', when: 'Borovsky in the view, within 80 m and with a clear line to him, not yet tagged.', lines: [say('mother', 'There’s your sentry. Keep him in the middle of your view until he is tagged.')] },
    { id: 'm1.tagged', when: 'Borovsky tagged.', lines: [say('mother', 'Private Borovsky. Post, tea, river wall, the bakery corner, round again. Note when his back is turned. Note the tea.')] },
    {
      id: 'm1.whitewash',
      when: 'Twenty seconds after the tag, or first within 25 m of the cook painting the kerb by the field kitchen (beats.ts).',
      lines: [say('mother', 'They’re whitewashing the kerbs. A Marshal is coming on Wednesday. Nobody whitewashes for a colonel.', 'flavour')],
    },
    {
      id: 'm1.section',
      when: 'A first pass within 30 m of the Starshina in the lane, or forty-five seconds after the sentry is tagged.',
      lines: [
        say('mother', 'Borovsky belongs to No. 4 Section, the worst in the District. Their sergeant-major is up the lane. He is the one to watch.'),
        say('mother', 'He is off duty. The private with the whitewash is on a charge. He appears to be enjoying it.', 'flavour'),
      ],
    },
    { id: 'm1.gristle_hit', when: 'Five seconds after the first hit on Borovsky or in his tea.', lines: [say('gristle', 'On him from a height. Sloppy release. Hit him, mind.', 'flavour')] },
    { id: 'm1.gutter', when: 'Perched on the Custom House gutter.', lines: [say('mother', 'Lovely spot. A calm sentry won’t look up this high. A suspicious one will. Wait for his back.')] },
    { id: 'm1.lamp', when: 'Perched on the quay lamp.', lines: [say('mother', 'From here you can see his mug on the barrel. He is very attached to that mug.')] },
    { id: 'm1.tea', when: 'Borovsky leaves for the field kitchen after a hit in his tea.', lines: [say('mother', 'Into the tea. He’s gone up the lane for another. The table is unwatched. Go.', 'urgent')] },
    { id: 'm1.tunic', when: 'Borovsky leaves for the pump after a hit on his tunic.', lines: [say('mother', 'Direct hit. He’s gone to the pump to scrub his tunic. The table is yours.', 'urgent')] },
    {
      id: 'm1.baker',
      when: 'Mrs Pascoe shouts and within three seconds Borovsky turns to see, the dispatch still on its table (beats.ts).',
      lines: [say('mother', 'That is Mrs Pascoe. Borovsky has gone to help. Everybody has gone to help. Nobody is watching the table.', 'urgent')],
    },
    { id: 'm1.sugar_seen', when: 'Once, the dispatch still on its table: the operative looks at the sugar on the field kitchen from within 16 m (Design C1.3).', lines: [say('mother', 'The garrison’s sugar. Borovsky takes four lumps. He would notice three.')] },
    { id: 'm1.sugar', when: 'The sugar gone from the field kitchen: at his next sip Borovsky goes up the lane to complain (Design C1.3).', lines: [say('mother', 'You’ve taken the sugar. He won’t drink it without, and has gone to say so. Tradecraft, of a sort.', 'urgent')] },
    { id: 'm1.trouble_pasty', when: 'The pasty taken in Mrs Pascoe’s sight, the first time: she is out on the quay after it, and both soldiers go to write it down (m1trouble.ts).', lines: [say('mother', 'She has both of them taking a statement. It is a long form. Nobody is looking at that table.', 'urgent')] },
    { id: 'm1.trouble_again', when: 'The second pasty taken: nobody comes.', lines: [say('mother', 'They have heard that one. It won’t fetch them twice.')] },
    { id: 'm1.trouble_kerb', when: 'A drop on the wet whitewash up the lane, and the Starshina has sent the sentry for water.', lines: [say('mother', 'The sergeant-major wants water for his kerb, and the sentry is carrying it. The table is by itself.', 'urgent')] },
    { id: 'm1.trouble_roof', when: 'The Starshina looks up from the spoilt kerb and sees the operative there alone.', lines: [say('mother', 'He looked up. That one always looks up. Drop and keep going, or keep company.')] },
    {
      id: 'm1.trouble_mob',
      when: 'The first long call with food lying by: the cove’s gulls come down on it. The first line at the field kitchen or the wet kerb, the second anywhere else.',
      lines: [say('mother', 'You’ve called the whole cove to lunch. The courier’s lunch. He will have to be served again.'), say('mother', 'Food, and a long call. They’ll come down for that anywhere. Choose somewhere useful.')],
    },
    { id: 'm1.dilemma', when: 'Carrying the dispatch within 6 m of food, lunch not yet done.', lines: [say('mother', 'One beak, Scrumpy. Set the dispatch down where he won’t find it, or come back for lunch afterwards.')] },
    { id: 'm1.got_dispatch', when: 'The dispatch is in the beak.', lines: [say('mother', 'You have it. Boat Float, the Dorothy May, the pot on her afterdeck. Stay high. Stay ordinary.')] },
    { id: 'm1.delivered_no_lunch', when: 'The dispatch delivered before lunch: straight after the friend’s mackerel (m1.mackerel).', lines: [say('mother', 'Dispatch received. Now lunch. Regulations, I’m afraid.')] },
    {
      id: 'm1.mackerel',
      when: 'After the delivery, once the operative looks at the wheelhouse (four seconds at most): a hand from its door takes the dispatch and lays a mackerel on the pot; the first line then (m1.ts). The second when the gull takes the mackerel.',
      lines: [say('mother', 'That hand belongs to a friend. The mackerel is yours.'), say('mother', 'He doesn’t write. He leaves fish.', 'flavour')],
    },
    { id: 'm1.complete', when: 'The dispatch delivered, lunch done, and the friend has been: his mackerel taken, or left a while, or the operative gone.', lines: [say('mother', 'Dispatch received and lunch accounted for. Come home, Scrumpy. That was satisfactory.')] },
    { id: 'm1.gristle_passed', when: 'After Mother’s last line: the end of basic training.', lines: [say('gristle', 'Passed out. Just. Hotel roof, Wednesday. Bring nothing. Say less.', 'flavour')] },
    // The alert ladder and the courier's clock (m1watch.ts).
    { id: 'm1.alert_suspicious', when: 'The ladder first reaches “suspicious”.', lines: [say('mother', 'They are wondering about gulls. He will look higher now, and check the sky before he moves.')] },
    { id: 'm1.corporal', when: 'The ladder reaches “searching”: the corporal is posted.', lines: [say('mother', 'They’ve called out the corporal. Two pairs of eyes on that table. Wait for both to turn.', 'urgent')] },
    {
      id: 'm1.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission): a warning; and the sentry will weigh the dispatch down.',
      lines: [
        say('mother', 'They are alarmed, Scrumpy. One more fuss and they send for the courier, lunch or no lunch.', 'urgent'),
        say('mother', 'He means to weigh the dispatch down with his mug. The first pull will only knock it off, and not quietly.'),
      ],
    },
    { id: 'm1.courier_recalled', when: 'The ladder tops out: the courier is sent for.', lines: [say('mother', 'They have sent for the courier. If the dispatch is on that table when he arrives, it leaves with him.', 'urgent')] },
    { id: 'm1.courier_bill', when: 'Two minutes before the courier is due, the dispatch still on the table.', lines: [say('mother', 'The courier has asked for his bill. Two minutes, Scrumpy, and that dispatch is back in his satchel.', 'urgent')] },
    { id: 'm1.courier_walking', when: 'The courier sets off down the lane, the dispatch still on the table.', lines: [say('mother', 'He’s walking back down the lane. Now, or not at all.', 'urgent')] },
    { id: 'm1.compromised', when: 'The courier puts the dispatch in his satchel: Compromised.', lines: [say('mother', 'He has it. That is that. Come home, Scrumpy. We shall discuss it when you have eaten.')] },
  ],

  barks: [
    {
      who: 'borovsky',
      role: 'guard',
      calm: [
        'All quiet. As ordered.',
        'Ahh. Tea.',
        'Boats. Water. More boats.',
        'Beautiful. Like Odessa, but wetter.',
        'Wednesday, a Marshal. Today, I paint the kerb. Such is service.',
        'On the wireless: ‘Silence Is Golden’. In this town? With these birds?',
        'Dear Mama. The tea here is weak, but there is a great deal of it.',
        'Nineteen months. Then home. I have a calendar.',
        'Lapin paints the kerb. I watch the table. The Starshina watches us. Order.',
      ],
      suspicious: ['Hm? You again.', 'That gull is looking at my tea.', 'Shoo. Go and be a bird somewhere else.', 'Why this roof? There are other roofs.', 'I am watching you. Also the table. Mostly the table.', 'In Odessa the gulls at least pretend.'],
      alarmed: ['Stoy! Halt, bird!', 'The dispatch! Put it DOWN!', 'Thief! Feathered thief!', 'Come back! That is signed for!', 'Corporal! A gull has the papers!', 'I will be on latrines for this! LATRINES!'],
      afterwards: ['Just a gull. Write nothing down.', 'Back to post. Nothing to report. Nothing.', 'Gulls. This whole town is gulls.', 'The tea is cold now. Of course it is.', 'Dear Mama. Today was not good.', 'It looked at me first. I will remember that one.'],
      extra: {
        // His round (m1.ts): a line for each step, and the tell before each turn back.
        post: ['All quiet. As ordered.'],
        tea: ['Ahh. Tea.'],
        river: ['Boats. Water. More boats.'],
        tellRiver: ['Hm. The table.'],
        corner: ['Beautiful. Like Odessa, but wetter.'],
        tellCorner: ['Back to it.'],
        // Distractions.
        tunic: ['My tunic! My BEST tunic!'],
        scrub: ['Scrub. Scrub. Disgraceful bird.'],
        stillThere: ['…It is still there. It is STILL THERE.'],
        teaHit: ['My TEA! It went in my TEA!'],
        kitchen: ['Comrade Cook! More tea. A gull has… never mind.'],
        better: ['Better.'],
        sugarGone: ['This tea is not sweet. Who has had the sugar?'],
        sugarKitchen: ['Comrade Cook. My tea. It is not sweet. I wish to complain.'],
        sugarless: ['Thursday. He says Thursday.'],
        cover: ['Nobody touches the dispatch.'],
        // Kinds of line a guard says (guard.ts), in his voice. The rule of three: again, then on purpose.
        search: ['Where did it go?', 'I know you are up there. I am almost sure.', 'Come down. I will not be cross. I will be a little cross.'],
        lost: ['…Gone.', 'Gone. Like my tea.'],
        theft: ['The dispatch! It is GONE!', 'Utkin will weep. I will weep.'],
        recover: ['Papers do not walk.', 'Back on the table. We say nothing.'],
        again: ['Again? AGAIN? Is there one gull in Devon?', 'Again. Twice is not weather.'],
        purpose: ['I am writing to my mother. I am telling her everything.', 'I see you. I see ALL of you.'],
        noise: ['What now?', 'Who is shouting? Is it about me?'],
        whistle: ['Where? Which gull?', 'A gull? Which gull? They are all the gull.'],
        call: ['Noisy bird.', 'Yes, yes. You also.'],
      },
    },
    {
      who: 'dunayev',
      role: 'guard',
      calm: [
        'Off duty. Tea. Nobody speak to me.',
        'Table. River. Roofs. Pump. Table.',
        'Nothing. Good. Nothing is correct.',
        'Borovsky. Your collar.',
        'A gull. A gull is not on the list.',
        'Third stripe by August. If nothing happens.',
        'Starshina. Off duty. Watching anyway. Correct.',
      ],
      suspicious: ['Roof. Gull. One.', 'That one. Again. Two.', 'Borovsky. Your gull is looking at your table.', 'Hm. Not on the list. Yet.', 'Stay. Stay where I can count you.', 'Gulls do not loiter. That one loiters.'],
      alarmed: ['Halt! Gull! Halt!', 'Borovsky! The table!', 'Papers. Gull. Papers in gull!', 'Roofs! It goes to the roofs!', 'Stop! In the name of… stop!', 'After it! Report later!'],
      afterwards: ['Gone. Write it. Gull, one, grey.', 'Back to post. All of you.', 'Nothing happened. I will write that something happened.', 'My tea is cold. Everyone’s tea is cold.', 'Table. River. Roofs. Pump. Again.', 'There will be a form. I will fill it. Properly.'],
      extra: {
        posted: ['Coming, coming.'],
        tellRiver: ['River. Nothing.'],
        tellPump: ['Pump. Nothing. Table.'],
        search: ['Roofs. Left to right.', 'Gutter. Chimney. Lamp.', 'Show yourself. That is an order.'],
        lost: ['Lost. Noted.', 'Gone. For now.'],
      },
    },
    {
      who: 'pascoe',
      role: 'guard',
      calm: ['Cooling nicely.', 'Pasties at one. Not before. Not for anyone.', 'You can lean there, Corporal. You can’t lean there and talk.', 'He’s a nice enough boy, for an invader.', 'Now. Those pasties.', 'Half past one, that courier. Every day. Like a clock with a stomach.'],
      suspicious: ['Shoo! Go on!', 'Get away from that sill.', 'I can see you, bird.', 'Don’t you dare.', 'I know your sort. Your sort’s had my rock buns.', 'That’s not for you, my lad.'],
      alarmed: ['THIEF! My pasty!', 'Private! That bird has my pasty!', 'Stop that bird!', 'One and thruppence, that pasty! Stop it!', 'My pasty! Somebody do something military!', 'Bird! THIEF! My PASTY!'],
      afterwards: ['Gone. And my pasty with it.', 'Gulls. Worse than the soldiers.', 'Every day. Every single day.', 'I blame the Russians. No offence, Private.', 'That’s coming off somebody’s ration.', 'Well. I hope it was nice.'],
      extra: {
        door: ['Cooling nicely.'],
        tellOven: ['Now. Those pasties.'],
        search: ['Where did it go?', 'It went over the roofs, the article.'],
        lost: ['Gone. And my pasty with it.'],
      },
    },
    {
      // Off duty in the lane by the field kitchen, supervising a defaulter. He sees everything and does nothing: it is
      // Saturday, and it is Corporal Dunayev's table.
      who: 'filin',
      role: 'npc',
      calm: [
        'Saturday. I am off duty. I am watching you anyway.',
        'I am off duty. He is not. That is the arrangement.',
        'Lapin. The kerb. Not the motorcycle.',
        'Thirty-first of thirty-one in the District. We are consistent.',
        'Whitewash for a Marshal. In my day we whitewashed the coal.',
      ],
      suspicious: ['Hm. That is not a gull. That is a gull with ideas.', 'That bird is counting the sentry. I know counting when I see it.', 'Not my table. Corporal Dunayev’s table.'],
      alarmed: ['Not my table. Not my gull. Not my Saturday.', 'Do not run, Borovsky. You will only arrive tired.', 'Off duty. I am still off duty.'],
      afterwards: ['Write it down properly, Corporal. Spell “gull”.', 'It knew his round. I have privates who do not know his round.', 'I do not like ideas in a gull.'],
    },
    {
      // Whitewashing the kerb on a charge (whistling on parade), and finding it restful.
      who: 'lapin',
      role: 'npc',
      calm: [
        'Whitewash the kerb. Then the step. Then, I expect, the sea.',
        'Sea air, three meals and a uniform. Everything on the poster was true.',
        'I went in to ask about a holiday camp. The forms were very similar.',
        'Charged with whistling on parade. Sentenced to whitewash. Very restful.',
        'Afternoon, our feathered friend. Mind the paint.',
      ],
      suspicious: ['Interested in the kerb? Everybody is, this week.', 'You are looking at Borovsky’s tea. We all look at Borovsky’s tea.', 'Starshina, a gull is taking an interest.'],
      alarmed: ['Run, Borovsky! …Not that way. Any way.', 'Starshina! A gull is doing something! Shall I paint it?', 'Excitement! On a Saturday!'],
      afterwards: ['Best afternoon since I joined.', 'Postcard home: weather fine, gulls lively, Borovsky in trouble.', 'Painted the kerb, the step and some of the Corporal. A full day.'],
    },
    {
      who: 'clerk',
      role: 'npc',
      calm: ['A shilling a bag. A shilling.', 'Twelve minutes for lunch. I take eleven.', 'Chips, a bench, the river. I ask for nothing else.'],
      suspicious: ['Not today. Not today, bird.', 'I see you. I saw you yesterday.', 'These are accounted for.'],
      alarmed: ['Hey. Bird. Those are STATE chips!', 'Shoo! Shoo, you hooligan!', 'My lunch! My only joy!', 'Every day. Every single day.'],
      afterwards: ['I shall minute this.', 'That is four. I am keeping a tally.', 'Somebody ought to be told. In writing.'],
    },
    {
      who: 'cook',
      role: 'npc',
      calm: ['Kasha for forty. Sugar for six.', 'For the Marshal, they say: soup. Which soup? Nobody says.', 'The secret of tea is to have some.', 'First the kerb, then the kettle. Whitewash in neither.'],
      suspicious: ['Away from the pot, bird.', 'I count the sugar. I count it twice.', 'You are looking at the lumps. Do not look at the lumps.'],
      alarmed: ['The sugar! He has the SUGAR!', 'Borovsky! Your gull is in my kitchen!', 'Out! OUT!'],
      afterwards: ['No sugar until Thursday. Tell the men gently.', 'A gull, in a field kitchen. Twenty years I cook, and never…', 'Tea without sugar. So. We are at war after all.'],
    },
    {
      who: 'utkin',
      role: 'npc',
      calm: ['Good day, madam. I should like one pasty, if you please.', 'The weather is clement, is it not? Page forty.', 'My dispatch is on the table. It is watched. I may be at ease.', 'In my village also we have a bakery. It has no bread, but it is there.'],
      suspicious: ['One moment. I am having a feeling.', 'That bird is on my table. Is it permitted?', 'Borovsky? You are watching, yes? …Borovsky?'],
      alarmed: ['My dispatch!', 'Where is my dispatch? BOROVSKY!', 'I signed for it. In INK!'],
      afterwards: ['We will say it was delivered. We will say it very quietly.', 'Perhaps there is a carbon. There is always a carbon.', 'I am not hungry now. …I am a little hungry.'],
      extra: {
        bill: ['The bill, Comrade Cook.'],
        back: ['Back to work.'],
        recalled: ['My dispatch!'],
        collected: ['One dispatch. Present and correct.'],
        missing: ['Where is my dispatch? BOROVSKY!'],
      },
    },
  ],

  lost: 'The operation was lost. The operative was not. Nothing is filed, and the dispatch will be on that table again tomorrow.',
  debrief: {
    standard:
      'DEBRIEF. The dispatch is a resupply manifest: paraffin, potatoes, whitewash, four hundred yards of netting, and one line in a different hand. Sandquay, berth reserved, S-197. A submarine, Scrumpy. In the Dart. A Marshal inspects the garrison on Wednesday, and her berthing orders will be on the Commandant’s lectern. The friend at the pot sent a mackerel and no message, which is his way. Mother has sent for the Wing.',
    compromised:
      'DEBRIEF. The courier finished his lunch, as couriers do, and collected his dispatch at half past one. It has gone up the river with him. Section G notes that the operative was given ten minutes and a table with nobody at it for a good part of them. Mother has asked for a second attempt, and for a watch.',
    alt: [
      {
        when: 'Compromised because the alarm topped out and the courier was sent for.',
        text: 'DEBRIEF. The garrison sent for the courier, and the courier came. The dispatch left Bayard’s Cove in his satchel at a run. Section G has learned what was in it: nothing, because nobody read it. Mother has asked the Committee for a second attempt. The Committee has asked what became of the first.',
      },
    ],
  },

  intercept: {
    id: 'm1.intercept',
    heading: 'KOMMANDATURA DARTMOUTH · INCIDENT REPORT · Pte G. Borovsky · 3.6.67',
    body: [
      '13.31 Tea.',
      '13.34 Tea compromised by gull.',
      '13.35 Proceeded to field kitchen for replacement tea, per Standing Order on Morale.',
      '13.41 Returned to post. Table present. Dispatch absent. Gulls present (several).',
      '13.42 Questioned gulls. No answer.',
      '13.43 Reported to Starshina Filin (off duty). Starshina said: ‘Write it down, then.’',
      'RECOMMENDATION: Fewer gulls.',
    ],
    footnote: 'Minute by Lt Voronova: ‘Several’ is not a number. See me.',
    alt: [
      {
        when: 'The dispatch was taken unseen, with no distraction.',
        body: ['13.20 to 13.29 Nothing to report.', '13.30 Courier returned. Table present. Dispatch absent.', '13.31 Nothing unusual, apart from the gulls.', 'RECOMMENDATION: None. Perhaps fewer gulls.'],
        footnote: 'Minute by Lt Voronova: A dispatch absent is unusual. The gulls are not. See me.',
      },
      {
        when: 'The gull was seen with the dispatch.',
        body: [
          '13.34 Gull on table. Large. Insolent.',
          '13.34 Gull left table. Dispatch left with gull.',
          '13.35 Pursued gull on foot. Gull pursued a different course.',
          '13.36 Starshina Filin (off duty) observed the pursuit. Declined to join it.',
          '13.40 Threw cap. Cap is in the river.',
          'RECOMMENDATION: Fewer gulls. A new cap.',
        ],
        footnote: 'Minute by Lt Voronova: The cap is to be recovered at the private’s expense. See me.',
      },
      { when: 'Compromised: the courier took the dispatch.', body: ['13.30 Courier returned. Dispatch present. Dispatch handed over, signed for, in ink.', '13.31 Gulls present (several). Gulls not given anything.', 'RECOMMENDATION: None. A good day.'] },
    ],
  },

  committee: [
    { when: 'Always.', text: 'The Committee notes the recovery of one (1) dispatch and the expenditure of one (1) lunch.' },
    { when: 'Any hit on Borovsky.', text: 'Private Borovsky’s tunic has been submitted to the laundry under protest. The Committee did not authorise the tunic.' },
    { when: 'The theft was not discovered at the scene.', text: 'The theft went unnoticed at the scene. The sentry’s report lists ‘nothing unusual, apart from the gulls’. The Committee finds this satisfactory.' },
    { when: 'The theft was discovered at the scene.', text: 'The theft was discovered on site. The sentry’s report describes ‘a large, insolent gull’. The Committee considers this accurate.' },
    { when: 'The dispatch was set down in the field.', text: 'The dispatch was set down in the field. This is noted without comment.' },
    { when: 'Compromised because the alarm topped out.', text: 'The alarm was raised to its fullest extent. The Committee could hear it from here.' },
    { when: 'Compromised by the clock.', text: 'The dispatch was not taken. The courier’s lunch was, by all accounts, unhurried.' },
    { when: 'Compromised, either way.', text: 'No blame attaches to the gull. A good deal attaches to the operative.' },
    { when: 'Always, last.', text: 'The wireless ring remains on loan at £11 4s. The Committee raises this at every meeting and will do so at the next.' },
  ],

  personnel: [
    { id: 'm1.tea_leaf', kind: 'citation', title: 'Tea Leaf', text: 'Compromised the tea of a sentry on duty.', when: 'A hit in Borovsky’s mug.' },
    { id: 'm1.laundry_day', kind: 'citation', title: 'Laundry Day', text: 'Caused a private soldier to wash.', when: 'Borovsky sent to the pump.' },
    { id: 'm1.nothing_unusual', kind: 'citation', title: 'Nothing Unusual, Apart From the Gulls', text: 'Delivered without the loss being noticed at the scene.', when: 'Delivered with the theft undiscovered.' },
    { id: 'm1.ghost', kind: 'citation', title: 'Ghost of Bayard’s Cove', text: 'Was at no time anything but a gull.', when: 'No guard ever raised a question mark.' },
    { id: 'm1.standing_order_4', kind: 'citation', title: 'Standing Order 4', text: 'Lunched before operating, as laid down.', when: 'Lunch done before the dispatch was touched.' },
    { id: 'm1.lunch_on_the_wing', kind: 'citation', title: 'Lunch on the Wing', text: 'Took and ate lunch without landing. Not laid down, but not forbidden.', when: 'Food snatched and eaten without touching down.' },
    { id: 'm1.bakers_dozen', kind: 'citation', title: 'The Baker’s Dozen', text: 'Took the pasty in full view of Mrs Pascoe and kept it.', when: 'The pasty taken in the baker’s sight and eaten or stashed.' },
    { id: 'm1.before_pudding', kind: 'citation', title: 'Before Pudding', text: 'Completed the theft before the courier asked for his bill.', when: 'The dispatch taken before the two-minute warning.' },
    { id: 'm1.long_drop', kind: 'citation', title: 'Long Drop', text: 'A hit from twenty-five yards up. Mother does not ask how.', when: 'A hit from 25 m or more.' },
    { id: 'm1.without', kind: 'citation', title: 'Without', text: 'Deprived a sentry of his sugar, and a post of its sentry.', when: 'Borovsky sent up the lane about his sugar.' },
    { id: 'm1.fish_received', kind: 'citation', title: 'Fish, Received', text: 'Accepted one mackerel from a friend. No message. None expected.', when: 'The mackerel taken from the pot.' },
    { id: 'm1.passed_out', kind: 'citation', title: 'Passed Out', text: 'Completed basic training under Gristle without once landing on his face. Gristle’s report reads, in full: ‘Just.’', when: 'No tumble in the file.' },
    { id: 'm1.seen', kind: 'reprimand', title: 'Seen', text: 'Seen, three times. An operative is at all times a gull. Not that gull.', when: 'Spotted three times or more.' },
    { id: 'm1.paper', kind: 'reprimand', title: 'Paper', text: 'Attempted to eat the dispatch. Standing Order 2 exists because of this operative.', when: 'Tried to eat the dispatch.' },
    { id: 'm1.hobby', kind: 'reprimand', title: 'Hobby', text: 'Three hits on one private. Once is tradecraft.', when: 'Three or more hits on Borovsky.' },
  ],

  borovskyFile: 'Reassigned to latrine duty, South Embankment, pending enquiry into ‘the gull matter’.',
  sectionOrders: 'Pte Lapin: kerbs, Bayard’s Cove, whitewashed; also one step and one motorcycle (the courier’s; not ordered). Pte Borovsky: to latrines, pending enquiry. District Return: thirty-first of thirty-one.',
  pot: 'One mackerel, whole. No note.',
  mothersNote: '‘Adequate’ struck out. ‘Satisfactory.’',
  garrisonNote: 'A large, insolent gull.',
};

