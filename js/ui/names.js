/* ========================================
   UI / NAMES
   The name over every door of the houses, in real writing: the same hand as
   the letters. The room draws the plates out of characters and says where they
   are (`boards` in js/themes/cabin.js), here the words are written on them, one
   size for the whole room, and on a side wall they lean with the plate. Whoever walks past a board hides its name, and a
   pane of glass on top takes it away.

     Names.shown              what can be read now
     Names.paint(ctx, dpr)    the same names on another picture (photo mode)
   ======================================== */

const Names = (function () {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const shown = new Map(), FACE = '"Delius", "Segoe Print", sans-serif'; let box = null, rest = 0, wide = null, sheet = null;

  // How wide the words are, for a letter of one pixel
  const lengths = new Map();
  function long(text) { let n = lengths.get(text); if (n === undefined) { wide = wide || document.createElement('canvas').getContext('2d'); wide.font = '600 100px ' + FACE; lengths.set(text, n = wide.measureText(text).width / 100); } return n; }
  if (document.fonts && document.fonts.ready) document.fonts.load('600 20px "Delius"').then(() => { lengths.clear(); for (const n of shown.values()) n.sig = ''; }, () => {});

  function make() {
    if (!box) { box = document.createElement('div'); box.className = 'names'; box.setAttribute('aria-hidden', 'true'); document.getElementById('sky').after(box); }
    const el = document.createElement('canvas'); box.append(el); return { el, c: el.getContext('2d'), a: 0, sig: '', glow: 0, born: true, on: null };
  }
  // The word itself, on a sheet of w by h: light letters on the dark wood, they can be read at any hour
  function word(c, text, w, h, wider, glow) {
    const size = h * 0.76, room = w - h * 0.85, n = long(text) * size, k = Math.min(wider, room / n); c.save(); c.translate(w / 2, h * 0.49 + size * 0.31); c.scale(k, 1);
    c.font = '600 ' + size + 'px ' + FACE; c.textAlign = 'center'; c.shadowColor = glow > 0 ? 'rgba(255,196,120,' + glow + ')' : 'rgba(14,4,6,.8)'; c.shadowBlur = size * (glow > 0 ? 0.6 : 0.14); c.fillStyle = c.strokeStyle = '#fff1d8'; c.lineJoin = 'round'; c.lineWidth = size * 0.035; c.fillText(text, 0, 0); c.shadowBlur = 0; c.strokeText(text, 0, 0); c.restore();
  }
  // px, py: one cell of the picture in pixels of the canvas
  function write(n, q, px, py) {
    const x = Math.floor(q.x * px) - 2, y = Math.floor(q.y * py) - 2, w = Math.ceil(q.w * px) + 5, h = Math.ceil(q.h * py) + 5, glow = Math.round(n.glow * 12) / 12;
    const sig = [q.text, x, y, w, h, glow, q.gone.join()].join('|'); if (sig === n.sig) return; n.sig = sig;
    const { el, c } = n, r = Weather.renderer; if (el.width !== w || el.height !== h) { el.width = w; el.height = h; el.style.width = w / r.dpr + 'px'; el.style.height = h / r.dpr + 'px'; } else c.clearRect(0, 0, w, h);
    n.x = x; n.y = y; el.style.transform = 'translate(' + x / r.dpr + 'px,' + y / r.dpr + 'px)';
    if (!q.lean) { c.save(); c.translate(q.x * px - x, q.y * py - y); word(c, q.text, q.w * px, q.h * py, 1, glow); c.restore(); }
    else {
      /* On a side wall the writing leans with the plate: painted flat on a sheet, then laid over it in upright strips,
         each as tall as the plate is there. Seen from the side letters get narrow, so on the sheet they are wide */
      const [A, B] = q.lean, W = q.w * px, ha = (A.y1 - A.y0) * py, hb = (B.y1 - B.y0) * py, tall = Math.max(ha, hb), flat = W * 2, ratio = q.busy ? 74 / 21 : 5; sheet = sheet || document.createElement('canvas'); sheet.width = Math.ceil(flat); sheet.height = Math.ceil(tall * 1.5);
      const k = sheet.getContext('2d'); k.scale(flat / (tall * ratio), 1.5); word(k, q.text, tall * ratio, tall, Math.min(1.7, tall * ratio / W), glow);
      const at = t => t * B.s / ((1 - t) * A.s + t * B.s);
      for (let i = 0; i < W; i++) { const t0 = i / W, t1 = Math.min(1, (i + 1) / W), m = (t0 + t1) / 2, u0 = at(t0), u1 = at(t1), top = (A.y0 + (B.y0 - A.y0) * m) * py - y; c.drawImage(sheet, u0 * sheet.width, 0, Math.max(0.5, (u1 - u0) * sheet.width), sheet.height, q.x * px - x + i, top, 1, ha + (hb - ha) * m); }
    }
    for (let i = 0; i < q.gone.length; i += 2) { const a = Math.round(q.gone[i] * px) - x, b = Math.round(q.gone[i + 1] * py) - y; c.clearRect(a, b, Math.round((q.gone[i] + 1) * px) - x - a, Math.round((q.gone[i + 1] + 1) * py) - y - b); }
  }
  // A letter, a card or a panel of glass over the board
  function under(q, W, H) { let a = 0; Weather.glass.forEach((g, i) => { const p = Weather.renderer.glass[i]; if (!p || p.alpha < 0.01 || !g.el) return; const r = g.el.getBoundingClientRect(); if (r.left < (q.x + q.w) * W && r.right > q.x * W && r.top < (q.y + q.h) * H && r.bottom > q.y * H) a = Math.max(a, p.alpha); }); return a; }

  function draw(fb, t, S) {
    const r = Weather.renderer, px = r.cw, py = r.ch, dt = S.dt || 0.016, R = !Weather.cover && S.cabin || null; rest = Math.max(0, rest - dt);
    const list = R && !rest && R.boards || [], turn = R ? smooth(0.55, 1, R.turning) : 0; if (!list.length && !shown.size) return;
    const now = new Set();
    for (const q of list) {
      now.add(q.key); let n = shown.get(q.key); if (!n) shown.set(q.key, n = make()); 
      if (q.reveal < 1) { n.glow = smooth(0.4, 1, q.reveal); n.fresh = 2.6; } else if (n.fresh > 0) { n.fresh -= dt; n.glow = clamp(n.fresh / 2, 0, 1); } else n.glow = 0;
      const to = (q.busy ? 1 : smooth(0.35, 0.95, q.reveal)) * turn; n.a = still.matches || turn < 1 ? to : n.a + (to - n.a) * (1 - Math.exp(-dt * 9));
      const o = n.a * (0.25 + 0.75 * q.light) * smooth(0.12, 0.7, q.light) * (1 - under(q, px / r.dpr, py / r.dpr)) * 0.96; if (n.o !== o) { n.o = o; n.el.style.opacity = o.toFixed(3); } write(n, q, px, py);
    }
    for (const [k, n] of shown) if (!now.has(k)) { n.a -= dt / 0.14; n.o = Math.min(n.o, Math.max(0, n.a)); n.el.style.opacity = n.o.toFixed(3); if (n.a <= 0 || !R || Weather.cover) { n.el.remove(); shown.delete(k); } }
  }

  Weather.overlays.push({ start() { rest = 1.1; }, draw });
  return { get shown() { return Array.from(shown).filter(([, n]) => n.o > 0.4).map(([k]) => k); }, get any() { return shown.size > 0; }, paint(c) { for (const n of shown.values()) if (n.o > 0.01 && n.el.width) { c.globalAlpha = n.o; c.drawImage(n.el, n.x, n.y); } c.globalAlpha = 1; } };
})();
