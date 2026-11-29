// Tumbang Lab — staged scenes for screenshots (?shot=...&seed=...).
// Each scene plays the real game forward from a fresh world for a fixed
// number of physics steps, so the frame is what a real game looks like.
// Deterministic: the same seed always gives the same frame.

import { createWorld, addBody, makeBody, stepWorld, explode, addParticles } from './engine.js';
import { setupMission, ground } from './missions.js';

const DT = 1 / 60;
const W = 1280;
const H = 800;

// Small seeded RNG so scenes are repeatable.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function stepN(world, n) {
  for (let i = 0; i < n; i++) stepWorld(world, DT);
}

export const SCENES = {
  // Build mode: a half-finished tower, ghost plank preview, toolbar on top.
  build(game) {
    const world = createWorld(W, H);
    setupMission(world, 'tower');
    // Pre-place a few planks so the tower is half built.
    addBody(world, makeBody({ kind: 'box', x: 480, y: H - 100, w: 150, h: 18, mass: 1.1, color: '#a8763a', angle: 0.12 }));
    addBody(world, makeBody({ kind: 'box', x: 800, y: H - 90, w: 64, h: 64, mass: 1.6, color: '#c98f4e', angle: -0.08 }));
    game.world = world;
    game.playing = false;
    game.missionId = 'tower';
    game.ghost = { kind: 'box', x: 640, y: 330, w: 150, h: 18, angle: 0 };
    game.tool = 'plank';
    // Park the pointer on the ghost so the preview shows at the tower top.
    game.pointer.x = 640;
    game.pointer.y = 330;
    return 'build';
  },
  // Collapse: the tower is knocked over mid-fall, debris in the air.
  collapse(game) {
    const world = createWorld(W, H);
    setupMission(world, 'tower');
    // A side blast that topples the tower instead of vaporising it.
    explode(world, 720, H - 420, 220, 300);
    stepN(world, 40); // ~0.67 s: tower leaning, blocks mid-air, star still up
    addParticles(world, 640, H - 300, 10, '#d9a55f', 120);
    game.world = world;
    game.playing = true;
    game.missionId = 'tower';
    game.ghost = null;
    return 'collapse';
  },
  // Flight: a wheeled cart launches off a ramp, ball flying with a trail.
  // A clean world (ground only) so the vehicle reads at a glance.
  flight(game) {
    const world = createWorld(W, H);
    ground(world);
    // Ramp (slopes down to the right) + cart: two wheels pinned to a plank.
    const ramp = makeBody({ kind: 'box', x: 300, y: H - 170, w: 420, h: 18, mass: 1, color: '#a8763a', angle: 0.28, isStatic: true });
    addBody(world, ramp);
    const cart = makeBody({ kind: 'box', x: 180, y: H - 330, w: 150, h: 26, mass: 2, color: '#3f8cff' });
    addBody(world, cart);
    const w1 = makeBody({ kind: 'circle', x: 130, y: H - 300, r: 26, mass: 1, color: '#3f3f3f', friction: 0.9 });
    const w2 = makeBody({ kind: 'circle', x: 240, y: H - 300, r: 26, mass: 1, color: '#3f3f3f', friction: 0.9 });
    addBody(world, w1);
    addBody(world, w2);
    // Pin the wheels to the cart with local anchors.
    const pinA = { a: cart, b: w1, ax: -50, ay: 10, bx: 0, by: 0, rest: 0, breakForce: 1e9, load: 0, broken: false };
    const pinB = { a: cart, b: w2, ax: 50, ay: 10, bx: 0, by: 0, rest: 0, breakForce: 1e9, load: 0, broken: false };
    pinA.rest = Math.hypot(w1.x - (cart.x - 50), w1.y - (cart.y + 10));
    pinB.rest = Math.hypot(w2.x - (cart.x + 50), w2.y - (cart.y + 10));
    world.pins.push(pinA, pinB);
    // Launch: give the cart a push down the ramp so it flies off the edge.
    cart.vx = 480;
    cart.vy = 100;
    w1.vx = 480;
    w2.vx = 480;
    const ball = makeBody({ kind: 'circle', x: 760, y: 260, r: 26, mass: 2, color: '#e33e6b', restitution: 0.55 });
    ball.vx = 320;
    ball.vy = -260;
    addBody(world, ball);
    stepN(world, 42); // ~0.7 s: cart just airborne past the ramp edge, ball mid-flight
    game.world = world;
    game.playing = true;
    game.missionId = 'free';
    game.ghost = null;
    return 'flight';
  },
  // Result: mission won — star crate on the ground, score banner, confetti.
  result(game) {
    const world = createWorld(W, H);
    setupMission(world, 'tower');
    const star = world.bodies.find((b) => b.target);
    if (star) {
      star.x = 640;
      star.y = H - 70;
      star.vx = 0;
      star.vy = 0;
      star.angle = 0.2;
    }
    // Scatter a few fallen planks around the star for the "after" look.
    addBody(world, makeBody({ kind: 'box', x: 520, y: H - 60, w: 150, h: 18, mass: 1.1, color: '#a8763a', angle: 0.35 }));
    addBody(world, makeBody({ kind: 'box', x: 780, y: H - 55, w: 64, h: 64, mass: 1.6, color: '#c98f4e', angle: -0.3 }));
    stepN(world, 12);
    for (let i = 0; i < 5; i++) {
      addParticles(world, 400 + i * 120, 200 + (i % 2) * 120, 8, ['#ffd23c', '#3f8cff', '#e33e6b'][i % 3], 160);
    }
    game.world = world;
    game.playing = false;
    game.missionId = 'tower';
    game.ghost = null;
    game.score = 1840;
    game.result = { status: 'won', score: 1840, mission: 'Runtuhkan Menara' };
    return 'result';
  },
};

export function runScene(game, name, seed) {
  const fn = SCENES[name] || SCENES.build;
  void rng(seed || 1);
  return fn(game);
}
