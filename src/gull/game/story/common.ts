/**
 * What the base mission says in every file (src/gull/game/mission.ts): Mother's lines for being seen, lost, robbed
 * back and so on, and the Committee's standing remarks on the review. `%who%`, `%item%` and `%n%` are filled in at
 * play time (index.ts `fill`).
 */
import { say, type CommitteeRemark, type RadioBeat } from './types';

export const COMMON_RADIO: RadioBeat[] = [
  { id: 'common.eat_paper', when: 'Trying to eat a mission paper (once per kind of paper).', lines: [say('mother', 'Do NOT eat %item%, Scrumpy.')] },
  { id: 'common.dropped', when: 'The mission paper knocked from the beak.', lines: [say('mother', 'You’ve dropped it. Get it back before they do.')] },
  { id: 'common.cap_hit', when: 'Hit by a thrown cap, the first time.', lines: [say('mother', 'He threw his cap at you. Low and slow is how they get you. Climb away.')] },
  { id: 'common.spotted', when: 'Seen for the first time in a file.', lines: [say('mother', '%who% has seen you. Break the line of sight, over the rooftops. They search where you were last seen.', 'urgent')] },
  { id: 'common.lost', when: 'A guard loses sight of the gull, the first time.', lines: [say('mother', 'Lost you. They’ll search where they last saw you, then go back to their rounds.')] },
  { id: 'common.theft', when: 'The theft is discovered.', lines: [say('mother', '%who% has noticed it’s gone. Jumpy for a while: any gull near will draw the eye.', 'urgent')] },
  { id: 'common.recovered', when: 'A guard puts the paper back.', lines: [say('mother', 'It’s been put back where it was. Regroup, and try again.')] },
  { id: 'common.hit_twice', when: 'The second hit on one guard.', lines: [say('mother', 'Once is bad luck. Twice is a pattern, and it has been noticed.')] },
  { id: 'common.hit_thrice', when: 'The third hit on one guard.', lines: [say('mother', 'Once is tradecraft. Three times is a hobby. They know it’s you.', 'urgent')] },
  { id: 'common.tumble', when: 'The first tumble in a file.', lines: [say('mother', 'Steady. Brake with {back} before you touch down, or hold {land} and let the wings do the work.')] },
  { id: 'common.out_of_bounds', when: 'Leaving the operational area.', lines: [say('mother', 'That’s outside the operational area, Scrumpy. Come back to the harbour.')] },
  // handoff: (trains) said by src/gull/game/trains.ts, once a file. Every train on the branch is the 10.15.
  { id: 'trains.ten_fifteen', when: 'Near Kingswear’s platform while a train stands there, once a file.', lines: [say('mother', 'It is the 10.15. It has been the 10.15 for some time.')] },
  { id: 'trains.off_the_train', when: 'Put off the roof of a train at the end of the ride (the trees, the file’s edge), once a file.', lines: [say('mother', 'That train is going to Paignton, Scrumpy. You are not.')] },
  // (O-46) Inside a carriage (Mission.aboardTheTrain): a word on getting in, a warning before the doors, and the end.
  { id: 'trains.aboard', when: 'The gull first gets inside a carriage standing at the platform, once a file.', lines: [say('mother', 'You are aboard the 10.15, Scrumpy. It leaves when the guard says. Be on the platform when he does.')] },
  { id: 'trains.doors_soon', when: 'Inside a carriage with fifteen seconds until the guard shuts the doors, each departure.', lines: [say('mother', 'The guard has his whistle out. Off that train, Scrumpy. By the door you came in.', 'urgent')] },
  { id: 'trains.doors_shut', when: 'The doors are shut for the off with the gull inside.', lines: [say('mother', 'The doors are shut. Section G does not operate in Paignton. Nobody does.', 'urgent')] },
  { id: 'trains.carried_off', when: 'The train leaves with the gull inside: the file is lost.', lines: [say('mother', 'The 10.15 has left, and you with it. File closed. We start again from the top.', 'urgent')] },
  // Round "people": the town answers the gull (townsfolkPlay.ts). Once a file each.
  { id: 'common.people_fed', when: 'A townsperson tosses food for the gull, the first time in a file.', lines: [say('mother', 'A civilian has given you a crust. Accept it. The Section does not refuse rations.')] },
  { id: 'common.people_kick', when: 'Kicked at by a townsperson, the first time in a file.', lines: [say('mother', 'He kicked at you. Missed, of course. Keep a yard from the shoes.')] },
  { id: 'common.people_hit', when: 'Hit by something a townsperson threw, the first time in a file.', lines: [say('mother', 'Hit by a %what%. A gull that keeps moving is a poor target. Be one.')] },
  // (fauna, O-113) A cat has sprung at the gull and swiped: once a file.
  { id: 'common.wildlife_cat', when: 'Swiped at by a cat, the first time in a file.', lines: [say('mother', 'A cat. They work for nobody, Scrumpy. We have asked. So have the garrison.')] },
  // (badges, O-114) A rare creature entered in the spotter's book (fieldbook.ts): one of these, in turn, at most one in three minutes.
  {
    id: 'common.fieldbook_rare',
    when: 'A rare creature is entered in the spotter’s book for the first time ever, at most once in three minutes.',
    lines: [
      say('mother', '%what%. Confirmed, and entered. The Committee reminds you that the garrison is also about.', 'flavour'),
      say('mother', '%what%. That is a rare one. There is a badge for it. There is nothing to sew it on.', 'flavour'),
      say('mother', '%what%. Two of the Committee will not believe it. I have written it down.', 'flavour'),
      say('mother', '%what%, entered. The badge is being sewn by whoever does the maps. Mind the edges.', 'flavour'),
      say('mother', '%what%. The Section has wanted one of those since 1964. Nobody recalls why. Carry on.', 'flavour'),
    ],
  },
  // (mischief, O-129) The permit checks' trouble in free flight (permits.ts): there is no end sheet, so she reads it out.
  {
    id: 'common.trouble_permits',
    when: 'Free flight: a drop has come down on a permit sentry’s list; on his queue; on his list again.',
    lines: [
      say('mother', 'From the barrier: “List altered by gull. Queue returned to the beginning. One has started lunch.” Lunch, operative.'),
      say('mother', 'From the barrier: “Queue altered by gull. Queue has put its lunch away. List unaffected, and pleased.”'),
      say('mother', 'From the barrier: “Same gull. List now inside my coat. I check from memory. Nobody is who I remember.”'),
    ],
  },
  {
    id: 'common.permits_seen',
    when: 'Free flight: the first time within forty-five metres of a permit check, once the radio is quiet (permits.ts).',
    lines: [say('mother', 'Travel permits. One man, one list, one queue. They have all brought lunch. They know how long the list is.', 'flavour')],
  },
  // (orders, O-117) The orders of the day (orders.ts, ordersWatch.ts).
  {
    id: 'common.orders_start',
    when: 'Free flight begins with orders of the day still to be done in the air: two of them, or one.',
    lines: [say('mother', 'Two orders in the air today. The marker is on the nearer. Neither is urgent. They never are.'), say('mother', 'One order left in the air today. The marker is on it. After that, please yourself.')],
  },
  {
    id: 'common.order_done',
    when: 'An order of the day is carried out: one of these, in turn.',
    lines: [
      say('mother', 'Noted, stamped and entered. There is something in the pantry with your number on it.'),
      say('mother', 'That is one order done, Scrumpy. I have ticked it. The tick is in ink.'),
      say('mother', 'Done. The Committee will ask why it was ordered. I have the answer in a drawer.'),
      say('mother', 'Received. Your lunch has been entered. The Committee has already queried it.'),
      say('mother', 'Very good. That goes on Form 7G, in the column marked Useful.'),
      say('mother', 'Order carried out. You may now do as you like, which I understand you were doing.'),
    ],
  },
  {
    id: 'common.orders_all',
    when: 'The last of the day’s three orders is carried out.',
    lines: [
      say('mother', 'All three. That is the day’s work, and it is not yet dark. Go and sit on something.'),
      say('mother', 'All three orders done. I have nothing else for you today. There will be more. There is always more.'),
      say('mother', 'That is the last of today’s. The Committee has asked me to find out who is making you do it.'),
    ],
  },
  { id: 'common.week_done', when: 'The week’s standing order is completed.', lines: [say('mother', 'That completes the week’s standing order. There is a hamper. I am not to say what is in it.')] },
  { id: 'common.people_shoo', when: 'Shooed off by a townsperson, the first time in a file.', lines: [say('mother', 'Shooed. They wave, you leave. It is not personal.')] },
  { id: 'common.people_lookout', when: 'A lookout on a church tower points the gull out or salutes it, the first time in a file.', lines: [say('mother', 'The lookout has logged you. One gull, bearing uncertain. He logs every gull. It is a long book.')] },
  { id: 'common.people_permit', when: 'A sentry checking travel permits at a barrier points the gull out or salutes it, the first time in a file.', lines: [say('mother', 'He is checking travel permits. Form 17. Yours would be Form 17-G. We have not applied. Go over the top.')] },
  { id: 'common.people_swat', when: 'Swatted off a townsperson’s head, the first time in a file.', lines: [say('mother', 'That was a head, Scrumpy. Not a perch. Not in any file.')] },
  { id: 'common.people_stolen', when: 'Another gull takes food a townsperson gave, the first time in a file.', lines: [say('mother', 'Another gull had your crust. There will be a form.')] },
  // Round "garrison": the garrison's tank on its rounds (tankPatrol.ts, garrisonPlay.ts). Mother speaks once a file.
  { id: 'common.garrison_tank', when: 'The garrison’s tank first comes near the gull in a file.', lines: [say('mother', 'Tank, medium, one, with L-plates. The garrison is learning to drive. Ride it if you like. Mind the commander.')] },
  // (owner, 14 Dec 2026) The tank's gun (garrisonPlay.ts): the warning, a round that missed, a round that did not.
  { id: 'common.garrison_gun', when: 'The tank first lays its gun on the gull in a file.', lines: [say('mother', 'The tank has seen you and is laying its gun. Practice rounds, chalk. Get behind a roof, or keep moving across it.', 'urgent')] },
  { id: 'common.garrison_missed', when: 'The tank’s first round at the gull in a file misses.', lines: [say('mother', 'It missed. One practice round, chalk, written off. Do not sit still and make it easy for them.')] },
  { id: 'common.garrison_chalked', when: 'The gull is chalked by the tank’s round, the first time in a file.', lines: [say('mother', 'Chalked by a tank. You are white already, so it does not show. It is in their report all the same.', 'urgent')] },
  // (D284) The additions of 1967 in play (src/gull/game/additionsPlay.ts). Mother speaks once a file.
  { id: 'additions.bust_hit', when: 'The operative’s own dropping lands on the Premier’s bust in Royal Avenue Gardens, the first time in a file.', lines: [say('mother', 'The Premier’s hat. That will be a third wash today. The private had nothing else on.')] },
  // (enrich3, D278) What can be taken from the additions, and what Mother says of each, once a file.
  { id: 'additions.salmon', when: 'The gull takes a salmon from the netsmen’s basket, the first time in a file.', lines: [say('mother', 'One salmon. They are licensed for the netting of it. You are not licensed for anything. Carry on.')] },
  { id: 'additions.loaf', when: 'The gull takes a loaf from the field kitchen’s table, the first time in a file.', lines: [say('mother', 'A loaf. The cook will report 125 men and bread for 124. The one going without will be the cook.')] },
  { id: 'additions.sausages', when: 'The gull takes the sausages from the Punch and Judy, the first time in a file.', lines: [say('mother', 'The crocodile usually takes the sausages. The children will think this is the better version.')] },
  { id: 'additions.glass', when: 'The gull takes a glass from the kvass barrel, the first time in a file.', lines: [say('mother', 'There is a deposit on the glass, Scrumpy. Three kopecks. We shall not be paying it.')] },
  { id: 'additions.knight', when: 'The gull takes the white knight off a chess board, the first time in a file.', lines: [say('mother', 'White is a knight down. Our man was losing anyway. They are both looking under the table.')] },
  { id: 'additions.cone', when: 'The gull takes a cone from the ice-cream van, the first time in a file.', lines: [say('mother', 'An ice-cream cone. It was promised to a child. We expect a complaint, in crayon.')] },
  // handoff: (jets) the Air Regiment's low passes down the river (src/gull/game/jetsPlay.ts).
  { id: 'jets.warn', when: 'The first warning of a low pass in a file.', lines: [say('mother', 'Aircraft coming down the river, Scrumpy. When the flock goes low, go low. Or sit on something. They do not stop for gulls.', 'urgent')] },
  { id: 'jets.warn_sea', when: 'The first warning of a low pass in a file, when it comes in from the sea.', lines: [say('mother', 'Aircraft coming in from the sea, Scrumpy. When the flock goes low, go low. Or sit on something. They do not stop for gulls.', 'urgent')] },
  { id: 'jets.five', when: 'A flight of five has gone by, once a file, into a quiet radio.', lines: [say('mother', 'Five aircraft, for one river. The Air Regiment had fuel left over and the year is half gone. It will be entered as training.', 'flavour')] },
  { id: 'jets.wash', when: 'Thrown about by an aircraft’s wash, the first time in a file.', lines: [say('mother', 'That was the wash. The next one may be the aeroplane. Lower, or on a roof.')] },
  {
    id: 'jets.strike',
    when: 'Struck by an aircraft, the first time in a file.',
    lines: [say('mother', 'You have struck an aeroplane. The aeroplane came off worse. You will be named in the report.', 'urgent'), say('mother', 'One gull, one aircraft, one form. The garrison has it in writing now. Keep your head down for a while.')],
  },
  { id: 'jets.strike_again', when: 'Struck by an aircraft again in the same file.', lines: [say('mother', 'Again. The Air Regiment is running short of the form. Keep off the river when they come.', 'urgent')] },
  // (O-74) The missile batteries' practice firings (src/gull/game/samPlay.ts). Mother speaks once a file of each.
  { id: 'sam.warn', when: 'A battery’s radar first holds the gull in a file: the siren.', lines: [say('mother', 'That siren is the missile battery, and its radar has you. Get behind a roof, or go low. It cannot fire at what it cannot see.', 'urgent')] },
  { id: 'sam.hid', when: 'A battery first loses the gull and stands down in a file.', lines: [say('mother', 'It has lost you and stood down. A roof beats a radar, Scrumpy. It always has.')] },
  { id: 'sam.missed', when: 'A battery’s first round at the gull in a file misses.', lines: [say('mother', 'It missed, and must now account for the round. That is a week of forms. Next time be behind a roof before the siren stops.')] },
  { id: 'sam.marked', when: 'The gull is marked by a battery’s practice round, the first time in a file.', lines: [say('mother', 'Chalk. A practice missile, and you were the practice. It is in their report, with a diagram. Roofs, Scrumpy.', 'urgent')] },
  { id: 'sam.follow', when: 'A missile battery first wakes and follows the gull in a file, with no practice: its launchers come round after it.', lines: [say('mother', 'The battery follows anything that flies. On Tuesday it followed a kite. Mostly it only follows, Scrumpy. The siren is the other thing.', 'flavour')] },
  { id: 'sam.echo', when: 'A battery first fires a practice round at an echo within the gull’s hearing in a file, into a quiet radio.', lines: [say('mother', 'The battery is testing a round on a gull that is not there. One day it will try one that is. Mind the siren.', 'flavour')] },
  // (the lead, O-38) The paddle steamer on her round of the harbour (src/gull/game/steamer.ts): colour, once a file.
  { id: 'steamer.off', when: 'The paddle steamer is first under way in a file with the gull within sight of her, into a quiet radio.', lines: [say('mother', 'The Duke of Devonshire is in steam. The garrison calls it a cultural excursion. Attendance is voluntary, and is recorded.', 'flavour')] },
  // (the lead, O-43) The garrison's folk ensemble on the bandstand (src/gull/game/folkBand.ts): colour, once a file.
  { id: 'folk.band', when: 'The gull first comes within earshot of the bandstand in a file the garrison’s band plays in, into a quiet radio.', lines: [say('mother', 'The garrison’s folk ensemble has the bandstand. One tune, faster every time round. The Parks Committee has minuted its concern.', 'flavour')] },
  // Round "helicopters": the Air Regiment's helicopters on the river (src/gull/game/helicoptersPlay.ts).
  { id: 'heli.warn', when: 'A helicopter first comes to the harbour in a file.', lines: [say('mother', 'Helicopter on the river, Scrumpy. It will stand in the air and look at things. Go round it, never under it. Keep off the blades.', 'urgent')] },
  { id: 'heli.wash', when: 'Blown down under a helicopter’s rotor, the first time in a file.', lines: [say('mother', 'That is its downwash. It is a fan with a crew. Round it, Scrumpy, not under it.')] },
  {
    id: 'heli.strike',
    when: 'Among a helicopter’s blades, the first time in a file.',
    lines: [say('mother', 'You have flown into a helicopter. It is going home to count its blades. You will be in the report.', 'urgent'), say('mother', 'One gull, one helicopter, one form, with an annex. Keep your head down for a while.')],
  },
  { id: 'heli.strike_again', when: 'Among a helicopter’s blades again in the same file.', lines: [say('mother', 'Again. They keep a list of helicopters with gull in them, and it is getting long. Leave the next one alone.', 'urgent')] },
  { id: 'heli.at_embankment', when: 'A helicopter comes to a stand off the Embankment, once a file, into a quiet radio.', lines: [say('mother', 'It is counting the boats on the moorings. It counted them yesterday. The numbers did not agree.', 'flavour')] },
  { id: 'heli.at_kingswear', when: 'A helicopter comes to a stand off Kingswear station, once a file, into a quiet radio.', lines: [say('mother', 'It is checking the train against the timetable, from above. The train is the 10.15. It is always the 10.15.', 'flavour')] },
  { id: 'heli.at_sandquay', when: 'A helicopter comes to a stand off Sandquay, once a file, into a quiet radio.', lines: [say('mother', 'It is inspecting the boom. The boom is where it was. This will be confirmed in writing.', 'flavour')] },
  // handoff: (floats) The garrison's courier seaplane (src/gull/game/seaplanesPlay.ts).
  { id: 'floats.warn', when: 'The courier seaplane first comes in from the sea in a file.', lines: [say('mother', 'Their courier seaplane, in past the castles. Keep off its propeller and out of its run. Sit on the run and it must go round.')] },
  { id: 'floats.round_gull', when: 'The gull sits on the water in the seaplane’s run and she goes round again, the first time in a file.', lines: [say('mother', 'It has gone round again, on account of one gull. That is two minutes of their petrol. Well sat, Scrumpy.')] },
  { id: 'floats.round_boat', when: 'A boat in the run sends the seaplane round, into a quiet radio.', lines: [say('mother', 'It has gone round again, for a boat. The boat has not noticed.', 'flavour')] },
  { id: 'floats.round_pilot', when: 'The seaplane goes round for no reason but her pilot’s, into a quiet radio.', lines: [say('mother', 'It has gone round again. Nothing was in the way. The pilot did not care for the look of it. There is a box for that.', 'flavour')] },
  { id: 'floats.long', when: 'The gull is still in the run at the second approach and the seaplane lands past it, once a file.', lines: [say('mother', 'It has landed long, to go round you. It asked once. It will not ask again.')] },
  { id: 'floats.late', when: 'The seaplane has been kept waiting, once a file, into a quiet radio.', lines: [say('mother', 'Their seaplane is late. The timetable has been corrected to agree with it.', 'flavour')] },
  { id: 'floats.moored', when: 'The seaplane has picked up her buoy with the gull near, once a file, into a quiet radio.', lines: [say('mother', 'It brings this week’s forms and takes away last week’s, corrected. The launch signs for both.', 'flavour')] },
  { id: 'floats.ride', when: 'The gull stands on the seaplane as she lies, once a file, into a quiet radio.', lines: [say('mother', 'You are standing on their post. It is a good view and a safe one, until the engine starts.', 'flavour')] },
  { id: 'floats.putoff', when: 'The gull is blown off the seaplane as she opens her engine, the first time in a file.', lines: [say('mother', 'It is leaving, and you are not on the manifest. Off behind, and no harm done.')] },
  { id: 'floats.wash', when: 'Blown about in the wash of the seaplane’s propeller, the first time in a file.', lines: [say('mother', 'That was its wash. A thousand horses, all breathing out. Beside it, not behind it.')] },
  { id: 'floats.strike', when: 'The gull meets the seaplane’s propeller, or the seaplane at speed, the first time in a file.', lines: [say('mother', 'You have flown into the post. It had four blades and right of way. Shake it off, Scrumpy.', 'urgent')] },
  { id: 'floats.strike_again', when: 'The gull meets the seaplane again in the same file.', lines: [say('mother', 'Again. They now keep a form for it with your description already typed.', 'urgent')] },
  { id: 'floats.gone', when: 'The seaplane has gone out to sea, once a file, into a quiet radio.', lines: [say('mother', 'It has gone, with last week’s mistakes. There will be more. There is always a next week.', 'flavour')] },
  { id: 'heli.at_castle', when: 'A helicopter comes to a stand between the castles, once a file, into a quiet radio.', lines: [say('mother', 'It is watching the sea for the Royal Navy. There is a form for sighting one. It has never been used.', 'flavour')] },
];

/** The Committee's standing remarks on every review, by what happened. */
export const COMMON_REMARKS = {
  compromised: { when: 'The operation was Compromised.', text: 'The operation is recorded as Compromised. The operative is recorded as present, uninjured and unrepentant.' },
  carried: { when: 'Carried off inside the train (O-46).', text: 'The operative left the operational area by the 10.15 to Paignton, inside it. No ticket was held. The file is recorded as Compromised.' },
  ghost: { when: 'Never seen, no question mark.', text: 'The operative was at all times indistinguishable from an ordinary gull. The Committee can offer no higher praise.' },
  wondered: { when: 'Never seen, but a question mark.', text: 'The operative was never identified, though a gull was thought of, once or twice, in a tone the Committee does not care for.' },
  seen: { when: 'Seen three times or more.', text: 'The operative was observed on %n% occasions. The Committee reminds all ranks that the ‘S’ in ‘Section G’ does not stand for ‘Seen’.' },
  pasty: { when: 'The pasty eaten or stashed.', text: 'The pasty was, by all accounts, excellent.' },
  chips: { when: 'Three chips or more.', text: '%n% chips were requisitioned. The Quartermaster asks whether all were strictly operational.' },
  lunch: { when: 'One or two chips.', text: 'Lunch was requisitioned in accordance with Standing Order 4 (Morale).' },
  noFood: { when: 'No food at all.', text: 'No food was secured. The operative is reminded that lunch is not optional.' },
  tea: { when: 'Tea spilled.', text: 'Tea, Soviet issue, was lost in the course of operations (mugs: %n%). No regret is recorded.' },
  landings: { when: 'Three tumbles or more.', text: 'Landings were described by an observer as ‘enthusiastic’. Further practice is recommended.' },
  headwear: { when: 'Struck by a thrown cap.', text: 'The operative was struck by enemy headwear (occasions: %n%). A claim for injury will not be entertained.' },
  // handoff: (jets) the low passes (jetsPlay.ts remarks): one of these at most.
  jets_strike: { when: 'Struck by an aircraft.', text: 'The operative was struck by an aircraft of the Air Regiment (occasions: %n%). The aircraft came off worse, and has said so on Form AV-17.' },
  jets_wash: { when: 'Thrown about by aircraft, never struck.', text: 'The operative was blown about by low-flying aircraft (occasions: %n%). The aircraft did not notice. The Committee did.' },
  jets_clear: { when: 'Aircraft passed, and the gull kept clear.', text: 'Low-flying aircraft passed (%n%). The operative kept low, as a gull does, and is in nobody’s report.' },
  jets_parade: { when: 'File 2: no aircraft.', text: 'No aircraft flew. The Air Regiment was not invited to the parade, and has put that in writing.' },
  jets_mist: { when: 'File 5: no aircraft.', text: 'No aircraft flew. Nothing flies low in a river mist, which the Section counts among the mist’s virtues.' },
  jets_gale: { when: 'File 6: no aircraft.', text: 'No aircraft flew. The Air Regiment does not fly low in a gale. Section G does. This has been noted.' },
  jets_range: { when: 'File 7: no aircraft.', text: 'No aircraft flew. The Air Regiment does not fly through the Navy’s practice. The Navy had said eleven.' },
  jets_vault: { when: 'File 8: no aircraft.', text: 'No aircraft flew. None was heard in the casemates, where nothing is heard but reading aloud.' },
  // (owner, 14 Dec 2026) the tank's gunnery (garrisonPlay.ts remarks): one of these at most.
  tank_chalked: { when: 'Chalked by the tank’s practice round.', text: 'The operative was marked with chalk by Tank 217 (occasions: %n%). The gunner has been commended. The Section finds this hard to forgive.' },
  tank_missed: { when: 'Fired on by the tank, never chalked.', text: 'Tank 217 fired on the operative (rounds, practice, chalk: %n%) and marked the town instead. The rounds have been written off.' },
  // (O-74) the batteries' practice firings (samPlay.ts remarks): one of these at most.
  sam_marked: { when: 'Marked by a battery’s practice round.', text: 'The operative was marked with chalk by a practice missile (occasions: %n%). The battery has framed the radar plot. The Section has not.' },
  sam_missed: { when: 'Fired on by a battery, never marked.', text: 'The missile battery fired on the operative (rounds, practice: %n%) and missed. Each round is a week of forms, which the Section counts a success.' },
  sam_hid: { when: 'Tracked by a battery, which lost the gull and stood down.', text: 'The missile battery tracked the operative (occasions: %n%) and lost it among the rooftops. Its radar operator has been spoken to.' },
  // (helicopters) a helicopter met at close quarters (helicoptersPlay.ts remarks).
  // handoff: (floats) the courier seaplane met, or sent round (seaplanesPlay.ts remarks).
  float_strike: { when: 'Struck by the courier seaplane.', text: 'The operative met the garrison’s courier seaplane (occasions: %n%). The post was not delayed. The Committee finds this the most worrying part.' },
  float_round: { when: 'The courier seaplane was sent round by a gull in its run.', text: 'The garrison’s courier was sent round again by a gull sitting on the river. The pilot’s report gives its position exactly, and its attitude at length.' },
  heli_strike: { when: 'Among a helicopter’s blades.', text: 'The operative met a helicopter of the Air Regiment at close quarters (occasions: %n%). Its crew describe the gull as ‘deliberate’. The Committee makes no comment.' },
} satisfies Record<string, CommitteeRemark>;
