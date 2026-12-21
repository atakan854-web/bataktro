// @ts-check
import { print, WIDTH, HEIGHT } from './print.js';
import * as THREE from 'three';
import { ENHANCEMENTS } from '../core/cards.js';

/** @typedef {import('../core/cards.js').Card} Card */

const W = WIDTH * 4;
const H = HEIGHT * 4;
export const CARD_ASPECT = H / W;
/** @type {Record<string, string>} */
const ENH_COLOR = { cilali: '#3f8f9a', kizil: '#c2452f', cifte: '#c8922e', wild: '#7a4fb5' };

/** @type {Map<string, THREE.CanvasTexture>} */
const textureCache = new Map();
/** @type {THREE.CanvasTexture | null} */
let shadowTexture = null;

const faceGeometry = new THREE.PlaneGeometry(1, CARD_ASPECT);
// An independent gold rim stays bright even on non-scoring selected cards.
const selectionGeometry = new THREE.PlaneGeometry(1.084, CARD_ASPECT + 0.084);
const selectionMaterial = new THREE.MeshBasicMaterial({
  color: 0xffcb56,
  transparent: true,
  depthWrite: false,
});
const shadowGeometry = new THREE.PlaneGeometry(1.25, CARD_ASPECT * 1.18);

/**
 * @param {CanvasRenderingContext2D} g
 * @param {Card} card
 */
function drawFace(g, card) {
  g.save();
  g.scale(4, 4);
  // Stepped corners, cut paper edge and a bright front face.
  const sheet = (inset, color, bottom = 0) => {
    g.fillStyle = color;
    g.fillRect(inset, 3, WIDTH - inset * 2, HEIGHT - 6 - bottom);
    g.fillRect(1 + inset, 1 + inset, WIDTH - 2 - 2 * inset, HEIGHT - 2 - 2 * inset - bottom);
    g.fillRect(3, inset, WIDTH - 6, HEIGHT - 2 * inset - bottom);
  };
  sheet(0, '#24152b');
  sheet(1, '#dbab7d');
  sheet(1, card.frozen ? '#ccf5ff' : '#fff0ce', 2);
  if (card.frozen) {
    g.strokeStyle = '#4ba6d6';
    g.lineWidth = 2;
    g.strokeRect(1, 1, WIDTH - 2, HEIGHT - 4);
    g.fillStyle = '#75ccea';
    g.fill(new Path2D('M1 32L6 40L1 54ZM15 1L27 7L23 2L36 10L34 1ZM19 75L31 68L25 70L32 64L17 72Z'));
  }
  const enh = card.enhancement;
  if (enh) {
    g.strokeStyle = ENH_COLOR[enh];
    g.lineWidth = 2;
    g.strokeRect(2, 2, WIDTH - 4, HEIGHT - 5);
  }
  for (const { x, y, sx, sy, color, path } of print(card)) {
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    g.fillStyle = color;
    g.fill(new Path2D(path));
    g.restore();
  }
  g.restore();
  if (enh) {
    const label = ENHANCEMENTS[enh].name;
    g.fillStyle = ENH_COLOR[enh];
    g.fillRect(4, H - 44, 152, 36);
    g.textAlign = 'center';
    g.font = 'bold 24px system-ui';
    g.fillStyle = 'white';
    g.fillText(label, 80, H - 17, 144);
  }
}

/**
 * @param {Card} card
 * @param {THREE.WebGLRenderer} renderer
 */
function faceTexture(card, renderer) {
  const key = card.mirror
    ? 'MIRROR'
    : `${card.rank}${card.suit}:${card.enhancement ?? ''}:${card.frozen ? 'frost' : ''}`;
  let tex = textureCache.get(key);
  if (tex) return tex;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  drawFace(canvas.getContext('2d'), card);
  tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  textureCache.set(key, tex);
  return tex;
}

/** Soft blurred shadow, drawn once (shadowBlur trick works on every browser). */
function getShadowTexture() {
  if (shadowTexture) return shadowTexture;
  const cw = 240;
  const ch = Math.round((cw * CARD_ASPECT * 1.18) / 1.25);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const g = canvas.getContext('2d');
  const off = 2000;
  g.shadowColor = 'rgba(0, 0, 0, 0.9)';
  g.shadowBlur = 18;
  g.shadowOffsetX = off;
  g.beginPath();
  g.roundRect(cw * 0.1 - off, ch * 0.08, cw * 0.8, ch * 0.84, 18);
  g.fill();
  shadowTexture = new THREE.CanvasTexture(canvas);
  return shadowTexture;
}

/**
 * @typedef {Object} CardObjectData
 * @property {string} cardId
 * @property {THREE.Group} tilt      inner group: hover tilt, pop, idle sway
 * @property {THREE.Mesh} face
 * @property {THREE.Mesh} shadow
 * @property {THREE.Mesh} rim
 * @property {number} phase
 * @property {{ wiggle: number, pop: number }} anim   animated by GSAP
 * @property {{ x: number, y: number, s: number }} hover  smoothed each frame
 */

/**
 * root (positioned by the layout) → tilt (hover/pop/sway) → shadow + face
 * @param {Card} card
 * @param {THREE.WebGLRenderer} renderer
 */
export function createCardObject(card, renderer) {
  const root = new THREE.Group();
  const tilt = new THREE.Group();

  const face = new THREE.Mesh(
    faceGeometry,
    new THREE.MeshBasicMaterial({
      map: faceTexture(card, renderer),
      transparent: true,
      depthWrite: false,
      alphaTest: 0.02,
    }),
  );
  face.userData.cardId = card.id;

  const shadow = new THREE.Mesh(
    shadowGeometry,
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  shadow.position.set(0.06, -0.09, -0.01);

  const rim = new THREE.Mesh(selectionGeometry, selectionMaterial);
  rim.visible = false;
  tilt.add(shadow, rim, face);
  root.add(tilt);

  /** @type {CardObjectData} */
  const data = {
    cardId: card.id,
    tilt,
    face,
    shadow,
    rim,
    phase: Math.random() * Math.PI * 2,
    anim: { wiggle: 0, pop: 1 },
    hover: { x: 0, y: 0, s: 1 },
  };
  root.userData = data;
  return root;
}

/**
 * Draw order for overlapping transparent cards.
 * @param {THREE.Object3D} root
 * @param {number} order
 */
export function setCardOrder(root, order) {
  const d = /** @type {CardObjectData} */ (root.userData);
  d.shadow.renderOrder = order * 2;
  d.rim.renderOrder = order * 2 + 0.5;
  d.face.renderOrder = order * 2 + 1;
}

/** @param {THREE.Object3D} root */
export function disposeCardObject(root) {
  const d = /** @type {CardObjectData} */ (root.userData);
  // Textures are cached and shared — only the materials are per card.
  /** @type {THREE.Material} */ (d.face.material).dispose();
  /** @type {THREE.Material} */ (d.shadow.material).dispose();
  root.removeFromParent();
}
