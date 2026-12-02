// Screen-space post effects: composited after the world is painted and before the CRT pass.
// Everything here works in absolute canvas coordinates so the effects survive the renderer's
// world-space transform. The chromatic pulse is lateral colour fringing drawn as soft additive
// light that breathes; the vignette is a radial falloff that tightens (and flickers) when the
// player is down to their last core; the damage wash is the red edge glow a lost core earns.

export function drawChromatic(ctx, state, width, height) {
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.6);
  const strength = (0.05 + 0.045 * pulse) * (0.55 + 0.45 * Math.min(1, state.lives / 3));
  if (strength <= 0.01) return;
  const center = width / 2;
  const reach = Math.min(width, height) * 0.46;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const left = ctx.createLinearGradient(center - reach, 0, center - reach * 0.62, 0);
  left.addColorStop(0, `rgba(180, 107, 255, ${0.16 * strength})`);
  left.addColorStop(1, 'rgba(180, 107, 255, 0)');
  ctx.fillStyle = left;
  ctx.fillRect(center - reach - 2, -height, reach + 2, height * 2);
  const right = ctx.createLinearGradient(center + reach * 0.62, 0, center + reach, 0);
  right.addColorStop(0, 'rgba(255, 179, 71, 0)');
  right.addColorStop(1, `rgba(255, 179, 71, ${0.13 * strength})`);
  ctx.fillStyle = right;
  ctx.fillRect(center - 2, -height, reach + 2, height * 2);
  ctx.restore();
}

export function drawVignette(ctx, width, height, state) {
  const low = state.lives <= 1;
  const flicker = low ? 0.5 + 0.5 * Math.sin(state.time * 21) : 0;
  const alpha = 0.42 + 0.1 * Math.sin(state.time * 2.3) + (low ? 0.16 * flicker : 0);
  const center = width / 2;
  const radius = Math.max(width, height) * 0.75;
  const gradient = ctx.createRadialGradient(center, height / 2, Math.min(width, height) * 0.3, center, height / 2, Math.max(width, height) * 0.78);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, `rgba(3, 3, 10, ${alpha})`);
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function drawDamageWash(ctx, width, height, alpha) {
  if (alpha <= 0.005) return;
  const center = width / 2;
  const radius = Math.max(width, height) * 0.75;
  const gradient = ctx.createRadialGradient(center, height / 2, radius * 0.2, center, height / 2, radius);
  gradient.addColorStop(0, 'rgba(255, 77, 90, 0)');
  gradient.addColorStop(0.55, `rgba(255, 77, 90, ${0.09 * alpha})`);
  gradient.addColorStop(1, `rgba(255, 77, 90, ${0.5 * alpha})`);
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
