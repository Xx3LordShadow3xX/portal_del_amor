/* ========================================
   ENGINE / HOUSEHOLD
   Who is in which room of which house. Only the room in sight has figures that
   move (js/themes/cabin.js); of everybody else we only know the room, and that
   they go on after a while. It costs nothing, and the house is never frozen.

   Everybody lives a life of their own. He and she are two people with their own
   ways; only when they do something together are they one pair ('two'). Each has
   rooms and hours they are fond of, and a pace of their own. Nobody comes because
   she looks into a room, a full room draws nobody in, and an empty one is fine.
   Everybody is in one place at a time and keeps it: from room to room, from house
   to house, in every weather and after the page was closed (setting `casa-donde`).

     WOL.Household.units            ['he', 'she', 'cat', ...], or while the two are a pair
                                    ['two', 'cat', ...]
     WOL.Household.split() .join()  they part, they are together again
     WOL.Household.busy(room)       one of them is in a room where one closes the door behind
                                    oneself (`private` in js/data/rooms.js): it is occupied
     WOL.Household.shut(room, unit) that door is closed for this one. A flap lets animals through
     WOL.Household.where(unit)      'nieve/sala'
     WOL.Household.inside(room)     the units that are there
     WOL.Household.move(unit, room)
     WOL.Household.next(unit)       where it wants to go from here: the next room on the way, or null
     WOL.Household.call(unit, room, seconds)    sets off for that room after so many seconds
     WOL.Household.send(unit, room, seconds)    she sent them: nothing keeps them, and they stay there a while
     WOL.Household.sent(unit)       the room she sent them to, while that lasts. free(unit) ends it
     WOL.Household.tick(dt, room, arrive)       room: the one in sight. Everybody else goes on;
                                    arrive(unit, from) when one comes in there
     WOL.Household.restless(unit)   0..1: how likely one goes elsewhere when done with something
     WOL.Household.gather(room, came)   the two come into one room (a special moment), and with them
                                    the animals for which came(pet) is true. Without came: all
     WOL.Household.far(a, b)        two rooms in different houses. Between their living rooms one is
                                    on the way for a while: out(unit) says so, and nobody sees them
     WOL.Household.travel(unit, room, seconds)  they come over from the other house, and are in
                                    that room after so many seconds. land(unit): they are there now
     WOL.Household.hurry(unit)      whoever is on the way walks faster
     WOL.Household.outdoors(pet, house)   it is seen outside before that house. Later it comes in
                                    through the front door
     WOL.Household.abroad(unit, house)    it is in another house, so it cannot be seen here
     WOL.Household.here(unit, room)       it is standing in this room, whatever was noted down
     WOL.Household.climbs(unit, room)           false for whoever cannot get up there; ground(room): where they wait
     WOL.Household.stays(unit, seconds)    it is busy for so long: it stays where it is until then
     WOL.Household.wake()           she comes back after a while: some have moved on meanwhile
     WOL.Household.hour             the hour in there, if it is not the one of the clock
   No timers in here: the scene brings the time along.
   ======================================== */

(function (root) {
  const WOL = root.WOL, R = Math.random, { exp, max, min, pow } = Math;
  const all = {}, isPet = u => PETS.includes(u), OTHER = { he: 'she', she: 'he' };
  // Only the animals that have arrived live here (js/engine/pack.js)
  let apart = true, units = ['he', 'she'].concat(WOL.Pack.list());
  const HOP = 4.5;                                   // seconds through one room nobody looks at
  // How gladly somebody stays in a kind of room. Landings are mostly passed through
  const LIKE = { sala: 2.8, dormitorio: 2.2, cocina: 2.3, bano: 0.8, pasillo: 0.8, altillo: 0.8, sotano: 0.6, vestidor: 1, estudio: 1.8, musica: 2, cine: 1.6, spa: 1.2, sauna: 0.7, terraza: 1.8, jardin: 2.8, piscina: 2.4, invernadero: 1.5, taller: 1.6, verano: 1.2, arbol: 1.1 };
  const LANDING = ['pasillo', 'altillo', 'sotano'];
  // And who is fonder of what. pace: how long they stay before something else calls
  const OWN = {
    he: { pace: 1, cocina: 1.5, musica: 1.5, cine: 1.3, jardin: 1.2, estudio: 0.9, vestidor: 0.4, spa: 0.6, piscina: 1.1 },
    she: { pace: 1.1, vestidor: 1.5, estudio: 1.4, taller: 1.6, dormitorio: 1.2, invernadero: 1.5, terraza: 1.3, bano: 1.2, cocina: 0.9 },
    two: { pace: 1, cine: 1.5, dormitorio: 1.3, verano: 1.5, spa: 1.3 },
    cat: { pace: 0.75, altillo: 1.7, estudio: 1.5, invernadero: 1.5, cocina: 1.2, arbol: 2, sala: 0.8, piscina: 0.3, sauna: 0.6 },
    luna: { pace: 1.8, dormitorio: 1.9, vestidor: 1.6, spa: 1.2, musica: 1.2, sala: 0.8, jardin: 0.7, piscina: 0.15, arbol: 0.6 },
    pup: { pace: 0.55, dormitorio: 1.3, cocina: 1.3, sala: 1.1, jardin: 1.3, cine: 1.2, sotano: 0.5 },
    dog: { pace: 1, jardin: 1.8, piscina: 1.5, pasillo: 1.8, cocina: 1.4, sotano: 1.5, dormitorio: 0.7, sauna: 0.4 },
    saga: { pace: 1.2, jardin: 1.7, terraza: 1.5, piscina: 1.3, pasillo: 1.5, musica: 1.2, taller: 1.2, dormitorio: 0.8, sauna: 0.4 }
  };

  const H = { get units() { return units; }, get apart() { return apart; }, hour: null };
  for (const u of ['two', 'he', 'she'].concat(PETS)) all[u] = { u, room: u === 'two' || isPet(u) && !WOL.Pack.has(u) ? '' : 'nieve/sala', left: 20 + R() * 100, goal: null, out: 0, from: null };

  const houseOf = name => name.split('/')[0], hallOf = h => h + '/' + HOUSES[h].start, others = h => Object.keys(HOUSES).filter(k => k !== h), kindOf = name => name.split('/')[1];
  // Nobody wanders over to a house she has never been in
  H.known = h => h === 'nieve' || typeof GameState !== 'undefined' && !!GameState.setting('casa-' + h, false);
  H.far = (a, b) => !!a && !!b && houseOf(a) !== houseOf(b);
  H.out = u => u === 'two' && apart ? all.he.out > 0 && all.she.out > 0 : all[u].out > 0;
  H.land = u => { all[u].out = 0; };
  H.climbs = (u, room) => !isPet(u) || CHARACTERS[u].kind === 'cat' || !roomOf(room).climb || CHARACTERS[u].size < 1;
  H.ground = room => houseOf(room) + '/' + roomOf(room).climb;
  const roomOf = name => { const [h, r] = String(name).split('/'); return HOUSES[h] && HOUSES[h].rooms[r]; };
  // Into such a room one goes alone, and the others wait
  const alone = name => !!name && !!roomOf(name).private;
  H.alone = alone;
  H.busy = name => alone(name) && ['he', 'she'].some(u => all[u].room === name);
  H.flap = () => GameState.owns('cat-flap');
  H.shut = (name, u) => H.busy(name) && all[u].room !== name && !(isPet(u) && H.flap());

  // (the bedroom waits until his letter was read)
  const open = name => { const L = GameState.lock(name); return L.open && L.built && !(name === 'nieve/dormitorio' && GameState.letter && GameState.letter('dormitorio') === 'new'); };
  const beside = name => WOL.Doors.of(name).map(d => d.to).filter(open);
  // The first step of the shortest way
  function step(from, to) {
    if (from === to) return null;
    // Out through one front door and in through the other
    if (H.far(from, to)) { const hall = hallOf(houseOf(from)); if (from === hall) return hallOf(houseOf(to)); to = hall; }
    const first = new Map(beside(from).map(n => [n, n])), line = [...first.keys()];
    for (let i = 0; i < line.length; i++) { if (line[i] === to) return first.get(to); for (const n of beside(line[i])) if (n !== from && !first.has(n)) { first.set(n, first.get(line[i])); line.push(n); } }
    return null;
  }

  /* ---------- What draws them ---------- */

  const hourNow = () => { if (typeof H.hour === 'number') return H.hour; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const within = (h, a, b) => a <= b ? h >= a && h < b : h >= a || h < b, OUTSIDE = ['jardin', 'piscina', 'terraza', 'arbol'];
  const night = () => within(hourNow(), 23, 6);
  function mood(u, r) {
    const h = hourNow(), pet = isPet(u);
    if (night()) return r === 'dormitorio' ? pet ? 1.8 : 3.2 : OUTSIDE.includes(r) ? 0.25 : r === 'sala' ? 0.8 : pet ? 1 : 0.6;
    if (within(h, 6, 10)) return r === 'cocina' ? 1.8 : r === 'bano' ? 1.5 : 1;
    if (within(h, 12, 15) && r === 'cocina') return 1.5;
    if (within(h, 10, 19) && OUTSIDE.includes(r)) return 1.4;
    if (within(h, 18, 23) && ['sala', 'cine', 'verano', 'musica'].includes(r)) return 1.4;
    return 1;
  }
  // How many bodies are in a room, or on the way there. A pair counts for two
  const crowd = (name, me) => units.reduce((n, u) => u !== me && (all[u].goal || all[u].room) === name ? n + (u === 'two' ? 2 : 1) : n, 0);
  H.crowd = crowd;
  const draw = (u, name) => { const r = kindOf(name), n = crowd(name, u); return (LIKE[r] || 1) * (OWN[u][r] || 1) * (!isPet(u) && LANDING.includes(r) ? 0.15 : 1) * mood(u, r) / (1 + 0.6 * pow(n, 1.9)); };
  const canBe = (u, name) => open(name) && H.climbs(u, name) && !(!isPet(u) && (u === 'two' && alone(name) || H.busy(name) && all[u].room !== name));
  function taste(u, h, not) {
    const list = Object.keys(HOUSES[h].rooms).map(r => h + '/' + r).filter(n => n !== not && canBe(u, n) && (!not || step(not, n))); if (!list.length) return null;
    const w = list.map(n => draw(u, n)); let n = w.reduce((a, b) => a + b, 0) * R(); for (let i = 0; i < w.length; i++) if ((n -= w[i]) <= 0) return list[i]; return list[0];
  }
  function wish(q) {
    const u = q.u, o = OTHER[u] && apart ? all[OTHER[u]] : null, h = houseOf(q.room);
    // Now and then one looks for the other one
    if (o && !o.out && o.room !== q.room && (!H.far(o.room, q.room) || R() < 0.4) && !alone(o.room) && R() < (night() ? 0.35 : 0.22)) return o.room;
    // And seldom somebody feels like the other house
    const away = others(h).filter(H.known); if (away.length && R() < 0.025) return hallOf(away[R() * away.length | 0]);
    return taste(u, h, q.room);
  }
  // Done with something here: does it go elsewhere? The fuller the room, the sooner
  H.restless = u => { const q = all[u], n = q.room ? crowd(q.room, u) : 0; return H.sent(u) === q.room ? 0 : min(0.7, (isPet(u) ? 0.24 : 0.2) / OWN[u].pace + (n > 2 ? 0.16 * (n - 1) : 0.05 * n)); };
  const stay = q => { const r = kindOf(q.room), k = OWN[q.u].pace * (night() ? 1.7 : 1); q.left = LANDING.includes(r) && !isPet(q.u) ? 6 + R() * 10 : (60 + R() * 130) * k * min(1.3, max(0.6, (LIKE[r] || 1) / 2)); };

  // It is in the middle of something that lasts so much longer (js/themes/cabin.js): until then nothing else calls
  H.stays = (u, sec) => { const q = all[u]; if (!q || q.goal || H.sent(u)) return; q.till = Date.now() + sec * 1000; q.left = max(q.left, sec); };
  const held = q => q.till > Date.now(); H.staying = u => held(all[u]);

  /* ---------- The two ---------- */

  H.split = function () { if (apart) return; apart = true; units = ['he', 'she'].concat(WOL.Pack.list()); for (const u of ['he', 'she']) { all[u].out = all.two.out; all[u].from = all.two.from; all[u].room = all.two.room; all[u].goal = null; stay(all[u]); } if (H.sent('two')) for (const u of ['he', 'she']) sent[u] = Object.assign({}, sent.two); delete sent.two; all.two.room = ''; all.two.goal = null; all.two.out = 0; H.parted = H.clock; dirty = true; };
  H.join = function (room) { if (!apart) return; const s = H.sent('he') ? sent.he : H.sent('she') ? sent.she : null; apart = false; if (s) sent.two = s; delete sent.he; delete sent.she; H.tray = room ? H.tray : null; units = ['two'].concat(WOL.Pack.list()); all.two.out = all.he.out = all.she.out = 0; all.two.room = room || all.he.room; all.two.goal = null; all.he.room = all.she.room = ''; all.he.goal = all.she.goal = null; stay(all.two); dirty = true;
    // One of them was called, and met the other on the way: then both come
    if (s && s.room !== all.two.room) { all.two.goal = s.room; all.two.left = 1; } };
  H.parted = -1e9;                                   // when they last went different ways

  H.where = u => all[u].room;
  H.inside = room => units.filter(u => all[u].room === room && !(all[u].out > 0));
  H.goal = u => all[u].goal;
  // Nobody can be anywhere before they have arrived
  const absent = u => isPet(u) && !WOL.Pack.has(u);
  H.move = function (u, room) {
    if (absent(u)) return; const q = all[u], s = H.sent(u); dirty = true; if (H.far(q.room, room)) { q.from = q.room; q.out = 7 + R() * 4; } else q.out = 0; q.room = room; if (q.goal === room) q.goal = null;
    if (q.goal) q.left = s ? isPet(u) && CHARACTERS[u].kind === 'cat' ? 3.4 : 1.7 : HOP; else { stay(q); if (s === room) { sent[u].until = H.clock + SENT; q.left = SENT; } }
  };
  H.here = (u, room) => { if (absent(u)) return; const q = all[u]; if (q.room === room && !(q.out > 0)) return; q.room = room; q.out = 0; if (q.goal === room) q.goal = null; dirty = true; };
  H.next = function (u) { const q = all[u], s = H.sent(u); if (s && s !== q.room) q.goal = s; if (!q.goal || q.goal === q.room) q.goal = wish(q); const n = q.goal && step(q.room, q.goal); if (!n) q.goal = null; return n; };
  // The room through which somebody from `from` comes in at `to`
  H.first = (from, to) => { if (!from || from === to) return null; let at = from; for (let i = 0; i < 12; i++) { const n = step(at, to); if (!n) return null; if (n === to) return at; at = n; } return null; };
  H.call = (u, room, seconds) => { const q = all[u]; if (!q.room || q.room === room || u === 'two' && alone(room) || !H.climbs(u, room)) return; q.goal = room; q.left = seconds || 0; };
  H.gather = (room, came) => { H.join(room); sent = {}; for (const u of units) { if (isPet(u) && came && !came(u)) continue; all[u].room = room; all[u].goal = null; all[u].out = 0; stay(all[u]); } dirty = true; };
  /* She sent somebody: they go there without looking left or right, and stay a good
     while. free(): back to whatever they like */
  const SENT = 75; let sent = {};
  H.send = function (u, room, wait) {
    if (u !== 'two' && OTHER[u] && !apart) H.split(); if (u === 'two' && alone(room)) return false; if (u === 'two' && apart) { for (const k of ['he', 'she']) H.send(k, room, wait); return true; }
    if (!H.climbs(u, room)) room = H.ground(room); const q = all[u]; if (!q.room) return false; sent[u] = { room, until: H.clock + 240 }; q.goal = q.room === room ? null : room; q.left = max(0, wait || 0); if (q.out > 0) q.out = min(q.out, 2.5); if (q.room === room) sent[u].until = H.clock + SENT; return true;
  };
  // Over from the other house: some seconds under the open sky, then the front door, then the way through the rooms
  H.travel = function (u, room, seconds) {
    if (absent(u)) return;
    if (u === 'two' && apart) { ['he', 'she'].forEach((k, i) => { if (H.far(all[k].room, room)) H.travel(k, room, seconds + i * 0.9); else H.send(k, room, 0); }); return; }
    if (u !== 'two' && OTHER[u] && !apart) H.split(); if (!H.climbs(u, room)) room = H.ground(room); const q = all[u], hall = hallOf(houseOf(room)); let n = 0; for (let at = hall; at && at !== room && n < 12; n++) at = step(at, room);
    q.from = hallOf(houseOf(q.room)); q.room = hall; q.goal = room === hall ? null : room; q.out = max(2.5, seconds - n * 1.7); q.left = SENT; sent[u] = { room, until: H.clock + 240 }; dirty = true;
  };
  H.hurry = u => { for (const k of u === 'two' && apart ? ['he', 'she'] : [u]) if (all[k].out > 0) all[k].out = min(all[k].out, 2.5); };
  H.sent = u => !!sent[u] && sent[u].until > H.clock && sent[u].room;
  H.free = u => { delete sent[u]; if (u === 'two') for (const k of ['he', 'she']) { delete sent[k]; all[k].goal = null; } all[u].goal = null; };
  // It smells of food: whoever is fond of it may come to have a look, from next door
  H.smell = room => { for (const u of ['dog', 'saga', 'pup']) if (all[u].room !== room && !all[u].goal && !H.sent(u) && !(all[u].out > 0) && beside(room).includes(all[u].room) && R() < 0.4) H.call(u, room, 1 + R() * 6); };
  // Who is so busy that nobody may disturb: under the shower
  H.engaged = u => !isPet(u) && !!all[u].room && alone(all[u].room);
  // Seen in the snow or in the grass before that house: then it is not inside
  H.outdoors = (u, h) => { if (!H.known(h) || absent(u)) return; const q = all[u], o = others(h)[0]; q.room = hallOf(h); q.from = o ? hallOf(o) : null; q.goal = null; if (!(q.out > 0)) q.soon = 8 + R() * 45; q.out = q.soon; delete sent[u]; dirty = true; };
  H.abroad = (u, h) => { const q = all[u]; return !!q && !!q.room && houseOf(q.room) !== h; };
  H.tray = null;                                     // who carries the breakfast upstairs
  H.clock = 0;                                       // seconds the house has lived
  let awake = Date.now();                            // when somebody last looked
  H.tick = function (dt, seen, arrive) {
    H.clock += dt; const now = Date.now(); if (now - awake > 90000) pass((now - awake) / 1000, seen); awake = now;
    for (const u of units.slice()) {
      const q = all[u]; if (!q.room) continue;
      if (q.out > 0) { if ((q.out -= dt) <= 0) { q.out = 0; if (q.goal) q.left = 1.7; else q.left = min(q.left, 4 + R() * 20); if (q.room === seen) arrive(u, q.from); } continue; }
      if (q.room === seen || (q.left -= dt) > 0) continue;
      // They did something together, and now each goes on alone
      if (u === 'two' && !q.goal && R() < (night() ? 0.4 : 0.75)) { H.split(); all[R() < 0.5 ? 'he' : 'she'].left = 0; break; }
      const from = q.room, to = H.next(u); if (!to) { stay(q); continue; }
      // Somebody is in there: wait a little, or think of something else. Whoever was sent waits as long as it takes
      if (H.shut(to, u)) { if (!H.sent(u) && R() < 0.4) { q.goal = null; stay(q); } else { q.left = H.sent(u) ? 2 + R() * 2 : 6 + R() * 6; if (H.sent(u)) sent[u].until = H.clock + 120; } continue; }
      H.move(u, to); if (to === seen && !(q.out > 0)) { arrive(u, from); continue; }
      // They meet somewhere: sometimes they stay together for a while
      const o = OTHER[u] && apart && !q.goal ? all[OTHER[u]] : null;
      if (o && o.room === to && !(o.out > 0) && !o.goal && !alone(to) && (H.sent(u) && H.sent(OTHER[u]) || !H.sent(u) && !H.sent(OTHER[u]) && R() < (night() && kindOf(to) === 'dormitorio' ? 0.8 : 0.45))) { H.join(); break; }
    }
    if (dirty && now - kept > 20000) keep();
  };

  /* ---------- Kept for the next time ----------
     { v: 1, t: when, at: { he: 'nieve/cocina', ... } }. Rooms that are gone or closed
     are forgotten. While she was away the house went on: after a long time
     nearly everybody is somewhere else, and one or another in the other house */

  const NAME = 'casa-donde', living = () => ['he', 'she'].concat(WOL.Pack.list()); let dirty = false, kept = 0;
  function keep() {
    if (typeof GameState === 'undefined') return; const at = {}; for (const u of living()) at[u] = all[u].room || all.two.room; kept = Date.now(); dirty = false;
    const d = { v: 1, t: kept, at }; if (GameState.keep) GameState.keep(NAME, d); else GameState.set(NAME, d);
  }
  const settle = (u, room) => { all[u].room = room; all[u].goal = null; all[u].out = 0; stay(all[u]); all[u].left *= R(); };
  // So many seconds nobody looked. Whoever is in the room in sight stays there
  function pass(sec, seen) {
    const k = 1 - exp(-sec / 2400); if (!apart && all.two.room !== seen && !held(all.two) && R() < k) H.split();
    for (const u of units.slice().sort(() => R() - 0.5)) {
      const q = all[u]; if (!q.room || q.room === seen || H.sent(u) || held(q) || R() > k) continue; let h = houseOf(q.room); const away = others(h).filter(H.known); if (away.length && R() < (sec > 6 * 3600 ? 0.3 : 0.04)) h = away[0];
      q.goal = null; const to = taste(u, h, null); if (to && to !== seen) settle(u, to);
    }
    dirty = true;
  }
  H.wake = () => { const now = Date.now(); if (now - awake > 90000) pass((now - awake) / 1000, null); awake = now; };
  /* Somebody has arrived, or her progress came from another browser and other animals live
     here now. room: where whoever is new stands */
  function roster(room) {
    units = (apart ? ['he', 'she'] : ['two']).concat(WOL.Pack.list());
    for (const k of PETS) {
      if (absent(k)) { all[k].room = ''; all[k].goal = null; all[k].out = 0; delete sent[k]; }
      else if (!all[k].room) settle(k, room || taste(k, 'nieve', null) || 'nieve/sala');
    }
    dirty = true;
  }
  WOL.Pack.on(d => roster(d.room));
  function begin() {
    let d = null; try { d = GameState.setting(NAME, null); } catch (e) { d = null; }
    const at = d && typeof d === 'object' && d.at && typeof d.at === 'object' ? d.at : {}, new_ = !d || !d.at; const WHO = living(); for (const u of WHO) all[u].room = '';
    for (const u of WHO.slice().sort(() => R() - 0.5)) { const r = typeof at[u] === 'string' && at[u]; all[u].room = r && roomOf(r) && H.known(houseOf(r)) && canBe(u, r) ? r : ''; }
    // The first time: each somewhere in the house
    for (const u of WHO.slice().sort(() => R() - 0.5)) if (!all[u].room) all[u].room = taste(u, 'nieve', null) || 'nieve/sala';
    for (const u of WHO) settle(u, all[u].room); if (!new_) pass(max(0, min(1e8, (Date.now() - (+d.t || 0)) / 1000)), null); dirty = false;
  }
  if (typeof GameState !== 'undefined') {
    begin();
    // Her progress came from somewhere else, or began anew: whoever is in a room that is closed now goes home
    GameState.on('settings', d => { if (d.all) for (const u of units) if (all[u].room && !(H.known(houseOf(all[u].room)) && open(all[u].room))) { const h = H.known(houseOf(all[u].room)) ? houseOf(all[u].room) : 'nieve'; settle(u, taste(u, h, null) || hallOf(h)); } });
    const last = () => { if (!dirty) return; keep(); SaveFile.flush(); };
    root.addEventListener('pagehide', last); document.addEventListener('visibilitychange', () => { if (document.hidden) last(); });
  }

  WOL.Household = H;
})(window);
