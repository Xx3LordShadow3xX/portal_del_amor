/* ========================================
   CLUES: the small things that lead to the next place

   One day something lies in a room that was not there before: a ticket out of a book, an arrow in
   the mist on the mirror, a mound of earth, a tail that hangs out of the tree. No sign says what it
   is. She touches it, something happens, and then his note comes (js/ui/story.js).

     WOL.Clues.extra(S)      what lies in this room now, for furnish() in js/themes/cabin.js
     WOL.Clues.touch(S, T)   she touched it
     WOL.Clues.tick(S)       a glint now and then, whatever has just begun, and the board he brings
     WOL.Clues.count(name)   'libro', 'bano': one more. What a clue waits for
     WOL.Clues.lies(id)      is this one there, somewhere?

   One clue: { room, when(), at: [x, y], item, glint, touch(S, T, K) -> seconds until the chapter opens }.
   The chapters themselves: js/data/story.js. Everything in cm of the room.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, glyph, Noise } = WOL, A = WOL.ItemArt, M = WOL.Moments, T_ = WOL.Story, TAU = Math.PI * 2;
  const { tone, grad, box, flat, ball, oval, shape, line, heart } = A.brush, N = WOL.Clues = {};
  const G = {}; for (const c of '♥✦✧·∙•°*~❀') G[c] = glyph(c);
  const GOLD = [[1, 0.86, 0.5], [1, 0.95, 0.78], [1, 0.7, 0.4]], DIRT = [[0.45, 0.3, 0.2], [0.62, 0.43, 0.28], [0.32, 0.2, 0.15]], FOG = [[0.92, 0.96, 1], [0.8, 0.9, 0.96]];
  const part = (id, o, draw) => A.part(id, Object.assign({ id, tags: [], category: 'decor', name: '', on: ['floor'], use: 'clue' }, o), draw);

  /* ---------- How they look ---------- */

  part('clue-ticket', { w: 40, h: 20 }, c => {
    oval(c, 20, 17, 18, 2.6, 'rgba(30,10,20,.45)'); c.save(); c.translate(20, 9); c.rotate(-0.12); shape(c, grad(c, 0, -8, 0, 8, '#ffe9ae', '#f6b94c', '#c8782a'), [-17, -7], [17, -7], [17, -2], [14.5, 0], [17, 2], [17, 7], [-17, 7], [-17, 2], [-14.5, 0], [-17, -2]);
    flat(c, 8, -7, 1.6, 14, '#a85a24'); heart(c, -4, 0, 4.4, '#c8324e'); for (const y of [-3, 1]) flat(c, 10.5, y, 3.6, 1.6, '#a85a24'); c.restore();
  });
  // The mist on the mirror, an arrow drawn with one finger, and a heart
  part('clue-mist', { w: 116, h: 74, on: ['wall'], fps: 4 }, (c, w, h, o) => {
    const t = o.t || 0; for (let i = 0; i < 26; i++) { const a = Noise.hash2(i, 5) * TAU, r = Math.sqrt(Noise.hash2(i, 8)); oval(c, w / 2 + Math.cos(a) * r * w * 0.38, h / 2 + Math.sin(a) * r * h * 0.36, 17, 12, 'rgba(226,240,246,.3)'); }
    c.lineCap = 'round'; for (const [k, s] of [['#fbffff', 7], ['#4f7f92', 4.4]]) { line(c, s, k, [40, 14], [40, 54]); line(c, s, k, [26, 41], [40, 56]); line(c, s, k, [54, 41], [40, 56]); } heart(c, 82, 33, 13, '#fbffff'); heart(c, 82, 33, 10, '#4f7f92');
    for (let i = 0; i < 3; i++) { const u = (t * 0.16 + i / 3) % 1, x = [40, 82, 60][i] + i; line(c, 2, 'rgba(250,255,255,.9)', [x, 50 + u * 4], [x, 52 + u * 18]); }
  });
  // Wet little paws, and at the end of them the print of a fish
  part('clue-prints', { w: 176, h: 58, fps: 3 }, (c, w, h, o) => {
    const wet = 'rgba(150,206,232,.86)', lit = 'rgba(232,248,255,.95)', t = o.t || 0; for (let i = 0; i < 6; i++) {
      const x = 12 + i * 20, y = 38 - i * 2.6 + (i & 1 ? 9 : -5); oval(c, x, y, 6.2, 3.8, wet); for (const [a, b] of [[-5.4, -3.6], [-1.8, -6], [2.4, -6], [6, -3.4]]) oval(c, x + a + 2, y + b, 1.9, 1.7, wet); oval(c, x - 1.5, y - 0.8, 1.8, 0.9, lit); }
    const x = 146, y = 21; oval(c, x, y, 17, 7.6, wet); shape(c, wet, [x + 13, y], [x + 27, y - 8], [x + 24, y], [x + 27, y + 8]); oval(c, x - 9, y - 1.5, 1.8, 1.4, '#2b1a24'); for (let i = 0; i < 3; i++) line(c, 1.5, lit, [x - 2 + i * 5, y - 4], [x + i * 5, y], [x - 2 + i * 5, y + 4]); if (t % 3 < 1.2) oval(c, x - 4, y - 4, 3.4, 1.2, lit);
  });
  part('clue-mound', { w: 70, h: 34 }, c => {
    oval(c, 35, 28, 33, 5, 'rgba(40,24,14,.5)'); shape(c, grad(c, 0, 6, 0, 30, '#a5744a', '#74492e', '#4a2c20'), [2, 29], [12, 18], [24, 12], [38, 9], [52, 15], [62, 22], [68, 29]);
    for (let i = 0; i < 20; i++) { const x = 8 + Noise.hash2(i, 2) * 54, y = 27 - Noise.hash2(i, 7) * 13 * (1 - Math.abs(x - 35) / 38); oval(c, x, y, 2.6, 1.7, i % 2 ? '#c2926a' : '#4a2c20'); }
    // The corner of a little bag looks out of it
    c.save(); c.translate(42, 12); c.rotate(0.32); box(c, -9, -11, 19, 18, 2, '#f7ecd4', 1); flat(c, -9, -11, 19, 5, '#7fae52'); ball(c, 0.5, 1, 3.4, 3.4, '#f2a63a'); for (let i = 0; i < 6; i++) oval(c, 0.5 + Math.cos(i / 6 * TAU) * 4.6, 1 + Math.sin(i / 6 * TAU) * 4.6, 1.9, 1.9, '#ffd24a'); c.restore();
  });
  // Somebody sleeps up there. A tail, a paw, and sometimes one eye
  part('clue-tail', { w: 96, h: 252, fps: 6 }, (c, w, h, o) => {
    const t = o.t || 0, s = Math.sin(t * 1.3) * 7, F = '#4b464f', P = '#94663f'; ball(c, 46, 40, 30, 19, F); ball(c, 27, 34, 14, 12, P); ball(c, 66, 38, 15, 13, tone(F, 0.12));
    for (let i = 0; i <= 26; i++) { const u = i / 26; ball(c, 66 + s * u * u + 6 * Math.sin(u * 3), 48 + u * 58, 6.6 - Math.abs(u - 0.45) * 3, 6, i % 7 < 3 ? P : F); } ball(c, 24, 56, 6, 10, tone(F, 0.18)); ball(c, 24, 64, 6.4, 4.6, '#f0d9c4');
    shape(c, F, [14, 26], [15, 12], [25, 21]); shape(c, tone(P, -0.1), [30, 20], [38, 11], [40, 26]); if (t % 5.2 < 3.8) for (const x of [21, 33]) { oval(c, x, 33, 3.4, 3.8, '#ffd45c'); oval(c, x, 33.4, 1.3, 3, '#1d1420'); } else for (const x of [21, 33]) line(c, 1.8, '#1d1420', [x - 3, 33], [x + 3, 34]);
  });
  // Fireflies that have lined up. The arrow points to the pool, and to what is behind it
  const LINE = []; for (let i = 0; i < 10; i++) LINE.push([14 + i * 11, 46]); for (let i = 1; i < 5; i++) LINE.push([113 - i * 9, 46 - i * 8], [113 - i * 9, 46 + i * 8]);
  part('clue-flies', { w: 132, h: 150, fps: 8, light: { x: 70, y: 46, color: '#ffe48a', reach: 120, power: 0.5, flicker: 0.05 } }, (c, w, h, o) => {
    const t = o.t || 0; LINE.forEach(([x, y], i) => { const a = 0.62 + 0.38 * Math.sin(t * 3 - x * 0.09), X = x + Math.sin(t * 1.7 + i * 2) * 1.6, Y = y + Math.cos(t * 1.4 + i * 3) * 1.8; oval(c, X, Y, 6.6, 6.6, 'rgba(255,222,110,' + 0.3 * a + ')'); oval(c, X, Y, 3, 3, a > 0.7 ? '#fffbd0' : '#ffd95e'); });
  });

  // A die that rolled out of somewhere. Touched, it jumps, turns over and shows a six
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = (c, n) => {
    shape(c, '#fff8ec', [-14, -11], [-8, -18], [17, -18], [14, -11]); shape(c, '#c9a58c', [14, -11], [17, -18], [18, 7], [14, 14]); flat(c, -15, -12, 29, 27, '#a8705c', 5); flat(c, -14, -11, 27, 25, '#fff3e2', 4); flat(c, -13, -10, 24, 4, '#ffffff', 3);
    for (const [x, y] of PIPS[n]) oval(c, -0.6 + x * 7.8, 1.8 + y * 7.4, 2.7, 2.7, '#c01f48'); oval(c, 3, -15, 3, 1.4, '#d02f52');
  };
  part('clue-die', { w: 62, h: 62, fps: 12 }, (c, w, h, o) => { c.scale(1.35, 1.35); oval(c, 23, 39, 17, 4, 'rgba(24,8,16,.55)'); c.translate(23, 23); if (T_.data('dado')) die(c, 6); else { c.rotate(Math.sin((o.t || 0) * 0.9) * 0.03 - 0.14); die(c, 5); } });
  const jug = c => { shape(c, grad(c, -12, 0, 14, 0, '#e08a58', '#c0633a', '#8a3f26'), [-12, -20], [12, -20], [8.6, 0], [-8.6, 0]); flat(c, -14, -25, 28, 7, '#d8784a', 2); flat(c, -13, -25, 26, 2, '#f4ae82', 1); oval(c, 0, -24, 11, 2.2, '#4a2418'); heart(c, 0, -10, 8, '#ffe2cc'); };
  // Two ears and a tail behind the box, a paw, and an empty pot that is already half over the edge
  part('clue-pot', { w: 128, h: 104, fps: 10 }, (c, w, h, o) => {
    const e = since('ceramica'), t = o.t || 0, F = CHARACTERS.cat.coat, K = CHARACTERS.cat.marks, B = CHARACTERS.cat.belly, tap = e < 0 ? Math.max(0, Math.sin(t * 1.5)) ** 6 : 1, gone = clamp((e - 0.9) / 0.5, 0, 1);
    oval(c, 62, 99, 52, 5, 'rgba(30,16,20,.42)');
    // She: her back, her head, her ears, and what she thinks with her tail
    if (gone < 1) { c.save(); c.translate(-gone * 16, gone * 22); for (let i = 0; i <= 20; i++) { const u = i / 20; ball(c, 12 + Math.sin(u * 3 + t * 2.2) * 5 * u, 54 - u * 40, 4.6 - u, 4.6, i % 6 < 2 ? K : F); } ball(c, 34, 50, 19, 15, B); ball(c, 27, 47, 12, 11, F); ball(c, 52, 38, 15, 13, B); shape(c, F, [38, 32], [41, 17], [51, 27]); shape(c, K, [55, 27], [64, 17], [66, 33]); ball(c, 45, 32, 8, 6, F); ball(c, 60, 33, 7, 6, K);
      const shut = t % 4.4 > 4.1; for (const x of [47, 58]) shut ? line(c, 1.8, '#2a1d20', [x - 3, 39], [x + 3, 39]) : (oval(c, x, 39, 3.2, 3.6, '#c9cb6a'), oval(c, x + 0.9, 39.2, 1.4, 3, '#1d1418')); shape(c, '#f2a3a0', [51, 43], [55, 43], [53, 45.4]); c.restore(); }
    // The box
    flat(c, 14, 56, 82, 42, '#5c3622', 2); for (let i = 0; i < 3; i++) { flat(c, 16, 58 + i * 13.4, 78, 11.4, grad(c, 0, 58 + i * 13.4, 0, 70 + i * 13.4, '#c98f58', '#94603a'), 1); flat(c, 16, 58 + i * 13.4, 78, 2, '#e2b078'); } for (const x of [18, 84]) flat(c, x, 56, 8, 42, '#8a5634', 1);
    if (gone < 1) { ball(c, 62 + tap * 11, 52 - tap * 5, 7, 5, B); line(c, 1.2, '#c9b8ae', [66 + tap * 11, 50 - tap * 5], [67 + tap * 11, 54 - tap * 5]); }
    if (e < 0.02) { c.save(); c.translate(84 + tap * 2.4, 54); c.rotate(tap * 0.12); jug(c); c.restore(); } else if (e > 0.62) { const z = clamp((e - 0.65) / 0.3, 0, 1); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = 108 + Math.cos(a) * (4 + 12 * z) * (0.5 + Noise.hash2(i, 4)), y = 93 + Math.sin(a) * 5 * z - Math.sin(z * Math.PI) * 16 * Noise.hash2(i, 9); c.save(); c.translate(clamp(x, 88, 124), Math.min(98, y)); c.rotate(a * 2 + z); shape(c, i % 3 ? '#c0633a' : '#e8966a', [-6, -3], [4, -5], [6, 2], [-2, 4]); shape(c, '#7c3822', [-6, -3], [4, -5], [3, -3.4], [-5, -1.4]); c.restore(); } }
  });
  // A leak in the roof, and somebody has already put a bowl there. Every drop rings
  const RHYTHM = 1.9;
  part('clue-drip', { w: 74, h: 200, fps: 14 }, (c, w, h, o) => {
    const e = since('lluvia'), t = o.t || 0, u = t % RHYTHM / RHYTHM, fall = clamp((u - 0.3) / 0.28, 0, 1), rim = 172, ring = (k, x) => { if (k > 0 && k < 1) { c.strokeStyle = 'rgba(224,248,255,' + (1 - k) * 0.95 + ')'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(x, rim, 4 + k * 22, 1.4 + k * 4, 0, 0, TAU); c.stroke(); } };
    oval(c, 37, 195, 27, 4, 'rgba(24,10,20,.5)'); shape(c, grad(c, 8, 0, 66, 0, '#4f8fb0', '#8ed0e4', '#3f7698'), [8, 172], [66, 172], [60, 186], [48, 195], [26, 195], [14, 186]); shape(c, 'rgba(236,252,255,.6)', [13, 176], [19, 176], [23, 190], [19, 188]); for (const x of [28, 40, 52]) heart(c, x, 183, 6, '#f7f2ff'); oval(c, 37, rim, 30, 6.4, '#d6f0f6'); oval(c, 37, rim, 27, 5, '#2f6486'); oval(c, 37, rim + 1, 24, 3.6, '#5fb0ce'); oval(c, 28, rim - 0.4, 7, 1.2, '#c8f2fb');
    const drop = (x, y, r) => { oval(c, x, y, r, r * 1.5, '#8fd8f2'); shape(c, '#8fd8f2', [x - r * 0.9, y - r * 0.4], [x, y - r * 3], [x + r * 0.9, y - r * 0.4]); oval(c, x - r * 0.3, y, r * 0.34, r * 0.6, '#f4feff'); };
    if (u < 0.3) drop(37, 6, 1.4 + u * 6); else if (fall < 1) drop(37, 6 + fall * fall * (rim - 10), 3.2); else for (const s of [-1, 1]) { const q = clamp((u - 0.58) / 0.2, 0, 1); if (q < 1) oval(c, 37 + s * q * 14, rim - 3 - Math.sin(q * Math.PI) * 13, 1.8, 2.2, '#c8f2fb'); }
    ring((u - 0.58) / 0.36, 37); if (e >= 0) for (let i = 0; i < 4; i++) ring((e - i * 0.26) / 0.7, 37);
  });

  /* ---------- Where each of them is ---------- */

  const story = id => T_.has(id), open = r => { const L = GameState.lock(r); return L.open && L.built; }, late = () => { const h = new Date().getHours(); return h >= 19 || h < 5; }, many = name => T_.data('n-' + name) || 0;
  N.count = function (name) { if (!story('casa')) return; T_.data('n-' + name, many(name) + 1); if (name === 'libro' && !story('cine') && !T_.data('boleta') && WOL.CabinRoom && many('libro') >= 2) T_.data('boleta', WOL.CabinRoom.where); };
  const LIST = N.list = {
    parques: { room: 'nieve/sala', home: 'casa', when: () => WOL.Pack.has('luna'), item: 'clue-die', stays: 1, spots: [[-60, 236], [80, 238], [-150, 222], [150, 214], [0, 190]], glint: GOLD, touch(S) { [0, 0.32, 0.62, 0.86].forEach((d, i) => later(d, () => S.sound('piece', { x: 0.45, power: 0.9 - i * 0.18 }))); later(1.15, (K, T) => { up(S, T, K, GOLD, 22); S.sound('twinkle', { x: 0.45 }); }); return 2.3; } },
    ceramica: { room: 'sol/terraza', home: 'sol', when: () => WOL.Pack.has('cat') && Object.values(GameState.bag('garden').n || {}).some(n => n > 0), item: 'clue-pot', stays: 1, spots: [[-60, 236], [90, 236], [-190, 226], [200, 226], [0, 180]], glint: GOLD, touch(S) { S.sound('meow', { x: 0.45, power: 0.6 }); later(0.66, (K, T) => { S.sound('pot', { x: 0.5 }); up(S, T, K, DIRT, 26, true, [0.68, 0.82]); }); later(1.5, () => S.sound('meow', { x: 0.3, power: 0.4 })); return 2.5; } },
    lluvia: { room: 'nieve/altillo', home: 'casa', when: () => story('ajedrez'), item: 'clue-drip', stays: 1, spots: [[60, 190], [-70, 190], [150, 180], [-150, 180]], glint: FOG, touch(S) { [0, 0.26, 0.52, 0.86].forEach((d, i) => later(d, (K, T) => { S.sound('tin', { x: 0.5, n: i }); up(S, T, K, FOG, 7, false, [0.34, 0.84]); })); return 2.2; } },
    pesca: { room: 'nieve/sala', when: () => WOL.Pack.has('cat'), item: 'clue-prints', spots: [[-170, 190], [-120, 132], [40, 188], [120, 200], [-20, 226]], glint: FOG, touch(S, T, K) { up(S, T, K, FOG, 26); S.sound('meow', { x: 0.4, power: 0.7 }); S.sound('twinkle', { x: 0.4 }); return 1.5; } },
    cine: { get room() { return T_.data('boleta') || ''; }, when: () => !!T_.data('boleta'), item: 'clue-ticket', spots: [[0, 196], [60, 214], [-90, 206], [120, 232]], glint: GOLD, touch(S, T, K) { up(S, T, K, GOLD, 26); S.sound('page', { x: 0.5 }); S.sound('twinkle', { x: 0.5 }); return 1.3; } },
    spa: { room: 'nieve/bano', when: () => many('bano') >= 3, item: 'clue-mist', wall: [0, 122], glint: FOG, touch(S, T, K) { up(S, T, K, FOG, 40); S.sound('steam', { x: 0.5 }); S.sound('twinkle', { x: 0.5 }); return 1.6; } },
    jardin: { room: 'sol/jardin', when: () => WOL.Pack.list().length > 0, item: 'clue-mound', spots: [[-250, 300], [-190, 404], [-60, 392], [40, 380]], glint: GOLD, touch(S, T, K) { up(S, T, K, DIRT, 46, true); S.sound('leaves', { x: 0.4 }); S.sound('shake', { x: 0.4 }); return 1.6; } },
    arbol: { room: 'sol/jardin', when: () => WOL.Pack.has('luna') && story('jardin'), item: 'clue-tail', glint: GOLD, touch(S, T, K) { up(S, T, K, [[0.5, 0.7, 0.35], [0.7, 0.82, 0.4]], 34, true); S.sound('meow', { x: 0.45, power: 0.7 }); S.sound('leaves', { x: 0.45 }); return 1.9; } },
    verano: { room: 'sol/jardin', when: () => late() && open('sol/piscina') && story('jardin'), item: 'clue-flies', spots: [[250, 330], [210, 380]], glint: GOLD, touch(S, T, K) { up(S, T, K, GOLD, 46); S.sound('twinkle', { x: 0.7 }); return 1.8; } }
  };
  const now = id => { const q = LIST[id]; return !!q && !story(id) && T_.has(q.home || (['pesca', 'cine', 'spa'].includes(id) ? 'casa' : 'sol')) && q.when(); };
  N.lies = now;
  const soon = [], later = (t, fn) => soon.push({ t, fn }), since = id => going && going.id === id ? going.e : -1; let rang = -1;
  let going = null;                                                        // { id, t } touched, the chapter opens in a moment

  // Where there is room: not on top of what she has put there
  const tree = S => S.entries.find(e => e.id === 'tree-shade');
  function place(S, q) {
    if (q.wall) return { surface: 'back', layer: 'wall', x: q.wall[0], y: q.wall[1] };
    if (q.item === 'clue-tail') { const e = tree(S); return { surface: 'floor', layer: 'floor', x: e.x, y: e.y + 6 }; }
    const near = (x, y) => S.entries.some(e => e.layer === 'floor' && e.surface === 'floor' && Math.abs(e.x - x) < 52 && Math.abs(e.y - y) < 26);
    const p = q.spots.find(([x, y]) => Math.abs(x) < WOL.CabinRoom.HALF - 40 && y < WOL.CabinRoom.DEEP - 20 && !near(x, y)) || q.spots[0]; return { surface: 'floor', layer: 'floor', x: p[0], y: Math.min(p[1], WOL.CabinRoom.DEEP - 24) };
  }
  N.extra = function (S) {
    if (S.tiny) return []; const K = M.kit(), out = []; for (const id in LIST) { const q = LIST[id]; if (going && going.id === id && (!q.stays || id === 'parques' && !going.down) || !now(id) || q.room !== K.room || id === 'arbol' && !tree(S)) continue; out.push(Object.assign({ id: q.item, key: 'clue-' + id }, place(S, q))); } return out;
  };

  /* ---------- What happens ---------- */

  // It goes up in small signs. heavy: they fall back
  function up(S, T, K, set, n, heavy, at) {
    const b = T.box, x0 = b ? b.left - S.cam : S.cols / 2, y = b ? b.top + (at ? b.tall * at[1] : T.it.id === 'clue-tail' ? 6 : 1) : S.rows / 2, w = b ? b.wide * (at ? 0.3 : 1) : 8, x1 = at && b ? b.wide * at[0] : 0;
    for (let i = 0; i < n; i++) K.mote(S, { x: x0 + x1 + S.rand() * w, y: y + S.rand() * 3, vx: (S.rand() - 0.5) * 9, vy: heavy ? 1.5 + S.rand() * 4 : -2 - S.rand() * 5, life: 0.9 + S.rand() * 1.3, wait: S.rand() * 0.5, g: G[heavy ? '•∙·*'[i % 4] : '✦✧·♥'[i % 4]], c: set[i % set.length], glow: heavy ? 0.1 : 0.7, sway: 1.6 });
  }
  const K_ROOM = () => M.kit().room.startsWith('sol') ? 'rgba(120,60,30,.1)' : 'rgba(64,26,16,.38)';
  N.touch = function (S, T) {
    const id = T.key.slice(5), q = LIST[id]; if (!q || going) return; going = { id, key: T.key, e: 0, t: 0, box: T.box && { left: T.box.left, foot: T.box.foot, k: T.box.wide / T.it.w, shade: K_ROOM(S) } }; going.t = q.touch(S, T, M.kit(), G); S.cabin.renew();
  };

  /* What flies through the room is painted on top of it: the light in the room only knows what stands still.
     size, long: in cm and seconds. at(u): where it is, in cm from the left edge and the foot of its thing, and how it is turned */
  const FLY = {
    parques: { size: 68, long: 1.12, at: u => [31 + Math.sin(u * Math.PI) * 14 * (1 - u), 30 + Math.abs(Math.cos(Math.min(1, u * 1.12) * Math.PI * 2.5)) * 44 * (1 - u) ** 1.4 * (u < 0.08 ? u / 0.08 : 1), (1 - u) * (1 - u) * -11], draw(c, u) { c.scale(1.35, 1.35); die(c, u > 0.8 ? 6 : 1 + Math.floor(u * 19) % 6); } },
    ceramica: { size: 72, long: 0.64, at: u => { const f = clamp((u - 0.2) / 0.8, 0, 1); return [86 + f * 22, 50 - f * f * 40, 0.12 + f * 2.1]; }, draw(c) { jug(c); } }
  };
  Weather.overlays.push({ draw(fb, t, S) {
    if (!going || !FLY[going.id] || !going.box) return; const f = FLY[going.id], u = going.e / f.long, B = going.box, k = B.k, a = S.aspect, n = Math.ceil(f.size * k), rows = Math.ceil(n / a); if (u >= 1) return; const [x, y, r] = f.at(u);
    const p = S.paint(n, rows, c => { c.lineCap = c.lineJoin = 'round'; c.scale(k, k); c.translate(f.size / 2, f.size / 2); c.rotate(r); f.draw(c, u); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = B.shade; c.fillRect(0, 0, 4000, 4000); }, { ramp: 'standard', fill: 0.96, ink: 1.08, grain: 0.03 });
    fb.blit(p, Math.round(B.left - S.cam + x * k - n / 2), Math.round(B.foot - y * k / a - rows / 2));
  } });

  let dried = 0, glint = 1.4, seen = '', brought = null, at = '', lone = 0;
  N.tick = function (S) {
    if (S.tiny || !S.cabin) return; const K = M.kit(), dt = S.dt; if (at !== K.room) { at = K.room; if (at === 'nieve/bano') N.count('bano'); lone = 0; }
    const sig = Object.keys(LIST).filter(id => now(id) && LIST[id].room === K.room).join() + '|' + K.room;
    if (going) { going.e += dt; if (FLY[going.id] && !going.down && going.e > FLY[going.id].long - 0.02) { going.down = true; if (going.id === 'parques') T_.data('dado', 1); S.cabin.renew(); } for (let i = soon.length - 1; i >= 0; i--) if (soon[i].t <= going.e) { const T = S.byKey && S.byKey.get(going.key), f = soon.splice(i, 1)[0].fn; if (T) f(K, T); } }
    // The drop rings, softly, for whoever is in the room
    if (now('lluvia') && K.room === 'nieve/altillo') { const T = S.byKey && S.byKey.get('clue-lluvia'), n = Math.floor((S.t % 1e6) / RHYTHM + 0.42); if (T && T.box && n !== rang) { rang = n; S.sound('tin', { x: clamp((T.box.left - S.cam) / S.cols, 0, 1), n: n % 4, power: 0.5 }); } }
    if (going && (going.t -= dt) <= 0) { const id = going.id; going = null; T_.open(id); }
    if (now('arbol') && K.room === 'sol/jardin' && !tree(S) && (lone += dt) > 8) { T_.open('arbol'); return; }        // she took the tree away: then nobody can hang out of it
    if (now('pesca') && K.room === 'nieve/sala' && !S.show && (dried += dt) > 24) { T_.open('pesca'); return; }        // they dry, and he tells her anyway
    if (sig !== seen) { const same = seen.split('|')[1] === K.room; seen = sig; if (same) S.cabin.renew(); }
    if ((glint -= dt) <= 0) {
      glint = 1.1 + S.rand() * 1.6; for (const T of S.things) { if (T.it.use !== 'clue' || !T.box) continue; const c = LIST[T.key.slice(5)].glint; K.mote(S, { x: T.box.left - S.cam + S.rand() * T.box.wide, y: T.box.top + S.rand() * 2, vy: -0.7, life: 1.3, g: G[S.rand() < 0.5 ? '✦' : '✧'], c: c[S.rand() * c.length | 0], glow: 0.9, sway: 0.3 }); }
    }
    board(S, K, dt);
  };

  /* The chess table he puts into the living room while she is away. Only once, and only if she has none yet:
     afterwards it is hers, like everything else */
  function board(S, K, dt) {
    if (brought) {
      const T = S.byKey && S.byKey.get(brought.key); brought.t += dt; if (!T || !T.box || brought.t > 5) { brought = null; return; }
      if (brought.t > brought.n * 0.24 + 0.5 && brought.n < 9) { brought.n++; S.sound('piece', { x: clamp((T.box.left - S.cam) / S.cols, 0, 1), power: 0.7 }); for (let i = 0; i < 4; i++) K.mote(S, { x: T.box.left - S.cam + S.rand() * T.box.wide, y: T.box.top + 1, vx: (S.rand() - 0.5) * 3, vy: -2 - S.rand() * 2, life: 1.3, g: G['✦✧·♥'[i]], c: GOLD[i % 3], glow: 0.8, sway: 0.8 }); }
      return;
    }
    if (K.room !== 'nieve/sala' || !T_.list().some(c => c.id === 'ajedrez') || T_.data('tablero') || S.still || S.show || !Cabin.mine || Cabin.decorating) return;
    T_.data('tablero', 1); if (['table-chess', 'chess-small'].some(id => GameState.count_(id))) return;
    const R = S.cabin, e = { id: 'table-chess', key: 'n-tablero', surface: 'floor', layer: 'floor' }; GameState.give('table-chess', 1);
    const spot = [[-226, 196], [-196, 210], [30, 214], [120, 220], [210, 210], [-20, 226]].map(([x, y]) => Object.assign({}, e, { x, y })).find(q => R.fits(q)) || Object.assign({}, R.anywhere('table-chess') || {}, { key: e.key, id: e.id }); if (spot.x === undefined) return;      // no room at all: it waits in her Inventario
    const list = S.entries.filter(q => q.key !== spot.key).concat(spot); GameState.place(list, K.room); R.set(list); brought = { key: spot.key, t: 0, n: 0 };
  }
})(window);
