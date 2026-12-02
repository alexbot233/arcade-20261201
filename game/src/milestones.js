// In-run milestone tracker for POLARITY PULSE. Milestones are earned once per run,
// announced with a short toast banner, and tallied in a small HUD corner so the player
// can see what they have pulled off without leaving the arena.

import { COLORS, FONT, MILESTONE, MONO } from './config.js';

const TOAST_LIFE = MILESTONE.toastLife;
const TOAST_MAX = MILESTONE.maxToasts;

const DEFS = [
  {
    id: 'first-blood',
    name: 'FIRST BLOOD',
    desc: 'Land your first absorb',
    color: COLORS.violet,
  },
  {
    id: 'chain-nova',
    name: 'CHAIN NOVA',
    desc: 'Reach a ×6 chain',
    color: COLORS.amber,
  },
  {
    id: 'mine-dealer',
    name: 'MINE DEALER',
    desc: 'Detonate 3 mines in one wave',
    color: COLORS.danger,
  },
  {
    id: 'untouchable',
    name: 'UNTOUCHABLE',
    desc: 'Clear a wave without a hit',
    color: COLORS.white,
  },
  {
    id: 'survivor',
    name: 'SURVIVOR',
    desc: 'Reach wave 6',
    color: COLORS.violet,
  },
];

function makeStatus() {
  const status = {};
  for (const def of DEFS) status[def.id] = { earned: false, count: 0 };
  return status;
}

export function createMilestones() {
  const state = {
    defs: DEFS,
    status: makeStatus(),
    toasts: [],
    minesThisWave: 0,
    hitThisWave: false,
    waveReached: 1,
  };

  function reset() {
    state.status = makeStatus();
    state.toasts.length = 0;
    state.minesThisWave = 0;
    state.hitThisWave = false;
    state.waveReached = 1;
  }

  function earn(id) {
    const entry = state.status[id];
    const def = DEFS.find((d) => d.id === id);
    if (!entry || !def) return false;
    entry.count += 1;
    if (entry.earned) return false;
    entry.earned = true;
    state.toasts.push({
      id,
      name: def.name,
      desc: def.desc,
      color: def.color,
      life: TOAST_LIFE,
      max: TOAST_LIFE,
    });
    if (state.toasts.length > TOAST_MAX) state.toasts.shift();
    return true;
  }

  function notify(event, payload = {}) {
    if (event === 'absorb') {
      earn('first-blood');
      return;
    }
    if (event === 'chain') {
      if ((payload.chain ?? 0) >= 6) earn('chain-nova');
      return;
    }
    if (event === 'mine') {
      state.minesThisWave += 1;
      if (state.minesThisWave >= 3) earn('mine-dealer');
      return;
    }
    if (event === 'hit') {
      state.hitThisWave = true;
      return;
    }
    if (event === 'waveStart') {
      const wave = payload.wave ?? 1;
      state.waveReached = Math.max(state.waveReached, wave);
      state.minesThisWave = 0;
      state.hitThisWave = false;
      if (wave >= 6) earn('survivor');
      return;
    }
    if (event === 'waveClear') {
      if (!state.hitThisWave) earn('untouchable');
    }
  }

  function update(dt) {
    for (let i = state.toasts.length - 1; i >= 0; i -= 1) {
      const toast = state.toasts[i];
      toast.life -= dt;
      if (toast.life <= 0) state.toasts.splice(i, 1);
    }
  }

  function draw(ctx, view) {
    // Toast banners: top-center, below the HUD score area.
    const baseY = 136;
    for (let i = 0; i < state.toasts.length; i += 1) {
      const toast = state.toasts[i];
      const t = toast.life / toast.max;
      const fadeIn = Math.min(1, (toast.max - toast.life) / 0.18);
      const fadeOut = Math.min(1, toast.life / 0.25);
      const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
      const slide = (1 - fadeIn) * -18;
      const y = baseY + i * 34 + slide;
      const text = `MILESTONE  ${toast.name}`;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const width = Math.max(220, ctx.measureText(text).width + 34);
      const x = 640 - width / 2;
      ctx.fillStyle = 'rgba(8, 8, 15, 0.82)';
      ctx.strokeStyle = toast.color;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = toast.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.roundRect(x, y - 14, width, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = toast.color;
      ctx.fillText(text, 640, y - 1);
      ctx.restore();
    }

    // Persistent tally: compact HUD corner, bottom-right above controls.
    const earned = DEFS.filter((d) => state.status[d.id].earned).length;
    ctx.save();
    ctx.font = `700 10px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.muted;
    ctx.globalAlpha = 0.9;
    ctx.fillText(`MILESTONES ${earned}/${DEFS.length}`, 1244, 676);
    let px = 1244;
    for (let i = DEFS.length - 1; i >= 0; i -= 1) {
      const def = DEFS[i];
      const on = state.status[def.id].earned;
      ctx.fillStyle = on ? def.color : COLORS.dim;
      ctx.globalAlpha = on ? 0.95 : 0.45;
      ctx.beginPath();
      ctx.arc(px - 4, 662, 3.5, 0, Math.PI * 2);
      ctx.fill();
      px -= 12;
    }
    ctx.restore();
  }

  function list() {
    return DEFS.map((def) => ({ ...def, ...state.status[def.id] }));
  }

  return { reset, update, draw, list, notify, state };
}
