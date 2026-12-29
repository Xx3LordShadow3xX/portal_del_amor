/* ========================================
   SAVE / GAME STATE
   The one owner of everything she has: hearts, things, the way the cabin is
   arranged, outfits, records, what she has found. Every other file reads and
   changes it only through the functions here; nobody else touches storage.

   LISTEN   GameState.on('hearts', fn) -> a function that stops listening
            topics: hearts, owned, placed, doors, pack, looks, runner, found, settings, screens, games
            fn(details). '*' hears everything; { all: true } after an import
   HEARTS   GameState.hearts
            GameState.earn(n, { why, x, y })        x, y: px on the screen, for the little animation
            GameState.spend(n) -> false if there are not enough
            GameState.reward('cameo', 'cat:love-snow', { x, y, name })  -> hearts given
                 the rule comes from js/data/economy.js. The key says which thing it was:
                 with `once` each key pays one time. Call it freely, it knows when to stay quiet
   THINGS   GameState.count_(id)  how many she owns     GameState.owns(id)
            GameState.give(id, n)      GameState.buy(id) -> 'ok' | 'poor' | 'full' | 'unknown'
            GameState.redeem(code) -> { say, items: [ids], hearts } or null; 'used' if it was opened before
   ROOMS    room: 'house/room' as in js/data/rooms.js. Leave it out for the living room, 'nieve/sala'
            GameState.placed(room) -> a copy of the list, or null while she never changed the room
            GameState.place(list, room)      what a placed thing looks like: js/data/rooms.js
            GameState.covers(room) -> { back, left, right, floor, trim }     ids from the shop, or null for the house's own
            GameState.cover(part, id | null, room)
            GameState.arrange({ placed, covers }, room)      both at once (undo, styles)
            GameState.resetRoom(room)
            GameState.spare(id, room)  how many of it are left for this room: hers, minus what stands in the others
            GameState.isPlaced(id)     somewhere in one of her rooms
            GameState.styles(room) -> [style | null, x3]     { name, placed, covers }
            GameState.setStyle(n, style | null, room)
   DOORS    GameState.lock(room) -> { need, has, open, built, secret }     secret: its name is still covered
            GameState.fill(n, room) -> how many hearts went from her into the lock. They stay in it
            GameState.letter(id) -> 'new' | 'read' | null        GameState.readLetter(id)
   ANIMALS  Who is here, and who comes next: ask WOL.Pack (js/engine/pack.js), not this
            GameState.pack() -> { has: { cat: date }, bowl }       GameState.receive(kind)
            GameState.fillBowl(n, need) -> how many hearts went from her into the bowl. They stay in it
   LOOKS    GameState.look(who, context) -> { slot: itemId } what she chose, or null
            GameState.setLook(who, context, slots | null)     null = back to the original
            GameState.sameLook(who) / GameState.setSameLook(who, true|false)
            who: him, her, cat, dog, pup, luna, saga. context: default, hot, cold, rain, night
            Which clothes they really wear in a scene: WOL.Looks in js/engine/looks.js
   RUNNER   GameState.runner -> { best, byTheme, runs, metres, ... } read only
            GameState.recordRun({ score, metres, theme | themes: { id: metres } }) -> { record, themeRecord }
   FOUND    GameState.found(kind, key) -> true the first time. kinds: notes, cameos, things, weather
            GameState.has(kind, key)   GameState.total(kind)   GameState.add(counter, n)
   SCREENS  GameState.screen('house/room:key') -> what this television or cinema is showing, or null
            GameState.setScreen('house/room:key', state)      js/engine/shows.js says what a state is
   SETTINGS GameState.setting(name, fallback)   GameState.set(name, value)   GameState.keep(name, value): without telling anybody
   MOVE     GameState.exportCode()   GameState.importCode(text)   throws Error with a Spanish reason
            GameState.peekCode(text) -> { hearts, things }        what is inside, changes nothing; throws the same
   ======================================== */

/* ---------- Everything that can be owned, from both data files ---------- */

const Catalog = (function () {
  const lists = () => [typeof ITEMS === 'undefined' ? [] : ITEMS, typeof WEARABLES === 'undefined' ? [] : WEARABLES];
  let index = null;
  const build = () => {
    index = new Map();
    for (const list of lists()) for (const it of list) {
      if (!it || !it.id) continue;
      if (index.has(it.id)) console.warn('Two things share the id "' + it.id + '". The second one is ignored.');
      else index.set(it.id, it);
    }
    return index;
  };
  return {
    get: id => (index || build()).get(id) || null,
    all: test => Array.from((index || build()).values()).filter(test || (() => true)),
    refresh: build
  };
})();

const GameState = (function () {
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const whole = (v, min, max, or) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or; };
  const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const today = () => { const d = new Date(), two = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
  const WHO = ['him', 'her'].concat(typeof PETS === 'undefined' ? ['cat', 'dog', 'pup', 'luna', 'saga'] : PETS), CONTEXTS = ['default', 'hot', 'cold', 'rain', 'night'], MOST = 99, RICH = 999999;
  const E = typeof ECONOMY === 'undefined' ? { start: 0, rewards: {}, achievements: [], runner: {} } : ECONOMY;

  const PARTS = ['back', 'left', 'right', 'floor', 'trim'], STYLES = 3;
  const emptyRoom = o => Object.assign({ open: false, lock: 0, placed: null, covers: {}, styles: [null, null, null] }, o);
  const things = l => Array.isArray(l) ? l.filter(p => plain(p) && typeof p.id === 'string').slice(0, 400) : null;
  const papers = c => { const o = {}; if (plain(c)) for (const k of PARTS) if (typeof c[k] === 'string') o[k] = c[k]; return o; };
  const tidyStyle = s => plain(s) && Array.isArray(s.placed) ? Object.assign({}, s, { name: String(s.name || '').slice(0, 24), placed: things(s.placed), covers: papers(s.covers) }) : null;
  function tidyHouses(from, f) {
    const out = {};
    for (const h of new Set([...Object.keys(f), ...Object.keys(plain(from) ? from : {})])) {
      const a = plain(from) && plain(from[h]) ? from[h] : {}, rooms = plain(a.rooms) ? a.rooms : {}, b = f[h] ? f[h].rooms : {};
      out[h] = Object.assign({}, a, { rooms: {} });
      for (const r of new Set([...Object.keys(b), ...Object.keys(rooms)])) {
        const q = plain(rooms[r]) ? rooms[r] : {}, base = b[r] || emptyRoom();
        out[h].rooms[r] = Object.assign({}, base, q, { open: q.open === undefined ? base.open : !!q.open, lock: whole(q.lock, 0, RICH, 0), placed: things(q.placed), covers: papers(q.covers), styles: Array.from({ length: STYLES }, (_, i) => tidyStyle(Array.isArray(q.styles) ? q.styles[i] : null)) });
      }
    }
    return out;
  }

  function fresh() {
    return {
      v: SaveFile.VERSION, hearts: whole(E.start, 0, RICH, 0), owned: {}, looks: {},
      casas: { nieve: { rooms: { sala: emptyRoom({ open: true }), dormitorio: emptyRoom({ open: true, gift: true }) } } }, letters: { dormitorio: 'new' }, pack: { v: 1, has: {}, bowl: 0 }, granted: {}, flags: {},
      runner: { best: 0, byTheme: {}, runs: 0, metres: 0 }, found: {}, counters: {}, paid: {}, day: { date: '', paid: {} },
      done: {}, codes: {}, settings: {}, screens: {}, games: {}
    };
  }

  /* Whatever comes from storage or from a pasted code is checked field by
     field. A strange value falls back to its default; unknown fields stay. */
  function clean(d) {
    const f = fresh();
    if (!plain(d)) return f;
    const o = Object.assign({}, d);
    o.v = whole(d.v, 0, 1e6, f.v);
    o.hearts = whole(d.hearts, 0, RICH, f.hearts);
    o.owned = {};
    if (plain(d.owned)) for (const k in d.owned) { const n = whole(d.owned[k], 0, MOST, 0); if (n) o.owned[k] = n; }
    o.casas = tidyHouses(d.casas, f.casas);
    o.looks = {};
    if (plain(d.looks)) for (const who of WHO) {
      const from = d.looks[who];
      if (!plain(from)) continue;
      const to = o.looks[who] = { same: !!from.same, by: {} };
      if (plain(from.by)) for (const c of CONTEXTS) if (plain(from.by[c])) { to.by[c] = {}; for (const s in from.by[c]) if (typeof from.by[c][s] === 'string') to.by[c][s] = from.by[c][s]; }
    }
    const r = plain(d.runner) ? d.runner : {};
    o.runner = Object.assign({}, r, { best: whole(r.best, 0, 1e9, 0), runs: whole(r.runs, 0, 1e9, 0), metres: whole(r.metres, 0, 1e9, 0), byTheme: {} });
    if (plain(r.byTheme)) for (const k in r.byTheme) o.runner.byTheme[k] = whole(r.byTheme[k], 0, 1e9, 0);
    for (const k of ['counters', 'paid', 'done', 'codes', 'settings', 'letters', 'granted', 'flags']) o[k] = plain(d[k]) ? d[k] : f[k];
    const p = plain(d.pack) ? d.pack : {};
    o.pack = Object.assign({}, p, { v: 1, has: {}, bowl: whole(p.bowl, 0, RICH, 0) });
    if (plain(p.has)) for (const k in p.has) if (p.has[k]) o.pack.has[k] = String(p.has[k]);
    o.found = {};
    if (plain(d.found)) for (const k in d.found) if (plain(d.found[k])) o.found[k] = d.found[k];
    o.screens = {};
    if (plain(d.screens)) for (const k in d.screens) {
      const q = d.screens[k]; if (!plain(q)) continue; const s = o.screens[k] = Object.assign({}, q), marks = {};
      if (typeof q.p !== 'string') delete s.p; if (typeof q.ch !== 'string') delete s.ch;
      s.vol = Number.isFinite(q.vol) ? Math.min(1, Math.max(0, q.vol)) : 0.7; s.t = Number.isFinite(q.t) ? Math.min(1e5, Math.max(0, q.t)) : 0; s.on = !!q.on; s.play = q.play !== false; s.done = !!q.done;
      if (plain(q.marks)) for (const m in q.marks) if (Number.isFinite(q.marks[m]) && q.marks[m] > 0) marks[m] = Math.min(1e5, q.marks[m]); s.marks = marks;
    }
    // Each bag belongs to its game, which looks after what is in it
    o.games = {}; if (plain(d.games)) for (const k in d.games) if (plain(d.games[k])) o.games[k] = d.games[k];
    o.day = plain(d.day) && typeof d.day.date === 'string' ? { date: d.day.date, paid: plain(d.day.paid) ? d.day.paid : {} } : f.day;
    return o;
  }

  let D = clean(SaveFile.load());
  const ears = {};

  const G = {};
  const tell = (topic, details) => {
    for (const fn of [...(ears[topic] || []), ...(ears['*'] || [])]) { try { fn(details || {}, topic); } catch (e) { console.error(e); } }
  };
  const save = () => SaveFile.save(() => D);
  const changed = (topic, details) => { save(); tell(topic, details); };

  G.on = function (topic, fn) {
    (ears[topic] = ears[topic] || []).push(fn);
    return () => { ears[topic] = ears[topic].filter(f => f !== fn); };
  };

  /* ---------- Hearts ---------- */

  Object.defineProperty(G, 'hearts', { get: () => D.hearts });
  G.earn = function (n, o) {
    n = whole(n, 0, RICH, 0);
    if (!n) return 0;
    D.hearts = Math.min(RICH, D.hearts + n);
    changed('hearts', Object.assign({ change: n }, o));
    return n;
  };
  G.spend = function (n) {
    n = whole(n, 0, RICH, -1);
    if (n < 0 || D.hearts < n) return false;
    D.hearts -= n;
    changed('hearts', { change: -n });
    return true;
  };

  function newDay() {
    const date = today();
    if (D.day.date === date) return false;
    D.day = { date, paid: {} };
    D.counters.days = whole(D.counters.days, 0, 1e6, 0) + 1;
    save();
    return true;
  }
  G.reward = function (rule, key, o) {
    const R = E.rewards[rule];
    if (!R) { console.warn('No reward called "' + rule + '" in js/data/economy.js'); return 0; }
    newDay();
    if (R.once) { const k = rule + '/' + (key || ''); if (D.paid[k]) return 0; D.paid[k] = 1; }
    if (R.perDay) { const n = whole(D.day.paid[rule], 0, 1e6, 0); if (n >= R.perDay) return 0; D.day.paid[rule] = n + 1; }
    save();
    const say = R.say && R.say.replace(/\{(\w+)\}/g, (_, w) => o && o[w] !== undefined ? o[w] : '');
    return G.earn(R.hearts, Object.assign({ why: rule, say }, o));
  };
  // Once per visit, when the page is ready: the hearts of a new day
  G.visit = function () { newDay(); const n = G.reward('new-day'); awards(); return n; };

  /* ---------- Things ---------- */

  const free = id => { const it = Catalog.get(id); return it && it.free ? it.free === true ? 1 : whole(it.free, 1, MOST, 1) : 0; };
  G.bought = () => Object.keys(D.owned);                          // in the order in which they came
  G.count_ = id => (D.owned[id] || 0) + free(id);
  G.owns = id => G.count_(id) > 0;
  G.give = function (id, n) {
    if (!Catalog.get(id)) return false;
    D.owned[id] = whole((D.owned[id] || 0) + (n || 1), 0, MOST, 1);
    changed('owned', { id, change: n || 1 });
    return true;
  };
  // most: how many of it make sense. Clothes: one
  G.room = it => (it.most || (it.slot ? 1 : MOST)) - G.count_(it.id);
  G.buy = function (id) {
    const it = Catalog.get(id);
    if (!it || !Number.isFinite(it.price)) return 'unknown';
    if (G.room(it) <= 0) return 'full';
    if (!G.spend(it.price)) return 'poor';
    G.give(id, 1);
    return 'ok';
  };

  const bare = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toUpperCase();
  G.redeem = function (code) {
    const list = typeof GIFTS === 'undefined' ? {} : GIFTS, want = bare(code), key = want && Object.keys(list).find(k => bare(k) === want);
    if (!key) return null;
    if (D.codes[want]) return 'used';
    const g = list[key], items = (g.items || []).filter(id => Catalog.get(id));
    D.codes[want] = today();
    items.forEach(id => G.give(id, 1));
    if (g.hearts) G.earn(g.hearts, { why: 'gift' });
    save();
    return { say: g.say || '', items, hearts: g.hearts || 0 };
  };

  /* ---------- Her rooms ---------- */

  const HOME = 'nieve/sala';
  function roomOf(name) {
    const [h, r] = (name || HOME).split('/'), house = D.casas[h] || (D.casas[h] = { rooms: {} });
    return house.rooms[r] || (house.rooms[r] = emptyRoom());
  }
  const everyRoom = () => { const out = []; for (const h in D.casas) for (const r in D.casas[h].rooms) out.push([h + '/' + r, D.casas[h].rooms[r]]); return out; };
  function placedNow() {
    const n = everyRoom().reduce((n, [, q]) => n + (q.placed ? q.placed.length : 0), 0);
    D.counters.placed = Math.max(whole(D.counters.placed, 0, 1e6, 0), n);
  }
  G.placed = room => copy(roomOf(room).placed);
  G.place = function (list, room) { roomOf(room).placed = copy(list); placedNow(); changed('placed', { room: room || HOME }); awards(); };
  G.covers = room => { const c = roomOf(room).covers, o = {}; for (const k of PARTS) o[k] = c[k] && G.owns(c[k]) ? c[k] : null; return o; };
  G.cover = function (part, id, room) {
    if (!PARTS.includes(part)) return;
    if (id) roomOf(room).covers[part] = id; else delete roomOf(room).covers[part];
    changed('placed', { room: room || HOME, cover: part });
  };
  G.arrange = function (o, room) { const q = roomOf(room); q.placed = copy(o.placed); q.covers = papers(o.covers); placedNow(); changed('placed', { room: room || HOME, cover: true }); awards(); };
  G.resetRoom = room => { const q = roomOf(room); q.placed = null; q.covers = {}; changed('placed', { room: room || HOME, reset: true, cover: true }); };
  // Where she never changed anything, the things of the first day are standing: they are taken too
  const standing = () => {
    const out = everyRoom().filter(([, q]) => q.placed), seen = new Set(out.map(o => o[0]));
    if (typeof HOUSES !== 'undefined') for (const h in HOUSES) for (const r in HOUSES[h].rooms) if (!seen.has(h + '/' + r) && HOUSES[h].rooms[r].home) out.push([h + '/' + r, { placed: HOUSES[h].rooms[r].home }]);
    return out;
  };
  G.spare = (id, room) => { let n = G.count_(id); for (const [name, q] of standing()) if (name !== (room || HOME)) for (const p of q.placed) if (p.id === id) n--; return Math.max(0, n); };
  G.isPlaced = id => everyRoom().some(([name, q]) => {
    if (q.placed) return q.placed.some(p => p.id === id);
    const [h, r] = name.split('/'), R = typeof HOUSES !== 'undefined' && HOUSES[h] && HOUSES[h].rooms[r];
    return !!R && !!R.home && R.home.some(p => p.id === id);
  });
  G.styles = room => copy(roomOf(room).styles);
  G.setStyle = function (n, style, room) { if (!(n >= 0 && n < STYLES)) return; roomOf(room).styles[n] = tidyStyle(copy(style)); changed('placed', { room: room || HOME, style: n }); };

  /* ---------- Doors, locks and letters ---------- */

  const dataOf = name => { const [h, r] = (name || HOME).split('/'); return typeof HOUSES !== 'undefined' && HOUSES[h] && HOUSES[h].rooms[r] || null; };
  const priceOf = name => { const [h, r] = (name || HOME).split('/'), l = E.rooms && E.rooms[h]; return whole(l && l[r], 0, RICH, 0); };
  const twin = name => { const R = dataOf(name); return R && R.twin || name; };
  G.lock = function (room) {
    room = twin(room);
    const R = dataOf(room), q = roomOf(room), need = priceOf(room), open = q.open || !need;
    return { need, has: Math.min(q.lock, need), open, built: !!(R && R.w), secret: !!(R && R.secret) && !open };
  };
  G.fill = function (n, room) {
    room = twin(room);
    const L = G.lock(room), q = roomOf(room);
    n = Math.min(whole(n, 0, RICH, 0), L.need - L.has, D.hearts);
    if (L.open || !L.built || n <= 0) return 0;
    D.hearts -= n; q.lock = L.has + n;                 // both in one step: no heart is ever between the two
    if (q.lock >= L.need) q.open = true;
    save(); tell('hearts', { change: -n, why: 'lock' }); tell('doors', { room: room || HOME, opened: q.open });
    return n;
  };
  G.letter = id => D.letters[id] || null;
  G.readLetter = id => { if (D.letters[id] === 'new') { D.letters[id] = 'read'; changed('doors', { letter: id }); } };

  /* ---------- The animals ---------- */

  G.pack = () => copy(D.pack);
  G.fillBowl = function (n, need) {
    n = Math.min(whole(n, 0, RICH, 0), Math.max(0, need - D.pack.bowl), D.hearts);
    if (n <= 0) return 0;
    D.hearts -= n; D.pack.bowl += n;                   // in one step, as with the doors
    save(); tell('hearts', { change: -n, why: 'bowl' }); tell('pack', { bowl: true, full: D.pack.bowl >= need });
    return n;
  };
  // Here for good. The bowl is empty again for the next one; what was too much goes back to her
  G.receive = function (kind, need) {
    if (D.pack.has[kind]) return false;
    const over = Math.max(0, D.pack.bowl - need);
    D.pack.has[kind] = today(); D.pack.bowl = 0; D.hearts = Math.min(RICH, D.hearts + over); const bed = bedOf(kind);
    changed('pack', { came: kind }); if (bed) tell('owned', { id: bed, change: 1 }); if (over) tell('hearts', { change: over });
    return true;
  };

  // Everybody brings a bed, once. granted: 'bed-cat' and so on
  function bedOf(kind) {
    const id = typeof PACK_BEDS === 'undefined' ? null : PACK_BEDS[kind]; if (!id || D.granted['bed-' + kind] || !Catalog.get(id)) return null;
    D.granted['bed-' + kind] = today(); D.owned[id] = whole((D.owned[id] || 0) + 1, 0, MOST, 1); return id;
  }
  // In the first houses the beds of the first cat and the first dog stood there from the beginning: whoever had them keeps them
  function beds() {
    if (!D.granted.beds) {
      if (D.granted.starter || Object.keys(D.owned).length) for (const [kind, id] of [['cat', 'cat-bed'], ['dog', 'dog-bed']]) if (!D.granted['bed-' + kind]) { D.owned[id] = whole((D.owned[id] || 0) + 1, 0, MOST, 1); D.granted['bed-' + kind] = today(); }
      D.granted.beds = today(); save();
    }
    for (const kind in D.pack.has) if (D.pack.has[kind] && bedOf(kind)) save();
  }

  // Presents of the house: each one is given a single time, whatever happens afterwards
  function grants() {
    beds();
    const list = typeof STARTERS === 'undefined' ? {} : STARTERS;
    for (const k in list) {
      if (D.granted[k]) continue;
      D.granted[k] = today();
      for (const id in list[k]) if (Catalog.get(id)) D.owned[id] = Math.max(D.owned[id] || 0, whole((D.owned[id] || 0) + list[k][id], 0, Catalog.get(id).most || MOST, 1));
      save();
    }
  }

  /* ---------- Clothes ---------- */

  const looks = who => D.looks[who] || (D.looks[who] = { same: false, by: {} });
  G.look = (who, context) => { const l = D.looks[who], s = l && l.by[context]; return s ? Object.assign({}, s) : null; };
  G.setLook = function (who, context, slots) {
    if (!WHO.includes(who) || !CONTEXTS.includes(context)) return;
    if (slots) { looks(who).by[context] = Object.assign({}, slots); D.counters.outfits = whole(D.counters.outfits, 0, 1e6, 0) + 1; }
    else delete looks(who).by[context];
    changed('looks', { who, context }); awards();
  };
  G.sameLook = who => !!(D.looks[who] && D.looks[who].same);
  G.setSameLook = (who, on) => { looks(who).same = !!on; changed('looks', { who }); };

  /* ---------- The runner ---------- */

  Object.defineProperty(G, 'runner', { get: () => copy(D.runner) });
  G.recordRun = function (o) {
    const r = D.runner, score = whole(o.score, 0, 1e9, 0), record = score > r.best, themeRecord = !!o.theme && score > (r.byTheme[o.theme] || 0);
    if (record) r.best = score;
    if (themeRecord) r.byTheme[o.theme] = score;
    if (plain(o.themes)) for (const id in o.themes) r.byTheme[id] = Math.max(r.byTheme[id] || 0, whole(o.themes[id], 0, 1e9, 0));      // one run through several weathers
    r.runs++; r.metres += whole(o.metres, 0, 1e9, 0);
    D.counters.runs = r.runs; D.counters.metres = r.metres;
    changed('runner', { record, themeRecord, score }); awards();
    return { record, themeRecord };
  };

  /* ---------- What she found, and small achievements ---------- */

  G.has = (kind, key) => !!(D.found[kind] && D.found[kind][key]);
  G.total = kind => D.found[kind] ? Object.keys(D.found[kind]).length : whole(D.counters[kind], 0, 1e9, 0);
  G.found = function (kind, key) {
    if (G.has(kind, key)) return false;
    (D.found[kind] = D.found[kind] || {})[key] = 1;
    changed('found', { kind, key }); awards();
    return true;
  };
  G.add = function (counter, n) { D.counters[counter] = whole(D.counters[counter], 0, 1e9, 0) + (n || 1); save(); awards(); };
  G.achieved = id => !!D.done[id];
  function awards() {
    for (const a of E.achievements || []) {
      if (D.done[a.id] || G.total(a.count) < a.need) continue;
      D.done[a.id] = today();
      changed('found', { kind: 'achievement', key: a.id, name: a.name });
      G.earn(a.hearts, { why: 'achievement', say: a.name });
    }
  }

  /* ---------- Settings, and taking everything along ---------- */

  G.setting = (name, or) => D.settings[name] === undefined ? or : copy(D.settings[name]);
  G.set = function (name, value) { D.settings[name] = copy(value); changed('settings', { name }); };
  G.keep = function (name, value) { D.settings[name] = copy(value); save(); };        // the same, and nobody has to hear of it

  G.screen = key => copy(D.screens[key]) || null;
  G.setScreen = (key, state) => { D.screens[key] = copy(state); save(); };

  /* The bag of a game: a plain object that is hers to fill. Ask for it every time (another tab or
     an import puts a new one in its place), change it, and say keepBag */
  G.bag = name => plain(D.games[name]) ? D.games[name] : D.games[name] = {};
  G.keepBag = (name, details) => changed('games', Object.assign({ name }, details));

  const everything = () => { grants(); for (const t of ['hearts', 'owned', 'pack', 'placed', 'doors', 'looks', 'runner', 'found', 'settings', 'screens', 'games']) for (const fn of ears[t] || []) { try { fn({ all: true }, t); } catch (e) { console.error(e); } } (ears['*'] || []).forEach(fn => fn({ all: true }, '*')); };
  G.exportCode = () => SaveFile.pack(D);
  const inside = text => {
    const d = SaveFile.unpack(text);
    if (!Number.isFinite(d.hearts) || !plain(d.owned)) throw new Error('Este código no tiene un progreso adentro.');
    return clean(d);
  };
  G.peekCode = text => { const d = inside(text); return { hearts: d.hearts, things: Object.values(d.owned).reduce((a, n) => a + n, 0) }; };
  G.importCode = function (text) {
    D = inside(text);
    save(); everything(); SaveFile.flush();
  };
  G.wipe = function () { D = fresh(); save(); everything(); SaveFile.flush(); };
  SaveFile.onOther = d => { D = clean(d); everything(); };

  grants();
  G.CONTEXTS = CONTEXTS;
  return G;
})();
