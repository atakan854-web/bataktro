// @ts-check
/**
 * Three.js renderer + camera + helpers to convert between screen pixels and world units.
 * Layout is done in CSS pixels (easy to reason about on phones), then converted.
 */
import * as THREE from 'three';

const CAMERA_Z = 20;
const FOV = 30;

/**
 * @typedef {Object} SceneContext
 * @property {THREE.WebGLRenderer} renderer
 * @property {THREE.Scene} scene
 * @property {THREE.PerspectiveCamera} camera
 * @property {HTMLCanvasElement} canvas
 * @property {number} width        CSS px
 * @property {number} height       CSS px
 * @property {number} worldPerPx   world units per CSS px on the z=0 plane
 * @property {(x: number, y: number) => THREE.Vector3} pxToWorld
 * @property {(v: THREE.Vector3) => { x: number, y: number }} worldToPx
 * @property {Array<(t: number) => void>} onFrame
 * @property {Array<() => void>} onResize
 */

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {SceneContext}
 */
export function createSceneContext(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAMERA_Z);

  /** @type {SceneContext} */
  const ctx = {
    renderer,
    scene,
    camera,
    canvas,
    width: 1,
    height: 1,
    worldPerPx: 1,
    pxToWorld: (x, y) =>
      new THREE.Vector3((x - ctx.width / 2) * ctx.worldPerPx, (ctx.height / 2 - y) * ctx.worldPerPx, 0),
    worldToPx: (v) => {
      const p = v.clone().project(camera);
      return { x: ((p.x + 1) / 2) * ctx.width, y: ((1 - p.y) / 2) * ctx.height };
    },
    onFrame: [],
    onResize: [],
  };

  const resize = () => {
    ctx.width = window.innerWidth;
    ctx.height = window.innerHeight;
    renderer.setSize(ctx.width, ctx.height, false);
    camera.aspect = ctx.width / ctx.height;
    camera.updateProjectionMatrix();
    const visibleHeight = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    ctx.worldPerPx = visibleHeight / ctx.height;
    for (const fn of ctx.onResize) fn();
  };
  window.addEventListener('resize', resize);
  resize();

  const animate = (ms) => {
    if (canvas.hidden) return;
    const t = ms / 1000;
    for (const fn of ctx.onFrame) fn(t);
    renderer.render(scene, camera);
  };
  // Pause the renderer outside the table, including when a desktop window
  // shrinks into the touch layout or the browser switches tabs.
  const sync = () => renderer.setAnimationLoop(canvas.hidden || document.hidden ? null : animate);
  new MutationObserver(sync).observe(canvas, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', sync);
  sync();
  return ctx;
}

export { CAMERA_Z, FOV };
