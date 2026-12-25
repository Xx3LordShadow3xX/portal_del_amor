/* ========================================
   UI / LOADER
   The first thing she sees: a point of light in the dark that opens into a
   heart. It is an ordinary scene on the shared stage, so it can dissolve
   into the first weather like any other.

   The heart grows from its lower tip. Two halves climb from the same spark,
   one on each side, and meet at the top; that is when it beats.
   ======================================== */

const Loader = (function () {
  const { Geo, Color, SubBuffer, Noise, smooth, clamp, lerp, glyph } = WOL;

  const GROW = 2.05, DONE = 2.75;      // seconds: closed and beating, then hand over
  const TIP = Math.PI / 2;             // straight down on screen
  const SPARK = Array.from('·+✦✶').map(glyph);
  const LOOSE = Array.from('♥♡•·').map(glyph);

  // 0 at the start, 1 when the halves meet
  const grown = t => smooth(0.18, GROW, t);
  // One firm beat when they do, then a resting pulse if nothing follows
  const beat = t => t < GROW ? 0 : Math.exp(-(t - GROW) * 5) * Math.sin(Math.min(1, (t - GROW) * 9) * Math.PI) +
    0.35 * Math.pow(Math.max(0, Math.sin((t - GROW) * 4.2)), 8) * smooth(1, 2, t - GROW);

  WOL.defineTheme('loader', {
    accent: '#ff7fb0',
    wind: 'calm',
    grade: { bloom: 1.15, vignette: 0.6, grain: 0.02 },

    setup(S) {
      S.heart = Geo.heart(44);
      S.scale = Math.min(S.W * 0.3, S.H * 0.27);
      S.cx = S.W / 2; S.cy = S.H * 0.47;
      const w = Math.ceil(S.scale * 2.7), h = Math.ceil(S.scale * 2.6 / S.aspect);
      S.box = new SubBuffer(w, h, S.atlas);
      S.boxAt = [Math.round(S.cx - w / 2), Math.round(S.cy / S.aspect - h / 2)];
      S.motes = Array.from({ length: 150 }, () => ({ k: 0 }));
      S.next = 0; S.beaten = false;
      S.dust = Array.from({ length: Math.round(S.cols * S.rows / 150) }, () =>
        ({ x: S.rand() * S.cols | 0, y: S.rand() * S.rows | 0, p: S.rand() * 6.3, s: 0.4 + S.rand() }));
    },

    update(S) {
      const g = grown(S.t), R = S.rand, size = S.scale * lerp(0.3, 1, g), cy = S.cy + S.scale * 0.55 * (1 - g);
      const emit = (x, y, vx, vy, life) => {
        const m = S.motes[S.next = (S.next + 1) % S.motes.length];
        Object.assign(m, { x, y, vx, vy, k: 1, life, c: Color.palettes.hearts[R() * 12 | 0], w: R() });
      };
      // Light comes off the two growing edges
      if (g > 0.02 && g < 0.98) for (const side of [-1, 1]) {
        if (R() < 0.75) {
          const a = TIP + side * g * Math.PI, d = size * (0.35 + R() * 0.55);
          emit(S.cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.cos(a) * (6 + R() * 16) + side * 4, Math.sin(a) * 12 - 6 * R(), 0.7 + R() * 0.8);
        }
      }
      if (g >= 1 && !S.beaten) {
        S.beaten = true;
        for (let i = 0; i < 110; i++) {
          const a = i / 110 * 6.283 + R() * 0.1, v = 34 + R() * 60;
          emit(S.cx + Math.cos(a) * size * 0.8, S.cy + Math.sin(a) * size * 0.7, Math.cos(a) * v, Math.sin(a) * v, 0.8 + R() * 1.1);
        }
      }
      for (const m of S.motes) {
        if (m.k <= 0) continue;
        m.k -= S.dt / m.life; m.vx *= 1 - 1.8 * S.dt; m.vy = m.vy * (1 - 1.8 * S.dt) - 5 * S.dt;
        m.x += m.vx * S.dt; m.y += m.vy * S.dt;
      }
    },

    layers: [
      { name: 'dark', draw(fb, t, S) {
        const g = grown(t), b = beat(t), reach = S.scale * (0.35 + 2.1 * g), glow = smooth(0, 0.4, t) * (0.5 + 0.5 * g) + b * 0.5;
        for (let r = 0, i = 0; r < fb.rows; r++) {
          const y = (r + 0.5) * S.aspect - (S.cy + S.scale * 0.55 * (1 - g)), v = r / fb.rows;
          for (let c = 0; c < fb.cols; c++, i++) {
            const x = c + 0.5 - S.cx, d = Math.sqrt(x * x + y * y) / reach, l = Math.exp(-d * d * 1.5) * glow;
            fb.back(i, 0.027 + 0.02 * v + l * 0.36, 0.012 + l * 0.05, 0.047 + 0.035 * v + l * 0.17);
          }
        }
        for (const s of S.dust) {
          const a = (0.14 + 0.3 * Math.pow(Math.sin(t * s.s + s.p) * 0.5 + 0.5, 3)) * smooth(0, 0.8, t);
          fb.ink(s.y * fb.cols + s.x, SPARK[s.p > 5 ? 1 : 0], 0.95, 0.75, 0.9, a, a * 0.5, 0);
        }
      } },

      { name: 'heart', draw(fb, t, S) {
        const g = grown(t), b = beat(t), sub = S.box.clear(), size = S.scale * (lerp(0.3, 1, g) + b * 0.075);
        const cx = S.cx - S.boxAt[0], cy = S.cy - S.boxAt[1] * S.aspect + S.scale * 0.55 * (1 - g);
        if (g > 0) {
          Geo.draw(sub, S.heart, { x: cx, y: cy, scale: size, rot: Geo.rot(0.16, Math.sin(t * 1.5 - 0.6) * 0.34 * (1 - 0.5 * g), 0),
            color: [1, 0.13, 0.42], light: [-0.55, -0.75, 0.65], ambient: 0.2, rim: 0.75, rimColor: [1, 0.55, 0.8], spec: 0.75 });
          // Keep only what has grown so far; its edge burns white
          const w = sub.w, front = g * 1.12;
          for (let y = sub.y0; y <= sub.y1; y++) for (let x = sub.x0; x <= sub.x1; x++) {
            const i = y * w + x;
            if (sub.a[i] <= 0) continue;
            const dx = x * 0.5 - cx, dy = y / 3 * S.aspect - cy;
            let a = Math.abs(Math.atan2(dy, dx) - TIP); if (a > Math.PI) a = Math.PI * 2 - a;
            const reach = Math.sqrt(dx * dx + dy * dy) / size;
            const d = front - a / Math.PI - 0.045 * Noise.noise2(dx * 0.16, dy * 0.16 + t) - 0.05 * reach;
            if (d <= 0 && g < 1) { sub.a[i] = 0; sub.z[i] = -1e9; continue; }
            // Fine veins run out from the middle, like a petal's
            const vein = 0.86 + 0.2 * Math.sin(a * 46 + 5 * Noise.noise2(dx * 0.05, dy * 0.05)) * smooth(0.15, 0.6, reach);
            const hot = g < 1 ? 1 - smooth(0, 0.13, d) : Math.max(0, b) * 0.45;
            sub.r[i] = Math.min(1.2, sub.r[i] * vein + hot); sub.g[i] = Math.min(1.1, sub.g[i] * vein + hot * 0.82); sub.b[i] = Math.min(1.1, sub.b[i] * vein + hot * 0.88);
            sub.e[i] = 0.16 + hot * 1.1;
          }
          sub.resolve(fb, S.boxAt[0], S.boxAt[1], { ramp: 'petal', fill: 0.5, ink: 1.3, grain: 0.2 });
        }
        // The seed: a small star that the heart opens out of
        const s = smooth(0.02, 0.3, t) * (1 - smooth(0.12, 0.42, g)), sy = (S.cy + S.scale * 0.55 * (1 - g)) / S.aspect + size * 0.4 / S.aspect * g;
        if (s > 0.02) {
          const n = Math.round(3 + 9 * s + 2 * Math.sin(t * 30)), c = Math.round(S.cx), r = Math.round(sy);
          for (let k = -n; k <= n; k++) {
            const f = (1 - Math.abs(k) / (n + 1)) * s;
            if (fb.inside(c + k, r)) fb.ink(r * fb.cols + c + k, k ? glyph('─') : SPARK[3], 1, 0.9, 0.95, f, f * 1.6, 0);
            const v = Math.round(k * 0.45);
            if (k && fb.inside(c, r + v)) fb.ink((r + v) * fb.cols + c, glyph('│'), 1, 0.9, 0.95, f, f * 1.6, 0);
          }
        }
      } },

      { name: 'motes', draw(fb, t, S) {
        for (const m of S.motes) {
          if (m.k <= 0) continue;
          const c = Math.round(m.x), r = Math.round(m.y / S.aspect);
          if (fb.inside(c, r)) fb.ink(r * fb.cols + c, LOOSE[Math.min(3, (1 - m.k) * 3 + m.w * 1.4 | 0)], m.c[0], m.c[1] + 0.25, m.c[2] + 0.2, Math.min(1, m.k * 1.6), m.k * 1.2, 0);
        }
      } },

      { name: 'percent', draw(fb, t, S) {
        const pct = Math.round(grown(t) * 100), a = smooth(0.15, 0.5, t) * (1 - smooth(GROW + 0.5, DONE + 0.5, t));
        const str = 'floreciendo ' + String(pct).padStart(3, ' ') + '%';
        fb.text(Math.round(S.cx - str.length / 2), Math.round((S.cy + S.scale * 1.28) / S.aspect), str, '#ffd3e2', a, 0.2);
      } }
    ]
  });

  /* Before any script is there, index.html shows a small heart of its own.
     It shrinks into the spark that this scene begins with. */
  function takeOver() {
    const boot = document.getElementById('boot');
    if (!boot) return;
    boot.classList.add('gone');
    setTimeout(() => boot.remove(), 900);
  }

  /* Show the loader, then hand over to `first` and call done(). ready() may
     ask for a little more time; the heart keeps beating while it waits.
     If that scene cannot start, the heart simply stays. */
  function run(first, done, ready) {
    let handed = false, met = false;
    const hand = () => { if (!handed) { handed = true; done(); first(); } };
    Weather.overlays.push({
      update(S) {
        if (!met) { met = true; takeOver(); }                 // the first picture is being painted right now
        if (!handed && Weather.current === 'loader' && S.t > DONE && (!ready || ready())) queueMicrotask(hand);
      },
      draw() {}
    });
    Weather.start('loader');
  }

  return { run };
})();
