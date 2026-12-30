/* ========================================
   UI / STORY
   How a new place is found. js/engine/story.js knows what is open; here is when that
   happens, the note from him that comes with it, and the way there.

     Tale.rule(id, { opens(), waits(), been(), who(), go() })      every one of them is optional
        opens    true: from now on it is open. Asked about once a second, only while it is closed
        waits    true: not yet, something has to be over first before the note may come
        been     true: she is there, the bow goes away
        who      a name for {who} in the note
        go       the way there, when it is another one than the world and the room of the chapter
     Tale.on           a note is on the screen
     Tale.go(id)       "Vamos"
     Tale.words(c)     the text of a chapter with the names in it
   A note never interrupts: not a game, a panel, another letter or a scene. It comes when nothing
   has been going on for a moment, and if there is none, another day.
   ======================================== */

const Tale = (function () {
  const T = WOL.Story, rules = {}, N = { on: false }, { clamp } = WOL, CALM = 1.6;
  const rule = c => rules[c.id] || {}, scene = () => Weather.scene && Weather.scene.S, room = () => Cabin.inside && scene() && scene().cabin || null;
  const root = document.createElement('div'); root.className = 'tale'; root.dataset.ui = ''; root.inert = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', STORY.title); document.body.append(root);
  const L = WOL.makeLetter(root);
  let now = null, calm = 0, look = 0, dim = 0, size = '';

  N.rule = (id, r) => { rules[id] = Object.assign(rules[id] || {}, r); };
  N.words = c => c.text.trim().replace(/\{(\w+)\}/g, (all, k) => k === 'who' ? (T.data('who-' + c.id) || rule(c).who && rule(c).who() || CHARACTERS[WOL.Pack.list()[0] || 'cat'].name) : CHARACTERS[k] ? CHARACTERS[k].name : all);

  /* ---------- The note ---------- */

  // As wide as one reads comfortably, in the middle of the picture
  const place = () => { const w = Math.min(640, innerWidth - 32), h = Math.min(430, innerHeight - 60); return { x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, w, h }; };
  function show(c) {
    const who = rule(c).who; if (who && !T.data('who-' + c.id)) T.data('who-' + c.id, who());
    now = c; N.on = true; root.inert = false; root.classList.add('on'); size = innerWidth + 'x' + innerHeight; Shell.takeOver('tale', {}); if (document.activeElement) document.activeElement.blur();
    if (Weather.sound) Weather.sound('note', { x: 0.5 });
    L.show({ lines: N.words(c).split('\n').filter(Boolean), asks: [[c.go || 'Vamos', () => { const id = now.id; hide(); N.go(id); }, true], [STORY.later, hide]], place });
  }
  function hide() { if (!N.on) return; const c = now; N.on = false; now = null; L.hide(); root.inert = true; root.classList.remove('on'); Shell.giveBack('tale'); T.told(c.id); calm = -2; }
  N.go = function (id) {
    const c = T.of(id); if (!c) return false; if (Panels.current) Panels.close(); const own = rule(c).go; if (own) return own();
    if (c.room) return Cabin.visit(c.room);
    return WeatherMenu.show(c.world);
  };

  /* ---------- When ---------- */

  // Nothing is going on, and she is not in the middle of anything
  function quiet() {
    const S = scene(); if (!S || document.hidden || document.body.classList.contains('booting') || S.t < 2.5 || Weather.cover || Stage.on || Panels.current || LoveNotes.open || Shell.watching || Shell.menuOpen) return false;
    if (typeof MusicPanel !== 'undefined' && MusicPanel.open) return false;
    if (!Cabin.inside) return Shell.holder() === null;
    const R = room(); return !!R && Cabin.mine && !Cabin.busy && !Cabin.decorating && !R.map && !R.playing && !(typeof Family !== 'undefined' && Family.open);
  }
  function bows() {
    const b = Dock.button('house'); if (b) { const on = !!T.fresh('cabin'); b.classList.toggle('waits', on); b.title = on ? 'Ir a la casa. Allá te espera algo' : 'Ir a la casa'; }
  }
  T.on(bows); bows();

  Weather.overlays.push({
    top: () => N.on || dim > 0.01,
    update(S) {
      dim = clamp(dim + (N.on ? S.dt : -S.dt) * 2.2, 0, 1);
      if (N.on) { const s = innerWidth + 'x' + innerHeight; if (s !== size) { size = s; L.size(); } return; }
      if ((look -= S.dt) <= 0) {
        look = 0.8; for (const id of T.ids) { const r = rules[id]; if (!r) continue; if (!T.has(id)) { if (r.opens && r.opens()) T.open(id); } else if (!T.was(id) && r.been && r.been()) T.been(id); }
        for (const id of T.ids) { const c = T.of(id); if (c.room && !rules[id].been && T.has(id) && !T.was(id) && Cabin.inside && room() && room().room === c.room && !T.due()) T.been(id); }
      }
      const c = T.due(); if (!c || !quiet() || rule(c).waits && rule(c).waits()) { calm = Math.min(calm, 0); return; }
      if ((calm += S.dt) > CALM) { calm = 0; show(c); }
    },
    draw(fb, t, S) {
      if (dim > 0) { const k = 1 - 0.42 * dim, n = fb.n; for (const a of ['br', 'bg', 'bb', 'lr', 'lg', 'lb', 'ir', 'ig', 'ib', 'glow']) { const f = fb[a]; for (let i = 0; i < n; i++) f[i] *= k; } }
      L.draw(fb, S.dt);
    },
    click: () => N.on, hot: () => false
  });
  window.addEventListener('keydown', e => {
    if (!N.on) return; if (e.key === 'Tab' || (e.key === 'Enter' || e.key === ' ') && root.contains(document.activeElement)) { e.stopPropagation(); return; }
    e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Escape' && L.ready) hide();
  }, true);

  /* ---------- The chapters ---------- */

  const sky = id => Weather.current === id;
  N.rule('casa', { opens: () => GameState.total('weather') >= 3, waits: () => sky('love-snow') && scene().lit < 1, been: () => Cabin.inside });
  N.rule('pesca', { been: () => Stage.name === 'pesca' && sky('cherry-blossoms') });
  // Somebody wants revenge for all the dishes she has cooked
  N.rule('ajedrez', { opens: () => T.has('casa') && Object.values(GameState.bag('kitchen').made || {}).reduce((n, q) => n + (q && q.n || 0), 0) >= 3 });
  N.rule('hielo', { been: () => Stage.name === 'pesca' && sky('love-snow') });      // it opens at the pond: js/game/fishing/fishing.js
  // The sheet on the easel. What happens when it has its colours: js/game/paint/paint.js
  const EASEL = 'nieve/estudio', his = () => WOL.Paintings.of('casa-sol');
  function sheet() { if (T.has('sol') || his()) return; const P = WOL.Paintings, p = P.make('wide', 'casa-sol'); P.keep(p); P.bag().easel = p.id; GameState.keepBag('art', { easel: true }); if (WOL.Easel) { WOL.Easel.mine = p.id; WOL.Easel.v = 1; } if (room() && room().room === EASEL) room().repaint('easel'); }
  N.rule('dibujo', { opens: () => T.has('casa') && !!room() && room().room === EASEL, go: () => { if (!room() || room().room !== EASEL) return Cabin.visit(EASEL); sheet(); const p = his(); return !!p && Paint.open(p.id); } });
  T.on(d => { if (d.id === 'dibujo' && d.opened) sheet(); });
  N.rule('ceramica', { been: () => Stage.name === 'barro' });
  N.rule('parques', { been: () => Stage.name === 'parques' });
  N.rule('lluvia', { been: () => Stage.name === 'lluvia' });
  N.rule('sol', { been: () => !!room() && room().room.split('/')[0] === 'sol' });
  N.rule('jardin', { who: () => CHARACTERS[['dog', 'pup', 'saga', 'luna', 'cat'].find(k => WOL.Pack.has(k)) || 'cat'].name });
  for (const id of T.ids) rules[id] = rules[id] || {};
  // A door that was found, or a whole house: the map and the room she is in have to know
  T.on(d => { if (!d.opened && !d.all) return; if (typeof HouseMap !== 'undefined' && HouseMap.renew) HouseMap.renew(); if (room() && room().renew) room().renew(); });
  return N;
})();
