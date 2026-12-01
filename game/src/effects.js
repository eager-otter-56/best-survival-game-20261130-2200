// effects.js — the juice layer: floating pickup labels, damage numbers, wood chips,
// axe sparks, campfire embers and rain ripples. Everything here is born, drifts and
// dies on a timer; nothing here changes the rules, it only makes them READ.

export function createEffects() {
  return { labels: [], particles: [], ripples: [] };
}

export function addLabel(fx, x, y, text, color) {
  fx.labels.push({ x, y, text, color: color || '#ffffff', life: 1.15, maxLife: 1.15 });
}

export function burst(fx, x, y, opts) {
  const { count, color, speed, size, life, gravity, spread } = Object.assign(
    { count: 10, color: '#ffffff', speed: 130, size: 3, life: 0.5, gravity: 0, spread: 6.283 },
    opts || {},
  );
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * spread;
    const v = speed * (0.35 + Math.random() * 0.85);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25,
      color, size: size * (0.6 + Math.random() * 0.8),
      life: life * (0.6 + Math.random() * 0.8), maxLife: life,
      gravity, drag: 2.2, kind: 'spark',
    });
  }
}

export function ember(fx, x, y) {
  fx.particles.push({
    x: x + (Math.random() - 0.5) * 22, y,
    vx: (Math.random() - 0.5) * 14, vy: -34 - Math.random() * 44,
    color: Math.random() < 0.5 ? '#ffb03a' : '#ff7b24',
    size: 2 + Math.random() * 2.4, life: 1.1 + Math.random() * 0.9, maxLife: 2,
    gravity: -12, drag: 0.4, kind: 'ember',
  });
}

export function ripple(fx, x, y) {
  fx.ripples.push({ x, y, r: 2, life: 0.7, maxLife: 0.7 });
}

export function stepEffects(fx, dt) {
  for (const l of fx.labels) { l.life -= dt; l.y -= 34 * dt; }
  fx.labels = fx.labels.filter((l) => l.life > 0);
  for (const p of fx.particles) {
    p.life -= dt;
    p.vy += (p.gravity || 0) * dt;
    p.vx -= p.vx * (p.drag || 0) * dt;
    p.vy -= p.vy * (p.drag || 0) * dt * 0.4;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const r of fx.ripples) { r.life -= dt; r.r += 26 * dt; }
  fx.ripples = fx.ripples.filter((r) => r.life > 0);
}
