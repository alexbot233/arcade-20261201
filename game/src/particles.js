// The burst system: one module owns every particle and shockwave the run can produce, so a
// game event (a polarity flip, an absorb, a mine detonation, a death, a boss hit, a split)
// always lands as a named effect with its own feel, composed from small primitives. The
// generic burst is the primitive; the named effects are how the world reads its feedback out
// loud. Effects are pure: they push into the world's particle and shock lists, and the update
// loop in world.js owns the motion.

const TAU = Math.PI * 2;

function pushParticle(state, x, y, color, angle, speed, life, size) {
  state.particles.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life,
    max: life,
    color,
    size,
  });
  if (state.particles.length > 300) state.particles.splice(0, state.particles.length - 300);
}

function pushShock(state, x, y, color, life, width, growth, r) {
  state.shocks.push({
    x,
    y,
    r: r === undefined ? 5 : r,
    life,
    max: life,
    color,
    width,
    growth: growth === undefined ? 430 : growth,
  });
}

function pick(random, min, max) {
  if (random === null || random === undefined) return min + Math.random() * (max - min);
  if (typeof random.range === 'function') return random.range(min, max);
  return min + Math.random() * (max - min);
}

function pickAngle(random) {
  if (random === null || random === undefined) return Math.random() * TAU;
  if (typeof random.angle === 'function') return random.angle();
  return Math.random() * TAU;
}

export function burst(state, x, y, color, options, random) {
  const count = options.count === undefined ? 14 : options.count;
  const speed = options.speed === undefined ? 170 : options.speed;
  const life = options.life === undefined ? 0.75 : options.life;
  const size = options.size === undefined ? 2.8 : options.size;
  const power = options.power === undefined ? 1 : options.power;
  const spread = options.spread === undefined ? TAU : options.spread;
  const outward = options.outward === true;
  const originX = options.originX === undefined ? x : options.originX;
  const originY = options.originY === undefined ? y : options.originY;
  const base = outward && (originX !== x || originY !== y) ? Math.atan2(originY - y, originX - x) : pickAngle(random) * 0;
  for (let index = 0; index < count; index += 1) {
    const angle = outward ? base + (pick(random, -1, 1) * spread * 0.5) : pickAngle(random);
    const velocity = speed * (0.3 + pick(random, 0, 1)) * power;
    const lifetime = life * (0.6 + pick(random, 0, 1) * 0.8);
    pushParticle(state, x, y, color, angle, velocity, lifetime, size * (0.7 + pick(random, 0, 1) * 0.6));
  }
}

export function shockwave(state, x, y, color, options) {
  pushShock(state, x, y, color, options.life === undefined ? 0.8 : options.life, options.width === undefined ? 3 : options.width, options.growth, options.r);
}

export function flipBurst(state, x, y, color, random) {
  burst(state, x, y, color, { count: 16, speed: 220, life: 0.55, size: 2.6, outward: true, power: 1.15 }, random);
  pushShock(state, x, y, color, 0.34, 1.6, 260, 4);
}

export function absorbBurst(state, x, y, color, options, random) {
  const closeCall = options.closeCall === true;
  burst(state, x, y, closeCall ? '#ffffff' : color, { count: closeCall ? 26 : 14, speed: closeCall ? 260 : 180, life: closeCall ? 0.9 : 0.7, size: closeCall ? 3.4 : 2.8, power: closeCall ? 1.3 : 1 }, random);
  if (closeCall) {
    burst(state, x, y, color, { count: 10, speed: 200, life: 0.6, size: 2.6, power: 1.2 }, random);
    pushShock(state, x, y, '#ffffff', 0.62, 3, 340, 6);
    pushShock(state, x, y, color, 0.44, 2, 300, 4);
  }
}

export function mineBurst(state, x, y, color, random) {
  burst(state, x, y, '#ffffff', { count: 34, speed: 300, life: 1.0, size: 4.2, power: 1.5 }, random);
  burst(state, x, y, color, { count: 22, speed: 220, life: 0.85, size: 3.4, power: 1.3 }, random);
  pushShock(state, x, y, '#ffffff', 0.95, 4.5, 520, 8);
  pushShock(state, x, y, color, 0.7, 3, 460, 6);
}

export function deathBurst(state, x, y, color, random) {
  burst(state, x, y, '#ff4d5a', { count: 30, speed: 280, life: 1.0, size: 4, power: 1.45 }, random);
  burst(state, x, y, color, { count: 18, speed: 210, life: 0.8, size: 3.2, power: 1.2 }, random);
  pushShock(state, x, y, '#ff4d5a', 1.0, 5, 560, 8);
}

export function dartBurst(state, x, y, color, random) {
  burst(state, x, y, color, { count: 8, speed: 120, life: 0.45, size: 2.2, power: 0.9 }, random);
  pushShock(state, x, y, color, 0.24, 1, 180, 3);
}

export function bossBurst(state, x, y, color, random) {
  burst(state, x, y, '#ffffff', { count: 46, speed: 320, life: 1.15, size: 5, power: 1.55 }, random);
  burst(state, x, y, color, { count: 26, speed: 250, life: 0.95, size: 4, power: 1.35 }, random);
  pushShock(state, x, y, '#ffffff', 1.1, 6, 640, 10);
  pushShock(state, x, y, color, 0.85, 4.5, 560, 6);
}

export function splitBurst(state, x, y, color, random) {
  for (let side = -1; side <= 1; side += 2) {
    burst(state, x, y, side > 0 ? '#ffffff' : color, { count: 12, speed: 140, life: 0.8, size: 2.8, outward: true, power: 1, originX: x, originY: y }, random);
  }
}

export function emberBurst(state, x, y, color, random) {
  burst(state, x, y, '#ffb347', { count: 18, speed: 190, life: 0.8, size: 2.6, power: 1.2 }, random);
  burst(state, x, y, color, { count: 8, speed: 120, life: 0.6, size: 2, power: 0.8 }, random);
}

export function mirrorBurst(state, x, y, color, random) {
  burst(state, x, y, '#b46bff', { count: 22, speed: 240, life: 0.85, size: 3, power: 1.3, outward: true, originX: x, originY: y }, random);
  pushShock(state, x, y, '#ffffff', 0.7, 2.6, 320, 5);
}

export function spawnBurst(state, x, y, color, random) {
  burst(state, x, y, color, { count: 6, speed: 46, life: 0.55, size: 2.6, power: 0.55 }, random);
}
