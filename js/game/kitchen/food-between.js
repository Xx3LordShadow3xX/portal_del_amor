/* ========================================
   KITCHEN / IN BETWEEN
   What things look like while one works on them: cut, rolled, raw, half done. The brushes: food.js.
   Looks that a recipe may ask for (js/data/recipes.js):
     disc   { color, edge, ball 1..0, done, spots, chips, butter }     arepas, pancakes, cookies
     cup    { fill, done, frost, color }        bun   { part: 'raw' 'whole' 'low' 'top', onion }
     taco   { shut }     round { color, fill }  half  { color, done }  cake { done, soak }
   ======================================== */

(function () {
  const D = KitchenArt.define, mix = KitchenArt.mix, TAU = Math.PI * 2;
  const slab = (B, x, y, rx, ry, h, side, top) => { B.path([[x - rx, y], [x - rx, y + h], [x - rx, y + h + ry * 1.3, x, y + h + ry * 1.3], [x + rx, y + h + ry * 1.3, x + rx, y + h], [x + rx, y]], side); B.oval(x, y, rx, ry, top); };
  D('disc', 200, 140, (c, o, B) => {
    const g = o.done || 0, b = o.ball || 0, k = o.color || '#f5dfa6', e = o.edge || k, main = mix(k, e, g * 0.55), dark = mix(mix(k, '#7a4a24', 0.4), e, g * 0.6), light = mix(main, '#ffffff', 0.5), rx = 88 - b * 34, ry = 36 + b * 10, h = 12 + b * 4, y = 74 - b * 6; B.shade(100, y + h + ry * 0.8, rx * 1.08, 14, 0.42);
    if (b > 0.5) B.ball(100, y, rx, ry + 6, [dark, main, light]); else { slab(B, 100, y, rx, ry, h, B.linear(100 - rx, y, 100 + rx, y + h, mix(dark, light, 0.3), dark), B.linear(20, y - ry, 180, y + ry, light, main, mix(main, dark, 0.6))); if (g > 0.4) { c.strokeStyle = mix(main, dark, 0.7); c.lineWidth = 7; c.beginPath(); c.ellipse(100, y, rx - 6, ry - 4, 0, 0, TAU); c.stroke(); } }
    if (o.spots && g) B.dots(11, 5, (i, a, d, s) => { const f = a * TAU, r = Math.sqrt(d) * 0.75; B.oval(100 + Math.cos(f) * rx * r, y + Math.sin(f) * ry * r, 7 + s * 13, 4 + s * 5, mix('#c98a42', '#8a4e1c', s)); });
    if (o.chips) B.dots(9, 9, (i, a, d, s) => { const f = a * TAU, r = Math.sqrt(d) * 0.78; B.dish('chip', 100 + Math.cos(f) * rx * r, y - 4 + Math.sin(f) * ry * r, 24 + s * 6, s * 3); });
    if (o.butter) { B.oval(104, y + 2, 34, 13, 'rgba(255,226,120,.8)'); B.dish('butter', 100, y - 12, 58); }
  });
  D('stick', 80, 50, (c, o, B) => { for (const [y, l] of [[16, 0], [30, 8]]) B.line([[10 + l, y + 4], [66 + l * 0.6, y + 2]], 13, '#cfa85c').line([[10 + l, y], [66 + l * 0.6, y - 2]], 9, '#fbeab4'); });
  for (const [n, ks] of [['cube', ['#e2443a', '#f0604e', '#5fa83c']], ['cube-onion', ['#f6ecf6', '#e3b8dc', '#fffaff']], ['cube-potato', ['#f3cf6c', '#e8bc4e', '#fbe49a']]]) D(n, 60, 46, (c, o, B) => { [[18, 26], [38, 20], [34, 34]].forEach(([x, y], i) => { const k = ks[i]; B.box(x - 9, y - 8, 18, 16, 3, [mix(k, '#401018', 0.4), k, mix(k, '#ffffff', 0.5)]); }); });
  D('ringlet', 50, 36, (c, o, B) => { for (const [x, y] of [[15, 14], [34, 20], [18, 26]]) { c.strokeStyle = '#3f8a3c'; c.lineWidth = 7; c.beginPath(); c.ellipse(x, y, 8, 5, 0, 0, TAU); c.stroke(); c.strokeStyle = '#c4e694'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 1, 8, 5, 0, 0, TAU); c.stroke(); } });
  D('leaf', 60, 46, (c, o, B) => { B.dots(7, 3, (i, a, b, d) => B.oval(12 + a * 36, 10 + b * 26, 9, 6, d > 0.5 ? '#8fcf5c' : '#3f8a34', d * 3)); });
  D('basil', 60, 40, (c, o, B) => { B.path([[4, 24], [26, -4, 56, 16], [40, 42, 4, 24]], B.linear(4, 6, 56, 34, '#a8dc6a', '#4f9a3c', '#27632a')); B.line([[8, 23], [30, 16, 50, 17]], 3, '#c9f08a'); });
  D('pepperoni', 70, 44, (c, o, B) => { B.oval(35, 25, 32, 17, '#7a1518').oval(35, 21, 32, 17, B.linear(6, 6, 64, 38, '#f0705a', '#cf3a2a', '#a02420')); B.dots(8, 7, (i, a, b) => B.oval(16 + a * 38, 13 + b * 16, 3.6, 2.2, '#f7a88a')); });
  D('chunk', 80, 60, (c, o, B) => { B.shade(40, 50, 32, 7, 0.4); B.path([[8, 20], [40, 8], [72, 18], [70, 44], [40, 54], [10, 42]], '#d9c48c'); B.path([[8, 20], [40, 8], [72, 18], [40, 30]], '#fff8dc'); B.path([[8, 20], [40, 30], [40, 54], [10, 42]], '#f3e4b4'); });
  D('corn-bit', 80, 66, (c, o, B) => { B.shade(40, 58, 32, 7, 0.4); B.box(8, 14, 62, 42, 14, ['#c8811c', '#f7c43c', '#fff2a0']); for (let i = 0; i < 12; i++) B.oval(18 + (i % 4) * 12, 24 + (i / 4 | 0) * 11, 5, 5, i % 3 ? '#ffdf6e' : '#f0a92c'); B.oval(68, 35, 8, 20, '#fff4cc'); });
  D('strip', 170, 44, (c, o, B) => { B.box(8, 10, 154, 26, 8, ['#c4502c', '#ff8f60', '#ffc8a8']); for (let i = 0; i < 7; i++) B.line([[22 + i * 21, 13], [30 + i * 21, 32]], 4, '#ffe0cc'); });
  D('strip-green', 170, 40, (c, o, B) => { B.box(8, 10, 154, 22, 7, ['#3f8a34', '#c4e694', '#f4fbdc']); B.line([[14, 30], [156, 30]], 6, '#2d6c30'); });
  D('cup', 130, 140, (c, o, B) => {
    const f = o.fill || 0, g = o.done || 0, r = o.frost || 0, k = o.color || '#ff9fb8'; B.shade(65, 130, 44, 8, 0.45); if (g || f) { const y = 72 - g * 14, h = mix('#f7dc9c', '#e2a04c', g); if (g) B.ball(65, y + 6, 50, 24, [mix(h, '#7a3a14', 0.4), h, mix(h, '#ffffff', 0.45)]); }
    B.path([[14, 64], [116, 64], [100, 126], [65, 134, 30, 126]], B.linear(14, 64, 116, 130, '#ffb4c4', '#c8567a', '#7e2c4c')); for (let i = -3; i < 4; i++) B.line([[65 + i * 14, 68], [65 + i * 10, 126]], 3.4, 'rgba(255,230,236,.5)'); if (!g) { B.oval(65, 64, 51, 16, '#ffd3dc').oval(65, 66, 44, 12, '#a8486a'); if (f) B.oval(65, 78 - f * 12, 44 * (0.8 + f * 0.2), 12, '#f7dc9c').oval(56, 75 - f * 12, 20, 4, '#fff2cc'); }
    if (r) { const d = mix(k, '#7a3040', 0.22), l = mix(k, '#ffffff', 0.6); B.ball(65, 52, 50 * r, 22 * r, [d, k, l]); if (r > 0.4) B.ball(63, 34, 36 * r, 18 * r, [d, k, l]); if (r > 0.75) B.ball(65, 17, 21 * r, 13 * r, [d, k, l]); }
  });
  D('bun', 260, 170, (c, o, B) => {
    const w = o.part || 'whole', on = o.onion || 0, raw = w === 'raw', T = raw ? ['#c9a468', '#f3dcae', '#fff6e0'] : ['#a35f22', '#e2a050', '#ffe0a4'], bits = () => { if (on) B.dots(Math.round(40 * on), 13, (i, a, b, d) => { const f = Math.PI + a * Math.PI, r = Math.sqrt(b); B.oval(130 + Math.cos(f) * 98 * r, (w === 'top' ? 118 : 104) + Math.sin(f) * 74 * r, 10, 5.5, raw ? d > 0.5 ? '#ffffff' : '#ddb8dc' : d > 0.6 ? '#7e3e14' : d > 0.3 ? '#fbe6b8' : '#c67a2c', d * 6); }); };
    if (w === 'low') { B.shade(130, 146, 118, 16, 0.45); slab(B, 130, 96, 118, 34, 22, B.linear(12, 90, 248, 130, '#f3c078', '#d08a3c', '#a05c20'), B.linear(20, 70, 240, 130, '#fff0cc', '#ffe0a8', '#e8bc7c')); return; }
    if (w !== 'top') B.shade(130, 144, 116, 16, 0.45); B.path([[12, 118], [6, 14, 130, 12], [254, 14, 248, 118], [240, 146, 130, 148], [20, 146, 12, 118]], B.linear(40, 14, 220, 150, T[2], T[1], T[0])); if (on) bits(); else if (!raw) B.dots(20, 13, (i, a, b, d) => { const f = Math.PI + a * Math.PI, r = Math.sqrt(b); B.oval(130 + Math.cos(f) * 90 * r, 104 + Math.sin(f) * 70 * r, 6, 3.6, '#fff6dc', d * 3); });
  });
  D('taco', 240, 170, (c, o, B) => {
    const s = o.shut || 0, fill = () => B.dots(26, 6, (i, a, b, d) => B.oval(52 + a * 136, 74 + b * 26 - s * 26 + Math.abs(a - 0.5) * 50 * s, 15, 9, ['#8a4e28', '#5fa83c', '#e2443a', '#fff0a4', '#a8683e'][i % 5], d * 2)); B.shade(120, 146, 104, 16, 0.4);
    if (s < 0.5) { B.oval(120, 98, 112, 46, '#b98a4a').oval(120, 92, 112, 46, '#f7dca0'); B.dots(12, 27, (i, a, b, d) => { const f = a * TAU, r = Math.sqrt(b) * 0.88; B.oval(120 + Math.cos(f) * 104 * r, 92 + Math.sin(f) * 42 * r, 6 + d * 8, 3 + d * 4, '#d0924a'); }); if (!o.empty) fill(); return; }
    B.path([[20, 130], [26, 26, 124, 26], [220, 28, 222, 130]], '#c98f3e'); fill(); B.path([[16, 144], [18, 52, 118, 50], [218, 52, 224, 144], [120, 156, 16, 144]], B.linear(20, 50, 220, 150, '#ffeab4', '#f3c878', '#cf9444')); B.dots(8, 4, (i, a, b, d) => B.oval(48 + a * 146, 88 + b * 48, 8 + d * 8, 4 + d * 4, '#c98a3c'));
  });
  // Dough with what goes inside; o.open 1..0: how far the upper half still stands up
  D('round', 420, 300, (c, o, B) => {
    const k = o.color || '#f3c95c', u = o.open === undefined ? 1 : o.open, d = mix(k, '#7a4414', 0.4), l = mix(k, '#ffffff', 0.5), g = B.linear(40, 60, 380, 260, l, k, mix(k, d, 0.6)); B.shade(210, 168, 196, 116, 0.35); c.save(); c.beginPath(); c.rect(0, 156, 420, 150); c.clip(); B.oval(210, 162, 190, 112, d).oval(210, 156, 190, 112, g); c.restore();
    if (u > 0) { c.save(); c.translate(0, 156); c.scale(1, u); c.beginPath(); c.rect(0, -150, 420, 151); c.clip(); B.oval(210, 0, 190, 112, g); c.restore(); }
    B.dots(40, 8, (i, a, b, e) => { const f = a * Math.PI, r = Math.sqrt(b); B.oval(210 + Math.cos(f) * 120 * r, 166 + Math.sin(f) * 62 * r, 15, 9, e > 0.7 ? '#f3d06a' : e > 0.35 ? o.fill || '#8a4e28' : '#6a3418', e * 3); }); if (u < 0) { c.save(); c.translate(0, 156); c.scale(1, -u); c.beginPath(); c.rect(0, 0, 420, 150); c.clip(); B.oval(210, 0, 190, 112, B.linear(40, 0, 380, 110, mix(k, l, 0.4), k, d)); c.restore(); }
  });
  D('half', 220, 140, (c, o, B) => { const g = o.done || 0, k = mix(o.color || '#f3c95c', '#eaa336', g), d = mix(k, '#7a3a0c', 0.45), l = mix(k, '#ffffff', 0.55); B.shade(110, 122, 98, 14, 0.42); B.path([[10, 34], [30, 26, 110, 26], [190, 26, 210, 34], [206, 122, 110, 126], [14, 122, 10, 34]], B.linear(20, 26, 200, 126, l, k, d)); for (let i = 0; i < 10; i++) { const f = 0.24 + i * 0.295, x = 110 + Math.cos(f) * 94, y = 36 + Math.sin(f) * 82; B.oval(x, y, 12, 9, i & 1 ? mix(k, l, 0.5) : mix(k, d, 0.5), f); } B.line([[46, 44], [110, 36, 160, 44]], 8, l); });
  D('cake', 420, 230, (c, o, B) => { const g = o.done || 0, s = o.soak || 0, k = mix(mix('#fbe9b4', '#f0c878', g), '#fff2d4', s * 0.6), d = mix(k, '#8a5220', 0.4); B.shade(210, 214, 196, 16, 0.5); B.path([[52, 56], [368, 56], [408, 160], [404, 212], [16, 212], [12, 160]], '#b9d4de'); B.path([[60, 44 - g * 8], [360, 44 - g * 8], [398, 156 - g * 6], [396, 200], [24, 200], [22, 156 - g * 6]], d); B.path([[60, 44 - g * 8], [360, 44 - g * 8], [398, 156 - g * 6], [22, 156 - g * 6]], B.linear(60, 40, 380, 160, mix(k, '#ffffff', 0.45), k, mix(k, d, 0.35))); B.dots(26, 4, (i, a, b, e) => B.oval(66 + a * 288, 54 + b * 88, 5 + e * 5, 3 + e * 2, mix(k, d, 0.3 + e * 0.3))); if (s) B.line([[30, 204], [392, 204]], 9, '#fffaf0'); });
  D('clock', 130, 130, (c, o, B) => { B.ball(65, 65, 60, 60, ['#8c2744', '#d9526f', '#ffb3c2']); B.ball(65, 65, 48, 48, ['#ead2bc', '#fff6ea', '#ffffff']); for (let i = 0; i < 12; i++) { const f = i / 12 * TAU; B.oval(65 + Math.sin(f) * 39, 65 - Math.cos(f) * 39, i % 3 ? 2.6 : 5, i % 3 ? 2.6 : 5, '#a92d58'); } for (const [v, l, w] of [[o.m || 0, 33, 7], [o.h || 0, 21, 9]]) { const f = v / 12 * TAU; B.line([[65, 65], [65 + Math.sin(f) * l, 65 - Math.cos(f) * l]], w, '#4a1c2c'); } B.oval(65, 65, 6, 6, '#d8486f'); });
  // n things on a tray: for the oven, and out of it
  D('batch', 440, 230, (c, o, B) => { B.dish('tray', 220, 118, 440); const n = o.n || 6, cols = n < 5 ? 2 : 3, rows = Math.ceil(n / cols), w = o.art === 'bun' ? 122 : o.art === 'cup' ? 84 : 104; for (let i = 0; i < n; i++) B.dish(o.art, 220 + (i % cols - (cols - 1) / 2) * (w + 14), 110 + ((i / cols | 0) - (rows - 1) / 2) * 74 - (o.art === 'cup' ? 16 : 0), w, 0, o.look); });
  // A layer that is painted on: o.kind 'oval' or 'box'
  D('smear', 420, 220, (c, o, B) => { const k = o.color || '#ffffff', d = mix(k, '#5a2a18', 0.22), l = mix(k, '#ffffff', 0.55), g = B.linear(20, 10, 400, 210, l, k, mix(k, d, 0.6)); if (o.kind === 'box') B.path([[52, 6], [368, 6], [416, 214], [4, 214]], g); else B.oval(210, 110, 208, 106, g); c.globalCompositeOperation = 'source-atop'; B.dots(o.rice ? 260 : 46, 6, (i, a, b, e) => { const x = 14 + a * 392, y = 8 + b * 204; if (o.rice) B.oval(x, y, 6, 3, e > 0.5 ? '#ffffff' : '#d8ccc0', e * 3); else B.line([[x, y], [x + 22, y - 5 + e * 10, x + 44, y]], 5, e > 0.5 ? l : d); }); c.globalCompositeOperation = 'source-over'; });
})();
