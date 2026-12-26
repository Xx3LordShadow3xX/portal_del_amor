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
     HouseMap.tick(dt)              paints a little, one window at a time
     HouseMap.focus(name)           .step(dx, dy) to the next window in that direction
   Where the rooms lie: `map` in js/data/rooms.js.
   ======================================== */

const HouseMap = (function () {
  const TALL = 128, STEP = 140, TOP = 150, SIDE = 50, M = { isOpen: false };
  const COLS = 128, ROWS = 36, SIZE = 0.42;
  const el = M.el = document.createElement('section'); el.className = 'house-map'; el.dataset.ui = ''; el.setAttribute('aria-label', 'Mapa de la casa'); el.inert = true;
  const title = document.createElement('h2'), body = document.createElement('div'), frame = document.createElement('canvas'); body.className = 'house-body'; frame.className = 'house-frame'; el.append(title, body); body.append(frame);

  const tiles = new Map();                 // 'nieve/cocina' -> { el, canvas, name, q, mini, state, stale }
  let house = '', R = null, pick = null, queue = [], turn = 0, wait = 0, size = '';

  const place = name => { const [h, r] = name.split('/'), H = HOUSES[h], a = H.map.at[r], floor = H.floors.findIndex(f => f.includes(r)); return { x: a[0], w: a[1], y: TOP + floor * STEP, floor }; };
  const heightOf = H => TOP + H.floors.length * STEP + 34;
  const list = (a, end) => a.length > 1 ? a.slice(0, -1).join(', ') + end + a[a.length - 1] : a[0] || '';

  function build(h) {
    house = h; const H = HOUSES[h]; title.textContent = H.name; for (const t of tiles.values()) t.el.remove(); tiles.clear();
    body.style.setProperty('--wide', H.map.wide + SIDE * 2); body.style.setProperty('--high', heightOf(H));
    // From the top down and from left to right, so Tab goes through them as one reads
    for (const floor of H.floors) for (const r of floor) {
      const name = h + '/' + r, p = place(name), b = document.createElement('button'), canvas = document.createElement('canvas'), label = document.createElement('span'), note = document.createElement('small');
      b.type = 'button'; b.className = 'house-room'; for (const [k, v] of [['--x', p.x + SIDE], ['--y', p.y], ['--w', p.w], ['--h', TALL]]) b.style.setProperty(k, v);
      b.append(canvas, label, note); b.addEventListener('click', () => pick && pick(name)); body.append(b);
      tiles.set(name, { el: b, canvas, label, note, name, stale: true, who: null });
    }
  }

  /* ---------- What a window shows ---------- */

  function stateOf(name) { const L = GameState.lock(name); return L.open && L.built ? 'open' : L.secret ? 'secret' : L.built ? 'locked' : 'soon'; }
  function words(t) {
    const L = GameState.lock(t.name), room = HOUSES[house].rooms[t.name.split('/')[1]], s = t.state = stateOf(t.name), here = WOL.Household.inside(t.name);
    const NAMES = { two: 'los dos', he: 'él', she: 'ella' }, who = here.map(u => NAMES[u] || CHARACTERS[u].name);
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
      c.scale(cols / w, rows * m.S.aspect / h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c1a3c'); g.addColorStop(1, '#120e26'); c.fillStyle = g; c.fillRect(0, 0, w, h);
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
    const b = t.q.box, fb = t.q.live(Math.min(0.4, dt)), m = t.mini; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) m.fb.copyCell(y * b.w + x, fb, (y + b.y) * fb.cols + x + b.x);
    m.show(); t.who = WOL.Household.inside(t.name).join(); t.next = 0;
  }

  /* ---------- The house itself ---------- */

  function shell() {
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

  M.open = function (room, choose) {
    R = room; pick = choose; M.isOpen = true; if (house) title.textContent = HOUSES[house].name; const h = room.room.split('/')[0]; if (h !== house) { build(h); size = ''; }
    if (size !== Weather.renderer.dpr + '|' + Weather.renderer.cw) { shell(); for (const t of tiles.values()) t.stale = true; }
    body.style.transition = 'none'; body.style.transform = ''; body.style.transformOrigin = ''; void body.offsetWidth; body.style.transition = '';
    for (const t of tiles.values()) { const was = t.state; words(t); if (was !== t.state) t.stale = true; if (t.stale) t.el.classList.remove('lit'); }
    // Her own room first, then the others around it
    const here = place(room.room); queue = [...tiles.values()].filter(t => t.stale).sort((a, b) => far(a, here) - far(b, here)); wait = 0.12;
  };
  const far = (t, h) => { const p = place(t.name); return Math.hypot(p.x + p.w / 2 - h.x - h.w / 2, (p.y - h.y) * 2); };
  M.title = t => { title.textContent = t || HOUSES[house].name; };
  M.close = function () { M.isOpen = false; };
  // The light in that window goes out, until everybody wakes up (js/ui/good-night.js)
  M.dim = name => { const t = tiles.get(name); if (t) t.el.classList.add('asleep'); };
  M.wake = () => { for (const t of tiles.values()) t.el.classList.remove('asleep'); };
  M.across = name => { const p = place(name); return Math.min(1, (p.x + p.w / 2) / HOUSES[house].map.wide); };
  M.dive = function (name) {
    const t = tiles.get(name), a = t.el.getBoundingClientRect(), b = body.getBoundingClientRect(); M.isOpen = false;
    body.style.transformOrigin = (a.left + a.width / 2 - b.left) + 'px ' + (a.top + a.height / 2 - b.top) + 'px'; body.style.transform = 'translate(' + (innerWidth / 2 - a.left - a.width / 2) + 'px,' + (innerHeight / 2 - a.top - a.height / 2) + 'px) scale(' + Math.min(4.4, innerWidth / a.width).toFixed(2) + ')';
  };
  M.focus = name => { const t = tiles.get(name); if (t) t.el.focus({ preventScroll: true }); };
  M.step = function (dx, dy) {
    const now = [...tiles.values()].find(t => t.el === document.activeElement), p = place(now ? now.name : R.room), mid = p.x + p.w / 2; let best = null, d = 1e9;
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
    // One window at a time gets its next picture, and only where somebody is
    const all = [...tiles.values()]; wait = 0.045;
    for (let i = 0; i < all.length; i++) { const t = all[(turn + i) % all.length]; if (!t.q || t.q.empty && t.who === '') continue; if (t.next < 0.12) continue; turn = (turn + i + 1) % all.length; const was = t.who; paint(t, t.next || 0.1); if (was !== t.who) words(t); return; }
  };
  window.addEventListener('resize', () => { size = ''; });
  return M;
})();
