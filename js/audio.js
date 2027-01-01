/* Passa Tempo — sound: every effect and song is synthesized with Web Audio, so there are no audio files to download. */
(function () {
  'use strict';

  let ac = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
  const get = (k, d) => (window.PT ? PT.store.get(k, d) : d);
  const on = { sfx: () => get('sound', true), music: () => get('music', false) };

  function init() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.8;
    // a gentle compressor keeps many overlapping sounds from clipping
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = 0.22; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }
  // Browsers only allow audio after a user gesture.
  const unlock = () => { if (init() && ac.state === 'suspended') ac.resume(); };
  ['pointerdown', 'keydown'].forEach((e) => window.addEventListener(e, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else if (on.sfx() || on.music()) ac.resume();
  });

  /** One oscillator note with an attack/decay envelope and optional pitch slide. */
  function tone(o) {
    const t = ac.currentTime + (o.at || 0);
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.d);
    const v = o.v ?? 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    osc.connect(g).connect(o.bus || sfxBus);
    osc.start(t); osc.stop(t + o.d + 0.02);
  }
  function noise(o) {
    const t = ac.currentTime + (o.at || 0);
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.f || 2000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d);
    const g = ac.createGain();
    g.gain.setValueAtTime(o.v ?? 0.4, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    src.connect(f).connect(g).connect(o.bus || sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + o.d + 0.02);
  }
  const arp = (notes, step, o) => notes.forEach((f, i) => tone({ ...o, f, at: (o.at || 0) + i * step }));

  const SFX = {
    tap: () => tone({ f: 900, d: 0.04, v: 0.12, type: 'triangle' }),
    select: () => tone({ f: 660, to: 880, d: 0.07, v: 0.15, type: 'triangle' }),
    move: () => tone({ f: 300, to: 180, d: 0.06, v: 0.12, type: 'triangle' }),
    place: () => { tone({ f: 180, to: 90, d: 0.09, v: 0.3, type: 'sine' }); noise({ f: 1800, d: 0.04, v: 0.12 }); },
    drop: () => { tone({ f: 120, to: 60, d: 0.12, v: 0.35, type: 'sine' }); noise({ f: 900, d: 0.06, v: 0.2 }); },
    flip: () => noise({ f: 4000, to: 1500, d: 0.06, v: 0.18, filter: 'bandpass' }),
    eat: () => tone({ f: 520, to: 1040, d: 0.08, v: 0.2 }),
    coin: () => { tone({ f: 988, d: 0.07, v: 0.15 }); tone({ f: 1319, d: 0.22, v: 0.15, at: 0.07 }); },
    pop: () => tone({ f: 420, to: 840, d: 0.07, v: 0.2, type: 'triangle' }),
    merge: (lvl = 1) => tone({ f: 220 * Math.pow(2, Math.min(lvl, 11) / 6), to: 440 * Math.pow(2, Math.min(lvl, 11) / 6), d: 0.1, v: 0.2, type: 'triangle' }),
    match: () => arp([660, 990], 0.06, { d: 0.12, v: 0.15, type: 'triangle' }),
    wrong: () => tone({ f: 200, to: 120, d: 0.18, v: 0.2, type: 'sawtooth' }),
    hit: () => { noise({ f: 3000, to: 400, d: 0.08, v: 0.35 }); tone({ f: 160, to: 70, d: 0.08, v: 0.25 }); },
    crit: () => { noise({ f: 5000, to: 500, d: 0.14, v: 0.45 }); tone({ f: 300, to: 60, d: 0.14, v: 0.3, type: 'sawtooth' }); },
    hurt: () => { tone({ f: 330, to: 110, d: 0.18, v: 0.3, type: 'sawtooth' }); noise({ f: 1200, d: 0.1, v: 0.2 }); },
    shoot: () => noise({ f: 6000, to: 800, d: 0.12, v: 0.25, filter: 'bandpass' }),
    magic: () => arp([523, 659, 784, 1047, 1319], 0.035, { d: 0.12, v: 0.1, type: 'sine' }),
    heal: () => arp([392, 523, 659, 784], 0.07, { d: 0.2, v: 0.14, type: 'sine' }),
    boom: () => { noise({ f: 1500, to: 60, d: 0.8, v: 0.7 }); tone({ f: 90, to: 30, d: 0.6, v: 0.5, type: 'sine' }); },
    step: () => noise({ f: 700, d: 0.03, v: 0.07 }),
    door: () => arp([196, 147, 110], 0.09, { d: 0.25, v: 0.2, type: 'triangle' }),
    level: () => arp([523, 659, 784, 1047], 0.08, { d: 0.18, v: 0.18 }),
    line: (n = 1) => arp([523, 659, 784, 1047].slice(0, n + 1), 0.05, { d: 0.14, v: 0.18 }),
    rotate: () => tone({ f: 600, to: 750, d: 0.04, v: 0.08, type: 'square' }),
    jump: () => tone({ f: 260, to: 620, d: 0.14, v: 0.16, type: 'square' }),
    win: () => { arp([523, 659, 784, 1047, 784, 1047], 0.09, { d: 0.22, v: 0.18 }); tone({ f: 131, d: 0.7, v: 0.2, type: 'triangle', at: 0.36 }); },
    lose: () => arp([392, 330, 262, 196], 0.16, { d: 0.3, v: 0.2, type: 'triangle' }),
    tick: () => tone({ f: 1500, d: 0.02, v: 0.06, type: 'square' }),
  };

  const last = {};
  function sfx(name, arg) {
    if (!on.sfx() || !SFX[name] || !init() || ac.state !== 'running') return;
    const now = performance.now();
    if (now - (last[name] || 0) < 30) return; // no machine-gun stacking of the same sound
    last[name] = now;
    try { SFX[name](arg); } catch (e) { /* audio hiccups are never fatal */ }
  }

  // ---------- music: a tiny chiptune sequencer with a few moods ----------
  const N = (s) => 440 * Math.pow(2, (s - 69) / 12); // midi → Hz
  const SONGS = {
    calm: { bpm: 84, root: 57, scale: [0, 3, 5, 7, 10], chords: [0, -4, -7, -2], lead: 'triangle', bass: 'sine', density: 0.45 },
    dungeon: { bpm: 72, root: 50, scale: [0, 1, 3, 5, 7, 8, 10], chords: [0, 1, -2, -4], lead: 'triangle', bass: 'triangle', density: 0.35, drone: true },
    action: { bpm: 132, root: 52, scale: [0, 2, 3, 5, 7, 10], chords: [0, -4, -2, 3], lead: 'square', bass: 'triangle', density: 0.7, drums: true },
    think: { bpm: 66, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 5, -3, 7], lead: 'sine', bass: 'sine', density: 0.3 },
  };
  let song = null, songName = null, nextT = 0, step = 0, timer = 0, seedMel = [];

  function scheduler() {
    if (!song || !ac) return;
    const spb = 60 / song.bpm / 2; // eighth notes
    while (nextT < ac.currentTime + 0.25) {
      const bar = Math.floor(step / 8) % 4, beat = step % 8;
      const root = song.root + song.chords[bar];
      const at = nextT - ac.currentTime;
      if (beat === 0 || beat === 4) tone({ f: N(root - 12), d: spb * 3.5, v: 0.35, type: song.bass, bus: musicBus, at: Math.max(0, at), a: 0.02 });
      if (song.drone && beat === 0 && bar % 2 === 0) tone({ f: N(song.root - 24), d: spb * 16, v: 0.18, type: 'sine', bus: musicBus, at: Math.max(0, at), a: 0.4 });
      const m = seedMel[step % seedMel.length];
      if (m != null) tone({ f: N(root + 12 + m), d: spb * 1.6, v: 0.16, type: song.lead, bus: musicBus, at: Math.max(0, at), a: 0.01 });
      if (song.drums) {
        if (beat % 4 === 0) tone({ f: 110, to: 40, d: 0.12, v: 0.5, type: 'sine', bus: musicBus, at: Math.max(0, at) });
        if (beat % 4 === 2) noise({ f: 2500, d: 0.08, v: 0.25, bus: musicBus, at: Math.max(0, at) });
        if (beat % 2 === 1) noise({ f: 9000, d: 0.03, v: 0.08, filter: 'highpass', bus: musicBus, at: Math.max(0, at) });
      }
      nextT += spb; step++;
      if (step % 64 === 0) makeMelody(); // new phrase every 4 bars × 2
    }
    timer = setTimeout(scheduler, 90);
  }
  function makeMelody() {
    // a random but singable phrase: steps along the scale, with rests
    const sc = song.scale, len = 16;
    let i = Math.floor(sc.length / 2);
    seedMel = [];
    for (let k = 0; k < len; k++) {
      if (Math.random() > song.density) { seedMel.push(null); continue; }
      i = Math.max(0, Math.min(sc.length * 2 - 1, i + Math.round((Math.random() - 0.5) * 3)));
      seedMel.push(sc[i % sc.length] + 12 * Math.floor(i / sc.length) - 12);
    }
  }
  function music(name) {
    songName = name || null;
    stopMusic();
    if (!name || !on.music() || !SONGS[name]) return;
    if (!init()) return;
    const go = () => {
      if (songName !== name || song) return;
      song = SONGS[name]; step = 0; nextT = ac.currentTime + 0.1; makeMelody(); scheduler();
    };
    if (ac.state === 'running') go();
    else { const once = () => { window.removeEventListener('pointerdown', once); setTimeout(go, 50); }; window.addEventListener('pointerdown', once); }
  }
  function stopMusic() { clearTimeout(timer); song = null; }
  const refresh = () => music(songName);

  window.PTAudio = { sfx, music, stopMusic, refresh, names: Object.keys(SFX) };
})();
