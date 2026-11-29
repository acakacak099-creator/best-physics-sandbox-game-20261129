// Tumbang Lab — missions: three build-and-break challenges plus free play.
// Each mission defines its static arena, its starting parts, its win test
// and its hint text. The game layer calls setup(mission) then update().

import { makeBody, addBody, addParticles } from './engine.js';

export const MISSIONS = [
  {
    id: 'tower',
    name: 'Runtuhkan Menara',
    short: 'Menara',
    hint: 'Tembak atau dorong peti bintang sampai menyentuh tanah. Kamu punya 3 bom dan balok bebas.',
    timeLimit: 90,
    buildHint: 'Letakkan balok, lalu tekan SPASI untuk bermain.',
  },
  {
    id: 'bridge',
    name: 'Jembatan Maut',
    short: 'Jembatan',
    hint: 'Bangun jembatan dari papan melewati jurang. Bola harus sampai ke zona hijau.',
    timeLimit: 120,
    buildHint: 'Sambung papan dengan pin. Pin merah = hampir putus!',
  },
  {
    id: 'targets',
    name: 'Ketapel Bintang',
    short: 'Ketapel',
    hint: 'Jatuhkan ketiga peti bintang dari panggung sebelum waktu habis.',
    timeLimit: 75,
    buildHint: 'Luncurkan bola berat dari kiri, atau ledakkan dengan bom.',
  },
  {
    id: 'free',
    name: 'Bebas — Sandbox',
    short: 'Bebas',
    hint: 'Tanpa batas waktu, tanpa skor. Bangun apa saja, lalu runtuhkan.',
    timeLimit: 0,
    buildHint: 'Pilih alat di toolbar, klik untuk meletakkan bagian.',
  },
];

const W = 1280;
const H = 800;

export function ground(world) {
  addBody(world, makeBody({
    kind: 'box', x: W / 2, y: H - 20, w: W + 80, h: 40,
    isStatic: true, color: '#8a6b45', label: 'ground',
  }));
}

function platform(world, x, y, w) {
  return addBody(world, makeBody({
    kind: 'box', x, y, w, h: 22,
    isStatic: true, color: '#7d8a99', material: 'metal',
  }));
}

function starCrate(world, x, y, size) {
  return addBody(world, makeBody({
    kind: 'box', x, y, w: size, h: size, mass: 1.4,
    color: '#e8a13c', target: true, label: 'star',
  }));
}

export function setupMission(world, missionId) {
  ground(world);
  if (missionId === 'tower') {
    // A tall tower of crates and planks with a star crate on top.
    const cx = 640;
    let y = H - 40;
    for (let floor = 0; floor < 4; floor++) {
      const size = 58 - floor * 4;
      addBody(world, makeBody({ kind: 'box', x: cx - 32, y: y - size / 2, w: size, h: size, mass: 1.6, color: '#c98f4e' }));
      addBody(world, makeBody({ kind: 'box', x: cx + 32, y: y - size / 2, w: size, h: size, mass: 1.6, color: '#b97e3f' }));
      y -= size;
      addBody(world, makeBody({ kind: 'box', x: cx, y: y - 9, w: 150, h: 18, mass: 1.2, color: '#a8763a' }));
      y -= 18;
    }
    starCrate(world, cx, y - 28, 56);
    // A few loose balls to the left for the player to throw.
    addBody(world, makeBody({ kind: 'circle', x: 180, y: H - 80, r: 26, mass: 2.2, color: '#3f8cff', restitution: 0.4 }));
    addBody(world, makeBody({ kind: 'circle', x: 260, y: H - 70, r: 20, mass: 1.6, color: '#e33e6b', restitution: 0.5 }));
    return { goalLine: null };
  }
  if (missionId === 'bridge') {
    // Two cliffs with a gap; a ball waits on the left, a goal zone on the right.
    addBody(world, makeBody({ kind: 'box', x: 200, y: H - 120, w: 400, h: 200, isStatic: true, color: '#8a6b45', label: 'ground' }));
    addBody(world, makeBody({ kind: 'box', x: 1080, y: H - 120, w: 400, h: 200, isStatic: true, color: '#8a6b45', label: 'ground' }));
    addBody(world, makeBody({ kind: 'box', x: 1080, y: H - 240, w: 180, h: 14, isStatic: true, color: '#3f9e4d', label: 'goal' }));
    addBody(world, makeBody({ kind: 'circle', x: 150, y: H - 260, r: 24, mass: 2, color: '#3f8cff', restitution: 0.3 }));
    // Starter planks the player can pin together.
    for (let i = 0; i < 3; i++) {
      addBody(world, makeBody({ kind: 'box', x: 120 + i * 90, y: H - 300 - i * 6, w: 110, h: 16, mass: 0.9, color: '#c98f4e', angle: 0.06 * i }));
    }
    return { goalLine: { x0: 990, x1: 1170, y: H - 262, text: 'ZONA TUJUAN' } };
  }
  if (missionId === 'targets') {
    // A platform on the right with three star crates; a heavy ball on the left.
    platform(world, 900, H - 190, 420);
    addBody(world, makeBody({ kind: 'box', x: 790, y: H - 60, w: 60, h: 80, isStatic: true, color: '#7d8a99', material: 'metal' }));
    addBody(world, makeBody({ kind: 'box', x: 1010, y: H - 60, w: 60, h: 80, isStatic: true, color: '#7d8a99', material: 'metal' }));
    starCrate(world, 830, H - 248, 52);
    starCrate(world, 900, H - 248, 52);
    starCrate(world, 970, H - 248, 52);
    addBody(world, makeBody({ kind: 'box', x: 900, y: H - 305, w: 200, h: 16, mass: 1, color: '#a8763a' }));
    addBody(world, makeBody({ kind: 'circle', x: 150, y: H - 90, r: 34, mass: 4, color: '#3f3f3f', restitution: 0.25 }));
    addBody(world, makeBody({ kind: 'circle', x: 240, y: H - 70, r: 22, mass: 2, color: '#e33e6b', restitution: 0.5 }));
    return { goalLine: null };
  }
  // Free play: a starter tower, a ramp and a few toys.
  platform(world, 240, H - 260, 260);
  addBody(world, makeBody({ kind: 'box', x: 200, y: H - 310, w: 56, h: 56, mass: 1.4, color: '#c98f4e' }));
  addBody(world, makeBody({ kind: 'box', x: 268, y: H - 310, w: 56, h: 56, mass: 1.4, color: '#b97e3f' }));
  addBody(world, makeBody({ kind: 'box', x: 234, y: H - 366, w: 130, h: 18, mass: 1.1, color: '#a8763a' }));
  starCrate(world, 234, H - 402, 50);
  addBody(world, makeBody({ kind: 'box', x: 980, y: H - 130, w: 240, h: 18, mass: 1, color: '#a8763a', angle: -0.35 }));
  addBody(world, makeBody({ kind: 'circle', x: 1120, y: H - 220, r: 24, mass: 2, color: '#3f8cff', restitution: 0.45 }));
  return { goalLine: null };
}

// ---- win / lose tests ----

export function missionStatus(world, missionId, state) {
  if (missionId === 'free') return 'playing';
  const targets = world.bodies.filter((b) => b.target);
  if (missionId === 'tower') {
    if (targets.length === 0) return 'won';
    const star = targets[0];
    if (star.y > H - 90) {
      addParticles(world, star.x, star.y, 24, '#ffd23c', 240);
      return 'won';
    }
    return 'playing';
  }
  if (missionId === 'bridge') {
    const ball = world.bodies.find((b) => b.kind === 'circle' && b.color === '#3f8cff');
    if (ball && ball.x > 990 && ball.x < 1170 && ball.y > H - 300 && ball.y < H - 200) {
      addParticles(world, ball.x, ball.y, 30, '#3f9e4d', 260);
      return 'won';
    }
    if (ball && ball.y > H + 100) return 'lost'; // fell into the gap
    return 'playing';
  }
  if (missionId === 'targets') {
    if (targets.every((t) => t.y > H - 120 || t.x < 700 || t.x > 1120)) return 'won';
    return 'playing';
  }
  return 'playing';
}

export function scoreFor(missionId, state) {
  const base = 1000;
  const timeBonus = state.timeLeft ? Math.round(state.timeLeft) * 10 : 0;
  const partsBonus = Math.max(0, 20 - state.partsUsed) * 15;
  return base + timeBonus + partsBonus;
}
