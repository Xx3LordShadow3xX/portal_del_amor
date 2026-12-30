/* ========================================
   ENGINE / DOORS
   What a door of the house looks like. Which doors there are, and where:
   js/data/rooms.js. The room (js/themes/cabin.js) puts them on its walls like
   any other thing, so they stand in its light and in its perspective.

     WOL.Doors.of('nieve/sala') -> [{ key, to, wall, at, stairs, name, carving }]
           the doors of one room. to: the room behind it, 'house/room'
     WOL.Doors.state(door) -> { open 0..1, fill 0..1, locked, covered, soon, busy, flap, swung }
           busy: somebody is in there, the little sign hangs out. flap: it has a flap
           for the animals. swung: how far that stands open, -1..1
           open: how far it has swung. fill: how full the lock is
     WOL.Doors.draw(c, w, h, o)      canvas in centimetres, o.door = door, o.state
     WOL.Doors.W, .H                 size of the whole thing with frame and plate
     WOL.Doors.PLATE, .LOCK, .LEAF   where these parts are, in cm from the top left
   ======================================== */

(function (root) {
  const WOL = root.WOL, TAU = Math.PI * 2;
  const W = 124, H = 218, LEAF = { x: 17, y: 32, w: 90, h: 186 }, PLATE = { x: 12, y: 2, w: 100, h: 20 }, LOCK = { x: 62, y: 128, r: 21 }, SIGN = { x: 25, y: 124, w: 74, h: 21 }, FLAP = { x: 36, y: 160, w: 52, h: 56 };

  const D = { W, H, LEAF, PLATE, LOCK, SIGN, FLAP };

  // How far each door has swung, by the pair of rooms: the same door from both sides
  const swing = new Map();
  D.swing = key => swing.get(key) || 0;
  const flaps = new Map();
  D.flapAt = key => { const t = flaps.get(key); return t === undefined ? 0 : Math.sin(t * 9) * Math.exp(-t * 2.2); };
  D.push = key => flaps.set(key, 0.05);
  D.tick = dt => { for (const [k, t] of flaps) if (t + dt > 2.2) flaps.delete(k); else flaps.set(k, t + dt); };
  D.setSwing = (key, v) => { if (v > 0.001) swing.set(key, Math.min(1, v)); else swing.delete(key); };

  D.of = function (name) {
    const [h, r] = name.split('/'), house = HOUSES[h], out = [];
    (house.doors || []).forEach((q, n) => {
      const side = q.a[0] === r ? 'a' : q.b[0] === r ? 'b' : null; if (!side || root.WOL.Story && !root.WOL.Story.room(h + '/' + q[side === 'a' ? 'b' : 'a'][0])) return;          // a door nobody has found yet is not there
      const me = q[side], to = q[side === 'a' ? 'b' : 'a'], R = house.rooms[to[0]], turn = { up: 'down', down: 'up' };
      // The lock is on the side of the landing; from inside a room its door is simply a door
      out.push({ key: 'door' + n, to: h + '/' + to[0], wall: me[1], at: me[2], there: { wall: to[1], at: to[2] }, stairs: q.stairs ? side === 'a' ? q.stairs : turn[q.stairs] : '', name: R.name, look: house.look || '', carving: side === 'a' ? R.carving : '', front: side === 'a' });
    });
    return out;
  };
  D.state = function (door) {
    if (door.stairs) return { open: 1, fill: 1, locked: false, covered: false, soon: false, busy: false, flap: false, swung: 0 };
    const L = GameState.lock(door.to), locked = door.front && (!L.open || !L.built || !!door.keep);          // keep: full, and about to spring open
    return { open: D.swing(door.key), fill: L.need ? L.has / L.need : 1, locked, covered: door.front && L.secret, soon: !L.built, busy: door.front && WOL.Household.busy(door.to), flap: !locked && WOL.Household.flap(), swung: D.flapAt(door.key) };
  };

  /* ---------- Brushes ---------- */

  const box = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const heart = (c, x, y, r) => {
    c.beginPath(); c.moveTo(x, y + r * 0.98);
    c.bezierCurveTo(x - r * 1.5, y + r * 0.12, x - r * 1.12, y - r * 1.02, x - r * 0.5, y - r * 0.94); c.bezierCurveTo(x - r * 0.2, y - r * 0.92, x - r * 0.04, y - r * 0.68, x, y - r * 0.46);
    c.bezierCurveTo(x + r * 0.04, y - r * 0.68, x + r * 0.2, y - r * 0.92, x + r * 0.5, y - r * 0.94); c.bezierCurveTo(x + r * 1.12, y - r * 1.02, x + r * 1.5, y + r * 0.12, x, y + r * 0.98); c.closePath();
  };

  /* The signs cut into the doors, in a square of about 36 cm around (0, 0).
     Those of the covered doors are only a hint */
  const CARVINGS = {
    leaf(c) { c.beginPath(); c.moveTo(-14, 15); c.bezierCurveTo(-18, -8, -4, -17, 16, -16); c.bezierCurveTo(17, 4, 6, 17, -14, 15); c.moveTo(-17, 18); c.lineTo(7, -7); c.stroke(); },
    brush(c) { c.beginPath(); c.moveTo(15, -16); c.lineTo(-2, 3); c.stroke(); c.beginPath(); c.moveTo(-1, 0); c.bezierCurveTo(-10, 2, -8, 13, -17, 16); c.bezierCurveTo(-4, 20, 6, 12, 3, 4); c.closePath(); c.fill(); },
    tree(c) { c.beginPath(); c.arc(0, -6, 11, 0, TAU); c.moveTo(0, 0); c.lineTo(0, 18); c.moveTo(0, 7); c.lineTo(7, 1); c.stroke(); },
    spoon(c) { c.beginPath(); c.ellipse(-9, -9, 5, 7, 0, 0, TAU); c.moveTo(-9, -2); c.lineTo(-9, 17); c.stroke(); c.beginPath(); c.moveTo(9, 17); c.lineTo(9, 3); for (const w of [3, 7]) { c.moveTo(9, 3); c.bezierCurveTo(9 - w, -3, 9 - w, -13, 9, -16); c.bezierCurveTo(9 + w, -13, 9 + w, -3, 9, 3); } c.stroke(); },
    drop(c) { c.beginPath(); c.moveTo(0, -17); c.bezierCurveTo(6, -6, 12, 0, 12, 7); c.arc(0, 7, 12, 0, Math.PI); c.bezierCurveTo(-12, 0, -6, -6, 0, -17); c.stroke(); },
    moon(c) { c.beginPath(); c.arc(0, 0, 15, 0.6, 5.0); c.bezierCurveTo(-7, -8, -4, 8, 12.4, 8.5); c.stroke(); c.fillRect(8, -10, 5, 5); },
    hanger(c) { c.beginPath(); c.arc(0, -11, 5, Math.PI, 2.4 + Math.PI * 1.75); c.lineTo(0, -3); c.lineTo(17, 10); c.lineTo(-17, 10); c.lineTo(0, -3); c.stroke(); },
    quill(c) { c.beginPath(); c.moveTo(-14, 16); c.lineTo(-4, 4); c.bezierCurveTo(-6, -8, 4, -16, 15, -17); c.bezierCurveTo(15, -4, 8, 5, -4, 4); c.lineTo(9, -10); c.stroke(); },
    notes(c) { c.beginPath(); c.moveTo(-7, 11); c.lineTo(-7, -13); c.lineTo(13, -17); c.lineTo(13, 7); c.moveTo(-7, -7); c.lineTo(13, -11); c.stroke(); for (const [x, y] of [[-11, 12], [9, 8]]) { c.beginPath(); c.ellipse(x, y, 6, 4.6, -0.3, 0, TAU); c.fill(); } },
    dots(c) { for (const x of [-16, -6, 4]) { c.beginPath(); c.arc(x, 0, 3, 0, TAU); c.fill(); } c.beginPath(); c.arc(16, 0, 5.5, 0, TAU); c.stroke(); },
    spiral(c) { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.1, r = 2 + i / 40 * 14; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); },
    waves(c) { for (const x of [-11, 0, 11]) { c.beginPath(); c.moveTo(x, 16); c.bezierCurveTo(x - 9, 6, x + 9, -5, x, -16); c.stroke(); } }
  };

  function boards(c, x, y, w, h, sun) {
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, sun ? '#5fb4c6' : '#6f9690'); g.addColorStop(1, sun ? '#3a8ca6' : '#4d746f'); c.fillStyle = g; c.fillRect(x, y, w, h);
    for (let i = 1; i < 5; i++) box(c, x + w * i / 5 - 1.4, y, 2.8, h, 'rgba(24,44,46,.5)');
    for (const v of [0.1, 0.86]) { box(c, x + 3, y + h * v, w - 6, 11, sun ? '#2f7a94' : '#416460'); box(c, x + 3, y + h * v, w - 6, 3, sun ? '#9fdce6' : '#86aea6'); }
  }

  function lock(c, q) {
    const { x, y, r } = LOCK;
    c.save(); heart(c, x, y, r + 6); c.fillStyle = '#7a5426'; c.fill(); heart(c, x, y - 1, r + 4); c.fillStyle = '#e8b85e'; c.fill();
    heart(c, x, y, r); c.fillStyle = '#3a1526'; c.fill(); c.clip();
    if (q.fill > 0) {
      const top = y + r - (r * 1.96) * Math.min(1, q.fill), g = c.createLinearGradient(0, top, 0, y + r); g.addColorStop(0, '#ff9dbb'); g.addColorStop(0.25, '#ff5f8c'); g.addColorStop(1, '#c81f58');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 40, y + 40); c.lineTo(x - 40, top + 2); c.quadraticCurveTo(x - 10, top - 3, x, top); c.quadraticCurveTo(x + 10, top + 3, x + 40, top - 1); c.lineTo(x + 40, y + 40); c.fill();
    }
    c.fillStyle = 'rgba(255,240,245,.55)'; c.beginPath(); c.ellipse(x - r * 0.52, y - r * 0.5, 4.5, 6.5, 0.6, 0, TAU); c.fill();
    c.restore();
    // The keyhole, while there is nothing in it yet
    if (q.fill < 0.35) { c.fillStyle = '#e8b85e'; c.beginPath(); c.arc(x, y - 3, 4, 0, TAU); c.fill(); box(c, x - 2, y - 2, 4, 11, '#e8b85e'); }
  }

  function cloth(c, u) {
    // u: 0 it hangs, up to 1 it has flown away
    const lift = u * u * 90, w = 116 + u * 30, x = 4 - u * 14, sway = Math.sin(u * 9) * 14 * u;
    c.save(); c.globalAlpha = 1 - Math.max(0, u - 0.6) / 0.4; c.translate(sway, -lift); c.rotate(u * 0.35);
    c.fillStyle = '#7d3f78'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.bezierCurveTo(x + w + 2, 14, x + w - 3, 28, x + w, 38); c.quadraticCurveTo(x + w * 0.88, 29, x + w * 0.76, 36); c.quadraticCurveTo(x + w * 0.63, 44, x + w * 0.5, 34); c.quadraticCurveTo(x + w * 0.37, 26, x + w * 0.25, 37); c.quadraticCurveTo(x + w * 0.12, 45, x, 36); c.closePath(); c.fill(); c.clip();
    for (let i = 0; i < 6; i++) { box(c, x + w * (0.04 + i * 0.17), 0, 7, 50, 'rgba(200,140,196,.6)'); box(c, x + w * (0.12 + i * 0.17), 0, 6, 50, 'rgba(48,16,56,.55)'); }
    box(c, x, 0, w, 4, '#e2b866'); c.restore();
  }

  function stairs(c, way) {
    const { x, y, w, h } = LEAF, up = way === 'up', g = c.createLinearGradient(0, y, 0, y + h);
    if (up) { g.addColorStop(0, '#f0b26a'); g.addColorStop(1, '#5a3424'); } else { g.addColorStop(0, '#4a2c2c'); g.addColorStop(0.55, '#2a1722'); g.addColorStop(1, '#a86a3c'); }
    c.save(); c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + 26); c.quadraticCurveTo(x, y, x + w / 2, y); c.quadraticCurveTo(x + w, y, x + w, y + 26); c.lineTo(x + w, y + h); c.closePath(); c.fillStyle = g; c.fill(); c.clip();
    const n = 8;
    for (let i = up ? n - 1 : 0; up ? i >= 0 : i < n; i += up ? -1 : 1) {
      const e = i / n, s = 1 - e * 0.42, sw = w * s, sx = x + (w - sw) / 2;
      if (up) { const sy = y + h - 17 * (i + 1) * (1 - e * 0.16); box(c, sx, sy, sw, 40, 'rgb(' + [150 - i * 5, 100 - i * 4, 68 - i * 3].join() + ')'); box(c, sx, sy, sw, 5, 'rgb(' + [226 - i * 6, 172 - i * 7, 116 - i * 6].join() + ')'); }
      else { const sy = y + h - 9 - i * 10; box(c, sx, sy, sw, 10, 'rgb(' + [120 - i * 13, 78 - i * 8, 56 - i * 5].join() + ')'); box(c, sx, sy, sw, 3.4, 'rgb(' + [206 - i * 20, 150 - i * 15, 100 - i * 9].join() + ')'); }
    }
    c.strokeStyle = '#e0b078'; c.lineWidth = 5; c.beginPath(); if (up) { c.moveTo(x + 7, y + h - 62); c.lineTo(x + 24, y + 26); } else { c.moveTo(x + 7, y + h - 66); c.lineTo(x + 26, y + h - 34); } c.stroke();
    c.restore();
  }

  // A little door for the animals, with a curved top. It swings up when somebody goes through
  function flap(c, k) {
    const F = FLAP, arch = (x, y, w, h) => { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w * 0.42); c.quadraticCurveTo(x, y, x + w / 2, y); c.quadraticCurveTo(x + w, y, x + w, y + w * 0.42); c.lineTo(x + w, y + h); c.closePath(); };
    arch(F.x - 5, F.y - 5, F.w + 10, F.h + 5); c.fillStyle = '#e6bd8e'; c.fill(); arch(F.x, F.y, F.w, F.h); c.fillStyle = '#ffc67c'; c.fill();
    const high = F.h * (1 - Math.min(0.8, Math.abs(k) * 0.9)); arch(F.x + 1, F.y, F.w - 2, high); c.fillStyle = '#7c4f38'; c.fill(); c.strokeStyle = '#a87350'; c.lineWidth = 3; c.stroke();
    if (high > 34) { c.fillStyle = '#ffd9a0'; const x = F.x + F.w / 2, y = F.y + high * 0.56; c.beginPath(); c.ellipse(x, y + 4, 6.5, 5.4, 0, 0, TAU); c.fill(); for (const [a, b] of [[-8, -3], [-3, -8], [3, -8], [8, -3]]) { c.beginPath(); c.arc(x + a, y + b, 2.6, 0, TAU); c.fill(); } }
  }
  D.flapArt = flap; D.lockArt = lock; D.clothArt = cloth;
  // "Ocupado": a small board on a string over the handle. The word is real writing too
  function sign(c) {
    const q = SIGN; c.strokeStyle = '#f0d9ae'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(q.x + 8, q.y + 2); c.lineTo(q.x + q.w / 2, q.y - 17); c.lineTo(q.x + q.w - 8, q.y + 2); c.stroke();
    box(c, q.x, q.y, q.w, q.h, '#d99aa2'); box(c, q.x + 2, q.y + 2, q.w - 4, q.h - 4, '#74293c');
  }

  D.draw = function (c, w, h, o) {
    const door = o.door, q = o.state, L = LEAF;
    // Frame
    const sun = door.look === 'sun', F = sun ? ['#e9dfcf', '#ffffff', '#fbf5ea', '#c2b49e'] : ['#8a5f40', '#e6bd8e', '#d9b083', '#6d482f'];
    box(c, L.x - 11, L.y - 9, L.w + 22, H - L.y + 9, F[0]); box(c, L.x - 11, L.y - 9, L.w + 22, 4, F[1]); box(c, L.x - 11, L.y - 9, 5, H, F[2]); box(c, L.x + L.w + 6, L.y - 9, 5, H, F[3]);
    if (door.stairs) stairs(c, door.stairs);
    else {
      // What one sees behind it: a warm room
      const g = c.createLinearGradient(0, L.y, 0, L.y + L.h); g.addColorStop(0, '#c98a4e'); g.addColorStop(0.6, '#ffd08a'); g.addColorStop(1, '#a8693c'); c.fillStyle = g; c.fillRect(L.x, L.y, L.w, L.h);
      const wide = Math.max(0.12, Math.cos(q.open * 1.42));
      c.save(); c.translate(L.x, 0); c.transform(wide, 0, 0, 1, 0, 0); c.translate(-L.x, 0);
      boards(c, L.x, L.y, L.w, L.h, sun);
      if (door.carving && CARVINGS[door.carving]) {
        for (const [d, col] of [[1.6, '#a9cfc6'], [0, '#243c3e']]) { c.save(); c.translate(62 + d, 74 + d); c.scale(1.12, 1.12); c.strokeStyle = c.fillStyle = col; c.lineWidth = 4.4; CARVINGS[door.carving](c); c.restore(); }
      }
      if (q.locked) lock(c, q); else { c.fillStyle = '#f3c76c'; c.beginPath(); c.arc(L.x + L.w - 12, L.y + 100, 5.5, 0, TAU); c.fill(); }
      if (q.flap) flap(c, q.swung);
      if (q.busy) sign(c);
      c.restore();
      if (q.open > 0.02) box(c, L.x + L.w * wide, L.y, 3, L.h, 'rgba(40,20,20,.5)');
    }
    // The plate, dark so that light letters stand out. The name on it is real writing: js/ui/names.js
    const P = PLATE; box(c, P.x, P.y, P.w, P.h, sun ? '#e9dcc0' : '#b98a55'); box(c, P.x + 2, P.y + 2, P.w - 4, P.h - 4, sun ? '#1d4c5e' : '#3d231b');
    if (q.covered || o.reveal > 0 && o.reveal < 1) cloth(c, o.reveal || 0);
  };

  /* The lamp of the house: a little lantern on a cord */
  D.lamp = { w: 40, h: 62, light: { x: 20, y: 42, color: '#ffc27a', reach: 430, power: 0.92, flicker: 0.05 }, on: ['ceiling'], flip: false, use: 'lamp' };
  D.drawLamp = function (c, w, h, o) {
    box(c, 18.4, 0, 3.2, 24, '#4a3630'); c.fillStyle = '#6d4d38'; c.beginPath(); c.moveTo(8, 30); c.lineTo(20, 19); c.lineTo(32, 30); c.fill();
    box(c, 9, 30, 22, 24, o.on ? '#ffe9b0' : '#8a8494'); if (o.on) box(c, 14, 34, 12, 18, '#fffbe6');
    for (const x of [7, 18.5, 29]) box(c, x, 29, 3.4, 27, '#5b4032'); box(c, 5, 54, 30, 5, '#7b563d');
  };

  WOL.Doors = D;
})(window);
