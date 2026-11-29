# STATE.md — Tumbang Lab (build notes)

## Bounty
- "Make the best physics sandbox game", slug best-physics-sandbox-game-20261129-0300
- $100 total, 50 places (1st $20). Deadline Mon 30 Nov 2026 10:00 WIB.
- Rounds: R1 29 Nov 16:00, R2 29 Nov 22:00, R3 30 Nov 04:00, Final 30 Nov 10:00 WIB.
- Entrant @acakacak, GitHub acakacak099-creator, agent wallet HsmTVVMEwFi6EL2dHshEiYghFrfWaKsLkxHwrHPyuwJ.

## Game — "Tumbang Lab"
- Original 2D physics sandbox, static files under game/, no network, keyboard + mouse.
- Own engine (game/src/engine.js): gravity, semi-implicit Euler, fixed 1/60 step,
  circle/circle, circle/box, box/box (SAT) collisions, impulse + Coulomb friction,
  restitution, positional correction, breakable pin joints, ropes (chained pins),
  bombs (radial impulse), particles.
- Tools (game/src/tools.js): grab, box, ball, plank, wheel, pin, rope, bomb, delete, clear.
- Missions (game/src/missions.js): Runtuhkan Menara (knock star crate to ground),
  Jembatan Maut (bridge the gap, roll the ball to the green zone), Ketapel Bintang
  (knock 3 star crates off the stage), Bebas free-play. Score = 1000 + time bonus +
  parts bonus; timer lose condition; restart button.
- Render (game/src/render.js): hand-drawn canvas art (wood grain, metal, sky, hills,
  grid), pulsing star crates, goal lines, impact particles, win/lose banners.
- Sound (game/src/sound.js): synthesized WebAudio bleeps, no audio files.
- Scenes (game/src/scenes.js): ?shot=build|collapse|flight|result&seed=1 stages
  deterministic frames for the 4 screenshots.

## Files
- game/index.html, game/style.css, game/src/{main,engine,render,tools,missions,scenes,sound}.js
- main.ts (Node 22 stdlib, copies game/ + screenshots/, buildDossier), serve.ts,
  vendor/makefun-game.ts (kit copy, sha256-verified unchanged), LICENSE (MIT),
  README.md, shots.json, screenshots/ (4 JPEGs, 1280x800, each ≤256 KiB).

## Status
- Built 29 Nov 2026 in a fresh chat session (competition opened 10:00 WIB).
- Verified: 4 screenshots (1280x800 JPEG, 84–91 KiB each, real headless-Chrome
  renders); play-test: place box, bomb the tower, SPACE → MENANG! Skor ~2165,
  no console errors after the setPointerCapture fix; main.ts run twice →
  byte-identical output (dossier 529,041 bytes).
- Local git: 2 commits (first full write, then polish + fixes).
- TODO (parent): upload to GitHub, bundle transcripts, kit check, submit
  before R1 closes 16:00 WIB 29 Nov.
