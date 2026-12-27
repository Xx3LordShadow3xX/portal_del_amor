/* ========================================
   UI / GOOD NIGHT
   "Buenas noches", in the row behind "Llamar". The map of the house opens, and
   everybody in it gets up and walks to bed, room by room: the animals to their own
   beds, the two to the bedroom. Whoever is the last one to leave a room puts out the
   light, and also the lights in the empty rooms they pass. When the two get to the
   bedroom, one goes in there with them: they come in and go to bed, somebody small
   jumps onto the sill to watch the snow, and the last lamps go out. It stays like
   that for as long as she likes. A touch goes on to the next part, Escape ends it,
   and in the end it is morning again. Whoever is in the other house stays there.

     GoodNight.start()
     GoodNight.on           true while it lasts
     GoodNight.tick(dt)     js/ui/cabin.js brings the time along
     GoodNight.next()       a touch
     GoodNight.stop()       she went somewhere else. true: she wakes them up
   Nothing of it is saved: the lamps come back the way she left them. Who gets where and
   when is up to WOL.Household.send(); here they only follow. What happens in the room
   itself: night() in js/themes/cabin.js.
   ======================================== */

const GoodNight = (function () {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)'), N = { on: false }, H = WOL.Household;
  const room = () => Cabin.inside && Weather.scene && Weather.scene.S.cabin || null;
  const el = document.createElement('div'), words = document.createElement('p'), hint = document.createElement('small');
  el.className = 'good-night'; el.setAttribute('role', 'status'); words.textContent = ''; el.append(words, hint); document.body.append(el);
  let q = null, clock = null;
  const say = (a, b) => { words.textContent = a; hint.textContent = b || ''; };

  const isPet = u => PETS.includes(u), open = n => { const L = GameState.lock(n); return L.open && L.built; };
  const beside = n => WOL.Doors.of(n).map(d => d.to).filter(m => m.split('/')[0] === n.split('/')[0] && open(m));
  // The rooms from one to another, both included
  function route(a, b) { const from = new Map([[a, null]]), line = [a]; for (const n of line) { if (n === b) break; for (const m of beside(n)) if (!from.has(m)) { from.set(m, n); line.push(m); } } if (!from.has(b)) return [a]; const out = []; for (let n = b; n; n = from.get(n)) out.unshift(n); return out; }
  // Where somebody is by now. (Two who meet on the way go on as `two`)
  const where = u => H.where(u) || (isPet(u) ? '' : H.where('two'));

  N.start = function () {
    const R = room(); if (!R || N.on) return;
    // The sky outside belongs to it, also in the middle of the day
    const now = Weather.scene.S.hour(), was = [Weather.options.time], day = now > 6 && now < 20; if (day) Weather.options.time = '22.6';
    const back = () => { if (was[0] === undefined) delete Weather.options.time; else Weather.options.time = was[0]; };
    if (day) HouseMap.changed(); if (!Cabin.night(true)) { back(); return; } N.on = true; clock = back; clock.day = day;
    const h = R.room.split('/')[0], bed = h + '/dormitorio', last = open(bed) ? bed : h + '/' + HOUSES[h].start;
    q = { phase: 'map', t: 0, last, folk: [], lit: new Set([].concat(...HOUSES[h].floors).map(r => h + '/' + r).filter(n => open(n))), dark: [], home: h, set: false };
    if (still.matches) { plan(); down(); return; }
    R.night('map', day ? { hour: now } : {}); HouseMap.title('Buenas noches', true); say('Todos se van a la cama');
  };

  /* ---------- Who sleeps where ----------
     The animals where a bed of their own stands; the big ones side by side. Whoever has none
     comes along to the bedroom, and somebody small always does */
  function plan() {
    // Whoever is in this house now; those in the other one stay there
    for (const u of H.units.filter(u => where(u).startsWith(q.home + '/'))) { if (H.out(u)) H.land(u); q.folk.push({ unit: u, at: where(u), i: 0, mode: 'bed', up: false, pose: 'standing', face: 'front', x: 0, z: 0, h: 0, u: 0, door: null }); }
    const rooms = [...q.lit].filter(n => !HOUSES[q.home].rooms[n.split('/')[1]].private), used = new Set();
    for (const f of q.folk) {
      f.to = q.last; if (!isPet(f.unit) || f.unit === 'pup' || f.unit === 'cat') continue; let best = null;
      for (const n of rooms) { const s = n !== q.last && HouseMap.small(n), b = s && H.climbs(f.unit, n) && s.bed(f.unit); if (b && b.own && !used.has(n + b.key) && (!best || n === f.at)) best = { n, b }; }
      const sister = CHARACTERS[f.unit].sister, by = !best && sister && q.folk.find(o => o.unit === sister && o.spot);
      if (best) { f.to = best.n; f.spot = best.b; used.add(best.n + best.b.key); } else if (by) { f.to = by.to; const r = by.spot, x = r.x + (r.x > 0 ? -104 : 104); f.spot = { x, z: Math.min(r.base + 8, 230), to: [x, Math.min(r.base + 8, 230)], h: 0, pose: 'sleeping', look: x > r.x ? 'left' : 'right' }; }
    }
    // Everybody at once, only not on the same step
    const pets = q.folk.filter(f => isPet(f.unit)), two = q.folk.filter(f => !isPet(f.unit));
    pets.forEach((f, i) => { f.wait = 0.5 + i * 0.35 + Math.random() * 0.3; }); two.forEach((f, i) => { f.wait = 1.1 + i * 0.6; });
    for (const f of q.folk) { f.way = route(f.at, f.to); if (f.way[f.way.length - 1] !== f.to) f.to = f.at; H.send(f.unit, f.to, f.wait); }
    q.set = true;
  }

  /* ---------- On the way ---------- */

  const SPEED = { two: 118, he: 126, she: 122, cat: 122, luna: 116, pup: 156, dog: 140, saga: 146 };
  // Will anybody still be about in that room, or come through it?
  const needs = n => n === q.last || q.folk.some(f => !f.rest && f.way.indexOf(n, f.i) >= 0 && !(f.at === n && f.mode === 'out' && f.u > 0.45));
  function dark(n) { if (!q.lit.delete(n)) return; HouseMap.dim(n); Weather.sound('switch', { x: HouseMap.across(n), power: 0.6 }); }
  // In passing: the empty rooms next to this one, and what lies behind them
  function passing(n, after) {
    let k = 0; for (const m of beside(n)) if (q.lit.has(m) && !needs(m) && !q.folk.some(f => f.at === m && !f.asleep) && !q.dark.some(d => d[1] === m)) q.dark.push([q.t + after + k++ * 0.38, m]);
  }
  function face(f, dx, dz) { return Math.abs(dx) > Math.abs(dz) * (isPet(f.unit) ? 0.45 : 0.8) ? dx > 0 ? 'right' : 'left' : dz > 0 ? 'front' : 'away'; }
  function walkTo(f, S, to) { f.path = S.way([f.x, f.z], to); f.n = 1; f.mode = 'walk'; f.pose = SPEED[f.unit] > 135 ? 'trotting' : 'walking'; }
  function step(f, dt) {
    const S = HouseMap.small(f.at); if (!S || f.rest) return; const pet = isPet(f.unit);
    if (f.mode === 'bed') {
      if ((f.wait -= dt) > 0) return; [f.x, f.z] = S.rise(f.unit); f.up = true; f.mode = 'stand'; f.wait = 0.35; f.late = 0;
    } else if (f.mode === 'stand') {
      if ((f.wait -= dt) > 0) return; const next = f.way[f.i + 1];
      if (next) {
        // The household has to let them go first: somebody may still be in the bathroom
        const stay = () => { f.pose = 'standing'; }; if (where(f.unit) === f.at && (f.late += dt) < 6) return stay();
        // The two let the animals go first
        if (!pet && next === q.last && (f.held = (f.held || 0) + dt) < 5 && q.folk.some(o => isPet(o.unit) && !o.rest)) return stay(); const d = S.door(next); if (!d) { f.i++; f.at = next; return; }
        f.goal = d; walkTo(f, S, d.front); passing(f.at, 0.5);
      } else { const p = f.spot || S.bed(f.unit); f.spot = p; f.goal = null; if (p) walkTo(f, S, p.to); else rest(f); }
    } else if (f.mode === 'walk') {
      let go = SPEED[f.unit] * dt;
      while (go > 0 && f.n < f.path.length) { const p = f.path[f.n], dx = p[0] - f.x, dz = p[1] - f.z, l = Math.hypot(dx, dz); if (l > 12) f.face = face(f, dx, dz); if (l <= go) { f.x = p[0]; f.z = p[1]; go -= l; f.n++; } else { f.x += dx / l * go; f.z += dz / l * go; go = 0; } }
      if (f.n < f.path.length) return;
      if (f.goal) { f.mode = 'out'; f.door = f.way[f.i + 1]; f.face = f.goal.face; f.u = 0; } else rest(f);
    } else if (f.mode === 'out') {
      // Through the door, and the last one puts out the light
      const n = f.at; f.u += dt / (f.goal.stairs ? 1.5 : 0.85); if (f.u > 0.45 && q.lit.has(n) && !needs(n)) dark(n);
      if (f.u < 1) return; f.i++; f.at = f.way[f.i]; f.mode = 'in'; f.door = n; const T = HouseMap.small(f.at), d = T && T.door(n); f.goal = d; if (d) { f.face = d.back; [f.x, f.z] = d.front; }
      if (!pet && f.at === q.last) f.in = true;
    } else if (f.mode === 'in') { f.u -= dt / (f.goal && f.goal.stairs ? 1.3 : 0.75); if (f.u > 0) return; f.u = 0; f.door = null; f.mode = 'stand'; f.wait = 0; f.late = 0; }
  }
  function rest(f) {
    const p = f.spot; f.rest = true; f.mode = 'rest'; f.doze = q.t + 0.9; if (!p || !isPet(f.unit)) { f.pose = 'standing'; f.face = 'front'; return; }
    f.x = p.x; f.z = p.z; f.h = p.h; f.order = p.order; f.pose = p.pose === 'sleeping' ? 'lying' : p.pose; if (p.look) f.face = p.look;
  }

  // They are there: into the room
  function down() {
    const from = {}, one = u => q.folk.find(f => f.unit === u); q.phase = 'bed'; q.t = 0; q.did = {}; q.next = 0; q.dark = [];
    // Whoever is still on the way gets there now. The two come in through their door
    for (const f of q.folk) { const by = f.way.length > 1 ? f.way[f.way.length - 2] : ''; if (by && !isPet(f.unit) && !still.matches) from[f.unit] = by; if (where(f.unit) !== f.to) H.move(H.where(f.unit) ? f.unit : 'two', f.to); }
    if (H.apart && one('he') && one('she')) { H.join(q.last); from.two = from.he || from.she; } else if (from.he || from.she) from.two = from.two || from.he || from.she;
    for (const u of H.units) H.free(u);
    if (!still.matches) HouseMap.dive(q.last); const R = room(); HouseMap.folk = null;
    if (R.room !== q.last) Cabin.go(q.last); else if (R.map) Cabin.closeMap();
    room().night('settle', { from }); if (still.matches) { room().night('tuck'); while (room().night('lamp')); asleep(); }
  }
  function asleep() { q.phase = 'sleep'; q.t = 0; say('Buenas noches, mi amor', 'Toca cuando quieras dar los buenos días'); el.classList.add('on'); if (Weather.sound) Weather.sound('lull', { x: 0.5 }); }

  N.tick = function (dt) {
    const R = room(); if (!q || !R) return; q.t += dt;
    if (q.phase === 'map') {
      if (!q.set) {
        // First every window has to be there
        if (!HouseMap.ready || q.t < 0.9) { if (q.t > 6) { plan(); down(); } return; }
        for (const n of q.lit) { const s = HouseMap.small(n); if (s) s.hold(); } HouseMap.folk = n => q ? q.folk.filter(f => f.at === n) : []; plan(); q.t = 0; if (!q.folk.length) passing(q.last, 0.4); return;
      }
      for (const f of q.folk) { step(f, dt); if (f.rest && !f.asleep && q.t > f.doze) { f.asleep = true; if (f.spot && f.spot.pose === 'sleeping') f.pose = 'sleeping'; if (f.at !== q.last && !needs(f.at)) q.dark.push([q.t + 0.7, f.at]); } }
      for (const d of q.dark.slice()) if (q.t >= d[0]) { q.dark.splice(q.dark.indexOf(d), 1); if (needs(d[1])) continue; dark(d[1]); passing(d[1], 0.3); }
      const two = q.folk.filter(f => !isPet(f.unit)), there = (two.length ? two : q.folk).every(f => f.in || f.rest);
      if (there && !q.end) q.end = q.t; if (!q.end) { if (q.t > 45) down(); return; }
      // What nobody came by goes out now, and the last animals have a moment to lie down
      if (!q.swept) { q.swept = true; let k = 0; for (const n of q.lit) if (!needs(n) && !q.folk.some(f => f.at === n && !f.asleep) && !q.dark.some(d => d[1] === n)) q.dark.push([q.t + 0.15 + k++ * 0.2, n]); }
      if (q.t > q.end + (two.some(f => f.in) ? 0.3 : 1.2) && (!q.dark.length || q.t > q.end + 1.6)) down();
    } else if (q.phase === 'bed') {
      const once = (k, at, fn) => { if (q.t > at && !q.did[k]) { q.did[k] = 1; fn(); } };
      once('sill', 6.4, () => R.night('sill')); if (!q.abed && (q.t > 4 && R.night('abed') || q.t > 24)) { q.abed = true; q.next = Math.max(q.t + 0.6, 9); }
      if (q.abed && q.t > q.next) { q.next = q.t + 1.1; if (R.night('lamp')) Weather.sound('switch', { x: 0.7, power: 0.7 }); else asleep(); }
    } else if (q.t > 9) el.classList.add('soft');
  };
  N.next = function () {
    const R = room(); if (!q || !R) return N.stop();
    if (q.phase === 'map') { if (!q.set) plan(); down(); } else if (q.phase === 'bed') { R.night('tuck'); R.night('sill'); while (R.night('lamp')); asleep(); } else N.stop(true);
  };
  N.stop = function (morning) {
    if (!N.on) return; N.on = false; if (q) for (const f of q.folk) H.free(H.where(f.unit) ? f.unit : 'two'); q = null; el.classList.remove('on', 'soft'); say(''); if (clock) { const day = clock.day; clock(); clock = null; if (day) HouseMap.changed(); } HouseMap.wake();
    const R = room(); if (R) R.night('morning'); Cabin.night(false); if (R && R.map) Cabin.closeMap(); if (morning && R) Weather.sound('note', { x: 0.5 });
  };
  return N;
})();
