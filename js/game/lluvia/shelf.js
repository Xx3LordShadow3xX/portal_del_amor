/* ========================================
   THE RAIN SONG / PICTURES FOR THE SHELF (js/game/lluvia/shelf.js)
   A little picture of everything she can have, painted by the same brushes as the evening itself.

     LluviaShelf.paint(canvas, kind, id)     kind and id as in LLUVIA_SHOP (js/data/lluvia.js)
     LluviaShelf.song(canvas, id)            the evening of a song: its colour, and its first drops
   ======================================== */

window.LluviaShelf = (function () {
  const N = {}, { lerp, clamp, Noise, glyph } = WOL, DOT = glyph('·'), LINE = glyph('|'), hex = WOL.Color.hex;
  function lay(fb, src, ox, oy) { ox = Math.round(ox); oy = Math.round(oy); for (let r = 0; r < src.rows; r++) for (let c = 0; c < src.cols; c++) { const s = r * src.cols + c, p = src.cov[s], q = src.lov[s]; if (p < 0.02 && q < 0.02 && !src.gl[s] || !fb.inside(c + ox, r + oy)) continue; const d = (r + oy) * fb.cols + c + ox; fb.halves(d, src.br[s], src.bg[s], src.bb[s], p, src.lr[s], src.lg[s], src.lb[s], q); if (src.gl[s]) fb.ink(d, src.gl[s], src.ir[s], src.ig[s], src.ib[s], src.ia[s], 0); } }
  // A piece of the evening behind it: warm above, dark wood below, rain
  function evening(m, [r, g, b], wood) {
    const fb = m.fb, n = fb.rows, low = Math.round(n * 0.74); for (let y = 0; y < n; y++) for (let x = 0; x < fb.cols; x++) { const i = y * fb.cols + x, d = Math.hypot((x / fb.cols - 0.5) * 1.5, y / n - 0.42), k = clamp(1 - d * 1.5, 0, 1), f = 0.88 + 0.24 * Noise.hash2(x >> 1, y), C = wood && y >= low ? [0.24 * f, 0.1 * f, 0.13 * f] : [lerp(0.16, 0.5, k) * r * f, lerp(0.05, 0.14, k) * g * f, lerp(0.17, 0.27, k) * b * f]; fb.halves(i, ...C, 1, C[0] * 0.95, C[1] * 0.95, C[2] * 0.95, 1); if (Noise.hash2(x, y + 40) > 0.9 && y < low) fb.ink(i, Noise.hash2(x, y) > 0.5 ? LINE : DOT, 0.9 * r, 0.5 * g, 0.66 * b, 0.4, 0); }
  }
  function mini(canvas, cols, rows) { const m = new WOL.Mini(canvas, { cols, rows, size: 0.5 * Weather.renderer.dpr * 4 / Weather.renderer.atlas.cw }); m.S.G = { u: 1, W: cols, H: rows * m.S.aspect }; return m; }
  const falling = (S, id) => { const T = LluviaTrack(S, { bowls: [], over: -1 }, []); T.style = id; return [T, LluviaTrack.COLOURS[id].map(hex)]; };
  N.paint = function (canvas, kind, id) {
    const m = mini(canvas, 40, 19), { S, fb } = m, a = S.aspect, H = S.G.H, A = LluviaArt(S); m.clear(); evening(m, [1, 1, 1], kind !== 'drops' && kind !== 'lights');
    if (kind === 'bowls') for (const [k, w, x, y] of [[id === 'mezcla' ? 1 : 0, 20, 27, 0.7], [3, 25, 14, 0.94]]) { const b = A.bowl(k, w, id); lay(fb, b.fb, x - b.cx, (H * y - b.foot) / a); }
    else if (kind === 'drops') { const [T, C] = falling(S, id); for (const [k, x, y, r] of [[1, 8, 0.38, 3.5], [2, 32, 0.4, 3.7], [0, 20, 0.68, 5.6]]) T.one(fb, x, H * y, r, C[k], 1); }
    else if (kind === 'lights') { const L = LluviaLights(S, 1); if (id === 'velitas') { L.candle(fb, 9, H * 0.6, 0.85, 1, 1); L.candle(fb, 32, H * 0.66, 0.95, 2, 2); L.candle(fb, 20, H * 0.8, 1.35, 3, 3); } else if (id === 'guirnalda') for (let r = 0; r < 2; r++) for (let i = 0; i <= 80; i++) { const e = i / 80, y = H * (0.12 + r * 0.38) + 9 * 4 * e * (1 - e) * (1 - r * 0.2); L.dot(fb, Math.floor(e * 40), Math.floor(y / a * 2), [0.24, 0.08, 0.15], 1); if (i % 20 === 10) L.bulb(fb, e * 40, y + 2.6, 1.15, L.BULBS[(i / 20 + r | 0) % 4], 1); } else if (id === 'faroles') { L.lantern(fb, 28, H * 0.34, 6.4, L.PAPER[1], 0, 2); L.lantern(fb, 13, H * 0.48, 9, L.PAPER[0], 0, 1); } else { const [T] = falling(S, 'corazones'); L.halo(fb, 20, H * 0.48, 19, [1, 0.3, 0.42], 0.6); T.one(fb, 20, H * 0.54, 8.6, [1, 0.36, 0.48], 1); } }
    else if (kind === 'cushions') { const c = A.cushion(id, 0.6); lay(fb, c, 1, (H * 0.92 - 14.4) / a); }
    else { const g = A.guitar(37, 0.42, id); lay(fb, g.fb, (40 - g.w) / 2, (H - g.h * a) / 2 / a); }
    m.show();
  };
  N.song = function (canvas, id, shut) {
    const s = LLUVIA_SONGS.find(q => q.id === id), m = mini(canvas, 29, 15), { S, fb } = m, H = S.G.H; m.clear(); evening(m, shut ? [0.5, 0.5, 0.62] : s.tint.map(v => v * v), false); const [T, C] = falling(S, LluviaBag.with('drops')), from = s.bowls[0].at;
    for (const n of s.bowls.slice(0, 5).reverse()) { const e = (n.at - from) / s.meter / 2; T.one(fb, 3.5 + n.k * 5.5, H * (0.86 - e * 1.05), 2.7 - e * 0.7, shut ? [0.36, 0.24, 0.42] : C[n.k], shut ? 0.8 : 1); } m.show();
  };
  return N;
})();
