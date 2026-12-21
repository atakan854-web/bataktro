// @ts-check
import { suitOf } from './trick.js';

// A crossing gives up either the keepsake or the fire reward. The keepsake
// remembers the first qualifying win, but upgrades only after settlement.
const trials = {
  lead: ['Win a trick you open', (s, t) => !t.before],
  small: ['Win with a 10 or lower', (s, t, c) => c.rank <= 10],
  cut: ['Win with a trump', (s, t, c) => suitOf(c, s.koz) === s.koz],
  reply: ['Win a trick a rival opens', (s, t) => t.before > 0],
  side: ['Win with a scoring Sidecard', (s, t) => t.result.scoringIds.includes(t.side.id)],
  plain: ['Win without a trump card of your own', (s, t, c) => suitOf(c, s.koz) !== s.koz],
  pair: [
    'Win with a matching pair',
    (s, t, c) => [...t.table.filter((p) => p.seat).map((p) => p.card), t.side].some((x) => x.rank === c.rank),
  ],
  court: ['Win with a Jack, Queen or King', (s, t, c) => c.rank >= 11 && c.rank <= 13],
  streak: ['Win two tricks in a row', (s) => s.history.at(-1)?.winner === 0],
};
const objects = [
  null,
  ['Bottle map', 'lead', 'The ink runs. A trail of fox prints appears.'],
  ['Brass key', 'cut', 'The key turns in a cell of warm wax.'],
  ['Honeycomb', 'small', 'A spark inside the wax lights the forge.'],
  ['Red feather', 'plain', 'The feather points toward the buried tower.'],
  ['Glass shard', 'court', 'A wing beats in the reflection.'],
  ['Firebird', 'streak', 'Two wingbeats carry you to the ferry.'],
  ['Sea pearl', 'side', 'The pearl hums a note the choir forgot.'],
  ['Lost note', 'reply', 'Your echo wakes the bell.'],
  ['Silver bell', 'pair', 'Two matching chimes crack the ice.'],
  ['Moon sliver', 'small', 'A sliver of moonlight shows the river ford.'],
  ['Ice runner', 'streak', 'The sled skims over a crack in the lake.'],
  ['Blue shadow', 'plain', 'The shadow tugs at a kite string.'],
  ['Kite string', 'cut', 'One sharp tug sets the mill turning.'],
  ['Black thread', 'side', 'The thread pulls a star out of the loom.'],
  ['Night cloak', 'reply', 'A child stirs under the cloak.'],
  ['Lily bud', 'court', 'The bud opens just enough to admit the sun.'],
  ['Pond seed', 'lead', 'Two green leaves unfold in the first light.'],
];
export function relic(step) {
  const entry = objects[step];
  if (!entry) return null;
  const [name, key, memory] = entry;
  return { name, goal: trials[key][0], memory, key };
}
export function markRelic(r, detail) {
  const s = r.round;
  if (r.flareAt === r.step || s.keepsake || detail.winner !== 0 || !detail.result) return;
  const item = relic(r.step);
  if (!item) return;
  const card = detail.table.find((p) => p.seat === 0).card;
  if (!trials[item.key][1](s, detail, card)) return;
  s.keepsake = { id: detail.result.handType, trick: s.handsPlayed };
  detail.found = item.name;
}
export function grantRelic(r) {
  const found = r.round.keepsake;
  if (!found || r.flareAt === r.step || !relic(r.step)) return;
  r.levels[found.id] = (r.levels[found.id] ?? 1) + 1;
  return found.id;
}

// The bidder speaks at the table. The crossing carries the narrator's part.
const voices = [
  [
    'Found this bottle in my net. Why is the map still wet?',
    'Those tracks were here before the sun went missing.',
    'I saw three tails slip into the reeds.',
  ],
  [
    'I only stole the key. Ask who paid me.',
    'That pollen on your coat? The hive can smell it.',
    'I promised the little gardener I’d hide the trail.',
  ],
  [
    'Sunrise is taxable. You can appeal at sunset.',
    'Break the wax and we’ll hear the firebird again.',
    'Listen. The first ray is buzzing.',
  ],
  [
    'I made the lock. I never saw the prisoner.',
    'This feather burned a hole in my apron.',
    'Who pays a smith in sunflower seeds?',
  ],
  [
    'That tower is upside down. Dig.',
    'I can hear a beak tapping under the glass.',
    'Hold a shard to the sun. See the bars?',
  ],
  [
    'They said guard the key. Nobody said don’t play fetch.',
    'One note from that cage could melt my keys.',
    'Open the cage. I want to see it fly.',
  ],
  [
    'A feather for passage. A pearl for air.',
    'We sail down. Hold your breath.',
    'No gull has ever flown this deep.',
  ],
  [
    'Someone stole the last note of our lullaby.',
    'If I stop singing the whole sea wakes up.',
    'The tower sings back, a beat too late.',
  ],
  [
    'I said drop anchor! Who dropped the ship?',
    'I’ve been deaf in one ear since the last toll.',
    'Three chimes and the tide goes out.',
  ],
  [
    'I caught a voice in a bubble. Hear it?',
    'Even the wolves are tired of howling.',
    'The pines have been whispering all winter.',
  ],
  [
    'My sled runs on moonlight. Climb aboard.',
    'That river used to flow the other way.',
    'There’s a shadow under the ice. Yours?',
  ],
  [
    'The lake cracked first. Then my hand.',
    'I saw a string sewn to the fourth ray.',
    'Mind the crack. It goes all the way up.',
  ],
  [
    'My biggest kite came back with a shadow.',
    'Don’t cut that line unless you can fly.',
    'Someone ordered a whole sky of black silk.',
  ],
  [
    'I count nights by the turns of this wheel.',
    'A child paid us to wind the dark.',
    'Follow that thread. Mind the stars.',
  ],
  [
    'I hemmed the night. You’re standing on the loose end.',
    'I sewed the last star into her pocket.',
    'It’s a child’s cloak. Feel how small the sleeves are.',
  ],
  [
    'My lily dies in daylight. What would you have done?',
    'She has watered it every hour since the theft.',
    'One pale flower for a world of mornings.',
  ],
  [
    'Your seed needs light. Her lily needs shade.',
    'Could they take turns?',
    'I remember dusk. Both flowers would see it.',
  ],
  [
    'Leave one hour for my lily. You can have the rest.',
    'One last deal before the birds start.',
    'Bring our gardener a dusk she can trust.',
  ],
];
export const voice = (step, seat) => voices[step % 18]?.[seat - 1] ?? '';
const farewells = [
  [
    'Bram saves a drop of light for every cell.',
    'Cora pries the last worker free of the wax.',
    'Buzz hums the hive awake.',
  ],
  [
    'Pyre drops the key in your lap and waits for another throw.',
    'Flint bends the bars into a perch.',
    'Ruby takes a feather and opens the sea road.',
  ],
  [
    'Skiff ties the bell to the prow.',
    'Nix catches a silver bubble and lets it rise.',
    'Reef rings the bell once for every drowned sailor.',
  ],
  [
    'Rime knots the shadow to a kite.',
    'Floe follows the shadow to a spool of string.',
    'Tusk pulls a kite string free of the ice.',
  ],
  [
    'Lace stitches a pocket for the seed.',
    'Silk folds the cloak around a shivering child.',
    'Spool unravels a path into her garden.',
  ],
  [
    'Vesper lights the first lamp at dusk.',
    'Lux gives the moon the day off.',
    'Alba opens a window to the morning.',
  ],
];
export function farewell(step, seat) {
  return farewells[Math.floor((step % 18) / 3)][seat - 1];
}

// Losing an object changes how the traveller finds the next one.
const losses = [
  '',
  'The map tears. A brass key falls from the fold, sticky with honey.',
  'The key snaps. A comb of wax falls into your hands.',
  'The wax burns away. A single red feather survives.',
  'The feather blows through a window. You catch a shard.',
  'The shard shatters. A firebird steps out of the glass.',
  'The bird flies off, dropping a pearl into your palm.',
  'The pearl sinks. One note floats back up.',
  'The note fades. A silver bell answers.',
  'The bell cracks. Inside lies a sliver of moon.',
  'The sliver melts under a passing sled. A runner comes loose.',
  'The runner splinters. Its blue shadow keeps moving.',
  'The shadow slips away, tangled in a kite string.',
  'The string snaps. One black thread stays wound around your finger.',
  'The thread slips through your fingers and weaves itself into a cloak.',
  'A child takes the cloak and hands you a lily bud.',
  'The bud wilts. One seed rattles inside.',
  'The seed slips into the pond. Tiny roots catch in the mud.',
];
export function lostMemory(r) {
  return r.round.keepsake && r.broken && !r.reward?.relic ? losses[r.step] || '' : '';
}

// Clearing the score gate does not mean the player beat the opening bidder.
export function mapEnding(duel) {
  if (!duel || duel.you > duel.them) return '';
  if (duel.you === duel.them) return 'You split the find. They take the bottle, you take the map.';
  return (
    [
      '',
      'Max hauls in the bottle. You pull the map from a knot in his net.',
      'Luna sails off with the bottle. The map sticks to your paddle.',
      'Kai pockets the bottle. The map slips out into the reeds.',
    ][duel.rival] || 'You find the map in the reeds.'
  );
}
