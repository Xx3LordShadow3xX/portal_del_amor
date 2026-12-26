/* ========================================
   ENGINE / HOUSEHOLD
   Who is in which room of the house. Only the room in sight has figures that
   move (js/themes/cabin.js); of everybody else we only know the room, and that
   they go on after a while. It costs nothing, and the house is never frozen.

     WOL.Household.units            ['two', 'cat', 'dog', ...]  the two go together
     WOL.Household.where(unit)      'nieve/sala'
     WOL.Household.inside(room)     the units that are there
     WOL.Household.move(unit, room)
     WOL.Household.next(unit)       where it wants to go from here: the next room on the way, or null
     WOL.Household.call(unit, room, seconds)    sets off for that room after so many seconds
     WOL.Household.tick(dt, room, arrive)       room: the one in sight. Everybody else goes on;
                                    arrive(unit, from) when one comes in there
     WOL.Household.gather(room)     everybody at home in one room (a new visit)
   No timers in here: the scene brings the time along.
   ======================================== */

(function (root) {
  const WOL = root.WOL, R = Math.random;
  const units = ['two'].concat(PETS), all = {};
  const HOP = 4.5;                                   // seconds through one room nobody looks at
  // How gladly somebody stays in a kind of room. Landings are only passed through
  const LIKE = { sala: 4, dormitorio: 2.4, cocina: 2.4, bano: 0.8, pasillo: 0.35, altillo: 0.35, sotano: 0.3 };

  const H = { units };
  for (const u of units) all[u] = { room: 'nieve/sala', left: 60 + R() * 120, goal: null };

  const open = name => { const L = GameState.lock(name); return L.open && L.built; };
  const beside = name => WOL.Doors.of(name).map(d => d.to).filter(open);
  // The first step of the shortest way
  function step(from, to) {
    if (from === to) return null;
    const first = new Map(beside(from).map(n => [n, n])), line = [...first.keys()];
    for (let i = 0; i < line.length; i++) { if (line[i] === to) return first.get(to); for (const n of beside(line[i])) if (n !== from && !first.has(n)) { first.set(n, first.get(line[i])); line.push(n); } }
    return null;
  }
  function wish(q) {
    const h = q.room.split('/')[0], list = Object.keys(HOUSES[h].rooms).filter(r => h + '/' + r !== q.room && open(h + '/' + r) && step(q.room, h + '/' + r)); if (!list.length) return null;
    let n = list.reduce((n, r) => n + (LIKE[r] || 1), 0) * R(); for (const r of list) if ((n -= LIKE[r] || 1) <= 0) return h + '/' + r; return h + '/' + list[0];
  }
  const stay = q => { q.left = (LIKE[q.room.split('/')[1]] || 1) < 0.5 ? 6 + R() * 10 : 50 + R() * 110; };

  H.where = u => all[u].room;
  H.inside = room => units.filter(u => all[u].room === room);
  H.goal = u => all[u].goal;
  H.move = function (u, room) { const q = all[u]; q.room = room; if (q.goal === room) q.goal = null; if (q.goal) q.left = HOP; else stay(q); };
  H.next = function (u) { const q = all[u]; if (!q.goal || q.goal === q.room) q.goal = wish(q); const n = q.goal && step(q.room, q.goal); if (!n) q.goal = null; return n; };
  H.call = (u, room, seconds) => { const q = all[u]; if (q.room === room) return; q.goal = room; q.left = seconds || 0; };
  H.gather = room => { for (const u of units) { all[u].room = room; all[u].goal = null; stay(all[u]); } };
  H.tick = function (dt, seen, arrive) {
    for (const u of units) {
      const q = all[u]; if (q.room === seen || (q.left -= dt) > 0) continue;
      const from = q.room, to = H.next(u); if (!to) { stay(q); continue; }
      H.move(u, to); if (to === seen) arrive(u, from);
    }
  };

  WOL.Household = H;
})(window);
