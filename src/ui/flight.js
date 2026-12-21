// @ts-check
// All transient artwork is anchored to the live seat. No game state on timers.
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
const curve = 'cubic-bezier(.18,.76,.27,1)';
const palettes = {
  trump: ['#ff7659', '#ffb640', '#fff7ca'],
  mirror: ['#d894ff', '#ffb1df', '#affffa'],
  match: ['#8d96ff', '#5ee6eb', '#f5f8ff'],
  win: ['#ffaf41', '#fff9ac', '#78ffdc'],
  miss: ['#ff726c', '#ffab6b', '#ffde9b'],
};
const at = (x, y, r = 0, s = 1) => `translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${s})`;

export function flash(el, kind, fast = false, delay = 0, bounds = null) {
  if (!el || quiet.matches) return;
  const ink = palettes[kind];
  const count = kind === 'win' ? 18 : 12;
  const speed = fast ? 0.5 : 1;
  const box = bounds || el.getBoundingClientRect();
  const reach = Math.min(70, box.width * 0.55);
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const flake = document.createElement('i');
    flake.className = 'orbit-flake ' + (i % 3 === 0 ? 'diamond' : 'dust');
    flake.setAttribute('aria-hidden', 'true');
    const a = ((i + 0.5) * Math.PI * 2) / count;
    const dx = Math.cos(a),
      dy = Math.sin(a);
    const x = dx * Math.min(box.width * 0.46, 78),
      y = dy * box.height * 0.44;
    const distance = reach * (0.68 + ((i * 7) % 5) * 0.18);
    flake.style.left = box.left + box.width / 2 + 'px';
    flake.style.top = box.top + box.height / 2 + 'px';
    flake.style.background = ink[(i + Math.floor(i / 3)) % 3];
    fragment.append(flake);
    const motion = flake.animate(
      [
        { transform: at(x, y, 0, 0.35), opacity: 0 },
        {
          transform: at(x + dx * distance * 0.54, y + dy * distance * 0.54 - 5, 0, 1),
          opacity: 1,
          offset: 0.25,
        },
        { transform: at(x + dx * distance, y + dy * distance + 13, 90, 0.16), opacity: 0 },
      ],
      {
        duration: (351 + (i % 4) * 27) * speed,
        delay: (delay + (i % 3) * 18) * speed,
        fill: 'both',
        easing: 'cubic-bezier(.1,.55,.32,1)',
      },
    );
    motion.oncancel = motion.onfinish = () => flake.remove();
  }
  document.getElementById('floaters').append(fragment);
}
export function cardFlight(slot, source, seat, kind, fast) {
  if (quiet.matches) return;
  const box = slot.getBoundingClientRect();
  const x = source
    ? source.x - box.x - box.width / 2
    : Math.max(3 - box.left, Math.min(innerWidth - box.right - 3, [-0.3, -0.9, 0.25, 0.9][seat] * box.width));
  const y = source ? source.y - box.y - box.height / 2 : box.height * (seat ? -0.77 : 1.2);
  const tilt = x > 0 ? 13 : -13;
  const t = fast ? 0.5 : 1;
  slot.animate(
    [
      { transform: at(x, y, tilt, source?.scale ?? 0.75), opacity: source ? 1 : 0 },
      { transform: at(x * 0.54, y * 0.55 - 24, tilt * 0.58, 1.03), opacity: 1, offset: 0.34 },
      { transform: at(x * 0.16, y * 0.13 - 12, tilt * 0.22, 1.055), offset: 0.65 },
      { transform: at(0, 1, 0, 0.98), offset: 0.9 },
      { transform: at(0, 0) },
    ],
    { duration: (source ? 290 : 235) * t, easing: 'cubic-bezier(.22,.66,.32,1)' },
  );
  const role = slot.parentElement.querySelector('.role');
  role?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 85 * t, delay: 125 * t, fill: 'backwards' });
  if (!kind) return;
  flash(slot, kind, fast, 165, box);
  const span = slot.querySelector('.paper');
  if (kind === 'mirror') {
    span.animate(
      [{ transform: 'perspective(390px) rotateY(85deg)' }, { transform: 'perspective(390px) rotateY(0deg)' }],
      { duration: 275 * t, delay: 50 * t, easing: curve, fill: 'backwards' },
    );
    return;
  }
  const ring = document.createElement('i');
  ring.className = 'orbit-wave ' + kind;
  slot.append(ring);
  ring.animate(
    [
      { transform: 'scale(.92)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1, offset: 0.21 },
      { transform: 'scale(1.32)', opacity: 0 },
    ],
    { duration: 340 * t, delay: 144 * t, easing: curve, fill: 'both' },
  ).onfinish = () => ring.remove();
}

export function gather(row, winner, fast) {
  if (quiet.matches) return;
  const target = winner.getBoundingClientRect();
  row.querySelectorAll('.seat:not(.side) > div').forEach((slot, i) => {
    const box = slot.getBoundingClientRect();
    const x = target.left - box.left;
    const y = target.top - box.top;
    const delay = slot === winner ? 0 : i * 11;
    slot.animate(
      [
        { transform: at(0, 0) },
        { transform: at(x * 0.23, y * 0.23 - 15, -5 + i * 3, 0.92), offset: 0.3 },
        { transform: at(x, y - 5, 0, 0.8), opacity: 1, offset: 0.66 },
        { transform: at(x, y - box.height * 0.56, 0, 0.24), opacity: 0 },
      ],
      {
        duration: (395 - delay) * (fast ? 0.5 : 1),
        delay: delay * (fast ? 0.5 : 1),
        fill: 'forwards',
        easing: 'cubic-bezier(.4,0,.36,1)',
      },
    );
  });
}
export function settleSeats(row, previous, fast) {
  if (quiet.matches) return;
  for (const [id, old] of previous) {
    const seat = row.querySelector('#' + id)?.parentElement;
    if (!seat) continue;
    const dx = old - seat.getBoundingClientRect().left;
    if (Math.abs(dx) < 2) continue;
    seat.animate(
      [
        { transform: at(dx, 0) },
        { transform: at(dx * 0.55, dx > 0 ? -13 : 13, 0, 0.86), opacity: 0.56, offset: 0.42 },
        { transform: at(dx * 0.23, dx > 0 ? -7 : 7, 0, 0.93), offset: 0.66 },
        { transform: at(0, 0), opacity: 1 },
      ],
      { duration: 310 * (fast ? 0.5 : 1), easing: curve },
    );
  }
}

export function dealIn(root, fast = false) {
  if (quiet.matches) return;
  const papers = root.querySelectorAll('.table-fan .paper, #keys:not(.assist) .paper');
  papers.forEach((paper, i) => {
    paper.animate(
      [
        { transform: at(22, -18, 6, 0.9), opacity: 0 },
        { transform: at(0, 0), opacity: 1 },
      ],
      { duration: 220 * (fast ? 0.5 : 1), delay: i * (fast ? 10 : 19), fill: 'backwards', easing: curve },
    );
  });
}

export function touchCard(el, taking) {
  if (!el || quiet.matches) return;
  el.querySelector('.paper').animate(
    [{ transform: at(0, taking ? -5 : 4, 0, 0.93) }, { transform: at(0, 0) }],
    { duration: 170, easing: curve },
  );
}
