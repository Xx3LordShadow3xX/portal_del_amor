/* ========================================
   THE SOUND OF THE RAIN SONG (js/game/lluvia/sound.js)

   Five bowls, his guitar, a little rain in time and the pulse of the big heart. Nothing is a recording:
   every tone is worked out here once, kept, and then only played.

     guitar   a plucked nylon string: a wave that runs up and down it and loses a little of its brightness
              every time, in two planes that decay differently, heard through a wooden body
     bowls    every material has partials of its own (measured from real ones, rounded), its own time to
              die away, and pairs of partials so close that they beat, as in anything not quite round
     room     a small covered terrace: short, soft, a little dark

     const D = LluviaSound.desk(ctx)        D.prepare(4): works for 4 ms; true once everything is there
     D.need(song)      its tones are worked out next      D.look(set, guitar)   which bowls and which guitar (js/data/lluvia.js)
     D.guitar(midi, at, power)  D.bowl(k, midi, at, power)  D.beat(at, power)  D.drop(at, power)
     D.plop(k, at)  D.rain(level, at, seconds)  D.level(v, seconds)  D.hush()
     LluviaSound.arrange(D, song, from, to, zero)   plays a stretch of the score (js/data/lluvia.js)
   ======================================== */

window.LluviaSound = (function () {
  const TAU = Math.PI * 2, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // Its own dice, so a song sounds the same every time and a test can measure it
  function dice(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- The guitar ---------- */

  // What the wood answers: air in the box, top, back, and a few smaller places. [Hz, seconds to die, how much]
  const WOOD = [[98, 0.1, 0.38], [196, 0.075, 0.56], [238, 0.06, 0.34], [308, 0.045, 0.3], [402, 0.05, 0.42], [545, 0.03, 0.26], [702, 0.024, 0.24], [960, 0.016, 0.2], [1380, 0.01, 0.22], [2350, 0.006, 0.16]];

  /* His three guitars. soft, t60: how dull and how long the string; pick: where the finger is; air: the size of the
     box; gain; cut: how much of the brightness gets out. The tiple has its strings in groups: the same note a
     hair apart, and an octave above the low ones */
  const GUITARS = { cedro: { soft: 0, t60: 1, pick: 0, air: 1, gain: 1, cut: 1 }, noche: { soft: -0.13, t60: 1.35, pick: -0.07, air: 1.06, gain: 0.82, cut: 1.5 }, tiple: { soft: -0.12, t60: 0.72, pick: -0.05, air: 1.3, gain: 0.97, cut: 1.6, group: true } };

  function body(x, rate, air) {
    const n = x.length, y = new Float32Array(n);
    // The straight way from the bridge: no deep notes, that small a board cannot move that much air
    let l = 0; const a = 1 - Math.exp(-TAU * 260 / rate);
    for (let i = 0; i < n; i++) { l += (x[i] - l) * a; y[i] = (x[i] - l * 0.72) * 0.72; }
    for (const [f0, t, g] of WOOD) {
      const f = f0 * air, r = Math.exp(-1 / (t * rate)), c = 2 * r * Math.cos(TAU * f / rate), r2 = r * r, k = g * (1 - r) * 2.1;
      let y1 = 0, y2 = 0, x2 = 0, x1 = 0;
      for (let i = 0; i < n; i++) { const v = k * (x[i] - x2) + c * y1 - r2 * y2; y2 = y1; y1 = v; x2 = x1; x1 = x[i]; y[i] += v; }
    }
    return y;
  }

  /* One plane of one string. The loop is a delay with a soft loss in it; the length is not a whole number
     of samples, so the rest is made by an all-pass, or the high notes would be out of tune. */
  function string(out, f, rate, o, gain) {
    const w = TAU * f / rate, n = out.length;
    // Loss: y = g * ((1 - b) x + b x'). b takes the brightness, g the time to die
    const b = o.soft, late = Math.atan2(b * Math.sin(w), 1 - b + b * Math.cos(w)) / w;
    const mag = Math.hypot(1 - b + b * Math.cos(w), b * Math.sin(w)), g = Math.min(0.99995, Math.pow(0.001, 1 / (f * o.t60)) / mag);
    const whole = rate / f - late, N = Math.floor(whole - 0.35), d = whole - N, ap = (1 - d) / (1 + d);
    const line = new Float32Array(N);
    // The finger: it draws the string aside at one place and lets it slip off its flesh, not off a point
    const p = o.pick, wide = o.flesh * N, R = o.R;
    let m = 0;
    for (let i = 0; i < N; i++) {
      const u = i / N, bump = c => { let q = Math.abs(u - c); q = Math.min(q, 1 - q) * N / wide; return q > 4 ? 0 : Math.exp(-q * q); };
      line[i] = bump(0.02) - bump(0.02 + p) + (R() - 0.5) * o.grit * Math.exp(-u * 5); m += line[i];
    }
    m /= N; for (let i = 0; i < N; i++) line[i] -= m;
    let k = 0, last = 0, x1 = 0, y1 = 0;
    const scale = gain / Math.sqrt(wide / N * 12);
    for (let i = 0; i < n; i++) {
      const v = line[k]; out[i] += v * scale;
      const q = g * ((1 - b) * v + b * last); last = v;
      const y = ap * q + x1 - ap * y1; x1 = q; y1 = y;
      line[k] = y; if (++k === N) k = 0;
    }
  }

  function pluck(midi, power, rate, seed, kind) {
    const Q = GUITARS[kind] || GUITARS.cedro, f = hz(midi), low = Math.max(0, Math.min(1, (64 - midi) / 24)), R = dice(seed), long = (2.6 + 2.2 * low) * Q.t60;
    const x = new Float32Array(Math.ceil(rate * Math.min(5, long * 1.05)));
    const o = { soft: Math.max(0.04, 0.34 - 0.2 * low - 0.08 * power + (midi > 62 ? 0.05 : 0) + Q.soft), t60: long, pick: 0.21 + 0.04 * R() + Q.pick, flesh: 0.045 + 0.03 * (1 - power), grit: 0.1 + 0.12 * power, R };
    string(x, f * (1 + 0.00012), rate, o, 0.72);
    o.t60 = long * 0.42; o.pick += 0.012;                                         // up and down, into the wood: louder and sooner gone
    string(x, f * (1 - 0.00022), rate, o, 0.55);
    if (Q.group) { const y = new Float32Array(x.length), wait = Math.floor(rate * 0.004); o.t60 = long * 0.8; string(y, f * 1.0021, rate, o, 0.5); if (midi < 62) string(y, f * 2 * 0.9992, rate, o, 0.42); for (let i = x.length - 1; i >= wait; i--) x[i] += y[i - wait]; }
    // Flesh and nail before the tone, and the hand on the top right after
    const s = Math.floor(rate * 0.012); let l = 0, h = 0;
    for (let i = 0; i < s; i++) { const e = Math.sin(Math.PI * i / s); l += ((R() - 0.5) - l) * 0.24; h += (l - h) * 0.06; x[i] += (l - h) * e * e * (0.5 + 0.5 * power); }
    const y = body(x, rate, Q.air), n = y.length; for (let i = 0; i < n; i++) y[i] *= Q.gain;
    for (let i = 0, a = Math.floor(rate * 0.0012); i < a; i++) y[i] *= i / a;
    for (let i = 0, a = Math.floor(rate * 0.5); i < a; i++) y[n - 1 - i] *= i / a;
    return y;
  }

  // The finger that slides along a wound string between two chords. Hardly there, but without it nobody is playing
  function squeak(rate) {
    const n = Math.floor(rate * 0.16), y = new Float32Array(n), R = dice(91); let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, f = 1250 + 900 * Math.sin(u * 1.5), r = 0.972, c = 2 * r * Math.cos(TAU * f / rate), v = (R() - 0.5) * 0.09 + c * a - r * r * b; b = a; a = v;
      y[i] = v * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 2);
    }
    return y;
  }

  /* ---------- The bowls ----------
     parts: [times the lowest partial, how loud, seconds until it is a thousandth, beats per second]
     knock: [how loud, times the lowest partial, seconds] */
  const BOWLS = [
    { id: 'barro', gain: 1.12, knock: [0.42, 0.5, 0.017], parts: [[0.5, 0.2, 0.3, 0], [1, 1, 1.05, 0.7], [2.03, 0.2, 0.5, 0], [2.74, 0.17, 0.32, 0], [4.35, 0.07, 0.14, 0], [6.1, 0.03, 0.08, 0]] },
    { id: 'vidrio', gain: 0.82, knock: [0.1, 5.4, 0.003], parts: [[1, 1, 3.3, 0.55], [2.32, 0.24, 2.1, 1.1], [4.25, 0.12, 1.25, 1.9], [6.63, 0.05, 0.7, 2.6], [9.38, 0.018, 0.4, 0]] },
    { id: 'cobre', gain: 0.8, knock: [0.16, 1.5, 0.008], parts: [[1, 1, 5.2, 1.35], [2.71, 0.4, 3.4, 2.3], [5.15, 0.16, 1.9, 3.7], [8.2, 0.05, 1, 4.4], [11.7, 0.015, 0.5, 0]] },
    { id: 'porcelana', gain: 0.9, knock: [0.2, 3.4, 0.004], parts: [[1, 1, 1.9, 0.9], [2.66, 0.32, 1.1, 1.6], [4.97, 0.15, 0.6, 0], [7.7, 0.06, 0.32, 0], [10.6, 0.02, 0.2, 0]] },
    { id: 'taza', gain: 0.94, knock: [0.24, 2, 0.006], parts: [[1, 1, 1.45, 3.1], [2.41, 0.24, 0.8, 5.2], [4.42, 0.15, 0.42, 0], [6.9, 0.05, 0.2, 0]] }        // its handle makes it lopsided, so it wavers
  ];

  // The other sets are all of one clay: the same voice in five sizes, the small ones sooner silent
  const SETS = {
    mezcla: BOWLS,
    negro: { gain: 0.92, knock: [0.34, 0.5, 0.02], parts: [[0.5, 0.22, 0.5, 0], [1, 1, 1.7, 0.5], [2, 0.3, 0.85, 0], [3.02, 0.13, 0.42, 0], [5.1, 0.05, 0.18, 0], [7.3, 0.02, 0.09, 0]] },
    carmen: { gain: 0.88, knock: [0.22, 3.1, 0.004], parts: [[1, 1, 2.3, 0.8], [2.76, 0.34, 1.35, 1.5], [5.4, 0.17, 0.62, 0], [8.9, 0.06, 0.3, 0], [12.4, 0.02, 0.16, 0]] },
    noche: { gain: 0.63, knock: [0.05, 2, 0.006], parts: [[0.5, 0.14, 3.4, 0.3], [1, 1, 5.4, 0.45], [2, 0.32, 3.9, 0.8], [3.01, 0.2, 2.6, 1.3], [5.04, 0.08, 1.4, 0], [6.7, 0.03, 0.8, 0]] }
  };
  for (const id in SETS) if (id !== 'mezcla') { const q = SETS[id]; SETS[id] = [0, 1, 2, 3, 4].map(k => ({ id, gain: q.gain * (1 + 0.03 * (2 - k)), knock: q.knock, parts: q.parts.map(([m, a, t, b]) => [m, a * (m > 1.5 ? 1 - 0.07 * k : 1), t * (1.12 - 0.08 * k), b * (1 + 0.18 * k)]) })); }

  function ring(k, midi, power, rate, set) {
    const B = (SETS[set] || BOWLS)[k], f0 = hz(midi), R = dice(300 + k * 17 + midi), end = Math.max(...B.parts.map(p => p[2])), n = Math.ceil(rate * Math.min(4.6, end * 0.92)), y = new Float32Array(n);
    for (const [m, a, t, beats] of B.parts) {
      const f = f0 * m; if (f > 15000) continue;
      // Struck softly, a bowl gives its low partial and little else
      const g = a * Math.pow(0.42 + 0.58 * power, m > 1.5 ? 1.1 * Math.log2(m) : 0), rise = Math.floor(rate * (0.0012 + 0.0016 / m));
      const d = Math.exp(-6.9078 / (t * rate)), pair = beats ? [[f - beats * 0.4, 0.62], [f + beats * 0.6, 0.38]] : [[f, 1]];
      for (const [q, share] of pair) {
        const w = TAU * q / rate, c = 2 * Math.cos(w), ph = beats ? 0 : R() * 0.4; let s1 = Math.sin(ph - w), s2 = Math.sin(ph - 2 * w), e = g * share;
        for (let i = 0; i < n; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; y[i] += s * e * (i < rise ? i / rise : 1); e *= d; }
      }
    }
    // The drop meets the wall: a short knock, as loud as `knock` says beside the tone
    const [ka, kf, kt] = B.knock, r = Math.exp(-1 / (kt * rate)), c = 2 * r * Math.cos(TAU * kf * f0 / rate), m0 = Math.min(n, Math.floor(kt * 9 * rate)), hit = new Float32Array(m0); let y1 = 0, y2 = 0, most = 1e-6;
    for (let i = 0; i < m0; i++) { const v = (i < rate * 0.003 ? R() - 0.5 : 0) + c * y1 - r * r * y2; y2 = y1; y1 = v; hit[i] = v; most = Math.max(most, Math.abs(v)); }
    for (let i = 0; i < m0; i++) y[i] += hit[i] / most * ka * (0.5 + 0.5 * power);
    // and a moment later the water in it closes over a bubble of air
    const at = Math.floor(rate * 0.022), m = Math.floor(rate * 0.075); let ph = 0;
    for (let i = 0; i < m && at + i < n; i++) { const u = i / m; ph += TAU * (f0 * 0.5 + f0 * 0.62 * u * u) / rate; y[at + i] += Math.sin(ph) * 0.075 * Math.sin(Math.PI * Math.min(1, u * 5) / 2) * Math.exp(-u * 4.2); }
    const tail = Math.floor(rate * 0.12); for (let i = 0; i < tail; i++) y[n - 1 - i] *= i / tail;
    for (let i = 0; i < n; i++) y[i] *= B.gain * 0.5;
    return y;
  }

  /* ---------- Water and heart ---------- */

  // One small drop on the wood or in a puddle; eight of them, none alike
  function patter(i, rate) {
    const R = dice(700 + i), n = Math.floor(rate * 0.07), y = new Float32Array(n), f0 = 900 + 1900 * R(), up = 1.15 + 0.7 * R(); let ph = 0, l = 0;
    for (let k = 0; k < n; k++) { const u = k / n; ph += TAU * f0 * (1 + (up - 1) * u) / rate; l += ((R() - 0.5) - l) * 0.45; y[k] = Math.sin(ph) * 0.3 * Math.min(1, u * 24) * Math.exp(-u * 8) + l * 0.7 * Math.exp(-u * 34); }
    return y;
  }
  // A drop that misses the bowl: wet wood, low and kind
  function plop(k, rate) {
    const n = Math.floor(rate * 0.2), y = new Float32Array(n), R = dice(820 + k); let ph = 0, l = 0;
    for (let i = 0; i < n; i++) { const t = i / rate; ph += TAU * (210 + k * 14 + 260 * t / 0.12 * Math.min(1, t / 0.12)) / rate; l += ((R() - 0.5) - l) * 0.08; y[i] = (Math.sin(ph) * 0.55 * Math.min(1, t / 0.004) * Math.exp(-t * 26) + l * 1.2 * Math.exp(-t * 60)) * 0.6; }
    return y;
  }
  // The big heart, far up: two soft pushes of warm air
  function thump(rate) {
    const n = Math.floor(rate * 0.85), y = new Float32Array(n);
    for (const [at, g, f] of [[0, 1, 62], [0.27, 0.62, 70]]) {
      let ph = 0; for (let i = Math.floor(at * rate); i < n; i++) { const t = i / rate - at; ph += TAU * (f + 34 * Math.exp(-t * 30)) / rate; const e = (1 - Math.exp(-t * 130)) * Math.exp(-t * 11); y[i] += (Math.sin(ph) + 0.22 * Math.sin(2 * ph + 0.5) + 0.07 * Math.sin(3 * ph)) * e * g * 0.62; }
    }
    for (let i = 0, a = Math.floor(rate * 0.08); i < a; i++) y[n - 1 - i] *= i / a;
    return y;
  }
  // The rain around, eight seconds that join their own beginning: [left, right]
  function curtain(rate) {
    const n = Math.floor(rate * 8), join = Math.floor(rate * 0.6), out = [];
    for (let c = 0; c < 2; c++) {
      const R = dice(40 + c), x = new Float32Array(n + join); let a = 0, b = 0, h = 0, s = 0;
      for (let i = 0; i < x.length; i++) { const v = R() - 0.5; a += (v - a) * 0.32; b += (a - b) * 0.5; h += (b - h) * 0.045; s = 0.85 + 0.15 * Math.sin(TAU * i / n * 3 + c); x[i] = (b - h) * 0.5 * s; }
      const y = x.slice(0, n); for (let i = 0; i < join; i++) { const u = i / join; y[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); }
      out.push(y);
    }
    return out;
  }
  function room(rate) {
    const n = Math.floor(rate * 1.5), out = [];
    for (let c = 0; c < 2; c++) {
      const R = dice(5 + c * 31), y = new Float32Array(n); let l = 0, h = 0;
      for (let i = Math.floor(rate * 0.014); i < n; i++) { const t = i / rate, k = 0.62 * Math.exp(-t * 3.2) + 0.05; l += ((R() - 0.5) - l) * k; h += (l - h) * 0.02; y[i] = (l - h) * Math.exp(-t * 5.3) * Math.min(1, (t - 0.014) / 0.02); }
      for (const [t, g] of [[0.017, 0.5], [0.026, -0.36], [0.037, 0.3], [0.051, -0.2]]) y[Math.floor((t + c * 0.0023) * rate)] += g;
      let e = 0; for (const v of y) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) y[i] *= e;
      out.push(y);
    }
    return out;
  }

  /* ---------- The desk ---------- */

  const PAN = [-0.5, -0.27, 0, 0.27, 0.5], SOFT = 0.45, FULL = 0.9;

  function desk(ctx, o) {
    const rate = ctx.sampleRate, kept = {}, live = new Set(), D = { ctx, ready: false }, dry = ctx.createGain(), wet = ctx.createConvolver(), back = ctx.createGain(), out = ctx.createGain(), floor = ctx.createBiquadFilter(), roof = ctx.createWaveShaper();
    // Up to here it changes nothing; above, it bends softly and never passes 0.94
    const curve = new Float32Array(4097), knee = 0.62, top = 0.94; for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < knee ? a : knee + (top - knee) * Math.tanh((a - knee) / (top - knee))); }
    roof.curve = curve; roof.oversample = '2x'; const half = ctx.createGain(); half.gain.value = 0.5;            // the curve spans -2 to 2
    floor.type = 'highpass'; floor.frequency.value = 34; floor.Q.value = 0.6; back.gain.value = 0.26; wet.normalize = false;
    dry.connect(floor); wet.connect(back); back.connect(floor); floor.connect(out); out.connect(half); half.connect(roof); roof.connect(ctx.destination); out.gain.value = o && o.level !== undefined ? o.level : 1.35;

    const pcm = chans => { const b = ctx.createBuffer(chans.length, chans[0].length, rate); chans.forEach((c, i) => b.copyToChannel(c, i)); return b; };
    const make = { g: (m, p) => [pluck(m, p ? FULL : SOFT, rate, m * 7 + p, wood)], b: (k, m) => [ring(k, m, 0.8, rate, set)], drop: i => [patter(i, rate)], plop: k => [plop(k, rate)], beat: () => [thump(rate)], squeak: () => [squeak(rate)], rain: () => curtain(rate) };
    let set = 'mezcla', wood = 'cedro', song = null; const get = (kind, a, b) => { const key = kind + '/' + a + '/' + b + (kind === 'g' ? wood : kind === 'b' ? set : ''); return kept[key] || (kept[key] = pcm(make[kind](a, b))); };
    const jobs = [() => { wet.buffer = pcm(room(rate)); }, ['rain'], ['beat'], ['squeak']];
    for (let i = 0; i < 8; i++) jobs.push(['drop', i]); for (let k = 0; k < 5; k++) jobs.push(['plop', k]);

    // What a song needs, so nothing has to be worked out while it plays
    D.need = s => { song = s; const l = []; for (const [k, m] of s.bowlNotes()) l.push(['b', k, m]); for (const m of s.guitarNotes()) l.push(['g', m, 0], ['g', m, 1]); for (const j of l) if (!kept[j.join('/') + (j[0] === 'g' ? wood : set)]) { jobs.push(j); D.ready = false; } return D; };
    // Other bowls, another guitar: what the ones before sounded like is not kept, that would be a lot of memory
    D.look = (bowls, guitar) => { if (bowls === set && guitar === wood) return D; for (const k of Object.keys(kept)) if (k.startsWith('b/') && bowls !== set || k.startsWith('g/') && guitar !== wood) delete kept[k]; set = bowls; wood = guitar; if (song) D.need(song); return D; };
    D.prepare = ms => { const end = performance.now() + ms; while (jobs.length) { const j = jobs.shift(); if (typeof j === 'function') j(); else get(...j); if (performance.now() > end) return D.ready = !jobs.length; } return D.ready = true; };

    function play(buf, at, g, pan, send, speed, cut) {
      const s = ctx.createBufferSource(), v = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf; if (speed) s.playbackRate.value = speed; v.gain.value = g; p.pan.value = pan;
      let end = v; if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.3; v.connect(f); end = f; }
      s.connect(v); end.connect(p); p.connect(dry); if (send) { const w = ctx.createGain(); w.gain.value = send; p.connect(w); w.connect(wet); }
      const q = { s, v, g }; live.add(q); s.onended = () => { live.delete(q); p.disconnect(); }; s.start(Math.max(at, ctx.currentTime)); return q;
    }
    const hold = {};
    // The same string cannot ring twice: a new note takes it from the one before (string = its number, if the score knows it)
    D.guitar = (m, at, power, line) => {
      const q = play(get('g', m, power > 0.68 ? 1 : 0), at, 0.5 * Math.pow(power, 1.15), -0.16, 0.5, 0, (2200 + 5200 * power) * GUITARS[wood].cut), key = line === undefined ? 'm' + m : line, old = hold[key];
      if (old && old.at < at) { old.v.gain.setValueAtTime(old.g, at - 0.012); old.v.gain.setTargetAtTime(0, at - 0.012, 0.022); try { old.s.stop(at + 0.2); } catch (e) { /* over already */ } }
      q.at = at; hold[key] = q; return q;
    };
    D.slide = (at, g) => play(get('squeak'), at, g, -0.2, 0.4);
    D.bowl = (k, m, at, power) => play(get('b', k, m), at, 0.62 * power, PAN[k], 0.85, 0, 2600 + 12000 * power * power);
    // For as long as she keeps it down: a wet finger that goes round the edge. stop(s) lets it die away
    D.sing = (k, m, at, power) => {
      const v = ctx.createGain(), p = ctx.createStereoPanner(), w = ctx.createGain(), list = []; p.pan.value = PAN[k]; w.gain.value = 1; v.connect(p); p.connect(dry); p.connect(w); w.connect(wet); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(0.085 * power, at + 0.5);
      for (const [q, g, sway] of [[1, 1, 0.9], [1.0028, 0.5, 0], [2, 0.1, 1.4], [3.01, 0.03, 0]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = hz(m) * q; e.gain.value = g; if (sway) { const l = ctx.createOscillator(), d = ctx.createGain(); l.frequency.value = 3.4 * sway; d.gain.value = g * 0.14; l.connect(d); d.connect(e.gain); l.start(at); list.push(l); } o.connect(e); e.connect(v); o.start(at); list.push(o); }
      const q = { v, g: 0.085, s: { stop: t => list.forEach(o => o.stop(t)) } }; live.add(q); list[0].onended = () => { live.delete(q); p.disconnect(); };
      q.stop = s => { const t = ctx.currentTime; v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, s / 3); q.s.stop(t + s * 2.4); }; return q;
    };
    D.drop = (at, g, pan, i) => play(get('drop', i & 7), at, g, pan, 0.5);
    D.plop = (k, at, g) => play(get('plop', k), at, g || 0.5, PAN[k], 0.4);
    D.beat = (at, g) => play(get('beat'), at, g, 0, 0.12);
    D.rain = (g, at, seconds) => { const q = play(get('rain'), at, 0, 0, 0); q.s.loop = true; q.v.gain.setValueAtTime(0, at); q.v.gain.linearRampToValueAtTime(g, at + 1.6); q.to = (v, t, s) => q.v.gain.setTargetAtTime(v, t, s); if (seconds) { q.v.gain.setValueAtTime(g, at + seconds - 2.4); q.v.gain.linearRampToValueAtTime(0, at + seconds); q.s.stop(at + seconds + 0.1); } return q; };
    D.level = (v, s) => out.gain.setTargetAtTime(v, ctx.currentTime, s || 0.1);
    D.hush = s => { const t = ctx.currentTime, k = s || 0.15; for (const q of live) { q.v.gain.cancelScheduledValues(t); q.v.gain.setTargetAtTime(0, t, k); try { q.s.stop(t + k * 6); } catch (e) { /* over already */ } } };
    D.late = () => Math.max(0, ctx.outputLatency || ctx.baseLatency || 0);
    Object.defineProperty(D, 'voices', { get: () => live.size });
    return D;
  }

  /* Plays everything of the score that begins from `from` up to `to` (beats); zero = the time of beat 0 on the
     clock of the sound. `who` leaves parts out: { guitar, bowls, rain, heart } */
  function arrange(D, song, from, to, zero, who) {
    const w = who || {}, T = b => zero + b * 60 / song.bpm, near = (n, s) => { const v = Math.sin(n * 91.7 + s * 47.3) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
    if (w.guitar !== false) for (const n of song.guitar) if (n.at >= from && n.at < to) {
      // Nobody plays like a clock: the thumb a hair early, the ring finger a hair late
      const m = near(n.at, n.m); if (n.slide) D.slide(T(n.at) - 0.17, 0.05 * (0.8 + 0.3 * m)); else D.guitar(n.m, T(n.at) + 0.006 + m * 0.006 + (n.line < 3 ? -0.003 : 0.002 * (n.line - 3)), Math.max(0.1, n.p * (1 + 0.09 * near(n.m, n.at))), n.line);
    }
    if (w.bowls !== false) for (const n of song.bowls) if (n.at >= from && n.at < to) D.bowl(n.k, n.m, T(n.at), n.p);
    if (w.heart !== false) for (const n of song.heart) if (n.at >= from && n.at < to) D.beat(T(n.at), n.p);
    if (w.rain !== false) for (const n of song.drops) if (n.at >= from && n.at < to) D.drop(T(n.at) + 0.007 * near(n.at, 5), n.p, n.x, n.i);
  }

  return { desk, arrange, BOWLS, SETS, GUITARS, hz, ring, pluck, thump };
})();
