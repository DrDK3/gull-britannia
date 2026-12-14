/**
 * "Mother notices": what Section G says when the player does something nobody asked for. Each moment names the game
 * event a hook would listen for, the condition in words, how often it may play, and two or three ways of saying it.
 * Pick a variant the player has not heard most recently. Lines are flavour unless they help, in which case normal.
 *
 * The narrator (../narrator.ts) plays them: it detects each `event`, keeps the gap and the `repeat` rule, and picks a
 * variant with its own generator. A moment it cannot detect yet is listed in its NOT_YET with the reason.
 */
import { say, type ReactiveMoment } from './types';

export const REACTIVE: ReactiveMoment[] = [
  // ---------------------------------------------------------------- flying and landing
  {
    id: 'idle_nest',
    event: 'idle',
    when: 'On the nest at the start for twenty seconds without taking off.',
    repeat: 'file',
    variants: [
      say('mother', 'Whenever you’re ready. The occupation isn’t going anywhere. That’s rather the problem.', 'flavour'),
      say('mother', 'The nest will still be here. So, regrettably, will they.', 'flavour'),
    ],
  },
  {
    id: 'tumble_first',
    event: 'tumble',
    when: 'The first tumble of the campaign.',
    repeat: 'once',
    variants: [say('mother', 'Landings are a matter of confidence, Scrumpy. Yours is excessive.', 'flavour'), say('mother', 'That was a landing in the sense that you are now on the ground.', 'flavour')],
  },
  {
    id: 'tumble_third',
    event: 'tumble',
    when: 'The third tumble in one file.',
    repeat: 'file',
    variants: [
      say('mother', 'An observer describes your landings as enthusiastic. I have asked him to stop observing.', 'flavour'),
      say('gristle', 'Ten out of ten for commitment, Lead. None for the rest.', 'flavour'),
    ],
  },
  {
    id: 'high',
    event: 'altitude',
    when: 'More than 80 m above the water for ten seconds.',
    repeat: 'cooldown',
    variants: [say('mother', 'That’s rather high. Gulls of no interest fly lower.', 'flavour'), say('mother', 'Up there you’re a speck. Specks don’t steal dispatches.', 'flavour')],
  },
  {
    id: 'fast_dive',
    event: 'dive',
    when: 'Diving faster than 25 m/s within 30 m of a guard.',
    repeat: 'cooldown',
    variants: [say('mother', 'Very fast. Very conspicuous. Very satisfying, I imagine.', 'flavour'), say('mother', 'Gulls do dive like that. At fish. Is he a fish?', 'flavour')],
  },
  {
    id: 'paddling',
    event: 'afloat',
    when: 'Floating for thirty seconds.',
    repeat: 'file',
    variants: [say('mother', 'Are you… paddling? On Section G’s wireless time?', 'flavour'), say('mother', 'Gulls float. Operatives float with purpose. Find one.', 'flavour')],
  },
  {
    id: 'hop_first',
    event: 'hop',
    when: 'The first hard arrival of the campaign that was not quite a tumble: a hop and a flutter.',
    repeat: 'once',
    variants: [
      say('mother', 'That was a landing with a bounce in it. Gulls bounce. Operatives would rather not.', 'flavour'),
      say('mother', 'Arrived. Twice, by the look of it.', 'flavour'),
    ],
  },
  {
    id: 'stall',
    event: 'stall',
    when: 'Flying slower than the wings will bear, for two seconds, the first time in a file.',
    repeat: 'file',
    variants: [
      say('mother', 'You’ve stopped flying, Scrumpy. The ground will be along shortly.', 'flavour'),
      say('gristle', 'Nose down, Lead. Air goes over the wings, not past them.', 'flavour'),
    ],
  },
  {
    id: 'kite',
    event: 'kite',
    when: 'Hanging still in a headwind (kiting) for five seconds.',
    repeat: 'cooldown',
    variants: [
      say('mother', 'Hanging in the wind like that. Very gull. Carry on.', 'flavour'),
      say('gristle', 'Look at him, kiting. Showing off for the Kommandatura.', 'flavour'),
    ],
  },
  {
    id: 'splashdown',
    event: 'land',
    when: 'The first landing on the water of the campaign.',
    repeat: 'once',
    variants: [
      say('mother', 'You’re in the river. Gulls sit on rivers. Operatives get off them again.', 'flavour'),
      say('mother', 'Afloat. Nobody counts the gulls on the water. Do not give them a reason to start.', 'flavour'),
    ],
  },
  {
    id: 'long_drop',
    event: 'hit',
    when: 'A hit from 25 m up or more, the first in a file.',
    repeat: 'file',
    variants: [
      say('mother', 'From that height you were barely a gull at all. Noted.', 'flavour'),
      say('gristle', 'Twenty-five yards if it’s an inch. The Padre has never managed that, and he has God.', 'flavour'),
    ],
  },
  {
    id: 'kingswear',
    event: 'area',
    when: 'Over Kingswear in Files 1 and 2, where there is nothing to do.',
    repeat: 'file',
    files: ['m1', 'm2'],
    variants: [say('mother', 'That’s Kingswear. We have nobody in Kingswear. Nobody does.', 'flavour'), say('mother', 'Kingswear. Lovely from here. Stay here.', 'flavour')],
  },
  {
    id: 'out_far',
    event: 'outOfBounds',
    when: 'Leaving the operational area for the second time in a file.',
    repeat: 'file',
    variants: [say('mother', 'The Committee’s writ ends at the harbour. So, I’m afraid, does mine. Come back.'), say('mother', 'Out there you are just a gull. In here you are a gull on the payroll. Come back.')],
  },

  // ---------------------------------------------------------------- food
  {
    id: 'chip_third',
    event: 'food',
    when: 'The third chip eaten in one file.',
    repeat: 'file',
    variants: [say('mother', 'That’s three. The Quartermaster counts, you know. He has nothing else.', 'flavour'), say('mother', 'Three chips. Standing Order 4 says lunch. It does not say lunches.', 'flavour')],
  },
  {
    id: 'crust',
    event: 'food',
    when: 'A crust eaten off the pavement.',
    repeat: 'file',
    variants: [say('mother', 'A crust. Off the pavement. Standing Order 4 does not require dignity.', 'flavour'), say('mother', 'Somebody’s dropped crust. Waste not.', 'flavour')],
  },
  {
    id: 'fishhead',
    event: 'food',
    when: 'A fish head eaten.',
    repeat: 'file',
    variants: [say('mother', 'A fish head. One does not ask where.', 'flavour'), say('wimbush', 'Mr Wimbush used to say the head is the best bit. He was wrong about most things.', 'flavour')],
  },
  {
    id: 'pantry_first',
    event: 'stash',
    when: 'Food stashed at the nest for the first time in the campaign.',
    repeat: 'once',
    variants: [say('mother', 'Into the pantry ledger. The Quartermaster will initial it.', 'flavour'), say('mother', 'Stashed. The pantry is the only part of Section G that shows a profit.', 'flavour')],
  },
  {
    id: 'pantry_third',
    event: 'stash',
    when: 'The third item stashed in the campaign.',
    repeat: 'once',
    variants: [say('mother', 'The pantry is doing better than our budget. Don’t tell the Committee.', 'flavour'), say('wimbush', 'A lovely pantry, dear. Very well kept.', 'flavour')],
  },
  {
    id: 'pasty_unseen',
    event: 'food',
    when: 'The pasty taken without Mrs Pascoe seeing.',
    repeat: 'file',
    files: ['m1'],
    variants: [say('mother', 'The bakery will blame the Russians. Everyone does. It’s very restful.', 'flavour'), say('mother', 'Mrs Pascoe was at her oven. She will find out at one o’clock.', 'flavour')],
  },
  {
    id: 'bun_second',
    event: 'food',
    when: 'A second saffron bun taken.',
    repeat: 'file',
    files: ['m2'],
    variants: [say('mother', 'Two buns. The Marshal has noticed. The Marshal appears to approve.', 'flavour'), say('gristle', 'Save one for the Wing, Lead. No? No.', 'flavour')],
  },
  {
    id: 'mud_worm',
    event: 'food',
    when: 'A worm taken from the mud.',
    repeat: 'file',
    files: ['m3'],
    variants: [say('mother', 'A worm. Very convincing. You look like every other gull out there. That is the idea.', 'flavour'), say('mother', 'Lunch on the mud. The Kommandatura has given you a table.', 'flavour')],
  },

  // ---------------------------------------------------------------- paper
  {
    id: 'eat_paper_second',
    event: 'eatPaper',
    when: 'A second attempt to eat a mission paper in the campaign.',
    repeat: 'once',
    variants: [say('mother', 'Scrumpy. We have discussed paper.'), say('mother', 'Standing Order 2. I wrote it with you in mind.')],
  },
  {
    id: 'set_down_twice',
    event: 'setDown',
    when: 'The mission paper set down in the field for the second time.',
    repeat: 'file',
    variants: [say('mother', 'You keep putting it down. People will think you don’t want it.', 'flavour'), say('mother', 'If you leave it there much longer it will be filed.', 'flavour')],
  },
  {
    id: 'early_drop',
    event: 'perch',
    when: 'Perched on the drop before carrying anything to drop.',
    repeat: 'file',
    variants: [say('mother', 'That’s the drop. It works better with something to drop.', 'flavour'), say('mother', 'Admiring the boat? So does everyone.', 'flavour')],
  },

  // ---------------------------------------------------------------- the guards
  {
    id: 'stare',
    event: 'scout',
    when: 'Scouting a guard from less than 10 m.',
    repeat: 'cooldown',
    variants: [say('mother', 'You’re staring. Gulls don’t stare. Gulls glance, and then they take things.'), say('mother', 'Closer than that and he’ll want to know your name.')],
  },
  {
    id: 'among_friends',
    event: 'company',
    when: 'Loafing among other gulls for ten seconds, the first time in a file.',
    repeat: 'file',
    variants: [say('mother', 'Good. Among friends. Nobody counts gulls in a crowd.', 'flavour'), say('mother', 'Standing Order 1. An operative is at all times a gull. Preferably several.', 'flavour')],
  },
  {
    id: 'loiter',
    event: 'conspicuous',
    when: 'Marked as loitering alone near a guard for the first time in a file.',
    repeat: 'file',
    variants: [say('mother', 'You’re loitering. Gulls loiter in company.'), say('mother', 'One gull on its own, watching. That isn’t a gull. That’s a policeman.')],
  },
  {
    id: 'hover',
    event: 'conspicuous',
    when: 'Marked as hovering alone over the guarded thing.',
    repeat: 'file',
    variants: [say('mother', 'Hovering over the table isn’t what gulls do. It’s what you do.'), say('mother', 'Down, or away. Not hanging there like a question.')],
  },
  {
    id: 'gave_up',
    event: 'guardState',
    when: 'A guard gives up his search for the first time in a file.',
    repeat: 'file',
    variants: [say('mother', 'He’s given up. They always give up. It’s what they’re trained for.', 'flavour'), say('mother', 'Back to his rounds. Write nothing, think nothing. A sound system.', 'flavour')],
  },
  {
    id: 'tea_twice',
    event: 'hit',
    when: 'A second hit in the same guard’s tea.',
    repeat: 'file',
    variants: [say('mother', 'Twice in the tea. He will begin to think it personal. It is.', 'flavour'), say('mother', 'He takes it with milk. Not that.', 'flavour')],
  },
  {
    id: 'hobby',
    event: 'hit',
    when: 'A third hit on Borovsky in any one file.',
    repeat: 'file',
    variants: [say('mother', 'Once is tradecraft. Three times is a hobby.'), say('mother', 'Leave the boy alone, Scrumpy. He has enough to write home about.')],
  },
  {
    id: 'clerk_hit',
    event: 'hit',
    when: 'A hit on Mr Widger.',
    repeat: 'file',
    variants: [say('mother', 'He’s a clerk, not a target. Although.', 'flavour'), say('mother', 'Mr Widger is a ratepayer. Mostly.', 'flavour')],
  },
  {
    id: 'officer_hit',
    event: 'hit',
    when: 'A hit on Colonel Grushkov.',
    repeat: 'file',
    variants: [say('mother', 'That was the Commandant. He won’t mention it. He’ll mention nothing else.', 'flavour'), say('gristle', 'Six rows of ribbons. Seven now.', 'flavour')],
  },
  {
    id: 'adjutant_hit',
    event: 'hit',
    when: 'A hit on Lieutenant Voronova.',
    repeat: 'file',
    variants: [say('mother', 'That was the Adjutant. She will have noted the time.', 'flavour'), say('mother', 'I shouldn’t have done that. She keeps a list.', 'flavour')],
  },
  {
    id: 'marshal_wing',
    event: 'hit',
    when: 'A Wing hit on the Marshal’s greatcoat.',
    repeat: 'file',
    files: ['m2'],
    variants: [say('wimbush', 'Oh, the greatcoat. Oh dear. Oh, well done.', 'flavour'), say('nelson', 'Struck her colours. Nobody saw. Very good.', 'flavour')],
  },
  {
    id: 'cordon',
    event: 'conspicuous',
    when: 'Inside a cordon (a restricted area) for the first time in a file.',
    repeat: 'file',
    variants: [say('mother', 'That’s inside the rope. Anything inside the rope is interesting. Including you.'), say('mother', 'The sign says no entry. They mean it for gulls as well. Nobody told them we read.')],
  },

  // ---------------------------------------------------------------- the people of the town
  {
    id: 'courier_near',
    event: 'near',
    when: 'Perched within 10 m of the courier at his lunch.',
    repeat: 'file',
    files: ['m1'],
    variants: [say('mother', 'That’s the courier. He eats like a man with nowhere to be. He has somewhere to be.', 'flavour'), say('mother', 'Lance-Corporal Utkin, on his second helping. Count the helpings. They are your clock.', 'flavour')],
  },
  {
    id: 'pascoe_near',
    event: 'near',
    when: 'Perched within 8 m of Mrs Pascoe’s door while she is in it.',
    repeat: 'file',
    files: ['m1'],
    variants: [say('mother', 'Mrs Pascoe. She has been told about gulls. She has opinions.', 'flavour'), say('mother', 'She watches the sill, then the oven. She is not paid to watch the sill.', 'flavour')],
  },
  {
    id: 'borovsky_after',
    event: 'near',
    when: 'Perched within 8 m of Borovsky after he has let the gull go.',
    repeat: 'file',
    files: ['m3', 'm4', 'm5'],
    variants: [say('mother', 'Leave him be. He’s done enough for one week.', 'flavour'), say('mother', 'He’s seen you. He’s decided not to. It’s a kindness. Don’t abuse it.', 'flavour')],
  },
  {
    id: 'mug',
    event: 'perch',
    when: 'Perched on Borovsky’s barrel beside his mug.',
    repeat: 'file',
    files: ['m1'],
    variants: [say('mother', 'You are sitting next to his tea. He will regard this as a declaration.'), say('mother', 'That is his mug. He writes to his mother about that mug.', 'flavour')],
  },

  // ---------------------------------------------------------------- the Wing
  {
    id: 'wing_miss_twice',
    event: 'wing',
    when: 'Two Wing passes in a row with no hits.',
    repeat: 'file',
    files: ['m2'],
    variants: [say('gristle', 'Twice. The Embankment is now very thoroughly bombed.', 'flavour'), say('mother', 'The Embankment is suing for peace. Try the soldiers.', 'flavour')],
  },
  {
    id: 'wing_twice',
    event: 'wing',
    when: 'The formation broken for a second time.',
    repeat: 'file',
    files: ['m2'],
    variants: [say('nelson', 'Again. England expects, and England is getting.', 'flavour'), say('padre', 'And again. Some people never learn. Thank heaven.', 'flavour')],
  },
  {
    id: 'signal_no_wing',
    event: 'signal',
    when: 'Signalling away from the Wing’s roost.',
    repeat: 'cooldown',
    variants: [say('mother', 'They can’t hear you from there. Mrs Wimbush can’t hear anyone from anywhere, but still.', 'flavour'), say('gristle', 'Lovely noise, Lead. Wrong roof.', 'flavour')],
  },
  {
    id: 'canopy',
    event: 'perch',
    when: 'Perched on the stand canopy, above the Adjutant.',
    repeat: 'file',
    files: ['m2'],
    variants: [say('mother', 'On the canopy. Directly above the Adjutant. You have a sense of occasion.'), say('mother', 'She is reading the Order. You are reading her. Don’t let her look up.')],
  },

  // ---------------------------------------------------------------- endings
  {
    id: 'ghost_delivery',
    event: 'deliver',
    when: 'Delivered without being spotted or raising a question mark.',
    repeat: 'file',
    variants: [say('mother', 'Not a feather out of place. I shan’t tell the Committee; they’d only expect it.'), say('mother', 'Nobody saw a thing. I shall write that down, and then nobody will have read it.')],
  },
  {
    id: 'loud_delivery',
    event: 'deliver',
    when: 'Delivered while being chased or with the ladder at “alarmed”.',
    repeat: 'file',
    variants: [say('mother', 'Delivered. Loudly. We’ll call it a demonstration.'), say('mother', 'Received. The whole town knows you have been. So, received.')],
  },
  {
    id: 'slow_file',
    event: 'idle',
    when: 'Five minutes without progress on any objective; after that, ten minutes apart.',
    repeat: 'cooldown',
    variants: [say('mother', 'Take your time. The Kommandatura certainly does.', 'flavour'), say('mother', 'I’ve made a pot of tea. I shall drink it. Then I shall worry.', 'flavour')],
  },

  // ---------------------------------------------------------------- later files
  {
    id: 'plates',
    event: 'noise',
    when: 'Heard walking on the deck plates for the first time.',
    repeat: 'file',
    files: ['m4'],
    variants: [say('mother', 'Tiptoe, Scrumpy. If gulls can.'), say('mother', 'Every step on that plate is a bell. The pipes are quieter.')],
  },
  {
    id: 'dog_food',
    event: 'near',
    when: 'Carrying food within 15 m of the dog when not trying to lure him.',
    repeat: 'file',
    files: ['m5'],
    variants: [say('mother', 'She can smell what you’re carrying. Either use it or eat it.'), say('mother', 'A dachshund has noticed your lunch. That is either a problem or a plan.')],
  },
  {
    id: 'night_high',
    event: 'altitude',
    when: 'Flying above 40 m after dark.',
    repeat: 'cooldown',
    files: ['m6'],
    variants: [say('mother', 'Lower. The moon is behind you and you have a silhouette.'), say('mother', 'Against the sky you are a shape. Against the water you are nothing. Be nothing.')],
  },
  {
    id: 'last_look',
    event: 'perch',
    when: 'Perched on the nest during File 6, before the ring.',
    repeat: 'file',
    files: ['m6'],
    variants: [say('mother', 'Home. I shan’t be at the other end of this much longer. Don’t mind it.', 'flavour'), say('mother', 'You were hatched about a hundred yards from there. Did you know? It’s in your file.', 'flavour')],
  },
];
