/* ========================================
   KITCHEN / FOOD
   Everything that can lie on the table of the kitchen: what goes in, what one works with, and
   every dish when it is ready. Drawn once with a brush, then written in characters (ChessSets.typed),
   like the pieces of the chess board.

     KitchenArt.get(name, width, o)  -> a canvas, width in real pixels. Kept, so ask every frame
          o: numbers and texts that change the picture, like { done: 0.5 } or { color: '#fff' }. Few steps, please
     KitchenArt.size(name)           [width, height] it was drawn in
     KitchenArt.draw(c, name, o)     with the brush only, into a context of that size
     KitchenArt.define(name, w, h, (c, o, B) => ...)
     KitchenArt.has(name)

   B, the brushes: light comes from the upper left, always.
     B.ball(x, y, rx, ry, [dark, main, light])   B.box(x, y, w, h, r, tones)   B.oval(x, y, rx, ry, colour)
     B.line(points, width, colour)   B.path(points, colour)   B.dots(n, seed, (i, a, b, c) => ...)
     B.shade(x, y, rx, ry, k)  the shadow under a thing        B.dish(name, x, y, w, turn)   another picture in this one
   ======================================== */

const KitchenArt = (function () {
  let held = 0; const N = {}, arts = {}, store = new Map(), MOST = 4e7,  TAU = Math.PI * 2, rnd = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const mixHex = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }; N.mix = mixHex; N.rnd = rnd;
  function brushes(c) {
    const B = { c, mix: mixHex, rnd };
    B.oval = (x, y, rx, ry, col, turn) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn || 0, 0, TAU); c.fill(); return B; };
    B.ball = (x, y, rx, ry, [d, m, l], turn) => { c.save(); c.translate(x, y); c.rotate(turn || 0); c.scale(1, ry / rx); const g = c.createRadialGradient(-rx * 0.35, -rx * 0.45, rx * 0.05, 0, 0, rx * 1.05); g.addColorStop(0, l); g.addColorStop(0.42, m); g.addColorStop(1, d); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); return B; };
    B.box = (x, y, w, h, r, t) => { const g = c.createLinearGradient(x, y, x + w * 0.25, y + h); if (!Array.isArray(t)) c.fillStyle = t; else { g.addColorStop(0, t[2]); g.addColorStop(0.45, t[1]); g.addColorStop(1, t[0]); c.fillStyle = g; } c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); return B; };
    B.line = (p, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => i ? q.length > 2 ? c.quadraticCurveTo(q[0], q[1], q[2], q[3]) : c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); return B; };
    B.path = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach((q, i) => i ? q.length > 2 ? c.quadraticCurveTo(q[0], q[1], q[2], q[3]) : c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); return B; };
    B.dots = (n, seed, fn) => { for (let i = 0; i < n; i++) fn(i, rnd(i, seed), rnd(i, seed + 1), rnd(i, seed + 2)); return B; };
    B.inside = (x, y, rx, ry, fn) => { c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip(); fn(); c.restore(); return B; };
    B.shade = (x, y, rx, ry, k) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, rx * 0.5, 0, 0, rx); g.addColorStop(0, 'rgba(30,8,14,' + (k || 0.5) + ')'); g.addColorStop(1, 'rgba(30,8,14,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); return B; };
    B.dish = (name, x, y, w, turn, o) => { const a = arts[name], k = w / a.w; c.save(); c.translate(x, y); c.rotate(turn || 0); c.scale(k, k); c.translate(-a.w / 2, -a.h / 2); a.fn(c, o || {}, brushes(c)); c.restore(); return B; };
    B.linear = (x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
    return B;
  }
  N.define = (name, w, h, fn) => { arts[name] = { w, h, fn }; }; N.has = n => !!arts[n]; N.size = n => [arts[n].w, arts[n].h]; N.names = () => Object.keys(arts);
  N.draw = (c, name, o) => arts[name].fn(c, o || {}, brushes(c));
  // Kept by what it looks like. What has not been asked for lately goes first, and there is an end to the room they take (MOST, in pixels)
  N.get = function (name, width, o) {
    const a = arts[name], w = Math.max(8, Math.round(width)), key = name + '|' + w + '|' + (o ? JSON.stringify(o) : ''); let s = store.get(key); if (s) { store.delete(key); store.set(key, s); return s; } if (!a) return null;
    const h = Math.max(8, Math.round(w * a.h / a.w)); s = document.createElement('canvas'); s.width = w; s.height = h; const c = s.getContext('2d', { willReadFrequently: true }); c.scale(w / a.w, h / a.h); a.fn(c, o || {}, brushes(c)); const img = c.getImageData(0, 0, w, h); const fine = w < N.cell * 26 ? 0.8 : 1, cell = Math.max(3, Math.round(N.cell * fine)); step(img, cell / 2); ChessSets.typed(img, cell, N.look); c.putImageData(img, 0, 0); store.set(key, s); held += w * h; while (store.size > 420 || held > MOST && store.size > 40) { const k = store.keys().next().value, old = store.get(k); held -= old.width * old.height; store.delete(k); } return s;
  };
  // The same hand as everything else in the house: letters as large as those of the room, edges in steps
  // of half a letter, and the light of the candles on it
  N.cell = 5; N.look = { between: 0.72, ink: 1.22, own: 0.46 }; N.light = [0.98, 0.89, 0.78];
  function step(img, q) {
    const { width: W, height: H, data: D } = img, [lr, lg, lb] = N.light; for (let j = 0; j * q < H; j++) for (let i = 0; i * q < W; i++) {
      const x0 = Math.round(i * q), x1 = Math.min(W, Math.round((i + 1) * q)), y0 = Math.round(j * q), y1 = Math.min(H, Math.round((j + 1) * q)); let a = 0, r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * W + x) * 4, v = D[k + 3]; n++; a += v; r += D[k] * v; g += D[k + 1] * v; b += D[k + 2] * v; } if (!a) continue;
      const m = a / n, o = m > 150 ? 255 : m < 70 && m < 60 ? Math.round(m) : m; r = r / a * lr; g = g / a * lg; b = b / a * lb; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * W + x) * 4; D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = o; }
    }
  }
  // The same, for something a step has drawn by itself: x, y, w, h in real pixels
  N.type = (c, x, y, w, h) => { x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); w = Math.min(c.canvas.width - x, Math.ceil(w)); h = Math.min(c.canvas.height - y, Math.ceil(h)); if (w < 8 || h < 8) return; const img = c.getImageData(x, y, w, h); step(img, N.cell / 2); ChessSets.typed(img, N.cell, N.look); c.putImageData(img, x, y); };
  N.forget = () => { store.clear(); held = 0; };
  return N;
})();
