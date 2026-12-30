/* ========================================
   UI / MEMORY JAR
   A jar on the mantelpiece that fills by itself: one paper star for everything that happened for
   the first time. She takes a star out through its neck and reads what he wrote inside.
   The words: js/data/firsts.js. Here is how each of them is noticed.

     WOL.Firsts.extra(S)     the jar in the living room, for furnish() in js/themes/cabin.js
     WOL.Firsts.open()       the jar from near by
     WOL.Firsts.all()        the stars in it, in the order in which they fell: [{ id, d, cosa }]
     WOL.Firsts.when(id, fn) fn(): false, or { cosa, d } once it has happened. New activities add theirs

   Kept in GameState.bag('frasco'): { v: 1, has: { id: { d: '2026-01-02', c: 'Arepas' } }, seen: { id: 1 } }.
   Nothing is asked of her, nothing is paid, and nothing ever falls out of it again.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, lerp, glyph, Color } = WOL, A = WOL.ItemArt, { tone, grad, box, flat, ball, oval, shape, line, heart } = A.brush, TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const N = WOL.Firsts = {}, tests = {}, LIST = FIRSTS.list, of = id => LIST.find(q => q.id === id), day = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  const DYE = { rosa: ['#c24a74', '#f58cb0', '#ffd0de'], oro: ['#b87a24', '#f6c04c', '#ffeab0'], azul: ['#3f6aa8', '#7fb4ea', '#d2ecff'], verde: ['#4c8a4a', '#8fce7c', '#dcf6c8'], lila: ['#7a56a8', '#b894e8', '#eadcff'], rojo: ['#a82840', '#ee5a68', '#ffc0b8'] };

  /* ---------- What happened ---------- */

  N.when = (id, fn) => { tests[id] = fn; };
  const bag = () => { const b = GameState.bag('frasco'), plain = v => !!v && typeof v === 'object' && !Array.isArray(v); b.v = 1; for (const k of ['has', 'seen']) if (!plain(b[k])) b[k] = {}; return b; };
  const story = id => () => WOL.Story && !WOL.Story.pretend && WOL.Story.was(id) ? {} : false, some = o => !!o && Object.keys(o).length > 0;
  // The oldest one of { id: '2026-01-02' }, or simply the first that is there
  const oldest = (days, n) => { const l = Object.keys(n || {}).filter(k => n[k]); return l.sort((a, b) => String(days && days[a] || '9').localeCompare(String(days && days[b] || '9')))[0]; };
  N.when('cielo', () => GameState.total('weather') > 0 && {}); N.when('notita', () => GameState.total('notes') > 0 && {});
  N.when('casa', () => typeof Cabin !== 'undefined' && Cabin.inside && Cabin.mine && {});
  for (const k of ['cat', 'dog', 'pup', 'luna', 'saga']) N.when(k, () => WOL.Pack.has(k) && {});
  N.when('plato', () => { const m = GameState.bag('kitchen').made; if (!some(m) || typeof RECIPES === 'undefined') return false; const id = oldest(Object.fromEntries(Object.keys(m).map(k => [k, m[k] && m[k].d])), m), r = RECIPES.find(q => q.id === id); return r ? { cosa: r.name, d: m[id].d } : false; });
  const games = () => { const g = GameState.bag('chess').games; return Array.isArray(g) ? g.filter(q => q && q.day) : []; };
  N.when('jaque', () => { const l = games(); return l.length ? { d: l[l.length - 1].day } : false; }); N.when('mate', () => { const l = games().filter(q => q.r === 'win'); return l.length ? { d: l[l.length - 1].day } : false; });
  const fish = cold => () => { const F = WOL.Fishing, d = GameState.bag('fish'); if (!F || !some(d.n)) return false; const id = oldest(d.d, Object.fromEntries(Object.keys(d.n).filter(k => { const p = F.kind(k); return p && !p.thing && !!p.cold === cold; }).map(k => [k, 1]))); return id ? { cosa: F.kind(id).name, d: d.d && d.d[id] } : false; };
  N.when('pez', fish(false)); N.when('hielo', fish(true));
  N.when('cosecha', () => { const d = GameState.bag('garden'); if (!some(d.n) || typeof GARDEN === 'undefined') return false; const id = oldest(d.d, d.n), p = GARDEN.plants.find(q => q.id === id); return p ? { cosa: p.name, d: d.d && d.d[id] } : false; });
  const made = name => () => { const l = GameState.bag(name).list; return Array.isArray(l) && l.length ? { d: l[0].d } : false; }; N.when('libro', made('books')); N.when('cuadro', () => { const l = GameState.bag('art').list, q = Array.isArray(l) && l.find(p => p && p.p); return q ? { d: q.d } : false; });
  N.when('barro', () => { const l = GameState.bag('barro').list, p = Array.isArray(l) && l.find(q => q && q.ok && q.k), q = p && typeof BARRO !== 'undefined' && BARRO.things.find(t => t.id === p.k); return q ? { cosa: q.name, d: p.d } : false; });
  N.when('parques', () => { const b = GameState.bag('parques').firsts, d = some(b) && Object.values(b).filter(v => typeof v === 'string').sort()[0]; return d ? { d } : false; });
  N.when('lluvia', () => some(GameState.bag('lluvia').best) && {});
  N.when('carrera', () => GameState.runner.runs > 0 && {}); N.when('foto', () => GameState.total('photos') > 0 && {}); N.when('diez', () => GameState.total('days') >= 10 && {});
  for (const id of ['sol', 'cine', 'spa', 'sauna', 'arbol', 'verano']) N.when(id, story(id));

  N.all = () => { const b = bag(); return Object.keys(b.has).filter(of).map(id => ({ id, d: b.has[id].d || '', cosa: b.has[id].c || '' })).sort((x, y) => x.d.localeCompare(y.d)); };
  function look() {
    const b = bag(); let n = 0;
    for (const q of LIST) { if (b.has[q.id] || !tests[q.id]) continue; let r = null; try { r = tests[q.id](); } catch (e) { r = null; } if (r) { b.has[q.id] = { d: r.d || day() }; if (r.cosa) b.has[q.id].c = r.cosa; n++; } }
    if (n) { GameState.keepBag('frasco'); if (room()) room().renew && room().renew(); shine = 6; } return n;
  }
  const names = (s, cosa) => s.trim().replace(/\{(\w+)\}/g, (all, k) => k === 'cosa' ? cosa : CHARACTERS[k] ? CHARACTERS[k].name : all), MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], date = d => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ''); return m ? +m[3] + ' de ' + MONTHS[m[2] - 1] + ' de ' + m[1] : ''; };

  /* ---------- On the mantelpiece ---------- */

  const HOME = 'nieve/sala', room = () => typeof Cabin !== 'undefined' && Cabin.inside && Weather.scene && Weather.scene.S.cabin || null; let shine = 0;
  function star(c, x, y, r, an, d) { c.save(); c.translate(x, y); c.rotate(an); const p = k => Array.from({ length: 10 }, (_, i) => { const q = i / 10 * TAU - Math.PI / 2, l = (i & 1 ? r * 0.62 : r) * k; return [Math.cos(q) * l, Math.sin(q) * l]; }); shape(c, d[0], ...p(1.08)); shape(c, d[1], ...p(0.92)); shape(c, d[2], ...p(0.92).slice(8), ...p(0.92).slice(0, 2), [0, 0]); c.restore(); }
  A.part('memory-jar', { id: 'memory-jar', tags: [], category: 'decor', name: '', on: ['shelf'], use: 'frasco', w: 34, h: 46, fps: 4, light: { x: 17, y: 28, color: '#ffd9a0', reach: 60, power: 0.3, flicker: 0.05 } }, (c, w, h, o) => {
    const t = o.t || 0, l = N.all(), fill = Math.min(1, l.length / 20); oval(c, w / 2, h - 2, 15, 2.4, 'rgba(20,8,14,.5)'); flat(c, 3, 12, w - 6, h - 14, 'rgba(206,232,238,.62)', 7); flat(c, 4.4, 13.4, w - 8.8, h - 16.8, 'rgba(66,84,104,.55)', 6);
    for (let i = 0; i < Math.ceil(fill * 11); i++) { const r = Math.floor(i / 3), q = of(l[(i * 7) % l.length].id); star(c, 9.5 + (i % 3) * 7.4 + (r & 1) * 1.6, h - 7.5 - r * 6.6, 4.6, i * 1.3, DYE[q.color]); }
    flat(c, 6, 15, 2.6, h - 22, 'rgba(255,255,255,.66)', 1); flat(c, w - 8, 17, 1.6, h - 28, 'rgba(255,255,255,.34)', 1); flat(c, 6, 8, w - 12, 5, 'rgba(206,232,238,.8)', 2); box(c, 8, 1, w - 16, 8, 2, '#b98350', 1.1); flat(c, 9, 2, w - 18, 2, '#dcae78'); flat(c, 5, 12, w - 10, 2.6, '#d8486f'); heart(c, w / 2, 14.4, 6.4, '#ee6a8c');
    if (Math.sin(t * 1.7) > 0.86) for (const [x, y] of [[w - 6, 10], [w - 6, 6]]) flat(c, x, y, 1.2, 3, '#fffbe8');
  });
  const SPOTS = [72, -78, 46, -52, 88, 20, -20];
  N.extra = function (S) {
    if (S.tiny || !S.cabin && !WOL.CabinRoom) return []; const at = WOL.Moments.kit().room; if (at !== HOME || !N.all().length) return [];
    const near = S.entries.filter(e => e.host === 'mantel').map(e => [e.x, (Catalog.get ? Catalog.get(e.id) : null)]), x = SPOTS.find(x => near.every(([q, it]) => Math.abs(q - x) > 20 + (it ? it.w / 2 : 16))); return [{ id: 'memory-jar', key: 'memory-jar', surface: 'back', layer: 'on', host: 'mantel', x: x === undefined ? SPOTS[0] : x, y: 0 }];
  };
  let wait = 3;
  Weather.overlays.push({ update(S) { if ((wait -= S.dt) > 0) return; wait = 2.5; if (!document.body.classList.contains('booting')) look(); } });

  /* ---------- From near by ---------- */

  // The glass, in its own measure: 0, 0 is the middle of its floor, y goes up
  const IN = 25, TALL = 58, NECK = 17, TOP = 74, R = 5.5;
  let el = null, L = null, S = null, G = null, stars = [], held = null, out = null, arts = null, cx = 0.6, mouse = { x: 0, y: 0, vx: 0, vy: 0, on: false }, t = 0, puffs = [], queue = [], down = null;
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; if (parent) parent.append(n); return n; }, sound = (n, x, power) => { if (S) S.sound(n, { x: clamp((G ? G.x + (x || 0) * G.u : 0) / S.cols || 0.5, 0, 1), power }); };
  function button(cls, parent, text, fn) { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function build(root) {
    el = { root }; el.card = make('aside', 'chess-card jar-card', root); const top = make('header', 'chess-top', el.card); el.title = make('h2', '', top, FIRSTS.title); const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Cerrar'); x.title = 'Cerrar'; x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    const body = make('div', 'chess-body', el.card); el.count = make('p', 'jar-count', body); el.count.setAttribute('role', 'status'); el.how = make('p', 'jar-how', body, FIRSTS.how); el.lucky = button('pill main', body, FIRSTS.lucky, () => lucky()); Shell.pane({ el: el.card, name: 'frasco', radius: 26, alpha: () => Shell.value('stage') }, [-0.05, -0.08, -0.05], 0.2); L = WOL.makeLetter(root);
    const free = e => Stage.on && Stage.name === 'frasco' && !(e.target.closest && e.target.closest('button, a, .chess-card, .letter, .music-panel'));
    addEventListener('pointerdown', e => { if (!free(e) || e.button || !G || L.on) return; const p = at(e), s = pick(p); down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (s) { e.preventDefault(); held = { s, dx: s.x - p.x, dy: s.y - p.y, far: 0 }; s.free = false; sound('page', s.x, 0.4); root.classList.add('grab'); } });
    addEventListener('pointermove', e => { if (!Stage.on || Stage.name !== 'frasco' || !G) return; const p = at(e); mouse.vx = p.x - mouse.x; mouse.vy = p.y - mouse.y; mouse.x = p.x; mouse.y = p.y; mouse.on = true; if (held) held.far = Math.max(held.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); else stir(p); root.classList.toggle('can', !held && !L.on && free(e) && !!pick(p)); });
    for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { if (!held) return; const q = held; held = null; root.classList.remove('grab'); if (k === 'pointerup' && (q.s.y > TOP - 6 || q.far < 6 && performance.now() - down.t < 420)) take(q.s); else { q.s.free = true; q.s.vx = clamp(mouse.vx * 14, -60, 60); q.s.vy = 0; } });
  }
  const at = e => { const Q = Weather.renderer; return { x: (e.clientX / innerWidth * Q.cols - G.x) / G.u, y: (G.y - e.clientY / innerHeight * Q.rows * S.aspect) / G.u }; };
  const pick = p => { let best = null, d = R * 1.5; for (const s of stars) { const q = Math.hypot(s.x - p.x, s.y - p.y); if (s.in && q < d) { d = q; best = s; } } return best; };
  // The mouse goes through them like a finger through marbles
  function stir(p) { if (L.on || Math.abs(p.x) > IN || p.y < 0 || p.y > TALL) return; for (const s of stars) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (s.in && d < 12) { const k = (1 - d / 12) * 9; s.vx = clamp(s.vx + mouse.vx * k, -90, 90); s.vy = clamp(s.vy + mouse.vy * k + Math.hypot(mouse.vx, mouse.vy) * k * 0.4, -90, 110); s.sleep = 0; } } if (Math.hypot(mouse.vx, mouse.vy) > 2.4 && t - (stir.at || 0) > 0.16) { stir.at = t; if (stars.some(s => s.in && Math.hypot(s.x - p.x, s.y - p.y) < 12)) sound('k-pinch', p.x, 0.5); } }

  function open() {
    if (Stage.on) return false; look(); return Stage.open('frasco', { build, open() {
      S = Weather.scene.S; const b = bag(), all = N.all(), fresh = all.filter(q => !b.seen[q.id]); G = null; held = out = null; puffs = []; queue = []; t = 0; cx = 0.6;
      stars = all.map((q, i) => { const isNew = !b.seen[q.id], r = Math.floor(i / 4); return Object.assign({ x: -18 + (i % 4) * 12 + (r & 1 ? 3 : -2), y: 6 + r * 9.4, vx: 0, vy: 0, an: i * 1.3, w: 0, r: R, in: !isNew, free: true, wait: 0 }, q, { q: of(q.id) }); });
      let i = 0; for (const s of stars) if (!s.in) { s.x = ((i % 3) - 1) * 5; s.y = TOP + 34; s.wait = 0.9 + i++ * 0.42; b.seen[s.id] = 1; } if (fresh.length) GameState.keepBag('frasco');
      for (let k = 0; k < 90; k++) step(1 / 40, true); say(fresh.length); }, close() { L.hide(); held = out = null; stars = []; if (room() && room().renew) room().renew(); }, draw, update, size, key: e => L.on && e.key === 'Escape' ? (back(), true) : false });
  }
  N.open = open;
  function say(fresh) { const n = stars.length; el.count.textContent = !n ? FIRSTS.empty : (n === 1 ? FIRSTS.one : FIRSTS.many.replace('{n}', n)) + (fresh ? ' ' + (fresh === 1 ? FIRSTS.fresh : FIRSTS.freshMany.replace('{n}', fresh)) : ''); el.how.hidden = el.lucky.hidden = !n; }
  function lucky() { if (out || L.on) return; const l = stars.filter(s => s.in && s !== lucky.last); const s = l.length ? l[Math.random() * l.length | 0] : stars.find(q => q.in); if (s) take(s); }
  // Up through the neck, over to the light, and it unfolds
  function take(s) { if (out) return; lucky.last = s; s.free = false; out = { s, t: 0, x: s.x, y: s.y, open: false }; el.card.inert = true; sound('twinkle', s.x); }
  function back() { if (!out) return; const s = out.s; L.hide(); out = null; el.card.inert = false; Object.assign(s, { x: 0, y: TOP + 30, vx: 0, vy: 0, in: false, free: true, wait: 0.15, r: R }); el.lucky.focus({ preventScroll: true }); }
  function note(s) { L.show({ lines: [names(s.q.name, s.cosa), names(s.q.text, s.cosa), date(s.d)].filter(Boolean), asks: [[FIRSTS.back, back, true]].concat(stars.length > 1 ? [[FIRSTS.more, () => { back(); queue.push(0.7); }]] : []), place: () => { const w = innerWidth, wide = w >= 900, W = Math.min(560, wide ? w * 0.36 : w - 28), h = Math.min(420, innerHeight - 80); return { x: wide ? w * 0.6 : (w - W) / 2, y: (innerHeight - h) / 2, w: W, h }; } }); }
  function size(w) { const wide = w >= 900, card = wide ? Math.max(292, Math.min(350, w * 0.235)) : w - 24, left = wide ? Math.max(18, Math.min(66, w * 0.034)) : 12; el.root.classList.toggle('narrow', !wide); el.card.style.width = card + 'px'; el.card.style.left = left + 'px'; arts = null; G = null; L.size(); }

  /* ---------- How they lie ---------- */

  const wall = y => y > TALL ? lerp(IN, NECK, clamp((y - TALL) / 6, 0, 1)) : IN;
  function step(dt, quiet) {
    for (const s of stars) {
      if (s.wait > 0) { if (!quiet) s.wait -= dt; continue; } if (!s.free) { s.vx = s.vy = 0; continue; }
      s.vy -= 150 * dt; s.vx *= 1 - 1.6 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.w = lerp(s.w, -s.vx * 0.07, Math.min(1, dt * 6)); s.an += s.w * dt * 3; if (!s.in && s.y < TALL) s.in = true;
      if (s.y < R) { if (s.vy < -26 && !quiet) sound('k-pinch', s.x, 0.6); s.y = R; s.vy = Math.abs(s.vy) * 0.28; s.vx *= 0.82; } const m = wall(s.y) - R - 1.6; if (Math.abs(s.x) > m && s.y < TOP) { s.x = Math.sign(s.x) * m; s.vx *= -0.35; }
    }
    for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
      const a = stars[i], b = stars[j]; if (a.wait > 0 || b.wait > 0) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, over = R * 1.86 - d; if (over <= 0) continue; const nx = dx / d, ny = dy / d, fa = a.free ? 1 : 0, fb = b.free ? 1 : 0, n = fa + fb; if (!n) continue;
      a.x -= nx * over * fa / n; a.y -= ny * over * fa / n; b.x += nx * over * fb / n; b.y += ny * over * fb / n; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const k = -v * 0.62; if (fa) { a.vx -= nx * k; a.vy -= ny * k; } if (fb) { b.vx += nx * k; b.vy += ny * k; } }
    }
    for (const s of stars) if (s.free && s.in) { s.y = Math.max(R, s.y); const m = wall(s.y) - R - 1.6; s.x = clamp(s.x, -m, m); if (Math.hypot(s.vx, s.vy) < 3.4) { s.vx *= 0.8; s.vy *= 0.8; s.w *= 0.8; } }
  }
  function update(dt) {
    t += dt; if (!G) return; if (held) { const s = held.s, x = mouse.x + held.dx, y = mouse.y + held.dy, ox = s.x; s.y = clamp(lerp(s.y, y, Math.min(1, dt * 30)), R, TOP + 40); const m = s.y < TOP + 2 ? wall(s.y) - R : 1e3; s.x = lerp(s.x, clamp(x, -m, m), Math.min(1, dt * 30)); s.an += (s.x - ox) * 0.05; if (s.y > TOP + 6) { const q = held.s; held = null; el.root.classList.remove('grab'); take(q); } }
    for (let i = 0; i < 3; i++) step(Math.min(0.05, dt) / 3);
    for (let i = queue.length - 1; i >= 0; i--) if ((queue[i] -= dt) <= 0) { queue.splice(i, 1); lucky(); }
    if (out) {
      const s = out.s, wide = innerWidth >= 900; out.t += dt; const k = out.y > TOP ? 1 : clamp(out.t / 0.62, 0, 1), e = k * k * (3 - 2 * k), u = clamp((out.t - (out.y > TOP ? 0 : 0.62)) / 0.7, 0, 1), g = u * u * (3 - 2 * u), tx = wide ? 66 : 0, ty = TOP - 8; if (k < 1) { s.x = lerp(out.x, 0, Math.min(1, e * 1.6)); s.y = lerp(out.y, TOP + 8, e); } else { const y0 = Math.max(out.y, TOP + 8), x0 = out.y > TOP ? out.x : 0; s.x = lerp(x0, tx, g); s.y = lerp(y0, ty, g) + Math.sin(g * Math.PI) * 12; } s.an += dt * 2.6; s.r = R * (1 + 0.5 * g);
      if (Math.random() < dt * 26) puffs.push({ x: s.x + (Math.random() - 0.5) * 6, y: s.y - 2, vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 8, t: 0, life: 0.8 + Math.random() * 0.8 });
      if (u >= 1 && !out.open) { out.open = true; sound('note', s.x); for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 10 + Math.random() * 26; puffs.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.7 + Math.random() * 0.8 }); } note(s); }
    }
    for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 12 * dt; } puffs = puffs.filter(p => p.t < p.life);
    const want = innerWidth < 900 ? 0.5 : out ? 0.44 : 0.62; cx = calm.matches ? want : lerp(cx, want, 1 - Math.exp(-dt * 3.4));
  }

  /* ---------- The picture ---------- */

  const TW = [glyph('✦'), glyph('✧'), glyph('·'), glyph('*')], LOOK = { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 }, SOFT = { ramp: 'standard', fill: 0.96, ink: 1.1, grain: 0.05 }, STEPS = 10;
  function pictures(u, a) {
    const P = (w, h, draw, o) => S.paint(Math.ceil(w * u), Math.ceil(h * u / a), c => { c.scale(u, u); c.lineCap = c.lineJoin = 'round'; draw(c); }, o || LOOK), W = 76, H = 104, X = W / 2, Y = H - 6, y = v => Y - v;
    const glass = (c, g) => { const m = IN + 3 - g; c.beginPath(); c.moveTo(X - NECK - 2 + g, y(TOP)); c.lineTo(X - NECK - 2 + g, y(TALL + 7)); c.quadraticCurveTo(X - m, y(TALL + 4), X - m, y(TALL - 8)); c.lineTo(X - m, y(6)); c.quadraticCurveTo(X - m, y(-3 + g), X - m + 9, y(-3 + g)); c.lineTo(X + m - 9, y(-3 + g)); c.quadraticCurveTo(X + m, y(-3 + g), X + m, y(6)); c.lineTo(X + m, y(TALL - 8)); c.quadraticCurveTo(X + m, y(TALL + 4), X + NECK + 2 - g, y(TALL + 7)); c.lineTo(X + NECK + 2 - g, y(TOP)); c.closePath(); };
    arts = { u, W, H, X, Y, back: P(W, H, c => { glass(c, 0); const g = c.createLinearGradient(X - IN, 0, X + IN, 0); g.addColorStop(0, 'rgba(150,200,214,.5)'); g.addColorStop(0.2, 'rgba(66,84,104,.34)'); g.addColorStop(0.8, 'rgba(50,62,88,.36)'); g.addColorStop(1, 'rgba(120,168,190,.5)'); c.fillStyle = g; c.fill(); c.fillStyle = 'rgba(190,226,232,.4)'; c.beginPath(); c.ellipse(X, y(TOP), NECK + 2, 3.4, 0, 0, TAU); c.fill(); }, SOFT),
      front: P(W, H, c => {
        glass(c, 0); c.strokeStyle = 'rgba(206,238,244,.8)'; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X - IN + 3, y(TALL - 10)); c.lineTo(X - IN + 3, y(24)); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(X - IN + 3, y(18)); c.lineTo(X - IN + 3, y(13)); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(X + IN - 2, y(TALL - 16)); c.lineTo(X + IN - 2, y(10)); c.stroke();
        c.fillStyle = 'rgba(214,242,246,.32)'; c.fillRect(X - IN + 4, y(0.6), IN * 2 - 8, 3); c.strokeStyle = 'rgba(232,250,252,.95)'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(X, y(TOP), NECK + 3, 3.6, 0, 0, Math.PI); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.ellipse(X, y(TOP), NECK + 3, 3.6, 0, Math.PI, TAU); c.stroke();
        // A ribbon round its neck, with his heart on it
        const V = y(TALL + 9); for (const [w, k] of [[5.4, '#8c2440'], [4, '#d8486f'], [1.4, '#ff9ab4']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(X - NECK - 1.6, V - 1); c.quadraticCurveTo(X, V + 4.4, X + NECK + 1.6, V - 1); c.stroke(); } for (const s of [-1, 1]) { c.fillStyle = '#b8325a'; c.beginPath(); c.moveTo(X, V + 3); c.lineTo(X + s * 7, V + 18); c.lineTo(X + s * 3.4, V + 16); c.lineTo(X + s * 1.4, V + 5); c.fill(); c.fillStyle = '#e8688c'; c.beginPath(); c.ellipse(X + s * 6.4, V + 0.6, 6, 3.6, s * -0.4, 0, TAU); c.fill(); c.fillStyle = '#ffb4c8'; c.beginPath(); c.ellipse(X + s * 6.4, V - 0.6, 3, 1.4, s * -0.4, 0, TAU); c.fill(); }
        heart(c, X, V + 2.4, 8.4, '#8c2440'); heart(c, X, V + 2, 6.6, '#ff6f92');
      }),
      cork: P(46, 22, c => { oval(c, 23, 19, 20, 2.6, 'rgba(20,8,10,.5)'); c.fillStyle = grad(c, 0, 4, 0, 20, '#d8a870', '#b07c48', '#7a4c2a'); c.beginPath(); c.moveTo(4, 7); c.lineTo(7, 17); c.quadraticCurveTo(23, 22, 39, 17); c.lineTo(42, 7); c.fill(); oval(c, 23, 7, 19, 4.6, '#8a5a34'); oval(c, 23, 6.4, 18, 4, '#e6bc88'); for (let i = 0; i < 16; i++) oval(c, 8 + WOL.Noise.hash2(i, 3) * 30, 4 + WOL.Noise.hash2(i, 8) * 12, 1, 0.7, '#8f6238'); }),
      stars: {} };
  }
  function starArt(color, an, r) { const q = ((Math.round(an / (TAU / 5) * STEPS) % STEPS) + STEPS) % STEPS, z = r > R * 1.2 ? 1.5 : 1, k = color + q + z; return arts.stars[k] || (arts.stars[k] = S.paint(Math.ceil(16 * z * arts.u), Math.ceil(16 * z * arts.u / S.aspect), c => { c.scale(arts.u * z, arts.u * z); star(c, 8, 8, 6.6, q / STEPS * TAU / 5, DYE[color]); }, LOOK)); }
  const glow = (fb, x, y, r, c, k) => { const a = S.aspect; for (let j = Math.max(0, Math.floor((y - r) / a)); j <= Math.min(fb.rows - 1, (y + r) / a); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(fb.cols - 1, x + r); i++) { const d = Math.hypot(i + 0.5 - x, (j + 0.5) * a - y) / r; if (d < 1) fb.light(j * fb.cols + i, c[0], c[1], c[2], (1 - d) * (1 - d) * k); } };
  const WOOD = ['#2c1410', '#5a2e1c', '#8a4c2c', '#b87444'].map(Color.hex), GRAIN = Array.from('-=~_').map(glyph), WARM = [1, 0.78, 0.48];
  function draw(fb, S2, dt) {
    S = S2; const a = S.aspect, W = fb.cols, H = fb.rows * a, u = Math.min(W / 210, H / 116); if (!arts || arts.u !== u) pictures(u, a); const edge = Math.round(H * 0.83 / a), n2 = WOL.Noise.noise2, x0 = W * cx, y0 = (edge + 3) * a + 5 * u; G = { x: x0, y: y0, u };
    // The mantelpiece: her side of it, and its front
    for (let r = edge; r < fb.rows; r++) for (let c = 0; c < W; c++) { const i = r * W + c, v = (r - edge) * a / u, top = v < 15, g = n2(c * 0.03 / u * 2, r * 0.9 + 4) * 0.6 + n2(c * 0.11, r * 2.1) * 0.4, far = Math.abs(c - x0) / (W * 0.5), l = clamp((top ? 0.62 + v * 0.014 : v < 17.5 ? 0.96 : 0.36 - (v - 17) * 0.008) + (g - 0.5) * 0.36 - far * far * 0.24, 0.04, 1) * 2.999, k = Math.floor(l), f = l - k, p = WOOD[k], q = WOOD[Math.min(3, k + 1)]; const R0 = lerp(p[0], q[0], f), G0 = lerp(p[1], q[1], f), B0 = lerp(p[2], q[2], f); fb.halves(i, R0, G0, B0, 1, R0, G0, B0, 1); fb.gl[i] = 0; fb.ia[i] = 0; fb.ink(i, GRAIN[(c * 3 + r * 5) % 4], R0 * 1.3, G0 * 1.28, B0 * 1.2, 0.34 + g * 0.3); }
    const many = clamp(stars.length / 14, 0.15, 1); glow(fb, x0, y0 - 26 * u, 78 * u, WARM, 0.2 + 0.16 * many); const X = arts.X, Y = arts.Y, put = (s, x, y) => fb.blit(s, Math.round(x), Math.round(y / a));
    // What stands on the wood throws a shadow
    for (let r = Math.floor((y0 - 3 * u) / a); r < (y0 + 9 * u) / a; r++) for (let c = Math.floor(x0 - 42 * u); c < x0 + 42 * u; c++) { if (r < 0 || r >= fb.rows || c < 0 || c >= W) continue; const d = Math.hypot((c - x0) / (36 * u), ((r + 0.5) * a - y0 - 1.5 * u) / (5.4 * u)); if (d < 1) { const i = r * W + c; fb.back(i, 0.06, 0.02, 0.03, 0.6 * (1 - d * d)); fb.ia[i] *= 0.4 + 0.6 * d; } }
    put(arts.cork, x0 + 36 * u, y0 - 17 * u); put(arts.back, x0 - X * u, y0 - Y * u);
    const one = s => { if (s.wait > 0) return; const k = starArt(s.q.color, s.an, s.r); put(k, x0 + s.x * u - k.cols / 2, y0 - s.y * u - k.rows * a / 2); }; for (const s of stars) if (!(out && out.s === s) && !(held && held.s === s)) one(s);
    const near = !held && !out && mouse.on ? pick(mouse) : null, lit = held ? held.s : near; if (lit) { if (held) one(lit); glow(fb, x0 + lit.x * u, y0 - lit.y * u, 13 * u, [1, 0.94, 0.8], 0.5); }
    put(arts.front, x0 - X * u, y0 - Y * u); if (out && !out.open) { one(out.s); glow(fb, x0 + out.s.x * u, y0 - out.s.y * u, 24 * u, WARM, 0.6); }
    for (let i = 0; i < 9; i++) { const e = (t * 0.11 + i / 9) % 1, x = Math.floor(x0 + Math.sin(i * 2.4 + t * 0.5) * (12 + e * 8) * u), r = Math.floor((y0 - (12 + e * 86) * u) / a); if (stars.length && x >= 0 && x < W && r >= 0 && r < fb.rows) fb.ink(r * W + x, TW[i % 4], 1, 0.9, 0.66, 0.7 * Math.sin(e * Math.PI), 0.7); }
    for (const p of puffs) { const x = Math.floor(x0 + p.x * u), r = Math.floor((y0 - p.y * u) / a); if (x >= 0 && x < W && r >= 0 && r < fb.rows) fb.ink(r * W + x, TW[(p.life * 20 | 0) % 4], 1, 0.86, 0.62, 1 - p.t / p.life, 0.8); }
    // The way out, the first time: a few dots that go up through the neck
    if (stars.length && !out && !held && !lucky.last) for (let i = 0; i < 7; i++) { const e = (t * 0.35 + i / 7) % 1, r = Math.floor((y0 - (TALL * 0.7 + e * 44) * u) / a), x = Math.floor(x0); if (r >= 0 && r < fb.rows) fb.ink(r * W + x, TW[2], 1, 0.97, 0.9, Math.sin(e * Math.PI), 0.6); }
    L.draw(fb, dt);
  }
})(window);
