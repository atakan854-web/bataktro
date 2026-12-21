// @ts-check
// The contact plane is at the foot of the card. Motion is independent of the turn clock.
import { marks } from './insignia.js';
const colors = {
  tide: ['#46caff', '#106bd3', '#edffff'],
  pond: ['#90f1a4', '#469b85', '#f5ffbf'],
  wax: ['#ffb71c', '#be5b06', '#fff598'],
  ember: ['#ff9324', '#f34327', '#fff884'],
  ice: ['#a3f2ff', '#4887ed', '#ffffff'],
  loom: ['#ff8fb7', '#c14387', '#fff3b4'],
  dusk: ['#e2bbff', '#9155ef', '#ffe89f'],
};
const shapes = {
  tide: 'M0 -10Q10 4 0 6Q-10 4 0 -10',
  pond: 'M0 -7Q9 0 0 7Q-8 0 0 -7',
  wax: 'M-5 -3L0 -7L6 -3V4L0 7L-5 4Z',
  ember: 'M-5 -2L-2 0L2 -13Q10 6 0 6Q-6 5 -5 -2',
  ice: 'M-5 2L1 -13L6 6L0 9Z',
  loom: 'M-5 -4L0 -1L5 -4V5L0 1L-5 5Z',
  dusk: 'M-7 0L-2 -2L0 -10L2 -2L7 0L2 2L0 10L-2 2Z',
};
export function impact(theme, box, seat, speed, lag) {
  const [bright, shade, light] = colors[theme];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('impact', theme);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '-150 -140 300 200');
  Object.assign(svg.style, {
    position: 'fixed',
    overflow: 'visible',
    width: box.width * 3 + 'px',
    height: box.width * 2 + 'px',
    left: box.left - box.width + 'px',
    top: box.bottom - box.width * 1.45 + 'px',
  });
  const sea = theme === 'tide';
  const arc = sea
    ? 'M-10 0Q50 0 69 -35L71 -20Q90 -62 109 -50Q86 -45 91 -17Q109 -24 122 -17Q105 -13 94 1Q71 21 -10 6Z'
    : theme === 'ice'
      ? 'M8 6L66 -46L65 -14L96 -36L82 -7L104 0L46 9Z'
      : theme === 'ember'
        ? 'M18 4Q57 2 57 -48L70 -24L90 -58Q82 -32 96 -24Q103 5 64 9Z'
        : theme === 'wax'
          ? 'M-8 1Q44 2 53 -20Q59 -52 73 -28Q83 -10 98 -12Q125 -9 104 5Q80 16 2 8Z'
          : '';
  const thread = theme === 'loom' || theme === 'dusk';
  svg.innerHTML = `<g fill="none" stroke="${bright}" stroke-width="3">
  ${thread ? `<path class="linework" pathLength="1" stroke-dasharray="1" d="M-104 -56C-42 78 117 1 84 -35C60 -47 40 1 128 4M-53 -26C-104 -55 -105 16 2 15"/>` : `<ellipse class="wake" rx="128" ry="23"/><ellipse class="wake" rx="102" ry="16" stroke="${light}" stroke-width="2"/>`}
 </g>
 ${
   arc
     ? [1, -1]
         .map(
           (dir) => `<g transform="scale(${dir} 1)"><g class="crest">
 <path fill="${shade}" d="${arc}"/><path fill="${bright}" transform="translate(0 -4)" d="${arc}"/>
 ${sea ? `<path fill="${light}" d="M28 1Q60 -10 68 -39L72 -26Q92 -68 110 -54Q94 -56 90 -45Q78 -36 70 -12L66 -21Q57 -1 28 1M83 -17Q104 -35 123 -21Q100 -23 92 -11Z"/>` : ''}
 </g></g>`,
         )
         .join('')
     : ''
 }
 ${theme === 'ember' || theme === 'dusk' ? `<path class="stamp" fill="${light}" fill-rule="evenodd" d="${marks[theme]}"/>` : ''}
 ${Array.from({ length: sea ? 14 : 8 }, (_, i) => `<path class="drop" fill="${i % 3 ? bright : light}" stroke="${i % 3 ? light : shade}" stroke-width="1.4" d="${shapes[theme]}"/>`).join('')}`;
  document.getElementById('floaters').append(svg);
  const motion = (el, frames, duration, offset = 0) =>
    el.animate(frames, { duration: duration * speed, delay: (lag + offset) * speed, fill: 'both' });
  svg.querySelectorAll('.wake').forEach((el, i) =>
    motion(
      el,
      [
        { transform: 'scale(.28)', opacity: 0 },
        { opacity: 1, offset: 0.18 },
        { transform: 'scale(1.14)', opacity: 0 },
      ],
      555,
      95 * i,
    ),
  );
  svg.querySelectorAll('.crest').forEach((el) =>
    motion(
      el,
      [
        { transform: 'scale(.45,.04)', opacity: 0 },
        { transform: 'scale(.93,1)', opacity: 1, offset: 0.32 },
        { transform: 'scale(1,.78)', opacity: 0.92, offset: 0.53 },
        { transform: 'scale(1.2,.06)', opacity: 0 },
      ],
      422,
    ),
  );
  svg
    .querySelectorAll('.linework')
    .forEach((el) =>
      motion(
        el,
        [{ strokeDashoffset: 1 }, { strokeDashoffset: 0, offset: 0.58 }, { strokeDashoffset: -1 }],
        650,
      ),
    );
  svg.querySelectorAll('.stamp').forEach((el) =>
    motion(
      el,
      [
        { transform: 'translate(42px,0) scale(.25)', opacity: 0 },
        { opacity: 1, offset: 0.34 },
        { transform: 'translate(82px,-70px) rotate(20deg)', opacity: 0 },
      ],
      526,
    ),
  );
  svg.querySelectorAll('.drop').forEach((el, i) => {
    const n = (i * 7 + seat * 3) % 13,
      sign = i % 2 ? 1 : -1,
      height = 26 + n * 6;
    const frames = Array.from({ length: 11 }, (_, j) => {
      const u = j / 10,
        x = sign * (45 + (30 + ((i * 23) % 58)) * u),
        y = (theme === 'ember' ? -u : -4 * u * (1 - u)) * height + 7 * u;
      return {
        transform: `translate(${x}px,${y}px) rotate(${sign * (23 + u * 132)}deg) scale(${(0.48 + n / 25) * (1 - 0.42 * u)})`,
        opacity: Math.min(1, u * 7, (1 - u) * 5),
      };
    });
    motion(el, frames, 325 + n * 18, (i % 4) * 18);
  });
  const life = motion(svg, [{ opacity: 1 }, { opacity: 1 }], 665);
  life.onfinish = life.oncancel = () => svg.remove();
}
