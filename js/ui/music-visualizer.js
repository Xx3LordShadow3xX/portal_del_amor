/* ========================================
   UI / MUSIC VISUALIZER
   A line of water across the letter. The song enters on the left and travels
   along it: every beat becomes a swell with foam on its crest. Characters
   exist only where it is wet.

   Where the loudness comes from, best first:
     1. js/ui/song-pulse.js, measured from the songs. Works by double-click.
     2. captureStream() + AnalyserNode, for a song without measurements.
        Browsers refuse this on file://.
     3. A made-up pulse that follows the play state and the clock.
   The audio element is only ever read. Nothing here can change what plays.
   It also fills Weather.music, which lets the scenes breathe with the song.
   ======================================== */

const MusicVisualizer = (function () {
  const { Noise, FRONT, clamp, smooth, damp, glyph } = WOL;

  const MEMORY = 256, STEP = 1 / 60, TRAVEL = 2.3;   // seconds a beat takes to cross the card
  const set = str => Array.from(str).map(glyph);
  const DROPS = set('o°·');
  const LIP = set('_.-~=');                          // the thin top edge, by how much of the cell is wet
  const FOAM = set('0O8o%&Q0');
  const SEA = set('.·-:~+=xo%');                     // sparse to dense

  let audio = null, water = null;
  let now = { bass: 0, voice: 0, shine: 0 };         // latest reading, 0..1
  const wave = { bass: 0, level: 0, awake: 0 };      // the same, smoothed
  const past = { bass: new Float32Array(MEMORY), level: new Float32Array(MEMORY), head: 0, debt: 0 };
  const bars = new Float32Array(16);
  const drops = Array.from({ length: 48 }, () => ({ k: 0 }));
  let dropAt = 0, clock = 0, spot = null, spotAge = 9, source = 'none';

  /* ---------- 1. Measured ---------- */

  const DIGIT = new Uint8Array(128);
  Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/').forEach((c, i) => { DIGIT[c.charCodeAt(0)] = i; });

  function measured(t) {
    const song = typeof SongPulse !== 'undefined' && SongPulse.songs[MusicPlayer.playlist[MusicPlayer.currentSongIndex].src];
    if (!song) return false;
    const n = song.length / 3, x = clamp(t * SongPulse.rate - 0.5, 0, n - 1), i = Math.floor(x), j = Math.min(n - 1, i + 1), f = x - i;
    const read = k => (DIGIT[song.charCodeAt(i * 3 + k)] * (1 - f) + DIGIT[song.charCodeAt(j * 3 + k)] * f) / 63;
    now.bass = read(0); now.voice = read(1); now.shine = read(2);
    return true;
  }

  /* ---------- 2. Live ---------- */

  let ctx = null, analyser = null, spectrum = null, tap = null, refused = false, silent = 0;

  function listen() {
    if (refused || !audio.captureStream) { refused = true; return; }
    try {
      const stream = audio.captureStream();
      if (!stream.getAudioTracks().length) return;
      ctx = ctx || new AudioContext();
      if (!analyser) {
        analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.6;
        spectrum = new Uint8Array(analyser.frequencyBinCount);
      }
      if (tap) tap.disconnect();
      tap = ctx.createMediaStreamSource(stream);
      tap.connect(analyser);                       // and to nothing else: it only listens
      silent = 0;
    } catch (e) { refused = true; analyser = null; }
  }
  function live(dt) {
    if (!analyser || refused || ctx.state !== 'running') return false;
    analyser.getByteFrequencyData(spectrum);
    const band = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += spectrum[i]; return s / (b - a) / 255; };
    now.bass = Math.pow(band(1, 4), 2); now.voice = band(4, 40); now.shine = band(40, 140) * 1.4;
    silent = now.voice + now.bass > 0.01 ? 0 : silent + dt;
    return silent < 1.5;
  }

  /* ---------- 3. Imagined ---------- */

  function imagined(t) {
    const beat = t * 1.6, f = beat % 1, bar = beat / 4;       // 96 beats a minute
    const phrase = 0.62 + 0.3 * Noise.noise2(bar * 0.35, 7);
    now.bass = phrase * Math.exp(-f * 4.5) * (Math.floor(beat) % 2 ? 0.62 : 0.95);
    now.voice = phrase * (0.55 + 0.35 * Noise.noise2(t * 1.9, 3));
    now.shine = phrase * (0.25 + 0.5 * Math.exp(-((beat * 2) % 1) * 5));
  }

  /* ---------- Every frame ---------- */

  function hear(dt) {
    const playing = MusicPlayer.musicPlaying && !audio.paused && audio.readyState > 2;
    if (playing) {
      const t = audio.currentTime;
      if (measured(t)) source = 'measured'; else if (live(dt)) source = 'live'; else { imagined(t); source = 'imagined'; }
    } else { now.bass = now.voice = now.shine = 0; source = 'none'; }

    const level = playing ? clamp(now.bass * 0.35 + now.voice * 0.55 + now.shine * 0.2, 0, 1) : 0;
    wave.bass += (now.bass - wave.bass) * damp(now.bass > wave.bass ? 34 : 7, dt);
    wave.level += (level - wave.level) * damp(level > wave.level ? 14 : 4, dt);
    wave.awake += ((playing ? 1 : 0) - wave.awake) * damp(3, dt);

    const M = Weather.music;
    M.playing = playing;
    M.level = playing ? wave.level : 0;
    M.bass = playing ? wave.bass : 0;
    for (let i = 0; i < 16; i++) {
      const x = i / 15, mix = x < 0.5 ? now.bass + (now.voice - now.bass) * x * 2 : now.voice + (now.shine - now.voice) * (x * 2 - 1);
      const want = playing ? clamp(mix * (0.8 + 0.4 * Noise.noise2(i * 3.1, clock * 3)), 0, 1) : 0;
      bars[i] += (want - bars[i]) * damp(want > bars[i] ? 30 : 8, dt);
    }
    M.bars = bars;

    past.debt += dt;
    while (past.debt >= STEP) {
      past.debt -= STEP; past.head = (past.head + 1) % MEMORY;
      past.bass[past.head] = wave.bass; past.level[past.head] = wave.level;
    }
  }
  function ago(list, seconds) {
    const x = Math.min(MEMORY - 2, seconds / STEP), i = Math.floor(x), f = x - i;
    return list[(past.head - i + MEMORY) % MEMORY] * (1 - f) + list[(past.head - i - 1 + MEMORY) % MEMORY] * f;
  }

  function place(S) {
    const q = water.getBoundingClientRect(), R = Weather.renderer;
    if (q.width < 8) { spot = null; return; }
    const [x0, y0] = R.toCells(q.left, q.top), [x1, y1] = R.toCells(q.right, q.bottom);
    spot = { c: Math.ceil(x0 + 0.1), r: Math.round(y0), cols: Math.floor(x1 - 0.1) - Math.ceil(x0 + 0.1), rows: Math.max(3, Math.round(y1) - Math.round(y0)) };
  }

  // Height of the water, 0 (bottom of its space) to 1, in column c
  function surface(c, cols, late) {
    const d = c / cols * TRAVEL + late, b = ago(past.bass, d), l = ago(past.level, d);
    const ripple = 0.5 * Math.sin(c * 0.19 - clock * 2.3) + 0.35 * Math.sin(c * 0.071 + clock * 1.3 + late * 9) + 0.5 * Noise.noise2(c * 0.1 - clock * 0.9, late * 7 + clock * 0.25);
    return 0.3 + l * 0.08 + b * 0.58 + ripple * (0.075 + 0.07 * l);
  }

  /* One column at a time: dry above the surface, a lip and foam on it, then
     water that thins out into dry gaps the deeper it goes. The texture is
     tied to the water, not to the screen, so it visibly flows. */
  function sheet(fb, cols, rows, alpha, near) {
    const A = Shell.accent, late = near ? 0 : 0.36, awake = 0.8 + 0.2 * wave.awake, flow = Math.floor(clock * (near ? 9 : 5));
    for (let c = 0; c < cols; c++) {
      const top = rows * (1 - Math.min(0.97, surface(c, cols, late) + (near ? 0 : 0.1)));
      const beat = ago(past.bass, c / cols * TRAVEL + late), foam = near ? 2.6 * beat + 0.5 * wave.level - 0.4 : -0.3;   // calm water has none
      for (let r = Math.max(0, Math.floor(top)); r < rows; r++) {
        const i = (spot.r + r) * fb.cols + spot.c + c, d = r + 1 - top, h = Noise.hash2(c - flow, r + (near ? 0 : 40));
        if (spot.r + r >= fb.rows) break;
        const streak = Noise.noise2((c - flow) * 0.085, r * 0.42 + clock * 0.2);
        let g, w, a;                                                 // glyph, whiteness, opacity
        if (d < 1) { g = LIP[Math.min(4, d * 5 | 0)]; w = near ? 0.95 : 0.25; a = near ? 1 : 0.6; }
        else if (d - 1 < foam + (h - 0.5) * 1.1) { g = FOAM[h * 8 | 0]; w = 0.92 - (d - 1) / (foam + 0.6) * 0.45; a = 1; }
        else {
          const deep = (d - 1) / rows, wet = (near ? 0.78 : 0.42) - deep * 0.75 + streak * 0.42 + (h - 0.5) * 0.3;
          if (wet < 0.14) continue;
          g = SEA[clamp(wet * 10 | 0, 0, 9)]; w = Math.max(0, wet - 0.62) * 0.5; a = clamp((near ? 0.45 : 0.25) + wet * 0.7, 0, 1);
        }
        const l = (near ? 1 : 0.62) * awake;
        fb.ink(i, g, (A[0] + (1 - A[0]) * w) * l, (A[1] + (1 - A[1]) * w * 0.96) * l, (A[2] + (1 - A[2]) * w) * l, a * alpha, w * 0.5, FRONT);
      }
    }
  }

  function paint(fb, S, alpha) {
    const { cols, rows } = spot, A = Shell.accent;
    sheet(fb, cols, rows, alpha, false);
    sheet(fb, cols, rows, alpha, true);

    // Below the line the pane itself is under water: a soft tint behind the music
    const card = S.layout.card;
    if (card) for (let r = spot.r + (rows >> 1); r < Math.min(fb.rows, card.y1); r++) {
      const k = smooth(spot.r + rows * 0.4, spot.r + rows * 1.3, r) * alpha * (0.2 + 0.16 * wave.level + 0.12 * wave.bass);
      for (let c = Math.max(0, card.x0); c < Math.min(fb.cols, card.x1); c++) {
        const i = r * fb.cols + c, g = fb.gl[i], ia = fb.ia[i], w = fb.glow[i], fl = fb.flags[i];
        fb.halves(i, A[0] * 0.42, A[1] * 0.34, A[2] * 0.44, k, A[0] * 0.42, A[1] * 0.34, A[2] * 0.44, k);
        if (fl & FRONT) { fb.gl[i] = g; fb.ia[i] = ia; fb.glow[i] = w; fb.flags[i] = fl; }
      }
    }

    for (const p of drops) {
      if (p.k <= 0) continue;
      const c = spot.c + Math.round(p.x), r = spot.r + Math.round(p.y);
      if (fb.inside(c, r) && c > spot.c && c < spot.c + cols) fb.ink(r * fb.cols + c, DROPS[Math.min(2, (1 - p.k) * 3 | 0)], 1, 0.95, 0.98, Math.min(1, p.k * 1.5) * alpha, 0.5, FRONT);
    }
  }

  // Strong beats throw a little spray where they come in
  let armed = true;
  function spray(S, dt) {
    if (wave.bass > 0.55 && armed) {
      armed = false;
      for (let i = 0; i < 7; i++) {
        const p = drops[dropAt = (dropAt + 1) % drops.length], x = S.rand() * 0.16;
        p.x = x * spot.cols; p.y = spot.rows * (1 - surface(p.x, spot.cols, 0)) - 0.4;
        p.vx = 18 + S.rand() * 26; p.vy = -(5 + S.rand() * 9) * Math.sqrt(spot.rows / 9); p.k = 1;
      }
    } else if (wave.bass < 0.35) armed = true;
    for (const p of drops) if (p.k > 0) { p.k -= dt * 1.5; p.vy += 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  }

  function init(audioElement, waterElement) {
    audio = audioElement; water = waterElement;
    // Only songs without measurements ever need the live route
    audio.addEventListener('playing', () => {
      if (!(typeof SongPulse !== 'undefined' && SongPulse.songs[MusicPlayer.playlist[MusicPlayer.currentSongIndex].src])) listen();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    });
    Weather.overlays.push({
      start() { spotAge = 9; },
      update(S) {
        clock += S.dt * (0.55 + 0.75 * wave.level);
        hear(S.dt);
        spotAge += S.dt;
        if (spotAge > 0.2) { spotAge = 0; place(S); }
        if (spot) spray(S, S.dt);
      },
      draw(fb, t, S) {
        const a = Shell.cardOpacity();
        if (spot && a > 0.02) paint(fb, S, a);
      }
    });
  }

  return { init, get source() { return source; } };
})();
