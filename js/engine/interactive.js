/* ========================================
   ENGINE / INTERACTIVE
   Pointer        one set of listeners for the whole site
   Trail          things that follow the cursor
   Accumulation   things that fall, settle into piles, and can be played with
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { Noise, glyph, clamp, damp, FRONT } = WOL;

  /* ---------- Pointer (cell coordinates) ----------
     Its speed, like that of everything that flies, is in cells as large as those
     of the weathers: fine says how many cells stand in one of those now. */

  class Pointer {
    constructor(toCells) {
      this.toCells = toCells;
      this.x = -999; this.y = -999; this.vx = 0; this.vy = 0; this.speed = 0;
      this.active = false; this.idle = 99; this.clicks = []; this.fine = 1;
      this.nx = -999; this.ny = -999;
      const move = e => {
        [this.nx, this.ny] = toCells(e.clientX, e.clientY);
        if (!this.active) { this.x = this.nx; this.y = this.ny; }
        this.active = true; this.idle = 0;
      };
      root.addEventListener('pointermove', move, { passive: true });
      root.addEventListener('pointerdown', e => {
        move(e);
        // Clicks on the interface belong to the interface
        if (!e.target.closest || !e.target.closest('button, a, [data-ui]')) this.clicks.push([this.nx, this.ny]);
      }, { passive: true });
      document.addEventListener('pointerleave', () => { this.active = false; });
      root.addEventListener('blur', () => { this.active = false; });
    }
    // The letters changed their size under the hand
    rescale(k) { this.x *= k; this.y *= k; this.nx *= k; this.ny *= k; }
    update(dt) {
      this.idle += dt;
      if (!this.active) { this.vx = this.vy = this.speed = 0; return; }
      const vx = (this.nx - this.x) / dt / this.fine, vy = (this.ny - this.y) / dt / this.fine, k = damp(18, dt);
      this.vx += (vx - this.vx) * k; this.vy += (vy - this.vy) * k;
      this.speed = Math.hypot(this.vx, this.vy * 1.86);
      this.x = this.nx; this.y = this.ny;
    }
    /* Push a particle away, with a swirl. Returns 0..1, how close it was.
       radius in cell widths; call from a particle's step(). */
    disturb(p, radius, strength, dt, aspect) {
      if (!this.active) return 0;
      radius *= this.fine;
      const dx = p.x - this.x, dy = (p.y - this.y) * (aspect || 1.86);
      const d2 = dx * dx + dy * dy;
      if (d2 > radius * radius) return 0;
      const d = Math.sqrt(d2) + 0.001, k = 1 - d / radius;
      const f = k * k * strength * (0.35 + Math.min(this.speed, 160) / 80) * dt;
      p.vx += (dx / d * 0.8 - dy / d * 0.6) * f + this.vx * k * 1.6 * dt;
      p.vy += ((dy / d * 0.8 + dx / d * 0.6) * f + this.vy * k * 1.6 * dt) / 1.86;
      return k;
    }
  }

  /* ---------- Cursor trail ---------- */

  /* o: glyphs   characters from fresh to fading, e.g. '♥♥♡·'
        colors   list of [r,g,b]
        life     seconds [min, max]     rate   motes per cell of travel
        gravity  rows/s^2               drift  how much wind moves them
        spread   scatter in cells       glow   0..2
        draw     optional (fb, m, k) for custom shapes; k runs 1 -> 0 */
  class Trail {
    constructor(o, S) {
      this.o = Object.assign({ glyphs: '•·', colors: [[1, 1, 1]], life: [0.6, 1.2], rate: 0.55, gravity: 3, drift: 6, spread: 1.4, glow: 0.8, max: 160 }, o);
      this.S = S;
      this.g = Array.from(this.o.glyphs).map(glyph);
      this.m = Array.from({ length: this.o.max }, () => ({ k: 0 }));
      this.i = 0; this.carry = 0; this.fx = null; this.fy = null;
    }
    emit(x, y, vx, vy) {
      const o = this.o, R = this.S.rand, m = this.m[this.i = (this.i + 1) % this.m.length];
      const F = this.S.fine; m.x = x + (R() - 0.5) * o.spread * F; m.y = y + (R() - 0.5) * o.spread * 0.6 * F;
      m.vx = vx * 0.12 + (R() - 0.5) * 5; m.vy = vy * 0.1 + (R() - 0.6) * 3;
      m.k = 1; m.life = o.life[0] + (o.life[1] - o.life[0]) * R();
      m.c = o.colors[(R() * o.colors.length) | 0]; m.seed = R();
    }
    update(dt) {
      const p = this.S.pointer, o = this.o;
      if (p.active) {
        if (this.fx === null) { this.fx = p.x; this.fy = p.y; }
        // The emitter glides after the cursor, so quick moves draw a curve
        const k = damp(16, dt), nx = this.fx + (p.x - this.fx) * k, ny = this.fy + (p.y - this.fy) * k;
        const dx = nx - this.fx, dy = ny - this.fy, dist = Math.hypot(dx, dy * 1.86);
        this.carry += Math.min(dist * o.rate, 14);
        const n = Math.floor(this.carry); this.carry -= n;
        for (let i = 0; i < n; i++) { const f = (i + 1) / n; this.emit(this.fx + dx * f, this.fy + dy * f, p.vx, p.vy); }
        this.fx = nx; this.fy = ny;
      } else this.fx = null;
      const w = this.S.wind.x * o.drift;
      for (const m of this.m) {
        if (m.k <= 0) continue;
        m.k -= dt / m.life;
        m.vx += (w - m.vx) * damp(2.2, dt); m.vy += o.gravity * dt; m.vy *= 1 - 0.8 * dt;
        m.x += m.vx * dt * this.S.fine; m.y += m.vy * dt * this.S.fine;
      }
    }
    draw(fb) {
      const o = this.o, g = this.g;
      for (const m of this.m) {
        if (m.k <= 0) continue;
        if (o.draw) { o.draw(fb, m, m.k, this.S); continue; }
        const c = Math.round(m.x), r = Math.round(m.y);
        if (!fb.inside(c, r)) continue;
        const e = m.k * m.k * (3 - 2 * m.k);
        fb.ink(r * fb.cols + c, g[Math.min(g.length - 1, ((1 - m.k) * g.length) | 0)], m.c[0], m.c[1], m.c[2], Math.min(1, e * 1.4), o.glow * e, FRONT);
      }
    }
  }

  /* ---------- Piles ---------- */

  /* How much of the letter is there: 1 as usual, 0 while a panel, the menu of a
     phone or the photo mode has put it aside. Then nothing can lie on it. */
  const letter = () => typeof Shell === 'undefined' ? 1 : Shell.value('cover') * Shell.value('solo') * (1 - Shell.value('panel'));

  /* Surfaces hold a height per column (in rows, fractional). Matter is only
     ever moved between piles and loose grains, so sweeping the cursor through
     a drift scatters exactly what was there, and it all lands again.

       const floor = S.acc.surface({ y: S.rows, max: 9 });
       const ledge = S.acc.cardLedge({ max: 3 });     // top edge of the card
       in a particle's step():
         if (S.acc.land(p.x, p.y, p.vy * dt, amount, r, g, b)) return false;
       in update: nothing, the stage steps S.acc.   In a layer: S.acc.draw(fb) */
  class Accumulation {
    constructor(S, o) {
      this.S = S;
      this.o = Object.assign({
        repose: 0.32,      // steepest slope that holds, in rows per column
        soften: 0.5,       // how fast bumps even out into long drifts
        settle: 5,         // how fast steep slopes slide, per second
        melt: 0.004,       // rows per second lost when a pile is near its max
        radius: 9,         // cursor reach in cells
        force: 1,
        gravity: 42,
        ramp: 'snow', glow: 0, fill: 0.8, sparkle: 0.012,
        shade: [0.62, 0.7, 0.92],   // tint deep inside the pile
        crest: true,       // smooth top edge; false = loose characters (petals)
        front: false       // draw over the glass card
      }, o);
      this.surfaces = [];
      this.grains = Array.from({ length: 420 }, () => ({ m: 0 }));
      this.gi = 0; this.scattered = 0;
    }
    surface(o) {
      const x0 = Math.round(o.x0 || 0), x1 = Math.round(o.x1 === undefined ? this.S.cols : o.x1), n = Math.max(1, x1 - x0);
      const s = Object.assign({ max: 8, taper: 0 }, o, { x0, x1, n, y: o.y, h: new Float32Array(n),
        r: new Float32Array(n).fill(1), g: new Float32Array(n).fill(1), b: new Float32Array(n).fill(1) });
      this.surfaces.push(s);
      return s;
    }
    cardLedge(o) {
      const c = this.S.layout.card;
      if (!c) return null;
      return this.surface(Object.assign({ x0: c.x0 + 1, x1: c.x1 - 1, y: c.y0 + 1, max: 4, taper: 9, card: true }, o));
    }
    // Height allowed at column i: rounded shoulders near a ledge's ends
    cap(s, i) {
      if (!s.taper) return s.max;
      const e = Math.min(i, s.n - 1 - i) / s.taper;
      return e >= 1 ? s.max : s.max * Math.sqrt(Math.max(0, e));
    }
    top(s, x) { const i = clamp(Math.round(x) - s.x0, 0, s.n - 1); return s.y - s.h[i]; }

    // What lies on the letter sinks away with it, is kept, and comes back with it
    follow() {
      const k = letter();
      for (const s of this.surfaces) {
        if (!s.card || k >= 1 && !s.kept) continue;
        if (!s.kept) s.kept = s.h.slice();
        for (let i = 0; i < s.n; i++) s.h[i] = Math.max(0, s.kept[i] * k - 0.4 * (1 - k));
        if (k >= 1) s.kept = null;
      }
    }

    land(x, y, dy, amount, r, g, b) {
      const c = Math.round(x);
      for (const s of this.surfaces) {
        if (s.kept || c < s.x0 || c >= s.x1) continue;
        const top = s.y - s.h[c - s.x0];
        if (y + Math.max(0, dy) >= top && y <= top + 1.5 + Math.max(0, dy)) { this.deposit(s, x, amount, r, g, b); return s; }
      }
      return null;
    }
    deposit(s, x, amount, r, g, b) {
      const c = Math.round(x) - s.x0;
      for (let k = -2; k <= 2; k++) {
        const i = c + k;
        if (i < 0 || i >= s.n) continue;
        const add = amount * (k === 0 ? 0.36 : Math.abs(k) === 1 ? 0.22 : 0.1), cap = this.cap(s, i);
        const room = clamp((cap - s.h[i]) / (cap * 0.35 + 0.01), 0, 1);
        s.h[i] = Math.min(cap, s.h[i] + add * room);
        if (r !== undefined) {
          const t = clamp(add * 1.6, 0.04, 0.5);
          s.r[i] += (r - s.r[i]) * t; s.g[i] += (g - s.g[i]) * t; s.b[i] += (b - s.b[i]) * t;
        }
      }
    }
    grain(x, y, vx, vy, m, r, g, b) {
      const q = this.grains[this.gi = (this.gi + 1) % this.grains.length];
      if (q.m > 0) this.settle(q);          // reuse of a live grain: put it down first
      q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.m = m; q.r = r; q.g = g; q.b = b; q.s = this.S.rand(); q.t = 0;
    }
    settle(q) {
      const s = this.surfaces.find(k => !k.kept && q.x >= k.x0 && q.x < k.x1 && k.y >= q.y) || this.surfaces[0];
      if (s) this.deposit(s, q.x, q.m, q.r, q.g, q.b);
      q.m = 0;
    }
    // Kick up everything within reach of (x, y). Also used for clicks.
    burst(x, y, radius, power, vx, vy) {
      const R = this.S.rand;
      let moved = 0;
      for (const s of this.surfaces) {
        if (s.kept) continue;
        const a = Math.max(0, Math.ceil(x - radius) - s.x0), b = Math.min(s.n - 1, Math.floor(x + radius) - s.x0);
        for (let i = a; i <= b; i++) {
          if (s.h[i] < 0.04) continue;
          const dx = (s.x0 + i - x) / radius, top = s.y - s.h[i];
          const reach = Math.sqrt(1 - dx * dx) * radius / 1.86;
          if (y + reach < top || y - reach > s.y) continue;
          const take = Math.min(s.h[i], Math.min(y + reach, s.y) - top) * clamp(power, 0, 1);
          if (take < 0.015) continue;
          s.h[i] -= take; moved += take;
          const n = Math.min(3, 1 + Math.floor(take * 2.5));
          for (let k = 0; k < n; k++) {
            this.grain(s.x0 + i + (R() - 0.5), top + R() * take,
              dx * 22 * power + (vx || 0) * (0.25 + R() * 0.3) + (R() - 0.5) * 16,
              -(6 + R() * 15) * (0.4 + power) + (vy || 0) * 0.18, take / n, s.r[i], s.g[i], s.b[i]);
          }
        }
      }
      this.scattered += moved;
      return moved;
    }
    update(dt) {
      const p = this.S.pointer, o = this.o, w = this.S.wind.x;
      this.follow();
      if (p.active && p.speed > 6) {
        this.burst(p.x, p.y, o.radius, clamp(p.speed / 130, 0.05, 0.75) * o.force * Math.min(1, dt * 34), p.vx, p.vy);
      }
      for (const s of this.surfaces) {
        if (s.kept) continue;
        const h = s.h, k = Math.min(0.45, o.settle * dt);
        for (let pass = 0; pass < 2; pass++) {
          const dir = pass ? -1 : 1;
          for (let j = 0; j < s.n - 1; j++) {
            const i = dir > 0 ? j : s.n - 2 - j, d = h[i] - h[i + 1], over = Math.abs(d) - o.repose;
            const q = (over > 0 ? over * 0.5 * k * Math.sign(d) : 0) + d * Math.min(0.25, o.soften * dt);
            h[i] -= q; h[i + 1] += q;
          }
        }
        for (let i = 0; i < s.n; i++) {
          const cap = this.cap(s, i);
          if (h[i] > cap * 0.9) h[i] = Math.max(0, h[i] - o.melt * dt * (1 + 40 * Math.max(0, h[i] - cap)));
        }
      }
      for (const q of this.grains) {
        if (q.m <= 0) continue;
        q.t += dt;
        q.vy += o.gravity * dt; q.vx += (w * 14 - q.vx) * damp(0.9, dt); q.vy *= 1 - 0.7 * dt;
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.x < 0) { q.x = 0; q.vx *= -0.3; }
        if (q.x > this.S.cols - 1) { q.x = this.S.cols - 1; q.vx *= -0.3; }
        if (q.vy > 0 && q.t > 0.08 && this.land(q.x, q.y, q.vy * dt, q.m, q.r, q.g, q.b)) q.m = 0;
        else if (q.y > this.S.rows + 4) this.settle(q);
      }
    }
    // Everything there is: piles plus what is in the air
    mass() {
      let m = 0;
      for (const s of this.surfaces) for (let i = 0; i < s.n; i++) m += s.h[i];
      for (const q of this.grains) m += q.m;
      return m;
    }
    draw(fb) {
      const o = this.o, ramp = fb.ramp(o.ramp), sh = o.shade, t = this.S.t, fl = o.front ? FRONT : 0;
      for (const s of this.surfaces) {
        for (let i = 0; i < s.n; i++) {
          const h = s.h[i];
          if (h < 0.05) continue;
          const c = s.x0 + i, top = s.y - h, r0 = Math.floor(top);
          // Light the side that faces up-left
          const slope = (i > 0 ? s.h[i - 1] : h) - (i < s.n - 1 ? s.h[i + 1] : h);
          const lit = clamp(0.86 - slope * 0.16, 0.5, 1);
          for (let r = Math.max(0, r0); r < Math.min(fb.rows, s.y); r++) {
            const d = clamp((r + 0.5 - top) / 6, 0, 1), k = r * fb.cols + c;
            const cover = clamp(r + 1 - top, 0, 1), n = Noise.hash2(c, r);
            const l = clamp(lit * (1 - 0.45 * d) + (n - 0.5) * 0.16, 0, 1);
            const R = s.r[i] * (1 + (sh[0] - 1) * d), G = s.g[i] * (1 + (sh[1] - 1) * d), B = s.b[i] * (1 + (sh[2] - 1) * d);
            if (cover < 0.95 && o.crest) {
              // The crest rises smoothly, an eighth of a row at a time
              const q = Math.round(cover * 8);
              if (q > 0) fb.ink(k, CREST[q - 1], R * lit, G * lit, B * lit, 1, o.glow, fl);
              continue;
            }
            fb.shade(k, R, G, B, l * (0.55 + 0.45 * cover), ramp, Math.min(1, cover * 1.3), o.fill, n, o.glow);
            if (fl) fb.flags[k] |= fl;
            if (n < o.sparkle && d < 0.6) {
              const tw = Math.sin(t * (1.2 + n * 160) + n * 900);
              if (tw > 0.75) fb.ink(k, SPARK, 1, 1, 1, 1, (tw - 0.6) * 3, fl);
            }
          }
        }
      }
      for (const q of this.grains) {
        if (q.m <= 0) continue;
        const c = Math.round(q.x), r = Math.round(q.y);
        if (fb.inside(c, r)) fb.ink(r * fb.cols + c, GRAINS[Math.min(4, (q.s * 4 + (q.m > 0.3 ? 1 : 0)) | 0)], q.r, q.g, q.b, 1, 0.25, FRONT);
      }
    }
  }
  const SPARK = glyph('✦'), GRAINS = Array.from('·*•°●').map(glyph);
  const CREST = Array.from('▁▂▃▄▅▆▇█').map(glyph);

  Object.assign(WOL, { Pointer, Trail, Accumulation, letter });
})(window);
