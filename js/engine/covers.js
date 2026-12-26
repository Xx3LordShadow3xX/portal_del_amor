/* ========================================
   ENGINE / COVERS
   Wallpapers, floors and skirtings, as small functions of a place in cm.
   The room (js/themes/cabin.js) asks for the colour of one point, the shop
   asks for a piece of it.

     WOL.Covers.has(id)
     WOL.Covers.color(id, a, b, out)   out = [r, g, b] in plain white light, 0..1
        walls:   a = cm along the wall, b = height
        floors:  a = cm from the middle, b = cm from the back wall
        trims:   a = cm along the wall, b = height. High up the same again, upside down
     WOL.Covers.define(id, (a, b, out) => { ... })

   One cell of the picture is about 4 cm wide and 7 high on a wall, so a
   pattern needs shapes of 12 cm or more. Which ones exist and what they cost:
   js/data/items.js, category 'covers'.
   ======================================== */

(function (root) {
  const WOL = root.WOL, { Noise, Color, smooth, clamp } = WOL, { noise2, hash1, hash2 } = Noise, H = Color.hex;
  const all = {}, C = {};
  C.define = (id, f) => { all[id] = f; };
  C.has = id => !!all[id];
  C.color = (id, a, b, out) => { all[id](a, b, out); return out; };

  const put = (o, c, l) => { o[0] = c[0] * l; o[1] = c[1] * l; o[2] = c[2] * l; };
  const mix = (o, c, k) => { for (let i = 0; i < 3; i++) o[i] += (c[i] - o[i]) * k; };
  const wrap = (v, n) => v - Math.floor(v / n) * n;
  const paper = (a, b) => 1 + 0.035 * noise2(a * 0.05, b * 0.05) + 0.025 * noise2(a * 0.3, b * 0.3);
  // Inside a heart of the size 1 around (0, 0), y up: > 0
  const heart = (x, y) => { x = Math.abs(x); y = y * 1.05 + 0.1; const q = x * x + y * y - 0.55; return -(q * q * q - x * x * y * y * y * 1.6); };
  // The nearest place of a staggered pattern: P.x, P.y from its middle, P.id
  const P = { x: 0, y: 0, id: 0 };
  function near(a, b, w, h) { const r = Math.floor(b / h), s = r & 1 ? w / 2 : 0, c = Math.floor((a + s) / w); P.x = a + s - (c + 0.5) * w; P.y = b - (r + 0.5) * h; P.id = hash2(c + 31, r + 7); }

  /* ---------- Walls ---------- */

  function stripes(id, one, two, line, w) {
    one = H(one); two = H(two); line = H(line);
    C.define(id, (a, b, o) => { const v = wrap(a, w * 2); put(o, v < w ? one : two, paper(a, b)); mix(o, line, 0.6 * smooth(2.4, 1, Math.min(Math.abs(v - w), v, w * 2 - v))); });
  }
  stripes('paper-stripes', '#efb9bd', '#f8e3dc', '#d98f9c', 17);

  { const back = H('#f7e4d9'), red = H('#dd6b82'), pale = H('#efa9b4');
    C.define('paper-hearts', (a, b, o) => { near(a, b, 46, 34); put(o, back, paper(a, b)); mix(o, P.id < 0.35 ? pale : red, smooth(-0.02, 0.05, heart(P.x / 13, P.y / 13)) * 0.95); }); }

  { const wood = H('#e9d9bf'), dark = H('#b79b78'), up = H('#cfdcc6');
    C.define('paper-panel', (a, b, o) => {
      // Panels up to the hip, a rail, quiet green above
      if (b > 100) { put(o, up, paper(a, b)); if (b < 107) put(o, wood, b > 105 ? 1.08 : 0.94); return; }
      const v = wrap(a, 54), e = Math.min(v, 54 - v, b - 12, 94 - b); put(o, wood, 0.98 + 0.05 * noise2(a * 0.03, b * 0.2)); if (e > 6 && e < 9) mix(o, dark, 0.7); if (e >= 9 && e < 11) put(o, wood, 1.1); if (v < 1.6) mix(o, dark, 0.5);
    }); }

  { const back = H('#f3e9d6'), petal = [H('#e58a94'), H('#e9b257'), H('#8fa6d6')], leaf = H('#86a873'), eye = H('#f7dd8a');
    C.define('paper-floral', (a, b, o) => {
      near(a, b, 50, 40); put(o, back, paper(a, b)); const t = P.id * 6.28, d = Math.hypot(P.x, P.y), w = Math.atan2(P.y, P.x) + t, lx = P.x * Math.cos(t) + P.y * Math.sin(t), ly = -P.x * Math.sin(t) + P.y * Math.cos(t);
      mix(o, leaf, smooth(1, 0.8, Math.pow((Math.abs(lx) - 15) / 7, 2) + Math.pow(ly / 3.6, 2)));
      mix(o, petal[P.id * 3 | 0], smooth(1, -1, d - 8.5 - 3 * Math.cos(w * 5)) * 0.95); mix(o, eye, smooth(4.4, 2.6, d));
    }); }

  { const back = H('#3d4f86'), low = H('#5a6aa6'), star = H('#ffe9ac');
    C.define('paper-night', (a, b, o) => { near(a, b, 58, 44); put(o, back, paper(a, b)); mix(o, low, smooth(200, 0, b) * 0.55); const r = P.id > 0.6 ? 13 : 3.6, d = Math.hypot(P.x, P.y), w = Math.atan2(P.y, P.x); mix(o, star, smooth(1, -0.8, d - (P.id > 0.6 ? r * (0.72 + 0.3 * Math.cos((w - Math.PI / 2) * 5)) : r)) * (P.id > 0.6 ? 1 : 0.9)); }); }

  { const back = H('#f6cf74'), dot = H('#fdebb8');
    C.define('paper-sun', (a, b, o) => { near(a, b, 30, 24); put(o, back, paper(a, b)); mix(o, dot, smooth(5.6, 3.6, Math.hypot(P.x, P.y)) * 0.85); }); }

  { const white = H('#eef4e8'), mint = H('#8fc4a8');
    C.define('paper-mint', (a, b, o) => { const u = wrap(a, 36) < 18, v = wrap(b, 36) < 18; put(o, white, paper(a, b)); mix(o, mint, u && v ? 0.95 : u || v ? 0.46 : 0); }); }

  { const deep = H('#5f8f96'), pale = H('#a9ccc8'), gold = H('#ecd49a');
    C.define('paper-scallop', (a, b, o) => {
      const h = 21, r = Math.floor(b / h); let d = 0, k = r;
      // Fans, each row laid over the one above it
      for (k = r + 1; k >= r - 1; k--) { const s = k & 1 ? 21 : 0, x = wrap(a + s, 42) - 21, y = b - k * h + h * 0.2; d = Math.hypot(x, y); if (d < 22 && y > -h) { if (k <= r) break; } }
      const v = wrap(d, 7.4); put(o, d > 19 ? gold : v < 2.8 ? pale : deep, paper(a, b));
    }); }

  { const white = H('#eef2f4'), blue = H('#4f7fb8'), joint = H('#c3cbd2');
    C.define('paper-tiles', (a, b, o) => {
      const u = wrap(a, 30) - 15, v = wrap(b, 30) - 15, m = Math.max(Math.abs(u), Math.abs(v)); if (m > 13.9) { put(o, joint, 0.95); return; }
      put(o, white, 0.98 + 0.04 * hash2(Math.floor(a / 30), Math.floor(b / 30)));
      const d = Math.abs(Math.abs(u) + Math.abs(v)), r = Math.hypot(u, v); if (b < 150) { mix(o, blue, smooth(2, 1, Math.abs(d - 13)) * 0.85); mix(o, blue, smooth(5.4, 4, r) * 0.9); }
    }); }

  { const back = H('#e6ecd8'), leaf = [H('#6f9a68'), H('#93b482'), H('#4f7f62')], stem = H('#a9b58c');
    C.define('paper-leaves', (a, b, o) => {
      put(o, back, paper(a, b)); const c = Math.floor(a / 44), x = a - (c + 0.5) * 44 - 5 * Math.sin(b * 0.045 + c * 2), n = Math.floor((b + c * 13) / 17), y = b + c * 13 - (n + 0.5) * 17, side = n & 1 ? 1 : -1, u = (x * side - 9) * 0.86 - y * 0.5, v = (x * side - 9) * 0.5 + y * 0.86;
      mix(o, stem, smooth(1.9, 1, Math.abs(x))); mix(o, leaf[hash2(c, n) * 3 | 0], smooth(1, 0.78, Math.pow(u / 10.5, 2) + Math.pow(v / 5.2, 2)) * 0.95);
    }); }

  { const brick = [H('#e3c4ae'), H('#d6b09a'), H('#ecd4c0')], joint = H('#f6ebdf');
    C.define('paper-brick', (a, b, o) => { const r = Math.floor(b / 15), x = a + (r & 1) * 19, c = Math.floor(x / 38), u = x - c * 38, v = b - r * 15; if (u < 2.6 || v < 2.6) put(o, joint, 0.98); else put(o, brick[hash2(c, r) * 3 | 0], 0.96 + 0.1 * noise2(a * 0.12, b * 0.2) + (v > 12.6 ? 0.05 : 0)); }); }

  { const sky = H('#a9cdea'), low = H('#d6e8f4'), white = H('#fbfdff');
    C.define('paper-clouds', (a, b, o) => {
      near(a, b, 84, 56); put(o, sky, paper(a, b)); mix(o, low, smooth(230, 20, b) * 0.7); const s = 0.8 + 0.5 * P.id, x = P.x / s, y = P.y / s;
      let d = 9; for (const [u, v, r] of [[-13, -2, 8], [0, 3, 12], [13, -1, 9]]) d = Math.min(d, Math.hypot(x - u, y - v) - r); if (y < -7) d = Math.max(d, -7 - y);
      mix(o, white, smooth(1.4, -1, d) * 0.95);
    }); }

  /* ---------- Floors ---------- */

  function boards(id, colors, w, len, gap) {
    colors = colors.map(H);
    C.define(id, (x, z, o) => {
      const n = Math.floor(x / w), v = x / w - n, zz = z + hash1(n * 7 + 3) * len, b = Math.floor(zz / len), seam = v < 0.075 || zz - b * len < 3.4 ? gap : 1;
      put(o, colors[hash2(n, b) * colors.length | 0], seam * (0.98 + 0.12 * noise2(x * 0.16, z * 0.012 + n * 3) + 0.07 * noise2(x * 0.5, z * 0.03) + 0.08 * (hash2(n, b + 9) - 0.5)));
    });
  }
  boards('floor-honey', ['#c98f54', '#b97f48', '#d79f63'], 23, 170, 0.6);
  boards('floor-white', ['#e6dccd', '#dacfbf', '#efe7da'], 26, 190, 0.72);
  boards('floor-walnut', ['#5d3d30', '#4f3329', '#6b4838'], 21, 180, 0.52);

  { const cs = [H('#b98356'), H('#a57148'), H('#c79366')];
    C.define('floor-herring', (x, z, o) => {
      // Short boards laid like the bones of a fish
      const w = 46, c = Math.floor(x / w), u = x - c * w, s = c & 1 ? 1 : -1, y = z + s * u * 0.8, n = Math.floor(y / 26), v = y / 26 - n; put(o, cs[hash2(c, n) * 3 | 0], (v < 0.12 || u < 2.4 ? 0.62 : 1) * (0.98 + 0.12 * noise2(x * 0.1, z * 0.1)));
    }); }

  { const light = H('#efe6da'), dark = H('#7d8893');
    C.define('floor-checker', (x, z, o) => { const c = Math.floor(x / 42), r = Math.floor(z / 42), u = x - c * 42, v = z - r * 42; put(o, (c + r) & 1 ? dark : light, (Math.min(u, v) < 1.6 ? 0.8 : 1) * (1 + 0.06 * noise2(x * 0.05, z * 0.05) + 0.04 * noise2(x * 0.2, z * 0.02))); }); }

  { const tile = H('#c9d6d2'), joint = H('#8fa09c'), mark = H('#6f9aa0');
    C.define('floor-tile', (x, z, o) => { const c = Math.floor(x / 48), r = Math.floor(z / 48), u = x - c * 48 - 24, v = z - r * 48 - 24, m = Math.abs(u) + Math.abs(v); if (Math.max(Math.abs(u), Math.abs(v)) > 22.6) { put(o, joint, 1); return; } put(o, tile, 0.98 + 0.07 * (hash2(c, r) - 0.5)); if (m > 37) mix(o, mark, 0.75); }); }

  { const cs = [H('#c9744e'), H('#b9653f'), H('#d58a62')], joint = H('#e2c3a5');
    C.define('floor-clay', (x, z, o) => { const r = Math.floor(z / 32), s = (r & 1) * 16, c = Math.floor((x + s) / 32), u = x + s - c * 32, v = z - r * 32; if (u < 2.4 || v < 2.8) put(o, joint, 0.82); else put(o, cs[hash2(c, r) * 3 | 0], 0.97 + 0.13 * noise2(x * 0.09, z * 0.09)); }); }

  { const one = H('#d8bd86'), two = H('#b99a62');
    C.define('floor-rush', (x, z, o) => { const c = Math.floor(x / 15), r = Math.floor(z / 15), flat = (c + r) & 1, v = wrap(flat ? z : x, 5); put(o, flat ? one : two, (v < 1.3 ? 0.78 : 1) * (1 + 0.08 * noise2(x * 0.1, z * 0.1))); }); }

  { const cs = [H('#ece4dc'), H('#d9b7b4'), H('#b9c9c2')], joint = H('#9a8f8b');
    C.define('floor-hex', (x, z, o) => {
      const w = 34, h = w * 0.866; let best = 1e9, next = 1e9, id = 0;
      const r0 = Math.round(z / h); for (let r = r0 - 1; r <= r0 + 1; r++) { const s = r & 1 ? w / 2 : 0, c0 = Math.round((x - s) / w); for (let c = c0 - 1; c <= c0 + 1; c++) { const d = Math.hypot(x - s - c * w, z - r * h); if (d < best) { next = best; best = d; id = hash2(c + 40, r + 9); } else if (d < next) next = d; } }
      put(o, next - best < 2.8 ? joint : cs[id < 0.62 ? 0 : id < 0.82 ? 1 : 2], 0.98 + 0.05 * noise2(x * 0.1, z * 0.1));
    }); }

  { const c = H('#b8848c');
    C.define('floor-carpet', (x, z, o) => put(o, c, 0.96 + 0.16 * noise2(x * 0.5, z * 0.5) + 0.07 * noise2(x * 0.03, z * 0.03))); }

  /* ---------- Along the edges: 14 cm at the floor, 9 below the ceiling ---------- */

  function trim(id, base, light, dark) {
    base = H(base); light = H(light); dark = H(dark);
    C.define(id, (a, b, o) => { put(o, b > 11.4 ? light : b > 9.4 ? dark : base, 0.98 + 0.05 * noise2(a * 0.04, b * 0.3)); });
  }
  trim('trim-white', '#f3ece2', '#ffffff', '#b9aea2'); trim('trim-gold', '#d9a94e', '#ffe7a0', '#8a5f24'); trim('trim-wood', '#8a5b3c', '#b98358', '#4e3122');

  /* A piece of it for the shop and the storage box: paper hangs from its roll,
     a floor lies there as a square seen from above */
  C.piece = function (id, c, w, h) {
    const it = Catalog.get(id), o = [0, 0, 0], q = 2, css = l => 'rgb(' + o.map(v => Math.round(clamp(v * l, 0, 1) * 255)).join(',') + ')';
    if (it.cover === 'trim') { for (let y = 0; y < 30; y += 1) for (let x = 0; x < w; x += 3) { C.color(id, x, 14 * (1 - y / 30), o); c.fillStyle = css(1); c.fillRect(x, h / 2 - 15 + y, 3.2, 1.2); } return; }
    const top = it.cover === 'wall' ? 9 : 4, zoom = id === 'paper-panel' || id === 'paper-clouds' ? 0.95 : 0.72;
    for (let y = top; y < h - 2; y += q) for (let x = 5; x < w - 5; x += q) { if (all[id]) C.color(id, x * zoom + 6, it.cover === 'wall' ? (h - y) * zoom + (id === 'paper-panel' ? 70 : 20) : y * zoom, o); else { put(o, H('#a5744e'), 1); } c.fillStyle = css(it.cover === 'wall' ? 0.84 - 0.2 * smooth(top + 10, top, y) : 0.88); c.fillRect(x, y, q + 0.3, q + 0.3); }
    if (it.cover === 'wall') { const g = c.createLinearGradient(0, 0, 0, 13); C.color(all[id] ? id : 'trim-wood', 10, 60, o); g.addColorStop(0, css(0.8)); g.addColorStop(0.4, css(1.2)); g.addColorStop(1, css(0.62)); c.fillStyle = g; c.beginPath(); c.roundRect(1, 0, w - 2, 13, 5); c.fill(); }
  };

  WOL.Covers = C;
})(window);
