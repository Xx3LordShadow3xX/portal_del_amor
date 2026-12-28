/* ========================================
   ENGINE / ITEM ART
   One drawing per thing from js/data/items.js, used by the shop and by the
   cabin alike.

     WOL.ItemArt.define('lamp-paper', (c, w, h, o) => { ... })
        c is a 2D canvas context in CENTIMETRES: (0, 0) top left of the item's
        box, y down, w and h from the catalog. Normal canvas drawing: paths,
        gradients, fills. Light comes from the upper left, softly.
        o: { t seconds (only for things with fps), on (lamps: lit or not), S,
             thumb (true in the shop: things that need a background bring one) }

     WOL.ItemArt.sprite(S, id, k, { flip, t, on, thin, high }) -> { fb, dx, dy, w, h } or null
        thin, high: squeezed sideways or upwards by that much (1 = as it is)
        k = cells per centimetre (his scale / 175). fb is a FrameBuffer that is
        kept and reused; blit it with its top left at (x + dx, y + dy), where
        x, y in cells is the top left of the item's box.
     WOL.ItemArt.thumb(mini, id, { t, on, stand })   fills a WOL.Mini with the thing, as large as fits
                                                over(c, W, H): painted on top, in cells
                                                stand: down on the lower edge instead of in the middle

   In the cabin one centimetre is about a third of a dot, so a line needs 4 cm
   to be seen and a detail 7. Everything is built from the few brushes below:
   three tones per material, light from the upper left.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { glyph, Color, Noise } = WOL;
  const arts = {}, PAD = 1;
  const A = {};
  A.define = (id, draw, paint) => { arts[id] = draw; draw.paint = paint; };      // paint: how it becomes characters, see SubBuffer.resolve
  // Parts of the house itself: drawn like things, but nobody owns them. sig: what makes one picture differ from the next
  const parts = {}, itemFor = id => parts[id] || Catalog.get(id);
  A.part = (id, it, draw) => { parts[id] = it; arts[id] = draw; };
  A.partOf = id => parts[id] || null;
  A.art = id => arts[id];
  A.has = id => !!arts[id] || !!(Catalog.get(id) || {}).trail || !!(Catalog.get(id) || {}).glow;

  function render(painter, id, item, cols, rows, k, x0, y0, o) {
    return painter.paint(c => {
      c.save(); c.translate(x0, y0);
      const thin = o.thin || 1;
      if (o.flip) { c.translate(item.w * k * thin, 0); c.scale(-1, 1); }
      c.scale(k * thin, k * (o.high || 1)); c.lineCap = c.lineJoin = 'round';
      arts[id](c, item.w, item.h, o);
      c.restore();
      if (o.over) o.over(c, cols, rows * painter.atlas.ch / painter.atlas.cw);
    }, (!o.thumb || item.cover) && arts[id].paint || { fill: 0.9, ink: 1.2 });
  }

  // One store per scene, so nothing outlives a switch
  A.sprite = function (S, id, k, o) {
    const item = itemFor(id);
    if (!item || !arts[id] || !item.w) return null;
    o = Object.assign({ t: 0, on: true, flip: false }, o);
    const high = o.high || 1, thin = o.thin || 1;
    const store = S.itemSprites || (S.itemSprites = new Map()), part = WOL.Stage && WOL.Stage[id], frame = part !== undefined ? 's' + Math.round(part * 48) : o.frame !== undefined ? o.frame : item.fps ? Math.floor(o.t * item.fps) : 0; o.stage = part;          // o.frame: whoever asks knows better when it changes (the screens)
    const key = id + '|' + k.toFixed(4) + '|' + (o.flip ? 1 : 0) + (o.on ? 1 : 0) + '|' + thin.toFixed(2) + '|' + high.toFixed(2) + (o.sig ? '|' + o.sig : '') + (item.rev || '');          // rev: it was changed by her own hand
    let s = store.get(key);
    if (s && s.frame === frame) return s;
    const cols = Math.ceil(item.w * k * thin) + PAD * 2, rows = Math.ceil(item.h * k * high / S.aspect) + PAD * 2;
    if (!s) { s = { painter: S.painter(cols, rows), dx: -PAD, dy: 0, w: item.w * k * thin, h: item.h * k * high / S.aspect }; s.dy = Math.round(s.h) - rows + PAD; store.set(key, s); }
    // Feet rest on a full row
    s.fb = render(s.painter, id, item, cols, rows, k, PAD, (rows - PAD) * S.aspect - item.h * k * high, Object.assign({ S }, o));
    s.frame = frame;
    if (item.screen && o.screen !== undefined && WOL.Shows) { const R = item.screen, x = o.flip ? item.w - R.x - R.w : R.x; WOL.Shows.finish(o.screen, s.fb, [PAD + x * k * thin, rows - PAD + (R.y - item.h) * k * high / S.aspect, R.w * k * thin, R.h * k * high / S.aspect], o.words); }
    return s;
  };

  // The plain drawing at `q` pixels per centimetre, for whoever bends it (the side walls of a room)
  A.canvas = function (S, id, q, o) {
    const it = itemFor(id); if (!it || !arts[id]) return null;
    const store = S.itemPlates || (S.itemPlates = new Map()), t = o.t || 0, frame = o.frame !== undefined ? o.frame : it.fps ? Math.floor(t * it.fps) : 0, key = id + (o.flip ? 1 : 0) + (o.on ? 1 : 0) + (o.sig || '') + (it.rev || '');
    let p = store.get(key);
    if (p && p.frame === frame) return p.canvas;
    if (!p) { p = { canvas: document.createElement('canvas') }; p.canvas.width = Math.ceil(it.w * q); p.canvas.height = Math.ceil(it.h * q); store.set(key, p); }
    const c = p.canvas.getContext('2d'); p.frame = frame;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.canvas.width, p.canvas.height); c.save();
    if (o.flip) { c.translate(p.canvas.width, 0); c.scale(-1, 1); }
    c.scale(q, q); c.lineCap = c.lineJoin = 'round'; arts[id](c, it.w, it.h, Object.assign({ S }, o, { t })); c.restore();
    return p.canvas;
  };

  A.thumb = function (mini, id, o) {
    const item = Catalog.get(id), S = mini.S;
    o = Object.assign({ t: 0, on: true, flip: false, S, thumb: true }, o);
    mini.clear();
    if (item && item.trail) trailThumb(mini, item, o.t);
    else if (item && item.glow) glowThumb(mini, item, o.t);
    else if (arts[id]) {
      const it = item || {}, w = it.w || (id === 'gift-box' ? 96 : 60), high = it.on && it.on[0] === 'rug' ? 2.3 : 1, h = (it.h || (id === 'gift-box' ? 88 : 60)) * high, [cx, cw] = PART[id] || [0, w], k = Math.min((mini.cols - 2) / cw, (mini.rows - 1) * S.aspect / h, mini.cols * 0.031) * (o.fit || 1);
      if (o.under) o.under(mini, k, w * k, h * k);                                      // what is behind it, painted in cells
      const p = mini.itemPainter || (mini.itemPainter = S.painter(mini.cols, mini.rows));
      const fb = render(p, id, Object.assign({}, item, { w, h: h / high }), mini.cols, mini.rows, k, (mini.cols - cw * k) / 2 - cx * k, o.foot ? mini.rows * S.aspect * o.foot - h * k : o.stand ? mini.rows * S.aspect - h * k : (mini.rows * S.aspect - h * k) / 2, Object.assign({ high }, o));
      mini.fb.blit(fb, 0, 0);
    }
    return mini.show();
  };

  // In the shop rugs are seen from higher up (`high`), and long things show only a part of themselves: [from, how much] in cm
  const PART = { 'fairy-lights': [40, 100], 'string-globes': [8, 140], 'garland-pine': [50, 130], 'bunting': [62, 96], 'photo-string': [36, 118], 'ivy-roses': [0, 120], 'lanterns-paper': [58, 168], 'garland-hearts': [54, 128], 'garland-felt': [46, 118] };

  /* Effects made of characters are shown with those characters */
  function trailThumb(m, item, t) {
    const o = item.trail, g = Array.from(o.glyphs).map(glyph), N = 46, fb = m.fb;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), h = Noise.hash2(i, 7), h2 = Noise.hash2(i, 19), a = u * 4.4 + 0.5 - t * 0.7;
      const x = m.cols * (0.88 - 0.76 * u) + (h - 0.5) * m.cols * 0.12, y = m.rows * (0.5 + 0.27 * Math.sin(a) + (h2 - 0.5) * 0.24 + u * o.gravity * 0.02);
      const c = Math.round(x), r = Math.round(y);
      if (!fb.inside(c, r)) continue;
      const col = Color.hex(o.colors[(h * o.colors.length) | 0]), k = 1 - u;
      fb.ink(r * fb.cols + c, g[Math.min(g.length - 1, (u * g.length) | 0)], col[0], col[1], col[2], Math.min(1, 0.25 + k * 1.2), 0, 0);
    }
  }
  function glowThumb(m, item, t) {
    const o = item.glow, g = Array.from(o.glyphs).map(glyph), fb = m.fb, N = Math.round(6 + o.amount * 0.45);
    for (let i = 0; i < N; i++) {
      // A sequence that fills the space evenly without looking like a grid
      const x = (0.5 + i * 0.7549) % 1, y = (0.5 + i * 0.5698) % 1, h = Noise.hash2(i, 23), c = 2 + Math.round(x * (m.cols - 5)), r = 1 + Math.round(y * (m.rows - 3));
      const col = Color.hex(o.colors[(h * o.colors.length) | 0]), a = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.5 + h) + i * 2.4)), big = h > 0.5 ? 2 : 1;
      for (let v = -1; v <= 1; v++) for (let u = -big; u <= big; u++) { const d = Math.hypot(u, v * 1.9) / (big + 0.9); if (d < 1 && fb.inside(c + u, r + v)) fb.back((r + v) * fb.cols + c + u, col[0], col[1], col[2], a * 0.3 * (1 - d)); }
      if (fb.inside(c, r)) fb.ink(r * fb.cols + c, g[big > 1 ? 0 : i % g.length], col[0], col[1], col[2], a, 0, 0);
    }
  }

  /* ---------- Brushes ---------- */

  const WOOD = '#a56a40', OAK = '#c48a55', DARK = '#6d4029', CREAM = '#f2e2c6', LINEN = '#e2cba6', ROSE = '#e0909a', BERRY = '#b83a58', WINE = '#80263f';
  const MOSS = '#7f9a55', PINE = '#3f7048', LEAF = '#5fa052', LIME = '#9cc566', BLUE = '#7f9fc4', NAVY = '#3d5480', GOLD = '#f0c060', BRASS = '#d9a04a', CLAY = '#c9704a', IRON = '#5b5563', INK = '#3a2430';

  const known = new Map();
  // k > 0 towards warm light, k < 0 towards plum shadow. 0.3 is a clear step
  function tone(hex, k) {
    const key = hex + k;
    let s = known.get(key);
    if (!s) {
      const a = hex[0] === '#' ? Color.hex(hex) : hex.match(/\d+/g).map(v => v / 255), b = k > 0 ? [1, 0.94, 0.8] : [0.13, 0.05, 0.15], q = Math.abs(k);
      s = 'rgb(' + a.map((v, i) => Math.round((v + (b[i] - v) * q) * 255)).join(',') + ')';
      known.set(key, s);
    }
    return s;
  }
  const fade = (hex, a) => { const c = Color.hex(hex); return 'rgba(' + c.map(v => Math.round(v * 255)).join(',') + ',' + a + ')'; };
  function grad(c, x0, y0, x1, y1, ...cols) { const g = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; }
  function round(c, x, y, r, ...cols) { const g = c.createRadialGradient(x, y, 0, x, y, r); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; }

  // A piece of every wallpaper, floor and skirting
  const PATTERN = { fill: 0.96, ink: 0.72 };                        // few characters: it is the pattern one wants to see
  for (const it of Catalog.all(i => i.cover)) A.define(it.id, (c, w, h) => WOL.Covers.piece(it.id, c, w, h), PATTERN);

  // Something with four corners: light upper left, shade lower right
  function box(c, x, y, w, h, r, col, k) {
    k = k === undefined ? 1 : k;
    c.fillStyle = grad(c, x, y, x + w * 0.35, y + h, tone(col, 0.3 * k), col, tone(col, -0.38 * k));
    c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill();
  }
  function flat(c, x, y, w, h, col, r) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r || 0); c.fill(); }
  function ball(c, x, y, rx, ry, col, k) {
    k = k === undefined ? 1 : k; ry = ry || rx;
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(-0.4, -0.45, 0.05, -0.1, -0.1, 1.15); g.addColorStop(0, tone(col, 0.42 * k)); g.addColorStop(0.5, col); g.addColorStop(1, tone(col, -0.45 * k));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  }
  function oval(c, x, y, rx, ry, col, turn) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, turn || 0, 0, 7); c.fill(); }
  function shape(c, col, ...p) { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }
  function line(c, wide, col, ...p) { c.strokeStyle = col; c.lineWidth = wide; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
  function bend(c, wide, col, x0, y0, cx, cy, x1, y1) { c.strokeStyle = col; c.lineWidth = wide; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke(); }
  function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.85, y - s * 1.15, x, y - s * 0.42); c.bezierCurveTo(x + s * 0.85, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); c.closePath(); }
  function heart(c, x, y, s, col) { heartPath(c, x, y, s); c.fillStyle = grad(c, x - s, y - s, x + s * 0.6, y + s, tone(col, 0.35), col, tone(col, -0.3)); c.fill(); }
  function star(c, x, y, r, col, n, inner, turn) { n = n || 5; c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2 + (turn || 0), q = i % 2 ? r * (inner || 0.45) : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  // A leaf that starts at x, y and points along `a` (0 = right, down positive); its upper half is brighter
  function leaf(c, x, y, a, long, wide, col) {
    c.save(); c.translate(x, y); c.rotate(a);
    const up = Math.cos(a) >= 0 ? -1 : 1;
    for (const s of [-1, 1]) { c.fillStyle = tone(col, s === up ? 0.24 : -0.24); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(long * 0.45, s * wide, long, 0); c.closePath(); c.fill(); }
    c.restore();
  }
  function flower(c, x, y, r, col, middle, n) { n = n || 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 - 1.2; oval(c, x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.5, r * 0.44, tone(col, 0.2 - 0.36 * (0.5 + 0.5 * Math.sin(a + 0.6))), a); } oval(c, x, y, r * 0.3, r * 0.3, middle || GOLD); }
  function pot(c, x, y, top, bottom, h, col) {   // x = middle, y = rim
    shape(c, grad(c, x - top, y, x + top, y + h * 0.4, tone(col, 0.28), col, tone(col, -0.42)), [x - top * 0.88, y + 4], [x + top * 0.88, y + 4], [x + bottom, y + h], [x - bottom, y + h]);
    box(c, x - top, y, top * 2, Math.max(6, h * 0.24), 2, tone(col, 0.1));
  }
  function halo(c, x, y, r, col, a) { c.fillStyle = round(c, x, y, r, fade(col, a), fade(col, a * 0.35), fade(col, 0)); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  // Never the same twice, and never still
  const waver = (t, i) => 0.55 * Math.sin(t * 5.3 + i * 2.1) + 0.3 * Math.sin(t * 8.9 + i * 4.7) + 0.15 * Math.sin(t * 14.3 + i);
  function flame(c, x, y, s, t, i) {             // y = the wick
    const q = waver(t || 0, i || 0), h = s * (1.9 + 0.35 * q), lean = s * 0.3 * waver((t || 0) * 0.6, (i || 0) + 9);
    halo(c, x, y - h * 0.4, s * 2.3, '#ffb050', 0.4);
    for (const [k, col] of [[1, '#ff9a3c'], [0.62, '#ffe9a8']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.62 * k, y - s * 0.3 * k); c.quadraticCurveTo(x - s * 0.5 * k, y - h * 0.5 * k, x + lean * k, y - h * k); c.quadraticCurveTo(x + s * 0.6 * k, y - h * 0.4 * k, x + s * 0.62 * k, y - s * 0.3 * k); c.quadraticCurveTo(x, y + s * 0.35 * k, x - s * 0.62 * k, y - s * 0.3 * k); c.fill(); }
  }
  function steam(c, x, y, h, t, i) { for (let k = 0; k < 4; k++) { const u = ((t || 0) * 0.35 + k / 4 + i * 0.37) % 1; oval(c, x + Math.sin(u * 5 + i * 2 + (t || 0)) * 4, y - u * h, 2.5 + u * 3, 3 + u * 2.5, 'rgba(255,246,236,' + (0.2 * Math.sin(u * 3.14)) + ')'); } }
  // A framed picture. art draws into its own little space
  function frame(c, x, y, w, h, rim, col, art, mat) {
    box(c, x, y, w, h, 2, col, 1.1);
    const m = mat === undefined ? rim * 0.7 : mat, q = rim + m;
    if (m) flat(c, x + rim, y + rim, w - rim * 2, h - rim * 2, CREAM);
    c.save(); c.beginPath(); c.rect(x + q, y + q, w - q * 2, h - q * 2); c.clip(); c.translate(x + q, y + q); art(c, w - q * 2, h - q * 2); c.restore();
  }
  const legs = (c, y, h, col, ...xs) => xs.forEach(x => box(c, x - 3.5, y, 7, h, 2, col));

  /* ---------- Furniture ---------- */

  const SOFA = ROSE => (c, w, h) => {
    const dark = tone(ROSE, -0.55);
    legs(c, 78, 12, DARK, 22, 95, 168);
    box(c, 12, 3, 166, 66, 24, ROSE, 1.2);
    box(c, 30, 14, 63, 48, 13, tone(ROSE, 0.2)); box(c, 97, 14, 63, 48, 13, tone(ROSE, 0.12)); line(c, 4, dark, [95, 18], [95, 54]);
    flat(c, 28, 50, 134, 6, dark);
    box(c, 28, 54, 66, 18, 7, tone(ROSE, 0.42), 0.7); box(c, 96, 54, 66, 18, 7, tone(ROSE, 0.34), 0.7);
    box(c, 20, 71, 150, 11, 4, tone(ROSE, -0.3));
    box(c, 30, 40, 6, 42, 2, dark, 0.2); box(c, 154, 40, 6, 42, 2, dark, 0.2);
    box(c, 2, 34, 31, 48, 14, tone(ROSE, 0.1), 1.1); box(c, 157, 34, 31, 48, 14, tone(ROSE, -0.05), 1.1);
    oval(c, 16, 43, 11, 6, tone(ROSE, 0.55)); oval(c, 171, 43, 11, 6, tone(ROSE, 0.36));
  };
  A.define('sofa-rose', SOFA(ROSE)); A.define('sofa-velvet', SOFA('#c08a3a'));
  A.define('armchair-moss', (c, w, h) => {
    const dark = tone(MOSS, -0.6);
    legs(c, 92, 14, DARK, 18, 78);
    c.fillStyle = grad(c, 10, 0, 84, 96, tone(MOSS, 0.3), tone(MOSS, -0.08), tone(MOSS, -0.5));
    c.beginPath(); c.moveTo(7, 60); c.bezierCurveTo(1, 20, 12, 2, 48, 2); c.bezierCurveTo(84, 2, 95, 20, 89, 60); c.lineTo(84, 92); c.lineTo(12, 92); c.closePath(); c.fill();
    c.fillStyle = dark; c.beginPath(); c.roundRect(19, 12, 58, 54, 19); c.fill(); box(c, 23, 14, 51, 50, 16, tone(MOSS, 0.2), 1.1);
    for (const [x, y] of [[36, 28], [60, 28], [48, 42]]) oval(c, x, y, 3.6, 3.4, dark);
    flat(c, 20, 57, 56, 9, dark); box(c, 22, 62, 52, 17, 7, tone(MOSS, 0.52), 0.7); flat(c, 22, 79, 52, 4, dark); box(c, 22, 82, 52, 11, 3, tone(MOSS, -0.15));
    flat(c, 21, 50, 5, 42, dark); flat(c, 70, 50, 5, 42, dark);
    box(c, 1, 46, 23, 48, 11, tone(MOSS, 0.06), 1.1); box(c, 72, 46, 23, 48, 11, tone(MOSS, -0.12), 1.1);
    oval(c, 12, 55, 9, 6, tone(MOSS, 0.6)); oval(c, 83, 55, 9, 6, tone(MOSS, 0.38));
  });
  A.define('bed-quilt', (c, w, h, o) => {
    legs(c, 96, 16, DARK, 12, 209);
    box(c, 3, 4, 18, 98, 8, WOOD, 1.1); oval(c, 12, 9, 9, 6, tone(OAK, 0.3));
    box(c, 201, 44, 15, 60, 7, WOOD);
    box(c, 14, 88, 194, 14, 3, tone(WOOD, -0.08));
    box(c, 18, 60, 186, 30, 8, CREAM);
    box(c, 22, 34, 46, 28, 12, '#dfe6f2'); box(c, 34, 42, 50, 24, 11, '#fff2dc');
    // Somebody lies in it: the quilt is drawn over them (js/themes/rest.js), here is only the sheet
    if (o && o.bare) { box(c, 18, 60, 186, 34, 8, '#fdf3e2'); box(c, 22, 36, 44, 27, 12, '#dfe6f2'); box(c, 32, 45, 50, 21, 10, '#fff2dc'); return; }
    // Patchwork
    c.save(); c.beginPath(); c.roundRect(78, 55, 124, 42, 9); c.clip();
    const patch = [BERRY, '#e8b86a', BLUE, MOSS, '#e7a0a4', '#f0dcc0'];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const col = patch[(i * 2 + j * 3 + (i * j) % 2) % 6]; flat(c, 78 + i * 18, 55 + j * 15, 18, 15, tone(col, 0.2 - j * 0.24)); if ((i + j) % 3 === 0) oval(c, 87 + i * 18, 62 + j * 15, 4, 4, tone(CREAM, -j * 0.2)); }
    c.restore();
    box(c, 72, 53, 18, 44, 7, '#fbead0');
  });
  A.define('rocking-chair', (c, w, h) => {
    bend(c, 6, DARK, 2, 100, 42, 118, 84, 98);
    line(c, 6, tone(WOOD, -0.25), [26, 66], [20, 106]); line(c, 6, tone(WOOD, -0.25), [66, 66], [70, 104]);
    c.save(); c.translate(18, 70); c.rotate(-0.13);
    box(c, -2, -68, 7, 70, 3, OAK); box(c, 42, -68, 7, 70, 3, WOOD);
    for (const x of [10, 20, 30]) box(c, x, -58, 6, 58, 2, tone(OAK, 0.05));
    box(c, -4, -70, 55, 14, 6, OAK, 1.2); c.restore();
    box(c, 16, 62, 58, 9, 4, OAK);
    box(c, 20, 54, 50, 11, 5, BERRY); oval(c, 38, 56, 14, 2.5, tone(BERRY, 0.4));
    line(c, 6, tone(OAK, 0.2), [22, 42], [74, 42]); line(c, 5, WOOD, [70, 44], [69, 64]);
  });
  A.define('table-round', (c, w, h) => {
    line(c, 7, tone(WOOD, -0.3), [42, 38], [18, 55]); line(c, 7, tone(WOOD, -0.35), [42, 38], [66, 55]); line(c, 7, WOOD, [42, 40], [42, 56]);
    box(c, 36, 12, 12, 32, 4, WOOD);
    oval(c, 42, 11, 40, 8, tone(WOOD, -0.35));
    c.fillStyle = grad(c, 4, 0, 80, 12, tone(OAK, 0.42), OAK, tone(OAK, -0.2)); c.beginPath(); c.ellipse(42, 7.5, 40, 7, 0, 0, 7); c.fill();
    bend(c, 2, tone(OAK, -0.22), 18, 8, 42, 11, 66, 7);
  });
  A.define('table-low', (c, w, h) => {
    legs(c, 16, 30, tone(WOOD, -0.2), 14, 110);
    box(c, 12, 30, 100, 6, 2, tone(WOOD, -0.12));
    flat(c, 20, 24, 26, 6, BLUE, 1); flat(c, 23, 19, 21, 5, tone(BERRY, 0.1), 1);
    box(c, 6, 12, 112, 8, 2, tone(WOOD, -0.18));
    box(c, 1, 3, 122, 11, 4, OAK, 1.1); flat(c, 5, 3, 112, 4, tone(OAK, 0.36), 2);
  });
  A.define('stool-wood', (c, w, h) => {
    line(c, 6, tone(WOOD, -0.3), [22, 12], [22, 40]); line(c, 6, WOOD, [12, 12], [6, 44]); line(c, 6, tone(WOOD, -0.2), [32, 12], [38, 44]);
    line(c, 4, tone(WOOD, -0.1), [10, 30], [34, 30]);
    oval(c, 22, 10, 21, 7, tone(WOOD, -0.35)); c.fillStyle = grad(c, 0, 0, 44, 12, tone(OAK, 0.42), OAK, tone(OAK, -0.15)); c.beginPath(); c.ellipse(22, 6.5, 21, 6, 0, 0, 7); c.fill();
  });
  A.define('dresser-blue', (c, w, h) => {
    legs(c, 78, 10, DARK, 14, 102);
    box(c, 5, 8, 106, 72, 4, BLUE, 1.1);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
      const x = 10 + i * 50, y = 14 + j * 21.5;
      flat(c, x - 1, y - 1, 48, 21, tone(BLUE, -0.55), 2); box(c, x + 1.5, y + 1.5, 43, 15.5, 2, tone(BLUE, 0.3 - j * 0.08), 0.8);
      ball(c, x + 23, y + 9, 5, 4.4, GOLD);
    }
    box(c, 1, 2, 114, 9, 3, OAK, 1.1); flat(c, 5, 2.5, 104, 3.5, tone(OAK, 0.38), 2);
  });
  A.define('vanity-cream', (c, w, h) => {
    const col = '#ecd9bd';
    line(c, 6, tone(col, -0.3), [14, 98], [11, 148]); line(c, 6, tone(col, -0.38), [92, 98], [95, 148]);
    oval(c, 53, 40, 31, 39, tone(BRASS, -0.15)); oval(c, 52, 39, 29, 37, GOLD);
    c.fillStyle = grad(c, 30, 10, 76, 70, '#f3f7fb', '#a9c3da', '#6f86ab'); c.beginPath(); c.ellipse(53, 40, 24, 32, 0, 0, 7); c.fill();
    line(c, 5, 'rgba(255,255,255,.75)', [42, 46], [58, 22]); line(c, 3, 'rgba(255,255,255,.55)', [54, 50], [64, 34]);
    box(c, 6, 82, 94, 20, 3, col); for (const x of [10, 38, 66]) { flat(c, x, 85, 26, 14, tone(col, -0.34), 2); box(c, x + 1, 86, 24, 12, 2, tone(col, 0.1)); ball(c, x + 13, 92, 3, 3, BRASS); }
    box(c, 2, 76, 102, 8, 3, tone(col, 0.18), 0.9);
    // What stands on it anyway
    box(c, 12, 62, 9, 15, 3, ROSE); flat(c, 14, 57, 5, 6, GOLD, 1); ball(c, 88, 71, 7, 6, '#b7a2d6');
  });
  A.define('trunk-old', (c, w, h) => {
    c.fillStyle = grad(c, 0, 0, 30, 34, tone(WOOD, 0.4), WOOD, tone(WOOD, -0.35)); c.beginPath(); c.moveTo(3, 30); c.lineTo(3, 17); c.quadraticCurveTo(5, 3, 20, 3); c.lineTo(80, 3); c.quadraticCurveTo(95, 3, 97, 17); c.lineTo(97, 30); c.fill();
    box(c, 3, 30, 94, 27, 3, tone(WOOD, -0.04));
    flat(c, 3, 27, 94, 5, tone(DARK, -0.4));
    for (const x of [14, 77]) { box(c, x, 3, 9, 54, 1, tone(BRASS, -0.08)); }
    for (const y of [42]) { flat(c, 24, y, 52, 3, tone(WOOD, -0.36)); flat(c, 24, 14, 52, 3, tone(WOOD, -0.22)); }
    box(c, 42, 24, 16, 15, 3, GOLD, 1.1); oval(c, 50, 32, 2.6, 3.6, INK);
  });
  A.define('bookcase', (c, w, h, o) => {
    // o.stage: so many of them are there already, the last ones still sliding in
    let nth = 0; const slide = draw => { const u = o.stage === undefined ? 1 : Math.min(1, (o.stage * 45 - nth++) / 4); if (u <= 0) return; if (u >= 1) { draw(); return; } c.save(); c.beginPath(); c.rect(9, 0, 86, 190); c.clip(); c.translate((1 - u) * (1 - u) * 60, 0); draw(); c.restore(); };
    box(c, 2, 4, 100, 184, 4, WOOD, 1.1);
    const cols = [BERRY, BLUE, '#e4b45c', MOSS, CREAM, '#8d6aa8', CLAY, NAVY, ROSE], R = Noise.rng(12);
    for (let j = 0; j < 4; j++) {
      const y = 14 + j * 42, hh = 36;
      flat(c, 9, y, 86, hh, '#45261f', 1);
      let x = 11;
      while (x < 90) {
        if (j === 1 && x > 56) { slide(() => { ball(c, 76, y + 26, 11, 10, CLAY); for (const a of [-2.3, -1.6, -0.9]) leaf(c, 76, y + 19, a, 19, 6, LEAF); }); break; }
        if (j === 2 && x < 14) { slide(() => heart(c, 23, y + 24, 10, '#f07f96')); x += 26; continue; }
        const bw = 6 + R() * 5, bh = 21 + R() * 12, col = cols[(R() * cols.length) | 0];
        if (x + bw > 94) break;
        const X = x; if (R() < 0.14 && x < 70) { slide(() => { c.save(); c.translate(X + 9, y + hh); c.rotate(0.25); box(c, -4, -bh, bw, bh, 1, col, 0.8); c.restore(); }); x += bw + 10; continue; }
        slide(() => { box(c, X, y + hh - bh, bw, bh, 1, col, 0.8); flat(c, X + 1, y + hh - bh + 5, bw - 2, 3, tone(col, 0.5)); }); x += bw + 0.8;
      }
      box(c, 6, y + hh, 92, 6, 1, OAK, 0.9);
    }
    box(c, 0, 2, 104, 9, 3, OAK, 1.1); box(c, 2, 182, 100, 7, 1, tone(WOOD, -0.2));
  });
  A.define('nightstand', (c, w, h) => {
    legs(c, 46, 12, tone(WOOD, -0.3), 9, 47); box(c, 4, 9, 48, 40, 3, WOOD, 1.1); box(c, 9, 15, 38, 13, 2, tone(WOOD, 0.22)); box(c, 9, 31, 38, 13, 2, tone(WOOD, 0.12)); ball(c, 28, 21.5, 3, 3, BRASS); ball(c, 28, 37.5, 3, 3, BRASS);
    box(c, 1, 3, 54, 8, 3, OAK, 1.1); flat(c, 4, 3, 46, 3.4, tone(OAK, 0.4), 2);
  });
  A.define('stove-cream', (c, w, h) => {
    legs(c, 86, 10, IRON, 12, 76); box(c, 3, 12, 82, 76, 6, CREAM, 1.1); flat(c, 4, 25, 80, 3, tone(CREAM, -0.35));
    for (const x of [16, 30, 58, 72]) { ball(c, x, 19, 4, 4, '#c9574e'); } flat(c, 40, 16, 9, 6, '#5b7a80', 1);
    box(c, 13, 34, 62, 44, 5, tone(CREAM, -0.18)); box(c, 19, 44, 50, 27, 4, '#4a2a30'); flat(c, 22, 60, 44, 8, 'rgba(255,160,80,.55)', 3); line(c, 4, BRASS, [18, 38.5], [70, 38.5]);
    box(c, 1, 6, 86, 8, 3, IRON, 1.2); for (const x of [24, 63]) flat(c, x - 12, 5, 24, 3, tone(IRON, 0.35), 1);
  });
  A.define('fridge-mint', (c, w, h, o) => {
    const M = '#8fc4b0'; legs(c, 164, 8, IRON, 12, 66); box(c, 2, 2, 74, 164, 13, M, 1.2);
    // Open: light, shelves, and the door that stands towards us
    if (o && o.bare) {
      box(c, 12, 10, 60, 148, 6, '#fff6dc'); flat(c, 16, 14, 52, 140, '#fffbe9', 3); for (const y of [50, 86, 122]) flat(c, 14, y, 56, 4, '#b9d4cc');
      box(c, 20, 30, 12, 20, 3, '#f2f6fb'); flat(c, 20, 35, 12, 7, '#6fa3c8'); box(c, 36, 36, 20, 14, 3, '#f0c04a'); ball(c, 62, 44, 5, 5, '#d9574e');
      box(c, 20, 70, 24, 16, 3, '#ff9db4'); flat(c, 20, 76, 24, 4, '#fff0e4'); ball(c, 32, 68, 3, 3, '#d93c46'); box(c, 50, 60, 9, 26, 3, '#7fc25e'); box(c, 61, 64, 8, 22, 3, '#e8874a');
      box(c, 18, 106, 48, 16, 4, '#c98a48'); for (const x of [26, 38, 50, 60]) ball(c, x, 144, 7, 7, x === 38 ? '#76b84e' : '#e8874a');
      box(c, 0, 0, 12, 168, 4, tone(M, -0.2), 1.2); flat(c, 8, 10, 3, 148, tone(M, 0.4)); return;
    } flat(c, 4, 54, 70, 4, tone(M, -0.45)); flat(c, 8, 8, 6, 40, tone(M, 0.5), 3); flat(c, 8, 64, 6, 84, tone(M, 0.4), 3);
    box(c, 62, 24, 6, 22, 3, '#eef0ea'); box(c, 62, 66, 6, 34, 3, '#eef0ea');
    flat(c, 22, 72, 24, 20, '#fff6e6', 1); heart(c, 34, 82, 6.5, '#e8597c'); flat(c, 30, 104, 22, 18, '#ffe08a', 1); line(c, 2.6, '#7a5a90', [35, 116], [40, 110], [47, 114]); ball(c, 25, 70, 3, 3, '#d9574e'); ball(c, 41, 103, 3, 3, '#5f8fc4');
  });
  A.define('counter-sink', (c, w, h) => {
    box(c, 3, 34, 144, 74, 3, tone('#6f9a8c', 0.05), 1.1); flat(c, 6, 104, 138, 7, tone(DARK, -0.3));
    for (const x of [8, 55, 102]) { box(c, x, 42, 41, 58, 3, '#7faa9b'); flat(c, x + 6, 49, 29, 44, tone('#7faa9b', -0.16), 2); ball(c, x + 35, 62, 3, 3, BRASS); }
    box(c, 0, 21, 150, 14, 3, OAK, 1.2); flat(c, 4, 21, 142, 5, tone(OAK, 0.42), 2);
    box(c, 92, 20, 46, 12, 4, '#e8edee'); flat(c, 97, 23, 36, 6, '#8fa3ac', 3); bend(c, 5, '#cfd6da', 115, 22, 114, 1, 103, 5); line(c, 5, '#cfd6da', [103, 5], [102, 12]);
  });
  A.define('table-dining', (c, w, h) => {
    legs(c, 24, 50, tone(WOOD, -0.18), 18, 112); box(c, 3, 5, 124, 9, 3, OAK, 1.1);
    c.save(); c.beginPath(); c.moveTo(8, 3); c.lineTo(122, 3); c.lineTo(126, 28); c.quadraticCurveTo(110, 34, 96, 28); c.quadraticCurveTo(80, 34, 65, 28); c.quadraticCurveTo(48, 34, 34, 28); c.quadraticCurveTo(20, 34, 4, 28); c.closePath(); c.fillStyle = '#fff3e2'; c.fill(); c.clip();
    for (let x = 4; x < 130; x += 18) flat(c, x, 0, 9, 40, 'rgba(214,72,86,.55)'); for (const y of [4, 20]) flat(c, 0, y, 130, 7, 'rgba(214,72,86,.5)'); flat(c, 0, 26, 130, 10, 'rgba(70,20,50,.22)'); c.restore();
  });
  A.define('chair-wood', (c, w, h) => {
    line(c, 6, tone(WOOD, -0.25), [9, 4], [8, 92]); line(c, 6, tone(WOOD, -0.25), [39, 4], [40, 92]); for (const y of [9, 22, 34]) box(c, 9, y, 30, 7, 3, WOOD); legs(c, 54, 39, tone(WOOD, 0.05), 6, 42); line(c, 4, tone(WOOD, -0.2), [6, 76], [42, 76]);
    box(c, 2, 48, 44, 8, 3, OAK, 1.1); box(c, 5, 44, 38, 7, 3, '#d9707e');
  });
  // The glass is always steamed up: nothing can be seen through it
  A.define('shower-cabin', (c, w, h) => {
    box(c, 0, 196, 104, 12, 3, '#e4e9ea', 1.1); flat(c, 6, 10, 92, 188, '#a9cfd2'); c.fillStyle = grad(c, 6, 10, 98, 196, '#e9f6f4', '#bfe0e0', '#8fbcc4'); c.fillRect(6, 10, 92, 186);
    for (const [x, y, r] of [[28, 60, 24], [70, 96, 28], [38, 140, 26], [74, 164, 22], [66, 38, 20]]) { c.fillStyle = round(c, x, y, r, 'rgba(255,255,255,.75)', 'rgba(255,255,255,0)'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (const x of [22, 50, 82]) line(c, 2.2, 'rgba(110,160,172,.7)', [x, 70 + x % 30], [x + 1, 112 + x % 40]);
    for (const x of [2, 49, 97]) box(c, x, 6, 5, 192, 2, '#c9a262'); box(c, 0, 2, 104, 8, 3, '#d9b472', 1.1); box(c, 56, 100, 5, 26, 2, '#f0d9a0'); 
  });
  A.define('tub-screen', (c, w, h) => {
    // Water and foam stay behind the screen: a rim, bubbles, and the duck
    for (const [x, y, r] of [[128, 78, 12], [146, 72, 14], [165, 78, 11], [112, 82, 9]]) ball(c, x, y, r, r * 0.8, '#f4fbff', 0.6);
    ball(c, 176, 73, 7, 6, '#ffd24a'); ball(c, 181, 65, 4.6, 4.6, '#ffd24a'); flat(c, 185, 64, 4, 3, '#f08a3c', 1);
    c.fillStyle = grad(c, 90, 82, 190, 146, '#ffffff', '#dfe8ea', '#a9b8c4'); c.beginPath(); c.moveTo(70, 84); c.lineTo(188, 84); c.bezierCurveTo(188, 122, 176, 138, 158, 138); c.lineTo(90, 138); c.closePath(); c.fill(); box(c, 66, 80, 124, 8, 4, '#fbfeff', 0.8); for (const x of [104, 160]) ball(c, x, 142, 8, 6, BRASS);
    for (let i = 0; i < 3; i++) { const x = 2 + i * 35, up = i % 2 ? 5 : 0; box(c, x, up, 34, 146 - up, 3, tone(WOOD, i % 2 ? -0.12 : 0.05), 1.1); flat(c, x + 5, up + 7, 24, 130 - up, i % 2 ? '#e9cfae' : '#f6e2c4', 2); for (const y of [34, 78, 116]) flower(c, x + 17 + (y % 3 - 1) * 4, y + i * 5, 7, i % 2 ? '#e8909c' : '#8fb4cf', '#ffd98a'); }
  });
  A.define('sink-double', (c, w, h) => {
    legs(c, 80, 12, tone(WOOD, -0.3), 10, 126); box(c, 4, 26, 128, 58, 4, '#8fb8b4', 1.1); for (const x of [9, 71]) { box(c, x, 34, 56, 44, 3, tone('#8fb8b4', 0.22)); ball(c, x + 28, 42, 3, 3, BRASS); }
    box(c, 0, 15, 136, 12, 4, '#f4f1ea', 1); for (const x of [30, 106]) { oval(c, x, 17, 21, 6, '#ffffff'); oval(c, x, 18, 16, 3.8, '#9fc0c8'); bend(c, 4.5, BRASS, x, 14, x, 1, x + 10, 5); }
  });
  A.define('mirror-wide', (c, w, h) => {
    box(c, 0, 0, 120, 66, 12, tone(OAK, 0.05), 1.2); c.save(); c.beginPath(); c.roundRect(7, 7, 106, 52, 7); c.clip(); c.fillStyle = grad(c, 0, 0, 120, 66, '#e8f7f6', '#a9cdd4', '#7fa7b8'); c.fillRect(0, 0, 120, 66); shape(c, 'rgba(255,255,255,.5)', [20, 66], [54, 0], [70, 0], [36, 66]); shape(c, 'rgba(255,255,255,.3)', [46, 66], [80, 0], [86, 0], [52, 66]); c.restore();
  });
  A.define('towel-rail', (c, w, h) => {
    line(c, 5, BRASS, [3, 7], [73, 7]); ball(c, 4, 7, 4, 4, BRASS); ball(c, 72, 7, 4, 4, BRASS);
    for (const [x, col] of [[9, '#e8a0a8'], [41, '#8fb8cf']]) { box(c, x, 4, 27, 54, 4, col, 1.1); flat(c, x + 1, 42, 25, 5, tone(col, 0.55)); flat(c, x + 1, 50, 25, 3, tone(col, 0.45)); }
  });
  A.define('shelf-wood', (c, w, h) => {
    for (const x of [18, 86]) { c.strokeStyle = tone(BRASS, -0.15); c.lineWidth = 4.5; c.beginPath(); c.moveTo(x, 8); c.lineTo(x, 23); c.moveTo(x, 22); c.quadraticCurveTo(x + (x < 50 ? 11 : 11), 20, x + 12, 10); c.stroke(); }
    box(c, 1, 2, 108, 9, 3, OAK, 1.2); flat(c, 4, 2.5, 100, 3.5, tone(OAK, 0.4), 2);
  });

  // Cloth that shines from inside, or hangs grey when it is off
  function lampshade(c, on, x0, x1, y0, X0, X1, y1, col) {
    const m = (X0 + X1) / 2;
    c.fillStyle = on ? round(c, m, y0 + (y1 - y0) * 0.62, (X1 - X0) * 0.62, '#fff8df', tone(col, 0.5), col) : grad(c, X0, y0, X1, y1, tone(col, -0.12), tone(col, -0.34), tone(col, -0.58));
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(X1, y1); c.quadraticCurveTo(m, y1 + 4, X0, y1); c.closePath(); c.fill();
    line(c, 3, on ? '#fff3cf' : tone(col, -0.2), [X0 + 2, y1], [X1 - 2, y1]);
  }
  A.define('lamp-bedside', (c, w, h, o) => {
    ball(c, 20, 43, 11, 10, '#7fa0a8'); flat(c, 17, 28, 6, 8, BRASS); box(c, 10, 51, 20, 5, 2, BRASS);
    lampshade(c, o.on, 11, 29, 2, 1, 39, 30, '#f5b066');
  });
  A.define('lamp-paper', (c, w, h, o) => {
    line(c, 4.5, tone(WOOD, -0.2), [25, 62], [25, 146]); line(c, 5, WOOD, [25, 112], [10, 149]); line(c, 5, tone(WOOD, -0.25), [25, 112], [40, 149]);
    c.fillStyle = o.on ? round(c, 24, 36, 33, '#fffbe8', '#ffe6ae', '#f3ac62') : grad(c, 0, 4, 50, 66, '#cdbfae', '#a08f88', '#6f5f66');
    c.beginPath(); c.ellipse(25, 34, 24, 31, 0, 0, 7); c.fill();
    for (const y of [16, 28, 40, 52]) { const q = 24 * Math.sqrt(1 - ((y - 34) / 31) ** 2); bend(c, 1.8, o.on ? 'rgba(214,132,62,.55)' : 'rgba(70,52,62,.6)', 25 - q, y, 25, y + 6, 25 + q, y); }
    flat(c, 18, 1, 14, 5, DARK, 2); flat(c, 18, 62, 14, 5, DARK, 2);
  });
  A.define('lamp-mushroom', (c, w, h, o) => {
    c.fillStyle = grad(c, 12, 20, 34, 44, tone(CREAM, 0.4), o.on ? '#ffe0b0' : CREAM, tone(CREAM, -0.35)); c.beginPath(); c.moveTo(16, 20); c.quadraticCurveTo(18, 34, 12, 43); c.lineTo(34, 43); c.quadraticCurveTo(28, 34, 30, 20); c.fill();
    const col = '#e0475a';
    c.fillStyle = o.on ? round(c, 21, 16, 26, '#ffc9a0', '#ff7a6a', col) : grad(c, 4, 2, 40, 28, tone(col, -0.05), tone(col, -0.35), tone(col, -0.6));
    c.beginPath(); c.moveTo(1, 24); c.bezierCurveTo(2, -6, 44, -6, 45, 24); c.quadraticCurveTo(23, 30, 1, 24); c.fill();
    const dot = o.on ? '#fff6e2' : '#b9a7a4'; oval(c, 13, 14, 4.6, 3.8, dot); oval(c, 27, 8, 4.6, 3.4, dot); oval(c, 35, 18, 4, 3.4, dot); oval(c, 23, 20, 3.4, 2.6, dot);
    leaf(c, 12, 43, -2.6, 12, 6, LEAF); leaf(c, 34, 43, -0.6, 12, 6, LEAF);
  });

  A.define('lamp-lava', (c, w, h, o) => {
    const on = o.on, t = o.t || 0; shape(c, grad(c, 4, 44, 26, 68, '#c9b3a0', BRASS, tone(BRASS, -0.5)), [8, 50], [22, 50], [26, 67], [4, 67]); shape(c, tone(BRASS, 0.1), [11, 1], [19, 1], [22, 11], [8, 11]);
    c.save(); c.beginPath(); c.moveTo(8, 11); c.lineTo(22, 11); c.lineTo(24, 51); c.lineTo(6, 51); c.closePath(); c.clip(); c.fillStyle = on ? grad(c, 0, 8, 0, 52, '#ffb0c4', '#ff6f98', '#ff9a6a') : grad(c, 0, 8, 0, 52, '#6f5a78', '#4d3d5e'); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const u = 0.5 + 0.5 * Math.sin(t * (0.34 + i * 0.09) + i * 1.9), y = 46 - u * 32; oval(c, 15 + 3 * Math.sin(t * 0.5 + i * 2.4), y, 4.4 - i * 0.4 + u, 5.4 - i * 0.5, on ? '#fff2b8' : '#8a7696'); } if (on) halo(c, 15, 34, 26, '#ffd0a8', 0.3); c.restore();
  });
  /* The closet. What hangs there is what they own: the picture looks it up itself */
  const ownsNow = it => typeof GameState === 'undefined' || GameState.owns(it.id), theirs = (who, slots) => { const w = who === 'him' ? 'him' : 'her'; return typeof WEARABLES === 'undefined' ? [] : WEARABLES.filter(o => slots.includes(o.slot) && !o.home && (o.who === w || o.who === 'both') && ownsNow(o)); };
  const hue = (it, or) => { const w = it.wear || {}; for (const k of ['dress', 'outer', 'top', 'bottom', 'shoes', 'scarf', 'bag']) if (w[k] && w[k].color) return w[k].color; const h = [].concat(w.head || [])[0], c = h && (h.cap || h.beret || h.brim || h.band || h.crown || h.wreath); return Array.isArray(c) ? c[0] : c || or; };
  // One piece on its hanger, x: the hook, wide: how much of it shows
  function hanging(c, x, y, it, s) {
    const col = hue(it, '#b98a9a'), w = it.wear || {}, long = it.slot === 'dress' ? 66 + 14 * Math.min(2, (w.dress && w.dress.hem) || 1) : it.slot === 'outer' ? 66 + 10 * Math.min(2, (w.outer && w.outer.hem) || 0.4) : it.slot === 'bottom' ? 74 : 54, half = it.slot === 'dress' ? 13 : it.slot === 'bottom' ? 8 : 12;
    bend(c, 2, BRASS, x, y - 6, x + 4, y - 9, x + 1, y); line(c, 2.6, OAK, [x - half + 1, y + 6], [x, y], [x + half - 1, y + 6]);
    const g = grad(c, x - half, y, x + half, y + long, tone(col, 0.3), col, tone(col, -0.38));
    if (it.slot === 'bottom') { c.fillStyle = g; shape(c, g, [x - half, y + 6], [x + half, y + 6], [x + half + 1, y + long], [x + 1.4, y + long], [x, y + 28], [x - 1.4, y + long], [x - half - 1, y + long]); }
    else { shape(c, g, [x - 5, y + 2], [x + 5, y + 2], [x + half, y + 8], [x + half - 1, y + 30], [x + half + (it.slot === 'dress' ? 6 : 1), y + long], [x - half - (it.slot === 'dress' ? 6 : 1), y + long], [x - half + 1, y + 30], [x - half, y + 8]); if (it.slot !== 'dress' || w.dress && w.dress.sleeves) { shape(c, tone(col, -0.16), [x - half, y + 8], [x - half - 4, y + 38], [x - half + 2, y + 38]); shape(c, tone(col, -0.3), [x + half, y + 8], [x + half + 4, y + 38], [x + half - 2, y + 38]); } if (it.slot === 'outer') line(c, 1.8, tone(col, -0.55), [x, y + 6], [x, y + long - 3]); }
    const p = w[it.slot] && w[it.slot].print; if (p) for (let i = 0; i < 7; i++) ball(c, x - half * 0.6 + (i * 5) % (half * 1.3), y + 14 + i * (long - 20) / 7, 1.9, 1.9, p.color || '#fff', 0.2);
    line(c, 2, 'rgba(255,255,255,.28)', [x - half * 0.5, y + 12], [x - half * 0.5, y + long - 8]);
  }
  const RAIL = (who, wood) => (c, w, h, o) => {
    const list = theirs(who, ['dress', 'top', 'outer', 'bottom']); list.sort((p, q) => ['dress', 'outer', 'top', 'bottom'].indexOf(p.slot) - ['dress', 'outer', 'top', 'bottom'].indexOf(q.slot));
    for (const x of [8, w - 8]) { line(c, 6, wood, [x, 12], [x, h - 6]); line(c, 6, tone(wood, -0.3), [x - 7, h - 3], [x + 7, h - 3]); } box(c, 6, h - 26, w - 12, 7, 2, tone(wood, -0.1)); line(c, 5, BRASS, [4, 13], [w - 4, 13]); ball(c, 4, 13, 4, 4, BRASS); ball(c, w - 4, 13, 4, 4, BRASS);
    const n = Math.min(list.length, Math.floor((w - 36) / 9)), step = Math.min(21, (w - 40) / Math.max(1, n - 1)), x0 = w / 2 - step * (n - 1) / 2; for (let i = 0; i < n; i++) {
      const it = list[Math.floor(i * list.length / n)], x = x0 + i * step, y = 21 + (i % 3) * 0.8, u = o.stage === undefined ? 1 : Math.min(1, (o.stage * (n + 4) - i) / 4); if (u <= 0) continue; if (u >= 1) { hanging(c, x, y, it, 1); continue; }
      // Pushed in along the rail, and still swinging
      c.save(); c.translate(x + (w - 14 - x) * Math.pow(1 - u, 3), y - 7); c.rotate(Math.sin(u * 11) * 0.42 * (1 - u)); hanging(c, 0, 7, it, 1); c.restore();
    }
    // Folded things and a box or two below
    for (const [x, col, k] of who === 'her' ? [[22, '#e7a0a4', 34], [66, '#f0dcc0', 30], [108, '#9a86c4', 36]] : [[18, '#4a6a86', 38], [64, '#a8573e', 32], [102, '#7f8f5a', 30]]) box(c, x, h - 40, k, 14, 3, col, 1);
  };
  A.define('rail-hers', RAIL('her', tone(OAK, 0.18))); A.define('rail-his', RAIL('him', tone(WOOD, 0.02)));
  A.define('shoe-shelf', (c, w, h) => {
    box(c, 0, 2, w, h - 4, 4, tone(OAK, -0.1), 1.1); flat(c, 5, 10, w - 10, h - 18, tone(WOOD, -0.42), 2); const list = theirs('her', ['shoes']).concat(theirs('him', ['shoes']));
    for (let r = 0; r < 3; r++) { const y = 36 + r * 29; for (let k = 0; k < 4; k++) { const it = list[r * 4 + k]; if (!it) continue; const s = it.wear.shoes || {}, col = s.color || '#a86a4a', x = 11 + k * 25.5, tall = 5 + Math.min(1, s.high || 0) * 13; for (const d of [0, 9]) { shape(c, d ? col : tone(col, -0.3), [x + d, y - tall - 2], [x + d + 7, y - tall - 2], [x + d + 7.5, y - 6], [x + d + 13, y - 3.4], [x + d + 13, y], [x + d, y]); flat(c, x + d, y - 1.6, 13, 2, s.sole || tone(col, 0.5)); } } box(c, 3, y, w - 6, 4, 1, OAK, 1); }
    box(c, 0, 2, w, 7, 3, OAK, 1.2);
  });
  A.define('hat-shelf', (c, w, h) => {
    const list = theirs('her', ['hat']).concat(theirs('him', ['hat'])); box(c, 0, 32, w, 7, 2, OAK, 1.2); for (const x of [16, w - 16]) line(c, 3.4, BRASS, [x, 38], [x, 41]);
    list.slice(0, 5).forEach((it, k) => { const col = hue(it, '#c98f6b'), x = 18 + k * 28.5; ball(c, x, 24, 10, 11, col); oval(c, x, 31, 14, 3.4, tone(col, -0.2)); line(c, 2.6, tone(col, -0.45), [x - 9.6, 27], [x + 9.6, 27]); });
  });
  A.define('mirror-tall', (c, w, h) => {
    line(c, 5, tone(WOOD, -0.2), [14, 150], [4, h - 2]); line(c, 5, tone(WOOD, -0.2), [w - 14, 150], [w - 4, h - 2]); box(c, 2, 2, w - 4, 174, 14, tone(BRASS, -0.05), 1.3); c.save(); c.beginPath(); c.roundRect(9, 9, w - 18, 160, 9); c.clip(); c.fillStyle = grad(c, 0, 0, w, 170, '#dff0f2', '#9cbccb', '#6f8fa6'); c.fillRect(0, 0, w, 176); shape(c, 'rgba(255,255,255,.34)', [8, 120], [52, 0], [66, 0], [8, 154]); shape(c, 'rgba(255,255,255,.2)', [30, 170], [70, 62], [76, 62], [44, 170]); c.restore(); heart(c, w / 2, 5, 6, '#e8879a');
  });
  A.define('vanity', (c, w, h, o) => {
    const P = '#dcb6bb', on = o.on, v = o.stage === undefined ? 99 : Math.floor(o.stage * 12 + 0.01); for (const x of [12, w - 12]) line(c, 6, tone(P, -0.25), [x, 108], [x - (x < 60 ? 3 : -3), h - 2]);
    box(c, 24, 2, 84, 82, 40, tone(P, 0.06), 1.1); c.save(); c.beginPath(); c.ellipse(66, 44, 31, 31, 0, 0, 7); c.clip(); c.fillStyle = grad(c, 30, 10, 100, 80, on ? '#8d7484' : '#8fa0b0', on ? '#76617a' : '#73879a', '#5f5570'); c.fillRect(24, 2, 84, 84); shape(c, 'rgba(255,255,255,.14)', [40, 80], [72, 8], [84, 8], [54, 80]); c.restore();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2, x = 66 + Math.cos(a) * 36.5, y = 44 + Math.sin(a) * 36.5, lit = on && i < v; if (lit) { c.fillStyle = round(c, x, y, 11, 'rgba(255,226,180,.4)', 'rgba(255,214,150,0)'); c.fillRect(x - 11, y - 11, 22, 22); } ball(c, x, y, 4.2, 4.2, lit ? '#ffeec2' : '#b9a6a0', 0.3); }
    box(c, 4, 84, w - 8, 9, 4, P, 1.2); box(c, 8, 93, 40, 20, 3, tone(P, -0.08)); box(c, w - 48, 93, 40, 20, 3, tone(P, -0.08)); for (const x of [28, w - 28]) ball(c, x, 103, 3, 3, BRASS);
    // Lipstick, a bottle of perfume, brushes in a cup, powder
    box(c, 16, 74, 5, 10, 1, '#2f2430'); flat(c, 16.8, 69, 3.4, 6, '#d8315e', 1); box(c, 25, 70, 12, 14, 4, '#c9a6e0', 1); ball(c, 31, 67, 3, 3, BRASS); box(c, 100, 72, 10, 12, 2, '#8fb8cf'); for (const [x, y] of [[102, 58], [105, 55], [108, 60]]) { line(c, 1.8, OAK, [105, 74], [x, y + 5]); ball(c, x, y + 2, 2.4, 3.6, '#e7a0a4'); } oval(c, 119, 81, 7, 3.4, '#f0dcc0');
    // A little stool with a cushion, pushed in. Somebody sits on it: then it is drawn there (js/themes/rest.js)
    if (!o.bare) box(c, 48, 116, 36, 9, 4, '#e8879a', 1); if (!o.bare) for (const x of [52, 80]) line(c, 4, tone(P, -0.3), [x, 125], [x, h - 2]);
  });
  A.define('fitting-booth', (c, w, h) => {
    const V = '#9c2f4c'; box(c, 2, 8, w - 4, h - 12, 4, tone(WOOD, -0.45), 1); c.fillStyle = grad(c, 0, 0, w, 0, tone(V, -0.35), V, tone(V, -0.2), V, tone(V, -0.4)); c.fillRect(8, 18, w - 16, h - 28);
    for (let i = 0; i < 9; i++) { const x = 11 + i * 10.6; line(c, 3.4, i % 2 ? 'rgba(255,190,190,.22)' : 'rgba(40,6,24,.42)', [x, 20], [x + (i % 3 - 1) * 1.5, h - 12]); } for (let i = 0; i < 9; i++) shape(c, tone(BRASS, 0.1), [8 + i * 10.7, h - 13], [18.6 + i * 10.7, h - 13], [13.3 + i * 10.7, h - 6]);
    box(c, 0, 2, w, 15, 5, tone(OAK, 0.05), 1.3); line(c, 3, BRASS, [8, 20], [w - 8, 20]); for (let i = 0; i < 8; i++) ball(c, 14 + i * 12, 20, 2.4, 2.4, BRASS); star(c, w / 2, 9.5, 6, '#ffe08a'); box(c, 0, 16, 8, h - 18, 2, OAK, 1.1); box(c, w - 8, 16, 8, h - 18, 2, OAK, 1.1);
  });
  A.define('jewel-box', (c) => { box(c, 1, 14, 28, 15, 3, '#b8506e', 1.2); shape(c, tone('#b8506e', -0.25), [1, 14], [29, 14], [27, 3], [3, 3]); flat(c, 4, 5, 22, 8, '#f6d4da', 2); line(c, 2, BRASS, [15, 14], [15, 6]); ball(c, 15, 4.5, 2.4, 2.4, '#fff1e2'); shape(c, '#ffc2cf', [15, 6], [20, 11], [10, 11]); ball(c, 15, 21, 2.4, 2.4, BRASS); for (const [x, col] of [[7, '#fff'], [22, '#8fd0e8'], [25, '#ffe08a']]) ball(c, x, 14, 2, 2, col, 0.2); });
  A.define('watch-case', (c) => { box(c, 1, 6, 36, 15, 2, tone(WOOD, -0.1), 1.2); flat(c, 4, 8, 30, 9, '#2f2a38', 1); for (const [x, col] of [[9, '#d9b36a'], [19, '#cfd6da'], [29, '#a8573e']]) { flat(c, x - 2, 7.5, 4, 10, tone(col, -0.4)); ball(c, x, 12.5, 3.7, 3.7, col); oval(c, x, 12.5, 2.4, 2.4, '#fff8ea'); } });
  // A sheet against the dust, u: how far it has been pulled down
  function sheet(c, w, h, u) {
    const top = 2 + (h - 16) * u, L = 3 + 10 * u, r = w - 3 + 0 * u, dip = 7 + 5 * u; c.fillStyle = grad(c, 0, top, 0, h, '#fff4ea', '#e9d6d2', '#b99fb0'); c.beginPath(); c.moveTo(L, top + 4); c.bezierCurveTo(w * 0.2, top - 3, w * 0.34, top + dip * u, w * 0.5, top + 1); c.bezierCurveTo(w * 0.7, top - 3, w * 0.84, top + dip * u, r, top + 5 + 6 * u);
    c.lineTo(w, h - 5); for (let i = 5; i >= 0; i--) c.quadraticCurveTo(w * (i + 0.5) / 6, h + (i % 2 ? 1 : -5), w * i / 6, h - 4); c.closePath(); c.fill();
    for (let i = 1; i < 8; i++) { const x = w * i / 8; line(c, i % 2 ? 4 : 2.6, i % 2 ? 'rgba(140,104,136,.26)' : 'rgba(255,255,255,.5)', [x + Math.sin(i * 2.3) * 5, top + 8 + (i * 7) % 12], [x + Math.sin(i * 1.7) * 7, h - 9]); }
  }
  A.define('piano-upright', (c, w, h, o) => {
    const N = '#6a3324'; for (const x of [10, w - 10]) box(c, x - 5, 84, 10, 40, 2, tone(N, -0.2)); box(c, 2, 12, w - 4, 112, 5, N, 1.2); box(c, 0, 6, w, 9, 4, tone(N, 0.14), 1.3); for (const x of [10, 82]) { box(c, x, 24, 62, 34, 4, tone(N, 0.1)); } flat(c, 14, 28, 54, 26, tone(N, -0.1), 3); flat(c, 86, 28, 54, 26, tone(N, -0.1), 3);
    // The score, two candle holders and the keys
    box(c, 54, 26, 46, 32, 1, '#fff6e2', 0.7); line(c, 1, '#c9b79a', [77, 27], [77, 57]); for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { const x = 58 + k * 4 + (k > 2 ? 14 : 0); ball(c, x, 32 + r * 6.6 + (k * 7 + r * 3) % 4, 1.5, 1.3, '#3a2a30', 0); } for (const x of [22, w - 22]) { bend(c, 2.6, BRASS, x, 48, x + (x < 60 ? -9 : 9), 48, x + (x < 60 ? -9 : 9), 40); box(c, x + (x < 60 ? -11.4 : 6.6), 28, 5, 12, 1, '#fff1d8'); }
    box(c, 0, 66, w, 8, 2, tone(N, 0.08), 1.2); flat(c, 8, 73, w - 16, 9, '#fffaf0'); for (let i = 1; i < 23; i++) line(c, 0.9, '#b9a99a', [8 + i * 6, 73], [8 + i * 6, 82]); for (let i = 0; i < 22; i++) if (![2, 6].includes(i % 7)) flat(c, 12 + i * 6, 73, 3.8, 5.6, '#2a1a22'); box(c, 0, 82, w, 6, 2, tone(N, -0.12), 1.2); for (const x of [70, 77, 84]) box(c, x - 2, 118, 4, 5, 1, BRASS);
    if (!o.bare) { box(c, 45, 96, 64, 8, 3, '#b8506e', 1); for (const x of [50, 104]) line(c, 4, tone(N, -0.3), [x, 104], [x, h - 2]); } if (o.stage < 1) sheet(c, w, h, o.stage);
  });
  A.define('music-stand', (c, w, h) => { line(c, 3.6, IRON, [25, 40], [25, 96]); for (const x of [6, 25, 44]) line(c, 3.4, IRON, [25, 94], [x, h - 1]); box(c, 2, 4, 46, 36, 2, tone(IRON, 0.1)); flat(c, 5, 6, 19, 30, '#fff6e2', 1); flat(c, 26, 6, 19, 30, '#fbeed4', 1); for (let r = 0; r < 4; r++) { line(c, 0.9, '#b9a48a', [7, 12 + r * 6], [22, 12 + r * 6]); line(c, 0.9, '#b9a48a', [28, 12 + r * 6], [43, 12 + r * 6]); for (let k = 0; k < 3; k++) { ball(c, 9 + k * 5, 11 + r * 6 - (k * r) % 3, 1.5, 1.3, '#2f2430', 0); ball(c, 30 + k * 5, 12 + r * 6 - (k + r) % 3, 1.5, 1.3, '#2f2430', 0); } } });
  A.define('record-shelf', (c, w, h) => { box(c, 0, 4, w, h - 14, 4, OAK, 1.2); for (const x of [10, w - 10]) line(c, 5, tone(WOOD, -0.2), [x, h - 12], [x, h - 1]); for (const x0 of [5, 61]) { flat(c, x0, 14, 52, 50, tone(WOOD, -0.5), 2); const cols = ['#c8485e', '#e8b86a', '#4a8a9a', '#7a5a9c', '#f0dcc0', '#d9784a', '#5a7a4a', '#e7a0a4']; for (let i = 0; i < 12; i++) box(c, x0 + 1.5 + i * 4.1, 18 + (i * 5) % 4, 3.7, 46 - (i * 5) % 4, 0.5, cols[(i * 3 + (x0 > 9 ? 2 : 0)) % 8], 0.8); } box(c, 0, 4, w, 7, 3, tone(OAK, 0.14), 1.2); });
  A.define('lamp-amber', (c, w, h, o) => { line(c, 4, BRASS, [28, 48], [28, h - 6]); oval(c, 28, h - 5, 17, 4, BRASS); lampshade(c, o.on, 14, 42, 4, 3, 53, 50, '#e89a4a'); line(c, 1.4, BRASS, [40, 50], [40, 62]); ball(c, 40, 64, 2, 2, BRASS); });
  A.define('desk-oak', (c, w, h, o) => {
    box(c, 4, 14, 40, h - 16, 3, tone(OAK, -0.08), 1.1); for (const y of [19, 38, 57]) { box(c, 8, y, 32, 16, 2, tone(OAK, 0.1)); ball(c, 24, y + 8, 2.6, 2.6, BRASS); } line(c, 6, tone(OAK, -0.2), [w - 10, 14], [w - 8, h - 1]); box(c, 0, 5, w, 9, 3, tone(OAK, 0.1), 1.3);
    if (!o || !o.bare) { box(c, 66, 26, 44, 26, 6, tone(WOOD, 0.05), 1.1); for (const x of [76, 88, 100]) line(c, 3, tone(WOOD, -0.3), [x, 30], [x, 48]); box(c, 66, 52, 44, 7, 3, '#5f8f6a', 1); for (const x of [70, 106]) line(c, 4, tone(WOOD, -0.25), [x, 58], [x, h - 1]); }
    flat(c, 52, 2.6, 26, 3, '#fff6e2', 1); line(c, 1.8, '#e8b86a', [84, 4], [97, 2.4]);
  });
  A.define('lamp-desk', (c, w, h, o) => { const V = '#2f7a56'; if (o.on) { c.fillStyle = round(c, 21, 24, 24, 'rgba(255,230,160,.6)', 'rgba(255,210,120,0)'); c.fillRect(0, 4, 42, 42); } line(c, 3.4, BRASS, [21, 14], [21, 42]); oval(c, 21, 43, 12, 3, BRASS); c.fillStyle = o.on ? grad(c, 0, 2, 0, 18, tone(V, 0.55), '#8fe0a8') : grad(c, 0, 2, 0, 18, tone(V, 0.2), tone(V, -0.3)); c.beginPath(); c.moveTo(5, 18); c.quadraticCurveTo(6, 3, 21, 3); c.quadraticCurveTo(36, 3, 37, 18); c.fill(); if (o.on) flat(c, 7, 17, 28, 3, '#fff4cc', 1); line(c, 1.2, BRASS, [29, 19], [29, 29]); });
  A.define('globe', (c) => { line(c, 3, BRASS, [19, 36], [19, 46]); oval(c, 19, 47, 11, 2.8, tone(WOOD, -0.1)); c.strokeStyle = BRASS; c.lineWidth = 2.6; c.beginPath(); c.arc(19, 20, 17, -1.1, 2.1); c.stroke(); ball(c, 19, 20, 15, 15, '#4f9fc8'); for (const p of [[[9, 12], [18, 9], [20, 17], [13, 22]], [[22, 20], [30, 18], [29, 27], [24, 30]], [[12, 26], [17, 25], [16, 32]]]) shape(c, '#7fbf6a', ...p); oval(c, 13, 12, 4, 3, 'rgba(255,255,255,.45)'); });
  /* What is on the easel: it grows while somebody paints (WOL.Easel, js/themes/moments.js) */
  const CANVASES = [
    (c, v) => { const n = i => clamp01(v * 9 - i); for (let i = 0; i < 4; i++) { c.globalAlpha = n(i); flat(c, 0, i * 11, 60, 12, ['#5a4a9c', '#c86a9c', '#ff9a6a', '#ffd08a'][i]); } c.globalAlpha = n(4); ball(c, 42, 32, 8, 8, '#fff0b0', 0.2); c.globalAlpha = n(5); shape(c, '#4a3f7a', [0, 44], [18, 22], [34, 40], [46, 30], [60, 44]); c.globalAlpha = n(6); flat(c, 0, 42, 60, 12, '#3f6fa8'); c.globalAlpha = n(7); for (let i = 0; i < 5; i++) line(c, 1.8, '#ffe0a8', [30 + i % 2 * 5, 44 + i * 2], [50 - i, 44 + i * 2]); c.globalAlpha = n(8); for (const x of [14, 22]) { ball(c, x, 38, 3, 3.4, '#2f1f30', 0); shape(c, '#2f1f30', [x - 4, 52], [x + 4, 52], [x + 2.6, 41], [x - 2.6, 41]); } },
    (c, v) => { const n = i => clamp01(v * 8 - i); c.globalAlpha = n(0); flat(c, 0, 0, 60, 54, '#f3c6a8'); c.globalAlpha = n(1); flat(c, 0, 40, 60, 14, '#b8506e'); c.globalAlpha = n(2); oval(c, 30, 36, 19, 14, '#4a4048'); c.globalAlpha = n(3); ball(c, 30, 20, 12, 11, '#574b52', 0.4); shape(c, '#4a4048', [19, 16], [20, 4], [28, 11]); shape(c, '#4a4048', [41, 16], [40, 4], [32, 11]); c.globalAlpha = n(4); for (const [x, y] of [[24, 13], [37, 25], [20, 36], [40, 38], [30, 44]]) ball(c, x, y, 4, 3, '#c9824a', 0.1); c.globalAlpha = n(5); for (const x of [25, 35]) { oval(c, x, 20, 3.2, 3.4, '#c8d86a'); oval(c, x, 20, 1.1, 2.8, '#1f1620'); } c.globalAlpha = n(6); shape(c, '#e8879a', [28.4, 24], [31.6, 24], [30, 26]); for (const s of [-1, 1]) line(c, 1, '#f4e6d6', [30 + s * 5, 25], [30 + s * 16, 23]); c.globalAlpha = n(7); heart(c, 50, 9, 5, '#e8597c'); },
    (c, v) => { const n = i => clamp01(v * 8 - i); c.globalAlpha = n(0); flat(c, 0, 0, 60, 54, '#22366e'); c.globalAlpha = n(1); ball(c, 46, 11, 6, 6, '#fff3c4', 0.2); for (let i = 0; i < 9; i++) ball(c, (i * 23) % 58 + 1, (i * 11) % 22 + 2, 1, 1, '#fff', 0); c.globalAlpha = n(2); shape(c, '#6f8fc4', [0, 38], [16, 14], [30, 34], [44, 18], [60, 38]); c.globalAlpha = n(3); flat(c, 0, 36, 60, 18, '#e8f0fa'); c.globalAlpha = n(4); flat(c, 20, 28, 24, 15, '#8a4a34'); c.globalAlpha = n(5); shape(c, '#f6faff', [16, 29], [32, 17], [48, 29]); c.globalAlpha = n(6); flat(c, 24, 32, 6, 6, '#ffd06a'); flat(c, 34, 33, 5, 10, '#4a2a30'); c.globalAlpha = n(7); heart(c, 32, 9, 4, '#ff9ab0'); }
  ];
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  A.define('easel', (c, w, h, o) => {
    const E = WOL.Easel || { n: 0, v: 1 }; line(c, 5, tone(OAK, -0.35), [42, 10], [48, h - 10]); line(c, 5.4, OAK, [40, 4], [8, h - 2]); line(c, 5.4, tone(OAK, -0.12), [44, 4], [76, h - 2]); box(c, 8, 92, 68, 6, 2, tone(OAK, 0.1), 1.2);
    box(c, 9, 30, 66, 62, 1, '#e4d4bc', 0.9); c.save(); c.translate(12, 34); c.beginPath(); c.rect(0, 0, 60, 54); c.clip(); c.fillStyle = '#fff8ea'; c.fillRect(0, 0, 60, 54); const own = !o.thumb && E.mine && WOL.Paintings && WOL.Paintings.get(E.mine); if (own) { const [a, b] = WOL.Paintings.SIZES[own.s], k = Math.min(60 / a, 54 / b); WOL.Paintings.draw(c, own, 30 - a * k / 2, 27 - b * k / 2, a * k, b * k); } else CANVASES[(o.thumb ? 0 : E.n) % CANVASES.length](c, o.thumb ? 1 : E.v); c.restore(); c.globalAlpha = 1;
    for (const [x, col] of [[20, '#d8315e'], [30, '#ffd24a'], [40, '#4f9fc8'], [50, '#6f9f5a']]) box(c, x, 87, 6, 5, 1, col); box(c, 38, 20, 8, 11, 1, tone(OAK, 0.1));
  });
  A.define('tv-retro', (c, w, h, o) => {
    const on = o.on, t = o.t || 0; line(c, 5, tone(WOOD, -0.25), [20, 82], [12, 110]); line(c, 5, tone(WOOD, -0.35), [84, 82], [92, 110]); line(c, 2.4, '#cfd6da', [50, 12], [34, 0]); line(c, 2.4, '#cfd6da', [54, 12], [74, 1]); box(c, 2, 12, 100, 72, 9, OAK, 1.2); box(c, 8, 18, 68, 58, 10, '#2b2532', 0.6);
    c.save(); c.beginPath(); c.roundRect(12, 22, 60, 50, 9); c.clip();
    if (WOL.Shows) WOL.Shows.paint(c, Catalog.get('tv-retro').screen, o); else if (!on) { c.fillStyle = grad(c, 12, 22, 72, 72, '#5d6478', '#343548', '#22202e'); c.fillRect(12, 22, 60, 50); shape(c, 'rgba(255,255,255,.16)', [20, 22], [38, 22], [24, 52], [12, 52]); }
    else {
      // Three channels: a boat under the moon, a cooking show for fish, and two hearts that dance
      const k = Math.floor(t / 14) % 3, u = t * 1.4; c.fillStyle = k === 0 ? grad(c, 0, 22, 0, 72, '#3e5fa8', '#7fa4dc', '#2f4f86') : k === 1 ? grad(c, 0, 22, 0, 72, '#7fdcd2', '#3fa0b4') : grad(c, 0, 22, 0, 72, '#ffb3c8', '#c86a9c'); c.fillRect(12, 22, 60, 50);
      if (k === 0) { ball(c, 60, 32, 6, 6, '#fff3c4', 0.3); const x = 24 + (t * 3) % 40; shape(c, '#8a4a34', [x - 9, 56], [x + 9, 56], [x + 5, 62], [x - 5, 62]); shape(c, '#fff4e4', [x, 38], [x, 55], [x + 10, 55]); for (let i = 0; i < 5; i++) line(c, 2, 'rgba(230,244,255,.7)', [14 + i * 12 + 3 * Math.sin(u + i), 64], [20 + i * 12 + 3 * Math.sin(u + i), 64]); }
      else if (k === 1) for (let i = 0; i < 3; i++) { const x = 14 + ((t * (6 + i * 3) + i * 24) % 66), y = 34 + i * 13; oval(c, x, y, 7, 4.4, ['#ff9a5a', '#ffe08a', '#f3708c'][i]); shape(c, ['#ff9a5a', '#ffe08a', '#f3708c'][i], [x - 6, y], [x - 12, y - 4], [x - 12, y + 4]); }
      else { heart(c, 32 + 3 * Math.sin(u), 46 - 3 * Math.abs(Math.sin(u * 1.5)), 9, '#e8305c'); heart(c, 54 - 3 * Math.sin(u), 46 - 3 * Math.abs(Math.cos(u * 1.5)), 9, '#ff7f9f'); }
      halo(c, 34, 36, 46, '#ffffff', 0.16 + 0.05 * Math.sin(t * 9));
    } c.restore(); for (const y of [30, 44]) ball(c, 89, y, 5.4, 5.4, CREAM); for (let i = 0; i < 4; i++) flat(c, 82, 56 + i * 5, 14, 2.4, tone(OAK, -0.45), 1);
  });
  /* ---------- Rugs, curtains ---------- */

  const RINGS = rings => (c, w, h) => {
    rings.forEach((col, i) => { const k = 1 - i * 0.165; c.fillStyle = grad(c, 0, 0, w, h, tone(col, 0.2), col, tone(col, -0.3)); c.beginPath(); c.ellipse(95, 20, 94 * k, 19.5 * k, 0, 0, 7); c.fill(); });
  };
  A.define('rug-round', RINGS([BERRY, '#f0dfc0', BLUE, '#e6b767', '#f0dfc0', ROSE])); A.define('rug-rosy', RINGS(['#c86a86', '#f6dcd8', '#e39aa8', '#fbeae2', '#d9849a', '#fff4ea'])); A.define('rug-amber', RINGS(['#8a4a2a', '#e6b767', '#a8553a', '#f0d29a', '#c9843a', '#fbe6bc'])); A.define('rug-forest', RINGS(['#3f5f44', '#d8d0a4', '#5f8f6a', '#eae2bc', '#7f9f5a', '#f4ecd0']));
  A.define('rug-berry', (c, w, h) => {
    const q = (u, v) => [22 * (1 - v) + u * (w - 44 * (1 - v)), 3 + v * 42];   // lies in perspective
    for (let i = 0; i < 13; i++) { const v = (i + 0.5) / 13, a = q(0, v), b = q(1, v); line(c, 3, tone(CREAM, -0.15), [a[0] - 7, a[1]], [a[0], a[1]]); line(c, 3, tone(CREAM, -0.3), [b[0], b[1]], [b[0] + 7, b[1]]); }
    const band = (u0, v0, u1, v1, col) => shape(c, grad(c, 0, 0, w, h, tone(col, 0.18), col, tone(col, -0.3)), q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1));
    band(0, 0, 1, 1, WINE); band(0.03, 0.09, 0.97, 0.91, BERRY); band(0.075, 0.2, 0.925, 0.8, '#ecca9a'); band(0.095, 0.27, 0.905, 0.73, '#a8304e');
    for (let i = 0; i < 5; i++) { const u = 0.18 + i * 0.16, s = 0.055; shape(c, i % 2 ? '#e8b75c' : '#f2dfc2', q(u, 0.32), q(u + s, 0.5), q(u, 0.68), q(u - s, 0.5)); shape(c, i % 2 ? NAVY : BERRY, q(u, 0.42), q(u + s * 0.45, 0.5), q(u, 0.58), q(u - s * 0.45, 0.5)); }
  });
  A.define('rug-sheep', (c, w, h) => {
    const R = Noise.rng(4);
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, k = [1, 0.72, 0.36][pass]; ball(c, 75 + Math.cos(a) * 62 * k, 20 + Math.sin(a) * 13 * k - pass, 11 + R() * 3, 6 + R() * 1.5, ['#d8c6b4', '#efe2d0', '#fff6e8'][pass], 0.7); }
  });
  function curtains(c, w, col, rod, sheer) {
    for (const s of [0, 1]) {
      const X = x => s ? w - x : x, N = 6;
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1.04) / N, at = (u, y) => y < 1 ? 5 + u * 62 : y < 2 ? 6 + u * 33 : 3 + u * 48;
        const lit = (i % 2 ? -0.2 : 0.26) - u0 * 0.12 - s * 0.1;
        c.fillStyle = grad(c, 0, 12, 0, 188, tone(col, lit - 0.12), tone(col, lit + 0.08), tone(col, lit - 0.22));
        c.beginPath(); c.moveTo(X(at(u0, 0)), 11); c.lineTo(X(at(u1, 0)), 11);
        c.bezierCurveTo(X(at(u1, 0)), 70, X(at(u1, 1) + 4), 96, X(at(u1, 1)), 122); c.quadraticCurveTo(X(at(u1, 1) + 2), 142, X(at(u1, 2)), 187);
        c.lineTo(X(at(u0, 2)), 187); c.quadraticCurveTo(X(at(u0, 1)), 142, X(at(u0, 1)), 122); c.bezierCurveTo(X(at(u0, 1)), 96, X(at(u0, 0)), 70, X(at(u0, 0)), 11); c.fill();
      }
      c.strokeStyle = sheer || GOLD; c.lineWidth = 6; c.beginPath(); c.moveTo(X(4), 121); c.quadraticCurveTo(X(22), 129, X(41), 120); c.stroke();
    }
    box(c, 2, 5, w - 4, 7, 3, rod, 1.1); ball(c, 4, 8.5, 6, 6, rod); ball(c, w - 4, 8.5, 6, 6, rod);
  }
  A.define('curtains-cream', (c, w) => curtains(c, w, '#ead7ba', WOOD, ROSE));
  A.define('curtains-berry', (c, w) => curtains(c, w, '#a83250', BRASS, GOLD));

  /* ---------- Pictures on the wall ---------- */

  const paint = {
    hills(c, w, h) {
      flat(c, 0, 0, w, h, grad(c, 0, 0, 0, h * 0.75, '#6d7fb8', '#e59aa8', '#ffd59a'));
      oval(c, w * 0.62, h * 0.45, h * 0.15, h * 0.15, '#fff3c8');
      const hill = (y, a, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); c.bezierCurveTo(w * 0.25, y - a, w * 0.4, y - a * 0.6, w * 0.55, y); c.bezierCurveTo(w * 0.7, y - a * 0.8, w * 0.85, y - a * 1.1, w, y - a * 0.3); c.lineTo(w, h); c.fill(); };
      hill(h * 0.62, h * 0.34, '#9a7bb0'); hill(h * 0.78, h * 0.22, '#5f6a9a'); hill(h * 0.95, h * 0.2, '#3f6a5c');
    },
    moon(c, w, h) {
      flat(c, 0, 0, w, h, grad(c, 0, 0, 0, h, '#26356e', '#5c74b4', '#8fa6d2'));
      halo(c, w * 0.5, h * 0.3, h * 0.36, '#fff2cc', 0.55); oval(c, w * 0.5, h * 0.3, w * 0.2, w * 0.2, '#fff6dc');
      flat(c, 0, h * 0.64, w, h * 0.4, grad(c, 0, h * 0.64, 0, h, '#3a5590', '#1f2f60'));
      [[0.7, 0.34], [0.79, 0.22], [0.89, 0.3]].forEach(([y, q]) => flat(c, w * (0.5 - q / 2), h * y, w * q, h * 0.05, '#fbe9b8', 1));
    },
    two(c, w, h) {
      flat(c, 0, 0, w, h, grad(c, 0, 0, 0, h, '#a9cfe6', '#ffe9c8')); oval(c, w * 0.5, h * 1.25, w * 0.85, h * 0.5, '#86ab5c');
      line(c, h * 0.09, '#7a4c38', [w * 0.68, h * 0.85], [w * 0.7, h * 0.45]);
      [[0.56, 0.36, 0.2], [0.72, 0.24, 0.24], [0.86, 0.38, 0.19], [0.7, 0.42, 0.2]].forEach(([x, y, r]) => ball(c, w * x, h * y, h * r * 1.15, h * r, '#f39ab4', 0.7));
      const one = (x, col, hair, q) => { box(c, x - h * 0.065, h * (0.84 - 0.3 * q), h * 0.13, h * 0.3 * q, 2, col, 0.6); oval(c, x, h * (0.79 - 0.3 * q), h * 0.07, h * 0.075, hair); };
      one(w * 0.24, '#3f62a8', '#4a2c26', 1.05); one(w * 0.36, '#e8506c', '#5a3026', 0.92);
    },
    heart(c, w, h) { flat(c, 0, 0, w, h, '#ffe9dc'); heart(c, w / 2, h * 0.5, Math.min(w, h) * 0.38, '#e8506c'); },
    flower(c, w, h) { flat(c, 0, 0, w, h, '#cfe0e6'); line(c, w * 0.1, '#5f9450', [w / 2, h], [w / 2, h * 0.5]); flower(c, w / 2, h * 0.38, Math.min(w, h) * 0.4, '#f0a03c', '#6b3f28', 7); },
    cat(c, w, h) { flat(c, 0, 0, w, h, '#f4cf86'); oval(c, w / 2, h * 0.95, w * 0.3, h * 0.42, '#4a3040'); oval(c, w / 2, h * 0.42, w * 0.23, h * 0.18, '#4a3040'); shape(c, '#4a3040', [w * 0.28, h * 0.4], [w * 0.31, h * 0.14], [w * 0.48, h * 0.3]); shape(c, '#4a3040', [w * 0.72, h * 0.4], [w * 0.69, h * 0.14], [w * 0.52, h * 0.3]); },
    star(c, w, h) { flat(c, 0, 0, w, h, '#33477f'); star(c, w / 2, h * 0.52, Math.min(w, h) * 0.42, '#ffe08c'); },
    sea(c, w, h) { flat(c, 0, 0, w, h * 0.55, '#f8cf9e'); flat(c, 0, h * 0.5, w, h * 0.5, '#5f97b0'); shape(c, '#fff4e4', [w * 0.5, h * 0.12], [w * 0.5, h * 0.6], [w * 0.16, h * 0.6]); shape(c, '#e87a78', [w * 0.56, h * 0.2], [w * 0.56, h * 0.6], [w * 0.82, h * 0.6]); shape(c, '#7a4630', [w * 0.12, h * 0.66], [w * 0.88, h * 0.66], [w * 0.74, h * 0.82], [w * 0.26, h * 0.82]); }
  };
  A.define('frame-hills', (c, w, h) => frame(c, 0, 0, w, h, 5.5, WOOD, paint.hills, 2.5));
  A.define('frame-moon', (c, w, h) => frame(c, 0, 0, w, h, 5, tone(BRASS, -0.05), paint.moon, 2.5));
  A.define('frame-two', (c, w, h) => frame(c, 0, 0, w, h, 5.5, '#8a4a3a', paint.two, 2.5));
  A.define('frame-gallery', (c, w, h) => {
    frame(c, 2, 8, 42, 52, 4, WOOD, paint.flower, 2); frame(c, 50, 0, 36, 36, 4, BRASS, paint.heart, 0); frame(c, 92, 10, 42, 34, 4, '#8a4a3a', paint.sea, 0);
    frame(c, 50, 42, 40, 46, 4, '#6d5a8a', paint.cat, 0); frame(c, 96, 50, 34, 34, 4, WOOD, paint.star, 0);
  });
  A.define('frame-heart', (c, w, h) => { shape(c, tone(DARK, -0.2), [18, 12], [31, 35], [22, 35]); frame(c, 1, 1, 28, 34, 3.6, BRASS, paint.heart, 0); });
  A.define('photo-string', (c, w, h) => {
    const y = x => 5 + 15 * (1 - ((x - 95) / 95) ** 2);
    bend(c, 2.6, tone(OAK, 0.1), 1, 4, 95, 36, 189, 4);
    ['hills', 'heart', 'cat', 'moon', 'flower'].forEach((k, i) => { const x = 20 + i * 37.5, q = y(x) - 2; c.save(); c.translate(x, q); c.rotate((x - 95) * -0.0022 + (i % 2 ? 0.05 : -0.05)); flat(c, -13, 2, 26, 29, '#fff5e4', 1); c.translate(-10.5, 4.5); c.beginPath(); c.rect(0, 0, 21, 20); c.clip(); paint[k](c, 21, 20); c.restore(); box(c, x - 2.5, q - 3, 5, 9, 1, OAK); });
  });

  /* ---------- Lights ---------- */

  const COLD = '#8d7f86';
  A.define('fairy-lights', (c, w, h, o) => {
    const y = x => { const u = (x % 90) / 90; return 5 + 25 * 4 * u * (1 - u); };
    c.strokeStyle = '#4f6b46'; c.lineWidth = 2.6; c.beginPath(); for (let x = 0; x <= w; x += 6) c.lineTo(x, y(x)); c.stroke();
    for (let i = 0; i < 18; i++) {
      const x = 8 + i * 15, q = y(x) + 6, k = o.on ? 0.72 + 0.28 * waver(o.t * 0.4, i * 3.3) : 0;
      if (o.on) halo(c, x, q, 9, '#ffb85c', 0.5 * k);
      oval(c, x, q, 3.8, 4.8, o.on ? (k > 0.75 ? '#fff3c4' : '#ffd07c') : COLD);
    }
  });
  A.define('string-globes', (c, w, h, o) => {
    const y = x => { const u = (x % 155) / 155; return 5 + 30 * 4 * u * (1 - u); };
    c.strokeStyle = '#4a3a44'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= w; x += 5) c.lineTo(x, y(x)); c.stroke();
    for (let i = 0; i < 11; i++) {
      const x = 14 + i * 28.2, q = y(x);
      flat(c, x - 3, q, 6, 7, '#5a4450', 1);
      if (o.on) { halo(c, x, q + 14, 17, '#ffae58', 0.5); c.fillStyle = round(c, x - 1, q + 13, 9, '#fffbe6', '#ffdf98', '#ffb257'); } else c.fillStyle = grad(c, x - 8, q + 6, x + 8, q + 22, '#c9bcc0', '#85767f');
      c.beginPath(); c.arc(x, q + 14, 8, 0, 7); c.fill();
    }
  });
  A.define('star-paper', (c, w, h, o) => {
    line(c, 2.6, '#6a5560', [35, 0], [35, 38]);
    if (o.on) halo(c, 35, 68, 36, '#ffa850', 0.4);
    const x = 35, y = 69, R = 33, r = 14.5;
    for (let i = 0; i < 10; i++) { const p = k => { const a = k / 10 * 6.283 - 1.571, q = k % 2 ? r : R; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; };
      const lit = i % 2 ? -0.16 : 0.2, col = o.on ? tone('#ffb04e', lit + 0.18) : tone('#b99a88', lit - 0.22); shape(c, col, [x, y], p(i), p(i + 1)); }
    oval(c, x, y, 7, 7, o.on ? '#fff4cc' : '#a58d86');
  });
  A.define('heart-neon', (c, w, h, o) => {
    const p = (q, col) => { heartPath(c, 36, 33, 25); c.strokeStyle = col; c.lineWidth = q; c.stroke(); };
    if (o.on) { p(20, 'rgba(255,60,130,.16)'); p(13, 'rgba(255,80,145,.4)'); p(7.5, '#ff5c9c'); p(3.4, '#ffe3ee'); } else { p(8, '#6d4a5e'); p(4, '#b592a4'); }
  });
  const candle = (c, x, y, w, h, col) => { box(c, x - w / 2, y, w, h, 2, col, 0.8); oval(c, x, y + 1, w / 2, 2, tone(col, 0.4)); };
  A.define('candles', (c, w, h, o) => {
    oval(c, 22, 32, 21, 4, tone(BRASS, -0.35)); oval(c, 22, 30.5, 21, 3.6, BRASS);
    candle(c, 22, 12, 10, 19, '#fbeed6'); candle(c, 10, 19, 9, 12, '#eeb0ae'); candle(c, 34, 21, 9, 10, '#f3d9a8');
    if (o.on) { flame(c, 22, 11, 4.6, o.t, 0); flame(c, 10, 18, 4, o.t, 1); flame(c, 34, 20, 4, o.t, 2); } else for (const [x, y] of [[22, 8], [10, 15], [34, 17]]) line(c, 1.8, INK, [x, y], [x, y + 4]);
  });
  A.define('lantern-iron', (c, w, h, o) => {
    c.strokeStyle = IRON; c.lineWidth = 3; c.beginPath(); c.arc(18, 7, 5.5, 0, 7); c.stroke();
    shape(c, tone(IRON, 0.1), [18, 8], [33, 22], [3, 22]);
    flat(c, 5, 22, 26, 29, o.on ? round(c, 18, 40, 21, '#ffe6a4', '#ffb25a', '#b8612e') : grad(c, 5, 22, 31, 50, '#6f7e92', '#3d4358'));
    candle(c, 18, 40, 9, 11, '#fbeed6'); if (o.on) flame(c, 18, 39, 4.8, o.t, 5);
    for (const x of [3, 28]) box(c, x, 21, 5, 31, 1, IRON); line(c, 2.4, tone(IRON, -0.2), [18, 22], [18, 27]); box(c, 1, 50, 34, 8, 2, IRON);
  });

  /* ---------- Little things ---------- */

  A.define('bunting', (c, w, h) => {
    const y = x => 4 + 9 * 4 * (x / w) * (1 - x / w), cols = [BERRY, '#f3e2c4', BLUE, '#e8b45c', ROSE, MOSS];
    for (let i = 0; i < 8; i++) { const x = 3 + i * 31, a = y(x), b = y(x + 26), col = cols[i % 6]; shape(c, grad(c, x, a, x + 20, a + 28, tone(col, 0.3), col, tone(col, -0.25)), [x, a], [x + 26, b], [x + 13, (a + b) / 2 + 29]); oval(c, x + 13, (a + b) / 2 + 9, 4.2, 4.2, i % 2 ? BERRY : '#fff3dc'); }
    c.strokeStyle = tone(CREAM, -0.2); c.lineWidth = 2.6; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y(x)); c.stroke();
  });
  A.define('mirror-round', (c, w, h) => {
    ball(c, 33, 33, 32.5, 32.5, GOLD, 1.1);
    c.fillStyle = grad(c, 14, 10, 54, 58, '#f2f7fa', '#a8c0d6', '#667aa0'); c.beginPath(); c.arc(33, 33, 26, 0, 7); c.fill();
    line(c, 6, 'rgba(255,255,255,.75)', [20, 38], [38, 17]); line(c, 3.4, 'rgba(255,255,255,.5)', [32, 44], [46, 28]);
  });
  A.define('clock-cuckoo', (c, w, h, o) => {
    const s = Math.sin((o.t || 0) * 3.6) * 0.34, col = '#9a5f3a';
    c.save(); c.translate(27, 54); c.rotate(s); line(c, 3, BRASS, [0, 0], [0, 27]); ball(c, 0, 30, 6, 6, GOLD); c.restore();
    line(c, 2.4, BRASS, [15, 54], [15, 78]); box(c, 12, 76, 6, 13, 2, tone(MOSS, -0.2)); line(c, 2.4, BRASS, [39, 54], [39, 70]); box(c, 36, 68, 6, 13, 2, tone(MOSS, -0.2));
    box(c, 8, 20, 38, 38, 2, col); shape(c, tone(DARK, -0.1), [27, 0], [54, 24], [48, 29], [27, 11], [6, 29], [0, 24]);
    flat(c, 21, 15, 12, 11, '#3a201c', 2); ball(c, 27, 21, 4, 4, '#7fb0d0'); shape(c, GOLD, [29, 20], [35, 22], [29, 24]);
    oval(c, 27, 42, 13, 13, tone(BRASS, -0.1)); oval(c, 27, 42, 10.5, 10.5, '#fff1d6'); line(c, 2.6, INK, [27, 42], [27, 34.5]); line(c, 2.6, INK, [27, 42], [32, 45]);
    leaf(c, 8, 56, 2.5, 11, 6, LEAF); leaf(c, 46, 56, 0.6, 11, 6, LEAF);
  });
  A.define('gramophone', (c, w, h, o) => {
    box(c, 6, 68, 54, 22, 3, WOOD, 1.1); box(c, 3, 87, 60, 5, 1, DARK); box(c, 3, 64, 60, 6, 2, OAK); flat(c, 24, 76, 18, 7, GOLD, 2);
    oval(c, 28, 62, 23, 5, '#2c1d28'); oval(c, 28, 61, 8, 2, BERRY);
    const a = o.on ? (o.t || 0) * 4 : 0.6; bend(c, 1.8, 'rgba(255,240,225,.6)', 28 + Math.cos(a) * 9, 61 + Math.sin(a) * 2, 28 + Math.cos(a) * 14, 61 + Math.sin(a) * 3.2, 28 + Math.cos(a) * 20, 61 + Math.sin(a) * 4.2);
    bend(c, 5.5, BRASS, 58, 64, 66, 48, 48, 42); line(c, 3, tone(BRASS, 0.2), [54, 56], [36, 60]);
    // The horn, a flower of brass
    c.save(); c.translate(32, 25); c.rotate(-0.32);
    shape(c, tone(BRASS, -0.35), [-9, 20], [10, 21], [22, 24], [14, 14]);
    for (let i = 0; i < 9; i++) { const q = i / 9 * 6.283; oval(c, Math.cos(q) * 18, Math.sin(q) * 15, 10, 9, tone(BRASS, 0.42 - 0.75 * (0.5 + 0.5 * Math.sin(q - 0.4)))); }
    c.fillStyle = round(c, -1, 1, 20, '#5a2c22', '#a86a34', '#f2c468'); c.beginPath(); c.ellipse(0, 0, 19, 15.5, 0, 0, 7); c.fill(); c.restore();
    if (o.on) for (let i = 0; i < 2; i++) { const u = ((o.t || 0) * 0.32 + i * 0.5) % 1, x = 14 + i * 26 + Math.sin(u * 7) * 4, y = 16 - u * 14; c.globalAlpha = Math.sin(u * 3.14); oval(c, x, y, 3.6, 3, '#ffd9e4'); line(c, 2.4, '#ffd9e4', [x + 3, y], [x + 3, y - 9]); c.globalAlpha = 1; }
  });
  A.define('snow-globe', (c, w, h, o) => {
    box(c, 5, 32, 26, 10, 3, WOOD, 1.1); flat(c, 8, 31, 20, 4, GOLD, 1);
    c.save(); c.beginPath(); c.arc(18, 17, 16, 0, 7); c.clip();
    flat(c, 0, 0, 36, 36, grad(c, 0, 0, 0, 34, '#3f5c96', '#8fb4dc')); oval(c, 18, 33, 20, 9, '#f6faff');
    box(c, 11, 17, 14, 10, 1, WOOD); shape(c, '#f6faff', [18, 8], [28, 18], [8, 18]); flat(c, 15, 20, 6, 6, '#ffd884', 1);
    for (let i = 0; i < 12; i++) { const u = (Noise.hash2(i, 1) + (o.t || 0) * (0.09 + 0.06 * Noise.hash2(i, 2))) % 1; oval(c, 4 + Noise.hash2(i, 3) * 28 + Math.sin(u * 6 + i) * 2, u * 32, 1.5, 1.5, '#ffffff'); }
    c.restore();
    c.strokeStyle = 'rgba(235,245,255,.75)'; c.lineWidth = 2; c.beginPath(); c.arc(18, 17, 15.5, 0, 7); c.stroke(); bend(c, 3, 'rgba(255,255,255,.85)', 7, 15, 8, 8, 14, 5);
  });
  function needles(c, x, y, n, r, seed) { for (let i = 0; i < n; i++) { const a = Noise.hash2(i, seed) * 6.283, q = r * (0.7 + 0.5 * Noise.hash2(i, seed + 1)); line(c, 3, tone(PINE, Math.sin(a) < 0 ? 0.3 : -0.25), [x, y], [x + Math.cos(a) * q, y + Math.sin(a) * q]); } }
  A.define('wreath', (c, w, h) => {
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; needles(c, 33 + Math.cos(a) * 22, 33 + Math.sin(a) * 22, 6, 9, i * 5); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.4; if (Math.abs(a - 1.57) > 0.4) ball(c, 33 + Math.cos(a) * 22, 33 + Math.sin(a) * 22, 3.6, 3.6, '#e0404e'); }
    const r = '#d63a4e'; shape(c, tone(r, -0.25), [32, 56], [22, 70], [30, 70]); shape(c, tone(r, -0.3), [34, 56], [44, 70], [36, 70]); ball(c, 24, 54, 10, 7, r); ball(c, 43, 54, 10, 7, r); ball(c, 33, 55, 5, 5, tone(r, 0.2));
  });
  A.define('garland-pine', (c, w, h) => {
    const y = x => { const u = (x % 115) / 115; return 10 + 18 * 4 * u * (1 - u); };
    for (let x = 6; x < w; x += 7) needles(c, x, y(x), 7, 10, x * 3);
    for (let i = 0; i < 14; i++) { const x = 12 + i * 16; ball(c, x, y(x) + (i % 2 ? 3 : -2), 4, 4, i % 3 === 1 ? GOLD : '#e0404e'); }
    for (const x of [4, 115, 226]) { ball(c, Math.max(9, Math.min(w - 9, x)) - 5, 9, 7, 5.5, '#d63a4e'); ball(c, Math.max(9, Math.min(w - 9, x)) + 5, 9, 7, 5.5, '#c22f45'); }
  });
  A.define('christmas-tree', (c, w, h, o) => {
    box(c, 64, 176, 16, 20, 2, DARK); pot(c, 72, 184, 20, 15, 21, CLAY);
    const tiers = [[176, 66, 58], [138, 54, 54], [100, 42, 50], [66, 28, 44]];
    tiers.forEach(([y, r, up], j) => {
      c.fillStyle = grad(c, 72 - r, y - up, 72 + r * 0.7, y + 6, tone(PINE, 0.34), PINE, tone(PINE, -0.5));
      c.beginPath(); c.moveTo(72, y - up); c.quadraticCurveTo(72 - r * 0.35, y - up * 0.4, 72 - r, y);
      const n = 5; for (let i = 0; i < n; i++) { const x0 = 72 - r + i * 2 * r / n, x1 = x0 + 2 * r / n; c.quadraticCurveTo((x0 + x1) / 2, y + 13, x1, y - (i === n - 1 ? 0 : 1)); }
      c.quadraticCurveTo(72 + r * 0.35, y - up * 0.4, 72, y - up); c.fill();
      bend(c, 3.4, tone(GOLD, j % 2 ? 0 : 0.25), 72 - r * 0.72, y - 12, 72, y + 6, 72 + r * 0.6, y - 20);
    });
    const cols = ['#ff6a6a', '#ffd36a', '#8fd0ff', '#ff9ac0', '#fff2c4'];
    for (let i = 0; i < 26; i++) {
      const v = (i + 0.5) / 26, y = 42 + v * 132, r = (10 + v * 50) * (0.35 + 0.6 * Noise.hash2(i, 5)), x = 72 + (i % 2 ? r : -r), k = o.on ? 0.62 + 0.38 * waver(o.t * 0.45, i * 2.7) : 0, col = cols[i % 5];
      if (o.on) halo(c, x, y, 9, col, 0.55 * k);
      oval(c, x, y, 3.8, 3.8, o.on ? tone(col, 0.15 + 0.4 * k) : tone(col, -0.45));
    }
    if (o.on) halo(c, 72, 14, 20, '#ffd870', 0.5); star(c, 72, 15, 14, o.on ? '#ffe590' : BRASS); star(c, 71, 14, 7, o.on ? '#fffbe0' : GOLD);
    const gift = (x, y, a, b, col, tie) => { box(c, x, y, a, b, 2, col); flat(c, x + a / 2 - 3, y, 6, b, tie); ball(c, x + a / 2 - 5, y - 2, 6, 4, tie); ball(c, x + a / 2 + 5, y - 2, 6, 4, tie); };
    gift(8, 178, 34, 26, BERRY, GOLD); gift(36, 188, 24, 16, BLUE, '#fff0dc');
  });

  /* ---------- Plants ---------- */

  A.define('plant-fern', (c, w, h) => {
    // Fronds that arch over, each on its own shadow so they stay apart
    const frond = (a, r, col) => {
      const x = 33 + Math.sin(a) * 29 * r, y = 46 - Math.cos(a) * 44 * r + Math.abs(a) * 8, mx = 33 + Math.sin(a) * 17 * r, my = y - 9 * Math.abs(a) - 3;
      for (const [q, k] of [[9.5, '#1f4630'], [5.8, col]]) { bend(c, q, k, 33, 52, mx, my, x, y + 4); }
      bend(c, 2, tone(col, 0.4), 33, 50, mx - 1, my - 1, x, y + 2);
    };
    for (const a of [-1.45, 1.5, -0.75, 0.8]) frond(a, 1, '#3f8247'); for (const a of [-1.15, 1.2, -0.3, 0.34]) frond(a, 0.96, '#5aa552'); for (const a of [-1.6, 1.62, -0.6, 0.12, 0.72]) frond(a, 0.7, '#8cc764');
    pot(c, 33, 48, 18, 12, 26, CLAY);
  });
  A.define('plant-monstera', (c, w, h) => {
    const one = (x, y, a, s, col) => {
      bend(c, 4, '#2f6a40', 50, 104, 50 + (x - 50) * 0.3, y + 20, x, y);
      const body = (q, fill) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s * q, s * q); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-14, -18, 0, -26, 16, -21); c.bezierCurveTo(32, -17, 40, -5, 45, 2); c.bezierCurveTo(36, 13, 26, 22, 13, 21); c.bezierCurveTo(-5, 24, -13, 15, 0, 0); c.fillStyle = fill; c.fill(); c.restore(); };
      body(1.14, '#1c4030');
      c.save(); c.translate(x, y); c.rotate(a); const up = Math.cos(a) >= 0 ? 1 : -1; const g = grad(c, 0, -20 * up * s, 0, 20 * up * s, tone(col, 0.42), col, tone(col, -0.3)); c.restore();
      c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-14, -18, 0, -26, 16, -21); c.bezierCurveTo(32, -17, 40, -5, 45, 2); c.bezierCurveTo(36, 13, 26, 22, 13, 21); c.bezierCurveTo(-5, 24, -13, 15, 0, 0); c.fillStyle = g; c.fill();
      for (const [u, d] of [[12, -1], [25, -1], [12, 1], [25, 1]]) shape(c, '#1c4030', [u + 10, d * 23], [u, d * 7], [u + 2, d * 23]);
      line(c, 2.6, tone(col, 0.6), [2, 0], [36, 1]); c.restore();
    };
    one(42, 52, -2.55, 0.9, '#3f8450'); one(60, 48, -0.55, 0.92, '#3a7c50'); one(51, 40, -1.55, 0.86, '#55a058'); one(34, 84, 2.95, 0.72, '#69b45c'); one(66, 82, 0.12, 0.74, '#4f9654'); one(50, 80, -1.35, 0.66, '#8fcb6c');
    pot(c, 50, 98, 23, 16, 32, '#e8dcc8'); flat(c, 32, 112, 36, 4, BLUE);
  });
  A.define('plant-cactus', (c, w, h) => {
    const g = '#5f9f62'; box(c, 10, 9, 14, 28, 7, g, 1.1); for (const x of [14, 19]) line(c, 1.6, tone(g, 0.4), [x, 14], [x, 32]);
    bend(c, 6.5, tone(g, 0.12), 11, 27, 4, 27, 4, 19); bend(c, 6.5, tone(g, -0.2), 24, 24, 31, 24, 30, 15);
    flower(c, 17, 7, 8, '#ff86a6', '#ffe28a'); pot(c, 17, 31, 12, 9, 15, '#d8744e');
  });
  A.define('plant-hanging', (c, w, h) => {
    for (const x of [14, 33, 52]) line(c, 2.2, tone(CREAM, -0.2), [33, 1], [x, 36]);
    const vine = (x0, x1, y1, n, i) => { bend(c, 2.8, '#4a8048', x0, 38, x1, 46, x1, y1); for (let k = 0; k < n; k++) { const u = (k + 0.6) / n, y = 42 + (y1 - 42) * u, x = x0 + (x1 - x0) * Math.min(1, u * 2.4), s = k % 2 ? 1 : -1; leaf(c, x, y, s > 0 ? 0.7 : 2.45, 14, 8.5, [LEAF, LIME, '#4a8a50'][(k + i) % 3]); } };
    vine(16, 6, 84, 5, 0); vine(26, 22, 112, 7, 1); vine(42, 44, 96, 6, 2); vine(52, 60, 74, 4, 0);
    for (const [a, q] of [[-2.7, LEAF], [-2.1, LIME], [-1.5, LEAF], [-0.9, LIME], [-0.4, LEAF]]) leaf(c, 33, 38, a, 22, 11, q);
    c.fillStyle = grad(c, 12, 34, 50, 60, tone(CREAM, 0.3), CREAM, tone(CREAM, -0.4)); c.beginPath(); c.moveTo(12, 36); c.lineTo(54, 36); c.quadraticCurveTo(52, 58, 33, 59); c.quadraticCurveTo(14, 58, 12, 36); c.fill(); flat(c, 14, 43, 38, 4, CLAY);
  });
  A.define('vase-tulips', (c, w, h) => {
    const T = [[8, 18, '#f07f98'], [16, 9, '#ff9db0'], [25, 5, '#f4b8b4'], [33, 11, '#ee7390'], [40, 20, '#ffa6b8']];
    T.forEach(([x, y], i) => bend(c, 3, i % 2 ? LEAF : '#4a8a4c', 23, 40, 22 + (x - 23) * 0.4, 26, x, y + 6));
    leaf(c, 22, 40, -2.4, 25, 7, LEAF); leaf(c, 25, 40, -0.65, 25, 7, '#4f9250');
    T.forEach(([x, y, col]) => { ball(c, x, y, 5.6, 7, col); shape(c, tone(col, 0.35), [x - 5, y - 4], [x - 2, y - 8], [x, y - 2]); shape(c, tone(col, -0.15), [x + 5, y - 4], [x + 2, y - 8], [x, y - 2]); });
    c.fillStyle = grad(c, 10, 34, 34, 58, '#e6eef6', BLUE, tone(BLUE, -0.45)); c.beginPath(); c.moveTo(15, 34); c.lineTo(31, 34); c.quadraticCurveTo(29, 40, 35, 47); c.quadraticCurveTo(36, 57, 30, 58); c.lineTo(16, 58); c.quadraticCurveTo(10, 57, 11, 47); c.quadraticCurveTo(17, 40, 15, 34); c.fill();
  });
  A.define('vase-sunflowers', (c, w, h) => {
    const F = [[15, 24, 14], [44, 22, 14], [30, 14, 15]];
    F.forEach(([x, y]) => bend(c, 3.6, '#5a8f46', 30, 56, 30 + (x - 30) * 0.4, 38, x, y)); leaf(c, 28, 48, 2.9, 24, 10, LEAF); leaf(c, 32, 48, 0.2, 24, 10, '#4f8f4c');
    F.forEach(([x, y, r], i) => { star(c, x, y, r, '#e89a28', 12, 0.66, i); star(c, x - 0.5, y - 0.5, r * 0.88, '#ffcf4a', 12, 0.62, i + 0.13); ball(c, x, y, r * 0.44, r * 0.44, '#6e3f24'); });
    ball(c, 30, 61, 16, 15, CREAM); flat(c, 21, 44, 18, 7, CREAM, 2); c.strokeStyle = tone(CREAM, -0.2); c.lineWidth = 4; c.beginPath(); c.arc(46, 58, 7, -1.5, 1.6); c.stroke(); flat(c, 15, 60, 30, 5, tone(BLUE, 0.05), 2);
  });
  A.define('pot-lavender', (c, w, h) => {
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.5, x = 22 + Math.sin(a) * 25, y = 30 - Math.cos(a) * 24, col = i % 2 ? '#a98be0' : '#8468c0'; bend(c, 2.4, '#7a9a68', 22, 34, 22 + (x - 22) * 0.4, 22, x, y + 8); for (let k = 0; k < 3; k++) oval(c, x - (x - 22) * k * 0.09, y + k * 4.8, 3.9, 3.4, tone(col, 0.3 - k * 0.2)); }
    pot(c, 22, 31, 14, 10.5, 21, '#e6d6c2'); flat(c, 13, 42, 18, 3.4, '#9c80d0');
  });
  A.define('bonsai-cherry', (c, w, h) => {
    const col = '#7a4a38'; bend(c, 8, col, 38, 54, 22, 44, 34, 32); bend(c, 5.5, tone(col, 0.12), 32, 36, 46, 30, 54, 25); bend(c, 5, col, 33, 34, 24, 26, 20, 23);
    for (const [x, y, r] of [[18, 20, 12], [30, 12, 13], [44, 16, 12], [57, 23, 12], [36, 21, 10]]) ball(c, x, y, r * 1.15, r * 0.82, '#f6a6bf', 0.85);
    for (let i = 0; i < 16; i++) oval(c, 10 + Noise.hash2(i, 2) * 54, 5 + Noise.hash2(i, 8) * 24, 2.8, 2.3, i % 3 ? '#fff0f3' : '#e76f94');
    oval(c, 36, 53, 24, 3.6, MOSS); shape(c, grad(c, 8, 52, 60, 64, tone(NAVY, 0.35), NAVY, tone(NAVY, -0.35)), [8, 53], [64, 53], [58, 62], [14, 62]); flat(c, 6, 52, 60, 4, tone(NAVY, 0.28), 2);
    oval(c, 60, 50, 2.6, 1.8, '#ffc4d4');
  });
  A.define('lemon-tree', (c, w, h) => {
    box(c, 41, 72, 8, 62, 3, '#93633f'); bend(c, 5, '#93633f', 45, 84, 38, 74, 30, 66); bend(c, 5, tone('#93633f', -0.2), 45, 82, 54, 74, 62, 66);
    for (const [x, y, r, k] of [[45, 54, 32, -0.25], [22, 50, 20, 0], [68, 52, 20, -0.2], [30, 28, 21, 0.1], [58, 28, 21, -0.05], [44, 18, 17, 0.16], [45, 44, 22, 0.05]]) ball(c, x, y, r, r * 0.92, tone('#5a9a4c', k));
    for (let i = 0; i < 22; i++) leaf(c, 12 + Noise.hash2(i, 4) * 62, 12 + Noise.hash2(i, 6) * 58, Noise.hash2(i, 9) * 6.2, 11, 6, i % 2 ? LIME : LEAF);
    for (const [x, y] of [[20, 40], [36, 60], [52, 34], [70, 54], [34, 22], [58, 64], [68, 32]]) ball(c, x, y, 5.4, 6.2, '#ffd94a');
    pot(c, 45, 130, 24, 17, 35, CLAY);
  });
  A.define('ivy-roses', (c, w, h) => {
    const y = x => 30 + Math.sin(x * 0.045) * 13;
    c.strokeStyle = '#6a5038'; c.lineWidth = 4; c.beginPath(); for (let x = 2; x <= 168; x += 5) c.lineTo(x, y(x)); c.stroke();
    const down = [[24, 34], [66, 26], [112, 38], [148, 24]]; down.forEach(([x, q]) => bend(c, 3, '#5a7a44', x, y(x), x + 8, y(x) + q * 0.5, x + 3, y(x) + q));
    for (let i = 0; i < 34; i++) { const x = 5 + i * 4.8, up = i % 2; leaf(c, x, y(x), (up ? -1.3 : 1.5) + (Noise.hash2(i, 3) - 0.5) * 1.5, 14, 8, [LEAF, '#4a8a50', LIME][i % 3]); }
    down.forEach(([x, q], j) => { for (let k = 1; k < 4; k++) leaf(c, x + 5, y(x) + q * k / 3.4, k % 2 ? 0.5 : 2.6, 12, 7, k % 2 ? LEAF : LIME); });
    for (const [x, d, col] of [[14, -8, '#ee7f98'], [40, 6, '#ffc2c8'], [66, -7, '#e8566f'], [92, 5, '#ffb0bc'], [118, -8, '#ee7f98'], [142, 5, '#e8566f'], [160, -6, '#ffc2c8']]) { ball(c, x, y(x) + d, 8, 7.4, col); c.strokeStyle = tone(col, -0.32); c.lineWidth = 2; c.beginPath(); c.arc(x, y(x) + d, 3.6, 0.4, 4.6); c.stroke(); }
  });

  /* ---------- Cozy ---------- */

  A.define('cushion-heart', (c) => { heart(c, 22, 21, 19, '#e2506c'); heart(c, 21, 20, 14.5, '#ee7086'); oval(c, 13, 13, 5, 3.4, '#ffc2c4', -0.6); });
  const cushion = (c, x, y, s, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = grad(c, -s, -s, s * 0.7, s, tone(col, 0.35), col, tone(col, -0.38)); c.beginPath(); c.moveTo(-s, -s); c.quadraticCurveTo(0, -s * 0.78, s, -s); c.quadraticCurveTo(s * 0.8, 0, s, s); c.quadraticCurveTo(0, s * 0.82, -s, s); c.quadraticCurveTo(-s * 0.8, 0, -s, -s); c.fill(); c.restore(); };
  A.define('cushions-soft', (c) => {
    cushion(c, 54, 23, 19.5, 0.2, '#6f93c2'); for (const [x, y] of [[47, 12], [61, 15], [66, 29], [54, 25], [52, 37]]) oval(c, x, y, 3.8, 3.6, '#f8eed8');
    cushion(c, 25, 25, 20, -0.14, '#5a3b2c'); cushion(c, 22, 24, 19, -0.14, '#eec36c'); line(c, 5, '#fff3d4', [9, 19], [34, 15]); line(c, 5, '#cf7f36', [10, 28], [36, 24]); line(c, 5, '#fff3d4', [12, 37], [37, 33]);
  });
  A.define('blanket-knit', (c, w) => {
    const layers = [[24, '#c06a72'], [14, '#d88488'], [4, '#e8a29c']];
    layers.forEach(([y, col]) => { box(c, 2, y, 74, 11, 5, col, 1.1); for (let x = 10; x < 72; x += 8) { line(c, 2.4, tone(col, 0.35), [x, y + 3], [x + 3, y + 6]); line(c, 2.4, tone(col, -0.22), [x + 6, y + 3], [x + 3, y + 6]); } });
    box(c, 46, 3, 18, 31, 3, '#f5e4c8'); for (const y of [9, 17, 25]) line(c, 2.6, '#d9b98e', [49, y], [61, y]);
    for (let x = 48; x < 64; x += 4.5) line(c, 2.4, '#f5e4c8', [x, 32], [x, 34]);
  });
  A.define('pouf-knit', (c, w, h) => {
    const col = '#cf8a6c'; ball(c, 34, 24, 33.5, 20, col, 1.2);
    for (let i = -3; i <= 3; i++) { const u = i / 3.4; bend(c, 3.4, tone(col, -0.42), 34 + u * 9, 5, 34 + u * 42, 20, 34 + u * 22, 43); }
    for (let i = -3; i < 3; i++) { const u = (i + 0.5) / 3.4; bend(c, 3.4, tone(col, 0.42 - u * 0.3), 34 + u * 9, 7, 34 + u * 42, 20, 34 + u * 22, 40); }
    oval(c, 34, 6, 10, 3.4, tone(col, 0.5));
  });
  A.define('books', (c) => {
    const one = (x, y, w, h, col) => { box(c, x, y, w, h, 2, col, 1); flat(c, x + w - 7, y + 1.8, 7, h - 3.6, '#fbedd2', 1); flat(c, x + 5, y + 2, 4, h - 4, tone(col, 0.5)); };
    one(1, 21, 41, 9, '#4f6fa8'); one(4, 12, 36, 9, '#e0a84c'); one(2, 3.5, 35, 9, BERRY); shape(c, '#ff9db0', [26, 12], [31, 12], [31, 19], [28.5, 16.5], [26, 19]);
  });
  const cup = (c, x, y, s, col, drink) => { c.strokeStyle = tone(col, -0.15); c.lineWidth = s * 0.3; c.beginPath(); c.arc(x + s * 0.95, y + s * 0.62, s * 0.42, -1.4, 1.5); c.stroke(); shape(c, grad(c, x - s, y, x + s, y + s * 1.3, tone(col, 0.4), col, tone(col, -0.38)), [x - s, y], [x + s, y], [x + s * 0.72, y + s * 1.4], [x - s * 0.72, y + s * 1.4]); oval(c, x, y, s, s * 0.28, tone(col, 0.5)); oval(c, x, y + 0.3, s * 0.78, s * 0.18, drink); };
  A.define('tea-set', (c, w, h, o) => {
    steam(c, 12, 22, 16, o.t, 0); steam(c, 58, 22, 16, o.t, 1);
    oval(c, 35, 35.5, 34, 2.6, tone(OAK, -0.1));
    const col = '#8fb0cf'; c.strokeStyle = tone(col, -0.12); c.lineWidth = 4; c.beginPath(); c.arc(49, 20, 6.5, -1.6, 1.6); c.stroke(); shape(c, col, [24, 22], [13, 11], [18, 10], [28, 17]);
    ball(c, 36, 23, 13.5, 11.5, col, 1.1); oval(c, 36, 13, 8, 2.6, tone(col, 0.4)); ball(c, 36, 9.5, 3, 3, GOLD); flower(c, 35, 24, 6.4, '#fff3e6', '#f0a0a8');
    cup(c, 12, 25, 6.8, '#f6e8d4', '#b8713a'); cup(c, 58, 25, 6.8, '#f6e8d4', '#b8713a');
  });
  A.define('cocoa', (c, w, h, o) => {
    steam(c, 13, 14, 13, o.t, 0); steam(c, 36, 14, 13, o.t, 2);
    for (const [x, col] of [[13, '#d8566c'], [36, '#5f86b8']]) {
      c.strokeStyle = tone(col, -0.1); c.lineWidth = 3.8; c.beginPath(); c.arc(x + 9.5, 25, 4.6, -1.5, 1.5); c.stroke();
      box(c, x - 10, 15, 20, 20, 3, col, 1.1); oval(c, x, 15.5, 10, 2.6, '#6b3a26'); box(c, x - 6, 11, 6, 5, 2, '#fffaf0', 0.5); box(c, x, 11.6, 6, 5, 2, '#ffe6e4', 0.5); heart(c, x - 0.5, 25, 4.4, '#fff0dc');
    }
  });
  A.define('cookies', (c) => {
    oval(c, 23, 18.5, 22.5, 3.4, tone('#cfdcea', -0.35)); oval(c, 23, 17, 22.5, 3.4, '#e6eef6');
    const k = (x, y, s) => { heart(c, x, y, s * 1.2, '#7a4526'); heart(c, x, y, s, '#e0a058'); heart(c, x, y - s * 0.06, s * 0.6, '#ff9db2'); };
    k(23, 6.4, 6.4); k(11, 11.6, 6.6); k(35, 11.6, 6.6);
  });
  A.define('teddy', (c) => {
    const b = '#c08a56'; ball(c, 12, 50, 10, 7.5, b); ball(c, 40, 50, 10, 7.5, b); oval(c, 10, 50, 5, 4.4, '#ecd0a4'); oval(c, 42, 50, 5, 4.4, tone('#ecd0a4', -0.12));
    ball(c, 26, 41, 16, 16, b); oval(c, 25.5, 43, 9, 9.5, '#e6c493'); ball(c, 9, 36, 6, 9, b); ball(c, 43, 36, 6, 9, tone(b, -0.15));
    ball(c, 13, 7.5, 6.5, 6.5, b); ball(c, 39, 7.5, 6.5, 6.5, tone(b, -0.1)); oval(c, 13, 8, 3.2, 3.2, '#e6b490'); oval(c, 39, 8, 3.2, 3.2, '#d9a582');
    ball(c, 26, 16, 16.5, 14.5, b); oval(c, 25.5, 20.5, 7.6, 5.8, '#f0d8b0'); oval(c, 25.5, 17.6, 2.9, 2.2, INK); oval(c, 18.5, 13.5, 2.2, 2.5, INK); oval(c, 33, 13.5, 2.2, 2.5, INK);
    ball(c, 20, 31, 6, 4.4, '#d8506a'); ball(c, 32, 31, 6, 4.4, '#d8506a'); ball(c, 26, 31, 3, 3, '#f08090');
  });
  A.define('guitar', (c) => {
    line(c, 4.5, DARK, [18, 84], [8, 110]); line(c, 4.5, tone(DARK, -0.2), [34, 84], [45, 110]);
    c.save(); c.translate(26, 0); c.rotate(0.05);
    const b = '#d8924a';
    c.fillStyle = grad(c, -20, 48, 18, 108, tone(b, 0.34), b, tone(b, -0.42)); c.beginPath(); c.moveTo(0, 48); c.bezierCurveTo(-22, 46, -18, 66, -15, 70); c.bezierCurveTo(-30, 82, -24, 106, 0, 106); c.bezierCurveTo(24, 106, 30, 82, 15, 70); c.bezierCurveTo(18, 66, 22, 46, 0, 48); c.fill();
    oval(c, 0, 72, 7.5, 7.5, tone(b, 0.4)); oval(c, 0, 72, 5.8, 5.8, '#3a1f1a'); box(c, -8, 90, 16, 5, 1, DARK);
    box(c, -3.5, 14, 7, 54, 1, '#7a4a30'); for (const y of [24, 34, 44, 54]) line(c, 1.4, tone(BRASS, 0.2), [-3, y], [3, y]);
    box(c, -5.5, 1, 11, 15, 2, DARK); for (const y of [4, 9]) { oval(c, -7, y, 2.4, 2, CREAM); oval(c, 7, y, 2.4, 2, CREAM); }
    line(c, 1.4, 'rgba(255,246,226,.8)', [0, 16], [0, 92]); c.restore();
  });
  A.define('fort-blankets', (c, w, h, o) => {
    const on = o.on, t = o.t || 0, W1 = '#f3e3d0', P1 = '#e79aa8', B1 = '#8fb4cf';
    // Inside: dark, or warm like a lantern
    c.fillStyle = on ? round(c, 108, 104, 92, '#fff0c0', '#ffb968', '#b0583c') : grad(c, 0, 40, 0, 150, '#4a3148', '#2d1d33'); c.beginPath(); c.moveTo(22, 146); c.lineTo(34, 44); c.quadraticCurveTo(108, 6, 182, 44); c.lineTo(194, 146); c.closePath(); c.fill();
    for (const [x, col] of [[66, '#e8597c'], [98, '#7f9fc4'], [130, '#e8b86a'], [156, '#7f9a55']]) ball(c, x, 137, 19, 10, on ? tone(col, 0.2) : tone(col, -0.45));
    // Sheets over everything, open in the middle
    shape(c, grad(c, 0, 20, 60, 150, tone(P1, on ? 0.4 : 0.15), P1, tone(P1, -0.4)), [108, 8], [36, 30], [4, 148], [40, 148], [62, 84], [98, 34]); shape(c, grad(c, 150, 10, 216, 150, tone(B1, on ? 0.4 : 0.1), B1, tone(B1, -0.45)), [108, 8], [180, 30], [212, 148], [176, 148], [154, 84], [118, 34]);
    for (let i = 0; i < 4; i++) { line(c, 3, 'rgba(255,255,255,.5)', [26 + i * 3, 60 + i * 22], [46 + i * 2 - i * 5, 64 + i * 22]); star(c, 190 + i * 3 - (i % 2) * 16, 58 + i * 24, 5, '#fff3c4', 5, 0.45); }
    c.fillStyle = grad(c, 30, 0, 186, 40, tone(W1, 0.5), W1, tone(W1, -0.25)); c.beginPath(); c.moveTo(20, 44); c.quadraticCurveTo(108, -28, 196, 44); c.quadraticCurveTo(172, 54, 154, 38); c.quadraticCurveTo(132, 50, 108, 32); c.quadraticCurveTo(84, 50, 62, 38); c.quadraticCurveTo(44, 54, 20, 44); c.fill();
    for (let i = 0; i < 9; i++) { const x = 28 + i * 20, y = 44 - Math.sin(i / 8 * Math.PI) * 12 + (i % 2) * 4, l = on && (Math.floor(t * 1.5) + i) % 3 !== 0; if (on) halo(c, x, y, 9, '#ffd98a', l ? 0.7 : 0.25); ball(c, x, y, 3.2, 3.2, on ? l ? '#fff6d0' : '#ffc870' : '#b79a7a', 0.4); }
  });
  A.define('game-board', (c, w, h) => {
    shape(c, tone(WOOD, -0.35), [10, 5], [78, 5], [88, 19], [0, 19]); shape(c, grad(c, 0, 2, 88, 18, '#ffeccb', '#eacb98'), [11, 2], [77, 2], [86, 16], [2, 16]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) if ((i + j) % 2) { const y0 = 3 + j * 4.4, y1 = y0 + 4.4, f = y => 10 - (y - 2) * 0.6, x = (v, y) => f(y) + v * (88 - 2 * f(y)); shape(c, '#c8566a', [x(i / 7, y0), y0], [x((i + 1) / 7, y0), y0], [x((i + 1) / 7, y1), y1], [x(i / 7, y1), y1]); }
    for (const [x, y, col] of [[24, 7, '#4f7fc4'], [40, 10, '#e8305c'], [58, 6, '#ffd24a'], [66, 12, '#5fa052']]) { shape(c, tone(col, -0.2), [x - 4, y + 3], [x + 4, y + 3], [x + 1.6, y - 4], [x - 1.6, y - 4]); ball(c, x, y - 5, 3, 3, col); }
    box(c, 74, 13, 9, 8, 2, '#fffaf0'); oval(c, 78.5, 17, 1.5, 1.5, INK);
  });
  const logEnd = (c, x, y, r) => { ball(c, x, y, r, r, '#8a5a3c'); oval(c, x, y, r * 0.78, r * 0.78, '#edc894'); c.strokeStyle = '#b98250'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, r * 0.42, 0, 7); c.stroke(); };
  A.define('basket-wood', (c, w, h) => {
    for (const [x, y, r] of [[24, 10, 9], [46, 10, 9], [13, 22, 9.5], [35, 23, 10], [57, 22, 9.5]]) { oval(c, x, y, r + 1.6, r + 1.6, '#4a2a22'); logEnd(c, x, y, r); }
    c.save(); shape(c, '#a87a48', [3, 28], [67, 28], [60, 51], [10, 51]); c.beginPath(); c.moveTo(3, 28); c.lineTo(67, 28); c.lineTo(60, 51); c.lineTo(10, 51); c.clip();
    for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) box(c, i * 10 - 5 + (j % 2) * 5, 30 + j * 7.4, 9, 6.4, 2, tone('#cf9f64', 0.2 - i * 0.06 - ((i + j) % 2) * 0.24), 0.9);
    c.restore(); box(c, 0, 24, 70, 7, 3, '#e6bd84', 1.1);
  });
  A.define('cake', (c, w, h, o) => {
    oval(c, 26, 50, 25.5, 4, tone('#cfdcea', -0.3)); oval(c, 26, 48.5, 25.5, 4, '#e8f0f8');
    box(c, 6, 31, 40, 18, 4, '#f3b4bc'); flat(c, 6, 40, 40, 3.4, '#fff4e4'); box(c, 13, 17, 26, 16, 4, '#fff0dc');
    for (let i = 0; i < 6; i++) oval(c, 9 + i * 6.8, 33, 4, 3.6 + (i % 2) * 1.6, '#fff8ee'); for (let i = 0; i < 4; i++) oval(c, 16.5 + i * 6.5, 19, 3.8, 3 + (i % 2) * 1.8, '#f08aa0');
    for (const x of [18, 26, 34]) ball(c, x, 30, 2.8, 2.8, '#d8344e');
    for (const [x, col] of [[18, '#8fb6e4'], [26, '#ffd36a'], [34, '#a8d08a']]) { box(c, x - 1.8, 9, 3.6, 9, 1, col, 0.5); if (o.on) flame(c, x, 8, 3, o.t, x); }
  });

  /* ---------- For the pets ---------- */

  A.define('cat-bed', (c, w, h) => {
    const b = '#8f86b8';                       // with two ears, so nobody doubts whose it is
    for (const [x, d] of [[12, 1], [58, -1]]) { shape(c, tone(b, d > 0 ? 0.12 : -0.12), [x - 8 * d, 17], [x - 3 * d, 1], [x + 11 * d, 12]); shape(c, '#f0a8b4', [x - 4 * d, 14], [x - 1.5 * d, 5.5], [x + 6 * d, 12]); }
    ball(c, 35, 20, 34, 12, tone(b, -0.1)); oval(c, 35, 18, 27, 7.6, tone(b, -0.6));
    c.fillStyle = grad(c, 10, 12, 58, 26, '#f7cfc6', '#dfa3a4'); c.beginPath(); c.ellipse(35, 20.5, 25, 6.4, 0, 0, 7); c.fill();
    c.fillStyle = grad(c, 0, 18, 50, 38, tone(b, 0.36), b, tone(b, -0.42)); c.beginPath(); c.moveTo(1, 19); c.quadraticCurveTo(35, 32, 69, 19); c.quadraticCurveTo(71, 36, 60, 36); c.lineTo(10, 36); c.quadraticCurveTo(-1, 36, 1, 19); c.fill();
    heart(c, 35, 31, 3.8, '#ffe3e0');
  });
  A.define('dog-bed', (c, w, h) => {
    const b = '#b9764c'; box(c, 2, 6, 112, 32, 15, tone(b, 0.06), 1.1); oval(c, 58, 17, 46, 11, tone(b, -0.55)); c.fillStyle = grad(c, 14, 8, 100, 28, '#f5e6cc', '#d9bf9c'); c.beginPath(); c.ellipse(58, 19.5, 44, 9.6, 0, 0, 7); c.fill();
    for (const x of [32, 52, 72]) line(c, 3, '#c9a77e', [x, 14], [x + 14, 26]);
    box(c, 4, 25, 108, 13, 6, b, 1.1); const y = 31.5; line(c, 4, '#fdf0da', [50, y], [66, y]); for (const [x, d] of [[49, -1.8], [49, 1.8], [67, -1.8], [67, 1.8]]) oval(c, x, y + d, 2.6, 2.4, '#fdf0da');
  });
  A.define('pet-bowls', (c) => {
    const one = (x, col, inside) => { shape(c, grad(c, x, 4, x + 30, 18, tone(col, 0.35), col, tone(col, -0.38)), [x + 4, 5], [x + 26, 5], [x + 30, 18], [x, 18]); oval(c, x + 15, 5, 12.5, 3.4, tone(col, 0.35)); oval(c, x + 15, 5.2, 10, 2.3, inside); };
    one(1, '#6f9ccc', '#c9ecff'); one(35, '#e0707e', '#8a5230'); for (const [x, y] of [[44, 3.6], [50, 2.6], [56, 3.6], [49, 5], [53, 5]]) oval(c, x, y, 2.6, 1.9, '#b9804c');
  });
  A.define('cat-tree', (c, w, h) => {
    const p = '#cfae84', post = (x, y, b) => { box(c, x, y, 13, b - y, 2, p); for (let q = y + 4; q < b - 2; q += 6) line(c, 2, tone(p, -0.25), [x + 1, q], [x + 12, q + 2]); };
    const deck = (x, y, q, col) => { box(c, x, y, q, 10, 5, col, 1.1); flat(c, x + 4, y + 1, q - 8, 3, tone(col, 0.42), 2); };
    post(60, 26, 158); post(20, 76, 158);
    box(c, 28, 116, 40, 42, 6, '#a9b98a'); oval(c, 47, 138, 13, 14, '#33222c'); oval(c, 46, 137, 11, 12, '#4a3038');
    deck(6, 70, 42, '#e7b2a8'); deck(36, 108, 46, tone(CREAM, -0.04)); 
    box(c, 34, 8, 56, 21, 10, '#e7b2a8', 1.1); oval(c, 62, 12, 23, 5, tone('#8a5a60', -0.1)); oval(c, 62, 13.6, 21, 3.8, '#fff0dc'); box(c, 36, 17, 52, 12, 6, '#e09c98');
    line(c, 2.4, tone(CREAM, -0.2), [14, 79], [14, 98]); ball(c, 14, 102, 5.4, 5.4, '#e2566c');
    box(c, 2, 156, 92, 12, 4, '#a9b98a', 1.1);
  });
  A.define('cat-box', (c, w, h) => {
    const k = '#c99a64'; shape(c, tone(k, -0.62), [6, 20], [60, 20], [60, 28], [6, 28]);
    shape(c, tone(k, 0.05), [8, 20], [0, 6], [22, 9], [28, 20]); shape(c, tone(k, -0.16), [58, 20], [66, 5], [44, 9], [38, 20]);
    box(c, 5, 20, 56, 26, 1, k, 1.1); flat(c, 29, 20, 8, 12, tone(k, 0.4)); heart(c, 46, 36, 5, '#b8566a');
    for (const x of [13, 20]) line(c, 2, tone(k, -0.35), [x, 41], [x, 33], [x - 2.4, 36]);
  });
  A.define('yarn', (c) => {
    bend(c, 2.8, '#e05878', 18, 24, 27, 26, 32, 21); ball(c, 14, 13, 12.6, 12.6, '#e05878', 1.1);
    c.save(); c.beginPath(); c.arc(14, 13, 12, 0, 7); c.clip(); for (let i = -2; i < 3; i++) { bend(c, 2.2, tone('#e05878', 0.45), -2, 10 + i * 6, 12, 2 + i * 6, 28, 12 + i * 6); if (i % 2) bend(c, 2.2, tone('#e05878', -0.35), 6 + i * 6, -2, 18 + i * 5, 12, 8 + i * 6, 28); } c.restore();
  });
  // As it sits in a door of the house (js/engine/doors.js)
  A.define('cat-flap', (c, w, h) => { const D = WOL.Doors; c.save(); c.translate(w / 2 - D.FLAP.x - D.FLAP.w / 2, h - D.FLAP.y - D.FLAP.h); D.flapArt(c, 0); c.restore(); });
  A.define('dog-toys', (c) => {
    const b = '#fbecd2'; c.save(); c.translate(43, 19); c.rotate(-0.22); box(c, -13, -3.6, 26, 7.4, 2, b, 0.8); for (const [x, y] of [[-15, -4], [-15, 4], [15, -4], [15, 4]]) ball(c, x, y, 5.2, 5, b, 0.7); c.restore();
    ball(c, 14, 15, 13, 13, '#e4574e', 1.1); c.save(); c.beginPath(); c.arc(14, 15, 12.6, 0, 7); c.clip(); bend(c, 4.4, '#fff0d6', -2, 14, 12, 24, 30, 12); c.restore();
  });
  A.define('dog-house', (c, w, h) => {
    const r = '#c04a56'; box(c, 14, 46, 94, 70, 2, '#d9a066', 1.1); for (const y of [64, 82, 100]) flat(c, 14, y, 94, 2.6, tone('#d9a066', -0.32));
    c.fillStyle = '#3b2228'; c.beginPath(); c.moveTo(36, 117); c.lineTo(36, 84); c.arc(61, 84, 25, 3.1416, 0); c.lineTo(86, 117); c.fill(); c.strokeStyle = '#fbe8cc'; c.lineWidth = 5; c.beginPath(); c.moveTo(36, 117); c.lineTo(36, 84); c.arc(61, 84, 25, 3.1416, 0); c.lineTo(86, 117); c.stroke();
    shape(c, '#e0ac74', [61, 10], [104, 50], [18, 50]);
    shape(c, grad(c, 0, 10, 60, 56, tone(r, 0.35), r), [61, 1], [61, 17], [10, 60], [1, 51]); shape(c, grad(c, 61, 10, 122, 60, r, tone(r, -0.4)), [61, 1], [121, 51], [112, 60], [61, 17]);
    heart(c, 61, 39, 9, '#fff0dc'); box(c, 8, 112, 106, 6, 2, tone(WOOD, -0.2));
  });
  A.define('fish-tank', (c, w, h, o) => {
    const t = o.t || 0; box(c, 1, 49, 74, 7, 2, DARK);
    flat(c, 4, 6, 68, 44, o.on ? grad(c, 0, 6, 0, 50, '#b8f0f0', '#5fbccc', '#2f7f9c') : grad(c, 0, 6, 0, 50, '#6f97a8', '#3d6680'), 2);
    c.save(); c.beginPath(); c.rect(4, 6, 68, 44); c.clip();
    oval(c, 38, 52, 40, 8, '#ecd09a'); ball(c, 58, 45, 9, 6, '#8b8296');
    for (const [x, y, q] of [[12, 22, 0], [19, 29, 2], [64, 24, 4]]) bend(c, 4.4, q ? LEAF : LIME, x, 48, x + 5 * Math.sin(t * 1.3 + q), (y + 48) / 2, x + 4 * Math.sin(t * 1.1 + q + 1), y);
    const fish = (i, y, s, col) => { const a = t * (0.42 + i * 0.13) + i * 2.4, x = 38 + Math.sin(a) * 22, d = Math.cos(a) > 0 ? 1 : -1; c.save(); c.translate(x, y + Math.sin(a * 2.3) * 2.4); c.scale(d, 1); shape(c, tone(col, -0.15), [-s * 0.7, 0], [-s * 1.7, -s * 0.75], [-s * 1.7, s * 0.75]); ball(c, 0, 0, s * 1.15, s * 0.76, col); oval(c, s * 0.55, -s * 0.12, 1.3, 1.3, INK); c.restore(); };
    fish(0, 19, 6.4, '#ff8f3c'); fish(1, 33, 5, '#ffd24e'); fish(2, 26, 4.4, '#ff7f9c');
    for (let i = 0; i < 3; i++) { const u = (t * 0.3 + i / 3) % 1; oval(c, 50 + Math.sin(u * 8 + i) * 2, 42 - u * 34, 1.8, 1.8, 'rgba(255,255,255,.8)'); }
    c.restore(); flat(c, 5, 8, 66, 2.6, 'rgba(255,255,255,.75)'); line(c, 2.6, 'rgba(255,255,255,.5)', [9, 14], [9, 36]); box(c, 1, 1, 74, 7, 2, DARK);
  });

  /* ---------- Effects for the cabin ---------- */

  // In the shop frost needs a night behind it. In the cabin the window is there already
  function night(c, w, h, behind) {
    if (behind) {
      flat(c, 0, 0, w, h, grad(c, 0, 0, 0, h, '#111a40', '#213468', '#3c5590'), 3); oval(c, 88, 36, 11, 11, '#fff4d4');
      c.fillStyle = '#5d74a8'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 104); c.quadraticCurveTo(40, 84, 74, 100); c.quadraticCurveTo(104, 110, w, 94); c.lineTo(w, h); c.fill();
      for (const [x, y, s] of [[26, 98, 15], [44, 98, 10]]) { shape(c, '#24425a', [x, y - s * 2], [x + s * 0.7, y], [x - s * 0.7, y]); }
    } else {
      c.strokeStyle = OAK; c.lineWidth = 9; c.strokeRect(4, 4, w - 8, h - 8); c.strokeStyle = tone(OAK, 0.35); c.lineWidth = 2.6; c.strokeRect(1.5, 1.5, w - 4, h - 4);
    }
  }
  function rime(c, w, h, a) {                    // white breath along the edges
    for (const [x0, y0, x1, y1, r] of [[0, h, 0, h * 0.55, 1], [0, 0, 0, h * 0.24, 0.6], [0, 0, w * 0.28, 0, 0.8], [w, 0, w * 0.72, 0, 0.8]]) { c.fillStyle = grad(c, x0, y0, x1, y1, 'rgba(232,243,255,' + a * r + ')', 'rgba(210,230,255,' + a * r * 0.3 + ')', 'rgba(210,230,255,0)'); c.fillRect(0, 0, w, h); }
  }
  A.define('frost-fern', (c, w, h, o) => {
    if (o.thumb) night(c, w, h, true);
    rime(c, w, h, 0.62);
    const grow = (x, y, a, long, n, i) => {
      const x1 = x + Math.cos(a) * long, y1 = y + Math.sin(a) * long, mx = (x + x1) / 2 + Math.sin(a) * long * 0.16, my = (y + y1) / 2 - Math.cos(a) * long * 0.16;
      bend(c, n ? 3.8 : 2.8, n ? 'rgba(246,251,255,.95)' : 'rgba(214,232,255,.82)', x, y, mx, my, x1, y1);
      if (n) for (let k = 1; k < 6; k++) { const u = k / 6, q = (1 - u) * (1 - u), px = x * q + 2 * mx * u * (1 - u) + x1 * u * u, py = y * q + 2 * my * u * (1 - u) + y1 * u * u, s = long * 0.42 * (1 - u * 0.65); grow(px, py, a - 0.85, s, n - 1, i + k); grow(px, py, a + 0.85, s, n - 1, i + k); }
    };
    [[2, 128, -1.05, 70], [44, 130, -1.75, 46], [128, 128, -2.1, 72], [90, 130, -1.3, 44], [2, 2, 0.62, 46], [128, 2, 2.5, 44], [1, 66, -0.25, 34], [129, 70, 3.4, 34]].forEach(([x, y, a, q], i) => grow(x, y, a, q, 1, i));
    if (o.thumb) night(c, w, h);
  });
  A.define('frost-stars', (c, w, h, o) => {
    if (o.thumb) night(c, w, h, true);
    rime(c, w, h, 0.66);
    const flake = (x, y, r, a) => { for (let i = 0; i < 3; i++) { const q = a + i * 1.047, u = Math.cos(q), v = Math.sin(q); line(c, Math.max(2.8, r * 0.17), 'rgba(248,252,255,.95)', [x - u * r, y - v * r], [x + u * r, y + v * r]); for (const s of [-1, 1]) for (const d of [-0.55, 0.55]) line(c, 2.4, 'rgba(222,238,255,.9)', [x + s * u * r * 0.55, y + s * v * r * 0.55], [x + s * u * r * 0.55 + s * Math.cos(q + d) * r * 0.34, y + s * v * r * 0.55 + s * Math.sin(q + d) * r * 0.34]); } };
    [[22, 108, 21, 0.2], [58, 118, 14, 0.5], [104, 106, 22, 0], [80, 122, 9, 0.3], [18, 72, 12, 0.4], [112, 68, 13, 0.1], [20, 22, 16, 0.3], [110, 22, 14, 0.5], [50, 14, 9, 0], [82, 12, 8, 0.2], [40, 92, 8, 0.1]].forEach(q => flake(...q));
    if (o.thumb) night(c, w, h);
  });
  let mist = null;
  A.define('frost-hearts', (c, w, h, o) => {
    if (o.thumb) night(c, w, h, true);
    // Drawn apart, so that a finger can take the mist away again
    if (!mist) { mist = document.createElement('canvas'); mist.width = w * 2; mist.height = h * 2; }
    const p = mist, m = p.getContext('2d', { willReadFrequently: true }); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, p.width, p.height); m.scale(2, 2); m.lineCap = m.lineJoin = 'round';
    m.fillStyle = grad(m, 0, 0, 0, h, 'rgba(222,234,250,.36)', 'rgba(226,238,252,.62)', 'rgba(236,244,255,.86)'); m.fillRect(0, 0, w, h);
    m.globalCompositeOperation = 'destination-out';
    m.lineWidth = 6.5; m.strokeStyle = '#000'; for (const [x, y, s] of [[40, 82, 23], [89, 90, 17], [94, 34, 11]]) { heartPath(m, x, y, s); m.stroke(); }
    m.lineWidth = 4; m.beginPath(); m.moveTo(40, 104); m.lineTo(40, 116); m.moveTo(89, 106); m.lineTo(89, 113); m.stroke();
    c.drawImage(p, 0, 0, w, h);
    if (o.thumb) night(c, w, h);
  });
  // Ice is thin: the night stays visible through it
  ['frost-fern', 'frost-stars', 'frost-hearts'].forEach(id => { arts[id].paint = { fill: 0.7, ink: 1, ramp: 'snow', alpha: 0.82 }; });
  function hearth(id) {
    A.define(id, (c, w, h, o) => {               // only for the shop: the real fireplace lives in js/themes/cabin.js
      const F = Catalog.get(id).fire, t = o.t || 0; c.scale(w / 100, h / 100);
      halo(c, 50, 58, 50, F.light, 0.34);
      F.colors.slice(0, 4).forEach((col, k) => {
        const s = [1, 0.8, 0.56, 0.3][k]; c.fillStyle = k ? col : tone(col, 0.12);
        for (const [x, q, i] of [[30, 0.72, 1], [70, 0.66, 2], [50, 1, 3]]) { const a = waver(t, i), H = 74 * q * s * (1 + 0.1 * a), W = 23 * s; c.beginPath(); c.moveTo(x - W, 84 - 6 * s); c.bezierCurveTo(x - W * 1.1, 84 - H * 0.55, x - W * 0.2, 84 - H * 0.6, x + 5 * a, 84 - H); c.bezierCurveTo(x + W * 0.5, 84 - H * 0.55, x + W * 1.1, 84 - H * 0.4, x + W, 84 - 6 * s); c.quadraticCurveTo(x, 90, x - W, 84 - 6 * s); c.fill(); }
      });
      line(c, 12, DARK, [16, 88], [84, 82]); line(c, 12, WOOD, [16, 82], [84, 90]); logEnd(c, 14, 82, 7); logEnd(c, 86, 90, 7);
    });
  }
  hearth('fire-rose'); hearth('fire-aurora');

  /* ---------- For the shop and her progress, not things of the catalog ---------- */

  // The box of a gift code. o.open 0..1: it trembles, the lid flies off, light comes out
  A.define('gift-box', (c, w, h, o) => {      // 96 x 88, the box itself is 40 wide
    const u = o.open || 0, t = o.t || 0, tremble = u > 0 && u < 0.3 ? Math.sin(t * 38) * 1.8 : 0, up = Math.max(0, (u - 0.3) / 0.7), e = 1 - (1 - up) ** 3, cx = 44;
    if (e > 0) {
      c.globalAlpha = Math.min(1, e * 1.4); halo(c, cx, 50, 44, '#ffcf80', 0.6);
      for (let i = 0; i < 5; i++) { const a = -1.571 + (i - 2) * 0.42 + Math.sin(t * 0.6 + i) * 0.05, q = 54 * e, s = 0.11; c.fillStyle = round(c, cx, 56, q, 'rgba(255,240,190,.75)', 'rgba(255,225,150,.32)', 'rgba(255,220,140,0)'); c.beginPath(); c.moveTo(cx, 58); c.lineTo(cx + Math.cos(a - s) * q, 56 + Math.sin(a - s) * q); c.lineTo(cx + Math.cos(a + s) * q, 56 + Math.sin(a + s) * q); c.fill(); }
      c.globalAlpha = 1;
    }
    c.save(); c.translate(tremble, 0);
    box(c, cx - 20, 54, 40, 32, 2, BERRY, 1.1); if (e > 0) { oval(c, cx, 55, 19.5, 3.4, '#ffd98a'); oval(c, cx, 55, 13, 2.2, '#fff8dc'); } flat(c, cx - 4, e > 0 ? 57 : 54, 8, e > 0 ? 29 : 32, '#ffe2b0'); flat(c, cx + 2, 57, 2, 29, '#d9a860'); c.restore();
    for (let i = 0; i < 10 && e > 0; i++) { const q = (t * 0.2 + i / 10) % 1, x = cx + Math.sin(i * 2.4) * 30 * q ** 0.7 + Math.sin(t * 1.4 + i) * 2; c.globalAlpha = Math.min(1, Math.sin(q * 3.14) * 1.5) * Math.min(1, e * 1.3); heart(c, x, 52 - q * 46, 3.4 + (i % 3) * 1.2, ['#ff6f94', '#ffc3d0', '#ffb45e'][i % 3]); c.globalAlpha = 1; }
    // The lid jumps off and comes to rest against the side
    c.save(); c.translate(cx + tremble + e * 33, 51 - Math.sin(e * 3.14) * 34 + e * 20); c.rotate(e * 1.15 + tremble * 0.02);
    box(c, -22, -4.5, 44, 9, 2, tone(BERRY, 0.16), 1.1); flat(c, -4, -4.5, 8, 9, '#ffe2b0'); ball(c, -8.5, -9.5, 8, 5, '#ffe2b0'); ball(c, 8.5, -9.5, 8, 5, '#f2c784'); ball(c, 0, -8, 3.4, 3.4, '#fff0d0'); c.restore();
  });

  // Stickers, one per achievement of js/data/economy.js: a paper disc with a small picture
  function sticker(id, paper, draw) {
    A.define('sticker-' + id, c => { oval(c, 30, 30.5, 29.5, 29.5, '#fff6e6'); c.fillStyle = grad(c, 8, 4, 48, 56, tone(paper, 0.28), paper, tone(paper, -0.14)); c.beginPath(); c.arc(30, 30, 25, 0, 7); c.fill(); draw(c); });
  }
  const letter = (c, x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); box(c, -14, -10, 28, 20, 2, '#fff2de', 0.7); line(c, 2.4, '#c9a27e', [-13, -9], [0, 2], [13, -9]); heart(c, 0, 2.5, 4.6, '#e2486a'); c.restore(); };
  const paw = (c, x, y, s, col) => { oval(c, x, y + s * 0.35, s * 0.72, s * 0.58, col); for (const [u, v] of [[-0.86, -0.22], [-0.32, -0.72], [0.32, -0.72], [0.86, -0.22]]) oval(c, x + u * s, y + v * s, s * 0.27, s * 0.34, col); };
  const house = (c, lit) => { box(c, 17, 29, 26, 19, 1, '#a9693f'); shape(c, '#f4f8ff', [30, 12], [49, 31], [11, 31]); shape(c, '#c04a56', [30, 17], [44, 31], [16, 31]); flat(c, 26, 36, 8, 12, lit ? '#ffdf90' : '#6b3a2a', 1); };
  const ray = (c, x, y, r, col) => { star(c, x, y, r, col, 10, 0.72); ball(c, x, y, r * 0.68, r * 0.68, '#ffd45e', 0.6); };
  sticker('first-note', '#f0a6b4', c => letter(c, 30, 30, -0.12));
  sticker('all-notes', '#e27a92', c => { letter(c, 24, 22, -0.3); letter(c, 38, 27, 0.24); letter(c, 29, 38, -0.05); });
  sticker('all-weather', '#7fa6dc', c => { ['#f06a7a', '#ffc75e', '#8cc97a', '#7a8ce0'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(30, 38, 19 - i * 3.8, 3.14, 6.29); c.stroke(); }); for (const x of [14, 45]) { oval(c, x, 40, 8, 5.5, '#fff'); oval(c, x + 4, 37, 6, 5, '#fff'); } });
  sticker('friends-3', '#a8c987', c => paw(c, 30, 31, 15, '#5a3a34'));
  sticker('friends-8', '#8bb7a0', c => { paw(c, 21, 37, 11, '#5a3a34'); paw(c, 40, 24, 11, '#fff2de'); });
  sticker('days-3', '#8fc0ea', c => ray(c, 30, 30, 18, '#ffb03e'));
  sticker('days-10', '#4a5a9c', c => { ball(c, 29, 30, 16, 16, '#fff0c4', 0.6); oval(c, 37, 25, 13.5, 13.5, '#4a5a9c'); star(c, 41, 24, 6, '#ffe28a'); });
  sticker('days-30', '#6a4f96', c => { heart(c, 30, 32, 17, '#ff7f9f'); star(c, 30, 30, 9, '#ffe28a'); });
  sticker('home', '#86a5d6', c => house(c, false));
  sticker('cozy', '#33406f', c => { house(c, true); flat(c, 19, 33, 5, 6, '#ffdf90'); flat(c, 37, 33, 5, 6, '#ffdf90'); });
  const shoe = (c, col) => { c.fillStyle = grad(c, 14, 20, 40, 44, tone(col, 0.35), col, tone(col, -0.25)); c.beginPath(); c.moveTo(14, 21); c.lineTo(26, 21); c.quadraticCurveTo(29, 31, 40, 32); c.quadraticCurveTo(48, 34, 47, 41); c.lineTo(14, 41); c.closePath(); c.fill(); box(c, 13, 40, 35, 5, 2, '#fff6e6', 0.5); line(c, 2.6, '#fff6e6', [26, 28], [31, 25]); line(c, 2.6, '#fff6e6', [30, 32], [35, 28]); };
  sticker('run-1', '#f3c06a', c => shoe(c, '#d8486a'));
  sticker('run-1000', '#d98a5c', c => { shape(c, '#6f93d2', [20, 8], [29, 8], [33, 27], [26, 29]); shape(c, '#e2566c', [40, 8], [31, 8], [27, 27], [34, 29]); ball(c, 30, 37, 13, 13, GOLD, 1.1); star(c, 30, 37, 8, '#fff4cc'); });
  sticker('style', '#c7a2d8', c => { shape(c, '#e2486a', [24, 14], [36, 14], [35, 27], [46, 47], [14, 47], [25, 27]); shape(c, tone('#e2486a', 0.35), [24, 14], [29, 14], [28, 27], [22, 47], [14, 47], [25, 27]); flat(c, 24.5, 26, 11, 3.4, '#ffe2b0'); });
  sticker('photos', '#e6a08a', c => { box(c, 13, 22, 34, 23, 4, '#5b5563', 1.1); box(c, 21, 16, 14, 8, 2, '#5b5563'); ball(c, 30, 33, 9.5, 9.5, '#fff2de', 0.6); ball(c, 30, 33, 6.4, 6.4, '#4f77b4', 1.2); oval(c, 42, 26.5, 2.4, 2.2, '#ffd45e'); });

  A.heart = heart;                                 // (c, x, y, size, '#hex'), for little celebrations
  A.brush = { tone, fade, grad, round, box, flat, ball, oval, shape, line, bend, heart, star, leaf, flower, halo, flame, steam, legs, frame, pot, lampshade };      // for js/engine/item-art-more.js
  WOL.ItemArt = A;
})(window);
