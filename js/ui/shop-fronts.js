/* ========================================
   UI / SHOP FRONTS
   The three little shops of the street, seen from outside (js/ui/shop.js):
   a house with a chimney, one with ears, one with a cornice. What stands in
   the lit window are real things of the shop.

     const f = ShopFronts(canvas, 'casa');   f.tick(t)
   ======================================== */

const ShopFronts = (function () {
  const COLS = 64, ROWS = 36;
  // wall, its shade, frame, stripes of the awning, door; things: [id, x, cells per cm, y above the sill]
  const LOOK = {
    casa: { wall: '#a9714b', dark: '#7e4d35', frame: '#f3dcb8', a: '#d8486c', b: '#fff0e2', door: '#8c3a4c', roof: '#6d3a40', things: [['sofa-rose', 6.6, 0.1, 0], ['lamp-paper', 26.4, 0.105, 0]], out: ['plant-monstera', 0.6, 0.082] },
    mascotas: { wall: '#4d938e', dark: '#336b6b', frame: '#ffe9c4', a: '#efb048', b: '#fff4dd', door: '#c56a3e', roof: '#2f5f63', things: [['cat-tree', 7, 0.1, 0], ['dog-bed', 18.6, 0.105, 0], ['yarn', 29.4, 0.12, 0]], out: ['pet-bowls', 0.8, 0.13] },
    ropa: { wall: '#8a4a7c', dark: '#64325c', frame: '#ffdfe6', a: '#f29ab7', b: '#fff1f3', door: '#4f2a55', roof: '#54284f', things: [['rail-hers', 6.4, 0.082, 0], ['rail-his', 20.6, 0.082, 0]], out: ['lemon-tree', 0.2, 0.075] }
  };
  const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const poly = (c, p, f) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };

  // What makes each one known from afar
  const TOP = {
    casa(c, q, t) {
      box(c, 34, 1.5, 5, 10, 0.4, '#8a4a44'); box(c, 33.3, 1.2, 6.4, 1.8, 0.4, '#f7f1ee');
      for (let i = 0; i < 3; i++) { const u = (t * 0.16 + i / 3) % 1; c.globalAlpha = 0.5 * (1 - u); disc(c, 36.5 + Math.sin(u * 5 + i) * 1.4 + u * 2, 1 - u * 5 + 2, 1 + u * 1.6, '#f6e6ea'); } c.globalAlpha = 1;
      poly(c, [[25, 1], [49, 16], [1, 16]], q.roof); poly(c, [[25, 4.6], [42, 15.5], [8, 15.5]], q.wall);
      c.strokeStyle = '#fbf4f2'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(1.8, 15.4); c.lineTo(25, 1.2); c.lineTo(48.2, 15.4); c.stroke();
    },
    mascotas(c, q) {
      for (const s of [1, -1]) { const x = v => 25 + s * v; poly(c, [[x(22), 16], [x(20.5), 0.8], [x(8), 7.4]], q.roof); poly(c, [[x(19.6), 11], [x(18.9), 4.2], [x(12.4), 8]], '#f2a6a0'); }
      c.fillStyle = q.roof; c.beginPath(); c.ellipse(25, 16, 22.6, 10.6, 0, Math.PI, 0); c.fill(); c.fillStyle = q.wall; c.beginPath(); c.ellipse(25, 16.4, 20.6, 8.8, 0, Math.PI, 0); c.fill();
    },
    ropa(c, q) {
      box(c, 3.4, 5, 43.2, 12, 0.5, q.wall); box(c, 1.8, 3.4, 46.4, 2.8, 0.8, q.frame);
      for (let x = 4; x < 47; x += 4.2) disc(c, x + 1, 6.6, 1.5, q.frame);
      for (const x of [5.4, 44.6]) disc(c, x, 2.6, 1.6, q.a);
    }
  };
  // The round sign: a house, a paw, a hanger
  const MARK = {
    casa(c) { poly(c, [[0, -3], [3.4, 0], [-3.4, 0]], '#b02348'); box(c, -2.4, -0.2, 4.8, 3, 0.2, '#b02348'); box(c, -0.7, 1, 1.4, 1.8, 0.2, '#fff3e4'); },
    mascotas(c) { c.fillStyle = '#9c4320'; c.beginPath(); c.ellipse(0, 1.3, 2.1, 1.6, 0, 0, 7); c.fill(); for (const [x, y] of [[-2.6, -0.7], [-0.95, -2.1], [0.95, -2.1], [2.6, -0.7]]) disc(c, x, y, 0.88, '#9c4320'); },
    ropa(c) { c.strokeStyle = '#7a2463'; c.lineWidth = 1.1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(0, -1.9, 0.95, -2.8, 1.2); c.lineTo(0, -0.4); c.moveTo(0, -0.4); c.lineTo(3.4, 2); c.lineTo(-3.4, 2); c.closePath(); c.stroke(); }
  };

  function paint(c, W, H, id, S, t) {
    const q = LOOK[id], G = H - 3.4;
    // The pavement, with the light of the window on it
    c.fillStyle = '#5d3a57'; c.beginPath(); c.ellipse(25, G + 0.4, 25, 2.6, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255, 205, 130, .55)'; c.beginPath(); c.ellipse(19, G + 0.9, 15, 1.5, 0, 0, 7); c.fill();
    TOP[id](c, q, t);
    box(c, 3.4, 15.4, 43.2, G - 15.4, 0, q.wall);
    // Boards
    c.strokeStyle = q.dark; c.globalAlpha = 0.5; c.lineWidth = 0.4; for (let y = 19; y < G; y += 3.2) { c.beginPath(); c.moveTo(3.4, y); c.lineTo(46.6, y); c.stroke(); } c.globalAlpha = 1;
    box(c, 3, G - 2.4, 44, 2.6, 0, q.dark);
    // The window
    const X = 5.6, Y = 21, w = 28, h = G - 4.6 - Y;
    box(c, X - 1, Y - 1, w + 2, h + 2, 0.8, q.frame);
    const glow = c.createRadialGradient(X + w / 2, Y + 4, 1, X + w / 2, Y + h * 0.6, 19); glow.addColorStop(0, '#ffe3a4'); glow.addColorStop(0.55, '#e8ae6c'); glow.addColorStop(1, '#a8623f');
    box(c, X, Y, w, h, 0.3, glow);
    c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
    box(c, X, Y + h - 1.6, w, 1.6, 0, '#a4623f');
    for (const [thing, x, k, up] of q.things) { const it = Catalog.get(thing), p = it && WOL.ItemArt.canvas(S, thing, 1, { t, on: true }); if (p) c.drawImage(p, x, Y + h - 0.9 - up - it.h * k, it.w * k, it.h * k); }
    c.restore();
    c.fillStyle = q.frame; c.fillRect(X - 1.6, Y + h + 0.6, w + 3.2, 1.3);
    // The door
    box(c, 36.4, 22, 8.4, G - 22, 0.8, q.frame); box(c, 37.3, 23, 6.6, G - 23, 0.5, q.door); box(c, 38.3, 24.6, 4.6, 9.4, 2.2, '#ffd996'); disc(c, 38.7, 38.6, 0.55, '#ffe08a');
    WOL.ItemArt.heart(c, 40.6, 29.6, 1.5, '#e0527a');
    box(c, 36, G - 0.8, 9.2, 1.4, 0.3, '#cdb0b8');
    // The awning
    const n = 10, a = 45.6 / n;
    c.fillStyle = 'rgba(40, 10, 30, .32)'; c.fillRect(3.4, 20.6, 43.2, 2.6);
    for (let i = 0; i < n; i++) { const f = i % 2 ? q.b : q.a, x = 2.2 + i * a; poly(c, [[4.4 + i * 4.12, 14.2], [4.4 + (i + 1) * 4.12, 14.2], [x + a, 19.4], [x, 19.4]], f); c.fillStyle = f; c.beginPath(); c.ellipse(x + a / 2, 19.3, a / 2, 1.9, 0, 0, Math.PI); c.fill(); }
    c.fillStyle = 'rgba(255, 255, 255, .22)'; c.fillRect(4.4, 14.2, 41.2, 1.1);
    // The sign
    disc(c, 25, 10.4, 6, q.dark); disc(c, 25, 10.4, 5.2, '#fbe9d6'); c.save(); c.translate(25, 10.4); c.scale(1.18, 1.18); MARK[id](c); c.restore();
    // Little bulbs under the awning, each at its own pace
    for (let i = 0; i < 9; i++) { const l = 0.62 + 0.38 * Math.sin(t * (1.1 + i % 3 * 0.35) + i * 2.1); c.globalAlpha = 0.3 * l; disc(c, 4.6 + i * 5.1, 22.4, 1.5, '#ffd27a'); c.globalAlpha = 0.55 + 0.45 * l; disc(c, 4.6 + i * 5.1, 22.4, 0.62, '#fff2b8'); } c.globalAlpha = 1;
    const it = Catalog.get(q.out[0]), p = it && WOL.ItemArt.canvas(S, it.id, 1, { t, on: true }); if (p) c.drawImage(p, q.out[1], G + 1.2 - it.h * q.out[2], it.w * q.out[2], it.h * q.out[2]);
  }

  return function (canvas, id) {
    const m = new WOL.Mini(canvas, { cols: COLS, rows: ROWS }), P = m.S.painter(COLS, ROWS); canvas.style.width = canvas.style.height = '';
    return { tick(t) { m.clear(); m.fb.blit(P.paint((c, W, H) => { const z = W / 50; c.scale(z, z); paint(c, 50, H / z, id, m.S, t); }, { fill: 0.9, ink: 1.12 }), 0, 0); m.show(); } };
  };
})();
