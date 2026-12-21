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
    'A brass key drops from a fox’s sleeve. It smells of honey.',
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
    'Halo Lux Alba',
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
export const tactics = ['Sheds short suits', 'Pushes high cards', 'Saves high cards'];
export function tactic(step, seat) {
  return (seat + step) % 3;
}
