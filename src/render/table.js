// @ts-check
/**
 * The table: lays out the hand and the played row, animates cards,
 * and turns taps/clicks on cards into `onCardTap(cardId)`.
 * It never decides rules — main.js tells it what to show.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { CARD_ASPECT, createCardObject, disposeCardObject, setCardOrder } from './cardMesh.js';

/** @typedef {import('../core/cards.js').Card} Card */
/** @typedef {import('./cardMesh.js').CardObjectData} CardObjectData */
/** @typedef {{ top: number, bottom: number, colLeft: number, colWidth: number }} Anchors */

/** px each card drops per (distance from centre)² — the fan's curve */
const ARC = 1.4;
const quiet = matchMedia('(prefers-reduced-motion: reduce)');

const data = (/** @type {THREE.Object3D} */ o) => /** @type {CardObjectData} */ (o.userData);

export class TableView {
  /**
   * @param {import('./scene.js').SceneContext} ctx
   * @param {() => Anchors} getAnchors  where the HUD leaves room for cards (CSS px)
   */
  constructor(ctx, getAnchors) {
    this.ctx = ctx;
    this.getAnchors = getAnchors;
    /** @type {Map<string, THREE.Group>} */
    this.objects = new Map();
    /** @type {string[]} */
    this.handIds = [];
    /** @type {string[]} */
    this.playedIds = [];
    /** @type {Set<string>} */
    this.selected = new Set();
    /** @type {string | null} */
    this.hovered = null;
    this.hoverTarget = { x: 0, y: 0 };
    /** @type {(cardId: string) => void} */
    this.onCardTap = () => {};

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    const canvas = ctx.canvas;
    canvas.addEventListener('pointerdown', (e) => {
      const hit = this.pick(e);
      if (hit) this.onCardTap(hit.id);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const hit = this.pick(e);
      this.hovered = hit?.id ?? null;
      canvas.style.cursor = hit ? 'pointer' : 'default';
      if (hit?.uv) this.hoverTarget = { x: -(hit.uv.y - 0.5) * 0.7, y: (hit.uv.x - 0.5) * 0.7 };
    });
    canvas.addEventListener('pointerleave', () => (this.hovered = null));

    ctx.onFrame.push((t) => this.frame(t));
    ctx.onResize.push(() => this.relayout());
  }

  clear() {
    for (const o of this.objects.values()) {
      gsap.killTweensOf(o.position);
      gsap.killTweensOf(o.rotation);
      disposeCardObject(o);
    }
    this.objects.clear();
    this.selected.clear();
    this.playedIds = [];
    this.handIds = [];
    this.hovered = null;
  }

  /** Layout numbers in CSS px. */
  metrics() {
    const a = this.getAnchors();
    const cardPx = Math.max(
      46,
      Math.min(
        128,
        (a.colWidth - 24) / Math.max(4.4, this.handIds.length * 0.51),
        (a.bottom - a.top - 38) / 1.84,
      ),
    );
    const cardH = cardPx * CARD_ASPECT;
    const lift = cardPx * 0.3;
    // Leave room for the fan's arc (outer cards sit lower) and their rotation.
    const arcMax = ARC * ((Math.max(this.handIds.length, 8) - 1) / 2) ** 2 + cardPx * 0.08;
    const handY = a.bottom - 12 - cardH / 2 - arcMax;
    const playY = (a.top + (handY - cardH / 2 - lift)) / 2;
    return {
      ...a,
      cx: a.colLeft + a.colWidth / 2,
      cardPx,
      cardH,
      lift,
      handY,
      playY,
      worldW: cardPx * this.ctx.worldPerPx,
      deck: { x: a.colLeft + a.colWidth + cardPx, y: handY + cardH * 0.3 },
    };
  }

  /**
   * @param {Card} card
   */
  ensure(card) {
    let o = this.objects.get(card.id);
    if (!o) {
      o = createCardObject(card, this.ctx.renderer);
      this.ctx.scene.add(o);
      this.objects.set(card.id, o);
    }
    return o;
  }

  /**
   * Show these cards as the hand, in this order. `newIds` fly in from the deck.
   * @param {readonly Card[]} cards
   * @param {readonly string[]} [newIds]
   */
  setHand(cards, newIds = []) {
    this.handIds = cards.map((c) => c.id);
    const m = this.metrics();
    for (const [id, o] of this.objects) {
      if (!this.handIds.includes(id) && !this.playedIds.includes(id)) {
        gsap.killTweensOf(o.position);
        gsap.killTweensOf(o.rotation);
        disposeCardObject(o);
        this.objects.delete(id);
      }
    }
    for (const c of cards) {
      const o = this.ensure(c);
      if (newIds.includes(c.id) && m.colWidth >= 570) {
        o.position.copy(this.ctx.pxToWorld(m.deck.x, m.deck.y));
        o.rotation.z = -0.6;
      }
    }
    this.layoutHand(true, newIds);
  }

  /** @param {readonly string[]} ids */
  setSelected(ids) {
    this.selected = new Set(ids);
    this.layoutHand(true);
  }

  /** Keep spent kickers distinct from the scoring part of the selection.
   * @param {readonly string[]} ids */
  markUnused(ids) {
    for (const [id, object] of this.objects) {
      const face = /** @type {THREE.MeshBasicMaterial} */ (data(object).face.material);
      face.color.setHex(ids.includes(id) ? 0x737f80 : 0xffffff);
    }
  }

  handOrigin(id) {
    const o = this.objects.get(id);
    if (!o) return null;
    return { ...this.ctx.worldToPx(o.position), width: o.scale.x / this.ctx.worldPerPx };
  }

  relayout() {
    this.layoutHand(false);
    this.layoutPlayed(false);
  }

  /**
   * @param {boolean} animate
   * @param {readonly string[]} [newIds]
   */
  layoutHand(animate, newIds = []) {
    const m = this.metrics();
    const n = this.handIds.length;
    // Reserve enough space to see both the chosen card and the following index.
    const chosen = this.handIds.findIndex((id) => this.selected.has(id));
    const spare = m.colWidth - 24 - m.cardPx;
    const base = n > 1 ? Math.min(m.cardPx * 1.04, spare / (n - 1)) : 0;
    // The gap is paid for by the n−2 other gaps. Leave room for the
    // rim and the fan angle without moving the outside cards off screen.
    const chosenGap = Math.min(spare, m.cardPx * 1.06);
    const spread =
      chosen >= 0 && chosen < n - 1 ? Math.max(0, chosenGap - base) * (n > 2 ? (n - 1) / (n - 2) : 1) : 0;
    const spacing = n > 2 ? base - spread / (n - 1) : base;

    this.handIds.forEach((id, i) => {
      const o = this.objects.get(id);
      if (!o) return;
      const off = i - (n - 1) / 2;
      const y = m.handY + off * off * ARC - (this.selected.has(id) ? m.lift : 0);
      const pos = this.ctx.pxToWorld(m.cx + off * spacing + (i > chosen ? 0.5 : -0.5) * spread, y);
      pos.z = i * 0.02 + (i === chosen ? 0.27 : 0);
      o.scale.setScalar(m.worldW);
      data(o).rim.visible = this.selected.has(id);
      setCardOrder(o, i === chosen ? n : i);
      const newIndex = newIds.indexOf(id);
      // The hand is interactive immediately. On phones deal vertically inside
      // each card's hit area so even the last card is visible on the first frame.
      const compactDeal = newIndex >= 0 && m.colWidth < 570;
      if (compactDeal) {
        o.position.copy(pos);
        o.position.y -= 8 * this.ctx.worldPerPx;
        o.rotation.z = 0;
      }
      this.moveTo(
        o,
        pos,
        -off * 0.035,
        animate,
        newIndex >= 0 ? (compactDeal ? 0.012 : 0.021) * newIndex : 0,
        compactDeal ? 0.21 : 0.35,
      );
    });
  }

  /** @param {boolean} animate */
  layoutPlayed(animate, scoringIds = /** @type {readonly string[]} */ ([])) {
    const m = this.metrics();
    const n = this.playedIds.length;
    const spacing = n > 1 ? Math.min(m.cardPx * 1.1, (m.colWidth - 24 - m.cardPx) / (n - 1)) : 0;
    return Promise.all(
      this.playedIds.map((id, i) => {
        const o = this.objects.get(id);
        if (!o) return Promise.resolve();
        const off = i - (n - 1) / 2;
        const y =
          Math.max(m.top + 25 + m.cardH / 2, m.playY) + (scoringIds.includes(id) ? 0 : m.cardPx * 0.12);
        const pos = this.ctx.pxToWorld(m.cx + off * spacing, y);
        pos.z = 1 + i * 0.02;
        o.scale.setScalar(m.worldW);
        data(o).rim.visible = false;
        setCardOrder(o, 100 + i);
        return this.moveTo(o, pos, 0, animate, i * 0.05, 0.4);
      }),
    );
  }

  /**
   * Move played cards from the hand to the centre. Scoring cards sit a bit higher.
   * @param {readonly string[]} ids
   * @param {readonly string[]} scoringIds
   */
  async moveToPlay(ids, scoringIds) {
    this.handIds = this.handIds.filter((id) => !ids.includes(id));
    this.selected.clear();
    this.playedIds = [...ids];
    this.layoutHand(true);
    await this.layoutPlayed(true, scoringIds);
  }

  /**
   * Fly cards off the right edge and remove them.
   * @param {readonly string[]} ids
   */
  async sweepAway(ids) {
    this.handIds = this.handIds.filter((id) => !ids.includes(id));
    this.playedIds = this.playedIds.filter((id) => !ids.includes(id));
    for (const id of ids) this.selected.delete(id);
    this.layoutHand(true);

    const m = this.metrics();
    await Promise.all(
      ids.map((id, i) => {
        const o = this.objects.get(id);
        if (!o) return Promise.resolve();
        data(o).rim.visible = false;
        const now = this.ctx.worldToPx(o.position);
        const pos = this.ctx.pxToWorld(this.ctx.width + m.cardPx * 1.5, now.y - 40);
        pos.z = o.position.z;
        return this.moveTo(o, pos, -0.8, true, i * 0.05, 0.45).then(() => {
          disposeCardObject(o);
          this.objects.delete(id);
        });
      }),
    );
  }

  /**
   * Little "this card just scored" bounce.
   * @param {string} id
   */
  pop(id) {
    const o = this.objects.get(id);
    if (!o) return;
    const { anim } = data(o);
    gsap.fromTo(anim, { pop: 1.25 }, { pop: 1, duration: 0.35, ease: 'back.out(3)' });
    gsap.fromTo(
      anim,
      { wiggle: (Math.random() - 0.5) * 0.3 },
      { wiggle: 0, duration: 0.4, ease: 'elastic.out(1, 0.4)' },
    );
  }

  /**
   * Screen position just above a card — where floating numbers appear.
   * @param {string} id
   */
  screenPosAbove(id) {
    const o = this.objects.get(id);
    if (!o) return null;
    const v = new THREE.Vector3();
    o.getWorldPosition(v);
    v.y += o.scale.y * CARD_ASPECT * 0.5;
    return this.ctx.worldToPx(v);
  }

  /**
   * @param {THREE.Object3D} o
   * @param {THREE.Vector3} pos
   * @param {number} rotZ
   * @param {boolean} animate
   * @param {number} [delay]
   * @param {number} [duration]
   * @returns {Promise<void>}
   */
  moveTo(o, pos, rotZ, animate, delay = 0, duration = 0.35) {
    gsap.killTweensOf(o.position);
    gsap.killTweensOf(o.rotation);
    if (!animate || quiet.matches) {
      o.position.copy(pos);
      o.rotation.z = rotZ;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      gsap.to(o.position, {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        duration,
        delay,
        ease: 'power3.out',
        onComplete: resolve,
        onInterrupt: resolve,
      });
      gsap.to(o.rotation, { z: rotZ, duration, delay, ease: 'power3.out' });
    });
  }

  /** @param {PointerEvent} e */
  pick(e) {
    const rect = this.ctx.canvas.getBoundingClientRect();
    this.pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.ctx.camera);
    const faces = this.handIds
      .map((id) => this.objects.get(id))
      .filter(Boolean)
      .map((o) => data(o).face);
    const hit = this.raycaster.intersectObjects(faces, false)[0];
    return hit ? { id: /** @type {string} */ (hit.object.userData.cardId), uv: hit.uv } : null;
  }

  /** @param {number} t seconds */
  frame(t) {
    for (const [id, o] of this.objects) {
      const d = data(o);
      const isHover = !quiet.matches && id === this.hovered;
      const k = 0.18;
      d.hover.x += ((isHover ? this.hoverTarget.x : 0) - d.hover.x) * k;
      d.hover.y += ((isHover ? this.hoverTarget.y : 0) - d.hover.y) * k;
      d.hover.s += ((isHover ? 1.06 : 1) - d.hover.s) * k;
      d.tilt.rotation.x = d.hover.x;
      d.tilt.rotation.y = d.hover.y;
      d.tilt.rotation.z = quiet.matches ? 0 : Math.sin(t * 1.3 + d.phase) * 0.015 + d.anim.wiggle;
      d.tilt.scale.setScalar(d.anim.pop * d.hover.s);
    }
  }
}
