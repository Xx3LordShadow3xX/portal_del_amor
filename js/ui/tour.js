/* ========================================
   UI / TOUR
   The first time she cooks, sows or fishes he shows her how it goes, one thing at a time: he says a short
   sentence, a golden ring lies around what he means, and she does it herself. Everything else waits until
   it is its turn. What he shows and says: js/data/tours.js.

     const tour = WOL.makeTour({ root, card, name: 'kitchen', K,
       say(text, asks, mood)        the bubble of the game         help: 'a selector'   buttons that always work
       surface(target)              is that the place where her hands work (the table, the water)?
       bag(), keep()                where it is kept: bag().tour = { at: chapter, done: 1 }
       done(again) })               it is over

     tour.front(body, picture, go)  the first page: what is coming, and one button. picture(parent) or null     tour.last(body, picture, go)
     tour.start(chapter)   tour.to(chapter)   tour.stop()   tour.tick(dt)   tour.aside(text)   something said in the middle of a step
     tour.on   tour.mine   it is the tour that speaks   tour.hold   the game stands still while she reads
     tour.due()            does it have to be shown? Always, until it is done     tour.begun  the chapter to go on with
     tour.plan(body)       the chapters as a list, in place of what she has not been shown yet

   A step: { say, look, until | next, hand, hold, go, tick, tap, rest, need, or, id, when }
     say     words, or a function that gives them        look    a selector, an element, a list, or { x, y, w, h } on the page
     until   goes on by itself when this is true; without it there is a button        rest    seconds between that and going on
     tap     she has to touch what he means              hand    her hands are free on the table: true, or a function (event) -> true
     free    a button beside that which may be used as well     key    what Enter does where there is nothing else for it
     go      once, at the beginning                      tick    every frame       when    is it for now at all?
     need    while this is true; otherwise back to the step with the id `or`
   Closing the window is always possible. The next time it goes on with the same chapter.
   ======================================== */

WOL.makeTour = function (o) {
  const D = TOURS[o.name], K = o.K, N = { on: false, mine: false }, make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; };
  let all = [], ch = 0, at = -1, step = null, t = 0, met = 0, shown = null, aside = 0, tapped = false, focus = 0, slow = 0, again = false, ring = null, line = null;
  const val = v => typeof v === 'function' ? v(K) : v, bag = () => { const b = o.bag(); if (!b.tour || typeof b.tour !== 'object') b.tour = {}; return b.tour; };
  // Nobody goes without it. Whoever has played before it was there may say on the first page that she knows it already
  N.due = () => { const s = o.bag().tour; return !(s && s.done); }; Object.defineProperty(N, 'begun', { get: () => { const s = o.bag().tour; return s && !s.done && s.at > 0 && s.at < D.names.length ? Math.floor(s.at) : 0; } });
  N.finished = () => !!(o.bag().tour && o.bag().tour.done); N.known = () => { bag().done = 1; o.keep(); };

  /* ---------- What he means ---------- */

  const seen = n => n && n.isConnected && n.getClientRects().length > 0;
  function things(v) { v = val(v); if (!v) return []; if (typeof v === 'string') return Array.from(o.root.querySelectorAll(v)).filter(seen); return (Array.isArray(v) ? v : [v]).filter(n => n && (n instanceof Element ? seen(n) : true)); }
  function around(l) { let r = null; for (const n of l) { const b = n instanceof Element ? n.getBoundingClientRect() : { left: n.x, top: n.y, right: n.x + n.w, bottom: n.y + n.h }; r = r ? { left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom) } : { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; } return r; }
  function place() {
    const l = step ? things(step.look) : [], r = around(l); ring.classList.toggle('on', !!r); if (!r) return; const first = l[0]; ring.classList.toggle('ink', first instanceof Element && !!first.closest('.book-leaf')); let m = 5; if (first instanceof Element) { // Only what can be seen of it: a list in the card may be longer than the card
      const box = first.closest('.chess-body'); if (box && box !== first) { const b = box.getBoundingClientRect(); r.top = Math.max(r.top, b.top - 2); r.bottom = Math.min(r.bottom, b.bottom + 2); m = 4; } }
    if (ring.classList.contains('ink')) m = 9; const x = Math.max(3, r.left - m), y = Math.max(3, r.top - m), w = Math.min(innerWidth - 3, r.right + m) - x, h = Math.min(innerHeight - 3, r.bottom + m) - y, key = [x | 0, y | 0, w | 0, h | 0].join(); if (ring.dataset.at === key) return; ring.dataset.at = key; Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: Math.min(h / 2, step.round ? 999 : 20) + 'px' });
  }
  const has = (l, n) => l.some(q => q instanceof Element && q.contains(n)), free = n => n.closest('.chess-asks, [data-tour-close]') || step && (step.until || step.tap) && has(things(step.look), n) || step && step.free && has(things(step.free), n) || step && step.hand && o.help && n.closest(o.help);
  // What is not its turn yet is asleep
  function dim() { for (const n of o.root.querySelectorAll('button')) { const off = N.on && !free(n) && !(step && has(things(step.look), n)); if (n.hasAttribute('data-off') !== off) n.toggleAttribute('data-off', off); } }

  /* ---------- Going on ---------- */

  function speak(text) { shown = text; aside = 0; N.mine = true; try { o.say(text || '', text && !step.until && !step.tap ? [[step.next || TOURS.next, next, true]] : null, step.mood); } finally { N.mine = false; } focus = 0.06; }
  N.aside = (text, asks, mood) => { if (!N.on || !text) return; N.mine = true; try { o.say(text, asks || null, mood); } finally { N.mine = false; } aside = asks ? 60 : 3 + text.length / 16; };
  function begin(i) {
    const l = all[ch]; while (l[i] && l[i].when && !val(l[i].when)) i++; if (!l[i]) { if (ch + 1 < all.length) { chapter(ch + 1); return; } over(); return; } at = i; step = l[i]; t = met = 0; tapped = false; if (step.go) step.go(K); if (!N.on || step !== l[i]) return; const e = things(step.look)[0]; if (e instanceof Element) { const box = e.closest('.chess-body, .shop-list, .chess-index'); if (box && box !== e) e.scrollIntoView({ block: 'nearest' }); }
    speak(val(step.say)); place(); dim(); const total = all.reduce((s, q) => s + q.length, 0), done = all.slice(0, ch).reduce((s, q) => s + q.length, 0) + at; line.style.setProperty('--p', (done / total).toFixed(3));
  }
  function next() { if (N.on) begin(at + 1); }
  function chapter(i) { ch = i; if (!again) { bag().at = i; o.keep(); } begin(0); }
  function over() { const w = again; N.stop(); bag().done = 1; o.keep(); o.done(w); }
  N.start = function (i, once_more) { again = !!once_more; if (!ring) { ring = make('div', 'tour-ring', o.root); ring.setAttribute('aria-hidden', 'true'); line = make('i', 'tour-line'); line.setAttribute('aria-hidden', 'true'); } o.card.querySelector('.chess-top').after(line); o.root.append(ring); o.card.querySelector('.chess-top > .round:last-of-type').dataset.tourClose = ''; all = D.chapters(K); N.on = true; o.root.classList.add('touring'); chapter(i || 0); };
  N.stop = function () { if (!N.on) return; N.on = false; step = null; ring.classList.remove('on'); line.remove(); o.root.classList.remove('touring'); dim(); };
  // The world was made anew (another size of the window): the same chapter from its beginning
  N.renew = () => { if (N.on) chapter(ch); }; N.to = chapter;
  Object.defineProperty(N, 'hold', { get: () => N.on && !!step && !!step.hold }); Object.defineProperty(N, 'step', { get: () => ({ ch, at, step, shown }) });
  N.tick = function (dt) {
    if (!N.on || !step) return; t += dt; if (step.tick) step.tick(K, dt); if (!N.on || !step) return; if (step.need && !val(step.need)) { const j = all[ch].findIndex(q => q.id === step.or); begin(Math.max(0, j)); return; }
    if (step.tap ? tapped : step.until && val(step.until)) { met += dt; if (met >= (step.rest || 0)) { next(); return; } }
    if (aside > 0) { if ((aside -= dt) <= 0) speak(shown); } if (aside <= 0) { const text = val(step.say); if (text !== shown) speak(text); }
    if (!o.keys && focus > 0 && (focus -= dt) <= 0) { const b = o.root.querySelector('.chess-asks:not([hidden]) .main'), e = [...(step.until || step.tap ? things(step.look) : []), ...(step.free ? things(step.free) : [])].find(n => n instanceof Element && n.matches('button')); if (b) b.focus({ preventScroll: true }); else if (e) e.focus({ preventScroll: true }); else if (step.hand && o.table && !o.table().hidden) o.table().focus({ preventScroll: true }); }
    place(); if ((slow -= dt) <= 0) { slow = 0.15; dim(); }
  };

  /* ---------- Everything else waits ---------- */

  function nudge() { if (!ring) return; for (const n of [ring, o.root.querySelector('.chess-say')]) { n.classList.remove('fresh'); void n.offsetWidth; n.classList.add('fresh'); } }
  // Is this touch for the game, and not its turn? Music, sound and whatever else lies outside is hers
  function waits(e) { const n = e.target; if (!N.on || !(n instanceof Element)) return false; const mine = o.root.contains(n), ground = o.surface(n); if (!mine && !ground || free(n)) return false; return !(ground && step && step.hand && (step.hand === true || step.hand(e, K))); }
  addEventListener('pointerdown', e => { if (e.button || !waits(e)) return; e.preventDefault(); e.stopImmediatePropagation(); nudge(); }, true);
  addEventListener('click', e => { if (!N.on) return; if (waits(e) && e.target.closest('button, input')) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (step && step.tap && e.target instanceof Element && has(things(step.look), e.target)) tapped = true; }, true);
  // keys: the game has the keyboard for itself (the runner), then it also presses Enter
  if (!o.keys) addEventListener('keydown', e => {
    if (!N.on || e.key === 'Tab' || e.key === 'Escape' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const n = document.activeElement, inside = o.root.contains(n) || n === document.body; if (!inside) return; const press = e.key === 'Enter' || e.key === ' '; if (press && !e.repeat && step && step.key) { e.preventDefault(); e.stopImmediatePropagation(); step.key(K); return; } if (n.matches('button') ? press && free(n) : step && step.hand) return;
    if (!press && !/^Arrow|^Page|^Home|^End/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (press && !e.repeat) { const b = o.root.querySelector('.chess-asks:not([hidden]) .main'); if (b) b.click(); else nudge(); }
  }, true);

  /* ---------- The first page and the last one ---------- */

  function list(body, done, now) { const l = make('ol', 'cook-todo tour-plan', body); D.names.forEach((x, i) => { const li = make('li', i < done ? 'done' : i === now ? 'now' : '', l); make('span', '', li, x); }); return l; }
  N.plan = body => { body.replaceChildren(); list(body, ch, ch); };
  N.front = function (body, picture, go, played) { const from = N.begun; body.classList.add('tour-page'); if (picture) picture(make('div', 'tour-art', body)); make('p', '', body, from ? TOURS.back : D.about); list(body, from, from); const b = make('button', 'chess-big main', body); b.type = 'button'; make('b', '', b, from ? TOURS.go2 : TOURS.go); make('span', '', b, from ? D.names[from] : D.sub); b.addEventListener('click', () => go(from)); if (played) { const k = make('button', 'tour-again', body, TOURS.know); k.type = 'button'; k.addEventListener('click', () => { N.known(); played(); }); } b.focus({ preventScroll: true }); };
  N.last = function (body, picture, go) { body.classList.add('tour-page'); if (picture) picture(make('div', 'tour-art', body)); make('p', '', body, D.end.about); list(body, D.names.length, -1); const b = make('button', 'chess-big main', body); b.type = 'button'; make('b', '', b, D.end.go); make('span', '', b, D.end.sub); b.addEventListener('click', go); b.focus({ preventScroll: true }); };
  // Down in the card, for whoever wants to see it once more
  N.link = (body, go) => { const b = make('button', 'tour-again', body, TOURS.again); b.type = 'button'; b.addEventListener('click', go); return b; };
  N.words = D; return N;
};
