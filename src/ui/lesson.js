// @ts-check
import { makeCard as c, rankLabel } from '../core/cards.js';
import { leader, legalCards } from '../core/trick.js';
import { scoreTrick } from '../core/run.js';
import { btn, dialog, card, suitNames, tone } from './common.js';
import './lesson.css';

const steps = [
  {
    title: 'Beat the 8',
    prompt: 'Three rivals played Hearts. Match the first symbol and go higher if you can.',
    table: [c(4, 'H'), c(8, 'H'), c(7, 'H')],
    choices: [c(6, 'H'), c(11, 'H'), c(13, 'C')],
    why: ['You have a higher Heart. Try the Jack.', '', 'You still have Hearts. Match that symbol first.'],
    result: 'The Jack beats the 8. You win all four cards. That’s one trick.',
  },
  {
    title: 'Beat the Ace',
    prompt:
      'No Diamonds left in your hand. Spades are trump, the power suit. Even the lowest Spade beats that Ace.',
    table: [c(14, 'D'), c(6, 'D'), c(9, 'D')],
    choices: [c(2, 'S'), c(12, 'H'), c(14, 'C')],
    why: ['', 'Hearts have no power here. Look for a Spade.', 'That Ace is a Club. Play your trump instead.'],
    result: 'The 2 of Spades takes it. You pick the power suit at the start of each Solo blind.',
  },
  {
    title: 'Make a Pair',
    prompt: 'Spades are still trump. Both win. Which one matches the extra card on the right, the Sidecard?',
    table: [c(4, 'C'), c(6, 'C'), c(3, 'C')],
    choices: [c(10, 'S'), c(9, 'S')],
    side: c(9, 'H'),
    why: ['The 10 wins, but the 9 makes a Pair with the Sidecard. Try it.', ''],
    result:
      'The 10 alone earns 45 points. Here you get 10 chips for the Pair, 20 for the trick and 27 for the two 9s. Trump counts twice.',
  },
];
export function lesson(index, attempt, start) {
  const step = steps[index];
  const pick = step.choices[attempt];
  const table = step.table.map((card, i) => ({ card, seat: i + 1 }));
  const trial = pick ? [...table, { seat: 0, card: pick }] : table;
  const wins = pick && legalCards(step.choices, table, 'S').includes(pick) && leader(trial, 'S').seat === 0;
  const score =
    wins &&
    step.side &&
    scoreTrick(
      { changes: [], traits: [], style: 'classic', round: { hand: [], koz: 'S', misses: 0, side: step.side } },
      trial,
    );
  const done = wins && (!step.side || score.handType === 'PAIR');
  const winner = leader(done ? trial : table, 'S').card;
  const shown = (item, label) =>
    `<div class="demo-card ${item === winner ? 'best' : ''}"><small>${label}</small>${card(item)}</div>`;
  if (pick) tone(done ? 880 : 213, 0.14);
  dialog(
    'Learn in 3 moves',
    `<section class="lesson">
    <small>${index + 1} / 3</small><h3>${step.title}</h3>
    <p>${step.prompt}</p>
    <div class="demo-row">${step.table.map((item, i) => shown(item, ['Max', 'Luna', 'Kai'][i])).join('')}${done ? shown(pick, 'You') : ''}${step.side ? shown(step.side, 'Sidecard') : ''}</div>
    ${
      done
        ? `<div class="result" role="status">${score ? `${score.handName} · ${score.chips} × ${score.mult} = ${score.score} points` : 'You win!'}</div><p>${step.result}</p>
    ${index === 2 ? btn(start ? 'lessonStart' : 'close', start || 'Got it', 'wide goldbtn') : btn('lesson:' + (index + 1), 'Next move', 'wide goldbtn')}`
        : `<p role="status">${pick ? step.why[attempt] : 'Tap a card to play'}</p><div class="demo-row">${step.choices.map((item, i) => btn('lesson:' + index + ':' + i, card(item), 'demo-pick', false, rankLabel(item.rank) + ' of ' + suitNames[item.suit])).join('')}</div>`
    }
    ${btn('guide:solo', 'All rules', 'text wide')}
  </section>`,
  );
}
