// The same deal survives a rotation, including a reveal already in progress.
export const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
function sync() {
  document.body.classList.toggle('upright', upright.matches);
  for (const el of document.querySelectorAll('#app,#scene,#dialog')) {
    el.toggleAttribute('inert', upright.matches);
  }
}
upright.addEventListener('change', sync);
sync();

export async function waitForTable() {
  while (upright.matches)
    await new Promise((done) => upright.addEventListener('change', done, { once: true }));
}
