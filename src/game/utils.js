export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export function overlaps(a, b) {
  return (
    Math.abs(a.x - b.x) * 2 < a.width + b.width &&
    Math.abs(a.y - b.y) * 2 < a.height + b.height
  );
}

export function circleBurst(x, y, count, color) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + randomRange(-0.12, 0.12);
    const speed = randomRange(80, 240);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: randomRange(2, 5),
      life: randomRange(0.25, 0.65),
      ttl: 0,
      color,
    });
  }
  return particles;
}

