// The combo-chain scoring module. One owner of the absorb streak: the chain clock, the
// multiplier it pays out, the named combo tiers that mark a streak's personality (SPARK,
// FLARE, NOVA, SUPERNOVA) and the bonus popup text events that announce every tier the player
// just reached. The scorebook keeps the money; the combo keeps the story of the streak.

import { CHAIN, COLORS, COMBO, FONT } from './config.js';
import { polarityColor } from './entities.js';

export const COMBO_TIERS = COMBO.tiers;

export function comboTierFor(chain) {
  let tier = null;
  for (const candidate of COMBO_TIERS) {
    if (chain >= candidate.chain) tier = candidate;
  }
  return tier;
}

export function createCombo() {
  const combo = {
    chain: 0,
    chainTimer: 0,
    peak: 0,
    meter: 0,
    tier: null,
    bonuses: [],
  };
  let bonusId = 0;

  function reset() {
    combo.chain = 0;
    combo.chainTimer = 0;
    combo.peak = 0;
    combo.meter = 0;
    combo.tier = null;
    combo.bonuses.length = 0;
  }

  function multiplier() {
    return combo.chain <= 0 ? 1 : Math.min(CHAIN.max, combo.chain);
  }

  /** A landed absorb: climb the chain, name the tier it opened and announce that tier. */
  function touch(x, y) {
    const before = combo.chain;
    combo.chain = Math.min(CHAIN.max, combo.chain + 1);
    combo.chainTimer = CHAIN.window;
    combo.peak = Math.max(combo.peak, combo.chain);
    const tier = comboTierFor(combo.chain);
    combo.tier = tier === null ? null : tier.name;
    if (tier !== null && combo.chain > before) {
      addBonus(x ?? 0, y ?? 0, `${tier.name} COMBO`, COLORS.white, COMBO.bonusLife, COMBO.bonusSize);
    }
    return combo.tier;
  }

  /** A bonus payout announced as popup text, for chain milestones and boss finishers. */
  function addBonus(x, y, text, color, life = COMBO.bonusLife, size = COMBO.bonusSize) {
    combo.bonuses.push({ id: bonusId, x, y, text, color, life, max: life, size });
    bonusId += 1;
    if (combo.bonuses.length > 24) combo.bonuses.shift();
  }

  /** Advance the chain clock, the multiplier meter and the bonus popup lifetimes. */
  function update(dt) {
    if (combo.chain > 0) {
      combo.chainTimer -= dt;
      if (combo.chainTimer <= 0) {
        combo.chain = 0;
        combo.chainTimer = 0;
        combo.tier = null;
      }
    }
    combo.meter = combo.chain > 0 ? Math.min(1, Math.max(0, combo.chainTimer / CHAIN.window)) : 0;
    for (let index = combo.bonuses.length - 1; index >= 0; index -= 1) {
      const bonus = combo.bonuses[index];
      bonus.life -= dt;
      if (bonus.life <= 0) combo.bonuses.splice(index, 1);
    }
  }

  /** The multiplier meter, the named tier and the bonus popups, all drawn beside the core. */
  function draw(ctx, state) {
    const tier = comboTierFor(combo.chain);
    const label = tier === null ? null : `${tier.name} · ×${tier.mult}`;
    if (combo.chain < 2 || label === null) return;
    const color = polarityColor(state.core.polarity);
    const mult = combo.multiplier();
    const x = state.core.x;
    const y = state.core.y - 52;
    const size = 20;
    const width = ctx.measureText(label).width + 40;

    ctx.save();
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(8, 8, 15, 0.85)';
    ctx.fillRect(x - width / 2, y - 21, width, 32);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.strokeRect(x - width / 2, y - 21, width, 32);
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x - width / 2 + 4, y - 12, Math.max(0, (width - 8) * combo.meter), 2.5);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = COLORS.white;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillText(label, x, y);
    ctx.restore();

    for (const bonus of combo.bonuses) {
      if (bonus.life <= 0) continue;
      const alpha = Math.max(0, bonus.life / bonus.max);
      const rise = (1 - alpha) * 22;
      const bx = Math.max(0, Math.min(1280, bonus.x));
      const by = Math.max(0, bonus.y - rise);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${bonus.size}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = bonus.color;
      ctx.shadowColor = bonus.color;
      ctx.shadowBlur = 10;
      ctx.fillText(bonus.text, bx, by);
      ctx.restore();
    }
  }

  return {
    reset,
    update,
    draw,
    touch,
    multiplier,
    tier: () => combo.tier,
    addBonus,
    bonuses: () => combo.bonuses,
  };
}
