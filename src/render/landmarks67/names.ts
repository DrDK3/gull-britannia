/**
 * The names of 1967 for places the data names as they are today (reports/Dartmouth and the Dart in 1967.md, the
 * audit's names row; docs/1967/landmarks.md). Today's name → the name in June 1967; an empty string means no name
 * should be shown (the 1967 harbour office is not known). The game shows no place labels in play; this is for any
 * screen that does.
 */
export const NAMES_1967: Readonly<Record<string, string>> = {
  'The Royal Dart (former hotel, now apartments)': 'Royal Dart Hotel',
  'Royal Dart Hotel': 'Royal Dart Hotel',
  'Market House Inn': 'Market Inn',
  'The Dolphin Inn': 'Royal Union Inn',
  'The Dolphin': 'Royal Union Inn',
  'The Windjammer': 'Commercial Hotel',
  'The Raleigh Court': 'Raleigh Hotel',
  'Coastwatch Lookout Station': 'Brownstone Battery (disused)',
  'Harbour Office': '',
  'Kingswear Railway Station': 'Kingswear station (British Railways)',
  'Newcomen Engine': 'Newcomen Memorial Engine',
  'St Petrox Church': "St Petrox",
  "St Saviour's Church": "St Saviour's",
};

/** A place's name as of June 1967 (unchanged where it was the same). */
export function name1967(name: string): string {
  return NAMES_1967[name] ?? name;
}
