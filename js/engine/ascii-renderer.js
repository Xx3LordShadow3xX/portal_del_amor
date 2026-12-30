/* ========================================
   ENGINE / ASCII RENDERER

   FrameBuffer   a grid of character cells. Each cell has a glyph, an ink
                 colour, a background colour for its upper and its lower
                 half, a glow amount and two flags.
   Glyphs        the character set, measured so that brightness maps to the
                 real ink coverage of each character.
   AsciiRenderer puts a FrameBuffer on a <canvas>.

   Scenes draw into the FrameBuffer on the CPU. The GPU does the rest in one
   pass: glyphs, glow, frosted glass, vignette. If WebGL2 is missing, a plain
   2D canvas path draws the same buffer more simply.
   ======================================== */

(function (root) {
  const WOL = root.WOL = root.WOL || {};
  const { clamp } = WOL;

  /* ---------- Glyph set (max 255, index 0 is empty) ---------- */

  const ASCII = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).join('');
  const EXTRA = '·•∙°○●◦◌◯◎' + '░▒▓█▄▀▌▐▁▂▃▅▆▇' + '─│╱╲╳┼═║╭╮╰╯' +
                '✻✼✽❄❅❆✦✧✶✴★☆⋆' + '♥♡♦◆◇♪♫' + '≈∿≋∽' + '❀✿❁' + '◜◝◞◟▲△▼▽∘∴∵⁘⁙' + 'ÁÉÍÓÚÑÜ¡¿' + '▘▝▖▗▚▞▛▜▙▟';
  const CHARS = ' ' + ASCII + EXTRA;
  const INDEX = new Map(Array.from(CHARS).map((c, i) => [c, i]));
  const glyph = ch => INDEX.get(ch) || 0;

  // Characters used to match local shape (edges, corners, fills)
  const SHAPE_SET = " .,'`-_:;~^\"|/\\()<>[]{}!+*=?ivlcrsxzoeaunTYLJFPVXCOQDUHKNAEZ02345689#%&$@MW";

  // Named density ramps, sparse to dense. Order is refined by measured coverage.
  const RAMPS = {
    standard: " .'`,:;-~+=*!?ivcxzoeasnuXYZOQ0dbkhH#8&%B@$MW",
    soft:     " .·:∙∘°◦•○◌●",
    rock:     " .,:;-=+/\\xX%#$8@M",
    foliage:  " .',:;*%&vYyw#8@W",
    water:    " .-~_=≈∽∿≋%#",
    cloud:    " .·:°+*coO0&@",
    snow:     " .·'*+°oO0&8%@#",
    petal:    " .:;-+oescCOQ0&%8@",
    bark:     " .:;|!/\\(){}[]IH#N",
    code:     " .:1732459068",
    spark:    " .·'+*✦✶✴★",
    block:    " .·░▒▓█",
    stipple:  " .·∙•●"
  };

  const LEVELS = 64, VARIANTS = 4;

  class GlyphAtlas {
    constructor(cw, ch) {
      this.cw = cw; this.ch = ch;
      const canvas = document.createElement('canvas');
      canvas.width = cw * 16; canvas.height = ch * 16;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      this.canvas = canvas;
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const mono = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, "DejaVu Sans Mono", "Courier New", monospace';
      // Pick the size whose advance fills the cell
      ctx.font = `600 100px ${mono}`;
      const advance = ctx.measureText('M').width / 100;
      const size = Math.min(cw / advance * 1.12, ch * 0.98);
      const chars = Array.from(CHARS);
      const asciiCount = 1 + ASCII.length;
      chars.forEach((c, i) => {
        if (i === 0) return;
        const x = (i % 16) * cw, y = (i >> 4) * ch;
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
        if (!this.drawBlock(ctx, c, x, y, cw, ch)) {
          if (i < asciiCount || 'ÁÉÍÓÚÑ'.includes(c)) {
            // Letters with something on top are a little lower, so that it fits into the cell
            const low = i < asciiCount ? 1 : 0.84;
            ctx.font = `600 ${size}px ${mono}`; ctx.translate(x + cw / 2, y + ch * 0.76); ctx.scale(1, low);
            ctx.fillText(c, 0, 0);
          } else {
            // Symbols come from fallback fonts, so fit each one to the cell
            ctx.font = `${size}px ${mono}, "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", sans-serif`;
            const m = ctx.measureText(c);
            const w = Math.max(1, m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
            const h = Math.max(1, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
            const small = '·•∙°◦∘⋆'.includes(c);
            const k = small ? 1 : Math.min(cw * 1.02 / w, ch * 0.9 / h);
            const cx = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
            const cy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
            ctx.translate(x + cw / 2, y + ch / 2);
            ctx.scale(k, k);
            ctx.fillText(c, -cx, cy);
          }
        }
        ctx.restore();
      });
      this.measure(ctx, chars.length);
      this.buildRamps();
      this.buildShapes();
    }

    // Blocks and lines are drawn exactly, so they tile without seams
    drawBlock(ctx, c, x, y, w, h) {
      const lower = '▁▂▃▄▅▆▇█'.indexOf(c);
      if (lower >= 0) { const k = Math.round(h * (lower + 1) / 8); ctx.fillRect(x, y + h - k, w, k); return true; }
      if (c === '▀') { ctx.fillRect(x, y, w, h / 2); return true; }
      const parts = { '▘': 1, '▝': 2, '▖': 4, '▗': 8, '▚': 9, '▞': 6, '▛': 7, '▜': 11, '▙': 13, '▟': 14 }[c];      // quarters
      if (parts) { const p = w >> 1, q = h >> 1; for (let i = 0; i < 4; i++) if (parts & 1 << i) ctx.fillRect(x + (i & 1) * p, y + (i >> 1) * q, i & 1 ? w - p : p, i >> 1 ? h - q : q); return true; }
      if (c === '▌') { ctx.fillRect(x, y, w / 2, h); return true; }
      if (c === '▐') { ctx.fillRect(x + w / 2, y, w / 2, h); return true; }
      const shade = '░▒▓'.indexOf(c);
      if (shade >= 0) {
        const s = Math.max(1, Math.round(w / 6));
        for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) {
          const on = shade === 0 ? (i % 2 === 0 && j % 2 === 0) : shade === 1 ? (i + j) % 2 === 0 : !(i % 2 === 0 && j % 2 === 0);
          if (on) ctx.fillRect(x + i * s, y + j * s, s, s);
        }
        return true;
      }
      const lw = Math.max(1, w / 6);
      if ('─│╱╲╳┼'.includes(c)) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = lw; ctx.beginPath();
        if (c === '─' || c === '┼') { ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); }
        if (c === '│' || c === '┼') { ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); }
        if (c === '╱' || c === '╳') { ctx.moveTo(x, y + h); ctx.lineTo(x + w, y); }
        if (c === '╲' || c === '╳') { ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); }
        ctx.stroke();
        return true;
      }
      return false;
    }

    // Ink coverage of every glyph, whole cell and in a 2x3 grid of regions
    measure(ctx, count) {
      const { cw, ch } = this;
      this.count = count;
      this.coverage = new Float32Array(256);
      this.regions = new Float32Array(256 * 6);
      const px = ctx.getImageData(0, 0, cw * 16, ch * 16).data;
      for (let i = 1; i < count; i++) {
        const ox = (i % 16) * cw, oy = (i >> 4) * ch;
        let sum = 0;
        const reg = new Float32Array(6), num = new Float32Array(6);
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
          const a = px[((oy + y) * cw * 16 + ox + x) * 4 + 3] / 255;
          const k = Math.min(2, Math.floor(y * 3 / ch)) * 2 + (x * 2 >= cw ? 1 : 0);
          sum += a; reg[k] += a; num[k]++;
        }
        this.coverage[i] = sum / (cw * ch);
        for (let k = 0; k < 6; k++) this.regions[i * 6 + k] = reg[k] / num[k];
      }
    }

    // Each ramp becomes a table: [brightness level][variant] -> glyph
    buildRamps() {
      this.ramps = {};
      for (const name in RAMPS) {
        const set = Array.from(RAMPS[name]).map(glyph)
          .filter((g, i, a) => a.indexOf(g) === i)
          .sort((a, b) => this.coverage[a] - this.coverage[b]);
        const max = this.coverage[set[set.length - 1]] || 1;
        const table = new Uint8Array(LEVELS * VARIANTS);
        for (let l = 0; l < LEVELS; l++) {
          const want = Math.pow(l / (LEVELS - 1), 1.15) * max;
          const near = set.slice().sort((a, b) =>
            Math.abs(this.coverage[a] - want) - Math.abs(this.coverage[b] - want));
          for (let v = 0; v < VARIANTS; v++) {
            const g = near[v] === undefined ? near[0] : near[v];
            const off = Math.abs(this.coverage[g] - want);
            table[l * VARIANTS + v] = l === 0 ? 0 : off < 0.055 ? g : near[0];
          }
        }
        this.ramps[name] = table;
      }
    }

    // Lazy table from a quantised 2x3 brightness pattern to the closest glyph
    buildShapes() {
      this.shapeSet = Array.from(SHAPE_SET).map(glyph).filter((g, i, a) => a.indexOf(g) === i);
      let max = 0;
      for (const g of this.shapeSet) for (let k = 0; k < 6; k++) max = Math.max(max, this.regions[g * 6 + k]);
      this.shapeMax = max;
      this.shapeTable = new Uint8Array(46656).fill(255); // 6 levels ^ 6 regions
    }
    shape(a, b, c, d, e, f) {
      const q = v => v <= 0 ? 0 : v >= 1 ? 5 : (v * 5 + 0.5) | 0;
      const qa = q(a), qb = q(b), qc = q(c), qd = q(d), qe = q(e), qf = q(f);
      const key = qa + 6 * (qb + 6 * (qc + 6 * (qd + 6 * (qe + 6 * qf))));
      let g = this.shapeTable[key];
      if (g !== 255) return g;
      const want = [qa, qb, qc, qd, qe, qf].map(v => v / 5 * this.shapeMax * 0.9);
      let best = 0, bestD = 1e9;
      for (const s of this.shapeSet) {
        let dist = 0;
        for (let k = 0; k < 6; k++) { const t = this.regions[s * 6 + k] - want[k]; dist += t * t; }
        if (dist < bestD) { bestD = dist; best = s; }
      }
      this.shapeTable[key] = best;
      return best;
    }
  }

  /* ---------- FrameBuffer ---------- */

  const FRONT = 1, BOLD = 2;

  /* The background has twice the vertical resolution of the characters, which
     makes it nearly square and keeps painted edges fine.
     Background and ink have separate opacity. A character can sit on a
     transparent background, and fog painted over a cell fades its character. */
  class FrameBuffer {
    constructor(cols, rows, atlas) {
      this.cols = cols; this.rows = rows; this.atlas = atlas;
      this.aspect = atlas.ch / atlas.cw;   // cell height / width
      const n = this.n = cols * rows;
      this.gl = new Uint8Array(n);         // glyph index
      this.ir = new Float32Array(n);       // ink colour
      this.ig = new Float32Array(n);
      this.ib = new Float32Array(n);
      this.ia = new Float32Array(n);       // ink opacity
      this.br = new Float32Array(n);       // background colour, upper half
      this.bg = new Float32Array(n);
      this.bb = new Float32Array(n);
      this.cov = new Float32Array(n);      // its opacity (1 on the main frame)
      this.lr = new Float32Array(n);       // the same for the lower half
      this.lg = new Float32Array(n);
      this.lb = new Float32Array(n);
      this.lov = new Float32Array(n);
      this.glow = new Float32Array(n);     // 0..2, how much the ink blooms
      this.flags = new Uint8Array(n);      // FRONT draws over the glass card
    }

    clear(opaque) {
      this.gl.fill(0); this.flags.fill(0); this.ia.fill(0); this.glow.fill(0);
      this.br.fill(0); this.bg.fill(0); this.bb.fill(0);
      this.lr.fill(0); this.lg.fill(0); this.lb.fill(0);
      this.cov.fill(opaque ? 1 : 0); this.lov.fill(opaque ? 1 : 0);
      return this;
    }

    inside(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }

    /* Paint the background of cell i with opacity a (default 1).
       Whatever character was there is covered by the same amount. */
    back(i, r, g, b, a) {
      if (a === undefined || a >= 0.996) {
        this.br[i] = this.lr[i] = r; this.bg[i] = this.lg[i] = g; this.bb[i] = this.lb[i] = b;
        this.cov[i] = this.lov[i] = 1;
        this.gl[i] = 0; this.ia[i] = 0; this.glow[i] = 0; this.flags[i] = 0;
        return;
      }
      if (a > 0.002) this.halves(i, r, g, b, a, r, g, b, a);
    }

    // Upper and lower half with their own colour and opacity
    halves(i, r, g, b, a, r2, g2, b2, a2) {
      if (a > 0.002) {
        const c = this.cov[i], t = c >= 1 ? a : a / (a + c * (1 - a));
        this.br[i] += (r - this.br[i]) * t; this.bg[i] += (g - this.bg[i]) * t; this.bb[i] += (b - this.bb[i]) * t;
        this.cov[i] = c + (1 - c) * a;
      }
      if (a2 > 0.002) {
        const c = this.lov[i], t = c >= 1 ? a2 : a2 / (a2 + c * (1 - a2));
        this.lr[i] += (r2 - this.lr[i]) * t; this.lg[i] += (g2 - this.lg[i]) * t; this.lb[i] += (b2 - this.lb[i]) * t;
        this.lov[i] = c + (1 - c) * a2;
      }
      if (this.gl[i]) {
        const k = 1 - (a + a2) * 0.5;
        this.ia[i] *= k; this.glow[i] *= k;
        if (this.ia[i] < 0.03) { this.gl[i] = 0; this.flags[i] = 0; }
      }
    }

    /* Put glyph g on cell i without touching its background.
       glow: 0 none, 1 strong. flags: WOL.FRONT, WOL.BOLD.
       Very faint ink tints a stronger character instead of replacing it,
       unless it is the first FRONT ink there: that sits on the glass, alone. */
    ink(i, g, r, gg, b, a, glow, flags) {
      if (a === undefined || a > 1) a = 1;
      if (a <= 0.02) return;
      if (a < 0.4 && this.gl[i] && this.ia[i] > a * 1.4 && !(flags & FRONT && !(this.flags[i] & FRONT))) {
        this.ir[i] += (r - this.ir[i]) * a; this.ig[i] += (gg - this.ig[i]) * a; this.ib[i] += (b - this.ib[i]) * a;
        if (glow) this.glow[i] = Math.max(this.glow[i], glow * a);
        return;
      }
      this.gl[i] = g;
      this.ir[i] = r; this.ig[i] = gg; this.ib[i] = b; this.ia[i] = a;
      this.glow[i] = (glow || 0) * a;
      this.flags[i] = flags || 0;
    }

    /* The painterly cell: material colour + brightness -> glyph, ink, background.
       ramp is a table from fb.ramp('rock'). v (0..1) picks between glyphs of
       similar density; pass a stable hash so the texture does not shimmer.
       k is how strongly the background is filled in (0 = bare characters). */
    shade(i, r, g, b, lum, ramp, a, k, v, glow) {
      if (a === undefined) a = 1;
      if (a <= 0.01) return;
      if (k === undefined) k = 0.45;
      const l = lum <= 0 ? 0 : lum >= 1 ? 1 : lum;
      const bk = l * k, s = 0.35 + 0.8 * l;
      const gi = ramp[((l * (LEVELS - 1)) | 0) * VARIANTS + (v ? (v * VARIANTS) & 3 : 0)];
      if (a >= 0.995) {
        this.br[i] = this.lr[i] = r * bk; this.bg[i] = this.lg[i] = g * bk; this.bb[i] = this.lb[i] = b * bk;
        this.cov[i] = this.lov[i] = 1;
        this.ir[i] = r * s; this.ig[i] = g * s; this.ib[i] = b * s; this.ia[i] = 1;
        this.gl[i] = gi; this.glow[i] = glow || 0; this.flags[i] = 0;
        return;
      }
      const had = this.gl[i], hia = this.ia[i], hg = this.glow[i];
      this.halves(i, r * bk, g * bk, b * bk, a, r * bk, g * bk, b * bk, a);
      if (had && a <= 0.45) { this.gl[i] = had; this.ia[i] = hia; this.glow[i] = hg; }
      if (a > 0.45 || !this.gl[i]) {
        this.gl[i] = gi; this.ir[i] = r * s; this.ig[i] = g * s; this.ib[i] = b * s;
        this.ia[i] = a; this.glow[i] = (glow || 0) * a; this.flags[i] = 0;
      } else {
        this.ir[i] += (r * s - this.ir[i]) * a; this.ig[i] += (g * s - this.ig[i]) * a; this.ib[i] += (b * s - this.ib[i]) * a;
        this.glow[i] += ((glow || 0) - this.glow[i]) * a;
      }
    }

    /* Add light to a cell (halos, moonlight, lamps). Never darkens.
       Use it in every-frame layers: on a transparent layer it can only tint. */
    light(i, r, g, b, a) {
      if (a <= 0.002) return;
      const r1 = r * a, g1 = g * a, b1 = b * a;
      if (this.cov[i] >= 1 && this.lov[i] >= 1) {
        this.br[i] += r1; this.bg[i] += g1; this.bb[i] += b1;
        this.lr[i] += r1; this.lg[i] += g1; this.lb[i] += b1;
        if (this.gl[i]) { this.ir[i] += r1 * 0.8; this.ig[i] += g1 * 0.8; this.ib[i] += b1 * 0.8; }
      } else {
        const q = Math.min(1, a), k = this.gl[i], w = this.ia[i];
        this.halves(i, r, g, b, q, r, g, b, q);
        if (k) { this.gl[i] = k; this.ia[i] = w; }
      }
    }

    // Convenience form. Fine for a few hundred cells, not for a full screen.
    renderCell(col, row, o) {
      col |= 0; row |= 0;
      if (!this.inside(col, row)) return this;
      const c = o.color ? WOL.Color.hex(o.color) : [1, 1, 1];
      this.ink(row * this.cols + col, typeof o.char === 'number' ? o.char : glyph(o.char || ' '),
        c[0], c[1], c[2], o.alpha, o.glow, (o.bold ? BOLD : 0) | (o.front ? FRONT : 0));
      return this;
    }

    text(col, row, str, color, a, glow, flags) {
      const c = WOL.Color.hex(color || '#ffffff');
      col |= 0; row |= 0;
      let k = 0;
      for (const ch of str) {
        if (ch !== ' ' && this.inside(col + k, row)) {
          this.ink(row * this.cols + col + k, glyph(ch), c[0], c[1], c[2], a, glow, flags);
        }
        k++;
      }
      return this;
    }

    // Line of direction-matched characters. Coordinates are cells (floats).
    line(x0, y0, x1, y1, r, g, b, a, glow, flags) {
      const dx = x1 - x0, dy = y1 - y0;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      const gi = FrameBuffer.direction(dx, dy * this.aspect);
      for (let s = 0; s <= steps; s++) {
        const c = Math.round(x0 + dx * s / steps), rr = Math.round(y0 + dy * s / steps);
        if (this.inside(c, rr)) this.ink(rr * this.cols + c, gi, r, g, b, a, glow, flags);
      }
      return this;
    }

    // The character that best shows a stroke heading along (dx, dy)
    static direction(dx, dy) {
      const t = Math.abs(Math.atan2(dy, dx));
      const deg = t * 180 / Math.PI;
      const m = deg > 90 ? 180 - deg : deg;
      if (m < 22) return DIR.h;
      if (m > 68) return DIR.v;
      return (dx * dy > 0) ? DIR.b : DIR.f;
    }

    ramp(name) { return this.atlas.ramps[name] || this.atlas.ramps.standard; }

    /* Draw another buffer (a sprite, or a whole layer) at cell (x, y).
       o: alpha, flip, fog [r,g,b], fogAmount, glow (multiplier), flags */
    blit(src, x, y, o) {
      o = o || {};
      const alpha = o.alpha === undefined ? 1 : o.alpha;
      if (alpha <= 0) return this;
      const f = o.fogAmount || 0, fr = f ? o.fog[0] : 0, fg = f ? o.fog[1] : 0, fb = f ? o.fog[2] : 0;
      const gm = o.glow === undefined ? 1 : o.glow, fl = o.flags || 0, keep = 1 - f;
      x = Math.round(x); y = Math.round(y);
      const c0 = Math.max(0, -x), c1 = Math.min(src.cols, this.cols - x);
      const r0 = Math.max(0, -y), r1 = Math.min(src.rows, this.rows - y);
      for (let r = r0; r < r1; r++) {
        let s = r * src.cols + c0, d = (r + y) * this.cols + x + c0;
        for (let c = c0; c < c1; c++, s++, d++) {
          const q = o.flip ? r * src.cols + src.cols - 1 - c : s;
          const a = src.cov[q] * alpha, a2 = src.lov[q] * alpha, sg = src.gl[q], ia = sg ? src.ia[q] * alpha : 0;
          if (a <= 0.004 && a2 <= 0.004 && ia <= 0.02) continue;
          if (a > 0.004 || a2 > 0.004) {
            this.halves(d, src.br[q] * keep + fr * f, src.bg[q] * keep + fg * f, src.bb[q] * keep + fb * f, a,
              src.lr[q] * keep + fr * f, src.lg[q] * keep + fg * f, src.lb[q] * keep + fb * f, a2);
          }
          if (ia > 0.02) {
            this.ink(d, o.flip ? MIRROR[sg] : sg,
              src.ir[q] * keep + fr * f, src.ig[q] * keep + fg * f, src.ib[q] * keep + fb * f,
              ia, src.glow[q] / Math.max(0.05, src.ia[q]) * gm * keep, src.flags[q] | fl);
          }
        }
      }
      return this;
    }

    copyFrom(o) {
      this.gl.set(o.gl); this.flags.set(o.flags);
      this.ir.set(o.ir); this.ig.set(o.ig); this.ib.set(o.ib); this.ia.set(o.ia);
      this.br.set(o.br); this.bg.set(o.bg); this.bb.set(o.bb); this.cov.set(o.cov);
      this.lr.set(o.lr); this.lg.set(o.lg); this.lb.set(o.lb); this.lov.set(o.lov);
      this.glow.set(o.glow);
      return this;
    }

    // Copy one cell from buffer o. flip swaps its halves (for reflections).
    copyCell(i, o, j, flip) {
      this.gl[i] = o.gl[j]; this.flags[i] = o.flags[j]; this.glow[i] = o.glow[j];
      this.ir[i] = o.ir[j]; this.ig[i] = o.ig[j]; this.ib[i] = o.ib[j]; this.ia[i] = o.ia[j];
      const ur = o.br[j], ug = o.bg[j], ub = o.bb[j], uc = o.cov[j], vr = o.lr[j], vg = o.lg[j], vb = o.lb[j], vc = o.lov[j];
      if (flip) {
        this.br[i] = vr; this.bg[i] = vg; this.bb[i] = vb; this.cov[i] = vc;
        this.lr[i] = ur; this.lg[i] = ug; this.lb[i] = ub; this.lov[i] = uc;
      } else {
        this.br[i] = ur; this.bg[i] = ug; this.bb[i] = ub; this.cov[i] = uc;
        this.lr[i] = vr; this.lg[i] = vg; this.lb[i] = vb; this.lov[i] = vc;
      }
    }
  }

  const DIR = { h: glyph('-'), v: glyph('|'), f: glyph('/'), b: glyph('\\') };
  const MIRROR = new Uint8Array(256).map((_, i) => i);
  ['/\\', '()', '<>', '[]', '{}', '╱╲', '▌▐', 'bd', 'pq', 'JL', '`\''].forEach(p => {
    const [a, b] = Array.from(p).map(glyph);
    MIRROR[a] = b; MIRROR[b] = a;
  });

  /* ---------- Shaders ---------- */

  const VERT = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0.,1.); }`;

  // Grid-resolution image of the scene: rgb = average cell colour, or only its glow
  const FRAG_CELL = `#version 300 es
  precision highp float; precision highp int;
  uniform sampler2D uInk, uBack, uCover; uniform bool uGlowOnly; uniform ivec2 uGrid;
  out vec4 o;
  void main(){
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 a = texelFetch(uInk,p,0), b = texelFetch(uBack,ivec2(p.x,p.y*2),0);
    vec3 back = (b.rgb + texelFetch(uBack,ivec2(p.x,p.y*2+1),0).rgb)*.5;
    float m = texelFetch(uCover, ivec2(int(a.a*255.+.5),0),0).r;
    float glow = float(int(b.a*255.+.5)>>2)/31.5;
    vec3 c = uGlowOnly ? a.rgb*glow*(.35+m*1.6) : mix(back,a.rgb,min(1.,m*1.35));
    o = vec4(c,1.);
  }`;

  const FRAG_BLUR = `#version 300 es
  precision highp float;
  uniform sampler2D uTex; uniform vec2 uDir; uniform vec2 uSize; out vec4 o;
  void main(){
    vec2 uv = gl_FragCoord.xy/uSize; vec3 s = vec3(0.); float w = 0.;
    for(int i=-6;i<=6;i++){ float k = exp(-float(i*i)/14.); s += texture(uTex, uv+uDir*float(i)).rgb*k; w += k; }
    o = vec4(s/w,1.);
  }`;

  const FRAG_MAIN = `#version 300 es
  precision highp float; precision highp int;
  uniform sampler2D uInk, uBack, uAtlas, uSoft, uGlow, uWide;
  uniform vec2 uRes; uniform vec2 uCell; uniform ivec2 uGrid; uniform float uTime;
  uniform float uSmooth, uBloom, uVignette, uGrain, uGain, uCrisp;
  uniform vec4 uGlass[6]; uniform vec4 uGlassTint[6]; uniform float uRadius[6]; uniform int uGlassN;
  uniform vec2 uShake;
  out vec4 o;
  float box(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  void main(){
    vec2 px = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
    vec2 sp = px + uShake;
    ivec2 cell = clamp(ivec2(floor(sp/uCell)), ivec2(0), uGrid-1);
    ivec2 loc = clamp(ivec2(sp - vec2(cell)*uCell), ivec2(0), ivec2(uCell)-1);
    vec4 a = texelFetch(uInk,cell,0), b = texelFetch(uBack,ivec2(cell.x,cell.y*2),0);
    vec3 flat_ = loc.y*2 < int(uCell.y) ? b.rgb : texelFetch(uBack,ivec2(cell.x,cell.y*2+1),0).rgb;
    int gi = int(a.a*255.+.5), bits = int(b.a*255.+.5);
    ivec2 at = ivec2(gi&15, gi>>4)*ivec2(uCell);
    float m = texelFetch(uAtlas, at+loc, 0).a;
    if((bits&2)!=0){
      m = max(m, texelFetch(uAtlas, at+ivec2(min(loc.x+1,int(uCell.x)-1),loc.y),0).a);
    }
    vec2 guv = sp/(uCell*vec2(uGrid));
    vec3 back = mix(flat_, texture(uBack,guv).rgb, uSmooth);
    vec3 ink = a.rgb;
    vec3 glow = texture(uGlow,guv).rgb*1.15 + texture(uWide,guv).rgb*.9;
    vec3 col = max(back + (ink-back)*(uCrisp > 1. ? min(m*uCrisp,1.15) : m) - back*(1.-m)*(uCrisp-1.)*.07, 0.) + glow*uBloom;
    float front = float(bits&1)*m;

    for(int i=0;i<uGlassN;i++){
      vec4 g = uGlass[i]; if(g.z<=0.) continue;
      vec2 c = g.xy+g.zw*.5, p = px-c;
      float d = box(p, g.zw*.5, uRadius[i]);
      float k = uGlassTint[i].a;
      col *= 1. - .38*k*exp(-max(d,0.)/(uCell.y*2.2))*step(0.,d);
      float in_ = clamp(.5-d,0.,1.)*k;
      if(in_>0.){
        // Light bends near the rim, like the edge of a thick pane
        float rim = exp(d/(uCell.y*.9));
        vec2 bend = normalize(p/g.zw+1e-4)*rim*uCell.y*2.4;
        vec3 fr = texture(uSoft,(sp-bend)/(uCell*vec2(uGrid))).rgb;
        fr = fr*.62 + glow*uBloom*.30 + uGlassTint[i].rgb;
        float lit = .5-.5*p.y/(g.w*.5);
        fr += rim*(.05+.10*lit);
        fr += smoothstep(1.6,.2,abs(d+1.))*(.16+.34*lit);
        col = mix(col, fr, in_);
        col = mix(col, ink, front*in_);
      }
    }
    vec2 v = px/uRes-.5;
    col *= 1.-uVignette*smoothstep(.25,1.05,dot(v,v)*2.2);
    col *= uGain;
    // Highlights roll off towards full brightness without changing colour,
    // and only light far beyond the screen's range bleaches to white
    float top = max(col.r,max(col.g,col.b));
    if(top>.8){
      float to = .8+.2*(1.-exp((.8-top)/.2));
      col = mix(col*(to/top), vec3(to), .45*smoothstep(1.05,2.4,top));
    }
    col += (hash(px+fract(uTime)*61.)-.5)*uGrain;
    o = vec4(col,1.);
  }`;

  /* ---------- Renderer ---------- */

  const DEFAULT_GRADE = {
    smooth: 0.75,    // 0 = mosaic background, 1 = fully blended between cells
    bloom: 1,        // strength of the glow around bright ink
    vignette: 0.45,
    grain: 0.022,
    gain: 1,
    glassTint: [0.06, 0.05, 0.09]  // added to the frosted card
  };

  class AsciiRenderer {
    constructor(canvas, o) {
      this.canvas = canvas;
      this.o = Object.assign({ columns: 270, fineColumns: 384, ratio: 1.86 }, o);
      this.glass = [];
      this.grade = Object.assign({}, DEFAULT_GRADE);
      this.shake = [0, 0];
      this.lost = false;
      this.t = 0; this.dt = 0;
      const gl = this.o.force2d ? null : canvas.getContext('webgl2', {
        alpha: false, antialias: false, depth: false, stencil: false,
        powerPreference: 'high-performance', preserveDrawingBuffer: !!this.o.preserve
      });
      this.gl = gl;
      if (gl) {
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
        canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.initGL(); this.resize(true); });
        this.initGL();
      } else {
        this.ctx = canvas.getContext('2d', { alpha: false });
        this.small = document.createElement('canvas');
      }
      this.resize(true);
    }

    get mode() { return this.gl ? 'webgl2' : '2d'; }

    /* Finer letters for the houses and what is done in them. The weathers keep the large ones
       they were painted with. Returns true when the grid changed */
    detail(on) { on = !!on; if (on === !!this.wanted) return false; this.wanted = on; const cw = this.cw; this.resize(true); return cw !== this.cw; }

    // Returns true when the grid changed and scenes must be rebuilt
    resize(force) {
      const w = root.innerWidth, h = root.innerHeight;
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      if (!force && w === this.w && h === this.h && dpr === this.dpr) return false;
      this.w = w; this.h = h; this.dpr = dpr;
      const slim = w < 700, fine = !!this.wanted && !!this.gl && !slim, columns = fine ? this.o.fineColumns : this.gl ? this.o.columns : Math.min(this.o.columns, 150);
      const css = clamp(w / columns, slim ? 4.6 : fine ? 3 : 5.2, 11);
      // Never under 5 dots wide when they are fine: a smaller letter is only a stripe
      const cw = Math.max(fine ? 5 : 4, Math.round(css * dpr)), ch = Math.round(cw * this.o.ratio);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      if (!this.atlas || this.atlas.cw !== cw || this.atlas.ch !== ch) {
        const key = cw + 'x' + ch, kept = this.kept = this.kept || new Map();          // going in and out of a house needs both sizes
        if (!kept.has(key)) { if (kept.size > 3) kept.clear(); kept.set(key, new GlyphAtlas(cw, ch)); }
        this.atlas = kept.get(key);
      }
      this.cw = cw; this.ch = ch;
      this.fine = fine ? Math.max(1, Math.round(clamp(w / this.o.columns, 5.2, 11) * dpr) / cw) : 1;      // so many fine letters stand where one large one would
      this.crisp = fine && cw < 7 ? 1.35 : 1;                 // small letters fade into their background, so they get a little more ink
      this.cols = Math.ceil(this.canvas.width / cw);
      this.rows = Math.ceil(this.canvas.height / ch);
      this.fb = new FrameBuffer(this.cols, this.rows, this.atlas);
      this.inkPx = new Uint8Array(this.fb.n * 4);
      this.backPx = new Uint8Array(this.fb.n * 8);   // two rows per cell
      if (this.gl) this.allocate();
      return true;
    }

    // CSS pixels -> cell coordinates (floats)
    toCells(x, y) { return [x * this.dpr / this.cw, y * this.dpr / this.ch]; }

    initGL() {
      const gl = this.gl;
      const program = frag => {
        const p = gl.createProgram();
        [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].forEach(([type, src]) => {
          const s = gl.createShader(type);
          gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
        });
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
          throw new Error('Shader: ' + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p));
        }
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
        for (let i = 0; i < n; i++) {
          const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
          u[name] = gl.getUniformLocation(p, name);
        }
        return { p, u };
      };
      this.pCell = program(FRAG_CELL);
      this.pBlur = program(FRAG_BLUR);
      this.pMain = program(FRAG_MAIN);
      this.vao = gl.createVertexArray();
      this.tex = null;
    }

    texture(w, h, linear) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      const f = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { t, w, h };
    }
    target(w, h) {
      const gl = this.gl, x = this.texture(w, h, true);
      x.f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, x.f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0);
      return x;
    }

    allocate() {
      const gl = this.gl, c = this.cols, r = this.rows;
      if (this.tex) Object.values(this.tex).forEach(x => { gl.deleteTexture(x.t); if (x.f) gl.deleteFramebuffer(x.f); });
      const wide = [Math.max(2, c >> 2), Math.max(2, r >> 1)];
      this.tex = {
        ink: this.texture(c, r, false), back: this.texture(c, r * 2, true),
        soft: this.target(c, r), softB: this.target(c, r),
        glow: this.target(c, r), glowB: this.target(c, r),
        wide: this.target(wide[0], wide[1]), wideB: this.target(wide[0], wide[1]),
        atlas: this.texture(this.cw * 16, this.ch * 16, false), cover: this.texture(256, 1, false)
      };
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.atlas.t);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.atlas.canvas);
      const cov = new Uint8Array(1024);
      for (let i = 0; i < 256; i++) cov[i * 4] = Math.min(255, this.atlas.coverage[i] * 255);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.cover.t);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, cov);
    }

    clear() { return this.fb.clear(true); }
    renderCell(col, row, o) { this.fb.renderCell(col, row, o); }

    // Float buffer -> bytes. Dark gradients get a stable dither against banding.
    pack() {
      const { fb, inkPx: A, backPx: B } = this;
      const { ir, ig, ib, ia, br, bg, bb, lr, lg, lb, gl, glow, flags, cols, rows } = fb, row = cols * 4;
      for (let y = 0, i = 0, k = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++, k += 4) {
        const d = ((i * 7919) & 63) / 64, r = br[i], g = bg[i], b = bb[i], r2 = lr[i], g2 = lg[i], b2 = lb[i];
        const u = k + y * row, v = u + row;
        B[u] = r >= 1 ? 255 : r <= 0 ? 0 : r * 254 + d;
        B[u + 1] = g >= 1 ? 255 : g <= 0 ? 0 : g * 254 + d;
        B[u + 2] = b >= 1 ? 255 : b <= 0 ? 0 : b * 254 + d;
        B[v] = r2 >= 1 ? 255 : r2 <= 0 ? 0 : r2 * 254 + d;
        B[v + 1] = g2 >= 1 ? 255 : g2 <= 0 ? 0 : g2 * 254 + d;
        B[v + 2] = b2 >= 1 ? 255 : b2 <= 0 ? 0 : b2 * 254 + d;
        const w = glow[i] <= 0 ? 0 : glow[i] >= 2 ? 63 : (glow[i] * 31.5) | 0;
        B[u + 3] = (w << 2) | (flags[i] & 3);
        const q = gl[i];
        A[k + 3] = q;
        if (q) {
          const a = ia[i], e = (1 - a) * 0.5;
          const X = ir[i] * a + (r + r2) * e, Y = ig[i] * a + (g + g2) * e, Z = ib[i] * a + (b + b2) * e;
          A[k] = X >= 1 ? 255 : X <= 0 ? 0 : X * 254 + d;
          A[k + 1] = Y >= 1 ? 255 : Y <= 0 ? 0 : Y * 254 + d;
          A[k + 2] = Z >= 1 ? 255 : Z <= 0 ? 0 : Z * 254 + d;
        } else { A[k] = A[k + 1] = A[k + 2] = 0; }
      }
    }

    present() {
      if (this.lost) return;
      this.pack();
      if (this.gl) this.presentGL(); else this.present2D();
    }

    presentGL() {
      const gl = this.gl, T = this.tex, G = this.grade;
      const bind = (unit, x, loc) => {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(loc, unit);
      };
      const upload = (x, px) => {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.t);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, x.w, x.h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      };
      gl.bindVertexArray(this.vao);
      gl.disable(gl.BLEND);
      upload(T.ink, this.inkPx); upload(T.back, this.backPx);

      const draw = target => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
        gl.viewport(0, 0, target ? target.w : this.canvas.width, target ? target.h : this.canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const blur = (from, via, to, sx, sy) => {
        const { p, u } = this.pBlur;
        gl.useProgram(p);
        bind(0, from, u.uTex); gl.uniform2f(u.uSize, via.w, via.h); gl.uniform2f(u.uDir, sx / from.w, 0); draw(via);
        bind(0, via, u.uTex); gl.uniform2f(u.uSize, to.w, to.h); gl.uniform2f(u.uDir, 0, sy / via.h); draw(to);
      };
      const cells = (glowOnly, to) => {
        const { p, u } = this.pCell;
        gl.useProgram(p);
        bind(0, T.ink, u.uInk); bind(1, T.back, u.uBack); bind(2, T.cover, u.uCover);
        gl.uniform1i(u.uGlowOnly, glowOnly ? 1 : 0); draw(to);
      };
      if (this.glass.length) { cells(false, T.soft); blur(T.soft, T.softB, T.soft, 1, 0.55); }
      cells(true, T.glow);
      blur(T.glow, T.wideB, T.wide, 2, 0.7);
      blur(T.glow, T.glowB, T.glow, 0.55, 0.3);

      const { p, u } = this.pMain;
      gl.useProgram(p);
      bind(0, T.ink, u.uInk); bind(1, T.back, u.uBack); bind(2, T.atlas, u.uAtlas);
      bind(3, T.soft, u.uSoft); bind(4, T.glow, u.uGlow); bind(5, T.wide, u.uWide);
      gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
      gl.uniform2f(u.uCell, this.cw, this.ch);
      gl.uniform2i(u.uGrid, this.cols, this.rows);
      gl.uniform2f(u.uShake, this.shake[0] * this.dpr, this.shake[1] * this.dpr);
      gl.uniform1f(u.uTime, this.t % 97);
      gl.uniform1f(u.uCrisp, this.crisp); gl.uniform1f(u.uSmooth, G.smooth); gl.uniform1f(u.uBloom, G.bloom);
      gl.uniform1f(u.uVignette, G.vignette); gl.uniform1f(u.uGrain, G.grain); gl.uniform1f(u.uGain, G.gain);
      const n = Math.min(6, this.glass.length);
      gl.uniform1i(u.uGlassN, n);
      if (n) {
        const rect = new Float32Array(24), tint = new Float32Array(24), rad = new Float32Array(6), s = this.dpr;
        for (let i = 0; i < n; i++) {
          const q = this.glass[i], c = q.tint || G.glassTint;
          rect.set([q.x * s, q.y * s, q.w * s, q.h * s], i * 4);
          tint.set([c[0], c[1], c[2], q.alpha === undefined ? 1 : q.alpha], i * 4);
          rad[i] = (q.radius || 0) * s;
        }
        gl.uniform4fv(u.uGlass, rect); gl.uniform4fv(u.uGlassTint, tint); gl.uniform1fv(u.uRadius, rad);
      }
      draw(null);
    }

    // Fallback without WebGL2: smooth background, then coloured characters
    present2D() {
      const { ctx, cols, rows, cw, ch, small, fb } = this;
      if (small.width !== cols || small.height !== rows * 2) { small.width = cols; small.height = rows * 2; }
      const s = small.getContext('2d'), img = s.createImageData(cols, rows * 2);
      img.data.set(this.backPx);
      for (let k = 3; k < img.data.length; k += 4) img.data[k] = 255;
      s.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, cols * cw, rows * ch);
      ctx.font = `600 ${ch * 0.86}px Consolas, Menlo, monospace`;
      ctx.textBaseline = 'alphabetic';
      const inks = front => {
        let last = -1;
        for (let i = 0; i < fb.n; i++) {
          const g = fb.gl[i];
          if (!g || (fb.flags[i] & FRONT) !== front || this.atlas.coverage[g] < 0.02) continue;
          const k = i * 4, key = (this.inkPx[k] >> 4) << 8 | (this.inkPx[k + 1] >> 4) << 4 | this.inkPx[k + 2] >> 4;
          if (key !== last) { ctx.fillStyle = `rgb(${this.inkPx[k]},${this.inkPx[k + 1]},${this.inkPx[k + 2]})`; last = key; }
          ctx.fillText(CHARS_ARRAY[g], (i % cols) * cw, ((i / cols | 0) + 0.78) * ch);
        }
      };
      inks(0);
      for (const q of this.glass) {
        const d = this.dpr;
        ctx.fillStyle = `rgba(40,30,55,${0.72 * (q.alpha === undefined ? 1 : q.alpha)})`;
        ctx.beginPath(); ctx.roundRect(q.x * d, q.y * d, q.w * d, q.h * d, (q.radius || 0) * d); ctx.fill();
      }
      inks(FRONT);
    }
  }
  const CHARS_ARRAY = Array.from(CHARS);

  Object.assign(WOL, { AsciiRenderer, FrameBuffer, GlyphAtlas, glyph, FRONT, BOLD, DEFAULT_GRADE, LEVELS, VARIANTS });
})(window);
