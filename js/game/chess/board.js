/* ========================================
   CHESS / BOARD
   A board one can play on: painted on a canvas of its own, a little in perspective, as it
   lies on a table. It knows how things look and where the finger is. What is allowed it asks:

     const B = new ChessBoard(canvas, { pieces: 'wood', board: 'walnut', ask, small })
       ask.moves(sq)       where the piece on sq can go: [{ to, take }] or null when it is not to be moved
       ask.go(from, to)    she wants this. drop: the piece was carried there
       ask.tap(sq)         any other touch; true: that was all
       ask.say(text)       for a screen reader
       ask.landed(sq, last)   a piece stands; last: nothing else is on its way      ask.key(e)   first look at a key; true: that was for me
     B.fit(width, height)  the size in the page. The board takes what it needs in there (B.box)
     B.place(cells)        an array of 128, as in rules.js. Without a movement
     B.play(m, cells, { slow, carried })   a move, with the position after it. Returns the seconds
     B.flip                black in front
     B.marks               { last: [a, b], check: sq, dots, rings, arrows: [{ from, to, color, bent }],
                             glow: [{ sq, color }], hearts: [sq] }. After a change: B.touch()
     B.tick(dt)            every frame: it only paints when something changed

   Wood, pieces and arrows are made of characters, like the rest of the world (ChessSets.typed).
   Squares are numbered as in rules.js: a1 = 0, h1 = 7, a2 = 16.
   ======================================== */

const ChessBoard = (function () {
  const Z = ChessSets, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(2 - 2 * u, 2) / 2;
  const RIM = 0.52, NAMES = ['', 'peón', 'caballo', 'alfil', 'torre', 'reina', 'rey'], on = sq => sq >= 0 && !(sq & 0x88), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const HEART = new Path2D('M0 .36C-.5 .02-.42-.34-.18-.34-.06-.34 0-.24 0-.17 0-.24 .06-.34 .18-.34 .42-.34 .5 .02 0 .36Z');
  const square = sq => 'abcdefgh'[sq & 7] + ((sq >> 4) + 1);

  class Board {
    constructor(canvas, o) {
      Object.assign(this, { canvas, pieces: 'wood', board: 'walnut', lean: 0.12, high: 0.9, flip: false, ask: {}, marks: {}, men: [], gone: [], sel: -1, cursor: -1, hover: -1, moves: [], t: 0, dirty: true }, o); this.w = this.h = 0;
      if (this.ask.go) this.listen();
    }

    /* ---------- Where things are ----------
       u to the right, v away from the far edge, both 0..8 in fields */

    fit(w, h) {
      const dpr = Math.min(2, window.devicePixelRatio || 1); if (w === this.w && h === this.h && dpr === this.dpr) return this; this.w = w; this.h = h; this.dpr = dpr;
      const R = this.small ? 0.16 : RIM, head = this.small ? 0.72 : 0.62, side = this.small ? 0.05 : 0.16, S = this.S = Math.min(w * dpr / (8 + R * 2 + 0.2), h * dpr / ((8 + R * 2) * this.high + head + side)); this.R = R; this.X = w * dpr / 2; const tall = (8 + R * 2) * this.high * S; this.H = 8 * this.high * S;
      this.Y = Math.min(h * dpr - side * S - R * this.high * S * 1.02, (h * dpr + tall + head * S - side * S) / 2 - R * this.high * S); this.cell = S / dpr; this.base = null; this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; this.g = this.canvas.getContext('2d'); this.touch();
      const a = this.at(-R, -R), b = this.at(8 + R, 8 + R); this.box = { x: (this.X - (4 + R) * S) / dpr, y: a.y / dpr, w: (8 + R * 2) * S / dpr, h: (b.y - a.y) / dpr }; return this;
    }
    at(u, v) { const k = this.lean, f = (8 - v) / 8, d = 1 + k * f; return { x: this.X + (u - 4) * this.S / d, y: this.Y - this.H * f * (1 + k) / d, s: this.S / d }; }
    from(x, y) { const k = this.lean, q = (this.Y - y) / this.H, f = q / (1 + k - k * q), d = 1 + k * f; return [(x - this.X) * d / this.S + 4, 8 - f * 8]; }
    uv(sq) { const f = sq & 7, r = sq >> 4; return this.flip ? [7 - f, r] : [f, 7 - r]; }
    spot(sq) { const [u, v] = this.uv(sq); return this.at(u + 0.5, v + 0.5); }
    // The same for the page: the middle of a field, from the corner of the canvas
    where(sq) { const p = this.spot(sq); return { x: p.x / this.dpr, y: p.y / this.dpr, s: p.s / this.dpr }; }
    under(x, y) {
      const [u, v] = this.from(x * this.dpr, y * this.dpr); let sq = -1; if (u >= 0 && v >= 0 && u < 8 && v < 8) { const a = u | 0, b = v | 0; sq = this.flip ? b * 16 + 7 - a : (7 - b) * 16 + a; }
      return sq;
    }
    touch() { this.dirty = true; return this; }

    /* ---------- What stands there ---------- */

    place(cells) {
      const old = this.men; this.men = []; for (let s = 0; s < 120; s++) { if (s & 0x88) continue; if (cells[s]) { const was = old.find(m => m.sq === s && m.p === cells[s]); this.men.push(was && !was.go ? was : { p: cells[s], sq: s, up: 0, show: old.length && !this.still ? 0 : 1 }); } }
      this.gone = []; this.drop(); this.touch(); return this;
    }
    man(sq) { return this.men.find(m => m.sq === sq); }
    play(m, cells, o) {
      o = o || {}; const a = m & 127, b = m >> 7 & 127, promo = m >> 14 & 7, take = m & 1 << 17, pass = m & 1 << 19, castle = m & 1 << 20, man = this.man(a), long = calm.matches ? 0.01 : o.carried ? 0.09 : o.slow ? 0.62 : 0.3; if (!man) { this.place(cells); return 0; }
      const vs = take ? (pass ? (a & 0x70) | (b & 7) : b) : -1, victim = take ? this.men.find(x => x.sq === vs && x !== man) : null; if (victim) { this.men.splice(this.men.indexOf(victim), 1); victim.away = -long * 0.62; victim.dir = (victim.p >> 3 ? 1 : -1) * (this.flip ? -1 : 1); this.gone.push(victim); }
      const start = man.hold || null; man.sq = b; man.go = { a, b, t: 0, long, hop: o.carried ? 0 : (man.p & 7) === 2 || o.slow ? 0.42 : 0.1, start }; man.hold = null; if (promo) man.go.then = promo | man.p & 8;
      if (castle) { const low = b < a, r = this.man(low ? a - 4 : a + 3); if (r) { const x = r.sq; r.sq = low ? a - 1 : a + 1; r.go = { a: x, b: r.sq, t: calm.matches ? 0 : -long * 0.5, long, hop: 0.5 }; } }
      this.after = cells.slice ? cells.slice() : cells; this.sel = -1; this.moves = []; this.touch(); return long;
    }
    get busy() { return this.men.some(m => m.go); }
    settle() { for (const m of this.men) if (m.go) { if (m.go.then) m.p = m.go.then; m.go = null; m.up = 0; } this.gone = []; this.touch(); }

    /* ---------- Her hand ---------- */

    drop() { this.sel = -1; this.moves = []; this.over = -1; if (this.carry) { this.carry.hold = null; this.carry = null; } this.touch(); }
    pick(sq) { const l = this.ask.moves(sq); if (!l) return false; this.sel = sq; this.moves = l; this.touch(); return true; }
    /* Whoever is carried stands with its foot where the pointer is, and that is the field it will go to: it lights up.
       It is not taken by the foot, so in the first moment it slides there */
    hold(x, y, d) { const c = this.carry, s = this.spot(c.sq); if (!c.hold) c.off = { x: s.x - d.x * this.dpr, y: s.y - d.y * this.dpr, k: 1 }; c.hold = { x: x * this.dpr, y: y * this.dpr }; this.over = this.under(x, y); this.touch(); }
    // Tall pieces hide what stands behind them. A touch on the head of one, where nothing else could be meant, is a touch on it
    head(x, y, sq) {
      if (this.sel >= 0 || sq >= 0 && (this.man(sq) || (this.marks.hearts || []).includes(sq))) return sq; const X = x * this.dpr, Y = y * this.dpr; let best = sq, near = 1e9; for (const m of this.men) { const p = this.spot(m.sq), tall = (Z.TALL - 0.42) * p.s; if (Math.abs(X - p.x) < p.s * 0.24 && Y < p.y && Y > p.y - tall * 0.86 && p.y - Y < near && (this.ask.moves(m.sq) || this.ask.hot && this.ask.hot(m.sq))) { near = p.y - Y; best = m.sq; } } return best;
    }
    // A touch on a field: choose, move, or let go
    press(sq) {
      if (this.sel >= 0 && this.moves.some(m => m.to === sq)) { const a = this.sel; this.drop(); this.ask.go(a, sq); return 'go'; }
      if (sq === this.sel) return 'same'; if (on(sq) && this.pick(sq)) return 'pick'; const had = this.sel >= 0; this.drop(); return this.ask.tap && this.ask.tap(sq) || had ? 'let' : '';
    }
    listen() {
      const c = this.canvas, spot = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) * this.w / q.width, (e.clientY - q.top) * this.h / q.height]; }; c.tabIndex = 0; c.style.touchAction = 'none'; let down = null;
      c.addEventListener('pointerdown', e => {
        if (e.button) { this.drop(); return; } const [x, y] = spot(e), sq = this.head(x, y, this.under(x, y)); this.cursor = -1; if (sq < 0 && this.sel < 0) return; e.preventDefault(); c.focus({ preventScroll: true }); const r = this.press(sq); down = r === 'pick' || r === 'same' ? { x, y, sq, again: r === 'same', id: e.pointerId } : null; if (down) try { c.setPointerCapture(e.pointerId); } catch (x) { /* it has let go already */ }
      });
      c.addEventListener('pointermove', e => {
        const [x, y] = spot(e), sq = this.carry ? this.under(x, y) : this.head(x, y, this.under(x, y)); if (down && e.pointerId === down.id) { const m = this.man(down.sq); if (!this.carry && Math.hypot(x - down.x, y - down.y) > 5 && m && this.sel === down.sq) this.carry = m; if (this.carry) { this.hold(x, y, down); } }
        const hot = this.carry ? 'grabbing' : sq >= 0 && (this.moves.some(m => m.to === sq) || this.ask.moves(sq)) ? 'grab' : this.ask.hot && this.ask.hot(sq) ? 'pointer' : ''; if (c.style.cursor !== hot) c.style.cursor = hot; if (sq !== this.hover) { this.hover = sq; if (this.sel >= 0) this.touch(); }
      });
      const up = e => {
        if (!down || e.pointerId !== down.id) return; const d = down, m = this.carry; down = null; if (!m) { if (d.again) this.drop(); return; } this.carry = null; this.over = -1; const [x, y] = spot(e), sq = this.under(x, y);
        if (e.type === 'pointerup' && this.moves.some(q => q.to === sq)) { this.sel = -1; this.moves = []; if (this.ask.go(d.sq, sq, true) === false) m.hold = null; } else { const h = m.hold; m.hold = null; m.go = { a: d.sq, b: d.sq, t: 0, long: 0.16, hop: 0, start: h }; } this.touch();
      };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { this.hover = -1; }); c.addEventListener('contextmenu', e => e.preventDefault());
      c.addEventListener('blur', () => { this.cursor = -1; this.touch(); }); c.addEventListener('keydown', e => this.key(e));
    }
    key(e) {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.ctrlKey || e.metaKey || e.altKey) return; if (this.ask.key && this.ask.key(e)) return;
      if (this.cursor < 0 && (step || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); this.cursor = this.sel >= 0 ? this.sel : this.flip ? 0x63 : 0x14; this.tell(); this.touch(); }
      else if (step) { e.preventDefault(); e.stopPropagation(); let [u, v] = this.uv(this.cursor); u = clamp(u + step[0], 0, 7); v = clamp(v + step[1], 0, 7); this.cursor = this.flip ? v * 16 + 7 - u : (7 - v) * 16 + u; this.tell(); this.touch(); }
      else if ((e.key === 'Enter' || e.key === ' ') && this.cursor >= 0) { e.preventDefault(); e.stopPropagation(); const r = this.press(this.cursor); if (r === 'same') this.drop(); else if (r === 'pick' && this.ask.say) this.ask.say(this.moves.length ? 'Puede ir a ' + this.moves.map(m => square(m.to)).join(', ') : 'No puede moverse'); }
      else if (e.key === 'Escape' && this.sel >= 0) { e.preventDefault(); e.stopPropagation(); this.drop(); }
    }
    tell() { if (!this.ask.say) return; const m = this.man(this.cursor), k = this.moves.find(q => q.to === this.cursor); this.ask.say(square(this.cursor) + (m ? ', ' + NAMES[m.p & 7] + (m.p >> 3 ? ' oscuro' : ' claro') : '') + (k ? k.take ? ', se puede capturar' : ', se puede ir ahí' : '')); }

    /* ---------- The wood, once for every size ---------- */

    make() {
      const { canvas, S, R } = this, W = canvas.width, H = canvas.height, look = Z.BOARDS[this.board] || Z.BOARDS.walnut, c = this.base = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), line = Z.hex(look.line), q = [0, 0, 0];
      const p0 = this.at(-R, -R), p1 = this.at(8 + R, 8 + R), y0 = Math.max(0, Math.floor(p0.y)), y1 = Math.min(H, Math.ceil(p1.y)), thick = (this.small ? 0.05 : 0.15) * S, img = g.createImageData(W, H), D = img.data;
      for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) {
        let [u, v] = this.from(x + 0.5, y + 0.5), fall = 0; if (v > 8 + R) { fall = (y - p1.y) / thick; if (fall > 1) break; v = 8 + R; u = (x + 0.5 - this.X) * 1 / this.S * (1 + this.lean * (-R / 8)) + 4; }
        if (u < -R || u > 8 + R || v < -R) continue; const px = 1 / S; let r, G, b, a = Math.min(1, (u + R) / px, (8 + R - u) / px); const out = Math.max(-u, u - 8, -v, v - 8);
        if (out < 0) { const i = u | 0, j = v | 0, k = (i + j) & 1; look.square(q, u, v, k); const e = Math.min(u - i, 1 - u + i, v - j, 1 - v + j) / px; let l = e < 1.1 ? 0.86 : 1; const rim = Math.min(u, v); l *= 1 - 0.3 * Math.exp(-rim * 9); [r, G, b] = q; r *= l; G *= l; b *= l; const s = look.gloss * Math.exp(-Math.pow((u * 0.72 + v * 0.5 - 2.2) / 2.1, 2)); r += s; G += s * 0.93; b += s * 0.78; }
        else { const side = Math.max(-u, u - 8) > Math.max(-v, v - 8) ? 0 : 1; look.frame(q, u, v, side); [r, G, b] = q; const t = out / R; let l = 0.86 + 0.34 * Math.sin(Math.min(1, t * 1.08) * Math.PI) * (this.small ? 0.4 : 1); if (side ? v < 0 : u < 0) l *= 1.13; else if (side ? v > 8 : u > 8) l *= 0.94; if (Math.abs(Math.max(-u, u - 8) - Math.max(-v, v - 8)) < px * 1.2) l *= 0.72; r *= l; G *= l; b *= l;
          const n = Math.abs(t - 0.16) * R * S; if (!this.small && n < 1.6 * this.dpr) { const k = 1 - n / (1.6 * this.dpr); r = mix(r, line[0] * 0.92, k); G = mix(G, line[1] * 0.92, k); b = mix(b, line[2] * 0.92, k); } if (t < 0.05) { r *= 0.55; G *= 0.55; b *= 0.55; } if (fall) { const f = 0.62 - 0.3 * fall; r = q[0] * f; G = q[1] * f; b = q[2] * f; a = Math.min(a, (1 - fall) * thick); } }
        const i = (y * W + x) * 4; D[i] = clamp(r, 0, 1) * 255; D[i + 1] = clamp(G, 0, 1) * 255; D[i + 2] = clamp(b, 0, 1) * 255; D[i + 3] = clamp(a, 0, 1) * 255;
      }
      const top = document.createElement('canvas'); top.width = W; top.height = H; Z.typed(img, Z.cell(S), look.typed); top.getContext('2d').putImageData(img, 0, 0);
      // Its shadow on the table first
      const quad = (d, e) => { const a = this.at(-R, -R), b = this.at(8 + R, -R), n = this.at(8 + R, 8 + R), m = this.at(-R, 8 + R); g.beginPath(); g.moveTo(a.x + d, a.y + e); g.lineTo(b.x + d, b.y + e); g.lineTo(n.x + d, n.y + e); g.lineTo(m.x + d, m.y + e); g.closePath(); };
      if (!this.small) { g.save(); g.shadowColor = 'rgba(14,3,8,.8)'; g.shadowBlur = S * 0.55; g.shadowOffsetX = S * 0.16; g.shadowOffsetY = S * 0.26; g.fillStyle = '#1b0a0c'; quad(0, thick * 0.4); g.fill(); g.restore(); } g.drawImage(top, 0, 0); this.letters(g);
    }

    // The letters and numbers on the rim are typed, so that they can be read
    letters(g) {
      const look = Z.BOARDS[this.board] || Z.BOARDS.walnut, { R } = this; if (this.small) return; g.fillStyle = look.words; g.textAlign = 'center'; g.textBaseline = 'middle'; const put = (t, u, v) => { const p = this.at(u, v); g.font = '700 ' + Math.round(p.s * 0.23) + 'px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace'; g.fillText(t, p.x, p.y); };
      for (let i = 0; i < 8; i++) { put('abcdefgh'[this.flip ? 7 - i : i], i + 0.5, 8 + R * 0.6); put(this.flip ? i + 1 : 8 - i, -R * 0.6, i + 0.5); }
    }

    /* ---------- One picture ---------- */

    tick(dt) {
      if (!this.w) return false; this.t += dt; let live = false;
      for (const m of this.men) { if (m.show < 1) { m.show = Math.min(1, m.show + dt / 0.22); live = true; } if (m.hold && m.off && m.off.k > 0) { m.off.k = Math.max(0, m.off.k - dt / 0.11); live = true; } if (m.go) { live = true; m.go.t += dt; if (m.go.t >= m.go.long) { if (m.go.then) m.p = m.go.then; const mine = m.go.a !== m.go.b; m.go = null; if (mine && !calm.matches) m.land = 1; if (mine && this.ask.landed) this.ask.landed(m.sq, !this.busy); if (!this.busy && this.after) { const c = this.after; this.after = null; if (this.men.some(x => c[x.sq] !== x.p)) this.place(c); } } } const want = m.sq === this.sel || m.hold ? 1 : 0; if (Math.abs(m.up - want) > 0.004) { m.up += (want - m.up) * Math.min(1, dt * 16); live = true; } else m.up = want; }
      if (this.gone.length) { live = true; this.gone = this.gone.filter(m => (m.away += dt) < 0.42); }
      for (const m of this.men) if (m.land > 0) { m.land = Math.max(0, m.land - dt / 0.2); live = true; }
      const mk = this.marks; if (mk.arrows && mk.arrows.length || mk.hearts && mk.hearts.length || mk.glow && mk.glow.length || mk.check !== undefined && mk.check >= 0) if ((this.pulse = (this.pulse || 0) + dt) > 0.045) { this.pulse = 0; live = true; }
      if (this.waiting && Z.work(9)) { this.waiting = false; live = true; } if (!live && !this.dirty) return false; this.dirty = false; this.paint(); return true;
    }
    paint() {
      const g = this.g, { S, marks: K, t } = this; if (!this.base) this.make(); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.drawImage(this.base, 0, 0);
      const field = (sq, i) => { const [u, v] = this.uv(sq), e = i || 0, a = this.at(u + e, v + e), b = this.at(u + 1 - e, v + e), c = this.at(u + 1 - e, v + 1 - e), d = this.at(u + e, v + 1 - e); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); };
      if (K.last) for (const s of K.last) { field(s, 0.012); g.fillStyle = 'rgba(255,214,92,.42)'; g.fill(); }
      if (K.glow) for (const q of K.glow) { field(q.sq, 0.02); g.fillStyle = q.color || 'rgba(255,122,162,.5)'; g.globalAlpha = 0.72 + 0.28 * Math.sin(t * 3.4); g.fill(); g.globalAlpha = 1; }
      if (this.sel >= 0) { field(this.sel, 0.012); g.fillStyle = 'rgba(255,150,178,.62)'; g.fill(); }
      if (on(K.check)) { const p = this.spot(K.check), r = p.s * (0.62 + 0.03 * Math.sin(t * 4)), f = g.createRadialGradient(p.x, p.y, p.s * 0.12, p.x, p.y, r); f.addColorStop(0, 'rgba(255,48,64,.95)'); f.addColorStop(0.55, 'rgba(240,40,60,.6)'); f.addColorStop(1, 'rgba(220,30,50,0)'); g.save(); field(K.check, 0.01); g.clip(); g.fillStyle = f; g.fillRect(p.x - r, p.y - r, r * 2, r * 2); g.restore(); }
      for (const m of this.moves) {
        const p = this.spot(m.to), h = this.carry ? this.over === m.to : this.hover === m.to || this.cursor === m.to; if (h) { field(m.to, 0.012); g.fillStyle = this.carry ? 'rgba(255,132,168,.66)' : 'rgba(255,150,178,.4)'; g.fill(); if (this.carry) { field(m.to, 0.045); g.lineWidth = Math.max(2, S * 0.06); g.strokeStyle = '#fff3ea'; g.stroke(); } }
        g.beginPath(); if (m.take) { g.ellipse(p.x, p.y, p.s * 0.425, p.s * 0.425 * this.high, 0, 0, 7); g.lineWidth = p.s * 0.085; g.strokeStyle = 'rgba(214,38,84,.86)'; g.stroke(); } else { const r = p.s * (h ? 0.19 : 0.148); g.ellipse(p.x, p.y, r, r * this.high, 0, 0, 7); g.fillStyle = 'rgba(120,20,58,.66)'; g.fill(); }
      }
      if (K.hearts) for (const s of K.hearts) if (!this.man(s)) { const p = this.spot(s), z = p.s * (0.62 + 0.05 * Math.sin(t * 3 + s)); g.save(); g.translate(p.x, p.y - p.s * 0.03); g.scale(z, z * 0.95); g.shadowColor = 'rgba(70,6,30,.6)'; g.shadowBlur = p.s * 0.1; g.shadowOffsetY = p.s * 0.04; g.fillStyle = '#ff5c8a'; g.fill(HEART); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,222,232,.75)'; g.beginPath(); g.ellipse(-0.17, -0.17, 0.075, 0.045, -0.6, 0, 7); g.fill(); g.restore(); }
      if (on(this.cursor)) { field(this.cursor, 0.05); g.lineWidth = Math.max(2, S * 0.05); g.strokeStyle = '#fff6f1'; g.stroke(); }
      // From the far side to the near one; whoever is lifted comes last
      const list = this.men.map(m => this.pose(m)).sort((a, b) => a.top - b.top || a.y - b.y); let ready = true; for (const q of list) this.shadow(g, q);
      // Whoever is taken tips over to the side, behind the one who took the field
      for (const m of this.gone) { const p = this.spot(m.sq), k = clamp(m.away / 0.42, 0, 1), e = 1 - (1 - k) * (1 - k); this.stand(g, { m, x: p.x + m.dir * e * S * 0.62, y: p.y - Math.sin(k * Math.PI) * S * 0.12, s: p.s, turn: m.dir * e * 1.25, a: 1 - k * k * k }); }
      for (const q of list) if (!this.stand(g, q)) ready = false;
      this.waiting = this.waiting || !ready; if (K.arrows) for (const a of K.arrows) this.arrow(g, a);
    }
    pose(m) {
      if (m.hold) { const o = m.off || { x: 0, y: 0, k: 0 }; return { m, x: m.hold.x + o.x * o.k, y: m.hold.y + o.y * o.k, s: S0(this) * 1.06, up: 0.1, top: 2, a: 1 }; } const e = this.spot(m.sq); let { x, y, s } = e, up = m.up * 0.12, top = m.up > 0.3 ? 1 : 0;
      if (m.go) { const q = m.go, k = ease(clamp(q.t / q.long, 0, 1)), a = q.start ? { x: q.start.x, y: q.start.y, s: this.S * 1.06 } : this.spot(q.a); x = mix(a.x, e.x, k); y = mix(a.y, e.y, k); s = mix(a.s, e.s, k); up = Math.sin(k * Math.PI) * q.hop; top = q.hop > 0.3 || q.start ? 1 : 0; }
      return { m, x, y, s, up, top, a: m.show, press: m.land ? Math.sin(m.land * Math.PI) * 0.06 : 0 };
    }
    shadow(g, q) { const { x, y, s, up, a } = q, f = 1 - Math.min(0.55, up), dx = s * (0.12 + up * 0.5), put = (cx, cy, rx, ry, k) => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(24,5,10,' + k + ')'); r.addColorStop(0.55, 'rgba(24,5,10,' + k * 0.7 + ')'); r.addColorStop(1, 'rgba(24,5,10,0)'); g.save(); g.translate(cx, cy); g.rotate(0.12); g.scale(rx, ry); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }; put(x + dx, y + s * (0.2 + up * 0.2), s * 0.52, s * 0.25, 0.5 * f * a); put(x + s * 0.02, y + s * 0.2, s * 0.37 * f, s * 0.19 * f, 0.62 * f * a); return true; }
    stand(g, q) {
      const { m, x, y, s, a } = q, up = q.up || 0, c = Z.sprite(this.pieces, m.p >> 3, m.p & 7, this.S); if (!c) return false; const w = Z.WIDE * s * (1 + up * 0.12), h = Z.TALL * s * (1 + up * 0.12); g.globalAlpha = clamp(a, 0, 1); g.imageSmoothingQuality = 'high'; const foot = y + s * 0.27 - up * s;
      if (q.turn || q.press) { g.save(); g.translate(x, foot); if (q.turn) g.rotate(q.turn); if (q.press) g.scale(1 + q.press * 0.6, 1 - q.press); g.drawImage(c, -w / 2, -h * Z.FOOT / Z.TALL, w, h); g.restore(); } else g.drawImage(c, x - w / 2, foot - h * Z.FOOT / Z.TALL, w, h);
      g.globalAlpha = 1; return true;
    }
    arrow(g, o) {
      const a = this.spot(o.from), b = this.spot(o.to), s = this.S, pts = o.bent ? [a, Math.abs((o.to & 7) - (o.from & 7)) > 1 ? this.spot((o.from & 0x70) | (o.to & 7)) : this.spot((o.to & 0x70) | (o.from & 7)), b] : [a, b], n = pts.length, p = pts[n - 2], l = Math.hypot(b.x - p.x, b.y - p.y), dx = (b.x - p.x) / l, dy = (b.y - p.y) / l, tip = 0.5 + 0.03 * Math.sin(this.t * 4), ex = b.x - dx * s * 0.42, ey = b.y - dy * s * 0.42, h = pts[1], l0 = Math.hypot(h.x - a.x, h.y - a.y), sx = a.x + (h.x - a.x) / l0 * s * 0.2, sy = a.y + (h.y - a.y) / l0 * s * 0.2;
      g.save(); g.globalAlpha = 0.88; g.shadowColor = 'rgba(30,4,16,.55)'; g.shadowBlur = s * 0.1; g.shadowOffsetY = s * 0.04; g.fillStyle = g.strokeStyle = Z.cloth(g, o.color || '#ff5f8f', Z.cell(s)); g.lineWidth = s * 0.15; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); if (n > 2) g.lineTo(pts[1].x, pts[1].y); g.lineTo(ex, ey); g.stroke(); g.shadowColor = 'transparent';
      g.beginPath(); g.moveTo(b.x - dx * s * (0.5 - tip * 0.86), b.y - dy * s * (0.5 - tip * 0.86)); g.lineTo(ex - dy * s * 0.23, ey + dx * s * 0.23); g.lineTo(ex + dy * s * 0.23, ey - dx * s * 0.23); g.closePath(); g.lineWidth = s * 0.05; g.stroke(); g.fill(); g.restore();
    }
  }
  const S0 = b => b.S; Board.NAMES = NAMES; Board.square = square; return Board;
})();
