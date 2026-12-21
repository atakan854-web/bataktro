// @ts-check
import { makeCard as c, rankLabel } from '../core/cards.js';
import { leader, legalCards } from '../core/trick.js';
import { scoreTrick } from '../core/run.js';
import { btn, dialog, card, suitNames, tone } from './common.js';
import './lesson.css';

const steps = [
  {
    title: 'Match or beat the 5',
    prompt: 'Hearts came first. Match the leading 5 in any suit or play a higher Heart. The last card wins a tie.',
    table: [c(5, 'H'), c(3, 'H'), c(4, 'H')],
    choices: [c(5, 'C'), c(8, 'H'), c(13, 'C')],
    why: ['', '', 'The King is higher, but it’s a Club. Try another 5 or a higher Heart.'],
    result: (pick) =>
      pick.rank === 5
        ? 'You played the second 5, so you win the tie even with a Club. You take all four cards. That’s one trick.'
        : 'Your 8 beats the 5 because Hearts came first. You take all four cards. That’s one trick.',
  },
  {
    title: 'Beat the Ace',
    prompt:
      'The highest bidder chose Spades as trump. You have no Diamonds. Even the lowest trump beats that Ace.',
    table: [c(14, 'D'), c(6, 'D'), c(9, 'D')],
    choices: [c(2, 'S'), c(12, 'H'), c(9, 'C')],
    why: [
      '',
      'Hearts aren’t trump. Look for a Spade.',
      'That 9 matches Kai’s card, but the Ace leads. Try a Spade.',
    ],
    result: 'The 2 of Spades wins. Once a trump leads, only a trump of equal or higher value can beat it.',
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
        ? `<div class="result" role="status">${score ? `${score.handName} · ${score.chips} × ${score.mult} = ${score.score} points` : 'You win!'}</div><p>${typeof step.result === 'function' ? step.result(pick) : step.result}</p>
    ${index === 2 ? btn(start ? 'lessonStart' : 'close', start || 'Got it', 'wide goldbtn') : btn('lesson:' + (index + 1), 'Next move', 'wide goldbtn')}`
        : `<p role="status">${pick ? step.why[attempt] : 'Tap a card to play'}</p><div class="demo-row">${step.choices.map((item, i) => btn('lesson:' + index + ':' + i, card(item), 'demo-pick', false, rankLabel(item.rank) + ' of ' + suitNames[item.suit])).join('')}</div>`
    }
    ${btn('batakHelp', 'Batak rules', 'text gold wide')}${btn('guide:solo', 'Solo & Multiplayer rules', 'text wide')}
  </section>`,
  );
}
