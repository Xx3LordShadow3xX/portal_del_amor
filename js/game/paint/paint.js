/* ========================================
   PAINT
   The studio: she paints on the table, he watches. It opens from the easel, and everything she
   paints is kept while she paints it.

     Paint.open(id)     the first page, or that picture        Paint.close()
     Paint.seated()     they stand at the easel: may it open now?
     Paint.fresh        she has not painted yet

   The colours and brushes: brush.js. What is kept and how it hangs on a wall: gallery.js. The lines to
   colour in: drawings.js. His words: js/data/paint-words.js. He, the table and its light:
   js/game/chess/table.js. Cards and bubbles look like those of the chess (css/chess.css), the rest is
   css/paint.css.
   ======================================== */

const Paint = (function () {
  const N = {}, W = PAINT_WORDS, P = WOL.Paintings, DR = WOL.Drawings, A = KitchenArt, B = PaintBrush, one = l => l[Math.random() * l.length | 0], { clamp } = WOL, calm = matchMedia('(prefers-reduced-motion: reduce)'), hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), css = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  let el = null, view = '', place = null, dpr = 1, first = true, waiting = null, jobs = [], G = null, still = null, goBack = () => {}, t = 0, quiet = 0;
  const hand = { tool: 'brush', size: 1, color: W.colors[16][0], base: 16, shade: 2, stamp: 'heart', mirror: false }; let water = '#bcdcec', mix = [];

  /* ---------- What lies on the table ---------- */

  const D = A.define, tones = c => [A.mix(c, '#321020', 0.4), c, A.mix(c, '#fff8ec', 0.45)];
  D('p-glass', 130, 190, (c, o, b) => {
    const w = o.c || '#bcdcec', [d, m, l] = tones(w); b.shade(65, 172, 62, 16, 0.55); const brush = (x0, y0, x1, y1, col, tip) => { b.line([[x0, y0], [x1, y1]], 7, col); b.line([[x1, y1], [x1 + (x1 - x0) * 0.09, y1 + (y1 - y0) * 0.09]], 9, '#cfd6da'); b.line([[x1 + (x1 - x0) * 0.13, y1 + (y1 - y0) * 0.13], [x1 + (x1 - x0) * 0.24, y1 + (y1 - y0) * 0.24]], 11, tip); }; brush(60, 120, 34, 50, '#c84a5c', '#5a3a2a'); brush(70, 120, 82, 42, '#e0a24a', '#4a2f3a'); brush(76, 120, 106, 62, '#4f8f9c', '#6a4a3a');
    b.path([[22, 74], [108, 74], [100, 170], [30, 170]], 'rgba(226,240,246,.42)'); b.path([[25, 104], [105, 104], [99, 168], [31, 168]], b.linear(30, 100, 100, 170, l, m, d)); b.oval(65, 104, 40, 8, A.mix(w, '#ffffff', 0.5)); b.line([[22, 74], [30, 170], [65, 176, 100, 170], [108, 74]], 4, 'rgba(244,252,255,.8)'); b.oval(65, 74, 43, 8, 'rgba(244,252,255,.45)'); b.line([[36, 86], [41, 156]], 5, 'rgba(255,255,255,.6)');
  });
  D('p-palette', 230, 170, (c, o, b) => {
    b.shade(116, 142, 112, 26, 0.5); c.fillStyle = b.linear(20, 10, 210, 160, '#f0c48c', '#cf9458', '#a96c3a'); c.beginPath(); c.moveTo(112, 10); c.bezierCurveTo(190, 6, 228, 48, 220, 92); c.bezierCurveTo(212, 140, 160, 160, 112, 156); c.bezierCurveTo(84, 154, 92, 128, 72, 122); c.bezierCurveTo(46, 116, 10, 126, 8, 84); c.bezierCurveTo(6, 40, 56, 12, 112, 10); c.fill(); b.line([[14, 100], [60, 116, 78, 130], [92, 156, 120, 152]], 3, 'rgba(90,46,22,.5)'); b.oval(92, 112, 13, 10, '#5a3220');
    const at = [[46, 72], [72, 42], [112, 32], [152, 38], [186, 64], [190, 104], [156, 128]]; (o.l || []).forEach((q, i) => { const [x, y] = at[i], [d, m, l] = tones(q); b.oval(x + 2, y + 5, 20, 13, 'rgba(70,30,20,.35)'); b.ball(x, y, 19 - i % 3 * 2, 14 - i % 2 * 2, [d, m, l], i); });
  });
  D('p-blob', 40, 40, (c, o, b) => { const [d, m, l] = tones(o.c); c.fillStyle = m; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 17.500 + 1.500 * Math.sin(a * 3 + o.i) + Math.sin(a * 5 + o.i * 2); c.lineTo(20 + Math.cos(a) * r, 20 + Math.sin(a) * r); } c.fill(); b.oval(14, 13, 6, 4, l, -0.6); b.line([[9, 28], [20, 37, 31, 28]], 3, d); });
  // The tool in her hand. The tip is at 12, 12
  const held = { brush(c, o, b) { b.line([[34, 34], [112, 112]], 9, '#c84a5c'); b.line([[38, 34], [108, 104]], 3, '#f08c98'); b.line([[25, 25], [36, 36]], 11, '#cfd6da'); b.path([[10, 10], [30, 17, 31, 26], [26, 31], [17, 30, 10, 10]], o.c); }, water(c, o, b) { b.line([[38, 38], [112, 112]], 10, '#e0a24a'); b.line([[42, 38], [108, 104]], 3, '#ffd890'); b.line([[28, 28], [40, 40]], 14, '#cfd6da'); b.path([[8, 8], [36, 14, 36, 26], [26, 36], [14, 36, 8, 8]], o.c); }, pencil(c, o, b) { b.line([[30, 30], [104, 104]], 12, '#f0b83a'); b.line([[34, 28], [104, 98]], 3, '#ffe28a'); b.line([[104, 104], [112, 112]], 13, '#e8879a'); b.path([[10, 10], [36, 22], [22, 36]], '#f3d3a6'); b.path([[10, 10], [20, 14.500], [14.500, 20]], o.c); }, sponge(c, o, b) { b.path([[10, 22], [22, 8], [74, 40], [88, 74], [60, 88], [26, 66]], '#e8b84a'); b.path([[10, 22], [22, 8], [40, 18], [20, 46]], o.c); b.dots(12, 5, (i, x, y, r) => b.oval(28 + x * 46, 26 + y * 44, 2 + r * 3, 2 + r * 2.500, '#b8862a')); }, rubber(c, o, b) { b.path([[10, 20], [22, 8], [84, 66], [68, 84]], '#f08ca0'); b.path([[42, 48], [54, 38], [84, 66], [68, 84]], '#4f8fc0'); b.line([[20, 12], [54, 42]], 4, '#ffc4d0'); } };
  for (const k in held) D('p-in-' + k, 120, 120, held[k]);

  /* ---------- The page ---------- */

  const sound = (n, o) => { const S = Weather.scene && Weather.scene.S; if (S) S.sound(n, Object.assign({ x: 0.4 }, o)); }, later = (s, fn) => jobs.push({ t: s, fn });
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }, button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const ICON = {
    brush: '<path d="M20.500 3.500 10.800 13.200M13.200 15.200 9 11"/><path d="M9.500 12.500c-2.600-.6-4.500 1-4.700 3.300-.1 1.700-.7 2.700-1.800 3.400 3.500 1.200 8 .3 8.700-3.300"/>', water: '<path d="M12 3.500c3.400 4.300 5.700 7.200 5.700 10.300a5.700 5.700 0 0 1-11.400 0C6.300 10.700 8.600 7.800 12 3.500Z"/><path d="M9.300 14.300c.2 1.500 1.100 2.400 2.500 2.700"/>', pencil: '<path d="m4 20 1-4.500L16.500 4l3.500 3.500L8.500 19 4 20ZM14 6.500 17.500 10"/>',
    sponge: '<rect x="3.500" y="7" width="17" height="10.500" rx="3.500"/><path d="M8 11h.01M12.500 10h.01M16.500 12h.01M10 14.300h.01M14 14.300h.01" stroke-width="2.400"/>', finger: '<path d="M9 13V5.200a1.700 1.700 0 0 1 3.400 0V11l4.600 1c1.500.3 2.300 1.300 2.100 2.800l-.6 3.700c-.2 1.300-1.100 2-2.400 2h-3.700c-1 0-1.800-.4-2.400-1.200L5.700 14.500c-.6-1 .6-2.300 1.700-1.600L9 14"/>', rubber: '<path d="m4.200 14.200 8.600-8.600a1.900 1.900 0 0 1 2.700 0l3.900 3.900a1.900 1.900 0 0 1 0 2.700L13 18.600H8.500l-4.300-4.400ZM9 9.500l6.600 6.500M12 18.600h8"/>',
    bucket: '<path d="m11 4 7.800 7.800-6.500 6.500a2 2 0 0 1-2.800 0L4.500 13.300a2 2 0 0 1 0-2.800L11 4ZM8.500 2.800 11 5.200M4.200 12h14.300"/><path d="M20.500 15c1 1.500 1.500 2.300 1.500 3.200a1.500 1.500 0 0 1-3 0c0-.9.500-1.700 1.500-3.200Z"/>', stamp: '<path d="M12 9.800C9.500 8 8.500 6.700 8.800 5.200c.4-1.700 2.400-1.800 3.200-.4.8-1.400 2.800-1.300 3.200.4.300 1.500-.7 2.800-3.200 4.600ZM10.500 9v4.200h-4a2 2 0 0 0-2 2v1.600h15v-1.600a2 2 0 0 0-2-2h-4V9M5.500 20.200h13"/>', drop: '<path d="m13.500 6.500 4 4M12 8l4 4-7.500 7.500-4 .5.500-4L12 8ZM14.500 7.500l2-2.300a1.900 1.900 0 0 1 2.700 2.700l-2.300 2"/>',
    undo: '<path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H14a5.300 5.300 0 0 1 0 10.500h-3"/>', redo: '<path d="M15.500 5 20 9.500 15.500 14M19.500 9.500H10A5.300 5.300 0 0 0 10 20h3"/>', mirror: '<path d="M12 3v18" stroke-dasharray="2 2.600"/><path d="M9 7 3.500 17.500H9ZM15 7l5.500 10.500H15Z"/>'
  };
  function build(root) {
    el = { root }; el.table = make('canvas', 'paint-table', root); el.table.tabIndex = 0; el.table.setAttribute('role', 'application'); el.table.setAttribute('aria-label', 'El lienzo. Las flechas mueven el pincel, la barra espaciadora lo apoya y lo levanta'); el.ring = make('i', 'paint-ring', root); el.pen = make('canvas', 'paint-pen', root); for (const n of [el.ring, el.pen]) { n.setAttribute('aria-hidden', 'true'); n.hidden = true; }
    el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.asks = make('div', 'chess-asks', el.say); el.card = make('aside', 'chess-card', root); const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack()); el.back.setAttribute('aria-label', 'Volver'); el.back.title = 'Volver'; el.back.innerHTML = svg('<path d="M14.5 5.5 8 12l6.500 6.500"/>'); el.title = make('h2', '', top); const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Cerrar la pintura'); x.title = 'Cerrar'; x.innerHTML = svg('<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>');
    el.body = make('div', 'chess-body', el.card); Shell.pane({ el: el.card, name: 'pintura', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2); hands();
    const safe = () => { if (Stage.name === 'pintura') store(); }; addEventListener('pagehide', safe); document.addEventListener('visibilitychange', () => { if (document.hidden) safe(); });
  }
  function size(w, h) {
    dpr = Math.min(2, Weather.renderer.dpr || 1); const wide = el.wide = w >= 900, card = wide ? Math.max(292, Math.min(340, w * 0.235)) : w - 24, gap = Math.max(18, w * 0.022); el.root.classList.toggle('narrow', !wide); el.card.style.width = card + 'px'; el.cardX = w - card - gap; el.card.style.right = wide ? gap + 'px' : '12px';
    const room = wide ? el.cardX - 14 : w, foot = wide ? h : h * 0.6, edge = Math.round(foot * 0.2); place = { room, foot, edge }; ChessTable.set({ x: room / 2, edge, size: foot * 0.52, half: room * 0.36, foot });
    A.cell = Math.max(4, Math.round(innerWidth * dpr / Weather.renderer.cols || 5 * dpr)); A.forget(); const c = el.table; c.width = Math.round(room * dpr); c.height = Math.round((foot - edge) * dpr); Object.assign(c.style, { left: 0, top: edge + 'px', width: room + 'px', height: foot - edge + 'px' }); bubble(); whole();
  }
  function say(text, buttons, mood) {
    el.words.textContent = text; el.say.classList.toggle('on', !!text); el.asks.replaceChildren(); el.asks.hidden = !buttons; if (buttons) for (const [name, fn, main] of buttons) button('chess-ask' + (main ? ' main' : ''), el.asks, name, fn); el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('fresh'); if (text && mood !== null) ChessTable.mood(mood || 'talk', Math.min(4, 1.4 + text.length / 30)); jobs = jobs.filter(j => !j.hush); bubble();
  }
  // While she paints his words go away by themselves
  const murmur = (text, mood) => { say(text, null, mood); quiet = 24 + Math.random() * 22; jobs.push({ t: 5 + text.length / 22, hush: 1, fn: () => say('') }); };
  function bubble() { if (!el) return; const h = ChessTable.head(); el.say.style.visibility = h ? '' : 'hidden'; if (!h) return; const left = h.x + h.s * 0.12, room = el.wide ? el.cardX - left - 14 : innerWidth - left - 10; el.say.style.maxWidth = Math.round(Math.max(150, Math.min(340, room))) + 'px'; el.say.style.left = Math.round(left) + 'px'; el.say.style.top = Math.round(Math.max(12, h.y - h.s * 0.045)) + 'px'; }
  function page(name, title, back) { store(); view = name; jobs = []; goBack = back || (() => {}); el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.body.className = 'chess-body ' + name; el.body.scrollTop = 0; el.table.tabIndex = name === 'paint' ? 0 : -1; el.table.style.cursor = ''; el.ring.hidden = el.pen.hidden = true; if (name !== 'paint') G = null; }

  /* ---------- First page: what there is ---------- */

  function menu() {
    page('menu', 'Pintura'); const list = P.list.slice().reverse(), open_ = list.find(p => !p.ok); still = list[0] || null; const big = (name, about, fn, main) => { const b = button('chess-big' + (main ? ' main' : ''), el.body, '', fn); make('b', '', b, name); if (about) make('span', '', b, about); return b; };
    if (open_) big('Seguir con ' + (open_.n ? '«' + open_.n + '»' : 'el que empezaste'), 'Está donde lo dejaste', () => paint(open_), true); const b = big('Pintar algo nuevo', 'Un lienzo en blanco o un dibujo para colorear', () => fresh(), !open_);
    const who = make('div', 'paint-who', el.body); make('span', '', who, 'O que pinte'); for (const k of ['he', 'she']) button('pill', who, k === 'he' ? 'Él' : 'Ella', () => { WOL.Easel.ask(k); Stage.close(); });
    if (list.length) { make('h3', '', el.body, 'Tus cuadros'); const grid = make('div', 'paint-shelf', el.body); for (const p of list) { const q = tile(grid, P.title(p), p.ok ? '' : 'Sin terminar', c => picture(c, p, 118), () => p.ok ? look(p) : paint(p)); void q; } }
    whole(); (open_ ? el.body.firstChild : b).focus({ preventScroll: true }); say(list.length ? one(W.open) : W.first);
  }
  function tile(grid, name, about, draw, fn) { const b = button('chess-tile', grid, '', fn), c = make('canvas', '', b); c.setAttribute('aria-hidden', 'true'); draw(c); make('b', '', b, name); if (about) make('span', '', b, about); return b; }
  // A picture w wide on the page, with its frame, in characters like everything
  const LOOK = { between: 0.93, ink: 1.06, own: 0.62 };
  function typed(g, x, y, w, h, cw, look) { x = Math.max(0, x); y = Math.max(0, y); w = Math.min(w, g.canvas.width - x); h = Math.min(h, g.canvas.height - y); if (w <= 0 || h <= 0) return; const d = g.getImageData(x, y, w, h); ChessSets.typed(d, cw, look || LOOK); g.putImageData(d, x, y); }
  function picture(c, p, max) {
    const [w, h] = P.SIZES[p.s], k = Math.floor(max * dpr / (Math.max(w, h) + 12) * 4) / 4, b = 6 * k, g = c.getContext('2d', { willReadFrequently: true }); c.width = Math.round((w + 12) * k); c.height = Math.round((h + 12) * k); c.style.width = c.width / dpr + 'px'; P.frame(g, p.ok ? p.f : 'none', b, b, w * k, h * k, b); g.imageSmoothingQuality = 'high'; g.drawImage(P.canvas(p, 2), b, b, w * k, h * k); typed(g, 0, 0, c.width, c.height, Math.max(3, Math.round(A.cell * 0.6)), LOOK);
  }

  function fresh() {
    if (P.full()) { say(W.full.replace('{n}', P.MOST)); return; } page('new', 'Un cuadro nuevo', menu); still = null; const grid = make('div', 'paint-shelf three', el.body), blank = s => { const [w, h] = P.SIZES[s]; return c => { const k = dpr * 0.62; c.width = w * k; c.height = h * k; c.style.width = w * 0.62 + 'px'; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#faf3e6'; g.fillRect(0, 0, c.width, c.height); typed(g, 0, 0, c.width, c.height, Math.max(3, Math.round(A.cell * 0.6))); }; };
    for (const s in P.SIZES) tile(grid, W.shapes[s], '', blank(s), () => paint(P.make(s), true)); make('h3', '', el.body, 'Para colorear'); const all = make('div', 'paint-shelf', el.body); for (const d of DR.list) tile(all, d.name, '', c => picture(c, { id: 'x', s: d.s, b: d.id, f: 'none', p: '' }, 112), () => paint(P.make(d.s, d.id), true)); whole(); say(one(W.fresh)); grid.firstChild.focus({ preventScroll: true });
  }

  /* ---------- Painting ---------- */

  function paint(p, isNew) {
    page('paint', p.n || 'Tu cuadro', () => { store(); p.ok ? look(p) : menu(); }); const [w, h] = P.SIZES[p.s]; still = null; G = { p, w, h, b: B(P.open(p), w, h, p.b ? DR.walls(p.b) : null), kept: !isNew, dirty: false, t: 0, strokes: 0, told: {}, idle: 0, x: w / 2, y: h / 2, pen: false, save: 0 }; quiet = 14; mix = [];
    const tools = make('div', 'paint-tools', el.body); tools.setAttribute('role', 'group'); tools.setAttribute('aria-label', 'Con qué pintar'); el.tools = {}; for (const k in W.tools) { const b = el.tools[k] = button('paint-tool', tools, '', () => take(k)); b.innerHTML = svg(ICON[k]); make('span', '', b, W.tools[k]); }
    el.sizes = make('div', 'paint-sizes', el.body); el.sizes.setAttribute('role', 'group'); el.sizes.setAttribute('aria-label', 'Tamaño'); W.sizes.forEach((n, i) => { const b = button('paint-size', el.sizes, '', () => { hand.size = i; marks(); }); b.title = n; b.setAttribute('aria-label', n); make('i', '', b); });
    el.stamps = make('div', 'paint-stamps', el.body); for (const k in B.STAMPS) { const b = button('paint-stamp', el.stamps, '', () => { hand.stamp = k; marks(); }); b.title = B.STAMPS[k][0]; b.setAttribute('aria-label', B.STAMPS[k][0]); b.dataset.k = k; make('canvas', '', b); }
    const pots = make('div', 'paint-pots', el.body); el.pots = W.colors.map(([c, n], i) => { const b = button('paint-pot', pots, '', () => { hand.base = i; hand.shade = 2; colour(shade(i, 2)); }); b.title = n; b.setAttribute('aria-label', n); blob(b, c, i); return b; }); el.shades = make('div', 'paint-shades', el.body); el.shades.setAttribute('aria-label', 'Más oscuro o más claro');
    const acts = make('div', 'paint-acts', el.body); el.undo = button('round', acts, '', () => step('undo')); el.redo = button('round', acts, '', () => step('redo')); el.mirror = button('chip', acts, 'Espejo', () => { hand.mirror = !hand.mirror; marks(); if (hand.mirror) tell('mirror', W.tool.mirror); whole(); }); el.mirror.title = 'Lo que pintes sale en los dos lados'; for (const [b, k, n] of [[el.undo, 'undo', 'Deshacer'], [el.redo, 'redo', 'Rehacer']]) { b.innerHTML = svg(ICON[k]); b.title = n; b.setAttribute('aria-label', n); } button('pill main', acts, 'Listo', finish);
    shades(); marks(); whole(); say(isNew ? one(p.b ? W.lines : W.blank) : one(W.back)); jobs.push({ t: 7, hush: 1, fn: () => say('') }); el.table.focus({ preventScroll: true });
  }
  const DEEP = [50, 16, 50], PALE = [255, 248, 236], TONE = [-0.5, -0.24, 0, 0.36, 0.66], shade = (i, k) => { const v = TONE[k], c = hex(W.colors[i][0]); return css(c.map((q, j) => q + ((v < 0 ? DEEP : PALE)[j] - q) * Math.abs(v))); };
  function blob(b, c, i) { const s = A.get('p-blob', 34 * dpr, { c, i }), q = b.querySelector('canvas') || make('canvas', '', b); q.width = s.width; q.height = s.height; q.getContext('2d').drawImage(s, 0, 0); }
  function shades() { el.shades.replaceChildren(); TONE.forEach((v, k) => { const c = shade(hand.base, k), b = button('paint-shade', el.shades, '', () => { hand.shade = k; colour(c); }); b.dataset.c = c; b.title = ['Muy oscuro', 'Oscuro', 'Normal', 'Claro', 'Muy claro'][k]; b.setAttribute('aria-label', W.colors[hand.base][1] + ', ' + b.title.toLowerCase()); blob(b, c, k + 3); }); }
  function colour(c, same) {
    if (c !== hand.color) { water = A.mix(water, hand.color, 0.3); sound('pour', { power: 0.16 }); } hand.color = c; if (['drop', 'finger', 'rubber'].includes(hand.tool)) take(G.was || 'brush'); if (!same) shades(); mix = [c].concat(mix.filter(q => q !== c)).slice(0, 7); marks(); aside();
  }
  function take(k) { if (k === 'drop' && hand.tool !== 'drop') G.was = hand.tool === 'finger' || hand.tool === 'rubber' ? 'brush' : hand.tool; if (hand.tool !== k) sound('tap', { power: 0.5 }); else return; hand.tool = k; marks(); if (W.tool[k] && G.strokes > 2) tell(k, W.tool[k]); }
  const tell = (key, text, mood) => { if (!G || G.told[key]) return false; G.told[key] = 1; murmur(text, mood); return true; };
  function marks() {
    if (!G) return; for (const k in el.tools) el.tools[k].setAttribute('aria-pressed', k === hand.tool); const T = B.TOOLS[hand.tool], plain = T.fill || T.pick; el.sizes.classList.toggle('off', !!plain); Array.from(el.sizes.children).forEach((b, i) => { b.disabled = !!plain; b.setAttribute('aria-pressed', i === hand.size); const d = [5, 9, 15, 23][i]; Object.assign(b.firstChild.style, { width: d + 'px', height: d + 'px' }); });
    el.stamps.hidden = hand.tool !== 'stamp'; if (!el.stamps.hidden) for (const b of el.stamps.children) { b.setAttribute('aria-pressed', b.dataset.k === hand.stamp); const s = B.stampOf(b.dataset.k, 11 * dpr, hex(hand.color)), c = b.firstChild; c.width = s.width; c.height = s.height; c.style.width = s.width / dpr + 'px'; c.getContext('2d').putImageData(s, 0, 0); }
    el.pots.forEach((b, i) => b.setAttribute('aria-pressed', i === hand.base)); for (const b of el.shades.children) b.setAttribute('aria-pressed', b.dataset.c === hand.color); const [u, r] = G.b.can; el.undo.disabled = !u; el.redo.disabled = !r; el.mirror.setAttribute('aria-pressed', hand.mirror); pen();
  }
  function step(k) { if (!G || !G.b[k]()) return; sound('page', { power: 0.4 }); G.dirty = true; marks(); if (k === 'undo' && (G.undone = (G.undone || 0) + 1) === 6) tell('undo', W.undo); }
  function store() { if (!G || !G.dirty) return; G.dirty = false; G.save = 0; if (!G.kept && !G.strokes) return; G.kept = true; G.p.r = (G.p.r || 0) + 1; P.keep(G.p, G.b.px); }
  function finish() {
    const p = G.p; if (G.b.used < 0.03) { say(W.thin, null, 'shy'); return; } let house = null; if (waits(p)) { const H = DR.HOUSE; house = { roof: tint(H.roof), door: tint(H.door) }; if (!house.roof || !house.door) { say(!house.roof ? 'Casi. Todavía le falta color al techo. ¿Cuál le ponemos?' : 'Ya casi. ¿Y la puerta de qué color la quieres?', null, 'think'); return; } } const isNew = !p.ok; p.ok = 1; G.dirty = true; store(); P.bag().easel = p.id; WOL.Easel.v = 1; WOL.Easel.mine = p.id; GameState.keepBag('art', { id: p.id }); if (isNew) GameState.reward('paint', p.id); if (house) alive(p, house); else look(p, isNew);
  }

  /* ---------- His drawing of a house ----------
     The first time its roof and its door have a colour the picture wakes up: light comes out of the door, and
     then the house is there (js/ui/story.js, js/themes/villa.js). It keeps her two colours */

  const waits = p => p.b === 'casa-sol' && !!WOL.Story && WOL.Story.has('dibujo') && !WOL.Story.has('sol');
  // The colour of a part, or '' while most of it is still paper
  function tint([x0, y0, x1, y1]) {
    const px = G.b.px, L = P.PAPER, sum = [0, 0, 0]; let n = 0, all = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * G.w + x) * 3; all++; if (Math.abs(px[i] - L[0]) + Math.abs(px[i + 1] - L[1]) + Math.abs(px[i + 2] - L[2]) < 26) continue; n++; for (let j = 0; j < 3; j++) sum[j] += px[i + j]; } return n / all > 0.45 ? css(sum.map(v => v / n)) : '';
  }
  let film = null;
  function alive(p, c) {
    page('alive', 'Tu cuadro'); still = p; whole(); el.root.classList.add('alive'); film = { t: 0, c, l: [], s: 0 }; WOL.Story.data('tinta', c); say('Espera... ¿se movió la puerta?', null, 'look'); sound('twinkle');
    later(2.3, () => { say('¡Se está abriendo!', null, 'cheer'); sound('win'); for (let i = 0; i < 90; i++) film.l.push({ x: 56 + (Math.random() - 0.5) * 8, y: 50 + (Math.random() - 0.5) * 10, a: Math.random() * 6.3, v: 90 + Math.random() * 420, t: -Math.random() * 1.1, life: 1.6 + Math.random() * 1.8, g: '❀♥✦*·❀'[i % 6], c: [c.roof, c.door, '#ffb0c8', '#ffe08a', '#fff6e4'][i % 5], w: Math.random() * 6 }); }); later(5.6, () => Stage.close());
    WOL.Story.open('sol'); later(0.9, () => sound('door', { power: 0.6 }));
  }
  function glow(dt) {
    const f = film, c = el.film || (el.film = make('canvas', 'paint-film', el.root)), T = el.table; if (c.width !== T.width || c.height !== T.height) { c.width = T.width; c.height = T.height; for (const k of ['left', 'top', 'width', 'height']) c.style[k] = T.style[k]; } c.hidden = false; const g = c.getContext('2d'), cw = A.cell * 1.5, ch = cw * 1.7, X = box.x + 56 * box.z, Y = box.y + 50 * box.z, near = box.w * 0.2; f.t += dt; g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
    const open = clamp((f.t - 0.7) / 2.2, 0, 1), out = clamp(f.t / 5.4, 0, 1), front = Math.max(0, f.t - 1.7) * box.w * 0.62, gold = ['#ffe9ae', '#ffd36e', '#fff8e0'], fnt = getComputedStyle(document.body).fontFamily; g.font = '700 ' + Math.round(cw * 1.5) + 'px ' + fnt;
    for (let j = 0, y = ch / 2; y < c.height; y += ch, j++) for (let i = 0, x = cw / 2; x < c.width; x += cw, i++) { const r = Math.hypot(x - X, (y - Y) * 1.1), n = WOL.Noise.hash2(i, j), ray = 0.6 + 0.4 * Math.sin(Math.atan2(y - Y, x - X) * 9 + f.t * 1.4), a = open * Math.exp(-r / (near * (0.4 + open))) * 1.1 * ray + 0.85 * Math.exp(-Math.pow((r - front) / (near * 0.55), 2)) * (front > 0 ? 1 - out * 0.5 : 0), v = a * (0.55 + 0.45 * Math.sin(f.t * 5 + n * 40)); if (v < 0.07) continue; g.globalAlpha = Math.min(1, v); g.fillStyle = gold[n * 3 | 0]; g.fillText(v > 0.6 ? '✦' : v > 0.3 ? '*' : '·', x, y); }
    for (const q of f.l) { q.t += dt; if (q.t < 0 || q.t > q.life) continue; const u = q.t / q.life, d = q.v * dpr * (1 - Math.pow(1 - u, 2)); g.globalAlpha = Math.min(1, (1 - u) * 1.8); g.fillStyle = q.c; g.font = '700 ' + Math.round(cw * 2.3) + 'px ' + fnt; g.fillText(q.g, box.x + q.x * box.z + Math.cos(q.a) * d + Math.sin(q.w + q.t * 3) * 10 * dpr, box.y + q.y * box.z + Math.sin(q.a) * d * 0.8 + 60 * dpr * u * u); } g.globalAlpha = 1;
  }
  // It hangs in the room when she looks up
  function hung(p) { if (!Cabin.inside || GameState.isPlaced(p.id)) return; const R = Weather.scene.S.cabin, e = R.anywhere(p.id); if (!e) return; const list = R.entries.concat(Object.assign({}, e, { key: 'n-' + p.id })); GameState.place(list, R.room); R.set(list); sound('place'); }

  /* ---------- A finished one ---------- */

  function look(p, isNew) {
    page('one', 'Tu cuadro', menu); still = p; const f = make('label', 'paint-name', el.body); make('span', '', f, 'Se llama'); const i = make('input', '', f); i.type = 'text'; i.maxLength = 32; i.value = p.n; i.placeholder = 'Sin título'; i.autocomplete = 'off'; i.spellcheck = false; const name = () => { const n = P.clear(i.value); if (n === p.n) return; p.n = n; i.value = n; P.keep(p); if (n) say(n.length < 22 ? one(W.named).replace('{n}', n) : W.named1, null, 'cheer'); }; i.addEventListener('change', name); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); name(); i.blur(); hang.focus({ preventScroll: true }); } e.stopPropagation(); if (e.key === 'Escape') { i.value = p.n; i.blur(); } });
    make('h3', '', el.body, 'El marco'); const row = make('div', 'paint-frames', el.body), mark = () => Array.from(row.children).forEach(b => b.setAttribute('aria-pressed', b.dataset.f === p.f)); for (const k in P.FRAMES) { const b = button('paint-frame', row, '', () => { if (p.f === k) return; p.f = k; P.keep(p); sound('place', { power: 0.5 }); mark(); whole(); }); b.dataset.f = k; const c = make('i', '', b), q = P.FRAMES[k]; c.style.borderColor = q ? q[2] + ' ' + q[1] + ' ' + q[0] + ' ' + q[1] : 'rgba(255,246,241,.35)'; make('span', '', b, W.frames[k]); } mark();
    const up = GameState.isPlaced(p.id), acts = make('div', 'chess-acts', el.body), hang = button('pill main', acts, 'Colgarlo', () => hangIt(p)); if (up) { hang.hidden = true; make('p', 'chess-sure', acts, W.hung); } button('pill', acts, 'Seguir pintando', () => paint(p)); button('pill', acts, 'Borrarlo', () => { say(W.sure, [['Sí, borrarlo', () => { P.drop(p.id); if (WOL.Easel.mine === p.id) WOL.Easel.mine = ''; menu(); say(W.gone); }], ['No, déjalo', () => say(''), true]], 'shy'); });
    whole(); if (isNew) { ChessTable.mood('cheer', 2.4); say(one(W.done), null, 'cheer'); if (W.about[p.b]) later(4.500, () => { if (view === 'one') say(W.about[p.b], null, 'laugh'); }); i.focus({ preventScroll: true }); } else { say(''); (up ? acts.querySelector('.pill:not([hidden])') : hang).focus({ preventScroll: true }); }
  }
  // Straight from the table into her hand, in the room behind
  function hangIt(p) { Stage.close(); setTimeout(() => { if (!Cabin.mine) return; Cabin.decorate(true, p.id); setTimeout(() => Cabin.bring && Cabin.bring(p.id), 260); }, 520); }

  /* ---------- The canvas ---------- */

  let box = null;       // where the picture lies: x, y in real pixels of the table, z real pixels per point
  function whole() {
    if (!place || !el) return; const c = el.table, g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); const p = G ? G.p : still, s = p ? p.s : 'wide', [w, h] = P.SIZES[s], rim = 6, z = Math.min((c.width - (el.wide ? 290 : 24) * dpr) / (w + rim * 2), (c.height - 26 * dpr) / (h + rim * 2)), zz = Math.max(1, Math.floor(z * 2) / 2);
    const W0 = Math.round(w * zz), H0 = Math.round(h * zz); box = { z: zz, w: W0, h: H0, x: Math.round((c.width - W0) / 2), y: Math.round((c.height - H0) * 0.44), rim: rim * zz }; aside(true);
    const q = box, sh = g.createRadialGradient(0, 0, 0.55, 0, 0, 1); sh.addColorStop(0, 'rgba(24,6,14,.62)'); sh.addColorStop(1, 'rgba(24,6,14,0)'); g.save(); g.translate(q.x + q.w / 2 + 4 * dpr, q.y + q.h / 2 + 12 * dpr); g.scale(q.w * 0.68, q.h * 0.72); g.fillStyle = sh; g.fillRect(-1, -1, 2, 2); g.restore();
    P.frame(g, G || !p || !p.ok ? 'none' : p.f, q.x, q.y, q.w, q.h, q.rim); if (G) { G.low = document.createElement('canvas'); G.low.width = w; G.low.height = h; P.paint(G.low.getContext('2d'), G.b.px, w, h); G.lines = G.p.b ? DR.get(G.p.b, zz) : null; region(g, 0, 0, q.w, q.h); G.b.clean(); }
    else { g.imageSmoothingQuality = 'high'; if (p) g.drawImage(P.canvas(p, zz), q.x, q.y, q.w, q.h); else { g.fillStyle = css(P.PAPER); g.fillRect(q.x, q.y, q.w, q.h); } const r = p && p.ok && P.FRAMES[p.f] ? Math.round(q.rim) : 2; typed(g, q.x - r, q.y - r, q.w + r * 2, q.h + r * 2, A.cell); }
    g.globalAlpha = 1;
  }
  // A part of the picture again, x0..y1 in pixels of the picture. Whole letters, so that they stay as they are
  function region(g, x0, y0, x1, y1) {
    const q = box, cw = A.cell, ch = cw * 2; x0 = Math.max(0, Math.floor(x0 / cw) * cw); y0 = Math.max(0, Math.floor(y0 / ch) * ch); x1 = Math.min(q.w, Math.ceil(x1 / cw) * cw); y1 = Math.min(q.h, Math.ceil(y1 / ch) * ch); if (x1 <= x0 || y1 <= y0) return; g.save(); g.beginPath(); g.rect(q.x + x0, q.y + y0, x1 - x0, y1 - y0); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(G.low, q.x, q.y, q.w, q.h); if (G.lines) g.drawImage(G.lines, q.x, q.y, q.w, q.h);
    if (hand.mirror) { g.fillStyle = 'rgba(150,40,80,.22)'; for (let y = 0; y < q.h; y += 10 * dpr) g.fillRect(Math.round(q.x + q.w / 2 - dpr / 2), q.y + y, Math.ceil(dpr), 5 * dpr); } g.restore(); typed(g, q.x + x0, q.y + y0, x1 - x0, y1 - y0, cw, Object.assign({ x: x0 / cw, y: y0 / ch }, LOOK));
  }
  function repaint() {
    const d = G.b.dirty; if (!d) return; const g = el.table.getContext('2d', { willReadFrequently: true }), [x0, y0, x1, y1] = d, w = x1 - x0, h = y1 - y0, l = G.low.getContext('2d'), i = l.createImageData(w, h), px = G.b.px; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((y0 + y) * G.w + x0 + x) * 3, b = (y * w + x) * 4; i.data[b] = px[a]; i.data[b + 1] = px[a + 1]; i.data[b + 2] = px[a + 2]; i.data[b + 3] = 255; } l.putImageData(i, x0, y0); G.b.clean(); const z = box.z; region(g, (x0 - 1) * z, (y0 - 1) * z, (x1 + 1) * z, (y1 + 1) * z);
  }
  // Beside the canvas: the glass of water, which takes the colours she rinses out, and the palette
  function aside(first_) {
    if (!box || !el) return; const g = el.table.getContext('2d', { willReadFrequently: true }), room = box.x - box.rim, put = (name, x, y, w, o) => { const s = A.get(name, w, o); if (!first_) g.clearRect(Math.round(x), Math.round(y), s.width, s.height); g.drawImage(s, Math.round(x), Math.round(y)); }; if (room < 80 * dpr) return; const w = Math.min(room * 0.8, 124 * dpr), v = Math.min(room * 0.9, 190 * dpr), H = el.table.height;
    put('p-glass', (room - w) / 2, H * 0.2, w, { c: view === 'paint' ? water : '#bcdcec' }); put('p-palette', el.table.width - room + (room - v) / 2, H * 0.42, v, { l: mix.length ? mix : ['#f08cae', '#f7bd3a', '#58b8a8', '#3566b0', '#d5303e'] });
  }

  /* ---------- Her hand ---------- */

  const at = e => { const b = el.table.getBoundingClientRect(); return [((e.clientX - b.left) * dpr - box.x) / box.z, ((e.clientY - b.top) * dpr - box.y) / box.z]; }, inside = (x, y, m) => x > -m && y > -m && x < G.w + m && y < G.h + m;
  let on = null, over = false;
  function hands() {
    const c = el.table; c.addEventListener('pointerdown', e => { if (e.button || view !== 'paint' || on !== null) return; const [x, y] = at(e); if (!inside(x, y, 5)) return; e.preventDefault(); c.focus({ preventScroll: true }); try { c.setPointerCapture(e.pointerId); } catch (q) { void q; } on = e.pointerId; follow(e, x, y); touch(x, y); });
    c.addEventListener('pointermove', e => { if (view !== 'paint' || on !== null && e.pointerId !== on) return; const l = on !== null && e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const q of l.length ? l : [e]) { const [x, y] = at(q); if (on !== null) stroke(x, y); } const [x, y] = at(e); follow(e, x, y); });
    const up = e => { if (on === null || e.pointerId !== on) return; on = null; lift(); if (e.pointerType === 'touch') follow(null); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { if (on === null) follow(null); });
  }
  const opts = () => ({ tool: hand.tool, size: hand.size, color: hex(hand.color), stamp: hand.stamp, mirror: hand.mirror });
  function touch(x, y) {
    G.idle = 0; const T = B.TOOLS[hand.tool], r = G.b.down(x, y, opts()); if (T.pick) { const c = css(r); hand.color = c; hand.shade = -1; mix = [c].concat(mix.filter(q => q !== c)).slice(0, 7); sound('twinkle', { power: 0.4 }); aside(); take(G.was || 'brush'); return; }
    if (!r) return; G.strokes++; G.dirty = true; sound(T.fill ? 'pour' : T.stamp ? 'place' : 'brush', { power: 0.5 }); G.hum = 0.35; marks(); if (T.stamp && !G.told['s' + hand.stamp] && Math.random() < 0.8 && !el.say.classList.contains('on')) tell('s' + hand.stamp, one(W.stamp[hand.stamp]), hand.stamp === 'heart' ? 'shy' : 'laugh');
  }
  const stroke = (x, y) => { if (!G.b.busy) return; G.idle = 0; G.b.move(x, y); }, lift = () => { if (!G) return; G.b.up(); marks(); };
  // The tool goes with her hand: she has taken it from the card
  function follow(e, x, y) { over = !!e && inside(x, y, 5) || on !== null; const T = B.TOOLS[hand.tool]; el.table.style.cursor = over ? held[hand.tool] ? 'none' : 'crosshair' : ''; el.ring.hidden = !over || !!T.fill || !!T.pick; el.pen.hidden = !over || !held[hand.tool]; if (!over || !e) return; G.x = clamp(x, 0, G.w); G.y = clamp(y, 0, G.h); show(); }
  function show() { const k = box.z / dpr, X = (box.x + G.x * box.z) / dpr, Y = place.edge + (box.y + G.y * box.z) / dpr, r = Math.max(3, B.TOOLS[hand.tool].r[hand.size] * k); Object.assign(el.ring.style, { width: r * 2 + 'px', height: r * 2 + 'px', transform: 'translate(' + (X - r) + 'px,' + (Y - r) + 'px)' }); el.pen.style.transform = 'translate(' + (X - PEN / 12) + 'px,' + (Y - PEN / 12) + 'px)'; }
  const PEN = 104; function pen() { if (!held[hand.tool]) { el.pen.hidden = true; return; } const s = A.get('p-in-' + hand.tool, PEN * dpr, { c: hand.color }), c = el.pen; c.width = s.width; c.height = s.height; c.style.width = PEN + 'px'; c.getContext('2d').drawImage(s, 0, 0); if (G && over) show(); }

  function key(e) {
    if (view !== 'paint') { if (e.key === 'Escape' && !el.back.hidden) { goBack(); return true; } return false; } if (e.key === 'Escape') { goBack(); return true; } const z = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (z === 'z' || z === 'y')) { step(z === 'y' || e.shiftKey ? 'redo' : 'undo'); return true; } if (e.ctrlKey || e.metaKey || e.altKey) return false; if (document.activeElement !== el.table) return false;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { const k = e.shiftKey ? 6 : 2; over = true; el.ring.hidden = false; el.pen.hidden = !held[hand.tool]; G.x = clamp(G.x + d[0] * k, 0, G.w); G.y = clamp(G.y + d[1] * k, 0, G.h); if (G.pen) stroke(G.x, G.y); show(); return true; }
    if (e.key === ' ' || e.key === 'Enter') { if (e.repeat) return true; if (G.pen) { G.pen = false; lift(); } else { touch(G.x, G.y); G.pen = G.b.busy; if (!G.pen) lift(); } el.ring.classList.toggle('down', G.pen); return true; } return false;
  }

  /* ---------- Every frame ---------- */

  // Which colour there is most of
  function mostly() { const px = G.b.px, n = {}, L = P.PAPER; let all = 0; for (let i = 0; i < px.length; i += 21) { const r = px[i], g = px[i + 1], b = px[i + 2]; if (Math.abs(r - L[0]) + Math.abs(g - L[1]) + Math.abs(b - L[2]) < 24) continue; all++; const l = (r + g + b) / 3, k = l < 70 ? 'dark' : r > 200 && b > 120 && g < 190 && r > g + 40 ? 'pink' : b > r + 24 && b > g ? 'blue' : r > 190 && g > 150 && b < 150 ? 'yellow' : g > r + 10 && g > b + 10 ? 'green' : r > 160 && g < 100 && b < 110 ? 'red' : ''; if (k) n[k] = (n[k] || 0) + 1; } const m = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return all > px.length / 21 * 0.25 && n[m] > all * 0.45 ? m : ''; }
  function update(dt) {
    t += dt; for (const j of jobs.slice()) if ((j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } bubble(); if (film) glow(dt); if (!G) return; G.t += dt; G.idle += dt; if (G.b.dirty) repaint(); if (G.b.busy && (G.hum -= dt) <= 0 && G.idle < 0.2) { G.hum = 0.3 + Math.random() * 0.2; sound('brush', { power: 0.35 }); }
    if (G.dirty && !G.b.busy && (G.save += dt) > 9) store(); if ((quiet -= dt) > 0 || !G.strokes || el.say.classList.contains('on')) return; const m = mostly(); if (G.idle > 16) { murmur(one(W.idle), 'think'); G.idle = 0; } else if (m && tell('c' + m, W.color[m])) return; else murmur(one(W.watch), Math.random() < 0.4 ? 'laugh' : 'look');
  }

  N.open = function (id) {
    if (Stage.on) return false; waiting = id || null; return Stage.open('pintura', { build, open() { ChessTable.reset(); ChessTable.decor = null; ChessTable.bare = true; ChessTable.seat('him', first); first = false; on = null; size(innerWidth, innerHeight); const his = WOL.Story && WOL.Story.has('dibujo') && !WOL.Story.has('sol') && P.of('casa-sol'), p = waiting ? P.get(waiting) : his; if (p && waits(p)) paint(p, !p.r); else if (p) p.ok ? look(p) : paint(p); else menu(); }, close() { if (G) G.b.up(); store(); G = null; if (film) { const p = still; film = null; el.film.hidden = true; el.root.classList.remove('alive'); setTimeout(() => hung(p), 900); } ChessTable.bare = false; say(''); jobs = []; }, draw(fb, S, dt) { ChessTable.draw(fb, S, dt); }, update, size, key });
  };
  N.seated = () => !(Panels.current || Stage.on || !Cabin.mine || Cabin.decorating || Weather.cover) && N.open(); N.close = () => Stage.close(); Object.defineProperty(N, 'fresh', { get: () => !P.list.length }); Object.defineProperty(N, 'now', { get: () => ({ view, G, el, box, hand, place }) }); void calm;
  GameState.on('games', q => { if (q.all && Stage.name === 'pintura') Stage.close(); });
  return N;
})();
