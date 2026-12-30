/* ========================================
   ENGINE / PHYSICS
   Wind and depth-layered particles.

   Nothing in here uses timers. Gusts and spawns count down on the scene
   clock, so when a scene is dropped, all of its motion goes with it.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { Noise, damp } = WOL;

  const between = (rand, r) => r[0] + (r[1] - r[0]) * rand();

  /* Wind: the target jumps, the current value glides towards it.
     lerp is the share of the gap closed per frame at 60fps (rain 0.05,
     snow 0.03), converted so it feels the same at any frame rate. */
  const WIND = {
    rain:  { strength: [0.2, 1.5], hold: [2, 4],   pause: [1, 4], lerp: 0.05, first: 2 },
    snow:  { strength: [0.1, 0.8], hold: [3, 6],   pause: [1, 4], lerp: 0.03, first: 3 },
    petal: { strength: [0.1, 0.6], hold: [2.5, 5], pause: [2, 5], lerp: 0.04, first: 3 },
    calm:  { strength: [0.05, 0.3], hold: [3, 7],  pause: [3, 8], lerp: 0.02, first: 2 }
  };

  class Wind {
    constructor(o, rand) {
      this.o = Object.assign({}, WIND.petal, typeof o === 'string' ? WIND[o] : o);
      this.rand = rand || Math.random;
      this.x = 0; this.target = 0; this.t = 0;
      this.next = this.o.first; this.left = 0;
    }
    update(dt) {
      this.t += dt;
      if (this.left > 0) {
        this.left -= dt;
        if (this.left <= 0) { this.target = 0; this.next = between(this.rand, this.o.pause); }
      } else {
        this.next -= dt;
        if (this.next <= 0) this.gust();
      }
      this.x += (this.target - this.x) * damp(-Math.log(1 - this.o.lerp) * 60, dt);
    }
    // Positive blows right. Call with no arguments for a random gust.
    gust(strength, seconds) {
      this.target = strength === undefined
        ? between(this.rand, this.o.strength) * (this.rand() > 0.5 ? 1 : -1) : strength;
      this.left = seconds || between(this.rand, this.o.hold);
    }
    // Local wind: the gust plus slow turbulence that differs across the screen
    at(x, y) { return this.x + Noise.noise3(x * 0.018, y * 0.03, this.t * 0.22) * 0.22; }
  }

  /* Depth layers shared by every falling thing. Themes override the ranges.
     Speeds are rows per second, sizes are free-form (each theme reads them). */
  const DEPTH = {
    far:   { weight: 0.35, speed: [4, 7],   size: [0.4, 0.7], alpha: [0.25, 0.45], wind: 0.45 },
    mid:   { weight: 0.35, speed: [8, 12],  size: [0.8, 1.2], alpha: [0.5, 0.75],  wind: 0.8 },
    close: { weight: 0.30, speed: [13, 20], size: [1.4, 2.2], alpha: [0.85, 1],    wind: 1.2 }
  };
  const LAYERS = ['far', 'mid', 'close'];

  /* A fixed pool of particles.
       new Particles({
         max: 300, rate: 40,                     // rate = spawns per second
         depth: { close: { speed: [10, 14] } },  // merged over DEPTH
         spawn(p, S) {},   // set colour, spin... x, y, vy, size, alpha are ready
         step(p, S) {},    // add forces to p.vx, p.vy. Return false to remove.
         draw(fb, p, S) {}
       })
     Every particle has: x y (cells) vx vy (cells/s, as large as those of the
     weathers: S.fine cells stand in one of those) layer ('far'...) depth (0,1,2)
     size alpha wind age life rot spin phase seed and a, b, c, d for your own use. */
  class Particles {
    constructor(o, S) {
      this.o = o; this.S = S; this.rand = S.rand;
      this.rate = o.rate || 0; this.debt = 0;
      this.depth = {};
      let sum = 0;
      for (const k of LAYERS) {
        this.depth[k] = Object.assign({}, DEPTH[k], o.depth && o.depth[k]);
        sum += this.depth[k].weight; this.depth[k].until = sum;
      }
      this.total = sum;
      this.pool = Array.from({ length: o.max || 200 }, () => ({ on: false }));
      this.live = 0;
    }
    spawn(init) {
      const p = this.pool.find(q => !q.on);
      if (!p) return null;
      const R = this.rand, S = this.S, w = R() * this.total;
      const layer = init && init.layer || LAYERS.find(k => w < this.depth[k].until) || 'close';
      const d = this.depth[layer];
      p.on = true; p.layer = layer; p.depth = LAYERS.indexOf(layer);
      p.x = (R() * 1.3 - 0.15) * S.cols; p.y = -2 - R() * 4;
      p.vx = 0; p.vy = between(R, d.speed);
      p.size = between(R, d.size); p.alpha = between(R, d.alpha); p.wind = d.wind;
      p.age = 0; p.life = Infinity; p.rot = R() * Math.PI * 2; p.spin = (R() - 0.5) * 2;
      p.phase = R() * Math.PI * 2; p.seed = R(); p.a = p.b = p.c = p.d = 0; p.color = null;
      if (this.o.spawn) this.o.spawn(p, S);
      if (init) Object.assign(p, init);
      return p;
    }
    // Start with a full sky instead of waiting for the first ones to fall
    fill(n) {
      for (let i = 0; i < n; i++) { const p = this.spawn(); if (p) p.y = this.rand() * this.S.rows; }
      return this;
    }
    update(dt) {
      const S = this.S, o = this.o, F = S.fine || 1;
      this.debt = Math.min(this.debt + this.rate * dt, 40);
      while (this.debt >= 1) { this.debt--; this.spawn(); }
      this.live = 0;
      for (const p of this.pool) {
        if (!p.on) continue;
        p.age += dt;
        if (o.step && o.step(p, S, dt) === false) { p.on = false; continue; }
        p.x += p.vx * dt * F; p.y += p.vy * dt * F; p.rot += p.spin * dt;
        if (p.age > p.life || p.y > S.rows + 6 || p.y < -30 || p.x < -S.cols * 0.3 || p.x > S.cols * 1.3) { p.on = false; continue; }
        this.live++;
      }
    }
    // layers: optional list, so far particles can go behind the scenery
    draw(fb, layers) {
      for (const p of this.pool) if (p.on && (!layers || layers.includes(p.layer))) this.o.draw(fb, p, this.S);
    }
  }

  /* Something that crosses the whole screen now and then: birds, a sleigh, a
     balloon. It always begins and ends completely outside, whatever its size,
     and never keeps a rhythm.
       S.birds = new Crossing({
         w: 40,                  // full width of everything that flies, in cells
         gap: [60, 120],         // seconds of empty sky in between
         first: [4, 12],         // seconds before the first one
         speed: [9, 13],         // cells per second
         y: [0.12, 0.3],         // height of the path, as a share of the rows
         climb: 0.05, bob: 0.6   // how far the path wanders (share), small waves (rows)
       }, S)
       update: S.birds.update(S.dt)
       draw:   if (S.birds.on) ... at S.birds.x, S.birds.y (centre), S.birds.dir (1 right, -1 left)
     k runs 0..1 along the way. ?now in the address brings the first one at once. */
  class Crossing {
    constructor(o, S) {
      this.o = Object.assign({ w: 20, margin: 4, gap: [40, 90], first: [6, 20], speed: [8, 12], y: [0.1, 0.3], climb: 0.04, bob: 0.5 }, o);
      this.S = S; this.on = false; this.x = this.y = -999; this.k = 0; this.dir = 1; this.trips = 0;
      this.wait = S.options && S.options.now ? 0.5 : between(S.rand, this.o.first);
    }
    start(dir) {
      const { o, S } = this, R = S.rand;
      this.dir = dir || (R() < 0.5 ? 1 : -1);
      this.reach = o.w / 2 + o.margin;
      this.speed = between(R, o.speed); this.y0 = between(R, o.y); this.rise = (R() - 0.5) * 2 * o.climb; this.seed = R() * 100;
      this.x = this.dir > 0 ? -this.reach : S.cols + this.reach;
      this.on = true; this.k = 0; this.trips++;
      this.path(0);
    }
    path() {
      const { o, S } = this;
      this.k = (this.dir > 0 ? this.x + this.reach : S.cols + this.reach - this.x) / (S.cols + this.reach * 2);
      this.y = (this.y0 + this.rise * (this.k * 2 - 1) + o.climb * Noise.noise2(this.k * 2.2, this.seed)) * S.rows + o.bob * Noise.noise2(S.t * 0.5, this.seed + 9);
    }
    // push: extra speed from the wind, cells per second
    update(dt, push) {
      if (!this.on) { this.wait -= dt; if (this.wait <= 0) this.start(); return; }
      this.x += (this.dir * this.speed + (push || 0)) * dt;
      this.path();
      if (this.k >= 1) { this.on = false; this.x = -999; this.wait = between(this.S.rand, this.o.gap); }
    }
  }

  Object.assign(WOL, { Wind, WIND, Particles, DEPTH, Crossing, between });
})(window);
