/* ========================================
   UI / CABIN
   The way into the cabin of "Cabaña Nevada", the way out, and decorating.
   The room itself is a theme: js/themes/cabin.js.

     Cabin.enter()     from anywhere. From the snow the picture walks up to the
                       door first; a click skips that
     Cabin.leave()     back to the weather she came from
     Cabin.inside      true while she is in there
     Cabin.decorate(true | false, id)      id: show this thing in the box

   Decorating works with the mouse, with a finger and with the keyboard:
     D starts it, Escape is done
     L calls somebody, Tab goes from one to the next (js/ui/family.js)
     M opens the map of the house (js/ui/house-map.js), [ and ] go to the room
     before and after
     the arrows, A / D or Q / E go to the next wall; down: the floor, up: back
     drag a thing; or click one in the box and click where it goes; or choose
     it with Enter and use the arrows (Shift: farther), R turns it, Delete
     puts it into the box
     Ctrl+Z / Ctrl+Shift+Z, or Z / Shift+Z, up to 20 steps back and forth
   Papers and floors are dragged onto a wall or the floor, a style keeps the
   whole arrangement of the room under a name.
   Every change is saved at once with GameState. Nothing in here runs while she
   is somewhere else.
   ======================================== */

const Cabin = (function () {
  const { FrameBuffer, clamp, lerp, smooth, damp } = WOL;
  const C = { inside: false, decorating: false };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const room = () => C.inside && Weather.scene && Weather.scene.S.cabin || null;
  const roomNow = () => { const R = room(); return R ? R.room : 'nieve/sala'; };
  const hallOf = () => { const h = roomNow().split('/')[0]; return h + '/' + (HOUSES[h].start || 'sala'); };       // the living room of the house she is in
  const cell = (x, y) => Weather.renderer.toCells(x, y);

  /* ---------- In and out ----------
     A short film: the finished picture is taken as it is and drawn larger, so
     its characters come closer. It lies under the dissolve, which then burns
     it away like any other weather. */

  const WALK = 3.2, OUT = 0.8, BACK = 2.5;
  let film = null, back = 'love-snow', from = 'nieve', held = false, copy = null;

  // Each house stands in a weather of its own, and one walks up to it there
  const LAND = { nieve: 'love-snow', sol: 'sunny-bliss' };
  C.enter = function (house) {
    if (film || C.inside || !WOL.themes.cabin || !Weather.scene) return;
    if (house === 'sol') return enterSun();
    back = Weather.current; from = 'nieve'; WOL.CabinRoom.where = 'nieve/sala'; 
    // Everybody is where they are. Whoever ran about in the snow comes home later, through the front door
    WOL.Household.wake();
    hold({});
    if (Weather.current !== 'love-snow' || still.matches) { Weather.start('cabin'); return; }
    film = { kind: 'in', t: 0, long: WALK, creak: false };
  };
  function enterSun() {
    const first = !GameState.setting('casa-sol', false), all = back = Weather.current; from = 'sol'; WOL.CabinRoom.where = 'sol/sala'; if (first) GameState.set('casa-sol', true);
    // The first time nobody is here yet. One of them and an animal or two get curious and walk over, each when they feel like it
    const H = WOL.Household; H.wake(); if (first) { const mix = l => l.slice().sort(() => Math.random() - 0.5); mix(['he', 'she']).slice(0, H.apart ? 1 : 0).concat(H.apart ? [] : ['two'], mix(WOL.Pack.list()).slice(0, 2)).forEach((u, i) => H.call(u, 'sol/sala', 12 + i * 30 + Math.random() * 40)); }
    hold({}); if (all !== 'sunny-bliss' || still.matches) { Weather.start('cabin'); return; }
    film = { kind: 'in', t: 0, long: WALK, creak: false };
  }
  /* From a weather straight to the map of the house (the little house in the dock). What waits
     for her in the living room comes first, and `Volver` leads back to where she was */
  let mapSoon = false, visiting = false;
  C.openMap = function () {
    if (film || mapSoon || C.inside || !WOL.themes.cabin || !Weather.scene || Weather.current === 'cabin') return;
    back = Weather.current; from = back === 'sunny-bliss' && GameState.setting('casa-sol', false) ? 'sol' : 'nieve'; WOL.CabinRoom.where = from + '/sala';
    WOL.Household.wake(); hold({}); mapSoon = true; Weather.start('cabin');
  };
  // Straight into one room, from a weather or from another room (js/ui/story.js)
  C.visit = function (name) {
    if (C.inside) return C.go(name); if (film || mapSoon || !WOL.themes.cabin || !Weather.scene || Weather.current === 'cabin') return false;
    back = Weather.current; from = name.split('/')[0]; WOL.CabinRoom.where = name; WOL.Household.wake(); hold({}); Weather.start('cabin'); return true;
  };
  function toMap(R) {
    if (!R || film || Shell.holder() !== 'cabin' || Weather.cover) return;
    if (tour.step || due(R) || WOL.Pack.ready()) { mapSoon = false; return; }
    visiting = true; C.map(true); if (mapOn) mapSoon = false; else visiting = false;
  }
  function goBack() { visiting = false; shut(); hold({}); film = { kind: 'out', t: OUT - 0.34, long: OUT, plain: true }; }
  C.follow = u => { hers.unit = hers.who = u; hers.on = true; };
  C.leave = function () {
    if (!C.inside || film || SCENE[tour.step]) return;
    if (C.decorating) C.decorate(false);
    const now = roomNow().split('/')[0]; if (now !== from) back = LAND[now];         // she went over to the other house in the meantime
    hold({});                                    // the keys go out before they change places
    film = { kind: 'out', t: 0, long: OUT };
    const S = Weather.scene.S; S.sound('door', { x: 0.2 });
  };

  function hold(keep) { held = true; Shell.takeOver('cabin', keep); }
  function letGo() { if (held) { held = false; Shell.giveBack('cabin'); } }

  /* ---------- Doors ----------
     An open one leads on. A closed one shows its lock, and takes hearts */

  const asks = { door: null, seen: 0, later: null, wait: 0 };
  C.go = function (name, following, guest) {
    if (SCENE[tour.step]) return false;                      // what is going on goes on
    const R = room(); if (!R || film || C.decorating || !R.visit(name, following ? hers.unit : guest || null)) return false;
    if (!following) hers.on = false;
    if (tour.step === 'party') Party.stop(); if (GameState.setting('cabin-opening', '') === name) GameState.keep('cabin-opening', '');
    if (mapOn) { mapOn = false; HouseMap.close(); keys(); }
    shut(); el.views.querySelector('[data-view="room"]').lastChild.textContent = R.name; return true;
  };
  C.knock = function (door) {
    if (film || C.decorating || tour.step) return;
    const q = WOL.Doors.state(door), S = Weather.scene.S; S.sound('door', { x: 0.5 });
    if (!q.locked) { if (GameState.setting('cabin-opening', '') === door.to) openUp(door.to); else C.go(door.to); return; }
    asks.door = door; lockCard(true); placeCard();
  };
  function shut() { asks.door = null; asks.later = null; asks.pour = null; }
  // The bowl by the front door: the same card, for whoever is prowling outside (js/engine/pack.js)
  const BOWL = { key: 'pack-bowl', bowl: true };
  C.bowl = function () { const R = room(); if (!R || film || C.decorating || tour.step || mapOn || !WOL.Pack.next() || !R.doorBox(BOWL.key)) return; Weather.scene.S.sound('cup', { x: 0.2 }); asks.door = BOWL; lockCard(true); placeCard(); };
  // From anywhere in the house: into the living room, and there the card opens
  C.toBowl = function () { const R = room(); if (!R || film || C.decorating || tour.step || !WOL.Pack.next()) return; hers.on = false; if (!/\/sala$/.test(R.room)) C.go(R.room.split('/')[0] + '/sala'); else if (R.view !== 'room') look('room'); asks.later = BOWL; asks.wait = /\/sala$/.test(R.room) && R.view === 'room' ? 0.35 : 0.9; };

  /* ---------- The map of the house ---------- */

  let mapOn = false;
  function keys() { el.deco.hidden = el.call.hidden = mapOn; el.map_.lastChild.textContent = mapOn ? 'Volver' : 'Mapa'; el.map_.setAttribute('aria-pressed', mapOn); if (!mapOn) visiting = false; el.leave.hidden = visiting; }
  C.map = function (on) {
    const R = room(); if (!R || film || C.decorating || on === mapOn || tour.step) return;
    if (!on && visiting && !sending) { goBack(); return; }
    shut(); if (on) R.mapOf = null; R.map = on; if (R.map !== on) return;
    mapOn = on; keys(); sound('paper', 0.5);
    if (on) { HouseMap.open(R, n => { if (!sending) return choose_(n); const L = GameState.lock(n), q = sending; if (!(L.open && L.built)) { sound('switch', 0.5); return; } sending = null; C.map(false); q.done(n); }); focusSoon = null; aimAt = byKey ? R.room : ''; byKey = false; } else { if (sending) { const q = sending; sending = null; q.done(null); } HouseMap.close(); el.map_.focus({ preventScroll: true }); }
  };
  // js/ui/good-night.js has the house: the map open, the keys gone, every touch is its own
  C.night = function (on) {
    if (!on) { if (tour.step === 'night') tour.step = ''; return true; }
    const R = room(); if (!R || film || C.decorating || tour.step || Shell.holder() !== 'cabin') return false;
    if (!still.matches && !mapOn) { C.map(true); if (!mapOn) return false; } shut(); hers.on = false; tour.step = 'night'; return true;
  };
  C.closeMap = function () { const R = room(); mapOn = false; HouseMap.close(); keys(); if (R) R.map = false; };
  // Somebody else picks from the map: `Ve a…`. It closes with where they go, or with null
  let sending = null; C.sending = () => !!sending;
  C.pickRoom = function (title, done) { if (mapOn) return; sending = { title, done }; C.map(true); if (!mapOn) sending = null; else HouseMap.title(title); };
  // She picks a room. Is it closed, she gets to its door
  function choose_(name) {
    if (tour.step) return skip();
    const R = room(), L = GameState.lock(name), [h, r] = name.split('/'), H = HOUSES[h], open = L.open && L.built, to = open ? name : h + '/' + H.doors.find(q => q.b[0] === r).a[0];
    HouseMap.dive(name); mapOn = false; keys(); hers.on = false; if (to === R.room) R.map = false; else { R.visit(to); el.views.querySelector('[data-view="room"]').lastChild.textContent = R.name; }
    sound('door', 0.5); if (!open) { asks.later = WOL.Doors.of(to).find(d => d.to === name); asks.wait = 0.75; } el.map_.focus({ preventScroll: true });
  }
  // The room before or after this one, among those that are open
  function stroll(d) {
    const R = room(), h = R.room.split('/')[0], all = [].concat(...HOUSES[h].floors).map(r => h + '/' + r).filter(n => { const L = GameState.lock(n); return L.open && L.built; });
    C.go(all[(all.indexOf(R.room) + d + all.length) % all.length]);
  }

  /* ---------- Going after somebody ----------
     Whoever is touched, or walks to a door, can be followed. Then the picture
     goes from room to room with them, until she has seen enough */

  const hers = { unit: null, on: false, left: 0 }, THEM = { two: 'los dos', he: 'él', she: 'ella' };
  const callThem = u => THEM[u] || CHARACTERS[u].name;
  function watch(dt) {
    const R = room(); if (!R || C.decorating || film || mapOn || tour.step) { want.follow = 0; return; }
    const H = WOL.Household, t = R.touched, out = R.leaver;
    if (t && typeof Family !== 'undefined') Family.choose(t);
    if (hers.on) {
      let u = hers.who && H.where(hers.who) ? hers.unit = hers.who : hers.unit; if (!H.where(u)) u = hers.unit = u === 'two' ? 'he' : 'two';                // they parted, or found each other again
      const at = H.where(u); if (at !== R.room && !asks.door) C.go(at, true);
    } else {
      if (t) { hers.unit = hers.who = t; hers.left = 6; } else if (out && (hers.left <= 0 || hers.unit === out)) { hers.unit = hers.who = out; hers.left = 4.5; }
      hers.left -= dt;
    }
    want.follow = (hers.on || hers.left > 0) && !(typeof Family !== 'undefined' && Family.open) ? 1 : 0; if (!want.follow) return;
    const text = (hers.on ? 'Siguiendo a ' : 'Seguir a ') + callThem(hers.unit); if (el.follow.lastChild.textContent !== text) { el.follow.lastChild.textContent = text; el.follow.setAttribute('aria-pressed', hers.on); el.follow.title = hers.on ? 'Quedarse aquí' : ''; }
  }
  // The little card at a closed door
  function lockCard(focus) {
    const d = asks.door; el.lock.setAttribute('aria-label', d.bowl ? PACK_WORDS.title : 'La puerta'); el.lock.classList.toggle('bowl', !!d.bowl);
    if (d.bowl) {
      const P = WOL.Pack, k = P.next(), need = P.need(k), left = P.left(), much = Math.min(left, GameState.hearts);
      el.lockName.textContent = PACK_WORDS.title; el.lockText.textContent = PACK_WORDS.traces[k] + ' ' + PACK_WORDS.bowl.replace('{has}', need - left).replace('{need}', need) + (GameState.hearts || !left ? '' : ' ' + PACK_WORDS.none);
      el.lockBar.hidden = false; el.lockBar.firstChild.style.width = Math.round((need - left) / Math.max(1, need) * 100) + '%'; el.lockSome.hidden = much < 1 || much <= 10 && !asks.pour; el.lockAll.hidden = much < 1; el.lockAll.lastChild.textContent = (much >= left ? PACK_WORDS.all : PACK_WORDS.some).replace('{n}', much);
      if (focus) (el.lockAll.hidden ? el.lockShut : el.lockAll).focus({ preventScroll: true }); return;
    }
    const L = GameState.lock(d.to), left = L.need - L.has, much = Math.min(left, GameState.hearts);
    el.lockName.textContent = L.secret ? '???' : d.name;
    el.lockText.textContent = !L.built ? (L.secret ? 'Algo se está preparando aquí adentro. Todavía no se puede ver.' : 'Todavía la están arreglando. Muy pronto.') : L.secret ? 'Nadie sabe cuántos corazones pide.' : 'Tiene ' + L.has + ' de ' + L.need + ' corazones.' + (GameState.hearts ? '' : ' Ahora no te queda ninguno.');
    el.lockBar.hidden = !L.built; el.lockBar.firstChild.style.width = Math.round(L.has / Math.max(1, L.need) * 100) + '%';
    el.lockSome.hidden = !L.built || much < 1 || much <= 10 && !asks.pour; el.lockAll.hidden = !L.built || much < 1;
    el.lockAll.lastChild.textContent = L.secret ? 'Poner ' + much : much >= left ? 'Llenar el candado (' + much + ')' : 'Poner los ' + much;
    if (focus) (el.lockAll.hidden ? el.lockShut : el.lockAll).focus({ preventScroll: true });
  }
  // Held down they keep running, faster and faster
  function pour(dt) {
    const q = asks.pour; if (!q) return; if (!asks.door || q.b.hidden || document.hidden) { asks.pour = null; return; }
    if ((q.t += dt) < 0.4) return; q.owe += (14 + 26 * (q.t - 0.4)) * dt; const n = Math.floor(q.owe); if (n < 1) return; q.owe -= n; q.run = true; give(n, q);
  }
  function give(n, held) {
    const d = asks.door; if (d && d.bowl) {
      const P = WOL.Pack, in_ = P.fill(n); if (!in_) return; if (WOL.Arrivals) WOL.Arrivals.pour(Weather.scene.S, in_); if (!held || (held.said = (held.said || 0) + 1) % 5 === 1) sound('cup', 0.2);
      if (P.ready()) { shut(); el.call.focus({ preventScroll: true }); } else lockCard(); return;
    }
    if (!d || !GameState.fill(n, d.to)) return;
    if (!held || (held.said = (held.said || 0) + 1) % 5 === 1) sound('cup', 0.5);
    if (GameState.lock(d.to).open) { shut(); GameState.keep('cabin-opening', d.to); tour.step = 'lock'; tour.door = d; if (still.matches || !room().play('lock', d.key)) skip(); } else lockCard();
  }

  /* ---------- First times ----------
     In each house a note says welcome, and every room has a small one of its own
     (js/data/letters.js). They come one at a time, after whatever happens there the first
     time, and she goes wherever she likes: nobody takes her anywhere. And every lock that
     gets full opens with a small scene. Nothing she touches cuts any of them short (SCENE):
     they play to the end, and a letter stays until it has been read. Closed in the middle, they
     come again: a letter is hers only once it was read, and `cabin-opening` remembers the room
     whose first moment is still to come.
     Which notes she has: the setting `notas-casa`, { 'nieve/cocina': 1, ... } */

  const tour = { step: '', door: null, note: '', at: '', told: false, wait: 0, lead: 0, gift: false }, BED = 'nieve/dormitorio';
  const SCENE = { letter: 1, read: 1, lock: 1, open: 1, gift: 1, arrival: 1 }; let hushed = false, between = false;
  const noteText = id => typeof LETTERS !== 'undefined' && typeof LETTERS[id] === 'string' && !!LETTERS[id].trim();
  // Who read the letter of the bedroom when it still came with the living room has that one already
  const kept = () => { const q = GameState.setting('notas-casa', {}); return q && typeof q === 'object' && !Array.isArray(q) ? q : {}; }, found = id => !!kept()[id] || id === BED && GameState.letter('dormitorio') === 'read';
  C.notes = () => typeof LETTERS === 'undefined' ? [] : Object.keys(LETTERS).filter(id => noteText(id) && found(id));
  function due(R) { const h = R.room.split('/')[0]; return [h, R.room].find(id => noteText(id) && !found(id)) || ''; }
  function guide(dt) {
    // While a scene lasts there is nothing to press, and the song waits: Shell.scene(). Between a door that opens and the note of that room nothing comes back
    const R = room(), more = hushed && !tour.step && R && !film && !tour.told && !LoveNotes.open && !Panels.current && !!due(R), scene = C.inside && !film && (!!tour.step || more); between = !!more;
    if (hushed !== scene) { hushed = scene; Shell.scene('cabin', scene); }
    if (R && tour.step === 'read' && !LoveNotes.open) noted();
    if (!R || film || C.decorating || Panels.current) return;
    const free = !mapOn && !asks.door && !asks.later && !sending && Shell.holder() === 'cabin';
    if (!tour.step && free && typeof Party !== 'undefined' && Party.due(R, dt)) { tour.step = 'party'; hers.on = false; return; }
    // The bowl is full: nothing comes before that, only somebody who stands still for a moment
    if (!tour.step && free && !LoveNotes.open && typeof Arrival !== 'undefined') { if (Arrival.due(R, dt)) { tour.step = 'arrival'; hers.on = false; if (typeof Family !== 'undefined') Family.toggle(false); return; } if (WOL.Pack.ready() && /\/sala$/.test(R.room)) return; }
    if (tour.at !== R.room) { tour.at = R.room; tour.told = false; tour.wait = 1.5; }
    if (!tour.step) {
      if (GameState.letter('dormitorio') === 'new' && found('nieve') && ajar(R, dt, free)) return;
      if (!free || tour.told || LoveNotes.open || typeof Family !== 'undefined' && Family.open) return;
      const id = due(R); if (!id || (tour.wait -= dt) > 0) return;
      // The long ones come down in an envelope
      tour.note = id; tour.told = true; tour.step = 'letter'; hers.on = false; if (still.matches || id.includes('/') && id !== BED || !R.play('letter')) skip();
      return;
    }
    if (tour.step === 'night') GoodNight.tick(dt); else if (tour.step === 'party') Party.tick(dt); else if (tour.step === 'arrival') Arrival.tick();
    else if (tour.step === 'read') { if (!LoveNotes.open) noted(); }
    else if (R.playing === 'done') skip();
    // The window changed its size, and the room was built again: once more from the beginning
    else if (!R.playing && !(tour.step === 'letter' ? R.play('letter') : tour.step === 'open' ? R.play('open') : R.play(tour.step, (tour.door || {}).key))) skip();
  }
  // Until she has seen the bedroom, the way there stands open
  function ajar(R, dt, free) {
    const to = R.room === 'nieve/altillo' ? BED : R.room === 'nieve/sala' && (tour.lead -= dt) > 0 ? 'nieve/pasillo' : '', d = to && R.doors().find(d => d.to === to); if (!d) return false;
    if (to === BED && !tour.gift && free && !still.matches) { if ((tour.wait -= dt) > 0) return true; tour.gift = true; if (R.play('gift', d.key)) { tour.step = 'gift'; tour.door = d; return true; } }
    if (to !== BED || tour.gift || still.matches) d.hold = 1; return false;
  }
  // She has read it. Whatever took it away before that: it comes again
  function noted() {
    const id = tour.note; tour.step = tour.note = ''; if (!id) return; if (!LoveNotes.wasRead) { tour.told = false; tour.wait = 1.5; return; }
    GameState.set('notas-casa', Object.assign(kept(), { [id]: 1 })); if (id === BED) GameState.readLetter('dormitorio');
    // Light under the door to the hall, and hearts that show the way. If somebody small lives here already, she runs ahead
    if (id === 'nieve' && GameState.letter('dormitorio') === 'new') { tour.lead = 14; const R = room(), d = R && R.doors().find(d => d.to === 'nieve/pasillo'); if (d && WOL.Arrivals) WOL.Arrivals.beckon(Weather.scene.S, d.key); if (R && WOL.Pack.has('pup')) R.away('pup', 'nieve/altillo'); }
  }
  // What she touches does nothing: only the good night goes on with a touch, and an arrival once the name stands there
  const waits = () => !!SCENE[tour.step] && tour.step !== 'arrival';
  // On to what comes next
  function skip() {
    const R = room(), step = tour.step, S = Weather.scene.S; if (!R) { tour.step = ''; return; }
    if (step === 'night') { GoodNight.next(); return; } if (step === 'party') { Party.stop(); return; } if (step === 'arrival') { Arrival.next(); return; }
    R.stop();
    if (step === 'open' || step === 'gift') { tour.step = ''; tour.door = null; if (step === 'open') GameState.keep('cabin-opening', ''); } else if (step === 'letter') { tour.step = 'read'; if (!LoveNotes.show(S.cols / 2, S.rows * 0.4, S, 'letter:' + tour.note)) { LoveNotes.wasRead = true; noted(); } }
    else if (step === 'lock') { const to = tour.door.to; tour.step = ''; openUp(to); }
  }
  // In for the first time: that room has something to show
  function openUp(to) {
    const O = still.matches ? null : WOL.Openings.of[WOL.Openings.keyOf(to)]; if (O && O.guest && !(O.guest === 'two' ? WOL.Household.apart : !WOL.Pack.has(O.guest))) { WOL.Household.move(O.guest, to); WOL.Household.land(O.guest); } if (C.go(to, false, O ? null : WOL.Household.inside(to).find(u => u !== 'he' && u !== 'she') || null) && O && room().play('open')) { tour.step = 'open'; tour.door = null; GameState.keep('cabin-opening', to); }
  }
  C.partyOver = () => { if (tour.step === 'party') tour.step = ''; }; C.arrivalOver = () => { if (tour.step === 'arrival') tour.step = ''; };
  Object.defineProperty(C, 'busy', { get: () => !!(tour.step || asks.door || film) }); Object.defineProperty(C, 'scene', { get: () => !!SCENE[tour.step] });      // something is going on that she only watches
  // It stands beside its door, on the side where there is room
  function placeCard() {
    const R = room(), S = Weather.scene.S, r = Weather.renderer, q = R && R.doorBox(asks.door.key); if (!q) return;
    const px = r.cw / r.dpr, py = r.ch / r.dpr, w = el.lock.offsetWidth, h = el.lock.offsetHeight, right = (q.x + q.w) * px + 14, x = right + w < innerWidth - 12 ? right : q.x * px - w - 14;
    el.lock.style.left = Math.round(clamp(x, 12, innerWidth - w - 12)) + 'px'; el.lock.style.top = Math.round(clamp((q.y + q.h * 0.5) * py - h / 2, 12, innerHeight - h - 90)) + 'px';
  }

  let viewNow = 'room', byKey = false, aimAt = '';
  function arrive() {
    const again = C.inside;
    C.inside = true;
    if (!held) hold({ dock: true, sound: true, music: true }); else if (!again && Shell.holder() === 'cabin') hold({ dock: true, sound: true, music: true });
    if (again && mapOn) { mapOn = false; HouseMap.close(); keys(); }
    if (!again) { document.body.classList.add('in-cabin'); listen(true); GameState.reward('cabin'); }
    // The window changed its size: the room was built again
    if (C.decorating) { carry = press = null; const R = room(); R.still(true); if (viewNow !== 'room') look(viewNow, true); R.pick(chosen); fill(); say(); }
  }
  function gone() {
    if (!C.inside) return;
    if (C.decorating) C.decorate(false);
    if (tour.step === 'night') GoodNight.stop(); if (typeof Party !== 'undefined') Party.gone(); if (typeof Arrival !== 'undefined') Arrival.stop(); C.inside = hushed = between = false; Shell.scene('cabin', false); carry = press = null; shut(); tour.step = tour.note = tour.at = ''; tour.lead = 0; mapOn = mapSoon = false; HouseMap.close(); keys(); hers.on = false; hers.left = 0;
    document.body.classList.remove('in-cabin');
    listen(false);
  }

  function steps(dt) {
    const q = film;
    if (!q) return;
    q.t += dt;
    const S = Weather.scene.S;
    if (q.kind === 'in') {
      if (Weather.current !== back) { film = null; return; }
      const u = q.t / q.long;
      if (S.hearth) S.hearth.flare = Math.max(S.hearth.flare, 0.5 * u);
      if (u > 0.46 && S.pair) S.pair.gate = 1;                              // the same door the two of them use in a blizzard
      if (u > 0.44 && !q.creak) { q.creak = true; S.sound('oar', { x: 0.5, power: 0.4 }); }
      if (u >= 1) { film = null; Weather.start('cabin'); }
    } else if (q.kind === 'out') {
      if (!C.inside) { film = null; return; }
      // The letter has to be on its way back before the snow looks for its place
      if (q.t > q.long - 0.3) letGo();
      if (q.t >= q.long) {
        film = !q.plain && back === LAND[roomNow().split('/')[0]] && !still.matches ? { kind: 'back', t: 0, long: BACK } : null;
        Weather.start(WOL.themes[back] ? back : 'love-snow');
      }
    } else if (q.t >= q.long || Weather.current !== back) film = null;
  }

  // Where the door is and how close one can get, in units of the running scene
  function door(S) {
    const P = S.P;
    if (Weather.current === 'cabin') { const R = WOL.CabinRoom.DOOR; if (R.none) return { x: S.W / 2, y: S.H * 0.5, z: 1.5 }; return { x: P.X(R.x, 0) - S.cam, y: P.Y(R.high * 0.5, 0), z: 2.1 }; }
    const H = S.villa; if (H) return { x: H.door.x, y: H.door.y, z: clamp(S.H * 0.52 / H.door.high, 3.5, 12) };
    if (!P || !P.door) return { x: S.W / 2, y: S.H / 2, z: 5 };
    const D = P.door, high = D.b[1] - D.a[1];
    return { x: (D.a[0] + D.b[0]) / 2 + high * 0.2, y: (D.a[1] + D.b[1]) / 2, z: clamp(S.H * 0.52 / high, 3.5, 9) };
  }

  function project(fb, S) {
    const q = film, D = door(S), u = clamp(q.t / q.long, 0, 1);
    let z, w, glow, wide, tint = [1, 0.7, 0.38];
    if (q.kind === 'in') { const e = u * u * (3 - 2 * u); w = smooth(0, 0.8, u); z = Math.exp(Math.log(D.z) * (0.35 * u * u + 0.65 * e)); glow = 0.88 * Math.pow(smooth(0.42, 1, u), 1.6); wide = 0.16 + 0.5 * smooth(0.5, 1, u); }
    else if (q.kind === 'out') { const e = smooth(0, 1.15, u); w = e; z = Math.exp(Math.log(D.z) * e); glow = 0.35 * e; wide = 0.3; tint = [0.4, 0.55, 0.95]; }
    else { const e = 1 - Math.pow(1 - u, 3); w = 1 - smooth(0.1, 1, u); z = Math.exp(Math.log(D.z * 0.62) * (1 - e)); glow = 0.6 * Math.pow(1 - u, 2.2); wide = 0.36; }
    const { cols, rows } = fb, a = S.aspect;
    if (!copy || copy.n !== fb.n) copy = new FrameBuffer(cols, rows, fb.atlas);
    const A = copy, cx = clamp(lerp(S.W / 2, D.x, w), S.W / 2 / z, S.W - S.W / 2 / z), cy = clamp(lerp(S.H / 2, D.y, w), S.H / 2 / z, S.H - S.H / 2 / z);
    A.copyFrom(fb);
    // Light first where the door is now
    const gx = (D.x - cx) * z + S.W / 2, gy = (D.y - cy) * z + S.H / 2, R = Math.hypot(S.W, S.H) * wide, soft = clamp(z - 1, 0, 1);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      const x = (c + 0.5 - S.W / 2) / z + cx, x0 = clamp(Math.floor(x - 0.5), 0, cols - 1), x1 = Math.min(cols - 1, x0 + 1), fx = clamp(x - 0.5 - x0, 0, 1);
      for (let e = 0; e < 2; e++) {
        const y = (((r + 0.25 + e * 0.5) * a - S.H / 2) / z + cy) / a * 2 - 0.5, y0 = clamp(Math.floor(y), 0, rows * 2 - 1), y1 = Math.min(rows * 2 - 1, y0 + 1), fy = clamp(y - y0, 0, 1);
        const i0 = (y0 >> 1) * cols, i1 = (y1 >> 1) * cols, p = y0 & 1 ? A.lr : A.br, p2 = y0 & 1 ? A.lg : A.bg, p3 = y0 & 1 ? A.lb : A.bb, n = y1 & 1 ? A.lr : A.br, n2 = y1 & 1 ? A.lg : A.bg, n3 = y1 & 1 ? A.lb : A.bb;
        const k00 = (1 - fx) * (1 - fy), k10 = fx * (1 - fy), k01 = (1 - fx) * fy, k11 = fx * fy;
        const red = p[i0 + x0] * k00 + p[i0 + x1] * k10 + n[i1 + x0] * k01 + n[i1 + x1] * k11, green = p2[i0 + x0] * k00 + p2[i0 + x1] * k10 + n2[i1 + x0] * k01 + n2[i1 + x1] * k11, blue = p3[i0 + x0] * k00 + p3[i0 + x1] * k10 + n3[i1 + x0] * k01 + n3[i1 + x1] * k11;
        if (e) { fb.lr[i] = red; fb.lg[i] = green; fb.lb[i] = blue; } else { fb.br[i] = red; fb.bg[i] = green; fb.bb[i] = blue; }
      }
      const j = clamp(Math.floor(((r + 0.5) * a - S.H / 2) / z / a + cy / a), 0, rows - 1) * cols + clamp(Math.floor(x), 0, cols - 1);
      fb.gl[i] = A.gl[j]; fb.ir[i] = A.ir[j]; fb.ig[i] = A.ig[j]; fb.ib[i] = A.ib[j]; fb.ia[i] = A.ia[j] * (1 - 0.35 * soft); fb.glow[i] = A.glow[j]; fb.cov[i] = fb.lov[i] = 1;
      if (glow > 0.01) {
        const d = Math.hypot(c + 0.5 - gx, (r + 0.5) * a - gy) / R, l = glow * Math.exp(-d * d * 1.6);
        // Mixed in, not added: it stays the colour of a fire and never turns white
        if (l > 0.01) { const m = Math.min(0.9, l), h = 1 + 0.12 * smooth(0.6, 0, d); for (const [p, v] of [['br', 0], ['bg', 1], ['bb', 2], ['lr', 0], ['lg', 1], ['lb', 2], ['ir', 0], ['ig', 1], ['ib', 2]]) { const a = fb[p]; a[i] += (Math.min(a[i], 1) * 0.35 + tint[v] * h * 0.72 - a[i]) * m; } fb.glow[i] *= 1 - m * 0.7; }
      }
    }
  }

  /* ---------- Buttons and the box of things ---------- */

  const ICON = {
    map: '<path d="M3.8 11 12 4.4l8.2 6.6M5.8 9.6v9.6h12.4V9.6M5.8 14.4h12.4M12 9.8v9.4"/>',
    call: '<path d="M4.6 10v4h3.2l6 3.9V6.1L7.8 10ZM16.8 9.2a4 4 0 0 1 0 5.6M19 6.8a7.4 7.4 0 0 1 0 10.4"/>',
    follow: '<path d="M8.4 5.2c1.3 0 2 1.4 1.9 3-.1 1.4-.8 2.4-1.8 2.4s-1.9-1-2-2.4c-.1-1.6.6-3 1.9-3ZM7 13.2l2.6.2c.1 1.4-.4 2.2-1.3 2.2S7 14.6 7 13.2ZM15.6 8.4c1.3 0 2 1.4 1.9 3-.1 1.4-.8 2.4-1.8 2.4s-1.9-1-2-2.4c-.1-1.6.6-3 1.9-3ZM14.2 16.4l2.6.2c.1 1.4-.4 2.2-1.3 2.2s-1.3-1-1.3-2.4Z"/>',
    leave: '<path d="M13.5 4.5H6.8a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h6.7M10.5 12h9M16.2 8.6l3.4 3.4-3.4 3.4"/>',
    decorate: '<path d="M4 11.2 12 4.6l8 6.6M6.2 9.6v9.2h11.6V9.6M12 16.4c-1.9-1.3-2.7-2.1-2.7-3.1a1.4 1.4 0 0 1 2.7-.5 1.4 1.4 0 0 1 2.7.5c0 1-.8 1.8-2.7 3.1Z"/>',
    box: '<path d="M4.5 8.5h15v10h-15zM4.5 8.5l2-3.5h11l2 3.5M12 5v3.5M9.8 12h4.4"/>',
    turn: '<path d="M12 4.5v15M9 8.2 4.4 16H9ZM15 8.2l4.6 7.8H15Z"/>',
    keep: '<path d="M4.5 12.5v6h15v-6M12 4.5v9M8.4 10.2l3.6 3.6 3.6-3.6"/>',
    undo: '<path d="M9 5.5 4.8 9.7 9 13.9M5.2 9.7h8.6a4.9 4.9 0 0 1 0 9.8H9.5"/>',
    redo: '<path d="M15 5.5l4.2 4.2-4.2 4.2M18.8 9.7h-8.6a4.9 4.9 0 0 0 0 9.8h4.3"/>',
    styles: '<path d="M5 5.5h6.2v13H5zM13.8 5.5H19v5.2h-5.2zM13.8 13.3H19v5.2h-5.2z"/>',
    move: '<path d="M12 4.2v15.6M4.2 12h15.6M9.6 6.6 12 4.2l2.4 2.4M9.6 17.4l2.4 2.4 2.4-2.4M6.6 9.6 4.2 12l2.4 2.4M17.4 9.6l2.4 2.4-2.4 2.4"/>',
    walls: '<path d="M4.5 5.5h15v13h-15zM9 5.5v13M15 5.5v13"/>',
    before: '<path d="M14.5 6 8.8 12l5.7 6"/>',
    after: '<path d="M9.5 6l5.7 6-5.7 6"/>',
    again: '<path d="M5.5 12a6.7 6.7 0 1 0 2.2-5M5 4.6l.5 3.7 3.7-.5"/>'
  };
  const svg = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>';
  const button = (cls, icon, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = (icon ? svg(icon) : '') + '<span></span>'; b.lastChild.textContent = text; b.addEventListener('click', fn); return b; };

  const WALLS = ['left', 'back', 'right'], VIEWS = [['room', 'La sala'], ['left', 'Izquierda'], ['back', 'Fondo'], ['right', 'Derecha'], ['floor', 'Piso']];
  const KINDS = [['all', 'Todo'], ['furniture', 'Muebles'], ['decor', 'Adornos'], ['plants', 'Plantas'], ['cozy', 'Calorcito'], ['pets', 'Mascotas'], ['covers', 'Papeles y suelos']];
  const LINES = { room: 'Arrastra las cosas a donde quieras.', left: 'Cuelga aquí lo que quieras. Las flechas pasan a la otra pared.', right: 'Cuelga aquí lo que quieras. Las flechas pasan a la otra pared.', back: 'La pared del fondo, de frente.', floor: 'El piso desde arriba, para muebles y alfombras.' };
  const SWIPE = { left: 'Desliza para pasar a la otra pared.', right: 'Desliza para pasar a la otra pared.', room: 'Deja el dedo sobre una cosa para moverla.' };
  const SLIM = Object.assign({}, SWIPE, { back: 'Con el teléfono de lado se ve la pared entera.' });
  const coarse = window.matchMedia('(pointer: coarse)');
  const el = {};
  const seen = { bar: 0, tray: 0, views: 0, shelf: 0, lock: 0, map: 0, follow: 0 };       // opacity of each, driven by the clock of the stage
  const want = { bar: 0, tray: 0, views: 0, shelf: 0, lock: 0, map: 0, follow: 0 };
  let open = 'box', chosen = null, carry = null, press = null, asking = false, keysOn = false, fresh = false, told = '', tab = 'all', lately = null;

  function build() {
    el.bar = document.createElement('div'); el.bar.className = 'cabin-bar'; el.bar.dataset.ui = '';
    el.leave = button('cabin-key', 'leave', 'Salir', () => C.leave());
    el.deco = button('cabin-key', 'decorate', 'Decorar', () => C.decorate(true));
    el.map_ = button('cabin-key', 'map', 'Mapa', () => C.map(!mapOn)); el.map_.setAttribute('aria-pressed', 'false');
    el.call = button('cabin-key', 'call', 'Llamar', () => { if (typeof Family !== 'undefined') Family.toggle(); }); el.call.setAttribute('aria-expanded', 'false');
    el.bar.append(el.leave, el.map_, el.call, el.deco); C.callKey = el.call;
    el.follow = button('pill cabin-follow', 'follow', '', () => { hers.on = !hers.on; hers.left = 3; if (!hers.on) want.follow = 0; }); el.follow.dataset.ui = '';
    el.map = HouseMap.el; HouseMap.other = h => { const R = room(); if (R) R.mapOf = h; sound('paper', 0.5); }; document.body.append(el.map, el.follow); el.follow.inert = true;

    el.tray = document.createElement('section'); el.tray.className = 'cabin-tray'; el.tray.dataset.ui = ''; el.tray.setAttribute('aria-label', 'Decorar la cabaña');
    el.say = document.createElement('p'); el.say.className = 'hint cabin-say'; el.say.setAttribute('aria-live', 'polite');
    el.acts = document.createElement('div'); el.acts.className = 'cabin-acts';
    const small = (icon, name, fn) => { const b = button('pill small', icon, '', fn); b.setAttribute('aria-label', name); b.title = name; return b; };
    el.undo = small('undo', 'Deshacer', () => travel(past, future)); el.redo = small('redo', 'Rehacer', () => travel(future, past));
    el.boxed = button('pill', 'box', 'Inventario', () => { if (aside && chosen) { choose(null); open = 'box'; } else open = open === 'box' ? '' : 'box'; shelf(); });
    el.style = button('pill', 'styles', 'Estilos', () => { open = open === 'styles' ? '' : 'styles'; shelf(); });
    el.move = button('pill', 'move', 'Cambiar de sitio', e => { if (chosen) lift({ key: chosen, x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2, sticky: true }); });
    el.walls = button('pill', 'walls', 'En todas las paredes', () => { if (lately) wear(lately.id, WALLS); });
    el.back = button('pill', 'undo', 'Restaurar como estaba', () => { change(() => apply(before)); });
    el.turn = button('pill', 'turn', 'Voltear', () => turn());
    el.keep = button('pill', 'keep', 'Guardar', () => putAway());
    el.again = button('pill', 'again', 'Volver a empezar', () => { asking = true; say(); el.yes.focus({ preventScroll: true }); });
    el.yes = button('pill main', '', 'Sí, de nuevo', () => { asking = false; chosen = null; room().pick(null); change(() => GameState.resetRoom(roomNow())); say(); sound('place', 0.5); el.done.focus({ preventScroll: true }); });
    el.no = button('pill', '', 'Mejor no', () => { asking = false; say(); el.done.focus({ preventScroll: true }); });
    el.done = button('pill main', '', 'Listo', () => C.decorate(false));
    el.acts.append(el.undo, el.redo, el.walls, el.turn, el.move, el.keep, el.back, el.again, el.style, el.boxed, el.yes, el.no, el.done);
    // Reached with Tab: from here the arrows move things about
    el.keys = document.createElement('button'); el.keys.type = 'button'; el.keys.className = 'cabin-keys'; el.keys.textContent = 'Mover con las flechas';
    el.keys.setAttribute('aria-label', 'Mover las cosas con el teclado. Enter elige otra cosa, las flechas la mueven, R la voltea, Suprimir la guarda.');
    el.keys.addEventListener('click', () => next(1));
    el.keys.addEventListener('focus', () => { keysOn = el.keys.matches(':focus-visible'); if (keysOn && !chosen) next(1); else say(); });
    el.keys.addEventListener('blur', () => { keysOn = false; if (C.decorating) say(); });
    // Above the tray: the box with everything that has no place, or the styles
    el.drawer = document.createElement('div'); el.drawer.className = 'cabin-drawer';
    el.chips = document.createElement('div'); el.chips.className = 'cabin-chips'; el.chips.setAttribute('role', 'group'); el.chips.setAttribute('aria-label', 'Qué enseñar del inventario');
    for (const [id, name] of KINDS) { const b = button('chip', '', name, () => { tab = id; fill(); el.shelf.scrollLeft = 0; }); b.dataset.kind = id; el.chips.append(b); }
    el.sift = Sieve({ label: 'Buscar en el inventario', orders: [['last', 'Lo último que llegó', (a, b) => came.indexOf(b.id) - came.indexOf(a.id)], ['kind', 'Por tipo', null], ['big', 'Lo más grande primero', (a, b) => (b.w || 0) * (b.h || 0) - (a.w || 0) * (a.h || 0)], ['name', 'De la A a la Z', (a, b) => a.name.localeCompare(b.name, 'es')]], change() { fill(); el.shelf.scrollLeft = 0; }, enter() { const b = el.shelf.querySelector('.cabin-thing[data-id]'); if (b) b.focus({ preventScroll: true }); } });
    el.shelf = document.createElement('div'); el.shelf.className = 'cabin-shelf';
    el.wood = button('cabin-thing more', '', 'La madera de siempre', () => wear(null, bare()));
    el.styles = document.createElement('div'); el.styles.className = 'cabin-styles';
    el.none = button('cabin-thing more', '', 'Nada así por aquí. Ver todo otra vez', () => { el.sift.reset(); tab = 'all'; fill(); });
    el.drawer.append(el.chips, el.sift.el, el.shelf, el.styles);
    // Which wall she is looking at
    el.views = document.createElement('nav'); el.views.className = 'cabin-views'; el.views.dataset.ui = ''; el.views.setAttribute('aria-label', 'Qué parte de la sala ver');
    const arrow = (icon, name, d) => { const b = button('cabin-step', icon, '', () => turnWall(d)); b.setAttribute('aria-label', name); return b; };
    el.views.append(arrow('before', 'Pared anterior', -1)); for (const [id, name] of VIEWS) { const b = button('cabin-view', '', name, () => look(id)); b.dataset.view = id; el.views.append(b); } el.views.append(arrow('after', 'Pared siguiente', 1));
    el.lock = document.createElement('section'); el.lock.className = 'cabin-lock'; el.lock.dataset.ui = ''; el.lock.setAttribute('role', 'dialog'); el.lock.setAttribute('aria-label', 'La puerta');
    el.lockName = document.createElement('h2'); el.lockText = document.createElement('p'); el.lockText.setAttribute('aria-live', 'polite'); el.lockBar = document.createElement('div'); el.lockBar.className = 'cabin-lock-bar'; el.lockBar.append(document.createElement('i'));
    const row = document.createElement('div'); row.className = 'cabin-lock-row';
    el.lockAll = button('pill main', '', '', () => give(1e6)); el.lockSome = button('pill', '', PACK_WORDS.ten, () => { if (held10) { held10 = false; return; } give(10); }); el.lockShut = button('pill', '', 'Ahora no', () => { shut(); el.deco.focus({ preventScroll: true }); });
    // A press that lasts: hearts for as long as she likes
    let held10 = false; el.lockSome.title = PACK_WORDS.hold; el.lockSome.addEventListener('pointerdown', e => { if (e.button) return; held10 = false; asks.pour = { b: el.lockSome, t: 0, owe: 0 }; });
    for (const t of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(t, () => { if (!asks.pour) return; held10 = !!asks.pour.run; asks.pour = null; if (asks.door) lockCard(); setTimeout(() => { held10 = false; }, 80); });
    row.append(el.lockAll, el.lockSome, el.lockShut); el.lock.append(el.lockName, el.lockText, el.lockBar, row); el.lock.inert = true; document.body.append(el.lock);
    Shell.pane({ el: el.lock, name: 'cabin-lock', radius: 22, alpha: () => seen.lock * (1 - Shell.value('panel')) }, [-0.06, -0.08, -0.035], 0.2);
    el.more = button('cabin-thing more', '', 'Buscar más cositas en la tiendita', () => Panels.open('shop', tab === 'all' ? {} : { tab }));
    el.tray.append(el.drawer, el.keys, el.say, el.acts);
    document.body.append(el.bar, el.views, el.tray);
    el.tray.inert = el.bar.inert = el.views.inert = true;

    Shell.pane({ el: el.bar, name: 'cabin', radius: 25, alpha: () => seen.bar * (1 - Shell.value('panel')) }, [-0.05, -0.06, -0.02], 0.26);
    // The glass reaches as high as the shelf is open; the page itself is not laid out again for that
    el.reach = { getBoundingClientRect() { const q = el.tray.getBoundingClientRect(), h = el.drawer.offsetHeight * seen.shelf; return { left: q.left, right: q.right, top: q.top - h, bottom: q.bottom, width: q.width, height: q.height ? q.height + h : 0 }; } };
    Shell.pane(el.pane = { el: el.reach, name: 'cabin-tray', radius: 24, alpha: () => seen.tray * (1 - Shell.value('panel')) }, [-0.06, -0.08, -0.035], 0.2);
    Shell.pane({ el: el.views, name: 'cabin-views', radius: 23, alpha: () => seen.views * (1 - Shell.value('panel')) }, [-0.06, -0.08, -0.035], 0.22);

    // Wheel over the shelf moves it sideways
    el.shelf.addEventListener('wheel', e => { if (!e.deltaX && e.deltaY) { el.shelf.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  }

  function show(dt) {
    const mine = C.mine = C.inside && !film && Shell.holder() === 'cabin' && Weather.current === 'cabin' && !SCENE[tour.step] && !between, panel = 1 - Shell.value('panel');
    want.bar = mine && !C.decorating && !tour.step ? 1 : 0; want.tray = want.views = mine && C.decorating ? 1 : 0; want.shelf = want.tray && open && !carry && !asking && !(aside && chosen) ? 1 : 0;
    want.lock = mine && asks.door && !C.decorating ? 1 : 0; want.map = mine && mapOn ? 1 : 0; if (!mine) want.follow = 0;
    for (const k in seen) {
      const v = seen[k];
      seen[k] = still.matches ? want[k] : want[k] > v ? Math.min(want[k], v + dt / 0.3) : Math.max(want[k], v - dt / (k === 'map' ? 0.5 : 0.2));
      const o = seen[k] * (k === 'shelf' ? 1 : panel), node = k === 'shelf' ? el.drawer : el[k];
      if (node.shown === o) continue;
      node.shown = o; node.style.opacity = o; node.style.visibility = o < 0.01 ? 'hidden' : 'visible'; node.inert = want[k] < 1 || o < 0.5;
      const at = Weather.glass.indexOf(el.pane), g = Weather.renderer.glass[at];
      if ((k === 'tray' || k === 'shelf') && g && g.tint === el.pane.tint) { const q = el.reach.getBoundingClientRect(); g.x = q.left; g.y = q.top; g.w = q.width; g.h = q.height; }
    }
  }

  /* ---------- What is in the box ---------- */

  const cards = new Map();        // id -> { el, mini, count }: kept for the next time
  let queue = [], came = [];      // came: everything she has, in the order in which it came
  const MANY = 9;                 // more than this and it is worth looking for

  function boxed() {
    const used = {}, out = [];
    for (const e of room().entries) used[e.id] = (used[e.id] || 0) + 1;
    if (carry && carry.old) for (const e of [carry.old]) used[e.id] = used[e.id] || 1;
    for (const it of Catalog.all(i => i.cover ? WOL.Covers.has(i.id) : i.on && WOL.CabinRoom.itemOf(i.id))) { const n = GameState.spare(it.id, roomNow()) - (it.cover ? 0 : used[it.id] || 0); if (n > 0) out.push([it, n]); }
    return out;
  }
  // What can go to the wall she is looking at
  function suits(it) {
    const v = room().view, on = it.on || [];
    if (v === 'room') return true;
    if (it.cover) return v === 'floor' ? it.cover === 'floor' : it.cover !== 'floor';
    return on.some(k => v === 'floor' ? ['floor', 'rug', 'table', 'seat'].includes(k) : ['wall', 'shelf', 'table'].includes(k) || v === 'back' && (k === 'window' || k === 'ceiling'));
  }
  function card(it) {
    let q = cards.get(it.id);
    if (q && q.atlas === Weather.renderer.atlas && q.rev === it.rev) return q;
    if (q) q.el.remove();
    const b = document.createElement('button'), canvas = document.createElement('canvas');
    b.type = 'button'; b.className = 'cabin-thing'; b.dataset.id = it.id;
    b.innerHTML = '<span class="cabin-name"></span><b></b>'; b.prepend(canvas); b.querySelector('.cabin-name').textContent = it.name;
    const mini = new WOL.Mini(canvas, { cols: 18, rows: 7 });
    q = { el: b, mini, rev: it.rev, atlas: Weather.renderer.atlas, count: b.querySelector('b'), n: 0 };
    b.addEventListener('pointerdown', e => { if (e.button) return; press = { from: 'box', id: it.id, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', pointer: e.pointerId }; });
    b.addEventListener('click', e => { if (e.detail === 0 || b.tapped) { b.tapped = false; bring(it.id); } });
    b.addEventListener('dragstart', e => e.preventDefault());
    cards.set(it.id, q); queue.push(it.id);
    return q;
  }
  // The glass follows when the drawer gets higher or lower
  function tall(on) { if (el.drawer.classList.contains('tall') === on) return; el.drawer.classList.toggle('tall', on); el.drawer.shown = null; }
  function fill() {
    const all_ = boxed(), here = all_.filter(q => suits(q[0])), has = id => id === 'all' || here.some(q => q[0].category === id);
    if (!has(tab)) tab = 'all';
    for (const b of el.chips.children) { b.hidden = !has(b.dataset.kind); b.setAttribute('aria-pressed', b.dataset.kind === tab); }
    const shelf_ = here.filter(q => tab === 'all' || q[0].category === tab), sift = el.sift, wide = here.length > MANY; came = GameState.bought(); if (!wide) sift.reset(); if (sift.el.hidden === wide) sift.el.hidden = !wide; tall(wide && open !== 'styles');
    const its = shelf_.map(q => q[0]), much = new Map(shelf_); sift.choices(its); const list = sift.sieve(its).map(it => [it, much.get(it)]); sift.many(sift.idle ? null : list.length); const now = list.map(([it, n]) => { const q = card(it); if (q.n !== n) { q.n = n; q.count.textContent = n > 1 ? '×' + n : ''; } q.el.setAttribute('aria-label', it.name + (n > 1 ? ', ' + n : '')); return q.el; });
    const worn = GameState.covers(roomNow()), all = [...((tab === 'covers' || tab === 'all') && sift.idle && bare().some(k => worn[k]) ? tab === 'covers' ? [el.wood, ...now] : [...now, el.wood] : now), ...(!list.length && !sift.idle ? [el.none] : []), el.more];
    if (all.length !== el.shelf.children.length || all.some((n, i) => el.shelf.children[i] !== n)) { const x = el.shelf.scrollLeft; el.shelf.replaceChildren(...all); el.shelf.scrollLeft = x; }
    { const n = all_.reduce((n, q) => n + (q[0].cover ? 0 : q[1]), 0); el.boxed.lastChild.textContent = 'Inventario' + (n ? ' · ' + n : ''); }
    for (const b of el.views.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === room().view);
    fresh = false; buttons();
  }
  function draw() {
    // A few pictures per frame, so that opening the box does not stumble
    for (let i = 0; i < 2 && queue.length; i++) { const id = queue.shift(), q = cards.get(id); if (q) WOL.ItemArt.thumb(q.mini, id, { t: 0.4 }); }
  }
  function shelf() {
    el.boxed.setAttribute('aria-expanded', open === 'box' && !(aside && chosen)); el.style.setAttribute('aria-expanded', open === 'styles');
    el.chips.hidden = el.shelf.hidden = open === 'styles'; tall(open !== 'styles' && !el.sift.el.hidden); el.drawer.classList.toggle('styled', open === 'styles'); el.styles.hidden = open !== 'styles'; if (open === 'styles') styles(); if (C.decorating) say();
  }

  /* ---------- What the line says ---------- */

  const HOME = { floor: 'Esto va en el piso.', rug: 'Esto va en el piso.', wall: 'Esto se cuelga en la pared.', table: 'Esto va sobre una mesa o una repisa.', shelf: 'Esto va sobre una repisa.', seat: 'Esto va en el sofá.', ceiling: 'Esto cuelga del techo.', window: 'Esto va en la ventana.' };
  function say(text) {
    if (!C.decorating) return;
    const it = chosen && nameOf(chosen), touch = press && press.touch;
    let line = text;
    if (!line) {
      if (asking) line = '¿Dejamos todo como al principio? Tus cosas se quedan en el inventario.';
      else if (carry && carry.cover) line = carry.over ? 'Suéltalo aquí si cambias de idea.' : carry.part ? nameIn(carry.part) : carry.cover === 'floor' ? 'Llévalo al piso.' : 'Llévalo a la pared que quieras.';
      else if (carry) line = carry.over ? 'Suéltalo aquí para guardarlo.' : !carry.spot || carry.spot.ok ? 'Suéltalo donde más te guste.' : carry.spot.near ? 'Ahí no cabe. Prueba un poquito más allá.' : carry.spot.wet ? 'Al agua solo va lo que flota.' : HOME[room().surfaces(carry.id)[0]] || '';
      else if (it) line = keysOn ? it + ': flechas para mover, R voltea, Supr guarda.' : it;
      else if (open === 'styles') line = 'Guarda cómo está todo y vuelve cuando quieras.';
      else line = coarse.matches && (room().slim ? SLIM : SWIPE)[room().view] || LINES[room().view];
    }
    if (line !== told) { told = line; el.say.textContent = line; }
    const on = (n, v) => { if (n.hidden === v) n.hidden = !v; };
    const e = chosen && entry(chosen), item = e && Catalog.get(e.id);
    on(el.yes, asking); on(el.no, asking); on(el.done, !asking); on(el.boxed, !asking && !carry); on(el.style, !asking && !carry && !item); on(el.move, !asking && !carry && !!item && item.on[0] !== 'window');
    const plain = !asking && !carry && !item; on(el.undo, !asking && !carry); on(el.redo, !asking && !carry); on(el.walls, plain && !!lately && open !== 'styles'); on(el.back, plain && open === 'styles' && !!before && JSON.stringify(snap()) !== JSON.stringify(before));
    on(el.turn, !asking && !carry && !!item && item.flip !== false && item.on[0] !== 'window'); on(el.keep, !asking && !carry && !!item); on(el.again, plain && open === 'styles' && (!!GameState.placed(roomNow()) || WALLS.concat('floor', 'trim').some(k => GameState.covers(roomNow())[k]))); on(el.keys, !asking && !carry);
  }
  const entry = key => { const R = room(); return R ? R.entries.find(e => e.key === key) : null; };
  const nameOf = key => { const e = entry(key), it = e && Catalog.get(e.id); return it ? it.name : ''; };
  const sound = (name, x) => { if (Weather.scene) Weather.scene.S.sound(name, { x }); };

  /* ---------- Moving things ---------- */

  let mine = false;
  function save(list, tag) {
    change(() => { room().set(list); mine = true; GameState.place(list, roomNow()); mine = false; }, tag);
    lately = null; fill();
  }

  /* Back and forth. A step is how the room was before a change; moving one thing
     with the arrows counts as one step while she keeps pressing */
  const STEPS = 20, past = [], future = [];
  let before = null, lastTag = '', lastAt = 0;
  const snap = () => ({ placed: GameState.placed(roomNow()), covers: GameState.covers(roomNow()) });
  function apply(q) { chosen = null; room().pick(null); GameState.arrange(q, roomNow()); }          // the room hears of it like of any other change
  function change(fn, tag) {
    const was = snap(), now = performance.now(), same = tag && tag === lastTag && now - lastAt < 1200; fn(); lastTag = tag || ''; lastAt = now;
    if (!same && JSON.stringify(was) !== JSON.stringify(snap())) { past.push(was); if (past.length > STEPS) past.shift(); }
    future.length = 0; buttons();
  }
  function travel(from, to) {
    if (!from.length || carry || asking) return;
    to.push(snap()); lastTag = ''; lately = null; apply(from.pop()); sound('place', 0.5); fill(); say(); if (open === 'styles') styles();
  }
  function buttons() { for (const [b, list] of [[el.undo, past], [el.redo, future]]) b.setAttribute('aria-disabled', !list.length); }

  /* ---------- The walls ---------- */

  function look(view, calm) {
    const R = room(), S = Weather.scene.S, top = cell(0, el.tray.getBoundingClientRect().top)[1];
    lately = null; R.show(view, { foot: clamp(S.rows - top + 0.6, 2, S.rows * 0.4), calm: calm || still.matches });
    if (chosen && !R.seen(chosen)) { chosen = null; R.pick(null); }
    if (carry) carry.moved = true;
    fill(); say();
  }
  function turnWall(d) { const v = room().view, i = WALLS.indexOf(v); look(i < 0 ? d < 0 ? 'left' : 'right' : WALLS[clamp(i + d, 0, 2)]); }
  const nameIn = part => ({ left: 'En la pared izquierda.', back: 'En la pared del fondo.', right: 'En la pared derecha.', floor: 'En todo el piso.', trim: 'Alrededor de toda la sala.' })[part];
  // Paper on some walls, or a floor. null: the wood of the house again
  function wear(id, parts) {
    const was = GameState.covers(roomNow());
    if (parts.every(k => (was[k] || null) === id)) return;
    change(() => { mine = true; for (const k of parts) GameState.cover(k, id, roomNow()); mine = false; });
    room().dress(GameState.covers(roomNow())); lately = null; sound('paper', 0.5); fill(); say();
  }
  // The parts that are in sight now
  const bare = () => { const v = room().view; return v === 'room' ? [...WALLS, 'floor', 'trim'] : v === 'floor' ? ['floor'] : [v, 'trim']; };
  function partOf(it, x, y) { const z = room().zone(x, y); return !z ? null : it.cover === 'floor' ? z === 'floor' ? z : null : z === 'floor' ? it.cover === 'trim' ? 'trim' : null : it.cover === 'trim' ? 'trim' : z; }

  /* ---------- Styles: the whole room under a name ---------- */

  const NAMES = ['Mañana', 'Navidad', 'Mi favorito'];
  let sure = -1;
  function styles() {
    const list = GameState.styles(roomNow());
    el.styles.replaceChildren(...NAMES.map((name, n) => {
      const q = list[n], box = document.createElement('div'), input = document.createElement('input'), text = document.createElement('p'), row = document.createElement('div');
      box.className = 'cabin-style'; row.className = 'cabin-style-row';
      input.type = 'text'; input.maxLength = 24; input.value = q && q.name || GameState.setting('style-names', {})[n] || name; input.setAttribute('aria-label', 'Nombre del estilo ' + (n + 1)); input.spellcheck = false; input.autocomplete = 'off';
      input.addEventListener('change', () => { const v = input.value.trim() || name; input.value = v; GameState.set('style-names', Object.assign({}, GameState.setting('style-names', {}), { [n]: v })); if (q) GameState.setStyle(n, Object.assign(q, { name: v }), roomNow()); });
      const papers = q ? Object.values(q.covers).filter(Boolean).length : 0, count = q ? q.placed.length : 0;
      text.textContent = !q ? 'Vacío todavía.' : count + (count === 1 ? ' cosa' : ' cosas') + (papers ? ' y ' + papers + (papers === 1 ? ' papel' : ' papeles') : '');
      const use = button('pill', '', 'Poner', () => { useStyle(n); }), keep = button('pill', '', !q ? 'Guardar así' : sure === n ? '¿Cambiarlo?' : 'Guardar así', () => {
        if (q && sure !== n) { sure = n; styles(); el.styles.children[n].querySelector('.keep').focus({ preventScroll: true }); return; }
        sure = -1; GameState.setStyle(n, { name: input.value.trim() || name, placed: room().entries, covers: GameState.covers(roomNow()) }, roomNow()); sound('place', 0.5); styles(); el.styles.children[n].querySelector('.keep').focus({ preventScroll: true }); say('«' + (input.value.trim() || name) + '» está guardado.');
      });
      keep.classList.add('keep'); use.hidden = !q; row.append(use, keep); box.append(input, text, row);
      return box;
    }));
  }
  // What she no longer has that many of is left out; what is not needed waits in the box
  function useStyle(n) {
    const q = GameState.styles(roomNow())[n]; if (!q) return;
    const left = {}, keys = new Set(['mantel', 'sill']), list = [];
    for (const e of q.placed.slice().sort((a, b) => (a.layer === 'on') - (b.layer === 'on'))) {
      if (left[e.id] === undefined) left[e.id] = GameState.spare(e.id, roomNow());
      if (left[e.id] < 1 || e.layer === 'on' && e.host && !keys.has(e.host)) continue;
      left[e.id]--; keys.add(e.key); list.push(e);
    }
    const order = new Map(q.placed.map((e, i) => [e.key, i])); list.sort((a, b) => order.get(a.key) - order.get(b.key));
    sure = -1; change(() => apply({ placed: list, covers: q.covers })); sound('place', 0.5); fill(); styles(); say('Listo: «' + q.name + '».');
  }
  // A thing of the room in her hand: the open box makes room, as when she drags. `box`: it just came out of there
  let aside = false;
  function choose(key, box) { chosen = key; aside = !!key && !box; el.boxed.setAttribute('aria-expanded', open === 'box' && !aside); room().pick(key); say(); }

  // Take something in hand: from the room (key) or from the box (id)
  function lift(o) {
    const R = room(), e = o.key ? entry(o.key) : null, id = e ? e.id : o.id;
    if (!id) return;
    const cover = (Catalog.get(id) || {}).cover;
    lately = null; if (chosen) choose(null);
    carry = { id, key: o.key || null, old: e, flip: e ? !!e.flip : false, kids: e ? R.entries.filter(k => k.layer === 'on' && k.host === e.key) : [], x: o.x, y: o.y, dx: o.dx || 0, dy: o.dy || 0, sticky: !!o.sticky, touch: !!o.touch, spot: null, over: false, cover: cover || '', part: null, wait: 0 };
    if (e) R.lift(e.key);
    R.ghost({ id, cover: carry.cover, flip: carry.flip, kids: carry.kids, x: o.x, y: o.y, spot: null, gx: undefined });
    sound('lift', 0.5); aim(); say();
  }
  // Where it would go right now
  function aim() {
    const q = carry, R = room(), S = Weather.scene.S, bar = el.tray.getBoundingClientRect(), [cx, cy] = cell(q.x + q.dx, q.y + q.dy);
    q.over = q.y > bar.top - 4 && q.x > bar.left - 20 && q.x < bar.right + 20;
    if (q.cover) {
      q.part = q.over ? null : partOf(Catalog.get(q.id), cx, cy); q.moved = false;
      if (q.part) R.tryOn(q.part, q.id); else R.tryOn(null);
      R.ghost({ id: q.id, x: cx, y: cy }); q.edge = 0; say(); return;
    }
    q.spot = q.over ? { ok: false, near: false } : R.spot(q.id, cx, cy, q.flip);
    R.ghost({ id: q.id, x: cx, y: cy, spot: q.spot, flip: q.flip });
    q.moved = false; say();
    // At the edge of a narrow screen the room comes along; held against the edge of a wall, the next wall comes
    q.edge = q.over ? 0 : R.slim ? cx < S.cols * 0.12 ? -1 : cx > S.cols * 0.88 ? 1 : 0 : 0;
    q.side = !q.over && !R.slim && WALLS.includes(R.view) ? q.x < innerWidth * 0.025 ? -1 : q.x > innerWidth * 0.975 ? 1 : 0 : 0;
  }
  function drop() {
    const q = carry, R = room(); if (!q) return;
    aim(); carry = null; R.ghost(null);
    if (q.cover) {
      R.tryOn(null);
      if (q.part) { wear(q.id, [q.part]); if (WALLS.includes(q.part) && WALLS.some(k => GameState.covers(roomNow())[k] !== q.id)) lately = { id: q.id }; }
      say(); fresh = true; if (lately) { fill(); say(); } return;
    }
    if (q.spot.ok) {
      choose(settle(q.spot.e, q), !q.old);
    }
    else if (q.over && q.old) away(q.old.key);
    else { if (q.old) R.lift(null); say(q.over || q.old ? '' : 'Volvió al inventario.'); sound('place', 0.5); }
    fresh = true;
  }
  function cancel() { const q = carry; if (!q) return; carry = null; const R = room(); R.ghost(null); R.tryOn(null); if (q.old) R.lift(null); fresh = true; say(); }

  const newKey = () => { let k; do k = 'c' + Math.random().toString(36).slice(2, 7); while (entry(k)); return k; };
  function settle(e, q) {
    const R = room(), key = q.key || newKey(), it = Catalog.get(q.id), full = { id: q.id, key, surface: e.surface, layer: e.layer, x: e.x, y: e.y };
    if (e.host) full.host = e.host;
    if (q.flip && it.flip !== false) full.flip = true;
    const list = R.entries.filter(k => k.key !== key && !(e.layer === 'window' && k.layer === 'window'));          // one pair of curtains at a time
    for (let i = 0; i < list.length; i++) if (list[i].layer === 'on' && list[i].host === key) list[i] = Object.assign({}, list[i], { surface: e.surface });          // what stands on it comes along
    list.push(full);
    const S = Weather.scene.S; save(list); const m = R.middle(key); sound('place', m ? clamp(m.x / S.cols, 0, 1) : 0.5);
    return key;
  }
  // Into the box, with everything that stood on it
  function away(key) { save(room().entries.filter(k => k.key !== key && !(k.layer === 'on' && k.host === key))); room().pick(null); chosen = null; sound('lift', 0.5); say(); }
  function putAway() { if (chosen) { away(chosen); (keysOn ? el.keys : el.boxed).focus({ preventScroll: true }); } }
  function turn() {
    if (carry) { const it = Catalog.get(carry.id); if (!carry.cover && it.flip !== false) { carry.flip = !carry.flip; aim(); } return; }
    const e = chosen && entry(chosen), it = e && Catalog.get(e.id);
    if (!it || it.flip === false || e.layer === 'window') return;
    save(room().entries.map(k => k === e ? Object.assign({}, k, { flip: !k.flip }) : k.layer === 'on' && k.host === e.key ? Object.assign({}, k, { x: -k.x }) : k));
    sound('place', 0.5); say();
  }
  // From the box to the first free place: for the keyboard and for a tap
  function bring(id) {
    const R = room(), it = Catalog.get(id);
    if (it.cover) { wear(id, it.cover === 'wall' ? WALLS.includes(R.view) ? [R.view] : WALLS : [it.cover]); say(it.name + '. ' + (it.cover === 'wall' && !WALLS.includes(R.view) ? 'En todas las paredes.' : nameIn(it.cover === 'wall' ? R.view : it.cover))); return; }
    const e = R.anywhere(id);
    if (!e) { const on = R.surfaces(id); say(on.includes('floor') || on.includes('wall') ? 'Ya no cabe otro. Guarda algo primero.' : on.includes('seat') ? 'Primero necesita un sofá o una cama.' : 'Primero necesita una mesa o una repisa libre.'); return; }
    choose(settle(e, { id, key: null, flip: false }), true);
    const m = R.middle(chosen), S = Weather.scene.S; if (m && R.slim && (m.x < S.cols * 0.15 || m.x > S.cols * 0.85)) R.look(m.x - S.cols / 2);
    el.keys.focus({ preventScroll: true });
  }
  // The next thing, from left to right
  function next(dir) {
    const R = room(), list = R.entries.filter(e => R.seen(e.key)).map(e => [e.key, (R.middle(e.key) || { x: 0 }).x]).sort((a, b) => a[1] - b[1]).map(q => q[0]); if (!list.length) return;
    const i = list.indexOf(chosen); choose(list[i < 0 ? 0 : (i + dir + list.length) % list.length]);
    const m = R.middle(chosen), S = Weather.scene.S; if (m && R.slim && (m.x < S.cols * 0.15 || m.x > S.cols * 0.85)) R.look(m.x - S.cols / 2);
  }

  C.bring = id => { if (C.decorating && boxed().some(q => q[0].id === id)) bring(id); };
  C.decorate = function (on, id) {
    if (on === C.decorating || on && (!C.inside || film)) return;
    shut();
    if (!on) { cancel(); }
    const R = room();
    C.decorating = on; asking = false; chosen = null; press = null; told = '';
    document.body.classList.toggle('decorating', on);
    if (R) R.still(on);
    past.length = future.length = 0; lastTag = ''; lately = null; sure = -1; before = on ? snap() : null; tab = 'all';
    if (on) {
      const it = id && Catalog.get(id); if (it) tab = it.category;
      open = 'box'; hold({ music: true }); if (R.slim) look('back', true); fill(); shelf(); say(); focusSoon = el.done;
      if (it && cards.has(id)) el.shelf.scrollLeft = Math.max(0, cards.get(id).el.offsetLeft - 40);
    }
    else if (held) { hold({ dock: true, sound: true, music: true }); focusSoon = el.deco; }
  };
  let focusSoon = null;

  /* ---------- Mouse, finger, keyboard. Only while she is inside ---------- */

  // It stays in the hand where it was taken. Above a finger it can be seen
  function grab(p, x, y) {
    const R = Weather.renderer, m = room().middle(p.key), ox = m.x * R.cw / R.dpr - p.x, oy = m.y * R.ch / R.dpr - p.y;
    lift({ key: p.key, x, y, dx: ox, dy: oy - (p.touch ? 26 : 0), touch: p.touch }); p.from = 'hand';
  }
  const HOLD = 0.32;

  const onStage = e => !(e.target.closest && e.target.closest('button, a, [data-ui]'));
  const HAND = {
    pointerdown(e) {
      if (e.button || !C.inside || film || Shell.holder() !== 'cabin' || Panels.current || !onStage(e)) return;
      if (tour.step === 'party') { press = { from: 'breath', pointer: e.pointerId }; Party.blow(true); return; }
      if (tour.step) return;                                 // a touch in a scene leads on, and never to what stands there
      const R = room(), [x, y] = cell(e.clientX, e.clientY), touch = e.pointerType === 'touch';
      if (carry && carry.sticky) { carry.x = e.clientX; carry.y = e.clientY; aim(); carry.sticky = false; press = { from: 'hand', touch, pointer: e.pointerId }; return; }
      const key = C.decorating ? R.at(x, y) : null;
      if (asks.door) { shut(); if (!C.decorating) return; }
      press = { from: key ? 'thing' : 'room', key, x: e.clientX, y: e.clientY, last: e.clientX, touch, pointer: e.pointerId, cell: [x, y] };
    },
    pointermove(e) {
      if (carry && (carry.sticky || press && press.pointer === e.pointerId)) { carry.x = e.clientX; carry.y = e.clientY; carry.moved = true; return; }
      const p = press; if (!p || p.pointer !== e.pointerId) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y, far = Math.hypot(dx, dy);
      // A finger that moves at once wants to look around. One that rests on a thing for a moment picks it up
      if (p.from === 'thing' && p.touch && p.key !== chosen && !p.held && far > 8) p.from = 'room';
      if (p.from === 'thing' && far > 6) {
        grab(p, e.clientX, e.clientY);
      } else if (p.from === 'box' && (p.touch ? dy < -10 && -dy > Math.abs(dx) * 0.8 : far > 6)) { lift({ id: p.id, x: e.clientX, y: e.clientY, dy: p.touch ? -44 : 0, touch: p.touch }); p.from = 'hand'; }
      else if (p.from === 'room' && (p.pulled || Math.abs(dx) > 7)) { p.pulled = true; const [a] = cell(e.clientX, 0), [b] = cell(p.last, 0); p.last = e.clientX; room().drag(b - a); }
    },
    pointerup(e) {
      const p = press; if (!p || p.pointer !== e.pointerId) return;
      press = null; if (p.from === 'breath') { Party.blow(false); return; }
      if (p.from === 'hand') { if (carry) { carry.x = e.clientX; carry.y = e.clientY; } drop(); return; }
      if (p.pulled) { const R = room(), far = e.clientX - p.x; R.drag(0, true); if (C.decorating && !R.slim && WALLS.includes(R.view) && Math.abs(far) > 60) turnWall(far < 0 ? 1 : -1); return; }
      if (p.from === 'box') {
        // A click takes it in the hand; with a finger it goes to a free place by itself
        const b = cards.get(p.id).el;
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8 || !b.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
        if (p.touch) b.tapped = true; else lift({ id: p.id, x: e.clientX, y: e.clientY, sticky: true });
        return;
      }
      if (C.decorating) { if (p.key) choose(p.key === chosen ? null : p.key); else if (chosen) choose(null); else if (open) { open = ''; shelf(); } return; }
      // On a narrow screen a touch may be the start of a pull, so the scene hears of it only now
      const S = Weather.scene.S, theme = Weather.scene.theme; if (room().slim && theme.click) theme.click(S, p.cell[0], p.cell[1]);
    },
    pointercancel(e) { if (press && press.pointer === e.pointerId) { press = null; if (tour.step === 'party') Party.blow(false); cancel(); const R = room(); if (R) R.drag(0, true); } },
    keyup(e) { if (tour.step === 'party' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); Party.blow(false); } },
    keydown(e) {
      if (Panels.current || Shell.holder() !== 'cabin' || e.altKey || film) return;
      if (tour.step === 'party' && (e.key === ' ' || e.key === 'Enter')) { if (e.target.closest && e.target.closest('button, a, input, textarea')) return; e.preventDefault(); if (!e.repeat) Party.blow(true); return; }
      if (tour.step) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { if (tour.step !== 'read') { e.preventDefault(); if (tour.step === 'night' && e.key === 'Escape') GoodNight.stop(true); else if (tour.step === 'arrival' && e.key === 'Escape') Arrival.leave(); else if (!e.repeat && !waits()) skip(); } else if (e.key !== 'Escape' && !e.repeat) { e.preventDefault(); if (!LoveNotes.hurry()) LoveNotes.close(); } } return; }
      const letter = e.key.length === 1 ? e.key.toLowerCase() : '';
      if (e.target.closest && e.target.closest('.sift')) return;            // js/ui/sieve.js has keys of its own
      if (e.target.matches && e.target.matches('input')) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.target.blur(); el.style.focus({ preventScroll: true }); } return; }
      if (C.decorating && !asking && (letter === 'z' || letter === 'y' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); if (e.shiftKey || letter === 'y') travel(future, past); else travel(past, future); return; }
      if (e.ctrlKey || e.metaKey) return;
      if (!C.decorating && C.inside) {
        if (letter === 'm') { e.preventDefault(); byKey = true; C.map(!mapOn); return; }
        if (letter === '[' || letter === ']') { e.preventDefault(); stroll(letter === ']' ? 1 : -1); return; }
        const way = mapOn && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (way) { e.preventDefault(); HouseMap.step(way[0], way[1]); return; }
        if (mapOn && e.key === 'Escape') { e.preventDefault(); C.map(false); return; }
      }
      if (!C.decorating && C.inside && !mapOn && typeof Family !== 'undefined' && Family.key(e, letter)) { e.preventDefault(); return; }
      if (letter === 'd' && !C.decorating && C.inside && !mapOn) { e.preventDefault(); C.decorate(true); return; }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (carry) cancel(); else if (asking) { asking = false; say(); } else if (chosen) choose(null); else if (open === 'styles') { open = 'box'; shelf(); el.style.focus({ preventScroll: true }); } else if (C.decorating) C.decorate(false); else if (asks.door) { shut(); el.deco.focus({ preventScroll: true }); } else if (roomNow() !== hallOf()) C.go(hallOf()); else C.leave();
        return;
      }
      if (!C.decorating || asking) return;
      if ((e.key === 'r' || e.key === 'R') && (chosen || carry)) { e.preventDefault(); turn(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && chosen) { e.preventDefault(); putAway(); return; }
      const side = { q: -1, a: -1, e: 1, d: 1 }[letter];
      if (side) { e.preventDefault(); turnWall(side); return; }
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!way) return;
      const at = document.activeElement;
      if (at && at.classList.contains('cabin-thing') && !chosen) { const list = Array.from(el.shelf.children), i = list.indexOf(at) + way[0]; if (way[0]) { e.preventDefault(); if (list[i]) list[i].focus(); return; } }
      if (carry) return;
      e.preventDefault();
      if (!chosen) { if (way[0]) turnWall(way[0]); else look(way[1] < 0 ? 'floor' : room().view === 'floor' ? 'back' : 'room'); return; }
      const k = e.shiftKey ? 20 : 5, c = room().step(chosen, way[0] * k, way[1] * k);
      if (c) { save(room().entries.map(q => q.key === c.key ? Object.assign({}, q, { x: Math.round(c.x * 2) / 2, y: Math.round(c.y * 2) / 2 }) : q), 'step ' + chosen); room().pick(chosen); }
    }
  };
  function listen(on) { for (const k in HAND) window[on ? 'addEventListener' : 'removeEventListener'](k, HAND[k]); }

  /* ---------- Start ---------- */

  build();
  Weather.onChange(id => { if (id === 'cabin') arrive(); else gone(); });
  // What the little windows of the map show has to be painted again
  GameState.on('placed', d => HouseMap.changed(d.all || !d.room ? null : d.room)); GameState.on('doors', () => HouseMap.changed());
  GameState.on('settings', d => { if (d.all || ['fire', 'glow', 'frost'].includes(d.name)) HouseMap.changed(); else if (d.name === 'cabin-off') HouseMap.changed(roomNow()); });
  for (const t of ['placed', 'owned', 'settings']) GameState.on(t, d => {
    const R = room(); if (!R || mine) return;
    if (t === 'settings') { if (d.all || ['fire', 'glow', 'frost'].includes(d.name)) R.effects(); return; }
    if (carry) cancel();
    R.sync(); if (chosen && !entry(chosen)) chosen = null;
    if (C.decorating) fresh = true;
  });

  Weather.overlays.push({
    start(S) { if (film && film.kind === 'in' && S.id === 'love-snow') film.t = film.long; },          // the window was resized on the way: go straight in
    update(S) {
      if (!C.inside && !film && !held && !Object.values(seen).some(Boolean)) return;       // the map takes longest to fade
      steps(S.dt);
      if (held && !film && !C.inside && Shell.holder() === 'cabin') letGo();
      if (mapSoon && C.inside) toMap(room()); guide(S.dt); watch(S.dt); show(S.dt); if (C.inside && !film) HouseMap.tick(S.dt); if (aimAt && !el.map.inert) { HouseMap.focus(aimAt); aimAt = ''; }
      if (asks.later && (asks.wait -= S.dt) <= 0) { const d = asks.later; asks.later = null; if (d.bowl) C.bowl(); else C.knock(d); } pour(S.dt);
      if (focusSoon && !focusSoon.closest('[inert]')) { if (document.activeElement === document.body || !document.activeElement || document.activeElement.closest('[inert]')) focusSoon.focus({ preventScroll: true }); focusSoon = null; }
      if (!C.decorating) return;
      viewNow = room() ? room().view : viewNow;
      if (press && press.from === 'thing' && press.touch && !press.held && (press.time = (press.time || 0) + S.dt) > HOLD) { press.held = true; grab(press, press.x, press.y); }
      if (carry && carry.side) { carry.wait += S.dt; if (carry.wait > 0.6) { const v = room().view; turnWall(carry.side); carry.wait = -0.5; carry.side = 0; if (v === room().view) carry.wait = -9; } } else if (carry) carry.wait = Math.min(0, carry.wait + S.dt);
      if (carry && (carry.moved || carry.edge)) { if (carry.edge) room().drag(carry.edge * 26 * S.dt); aim(); }
      if (fresh) { fill(); say(); }
      if (queue.length) draw();
    },
    draw(fb, t, S) { if (film && !film.plain) project(fb, S); },
    click() {
      if (film) { if (film.kind === 'in') film.t = Math.max(film.t, film.long); else if (film.kind === 'back') film.t = film.long; return true; }
      if (tour.step) { if (tour.step !== 'party' && !waits()) skip(); return true; }
      return C.decorating || C.inside && !!room() && room().slim;
    },
    hot: (S, x, y) => C.decorating && !!room() && (!!carry || !!room().at(x, y))
  });
  if (Weather.current === 'cabin') arrive();
  Dock.add({ id: 'house', order: 2, story: 'casa', label: 'Ir a la casa', icon: ICON.map, click: () => C.openMap() });

  /* ---------- How it sounds ----------
     Kept here so that js/ui/ambient-sound.js stays about the weathers. */

  if (typeof AmbientSound !== 'undefined') voices(AmbientSound);

  function voices(A) {
    const R = Math.random, between = (a, b) => a + (b - a) * R(), D3 = 146.83, semi = n => D3 * Math.pow(2, n / 12);

    /* A slow waltz for the gramophone and a lullaby for the guitar. Bars of
       [chord, bass, melody], in semitones above D; melody: beat, length, note */
    const D = [0, 4, 7], Bm = [-3, 2, 6], Gm = [5, 9, 12], Am = [-1, 2, 7], Fm = [-1, 4, 7], Em = [2, 5, 9];
    const WALTZ = [
      [D, -12, [[0, 2, 16], [2, 1, 19]]], [Bm, -15, [[0, 1, 21], [1, 1, 19], [2, 1, 16]]], [Gm, -7, [[0, 2, 17], [2, 1, 21]]], [Am, -5, [[0, 2.6, 19]]],
      [D, -12, [[0, 2, 16], [2, 1, 19]]], [Fm, -8, [[0, 1, 23], [1, 1, 21], [2, 1, 19]]], [Gm, -7, [[0, 2, 21], [2, 1, 17]]], [Am, -5, [[0, 2, 14], [2, 1, 16]]],
      [Bm, -15, [[0, 2, 21], [2, 1, 23]]], [Gm, -7, [[0, 2, 24], [2, 1, 21]]], [Em, -10, [[0, 1, 17], [1, 1, 21], [2, 1, 26]]], [Am, -5, [[0, 2.6, 23]]],
      [D, -12, [[0, 2, 24], [2, 1, 19]]], [Gm, -7, [[0, 1, 17], [1, 1, 19], [2, 1, 21]]], [Am, -5, [[0, 2, 16], [2, 1, 14]]], [D, -12, [[0, 2.7, 12]]]];
    const LULLABY = [
      [D, -12, [[0, 2, 19]]], [Gm, -7, [[0, 1, 21], [2, 1, 17]]], [D, -12, [[0, 2, 16]]], [Am, -5, [[1, 2, 14]]],
      [Bm, -15, [[0, 2, 14], [2, 1, 18]]], [Gm, -7, [[0, 2, 17]]], [Am, -5, [[0, 1, 16], [1, 1, 14], [2, 1, 11]]], [D, -12, [[0, 2, 12]]]];

    function pluck(P, at, f, g, long, bright) {
      for (const [n, v, d] of [[1, 1, 1], [2.002, 0.4 * bright, 0.55], [3.004, 0.2 * bright, 0.32], [4.01, 0.08 * bright, 0.2]]) {
        const a = P.gain(0, P.to); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g * v, at + 0.005); a.gain.setTargetAtTime(0, at + 0.005, long * d / 4); P.osc('sine', f * n, a, at);
      }
    }
    function bow(P, at, f, g, long) {
      const a = P.gain(0, P.to), o = P.osc('triangle', f, a, at), o2 = P.osc('sine', f * 2.003, P.gain(0.22, a), at), v = P.osc('sine', between(4.6, 5.4), P.gain(f * 0.0045, o.frequency), at);
      a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + 0.09); a.gain.linearRampToValueAtTime(g * 0.72, at + long * 0.6); a.gain.linearRampToValueAtTime(0, at + long * 1.04);
      return [o, o2, v];
    }

    function player(bed) {
      const dust = bed.air('bandpass', 2400, 0.5), specks = bed.often(5, at => { const q = WOL.CabinRoom.tune; if (q) bed.sample('crack', at, { x: q.x, g: 0.004 + 0.012 * R() * R(), speed: between(1.2, 2.2), wet: 0.1, cut: 3800 }); });
      let who = null, next = 0, bar = 0, turn = 0;
      return () => {
        const q = WOL.CabinRoom.tune, now = bed.studio.now(), old = q && !!(Catalog.get(q.id) || {}).waltz;
        dust.to(2400, old ? 0.011 : 0, 0.5); specks(old ? 1 : 0);
        if (!q) { who = null; return; }
        if (who !== q.id) { who = q.id; next = now + 0.5; bar = turn = 0; }
        if (next < now) next = now + 0.05;
        while (next < now + 0.3) {
          const list = old ? WALTZ : LULLABY, [chord, bass, line] = list[bar % list.length], T = old ? 0.62 : 0.74, end = bar % list.length === list.length - 1;
          const P = bed.voice({ x: q.x, g: old ? 0.035 : 0.036, wet: old ? 0.55 : 0.5, cut: old ? 2600 : 4200 }), wow = 1 + 0.0035 * Math.sin(next * 1.1) + 0.0015 * Math.sin(next * 3.7), loose = () => between(-0.012, 0.016);
          P.to = old ? P.filter('highpass', 240, 0.5, P.out) : P.out;
          if (old) {
            pluck(P, next + loose(), semi(bass) * wow * 2, 0.75, 1.4, 0.8);
            for (const b of end ? [1] : [1, 2]) for (const n of chord) pluck(P, next + b * T + loose(), semi(n) * wow, 0.2, 0.7, 0.6);
            const up = turn % 2 ? 12 : 0;                                    // the second time a small bell takes over
            for (const [b, l, n] of line) up ? pluck(P, next + b * T + loose(), semi(n + up) * wow, 0.36, 1.7, 0.7) : bow(P, next + b * T + loose(), semi(n) * wow, 0.42, l * T);
          } else {
            pluck(P, next + loose(), semi(bass + 12), 0.62, 2.6, 0.7);
            const up = [chord[0], chord[1], chord[2], chord[0] + 12, chord[2], chord[1]];
            up.forEach((n, i) => { if (i && !(end && i > 3)) pluck(P, next + i * T / 2 + loose(), semi(n), between(0.2, 0.3), 1.9, 0.8); });
            if (turn || bar > 3) for (const [b, l, n] of line) pluck(P, next + b * T + loose(), semi(n), 0.5, 2.6, 1);
          }
          P.until(next + 3 * T + 3);
          next += 3 * T + (end ? 0.5 : 0) + between(0, 0.014); bar++; if (bar % list.length === 0) turn++;
        }
      };
    }

    A.BEDS.cabin = { wind: 0.75, gain: 4.6, build(bed) {
      // The storm is outside: only its low part comes through the logs, and a draught whistles in the chimney
      const wall = bed.air('lowpass', 190, 0.5), flue = bed.air('bandpass', 360, 8), breath = bed.air('lowpass', 520, 0.3), play = player(bed);
      const pop = bed.often(3.2, at => bed.sample('crack', at, { x: between(0.24, 0.42), g: 0.006 + 0.055 * Math.pow(R(), 4), speed: between(0.55, 1.5), wet: 0.3, cut: between(2200, 5200) }));
      const run = bed.seldom(3, 14, at => { let t = at; for (let i = 0, n = 3 + R() * 9 | 0; i < n; i++) { bed.sample('crack', t, { x: between(0.28, 0.38), g: 0.012 + 0.05 * Math.pow(R(), 2.5), speed: between(0.6, 1.3), wet: 0.3, cut: 4000 }); t += 0.015 + Math.pow(R(), 2) * 0.24; } });
      const wood = bed.seldom(25, 90, at => bed.sample('creak', at, { x: R(), g: 0.025, speed: between(0.6, 0.85), wet: 0.6, cut: 1500 }));
      const drift = (k, s, n) => WOL.Noise.noise2(k.t * s, n);
      return k => {
        const w = k.gust, a = drift(k, 0.15, 1), b = drift(k, 0.4, 5);
        wall.to(170 + 70 * w + 25 * a, 0.11 * (0.4 + 0.9 * w + 0.3 * a), 0.9);
        flue.to(330 + 120 * w + 40 * a, 0.09 * Math.max(0.01, 0.05 + 0.75 * w + 0.2 * a), 1);
        breath.to(480 + 160 * b, 0.034 * (0.75 + 0.35 * b + 0.25 * drift(k, 1.7, 9)), 0.18);              // the flames themselves
        pop(0.8 + 0.6 * b); run(); wood(); play();
      };
    } };

    // The sunny house: windows open, leaves, birds by day and crickets in the evening. At the pool the water laps
    A.BEDS['casa-sol'] = { wind: 0.65, gain: 3.2, build(bed) {
      const warm = bed.air('lowpass', 380, 0.3), breeze = bed.air('bandpass', 720, 0.5), brook = bed.air('bandpass', 900, 1.1), leaves = A.rustle(bed, 3900), song = A.birds(bed, 2.6, 10, ['tit', 'robin', 'trill', 'dove', 'robin'], 1.1), play = player(bed);
      const lap = bed.often(2.2, at => bed.sample('plip', at, { x: between(0.2, 0.8), g: 0.005 + 0.02 * Math.pow(R(), 2.5), speed: between(0.35, 0.8), wet: 0.4 })); bed.addCrickets([[0.12, 0.5], [0.5, 0.85], [0.88, 0.35]]);
      const drift = (k, s, n) => WOL.Noise.noise2(k.t * s, n);
      return k => {
        const w = k.gust, a = drift(k, 0.13, 1), [h, r] = WOL.CabinRoom.where.split('/'), Q = HOUSES[h].rooms[r], out = Q.open ? 1 : 0.5, pool = Q.pool ? 1 : 0;
        warm.to(360 + 150 * w, 0.10 * out * (0.45 + 0.75 * w + 0.3 * a), 0.8); breeze.to(700 + 330 * w, 0.05 * out * (0.4 + w), 0.6);
        brook.to(860 + 240 * drift(k, 0.8, 3), 0.022 * pool * (0.7 + 0.5 * drift(k, 0.6, 4)), 0.4); leaves(clamp(w + 0.12, 0, 1), 0.05 * out); if (pool) lap(1);
        song(1 - k.night); bed.sing((0.35 + 0.35 * out) * smooth(0.4, 1, k.night)); play();
      };
    } };

    const knock = (bed, at, x, g, speed, cut) => bed.sample('tap', at, { x, g, speed, wet: 0.3, cut });
    const rush = (bed, at, x, g, from, to, T) => { const P = bed.voice({ x, g, wet: 0.35 }), v = P.gain(0, P.out), f = P.filter('bandpass', from, 0.6, v); f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + T); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + T * 0.2); v.gain.linearRampToValueAtTime(0, at + T); P.noise(f, at); P.until(at + T + 0.05); };
    Object.assign(A.EVENTS, {
      stoke(bed, at, x) { rush(bed, at, x, 0.07, 320, 900, 1.3); for (let i = 0, t = at + 0.05; i < 16; i++) { bed.sample('crack', t, { x: x + between(-0.05, 0.05), g: 0.015 + 0.06 * R() * R(), speed: between(0.5, 1.4), wet: 0.35, cut: 4200 }); t += 0.02 + R() * R() * 0.2; } },
      place(bed, at, x) { knock(bed, at, x, 0.13, 0.55, 1600); knock(bed, at + 0.05, x, 0.05, 0.8, 2200); },
      paper(bed, at, x) { rush(bed, at, x, 0.035, 900, 2600, 0.6); knock(bed, at + 0.5, x, 0.04, 1.3, 2600); },
      lift(bed, at, x) { rush(bed, at, x, 0.022, 700, 1500, 0.24); },
      switch(bed, at, x) { knock(bed, at, x, 0.05, 1.9, 5200); knock(bed, at + 0.045, x, 0.03, 2.3, 5600); },
      cup(bed, at, x) { const P = bed.voice({ x, g: 0.03, wet: 0.7 }); P.to = P.out; pluck(P, at, 1890, 0.6, 0.7, 0.6); pluck(P, at + 0.13, 2240, 0.35, 0.6, 0.5); P.until(at + 1.6); },
      shake(bed, at, x) { const P = bed.voice({ x, g: 0.022, wet: 1.1 }); P.to = P.out; [24, 31, 28, 36, 33].forEach((n, i) => pluck(P, at + i * between(0.09, 0.16), semi(n), 0.6, 1.5, 0.4)); P.until(at + 3); },
      kettle(bed, at, x) { const P = bed.voice({ x, g: 0.016, wet: 0.8, cut: 5200 }), g = P.gain(0, P.out), o = P.osc('sine', 1480, g, at), v = P.osc('sine', 5.6, P.gain(16, o.frequency), at), T = 2.7; o.frequency.setValueAtTime(1480, at); o.frequency.linearRampToValueAtTime(2320, at + 1.1); o.frequency.linearRampToValueAtTime(2360, at + 2.1); o.frequency.linearRampToValueAtTime(1700, at + T); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 1); g.gain.linearRampToValueAtTime(0.8, at + 2.1); g.gain.linearRampToValueAtTime(0, at + T); P.noise(P.filter('bandpass', 2600, 0.8, P.gain(0.35, g)), at); P.until(at + T + 0.05); void v; },
      duck(bed, at, x) { for (const [t, f] of [[0, 1], [0.17, 1.14]]) { const P = bed.voice({ x, g: 0.03, wet: 0.4, cut: 2800 }), g = P.gain(0, P.out), o = P.osc('triangle', 620 * f, g, at + t); o.frequency.setValueAtTime(620 * f, at + t); o.frequency.linearRampToValueAtTime(900 * f, at + t + 0.05); o.frequency.linearRampToValueAtTime(560 * f, at + t + 0.13); g.gain.setValueAtTime(0, at + t); g.gain.linearRampToValueAtTime(1, at + t + 0.02); g.gain.linearRampToValueAtTime(0, at + t + 0.14); P.until(at + t + 0.2); } },
      hop(bed, at, x) { knock(bed, at + 0.42, x, 0.07, 0.8, 1800); knock(bed, at + 0.88, x, 0.035, 0.9, 1800); },
      pane(bed, at, x) { rush(bed, at, x, 0.06, 420, 780, 2.6); knock(bed, at + 0.35, x, 0.02, 1.4, 2600); },
      door(bed, at, x) { bed.sample('creak', at, { x, g: 0.09, speed: 0.85, wet: 0.4, cut: 1800 }); knock(bed, at + 0.45, x, 0.1, 0.45, 1200); }
    });
    Object.assign(A.LOUD, { kettle: 2.4, duck: 2.2, stoke: 6.5, place: 2.4, paper: 2.4, lift: 2.4, switch: 2.4, cup: 2.2, shake: 2.2, hop: 2.4, pane: 3, door: 2.4 });
    Object.assign(A.APART, { stoke: 0.5, place: 0.08, pane: 1.5, hop: 0.5, shake: 0.4 });
  }

  return C;
})();
