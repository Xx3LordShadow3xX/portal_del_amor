/* ========================================
   UI / SHOP
   Not a web store: a few wooden shelves with things on them. What she picks
   up is shown large beside them, and she can take it home for hearts.

     Panels.open('shop')                        where she was last
     Panels.open('shop', { tab: 'her' })        furniture | decor | plants | cozy | covers | pets | her | him | effects | gift
     Panels.open('shop', { id: 'lamp-paper' })  with this thing in her hand
     Panels.open('shop', { room: 'cocina' })    everything for one room, see js/data/item-tags.js

   Looking for something: a word (accents do not matter, it looks on every
   shelf), a room, a style or a set, what is not at home yet, and the order.

   Everything comes from js/data/items.js and js/data/outfits.js, the pictures
   from js/engine/item-art.js and WOL.wearThumb. One small painter makes all
   the pictures; a shelf only keeps the ones that are in sight. Everything
   moves on the clock of the stage (update), so a closed shop does nothing.
   ======================================== */

(function () {
  const { glyph, Color } = WOL;
  const TABS = [['all', 'Todo'], ['furniture', 'Muebles'], ['decor', 'Adornos'], ['plants', 'Plantas'], ['cozy', 'Calorcito'], ['covers', 'Papeles y suelos'], ['pets', 'Mascotas'], ['her', 'Para ti'], ['him', 'Para él'], ['effects', 'Efectos'], ['gift', 'Regalo']];
  const HEART = '♥\uFE0E', KISS = glyph('♥'), LAST = glyph('♡');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let el = null, tab = 'furniture', held = null, tabOfHeld = '', state = 'look', lit = true;
  let tiles = [], waiting = [], eye = null, small = null, wide = null, big = null, t = 0, since = 0, dirty = false, joy = null;
  let gift = null;                                    // { open 0..1 | null, t, items } while the box is on the counter

  const isWear = it => !!it.slot;
  const forWhom = it => (it.who === 'pets' || PETS.includes(it.who)) ? 'pets' : it.who;
  const inTab = (it, id) => id === 'all' ? true : isWear(it) ? forWhom(it) === id || it.who === 'both' && (id === 'her' || id === 'him') : it.category === id;
  // Clothes for animals hang here as soon as one of them lives in the house
  const fitsSomebody = it => !isWear(it) || forWhom(it) !== 'pets' || (it.who === 'pets' ? WOL.Pack.list().length > 0 : WOL.Pack.has(it.who));
  // What everybody has from the start and cannot get twice is not on the shelves
  const goods = id => Catalog.all(it => inTab(it, id) && Number.isFinite(it.price) && !it.gift && !(it.secret && !GameState.lock(it.secret).open) && !(isWear(it) && it.free) && fitsSomebody(it));
  const price = n => n + ' ' + HEART;

  /* ---------- Looking for something ---------- */

  const F = { word: '', room: '', kind: '', sort: 'new', missing: false };      // kind: 'style:cabana' | 'set:cocina-menta'
  const plain = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const known = new Map(), wordsOf = it => { let w = known.get(it.id); if (!w) known.set(it.id, w = plain([it.name, it.about, it.set && SETS[it.set], it.style && STYLES[it.style], (it.rooms || []).map(r => SHOP_ROOMS[r] && SHOP_ROOMS[r].name.replace(/^Para (el|la) /, '')).join(' ')].join(' '))); return w; };
  const rooms = () => Object.keys(SHOP_ROOMS).filter(r => !SHOP_ROOMS[r].need || SHOP_ROOMS[r].need.some(n => GameState.lock(n).open));
  const plainly = () => !F.word && !F.room && !F.kind && !F.missing;
  /* New is what came after she last had everything in sight. Whoever starts today finds
     nothing marked: to them the whole shop is new. NOW: the newest delivery (`since` of an item) */
  const NOW = 2, since_ = it => it.since || (isWear(it) || it.kind && !it.rooms ? 1 : NOW);
  const fresh = it => { let v = GameState.setting('shop-seen', null); if (!v) { v = { upto: GameState.hearts !== ECONOMY.start || Catalog.all(q => Number.isFinite(q.price) && !q.free && GameState.count_(q.id)).length ? 1 : NOW, ids: [] }; GameState.set('shop-seen', v); } return since_(it) > v.upto && !v.ids.includes(it.id); };
  const seen = it => { if (!fresh(it)) return; const v = GameState.setting('shop-seen', null); GameState.set('shop-seen', { upto: v.upto, ids: v.ids.concat(it.id) }); };
  const ORDER = { new: (a, b) => fresh(b) - fresh(a) || since_(b) - since_(a), low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name, 'es') };
  function found() {
    const w = plain(F.word).split(/\s+/).filter(Boolean), [by, what] = F.kind.split(':');
    // Names first, then what is written about it
    const hit = it => w.every(q => wordsOf(it).includes(q)), list = goods(tab).filter(it => (!w.length || hit(it)) && (!F.room || (it.rooms || []).includes(F.room)) && (!by || it[by] === what) && (!F.missing || !GameState.count_(it.id)));
    list.sort(ORDER[F.sort]); if (w.length) { const top = it => w.every(q => plain(it.name).includes(q)) ? 0 : 1; list.sort((a, b) => top(a) - top(b)); } return list;
  }
  const option = (v, text) => { const o = document.createElement('option'); o.value = v; o.textContent = text; return o; };
  // Only what leads somewhere can be chosen
  function choices() {
    const list = goods(tab), has = (k, v) => list.some(it => k === 'rooms' ? (it.rooms || []).includes(v) : it[k] === v), group = (name, opts) => { const g = document.createElement('optgroup'); g.label = name; g.append(...opts); return g; };
    const R = rooms().filter(r => has('rooms', r)); if (F.room && !R.includes(F.room)) F.room = '';
    el.room.replaceChildren(option('', 'Cualquier lugar'), ...R.map(r => option(r, SHOP_ROOMS[r].name))); el.room.value = F.room; el.room.parentNode.hidden = !R.length;
    const st = Object.keys(STYLES).filter(k => has('style', k)), se = Object.keys(SETS).filter(k => has('set', k)); const [by, what] = F.kind.split(':'); if (F.kind && !(by === 'style' ? st : se).includes(what)) F.kind = '';
    el.kind.replaceChildren(option('', 'Cualquier estilo'), ...(st.length ? [group('Estilos', st.map(k => option('style:' + k, STYLES[k])))] : []), ...(se.length ? [group('Juegos', se.map(k => option('set:' + k, SETS[k])))] : [])); el.kind.value = F.kind; el.kind.parentNode.hidden = !(st.length + se.length);
    el.sort.value = F.sort; el.missing.setAttribute('aria-pressed', F.missing); if (el.word.value !== F.word) el.word.value = F.word;
    for (const s of [el.room, el.kind]) s.parentNode.classList.toggle('on', !!s.value);
  }
  // Something was chosen: the shelves again, and in her hand what she already had, if it is still there
  function sift(o) {
    if (F.word && tab !== 'all' && o && o.typed) { show('all', { again: true, keep: true }); return; }
    choices(); shelves(); pick(tiles.some(q => q.it === held) ? held : tiles.length ? tiles[0].it : null, { quiet: true });
  }
  function clear() { F.word = F.room = F.kind = ''; F.missing = false; sift(); }

  /* ---------- Pictures ---------- */

  /* Who shows it: him on his shelf, her on hers. On the shelf of the animals they take turns */
  const model = it => it.who === 'both' ? tab === 'him' ? 'him' : 'her' : it.who === 'pets' ? WOL.Pack.list()[Math.max(0, goods('pets').filter(isWear).indexOf(it)) % WOL.Pack.list().length] || 'cat' : it.who;
  function draw(mini, it, o) {
    if (isWear(it)) { if (WOL.wearThumb) WOL.wearThumb(mini, it.id, o.t, model(it)); else mini.clear().show(); }
    else WOL.ItemArt.thumb(mini, it.id, o);
  }
  const stands = it => !!it.on && ['floor', 'rug', 'table', 'shelf', 'seat'].includes(it.on[0]);
  const loose = it => !!(it.trail || it.glow);          // made of single characters: those want to be large
  const moves = it => !!(it.fps || it.trail || it.glow || it.fire || isWear(it));

  // One tile. The painter is shared, the tile only keeps the finished picture
  function picture(tile) {
    const it = tile.it, m = loose(it) ? wide || (wide = new WOL.Mini(document.createElement('canvas'), { cols: 17, rows: 9 })) : small || (small = new WOL.Mini(document.createElement('canvas'), { cols: 28, rows: 15 }));
    draw(m, it, { t: 1.3, on: true, stand: stands(it) });
    const c = tile.canvas;
    c.width = m.canvas.width; c.height = m.canvas.height;
    c.getContext('2d').drawImage(m.canvas, 0, 0);
    tile.done = true; c.classList.add('there');
  }
  const drop = tile => { if (tile.done) { tile.canvas.width = tile.canvas.height = 0; tile.done = false; tile.canvas.classList.remove('there'); } };

  function look(list) {
    for (const e of list) {
      const tile = tiles.find(q => q.el === e.target);
      if (!tile) continue;
      tile.near = e.isIntersecting;
      if (tile.near) { if (!tile.done && !waiting.includes(tile)) waiting.push(tile); } else drop(tile);
    }
  }

  function large() {
    const here = inside && roomy(), kind = loose(held) ? 'loose' : here ? 'room' : 'plain'; if (kind !== big.kind) counter(kind);
    el.picture.classList.toggle('roomy', here); if (here) { indoors(); return; }
    draw(big, held, { t, on: lit, over: joy ? hearts : null });
    if (joy && (isWear(held) || loose(held))) glyphs();
  }
  // The large picture has bigger characters for a trail than for a sofa
  function counter(kind) {
    big = new WOL.Mini(el.canvas, kind === 'loose' ? { cols: 27, rows: 13 } : kind === 'room' ? { cols: 69, rows: 33 } : { cols: 46, rows: 22 }); big.kind = kind;
    el.canvas.style.width = el.canvas.style.height = '';
  }

  // A handful of hearts when something comes home: x, y are shares of the picture
  function celebrate() {
    if (calm.matches) return;
    joy = Array.from({ length: 15 }, (_, i) => ({ x: 0.5 + (Math.random() - 0.5) * 0.7, y: 0.9 + Math.random() * 0.2, vx: (Math.random() - 0.5) * 0.2, vy: -0.3 - Math.random() * 0.34, k: 1 + i * 0.05 + Math.random() * 0.4, s: 0.9 + Math.random() * 1.5, turn: Math.random() * 9, c: ['#ff5c86', '#ff8fae', '#ffc3d2', '#ffb46a'][Math.random() * 4 | 0] }));
  }
  const swing = p => p.x + Math.sin(p.turn + p.k * 5) * 0.025;
  function hearts(c, W, H) { for (const p of joy) if (p.k < 1.2) { c.globalAlpha = Math.min(1, p.k * 2.2); WOL.ItemArt.heart(c, swing(p) * W, p.y * H, p.s * W / 46, p.c); } c.globalAlpha = 1; }
  // On clothes and trails, which are painted elsewhere: the same with characters
  function glyphs() {
    const fb = big.fb;
    for (const p of joy) {
      const c = Math.round(swing(p) * big.cols), r = Math.round(p.y * big.rows), q = Color.hex(p.c);
      if (p.k < 1.2 && fb.inside(c, r)) fb.ink(r * fb.cols + c, p.k > 0.4 ? KISS : LAST, q[0], q[1], q[2], Math.min(1, p.k * 2.2), 0, WOL.BOLD);
    }
    big.show();
  }

  /* ---------- Shelves ---------- */

  function tag(it) {
    const n = GameState.count_(it.id), home = isWear(it) ? 'en el armario' : it.kind ? GameState.setting(it.kind, null) === it.id ? 'puesto' : 'guardado' : 'en casa';
    if (!n) return price(it.price);
    if (GameState.room(it) <= 0) return home;
    return price(it.price) + ' · ' + home + (n > 1 ? ' ×' + n : '');
  }
  function tags() {
    for (const q of tiles) {
      const n = GameState.count_(q.it.id);
      q.tag.textContent = tag(q.it); q.el.classList.toggle('mine', n > 0); q.el.classList.toggle('fresh', fresh(q.it));
      q.el.setAttribute('aria-label', q.it.name + ', ' + tag(q.it).replace(HEART, 'corazones'));
    }
  }

  function shelves() {
    eye.disconnect(); waiting = [];
    tiles.forEach(drop);
    tiles = found().map(it => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'good'; b.tabIndex = -1;
      b.innerHTML = '<span class="good-spot"><canvas width="0" height="0" aria-hidden="true"></canvas></span><span class="good-name"></span><span class="good-tag"></span>';
      b.children[1].textContent = it.name;
      return { it, el: b, canvas: b.querySelector('canvas'), tag: b.children[2], done: false };
    });
    const none = document.createElement('div'); none.className = 'shelves-none'; if (!tiles.length) none.append(say(F.word ? 'Con esas letras no hay nada en los estantes.' : F.missing ? 'De aquí ya lo tienes todo.' : 'Aquí no hay nada así, todavía.'), button('Ver todo otra vez', true, clear));
    el.shelves.replaceChildren(...tiles.length ? tiles.map(q => q.el) : [none]); el.many.textContent = plainly() ? '' : tiles.length === 1 ? 'Una cosa' : tiles.length + ' cosas';
    el.shelves.scrollTop = 0;
    tags();
    tiles.forEach(q => eye.observe(q.el));
  }

  function show(id, o) {
    o = o || {};
    if (tab === id && tiles.length && !o.again) return;
    tab = id; if (!o.keep && !o.again) F.word = '';
    for (const b of el.tabs.children) { const on = b.dataset.tab === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && o.reveal !== false) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    el.page.dataset.tab = id;
    const box = id === 'gift';
    el.gift.hidden = !box; el.shelves.hidden = el.shown.hidden = el.sift.hidden = box;
    if (box) { eye.disconnect(); tiles.forEach(drop); tiles = []; wrap(); return; }
    unwrap();
    choices(); let it = o.id && Catalog.get(o.id); if (it && !found().includes(it)) { F.word = F.room = F.kind = ''; F.missing = false; choices(); }
    shelves();
    pick(it && tiles.some(q => q.it === it) ? it : tiles.length ? tiles[0].it : null, { quiet: !o.id });
  }

  // Take a thing from the shelf
  function pick(it, o) {
    o = o || {};
    if (!it) { held = null; el.shown.hidden = true; return; }
    if (!o.quiet) seen(it);
    held = it; tabOfHeld = tab; state = 'look'; lit = true; joy = null; dirty = true; el.shown.hidden = false;
    for (const q of tiles) { const on = q.it === it; q.el.setAttribute('aria-pressed', on); q.el.tabIndex = on ? 0 : -1; if (on && o.scroll) q.el.scrollIntoView({ block: 'nearest' }); }
    el.name.textContent = it.name; const about = !it.about || WOL.Pack.tell(it.about) ? it.about : it.early; el.about.textContent = (about || '').replace(/\{(\w+)\}/g, (_, w) => CHARACTERS[w].name);
    el.about.hidden = !about;
    const touch = it.use === 'lamp' || it.use === 'music';
    el.picture.disabled = !touch; el.picture.setAttribute('aria-label', touch ? it.use === 'lamp' ? 'Prender o apagar' : 'Hacer sonar' : it.name); el.picture.title = touch ? it.use === 'lamp' ? 'Prender o apagar' : 'Probar' : '';
    facts(); deal(); for (const q of tiles) if (q.it === it) q.el.classList.toggle('fresh', fresh(it));
    if (!o.quiet) el.page.classList.add('close-up');          // on a phone it covers the shelves
  }

  /* ---------- Where it goes, and with what ---------- */

  const WHERE = { floor: 'en el piso', rug: 'como tapete', wall: 'en la pared', shelf: 'en una repisa', table: 'sobre una mesa', seat: 'en un sofá o una cama', ceiling: 'colgando del techo', window: 'en la ventana' }, COVER = { wall: 'en las paredes', floor: 'en el piso', trim: 'en los zócalos' };
  const list = l => l.length > 1 ? l.slice(0, -1).join(', ') + (/^i/.test(l[l.length - 1]) ? ' e ' : ' o ') + l[l.length - 1] : l[0] || '';
  const roomy = () => !!held && !isWear(held) && !loose(held) && !!(held.on || held.cover);
  function facts() {
    const it = held, out = [], metres = v => v >= 100 ? (v / 100).toFixed(2).replace('.', ',').replace(/,?0+$/, '') + ' m' : v + ' cm';
    if (!isWear(it) && (it.on || it.cover)) { const p = say('Va ' + (it.cover ? COVER[it.cover] : list(it.on.map(o => WHERE[o]))) + (it.w && !it.cover ? '. Mide ' + metres(it.w) + (it.on[0] === 'rug' ? ' de largo' : ' por ' + metres(it.h)) : '') + '.', 'shown-where'); out.push(p); }
    const kin = it.set ? Catalog.all(q => q.set === it.set && Number.isFinite(q.price) && !(q.secret && !GameState.lock(q.secret).open)) : [];
    if (kin.length > 1) {
      const n = kin.filter(q => GameState.count_(q.id)).length, box = document.createElement('div'), h = document.createElement('button'); box.className = 'kin'; h.type = 'button'; h.className = 'kin-name'; h.textContent = SETS[it.set] + ' · ' + (n === kin.length ? '¡completo!' : n + ' de ' + kin.length); h.title = 'Ver el juego completo';
      h.addEventListener('click', () => { F.kind = 'set:' + it.set; F.word = F.room = ''; F.missing = false; show('all', { again: true, keep: true, id: it.id }); }); const row = document.createElement('div'); row.className = 'kin-row';
      for (const q of kin) { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.className = 'kin-one' + (GameState.count_(q.id) ? ' mine' : ''); b.title = q.name; b.setAttribute('aria-label', q.name); b.setAttribute('aria-pressed', q === it); b.append(c); picture({ it: q, canvas: c }); b.addEventListener('click', () => { const t = tiles.find(k => k.it === q); if (t) pick(q, { scroll: true }); else show('all', { again: true, keep: true, id: q.id }); }); row.append(b); }
      box.append(h, row); out.push(box);
    }
    el.facts.replaceChildren(...out); el.home.hidden = !roomy(); el.home.setAttribute('aria-pressed', inside);
  }
  // The wall and the floor of the room she is in, behind the thing in her hand
  let inside = false;
  const GRAIN = Array.from('oxs%#&aZ=+dk').map(WOL.glyph), LOGS = ['#ad7f58', '#96694a', '#bd8f62'].map(Color.hex), LIME = Color.hex('#f1dfc3'), BOARD = Color.hex('#b98457');
  // The house's own wall and floor, where nothing was put up
  const BARE = {
    nieve: { wall: (a, b, o) => { const n = Math.floor(b / 21), v = b / 21 - n, c = LOGS[n * 7 % 3], l = 0.72 + 0.42 * Math.sin(v * Math.PI) + 0.05 * Math.sin(a * 0.11 + n * 5); o[0] = c[0] * l; o[1] = c[1] * l; o[2] = c[2] * l; }, floor: 'floor-honey', trim: 'trim-wood' },
    sol: { wall: (a, b, o) => { const l = 0.97 + 0.03 * Math.sin(a * 0.06 + 2 * Math.sin(b * 0.04)); o[0] = LIME[0] * l; o[1] = LIME[1] * l; o[2] = LIME[2] * l; }, floor: 'floor-clay', trim: 'trim-wood' }
  };
  // How it is held into the room: where the floor begins and where it stands, as shares of the picture
  const LAID = { floor: [0.7, 0.86], rug: [0.2, 0], table: [1, 0.74], shelf: [1, 0.74], seat: [1, 0.74], wall: [0.88, 0], window: [0.88, 0], ceiling: [0.9, 0] };
  const laid = () => held.cover ? held.cover === 'floor' ? [0.34, 0] : held.cover === 'trim' ? [0.66, 0] : [0.8, 0] : LAID[held.on[0]] || LAID.floor;
  function wallpaper(mini, k, wide, high) {
    const [h, q] = (WOL.CabinRoom && WOL.CabinRoom.where || 'nieve/sala').split('/'), worn = GameState.covers(h + '/' + q), own = (HOUSES[h].rooms[q] || {}).own || {}, C = WOL.Covers, bare = BARE[h] || BARE.nieve, one = (...l) => l.find(i => i && C.has(i));
    const wall = one(held.cover === 'wall' && held.id, worn.back, own.back), floor = one(held.cover === 'floor' && held.id, worn.floor, own.floor, bare.floor), trim = one(held.cover === 'trim' && held.id, worn.trim, own.trim, bare.trim);
    const [edge, foot] = laid(), a = mini.S.aspect, H = mini.rows * a, W = mini.cols, E = edge * H, top = foot && edge === 1 ? foot * H : 1e9, fb = mini.fb, o = [0, 0, 0], g = held.cover ? 0.46 : Math.min(k, 0.34);
    for (let r = 0; r < mini.rows; r++) for (let c = 0; c < W; c++) {
      const y = (r + 0.5) * a, u = (c / W - 0.5) * 2, v = y / H; let l;
      if (y >= top) { const d = (y - top) / k; const e = d < 5 ? 1.12 : 0.62 - d * 0.004; o[0] = BOARD[0] * e; o[1] = BOARD[1] * e; o[2] = BOARD[2] * e; l = 1; if (d < 5 && Math.abs(c + 0.5 - W / 2) < wide * 0.5) l = 0.7; }
      else if (y >= E) { const d = (y - E) / g; C.color(floor, (c - W / 2) / g / (1 + d * 0.0016) , d * 2.1, o); l = 0.8 + 0.12 * (y - E) / (H - E + 0.01); if (y - E < a) l *= 0.72; if (foot) l *= 1 - 0.55 * Math.exp(-Math.pow((c + 0.5 - W / 2) / (wide * 0.52), 6) - Math.pow((y - foot * H) / (1.6 * a), 2)); }
      else { const b = (E - y) / g + (edge === 1 ? 70 : 0); if (b < 15) C.color(trim, c / g, b, o); else if (wall) C.color(wall, c / g + 14, b, o); else bare.wall(c / g + 14, b, o); l = 0.84 - 0.1 * v; }
      // The light of a lamp from above on the left
      l *= 1.12 - 0.34 * Math.hypot((u + 0.25) * 0.8, (v - 0.36) * 1.1); const R = Math.min(1, o[0] * l * 1.04), G = Math.min(1, o[1] * l * 0.97), B = Math.min(1, o[2] * l * 0.9), i = r * W + c, n = WOL.Noise.hash2(c, r); fb.back(i, R * 0.9, G * 0.9, B * 0.9, 1); fb.ink(i, GRAIN[(n * GRAIN.length) | 0], R * 1.16, G * 1.16, B * 1.16, 0.3 + 0.3 * n, 0, 0);
    }
  }
  function indoors() {
    if (held.cover) { big.clear(); wallpaper(big, 0.3, 0, 0); big.show(); return; }
    const on = held.on[0], foot = laid()[1]; draw(big, held, { t, on: lit, foot, fit: on === 'rug' ? 0.9 : foot ? 0.74 : 0.66, over: joy ? hearts : null, under: wallpaper });
  }

  /* ---------- Taking it home ---------- */

  const button = (text, main, go) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (main ? ' main' : ''); b.textContent = text; b.addEventListener('click', go); return b; };
  const say = (text, cls) => { const p = document.createElement('p'); p.className = cls || 'hint'; p.textContent = text; return p; };

  function wardrobe() {
    const it = held, who = it.who === 'both' ? tabOfHeld === 'him' ? 'him' : 'her' : model(it);
    Panels.open('wardrobe', { who, id: it.id });
  }
  const hasWardrobe = () => WOL.wearThumb;
  function home() { Panels.close(); if (typeof Cabin !== 'undefined' && Cabin.enter) Cabin.enter(); }
  const awayFromHome = () => typeof Cabin !== 'undefined' && Cabin.enter && Weather.current !== 'cabin';

  // Where a thing is now, and the door to it
  function place(it) {
    if (isWear(it)) return ['Está en el armario.', hasWardrobe() ? button('Probárselo', true, wardrobe) : null];
    if (it.kind) {
      const on = GameState.setting(it.kind, null) === it.id, where = it.kind === 'trail' ? on ? 'Ya va detrás de ti.' : 'Está guardado.' : on ? 'Puesto. Se ve dentro de la casa.' : 'Está guardado.';
      return [where, button(on ? 'Quitarlo' : 'Ponerlo', !on, () => { Effect.toggle(it.id); deal(true); })];
    }
    return [GameState.isPlaced(it.id) ? 'Está en casa.' : 'Está en el Inventario, esperando su lugar.', awayFromHome() ? button('Ir a la cabaña', false, home) : Weather.current === 'cabin' ? button('Acomodarlo', false, () => { Panels.close(); if (Cabin.decorate) Cabin.decorate(true, it.id); }) : null];
  }

  function deal(focus) {
    if (!held) return;
    const it = held, n = GameState.count_(it.id), more = GameState.room(it) > 0, short = it.price - GameState.hearts, out = [], row = [];
    if (state === 'done') {
      const [where, door] = place(it);
      out.push(say('¡Listo! ' + where, 'hint glad'));
      if (door) row.push(door);
      row.push(button('Seguir mirando', !door, () => { state = 'look'; deal(true); if (el.page.classList.contains('close-up')) back(); }));
    } else if (state === 'ask') {
      out.push(say('¿Te lo llevas por ' + price(it.price) + '?'));
      row.push(button('Sí, a casa', true, take), button('Todavía no', false, () => { state = 'look'; deal(true); }));
    } else {
      if (n) { const [where, door] = place(it); out.push(say((n > 1 ? 'Tienes ' + n + '. ' : 'Ya lo tienes. ') + where)); if (door) row.push(door); }
      if (more && short <= 0) row.unshift(button((n ? 'Llevar otro · ' : 'Llevármelo · ') + price(it.price), true, () => { state = 'ask'; deal(true); }));
      else if (more && !n) { out.push(say('Vale ' + price(it.price) + '. Te faltan ' + short + ', y se juntan solitos mientras paseas.')); row.push(button('Cómo se juntan', false, () => Panels.open('progress', { at: 'how' }))); }
      else if (more) out.push(say('Otro vale ' + price(it.price) + '.', 'aside'));
    }
    const bar = document.createElement('div'); bar.className = 'deal-row'; bar.append(...row);
    if (row.filter(b => b.classList.contains('main')).length > 1) row.slice(1).forEach(b => b.classList.remove('main'));
    el.deal.replaceChildren(...out, bar);
    if (focus && row[0]) row[0].focus({ preventScroll: true });
  }

  function take() {
    const it = held, r = GameState.buy(it.id);
    if (r !== 'ok') { state = 'look'; deal(true); return; }
    if (it.kind) GameState.set(it.kind, it.id);               // a new effect is put on at once
    state = 'done'; celebrate(); deal(true);
    if (Weather.scene) Weather.scene.S.sound('note', { x: 0.5 });
  }

  function back() {
    el.page.classList.remove('close-up');
    const q = tiles.find(q => q.it === held);
    if (q) q.el.focus({ preventScroll: true });
  }

  /* ---------- A gift ---------- */

  function wrap() {
    if (!gift) gift = { u: null, t: 0, mini: null, canvas: el.gift.querySelector('canvas'), next: false };
    if (!gift.mini) { gift.mini = new WOL.Mini(gift.canvas, { cols: 44, rows: 23 }); gift.canvas.style.width = gift.canvas.style.height = ''; }
    gift.u = null; gift.t = 0; dirty = true;
    el.said.textContent = 'Si te dieron una palabra secreta, aquí se abre.'; el.said.classList.remove('glad');
    el.got.replaceChildren(); el.code.value = ''; el.form.hidden = false;
    box();
  }
  function unwrap() { gift = null; }
  const box = () => WOL.ItemArt.thumb(gift.mini, 'gift-box', { t: gift.t, open: gift.u || 0 });

  function open(e) {
    e.preventDefault();
    if (!gift || gift.u !== null) return;
    if (!el.code.value.trim()) { el.code.focus(); return; }
    const days = SpecialDays.redeem(el.code.value), g = days ? { say: days.say, items: [], hearts: 0, days: true } : GameState.redeem(el.code.value);
    el.said.classList.remove('glad');
    if (!g) { el.said.textContent = 'Esa palabra no abre ninguna cajita. Revisa las letras, sin apuro.'; el.code.select(); return; }
    if (g === 'used') { el.said.textContent = 'Esta cajita ya la abriste. Lo de adentro sigue siendo tuyo.'; el.code.select(); return; }
    gift.u = calm.matches ? 1 : 0.001; gift.t = 0; gift.got = g; gift.told = false;
    el.form.hidden = true; el.said.textContent = '…';
    if (Weather.scene) Weather.scene.S.sound('secret', { x: 0.5 });
  }

  // The words come when the lid is off
  function reveal() {
    const g = gift.got; gift.told = true;
    el.said.classList.add('glad');
    el.said.textContent = g.say || 'Un regalo para ti.';
    const list = g.items.map(id => {
      const it = Catalog.get(id), f = document.createElement('figure'), c = document.createElement('canvas'), n = document.createElement('figcaption');
      n.textContent = it.name; f.append(c, n); picture({ it, canvas: c });
      return f;
    });
    if (g.hearts) { const f = document.createElement('figure'); f.className = 'got-hearts'; f.innerHTML = '<b></b><figcaption>corazones</figcaption>'; f.firstChild.textContent = '+' + price(g.hearts); list.push(f); }
    const wear = g.items.find(id => isWear(Catalog.get(id))), thing = g.items.find(id => !isWear(Catalog.get(id)) && !Catalog.get(id).kind), row = document.createElement('div');
    row.className = 'deal-row';
    if (wear && hasWardrobe()) row.append(button('Ir al armario', true, () => { held = Catalog.get(wear); tabOfHeld = 'her'; wardrobe(); }));
    if (thing && awayFromHome()) row.append(button('Ir a la cabaña', !wear, home));
    if (g.days) row.append(button('Fechas especiales', true, () => Panels.open('progress', { at: 'days' })));
    row.append(button('Tengo otra palabra', false, () => { wrap(); el.code.focus(); }));
    el.got.replaceChildren(...list, row);
    row.firstChild.focus({ preventScroll: true });
  }

  /* ---------- The keyboard ---------- */

  function arrows(e, list, now, across) {
    const i = list.indexOf(now), step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across, Home: -999, End: 999 }[e.key];
    if (i < 0 || !step) return null;
    e.preventDefault();
    const j = Math.abs(step) === across && (i + step < 0 || i + step >= list.length) ? i : Math.max(0, Math.min(list.length - 1, i + step));
    return list[j];
  }

  /* ---------- The panel ---------- */

  function build(body) {
    body.innerHTML =
      '<div class="tabs" role="tablist" aria-label="Estantes"></div>' +
      '<div class="sift" role="search"><label class="sift-word"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg><input type="search" autocomplete="off" spellcheck="false" placeholder="Buscar" aria-label="Buscar en la tiendita"></label>' +
        '<label class="sift-pick"><select aria-label="Para qué cuarto"></select></label><label class="sift-pick"><select aria-label="Estilo o juego"></select></label>' +
        '<label class="sift-pick"><select aria-label="Orden"><option value="new">Lo nuevo primero</option><option value="low">Lo más barato primero</option><option value="high">Lo más caro primero</option><option value="name">De la A a la Z</option></select></label>' +
        '<button class="chip sift-missing" type="button" aria-pressed="false">Lo que me falta</button><span class="sift-many" role="status"></span></div>' +
      '<div class="shelves" role="group" aria-label="Cosas"></div>' +
      '<section class="shown" aria-label="Lo que estás viendo"><button class="round shown-back" type="button" aria-label="Volver a los estantes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5-7 6.5 7 6.5"/></svg></button>' +
        '<button class="shown-picture" type="button"><canvas aria-hidden="true"></canvas></button><button class="shown-home" type="button" aria-pressed="false">Verlo en el cuarto</button><h3 class="shown-name"></h3><p class="hint shown-about"></p><div class="shown-facts"></div><div class="deal" aria-live="polite"></div></section>' +
      '<section class="gift" hidden aria-label="Regalo"><canvas aria-hidden="true"></canvas><p class="hint gift-said" role="status"></p>' +
        '<form class="gift-form"><input class="field" type="text" maxlength="600" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Palabra secreta" placeholder="Tu palabra secreta"><button class="pill main" type="submit">Abrir</button></form><div class="gift-got"></div></section>';
    const $ = s => body.querySelector(s);
    el = { page: body, tabs: $('.tabs'), shelves: $('.shelves'), shown: $('.shown'), picture: $('.shown-picture'), canvas: $('.shown-picture canvas'), name: $('.shown-name'), about: $('.shown-about'), deal: $('.deal'), gift: $('.gift'), said: $('.gift-said'), form: $('.gift-form'), code: $('.gift-form input'), got: $('.gift-got') };
    const picks = body.querySelectorAll('.sift select'); Object.assign(el, { sift: $('.sift'), word: $('.sift input'), room: picks[0], kind: picks[1], sort: picks[2], missing: $('.sift-missing'), many: $('.sift-many'), facts: $('.shown-facts'), home: $('.shown-home') });
    let typing = 0; el.word.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { F.word = el.word.value; sift({ typed: true }); }, 140); });
    el.word.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { if (el.word.value) { e.preventDefault(); el.word.value = F.word = ''; sift(); } else el.word.blur(); } else if (e.key === 'Enter' && tiles.length) { clearTimeout(typing); F.word = el.word.value; sift({ typed: true }); if (tiles.length) { pick(tiles[0].it); tiles[0].el.focus({ preventScroll: true }); } } });
    for (const [s, k] of [[el.room, 'room'], [el.kind, 'kind'], [el.sort, 'sort']]) s.addEventListener('change', () => { F[k] = s.value; if (k !== 'sort' && s.value && tab !== 'all') show('all', { again: true, keep: true }); else sift(); });
    el.missing.addEventListener('click', () => { F.missing = !F.missing; sift(); });
    el.home.addEventListener('click', () => { inside = !inside; el.home.setAttribute('aria-pressed', inside); dirty = true; });
    for (const [id, name] of TABS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.tab = id; b.setAttribute('role', 'tab'); b.textContent = name; el.tabs.append(b); }
    eye = new IntersectionObserver(look, { root: el.shelves, rootMargin: '220px 0px' });

    el.tabs.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) show(b.dataset.tab); });
    el.tabs.addEventListener('keydown', e => { const b = arrows(e, Array.from(el.tabs.children), document.activeElement, 1); if (b) { show(b.dataset.tab); b.focus({ preventScroll: true }); } });
    el.shelves.addEventListener('click', e => {
      const q = tiles.find(q => q.el === e.target.closest('.good'));
      if (!q) return;
      pick(q.it);
      if (getComputedStyle(el.shown).position === 'absolute') el.shown.querySelector('.shown-back').focus({ preventScroll: true });
    });
    el.shelves.addEventListener('keydown', e => {
      const first = tiles.length && tiles[0].el.offsetTop, across = Math.max(1, tiles.filter(q => q.el.offsetTop === first).length);
      const b = arrows(e, tiles.map(q => q.el), document.activeElement, across), q = b && tiles.find(q => q.el === b);
      if (q) { pick(q.it, { quiet: true, scroll: true }); b.focus({ preventScroll: true }); }
    });
    el.picture.addEventListener('click', () => { lit = !lit; dirty = true; });
    $('.shown-back').addEventListener('click', back);
    el.form.addEventListener('submit', open);

    GameState.on('hearts', refresh); GameState.on('owned', refresh); GameState.on('settings', refresh);
    counter('plain');
  }
  function refresh() { if (Panels.current !== 'shop' || !el) return; tags(); if (state === 'look') deal(el.deal.contains(document.activeElement)); }

  Panels.define('shop', {
    title: 'Tiendita', size: 'large',
    build,
    open(body, o) {
      o = o || {};
      const it = o.id && Catalog.get(o.id);
      body.classList.remove('close-up');
      let where = TABS.some(q => q[0] === o.tab) ? o.tab : tab;
      if (o.room && SHOP_ROOMS[o.room]) { F.word = F.kind = ''; F.missing = false; F.room = o.room; where = 'all'; } else if (o.tab || it) F.word = '';
      if (it && !inTab(it, where)) where = (TABS.slice(1).find(q => inTab(it, q[0])) || [tab])[0];
      show(where, { again: true, id: it ? it.id : held && inTab(held, where) ? held.id : null });
      if (!it) body.classList.remove('close-up');
    },
    close() {
      // Give the memory of the pictures back
      eye.disconnect(); waiting = []; tiles.forEach(drop); joy = null; unwrap();
      el.got.replaceChildren();
    },
    update(dt) {
      t += dt; since += dt;
      // A few pictures per frame, so the shelves never stutter
      for (const end = performance.now() + 3; waiting.length && performance.now() < end;) { const q = waiting.shift(); if (q.near && !q.done) picture(q); }
      if (joy) { joy = joy.filter(p => { p.k -= dt * 0.75; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - 0.5 * dt; return p.k > 0; }); if (!joy.length) joy = null; dirty = dirty || !joy; }
      if (gift) {
        gift.t += dt;
        if (gift.u !== null && gift.u < 1) gift.u = Math.min(1, gift.u + dt / 2.6);
        if (gift.u !== null && gift.u > 0.55 && !gift.told) reveal();
        if (since > 1 / 20 && (gift.u !== null || dirty)) { since = 0; dirty = false; box(); }
        return;
      }
      if (held && since > 1 / 15 && (dirty || joy || moves(held))) { since = 0; dirty = false; large(); }
    }
  });

  Dock.add({ id: 'shop', order: 2, label: 'Tiendita', icon: '<path d="M4.5 10v8.2c0 .7.5 1.3 1.3 1.3h12.4c.8 0 1.3-.6 1.3-1.3V10"/><path d="M3.4 8.6 5.2 4.5h13.6l1.8 4.1c0 1.4-1 2.4-2.2 2.4s-2.1-1-2.1-2.2c0 1.2-1 2.2-2.2 2.2s-2.1-1-2.1-2.2c0 1.2-1 2.2-2.1 2.2S7.7 10 7.7 8.8c0 1.2-1 2.2-2.1 2.2s-2.2-1-2.2-2.4Z"/><path d="M12 17.6c-1.7-1.2-2.5-2-2.500-3 0-1.600 1.900-1.900 2.500-.6.6-1.300 2.500-1 2.500.6 0 1-.8 1.800-2.500 3Z"/>', click: () => Panels.open('shop') });
})();
