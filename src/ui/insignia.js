// @ts-check
// These same makers' marks appear on the horizon, rail and card impacts.
export const realm = (step) =>
  step ? ['wax', 'ember', 'tide', 'ice', 'loom', 'dusk'][Math.floor((step % 18) / 3)] : 'pond';
export const marks = {
  pond: 'M-27 5Q-8 12 0 20Q8 11 27 5Q26 20 0 23Q-25 20 -27 5M-20 -13Q-9 -12 -6 -4L0 -24L6 -4Q9 -12 20 -13Q20 4 0 15Q-20 5 -20 -13',
  wax: 'M-20 -12L0 -24L20 -12V12L0 24L-20 12ZM-15 -9V9L0 18L15 9V-9L0 -18ZM-8 0L0 -13L8 0Q9 10 0 10Q-9 10 -8 0',
  ember:
    'M-5 -2Q0 -9 6 -2L16 10Q22 23 1 18Q-23 24 -15 9ZM-21 -7a5 7 -24 1 0 .1 0M-10 -20a5 8 -10 1 0 .1 0M6 -21a5 8 9 1 0 .1 0M19 -8a5 7 24 1 0 .1 0',
  tide: 'M-7 -10a9 9 0 1 1 14 0L3 -8V-4H13V1H3V15Q14 12 17 6L12 5L24 -1L22 12L19 9Q10 18 0 23Q-10 18 -19 9L-22 12L-24 -1L-12 5L-17 6Q-13 12 -3 15V1H-13V-4H-3V-8ZM-4 -15a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
  ice: 'M0 -26L5 -8L21 -14L10 0L21 14L5 8L0 26L-5 8L-21 14L-10 0L-21 -14L-5 -8ZM0 -7L-5 0L0 7L5 0Z',
  loom: 'M-25 -15Q-10 -25 0 -5Q10 -25 25 -15L22 12L6 5L15 23L0 12L-15 23L-6 5L-22 12ZM18 -10Q12 -13 5 -1L17 4ZM-18 -10L-17 4L-5 -1Q-12 -13 -18 -10',
  dusk: 'M5 -24C-31 -24 -27 33 7 20L20 10C-8 20 -17 -13 5 -24M12 -19L15 -10L24 -7L15 -4L12 5L9 -4L0 -7L9 -10Z',
};
export function rail(theme) {
  const badge = `<svg viewBox="-96 -36 192 72" fill="currentColor" aria-hidden="true">
<path d="M-96 0L-38 -2L-29 0L-38 2ZM96 0L38 -2L29 0L38 2Z"/>
<path fill-rule="evenodd" d="${marks[theme]}"/></svg>`;
  return `<div class="rail" aria-hidden="true">${badge}${badge}<i></i><i></i><i></i><i></i></div>`;
}
