// The wave-five boss and its two attack patterns: the sweeping laser telegraph and the
// radial burst. The health bar, the phase transition and the pattern swap live here so the
// fight reads as one decision layer (which phase, which pattern) rather than a scatter of
// rules in the world. Phase one holds a sweeping laser behind a telegraph; phase two, reached
// when the colossus has taken enough damage, opens with a radial burst of pulse bullets.

import { ARENA, BOSS, COLORS, ENEMY } from './config.js';
import { makeBullet } from './entities.js';
import { bossName } from './formations.js';
import { polarityColor } from './entities.js';

function fireRadialBurst(boss, state, play, random) {
  const count = BOSS.radialCount;
  const open = state.bullets.length < ENEMY.bullet.maxAlive;
  if (!open) return;
  const offset = (boss.phase ?? 0) * (Math.PI * 2) / count;
  for (let index = 0; index < count; index += 1) {
    const angle = offset + (index / count) * Math.PI * 2;
    const startX = boss.x + Math.cos(angle) * BOSS.radius * 0.8;
    const startY = boss.y + Math.sin(angle) * BOSS.radius * 0.8;
    const targetX = boss.x + Math.cos(angle) * 200;
    const targetY = boss.y + Math.sin(angle) * 200;
    state.bullets.push(makeBullet(startX, startY, boss.polarity, targetX, targetY, state.wave, random));
  }
  play('bullet');
}

export function updateBoss(boss, state, dt, hooks = {}) {
  const play = typeof hooks.play === 'function' ? hooks.play : () => {};
  const onHit = typeof hooks.onHit === 'function' ? hooks.onHit : () => {};
  const random = typeof hooks.random === 'function' ? hooks.random : Math.random;
  if (boss === null || boss === undefined) return;
  if (boss.phaseSeen === undefined) boss.phaseSeen = 0;
  if (boss.laser === undefined) boss.laser = { state: 'idle' };
  boss.age += dt;
  boss.fireTimer -= dt;
  const phase = boss.phase;
  const transitioned = phase !== boss.phaseSeen;
  boss.phaseSeen = phase;

  if (phase >= 1 && transitioned) {
    // Phase two: the calm charging stops and the radial burst takes over the arena.
    boss.laser = { state: 'idle' };
    fireRadialBurst(boss, state, play, random);
    boss.fireTimer = 0;
  }

  if (phase >= 1) {
    if (boss.fireTimer <= 0) {
      boss.fireTimer = BOSS.fireIntervalPhaseTwo;
      fireRadialBurst(boss, state, play, random);
    }
  } else if (boss.fireTimer <= 0) {
    boss.fireTimer = BOSS.fireInterval;
    boss.laser = { state: 'warn', t: BOSS.laserWarn };
  }

  const laser = boss.laser;
  if (laser !== null && laser.state === 'warn') {
    laser.t -= dt;
    if (laser.t <= 0) {
      laser.state = 'fire';
      laser.angle = random.range(0, Math.PI * 2);
      laser.t = BOSS.laserSweep;
      play('warning');
    }
  }
  if (laser !== null && laser.state === 'fire') {
    laser.t -= dt;
    const dx = state.core.x - boss.x;
    const dy = state.core.y - boss.y;
    const along = dx * Math.cos(laser.angle) + dy * Math.sin(laser.angle);
    const perp = Math.abs(-dx * Math.sin(laser.angle) + dy * Math.cos(laser.angle));
    if (perp <= BOSS.radius * 0.9 && Math.abs(along) < (ARENA.right - ARENA.left) * 0.4) {
      onHit('SWEEPING LASER HIT');
    }
    if (laser.t <= 0) laser.state = 'idle';
  }
}

export function drawBoss(ctx, boss, state) {
  const color = polarityColor(boss.polarity);
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 34;
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 90);
  halo.addColorStop(0, `rgba(180, 107, 255, 0.5)`);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 26;
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius - 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#f4f6ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const laser = boss.laser;
  if (laser !== null && laser.state === 'warn') {
    const pulse = 0.5 + 0.5 * Math.abs(Math.sin(state.time * 14));
    ctx.save();
    ctx.strokeStyle = `rgba(255, 77, 90, ${0.35 + pulse * 0.4})`;
    ctx.shadowColor = '#ff4d5a';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.radius + 18 + pulse * 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBossBar(ctx, boss, state) {
  const color = polarityColor(boss.polarity);
  const fraction = Math.max(0, Math.min(1, boss.hp / BOSS.health));
  ctx.save();
  ctx.fillStyle = 'rgba(8, 8, 15, 0.85)';
  ctx.fillRect(380, 96, 320, 26);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.strokeRect(380, 96, 320, 26);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(42, 44, 68, 0.8)';
  ctx.fillRect(392, 104, 296, 10);
  ctx.fillStyle = color;
  ctx.fillRect(392, 104, 296 * fraction, 10);
  ctx.restore();
  ctx.save();
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f4f6ff';
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.fillText(bossName(state.wave), 540, 90);
  ctx.restore();
}
