// @ts-check
/**
 * Card meshes. Faces are drawn at runtime with Canvas 2D → no art files needed yet.
 * Swap drawFace() for real artwork later without touching anything else.
 */
import * as THREE from 'three';
import { ENHANCEMENTS, isRedSuit, rankLabel, SUIT_SYMBOL } from '../core/cards.js';

/** @typedef {import('../core/cards.js').Card} Card */

const W = 384;
const H = 538;
export const CARD_ASPECT = H / W;

const TEXT_STYLE = '︎'; // stop iOS from turning ♥ into an emoji
const SERIF = 'Georgia, "Times New Roman", serif';

const BODY = '#f4ead2';
/** @type {Record<string, string>} */
const ENH_COLOR = { cilali: '#3f8f9a', kizil: '#c2452f', cifte: '#c8922e', wild: '#7a4fb5' };

/** @type {Map<string, THREE.CanvasTexture>} */
const textureCache = new Map();
/** @type {THREE.CanvasTexture | null} */
let shadowTexture = null;

const faceGeometry = new THREE.PlaneGeometry(1, CARD_ASPECT);
const shadowGeometry = new THREE.PlaneGeometry(1.25, CARD_ASPECT * 1.18);

/**
 * @param {CanvasRenderingContext2D} g
 * @param {Card} card
 */
function drawFace(g, card) {
  const ink = isRedSuit(card.suit) ? '#b2382b' : '#1d1d1f';
  const enh = card.enhancement;
  const suit = SUIT_SYMBOL[card.suit] + TEXT_STYLE;
  const label = rankLabel(card.rank);

  g.clearRect(0, 0, W, H);

  // Body
  g.beginPath();
  g.roundRect(4, 4, W - 8, H - 8, 30);
  g.fillStyle = BODY;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(40, 25, 10, 0.35)';
  g.stroke();

  // Enhancement frame
  if (enh) {
    g.beginPath();
    g.roundRect(18, 18, W - 36, H - 36, 22);
    g.lineWidth = 10;
    if (enh === 'wild') {
      const grad = g.createLinearGradient(0, 0, W, H);
      ['#c2452f', '#d9a441', '#3f8f9a', '#7a4fb5'].forEach((c, i) => grad.addColorStop(i / 3, c));
      g.strokeStyle = grad;
    } else {
      g.strokeStyle = ENH_COLOR[enh];
    }
    g.stroke();
  }

  // Corner indices (top-left, and rotated bottom-right)
  const corner = () => {
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 96px ${SERIF}`;
    g.fillText(label, 74, 78, 93);
    g.font = `82px ${SERIF}`;
    g.fillText(suit, 74, 157);
  };
  corner();
  g.save();
  g.translate(W, H);
  g.rotate(Math.PI);
  corner();
  g.restore();

  // Centre
  g.fillStyle = ink;
  if (card.rank >= 11 && card.rank <= 13) {
    g.beginPath();
    g.arc(W / 2, H / 2, 96, 0, Math.PI * 2);
    g.lineWidth = 6;
    g.strokeStyle = ink;
    g.stroke();
    g.font = `700 120px ${SERIF}`;
    g.fillText(label, W / 2, H / 2 - 8);
    g.font = `48px ${SERIF}`;
    g.fillText(suit, W / 2, H / 2 + 62);
  } else {
    g.font = `${card.rank === 14 ? 230 : 170}px ${SERIF}`;
    g.fillText(suit, W / 2, H / 2 + 8);
  }

  // Enhancement ribbon
  if (enh) {
    const name = ENHANCEMENTS[enh].name.toLocaleUpperCase('tr');
    const rw = 170;
    g.beginPath();
    g.roundRect(W / 2 - rw / 2, H - 98, rw, 50, 25);
    g.fillStyle = enh === 'wild' ? '#7a4fb5' : ENH_COLOR[enh];
    g.fill();
    g.fillStyle = '#fff';
    let size = 28;
    g.font = `700 ${size}px system-ui, sans-serif`;
    while (g.measureText(name).width > rw - 24 && size > 14) g.font = `700 ${--size}px system-ui, sans-serif`;
    g.fillText(name, W / 2, H - 72);
  }
}

/**
 * @param {Card} card
 * @param {THREE.WebGLRenderer} renderer
 */
function faceTexture(card, renderer) {
  const key = `${card.rank}${card.suit}:${card.enhancement ?? ''}`;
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
  const ch = Math.round(cw * CARD_ASPECT * 1.18 / 1.25);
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
    new THREE.MeshBasicMaterial({ map: faceTexture(card, renderer), transparent: true, depthWrite: false, alphaTest: 0.02 }),
  );
  face.userData.cardId = card.id;

  const shadow = new THREE.Mesh(
    shadowGeometry,
    new THREE.MeshBasicMaterial({ map: getShadowTexture(), transparent: true, depthWrite: false, opacity: 0.5 }),
  );
  shadow.position.set(0.06, -0.09, -0.01);

  tilt.add(shadow, face);
  root.add(tilt);

  /** @type {CardObjectData} */
  const data = {
    cardId: card.id,
    tilt,
    face,
    shadow,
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
