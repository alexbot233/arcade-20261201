// The drifting hazard zones of the later waves: slow fields that drift through the arena and
// static discharges that telegraph before they fire. They start spawning from wave four and
// are the field hazards the core reads alongside the enemy waves that get dangerous, so the
// warning has to live on the zone itself rather than on a single enemy.

import { ARENA, ARENA_CENTER, COLORS, HAZARD } from './config.js';

function withAlpha(hex, alpha) {
  let value = hex.replace('#', '');
  if (value.length === 3) value = value.split('').map((digit) => digit + digit).join('');
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function createHazard(spec, random) {
  const angle = random === null || random === undefined ? Math.random() * Math.PI * 2 : random.range(0, Math.PI * 2);
  const phase = random === null || random === undefined ? Math.random() * 6.28 : random.range(0, 6.28);
  return {
    type: spec.type,
    x: spec.x,
    y: spec.y,
    radius: spec.radius,
    angle,
    phase,
    age: 0,
    warn: 0,
    fireT: 1.4,
    bolt: null,
    dead: false,
  };
}

export function updateHazard(hazard, state, dt, hooks = {}) {
  hazard.age += dt;
  if (hazard.type === 'slow') {
    // The slow field drifts, so the slowdown is a moving hazard rather than a static patch.
    hazard.x += Math.sin(hazard.age * 0.9 + hazard.phase) * HAZARD.drift * dt;
    hazard.y += Math.cos(hazard.age * 0.8 + hazard.phase * 1.3) * HAZARD.drift * dt;
    hazard.x = Math.max(ARENA.left, Math.min(ARENA.right, hazard.x));
    hazard.y = Math.max(ARENA.top, Math.min(ARENA.bottom, hazard.y));
  } else if (hazard.type === 'discharge') {
    hazard.fireT -= dt;
    if (hazard.fireT <= 0) {
      hazard.fireT = HAZARD.discharge.cooldown;
      hazard.warn = HAZARD.discharge.warn;
    }
    if (hazard.warn > 0) {
      hazard.warn -= dt;
      if (hazard.warn <= 0) {
        const angle = Math.atan2(state.core.y - hazard.y, state.core.x - hazard.x);
        const speed = HAZARD.discharge.speed;
        hazard.bolt = {
          x: hazard.x + Math.cos(angle) * speed * 0.4,
          y: hazard.y + Math.sin(angle) * speed * 0.4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.8,
        };
        const onHit = hooks.onHit;
        if (typeof onHit === 'function') onHit('STATIC DISCHARGE HIT');
      }
    }
    if (hazard.bolt !== null) {
      hazard.bolt.x += hazard.bolt.vx * dt;
      hazard.bolt.y += hazard.bolt.vy * dt;
      hazard.bolt.life -= dt;
      const hit = Math.hypot(hazard.bolt.x - state.core.x, hazard.bolt.y - state.core.y) < HAZARD.discharge.radius;
      if (hit) {
        const onHit = hooks.onHit;
        if (typeof onHit === 'function') onHit('STATIC DISCHARGE HIT');
      }
      if (hazard.bolt.life <= 0 || hazard.bolt.x < ARENA.left || hazard.bolt.x > ARENA.right) hazard.bolt = null;
    }
  }
  hazard.dead = hazard.age > HAZARD.life;
}

export function updateHazards(hazards, state, dt, hooks = {}) {
  for (let index = hazards.length - 1; index >= 0; index -= 1) {
    updateHazard(hazards[index], state, dt, hooks);
    if (hazards[index].dead) hazards.splice(index, 1);
  }
}

/** True while the core sits inside a drifting slow field: movement answers at a slower rate. */
export function hazardSlows(state, x, y) {
  for (const hazard of state.hazards) {
    if (hazard.dead || hazard.type !== 'slow') continue;
    if (Math.hypot(x - hazard.x, y - hazard.y) <= hazard.radius) return true;
  }
  return false;
}

export function drawHazard(ctx, hazard, state) {
  const color = hazard.type === 'discharge' ? COLORS.danger : COLORS.violet;
  ctx.save();
  ctx.translate(hazard.x, hazard.y);
  const warning = hazard.type === 'discharge' && hazard.warn > 0;
  const pulse = 0.5 + 0.5 * Math.abs(Math.sin(state.time * (warning ? 16 : 3) + hazard.phase));
  ctx.strokeStyle = warning ? `rgba(255, 77, 90, ${0.4 + pulse * 0.4})` : withAlpha(color, 0.34 + pulse * 0.22);
  ctx.shadowColor = color;
  ctx.shadowBlur = warning ? 24 : 12;
  ctx.lineWidth = warning ? 3 : 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, hazard.radius + (warning ? 14 + pulse * 10 : 6 + pulse * 4), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (hazard.type === 'discharge' && hazard.bolt !== null) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 77, 90, 0.9)';
    ctx.shadowColor = COLORS.danger;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hazard.bolt.x - hazard.bolt.vx * 0.05, hazard.bolt.y - hazard.bolt.vy * 0.05);
    ctx.lineTo(hazard.bolt.x, hazard.bolt.y);
    ctx.stroke();
    ctx.restore();
  }
}
