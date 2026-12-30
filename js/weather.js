/* ========================================
   WEATHER
   The stage: one canvas, one loop, one theme at a time.

   Themes live in js/themes/ and register themselves with WOL.defineTheme().
   Starting a theme creates a fresh scene state; stopping it drops that
   state. Themes own no timers, listeners or DOM nodes, so nothing can
   survive a switch.
   ======================================== */

const Weather = (function () {
  const { AsciiRenderer, FrameBuffer, Pointer, Wind, Scene, Trail, SubBuffer, Painter, Noise, themes, clamp, glyph } = WOL;

  const SWITCH_SECONDS = 1.4;
  const SPARKS = Array.from('·+*✦✧♥#%@').map(glyph);

  const W = {
    current: null,        // theme id
    scene: null,
    renderer: null,
    music: { playing: false, level: 0, bass: 0, bars: null },   // filled in by the visualizer
    glass: [],            // [{ el, radius, alpha(), tint, card }] registered by the interface
    // An overlay with top() -> true is painted after the dissolve: it stays whole while the scene behind it changes
    cover: null,          // { draw(fb, S) } takes the whole picture (js/ui/stage.js): the world behind it stands still meanwhile
    overlays: [],         // { start(S), update(S), draw(fb, t, S), click(S, x, y), hot(S, x, y) } over every theme; click returns true to keep it
    options: {},          // switches from the address, for testing: time, phase, now (see js/main.js)
    sound: null,          // fn(name, details, S), set by js/ui/ambient-sound.js
    note: null,           // fn(x, y, S, key), set by js/ui/love-notes.js
    hasNote: null,        // fn(key): is there anything written in that list?
    paused: false,
    holdLayout: false,    // set by the interface while the letter is put aside
    stats: { cpu: 0, frame: 16, half: false }
  };

  let last = 0, slow = 0, calm = 0, retry = 6, raf = 0, before = null, bare = null, mix = 1, layoutAge = 9, hotAge = 0, accent = [1, 0.5, 0.75], listeners = [];

  W.init = function (canvas, options) {
    W.renderer = new AsciiRenderer(canvas, options);
    W.pointer = new Pointer((x, y) => W.renderer.toCells(x, y));
    let timer = 0;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(rebuild, 140); });
    document.addEventListener('visibilitychange', () => { last = 0; });
    raf = requestAnimationFrame(frame);
    return W;
  };

  W.onChange = fn => { listeners.push(fn); };

  /* ---------- Theme lifecycle ---------- */

  function makeState(theme) {
    const R = W.renderer, rand = Noise.rng((W.seed || Date.now()) >>> 0);
    W.pointer.fine = R.fine;
    const S = {
      id: theme.id,
      cols: R.cols, rows: R.rows, aspect: R.ch / R.cw, atlas: R.atlas,
      W: R.cols, H: R.rows * (R.ch / R.cw),       // size in square units
      fine: R.fine, plain: !theme.fine,            // finer letters than the weathers have: so many stand where one would. plain: the letters of the weathers
      t: 0, dt: 0, rand, noise: Noise, pointer: W.pointer, music: W.music,
      wind: new Wind(theme.wind || 'petal', rand),
      shake: R.shake, layout: { card: null, focus: { x: 0, y: 0 }, wide: true },
      acc: null, trail: null,
      options: W.options,
      mood: { night: 0 },                          // 0 day .. 1 night; a theme keeps it up to date, the sound follows it
      hour: () => {                                // the viewer's own clock, 0..24
        const fixed = parseFloat(W.options.time), d = new Date();
        return fixed >= 0 ? fixed % 24 : d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
      },
      sound: (name, o) => { if (W.sound) W.sound(name, o || {}, S); },
      note: (x, y, key, clear) => { if (W.note) W.note(x, y, S, key, clear); },
      hasNote: key => !W.hasNote || W.hasNote(key),
      sub: new SubBuffer(R.cols, R.rows, R.atlas),            // shared scratch, clear() before use
      painter: (cols, rows) => new Painter(cols, rows, R.atlas),
      paint: (cols, rows, draw, o) => new Painter(cols, rows, R.atlas).paint(draw, o)
    };
    readLayout(S);
    return S;
  }

  // Drop everything the running theme created
  W.stopAll = function () {
    W.scene = null;
    if (W.renderer) { W.renderer.shake[0] = 0; W.renderer.shake[1] = 0; }
    W.pointer.clicks.length = 0;
    if (W.renderer) W.renderer.canvas.style.cursor = '';
  };

  W.start = function (id) {
    const theme = themes[id];
    if (!theme) throw new Error('Unknown weather: ' + id);
    const R = W.renderer;
    if (W.scene || before) {
      before = before || new FrameBuffer(R.cols, R.rows, R.atlas);
      if (before.n !== R.fb.n) before = new FrameBuffer(R.cols, R.rows, R.atlas);
      before.copyFrom(bare && bare.n === R.fb.n ? bare : R.fb);
      mix = 0;
    } else { mix = 1; }
    if (R.detail(theme.fine)) {
      if (before) before = regrid(before, new FrameBuffer(R.cols, R.rows, R.atlas));
      W.pointer.rescale(R.fine / (W.pointer.fine || 1)); bare = null;
    }
    W.stopAll();
    W.current = id;
    accent = WOL.Color.hex(theme.accent || '#ff80b3');
    R.grade = Object.assign({}, WOL.DEFAULT_GRADE, theme.grade);
    const S = makeState(theme);
    if (theme.setup) theme.setup(S);
    if (theme.trail && !S.trail) S.trail = new Trail(theme.trail, S);
    W.scene = new Scene(theme, S);
    W.overlays.forEach(o => { if (o.start) o.start(S); });
    listeners.forEach(fn => fn(id, theme));
    last = 0; retry = 6; fullSpeed();
  };

  // The old picture on the grid of the new one, so that it can still burn away
  function regrid(from, to) {
    const kx = from.cols / to.cols, ky = from.rows / to.rows;
    for (let r = 0, i = 0; r < to.rows; r++) for (let c = 0; c < to.cols; c++, i++) {
      const x = Math.min(from.cols - 1, (c + 0.5) * kx | 0), u = (r + 0.25) * ky, v = (r + 0.75) * ky, j = Math.min(from.rows - 1, (r + 0.5) * ky | 0) * from.cols + x;
      to.copyCell(i, from, j);
      const a = Math.min(from.rows - 1, u | 0) * from.cols + x, b = Math.min(from.rows - 1, v | 0) * from.cols + x, A = u % 1 < 0.5, B = v % 1 < 0.5;
      to.br[i] = A ? from.br[a] : from.lr[a]; to.bg[i] = A ? from.bg[a] : from.lg[a]; to.bb[i] = A ? from.bb[a] : from.lb[a];
      to.lr[i] = B ? from.br[b] : from.lr[b]; to.lg[i] = B ? from.bg[b] : from.lg[b]; to.lb[i] = B ? from.bb[b] : from.lb[b];
    }
    return to;
  }

  function rebuild() {
    if (!W.renderer.resize()) return;
    before = null;
    if (W.current) { const id = W.current; W.stopAll(); W.start(id); }
  }

  /* ---------- Layout: where the interface sits, in cells ---------- */

  function readLayout(S) {
    const R = W.renderer, L = S.layout, held = W.holdLayout && L.stage;
    R.glass = W.glass.map(g => {
      const q = g.el.getBoundingClientRect(), a = g.alpha ? g.alpha() : 1;
      return { x: q.left, y: q.top, w: a > 0.004 ? q.width : 0, h: q.height, radius: g.radius, tint: g.tint, alpha: a, card: g.card };
    });
    if (held) return;                                  // the letter is only out of the way, it comes back to the same place
    const box = name => {
      const g = W.glass.find(g => g.name === name), q = g && g.el.getBoundingClientRect();
      if (!q || q.width < 1) return null;
      const [x0, y0] = R.toCells(q.left, q.top), [x1, y1] = R.toCells(q.right, q.bottom);
      return { x0: Math.floor(x0), y0: Math.floor(y0), x1: Math.ceil(x1), y1: Math.ceil(y1) };
    };
    L.button = box('button'); L.menu = box('menu');     // the menu's place, open or not
    const c = R.glass.find(g => g.card);
    if (c && c.w > 0) {
      const [x0, y0] = R.toCells(c.x, c.y), [x1, y1] = R.toCells(c.x + c.w, c.y + c.h);
      const old = L.card;
      L.card = { x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1) };
      // Text can reflow (fonts, longer song title): keep ledges on the card
      if (old && S.acc && old.y0 !== L.card.y0) S.acc.surfaces.forEach(s => { if (s.card) s.y += L.card.y0 - old.y0; });
      // The open side of the screen is where a scene puts its main subject
      const left = L.card.x0, right = S.cols - L.card.x1;
      L.wide = Math.max(left, right) > S.cols * 0.3;
      if (L.wide) { L.focus.x = right >= left ? (L.card.x1 + S.cols) / 2 : left / 2; L.focus.y = S.rows * 0.45; }
      else { L.focus.x = S.cols / 2; L.focus.y = Math.max(S.rows * 0.18, L.card.y0 * 0.5); }
    } else { L.card = null; L.wide = true; L.focus.x = S.cols * 0.62; L.focus.y = S.rows * 0.45; }
    L.stage = openStage(S, L);
  }

  /* The part no pane ever covers, even with the menu open: between card and
     menu on a wide screen, above the card on a phone. People belong here. */
  function openStage(S, L) {
    const { card, menu, button } = L;
    if (!L.wide) return { x0: 2, y0: button ? button.y1 + 1 : 0, x1: S.cols - 2, y1: card ? card.y0 - 1 : S.rows };
    const x0 = card ? card.x1 + 2 : 2, x1 = menu ? menu.x0 - 2 : S.cols - 2;
    if (x1 - x0 >= 40) return { x0, y0: 0, x1, y1: S.rows };
    return { x0, y0: 0, x1: S.cols - 2, y1: button ? button.y0 - 1 : S.rows };
  }

  /* ---------- Frame ---------- */

  function step(dt) {
    const S = W.scene.S, theme = W.scene.theme;
    if (!W.cover) S.t += dt; S.dt = dt;
    layoutAge += dt;
    if (layoutAge > 0.2) { layoutAge = 0; readLayout(S); }
    W.pointer.update(dt);
    S.wind.update(dt);
    if (theme.update && !W.cover) theme.update(S);
    for (const o of W.overlays) if (o.update) o.update(S);
    for (const c of W.pointer.clicks) {
      if (W.overlays.some(o => o.click && o.click(S, c[0], c[1]))) continue;
      if (S.acc) S.acc.burst(c[0], c[1], S.acc.o.radius * 1.5, 0.8);
      if (theme.click && !W.cover) theme.click(S, c[0], c[1]);
    }
    W.pointer.clicks.length = 0;
    // The hand appears over whatever a theme says can be clicked
    hotAge += dt;
    if (hotAge > 0.1) {
      hotAge = 0;
      const x = W.pointer.x, y = W.pointer.y;
      const want = W.pointer.active && (W.overlays.some(o => o.hot && o.hot(S, x, y)) || (theme.hot && !W.cover && theme.hot(S, x, y))) ? 'pointer' : '', style = W.renderer.canvas.style;
      if (style.cursor !== want) style.cursor = want;
    }
    if (S.acc) S.acc.update(dt);
    if (S.trail) S.trail.update(dt);
  }

  function draw(dt) {
    const S = W.scene.S, fb = W.renderer.clear();
    if (W.cover) W.cover.draw(fb, S, dt); else W.scene.run(fb, S.t);
    const top = W.cover ? [] : W.overlays.filter(o => o.draw && o.top && o.top());
    for (const o of W.overlays) if (o.draw && !top.includes(o)) o.draw(fb, S.t, S);
    if (S.trail) S.trail.draw(fb);
    if (mix < 1) dissolve(fb, mix = Math.min(1, mix + dt / SWITCH_SECONDS));
    else before = null;
    if (top.length) {
      if (!bare || bare.n !== fb.n) bare = new FrameBuffer(fb.cols, fb.rows, fb.atlas);
      bare.copyFrom(fb);                                // what the next dissolve starts from
      for (const o of top) o.draw(fb, S.t, S);
    } else bare = null;
    W.renderer.t = S.t; W.renderer.dt = dt;
  }

  // The old scene burns away in drifting patches of loose characters
  function dissolve(fb, k) {
    const { cols, rows } = fb, e = k * 1.45 - 0.2;
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      const th = 0.5 + 0.38 * Noise.noise2(c * 0.022, r * 0.045) + 0.12 * Noise.noise2(c * 0.11, r * 0.2);
      const d = e - th;
      if (d >= 0.2) continue;
      if (d < 0) {
        fb.copyCell(i, before, i);
      } else {
        const h = Noise.hash2(c + ((k * 24) | 0) * 31, r), q = 1 - d / 0.2;
        if (h < q * 0.85) fb.ink(i, SPARKS[(h * 997 | 0) % SPARKS.length], accent[0], accent[1], accent[2], q, q * 1.2, 0);
      }
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!W.scene || W.paused || document.hidden) { last = 0; return; }
    const gap = last ? now - last : 16.7;
    // On slow machines a steady 30 looks better than an uneven 40
    if (W.stats.half && last && gap < 25) return;
    // Fast screens (120, 144 Hz) get every second frame: just as smooth, half the battery
    if (last && gap < 10.5) return;
    last = now;
    const dt = clamp(gap / 1000, 0.001, 0.05), start = performance.now();
    step(dt); draw(dt); W.renderer.present();
    const ms = performance.now() - start, s = W.stats;
    s.cpu += (ms - s.cpu) * 0.05; s.frame += (gap - s.frame) * 0.05;
    if (!s.half && mix >= 1 && W.scene.S.t > 3) {
      slow = s.frame > 23 ? slow + dt : Math.max(0, slow - dt * 2);
      if (slow > 4) { s.half = true; calm = 0; }
    } else if (s.half) {
      // A slow spell can pass (another program, the battery): try 60 again
      // when there is room for it, waiting longer after every failed try
      calm = s.cpu < 10 ? calm + dt : 0;
      if (calm > retry) { fullSpeed(); retry = Math.min(120, retry * 2); }
    }
  }

  function fullSpeed() { W.stats.half = false; W.stats.frame = 16; slow = 0; calm = 0; }

  // For tests: run the scene forward without waiting, then show one frame
  W.advance = function (seconds, dt) {
    dt = dt || 1 / 30;
    // Physics runs every step; painting only matters near the end
    for (let t = 0; t < seconds; t += dt) { step(dt); if (seconds - t < 0.25 || mix < 1) draw(dt); }
    W.renderer.present();
  };

  return W;
})();
