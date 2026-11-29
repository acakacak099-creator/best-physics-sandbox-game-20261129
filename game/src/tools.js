// Tumbang Lab — build tools: what the toolbar spawns and how the mouse
// places, drags, rotates and deletes parts. One tool active at a time.

import { makeBody, addBody, removeBody, makePin, explode, bodyAt, addParticles } from './engine.js';

export const TOOLS = [
  { id: 'grab', name: 'Pindah', key: '1', icon: '✋', tip: 'Seret bagian (saat bermain)' },
  { id: 'box', name: 'Balok', key: '2', icon: '▦', tip: 'Klik untuk meletakkan balok kayu' },
  { id: 'ball', name: 'Bola', key: '3', icon: '●', tip: 'Klik untuk meletakkan bola' },
  { id: 'plank', name: 'Papan', key: '4', icon: '▬', tip: 'Klik untuk meletakkan papan panjang' },
  { id: 'wheel', name: 'Roda', key: '5', icon: '◉', tip: 'Roda besar, bagus untuk kendaraan' },
  { id: 'pin', name: 'Pin', key: '6', icon: '⚓', tip: 'Klik dua bagian untuk menyambungnya' },
  { id: 'rope', name: 'Tali', key: '7', icon: '〰', tip: 'Klik dua titik untuk menggantung tali' },
  { id: 'bomb', name: 'Bom', key: '8', icon: '💣', tip: 'Klik untuk meledakkan area' },
  { id: 'delete', name: 'Hapus', key: '9', icon: '✕', tip: 'Klik bagian untuk menghapusnya' },
];

const PALETTE = ['#c98f4e', '#b97e3f', '#a8763a', '#8a5f2c'];

export function spawnForTool(toolId, x, y, angle) {
  switch (toolId) {
    case 'box':
      return makeBody({ kind: 'box', x, y, w: 64, h: 64, mass: 1.6, color: PALETTE[Math.floor(Math.random() * PALETTE.length)], angle });
    case 'ball':
      return makeBody({ kind: 'circle', x, y, r: 24, mass: 1.8, color: '#e33e6b', restitution: 0.55, friction: 0.4 });
    case 'plank':
      return makeBody({ kind: 'box', x, y, w: 150, h: 18, mass: 1.1, color: '#a8763a', angle });
    case 'wheel':
      return makeBody({ kind: 'circle', x, y, r: 34, mass: 2.4, color: '#3f3f3f', restitution: 0.2, friction: 0.9 });
    default:
      return null;
  }
}

export function ghostForTool(toolId, x, y, angle) {
  const body = spawnForTool(toolId, x, y, angle);
  if (!body) return null;
  return { kind: body.kind, x, y, w: body.w, h: body.h, r: body.r, angle };
}

// A drag session: either moving a body (grab) or aiming a pin/rope.
export function createPointer() {
  return {
    down: false,
    x: 0,
    y: 0,
    dragBody: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    pinFrom: null, // {body, x, y} local anchor of first pin click
    ropeFrom: null, // {x, y} world point of first rope click
    lastX: 0,
    lastY: 0,
  };
}

export function pointerDown(game, x, y) {
  const p = game.pointer;
  p.down = true;
  p.x = x;
  p.y = y;
  p.lastX = x;
  p.lastY = y;
  const tool = game.tool;
  if (tool === 'bomb') {
    explode(game.world, x, y, 190, 900);
    game.sound.boom();
    game.partsUsed += 1;
    return;
  }
  if (tool === 'delete') {
    const body = bodyAt(game.world, x, y);
    if (body) {
      addParticles(game.world, body.x, body.y, 14, '#8a8f98', 140);
      removeBody(game.world, body);
    }
    return;
  }
  if (tool === 'pin') {
    const body = bodyAt(game.world, x, y);
    if (!body) return;
    const local = toLocal(body, x, y);
    if (!p.pinFrom) {
      p.pinFrom = { body, x: local.x, y: local.y };
    } else {
      const from = p.pinFrom;
      p.pinFrom = null;
      if (from.body === body) return;
      game.world.pins.push(makePin(from.body, body, from.x, from.y, local.x, local.y, 9000));
      game.sound.click();
      game.partsUsed += 1;
    }
    return;
  }
  if (tool === 'rope') {
    if (!p.ropeFrom) {
      p.ropeFrom = { x, y };
    } else {
      const from = p.ropeFrom;
      p.ropeFrom = null;
      buildRope(game.world, from.x, from.y, x, y);
      game.partsUsed += 1;
    }
    return;
  }
  if (tool === 'grab' || game.playing) {
    const body = bodyAt(game.world, x, y);
    if (body) {
      p.dragBody = body;
      p.dragOffsetX = body.x - x;
      p.dragOffsetY = body.y - y;
      body.vx = 0;
      body.vy = 0;
    }
    return;
  }
  // Spawn tools (box, ball, plank, wheel): place immediately on click.
  const body = spawnForTool(tool, x, y, game.ghostAngle);
  if (body) {
    addBody(game.world, body);
    addParticles(game.world, x, y, 6, '#ffffff', 80);
    game.sound.place();
    game.partsUsed += 1;
  }
}

export function pointerMove(game, x, y) {
  const p = game.pointer;
  p.x = x;
  p.y = y;
  if (p.dragBody) {
    const b = p.dragBody;
    const tx = x + p.dragOffsetX;
    const ty = y + p.dragOffsetY;
    // Spring-drag: velocity toward the pointer, so throws feel natural.
    b.vx = (tx - b.x) * 14;
    b.vy = (ty - b.y) * 14;
    b.angVel *= 0.9;
    p.lastX = x;
    p.lastY = y;
  }
}

export function pointerUp(game) {
  const p = game.pointer;
  p.down = false;
  p.dragBody = null;
}

function toLocal(body, x, y) {
  const c = Math.cos(-body.angle);
  const s = Math.sin(-body.angle);
  const dx = x - body.x;
  const dy = y - body.y;
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

function buildRope(world, x0, y0, x1, y1) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const segments = Math.max(2, Math.min(9, Math.round(dist / 34)));
  let prev = null;
  let prevAnchor = { x: 0, y: 0 };
  // Anchor the first link to a static point by pinning to the ground body.
  const ground = world.bodies.find((b) => b.isStatic && b.label === 'ground');
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    if (i === 0) {
      if (ground) {
        prev = ground;
        prevAnchor = { x: x - ground.x, y: y - ground.y };
      }
      continue;
    }
    const link = makeBody({ kind: 'circle', x, y, r: 7, mass: 0.25, color: '#5b4636', friction: 0.6 });
    addBody(world, link);
    if (prev) {
      world.pins.push(makePin(prev, link, prevAnchor.x, prevAnchor.y, 0, 0, 4000));
    }
    prev = link;
    prevAnchor = { x: 0, y: 0 };
  }
}
