/* ========================================
   KITCHEN / HER OWN FOOD, DRAWN
   The pictures of js/data/kitchen-own.js: small things for on top, and a pizza, cupcakes, a burger and tacos
   (the sushi: food-sushi.js) that are built up from whatever she chose, so that every mixture looks like itself. The brushes: food.js.
     own-pizza own-cupcakes own-burger own-tacos    { part: [ids] }, exactly as it is kept
   ======================================== */

(function () {
  const D = KitchenArt.define, mix = KitchenArt.mix, TAU = Math.PI * 2, pick = (kind, c, id) => (c[id] || []).map(q => OWN_FOOD[kind].parts.find(p => p.id === id).of.find(o => o[0] === q)).filter(Boolean);

  /* ---------- Small things ---------- */

  D('ham-bit', 70, 50, (c, o, B) => { B.path([[8, 14], [40, 6], [64, 20], [56, 44], [18, 44]], '#b8566a'); B.path([[8, 10], [40, 2], [64, 16], [56, 40], [18, 40]], B.linear(8, 4, 60, 40, '#ffd4d8', '#f79aa6', '#d86a80')); B.line([[20, 14], [44, 14, 50, 30]], 4, '#ffe9ea'); });
  D('bacon-bit', 90, 50, (c, o, B) => { for (const [y, k] of [[30, '#6a1c18'], [25, '#c8443a'], [19, '#ffd2c0'], [14, '#d8584a']]) B.line([[8, y], [24, y - 14, 42, y], [60, y + 14, 80, y - 2]], 9, k); });
  D('mushroom-bit', 70, 60, (c, o, B) => { const g = (o.done || 0) * 0.6, k = q => mix(q, '#8a4e1c', g); B.path([[26, 28], [44, 28], [42, 56], [28, 56]], k('#d8c4ac')); B.path([[4, 32], [6, 4, 35, 4], [64, 4, 66, 32], [35, 40, 4, 32]], B.linear(6, 4, 60, 40, k('#fff6ea'), k('#dcc4a4'), k('#a07c5a'))); B.path([[16, 30], [35, 20, 54, 30], [35, 36, 16, 30]], '#8a6446'); });
  D('pineapple-bit', 70, 56, (c, o, B) => { B.path([[10, 16], [60, 10], [54, 46], [22, 50]], '#c88a14'); B.path([[10, 11], [60, 5], [54, 41], [22, 45]], B.linear(10, 6, 56, 44, '#fff2a0', '#ffd23c', '#eaa61c')); for (let i = 0; i < 4; i++) B.line([[20 + i * 10, 14], [26 + i * 7, 38]], 2.6, '#e2a01c'); });
  D('kernels', 60, 40, (c, o, B) => { for (const [x, y] of [[14, 14], [32, 10], [48, 18], [20, 28], [38, 30]]) B.ball(x, y, 9, 7, ['#c98a10', '#ffd23c', '#fff6b0']); });
  D('olive-bit', 50, 36, (c, o, B) => { B.oval(25, 20, 21, 13, '#1c1422').oval(25, 17, 21, 13, '#4a3a58').oval(25, 17, 9, 5.4, '#d8a868').oval(18, 12, 6, 3, '#9a88ac'); });
  D('pepper-bit', 76, 50, (c, o, B) => { c.strokeStyle = '#8a1420'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.ellipse(38, 30, 27, 15, 0, 0.3, 5.6); c.stroke(); c.strokeStyle = '#e8483c'; c.lineWidth = 7; c.beginPath(); c.ellipse(38, 27, 27, 15, 0, 0.3, 5.6); c.stroke(); c.strokeStyle = '#ffa08c'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(38, 25, 27, 15, 0, 3.4, 5); c.stroke(); });
  D('pickle-bit', 60, 44, (c, o, B) => { B.oval(30, 25, 26, 15, '#2f6a24').oval(30, 20, 26, 15, '#6fae3c').oval(30, 20, 20, 11, '#cfe88c'); for (let i = 0; i < 6; i++) { const f = i / 6 * TAU; B.oval(30 + Math.cos(f) * 11, 20 + Math.sin(f) * 6, 3, 2, o.seeds ? '#fffbe0' : '#a8c85c'); } });
  D('banana-bit', 60, 44, (c, o, B) => { B.oval(30, 25, 25, 15, '#c99a3c').oval(30, 20, 25, 15, '#fff0b8').oval(30, 20, 16, 9, '#ffe08a'); for (let i = 0; i < 3; i++) B.oval(24 + i * 6, 20 + (i & 1) * 3, 2, 1.6, '#8a5a2a'); });
  D('mallow-bit', 56, 52, (c, o, B) => { B.path([[8, 16], [8, 38], [28, 52, 48, 38], [48, 16]], B.linear(8, 14, 48, 44, '#ffffff', '#fbe4ea', '#d8b0c0')); B.oval(28, 16, 20, 10, '#ffffff').oval(24, 14, 10, 4, '#fff6fa'); });
  D('guava-bit', 60, 44, (c, o, B) => { B.path([[8, 14], [46, 8], [54, 30], [18, 40]], '#5c0f1c'); B.path([[8, 9], [46, 3], [54, 25], [18, 35]], B.linear(8, 4, 52, 34, '#e8606c', '#a82434', '#7a1424')); B.line([[14, 12], [42, 8]], 4, '#ffa8ac'); });
  D('cherry', 60, 76, (c, o, B) => { B.line([[30, 44], [32, 20, 48, 4]], 4, '#4f7a2c'); B.ball(29, 52, 21, 20, ['#6a0a1c', '#d81c3c', '#ff9aa8']); B.oval(22, 44, 5, 4, '#ffe4e8'); });
  D('cookie-bit', 80, 64, (c, o, B) => { B.oval(40, 38, 35, 23, '#1c1214').oval(40, 34, 35, 23, '#fff6ee').oval(40, 28, 35, 23, '#38262a').oval(38, 26, 28, 17, '#4e383c'); for (let i = 0; i < 8; i++) { const f = i / 8 * TAU; B.oval(39 + Math.cos(f) * 20, 26 + Math.sin(f) * 12, 2.6, 2, '#7a5c60'); } });
  D('heart-bit', 70, 64, (c, o, B) => { const p = dy => [[35, 60 + dy], [2, 34 + dy, 6, 16 + dy], [16, -2 + dy, 35, 16 + dy], [54, -2 + dy, 64, 16 + dy], [68, 34 + dy, 35, 60 + dy]]; B.path(p(2), '#7a1030').path(p(-2), B.linear(6, 4, 60, 56, '#ff9fb8', '#e8385c', '#b81c44')); B.oval(19, 17, 7, 5, '#ffe0e8'); });
  D('crispy', 130, 80, (c, o, B) => { const g = o.done || 0, k = mix('#ffe9cc', '#e2962e', g), d = mix(k, '#6a2c08', 0.5), l = mix(k, '#ffffff', 0.5); if (o.ball > 0.5) { B.shade(65, 72, 36, 8, 0.45); B.ball(65, 40, 34, 31, [d, k, l]); return; } B.shade(65, 70, 56, 8, 0.4); B.oval(65, 45, 61, 27, d).oval(65, 36, 61, 27, k); B.dots(44, 9, (i, a, b, e) => { const f = a * TAU, r = Math.sqrt(b); B.oval(65 + Math.cos(f) * 60 * r, 37 + Math.sin(f) * 27 * r, 4 + e * 6, 3 + e * 3, i % 3 ? l : mix(k, d, 0.5), e * 3); }); });

  /* ---------- What lies in a burger, as wide as the bread ---------- */

  const row = (name, art, n, w, o, turn) => D(name, 260, 110, (c, q, B) => { for (let i = 0; i < n; i++) { const f = i / n * TAU + 0.4; B.dish(art, 130 + Math.cos(f) * 74, 52 + Math.sin(f) * 22, w, turn ? f : 0, o); } B.dish(art, 130, 56, w, 0.2, o); });
  row('pickles', 'pickle-bit', 6, 78); row('bacon-row', 'bacon-bit', 4, 130); row('avocado-row', 'avocado-slice', 6, 104); row('mushroom-row', 'mushroom-bit', 6, 78); row('papita-row', 'fries', 3, 140, { done: 1 }); row('maduro-row', 'tajada', 5, 118);
  D('pineapple-ring', 200, 120, (c, o, B) => { for (const [y, k, l] of [[66, '#c98a10', 0], [56, '#ffd84a', 1]]) { c.strokeStyle = k; c.lineWidth = 40; c.beginPath(); c.ellipse(100, y, 68, 32, 0, 0, TAU); c.stroke(); if (l) for (let i = 0; i < 14; i++) { const f = i / 14 * TAU; B.line([[100 + Math.cos(f) * 52, y + Math.sin(f) * 24], [100 + Math.cos(f) * 84, y + Math.sin(f) * 40]], 3, '#eaa61c'); } } });

  /* ---------- The three ---------- */

  const drum = (B, x, y, rx, ry, h, side, top) => { B.path([[x - rx, y], [x - rx, y + h], [x - rx, y + h + ry * 1.3, x, y + h + ry * 1.3], [x + rx, y + h + ry * 1.3, x + rx, y + h], [x + rx, y]], B.linear(x - rx, y, x + rx, y + h, ...side)); B.oval(x, y, rx, ry, B.linear(x - rx, y - ry, x + rx, y + ry, ...top)); };
  const steam = (B, x, y) => { for (const [a, b] of [[-26, 0], [4, -12], [32, 2]]) B.line([[x + a, y + b], [x + a - 12, y + b - 16, x + a, y + b - 30], [x + a + 11, y + b - 44, x + a, y + b - 58]], 5, 'rgba(255,248,240,.34)'); };

  D('own-pizza', 400, 270, (c, o, B) => {
    const base = pick('pizza', o, 'salsa')[0] || ['', '', '#c8362a'], cheese = pick('pizza', o, 'queso'), tops = pick('pizza', o, 'encima'), k = base[2]; B.shade(200, 214, 190, 40, 0.5); B.dish('platter', 200, 156, 400); drum(B, 200, 140, 168, 74, 9, ['#e8b062', '#c07a30', '#8a4e1c'], ['#f8cf86', '#d9944a', '#b0682a']);
    B.oval(200, 141, 146, 61, mix(k, '#2a0a08', 0.3)).oval(200, 140, 143, 59, B.linear(60, 90, 340, 200, mix(k, '#ffffff', 0.25), k, mix(k, '#2a0a08', 0.18))); B.dots(16, 31, (i, a, b, d) => { const f = a * TAU, r = Math.sqrt(b) * 0.9; B.oval(200 + Math.cos(f) * 134 * r, 140 + Math.sin(f) * 54 * r, 8 + d * 8, 3 + d * 3, mix(k, i & 1 ? '#ffffff' : '#2a0a08', 0.2)); });
    cheese.forEach((q, j) => { const m = q[2]; if (!j) B.oval(200, 140, 132, 53, mix(m, k, 0.28)); B.dots(j ? 30 : 46, 9 + j * 5, (i, a, b, d) => { const f = a * TAU, r = Math.sqrt(b) * 0.95; B.oval(200 + Math.cos(f) * 134 * r, 140 + Math.sin(f) * 54 * r, 8 + d * 13, 4 + d * 5, i % 5 === 0 && q[0] !== 'azul' ? mix(m, '#c8641c', 0.45) : i & 1 ? m : mix(m, '#ffffff', 0.5)); if (q[0] === 'azul' && i % 3 === 0) B.oval(200 + Math.cos(f) * 134 * r, 140 + Math.sin(f) * 54 * r, 4, 2.4, '#5f86a8'); }); });
    const n = tops.length ? Math.max(12, Math.min(20, 9 + tops.length * 3)) : 0, L = []; for (let i = 0; i < n; i++) { const f = i * 2.39996, r = Math.sqrt((i + 0.6) / n) * 0.93; L.push([200 + Math.cos(f) * 128 * r, 138 + Math.sin(f) * 51 * r, tops[i % tops.length], f]); } L.sort((a, b) => a[1] - b[1]); for (const [x, y, q, f] of L) B.dish(q[2][0], x, y, q[2][1] * 0.6, q[0] === 'huevo' ? 0 : Math.sin(f * 7) * 0.7, q[2][2]);
    for (let i = 0; i < 4; i++) { const f = i / 4 * Math.PI + 0.3; B.line([[200 - Math.cos(f) * 164, 140 - Math.sin(f) * 71], [200 + Math.cos(f) * 164, 140 + Math.sin(f) * 71]], 2.6, 'rgba(90,36,10,.42)'); } steam(B, 200, 82);
  });

  const cupcake = (B, x, y, o) => {
    const c = B.c, cake = (pick('cupcakes', o, 'masa')[0] || ['', '', '#f7dc9c'])[2], k = (pick('cupcakes', o, 'crema')[0] || ['', '', '#ff9fb8'])[2], top = pick('cupcakes', o, 'encima')[0], rain = pick('cupcakes', o, 'lluvia')[0], d = mix(k, '#4a2030', 0.28), l = mix(k, '#ffffff', 0.65);
    B.path([[x - 46, y - 16], [x + 46, y - 16], [x + 34, y + 38], [x, y + 46, x - 34, y + 38]], B.linear(x - 46, y, x + 46, y + 40, '#ffd0da', '#d86a88', '#8c2c4c')); for (let j = -3; j < 4; j++) B.line([[x + j * 12, y - 12], [x + j * 9, y + 38]], 3, 'rgba(255,236,240,.5)'); B.ball(x, y - 18, 51, 17, [mix(cake, '#4a1c08', 0.45), cake, mix(cake, '#ffffff', 0.4)]);
    B.ball(x, y - 32, 50, 22, [d, k, l]); B.ball(x - 2, y - 52, 38, 19, [d, k, l]); B.ball(x, y - 70, 23, 14, [d, k, l]); for (const [w, h] of [[46, 28], [34, 48]]) B.line([[x - w * 0.8, y - h], [x, y - h + 16, x + w * 0.8, y - h - 3]], 3.6, d);
    if (rain) { const q = rain[2]; if (rain[0] === 'sirope') B.line([[x - 40, y - 38], [x - 26, y - 14, x - 14, y - 40], [x, y - 64, x + 12, y - 38], [x + 24, y - 14, x + 40, y - 40]], 6, q).line([[x - 22, y - 62], [x - 8, y - 46, x + 4, y - 64], [x + 14, y - 74, x + 22, y - 58]], 5, q); else B.dots(rain[0] === 'cacao' ? 34 : 20, x | 0, (i, a, b, e) => { const h = b * 48, w = 46 - h * 0.55, X = x - w + a * 2 * w, Y = y - 24 - h; if (rain[0] === 'cacao') B.oval(X, Y, 2.4, 1.8, q); else if (rain[0] === 'mani') B.oval(X, Y, 5, 3.4, i & 1 ? q : mix(q, '#ffffff', 0.4), e * 3); else if (rain[0] === 'estrellitas') B.path([[X, Y - 6], [X + 2, Y - 2], [X + 6, Y], [X + 2, Y + 2], [X, Y + 6], [X - 2, Y + 2], [X - 6, Y], [X - 2, Y - 2]], q); else B.line([[X, Y], [X + 3 + e * 3, Y + (e - 0.5) * 9]], rain[0] === 'coco' ? 3 : 4, rain[0] === 'coco' ? i & 1 ? '#ffffff' : '#e8e0d8' : ['#d8486f', '#5f9ad8', '#ffe07a', '#ffffff'][i & 3]); }); }
    if (top) B.dish(top[2][0], x + 1, y - 90, top[2][1] * 0.86, 0, top[2][2]);
  };
  D('own-tacos', 400, 270, (c, o, B) => {
    const P = id => pick('tacos', o, id), end = P('final'), look = { shut: 1, tone: (P('tortilla')[0] || ['', '', '#f7dca0'])[2], in: [...P('relleno'), ...P('fresco'), ...P('queso')].map(q => q[2]), sauce: P('salsa').map(q => q[2]), green: end.some(q => q[0] === 'cilantro') ? 1 : 0 };
    B.dish('platter', 200, 160, 396); for (const [x, y, w] of [[104, 118, 172], [296, 118, 172], [200, 154, 186]]) B.dish('taco', x, y, w, 0, look); if (end.some(q => q[0] === 'limon')) B.dish('lemon-half', 338, 192, 58).dish('lemon-half', 300, 212, 58, 0.2); if (look.green) B.dish('cilantro', 66, 200, 52);
  });
  D('own-cupcakes', 400, 270, (c, o, B) => { B.dish('plate', 200, 170, 380); for (const [x, y] of [[96, 160], [304, 160], [200, 184]]) cupcake(B, x, y, o); });

  D('own-burger', 400, 270, (c, o, B) => {
    const P = id => pick('hamburguesa', o, id), bread = P('pan')[0] || OWN_FOOD.hamburguesa.parts[0].of[0], meats = P('carne'), cheese = P('queso'), inside = P('dentro'), sauces = P('salsa'), bun = bread[2][0] === 'bun', L = [], put = (art, w, h, look, dy) => L.push({ art, w, h, look, dy: dy || 0 }), half = part => bun ? Object.assign({ part }, bread[2][1]) : bread[2][1];
    // From below: the bread, green, meat with its cheese, all the rest, sauce, bread
    put(bread[2][0], bun ? 220 : 216, bun ? 20 : 19, half('low'), bun ? 0 : 6); const add = q => put(q[2][0], q[2][1] * 0.94, q[2][2] * (q[0] === 'lechuga' ? 1.2 : 1.9), q[2][3]); inside.filter(q => q[0] === 'lechuga').forEach(add); (meats.length ? meats : [null]).forEach((m, i) => { if (m) put(m[2][0], 206, 24, m[2][1]); (meats.length > 1 ? cheese.slice(i, i + 1) : cheese).forEach(q => put('cheese-slice', 210, 8, { color: q[2] })); }); inside.filter(q => q[0] !== 'lechuga').forEach(add);
    sauces.forEach((q, i) => L.push({ sauce: q[2], h: 4, i })); put(bread[2][0], bun ? 224 : 216, bun ? 0 : 18, half('top'), bun ? 2 : 0);
    const tall = L.reduce((a, q) => a + q.h, 0) + (bun ? 74 : 26), k = Math.min(1.08, 176 / tall); B.dish('plate', 200, 176, 390); B.dish('fries', 326, 190, 116, 0.3, { done: 1 }); c.save(); c.translate(176, 214); c.scale(k, k); let y = -14;
    L.forEach((q, i) => { if (q.sauce) { const s = i * 1.7; B.path([[-96, y - 4], [0, y - 26, 96, y - 4], [88, y + 10], [74 + 6 * Math.sin(s), y + 26 + q.i * 3, 62, y + 8], [30, y + 14], [14, y + 30 - q.i * 4, 0, y + 14], [-30, y + 14], [-48, y + 28 + q.i * 2, -60, y + 9], [-86, y + 8]], q.sauce); y -= q.h; return; } const H = KitchenArt.size(q.art)[1] * q.w / KitchenArt.size(q.art)[0], last = i === L.length - 1; B.dish(q.art, 0, y - H * (bun && last ? 0.32 : 0.08) + q.dy, q.w, 0, q.look); y -= q.h; });
    c.restore(); steam(B, 176, Math.max(66, 200 - tall * k));
  });
})();
