/* ========================================
   PAINT / GALLERY
   The pictures she painted: how they are kept, how they look, and that they are things of the house
   like any other. A finished one lies in her Inventario and hangs on every wall.

     WOL.Paintings.list            [{ id, n: name, d: day, s: size, b: drawing under it, f: frame, p: packed, ok: finished }]
     WOL.Paintings.get(id)         one of them
     WOL.Paintings.make(s, b)      a new, empty one (not kept yet)
     WOL.Paintings.keep(p, px)     writes it down. px: its colours, W * H * 3 numbers from 0 to 255
     WOL.Paintings.drop(id)        gone, also from the walls
     WOL.Paintings.open(p)         its colours again
     WOL.Paintings.canvas(p, z)    the picture with its lines, z pixels per point. Kept for z = 1
     WOL.Paintings.draw(c, p, x, y, w, h)      into any drawing
     WOL.Paintings.frame(c, f, x, y, w, h, b)  the frame around a picture of that size, b wide
     WOL.Paintings.SIZES  FRAMES  MOST

   Kept in GameState.bag('art'): { next, list, easel: id of the one that stands on the easel }. Nothing
   else has to know how a picture is written: see pack().
   The lines to colour in: drawings.js. Painting itself: brush.js and paint.js.
   ======================================== */

(function (root) {
  const WOL = root.WOL, N = WOL.Paintings = {}, ID = /^mio-\d+$/, PAPER = [250, 243, 230]; N.PAPER = PAPER; N.MOST = 40;
  // Points of the picture. On the wall a point is 0.75 cm
  N.SIZES = { wide: [108, 72], tall: [72, 96], square: [84, 84] }; const CM = 0.75, RIM = 5;
  N.FRAMES = { oak: ['#7c4a2a', '#b9794a', '#e2ac74'], white: ['#b9a994', '#f1e7d8', '#fffaf0'], gold: ['#8a5a20', '#d9a04a', '#ffe09a'], rose: ['#a34c66', '#e28aa0', '#ffc6d0'], dark: ['#1f141c', '#4a3038', '#80606a'], none: null };

  /* ---------- Written small ----------
     Each point has 12 bits: two letters. Before them stands what comes: so many points as to the left,
     as above, or new ones. 20 of a kind: the next letter says how many more */

  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', BA = {}; Array.from(AB).forEach((l, i) => { BA[l] = i; });
  function pack(px, w) {
    const n = px.length / 3, v = new Uint16Array(n); for (let i = 0; i < n; i++) v[i] = Math.round(px[i * 3] / 17) << 8 | Math.round(px[i * 3 + 1] / 17) << 4 | Math.round(px[i * 3 + 2] / 17);
    let out = '', fresh = []; const flush = () => { while (fresh.length) { const l = fresh.splice(0, 24); out += AB[39 + l.length] + l.map(q => AB[q >> 6] + AB[q & 63]).join(''); } };
    for (let i = 0; i < n;) { let a = 0, b = 0; while (i && a < 83 && i + a < n && v[i + a] === v[i - 1]) a++; while (i >= w && b < 83 && i + b < n && v[i + b] === v[i + b - w]) b++; const k = Math.max(a, b); if (!k) { fresh.push(v[i++]); continue; } flush(); const at = b >= a ? 20 : 0; out += k < 20 ? AB[at + k - 1] : AB[at + 19] + AB[k - 20]; i += k; }
    flush(); return out;
  }
  function unpack(s, w, h) {
    const n = w * h, px = new Float32Array(n * 3); for (let i = 0; i < n; i++) px.set(PAPER, i * 3); if (typeof s !== 'string') return px;
    const v = new Uint16Array(n); let i = 0; for (let j = 0; j < s.length && i < n;) { const q = BA[s[j++]]; if (q === undefined) break; if (q >= 40) { for (let k = q - 39; k-- && i < n; j += 2) v[i++] = (BA[s[j]] || 0) << 6 | (BA[s[j + 1]] || 0); } else { let k = q % 20 + 1; if (k === 20) k += BA[s[j++]] || 0; const back = q < 20 ? 1 : w; for (; k-- && i < n; i++) v[i] = i >= back ? v[i - back] : 0; } }
    // Paper that was never touched is written as 4 bits as well: it keeps its own colour
    const white = PAPER.map(c => Math.round(c / 17)).reduce((a, c) => a << 4 | c); for (let k = 0; k < i; k++) { if (v[k] === white) continue; px[k * 3] = (v[k] >> 8) * 17; px[k * 3 + 1] = (v[k] >> 4 & 15) * 17; px[k * 3 + 2] = (v[k] & 15) * 17; } return px;
  }
  N.pack = pack; N.unpack = unpack;

  /* ---------- What there is ---------- */

  const good = p => p && typeof p === 'object' && ID.test(p.id) && N.SIZES[p.s] && typeof p.p === 'string';
  function bag() { const d = GameState.bag('art'); if (!Array.isArray(d.list)) d.list = []; if (!d.list.every(good)) d.list = d.list.filter(good); if (!(d.next > 0)) d.next = 1; for (const p of d.list) d.next = Math.max(d.next, +p.id.slice(4) + 1); return d; }
  const store = (id, o) => GameState.keepBag('art', Object.assign({ id }, o)), clear = s => String(s || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32);
  Object.defineProperty(N, 'list', { get: () => bag().list }); N.get = id => bag().list.find(p => p.id === id) || null; N.bag = bag; N.clear = clear; N.full = () => bag().list.length >= N.MOST;
  N.make = (s, b) => { const [w, h] = N.SIZES[s]; void w; void h; return { id: 'mio-' + bag().next, n: '', d: GameState.today ? GameState.today() : day(), s, b: b || '', f: 'oak', p: '' }; };
  const day = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  N.keep = function (p, px) { const d = bag(), i = d.list.findIndex(q => q.id === p.id); p.n = clear(p.n); if (px) p.p = pack(px, N.SIZES[p.s][0]); if (i < 0) { d.list.push(p); d.next = Math.max(d.next, +p.id.slice(4) + 1); } else d.list[i] = p; small.delete(p.id); things(); store(p.id); };
  N.drop = function (id) { const d = bag(); d.list = d.list.filter(p => p.id !== id); if (d.easel === id) d.easel = ''; small.delete(id); if (typeof HOUSES !== 'undefined') for (const h in HOUSES) for (const r in HOUSES[h].rooms) { const l = GameState.placed(h + '/' + r); if (l && l.some(q => q.id === id)) GameState.place(l.filter(q => q.id !== id), h + '/' + r); } things(); store(id, { gone: true }); };
  // The picture with these lines under it that is not finished yet, or the finished one
  N.of = b => bag().list.find(p => p.b === b && !p.ok) || bag().list.find(p => p.b === b) || null;
  N.open = p => { const [w, h] = N.SIZES[p.s]; return unpack(p.p, w, h); };
  N.title = p => p.n || 'Sin título';

  /* ---------- How they look ---------- */

  const small = new Map();
  N.paint = function (c, px, w, h) { const d = c.createImageData(w, h); for (let i = 0, n = w * h; i < n; i++) { d.data[i * 4] = px[i * 3]; d.data[i * 4 + 1] = px[i * 3 + 1]; d.data[i * 4 + 2] = px[i * 3 + 2]; d.data[i * 4 + 3] = 255; } c.putImageData(d, 0, 0); };
  N.canvas = function (p, z) {
    z = z || 1; if (z === 1 && small.has(p.id)) return small.get(p.id); const [w, h] = N.SIZES[p.s], c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; N.paint(g, N.open(p), w, h); if (z === 1) { lines(g, p, 1); small.set(p.id, c); return c; }
    const o = document.createElement('canvas'), q = o.getContext('2d'); o.width = w * z; o.height = h * z; q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, o.width, o.height); lines(q, p, z); return o;
  };
  const lines = (g, p, z) => { if (p.b && WOL.Drawings && WOL.Drawings.has(p.b)) g.drawImage(WOL.Drawings.get(p.b, z), 0, 0); };
  N.draw = (c, p, x, y, w, h) => { c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(N.canvas(p), x, y, w, h); c.restore(); };
  N.frame = function (c, f, x, y, w, h, b) {
    const t = N.FRAMES[f]; if (!t) { c.fillStyle = '#cdb898'; c.fillRect(x - b * 0.12, y - b * 0.12, w + b * 0.3, h + b * 0.36); return; } const [d, m, l] = t, X = x - b, Y = y - b, W = w + b * 2, H = h + b * 2, side = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.fill(); };
    // Light from the upper left: the inner edge is in shadow above and lit below
    side([[X, Y], [X + W, Y], [x + w, y], [x, y]], l); side([[X, Y], [x, y], [x, y + h], [X, Y + H]], m); side([[X + W, Y], [X + W, Y + H], [x + w, y + h], [x + w, y]], WOL.Color ? mid(m, d) : m); side([[X, Y + H], [x, y + h], [x + w, y + h], [X + W, Y + H]], d);
    c.strokeStyle = d; c.lineWidth = b * 0.16; c.strokeRect(x - b * 0.08, y - b * 0.08, w + b * 0.16, h + b * 0.16); c.strokeStyle = l; c.lineWidth = b * 0.12; c.strokeRect(x - b * 0.55, y - b * 0.55, w + b * 1.1, h + b * 1.1);
  };
  const mid = (a, b) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round((v + y[i]) / 2).toString(16).padStart(2, '0')).join(''); };

  /* ---------- Things of the house ----------
     Without a price, so that the shop does not know them. free: she has one of each */

  function things() {
    const list = bag().list.filter(p => p.ok), now = new Map(list.map(p => [p.id, p])); let same = true; for (let i = ITEMS.length; i--;) if (ID.test(ITEMS[i].id) && !now.has(ITEMS[i].id)) { ITEMS.splice(i, 1); same = false; }
    for (const p of list) {
      const [w, h] = N.SIZES[p.s], b = N.FRAMES[p.f] ? RIM : 1.5, look = { name: N.title(p), w: Math.round(w * CM + b * 2), h: Math.round(h * CM + b * 2), rev: p.id + (p.r || 0) + p.f + p.p.length + N.sum(p.p) }; let it = ITEMS.find(q => q.id === p.id);
      if (!it) { it = { id: p.id, en: 'a picture she painted herself', category: 'decor', tags: ['art', 'frame', 'own'], rooms: ['sala', 'habitacion', 'estudio', 'taller', 'pasillo', 'cocina'], free: 1, most: 1, mine: true, about: 'Lo pintaste tú.', on: ['wall'] }; ITEMS.push(it); same = false; }
      Object.assign(it, look); WOL.ItemArt.define(p.id, (c, W, H) => { const q = N.get(p.id); if (!q) return; const b = N.FRAMES[q.f] ? RIM : 1.5; N.frame(c, q.f, b, b, W - b * 2, H - b * 2, b); N.draw(c, q, b, b, W - b * 2, H - b * 2); });
    }
    if (!same) Catalog.refresh();
  }
  N.sum = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; };
  // Another tab or a progress brought from elsewhere: before the rooms are furnished again
  GameState.on('owned', q => { if (q.all) { small.clear(); things(); } }); things();
})(window);
