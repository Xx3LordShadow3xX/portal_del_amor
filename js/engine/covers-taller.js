/* ========================================
   ENGINE / COVERS, second roll
   More wallpapers, floors and skirtings, made like the ones in covers.js
   (which explains how). Quiet on purpose: the furniture stands in front.
   Their prices: js/data/items-taller.js
   ======================================== */

(function (root) {
  const WOL = root.WOL, C = WOL.Covers, { Noise, Color, smooth, clamp } = WOL, { noise2, hash1, hash2 } = Noise, H = Color.hex;

  const put = (o, c, l) => { o[0] = c[0] * l; o[1] = c[1] * l; o[2] = c[2] * l; };
  const mix = (o, c, k) => { for (let i = 0; i < 3; i++) o[i] += (c[i] - o[i]) * k; };
  const wrap = (v, n) => v - Math.floor(v / n) * n;
  const paper = (a, b) => 1 + 0.03 * noise2(a * 0.05, b * 0.05) + 0.02 * noise2(a * 0.3, b * 0.3);
  // The nearest place of a staggered pattern: P.x, P.y from its middle, P.id, P.c, P.r
  const P = { x: 0, y: 0, id: 0, c: 0, r: 0 };
  function near(a, b, w, h) { const r = Math.floor(b / h), s = r & 1 ? w / 2 : 0, c = Math.floor((a + s) / w); P.x = a + s - (c + 0.5) * w; P.y = b - (r + 0.5) * h; P.id = hash2(c + 31, r + 7); P.c = c; P.r = r; }
  // Inside a long shape that points along `t`: 0 in its middle, 1 at its edge
  const petal = (x, y, t, long, wide) => { const u = x * Math.cos(t) + y * Math.sin(t), v = y * Math.cos(t) - x * Math.sin(t); return Math.hypot(u / long, v / wide); };
  // Stones that fit together. S.d: how far from the joint, S.id: which stone
  const S = { d: 0, id: 0, x: 0, y: 0 };
  function stones(x, y, w, h) {
    const cx = Math.floor(x / w), cy = Math.floor(y / h); let best = 1e9, next = 1e9;
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      const u = (i + 0.5 + (hash2(i + 5, j + 91) - 0.5) * 0.62 + (j & 1) * 0.4) * w - x, v = ((j + 0.5 + (hash2(i + 47, j + 13) - 0.5) * 0.5) * h - y) * w / h, d = Math.hypot(u, v);
      if (d < best) { next = best; best = d; S.id = hash2(i + 3, j + 29); S.x = u; S.y = v; } else if (d < next) next = d;
    }
    S.d = next - best;
  }

  /* ---------- Walls: plaster ---------- */

  // A colour laid on by hand: broad clouds, and the way of the trowel
  function plaster(id, base, light, deep) {
    base = H(base); light = H(light); deep = H(deep);
    C.define(id, (a, b, o) => { const n = noise2(a * 0.012 + 3, b * 0.02), m = noise2(a * 0.045 + b * 0.02, b * 0.08 - a * 0.012); put(o, base, 1 + 0.03 * noise2(a * 0.3, b * 0.3)); mix(o, n > 0 ? light : deep, Math.abs(n) * 0.5); mix(o, light, smooth(0.25, 0.7, m) * 0.4); });
  }
  plaster('paper-plaster-cream', '#efe2c8', '#fbf3e2', '#dcc8a4'); plaster('paper-plaster-sage', '#b4c3a4', '#cdd9bf', '#96aa88');
  plaster('paper-plaster-smoke', '#9fb4c6', '#bccddb', '#7f97ae'); plaster('paper-plaster-clay', '#dc9f7e', '#ecbd9f', '#c78464');
  plaster('paper-plaster-rose', '#e8bfbc', '#f6d9d4', '#d5a1a1');

  // Whitewash, and the painted band that every house by the sea has at its feet
  { const lime = H('#f7f3ea'), shade = H('#d9d8d6'), blue = H('#4f86bd'), deep = H('#3f6fa6'), line = H('#f2c65e');
    C.define('paper-seaside', (a, b, o) => {
      const n = noise2(a * 0.035, b * 0.05), e = b + 1.6 * noise2(a * 0.03, 4); if (e < 74) { put(o, blue, 1 + 0.04 * noise2(a * 0.2, b * 0.2)); mix(o, deep, 0.35 + 0.35 * n); } else put(o, e < 84 ? line : lime, 1 + 0.02 * noise2(a * 0.2, b * 0.2));
      if (e >= 84) mix(o, shade, 0.4 * Math.max(0, n));
    }); }

  // Two colours and a wavy hand between them
  { const low = H('#f0a98a'), up = H('#fbeedd'), line = H('#fff8ee');
    C.define('paper-peach-half', (a, b, o) => { const e = b - 108; put(o, e < 0 ? low : up, paper(a, b)); if (e > -7 && e < 0) mix(o, line, 0.85); if (e < -7) mix(o, up, 0.12 * smooth(0, 1, noise2(a * 0.02, b * 0.03))); }); }

  /* ---------- Walls: wood ---------- */

  { const cs = [H('#eee7da'), H('#e6ddce'), H('#f5efe4')], gap = H('#a99c8a');
    C.define('paper-shiplap', (a, b, o) => { const r = Math.floor(b / 24), v = b - r * 24, x = a + hash1(r * 5 + 2) * 190, c = Math.floor(x / 190); put(o, cs[hash2(c, r) * 3 | 0], 1 + 0.05 * noise2(a * 0.014, b * 0.4)); if (v < 3.4) mix(o, gap, 0.62); else if (v > 20) mix(o, cs[2], 0.6); if (x - c * 190 < 2.4) mix(o, gap, 0.5); }); }

  { const cs = [H('#d6a76e'), H('#c89760'), H('#e0b57e')], knot = H('#8d5a34');
    C.define('paper-pine-upright', (a, b, o) => {
      const c = Math.floor(a / 21), u = a - c * 21; put(o, cs[hash1(c * 3 + 1) * 3 | 0], (u < 3 ? 0.66 : u < 6 ? 1.08 : 1) * (1 + 0.07 * noise2(a * 0.35, b * 0.018 + c)));
      const k = b + hash1(c + 9) * 120, n = Math.floor(k / 120), d = Math.hypot((u - 12) / 4.6, (k - n * 120 - 60) / 8); if (hash2(c, n) > 0.45) { mix(o, knot, smooth(1.1, 0.5, d) * 0.7); if (d > 1.2 && d < 2) mix(o, knot, 0.14); }
    }); }

  // The library: frames in the dark wood, the light on their upper edges
  { const wood = H('#6a4634'), dark = H('#3d2720'), lit = H('#94664a');
    C.define('paper-library', (a, b, o) => {
      const v = wrap(a, 78), low = b < 92, y0 = low ? 20 : 104, y1 = low ? 80 : 232, e = Math.min(v - 9, 69 - v, b - y0, y1 - b); put(o, wood, 1 + 0.07 * noise2(a * 0.05, b * 0.012) + 0.04 * noise2(a * 0.4, b * 0.03));
      if (e > 0 && e < 4) mix(o, y1 - b < 4 || v < 13 ? dark : lit, 0.75); else if (e >= 4) put(o, wood, 1.12 + 0.07 * noise2(a * 0.3, b * 0.02)); if (b > 92 && b < 99) put(o, lit, b > 96 ? 1.12 : 0.92);
    }); }

  { const cs = [H('#c99c69'), H('#bb8d5b'), H('#d5aa78')], gap = H('#4e3a31');
    C.define('paper-slats', (a, b, o) => { const c = Math.floor(a / 14), u = a - c * 14; if (u < 4) put(o, gap, 1); else put(o, cs[hash1(c * 7 + 4) * 3 | 0], (u < 7.5 ? 1.1 : u > 11.5 ? 0.88 : 1) * (1 + 0.05 * noise2(a * 0.2, b * 0.02))); }); }

  // Beadboard up to the hip, a rail, and something quiet above it
  function wainscot(id, board, top, above) {
    board = H(board); const groove = board.map(v => v * 0.72), rail = H(top);
    C.define(id, (a, b, o) => {
      if (b > 103) { above(a, b, o); if (b < 108) mix(o, groove, 0.3); return; }
      if (b > 93) { put(o, rail, b > 99 ? 1.05 : 0.9); return; }
      const v = wrap(a, 16); put(o, board, (v > 12 ? 1.07 : 1) + 0.02 * noise2(a * 0.2, b * 0.05)); if (v < 3.4) mix(o, groove, 0.75); if (b > 88) mix(o, groove, 0.45);
    });
  }
  { const cream = H('#f5ead6'), bud = [H('#d98a8a'), H('#e7b468')], leaf = H('#8fa884');
    wainscot('paper-wainscot-blue', '#8fabc0', '#f3ecdf', (a, b, o) => { near(a, b, 44, 32); put(o, cream, paper(a, b)); mix(o, leaf, smooth(1.1, 0.7, petal(P.x - 3, P.y + 6, 1.2, 9, 3.4)) * 0.8); mix(o, bud[P.id * 2 | 0], smooth(6.4, 4.6, Math.hypot(P.x, P.y - 3)) * 0.85); }); }
  { const one = H('#dfe5d2'), two = H('#eef1e4');
    wainscot('paper-wainscot-white', '#f1ebdf', '#fffaf0', (a, b, o) => { const v = wrap(a, 40); put(o, one, paper(a, b)); mix(o, two, smooth(18, 21, v) * smooth(40, 37, v) * 0.9); }); }

  /* ---------- Walls: tiles and stone ---------- */

  function bricks(id, cs, joint, w, h, gloss, upTo, above) {
    cs = cs.map(q => H(q)); joint = H(joint); const up = above && H(above);
    C.define(id, (a, b, o) => {
      if (upTo && b > upTo) { put(o, up, paper(a, b)); if (b < upTo + 8) put(o, cs[0], b > upTo + 5 ? 1.1 : 0.86); return; }
      const r = Math.floor(b / h), x = a + (r & 1) * w / 2, c = Math.floor(x / w), u = x - c * w, v = b - r * h; if (u < 2.4 || v < 2.6) { put(o, joint, 1); return; }
      put(o, cs[hash2(c + 7, r + 3) * cs.length | 0], 0.98 + 0.04 * noise2(a * 0.1, b * 0.2) + (v > h - 5 ? gloss : 0) - (v < 6 ? gloss * 0.6 : 0));
    });
  }
  bricks('paper-metro-white', ['#f1f1ec', '#e9ebe8', '#f7f6f1'], '#bfc6c6', 34, 17, 0.05);
  bricks('paper-metro-green', ['#7fa893', '#739c88', '#8bb39d'], '#c9d8cc', 34, 17, 0.12);
  bricks('paper-tile-blush', ['#eab4ac', '#e4a9a3', '#f0c0b6'], '#fbeee6', 26, 24, 0.07, 128, '#fbf1e6');

  // Four petals and a sun, blue and yellow on white: painted by hand, so no two are quite alike
  { const white = H('#f7f2e4'), blue = H('#5a86b8'), sun = H('#edb84e'), leaf = H('#86a578'), joint = H('#d3cdbd');
    C.define('paper-talavera', (a, b, o) => {
      const c = Math.floor(a / 44), r = Math.floor(b / 44), u = a - c * 44 - 22, v = b - r * 44 - 22; if (Math.max(Math.abs(u), Math.abs(v)) > 20.8) { put(o, joint, 1); return; }
      put(o, white, 0.98 + 0.04 * hash2(c, r)); const d = Math.hypot(u, v), x = Math.abs(u), y = Math.abs(v), q = 0.82 + 0.1 * hash2(c + 3, r);
      if ((c + r) & 1) { mix(o, blue, smooth(1.15, 0.85, petal(x - 8, y - 8, Math.PI / 4, 9, 4.6)) * q); mix(o, sun, smooth(6, 4.2, d) * 0.95); }
      else { mix(o, sun, smooth(1.2, 0.9, Math.min(petal(x - 9, y, 0, 8, 4), petal(x, y - 9, 0, 4, 8))) * 0.85); mix(o, blue, smooth(5.6, 4, d) * q); }
      mix(o, blue, smooth(9.5, 7.5, Math.hypot(x - 22, y - 22)) * q); mix(o, leaf, smooth(4.6, 3.2, Math.hypot(x - 22, y - 22)) * 0.7);
    }); }

  // Little diamonds, aqua, for a bath or a pool house
  { const cs = [H('#a9d6d2'), H('#93c8c8'), H('#c2e3dc'), H('#83b9c0')], joint = H('#eef6f1');
    C.define('paper-diamond-tile', (a, b, o) => { const u = a / 26 + b / 36, v = a / 26 - b / 36, i = Math.floor(u), j = Math.floor(v), e = Math.min(u - i, i + 1 - u, v - j, j + 1 - v); put(o, cs[hash2(i + 60, j + 60) * 4 | 0], 0.99 + 0.05 * (v - j)); mix(o, joint, smooth(0.1, 0.05, e) * 0.9); }); }

  function wallOf(id, cs, joint, w, h, k) {
    cs = cs.map(q => H(q)); joint = H(joint);
    C.define(id, (a, b, o) => { stones(a, b, w, h); put(o, cs[S.id * cs.length | 0], 1 + 0.07 * noise2(a * 0.12, b * 0.14) - k * clamp(S.y / w, -0.6, 0.6) - k * 0.5 * clamp(-S.x / w, -0.6, 0.6)); mix(o, joint, smooth(5.4, 2.6, S.d) * 0.85); });
  }
  wallOf('paper-river-stone', ['#a8a096', '#b7ab9a', '#968f8c', '#c2b4a0'], '#6d645f', 40, 27, 0.26);
  wallOf('paper-white-stone', ['#eee9df', '#e4dfd6', '#f5f1e8'], '#c4bdb1', 46, 28, 0.14);

  /* ---------- Walls: paper with a pattern ---------- */

  { const one = H('#f6efe2'), two = H('#a9bfd8'), thin = H('#d99a94');
    C.define('paper-pyjama', (a, b, o) => { const v = wrap(a, 36); put(o, one, paper(a, b)); mix(o, two, smooth(6, 8, v) * smooth(20, 18, v) * 0.85); mix(o, thin, smooth(2.6, 1.4, Math.abs(v - 28)) * 0.75); }); }
  { const one = H('#5f8372'), two = H('#6e9381'), thin = H('#d9c68a');
    C.define('paper-apothecary', (a, b, o) => { const v = wrap(a, 60); put(o, v < 30 ? one : two, paper(a, b)); mix(o, thin, smooth(2.4, 1.2, Math.min(Math.abs(v - 1), Math.abs(v - 30))) * 0.6); }); }

  // Daisies, each turned its own way
  { const back = H('#8fb2cc'), white = H('#fbf8f0'), eye = H('#f0bd52'), leaf = H('#739a8c');
    C.define('paper-daisies', (a, b, o) => {
      near(a, b, 48, 38); put(o, back, paper(a, b)); const x = P.x - (P.id - 0.5) * 8, y = P.y, d = Math.hypot(x, y), w = Math.atan2(y, x) + P.id * 6.28;
      mix(o, leaf, smooth(1.1, 0.8, petal(x - 13, y + 9, -0.6, 8, 3.6)) * 0.8); mix(o, white, smooth(1.2, -0.6, d - 9 - 3 * Math.cos(w * 7)) * 0.95); mix(o, eye, smooth(5, 3.4, d));
    }); }

  // Old roses that climb in two lines
  { const back = H('#f4e8d8'), rose = [H('#d9838c'), H('#e6a3a4')], deep = H('#b75d6c'), leaf = H('#93a77f'), stem = H('#a9ad87');
    C.define('paper-old-roses', (a, b, o) => {
      put(o, back, paper(a, b)); const c = Math.floor(a / 64), x = a - (c + 0.5) * 64 - 10 * Math.sin(b * 0.052 + c * 2.4), n = Math.floor((b + c * 30) / 60), y = b + c * 30 - (n + 0.5) * 60, k = Math.floor((b + c * 30) / 20), z = b + c * 30 - (k + 0.5) * 20, s = k & 1 ? 1 : -1;
      mix(o, stem, smooth(2, 1, Math.abs(x)) * 0.9); mix(o, leaf, smooth(1.1, 0.8, petal(x - s * 11, z, s * 0.5, 8.5, 4.2)) * 0.9);
      const d = Math.hypot(x, y * 1.05), i = hash2(c, n) * 2 | 0; mix(o, rose[i], smooth(12.5, 10.5, d) * 0.96); if (d < 11) mix(o, deep, smooth(0.35, 0.8, Math.sin(d * 0.95 + Math.atan2(y, x))) * 0.5);
    }); }

  // The garden after dark: big quiet flowers on deep green
  { const back = H('#2f4a48'), low = H('#3d5d56'), cs = [H('#c98a94'), H('#d7b27c'), H('#8fa3bd')], leaf = [H('#5d8069'), H('#4c6f62')], eye = H('#f2ddb0');
    C.define('paper-night-garden', (a, b, o) => {
      put(o, back, paper(a, b)); mix(o, low, 0.3 + 0.3 * noise2(a * 0.02, b * 0.03));
      near(a + 24, b + 12, 58, 46); const t = P.id * 6.28; for (const [q, i] of [[t, 0], [t + 2.2, 1], [t + 4.1, 0]]) mix(o, leaf[i], smooth(1.1, 0.8, petal(P.x - Math.cos(q) * 11, P.y - Math.sin(q) * 11, q, 12, 5)) * 0.9);
      near(a, b, 58, 46); const d = Math.hypot(P.x, P.y), w = Math.atan2(P.y, P.x) + P.id * 5, r = 10 + 5 * P.id; mix(o, cs[P.id * 2.99 | 0], smooth(1.2, -1, d - r - 2.6 * Math.cos(w * 5)) * 0.94); if (d < r) mix(o, back, smooth(0.5, 1, Math.cos(w * 5 + Math.PI)) * 0.22); mix(o, eye, smooth(5, 3.2, d));
    }); }

  // Tulips in rows, the way they are embroidered on a tablecloth
  { const back = H('#f7ecd7'), red = H('#d5695c'), blue = H('#5f86a8'), leaf = H('#7f9c6c');
    C.define('paper-folk-tulips', (a, b, o) => {
      put(o, back, paper(a, b)); const r = Math.floor(b / 62), y = b - r * 62, s = r & 1 ? 23 : 0, c = Math.floor((a + s) / 46), x = a + s - (c + 0.5) * 46, ax = Math.abs(x), col = (c + r) & 1 ? red : blue;
      if (y < 7) { mix(o, blue, y > 2 && wrap(a, 16) < 9 ? 0.5 : 0); return; }
      mix(o, leaf, smooth(2, 1, ax) * (y > 11 && y < 34 ? 0.9 : 0)); mix(o, leaf, smooth(1.1, 0.8, petal(ax - 8.5, y - 22, 0.9, 9.5, 3.8)) * 0.9);
      const v = y - 41; if (v > -9 && v < 13) mix(o, col, smooth(1, -0.5, ax - (v < 0 ? 9.5 * Math.sqrt(Math.max(0, 1 - v * v / 81)) : 9.5 + v * 0.1)) * (v > 4 && Math.abs(ax - 5) < (v - 4) * 0.36 ? 0 : 0.92));
    }); }

  // Mountains made of cut paper, one behind the other, up to the shoulder
  { const sky = H('#f3e3d2'), sun = H('#f8d79a'), cs = [H('#cdd0da'), H('#a1b2c6'), H('#7490a8'), H('#4f7081')], line = H('#fbf4ea');
    const ridge = (a, i) => [150, 118, 84, 50][i] + (26 - i * 4) * Math.sin(a * (0.021 + i * 0.006) + i * 2.2) + (12 - i) * Math.sin(a * (0.053 + i * 0.011) + i * 4.1);
    C.define('paper-mountains', (a, b, o) => { put(o, sky, paper(a, b)); mix(o, sun, smooth(230, 120, b) * 0.45); for (let i = 0; i < 4; i++) { const e = b - ridge(a, i); if (e < 0) { put(o, cs[i], paper(a, b) + 0.05 * smooth(-60, 0, e)); if (e > -5) mix(o, line, 0.3); } } }); }

  // A wood of firs in the fog
  { const fog = H('#dfe6e2'), cs = [H('#bccbc6'), H('#8aa69f'), H('#53776e')];
    C.define('paper-fir-wood', (a, b, o) => {
      put(o, fog, paper(a, b)); for (let i = 0; i < 3; i++) {
        const w = [38, 46, 58][i], c = Math.floor((a + i * 17) / w), q = hash2(c + 11, i), x = Math.abs(a + i * 17 - (c + 0.5) * w - (q - 0.5) * 8), top = [176, 132, 88][i] + q * 34, h = top - b; if (h < 0) continue;
        const tier = wrap(h, 19) / 19, wide = Math.min(w * 0.56, 2 + h * 0.19) * (0.55 + 0.45 * tier); if (x < wide || b < [44, 28, 12][i] + 5 * Math.sin(a * 0.05 + i * 2)) put(o, cs[i], paper(a, b) + (x < wide ? 0.05 * (1 - x / wide) : -0.02) - (tier < 0.14 && b > 20 ? 0.05 : 0));
      } }); }

  { const top = H('#e59f9c'), low = H('#f8d3b4'), white = H('#fff5ea'), pink = H('#f7d3cb');
    C.define('paper-dusk-clouds', (a, b, o) => {
      put(o, low, paper(a, b)); mix(o, top, smooth(40, 230, b)); near(a, b, 96, 58); const s = 0.85 + 0.4 * P.id, x = P.x / s, y = P.y / s; let d = 9;
      for (const [u, v, r] of [[-20, -3, 9], [-5, 4, 14], [12, 1, 11], [24, -4, 7]]) d = Math.min(d, Math.hypot(x - u, y - v) - r); d = Math.max(d, -8 - y); mix(o, y > -5 ? white : pink, smooth(1.5, -1, d) * 0.95);
    }); }

  function stars(id, back, col, w, h, big) {
    back = H(back); col = H(col);
    C.define(id, (a, b, o) => { near(a, b, w, h); put(o, back, paper(a, b)); const x = P.x - (P.id - 0.5) * 8, d = Math.hypot(x, P.y), t = Math.atan2(P.y, x), r = P.id > 0.4 ? big : 3.4; mix(o, col, smooth(1, -0.8, d - (r > 4 ? r * (0.6 + 0.4 * Math.pow(Math.abs(Math.cos(t * 2)), 3)) : r)) * 0.9); });
  }
  stars('paper-gold-stars', '#f6ead4', '#dba94e', 42, 34, 10);

  // The moon in five nights, on a lilac evening
  { const back = H('#8d86ae'), low = H('#b3a3c2'), moon = H('#fbeecb');
    C.define('paper-moon-phases', (a, b, o) => { near(a, b, 50, 42); put(o, back, paper(a, b)); mix(o, low, smooth(210, 30, b) * 0.7); const k = wrap(P.c + P.r * 2, 5) - 2, d = Math.hypot(P.x, P.y), off = k * 6.4, cut = Math.hypot(P.x - (k ? off + Math.sign(k) * 4 : 99), P.y); mix(o, moon, smooth(11.4, 9.8, d) * smooth(9.6, 11.2, cut) * 0.92); }); }

  { const cs = [H('#efd9c4'), H('#e3c1b4'), H('#c3cdb9'), H('#efd9c4')], line = H('#fbf2e6');
    C.define('paper-harlequin', (a, b, o) => { const u = a / 38 + b / 62, v = a / 38 - b / 62, i = Math.floor(u), j = Math.floor(v), e = Math.min(u - i, i + 1 - u, v - j, j + 1 - v); put(o, cs[wrap(i + j * 2, 4)], paper(a, b)); mix(o, line, smooth(0.075, 0.035, e) * 0.85); }); }

  // Paper rainbows in soft colours
  { const back = H('#fbf0e2'), cs = [H('#dc8f7f'), H('#ebbd7c'), H('#9db89a'), H('#92aec6')];
    C.define('paper-rainbows', (a, b, o) => { near(a, b, 62, 44); put(o, back, paper(a, b)); const d = Math.hypot(P.x, P.y + 13), k = Math.floor((24.5 - d) / 4.8); if (P.y > -13 && k >= 0 && k < 4) mix(o, cs[k], 0.9); }); }

  { const deep = H('#6f9fb8'), pale = H('#a8cbd6'), foam = H('#eaf4f0');
    C.define('paper-little-waves', (a, b, o) => { const r = Math.floor(b / 26), x = wrap(a + (r & 1) * 23, 46) - 23, e = b - r * 26 - (17 - 0.026 * x * x + 0); put(o, pale, paper(a, b)); mix(o, deep, smooth(24, 4, b - r * 26) * 0.75); mix(o, foam, smooth(3.4, 1.6, Math.abs(e)) * 0.85); }); }

  { const back = H('#efe4cf'), line = H('#c9a35c');
    C.define('paper-golden-comb', (a, b, o) => {
      const w = 40, h = w * 0.866; let best = 1e9, next = 1e9; const r0 = Math.round(b / h);
      for (let r = r0 - 1; r <= r0 + 1; r++) { const s = r & 1 ? w / 2 : 0, c0 = Math.round((a - s) / w); for (let c = c0 - 1; c <= c0 + 1; c++) { const d = Math.hypot(a - s - c * w, b - r * h); if (d < best) { next = best; best = d; } else if (d < next) next = d; } }
      put(o, back, paper(a, b)); mix(o, line, smooth(5, 2.6, next - best) * 0.75);
    }); }

  /* Knitted walls for the house in the snow. A stitch is 8 x 8 cm; two of them side by side lean against each other */
  function knit(id, cols, rows) {
    cols = cols.map(q => H(q)); const N = rows.length, W = rows[0].length;
    C.define(id, (a, b, o) => { const i = Math.floor(a / 8), j = Math.floor(b / 8), u = a / 8 - i; put(o, cols[+rows[N - 1 - wrap(j, N)][wrap(i, W)]], (u < 0.5 ? 1.05 : 0.93) * (0.98 + 0.05 * hash2(i, j)) - (b / 8 - j < 0.3 ? 0.05 : 0)); });
  }
  const SWEATER = ['000000000000', '100010001000', '010101010101', '001000100010', '000000000000', '000001000000', '001001001000', '000101010000', '011110111100', '000101010000', '001001001000', '000001000000', '000000000000', '001000100010', '010101010101', '100010001000', '000000000000', '020200020200', '222220222220', '022200022200', '002000002000', '000000000000'];
  knit('paper-sweater-blue', ['#6b8aa8', '#f2ece0', '#e0b0a4'], SWEATER); knit('paper-sweater-red', ['#a9505a', '#f5ead8', '#e6bd84'], SWEATER);

  // Cables of cream wool
  { const wool = H('#eadcc2'), dark = H('#9f8c6c'), lit = H('#fbf4e6');
    C.define('paper-cables', (a, b, o) => {
      const v = wrap(a, 54), x = v - 20; put(o, wool, 1 + 0.03 * noise2(a * 0.4, b * 0.4));
      if (Math.abs(x) < 15) { const s = 7 * Math.sin(b * 0.105), f = Math.cos(b * 0.105) > 0, d1 = Math.abs(x - s), d2 = Math.abs(x + s), near1 = f ? d1 : d2, far = f ? d2 : d1, d = near1 < 6.4 ? near1 : far; if (d < 6.4) { put(o, wool, 1.02); mix(o, d < 2.8 ? lit : dark, d < 2.8 ? 0.7 : 0.34); } else mix(o, dark, 0.8); }
      else mix(o, dark, smooth(3, 1.6, Math.abs(wrap(v - 36, 9) - 4.5)) * 0.42);
    }); }

  { const back = H('#fdf3df'), leaf = [H('#7f9f63'), H('#9ab67a')], lemon = H('#f3cb4d'), lit = H('#fdeaa0'), stem = H('#a9a273');
    C.define('paper-lemons', (a, b, o) => {
      near(a, b, 58, 44); put(o, back, paper(a, b)); const s = P.id > 0.5 ? 1 : -1, x = P.x * s, y = P.y; mix(o, stem, smooth(1.9, 1, Math.abs(y - 11 + x * 0.25)) * (Math.abs(x) < 17 ? 0.8 : 0));
      mix(o, leaf[0], smooth(1.1, 0.8, petal(x - 12, y - 12, 0.35, 10, 4.4)) * 0.9); mix(o, leaf[1], smooth(1.1, 0.8, petal(x + 12, y - 9, -0.5, 9, 4.2)) * 0.9);
      const d = petal(x, y + 3, 1.2, 11.5, 8.6); mix(o, lemon, smooth(1.08, 0.9, d) * 0.96); mix(o, lit, smooth(0.75, 0.2, petal(x + 2.5, y, 1.2, 9, 6)) * 0.7);
    }); }

  { const back = H('#f8eee0'), cs = [H('#e09a90'), H('#ecc06c'), H('#90b0c4'), H('#9dba94')];
    C.define('paper-confetti', (a, b, o) => { near(a, b, 27, 24); put(o, back, paper(a, b)); const x = P.x - (P.id - 0.5) * 9, y = P.y - (hash2(P.c, P.r + 50) - 0.5) * 8; mix(o, cs[hash2(P.c + 9, P.r) * 4 | 0], smooth(5.2, 3.6, Math.hypot(x, y)) * 0.85); }); }

  /* ---------- Floors ---------- */

  function boards(id, colors, w, len, gap, worn) {
    colors = colors.map(q => H(q)); worn = worn && H(worn);
    C.define(id, (x, z, o) => {
      const n = Math.floor(x / w), v = x / w - n, zz = z + hash1(n * 7 + 5) * len, b = Math.floor(zz / len), seam = v < 0.07 || zz - b * len < 3.4 ? gap : 1;
      put(o, colors[hash2(n + 2, b) * colors.length | 0], seam * (0.98 + 0.11 * noise2(x * 0.16, z * 0.012 + n * 3) + 0.06 * noise2(x * 0.5, z * 0.03) + 0.07 * (hash2(n, b + 9) - 0.5))); if (worn) mix(o, worn, 0.4 * smooth(0.1, 0.7, noise2(x * 0.05 + n, z * 0.02)));
    });
  }
  boards('floor-oak-wide', ['#cda878', '#c39c6a', '#d8b588'], 38, 260, 0.66); boards('floor-driftwood', ['#b3aba0', '#a49c92', '#c2bbb0'], 27, 200, 0.64, '#ddd8cd'); boards('floor-cherry', ['#9c5038', '#8d4631', '#aa5c42'], 19, 160, 0.56);

  // Squares of five little sticks, turned by turns
  { const cs = [H('#c08a56'), H('#b37d4b'), H('#cb9864')];
    C.define('floor-parquet', (x, z, o) => { const c = Math.floor(x / 50), r = Math.floor(z / 50), u = x - c * 50, v = z - r * 50, t = (c + r) & 1 ? u : v, n = Math.floor(t / 12.5), e = Math.min(u, v); put(o, cs[hash2(c * 5 + n, r) * 3 | 0], (e < 1.8 || t - n * 12.5 < 1.9 ? 0.66 : 1) * ((c + r) & 1 ? 1.12 : 0.9) * (1 + 0.06 * noise2(x * 0.2, z * 0.2))); }); }

  function slabs(id, cs, joint, w, h, k) {
    cs = cs.map(q => H(q)); joint = H(joint);
    C.define(id, (x, z, o) => { stones(x + 400, z, w, h); put(o, cs[S.id * cs.length | 0], 1 + 0.08 * noise2(x * 0.08, z * 0.08) + 0.03 * noise2(x * 0.4, z * 0.4)); mix(o, joint, smooth(k + 2, k, S.d) * 0.85); });
  }
  slabs('floor-slate', ['#76828f', '#616d7b', '#8a949d', '#7b7986'], '#3c434e', 62, 54, 3); slabs('floor-flagstone', ['#cdb594', '#b99c78', '#dfccad', '#c7a58c'], '#7f6b4c', 58, 50, 3.2); slabs('floor-cobbles', ['#a39a90', '#b2a798', '#8f8984', '#bcae9c'], '#665f58', 27, 25, 3);

  function checker(id, one, two, w, turn, joint) {
    one = H(one); two = H(two); joint = H(joint);
    C.define(id, (x, z, o) => { const a = turn ? (x + z) * 0.7071 : x, b = turn ? (z - x) * 0.7071 : z, c = Math.floor(a / w), r = Math.floor(b / w), e = Math.min(a - c * w, b - r * w); put(o, (c + r) & 1 ? two : one, 1 + 0.05 * noise2(x * 0.05, z * 0.05) + 0.03 * (hash2(c, r) - 0.5)); if (e < 1.8) mix(o, joint, 0.6); });
  }
  checker('floor-diner', '#f4ecdf', '#93c2b4', 40, false, '#d9d2c4'); checker('floor-patio-diamond', '#f0e2cc', '#c98463', 40, true, '#e6d2b6'); checker('floor-rose-diamond', '#f6e9e2', '#d9a5a4', 44, true, '#ead6cd');

  { const white = H('#ece9e4'), vein = H('#9a9dab'), joint = H('#b9b4ac');
    C.define('floor-marble', (x, z, o) => { const c = Math.floor(x / 78), r = Math.floor(z / 78), t = hash2(c, r) * 40, n = noise2(x * 0.02 + t, z * 0.03) + 0.45 * noise2(x * 0.07 + t, z * 0.06); put(o, white, 1 + 0.025 * noise2(x * 0.03, z * 0.03)); mix(o, vein, smooth(0.16, 0.02, Math.abs(n)) * 0.42); if (Math.min(x - c * 78, z - r * 78) < 1.8) mix(o, joint, 0.9); }); }

  // A sun of small stones, again and again
  { const back = H('#f0dfbe'), sun = H('#e0a64a'), ray = H('#cf7f54'), sea = H('#6fa3b4'), joint = H('#cdb892');
    C.define('floor-sun-mosaic', (x, z, o) => {
      const w = 150, u = wrap(x + 75, w) - 75, v = wrap(z + 20, w) - 75, d = Math.hypot(u, v), t = Math.atan2(v, u), k = Math.abs(wrap(t / 6.2832 * 12, 1) - 0.5) * 2; put(o, back, 1);
      if (d < 17) put(o, sun, 1); else if (d < 21) put(o, back, 1.03); else if (d < 21 + 27 * k) put(o, ray, 1); else if (d > 57 && d < 66) put(o, sea, 1); else if (d > 92) put(o, sea, 1.06);
      const e = Math.min(wrap(x, 7.5), wrap(z, 7.5)); o[0] *= 0.94 + 0.12 * hash2(Math.floor(x / 7.5), Math.floor(z / 7.5)); o[1] *= 0.94 + 0.12 * hash2(Math.floor(x / 7.5), Math.floor(z / 7.5) + 3); if (e < 1.5) mix(o, joint, 0.4);
    }); }

  // Cement tiles of a patio: four of them make a flower
  { const back = H('#eee6d4'), blue = H('#6d92ad'), sand = H('#d3a878'), joint = H('#c8c0ae');
    C.define('floor-patio-tile', (x, z, o) => { const w = 54, u = wrap(x, w) - w / 2, v = wrap(z, w) - w / 2, ax = Math.abs(u), ay = Math.abs(v), d = Math.hypot(ax, ay), e = Math.hypot(ax - w / 2, ay - w / 2); put(o, back, 1 + 0.03 * noise2(x * 0.05, z * 0.05)); mix(o, blue, smooth(1.12, 0.9, petal(ax - 11, ay - 11, Math.PI / 4, 12, 5.6)) * 0.85); mix(o, sand, smooth(6.4, 5, d)); if (e < 17 && e > 11) mix(o, sand, 0.8); if (e < 7) mix(o, blue, 0.8); if (Math.max(ax, ay) > w / 2 - 1.1) mix(o, joint, 0.7); }); }

  function carpet(id, col, tuft, star) {
    col = H(col); tuft = H(tuft); star = star && H(star);
    C.define(id, (x, z, o) => { put(o, col, 0.98 + 0.13 * noise2(x * 0.5, z * 0.5) + 0.06 * noise2(x * 0.03, z * 0.03)); mix(o, tuft, 0.5 * smooth(0.15, 0.7, noise2(x * 0.14 + 9, z * 0.14))); if (star) { near(x, z, 62, 48); const d = Math.hypot(P.x, P.y), t = Math.atan2(-P.y, P.x); mix(o, star, smooth(1.4, -1, d - 11 * (0.72 + 0.32 * Math.cos((t - Math.PI / 2) * 5))) * 0.8); } });
  }
  carpet('floor-carpet-cloud', '#e9e0d3', '#f8f2e8'); carpet('floor-carpet-moss', '#8f9f78', '#a9b78f'); carpet('floor-carpet-stars', '#5a6b94', '#6c7da6', '#f2d998');

  { const cs = [H('#7fa858'), H('#6c9649'), H('#94b968')], lit = H('#b9cf7c'), daisy = H('#fbf7ea');
    C.define('floor-lawn', (x, z, o) => { const n = noise2(x * 0.03, z * 0.04), m = noise2(x * 0.32, z * 0.1); put(o, cs[m > 0.2 ? 2 : m < -0.2 ? 1 : 0], 1 + 0.1 * n + 0.08 * noise2(x * 0.7, z * 0.3)); mix(o, lit, 0.3 * Math.max(0, n)); near(x, z, 74, 52); if (P.id > 0.5) mix(o, daisy, smooth(4.6, 3, Math.hypot(P.x - (P.id - 0.75) * 60, P.y)) * 0.85); }); }

  // Pool tiles, and the light that dances on them
  { const cs = [H('#7fc8d2'), H('#6dbccb'), H('#93d5da')], joint = H('#b9e6e6'), lit = H('#e4faf4');
    C.define('floor-pool-tile', (x, z, o) => { const c = Math.floor(x / 20), r = Math.floor(z / 20); put(o, cs[hash2(c, r) * 3 | 0], 1); if (Math.min(x - c * 20, z - r * 20) < 2) mix(o, joint, 0.75); const n = noise2(x * 0.034, z * 0.05) + 0.4 * noise2(x * 0.08 + 7, z * 0.1); mix(o, lit, smooth(0.17, 0.02, Math.abs(n)) * 0.6); }); }

  { const sand = H('#ecd3a2'), low = H('#d6b67f'), lit = H('#f9e8c4'), shell = H('#fff4e4');
    C.define('floor-sand', (x, z, o) => { const w = Math.sin(z * 0.24 + 2.4 * noise2(x * 0.014, z * 0.02) + x * 0.012); put(o, sand, 1 + 0.04 * noise2(x * 0.6, z * 0.6)); mix(o, w > 0 ? lit : low, Math.abs(w) * 0.45 * (0.5 + 0.5 * smooth(-0.5, 0.5, noise2(x * 0.012, z * 0.02)))); near(x, z, 110, 70); if (P.id > 0.6) mix(o, shell, smooth(4.6, 3.2, Math.hypot(P.x, P.y)) * 0.9); }); }

  // Straw mats with a cloth hem
  { const one = H('#cbbf86'), two = H('#bfb278'), hem = H('#56634c');
    C.define('floor-tatami', (x, z, o) => { const r = Math.floor(z / 90), s = (r & 1) * 90, c = Math.floor((x + s) / 180), u = x + s - c * 180, v = z - r * 90; put(o, (c + r) & 1 ? one : two, 1 + 0.06 * Math.sin(z * 1.1) + 0.05 * noise2(x * 0.02, z * 0.3)); if (v < 5 || v > 85) put(o, hem, 1); else if (u < 1.8) mix(o, hem, 0.5); }); }

  { const back = H('#ebe3d8'), cs = [H('#d49a86'), H('#8aa79c'), H('#d9b872'), H('#8f94a4')];
    C.define('floor-terrazzo', (x, z, o) => { put(o, back, 1 + 0.02 * noise2(x * 0.05, z * 0.05)); near(x, z, 21, 18); const t = P.id * 6.28, k = hash2(P.c + 4, P.r + 60), u = P.x - (k - 0.5) * 10, v = P.y - (P.id - 0.5) * 7; mix(o, cs[k * 4 | 0], smooth(1.15, 0.85, petal(u, v, t, 5.4 - 2 * k, 3.4)) * 0.75); }); }

  { const cork = H('#c79a68'), cs = [H('#a97a4a'), H('#ddb788'), H('#b98955')];
    C.define('floor-cork', (x, z, o) => { put(o, cork, 1 + 0.05 * noise2(x * 0.04, z * 0.04)); near(x, z, 12, 10); mix(o, cs[P.id * 3 | 0], smooth(5.5, 3, Math.hypot(P.x, P.y)) * 0.45); if (Math.min(wrap(x, 92), wrap(z, 92)) < 1.7) mix(o, cs[0], 0.6); }); }

  /* ---------- Along the edges ---------- */

  function trim(id, base, light, dark, extra) {
    base = H(base); light = H(light); dark = H(dark);
    C.define(id, (a, b, o) => { put(o, b > 11.4 ? light : b > 9.4 ? dark : base, 0.98 + 0.04 * noise2(a * 0.04, b * 0.3)); if (extra) extra(a, b, o, light, dark); });
  }
  trim('trim-sea', '#5f8db8', '#a9c9e2', '#3f6790'); trim('trim-sage', '#9db08f', '#cfdcc2', '#73876a'); trim('trim-berry', '#9a4356', '#d98a94', '#6a2a3c');
  // Rope: every strand leans, light on its back
  { const rope = H('#d9b988'), dark = H('#9a7748'), lit = H('#f6e2bb'); C.define('trim-rope', (a, b, o) => { const v = wrap(a - b * 0.9, 13); put(o, rope, 1); mix(o, v < 4.4 ? dark : lit, v < 4.4 ? 0.7 : 0.5 * smooth(4, 8, v)); if (b < 2 || b > 12.4) mix(o, dark, 0.5); }); }
  { const cs = [H('#f6efdf'), H('#4f82b4'), H('#f6efdf'), H('#eab650')], joint = H('#b9b3a4'); C.define('trim-tiles', (a, b, o) => { const c = Math.floor(a / 14); put(o, cs[wrap(c, 4)], 0.98 + 0.05 * hash1(c + 300)); if (a - c * 14 < 1.6 || b > 12) mix(o, joint, 0.8); }); }
  { const back = H('#b5525c'), white = H('#f7eddd'); C.define('trim-knit', (a, b, o) => { const u = wrap(a, 32) / 8 | 0, v = b / 4.7 | 0; put(o, (v === 0 ? u === 1 : v === 1 ? u < 3 : u !== 1 && u !== 3) ? white : back, wrap(a, 8) < 4 ? 1.05 : 0.94); }); }

  /* In the shop a pattern that changes with the height has to show the part where that happens: [zoom, from which height] */
  const PART = { 'paper-seaside': [0.95, 48], 'paper-peach-half': [0.95, 74], 'paper-library': [1.3, 56], 'paper-wainscot-blue': [0.95, 68], 'paper-wainscot-white': [0.95, 68], 'paper-tile-blush': [0.95, 92], 'paper-mountains': [2, 20], 'paper-fir-wood': [2, 22], 'paper-dusk-clouds': [1.05, 60], 'paper-sweater-blue': [1.5, 60], 'paper-sweater-red': [1.5, 60], 'paper-moon-phases': [1.2, 40], 'floor-tatami': [1.9, 30], 'paper-golden-comb': [1.1, 20], 'paper-rainbows': [1, 34], 'paper-old-roses': [1.1, 20], 'floor-slate': [1.2, 0], 'floor-flagstone': [1.2, 0], 'floor-sun-mosaic': [1.5, 0] };
  const piece = C.piece;
  C.piece = function (id, c, w, h) {
    const q = PART[id]; if (!q) { piece(id, c, w, h); return; }
    // The same roll or square as every other cover, only with another piece of it in sight
    const color = C.color, floor = id.startsWith('floor'); C.color = (i, x, y, o) => i === id && (floor || y !== 60) ? color(i, (x - 6) / 0.72 * q[0], floor ? y / 0.72 * q[0] : (y - 20) / 0.72 * q[0] + q[1], o) : color(i, x, y, o);
    try { piece(id, c, w, h); } finally { C.color = color; }
  };
})(window);
