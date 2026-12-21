// @ts-check
// The route is derived from the hand number. Old saves, replays and retries visit the same tables.
const stops = [
  [
    'Night Pond',
    'Max Luna Kai',
    'Someone stole the sunrise. A bottle washes up with a map to six lost rays.',
    'You win the map. Three wet paw prints lead into the reeds.',
  ],
  [
    'Foxglove Wood',
    'Pip Thorn Fern',
    'The thieves cut through a forest of giant flowers. Follow their pollen.',
    'A brass key slips from the dealer’s sleeve. It smells of honey.',
  ],
  [
    'Honey Hall',
    'Bram Cora Buzz',
    'The hive keeps the first ray locked in a honeycomb.',
    'The first ray melts the wax. A path of sparks runs up the mountain.',
  ],
  [
    'Coal Town',
    'Otto Ash Flick',
    'A chimney coughs up a feather still warm from the sun.',
    'The smith admits he forged a cage for a bird made of fire.',
  ],
  [
    'Glass Dunes',
    'Reed Dust Sola',
    'The dunes ring like bells. Every grain of glass reflects the same tower.',
    'The glass breaks. A caged bird calls out from below.',
  ],
  [
    'Cinder Keep',
    'Pyre Flint Ruby',
    'The jailers wager a burning feather against your map.',
    'The firebird flies free. Its feather lights the second ray.',
  ],
  [
    'Blue Harbor',
    'Ebb Mako Gull',
    'The bird leads you to a ferry that sails beneath the waves.',
    'Your prize is a pearl. Hold it under your tongue to breathe underwater.',
  ],
  [
    'Coral Choir',
    'Fin Shelly Koi',
    'The reef sings a lullaby to keep the sea asleep.',
    'One singer misses a note. The tide pulls back from a drowned tower.',
  ],
  [
    'Tide Bell',
    'Skiff Nix Reef',
    'The third ray sleeps inside a bell at the bottom of the sea.',
    'The bell rings. A third ray rises in a cloud of silver bubbles.',
  ],
  [
    'Frost Pines',
    'Bo Rune Moss',
    'Bubbles freeze on the pine needles. One holds a voice asking for help.',
    'The voice belongs to the moon. She has been awake for a hundred nights.',
  ],
  [
    'Aurora Pass',
    'Yuki Ivo Mist',
    'The moon offers a shortcut across a river of light.',
    'You win a sled and three silver runners for the climb.',
  ],
  [
    'Ice Crown',
    'Rime Floe Tusk',
    'The fourth ray lies beneath a lake of blue ice.',
    'The ice splits. The fourth ray casts a shadow that points up.',
  ],
  [
    'Kite Fields',
    'Dart Gale Wisp',
    'Follow the shadow. It is stitched to a kite the size of a house.',
    'You cut the strings. The kite carries you above the clouds.',
  ],
  [
    'Cloud Mill',
    'Puff Bree Zeph',
    'A windmill turns backwards, winding the night around its axle.',
    'The sails stop. A trail of black thread stretches to the stars.',
  ],
  [
    'Star Loom',
    'Lace Silk Spool',
    'Three weavers have sewn the fifth ray into a cloak of night.',
    'The fifth ray slips through a torn seam. The cloak belongs to a child.',
  ],
  [
    'Pale Garden',
    'Plum Zinn Bud',
    'A small keeper waters flowers that bloom only in darkness.',
    'The keeper admits she hid the sun to save the last night lily.',
  ],
  [
    'Sun Dial',
    'Sol Noon Dusk',
    'You offer her a seed from home. It needs both day and night to grow.',
    'She plants it and returns the key to the eastern gate.',
  ],
  [
    'Dawn Gate',
    'Vesper Lux Alba',
    'Win the last ray. Let the moon sleep and bring morning to the pond.',
    'Six rays become one sun. At dusk the keeper’s lily opens beside your door.',
  ],
];
export const chapterNames = [
  'The lost map',
  'The firebird',
  'A sunken song',
  'The sleepless moon',
  'The night weavers',
  'The last lily',
];
export const gatePay = 4;
export const firePay = (step) => gatePay + Math.min(5, Math.floor(step / 3)) * 2;
export function destination(step) {
  const index = step % stops.length;
  const [place, cast, story, ending] = stops[index];
  return {
    place,
    names: ['You', ...cast.split(' ')],
    story: step < 18 ? story : 'The pond dreams of ' + place + ' again. Its keepers want a rematch.',
    ending: step < 18 ? ending : 'Another reflection fades. The current carries you on.',
    index,
    chapter: Math.floor(index / 3),
  };
}
export const safeNames = ['You', 'Max', 'Luna', 'Kai'];
export function crew(round) {
  return round?.stop == null ? safeNames : destination(round.stop).names;
}
export const tactics = ['Usually opens short suits', 'Usually opens high', 'Usually opens low'];
export function tactic(step, seat) {
  return (seat + step) % 3;
}
// Each table combines an opening preference with a situational response.
export const tells = [
  ['Echo', 'Takes a tie before raising'],
  ['Riptide', 'Pulls trump on the lead'],
  ['Blitz', 'Raises high before the last seat'],
  ['Pocket', 'On a reply, takes the cheapest win'],
  ['Decoy', 'With a long side suit, leads low'],
  ['Reflection', 'Mirrors a Jack or higher on a reply'],
];
export function tell(step, seat) {
  // Each row belongs to one table. No adjacent tables share an opening/response pair.
  return [
    [0, 3, 2],
    [2, 1, 3],
    [3, 2, 0],
    [4, 3, 5],
    [1, 4, 1],
    [5, 5, 4],
    [3, 2, 0],
    [1, 3, 2],
    [2, 0, 3],
    [3, 5, 4],
    [4, 1, 1],
    [5, 4, 5],
    [2, 0, 3],
    [3, 2, 1],
    [0, 3, 2],
    [5, 4, 2],
    [1, 1, 4],
    [4, 5, 5],
  ][step % 18][seat - 1];
}
// Suns are a separate duel score. They never multiply bids or ordinary tricks.
export function dawnDuel(r) {
  const s = r.round;
  if ((r.step !== 17 && r.boss !== 'dawn') || !s.rival) return null;
  const rival = s.rival.seat;
  const last = s.history[7]?.winner;
  const suns = (i) => s.taken[i] + (last === i ? 2 : 0);
  return { name: crew(s)[rival], you: suns(0), them: suns(rival), won: suns(0) > suns(rival) };
}
// Prefer the specific opening policy when it overrides the general one.
export function openingLine(step, seat) {
  const m = tell(step, seat);
  return m === 1
    ? 'Leads high trump when possible'
    : m === 4
      ? 'Leads low from a long side suit'
      : tactics[tactic(step, seat)];
}
export function tellLine(step, seat) {
  const move = tell(step, seat);
  const style = tactic(step, seat);
  return [
    ['Short lead · matches ties', 'High lead · matches ties', 'Low lead · matches ties'],
    ['Draws trump · sheds short suits', 'Draws trump · raises high', 'Draws trump · saves high cards'],
    ['Short lead · raises high', 'Leads high · raises high', 'Low lead · raises high'],
    ['Short lead · cheap reply', 'High lead · cheap reply', 'Low lead · cheap reply'],
    ['Long suit · low opener', 'Long suit · high replies', 'Long suit · saves high cards'],
    ['Short lead · mirrors J or higher', 'High lead · mirrors J or higher', 'Low lead · mirrors J or higher'],
  ][move][style];
}
