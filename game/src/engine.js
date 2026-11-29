// Tumbang Lab — tiny 2D rigid-body engine, written from scratch.
// Bodies are circles or boxes. Semi-implicit Euler, fixed timestep,
// SAT box/box, circle/box and circle/circle contacts, impulse + friction,
// positional correction, and breakable pin joints / ropes.

export const GRAVITY = 1400; // px / s^2, world units are pixels

let nextId = 1;

export function makeBody(opts) {
  const b = {
    id: nextId++,
    kind: opts.kind || 'box', // 'circle' | 'box'
    x: opts.x || 0,
    y: opts.y || 0,
    vx: 0,
    vy: 0,
    angle: opts.angle || 0,
    angVel: 0,
    r: opts.r || 0,
    w: opts.w || 0,
    h: opts.h || 0,
    mass: opts.mass || 1,
    restitution: opts.restitution ?? 0.15,
    friction: opts.friction ?? 0.5,
    isStatic: !!opts.isStatic,
    color: opts.color || '#c98f4e',
    material: opts.material || 'wood',
    label: opts.label || '',
    target: !!opts.target, // star crate: mission objective
    ghost: false,
  };
  b.invMass = b.isStatic ? 0 : 1 / b.mass;
  const inertia = b.kind === 'circle'
    ? 0.5 * b.mass * b.r * b.r
    : (b.mass * (b.w * b.w + b.h * b.h)) / 12;
  b.invInertia = b.isStatic ? 0 : 1 / inertia;
  return b;
}

export function makePin(a, b, ax, ay, bx, by, breakForce) {
  const dx = (b.x + bx) - (a.x + ax);
  const dy = (b.y + by) - (a.y + ay);
  return {
    a, b, ax, ay, bx, by,
    rest: Math.hypot(dx, dy),
    breakForce: breakForce || 9000,
    load: 0,
    broken: false,
  };
}

export function createWorld(width, height) {
  return {
    width,
    height,
    bodies: [],
    pins: [],
    particles: [],
    stepCount: 0,
    impacts: [], // {x, y, strength} filled each step for sound/effects
  };
}

export function addBody(world, body) {
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  const i = world.bodies.indexOf(body);
  if (i >= 0) world.bodies.splice(i, 1);
  world.pins = world.pins.filter((p) => p.a !== body && p.b !== body);
}

export function addParticles(world, x, y, count, color, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (speed || 160) * (0.3 + Math.random() * 0.7);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 60,
      life: 0.5 + Math.random() * 0.5,
      age: 0,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

export function explode(world, x, y, radius, power) {
  for (const b of world.bodies) {
    if (b.isStatic) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < radius) {
      const f = (1 - d / radius) * power;
      b.vx += (dx / d) * f;
      b.vy += (dy / d) * f - f * 0.35;
      b.angVel += (Math.random() - 0.5) * 6;
    }
  }
  addParticles(world, x, y, 42, '#ff9a3c', 420);
  addParticles(world, x, y, 26, '#ffd23c', 300);
  addParticles(world, x, y, 18, '#8a8f98', 180);
  world.impacts.push({ x, y, strength: 1 });
}

// ---- collision helpers ----

function boxCorners(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const hw = b.w / 2;
  const hh = b.h / 2;
  return [
    { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
    { x: b.x + (hw * c - -hh * s), y: b.y + (hw * s + -hh * c) },
    { x: b.x + (hw * c - hh * s), y: b.y + (hw * s + hh * c) },
    { x: b.x + (-hw * c - hh * s), y: b.y + (-hw * s + hh * c) },
  ];
}

function projectBox(b, ax, ay) {
  const corners = boxCorners(b);
  let min = Infinity;
  let max = -Infinity;
  for (const p of corners) {
    const d = p.x * ax + p.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function circleBoxContact(circle, box) {
  // Circle centre in the box's local frame.
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const cx = Math.max(-box.w / 2, Math.min(box.w / 2, lx));
  const cy = Math.max(-box.h / 2, Math.min(box.h / 2, ly));
  const qx = lx - cx;
  const qy = ly - cy;
  const d2 = qx * qx + qy * qy;
  if (d2 >= circle.r * circle.r) return null;
  let nx;
  let ny;
  let depth;
  if (d2 > 0.0001) {
    const d = Math.sqrt(d2);
    depth = circle.r - d;
    // Local normal points from box toward circle; rotate back to world.
    const cc = Math.cos(box.angle);
    const ss = Math.sin(box.angle);
    nx = (qx / d) * cc - (qy / d) * ss;
    ny = (qx / d) * ss + (qy / d) * cc;
  } else {
    // Centre inside the box: push out along the smallest penetration axis.
    const px = box.w / 2 - Math.abs(lx);
    const py = box.h / 2 - Math.abs(ly);
    const cc = Math.cos(box.angle);
    const ss = Math.sin(box.angle);
    if (px < py) {
      depth = circle.r + px;
      const sign = lx >= 0 ? 1 : -1;
      nx = sign * cc;
      ny = sign * ss;
    } else {
      depth = circle.r + py;
      const sign = ly >= 0 ? 1 : -1;
      nx = -sign * ss;
      ny = sign * cc;
    }
  }
  // Contact point: on the circle's edge toward the box.
  return { nx, ny, depth, px: circle.x - nx * circle.r, py: circle.y - ny * circle.r };
}

function boxBoxContact(a, b) {
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle);
    const s = Math.sin(body.angle);
    axes.push({ x: c, y: s });
    axes.push({ x: -s, y: c });
  }
  let bestOverlap = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const pa = projectBox(a, axis.x, axis.y);
    const pb = projectBox(b, axis.x, axis.y);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < bestOverlap) {
      bestOverlap = overlap;
      bestAxis = axis;
    }
  }
  // Normal points from a toward b.
  let nx = bestAxis.x;
  let ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  // Contact point: average of the deepest vertices of each box along the normal.
  let px = 0;
  let py = 0;
  let count = 0;
  for (const body of [a, b]) {
    for (const corner of boxCorners(body)) {
      const rel = (corner.x - (body === a ? b.x : a.x)) * nx + (corner.y - (body === a ? b.y : a.y)) * ny;
      if (rel < 0) {
        px += corner.x;
        py += corner.y;
        count++;
      }
    }
  }
  if (count === 0) {
    px = (a.x + b.x) / 2;
    py = (a.y + b.y) / 2;
  } else {
    px /= count;
    py /= count;
  }
  return { nx, ny, depth: bestOverlap, px, py };
}

function findContact(a, b) {
  if (a.kind === 'circle' && b.kind === 'circle') {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const sum = a.r + b.r;
    if (d >= sum || d === 0) return null;
    return {
      nx: dx / d, ny: dy / d, depth: sum - d,
      px: a.x + (dx / d) * a.r, py: a.y + (dy / d) * a.r,
    };
  }
  if (a.kind === 'circle' && b.kind === 'box') {
    const c = circleBoxContact(a, b);
    if (!c) return null;
    return { nx: -c.nx, ny: -c.ny, depth: c.depth, px: c.px, py: c.py };
  }
  if (a.kind === 'box' && b.kind === 'circle') {
    return circleBoxContact(b, a);
  }
  return boxBoxContact(a, b);
}

function resolveContact(a, b, contact) {
  const { nx, ny, depth, px, py } = contact;
  const r1x = px - a.x;
  const r1y = py - a.y;
  const r2x = px - b.x;
  const r2y = py - b.y;
  const rvx = (b.vx - b.angVel * r2y) - (a.vx - a.angVel * r1y);
  const rvy = (b.vy + b.angVel * r2x) - (a.vy + a.angVel * r1x);
  const vn = rvx * nx + rvy * ny;
  const invMassSum = a.invMass + b.invMass
    + a.invInertia * (r1x * ny - r1y * nx) ** 2
    + b.invInertia * (r2x * ny - r2y * nx) ** 2;
  if (invMassSum === 0) return;
  // Normal impulse (restitution only when closing fast enough).
  if (vn < 0) {
    const rest = vn < -120 ? Math.max(a.restitution, b.restitution) : 0;
    const jn = (-(1 + rest) * vn) / invMassSum;
    const ix = jn * nx;
    const iy = jn * ny;
    a.vx -= ix * a.invMass;
    a.vy -= iy * a.invMass;
    a.angVel -= a.invInertia * (r1x * iy - r1y * ix);
    b.vx += ix * b.invMass;
    b.vy += iy * b.invMass;
    b.angVel += b.invInertia * (r2x * iy - r2y * ix);
    if (-vn > 260) {
      // Hard hit: dust + a sound cue for the game layer.
      const world = resolveContact.world;
      if (world) world.impacts.push({ x: px, y: py, strength: Math.min(1, -vn / 900) });
    }
    // Friction (Coulomb, clamped).
    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    const jt = Math.max(-mu * jn, Math.min(mu * jn, -vt / invMassSum));
    const fx = jt * tx;
    const fy = jt * ty;
    a.vx -= fx * a.invMass;
    a.vy -= fy * a.invMass;
    a.angVel -= a.invInertia * (r1x * fy - r1y * fx);
    b.vx += fx * b.invMass;
    b.vy += fy * b.invMass;
    b.angVel += b.invInertia * (r2x * fy - r2y * fx);
  }
  // Positional correction (split by inverse mass, small slop).
  const percent = 0.8;
  const slop = 0.5;
  const correction = (Math.max(depth - slop, 0) / (a.invMass + b.invMass)) * percent;
  if (a.invMass + b.invMass > 0) {
    a.x -= nx * correction * a.invMass;
    a.y -= ny * correction * a.invMass;
    b.x += nx * correction * b.invMass;
    b.y += ny * correction * b.invMass;
  }
}

function solvePin(pin) {
  if (pin.broken) return;
  const { a, b } = pin;
  const cA = Math.cos(a.angle);
  const sA = Math.sin(a.angle);
  const cB = Math.cos(b.angle);
  const sB = Math.sin(b.angle);
  const ax = a.x + pin.ax * cA - pin.ay * sA;
  const ay = a.y + pin.ax * sA + pin.ay * cA;
  const bx = b.x + pin.bx * cB - pin.by * sB;
  const by = b.y + pin.bx * sB + pin.by * cB;
  let dx = bx - ax;
  let dy = by - ay;
  const dist = Math.hypot(dx, dy) || 0.0001;
  dx /= dist;
  dy /= dist;
  const err = dist - pin.rest;
  pin.load = Math.abs(err) * 60 + Math.abs((b.vx - a.vx) * dx + (b.vy - a.vy) * dy);
  const invSum = a.invMass + b.invMass;
  if (invSum === 0) return;
  const corr = (err / invSum) * 0.5;
  a.x += dx * corr * a.invMass;
  a.y += dy * corr * a.invMass;
  b.x -= dx * corr * b.invMass;
  b.y -= dy * corr * b.invMass;
  if (pin.load > pin.breakForce) {
    pin.broken = true;
  }
}

export function stepWorld(world, dt) {
  world.stepCount++;
  world.impacts = [];
  resolveContact.world = world;
  const bodies = world.bodies;
  for (const b of bodies) {
    if (b.isStatic) continue;
    b.vy += GRAVITY * dt;
    // Mild air drag so things settle instead of sliding forever.
    b.vx *= 0.999;
    b.angVel *= 0.995;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.angVel * dt;
    // Keep bodies inside the world; the floor is a body too, walls are soft.
    if (b.x < -400) { b.x = -400; b.vx = Math.abs(b.vx) * 0.4; }
    if (b.x > world.width + 400) { b.x = world.width + 400; b.vx = -Math.abs(b.vx) * 0.4; }
    if (b.y > world.height + 600) {
      b.y = world.height + 600;
      b.vy = 0;
      b.vx *= 0.9;
      b.angVel *= 0.9;
    }
  }
  // Joints first, then contacts, a few iterations each.
  for (let iter = 0; iter < 4; iter++) {
    for (const pin of world.pins) solvePin(pin);
  }
  world.pins = world.pins.filter((p) => !p.broken);
  for (let iter = 0; iter < 3; iter++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        if (a.invMass === 0 && b.invMass === 0) continue;
        const contact = findContact(a, b);
        if (contact) resolveContact(a, b, contact);
      }
    }
  }
  for (const p of world.particles) {
    p.age += dt;
    p.vy += GRAVITY * 0.35 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
}

export function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.isStatic) continue;
    if (b.kind === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.r) return b;
    } else {
      const c = Math.cos(-b.angle);
      const s = Math.sin(-b.angle);
      const lx = (x - b.x) * c - (y - b.y) * s;
      const ly = (x - b.x) * s + (y - b.y) * c;
      if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return b;
    }
  }
  return null;
}

export function clearDynamic(world) {
  world.bodies = world.bodies.filter((b) => b.isStatic);
  world.pins = [];
  world.particles = [];
}
