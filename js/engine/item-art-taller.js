/* ========================================
   ENGINE / ITEM ART for js/data/items-taller.js: the study, the workshop, the
   music room, hallway, attic and cellar, the animals, the walls, small gifts.
   How drawings work and what the brushes do: top of js/engine/item-art.js
   ======================================== */

(function (root) {
  const WOL = root.WOL, A = WOL.ItemArt, { Noise } = WOL, { tone, fade, grad, round, box, flat, ball, oval, shape, line, bend, heart, star, leaf, flower, halo, flame, legs, frame, pot, lampshade } = A.brush;
  const WOOD = '#a56a40', OAK = '#c48a55', DARK = '#6d4029', NUT = '#7d4b33', PALE = '#dfc096', WHITE = '#f3eadb', CREAM = '#f2e2c6', PAPER = '#fff6e4', ROSE = '#e0909a', BERRY = '#b83a58', MOSS = '#7f9a55', PINE = '#3f7048', LEAF = '#5fa052', BLUE = '#7f9fc4', NAVY = '#3d5480', GOLD = '#f0c060', BRASS = '#d9a04a', CLAY = '#c9704a', IRON = '#5b5563', INK = '#3a2430', SAGE = '#9db592', LILAC = '#a08cc0';
  const SPINES = [BERRY, BLUE, '#e4b45c', MOSS, CREAM, '#8d6aa8', CLAY, NAVY, ROSE, '#5f9a94'];

  /* ---------- Things that many pieces share ---------- */

  // A row of books that stands on y, from x0 to x1
  function books(c, x0, x1, y, high, seed, cols) {
    const R = Noise.rng(seed); cols = cols || SPINES; let x = x0;
    while (x < x1 - 4) {
      const w = Math.min(x1 - x, 5 + R() * 4), h = high * (0.7 + R() * 0.3), col = cols[R() * cols.length | 0];
      if (R() < 0.13 && x > x0 + 8 && x < x1 - 16) { c.save(); c.translate(x + 7, y); c.rotate(0.24); box(c, -4, -h, w, h, 1, col, 0.8); c.restore(); x += w + 8; continue; }
      box(c, x, y - h, w, h, 1, col, 0.8); flat(c, x + 1, y - h + 4, w - 2, 2.6, tone(col, 0.5)); x += w + 0.6;
    }
  }
  // Books that lie on each other, the lowest on y
  function pile(c, x, y, ...list) { for (const [w, col, dx] of list) { y -= 6; box(c, x - w / 2 + (dx || 0), y, w, 6, 1.5, col, 1); flat(c, x + w / 2 + (dx || 0) - 5, y + 1.4, 4, 3.2, PAPER, 1); } return y; }
  const grain = (c, x, y, w, col, ...ys) => { for (const [i, q] of ys.entries()) bend(c, 1.6, tone(col, -0.2), x + 3 + i * 4, y + q, x + w * 0.5, y + q + 2.4 - i, x + w - 5 - i * 3, y + q); };
  const nail = (c, x, y, r) => ball(c, x, y, r || 2.2, r || 2.2, BRASS, 1.2);
  // A drawer or a door: the dark gap around it, the front, the knob
  function drawer(c, x, y, w, h, col, knob) { flat(c, x, y, w, h, tone(col, -0.5), 2); box(c, x + 1.6, y + 1.6, w - 3.2, h - 3.2, 2, tone(col, 0.1), 0.9); if (knob !== 0) ball(c, x + w / 2, y + h / 2, 2.8, 2.8, knob || BRASS, 1.2); }
  // What is painted in the frames: every picture draws into its own w x h
  const PIC = {
    lighthouse(c, w, h) { flat(c, 0, 0, w, h, grad(c, 0, 0, 0, h * 0.7, '#8fb7d8', '#f7d6b8')); ball(c, w * 0.2, h * 0.26, h * 0.09, h * 0.09, '#fff2c0', 0.2); flat(c, 0, h * 0.66, w, h * 0.34, grad(c, 0, h * 0.66, 0, h, '#4f8fae', '#2f6488')); for (let i = 0; i < 4; i++) line(c, h * 0.025, 'rgba(240,250,255,.7)', [w * (0.06 + i * 0.14), h * (0.76 + (i % 2) * 0.1)], [w * (0.18 + i * 0.14), h * (0.76 + (i % 2) * 0.1)]); c.fillStyle = '#6f8f5a'; c.beginPath(); c.ellipse(w * 0.8, h * 0.8, w * 0.36, h * 0.2, 0, 0, 7); c.fill(); shape(c, grad(c, w * 0.62, 0, w * 0.86, 0, '#fffaf0', '#cfc4c0'), [w * 0.55, h * 0.7], [w * 0.61, h * 0.3], [w * 0.83, h * 0.3], [w * 0.89, h * 0.7]); for (const [y, q] of [[0.36, 0.235], [0.54, 0.29]]) flat(c, w * (0.72 - q / 2), h * y, w * q, h * 0.085, '#d9564e'); flat(c, w * 0.63, h * 0.19, w * 0.18, h * 0.12, '#ffe28a'); halo(c, w * 0.72, h * 0.25, h * 0.2, '#ffe9a8', 0.6); shape(c, '#c8443e', [w * 0.57, h * 0.2], [w * 0.72, h * 0.07], [w * 0.87, h * 0.2]); },
    field(c, w, h) { flat(c, 0, 0, w, h * 0.5, grad(c, 0, 0, 0, h * 0.5, '#7fb2dc', '#dbeaf0')); oval(c, w * 0.7, h * 0.2, w * 0.14, h * 0.07, '#fff'); oval(c, w * 0.6, h * 0.23, w * 0.1, h * 0.05, '#fff'); flat(c, 0, h * 0.44, w, h, grad(c, 0, h * 0.44, 0, h, '#a9bf62', '#6f9446')); for (let r = 0; r < 4; r++) { const n = 7 - r, s = h * (0.035 + r * 0.03); for (let i = 0; i < n; i++) { const x = w * ((i + 0.5 + (r % 2) * 0.35) / n), y = h * (0.5 + r * 0.13); oval(c, x, y, s * 1.2, s, '#f6bf3c'); oval(c, x, y, s * 0.5, s * 0.45, '#7a4a28'); } } },
    birds(c, w, h) { flat(c, 0, 0, w, h, grad(c, 0, 0, w, h, '#fbf0da', '#f1d9c4')); bend(c, h * 0.07, '#7a5038', 0, h * 0.84, w * 0.5, h * 0.76, w, h * 0.86); for (const [x, y, a] of [[0.03, 0.8, -1.3], [0.5, 0.78, -1.9], [0.52, 0.78, -1.1], [0.96, 0.82, -1.9]]) leaf(c, w * x, h * y, a, h * 0.2, h * 0.07, '#7f9f5c');
      for (const [x, d, col] of [[0.27, 1, '#4f86c0'], [0.73, -1, '#d9606c']]) { const s = h * 0.19, X = w * x, Y = h * 0.58; shape(c, tone(col, -0.35), [X - d * s * 0.6, Y - s * 0.3], [X - d * s * 1.5, Y + s * 0.8], [X - d * s * 0.9, Y + s * 1.1], [X, Y + s * 0.6]); ball(c, X, Y, s * 1.05, s, col, 0.8); oval(c, X + d * s * 0.35, Y + s * 0.3, s * 0.6, s * 0.55, '#fbe6cc'); ball(c, X + d * s * 0.5, Y - s, s * 0.8, s * 0.76, tone(col, 0.1), 0.6); shape(c, '#f0a83c', [X + d * s * 1.2, Y - s * 1.25], [X + d * s * 1.85, Y - s * 0.95], [X + d * s * 1.2, Y - s * 0.7]); oval(c, X + d * s * 0.7, Y - s * 1.1, s * 0.2, s * 0.22, INK); } heart(c, w * 0.5, h * 0.2, h * 0.1, '#d8405a'); },
    pears(c, w, h) { flat(c, 0, 0, w, h, grad(c, 0, 0, w, h, '#6f8f94', '#46626e')); flat(c, 0, h * 0.66, w, h, grad(c, 0, h * 0.66, 0, h, '#e8c092', '#b98658')); for (const [x, col, t] of [[0.29, '#d3c656', -0.12], [0.6, '#e39c44', 0.16]]) { oval(c, w * x + w * 0.05, h * 0.86, w * 0.2, h * 0.06, 'rgba(60,30,30,.4)'); c.save(); c.translate(w * x, h * 0.64); c.rotate(t); ball(c, 0, 0, w * 0.17, h * 0.23, col, 1.1); ball(c, -w * 0.01, -h * 0.24, w * 0.095, h * 0.16, tone(col, 0.14), 0.8); line(c, h * 0.045, '#4a2c20', [0, -h * 0.38], [w * 0.03, -h * 0.5]); leaf(c, w * 0.02, -h * 0.42, -0.3, w * 0.15, h * 0.06, '#8fb05c'); c.restore(); } ball(c, w * 0.86, h * 0.78, w * 0.085, h * 0.1, '#c8424c', 1.1); },
    waves(c, w, h) { flat(c, 0, 0, w, h, '#f6e7cf'); ball(c, w * 0.66, h * 0.3, h * 0.17, h * 0.17, '#e98a62', 0.4); ['#8fb8c4', '#5f96ac', '#3f6f8e'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= 20; x++) c.lineTo(w * x / 20, h * (0.52 + i * 0.15) - h * 0.07 * Math.sin(x * 0.62 + i * 1.9)); c.lineTo(w, h); c.fill(); }); },
    shapes(c, w, h) { flat(c, 0, 0, w, h, '#f5e9d8'); oval(c, w * 0.36, h * 0.36, w * 0.24, w * 0.24, '#d98a6a'); c.fillStyle = '#7f9f8c'; c.beginPath(); c.arc(w * 0.62, h * 0.72, w * 0.27, Math.PI, 0); c.fill(); flat(c, w * 0.12, h * 0.72, w * 0.78, h * 0.045, INK); oval(c, w * 0.74, h * 0.3, w * 0.09, w * 0.09, '#e4b45c'); }
  };

  /* ---------- The study ---------- */

  // The chair at a desk. bare: somebody sits on it and brings it along
  function deskChair(c, h, wood, seat, slats) {
    box(c, 66, 25, 44, 27, 7, wood, 1.1); if (slats) for (const x of [75, 88, 101]) flat(c, x - 3, 31, 6, 17, tone(wood, -0.45), 2); else { box(c, 70, 29, 36, 19, 5, seat, 1); for (const x of [80, 88, 96]) oval(c, x, 38, 1.6, 1.6, tone(seat, -0.5)); }
    box(c, 65, 52, 46, 8, 3.5, seat, 1); for (const x of [70, 106]) line(c, 4.4, tone(wood, -0.25), [x, 60], [x, h - 1]); line(c, 3, tone(wood, -0.15), [71, 69], [105, 69]);
  }
  A.define('desk-walnut', (c, w, h, o) => {
    flat(c, 44, 14, 74, 27, tone(NUT, -0.5)); box(c, 46, 14, 70, 9, 2, tone(NUT, -0.12));
    for (const [x, q] of [[4, 40], [114, 30]]) { box(c, x, 13, q, h - 18, 3, tone(NUT, 0.02), 1.1); for (const y of [17, 35, 53]) drawer(c, x + 3, y, q - 6, 16, NUT); for (const f of [x + 5, x + q - 5]) ball(c, f, h - 3, 4, 3.4, tone(NUT, -0.3)); }
    if (!o || !o.bare) deskChair(c, h, tone(NUT, 0.08), '#4f7a5e');
    box(c, 0, 5, w, 9, 3, tone(NUT, 0.14), 1.3); flat(c, 8, 4, w - 16, 3.4, '#4f7a5e', 1); flat(c, 4, 9, w - 8, 1.8, tone(BRASS, -0.05));
    flat(c, 50, 1.6, 26, 3.4, PAPER, 1); flat(c, 53, 0.4, 25, 2, tone(PAPER, -0.12), 1); line(c, 2, BERRY, [82, 3], [95, 1.4]);
  });
  A.define('desk-nordic', (c, w, h, o) => {
    for (const x of [22, 126]) { line(c, 5.4, tone(PALE, -0.26), [x + 3, 14], [x + 9, h - 2]); line(c, 5.4, tone(PALE, 0.06), [x - 2, 14], [x - 10, h - 1]); line(c, 4, tone(PALE, -0.12), [x - 7, 56], [x + 7, 56]); }
    box(c, 36, 13, 70, 13, 3, WHITE, 1); for (const x of [38, 72]) drawer(c, x, 14, 32, 11, WHITE, '#8fb0c0');
    if (!o || !o.bare) deskChair(c, h, tone(PALE, 0.04), '#7fa3b8', true);
    box(c, 0, 5, w, 8.5, 3, PALE, 1.1); flat(c, 5, 5, w - 14, 3, tone(PALE, 0.42), 2);
    flat(c, 50, 2.4, 28, 3, PAPER, 1); line(c, 2, '#e8a84a', [84, 4], [97, 2.4]);
  });
  A.define('chair-swivel', (c, w, h) => {
    const L = '#8a4a34', d = tone(L, -0.55); line(c, 6, IRON, [30, 68], [30, 88]); for (const [x, y] of [[6, 95], [54, 95], [18, 98], [42, 98]]) { line(c, 4.6, tone(IRON, x < 30 ? 0.2 : -0.1), [30, 86], [x, y - 3]); ball(c, x, y, 3.6, 3.4, '#38323c'); }
    c.fillStyle = grad(c, 6, 0, 54, 60, tone(L, 0.4), L, tone(L, -0.35)); c.beginPath(); c.moveTo(8, 52); c.bezierCurveTo(4, 22, 8, 2, 30, 2); c.bezierCurveTo(52, 2, 56, 22, 52, 52); c.closePath(); c.fill();
    for (const [x, y] of [[20, 14], [40, 14], [30, 25], [20, 36], [40, 36]]) oval(c, x, y, 2.3, 2.1, d); for (const [a, b] of [[[20, 14], [30, 25]], [[40, 14], [30, 25]], [[30, 25], [20, 36]], [[30, 25], [40, 36]]]) line(c, 1.3, tone(L, -0.3), a, b);
    flat(c, 8, 48, 44, 5, d, 2); box(c, 5, 51, 50, 15, 7, tone(L, 0.16), 1); line(c, 1.6, tone(L, 0.5), [11, 55], [46, 55]);
    for (const x of [1, 50]) { line(c, 4, tone(WOOD, -0.2), [x + 4.5, 44], [x + 5, 58]); box(c, x, 39, 9, 7, 3, tone(WOOD, x < 9 ? 0.2 : 0)); } for (let i = 0; i < 6; i++) nail(c, 12 + i * 7.2, 64.5, 1.3);
  });
  A.define('chair-bent', (c, w, h) => {
    const b = '#9c5f3a'; for (const [x, X] of [[12, 9], [36, 39]]) line(c, 4, tone(b, -0.35), [x, 48], [X, h - 5]);
    c.strokeStyle = grad(c, 4, 0, 44, 40, tone(b, 0.4), b, tone(b, -0.3)); c.lineWidth = 4.6; c.beginPath(); c.moveTo(8, 48); c.bezierCurveTo(2, -10, 46, -10, 40, 48); c.stroke(); c.lineWidth = 3; c.strokeStyle = tone(b, -0.05); c.beginPath(); c.moveTo(16, 48); c.bezierCurveTo(12, 8, 36, 8, 32, 48); c.stroke();
    oval(c, 24, 49.5, 22, 6, tone(b, -0.4)); oval(c, 24, 47.5, 22, 5.6, tone(b, 0.12)); oval(c, 24, 47, 17, 3.8, '#e8c894'); for (const x of [14, 20, 26, 32]) line(c, 1.1, '#b98f58', [x, 44.6], [x + 3, 49.6]);
    line(c, 4.6, b, [8, 51], [4, h - 1]); line(c, 4.6, tone(b, -0.2), [40, 51], [44, h - 1]); c.strokeStyle = tone(b, -0.1); c.lineWidth = 2.8; c.beginPath(); c.ellipse(24, 72, 16.5, 3.6, 0, 0, 7); c.stroke();
  });
  A.define('bookcase-tree', (c, w, h) => {
    const g = '#7fa562', b = '#8f5d3c'; shape(c, grad(c, 46, 0, 72, 0, tone(b, 0.25), b, tone(b, -0.35)), [51, 20], [65, 20], [67, 150], [76, h - 1], [40, h - 1], [49, 150]);
    for (const [x, y, r] of [[58, 26, 26], [30, 52, 27], [86, 52, 27], [22, 92, 21], [94, 92, 21], [58, 70, 34], [40, 116, 22], [78, 116, 22]]) ball(c, x, y, r, r, g, 0.75);
    const R = Noise.rng(5); for (let i = 0; i < 34; i++) { const a = R() * 6.28, q = 0.72 + R() * 0.26; leaf(c, 58 + Math.cos(a) * 50 * q, 70 + Math.sin(a) * 64 * q, a + R() - 0.5, 9, 3.6, i % 3 ? tone(g, 0.12) : '#a9c578'); }
    [[24, 38, 92], [10, 76, 106], [18, 114, 98]].forEach(([x0, y, x1], i) => { flat(c, x0 + 3, y - 25, x1 - x0 - 6, 25, tone('#4a5f3a', -0.1), 5); books(c, x0 + 5, i === 1 ? 62 : i ? 74 : x1 - 6, y, 23, 21 + i * 4); if (i === 1) { heart(c, 74, y - 9, 8, '#e8708a'); ball(c, 93, y - 6, 6, 6, GOLD); } if (i === 2) { pot(c, 85, y - 13, 7, 5, 13, CLAY); for (const a of [-2.3, -1.57, -0.8]) leaf(c, 85, y - 11, a, 12, 4, '#b8d878'); } box(c, x0, y, x1 - x0, 6, 3, tone(b, 0.24), 1.1); });
    box(c, 34, 150, 48, 5.5, 2.6, tone(b, 0.2), 1.1); books(c, 37, 80, 150, 20, 77); for (const [x, y] of [[36, 16], [96, 66], [16, 62]]) ball(c, x, y, 3.8, 3.8, '#e0555a'); flower(c, 82, 20, 6, '#fff2e4', GOLD);
    shape(c, tone(b, -0.1), [44, 176], [30, h - 1], [48, h - 1]); shape(c, tone(b, -0.35), [70, 174], [88, h - 1], [68, h - 1]);
  });
  A.define('bookcase-white', (c, w, h) => {
    box(c, 2, 4, 100, h - 6, 3, WHITE, 0.8); const back = '#9fb6bd';
    [[13, 33], [52, 33], [91, 33]].forEach(([y, q], i) => { flat(c, 8, y, 88, q, grad(c, 0, y, 0, y + q, tone(back, -0.36), tone(back, -0.08)), 1); box(c, 5, y + q, 94, 5, 1, tone(WHITE, 0.2), 0.7); });
    books(c, 11, 58, 46, 28, 31, ['#7fa3b8', CREAM, '#c98a70', SAGE, '#5f7f95', '#e2bd7a']); pot(c, 77, 32, 9, 7, 14, '#c98a70'); for (const [a, q] of [[-2.7, 16], [-2, 18], [-1.4, 19], [-0.7, 17], [-0.2, 14]]) leaf(c, 77, 33, a, q, 5, '#7fa562');
    // A small boat, and a clock that nobody winds
    shape(c, '#a56a40', [14, 76], [44, 76], [38, 85], [20, 85]); line(c, 2, '#7d4b33', [29, 57], [29, 76]); shape(c, PAPER, [31, 57], [31, 74], [43, 74]); shape(c, '#e8a08a', [27, 60], [27, 74], [17, 74]); books(c, 54, 92, 85, 26, 43, ['#c98a70', '#5f7f95', CREAM, '#e2bd7a']);
    for (const x of [11, 54]) { box(c, x, 100, 38, 24, 4, '#d3a66c', 1); for (let i = 0; i < 4; i++) line(c, 1.8, tone('#d3a66c', -0.3), [x + 3, 105 + i * 5], [x + 35, 105 + i * 5]); flat(c, x + 13, 104, 12, 5, tone('#d3a66c', -0.55), 2); }
    for (const [x, k] of [[7, 46], [53, 90]]) { drawer(c, x, 133, 44, 48, WHITE, 0); flat(c, x + 7, 140, 30, 34, tone(WHITE, -0.13), 2); box(c, x + 9, 142, 26, 30, 2, tone(WHITE, 0.1), 0.6); ball(c, k, 157, 2.6, 2.6, '#7f9aa8'); } box(c, 0, 2, w, 8, 3, PALE, 1);
  });
  A.define('wall-books', (c, w, h) => {
    for (const x of [18, 92]) { bend(c, 3.6, IRON, x, h - 1, x, 40, x - (x < 50 ? -11 : 11), 38); } books(c, 6, 64, 34, 30, 12); c.save(); c.translate(72, 34); c.rotate(0.3); box(c, -5, -26, 7, 26, 1, '#5f9a94', 0.8); c.restore();
    pot(c, 93, 21, 9, 7, 13, WHITE); for (const [a, q] of [[-2.8, 13], [-2.1, 17], [-1.5, 19], [-0.9, 17], [-0.3, 13]]) leaf(c, 93, 23, a, q, 5, LEAF); box(c, 0, 34, w, 6.5, 2, OAK, 1.1); flat(c, 3, 34, w - 10, 2, tone(OAK, 0.42), 1);
  });
  A.define('globe-floor', (c, w, h) => {
    for (const [x0, x1, k] of [[14, 6, -0.3], [48, 56, -0.4], [18, 12, 0.05], [44, 50, -0.12]]) { line(c, 4.6, tone(NUT, k), [x0, 40], [x1, h - 2]); } line(c, 3.4, tone(NUT, 0.1), [13, 72], [49, 72]); ball(c, 31, 72, 4.4, 4, BRASS);
    const S = '#6fa3a8'; ball(c, 31, 29, 25, 25, S); for (const p of [[[14, 16], [26, 10], [33, 17], [27, 27], [19, 27]], [[36, 24], [48, 20], [52, 30], [45, 41], [38, 36]], [[22, 36], [30, 34], [31, 46], [25, 50]]]) shape(c, '#dcc07e', ...p); c.strokeStyle = 'rgba(255,248,224,.35)'; c.lineWidth = 1.4; for (const q of [8, 17]) { c.beginPath(); c.ellipse(31, 29, q, 25, 0, 0, 7); c.stroke(); } oval(c, 21, 16, 7, 5, 'rgba(255,255,255,.4)');
    c.strokeStyle = BRASS; c.lineWidth = 3; c.beginPath(); c.arc(31, 29, 27.6, -1.9, 1.3); c.stroke(); ball(c, 22, 3, 2.6, 2.6, BRASS);
    c.fillStyle = grad(c, 0, 30, 62, 42, tone(NUT, 0.4), tone(NUT, 0.08), tone(NUT, -0.3)); c.beginPath(); c.ellipse(31, 33, 30, 7, 0, 0, Math.PI); c.ellipse(31, 33, 30, 2, 0, Math.PI, 0, true); c.fill(); line(c, 1.6, tone(BRASS, 0.2), [5, 36], [18, 38.6]);
  });
  A.define('lamp-architect', (c, w, h, o) => {
    const V = '#d9a13e'; if (o.on) { c.fillStyle = grad(c, 0, 24, 0, h, 'rgba(255,232,170,.6)', 'rgba(255,214,130,0)'); c.beginPath(); c.moveTo(6, 25); c.lineTo(24, 25); c.lineTo(34, h - 3); c.lineTo(0, h - 3); c.fill(); }
    line(c, 3.4, tone(IRON, 0.25), [40, 55], [47, 30]); line(c, 3.4, tone(IRON, 0.1), [47, 30], [22, 9]); line(c, 1.4, '#cfd0d6', [43, 47], [46, 34]); ball(c, 47, 30, 3.8, 3.8, V); ball(c, 40, 54, 3.2, 3.2, V); oval(c, 40, h - 3, 12, 3, tone(V, -0.35)); oval(c, 40, h - 5, 11.6, 3, V);
    c.save(); c.translate(19, 12); c.rotate(0.42); c.fillStyle = grad(c, -12, -8, 12, 14, tone(V, 0.45), V, tone(V, -0.35)); c.beginPath(); c.moveTo(-5, -8); c.lineTo(5, -8); c.quadraticCurveTo(12, 0, 14, 12); c.lineTo(-14, 12); c.quadraticCurveTo(-12, 0, -5, -8); c.fill(); oval(c, 0, 12, 13.6, 3.2, o.on ? '#fff6d0' : tone(V, -0.6)); if (o.on) ball(c, 0, 14, 5, 4.4, '#fffbe6', 0.1); c.restore();
  });
  A.define('lamp-vitral', (c, w, h, o) => {
    line(c, 4.6, BRASS, [24, 28], [24, 54]); ball(c, 24, 41, 5, 4, BRASS); oval(c, 24, h - 3, 13, 3.4, tone(BRASS, -0.3)); oval(c, 24, h - 5, 12, 3.2, BRASS);
    if (o.on) halo(c, 24, 22, 30, '#ffcf80', 0.45); c.save(); c.beginPath(); c.moveTo(1, 31); c.quadraticCurveTo(4, 3, 24, 3); c.quadraticCurveTo(44, 3, 47, 31); c.quadraticCurveTo(24, 36, 1, 31); c.clip();
    const cs = ['#c8506a', '#4f9a7c', '#e0a040', '#4f7fb8', '#c8506a', '#4f9a7c', '#e0a040'], k = o.on ? 0.42 : -0.22; for (let i = 0; i < 7; i++) { const a = (i - 3.5) / 3.5, b = (i - 2.5) / 3.5; shape(c, tone(cs[i], k), [24 + a * 8, 0], [24 + b * 8, 0], [24 + b * 25, 38], [24 + a * 25, 38]); } flat(c, 0, 23, 48, 6, tone('#f0dca0', o.on ? 0.5 : -0.15)); for (let i = 0; i < 7; i++) ball(c, 3 + i * 7, 26, 2.6, 2.4, tone(cs[(i + 2) % 7], o.on ? 0.2 : -0.2), 0.4);
    if (o.on) { c.fillStyle = round(c, 24, 22, 20, 'rgba(255,250,220,.75)', 'rgba(255,240,190,0)'); c.fillRect(0, 0, 48, 38); } for (let i = 1; i < 7; i++) { const a = (i - 3.5) / 3.5; line(c, 1.2, tone(DARK, -0.2), [24 + a * 8, 0], [24 + a * 25, 38]); } c.restore();
    ball(c, 24, 3, 3.6, 2.8, BRASS); line(c, 1.3, BRASS, [31, 34], [31, 43]); ball(c, 31, 44, 1.8, 1.8, BRASS);
  });
  A.define('typewriter', (c, w, h) => {
    const M = '#4f8f8c'; flat(c, 13, 0, 24, 15, PAPER, 1); for (const y of [4, 8]) line(c, 1.3, '#a59a92', [17, y], [33 - y, y]); box(c, 3, 11, 44, 6.4, 3, '#3c3540', 1.2); for (const x of [2, 48]) ball(c, x, 14, 2.8, 3.6, '#c9ccd2');
    shape(c, grad(c, 6, 14, 40, 36, tone(M, 0.4), M, tone(M, -0.4)), [8, 16], [42, 16], [45, 24], [49, 34], [1, 34], [5, 24]); flat(c, 13, 18, 24, 4, tone(M, -0.6), 2); line(c, 1.4, tone(M, 0.5), [9, 17.4], [40, 17.4]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) ball(c, 9.5 - r * 1.3 + i * (5.2 + r * 0.42), 25 + r * 3.4, 1.9, 1.5, r === 2 && i === 3 ? '#e8708a' : '#fbf1dc', 0.4); box(c, 1, 33.6, 48, 3.6, 1.6, tone(M, -0.35));
  });
  A.define('notebooks', (c, w, h) => { pile(c, 22, h, [40, NAVY, 0], [36, '#d98a6a', 1], [33, SAGE, -2]); flat(c, 27, h - 18, 2.4, 18, tone(BERRY, 0.1)); line(c, 2.6, '#e8b04a', [8, 3.4], [30, 1.6]); shape(c, INK, [30, 0.4], [34, 1.4], [30, 3]); });
  A.define('pen-cup', (c, w, h) => { const cup = '#7fa3b8'; for (const [x, y, col, a] of [[7, 5, '#e8b04a', -0.2], [11, 1, '#d8506a', -0.05], [15, 4, '#5f9a6a', 0.12], [18, 7, '#8d6aa8', 0.28]]) { line(c, 3, col, [x, y + 3], [x - a * 12, 22]); shape(c, '#f3d6ac', [x - 1.6, y + 3], [x + 1.6, y + 3], [x + a * 4, y - 2]); } box(c, 3, 14, 18, 18, 3, cup, 1.2); oval(c, 12, 14.6, 8.6, 1.8, tone(cup, -0.5)); heart(c, 12, 24, 4, '#fff2e4'); });
  A.define('ink-quill', (c, w, h) => {
    c.save(); c.translate(15, 31); c.rotate(0.38); c.fillStyle = grad(c, -6, -34, 8, -4, '#fffaf0', '#e8dcd4', '#b9a8b0'); c.beginPath(); c.moveTo(0, -5); c.bezierCurveTo(-11, -14, -8, -30, 3, -38); c.bezierCurveTo(9, -26, 9, -13, 0, -5); c.fill(); line(c, 1.3, '#8a7a80', [0, 0], [2, -33]); for (const y of [-12, -19, -26]) line(c, 1, '#c4b4b8', [1, y], [-6, y - 4]); c.restore();
    box(c, 3, 27, 24, 12, 4, '#3f5a8a', 1.3); box(c, 9, 22, 12, 6, 2, '#5b7ab0', 1.2); flat(c, 6, 29, 4, 6, 'rgba(255,255,255,.45)', 2); flat(c, 24, 35, 16, 4, PAPER, 1); ball(c, 34, 34.6, 3.6, 2.8, BERRY);
  });
  A.define('corkboard', (c, w, h) => {
    box(c, 0, 0, w, h, 3, PALE, 1.1); flat(c, 5, 5, w - 10, h - 10, grad(c, 0, 0, w, h, '#d6a874', '#b98652')); const R = Noise.rng(3); for (let i = 0; i < 60; i++) oval(c, 7 + R() * (w - 14), 7 + R() * (h - 14), 1.4, 1, i % 2 ? '#a5744a' : '#e6c193');
    const note = (x, y, q, z, a, col, f) => { c.save(); c.translate(x, y); c.rotate(a); flat(c, 1, 2, q, z, 'rgba(70,35,25,.35)'); flat(c, 0, 0, q, z, col, 1); if (f) f(q, z); c.restore(); ball(c, x + q / 2, y + 2, 2.6, 2.6, [BERRY, '#3f7fb0', '#e0a030'][(x | 0) % 3], 1.2); };
    note(12, 10, 24, 28, -0.06, PAPER, () => { for (let i = 0; i < 4; i++) line(c, 1.4, '#b0a294', [4, 8 + i * 5], [20 - (i % 2) * 5, 8 + i * 5]); }); note(44, 9, 21, 21, 0.07, '#f7d774', () => heart(c, 10.5, 12, 5.4, '#e2566c')); note(74, 11, 26, 20, -0.04, '#a9cfe0', (q, z) => { shape(c, PAPER, [6, 14], [13, 6], [20, 14]); flat(c, 8, 13, 10, 5, PAPER); }); note(43, 38, 28, 22, -0.05, PAPER, (q, z) => { c.beginPath(); c.rect(2, 2, 24, 18); c.clip(); c.translate(2, 2); PIC.waves(c, 24, 18); }); note(80, 38, 18, 22, 0.08, '#f3b0b4', () => { for (let i = 0; i < 3; i++) line(c, 1.5, '#fff4ea', [4, 8 + i * 4.6], [14, 8 + i * 4.6]); });
    leaf(c, 20, 62, -0.7, 16, 5, '#7f9a55'); bend(c, 1.6, BERRY, 24, 12, 40, 24, 54, 11);
  });
  A.define('frames-blank', (c, w, h) => {
    const mat = (x, y, W, H, r, col) => { box(c, x, y, W, H, 2, col, 1.2); flat(c, x + r, y + r, W - 2 * r, H - 2 * r, tone(CREAM, -0.2)); flat(c, x + r + 1.6, y + r + 1.6, W - 2 * r - 1.6, H - 2 * r - 1.6, '#fbf3e4'); const m = r + 6; box(c, x + m, y + m, W - 2 * m, H - 2 * m, 1, '#dfd0bb', 0.7); shape(c, 'rgba(255,255,255,.4)', [x + m, y + H - m - 6], [x + W - m - 8, y + m], [x + W - m, y + m], [x + m, y + H - m]); };
    mat(0, 6, 46, 58, 5, OAK); mat(52, 0, 44, 34, 4.4, BRASS); mat(52, 40, 30, 32, 4, '#7f9f8c'); mat(86, 40, 30, 38, 4, NUT);
  });
  A.define('map-islands', (c, w, h) => {
    flat(c, 5, 6, w - 10, h - 12, grad(c, 0, 0, w, h, '#f3dfb4', '#e8cd98', '#cda86c')); for (let i = 1; i < 5; i++) line(c, 0.9, 'rgba(140,96,60,.35)', [5 + i * 22, 8], [5 + i * 22, h - 8]); for (const y of [24, 44]) line(c, 0.9, 'rgba(140,96,60,.35)', [6, y], [w - 6, y]);
    const isle = (x, y, r, s, col) => { c.fillStyle = tone(col, -0.35); c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = r * (0.75 + 0.4 * Noise.hash2(i, s)); c.lineTo(x + Math.cos(a) * q * 1.4 + 1, y + Math.sin(a) * q * 0.85 + 1.6); } c.fill(); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = r * (0.75 + 0.4 * Noise.hash2(i, s)); c.lineTo(x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q * 0.85); } c.fill(); };
    isle(34, 26, 15, 3, '#a9b87a'); isle(82, 46, 17, 9, '#c9b070'); isle(92, 20, 8, 5, '#a9b87a'); isle(24, 56, 7, 7, '#c9b070'); for (const [x, y] of [[30, 28], [37, 24]]) shape(c, '#8a6a4a', [x - 5, y + 3], [x, y - 6], [x + 5, y + 3]); for (const x of [76, 83, 90]) { line(c, 1.4, '#6f4a30', [x, 50], [x, 45]); ball(c, x, 42, 3.4, 3.4, '#6f945a'); }
    // The way there, and the place where it leads
    c.setLineDash([3.4, 3.4]); bend(c, 1.8, '#c0453f', 42, 32, 58, 54, 66, 40); c.setLineDash([]); heart(c, 71, 37, 4.6, '#d8404f'); star(c, 54, 16, 8, '#a8703f', 4, 0.3); ball(c, 54, 16, 2, 2, GOLD); shape(c, PAPER, [54, 60], [54, 51], [62, 60]); shape(c, '#8a5a3c', [48, 61], [64, 61], [60, 66], [52, 66]);
    for (const y of [0, h - 8]) { box(c, 1, y, w - 2, 7.5, 3.6, NUT, 1.2); for (const x of [2, w - 2]) ball(c, x, y + 3.8, 4, 4.6, BRASS); }
  });
  A.define('window-seat', (c, w, h) => {
    const P = WHITE; box(c, 2, 28, w - 4, h - 29, 3, P, 0.9); for (const [x, q] of [[8, 46], [57, 46], [106, 46]]) { flat(c, x, 34, q, 24, tone(P, -0.5), 2); flat(c, x + 2, 36, q - 4, 22, grad(c, 0, 36, 0, 58, '#5a4550', '#7a5f62')); } books(c, 11, 52, 58, 20, 55); books(c, 60, 82, 58, 20, 58); pile(c, 91, 58, [18, '#c98a70'], [16, '#5f7f95', 1]);
    box(c, 109, 41, 40, 17, 4, '#d3a66c', 1); for (let i = 0; i < 3; i++) line(c, 1.7, tone('#d3a66c', -0.3), [111, 46 + i * 4.4], [147, 46 + i * 4.4]);
    box(c, 3, 15, w - 6, 15, 6, '#7fa3b8', 0.9); for (let i = 0; i < 12; i++) flat(c, 9 + i * 12.4, 16, 4.6, 13, 'rgba(255,248,232,.55)', 1); line(c, 1.6, tone('#7fa3b8', 0.5), [8, 17], [w - 10, 17]);
    for (const [x, col, a] of [[20, '#e8b25c', -0.16], [44, '#d98a7a', 0.12], [w - 20, '#f3e6cf', 0.18]]) { c.save(); c.translate(x, 9); c.rotate(a); box(c, -14, -10, 28, 21, 7, col, 1); if (x === 44) heart(c, 0, 0, 5, '#fff0e0'); else for (const q of [-6, 0, 6]) line(c, 1.8, tone(col, -0.22), [q, -7], [q, 7]); c.restore(); }
  });

  /* ---------- The workshop ---------- */

  // The same canvas as on the wooden one, so a picture goes on growing on whichever easel stands there
  A.define('easel-white', (c, w, h, o) => {
    const P = WHITE; line(c, 5, tone(P, -0.45), [42, 10], [50, h - 8]); line(c, 5.6, tone(P, -0.02), [40, 4], [8, h - 2]); line(c, 5.6, tone(P, -0.2), [44, 4], [76, h - 2]); line(c, 4, tone(P, -0.14), [18, 126], [66, 126]);
    c.save(); c.beginPath(); c.rect(9, 30, 66, 57); c.clip(); A.art('easel')(c, w, h, o); c.restore(); c.strokeStyle = '#e8c9a0'; c.lineWidth = 2.4; c.strokeRect(10, 31, 64, 57);
    box(c, 5, 89, 74, 8, 2.6, P, 1.1); for (const [x, col] of [[14, '#e2566c'], [24, '#f0b04a'], [34, '#4f9fc8'], [44, '#7fa562']]) { box(c, x, 83, 6.4, 7, 1.6, col, 1.1); flat(c, x + 1.6, 81.6, 3, 2, IRON); } line(c, 2, '#a56a40', [54, 88], [74, 84]); line(c, 3, '#e2566c', [72, 84.4], [75, 83.8]); box(c, 37, 18, 10, 13, 2, '#6fa3b8', 1.1);
    for (const [x, y, col] of [[14, 138, '#4f9fc8'], [68, 142, '#e2566c'], [22, 112, '#f0b04a']]) ball(c, x, y, 2.4, 1.8, col, 0.3);
  });
  A.define('easel-mini', (c, w, h) => { line(c, 3, tone(OAK, -0.35), [18, 6], [21, h - 2]); line(c, 3.2, OAK, [16, 2], [5, h - 1]); line(c, 3.2, tone(OAK, -0.15), [20, 2], [31, h - 1]); box(c, 3, 8, 30, 27, 1, tone(WHITE, -0.1), 0.7); c.save(); c.beginPath(); c.rect(5, 10, 26, 23); c.clip(); c.translate(5, 10); flat(c, 0, 0, 26, 23, '#fbe6d2'); heart(c, 13, 11, 8.4, '#e2566c'); line(c, 1.6, '#fff0e0', [8, 7], [10, 5.4]); c.restore(); box(c, 2, 34, 32, 4, 1.4, tone(OAK, 0.14), 1.1); });
  A.define('paint-pots', (c, w, h) => {
    const can = (x, y, r, H, col) => { box(c, x - r, y, r * 2, H, 1.6, '#c9ccd4', 1.2); flat(c, x - r, y + H * 0.34, r * 2, H * 0.42, tone(col, -0.06)); flat(c, x - r + 2, y + H * 0.34, 3, H * 0.42, tone(col, 0.4)); oval(c, x, y, r, 3, '#e4e6ec'); oval(c, x, y, r - 1.8, 2.1, col); c.fillStyle = col; c.beginPath(); c.roundRect(x + r * 0.2, y, 4.4, H * 0.42, 2.2); c.fill(); };
    can(16, 16, 10.5, 20, '#4f9fc8'); can(49, 17, 10.5, 19, '#f0b04a'); can(32, 21, 11, 21, '#e2566c'); line(c, 3, '#c48a55', [34, 21], [46, 3]); shape(c, '#f0dcc0', [44, 6], [49, 8], [52, 0], [46, 0]); shape(c, '#e2566c', [46.6, 0], [51.6, 0], [51, 3], [46, 3]); oval(c, 7, h - 2.4, 6, 2, '#f0b04a');
  });
  A.define('brush-jar', (c, w, h) => { for (const [x, y, a, col, t] of [[7, 6, -0.24, '#c9844a', '#4f7fb8'], [12, 1, -0.05, '#7d4b33', '#e2566c'], [17, 5, 0.18, '#c9844a', '#f0dcc0'], [21, 9, 0.32, '#5f8f6a', '#f0b04a']]) { c.save(); c.translate(x, y); c.rotate(a); line(c, 2.2, col, [0, 9], [0, 28]); flat(c, -1.8, 6, 3.6, 4, '#cfd2da'); ball(c, 0, 2.6, 2.7, 5, t, 0.8); c.restore(); } box(c, 3, 20, 20, 19, 4, 'rgb(190,220,224)', 0.6); flat(c, 5, 28, 16, 9, 'rgba(110,150,190,.55)', 3); flat(c, 5.4, 22, 3, 14, 'rgba(255,255,255,.7)', 1.5); oval(c, 13, 20.4, 9.6, 1.8, 'rgba(255,255,255,.55)'); });
  A.define('palette-wall', (c, w, h) => {
    const b = '#d9a467'; c.save(); c.translate(29, 24); c.rotate(-0.16); c.fillStyle = grad(c, -26, -20, 24, 22, tone(b, 0.4), b, tone(b, -0.32)); c.beginPath(); c.moveTo(-26, -2); c.bezierCurveTo(-26, -24, 26, -26, 27, -2); c.bezierCurveTo(27, 12, 16, 8, 12, 12); c.bezierCurveTo(8, 18, -4, 21, -12, 18); c.bezierCurveTo(-22, 15, -26, 8, -26, -2); c.fill(); oval(c, 6, 5, 4.6, 3.8, tone(b, -0.6));
    for (const [x, y, col] of [[-19, 0, '#e2566c'], [-15, -10, '#f08a4a'], [-4, -15, '#f7cf4e'], [8, -15, '#7fa562'], [19, -8, '#4f9fc8'], [-11, 10, '#8d6aa8']]) { ball(c, x, y, 4.6, 3.8, col, 1.1); } c.restore(); for (const [a, col] of [[-0.5, '#e2566c'], [-0.75, '#4f9fc8']]) { c.save(); c.translate(38, 32); c.rotate(a); line(c, 2.4, '#7d4b33', [0, 12], [0, -20]); flat(c, -1.8, -25, 3.6, 5, '#cfd2da'); ball(c, 0, -28, 2.4, 4.4, col); c.restore(); }
  });
  for (const [id, pic, wood, rim] of [['painting-lighthouse', 'lighthouse', '#7f9aa8', 4.4], ['painting-field', 'field', OAK, 5], ['painting-birds', 'birds', BRASS, 4.6], ['painting-pears', 'pears', NUT, 5]]) A.define(id, (c, w, h) => { frame(c, 0, 0, w, h, rim, wood, PIC[pic], id === 'painting-birds' ? 3 : 0); line(c, 1.4, tone(wood, 0.5), [3, 1.6], [w - 4, 1.6]); });
  A.define('sewing-table', (c, w, h) => {
    // Black iron below, with its wheel and the plate for the feet
    const I = '#4a4550'; for (const x of [12, 98]) { line(c, 4, tone(I, x < 50 ? 0.12 : -0.1), [x, 46], [x, h - 3]); line(c, 4, I, [x - 9, h - 2.4], [x + 9, h - 2.4]); bend(c, 2.6, I, x, 60, x + (x < 50 ? 16 : -16), 70, x, 88); } line(c, 3, I, [12, 94], [98, 94]); c.strokeStyle = tone(I, 0.15); c.lineWidth = 3; c.beginPath(); c.arc(80, 74, 15, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) line(c, 1.8, I, [80 - Math.cos(i * 1.05) * 14, 74 - Math.sin(i * 1.05) * 14], [80 + Math.cos(i * 1.05) * 14, 74 + Math.sin(i * 1.05) * 14]); ball(c, 80, 74, 3, 3, BRASS); shape(c, tone(I, 0.1), [30, 88], [62, 88], [66, 95], [26, 95]); for (let i = 0; i < 4; i++) line(c, 1.4, tone(I, -0.5), [34 + i * 8, 89], [32 + i * 9, 94]);
    box(c, 0, 38, w, 8, 2.6, OAK, 1.2); flat(c, 4, 38, w - 12, 2.6, tone(OAK, 0.42), 1); drawer(c, 6, 45, 27, 11, OAK); drawer(c, 77, 45, 27, 11, OAK);
    // The machine, red like a small car
    const M = '#b8404e'; box(c, 24, 31, 58, 7, 2.4, tone(M, -0.15), 1.1); box(c, 64, 8, 16, 25, 5, M, 1.2); box(c, 26, 5, 54, 11, 5.4, M, 1.3); box(c, 25, 7, 11, 17, 3.4, tone(M, 0.05), 1.1); line(c, 1.8, '#dfe2e8', [30, 24], [30, 31]); flat(c, 27, 29.4, 8, 1.8, '#dfe2e8'); ball(c, 84, 14, 5, 8, '#d9dce2', 1.1); ball(c, 84, 14, 2, 3, BRASS); for (const [x, col] of [[46, '#f0c050'], [60, '#6fa3b8']]) { box(c, x - 3, 0, 6, 6, 1.6, col, 1.1); } line(c, 1, '#f7dc90', [46, 3], [30, 9]); flat(c, 42, 9, 18, 2, '#f0c878', 1);
    // What is being sewn hangs over the edge
    c.fillStyle = grad(c, 8, 34, 34, 60, '#a9cfd6', '#7fb0bc', '#5f909e'); c.beginPath(); c.moveTo(30, 36); c.lineTo(8, 36); c.quadraticCurveTo(3, 37, 4, 44); c.lineTo(7, 66); c.quadraticCurveTo(13, 61, 18, 66); c.quadraticCurveTo(22, 60, 27, 63); c.lineTo(26, 40); c.lineTo(38, 38); c.lineTo(38, 35.4); c.closePath(); c.fill(); for (const [x, y] of [[10, 44], [18, 50], [12, 56], [21, 42]]) oval(c, x, y, 1.8, 1.5, '#fff4e0');
  });
  A.define('yarn-basket', (c, w, h) => {
    const yarn = (x, y, r, col) => { ball(c, x, y, r, r, col, 1.1); c.save(); c.beginPath(); c.arc(x, y, r - 0.6, 0, 7); c.clip(); for (let i = -1; i < 3; i++) bend(c, 1.7, tone(col, i % 2 ? -0.26 : 0.42), x - r, y - r * 0.6 + i * r * 0.6, x, y - r + i * r * 0.6, x + r, y - r * 0.3 + i * r * 0.6); c.restore(); };
    line(c, 2.4, '#e8d2a8', [10, 1], [30, 24]); ball(c, 9.4, 1.8, 2.6, 2.6, BRASS); line(c, 2.4, '#d9b98a', [47, 0], [26, 24]); ball(c, 47.6, 1.6, 2.6, 2.6, BRASS); yarn(14, 19, 11, '#e0909a'); yarn(43, 19, 11.5, '#6fa3b8'); yarn(29, 14, 11.5, '#e8b25c'); yarn(27, 25, 9, SAGE);
    const b = '#c89660'; shape(c, b, [2, 27], [56, 27], [50, 51], [8, 51]); c.save(); c.beginPath(); c.moveTo(2, 27); c.lineTo(56, 27); c.lineTo(50, 51); c.lineTo(8, 51); c.clip(); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) box(c, i * 9 - 4 + (j % 2) * 4.5, 28 + j * 6, 8.2, 5.4, 2, tone(b, 0.22 - i * 0.06 - ((i + j) % 2) * 0.2), 0.9); c.restore(); box(c, 0, 24, 58, 6, 3, tone(b, 0.24), 1.1); bend(c, 1.8, '#e0909a', 18, 26, 6, 40, 12, 49); 
  });
  A.define('drying-rack', (c, w, h) => {
    for (const [x, X, k] of [[18, 6, 0.08], [70, 82, -0.2], [20, 30, -0.3], [68, 58, -0.4]]) line(c, 4, tone(PALE, k), [x, 6], [X, h - 2]); for (const y of [8, 58]) { line(c, 3.2, tone(PALE, 0.12), [8, y], [80, y]); }
    const sheet = (x, y, W, H, a, pic) => { c.save(); c.translate(x, y); c.rotate(a); flat(c, 1.4, 1.6, W, H, 'rgba(60,30,30,.3)'); flat(c, 0, 0, W, H, PAPER, 1); c.save(); c.beginPath(); c.rect(2.6, 5, W - 5.2, H - 8); c.clip(); c.translate(2.6, 5); PIC[pic](c, W - 5.2, H - 8); c.restore(); for (const q of [4, W - 7]) box(c, q, -3, 3.6, 8, 1, '#e0a864', 1); c.restore(); };
    sheet(10, 10, 32, 38, 0.03, 'waves'); sheet(46, 9, 31, 36, -0.04, 'shapes'); sheet(8, 60, 36, 32, -0.03, 'field'); sheet(48, 60, 31, 40, 0.04, 'birds'); line(c, 3, tone(PALE, -0.1), [13, 118], [75, 118]);
  });
  A.define('craft-shelf', (c, w, h) => {
    const P = '#8fb0a4'; box(c, 1, 3, w - 2, h - 6, 3, P, 0.9); for (const [y, q] of [[9, 32], [47, 32], [85, 32]]) { flat(c, 6, y, w - 12, q, grad(c, 0, y, 0, y + q, tone(P, -0.6), tone(P, -0.38)), 1); box(c, 3, y + q, w - 6, 5, 1, tone(P, 0.26), 0.8); }
    // Spools, jars full of buttons, rolls of paper, folded cloth
    for (const [i, col] of ['#e2566c', '#f0b04a', '#6fa3b8', '#f3e2c4', '#a08cc0'].entries()) { const x = 9 + i * 9.6; flat(c, x, 18, 8, 3, '#e0b27a', 1); box(c, x + 0.8, 21, 6.4, 15, 1, col, 1); for (const y of [24, 28, 32]) line(c, 0.9, tone(col, -0.25), [x + 1, y], [x + 7, y - 1]); flat(c, x, 36, 8, 4.6, '#c9945a', 1); } heart(c, 76, 30, 11, '#e8909a'); line(c, 1.4, '#fff2e4', [69, 26], [83, 26]); box(c, 90, 17, 12, 24, 3, '#e8d9bd', 0.8); flat(c, 90, 24, 12, 8, CLAY);
    for (const [x, cs] of [[9, ['#e2566c', '#f7dc90', '#6fa3b8']], [30, ['#a9c578', '#f3e2c4', '#e8909a']], [51, ['#f0b04a', '#a08cc0', '#fff2e4']]]) { box(c, x, 55, 18, 24, 4, 'rgb(196,220,220)', 0.5); const R = Noise.rng(x); for (let i = 0; i < 22; i++) ball(c, x + 3.4 + R() * 11.6, 62 + R() * 14, 2.3, 2, cs[i % 3], 0.6); flat(c, x + 2, 57, 2.6, 18, 'rgba(255,255,255,.55)', 1); box(c, x + 1, 51, 16, 5, 1.6, '#c9945a', 1); } for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - i; k++) { const x = 79 + k * 11 + i * 5.5, y = 74 - i * 9.6, col = ['#f3e2c4', '#e8909a', '#7fa3c4', '#f0c060', '#a9c578', '#fff2e4'][i * 2 + k]; ball(c, x, y, 5.4, 5.2, col); oval(c, x, y, 2.4, 2.2, tone(col, -0.5)); }
    for (const [i, col] of ['#7fa3c4', '#f3e2c4', '#e0909a', '#e8b25c'].entries()) { box(c, 9, 111 - i * 6.4, 36, 6.2, 2, col, 1); flat(c, 11, 112.6 - i * 6.4, 30, 1.2, tone(col, -0.24)); } box(c, 52, 93, 50, 24, 4, '#d3a66c', 1); for (let i = 0; i < 4; i++) line(c, 1.7, tone('#d3a66c', -0.3), [54, 98 + i * 5], [100, 98 + i * 5]); flat(c, 70, 97, 14, 5, tone('#d3a66c', -0.55), 2);
    for (const x of [5, 57]) drawer(c, x, 124, 48, 18, P, WHITE); box(c, 0, 1, w, 7, 3, tone(P, 0.24), 1); for (const x of [8, w - 8]) ball(c, x, h - 2.6, 4, 2.8, tone(P, -0.4));
  });
  A.define('mannequin', (c, w, h) => {
    const L = '#dcc09a'; line(c, 4, NUT, [26, 84], [26, 134]); for (const [x, y] of [[8, h - 2], [44, h - 2], [26, h - 1]]) line(c, 4, tone(NUT, x > 30 ? -0.25 : 0.1), [26, 132], [x, y]); ball(c, 26, 132, 4, 4, BRASS); ball(c, 26, 5, 5, 4.6, NUT); flat(c, 21, 9, 10, 5, tone(NUT, 0.1), 2);
    c.fillStyle = grad(c, 6, 10, 48, 60, tone(L, 0.45), L, tone(L, -0.38)); c.beginPath(); c.moveTo(20, 13); c.bezierCurveTo(20, 20, 6, 18, 5, 27); c.bezierCurveTo(6, 40, 13, 46, 13, 54); c.bezierCurveTo(12, 64, 5, 70, 6, 84); c.quadraticCurveTo(26, 90, 46, 84); c.bezierCurveTo(47, 70, 40, 64, 39, 54); c.bezierCurveTo(39, 46, 46, 40, 47, 27); c.bezierCurveTo(46, 18, 32, 20, 32, 13); c.closePath(); c.fill(); line(c, 1.3, tone(L, -0.35), [26, 15], [26, 85]); line(c, 1.3, tone(L, -0.35), [14, 53], [38, 53]);
    // A skirt that is only pinned so far, and the measuring tape
    c.fillStyle = grad(c, 0, 54, 52, 110, '#f0b4b4', '#d9848c', '#a85868'); c.beginPath(); c.moveTo(13, 53); c.lineTo(39, 53); c.quadraticCurveTo(46, 76, 51, 104); c.quadraticCurveTo(44, 110, 38, 105); c.quadraticCurveTo(32, 111, 26, 106); c.quadraticCurveTo(19, 111, 13, 105); c.quadraticCurveTo(7, 109, 1, 104); c.quadraticCurveTo(6, 76, 13, 53); c.fill(); for (const [a, b] of [[18, 11], [26, 26], [34, 41]]) line(c, 1.8, 'rgba(120,40,60,.4)', [a, 58], [b, 104]); box(c, 12, 51, 28, 5, 2, '#fff0dc', 0.6); bend(c, 3, '#f3d060', 18, 14, 12, 30, 17, 46); bend(c, 3, '#e0b840', 34, 14, 42, 30, 36, 44); for (const y of [22, 30, 38]) flat(c, 13, y, 3, 1.2, INK);
  });
  A.define('hoops-wall', (c, w, h) => {
    const hoop = (x, y, r, cloth, art) => { oval(c, x, y, r + 1, r + 1, tone(OAK, -0.35)); ball(c, x, y, r, r, OAK, 0.9); oval(c, x, y, r - 3, r - 3, cloth); c.save(); c.beginPath(); c.arc(x, y, r - 3, 0, 7); c.clip(); art(x, y, r); c.restore(); box(c, x - 3, y - r - 3.6, 6, 5, 1.4, BRASS, 1.2); };
    hoop(25, 29, 24, '#f7eddb', (x, y) => { for (const [a, q] of [[-2.2, 17], [-1.57, 19], [-0.95, 17]]) { const X = x + Math.cos(a) * q * 0.7, Y = y + 6 + Math.sin(a) * q; bend(c, 1.8, LEAF, x, y + 17, x, y + 6, X, Y); } leaf(c, x, y + 12, -2.7, 10, 4, LEAF); leaf(c, x, y + 10, -0.4, 10, 4, LEAF); flower(c, x - 8, y - 7, 6.4, '#e2566c', GOLD); flower(c, x + 9, y - 6, 6, '#7fa3d4', GOLD); flower(c, x, y - 11, 6.6, '#f0a83c', '#fff2d8'); });
    hoop(68, 20, 16.5, '#a9c4cf', (x, y) => { ball(c, x, y, 7.6, 7.6, '#fff2cc', 0.4); oval(c, x + 4, y - 2, 6.4, 6.4, '#a9c4cf'); for (const [u, v] of [[-8, -6], [7, 6], [8, -7]]) star(c, x + u, y + v, 3, '#fff2cc', 4, 0.4); }); hoop(66, 58, 17.5, '#f3c9bd', (x, y) => { heart(c, x, y, 9, '#c83f56'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; oval(c, x + Math.cos(a) * 12, y + Math.sin(a) * 12, 1.2, 1.2, '#fff4e4'); } });
  });

  /* ---------- Music ---------- */

  const disc = (c, x, y, r, label, squash) => { oval(c, x, y, r, r * (squash || 1), '#8a7f9a'); oval(c, x, y, r - 1.6, (r - 1.6) * (squash || 1), '#3c3246'); c.strokeStyle = 'rgba(210,200,225,.28)'; c.lineWidth = 1.2; for (const q of [0.55, 0.78]) { c.beginPath(); c.ellipse(x, y, r * q, r * q * (squash || 1), 0, 0, 7); c.stroke(); } oval(c, x, y, r * 0.36, r * 0.36 * (squash || 1), label); oval(c, x, y, r * 0.07, r * 0.07, '#2c2430'); };
  const note = (c, x, y, s, col) => { oval(c, x, y, s, s * 0.75, col, -0.3); line(c, s * 0.5, col, [x + s * 0.75, y], [x + s * 0.75, y - s * 3]); bend(c, s * 0.6, col, x + s * 0.75, y - s * 3, x + s * 2.2, y - s * 2.4, x + s * 1.9, y - s * 1.2); };
  A.define('stool-piano', (c, w, h) => {
    const V = '#9c3a52'; line(c, 6, NUT, [25, 18], [25, 36]); for (const y of [22, 27, 32]) line(c, 1.6, tone(NUT, 0.4), [22, y], [28, y - 1.6]); for (const [x, k] of [[5, 0.1], [45, -0.2], [25, -0.05]]) bend(c, 4.6, tone(NUT, k), 25, 34, x, 34, x, h - 2); for (const x of [5, 25, 45]) ball(c, x, h - 2.6, 3.2, 2.6, BRASS);
    box(c, 2, 11, 46, 7, 3, tone(NUT, 0.08), 1.1); ball(c, 25, 9, 23, 7.4, V, 1); oval(c, 25, 5.6, 17, 3, tone(V, 0.24)); oval(c, 25, 6, 2, 1.4, tone(V, -0.5)); for (let i = 0; i < 7; i++) nail(c, 6 + i * 6.3, 14.2, 1.5);
  });
  A.define('sheet-rack', (c, w, h) => {
    const W = '#8a5a3e'; for (const x of [5, w - 5]) line(c, 5, tone(W, x < 9 ? 0.14 : -0.25), [x, 7], [x, h - 1]);
    [[4, ['#fffaf0', '#e8a090']], [50, ['#8fb4c4', '#fffaf0']]].forEach(([y, cs], r) => { cs.forEach((col, i) => { c.save(); c.translate(22 + i * 27, y + 40); c.rotate(-0.05 + i * 0.09); box(c, -13, -36, 27, 38, 1.4, col, 0.5); if (i === r) { for (const q of [-28, -17]) line(c, 1.2, '#b3a4a8', [-10, q], [11, q]); note(c, -5, -24, 3.6, INK); note(c, 3, -13, 3.6, INK); } else note(c, -4, -17, 5, '#fff6e4'); c.restore(); }); box(c, 3, y + 31, w - 6, 10, 2.4, W, 1.1); flat(c, 6, y + 32, w - 14, 2, tone(W, 0.45), 1); }); ball(c, 5, 5, 4.4, 4.4, BRASS); ball(c, w - 5, 5, 4.4, 4.4, BRASS);
  });
  // Any guitar: its neck goes up from (0, 0), the middle of the hole
  function guitar(c, x, y, s, a, body, plain) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); box(c, -3, -56, 6, 50, 1, '#6d4029', 1); for (const q of [-46, -36, -27, -19]) line(c, 1.2, BRASS, [-2.6, q], [2.6, q]); box(c, -5, -69, 10, 14, 2, tone(DARK, -0.15), 1.1); for (const q of [-66, -60]) { oval(c, -6.4, q, 2.2, 1.8, CREAM); oval(c, 6.4, q, 2.2, 1.8, CREAM); }
    c.fillStyle = grad(c, -20, -24, 18, 34, tone(body, 0.42), body, tone(body, -0.42)); c.beginPath(); c.moveTo(0, -22); c.bezierCurveTo(-21, -24, -17, -5, -14, -1); c.bezierCurveTo(-28, 10, -22, 34, 0, 34); c.bezierCurveTo(22, 34, 28, 10, 14, -1); c.bezierCurveTo(17, -5, 21, -24, 0, -22); c.fill(); c.strokeStyle = tone(body, 0.5); c.lineWidth = 1.4; c.stroke();
    if (plain) { shape(c, tone(body, -0.5), [4, -6], [16, 8], [8, 18], [3, 6]); for (const q of [2, 12]) flat(c, -8, q, 16, 4, '#dfe2e8', 1.5); } else { oval(c, 0, 1, 7, 6.6, tone(body, 0.45)); oval(c, 0, 1, 5.2, 5, '#33201f'); } box(c, -8, 19, 16, 4.6, 1, tone(DARK, -0.1), 1); line(c, 1, 'rgba(255,246,226,.8)', [0, -56], [0, 20]); c.restore();
  }
  A.define('guitar-wall', (c, w, h) => {
    for (const x of [22, 63, 102]) { box(c, x - 7, 3, 14, 11, 2.6, OAK, 1.2); } guitar(c, 22, 82, 1.02, 0.03, '#d8924a'); guitar(c, 63, 84, 1.02, -0.02, '#4f8f9c', true);
    // The little one with four strings
    guitar(c, 102, 66, 0.8, 0.03, '#e8b85c'); for (const x of [22, 63, 102]) line(c, 3, IRON, [x - 6, 11], [x + 6, 11]);
  });
  A.define('cello', (c, w, h) => {
    const b = '#a8532c'; line(c, 4, tone(DARK, -0.1), [16, 104], [4, h - 2]); line(c, 4, tone(DARK, -0.3), [44, 104], [55, h - 2]); line(c, 2.4, '#cfd2da', [30, 124], [30, h - 1]); c.save(); c.translate(30, 0); c.rotate(0.03);
    c.fillStyle = grad(c, -24, 50, 22, 124, tone(b, 0.45), b, tone(b, -0.45)); c.beginPath(); c.moveTo(0, 52); c.bezierCurveTo(-20, 50, -21, 66, -17, 74); c.quadraticCurveTo(-9, 82, -17, 91); c.bezierCurveTo(-28, 104, -22, 125, 0, 126); c.bezierCurveTo(22, 125, 28, 104, 17, 91); c.quadraticCurveTo(9, 82, 17, 74); c.bezierCurveTo(21, 66, 20, 50, 0, 52); c.fill(); c.strokeStyle = tone(b, 0.42); c.lineWidth = 1.6; c.stroke();
    for (const s of [-1, 1]) { bend(c, 2.2, '#3a1c18', s * 9, 78, s * 14, 86, s * 9.4, 95); ball(c, s * 8.6, 78, 1.8, 1.8, '#3a1c18', 0); ball(c, s * 9.6, 96, 1.8, 1.8, '#3a1c18', 0); } box(c, -4, 14, 8, 66, 2, '#33211f', 1.2); shape(c, '#33211f', [-5, 98], [5, 98], [3, 118], [-3, 118]); box(c, -7.5, 88, 15, 4, 1, '#e6c08a', 0.9); for (const x of [-1.8, 1.8]) line(c, 1, 'rgba(255,246,226,.75)', [x, 14], [x, 100]);
    for (const [y, s] of [[17, -1], [22, 1], [27, -1], [32, 1]]) { line(c, 2, NUT, [0, y], [s * 9, y]); ball(c, s * 10, y, 2.4, 2.2, '#33211f'); } c.strokeStyle = b; c.lineWidth = 5; c.beginPath(); c.arc(0, 8, 5, 1.6, 7.4); c.stroke(); ball(c, 1, 8, 2.6, 2.6, tone(b, 0.3)); c.restore();
    line(c, 1.8, '#7d4b33', [52, 42], [44, 120]); line(c, 1.2, '#fff2de', [54.4, 44], [46.6, 119]);
  });
  A.define('drum-kit', (c, w, h) => {
    // Upholstered, so that nobody wakes up: every drum is a cushion
    const P = '#e8a0a8', B = '#7fb0c4', Y = '#f0c468'; for (const [x0, y0, x1, y1] of [[24, 34, 24, h - 3], [146, 24, 146, h - 3]]) { line(c, 3.2, '#c4c8d2', [x0, y0], [x1, y1]); line(c, 3, '#a3a8b6', [x1, y1 - 16], [x1 - 13, y1]); line(c, 3, '#a3a8b6', [x1, y1 - 16], [x1 + 13, y1]); }
    const drum = (x, y, r, H, col) => { box(c, x - r, y, r * 2, H, 5, col, 1.1); for (let i = 0; i < 4; i++) { const q = x - r + 6 + i * (r * 2 - 12) / 3; line(c, 1.8, '#fff2e0', [q, y + 6], [q, y + H - 4]); } oval(c, x, y + 1, r, 6, tone(col, -0.2)); oval(c, x, y - 1, r - 0.6, 5.4, '#fff4e4'); oval(c, x - 4, y - 2, r * 0.5, 2.4, '#ffffff'); };
    line(c, 4, '#c4c8d2', [66, 40], [80, 62]); line(c, 4, '#c4c8d2', [106, 40], [92, 62]); drum(62, 24, 20, 25, B); drum(108, 24, 20, 25, Y);
    ball(c, 85, 82, 34, 33, tone(P, -0.1), 1.1); oval(c, 85, 82, 28.6, 27.6, '#fff2e0'); c.fillStyle = round(c, 78, 74, 34, '#fffaf0', '#f6e2cc'); c.beginPath(); c.ellipse(85, 82, 27, 26, 0, 0, 7); c.fill(); heart(c, 85, 82, 14, '#e2566c'); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; ball(c, 85 + Math.cos(a) * 31.4, 82 + Math.sin(a) * 30.4, 2.6, 2.6, '#f3f4f8'); } for (const x of [60, 110]) line(c, 4, '#a3a8b6', [x, 104], [x + (x < 85 ? -8 : 8), h - 2]);
    for (const x of [130, 158]) line(c, 3.4, '#a3a8b6', [x, 92], [x + (x < 140 ? -2 : 2), h - 2]); drum(144, 68, 20, 28, SAGE); line(c, 3.4, '#a3a8b6', [34, 78], [24, h - 2]); line(c, 3.4, '#a3a8b6', [34, 78], [46, h - 2]); drum(35, 62, 18, 15, LILAC);
    for (const [x, y, a] of [[24, 34, -0.12], [146, 24, 0.14]]) { c.save(); c.translate(x, y); c.rotate(a); oval(c, 0, 1.6, 23, 4.2, tone(BRASS, -0.35)); c.fillStyle = grad(c, -22, -4, 20, 4, tone(GOLD, 0.5), GOLD, tone(BRASS, -0.1)); c.beginPath(); c.ellipse(0, 0, 23, 4.4, 0, 0, 7); c.fill(); ball(c, 0, -2, 5, 3, GOLD); c.restore(); } line(c, 2.6, OAK, [30, 58], [52, 66]); line(c, 2.6, OAK, [24, 63], [50, 58]); ball(c, 52.4, 66.2, 2.4, 2.4, '#fff2e0'); ball(c, 51, 57.6, 2.4, 2.4, '#fff2e0');
  });
  A.define('record-player', (c, w, h, o) => {
    const t = o.t || 0, B = '#5f9a94', L = '#f3e0c0'; box(c, 3, 0, 56, 24, 4, B, 1.1); box(c, 6.4, 3.4, 49, 20, 2, L, 0.7); heart(c, 31, 12, 5, '#e8909a');
    shape(c, grad(c, 0, 20, 0, 38, tone(L, -0.2), L), [5, 21], [57, 21], [61, 37], [1, 37]); disc(c, 26, 29, 20.5, '#e8506a', 0.36); if (o.on) { const a = t * 5; line(c, 1.8, 'rgba(255,240,240,.75)', [26 + Math.cos(a) * 8, 29 + Math.sin(a) * 2.8], [26 + Math.cos(a) * 18, 29 + Math.sin(a) * 6.2]); } ball(c, 53, 24.6, 3.4, 2.6, '#e6e9f0', 1.1); line(c, 2.4, '#eef0f4', [52.6, 24.6], [51, 31], o.on ? [36, 31.6] : [49, 34.6]);
    box(c, 0, 36, w, 14, 3.4, B, 1.2); for (let i = 0; i < 5; i++) flat(c, 6 + i * 5, 40, 2.6, 6.6, tone(B, -0.5), 1); ball(c, 40, 43.4, 3.6, 3.6, GOLD); ball(c, 52, 43.4, 3.6, 3.6, o.on ? '#ff8f7a' : CREAM);
    if (o.on) for (let i = 0; i < 2; i++) { const u = (t * 0.32 + i * 0.5) % 1; c.globalAlpha = Math.sin(u * 3.14); note(c, 14 + i * 24 + Math.sin(u * 7) * 3, 22 - u * 12, 3, '#ffe3ec'); c.globalAlpha = 1; }
  });
  A.define('records-wall', (c, w, h) => { const one = (x, y, r, label, sleeve) => { if (sleeve) { box(c, x - r - 7, y - r, r * 1.9, r * 2, 1.4, sleeve, 1); } disc(c, x, y, r, label); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.96, -2.5, -2.05); c.fill(); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.96, 0.6, 1.05); c.fill(); }; one(26, 22, 20, '#f0b04a', '#e8909a'); one(72, 23, 21, '#fbeed6'); heart(c, 72, 22.4, 6, '#e2566c'); one(114, 26, 17, '#e2566c'); one(34, 68, 18, '#6fc0ae'); one(88, 67, 20, '#e2566c', '#7fb0cc'); });
  A.define('speaker-wood', (c, w, h, o) => {
    box(c, 3, h - 7, 38, 6, 2, DARK); box(c, 1, 1, w - 2, h - 7, 4, '#a8683f', 1.2); grain(c, 2, 0, w - 4, '#a8683f', 5, h - 11); flat(c, 5, 8, w - 10, h - 22, tone('#d8c3a0', -0.12), 3); for (let y = 11; y < h - 16; y += 3.4) flat(c, 6, y, w - 12, 1.1, 'rgba(110,70,50,.28)');
    for (const [y, r] of [[23, 8.4], [55, 14.4]]) { oval(c, w / 2, y, r + 1.8, r + 1.8, '#c7a57c'); ball(c, w / 2, y, r, r, '#453a45', 1); oval(c, w / 2, y, r * 0.72, r * 0.72, '#2c242e'); ball(c, w / 2, y, r * 0.34, r * 0.34, '#8a7f8c', 1.1); } flat(c, 14, h - 14, 16, 4, BRASS, 1.4);
  });
  A.define('rug-stage', (c, w, h) => {
    const q = (u, v) => [20 * (1 - v) + u * (w - 40 * (1 - v)), 3 + v * (h - 7)], band = (u0, v0, u1, v1, col) => shape(c, grad(c, 0, 0, w, h, tone(col, 0.2), col, tone(col, -0.3)), q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1));
    band(0, 0, 1, 1, '#c9964c'); band(0.012, 0.06, 0.988, 0.94, '#31406f'); band(0.04, 0.18, 0.96, 0.82, '#c9964c'); band(0.047, 0.23, 0.953, 0.77, '#3f5288'); const S = (u, v, r, col) => { const [x, y] = q(u, v); c.save(); c.translate(x, y); c.scale(1, 0.4); star(c, 0, 0, r, col, 5, 0.46); c.restore(); }; S(0.5, 0.5, 26, '#f3cf7a'); S(0.5, 0.5, 15, '#fbe8b4'); S(0.29, 0.5, 15, '#e8909a'); S(0.71, 0.5, 15, '#e8909a'); S(0.13, 0.5, 11, '#f3cf7a'); S(0.87, 0.5, 11, '#f3cf7a');
    for (let i = 0; i < 12; i++) for (const s of [0, 1]) { const v = (i + 0.5) / 12, [x, y] = q(s, v); line(c, 2, tone('#e8cf9c', s ? -0.25 : 0), [x, y], [x + (s ? 6 : -6), y + 0.6]); }
  });
  A.define('mic-stand', (c, w, h) => { oval(c, 21, h - 3, 17, 3.8, '#38323e'); oval(c, 21, h - 4.6, 16, 3.4, '#6a6472'); line(c, 3.4, '#b9bdc9', [21, 34], [21, h - 5]); line(c, 1.2, '#eef0f6', [20, 34], [20, h - 8]); ball(c, 21, 74, 3.8, 4.4, '#4a4452'); c.save(); c.translate(21, 34); c.rotate(-0.42); box(c, -4, -14, 8, 20, 3, '#3f3a48', 1.2); flat(c, -5, -17, 10, 4, GOLD, 1.6); ball(c, 0, -23, 9.6, 10, '#d4d8e2', 1.2); for (const x of [-4, 0, 4]) line(c, 0.9, 'rgba(60,56,72,.5)', [x, -31], [x, -17]); for (const y of [-28, -24, -20]) line(c, 0.9, 'rgba(60,56,72,.5)', [-8, y], [8, y]); c.restore(); bend(c, 2, '#38323e', 23, 38, 36, 70, 25, 96); bend(c, 2, '#38323e', 25, 96, 14, 120, 34, h - 3); box(c, 15, 40, 12, 4, 1, '#e2566c', 1); });
  A.define('percussion-wall', (c, w, h) => {
    box(c, 0, 4, w, 8, 3, OAK, 1.2); for (const x of [16, 50, 86]) { ball(c, x, 9, 3, 3, BRASS); line(c, 1.6, '#f3e2c4', [x, 10], [x, 20]); }
    // Two maracas, crossed, and what else makes a noise
    for (const [s, col] of [[-1, '#e2566c'], [1, '#4f9a8c']]) { c.save(); c.translate(17, 38); c.rotate(s * 0.42); line(c, 3.6, '#e0b27a', [0, 0], [0, 27]); ball(c, 0, -9, 9.4, 11.6, col, 1.1); flat(c, -9, -10, 18, 3.4, '#fbe2a0'); for (const x of [-5, 0, 5]) oval(c, x, -15, 1.4, 1.2, '#fff2de'); c.restore(); }
    oval(c, 54, 40, 21, 21, tone('#b8743c', -0.35)); ball(c, 53, 39, 20.4, 20.4, '#d9924c', 1); oval(c, 53, 39, 16.6, 16.6, '#fbeed8'); star(c, 53, 40, 9, '#f0b04a', 5, 0.48); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.3; oval(c, 53 + Math.cos(a) * 18.4, 39 + Math.sin(a) * 18.4, 3.4, 3.4, '#8a5a3a'); ball(c, 53 + Math.cos(a) * 18.4, 39 + Math.sin(a) * 18.4, 2.6, 2.6, '#eef0f4'); }
    c.strokeStyle = '#d4d8e2'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(97, 42); c.lineTo(87, 21); c.lineTo(76, 44); c.lineTo(93, 44); c.stroke(); line(c, 2.4, '#aab0be', [99, 26], [104, 52]); ball(c, 99, 25, 2, 2, '#e2566c');
  });
  A.define('record-crate', (c, w, h) => { const cs = ['#e2566c', '#f0c060', '#6fa3b8', '#f3e2c4', '#8d6aa8', '#e8915a', '#7fa562', '#3d5480']; cs.forEach((col, i) => { const x = 4 + i * 5.6; shape(c, tone(col, 0.1), [x, 5 + (i % 3) * 2], [x + 11, 2 + (i % 3) * 2], [x + 11, 26], [x, 26]); line(c, 1.3, tone(col, 0.5), [x, 6 + (i % 3) * 2], [x + 11, 3 + (i % 3) * 2]); }); const b = '#cf9f64'; for (const y of [16, 27]) { box(c, 1, y, w - 2, 9.6, 1.4, b, 1.1); grain(c, 2, y, w - 4, b, 4.6); } for (const x of [1, w - 8]) { box(c, x, 14, 7, 24, 1, tone(b, x < 5 ? 0.16 : -0.18), 1); for (const y of [20, 32]) nail(c, x + 3.5, y, 1.3); } flat(c, 22, 18.6, 11, 4, tone(b, -0.6), 2); });
  A.define('xylophone', (c, w, h) => { shape(c, tone(OAK, -0.1), [2, 12], [66, 17], [66, 22], [2, 27]); line(c, 3, tone(OAK, 0.35), [3, 13], [65, 18]); ['#e2566c', '#f0894a', '#f5c84c', '#8fbf62', '#4fae9c', '#5a8fd0', '#8d6ac0'].forEach((col, i) => { const x = 4 + i * 8.8, q = 14 - i * 1.3; box(c, x, 19 - q, 7.6, q * 2 - 3, 2, col, 1); flat(c, x + 1.2, 19 - q + 1.4, 2, q * 2 - 7, tone(col, 0.5), 1); }); for (const [x0, y0, x1, y1, col] of [[36, 1, 58, 9, '#fff2de'], [70, 4, 50, 14, '#e2566c']]) { line(c, 2.2, '#e0b27a', [x0, y0], [x1, y1]); ball(c, x1, y1, 3.4, 3.4, col, 1.1); } });
/*NEXT*/
})(window);
