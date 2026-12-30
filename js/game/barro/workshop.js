/* ========================================
   POTTERY / WORKSHOP
   The place: under the rose arch of Pétalos de Rosa. The sky, the sun, the roses and the petals are those of
   js/themes/rose-petals.js, seen from behind a table; in front of them stand a kiln and a shelf, on
   the table lies what she needs.

   'rose-workshop' is not one of the weathers she can pick, only the way this one looks from there.

     const W = WOL.Workshop(place)      place: { room, edge, w, h, dpr, U, cx, cy } in pixels of the page (barro.js)
     W.back(c, S, t)   W.front(c)       what stands behind the wheel, and what is nearer than it. c: the canvas over the scene
     W.pets(fb, S, dt)                  whoever sleeps in the unfinished bowl
   ======================================== */

(function (root) {
  const WOL = root.WOL, A = KitchenArt, G = WOL.RoseGarden, NEAR = ['far'], MID = ['mid', 'close'];

  /* ---------- The scene ---------- */

  const EDGE = WOL.WORKSHOP_EDGE = 0.405, nobody = { update() {}, draw() {}, click() {}, hot() {} };
  function setup(S) {
    const u = S.H / 206, h = S.H * EDGE, wide = innerWidth >= 900, x1 = S.W * (wide ? 0.765 : 1); S.layout.card = null;
    S.pov = { x0: -4 * u, x1, h: h * 1.05, cx: x1 * 0.5, cy: h * 0.6, R: 30 * u, hy: h * 0.76, tall: false, u, sx: x1 * 0.7, sy: h * 0.66, floor: h + 7 * u };
    G.setup(S); S.pets = nobody;
  }
  WOL.defineTheme('rose-workshop', {
    fine: true, accent: '#ff5a6e', wind: { strength: [0.1, 0.45], hold: [2.5, 5], pause: [2, 5], lerp: 0.03, first: 4 },
    grade: { bloom: 0.85, vignette: 0.4, gain: 1.04, smooth: 0.65, grain: 0.02, glassTint: [0.075, 0.03, 0.05] },
    setup, update(S) { S.layout.card = null; G.update(S); }, click() {}, hot: () => false,
    layers: [
      { name: 'sky', draw: G.sky },
      { name: 'far petals', draw(fb, t, S) { S.petals.draw(fb, NEAR); G.flies(fb, S, false); } },
      { name: 'arch', draw: G.arch },
      { name: 'petals', draw(fb, t, S) { S.petals.draw(fb, MID); G.dust(fb, t, S); } },
      { name: 'bushes', draw: G.bushes },
      { name: 'flies', draw(fb, t, S) { G.flies(fb, S, true); } }
    ]
  });

  /* ---------- What stands in it ---------- */

  WOL.Workshop = function (p) {
    const { room, edge, w, dpr, U, cx, cy } = p, N = {}, px = v => v * dpr, wide = w >= 900; let still = null, stillAt = -1, cat = null, catS = null, puffs = [], next = 0;
    const put = (c, n, x, y, W, o) => { const s = A.get(n, px(W), o); c.drawImage(s, Math.round(px(x)), Math.round(px(y))); return s; }, high = (n, W) => W * A.size(n)[1] / A.size(n)[0];
    // Kiln and shelf stand behind the table: their feet are hidden by it
    const kw = Math.min(250, edge * 0.78), kiln = { x: 34, w: kw, y: edge - high('p-kiln', kw) * 0.985 }, sw = Math.min(238, edge * 0.7), shelf = { x: room - sw - 4, w: sw, y: edge - high('p-shelf', sw) * 0.98 }; N.kiln = kiln; N.mouth = { x: kiln.x + kw * 0.465, y: edge - kw * 0.18 };
    const bed = wide && { w: 196, x: Math.min(w - 214, room + 96), y: p.h - 168 }, k = U / 100;
    // Kiln and shelf stand in the evening, not in the lamp light: they take its colour, in steps, so that it costs nothing
    function background(S) {
      const d = S && S.dusk || 0, q = Math.round(d * 12); if (still && q === stillAt) return still; stillAt = q; const H = Math.ceil(px(edge)); if (!still) { still = document.createElement('canvas'); still.width = Math.ceil(px(room + 10)); still.height = H; } const c = still.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, still.width, H);
      if (wide) put(c, 'p-shelf', shelf.x, shelf.y, shelf.w); put(c, 'p-kiln', kiln.x, kiln.y, kiln.w); if (d > 0.02) { const L = S.now.leaf, mask = document.createElement('canvas'); mask.width = still.width; mask.height = H; const m = mask.getContext('2d'); m.drawImage(still, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = 'rgb(' + L.map(v => Math.round((0.32 + 0.68 * v) * 255)).join() + ')'; m.fillRect(0, 0, mask.width, H); c.globalCompositeOperation = 'multiply'; c.drawImage(mask, 0, 0); c.globalCompositeOperation = 'source-over'; } return still;
    }
    N.back = function (c, S, t, calm) {
      c.drawImage(background(S), 0, 0); const f = calm ? 1 : Math.floor(t * 7) % 6, fw = kiln.w * 0.31; put(c, 'p-fire', kiln.x + kiln.w * 0.465 - fw / 2, edge - high('p-fire', fw) - 1, fw, { f });
      for (const [n, x, y, w] of [['farolito', 0.86, 0.02, 0.24], ['gallito', 0.2, 0.2, 0.34], ['banderines', 0.24, 0.42, 0.52]]) if (WOL.Pottery && WOL.Pottery.show(n)) put(c, 'p-deco', kiln.x + kiln.w * x - (n === 'banderines' ? kiln.w * 0.05 : 0), kiln.y + kiln.w * 1.1 * y - (n === 'gallito' ? kiln.w * 0.28 : 0), kiln.w * w, { id: n });
      const set = p.set || 'wheel'; if (set === 'wheel') put(c, 'p-tray', cx - 310 * k, cy - 144 * k + 0.2 * U, 620 * k); else if (set === 'table') put(c, 'p-foot', cx - 310 * k, cy - 150 * k, 620 * k); else if (set === 'plank') put(c, 'p-plank', cx - 310 * k, cy - 150 * k, 620 * k); else if (set === 'bucket') { const q = (p.big || 1.72) * U / 232; put(c, 'p-bucket', cx - 310 * q, cy - 146 * q, 620 * q, { c: p.wet || '#d8d0cc' }); } else if (set === 'kiln') { const r = N.hearth; put(c, 'p-chamber', r.x, r.y, r.w, { t: p.hot | 0 }); } if (wide && set !== 'kiln' && WOL.Pottery) put(c, 'p-apron', shelf.x - 66, edge - 112, 74, { c: WOL.Pottery.with('aprons').c });
      if (wide && WOL.Pottery && WOL.Pottery.show('gatico')) put(c, 'p-deco', Math.max(12, cx - 4.7 * U), cy + 0.62 * U, 0.86 * U, { id: 'gatico' }); if (wide) { put(c, 'p-tools', Math.min(w - 236, room + 30), edge + Math.min(158, 0.183 * p.h), Math.min(206, 0.238 * p.h)); put(c, 'p-water', cx + 2.78 * U, cy - 0.98 * U, 1.3 * U); put(c, 'p-lumps', Math.max(8, cx - 4.75 * U), cy - 1.3 * U, 1.5 * U); }
      if (!p.sponge && wide && set !== 'kiln') put(c, 'p-sponge', cx + 3.35 * U, cy + 0.1 * U, 0.72 * U);
    };
    N.hearth = { w: 4.3 * U, h: 4.3 * U * 520 / 560, x: cx - 2.15 * U, y: cy + 1.3 * U - 4.3 * U * 520 / 560 };
    N.front = function (c) { if (p.set === 'bucket') { const q = (p.big || 1.72) * U / 232; put(c, 'p-brim', cx - 310 * q, cy - 146 * q, 620 * q); return; } if (p.set && p.set !== 'wheel') return; put(c, 'p-lip', cx - 310 * k, cy - 144 * k + 0.2 * U, 620 * k); };
    // Smoke, and the glow of the fire on the table
    N.air = function (fb, S, dt, calm) {
      const R = Weather.renderer; if (!calm && (next -= dt) < 0) { next = p.busy ? 0.09 : 0.24; const [x, y] = R.toCells(kiln.x + kiln.w * 0.65, kiln.y); puffs.push({ x, y, t: 0, s: Math.random() * 9 }); }
      puffs = puffs.filter(q => { q.t += dt; q.y -= dt * 5.5; q.x += dt * (2 + S.wind.x * 9 + Math.sin(q.t * 2 + q.s)); const r = 1.4 + q.t * 1.5, a = 0.3 * Math.sin(Math.min(1, q.t / 3.2) * Math.PI); for (let y = -r / S.aspect; y <= r / S.aspect; y++) for (let x = -r; x <= r; x++) { const X = Math.round(q.x + x), Y = Math.round(q.y + y), d = Math.hypot(x, y * S.aspect) / r; if (d < 1 && fb.inside(X, Y)) { const i = Y * fb.cols + X, v = a * (1 - d); fb.back(i, 0.86, 0.66, 0.66, v); if ((X * 5 + Y * 3 + (q.s | 0)) % 4 === 0) fb.ink(i, PUFF[(X + Y & 3)], 1, 0.86, 0.82, v * 1.6); } } return q.t < 3.2; });
    };
    N.shine = function (fb, S, t, calm) { const R = Weather.renderer, [x, y] = R.toCells(N.mouth.x, N.mouth.y), r0 = R.toCells(U * 3.4, 0)[0], f = calm ? 0.95 : 0.9 + 0.07 * Math.sin(t * 7.1) + 0.05 * WOL.Noise.noise2(t * 3.1, 2); for (let r = Math.max(0, Math.floor(y - r0 / S.aspect)); r < Math.min(fb.rows, y + r0 / S.aspect); r++) for (let c = Math.max(0, Math.floor(x - r0)); c < x + r0 && c < fb.cols; c++) { const d = Math.hypot(c - x, (r - y) * S.aspect) / r0; if (d < 1) fb.light(r * fb.cols + c, 1, 0.52, 0.22, 0.34 * f * (1 - d) * (1 - d)); } };
    const PUFF = Array.from('°∘~·').map(WOL.glyph);
    // She has found the unfinished bowl, and lies between the two pictures of it
    const parts = {}; function stamp(fb, S, name) { const R = Weather.renderer, W = R.toCells(bed.w, 0)[0], k = W / 260, a = S.aspect, s = parts[name] || (parts[name] = S.paint(Math.ceil(W) + 1, Math.ceil(170 * k / a) + 1, c => { c.scale(k, k); A.draw(c, name); }, { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 })), [x, y] = R.toCells(bed.x, bed.y); fb.blit(s, Math.round(x), Math.round(y)); }
    N.pets = function (fb, S, dt) {
      if (!bed) return; stamp(fb, S, 'p-bed'); const who = ['cat', 'luna'].find(k => WOL.Pack.has(k)); if (!who) { stamp(fb, S, 'p-rim'); return; } const R = Weather.renderer; if (catS !== S || !cat) { catS = S; const [x, y] = R.toCells(bed.x + bed.w * 0.5, bed.y + bed.w * 0.3); cat = WOL.placePet(S, { kind: who, x, y, scale: R.toCells(bed.w * 2.2, 0)[0], pose: 'sleeping', facing: 'left', shy: true, lighting: { rimSide: -1, rimPower: 0.5, show: 0.9, warm: 0.5 } }); } cat.update(dt); cat.draw(fb); stamp(fb, S, 'p-rim');
    };
    N.bed = bed; N.high = high; return N;
  };

  /* ---------- The way in ---------- */

  /* Beside the hedge of Pétalos de Rosa, small and quiet: a wheel under its cloth, and a few pots. Only there
     to be pointed at, pressed, and to say what it is for */
  let door = null, spot = null, near = 0, shown = null, clock = 0, wait = 16; const small = {}, SPARK = WOL.glyph('✦'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const here = () => !!Weather.scene && innerWidth >= 900 && Weather.current === 'rose-petals' && !!Weather.scene.S.layout.card && (!WOL.Story || WOL.Story.has('ceramica'));
  const free = () => here() && !Stage.on && !Panels.current && !Weather.cover && Shell.holder() === null && !document.body.classList.contains('booting');
  function where(S) { const u = S.G.u, w = 46 * u, c = S.layout.card; return { w, h: w / 1.5, x: (c.x0 + c.x1) / 2 - w * 0.5, y: S.H - w / 1.5 - 1.5 * u }; }
  function draw(fb, S) {
    const q = spot = where(S), a = S.aspect, key = Math.round(q.w), s = small[key] || (small[key] = S.paint(Math.ceil(q.w) + 1, Math.ceil(q.h / a) + 1, c => { c.scale(q.w / 300, q.w / 300); A.draw(c, 'p-door'); }, { ramp: 'standard', fill: 0.97, ink: 1.06, grain: 0.03 })), ox = Math.round(q.x), oy = Math.round(q.y / a), L = S.now.leaf, k = 0.86 + near * 0.24, [R, G2, B] = [0, 1, 2].map(i => (0.24 + 0.76 * L[i]) * k);
    for (let r = 0, j = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++, j++) { const p = s.cov[j], v = s.lov[j]; if (p < 0.05 && v < 0.05 || !fb.inside(c + ox, r + oy)) continue; const i = (r + oy) * fb.cols + c + ox; if (p > 0.5 && v > 0.5) { fb.gl[i] = 0; fb.ia[i] = 0; } fb.halves(i, s.br[j] * R, s.bg[j] * G2, s.bb[j] * B, p, s.lr[j] * R, s.lg[j] * G2, s.lb[j] * B, v); if (s.gl[j]) fb.ink(i, s.gl[j], s.ir[j] * R, s.ig[j] * G2, s.ib[j] * B, s.ia[j], 0); }
    if (near > 0.1 && !calm.matches) for (let i = 0; i < 3; i++) { const e = (clock * 0.5 + i / 3) % 1, X = Math.floor(q.x + q.w * (0.3 + 0.44 * ((i * 0.37 + Math.floor(clock * 0.5 + i / 3) * 0.29) % 1))), Y = Math.floor((q.y + q.h * 0.2 - e * 7 * S.G.u) / a); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, SPARK, 1, 0.93, 0.7, Math.sin(e * Math.PI) * near, 0.7); }
  }
  WOL.workshopHere = here;
  Weather.overlays.unshift({ update(S) {
    clock += S.dt; if (!door) { door = document.createElement('button'); door.className = 'fish-door'; door.type = 'button'; door.dataset.ui = ''; door.append(Object.assign(document.createElement('span'), { textContent: 'Taller de barro' })); door.hidden = true; document.body.append(door); door.addEventListener('click', () => { door.blur(); Barro.open(); }); }
    const on = free() && !!spot; if (on !== shown) { shown = on; door.hidden = !on; } if (!here()) { spot = null; near = 0; return; }
    if (on) { const R = Weather.renderer, kx = innerWidth / R.cols, ky = innerHeight / R.rows / S.aspect, key = [spot.x * kx | 0, spot.y * ky | 0, spot.w * kx | 0].join(); if (door.dataset.at !== key) { door.dataset.at = key; Object.assign(door.style, { left: spot.x * kx + 'px', top: spot.y * ky + 'px', width: spot.w * kx + 'px', height: spot.h * ky + 'px' }); } if (!Barro.told && (wait -= S.dt) <= 0) { wait = 1e9; Dock.say(BARRO.gift); } }
    near += ((on && door.matches(':hover, :focus-visible') ? 1 : 0) - near) * Math.min(1, S.dt * 9);
  }, draw(fb, t, S) { if (!Weather.cover && here()) draw(fb, S); } });
})(window);
