/* ========================================
   UI / WISHES ("Buzón de deseos")
   A sheet of paper and a mailbox. js/data/wishes.js explains how a wish travels
   and how it comes back with "Tú lo pediste".

     Panels.open('wishes')                     the letter in the dock does this
     Panels.open('wishes', { text: '...' })    with a first line on the paper

   What is kept: GameState.bag('wishes') = { draft, kind, list: [{ code, text, kind, day, sent, seen }] }
   Nothing leaves this page before she presses "Echar al buzón". Without a connection
   the wish waits here, and she can send it another day.
   ======================================== */

const Wishes = (function () {
  const W = {}, HEART = '♥\uFE0E', TAU = Math.PI * 2, still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let el = null, mini = null, t = 0, since = 1, post = null, flag = 0, sending = null;

  /* ---------- What she wrote ---------- */

  const data = () => { const d = GameState.bag('wishes'); if (!Array.isArray(d.list)) d.list = []; d.list = d.list.filter(w => w && typeof w.text === 'string' && typeof w.code === 'string'); if (typeof d.draft !== 'string') d.draft = ''; return d; };
  const today = () => { const d = new Date(), z = n => ('0' + n).slice(-2); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  const keep = () => GameState.keepBag('wishes');
  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';           // none that look alike
  const code = () => { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += LETTERS[Math.random() * LETTERS.length | 0]; if (!data().list.some(w => w.code === c)) return c; } };
  const granted = w => WISHES.granted.find(g => g.code === w.code);
  const news = () => data().list.filter(w => granted(w) && !w.seen);
  W.news = () => news().length;

  async function send(w) {
    if (sending) return; sending = w; list(); buttons();
    let ok = false;
    try { const c = new AbortController(), late = setTimeout(() => c.abort(), 15000); const r = await fetch(WISHES.to, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ deseo: w.text, tipo: w.kind, codigo: w.code }), signal: c.signal }); clearTimeout(late); ok = r.ok; } catch (e) { ok = false; }
    sending = null; w.sent = ok ? 1 : 0; keep(); buttons(); list(); return ok;
  }
  async function drop() {
    const text = el.text.value.trim(), d = data(); if (!text || sending) { el.text.focus(); return; }
    const w = { code: code(), text: text.slice(0, WISHES.most), kind: d.kind || WISHES.kinds[0], day: today(), sent: 0 };
    d.list.unshift(w); d.draft = ''; keep(); el.text.value = ''; count();
    post = { t: 0 }; Weather.sound && Weather.sound('paper', { x: 0.35 }); say('Ahí va tu carta…');
    const ok = await send(w); say(ok ? 'Tu deseo ya va en camino. ' + HEART : 'Ahora no hay conexión, pero tu deseo está a salvo aquí. Mándalo cuando quieras.');
  }

  /* ---------- The page ---------- */

  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  function say(text) { if (el) el.said.textContent = text; }
  function count() { const n = el.text.value.length; el.count.textContent = n > WISHES.most * 0.8 ? (WISHES.most - n) + ' letras más' : ''; el.drop.disabled = !el.text.value.trim() || !!sending; }
  function buttons() { if (el) { el.drop.textContent = sending ? 'Enviando…' : 'Echar al buzón'; count(); } }
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], day = s => { const m = /^\d+-(\d+)-(\d+)$/.exec(s || ''); return m ? +m[2] + ' de ' + MONTHS[m[1] - 1] : ''; };

  function list() {
    if (!el || Panels.current !== 'wishes') return; const all = data().list, here = all.filter(granted), rest = all.filter(w => !granted(w));
    el.none.hidden = all.length > 0; el.list.replaceChildren(...here.concat(rest).map(w => {
      const g = granted(w), li = make('li', g ? 'wish here' : 'wish'), p = make('p', 'wish-text', w.text), foot = make('div', 'wish-foot');
      if (g) li.append(make('h4', '', 'Tú lo pediste, aquí está'));
      foot.append(make('span', '', [w.kind, day(w.day)].filter(Boolean).join(', ')));
      if (g) { if (g.where) li.append(p, make('p', 'hint', g.where)); else li.append(p); if (g.open) { const b = make('button', 'pill main', g.go || 'Verlo'); b.addEventListener('click', () => { if (Array.isArray(g.open)) { Panels.open(g.open[0], g.open[1]); return; } const door = Dock.button(g.open); Panels.close(); if (door) door.click(); }); foot.append(b); } }
      else {
        li.append(p); if (sending === w) foot.append(make('b', '', 'Enviando…')); else if (w.sent) foot.append(make('b', 'gone', 'Enviado')); else { const b = make('button', 'pill', 'Enviar'); b.addEventListener('click', async () => { post = { t: 0 }; const ok = await send(w); say(ok ? 'Ahora sí, ya va en camino. ' + HEART : 'Todavía no hay conexión. Aquí sigue guardado.'); }); foot.append(make('b', '', 'Guardado, sin enviar'), b); }
      }
      // A long one is shown in part, and whole when she wants it
      if (w.text.length > 260) { p.classList.add('short'); const b = make('button', 'wish-more', 'Leer todo'); b.addEventListener('click', () => { const s = p.classList.toggle('short'); b.textContent = s ? 'Leer todo' : 'Leer menos'; }); foot.prepend(b); }
      li.append(foot); return li;
    }));
  }

  function build(body) {
    body.innerHTML = '<div class="wish-write"><canvas class="wish-box" aria-hidden="true"></canvas><div class="wish-paper"><label class="hint" for="wishText">¿Qué te gustaría que tuviera nuestro mundito?</label>' +
      '<textarea id="wishText" maxlength="' + WISHES.most + '" placeholder="Escribe todo lo que quieras, chiquito o enorme…"></textarea><div class="tabs wish-kinds" role="radiogroup" aria-label="Qué es"></div>' +
      '<div class="wish-send"><p class="hint wish-said" role="status"></p><span class="wish-count"></span><button class="pill main" type="button">Echar al buzón</button></div></div></div>' +
      '<h3 class="wish-title">Tus deseos</h3><p class="hint wish-none">Todavía no hay ninguno. El primero que escribas se queda guardado aquí.</p><ul class="wish-list"></ul>';
    const $ = s => body.querySelector(s); el = { canvas: $('canvas'), text: $('textarea'), kinds: $('.wish-kinds'), said: $('.wish-said'), count: $('.wish-count'), drop: $('.wish-send .pill'), none: $('.wish-none'), list: $('.wish-list') };
    for (const k of WISHES.kinds) { const b = make('button', 'chip', k); b.setAttribute('role', 'radio'); b.addEventListener('click', () => { data().kind = k; keep(); chips(); }); el.kinds.append(b); }
    el.kinds.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], l = Array.from(el.kinds.children), i = l.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); const b = l[(i + d + l.length) % l.length]; b.click(); b.focus({ preventScroll: true }); } });
    el.text.addEventListener('input', () => { data().draft = el.text.value; keep(); count(); }); el.text.addEventListener('keydown', e => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });
    el.drop.addEventListener('click', drop); GameState.on('games', () => { if (Panels.current === 'wishes') { list(); } });
  }
  function chips() { const k = data().kind || WISHES.kinds[0]; for (const b of el.kinds.children) { const on = b.textContent === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } }

  /* ---------- The mailbox ----------
     Red, round on top, with a little snow. A letter goes in, and the flag comes up */

  const COLS = 34, ROWS = 22, clamp01 = v => Math.max(0, Math.min(1, v)), soft = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
  function picture() {
    if (!mini) { mini = new WOL.Mini(el.canvas, { cols: COLS, rows: ROWS }); el.canvas.style.width = el.canvas.style.height = ''; mini.paint_ = mini.S.painter(COLS, ROWS); }
    const H = ROWS * mini.S.aspect, k = H / 116, p = post ? post.t : 9, into = soft((p - 0.5) / 0.9), snap = p > 1.35 && p < 1.75 ? Math.sin((p - 1.35) / 0.4 * Math.PI) : 0, glow = post ? soft((p - 1.3) / 0.3) * (1 - soft((p - 2.2) / 1.6)) : 0;
    mini.clear(); mini.fb.blit(mini.paint_.paint(c => {
      c.save(); c.translate(COLS / 2, 0); c.scale(k, k); c.translate(0, 17 - snap * 1.5); c.lineCap = c.lineJoin = 'round';
      const g = (x0, x1, ...s) => { const q = c.createLinearGradient(x0, 0, x1, 0); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; }, box = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
      c.fillStyle = 'rgba(12,4,16,.35)'; c.beginPath(); c.ellipse(0, 95, 25, 3.6, 0, 0, TAU); c.fill();
      box(-4.5, 58, 9, 37, 2, g(-5, 5, '#a8744a', '#7d5032', '#553322')); box(-11, 90, 22, 5, 2.5, '#eef4ff');
      // The body, and the round door in front
      const red = g(-26, 26, '#f0627a', '#d83a58', '#9c2242'); c.fillStyle = red; c.beginPath(); c.moveTo(-26, 62); c.lineTo(-26, 34); c.arc(0, 34, 26, Math.PI, 0); c.lineTo(26, 62); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,220,220,.28)'; c.beginPath(); c.ellipse(-13, 27, 4, 12, 0.5, 0, TAU); c.fill(); box(-28, 59, 56, 6, 3, '#7e1a36');
      // Where the letter goes in
      box(-17, 32, 34, 5.5, 2.5, '#3a0c1c'); if (glow > 0.01) { box(-17, 32, 34, 5.5, 2.5, 'rgba(255,196,120,' + glow + ')'); }
      if (p < 1.5) { c.save(); c.beginPath(); c.rect(-40, -20, 80, 55); c.clip(); c.translate(0, -34 + 66 * into + (1 - soft(p / 0.5)) * -14); c.globalAlpha = soft(p / 0.3); box(-13, -1, 26, 18, 1.5, '#fff6ea'); c.strokeStyle = '#d8b9a0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-12, 0); c.lineTo(0, 9); c.lineTo(12, 0); c.stroke(); c.fillStyle = '#e2476a'; c.beginPath(); c.arc(-1.9, 8.6, 2.6, 0, TAU); c.arc(1.9, 8.6, 2.6, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-4.2, 9.6); c.lineTo(4.2, 9.6); c.lineTo(0, 14.4); c.fill(); c.restore(); }
      // A heart on the front
      c.fillStyle = '#ffe6dc'; c.beginPath(); c.arc(-3.7, 46, 4.4, 0, TAU); c.arc(3.7, 46, 4.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-7.7, 47.8); c.lineTo(7.7, 47.8); c.lineTo(0, 56); c.fill();
      // Snow on its back, and the flag
      c.fillStyle = '#f6faff'; c.beginPath(); c.moveTo(-24, 25); c.quadraticCurveTo(-16, 3, 0, 4); c.quadraticCurveTo(17, 3, 24, 25); c.quadraticCurveTo(17, 17, 11, 19); c.quadraticCurveTo(4, 12, -3, 17); c.quadraticCurveTo(-13, 14, -24, 25); c.fill();
      c.save(); c.translate(26, 46); c.rotate(Math.PI / 2 * (1 - flag)); box(-1.6, -25, 3.2, 26, 1.5, '#ffd27a'); box(0, -26, 12, 9, 1.5, '#ffc04e'); c.restore(); c.restore();
    }, { fill: 0.9, ink: 1.2 }), 0, 0);
    // Hearts out of the slot
    if (glow > 0) for (let i = 0; i < 9; i++) { const u = (p - 1.35 - i * 0.12) / 1.5; if (u <= 0 || u >= 1) continue; const x = Math.round(COLS / 2 + Math.sin(i * 2.4 + u * 3) * (3 + 7 * u)), y = Math.round(ROWS * (0.42 - 0.44 * u)); if (mini.fb.inside(x, y)) mini.fb.ink(y * COLS + x, WOL.glyph('♥'), 1, 0.5 + 0.06 * (i % 4), 0.62, 1 - u, 0.6); }
    mini.show();
  }

  Panels.define('wishes', {
    title: 'Buzón de deseos', build,
    open(body, o) {
      const d = data(); mini = null; post = null; flag = d.list.some(w => w.sent) ? 1 : 0; el.text.value = d.draft; if (o && o.text && !d.draft) { el.text.value = d.draft = o.text; keep(); } say(''); chips(); buttons(); list(); since = 1;
      const n = news(); if (n.length) { for (const w of n) w.seen = 1; keep(); badge(); post = { t: 1.3 }; if (Weather.sound) Weather.sound('win', { x: 0.5 }); this.to = el.list; } else setTimeout(() => { if (Panels.current === 'wishes' && innerWidth > 760) el.text.focus({ preventScroll: true }); }, 60);
    },
    close() { mini = null; el.canvas.width = el.canvas.height = 0; },
    update(dt) {
      if (this.to) { this.to.scrollIntoView({ block: 'center' }); this.to = null; }
      t += dt; since += dt; if (post) { post.t += still.matches ? 9 : dt; if (post.t > 5) post = null; } const to = post && post.t < 1.5 && post.t > 0 ? flag : data().list.some(w => w.sent) || post ? 1 : 0; flag += (to - flag) * (1 - Math.exp(-6 * dt));
      if (since > (post || Math.abs(to - flag) > 0.01 ? 1 / 20 : 1e9) || !mini) { since = 0; picture(); }
    }
  });

  Dock.add({ id: 'wishes', order: 5, label: 'Buzón de deseos', icon: '<path d="M4 6.5h16v11.5H4z"/><path d="m4.4 7 7.6 6.2L19.6 7"/>', click: () => Panels.open('wishes') });
  function badge() { const b = Dock.button('wishes'); if (b) b.classList.toggle('news', news().length > 0); }
  /* Something she asked for is here: the letter in the dock shines, and above it lies a line she can press.
     It comes when the page is there and nothing else is going on, and it stays until she has opened the box. */
  let line = null, shown = null, there = 0, calm = 0;
  const free = S => S.t > 2 && !document.body.classList.contains('booting') && !Panels.current && !LoveNotes.open && !Stage.on && !Weather.cover && !Shell.watching && !(typeof Tale !== 'undefined' && Tale.on) && !(typeof Cabin !== 'undefined' && Cabin.decorating) && Shell.dockOpacity() > 0.02;
  W.look = () => { badge(); calm = 1; };
  GameState.on('games', badge);
  Weather.overlays.push({ update(S) {
    if (there === 0) { if (!Dock.button('wishes')) return; there = 1; badge(); }
    const n = news().length, on = n > 0 && free(S); calm = on ? calm + S.dt : 0; const up = calm > 0.9;
    if (!line) { if (!up) return; line = make('button', 'wish-line'); line.dataset.ui = ''; line.addEventListener('click', () => Panels.open('wishes')); document.body.append(line); }
    if (up !== shown) { shown = up; if (up) { line.textContent = n > 1 ? 'Llegaron ' + n + ' cosas que pediste' : 'Llegó algo que pediste'; line.append(make('b', '', 'Ver')); if (Weather.sound) Weather.sound('twinkle', { x: 0.85 }); } line.classList.toggle('on', up); line.tabIndex = up ? 0 : -1; document.body.classList.toggle('wish-came', up); }
    if (up) { const a = Shell.dockOpacity().toFixed(2); if (line.style.opacity !== a) line.style.opacity = a; } else if (line.style.opacity) line.style.opacity = '';
  } });
  return W;
})();
