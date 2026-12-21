// @ts-check
import './career.css';
import { styles, locks, dayKey, dailyStyle, tierLimit, rules, stampCount } from '../core/career.js';
import { pinButton } from './pins.js';
import { rankLabel, SUIT_SYMBOL } from '../core/cards.js';
import { build } from '../core/destem.js';
import { HANDS } from '../core/evaluate.js';
import { token } from './tokens.js';
import { btn, top, esc } from './common.js';
export function setup(p, id, tier) {
  const carry = p.openingCard && build(p.changes).cards.find((c) => c.id === p.openingCard);
  const unlocked = locks[id][1](p);
  const day = dayKey();
  const choices = Object.entries(styles)
    .map(([key, [label, , sprite]]) => {
      const open = locks[key][1](p);
      return btn(
        'style:' + key,
        token(sprite) +
          `<b>${label}</b><small>${open ? (p.stamps[key] || 0) + ' / 8' : locks[key][0]}</small>`,
        id === key ? 'picked' : open ? '' : 'sealed',
        false,
        label + (open ? ' · ' + (p.stamps[key] || 0) + ' of 8 stamps' : ' · Locked · ' + locks[key][0]),
      );
    })
    .join('');
  return `${top('The stolen sunrise')}<section class="book">
 <div class="line"><h1>Solo Run</h1><b class="gold">${stampCount(p)} / 48 stamps</b></div>
 <div class="routes">${choices}</div>
 <p>${styles[id][1]}${p.echo ? ' · Last run: ' + HANDS[p.echo].name + ' starts one level higher.' : ''}</p>
 <div class="line"><b>Tier</b><small>${unlocked ? 'Win a run to unlock the next tier.' : locks[id][0]}</small></div>
 <div class="tiers">${rules.map((_, i) => btn('tier:' + (i + 1), i + 1 + (i < p.stamps[id] ? '✓' : ''), tier === i + 1 ? 'goldbtn' : '', !unlocked || i >= tierLimit(p, id))).join('')}</div>
 <small class="rule-note">${
   tier === 1
     ? rules[0]
     : rules
         .slice(1, tier)
         .filter((_, i) => tier !== 8 || i > 0)
         .join(' · ')
 }</small>
 ${carry ? '<b class="gold">Next opening hand · ' + rankLabel(carry.rank) + SUIT_SYMBOL[carry.suit] + '</b>' : ''}
 ${pinButton(p)}
 ${btn('start', 'Start · ' + styles[id][0] + ' · Tier ' + tier, 'wide goldbtn', !unlocked)}
 ${p.stats.runs ? btn('glassStart', 'Glass opening · Win the last of 3', 'wide', !unlocked) : ''}
 ${btn('daily', 'Daily Deal · ' + styles[dailyStyle(day)][0] + ' · Best ' + (p.daily?.day === day ? p.daily.best : 0) + '/18', 'wide')}
 <small>${esc(day)} · Play offline. Same starting cards all day.</small>
 </section>`;
}
