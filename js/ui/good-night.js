/* ========================================
   UI / GOOD NIGHT
   "Buenas noches", in the row behind "Llamar". The map of the house opens and
   one room after the other goes dark. Then the bedroom: everybody finds their
   place, somebody small jumps onto the sill to watch the snow, and the last
   lamps go out. It stays like that for as long as she likes. A touch or
   Escape goes on to the next part, and in the end it is morning again.

     GoodNight.start()
     GoodNight.on           true while it lasts
     GoodNight.tick(dt)     js/ui/cabin.js brings the time along
     GoodNight.next()       a touch
     GoodNight.stop()       she went somewhere else
   Nothing of it is saved: the lamps come back the way she left them. What
   happens in the room itself: night() in js/themes/cabin.js.
   ======================================== */

const GoodNight = (function () {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)'), N = { on: false };
  const room = () => Cabin.inside && Weather.scene && Weather.scene.S.cabin || null;
  const el = document.createElement('div'), words = document.createElement('p'), hint = document.createElement('small');
  el.className = 'good-night'; el.setAttribute('role', 'status'); words.textContent = ''; el.append(words, hint); document.body.append(el);
  let q = null, clock = null;
  const say = (a, b) => { words.textContent = a; hint.textContent = b || ''; };

  N.start = function () {
    const R = room(); if (!R || N.on || !Cabin.night(true)) return; N.on = true;
    const h = R.room.split('/')[0], open = n => { const L = GameState.lock(n); return L.open && L.built; }, bed = h + '/dormitorio', last = open(bed) ? bed : h + '/sala';
    // From the cellar up to the roof, and where everybody sleeps at the very end
    q = { phase: 'map', t: 0, next: 1.5, last, list: [].concat(...HOUSES[h].floors.slice().reverse()).map(r => h + '/' + r).filter(n => open(n) && n !== last) };
    // The sky outside belongs to it, also in the middle of the day
    const now = Weather.scene.S.hour(); clock = [Weather.options.time]; if (now > 6 && now < 20) Weather.options.time = '22.6';
    if (still.matches) down(); else HouseMap.title('Buenas noches');
  };

  function down() {
    q.phase = 'bed'; q.t = 0; q.did = {}; q.next = 0; if (!still.matches) HouseMap.dive(q.last); WOL.Household.gather(q.last); const R = room();
    if (R.room !== q.last) Cabin.go(q.last); else if (R.map) Cabin.closeMap(); room().night('settle'); if (still.matches) { while (room().night('lamp')); asleep(); }
  }
  function asleep() { q.phase = 'sleep'; q.t = 0; say('Buenas noches, mi amor', 'Toca cuando quieras dar los buenos días'); el.classList.add('on'); if (Weather.sound) Weather.sound('lull', { x: 0.5 }); }

  N.tick = function (dt) {
    const R = room(); if (!q || !R) return; q.t += dt;
    if (q.phase === 'map') {
      if (q.t < q.next) return; const n = q.list.shift();
      if (n) { HouseMap.dim(n); Weather.sound('switch', { x: HouseMap.across(n), power: 0.7 }); q.next = q.t + Math.max(0.42, 0.72 - (q.n = (q.n || 0) + 1) * 0.02); if (!q.list.length) q.next = q.t + 1.3; } else down();
    } else if (q.phase === 'bed') {
      const once = (k, at, fn) => { if (q.t > at && !q.did[k]) { q.did[k] = 1; fn(); } };
      once('sill', 6.4, () => R.night('sill'));
      if (q.t > 11 && q.t > q.next) { q.next = q.t + 1.1; if (R.night('lamp')) Weather.sound('switch', { x: 0.7, power: 0.7 }); else { asleep(); } }
    } else if (q.t > 9) el.classList.add('soft');
  };
  N.next = function () {
    const R = room(); if (!q || !R) return N.stop();
    if (q.phase === 'map') down(); else if (q.phase === 'bed') { R.night('sill'); while (R.night('lamp')); asleep(); } else N.stop(true);
  };
  N.stop = function (morning) {
    if (!N.on) return; N.on = false; q = null; el.classList.remove('on', 'soft'); if (clock) { if (clock[0] === undefined) delete Weather.options.time; else Weather.options.time = clock[0]; clock = null; } HouseMap.wake();
    const R = room(); if (R) R.night('morning'); Cabin.night(false); if (morning && R) Weather.sound('note', { x: 0.5 });
  };
  return N;
})();
