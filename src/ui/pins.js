// @ts-check
import { pin } from '../core/rivalry.js';
import { keeper } from './keepers.js';
import { btn, dialog } from './common.js';

export function badge(id, heading = '') {
  const item = pin(id);
  if (!item) return '';
  return `<span class="pin-face">${keeper(item.step, item.seat)}</span><span><b>${heading}${item.name} · ${item.title}</b><small>${item.desc}</small></span>`;
}
export function pinButton(p) {
  if (!p.pins?.length) return '';
  return btn(
    'pins',
    p.wearing == null ? 'Choose a rival pin · ' + p.pins.length + '/54' : badge(p.wearing, 'Next run · '),
    'wear-pin',
  );
}
export function pinsDialog(p) {
  const pins = [...(p.pins || [])].reverse();
  return dialog(
    'Rival pins · ' + pins.length + '/54',
    `<p>Beat the opening bidder on tricks and clear their gate to collect their pin. A successful Hunt also unlocks the pins you capture. Wear one on your next Solo run. Daily deals and multiplayer stay unchanged.</p>
 ${pins.map((id) => btn('wear:' + id, badge(id, id === p.wearing ? '✓ ' : ''), 'wear-pin' + (p.wearing === id ? ' goldbtn' : ''))).join('')}
 ${btn('wear:-1', 'Travel without a pin', 'wide')}${btn('close', 'Back', 'text wide')}`,
  );
}
