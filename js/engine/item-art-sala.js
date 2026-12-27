/* ========================================
   ENGINE / ITEM ART for living, sleeping and dressing
   Drawings for js/data/items-sala.js, made with the brushes of js/engine/item-art.js
   (WOL.ItemArt.brush). Centimetres, light from the upper left.
   ======================================== */

(function (root) {
  const WOL = root.WOL, A = WOL.ItemArt, { tone, fade, grad, round, box, flat, ball, oval, shape, line, bend, heart, star, leaf, flower, halo, flame, legs, frame, pot, lampshade } = A.brush;
  const BIRCH = '#dcb888', OAK = '#c48a55', WOOD = '#a56a40', DARK = '#6d4029', MAHOG = '#7c3f2c', BRASS = '#d9a44a', GOLD = '#f0c060', IRON = '#4b4854', WHITE = '#fbf5ea', CREAM = '#f0dfc2', SNOW = '#eef0ef';
  const STEEL = '#8aa4bb', DEEPSEA = '#2f6fa8', CANE = '#d2a25e', CLAY = '#cc7048', TERRA = '#d98a5e', OLIVE = '#8d9150', TEAL = '#2f7f84', EMERALD = '#2f7a63', WINE = '#8a2c46', BLUSH = '#e8a6a4', MUSTARD = '#dba53a', LEAF = '#5fa052', DEEP = '#3b7a3e', LIME = '#9cc566', SAND = '#d3bda0';
  const TAU = Math.PI * 2, rnd = i => { const v = Math.sin(i * 91.7 + 5.3) * 41758.3; return v - Math.floor(v); };

  /* ---------- Brushes of this file ---------- */

  const clip = (c, path, draw) => { c.save(); c.beginPath(); path(c); c.clip(); draw(); c.restore(); };
  const inBox = (c, x, y, w, h, r, draw) => clip(c, q => q.roundRect(x, y, w, h, r), draw);
  const turned = (c, x, y, a, draw) => { c.save(); c.translate(x, y); c.rotate(a); draw(); c.restore(); };
  // A board: light on its upper edge, grain along it
  function plank(c, x, y, w, h, col, k) { box(c, x, y, w, h, 2, col, k === undefined ? 1.1 : k); if (w > h) { flat(c, x + 2, y, w - 4, Math.min(3.4, h * 0.4), tone(col, 0.36), 1); } else flat(c, x, y + 2, Math.min(3, w * 0.4), h - 4, tone(col, 0.3), 1); }
  function grain(c, x, y, w, h, col, n) { for (let i = 0; i < n; i++) { const Y = y + h * (i + 0.5) / n, a = rnd(i + w) * w * 0.4; bend(c, 1.4, tone(col, -0.24), x + a, Y, x + a + w * 0.25, Y + (i % 2 ? 2 : -2), x + a + w * 0.5, Y); } }
  // Cloth in squares: broad stripes both ways, a thin light one on top
  function plaid(c, x, y, w, h, col, over, thin, step) { flat(c, x, y, w, h, col); for (let i = 0; i <= w / step; i++) { flat(c, x + i * step, y, step * 0.42, h, fade(over, 0.42)); flat(c, x + i * step + step * 0.66, y, 1.8, h, fade(thin, 0.6)); } for (let i = 0; i <= h / step; i++) { flat(c, x, y + i * step, w, step * 0.42, fade(over, 0.42)); flat(c, x, y + i * step + step * 0.66, w, 1.8, fade(thin, 0.6)); } }
  // A pillow, turned by a, with whatever is on it
  function pillow(c, x, y, w, h, a, col, art) { turned(c, x, y, a, () => { oval(c, 1, h * 0.46, w * 0.5, h * 0.14, 'rgba(50,16,40,.35)'); c.fillStyle = grad(c, -w / 2, -h / 2, w * 0.3, h / 2, tone(col, 0.34), col, tone(col, -0.36)); const path = q => { q.moveTo(-w / 2, -h / 2); q.quadraticCurveTo(0, -h * 0.42, w / 2, -h / 2); q.quadraticCurveTo(w * 0.44, 0, w / 2, h / 2); q.quadraticCurveTo(0, h * 0.44, -w / 2, h / 2); q.quadraticCurveTo(-w * 0.44, 0, -w / 2, -h / 2); }; c.beginPath(); path(c); c.fill(); if (art) clip(c, path, art); }); }
  // Buttons pressed into cloth, with the folds that run between them
  function tufts(c, x, y, w, h, nx, ny, col) { const dx = w / nx, dy = h / ny; for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) { const X = x + i * dx + (j % 2 ? 0 : dx / 2), Y = y + (j + 0.5) * dy; if (X > x + w - 2 || X < x + 2) continue; line(c, 2, tone(col, -0.34), [X, Y], [X - dx / 2, Y + dy]); line(c, 2, tone(col, -0.34), [X, Y], [X + dx / 2, Y + dy]); } for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) { const X = x + i * dx + (j % 2 ? 0 : dx / 2), Y = y + (j + 0.5) * dy; if (X > x + w - 2 || X < x + 2) continue; oval(c, X, Y, 4, 3.6, tone(col, -0.66)); oval(c, X - 1, Y - 1, 2, 1.7, tone(col, 0.3)); oval(c, X, Y - dy * 0.52, dx * 0.22, dy * 0.16, tone(col, 0.32)); } }
  // Woven: little boards over and under
  function weave(c, x, y, w, h, col, s) { flat(c, x, y, w, h, tone(col, -0.3)); for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) if ((i + j) % 2) flat(c, x + i * s + 0.5, y + j * s + 0.5, s - 1, s - 1, tone(col, 0.28 - 0.4 * i * s / w), 1); else flat(c, x + i * s + 0.5, y + j * s + 0.5, s - 1, s - 1, tone(col, 0.02 - 0.4 * i * s / w), 1); }
  // Books side by side from x to x1, standing on y
  const SPINES = ['#b83a58', '#7f9fc4', '#e4b45c', '#7f9a55', '#f2e2c6', '#8d6aa8', '#c9704a', '#3d5480', '#e0909a', '#4a8a86'];
  function books(c, x, x1, y, high, seed, cols) { const P = cols || SPINES; let i = seed; while (x < x1 - 5) { const w = 5.4 + rnd(i) * 4.4, h = high * (0.68 + 0.3 * rnd(i + 50)), col = P[Math.floor(rnd(i + 99) * P.length)]; if (x + w > x1) break; box(c, x, y - h, w, h, 1, col, 0.8); flat(c, x + 1, y - h + 4.5, w - 2, 2.6, tone(col, 0.5)); x += w + 0.7; i++; } }
  function pile(c, x, y, w, cols) { cols.forEach((col, i) => { const k = w - i * 3 - rnd(i + w) * 3, X = x + (w - k) / 2 + (rnd(i + 7) - 0.5) * 4; box(c, X, y - (i + 1) * 6, k, 5.6, 1, col, 0.8); flat(c, X + k - 4, y - (i + 1) * 6 + 1.4, 3.4, 3, '#fff2dc'); }); }
  // A wood fire on its logs, or cold ashes
  function hearthFire(c, x, y, w, on, t) {
    for (const [a, b, q] of [[-0.42, 0.3, 0], [-0.24, 0.44, -5]]) { line(c, 7, '#5a3222', [x + a * w, y - 3 + q * 0.4], [x + b * w, y - 5 + q]); oval(c, x + b * w, y - 5 + q, 3.4, 3.4, '#a4683c'); }
    if (!on) { oval(c, x, y - 1, w * 0.4, 3, '#6b6268'); return; }
    halo(c, x, y - w * 0.3, w * 0.62, '#ff9a48', 0.36); for (const [u, s, i] of [[-0.27, 0.2, 1], [0.27, 0.19, 2], [-0.1, 0.29, 3], [0.12, 0.27, 4], [0, 0.17, 5]]) flame(c, x + u * w, y - 5, w * s, t, i); for (let i = 0; i < 5; i++) oval(c, x + (i - 2) * w * 0.17, y - 2, 4, 2.2, i % 2 ? '#ffb050' : '#e8502a');
  }

  /* ---------- Sofas and armchairs ---------- */

  A.define('sofa-nordic', (c, w, h) => {
    const L = STEEL, dark = tone(L, -0.55); for (const [x, d] of [[26, -7], [w - 26, 7]]) line(c, 6, tone(BIRCH, d < 0 ? 0 : -0.2), [x, h - 20], [x + d, h - 3]); line(c, 5.4, tone(BIRCH, -0.15), [w / 2, h - 20], [w / 2, h - 3]);
    box(c, 14, 3, w - 28, 54, 9, tone(L, -0.12), 1.1); const W = (w - 44) / 3; for (let i = 0; i < 3; i++) { box(c, 22 + i * W, 7, W - 2, 38, 9, tone(L, 0.16 - i * 0.05), 1.1); if (i) line(c, 3, dark, [21 + i * W, 12], [21 + i * W, 44]); }
    flat(c, 18, 41, w - 36, 5, dark); for (let i = 0; i < 3; i++) box(c, 20 + i * W, 44, W + 0.6, 17, 6, tone(L, 0.36 - i * 0.05), 0.8); flat(c, 16, 60, w - 32, 4, dark); plank(c, 10, 62, w - 20, 7, BIRCH);
    for (const x of [3, w - 19]) { box(c, x, 24, 16, 42, 7, tone(L, x < 9 ? 0.1 : -0.08), 1.2); oval(c, x + 7, 28, 6, 3, tone(L, 0.5)); }
    pillow(c, 42, 31, 30, 27, -0.16, WHITE, () => { for (let i = -2; i < 3; i++) for (let j = -2; j < 2; j++) shape(c, IRON, [i * 9 + (j % 2) * 4, j * 9 - 1], [i * 9 + (j % 2) * 4 + 3, j * 9 + 4], [i * 9 + (j % 2) * 4 - 3, j * 9 + 4]); }); pillow(c, w - 42, 32, 28, 25, 0.18, MUSTARD);
  });
  A.define('loveseat-cord', (c, w, h) => {
    const L = '#a08a3e', dark = tone(L, -0.6); for (const x of [20, w - 20]) line(c, 6, tone(WOOD, -0.15), [x, h - 16], [x + (x < 50 ? -5 : 5), h - 3]);
    box(c, 12, 4, w - 24, 60, 22, tone(L, -0.05), 1.2); inBox(c, 12, 4, w - 24, 60, 22, () => { for (let x = 16; x < w - 14; x += 7.4) { line(c, 2.6, tone(L, 0.3 - x / w * 0.24), [x, 4], [x, 60]); line(c, 2, tone(L, -0.4), [x + 3.7, 4], [x + 3.7, 60]); } });
    flat(c, 24, 42, w - 48, 6, dark); for (const x of [25, w / 2 + 0.5]) { box(c, x, 45, w / 2 - 26, 20, 8, tone(L, x < 30 ? 0.4 : 0.3), 0.8); } box(c, 16, 64, w - 32, 11, 4, tone(L, -0.28)); flat(c, 18, 63, w - 36, 3, dark);
    for (const x of [2, w - 28]) { box(c, x, 30, 26, 44, 13, tone(L, x < 9 ? 0.14 : -0.06), 1.2); oval(c, x + 12, 37, 9, 5, tone(L, 0.55)); }
    pillow(c, 44, 33, 29, 26, -0.2, '#d8683c', () => { oval(c, 0, 0, 10, 9, '#f6d9a0'); oval(c, 0, 0, 5.6, 5, '#d8683c'); });
  });
  // The long part to the right is for the legs
  A.define('sofa-corner', (c, w, h) => {
    const L = SAND, dark = tone(L, -0.52); for (const x of [18, 96, w - 90, w - 18]) flat(c, x, h - 9, 7, 8, IRON);
    box(c, 6, 6, w - 12, 60, 12, tone(L, -0.2), 1); const W = (w - 40) / 3; for (let i = 0; i < 3; i++) { box(c, 26 + i * W, 9, W - 3, 40, 12, tone(L, 0.2 - i * 0.05), 1); if (i) line(c, 3.4, dark, [24.6 + i * W, 14], [24.6 + i * W, 48]); }
    flat(c, 22, 44, w - 32, 6, dark); for (let i = 0; i < 2; i++) box(c, 24 + i * W, 48, W + 0.6, 21, 8, tone(L, 0.5 - i * 0.05), 0.8); box(c, 12, 68, w - 96, 16, 5, tone(L, -0.22));
    box(c, 2, 32, 25, 52, 10, tone(L, 0.12), 1.2); oval(c, 13, 38, 9, 4.4, tone(L, 0.6));
    // The chaise comes towards us
    box(c, w - 88, 50, 86, 35, 10, tone(L, -0.3), 1); line(c, 4, dark, [w - 90, 52], [w - 90, 82]); box(c, w - 90, 46, 88, 21, 9, tone(L, 0.55), 0.7); flat(c, w - 84, 67, 78, 4, tone(L, -0.55));
    pillow(c, 48, 33, 34, 30, -0.18, '#7e8f86'); pillow(c, 74, 37, 28, 25, 0.12, WHITE, () => { for (const y of [-7, 0, 7]) line(c, 2.4, '#7e8f86', [-14, y], [14, y]); }); pillow(c, w - 32, 34, 34, 30, 0.16, TERRA);
    // A throw over the end of it
    shape(c, grad(c, w - 50, 46, w - 20, 84, '#fff2e4', BLUSH, tone(BLUSH, -0.3)), [w - 52, 47], [w - 18, 47], [w - 16, 78], [w - 50, 80]); for (const y of [54, 66, 74]) line(c, 2.2, '#fff4ea', [w - 51, y], [w - 17, y - 1]); for (let i = 0; i < 6; i++) line(c, 2, BLUSH, [w - 48 + i * 6, 79], [w - 49 + i * 6, 85]);
  });
  const CHESTER = L => (c, w, h) => {
    const dark = tone(L, -0.62); for (const x of [18, w / 2, w - 18]) { ball(c, x, h - 6, 5, 5, MAHOG); }
    box(c, 10, 6, w - 20, 58, 12, L, 1); inBox(c, 12, 10, w - 24, 42, 8, () => tufts(c, 14, 10, w - 28, 42, 6, 2, L)); box(c, 6, 1, w - 12, 13, 7, tone(L, 0.2), 1.3); flat(c, 14, 3, w - 40, 3.6, tone(L, 0.6), 2);
    flat(c, 26, 46, w - 52, 6, dark); for (const x of [28, w / 2 + 0.5]) box(c, x, 50, w / 2 - 28.5, 18, 7, tone(L, x < 30 ? 0.34 : 0.24), 0.9); box(c, 14, 67, w - 28, 13, 4, tone(L, -0.26)); flat(c, 16, 66, w - 32, 3, dark); for (let i = 0; i < 22; i++) oval(c, 30 + i * (w - 60) / 21, 77, 1.7, 1.7, GOLD);
    for (const x of [1, w - 31]) { box(c, x + 2, 24, 26, 57, 8, tone(L, x < 9 ? 0.04 : -0.16), 1.1); ball(c, x + 15, 25, 15, 13, tone(L, x < 9 ? 0.14 : -0.02), 1.1); c.strokeStyle = tone(L, -0.45); c.lineWidth = 2.6; c.beginPath(); c.arc(x + 15, 25, 7, 0.4, 5.2); c.stroke(); for (let i = 0; i < 6; i++) oval(c, x + (x < 9 ? 25 : 5), 40 + i * 7, 1.7, 1.7, GOLD); }
  };
  A.define('sofa-chester', CHESTER(EMERALD)); A.define('sofa-chester-wine', CHESTER('#9a3350'));
  A.define('sofa-log', (c, w, h) => {
    const W = '#a87043', bark = tone(W, -0.3); box(c, 16, 10, w - 32, 50, 6, tone(W, -0.42)); for (const y of [12, 27]) { box(c, 12, y, w - 24, 11, 5.5, W, 1.2); }
    const cloth = (x, y, a, b, r) => inBox(c, x, y, a, b, r, () => { plaid(c, x, y, a, b, '#b8404a', '#5a1a34', '#ffe6c4', 17); flat(c, x, y, a, 4, 'rgba(255,225,190,.35)'); flat(c, x, y + b - 5, a, 5, 'rgba(40,8,30,.4)'); });
    for (const x of [24, w / 2 + 1]) cloth(x, 15, w / 2 - 25, 34, 9); flat(c, 22, 45, w - 44, 5, tone(W, -0.6)); for (const x of [22, w / 2 + 1]) cloth(x, 48, w / 2 - 23, 17, 6);
    box(c, 8, 65, w - 16, 12, 6, W, 1.2); for (const x of [2, w - 20]) { box(c, x, 20, 18, h - 21, 7, tone(W, x < 9 ? 0 : -0.14), 1.2); for (const y of [44, 62, 76]) bend(c, 2, bark, x + 4, y, x + 8, y + 5, x + 13, y); } for (const x of [0, w - 28]) { box(c, x, 28, 28, 13, 6.5, tone(W, 0.08), 1.2); ball(c, x + 14, 34.5, 7.4, 7.4, '#e8c490', 0.7); c.strokeStyle = tone(W, -0.2); c.lineWidth = 1.6; c.beginPath(); c.arc(x + 14, 34.5, 4, 0, 7); c.stroke(); }
    pillow(c, w - 46, 34, 28, 25, 0.16, CREAM, () => heart(c, 0, 0, 7, '#b8404a'));
  });
  A.define('sofa-cane', (c, w, h) => {
    const K = CANE; for (const x of [12, w - 12]) line(c, 6, tone(K, -0.25), [x, 50], [x + (x < 50 ? -3 : 3), h - 3]); line(c, 5, tone(K, -0.3), [w / 2, 66], [w / 2, h - 3]);
    c.fillStyle = tone(K, -0.42); c.beginPath(); c.moveTo(8, 60); c.bezierCurveTo(4, 12, 24, 4, w / 2, 3); c.bezierCurveTo(w - 24, 4, w - 4, 12, w - 8, 60); c.fill(); for (let i = -9; i < 10; i++) { bend(c, 2, tone(K, 0.1), w / 2 + i * 9, 58, w / 2 + i * 9.4, 24, w / 2 + (i + 1.4) * 9.4, 5 + Math.abs(i) * 0.7); bend(c, 2, tone(K, 0.24), w / 2 + i * 9, 58, w / 2 + i * 9.4, 24, w / 2 + (i - 1.4) * 9.4, 5 + Math.abs(i) * 0.7); }
    c.strokeStyle = grad(c, 0, 0, w, 0, tone(K, 0.4), K, tone(K, -0.3)); c.lineWidth = 7; c.beginPath(); c.moveTo(6, 66); c.bezierCurveTo(2, 12, 24, 5, w / 2, 5); c.bezierCurveTo(w - 24, 5, w - 2, 12, w - 6, 66); c.stroke();
    const W = (w - 36) / 2; for (let i = 0; i < 2; i++) { box(c, 18 + i * W, 20, W - 2, 30, 11, tone(WHITE, -0.03 - i * 0.05), 0.9); for (let k = 0; k < 5; k++) line(c, 3, DEEPSEA, [27 + i * W + k * (W - 20) / 4, 22], [27 + i * W + k * (W - 20) / 4, 47]); }
    flat(c, 16, 45, w - 32, 5, tone(K, -0.55)); for (let i = 0; i < 2; i++) box(c, 15 + i * (W + 3), 47, W + 2, 16, 7, tone(WHITE, -i * 0.05), 0.8); plank(c, 8, 63, w - 16, 7, K); bend(c, 3, tone(K, -0.15), 14, 72, w / 4, h - 4, w / 2, 72); bend(c, 3, tone(K, -0.2), w / 2, 72, w * 0.75, h - 4, w - 14, 72);
    pillow(c, 40, 33, 27, 25, -0.18, MUSTARD); pillow(c, w - 42, 33, 27, 25, 0.18, DEEPSEA, () => { for (let i = 0; i < 4; i++) star(c, -8 + (i % 2) * 15, -7 + (i >> 1) * 13, 5, WHITE, 4, 0.4); });
  });
  A.define('armchair-shearling', (c, w, h) => {
    const F = '#f6ecdc'; line(c, 6, tone(BIRCH, -0.25), [20, 40], [12, h - 3]); line(c, 6, tone(BIRCH, -0.32), [w - 20, 40], [w - 12, h - 3]);
    const curls = (x, y, a, b, k) => { box(c, x, y, a, b, Math.min(a, b) * 0.42, tone(F, k), 1.1); const n = Math.round(a * b / 62); for (let i = 0; i < n; i++) { const X = x + 5 + rnd(i + a) * (a - 10), Y = y + 5 + rnd(i + b + 9) * (b - 10); c.strokeStyle = i % 2 ? '#fffaf0' : tone(F, -0.24); c.lineWidth = 2.2; c.beginPath(); c.arc(X, Y, 3, rnd(i) * 6, rnd(i) * 6 + 4); c.stroke(); } };
    curls(14, 3, w - 28, 58, 0); flat(c, 16, 53, w - 32, 6, tone(F, -0.5)); curls(12, 56, w - 24, 21, 0.1); plank(c, 14, 76, w - 28, 6, BIRCH);
    for (const x of [2, w - 14]) { line(c, 6.4, tone(BIRCH, x < 9 ? 0.06 : -0.14), [x + 6, 46], [x + 6 + (x < 9 ? 4 : -4), h - 3]); } for (const x of [0, w - 26]) { box(c, x, 41, 26, 7, 3.5, tone(BIRCH, x < 9 ? 0.12 : -0.06), 1.1); }
  });
  A.define('armchair-plaid', (c, w, h) => {
    const L = '#3f6a5a', dark = tone(L, -0.6), cloth = (path, x, y, a, b, k) => clip(c, path, () => { plaid(c, x, y, a, b, L, '#16343a', '#ffd89a', 16); c.fillStyle = grad(c, x, y, x + a, y + b, 'rgba(255,238,200,' + (0.34 + k) + ')', 'rgba(255,238,200,0)', 'rgba(20,6,30,.42)'); c.fillRect(x, y, a, b); });
    for (const [x, d] of [[18, -4], [w - 18, 4]]) line(c, 7, DARK, [x, h - 18], [x + d, h - 4]);
    cloth(q => { q.moveTo(14, h - 14); q.lineTo(12, 34); q.bezierCurveTo(12, 6, 26, 2, w / 2, 2); q.bezierCurveTo(w - 26, 2, w - 12, 6, w - 12, 34); q.lineTo(w - 14, h - 14); }, 8, 0, w - 16, h, 0);
    // The wings, coming forward
    for (const s of [0, 1]) { const X = x => s ? w - x : x; c.fillStyle = tone(L, s ? -0.3 : 0.3); c.beginPath(); c.moveTo(X(12), 20); c.bezierCurveTo(X(0), 16, X(1), 46, X(9), 60); c.lineTo(X(20), 60); c.bezierCurveTo(X(15), 46, X(17), 28, X(20), 14); c.fill(); }
    flat(c, 22, 60, w - 44, 7, dark); cloth(q => q.roundRect(20, 64, w - 40, 17, 7), 20, 64, w - 40, 17, 0.2); flat(c, 20, 80, w - 40, 3, dark); for (const s of [0, 1]) { const x = s ? w - 26 : 2; cloth(q => q.roundRect(x, 56, 24, 45, 10), x, 56, 24, 45, 0.06); oval(c, x + 11, 62, 8, 4, tone(L, 0.55)); }
    pillow(c, w / 2, 50, 30, 24, 0.05, '#c8563c'); for (let i = 0; i < 7; i++) oval(c, 24 + i * (w - 48) / 6, h - 17, 1.8, 1.8, GOLD);
  });
  A.define('armchair-egg', (c, w, h) => {
    const L = '#e08a4a'; line(c, 7, '#aab2b8', [w / 2, 88], [w / 2, h - 6]); for (const [a, b] of [[14, 0], [w - 14, 0], [w / 2 + 6, 1]]) line(c, 5, b ? '#dfe4e6' : '#aab2b8', [w / 2, h - 12], [a, h - 3]);
    ball(c, w / 2, 50, w / 2 - 2, 49, tone(L, -0.06), 1.1); c.fillStyle = grad(c, 20, 20, w - 14, 90, tone(L, -0.66), tone(L, -0.42)); c.beginPath(); c.moveTo(18, 58); c.bezierCurveTo(10, 14, 32, 9, w / 2, 9); c.bezierCurveTo(w - 32, 9, w - 10, 14, w - 18, 58); c.bezierCurveTo(w - 20, 80, 20, 80, 18, 58); c.fill();
    c.strokeStyle = tone(L, 0.5); c.lineWidth = 3; c.beginPath(); c.moveTo(17, 60); c.bezierCurveTo(9, 14, 32, 8, w / 2, 8); c.stroke(); box(c, 24, 20, w - 48, 40, 18, '#fbe6cc', 0.9); for (const [x, y] of [[w / 2 - 10, 34], [w / 2 + 10, 34], [w / 2, 47]]) oval(c, x, y, 2.6, 2.4, '#d8a884');
    c.fillStyle = grad(c, 16, 58, w - 16, 84, '#fff2dc', '#f2d4b0', '#c99a78'); c.beginPath(); c.ellipse(w / 2, 67, w / 2 - 19, 11, 0, 0, 7); c.fill(); bend(c, 2.6, tone(L, 0.3), 16, 74, w / 2, 96, w - 16, 74);
  });
  // Its back opens like a shell
  A.define('armchair-shell', (c, w, h) => {
    const L = '#dd8496', n = 7, X = w / 2, Y = 70; for (const [x, d] of [[24, -5], [w - 24, 5]]) line(c, 5, BRASS, [x, h - 22], [x + d, h - 3]);
    for (let i = 0; i < n; i++) { const a0 = Math.PI + i / n * Math.PI, a1 = a0 + Math.PI / n, m = (a0 + a1) / 2, r = 60 + 7 * Math.sin((i + 0.5) / n * Math.PI), p = a => [X + Math.cos(a) * r * 0.76, Y + 2 + Math.sin(a) * r]; c.fillStyle = grad(c, X + Math.cos(a0) * r * 0.7, Y + Math.sin(a0) * r, X + Math.cos(a1) * r * 0.7, Y + Math.sin(a1) * r, tone(L, 0.44 - i * 0.05), tone(L, 0.05 - i * 0.03), tone(L, -0.42)); const [ax, ay] = p(a0), [bx, by] = p(a1); c.beginPath(); c.moveTo(X, Y + 12); c.lineTo(ax, ay); c.quadraticCurveTo(X + Math.cos(m) * r * 0.9, Y + Math.sin(m) * r * 1.13, bx, by); c.closePath(); c.fill(); }
    c.fillStyle = grad(c, 6, 60, w - 6, h - 16, tone(L, 0.2), L, tone(L, -0.45)); c.beginPath(); c.moveTo(3, 62); c.quadraticCurveTo(2, 90, 18, h - 18); c.lineTo(w - 18, h - 18); c.quadraticCurveTo(w - 2, 90, w - 3, 62); c.quadraticCurveTo(w - 12, 56, w - 18, 64); c.lineTo(18, 64); c.quadraticCurveTo(12, 56, 3, 62); c.fill();
    flat(c, 18, 56, w - 36, 7, tone(L, -0.6), 3); c.fillStyle = grad(c, 16, 58, w - 16, 78, tone(L, 0.62), tone(L, 0.3), tone(L, -0.1)); c.beginPath(); c.roundRect(15, 60, w - 30, 16, 8); c.fill(); flat(c, 19, 76, w - 38, 3, tone(L, -0.5)); line(c, 3, BRASS, [18, h - 18], [w - 18, h - 18]);
  });
  A.define('rocking-blue', (c, w, h) => {
    const B = '#3f86bd'; c.strokeStyle = tone(B, -0.35); c.lineWidth = 6; c.beginPath(); c.moveTo(2, h - 13); c.quadraticCurveTo(w / 2, h + 9, w - 2, h - 13); c.stroke(); line(c, 6, tone(B, -0.24), [24, 66], [19, h - 7]); line(c, 6, tone(B, -0.3), [w - 22, 66], [w - 17, h - 7]); line(c, 4, tone(B, -0.12), [22, 86], [w - 20, 86]);
    turned(c, 18, 68, -0.12, () => { for (const x of [0, w - 42]) { box(c, x, -66, 7, 68, 3, x ? tone(B, -0.1) : tone(B, 0.1), 1.1); ball(c, x + 3.5, -65, 5, 4.4, tone(B, 0.2)); } for (const y of [-56, -41, -26, -12]) { c.fillStyle = grad(c, 0, y, 0, y + 9, tone(B, 0.4), tone(B, -0.1)); c.beginPath(); c.moveTo(6, y + 2); c.quadraticCurveTo((w - 36) / 2, y - 4, w - 41, y + 2); c.lineTo(w - 41, y + 9); c.quadraticCurveTo((w - 36) / 2, y + 4, 6, y + 9); c.fill(); } });
    box(c, 13, 62, w - 24, 8, 3, tone(B, -0.05)); weave(c, 15, 58, w - 28, 8, '#e2bd7c', 4); line(c, 6, tone(B, 0.2), [16, 44], [w - 10, 44]); line(c, 5, B, [w - 14, 46], [w - 17, 64]); pillow(c, w / 2 - 4, 44, 32, 24, -0.1, WHITE, () => { for (const x of [-9, 0, 9]) line(c, 3, TERRA, [x, -14], [x, 14]); });
  });
  A.define('pouf-leather', (c, w, h) => {
    const L = '#b8683a', X = w / 2; box(c, 1, 11, w - 2, h - 12, 14, L, 1.2); for (let i = 1; i < 6; i++) { const x = 1 + i * (w - 2) / 6; bend(c, 2, tone(L, -0.5), x, 14, x + (x - X) * 0.12, h * 0.6, x, h - 3); bend(c, 1.8, '#f6d8a4', x + 2.2, 15, x + 2.2 + (x - X) * 0.12, h * 0.6, x + 2.2, h - 4); }
    oval(c, X, 13, X - 3, 11, tone(L, -0.4)); oval(c, X, 11.6, X - 4, 10, tone(L, 0.3)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; shape(c, i % 2 ? '#f6d8a4' : tone(L, -0.15), [X, 11.6], [X + Math.cos(a - 0.22) * (X - 18), 11.6 + Math.sin(a - 0.22) * 5], [X + Math.cos(a) * (X - 8), 11.6 + Math.sin(a) * 8.4], [X + Math.cos(a + 0.22) * (X - 18), 11.6 + Math.sin(a + 0.22) * 5]); } oval(c, X, 11.6, 4, 2.2, tone(L, -0.45));
  });
  A.define('ottoman-tufted', (c, w, h) => {
    const L = '#c8b7d8'; for (const x of [14, w - 14]) { line(c, 6, tone(BRASS, -0.1), [x, h - 16], [x + (x < 50 ? -3 : 3), h - 3]); } box(c, 4, 18, w - 8, 18, 5, tone(L, -0.2), 1.1); c.fillStyle = grad(c, 0, 0, w * 0.4, 26, tone(L, 0.5), L, tone(L, -0.35)); c.beginPath(); c.moveTo(3, 20); c.bezierCurveTo(4, 0, 20, 2, w / 2, 1); c.bezierCurveTo(w - 20, 2, w - 4, 0, w - 3, 20); c.closePath(); c.fill();
    for (let i = 0; i < 5; i++) { const x = 16 + i * (w - 32) / 4; if (i < 4) { bend(c, 2, tone(L, -0.35), x, 9, x + (w - 32) / 8, 15, x + (w - 32) / 4, 9); } line(c, 2, tone(L, -0.3), [x, 9], [x, 19]); oval(c, x, 9, 3, 2.6, tone(L, -0.5)); oval(c, x + 9, 6, 5, 2, tone(L, 0.7)); } flat(c, 4, 19, w - 8, 3, tone(L, -0.5)); for (let i = 0; i < 18; i++) oval(c, 8 + i * (w - 16) / 17, 34, 1.6, 1.6, GOLD);
  });

  /* ---------- Tables, shelves, cabinets ---------- */

  // A slice of a tree on three roots
  A.define('table-log', (c, w, h) => {
    const W = '#b07a48'; for (const [x, d] of [[26, -9], [w - 26, 9], [w / 2 + 4, 2]]) { line(c, 9, tone(W, -0.42), [x, 18], [x + d, h - 5]); line(c, 3, tone(W, -0.05), [x - 2, 20], [x + d - 2, h - 7]); }
    c.fillStyle = grad(c, 0, 8, 0, 24, tone(W, -0.28), tone(W, -0.58)); c.beginPath(); c.moveTo(1, 9); for (let i = 0; i <= 12; i++) c.lineTo(1 + i * (w - 2) / 12, 19 + (i % 2 ? 3 : 0) + 2.4 * Math.sin(i / 12 * Math.PI)); c.lineTo(w - 1, 9); c.fill(); for (let i = 0; i < 11; i++) line(c, 1.8, tone(W, -0.72), [9 + i * (w - 18) / 10, 13], [8 + i * (w - 18) / 10, 20]);
    oval(c, w / 2, 9, w / 2 - 1, 8, '#e3b67e'); for (const [k, col] of [[0.8, '#c48a55'], [0.72, '#ecc692'], [0.5, '#c48a55'], [0.43, '#e8bf88'], [0.2, '#b87a46']]) oval(c, w / 2 - 6 * (1 - k), 9, (w / 2 - 1) * k, 8 * k, col); line(c, 2, tone(W, -0.4), [w / 2 + 14, 8], [w - 10, 6]);
  });
  // Two that slide under each other
  A.define('tables-nest', (c, w, h) => {
    for (const x of [46, w - 8]) line(c, 5, tone(BIRCH, -0.22), [x, 30], [x + (x > 60 ? 4 : -4), h - 2]); oval(c, w - 33, 29, 32, 6.4, tone(BIRCH, -0.4)); oval(c, w - 33, 26.6, 32, 6, SNOW); oval(c, w - 38, 25.6, 20, 3, '#ffffff'); 
    for (const x of [10, 60]) line(c, 5.4, tone(BIRCH, x < 20 ? 0 : -0.14), [x, 10], [x + (x > 30 ? 4 : -5), h - 1]); line(c, 5, tone(BIRCH, -0.3), [35, 12], [35, h - 3]); oval(c, 35, 9, 34, 7, tone(STEEL, -0.45)); oval(c, 35, 6.6, 34, 6.2, STEEL); oval(c, 28, 5.2, 20, 2.8, tone(STEEL, 0.4));
  });
  A.define('table-marble', (c, w, h) => {
    const B = '#d8a748', leg = (a, b) => { line(c, 4, tone(B, -0.18), [a, 12], [b, h - 4]); }; leg(16, w - 24); leg(w - 16, 24); leg(w / 2 - 6, w / 2 + 10); line(c, 4, tone(B, 0.3), [18, 12], [w - 26, h - 6]); c.strokeStyle = B; c.lineWidth = 4; c.beginPath(); c.ellipse(w / 2, h - 5, w / 2 - 18, 4, 0, 0, 7); c.stroke();
    oval(c, w / 2, 10.4, w / 2 - 1, 8, tone(B, -0.2)); oval(c, w / 2, 7.6, w / 2 - 1, 7, '#f4efec'); clip(c, q => q.ellipse(w / 2, 7.6, w / 2 - 1, 7, 0, 0, 7), () => { for (const [x, d] of [[12, 30], [44, -18], [66, 26], [90, 12]]) bend(c, 1.8, '#a9a2ae', x, 0, x + d * 0.4, 7, x + d, 15); }); bend(c, 2, '#ffffff', 10, 5.4, w / 2, 0.4, w - 26, 3.4);
  });
  // The tiles on top are seen a little from above
  A.define('table-tiles', (c, w, h) => {
    const W = '#b98350'; legs(c, 22, h - 23, tone(W, -0.25), 10, w - 10); bend(c, 4, tone(W, -0.3), 14, 40, w / 2, 24, w - 14, 40); box(c, 4, 15, w - 8, 12, 2, tone(W, -0.05), 1.1); shape(c, W, [12, 0], [w - 12, 0], [w, 16], [0, 16]); shape(c, tone(WHITE, -0.12), [15, 2], [w - 15, 2], [w - 5, 14], [5, 14]);
    const n = 8, at = (u, v) => [15 - 10 * v + u * (w - 30 + 20 * v), 2 + v * 12]; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = at(i / n, j / 2), b = at((i + 1) / n, j / 2), d = at((i + 1) / n, (j + 1) / 2), e = at(i / n, (j + 1) / 2); shape(c, (i + j) % 2 ? '#3f86c0' : '#fffaf0', [a[0] + 0.6, a[1] + 0.5], [b[0] - 0.6, b[1] + 0.5], [d[0] - 0.6, d[1] - 0.5], [e[0] + 0.6, e[1] - 0.5]); const m = at((i + 0.5) / n, (j + 0.5) / 2); oval(c, m[0], m[1], 3.4, 1.8, (i + j) % 2 ? '#ffd45e' : '#e0764a'); } flat(c, 0, 15.4, w, 3, tone(W, 0.4), 1);
  });
  // Six big books, and one that lies open on top
  A.define('table-books', (c, w, h) => {
    const cols = ['#7a3f5c', '#3d6a84', '#c8783e', '#5f8250', '#e2c178', '#a83a4e']; cols.forEach((col, i) => { const q = 8.2, y = h - (i + 1) * q - 1, d = [0, 3, -2, 2, -1, 1][i], x = 3 + d, W = w - 7 - (i % 2) * 3; box(c, x, y, W, q - 0.4, 2, col, 1.1); flat(c, x + W - 6, y + 1.6, 6, q - 3.4, '#fff0d4', 1); for (const u of [7, 11.4]) flat(c, x + u, y, 2.2, q - 0.4, tone(GOLD, 0.05)); flat(c, x + 18, y + 2.6, W * 0.36, 2.4, tone(GOLD, 0.1), 1); });
    const y = h - 50; shape(c, tone('#a83a4e', -0.2), [1, y + 3], [w - 1, y + 3], [w - 3, y - 2], [3, y - 2]); for (const s of [0, 1]) { const X = x => s ? w - x : x; c.fillStyle = s ? '#f2dfc0' : '#fff8e8'; c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(X(16), y - 8, X(3), y - 2); c.lineTo(X(3), y + 1); c.quadraticCurveTo(X(16), y - 4, w / 2, y + 2); c.fill(); } line(c, 3, '#d8315e', [w * 0.62, y], [w * 0.64, y + 12]);
  });
  A.define('bookcase-ladder', (c, w, h) => {
    const B = BIRCH; for (const x of [10, w - 10]) { line(c, 5, tone(B, -0.34), [x, 6], [x, h - 3]); } const S = [[40, 4], [78, 2], [118, 0], [158, 0]];
    const on = [() => { pot(c, 26, 26, 9, 6, 14, WHITE); for (const a of [-2.5, -1.9, -1.3, -0.7]) leaf(c, 26, 27, a, 17, 7, a < -1.6 ? LEAF : LIME); books(c, 46, w - 16, 40, 22, 3, ['#8ba6bb', '#e9dfcf', '#4c5a68', '#d9a5a0']); }, () => { books(c, 15, 52, 78, 28, 11, ['#4c5a68', '#e9dfcf', '#8ba6bb', '#dba53a']); ball(c, 66, 70, 9, 8.6, '#dfe6ea'); ball(c, 66, 58, 5, 5, '#dfe6ea'); flat(c, 77, 66, 8, 12, '#d98a5e', 2); }, () => { pile(c, 15, 118, 34, ['#8ba6bb', '#e9dfcf', '#d9a5a0']); books(c, 54, w - 13, 118, 28, 21, ['#e9dfcf', '#8ba6bb', '#5f7f6a', '#dba53a', '#4c5a68']); }, () => { weave(c, 14, 138, 36, 20, '#d8b684', 4); line(c, 3, tone('#d8b684', 0.4), [13, 138], [51, 138]); books(c, 56, w - 13, 158, 29, 31, ['#4c5a68', '#d9a5a0', '#e9dfcf', '#8ba6bb']); }];
    S.forEach(([y], i) => { on[i](); const d = 4 - i; plank(c, 4 + d, y, w - 8 - d * 2, 6, B); flat(c, 6 + d, y + 6, w - 12 - d * 2, 2.4, 'rgba(60,30,30,.35)'); }); for (const x of [6, w - 6]) { line(c, 6, tone(B, x < 9 ? 0.12 : -0.12), [x + (x < 9 ? 4 : -4), 3], [x, h - 2]); }
  });
  // Built like a niche in a white wall
  A.define('bookcase-arch', (c, w, h) => {
    const W = '#f7efe0', arch = (d, top) => q => { q.moveTo(d, h); q.lineTo(d, w / 2 + top); q.arc(w / 2, w / 2 + top, w / 2 - d, Math.PI, 0); q.lineTo(w - d, h); q.closePath(); }; c.fillStyle = grad(c, 0, 0, w, h, '#fffdf6', W, tone(W, -0.28)); c.beginPath(); arch(0, 1)(c); c.fill(); c.fillStyle = grad(c, 0, 0, w, 0, '#4d84ad', '#7fb0cd', '#a9cede'); c.beginPath(); arch(10, 2)(c); c.fill();
    clip(c, arch(10, 2), () => { flat(c, 10, 0, 9, h, 'rgba(24,40,80,.35)'); for (const y of [22]) { ball(c, w / 2, y + 26, 13, 15, TERRA); flat(c, w / 2 - 6, y + 9, 12, 5, tone(TERRA, 0.2), 2); for (const a of [-2.2, -1.57, -0.95]) leaf(c, w / 2, y + 10, a, 20, 5, '#8fa86a'); } books(c, 20, 60, 107, 30, 5, ['#f4e6c8', '#3f86c0', '#e0764a', '#8d9150']); ball(c, w - 26, 97, 11, 10, '#3f86c0'); flat(c, w - 30, 83, 8, 6, '#3f86c0', 2); for (const x of [w - 34, w - 26, w - 18]) line(c, 1.8, WHITE, [x, 92], [x + 1, 102]); pile(c, 16, 150, 36, ['#e0764a', '#f4e6c8', '#3f86c0']); books(c, 56, w - 14, 150, 29, 15, ['#8d9150', '#f4e6c8', '#3f86c0', '#ffd45e', '#e0764a']); });
    for (const y of [64, 107, 150]) { flat(c, 10, y + 6, w - 20, 4, 'rgba(24,40,80,.36)'); box(c, 9, y, w - 18, 7, 1, '#fffaf0', 0.7); } box(c, 9, h - 22, w - 18, 22, 1, W, 0.8); for (let i = 0; i < 6; i++) { const x = 11 + i * (w - 22) / 6; flat(c, x + 1, h - 19, (w - 22) / 6 - 2, 15, i % 2 ? '#3f86c0' : '#fffaf0', 1); star(c, x + (w - 22) / 12, h - 11.5, 5, i % 2 ? '#fffaf0' : '#e0764a', 4, 0.4); } c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.beginPath(); c.arc(w / 2, w / 2 + 1, w / 2 - 2, Math.PI, Math.PI * 1.6); c.stroke();
  });
  // Porcelain behind glass, with a small light inside
  A.define('cabinet-glass', (c, w, h, o) => {
    const G = '#2f5a52', on = o.on; box(c, 3, 10, w - 6, h - 18, 3, G, 1.2); for (const x of [10, w - 10]) ball(c, x, h - 5, 6, 5, tone(G, -0.2)); c.fillStyle = grad(c, 0, 0, w, 14, tone(G, 0.4), G, tone(G, -0.3)); c.beginPath(); c.moveTo(0, 14); c.lineTo(3, 7); c.quadraticCurveTo(w / 2, -6, w - 3, 7); c.lineTo(w, 14); c.fill(); flat(c, 2, 12, w - 4, 3, GOLD);
    for (const x of [11, w / 2 + 3]) { const W = w / 2 - 14; flat(c, x - 2, 20, W + 4, 108, tone(G, -0.5), 2); c.fillStyle = on ? grad(c, 0, 20, 0, 128, '#d9a45c', '#b87840', '#8a5230') : grad(c, 0, 20, 0, 128, '#5f6a66', '#3f4a4c'); c.fillRect(x, 22, W, 104); }
    const D = on ? 0 : -0.42, cup = (x, y, col) => { shape(c, tone(col, D), [x - 7, y - 10], [x + 7, y - 10], [x + 4, y], [x - 4, y]); c.strokeStyle = tone(col, D); c.lineWidth = 2; c.beginPath(); c.arc(x + 8, y - 6, 3, -1.4, 1.6); c.stroke(); flat(c, x - 6, y - 8, 12, 2.4, tone('#c8485e', D)); }, plate = (x, y, r, col) => { oval(c, x, y - r, r, r, tone('#fff8ec', D)); oval(c, x, y - r, r * 0.66, r * 0.66, tone(col, D)); oval(c, x, y - r, r * 0.42, r * 0.42, tone('#fff8ec', D)); };
    for (const y of [54, 90]) flat(c, 11, y, w - 22, 3.6, tone(OAK, on ? 0.1 : -0.35)); plate(22, 54, 11, '#5f8fc4'); plate(41, 54, 10, '#e08a94'); cup(w / 2 + 14, 54, '#fff8ec'); cup(w / 2 + 34, 54, '#bcd4e6'); cup(20, 90, '#fff8ec'); cup(40, 90, '#f0c8c0'); plate(w / 2 + 14, 90, 11, '#7fa05a'); ball(c, w / 2 + 35, 81, 9, 9, tone('#f6e6d0', D)); flat(c, w / 2 + 31, 67, 8, 6, tone('#f6e6d0', D), 1); ball(c, 26, 114, 12, 11, tone('#5f8fc4', D)); plate(w / 2 + 18, 126, 12, '#d8a748'); plate(w / 2 + 36, 126, 9, '#e08a94');
    for (const x of [11, w / 2 + 3]) { const W = w / 2 - 14; shape(c, 'rgba(255,255,255,.2)', [x + 5, 126], [x + W * 0.55, 22], [x + W * 0.78, 22], [x + W * 0.36, 126]); line(c, 2.6, tone(G, 0.16), [x + W / 2, 22], [x + W / 2, 126]); line(c, 2.6, tone(G, 0.16), [x, 73], [x + W, 73]); }
    for (const x of [9, w / 2 + 1]) { box(c, x, 134, w / 2 - 10, h - 148, 2, tone(G, 0.14), 1.1); flat(c, x + 6, 141, w / 2 - 22, h - 162, tone(G, -0.22), 2); } for (const x of [w / 2 - 5, w / 2 + 5]) { ball(c, x, 76, 2.8, 2.8, GOLD); ball(c, x, 150, 2.8, 2.8, GOLD); }
  });
  A.define('bookcase-low', (c, w, h) => {
    const W = '#a4633a'; for (const [x, d] of [[16, -5], [w - 16, 5]]) line(c, 6, tone(W, -0.25), [x, h - 16], [x + d, h - 3]); box(c, 1, 6, w - 2, h - 20, 5, W, 1.2); const inner = '#4a2a22'; flat(c, 7, 13, w / 2 - 10, h - 33, inner, 2); flat(c, w / 2 + 3, 13, w / 2 - 10, h - 33, inner, 2);
    books(c, 9, w / 2 - 22, 40, 24, 41); ball(c, w / 2 - 13, 33, 7, 7, '#e8b23e'); flat(c, 7, 40, w / 2 - 10, 4, tone(W, 0.2)); pile(c, 9, h - 20, 32, ['#c8563c', '#e4b45c', '#4a8a86']); books(c, 44, w / 2 - 4, h - 20, 25, 47); books(c, w / 2 + 5, w - 9, 40, 24, 61); flat(c, w / 2 + 3, 40, w / 2 - 10, 4, tone(W, 0.2)); books(c, w / 2 + 5, w - 36, h - 20, 25, 72); box(c, w - 33, h - 40, 23, 20, 3, '#d8683c', 1); for (let i = 0; i < 3; i++) flat(c, w - 30, h - 37 + i * 5, 17, 2, tone('#d8683c', -0.45)); 
    plank(c, 0, 4, w, 8, tone(W, 0.12), 1.2);
  });
  A.define('shelf-moon', (c, w, h) => {
    const M = '#e9d8ae', R = w / 2 - 2; clip(c, q => q.rect(0, 0, w, h), () => { const path = () => { c.beginPath(); c.arc(w / 2, h / 2, R, 0.95, 5.33); c.arc(w / 2 + 19, h / 2, R * 0.83, 4.95, 1.33, true); c.closePath(); }; c.fillStyle = grad(c, 0, 0, w, h, tone(M, 0.45), M, tone(M, -0.4)); path(); c.fill(); c.strokeStyle = tone(M, -0.45); c.lineWidth = 2; path(); c.stroke(); });
    plank(c, 13, h * 0.38, w - 26, 5, tone(M, 0.1)); plank(c, 17, h * 0.72, w - 30, 5, tone(M, -0.02)); const y0 = h * 0.38, y1 = h * 0.72; pot(c, 34, y0 - 13, 8, 5, 13, WHITE); for (const a of [-2.6, -2, -1.4, -0.8]) leaf(c, 34, y0 - 12, a, 15, 6, a < -1.7 ? LEAF : LIME); ball(c, 58, y0 - 7, 7, 7, '#b79ad8'); star(c, 74, y0 - 8, 8, '#ffd76a'); books(c, 30, 62, y1, 20, 81, ['#3d5480', '#e0909a', '#e4b45c', '#8d6aa8']); box(c, 68, y1 - 12, 9, 12, 2, '#fff1d8'); line(c, 1.8, '#5a3a30', [72.5, y1 - 12], [72.5, y1 - 15]);
    for (const x of [w - 26, w - 14]) line(c, 1.2, '#e8d4a0', [x, y1 + 5], [x, y1 + 15]); star(c, w - 26, y1 + 18, 4.4, '#ffd76a'); star(c, w - 14, y1 + 16, 3.6, '#ffe9a8');
  });
  A.define('console-tv', (c, w, h) => {
    const W = '#b57848'; for (const [x, d] of [[22, -6], [w - 22, 6]]) line(c, 6, tone(W, -0.32), [x, h - 18], [x + d, h - 3]); box(c, 1, 5, w - 2, h - 21, 5, W, 1.2); const y = 13, H = h - 36, slat = (x, a) => { flat(c, x, y, a, H, tone(W, -0.5), 2); for (let i = 0; i < a / 5.4 - 0.4; i++) box(c, x + 1 + i * 5.4, y + 1, 3.8, H - 2, 1, tone(W, 0.24), 1); };
    slat(8, 46); slat(w - 54, 46); flat(c, 58, y, w - 116, H, '#3a221e', 2); flat(c, 58, y + H / 2 - 1, w - 116, 3.4, tone(W, 0.1)); box(c, 63, y + 2, 28, H / 2 - 4, 2, '#3a3a46', 1.2); for (let i = 0; i < 3; i++) oval(c, 68 + i * 5, y + H / 4, 1.4, 1.4, ['#8fe0a0', '#ffd070', '#ff8a7a'][i]); books(c, 62, w - 62, y + H, H / 2 - 3, 93); 
    plank(c, 0, 3, w, 8, tone(W, 0.1), 1.2); for (const x of [50, w - 50]) ball(c, x, y + H / 2, 2.6, 2.6, BRASS);
  });

  /* ---------- Fires of their own ---------- */

  A.define('stove-iron', (c, w, h, o) => {
    const I = '#4a4652', on = o.on, t = o.t || 0, Y = h - 92; box(c, w / 2 - 8, 0, 16, Y + 8, 2, tone(I, 0.05), 1.3); for (const y of [14, Y - 10]) box(c, w / 2 - 10, y, 20, 5, 2, tone(I, 0.18), 1.2); for (const [x, d] of [[12, -5], [w - 12, 5]]) { line(c, 7, tone(I, -0.3), [x, h - 16], [x + d, h - 4]); }
    box(c, 4, Y + 8, w - 8, 70, 6, I, 1.3); box(c, 0, Y + 4, w, 8, 3, tone(I, 0.2), 1.3); flat(c, 3, Y + 4.6, w - 18, 2.6, tone(I, 0.6), 1); 
    box(c, 11, Y + 20, w - 22, 40, 7, tone(I, 0.22), 1.2); c.save(); c.beginPath(); c.roundRect(17, Y + 25, w - 34, 30, 5); c.clip(); c.fillStyle = on ? grad(c, 0, Y + 25, 0, Y + 55, '#5a1c18', '#c8481e') : '#231a22'; c.fillRect(17, Y + 25, w - 34, 30); hearthFire(c, w / 2, Y + 55, w - 40, on, t); c.restore(); if (!on) shape(c, 'rgba(255,255,255,.14)', [22, Y + 55], [36, Y + 25], [44, Y + 25], [30, Y + 55]); line(c, 3, GOLD, [w - 14.6, Y + 34], [w - 14.6, Y + 46]); for (let i = 0; i < 5; i++) flat(c, 18 + i * (w - 42) / 4.4, Y + 66, 6, 4, on && i % 2 ? '#e8662a' : '#231a22', 2);
    // A kettle keeps warm on top
    ball(c, w / 2 + 19, Y - 3, 10, 8, '#c85a48', 1.1); bend(c, 2.6, '#8a3a34', w / 2 + 11, Y - 8, w / 2 + 19, Y - 20, w / 2 + 27, Y - 8); line(c, 3.4, '#c85a48', [w / 2 + 27, Y - 2], [w / 2 + 33, Y - 9]);
  });
  A.define('mantel-white', (c, w, h, o) => {
    const W = '#f3ece0', on = o.on, t = o.t || 0; box(c, 10, 14, w - 20, h - 16, 2, W, 0.9); flat(c, 30, 40, w - 60, h - 46, '#8d5a4a', 2); for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const x = 30 + i * 13 - (r % 2) * 6; if (x > w - 34) continue; flat(c, Math.max(30, x), 41 + r * 9.4, Math.min(12, w - 31 - Math.max(30, x)), 8, tone('#b06a52', (rnd(r * 9 + i) - 0.5) * 0.4), 1); }
    const arch = q => { q.moveTo(44, h - 8); q.lineTo(44, 70); q.quadraticCurveTo(w / 2, 40, w - 44, 70); q.lineTo(w - 44, h - 8); q.closePath(); }; c.fillStyle = on ? grad(c, 0, 50, 0, h - 8, '#2c161c', '#4e1f1a') : '#251a22'; c.beginPath(); arch(c); c.fill(); clip(c, arch, () => { for (let i = 0; i < 3; i++) flat(c, 44, 66 + i * 17, w - 88, 2, 'rgba(0,0,0,.25)'); hearthFire(c, w / 2, h - 10, w - 96, on, t); });
    for (const x of [8, w - 30]) { box(c, x, 26, 22, h - 32, 2, W, 1); for (const d of [6, 11, 16]) line(c, 2, tone(W, -0.32), [x + d, 40], [x + d, h - 18]); box(c, x - 2, h - 14, 26, 10, 1, tone(W, -0.06), 1); box(c, x - 1, 27, 24, 8, 1, tone(W, 0.2), 1); } box(c, 30, 24, w - 60, 14, 1, tone(W, -0.04), 0.9); heart(c, w / 2, 31, 5, tone(W, -0.24)); for (const s of [-1, 1]) bend(c, 2.2, tone(W, -0.3), w / 2 + s * 9, 31, w / 2 + s * 22, 25, w / 2 + s * 36, 32);
    box(c, 0, 12, w, 9, 2, tone(W, 0.2), 1); flat(c, 6, 20, w - 12, 4, tone(W, -0.34)); box(c, 4, h - 7, w - 8, 7, 1, '#cbbfb4', 1);
  });
  // Clay, smoothed by hand: round belly, a round mouth, wood below
  A.define('fire-clay', (c, w, h, o) => {
    const C = '#dd9466', on = o.on, t = o.t || 0, X = w / 2; c.fillStyle = grad(c, 0, 0, w, h * 0.6, tone(C, 0.42), C, tone(C, -0.42)); c.beginPath(); c.moveTo(X - 13, 0); c.lineTo(X + 13, 0); c.bezierCurveTo(X + 15, h * 0.32, X + 20, h * 0.36, w - 14, h * 0.5); c.bezierCurveTo(w + 1, h * 0.6, w - 1, h * 0.76, w - 4, h - 34); c.lineTo(4, h - 34); c.bezierCurveTo(1, h * 0.76, -1, h * 0.6, 14, h * 0.5); c.bezierCurveTo(X - 20, h * 0.36, X - 15, h * 0.32, X - 13, 0); c.fill();
    bend(c, 4, tone(C, 0.6), X - 8, 6, X - 9, h * 0.34, X - 32, h * 0.47); flat(c, X - 13, h * 0.17, 26, 4, '#fff0d8'); for (let i = 0; i < 4; i++) shape(c, i % 2 ? '#3f86c0' : '#c8503a', [X - 12 + i * 6, h * 0.19 + 4], [X - 6 + i * 6, h * 0.19 + 4], [X - 9 + i * 6, h * 0.19 + 12]);
    const y = h - 40, arch = q => { q.moveTo(X - 28, y); q.lineTo(X - 28, y - 24); q.bezierCurveTo(X - 28, y - 58, X + 28, y - 58, X + 28, y - 24); q.lineTo(X + 28, y); q.closePath(); }; c.strokeStyle = tone(C, 0.55); c.lineWidth = 8; c.beginPath(); arch(c); c.stroke(); c.fillStyle = on ? grad(c, 0, y - 50, 0, y, '#3a1a1c', '#5e241a') : '#2a1a1e'; c.beginPath(); arch(c); c.fill(); clip(c, arch, () => hearthFire(c, X, y, 58, on, t));
    box(c, 0, h - 42, w, 10, 4, tone(C, 0.3), 1.1); box(c, 4, h - 33, w - 8, 33, 3, tone(C, -0.12), 1.1); const nook = q => { q.moveTo(X - 36, h - 2); q.lineTo(X - 36, h - 16); q.quadraticCurveTo(X, h - 36, X + 36, h - 16); q.lineTo(X + 36, h - 2); q.closePath(); }; c.fillStyle = '#4a261e'; c.beginPath(); nook(c); c.fill(); clip(c, nook, () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const x = X - 31 + i * 10 + (r % 2) * 5, q = h - 6 - r * 8; oval(c, x, q, 5, 4.6, '#8a5636'); oval(c, x - 0.4, q - 0.4, 3.6, 3.2, '#e4b880'); oval(c, x, q, 1.4, 1.2, '#b07a48'); } });
  });
})(window);
