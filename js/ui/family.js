/* ========================================
   UI / FAMILY
   Everybody in the house can be told what to do.

     A touch chooses somebody: they glow, a tag says what they are doing, and
     whatever they can use here is lit. The next touch sends them there. What has
     more than one use asks which. Touched again, or Escape: nobody is chosen.
     "Deja eso" (X) stops whatever they are at. Of the two together a touch chooses the
     one it hits; "Los dos" is beside it in the tag.
     "Llamar" (L) opens the row of portraits: "¡Ven aquí!", "Ve a…", "A lo suyo".
     Any order closes it again, and a line above the keys says what they answer.
     Who has not arrived yet is a dark shape in that row, with a paw and what is missing
     (js/engine/pack.js). A touch on the next one leads to the bowl by the front door.
     With the keyboard: Tab and Shift+Tab from one to the next, the arrows from
     one place to the next, Enter sends, Escape lets go.

     Family.toggle()             opens and closes the row
     Family.choose(unit | null)
     Family.key(event, letter)   js/ui/cabin.js hands over what it does not need itself
   Who can do what, and the walking: js/themes/cabin.js (targets, send, summon).
   ======================================== */

const Family = (function () {
  const F = { open: false }, still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const room = () => Cabin.inside && Weather.scene && Weather.scene.S.cabin || null, name = u => u === 'two' ? 'Los dos' : u === 'he' ? 'Él' : u === 'she' ? 'Ella' : CHARACTERS[u].name;
  const ALL = ['two', 'he', 'she'].concat(WOL.Pack.order), isPet = u => PETS.includes(u), away = u => isPet(u) && !WOL.Pack.has(u), el = {};
  const seen = { tag: 0, tray: 0, menu: 0 }, want = { tag: 0, tray: 0, menu: 0 };
  let menu = null, picked = null, told = '', saidFor = 0, bubbles = new Map(), portraits = new Map(), queue = [];

  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (cls, text, fn) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const sound = (n, o) => { if (Weather.sound) Weather.sound(n, o || { x: 0.3 }); };

  const PAW = '<svg class="family-paw" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.4" ry="4.4"/><ellipse cx="4.6" cy="10.6" rx="2.1" ry="2.8"/><ellipse cx="9.2" cy="6.2" rx="2.1" ry="2.9"/><ellipse cx="14.8" cy="6.2" rx="2.1" ry="2.9"/><ellipse cx="19.4" cy="10.6" rx="2.1" ry="2.8"/></svg>';
  // Names, dark shapes, and how many hearts are missing for the next one
  function roll() {
    const next = WOL.Pack.next(); for (const [u, q] of portraits) { if (!isPet(u)) continue; const no = away(u), n = no ? PACK_WORDS.hidden : name(u), s = no ? u === next ? PACK_WORDS.missing.replace('{n}', WOL.Pack.left()) : PACK_WORDS.after : null; if (q.label.textContent !== n) q.label.textContent = n; if (no && q.where.textContent !== s) q.where.textContent = s; q.b.classList.toggle('absent', no); q.b.classList.toggle('next', no && u === next); if (no) q.b.setAttribute('aria-label', PACK_WORDS.hidden + ' ' + s); else q.b.removeAttribute('aria-label'); }
  }
  WOL.Pack.on(d => { if (d.came || !d.bowl) for (const u of WOL.Pack.order) { const q = portraits.get(u); if (q) q.version = null; } if (picked && away(picked)) picked = null; roll(); if (F.open) queue.push(...WOL.Pack.order.filter(u => portraits.get(u).version === null && !queue.includes(u))); });

  function build() {
    el.tag = make('section', 'family-tag'); el.tag.dataset.ui = ''; el.tag.setAttribute('aria-live', 'polite');
    el.name = make('b'); el.doing = make('span'); el.which = make('div', 'family-which'); el.which.setAttribute('role', 'group'); el.which.setAttribute('aria-label', 'A quién');
    for (const u of ['two', 'he', 'she']) { const b = button('', u === 'two' ? 'Los dos' : name(u), () => F.choose(u)); b.dataset.unit = u; el.which.append(b); }
    el.love = button('family-love', '♥', () => { const R = room(); if (R) R.love(); }); el.love.setAttribute('aria-label', 'Un cariñito'); el.love.title = 'Un cariñito';
    // The wardrobe of whoever is chosen, without the walk to the closet
    el.wear = button('family-love family-wear', '', () => { const R = room(), u = R && R.chosen; if (!u) return; Panels.open('wardrobe', { who: u === 'he' ? 'him' : u === 'she' || u === 'two' ? 'her' : u }); });
    // At the mirror of this room: they go and stand there, and the wardrobe opens beside them (js/themes/fitting.js)
    el.fit = button('family-halt family-fit', 'Probarse ropa', () => { const m = fitting(); if (m) use(m, 'dressup'); });
    // Off to the chess set of this room. The game opens when they sit
    el.play = button('family-halt family-play', 'Jugar ajedrez', () => { const m = board(); if (m) use(m, 'chess'); });
    el.halt = button('family-halt', 'Deja eso', stop); el.halt.title = 'Que deje lo que está haciendo (X)';
    el.wear.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9.2V8c0-.7.4-1.1 1-1.5.7-.4 1.1-1 1.1-1.7a2.1 2.1 0 0 0-4.2 0"/><path d="m12 9.2 8.6 6.3c.9.7.5 2-.6 2H4c-1.1 0-1.5-1.3-.6-2Z"/></svg>'; el.wear.setAttribute('aria-label', 'Cambio rápido'); el.wear.title = 'Cambio rápido';
    const line = make('p'); line.append(el.name, el.doing); el.tag.append(line, el.which, el.fit, el.play, el.halt, el.wear, el.love);
    el.menu = make('div', 'family-menu'); el.menu.dataset.ui = ''; el.menu.setAttribute('role', 'menu');
    el.tray = make('section', 'family-tray'); el.tray.dataset.ui = ''; el.tray.setAttribute('aria-label', 'Llamar a alguien');
    el.row = make('div', 'family-row'); el.what = make('div', 'family-what'); el.say = make('p', 'family-say', '¿A quién llamas?'); el.say.setAttribute('aria-live', 'polite');
    for (const u of ALL) {
      const b = button('family-face', '', () => pick(u)); b.dataset.unit = u; const c = make('canvas'); c.setAttribute('aria-hidden', 'true'); b.append(c, make('span', '', name(u)), make('small')); b.setAttribute('aria-pressed', 'false'); if (isPet(u)) b.insertAdjacentHTML('beforeend', PAW); el.row.append(b); portraits.set(u, { b, c, mini: null, where: b.querySelector('small'), label: b.querySelector('span') });
    }
    el.come = button('pill main', '¡Ven aquí!', () => act('come')); el.go = button('pill', 'Ve a…', () => act('go')); el.free = button('pill', 'A lo suyo', () => act('free')); el.night = button('pill family-night', 'Buenas noches', () => { F.toggle(false); GoodNight.start(); }); el.night.title = 'Apagar la casa y mandar a todos a dormir';
    el.night.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 14.4A8 8 0 0 1 9.6 4.4a8 8 0 1 0 10 10Z"/></svg>'); el.what.append(el.say, el.come, el.go, el.free, el.night); el.tray.append(el.row, el.what);
    document.body.append(el.tray, el.tag, el.menu); el.tray.inert = el.tag.inert = el.menu.inert = true;
    Shell.pane({ el: el.tray, name: 'family', radius: 24, alpha: () => seen.tray * (1 - Shell.value('panel')) }, [-0.06, -0.08, -0.035], 0.2);
  }

  /* ---------- Portraits, in the same characters as the house ---------- */

  // Family.portrait(canvas, u, gone): for other pages too. gone: only a dark shape
  F.portrait = (canvas, u, gone) => {
    const m = new WOL.Mini(canvas, { cols: 20, rows: 9, size: 0.86 }), S = m.S, light = isPet(u) ? { body: '#8d6a6c', shade: '#4c3148', rim: '#ffd9c0', rimPower: 0.35, show: 0.86 } : { body: '#6d5152', shade: '#3c2840', rim: '#e8b8a4', rimPower: 0.2, show: 0.8 }; if (gone) Object.assign(light, { body: '#1c0d22', shade: '#120817', rim: '#8a5d86', rimPower: 0.5, show: 0.02 }); m.clear();
    if (isPet(u)) { const p = WOL.placePet(S, { kind: u, x: 9.7, y: 9, scale: 88 * (u === 'pup' ? 1.2 : u === 'dog' || u === 'saga' ? 0.8 : 1), pose: 'sitting', facing: 'front', context: 'default', lighting: light, shy: true }); p.update(0.01); const h = p.anchor('head'); p.at.x += 9.7 - h.x; p.at.y += 5.1 - h.y; p.update(0.01); p.draw(m.fb); }
    else { const c = WOL.placeCouple(S, { x: 9.7, y: 30, scale: u === 'two' ? 54 : 76, only: u === 'two' ? undefined : u, pose: u === 'two' ? 'leaning-together' : 'standing', facing: 'front', context: 'default', lighting: light }); c.glance = [0, 0]; c.update(0); const h = c.anchor('heads'); c.at.x += 9.7 - h.x; c.at.y += (u === 'two' ? 4.4 : 4.9) - h.y; c.repaint(); c.update(0); c.draw(m.fb); }
    m.show(); return m;
  };
  const portrait = u => { const q = portraits.get(u); q.mini = F.portrait(q.c, u, away(u)); };
  // A room of the house she is in goes by its name; one of the other house says which house
  function placeName(at, R) { const [h, r] = at.split('/'), H = HOUSES[h]; return R && R.room.split('/')[0] !== h ? (r === H.start ? H.name : H.rooms[r].name + ', ' + H.name) : H.rooms[r].name; }
  function whereIs(u, brief) {
    const H = WOL.Household, at = u === 'two' ? H.apart ? '' : H.where('two') : H.where(u) || H.where('two'); if (!at) return 'por su lado'; if (H.out(u)) return 'en camino'; const R = room(); if (R && at === R.room) return 'aquí'; if (brief && R && R.room.split('/')[0] !== at.split('/')[0]) return HOUSES[at.split('/')[0]].short; return placeName(at, R);
  }

  /* ---------- "Llamar" ---------- */

  F.toggle = on => {
    if (on === undefined) on = !F.open; if (on === F.open) return; const R = room(); if (on && (!R || Cabin.decorating)) return; F.open = on; Cabin.callKey.setAttribute('aria-expanded', on); shut();
    if (on) { sound('paper'); if (!queue.length) for (const u of ALL) { const q = portraits.get(u); if (!q.mini || q.version !== WOL.Looks.version || q.atlas !== Weather.renderer.atlas) queue.push(u); } pick(R.chosen || picked || 'two', true); }
    else if (el.tray.contains(document.activeElement)) Cabin.callKey.focus({ preventScroll: true });
  };
  function pick(u, quiet) {
    if (away(u)) { if (quiet) return; if (u === WOL.Pack.next()) { F.toggle(false); Cabin.toBowl(); } else { sound('switch'); line(PACK_WORDS.turn); } return; }
    picked = u; for (const [k, q] of portraits) q.b.setAttribute('aria-pressed', k === u); const R = room(); if (R && !quiet) { F.choose(R.here(u) ? u : null); sound('switch'); } line();
  }
  function line(text) { if (text) { told = text; saidFor = 4; } else if (saidFor > 0) return; const u = picked || 'two'; el.say.textContent = text || name(u) + ': ' + whereIs(u); el.come.textContent = u === 'two' ? '¡Vengan aquí!' : '¡Ven aquí!'; el.go.textContent = u === 'two' ? 'Vayan a…' : 'Ve a…'; }
  const NO = { alone: 'Ahí solo cabe uno. Los animales esperan afuera.', full: 'Ahí no hay lugar.' };
  function act(what) {
    const R = room(), u = picked; if (!R || !u) return;
    if (what === 'come') { const r = R.summon(u); const text = r === 'busy' ? name(u) + ' está en el baño. Ya sale.' : r === 'here' ? '¡Aquí ' + (u === 'two' ? 'están!' : 'está!') : r === 'phone' ? 'Llamando por teléfono…' : r === 'line' ? 'El teléfono está ocupado. Espera un momentito.' : r === 'road' ? name(u) + (u === 'two' ? ' ya vienen en camino.' : ' ya viene en camino.') : r === 'below' ? name(u) + ' no sabe trepar. Espera abajo, en el jardín.' : name(u) + (u === 'two' ? ' vienen para acá.' : ' viene para acá.'); if (R.chosen) F.choose(null); F.toggle(false); if (r !== 'phone') note(text); }
    else if (what === 'go') { F.toggle(false); Cabin.pickRoom(u === 'two' ? '¿A dónde van los dos?' : '¿A dónde va ' + (isPet(u) ? name(u) : name(u).toLowerCase()) + '?', to => { if (!to) return; const q = room(); if (!q) return; if (q.room === to && q.here(u)) { q.send(u, { x: 0, z: 200 }); return; } const r = q.away(u, to); note(NO[r] || (WOL.Household.climbs(u, to) ? (u === 'two' ? 'Van' : 'Va') + ' para allá: ' + placeName(to, q) + '.' : name(u) + ' no sabe trepar. Espera abajo, en el jardín.')); }); }
    else { WOL.Household.free(u); if (R.chosen === u) F.choose(null); F.toggle(false); note((u === 'two' ? 'Los dos andan' : name(u) + ' anda') + ' a lo suyo.'); sound('switch'); }
  }
  /* ---------- The telephone ----------
     Whoever is in the other house gets a call: a small screen beside whoever
     holds the phone shows who it is, rings, says what they answer, and then
     how far they have come (S.call in js/themes/cabin.js) */
  function buildPhone() {
    el.phone = make('section', 'family-phone'); el.phone.dataset.ui = ''; el.phone.setAttribute('role', 'status'); const face = make('div', 'family-dial'); el.dialFace = make('canvas'); el.dialFace.setAttribute('aria-hidden', 'true'); face.append(el.dialFace, make('i'), make('i'));
    const text = make('p'); el.dialName = make('b'); el.dialSays = make('span'); text.append(el.dialName, el.dialSays); el.dialWay = make('div', 'family-way'); el.dialWay.append(make('i')); el.phone.append(face, text, el.dialWay); document.body.append(el.phone);
  }
  let ringing = null, dialSeen = 0;
  function telephone(R, px, py, dt) {
    const c = R && R.call || null; if (c && c !== ringing) {
      if (!el.phone) buildPhone(); ringing = c; const q = portraits.get(c.u); if (!q.mini || q.version !== WOL.Looks.version) { portrait(c.u); q.version = WOL.Looks.version; q.atlas = Weather.renderer.atlas; }
      el.dialFace.width = q.c.width; el.dialFace.height = q.c.height; el.dialFace.style.width = q.c.style.width; el.dialFace.style.height = q.c.style.height; el.dialFace.getContext('2d').drawImage(q.c, 0, 0); el.dialName.textContent = name(c.u); }
    dialSeen = still.matches ? c ? 1 : 0 : Math.max(0, Math.min(1, dialSeen + (c ? dt / 0.25 : -dt / 0.3))); if (!el.phone) return; el.phone.style.opacity = dialSeen; el.phone.style.visibility = dialSeen < 0.01 ? 'hidden' : 'visible'; if (!c) return;
    const text = c.state === 'ring' ? 'Llamando…\n' + placeName(c.from, R) : c.state === 'talk' ? c.hello[c.t < 4.1 ? 0 : 1] : c.u === 'two' ? 'Ya vienen en camino' : 'Ya viene en camino'; if (el.dialSays.textContent !== text) el.dialSays.textContent = text; if (el.phone.dataset.state !== c.state) el.phone.dataset.state = c.state;
    el.dialWay.firstChild.style.transform = 'scaleX(' + (c.state === 'way' ? Math.min(1, (c.t - c.long) / c.trip) : 0).toFixed(3) + ')';
    const h = R.callAt, w = el.phone.offsetWidth, H = el.phone.offsetHeight; let x = innerWidth / 2 - w / 2, y = innerHeight * 0.2; if (h) { const right = h.x * px + 34 + w < innerWidth - 16; x = right ? h.x * px + 34 : h.x * px - 34 - w; y = h.y * py - H * 0.62; }
    // It hangs in the air beside them and does not tremble with every breath
    const g = el.phone.at && el.phone.at.c === c ? el.phone.at : el.phone.at = { c, x, y }, k = still.matches ? 1 : 1 - Math.exp(-dt * 5); g.x += (x - g.x) * k; g.y += (y - g.y) * k; el.phone.style.transform = 'translate(' + Math.round(Math.max(12, g.x)) + 'px,' + Math.round(Math.max(76, g.y)) + 'px)';
  }
  // A line that belongs to nobody: above the keys, for a few seconds
  let hint = null; function note(text) { if (!hint) { hint = make('p', 'family-note'); hint.setAttribute('role', 'status'); document.body.append(hint); } hint.textContent = text; hint.left = 3.4; }

  /* ---------- Choosing and sending ---------- */

  F.choose = u => { const R = room(); if (!R) return; shut(); if (u && !R.here(u)) u = null; R.choose(u); if (u) { sound('note'); picked = u; for (const [k, q] of portraits) q.b.setAttribute('aria-pressed', k === u); } };
  function shut() { menu = null; }
  function sent(r) { const R = room(); if (r === 'ok') { sound('hop', { x: 0.5, power: 0.6 }); R.choose(null); } else note(NO[r] || 'Ahora no puede.'); shut(); }
  // They stay chosen: the next touch says what to do instead
  function stop() { const R = room(), u = R && R.chosen; if (!u || !R.busy(u)) return false; shut(); if (R.halt(u) === 'ok') sound('hop', { x: 0.5, power: 0.5 }); return true; }
  function use(m, act) {
    const R = room(), u = R.chosen; if (!u) return;
    if (m.unit) return sent(R.send(u, { unit: m.unit }));
    if (!act && m.acts.length > 1) { menu = { m, at: 0 }; el.menu.replaceChildren(...m.acts.map((a, i) => { const b = button('', ACTIVITIES[a].name, () => use(m, a)); b.setAttribute('role', 'menuitem'); b.addEventListener('pointerenter', () => aim(i)); return b; })); aim(0); sound('switch'); return; }
    sent(R.send(u, { place: m.place, act: act || m.acts[0] }));
  }
  const fitting = () => { const R = room(); return R && R.lit.find(m => m.acts.includes('dressup')); };
  const board = () => { const R = room(); return R && !isPet(R.chosen) && R.lit.find(m => m.acts.includes('chess')); };
  function aim(i) { if (!menu) return; const n = el.menu.children.length; menu.at = (i + n) % n; Array.from(el.menu.children).forEach((b, k) => b.toggleAttribute('data-on', k === menu.at)); }
  function asked(R) {
    const q = R.asked; if (!q) return; if (menu) { shut(); if (!q.mark) return; }
    if (q.mark) use(q.mark); else if (q.floor) sent(R.send(R.chosen, q.floor)); else F.choose(null);
  }

  F.key = function (e, letter) {
    const R = room(); if (!R || !Cabin.mine) return false; const focus = document.activeElement, free = !focus || focus === document.body || focus.id === 'sky' || el.tag.contains(focus) || el.menu.contains(focus);
    if (letter === 'l') { F.toggle(); if (F.open) portraits.get(picked || 'two').b.focus({ preventScroll: true }); return true; }
    if (e.key === 'Escape') { if (menu) { shut(); return true; } if (F.open) { F.toggle(false); return true; } if (R.chosen) { F.choose(null); return true; } return false; }
    if (F.open && el.tray.contains(focus)) { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], i = Array.from(el.row.children).indexOf(focus); if (d && i >= 0) { const b = el.row.children[(i + d + ALL.length) % ALL.length]; b.focus({ preventScroll: true }); pick(b.dataset.unit, true); return true; } return false; }
    // Tab: everybody who is here, one after the other, and then on to the buttons
    if (e.key === 'Tab' && free) { const all = R.people(), full = all.includes('two') ? ['two', 'he', 'she'].concat(all.filter(isPet)) : all, i = R.chosen ? full.indexOf(R.chosen) : e.shiftKey ? full.length : -1, n = i + (e.shiftKey ? -1 : 1); if (n < 0 || n >= full.length) { F.choose(null); return false; } F.choose(full[n]); return true; }
    if (!R.chosen || !free) return false; if (letter === 'x' || e.key === 'Backspace') { stop(); return true; }
    if (menu) { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { aim(menu.at + 1); return true; } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { aim(menu.at - 1); return true; } if (e.key === 'Enter' || e.key === ' ') { use(menu.m, menu.m.acts[menu.at]); return true; } return false; }
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (d) { const l = R.lit.slice().sort((a, b) => a.x - b.x); if (!l.length) return true; const i = l.indexOf(R.aim); R.aim = l[i < 0 ? d > 0 ? 0 : l.length - 1 : (i + d + l.length) % l.length]; return true; }
    if ((e.key === 'Enter' || e.key === ' ') && R.aim) { use(R.aim); return true; }
    return false;
  };

  /* ---------- Every frame ---------- */

  function put(node, x, y, w, h, gap) { node.style.transform = 'translate(' + Math.round(Math.min(innerWidth - w - 12, Math.max(12, x - w / 2))) + 'px,' + Math.round(Math.max(12, y - h - gap)) + 'px)'; }
  function tick(S) {
    const R = room(), mine = !!R && Cabin.mine && !Cabin.decorating && !R.map && R.view === 'room', r = Weather.renderer, px = r.cw / r.dpr, py = r.ch / r.dpr, dt = S.dt;
    if (!mine) { if (F.open && !(R && Cabin.mine)) F.toggle(false); if (R && R.chosen && (Cabin.decorating || R.map)) R.choose(null); if (menu) shut(); }
    // Somebody stands before the mirror and waits for clothes
    if (WOL.Fitting && WOL.Fitting.ask) { const u = WOL.Fitting.ask; if (!mine || Panels.current) { if (!R || Panels.current) { WOL.Fitting.ask = null; WOL.Fitting.done(true); } } else { WOL.Fitting.ask = null; F.toggle(false); if (R.chosen) R.choose(null); const stand = !!WOL.Fitting.run; Panels.open('wardrobe', { who: u === 'he' ? 'him' : 'her', stand, side: stand }); } }
    if (mine) asked(R); if (R && !R.chosen && menu) shut(); const u = mine ? R.chosen : null;
    want.tag = u && !F.open && !menu ? 1 : 0; want.tray = mine && F.open ? 1 : 0; want.menu = menu ? 1 : 0;
    for (const k in seen) { const v = seen[k]; seen[k] = still.matches ? want[k] : want[k] > v ? Math.min(1, v + dt / 0.18) : Math.max(0, v - dt / 0.16); const o = seen[k] * (1 - Shell.value('panel')), n = el[k]; if (n.shown === o) continue; n.shown = o; n.style.opacity = o; n.style.visibility = o < 0.01 ? 'hidden' : 'visible'; n.inert = want[k] < 1; }
    if (u) {
      const h = R.head(u), m = R.aim || S.sel && S.sel.hover; if (el.unit !== u) { el.unit = u; el.name.textContent = name(u); }
      const two = R.people().includes('two') && !isPet(u); el.which.hidden = !two; el.love.hidden = !two; const fit = !fitting(); if (el.fit.hidden !== fit) el.fit.hidden = fit; const none = !board(); if (el.play.hidden !== none) el.play.hidden = none; const idle = !R.busy(u); if (el.halt.hidden !== idle) el.halt.hidden = idle; const what = u === 'two' ? 'Dejen eso' : 'Deja eso'; if (el.halt.textContent !== what) el.halt.textContent = what; for (const b of el.which.children) b.setAttribute('aria-pressed', b.dataset.unit === u);
      const text = m && !menu ? m.name : R.doing(u); if (el.doing.textContent !== text) el.doing.textContent = text; el.tag.toggleAttribute('data-aim', !!m && !menu); if (h) put(el.tag, h.x * px, h.y * py, el.tag.offsetWidth, el.tag.offsetHeight, 16);
    }
    if (menu) put(el.menu, menu.m.x * px, menu.m.y * py, el.menu.offsetWidth, el.menu.offsetHeight, menu.m.y * py < el.menu.offsetHeight + 60 ? -el.menu.offsetHeight - 10 : 26);
    if (F.open) { if (queue.length) { const k = queue.shift(), q = portraits.get(k); portrait(k); q.version = WOL.Looks.version; q.atlas = r.atlas; } if (saidFor > 0) { saidFor -= dt; if (saidFor <= 0) line(); } el.t = (el.t || 0) - dt; if (el.t <= 0) { el.t = 0.5; line(); roll(); for (const [k, q] of portraits) { if (away(k)) continue; const w = whereIs(k, true); if (q.where.textContent !== w) q.where.textContent = w; } } }
    if (hint && hint.left > 0) { hint.left -= dt; hint.style.opacity = Math.min(1, hint.left * 3); } else if (hint) hint.style.opacity = 0;
    // In a scene there is nothing to press, but they talk all the same
    speak(mine || R && Cabin.scene && !LoveNotes.open && !Cabin.decorating && !R.map ? R : null, px, py); telephone(mine ? R : null, px, py, dt);
  }
  // What they say. A bubble stays with whoever speaks, or at the door they come through
  function speak(R, px, py) {
    const now = R && !Panels.current ? R.says : [];        // not over the shop or the wardrobe
    for (const s of now) { let b = bubbles.get(s); if (!b) { b = make('p', 'family-bubble', s.text); b.setAttribute('role', 'status'); document.body.append(b); bubbles.set(s, b); }
      let x = innerWidth / 2, y = innerHeight * 0.3; if (s.at) { x = s.at.x * px; y = s.at.y * py; } else if (s.unit.startsWith('door:')) { const q = R.doorBox(s.unit.slice(5)); if (q) { x = (q.x + q.w / 2) * px; y = (q.y + q.h * 0.3) * py; } } else if (s.unit !== 'bell') { const h = R.head(s.unit); if (h) { x = h.x * px; y = h.y * py; } }
      if (WOL.Arrivals && WOL.Arrivals.run) { const v = WOL.Arrivals.view(x / px, y / py); if (v) { x = v.x * px; y = v.y * py; } }
      const w = b.offsetWidth; if (now.length > 1 && (s.unit === 'he' || s.unit === 'she')) x += (s.unit === 'he' ? -1 : 1) * w * 0.55; if (seen.tag > 0.1 && s.unit !== 'bell') { const q = el.tag.getBoundingClientRect(); if (x + w / 2 > q.left && x - w / 2 < q.right && y - 14 > q.top - 6 && y - b.offsetHeight - 14 < q.bottom + 6) y = q.top + 6; } put(b, x, y, w, b.offsetHeight, 14); b.style.opacity = Math.min(1, s.left * 4); }
    for (const [s, b] of bubbles) if (!now.includes(s)) { b.remove(); bubbles.delete(s); }
  }

  build(); roll();
  Weather.overlays.push({ update(S) { if (Cabin.inside || seen.tray || seen.tag || dialSeen || bubbles.size) tick(S); } });
  return F;
})();
