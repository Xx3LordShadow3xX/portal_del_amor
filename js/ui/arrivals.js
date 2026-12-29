/* ========================================
   UI / ARRIVALS
   The bowl is full: whoever has been prowling comes in. When it begins, the lines
   under the name, how she goes on, and seeing it once more another day.

     Arrival.due(R, dt)     js/ui/cabin.js asks when nothing else is going on. true: it begins
     Arrival.tick()         it is over: the house goes on
     Arrival.next()         a touch: on, once the name stands there. Before that nothing cuts it short
     Arrival.stop()         she is somewhere else, or it was only looked at again
     Arrival.again(kind)    "Cuando llegaron" in "Mis corazones"
     Arrival.on             true while it lasts

   What happens in the room: js/themes/arrivals.js. The words: js/data/pack.js.
   The full bowl is saved before anything begins. The animal belongs to the house when its
   name has stood there: closed in the middle, it begins again from the first moment.
   ======================================== */

const Arrival = (function () {
  const V = WOL.Arrivals, P = WOL.Pack, N = { on: false };
  const room = () => Cabin.inside && Weather.scene && Weather.scene.S.cabin || null, living = R => /\/sala$/.test(R.room);
  const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const el = make('div', 'good-night party-says arrival-says'), words = make('p'), hint = make('small'), sign = make('p', 'arrival-sign');
  el.setAttribute('role', 'status'); el.append(words, hint); sign.setAttribute('aria-hidden', 'true'); document.body.append(el, sign);

  V.say = kind => { if (!kind) { el.classList.remove('on'); return; } words.textContent = PACK_WORDS.lines[kind]; hint.textContent = PACK_WORDS.home + (q && !q.again && PACK_BEDS[kind] ? ' ' + PACK_WORDS.bed : '') + '  ·  ' + PACK_WORDS.on; el.setAttribute('aria-label', CHARACTERS[kind].name); el.classList.add('on'); };

  let q = null, wish = null, until = 0, soon = 1, told = 0;
  function begin(R, kind, again) {
    if (!R.play('arrival', { kind, again })) return false;
    q = { kind, again, room: R.room }; N.on = true; sign.classList.remove('on'); if (document.activeElement) document.activeElement.blur(); return true;
  }
  N.due = function (R, dt) {
    if (wish && performance.now() > until) wish = null;
    if (wish) { if (!living(R)) { Cabin.go(R.room.split('/')[0] + '/sala'); return false; } const k = wish; wish = null; return begin(R, k, true); }
    if (!living(R) || !P.ready() || R.view !== 'room') { soon = 0.7; return false; } if ((soon -= dt) > 0) return false; soon = 0.7;
    return begin(R, P.next(), false);
  };
  N.tick = function () { const R = room(); if (!q || !R || R.room !== q.room || R.playing !== 'arrival') N.stop(); };
  N.next = function () { if (V.closing()) N.stop(); };
  N.leave = function () { if (q && q.again || V.closing()) N.stop(); };         // Escape: what she only watches once more may end at any time
  N.stop = function () {
    if (!N.on) return; const was = q, R = room(), seen = V.closing(); N.on = false; q = null; soon = 1.5;
    // The room was built again, or left, in the middle of it: it begins again. Once the name has stood there, whoever came has come
    if (R && R.playing) R.stop(); V.run = null; V.say(null); if (seen && !was.again && P.next() === was.kind && P.ready()) P.welcome(was.room);
    Cabin.arrivalOver();
  };
  N.again = function (kind) {
    Panels.close(); wish = kind; until = performance.now() + 25000; if (Cabin.inside) { if (Cabin.decorating) Cabin.decorate(false); return; }
    Cabin.enter(Weather.current === 'sunny-bliss' && GameState.setting('casa-sol', false) ? 'sol' : undefined); if (!WOL.themes.cabin) wish = null;
  };

  // "Alguien ronda por aquí...": over the bowl when she comes in, and whenever she points at it
  Weather.overlays.push({ update(S) {
    const R = room(), k = P.next(), at = R && k && living(R) && Cabin.mine && !Cabin.busy && !Panels.current && R.view === 'room' && !R.map && !Cabin.decorating ? R.doorBox('pack-bowl') : null;
    if (!at) { if (sign.shown) { sign.shown = false; sign.classList.remove('on'); } V.warm = 0; told = R && R.room === told.room ? told : 0; return; }
    if (!told || told.room !== R.room || told.k !== k) told = { room: R.room, k, t: 0 }; told.t += S.dt;
    const m = S.pointer, over = !!m && m.inside !== false && m.x >= at.x - 2 && m.x <= at.x + at.w + 2 && m.y >= at.y - 3 && m.y <= at.y + at.h + 1; V.warm += ((over ? 1 : 0) - V.warm) * Math.min(1, S.dt * 9);
    const on = over || told.t > 2.2 && told.t < 11; if (on) { const r = Weather.renderer, px = r.cw / r.dpr, py = r.ch / r.dpr, w = sign.offsetWidth; sign.style.left = Math.round(Math.max(12, Math.min(innerWidth - w - 12, (at.x + at.w / 2) * px - w / 2))) + 'px'; sign.style.top = Math.round((at.y - 5.6) * py - sign.offsetHeight) + 'px'; if (sign.textContent !== PACK_WORDS.title) sign.textContent = PACK_WORDS.title; }
    if (on !== !!sign.shown) { sign.shown = on; sign.classList.toggle('on', on); }
  } });
  return N;
})();
