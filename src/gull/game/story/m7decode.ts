/**
 * File 7's walk-in: the words of Seaman (Gull) Baklanov's signal and of the sheet it is read on (decode.ts has the rules).
 *
 * The owner asked for a codebreaking task with a Russian gull who has stowed away aboard the cruiser, wants to come
 * over, knows the ship, and does not squawk in English. He is invented (chaika is a gull, and the file's officers
 * already have birds' surnames); he taps Morse with a spoon on a paint tin, enciphered as he learned it over her
 * wireless office, and what he taps is Russian in our letters. So there are two things to do: turn the wheel until it
 * is Russian (the crib is tea), and then find out what the Russian means, which he shows, since the Section's one
 * phrasebook was divided at the dissolution and only the English half is aboard.
 *
 * The Russian is real and a seaman's: «выстрел» is both a shot and a boat boom, «трап» is a ship's ladder, «камбуз»
 * a galley, «нос» a nose and a ship's bows. Nothing here is taken from any film or book.
 */

export interface DecodeWordText {
  /** The word as it stands in the signal, and as it is read back to him (the dictionary's form). */
  ru: string;
  /** What he does when it is read back to him. */
  mime: string;
  /** What it means: the scrap of the book's English half that is right. */
  en: string;
  /** The same, as it fits the sentence. */
  fit: string;
  /** Mother, when it is found. */
  found: string;
  /** Wrong scraps that have an answer of their own. */
  decoys: Record<string, string>;
}

export const M7_DECODE = {
  title: 'Signal from a gull',
  heading: 'TAKEN DOWN BY HAND · 06.10 TO 10.49 · SPOON ON PAINT TIN',
  /** What he tapped, deciphered: Russian in our letters. */
  plain: 'CHAI V ODINNADTSAT. NOS SLEP. LEVYI BORT, POD VYSTRELAMI. TRAP. NAD NIM VENTILYATOR KAMBUZA. SAMOVAR ODIN. PROSHU UBEZHISHCHA. CHIPS.',
  crib: 'CHAI',
  wheel: {
    stamp: 'In cipher',
    note:
      'He taps a spoon on a paint tin. It is Morse, and I have it down in letters. It is also in cipher: he learned his signalling on top of her wireless office, and he learned what he heard.\n\n' +
      'Before their wheel went back I took a rubbing of it. This is the rubbing, on a jam-pot lid. Turn it until the signal means something. He will have begun with tea. They all do. Find CHAI.',
    signed: 'D.M.Y.',
    /** Mother, at a setting that is not it (by the setting). */
    no: ['No.', 'That is not a language.', 'Nearer Welsh.', 'Mr Tozer says that one is a village in Cornwall.', 'No. Keep turning.', 'Not unless he is a Finn.', 'It is a small wheel, Scrumpy. One of them is right.', 'No.'],
    there: 'CHAI. There. Set it.',
    notYet: 'That does not say CHAI, Scrumpy.',
    given: 'Give it here. There: CHAI. Set it.',
    start: 'As he tapped it. Turn the wheel.',
    /** The button under her note: on to the work. */
    go: 'To the wheel',
  },
  mime: {
    stamp: 'In Russian',
    note:
      'Russian, in our letters. Now it wants reading.\n\n' +
      'The Section had one Russian phrasebook (Admiralty, 1943). At the dissolution it was divided between Registry and Stores, down the middle. I have the English half. So I read him each word back, and he shows us what it means.',
    signed: 'D.M.Y.',
    start: 'CHAI is tea. That we had. The rest he will show us.',
    /** His answer to a wrong scrap that has none of its own, in turn. */
    no: ['He shakes his head.', 'No. He does it again, slower.', 'He looks at Mr Tozer. Mr Tozer shrugs.', 'He taps NYET. That one I knew.'],
    given: 'I shall do this one.',
    go: 'Read him the first word',
  },
  /** The English half's scraps that belong to no word of his: the book of 1943 expected to be asking for coal. */
  spare: ['coal', 'a convoy', 'twelve', 'the wardroom', 'an anchor', 'fog'],
  words: [
    {
      ru: 'ODINNADTSAT',
      mime: 'He taps the tin eleven times. Mr Tozer counted. He does it again, in case.',
      en: 'eleven',
      fit: 'eleven',
      found: 'Eleven. Tea at eleven. We knew. He does not know we knew.',
      decoys: { twelve: 'Mr Tozer counted eleven. Mr Tozer counts fish for a living.' },
    },
    {
      ru: 'NOS',
      mime: 'He points his beak up at the ship’s. Then, slowly, at his own.',
      en: 'a nose; of a ship, the bows',
      fit: 'bows',
      found: 'Her nose. Her bows.',
      decoys: { 'an anchor': 'He points higher. The pointed end. All of it.' },
    },
    {
      ru: 'SLEP',
      mime: 'He puts a wing across his eyes and walks off the end of the punt.',
      en: 'blind',
      fit: 'blind',
      found: 'Blind. Her bows are blind. He has sat under them since dawn and nothing has fired. He is back on the punt.',
      decoys: { fog: 'There is no fog. He has checked. He does it again and gets wetter.' },
    },
    {
      ru: 'LEVYI BORT',
      mime: 'He holds out his left wing. He looks at it, to be sure.',
      en: 'port side',
      fit: 'Port side',
      found: 'Port side. Where the lighters lie.',
      decoys: { 'starboard side': 'His left, Scrumpy. He checked.' },
    },
    {
      ru: 'VYSTREL',
      mime: 'He stands rigid, straight out from the tin, and hangs a boat from himself. Then, in fairness, he falls over as if shot.',
      en: 'a boom, for boats',
      fit: 'booms',
      found: 'A boom, for boats. She has two out across the lane. Under both.',
      decoys: { 'a shot': 'It is that as well. The Russian Navy sees no difficulty. He means the one you can fly under.' },
    },
    {
      ru: 'TRAP',
      mime: 'He climbs the paint tin. One foot, then the other. At the top he looks pleased.',
      en: 'a ladder, ship’s',
      fit: 'ladder',
      found: 'The ladder. That is where you climb.',
      decoys: { 'a trap': 'The book is firm. “Ladder, ship’s. Not a trap.” In 1943 somebody had asked.' },
    },
    {
      ru: 'KAMBUZ',
      mime: 'He stirs the tin with the spoon. He tastes it. He looks at the sea for some time.',
      en: 'the galley',
      fit: 'galley',
      found: 'The galley. Its ventilator is over the ladder. He lives in it.',
      decoys: { porridge: 'That is what is in it. Buckwheat. Three hundred days. He tapped that part twice.', 'the wardroom': 'Nobody looks at the sea like that over the wardroom’s cooking.' },
    },
    {
      ru: 'UBEZHISHCHE',
      mime: 'He turns his back on the ship, walks to our end of the punt and stands as near the chips as the punt allows.',
      en: 'asylum',
      fit: 'asylum',
      found: 'Asylum. Granted, I suppose. There is nobody left to refuse it.',
      decoys: { lunch: 'That too. In that order, he says.' },
    },
  ] as DecodeWordText[],
  /** The reading: {0} to {7} are the words above, in order; tea is the crib. */
  template: 'Tea at {0}. Her {1} are {2}. {3}, under the {4}. The {5}. Above it, the {6}’s ventilator. One samovar. I ask {7}. Chips.',
  /** A word not yet found stands in the reading as he tapped it. */
  pending: ['ODINNADTSAT', 'NOS', 'SLEP', 'LEVYI BORT', 'VYSTRELY', 'TRAP', 'KAMBUZ', 'UBEZHISHCHA'],
  done: {
    stamp: 'Read',
    note: 'That is the way in, from one who lives in it. The last word needed no book.\n\nRead it once more, and go. Eleven has not moved.',
    signed: 'D.M.Y.',
    particulars: 'Seaman (Gull) Baklanov. Baltic Fleet, not on its books. Came aboard at Kronstadt in a ventilator. Buckwheat porridge, three hundred days.',
  },
} as const;
