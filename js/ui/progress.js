/* ========================================
   UI / PROGRESS ("Mis corazones")
   Her hearts and where they come from, what she has found so far, small
   stickers, records, the effects that are switched on, and the way to take
   everything to another browser.

     Panels.open('progress')                  the heart in the dock does this
     Panels.open('progress', { at: 'how' })   straight to how hearts come together
                             { at: 'move' }   straight to taking the progress along
                             { at: 'days' }   straight to the special days
                             { at: 'letters' }   straight to the notes of the house
                             { at: 'story' }  straight to the story of the two

   The numbers and sentences come from js/data/economy.js.
   ======================================== */

(function () {
  const HEART = '♥\uFE0E', OPEN = '♡\uFE0E';
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const weathers = Array.from(document.querySelectorAll('.weather-option'), b => [b.dataset.weather, b.textContent.trim()]);
  const pet = who => (typeof CHARACTERS !== 'undefined' && CHARACTERS[who] || {}).name || who;
  // What belongs to a place she has not found is not mentioned (js/engine/story.js)
  const T = WOL.Story, NEEDS = { cabin: 'casa', home: 'casa', cozy: 'casa' }, known = id => !NEEDS[id] || T.has(NEEDS[id]);
  const KINDS = [['trail', 'Detrás del cursor', 'Lo de cada clima'], ['frost', 'En la ventana de la cabaña', 'Vidrio limpio'], ['glow', 'En el aire de la cabaña', 'Nada'], ['fire', 'En la chimenea', 'Fuego de siempre']];

  let el = null, mini = null, waiting = [], pending = null;

  /* ---------- Hearts ---------- */

  function ways() {
    const list = Object.entries(ECONOMY.rewards).filter(([id, r]) => r.how && r.hearts && id !== 'paint' && id !== 'write' && known(id)).map(([, r]) => [r.hearts, r.how.replace(/\{(\w+)\}/g, (_, who) => pet(who))]);
    if (ECONOMY.runner && ECONOMY.runner.heart) list.push(['', 'Corriendo un ratito: los que recojas en el camino']);
    return list.map(([n, how]) => '<li><b>' + (n ? '+' + n + ' ' + HEART : HEART) + '</b><span>' + esc(how) + '</span></li>').join('');
  }

  // What there is to do with her own hands, where, and what it pays. Every number comes from js/data/economy.js
  function games() {
    const E = ECONOMY, C = E.chess, K = E.kitchen, J = E.garden, P = E.fishing, R = E.rewards, or = l => l.length > 1 ? l.slice(0, -1).map(n => '+' + n).join(', ') + ' o +' + l[l.length - 1] : '+' + l[0], to = l => '+' + Math.min(...l) + ' a +' + Math.max(...l);
    const at = { chess: 'ajedrez', garden: 'jardin', fish: 'pesca' };
    return [
      ['chess', 'Jugar ajedrez', 'Toca un tablero de la casa.', [[or(C.win.hearts), 'por ganar, según el nivel'], [or(C.draw.hearts), 'por quedar en tablas'], [or(C.loss.hearts), 'aunque no ganes'], ['+' + C.together[0], 'por ganar jugando juntos'], ['+' + C.lesson.hearts, 'por cada lección'], ['+' + C.page.hearts, 'por cada página del cuaderno']]],
      ['cook', 'Cocinar', 'Toca la estufa.', [['+' + K.first, 'por cada receta nueva'], ['+' + K.again, 'cada vez que la repitas'], ['+' + K.grand, 'por la última del recetario']]],
      ['garden', 'Cuidar el jardín', 'Toca la mesa de las macetas.', [['+' + J.first, 'por la primera cosecha de cada planta'], ['+' + J.rare, 'si sale la rara'], [to(J.again), 'por las demás cosechas'], ['+' + J.ask, 'por cada encargo']]],
      ['fish', 'Pescar', 'Toca la caña, en Cerezos en Flor.', [[to(P.first), 'por cada pez nuevo, según lo raro que sea'], [to(P.again), 'por los demás'], ['+' + P.ask, 'por cada encargo']]],
      ...(!WOL.Story || WOL.Story.has('lluvia') ? [['rain', 'Tocar con la lluvia', 'Toca los tazones del muelle, en Lluvia de Corazones.', [['+' + E.rain.hearts.first, 'por cada canción nueva'], ['+' + E.rain.hearts.again, 'por las demás veces, hasta ' + E.rain.hearts.most + ' al día']]]] : []),
      ...(!WOL.Story || WOL.Story.has('parques') ? [['parques', 'Jugar parqués', 'Toca el picnic junto al bote, en Noche Estrellada.', [['+' + E.parques.win, 'por ganar una partida'], ['+' + E.parques.end, 'aunque no ganes'], ['+' + E.parques.page, 'por cada página del cuaderno']]]] : []),
      ...(!WOL.Story || WOL.Story.has('ceramica') ? [['clay', 'Hacer cerámica', 'Toca el torno, en Pétalos de Rosa.', [['+' + E.barro.first, 'por la primera pieza de cada forma'], ['+' + E.barro.again, 'por las demás'], ['+' + E.barro.ask, 'por cada encargo']]]] : []),
      ['paint', 'Pintar', 'Toca un caballete.', [['+' + R.paint.hearts, 'por cada cuadro, hasta ' + R.paint.perDay + ' al día']]],
      ['write', 'Escribir un libro', 'Toca un escritorio.', [['+' + R.write.hearts, 'por cada libro que empieces']]]
    ].filter(([use]) => T.has(at[use] || 'casa')).map(([use, name, where, l]) => '<li>' + Signs.picture(use) + '<div><b>' + name + '</b><small>' + where + '</small><ul>' + l.map(([n, how]) => '<li><b>' + n + ' ' + HEART + '</b> ' + how + '</li>').join('') + '</ul></div></li>').join('');
  }

  /* ---------- What she has found ---------- */

  const dots = (n, of) => '<span aria-hidden="true">' + HEART.repeat(Math.min(n, of)) + '<i>' + OPEN.repeat(Math.max(0, of - n)) + '</i></span>';
  function finds() {
    const every = ECONOMY.achievements.find(a => a.id === 'all-notes'), all = every ? every.need : 0, out = [];
    out.push(['Notitas', Math.min(all, GameState.total('notes')), all]);
    out.push(['Climas', weathers.filter(w => GameState.has('weather', w[0])).length, weathers.length]);
    const lines = out.map(([name, n, of]) => '<li>' + name + ': <b>' + n + '</b> de ' + of + dots(n, of) + '</li>');
    if (T.has('casa')) lines.push('<li>' + PACK_WORDS.count.replace('{n}', '<b>' + WOL.Pack.list().length + '</b>').replace('{all}', WOL.Pack.order.length) + dots(WOL.Pack.list().length, WOL.Pack.order.length) + '</li>');
    for (const who of WOL.Pack.list()) {
      const n = weathers.concat([['cabin']]).filter(w => GameState.has('cameos', who + ':' + w[0])).length;
      lines.push('<li>' + esc(pet(who)) + ': ' + (n ? 'te encontró en <b>' + n + '</b> ' + (n === 1 ? 'lugar' : 'lugares') : 'anda por ahí, todavía sin aparecer') + '</li>');
    }
    return lines.join('');
  }
  function records() {
    const r = GameState.runner, n = v => v.toLocaleString('es');
    if (!r.runs) return '<li>Todavía no hay carreras. Cuando te den ganas.</li>';
    const best = weathers.filter(w => r.byTheme[w[0]]).map(w => '<li>' + esc(w[1]) + ': <b>' + n(r.byTheme[w[0]]) + '</b></li>').join('');
    return '<li>Tu mejor carrera: <b>' + n(r.best) + '</b></li><li>Metros recorridos: <b>' + n(r.metres) + '</b></li>' + best;
  }

  /* ---------- The story: what she has found, one after the other, and a hint for the next ---------- */

  let told = null;                                   // the note that is unfolded
  function story() {
    const list = T.list(), next = T.next(), rows = list.map(c => {
      const li = make('li', 'found'), b = make('button', '', c.name), text = make('p', 'letter-again', Tale.words(c)), on = told === c.id; b.type = 'button'; b.setAttribute('aria-expanded', on); text.hidden = !on; li.append(b, text);
      if (!T.was(c.id)) { li.classList.add('waits'); const go = make('button', 'pill', c.go || 'Vamos'); go.type = 'button'; go.addEventListener('click', () => Tale.go(c.id)); li.append(go); }
      b.addEventListener('click', () => { told = told === c.id ? null : c.id; for (const q of el.story.querySelectorAll('.found')) { const o = q === li && told === c.id; q.children[0].setAttribute('aria-expanded', o); q.children[1].hidden = !o; } if (told) text.scrollIntoView({ block: 'nearest' }); });
      return li;
    });
    const last = make('li', 'next', next ? (list.length ? next.hint : STORY.empty + ' ' + next.hint) : STORY.end); rows.push(last); el.story.replaceChildren(...rows);
  }

  /* ---------- The notes of the house, to read them again ---------- */

  function letters() {
    const mine = Cabin.notes(), rows = [], text = document.createElement('p'); text.className = 'hint letter-again'; text.setAttribute('role', 'status');
    for (const h in HOUSES) {
      const list = mine.filter(id => id.split('/')[0] === h); if (!list.length) continue;
      const row = document.createElement('div'), name = document.createElement('p'); name.className = 'aside'; name.textContent = HOUSES[h].name; row.className = 'effects-row'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', HOUSES[h].name);
      for (const id of list) {
        const b = document.createElement('button'), r = id.split('/')[1]; b.type = 'button'; b.className = 'chip'; b.textContent = r ? HOUSES[h].rooms[r].name : 'Bienvenida'; b.setAttribute('aria-pressed', false);
        b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; for (const c of el.letters.querySelectorAll('.chip')) c.setAttribute('aria-pressed', on && c === b); text.textContent = on ? LETTERS[id].trim().replace(/\{(\w+)\}/g, (_, who) => pet(who)) : ''; if (on) text.scrollIntoView({ block: 'nearest' }); });
        row.append(b);
      }
      rows.push(name, row);
    }
    if (!rows.length) text.textContent = 'En las casas te esperan unas notitas. Las que encuentres se quedan guardadas aquí.';
    el.letters.replaceChildren(...rows, text);
  }

  /* ---------- Stickers ---------- */

  function stickers() {
    waiting = [];
    el.stickers.replaceChildren(...ECONOMY.achievements.filter(a => known(a.id) || GameState.achieved(a.id)).map(a => {
      const li = document.createElement('li'), c = document.createElement('canvas'), done = GameState.achieved(a.id), n = Math.min(a.need, GameState.total(a.count));
      c.setAttribute('aria-hidden', 'true'); c.width = c.height = 0;
      li.append(c, a.name);
      if (!done) { li.className = 'later'; const s = document.createElement('small'); s.textContent = n + ' de ' + a.need; li.append(s); }
      waiting.push([c, 'sticker-' + a.id]);
      return li;
    }));
  }

  /* ---------- Effects ---------- */

  function effects() {
    const rows = [];
    for (const [kind, name, none] of KINDS) {
      const mine = Catalog.all(it => it.kind === kind && GameState.owns(it.id));
      if (!mine.length) continue;
      const on = GameState.setting(kind, null), row = document.createElement('div'), h = document.createElement('p');
      h.className = 'aside'; h.textContent = name; row.className = 'effects-row'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', name);
      for (const it of [null].concat(mine)) {
        const b = document.createElement('button'), id = it ? it.id : null;
        b.type = 'button'; b.className = 'chip'; b.dataset.effect = kind + '/' + (id || ''); b.textContent = it ? it.name : none; b.setAttribute('aria-pressed', on === id || !it && !mine.some(m => m.id === on));
        b.addEventListener('click', () => { GameState.set(kind, id); const again = el.effects.querySelector('[data-effect="' + b.dataset.effect + '"]'); if (again) again.focus({ preventScroll: true }); });
        row.append(b);
      }
      rows.push(h, row);
    }
    if (!rows.length) {
      const p = document.createElement('p'), b = document.createElement('button');
      p.className = 'hint'; p.textContent = T.has('casa') ? 'En la tiendita hay estelas para el cursor, y magia para la cabaña.' : 'En la tiendita hay estelas para el cursor.';
      b.type = 'button'; b.className = 'pill'; b.textContent = 'Ver efectos'; b.style.marginTop = '10px'; b.addEventListener('click', () => Panels.open('shop', { tab: 'effects' }));
      rows.push(p, b);
    }
    el.effects.replaceChildren(...rows);
  }

  /* ---------- Those who live there, and how each of them arrived ---------- */

  function pack() {
    const P = WOL.Pack, list = P.list(), row = document.createElement('div'), p = document.createElement('p'); p.className = 'hint'; p.textContent = list.length ? PACK_WORDS.again : PACK_WORDS.pastNone; row.className = 'effects-row'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', PACK_WORDS.past);
    for (const k of list) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = CHARACTERS[k].name; b.title = PACK_WORDS.again; b.addEventListener('click', () => Arrival.again(k)); row.append(b); }
    el.pack.replaceChildren(p, ...(list.length ? [row] : []));
  }

  /* ---------- Special days ---------- */

  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], DAYS = [['her', 'Tu cumpleaños'], ['him', 'El cumpleaños de él'], ['us', 'Nuestro aniversario']];
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  function pick(name, list, now) { const s = make('select', 'field'); s.setAttribute('aria-label', name); s.append(new Option(name, '')); list.forEach((t, i) => s.append(new Option(t, i + 1))); s.value = now || ''; return s; }
  function dayRow(kind, name, q) {
    const row = make('div', 'day-row'), free = kind === 'day', head = make(free ? 'input' : 'p', free ? 'field' : ''), d = pick('Día', Array.from({ length: 31 }, (_, i) => i + 1), q && q.d), m = pick('Mes', MONTHS, q && q.m), y = make('input', 'field');
    if (free) { head.value = q ? q.name : ''; head.maxLength = 40; head.placeholder = 'Cómo se llama ese día'; head.setAttribute('aria-label', 'Nombre de la fecha'); } else head.textContent = name;
    y.inputMode = 'numeric'; y.maxLength = 4; y.placeholder = 'Año'; y.value = q && q.y || ''; y.setAttribute('aria-label', 'Año, si quieres');
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', name || 'Otra fecha'); row.kind = kind; row.read = () => ({ kind, d: +d.value, m: +m.value, y: +y.value || 0, name: free ? head.value : undefined, begun: !!(d.value || m.value || free && head.value.trim()) });
    const end = make('div', 'day-end'); row.append(head, d, m, y, end); row.end = end; ends(row, q); row.addEventListener('change', () => keepDays(row)); return row;
  }
  // The keys stay the same ones: a day is also kept when she leaves its field to press one of them
  function ends(row, q) {
    if (!row.again) {
      const key = (text, fn) => { const b = make('button', 'pill', text); b.type = 'button'; b.addEventListener('click', fn); row.end.append(b); return b; };
      row.again = key('Ver otra vez', () => Party.again(row.q)); if (row.kind === 'day') key('Quitar', () => { row.remove(); keepDays(); el.moreDays.focus({ preventScroll: true }); });
    }
    row.q = q; row.again.hidden = !q || !SpecialDays.again(q);
  }
  function days() {
    const list = SpecialDays.list(); el.days.replaceChildren(...DAYS.map(([k, name]) => dayRow(k, name, list.find(q => q.kind === k))), ...list.filter(q => q.kind === 'day').map(q => dayRow('day', '', q)));
    more();
  }
  const more = () => { el.moreDays.hidden = el.days.children.length >= 8; };
  // Kept as soon as a day is whole
  let writing = false;
  function keepDays(row) {
    const rows = Array.from(el.days.children), all = rows.map(r => r.read()), whole = q => q.d && q.m && (q.kind !== 'day' || q.name.trim()); writing = true; SpecialDays.set(all.filter(whole)); writing = false;
    const kept = SpecialDays.list(), find = q => kept.find(k => k.kind === q.kind && (k.kind !== 'day' || k.name === q.name.replace(/\s+/g, ' ').trim())); rows.forEach((r, i) => ends(r, whole(all[i]) ? find(all[i]) : null)); more();
    const q = row && row.read(); el.daysSaid.textContent = !q ? '' : !q.begun ? 'Listo, esa fecha ya no está.' : !whole(q) ? (q.d && q.m ? 'Falta ponerle un nombre.' : 'Falta elegir el día y el mes.') : find(q) ? 'Guardado. Ese día la casa va a estar distinta.' : 'Ese día no está en el calendario.';
  }

  /* ---------- To another browser ---------- */

  function say(text, glad) { el.said.textContent = text; el.said.classList.toggle('glad', !!glad); }

  async function copy() {
    const code = GameState.exportCode();
    let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; }
    catch (e) {                                                  // opened as a file, or not allowed: the old way
      const f = document.createElement('textarea'), at = document.activeElement;
      f.value = code; f.style.cssText = 'position:fixed;opacity:0'; el.page.append(f); f.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      f.remove(); if (at) at.focus({ preventScroll: true });
    }
    if (ok) say('Código copiado. Guárdalo en un mensaje, y pégalo aquí cuando quieras volver.', true);
    else { ask(null); el.code.value = code; el.code.select(); say('Aquí está tu código. Cópialo y guárdalo.'); }
  }

  function keep() {
    const d = new Date(), two = n => String(n).padStart(2, '0'), a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([JSON.stringify(SaveFile.unpack(GameState.exportCode()), null, 1)], { type: 'application/json' }));
    a.href = url; a.download = 'portal-del-amor-progreso-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '.json';
    el.page.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
    say('Archivo guardado. Ábrelo aquí desde cualquier otro navegador.', true);
  }

  // Look inside first. What is here is only replaced after a yes
  function ask(text) {
    pending = null; el.sure.hidden = true; el.bring.hidden = false;
    if (text === null) return;
    if (!String(text).trim()) { say('Pega primero tu código en la cajita.'); el.code.focus(); return; }
    let inside;
    try { inside = GameState.peekCode(text); } catch (e) { say(e.message); return; }
    pending = text;
    const n = inside.things;
    say('Ahí hay ' + inside.hearts.toLocaleString('es') + ' ' + HEART + ' y ' + n + (n === 1 ? ' cosa' : ' cosas') + '. Va a quedar en lugar de lo que tienes ahora. ¿Lo traigo?');
    el.sure.hidden = false; el.bring.hidden = true;
    el.sure.firstElementChild.focus({ preventScroll: true });
    el.said.scrollIntoView({ block: 'nearest' });
  }
  function bring() {
    try { GameState.importCode(pending); el.code.value = ''; ask(null); say('¡Listo! Todo está como lo dejaste.', true); }
    catch (e) { ask(null); say(e.message); }
    el.code.focus({ preventScroll: true });
  }
  async function read(input) {
    const f = input.files[0];
    input.value = '';
    if (!f) return;
    if (f.size > 3e6) { say('Ese archivo es muy grande para ser tu progreso.'); return; }
    try { ask(await f.text()); } catch (e) { say('Ese archivo no se pudo leer.'); }
  }

  /* ---------- The panel ---------- */

  function fill() {
    el.hearts.textContent = GameState.hearts.toLocaleString('es');
    el.finds.innerHTML = finds(); el.records.innerHTML = records();
    el.ways.innerHTML = ways(); el.games.innerHTML = games(); el.games.parentNode.hidden = !el.games.children.length; el.letters.parentNode.hidden = el.pack.parentNode.hidden = !T.has('casa');
    story(); letters(); stickers(); effects(); days(); pack();
  }

  function build(body) {
    body.innerHTML =
      '<section><p class="purse"><i aria-hidden="true">' + HEART + '</i><b></b><span>corazones</span></p><h3 data-at="how">Cómo se juntan</h3><ul class="ways"></ul></section>' +
      '<section><h3>Lo que has encontrado</h3><ul class="finds found"></ul><h3 style="margin-top:20px">Corriendo</h3><ul class="finds records"></ul></section>' +
      '<section class="wholly"><h3 data-at="story">' + STORY.title + '</h3><ol class="tale-list"></ol></section>' +
      '<section class="wholly"><h3 data-at="games">También se juntan jugando y creando</h3><ul class="deeds"></ul></section>' +
      '<section class="wholly"><h3 data-at="letters">Notitas de la casa</h3><div class="letters"></div></section>' +
      '<section class="wholly"><h3 data-at="pack">' + PACK_WORDS.past + '</h3><div class="pack-past"></div></section>' +
      '<section class="wholly"><h3>Tus calcomanías</h3><ul class="stickers"></ul></section>' +
      '<section class="wholly"><h3>Efectos</h3><div class="effects"></div></section>' +
      '<section class="wholly"><h3 data-at="days">Fechas especiales</h3><p class="hint">Escribe aquí los días que quieras celebrar. Se quedan en este navegador, y nadie más los ve.</p><div class="days"></div><div class="deal-row"><button class="pill" type="button" data-do="day">Agregar otra fecha</button></div><p class="hint days-said" role="status"></p></section>' +
      '<section class="wholly"><h3 data-at="move">Llevar mi progreso</h3><div class="carry">' +
        '<div><p class="hint">Todo se guarda solo en este navegador. Con un código o un archivo te lo llevas a otro.</p><div class="deal-row"><button class="pill main" type="button" data-do="copy">Copiar código</button><button class="pill" type="button" data-do="keep">Guardar archivo</button></div></div>' +
        '<div><textarea class="field" spellcheck="false" autocomplete="off" aria-label="Código de tu progreso" placeholder="Pega aquí un código"></textarea><input type="file" accept=".json,.txt,application/json,text/plain" tabindex="-1" aria-hidden="true">' +
          '<div class="deal-row bring"><button class="pill" type="button" data-do="bring">Traer progreso</button><button class="pill" type="button" data-do="file">Abrir archivo</button></div>' +
          '<div class="deal-row sure" hidden><button class="pill main" type="button" data-do="yes">Sí, tráelo</button><button class="pill" type="button" data-do="no">Mejor no</button></div></div>' +
        '<p class="hint carry-said" role="status"></p></div></section>';
    const $ = s => body.querySelector(s);
    el = { page: body, story: $('.tale-list'), ways: $('.ways'), games: $('.deeds'), hearts: $('.purse b'), finds: $('.found'), records: $('.records'), letters: $('.letters'), stickers: $('.stickers'), effects: $('.effects'), pack: $('.pack-past'), days: $('.days'), moreDays: $('[data-do="day"]'), daysSaid: $('.days-said'), code: $('textarea'), file: $('input[type="file"]'), said: $('.carry-said'), bring: $('.bring'), sure: $('.sure') };
    const jobs = { copy, keep, day: () => { const row = dayRow('day'); el.days.append(row); more(); row.firstChild.focus(); }, bring: () => ask(el.code.value), file: () => el.file.click(), yes: bring, no: () => { ask(null); say('Todo sigue como estaba.'); el.code.focus({ preventScroll: true }); } };
    body.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) jobs[b.dataset.do](); });
    el.file.addEventListener('change', () => read(el.file));
    const again = () => { if (Panels.current === 'progress') fill(); };
    ['hearts', 'found', 'runner', 'owned', 'pack'].forEach(k => GameState.on(k, again)); T.on(again);
    GameState.on('settings', d => { if (Panels.current === 'progress' && (d.all || Effect.KINDS.includes(d.name))) effects(); if (Panels.current === 'progress' && (d.all || d.name === 'notas-casa')) letters(); if (Panels.current === 'progress' && !writing && (d.all || d.name === 'dias')) days(); });
  }

  Panels.define('progress', {
    title: 'Mis corazones',
    build,
    open(body, o) {
      ask(null); say(''); el.code.value = ''; el.daysSaid.textContent = ''; fill();
      const at = o && o.at && body.querySelector('[data-at="' + o.at + '"]');
      // The panel itself scrolls to its top after this
      this.at = at;
    },
    close() { waiting = []; told = null; el.stickers.replaceChildren(); },
    update() {
      if (this.at) { this.at.scrollIntoView({ block: 'start' }); this.at = null; }
      for (const end = performance.now() + 3; waiting.length && performance.now() < end;) {
        const [c, id] = waiting.shift(), m = mini || (mini = new WOL.Mini(document.createElement('canvas'), { cols: 18, rows: 10 }));
        WOL.ItemArt.thumb(m, id);
        c.width = m.canvas.width; c.height = m.canvas.height; c.getContext('2d').drawImage(m.canvas, 0, 0);
      }
    }
  });
})();
