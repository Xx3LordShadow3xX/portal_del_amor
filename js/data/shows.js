/* ========================================
   SHOWS: what is on. The channels are here, the films in js/data/films.js.

   { id, name (Spanish), kind: 'channel' | 'film', about (Spanish, one line),
     like, hours: [[from, to, times more]], taste: { he, she }   who chooses it, and when
     scenes: [{ long (seconds), draw(P), out: 'fade' | 'cut' | 'iris', snd, amb }],
     music?: { beat, root, chords, tune }, notes?(a, b) }
   draw(P) paints one moment of a scene with the pen of js/engine/shows-art.js:
   P.t seconds since it began, P.u 0..1 through it, 100 units high, x = 0 in the
   middle. The smallest television has 20 characters across: one big thing at a time.
   snd, amb and music: see js/engine/shows.js. Channels go round and round.

   Everything in here is invented by us: no real programme, brand, song or face.
   Kind, quiet, a little silly. Nothing flashes, nobody is hurt.
   To add one: one entry here. The remote finds it by itself.
   ======================================== */

const SHOWS = (function () {
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, TAU = Math.PI * 2, hash = (a, b) => WOL.ShowsArt.hash(a, b), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const OLD = { ink: '#22222a', cheek: 0 };                                   // for the pictures without colour

  /* ---------- Canal Naturaleza ---------- */

  const wild = [
    { long: 17, amb: [['water', 1.6, 2.4, 0.35], ['chirp', 2, 5, 0.6]], draw(P) {
      P.sky('#7fb8d8', '#ffd9a0', '#ffc48a'); P.sun(P.L * 0.45, 46 - 16 * P.u, 11, { rays: 0 }); P.hills(56, 18, '#8fa8b8', { seed: 2, wide: 70 }); P.hills(66, 12, '#5f8f6a', { seed: 5, wide: 50 });
      P.sea(70, '#ffd9b0', '#4f86a8', { flow: 5, glint: 0.6 }); P.ground(90, '#5f9a4a'); P.grass(93, '#7fbf5a', 12, { high: 13 });
      const x = P.key([[0, P.R + 30], [5, 22]]), w = P.t < 5 ? P.t * 1.3 : 0, down = P.k(6.5, 7.6) * (1 - P.k(10.5, 11.4)); P.critter(x, 93 + down * 3, 60, { kind: 'fox', col: '#e07a3a', walk: w, flip: false, turn: -0.8, lean: -down * 0.5, mood: down > 0.5 ? 'shut' : P.t > 12 ? 'wow' : 'smile', look: [-1, P.t > 12 ? -1 : 0.4] });
      if (down > 0.6) P.burst(7.6, x - 26, 82, 5, '#eaf6ff', { far: 9, long: 1.2 }); const b = P.lin(10.5, 16.5); if (b > 0 && b < 1) { P.bird(P.L - 12 + b * (P.W + 26), 30 - 8 * sin(b * 3.1), 17, { col: '#e8586a', fly: P.t * 2.2 }); }
    } },
    { long: 18, birds: true, amb: [['chirp', 1.4, 3, 0.9], ['leaves', 4, 7, 0.4]], snd: [[8.2, 'flip', 0.7], [12.4, 'giggle', 0.5, { she: 1 }]], draw(P) {
      P.sky('#a8dcf0', '#d8f2e0'); P.cloud(P.L * 0.5 + P.t * 1.4, 22, 44, '#ffffff', { edge: 0 }); P.bend(6, '#7a5038', P.L - 5, 78, 0, 70, P.R + 5, 76); for (const [x, y] of [[-46, 80], [40, 82], [54, 66], [-58, 66]]) P.oval(x, y, 9, 5, '#6fae52', x * 0.02);
      // Three on a branch, and there is always room for one more
      const push = P.k(8, 9), n = [-26, -4, 18], C = ['#4f9ad8', '#f0b840', '#7fc08a'], f = P.lin(5, 8.1); n.forEach((x, i) => { const d = push * (i === 0 ? -13 : i === 1 ? -9 : 12), hop = P.hop(8 + i * 0.12, 0.5, 9); P.bird(x + d, 72 - hop, 25, { col: C[i], flip: i === 2, mood: P.t > 8 && P.t < 9 ? 'oh' : P.t > 12 ? 'happy' : 'smile' }); });
      if (f > 0) P.bird(P.key([[5, P.R + 20], [8.1, 6]]), P.key([[5, 14], [8.1, 72]]) - P.hop(12.3, 0.5, 6), 18, { col: '#f0708a', fly: f < 1 ? P.t * 3 : 0, flip: true, mood: P.t > 12 ? 'happy' : 'smile' }); if (P.t > 12.4) P.rising(4, 46, { n: 2, high: 26, k: P.k(12.4, 13.4) });
    } },
    { long: 18, amb: [['water', 1.5, 2.2, 0.5]], snd: [[4.2, 'whale', 1], [8.4, 'splash', 0.9], [13, 'whale', 0.7]], draw(P) {
      P.sky('#2f5fa8', '#7fb8e0', '#ffe0c0'); P.cloud(P.R * 0.5 - P.t, 20, 40, '#eaf4ff', { edge: 0 }); const u = P.lin(4.5, 9), a = u * Math.PI, up = u > 0 && u < 1 ? sin(a) : 0; P.wave(68, '#3f7fb8', { high: 2.4, wide: 44, speed: 6 });
      if (up) P.at(-34 + u * 60, 84 - up * 46, 1, () => P.whale(0, 0, 58, { mood: 'happy' }), -0.7 + u * 1.5); P.burst(5, -30, 70, 9, '#e8f8ff', { far: 24, size: 3 }); P.burst(8.5, 30, 70, 14, '#e8f8ff', { far: 36, size: 3.4 });
      P.wave(78, '#2f6aa4', { high: 3, wide: 36, speed: 11, low: '#1d3f78' }); if (P.t > 11) P.whale(P.key([[11, P.L - 40], [18, P.R * 0.55]]), 78 + 2 * P.sin(1.5), 62, { mood: 'smile' }); if (P.t > 12.6) for (let i = 0; i < 5; i++) { const v = (P.t * 0.8 + i / 5) % 1; P.oval(P.key([[11, P.L - 40], [18, P.R * 0.55]]) + 12 + (i - 2) * 5 * v, 56 - 26 * v * (2 - v), 2.4, 2.4, 'rgba(234,248,255,' + (0.9 - v * 0.8).toFixed(2) + ')'); }
      P.wave(90, '#1f4f8c', { high: 3, wide: 50, speed: 16, low: '#14305f' });
    } },
    { long: 17, amb: [['breeze', 3, 6, 0.5], ['twinkle', 5, 9, 0.35]], draw(P) {
      P.sky('#141a48', '#3a3a7a', '#8a5a8a'); P.stars(26, { y: 60 }); P.moon(P.R * 0.55, 24, 12); P.hills(70, 16, '#4a3a72', { seed: 3, wide: 80 }); P.hills(82, 14, '#6a4a78', { seed: 8, wide: 96 });
      for (const [x, y, s] of [[P.L * 0.72, 84, 1], [P.R * 0.86, 88, 0.8]]) { P.line(9 * s, '#2f5a4e', [x, y], [x, y - 34 * s]); P.bend(6 * s, '#2f5a4e', x, y - 14 * s, x + 13 * s, y - 12 * s, x + 13 * s, y - 26 * s); P.bend(6 * s, '#2f5a4e', x, y - 9 * s, x - 11 * s, y - 8 * s, x - 11 * s, y - 20 * s); }
      P.falling(5, P.L * 0.6, 8, 70); P.falling(11, P.L * 0.2, 6, 60); const s = P.t > 5 && P.t < 8 || P.t > 11; P.critter(-4, 95, 54, { kind: 'fox', col: '#e8b878', ears: 0.4, sit: true, look: [0.7, -1], mood: s ? 'wow' : 'smile' }); P.critter(24, 95, 32, { kind: 'fox', col: '#f0c890', ears: 0.4, sit: true, look: [0.7, -1], mood: s ? 'wow' : 'sleep', lean: -0.08 }); if (P.t > 12.6) P.heart(18, 52 - P.k(12.6, 16) * 12, 5, '#ff8fa8', P.k(12.6, 13.4));
    } },
    { long: 18, amb: [['leaves', 1.6, 3, 0.7], ['chirp', 4, 8, 0.4]], snd: [[9.2, 'tock', 0.8], [9.9, 'tock', 0.7], [11.2, 'giggle', 0.4]], draw(P) {
      P.sky('#bfe4c8', '#e4f2c0'); for (let i = 0; i < 6; i++) { const x = P.L + (i + 0.5) * P.W / 6 + 6 * hash(i, 3); P.flat(x - 3, 10, 6, 76, '#8fb088'); } P.ground(82, '#6fa552'); P.tree(26, 86, 96, '#5a9a4a', { bark: '#7a5038', fruit: '#e8506a' });
      // An itch in the middle of the back
      const x = P.key([[0, P.L - 26], [4, 6]]), rub = P.t > 4.4 && P.t < 9.4, b = rub ? sin(P.t * 5) : 0; P.critter(x, 92 + b * 2.4, 66, { kind: 'bear', col: '#a8683e', walk: P.t < 4 ? P.t * 1.1 : 0, mood: P.t > 9.2 && P.t < 11 ? 'oh' : rub ? 'happy' : P.t > 11 ? 'laugh' : 'smile', arms: rub ? [1.2, 1.4] : P.t > 11.4 ? [0.6, 1.2] : [0, 0], look: P.t > 9.2 ? [0, -1] : [0, 0] });
      for (const [i, a, d] of [[0, 8.8, -4], [1, 9.5, 8]]) { const u = P.lin(a, a + 0.45); if (u > 0) { const r = P.lin(a + 0.45, a + 1.3); P.oval(x + d + d * 1.8 * r, 20 + u * u * 14 + r * r * 58 - sin(r * 3.1) * 12, 4.4, 4.4, '#e8506a'); } } if (P.t > 12) P.critter(P.L * 0.62, 94, 30, { kind: 'mouse', mood: 'laugh', arms: [1.6, 1.6], up: abs(sin(P.t * 5)) * 4 });
    } }
  ];

  /* ---------- Canal Cocina ---------- */

  const kitchen = (P, warm) => { P.sky(warm ? '#ffd9a8' : '#ffe4c0', '#f4b890'); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) P.flat(P.L + (i + (j % 2) / 2) * P.W / 5 + 1.4, 6 + j * 15, P.W / 5 - 2.8, 12.4, j % 2 ? '#fff0d8' : '#fbe0c0', 1.5); };
  const counter = P => { P.flat(P.L - 9, 72, P.W + 18, 5, '#8a4a3a'); P.flat(P.L - 9, 77, P.W + 18, 30, '#c8684e'); for (let i = 0; i < 4; i++) P.flat(P.L + i * P.W / 4 + 3, 82, P.W / 4 - 6, 24, '#d8785a', 2); };
  const chef = (P, x, y, o) => P.critter(x, y, 62, Object.assign({ kind: 'bear', col: '#c8895a', hat: 'chef', apron: '#fff4ec' }, o));
  const cook = [
    { long: 14, amb: [['tock', 0.3, 0.42, 0.45]], snd: [[10.2, 'win', 0.4]], draw(P) {
      kitchen(P); const cut = clamp(P.t - 1, 0, 9), a = P.t > 1 && P.t < 10 ? abs(sin(P.t * 7)) : 0; chef(P, -8, 82, { arms: [0.2, 0.5 + a * 0.5], mood: P.t > 10 ? 'happy' : 'smile', look: [0.5, 0.8] }); counter(P); P.flat(-2, 67, 50, 5, '#e8c08a', 1.5);
      const l = 34 * (1 - cut / 9); P.shape('#f08a3a', [46 - l, 58], [46, 61], [46, 65], [46 - l, 67]); if (l > 3) for (const d of [-3, 0, 3]) P.line(2, '#5fa048', [45, 63], [52, 63 + d * 1.6]); for (let i = 0; i < Math.floor(cut * 1.1); i++) P.oval(-2 + (i % 5) * 5, 65 - Math.floor(i / 5) * 3.4, 3.3, 3, '#ffa04a');
      P.at(15 + 26 * cut / 9, 52 + a * 9, 1, () => { P.flat(-2, -7, 4, 17, '#dfe6ee', 1); P.flat(-2, -15, 4, 9, '#6a4038', 1); }); if (P.t > 10.2) P.burst(10.2, 6, 58, 7, '#fff0a8', { far: 26, heart: 0 });
    } },
    { long: 19, amb: [['bubble', 0.5, 1.1, 0.7, { low: 1 }]], snd: [[2.6, 'splash', 0.35], [4, 'splash', 0.35], [5.4, 'splash', 0.35], [9.6, 'sip', 0.8], [14, 'twinkle', 0.6]], draw(P) {
      kitchen(P, 1); const s = P.k(8, 9.4), m = P.t < 8 ? 'smile' : P.t < 11 ? 'shut' : P.t < 13.8 ? 'hmm' : 'love'; chef(P, -26, 82, { arms: [0, 0.9 + s * 0.5], mood: m, look: [0.8, 0] }); counter(P); P.fire(22, 73, 8); P.pot(22, 70, 40, '#d85a4e', { steam: 1 });
      // The tomato, the onion and the star jump in by themselves, one after the other
      [['#e8483e', 1.6], ['#f4ead8', 3], ['#ffd45a', 4.4]].forEach(([col, a], i) => { const u = P.lin(a, a + 1.05); if (u > 0 && u < 1) { const x = P.R + 6 - u * (P.R - 16), y = 60 - sin(u * 3.14) * 46 - u * 14; if (i === 2) P.star(x, y, 8, col, u * 6); else { P.ball(x, y, 7, col); P.oval(x, y - 7, 3, 2, '#5fa048'); } } P.burst(a + 1.05, 22, 46, 6, '#ffd0b0', { far: 14 }); });
      if (P.t > 7) { const a = P.t < 8 ? 0 : s; P.at(-2 + (1 - a) * 16, 47 - a * 6, 1, () => { P.line(3, '#b07a4a', [0, 0], [17, -2]); P.oval(-2, 0.6, 5, 3, '#c88a54'); }); } if (P.t > 12 && P.t < 14) { const u = P.lin(12, 14); for (let i = 0; i < 5; i++) P.star(16 + i * 3, 12 + ((u * 2 + i * 0.2) % 1) * 32, 2.6, '#fff6d8', u * 4); } if (P.t > 14) P.rising(-20, 30, { n: 3, high: 26, k: P.k(14, 14.6) });
    } },
    { long: 17, amb: [['sizzle', 1.6, 2.4, 0.4]], snd: [[2.4, 'flip', 0.8], [5.6, 'flip', 1], [11, 'tock', 0.9], [12, 'giggle', 0.6]], draw(P) {
      kitchen(P); const a = P.hop(2.3, 0.4, 1) + P.hop(5.5, 0.4, 1.4), lost = P.t > 6.6 && P.t < 10.6; chef(P, -10, 82, { arms: [P.t > 11 ? 1.7 : 0.1, 0.9 + a * 0.6], mood: P.t > 12 ? 'laugh' : P.t > 11 ? 'oh' : lost ? 'hmm' : 'smile', look: lost ? [sin(P.t * 1.6), -1] : [0.7, P.t > 5.6 ? -0.8 : 0] }); counter(P); P.fire(30, 73, 7);
      P.line(4, '#4a3a4a', [10, 60 - a * 9], [22, 62 - a * 9]); P.flat(18, 59 - a * 9, 27, 6, '#3a3444', 3); const cake = (x, y, r) => P.at(x, y, 1, () => { P.oval(0, 1, 11, 4.4, '#a8642e'); P.oval(0, 0, 10, 3.4, '#f4c070'); P.oval(-2, -0.8, 5, 1.6, '#ffe0a0'); }, r);
      if (P.t < 2.4) cake(31, 58, 0); else if (P.t < 3.6) { const u = P.lin(2.4, 3.6); cake(31, 58 - sin(u * 3.14) * 40, u * TAU); } else if (P.t < 5.6) cake(31, 58, 0); else if (P.t < 6.6) cake(31 - P.lin(5.6, 6.6) * 10, 58 - P.lin(5.6, 6.6) * 100, P.t * 7); else if (P.t > 10.3 && P.t < 11) cake(-9, -20 + P.lin(10.3, 11) * 36, 0); else if (P.t >= 11) { cake(-8, 16.4 + abs(sin(P.t * 9)) * 2 * (1 - P.k(11, 12)), -0.12); }
    } },
    { long: 16, snd: [[3.6, 'clink', 0.8], [4.4, 'twinkle', 0.8], [7, 'clap', 0.7]], draw(P) {
      kitchen(P, 1); const o = P.k(3.4, 4.4); chef(P, -30, 82, { arms: [0.2, 0.8 + o * 0.9], mood: P.t > 4 ? 'happy' : 'smile' }); counter(P); P.oval(18, 71, 25, 4.4, '#f4eef4'); P.oval(18, 70.4, 19, 2.8, '#dcd4e4');
      if (o > 0) { P.glow(18, 58, 34 * o, '#ffe6a0', 0.7 * o); for (const [x, y] of [[8, 66], [28, 66], [18, 66], [13, 59], [23, 59], [18, 52]]) { P.ball(x, y, 6, '#fff0d0'); P.bend(1.5, '#d8a878', x - 2.6, y - 2, x, y - 5, x + 2.6, y - 2); } P.steam(18, 48, 26, o); } P.at(18, 70 - o * 44, 1, () => { const c = P.c; c.fillStyle = '#7a86a0'; c.beginPath(); c.arc(0, 0, 24, Math.PI, 0); c.fill(); c.fillStyle = '#c4d0e0'; c.beginPath(); c.arc(0, -1, 21.6, Math.PI, 0); c.fill(); P.oval(-9, -11, 4, 6, '#f4f8ff', 0.6); P.oval(0, -25, 3.4, 3, '#8f9ab0'); }, o * 0.3);
      const m = P.k(5.4, 6.4); P.critter(P.R - 12, 104 - m * 8, 40, { kind: 'mouse', mood: 'love', arms: [1, 1].map((v, i) => 0.8 + 0.7 * abs(sin(P.t * 9 + i))), look: [-1, -0.4] }); if (P.t > 7) P.rising(P.R - 14, 50, { n: 3, high: 28, k: P.k(7, 8) });
    } }
  ];

  /* ---------- Canal Dibujitos: a hare in a hurry and a turtle who is not ---------- */

  const HARE = { kind: 'rabbit', col: '#fff4ee', ear: '#f4dce0', dress: '#5fa8e0' }, TORT = { kind: 'turtle', col: '#a8d478', hat: 'party' }, meadow = (P, s) => { P.sky('#8fd8f4', '#d4f4e0'); P.cloud(P.L * 0.5 - (s || 0) * 0.3, 20, 40, '#ffffff', { edge: '#b8dcf0' }); P.hills(66, 20, '#a8dc84', { seed: 4, wide: 74, scroll: s || 0 }); P.ground(82, '#7cc45e', '#5aa04a'); };
  const toons = [
    { long: 15, out: 'cut', snd: [[3, 'flip', 0.7], [6.8, 'pop', 0.8], [9, 'giggle', 0.5]], draw(P) {
      meadow(P); const x = P.key([[0, P.L - 24], [2.8, -18]]); const got = P.k(6.4, 7), up = P.k(10, 14.6); P.critter(x, 92, 56, Object.assign({}, HARE, { walk: P.t < 2.8 ? P.t * 2 : 0, up: P.t < 2.8 ? abs(sin(P.t * 7)) * 8 : P.hop(9, 0.5, 9), mood: P.t > 10.6 ? 'wow' : P.t > 5 ? 'happy' : 'smile', arms: P.t > 3 && P.t < 7 ? [0, 1.1] : P.t > 10.6 ? [1.6, 1.6] : [0, 0], look: P.t > 10.6 ? [0.8, -1] : [0.7, 0] }));
      const y = 92 - up * 74; P.critter(26, y, 46, Object.assign({}, TORT, { mood: P.t > 10.4 ? 'oh' : P.t > 7 ? 'happy' : 'sleep', arms: [0, got * 1.6], look: P.t > 10 ? [-0.6, 1] : [-0.5, 0], shadow: up > 0.05 ? 0 : 1 })); const bx = P.t < 3 ? x + 14 : x + 15 + got * 22, by = P.t < 6.4 ? 34 : y - 62; P.balloon(bx, by, 13, '#f0506e', { long: 2.4, dx: 0 });
    } },
    { long: 16, out: 'cut', amb: [['breeze', 3, 5, 0.5]], snd: [[5, 'chirp', 0.9], [9.6, 'chirp', 0.7]], draw(P) {
      P.sky('#6fc4f0', '#c8ecf8'); for (let i = 0; i < 4; i++) P.cloud(((i * 57 - P.t * (6 + i * 3)) % (P.W + 70) + P.W + 70) % (P.W + 70) + P.L - 35, 20 + i * 22, 34 + i * 8, '#ffffff', { edge: '#b0d8f0' }); const s = 3 * P.sin(1.1), l = P.sin(1.1, 0.12); P.at(s, 0, 1, () => { P.balloon(4, 20, 15, '#f0506e', { long: 2.1, dx: 0 }); P.critter(-2, 86, 44, Object.assign({}, TORT, { arms: [0, 1.75], mood: P.t > 6 ? 'laugh' : 'happy', look: [0.2, 0.6], shadow: 0 })); P.critter(-4, 122, 46, Object.assign({}, HARE, { arms: [1.8, 1.8], mood: P.t > 10 ? 'wow' : 'oh', shadow: 0, look: [0, P.t > 10 ? -1 : 1] })); }, l);
      const b = P.lin(3, 5.2); if (b > 0) P.bird(P.key([[3, P.R + 16], [5.2, s + 5]]) + (b >= 1 ? 0 : 0), P.key([[3, 30], [5.2, 6]]), 16, { col: '#ffc84a', fly: b < 1 ? P.t * 3 : 0, flip: true, mood: 'happy' }); if (P.t > 10) P.say(24, 40, '!', { pop: P.pop(10) });
    } },
    { long: 19, out: 'iris', snd: [[3.6, 'puff', 0.8], [4.6, 'giggle', 0.6], [9, 'win', 0.6], [12, 'giggle', 0.6, { she: 1 }]], draw(P) {
      meadow(P, 40); const d = P.k(0, 3.4), y = 78 - (1 - d) * 74, b = P.hop(3.6, 0.5, 8) + P.hop(4.1, 0.4, 4); P.ball(0, 84, 36, '#f4d06a', 15, 0.4); for (let i = 0; i < 9; i++) P.line(2.2, '#d8a840', [-30 + i * 7.4, 88 - 6 * sin(i)], [-26 + i * 7.4, 80 - 5 * sin(i * 2)]);
      P.balloon(16, y - 62 - P.k(5, 9) * 70, 13, '#f0506e', { long: 2.2 }); P.critter(-15, y - b, 50, Object.assign({}, HARE, { sit: true, mood: P.t > 4.6 ? 'laugh' : 'oh', arms: P.t > 4.6 ? [0.8, 0.8] : [1.7, 1.7] })); P.critter(15, y - b * 0.8, 42, Object.assign({}, TORT, { sit: true, mood: P.t > 4.6 ? 'laugh' : 'happy', arms: P.t > 9 ? [1.2, 0.4] : [0.4, 1.6] })); P.burst(3.6, 0, 76, 14, '#ffe48a', { far: 34 }); if (P.t > 9) P.heart(0, 34 - 4 * P.k(9, 12), 9 * P.pop(9), '#ff6f98'); P.focus = [0, 62];
    } }
  ];

  /* ---------- Canal Estrellas ---------- */

  const night = P => { P.sky('#0e1238', '#232460', '#5a3f80'); P.stars(34, { y: 78, drift: -0.5 }); };
  // [x, y] of the stars, and which belong together
  const SIGNS = [{ s: [[-30, 30], [-15, 16], [0, 30], [15, 16], [30, 30], [22, 52], [0, 74], [-22, 52]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] }, { s: [[-24, 18], [-12, 32], [12, 32], [24, 18], [27, 52], [12, 70], [-12, 70], [-27, 52], [-10, 50], [10, 50]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] }];
  const sign = (P, q) => { q.l.forEach(([a, b], i) => { const k = P.k(1.5 + i * 0.75, 2.3 + i * 0.75), A = q.s[a], B = q.s[b]; if (k > 0) P.line(1.7, 'rgba(190,210,255,.75)', A, [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]); }); q.s.forEach(([x, y], i) => { P.glow(x, y, 8, '#c8d8ff', 0.4); P.star(x, y, 4.4 + 0.7 * sin(P.T * 2 + i), '#fff4d0'); }); };
  const stars = [
    { long: 15, amb: [['twinkle', 3, 6, 0.6]], snd: [[8, 'chirp', 0.3]], draw(P) {
      night(P); P.falling(8, P.L * 0.7, 10, 80); P.hills(88, 10, '#1a1638', { seed: 6, wide: 90 }); P.telescope(14, 92, 54); const s = P.t > 8 && P.t < 11; P.critter(-16, 92, 50, { kind: 'cat', col: '#6a6488', belly: '#c8c0dc', mood: s ? 'wow' : 'smile', look: [0.9, -0.8], scarf: '#e8586a', arms: [0, s ? 1.6 : 0.9] }); if (P.t > 11) P.say(-10, 44, 'star', { pop: P.pop(11), side: -1 });
    } },
    { long: 13, amb: [['twinkle', 2.4, 4, 0.5]], draw(P) { night(P); sign(P, SIGNS[0]); const k = P.k(8.4, 10); if (k > 0) P.heart(0, 44, 30 * k, '#ff7f9f', 0.35 * k); } },
    { long: 14, amb: [['twinkle', 2.4, 4, 0.5]], snd: [[9.4, 'meow', 0.8]], draw(P) { night(P); sign(P, SIGNS[1]); const k = P.k(8.6, 9.8); if (k > 0) P.alpha(k, () => { P.face(0, 50, 30, { mood: P.t > 11 ? 'happy' : 'smile', ink: '#e8ecff', cheek: '#ff9ab8' }); for (const d of [-1, 1]) for (const y of [56, 62]) P.line(1.7, 'rgba(232,236,255,.8)', [d * 18, y], [d * 34, y + (y - 59) * 0.8]); }); } },
    { long: 20, amb: [['twinkle', 4, 7, 0.4]], draw(P) { P.old(0); } },
    { long: 19, amb: [['twinkle', 3, 6, 0.5]], snd: [[6, 'yawn', 0.3], [12, 'giggle', 0.3]], draw(P) {
      P.sky('#120f33', '#2a1f58', '#4a2a6a'); P.stars(36, { y: 100, drift: -3 }); const x = i => P.R + 30 + i * 74 - P.t * 15; for (const [i, y, r, col, mood] of [[0, 34, 14, '#ff9a72', 'sleep'], [1, 60, 21, '#7fd8c8', 'happy'], [2, 38, 25, '#f0c870', 'smile']]) { const X = x(i), Y = y + 3 * P.sin(0.8, 1, i); P.glow(X, Y, r * 1.8, col, 0.25); if (i !== 1) { P.oval(X, Y, r * 1.8, r * 0.44, '#ffe4b8', -0.25); P.oval(X, Y - 1, r * 1.5, r * 0.26, '#3a2456', -0.25); } P.ball(X, Y, r, col, r, 0.8); if (i !== 1) P.bend(3.4, '#ffe4b8', X - r * 1.7, Y + r * 0.44, X, Y + r * 0.66, X + r * 1.74, Y - r * 0.42); P.face(X, Y - 1, r, { mood }); } if (P.t > 5) P.rising(x(0) + 10, 20, { n: 2, note: 0, high: 14, size: 3, col: '#cfd8ff' });
    } }
  ];

  /* ---------- Canal del Tiempo: it tells the weather she came from ---------- */

  const WEATHER = {
    'sunny-bliss': ['SOL Y CARIÑO', P => P.sun(0, 0, 9, { mood: 'happy' })], 'clear-sky': ['CIELO CLARITO', P => { P.sun(6, -5, 7, { rays: 0 }); P.cloud(-2, 5, 26, '#ffffff'); }], 'heart-rain': ['LLUVIA DE AMOR', P => { P.cloud(0, -5, 28, '#c8c4dc'); for (let i = 0; i < 4; i++) P.heart(-10 + i * 7, 5 + (P.T * 9 + i * 5) % 12, 3.4, '#ff6f98'); }], 'love-snow': ['NIEVE SUAVECITA', P => { P.cloud(0, -5, 28, '#eef2ff'); for (let i = 0; i < 5; i++) P.oval(-11 + i * 5.5 + sin(P.T + i), 5 + (P.T * 5 + i * 4.7) % 13, 1.9, 1.9, '#ffffff'); }],
    'rose-petals': ['PÉTALOS DE ROSA', P => { for (let i = 0; i < 7; i++) P.oval(-13 + i * 4.4, -9 + (P.T * 6 + i * 6.1) % 22, 3.4, 2, i % 2 ? '#e8486a' : '#ff8fa8', P.T + i); }], 'cherry-blossoms': ['FLOR DE CEREZO', P => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + P.T * 0.2; P.oval(cos(a) * 6.4, sin(a) * 6.4, 5, 4, '#ffb8d0', a); } P.oval(0, 0, 3.4, 3.4, '#f0608a'); }], 'starry-romance': ['NOCHE DE ESTRELLAS', P => { P.moon(-3, 0, 9); P.star(11, -7, 4); P.star(8, 8, 3); }]
  };
  const now = () => WEATHER[WOL.Shows && WOL.Shows.weather] || WEATHER['love-snow'], map = P => { P.sky('#4a8fc8', '#7fc4dc'); for (let i = 1; i < 6; i++) P.line(1, 'rgba(255,255,255,.22)', [P.L, i * 18], [P.R, i * 18]); P.shape('#b8884a', [-52, 34], [-30, 16], [-4, 22], [14, 12], [42, 20], [54, 42], [40, 66], [16, 62], [2, 78], [-24, 70], [-46, 60]); P.shape('#f4dc9a', [-50, 33], [-29, 18], [-4, 24], [14, 14], [40, 22], [51, 42], [38, 63], [15, 59], [1, 74], [-23, 67], [-44, 58]); };
  const frog = (P, x, y, s, o) => P.critter(x, y, s, Object.assign({ kind: 'frog', col: '#7fc45a', belly: '#e4f4b8', scarf: '#e0506a' }, o));
  const weather = [
    { long: 13, snd: [[0.6, 'win', 0.4]], draw(P) { map(P); const w = now(), L = [[-28, 40], [4, 32], [30, 48]]; L.forEach(([x, y], i) => { const k = P.pop(1 + i * 0.9); if (k > 0) P.at(x, y + P.sin(1.4, 1.2, i * 2), 0.92 * k, w[1]); }); P.word('EL TIEMPO', 0, 90, '#fff6e0', { a: P.k(0.4, 1.2), size: 12, plate: 1 }); } },
    { long: 16, amb: [['hum', 4, 7, 0.4]], draw(P) { map(P); const w = now(); frog(P, -26, 98, 74, { arms: [0, 1.15 + 0.12 * P.sin(3)], mood: P.t > 9 ? 'happy' : 'smile', look: [0.9, -0.4] }); P.at(27, 36, 1.7, w[1]); P.word(w[0], 0, 92, '#fff6e0', { a: P.k(1, 2), size: 9, plate: 1 }); } },
    { long: 16, snd: [[4, 'pop', 0.7], [6, 'pop', 0.7], [8, 'twinkle', 0.7]], draw(P) { P.sky('#ffb8a0', '#ffd8b0'); P.word('MAÑANA', 0, 12, '#fff6e0', { a: P.k(0.3, 1), size: 11, plate: 1 }); for (const [x, a, n] of [[-36, 2, 1], [0, 4, 2], [36, 6, 3]]) { const k = P.pop(a); if (k <= 0) continue; P.at(x, 46, k, () => { P.flat(-16, -20, 32, 42, '#8a4a6a', 4); P.flat(-15, -19, 30, 40, '#fff4e8', 3.4); if (n === 1) P.sun(0, 0, 7, { mood: 'smile' }); else if (n === 2) P.umbrella(0, 12, 26, '#e8586a'); else P.heart(0, 0, 11 + P.sin(3), '#f0507a'); }); } frog(P, P.key([[7, P.R + 26], [9, 22]]), 104, 44, { walk: P.t < 9 ? P.t * 1.4 : 0, mood: 'love', arms: P.t > 9 ? [1.4, 1.4] : [0, 0], turn: -0.5 }); P.word('100% DE BESOS', 0, 90, '#fff6e0', { a: P.k(8, 9), size: 9, plate: 1 }); } }
  ];

  /* ---------- Canal Música: the old tunes of this house, and what they look like ---------- */

  let score = null;
  const tunes = () => { if (score) return score; let at = 0; score = TUNES.filter(t => ['cuna', 'gymnopedie', 'canon', 'romance', 'estrellita', 'elisa'].includes(t.id)).map(t => { const l = Tunes.notes(t), q = { t, l, at: at + 2, long: 0 }; q.long = Math.min(48, l.reduce((m, n) => Math.max(m, n.b + n.len), 0) * t.beat); at += q.long + 5; q.end = at; return q; }); return score; };
  const playing = T => { const l = tunes(), all = l[l.length - 1].end; T = ((T % all) + all) % all; return [l.find(q => T < q.end), T]; };
  const music = [{ long: 280, out: 'cut', draw(P) {
    const [q, T] = playing(P.T), beat = (T - q.at) / q.t.beat, C = [['#241a50', '#7a3f8a'], ['#143a52', '#3f8a8a'], ['#4a1f3f', '#c8606a'], ['#1f2f5a', '#6a7ac8'], ['#3a2a50', '#d8886a'], ['#1a3a3a', '#7aa860']][tunes().indexOf(q) % 6]; P.sky(C[0], C[1]);
    const near = q.l.filter(n => n.b > beat - 3 && n.b < beat + 5 && n.b * q.t.beat < q.long), lo = 43, x = b => (b - beat) * 13 - 16, y = n => 80 - (n - lo) * 1.75; let hit = 0; for (const n of near) if (n.b <= beat && beat - n.b < 1) hit = Math.max(hit, 1 - (beat - n.b)); P.glow(-16, 48, 44 + 8 * hit, '#fff0c0', 0.14 + 0.14 * hit);
    for (let i = 0; i < 5; i++) P.bend(1.3, 'rgba(255,240,220,.3)', P.L, 30 + i * 11 + 3 * P.sin(0.7, 1, i), 0, 30 + i * 11 - 4 * P.sin(0.6, 1, i), P.R, 30 + i * 11 + 3 * P.sin(0.8, 1, i + 2));
    for (const n of near) { const X = x(n.b), on = n.b <= beat, k = on ? 1 - (beat - n.b) / 3 : 1, r = (n.h === 'right' ? 4.6 : 3.4) * (on && beat - n.b < 0.5 ? 1.5 : 1), Y = y(n.n) - (on ? (beat - n.b) * 7 : 0); P.alpha(k, () => { if (on) P.glow(X, Y, r * 2.6, '#fff0c0', 0.5); P.oval(X, Y, r + 0.6, r * 0.8 + 0.6, 'rgba(30,12,40,.5)'); P.oval(X, Y, r, r * 0.8, n.h === 'right' ? '#ffe08a' : '#ff9ab8'); if (n.h === 'right') P.line(1.5, '#ffe08a', [X + r * 0.8, Y], [X + r * 0.8, Y - 10]); }); }
    P.critter(P.L + 17, 103, 40, { kind: 'cat', col: '#3a2c54', belly: '#6a5a88', mood: 'happy', lean: 0.1 * P.sin(3.1416 / q.t.beat / 2), arms: [0.4, 0.4], edge: '#1c1230' }); const name = P.k(0, 0.01) && T > q.at - 2 && T < q.at + 6; if (name) P.word(q.t.name.normalize('NFC').toUpperCase(), 0, 10, '#fff6e0', { a: clamp(Math.min(T - q.at + 2, q.at + 6 - T), 0, 1), size: 8, plate: 1 });
  } }];
  const notes = (a, b) => { const out = [], [q, T] = playing(b), d = b - a, t1 = (T - q.at) / q.t.beat, t0 = t1 - d / q.t.beat; for (const n of q.l) if (n.b > t0 && n.b <= t1 && n.b * q.t.beat < q.long) out.push({ n: n.n, on: q.t.on === 'guitar' ? 'string' : 'piano', power: n.h === 'right' ? 0.8 : 0.45, wait: 0 }); return out; };

  /* ---------- Canal Chimenea ---------- */

  const hearth = [{ long: 60, out: 'cut', amb: [['crackle', 0.6, 2.2, 0.8], ['purr', 7, 12, 0.6]], snd: [[24, 'yawn', 0.2], [44, 'crackle', 1]], draw(P) {
    P.sky('#3a1c22', '#5a2a26'); for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) P.flat(P.L - 8 + (i + (j % 2) / 2) * P.W / 6 + 1, j * 13 + 1, P.W / 6 - 2, 11, (i * 3 + j * 5) % 4 ? '#6a3430' : '#7a4038', 1); const c = P.c; c.fillStyle = '#1c0a14'; c.beginPath(); c.moveTo(-46, 90); c.lineTo(-46, 44); c.quadraticCurveTo(0, 8, 46, 44); c.lineTo(46, 90); c.fill(); P.glow(0, 70, 58, '#ff8a3c', 0.75 + 0.05 * P.sin(2.3));
    const f = 1 + 0.35 * P.k(43.6, 44.2) * (1 - P.k(45, 49)); P.line(8, '#5a3226', [-26, 88], [22, 83]); P.line(8, '#6f4030', [26, 88], [-20, 82]); P.fire(0, 84, 38 * f); P.fire(-17, 86, 22); P.fire(18, 86, 24); for (let i = 0; i < 5; i++) { const u = (P.t * 0.3 + i / 5) % 1; P.oval((hash(i, 9) - 0.5) * 40 + 6 * sin(u * 5 + i), 74 - u * 58, 1.7, 1.7, 'rgba(255,200,110,' + (1 - u).toFixed(2) + ')'); }
    P.flat(P.L - 9, 89, P.W + 18, 14, '#4a2420'); const y = P.t > 23.4 && P.t < 27, X = P.R - 24, br = 1 + 0.05 * P.sin(1.5); P.oval(X, 93, 22, 5, '#2a1218'); P.ball(X, 86, 18, '#e09a52', 9 * br, 0.5); P.ball(X - 14, 82, 9.6, '#e09a52', 8.6); for (const d of [-1, 1]) P.shape('#c07838', [X - 14 + d * 3, 75], [X - 14 + d * 8, 67], [X - 14 + d * 9.4, 78]); P.face(X - 14, 83, 9.4, { mood: y ? 'wow' : 'sleep' }); P.bend(4.4, '#c07838', X + 15, 88, X + 22, 96, X, 95);
  } }];

  /* ---------- Canal Acuario ---------- */

  const deep = P => { P.sky('#2fa8c0', '#1a6a9c', '#123f78'); for (let i = 0; i < 4; i++) P.beam(P.L + P.W * (i + 0.5) / 4 + 6 * P.sin(0.3, 1, i), -14, 1.5 + 0.06 * P.sin(0.4, 1, i), 0.09, 120, '#c8fff0', 0.2); P.ground(88, '#e8cf94', '#b8985f'); for (const [x, h, k] of [[-46, 40, 0], [-38, 28, 1], [44, 46, 2], [52, 30, 3]]) for (const d of [-3, 2]) P.bend(4.4, d < 0 ? '#2f8a5a' : '#4fae6a', x + d, 90, x + d + 7 * P.sin(0.9, 1, k), 90 - h * 0.5, x + d + 9 * P.sin(0.9, 1, k + 1), 90 - h); };
  const water = [
    { long: 24, amb: [['bubble', 0.6, 1.6, 0.8]], draw(P) {
      deep(P); P.castle(18, 90, 40, '#d8a0b8'); [['#ff9a4a', 26, 30, 8], ['#ffd84a', 20, 52, 11], ['#f0708a', 24, 70, 6.5], ['#7ad8f0', 15, 18, 14]].forEach(([col, s, y, v], i) => { const w = P.W + 60, d = i % 2 ? -1 : 1, x = ((P.t * v + i * 47) % w) - w / 2; P.fish(x * d, y + 4 * P.sin(0.9, 1, i * 2), s, { col, flip: d < 0, seed: i }); }); P.bubbles(9, { x: 18, wide: 14, y: 60, high: 66 });
    } },
    { long: 20, amb: [['bubble', 0.8, 1.8, 0.7, { low: 1 }]], snd: [[9, 'giggle', 0.4]], draw(P) {
      deep(P); const x = P.key([[0, P.L - 26], [8, 0], [12, 0], [20, P.R + 30]]); P.fish(x, 48 + 4 * P.sin(1), 50, { col: '#ff9a4a', mood: P.t > 8 && P.t < 12 ? 'love' : 'smile', quick: 3 }); for (let i = 0; i < 5; i++) P.fish(x - 34 - i * 11 - (i % 2) * 5, 40 + (i * 13) % 34 + 3 * P.sin(1.4, 1, i), 13, { col: '#ffc060', seed: i, quick: 8 }); P.bubbles(8); if (P.t > 8 && P.t < 13) P.rising(x + 18, 30, { n: 2, high: 24, k: P.k(8, 8.6) * (1 - P.k(12, 13)) });
    } },
    { long: 22, amb: [['bubble', 0.7, 1.8, 0.7]], snd: [[6, 'pop', 0.6], [12, 'pop', 0.6]], draw(P) {
      deep(P); const j = (x, y, s, col, i) => { const u = 0.5 + 0.5 * P.sin(1.6, 1, i), w = s * (0.9 + 0.2 * u); for (const d of [-0.5, -0.17, 0.17, 0.5]) P.bend(2.6, col, x + d * w, y, x + d * w + 5 * P.sin(1.4, 1, i + d * 6), y + s * 0.6, x + d * w - 4 * P.sin(1.2, 1, i + d * 5), y + s * 1.2); const c = P.c; c.fillStyle = col; c.beginPath(); c.arc(x, y, w * 0.8, Math.PI, 0); c.fill(); P.oval(x, y, w * 0.8, s * 0.16, col); P.face(x, y - s * 0.24, s * 0.6, { mood: 'calm' }); };
      j(-26, 44 - P.t * 0.9 - 4 * P.sin(1.6, 1, 0), 22, '#f0a0d0', 0); j(20, 60 - P.t * 0.7 - 4 * P.sin(1.6, 1, 2), 16, '#b0a8f8', 2); P.crab(P.key([[2, P.R + 20], [9, 6], [13, 6], [21, P.L - 24]]), 93, 30, { walk: P.t < 9 || P.t > 13 ? P.t * 1.5 : 0, arms: P.t > 9 && P.t < 13 ? [1.4, 1.4] : [0.6, 0.6], mood: 'happy' }); P.bubbles(8);
    } }
  ];

  /* ---------- Canal Viajes: postcards from places nobody has found yet ---------- */

  const post = (name, long, snd, amb, inside) => ({ long, snd: [[0.8, 'page', 0.8]].concat(snd), amb, draw(P) {
    P.sky('#d8b088', '#b88a64'); const u = P.k(0.2, 1.3), a = -0.05 + (1 - u) * 0.4, w = P.W - 18; P.at(0, 48 - (1 - u) * 110, 1, () => { P.flat(-w / 2 + 2, -39, w, 82, 'rgba(60,26,30,.35)'); P.flat(-w / 2, -42, w, 82, '#fff8ea'); const c = P.c; c.save(); c.beginPath(); c.rect(-w / 2 + 4, -38, w - 8, 60); c.clip(); c.translate(0, -48); const L = P.L, R = P.R; inside(P); P.L = L; P.R = R; c.restore(); P.flat(w / 2 - 17, 25, 12, 13, '#e0506a'); P.heart(w / 2 - 11, 32, 4, '#fff4ea'); }, a); P.word(name, -5, 48 + 31, '#8a3a4a', { a: P.k(1.5, 2.4), size: 8 });
  } });
  const trips = [
    post('ISLA COSQUILLA', 13, [[6, 'giggle', 0.5]], [['water', 1.8, 2.6, 0.4]], P => { P.sky('#7fd4f0', '#ffe8c0'); P.sun(P.R * 0.5, 26, 9, { rays: 0 }); P.sea(50, '#5fc8d8', '#2f8fb8'); P.oval(-6, 66, 40, 12, '#f0d898'); P.bend(5, '#8a5a3a', -14, 62, -10, 40, 0, 28); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.12 * P.sin(1.6, 1, i); P.bend(4, '#4fa858', 0, 28, cos(a) * 12, 22 + sin(a) * 6, cos(a) * 21, 32 + sin(a) * 9); } P.crab(16, 64, 20, { mood: 'laugh', arms: [1.4 + 0.3 * P.sin(6), 1.4 - 0.3 * P.sin(6)] }); }),
    post('MONTE MERENGUE', 13, [[5.5, 'puff', 0.6]], [['breeze', 3, 5, 0.5]], P => { P.sky('#8fb8f0', '#ffd8e4'); const c = P.c; for (const [x, s, k] of [[-34, 0.8, '#ffe4ec'], [30, 0.9, '#fff0e0'], [0, 1.25, '#ffffff']]) for (let i = 0; i < 4; i++) P.ball(x + 1.5 * sin(i * 2), 68 - i * 12 * s, (24 - i * 5.4) * s, k, (10 - i) * s, 0.5); c.fillStyle = '#e0506a'; P.oval(1, 13, 5, 5, '#e0405a'); P.critter(P.key([[2, -48], [10, -14]]), 72 - 14 * P.k(4, 10), 22, { kind: 'mouse', scarf: '#4a8fd8', walk: P.t * 1.4, mood: 'happy' }); P.snow(12, { speed: 6 }); }),
    post('PUERTO FAROLITO', 13, [[5, 'bell', 0.25]], [['water', 1.8, 2.6, 0.4]], P => { P.sky('#1d2a66', '#7a4f8f', '#f09a7a'); P.stars(16, { y: 40 }); P.sea(54, '#7a5a90', '#25306a'); for (let i = 0; i < 4; i++) { P.house(P.L + 18 + i * 19, 57, 24, { roof: ['#b8505a', '#4a6fa8', '#c88a3a', '#5a8a5a'][i], smoke: 0 }); P.line(2, 'rgba(255,214,130,.6)', [P.L + 18 + i * 19, 61], [P.L + 18 + i * 19, 70 + 2 * P.sin(2, 1, i)]); } P.lighthouse(P.R * 0.66, 60, 46, { ang: P.T * 0.4 }); P.boat(P.key([[0, 40], [13, -8]]), 68 + P.sin(1.6), 20, { flip: true }); }),
    post('VALLE BOSTEZO', 14, [[4, 'yawn', 0.5], [8, 'yawn', 0.4, { she: 1 }]], [['leaves', 3, 5, 0.4]], P => { P.sky('#ffd0a0', '#f0a0a8'); P.sun(0, 44 + P.k(6, 13) * 12, 14, { mood: P.t > 4 && P.t < 5.6 ? 'wow' : 'sleep', rays: 0 }); P.hills(60, 24, '#8fae78', { seed: 1, wide: 58 }); P.hills(70, 16, '#6f9a68', { seed: 6, wide: 44 }); for (const [x, s] of [[-32, 26], [30, 22]]) P.tree(x, 72, s, '#a8c060'); P.critter(-6, 73, 24, { kind: 'fox', col: '#e07a3a', sit: true, mood: P.t > 8 && P.t < 9.6 ? 'wow' : 'sleep' }); })
  ];

  /* ---------- Canal Retro: no colours, plenty of manners ---------- */

  const grey = P => { P.sky('#c8c6c0', '#a8a6a2'); }, film = P => { for (let i = 0; i < 2; i++) { const q = Math.floor(P.T * 3) + i * 7, x = P.L + hash(q, 5) * P.W; if (hash(q, 9) > 0.55) P.line(1, 'rgba(255,255,255,.2)', [x, 0], [x, 100]); } }, LADY = Object.assign({ kind: 'cat', col: '#e8e6e2', ear: '#b8b6b2', inner: '#d0ceca', dress: '#6a6870', hat: 'straw', hatCol: '#8a8890', stripe: 0 }, OLD), SIR = Object.assign({ kind: 'dog', col: '#8a8884', ear: '#4a484c', belly: '#e0deda', hat: 'cap', hatCol: '#2a282e', scarf: '#2a282e' }, OLD), street = P => { grey(P); for (let i = 0; i < 5; i++) { const x = P.L + i * P.W / 4 - 6; P.flat(x, 24 + (i * 7) % 16, P.W / 4 - 2, 60, i % 2 ? '#8e8c90' : '#9a989c'); for (let j = 0; j < 2; j++) P.flat(x + 5, 34 + (i * 7) % 16 + j * 15, 7, 8, '#d8d6d0'); } P.ground(82, '#78767a', '#5a585e'); };
  const plate = (long, a, b) => ({ long, out: 'cut', draw(P) { P.sky('#1c1a20', '#2a282e'); P.c.strokeStyle = '#a8a6a0'; P.c.lineWidth = 2; P.c.strokeRect(P.L + 7, 9, P.W - 14, 82); P.word(a, 0, b ? 42 : 50, '#eceae4', { size: 11 }); if (b) P.word(b, 0, 60, '#eceae4', { size: 11 }); film(P); } });
  const retro = [
    { long: 9, amb: [['static', 5, 8, 0.12]], draw(P) { P.sky('#8a888c', '#8a888c'); for (let i = 0; i < 8; i++) P.flat(P.L + i * P.W / 8, 0, P.W / 8 + 0.5, 22, 'hsl(0,0%,' + (92 - i * 11) + '%)'); for (let i = 0; i < 8; i++) P.flat(P.L + i * P.W / 8, 78, P.W / 8 + 0.5, 24, 'hsl(0,0%,' + (15 + i * 10) + '%)'); P.oval(0, 50, 33, 33, '#2a282e'); P.oval(0, 50, 31, 31, '#dcdad4'); P.face(0, 51, 27, Object.assign({ mood: P.t > 5 ? 'happy' : 'smile' }, OLD)); film(P); } },
    plate(3.4, 'EL PARAGUAS', 'PERDIDO'),
    { long: 12, out: 'cut', amb: [['whir', 1.5, 1.9, 0.6]], snd: [[2, 'piano', 0.5, { n: 60 }], [2.4, 'piano', 0.5, { n: 64 }], [2.8, 'piano', 0.5, { n: 67 }], [8, 'breeze', 0.9]], draw(P) { street(P); const g = P.k(8, 11), x = P.key([[0, P.L - 24], [7, -14]]); P.critter(x, 94, 58, Object.assign({}, LADY, { walk: P.t < 7 ? P.t * 1.5 : 0, arms: [0, 1.5], mood: P.t > 8.2 ? 'oh' : 'smile', look: P.t > 8.2 ? [1, -1] : [0.5, 0] })); P.umbrella(x + 18 + g * 60, 62 - g * 56, 42, '#4a484e', { turn: g * 1.4 + 0.1 * P.sin(3) }); if (P.t > 6) P.rain(18, { col: 'rgba(240,240,236,.65)' }); film(P); } },
    plate(2.8, '¡CIELOS!'),
    { long: 15, out: 'cut', amb: [['whir', 1.5, 1.9, 0.6]], snd: [[4.8, 'tock', 0.6], [7, 'piano', 0.5, { n: 67 }], [7.4, 'piano', 0.5, { n: 71 }], [7.8, 'piano', 0.5, { n: 72 }]], draw(P) { street(P); P.critter(-24, 94, 56, Object.assign({}, LADY, { mood: P.t > 7 ? 'love' : 'sad', arms: [0.4, 0.4], look: [1, 0], up: P.hop(7.4, 0.5, 5) })); const x = P.key([[3, P.R + 26], [6, 22]]); P.critter(x, 94, 60, Object.assign({}, SIR, { walk: P.t < 6 && P.t > 3 ? P.t * 1.5 : 0, arms: [1.6, 0], turn: -0.6, mood: P.t > 7 ? 'happy' : 'smile', lean: -0.18 * P.k(8.4, 9) * (1 - P.k(10, 10.6)) })); P.umbrella(P.key([[3, x - 16], [6.4, x - 17], [7.4, -2]]), 58, 46, '#4a484e'); P.rain(18, { col: 'rgba(240,240,236,.65)' }); if (P.t > 9.4) P.heart(0, 14, 8 * P.pop(9.4), '#f0eee8'); film(P); } },
    { long: 6, out: 'fade', snd: [[0.4, 'win', 0.4]], draw(P) { street(P); P.critter(-13, 94, 54, Object.assign({}, LADY, { mood: 'shut', lean: 0.12 })); P.critter(13, 94, 56, Object.assign({}, SIR, { mood: 'shut', lean: -0.12 })); P.umbrella(0, 48, 62, '#4a484e'); P.iris(0, 62, 90 - 58 * P.k(1, 4), '#141218'); P.word('FIN', 0, 90, '#eceae4', { a: P.k(3, 4), size: 11 }); film(P); } }
  ];

  /* ---------- Canal Deportes: the great race ---------- */

  const RED = { kind: 'cat', col: '#e09a52', dress: '#e0486a' }, BLUE = { kind: 'dog', col: '#d8b088', ear: '#8a5a3a', dress: '#3f78d0' }, track = (P, s) => { P.sky('#8fd0f0', '#e0f4e8'); for (let i = 0; i < 16; i++) { const w = P.W + 24, x = P.L - 12 + ((i * w / 16 - s * 0.35) % w + w) % w, h = abs(sin(P.T * 3 + i * 1.7)) * 3; P.oval(x, 40 - h + (i % 2) * 8, 6, 6, ['#e8b088', '#c8895a', '#f0d8c0', '#a8a0b8'][i % 4]); P.oval(x, 50 - h + (i % 2) * 8, 7, 6, ['#e0506a', '#4a90d8', '#ffc84a', '#6ab870'][(i * 3) % 4]); } P.flat(P.L - 9, 54, P.W + 18, 9, '#fff4e4'); for (let i = 0; i < 7; i++) { const w = P.W + 30; P.flat(P.L - 15 + ((i * w / 7 - s) % w + w) % w, 54, 11, 9, '#e0506a'); } P.ground(63, '#d88a5a', '#b8683e'); P.flat(P.L - 9, 79, P.W + 18, 2, '#fff0e0'); };
  const sport = [
    { long: 11, snd: [[2, 'tock', 0.7], [3.2, 'tock', 0.7], [4.4, 'win', 0.8], [5, 'clap', 0.6]], draw(P) { track(P, 0); const go = P.k(4.6, 7) * 130; P.critter(-4 + go, 80, 44, Object.assign({}, RED, { walk: go ? P.t * 2.6 : 0, lean: go ? 0.18 : 0.05, mood: 'hmm', look: [1, 0] })); P.critter(-36 + go * 0.94, 98, 48, Object.assign({}, BLUE, { walk: go ? P.t * 2.4 : 0, lean: go ? 0.18 : 0.05, mood: 'happy', look: [1, 0] })); P.snail(-34 + go * 0.03, 72, 17, { mood: 'happy', walk: P.t }); const n = P.t < 2 ? '3' : P.t < 3.2 ? '2' : P.t < 4.4 ? '1' : '¡YA!'; if (P.t > 0.8 && P.t < 6) P.word(n, 0, 22, '#fff6e0', { size: 16, plate: 1, a: 1 }); } },
    { long: 16, amb: [['step', 0.28, 0.32, 0.5], ['clap', 3, 5, 0.4]], snd: [[4.4, 'flip', 0.6], [5.4, 'flip', 0.6]], draw(P) { const s = P.t * 42; track(P, s); const h = P.R + 26 - ((P.t * 42) % 190); for (const a of [0, 1]) { const x = P.R + 176 - P.t * 42 + a * 0; P.flat(x, 68 + a * 17, 2.6, 13, '#fff4e4'); P.flat(x - 7, 67 + a * 17, 17, 3.4, '#3f78d0', 1); } const J = (x0, d) => { const t = (P.R + 176 - x0) / 42; return P.hop(t - 0.35, 0.8, 18); }, a = 14 + 8 * P.sin(0.7), b = -20 - 9 * P.sin(0.7); P.critter(a, 80 - J(a), 42, Object.assign({}, RED, { walk: P.t * 2.5, lean: 0.14, mood: P.t > 10 ? 'laugh' : 'smile', look: [1, 0] })); P.critter(b, 98 - J(b), 46, Object.assign({}, BLUE, { walk: P.t * 2.3, lean: 0.14, mood: 'happy', look: [1, 0] })); } },
    { long: 17, snd: [[3, 'twinkle', 0.6], [12.4, 'clap', 0.8], [12.6, 'win', 0.7]], draw(P) { track(P, 60); P.flower(4, 90, 30, '#ffb0d0', { mood: 'happy' }); const x = P.key([[0, P.L - 30], [2.4, -18]]); P.critter(x, 80, 42, Object.assign({}, RED, { walk: P.t < 2.4 ? P.t * 2.2 : 0, mood: P.t > 3 ? 'love' : 'smile', look: [0.8, 0.5] })); P.critter(P.key([[0, P.L - 50], [3, 28]]), 98, 46, Object.assign({}, BLUE, { walk: P.t < 3 ? P.t * 2.2 : 0, turn: P.t > 3 ? -0.8 : 0, mood: P.t > 3 ? 'shut' : 'smile', look: [-1, 0] })); P.flat(P.R - 13, 40, 3, 42, '#fff4e4'); P.flat(P.R - 26, 40, 14, 10, '#2a2230'); for (let i = 0; i < 4; i++) P.flat(P.R - 26 + (i % 2) * 7, 40 + (i >> 1) * 5, 3.5, 5, '#fff4e4'); P.snail(P.key([[3, P.L - 14], [12.4, P.R - 22]]), 74, 20, { walk: P.t * 1.3, mood: 'happy' }); P.burst(12.4, P.R - 24, 58, 12, '#ffe08a', { far: 34 }); } },
    { long: 12, amb: [['clap', 1.8, 3, 0.6]], snd: [[0.6, 'win', 0.8]], draw(P) { P.sky('#3f4a90', '#c8708a'); for (let i = 0; i < 14; i++) { const u = (P.t * 0.16 + hash(i, 3)) % 1; P.at(P.L + hash(i, 7) * P.W, u * 110 - 6, 1, () => P.flat(-2, -1.4, 4, 2.8, ['#ffd45a', '#ff7f9f', '#8fe0f0'][i % 3]), P.t * 2 + i); } P.flat(-15, 60, 30, 44, '#ffd45a', 2); P.flat(-46, 74, 30, 30, '#d8dce8', 2); P.flat(16, 80, 30, 24, '#d89a6a', 2); P.text('1', 0, 74, 16, '#8a4a2a'); P.snail(0, 60, 32, { mood: 'happy', up: abs(P.sin(4)) * 3 }); P.critter(-31, 74, 38, Object.assign({}, RED, { mood: 'laugh', arms: [1.5, 1.5].map((v, i) => 1 + 0.5 * abs(sin(P.t * 7 + i))) })); P.critter(31, 80, 40, Object.assign({}, BLUE, { mood: 'laugh', arms: [0, 1].map(i => 1 + 0.5 * abs(sin(P.t * 7 + i))) })); } }
  ];

  /* ---------- Canal Noticias del Corazón ---------- */

  const NEWS = ['UN PATO APRENDIÓ A SILBAR Y AHORA NO PARA', 'ENCUENTRAN EL CALCETÍN PERDIDO: ESTABA FELIZ', 'DOS NUBES SE HICIERON AMIGAS ESTA MAÑANA', 'EL PAN SALIÓ ESPONJOSO. HAY APLAUSOS', 'UN CARACOL LLEGÓ TEMPRANO POR PRIMERA VEZ', 'SUBE EL PRECIO DE LOS BESOS: AHORA VALEN DOS', 'LA LUNA PIDE QUE LA SALUDEN MÁS SEGUIDO', 'SE BUSCA GATO DORMILÓN. YA LO ENCONTRAMOS, SEGUÍA AHÍ'];
  const desk = (P, say, extra) => { P.sky('#6a3f7a', '#c86a8a'); for (let i = 0; i < 5; i++) P.heart(P.L + (i + 0.5) * P.W / 5, 18 + (i % 2) * 18 + P.sin(1, 1.4, i), 6, '#ff9ab8', 0.35); extra(P); P.critter(P.newsX || -20, 88, 60, { kind: 'raccoon', col: '#a8a0b0', dress: '#3f5f9a', glasses: '#ffd45a', arms: [0.3, 0.4 + 0.2 * P.sin(2)], mood: say === 'laugh' ? 'laugh' : sin(P.t * 9) > 0 && P.t % 5 < 3.6 ? 'oh' : 'smile' }); P.flat(P.L - 9, 76, P.W + 18, 14, '#8a3a5a'); P.flat(P.L - 9, 76, P.W + 18, 3, '#ffb0c4'); P.heart(P.newsX || -20, 83, 5, '#ffe0e8'); P.flat(P.L - 9, 88, P.W + 18, 14, '#fff0e4'); };
  const ticker = (P, n, from) => P.word(NEWS[n] + '   ♥   ' + NEWS[(n + 3) % NEWS.length], 0, 94, '#a82a4c', { run: Math.max(0.01, (P.t - (from || 0.6)) * 5), size: 0 });
  const picture = (P, fn) => { const k = P.pop(1); if (k > 0) P.at(27, 38, k, () => { P.flat(-24, -20, 48, 42, '#fff4e8', 3); P.c.save(); P.c.beginPath(); P.c.rect(-21, -17, 42, 36); P.c.clip(); fn(P); P.c.restore(); }); };
  const talk = [['mumble', 0.9, 1.7, 0.7]];
  const news = [
    { long: 18, amb: talk, snd: [[0.3, 'win', 0.5]], draw(P) { desk(P, '', P => picture(P, P => { P.flat(-22, -18, 44, 40, '#8fd8f0'); P.flat(-22, 10, 44, 12, '#4f9ac8'); P.at(0, 14 + P.sin(2), 1, () => { P.ball(0, -4, 11, '#ffd84a', 7); P.ball(7, -14, 7, '#ffd84a'); P.shape('#f0883a', [13, -15], [20, -13], [13, -11]); P.face(7, -14, 7, { mood: 'happy', mouth: 0 }); }); P.rising(16, -6, { n: 2, note: 1, high: 14, size: 5 }); })); ticker(P, 0); } },
    { long: 18, amb: talk, snd: [[7, 'giggle', 0.6]], draw(P) { desk(P, P.t > 7 && P.t < 10 ? 'laugh' : '', P => picture(P, P => { P.flat(-22, -18, 44, 40, '#ffd8b0'); P.at(P.sin(3, 2), 2 - abs(P.sin(3)) * 4, 1, () => { P.flat(-7, -14, 11, 22, '#e0506a', 3); P.flat(-7, 2, 20, 10, '#e0506a', 5); P.flat(-7, -14, 11, 5, '#fff4e8', 2); P.flat(-7, -5, 11, 3, '#fff4e8'); P.face(5, 6, 8, { mood: 'happy' }); }); })); ticker(P, 1); } },
    { long: 18, amb: talk, draw(P) { desk(P, '', P => picture(P, P => { P.flat(-22, -18, 44, 40, '#7fc0f0'); const g = P.k(3, 8) * 7; P.cloud(-17 + g, 0, 20, '#ffffff', { mood: 'smile' }); P.cloud(17 - g, 2, 20, '#ffe4ec', { mood: 'happy' }); if (P.t > 8) P.heart(0, -12, 4 * P.pop(8), '#ff5f88'); })); ticker(P, 2); } },
    { long: 18, amb: talk, snd: [[4, 'clap', 0.7]], draw(P) { desk(P, P.t > 12 ? 'laugh' : '', P => picture(P, P => { P.flat(-22, -18, 44, 40, '#f0b878'); const g = P.k(2, 5); P.flat(-16, 4, 32, 12, '#8a4a3a', 2); P.ball(0, 5 - g * 5, 13, '#d8924a', 6 + g * 6, 0.6); P.steam(0, -10, 14, g); P.face(0, 3 - g * 3, 9, { mood: 'happy' }); })); ticker(P, 3); } }
  ];

  const none = [{ long: 40, out: 'cut', amb: [['static', 1.6, 2, 0.25]], draw(P) { WOL.Shows.snow(P, P.T); const k = 0.5 + 0.5 * P.sin(0.45); P.heart(0, 48, 24, '#ff9ab8', 0.34 * k); } }];

  return [
    { id: 'naturaleza', kind: 'channel', name: 'Canal Naturaleza', about: 'Un zorrito, tres pájaros y una ballena muy contenta', scenes: wild, hours: [[7, 11, 1.3], [16, 19, 1.4]], taste: { he: 1.4 } },
    { id: 'cocina', kind: 'channel', name: 'Canal Cocina', about: 'Un oso, un gorro y un panqueque que no vuelve', scenes: cook, hours: [[7, 12, 3], [18, 20, 1.6]], taste: { she: 1.5 } },
    { id: 'dibujitos', kind: 'channel', name: 'Canal Dibujitos', about: 'La coneja con prisa y la tortuga del globo', scenes: toons, hours: [[6, 12, 3]] },
    { id: 'estrellas', kind: 'channel', name: 'Canal Estrellas', about: 'Constelaciones que se dejan dibujar', scenes: stars, hours: [[20, 4, 3]], taste: { she: 1.3 } },
    { id: 'tiempo', kind: 'channel', name: 'Canal del Tiempo', about: 'La rana sabe qué tiempo hace allá afuera', scenes: weather, hours: [[6, 10, 1.8]], like: 0.7 },
    { id: 'musica', kind: 'channel', name: 'Canal Música', about: 'Las canciones de siempre, pero se ven', scenes: music, notes, hours: [[14, 22, 1.4]] },
    { id: 'chimenea', kind: 'channel', name: 'Canal Chimenea', about: 'Leña, fuego y un gato que ronca', scenes: hearth, hours: [[18, 3, 2]] },
    { id: 'acuario', kind: 'channel', name: 'Canal Acuario', about: 'Peces con cosas que hacer', scenes: water, hours: [[12, 18, 1.4]] },
    { id: 'viajes', kind: 'channel', name: 'Canal Viajes', about: 'Postales de lugares que nadie ha encontrado', scenes: trips, hours: [[10, 18, 1.4]], taste: { she: 1.2, he: 1.2 } },
    { id: 'retro', kind: 'channel', name: 'Canal Retro', about: 'En blanco y negro y con muy buenos modales', scenes: retro, like: 0.8 },
    { id: 'deportes', kind: 'channel', name: 'Canal Deportes', about: 'Gato contra perro. Y un caracol', scenes: sport, hours: [[11, 19, 1.6]], taste: { he: 1.6 } },
    { id: 'noticias', kind: 'channel', name: 'Noticias del Corazón', about: 'Solo buenas noticias, todas comprobadas', scenes: news, hours: [[7, 10, 1.6], [19, 21, 1.6]] },
    { id: 'nieve', kind: 'channel', name: 'Sin señal', about: 'Dicen que si miras mucho rato, aparece algo', scenes: none, like: 0 }
  ];
})();
