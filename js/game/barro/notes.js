/* ========================================
   POTTERY / NOTES
   "Cuaderno del taller": what she has learned, what each glaze did in the fire, and the pieces she made, each turning
   slowly on its page. Chapters for the book of js/game/garden/notebook.js. All of it is read from what is kept, nothing is kept here.
   ======================================== */

(function () {
  if (typeof FieldBook === 'undefined') return;
  const P = WOL.Pottery, B = BARRO, glaze = id => B.glazes.find(g => g.id === id), low = s => s.charAt(0).toLowerCase() + s.slice(1), join = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0] || '';
  // A piece that turns. It is painted in twelve positions, one a picture, and shown one after the other: that costs nothing while the page is open
  const TURNS = 24; function turning(K, parent, p, w, h, st) { const from = P.face(p); return K.loop(parent, w, h, (g, t, W, H) => { const i = Math.floor(t * 5) % TURNS, s = P.picture(p, Math.round(W * 0.92), { spin: from + i / TURNS * Math.PI * 2, high: Math.round(H * 0.94), st }); g.drawImage(s, Math.round((W - s.width) / 2), Math.round(H - s.height - H * 0.02)); }); }
  const sample = (k, look) => Object.assign(P.model(k, look), { id: 'nota-' + k + '-' + (look.c || '') + (look.z || []).join('-') }), SHOW = { abrir: 'cuenquito', plano: 'plato', asa: 'pocillo', cuello: 'florero', hueco: 'matera', pico: 'tetera', pellizco: 'gato' };
  const MARK = { sellos: 'corazon', plantilla: 'flor', tallar: 'hoja' };

  const techs = Object.keys(B.techs).map(id => ({ id: 't-' + id, k: id })), tiles = B.glazes.map(g => ({ id: 'g-' + g.id, k: g.id })), things = [...B.things, B.free].map(q => ({ id: 'c-' + q.id, k: q.id }));
  FieldBook.barro = {
    tecnicas: {
      name: 'Técnicas', about: 'Lo que ya saben tus manos.', pages: techs, state: p => P.knows(p.k) ? 1 : 0, title: p => B.techs[p.k], named: true,
      fill(p, L, R, K) {
        const on = P.knows(p.k), size = Math.round(Math.min(K.leaf * 0.62, K.tall * 0.42)); if (SHOW[p.k]) { const s = P.picture(sample(SHOW[p.k], { c: 'rojo', z: ['leche'], inn: 'leche' }), size * K.dpr(), { high: size * K.dpr() }), c = K.make('canvas', 'cook-art', L); c.width = s.width; c.height = s.height; c.style.width = s.width / K.dpr() + 'px'; c.setAttribute('aria-hidden', 'true'); c.getContext('2d').drawImage(s, 0, 0); } else K.art(L, MARK[p.k] ? 'p-mark' : p.k === 'cono' ? 'p-cones' : /sumergir|banar|doble/.test(p.k) ? 'p-jug' : 'p-brush', size * 0.8, MARK[p.k] ? { id: MARK[p.k] } : p.k === 'cono' ? { a: 8, b: 5, c: 1 } : { c: '#c8788c' });
        K.make('h3', '', L, B.techs[p.k]); K.make('p', 'book-tip', L, on ? 'Por primera vez el ' + K.day(on) + '.' : 'Todavía no la has hecho.'); K.make('h3', '', R, 'Cómo es'); K.make('p', 'cook-steps', R, B.techAbout[p.k]); const use = B.things.filter(q => q.tech === p.k); if (use.length) K.make('p', 'cook-steps', R, 'Se aprende haciendo ' + join(use.map(q => (q.fem ? 'una ' : 'un ') + low(q.name))) + '.');
      }
    },
    esmaltes: {
      name: 'Esmaltes', about: 'Cada uno, tal como salió del fuego.', pages: tiles, state: p => P.glaze(p.k) ? 1 : P.owns('glazes', p.k) ? 0 : -1, title: p => glaze(p.k).name,
      fill(p, L, R, K) {
        const g = glaze(p.k), on = P.glaze(p.k), w = Math.round(Math.min(K.leaf * 0.56, K.tall * 0.4)), s = P.tile(p.k, w * K.dpr()), c = K.make('canvas', 'cook-art', L); c.width = s.width; c.height = s.height; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); const x = c.getContext('2d'); x.drawImage(s, 0, 0); if (!on) { x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(94, 52, 60, .82)'; x.fillRect(0, 0, c.width, c.height); }
        K.make('h3', '', L, on ? g.name : '???'); K.make('p', '', L, on ? g.about : P.owns('glazes', p.k) ? 'Ya lo tienes. Falta verlo salir del horno.' : 'Está en la tienda del taller.'); if (on) K.make('p', 'book-tip', L, 'Por primera vez el ' + K.day(on) + '.'); if (!on) return;
        const mine = P.list.filter(q => q.z.includes(p.k)).pop(), h = Math.min(K.tall * 0.5, 280); if (mine) { turning(K, R, mine, Math.min(K.leaf, h * 1.1), h); K.make('p', 'cook-steps', R, 'En «' + P.title(mine) + '».'); } const pairs = B.glazes.filter(q => q !== g && (P.glaze(p.k + '+' + q.id) || P.glaze(q.id + '+' + p.k))), luck = Object.keys(B.luck).filter(l => P.glaze(p.k + '+*' + l)); if (pairs.length) K.make('p', 'cook-steps', R, 'Ya se encontró con ' + join(pairs.map(q => q.name)) + '.'); if (luck.length) K.make('p', 'cook-steps', R, 'Suerte del horno: ' + join(luck.map(l => low(B.luck[l][0]))) + '.');
      }
    },
    piezas: {
      name: 'Piezas', about: 'Una página para cada forma.', pages: things, state: p => P.count(p.k) ? 1 : p.k === 'libre' || P.owns('things', p.k) ? 0 : -1, title: p => P.thing(p.k).name,
      fill(p, L, R, K) {
        const q = P.thing(p.k), n = P.count(p.k), l = P.list.filter(x => x.k === p.k), best = l.slice().sort((a, b) => (b.luck ? 1 : 0) + b.match - (a.luck ? 1 : 0) - a.match)[0], h = Math.min(K.tall * 0.56, 320); K.make('h3', '', L, n ? q.name : '???'); K.make('p', '', L, n ? q.about : 'Todavía no has hecho ' + (q.fem ? 'ninguna.' : 'ninguno.')); if (n) K.make('p', 'book-tip', L, (n === 1 ? q.fem ? 'Has hecho una.' : 'Has hecho uno.' : 'Has hecho ' + n + '.') + (P.first(p.k) ? ' La primera vez fue el ' + K.day(P.first(p.k)) + '.' : ''));
        if (!best) return; turning(K, R, best, Math.min(K.leaf, h * 1.1), h); K.make('h3', '', R, P.title(best)); K.make('p', 'cook-steps', R, [B.clays.find(c => c.id === best.c).name, ...best.z.map(z => glaze(z).name)].join(', ') + '.' + (best.luck ? ' ' + B.luck[best.luck][1] : '')); if (l.length > 1) K.make('p', 'book-tip', R, 'Las demás te esperan en el estante.');
      }
    }
  };
})();
