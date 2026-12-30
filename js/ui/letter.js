/* ========================================
   UI / LETTER
   A letter from him inside a game: it comes down folded, opens on the table and stays until she
   has read it. In characters, like everything on a stage (js/ui/stage.js).

     const L = WOL.makeLetter(root)             root: the page of the game. Its words are an <article> in there
     L.show({ lines, asks, place, wait })       asks: [[text, fn, main]]   place(): { x, y, w, h } in pixels, the most it may take
                                                wait: seconds until the buttons come. Nothing closes it before that
     L.draw(fb, dt)   every frame, after the table        L.size()   after a new size       L.hide()
     L.key(e)         Escape does not throw it away; true: that was for me                  L.on, L.ready
   The paper: .chess-note-page in css/chess.css.
   ======================================== */

WOL.makeLetter = function (root) {
  const { clamp } = WOL, { hash2, noise2 } = WOL.Noise, calm = matchMedia('(prefers-reduced-motion: reduce)'), N = { on: false, ready: false }, DOWN = 1.25;
  const PAPER = WOL.Color.hex('#f9ecd8'), ROSE = WOL.Color.hex('#d8486f'), DOTS = Array.from('·∙:-~').map(WOL.glyph), HEART = WOL.glyph('♥'), WAX = [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '];
  let note = null, acts = null, o = null, r0 = null, t = 0;

  N.show = function (what) {
    Shell.scene('carta', true); o = what; t = calm.matches ? DOWN + 1 : 0; N.on = true; N.ready = false; if (!note) { note = document.createElement('article'); note.className = 'chess-note-page letter'; root.append(note); } note.hidden = false; note.replaceChildren(); note.style.opacity = 0;
    for (const line of o.lines) { const p = document.createElement('p'); p.textContent = line; note.append(p); } acts = document.createElement('div'); acts.className = 'chess-acts'; note.append(acts);
    for (const [text, fn, main] of o.asks) { const b = document.createElement('button'); b.type = 'button'; b.className = 'book-ink' + (main ? ' main' : ''); b.textContent = text; b.addEventListener('click', () => { if (N.ready) fn(); }); acts.append(b); } acts.classList.add('soon'); acts.inert = true; N.size();
  };
  N.hide = function () { if (N.on) Shell.scene('carta', false); N.on = N.ready = false; o = r0 = null; if (note) note.hidden = true; };
  // As tall as its words need, never more than there is; long letters are written smaller
  N.size = function () {
    if (!N.on) return; const q = o.place(); if (!q) return; const w = q.w; Object.assign(note.style, { width: w - 72 + 'px', height: 'auto' }); let k = 1, h = 0; for (; k > 0.62; k -= 0.04) { note.style.setProperty('--k', k); h = note.offsetHeight + 62; if (h <= q.h) break; } h = Math.min(q.h, Math.max(h, 220));
    r0 = { x: q.x, y: q.y + (q.h - h) * 0.4, w, h }; Object.assign(note.style, { left: r0.x + 36 + 'px', top: r0.y + 30 + 'px', height: h - 56 + 'px' });
  };
  N.key = e => N.on && e.key === 'Escape';

  N.draw = function (fb, dt) {
    if (!N.on || !r0) return; t += dt; const R = Weather.renderer, [x0, y0] = R.toCells(r0.x, r0.y), [x1, y1] = R.toCells(r0.x + r0.w, r0.y + r0.h), { cols, rows } = fb;
    const e = 1 - Math.pow(1 - clamp(t / DOWN, 0, 1), 3), u = clamp((t - DOWN) / 0.6, 0, 1), open = u * u * (3 - 2 * u), mid = (y0 + y1) / 2, sway = Math.sin(t * 3.1) * 7 * (1 - e), fall = (1 - e) * -(y1 + 6), tilt = Math.cos(t * 3.1) * 0.07 * (1 - e), top = mid - (mid - y0) * open;
    note.style.opacity = clamp((t - DOWN - 0.5) / 0.4, 0, 1); if (!N.ready && t > DOWN + 0.9 + (o.wait || 0)) { N.ready = true; acts.inert = false; acts.classList.remove('soon'); if (!root.contains(document.activeElement) || document.activeElement === document.body || !document.activeElement.closest('input')) acts.firstChild.focus({ preventScroll: true }); }
    const a = Math.floor(top + fall - 2), b = Math.ceil(y1 + fall + 3); for (let r = Math.max(0, a); r < Math.min(rows, b); r++) for (let c = Math.max(0, Math.floor(x0 + sway - 4)); c < Math.min(cols, x1 + sway + 5); c++) {
      const i = r * cols + c, X = c - sway, off = fall + (X - (x0 + x1) / 2) * tilt, Y = r - off, lean = (Y - mid) * 0.06, dx = Math.max(x0 + lean - X, X - x1 - lean, 0), dy = Math.max(top - Y, Y - y1, 0) * 2, sh = 0.5 * Math.exp(-Math.hypot(dx, dy) * 0.6); fb.halves(i, 0.05, 0.015, 0.03, sh, 0.05, 0.015, 0.03, sh);
      const l = [0.25, 0.75].map(k => { const y = Y + k; if (y < top || y > y1 || X < x0 + lean || X > x1 + lean) return 0; const fold = Math.abs(y - mid), up = y < mid ? 1 - 0.3 * (1 - open) : 1; return (0.97 - 0.13 * Math.exp(-fold * 1.3) - 0.05 * (y - top) / (y1 - top) + (noise2(X * 0.8, y * 1.6) - 0.5) * 0.03) * up; }); if (!l[0] && !l[1]) continue; fb.halves(i, PAPER[0] * l[0], PAPER[1] * l[0], PAPER[2] * l[0], l[0] ? 1 : 0, PAPER[0] * l[1], PAPER[1] * l[1], PAPER[2] * l[1], l[1] ? 1 : 0);
      if (l[0] && l[1]) { fb.gl[i] = 0; fb.ia[i] = 0; const h = hash2(Math.round(X) * 3 + 7, Math.round(Y) * 5 + 1), k = l[0]; if (h < 0.3) fb.ink(i, DOTS[h * 16 | 0], PAPER[0] * k * 0.86, PAPER[1] * k * 0.8, PAPER[2] * k * 0.74, 0.5); }
    }
    // Closed with a heart of wax; when it is open, the heart stands under it instead of a name
    const wax = (cx, cy, al) => { const c0 = Math.round(cx), r1 = Math.round(cy), k = 0.88 + 0.12 * Math.sin(t * 4); for (let y = 0; y < 3; y++) for (let x = 0; x < 7; x++) { const p = WAX[y * 2][x] === '#' ? al : 0, q = WAX[y * 2 + 1][x] === '#' ? al : 0, i = (r1 + y) * cols + c0 + x; if ((p || q) && fb.inside(c0 + x, r1 + y)) { fb.halves(i, ROSE[0] * k, ROSE[1] * k, ROSE[2] * k, p, ROSE[0] * k * 0.9, ROSE[1] * k * 0.9, ROSE[2] * k * 0.9, q); fb.ink(i, HEART, 1, 0.75, 0.8, p && q ? 0.35 * al : 0); } } };
    if (open < 0.5) wax((x0 + x1) / 2 + sway - 3, mid + fall + 1, 0.95 * (1 - open * 2)); if (open > 0.98) wax(x1 - 9, y1 - 4, 0.92);
  };
  return N;
};
