/* ========================================
   ENGINE / NOISE
   Seeded simplex noise (2D and 3D), fractal sums and cheap hashes.
   Everything here is pure: same input, same output, no timers, no DOM.
   ======================================== */

(function (root) {
  const WOL = root.WOL = root.WOL || {};

  // Small, fast seeded random generator (mulberry32)
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Integer hashes in [0, 1). Stable per cell, so textures do not shimmer.
  function hash1(n) {
    n = Math.imul(n ^ (n >>> 15), 0x2C1B3C6D);
    n = Math.imul(n ^ (n >>> 12), 0x297A2D39);
    return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
  }
  function hash2(x, y) {
    return hash1(Math.imul(x | 0, 0x1F1F1F1F) ^ Math.imul((y | 0) + 0x9E37, 0x5F356495));
  }

  const F2 = 0.5 * (Math.sqrt(3) - 1);
  const G2 = (3 - Math.sqrt(3)) / 6;
  const G3 = 1 / 6;
  const GX = new Float32Array([1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0]);
  const GY = new Float32Array([1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1]);
  const GZ = new Float32Array([0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1]);

  function create(seed) {
    const random = rng(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const k = p[i]; p[i] = p[j]; p[j] = k;
    }
    const perm = new Uint8Array(512);
    const perm12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      perm[i] = p[i & 255];
      perm12[i] = perm[i] % 12;
    }

    // 2D simplex, about -1..1
    function noise2(x, y) {
      const s = (x + y) * F2;
      const i = Math.floor(x + s), j = Math.floor(y + s);
      const t = (i + j) * G2;
      const x0 = x - (i - t), y0 = y - (j - t);
      const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
      const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      const ii = i & 255, jj = j & 255;
      let n = 0;
      let k = 0.5 - x0 * x0 - y0 * y0;
      if (k > 0) { const g = perm12[ii + perm[jj]]; k *= k; n += k * k * (GX[g] * x0 + GY[g] * y0); }
      k = 0.5 - x1 * x1 - y1 * y1;
      if (k > 0) { const g = perm12[ii + i1 + perm[jj + j1]]; k *= k; n += k * k * (GX[g] * x1 + GY[g] * y1); }
      k = 0.5 - x2 * x2 - y2 * y2;
      if (k > 0) { const g = perm12[ii + 1 + perm[jj + 1]]; k *= k; n += k * k * (GX[g] * x2 + GY[g] * y2); }
      return 70 * n;
    }

    // 3D simplex, about -1..1. Use z as time for shapes that evolve in place.
    function noise3(x, y, z) {
      const s = (x + y + z) / 3;
      const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
      const t = (i + j + k) * G3;
      const x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t);
      let i1, j1, k1, i2, j2, k2;
      if (x0 >= y0) {
        if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
        else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
      } else {
        if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
        else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
        else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      }
      const ii = i & 255, jj = j & 255, kk = k & 255;
      let n = 0;
      let q = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
      if (q > 0) { const g = perm12[ii + perm[jj + perm[kk]]]; q *= q; n += q * q * (GX[g] * x0 + GY[g] * y0 + GZ[g] * z0); }
      let xa = x0 - i1 + G3, ya = y0 - j1 + G3, za = z0 - k1 + G3;
      q = 0.6 - xa * xa - ya * ya - za * za;
      if (q > 0) { const g = perm12[ii + i1 + perm[jj + j1 + perm[kk + k1]]]; q *= q; n += q * q * (GX[g] * xa + GY[g] * ya + GZ[g] * za); }
      xa = x0 - i2 + 2 * G3; ya = y0 - j2 + 2 * G3; za = z0 - k2 + 2 * G3;
      q = 0.6 - xa * xa - ya * ya - za * za;
      if (q > 0) { const g = perm12[ii + i2 + perm[jj + j2 + perm[kk + k2]]]; q *= q; n += q * q * (GX[g] * xa + GY[g] * ya + GZ[g] * za); }
      xa = x0 - 0.5; ya = y0 - 0.5; za = z0 - 0.5;
      q = 0.6 - xa * xa - ya * ya - za * za;
      if (q > 0) { const g = perm12[ii + 1 + perm[jj + 1 + perm[kk + 1]]]; q *= q; n += q * q * (GX[g] * xa + GY[g] * ya + GZ[g] * za); }
      return 32 * n;
    }

    // Fractal sums, normalised to about -1..1
    function fbm2(x, y, octaves, lacunarity, gain) {
      octaves = octaves || 4; lacunarity = lacunarity || 2; gain = gain || 0.5;
      let sum = 0, amp = 1, total = 0;
      for (let o = 0; o < octaves; o++) {
        sum += amp * noise2(x, y); total += amp;
        x = x * lacunarity + 17.3; y = y * lacunarity - 9.1; amp *= gain;
      }
      return sum / total;
    }
    function fbm3(x, y, z, octaves, lacunarity, gain) {
      octaves = octaves || 3; lacunarity = lacunarity || 2; gain = gain || 0.5;
      let sum = 0, amp = 1, total = 0;
      for (let o = 0; o < octaves; o++) {
        sum += amp * noise3(x, y, z); total += amp;
        x = x * lacunarity + 17.3; y = y * lacunarity - 9.1; z *= 1.3; amp *= gain;
      }
      return sum / total;
    }
    // Sharp crests, 0..1. Good for mountains, rock strata and lightning.
    function ridged2(x, y, octaves, lacunarity, gain) {
      octaves = octaves || 5; lacunarity = lacunarity || 2; gain = gain || 0.5;
      let sum = 0, amp = 1, total = 0, prev = 1;
      for (let o = 0; o < octaves; o++) {
        let n = 1 - Math.abs(noise2(x, y));
        n *= n;
        sum += amp * n * prev; total += amp; prev = n;
        x = x * lacunarity + 31.7; y = y * lacunarity + 11.9; amp *= gain;
      }
      return sum / total;
    }

    return { noise2, noise3, fbm2, fbm3, ridged2 };
  }

  WOL.Noise = Object.assign(create(20241224), { create, rng, hash1, hash2 });

  /* A smooth value per cell, computed on a coarse grid and interpolated.
     Clouds, mist and light do not need noise in every cell; this makes them
     about ten times cheaper.
       const f = new WOL.Field(S.cols, S.rows, 4, 2);
       f.update((c, r) => Noise.fbm3(c * .02, r * .05, t * .05, 3));
       ... f.at(c, r) */
  WOL.Field = class Field {
    constructor(cols, rows, stepC, stepR) {
      this.sc = stepC || 4; this.sr = stepR || 2;
      this.w = Math.ceil(cols / this.sc) + 2; this.h = Math.ceil(rows / this.sr) + 2;
      this.v = new Float32Array(this.w * this.h);
    }
    update(fn) {
      for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) this.v[i] = fn(x * this.sc, y * this.sr);
      return this;
    }
    at(c, r) {
      const x = c / this.sc, y = r / this.sr, i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * this.w + i, d = this.v;
      const a = d[k] + (d[k + 1] - d[k]) * u, b = d[k + this.w] + (d[k + this.w + 1] - d[k + this.w]) * u;
      return a + (b - a) * v;
    }
  };

  WOL.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  WOL.lerp = (a, b, t) => a + (b - a) * t;
  WOL.smooth = (a, b, x) => {
    const t = WOL.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  // Frame-rate independent easing factor: rate is "fraction left per second"
  WOL.damp = (rate, dt) => 1 - Math.exp(-rate * dt);
})(window);
