/**
 * Kingswear's roads as numbered in docs/1967/kingswear.md, each tied to the line in the game's data that draws it
 * (`osm<i>`: the i-th line of public/geo/features.json's railway; otherwise a siding of src/render/layout67/plan.ts).
 */
export const ROADS: readonly { no: number; src: string; name: string; colour: string; width: number }[] = [
  { no: 1, src: 'osm6', name: 'Platform 1 road (west face, under the shed) to the junction at n 353', colour: '#1d1d1d', width: 3 },
  { no: 2, src: 'osm4', name: 'Platform 2 road (east face) to the junction at n 353', colour: '#1d1d1d', width: 3 },
  { no: 3, src: 'osm3', name: 'Release road (run-round) beside road 1, to the bridge', colour: '#444', width: 2 },
  { no: 4, src: 'osm2', name: 'Crossover, release road to platform 1 road', colour: '#444', width: 2 },
  { no: 5, src: 'osm5', name: 'Wharf road on the river side', colour: '#6a4a36', width: 2 },
  { no: 6, src: 'osm7', name: 'Back siding east of platform 2', colour: '#6a4a36', width: 2 },
  { no: 7, src: 'wharf', name: 'Wharf siding along the river wall', colour: '#6a4a36', width: 2 },
  { no: 8, src: 'turntable-road', name: 'Turntable road', colour: '#6a4a36', width: 2 },
  { no: 9, src: 'carriage-1', name: 'Carriage siding 1', colour: '#6a4a36', width: 2 },
  { no: 10, src: 'carriage-2', name: 'Carriage siding 2', colour: '#6a4a36', width: 2 },
  { no: 11, src: 'yard-1', name: 'Yard siding', colour: '#6a4a36', width: 2 },
  { no: 12, src: 'osm1', name: 'The single running line north, over the bridge to Britannia Crossing', colour: '#1d1d1d', width: 3 },
  { no: 13, src: 'osm10', name: 'The second road over the bridge (the 1928 bridge was built for two)', colour: '#444', width: 2 },
  { no: 14, src: 'osm9', name: 'Hoodown siding north of the creek', colour: '#6a4a36', width: 2 },
];
