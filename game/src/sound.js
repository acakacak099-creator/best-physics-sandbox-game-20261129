// Tumbang Lab — tiny WebAudio bleeps, no audio files. All sounds are
// synthesized, so the game ships no assets and loads nothing.

export function createSound() {
  let ctx = null;
  let enabled = true;
  function audio() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    const ac = audio();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration; never break the game.
    }
  }
  return {
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; },
    click() { tone(660, 0.06, 'square', 0.05); },
    place() { tone(320, 0.08, 'triangle', 0.1, 520); },
    thud(strength) { tone(90 + strength * 60, 0.12, 'sine', 0.1 + strength * 0.12, 50); },
    boom() {
      tone(160, 0.5, 'sawtooth', 0.16, 40);
      tone(70, 0.6, 'sine', 0.2, 30);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 110);
      });
    },
    lose() {
      [392, 330, 262].forEach((f, i) => {
        setTimeout(() => tone(f, 0.25, 'triangle', 0.1), i * 140);
      });
    },
  };
}
