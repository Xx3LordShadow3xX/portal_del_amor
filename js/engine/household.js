/* ========================================
   ENGINE / HOUSEHOLD
   Who is in which room of the house. Only the room in sight has figures that
   move (js/themes/cabin.js); of everybody else we only know the room, and that
   they go on after a while. It costs nothing, and the house is never frozen.

     WOL.Household.units            ['two', 'cat', 'dog', ...]  the two go together, or for a
                                    while each alone: ['he', 'she', 'cat', ...]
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
     WOL.Household.gather(room, came)   the two come into one room (a new visit), and with them
                                    the animals for which came(pet) is true. Without came: all
     WOL.Household.far(a, b)        two rooms in different houses. Between their living rooms one is
                                    on the way for a while: out(unit) says so, and nobody sees them
     WOL.Household.travel(unit, room, seconds)  they come over from the other house, and are in
                                    that room after so many seconds. land(unit): they are there now
     WOL.Household.climbs(unit, room)           false for whoever cannot get up there; ground(room): where they wait
   No timers in here: the scene brings the time along.
   ======================================== */

(function (root) {
  const WOL = root.WOL, R = Math.random;
  const all = {}, isPet = u => PETS.includes(u), OTHER = { he: 'she', she: 'he' };
  let apart = false, units = ['two'].concat(PETS);
  const HOP = 4.5;                                   // seconds through one room nobody looks at
  // How gladly somebody stays in a kind of room. Landings are only passed through
  const LIKE = { sala: 4, dormitorio: 2.4, cocina: 2.4, bano: 0.8, pasillo: 0.35, altillo: 0.35, sotano: 0.3, vestidor: 1, estudio: 1.6, musica: 2, cine: 1.6, spa: 1.2, sauna: 0.8, terraza: 1.6, jardin: 3, piscina: 2.6, invernadero: 1.2, taller: 1.5, verano: 1.2, arbol: 1.2 };

  const H = { get units() { return units; }, get apart() { return apart; } };
  for (const u of units.concat(['he', 'she'])) all[u] = { room: 'nieve/sala', left: 60 + R() * 120, goal: null };
  all.he.room = all.she.room = '';

  const houseOf = name => name.split('/')[0], hallOf = h => h + '/' + HOUSES[h].start, others = h => Object.keys(HOUSES).filter(k => k !== h);
  // Nobody wanders over to a house she has never been in
  H.known = h => h === 'nieve' || typeof GameState !== 'undefined' && !!GameState.setting('casa-' + h, false);
  H.far = (a, b) => !!a && !!b && houseOf(a) !== houseOf(b);
  H.out = u => u === 'two' && apart ? all.he.out > 0 && all.she.out > 0 : all[u].out > 0;
  H.land = u => { all[u].out = 0; };
  H.climbs = (u, room) => !isPet(u) || CHARACTERS[u].kind === 'cat' || !roomOf(room).climb || CHARACTERS[u].size < 1;
  H.ground = room => houseOf(room) + '/' + roomOf(room).climb;
  const roomOf = name => { const [h, r] = name.split('/'); return HOUSES[h].rooms[r]; };
  // Into such a room one goes alone, and the others wait
  const alone = name => !!name && !!roomOf(name).private;
  H.alone = alone;
  H.busy = name => alone(name) && ['he', 'she'].some(u => all[u].room === name);
  H.flap = () => GameState.owns('cat-flap');
  H.shut = (name, u) => H.busy(name) && !(isPet(u) && H.flap());

  const open = name => { const L = GameState.lock(name); return L.open && L.built; };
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
  function wish(q) {
    const u = Object.keys(all).find(k => all[k] === q), o = OTHER[u] && all[OTHER[u]].room;
    // Whoever went to get something comes back sooner or later
    if (o && o !== q.room && !alone(o) && R() < 0.6) return o;
    const h = houseOf(q.room), away = others(h).filter(H.known);
    if (away.length && R() < (seenIn && H.far(seenIn, q.room) ? 0.3 : 0.06)) return hallOf(away[R() * away.length | 0]);
    const list = Object.keys(HOUSES[h].rooms).filter(r => h + '/' + r !== q.room && open(h + '/' + r) && step(q.room, h + '/' + r) && !(!isPet(u) && (u === 'two' && alone(h + '/' + r) || H.busy(h + '/' + r))) && H.climbs(u, h + '/' + r)); if (!list.length) return null;
    let n = list.reduce((n, r) => n + (LIKE[r] || 1), 0) * R(); for (const r of list) if ((n -= LIKE[r] || 1) <= 0) return h + '/' + r; return h + '/' + list[0];
  }
  const stay = q => { q.left = (LIKE[q.room.split('/')[1]] || 1) < 0.5 ? 6 + R() * 10 : apart && !isPet(Object.keys(all).find(k => all[k] === q)) ? 22 + R() * 30 : 50 + R() * 110; };
  H.split = function () { if (apart) return; apart = true; units = ['he', 'she'].concat(PETS); for (const u of ['he', 'she']) { all[u].out = all.two.out; all[u].from = all.two.from; all[u].room = all.two.room; all[u].goal = null; stay(all[u]); } all.two.room = ''; all.two.goal = null; };
  H.join = function (room) { if (!apart) return; apart = false; const s = H.sent('he') ? sent.he : H.sent('she') ? sent.she : null; if (s) sent.two = s; delete sent.he; delete sent.she; H.tray = room ? H.tray : null; units = ['two'].concat(PETS); all.two.out = all.he.out = all.she.out = 0; all.two.room = room || all.he.room; all.two.goal = null; all.he.room = all.she.room = ''; stay(all.two);
    // One of them was called, and met the other on the way: then both come
    if (s && s.room !== all.two.room) { all.two.goal = s.room; all.two.left = 1; } };

  H.where = u => all[u].room;
  H.inside = room => units.filter(u => all[u].room === room && !(all[u].out > 0));
  H.goal = u => all[u].goal;
  H.move = function (u, room) { const q = all[u]; if (H.far(q.room, room)) { q.from = q.room; q.out = 7 + R() * 4; } else q.out = 0; q.room = room; if (q.goal === room) q.goal = null; if (q.goal) q.left = H.sent(u) ? isPet(u) && CHARACTERS[u].kind === 'cat' ? 3.4 : 1.7 : HOP; else { stay(q); if (H.sent(u)) { sent[u].until = H.clock + SENT; q.left = SENT; } } };
  H.next = function (u) { const q = all[u]; if (!q.goal || q.goal === q.room) q.goal = wish(q); const n = q.goal && step(q.room, q.goal); if (!n) q.goal = null; return n; };
  // The room through which somebody from `from` comes in at `to`
  H.first = (from, to) => { if (!from || from === to) return null; let at = from; for (let i = 0; i < 12; i++) { const n = step(at, to); if (!n) return null; if (n === to) return at; at = n; } return null; };
  H.call = (u, room, seconds) => { const q = all[u]; if (!q.room || q.room === room || u === 'two' && alone(room) || !H.climbs(u, room)) return; q.goal = room; q.left = seconds || 0; };
  H.gather = (room, came) => { H.join(room); for (const u of units) { if (isPet(u) && came && !came(u)) continue; all[u].room = room; all[u].goal = null; all[u].out = 0; stay(all[u]); } };
  /* She sent somebody: they go there without looking left or right, and stay a good
     while. free(): back to whatever they like */
  const SENT = 75; let sent = {};
  H.send = function (u, room, wait) {
    if (u !== 'two' && OTHER[u] && !apart) H.split(); if (u === 'two' && apart) { for (const k of ['he', 'she']) H.send(k, room, wait); return true; }
    if (!H.climbs(u, room)) room = H.ground(room); const q = all[u]; if (!q.room || u === 'two' && alone(room)) return false; sent[u] = { room, until: H.clock + 60 }; q.goal = q.room === room ? null : room; q.left = Math.max(0, wait || 0); if (q.room === room) sent[u].until = H.clock + SENT; return true;
  };
  // Over from the other house: some seconds under the open sky, then the front door, then the way through the rooms
  H.travel = function (u, room, seconds) {
    if (u === 'two' && apart) { H.travel('he', room, seconds); H.travel('she', room, seconds + 0.9); return; }
    if (u !== 'two' && OTHER[u] && !apart) H.split(); if (!H.climbs(u, room)) room = H.ground(room); const q = all[u], hall = hallOf(houseOf(room)); let n = 0; for (let at = hall; at && at !== room && n < 12; n++) at = step(at, room);
    q.from = hallOf(houseOf(q.room)); q.room = hall; q.goal = room === hall ? null : room; q.out = Math.max(2.5, seconds - n * 1.7); q.left = SENT; sent[u] = { room, until: H.clock + 90 };
  };
  H.sent = u => !!sent[u] && sent[u].until > H.clock && sent[u].room;
  H.free = u => { delete sent[u]; if (u === 'two') { delete sent.he; delete sent.she; } if (all[u].room) all[u].goal = null; };
  // It smells of food: whoever is fond of it comes to have a look
  H.smell = room => { for (const u of ['dog', 'saga', 'pup']) if (all[u].room !== room && !all[u].goal && !H.sent(u) && R() < 0.7) H.call(u, room, 1 + R() * 6); };
  // Who is so busy that nobody may disturb: under the shower
  H.engaged = u => !isPet(u) && all[u].room && alone(all[u].room);
  H.tray = null;                                     // who carries the breakfast upstairs
  let seenIn = null;                                 // the room in sight
  H.clock = 0;                                       // seconds the house has lived
  H.tick = function (dt, seen, arrive) {
    H.clock += dt; seenIn = seen;
    if (apart && all.he.room === all.she.room && all.he.room !== seen && !(all.he.out > 0) && !(all.she.out > 0)) H.join();
    for (const u of units) {
      const q = all[u];
      if (q.out > 0) { if ((q.out -= dt) <= 0) { q.out = 0; if (q.goal) q.left = 1.7; if (q.room === seen) arrive(u, q.from); } continue; }
      if (!q.room || q.room === seen || (q.left -= dt) > 0) continue;
      if (u === 'two' && !q.goal && R() < 0.35) { H.split(); all[R() < 0.5 ? 'he' : 'she'].left = 0; return; }
      const from = q.room, to = H.next(u); if (!to) { stay(q); continue; }
      // Somebody is in there: wait a little, or think of something else
      if (H.shut(to, u)) { if (R() < 0.4) { q.goal = null; stay(q); } else q.left = 6 + R() * 6; continue; }
      H.move(u, to); if (to === seen && !(q.out > 0)) arrive(u, from);
    }
  };

  WOL.Household = H;
})(window);
