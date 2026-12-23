/**
 * The second sittings (agent sitting, D174): a file that has been closed can be sat again, and the garrison has read
 * the report of the first. Only the words that differ are here; the rest is the file's own (m1.ts). What changes in
 * play is in the mission (`Mission.sitting`). Same rules as every line in this folder.
 */
import { say, type FileId, type SecondSitting } from './types';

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

export const SECOND: Partial<Record<FileId, SecondSitting>> = { m1: M1_SECOND };
