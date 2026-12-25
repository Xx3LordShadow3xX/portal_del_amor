/* ========================================
   UI / HEART BURST
   "Presióname mi vida!" A handful of real, lit hearts leaves the button,
   flies out over the whole scene, slows down, turns in the wind and fades.

   The hearts are 3D shapes baked once into character sprites: five turns,
   four sizes, four reds. A fixed pool holds them, so pressing the button
   again and again only makes the sky fuller, never slower.
   ======================================== */

const HeartBurst = (function () {
  const { Geo, Color, SubBuffer, FrameBuffer, Noise, FRONT, glyph, smooth } = WOL;

  const SIZES = [2.1, 3.3, 5, 7.6];          // half height, in cell widths
  const TURNS = [-0.95, -0.5, 0, 0.5, 0.95];
  const REDS = ['#ff1a5e', '#ff4d94', '#e0125f', '#ff86b8'].map(Color.hex);
  const CRUMBS = Array.from('♥♥♡·').map(glyph);
  const MAX = 144, PER_PRESS = 34;

  const hearts = Array.from({ length: MAX }, () => ({ on: false }));
  const crumbs = Array.from({ length: 260 }, () => ({ k: 0 }));
  let sprites = null, atlas = null, next = 0, crumb = 0, button = null, grid = 0;

  function bake(S) {
    if (atlas === S.atlas) return;
    atlas = S.atlas;
    const mesh = Geo.heart(26);
    sprites = SIZES.map(size => TURNS.map(turn => REDS.map(color => {
      const cols = Math.ceil(size * 2.3) + 2, rows = Math.ceil(size * 2.35 / S.aspect) + 1;
      const sub = new SubBuffer(cols, rows, atlas), fb = new FrameBuffer(cols, rows, atlas);
      fb.clear();
      Geo.draw(sub, mesh, { x: cols / 2, y: rows * S.aspect / 2, scale: size, rot: Geo.rot(0.12, turn, turn * 0.28),
        color, light: [-0.5, -0.75, 0.6], ambient: 0.3, rim: 0.55, rimColor: [1, 0.62, 0.8], spec: 0.7 });
      sub.resolve(fb, 0, 0, { ramp: 'petal', fill: 0.62, ink: 1.35, glow: size > 4 ? 0.22 : 0.4 });
      return fb;
    })));
  }

  // Where the button is, in cells
  function origin() {
    const q = button.getBoundingClientRect();
    return Weather.renderer.toCells(q.left + q.width / 2, q.top + q.height / 2);
  }

  // They may fly past her letter but should not settle on it
  function onCard(S, x, y) {
    const c = S.layout.card;
    return c && x > c.x0 - 8 && x < c.x1 + 8 && y > c.y0 - 5 && y < c.y1 + 3;
  }

  function launch(S, delay) {
    const R = S.rand, [ox, oy] = origin(), p = hearts[next = (next + 1) % MAX];
    // Aim at a spot anywhere in the scene; drag makes each one arrive softly
    let tx, ty, tries = 0;
    do { tx = R() * S.cols; ty = S.rows * (0.02 + 0.84 * Math.pow(R(), 1.1)); } while (onCard(S, tx, ty) && ++tries < 6);
    const drag = 1.7 + R() * 0.9, far = R();
    Object.assign(p, {
      on: true, x: ox + (R() - 0.5) * 16, y: oy, vx: (tx - ox) * drag, vy: (ty - oy) * drag, drag,
      size: far < 0.4 ? 0 : far < 0.7 ? 1 : far < 0.9 ? 2 : 3, red: R() * REDS.length | 0,
      t: -delay, life: 3.6 + R() * 2.4, spin: (0.8 + R() * 1.5) * (R() < 0.5 ? -1 : 1), phase: R() * 6.283, sway: 3 + R() * 5
    });
  }

  function press() {
    if (!Weather.scene) return;
    const S = Weather.scene.S, [ox, oy] = origin(), R = S.rand;
    bake(S);
    for (let i = 0; i < PER_PRESS; i++) launch(S, i / PER_PRESS * 0.3);
    for (let i = 0; i < 46; i++) {
      const m = crumbs[crumb = (crumb + 1) % crumbs.length], a = R() * 6.283, v = 20 + R() * 80;
      Object.assign(m, { x: ox + (R() - 0.5) * 24, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45 - 12, k: 1, life: 0.6 + R() * 0.9, c: REDS[R() * 4 | 0] });
    }
  }

  function update(S) {
    const dt = S.dt;
    for (const p of hearts) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t < 0) continue;
      if (p.t > p.life) { p.on = false; continue; }
      const slow = Math.exp(-p.drag * dt), late = smooth(0.8, 2.2, p.t), w = S.wind.at(p.x, p.y);
      p.vx *= slow; p.vy *= slow;
      p.x += (p.vx + late * (w * 13 + Math.sin(p.t * 1.7 + p.phase) * p.sway)) * dt;
      p.y += (p.vy + late * (1.4 + p.size * 0.7 + Math.cos(p.t * 2.3 + p.phase) * 1.2)) * dt;
      // They leave a few small ones behind while they are fast
      if (p.size > 1 && Math.abs(p.vx) + Math.abs(p.vy) * 2 > 34 && S.rand() < dt * 26) {
        const m = crumbs[crumb = (crumb + 1) % crumbs.length];
        Object.assign(m, { x: p.x, y: p.y, vx: p.vx * 0.2, vy: p.vy * 0.2, k: 1, life: 0.5 + S.rand() * 0.6, c: REDS[p.red] });
      }
    }
    for (const m of crumbs) {
      if (m.k <= 0) continue;
      m.k -= dt / m.life; m.vx *= 1 - 2.4 * dt; m.vy = m.vy * (1 - 2.4 * dt) + 9 * dt;
      m.x += m.vx * dt; m.y += m.vy * dt;
    }
  }

  const look = { alpha: 1, flags: FRONT };
  function draw(fb) {
    for (const m of crumbs) {
      if (m.k <= 0) continue;
      const c = Math.round(m.x), r = Math.round(m.y);
      if (fb.inside(c, r)) fb.ink(r * fb.cols + c, CRUMBS[Math.min(3, (1 - m.k) * 4 | 0)], m.c[0], m.c[1] + 0.12, m.c[2] + 0.12, Math.min(1, m.k * 1.6), m.k * 0.9, FRONT);
    }
    // Small ones are further away, so they go first
    for (let size = 0; size < SIZES.length; size++) for (const p of hearts) {
      if (!p.on || p.t < 0 || p.size !== size) continue;
      const grow = Math.min(size, p.t * 11 | 0);           // they swell as they come out
      const turn = Math.round((Math.sin(p.t * p.spin * 1.6 + p.phase) * 0.5 + 0.5) * (TURNS.length - 1));
      const s = sprites[grow][turn][p.red];
      look.alpha = 1 - smooth(p.life * 0.62, p.life, p.t);
      fb.blit(s, p.x - s.cols / 2, p.y - s.rows / 2, look);
    }
  }

  function init(buttonElement) {
    button = buttonElement;
    button.addEventListener('click', press);
    Weather.overlays.push({
      start(S) {
        bake(S);
        // After a resize the old places mean nothing
        if (grid && grid !== S.cols * 4096 + S.rows) { hearts.forEach(p => { p.on = false; }); crumbs.forEach(m => { m.k = 0; }); }
        grid = S.cols * 4096 + S.rows;
      },
      update, draw
    });
  }

  return { init, get live() { return hearts.filter(p => p.on).length; } };
})();
