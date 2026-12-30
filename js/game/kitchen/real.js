/* ========================================
   KITCHEN / FOR REAL
   The same dishes, for the kitchen at home. After the last letter every page of the cookbook opens this
   second book: on the left what one needs, with a mark for what is already on the counter, on the right
   first what to know before, then one step at a time, with what one sees when it is ready and a clock.

     Kitchen.pages.real.open(recipe)

   The recipes: js/data/real-recipes.js, and the moving figure of every step: js/data/real-figures.js, drawn by
   figures.js. They are large, so they are only fetched when she opens one.
   Where she was, her marks and her clocks are kept in the bag of the kitchen, so she can come back with
   the spoon in her hand: home: { id: { at: page, tick: [what she has], clock: { step: when it rings } } }
   ======================================== */

(function () {
  const E = Kitchen.kit, K = E.parts, { W, make, button } = K, T = W.real; void E;
  let book = null, r = null, q = null, pages = [], rows = [], clocks = null, bells = {}, second = 0, awake = null, loading = null, wanted = null, fig = null, since = 0;
  // One file after the other. Without the figures the recipes still open
  const fetch1 = (src, there) => there() ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => there() ? ok() : no(Error(src)); s.onerror = () => { s.remove(); no(Error(src)); }; document.head.append(s); });
  const load = () => loading || (loading = fetch1('js/data/real-recipes.js', () => typeof REAL !== 'undefined').then(() => fetch1('js/game/kitchen/figures.js', () => typeof KitchenFigures !== 'undefined').then(() => fetch1('js/data/real-figures.js', () => typeof REAL_FIGURES !== 'undefined')).catch(() => { loading = null; })).catch(x => { loading = null; throw x; }));
  // The figure of a step, as wide as the leaf lets it be, but never more than a good third of its height
  function figure(F, i, high, leaf) { fig = null; const l = typeof REAL_FIGURES !== 'undefined' && typeof KitchenFigures !== 'undefined' && REAL_FIGURES.of(r.id, i); if (!l) return; const c = make('canvas', 'real-figure', F); c.setAttribute('role', 'img'); c.setAttribute('aria-label', T.figure); fig = KitchenFigures.make(c, l); fig.wide = Math.round(Math.min(leaf - 12, high * 0.4 / 0.6, 560)); fig.size(fig.wide); fig.canvas = c; since = 0; fig.draw(0); }
  const mine = id => { const d = K.bag(); if (!d.home || typeof d.home !== 'object') d.home = {}; const h = d.home[id] || (d.home[id] = {}); if (!Array.isArray(h.tick)) h.tick = []; if (!h.clock || typeof h.clock !== 'object') h.clock = {}; h.at = Math.max(0, h.at | 0); return h; };
  const one = (n, a, b) => n + ' ' + (n === 1 ? a : b), long = m => { const h = m / 60 | 0, k = Math.round(m % 60); return [h && one(h, 'hora', 'horas'), (k || !h) && one(k, 'minuto', 'minutos')].filter(Boolean).join(' y '); }, up = s => s[0].toUpperCase() + s.slice(1);
  const amount = i => i.unit === 'unidad' || !i.n ? i.home || String(i.n) : String(i.n).replace('.', ',') + ' ' + i.unit + (i.home ? ' (' + i.home + ')' : ''), times = () => Object.keys(T.times).filter(k => q.time[k]).map(k => up(long(q.time[k])) + ' ' + T.times[k]);

  function open(recipe) {
    r = recipe; q = null; K.page('real', r.name, () => K.cookbook(r.id)); const el = K.el(); el.table.hidden = true; make('p', 'hint', el.body, T.wait); const want = wanted = {};
    load().then(() => { if (wanted === want) lay(); }, () => { if (wanted !== want) return; el.body.replaceChildren(); make('p', 'hint', el.body, T.none); button('pill main', make('div', 'chess-acts', el.body), T.again, () => open(recipe)); });
  }
  function lay() {
    q = REAL[r.id]; const el = K.el(), h = mine(r.id); el.body.replaceChildren(); if (!q) { make('p', 'hint', el.body, T.none); return; } pages = [-1].concat(q.steps.map((s, i) => i), q.steps.length).map(i => ({ i }));
    if (!book) book = makeOpenBook(el.root, { pages: () => pages, place: K.spot, fill, turn() { K.sound('page'); }, done: here, cover: '#4a6a4e', ribbon: '#e8a83c' });
    for (const s of times()) make('p', 'real-time', el.body, s); clocks = make('div', 'real-clocks', el.body); const box = make('div', 'chess-pages real-steps', el.body); rows = pages.map(p => button('chess-page', box, p.i < 0 ? T.before : p.i === q.steps.length ? T.end : short(q.steps[p.i].t), () => { if (book.now !== p) book.flip(p); }));
    const acts = make('div', 'chess-acts', el.body); button('pill', acts, T.copy, copy); button('tour-again', el.body, T.reset, () => { Object.assign(h, { at: 0, tick: [] }); for (const i in h.clock) stop(+i); K.keep(); book.flip(pages[0]); if (book.now === pages[0]) book.fill(); });
    book.open(pages[Math.min(h.at, pages.length - 1)]); here(book.now); for (const i in h.clock) wind(r, +i, h.clock[i]); show(); K.say(K.one(T.hi)); stay();
  }
  const short = t => { const s = t.split(/[.:;]/)[0]; return s.length < 46 ? s : s.slice(0, 44).replace(/\s+\S*$/, '').replace(/(,|\s+(y|o|a|de|del|la|el|los|las|un|una|con|por|en|su|al|se))+$/, '') + '…'; };
  function here(p) { const h = mine(r.id); h.at = pages.indexOf(p); K.keep(); rows.forEach((b, i) => { b.className = 'chess-page ' + (i < h.at ? 'known' : 'open'); b.setAttribute('aria-pressed', i === h.at); if (i === h.at) b.scrollIntoView({ block: 'nearest' }); }); }

  /* ---------- The two leaves ---------- */

  function fill(p, left, right, { tall, leaf }) {
    // The buttons of the music lie over the lower corner of the book: what is long ends above them
    fig = null; const h = mine(r.id), L = make('div', 'real-scroll', left), F = make('div', 'real-scroll', right); L.style.maxHeight = tall - 96 + 'px'; F.style.maxHeight = tall - 40 + 'px'; make('h4', '', L, T.list); make('p', 'real-for', L, 'Para ' + one(q.portions, 'persona', 'personas') + ': ' + q.yield + '.'); let n = 0;
    for (const part of q.parts) { if (part.name) make('h5', '', L, part.name); const ul = make('ul', 'real-list', L); for (const x of part.items) { const i = n++, b = button('', make('li', '', ul), '', () => { const j = h.tick.indexOf(i); if (j < 0) h.tick.push(i); else h.tick.splice(j, 1); b.setAttribute('aria-checked', j < 0); K.sound('tap'); K.keep(); }); b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', h.tick.includes(i)); const a = amount(x), same = a.toLowerCase().includes(x.what.toLowerCase()); make('b', '', b, up(same ? a : x.what)); if (!same) b.append(' ' + a); if (x.note) make('i', '', b, x.note); } }
    const lines = (title, l) => { if (!l || !l.length) return; make('h5', '', F, title); const ul = make('ul', 'real-notes', F); for (const x of l) make('li', '', ul, x); };
    if (p.i < 0) { make('h4', '', F, T.before); make('p', 'real-for', F, T.level[q.level] + '. ' + T.sum); lines(T.tools, q.tools); lines(T.safe, q.safe); if (q.alerg && q.alerg.length) { make('h5', '', F, T.alerg); make('p', 'real-for', F, up(q.alerg.join(', ')) + '.'); } make('p', 'book-tip', F, T.note); return; }
    if (p.i === q.steps.length) { make('h4', '', F, T.end); lines(T.tips, q.tips); if (q.keep) { make('h5', '', F, T.keep); make('p', 'real-for', F, q.keep); } make('p', 'book-tip', F, r.end); return; }
    const s = q.steps[p.i]; make('h4', '', F, T.step.replace('{n}', p.i + 1).replace('{m}', q.steps.length)); figure(F, p.i, tall - 40, leaf); make('p', 'real-do', F, s.t); if (s.sign) { const e = make('p', 'real-sign', F); make('b', '', e, T.sign); e.append(' ' + s.sign); } make('p', 'real-for', F, up(long(s.min)) + (s.kind === 'prep' ? '.' : ' ' + T.times[s.kind] + '.'));
    if (s.kind !== 'prep') button('book-ink', F, T.clock.replace('{n}', long(s.min)), () => { const end = Date.now() + s.min * 60000; mine(r.id).clock[p.i] = end; K.keep(); wind(r, p.i, end); show(); K.sound('switch'); });
  }

  /* ---------- Clocks ----------
     They ring by the time of day, so also when the page was in the background or closed for a while */

  function wind(of, i, end) { const k = of.id + i; clearTimeout(bells[k]); bells[k] = setTimeout(() => ring(of, i), Math.max(0, end - Date.now())); }
  function stop(i) { clearTimeout(bells[r.id + i]); delete mine(r.id).clock[i]; K.keep(); show(); }
  function ring(of, i) { delete mine(of.id).clock[i]; K.keep(); for (const t of [0, 900, 1800]) setTimeout(() => K.sound('win'), t); if (q && r === of && Kitchen.now.view === 'real') { show(); K.say(T.ring.replace('{n}', i + 1), null, 'cheer'); } }
  function show() { if (!clocks) return; const h = mine(r.id); clocks.replaceChildren(); clocks.left = Object.keys(h.clock).map(i => { const e = make('p', '', clocks), t = make('b', '', e); make('span', '', e, 'Paso ' + (+i + 1)); button('chip', e, T.stop, () => stop(+i)); return [t, h.clock[i]]; }); count(); }
  function count() { if (clocks) for (const [t, end] of clocks.left || []) { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), two = n => String(n).padStart(2, '0'); t.textContent = (s >= 3600 ? (s / 3600 | 0) + ':' + two(s / 60 % 60 | 0) : s / 60 | 0) + ':' + two(s % 60); } }

  /* ---------- To take along ---------- */

  function text() {
    const l = [r.name.toUpperCase(), 'Para ' + one(q.portions, 'persona', 'personas') + ': ' + q.yield + '.', times().join('. ') + '.', '', T.list.toUpperCase()]; for (const p of q.parts) { if (p.name) l.push(p.name + ':'); for (const x of p.items) l.push('- ' + (amount(x).toLowerCase().includes(x.what.toLowerCase()) ? up(amount(x)) : up(x.what) + ': ' + amount(x)) + (x.note ? ' (' + x.note + ')' : '')); }
    l.push('', T.tools.toUpperCase(), ...q.tools.map(x => '- ' + x), '', T.safe.toUpperCase(), ...(q.safe || []).map(x => '- ' + x)); if (q.alerg && q.alerg.length) l.push(T.alerg + ': ' + q.alerg.join(', ') + '.'); l.push('', 'PASOS'); q.steps.forEach((s, i) => l.push(i + 1 + '. ' + s.t + ' (' + long(s.min) + ')' + (s.sign ? ' ' + T.sign + ' ' + s.sign : ''))); if (q.tips && q.tips.length) l.push('', T.tips.toUpperCase(), ...q.tips.map(x => '- ' + x)); if (q.keep) l.push('', T.keep + ': ' + q.keep); l.push('', T.note); return l.join('\n');
  }
  function copy() {
    const old = () => { const a = document.createElement('textarea'); a.value = text(); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { void x; } a.remove(); return ok; }, told = ok => K.say(ok ? T.copied : T.copyNo);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text()).then(() => told(true), () => told(old())); else told(old());
  }
  // The screen stays on while she cooks with it beside her, where the browser can do that
  function stay() { if (awake || !navigator.wakeLock) return; const w = awake = {}; navigator.wakeLock.request('screen').then(l => { if (awake === w) awake = l; else l.release(); }, () => { if (awake === w) awake = null; }); }
  function leave() { wanted = fig = null; if (book) book.close(); clocks = null; q = null; if (awake && awake.release) awake.release().catch(() => {}); awake = null; }

  Kitchen.pages.real = { open, leave, shut: leave, tick(dt) { if (!q || !book) return; book.tick(dt); if (fig && fig.canvas.isConnected) fig.draw(since += Math.min(dt, 0.1)); if ((second -= dt) <= 0) { second = 0.25; count(); if (awake && awake.released && !document.hidden) { awake = null; stay(); } } }, draw(fb, S) { if (q && book) book.draw(fb, S); }, size() { if (q && book) book.size(); }, key: e => !!(q && book) && book.key(e) };
})();
