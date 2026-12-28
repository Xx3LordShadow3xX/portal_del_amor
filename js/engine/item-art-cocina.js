/* ========================================
   ENGINE / ITEM ART for the kitchen, the dining table and the cinema
   Drawings for js/data/items-cocina.js, made with the brushes of js/engine/item-art.js
   (WOL.ItemArt.brush). Centimetres, light from the upper left.
   ======================================== */

(function (root) {
  const WOL = root.WOL, A = WOL.ItemArt, { tone, fade, grad, round, box, flat, ball, oval, shape, line, bend, heart, star, leaf, flower, halo, flame, steam, legs, frame, pot, lampshade } = A.brush;
  const TAU = Math.PI * 2, PINE = '#cf9256', HONEY = '#e0ac68', WALNUT = '#86502f', DARK = '#5a3322', CREAM = '#f6e8cf', WHITE = '#fbf6ec', BRASS = '#dca850', COPPER = '#d9804f', IRON = '#5b5563', INK = '#3a2430';
  const RED = '#cf4452', GREEN = '#5f8a66', LEAF = '#5fa052', DEEP = '#3b7a3e', SKY = '#7fbfe0', SEA = '#3f7fb8', SUN = '#ffcb4a', CLAY = '#cf6f4a', ROSE = '#ef9db0', GLASS = '#cfe6ea';
  const rnd = i => { const v = Math.sin(i * 91.7 + 5.3) * 43758.5; return v - Math.floor(v); };

  /* ---------- Brushes of this file ---------- */

  const clip = (c, x, y, w, h, r, draw) => { c.save(); c.beginPath(); c.roundRect(x, y, w, h, r || 0); c.clip(); draw(); c.restore(); };
  // Boards side by side, each a little different, with a dark seam and some grain
  function boards(c, x, y, w, h, n, col, lying) {
    const q = (lying ? h : w) / n;
    for (let i = 0; i < n; i++) {
      const k = (rnd(i + n * 3 + w) - 0.5) * 0.18 - i / n * 0.14, X = lying ? x : x + i * q, Y = lying ? y + i * q : y, W = lying ? w : q, H = lying ? q : h;
      c.fillStyle = grad(c, X, Y, X + W * 0.4, Y + H, tone(col, 0.22 + k), tone(col, 0.02 + k), tone(col, -0.26 + k)); c.fillRect(X, Y, W + 0.4, H + 0.4);
      if (i) flat(c, X, Y, lying ? W : 1.6, lying ? 1.6 : H, tone(col, -0.5));
      const g = tone(col, -0.2 + k); if (lying) line(c, 1.2, g, [X + W * 0.15, Y + H * 0.6], [X + W * (0.4 + 0.3 * rnd(i)), Y + H * 0.55]); else line(c, 1.2, g, [X + W * 0.55, Y + H * 0.12], [X + W * 0.6, Y + H * (0.4 + 0.3 * rnd(i))]);
    }
  }
  // A cupboard door or the front of a drawer: dark gap, lit frame, sunken middle
  function door(c, x, y, w, h, col, sunk) {
    flat(c, x - 1.4, y - 1.4, w + 2.8, h + 2.8, tone(col, -0.55), 3); box(c, x, y, w, h, 2, tone(col, 0.14), 0.9);
    const m = sunk === undefined ? 6 : sunk; if (!m) return;
    flat(c, x + m, y + m, w - m * 2, h - m * 2, tone(col, -0.3), 1.5); flat(c, x + m + 1.6, y + m + 2, w - m * 2 - 1.6, h - m * 2 - 2, tone(col, -0.06), 1);
  }
  const knob = (c, x, y, col, r) => { oval(c, x + 0.8, y + 1.4, (r || 3.2) + 0.6, (r || 3.2) + 0.4, 'rgba(40,14,30,.45)'); ball(c, x, y, r || 3.2, r || 3.2, col || BRASS, 1.1); };
  const shine = (c, x, y, w, col, k) => flat(c, x, y, w, 2.6, tone(col, k || 0.5), 1.3);
  // Checked cloth. Clip first
  function checks(c, x, y, w, h, s, col, base) { flat(c, x, y, w, h, base || '#fff4e4'); for (let i = 0; i * s < w; i += 2) flat(c, x + i * s, y, s, h, fade(col, 0.55)); for (let j = 0; j * s * 0.9 < h; j += 2) flat(c, x, y + j * s * 0.9, w, s * 0.9, fade(col, 0.5)); }
  // Hangs in folds: dark and light stripes over whatever is there
  function folds(c, x, y, w, h, n) { for (let i = 0; i < n; i++) { const q = w / n; c.fillStyle = grad(c, x + i * q, 0, x + (i + 1) * q, 0, 'rgba(255,248,230,.3)', 'rgba(255,248,230,0)', 'rgba(50,16,40,.38)'); c.fillRect(x + i * q, y, q, h); } }
  // A glazed tile with a small pattern. kind 0: blue flower, 1: yellow cross, 2: blue corners
  function tile(c, x, y, s, kind, base) {
    box(c, x + 0.5, y + 0.5, s - 1, s - 1, 1.5, base || '#f4f3ea', 0.45); const m = s / 2;
    if (kind === 0) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) oval(c, x + m + a * s * 0.23, y + m + b * s * 0.23, s * 0.15, s * 0.15, SEA); oval(c, x + m, y + m, s * 0.13, s * 0.13, SUN); }
    else if (kind === 1) { shape(c, SUN, [x + m, y + s * 0.16], [x + s * 0.84, y + m], [x + m, y + s * 0.84], [x + s * 0.16, y + m]); oval(c, x + m, y + m, s * 0.14, s * 0.14, SEA); }
    else for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.fillStyle = SEA; c.beginPath(); c.moveTo(x + a * s, y + b * s); c.arc(x + a * s, y + b * s, s * 0.36, a ? b ? Math.PI : TAU / 4 : b ? -TAU / 4 : 0, a ? b ? TAU * 0.75 : Math.PI : b ? 0 : TAU / 4); c.fill(); }
  }
  // A plate that stands on its edge
  function plate(c, x, y, r, rim, mid, deco) { oval(c, x + 0.8, y + 1, r + 0.6, r + 0.6, 'rgba(40,14,30,.4)'); ball(c, x, y, r, r, rim, 0.8); oval(c, x, y, r * 0.66, r * 0.66, tone(mid, -0.14)); oval(c, x + 0.4, y + 0.6, r * 0.6, r * 0.6, mid); if (deco) deco(x, y, r); }
  function mug(c, x, y, w, h, col, side) { const s = side || 1; c.strokeStyle = tone(col, -0.18); c.lineWidth = 2.8; c.beginPath(); c.ellipse(x + s * w / 2, y + h * 0.48, w * 0.3, h * 0.28, 0, 0, 7); c.stroke(); box(c, x - w / 2, y, w, h, 2.4, col, 1.1); oval(c, x, y + 1, w / 2 - 0.6, 1.8, tone(col, -0.5)); }
  // A jar of glass: fill(x, y, w, h) paints what is inside
  function jar(c, x, y, w, h, lid, fill) {
    flat(c, x - w / 2, y + 5, w, h - 5, tone(GLASS, -0.35), 4); clip(c, x - w / 2 + 1.4, y + 6, w - 2.8, h - 7.4, 3, () => { flat(c, x - w / 2, y, w, h, '#e4f1f0'); fill(x - w / 2 + 1.4, y + 11, w - 2.8, h - 12); });
    line(c, 2.2, 'rgba(255,255,255,.85)', [x - w / 2 + 3.4, y + 9], [x - w / 2 + 3.4, y + h - 6]); box(c, x - w / 2 + 1, y, w - 2, 7, 2, lid, 1.1);
  }
  // Copper, brass, enamel: a pan or pot seen from the side. y = rim
  function pan(c, x, y, w, h, col) { c.fillStyle = grad(c, x - w / 2, 0, x + w / 2, 0, tone(col, -0.1), tone(col, 0.5), col, tone(col, -0.45)); c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2 - 1, y + h * 0.7); c.quadraticCurveTo(x + w / 2 - 2, y + h, x + w / 2 - 8, y + h); c.lineTo(x - w / 2 + 8, y + h); c.quadraticCurveTo(x - w / 2 + 2, y + h, x - w / 2 + 1, y + h * 0.7); c.closePath(); c.fill(); flat(c, x - w / 2 - 1.4, y - 1.4, w + 2.8, 3.2, tone(col, 0.4), 1.6); }
  const lemon = (c, x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a || 0); oval(c, 0, 0, r * 1.28, r * 0.9, tone('#ffd23e', -0.22)); oval(c, r * 1.1, 0, r * 0.4, r * 0.3, tone('#ffd23e', -0.1)); oval(c, -0.6, -0.8, r * 1.1, r * 0.74, '#ffd840'); oval(c, -r * 0.35, -r * 0.35, r * 0.42, r * 0.24, '#fff6b8'); c.restore(); };
  const lawn = (c, x, y, w, n, h, seed, a, b) => { for (let i = 0; i < n; i++) leaf(c, x + (i + 0.5) * w / n, y, -1.57 + (rnd(i + seed) - 0.5) * 1.7, h * (0.7 + rnd(i + seed + 9) * 0.5), h * 0.3, i % 2 ? a : b); };

  /* What is inside of a fridge when it stands open: the same places in every fridge */
  function larder(c, M, W) {
    box(c, 12, 10, 60, 148, 6, '#fff3d2'); flat(c, 16, 14, 52, 140, W || '#fffbe9', 3); halo(c, 42, 26, 34, '#ffe9a0', 0.7); for (const y of [50, 86, 122]) { flat(c, 14, y, 56, 4, '#b9d4cc'); flat(c, 14, y, 56, 1.6, '#f2fffb'); }
    box(c, 20, 26, 13, 24, 3, '#f2f6fb'); flat(c, 20, 33, 13, 8, '#6fa3c8'); box(c, 37, 34, 18, 16, 3, '#f0c04a'); flat(c, 39, 38, 14, 5, '#fff4d8'); ball(c, 62, 43, 6, 6, '#d9574e');
    box(c, 19, 70, 26, 16, 3, '#ffb0c0'); flat(c, 19, 77, 26, 4, '#fff0e4'); for (const x of [25, 33, 41]) ball(c, x, 68, 3, 3, '#d93c46'); box(c, 50, 60, 9, 26, 3, '#7fc25e'); box(c, 61, 64, 8, 22, 3, '#e8874a');
    c.fillStyle = grad(c, 18, 104, 66, 122, '#f2d9a0', '#c98a48'); c.beginPath(); c.roundRect(18, 105, 48, 17, 4); c.fill(); for (let i = 0; i < 4; i++) oval(c, 26 + i * 11, 106, 5, 3.4, '#fff0c8'); for (const x of [25, 37, 49, 61]) ball(c, x, 145, 7, 7, x === 37 ? '#76b84e' : x === 61 ? '#ffd23e' : '#e8874a');
    box(c, 0, 0, 12, 168, 4, tone(M, -0.2), 1.2); flat(c, 8, 10, 3, 148, tone(M, 0.4));
  }

  /* ---------- The kitchen of the cabin ---------- */

  A.define('stove-cabana', (c, w, h, o) => {
    const G = '#4f7f66', t = o.t || 0, g = 0.8 + 0.2 * Math.sin(t * 3.1) * Math.sin(t * 7.3);
    for (const x of [10, 70]) { box(c, x, 84, 9, 12, 2, IRON, 1.2); oval(c, x + 4.5, 94.4, 7, 2.2, tone(IRON, -0.3)); }
    box(c, 3, 13, 82, 74, 5, G, 1.1); flat(c, 5, 83, 78, 4, tone(G, -0.5));
    // The door of the fire, and what burns behind it
    flat(c, 8, 33, 34, 34, tone(IRON, -0.4), 5); box(c, 10, 35, 30, 30, 4, IRON, 1.1);
    clip(c, 14, 39, 22, 21, 3, () => { flat(c, 14, 39, 22, 21, '#2a1820'); if (o.on) { c.globalAlpha = g; c.fillStyle = grad(c, 0, 39, 0, 60, '#a83a22', '#ff8a34', '#ffd67a'); c.fillRect(14, 39, 22, 21); c.globalAlpha = 1; for (const [x, s, i] of [[19, 5, 1], [26, 6.6, 2], [32, 4.8, 3]]) flame(c, x, 60, s, t, i); } line(c, 5, '#5a2f22', [14, 59.6], [36, 58]); if (!o.on) line(c, 2, '#8a4a34', [18, 58], [31, 57]); });
    for (const x of [21, 29]) flat(c, x, 38, 2, 23, tone(IRON, -0.25)); knob(c, 40, 50, BRASS);
    flat(c, 12, 71, 26, 9, tone(IRON, -0.35), 2); box(c, 13, 72, 24, 7, 2, IRON, 1); flat(c, 21, 74, 8, 2.4, BRASS, 1);
    // The oven
    door(c, 47, 34, 34, 46, G, 5); box(c, 52, 44, 24, 18, 3, '#3c2a34', 0.7); flat(c, 54, 46, 9, 3, 'rgba(255,240,220,.5)', 1); flat(c, 54, 55, 20, 5, 'rgba(255,170,90,.45)', 2); box(c, 50, 37.6, 28, 4, 2, BRASS, 1.2); heart(c, 64, 71, 4.6, BRASS);
    // Taps, rail, and the plate everything stands on
    for (const x of [14, 26, 50, 62, 74]) knob(c, x, 21, CREAM, 3.6); line(c, 3, BRASS, [3, 28.6], [85, 28.6]); shine(c, 6, 27, 60, BRASS, 0.5); for (const x of [4, 84]) ball(c, x, 28.6, 3, 3, BRASS);
    box(c, 0, 6, 88, 9, 3, tone(IRON, -0.05), 1.3); for (const x of [24, 63]) { oval(c, x, 6.6, 14, 2.6, tone(IRON, -0.45)); oval(c, x, 6, 12, 1.8, tone(IRON, 0.3)); }
  });
  A.define('fridge-cabana', (c, w, h, o) => {
    legs(c, 163, 9, DARK, 11, 67); if (o && o.bare) { boards(c, 2, 2, 74, 163, 5, PINE); larder(c, PINE); return; }
    clip(c, 2, 2, 74, 163, 9, () => boards(c, 2, 2, 74, 163, 5, HONEY));
    box(c, 2, 2, 74, 7, 4, WALNUT, 1.2); shine(c, 6, 3, 58, WALNUT, 0.55); box(c, 2, 157, 74, 8, 2, WALNUT, 1);
    flat(c, 3, 51, 72, 5, tone(DARK, -0.4)); flat(c, 3, 56, 72, 2.4, tone(HONEY, 0.5));
    for (const y of [19, 38, 72, 140]) { box(c, 1, y, 21, 7, 3, tone(IRON, -0.15), 1.3); ball(c, 17, y + 3.5, 2, 2, tone(IRON, 0.6)); }
    for (const y of [22, 66]) { flat(c, 60, y - 1, 11, 26, tone(HONEY, -0.45), 5); box(c, 61.6, y, 8, 25, 3, tone(IRON, -0.1), 1.4); flat(c, 63, y + 3, 2, 18, tone(IRON, 0.6), 1); }
    // A checked towel over the handle, and a heart cut into the wood
    clip(c, 52, 80, 21, 40, 3, () => { checks(c, 52, 80, 21, 40, 5.3, RED); folds(c, 52, 80, 21, 40, 2); }); flat(c, 52, 118, 21, 3, tone(RED, -0.2), 1); 
    heart(c, 38, 30, 9, tone(DARK, 0.05)); heart(c, 38.8, 31, 6.6, tone(HONEY, -0.35));
    flat(c, 25, 90, 20, 23, '#fff6e2', 1); shape(c, '#f0dcb4', [45, 113], [45, 105], [37, 113]); shape(c, DEEP, [35, 93], [42, 106], [28, 106]); flat(c, 33.6, 105, 3, 4, DARK); ball(c, 35, 90, 3, 3, RED);
  });
  A.define('counter-cabana', (c, w, h) => {
    box(c, 3, 34, 144, 74, 3, PINE, 1.1); flat(c, 6, 104, 138, 7, tone(DARK, -0.3));
    for (const [y, q] of [[40, 15], [59, 20], [83, 20]]) { door(c, 8, y, 36, q, PINE, 3.4); box(c, 20, y + q / 2 - 1.8, 12, 4, 2, BRASS, 1.1); }
    door(c, 50, 40, 36, 63, PINE); heart(c, 68, 66, 7, tone(DARK, -0.1)); heart(c, 68.8, 67, 4.6, tone(PINE, -0.38)); knob(c, 81, 72);
    // Under the sink hangs a curtain
    flat(c, 92, 40, 50, 64, tone(DARK, -0.5), 2); line(c, 3, BRASS, [91, 57], [143, 57]);
    c.save(); c.beginPath(); c.moveTo(93, 57); c.lineTo(141, 57); c.lineTo(142, 101); for (let i = 0; i < 6; i++) c.quadraticCurveTo(138 - i * 8.3, 107, 133.6 - i * 8.3, 101); c.lineTo(92, 101); c.closePath(); c.clip(); checks(c, 92, 57, 50, 50, 6.2, RED); folds(c, 92, 57, 50, 50, 6); c.restore();
    // Butcher block, copper sink, brass tap
    clip(c, 0, 21, 150, 14, 3, () => { boards(c, 0, 21, 150, 14, 9, HONEY); flat(c, 0, 21, 150, 4, tone(HONEY, 0.5)); flat(c, 0, 32, 150, 3, tone(HONEY, -0.45)); });
    box(c, 90, 21, 52, 33, 5, COPPER, 1.25); flat(c, 94, 24, 44, 6, tone(COPPER, -0.6), 3); flat(c, 96, 26.6, 40, 2.4, '#9fd0dc', 1); shine(c, 96, 34, 24, COPPER, 0.6); for (let i = 0; i < 8; i++) oval(c, 96 + (i % 4) * 11 + (i > 3 ? 5 : 0), 41 + (i >> 2) * 7, 2.6, 2, tone(COPPER, i % 2 ? 0.34 : -0.18));
    line(c, 5, BRASS, [115, 22], [115, 9]); bend(c, 5, BRASS, 115, 9, 113, 0, 102, 5); line(c, 5, BRASS, [102, 5], [102, 11]); bend(c, 1.8, tone(BRASS, 0.6), 113, 10, 111, 2, 103, 5); for (const x of [107, 124]) { flat(c, x - 1.4, 15, 3, 7, tone(BRASS, -0.2)); ball(c, x, 14, 3, 2.6, CREAM); }
  });
  A.define('cupboard-cabana', (c, w, h) => {
    legs(c, 184, 10, DARK, 12, 100); box(c, 4, 8, 104, 178, 3, PINE, 1.1);
    clip(c, 11, 22, 90, 78, 2, () => boards(c, 11, 22, 90, 78, 6, tone(WALNUT, -0.28)));
    // Upstairs plates and mugs, downstairs what was cooked in summer
    [[24, '#6f9fc0'], [46, RED], [68, '#6f9fc0'], [90, RED]].forEach(([x, col], i) => plate(c, x, 44, 11, col, '#fff6e6', (a, b, r) => i % 2 ? heart(c, a, b, 4, RED) : flower(c, a, b, 5, '#6f9fc0', SUN)));
    box(c, 9, 56, 94, 5, 1, HONEY, 1); 
    jar(c, 21, 70, 16, 28, RED, (x, y, W, H) => { flat(c, x, y, W, H, '#c9304a'); for (let i = 0; i < 6; i++) ball(c, x + 3 + (i % 3) * 5, y + 4 + (i / 3 | 0) * 6, 2.6, 2.6, '#f0607a', 0.6); }); jar(c, 39, 66, 15, 32, HONEY, (x, y, W, H) => flat(c, x, y, W, H, grad(c, 0, y, 0, y + H, '#ffc65a', '#e08a2a')));
    jar(c, 57, 72, 15, 26, GREEN, (x, y, W, H) => { flat(c, x, y, W, H, '#9cc06a'); for (let i = 0; i < 3; i++) flat(c, x + 1.6 + i * 4, y + 1, 2.6, H - 2, '#5f8f4a', 1.3); }); mug(c, 75, 84, 12, 14, '#6f9fc0'); mug(c, 92, 84, 12, 14, CREAM);
    box(c, 8, 98, 96, 5, 1, HONEY, 1);
    for (const x of [6, 53, 101]) box(c, x, 14, 5, 88, 1, tone(PINE, 0.08), 1); c.fillStyle = tone(PINE, 0.1); c.beginPath(); c.moveTo(8, 14); c.lineTo(104, 14); c.lineTo(104, 24); for (let i = 0; i < 6; i++) c.quadraticCurveTo(96 - i * 16, 34, 88 - i * 16, 24); c.closePath(); c.fill(); for (let i = 0; i < 5; i++) heart(c, 24 + i * 16, 20, 3.2, tone(DARK, 0));
    for (const x of [10, 58]) { door(c, x, 108, 44, 17, PINE, 3.6); box(c, x + 15, 114.6, 14, 4, 2, BRASS, 1.1); door(c, x, 130, 44, 50, PINE); knob(c, x === 10 ? 48 : 64, 152); }
    box(c, 0, 4, 112, 10, 3, HONEY, 1.2); shine(c, 5, 5, 92, HONEY, 0.55); box(c, 2, 183, 108, 5, 2, WALNUT);
  });
  A.define('island-cabana', (c, w, h) => {
    const G = '#6f9a7c'; flat(c, 14, 40, w - 28, 28, 'rgba(52,22,30,.72)');
    const basket = (x, W, col) => { shape(c, grad(c, x, 0, x + W, 0, tone(col, 0.35), col, tone(col, -0.42)), [x, 54], [x + W, 54], [x + W - 3, 73], [x + 3, 73]); for (let j = 0; j < 2; j++) for (let i = 0; i < W / 9 - 1; i++) flat(c, x + 4 + i * 9 + j * 4, 60 + j * 6, 5.4, 3.6, tone(col, j ? 0.4 : -0.34), 1); line(c, 3.4, tone(col, 0.5), [x, 55], [x + W, 55]); };
    for (const [x, y, q] of [[32, 51, 7], [45, 49, 7.4], [57, 51, 7]]) { ball(c, x, y, q, q, '#e0a35a'); } basket(24, 41, '#d2a25e'); lawn(c, 78, 55, 18, 5, 17, 3, '#7fbf5a', DEEP); for (const x of [102, 114]) ball(c, x, 51, 7, 7, '#e8543e'); basket(77, 43, '#d2a25e');
    box(c, 6, 72, w - 12, 7, 2, G, 1); for (const x of [8, w - 18]) box(c, x, 38, 10, h - 39, 2, G, 1.1);
    box(c, 5, 15, w - 10, 25, 3, G, 1.1); for (const x of [11, 53, 95]) { door(c, x, 20, 36, 16, tone(G, 0.12), 0); box(c, x + 11, 26, 14, 4.4, 2, BRASS, 1.2); }
    line(c, 3.4, BRASS, [w - 6, 24], [w, 24]); clip(c, w - 13, 23, 12, 34, 2, () => { checks(c, w - 13, 23, 12, 34, 4, RED); folds(c, w - 13, 23, 12, 34, 1); });
    clip(c, 0, 3, w, 13, 3, () => { boards(c, 0, 3, w, 13, 9, HONEY); flat(c, 0, 3, w, 3.6, tone(HONEY, 0.55)); flat(c, 0, 13, w, 3, tone(HONEY, -0.5)); });
  });
  A.define('shelf-cabana', (c, w, h) => {
    for (const x of [14, w - 20]) { box(c, x, 8, 6, 44, 2, tone(WALNUT, -0.1)); bend(c, 4, tone(WALNUT, -0.2), x + 3, 22, x + 14, 20, x + 14, 11); bend(c, 4, tone(WALNUT, -0.2), x + 3, 63, x + 14, 61, x + 14, 52); }
    plate(c, 34, 33, 11, '#6f9fc0', '#fff6e6'); plate(c, 52, 33, 11, RED, '#fff6e6', (x, y) => heart(c, x, y, 4.4, RED)); box(c, 66, 25, 15, 19, 3, CREAM, 1.1); flat(c, 66, 32, 15, 5, GREEN); ball(c, 73.5, 24, 6, 3, WALNUT); 
    pan(c, 95, 31, 21, 13, COPPER); line(c, 3, tone(COPPER, -0.3), [84, 34], [80, 32]); box(c, 86, 27.6, 18, 3.4, 1.6, tone(COPPER, 0.3)); ball(c, 95, 26, 2.2, 2.2, BRASS);
    box(c, 1, 3, w - 2, 9, 3, HONEY, 1.2); shine(c, 5, 3.6, w - 16, HONEY, 0.5); box(c, 1, 44, w - 2, 8, 3, HONEY, 1.2); shine(c, 5, 44.6, w - 16, HONEY, 0.5);
    [RED, CREAM, '#6f9fc0', GREEN, SUN].forEach((col, i) => { const x = 23 + i * 19; bend(c, 2.4, BRASS, x + 5, 51, x + 11, 55, x + 6, 60); c.save(); c.translate(x, 60); c.rotate(-0.12); mug(c, 0, 0, 12.5, 14, col); c.restore(); });
  });
  A.define('pot-rack', (c, w, h) => {
    for (const x of [22, w - 22]) { for (let i = 0; i < 4; i++) { c.strokeStyle = tone(IRON, i % 2 ? 0.25 : -0.05); c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, 4 + i * 6, 2.4, 3.6, 0, 0, 7); c.stroke(); } }
    boards(c, 5, 26, w - 10, 8, 2, WALNUT, true); for (const x of [2, w - 8]) box(c, x, 23, 6, 14, 2, IRON, 1.2); shine(c, 9, 26, w - 26, WALNUT, 0.45);
    const hook = x => bend(c, 2.6, tone(IRON, 0.15), x, 33, x + 5, 38, x, 42);
    const pan2 = (x, r, col, k) => { hook(x); line(c, 4.4, tone(col, -0.3), [x, 42], [x, 55]); oval(c, x + 1, 54 + r, r + 0.8, r + 0.8, 'rgba(40,14,30,.35)'); ball(c, x, 53 + r, r, r, col, 1.15); oval(c, x + 0.6, 54 + r, r * 0.76, r * 0.76, tone(col, k)); bend(c, 2, tone(col, 0.7), x - r * 0.5, 53 + r * 1.2, x - r * 0.6, 53 + r * 0.55, x - r * 0.05, 53 + r * 0.42); };
    pan2(26, 14, COPPER, -0.28); pan2(60, 11, IRON, -0.35); pan2(132, 14.5, COPPER, -0.28);
    hook(95); c.strokeStyle = BRASS; c.lineWidth = 2.6; c.beginPath(); c.moveTo(82, 58); c.quadraticCurveTo(95, 30, 108, 58); c.stroke(); pan(c, 95, 58, 32, 22, COPPER); line(c, 2, tone(COPPER, 0.65), [86, 63], [86, 74]);
    hook(44); line(c, 2.8, HONEY, [44, 42], [44, 60]); oval(c, 44, 64, 4, 5.4, HONEY); hook(76); line(c, 2.6, '#cfd6da', [76, 42], [76, 57]); c.strokeStyle = '#cfd6da'; c.lineWidth = 1.7; for (const q of [2, 5]) { c.beginPath(); c.ellipse(76, 65, q, 8, 0, 0, 7); c.stroke(); } hook(114); lawn(c, 109, 42, 10, 1, 1, 2, LEAF, DEEP); for (let i = 0; i < 6; i++) leaf(c, 114, 44, 1.57 + (i - 2.5) * 0.24, 19, 6, i % 2 ? LEAF : GREEN); flat(c, 111, 41, 6, 5, HONEY, 1);
  });
  A.define('hood-copper', (c, w, h) => {
    box(c, 33, 0, 34, 34, 2, COPPER, 1.15); for (const y of [9, 26]) { box(c, 31, y, 38, 5, 1.6, BRASS, 1.2); }
    c.fillStyle = grad(c, 6, 20, 94, 60, tone(COPPER, 0.1), tone(COPPER, 0.42), COPPER, tone(COPPER, -0.42)); c.beginPath(); c.moveTo(32, 32); c.lineTo(68, 32); c.bezierCurveTo(72, 52, 88, 58, 97, 70); c.lineTo(3, 70); c.bezierCurveTo(12, 58, 28, 52, 32, 32); c.fill();
    bend(c, 2.4, tone(COPPER, -0.5), 44, 34, 40, 56, 32, 68); bend(c, 2.4, tone(COPPER, -0.55), 57, 34, 61, 56, 69, 68); bend(c, 3, tone(COPPER, 0.75), 34, 40, 29, 56, 18, 65);
    box(c, 0, 68, w, 11, 3, WALNUT, 1.2); shine(c, 5, 69, 80, WALNUT, 0.5); for (let i = 0; i < 6; i++) ball(c, 10 + i * 16, 74, 2.2, 2.2, BRASS);
    for (const [x, col] of [[20, '#cfd6da'], [36, HONEY], [66, COPPER], [80, '#cfd6da']]) { line(c, 2.2, col, [x, 79], [x, 84]); oval(c, x, 85, 3.6, 3, col); }
  });
  A.define('rug-kitchen', (c, w, h) => {
    const q = (u, v) => [15 * (1 - v) + u * (w - 30 * (1 - v)), 2 + v * (h - 4)]; const band = (u0, u1, col) => shape(c, grad(c, 0, 0, w * 0.4, h, tone(col, 0.18), col, tone(col, -0.24)), q(u0, 0), q(u1, 0), q(u1, 1), q(u0, 1));
    for (let i = 0; i < 9; i++) { const v = (i + 0.5) / 9; for (const [u, d] of [[0, -6], [1, 6]]) { const p = q(u, v); line(c, 2.4, i % 2 ? '#f6e6cc' : '#d9c2a0', p, [p[0] + d, p[1] + 1]); } }
    [[0, 1, '#f0dcc0'], [0.03, 0.12, RED], [0.15, 0.19, GREEN], [0.22, 0.25, RED], [0.75, 0.78, RED], [0.81, 0.85, GREEN], [0.88, 0.97, RED]].forEach(b => band(...b));
    for (let i = 0; i < 5; i++) { const u = 0.31 + i * 0.095, s = 0.036; shape(c, i % 2 ? GREEN : RED, q(u, 0.2), q(u + s, 0.5), q(u, 0.8), q(u - s, 0.5)); shape(c, '#fff0d6', q(u, 0.38), q(u + s * 0.4, 0.5), q(u, 0.62), q(u - s * 0.4, 0.5)); }
    for (let i = 0; i < 6; i++) line(c, 1, 'rgba(70,24,40,.16)', q(0, 0.12 + i * 0.15), q(1, 0.12 + i * 0.15));
  });

  /* ---------- The kitchen of the sun ---------- */

  A.define('stove-sol', (c, w, h) => {
    legs(c, 86, 10, SEA, 12, 76); box(c, 3, 12, 82, 76, 6, WHITE, 1);
    for (let i = 0; i < 6; i++) tile(c, 5.5 + i * 13, 26, 12.6, i % 2 ? 1 : 0);
    for (const x of [15, 28, 60, 73]) knob(c, x, 19.6, SUN, 3.8); flat(c, 37, 15.6, 14, 7.4, '#33567a', 2); flat(c, 40, 18, 8, 2.6, '#9ff0e0', 1);
    flat(c, 11, 42, 66, 42, tone(SKY, -0.4), 5); box(c, 12.4, 43, 63, 39, 4, SKY, 1); box(c, 20, 54, 48, 21, 4, '#33466a', 0.8); flat(c, 23, 57, 14, 4, 'rgba(255,255,255,.45)', 2); flat(c, 24, 67, 40, 6, 'rgba(255,190,90,.6)', 3); box(c, 18, 46, 52, 4.4, 2, SUN, 1.1);
    clip(c, 50, 48, 17, 24, 2, () => { flat(c, 50, 48, 17, 24, '#fff8ea'); for (const y of [53, 60, 67]) flat(c, 50, y, 17, 3, SUN); folds(c, 50, 48, 17, 24, 2); });
    box(c, 0, 6, 88, 8, 3, SEA, 1.1); shine(c, 5, 6.6, 70, SEA, 0.5); for (const x of [24, 63]) { oval(c, x, 6, 13, 2.4, INK); oval(c, x, 5.4, 10, 1.5, '#7a7488'); }
  });
  A.define('fridge-sol', (c, w, h, o) => {
    const M = '#6fb6dc'; legs(c, 164, 8, '#b9c4cc', 12, 66); box(c, 2, 2, 74, 164, 17, M, 1.1); if (o && o.bare) { larder(c, M); return; }
    flat(c, 4, 55, 70, 4.4, tone(M, -0.45)); flat(c, 5, 59.4, 68, 2.4, tone(M, 0.6)); bend(c, 5, tone(M, 0.65), 10, 46, 8, 13, 22, 9); flat(c, 8, 66, 5, 84, tone(M, 0.5), 2.5);
    flat(c, 4, 143, 70, 8, SUN); flat(c, 4, 143, 70, 2.4, '#fff0b0'); flat(c, 4, 154, 70, 4, WHITE);
    for (const [y, H] of [[24, 24], [68, 36]]) { flat(c, 62, y + 1, 8, H, tone(M, -0.45), 4); box(c, 61, y, 7, H, 3.4, '#f4f6f4', 1.2); }
    // Lemons, a drawing of the sun, a list
    lemon(c, 32, 26, 6, -0.4); leaf(c, 36, 20, -0.7, 10, 5, LEAF); lemon(c, 22, 38, 5, 0.3); flat(c, 18, 70, 27, 24, WHITE, 1); flat(c, 18, 87, 27, 7, SKY); star(c, 31, 80, 9, SUN, 8, 0.6); ball(c, 31, 80, 4.6, 4.6, '#ff9f3a', 0.4); ball(c, 31, 70, 3, 3, RED);
    flat(c, 26, 104, 20, 25, '#fff3c4', 1); for (let i = 0; i < 4; i++) line(c, 2, SEA, [29, 111 + i * 4.6], [i % 2 ? 39 : 43, 111 + i * 4.6]); lemon(c, 36, 104, 3.6, 0.2);
  });
  A.define('counter-sol', (c, w, h) => {
    box(c, 3, 34, 144, 74, 3, '#eef0e6', 0.9); flat(c, 6, 104, 138, 7, SEA);
    for (const x of [8, 48]) { door(c, x, 58, 36, 44, SKY, 5); for (let i = 0; i < 4; i++) flat(c, x + 7, 65 + i * 8, 22, 2.4, tone(SKY, -0.34), 1); knob(c, x === 8 ? 39 : 53, 80, SUN); }
    for (let i = 0; i < 6; i++) tile(c, 7 + i * 13.2, 38, 13, i % 2);
    door(c, 90, 62, 25, 40, SKY, 4.4); door(c, 118, 62, 25, 40, SKY, 4.4); knob(c, 111, 80, SUN); knob(c, 122, 80, SUN);
    clip(c, 0, 21, 150, 14, 3, () => { for (let i = 0; i < 13; i++) { flat(c, i * 12, 21, 12, 14, i % 2 ? SUN : '#fff6de'); flat(c, i * 12, 21, 1.2, 14, tone(SUN, -0.4)); } flat(c, 0, 21, 150, 4, 'rgba(255,255,255,.6)'); flat(c, 0, 31.6, 150, 4, 'rgba(90,40,30,.38)'); });
    box(c, 88, 20, 56, 37, 5, WHITE, 0.95); flat(c, 93, 23.6, 46, 6, '#8fa9b4', 3); flat(c, 95, 26.4, 42, 2.6, '#b8e6f0', 1); flat(c, 92, 35, 6, 15, '#ffffff', 3); flat(c, 90, 53, 52, 3, tone(WHITE, -0.3), 1);
    line(c, 5, '#d5dde0', [115, 22], [115, 8]); bend(c, 5, '#d5dde0', 115, 8, 114, 0, 102, 5); line(c, 5, '#d5dde0', [102, 5], [102, 12]); bend(c, 1.8, '#ffffff', 113, 9, 111, 2, 103, 4.6); for (const [x, col] of [[106, SEA], [125, RED]]) { flat(c, x - 1.4, 15, 3, 7, '#aeb9be'); ball(c, x, 14, 3.2, 2.8, col); }
  });
  A.define('cupboard-sol', (c, w, h) => {
    const B = '#5b9fca'; legs(c, 184, 10, tone(B, -0.4), 12, 100); box(c, 4, 8, 104, 178, 3, B, 1.1); flat(c, 11, 22, 90, 78, '#fff0c4', 2); c.fillStyle = grad(c, 11, 22, 101, 100, 'rgba(255,255,255,.3)', 'rgba(120,70,40,.4)'); c.fillRect(11, 22, 90, 78);
    [22, 44, 68, 90].forEach((x, i) => plate(c, x, 45, 11, i % 2 ? SEA : SUN, WHITE, (a, b) => i % 2 ? oval(c, a, b, 4, 4, SUN) : flower(c, a, b, 5.4, SEA, SUN))); box(c, 9, 57, 94, 5, 1, tone(B, 0.4), 1);
    box(c, 14, 74, 19, 24, 5, WHITE, 1); c.strokeStyle = tone(WHITE, -0.25); c.lineWidth = 3; c.beginPath(); c.ellipse(34, 85, 5, 6, 0, -1.6, 1.6); c.stroke(); for (const [x, y] of [[20, 82], [27, 89]]) flower(c, x, y, 4.4, SEA, SUN);
    for (let i = 0; i < 4; i++) { oval(c, 55, 96 - i * 5, 13 - i * 0.6, 3, tone(i % 2 ? SEA : SUN, -0.2)); oval(c, 55, 95 - i * 5, 13 - i * 0.6, 2.6, i % 2 ? SKY : '#ffe08a'); } mug(c, 80, 85, 11, 13, RED); mug(c, 94, 85, 11, 13, SUN);
    box(c, 8, 98, 96, 5, 1, tone(B, 0.4), 1);
    for (const x of [6, 101]) box(c, x, 14, 5, 88, 1, tone(B, 0.15), 1); flat(c, 8, 14, 96, 8, tone(B, 0.12)); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? SUN : WHITE; c.beginPath(); c.moveTo(11 + i * 11.25, 21); c.lineTo(22.25 + i * 11.25, 21); c.lineTo(16.6 + i * 11.25, 31); c.fill(); }
    for (const x of [10, 58]) { door(c, x, 108, 44, 72, B, 5); for (let i = 0; i < 6; i++) { flat(c, x + 9, 118 + i * 9.6, 26, 4, tone(B, -0.42), 1); flat(c, x + 9, 118 + i * 9.6, 26, 1.6, tone(B, 0.4), 1); } knob(c, x === 10 ? 50 : 62, 143, SUN); }
    box(c, 0, 4, 112, 10, 3, tone(B, 0.2), 1.1); shine(c, 5, 5, 92, B, 0.7); box(c, 2, 183, 108, 5, 2, tone(B, -0.2));
  });
  const stool = (c, x, y, h, col, seat) => { for (const [a, b] of [[-9, -14], [9, 14]]) { line(c, 7.4, 'rgba(40,30,60,.4)', [x + a + 1.6, y + 7], [x + b + 1.6, y + h]); line(c, 5.4, tone(col, a < 0 ? 0.1 : -0.2), [x + a, y + 6], [x + b, y + h]); } line(c, 4.4, tone(col, -0.12), [x - 11.6, y + h * 0.62], [x + 11.6, y + h * 0.62]); box(c, x - 18, y - 1, 36, 10, 5, seat, 1.2); shine(c, x - 11, y + 0.8, 18, seat, 0.5); };
  A.define('bar-breakfast', (c, w, h) => {
    box(c, 14, 14, w - 28, h - 16, 2, '#eef0e6', 0.9); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const x = 15.6 + i * 21.8, y = 22 + r * 22.4; box(c, x, y, 21, 21.6, 1.5, (i + r) % 2 ? '#f6f3e8' : SKY, 0.6); if ((i + r) % 2) { shape(c, SEA, [x + 10.5, y + 3], [x + 18, y + 10.8], [x + 10.5, y + 18.6], [x + 3, y + 10.8]); oval(c, x + 10.5, y + 10.8, 3.4, 3.4, SUN); } } flat(c, 14, h - 11, w - 28, 10, SEA); shine(c, 18, h - 10, w - 60, SEA, 0.35);
    c.fillStyle = grad(c, 0, 14, 0, 30, 'rgba(50,20,40,.55)', 'rgba(50,20,40,0)'); c.fillRect(14, 14, w - 28, 16);
    clip(c, 0, 3, w, 12, 4, () => { boards(c, 0, 3, w, 12, 2, HONEY, true); flat(c, 0, 3, w, 3.6, tone(HONEY, 0.6)); flat(c, 0, 12, w, 3, tone(HONEY, -0.5)); });
    stool(c, 56, 44, h - 46, '#f0b63a', RED); stool(c, w - 56, 44, h - 46, '#f0b63a', RED);
  });
  A.define('stool-kitchen', (c, w, h) => {
    const Y = '#f2b838'; line(c, 4.6, tone(Y, -0.34), [13, 32], [12, h - 2]); line(c, 4.6, tone(Y, -0.4), [33, 32], [34, h - 2]);
    for (const x of [8, 34]) box(c, x, 2, 5, 32, 2, tone(Y, x < 20 ? 0.05 : -0.15), 1.1); box(c, 5, 1, 36, 9, 4, Y, 1.15); shine(c, 9, 2, 22, Y, 0.6); box(c, 10, 14, 26, 5, 2, tone(Y, -0.08));
    line(c, 5, Y, [8, 34], [4, h - 1]); line(c, 5, tone(Y, -0.2), [38, 34], [42, h - 1]); line(c, 3.6, tone(Y, -0.12), [6, h - 17], [40, h - 17]); box(c, 2, 30, 42, 7, 3, Y, 1.1); box(c, 4, 25, 38, 8, 4, SEA, 1); shine(c, 8, 26, 20, SEA, 0.5);
  });
  A.define('shelf-sol', (c, w, h) => {
    const B = '#5b9fca'; for (const x of [12, w - 18]) { box(c, x, 8, 6, 60, 2, tone(B, -0.25)); }
    plate(c, 32, 33, 11, SUN, WHITE, (x, y) => flower(c, x, y, 5.6, SEA, SUN)); plate(c, 52, 33, 11, SEA, WHITE, (x, y) => oval(c, x, y, 4, 4, SUN)); box(c, 66, 24, 17, 20, 6, WHITE, 1); for (const [x, y] of [[71, 32], [78, 37]]) flower(c, x, y, 4.6, SEA, SUN);
    lawn(c, 89, 34, 18, 6, 14, 5, LEAF, DEEP); pot(c, 98, 31, 8, 6, 13, CLAY);
    box(c, 1, 3, w - 2, 9, 3, B, 1.1); shine(c, 5, 3.6, w - 16, B, 0.6);
    mug(c, 26, 58, 12, 13, SUN); mug(c, 42, 58, 12, 13, WHITE); for (let i = 0; i < 3; i++) { oval(c, 64, 69 - i * 4.6, 12, 2.8, tone(i % 2 ? SUN : SEA, -0.2)); oval(c, 64, 68 - i * 4.6, 12, 2.4, i % 2 ? '#ffe08a' : SKY); } lemon(c, 88, 66, 5, 0.2); lemon(c, 100, 66, 5, -0.4); lemon(c, 94, 60, 5, 0.1);
    box(c, 1, 44, w - 2, 5, 2, B, 1.1); box(c, 1, 71, w - 2, 8, 3, B, 1.1); shine(c, 5, 71.6, w - 16, B, 0.6);
  });
  A.define('rug-lemons', (c, w, h) => {
    const q = (u, v) => [15 * (1 - v) + u * (w - 30 * (1 - v)), 2 + v * (h - 4)], band = (u0, v0, u1, v1, col) => shape(c, grad(c, 0, 0, w * 0.4, h, tone(col, 0.2), col, tone(col, -0.2)), q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1));
    band(0, 0, 1, 1, SEA); band(0.022, 0.09, 0.978, 0.91, '#fff4dc'); band(0.04, 0.17, 0.96, 0.83, '#7fc0e2');
    for (let i = 0; i < 6; i++) { const [x, y] = q(0.115 + i * 0.154, i % 2 ? 0.6 : 0.42); leaf(c, x + 3, y - 2, -0.5, 14, 6, DEEP); leaf(c, x - 4, y + 1, 2.6, 12, 5, LEAF); lemon(c, x, y, 7, i % 2 ? 0.2 : -0.15); }
  });
  A.define('clock-lemon', (c, w, h) => {
    ball(c, 30, 30, 29.5, 29.5, '#f5b92a', 1); oval(c, 30, 30, 25.5, 25.5, '#fff6d8'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; c.save(); c.translate(30, 30); c.rotate(a); c.fillStyle = round(c, 14, 0, 14, '#fff08a', '#ffd23e'); c.beginPath(); c.moveTo(3, 0); c.quadraticCurveTo(15, -11, 23, -6.4); c.quadraticCurveTo(25, 0, 23, 6.4); c.quadraticCurveTo(15, 11, 3, 0); c.fill(); c.restore(); }
    line(c, 4.4, '#2f5a86', [30, 30], [30, 13]); line(c, 4.4, '#2f5a86', [30, 30], [41, 35]); ball(c, 30, 30, 3.6, 3.6, RED); leaf(c, 40, 5, -0.4, 17, 8, LEAF);
  });

  /* ---------- For any kitchen ---------- */

  A.define('clock-pan', (c, w, h) => {
    line(c, 8, tone(IRON, -0.2), [25, 48], [25, 80]); box(c, 20.5, 52, 9, 32, 4, WALNUT, 1.2); c.strokeStyle = tone(BRASS, 0.1); c.lineWidth = 2.6; c.beginPath(); c.arc(25, 82, 3, 0, 7); c.stroke();
    ball(c, 25, 25, 24.6, 24.6, IRON, 1.2); oval(c, 25, 25.6, 20.6, 20.6, tone(IRON, -0.45)); ball(c, 25, 25, 18.4, 18.4, '#f3c878', 0.5); c.strokeStyle = '#c98238'; c.lineWidth = 2.4; c.beginPath(); c.arc(25, 25, 17.4, 0, 7); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? 1.3 : 2.2; oval(c, 25 + Math.sin(a) * 13.6, 25 - Math.cos(a) * 13.6, r, r, '#8a4a24'); } line(c, 3.4, INK, [25, 25], [25, 14]); line(c, 3.4, INK, [25, 25], [17, 29]); box(c, 21.6, 21.6, 7, 7, 1.6, '#fff0a0', 0.8);
  });
  A.define('spice-rack', (c, w, h) => {
    flat(c, 3, 4, w - 6, h - 6, tone(WALNUT, -0.45), 3); const C = ['#d8563a', '#e8a83a', '#7f9a4a', '#a8502a', '#f0d078', '#c93a4a', '#6f8f5a', '#d98a3a', '#8a5a3a', '#e8c05a'];
    for (let r = 0; r < 2; r++) { for (let i = 0; i < 5; i++) { const x = 13.6 + i * 14.2, y = 9 + r * 25, col = C[r * 5 + i]; flat(c, x - 5.4, y + 5, 10.8, 14, tone(GLASS, -0.2), 2); flat(c, x - 4.2, y + 8, 8.4, 10.6, col, 1); flat(c, x - 4.2, y + 8, 2.4, 10.6, tone(col, 0.45), 1); box(c, x - 5, y, 10, 5.4, 1.6, r ? HONEY : '#d5dde0', 1.1); } box(c, 0, 28 + r * 25, w, 6, 2, PINE, 1.2); line(c, 2.4, BRASS, [3, 23 + r * 25], [w - 3, 23 + r * 25]); }
    for (const x of [0, w - 5]) box(c, x, 2, 5, h - 3, 2, PINE, 1.1); box(c, 0, 0, w, 6, 2, PINE, 1.2); shine(c, 4, 1, w - 16, PINE, 0.5);
  });
  A.define('herbs-hanging', (c, w, h) => {
    for (const x of [16, w - 16]) line(c, 2, '#c9ad7f', [x, 1], [x, 11]); bend(c, 6, tone(WALNUT, -0.1), 3, 13, w / 2, 8, w - 3, 13); bend(c, 2, tone(WALNUT, 0.4), 6, 11.4, w / 2, 6.4, w - 8, 11.4);
    [[17, 0], [36, 1], [56, 2], [76, 0], [95, 3]].forEach(([x, k], i) => {
      const L = [30, 36, 32, 34][k]; line(c, 2, '#c9ad7f', [x, 10], [x, 18]); for (let j = 0; j < 7; j++) { const a = 1.57 + (j - 3) * 0.15, X = x + Math.cos(a) * L * 0.5, Y = 18 + Math.sin(a) * L * 0.5; line(c, 1.8, k === 1 ? '#6f8a5a' : DEEP, [x, 17], [x + Math.cos(a) * L, 18 + Math.sin(a) * L * 0.9]);
        if (k === 1) for (let n = 0; n < 4; n++) ball(c, x + Math.cos(a) * (L * 0.55 + n * 5), 18 + Math.sin(a) * (L * 0.5 + n * 5), 2.8, 2.8, n % 2 ? '#a98fd8' : '#8a6fc4', 0.6); else if (k === 3) { ball(c, x + Math.cos(a) * L, 18 + Math.sin(a) * L * 0.9, 4, 4, j % 2 ? '#f0a03c' : '#e8604a', 0.8); leaf(c, X, Y, a + 0.6, 9, 4, LEAF); } else { for (const s of [-1, 1]) { leaf(c, X, Y, a + s * 0.7, 10, 4, k ? '#8fb06a' : LEAF); leaf(c, x + Math.cos(a) * L * 0.8, 18 + Math.sin(a) * L * 0.75, a + s * 0.6, 10, 4, k ? '#7f9f5f' : DEEP); } } }
      box(c, x - 4, 15, 8, 6, 2, i % 2 ? RED : HONEY, 1);
    });
  });
  A.define('garlic-string', (c, w, h) => {
    c.strokeStyle = '#c9ad7f'; c.lineWidth = 3; c.beginPath(); c.arc(24, 6, 4.4, 0, 7); c.stroke(); line(c, 7, '#b89a5f', [24, 10], [24, 76]); for (let i = 0; i < 9; i++) line(c, 2, '#ead9a8', [21, 14 + i * 7], [27, 17 + i * 7]); for (const [a, l] of [[2.7, 17], [0.4, 17], [2.2, 14], [0.9, 14]]) leaf(c, 24, 11, a, l, 6, '#8fa85a');
    for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, x = 24 + s * 12, y = 25 + i * 12; line(c, 5, '#c9b487', [24, y - 9], [x, y - 6]); oval(c, x + 1, y + 2, 10.6, 9.6, 'rgba(50,18,40,.5)'); ball(c, x, y, 10, 9, '#f8efe2', 1); bend(c, 1.8, '#c98fb0', x - 2, y + 8, x - 7, y, x - 1, y - 8); bend(c, 1.8, '#c98fb0', x + 2, y + 8, x + 6, y, x + 1, y - 8); }
    for (const [x, a] of [[16, 0.5], [24, 0], [32, -0.5]]) { c.save(); c.translate(24, 73); c.rotate(a); c.fillStyle = grad(c, -3, 0, 4, 0, '#ff7a62', '#d8293a', '#8a1428'); c.beginPath(); c.moveTo(-4, 4); c.quadraticCurveTo(-4, 14, 1, 21); c.quadraticCurveTo(5, 13, 4, 4); c.fill(); flat(c, -3.4, 0, 7, 5, DEEP, 2); c.restore(); }
  });
  A.define('apron-hook', (c, w, h) => {
    box(c, 16, 0, 24, 9, 3, WALNUT, 1.2); knob(c, 28, 8, BRASS, 3.8); const P = '#e98a9a';
    c.strokeStyle = tone(P, -0.2); c.lineWidth = 3.6; c.beginPath(); c.moveTo(18, 30); c.quadraticCurveTo(22, 12, 28, 10); c.quadraticCurveTo(34, 12, 38, 30); c.stroke();
    c.save(); c.beginPath(); c.moveTo(17, 27); c.quadraticCurveTo(28, 32, 39, 27); c.quadraticCurveTo(40, 42, 51, 50); c.lineTo(54, 90); c.quadraticCurveTo(46, 95, 41, 91); c.quadraticCurveTo(34, 96, 28, 92); c.quadraticCurveTo(21, 96, 15, 91); c.quadraticCurveTo(8, 95, 2, 90); c.lineTo(5, 50); c.quadraticCurveTo(16, 42, 17, 27); c.closePath(); c.clip();
    flat(c, 0, 20, w, h, P); for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) oval(c, 4 + x * 10 + (y % 2) * 5, 34 + y * 9, 2, 2, '#fff0ea'); c.fillStyle = grad(c, 0, 0, w, 0, 'rgba(255,250,240,.35)', 'rgba(255,250,240,0)', 'rgba(80,20,50,.4)'); c.fillRect(0, 0, w, h); for (const [x, y] of [[20, 52], [37, 52], [12, 74], [44, 74]]) bend(c, 2.6, 'rgba(110,30,60,.35)', x, y, x - 2, y + 18, x + (x < 28 ? -4 : 4), 96); c.restore();
    line(c, 3.4, '#fff0ea', [6, 50], [50, 50]); bend(c, 3.4, '#fff0ea', 50, 50, 57, 60, 51, 74); box(c, 16, 58, 25, 21, 4, '#fff0ea', 0.7); heart(c, 28.5, 68, 6, RED);
  });
  A.define('kettle-red', (c, w, h, o) => {
    steam(c, 42, 14, 14, o.t, 1); c.strokeStyle = tone(WALNUT, -0.1); c.lineWidth = 4.4; c.beginPath(); c.moveTo(11, 22); c.bezierCurveTo(8, 0, 37, 0, 34, 22); c.stroke(); bend(c, 1.8, tone(WALNUT, 0.55), 13, 13, 16, 6.6, 24, 6);
    shape(c, tone(RED, -0.18), [32, 34], [45, 17], [48, 20], [40, 38]); c.fillStyle = grad(c, 2, 14, 40, 44, tone(RED, 0.4), RED, tone(RED, -0.45)); c.beginPath(); c.moveTo(3, 41); c.bezierCurveTo(1, 22, 12, 18, 22, 18); c.bezierCurveTo(33, 18, 43, 22, 41, 41); c.quadraticCurveTo(22, 46, 3, 41); c.fill(); oval(c, 13, 27, 4.4, 6, tone(RED, 0.62), 0.5); oval(c, 22, 19, 9, 2.6, tone(RED, -0.4)); ball(c, 22, 15, 3.2, 3, BRASS); for (const [x, y] of [[20, 34], [29, 31], [33, 38]]) oval(c, x, y, 2.3, 2, '#ffe6dc');
  });
  A.define('coffee-maker', (c, w, h, o) => {
    const M = '#e8d8c0'; steam(c, 18, 26, 14, o.t, 2); box(c, 26, 3, 14, 48, 4, tone(M, -0.12), 1.1); box(c, 2, 1, 38, 17, 6, M, 1.1); shine(c, 7, 2.4, 22, M, 0.7); box(c, 10, 17, 16, 6, 2, RED, 1); knob(c, 33, 10, RED, 3); box(c, 1, 46, 40, 8, 3, RED, 1.1); oval(c, 33, 28, 2, 2, '#7ff0a0');
    c.strokeStyle = tone(IRON, 0.05); c.lineWidth = 3; c.beginPath(); c.ellipse(5, 35, 4.6, 6, 0, 1.6, 4.7); c.stroke(); c.fillStyle = 'rgba(222,240,240,.92)'; c.beginPath(); c.moveTo(11, 25); c.lineTo(25, 25); c.quadraticCurveTo(32, 36, 26, 46); c.lineTo(9, 46); c.quadraticCurveTo(3, 36, 11, 25); c.fill(); c.fillStyle = grad(c, 6, 32, 28, 46, '#8a5230', '#4f2a1c'); c.beginPath(); c.moveTo(6.6, 34); c.lineTo(28.4, 34); c.quadraticCurveTo(29, 41, 25, 45); c.lineTo(10, 45); c.quadraticCurveTo(6, 41, 6.6, 34); c.fill(); line(c, 2, '#fff', [10.6, 29], [9.6, 40]); flat(c, 10, 23, 16, 3, IRON, 1);
  });
  A.define('toaster', (c, w, h) => {
    const T = '#8fc9c0'; for (const [x, y] of [[11, 5], [25, 2]]) { box(c, x, y, 13, 18, 5, '#d08a48', 0.9); box(c, x + 2, y + 2, 9, 16, 4, '#f7d9a0', 0.5); } c.fillStyle = grad(c, 2, 12, 46, 40, tone(T, 0.5), T, tone(T, -0.42)); c.beginPath(); c.roundRect(2, 13, 44, 24, [13, 13, 5, 5]); c.fill(); flat(c, 9, 14, 30, 3, tone(IRON, -0.2), 1.5); bend(c, 3, '#ffffff', 6, 28, 6, 18, 14, 17.6); box(c, 41, 22, 7, 5, 2, INK); knob(c, 38, 31, CREAM, 2.8); flat(c, 8, 31, 22, 2.6, '#e9f6f2', 1); for (const x of [6, 36]) box(c, x, 36, 8, 4, 1, IRON);
  });
  A.define('mixer-rose', (c, w, h) => {
    const P = '#f0a0b4'; box(c, 3, 47, 50, 9, 4, P, 1.1); c.fillStyle = grad(c, 34, 10, 54, 50, tone(P, 0.15), P, tone(P, -0.4)); c.beginPath(); c.moveTo(36, 16); c.lineTo(52, 16); c.lineTo(51, 50); c.lineTo(38, 50); c.quadraticCurveTo(43, 34, 36, 16); c.fill();
    c.fillStyle = grad(c, 4, 2, 50, 26, tone(P, 0.55), P, tone(P, -0.34)); c.beginPath(); c.roundRect(3, 3, 52, 19, [8, 9, 7, 9]); c.fill(); bend(c, 2.6, '#fff4f4', 8, 10, 12, 5.6, 34, 6); flat(c, 3, 13, 10, 5, '#e4e9ec', 2); line(c, 2.4, tone(P, -0.4), [16, 17], [50, 17]); knob(c, 47, 11, '#f4f6f6', 3.4);
    flat(c, 15, 21, 5, 5, '#cfd6da'); c.strokeStyle = '#dfe6ea'; c.lineWidth = 1.8; for (const q of [2.4, 6]) { c.beginPath(); c.ellipse(17.6, 31, q, 7, 0, 0, 7); c.stroke(); }
    c.fillStyle = grad(c, 2, 30, 36, 48, '#ffffff', '#cfdade', '#8496a4'); c.beginPath(); c.moveTo(2, 31); c.lineTo(34, 31); c.quadraticCurveTo(33, 48, 24, 48); c.lineTo(12, 48); c.quadraticCurveTo(3, 48, 2, 31); c.fill(); for (let i = 0; i < 5; i++) ball(c, 6 + i * 6, 30 - (i % 2) * 2, 4.4, 3.4, '#fff6e4', 0.5); line(c, 2.4, '#ffffff', [7, 35], [10, 43]);
  });
  A.define('cake-stand', (c, w, h) => {
    oval(c, 29, 58.6, 14, 3, tone(SEA, -0.3)); box(c, 25.6, 48, 7, 10, 2, SKY, 1.1); oval(c, 29, 47.6, 28, 4, tone(SEA, -0.1)); oval(c, 29, 45.6, 28, 3.8, tone(SKY, 0.45));
    c.fillStyle = 'rgba(206,232,240,.3)'; c.beginPath(); c.moveTo(4, 44); c.bezierCurveTo(2, -2, 56, -2, 54, 44); c.closePath(); c.fill();
    box(c, 14, 28, 30, 16, 2.6, '#7a3f2c', 1.1); flat(c, 14, 35, 30, 4, '#ffd9e0'); c.fillStyle = grad(c, 12, 20, 46, 32, '#ffd0dc', '#f58fae', '#c85a80'); c.beginPath(); c.moveTo(12.6, 29); c.quadraticCurveTo(13, 22, 19, 22); c.lineTo(39, 22); c.quadraticCurveTo(45, 22, 45.4, 29); for (let i = 0; i < 4; i++) c.quadraticCurveTo(41.3 - i * 8.2, i % 2 ? 31 : 38, 37.2 - i * 8.2, 29); c.closePath(); c.fill(); ball(c, 29, 18.6, 4.6, 4.6, '#d9203a'); for (const x of [19, 39]) oval(c, x, 22, 4, 2.8, '#fff6f0'); 
    c.strokeStyle = 'rgba(226,244,250,.62)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(4, 44); c.bezierCurveTo(2, -2, 56, -2, 54, 44); c.stroke(); bend(c, 3, 'rgba(255,255,255,.95)', 9.6, 33, 10, 18, 18, 12.6); knob(c, 29, 5.6, SEA, 4.4);
  });
  A.define('cookie-cat', (c, w, h) => {
    const O = '#e89a4e'; bend(c, 6, tone(O, -0.18), 34, 46, 44, 44, 38, 33); shape(c, O, [7, 14], [9, 1], [18, 8]); shape(c, tone(O, -0.18), [33, 14], [31, 1], [22, 8]); shape(c, '#ffc4b8', [9.6, 11], [10.6, 5], [15, 8.6]); shape(c, '#f0a89c', [30.4, 11], [29.4, 5], [25, 8.6]);
    c.fillStyle = grad(c, 3, 22, 38, 54, tone(O, 0.4), O, tone(O, -0.4)); c.beginPath(); c.moveTo(7, 27); c.bezierCurveTo(-1, 40, 3, 53, 10, 53); c.lineTo(30, 53); c.bezierCurveTo(37, 53, 41, 40, 33, 27); c.closePath(); c.fill(); oval(c, 20, 42, 9.4, 9.4, '#fff0d8'); heart(c, 20, 42, 5, RED); ball(c, 20, 16.6, 15.4, 12, O, 0.95); flat(c, 5, 26, 30, 4, tone(O, -0.5), 2); flat(c, 6, 25.4, 28, 2, tone(O, 0.5), 1);
    for (const y of [4.8, 8.6]) line(c, 2, tone(O, -0.4), [18, y], [22, y]); oval(c, 20, 20, 6.4, 4.4, '#fff0d8'); for (const x of [13, 27]) { oval(c, x, 15.6, 2.7, 3.2, INK); oval(c, x - 0.8, 14.6, 1, 1.1, '#fff'); } shape(c, '#e8607a', [18, 18.4], [22, 18.4], [20, 20.8]); for (const s of [-1, 1]) line(c, 1.2, '#fff4e4', [20 + s * 8, 20], [20 + s * 16, 18.6]); for (const x of [12, 28]) oval(c, x, 52, 5, 2.8, '#fff0d8');
  });
  A.define('scale-kitchen', (c, w, h) => {
    const B = '#7fb0c8'; shape(c, grad(c, 4, 20, 40, 50, tone(B, 0.4), B, tone(B, -0.42)), [12, 19], [32, 19], [42, 48], [2, 48]); box(c, 0, 45, 44, 5, 2, tone(B, -0.2)); ball(c, 22, 33, 11, 11, BRASS, 1); oval(c, 22, 33, 8.8, 8.8, '#fff8ea'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; oval(c, 22 + Math.cos(a) * 6.6, 33 + Math.sin(a) * 6.6, 1, 1, INK); } line(c, 2.2, RED, [22, 34], [26, 27]); flat(c, 20, 14, 4, 6, tone(IRON, 0.1));
    c.fillStyle = '#fff9ee'; c.beginPath(); c.moveTo(6, 9); c.quadraticCurveTo(14, -3, 22, 1); c.quadraticCurveTo(32, -1, 38, 9); c.fill(); oval(c, 27, 6, 7, 3, '#e6d8c4'); c.fillStyle = grad(c, 0, 8, 44, 16, tone(BRASS, 0.5), BRASS, tone(BRASS, -0.4)); c.beginPath(); c.moveTo(1, 8); c.lineTo(43, 8); c.quadraticCurveTo(36, 17, 22, 17); c.quadraticCurveTo(8, 17, 1, 8); c.fill();
  });
  A.define('bread-bin', (c, w, h) => {
    const E = '#f3e6cc'; for (const [x, y, a, l] of [[36, 19, -0.62, 33], [28, 18, -0.36, 40]]) { c.save(); c.translate(x, y); c.rotate(a); box(c, 0, -5.6, l, 11.4, 5.6, '#cf8638', 1.15); for (let i = 0; i < 3; i++) line(c, 2.6, '#ffe6b0', [9 + i * 9, -3], [13 + i * 9, 2.6]); c.restore(); }
    c.fillStyle = grad(c, 0, 12, 16, 44, tone(E, 0.7), E, tone(E, -0.38)); c.beginPath(); c.moveTo(2, 40); c.lineTo(2, 29); c.quadraticCurveTo(3, 17, 17, 16); c.lineTo(50, 16); c.quadraticCurveTo(63, 18, 63, 29); c.lineTo(63, 40); c.closePath(); c.fill(); line(c, 2.6, SEA, [4, 28], [61, 28]); bend(c, 2.6, tone(E, 0.9), 7, 23, 9, 19, 18, 18.6); box(c, 25, 20, 15, 5, 2.4, WALNUT, 1.2); box(c, 0, 37, 66, 7, 2, PINE, 1.1); shine(c, 4, 37.6, 44, PINE, 0.5); for (const [x, a] of [[22, 2.7], [27, 2.5], [44, 0.4], [39, 0.6]]) leaf(c, x + (x < 33 ? 4 : -4), 34, a, 10, 4, '#d99a3c'); oval(c, 33, 33, 3, 2.4, '#d99a3c');
  });
  A.define('bowl-fruit', (c, w, h) => {
    ball(c, 14, 17, 9, 9, '#e8503e'); leaf(c, 14, 9, -0.6, 8, 4, LEAF); ball(c, 45, 17, 9, 9, '#ff9e3a'); ball(c, 30, 12, 10, 10, '#8fc050'); c.fillStyle = grad(c, 0, 0, 0, 22, '#ffe27a', '#e8a830'); c.beginPath(); c.moveTo(20, 20); c.quadraticCurveTo(20, 4, 38, 1); c.quadraticCurveTo(30, 9, 31, 20); c.fill(); for (const [x, y] of [[36, 17], [41, 21], [35, 22], [31, 18]]) ball(c, x, y, 4, 4, '#8a5ab0');
    c.fillStyle = grad(c, 2, 20, 56, 40, '#ffffff', SKY, tone(SEA, -0.2)); c.beginPath(); c.moveTo(1, 20); c.lineTo(59, 20); c.quadraticCurveTo(52, 36, 36, 37); c.lineTo(24, 37); c.quadraticCurveTo(8, 36, 1, 20); c.fill(); flat(c, 1, 19, 58, 3.4, WHITE, 1.6); for (let i = 0; i < 5; i++) shape(c, i % 2 ? SUN : '#2f6fa8', [9 + i * 10.5, 24], [13 + i * 10.5, 28], [9 + i * 10.5, 32], [5 + i * 10.5, 28]); shape(c, SEA, [26, 36], [34, 36], [40, 44], [20, 44]);
  });
  A.define('jars-pantry', (c, w, h) => {
    jar(c, 12, 2, 20, 40, '#c99a62', (x, y, W, H) => { flat(c, x, y, W, H, '#f0c860'); for (let i = 0; i < 6; i++) line(c, 1.6, i % 2 ? '#d99a30' : '#ffe9a0', [x + 1.6 + i * 3.1, y], [x + 1.6 + i * 3.1, y + H]); });
    jar(c, 35, 12, 20, 30, '#c99a62', (x, y, W, H) => { flat(c, x, y, W, H, '#5a2a30'); for (let i = 0; i < 16; i++) oval(c, x + 2 + (i % 4) * 4.4 + (i >> 2) % 2 * 2, y + 2 + (i >> 2) * 4.4, 2.2, 1.6, i % 3 ? '#8f4038' : '#b0584a', 0.6); });
    jar(c, 57, 8, 19, 34, '#c99a62', (x, y, W, H) => { flat(c, x, y, W, H, '#f3d9dc'); for (let i = 0; i < 15; i++) box(c, x + 0.4 + (i % 3) * 5.4, y + 1 + (i / 3 | 0) * 4.8, 5, 4.4, 2, i % 2 ? '#ffffff' : '#ffb8c6', 0.5); });
    for (const x of [35]) { line(c, 1.8, RED, [x - 9, 22], [x + 9, 22]); heart(c, x, 29, 4.4, '#fff0dc'); }
  });
  A.define('board-cutting', (c, w, h) => {
    clip(c, 1, 17, 62, 8, 3, () => { boards(c, 1, 17, 62, 8, 1, HONEY, true); flat(c, 1, 17, 62, 2.6, tone(HONEY, 0.5)); flat(c, 1, 22.6, 62, 3, tone(HONEY, -0.42)); }); line(c, 4, tone(HONEY, -0.1), [62, 21], [65, 21]);
    box(c, 4, 4, 30, 14, 7, '#cf8840', 1.1); for (let i = 0; i < 3; i++) line(c, 2.2, '#fbe0a8', [10 + i * 7, 6], [13 + i * 7, 11]); oval(c, 34, 11, 5, 7, '#fbe6bc'); shape(c, '#ffd45a', [39, 18], [52, 7], [54, 18]); shape(c, '#e8a83a', [52, 7], [56, 10], [54, 18]); oval(c, 48, 14.4, 1.6, 1.4, '#e8a030'); ball(c, 59, 13, 4.6, 4.6, '#e8443c'); leaf(c, 59, 9, -0.7, 5, 3, LEAF);
  });
  A.define('dish-rack', (c, w, h) => {
    const N = '#dfe8ec'; [[14, SKY], [26, '#fff4dc'], [38, ROSE]].forEach(([x, col]) => { c.save(); c.translate(x, 19); c.scale(0.62, 1); ball(c, 0, 0, 16.6, 16.6, tone(col, -0.05), 0.8); oval(c, 1, 0.6, 10.6, 10.6, tone(col, 0.5)); c.restore(); }); mug(c, 58, 14, 15, 16, SUN); box(c, 63, 4, 3, 16, 1, '#b9c4cc'); oval(c, 64.6, 4, 2.8, 4, '#d5dde0');
    line(c, 3.4, N, [2, 22], [70, 22]); for (let i = 0; i < 9; i++) line(c, 2.2, i % 2 ? N : tone(N, -0.25), [4 + i * 8, 22], [6 + i * 7.5, 34]); line(c, 3.4, tone(N, -0.1), [5, 34], [67, 34]); box(c, 0, 35, 72, 7, 3, '#8fc0b0', 1.1); shine(c, 5, 35.6, 50, '#8fc0b0', 0.6); 
  });
  A.define('crock-spoons', (c, w, h) => {
    const spoon = (x0, x1, y, col, k) => { line(c, 3, tone(col, -0.12), [x0, 36], [x1, y + 6]); if (k === 0) { oval(c, x1, y + 5, 4.6, 6.4, col); oval(c, x1 - 0.6, y + 4.6, 2.8, 4.4, tone(col, -0.3)); } else if (k === 1) { box(c, x1 - 4, y, 8, 13, 2.4, col, 1.1); for (const q of [-1.6, 1.6]) flat(c, x1 + q - 0.8, y + 2.6, 1.6, 8, tone(col, -0.5)); } else { c.strokeStyle = '#dfe6ea'; c.lineWidth = 1.8; for (const q of [2, 4.6]) { c.beginPath(); c.ellipse(x1, y + 7, q, 7.4, 0, 0, 7); c.stroke(); } } };
    spoon(12, 6, 8, HONEY, 0); spoon(20, 26, 6, '#cfd6da', 2); spoon(16, 16, 1, PINE, 1);
    c.fillStyle = grad(c, 3, 28, 29, 54, tone(CREAM, 0.6), CREAM, tone(CREAM, -0.42)); c.beginPath(); c.moveTo(4, 27); c.lineTo(28, 27); c.quadraticCurveTo(31, 40, 27, 53); c.lineTo(5, 53); c.quadraticCurveTo(1, 40, 4, 27); c.fill(); flat(c, 3, 25.6, 26, 4, tone(CREAM, 0.5), 2); for (const y of [35, 47]) flat(c, 2.6, y, 26.8, 2.8, SEA, 1); heart(c, 16, 41.4, 4, RED);
  });
  const cup = (c, x, y, r, col) => { oval(c, x, y + r + 1.4, r * 1.5, 1.8, tone(col, -0.2)); c.strokeStyle = tone(col, -0.15); c.lineWidth = 2.2; c.beginPath(); c.arc(x + r, y + 2.4, r * 0.42, -1.5, 1.6); c.stroke(); c.fillStyle = grad(c, x - r, y, x + r, y + r, tone(col, 0.4), col, tone(col, -0.3)); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.quadraticCurveTo(x + r * 0.8, y + r + 1, x, y + r + 1); c.quadraticCurveTo(x - r * 0.8, y + r + 1, x - r, y); c.fill(); oval(c, x, y, r, 1.7, '#b8713a'); };
  A.define('tea-flowers', (c, w, h, o) => {
    const P = '#7fc0b8', big = (x, y, r, col) => { c.strokeStyle = tone(col, -0.25); c.lineWidth = 3; c.beginPath(); c.arc(x + r, y + 5, r * 0.5, -1.5, 1.7); c.stroke(); c.fillStyle = grad(c, x - r, y, x + r, y + r, tone(col, 0.6), col, tone(col, -0.38)); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.quadraticCurveTo(x + r * 0.9, y + 13, x + 3, y + 13); c.lineTo(x - 3, y + 13); c.quadraticCurveTo(x - r * 0.9, y + 13, x - r, y); c.fill(); oval(c, x, y, r, 2.4, tone(col, 0.6)); oval(c, x, y + 0.4, r - 2, 1.6, '#a85a2a'); };
    steam(c, 11, 26, 14, o.t, 0); steam(c, 66, 26, 14, o.t, 1); oval(c, 39, 45.4, 38, 3.4, tone(BRASS, -0.4)); oval(c, 39, 43.8, 38, 3.2, BRASS);
    c.strokeStyle = tone(P, -0.3); c.lineWidth = 4.4; c.beginPath(); c.arc(52, 26, 7, -1.7, 1.7); c.stroke(); shape(c, tone(P, -0.2), [28, 36], [17, 18], [22, 16], [32, 26]); ball(c, 39, 28, 15.6, 14, P, 1.1); oval(c, 39, 15.4, 9, 2.8, tone(P, -0.4)); ball(c, 39, 13.6, 8, 4.4, tone(P, 0.15), 0.9); knob(c, 39, 7, '#e8607a', 3.8);
    flower(c, 38, 28, 10.4, '#fff0ea', SUN, 6); leaf(c, 45, 35, 0.6, 7, 4, '#2f7a68'); leaf(c, 31, 35, 2.5, 7, 4, '#2f7a68'); big(11, 29, 8.4, '#f5a0b2'); big(66, 29, 8.4, '#f5a0b2');
  });
  A.define('hen-eggs', (c, w, h) => {
    const W = '#8a7f90'; [[16, 32, '#f3dcc0'], [27, 34, '#fff4e4'], [37, 31, '#e8c49c'], [21, 25, '#fff4e4'], [32, 24, '#f0d2ac'], [25, 38, '#e8c49c'], [36, 38, '#f3dcc0'], [15, 39, '#fff4e4']].forEach(([x, y, col]) => ball(c, x, y, 5.6, 6.4, col, 0.7));
    c.strokeStyle = W; c.lineWidth = 2.2; c.beginPath(); c.moveTo(5, 18); c.bezierCurveTo(3, 36, 12, 45, 25, 45); c.bezierCurveTo(40, 45, 50, 34, 49, 12); c.quadraticCurveTo(43, 22, 32, 18); c.quadraticCurveTo(20, 14, 17, 8); c.stroke(); for (let i = 0; i < 5; i++) bend(c, 1.4, W, 9 + i * 8, 17 + (i > 2 ? 2 : 0), 7 + i * 9, 34, 18 + i * 4, 44); bend(c, 1.4, W, 4, 28, 26, 32, 47, 26); c.strokeStyle = tone(W, 0.35); c.lineWidth = 2.2; c.beginPath(); c.moveTo(5, 18); c.quadraticCurveTo(4, 6, 12, 5); c.quadraticCurveTo(18, 5, 17, 12); c.stroke(); shape(c, '#f0a03c', [5, 10], [0, 13], [6, 14]); oval(c, 9, 3, 2.4, 2.6, RED); oval(c, 13, 2.6, 2.4, 2.8, RED); oval(c, 11, 9.4, 1.3, 1.3, INK); oval(c, 6, 17, 2, 3, RED); for (const x of [19, 31]) line(c, 2.4, '#e8a03c', [x, 45], [x, 47.4]);
  });
  A.define('pancakes', (c, w, h, o) => {
    steam(c, 34, 12, 11, o.t, 1); oval(c, 24, 33, 23.6, 3.2, '#9fb0c8'); oval(c, 24, 31.4, 23.6, 3.2, '#f4f8fc'); for (let i = 0; i < 5; i++) { const y = 28 - i * 4.2, x = 24 + (i % 2 ? 1 : -0.8); oval(c, x, y + 1.4, 16.6 - i * 0.3, 3.4, '#a8602a'); oval(c, x, y, 16.6 - i * 0.3, 3.2, i === 4 ? '#eeb45e' : '#f4c878'); } c.fillStyle = '#c9702a'; c.beginPath(); c.ellipse(24, 11, 12, 2.8, 0, 0, 7); c.fill(); const d = 3 * (0.5 + 0.5 * Math.sin((o.t || 0) * 0.9)); for (const [x, l] of [[12.4, 9 + d], [21, 13 - d * 0.6], [33.4, 7 + d * 0.8]]) box(c, x - 1.8, 11, 3.6, l, 1.8, '#c9702a', 0.8); box(c, 19, 5, 10, 6, 1.6, '#ffe78a', 0.8); ball(c, 41, 29, 3.4, 3.4, '#d9304a'); ball(c, 7, 29, 3, 3, '#5a5ab0'); ball(c, 12, 30.6, 2.6, 2.6, '#5a5ab0');
  });
  A.define('tortilla-basket', (c, w, h, o) => {
    const K = '#d2a25e'; steam(c, 26, 10, 10, o.t, 0); for (let i = 0; i < 4; i++) { oval(c, 25, 16 - i * 2.6, 17 - i * 0.6, 5, tone('#f0cf8a', -0.3)); oval(c, 25, 15 - i * 2.6, 17 - i * 0.6, 4.6, '#f6dc9c'); } for (const [x, y] of [[19, 7], [28, 6], [33, 8.4]]) oval(c, x, y, 2.4, 1.2, '#c98a48');
    shape(c, '#fffaf0', [2, 16], [14, 10], [18, 18], [32, 18], [40, 9], [49, 16], [43, 26], [28, 21], [10, 27]); line(c, 2, RED, [5, 18], [14, 13]); line(c, 2, SEA, [36, 17], [46, 17]); for (const [x, y, col] of [[11, 21, RED], [39, 21.6, SEA]]) flower(c, x, y, 4, col, SUN);
    c.fillStyle = grad(c, 0, 0, w, 0, tone(K, 0.35), K, tone(K, -0.42)); c.beginPath(); c.moveTo(4, 19); c.quadraticCurveTo(14, 25, 25, 22); c.quadraticCurveTo(38, 25, 46, 19); c.lineTo(42, 32); c.quadraticCurveTo(25, 36, 8, 32); c.closePath(); c.fill(); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) flat(c, 9 + i * 5.8 + r * 2.4, 25.4 + r * 4, 3.4, 2.8, i % 2 ? CLAY : tone(K, -0.32), 1);
  });
  A.define('stew-pot', (c, w, h, o) => {
    steam(c, 20, 12, 12, o.t, 0); steam(c, 38, 12, 12, o.t, 2); for (const s of [-1, 1]) { c.strokeStyle = tone(CLAY, s < 0 ? 0 : -0.35); c.lineWidth = 4.4; c.beginPath(); c.ellipse(29 + s * 24, 22, 5, 4.4, 0, 0, 7); c.stroke(); }
    c.fillStyle = grad(c, 4, 12, 54, 42, tone(CLAY, 0.42), CLAY, tone(CLAY, -0.48)); c.beginPath(); c.moveTo(6, 14); c.lineTo(52, 14); c.bezierCurveTo(56, 28, 50, 41, 38, 41); c.lineTo(20, 41); c.bezierCurveTo(8, 41, 2, 28, 6, 14); c.fill(); oval(c, 29, 14, 24, 4.4, tone(CLAY, 0.3)); oval(c, 29, 14.4, 20.6, 3.2, '#8a2f22'); for (const [x, y, col] of [[17, 14, '#f0c04a'], [25, 13, '#7fb04a'], [33, 15, '#f3e0b8'], [41, 14, '#f0c04a']]) oval(c, x, y, 3.4, 1.8, col); line(c, 3, HONEY, [38, 13], [50, 1]); flat(c, 5, 22, 48, 3, '#ffe9b8', 1); for (let i = 0; i < 5; i++) flower(c, 12 + i * 8.6, 30, 3.6, i % 2 ? '#ffe9b8' : SUN, '#2f6fa8');
  });
  A.define('pots-sill', (c, w, h) => {
    lawn(c, 6, 28, 18, 8, 17, 2, '#6fb058', DEEP); for (const [x, y] of [[11, 14], [19, 17], [15, 9]]) oval(c, x, y, 3.8, 3.2, '#86c46a'); lawn(c, 30, 28, 20, 9, 22, 6, '#8fc878', LEAF); for (let i = 0; i < 9; i++) { const x = 58 + (i % 5) * 4, y = 22 - (i % 3) * 6; line(c, 1.6, DEEP, [66, 30], [x, y]); star(c, x, y, 4.2, i % 2 ? '#5fa84a' : '#93cc66', 5, 0.6); }
    [[15, SKY], [40, SUN], [65, '#f08a7a']].forEach(([x, col]) => pot(c, x, 26, 11, 8, 16, col)); clip(c, 1, 38, 78, 10, 2, () => { boards(c, 1, 38, 78, 10, 1, PINE, true); flat(c, 1, 38, 78, 2.6, tone(PINE, 0.5)); }); for (const x of [5, 75]) oval(c, x, 43.4, 1.4, 1.4, tone(PINE, -0.6));
  });
  A.define('cart-drinks', (c, w, h) => {
    const T = '#5b9fca', jug = (x, y, col) => { c.strokeStyle = 'rgba(214,236,240,.95)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x + 10, y + 12, 5, 7, 0, -1.5, 1.6); c.stroke(); flat(c, x - 9, y, 18, 27, 'rgba(226,244,246,.95)', 4); flat(c, x - 7.4, y + 6, 14.8, 19.4, col, 3); flat(c, x - 6, y + 8, 3, 14, tone(col, 0.55), 1.5); for (const [a, b] of [[-1, 10], [4, 15]]) flat(c, x + a, y + b, 4, 4, 'rgba(255,255,255,.7)', 1); };
    for (const x of [9, w - 14]) box(c, x, 26, 5, h - 38, 2, tone(T, x < 40 ? 0.1 : -0.2), 1.1); line(c, 4.4, T, [w - 12, 28], [w - 1, 20]);
    jug(26, 5, '#c22a4c'); jug(50, 5, '#f4d95a'); jug(74, 5, '#f4e6cc'); for (const [x, col] of [[26, '#ff8aa0'], [50, '#fff08a']]) { oval(c, x + 5, 5, 5, 4, col); }
    box(c, 3, 31, w - 10, 8, 3, WHITE, 1); shine(c, 8, 31.6, 60, WHITE, 0.9); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? WHITE : SUN; c.beginPath(); c.moveTo(6 + i * 14, 39); c.lineTo(20 + i * 14, 39); c.quadraticCurveTo(13 + i * 14, 52, 6 + i * 14, 39); c.fill(); }
    lemon(c, 24, 70, 5.4, 0.2); lemon(c, 36, 70, 5.4, -0.3); lemon(c, 30, 63, 5.4, 0); for (let i = 0; i < 3; i++) { flat(c, 52 + i * 11, 60, 8.6, 15, 'rgba(230,246,248,.9)', 2); flat(c, 53.4 + i * 11, 67, 5.8, 7, ['#ff9ab0', '#ffe27a', '#ff9ab0'][i], 1); } box(c, 6, 74, w - 16, 7, 3, T, 1.1); shine(c, 10, 74.6, 58, T, 0.6);
    for (const x of [18, w - 22]) { ball(c, x, h - 11, 10.6, 10.6, tone(IRON, -0.1)); ball(c, x, h - 11, 7, 7, SUN, 0.8); for (let i = 0; i < 3; i++) line(c, 1.8, tone(IRON, -0.1), [x + Math.cos(i * 1.05) * 7, h - 11 + Math.sin(i * 1.05) * 7], [x - Math.cos(i * 1.05) * 7, h - 11 - Math.sin(i * 1.05) * 7]); ball(c, x, h - 11, 2.2, 2.2, WHITE); }
  });

  /* ---------- The dining table ---------- */

  A.define('table-lace', (c, w, h) => {
    box(c, 58, 40, 14, 28, 4, WALNUT, 1.1); for (const [x, y] of [[36, 74], [94, 74], [65, 75]]) line(c, 7, tone(WALNUT, x > 80 ? -0.3 : 0), [65, 62], [x, y]);
    const L = '#fff3e0'; c.save(); c.beginPath(); c.moveTo(2, 9); c.lineTo(128, 9); c.lineTo(124, 52); for (let i = 0; i < 9; i++) c.quadraticCurveTo(117.3 - i * 13.2, 63, 110.6 - i * 13.2, 52); c.closePath(); c.clip(); c.fillStyle = grad(c, 0, 0, w, 30, '#fffaf0', L, tone(L, -0.3)); c.fillRect(0, 0, w, h); folds(c, 2, 9, 126, 60, 9);
    flat(c, 0, 40, w, 3.4, '#e58ca0'); for (let i = 0; i < 10; i++) { oval(c, 9 + i * 12.6, 49, 2.6, 2.6, 'rgba(150,80,90,.5)'); if (i % 2) flower(c, 9 + i * 12.6, 32, 6, '#ef8ca2', SUN); else leaf(c, 6 + i * 12.6, 34, -0.7, 9, 5, '#7fa86a'); } c.restore();
    oval(c, 65, 10, 64, 7, tone(L, -0.26)); oval(c, 65, 8, 64, 6.6, '#fffaf0'); oval(c, 58, 6.6, 40, 3, '#ffffff'); bend(c, 1.6, '#e8b8bc', 6, 9, 65, 17.6, 124, 9);
  });
  A.define('table-mosaic', (c, w, h) => {
    const I = '#4a5a72'; for (const s of [-1, 1]) { const x = 65 + s * 46; bend(c, 5, tone(I, s < 0 ? 0.15 : -0.1), x, 16, x - s * 18, 44, x + s * 6, 74); c.strokeStyle = tone(I, 0.2); c.lineWidth = 3.4; c.beginPath(); c.arc(x - s * 13, 30, 8, 0, 7); c.stroke(); } bend(c, 4, I, 26, 58, 65, 44, 104, 58);
    clip(c, 1, 3, 128, 18, 6, () => { const C = [SEA, '#fff4dc', SUN, SKY, CLAY, '#fff4dc', '#2f9a92']; flat(c, 0, 0, w, 24, '#e9dcc4'); for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const x = i * 9 - 2 + r * 4, q = C[(i * 3 + r * 4) % 7]; box(c, x, 4 + r * 7.6, 7.8, 6.6, 1.5, q, 0.6); } flat(c, 0, 17.6, w, 4, '#3a4a66'); flat(c, 0, 3, w, 1.8, 'rgba(255,255,255,.8)'); });
  });
  A.define('table-farm', (c, w, h) => {
    for (const x of [16, w - 28]) { box(c, x, 18, 12, 59, 3, tone(HONEY, x < 50 ? -0.08 : -0.2), 1.1); ball(c, x + 6, 36, 8, 5, HONEY); ball(c, x + 6, 64, 7.4, 4, HONEY); } box(c, 24, 58, w - 48, 6, 2, tone(HONEY, -0.3)); box(c, 12, 15, w - 24, 12, 2, tone(HONEY, -0.22));
    clip(c, 0, 3, w, 13, 4, () => { boards(c, 0, 3, w, 13, 11, HONEY); flat(c, 0, 3, w, 4, tone(HONEY, 0.55)); flat(c, 0, 13, w, 3, tone(HONEY, -0.5)); });
    // A runner of linen hangs over the edge
    clip(c, 80, 3, 56, 29, 2, () => { flat(c, 80, 3, 56, 29, '#f6e6cc'); flat(c, 80, 3, 56, 4.6, '#fffaf0'); for (const y of [18, 24]) flat(c, 80, y, 56, 3, y < 20 ? RED : SEA); folds(c, 80, 8, 56, 24, 4); }); for (let i = 0; i < 9; i++) line(c, 1.8, '#f6e6cc', [82 + i * 6.5, 32], [82 + i * 6.5, 36]);
  });
  A.define('table-bistro', (c, w, h) => {
    const I = '#46505f'; line(c, 6.4, I, [38, 14], [38, 60]); line(c, 1.8, tone(I, 0.6), [36.4, 16], [36.4, 56]); ball(c, 38, 36, 6, 5, BRASS, 1.1); for (const s of [-1, 1]) { bend(c, 5, tone(I, s < 0 ? 0.12 : -0.1), 38, 54, 38 + s * 22, 54, 38 + s * 27, 71); oval(c, 38 + s * 28, 72, 5, 2.2, I); } line(c, 5, tone(I, -0.2), [38, 54], [38, 72]);
    box(c, 1, 9, 74, 7, 3, BRASS, 1.2); oval(c, 38, 9, 37, 6, '#cfd3da'); oval(c, 38, 7, 37, 5.6, '#fafafc'); bend(c, 1.8, '#b4bccb', 12, 7, 26, 10, 36, 4); bend(c, 1.8, '#c3cad6', 40, 10, 52, 9, 64, 5);
  });
  // The seat of every chair lies at 48, its legs and back differ
  const chair = (c, col, seat, back, o) => { o = o || {}; line(c, 5, tone(col, -0.42), [12, 54], [13, 90]); line(c, 5, tone(col, -0.46), [36, 54], [35, 90]); back(); line(c, 6, tone(col, 0.05), [6, 54], [4, 92]); line(c, 6, tone(col, -0.22), [42, 54], [44, 92]); if (!o.bare) line(c, 4, tone(col, -0.12), [5, 74], [43, 74]); box(c, 1, 50, 46, 7, 3, col, 1.15); seat(); };
  A.define('chair-heart', (c) => {
    const P = PINE; chair(c, P, () => { box(c, 4, 44, 40, 8, 4, GREEN, 1); shine(c, 9, 45, 18, GREEN, 0.5); }, () => {
      c.fillStyle = grad(c, 4, 2, 40, 50, tone(P, 0.42), P, tone(P, -0.32)); c.beginPath(); c.moveTo(12, 48); c.lineTo(5, 14); c.quadraticCurveTo(6, 2, 16, 5); c.quadraticCurveTo(24, -3, 32, 5); c.quadraticCurveTo(42, 2, 43, 14); c.lineTo(36, 48); c.closePath(); c.fill(); heart(c, 24.6, 20, 10, tone(DARK, 0.1)); heart(c, 25.6, 21.4, 7.4, tone(DARK, -0.45)); bend(c, 2, tone(P, 0.75), 8, 14, 9, 6, 16, 7.4); line(c, 2, tone(P, -0.35), [24, 33], [24, 43]);
    });
  });
  A.define('chair-spindle', (c) => {
    const P = '#ead9bb'; chair(c, P, () => shine(c, 5, 50.6, 30, P, 0.8), () => { for (let i = 0; i < 4; i++) line(c, 3.4, tone(P, i % 2 ? -0.18 : 0.05), [12 + i * 8, 49], [10.4 + i * 9, 12]); c.strokeStyle = tone(P, -0.12); c.lineWidth = 6; c.beginPath(); c.moveTo(7, 50); c.bezierCurveTo(0, -12, 48, -12, 41, 50); c.stroke(); c.strokeStyle = tone(P, 0.65); c.lineWidth = 2; c.beginPath(); c.moveTo(6, 40); c.bezierCurveTo(2, -4, 22, 2, 26, 3); c.stroke(); });
  });
  A.define('chair-woven', (c) => {
    const P = '#4f95c4'; chair(c, P, () => { clip(c, 3, 45, 42, 8, 3, () => { flat(c, 3, 45, 42, 8, '#e0b872'); for (let i = 0; i < 11; i++) line(c, 2, i % 2 ? '#fbe0a4' : '#a8783e', [3 + i * 4.2, 45], [6 + i * 4.2, 53]); }); }, () => { line(c, 6, tone(P, 0.12), [8, 4], [8, 52]); line(c, 6, tone(P, -0.18), [40, 4], [40, 52]); for (const [y, k] of [[9, 0.15], [22, 0.05], [35, -0.05]]) { c.fillStyle = grad(c, 8, y, 30, y + 9, tone(P, 0.42 + k), P); c.beginPath(); c.moveTo(8, y); c.quadraticCurveTo(24, y - 5, 40, y); c.lineTo(40, y + 7); c.quadraticCurveTo(24, y + 3, 8, y + 7); c.fill(); } flower(c, 24, 10, 5, '#fff6e2', SUN); for (const x of [8, 40]) ball(c, x, 4, 4, 4, SUN); });
  });
  A.define('chair-velvet', (c) => {
    const V = '#3f8a78', W = tone(WALNUT, -0.1); chair(c, WALNUT, () => { box(c, 2, 42, 44, 12, 6, V, 1.15); shine(c, 8, 43, 24, V, 0.55); for (let i = 0; i < 6; i++) ball(c, 6 + i * 7.2, 53, 1.5, 1.5, BRASS); }, () => { c.fillStyle = W; c.beginPath(); c.moveTo(9, 48); c.lineTo(3, 14); c.quadraticCurveTo(24, -11, 45, 14); c.lineTo(39, 48); c.closePath(); c.fill(); c.fillStyle = grad(c, 8, 4, 40, 46, tone(V, 0.45), V, tone(V, -0.42)); c.beginPath(); c.moveTo(13, 46); c.lineTo(8, 16); c.quadraticCurveTo(24, -4, 40, 16); c.lineTo(35, 46); c.closePath(); c.fill(); for (const [x, y] of [[17, 18], [31, 18], [24, 28], [18, 36], [30, 36]]) { oval(c, x + 0.4, y + 0.8, 3, 2.8, tone(V, -0.55)); oval(c, x - 0.6, y - 0.4, 1.5, 1.4, tone(V, 0.5)); } }, { bare: 1 });
  });
  A.define('chair-cafe', (c) => {
    const I = '#6fb3a0'; chair(c, I, () => { box(c, 3, 45, 42, 8, 4, RED, 1.05); shine(c, 8, 46, 20, RED, 0.55); }, () => { c.strokeStyle = tone(I, 0.12); c.lineWidth = 5; c.beginPath(); c.moveTo(7, 50); c.bezierCurveTo(-2, -12, 50, -12, 41, 50); c.stroke(); c.strokeStyle = tone(I, 0.5); c.lineWidth = 1.8; c.beginPath(); c.moveTo(5.4, 34); c.bezierCurveTo(4, -4, 22, 1, 25, 2); c.stroke(); c.strokeStyle = tone(I, 0.18); c.lineWidth = 3.6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(24, 48); c.quadraticCurveTo(24 + s * 13, 36, 24 + s * 9, 22); c.quadraticCurveTo(24 + s * 5, 13, 24 + s * 1, 20); c.stroke(); } heart(c, 24, 14, 4.4, RED); });
  });
  A.define('bench-dining', (c, w, h) => {
    for (const x of [16, w - 26]) { shape(c, tone(PINE, x < 50 ? -0.05 : -0.25), [x, 16], [x + 10, 16], [x + 14, h - 1], [x - 4, h - 1]); heart(c, x + 5, 30, 4, tone(PINE, -0.6)); } box(c, 20, 32, w - 40, 6, 2, tone(PINE, -0.25)); clip(c, 0, 11, w, 9, 3, () => { boards(c, 0, 11, w, 9, 2, PINE, true); flat(c, 0, 11, w, 2.4, tone(PINE, 0.5)); flat(c, 0, 17.6, w, 3, tone(PINE, -0.45)); });
    box(c, 6, 3, w - 12, 11, 5, '#6f8fb8', 1); for (let i = 0; i < 8; i++) { flat(c, 15 + i * 19, 3.6, 7, 10, '#f4e6cc'); flat(c, 18 + i * 19, 3.6, 1.6, 10, RED); } shine(c, 10, 3.6, w - 30, '#dfe8f4', 0.4); flat(c, 8, 12, w - 16, 2.4, 'rgba(40,20,50,.35)', 1);
  });
  A.define('sideboard', (c, w, h) => {
    const W = '#a5633a'; for (const x of [12, w - 20]) { shape(c, tone(W, -0.35), [x, 78], [x + 9, 78], [x + 6, h - 1], [x + 3, h - 1]); } box(c, 4, 12, w - 8, 68, 4, W, 1.15);
    for (let i = 0; i < 3; i++) { const x = 10 + i * 47; door(c, x, 18, 44, 14, W, 0); oval(c, x + 22, 25, 9, 3.4, tone(W, -0.3)); box(c, x + 15, 23, 14, 4, 2, BRASS, 1.2); door(c, x, 37, 44, 37, W, 5); }
    for (const x of [16, 63, 110]) clip(c, x, 43, 32, 25, 3, () => { flat(c, x, 43, 32, 25, '#f0d8a8'); for (let k = -4; k < 6; k++) { line(c, 1.5, '#b98a52', [x + k * 7, 43], [x + k * 7 + 25, 68]); line(c, 1.5, '#cfa468', [x + k * 7 + 25, 43], [x + k * 7, 68]); } flat(c, x, 43, 32, 3, 'rgba(70,30,20,.45)'); }); knob(c, 48, 56, BRASS, 3); knob(c, 111, 56, BRASS, 3); knob(c, 63, 56, BRASS, 3);
    box(c, 0, 4, w, 10, 4, tone(W, 0.12), 1.2); shine(c, 6, 4.8, w - 24, W, 0.65);
  });
  A.define('hutch', (c, w, h, o) => {
    const W = '#8f5434', on = o.on; legs(c, h - 9, 9, tone(W, -0.4), 13, w - 13); box(c, 3, 118, w - 6, 74, 4, W, 1.15); box(c, 9, 12, w - 18, 108, 3, W, 1.1);
    c.fillStyle = tone(W, 0.1); c.beginPath(); c.moveTo(4, 14); c.quadraticCurveTo(22, 12, 34, 5); c.quadraticCurveTo(62, -5, 90, 5); c.quadraticCurveTo(102, 12, 120, 14); c.lineTo(120, 20); c.lineTo(4, 20); c.fill(); shine(c, 12, 15, 90, W, 0.6); flower(c, 62, 10, 6, '#e8b878', BRASS);
    clip(c, 15, 25, w - 30, 90, 3, () => { c.fillStyle = on ? round(c, 62, 30, 96, '#ffd596', '#c98a54', '#7a4630') : grad(c, 15, 25, 90, 115, '#7a5648', '#4a2f34'); c.fillRect(15, 25, w - 30, 90); });
    [[29, RED], [51, SEA], [73, RED], [95, SEA]].forEach(([x, col]) => plate(c, x, 41, 10.6, col, '#fffaf0', (a, b) => flower(c, a, b, 5, col, SUN))); flat(c, 15, 53, w - 30, 4, tone(W, 0.2)); 
    for (const x of [27, 45]) { mug(c, x, 71, 13, 13, '#fffaf0'); oval(c, x, 77, 2.6, 2.6, RED); } ball(c, 77, 74, 11, 10, '#fffaf0', 0.9); shape(c, tone('#fffaf0', -0.2), [66, 74], [58, 65], [61, 64], [69, 70]); knob(c, 77, 63, RED, 3); flower(c, 77, 75, 6, SEA, SUN); mug(c, 99, 71, 13, 13, '#fffaf0'); oval(c, 99, 77, 2.6, 2.6, SEA); flat(c, 15, 84, w - 30, 4, tone(W, 0.2));
    for (const x of [27, 40, 53]) { line(c, 1.8, '#e6f4f8', [x, 104], [x, 111]); c.fillStyle = 'rgba(232,248,252,.85)'; c.beginPath(); c.moveTo(x - 5, 93); c.lineTo(x + 5, 93); c.quadraticCurveTo(x + 4, 105, x, 105); c.quadraticCurveTo(x - 4, 105, x - 5, 93); c.fill(); oval(c, x, 112, 4, 1.4, '#e6f4f8'); } for (let i = 0; i < 4; i++) { oval(c, 84, 112 - i * 4.6, 16 - i, 3, i % 2 ? '#fffaf0' : tone(SEA, 0.1)); }
    // The doors of glass
    for (const x of [12, 63]) { for (const [a, b, q, r] of [[x, 22, 5, 96], [x + 44, 22, 5, 96], [x, 22, 49, 5], [x, 113, 49, 5]]) box(c, a, b, q, r, 1.4, tone(W, 0.08), 1.1); shape(c, 'rgba(255,255,255,.2)', [x + 8, 100], [x + 34, 27], [x + 42, 27], [x + 16, 100]); } knob(c, 57, 74, BRASS, 3); knob(c, 67, 74, BRASS, 3);
    box(c, 0, 116, w, 9, 3, tone(W, 0.14), 1.2); shine(c, 5, 116.8, w - 20, W, 0.6); for (const x of [9, 64]) { door(c, x, 131, 51, 16, W, 0); box(c, x + 18, 137, 15, 4, 2, BRASS, 1.2); door(c, x, 153, 51, 34, W, 5); knob(c, x < 20 ? 54 : 70, 170, BRASS, 3); }
  });
  A.define('table-set', (c, w, h) => {
    for (const s of [0, 1]) { const x = s ? 76 : 24, col = s ? RED : SEA; oval(c, x, 28, 23.6, 7, tone(col, -0.15)); oval(c, x, 26.6, 23.6, 7, tone(col, 0.18)); oval(c, x, 25, 18, 5.4, '#aebdd0'); oval(c, x, 24, 18, 5.2, '#ffffff'); oval(c, x, 24, 11, 3, '#dfe8f2'); shape(c, tone(col, 0.35), [x - 10, 24], [x - 4, 6], [x, 24]); shape(c, tone(col, -0.05), [x - 4, 24], [x, 3], [x + 4, 24]); shape(c, tone(col, -0.3), [x, 24], [x + 4, 6], [x + 10, 24]); box(c, x - 7, 18, 14, 5, 2.4, SUN, 1.1); }
    for (const [x, col] of [[44, '#ff9ab0'], [56, '#ff9ab0']]) { line(c, 2.4, '#e6f4f8', [x, 16], [x, 29]); oval(c, x, 30, 5, 1.8, '#e6f4f8'); c.fillStyle = 'rgba(232,248,252,.95)'; c.beginPath(); c.moveTo(x - 5.6, 3); c.lineTo(x + 5.6, 3); c.quadraticCurveTo(x + 5, 18, x, 18); c.quadraticCurveTo(x - 5, 18, x - 5.6, 3); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(x, 10, 4.4, 6, 0, 0, 3.15); c.fill(); }
  });
  const taper = (c, x, y, h, col, on, t, i, s) => { box(c, x - (s || 3.4), y, (s || 3.4) * 2, h, 2, col, 0.8); if (on) flame(c, x, y - 1, 4.8, t, i); else line(c, 1.8, INK, [x, y - 4], [x, y]); };
  A.define('centerpiece', (c, w, h, o) => {
    oval(c, 42, 39, 40, 4.6, tone(WALNUT, -0.1)); oval(c, 42, 37.4, 40, 4, tone(WALNUT, 0.35)); taper(c, 26, 17, 20, '#fff2dc', o.on, o.t, 0, 5); taper(c, 42, 11, 26, '#e88a94', o.on, o.t, 1, 5); taper(c, 58, 19, 18, '#fff2dc', o.on, o.t, 2, 5);
    for (let i = 0; i < 22; i++) { const x = 6 + (i * 3.4), up = Math.sin(i / 21 * Math.PI) * 6; leaf(c, x, 37, -1.57 + (rnd(i) - 0.5) * 2.4, 11 + up * 0.5, 5, ['#3f7a4a', '#5f9a55', '#86b86a'][i % 3]); } for (let i = 0; i < 9; i++) ball(c, 10 + i * 8, 35 - (i % 3) * 3, 3.6, 3.6, i % 4 === 1 ? '#f4d08a' : '#d8303f', 1); for (const x of [18, 50, 69]) flower(c, x, 32, 6, '#fff4ea', SUN);
  });
  A.define('candelabra', (c, w, h, o) => {
    oval(c, 28, 68.6, 17, 3.4, tone(BRASS, -0.4)); oval(c, 28, 66.6, 17, 3.4, BRASS); shape(c, BRASS, [22, 66], [34, 66], [30, 58], [26, 58]); line(c, 5, BRASS, [28, 34], [28, 62]); line(c, 1.8, tone(BRASS, 0.7), [26.6, 36], [26.6, 58]); ball(c, 28, 50, 5.4, 4.4, BRASS, 1.2);
    for (const s of [-1, 1]) { bend(c, 4.4, tone(BRASS, s < 0 ? 0.12 : -0.2), 28, 50, 28 + s * 21, 54, 28 + s * 20, 36); } for (const [x, y, i] of [[8, 34, 0], [28, 30, 1], [48, 34, 2]]) { box(c, x - 6, y, 12, 4.4, 2, BRASS, 1.2); taper(c, x, y - 17, 18, i === 1 ? '#fff2dc' : '#f6e2d2', o.on, o.t, i); }
  });
  A.define('vase-wild', (c, w, h) => {
    for (let i = 0; i < 13; i++) { const a = -1.57 + (i - 6) * 0.17, l = 34 + rnd(i + 3) * 14, x = 28 + Math.cos(a) * l, y = 44 + Math.sin(a) * l; bend(c, 2, i % 2 ? LEAF : DEEP, 28, 44, 28 + Math.cos(a) * l * 0.4, 44 + Math.sin(a) * l * 0.6, x, y); if (i % 2) leaf(c, 28 + Math.cos(a) * l * 0.6, 44 + Math.sin(a) * l * 0.6, a + (i % 4 - 2) * 0.5, 13, 5, LEAF); }
    [[8, 24, '#e8503e', 6.4, 5], [18, 12, '#6f8fe0', 6, 6], [29, 7, '#fff6ea', 6.4, 7], [41, 11, '#e8503e', 6.6, 5], [51, 22, '#ffd04a', 6, 6], [23, 25, '#ffd04a', 6, 6], [36, 23, '#6f8fe0', 6, 6], [30, 34, '#ff9ab0', 6, 5], [14, 34, '#fff6ea', 5.4, 6], [45, 33, '#b48ae0', 5.6, 6]].forEach(([x, y, col, r, n]) => flower(c, x, y, r, col, col === '#ffd04a' ? '#8a5a2a' : SUN, n));
    const E = '#f4f1e6'; c.strokeStyle = SEA; c.lineWidth = 3.8; c.beginPath(); c.ellipse(44, 53, 6, 8, 0, -1.6, 1.7); c.stroke(); c.fillStyle = grad(c, 14, 40, 44, 70, '#ffffff', E, tone(E, -0.35)); c.beginPath(); c.moveTo(13, 40); c.lineTo(19, 43); c.lineTo(42, 41); c.lineTo(43, 63); c.quadraticCurveTo(42, 69, 36, 69); c.lineTo(22, 69); c.quadraticCurveTo(15, 69, 16, 62); c.lineTo(18, 47); c.closePath(); c.fill(); line(c, 2.6, SEA, [14, 41], [42, 41.4]); line(c, 2.6, SEA, [18, 66.6], [41, 66.6]); heart(c, 30, 55, 5, SEA);
  });
  A.define('vase-daisy', (c, w, h) => {
    const D = [[11, 19, 9], [31, 13, 9.4], [25, 32, 8]]; for (let i = 0; i < 9; i++) leaf(c, 21, 42, -1.57 + (i - 4) * 0.36, 24 + (i % 2) * 7, 8, i % 2 ? '#7fc05a' : DEEP); for (const [x, y] of D) bend(c, 2.2, DEEP, 21, 44, 21, 32, x, y);
    for (const [x, y, r] of D) { oval(c, x, y + 1, r + 1, r + 1, tone(DEEP, -0.25)); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.2; oval(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.28, Math.sin(a) > 0.3 ? '#dfe2f4' : '#ffffff', a); } ball(c, x, y, r * 0.4, r * 0.4, '#ffbf2a', 1); }
    c.fillStyle = 'rgba(206,234,242,.9)'; c.beginPath(); c.roundRect(10, 37, 22, 19, 5); c.fill(); flat(c, 11.6, 43, 18.8, 11.6, '#7fbcd0', 4); for (const x of [17, 24]) line(c, 2, '#3f8a4a', [x, 42], [21 + (x - 21) * 0.5, 53]); line(c, 2.4, '#ffffff', [13.6, 41], [13.6, 52]); flat(c, 10, 35, 22, 4.4, '#eefafc', 2); line(c, 2.6, RED, [10, 41], [32, 41]);
  });
  const peony = (c, x, y, r, col) => { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3; ball(c, x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.5, r * 0.56, r * 0.5, tone(col, Math.sin(a) > 0.2 ? -0.18 : 0.12), 0.8); } ball(c, x, y, r * 0.6, r * 0.56, tone(col, 0.2), 0.8); bend(c, 1.6, tone(col, -0.42), x - r * 0.34, y - r * 0.02, x, y + r * 0.44, x + r * 0.34, y - r * 0.06); bend(c, 1.4, tone(col, -0.36), x - r * 0.16, y - r * 0.2, x, y + r * 0.1, x + r * 0.2, y - r * 0.2); };
  A.define('vase-peony', (c, w, h) => {
    for (const [a, l] of [[-2.7, 30], [-2.2, 36], [-0.9, 38], [-0.4, 30], [-1.57, 40], [2.9, 24], [0.2, 24]]) leaf(c, 34, 40, a, l, 11, a < -1.5 ? LEAF : DEEP); peony(c, 14, 26, 12, '#f28aa4'); peony(c, 54, 26, 12, '#f7b8c6'); peony(c, 34, 13, 13, '#f7b8c6'); peony(c, 34, 34, 12.6, '#e86a8a');
    const V = '#4f86c0'; c.fillStyle = grad(c, 16, 44, 52, 74, tone(V, 0.55), V, tone(V, -0.45)); c.beginPath(); c.moveTo(26, 44); c.lineTo(42, 44); c.bezierCurveTo(42, 52, 54, 54, 52, 64); c.quadraticCurveTo(50, 75, 42, 75); c.lineTo(26, 75); c.quadraticCurveTo(18, 75, 16, 64); c.bezierCurveTo(14, 54, 26, 52, 26, 44); c.fill(); flat(c, 24, 42.6, 20, 4, tone(V, 0.4), 2); for (const [x, y] of [[26, 62], [42, 62]]) flower(c, x, y, 5, '#f4f8ff', SUN); bend(c, 1.8, '#dfeaff', 18, 68, 34, 74, 50, 68); bend(c, 2.4, 'rgba(255,255,255,.8)', 20, 64, 19, 58, 25, 54);
  });
  A.define('chandelier-brass', (c, w, h, o) => {
    const B = BRASS, on = o.on; c.translate(0, -18); for (let i = 2; i < 4; i++) { c.strokeStyle = tone(B, i % 2 ? 0.3 : -0.2); c.lineWidth = 2.4; c.beginPath(); c.ellipse(78, 5 + i * 6.4, 2.6, 4, 0, 0, 7); c.stroke(); } box(c, 66, 18, 24, 5, 2, B, 1.2);
    for (const [x, k] of [[12, 0], [144, -0.25], [38, 0.1], [118, -0.18]]) { bend(c, 5, tone(B, k), 78, 74, (78 + x) / 2 + (x < 78 ? -8 : 8), 98, x, 60); bend(c, 1.6, tone(B, 0.7), 78, 72, (78 + x) / 2 + (x < 78 ? -8 : 8), 96, x, 59); } box(c, 73, 28, 10, 50, 4, B, 1.25); ball(c, 78, 38, 9, 7, B, 1.2); ball(c, 78, 72, 13, 11, B, 1.25); ball(c, 78, 88, 5, 5, tone(B, -0.1), 1.2); oval(c, 78, 98, 4, 5.4, '#dff2fa');
    for (const x of [12, 38, 118, 144]) { const y = x > 20 && x < 140 ? 58 : 58; box(c, x - 8, y, 16, 5, 2.4, B, 1.2); oval(c, x, y + 9, 2.6, 4, on ? '#fff6e0' : '#cfe0e8'); lampshade(c, on, x - 6, x + 6, y - 24, x - 12, x + 12, y - 3, '#f3b776'); }
    box(c, 60, 52, 36, 5, 2.4, B, 1.2); for (const x of [66, 90]) { lampshade(c, on, x - 5, x + 5, 30, x - 11, x + 11, 50, '#f3b776'); }
    for (const [x0, x1] of [[12, 38], [118, 144], [38, 72], [84, 118]]) for (let i = 1; i < 5; i++) { const u = i / 5; oval(c, x0 + (x1 - x0) * u, 64 + 34 * u * (1 - u), 2, 2, on ? '#fff3d2' : '#c3d4de'); }
  });
  A.define('chandelier-wheel', (c, w, h, o) => {
    const on = o.on, W = WALNUT; c.translate(0, -12); for (const x of [16, 152]) line(c, 2.8, '#c9ad7f', [84, 8], [x, 44]); line(c, 2.4, '#a88a5a', [84, 8], [84, 40]); ball(c, 84, 8, 4.4, 4.4, IRON, 1.2);
    c.strokeStyle = tone(W, -0.4); c.lineWidth = 8; c.beginPath(); c.ellipse(84, 48, 76, 11, 0, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + 0.2; line(c, 5, tone(W, -0.12), [84 + Math.cos(a) * 72, 47 + Math.sin(a) * 10], [84 - Math.cos(a) * 72, 47 - Math.sin(a) * 10]); } c.strokeStyle = W; c.lineWidth = 7; c.beginPath(); c.ellipse(84, 46, 76, 11, 0, 0, 7); c.stroke(); c.strokeStyle = tone(W, 0.5); c.lineWidth = 2; c.beginPath(); c.ellipse(84, 44, 77, 11, 0, 2.4, 5.4); c.stroke(); ball(c, 84, 46, 11, 6, tone(W, 0.1), 1.2);
    for (const [x, y] of [[14, 54], [50, 60], [118, 60], [154, 54]]) { line(c, 2.4, IRON, [x, y - 4], [x, y + 5]); if (on) halo(c, x, y + 20, 22, '#ffb85c', 0.45); shape(c, tone(IRON, 0.05), [x - 10, y + 11], [x, y + 3], [x + 10, y + 11]); flat(c, x - 8, y + 11, 16, 20, on ? round(c, x, y + 22, 14, '#fff8dc', '#ffd680', '#f0983e') : grad(c, x - 8, y + 10, x + 8, y + 30, '#a8b4c0', '#5b6478'), 1); for (const q of [-8, 0, 8]) line(c, 2, IRON, [x + q, y + 11], [x + q, y + 31]); box(c, x - 10, y + 30, 20, 4, 1.6, IRON, 1.2); }
    for (let i = 0; i < 9; i++) leaf(c, 22 + i * 15.6, 55 + Math.sin(i / 8 * 3.14) * 3, 1.2 + rnd(i) * 0.8, 10, 5, i % 2 ? LEAF : '#4a7f4a');
  });
  A.define('plates-wall', (c, w, h) => {
    const P = [[63, 45, 21, SEA], [24, 26, 17, SUN], [101, 25, 17, '#2f9a92'], [22, 67, 15, '#2f9a92'], [103, 66, 16, SUN], [63, 11, 10, RED], [63, 80, 10.6, RED]]; P.forEach(([x, y, r, col], i) => {
      oval(c, x + 1.6, y + 2.4, r + 0.6, r + 0.6, 'rgba(40,14,30,.4)'); ball(c, x, y, r, r, col, 0.7); oval(c, x, y, r * 0.76, r * 0.76, '#fff8ea'); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; if (r > 12) oval(c, x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88, 1.7, 1.7, '#fff8ea'); }
      if (i === 0) { shape(c, SEA, [x - 9, y + 1], [x - 2, y - 7], [x + 8, y - 2], [x + 8, y + 3], [x - 1, y + 7]); shape(c, SEA, [x + 6, y], [x + 14, y - 6], [x + 13, y + 6]); oval(c, x - 4, y - 1, 1.7, 1.7, '#fff'); bend(c, 1.8, SUN, x + 2, y - 5, x + 5, y, x + 2, y + 5); } else if (i === 1) lemon(c, x, y, 7, -0.3); else if (i === 2) { leaf(c, x - 6, y + 7, -0.9, 18, 8, DEEP); leaf(c, x - 6, y + 7, -0.3, 13, 6, LEAF); oval(c, x - 1, y - 4, 2.6, 3.4, '#5a4a7a'); } else if (i === 3) flower(c, x, y, 9, RED, SUN, 6); else if (i === 4) star(c, x, y, 10, '#ff9f3a', 8, 0.55); else heart(c, x, y, r * 0.42, col);
    });
  });
  A.define('jug-lemonade', (c, w, h) => {
    c.strokeStyle = 'rgba(214,236,240,.95)'; c.lineWidth = 3.6; c.beginPath(); c.ellipse(34, 25, 7, 9, 0, -1.6, 1.7); c.stroke(); c.fillStyle = 'rgba(224,244,248,.95)'; c.beginPath(); c.moveTo(4, 7); c.lineTo(10, 10); c.lineTo(34, 9); c.quadraticCurveTo(38, 30, 34, 47); c.lineTo(9, 47); c.quadraticCurveTo(5, 30, 9, 13); c.fill(); c.fillStyle = grad(c, 8, 16, 36, 46, '#fff6a0', '#ffdf5a', '#e8b03a'); c.beginPath(); c.moveTo(9.4, 17); c.lineTo(34, 17); c.quadraticCurveTo(36, 32, 32.6, 45); c.lineTo(10.6, 45); c.quadraticCurveTo(7.4, 32, 9.4, 17); c.fill();
    for (const [x, y] of [[16, 25], [27, 33]]) { oval(c, x, y, 5.6, 5.6, '#f5b92a'); oval(c, x, y, 4.2, 4.2, '#fffbe0'); for (let k = 0; k < 3; k++) { const a = k * 1.05; line(c, 1.2, '#f5c832', [x - Math.cos(a) * 4, y - Math.sin(a) * 4], [x + Math.cos(a) * 4, y + Math.sin(a) * 4]); } } for (const [x, y] of [[23, 18], [13, 18], [29, 21]]) box(c, x - 3, y - 2, 6.6, 5.6, 1.6, 'rgb(240,252,255)', 0.3); leaf(c, 24, 14, -2, 11, 6, LEAF); leaf(c, 25, 14, -0.9, 11, 6, '#7fc05a'); line(c, 2.2, '#ffffff', [12.6, 21], [11.6, 38]);
    for (const [x, col] of [[49, RED], [61, SEA]]) { flat(c, x - 6, 24, 12, 23, 'rgba(228,246,250,.95)', 2.4); flat(c, x - 4.8, 30, 9.6, 15.6, '#ffe26a', 2); flat(c, x - 3.6, 31, 2, 12, '#fff8c0', 1); line(c, 2.4, col, [x + 1, 34], [x + 5, 15]); }
  });
  A.define('pie-apple', (c, w, h, o) => {
    steam(c, 20, 10, 11, o.t, 0); steam(c, 36, 10, 11, o.t, 1); const P = '#e8a850'; shape(c, grad(c, 2, 20, 56, 33, '#f6faff', '#b8c6d8', '#7f8fa8'), [3, 20], [55, 20], [47, 33], [11, 33]); c.fillStyle = grad(c, 4, 8, 50, 24, tone(P, 0.35), P, tone(P, -0.32)); c.beginPath(); c.ellipse(29, 19, 28, 6.4, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(5, 18); c.quadraticCurveTo(29, -2, 53, 18); c.closePath(); c.fill();
    c.save(); c.beginPath(); c.moveTo(9, 18); c.quadraticCurveTo(29, 1, 49, 18); c.quadraticCurveTo(29, 24, 9, 18); c.clip(); flat(c, 5, 4, 50, 18, '#b8482e'); for (let i = 0; i < 6; i++) { line(c, 3.6, i % 2 ? '#f8cf80' : '#eebb66', [4 + i * 10, 24], [14 + i * 10, 2]); line(c, 3, '#e0a04c', [-4 + i * 11, 4], [12 + i * 11, 24]); } c.restore(); for (let i = 0; i < 9; i++) ball(c, 4 + i * 6.3, 19 + Math.sin(i / 8 * 3.14) * 4, 3.6, 2.8, i % 2 ? '#f4c478' : '#e2a24c', 0.8);
    shape(c, '#8f3a28', [42, 15], [55, 19], [47, 26]); shape(c, '#f6d898', [42, 15], [47, 26], [44.6, 26]);
  });
  A.define('fondue', (c, w, h, o) => {
    const R = '#c9404e'; for (const s of [-1, 1]) line(c, 3, IRON, [34 + s * 15, 26], [34 + s * 19, 47]); box(c, 13, 45, 42, 5, 2, WALNUT, 1.1); box(c, 28, 40, 12, 6, 2, BRASS, 1.1); if (o.on) flame(c, 34, 39, 4.4, o.t, 1);
    line(c, 4, tone(R, -0.35), [52, 18], [71, 12]); ball(c, 70, 12.4, 3, 3, WALNUT); c.fillStyle = grad(c, 14, 12, 54, 32, tone(R, 0.45), R, tone(R, -0.45)); c.beginPath(); c.moveTo(14, 13); c.lineTo(54, 13); c.quadraticCurveTo(53, 30, 40, 31); c.lineTo(28, 31); c.quadraticCurveTo(15, 30, 14, 13); c.fill(); oval(c, 34, 13, 20.6, 3.8, tone(R, 0.35)); oval(c, 34, 13.4, 17.6, 2.8, '#ffdc70'); for (const [x, l] of [[19, 7], [42, 5]]) box(c, x, 14, 4, l, 2, '#ffd35a', 0.6); heart(c, 32, 22, 4.4, '#ffeadd');
    line(c, 2.2, '#dfe6ea', [28, 13], [14, 0]); line(c, 2.2, '#dfe6ea', [40, 13], [50, 0]); ball(c, 13, 1.6, 2.6, 2.6, SEA); ball(c, 50.6, 1.6, 2.6, 2.6, SUN); box(c, 25, 9, 7, 6, 1.6, '#e0a45a', 1); oval(c, 6, 45, 7, 3, '#f0f4fa'); for (const [x, y] of [[4, 41], [9, 42], [7, 37]]) box(c, x - 3, y - 2, 6.4, 5.6, 1.6, '#e0a45a', 1);
  });

  /* ---------- The cinema ----------
     Whoever watches a film turns their back on us, so the seats are seen from behind. */

  const VELVET = '#a5304c', GOLD = '#eab84e';
  const tufts = (c, x0, y0, x1, y1, nx, ny, col) => { for (let r = 0; r < ny; r++) for (let i = 0; i < nx - (r % 2); i++) { const x = x0 + (i + (r % 2) * 0.5) * (x1 - x0) / (nx - 1), y = y0 + r * (y1 - y0) / Math.max(1, ny - 1); line(c, 1.8, tone(col, -0.4), [x, y], [x + (x1 - x0) / (nx - 1) / 2, y + 7]); line(c, 1.8, tone(col, -0.4), [x, y], [x - (x1 - x0) / (nx - 1) / 2, y + 7]); ball(c, x, y, 2.6, 2.4, GOLD, 1); } };
  function seat(c, w, h, V, deco) {
    for (const x of [12, w - 20]) box(c, x, h - 12, 9, 12, 2, tone(BRASS, -0.25), 1.2);
    for (const [x, k] of [[0, 0], [w - 17, -0.2]]) { box(c, x, 32, 17, h - 40, 6, tone(V, k - 0.16), 1.1); box(c, x - 0.5, 28, 18, 8, 4, WALNUT, 1.25); shine(c, x + 3, 29, 10, WALNUT, 0.6); }
    c.fillStyle = grad(c, 10, 0, w - 24, h, tone(V, 0.34), V, tone(V, -0.44)); c.beginPath(); c.moveTo(11, h - 12); c.lineTo(9, 24); c.quadraticCurveTo(9, 3, 28, 3); c.quadraticCurveTo(w / 2, -2, w - 28, 3); c.quadraticCurveTo(w - 9, 3, w - 9, 24); c.lineTo(w - 11, h - 12); c.closePath(); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2.4; c.beginPath(); c.moveTo(15, h - 18); c.lineTo(14, 25); c.quadraticCurveTo(14, 8, 30, 8); c.quadraticCurveTo(w / 2, 4, w - 30, 8); c.quadraticCurveTo(w - 14, 8, w - 14, 25); c.lineTo(w - 15, h - 18); c.stroke(); bend(c, 2.6, tone(V, 0.65), 28, 4.4, w / 2, 0.4, w - 40, 4.4); deco(); box(c, 9, h - 17, w - 18, 8, 3, tone(V, -0.42));
  }
  A.define('seat-cinema', (c, w, h) => seat(c, w, h, VELVET, () => tufts(c, 25, 24, w - 25, 56, 4, 3, VELVET)));
  A.define('loveseat-cinema', (c, w, h) => seat(c, w, h, VELVET, () => { tufts(c, 27, 24, 56, 56, 2, 3, VELVET); tufts(c, w - 56, 24, w - 27, 56, 2, 3, VELVET); heart(c, w / 2 + 1, 40, 19, tone(VELVET, -0.5)); heart(c, w / 2, 38.6, 18, '#e8607c'); c.save(); c.translate(w / 2, 38.6); c.setLineDash([4, 3.4]); c.strokeStyle = '#ffe3b8'; c.lineWidth = 2; c.beginPath(); const s = 13.6; c.moveTo(0, s * 0.9); c.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.85, -s * 1.15, 0, -s * 0.42); c.bezierCurveTo(s * 0.85, -s * 1.15, s * 1.5, -s * 0.1, 0, s * 0.9); c.stroke(); c.restore(); }));
  A.define('cushions-cinema', (c, w, h) => {
    const pad = (x, y, W, H, a, col, deco) => { c.save(); c.translate(x, y); c.rotate(a); flat(c, -W / 2 + 1.5, -H / 2 + 2.4, W, H, 'rgba(50,20,40,.35)', H * 0.36); box(c, -W / 2, -H / 2, W, H, H * 0.36, col, 1.1); clip(c, -W / 2, -H / 2, W, H, H * 0.36, () => deco && deco(W, H)); bend(c, 2, tone(col, 0.7), -W / 2 + 8, -H / 2 + 3, 0, -H / 2 + 1, W / 2 - 14, -H / 2 + 3); c.restore(); };
    const strip = (col, q) => (W, H) => { for (let x = -W / 2 + q; x < W / 2; x += q * 2) flat(c, x, -H / 2, q, H, fade(col, 0.75)); }, dots = col => (W, H) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) oval(c, -W / 2 + 8 + i * 13 + (r % 2) * 6, -H / 2 + 8 + r * 12, 3, 3, col); };
    pad(38, 20, 56, 38, -0.22, '#f0b04a', dots('#fff3d6')); pad(158, 21, 56, 38, 0.2, '#ef7f62', strip('#fff0dc', 7)); pad(98, 21, 66, 40, 0.03, '#4fb0bc', dots('#e6fbff')); pad(34, 50, 66, 30, 0.02, '#4f86c0', strip('#f4f8ff', 6)); pad(163, 50, 64, 30, -0.02, '#7fae6a', dots('#f4ffe4')); pad(98, 51, 72, 29, 0, '#fbf0da', (W, H) => { for (const x of [-20, 0, 20]) flower(c, x, 0, 8, '#ef7f9a', SUN); });
  });
  A.define('beanbag', (c, w, h) => {
    const B = '#5f9f94'; c.fillStyle = grad(c, 8, 4, 84, 80, tone(B, 0.42), B, tone(B, -0.46)); c.beginPath(); c.moveTo(52, 1); c.bezierCurveTo(72, 0, 80, 20, 88, 36); c.bezierCurveTo(108, 52, 106, 81, 84, 81); c.lineTo(20, 81); c.bezierCurveTo(-2, 81, -4, 52, 16, 36); c.bezierCurveTo(24, 20, 32, 0, 52, 1); c.fill();
    bend(c, 2.4, tone(B, -0.42), 48, 4, 26, 24, 14, 50); bend(c, 2.4, tone(B, -0.5), 57, 4, 80, 26, 92, 52); c.fillStyle = grad(c, 20, 36, 80, 62, tone(B, 0.5), tone(B, 0.2), tone(B, -0.1)); c.beginPath(); c.ellipse(52, 48, 35, 13, 0, 0, 7); c.fill(); bend(c, 3, tone(B, -0.5), 19, 50, 52, 72, 85, 50); bend(c, 2, tone(B, -0.3), 30, 66, 34, 72, 32, 79); bend(c, 2, tone(B, -0.35), 72, 65, 69, 72, 72, 79); bend(c, 3, tone(B, 0.75), 34, 12, 27, 24, 22, 34); box(c, 47, 0, 11, 6, 3, '#f0b85a', 1.1); for (const [x, y] of [[40, 24], [62, 22], [51, 33]]) star(c, x, y, 5, '#ffe6b0', 5);
  });
  A.define('riser-cinema', (c, w, h, o) => {
    const V = '#8f2c48'; box(c, 0, 5, w, h - 5, 2, tone(V, -0.4)); shape(c, grad(c, 0, 0, w * 0.5, 6, tone(V, 0.3), V, tone(V, -0.2)), [7, 0], [w - 7, 0], [w, 5], [0, 5]); flat(c, 0, 4, w, 2.6, GOLD);
    for (let i = 0; i < 9; i++) { const x = 18 + i * (w - 36) / 8; if (o.on) halo(c, x, 10, 10, '#ffb860', 0.55); box(c, x - 6, 7.6, 12, 5.4, 2.6, o.on ? '#ffe2a0' : '#8a7a74', 0.4); if (o.on) oval(c, x, 10, 4, 2, '#fffbe8'); }
  });
  A.define('curtain-stage', (c, w, h) => {
    const V = '#b02c48', n = 7; line(c, 5, GOLD, [0, 6], [w, 6]); ball(c, w - 3, 6, 5, 5, GOLD, 1.2);
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1.06) / n, X = u => 3 + u * (w - 10), M = u => 2 + u * 34, F = u => 2 + u * 52; c.fillStyle = grad(c, X(a), 0, X(b), 0, tone(V, 0.24 - i * 0.03), V, tone(V, -0.52)); c.beginPath(); c.moveTo(X(a), 12); c.lineTo(X(b), 12); c.bezierCurveTo(X(b), 80, M(b) + 14, 108, M(b), 130); c.bezierCurveTo(M(b) + 3, 160, F(b), 180, F(b), h - 3 - (i % 2) * 2); c.lineTo(F(a), h - 3 - (i % 2) * 2); c.bezierCurveTo(F(a), 180, M(a) + 3, 160, M(a), 130); c.bezierCurveTo(M(a) + 14, 108, X(a), 80, X(a), 12); c.fill(); }
    for (let i = 0; i < 6; i++) { c.fillStyle = grad(c, 0, 8, 0, 28, tone(V, 0.22), tone(V, -0.3)); c.beginPath(); c.moveTo(i * 15, 8); c.lineTo(i * 15 + 15.6, 8); c.quadraticCurveTo(i * 15 + 7.8, 36, i * 15, 8); c.fill(); bend(c, 2, GOLD, i * 15 + 0.6, 10, i * 15 + 7.8, 35, i * 15 + 15, 10); }
    box(c, 0, 125, 39, 9, 4, GOLD, 1.2); shine(c, 3, 126, 24, GOLD, 0.7); line(c, 3.6, GOLD, [31, 132], [33, 148]); shape(c, grad(c, 26, 0, 40, 0, tone(GOLD, 0.4), tone(GOLD, -0.35)), [30, 146], [36, 146], [40, 164], [27, 164]); flat(c, 2, h - 9, 52, 3.4, GOLD, 1);
  });
  // Whatever plays there comes from js/engine/shows.js. Without it: dark glass, or a soft glow
  function glass(c, id, o) {
    const R = Catalog.get(id).screen, film = R.kind === 'cinema';
    if (WOL.Shows) { if (film) flat(c, R.x, R.y, R.w, R.h, grad(c, 0, R.y, 0, R.y + R.h, '#aaa6b4', '#8d8a9c')); WOL.Shows.paint(c, R, o); return; }
    clip(c, R.x, R.y, R.w, R.h, R.r || 0, () => { if (o.on) { const t = o.t || 0; c.fillStyle = grad(c, R.x, R.y, R.x + R.w * 0.4, R.y + R.h, '#dcecff', '#8fb8ec', '#5f7fc0'); c.fillRect(R.x, R.y, R.w, R.h); c.fillStyle = round(c, R.x + R.w * (0.5 + 0.1 * Math.sin(t * 0.7)), R.y + R.h * 0.45, R.w * 0.5, 'rgba(255,250,236,.7)', 'rgba(255,250,236,0)'); c.fillRect(R.x, R.y, R.w, R.h); } else { c.fillStyle = film ? grad(c, 0, R.y, 0, R.y + R.h, '#aaa6b4', '#8d8a9c') : grad(c, R.x, R.y, R.x + R.w * 0.6, R.y + R.h, '#5d6478', '#343548', '#22202e'); c.fillRect(R.x, R.y, R.w, R.h); if (!film) shape(c, 'rgba(255,255,255,.15)', [R.x + R.w * 0.12, R.y], [R.x + R.w * 0.36, R.y], [R.x + R.w * 0.16, R.y + R.h], [R.x - R.w * 0.08, R.y + R.h]); } });
  }
  A.define('screen-deco', (c, w, h, o) => {
    const N = '#3a2748', F = Catalog.get('screen-deco').screen, on = o.on; box(c, 8, 18, w - 16, h - 20, 4, N, 0.9);
    // Steps of gold at the sides, a fan on top
    for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const x = s ? w - 6 - i * 7 : i * 7, y = 44 - i * 12; box(c, x, y, 6, h - y - 2, 2, i % 2 ? tone(GOLD, -0.18) : GOLD, 1.25); }
    c.fillStyle = grad(c, 0, 0, 0, 30, tone(GOLD, 0.4), GOLD, tone(GOLD, -0.35)); c.beginPath(); c.moveTo(20, 28); c.lineTo(20, 20); c.lineTo(w / 2 - 62, 16); c.lineTo(w / 2 - 44, 3); c.lineTo(w / 2 + 44, 3); c.lineTo(w / 2 + 62, 16); c.lineTo(w - 20, 20); c.lineTo(w - 20, 28); c.closePath(); c.fill(); for (let i = 0; i < 9; i++) { const a = -2.75 + i * 0.295; shape(c, i % 2 ? '#b0385a' : N, [w / 2, 27], [w / 2 + Math.cos(a) * 44, 27 + Math.sin(a) * 21], [w / 2 + Math.cos(a + 0.24) * 44, 27 + Math.sin(a + 0.24) * 21]); } ball(c, w / 2, 26, 9, 7, GOLD, 1.2);
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { if (i < 5) { const x = w / 2 + s * (72 + i * 14.4); if (on) halo(c, x, 23.6, 6, '#ffd080', 0.5); ball(c, x, 23.6, 2.8, 2.8, on ? '#fff3c8' : '#a8906a', 0.6); } }
    flat(c, F.x - 4, F.y - 3, F.w + 8, F.h + 6, tone(GOLD, -0.4), 2); flat(c, F.x - 2, F.y - 1.4, F.w + 4, F.h + 3, '#1a1220', 1); glass(c, 'screen-deco', o);
    box(c, 14, h - 15, w - 28, 13, 3, GOLD, 1.2); for (let i = 0; i < 17; i++) shape(c, i % 2 ? N : '#b0385a', [26 + i * 16, h - 4.4], [34 + i * 16, h - 12.4], [42 + i * 16, h - 4.4]);
  });
  const awning = (c, x, y, w, h, n, a, b) => { for (let i = 0; i < n; i++) { const q = w / n, col = i % 2 ? b : a; c.fillStyle = grad(c, 0, y, 0, y + h, tone(col, 0.25), col, tone(col, -0.28)); c.beginPath(); c.moveTo(x + i * q, y); c.lineTo(x + (i + 1) * q + 0.4, y); c.lineTo(x + (i + 1) * q + 0.4, y + h * 0.68); c.quadraticCurveTo(x + (i + 0.5) * q, y + h * 1.32, x + i * q, y + h * 0.68); c.fill(); } };
  A.define('ticket-booth', (c, w, h, o) => {
    const on = o.on, T = '#2f7f86'; box(c, 10, 40, w - 20, h - 42, 3, tone(T, -0.1), 1.1); box(c, 5, h - 10, w - 10, 10, 2, tone(WALNUT, -0.1), 1.1);
    clip(c, 22, 62, w - 44, 66, 34, () => { c.fillStyle = on ? round(c, 66, 74, 62, '#ffe6b0', '#eab068', '#a86a3a') : grad(c, 22, 62, 90, 128, '#5a6a80', '#2f3650'); c.fillRect(22, 62, w - 44, 66); line(c, 2.6, tone(WALNUT, -0.2), [66, 62], [66, 72]); ball(c, 66, 77, 7, 6, on ? '#fff8dc' : '#b0a89a', 0.5); flat(c, 22, 96, w - 44, 3, tone(WALNUT, 0.1)); for (const [x, col] of [[33, RED], [43, SUN], [91, SKY]]) { flat(c, x, 84, 7, 12, col, 1); flat(c, x + 1.4, 87, 4, 2, '#fff8ea'); } ball(c, 79, 90, 6, 6, '#8f5f3a', 1); shape(c, 'rgba(255,255,255,.2)', [34, 128], [60, 62], [72, 62], [46, 128]); });
    c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.moveTo(22, 128); c.lineTo(22, 94); c.quadraticCurveTo(24, 62, 66, 62); c.quadraticCurveTo(108, 62, 110, 94); c.lineTo(110, 128); c.stroke(); clip(c, 54, 112, 24, 16, 8, () => flat(c, 54, 112, 24, 20, '#2a1c28')); box(c, 14, 126, w - 28, 9, 3, WALNUT, 1.25); shine(c, 19, 127, 76, WALNUT, 0.6); shape(c, '#ffd86a', [44, 125], [62, 121], [64, 125], [46, 129]); 
    for (const x of [18, 70]) { door(c, x, 143, 44, 56, T, 5); } c.save(); c.translate(66, 170); c.rotate(-0.16); flat(c, -21, -11, 43, 24, 'rgba(20,20,40,.4)', 3); box(c, -22, -13, 44, 24, 3, '#ffd45a', 0.8); for (const x of [-22, 22]) oval(c, x, -1, 4, 4, tone(T, -0.1)); heart(c, 0, -1, 7, RED); for (const x of [-13, 13]) line(c, 1.8, '#b8862a', [x, -9], [x, 7]); c.restore();
    awning(c, 0, 26, w, 26, 8, RED, '#fff3dc'); box(c, 4, 4, w - 8, 24, 6, WALNUT, 1.1); box(c, 8, 7, w - 16, 18, 4, '#fff0d0', 0.4); for (const x of [30, 66, 102]) star(c, x, 16.4, 7, x === 66 ? RED : GOLD); for (let i = 0; i < 10; i++) { const x = 8 + i * 12.9; if (on) halo(c, x, 27.6, 6, '#ffc870', 0.5); ball(c, x, 27.6, 3.2, 3.2, on ? '#fff4c8' : '#a89078', 0.6); }
  });
  A.define('counter-candy', (c, w, h, o) => {
    const on = o.on; box(c, 4, 70, w - 8, 38, 3, VELVET, 1.1); flat(c, 6, h - 6, w - 12, 6, tone(DARK, -0.2)); for (let i = 0; i < 5; i++) { const x = 9 + i * 34; flat(c, x, 75, 32, 26, tone(VELVET, -0.45), 3); box(c, x + 2, 77, 28, 22, 2, tone(VELVET, 0.1), 0.8); star(c, x + 16, 88, 7, GOLD); }
    clip(c, 6, 14, w - 12, 56, 3, () => { c.fillStyle = on ? grad(c, 0, 14, 0, 70, '#fff3d0', '#f6d49a', '#d9a05e') : grad(c, 0, 14, 40, 70, '#75687a', '#4a3f52'); c.fillRect(6, 14, w - 12, 56);
      // Above: jars full of sweets. Below: bars, lollipops, doughnuts
      const J = [[RED, '#ff9ab0'], [SUN, '#ff9f3a'], ['#7fc4e8', '#5f8fd8'], ['#a8d86a', '#5fae5a'], ['#e08ad0', '#b06ae0'], ['#fff0f4', RED]]; J.forEach(([a, b], i) => { const x = 21 + i * 29; flat(c, x - 10, 21, 20, 21, 'rgba(236,250,252,.75)', 4); for (let k = 0; k < 8; k++) ball(c, x - 6.4 + (k % 4) * 4.4, 38 - (k >> 2) * 6, 3, 3, k % 2 ? a : b, 0.9); line(c, 1.8, '#fff', [x - 7, 25], [x - 7, 36]); box(c, x - 7, 17, 14, 5, 2, GOLD, 1.2); }); });
    flat(c, 6, 42, w - 12, 4, '#dff0f4'); flat(c, 6, 45, w - 12, 2.4, 'rgba(70,30,40,.5)'); for (let i = 0; i < 4; i++) { const x = 18 + i * 14; line(c, 2, '#fff8ea', [x, 56], [x, 69]); ball(c, x, 54, 5.6, 5.6, [RED, SKY, SUN, '#e08ad0'][i], 1); bend(c, 1.6, '#ffffff', x - 3, 54, x, 49, x + 3, 54); } for (let i = 0; i < 3; i++) { ball(c, 83 + i * 17, 62, 8, 7, [ '#ff9ab8', '#8a4f32', '#ffe08a'][i], 0.9); oval(c, 83 + i * 17, 61, 2.8, 2.2, tone(HONEY, -0.4)); for (let k = 0; k < 4; k++) flat(c, 78 + i * 17 + k * 3.2, 57 + (k % 2) * 8, 2.4, 1.6, k % 2 ? '#ffffff' : SKY); } for (let i = 0; i < 4; i++) { box(c, 134 + i * 11, 51 + (i % 2) * 2, 9, 19, 1.6, [SEA, RED, '#7fae5a', GOLD][i], 1); flat(c, 135.6 + i * 11, 57 + (i % 2) * 2, 5.8, 5, '#fff6e2'); }
    shape(c, 'rgba(255,255,255,.2)', [40, 70], [66, 14], [82, 14], [56, 70]); shape(c, 'rgba(255,255,255,.14)', [120, 70], [146, 14], [154, 14], [128, 70]); for (const x of [2, w - 8]) box(c, x, 10, 6, 62, 2, GOLD, 1.2); box(c, 2, 67, w - 4, 6, 2, GOLD, 1.2); box(c, 0, 4, w, 11, 4, WALNUT, 1.2); shine(c, 6, 4.8, w - 40, WALNUT, 0.65);
  });
  A.define('soda-machine', (c, w, h, o) => {
    const on = o.on, P = '#d8486a'; box(c, 5, 84, w - 10, h - 88, 4, P, 1.1); flat(c, 8, h - 6, w - 16, 6, tone(DARK, -0.2)); door(c, 13, 98, w - 26, 44, P, 5); c.save(); c.translate(40, 120); for (let i = 0; i < 3; i++) ball(c, -10 + i * 10, 5 - (i % 2) * 11, 6, 6, '#ffd9e2', 0.5); c.restore();
    box(c, 8, 40, w - 16, 42, 2, '#e4eaee', 0.9); flat(c, 12, 58, w - 24, 23, tone(IRON, -0.2), 2);
    c.fillStyle = on ? grad(c, 0, 4, 0, 42, '#fff4e0', '#ffc2d2', '#f58aa8') : grad(c, 0, 4, 60, 42, '#a87a8a', '#6d4a5e'); c.beginPath(); c.moveTo(3, 44); c.lineTo(3, 24); c.quadraticCurveTo(6, 2, 40, 2); c.quadraticCurveTo(74, 2, 77, 24); c.lineTo(77, 44); c.closePath(); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 3.4; c.stroke(); shape(c, on ? RED : '#8f3a4e', [30, 17], [51, 17], [47, 38], [34, 38]); flat(c, 28, 13, 25, 5, '#fffaf0', 2); line(c, 2.8, SEA, [42, 13], [47, 5]); for (const [x, y, r] of [[17, 26, 4], [22, 16, 2.6], [62, 28, 3.6], [59, 16, 3]]) ball(c, x, y, r, r, on ? '#ffffff' : '#c8a8b4', 0.3);
    [[20, RED, '#ff8a9a'], [40, '#8a5ac0', '#c49af0'], [60, '#5fae5a', '#b4f08a']].forEach(([x, col, d]) => { box(c, x - 7, 46, 14, 11, 3, col, 1.15); flat(c, x - 2, 56, 4, 6, '#aeb9be', 1); shape(c, '#fffaf0', [x - 6, 65], [x + 6, 65], [x + 4.4, 80], [x - 4.4, 80]); flat(c, x - 5.2, 68, 10.4, 5, d); }); box(c, 2, 80, w - 4, 8, 3, '#dfe6ea', 1.2);
  });
  A.define('cart-cotton', (c, w, h, o) => {
    const on = o.on, S = '#5fb4c8', puff = (x, y, r, col) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ball(c, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.62, r * 0.58, tone(col, Math.sin(a) > 0.2 ? -0.12 : 0.18), 0.6); } ball(c, x, y - 1, r * 0.6, r * 0.6, tone(col, 0.25), 0.5); };
    for (const x of [22, w - 22]) { ball(c, x, h - 15, 14, 14, '#7a4a3a'); ball(c, x, h - 15, 10, 10, '#ffd98a', 0.5); for (let i = 0; i < 4; i++) line(c, 2.2, '#b8663a', [x + Math.cos(i * 0.785) * 10, h - 15 + Math.sin(i * 0.785) * 10], [x - Math.cos(i * 0.785) * 10, h - 15 - Math.sin(i * 0.785) * 10]); ball(c, x, h - 15, 3, 3, RED); }
    for (const x of [8, w - 12]) box(c, x, 26, 4.4, 78, 1, GOLD, 1.2); box(c, 5, 100, w - 10, 42, 5, S, 1.1); for (let i = 0; i < 4; i++) flat(c, 14 + i * 20, 106, 9, 30, '#fbf4e2', 2); heart(c, w / 2, 121, 12, '#f0709a'); line(c, 5, GOLD, [w - 6, 108], [w - 1, 100]);
    if (on) halo(c, w / 2, 56, 44, '#ffd6e4', 0.4); c.fillStyle = grad(c, 20, 0, 78, 0, '#ffffff', '#cfdade', '#8c9ca8'); c.beginPath(); c.moveTo(16, 84); c.lineTo(w - 16, 84); c.quadraticCurveTo(w - 22, 101, w - 32, 101); c.lineTo(32, 101); c.quadraticCurveTo(22, 101, 16, 84); c.fill(); oval(c, w / 2, 85, 33, 5, '#f4f8fa'); puff(w / 2, 80, 13, '#ffd0e0');
    for (const [x, y, col] of [[24, 48, '#ff9ec0'], [49, 42, '#a8dcf4'], [74, 48, '#ff9ec0']]) { line(c, 3, '#fff4e0', [x, y + 10], [x, y + 32]); puff(x, y, 14, col); }
    awning(c, 0, 8, w, 24, 6, '#f07aa0', '#fff6ea'); box(c, 3, 4, w - 6, 7, 3, GOLD, 1.2); ball(c, w / 2, 4, 4.4, 4, RED);
  });
  A.define('marquee-cinema', (c, w, h, o) => {
    const on = o.on, k = Math.floor((o.t || 0) * 2); box(c, 2, 14, w - 4, h - 20, 7, '#b52e48', 1.1); c.fillStyle = grad(c, 0, 0, 0, 24, tone(GOLD, 0.4), GOLD, tone(GOLD, -0.3)); c.beginPath(); c.moveTo(46, 16); c.quadraticCurveTo(62, 14, 72, 6); c.quadraticCurveTo(103, -4, 134, 6); c.quadraticCurveTo(144, 14, 160, 16); c.closePath(); c.fill(); star(c, 103, 9.6, 7, RED);
    flat(c, 16, 26, w - 32, h - 44, tone(GOLD, -0.3), 4); flat(c, 18, 28, w - 36, h - 48, on ? '#fff4d4' : '#b8a894', 3); if (on) { c.fillStyle = round(c, 103, 50, 96, 'rgba(255,250,226,.9)', 'rgba(255,206,130,.4)'); c.fillRect(18, 28, w - 36, h - 48); }
    // Four letters built of beams, thick enough to be read
    const K = on ? '#a81f3e' : '#5a2436', L = (x, ...p) => line(c, 7.4, K, ...p.map(([a, b]) => [x + a, 31.5 + b])); c.lineCap = 'butt'; c.lineJoin = 'miter'; L(36, [24, 3.7], [3.7, 3.7], [3.7, 35], [24, 35]); L(72, [4, 0], [4, 38.6]); L(90, [3.7, 38.6], [3.7, 3], [21, 35], [21, 0]); L(128, [26, 3.7], [3.7, 3.7], [3.7, 35], [26, 35]); flat(c, 131, 45.6, 21, 10.6, K); c.lineCap = c.lineJoin = 'round';
    const bulb = (x, y, i) => { const l = on && (i + k) % 3 !== 0; if (l) halo(c, x, y, 7.4, '#ffc868', 0.6); ball(c, x, y, 3.8, 3.8, on ? l ? '#fff6cc' : '#f0b860' : '#9a7f74', 0.5); }; let n = 0; for (let i = 0; i < 16; i++) bulb(12 + i * 12.1, 21, n++); for (const y of [36, 50, 64]) bulb(w - 9.6, y, n++); for (let i = 15; i >= 0; i--) bulb(12 + i * 12.1, h - 13, n++); for (const y of [64, 50, 36]) bulb(9.6, y, n++);
  });
  A.define('arrow-bulbs', (c, w, h, o) => {
    const on = o.on, k = Math.floor((o.t || 0) * 2), path = q => { c.beginPath(); c.moveTo(4 + q, 20 + q); c.lineTo(64, 20 + q); c.lineTo(64, 3 + q * 2.2); c.lineTo(w - 3 - q * 1.5, 33); c.lineTo(64, 63 - q * 2.2); c.lineTo(64, 46 - q); c.lineTo(4 + q, 46 - q); c.closePath(); };
    c.save(); c.translate(1.6, 2.4); path(0); c.fillStyle = 'rgba(40,14,30,.45)'; c.fill(); c.restore(); path(0); c.fillStyle = grad(c, 0, 0, 40, h, tone(RED, 0.3), RED, tone(RED, -0.4)); c.fill(); path(5); c.fillStyle = grad(c, 0, 14, 0, 54, '#7f2038', '#a83048'); c.fill(); path(0); c.strokeStyle = tone(GOLD, 0.1); c.lineWidth = 2.4; c.stroke();
    [[15, 33], [30, 33], [45, 33], [60, 33], [75, 33], [94, 33], [74, 18.6], [74, 47.4], [85, 25], [85, 41]].forEach(([x, y], i) => { const l = on && (i + k) % 4 !== 0; if (l) halo(c, x, y, 10, '#ffc060', 0.6); ball(c, x, y, 4.8, 4.8, on ? l ? '#fff7d0' : '#ffc266' : '#a88a80', 0.5); });
  });
  A.define('lights-aisle', (c, w, h, o) => {
    line(c, 2.6, tone(IRON, -0.2), [4, h - 1.6], [w - 4, h - 1.6]); for (let i = 0; i < 6; i++) { const x = 13 + i * (w - 26) / 5; if (o.on) halo(c, x, 6, 13, '#ffb458', 0.6); c.fillStyle = o.on ? round(c, x, 6, 9, '#fffbe6', '#ffd88a', '#f5a844') : grad(c, x - 8, 0, x + 8, 10, '#b0a4a8', '#6d6270'); c.beginPath(); c.arc(x, 9, 8.4, Math.PI, TAU); c.fill(); box(c, x - 10.4, 8.4, 20.8, 5.4, 2, tone(BRASS, -0.06), 1.25); }
  });
  A.define('rope-velvet', (c, w, h) => {
    for (const [d, col, q] of [[2, tone(VELVET, -0.5), 10], [0, VELVET, 9]]) bend(c, q, col, 18, 24 + d, w / 2, 86 + d, w - 18, 24 + d); bend(c, 2.4, tone(VELVET, 0.6), 20, 23, w / 2, 82, w - 22, 23); for (const x of [18, w - 18]) { oval(c, x, h - 4, 17, 4.4, tone(GOLD, -0.42)); oval(c, x, h - 6.4, 17, 4.4, GOLD); oval(c, x - 3, h - 7.4, 9, 1.8, tone(GOLD, 0.6)); box(c, x - 4, 16, 8, h - 23, 3, GOLD, 1.3); line(c, 1.8, '#fff3c4', [x - 1.6, 20], [x - 1.6, h - 12]); ball(c, x, 9, 9, 8.6, GOLD, 1.25); box(c, x - 6, 17, 12, 5, 2, GOLD, 1.2); box(c, x < 50 ? x + 2 : x - 10, 22, 8, 8, 2, GOLD, 1.2); }
  });
  const reel = (c, x, y, r, col) => { oval(c, x + 1.4, y + 1.6, r, r, 'rgba(30,14,30,.5)'); ball(c, x, y, r, r, tone(col, -0.05), 1); oval(c, x, y, r * 0.86, r * 0.86, '#4a3a4a'); ball(c, x, y, r * 0.8, r * 0.8, col, 0.8); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; oval(c, x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48, r * 0.2, r * 0.2, '#352636'); } ball(c, x, y, r * 0.15, r * 0.15, BRASS); };
  A.define('reels-film', (c, w, h) => {
    for (const [x, y, W, col] of [[2, 49, 46, '#8f9fb8'], [5, 38, 42, '#c9574e']]) { box(c, x, y, W, 12, 3, col, 1.2); shine(c, x + 4, y + 1, W - 14, col, 0.6); flat(c, x + 8, y + 5, W - 22, 5, '#fff3d6', 1); } reel(c, 24, 19, 18.6, '#b9c2d0'); reel(c, 55, 43, 18, '#dcb063');
    c.strokeStyle = '#3f2f3a'; c.lineWidth = 6; c.beginPath(); c.moveTo(38, 8); c.bezierCurveTo(54, -2, 58, 14, 70, 9); c.stroke(); for (let i = 0; i < 6; i++) flat(c, 41 + i * 5, 4.4 + Math.sin(i * 1.1) * 2, 2.4, 2.4, '#f3dca8');
  });
  A.define('clapper', (c, w, h) => {
    const B = '#3a3444', bars = (x, y, W) => { flat(c, x, y, W, 9.6, '#fbf4e6', 1.4); for (let i = 0; i < 4; i++) shape(c, B, [x + i * 14, y + 9.6], [x + 7 + i * 14, y + 9.6], [x + 12 + i * 14, y], [x + 5 + i * 14, y]); }; c.save(); c.translate(3, 17); c.rotate(-0.24); clip(c, 0, -9, 48, 9.6, 1.4, () => bars(0, -9, 48)); c.restore(); box(c, 2, 26, 50, 23, 3, B, 1.2); clip(c, 2, 16, 50, 10, 1.4, () => bars(2, 16.4, 50)); ball(c, 6, 16.6, 3.2, 3.2, BRASS, 1.2); for (const y of [32, 38]) flat(c, 7, y, 21, 2.4, '#d9d2e0', 1); heart(c, 40, 37, 6.6, '#ff8aa4'); flat(c, 7, 43.4, 14, 2.4, '#d9d2e0', 1);
  });
  A.define('popcorn-machine', (c, w, h, o) => {
    const on = o.on, t = o.t || 0, R = '#d03a50'; box(c, 3, 62, 54, 17, 3, R, 1.15); for (let i = 0; i < 4; i++) flat(c, 8 + i * 12.4, 65, 6, 11, '#fff3dc', 1); box(c, 7, 17, 46, 46, 2, on ? '#d8a058' : '#8f9aae', 0.5); if (on) { c.fillStyle = round(c, 30, 30, 34, 'rgba(255,232,170,.9)', 'rgba(230,160,80,.05)'); c.fillRect(9, 18, 42, 43); }
    line(c, 2, '#6d6b7c', [30, 17], [30, 25]); box(c, 19, 25, 22, 11, 4, '#b8bcc8', 1.2); flat(c, 17, 24, 26, 3, '#e4e8ee', 1.5); for (let i = 0; i < 19; i++) ball(c, 12 + (i * 11) % 37, 58 - ((i * 7) % 13), 4.4, 3.9, i % 4 ? '#fffaf0' : '#ffe2a0', 0.7); if (on) for (let i = 0; i < 4; i++) { const u = (t * (0.6 + i * 0.13) + i * 0.29) % 1; ball(c, 30 + (i - 1.5) * 9 * (0.4 + u), 32 - 26 * u * (1 - u) + 20 * u * u, 3.6, 3.2, '#fffdf4', 0.4); }
    shape(c, 'rgba(255,255,255,.22)', [12, 61], [24, 18], [30, 18], [18, 61]); for (const x of [4, 52]) box(c, x, 15, 4.4, 48, 1, R, 1.1); awning(c, 1, 7, 58, 14, 6, R, '#fff3dc'); box(c, 4, 2, 52, 7, 3, GOLD, 1.2); ball(c, 30, 3, 3, 2.6, R);
  });
  A.define('tray-snacks', (c, w, h) => {
    box(c, 0, 41, w, 7, 3, WALNUT, 1.2); shine(c, 5, 41.6, 56, WALNUT, 0.5); for (let i = 0; i < 13; i++) ball(c, 14 + (i * 7) % 24, 14 - (i % 4) * 3.4 + Math.abs(((i * 7) % 24) - 12) * 0.3, 4.6, 4, i % 4 ? '#fffaf0' : '#ffe0a0', 0.7); for (let i = 0; i < 5; i++) { const x0 = 9 + i * 6.4, x1 = 12 + i * 5.2; shape(c, i % 2 ? '#fff6ea' : RED, [x0, 14], [x0 + 6.6, 14], [x1 + 5.4, 42], [x1, 42]); } shape(c, 'rgba(60,14,34,.28)', [32, 14], [41, 14], [38, 42], [31, 42]);
    for (const [x, col] of [[49, SEA], [62, RED]]) { shape(c, grad(c, x - 6, 0, x + 6, 0, tone(col, 0.4), col, tone(col, -0.35)), [x - 6, 19], [x + 6, 19], [x + 4.6, 42], [x - 4.6, 42]); flat(c, x - 7, 16.4, 14, 4, '#fffaf0', 2); line(c, 2.4, SUN, [x + 1, 16], [x + 4, 5]); heart(c, x, 30, 3.4, '#fffaf0'); } for (const [x, y, col] of [[70, 37, '#ff9ab8'], [74, 32, '#a8d86a'], [43, 38, SUN]]) ball(c, x, y, 3.6, 3.6, col, 1);
  });
  A.define('basket-blankets', (c, w, h) => {
    const roll = (x, y, r, col, b) => { oval(c, x + 1, y + 1.4, r + 0.6, r + 0.6, 'rgba(50,20,40,.4)'); ball(c, x, y, r, r, col, 0.9); c.strokeStyle = tone(b, -0.1); c.lineWidth = 2.6; c.beginPath(); for (let a = 0; a < 11; a += 0.4) c.lineTo(x + Math.cos(a) * a / 11 * r * 0.78, y + Math.sin(a) * a / 11 * r * 0.78); c.stroke(); }; roll(20, 23, 15, '#c9574e', '#ffe6d0'); roll(61, 23, 15, '#5f8fb8', '#e6f2fa'); roll(41, 16, 15.4, '#f3dfba', '#b98a52');
    const K = '#c9975c'; shape(c, grad(c, 2, 0, w - 2, 0, tone(K, 0.35), K, tone(K, -0.42)), [2, 31], [w - 2, 31], [w - 9, h - 1], [9, h - 1]); for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) flat(c, 8 + r * 0.8 + i * (8.6 - r * 0.2) + (r % 2) * 3, 37 + r * 7.2, 6, 4.4, tone(K, (r + i) % 2 ? 0.42 : -0.3), 1.4); box(c, 0, 28, w, 6, 3, K, 1.2); c.save(); c.beginPath(); c.moveTo(48, 27); c.lineTo(72, 27); c.lineTo(70, 53); c.lineTo(50, 53); c.closePath(); c.clip(); checks(c, 48, 27, 26, 28, 6, RED); folds(c, 48, 27, 26, 28, 2); c.restore(); for (let i = 0; i < 6; i++) line(c, 1.8, '#fff0dc', [51 + i * 3.7, 53], [51 + i * 3.7, 57]);
  });

  /* Posters: a thin dark frame, one big picture, and bars where the names would be */
  const poster = (id, rim, a, b, art) => A.define(id, (c, w, h) => frame(c, 0, 0, w, h, 4, rim, (q, W, H) => { art(q, W, H * 0.8); flat(q, 0, H * 0.79, W, H, tone(rim, -0.1)); flat(q, 5, H * 0.835, W - 10, 4.6, a, 1); flat(q, 12, H * 0.92, W - 24, 3, b, 1); }, 0));
  poster('film-lighthouse', '#2a2f4e', '#ffe2a0', '#8fb0e0', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#1f2a66', '#4a5fa8', '#e89a8a')); shape(c, 'rgba(255,236,160,.75)', [27, 15], [W, 2], [W, 26]); shape(c, 'rgba(255,236,160,.35)', [23, 15], [0, 6], [0, 22]); shape(c, grad(c, 17, 0, 34, 0, '#ffffff', '#d9cfe0'), [20, 21], [30, 21], [34, 50], [16, 50]); for (const y of [26, 38]) shape(c, RED, [19.6 - (y - 26) * 0.12, y], [30.4 + (y - 26) * 0.12, y], [31.4 + (y - 26) * 0.12, y + 6], [18.6 - (y - 26) * 0.12, y + 6]); flat(c, 20, 11, 10, 9, '#fff3b0', 1); shape(c, RED, [18, 12], [25, 4], [32, 12]); flat(c, 17, 19, 16, 3, '#3a2a40', 1); shape(c, '#2f2a4a', [4, H], [12, 48], [38, 48], [47, H]); for (let i = 0; i < 4; i++) bend(c, 2, '#a8c8f0', i * 14 - 4, 57, i * 14 + 3, 53, i * 14 + 9, 57); });
  poster('film-clouds', '#3a4a7a', '#fff4e0', '#ffb8c8', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#2f6fc4', '#4f9ade', '#f0a890')); const cl = (x, y, s, col) => { for (const [a, b, r] of [[-9, 2, 7], [0, -3, 9], [9, 2, 7], [0, 4, 8]]) ball(c, x + a * s, y + b * s, r * s, r * s * 0.9, col, 0.5); for (const q of [-3.4, 3.4]) oval(c, x + q * s, y, 1.3, 1.8, '#3a4a7a'); bend(c, 1.4, '#3a4a7a', x - 2 * s, y + 3 * s, x, y + 5.4 * s, x + 2 * s, y + 3 * s); for (const q of [-6.4, 6.4]) oval(c, x + q * s, y + 2.6 * s, 1.8, 1.2, '#ff9ab0'); }; cl(15, 25, 1, '#ffffff'); cl(35, 36, 1, '#ffb8cc'); heart(c, 33, 12, 7, '#ff5a7a'); for (let i = 0; i < 5; i++) line(c, 1.8, '#7fb8e8', [28 + i * 4.4, 45 + (i % 2) * 3], [27 + i * 4.4, 51 + (i % 2) * 3]); });
  poster('film-storm', '#33264a', '#ffd98a', '#c8a0e0', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#2a2550', '#5a4a8a', '#8a5a7a')); for (const [x, y, r] of [[8, 8, 10], [22, 5, 12], [38, 8, 11], [48, 5, 9]]) ball(c, x, y, r, r * 0.8, '#7a7aa8', 0.7); shape(c, '#ffe26a', [12, 14], [20, 14], [15, 24], [21, 24], [9, 40], [12, 28], [7, 28]); for (let i = 0; i < 7; i++) line(c, 1.4, 'rgba(190,206,255,.6)', [26 + i * 4, 16 + (i % 3) * 3], [24 + i * 4, 23 + (i % 3) * 3]); c.strokeStyle = '#e8604e'; c.lineWidth = 3.6; c.beginPath(); c.arc(41, 45, 5, -1.5, 1.6); c.stroke(); box(c, 18, 36, 23, 20, 4, '#e8604e', 1.1); oval(c, 29.5, 37, 11, 2.6, '#6b3422'); for (const x of [25, 31]) box(c, x, 33, 5.4, 4.6, 1.4, '#fffaf0', 0.5); heart(c, 29, 47, 4.6, '#ffe6d0'); for (const x of [25, 33]) bend(c, 2, 'rgba(255,240,226,.7)', x, 31, x + 4, 27, x, 22); });
  poster('film-train', '#4a3a2e', '#fff0c8', '#e8a06a', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#d9744a', '#f0a458', '#f8c880')); c.fillStyle = '#6f9a5a'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 40); c.quadraticCurveTo(14, 26, 28, 40); c.quadraticCurveTo(40, 30, W, 38); c.lineTo(W, H); c.fill(); flat(c, 0, 49, W, 3, '#7a4a34'); for (let i = 0; i < 8; i++) flat(c, i * 7, 51, 3, 5, '#7a4a34'); shape(c, '#ffffff', [4, 47], [4, 33], [20, 33], [20, 47]); shape(c, '#dfe6f2', [4, 33], [12, 27], [20, 33]); flat(c, 7, 36, 4, 5, '#7fb4e0'); flat(c, 13, 36, 4, 5, '#7fb4e0'); shape(c, '#ffffff', [23, 47], [23, 28], [33, 28], [33, 37], [46, 37], [46, 47]); shape(c, '#cfd8ea', [33, 37], [46, 37], [46, 47], [38, 47]); shape(c, '#e8604e', [21, 28], [28, 22], [35, 28]); flat(c, 26, 31, 5, 5, '#7fb4e0'); shape(c, '#e8604e', [39, 37], [44, 37], [45, 29], [38, 29]); for (const x of [8, 16, 27, 35, 43]) ball(c, x, 48, 3.4, 3.4, '#5a4a6a'); for (const [x, y, r] of [[39, 21, 4], [31, 15, 5], [19, 10, 6.4]]) ball(c, x, y, r, r * 0.8, '#ffffff', 0.4); });
  poster('film-winter', '#22365e', '#eaf4ff', '#8fb8ea', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#1b2c66', '#3f64a8', '#a8c8ee')); ball(c, 39, 11, 6.4, 6.4, '#fff4cc', 0.3); shape(c, '#33548f', [0, 40], [14, 18], [28, 40]); shape(c, '#eef6ff', [14, 18], [19, 26], [13, 24], [9, 26]); shape(c, '#2a4680', [22, 42], [38, 22], [W, 42]); c.fillStyle = '#eaf3ff'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 42); c.quadraticCurveTo(26, 34, W, 43); c.lineTo(W, H); c.fill(); flat(c, 17, 34, 20, 15, '#8a4a34'); shape(c, '#ffffff', [13, 35], [27, 23], [41, 35], [39, 38], [27, 28], [15, 38]); flat(c, 20, 38, 6, 6, '#ffd66a'); flat(c, 29, 38, 5.4, 11, '#5a2a24'); flat(c, 32, 23, 4, 7, '#6a3a30'); ball(c, 36, 19, 3, 2.6, '#dfe8f6', 0.4); for (const [x, y, s] of [[7, 50, 1], [45, 51, 1.1]]) for (let k = 0; k < 3; k++) shape(c, k === 2 ? '#cfe4f4' : '#2f6a58', [x - 6 * s + k * 1.6, y - k * 5], [x, y - 9 * s - k * 5], [x + 6 * s - k * 1.6, y - k * 5]); for (let i = 0; i < 16; i++) oval(c, (i * 19) % W, (i * 13) % 36, 1.2, 1.2, '#fff'); });
  poster('film-fireflies', '#1f3a3a', '#f4f0a0', '#7fc0a0', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#152a48', '#1f5058', '#2f6a4a')); for (let i = 0; i < 13; i++) leaf(c, i * 4.2, H, -1.57 + (rnd(i) - 0.5) * 0.7, 16 + rnd(i + 4) * 12, 4, i % 2 ? '#1f4a3a' : '#2f6a44'); halo(c, 25, 36, 26, '#f0f07a', 0.6); flat(c, 14, 22, 22, 30, 'rgba(206,240,226,.5)', 6); c.strokeStyle = '#e8fff4'; c.lineWidth = 2.2; c.beginPath(); c.roundRect(14, 22, 22, 30, 6); c.stroke(); flat(c, 15, 18, 20, 5, '#d9b070', 1.6); for (const [x, y, r] of [[20, 32, 2.4], [29, 29, 2.8], [25, 41, 3], [31, 44, 2.2], [19, 46, 2.2], [8, 14, 2.4], [40, 10, 2.8], [44, 30, 2.2], [6, 34, 2], [26, 8, 2.2]]) { halo(c, x, y, r * 3, '#f8f46a', 0.6); oval(c, x, y, r, r, '#fffcc0'); } });
  poster('film-garden', '#4a6a3a', '#fff6d8', '#ffc878', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#8fd0ea', '#dff2dc', '#cfe8a8')); flat(c, 0, 45, W, 20, '#7aa84f'); for (const [x, y, s] of [[10, 20, 8.4], [40, 14, 9]]) { bend(c, 2.8, DEEP, x, 54, x + 2, 36, x, y); leaf(c, x, 40, -0.5, 10, 5, LEAF); leaf(c, x, 44, -2.7, 10, 5, LEAF); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; oval(c, x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, s * 0.4, s * 0.24, k % 2 ? '#ffc53a' : '#f5a62a', a); } ball(c, x, y, s * 0.5, s * 0.5, '#7a4426'); } c.strokeStyle = '#c9402e'; c.lineWidth = 3; c.beginPath(); c.arc(25, 39, 8, 3.2, 6.1); c.stroke(); box(c, 16, 38, 18, 17, 3, '#e8604e', 1.1); line(c, 3.6, '#e8604e', [18, 50], [6, 40]); oval(c, 5, 39, 3, 3.6, '#c9402e', 0.7); for (let i = 0; i < 3; i++) oval(c, 3 + i * 3, 45 + i * 3.4, 1.3, 1.9, '#4a9ad0'); flower(c, 25, 47, 4.6, '#fff4e0', SUN); });
  poster('film-snail', '#7a3a2e', '#fff2c8', '#9fd07a', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#3f9fb0', '#6cc4c4', '#a8e0cc')); for (let i = 0; i < 9; i++) shape(c, i % 2 ? 'rgba(30,110,140,.35)' : 'rgba(255,255,255,.1)', [25, 32], [25 + Math.cos(i * 0.7) * 60, 32 + Math.sin(i * 0.7) * 60], [25 + Math.cos(i * 0.7 + 0.35) * 60, 32 + Math.sin(i * 0.7 + 0.35) * 60]); flat(c, 0, 48, W, 12, '#6f9f4f'); flat(c, 0, 48, W, 2.6, '#a8d07a'); flat(c, 0, 47, W, 3, '#3f6a34'); c.fillStyle = grad(c, 0, 24, 0, 50, '#fff0cc', '#f0bf8a', '#a8643e'); c.beginPath(); c.moveTo(1, 48); c.quadraticCurveTo(12, 38, 28, 40); c.quadraticCurveTo(35, 40, 35, 27); c.quadraticCurveTo(40, 19, 47, 26); c.quadraticCurveTo(49, 48, 38, 49); c.closePath(); c.fill(); for (const [x, y] of [[37, 11], [48, 12]]) { line(c, 2.6, '#c07a4a', [42, 25], [x, y]); ball(c, x, y, 3.2, 3.2, '#3a2a30', 0.6); } oval(c, 43, 28, 1.8, 2.2, INK); bend(c, 1.8, INK, 40, 34, 43, 37, 46, 33);
    ball(c, 19, 28, 14.4, 13.6, '#d8483a', 1); c.strokeStyle = '#ffe0a8'; c.lineWidth = 3.2; c.beginPath(); for (let a = 0; a < 10.4; a += 0.3) c.lineTo(19 + Math.cos(a) * a * 1.02, 28 + Math.sin(a) * a * 0.98); c.stroke(); shape(c, '#ffffff', [1, 9], [1, 21], [3, 21], [3, 9]); shape(c, INK, [3, 9], [14, 9], [14, 17], [3, 17]); for (const [x, y] of [[3, 9], [9, 9], [6, 13], [11, 13]]) flat(c, x, y, 3, 4, '#ffffff'); for (let i = 0; i < 3; i++) line(c, 2, '#ffffff', [0, 24 + i * 6], [4 - i, 24 + i * 6]); });
  poster('film-summer', '#1f5a7a', '#fff6e0', '#ffd06a', (c, W, H) => { flat(c, 0, 0, W, H, grad(c, 0, 0, 0, H * 0.6, '#ff9a6a', '#ffc87a', '#fff0b4')); ball(c, 34, 22, 11, 11, '#fffbe0', 0.2); halo(c, 34, 22, 24, '#fff2b0', 0.6); flat(c, 0, 31, W, 14, grad(c, 0, 31, 0, 45, '#3fa8c0', '#7fd8d8')); for (let i = 0; i < 5; i++) line(c, 1.6, '#fff4c8', [26 + (i * 5) % 9, 33 + i * 2.4], [38 + (i * 7) % 8, 33 + i * 2.4]); flat(c, 0, 44, W, 20, '#f3d79a'); bend(c, 2.2, '#ffffff', 0, 45, 25, 42, W, 46); line(c, 2.4, '#fff8ea', [16, 24], [19, 54]); c.save(); c.translate(16, 24); c.rotate(-0.12); for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 5; c.fillStyle = i % 2 ? '#fff6e6' : '#e8504e'; c.beginPath(); c.moveTo(0, 6); c.lineTo(Math.cos(a) * 15, 6 + Math.sin(a) * 13); c.lineTo(Math.cos(a + 0.63) * 15, 6 + Math.sin(a + 0.63) * 13); c.fill(); } c.restore(); box(c, 21, 51, 19, 4.4, 2, '#5fb4c8', 1); ball(c, 42, 51, 4, 4, '#ffffff', 0.7); shape(c, '#e8504e', [42, 47], [45, 49], [42, 51]); });

  /* ---------- The television ---------- */

  A.define('tv-flat', (c, w, h, o) => {
    box(c, 0, 0, w, 87, 4, '#6a6878', 1.1); flat(c, 2, 1, w - 8, 2.2, '#b4b0c2', 1); flat(c, 3.4, 3.6, w - 6.8, 81, '#16141c', 2); glass(c, 'tv-flat', o); box(c, 36, 86, 80, 8, 3, '#4a4756', 1.2); for (let i = 0; i < 9; i++) flat(c, 44 + i * 7.4, 88.6, 4, 2.6, '#2a2834', 1); oval(c, w / 2, 85.4, 1.8, 1.2, o.on ? '#8ff0b0' : '#e8604e');
  });
  A.define('tv-console', (c, w, h, o) => {
    const W = '#a5683c'; for (const [x, d] of [[18, -6], [w - 18, 6]]) { line(c, 6, tone(W, x < 50 ? -0.2 : -0.4), [x, 88], [x + d, h - 2]); box(c, x + d - 3, h - 5, 6, 5, 1, BRASS, 1.2); } box(c, 2, 12, w - 4, 80, 5, W, 1.15); boards(c, 0, 4, w, 10, 3, W, true); flat(c, 0, 4, w, 3, tone(W, 0.6)); flat(c, 0, 12, w, 2.4, tone(W, -0.5));
    box(c, 9, 15, 90, 69, 12, '#3a2c30', 0.8); c.strokeStyle = tone(BRASS, 0.1); c.lineWidth = 2.4; c.beginPath(); c.roundRect(12, 17.4, 84, 63.6, 11); c.stroke(); glass(c, 'tv-console', o);
    // Speaker cloth, two big knobs, a row of keys
    clip(c, 106, 18, 39, 40, 4, () => { flat(c, 106, 18, 39, 40, '#d9b98a'); for (let i = 0; i < 8; i++) { flat(c, 106 + i * 5.2, 18, 2, 40, '#a8804e'); flat(c, 106, 18 + i * 5.4, 39, 1.4, '#f0d8ac'); } flat(c, 106, 18, 39, 3.4, 'rgba(60,24,20,.45)'); }); for (const x of [116, 135]) { ball(c, x, 69, 7.6, 7.4, BRASS, 1.2); ball(c, x, 69, 4.4, 4.4, '#f8ecd4', 0.8); line(c, 2, INK, [x, 69], [x + (x < 120 ? -2 : 3), 65.4]); } for (let i = 0; i < 5; i++) box(c, 107 + i * 7.8, 80, 5.8, 5, 1.4, i === 2 ? RED : CREAM, 1); shine(c, 8, 87, 100, W, 0.35);
  });
  A.define('tv-portable', (c, w, h, o) => {
    const P = '#ef7a5e'; for (const [x, y] of [[8, 2], [50, 0]]) { line(c, 2.6, '#b8c2cc', [28, 18], [x, y + 2]); ball(c, x, y + 2.6, 2.6, 2.6, '#f4f8fa'); } ball(c, 28, 17, 6, 4.4, '#4a4454', 1.1); for (const x of [10, 48]) box(c, x, 58, 9, 6, 2, '#4a4454', 1.1);
    c.fillStyle = grad(c, 2, 16, 52, 62, tone(P, 0.5), P, tone(P, -0.42)); c.beginPath(); c.roundRect(1, 17, 62, 43, 11); c.fill(); bend(c, 2.6, '#ffe6da', 7, 26, 8, 20.6, 16, 20); box(c, 4.4, 21.4, 42, 36, 8, '#f6ead6', 0.8); flat(c, 6.4, 23.4, 38.2, 32.2, '#2a2430', 6); glass(c, 'tv-portable', o); for (const y of [29, 40]) { ball(c, 54.6, y, 4.4, 4.4, '#f8ecd4', 1.1); line(c, 1.6, INK, [54.6, y], [56.4, y - 2.6]); } for (let i = 0; i < 3; i++) flat(c, 50.6, 47.4 + i * 3, 8, 1.8, tone(P, -0.5), 1);
  });
  A.define('stand-tv', (c, w, h) => {
    const W = '#9a6040'; for (const [x, d] of [[22, -5], [w - 22, 5]]) line(c, 6, tone(W, -0.35), [x, 42], [x + d, h - 2]); box(c, 2, 5, w - 4, 38, 5, W, 1.15); flat(c, 66, 12, 56, 26, '#3a2228', 2); for (const x of [8, 126]) { door(c, x, 12, 54, 26, W, 0); for (let i = 1; i < 6; i++) flat(c, x + i * 9, 13, 2, 24, tone(W, -0.42)); } knob(c, 57, 25, BRASS, 3); knob(c, 131, 25, BRASS, 3);
    for (let i = 0; i < 5; i++) box(c, 70 + i * 5.4, 20 - (i % 2) * 3, 4.8, 18 + (i % 2) * 3, 1, [RED, SEA, SUN, GREEN, CREAM][i], 1); box(c, 99, 28, 20, 10, 2.4, '#d8d4e0', 1.1); flat(c, 102, 31, 9, 3, '#4a4658', 1); oval(c, 115, 33, 1.8, 1.8, '#7ff0a0'); bend(c, 2.4, '#4a4658', 100, 28, 104, 21, 110, 24); box(c, 107, 21, 11, 6, 3, '#e88a9a', 1);
    box(c, 0, 3, w, 8, 3, tone(W, 0.1), 1.2); shine(c, 6, 3.6, w - 40, W, 0.65);
  });
  A.define('stand-cane', (c, w, h) => {
    const P = '#e6c48e'; for (const x of [14, w - 20]) { box(c, x, 46, 6, 12, 2, tone(P, x < 50 ? -0.15 : -0.35), 1.1); } box(c, 2, 5, w - 4, 43, 5, P, 1); for (let k = 0; k < 3; k++) { const x = 8 + k * 54.6; flat(c, x - 1.4, 12, 53.4, 32, tone(P, -0.55), 4); box(c, x, 13, 50.6, 29.4, 3, P, 1); clip(c, x + 5, 17, 40.6, 21.4, 2, () => { flat(c, x, 13, 52, 30, '#fbeac6'); for (let i = -3; i < 5; i++) { line(c, 3, '#a8703c', [x + 3 + i * 12, 14], [x + 29 + i * 12, 40]); line(c, 3, '#bd8448', [x + 29 + i * 12, 14], [x + 3 + i * 12, 40]); } flat(c, x + 5, 17, 41, 3, 'rgba(90,44,26,.4)'); }); box(c, x + 20, 40, 11, 4, 2, BRASS, 1.2); }
    box(c, 0, 3, w, 8, 3, '#fbf4e6', 1); flat(c, 2, 9.6, w - 4, 2.4, tone(P, -0.4), 1);
  });
  A.define('speaker-tower', (c, w, h) => {
    const W = '#94583a'; box(c, 4, h - 6, w - 8, 6, 2, tone(DARK, -0.1)); box(c, 1, 3, w - 2, h - 8, 4, W, 1.2); shine(c, 4, 3.6, w - 12, W, 0.6); flat(c, 6, 10, w - 12, h - 20, '#3a2a34', 4); const cone = (y, r) => { ball(c, 22, y, r, r, '#d9b06a', 1.1); oval(c, 22, y, r * 0.82, r * 0.82, '#241a26'); ball(c, 22, y, r * 0.7, r * 0.7, '#e6d6bc', 1); ball(c, 22, y, r * 0.3, r * 0.3, '#5a3a34', 1.1); }; cone(22, 8.4); cone(46, 12.6); cone(75, 14.4); box(c, 15, 91, 14, 4, 1.6, BRASS, 1.2);
  });
  A.define('caddy-remote', (c, w, h) => {
    const remote = (x, y, a, col, H) => { c.save(); c.translate(x, y); c.rotate(a); box(c, -5, 0, 10, H, 3, col, 1.2); oval(c, 0, 4.4, 2, 2, '#ff6a6a'); for (let i = 0; i < 6; i++) oval(c, -2.2 + (i % 2) * 4.4, 9.4 + (i >> 1) * 4.2, 1.5, 1.4, i === 3 ? SUN : '#f4f0f8'); c.restore(); }; remote(13, 3, -0.12, '#4a4658', 32); remote(26, 0, 0.04, '#e4e0ea', 32); remote(37, 6, 0.16, '#5f8fb8', 28);
    const F = '#e08a6a'; shape(c, grad(c, 2, 20, 42, 42, tone(F, 0.35), F, tone(F, -0.42)), [2, 22], [44, 22], [41, 41], [5, 41]); box(c, 0, 19, 46, 6, 3, tone(F, 0.2), 1.1); c.setLineDash([3, 2.6]); line(c, 1.8, '#fff0dc', [6, 29], [40, 29]); c.setLineDash([]); heart(c, 23, 35, 4.8, '#fff0dc');
  });
  A.define('antenna-bunny', (c, w, h) => {
    const M = '#cfd6de'; for (const s of [-1, 1]) { c.strokeStyle = tone(M, s < 0 ? 0.1 : -0.25); c.lineWidth = 3.2; c.beginPath(); c.moveTo(23 + s * 4, 34); c.bezierCurveTo(23 + s * 9, 20, 23 + s * 24, 2, 23 + s * 16, 2); c.bezierCurveTo(23 + s * 9, 2, 23 + s * 4, 20, 23 + s * 4, 34); c.stroke(); line(c, 2, '#ffb0c0', [23 + s * 7, 24], [23 + s * 13, 9]); }
    const B = '#f4ece2'; ball(c, 23, 51, 17, 7, tone(B, -0.08), 0.9); ball(c, 23, 40, 14, 12, B, 0.9); for (const x of [17.6, 28.4]) { oval(c, x, 38, 2.2, 2.7, INK); oval(c, x - 0.7, 37, 0.8, 0.9, '#fff'); } for (const x of [13, 33]) oval(c, x, 43, 3, 2, '#ffb8c4'); shape(c, '#e8708a', [21, 41.4], [25, 41.4], [23, 44]); bend(c, 1.4, INK, 19.6, 46, 23, 48.6, 26.4, 46); box(c, 6, 53, 34, 5, 2.4, '#6fa8a0', 1.15);
  });
  A.define('blender', (c, w, h) => {
    const P = '#e2607e'; shape(c, grad(c, 2, 42, 32, 62, tone(P, 0.4), P, tone(P, -0.42)), [8, 42], [26, 42], [31, 60], [3, 60]); knob(c, 17, 52, '#fff0ea', 3.8); c.fillStyle = 'rgba(214,236,244,.62)'; c.beginPath(); c.moveTo(4, 9); c.lineTo(29, 9); c.lineTo(25, 42); c.lineTo(9, 42); c.closePath(); c.fill();
    c.fillStyle = grad(c, 6, 20, 27, 42, '#ffd0dc', '#f58fae', '#c85a80'); c.beginPath(); c.moveTo(5.6, 21); c.quadraticCurveTo(17, 18, 27.6, 21); c.lineTo(25, 41); c.lineTo(9, 41); c.closePath(); c.fill(); for (const [x, y] of [[13, 26], [20, 31], [15, 36]]) oval(c, x, y, 2, 2, '#fff2f4'); bend(c, 3, '#e6f2f6', 28, 14, 35, 24, 26, 34); line(c, 2.2, '#ffffff', [8, 13], [11, 37]); box(c, 2, 5, 29, 6, 2.4, tone(P, -0.1), 1.1); box(c, 11, 0, 11, 6, 2.4, P, 1.1);
  });
  A.define('pizza-stone', (c, w, h) => {
    box(c, 40, 0, 9, 30, 4, PINE, 1.1); c.fillStyle = grad(c, 18, 14, 60, 50, tone(PINE, 0.35), PINE, tone(PINE, -0.35)); c.beginPath(); c.roundRect(27, 20, 35, 31, 9); c.fill(); for (const x of [36, 45, 54]) line(c, 1.4, tone(PINE, -0.3), [x, 24], [x, 48]);
    ball(c, 25, 27, 25, 25, '#c9a184', 1); oval(c, 25, 27, 20.6, 20.6, '#e8c9ac'); oval(c, 25, 27, 17, 17, '#d64a34'); oval(c, 25, 27, 15.4, 15.4, '#ffd96e'); for (const [x, y] of [[19, 20], [31, 22], [25, 31], [16, 31], [33, 34]]) oval(c, x, y, 3, 3, '#c8362a'); for (const [x, y] of [[25, 21], [20, 26], [30, 28]]) oval(c, x, y, 2, 1.4, LEAF);
  });
  A.define('sushi-mat', (c, w, h) => {
    box(c, 0, 18, 60, 6, 2, WALNUT, 1.1); c.fillStyle = '#a8bf66'; c.beginPath(); c.roundRect(3, 9, 40, 10, 4); c.fill(); for (let i = 0; i < 10; i++) line(c, 1.5, i % 2 ? '#d3e29a' : '#86a048', [6 + i * 4, 10], [6 + i * 4, 18]); for (const y of [12, 16]) line(c, 1, '#fff6d8', [3, y], [43, y]);
    for (const [x, y] of [[9, 5], [20, 5], [31, 5]]) { ball(c, x, y + 1, 5.4, 5, '#1f3a2e', 0.8); oval(c, x, y - 0.4, 4, 3, '#ffffff'); oval(c, x, y - 0.4, 1.8, 1.4, '#ff8a5c'); } oval(c, 51, 15, 7, 3.4, SKY); oval(c, 51, 14.4, 5, 2.2, '#3a1a14'); line(c, 1.8, '#e6b377', [38, 21], [58, 4]); line(c, 1.8, '#c98d52', [42, 21], [60, 7]);
  });
})(window);
