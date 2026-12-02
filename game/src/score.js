// Score, chain and the persisted high score. Absorbing raises the chain by one every
// 2.5 seconds; the multiplier is the chain length (×1..×8) and it pays for risk: an
// absorb inside the pulse ring doubles the base first, and a mine detonation is worth
// ten times as much again. A dart touch or 2.5 seconds without an absorb drops the chain.

import { BEST_KEY, CHAIN, COLORS, COMBO, PULSE_RING, SCORE } from './config.js';
import { createCombo } from './combo.js';

function readBest() {
  try {
    const stored = window.localStorage.getItem(BEST_KEY);
    const value = stored === null ? 0 : Number(stored);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createScorebook(initialBest = readBest()) {
  const combo = createCombo();
  const book = {
    score: 0,
    best: Number.isFinite(initialBest) ? Math.max(0, Math.floor(initialBest)) : 0,
    combo,
    closeCall: 0,
    closeCallText: '',
    lastGain: 0,
    bump: 0,
    newBest: false,
    popups: [],
    flash: { text: '', color: COLORS.white, life: 0, max: 1 },
  };

  function reset() {
    book.score = 0;
    combo.reset();
    book.closeCall = 0;
    book.closeCallText = '';
    book.lastGain = 0;
    book.bump = 0;
    book.newBest = false;
    book.popups.length = 0;
    book.flash.text = '';
    book.flash.life = 0;
  }

  function multiplier() {
    return combo.multiplier();
  }

  function touchChain(x, y) {
    return combo.touch(x, y);
  }

  function addPopup(x, y, text, color, life = 1.1, size = 18) {
    book.popups.push({ x, y, text, color, life, max: life, size });
    if (book.popups.length > 22) book.popups.shift();
  }

  function flash(text, color = COLORS.white, life = 1.2) {
    book.flash.text = text;
    book.flash.color = color;
    book.flash.life = life;
    book.flash.max = life;
  }

  return {
    book,
    multiplier,
    addPopup,
    flash,
    reset,

    /** The combo-chain meter: how far the current chain has to run before it resets. */
    meter() {
      return combo.meter;
    },

    /** A bonus payout announced as popup text, for chain milestones and boss finishers. */
    addBonus(x, y, text, color, life = COMBO.bonusLife, size = COMBO.bonusSize) {
      combo.addBonus(x, y, text, color, life, size);
    },

    /** Neutralize a boss attack and take its health. */
    addBoss(wave, x, y, color) {
      const before = multiplier();
      touchChain(x, y);
      const mult = multiplier();
      const gain = Math.round(SCORE.bossBase * wave * mult);
      book.score += gain;
      book.lastGain = gain;
      book.bump = 1;
      addPopup(x, y - 26, `BOSS +${gain}`, COLORS.white, 1.6, 22);
      flash('BOSS NEUTRALIZED', color, 1.5);
      return { gain, mult, chain: combo.chain, chainUp: mult > before };
    },

    /** Absorb a seeker or wasp. `inRing` doubles the base before the chain multiplies it. */
    addAbsorb(wave, inRing, x, y, color) {
      const before = multiplier();
      touchChain(x, y);
      const mult = multiplier();
      const base = SCORE.absorbBase * wave * (inRing ? SCORE.ringMultiplier : 1);
      const gain = Math.round(base * mult);
      book.score += gain;
      book.lastGain = gain;
      book.bump = 1;
      if (inRing) {
        book.closeCall = PULSE_RING.closeCall;
        book.closeCallText = 'CLOSE CALL ×2';
      }
      addPopup(x, y - 20, `+${gain}`, inRing ? COLORS.white : color, 1.0, 18 + Math.min(10, mult));
      if (mult > before && mult === CHAIN.max) flash('MAX CHAIN ×8', COLORS.white, 1.4);
      return { gain, mult, chain: combo.chain, closeCall: inRing, chainUp: mult > before };
    },

    /** Detonate a mine at matching polarity: the big risk payout. */
    addMine(wave, x, y, color) {
      const before = multiplier();
      touchChain(x, y);
      const mult = multiplier();
      const gain = Math.round(SCORE.mineBase * wave * mult);
      book.score += gain;
      book.lastGain = gain;
      book.bump = 1;
      addPopup(x, y - 26, `MINE +${gain}`, COLORS.white, 1.5, 22);
      flash('MINE DETONATED', color, 1.3);
      return { gain, mult, chain: combo.chain, chainUp: mult > before };
    },

    /** A pulse bullet disarmed by matching its colour. */
    addBullet(wave, x, y, color) {
      const gain = SCORE.bulletBase * 4 * wave;
      book.score += gain;
      book.lastGain = gain;
      book.bump = Math.max(book.bump, 0.5);
      addPopup(x, y - 16, `+${gain}`, color, 0.8, 15);
      return gain;
    },

    breakChain(reason = 'CHAIN BROKEN', showFlash = true) {
      if (combo.chain > 0 && showFlash) flash(reason, COLORS.muted, 1.0);
      combo.reset();
    },

    /** Advance the chain clock, the flash text and the floating score numbers. */
    tick(dt) {
      book.bump = Math.max(0, book.bump - dt * 4);
      book.closeCall = Math.max(0, book.closeCall - dt);
      if (book.closeCall === 0) book.closeCallText = '';
      book.flash.life = Math.max(0, book.flash.life - dt);
      for (let index = book.popups.length - 1; index >= 0; index -= 1) {
        const popup = book.popups[index];
        popup.life -= dt;
        if (popup.life <= 0) book.popups.splice(index, 1);
      }
      const hadChain = combo.chain > 0;
      combo.update(dt);
      if (hadChain && combo.chain === 0) flash('CHAIN LOST', COLORS.muted, 1.0);
    },

    /** The best to show: a running score above the stored best is the new best already. */
    displayBest() {
      return Math.max(book.best, book.score);
    },

    registerBest() {
      if (book.score > book.best) {
        book.best = book.score;
        book.newBest = true;
        saveBest(book.best);
      }
      return book.best;
    },
  };
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}
