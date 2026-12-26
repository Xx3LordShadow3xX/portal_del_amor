/* ========================================
   ENGINE / RAINBOW
   A sun-shower, and what the light makes of it. A few seconds of fine golden
   drops, a bow that grows over the sky from one foot to the other, a second,
   fainter one around it with its colours the other way round, mist where they
   meet the ground. It stays for a while and is gone. Rare, and never on a rhythm.

     setup:   S.bow = new WOL.Rainbow(S, { x, y, r, floor });
     update:  S.bow.update(S.dt);
     layers:  behind everything on the ground:  S.bow.draw(fb)
              in front of it:                   S.bow.drops(fb)

   PLACE    x, y  the middle of the circle, r  the outer edge of the bow, all in
            square units (y in units too, not in rows). floor: the row where the
            ground begins, nothing of the bow is painted below it
   OPTIONS  w       how wide the colours are (0.155 of r)
            second  strength of the second bow, 0 = none (0.42)
            power   strength of the bow (1)
            colors  from the outside in, for another kind of light
            drops   how many, 0 = no shower, for a scene that has its own rain
            light   () => { x, y } in units: the sun the drops glitter in
            tone    () => 0..1, how low the sun is. Low light has less blue in it
            first   [seconds, seconds] before the first one   gap  between two
            stay    how long it stands there
   READ     .on     something of it is there      .k  how far it has grown, 0..1
            .shown  how strong it is now, 0..1    .wet  the shower, 0..1
            .tip    { x, y } in cells: where it is growing, later its crown. Keep the object
                    itself to look at or to point at, it moves
            .seen   free for the scene: 0 again with every new bow

   Everything costly about it is worked out once, when the first one is on its
   way: a list of the cells the bow covers. A frame only walks along that list.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { Noise, Color, smooth, clamp, lerp, glyph } = WOL;
  const G = s => Array.from(s).map(glyph);

  const BOW = [[0, '#ff4560'], [0.18, '#ff8a42'], [0.35, '#ffdb60'], [0.50, '#86dc8e'], [0.64, '#58b6ee'], [0.80, '#6f7df2'], [1, '#c072ea']];
  const GRAIN = G('·∙:+*∘oO'), DROP = G("·'|╱╲"), GLINT = G('✦*·');
  const RAIN = 3.2, GROW = 6.5, FADE = 11;           // seconds: rain alone, growing, going
  const between = (R, a) => a[0] + (a[1] - a[0]) * R();

  class Rainbow {
    constructor(S, o) {
      this.S = S;
      this.o = Object.assign({ w: 0.155, second: 0.42, power: 1, colors: BOW, first: [42, 88], gap: [190, 430], stay: [38, 62], drops: 560, light: () => ({ x: S.W * 0.5, y: 0 }), tone: () => 0 }, o);
      this.now = !!(S.options && S.options.now);
      this.wait = this.now ? 1.5 + 2 * S.rand() : between(S.rand, this.o.first);
      this.t = -1; this.k = 0; this.shown = 0; this.wet = 0; this.seen = 0; this.paid = false; this.list = null;
      this.tip = { x: 0, y: 0 };
      this.sky = []; this.from = 1; this.life = 0;
    }
    get on() { return this.t >= 0; }
    // Now, please. For a scene that knows a good moment
    begin() { if (!this.on) this.wait = 0; }

    update(dt) {
      const S = this.S, R = S.rand;
      if (!this.on) {
        if ((this.wait -= dt) > 0) return;
        this.t = 0; this.seen = 0; this.paid = false;
        this.from = R() < 0.5 ? 1 : -1;
        this.life = RAIN + GROW + between(R, this.o.stay);
        if (!this.list) this.lay();
        this.make();
        if (this.o.drops) S.sound('shower', { x: 0.6 });
      }
      const before = this.t, t = this.t += dt;
      if (this.o.drops) this.wet = smooth(0, 1.6, t) * smooth(RAIN + GROW * 1.15, RAIN + GROW * 0.35, t);
      this.k = clamp((t - RAIN) / GROW, 0, 1);
      this.shown = smooth(0, 2.5, t - RAIN) * smooth(this.life + FADE, this.life, t);
      const turn = Math.PI * (0.5 - this.from * (0.5 - clamp(this.k, 0.2, 0.58))), far = this.o.r * (1 - this.o.w / 2);
      this.tip.x = this.o.x - Math.cos(turn) * far; this.tip.y = (this.o.y - Math.sin(turn) * far) / S.aspect;
      if (before < RAIN && t >= RAIN) S.sound('rainbow', { x: 0.6 });
      if (this.wet > 0) this.fall(dt);
      // She has seen it when it is whole and nothing lies in front of it
      if (!this.paid && t > RAIN + GROW + 1 && t < this.life && inSight()) { this.paid = true; if (typeof GameState !== 'undefined') GameState.reward('rainbow'); }
      if (t > this.life + FADE) { this.t = -1; this.k = this.shown = this.wet = 0; this.wait = this.now ? 14 + 12 * R() : between(R, this.o.gap); }
    }

    /* ---------- The bow ---------- */

    lay() {
      const S = this.S, o = this.o, A = S.aspect, ramp = Color.ramp(o.colors), r = o.r, w = o.w * r, r2 = r * 1.235, w2 = w * 1.35, out = [];
      const rows = Math.min(S.rows, o.floor), soft = 0.16;
      // Colour and strength at a distance from the middle. The second bow is a mirror of the first
      const at = (d, c) => {
        let u = (r - d) / w, a = 0;
        if (u > -soft && u < 1 + soft) a = smooth(-soft, 0.20, u) * smooth(1 + soft, 0.72, u);
        else if (o.second && d > r) { u = (d - r2 + w2) / w2; if (u > -soft && u < 1 + soft) a = o.second * smooth(-soft, 0.35, u) * smooth(1 + soft, 0.65, u); }
        const j = ramp.index(clamp(u, 0, 1)); c[0] = ramp.lut[j]; c[1] = ramp.lut[j + 1]; c[2] = ramp.lut[j + 2]; c[3] = a;
      };
      const p = [0, 0, 0, 0], q = [0, 0, 0, 0], reach = r2 + w2 * soft + 1;
      for (let row = 0; row < rows; row++) for (let c = 0; c < S.cols; c++) {
        const dx = c + 0.5 - o.x, y0 = (row + 0.25) * A - o.y, y1 = (row + 0.75) * A - o.y, d0 = Math.hypot(dx, y0), d1 = Math.hypot(dx, y1), d = (d0 + d1) / 2;
        if (d > reach) continue;
        at(d0, p); at(d1, q);
        // Inside the bow the sky is a little brighter, between the two a little darker
        const air = d < r - w ? 0.085 * smooth(r * 0.45, r - w, d) : o.second && d > r && d < r2 - w2 ? -0.10 * smooth(r, r + 2, d) * smooth(r2 - w2, r2 - w2 - 2, d) : 0;
        if (p[3] + q[3] < 0.01 && Math.abs(air) < 0.012) continue;
        const y = (row + 0.5) * A - o.y, foot = smooth(0, 0.20 * r, o.floor * A - (row + 0.5) * A);
        out.push(row * S.cols + c, p[0], p[1], p[2], p[3], q[0], q[1], q[2], q[3], Math.atan2(-y, dx) / Math.PI, air, foot, Noise.hash2(c, row));
      }
      this.list = Float32Array.from(out);
    }

    draw(fb) {
      if (!this.on) return;
      const S = this.S, t = S.t, o = this.o;
      if (this.wet > 0.01) this.curtain(fb);
      if (this.shown > 0.003) {
        const L = this.list, tone = o.tone(), cg = 1 - 0.10 * tone, cb = 1 - 0.20 * tone, power = 0.56 * o.power * this.shown, front = this.k * 1.3 - 0.1, all = this.k >= 1;
        const { br, bg, bb, lr, lg, lb } = fb;
        // Air is never even: parts of the bow come and go
        const patch = this.patch || (this.patch = new Float32Array(65));
        for (let i = 0; i < 65; i++) patch[i] = 0.84 + 0.30 * Noise.noise2(i * 0.075, t * 0.06 + this.life);
        for (let n = 0; n < L.length; n += 13) {
          const i = L[n], along = clamp(L[n + 9], 0, 1), u = this.from > 0 ? 1 - along : along, s = along * 64, j = s | 0;
          let e = patch[j] + (patch[Math.min(64, j + 1)] - patch[j]) * (s - j);
          if (!all) e *= smooth(front, front - 0.16, u);
          if (e < 0.004) continue;
          const air = L[n + 10] * e * this.shown;
          if (air > 0) { br[i] += air; bg[i] += air * 0.86; bb[i] += air * 0.70; lr[i] += air; lg[i] += air * 0.86; lb[i] += air * 0.70; }
          else if (air < 0) { const q = 1 + air; br[i] *= q; bg[i] *= q; bb[i] *= q; lr[i] *= q; lg[i] *= q; lb[i] *= q; }
          e *= power * (0.25 + 0.75 * L[n + 11]);
          const a = L[n + 4] * e, b = L[n + 8] * e, m = 1.06;
          if (a + b < 0.01) continue;
          const r1 = L[n + 1], g1 = L[n + 2] * cg, b1 = L[n + 3] * cb, r2 = L[n + 5], g2 = L[n + 6] * cg, b2 = L[n + 7] * cb;
          br[i] += (r1 * m - br[i]) * a; bg[i] += (g1 * m - bg[i]) * a; bb[i] += (b1 * m - bb[i]) * a;
          lr[i] += (r2 * m - lr[i]) * b; lg[i] += (g2 * m - lg[i]) * b; lb[i] += (b2 * m - lb[i]) * b;
          // Characters of light, denser in the middle of a colour, with a glint that wanders
          const h = L[n + 12], c = (a + b) / 2, tw = Math.sin(t * (0.5 + h) + h * 90), l = 1.12 + 0.20 * tw;
          fb.ink(i, GRAIN[clamp((c * 11 + h * 2.4) | 0, 0, 7)], (r1 + r2) / 2 * l + 0.06, (g1 + g2) / 2 * l + 0.06, (b1 + b2) / 2 * l + 0.06, Math.min(1, 0.25 + c * 1.5), c * (0.55 + 0.35 * tw));
        }
        this.mist(fb);
      }
      this.rain(fb, 0);
    }

    // The shower from afar: slanting curtains of light, thinner and denser as they drift past
    curtain(fb) {
      const S = this.S, { cols } = S, rows = Math.min(S.rows, this.o.floor), t = S.t, lean = 0.45, n = cols + Math.ceil(rows * lean) + 1, v = this.folds || (this.folds = new Float32Array(n)), tone = this.o.tone(), g = lerp(0.76, 0.60, tone), b = lerp(0.42, 0.30, tone);
      for (let i = 0; i < n; i++) v[i] = this.wet * 0.21 * Math.max(0, 0.45 + 0.75 * Noise.noise2(i * 0.028 - t * 0.12, t * 0.10 + this.life) + 0.35 * Noise.noise2(i * 0.17 - t * 0.5, t * 0.3));
      for (let r = 0; r < rows; r++) {
        const deep = smooth(0, 0.5, (r + 1) / rows);
        for (let c = 0, i = r * cols, j = Math.round((rows - r) * lean); c < cols; c++, i++) { const a = v[n - 1 - c - j] * deep; if (a > 0.006) fb.light(i, 1, g, b, a); }
      }
    }

    // Where the light touches the ground: low, slow, golden
    mist(fb) {
      const S = this.S, o = this.o, A = S.aspect, t = S.t, base = o.floor * A, down = Math.sqrt(Math.max(0, o.r * o.r - (base - o.y) * (base - o.y))), tone = o.tone(), g = lerp(0.86, 0.74, tone), b = lerp(0.66, 0.50, tone);
      for (const side of [-1, 1]) {
        const x = o.x + side * (down - o.w * o.r * 0.5), wide = o.r * 0.30, high = o.r * 0.20;
        if (x < -wide || x > S.W + wide) continue;
        const born = smooth(0, 0.18, side === -this.from ? this.k : this.k - 0.82) * this.shown;
        if (born < 0.01) continue;
        for (let r = Math.max(0, Math.floor((base - high) / A)), r1 = Math.min(fb.rows - 1, Math.floor((base + high * 0.35) / A)); r <= r1; r++) for (let c = Math.max(0, Math.floor(x - wide)); c <= Math.min(S.cols - 1, x + wide); c++) {
          const u = (c + 0.5 - x) / wide, y = (r + 0.5) * A - base, v = y / (y < 0 ? high : high * 0.35), d = 1 - u * u - v * v;
          if (d <= 0) continue;
          const a = d * born * (0.72 + 0.40 * Noise.noise3(c * 0.05 - t * 0.10, r * 0.16, t * 0.07 + side));
          if (a > 0.01) fb.halves(r * fb.cols + c, 1, g, b, a, 1, g, b, a);
        }
      }
    }

    /* ---------- The shower ----------
       Too fine and too slow for rain: drops so small that one sees them only
       while the light goes through them. */

    make() {
      const S = this.S, R = S.rand, n = Math.round(this.o.drops * clamp(S.cols * S.rows / 23100, 0.3, 1.4));
      this.sky = Array.from({ length: n }, () => this.drop({}, R() * 1.2 - 0.3));
    }
    drop(p, y) {
      const S = this.S, R = S.rand;
      p.near = R() < 0.45 ? R() : 0; p.x = (R() * 1.3 - 0.15) * S.cols; p.v = (p.near ? 30 + 14 * p.near : 17 + 7 * R()) * (S.rows / 84);
      p.y = y * S.rows; p.h = R(); p.end = p.near ? S.rows : this.o.floor + R() * (S.rows - this.o.floor) * 0.35;
      return p;
    }
    fall(dt) {
      const S = this.S;
      for (const p of this.sky) {
        p.x += (S.wind.at(p.x, p.y) * 13 - 3) * dt * (p.near ? 1.3 : 0.8); p.y += p.v * dt;
        if (p.y > p.end) this.drop(p, -0.02 - S.rand() * 0.12);
      }
    }
    rain(fb, near) {
      if (this.wet < 0.01) return;
      const S = this.S, A = S.aspect, t = S.t, sun = this.o.light(), tone = this.o.tone(), n = this.sky.length;
      for (let k = 0; k < n; k++) {
        const p = this.sky[k];
        if (!p.near === !!near || k / n > this.wet * 1.1) continue;
        const c = Math.floor(p.x), r = Math.floor(p.y);
        if (!fb.inside(c, r)) continue;
        const dx = p.x - sun.x, dy = p.y * A - sun.y, close = Math.exp(-(dx * dx + dy * dy) / (5200 * (S.W / 275 + 0.2)));
        // Every drop flashes at its own places on the way down
        const spin = 0.5 + 0.5 * Math.sin(p.y * (0.55 + p.h * 0.5) + p.h * 60), flash = spin * spin * spin, i = r * fb.cols + c;
        const a = this.wet * (0.45 + 0.35 * close + 0.6 * flash) * (near ? 1 : 0.85), g = lerp(0.88, 0.76, tone), b = lerp(0.60, 0.42, tone) + 0.3 * flash;
        const lit = flash > 0.72 && p.h > 0.45;
        fb.ink(i, lit ? GLINT[p.near > 0.5 ? 0 : p.near ? 1 : 2] : p.near ? DROP[2] : DROP[1], 1.05, g + 0.12 * flash, b, a, (0.25 + 1.1 * flash + 0.4 * close) * this.wet);
        // A thread of light behind the near ones
        if (p.near && r > 0) fb.ink(i - fb.cols, DROP[p.near > 0.6 ? 2 : 1], 1, g, b * 0.9, a * 0.5, 0.2 * flash);
        if (lit && p.near) for (let u = -1; u <= 1; u++) if (fb.inside(c + u, r)) fb.light(i + u, 1, 0.78, 0.42, (u ? 0.10 : 0.20) * flash * this.wet);
      }
    }
    drops(fb) { if (this.on) this.rain(fb, 1); }
  }

  // The shop, the wardrobe or the game in front of the sky: then nobody has seen it
  function inSight() {
    if (typeof Shell === 'undefined') return true;
    return Shell.value('panel') < 0.1 && (!Shell.holder() || Shell.holder() === 'photo');
  }

  /* ---------- How it sounds: a breath of drops, then a few slow notes upwards ---------- */

  if (typeof AmbientSound !== 'undefined') {
    const { EVENTS, LOUD, APART, tone } = AmbientSound, any = (a, b) => a + (b - a) * Math.random();
    const note = (bed, at, n, x, g) => {
      const P = bed.voice({ x: clamp(x, 0, 1), g, wet: 1.3 });
      for (const [m, v, long] of [[1, 1, 3.4], [2, 0.22, 2], [3, 0.06, 1]]) {
        const q = P.gain(0, P.out);
        q.gain.setValueAtTime(0, at); q.gain.linearRampToValueAtTime(v, at + 0.05); q.gain.setTargetAtTime(0, at + 0.05, long / 4);
        P.osc('sine', tone(n) * m, q, at);
      }
      P.until(at + 4.4);
    };
    EVENTS.shower = (bed, at, x) => {
      const P = bed.voice({ x, g: 0.035, wet: 0.6 }), q = P.gain(0, P.out), f = P.filter('bandpass', 5200, 0.5, q);
      q.gain.setValueAtTime(0, at); q.gain.linearRampToValueAtTime(1, at + 2.2); q.gain.linearRampToValueAtTime(0.7, at + 5); q.gain.linearRampToValueAtTime(0, at + 9);
      P.noise(f, at); P.until(at + 9.1);
      for (let i = 0; i < 9; i++) bed.sample('plip', at + any(0.8, 7), { x: any(0.1, 0.9), g: 0.012, speed: any(1.1, 1.7), wet: 0.9 });
    };
    EVENTS.rainbow = (bed, at, x) => { let t = at + 0.2; [5, 7, 8, 10, 12, 13, 15].forEach((n, i) => { note(bed, t, n, x + (i - 3) * 0.1, 0.020 - 0.001 * i); t += any(0.62, 0.9); }); };
    LOUD.shower = 1.4; LOUD.rainbow = 2; APART.shower = 20; APART.rainbow = 20;
  }

  WOL.Rainbow = Rainbow;
})(window);
