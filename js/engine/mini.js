/* ========================================
   ENGINE / MINI
   A small picture in the same characters as the big stage, on a canvas of
   its own that lives in the page: an item in the shop, somebody in the
   mirror. It scrolls and clips like any other element.

     const m = new WOL.Mini(canvas, { cols: 24, rows: 13 });
     m.fb                 a FrameBuffer, draw into it with everything the engine has
     m.S                  enough of a scene for WOL.placeCouple(m.S, ...), Painter, SubBuffer...
     m.clear(); ...draw...; m.show();
     atlas: new WOL.GlyphAtlas(cw, ch)    smaller or larger characters than the stage has
     m.step(dt)           moves m.S.t along, for things that live

   Cells nobody paints stay transparent. The canvas gets its size in CSS
   pixels from cols and rows; `size` scales it (1 = like the stage).
   Nothing in here runs by itself.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { FrameBuffer, SubBuffer, Painter, Noise } = WOL;

  // The shapes of the characters as plain numbers, once per character set
  const masks = new WeakMap();
  function mask(atlas) {
    let m = masks.get(atlas);
    if (!m) {
      const w = atlas.cw * 16, h = atlas.ch * 16, px = atlas.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
      m = new Float32Array(w * h);
      for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] / 255;
      masks.set(atlas, m);
    }
    return m;
  }

  class Mini {
    constructor(canvas, o) {
      const R = Weather.renderer, atlas = o.atlas || R.atlas;
      this.canvas = canvas; this.cols = o.cols; this.rows = o.rows; this.atlas = atlas;
      this.fb = new FrameBuffer(o.cols, o.rows, atlas);
      canvas.width = o.cols * atlas.cw; canvas.height = o.rows * atlas.ch;
      const k = (o.size || 1) / R.dpr;
      canvas.style.width = canvas.width * k + 'px'; canvas.style.height = canvas.height * k + 'px';
      this.ctx = canvas.getContext('2d');
      this.img = this.ctx.createImageData(canvas.width, canvas.height);
      const rand = Noise.rng((o.seed || 5) >>> 0), aspect = atlas.ch / atlas.cw;
      this.S = {
        id: null, cols: o.cols, rows: o.rows, aspect, atlas, W: o.cols, H: o.rows * aspect, t: 0, dt: 0, rand, noise: Noise,
        wind: { x: 0, at: () => 0, gust() {} }, music: { playing: false, level: 0, bass: 0 }, pointer: { x: -99, y: -99, vx: 0, vy: 0, speed: 0, active: false, idle: 99, clicks: [], disturb: () => 0 },
        layout: { card: null, focus: { x: o.cols / 2, y: o.rows / 2 }, wide: true, stage: { x0: 0, y0: 0, x1: o.cols, y1: o.rows } }, options: {}, mood: { night: 0 }, shake: [0, 0],
        hour: () => 12, sound() {}, note() {}, hasNote: () => false,
        sub: new SubBuffer(o.cols, o.rows, atlas),
        painter: (c, r) => new Painter(c, r, atlas), paint: (c, r, draw, p) => new Painter(c, r, atlas).paint(draw, p)
      };
    }
    step(dt) { this.S.dt = dt; this.S.t += dt; return this; }
    clear() { this.fb.clear(); return this; }
    show() {
      const { fb, atlas, cols, rows, img } = this, D = img.data, M = mask(atlas), cw = atlas.cw, ch = atlas.ch, half = ch >> 1, line = cw * 16, W = cols * cw;
      for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
        const g = fb.gl[i], ia = g ? fb.ia[i] : 0, gx = (g & 15) * cw, gy = (g >> 4) * ch;
        const ir = fb.ir[i] * 255, ig = fb.ig[i] * 255, ib = fb.ib[i] * 255;
        for (let y = 0; y < ch; y++) {
          const low = y >= half, a0 = low ? fb.lov[i] : fb.cov[i], br = (low ? fb.lr[i] : fb.br[i]) * 255, bg = (low ? fb.lg[i] : fb.bg[i]) * 255, bb = (low ? fb.lb[i] : fb.bb[i]) * 255;
          let k = ((r * ch + y) * W + c * cw) * 4, m = (gy + y) * line + gx;
          for (let x = 0; x < cw; x++, k += 4, m++) {
            const q = ia * M[m], a = q + a0 * (1 - q);
            if (a <= 0.004) { D[k + 3] = 0; continue; }
            const e = q / a;
            D[k] = br + (ir - br) * e; D[k + 1] = bg + (ig - bg) * e; D[k + 2] = bb + (ib - bb) * e; D[k + 3] = a * 255;
          }
        }
      }
      this.ctx.putImageData(img, 0, 0);
      return this;
    }
  }
  WOL.Mini = Mini;
})(window);
