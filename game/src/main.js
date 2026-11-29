// Tumbang Lab — bootstrap, game loop, HUD and input wiring.
// A 2D physics sandbox: build with the toolbar, press SPACE to play,
// knock the star crates down to win missions. Keyboard + mouse.

import { createWorld, stepWorld, clearDynamic } from './engine.js';
import { MISSIONS, setupMission, missionStatus, scoreFor } from './missions.js';
import { TOOLS, createPointer, pointerDown, pointerMove, pointerUp, ghostForTool } from './tools.js';
import { drawWorld, drawGhost, drawBanner } from './render.js';
import { createSound } from './sound.js';
import { runScene } from './scenes.js';

const W = 1280;
const H = 800;
const DT = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Scale the 1280x800 world to the window while keeping aspect.
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  view.scale = scale;
  view.ox = (window.innerWidth - W * scale) / 2;
  view.oy = (window.innerHeight - H * scale) / 2;
}

const view = { w: W, h: H, scale: 1, ox: 0, oy: 0, goalLine: null };

const game = {
  world: null,
  missionId: 'tower',
  missionIndex: 0,
  playing: false,
  paused: false,
  tool: 'box',
  ghostAngle: 0,
  ghost: null,
  pointer: createPointer(),
  sound: createSound(),
  timeLeft: 0,
  time: 0,
  partsUsed: 0,
  bombsLeft: 3,
  result: null, // {status: 'won'|'lost', score, mission}
  score: 0,
  shotMode: null,
};

function setMission(index, keepScore) {
  game.missionIndex = index;
  game.missionId = MISSIONS[index].id;
  game.world = createWorld(W, H);
  view.goalLine = setupMission(game.world, game.missionId).goalLine;
  game.playing = false;
  game.paused = false;
  game.timeLeft = MISSIONS[index].timeLimit;
  game.time = 0;
  game.partsUsed = 0;
  game.bombsLeft = 3;
  game.result = null;
  if (!keepScore) game.score = 0;
  document.getElementById('mission-name').textContent = MISSIONS[index].name;
  const hintEl = document.getElementById('mission-hint');
  hintEl.textContent = MISSIONS[index].hint;
  hintEl.title = MISSIONS[index].hint;
  document.getElementById('mission-select').value = String(index);
  updateHud();
  announce(`Misi: ${MISSIONS[index].name}. ${MISSIONS[index].hint}`);
}

function updateHud() {
  document.getElementById('hud-score').textContent = `Skor ${game.score}`;
  document.getElementById('hud-time').textContent = game.timeLeft > 0
    ? `Waktu ${Math.ceil(game.timeLeft)} dtk`
    : 'Bebas';
  document.getElementById('hud-parts').textContent = `Bagian ${game.partsUsed} · Bom ${game.bombsLeft}`;
  document.getElementById('mode-label').textContent = game.result
    ? (game.result.status === 'won' ? 'MENANG!' : 'WAKTU HABIS')
    : (game.playing ? (game.paused ? 'JEDA' : 'BERMAIN') : 'MEMBANGUN');
  document.getElementById('play-btn').textContent = game.playing ? '⏸ Jeda' : '▶ Main';
  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === game.tool);
  });
}

function announce(text) {
  statusEl.textContent = text;
}

function setTool(id) {
  game.tool = id;
  game.pointer.pinFrom = null;
  game.pointer.ropeFrom = null;
  updateHud();
}

// ---- toolbar (DOM) ----

function buildToolbar() {
  const bar = document.getElementById('toolbar');
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = tool.id;
    btn.title = `${tool.name} (${tool.key}) — ${tool.tip}`;
    btn.innerHTML = `<span class="tool-icon">${tool.icon}</span><span class="tool-name">${tool.name}</span><span class="tool-key">${tool.key}</span>`;
    btn.addEventListener('click', () => setTool(tool.id));
    bar.appendChild(btn);
  }
  const sep = document.createElement('div');
  sep.className = 'toolbar-sep';
  bar.appendChild(sep);
  const clearBtn = document.createElement('button');
  clearBtn.className = 'tool-btn danger';
  clearBtn.innerHTML = '<span class="tool-icon">🗑</span><span class="tool-name">Bersihkan</span><span class="tool-key">C</span>';
  clearBtn.title = 'Hapus semua bagian dinamis (C)';
  clearBtn.addEventListener('click', () => {
    clearDynamic(game.world);
    game.partsUsed = 0;
    updateHud();
  });
  bar.appendChild(clearBtn);
}

function buildMissionSelect() {
  const sel = document.getElementById('mission-select');
  MISSIONS.forEach((m, i) => {
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = m.name;
    sel.appendChild(opt);
  });
  sel.addEventListener('change', () => setMission(Number(sel.value)));
  document.getElementById('play-btn').addEventListener('click', togglePlay);
  document.getElementById('restart-btn').addEventListener('click', () => setMission(game.missionIndex, true));
  document.getElementById('sound-btn').addEventListener('click', (e) => {
    const on = game.sound.toggle();
    e.currentTarget.textContent = on ? '🔊 Suara' : '🔇 Senyap';
  });
  document.getElementById('help-btn').addEventListener('click', () => {
    document.getElementById('help-overlay').classList.toggle('hidden');
  });
  document.getElementById('help-close').addEventListener('click', () => {
    document.getElementById('help-overlay').classList.add('hidden');
  });
}

function togglePlay() {
  if (game.result) return;
  game.playing = !game.playing;
  game.paused = false;
  updateHud();
  announce(game.playing ? 'Bermain! Fisika jalan.' : 'Mode membangun. Letakkan bagian.');
}

// ---- input ----

function toWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = (clientX - rect.left) / rect.width;
  const y = (clientY - rect.top) / rect.height;
  return { x: x * W, y: y * H };
}

canvas.addEventListener('pointerdown', (e) => {
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // Synthetic or already-released pointers throw; dragging still works
    // while the pointer stays over the canvas.
  }
  const p = toWorld(e.clientX, e.clientY);
  if (game.tool === 'bomb' && game.bombsLeft <= 0) {
    announce('Bom habis! Restart misi untuk isi ulang.');
    return;
  }
  pointerDown(game, p.x, p.y);
  if (game.tool === 'bomb') game.bombsLeft -= 1;
  updateHud();
});
canvas.addEventListener('pointermove', (e) => {
  const p = toWorld(e.clientX, e.clientY);
  pointerMove(game, p.x, p.y);
});
canvas.addEventListener('pointerup', () => pointerUp(game));
canvas.addEventListener('pointerleave', () => pointerUp(game));

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
  const tool = TOOLS.find((t) => t.key === e.key);
  if (tool) {
    setTool(tool.id);
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlay();
  } else if (e.key === 'r' || e.key === 'R') {
    game.ghostAngle += Math.PI / 12;
  } else if (e.key === 'c' || e.key === 'C') {
    clearDynamic(game.world);
    game.partsUsed = 0;
    updateHud();
  } else if (e.key === 'Escape') {
    document.getElementById('help-overlay').classList.add('hidden');
  }
});

window.addEventListener('resize', fitCanvas);

// ---- main loop ----

let last = performance.now();
let acc = 0;
let shotReadyTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min((now - last) / 1000, 0.1);
  last = now;
  const t = now / 1000;
  // Staged screenshot scenes are frozen: their state was already played
  // forward when the scene was built, so the frame stays exactly as staged.
  if (game.playing && !game.paused && !game.result && !game.shotMode) {
    acc += elapsed;
    let steps = 0;
    while (acc >= DT && steps < 5) {
      stepWorld(game.world, DT);
      acc -= DT;
      steps++;
      game.time += DT;
      if (game.timeLeft > 0) {
        game.timeLeft -= DT;
        if (game.timeLeft <= 0) {
          game.timeLeft = 0;
          endMission('lost');
        }
      }
    }
    // Impact sounds, throttled.
    for (const hit of game.world.impacts) {
      if (hit.strength > 0.35) game.sound.thud(hit.strength);
    }
    if (!game.result && !game.shotMode) {
      const status = missionStatus(game.world, game.missionId, game);
      if (status === 'won') endMission('won');
      else if (status === 'lost') endMission('lost');
    }
  }
  // Ghost preview follows the mouse in build mode, spawn tools only.
  const p = game.pointer;
  if (!game.playing && ['box', 'ball', 'plank', 'wheel'].includes(game.tool)) {
    game.ghost = ghostForTool(game.tool, p.x, p.y, game.ghostAngle);
  } else {
    game.ghost = null;
  }
  // Render.
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(view.ox, view.oy);
  ctx.scale(view.scale, view.scale);
  drawWorld(ctx, game.world, view, t);
  drawGhost(ctx, game.ghost, true);
  ctx.restore();
  if (game.result) {
    const title = game.result.status === 'won' ? 'MENANG!' : 'WAKTU HABIS';
    const sub = game.result.status === 'won'
      ? `${game.result.mission} selesai! Skor ${game.result.score}. Tekan Restart untuk misi berikutnya.`
      : `${game.result.mission}: waktu habis. Tekan Restart untuk mencoba lagi.`;
    drawBanner(ctx, window.innerWidth, window.innerHeight, title, sub, game.result.status === 'won' ? '#2b7a3d' : '#b3261e');
  }
  if (game.shotMode) {
    shotReadyTimer += elapsed;
    if (shotReadyTimer > 0.45) window.__shotReady = true;
  }
}

function endMission(status) {
  const mission = MISSIONS[game.missionIndex];
  const score = status === 'won' ? scoreFor(game.missionId, game) : game.score;
  game.result = { status, score, mission: mission.name };
  if (status === 'won') {
    game.score = score;
    game.sound.win();
    announce(`Menang! ${mission.name} selesai. Skor ${score}.`);
  } else {
    game.sound.lose();
    announce(`Waktu habis di misi ${mission.name}. Coba lagi.`);
  }
  updateHud();
}

// ---- boot ----

buildToolbar();
buildMissionSelect();
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1');
if (shot) {
  game.shotMode = shot;
  setMission(game.missionIndex);
  runScene(game, shot, seed);
  // A scene may stage another mission (flight stages free play): sync the UI.
  const staged = MISSIONS.findIndex((m) => m.id === game.missionId);
  if (staged >= 0) {
    game.missionIndex = staged;
    document.getElementById('mission-name').textContent = MISSIONS[staged].name;
    const hintEl = document.getElementById('mission-hint');
    hintEl.textContent = MISSIONS[staged].hint;
    hintEl.title = MISSIONS[staged].hint;
    document.getElementById('mission-select').value = String(staged);
  }
  updateHud();
  window.__shotReady = false;
} else {
  setMission(0);
  window.__shotReady = true;
}

requestAnimationFrame(frame);
