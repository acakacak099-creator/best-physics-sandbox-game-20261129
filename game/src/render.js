// Tumbang Lab — canvas renderer: background, bodies, joints, particles,
// ghost preview, aim guides and on-canvas banners. All art is drawn in code.

const WOOD_LIGHT = '#d9a55f';
const WOOD_DARK = '#a8763a';

export function drawBackground(ctx, w, h, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#8ec9ee');
  sky.addColorStop(0.55, '#cfe8f7');
  sky.addColorStop(1, '#f6e8c8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Sun with a slow drift.
  const sx = w * 0.82 + Math.sin(t * 0.05) * 8;
  const sy = 86;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
  glow.addColorStop(0, 'rgba(255, 236, 160, 0.95)');
  glow.addColorStop(1, 'rgba(255, 236, 160, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 95, sy - 95, 190, 190);
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
  // Distant hills.
  ctx.fillStyle = '#a8cf8f';
  ctx.beginPath();
  ctx.moveTo(0, h - 190);
  ctx.quadraticCurveTo(w * 0.25, h - 300, w * 0.55, h - 205);
  ctx.quadraticCurveTo(w * 0.8, h - 140, w, h - 200);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fb573';
  ctx.beginPath();
  ctx.moveTo(0, h - 120);
  ctx.quadraticCurveTo(w * 0.3, h - 210, w * 0.62, h - 130);
  ctx.quadraticCurveTo(w * 0.85, h - 80, w, h - 130);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  // Faint blueprint grid on the build plane.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
}

function drawWoodBox(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = b.color;
  ctx.strokeStyle = 'rgba(90, 55, 20, 0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 4);
  ctx.fill();
  ctx.stroke();
  // Plank grain.
  ctx.strokeStyle = 'rgba(120, 70, 25, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-b.w / 2 + 6, 0);
  ctx.lineTo(b.w / 2 - 6, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-b.w / 2 + 6, -b.h / 4);
  ctx.lineTo(b.w / 2 - 6, -b.h / 4);
  ctx.stroke();
  // Bolt dots at the corners.
  ctx.fillStyle = 'rgba(70, 40, 12, 0.6)';
  for (const [cx, cy] of [[-b.w / 2 + 8, -b.h / 2 + 8], [b.w / 2 - 8, -b.h / 2 + 8],
    [-b.w / 2 + 8, b.h / 2 - 8], [b.w / 2 - 8, b.h / 2 - 8]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMetalBox(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const g = ctx.createLinearGradient(-b.w / 2, -b.h / 2, b.w / 2, b.h / 2);
  g.addColorStop(0, '#c7ccd4');
  g.addColorStop(0.5, '#9aa1ab');
  g.addColorStop(1, '#7c838d');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#5d636c';
  ctx.lineWidth = 2;
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-b.w / 2 + 4, -b.h / 2 + 4);
  ctx.lineTo(b.w / 2 - 4, -b.h / 2 + 4);
  ctx.stroke();
  ctx.restore();
}

function drawBall(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const g = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.1, 0, 0, b.r);
  g.addColorStop(0, lighten(b.color));
  g.addColorStop(1, b.color);
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Spokes so spin is visible.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(b.r * 0.85, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(-b.r * 0.6, b.r * 0.6);
  ctx.stroke();
  ctx.restore();
}

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#a86e00';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawBody(ctx, b, t) {
  if (b.isStatic) {
    ctx.save();
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, 5);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    // Grass strip on the ground top.
    if (b.label === 'ground') {
      ctx.fillStyle = '#69a84f';
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, 10);
      ctx.fillStyle = '#4e8a3a';
      for (let x = b.x - b.w / 2 + 8; x < b.x + b.w / 2; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, b.y - b.h / 2 + 10);
        ctx.lineTo(x + 4, b.y - b.h / 2 - 3);
        ctx.lineTo(x + 8, b.y - b.h / 2 + 10);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }
  if (b.kind === 'circle') {
    drawBall(ctx, b);
    return;
  }
  if (b.material === 'metal') drawMetalBox(ctx, b);
  else drawWoodBox(ctx, b);
  if (b.target) {
    // Star crate: pulsing star badge so the objective reads at a glance.
    const pulse = 1 + Math.sin(t * 4) * 0.12;
    drawStar(ctx, b.x, b.y, Math.min(b.w, b.h) * 0.3 * pulse, '#ffd23c');
  }
}

export function drawWorld(ctx, world, view, t) {
  drawBackground(ctx, view.w, view.h, t);
  // Goal / flag lines for missions.
  if (view.goalLine) {
    ctx.save();
    ctx.strokeStyle = '#e33e2b';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(view.goalLine.x0, view.goalLine.y);
    ctx.lineTo(view.goalLine.x1, view.goalLine.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e33e2b';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(view.goalLine.text, view.goalLine.x0 + 8, view.goalLine.y - 8);
    ctx.restore();
  }
  // Pins / ropes.
  ctx.save();
  for (const pin of world.pins) {
    const a = pin.a;
    const b = pin.b;
    const cA = Math.cos(a.angle);
    const sA = Math.sin(a.angle);
    const cB = Math.cos(b.angle);
    const sB = Math.sin(b.angle);
    const ax = a.x + pin.ax * cA - pin.ay * sA;
    const ay = a.y + pin.ax * sA + pin.ay * cA;
    const bx = b.x + pin.bx * cB - pin.by * sB;
    const by = b.y + pin.bx * sB + pin.by * cB;
    ctx.strokeStyle = pin.load > pin.breakForce * 0.7 ? '#e33e2b' : '#5b4636';
    ctx.lineWidth = pin.load > pin.breakForce * 0.7 ? 4 : 3;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.fillStyle = '#3d2f22';
    ctx.beginPath();
    ctx.arc(ax, ay, 4, 0, Math.PI * 2);
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const b of world.bodies) drawBody(ctx, b, t);
  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawGhost(ctx, ghost, valid) {
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle || 0);
  ctx.fillStyle = valid ? '#3f8cff' : '#e33e2b';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  if (ghost.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, ghost.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    roundRect(ctx, -ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBanner(ctx, w, h, title, sub, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 26, 34, 0.55)';
  ctx.fillRect(0, 0, w, h);
  const bw = 560;
  const bh = 190;
  const bx = (w - bw) / 2;
  const by = (h - bh) / 2;
  ctx.fillStyle = '#fff8ea';
  ctx.strokeStyle = color || '#2b7a3d';
  ctx.lineWidth = 5;
  roundRect(ctx, bx, by, bw, bh, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1d2733';
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(title, w / 2, by + 74);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#4a5568';
  const lines = wrapText(ctx, sub, bw - 70);
  lines.forEach((line, i) => ctx.fillText(line, w / 2, by + 116 + i * 26));
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

export { WOOD_LIGHT, WOOD_DARK };
