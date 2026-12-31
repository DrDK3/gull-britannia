/**
 * File 4: Watch Your Steppe. Sandquay, Sunday 11 June 1967, 21.10.
 *
 * For the story: inside S-197, where steel carries every sound and the captain will not see a bird; a wheel for the
 * exchange; Golubev's two bearings; and the Marshal asks Borovsky whether he is happy. Level brief:
 * docs/story/missions/m4.md.
 */
import { aloud, aside, say, type FileStory } from './types';

export const M4_STORY: FileStory = {
  id: 'm4',
  number: 4,
  title: 'Watch Your Steppe',
  district: 'Sandquay, below the College',
  blurb: 'Sandquay. A submarine, an open hatch, twenty-four crates.',
  date: '1967-06-11',
  hour: '21.10',

  briefing: {
    file: 'SECTION G / FILE 4',
    dateline: 'DARTMOUTH · SUNDAY 11 JUNE 1967 · 21.10 HRS · SANDQUAY',
    brief:
      'S-197 lies alongside at Sandquay taking on stores, her forward hatch open while twenty-four crates go down. In her wireless office is the cipher machine. Take one of its wheels: it is heavy, so walk it. Be out before the last crate goes down and the hatch is shut for the Marshal.\n\nInside, steel carries every sound. The captain does not believe in birds. Do not change his mind.',
    orders: ['Get aboard S-197.', 'Find the wireless office.', 'Take a wheel from the cipher machine.', 'Bring it to Mrs Wimbush before the hatch shuts.'],
    dossier:
      'Operative SCRUMPY,\n\n' +
      'S-197 is an elderly submarine of German build, taken in 1945 and still labelled in German, which is why a Kapitänleutnant of the Volksmarine travels with her to read the valves. She came up the Dart on this evening’s flood and lies at the fuel berth at Sandquay, below the College, for forty-eight hours’ stores.\n\n' +
      'Her forward hatch is open while the stores go down: twenty-four crates, passed hand to hand by a chain of six men of No. 4 Section. Their sergeant-major has been sent on a course by the Colonel, so the chain is supervising itself. When the last crate is down the hatch is shut, because the Marshal inspects the boat at half past nine.\n\n' +
      'In her wireless office, to port of the passage, is Michman Golubev, who has taken two bearings on my wireless this week. A third would find me. Beside him is the cipher machine. Without one of its wheels she cannot send what he hears, and a wheel is a thing one can exchange. I mention it.\n\n' +
      'Inside, the deck plates ring. Submariners look down, because they bark their shins; the pipes overhead are quiet. The captain is superstitious about birds below decks, and has been known to decide that one is not there.\n\n' +
      'Mrs Wimbush will wait on the roof of the hotel at Sandquay. She lifts. You will find she has views on how.',
    signed: 'MOTHER, for the Committee',
  },

  objectives: [
    { id: 'aboard', text: 'Get aboard S-197' },
    { id: 'scout', text: 'Optional: scout Michman Golubev in the wireless office', optional: true },
    { id: 'wheel', text: 'Take a wheel from the cipher machine' },
    { id: 'deliver', text: 'Bring the wheel to Mrs Wimbush on the hotel roof before the hatch shuts' },
    { id: 'log', text: 'Optional: spoil the bearing log', optional: true },
    { id: 'supper', text: 'Optional: take supper from the galley', optional: true },
    { id: 'unseen', text: 'Optional: leave without the crew admitting to a bird', optional: true },
  ],

  perches: {
    roof: { name: 'Hotel roof, Sandquay', hint: 'Mrs Wimbush. The drop.' },
    bridge: { name: 'S-197’s bridge', hint: 'The conning tower hatch is open for air. The captain is below it.' },
    pipes: { name: 'Pipe run', hint: 'Overhead. Submariners look down.' },
    hammock: { name: 'Hammock', hint: 'Soft, and silent.' },
    crates: { name: 'Crate stack', hint: 'Watch the man at the hatch. He turns to take each crate.' },
  },

  toasts: { crates: 'Crates left: %n%', clock: 'Hatch shuts (%n% crates left)', heavy: 'Heavy. Walk it, or hop',
    // (middles) Golubev does not leave his set tonight, and he hears the wheel come off: his log takes him aft.
    planWait: 'Golubev will hear the wheel come off. From the pipe over his desk, {poop} on his log: he takes it aft.',
    // (wayin) "Go" names the actions, as File 1's does, and the samovar the way to it.
    planGo: 'Golubev is away from his set. Walk along the pipe to the wheel with {forward}, then {interact}.',
    planEyes: 'Golubev is away, but a man below has the wheel in his eye. Wait for him to look elsewhere.',
    planSpoilt: 'Golubev is back at his set, and he will hear the wheel come off. Tea would take him aft: walk to the samovar with {forward}.',
    // (the lead, B-41) The log spoilt while he was looking for a noise: he has not seen it yet.
    planLog: 'Golubev has not looked at his log yet. Wait: when he does, he takes it aft.',
    // (wayin) The way in, watched from the lamp: wait or go by Borovsky's back (Mission4.wayKey).
    inWait: 'Borovsky is watching the hatch. Wait for his back.',
    inSeen: 'Somebody on deck is watching you, not the hatch. Wait until he looks away.',
    inGo: 'His back is turned. {flap} off, and hold {land} at the hatch.',
    inGoAir: 'His back is turned. Hold {land} at the hatch.',
    // (wayin) Inside, the quiet way: the pipe run, overhead.
    wayPipes: 'Nobody below looks up. Onto the pipe run, to port: hold {forward} to walk.',
    wayAlong: 'Along the pipe run to the wireless office: hold {forward} to walk. The pipes are quiet.',
    // (wayin) Out with the wheel: the pipes, the ramp on his back, the river, round her bow.
    outAlong: 'Back along the pipe run to the hatch: hold {forward} to walk. Don’t flap.',
    // (walkout, D109) Over the mess table, where Ilyin writes home: wait short of him, go while he seals it.
    letterAlong: 'Back along the pipe run, short of the crew space: hold {forward} to walk. Don’t flap.',
    letterWait: 'Ilyin is writing home under the pipe. He looks up at anything. Wait until he seals it.',
    // (pushback, Y-7) The decision there: wait for the seal, or call, and he goes aft to ask the captain.
    letterChoice: 'Ilyin is writing home, and looks up at anything. Wait until he seals it, or {call}: he will go and ask the captain.',
    letterAsked: 'He has gone to ask the captain. Walk along the pipe over his table with {forward}.',
    letterGo: 'He is sealing his letter, his eyes on the flap. Walk along the pipe over him with {forward}.',
    letterBack: 'He will look up. Walk back along the pipe, short of the crew space, with {forward}.',
    letterOn: 'He has seen you. On along the pipe to the hatch: hold {forward} to walk.',
    outWait: 'Borovsky is watching the hatch. Wait for his back.',
    outSeen: 'Somebody on deck is watching you. Wait until he looks away.',
    // (B-27) Caught past the waiting place as an eye comes back to the hatch: not "wait", but which way.
    outBack: 'An eye is on the hatch. Back along the pipe, under the casing: hold {forward} to walk.',
    outOn: 'Too late to stop. On up the ramp and over her side: hold {forward}.',
    outGo: 'His back is turned. Walk up the ramp and out with {forward}.',
    outPort: 'Over her port side into the river: hold {forward} to walk.',
    outPaddle: 'Paddle out from her side, beyond his eye, and on past her bow: hold {forward}.',
    outAway: 'Clear of his eye and his ears. {flap} off, low over the water, to Mrs Wimbush.',
  },

  radio: [
    {
      id: 'm4.start',
      when: 'The player takes control on the hotel roof.',
      lines: [
        say('mother', 'Evening, Scrumpy. S-197, alongside at Sandquay. Her hatch is open while the stores go down. Twenty-four crates.'),
        say('mother', 'In her wireless office is a wheel. Without it she can’t send what she hears. And a wheel is a thing one can exchange. I mention it.'),
      ],
    },
    { id: 'm4.wimbush', when: 'Straight after the start.', lines: [say('wimbush', 'You’ll be lifting, dear. Walk it. Nobody flies a tin.')] },
    {
      id: 'm4.borovsky',
      when: 'First time within 30 m of the casing.',
      lines: [
        aside('mother', 'That’s Borovsky on the casing. They’ve given him a submarine to guard. He’ll be counting.'),
        aloud('borovsky', 'Nine. Ten. Dear Mama, today I guard a boat that goes under the water. I am on the part that does not.'),
      ],
    },
    {
      id: 'm4.section',
      when: 'A first pass within 30 m of the stores chain.',
      lines: [aside('mother', 'Their sergeant-major is in Exeter, on a course in Initiative, for telling the Colonel about the mud. The chain is running itself.')],
    },
    {
      id: 'm4.clipboard',
      when: 'Straight after m4.section, in the chain, a line every two seconds or so: who is in charge.',
      lines: [
        aloud('lapin', 'Section! In the absence of the Starshina, I have the clipboard.'),
        aloud('kulik', 'Who gave you the clipboard?'),
        aloud('lapin', 'The clipboard and I found each other.'),
        aloud('osipov', 'He has the clipboard. Pass the crate.'),
      ],
    },
    { id: 'm4.aboard', when: 'First time inside the hull.', lines: [say('mother', 'You’re aboard. From here you’re on your own. Standing Order 23. I wrote it for submarines. I never thought I’d use it.')] },
    { id: 'm4.steel', when: 'First time walking on the deck plates near a sailor.', lines: [say('mother', 'They can hear your feet on that plate. The pipes are quieter. So are the hammocks.')] },
    { id: 'm4.nelson', when: 'Inside, near a German stencil.', lines: [say('nelson', 'I read German. That one says: Smoking, Forbidden. Or: Fish, Thursday.', 'flavour')] },
    {
      id: 'm4.chaikin',
      when: 'Captain Chaikin sees the gull for the first time.',
      lines: [aloud('chaikin', 'There is no bird. There cannot be a bird. We are a submarine.'), say('mother', 'The captain has decided you aren’t there. Respect his decision.')],
    },
    {
      id: 'm4.golubev',
      when: 'Golubev tagged.',
      lines: [say('mother', 'That’s the wireless operator. He’s had my set twice this week. He listens with his eyes shut.'), aloud('golubev', 'Somewhere in this town a woman is sending. Good fist. Old school.')],
    },
    { id: 'm4.dog', when: 'First sight of the dachshund asleep in the wardroom.', lines: [say('mother', 'A dog. Asleep, on the only cushion in the Soviet Navy. Let him lie.', 'flavour')] },
    {
      id: 'm4.got_wheel',
      when: 'The wheel is in the beak.',
      lines: [say('mother', 'That’s the wheel. Walk it out the way you came. Gently.'), say('wimbush', 'Walk, dear. Don’t flap. Every flap goes round it like a spoon in a bucket.')],
    },
    {
      id: 'm4.ears',
      when: 'Over the wireless office with Golubev at his set, the wheel and his log untouched (middles).',
      lines: [say('mother', 'Golubev will hear that wheel come off. He won’t leave his set tonight. He keeps a log. I’d hate to see anything happen to it.')],
    },
    {
      id: 'm4.letter',
      when: 'On the pipe run with the wheel, short of the crew space, with Ilyin at the mess table under it (walkout, D109).',
      lines: [say('mother', 'The man at the mess table is writing home. Wait until he seals it. Or be heard, and he will ask the captain. That is a question asked.')],
    },
    {
      id: 'm4.letter_seen',
      when: 'Ilyin has looked up from his letter at the gull with the wheel (walkout).',
      lines: [say('mother', 'He has seen you. He won’t put it in the letter. Nobody would believe it. Keep walking.')],
    },
    {
      id: 'm4.ask',
      when: 'The long call on the pipes with the wheel: Ilyin has gone aft to ask the captain whether there is a bird (pushback, Y-7).',
      lines: [say('mother', 'He has gone to ask the captain if there is a bird. There won’t be. The stores will hurry all the same. Walk on.')],
    },
    { id: 'm4.log', when: 'The bearing log is spoiled.', lines: [say('mother', 'The bearings are now illegible. I couldn’t have put it better myself. I couldn’t have put it at all.')] },
    { id: 'm4.samovar', when: 'The samovar knocked over.', lines: [say('mother', 'Tea, on the deck plates. Everyone has gone aft to look at it. Tea does that to people.', 'urgent')] },
    { id: 'm4.alarm', when: 'The lever marked ALARM pulled.', lines: [aloud('crew', 'Which lever? Not THAT lever!'), say('mother', 'That was the alarm. They are all going up on deck. In their vests.', 'urgent')] },
    { id: 'm4.crates_low', when: 'Four crates left.', lines: [say('mother', 'Four crates left, Scrumpy.', 'urgent')] },
    { id: 'm4.verse', when: 'Straight after Mother’s four crates: the chain, unsupervised, by lamplight.', lines: [aloud('lapin', 'Four to go, gentlemen. Verse forty-one!', 'flavour'), aloud('garrison', 'Not verse forty-one!', 'flavour')] },
    {
      id: 'm4.marshal',
      when: '21.25, always: the Marshal reaches the casing and stops by the sentry.',
      lines: [
        aloud('marshal', 'Are you happy, soldier?'),
        aloud('borovsky', 'No, Comrade Marshal.'),
        aloud('marshal', 'Good. An honest man. Colonel, give him leave.'),
        aloud('grushkov', 'Leave! At once! …In due course.'),
      ],
    },
    { id: 'm4.vests', when: 'The alarm pulled after 21.25: thirty men on the casing in their vests as the Marshal arrives.', lines: [aloud('marshal', 'Ha.'), say('mother', 'The Marshal has saluted thirty men in their vests. They have saluted back. I would give a great deal to have seen it.')] },
    {
      id: 'm4.delivered',
      when: 'The wheel is on the hotel roof.',
      lines: [say('wimbush', 'Give it here, dear. I’ll see it home.'), say('mother', 'Received.')],
    },
    {
      id: 'm4.relay',
      when: 'The Marshal’s question, for a gull that is aboard or too far off to read it over their heads.',
      lines: [say('mother', 'The Marshal is at her hatch. He has asked the sentry whether he is happy. The sentry said no.')],
    },
    {
      id: 'm4.leave',
      when: 'The wheel is home and the Colonel has said “in due course”.',
      lines: [say('mother', 'Borovsky has been given leave. I shouldn’t count on the Colonel’s ‘in due course’.')],
    },
    {
      id: 'm4.compromised',
      when: 'The hatch shuts with the wheel aboard, or Lockdown: the gull is put out on the quay in a bucket.',
      lines: [say('mother', 'They’ve put you out on the quay in a bucket. The wheel stayed aboard. Come home.'), say('mother', 'The Committee will want the bucket accounted for.')],
    },
    {
      id: 'm4.alarmed',
      when: 'The ladder reaches “alarmed”, the last rung before the top (the base mission): Lockdown is one incident away.',
      lines: [say('mother', 'They are ready to shut the hatches, Scrumpy. One more fuss and they will, with whatever is inside.', 'urgent')],
    },
  ],

  barks: [
    {
      who: 'golubev',
      role: 'guard',
      calm: [
        'Somewhere in this town a woman is sending. Good fist. Old school.',
        'Bearing two-one-five. And again. Two-one-five.',
        'Quiet, please. I am listening to Devon.',
        'Two bearings. One more and I can draw her a map of herself.',
        'The Light Programme. Then a woman with a morse key. Then nothing.',
        'Somebody is walking on plate four. Take your boots off.',
      ],
      suspicious: ['I heard a wing. I know every sound she makes. That is not one.', 'Something on the plates. Small. Two feet.', 'Who is in the passage? Say your name.', 'Feathers. I hear feathers.', 'Do not touch the machine. Whoever you are.', 'A wing, again. Closer.'],
      alarmed: ['Bird! In my office!', 'The machine! Not the machine!', 'Captain! There is a… there is not a bird. There is a bird!', 'My log! Not on my log!', 'The wheel! It has a wheel!', 'Close the hatch! Close everything!'],
      afterwards: ['One wheel short. I heard it go. It walked.', 'Nine wheels. I will count again. Nine.', 'My log is… I will copy it out.', 'We do not log it. The captain says.', 'She will be sending tonight. I will not hear her properly.', 'Quiet, please. I am listening.'],
      extra: {
        search: ['Under the table. Behind the set.', 'Listen. Everyone listen.'],
        lost: ['It has gone forward. I hear it.', 'Gone. Up. Out.'],
        // (middles) His log, spoiled from the pipes: he takes it aft to the captain at arm's length.
        log: ['Hm? …The pipes. On my log.', 'Captain. The pipes are dripping. On the log.'],
      },
    },
    {
      // (walkout, D109) Matros Ilyin, at the mess table under the pipe run, writing home.
      who: 'ilyin',
      role: 'guard',
      calm: [
        'Dear Mama. The river is very green. Again.',
        'Dear Mama. The potatoes are in the tubes. Do not tell anyone.',
        'What rhymes with Dartmouth? Nothing. Good.',
        'Dear Mama. I have a hammock. Two men share it. Not at once.',
        'Dear Mama. The English drink tea also. We are not so different.',
        'Page four. Mama reads page four first. It must be good.',
      ],
      suspicious: [
        'Hm? Feet. Somebody on the plates.',
        'Who is there? I am writing to my mother.',
        'Something walked past. I will not put it in.',
        'Kotov? Is that you? Kotov has big feet. These are small.',
        'Dear Mama. Something is in the boat. Crossed out.',
        'If it is the Captain, I am writing the log. Very neatly.',
      ],
      alarmed: [
        'Bird! On the plates! With feet!',
        'Not on my letter! Not on Mama!',
        'Captain! A bird! I am writing it down!',
        'It walked over the envelope! There is a footprint!',
        'Get it out! Mama will smell it on the paper!',
        'Alarm! Or not. Captain? Which?',
      ],
      afterwards: [
        'Dear Mama. A gull came aboard. Crossed out.',
        'I will say it was a quiet evening. It was, mostly.',
        'Mama will not believe this. I do not believe this.',
        'Page five. Nothing happened. Then a gull.',
        'The envelope is sealed. Whatever it saw, it stays in.',
        'Tomorrow I write about the weather. Safer.',
      ],
      extra: {
        // The tell as he finishes reading it back; what he says when he looks up at the gull overhead.
        letter: ['There. Now the envelope.'],
        looks: ['A gull. On the pipes. With a wheel. No. She will think I drink.', 'Again. With the wheel. I am not writing this down.'],
        // (pushback, Y-7) A gull called on the pipes: he goes to ask, he asks, he comes back with the answer.
        ask: ['That was a gull. In a submarine. I will ask.', 'Captain. Permission to ask. Is there a bird?', 'There is no bird. I have asked.'],
      },
    },
    {
      who: 'chaikin',
      role: 'guard',
      calm: ['Gently, gently. She is old. So am I.', 'Stow the potatoes forward. Not in the tubes. …In the tubes, then.', 'Touch wood. Somebody find wood.', 'Marshal at half past. Everybody be a submarine.', 'She leaks where she leaked in 1945. Leave her be.', 'The log is for things that happened.'],
      suspicious: ['I did not see that.', 'Nobody saw that.', 'Something has come aboard. Something has not come aboard.', 'Look at the gauges. Only the gauges.', 'If it is a bird, it is ashore. We are a submarine.', 'Do not speak of it. Speaking makes it so.'],
      alarmed: ['There is no bird! There cannot be a bird!', 'Everyone look at the floor!', 'It is not there! It is not THERE!', 'Get it out without seeing it!', 'Who brought a bird? Nobody brought a bird!', 'A bird below decks! We are finished! We are not finished!'],
      afterwards: ['We will not log this.', 'Touch the table on your way past. All of you.', 'It was never aboard. Note that it left.', 'Log it: stores embarked. Nothing else embarked.', 'A gull. In my boat. My name is Chaikin. Do not laugh.', 'Back to work. We are a submarine.'],
      extra: { notThere: ['There is no bird. There cannot be a bird. We are a submarine.'] },
    },
    {
      who: 'borovsky',
      role: 'guard',
      calm: ['Nine. Ten. Eleven.', 'Dear Mama, today I guard a boat that goes under the water. I am on the part that does not.', 'Twelve. Thirteen. That one clinks.', 'A submarine. In a river. In Devon. I write it and they think I drink.', 'Fourteen. Mind the hatch.', 'Nineteen months. Now eighteen. I crossed one off.', 'The Starshina is in Exeter. Lapin has a clipboard. God help the Navy.'],
      suspicious: ['Is that… no. Please no. Not on a submarine.', 'Shoo. This is a military vessel. I think.', 'You. Here. Of course here.', 'I do not see you. You know I do not see you.', 'Go home, bird. I will go home also. One day.', 'Do not go down the hatch. Do NOT go down the hatch.'],
      alarmed: ['Bird! Down the hatch! Sorry! Bird!', 'Corporal, it… there is no corporal. Captain!', 'It went in! It went IN!', 'Stop! Not into the Navy!', 'It has a wheel! Why does it have a wheel?', 'Captain, I did not see it! I saw it!'],
      afterwards: ['Twenty-four. All down. Also a gull.', 'Dear Mama. A Marshal spoke to me.', 'Leave. He said leave. I heard it.', 'The Colonel will remember. Will the Colonel remember?', 'I told the truth. It felt strange.', 'Somewhere a gull has a wheel. Good luck to it.'],
      extra: { counting: ['Nine.', 'Ten.', 'Eleven.', 'Twenty. Twenty-one.'], happy: ['No, Comrade Marshal.'] },
    },
    {
      // The stores chain's first man (game id chain1), holding the clipboard. His kinds of guard line are the generic
      // ones, as before (the seeded generator is untouched); these are what he says in earshot.
      who: 'lapin',
      role: 'npc',
      calm: [
        'Crate. Pass. Crate. Pass. I am a natural leader.',
        'Loading a submarine by lamplight. They will never believe this in Kaluga.',
        'The Starshina is on a course in Initiative. I am practising it for him.',
        'Gentlemen, a crate a minute and we are in bed by midnight.',
      ],
      suspicious: ['A gull on the Navy. The Navy’s problem, gentlemen.', 'Our feathered friend. Good evening.', 'Kulik, if you see a gull, you did not.'],
      alarmed: ['Man the crates!', 'Gull below decks! Not our deck!', 'Keep passing! Panic in an orderly chain!'],
      afterwards: ['Twenty-four crates. None dropped. Nobody in charge. A triumph.', 'Postcard home: in charge today. Nobody noticed, including me.', 'When the Starshina asks, it was teamwork.'],
    },
    {
      // The chain's second man (game id chain2).
      who: 'kulik',
      role: 'npc',
      calm: ['Who made Lapin in charge? …The clipboard did.', 'If I drop one, is it a court martial or just a form?', 'Crate. Crate. Is this the last crate? It is never the last crate.'],
      suspicious: ['Lapin? A gull. On the boat. Is that allowed?', 'It looked at me. I passed it a crate. I did not pass it a crate.', 'Are gulls on the list? There is no list. There is a clipboard.'],
      alarmed: ['It went in! Into the Navy!', 'Lapin! What do we do? You have the clipboard!', 'Shoo! Gently! It is a submarine!'],
      afterwards: ['Was that my fault? It was the Navy’s fault.', 'I shall not mention the submarine in my letter.', 'Nobody was in charge, and it went quite well. Is that allowed?'],
    },
    {
      // The chain's last man, at the hatch end (game id chain6).
      who: 'osipov',
      role: 'npc',
      calm: ['Thirty-seven days. Sunday does not count.', 'Pass the crate. Ask nothing. Second rule.', 'No Starshina, and Lapin in charge. I have guarded worse. Once.'],
      suspicious: ['Gull on the casing. The Navy’s arc.', 'I see it. I am choosing to have seen a crate.', 'Hm. It has a plan. Lapin has a clipboard. An even match.'],
      alarmed: ['Now it is our arc! Keep passing!', 'Not on the crates! Those are potatoes!', 'After it! No. Stay in the chain. Chain first.'],
      afterwards: ['Nothing happened. Agreed? Agreed.', 'Write: Navy. Always write Navy.', 'A good chain. Nobody shouted. You notice it, without a Starshina.'],
    },
    {
      who: 'krull',
      role: 'npc',
      calm: ['Nobody reads the manual. I am the manual.', 'This says: do not open while submerged. Whoever wrote it was right.', 'Coco. Schlaf. Good dog.'],
      suspicious: ['Something is in the passage. It is not a rating.', 'Coco is sniffing. Coco does not sniff for nothing.', 'Kapitän, I think you have a visitor.'],
      alarmed: ['That is a gull. In a U-boat. I will write to Rostock.', 'Coco! Sitz! Not the gull!', 'Do not pull that lever. Nobody pull that lever.'],
      afterwards: ['I will write to Rostock. Rostock will not reply.', 'The label says alarm. It meant alarm.', 'Coco slept through it. Coco is wiser than all of us.'],
    },
    {
      who: 'marshal',
      role: 'npc',
      calm: ['A submarine. Very old. Like me. Good.', 'What is your name, soldier?', 'Is there tea aboard? There is always tea aboard.'],
      suspicious: ['There was a gull on the casing.', 'Why is the captain not looking at anything?', 'They are hiding something. Probably laundry.'],
      alarmed: ['Ha.', 'Thirty men in vests. At ease, comrades.', 'Captain, your boat is very lively.'],
      afterwards: ['Are you happy, soldier?', 'Good. An honest man. Colonel, give him leave.', 'I shall take the train on Friday. Trains do not dive.'],
    },
    {
      who: 'grushkov',
      role: 'npc',
      calm: ['The staff car will not start. We WALK. Magnificent.', 'Marshal, the submarine. As promised. Underwater, when required.', 'Shoulders BACK, Private. You are on a SUBMARINE.'],
      suspicious: ['What is that gull doing on the Navy?', 'Lieutenant Voronova’s gulls. Hers. Not mine.', 'Ignore it. It is the Navy’s problem.'],
      alarmed: ['WHO AUTHORISED THE VESTS?!', 'A wheel? WHAT wheel?', 'This is the Lieutenant’s gull! I said so!'],
      afterwards: ['Leave! At once! …In due course.', 'Write: the Navy lost it. Not us. The Navy.', 'Wind. Below decks. It happens.'],
    },
  ],

  lost: 'The operation was lost. The operative was not. Nothing is filed, and S-197 has another night of stores to take aboard.',
  debrief: {
    standard:
      'DEBRIEF. The wheel came home on Mrs Wimbush, who wishes it known that she did not flap. Without it S-197 cannot encipher what Michman Golubev hears. The Marshal asked a private a question tonight and was told the truth, and Private Borovsky has been given leave, which is now in the Colonel’s in-tray. The Colonel has blamed the Adjutant’s gulls. The Adjutant has written to us. This morning there was a note in the Dorothy May’s pot, which nobody but Section G has ever used, addressed in a neat hand to the Dorothy May, both of her.',
    compromised:
      'DEBRIEF. The operative was put out on the quay in a potato bucket, unhurt and unrepentant. The wheel stayed aboard. Mrs Wimbush went back in for it later, by herself; one doesn’t ask. Golubev’s log was untouched, and he will have his third bearing before long. Private Borovsky has been given leave, which is now in the Colonel’s in-tray. This morning there was a note in the Dorothy May’s pot, addressed in a neat hand to the Dorothy May, both of her.',
  },

  intercept: {
    id: 'm4.intercept',
    heading: 'S-197 · DECK LOG (FAIR COPY) · 11.6.67',
    body: [
      '21.10 Stores embarking. 24 crates.',
      '21.12 Shore party (army) passing crates. No sergeant visible. Singing.',
      '21.20 No bird.',
      '21.24 No bird (second occasion).',
      '21.27 Alarm. Cause: lever.',
      '21.28 Ship’s company on casing for Marshal, informally dressed.',
      '21.40 Cipher wheel not found. Searched. Not found.',
      'Captain’s order: the wheel is not to be logged as missing until it has been missing for longer.',
    ],
    footnote: 'Note in another hand (Michman Golubev): One wheel short. I heard it go. It walked.',
    alt: [
      {
        when: 'The alarm was not pulled.',
        body: ['21.10 Stores embarking. 24 crates.', '21.12 Shore party (army) passing crates. No sergeant visible. Singing.', '21.20 No bird.', '21.24 No bird (second occasion).', '21.30 Marshal aboard. Inspection satisfactory. Marshal spoke to sentry.', '21.40 Cipher wheel not found. Searched. Not found.', 'Captain’s order: the wheel is not to be logged as missing until it has been missing for longer.'],
      },
      {
        when: 'Compromised: the hatch shut with the wheel aboard, and the gull put out on the quay.',
        body: ['21.10 Stores embarking. 24 crates.', '21.20 No bird.', '21.26 Hatch shut. Bird found below. Put ashore in a potato bucket.', '21.40 Cipher wheel present. Counted twice.', 'Captain’s order: the bird is not to be logged.'],
        footnote: 'Note in another hand (Michman Golubev): The wheel was not where I left it. Wheels do not walk. I have asked.',
      },
    ],
  },

  committee: [
    { when: 'Always.', text: 'The Committee did not authorise this operation and therefore has no remarks.' },
    { when: 'Always.', text: 'The Committee is not clear what a cipher wheel is for, and does not wish to be told.' },
    { when: 'The alarm was pulled.', text: 'Thirty Soviet sailors were seen in their vests. The Committee notes this was not a Section G objective.' },
    { when: 'Compromised.', text: 'One potato bucket, Soviet Navy issue, has been retained by the operative. The Committee would like it returned.' },
  ],

  personnel: [
    { id: 'm4.no_bird', kind: 'citation', title: 'No Bird', text: 'Was not seen aboard S-197, on the captain’s authority.', when: 'Left without the crew admitting to a bird.' },
    { id: 'm4.quiet_feet', kind: 'citation', title: 'Quiet Feet', text: 'Crossed a steel deck without being heard. Mother has tried. She cannot.', when: 'Never heard on the plates.' },
    { id: 'm4.illegible', kind: 'citation', title: 'Illegible', text: 'Rendered two bearings on Mother’s wireless unreadable by the means available.', when: 'The bearing log spoiled.' },
    { id: 'm4.vests', kind: 'citation', title: 'Informally Dressed', text: 'Caused a ship’s company to parade in its vests before a Marshal.', when: 'The alarm pulled after 21.25.' },
    { id: 'm4.did_not_flap', kind: 'citation', title: 'Did Not Flap', text: 'Walked a heavy wheel out of a submarine. Mrs Wimbush approves, which is rare.', when: 'The wheel carried out without flying.' },
    { id: 'm4.supper', kind: 'citation', title: 'Ship’s Biscuit', text: 'Took supper aboard a Soviet submarine. The Committee asks what it was.', when: 'Food from the galley.' },
    { id: 'm4.chain', kind: 'citation', title: 'Through the Chain', text: 'Went aboard past a stores chain that was supervising itself. Nobody was in charge. Several were.', when: 'Aboard without any man of the stores chain seeing the gull.' },
    { id: 'm4.heard', kind: 'reprimand', title: 'Heard', text: 'Was heard on the deck plates by a man with his eyes shut.', when: 'Heard by Golubev.' },
    { id: 'm4.bucket', kind: 'reprimand', title: 'Bucket', text: 'Left a submarine in a bucket. The bucket has not been returned.', when: 'Compromised.' },
  ],

  sectionOrders: 'Starshina Filin: on course (Initiative), Exeter. Pte Lapin: found in charge of the stores chain; no order traced, none required. Crates embarked: 24. Dropped: none. District Return: thirty-first of thirty-one.',
  borovskyFile: 'Asked by the Marshal whether he was happy. Said no. Given leave by order of the Marshal. Leave warrant in the Commandant’s in-tray.',
  pot: 'A typed note, in an envelope, addressed to the Dorothy May (both).',
  mothersNote: 'Did not flap. Neither did I, at the time.',
  garrisonNote: 'The passenger. (S-197, unofficially.)',
};
