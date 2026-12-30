/* ========================================
   UI / WEATHER MENU
   Weather of Love: a button that shows the weather outside, and a menu of
   seven small windows, each with its own weather moving inside.

   The words and the keyboard handling are ordinary buttons. The windows are
   painted by the stage, in the same characters as the scenes, on whole rows
   of its grid, and only while the menu is open.
   ======================================== */

const WeatherMenu = (function () {
  const { Noise, Color, FRONT, glyph, smooth, clamp } = WOL;
  const { hash2, noise2, noise3 } = Noise;
  const G = str => Array.from(str).map(glyph);

  /* ---------- Seven small windows ----------
     Each paints one cell: c, r from its own top left corner, u and v the same
     from 0 to 1, t seconds. Writes a character with colour and opacity into o,
     and the light behind it into o.R G B A. */

  const P = Color.palettes;
  const o = { g: 0, r: 1, gr: 1, b: 1, a: 0, glow: 0, R: 0, G: 0, B: 0, A: 0 };
  const put = (g, c, a, glow) => { o.g = g; o.r = c[0]; o.gr = c[1]; o.b = c[2]; o.a = a; o.glow = glow || 0; };
  const back = (r, g, b, a) => { o.R = r; o.G = g; o.B = b; o.A = a; };

  // One falling thing per column at most; returns its row fraction or -1
  const falling = (c, r, t, rows, speed, density, slant) => {
    const col = c + Math.round(r * slant), h = hash2(col, 3);
    if (h > density) return -1;
    const y = (t * speed * (0.6 + h / density * 0.8) + h * 97) % (rows * 2.2);
    return Math.floor(y) === r ? h / density : -1;
  };

  const HEART = glyph('♥'), DOT = glyph('·'), DROPS = G("·'//|"), FLAKES = G('❄*·'), SNOWY = G('%8&@'), ROCK = G(':-=+x#'), AIR = G('.·:');
  const PETALS = G('·:oO0@'), BLOOM = G('*o✿❀'), WAVE = G('~≈-='), STARS = G('·+✦✧'), MILK = G('·.:∘*o'), SUN = G('.·:°oO0@'), SKY = G('.·:°+*oO');
  const pickOf = (list, x) => list[clamp(x * list.length | 0, 0, list.length - 1)];

  const WINDOWS = {
    'heart-rain'(c, r, u, v, t, rows) {
      back(0.42, 0.06, 0.24, 0.6);
      const f = falling(c, r, t, rows, 4.5, 0.62, 0.7);
      if (f >= 0) return put(HEART, P.hearts[f * 12 | 0], 1, 0.7);
      const n = hash2(c + r - (t * 11 | 0), (r * 5) - (t * 11 | 0));       // streaks slide down their own diagonal
      put(pickOf(DROPS, n), [0.98, 0.42 + n * 0.2, 0.68], 0.28 + n * 0.45);
    },
    'love-snow'(c, r, u, v, t, rows) {
      const ridge = 0.78 - 0.72 * Math.abs(Math.sin(c * 0.145 + 0.9)) - 0.16 * noise2(c * 0.33, 2), d = v - ridge;
      back(0.1, 0.19, 0.42, 0.6);
      const f = falling(c, r, t, rows, 1.5, 0.3, Math.sin(t * 0.4 + r) * 0.5);
      if (f >= 0) return put(FLAKES[f * 3 | 0], [1, 1, 1], 1, 0.4);
      const h = hash2(c, r);
      if (d > 0.3) return put(pickOf(ROCK, 0.95 - d * 0.7 + (h - 0.5) * 0.4), [0.42, 0.58, 0.9], 0.85);
      if (d > 0) return put(pickOf(SNOWY, h), [0.94, 0.98, 1], 1, 0.15);
      put(pickOf(AIR, h), [0.55, 0.68, 1], 0.5);
    },
    'rose-petals'(c, r, u, v, t) {
      back(0.7 - v * 0.2, 0.24 + v * 0.2, 0.2, 0.55);
      const n = noise3(c * 0.12 - t * 0.35, r * 0.42 + t * 0.4, t * 0.12) * 0.9 + 0.32, h = hash2(c, r);
      if (n > 0.3) return put(pickOf(PETALS, n * 0.95 + (h - 0.5) * 0.25), P.roses[(n > 0.72 ? 4 : n > 0.5 ? 2 : 0) + (h > 0.5 ? 1 : 0)], 1, n > 0.7 ? 0.35 : 0);
      put(h < 0.5 ? glyph('-') : glyph('~'), [1, 0.66 + v * 0.2, 0.42], 0.55);
    },
    'cherry-blossoms'(c, r, u, v, t, rows) {
      back(0.52, 0.3, 0.42, 0.55);
      const h = hash2(c, r);
      if (r === rows - 1) return put(WAVE[(c + (t * 2.5 | 0) + (h * 2 | 0)) % 4], [0.6, 0.86, 0.95], 0.85);
      const n = noise2(c * 0.13 + 4, r * 0.4 + 3) * 0.7 + 0.55 - v * 0.55 + noise2(c * 0.5 + t * 0.15, r) * 0.12;
      if (n > 0.22) return put(pickOf(BLOOM, n * 0.8 + h * 0.3), P.sakura[h * 6 | 0], 1, 0.25);
      const f = falling(c, r, t, rows, 1.2, 0.4, 0.8);
      put(f >= 0 ? glyph('°') : DOT, [1, 0.82, 0.9], f >= 0 ? 1 : 0.35);
    },
    'starry-romance'(c, r, u, v, t) {
      back(0.13, 0.08, 0.4, 0.65);
      const h = hash2(c, r), tw = Math.sin(t * (0.8 + h * 60 % 2.4) + h * 700) * 0.5 + 0.5;
      if (h < 0.13) return put(pickOf(STARS, tw), P.stars[h * 46 | 0], 0.55 + 0.45 * tw, tw);
      const m = 1.15 - Math.abs(v - 0.5 - 0.3 * Math.sin(c * 0.1 + 1.2)) * 1.9 + noise3(c * 0.17, r * 0.5, t * 0.15) * 0.7;
      put(pickOf(MILK, m * 0.75 + h * 0.15), Color.mix([0.5, 0.46, 1], [1, 0.58, 0.86], clamp((c % 24) / 24 + m * 0.2, 0, 1)), clamp(m * 0.8, 0.15, 0.95), m > 0.9 ? 0.3 : 0);
    },
    'sunny-bliss'(c, r, u, v, t, rows, cols) {
      const x = (c - cols * 0.74) * 0.54, y = r + 0.5 - rows * 0.58, d = Math.hypot(x, y), a = Math.atan2(y, x);
      const l = Math.exp(-d * 0.36) * 1.3 + 0.3 * Math.pow(Math.sin(a * 6 + t * 0.35) * 0.5 + 0.5, 3) + noise2(c * 0.2 - t * 0.2, r) * 0.08;
      back(0.85, 0.45 + 0.2 * Math.min(1, l), 0.16, 0.55);
      put(pickOf(SUN, l), Color.mix([1, 0.6, 0.25], [1, 0.97, 0.78], clamp(l, 0, 1)), clamp(0.4 + l, 0, 1), clamp(l * 0.7, 0, 0.8));
    },
    'clear-sky'(c, r, u, v, t) {
      const k = Color.hsl(0.86 + u * 0.75 - v * 0.08 + t * 0.03, 0.85, 0.72);
      back(k[0] * 0.6, k[1] * 0.6, k[2] * 0.6, 0.6);
      const h = hash2(c, r), tw = Math.sin(t * 1.4 + h * 80);
      if (h < 0.07 && tw > 0) return put(STARS[2 + (h * 100 & 1)], [1, 1, 1], 0.4 + tw * 0.6, tw);
      put(pickOf(SKY, noise3(c * 0.1 - t * 0.12, r * 0.4, t * 0.1) * 0.55 + 0.6 + (h - 0.5) * 0.2), k, 0.85);
    }
  };

  /* Paint a window into the cells under an element. clear is the share of
     its width, from the left, that is left empty for the words. */
  function glaze(fb, id, spot, t, alpha, light, clear) {
    const scene = WINDOWS[id];
    if (!scene || alpha < 0.02) return;
    const { c0, r0, cols, rows } = spot;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!fb.inside(c0 + c, r0 + r)) continue;
      const u = (c + 0.5) / cols, end = (r === 0 || r === rows - 1) ? 1.6 : 0;      // round corners
      const m = (clear ? smooth(clear - 0.02, clear + 0.14, u) : 1) * (cols - c > end ? 1 : 0) * (clear || c >= end ? 1 : 0);
      if (m <= 0.01) continue;
      // Letting characters drop out one by one looks better here than fading all of them
      const h = hash2(c0 + c, r0 + r + 50);
      o.a = 0; o.A = 0; scene(c, r, u, (r + 0.5) / rows, t, rows, cols);
      const i = (r0 + r) * fb.cols + c0 + c;
      if (o.A) fb.back(i, o.R, o.G, o.B, o.A * m * alpha * (0.45 + 0.55 * light) * 0.95);
      if (o.a && h < m * 1.05) fb.ink(i, o.g, o.r * light, o.gr * light, o.b * light, o.a * alpha * Math.min(1, 0.5 + m), o.glow * light, FRONT);
    }
  }

  /* Something waits for her there: a little bow on the window (WOL.Story.fresh). Once a while it moves */
  const FULL = glyph('█'), UPPER = glyph('▀'), LOWER = glyph('▄'), BOW = ['.##...##.', '####.####', '#########', '.##.#.##.', '..##.##..', '.##...##.'], SILK = [[1, 0.45, 0.62], [0.86, 0.16, 0.4]];
  function bow(fb, c0, r0, t, alpha) {
    const sway = Math.sin(t * 2.2) * Math.max(0, Math.sin(t * 0.7)) * 0.9;
    for (let r = 0; r < 3; r++) for (let x = 0; x < 9; x++) {
      const shift = r === 2 ? Math.round(sway) : 0, X = x - shift, up = (BOW[r * 2][X] === '#') ? 1 : 0, low = (BOW[r * 2 + 1][X] === '#') ? 1 : 0, i = (r0 + r) * fb.cols + c0 + x;
      if (!up && !low || !fb.inside(c0 + x, r0 + r)) continue;
      // Behind the glass of the menu only characters in front are seen, so it is woven out of blocks
      const knot = Math.abs(x - 4) < 1 && r < 2, l = (0.9 + 0.16 * hash2(x, r) + (x < 4 ? 0.08 : 0)) * alpha, k = Color.mix(SILK[0], SILK[1], knot ? 1 : 0.1 + r * 0.24 + (x === 3 || x === 5 ? 0.25 : 0));
      fb.gl[i] = 0; fb.ink(i, up && low ? FULL : up ? UPPER : LOWER, k[0] * l, k[1] * l, k[2] * l, 1, 0.15, FRONT);
    }
  }
  const waits = id => !!(WOL.Story && WOL.Story.fresh(id));

  // clear: how much of the width the longest name needs
  function spotOf(element, keepRows) {
    const q = element.getBoundingClientRect(), R = Weather.renderer;
    const [x0, y0] = R.toCells(q.left, q.top), [x1, y1] = R.toCells(q.right, q.bottom);
    return { c0: Math.round(x0), r0: Math.round(y0), cols: Math.round(x1 - x0), rows: keepRows, clear: Math.max(0.5, 194 / q.width) };
  }

  /* ---------- The menu ---------- */

  const M = { current: null };
  let el = {}, options = [], open = false, clock = 0, age = 9, spots = [], viewSpot = null, stripRows = 4, glowing = [];

  const small = () => window.innerWidth <= 760;
  const known = id => !!WOL.themes[id];

  // Rows of the menu sit exactly on rows of characters
  function fit() {
    const R = Weather.renderer;
    if (!R) return;
    const row = R.ch / R.dpr;
    stripRows = Math.max(3, Math.round((window.innerHeight < 640 ? 32 : window.innerHeight < 800 || small() ? 40 : 50) / row));
    const root = document.documentElement.style;
    root.setProperty('--strip', stripRows * row + 'px');
    root.setProperty('--strip-gap', Math.max(1, Math.round(9 / row)) * row + 'px');
  }

  function overlapsCard() {
    const a = el.menu.getBoundingClientRect(), b = el.card.getBoundingClientRect();
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  M.toggle = function (want, focus) {
    if (want === open) return;
    open = want; Shell.menuOpen = open; age = 9;
    el.menu.classList.toggle('active', open);
    el.menu.inert = !open;
    el.button.setAttribute('aria-expanded', open);
    if (open) {
      refresh();
      if (overlapsCard()) Shell.fade('cover', 0, 160);
      if (focus) (options.find(b => b.dataset.weather === M.current) || options[0]).focus();
    } else Shell.fade('cover', 1, 260);
    Shell.fade('menu', open ? 1 : 0, open ? 220 : 160);
    // Stay visible until the fade is over
    el.menu.style.visibility = 'visible';
    clearTimeout(M.timer);
    if (!open) M.timer = setTimeout(() => { el.menu.style.visibility = ''; }, 200);
  };

  function refresh() {
    options.forEach(b => {
      const on = b.dataset.weather === M.current;
      b.classList.toggle('selected', on);
      b.classList.toggle('dimmed', !on);
      b.setAttribute('aria-checked', on); if (waits(b.dataset.weather)) b.title = 'Aquí te espera algo'; else b.removeAttribute('title');
      if (known(b.dataset.weather)) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
    });
  }

  // Show a scene by its id. Returns false when it cannot be shown.
  M.show = function (id) {
    if (!known(id)) return false;
    if (id === Weather.current && Weather.scene) return true;
    try { Weather.start(id); return true; }
    catch (e) {
      console.error('Weather "' + id + '" could not start:', e);
      if (id !== 'clear-sky' && known('clear-sky')) M.show('clear-sky');
      return false;
    }
  };

  function pick(b) {
    const id = b.dataset.weather;
    if (!known(id)) return;
    // On a phone the menu lies over the scene, so it gets out of the way first
    if (small()) { M.toggle(false); el.button.focus({ preventScroll: true }); setTimeout(() => M.show(id), 190); }
    else M.show(id);
  }

  function keys(e) {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); M.toggle(false); el.button.focus(); return; }
    if (e.key === 'Tab') { M.toggle(false); el.button.focus(); return; }
    const at = options.indexOf(document.activeElement), n = options.length;
    const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? n - 1 : at - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); options[(to + n) % n].focus(); }
  }

  M.init = function (elements) {
    el = elements;
    options = Array.from(el.menu.querySelectorAll('.weather-option'));
    el.button.addEventListener('click', e => M.toggle(!open, e.detail === 0));     // detail 0: opened by keyboard
    options.forEach(b => b.addEventListener('click', () => pick(b)));
    document.addEventListener('pointerdown', e => {
      if (open && !el.menu.contains(e.target) && !el.button.contains(e.target)) M.toggle(false);
    });
    document.addEventListener('keydown', keys);

    Weather.onChange(id => {
      const b = options.find(x => x.dataset.weather === id);
      if (!b) return;                                                              // the loader is not a weather
      M.current = id;
      el.now.textContent = b.textContent;
      el.button.setAttribute('aria-label', 'Clima del Amor: ' + b.textContent);
      refresh();
    });
    Weather.overlays.push({
      start() { fit(); age = 9; },
      update(S) {
        clock += S.dt; age += S.dt;
        if (age > 0.2) {
          age = 0;
          viewSpot = spotOf(el.view, stripRows);
          if (open) spots = options.map(b => spotOf(b, stripRows));
        }
      },
      draw(fb, t, S) {
        const a = Shell.buttonOpacity(), m = Shell.menuOpacity();
        if (viewSpot && a > 0.02 && M.current) { glaze(fb, M.current, viewSpot, clock, a, 1, 0); if (a > 0.5 && !open && options.some(b => waits(b.dataset.weather))) bow(fb, viewSpot.c0 + viewSpot.cols - 10, viewSpot.r0, clock, a); }
        if (m > 0.02 && spots.length) options.forEach((b, i) => {
          const id = b.dataset.weather, lit = id === M.current || b.matches(':hover, :focus-visible');
          const want = !known(id) ? 0.16 : lit ? 1 : 0.8;
          glowing[i] = glowing[i] === undefined ? want : glowing[i] + (want - glowing[i]) * Math.min(1, S.dt * 12);
          glaze(fb, id, spots[i], clock, m, glowing[i], spots[i].clear); if (m > 0.5 && waits(id)) bow(fb, spots[i].c0 + spots[i].cols - 11, spots[i].r0 + Math.max(0, (spots[i].rows - 3) >> 1), clock, m);
        });
      }
    });
    fit();
  };

  return M;
})();
