import { marks, realm } from './insignia.js';
import './archway.css';
const tint = {
  wax: '#ffbe56',
  pond: '#9fe79c',
  tide: '#74eaff',
  ice: '#adf6ff',
  dusk: '#ffc1dd',
  ember: '#ff9874',
  loom: '#e0b6ff',
};
export function archway(place, hot) {
  const theme = realm(place);
  const rays = Array.from(
    { length: 24 },
    (_, i) =>
      `<path transform="rotate(${i * 15})" d="M-3 -126L0 -${i % 3 === 0 ? 184 : i % 2 ? 154 : 141}L3 -126Z"/>`,
  ).join('');
  return `<svg aria-hidden="true" class="waymark" style="color:${hot ? '#ffbb65' : tint[theme]}" viewBox="-200 -180 400 380">
 <g fill="currentColor" class="beams">${rays}</g>
 <g fill="none" stroke="currentColor">
 <path opacity=".45" d="M-150 42Q-192 -123 0 -153Q188 -126 150 42M-176 0Q-148 -120 -40 -160M176 0Q148 -120 40 -160"/>
 <path d="M-153 69Q-107 159 0 160Q107 159 153 69" stroke-width="2"/>
 </g>
 <g fill="currentColor"><path d="M-165 -23L-159 0L-165 23L-171 0ZM165 -23L159 0L165 23L171 0Z"/>
 <g transform="translate(0 -150) scale(.87)"><circle r="30" stroke="currentColor" fill="#101827" stroke-width="2"/><path fill-rule="evenodd" d="${marks[theme]}"/></g>
 <path d="M-175 147Q-13 142 97 150L1 152ZM-155 164L-13 160L-26 166L-88 168ZM-65 177L17 172L109 175ZM38 164L91 161L162 166Z" opacity=".65"/>
 </g></svg>`;
}
