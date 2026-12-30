/* ========================================
   UI / HOUSE MAP
   "Mapa de la casa": the house cut open like a doll's house, over the night
   and the snow. Every room is a small lit window with what she put there and
   with whoever is in it right now. The small pictures come from the room itself
   (small() in js/themes/cabin.js), are kept, and are painted again only when
   something in that room changed. js/ui/cabin.js opens and closes it.

     HouseMap.el                    the whole thing, for the page
     HouseMap.open(R, choose)       R = the room (S.cabin). choose(name) when she picks one
     HouseMap.dive(name)            the camera goes into that room
     HouseMap.close()
     HouseMap.other                 called with 'nieve' or 'sol' when she looks at the other house
     HouseMap.tick(dt)              paints a little, one window at a time
     HouseMap.folk                  "Buenas noches": folk(name) says who walks through that room just now
     HouseMap.small(name)           the small picture of a room (small() in js/themes/cabin.js), once it is
                                    painted. ready: all of them are
     HouseMap.dim(name)             the light goes out there. wake(): all as before
     HouseMap.focus(name)           .step(dx, dy) to the next window in that direction
   Where the rooms lie: `map` in js/data/rooms.js.
   ======================================== */

const HouseMap = (function () {
  const TALL = 128, STEP = 140, TOP = 150, SIDE = 50, M = { isOpen: false };
  const COLS = 128, ROWS = 36, SIZE = 0.42;
  const el = M.el = document.createElement('section'); el.className = 'house-map'; el.dataset.ui = ''; el.setAttribute('aria-label', 'Mapa de la casa'); el.inert = true;
  const title = document.createElement('h2'), body = document.createElement('div'), frame = document.createElement('canvas'); body.className = 'house-body'; frame.className = 'house-frame'; body.append(frame);
  // Once she knows both houses, one can look into the other from here
  const head = document.createElement('div'), tabs = document.createElement('nav'); head.className = 'house-head'; tabs.className = 'house-tabs'; tabs.setAttribute('aria-label', 'Las dos casas'); head.append(title, tabs); el.append(head, body);
  for (const h of Object.keys(HOUSES)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = HOUSES[h].name; b.dataset.house = h; b.addEventListener('click', () => look(h)); tabs.append(b); }

  const tiles = new Map();                 // 'nieve/cocina' -> { el, canvas, name, q, mini, state, stale }
  let house = '', R = null, pick = null, queue = [], turn = 0, wait = 0, size = '';

  const SUNNY = () => HOUSES[house].look === 'sun';
  const place = name => { const [h, r] = name.split('/'), H = HOUSES[h], a = H.map.at[r], floor = H.floors.findIndex(f => f.includes(r)); return { x: a[0], w: a[1], y: TOP + floor * STEP, floor }; };
  const heightOf = H => TOP + H.floors.length * STEP + 34;
  const list = (a, end) => a.length > 1 ? a.slice(0, -1).join(', ') + end + a[a.length - 1] : a[0] || '';

  function build(h) {
    house = h; const H = HOUSES[h]; title.textContent = H.name; for (const t of tiles.values()) t.el.remove(); tiles.clear();
    body.style.setProperty('--wide', H.map.wide + SIDE * 2); body.style.setProperty('--high', heightOf(H));
    // From the top down and from left to right, so Tab goes through them as one reads
    for (const floor of H.floors) for (const r of floor) {
      if (!WOL.Story.room(h + '/' + r)) continue; const name = h + '/' + r, p = place(name), b = document.createElement('button'), canvas = document.createElement('canvas'), label = document.createElement('span'), note = document.createElement('small');
      b.type = 'button'; b.className = 'house-room'; for (const [k, v] of [['--x', p.x + SIDE], ['--y', p.y], ['--w', p.w], ['--h', TALL]]) b.style.setProperty(k, v);
      b.append(canvas, label, note); b.addEventListener('click', () => pick && pick(name)); body.append(b);
      tiles.set(name, { el: b, canvas, label, note, name, stale: true, who: null });
    }
  }

  /* ---------- What a window shows ---------- */

  function stateOf(name) { const L = GameState.lock(name); return L.open && L.built ? 'open' : L.secret ? 'secret' : L.built ? 'locked' : 'soon'; }
  function words(t) {
    const L = GameState.lock(t.name), room = HOUSES[house].rooms[t.name.split('/')[1]], s = t.state = stateOf(t.name), here = WOL.Household.inside(t.name);
    const NAMES = { two: 'los dos', he: 'él', she: 'ella' }, who = (M.folk ? M.folk(t.name).map(p => p.unit) : here).map(u => NAMES[u] || CHARACTERS[u].name);
    t.el.dataset.state = s; t.el.classList.toggle('here', !!R && R.room === t.name);
    t.label.textContent = s === 'secret' ? '???' : room.name;
    t.note.textContent = s === 'locked' ? L.has + ' de ' + L.need : s === 'soon' ? 'Muy pronto' : '';
    t.el.setAttribute('aria-label', (s === 'secret' ? 'Una puerta tapada' : room.name) + (s === 'open' ? who.length ? '. Aquí están: ' + list(who, ' y ') : '. No hay nadie' : s === 'locked' ? '. Cerrada, tiene ' + L.has + ' de ' + L.need + ' corazones' : s === 'soon' ? '. Muy pronto' : ''));
    t.el.title = s === 'open' ? list(who, ' y ').replace(/^./, c => c.toUpperCase()) : '';
  }

  // A closed room: no light behind the window, only its lock
  function dark(t) {
    const p = place(t.name), cols = Math.round(p.w * 0.4), rows = Math.round(cols * TALL / p.w * 0.55), m = t.mini = new WOL.Mini(t.canvas, { cols, rows, size: SIZE }), L = GameState.lock(t.name), D = WOL.Doors;
    m.clear(); const w = 330 * p.w / 250, h = w * TALL / p.w;
    const fb = m.S.paint(cols, rows, c => {
      c.scale(cols / w, rows * m.S.aspect / h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, SUNNY() ? '#3f7486' : '#1c1a3c'); g.addColorStop(1, SUNNY() ? '#26505f' : '#120e26'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let y = 8; y < h; y += 17) { c.fillStyle = 'rgba(90,84,150,.22)'; c.fillRect(0, y, w, 4); }
      c.fillStyle = 'rgba(10,6,24,.5)'; c.fillRect(0, h - 30, w, 30);
      const k = 1.5; c.save(); c.translate(w / 2 - D.LOCK.x * k, h * 0.46 - D.LOCK.y * k); c.scale(k, k); D.lockArt(c, { fill: L.need ? Math.min(1, L.has / L.need) : 0 }); c.restore();
      if (L.secret) { c.save(); c.translate(w / 2 - 62 * 1.7, 0); c.scale(1.7, 1.15); D.clothArt(c, 0); c.restore(); }
    }, { fill: 0.94, ink: 1.15 });
    m.fb.blit(fb, 0, 0); m.show(); t.q = null; t.stale = false; t.el.classList.add('lit');
  }
  function light(t) {
    t.q = R.small(t.name, COLS, ROWS); const b = t.q.box; t.mini = new WOL.Mini(t.canvas, { cols: b.w, rows: b.h, size: SIZE }); t.stale = false; t.who = null; paint(t, 0.1); t.el.classList.add('lit');
  }
  function paint(t, dt) {
    const folk = M.folk && M.folk(t.name).filter(p => p.up), b = t.q.box, fb = folk ? t.q.walk(Math.min(0.4, dt), folk) : t.q.live(Math.min(0.4, dt)), m = t.mini; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) m.fb.copyCell(y * b.w + x, fb, (y + b.y) * fb.cols + x + b.x);
    m.show(); t.who = (M.folk ? M.folk(t.name).map(p => p.unit) : WOL.Household.inside(t.name)).join(); t.next = 0;
  }

  /* ---------- The house itself ---------- */

  /* The sunny one: white walls, clay tiles, grass. What has no roof inside has none
     here either. The lowest rooms lie on a terrace of the garden, one step down */
  function shellSun() {
    const H = HOUSES[house], W = H.map.wide + SIDE * 2, high = heightOf(H), cols = Math.round(W / 4.1), m = new WOL.Mini(frame, { cols, rows: Math.round(high / W * cols / 1.83), size: 0.6 }), rows = m.rows, N = WOL.Noise, rnd = (i, k) => N.hash2(i, k);
    const box = r => { const [x, w] = H.map.at[r], i = H.floors.findIndex(f => f.includes(r)); return { r, x: x + SIDE, w, y: TOP + i * STEP, i, open: !!H.rooms[r].open, glass: !!H.rooms[r].glass, tree: r === 'arbol' }; }, all = [].concat(...H.floors).filter(r => WOL.Story.room(house + '/' + r)).map(box), g1 = TOP + STEP + TALL + 5, g2 = TOP + 2 * STEP + TALL + 5;
    const fb = m.S.paint(cols, rows, c => {
      c.scale(cols / W, rows * m.S.aspect / high); c.lineJoin = c.lineCap = 'round';
      const oval = (f, x, y, a, b) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); }, rect = (f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
      const crown = (x, y, a, b, n, seed) => { for (let i = 0; i < n; i++) { const u = rnd(i, seed) * 6.28, r = Math.sqrt(rnd(i, seed + 1)), X = x + Math.cos(u) * r * a, Y = y + Math.sin(u) * r * b, l = (Y - y) / b; oval(l < -0.25 ? '#a8c65a' : l < 0.3 ? '#7fa844' : '#567f38', X, Y, 26 + 14 * rnd(i, seed + 2), 20 + 9 * rnd(i, seed + 3)); } };
      const flowers = (x0, x1, y, n, seed) => { for (let i = 0; i < n; i++) oval(['#ff7a9a', '#ffd24a', '#fff6ea', '#b57ae0', '#ff9a4a'][i % 5], x0 + rnd(i, seed) * (x1 - x0), y - rnd(i, seed + 1) * 12, 5, 4.4); };
      // A piece of the meadow, cut out like a cake: grass, a wall of stones, the lower garden, earth
      const low = all.filter(b => b.i === 2), a2 = Math.min(...low.map(b => b.x)) - 40, b2 = Math.max(...low.map(b => b.x + b.w)) + 40;
      c.beginPath(); c.moveTo(0, g1 + 8); c.quadraticCurveTo(10, g1 - 4, 60, g1 - 2); c.lineTo(W - 50, g1 - 2); c.quadraticCurveTo(W - 6, g1 - 2, W, g1 + 10); c.lineTo(W - 10, g2 - 10); c.quadraticCurveTo(W - 40, high - 26, W - 150, high - 12); c.quadraticCurveTo(W / 2, high + 6, 170, high - 14); c.quadraticCurveTo(30, high - 34, 14, g2 - 20); c.closePath(); const e = c.createLinearGradient(0, g1, 0, high); e.addColorStop(0, '#93b24c'); e.addColorStop(0.09, '#6f9440'); e.addColorStop(0.2, '#9a7450'); e.addColorStop(0.8, '#7a5844'); e.addColorStop(1, '#573c3c'); c.fillStyle = e; c.fill();
      for (let i = 0; i < 80; i++) { const x = 20 + rnd(i, 3) * (W - 40), y = g1 + 34 + rnd(i, 9) * (high - g1 - 74); oval(rnd(i, 5) < 0.5 ? 'rgba(210,176,140,.5)' : 'rgba(70,40,40,.36)', x, y, 5 + 8 * rnd(i, 7), 3 + 4 * rnd(i, 8)); }
      rect('#cdb698', a2, g1 + 4, b2 - a2, g2 - g1 - 4); for (let v = 0; v < 10; v++) for (let u = -1; u < (b2 - a2) / 34; u++) { const x = Math.max(a2, a2 + u * 34 + (v % 2) * 14), w = Math.min(b2, a2 + u * 34 + (v % 2) * 14 + 30) - x; if (w > 3) rect(['#dccab0', '#c2a888', '#b59c80'][Math.floor(rnd(u + 9, v) * 3)], x, g1 + 6 + v * 14, w, 11); }
      rect('#86a848', a2 - 16, g2 - 3, b2 - a2 + 32, 15); rect('#5f8a3c', a2 - 16, g2 + 8, b2 - a2 + 32, 9); rect('#a4c05a', 6, g1 - 3, W - 14, 7); flowers(20, 190, g1, 22, 31); flowers(W - 210, W - 20, g1, 16, 35); flowers(a2, b2, g2 + 4, 40, 39);
      // The tree goes up behind its little house
      for (const b of all.filter(b => b.tree)) { const x = b.x + b.w / 2; rect('#7a5236', x - 17, b.y - 40, 34, g1 - b.y + 40); rect('#94683f', x - 17, b.y - 40, 10, g1 - b.y + 40); crown(x, b.y - 34, b.w * 0.62, 96, 56, 51); }
      crown(74, g1 - 48, 44, 52, 16, 61); rect('#7a5236', 70, g1 - 40, 9, 40);
      const inside = b => !b.open && !b.glass && !b.tree, tiles_ = (x0, x1, y, rise) => { const mid = (x0 + x1) / 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + rise * 1.4, y - rise); c.lineTo(x1 - rise * 1.4, y - rise); c.lineTo(x1, y); c.closePath(); c.fillStyle = '#c4583e'; c.fill(); c.save(); c.clip(); for (let x = x0; x < x1; x += 15) { c.fillStyle = '#e08058'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (mid - x) * 0.12, y - rise); c.lineTo(x + 7 + (mid - x) * 0.12, y - rise); c.lineTo(x + 8, y); c.fill(); } c.restore(); rect('#8a3a34', x0 - 2, y - 2, x1 - x0 + 4, 7); rect('#f0a070', x0 + rise * 1.4, y - rise - 3, x1 - x0 - rise * 2.8, 6); };
      // Chimney of the kitchen
      const cx = H.map.chimney + SIDE; rect('#efe0cc', cx - 20, TOP - 74, 40, 70); rect('#c4583e', cx - 26, TOP - 82, 52, 11);
      for (const b of all) if (inside(b)) { const g = c.createLinearGradient(b.x - 14, 0, b.x + b.w + 14, 0); g.addColorStop(0, '#dcc4b8'); g.addColorStop(0.4, '#f6e8d8'); g.addColorStop(1, '#fff8ec'); c.fillStyle = g; c.fillRect(b.x - 14, b.y - 14, b.w + 28, TALL + 26); }
      for (const f of H.floors) { const run = f.map(box).filter(b => inside(b) && all.some(q => q.r === b.r)), above = i => all.filter(q => q.i === i - 1); let from = null; for (let i = 0; i < run.length; i++) { const b = run[i], next = run[i + 1]; from = from === null ? b.x - 26 : from; if (next && next.x - b.x - b.w < 44) continue; const to = b.x + b.w + 26; if (!above(b.i).some(q => q.x < to - 30 && q.x + q.w > from + 30)) tiles_(from, to, b.y - 12, 40); from = null; } }
      for (const b of all) if (b.tree) { rect('#a8713f', b.x - 12, b.y - 10, b.w + 24, TALL + 20); for (let y = b.y - 10; y < b.y + TALL + 8; y += 14) rect('#7e5230', b.x - 12, y + 10, b.w + 24, 3); c.beginPath(); c.moveTo(b.x - 26, b.y - 8); c.lineTo(b.x + b.w / 2, b.y - 66); c.lineTo(b.x + b.w + 26, b.y - 8); c.closePath(); c.fillStyle = '#8f5a34'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#c08a52'; c.stroke(); }
      for (const b of all) if (b.glass) { c.fillStyle = '#d8efe6'; c.beginPath(); c.moveTo(b.x - 8, g2); c.lineTo(b.x - 8, b.y - 4); c.lineTo(b.x + b.w / 2, b.y - 46); c.lineTo(b.x + b.w + 8, b.y - 4); c.lineTo(b.x + b.w + 8, g2); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.stroke(); c.lineWidth = 4; for (const u of [0.25, 0.5, 0.75]) { c.beginPath(); c.moveTo(b.x + b.w * u, b.y); c.lineTo(b.x + b.w / 2, b.y - 46); c.stroke(); } }
      // Under the open sky: a hedge left and right, bulbs over it, or the rail of the terrace
      for (const b of all) if (b.open) { const x0 = b.x, x1 = b.x + b.w, foot = b.y + TALL + 4; if (b.i) for (const x of [x0 - 9, x1 + 9]) for (let i = 0; i < 9; i++) oval(['#6f9a40', '#8fb450', '#527c36'][i % 3], x + (rnd(i, x) - 0.5) * 14, foot - 6 - i * 8, 13, 10);
        const y = b.y - 6; c.strokeStyle = '#7a5a4a'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, X = x0 + b.w * u, Y = y - 22 + 26 * Math.sin((u * 3 % 1) * 3.14); c[i ? 'lineTo' : 'moveTo'](X, Y); } c.stroke(); for (let i = 1; i < 24; i++) { const u = i / 24; oval(i % 2 ? '#ffe7a0' : '#ffc46a', x0 + b.w * u, y - 18 + 26 * Math.sin((u * 3 % 1) * 3.14), 6, 7); } for (const x of [x0 - 4, x1 + 1]) rect('#8a6448', x, y - 30, 5, b.i ? TALL + 36 : 36); }
      // Climbing flowers at the corners, and the front door of the house is where she comes in
      for (const [r, s] of [['sala', 0], ['taller', 1], ['bano', 0]]) { const b = box(r), x = s ? b.x + b.w + 10 : b.x - 10; for (let i = 0; i < 30; i++) oval(i % 4 ? '#d8569c' : '#ff9ccc', x + (rnd(i, 81) - 0.5) * 26, b.y - 10 + rnd(i, 83) * (TALL + 6) * (0.3 + 0.7 * rnd(i, 85)), 8, 7); }
      c.fillStyle = '#4a3a4e'; for (const b of all) c.fillRect(b.x - 3, b.y - 3, b.w + 6, TALL + 6);
    }, { fill: 0.95, ink: 1.14 });
    m.clear(); m.fb.blit(fb, 0, 0); m.show(); size = Weather.renderer.dpr + '|' + Weather.renderer.cw;
  }

  function shell() {
    if (SUNNY()) return shellSun();
    const H = HOUSES[house], W = H.map.wide + SIDE * 2, high = heightOf(H), cols = Math.round(W / 4.1), m = new WOL.Mini(frame, { cols, rows: Math.round(high / W * cols / 1.83), size: 0.6 }), rows = m.rows, k = cols / W, ky = rows * m.S.aspect / high;
    const at = r => H.map.at[r], span = f => [Math.min(...f.map(r => at(r)[0])) + SIDE, Math.max(...f.map(r => at(r)[0] + at(r)[1])) + SIDE], G = H.map.ground, ground = TOP + G * STEP - 14, N = WOL.Noise;
    const wood = (c, x0, y0, x1, y1) => { c.fillStyle = '#5b3a2a'; c.fillRect(x0, y0, x1 - x0, y1 - y0); for (let y = y0; y < y1; y += 13) { c.fillStyle = '#7d5238'; c.fillRect(x0, y, x1 - x0, 5); c.fillStyle = '#3a2220'; c.fillRect(x0, y + 10, x1 - x0, 3); } };
    // Snow that lies on something: a soft, uneven line
    const snow = (c, pts, thick) => {
      const up = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16)); for (let j = 0; j <= n; j++) { const u = j / n, x = a[0] + (b[0] - a[0]) * u; up.push([x, a[1] + (b[1] - a[1]) * u - thick * (0.75 + 0.45 * N.noise2(x * 0.03, 4))]); } }
      const line = off => { c.beginPath(); up.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1] + off)); for (const p of pts.slice().reverse()) c.lineTo(p[0], p[1] + 5); c.closePath(); };
      line(0); c.fillStyle = '#f2f7ff'; c.fill(); line(thick * 0.55); c.fillStyle = '#b9c8ec'; c.fill();
    };
    const fb = m.S.paint(cols, rows, c => {
      c.scale(k, ky); c.lineJoin = 'round';
      const last = H.floors.length - 1;
      // The ground, and the cellar in it
      c.beginPath(); c.moveTo(0, ground); c.lineTo(W, ground); c.lineTo(W, ground + 40); c.quadraticCurveTo(W - 14, high - 26, W - 90, high - 10); c.quadraticCurveTo(W / 2, high + 6, 150, high - 14); c.quadraticCurveTo(20, high - 40, 0, ground + 46); c.closePath(); const e = c.createLinearGradient(0, ground, 0, high); e.addColorStop(0, '#5a3d3c'); e.addColorStop(0.35, '#3f2a34'); e.addColorStop(1, '#231a30'); c.fillStyle = e; c.fill();
      for (let i = 0; i < 90; i++) { const x = N.hash2(i, 3) * W, y = ground + 24 + N.hash2(i, 9) * (high - ground - 60); c.fillStyle = N.hash2(i, 5) < 0.5 ? 'rgba(168,132,120,.5)' : 'rgba(20,10,24,.5)'; c.beginPath(); c.ellipse(x, y, 5 + 8 * N.hash2(i, 7), 3 + 4 * N.hash2(i, 8), 0, 0, 7); c.fill(); }
      const f0 = span(H.floors[0]), top = TOP - 12, mid = (f0[0] + f0[1]) / 2;
      // Chimney
      const cx = H.map.chimney + SIDE, slope = x => top - (1 - Math.abs(x - mid) / ((f0[1] - f0[0]) / 2 + 26)) * 118;
      c.fillStyle = '#6f6678'; c.fillRect(cx - 27, slope(cx) - 54, 54, 90); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { c.fillStyle = (x + y) % 2 ? '#8d8496' : '#5a5264'; c.fillRect(cx - 25 + x * 18 - (y % 2) * 5, slope(cx) - 50 + y * 15, 15, 11); } c.fillStyle = '#4c4556'; c.fillRect(cx - 33, slope(cx) - 62, 66, 11); snow(c, [[cx - 34, slope(cx) - 61], [cx + 34, slope(cx) - 61]], 10);
      H.floors.forEach((f, i) => { const [a, b] = span(f), y = TOP + i * STEP; if (i < G) wood(c, a - 16, y - 14, b + 16, y + TALL + 14); else { c.fillStyle = '#6a6070'; c.fillRect(a - 14, y - 12, b - a + 28, TALL + 24); for (let v = 0; v < 11; v++) for (let u = 0; u < (b - a + 28) / 30; u++) { c.fillStyle = N.hash2(u, v) < 0.5 ? '#7f7484' : '#564d5e'; c.fillRect(a - 13 + u * 30 + (v % 2) * 10, y - 11 + v * 14, 26, 11); } } });
      // The big roof, and small ones over whatever stands out below it
      c.beginPath(); c.moveTo(f0[0] - 30, top + 6); c.lineTo(mid, top - 116); c.lineTo(f0[1] + 30, top + 6); c.closePath(); c.fillStyle = '#4a2d29'; c.fill(); c.save(); c.clip(); for (let y = top - 116; y < top + 8; y += 15) { c.fillStyle = '#6b4334'; c.fillRect(0, y, W, 6); } c.restore();
      c.fillStyle = '#ffcf86'; c.beginPath(); c.arc(mid, top - 40, 19, 0, 7); c.fill(); c.strokeStyle = '#8a5b3c'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#8a5b3c'; c.fillRect(mid - 2.5, top - 58, 5, 36); c.fillRect(mid - 18, top - 42.5, 36, 5);
      snow(c, [[f0[0] - 34, top + 6], [mid, top - 118], [f0[1] + 34, top + 6]], 20);
      for (let i = 1; i < G; i++) { const [a, b] = span(H.floors[i]), [a0, b0] = span(H.floors[i - 1]), y = TOP + i * STEP - 12; if (a0 - a > 40) { c.beginPath(); c.moveTo(a - 28, y + 6); c.lineTo(a0 - 14, y - 74); c.lineTo(a0 - 14, y + 6); c.fillStyle = '#4a2d29'; c.fill(); snow(c, [[a - 30, y + 6], [a0 - 15, y - 76]], 17); } if (b - b0 > 40) { c.beginPath(); c.moveTo(b + 28, y + 6); c.lineTo(b0 + 14, y - 74); c.lineTo(b0 + 14, y + 6); c.fillStyle = '#4a2d29'; c.fill(); snow(c, [[b0 + 15, y - 76], [b + 30, y + 6]], 17); } }
      const [ga, gb] = span(H.floors[G - 1]); snow(c, [[0, ground + 6], [ga - 14, ground + 6]], 16); snow(c, [[gb + 14, ground + 6], [W, ground + 6]], 16);
      // Where the windows will be: dark, until somebody lights them
      c.fillStyle = '#140d22'; for (const name of tiles.keys()) { const p = place(name); c.fillRect(p.x + SIDE - 3, p.y - 3, p.w + 6, TALL + 6); } if (last < 0) return;
    }, { fill: 0.95, ink: 1.14 });
    m.clear(); m.fb.blit(fb, 0, 0); m.show(); size = Weather.renderer.dpr + '|' + Weather.renderer.cw;
  }

  /* ---------- Open, dive, close ---------- */

  // The other house, without going there
  function look(h) {
    if (h === house || !M.isOpen) return; body.classList.add('away'); setTimeout(() => { if (M.isOpen) { const say = title.asks; show(h); if (say) M.title(say); } body.classList.remove('away'); }, 180); if (M.other) M.other(h);
  }
  // Other rooms than before (js/engine/story.js): it is built again the next time it opens
  M.renew = () => { if (M.isOpen) { const h = house; house = ''; show(h); } else house = ''; };
  M.open = function (room, choose) {
    R = room; pick = choose; M.isOpen = true; title.asks = ''; tabs.hidden = !Object.keys(HOUSES).every(WOL.Household.known); if (house) title.textContent = HOUSES[house].name; show(room.room.split('/')[0]);
  };
  function show(h) {
    if (h !== house) { build(h); size = ''; } for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.house === h);
    if (size !== Weather.renderer.dpr + '|' + Weather.renderer.cw) { shell(); for (const t of tiles.values()) t.stale = true; }
    body.style.transition = 'none'; body.style.transform = ''; body.style.transformOrigin = ''; void body.offsetWidth; body.style.transition = '';
    for (const t of tiles.values()) { const was = t.state; words(t); if (was !== t.state) t.stale = true; if (t.stale) t.el.classList.remove('lit'); }
    // Her own room first, then the others around it
    const here = place(R.room.split('/')[0] === h ? R.room : h + '/' + HOUSES[h].start); queue = [...tiles.values()].filter(t => t.stale).sort((a, b) => far(a, here) - far(b, here)); wait = 0.12;
  }
  const far = (t, h) => { const p = place(t.name); return Math.hypot(p.x + p.w / 2 - h.x - h.w / 2, (p.y - h.y) * 2); };
  M.title = (t, alone) => { if (alone) tabs.hidden = true; title.asks = t || ''; title.textContent = t || HOUSES[house].name; };
  M.close = function () { M.isOpen = false; };
  // The light in that window goes out, until everybody wakes up (js/ui/good-night.js)
  M.dim = name => { const t = tiles.get(name); if (t) t.el.classList.add('asleep'); };
  M.wake = () => { M.folk = null; for (const t of tiles.values()) { t.el.classList.remove('asleep'); if (t.q && t.q.wake) t.q.wake(); } };
  M.small = name => { const t = tiles.get(name); return t && !t.stale && t.q || null; };
  Object.defineProperty(M, 'ready', { get: () => M.isOpen && !queue.length });
  M.across = name => { const p = place(name); return Math.min(1, (p.x + p.w / 2) / HOUSES[house].map.wide); };
  M.dive = function (name) {
    const t = tiles.get(name), a = t.el.getBoundingClientRect(), b = body.getBoundingClientRect(); M.isOpen = false;
    body.style.transformOrigin = (a.left + a.width / 2 - b.left) + 'px ' + (a.top + a.height / 2 - b.top) + 'px'; body.style.transform = 'translate(' + (innerWidth / 2 - a.left - a.width / 2) + 'px,' + (innerHeight / 2 - a.top - a.height / 2) + 'px) scale(' + Math.min(4.4, innerWidth / a.width).toFixed(2) + ')';
  };
  M.focus = name => { const t = tiles.get(name) || tiles.get(house + '/' + HOUSES[house].start); if (t) t.el.focus({ preventScroll: true }); };
  M.step = function (dx, dy) {
    const now = [...tiles.values()].find(t => t.el === document.activeElement), p = place(now ? now.name : R.room.split('/')[0] === house ? R.room : house + '/' + HOUSES[house].start), mid = p.x + p.w / 2; let best = null, d = 1e9;
    for (const t of tiles.values()) { if (t === now) continue; const q = place(t.name), x = q.x + q.w / 2 - mid, y = q.floor - p.floor, n = dy ? Math.sign(y) === dy ? Math.abs(y) * 900 + Math.abs(x) : 1e9 : y === 0 && Math.sign(x) === dx ? Math.abs(x) : 1e9; if (n < d) { d = n; best = t; } }
    if (best) best.el.focus({ preventScroll: true });
  };
  // Something in a room is different now. No name: in all of them
  M.changed = name => { for (const t of tiles.values()) if (!name || t.name === name) t.stale = true; if (M.isOpen) { for (const t of tiles.values()) if (t.stale && !queue.includes(t)) queue.push(t); } };

  M.tick = function (dt) {
    if (!M.isOpen) return;
    for (const t of tiles.values()) t.next = (t.next || 0) + dt;
    if ((wait -= dt) > 0) return;
    if (queue.length) { const t = queue.shift(); words(t); if (t.state === 'open') light(t); else dark(t); wait = 0.05; return; }
    const all = [...tiles.values()];
    // On the way to bed: every window somebody walks through, as often as it goes
    if (M.folk) { let n = 0; wait = 0; const from = turn; for (let i = 0; i < all.length && n < 2; i++) { const t = all[(from + i) % all.length]; if (!t.q || !M.folk(t.name).length && !t.who || t.next < (M.folk(t.name).some(p => p.up && !p.rest) ? 0.07 : 0.3)) continue; n++; turn = (all.indexOf(t) + 1) % all.length; const was = t.who; paint(t, t.next); if (was !== t.who) words(t); } return; }
    // One window at a time gets its next picture, and only where somebody is
    wait = 0.045;
    for (let i = 0; i < all.length; i++) { const t = all[(turn + i) % all.length]; if (!t.q || t.q.empty && t.who === '') continue; if (t.next < 0.12) continue; turn = (turn + i + 1) % all.length; const was = t.who; paint(t, t.next || 0.1); if (was !== t.who) words(t); return; }
  };
  window.addEventListener('resize', () => { size = ''; });
  return M;
})();
