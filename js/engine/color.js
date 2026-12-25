/* ========================================
   ENGINE / COLOR
   Colours are arrays of three numbers, 0..1. Ramps are baked to a
   lookup table, so sampling one per cell per frame costs almost nothing.
   ======================================== */

(function (root) {
  const WOL = root.WOL = root.WOL || {};
  const SIZE = 256;

  function hex(h) {
    if (Array.isArray(h)) return h;
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  // h in turns (0..1), s and l 0..1
  function hsl(h, s, l) {
    h = ((h % 1) + 1) % 1;
    const a = s * Math.min(l, 1 - l);
    const f = n => {
      const k = (n + h * 12) % 12;
      return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    return [f(0), f(8), f(4)];
  }

  /* A gradient across N stops.
       const sky = Color.ramp(['#1a0a2e', '#a0522d', '#ffc17a']);
       const sky = Color.ramp([[0, '#000000'], [0.7, '#ff0066'], [1, '#ffffff']]);
     Hot loops: const k = sky.index(v); r = sky.lut[k]; g = sky.lut[k+1]; b = sky.lut[k+2]; */
  class Ramp {
    constructor(stops) {
      const list = stops.map((s, i) =>
        Array.isArray(s) && s.length === 2
          ? { at: s[0], c: hex(s[1]) }
          : { at: stops.length === 1 ? 0 : i / (stops.length - 1), c: hex(s) });
      this.lut = new Float32Array(SIZE * 3);
      let j = 0;
      for (let i = 0; i < SIZE; i++) {
        const v = i / (SIZE - 1);
        while (j < list.length - 2 && v > list[j + 1].at) j++;
        const a = list[j], b = list[Math.min(j + 1, list.length - 1)];
        let t = b.at === a.at ? 0 : (v - a.at) / (b.at - a.at);
        t = Math.max(0, Math.min(1, t));
        const c = mix(a.c, b.c, t);
        this.lut.set(c, i * 3);
      }
    }
    index(v) {
      return (v <= 0 ? 0 : v >= 1 ? SIZE - 1 : (v * (SIZE - 1) + 0.5) | 0) * 3;
    }
    at(v, out) {
      const k = this.index(v);
      out = out || [0, 0, 0];
      out[0] = this.lut[k]; out[1] = this.lut[k + 1]; out[2] = this.lut[k + 2];
      return out;
    }
  }

  /* The "sky palette" pattern: whole gradients that change over time.
       const sky = Color.timeline([dayRamp, sunsetRamp, nightRamp]);
       sky.at(progress 0..1, v 0..1 down the sky, out) */
  class Timeline {
    constructor(ramps, loop) {
      this.ramps = ramps;
      this.loop = !!loop;
      this.now = new Float32Array(SIZE * 3);
      this.last = -1;
    }
    // Blend once per frame, then sample .now like a ramp's lut
    set(p) {
      if (Math.abs(p - this.last) < 0.0004) return this;
      this.last = p;
      const n = this.ramps.length;
      const span = this.loop ? n : n - 1;
      const x = this.loop ? (((p % 1) + 1) % 1) * span : Math.max(0, Math.min(1, p)) * span;
      const i = Math.min(Math.floor(x), span - (this.loop ? 0 : 1));
      const f = x - i;
      const t = f * f * (3 - 2 * f);
      const a = this.ramps[i % n].lut, b = this.ramps[(i + 1) % n].lut;
      for (let k = 0; k < a.length; k++) this.now[k] = a[k] + (b[k] - a[k]) * t;
      return this;
    }
    index(v) {
      return (v <= 0 ? 0 : v >= 1 ? SIZE - 1 : (v * (SIZE - 1) + 0.5) | 0) * 3;
    }
  }

  WOL.Color = {
    hex, mix, hsl,
    ramp: stops => new Ramp(stops),
    timeline: (ramps, loop) => new Timeline(ramps, loop),
    palettes: {
      hearts: ['#ff0066', '#ff1a75', '#ff3385', '#ff4d94', '#ff66a3', '#ff80b3',
               '#e6005c', '#cc0052', '#ff007f', '#ff1f8f', '#ff4da6', '#d946a6'].map(hex),
      snow:   ['#ffffff', '#f0f8ff', '#e6f2ff', '#f5f5ff', '#e8e8ff', '#dce9ff'].map(hex),
      roses:  ['#dc143c', '#c71585', '#ff1493', '#ff69b4', '#ffb6c1', '#fff0f4', '#8b0000', '#b22222'].map(hex),
      sakura: ['#ffd9e6', '#ffc2d6', '#ffeaf1', '#ffb0cb', '#ffffff', '#f9a8c4'].map(hex),
      stars:  ['#ffffff', '#cfe0ff', '#ffe9c9', '#ffd1dc', '#b9ccff', '#e9d5ff'].map(hex),
      gold:   ['#fff4d6', '#ffe08a', '#ffc857', '#ffab4a', '#ffd9a0', '#ff9b6a'].map(hex)
    }
  };
})(window);
